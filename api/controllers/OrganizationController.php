<?php
/**
 * Organization Controller
 * Campus Event Management System
 */

class OrganizationController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * List all organizations
     */
    public function index() {
        try {
            $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
            $limit = isset($_GET['limit']) ? min(50, max(1, (int)$_GET['limit'])) : 20;
            $offset = ($page - 1) * $limit;

            $search = $_GET['search'] ?? '';

            $where = "is_active = 1";
            $params = [];

            if ($search) {
                $where .= " AND (name LIKE ? OR description LIKE ?)";
                $searchTerm = "%$search%";
                $params = [$searchTerm, $searchTerm];
            }

            // Get total count
            $stmt = $this->db->prepare("SELECT COUNT(*) as total FROM organizations WHERE $where");
            $stmt->execute($params);
            $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Get organizations (simplified query)
            $sql = "
                SELECT o.*, 
                       (SELECT COUNT(*) FROM events e WHERE e.organization_id = o.id) as event_count
                FROM organizations o
                WHERE $where
                ORDER BY o.name ASC
                LIMIT $limit OFFSET $offset
            ";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute($params);
            $organizations = $stmt->fetchAll(PDO::FETCH_ASSOC);

            Response::paginated($organizations, [
                'total' => (int)$total,
                'page' => $page,
                'limit' => $limit,
                'total_pages' => ceil($total / $limit)
            ]);
        } catch (Exception $e) {
            Response::error('Failed to load organizations: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Get single organization
     */
    public function show($id) {
        try {
            $stmt = $this->db->prepare("
                SELECT o.*, 
                       (SELECT COUNT(*) FROM events e WHERE e.organization_id = o.id) as event_count
                FROM organizations o
                WHERE o.id = ?
            ");
            $stmt->execute([$id]);
            $organization = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$organization) {
                Response::notFound('Organization not found');
            }

            // Get recent events
            $stmt = $this->db->prepare("
                SELECT id, title, start_date, status, image
                FROM events
                WHERE organization_id = ? AND status IN ('approved', 'ongoing', 'completed')
                ORDER BY start_date DESC
                LIMIT 5
            ");
            $stmt->execute([$id]);
            $organization['recent_events'] = $stmt->fetchAll(PDO::FETCH_ASSOC);

            Response::success($organization);
        } catch (Exception $e) {
            Response::error('Failed to load organization: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Create new organization
     */
    public function create() {
        try {
            $auth = requireRole([ROLE_SUPER_ADMIN]);

            $data = json_decode(file_get_contents('php://input'), true);

            $validator = new Validator($data);
            $validator->required('name')->minLength('name', 2)->maxLength('name', 150);

            if ($validator->fails()) {
                Response::validationError($validator->errors());
            }

            $stmt = $this->db->prepare("
                INSERT INTO organizations (name, description, logo, admin_id, email, website)
                VALUES (?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $data['name'],
                $data['description'] ?? null,
                $data['logo'] ?? null,
                $data['admin_id'] ?? null,
                $data['email'] ?? null,
                $data['website'] ?? null
            ]);

            $orgId = $this->db->lastInsertId();

            $stmt = $this->db->prepare("SELECT * FROM organizations WHERE id = ?");
            $stmt->execute([$orgId]);
            $organization = $stmt->fetch(PDO::FETCH_ASSOC);

            Response::created($organization, 'Organization created successfully');
        } catch (Exception $e) {
            Response::error('Failed to create organization: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Update organization
     */
    public function update($id) {
        try {
            $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN]);
            $currentUser = $auth->getUser();

            $stmt = $this->db->prepare("SELECT * FROM organizations WHERE id = ?");
            $stmt->execute([$id]);
            $organization = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$organization) {
                Response::notFound('Organization not found');
            }

            // Check permission
            if ($currentUser['role'] !== ROLE_SUPER_ADMIN && $organization['admin_id'] != $currentUser['id']) {
                Response::forbidden();
            }

            $data = json_decode(file_get_contents('php://input'), true);

            $allowedFields = ['name', 'description', 'logo', 'email', 'website'];
            
            if ($currentUser['role'] === ROLE_SUPER_ADMIN) {
                $allowedFields[] = 'admin_id';
                $allowedFields[] = 'is_active';
            }

            $updates = [];
            $params = [];

            foreach ($allowedFields as $field) {
                if (isset($data[$field])) {
                    $updates[] = "$field = ?";
                    $params[] = $data[$field];
                }
            }

            if (empty($updates)) {
                Response::error('No valid fields to update', 400);
            }

            $params[] = $id;
            $stmt = $this->db->prepare("UPDATE organizations SET " . implode(', ', $updates) . " WHERE id = ?");
            $stmt->execute($params);

            $stmt = $this->db->prepare("SELECT * FROM organizations WHERE id = ?");
            $stmt->execute([$id]);
            $organization = $stmt->fetch(PDO::FETCH_ASSOC);

            Response::success($organization, 'Organization updated successfully');
        } catch (Exception $e) {
            Response::error('Failed to update organization: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Delete organization
     */
    public function delete($id) {
        try {
            $auth = requireRole([ROLE_SUPER_ADMIN]);

            $stmt = $this->db->prepare("SELECT id FROM organizations WHERE id = ?");
            $stmt->execute([$id]);
            
            if (!$stmt->fetch()) {
                Response::notFound('Organization not found');
            }

            // Soft delete
            $stmt = $this->db->prepare("UPDATE organizations SET is_active = 0 WHERE id = ?");
            $stmt->execute([$id]);

            Response::success(null, 'Organization deactivated successfully');
        } catch (Exception $e) {
            Response::error('Failed to delete organization: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Get organization events
     */
    public function getEvents($id) {
        try {
            $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
            $limit = isset($_GET['limit']) ? min(50, max(1, (int)$_GET['limit'])) : 10;
            $offset = ($page - 1) * $limit;

            $stmt = $this->db->prepare("SELECT COUNT(*) as total FROM events WHERE organization_id = ?");
            $stmt->execute([$id]);
            $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            $stmt = $this->db->prepare("
                SELECT e.*, c.name as category_name, c.color as category_color,
                       (SELECT COUNT(*) FROM event_registrations er WHERE er.event_id = e.id AND er.status != 'cancelled') as registration_count
                FROM events e
                LEFT JOIN event_categories c ON e.category_id = c.id
                WHERE e.organization_id = ?
                ORDER BY e.start_date DESC
                LIMIT $limit OFFSET $offset
            ");
            $stmt->execute([$id]);
            $events = $stmt->fetchAll(PDO::FETCH_ASSOC);

            Response::paginated($events, [
                'total' => (int)$total,
                'page' => $page,
                'limit' => $limit,
                'total_pages' => ceil($total / $limit)
            ]);
        } catch (Exception $e) {
            Response::error('Failed to load events: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Get organization members
     */
    public function getMembers($id) {
        try {
            $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN]);

            // Return empty array if organization_members table doesn't exist
            try {
                $stmt = $this->db->prepare("
                    SELECT om.*, u.name, u.email, u.student_id, u.avatar, u.role as user_role
                    FROM organization_members om
                    JOIN users u ON om.user_id = u.id
                    WHERE om.organization_id = ?
                    ORDER BY om.role ASC, om.joined_at DESC
                ");
                $stmt->execute([$id]);
                $members = $stmt->fetchAll(PDO::FETCH_ASSOC);
            } catch (Exception $e) {
                $members = [];
            }

            Response::success($members);
        } catch (Exception $e) {
            Response::error('Failed to load members: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Add member to organization
     */
    public function addMember($id) {
        try {
            $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN]);
            $currentUser = $auth->getUser();

            $stmt = $this->db->prepare("SELECT * FROM organizations WHERE id = ?");
            $stmt->execute([$id]);
            $organization = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$organization) {
                Response::notFound('Organization not found');
            }

            if ($currentUser['role'] !== ROLE_SUPER_ADMIN && $organization['admin_id'] != $currentUser['id']) {
                Response::forbidden();
            }

            $data = json_decode(file_get_contents('php://input'), true);

            if (empty($data['user_id'])) {
                Response::error('User ID is required', 400);
            }

            // Check if already a member
            $stmt = $this->db->prepare("
                SELECT * FROM organization_members WHERE organization_id = ? AND user_id = ?
            ");
            $stmt->execute([$id, $data['user_id']]);
            
            if ($stmt->fetch()) {
                Response::error('User is already a member', 409);
            }

            $stmt = $this->db->prepare("
                INSERT INTO organization_members (organization_id, user_id, role)
                VALUES (?, ?, ?)
            ");
            $stmt->execute([
                $id,
                $data['user_id'],
                $data['role'] ?? 'member'
            ]);

            Response::success(null, 'Member added successfully');
        } catch (Exception $e) {
            Response::error('Failed to add member: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Remove member from organization
     */
    public function removeMember($id) {
        try {
            $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN]);
            $currentUser = $auth->getUser();

            $data = json_decode(file_get_contents('php://input'), true);

            $stmt = $this->db->prepare("SELECT * FROM organizations WHERE id = ?");
            $stmt->execute([$id]);
            $organization = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$organization) {
                Response::notFound('Organization not found');
            }

            if ($currentUser['role'] !== ROLE_SUPER_ADMIN && $organization['admin_id'] != $currentUser['id']) {
                Response::forbidden();
            }

            if (empty($data['user_id'])) {
                Response::error('User ID is required', 400);
            }

            $stmt = $this->db->prepare("
                DELETE FROM organization_members WHERE organization_id = ? AND user_id = ?
            ");
            $stmt->execute([$id, $data['user_id']]);

            Response::success(null, 'Member removed successfully');
        } catch (Exception $e) {
            Response::error('Failed to remove member: ' . $e->getMessage(), 500);
        }
    }
}
