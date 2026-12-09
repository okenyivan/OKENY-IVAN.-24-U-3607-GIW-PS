
<?php
require_once __DIR__ . '/../includes/db.php';

$page_title = "Delete Medicine";

$id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

if (!$id || $id <= 0) {
    die("Invalid medicine ID.");
}

// Find the medicine
$stmt = $pdo->prepare("SELECT * FROM medicines WHERE id = ?");
$stmt->execute([$id]);
$medicine = $stmt->fetch();

if (!$medicine) {
    die("Medicine not found.");
}

$error = "";

// Delete only after confirmation
if ($_SERVER["REQUEST_METHOD"] === "POST") {

    try {
        $delete = $pdo->prepare("DELETE FROM medicines WHERE id = ?");
        $delete->execute([$id]);

        header("Location: index.php?success=deleted");
        exit;

    } catch (PDOException $e) {
        $error = "This medicine could not be deleted. It may already be linked to a sales record.";
    }
}

require_once __DIR__ . '/../includes/header.php';
require_once __DIR__ . '/../includes/sidebar.php';
?>

<main class="main-content">

    <header class="topbar">
        <div>
            <h1>Delete Medicine</h1>
            <p>Confirm medicine deletion.</p>
        </div>
    </header>

    <section class="dashboard-content">

        <div class="form-container">

            <h2>Are you sure?</h2>

            <p>
                You are about to delete:
                <strong><?php echo htmlspecialchars($medicine['name']); ?></strong>
            </p>

            <?php if ($error !== ""): ?>
                <div class="error-message">
                    <?php echo htmlspecialchars($error); ?>
                </div>
            <?php endif; ?>

            <form method="POST">

                <button type="submit"
                        class="btn-delete"
                        onclick="return confirm('Are you sure you want to permanently delete this medicine?');">
                    Yes, Delete Medicine
                </button>

                <a href="index.php" class="btn-secondary">
                    Cancel
                </a>

            </form>

        </div>

    </section>

</main>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>

.btn-delete {
    background: #D92D20;
    color: white;
    padding: 12px 18px;
    border: none;
    border-radius: 6px;
    cursor: pointer;
    margin-top: 20px;
}

.btn-delete:hover {
    background: #B42318;
}
