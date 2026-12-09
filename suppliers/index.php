
<?php
require_once "../includes/db.php";

$page_title = "Suppliers";

$success = "";

if (isset($_GET["success"])) {
    if ($_GET["success"] === "added") {
        $success = "Supplier added successfully!";
    } elseif ($_GET["success"] === "updated") {
        $success = "Supplier information updated successfully!";
    }
}

$stmt = $pdo->query("
    SELECT id, name, company, phone, email, address, created_at
    FROM suppliers
    ORDER BY id DESC
");

$suppliers = $stmt->fetchAll();

include "../includes/header.php";
include "../includes/sidebar.php";
?>

<main class="main-content">

    <div class="topbar">
        <h1>Suppliers</h1>
    </div>

    <div class="page-content">

        <?php if ($success !== ""): ?>
            <div class="success-message">
                <?php echo htmlspecialchars($success); ?>
            </div>
        <?php endif; ?>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">

            <div>
                <h2>Supplier Management</h2>
                <p>View and manage pharmacy suppliers.</p>
            </div>

            <a href="add.php" class="btn-primary">
                + Add Supplier
            </a>

        </div>

        <div class="table-container">

            <table class="data-table">

                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Supplier Name</th>
                        <th>Company</th>
                        <th>Phone</th>
                        <th>Email</th>
                        <th>Address</th>
                        <th>Date Added</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>

                    <?php if (count($suppliers) > 0): ?>

                        <?php foreach ($suppliers as $supplier): ?>

                            <tr>
                                <td><?php echo htmlspecialchars($supplier['id']); ?></td>

                                <td><?php echo htmlspecialchars($supplier['name']); ?></td>

                                <td><?php echo htmlspecialchars($supplier['company']); ?></td>

                                <td><?php echo htmlspecialchars($supplier['phone']); ?></td>

                                <td><?php echo htmlspecialchars($supplier['email'] ?? ''); ?></td>

                                <td><?php echo htmlspecialchars($supplier['address'] ?? ''); ?></td>

                                <td><?php echo htmlspecialchars($supplier['created_at']); ?></td>

                                <td>
                                    <a href="edit.php?id=<?php echo $supplier['id']; ?>">
                                        Edit
                                    </a>
                                </td>
                            </tr>

                        <?php endforeach; ?>

                    <?php else: ?>

                        <tr>
                            <td colspan="8" style="text-align:center;">
                                No suppliers found.
                            </td>
                        </tr>

                    <?php endif; ?>

                </tbody>

            </table>

        </div>

    </div>

</main>

<?php include "../includes/footer.php"; ?>
