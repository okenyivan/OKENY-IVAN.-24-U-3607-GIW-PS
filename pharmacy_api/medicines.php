
<?php

// Allow requests from Expo Web
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');
header('Content-Type: application/json; charset=UTF-8');

// Handle browser preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once 'db.php';

$method = $_SERVER['REQUEST_METHOD'];

// Send JSON response
function sendResponse($status, $data) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

// Validate medicine details
function validateMedicine($data) {

    $name = $data['name'] ?? '';
    $category = $data['category'] ?? null;
    $price = $data['price'] ?? null;
    $quantity = $data['quantity'] ?? null;
    $expiryDate = $data['expiry_date'] ?? null;
    $supplierId = $data['supplier_id'] ?? null;

    // Medicine name
    if (!is_string($name) || trim($name) === '') {
        throw new InvalidArgumentException(
            'Medicine name is required.'
        );
    }

    $name = trim($name);

    if (strlen($name) > 150) {
        throw new InvalidArgumentException(
            'Medicine name cannot exceed 150 characters.'
        );
    }

    // Category
    if ($category !== null) {
        if (!is_string($category)) {
            throw new InvalidArgumentException(
                'Invalid medicine category.'
            );
        }

        $category = trim($category);

        if ($category === '') {
            $category = null;
        } elseif (!preg_match('/^[a-zA-Z ]{2,50}$/', $category)) {
            throw new InvalidArgumentException(
                'Category must contain 2 to 50 letters and spaces only.'
            );
        }
    }

    // Price
    if (
        !is_numeric($price) ||
        !is_finite((float)$price) ||
        (float)$price < 0
    ) {
        throw new InvalidArgumentException(
            'Enter a valid, non-negative medicine price.'
        );
    }

    // Quantity
    if (
        filter_var($quantity, FILTER_VALIDATE_INT) === false ||
        (int)$quantity < 0
    ) {
        throw new InvalidArgumentException(
            'Quantity must be a whole number of zero or more.'
        );
    }

    // Expiry date
    if ($expiryDate !== null && $expiryDate !== '') {

        if (!is_string($expiryDate)) {
            throw new InvalidArgumentException(
                'Invalid expiry date.'
            );
        }

        $date = DateTime::createFromFormat('!Y-m-d', $expiryDate);

        if (!$date || $date->format('Y-m-d') !== $expiryDate) {
            throw new InvalidArgumentException(
                'Expiry date must use YYYY-MM-DD format.'
            );
        }

    } else {
        $expiryDate = null;
    }

    // Supplier
    if ($supplierId !== null && $supplierId !== '') {

        if (
            filter_var($supplierId, FILTER_VALIDATE_INT) === false ||
            (int)$supplierId < 1
        ) {
            throw new InvalidArgumentException(
                'Invalid supplier ID.'
            );
        }

        $supplierId = (int)$supplierId;

    } else {
        $supplierId = null;
    }

    return [
        'name' => $name,
        'category' => $category,
        'price' => (float)$price,
        'quantity' => (int)$quantity,
        'expiry_date' => $expiryDate,
        'supplier_id' => $supplierId
    ];
}

// ==============================
// GET: VIEW MEDICINES
// ==============================
if ($method === 'GET') {

    try {
        $stmt = $pdo->query(
            'SELECT id, name, category, price, quantity,
                    expiry_date, supplier_id, created_at
             FROM medicines
             ORDER BY id DESC'
        );

        sendResponse(200, [
            'success' => true,
            'medicines' => $stmt->fetchAll(PDO::FETCH_ASSOC)
        ]);

    } catch (Throwable $e) {

        error_log($e->getMessage());

        sendResponse(500, [
            'success' => false,
            'message' => 'Could not retrieve medicines.'
        ]);
    }
}

// Read JSON for POST and PUT
if ($method === 'POST' || $method === 'PUT') {

    $data = json_decode(file_get_contents('php://input'), true);

    if (!is_array($data)) {
        sendResponse(400, [
            'success' => false,
            'message' => 'Invalid JSON data.'
        ]);
    }

    try {

        $medicine = validateMedicine($data);

        // Check supplier if one was selected
        if ($medicine['supplier_id'] !== null) {

            $checkSupplier = $pdo->prepare(
                'SELECT id FROM suppliers WHERE id = ?'
            );

            $checkSupplier->execute([
                $medicine['supplier_id']
            ]);

            if (!$checkSupplier->fetch()) {
                throw new InvalidArgumentException(
                    'Selected supplier does not exist.'
                );
            }
        }

        // ==============================
        // POST: ADD MEDICINE
        // ==============================
        if ($method === 'POST') {

            $stmt = $pdo->prepare(
                'INSERT INTO medicines
                    (name, category, price, quantity,
                     expiry_date, supplier_id)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );

            $stmt->execute([
                $medicine['name'],
                $medicine['category'],
                $medicine['price'],
                $medicine['quantity'],
                $medicine['expiry_date'],
                $medicine['supplier_id']
            ]);

            sendResponse(201, [
                'success' => true,
                'message' => 'Medicine added successfully.',
                'id' => (int)$pdo->lastInsertId()
            ]);
        }

        // ==============================
        // PUT: EDIT MEDICINE
        // ==============================
        if ($method === 'PUT') {

            $id = $data['id'] ?? null;

            if (
                filter_var($id, FILTER_VALIDATE_INT) === false ||
                (int)$id < 1
            ) {
                throw new InvalidArgumentException(
                    'A valid medicine ID is required for editing.'
                );
            }

            $id = (int)$id;

            // Confirm medicine exists
            $checkMedicine = $pdo->prepare(
                'SELECT id FROM medicines WHERE id = ?'
            );

            $checkMedicine->execute([$id]);

            if (!$checkMedicine->fetch()) {
                throw new InvalidArgumentException(
                    'Medicine not found.'
                );
            }

            // Update medicine details
            $stmt = $pdo->prepare(
                'UPDATE medicines
                 SET name = ?,
                     category = ?,
                     price = ?,
                     quantity = ?,
                     expiry_date = ?,
                     supplier_id = ?
                 WHERE id = ?'
            );

            $stmt->execute([
                $medicine['name'],
                $medicine['category'],
                $medicine['price'],
                $medicine['quantity'],
                $medicine['expiry_date'],
                $medicine['supplier_id'],
                $id
            ]);

            sendResponse(200, [
                'success' => true,
                'message' => 'Medicine updated successfully.',
                'id' => $id
            ]);
        }

    } catch (InvalidArgumentException $e) {

        sendResponse(400, [
            'success' => false,
            'message' => $e->getMessage()
        ]);

    } catch (Throwable $e) {

        error_log($e->getMessage());

        sendResponse(500, [
            'success' => false,
            'message' => 'Could not save medicine details.'
        ]);
    }
}

// Unsupported method
header('Allow: GET, POST, PUT, OPTIONS');

sendResponse(405, [
    'success' => false,
    'message' => 'This method is not supported.'
]);

?>
