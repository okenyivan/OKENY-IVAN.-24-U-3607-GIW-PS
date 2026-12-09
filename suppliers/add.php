
<?php
require_once "../includes/db.php";

$page_title = "Add Supplier";
$error = "";

$name = "";
$company = "";
$phone = "";
$email = "";
$address = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $name = trim($_POST["name"] ?? "");
    $company = trim($_POST["company"] ?? "");
    $phone = trim($_POST["phone"] ?? "");
    $email = strtolower(trim($_POST["email"] ?? ""));
    $address = trim($_POST["address"] ?? "");

    if ($name === "" || $company === "" || $phone === "") {
        $error = "Please fill in all required fields.";

    } elseif (!preg_match("/^[a-zA-Z ]{3,100}$/", $name)) {
        $error = "Supplier name must contain letters and spaces only.";

    } elseif (!preg_match("/^[0-9]{10}$/", $phone)) {
        $error = "Phone number must contain exactly 10 digits.";

    } elseif ($email !== "" && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $error = "Please enter a valid email address.";

    } else {

        try {
            $stmt = $pdo->prepare("
                INSERT INTO suppliers (name, company, phone, email, address)
                VALUES (?, ?, ?, ?, ?)
            ");

            $stmt->execute([
                $name,
                $company,
                $phone,
                $email !== "" ? $email : null,
                $address !== "" ? $address : null
            ]);

            header("Location: index.php?success=added");
            exit;

        } catch (PDOException $e) {
            $error = "Unable to save supplier. Please try again.";
        }
    }
}

include "../includes/header.php";
include "../includes/sidebar.php";
?>

<main class="main-content">

    <div class="topbar">
        <h1>Add Supplier</h1>
    </div>

    <div class="page-content">

        <div class="form-container">

            <h2>Supplier Information</h2>

            <?php if ($error !== ""): ?>
                <div class="error-message">
                    <?php echo htmlspecialchars($error); ?>
                </div>
            <?php endif; ?>

            <form method="POST" action="">

                <label>Supplier Name *</label>
                <input
                    type="text"
                    name="name"
                    value="<?php echo htmlspecialchars($name); ?>"
                    required
                    minlength="3"
                    maxlength="100"
                >

                <label>Company Name *</label>
                <input
                    type="text"
                    name="company"
                    value="<?php echo htmlspecialchars($company); ?>"
                    required
                    maxlength="150"
                >

                <label>Phone Number *</label>
                <input
                    type="tel"
                    name="phone"
                    value="<?php echo htmlspecialchars($phone); ?>"
                    required
                    pattern="[0-9]{10}"
                    maxlength="10"
                    placeholder="e.g. 0771234567"
                >

                <label>Email Address</label>
                <input
                    type="email"
                    name="email"
                    value="<?php echo htmlspecialchars($email); ?>"
                    maxlength="150"
                    placeholder="example@gmail.com"
                >

                <label>Address</label>
                <input
                    type="text"
                    name="address"
                    value="<?php echo htmlspecialchars($address); ?>"
                    maxlength="255"
                    placeholder="Enter supplier address"
                >

                <button type="submit" class="btn-primary">
                    Save Supplier
                </button>

                <a href="index.php" class="btn-secondary">
                    Cancel
                </a>

            </form>

        </div>

    </div>

</main>

<?php include "../includes/footer.php"; ?>
