
<?php
require_once __DIR__ . '/../includes/db.php';

$page_title = "Sales";

try {
    $stmt = $pdo->query("
        SELECT 
            sales.id,
            sales.total,
            sales.sale_date,
            customers.name AS customer_name
        FROM sales
        LEFT JOIN customers
            ON sales.customer_id = customers.id
        ORDER BY sales.id DESC
    ");

    $sales = $stmt->fetchAll();

    $totalSales = $pdo->query("
        SELECT COALESCE(SUM(total), 0) FROM sales
    ")->fetchColumn();

    $todaySales = $pdo->query("
        SELECT COALESCE(SUM(total), 0)
        FROM sales
        WHERE DATE(sale_date) = CURDATE()
    ")->fetchColumn();

} catch (PDOException $e) {
    die("Sales database error: " . htmlspecialchars($e->getMessage()));
}

require_once __DIR__ . '/../includes/header.php';
require_once __DIR__ . '/../includes/sidebar.php';
?>

<main class="main-content">

    <header class="topbar">
        <div>
            <h1>Sales Management</h1>
            <p>View and manage pharmacy sales.</p>
        </div>
    </header>

    <section class="dashboard-content">

        <div class="stats-grid">

            <div class="stat-card">
                <div class="stat-icon">💰</div>
                <h3>Total Sales</h3>
                <p>UGX <?php echo number_format((float)$totalSales); ?></p>
            </div>

            <div class="stat-card">
                <div class="stat-icon">📅</div>
                <h3>Today's Sales</h3>
                <p>UGX <?php echo number_format((float)$todaySales); ?></p>
            </div>

            <div class="stat-card">
                <div class="stat-icon">🧾</div>
                <h3>Total Transactions</h3>
                <p><?php echo count($sales); ?></p>
            </div>

        </div>

        <div style="display:flex; justify-content:space-between;
                    align-items:center; margin:30px 0 20px;">

            <div>
                <h2>Sales Records</h2>
                <p class="section-description">
                    List of all recorded pharmacy sales.
                </p>
            </div>

            <a href="add.php" class="btn-primary">
                + Record Sale
            </a>

        </div>

        <div class="table-container">

            <table class="data-table">

                <thead>
                    <tr>
                        <th>Sale ID</th>
                        <th>Customer</th>
                        <th>Total Amount (UGX)</th>
                        <th>Sale Date</th>
                    </tr>
                </thead>

                <tbody>

                    <?php if (!empty($sales)): ?>

                        <?php foreach ($sales as $sale): ?>

                            <tr>
                                <td>
                                    <?php echo (int)$sale['id']; ?>
                                </td>

                                <td>
                                    <?php echo htmlspecialchars(
                                        $sale['customer_name'] ?? 'Walk-in Customer'
                                    ); ?>
                                </td>

                                <td>
                                    <?php echo number_format((float)$sale['total']); ?>
                                </td>

                                <td>
                                    <?php echo htmlspecialchars($sale['sale_date'] ?? ''); ?>
                                </td>
                            </tr>

                        <?php endforeach; ?>

                    <?php else: ?>

                        <tr>
                            <td colspan="4" style="text-align:center;">
                                No sales records found.
                            </td>
                        </tr>

                    <?php endif; ?>

                </tbody>

            </table>

        </div>

    </section>

</main>

<?php require_once __DIR__ . '/../includes/footer.php'; ?>
