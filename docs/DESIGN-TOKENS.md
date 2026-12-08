# Design tokens

Source of truth: `src/styles/tokens.css` (hand-written) plus two generated files
written by `npm run assets`, which you should not edit by hand:
- `src/styles/generated/fonts.css`: `@font-face` rules
- `src/styles/generated/media.css`: image geometry

All are loaded into `@layer tokens` by `src/styles/main.css`.

Colours were sampled from the draft and the palette sheet in `source/Faculty/Color Pallate`.

## Colour

| Token | Value | Use |
|---|---|---|
| `--c-blue` | `#356BFF` | Brand blue: HOD section, links, giant footer word |
| `--c-blue-hover` | `#2457E6` | Hover, and the minimum for small blue text on `#EEE` (4.6:1) |
| `--c-blue-pressed` | `#1B46C2` | Active state |
| `--c-blue-deep` | `#1A3FBF` | Hero gradient stop |
| `--c-navy` | `#0A1030` | Hero top, theme colour, shadow tint |
| `--c-blue-tint` | `#E6EDFF` | Chips, date pills |
| `--c-yellow` | `#FFD80B` | Folders, CTAs, "INNOVATION", counter |
| `--c-yellow-hi` / `--c-yellow-lo` | `#FFE75A` / `#F0B400` | Gloss gradient ends |
| `--c-yellow-tint` | `#FFF6C2` | Soft highlights |
| `--c-surface` | `#EEEEEE` | Page background ("desk") |
| `--c-surface-raised` / `--c-surface-sunk` | `#F7F7F7` / `#E2E2E2` | Paper, wells |
| `--c-ink` / `--c-text` | `#000` / `#111` | Display type / body text |
| `--c-text-muted` | `#4B4F5A` | Secondary text (7.2:1 on `#EEE`) |
| `--c-line` | `rgb(0 0 0 / .12)` | Hairlines |

Yellow is never used for text on light backgrounds; on yellow, text is always `--c-ink`.

## Gradients

| Token | Use |
|---|---|
| `--g-hero` | Navy → brand blue, top to bottom (hero studio) |
| `--g-gloss` | Glossy yellow (folders, pills) |
| `--g-word` | White → lilac → transparent fill of the giant `FACULTY` word |

## Type

| Token | Stack | Use |
|---|---|---|
| `--f-display` | `Thunder`, `Anton`, Impact, … | Condensed display: FACULTY, names, section titles. **Thunder files were missing in the archive**: put `Thunder-HC.woff2` and `Thunder-BlackHC.woff2` in `source/Faculty/Fonts/THUNDER/Fonts/Web-TT/` and run `npm run assets`, and it takes over automatically |
| `--f-ui` | `Space Grotesk` (variable 300–700) | UI and body |
| `--f-serif` | `Instrument Serif` | Tagline, HOD name, footer giant word |

| Size token | Value |
|---|---|
| `--fs-hero` | `clamp(6rem, 21.5vw, 24rem)` |
| `--fs-title` | `clamp(3rem, 7vw, 7rem)` |
| `--fs-h3` | `clamp(1.6rem, 2.4vw, 2.4rem)` |
| `--fs-lead` | `clamp(1.15rem, 1.5vw, 1.5rem)` |
| `--fs-body` | `clamp(1rem, .95rem + .2vw, 1.125rem)` |
| `--fs-small` / `--fs-label` | `.875rem` / `.75rem` (labels use `--tracking-label: .08em`, uppercase) |

## Shadows (blue-tinted, never grey)

`--sh-1` (hairline lift) · `--sh-2` (cards) · `--sh-3` (sheets, dialogs) · `--sh-paper` (folder paper stack)

## Radii

`--r-sm 14px` · `--r-md 22px` · `--r-lg 32px` · `--r-pill 999px`

## Motion

| Token | Value | GSAP twin (`core/motion.js`) |
|---|---|---|
| `--ease-out` | `cubic-bezier(.215,.61,.355,1)` | `power3.out` |
| `--ease-inout` | `cubic-bezier(.87,0,.13,1)` | `expo.inOut` |
| `--dur-1/2/3` | `.4s / .8s / 1.4s` | `DUR` |

## Layout

| Token | Value |
|---|---|
| `--container` | `1320px` |
| `--gutter` | `clamp(20px, 4.2vw, 64px)` |
| `--header-h` | `68px` |
| `--focus` | `0 0 0 2px ink, 0 0 0 5px yellow` (focus ring used everywhere) |

## Generated geometry (`generated/media.css`)

These are measured from the real images, so layout stays correct if an image is replaced:

- `--woman-ar`, `--desk-ar`, `--laptop-ar`, `--idcard-ar` and `--hod-ar` are aspect ratios.
- `--screen-left/top/width/height` give the glass rectangle inside the laptop mockup, detected from the alpha channel. The portal uses it.
- `--id-title-*` gives the blanked strip on the ID card where the HOD's real title is set in HTML.
- `--id-pivot-x` is the lanyard pivot used by the hanging-card physics.

## Component-local custom properties

- `--lift` (registered `@property`, 0–1) drives the folder card. It is the only property that transitions, so the flap, paper, CV link and bookmark move together.
- `--su` is the hero stage unit (`min(1vw, 1.792svh)`). It keeps the hero composition locked to the draft's 16:9 frame at any viewport.
- `--u` is the HOD section unit (`1vw`; `1.15vw` at ≤1024px; `2.4vw` on mobile).
- `--chars` is the length of the HOD rank word, set by `hod.js`. Longer ranks shrink so they span the same width as the draft's word.

## Contact + FAQ

- Both pages use the existing tokens only: `--g-hero` (blue heroes), `--g-gloss` (yellow objects, + buttons, indicator), `--g-word` (SAY HELLO fill), `--c-surface` (light sections), `--c-blue-tint` (verify pill).
- Shared in `components/premium.css`: `.btn-ink`, `.btn-ghost`, `.eyebrow`, the custom cursor, toast, page curtain, `.ch` letter masks and the focus ring (yellow with black inner outline) for `.page-contact` / `.page-faq`.
- FAQ cards: border 1.5 px ink, radius `4px 20px 20px 20px` with a folder tab; light from the top-left so shadows fall to the bottom-right.
- Contact pins and the FAQ + button use the same gloss: `--g-gloss` + 1.5–2.5 px ink outline + inset white highlight.
