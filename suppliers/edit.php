
<?php
require_once "../includes/db.php";

$page_title = "Edit Supplier";
$error = "";

$id = filter_input(INPUT_GET, "id", FILTER_VALIDATE_INT);

if (!$id || $id < 1) {
    die("Invalid supplier ID.");
}

$stmt = $pdo->prepare("SELECT * FROM suppliers WHERE id = ?");
$stmt->execute([$id]);
$supplier = $stmt->fetch();

if (!$supplier) {
    die("Supplier not found.");
}

$name = $supplier["name"];
$company = $supplier["company"];
$phone = $supplier["phone"];
$email = $supplier["email"] ?? "";
$address = $supplier["address"] ?? "";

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
                UPDATE suppliers
                SET name = ?, company = ?, phone = ?, email = ?, address = ?
                WHERE id = ?
            ");

            $stmt->execute([
                $name,
                $company,
                $phone,
                $email !== "" ? $email : null,
                $address !== "" ? $address : null,
                $id
            ]);

            header("Location: index.php?success=updated");
            exit;

        } catch (PDOException $e) {
            $error = "Unable to update supplier. Please try again.";
        }
    }
}

include "../includes/header.php";
include "../includes/sidebar.php";
?>

<main class="main-content">

    <div class="topbar">
        <h1>Edit Supplier</h1>
    </div>

    <div class="page-content">

        <div class="form-container">

            <h2>Update Supplier Information</h2>

            <?php if ($error !== ""): ?>
                <div class="error-message">
                    <?php echo htmlspecialchars($error); ?>
                </div>
            <?php endif; ?>

            <form method="POST" action="">

                <label>Supplier Name *</label>
                <input type="text" name="name"
                    value="<?php echo htmlspecialchars($name); ?>"
                    required minlength="3" maxlength="100">

                <label>Company Name *</label>
                <input type="text" name="company"
                    value="<?php echo htmlspecialchars($company); ?>"
                    required maxlength="150">

                <label>Phone Number *</label>
                <input type="tel" name="phone"
                    value="<?php echo htmlspecialchars($phone); ?>"
                    required pattern="[0-9]{10}" maxlength="10">

                <label>Email Address</label>
                <input type="email" name="email"
                    value="<?php echo htmlspecialchars($email); ?>"
                    maxlength="150">

                <label>Address</label>
                <input type="text" name="address"
                    value="<?php echo htmlspecialchars($address); ?>"
                    maxlength="255">

                <button type="submit" class="btn-primary">
                    Update Supplier
                </button>

                <a href="index.php" class="btn-secondary">
                    Cancel
                </a>

            </form>

        </div>

    </div>

</main>

<?php include "../includes/footer.php"; ?>
