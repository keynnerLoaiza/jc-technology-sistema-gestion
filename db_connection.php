<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}

$servername = "10.154.12.186"; 
$username = "automat";        
$password = "oki31xdc!#automat"; 
$database = "mydb";
$port = 3306; 

$conn = new mysqli($servername, $username, $password, $database, $port);
$conn->options(MYSQLI_OPT_CONNECT_TIMEOUT, 10);

// Verificar conexión
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(['error' => 'Conexión fallida: ' . $conn->connect_error]);
    exit;
}

// Obtener datos de la petición
$method = $_SERVER['REQUEST_METHOD'];
$input = json_decode(file_get_contents('php://input'), true);
$action = $_GET['action'] ?? '';

try {
    switch ($action) {
        case 'test':
            echo json_encode(['success' => true, 'message' => '✅ Conexión exitosa a la base de datos']);
            break;
            
        case 'login':
            $user = $input['username'] ?? '';
            $pass = $input['password'] ?? '';
            
            $stmt = $conn->prepare("SELECT id, userName, email, role FROM users WHERE userName = ? AND password = ?");
            $stmt->bind_param("ss", $user, $pass);
            $stmt->execute();
            $result = $stmt->get_result();
            
            if ($result->num_rows > 0) {
                $userData = $result->fetch_assoc();
                echo json_encode([
                    'success' => true,
                    'user' => $userData,
                    'token' => 'php_token_' . time()
                ]);
            } else {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Credenciales incorrectas']);
            }
            break;
            
        case 'get_projects':
            $stmt = $conn->prepare("SELECT * FROM project ORDER BY startDate DESC");
            $stmt->execute();
            $result = $stmt->get_result();
            $projects = [];
            
            while ($row = $result->fetch_assoc()) {
                $projects[] = $row;
            }
            
            echo json_encode(['success' => true, 'data' => $projects]);
            break;
            
        case 'create_project':
            $name = $input['nombre'] ?? $input['projectName'] ?? '';
            $description = $input['descripcion'] ?? $input['description'] ?? '';
            $startDate = $input['startDate'] ?? date('Y-m-d');
            $endDate = $input['endDate'] ?? null;
            $companyId = $input['company_idcompany'] ?? 1;
            
            $stmt = $conn->prepare("INSERT INTO project (projectName, description, startDate, endDate, company_idcompany) VALUES (?, ?, ?, ?, ?)");
            $stmt->bind_param("ssssi", $name, $description, $startDate, $endDate, $companyId);
            
            if ($stmt->execute()) {
                echo json_encode(['success' => true, 'data' => ['insertId' => $conn->insert_id]]);
            } else {
                throw new Exception('Error creando proyecto');
            }
            break;
            
        case 'get_users':
            $stmt = $conn->prepare("SELECT idsysuser as id, userName, email, 'user' as role, 'active' as status FROM sysuser ORDER BY userName");
            $stmt->execute();
            $result = $stmt->get_result();
            $users = [];
            
            while ($row = $result->fetch_assoc()) {
                $users[] = $row;
            }
            
            echo json_encode(['success' => true, 'data' => $users]);
            break;
            
        case 'get_services':
            $stmt = $conn->prepare("SELECT * FROM advisory_request ORDER BY created_at DESC");
            $stmt->execute();
            $result = $stmt->get_result();
            $services = [];
            
            while ($row = $result->fetch_assoc()) {
                $services[] = $row;
            }
            
            echo json_encode(['success' => true, 'data' => $services]);
            break;
            
        case 'create_service':
            $title = $input['title'] ?? '';
            $description = $input['description'] ?? '';
            $type = $input['advisory_type'] ?? '';
            $date = $input['requested_date'] ?? '';
            $time = $input['requested_time'] ?? '';
            $priority = $input['priority'] ?? 'media';
            $userId = $input['sysuser_idsysuser'] ?? 1;
            
            $stmt = $conn->prepare("INSERT INTO advisory_request (title, description, advisory_type, requested_date, requested_time, priority, sysuser_idsysuser, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'pendiente', NOW())");
            $stmt->bind_param("ssssssi", $title, $description, $type, $date, $time, $priority, $userId);
            
            if ($stmt->execute()) {
                echo json_encode(['success' => true, 'data' => ['insertId' => $conn->insert_id]]);
            } else {
                throw new Exception('Error creando servicio');
            }
            break;
            
        case 'get_tasks':
            $stmt = $conn->prepare("SELECT t.*, p.projectName FROM task t LEFT JOIN task_has_project thp ON t.idtask = thp.task_idtask LEFT JOIN project p ON thp.project_idproject = p.idproject ORDER BY t.idtask DESC");
            $stmt->execute();
            $result = $stmt->get_result();
            $tasks = [];
            
            while ($row = $result->fetch_assoc()) {
                $tasks[] = $row;
            }
            
            echo json_encode(['success' => true, 'data' => $tasks]);
            break;
            
        default:
            http_response_code(400);
            echo json_encode(['error' => 'Acción no válida']);
            break;
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}

$conn->close();
?>