<?php
/**
 * Contact form endpoint for the CS & IT website (PHP 8.1+).
 * Accepts JSON or form-encoded POST and answers JSON: {ok:true, ref:"WUM-XXXXXX"} or {ok:false, error, field?}.
 * Settings live in config.php (copy contact.sample-config.php).
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function reply(int $code, array $body): never {
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

$cfgFile = __DIR__ . '/config.php';
if (!is_file($cfgFile)) reply(500, ['ok' => false, 'error' => 'The form is not configured yet.']);
$cfg = require $cfgFile;

// CORS (only for listed origins)
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && in_array($origin, $cfg['allowed_origins'] ?? [], true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Accept');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') reply(204, []);
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(405, ['ok' => false, 'error' => 'Method not allowed.']);

// Read JSON or form data
$type = $_SERVER['CONTENT_TYPE'] ?? '';
if (str_contains($type, 'application/json')) {
    $raw = file_get_contents('php://input', false, null, 0, 20000) ?: '';
    $in = json_decode($raw, true);
    if (!is_array($in)) reply(400, ['ok' => false, 'error' => 'Invalid request.']);
} else {
    $in = $_POST;
}
$get = static fn(string $k): string => is_string($in[$k] ?? null) ? trim($in[$k]) : '';

// Honeypot: bots fill the hidden "website" field. Pretend success, send nothing.
if ($get('website') !== '') reply(200, ['ok' => true, 'ref' => 'WUM-' . strtoupper(bin2hex(random_bytes(3)))]);

// Minimum fill time ("started" is a ms timestamp set when the form was opened)
$started = (int) $get('started');
if ($started > 0 && (microtime(true) * 1000 - $started) < ($cfg['min_seconds'] ?? 3) * 1000) {
    reply(429, ['ok' => false, 'error' => 'That was quick. Please wait a moment and try again.']);
}

// Rate limit per IP (temp file)
$ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
$rlFile = sys_get_temp_dir() . '/wum-contact-' . hash('sha256', $ip) . '.json';
$now = time();
$hits = is_file($rlFile) ? (json_decode((string) file_get_contents($rlFile), true) ?: []) : [];
$hits = array_values(array_filter($hits, static fn($t) => is_int($t) && $t > $now - 3600));
if (count($hits) >= ($cfg['max_per_hour'] ?? 5)) {
    reply(429, ['ok' => false, 'error' => 'Too many messages from this connection. Please try again in an hour.']);
}

// Optional captcha hook
if (is_callable($cfg['captcha'] ?? null) && !($cfg['captcha'])($in)) {
    reply(400, ['ok' => false, 'error' => 'Please complete the check and try again.']);
}

// Validation (mirrors the browser checks)
$WHO = ['Prospective student', 'Parent / guardian', 'Current student', 'Alumna', 'Industry / collaborator', 'Other'];
$TOPIC = ['Admissions', 'Programmes & eligibility', 'Faculty / research', 'Events', 'Feedback or complaint', 'Collaboration', 'Something else'];
$oneLine = static fn(string $s): string => trim(preg_replace('/[\r\n\t]+/', ' ', $s) ?? '');

$who = $get('who');
$topic = $get('topic');
$name = $oneLine($get('name'));
$email = $oneLine($get('email'));
$phone = $oneLine($get('phone'));
$message = str_replace("\r\n", "\n", $get('message'));

if (!in_array($who, $WHO, true)) reply(422, ['ok' => false, 'field' => 'who', 'error' => 'Please choose who is writing.']);
if (!in_array($topic, $TOPIC, true)) reply(422, ['ok' => false, 'field' => 'topic', 'error' => 'Please choose a topic.']);
if ($name === '' || mb_strlen($name) > 120) reply(422, ['ok' => false, 'field' => 'name', 'error' => 'Please enter your name.']);
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 200) reply(422, ['ok' => false, 'field' => 'email', 'error' => 'Please enter a valid email address.']);
if ($phone !== '' && !preg_match('/^\+?[0-9 ()\-]{7,30}$/', $phone)) reply(422, ['ok' => false, 'field' => 'phone', 'error' => 'Please check the phone number.']);
$len = mb_strlen($message);
if ($len < 20 || $len > 1500) reply(422, ['ok' => false, 'field' => 'message', 'error' => 'Your message should be 20 to 1500 characters.']);
if (($get('consent')) !== 'yes') reply(422, ['ok' => false, 'field' => 'consent', 'error' => 'Please tick the consent box.']);

$ref = 'WUM-' . strtoupper(bin2hex(random_bytes(3)));
$subject = $oneLine("[$ref] $topic — $name");
$body = "Reference: $ref\nWho: $who\nTopic: $topic\nName: $name\nEmail: $email\nPhone: " . ($phone ?: '—') . "\n\n$message\n\n— Sent from the CS & IT website contact form";

// Send
$sent = false;
$to = $oneLine((string) $cfg['to']);
$from = $oneLine((string) $cfg['from']);
$fromName = $oneLine((string) ($cfg['from_name'] ?? 'Website'));
if (is_array($cfg['smtp'] ?? null) && class_exists('PHPMailer\\PHPMailer\\PHPMailer')) {
    try {
        $m = new PHPMailer\PHPMailer\PHPMailer(true);
        $m->isSMTP();
        $m->Host = $cfg['smtp']['host'];
        $m->Port = (int) $cfg['smtp']['port'];
        $m->SMTPAuth = true;
        $m->Username = $cfg['smtp']['user'];
        $m->Password = $cfg['smtp']['pass'];
        $m->SMTPSecure = $cfg['smtp']['secure'] ?? 'tls';
        $m->CharSet = 'UTF-8';
        $m->setFrom($from, $fromName);
        $m->addAddress($to);
        $m->addReplyTo($email, $name);
        $m->Subject = $subject;
        $m->Body = $body;
        $sent = $m->send();
    } catch (Throwable) {
        $sent = false;
    }
} else {
    $headers = [
        'From' => sprintf('%s <%s>', $fromName, $from),
        'Reply-To' => sprintf('%s <%s>', $name, $email),
        'Content-Type' => 'text/plain; charset=UTF-8',
        'X-Mailer' => 'WUM-CSIT-Contact',
    ];
    $sent = mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $body, $headers, '-f' . $from);
}

if (!$sent) reply(502, ['ok' => false, 'error' => 'The message could not be sent right now.']);

// Record the hit and log the message
$hits[] = $now;
@file_put_contents($rlFile, json_encode($hits), LOCK_EX);
if (!empty($cfg['log_file'])) {
    $fh = @fopen($cfg['log_file'], 'ab');
    if ($fh) {
        $safe = static fn(string $s): string => preg_match('/^[=+\-@]/', $s) ? "'" . $s : $s; // no spreadsheet formulas
        fputcsv($fh, array_map($safe, [date('c'), $ref, $who, $topic, $name, $email, $phone, $message, hash('sha256', $ip)]));
        fclose($fh);
    }
}

reply(200, ['ok' => true, 'ref' => $ref]);
