# Analysis — Contact + FAQ pages

## What is already in the project (reuse, don't rebuild)

| Shared piece | Location | How Contact/FAQ will use it |
|---|---|---|
| Header + Footer partials, `{{token}}` plugin, nav active state | `src/partials/*`, `vite.config.js` | Pages set `data-page="contact"` / `"faq"` and the plugin marks the right nav item |
| Tokens (colour, type, motion, radii, shadows) | `src/styles/tokens.css` | 60/30/10 kept. No new tokens |
| Fonts (Thunder, Anton fallback, Space Grotesk var, Instrument Serif) | `src/styles/generated/fonts.css` | Variable-font weight play uses existing Thunder |
| GSAP + ScrollTrigger + Flip + MotionPath | `src/js/core/gsap.js` | Flip for folder → form sheet |
| Lenis smooth scroll + header auto-theme | `src/js/core/lenis.js`, `header.js` | Used; header already respects `[data-header-dark]` |
| Reduced-motion/mobile flags | `motion.js` | Both pages honour them |
| `HangingCard` physics (drop, swing, settle, pointer bias) | `components/id-card-physics.js` | Visitor Pass on Contact hero, loader hint |
| Folder-card (hover paper rise, deal-on-scroll, Flip open) | `components/folder-card.js`, CSS | Contact's three channel cards; FAQ's cabinet flaps |
| `utils.js` — `$`, `$$`, `trapFocus`, `whileVisible`, `onFontsAndImages` | `src/js/core/utils.js` | All form steps, dialogs, map lazy-init |
| Pills, `.visually-hidden`, grain overlay, focus ring | `base.css`, `layout.css` | Chips, copy buttons, form fields |
| Profile overlay (Flip + focus trap pattern) | `components/profile-overlay.js` | Reference for the form review modal |

## What is new (built once, shared across both pages)

Placed in `src/js/core/` and `src/styles/components/`:

- `core/cursor.js` + `cursor.css` — 12 px dot + 40 px ring, spring lag, contextual labels (COPY, CALL, OPEN, DRAG, SEND), colour inverts on blue surfaces, hidden on touch, hidden on form inputs.
- `core/magnetic.js` — `data-magnet` pulls toward cursor (max 14 px, spring overshoot). Used by buttons, social pills, chat launcher, nav items.
- `core/copy.js` — `[data-copy]` click-to-copy + toast (`aria-live="polite"`). Cursor shows "COPIED ✓".
- `core/split-text.js` — letter-mask reveal for headings, scramble-on-hover for nav labels.
- `core/page-transition.js` — blue curtain with crest, `expo.inOut` 0.9 s; instant fade under reduced motion.
- Loader module: reuses the lanyard card for the pre-paint drop (Faculty callback).

Page-specific:

- Contact: `visitor-pass.js`, `channel-folders.js`, `letter-form.js`, `envelope-send.js`, `campus-map.js`, `marquee.js`.
- FAQ: `faq-cabinet.js`, `faq-search.js` (reuses `chat-widget/search.js` BM25 index).

Backend: `public/api/contact.php` with honeypot, min-fill-time, per-IP rate limit, CR/LF stripping, PHPMailer-friendly, log fallback.

## Chat widget integration

- `public/chat-widget/` and `public/data/wum-knowledge.json` are copied. One `<script type="module">` in `partials/footer.html` with `data-kb="/data/wum-knowledge.json"`, `data-contact-url="/contact/"`, `data-faq-url="/faq/"`, `data-logo="/img/crest.svg"`. No `data-endpoint` → **offline mode** by default; you switch on AI later.
- Its public API `WUMChat.open()`, `WUMChat.ask(q)` and `[data-open-chat]` attribute are preserved; FAQ's "no results" calls `WUMChat.ask(query)` and the "Still stuck?" tile uses `[data-open-chat]`.
- CSS is Shadow-DOM scoped; no restyling needed unless a clash appears in testing.

## Data mapping (knowledge.json → pages)

| JSON | Used by |
|---|---|
| `contact.channels[]` (general / admissions / director) | 3 folders on Contact |
| `contact.campuses[]` (katchery, mattital — lat/lng, address, mapQuery) | Map + info cards + haversine distance badge |
| `institute.director` | Director folder + FAQ context |
| `university.motto` (ILM · TAFAKKUR · TADABBUR) | Marquee |
| `faq.categories[]` (6) + `faq.items[]` (22) | Cabinet, filter tabs, popular chips, search index, JSON-LD |
| any `verify: true` | "Please confirm with the department" pill, excluded from FAQPage JSON-LD |

## Decisions (confirmed or applied)

- **Form delivery.** GitHub Pages cannot run PHP. So with `contact.endpoint` empty (the default), "Send message" opens the visitor's email app with the message ready, addressed to **info@wum.edu.pk** (confirmed). The success card says "Almost there." and explains this honestly. On cPanel, upload `public/api/contact.php`, create `config.php`, and set `contact.endpoint: '/api/contact.php'` in `site.config.js`. The form then posts JSON and shows "Message sent. Reference WUM-XXXXXX."
- **Campus.** Not stated (your choice). Both campuses are shown neutrally; the map and cards never say "the Institute is here".
- **Phones / hours.** `showPhoneNumbers: true` (university and admissions numbers from the JSON only), `showOfficeHours: false`. Individual faculty phone numbers never appear on Contact or FAQ.
- **"A real person reads every message."** Hidden until you confirm it.
- **Social.** All `social.*` hrefs are empty, so the footer social block and any icons are hidden. No URLs were made up.
- **Variable Thunder axis.** No variable font file exists, so the "SAY HELLO" letters use scale/skew springs near the cursor instead of a weight axis.
- **Map.** Leaflet 1.9.4 (npm, lazy-loaded when the section is near) with OpenStreetMap tiles tinted by a CSS filter. If tiles or the script fail, Google Maps links are shown instead.
- **Changed on request.** The Visitor Pass was removed from the hero, and the contact channels are shown as a three-row directory (Admissions blue, Front Desk light, The Institute yellow) instead of folders, since folders are already used on the Faculty page. No Urdu (stretch goal, needs your review).
- **3D objects.** The five glossy objects (@, envelope, phone, pin, chat bubble) are inline SVG placeholders. When you generate `obj-*.webp`, they can be swapped in.

## Open questions (section 8 of the brief)

1. ~~Destination inbox~~ → info@wum.edu.pk. Still open: is there an SMTP account (or cPanel hosting) for the PHP endpoint?
2. Which campus houses the Institute of CS&IT (currently not stated, by your choice).
3. Official office hours.
4. Real social media URLs.
5. Current admission status for BSCS/BSIT/MS/ADP and accreditation status.
6. Is the "A real person reads every message" sentence true? Reply time to quote?
7. Should individual faculty phone numbers ever appear here? (Default: no.)
