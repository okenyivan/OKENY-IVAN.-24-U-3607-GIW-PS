
<?php

echo "DB FILE IS RUNNING<br>";

$host = "localhost";
$dbname = "pharmacy_db";
$username = "root";
$password = "";

try {
    $pdo = new PDO(
        "mysql:host=$host;dbname=$dbname;charset=utf8mb4",
        $username,
        $password
    );

    echo "DATABASE CONNECTED<br>";
    echo "PDO CREATED<br>";

} catch (PDOException $e) {
    echo "DATABASE ERROR: " . $e->getMessage();
}
