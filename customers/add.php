
<?php
require_once __DIR__ . '/../includes/db.php';

$page_title = "Add Customer";
$errors = [];

$name = "";
$phone = "";
$email = "";
$address = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $name = trim($_POST['name'] ?? '');
    $phone = trim($_POST['phone'] ?? '');
    $email = strtolower(trim($_POST['email'] ?? ''));
    $address = trim($_POST['address'] ?? '');

    // Validate customer name
    if (!preg_match("/^[a-zA-Z ]{3,100}$/", $name)) {
        $errors[] = "Enter a valid customer name using letters and spaces.";
    }

    // Validate phone number
    if (!preg_match("/^[0-9]{10}$/", $phone)) {
        $errors[] = "Phone number must contain exactly 10 digits.";
    }

    // Validate email
    if ($email !== "" && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors[] = "Enter a valid email address.";
    }

    if (empty($errors)) {

        try {

            // Check for existing customer
            $check = $pdo->prepare("
                SELECT id FROM customers
                WHERE phone = ?
                   OR (email = ? AND ? <> '')
                LIMIT 1
            ");

            $check->execute([$phone, $email, $email]);

            if ($check->fetch()) {

                $errors[] = "A customer with this phone number or email already exists.";

            } else {

                // Save customer
                $stmt = $pdo->prepare("
                    INSERT INTO customers (name, phone, email, address)
                    VALUES (?, ?, ?, ?)
                ");

                $stmt->execute([
                    $name,
                    $phone,
                    $email !== "" ? $email : null,
                    $address !== "" ? $address : null
                ]);

                header("Location: index.php?success=added");
                exit;
            }

        } catch (PDOException $e) {

            if ($e->getCode() == 23000) {
                $errors[] = "This phone number or email is already registered.";
            } else {
                $errors[] = "Unable to register customer. Please try again.";
            }
        }
    }
}

require_once __DIR__ . '/../includes/header.php';
require_once __DIR__ . '/../includes/sidebar.php';
?>

<main class="main-content">

    <header class="topbar">
        <div>
            <h1>Add Customer</h1>
            <p>Register a new pharmacy customer.</p>
        </div>
    </header>

    <section class="dashboard-content">

        <div class="form-container">

            <h2>Customer Information</h2>

            <?php if (!empty($errors)): ?>
                <div class="error-message">
                    <?php foreach ($errors as $error): ?>
                        <p><?php echo htmlspecialchars($error); ?></p>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>

            <form method="POST" id="customerForm">

                <label>Customer Name</label>
                <input
                    type="text"
                    name="name"
                    value="<?php echo htmlspecialchars($name); ?>"
                    required
                >

                <label>Phone Number</label>
                <input
                    type="text"
                    name="phone"
                    maxlength="10"
                    pattern="[0-9]{10}"
                    value="<?php echo htmlspecialchars($phone); ?>"
                    placeholder="0771234567"
                    required
                >

                <label>Email Address</label>
                <input
                    type="email"
                    name="email"
                    value="<?php echo htmlspecialchars($email); ?>"
                >

                <label>Address</label>
                <input
                    type="text"
                    name="address"
                    value="<?php echo htmlspecialchars($address); ?>"
                >

                <button
                    type="submit"
                    class="btn-primary"
                    id="saveCustomerBtn"
                >
                    Save Customer
                </button>

                <a href="index.php" class="btn-secondary">
                    Cancel
                </a>

            </form>

            <script>
                document.getElementById("customerForm")
                    .addEventListener("submit", function () {

                        const button = document.getElementById("saveCustomerBtn");

                        button.disabled = true;
                        button.textContent = "Saving Customer...";
                    });
            </script>

        </div>

    </section>

</main>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>
