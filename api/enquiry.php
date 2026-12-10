<?php
// Receives the website enquiry form, validates it, stores it and emails the team.
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function respond(int $code, array $body): void {
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond(405, ['ok' => false, 'message' => 'Method not allowed.']);
}

$cfg = require __DIR__ . '/config.php';
require __DIR__ . '/lib/mailer.php';

// Same-origin check: browsers send Origin on POST fetches.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$host = $_SERVER['HTTP_HOST'] ?? '';
if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== explode(':', $host)[0]) {
    respond(403, ['ok' => false, 'message' => 'Forbidden.']);
}

$field = static function (string $k, int $max): string {
    $v = $_POST[$k] ?? '';
    if (!is_string($v)) return '';
    $v = trim(str_replace("\0", '', $v));
    return mb_substr($v, 0, $max);
};
$oneLine = static fn(string $s): string => trim(preg_replace('/[\r\n\t]+/', ' ', $s) ?? '');

$data = [
    'name'    => $oneLine($field('name', 100)),
    'company' => $oneLine($field('company', 120)),
    'email'   => $oneLine($field('email', 160)),
    'phone'   => $oneLine($field('phone', 20)),
    'topic'   => $oneLine($field('topic', 40)),
    'part'    => $oneLine($field('part', 40)),
    'message' => $field('message', 4000),
];

// Honeypot: real people never fill this. Pretend success so bots learn nothing.
if ($field('website', 200) !== '') {
    respond(200, ['ok' => true, 'message' => 'Thank you — your enquiry has reached our team.']);
}
// Timing: the page stamps the load time in milliseconds.
$t = (int) ($_POST['t'] ?? 0);
$age = time() - intdiv($t, 1000);
if ($t <= 0 || $age < $cfg['min_seconds'] || $age > 86400) {
    respond(400, ['ok' => false, 'message' => 'Please reload the page and try again.']);
}

$topics = ['Product / quotation', 'New development', 'Supplier / vendor', 'Careers', 'Other'];
if (!in_array($data['topic'], $topics, true)) $data['topic'] = 'Other';

$errors = [];
if (mb_strlen($data['name']) < 2) $errors['name'] = 'Please enter your name.';
if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Please enter a valid email.';
if (!preg_match('/^[0-9+\-\s()]{7,20}$/', $data['phone']) || strlen(preg_replace('/\D/', '', $data['phone'])) < 7) $errors['phone'] = 'Please enter a valid phone number.';
if (mb_strlen($data['message']) < 5) $errors['message'] = 'Please tell us a little about what you need.';
if ($errors) {
    respond(422, ['ok' => false, 'message' => 'Please check the highlighted fields.', 'errors' => $errors]);
}

// Rate limit per IP (hashed, never stored in clear).
$ipHash = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|kw');
$dir = dirname($cfg['rate_file']);
if (!is_dir($dir)) @mkdir($dir, 0750, true);
$fh = @fopen($cfg['rate_file'], 'c+');
if ($fh) {
    flock($fh, LOCK_EX);
    $rates = json_decode(stream_get_contents($fh) ?: '{}', true) ?: [];
    $now = time();
    foreach ($rates as $k => $list) {
        $rates[$k] = array_values(array_filter($list, static fn($ts) => $ts > $now - 3600));
        if (!$rates[$k]) unset($rates[$k]);
    }
    if (count($rates[$ipHash] ?? []) >= $cfg['max_per_hour']) {
        flock($fh, LOCK_UN); fclose($fh);
        respond(429, ['ok' => false, 'message' => 'Too many enquiries from this connection. Please call +91 80805 29594.']);
    }
    $rates[$ipHash][] = $now;
    ftruncate($fh, 0); rewind($fh);
    fwrite($fh, json_encode($rates));
    flock($fh, LOCK_UN); fclose($fh);
}

// Keep a copy of every enquiry, even if mail delivery fails.
$csvSafe = static fn(string $s): string => preg_match('/^[=+\-@\t\r]/', $s) ? "'" . $s : $s;
$row = [date('c'), $data['topic'], $data['name'], $data['company'], $data['email'], $data['phone'], $data['part'], $data['message']];
$new = !is_file($cfg['log_file']);
if ($lf = @fopen($cfg['log_file'], 'a')) {
    flock($lf, LOCK_EX);
    if ($new) fputcsv($lf, ['received', 'topic', 'name', 'company', 'email', 'phone', 'part', 'message'], ',', '"', '');
    fputcsv($lf, array_map($csvSafe, $row), ',', '"', '');
    flock($lf, LOCK_UN); fclose($lf);
}

$to = $data['topic'] === 'Careers' ? $cfg['careers'] : $cfg['to'];
$subject = 'Website enquiry: ' . $data['topic'] . ($data['part'] !== '' ? ' — ' . $data['part'] : '') . ' — ' . $data['name'];
$body = "New enquiry from klassicwheels.com\n\n"
    . "Topic:    {$data['topic']}\n"
    . "Name:     {$data['name']}\n"
    . "Company:  {$data['company']}\n"
    . "Email:    {$data['email']}\n"
    . "Phone:    {$data['phone']}\n"
    . "Part:     {$data['part']}\n\n"
    . "Message:\n{$data['message']}\n\n"
    . '— Sent ' . date('d M Y, H:i') . "\n";

$sent = kw_send_mail($cfg, $to, $subject, $body, $data['email'], $data['name']);

respond(200, [
    'ok' => true,
    'message' => $sent
        ? 'Thank you — your enquiry has reached our team. We usually reply within one working day.'
        : 'Thank you — your enquiry has been recorded and our team will contact you.',
]);
