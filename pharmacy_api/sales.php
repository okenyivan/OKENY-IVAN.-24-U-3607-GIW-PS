
<?php

// Set Uganda local time
date_default_timezone_set('Africa/Kampala');

// Allow requests from Expo Web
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

// ==============================
// GET: RETRIEVE SALES
// ==============================
if ($method === 'GET') {
    try {
        $stmt = $pdo->query(
            'SELECT
                s.id AS sale_id,
                s.customer_id,
                s.total,
                s.sale_date,
                c.name AS customer_name,
                si.id AS sale_item_id,
                si.medicine_id,
                m.name AS medicine_name,
                si.quantity,
                si.unit_price,
                si.subtotal
             FROM sales s
             LEFT JOIN customers c ON s.customer_id = c.id
             LEFT JOIN sale_items si ON s.id = si.sale_id
             LEFT JOIN medicines m ON si.medicine_id = m.id
             ORDER BY s.id DESC, si.id ASC'
        );

        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $sales = [];

        foreach ($rows as $row) {
            $saleId = (int)$row['sale_id'];

            if (!isset($sales[$saleId])) {
                $sales[$saleId] = [
                    'id' => $saleId,
                    'customer_id' => $row['customer_id'],
                    'customer_name' => $row['customer_name'],
                    'total' => $row['total'],
                    'sale_date' => $row['sale_date'],
                    'items' => []
                ];
            }

            if ($row['sale_item_id'] !== null) {
                $sales[$saleId]['items'][] = [
                    'sale_item_id' => (int)$row['sale_item_id'],
                    'medicine_id' => (int)$row['medicine_id'],
                    'medicine_name' => $row['medicine_name'],
                    'quantity' => (int)$row['quantity'],
                    'unit_price' => $row['unit_price'],
                    'subtotal' => $row['subtotal']
                ];
            }
        }

        echo json_encode([
            'success' => true,
            'sales' => array_values($sales)
        ]);

    } catch (Throwable $e) {
        error_log($e->getMessage());

        http_response_code(500);

        echo json_encode([
            'success' => false,
            'message' => 'Could not retrieve sales.'
        ]);
    }

    exit;
}

// ==============================
// POST: RECORD A SALE
// ==============================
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

    $customerId = $data['customer_id'] ?? null;
    $items = $data['items'] ?? null;

    // Validate customer
    if (
        $customerId !== null &&
        (
            filter_var($customerId, FILTER_VALIDATE_INT) === false ||
            (int)$customerId < 1
        )
    ) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Invalid customer ID.'
        ]);
        exit;
    }

    // Validate sale items
    if (!is_array($items) || count($items) === 0) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Add at least one medicine to the sale.'
        ]);
        exit;
    }

    if (count($items) > 100) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => 'Too many items in one sale.'
        ]);
        exit;
    }

    try {
        $pdo->beginTransaction();

        // Check customer exists
        if ($customerId !== null) {
            $checkCustomer = $pdo->prepare(
                'SELECT id FROM customers WHERE id = ?'
            );

            $checkCustomer->execute([(int)$customerId]);

            if (!$checkCustomer->fetch()) {
                throw new InvalidArgumentException(
                    'Customer not found.'
                );
            }
        }

        // Combine repeated medicine IDs into one quantity
        $aggregatedItems = [];

        foreach ($items as $item) {
            if (!is_array($item)) {
                throw new InvalidArgumentException(
                    'Invalid sale item.'
                );
            }

            $medicineId = $item['medicine_id'] ?? null;
            $quantity = $item['quantity'] ?? null;

            if (
                filter_var($medicineId, FILTER_VALIDATE_INT) === false ||
                (int)$medicineId < 1 ||
                filter_var($quantity, FILTER_VALIDATE_INT) === false ||
                (int)$quantity < 1
            ) {
                throw new InvalidArgumentException(
                    'Each item needs a valid medicine ID and quantity.'
                );
            }

            $medicineId = (int)$medicineId;
            $quantity = (int)$quantity;

            if (!isset($aggregatedItems[$medicineId])) {
                $aggregatedItems[$medicineId] = 0;
            }

            if ($aggregatedItems[$medicineId] > PHP_INT_MAX - $quantity) {
                throw new InvalidArgumentException(
                    'The requested quantity is too large.'
                );
            }

            $aggregatedItems[$medicineId] += $quantity;
        }

        // Lock medicines in a consistent order
        ksort($aggregatedItems, SORT_NUMERIC);

        $total = 0;
        $saleItems = [];
        $today = date('Y-m-d');

        foreach ($aggregatedItems as $medicineId => $quantity) {

            // Lock the medicine row while checking stock
            $stmt = $pdo->prepare(
                'SELECT id, name, price, quantity, expiry_date
                 FROM medicines
                 WHERE id = ?
                 FOR UPDATE'
            );

            $stmt->execute([(int)$medicineId]);
            $medicine = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$medicine) {
                throw new InvalidArgumentException(
                    'A selected medicine was not found.'
                );
            }

            // Check expiry date
            if ($medicine['expiry_date'] !== null) {

                $expiryDate = $medicine['expiry_date'];

                if (
                    !preg_match('/^\d{4}-\d{2}-\d{2}$/', $expiryDate)
                ) {
                    throw new InvalidArgumentException(
                        $medicine['name'] . ' has an invalid expiry date. Please correct it before selling.'
                    );
                }

                if ($expiryDate < $today) {
                    throw new InvalidArgumentException(
                        $medicine['name'] . ' has expired and cannot be sold.'
                    );
                }
            }

            // Check available stock
            $availableStock = (int)$medicine['quantity'];

            if ($availableStock <= 0) {
                throw new InvalidArgumentException(
                    $medicine['name'] . ' is out of stock.'
                );
            }

            if ($availableStock < $quantity) {
                throw new InvalidArgumentException(
                    'Not enough stock for ' . $medicine['name'] .
                    '. Available quantity: ' . $availableStock . '.'
                );
            }

            // Calculate price using database price
            $unitPrice = (float)$medicine['price'];
            $subtotal = round($unitPrice * $quantity, 2);
            $total = round($total + $subtotal, 2);

            $saleItems[] = [
                'medicine_id' => (int)$medicineId,
                'quantity' => $quantity,
                'unit_price' => $unitPrice,
                'subtotal' => $subtotal
            ];
        }

        // Save main sale record
        $stmt = $pdo->prepare(
            'INSERT INTO sales (customer_id, total)
             VALUES (?, ?)'
        );

        $stmt->execute([
            $customerId === null ? null : (int)$customerId,
            $total
        ]);

        $saleId = (int)$pdo->lastInsertId();

        // Save sale items and reduce stock
        foreach ($saleItems as $item) {

            $stmt = $pdo->prepare(
                'INSERT INTO sale_items
                    (sale_id, medicine_id, quantity, unit_price, subtotal)
                 VALUES (?, ?, ?, ?, ?)'
            );

            $stmt->execute([
                $saleId,
                $item['medicine_id'],
                $item['quantity'],
                $item['unit_price'],
                $item['subtotal']
            ]);

            // Reduce stock only when enough stock remains
            $stmt = $pdo->prepare(
                'UPDATE medicines
                 SET quantity = quantity - ?
                 WHERE id = ? AND quantity >= ?'
            );

            $stmt->execute([
                $item['quantity'],
                $item['medicine_id'],
                $item['quantity']
            ]);

            if ($stmt->rowCount() !== 1) {
                throw new RuntimeException(
                    'Stock changed while recording the sale. Please retry.'
                );
            }
        }

        // Commit everything together
        $pdo->commit();

        http_response_code(201);

        echo json_encode([
            'success' => true,
            'message' => 'Sale recorded successfully.',
            'sale_id' => $saleId,
            'total' => number_format($total, 2, '.', '')
        ]);

    } catch (InvalidArgumentException $e) {

        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        http_response_code(400);

        echo json_encode([
            'success' => false,
            'message' => $e->getMessage()
        ]);

    } catch (Throwable $e) {

        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log($e->getMessage());

        http_response_code(500);

        echo json_encode([
            'success' => false,
            'message' => 'Could not record the sale.'
        ]);
    }

    exit;
}

// Unsupported request method
header('Allow: GET, POST');
http_response_code(405);

echo json_encode([
    'success' => false,
    'message' => 'This method is not supported.'
]);

?>
