<?php
/**
 * API Entry Point
 * Campus Event Management System
 */

// Error reporting (disable in production)
error_reporting(E_ALL);
ini_set('display_errors', 0);
ini_set('log_errors', 1);

// Load configurations
require_once __DIR__ . '/config/constants.php';
require_once __DIR__ . '/config/cors.php';
require_once __DIR__ . '/config/database.php';

// Set CORS headers
setCorsHeaders();

// Apply rate limiting for sensitive endpoints
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (strpos($uri, '/auth/login') !== false || strpos($uri, '/auth/register') !== false) {
    // Stricter rate limiting for auth endpoints: 10 requests per minute
    checkRateLimit(null, 10, 60);
} else {
    // General rate limiting: 100 requests per minute
    checkRateLimit(null, 100, 60);
}

// Load utilities
require_once __DIR__ . '/utils/Response.php';
require_once __DIR__ . '/utils/Validator.php';
require_once __DIR__ . '/utils/JWT.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';

// Get request method and URI
$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Remove base path from URI
$basePath = '/SchoolManagement/api';
$uri = str_replace($basePath, '', $uri);
$uri = trim($uri, '/');

// Split URI into segments
$segments = $uri ? explode('/', $uri) : [];

// Route the request
try {
    $router = new Router($method, $segments);
    $router->dispatch();
} catch (PDOException $e) {
    error_log("API PDO Error: " . $e->getMessage() . " in " . $e->getFile() . ":" . $e->getLine());
    Response::error('Database error: ' . $e->getMessage(), 500);
} catch (Exception $e) {
    error_log("API Error: " . $e->getMessage() . " in " . $e->getFile() . ":" . $e->getLine());
    Response::error('Error: ' . $e->getMessage(), 500);
}

/**
 * Simple Router Class
 */
class Router {
    private $method;
    private $segments;
    private $db;

    public function __construct($method, $segments) {
        $this->method = $method;
        $this->segments = $segments;
        $database = new Database();
        $this->db = $database->getConnection();
    }

    public function dispatch() {
        $resource = $this->segments[0] ?? '';

        switch ($resource) {
            case 'auth':
                require_once __DIR__ . '/controllers/AuthController.php';
                $controller = new AuthController($this->db);
                $this->handleAuth($controller);
                break;

            case 'users':
                require_once __DIR__ . '/controllers/UserController.php';
                $controller = new UserController($this->db);
                $this->handleUsers($controller);
                break;

            case 'events':
                require_once __DIR__ . '/controllers/EventController.php';
                $controller = new EventController($this->db);
                $this->handleEvents($controller);
                break;

            case 'organizations':
                require_once __DIR__ . '/controllers/OrganizationController.php';
                $controller = new OrganizationController($this->db);
                $this->handleOrganizations($controller);
                break;

            case 'attendance':
                require_once __DIR__ . '/controllers/AttendanceController.php';
                $controller = new AttendanceController($this->db);
                $this->handleAttendance($controller);
                break;

            case 'announcements':
                require_once __DIR__ . '/controllers/AnnouncementController.php';
                $controller = new AnnouncementController($this->db);
                $this->handleAnnouncements($controller);
                break;

            case 'feedback':
                require_once __DIR__ . '/controllers/FeedbackController.php';
                $controller = new FeedbackController($this->db);
                $this->handleFeedback($controller);
                break;

            case 'notifications':
                require_once __DIR__ . '/controllers/NotificationController.php';
                $controller = new NotificationController($this->db);
                $this->handleNotifications($controller);
                break;

            case 'certificates':
                require_once __DIR__ . '/controllers/CertificateController.php';
                $controller = new CertificateController($this->db);
                $this->handleCertificates($controller);
                break;

            case 'badges':
                require_once __DIR__ . '/controllers/BadgeController.php';
                $controller = new BadgeController($this->db);
                $this->handleBadges($controller);
                break;

            case 'leaderboard':
                require_once __DIR__ . '/controllers/LeaderboardController.php';
                $controller = new LeaderboardController($this->db);
                $this->handleLeaderboard($controller);
                break;

            case 'analytics':
                require_once __DIR__ . '/controllers/AnalyticsController.php';
                $controller = new AnalyticsController($this->db);
                $this->handleAnalytics($controller);
                break;

            case 'chat':
                require_once __DIR__ . '/controllers/ChatController.php';
                $controller = new ChatController($this->db);
                $this->handleChat($controller);
                break;

            case 'categories':
                require_once __DIR__ . '/controllers/CategoryController.php';
                $controller = new CategoryController($this->db);
                $this->handleCategories($controller);
                break;

            case 'upload':
                require_once __DIR__ . '/controllers/UploadController.php';
                $controller = new UploadController($this->db);
                $this->handleUpload($controller);
                break;

            case 'settings':
                require_once __DIR__ . '/controllers/SettingsController.php';
                $controller = new SettingsController($this->db);
                $this->handleSettings($controller);
                break;

            case '':
                Response::success([
                    'name' => APP_NAME,
                    'version' => APP_VERSION,
                    'status' => 'running'
                ], 'API is running');
                break;

            default:
                Response::notFound('Endpoint not found');
        }
    }

    // Auth routes
    private function handleAuth($controller) {
        $action = $this->segments[1] ?? '';

        switch ($this->method . ':' . $action) {
            case 'POST:login':
                $controller->login();
                break;
            case 'POST:register':
                $controller->register();
                break;
            case 'POST:refresh':
                $controller->refresh();
                break;
            case 'POST:logout':
                $controller->logout();
                break;
            case 'POST:forgot-password':
                $controller->forgotPassword();
                break;
            case 'POST:reset-password':
                $controller->resetPassword();
                break;
            case 'GET:me':
                $controller->me();
                break;
            case 'PUT:profile':
                $controller->updateProfile();
                break;
            case 'PUT:password':
                $controller->updatePassword();
                break;
            default:
                Response::notFound('Auth endpoint not found');
        }
    }

    // Users routes
    private function handleUsers($controller) {
        $id = $this->segments[1] ?? null;
        $action = $this->segments[2] ?? null;

        if ($id && $action) {
            switch ($this->method . ':' . $action) {
                case 'GET:badges':
                    $controller->getUserBadges($id);
                    break;
                case 'GET:events':
                    $controller->getUserEvents($id);
                    break;
                case 'GET:points-history':
                    $controller->getPointsHistory($id);
                    break;
                default:
                    Response::notFound();
            }
        } elseif ($id) {
            switch ($this->method) {
                case 'GET':
                    $controller->show($id);
                    break;
                case 'PUT':
                    $controller->update($id);
                    break;
                case 'DELETE':
                    $controller->delete($id);
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        } else {
            switch ($this->method) {
                case 'GET':
                    $controller->index();
                    break;
                case 'POST':
                    $controller->create();
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        }
    }

    // Events routes
    private function handleEvents($controller) {
        $id = $this->segments[1] ?? null;
        $action = $this->segments[2] ?? null;

        if ($id && $action) {
            switch ($this->method . ':' . $action) {
                case 'POST:register':
                    $controller->register($id);
                    break;
                case 'DELETE:register':
                    $controller->cancelRegistration($id);
                    break;
                case 'GET:registrations':
                    $controller->getRegistrations($id);
                    break;
                case 'GET:attendance':
                    $controller->getAttendance($id);
                    break;
                case 'GET:qr-code':
                    $controller->getQRCode($id);
                    break;
                case 'POST:approve':
                    $controller->approve($id);
                    break;
                case 'POST:reject':
                    $controller->reject($id);
                    break;
                case 'GET:feedback':
                    $controller->getFeedback($id);
                    break;
                case 'GET:chat':
                    $controller->getChat($id);
                    break;
                default:
                    Response::notFound();
            }
        } elseif ($id) {
            switch ($this->method) {
                case 'GET':
                    $controller->show($id);
                    break;
                case 'PUT':
                    $controller->update($id);
                    break;
                case 'DELETE':
                    $controller->delete($id);
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        } else {
            switch ($this->method) {
                case 'GET':
                    $controller->index();
                    break;
                case 'POST':
                    $controller->create();
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        }
    }

    // Organizations routes
    private function handleOrganizations($controller) {
        $id = $this->segments[1] ?? null;
        $action = $this->segments[2] ?? null;

        if ($id && $action) {
            switch ($this->method . ':' . $action) {
                case 'GET:events':
                    $controller->getEvents($id);
                    break;
                case 'GET:members':
                    $controller->getMembers($id);
                    break;
                case 'POST:members':
                    $controller->addMember($id);
                    break;
                case 'DELETE:members':
                    $controller->removeMember($id);
                    break;
                default:
                    Response::notFound();
            }
        } elseif ($id) {
            switch ($this->method) {
                case 'GET':
                    $controller->show($id);
                    break;
                case 'PUT':
                    $controller->update($id);
                    break;
                case 'DELETE':
                    $controller->delete($id);
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        } else {
            switch ($this->method) {
                case 'GET':
                    $controller->index();
                    break;
                case 'POST':
                    $controller->create();
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        }
    }

    // Attendance routes
    private function handleAttendance($controller) {
        $action = $this->segments[1] ?? null;

        switch ($this->method . ':' . $action) {
            case 'POST:scan':
                $controller->scan();
                break;
            case 'POST:manual':
                $controller->manualCheckIn();
                break;
            case 'GET:verify':
                $controller->verify();
                break;
            default:
                Response::notFound();
        }
    }

    // Announcements routes
    private function handleAnnouncements($controller) {
        $id = $this->segments[1] ?? null;

        if ($id) {
            switch ($this->method) {
                case 'GET':
                    $controller->show($id);
                    break;
                case 'PUT':
                    $controller->update($id);
                    break;
                case 'DELETE':
                    $controller->delete($id);
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        } else {
            switch ($this->method) {
                case 'GET':
                    $controller->index();
                    break;
                case 'POST':
                    $controller->create();
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        }
    }

    // Feedback routes
    private function handleFeedback($controller) {
        $id = $this->segments[1] ?? null;

        if ($id) {
            switch ($this->method) {
                case 'GET':
                    $controller->show($id);
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        } else {
            switch ($this->method) {
                case 'GET':
                    $controller->index();
                    break;
                case 'POST':
                    $controller->create();
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        }
    }

    // Notifications routes
    private function handleNotifications($controller) {
        $id = $this->segments[1] ?? null;
        $action = $this->segments[2] ?? null;

        if ($action === 'read' || $id === 'read-all') {
            if ($id === 'read-all') {
                $controller->markAllAsRead();
            } else {
                $controller->markAsRead($id);
            }
        } elseif ($id) {
            switch ($this->method) {
                case 'DELETE':
                    $controller->delete($id);
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        } else {
            switch ($this->method) {
                case 'GET':
                    $controller->index();
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        }
    }

    // Certificates routes
    private function handleCertificates($controller) {
        $id = $this->segments[1] ?? null;
        $action = $this->segments[2] ?? null;

        if ($action === 'download') {
            $controller->download($id);
        } elseif ($id === 'generate') {
            $controller->generate();
        } elseif ($id) {
            $controller->show($id);
        } else {
            switch ($this->method) {
                case 'GET':
                    $controller->index();
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        }
    }

    // Badges routes
    private function handleBadges($controller) {
        $id = $this->segments[1] ?? null;

        if ($id) {
            $controller->show($id);
        } else {
            $controller->index();
        }
    }

    // Leaderboard routes
    private function handleLeaderboard($controller) {
        $type = $this->segments[1] ?? 'all';
        $controller->index($type);
    }

    // Analytics routes
    private function handleAnalytics($controller) {
        $type = $this->segments[1] ?? 'overview';

        switch ($type) {
            case 'overview':
                $controller->overview();
                break;
            case 'events':
                $controller->events();
                break;
            case 'users':
                $controller->users();
                break;
            case 'attendance':
                $controller->attendance();
                break;
            case 'feedback':
                $controller->feedback();
                break;
            default:
                Response::notFound();
        }
    }

    // Chat routes
    private function handleChat($controller) {
        $eventId = $this->segments[1] ?? null;

        if ($eventId) {
            switch ($this->method) {
                case 'GET':
                    $controller->getMessages($eventId);
                    break;
                case 'POST':
                    $controller->sendMessage($eventId);
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        } else {
            Response::error('Event ID required', 400);
        }
    }

    // Categories routes
    private function handleCategories($controller) {
        $id = $this->segments[1] ?? null;

        if ($id) {
            switch ($this->method) {
                case 'GET':
                    $controller->show($id);
                    break;
                case 'PUT':
                    $controller->update($id);
                    break;
                case 'DELETE':
                    $controller->delete($id);
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        } else {
            switch ($this->method) {
                case 'GET':
                    $controller->index();
                    break;
                case 'POST':
                    $controller->create();
                    break;
                default:
                    Response::error('Method not allowed', 405);
            }
        }
    }

    // Upload routes
    private function handleUpload($controller) {
        $type = $this->segments[1] ?? 'image';

        if ($this->method === 'POST') {
            $controller->upload($type);
        } else {
            Response::error('Method not allowed', 405);
        }
    }

    // Settings routes
    private function handleSettings($controller) {
        switch ($this->method) {
            case 'GET':
                $controller->index();
                break;
            case 'PUT':
                $controller->update();
                break;
            default:
                Response::error('Method not allowed', 405);
        }
    }
}

