
<?php
require_once __DIR__ . '/../includes/db.php';

$page_title = "Edit Customer";
$errors = [];

$id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

if (!$id || $id < 1) {
    die("Invalid customer ID.");
}

// Get existing customer
$stmt = $pdo->prepare("SELECT * FROM customers WHERE id = ?");
$stmt->execute([$id]);
$customer = $stmt->fetch();

if (!$customer) {
    die("Customer not found.");
}

// Load existing details
$name = $customer['name'];
$phone = $customer['phone'];
$email = $customer['email'] ?? '';
$address = $customer['address'] ?? '';

// Process update
if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $name = trim($_POST['name'] ?? '');
    $phone = trim($_POST['phone'] ?? '');
    $email = strtolower(trim($_POST['email'] ?? ''));
    $address = trim($_POST['address'] ?? '');

    if (!preg_match("/^[a-zA-Z ]{3,100}$/", $name)) {
        $errors[] = "Enter a valid customer name using letters and spaces.";
    }

    if (!preg_match("/^[0-9]{10}$/", $phone)) {
        $errors[] = "Phone number must contain exactly 10 digits.";
    }

    if ($email !== "" && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $errors[] = "Enter a valid email address.";
    }

    if (empty($errors)) {

        try {
            // Check duplicates, excluding this customer
            $check = $pdo->prepare("
                SELECT id FROM customers
                WHERE (phone = ? OR (email = ? AND ? <> ''))
                AND id <> ?
                LIMIT 1
            ");

            $check->execute([$phone, $email, $email, $id]);

            if ($check->fetch()) {

                $errors[] = "Another customer already uses this phone number or email.";

            } else {

                $update = $pdo->prepare("
                    UPDATE customers
                    SET name = ?, phone = ?, email = ?, address = ?
                    WHERE id = ?
                ");

                $update->execute([
                    $name,
                    $phone,
                    $email !== "" ? $email : null,
                    $address !== "" ? $address : null,
                    $id
                ]);

                header("Location: index.php?success=updated");
                exit;
            }

        } catch (PDOException $e) {

            if ($e->getCode() == "23000") {
                $errors[] = "This phone number or email is already registered.";
            } else {
                $errors[] = "Unable to update customer. Please try again.";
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
            <h1>Edit Customer</h1>
            <p>Update customer information.</p>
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

            <form method="POST" id="editCustomerForm">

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
                    id="updateCustomerBtn"
                >
                    Update Customer
                </button>

                <a href="index.php" class="btn-secondary">
                    Cancel
                </a>

            </form>

            <script>
                document.getElementById("editCustomerForm")
                    .addEventListener("submit", function () {
                        const button = document.getElementById("updateCustomerBtn");
                        button.disabled = true;
                        button.textContent = "Updating Customer...";
                    });
            </script>

        </div>

    </section>

</main>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>
