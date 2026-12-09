
<?php
require_once __DIR__ . '/../includes/db.php';

$page_title = "Manage Medicines";

try {
    $stmt = $pdo->query("
        SELECT id, name, category, price, quantity, expiry_date
        FROM medicines
        ORDER BY id DESC
    ");

    $medicines = $stmt->fetchAll();

} catch (PDOException $e) {
    die("Error loading medicines: " . htmlspecialchars($e->getMessage()));
}

require_once __DIR__ . '/../includes/header.php';
require_once __DIR__ . '/../includes/sidebar.php';
?>

<main class="main-content">

    <header class="topbar">
        <div>
            <h1>Medicines</h1>
            <p>Manage your pharmacy medicines and stock.</p>
        </div>
    </header>

    <section class="dashboard-content">

        <div style="display:flex; justify-content:space-between;
                    align-items:center; margin-bottom:20px; gap:15px;">

            <div>
                <h2>Medicine List</h2>
                <p class="section-description">
                    View all medicines available in your pharmacy.
                </p>
            </div>

            <a href="add.php" class="btn-primary">
                + Add Medicine
            </a>

        </div>

        <div class="table-container">

            <table class="data-table">

                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Medicine Name</th>
                        <th>Category</th>
                        <th>Price (UGX)</th>
                        <th>Quantity</th>
                        <th>Expiry Date</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody>

                <?php if (count($medicines) > 0): ?>

                    <?php foreach ($medicines as $medicine): ?>

                        <tr>
                            <td><?php echo (int)$medicine['id']; ?></td>

                            <td>
                                <?php echo htmlspecialchars($medicine['name']); ?>
                            </td>

                            <td>
                                <?php echo htmlspecialchars($medicine['category']); ?>
                            </td>

                            <td>
                                <?php echo number_format((float)$medicine['price']); ?>
                            </td>

                            <td>
                                <?php echo (int)$medicine['quantity']; ?>
                            </td>

                            <td>
                                <?php echo htmlspecialchars($medicine['expiry_date']); ?>
                            </td>

                            <td>
                                <?php if ((int)$medicine['quantity'] <= 0): ?>
                                    <span class="status-out">Out of Stock</span>
                                <?php elseif ((int)$medicine['quantity'] <= 10): ?>
                                    <span class="status-low">Low Stock</span>
                                <?php else: ?>
                                    <span class="status-good">Available</span>
                                <?php endif; ?>
                            </td>

                            <td>
                                <a class="action-edit"
                                   href="edit.php?id=<?php echo (int)$medicine['id']; ?>">
                                    Edit
                                </a>

                                <a class="action-delete"
                                   href="delete.php?id=<?php echo (int)$medicine['id']; ?>"
                                   onclick="return confirm('Are you sure you want to delete this medicine?');">
                                    Delete
                                </a>
                            </td>
                        </tr>

                    <?php endforeach; ?>

                <?php else: ?>

                    <tr>
                        <td colspan="8" style="text-align:center;">
                            No medicines found.
                        </td>
                    </tr>

                <?php endif; ?>

                </tbody>

            </table>

        </div>

    </section>

</main>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>
