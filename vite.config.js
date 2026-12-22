import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import site from './src/site.config.js';
import { folderCard, esc } from './src/js/render/markup.js';
import { aboutParts } from './src/js/render/about-markup.js';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const readJSON = (p) => JSON.parse(read(p));

// Every page lives in its own folder with an index.html (faculty/, events/, …).
const pages = Object.fromEntries(
  fs
    .readdirSync(ROOT, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(ROOT, d.name, 'index.html')) && !['node_modules', 'dist', 'public', 'source'].includes(d.name))
    .map((d) => [d.name, path.join(ROOT, d.name, 'index.html')]),
);
pages.main = path.join(ROOT, 'index.html');

const SOCIAL_ICONS = {
  facebook: '<path d="M14 8.5V7c0-.8.5-1 1-1h2V2.5h-2.8C11 2.5 10 4.6 10 6.8v1.7H7.5V12H10v9.5h4V12h2.8l.4-3.5z"/>',
  instagram: '<path d="M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM17 5.8a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z"/><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  linkedin: '<path d="M4.5 9h3.3v11H4.5zM6.2 3.5a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8zM10 9h3.2v1.5c.5-.9 1.6-1.8 3.3-1.8 3.5 0 4.1 2.3 4.1 5.2V20h-3.3v-5.4c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9V20H10z"/>',
  youtube: '<path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.6 2.6 0 0 0 2.4 7.2 27 27 0 0 0 2 12a27 27 0 0 0 .4 4.8 2.6 2.6 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.6 2.6 0 0 0 1.8-1.8A27 27 0 0 0 22 12a27 27 0 0 0-.4-4.8zM10 15V9l5.2 3z"/>',
  x: '<path d="M17.5 3h3.1l-6.8 7.8L21.8 21h-6.3l-4.9-6.4L5 21H1.9l7.3-8.3L1.5 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.1 4.7H5.3z"/>',
};

function sitePartials() {
  let base = '/';
  return {
    name: 'site-partials',
    configResolved(c) {
      base = c.base;
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const page = (html.match(/data-page="([^"]+)"/) || [])[1] || '';
        const faculty = readJSON('src/data/faculty.json');
        const media = readJSON('src/data/media.json');
        const copy = site.USE_DRAFT_WORDING ? site.copy.draft : site.copy.corrected;
        const hod = faculty.find((m) => m.isHod) || faculty[0];
        const href = (h) => (h.startsWith('/') ? base + h.slice(1) : h);
        const link = (l, cls = '') =>
          `<li><a class="${cls}" href="${href(l.href)}"${l.id === page ? ' aria-current="page"' : ''}>${esc(l.label)}</a></li>`;
        const all = [...site.nav.links, site.nav.cta];
        const half = Math.ceil(all.length / 2);

        let out = html
          .replace('<!-- @include header -->', read('src/partials/header.html'))
          .replace('<!-- @include footer -->', read('src/partials/footer.html'))
          .replace('<!-- @nav-links -->', site.nav.links.map((l) => link(l, 'site-header__link')).join(''))
          .replace(
            '<!-- @nav-mobile -->',
            all.map((l, i) => `<li><a class="mobile-menu__link${l === site.nav.cta ? ' mobile-menu__link--cta' : ''}" href="${href(l.href)}"${l.id === page ? ' aria-current="page"' : ''}><span class="mobile-menu__n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${esc(l.label)}</a></li>`).join('') +
              (site.nav.portal?.href
                ? `<li><a class="mobile-menu__link mobile-menu__link--portal" href="${esc(site.nav.portal.href)}" rel="noopener">${esc(site.nav.portal.label)}</a></li>`
                : ''),
          )
          .replace(
            '<!-- @portal-button -->',
            site.nav.portal?.href
              ? `<a class="site-header__portal" href="${esc(site.nav.portal.href)}" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg><span>${esc(site.nav.portal.label)}</span></a>`
              : '',
          )
          .replace('<!-- @footer-col-1 -->', all.slice(0, half).map((l) => link(l)).join(''))
          .replace('<!-- @footer-col-2 -->', all.slice(half).map((l) => link(l)).join('') + (site.nav.portal?.href ? link({ id: 'portal', ...site.nav.portal }) : ''))
          .replace(
            '<!-- @social -->',
            site.social
              .filter((s) => s.href) // no URL, no icon (the block hides itself when empty)
              .map((s) => {
                const svg = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${SOCIAL_ICONS[s.id] || ''}</svg>`;
                return s.href
                  ? `<li><a class="social__link" href="${esc(s.href)}" rel="noopener" target="_blank" aria-label="${esc(s.label)} (opens in a new tab)">${svg}</a></li>`
                  : `<li><span class="social__link social__link--soon" title="${esc(s.label)} — coming soon"><span class="visually-hidden">${esc(s.label)} (link coming soon)</span>${svg}</span></li>`;
              })
              .join(''),
          )
          .replace(
            '<!-- @university-crest -->',
            media.brand.universityCrest
              ? `<img class="site-footer__crest" src="${base}img/brand/university-crest@192.webp" width="96" height="96" alt="${esc(site.universityName)} crest" loading="lazy" />`
              : `<span class="site-footer__crest site-footer__crest--slot" role="img" aria-label="${esc(site.universityName)} crest (image pending)"><span aria-hidden="true">University<br>crest</span></span>`,
          )
          .replace(/<!-- @about-(\w+) -->/g, (m, k) => {
            const parts = aboutParts(base);
            return k in parts ? parts[k] : m;
          })
          .replace('<!-- @faculty-grid -->', faculty.map((m) => folderCard(m, { base })).join(''))
          .replace('<!-- @faq-jsonld -->', () => {
            // FAQPage structured data from the same knowledge file (unverified answers are left out)
            const kb = readJSON('public/data/wum-knowledge.json');
            const ld = {
              '@context': 'https://schema.org',
              '@type': 'FAQPage',
              mainEntity: kb.faq.items.filter((i) => !i.verify).map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: i.a } })),
            };
            return `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`;
          })
          .replace(/<!-- @preload-fonts -->/, media.fonts.preload.map((f) => `<link rel="preload" href="${base}${f.slice(1)}" as="font" type="font/woff2" crossorigin>`).join('\n    '));

        const vars = {
          base,
          instituteName: site.instituteName,
          universityName: site.universityName,
          universityUrl: site.universityUrl,
          ctaHref: href(site.nav.cta.href),
          ctaId: site.nav.cta.id,
          ctaLabel: site.nav.cta.label,
          shortName: site.shortName,
          brandName: site.brandName,
          footerLine2: copy.footerLine2,
          peopleTitleTop: copy.peopleTitleTop,
          hodCopy: copy.hodCopy,
          hodName: hod.name,
          hodPost: hod.post,
          hodQualification: hod.qualification,
          hodEmail: hod.email,
          hodSlug: hod.slug,
          facultyCount: String(faculty.length),
          facultyPlus: site.facultyCount.plus ? '+' : '',
          year: String(new Date().getFullYear()),
          contactTo: site.contact.contactFormTo,
          // without a server endpoint the script opens the email app; the form never posts to mailto: (browsers flag that on HTTPS)
          contactAction: site.contact.endpoint ? href(site.contact.endpoint) : '#letter',
          contactEnctype: 'application/x-www-form-urlencoded',
        };
        out = out.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? esc(vars[k]) : m));
        return out;
      },
    },
    handleHotUpdate({ file, server }) {
      if (/src[\\/](partials|data)[\\/]|site\.config/.test(file)) server.ws.send({ type: 'full-reload' });
    },
  };
}

export default defineConfig({
  base: process.env.BASE || '/',
  plugins: [sitePartials()],
  build: {
    rollupOptions: { input: pages },
    assetsInlineLimit: 0,
    target: 'es2020',
  },
  server: { host: true },
});
