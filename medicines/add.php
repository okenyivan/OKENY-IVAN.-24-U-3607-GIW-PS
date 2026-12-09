
<?php
require_once __DIR__ . '/../includes/db.php';

$page_title = "Add Medicine";
$errors = [];

$name = "";
$category = "";
$price = "";
$quantity = "";
$expiry_date = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $name = trim($_POST["name"] ?? "");
    $category = trim($_POST["category"] ?? "");
    $price = trim($_POST["price"] ?? "");
    $quantity = trim($_POST["quantity"] ?? "");
    $expiry_date = trim($_POST["expiry_date"] ?? "");

    if ($name === "") {
        $errors[] = "Medicine name is required.";
    }

    if ($category === "") {
        $errors[] = "Category is required.";
    }

    if (!is_numeric($price) || $price <= 0) {
        $errors[] = "Enter a valid price greater than zero.";
    }

    if (!filter_var($quantity, FILTER_VALIDATE_INT) || $quantity < 0) {
        $errors[] = "Enter a valid quantity.";
    }

    if ($expiry_date === "") {
        $errors[] = "Expiry date is required.";
    }

    if (empty($errors)) {
        try {
            $stmt = $pdo->prepare("
                INSERT INTO medicines
                (name, category, price, quantity, expiry_date)
                VALUES (?, ?, ?, ?, ?)
            ");

            $stmt->execute([
                $name,
                $category,
                $price,
                $quantity,
                $expiry_date
            ]);

            header("Location: index.php?success=added");
            exit;

        } catch (PDOException $e) {
            $errors[] = "Unable to save medicine: " . $e->getMessage();
        }
    }
}

require_once __DIR__ . '/../includes/header.php';
require_once __DIR__ . '/../includes/sidebar.php';
?>

<main class="main-content">

    <header class="topbar">
        <div>
            <h1>Add Medicine</h1>
            <p>Enter medicine information below.</p>
        </div>
    </header>

    <section class="dashboard-content">

        <div class="form-container">

            <h2>Medicine Information</h2>

            <?php if (!empty($errors)): ?>
                <div class="error-message">
                    <?php foreach ($errors as $error): ?>
                        <p><?php echo htmlspecialchars($error); ?></p>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>

            <form method="POST" action="">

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
                    Save Medicine
                </button>

                <a href="index.php" class="btn-secondary">
                    Cancel
                </a>

            </form>

        </div>

    </section>

</main>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>
