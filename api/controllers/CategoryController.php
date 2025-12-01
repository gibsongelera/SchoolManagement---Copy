<?php
/**
 * Category Controller
 * Campus Event Management System
 */

class CategoryController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * List all categories
     */
    public function index() {
        $stmt = $this->db->prepare("
            SELECT c.*,
                   (SELECT COUNT(*) FROM events e WHERE e.category_id = c.id) as event_count
            FROM event_categories c
            ORDER BY c.name ASC
        ");
        $stmt->execute();
        $categories = $stmt->fetchAll();

        Response::success($categories);
    }

    /**
     * Get single category
     */
    public function show($id) {
        $stmt = $this->db->prepare("
            SELECT c.*,
                   (SELECT COUNT(*) FROM events e WHERE e.category_id = c.id) as event_count
            FROM event_categories c
            WHERE c.id = ?
        ");
        $stmt->execute([$id]);
        $category = $stmt->fetch();

        if (!$category) {
            Response::notFound('Category not found');
        }

        Response::success($category);
    }

    /**
     * Create category
     */
    public function create() {
        $auth = requireRole([ROLE_SUPER_ADMIN]);

        $data = json_decode(file_get_contents('php://input'), true);

        $validator = new Validator($data);
        $validator->required('name')->maxLength('name', 100);

        if ($validator->fails()) {
            Response::validationError($validator->errors());
        }

        $stmt = $this->db->prepare("
            INSERT INTO event_categories (name, description, color, icon)
            VALUES (?, ?, ?, ?)
        ");
        $stmt->execute([
            $data['name'],
            $data['description'] ?? null,
            $data['color'] ?? '#3498db',
            $data['icon'] ?? 'calendar'
        ]);

        $categoryId = $this->db->lastInsertId();

        $stmt = $this->db->prepare("SELECT * FROM event_categories WHERE id = ?");
        $stmt->execute([$categoryId]);
        $category = $stmt->fetch();

        Response::created($category, 'Category created successfully');
    }

    /**
     * Update category
     */
    public function update($id) {
        $auth = requireRole([ROLE_SUPER_ADMIN]);

        $stmt = $this->db->prepare("SELECT * FROM event_categories WHERE id = ?");
        $stmt->execute([$id]);
        $category = $stmt->fetch();

        if (!$category) {
            Response::notFound('Category not found');
        }

        $data = json_decode(file_get_contents('php://input'), true);

        $allowedFields = ['name', 'description', 'color', 'icon'];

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
        $stmt = $this->db->prepare("UPDATE event_categories SET " . implode(', ', $updates) . " WHERE id = ?");
        $stmt->execute($params);

        $stmt = $this->db->prepare("SELECT * FROM event_categories WHERE id = ?");
        $stmt->execute([$id]);
        $category = $stmt->fetch();

        Response::success($category, 'Category updated successfully');
    }

    /**
     * Delete category
     */
    public function delete($id) {
        $auth = requireRole([ROLE_SUPER_ADMIN]);

        $stmt = $this->db->prepare("SELECT id FROM event_categories WHERE id = ?");
        $stmt->execute([$id]);
        
        if (!$stmt->fetch()) {
            Response::notFound('Category not found');
        }

        // Check if category is in use
        $stmt = $this->db->prepare("SELECT COUNT(*) as count FROM events WHERE category_id = ?");
        $stmt->execute([$id]);
        
        if ($stmt->fetch()['count'] > 0) {
            Response::error('Cannot delete category that is in use', 400);
        }

        $stmt = $this->db->prepare("DELETE FROM event_categories WHERE id = ?");
        $stmt->execute([$id]);

        Response::success(null, 'Category deleted successfully');
    }
}

