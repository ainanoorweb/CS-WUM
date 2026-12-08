# Contact + FAQ + AI Chat package

```
data/wum-knowledge.json      ← researched contact data + 22 FAQs (single source of truth for pages AND chatbot)
chat-widget/
  wum-chat.js / .css         ← drop-in widget (Shadow DOM, no dependencies)
  search.js                  ← offline FAQ search (works with no server, no API key)
  server/chat.php            ← optional AI mode: secure proxy to the Claude API (PHP 8.1+, cURL)
  server/config.sample.php   ← copy to config.php, add your API key
  system-prompt.txt          ← the assistant's rules (edit freely)
chat-demo.html               ← open via any local server to test the widget alone
```

## Import into the site (what Claude Code should do)
1. Copy `chat-widget/` and `data/` into `public/`.
2. Add before `</body>` of every page (best: in the master footer partial):
   `<script type="module" src="/chat-widget/wum-chat.js" data-kb="/data/wum-knowledge.json" data-contact-url="/contact/" data-faq-url="/faq/" data-logo="/img/logo.webp"></script>`
3. **Offline mode** works immediately. For **AI mode**: copy `config.sample.php` → `config.php`, set the key and your domain in `allowed_origins`, then add `data-endpoint="/chat-widget/server/chat.php"` to the script tag. Keep `config.php` out of git and, if possible, outside the web root (change the `require` path in chat.php).
4. Any button with `data-open-chat` opens the chat; `WUMChat.ask("How do I apply?")` opens it with a question.

## Notes
- If the AI endpoint fails or the key is missing, the widget silently falls back to offline answers.
- Only answers from `wum-knowledge.json`; entries with `"verify": true` get a "please confirm" line.
- `chat.php` was written for PHP 8.1+ but was not executed in the build environment (no PHP there); test it once on your host.
