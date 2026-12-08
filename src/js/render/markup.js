// Pure string templates — run in Node (vite.config.js, build time) and in the browser.
// Keep free of DOM APIs.

export const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Prefix a root-relative asset path with the deploy base ('/' or '/sub/'). */
export const withBase = (base, p) => (p ? base.replace(/\/$/, '') + p : p);

/** Strip the honorific for initials / slugs. */
export const bareName = (name) => name.replace(/^(Dr|Ms|Mrs|Mr|Prof)\.?\s+/i, '');
export const initials = (name) =>
  bareName(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

/**
 * <picture> with AVIF + WebP + fallback.
 * `src` is the base path without extension; `widths` the generated sizes
 * (files are `${src}@${w}.ext` when more than one width exists).
 */
export function picture({ base = '/', src, widths = [], alt = '', sizes = '100vw', alpha = false, className = '', imgClass = '', loading = 'lazy', fetchpriority = '', width, height, decoding = 'async' }) {
  const multi = widths.length > 1;
  const file = (w, ext) => withBase(base, `${src}${multi ? `@${w}` : ''}.${ext}`);
  const set = (ext) => widths.map((w) => `${file(w, ext)} ${w}w`).join(', ');
  const fallbackExt = alpha ? 'png' : 'jpg';
  const largest = widths[widths.length - 1];
  const attrs = [
    `src="${file(largest, fallbackExt)}"`,
    `srcset="${set(fallbackExt)}"`,
    `sizes="${sizes}"`,
    `alt="${esc(alt)}"`,
    `loading="${loading}"`,
    `decoding="${decoding}"`,
    fetchpriority && `fetchpriority="${fetchpriority}"`,
    width && `width="${width}"`,
    height && `height="${height}"`,
    imgClass && `class="${imgClass}"`,
  ]
    .filter(Boolean)
    .join(' ');
  return `<picture${className ? ` class="${className}"` : ''}><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img ${attrs}></picture>`;
}

export const monogram = (name, className = '') =>
  `<span class="monogram ${className}" role="img" aria-label="${esc(name)} (no photo yet)"><span class="monogram__letters" aria-hidden="true">${esc(initials(name))}</span></span>`;

export function memberPhoto(m, { base = '/', variant = 'card', className = '', sizes = '96px', loading = 'lazy' } = {}) {
  if (!m.photo) return monogram(m.name, className);
  const widths = variant === 'card' ? m.photo.cardWidths : m.photo.fullWidths;
  return picture({ base, src: m.photo[variant], widths, alt: `${m.name}, ${m.post}`, sizes, className, loading });
}

const ICON = {
  tick: '<svg viewBox="0 0 24 24" aria-hidden="true" class="icon icon--tick"><path fill="currentColor" d="M12 1.5l2.6 1.9 3.2-.1 1 3 2.6 1.9-1 3.1 1 3-2.6 1.9-1 3.1-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3.1-2.6-1.9 1-3-1-3.1 2.6-1.9 1-3 3.2.1z"/><path fill="none" stroke="#FFD80B" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M7.6 12.3l3 3 5.8-6.2"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.8l-5.8 3.3 1.4-6.4-4.9-4.4 6.5-.7z"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true" class="icon"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M5 19.5h14"/></svg>',
};
export { ICON };

export function cvControl(m, { base = '/', className = '' } = {}) {
  return m.cv
    ? `<a class="cv-link ${className}" href="${withBase(base, m.cv)}" download aria-label="Download CV of ${esc(m.name)} (PDF)">Download CV</a>`
    : `<span class="cv-link cv-link--soon ${className}">CV coming soon</span>`;
}

/** One folder card (rest + hover states share the markup). */
export function folderCard(m, { base = '/' } = {}) {
  const featured = m.isHod;
  const href = `#/faculty/${m.slug}`;
  const stars = featured
    ? `<span class="folder__badge">Head of Department</span>`
    : `<span class="folder__stars" aria-hidden="true">${ICON.star.repeat(5)}</span>`;
  return `
<li class="folder-grid__item">
  <article class="folder${featured ? ' folder--featured' : ''}" data-slug="${m.slug}" aria-labelledby="fn-${m.slug}">
    <div class="folder__shadow" aria-hidden="true"></div>
    <div class="folder__tilt">
      <div class="folder__back" aria-hidden="true">${stars}</div>
      <div class="folder__paper">
        <div class="folder__paper-body">
          <div class="folder__photo">${memberPhoto(m, { base, variant: 'card', sizes: '(max-width: 640px) 64px, 88px' })}</div>
          <div class="folder__paper-text">
            <p class="folder__paper-name" aria-hidden="true">${esc(m.name)}</p>
            <p class="folder__paper-post">${esc(m.post)}</p>
            ${m.email ? `<p class="folder__paper-mail"><span>Email:</span> <a href="mailto:${esc(m.email)}">${esc(m.email)}</a></p>` : ''}
          </div>
          <a class="folder__more" href="${href}" data-open-profile="${m.slug}">More Details<span class="visually-hidden"> about ${esc(m.name)}</span></a>
        </div>
      </div>
      <div class="folder__flap">
        <div class="folder__flap-face" aria-hidden="true"></div>
        <div class="folder__flap-content">
          <p class="folder__post">${esc(m.post)}</p>
          <h3 class="folder__name" id="fn-${m.slug}">${esc(m.name)}</h3>
          <p class="folder__strip-name" aria-hidden="true"><span>${esc(m.name)}</span>${ICON.tick}</p>
          ${cvControl(m, { base, className: 'folder__cv' })}
        </div>
        ${
          featured
            ? ''
            : `<a class="folder__bookmark" href="${href}" data-open-profile="${m.slug}" aria-label="Open full profile of ${esc(m.name)}"><span class="folder__bookmark-glyph" aria-hidden="true"></span></a>`
        }
      </div>
    </div>
  </article>
</li>`;
}
