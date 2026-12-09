
<?php
require_once __DIR__ . '/../includes/db.php';

$page_title = "Record Sale";
$errors = [];
$success = "";

$customers = $pdo->query("
    SELECT id, name, phone
    FROM customers
    ORDER BY name ASC
")->fetchAll();

$medicines = $pdo->query("
    SELECT id, name, price, quantity, expiry_date
    FROM medicines
    ORDER BY name ASC
")->fetchAll();

$selectedCustomer = "";
$selectedMedicines = [];
$selectedQuantities = [];

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $selectedCustomer = $_POST['customer_id'] ?? "";

    $medicineIds = $_POST['medicine_id'] ?? [];
    $quantities = $_POST['quantity'] ?? [];

    $items = [];

    if (!is_array($medicineIds) || !is_array($quantities)) {
        $errors[] = "Invalid medicine information.";
    } else {

        foreach ($medicineIds as $index => $medicineId) {

            $medicineId = filter_var($medicineId, FILTER_VALIDATE_INT);
            $quantity = filter_var(
                $quantities[$index] ?? null,
                FILTER_VALIDATE_INT
            );

            if (!$medicineId || $medicineId <= 0) {
                continue;
            }

            if (!$quantity || $quantity <= 0) {
                $errors[] = "Enter a valid quantity for every selected medicine.";
                continue;
            }

            $items[$medicineId] = ($items[$medicineId] ?? 0) + $quantity;
        }
    }

    if (empty($items) && empty($errors)) {
        $errors[] = "Please select at least one medicine.";
    }

    if ($selectedCustomer !== "") {
        $customerId = filter_var(
            $selectedCustomer,
            FILTER_VALIDATE_INT
        );

        if (!$customerId || $customerId <= 0) {
            $errors[] = "Invalid customer selection.";
        } else {
            $checkCustomer = $pdo->prepare(
                "SELECT id FROM customers WHERE id = ?"
            );
            $checkCustomer->execute([$customerId]);

            if (!$checkCustomer->fetch()) {
                $errors[] = "Selected customer does not exist.";
            }
        }
    } else {
        $customerId = null;
    }

    if (empty($errors)) {

        try {

            $pdo->beginTransaction();

            $saleItems = [];
            $total = 0;

            foreach ($items as $medicineId => $quantity) {

                $stmt = $pdo->prepare("
                    SELECT id, name, price, quantity, expiry_date
                    FROM medicines
                    WHERE id = ?
                    FOR UPDATE
                ");

                $stmt->execute([$medicineId]);
                $medicine = $stmt->fetch();

                if (!$medicine) {
                    throw new Exception("A selected medicine was not found.");
                }

                if ((int)$medicine['quantity'] < $quantity) {
                    throw new Exception(
                        $medicine['name'] .
                        " has only " . $medicine['quantity'] .
                        " units available."
                    );
                }

                if ($medicine['expiry_date'] < date('Y-m-d')) {
                    throw new Exception(
                        $medicine['name'] . " has expired and cannot be sold."
                    );
                }

                $unitPrice = (float)$medicine['price'];
                $subtotal = round($unitPrice * $quantity, 2);

                $total += $subtotal;

                $saleItems[] = [
                    'medicine_id' => $medicineId,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'subtotal' => $subtotal
                ];
            }

            // Create the main sale record
            $sale = $pdo->prepare("
                INSERT INTO sales (customer_id, total)
                VALUES (?, ?)
            ");

            $sale->execute([$customerId, $total]);

            $saleId = $pdo->lastInsertId();

            // Save sale items and reduce stock
            foreach ($saleItems as $item) {

                $insertItem = $pdo->prepare("
                    INSERT INTO sale_items
                    (sale_id, medicine_id, quantity, unit_price, subtotal)
                    VALUES (?, ?, ?, ?, ?)
                ");

                $insertItem->execute([
                    $saleId,
                    $item['medicine_id'],
                    $item['quantity'],
                    $item['unit_price'],
                    $item['subtotal']
                ]);

                $updateStock = $pdo->prepare("
                    UPDATE medicines
                    SET quantity = quantity - ?
                    WHERE id = ?
                ");

                $updateStock->execute([
                    $item['quantity'],
                    $item['medicine_id']
                ]);
            }

            $pdo->commit();

            header("Location: index.php?success=sale_recorded");
            exit;

        } catch (Throwable $e) {

            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }

            $errors[] = $e->getMessage();
        }
    }
}

require_once __DIR__ . '/../includes/header.php';
require_once __DIR__ . '/../includes/sidebar.php';
?>

<main class="main-content">

    <header class="topbar">
        <div>
            <h1>Record Sale</h1>
            <p>Enter the details of a new pharmacy sale.</p>
        </div>
    </header>

    <section class="dashboard-content">

        <div class="form-container sale-form">

            <h2>Sale Information</h2>

            <?php if (!empty($errors)): ?>
                <div class="error-message">
                    <?php foreach ($errors as $error): ?>
                        <p><?php echo htmlspecialchars($error); ?></p>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>

            <form method="POST" id="saleForm">

                <label>Select Customer</label>

                <select name="customer_id">
                    <option value="">Walk-in Customer</option>

                    <?php foreach ($customers as $customer): ?>
                        <option
                            value="<?php echo (int)$customer['id']; ?>"
                            <?php echo (string)$selectedCustomer === (string)$customer['id'] ? 'selected' : ''; ?>
                        >
                            <?php echo htmlspecialchars($customer['name']); ?>
                            - <?php echo htmlspecialchars($customer['phone']); ?>
                        </option>
                    <?php endforeach; ?>

                </select>

                <h3 class="sale-section-title">Select Medicines</h3>

                <div id="medicineRows">

                    <div class="medicine-row">

                        <div class="medicine-field">
                            <label>Medicine</label>

                            <select name="medicine_id[]" class="medicine-select" required>

                                <option value="">Choose Medicine</option>

                                <?php foreach ($medicines as $medicine): ?>

                                    <option
                                        value="<?php echo (int)$medicine['id']; ?>"
                                        data-price="<?php echo htmlspecialchars($medicine['price']); ?>"
                                        <?php echo ((int)$medicine['quantity'] <= 0 || $medicine['expiry_date'] < date('Y-m-d')) ? 'disabled' : ''; ?>
                                    >
                                        <?php echo htmlspecialchars($medicine['name']); ?>
                                        (Stock: <?php echo (int)$medicine['quantity']; ?>)
                                        <?php echo ((int)$medicine['quantity'] <= 0 || $medicine['expiry_date'] < date('Y-m-d')) ? ' - Unavailable' : ''; ?>
                                    </option>

                                <?php endforeach; ?>

                            </select>
                        </div>

                        <div class="medicine-field">
                            <label>Quantity</label>

                            <input
                                type="number"
                                name="quantity[]"
                                class="quantity-input"
                                min="1"
                                value="1"
                                required
                            >
                        </div>

                        <button type="button"
                                class="remove-row"
                                onclick="removeMedicineRow(this)">
                            Remove
                        </button>

                    </div>

                </div>

                <button type="button"
                        class="btn-secondary"
                        id="addMedicineButton">
                    + Add Another Medicine
                </button>

                <div class="sale-total">
                    <h3>Estimated Total</h3>
                    <p id="estimatedTotal">UGX 0</p>
                    <small>Final total is calculated using database prices.</small>
                </div>

                <button type="submit" class="btn-primary">
                    Complete Sale
                </button>

                <a href="index.php" class="btn-secondary">
                    Cancel
                </a>

            </form>

        </div>

    </section>

</main>

<script>
const medicineRows = document.getElementById('medicineRows');
const addButton = document.getElementById('addMedicineButton');

function updateTotal() {

    let total = 0;

    document.querySelectorAll('.medicine-row').forEach(row => {

        const select = row.querySelector('.medicine-select');
        const quantity = row.querySelector('.quantity-input');

        const selectedOption = select.options[select.selectedIndex];

        if (selectedOption && selectedOption.dataset.price) {

            const price = parseFloat(selectedOption.dataset.price);
            const qty = parseInt(quantity.value) || 0;

            total += price * qty;
        }
    });

    document.getElementById('estimatedTotal').textContent =
        'UGX ' + total.toLocaleString('en-US');
}

function removeMedicineRow(button) {

    const rows = document.querySelectorAll('.medicine-row');

    if (rows.length > 1) {
        button.closest('.medicine-row').remove();
        updateTotal();
    } else {
        alert('At least one medicine row is required.');
    }
}

function attachRowEvents(row) {

    row.querySelector('.medicine-select')
        .addEventListener('change', updateTotal);

    row.querySelector('.quantity-input')
        .addEventListener('input', updateTotal);
}

addButton.addEventListener('click', function() {

    const firstRow = document.querySelector('.medicine-row');
    const newRow = firstRow.cloneNode(true);

    newRow.querySelector('.medicine-select').selectedIndex = 0;
    newRow.querySelector('.quantity-input').value = 1;

    medicineRows.appendChild(newRow);

    attachRowEvents(newRow);
    updateTotal();
});

document.querySelectorAll('.medicine-row').forEach(attachRowEvents);

document.getElementById('saleForm').addEventListener('submit', function(event) {

    const rows = document.querySelectorAll('.medicine-row');

    for (const row of rows) {

        const medicine = row.querySelector('.medicine-select').value;
        const quantity = parseInt(row.querySelector('.quantity-input').value);

        if (!medicine || !quantity || quantity < 1) {
            event.preventDefault();
            alert('Please select a medicine and enter a valid quantity.');
            return;
        }
    }
});
</script>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>
