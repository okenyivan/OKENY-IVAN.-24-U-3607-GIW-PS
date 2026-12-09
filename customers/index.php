
<?php
require_once __DIR__ . '/../includes/db.php';

$page_title = "Manage Customers";

try {
    $stmt = $pdo->query("
        SELECT id, name, phone, email, address, created_at
        FROM customers
        ORDER BY id DESC
    ");

    $customers = $stmt->fetchAll();

} catch (PDOException $e) {
    die("Customer database error: " . htmlspecialchars($e->getMessage()));
}

require_once __DIR__ . '/../includes/header.php';
require_once __DIR__ . '/../includes/sidebar.php';
?>

<main class="main-content">

    <header class="topbar">
        <div>
            <h1>Customer Management</h1>
            <p>Manage your pharmacy customers.</p>
        </div>
    </header>

    <section class="dashboard-content">

        <div style="display:flex; justify-content:space-between;
                    align-items:center; margin-bottom:20px;">

            <div>
                <h2>Customer Records</h2>
                <p class="section-description">
                    View and manage registered customers.
                </p>
            </div>

            <a href="add.php" class="btn-primary">
                + Add Customer
            </a>

        </div>

        <div class="table-container">

            <table class="data-table">

                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Customer Name</th>
                        <th>Phone</th>
                        <th>Email</th>
                        <th>Address</th>
                        <th>Date Registered</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>

                <?php if (!empty($customers)): ?>

                    <?php foreach ($customers as $customer): ?>

                        <tr>
                            <td><?php echo (int)$customer['id']; ?></td>

                            <td><?php echo htmlspecialchars($customer['name']); ?></td>

                            <td><?php echo htmlspecialchars($customer['phone']); ?></td>

                            <td><?php echo htmlspecialchars($customer['email'] ?? ''); ?></td>

                            <td><?php echo htmlspecialchars($customer['address'] ?? ''); ?></td>

                            <td><?php echo htmlspecialchars($customer['created_at'] ?? ''); ?></td>

                            <td>
                                <a class="action-edit"
                                   href="edit.php?id=<?php echo (int)$customer['id']; ?>">
                                    Edit
                                </a>
                            </td>
                        </tr>

                    <?php endforeach; ?>

                <?php else: ?>

                    <tr>
                        <td colspan="7" style="text-align:center;">
                            No customers found.
                        </td>
                    </tr>

                <?php endif; ?>

                </tbody>

            </table>

        </div>

    </section>

</main>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>
