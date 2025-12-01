<?php
/**
 * Leaderboard Controller
 * Campus Event Management System
 */

class LeaderboardController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * Get leaderboard
     */
    public function index($type = 'all') {
        try {
            $auth = new AuthMiddleware();
            $auth->optionalAuth();
            $currentUser = $auth->getUser();

            $limit = isset($_GET['limit']) ? min(100, max(1, (int)$_GET['limit'])) : 50;
            $period = $_GET['period'] ?? 'all';

            // Build role filter
            $roles = [];
            if ($type === 'students') {
                $roles = ['student'];
            } elseif ($type === 'faculty') {
                $roles = ['faculty'];
            } else {
                $roles = ['student', 'faculty'];
            }
            $rolePlaceholders = implode(',', array_fill(0, count($roles), '?'));

            // Simple query - get users ordered by points
            $sql = "
                SELECT u.id, u.name, u.avatar, u.role, u.department, u.points,
                       (SELECT COUNT(*) FROM attendance_logs al WHERE al.user_id = u.id) as events_attended,
                       (SELECT COUNT(*) FROM user_badges ub WHERE ub.user_id = u.id) as badges_count
                FROM users u
                WHERE u.is_active = 1 AND u.role IN ($rolePlaceholders)
                ORDER BY u.points DESC
                LIMIT $limit
            ";
            
            $stmt = $this->db->prepare($sql);
            $stmt->execute($roles);
            $leaderboard = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Add rank numbers
            $rank = 1;
            foreach ($leaderboard as &$entry) {
                $entry['rank'] = $rank++;
                $entry['points'] = (int)($entry['points'] ?? 0);
                $entry['events_attended'] = (int)($entry['events_attended'] ?? 0);
                $entry['badges_count'] = (int)($entry['badges_count'] ?? 0);
            }

            // Get current user's rank if logged in
            $userRank = null;
            if ($currentUser) {
                $stmt = $this->db->prepare("
                    SELECT COUNT(*) + 1 as rank 
                    FROM users 
                    WHERE points > (SELECT COALESCE(points, 0) FROM users WHERE id = ?) 
                    AND is_active = 1 AND role IN ($rolePlaceholders)
                ");
                $params = array_merge([$currentUser['id']], $roles);
                $stmt->execute($params);
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                $userRank = $result ? (int)$result['rank'] : null;
            }

            // Get badges (if table exists)
            $topBadges = [];
            try {
                $stmt = $this->db->prepare("
                    SELECT b.*, COUNT(ub.id) as earned_count
                    FROM badges b
                    LEFT JOIN user_badges ub ON b.id = ub.badge_id
                    WHERE b.is_active = 1
                    GROUP BY b.id
                    ORDER BY earned_count DESC
                    LIMIT 5
                ");
                $stmt->execute();
                $topBadges = $stmt->fetchAll(PDO::FETCH_ASSOC);
            } catch (Exception $e) {
                // Badges table might not exist yet
                $topBadges = [];
            }

            Response::success([
                'leaderboard' => $leaderboard,
                'user_rank' => $userRank,
                'top_badges' => $topBadges,
                'period' => $period,
                'type' => $type
            ]);
        } catch (Exception $e) {
            Response::error('Failed to load leaderboard: ' . $e->getMessage(), 500);
        }
    }
}
