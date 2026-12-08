# Motion map: Faculty page

Every movement on the page, where it lives in code, and what it becomes under
`prefers-reduced-motion`. Easing and duration tokens live in `src/js/core/motion.js`
(`EASE`, `DUR`) and mirror the CSS tokens `--ease-out`, `--ease-inout` and `--dur-1/2/3`.

`<html>` gets the class `motion` or `reduced` before first paint (inline script in
`faculty/index.html`). All "hidden start states" are scoped to `.motion`, so content
is never invisible when JS fails or motion is reduced.

## 1 · Hero intro (on load, about 3.5 s) — `src/js/pages/faculty.js` (`intro` timeline, delay 0.2 s)

| t (s) | Element | Motion |
|---|---|---|
| 0.00 | Woman | Fades and rises in (`y: 50 → 0`, 1.3 s, `power3.out`) |
| 0.30 | `FACULTY` letters | Rise from `yPercent: 112, skewY: 8` behind a mask; 1.15 s, stagger 0.065, `expo.out` |
| 0.75 | Desk + chair | Slide in from the left (`xPercent: -110 → 0`), 1.4 s, `expo.out` |
| 1.20 | ID card | `HangingCard.drop()`: falls on the spring simulation, overshoots and settles (`id-card-physics.js`) |
| 2.60 | "Scroll into the screen" hint | Fades in (0.8 s) |
| Idle | Hero layers | Mouse parallax (3 depths, ±12 px) using the CSS `translate` property, kept separate from GSAP transforms. The card leans toward the pointer, or the device tilt on phones (±3°) |

## 2 · Pinned scene: hero → laptop → screen (scroll-scrubbed)

One ScrollTrigger pins `.dive` for `innerHeight × 3.2` (mobile `× 2.4`).
The timeline runs in time units 0–2 (plus a 0.06 rest):

| Time | What happens |
|---|---|
| 0.00 | Hint hides; title lifts and fades (`yPercent 28`, 0.36); desk exits left; card swings up and out; vignette in |
| 0.16–1.00 | **Handoff**: `.laptop__device` starts at the measured pose in her hands (`HELD` in `faculty.js`, tilted −42° / 22° / −13°) and flies to the centre at `scale 1`, `power2.inOut` |
| 0.18–0.64 | Woman slides left, blurs and fades |
| 0.45–0.90 | Blue studio crossfades to the light grey "desk" backdrop |
| 0.75 | Floor shadow appears |
| 1.00 | Glass glare sweeps across the screen |
| 1.08 | White flash on the screen |
| 1.12–1.74 | **Dive**: `.laptop__zoom` scales so the glass width equals the viewport |
| 1.22 | Glass fades, revealing the live page inside |
| 1.30 | First visible folder cards are dealt (scrubbed) |
| 1.66 | Bezel and reflection fade |
| 1.76–1.96 | **Expand**: the portal clip grows from glass height to full viewport height |
| End | `.dive.is-done`: hero layers hidden, `.people` returns to plain document flow |

**Portal:** the real `.people` section (not a screenshot) is drawn inside the glass.
`syncPortal()` applies a transform and a `clip-path: inset()` every frame from the
measured glass rect (`measure()`, re-run on refresh/resize). `OVERSCAN` hides the
black bezel edge at full zoom.

During the pin, `onUpdate` switches the header theme (dark over blue, light over grey)
and swings the "FACULTY · 2026" tag with scroll velocity.

## 3 · People behind the success — `folder-card.js`

| Trigger | Motion |
|---|---|
| Scroll into view | `ScrollTrigger.batch` deals cards from a lifted pose (`y: 70–88`, small rotation, folder tipped `rotationX 16°`) to rest: 0.9 s `power3.out`, stagger 0.12; the tip settles with `back.out(1.6)` |
| Hover / focus-within | Registered `@property --lift` 0 → 1 (0.45 s). It drives the flap dropping 63%, the paper and CV link rising, and the bookmark. Only `--lift` transitions, so every part stays in sync |
| Pointer move | 3-D tilt via `gsap.quickTo`, max 6° |
| Open ("+" or card click) | `Flip.fit`: the paper grows from the folder into the profile sheet (`profile-overlay.js`). On close it shrinks back, and focus returns to the "+" |
| Touch | First tap opens the folder (hover state); the "+" becomes "×"; "More details" opens the profile |

## 4 · Profile overlay — `profile-overlay.js`

- Open: scrim fades in, sheet Flip-fits from the card paper, children fade in with stagger 0.04.
- Inside: a scroll-spy highlights the section chips; a progress bar tracks reading.
- Close (×, Esc, scrim, Back button): the reverse Flip; the hash is cleared through `history.back()` when the overlay pushed it.

## 5 · HOD spotlight — `hod.js`

| Trigger | Motion |
|---|---|
| Section enters | **Liquid wipe**: the blue rises with a curved `clip-path: ellipse()` edge (scrubbed) |
| `top 60%` | Orbit path draws in (dash offset, 1.8 s); a yellow dot travels the path on a 9 s loop (MotionPath) |
| Scrubbed | Parallax: back word "HOD" and front rank word (`yPercent 55 → -35`). The "Meet our HOD" badge rides with the front word through the `translate` property |
| `top 55%` / `top 30%` | Intro and meta lines rise in, stagger 0.08 |
| Count | 0 → 12 count-up, 1.8 s `power2.out` (final number is in the HTML) |
| Ambient | Dust canvas (≤ 56 particles; 28 on mobile), paused off-screen |
| Footer arrives | The section's bottom corners round and it peels up slightly |

## 6 · Footer callback — `footer.js`

| Trigger | Motion |
|---|---|
| `top 75%` | The hanging ID card (same `HangingCard` physics) drops into the footer; click → smooth scroll to top |
| Scroll in | Tagline lines rise; caret blinks (CSS) |
| Scrubbed | Giant "CS & IT" letters rise; the hero woman peeks from behind them |
| Pointer | Magnetic letters (each `[data-mag]` pulls toward the cursor, `quickTo`) |
| Ambient | Code glyphs (`{ }`, `</>`, `&&` …) drift (CSS keyframes) |

## Reduced motion (`.reduced`)

- No pin, portal or scrub: the hero, laptop and people are normal stacked sections.
- Lenis is off; native scrolling is used.
- Content fades in once (`.fade`, opacity only). The ID card hangs still.
- Folder hover/focus still changes state; the profile opens and closes with a 0.2 s fade instead of Flip.
- The count shows the final number. Orbit dot, path draw, dust, parallax, liquid wipe and peel are skipped.
- Glyph drift and caret blink stop (CSS `prefers-reduced-motion`).

## Mobile (≤ 760 px)

- Shorter pin (2.4 vh). Tilt and magnetic letters are disabled on touch.
- Dust drops to 28 particles. The HOD layout stacks.
- The footer card is 92 px and sits above the tagline lane.


# Achievements (`/achievements/`)

**Intro:**
- The "ACHIEVEMENTS" wordmark reveals letter by letter in the centre, then moves to the top.
- The full ring draws (`pathLength` 1 → 0 offset) and the HOD medallion rises into the circle.
- The 3 highlight bubbles swing out on their arms around the left edge of the circle.
- The heading lines slide up in a stair-step; the copy, note and tag bar fade in.
- **Idle:** the orbit dot rotates; cursor parallax on the glow, dots and bubbles; the medallion floats.

**Journey** (desktop, scrubbed, timeline units = viewport heights):
- **Hero → ribbon:** the hero lifts away, the blue ribbon text scrolls along its arc (`startOffset`) and the medallion drops into the story.
- **Story (one step per card):** the card rises in with a small tilt, holds, then leaves upwards. Between cards the medallion swings to the other side with a dip, like the bottle in the reference. A dotted path draws, the big step number drifts, and the counter + progress bar follow the scroll.
- **Finale:** the heading and subline rise; the two mini medallions (yellow and navy) rise beside the main one, which lands in the centre slot; trophy, badge, medal and certificate fly in at different sizes, rotations and blur (depth) and follow the cursor; labels and links fade in.

**Mobile (760 px and below):** stacked flow with simple reveals; no fixed medallion.

**Reduced motion:** a static layout; no scrub, parallax or float.

## Contact (`/contact/`)

- **Hero intro (~2.4 s):** glow settles → "SAY HELLO" letters mask up (40 ms stagger) → the five glossy objects pop in (back.out, 100 ms stagger) → copy and hint fade up.
- **Idle:** each object floats (sine yoyo, own phase). Signal rings ripple out from the cursor on a canvas (max 3 in flight, paused off-screen).
- **Cursor (desktop):** 3-depth parallax + tilt on the objects; letters near the cursor spring in scaleY/skew (elastic).
- **Scroll:** objects drift apart and fade, the word sinks. The light section wipes up over the hero on a curved clip-path.
- **Directory rows:** each row wipes in from the right (clip-path + x), its number rises, then details and buttons stagger in.
- **Letter form:** steps slide; invalid fields shake; send = sheet folds into the envelope, stamp, the envelope flies off along a dashed trail; confetti on success.
- **Map:** pins drop with a bounce, shadows grow; the map flies to the selected campus.
- **Marquee:** two motto rows in opposite directions, paused off-screen.
- **Reduced motion:** no rings, parallax, springs, confetti or marquee movement. Form steps switch instantly; everything else is a simple fade or static.

## FAQ (`/faq/`)

- **Hero:** three serif "?" at different depths/blur rise in, "ANY QUESTIONS?" letters mask up, then eyebrow / sub / search / chips stagger. The "?" float idly, follow the cursor at 3 depths and drift up on scroll. A faint grid of small "?" slides away from the cursor.
- **Search:** the placeholder types real questions from the JSON until focus. `/` focuses search. Results filter instantly; matches get a yellow marker swipe.
- **Tabs:** GSAP Flip re-orders/filters cards like drawers; the yellow indicator slides to the active tab.
- **Cards:** stagger in on scroll (batch). Hover tilt ≤ 3°. Open = height springs (power4.out), the paper slides up, lines stagger in (60 ms). + rotates to ×. 👍 sparkles. Deep link `#q-<id>` scrolls, opens and pulses a yellow outline.
- **Counter:** "07 / 22" and a progress line follow scroll (desktop only).
- **Still stuck?:** the laptop rises and tilts to face the camera; tiles stagger in. The screen loops a scripted chat (real question + first sentence of its real answer), paused off-screen.
- **Launcher hint:** after 12 s with no interaction the chat launcher bounces once with "Can't find it? Ask me." (once per session).
- **Reduced motion:** no Flip, tilt, typewriter, parallax, sparkles or hint. Panels open instantly; the chat demo shows a static exchange.

# Home (`/`)

- **Hero (320vh, sticky):** the building rises in, the "CS & IT" letters rise one by one behind the dome, and the sun glow fades in. On scroll, three fog layers (back, mid, front) and a white base rise at different speeds while the building sinks and scales slightly and the wordmark lifts away. In the white, "Where technology / meets *tomorrow*" masks up. The fog also drifts sideways forever. The pointer moves the wordmark and the building a little in opposite directions.
- **Messages:** each portrait unmasks from a rounded pill to a full card (clip-path scrub) with an inner parallax. The lead lights up word by word, and the body and buttons fade up. "Read full message" opens the rest.
- **Programmes (desktop):** pinned horizontal track. Each card rises and straightens as it enters, the big code slides inside its card, and a progress bar fills. On mobile the cards stack.
- **Badge (300vh, sticky, three.js):** a blue glass emblem with a pulsing core turns slowly while "Six places, one journey" rises. The camera then flies into the core and the screen flashes white.
- **Journey:** a blue path fills down the page on a grey track, with its head following the reader's eye line; it loops twice. Each node turns dark as the path reaches it, text slides in from the side, and the photo rises with a tilt, then both leave upwards. Two blue "INSTITUTE OF CS & IT" tapes drift at the sides with their text scrolling.
- **Map (three.js):** idle auto-rotate, drag to orbit, zoom, hover to highlight and show a tooltip, and click or pick a place to fly there. The CS & IT pin bobs and spins with a pulsing ring.
- **Societies:** an endless row that speeds up with scroll velocity. **Student area / feedback:** tiles and card rise in; the feedback ring turns on hover.
- **Social:** three photo columns scroll up and down endlessly (paused on hover) and lean with the scroll; the phone rises and straightens in 3D while its feed scrolls.
- **Reduced motion:** nothing pins and nothing loops. The hero shows the building with the statement below it, the badge is a still render and the path is drawn in full.
