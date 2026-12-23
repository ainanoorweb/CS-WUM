<?php
// Copy to config.php (same folder) and fill in. NEVER commit config.php. Ideally keep it OUTSIDE the web root.
return [
    'anthropic_api_key' => 'sk-ant-REPLACE_ME',
    'model'             => 'claude-haiku-5-5',      // fast + cheap for FAQ chat; change if you prefer another model
    'max_tokens'        => 500,
    'allowed_origins'   => ['https://your-domain.edu.pk', 'http://localhost:5173'],
    'knowledge_base'    => __DIR__ . '/../../data/wum-knowledge.json',
    'system_prompt'     => __DIR__ . '/../system-prompt.txt',
    'rate_limit_per_min'=> 8,
    'rate_limit_per_day'=> 80,
];
