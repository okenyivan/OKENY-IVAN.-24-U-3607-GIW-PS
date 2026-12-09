
<?php
// Start user session
session_start();

// Protect dashboard from unauthorized access
if (!isset($_SESSION["user_id"])) {
    header("Location: login.php");
    exit;
}

error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once __DIR__ . '/includes/db.php';

$page_title = "Dashboard";

// Get logged-in user's name
$adminName = $_SESSION["user_name"] ?? "Administrator";

try {

    // Total medicines
    $totalMedicines = $pdo->query(
        "SELECT COUNT(*) FROM medicines"
    )->fetchColumn();

    // Today's sales
    $todaySales = $pdo->query(
        "SELECT COALESCE(SUM(total), 0)
         FROM sales
         WHERE DATE(sale_date) = CURDATE()"
    )->fetchColumn();

    // Medicines with 10 or fewer units
    $lowStock = $pdo->query(
        "SELECT COUNT(*) FROM medicines
         WHERE quantity <= 10"
    )->fetchColumn();

    // Medicines expiring within the next 30 days
    $expiring = $pdo->query(
        "SELECT COUNT(*) FROM medicines
         WHERE expiry_date BETWEEN CURDATE()
         AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)"
    )->fetchColumn();

    // Total customers
    $totalCustomers = $pdo->query(
        "SELECT COUNT(*) FROM customers"
    )->fetchColumn();

    // Total suppliers
    $totalSuppliers = $pdo->query(
        "SELECT COUNT(*) FROM suppliers"
    )->fetchColumn();

} catch (PDOException $e) {

    die("Dashboard database error: " .
        htmlspecialchars($e->getMessage()));

}

require_once __DIR__ . '/includes/header.php';
require_once __DIR__ . '/includes/sidebar.php';
?>

<main class="main-content">

    <header class="topbar">

        <div>
            <h1>Dashboard</h1>
            <p>Welcome to Pharmacy Management System</p>
        </div>

        <div class="admin-info">

            <span>
                <?php echo htmlspecialchars($adminName); ?>
            </span>

            <div class="admin-avatar">
                <?php echo strtoupper(substr($adminName, 0, 1)); ?>
            </div>

        </div>

    </header>

    <section class="dashboard-content">

        <h2>Overview</h2>

        <p class="section-description">
            Here is a summary of your pharmacy activities.
        </p>

        <div class="stats-grid">

            <div class="stat-card">
                <div class="stat-icon">💊</div>
                <h3>Total Medicines</h3>
                <p>
                    <?php echo number_format((int)$totalMedicines); ?>
                </p>
            </div>

            <div class="stat-card">
                <div class="stat-icon">💰</div>
                <h3>Today's Sales</h3>
                <p>
                    UGX <?php echo number_format((float)$todaySales); ?>
                </p>
            </div>

            <div class="stat-card">
                <div class="stat-icon">⚠️</div>
                <h3>Low Stock</h3>
                <p>
                    <?php echo number_format((int)$lowStock); ?>
                </p>
            </div>

            <div class="stat-card">
                <div class="stat-icon">📅</div>
                <h3>Expiring Medicines</h3>
                <p>
                    <?php echo number_format((int)$expiring); ?>
                </p>
            </div>

            <div class="stat-card">
                <div class="stat-icon">👥</div>
                <h3>Total Customers</h3>
                <p>
                    <?php echo number_format((int)$totalCustomers); ?>
                </p>
            </div>

            <div class="stat-card">
                <div class="stat-icon">🚚</div>
                <h3>Total Suppliers</h3>
                <p>
                    <?php echo number_format((int)$totalSuppliers); ?>
                </p>
            </div>

        </div>

        <div class="welcome-card">

            <h2>Pharmacy Management System</h2>

            <p>
                Manage your medicines, record sales, manage customers
                and suppliers, and monitor your pharmacy activities
                from one central dashboard.
            </p>

        </div>

    </section>

</main>

<?php require_once __DIR__ . '/includes/footer.php'; ?>
