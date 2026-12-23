<?php
/**
 * Copy this file to config.php (same folder) on the server and fill it in.
 * config.php is git-ignored: never commit real addresses or passwords.
 */
return [
    // Where enquiries are delivered.
    'to'          => 'info@wum.edu.pk',
    // Sender shown on the email. Must be an address on the hosting domain, or most servers reject it.
    'from'        => 'no-reply@example.edu.pk',
    'from_name'   => 'CS & IT website',

    // Origins allowed to POST here (the site's own address). Empty = same-origin only.
    'allowed_origins' => [],

    // Spam guards
    'min_seconds'     => 3,   // form filled faster than this is treated as a bot
    'max_per_hour'    => 5,   // per IP address

    // Log of every accepted message (CSV). Keep it outside public_html if you can.
    'log_file'    => __DIR__ . '/../../contact-log.csv',

    // SMTP (optional). Leave 'smtp' => null to use PHP mail().
    // To use SMTP, install PHPMailer (composer require phpmailer/phpmailer) and fill this in.
    'smtp' => null,
    /*
    'smtp' => [
        'host' => 'mail.example.edu.pk',
        'port' => 587,
        'user' => 'no-reply@example.edu.pk',
        'pass' => '',
        'secure' => 'tls',
    ],
    */

    // Optional captcha hook (off). Set to a callable that receives the request data and returns true/false.
    'captcha' => null,
];
