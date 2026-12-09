# CS & IT — The Women University Multan · website

Static, multi-page site for the Institute of Computer Science & IT.
**Faculty** (`/faculty/`): a scroll-driven 3-D intro dives into a laptop screen that
holds the faculty folders, followed by the HOD spotlight.
**Events** (`/events/`): a cinematic hero (central asset + six category panels that
expand on a pinned scroll), then an editorial event exhibition with a category filter.

- **Stack:** Vite 6 (multi-page), vanilla JS modules, modern CSS (`@layer`, container queries, `@property`), GSAP 3 (ScrollTrigger, Flip, MotionPath) and Lenis.
- **Output:** plain static files in `dist/`. Any static host works (Apache, Nginx, Netlify, GitHub Pages, cPanel).

## Quick start

Needs Node 20+ and Python 3. The asset step also needs `unar` (or `unrar`/`7z`) for the RAR archive and `pdftotext` (poppler-utils).

```bash
npm install
```

```bash
npm run setup     # = npm run assets && npm run data (only after source files change)
```

```bash
npm run dev       # http://localhost:5173/faculty/
```

```bash
npm run build     # → dist/
```

```bash
npm run preview   # serve dist/ locally
```

The generated outputs (`public/img`, `public/cv`, `public/fonts`,
`src/data/*.json`, `src/styles/generated/*`) are already generated in this project. `npm run setup` is
only needed after something in `source/Faculty/` changes.

### Deploying under a sub-folder

If the site is served from e.g. `https://wum.edu.pk/csit/`, set `BASE` when building:

```bash
BASE=/csit/ npm run build
```

## Project layout

```
faculty/index.html          page 1 (each page = a folder with index.html)
index.html                  root → redirects to /faculty/ (keeps #/faculty/<slug> links)
src/site.config.js          names, nav, social links, privacy + copy flags  ← edit me
src/partials/               header.html, footer.html (shared by every page)
src/styles/                 tokens, base, layout, components/*, pages/*, generated/*
src/js/core/                lenis, gsap, header, footer, motion, utils
src/js/components/          folder-card, profile-overlay, hod, id-card-physics
src/js/render/markup.js     card/profile templates (used at build time AND in the browser)
src/data/faculty.json       generated faculty records (do not hand-edit; see below)
scripts/                    asset + data pipeline
source/Faculty/             the client's original files (archive extracted)
docs/                       ANALYSIS, MOTION-MAP, DESIGN-TOKENS, ADDING-A-PAGE
```

## Settings (`src/site.config.js`)

| Setting | Default | Meaning |
|---|---|---|
| `SHOW_PHONE` | `false` | Show phone numbers in expanded profiles. Turn on only after every member consents |
| `facultyCount.plus` | `false` | Render the HOD counter as "12+" |
| `USE_DRAFT_WORDING` | `false` | Use the draft's original copy (with its typos) instead of the corrected copy |
| `nav`, `social` | — | Header/footer links. A social link with an empty `href` shows as a muted "coming soon" icon |
| `universityUrl` | `https://wum.edu.pk` | Linked from the globe icon in the header |

## Adding or updating a faculty member

1. Create a folder in `source/Faculty/` named like the others, e.g. `Ms. Firstname Lastname/`. It needs:
   - `… Data.pdf`, the member's data sheet in the same format as the others (required; this is where every text field comes from)
   - one photo (`.jpg`/`.jpeg`/`.png`), optional; without one, a monogram is shown
   - any other `.pdf`, which is treated as the CV (optional; without one, "CV coming soon" is shown)
2. Optional: in `scripts/members.config.mjs`, set the face focal point, crop zoom or sort order. Mark the HOD with `isHod: true`.
3. Run:

   ```bash
   npm run setup
   ```

   The data step prints one line per member (publications, honours, photo, CV). Check it.
4. If a PDF export glued words together, fix the text in `scripts/faculty.overrides.json`, never in `faculty.json`.
   Details taken from a member's CV (full education with notes, experience with key work, roles, courses,
   research interests, theses, projects, events, certifications, skills, languages, citation metrics and
   profile links) go in `scripts/faculty.cv.json`, keyed by slug. `npm run data` merges it last.
   Members with a photo are listed first, then those without one.
5. Rebuild:

   ```bash
   npm run build
   ```

Each profile is directly linkable as `/faculty/#/faculty/<slug>`, for example
`#/faculty/khadija-kanwal`.

## Home page (`/`)

- **Content:** `src/data/home.js` holds the hero lines, the Vice-Chancellor and Director messages (quoted from wum.edu.pk, with a source link), `PROGRAMS`, the six `JOURNEY` stops, `SOCIETIES`, `STUDENT_AREA` and `FEEDBACK_URL`.
  - `SOCIETIES` lists the seven societies. Square logos go in `source/Home/societies/NN-<id>.jpg`; `npm run home` cuts each into a circle (`scripts/home-cutout.py`) and writes `public/img/home/soc-<id>-300.webp`. Set `rtl: true` for an Urdu tagline.
  - Every journey stop has a photo (`source/Home/journey-<id>.jpg`, set as `photo: img('journey-<id>', [500, 820])`). A stop with `photo: null` shows a "Photo coming soon" slot.
  - The social phone and wall use the event photos and Facebook post links from `src/data/events.js`.
- **Images:** run `npm run home` (`scripts/prepare-home.mjs`, which calls `scripts/home-cutout.py`; needs Python with numpy, scipy and Pillow).
  - It removes the sky from `source/Home/building-main.jpg` so the wordmark can sit behind the dome, generates the three fog textures, and writes AVIF/WebP to `public/img/home/`.
- **3D:** the badge (`src/js/components/badge-3d.js`) and campus map (`src/js/components/campus-map-3d.js`) use three.js and load only when their section is near.
  - The map is traced from `source/Home/campus-map.png`; its data is in `src/data/campus-map.js` (names exactly as on the map, heights illustrative).
  - Without WebGL the map falls back to the 2D image.

## Events page (`/events/`)

All event content lives in **`src/data/events.js`** (categories + the nine prepared
event records). Photos are processed separately:

```bash
npm run events
```

That reads the folders in `source/Events/Events/`, encodes every photo to AVIF/WebP
into `public/img/events/<slug>/`, trims and encodes the supplied central hero asset
into `public/img/events/hero/`, and writes `src/data/events-media.json`. The hero,
the six category panels, the category filter and the event chapters all read from the
same data file, so they never drift.

**Add or change an event:** edit the record in `src/data/events.js` (title, date,
description, social links, `categoryId`, `status: 'upcoming'` when relevant). To add
photos, drop them in a folder under `source/Events/Events/`, map that folder to the
event's slug in the `MAP` at the top of `scripts/prepare-events.mjs`, then run
`npm run events`. A category with no events shows "More events coming soon"; an event
with no photos gets a branded placeholder. Each category is deep-linkable as
`/events/#events/<categoryId>` (e.g. `#events/conferences`).

Source photos are never modified, and no event photo or link is ever invented.

## Achievements page (`/achievements/`)

- **Content:** `src/data/achievements.js` holds `HERO` (wordmark, 3 bubble highlights, heading, copy), `RIBBON`, `PILLARS` (the 3 tags), `FINALE` and `ACHIEVEMENTS`.
  - Edit a card's `title`, `date`, `description[]` and `links[]` there.
  - A card with `links: []` shows "Official details coming soon".
  - Cards 4–6 use designed visuals (`visual: 'dashboard' | 'live' | 'deploy'`), not photos.
- **Images:** run `npm run achievements` (`scripts/prepare-achievements.mjs`). It writes AVIF/WebP to `public/img/achievements/` and `src/data/achievements-media.json`.
  - Each photo maps to exactly one card by filename slug. Never swap them.
  - HOD bust (upper chest, round bottom edge): `source/Achievements/hod-bust.png` (760×800, transparent).
  - Finale decorations: `source/Achievements/elements/{trophy,badge,medal,certificate}.png`.
- **Motion:**
  - On desktop (761 px and wider), one fixed HOD medallion travels from the hero circle down through every card (alternating sides) into the finale trio.
  - On mobile (760 px and below), the hero stacks and the cards become a list.
  - With reduced motion, everything is shown statically.
  - Deep links work with `#ach-<id>`; the hero tags jump to the first card of their category.

## About Us (`/about/`)

Hero from the draft (`source/About/Draft Design.webp`): the blue card, the Student Council cut-out and
counters. Scrolling grows the card into the blue Introduction, where the words fill with colour. Then come
Our Story (five chapters), Two campuses (a fog switch between Matital and Katchery), Vision (a lens
opens), Mission, Objectives and the Core values path.

- All text is in `src/data/about.js`, shortened from `source/About/About content.docx`. It is rendered into
  the HTML at build time by `src/js/render/about-markup.js` (`<!-- @about-... -->` markers).
- Images: `npm run about-assets` makes `public/img/about/` from `source/About/` (student cut-out, WUM logo)
  and the Matital building cut-out from the Home page.
- Campus photos: `source/About/katchery-campus.webp` (sky removed by the same script) and the Matital
  cut-out. Each campus in `src/data/about.js` names its image and widths.

## Contact (`/contact/`) and FAQ (`/faq/`)

- **All facts** come from `public/data/wum-knowledge.json` (contact channels, campuses, motto, FAQ). Edit that file; both pages and the chat assistant update together. Items with `"verify": true` show "Please confirm with the department" and are left out of the FAQ structured data.
- **Settings** in `src/site.config.js` → `contact`: `contactFormTo`, `endpoint`, `showOfficeHours`, `showPhoneNumbers`.
- **Contact form on GitHub Pages:** there is no PHP, so the form opens the visitor's email app with the message ready (to `contactFormTo`).
- **Contact form on cPanel (PHP 8.1+):**
  1. Upload the built site. `dist/api/contact.php` is included.
  2. Copy `api/contact.sample-config.php` to `api/config.php` and fill in `to`, `from` (an address on your domain) and, optionally, SMTP (needs PHPMailer via Composer).
  3. Set `contact.endpoint: '/api/contact.php'` in `site.config.js` and rebuild.
  4. Test: send a message from `/contact/`; you should see "Message sent. Reference WUM-…", the email should arrive, and a row should appear in the CSV log. From a terminal:
     `curl -X POST -H "Content-Type: application/json" -d '{"who":"Other","topic":"Events","name":"Test","email":"you@example.com","message":"This is a test message from curl.","consent":"yes"}' https://your-site/api/contact.php`
  - Guards: hidden honeypot field, 3-second minimum fill time, 5 messages per hour per IP, CR/LF stripped from header values, CSV formula injection blocked. `config.php` is git-ignored and blocked by `.htaccess`.
- **Chat assistant** (`public/chat-widget/`): loaded on every page by the footer after first paint. It answers offline from the same JSON (BM25 search in `search.js`). API: `WUMChat.open()`, `WUMChat.ask(q)`, or any `[data-open-chat]` element. **AI mode** (optional, needs PHP): upload `chat-widget/server/`, copy `config.sample.php` to `config.php`, add an API key there (never in the browser), and set `data-endpoint` on the widget script in `src/js/core/footer.js`. Without it the widget stays offline.
- **Deep links:** `/faq/#q-<id>` opens that answer; `/contact/#letter` jumps to the form.

## Accessibility and motion

- Every folder card is a real list item with a heading, a link to its CV and a button for the profile. Everything works by keyboard.
- The profile is a modal dialog: focus is trapped inside it, and Esc, the Back button and the scrim all close it. Focus then returns to the button that opened it.
- `prefers-reduced-motion` gets a fully static layout. There is no pin and no smooth scroll, only short fades. See `docs/MOTION-MAP.md`.
- All content is in the HTML at build time; the motion only rearranges it. The faculty grid is server-rendered from `faculty.json`.

## Docs

- `docs/ANALYSIS.md`: asset inventory, video breakdown and data gaps or inconsistencies found
- `docs/MOTION-MAP.md`: every animation, its trigger, timing and reduced-motion fallback
- `docs/DESIGN-TOKENS.md`: colours, type, shadows, radii, motion and layout tokens
- `docs/ANALYSIS-CONTACT-FAQ.md`: Contact + FAQ decisions, data mapping and open questions
- `docs/ADDING-A-PAGE.md`: how to build Events, Achievements, FAQ and other pages on the same base

## Student Area (`/student-area/`)

Fall 2026 hub: program → shift → semester → section, then four tabs: the official timetable page, the official
date-sheet page, the HEC outline (CLO) pages of each course, and a shelf of free textbooks.

- Official papers live in `source/Student/`. `npm run student-assets` (or `python3 scripts/student-assets.py`)
  cuts them into one PDF + one preview image per class under `public/docs/fall-2026/` and writes
  `src/data/student.json`. Nothing is retyped; the course list and exam dates are read from the same files.
- Next term: drop the new timetable PDF / date-sheet DOCX into `source/Student/`, update the file names and
  `TERM` at the top of the script, and run it again.
- Books (`src/data/books.js`) are only books their authors or publishers give away free; each link opens the
  official page. Copyrighted textbooks are not hosted.
- Only morning-shift papers exist for Fall 2026; the Evening option says so until they are published.
