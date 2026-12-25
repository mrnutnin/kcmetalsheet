<?php
header('Content-Type: application/json');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_KCM_VISIT'] ?? '') !== '1') {
    http_response_code(403);
    exit;
}

try {
    // Keep the database outside the public site and across deployments.
    $path = getenv('KCM_VISITS_DB') ?: dirname(__DIR__) . '/kcm-visits.sqlite';
    $db = new PDO('sqlite:' . $path, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $db->exec('CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY, total INTEGER NOT NULL)');
    if (($_COOKIE['kcm_visit'] ?? '') !== '1') {
        $db->exec('INSERT INTO visits (id, total) VALUES (1, 1)
                   ON CONFLICT(id) DO UPDATE SET total = total + 1');
    }
    $total = $db->query('SELECT total FROM visits WHERE id = 1')->fetchColumn();
    if ($total === false) {
        http_response_code(503);
        exit;
    }
    setcookie('kcm_visit', '1', [
        'expires' => time() + 1800,
        'path' => '/',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    echo json_encode(['total' => (int) $total]);
} catch (PDOException $error) {
    error_log('KCM visits: ' . $error->getMessage());
    http_response_code(503);
}
