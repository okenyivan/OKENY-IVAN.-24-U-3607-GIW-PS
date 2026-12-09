
<?php

// Allow requests from the Expo Web application
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');
header('Content-Type: application/json; charset=UTF-8');

// Handle browser preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Connect to database
require_once 'db.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    try {
        $stmt = $pdo->query(
            'SELECT id, name, phone, email, address, created_at
             FROM customers
             ORDER BY id DESC'
        );

        echo json_encode([
            'success' => true,
            'customers' => $stmt->fetchAll()
        ]);
    } catch (PDOException $e) {
        error_log($e->getMessage());
        http_response_code(500);

        echo json_encode([
            'success' => false,
            'message' => 'Could not retrieve customers.'
        ]);
    }

    exit;
}

if ($method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);

    if (!is_array($data)) {
        http_response_code(400);

        echo json_encode([
            'success' => false,
            'message' => 'Invalid JSON data.'
        ]);
        exit;
    }

    $name = $data['name'] ?? '';
    $phone = $data['phone'] ?? '';
    $email = $data['email'] ?? null;
    $address = $data['address'] ?? null;

    if (
        !is_string($name) || trim($name) === '' ||
        !is_string($phone) || trim($phone) === ''
    ) {
        http_response_code(400);

        echo json_encode([
            'success' => false,
            'message' => 'Customer name and phone are required.'
        ]);
        exit;
    }

    $name = trim($name);
    $phone = trim($phone);

    if (strlen($name) > 100 || strlen($phone) > 30) {
        http_response_code(400);

        echo json_encode([
            'success' => false,
            'message' => 'Name or phone number is too long.'
        ]);
        exit;
    }

    if ($email !== null && $email !== '') {
        if (
            !is_string($email) ||
            !filter_var(trim($email), FILTER_VALIDATE_EMAIL) ||
            strlen(trim($email)) > 150
        ) {
            http_response_code(400);

            echo json_encode([
                'success' => false,
                'message' => 'Enter a valid email address.'
            ]);
            exit;
        }

        $email = trim($email);
    } else {
        $email = null;
    }

    if ($address !== null && $address !== '') {
        if (!is_string($address) || strlen(trim($address)) > 255) {
            http_response_code(400);

            echo json_encode([
                'success' => false,
                'message' => 'Invalid address.'
            ]);
            exit;
        }

        $address = trim($address);
    } else {
        $address = null;
    }

    try {
        $stmt = $pdo->prepare(
            'INSERT INTO customers (name, phone, email, address)
             VALUES (?, ?, ?, ?)'
        );

        $stmt->execute([
            $name,
            $phone,
            $email,
            $address
        ]);

        http_response_code(201);

        echo json_encode([
            'success' => true,
            'message' => 'Customer added successfully.',
            'id' => (int)$pdo->lastInsertId()
        ]);

    } catch (PDOException $e) {
        error_log($e->getMessage());
        http_response_code(500);

        echo json_encode([
            'success' => false,
            'message' => 'Could not save the customer.'
        ]);
    }

    exit;
}

header('Allow: GET, POST');
http_response_code(405);

echo json_encode([
    'success' => false,
    'message' => 'This method is not supported.'
]);

?>
