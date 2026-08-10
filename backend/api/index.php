<?php

if (isset($_GET['debug']) && $_GET['debug'] === '1') {
    http_response_code(200);
    header('Content-Type: application/json');
    echo json_encode([
        'php_version' => PHP_VERSION,
        'cwd' => getcwd(),
        'public_exists' => file_exists(__DIR__ . '/../public/index.php'),
        'bootstrap_exists' => file_exists(__DIR__ . '/../bootstrap/app.php'),
        'tmp_writable' => is_writable('/tmp'),
        'env_keys' => array_keys($_ENV)
    ]);
    exit;
}

// Reenviar la solicitud a public/index.php
require __DIR__ . '/../public/index.php';
