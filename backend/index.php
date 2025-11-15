<?php
/**
 * DormSmart API - Main Router
 * Entry point for all API requests
 */

header('Content-Type: application/json; charset=utf-8');
// Configure CORS: allow explicit origin or fall back to wildcard for development
$allowedOrigins = isset($_ENV['CORS_ORIGIN']) ? array_map('trim', explode(',', $_ENV['CORS_ORIGIN'])) : ['*'];
$requestOrigin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array('*', $allowedOrigins, true)) {
    header('Access-Control-Allow-Origin: *');
} elseif ($requestOrigin && in_array($requestOrigin, $allowedOrigins, true)) {
    header('Access-Control-Allow-Origin: ' . $requestOrigin);
} else {
    // Fallback to first configured origin to avoid empty header
    header('Access-Control-Allow-Origin: ' . ($allowedOrigins[0] ?? '*'));
}
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Access-Control-Allow-Credentials: true');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Load environment variables
require_once __DIR__ . '/config/env.php';

// Load configuration
require_once __DIR__ . '/config/database.php';
require_once __DIR__ . '/config/constants.php';

// Load helper functions
require_once __DIR__ . '/helpers/response.php';
require_once __DIR__ . '/helpers/auth.php';

// Create database connection
$db = new Database();
$connection = $db->getConnection();

// Parse request
$request_uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$request_method = $_SERVER['REQUEST_METHOD'];

// Remove API prefix
$request_uri = str_replace('/api', '', $request_uri);
$request_uri = trim($request_uri, '/');

// Route the request
$routes = explode('/', $request_uri);
$resource = $routes[0] ?? '';
$id = $routes[1] ?? null;

try {
    // Health check endpoint
    if ($resource === 'health') {
        $health_status = [
            'status' => 'ok',
            'timestamp' => date('c'),
            'database' => 'disconnected',
            'api' => 'running'
        ];
        
        try {
            $result = $connection->query("SELECT 1");
            $health_status['database'] = 'connected';
        } catch (Exception $e) {
            $health_status['database'] = 'error: ' . $e->getMessage();
            $health_status['status'] = 'degraded';
        }
        
        http_response_code(200);
        echo json_encode($health_status);
        exit;
    }
    
    // Route to appropriate controller
    switch ($resource) {
        case 'auth':
            require_once __DIR__ . '/controllers/AuthController.php';
            $controller = new AuthController($connection);
            $controller->handleRequest($request_method, $routes);
            break;

        case 'users':
            require_once __DIR__ . '/controllers/UserController.php';
            $controller = new UserController($connection);
            $controller->handleRequest($request_method, $id, $routes);
            break;

        case 'admin':
            require_once __DIR__ . '/controllers/AdminController.php';
            $controller = new AdminController($connection);
            $controller->handleRequest($request_method, $routes);
            break;

        case 'dorms':
            require_once __DIR__ . '/controllers/DormController.php';
            $controller = new DormController($connection);
            $controller->handleRequest($request_method, $id);
            break;

        case 'maintenance-requests':
            require_once __DIR__ . '/controllers/MaintenanceController.php';
            $controller = new MaintenanceController($connection);
            $controller->handleRequest($request_method, $id, $routes);
            break;

        case 'notifications':
            require_once __DIR__ . '/controllers/NotificationController.php';
            $controller = new NotificationController($connection);
            $controller->handleRequest($request_method, $id, $routes);
            break;

        case 'roommate-group':
            require_once __DIR__ . '/controllers/RoommateController.php';
            $controller = new RoommateController($connection);
            $controller->handleRequest($request_method, $routes);
            break;

        case 'bills':
            require_once __DIR__ . '/controllers/BillController.php';
            $controller = new BillController($connection);
            $controller->handleRequest($request_method, $id, $routes);
            break;

        case 'events':
            require_once __DIR__ . '/controllers/EventController.php';
            $controller = new EventController($connection);
            $controller->handleRequest($request_method, $id, $routes);
            break;

        case 'grocery-items':
            require_once __DIR__ . '/controllers/GroceryController.php';
            $controller = new GroceryController($connection);
            $controller->handleRequest($request_method, $id, $routes);
            break;

        case 'cycles':
            require_once __DIR__ . '/controllers/ClassController.php';
            $controller = new ClassController($connection);
            if ($request_method === 'GET' && !isset($routes[1])) {
                $controller->getAllCycles();
            } elseif ($request_method === 'GET' && isset($routes[1]) && isset($routes[2]) && $routes[2] === 'specializations') {
                $controller->getSpecializationsByCycle($routes[1]);
            } elseif ($request_method === 'POST') {
                $controller->createCycle();
            } elseif ($request_method === 'PUT' && isset($routes[1])) {
                $controller->updateCycle($routes[1]);
            } elseif ($request_method === 'DELETE' && isset($routes[1])) {
                $controller->deleteCycle($routes[1]);
            } else {
                respondError('Endpoint not found', 404);
            }
            break;

        case 'specializations':
            require_once __DIR__ . '/controllers/ClassController.php';
            $controller = new ClassController($connection);
            if ($request_method === 'POST') {
                $controller->createSpecialization();
            } elseif ($request_method === 'DELETE' && isset($routes[1])) {
                $controller->deleteSpecialization($routes[1]);
            } else {
                respondError('Endpoint not found', 404);
            }
            break;

        case 'classes':
            require_once __DIR__ . '/controllers/ClassesController.php';
            $controller = new ClassesController($connection);
            if ($request_method === 'GET' && !isset($routes[1])) {
                $controller->getAllClasses();
            } elseif ($request_method === 'POST') {
                $controller->createClass();
            } elseif ($request_method === 'DELETE' && isset($routes[1])) {
                $controller->deleteClass($routes[1]);
            } else {
                respondError('Endpoint not found', 404);
            }
            break;

        case 'students':
            require_once __DIR__ . '/controllers/StudentController.php';
            $controller = new StudentController($connection);
            if ($request_method === 'GET' && !isset($routes[1])) {
                $controller->getAllStudents();
            } elseif ($request_method === 'GET' && isset($routes[1])) {
                $controller->getStudentById($routes[1]);
            } elseif ($request_method === 'POST') {
                $controller->createStudent();
            } elseif ($request_method === 'PUT' && isset($routes[1])) {
                $controller->updateStudent($routes[1]);
            } elseif ($request_method === 'DELETE' && isset($routes[1])) {
                $controller->deleteStudent($routes[1]);
            } else {
                respondError('Endpoint not found', 404);
            }
            break;

        default:
            respondError('Endpoint not found', 404);
    }

} catch (Exception $e) {
    respondError($e->getMessage(), 500);
}
