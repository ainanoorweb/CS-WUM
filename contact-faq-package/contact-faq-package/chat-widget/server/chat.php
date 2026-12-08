<?php
declare(strict_types=1);
/**
 * Minimal, secure proxy between the website chat widget and the Anthropic Messages API.
 * The API key stays on the server. Works on ordinary PHP hosting (PHP 8.1+, cURL enabled).
 */
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function fail(int $code, string $msg): never { http_response_code($code); echo json_encode(['error' => $msg]); exit; }

$cfgFile = __DIR__ . '/config.php';
if (!is_file($cfgFile)) fail(500, 'Chat is not configured.');
$cfg = require $cfgFile;

// --- Origin / method ---
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '') {
    if (!in_array($origin, $cfg['allowed_origins'], true)) fail(403, 'Origin not allowed.');
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Allow-Methods: POST, OPTIONS');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail(405, 'POST only.');

// --- Simple file-based rate limit (per IP) ---
$ip   = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$file = sys_get_temp_dir() . '/wumchat_' . hash('sha256', $ip) . '.json';
$now  = time();
$hits = is_file($file) ? (json_decode((string)file_get_contents($file), true) ?: []) : [];
$hits = array_values(array_filter($hits, fn($t) => $t > $now - 86400));
$lastMin = count(array_filter($hits, fn($t) => $t > $now - 60));
if ($lastMin >= $cfg['rate_limit_per_min'] || count($hits) >= $cfg['rate_limit_per_day']) fail(429, 'Too many messages. Please wait a moment.');
$hits[] = $now;
file_put_contents($file, json_encode($hits), LOCK_EX);

// --- Validate + sanitise the conversation ---
$raw = file_get_contents('php://input', false, null, 0, 20000);
$in  = json_decode((string)$raw, true);
if (!is_array($in) || !isset($in['messages']) || !is_array($in['messages'])) fail(400, 'Bad request.');

$msgs = [];
foreach (array_slice($in['messages'], -10) as $m) {
    $role = $m['role'] ?? '';
    $text = trim(mb_substr((string)($m['content'] ?? ''), 0, 1000));
    if (($role !== 'user' && $role !== 'assistant') || $text === '') continue;
    if ($msgs && end($msgs)['role'] === $role) { $msgs[count($msgs) - 1]['content'] .= "\n" . $text; continue; }   // keep roles alternating
    $msgs[] = ['role' => $role, 'content' => $text];
}
while ($msgs && $msgs[0]['role'] !== 'user') array_shift($msgs);                 // must start with user
if (!$msgs || end($msgs)['role'] !== 'user') fail(400, 'No question found.');

// --- Build system prompt (instructions + compact knowledge base) ---
$system = (string)@file_get_contents($cfg['system_prompt']);
$kb     = (string)@file_get_contents($cfg['knowledge_base']);
$kbArr  = json_decode($kb, true);
if (is_array($kbArr)) { unset($kbArr['_meta']); $kb = json_encode($kbArr, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); }
$system .= "\n\nKNOWLEDGE BASE (JSON):\n" . $kb;

$payload = json_encode([
    'model'      => $cfg['model'],
    'max_tokens' => $cfg['max_tokens'],
    'system'     => $system,
    'messages'   => $msgs,
], JSON_UNESCAPED_UNICODE);

$ch = curl_init('https://api.anthropic.com/v1/messages');
curl_setopt_array($ch, [
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => $payload,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 24,
    CURLOPT_HTTPHEADER     => [
        'content-type: application/json',
        'x-api-key: ' . $cfg['anthropic_api_key'],
        'anthropic-version: 2023-06-01',
    ],
]);
$resp = curl_exec($ch);
$code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($resp === false || $code < 200 || $code >= 300) { error_log('[wumchat] upstream ' . $code . ' ' . substr((string)$resp, 0, 300)); fail(502, 'Assistant unavailable.'); }

$data  = json_decode($resp, true);
$reply = '';
foreach (($data['content'] ?? []) as $block) if (($block['type'] ?? '') === 'text') $reply .= $block['text'];
$reply = trim($reply);
if ($reply === '') fail(502, 'Empty reply.');
echo json_encode(['reply' => $reply], JSON_UNESCAPED_UNICODE);
