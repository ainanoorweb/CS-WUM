# Analysis — Faculty page inputs

## 1. Asset inventory (from `Faculty.rar`)

| Asset | Size | Notes |
|---|---|---|
| `Draft Design.png` | 1366 × 4016 | Layout source of truth. Order: Hero (FACULTY) → laptop → "People behind the success" + 2-col folders → HOD spotlight (blue) → footer (crests, serif tagline, links, giant CS & IT). **No header is drawn** — header comes from `Header Design.png`. |
| `Animation Inspiration.mp4` | 1280 × 670, 50 fps, 17.4 s | Motion reference (see §2). |
| `File Section Inspiration.png` | 1366 × 768 | Folder states: rest, hover (paper up, photo, name, email, "More Details", serif name strip + verified tick, × bookmark), "+" bookmark. |
| `Header Design.png` | 2485 × 190 | Rounded bar, centre scoop holding the logo, links left/right, dark pill CTA + round icon button. |
| Palette PNG | — | `#EEEEEE #356BFF #FFD80B #000000` |
| `Professional Woman with Laptop Cutout.png` | 1024 × 1536 RGBA | **Archive entry is truncated** (1 310 720 of 1 325 266 bytes); the last ~1 % (bottom rows, below the shoes) is lost. Harmless — the hero crops her at the knees. The laptop is part of the same cut-out (not separable). |
| `Sleek Office Desk with Blue Gradient (1).png` | 1670 × 942 RGBA | Desk + chair + folders + mug. |
| `Transparent Screen Laptop Mockup 天天中彩票在哪.png` | 1536 × 1024 RGBA | Renamed `laptop-mockup`. Screen hole measured from alpha: **x 184–1352, y 141–844 px** → written to `src/data/laptop-screen.json`. |
| `faculty_id_card_dr_khadija_kanwal_4x.png` | 4096 × 6144, 6.7 MB | Lanyard + clip + card. Optimised to ≤ 1400 px. Card text is baked in ("ASSISTANT DIRECTOR // ASSISTANT PROFESSOR"). |
| `Glossy Starred Folder UI Card.png` | 2056 × 765 | Visual reference only — the folder is rebuilt in CSS layers. |
| `Elemets/802007924…png` | 1024 × 1536 RGBA | Dr. Khadija cut-out for HOD. Bottom is **not** cut out (desk/papers opaque) → faded into blue with a mask, as the draft does. |
| `Logo bg Removed.png` / `Logo White Bg.jfif` | 640 × 640 | Institute crest. |
| Space Grotesk | TTF static + variable | **`SpaceGrotesk-Medium.ttf` is 0 bytes in the archive** → Medium generated from the variable font. |
| **Thunder** | — | **Missing.** `Fonts/THUNDER/**` contains only macOS `._*` metadata stubs (120–214 bytes each, 87 KB total) — no real `.woff2/.otf`. See Q4. |
| University crest | — | Missing (only visible inside the draft PNG at ~100 px). A clean slot is rendered. |

## 2. Motion timeline observed in the video (frames @ 2–5 fps)

| Time | What happens |
|---|---|
| 0.0–0.3 s | Loader placeholder. |
| 0.3–3.0 s | Hero already composed: giant gradient-filled wordmark behind the person's head, desk left, "designer card" on lanyard top-right, script sub-label, "SCROLL INTO THE SCREEN" hint at bottom. Card drops from above and swings to rest. |
| 3.0–4.5 s | Wordmark hides then **re-reveals by masking up from the baseline** (letters rise, partially clipped). Card drops in again (fall → overshoot → damped swing). |
| 4.5–7.4 s | Idle; card hangs still. On scroll: wordmark + card leave (card lifts up), background deepens. |
| 7.4–8.4 s | **Person slides out left with motion blur; laptop detaches** and floats to centre, rotating from 3/4 view to front view. |
| 8.4–9.6 s | Laptop centred on a studio sweep, screen black with a glare sweep; laptop scales up. |
| 9.6–10.5 s | Screen lights up; page UI fades in inside the screen; **hanging tag** at top-right of the screen swings in ("VELL LOOKBOOK"). |
| 10.5–14.5 s | Inside-screen content scrolls / cross-fades between projects (dim → next). |
| 14.5–17.4 s | Loops back to hero; wordmark re-reveals. |

## 3. Data (12 `* Data.pdf`)

Extracted with `pdftotext -layout`. Formats are irregular — numbered (`1.`, `1:`, glued `10.A.`), bullets (`•`, `●`), "Paper: n / Title:" blocks, or bare title-then-URL pairs. The parser handles each and `faculty.overrides.json` exists for any manual correction.

Data gaps / oddities (kept **as written**, not corrected):
- Fields "(Empty)" → hidden: summary (Aiza, Fariha, Hareem, Meherwar, Sehrish), phone (Aqsa, Sehrish), research (all except Wajeeha), publications (Khadija, Aqsa, Laiba, Meherwar), honours (Aqsa, Laiba, Meherwar, Sehrish, Tanzeela).
- Meherwar: "Academic Background: (Empty)" but degrees follow → degrees kept.
- Humera: "Publications: 11" but only 2 are listed → the 2 are shown; B.Ed(IT) year reads "2026".
- Tanzeela: PDF "Dr." vs folder "Ms." → name from PDF ("Dr."). Institution "University of Technology Malaysia (UMT)" vs summary "(UTM)" — kept as written.
- Hareem: email is a personal Gmail address.
- Wajeeha: experience rows have no role, only org + duration.
- Saroosh: "Au, 2022" (likely "Aug") kept.
- Photos: Khadija (3 + cut-out), Aiza, Aqsa, Humera, Laiba, Meherwar, Sehrish, Tanzeela. No photo: Fariha, Hareem, Saroosh, Wajeeha. Low-res: Khadija WhatsApp (12 KB), Tanzeela (16 KB).
- CV: all except Humera and Laiba. Khadija's CV file is named `khadija-ayyub-cv-2026.pdf` (different surname) — served as `/cv/dr-khadija-kanwal.pdf`.

## 4. Inconsistencies — need a decision

1. **Dr. Khadija's title**: ID card "Assistant Director // Assistant Professor"; data PDF "Director/HOD/Assistant Professor"; folder "Director/Lecturer"; HOD banner "LECTURER".
2. **Faculty count**: draft "15+"; 12 profiles supplied.
3. **Draft typos**: "Peoples Behind" → "People Behind", "Tommorow" → "Tomorrow", "Academix Leadership" → "Academic Leadership". "Sarah Mitchell." placeholder → real name.
4. **University crest** missing.
5. **Thunder font** missing (see §1).
