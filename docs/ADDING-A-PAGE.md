# Adding a page (Events, Achievements, FAQ, …)

The header, footer, tokens, fonts, smooth scroll and hanging-card physics are shared.
A new page needs only its own HTML, its own stylesheet and its own script.

## 1 · Create the folder

Vite picks up **every top-level folder that contains an `index.html`** (see
`vite.config.js`). The folder name becomes the URL:

```
events/
  index.html      → /events/
```

The nav already points at `/events/`, `/achievements/`, `/faq/`, `/about/`,
`/campus-life/` and `/contact/` (`src/site.config.js › nav`). Use the same `id`
for `data-page` so the header marks the link as current.

## 2 · Start from this skeleton

```html
<!doctype html>
<html lang="en" data-page="events">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>Events — {{instituteName}}, {{universityName}}</title>
    <meta name="description" content="…a real, specific description…" />
    <meta name="theme-color" content="#0A1030" />
    <link rel="icon" href="{{base}}favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="{{base}}favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="{{base}}apple-touch-icon.png" />
    <!-- @preload-fonts -->
    <script>
      (function (d) {
        var c = d.documentElement.classList;
        c.add('js');
        c.add(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduced' : 'motion');
      })(document);
    </script>
    <link rel="stylesheet" href="/src/styles/main.css" />
    <link rel="stylesheet" href="/src/styles/pages/events.css" />
  </head>
  <body>
    <!-- @include header -->
    <!-- the header partial already contains the skip link to #main -->
    <main id="main">
      <!-- page sections; mark blue sections with data-header-dark -->
    </main>
    <!-- @include footer -->
    <script type="module" src="/src/js/pages/events.js"></script>
  </body>
</html>
```

The `sitePartials` plugin in `vite.config.js` fills in, at build time:

| Marker | Becomes |
|---|---|
| `<!-- @include header -->` / `footer` | `src/partials/header.html` / `footer.html` |
| `<!-- @nav-left -->`, `@nav-right`, `@nav-mobile`, `@footer-col-1/2`, `@social` | Links from `site.config.js`, with `aria-current="page"` on the current page |
| `<!-- @preload-fonts -->` | `<link rel="preload">` for the display and UI fonts |
| `{{base}}`, `{{instituteName}}`, `{{universityName}}`, `{{year}}`, … | Values from `site.config.js` / data |

## 3 · Page stylesheet

Create `src/styles/pages/events.css` and wrap it in the `pages` layer, so it can
override components without specificity fights:

```css
@layer pages {
  .events-hero { … }
}
```

Use tokens only (`var(--c-blue)`, `var(--f-display)`, `var(--sh-2)`, …), as listed in
`docs/DESIGN-TOKENS.md`. Put any start state that hides content for an animation
under `.motion …`, never on the bare selector.

## 4 · Page script

```js
// src/js/pages/events.js
import { initLenis } from '../core/lenis.js';
import { initHeader } from '../core/header.js';
import { initFooter } from '../core/footer.js';
import { gsap, ScrollTrigger } from '../core/gsap.js';
import { prefersReducedMotion } from '../core/motion.js';

initLenis();
initHeader();
initFooter();

if (!prefersReducedMotion()) {
  // page motion here
}
```

Reusable pieces:
- `HangingCard` (`components/id-card-physics.js`)
- `folderCard()` markup and `initFolderCards()` (`render/markup.js`, `components/folder-card.js`)
- the profile overlay (`components/profile-overlay.js`)
- `$`, `$$`, `whileVisible` and `trapFocus` (`core/utils.js`)

## 5 · New shared component?

If two pages need it:
1. Put the CSS in `src/styles/components/<name>.css` and add one `@import … layer(components)` line to `src/styles/main.css`.
2. Put the JS in `src/js/components/<name>.js`.

## 6 · Check

```bash
npm run build
```

```bash
npm run preview
```

Open `/events/` at 1440, 1024 and 390 px, with and without reduced motion. Tab
through the page: the skip link, header and footer should all be reachable, and
focus should always be visible.
