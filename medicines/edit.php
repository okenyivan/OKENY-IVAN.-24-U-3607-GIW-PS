
<?php
require_once __DIR__ . '/../includes/db.php';

$page_title = "Edit Medicine";
$errors = [];

$id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

if (!$id || $id <= 0) {
    die("Invalid medicine ID.");
}

// Get the medicine details
$stmt = $pdo->prepare("SELECT * FROM medicines WHERE id = ?");
$stmt->execute([$id]);
$medicine = $stmt->fetch();

if (!$medicine) {
    die("Medicine not found.");
}

$name = $medicine['name'];
$category = $medicine['category'];
$price = $medicine['price'];
$quantity = $medicine['quantity'];
$expiry_date = $medicine['expiry_date'];

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $name = trim($_POST['name'] ?? '');
    $category = trim($_POST['category'] ?? '');
    $price = trim($_POST['price'] ?? '');
    $quantity = trim($_POST['quantity'] ?? '');
    $expiry_date = trim($_POST['expiry_date'] ?? '');

    if ($name === '') {
        $errors[] = "Medicine name is required.";
    }

    if ($category === '') {
        $errors[] = "Category is required.";
    }

    if (!is_numeric($price) || $price <= 0) {
        $errors[] = "Enter a valid price greater than zero.";
    }

    if (!filter_var($quantity, FILTER_VALIDATE_INT) || $quantity < 0) {
        $errors[] = "Enter a valid quantity.";
    }

    $dateObject = DateTime::createFromFormat('Y-m-d', $expiry_date);

    if (!$dateObject || $dateObject->format('Y-m-d') !== $expiry_date) {
        $errors[] = "Enter a valid expiry date.";
    }

    if (empty($errors)) {
        try {
            $update = $pdo->prepare("
                UPDATE medicines
                SET name = ?,
                    category = ?,
                    price = ?,
                    quantity = ?,
                    expiry_date = ?
                WHERE id = ?
            ");

            $update->execute([
                $name,
                $category,
                $price,
                $quantity,
                $expiry_date,
                $id
            ]);

            header("Location: index.php?success=updated");
            exit;

        } catch (PDOException $e) {
            $errors[] = "Unable to update medicine: " . $e->getMessage();
        }
    }
}

require_once __DIR__ . '/../includes/header.php';
require_once __DIR__ . '/../includes/sidebar.php';
?>

<main class="main-content">

    <header class="topbar">
        <div>
            <h1>Edit Medicine</h1>
            <p>Update medicine information.</p>
        </div>
    </header>

    <section class="dashboard-content">

        <div class="form-container">

            <h2>Update Medicine Details</h2>

            <?php if (!empty($errors)): ?>
                <div class="error-message">
                    <?php foreach ($errors as $error): ?>
                        <p><?php echo htmlspecialchars($error); ?></p>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>

            <form method="POST">

                <label>Medicine Name</label>
                <input type="text" name="name"
                       value="<?php echo htmlspecialchars($name); ?>"
                       required>

                <label>Category</label>
                <input type="text" name="category"
                       value="<?php echo htmlspecialchars($category); ?>"
                       required>

                <label>Price (UGX)</label>
                <input type="number" name="price"
                       min="0.01" step="0.01"
                       value="<?php echo htmlspecialchars($price); ?>"
                       required>

                <label>Quantity</label>
                <input type="number" name="quantity"
                       min="0" step="1"
                       value="<?php echo htmlspecialchars($quantity); ?>"
                       required>

                <label>Expiry Date</label>
                <input type="date" name="expiry_date"
                       value="<?php echo htmlspecialchars($expiry_date); ?>"
                       required>

                <button type="submit" class="btn-primary">
                    Update Medicine
                </button>

                <a href="index.php" class="btn-secondary">
                    Cancel
                </a>

            </form>

        </div>

    </section>

</main>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>
