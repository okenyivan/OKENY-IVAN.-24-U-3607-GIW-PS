
<?php
session_start();

require_once "includes/db.php";

if (isset($_SESSION["user_id"])) {
    header("Location: dashboard.php");
    exit;
}

$error = "";
$email = "";

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $email = trim($_POST["email"] ?? "");
    $password = $_POST["password"] ?? "";

    if ($email === "" || $password === "") {

        $error = "Please fill in all required fields.";

    } elseif ($email !== strtolower($email)) {

        $error = "Email must be entered in lowercase letters.";

    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {

        $error = "Please enter a valid email address.";

    } elseif (strlen($password) < 8) {

        $error = "Password must contain at least 8 characters.";

    } else {

        $stmt = $pdo->prepare("
            SELECT id, name, email, password_hash
            FROM users
            WHERE email = ?
            LIMIT 1
        ");

        $stmt->execute([$email]);
        $user = $stmt->fetch();

        if ($user && password_verify($password, $user["password_hash"])) {

            session_regenerate_id(true);

            $_SESSION["user_id"] = $user["id"];
            $_SESSION["user_name"] = $user["name"];
            $_SESSION["user_email"] = $user["email"];

            header("Location: dashboard.php");
            exit;

        } else {

            $error = "Incorrect email or password.";

        }
    }
}
?>

<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>Login | Pharmacy Management System</title>

    <link rel="stylesheet" href="css/style.css">

    <style>
        body {
            background: #F4F7FA;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            padding: 20px;
        }

        .login-container {
            background: white;
            width: 100%;
            max-width: 420px;
            padding: 35px;
            border-radius: 12px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.08);
        }

        .login-container h1 {
            text-align: center;
            color: #087F8C;
            margin-bottom: 10px;
        }

        .login-container p {
            text-align: center;
            color: #667085;
            margin-bottom: 25px;
        }

        .login-container label {
            display: block;
            margin-bottom: 8px;
            font-weight: bold;
        }

        .login-container input {
            width: 100%;
            padding: 12px;
            border: 1px solid #D0D5DD;
            border-radius: 6px;
            margin-bottom: 18px;
            font-size: 15px;
        }

        .login-container button {
            width: 100%;
            padding: 13px;
            background: #087F8C;
            color: white;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-size: 16px;
        }

        .login-container button:disabled {
            background: #98A2B3;
            cursor: not-allowed;
        }

        .login-error {
            background: #FEE4E2;
            color: #B42318;
            padding: 12px;
            border-radius: 6px;
            margin-bottom: 18px;
        }

        .login-container small {
            display: block;
            color: #667085;
            margin-top: -12px;
            margin-bottom: 15px;
        }
    </style>
</head>

<body>

    <div class="login-container">

        <h1>💊 Pharmacy</h1>

        <p>Pharmacy Management System</p>

        <h2 style="margin-bottom: 20px;">User Login</h2>

        <?php if ($error !== ""): ?>
            <div class="login-error">
                <?php echo htmlspecialchars($error); ?>
            </div>
        <?php endif; ?>

        <form method="POST" action="" id="loginForm">

            <label>Email Address *</label>

            <input
                type="email"
                name="email"
                value="<?php echo htmlspecialchars($email); ?>"
                placeholder="Enter your email"
                pattern="[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$"
                title="Enter a valid lowercase email address."
                maxlength="150"
                required
            >

            <label>Password *</label>

            <input
                type="password"
                name="password"
                id="password"
                placeholder="Enter your password"
                minlength="8"
                required
            >

            <small>Password must contain at least 8 characters.</small>

            <button type="submit" id="loginButton">
                Login
            </button>

        </form>

    </div>

    <script>
        document.getElementById("loginForm").addEventListener("submit", function () {
            const button = document.getElementById("loginButton");

            button.disabled = true;
            button.textContent = "Logging in...";
        });
    </script>

</body>
</html>
