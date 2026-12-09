/**
 * About Us sections, rendered at build time by the sitePartials plugin (<!-- @about-<part> -->),
 * so every word is in the HTML before any script runs.
 */
import about from '../../data/about.js';
import { esc } from './markup.js';

const P = (d) => `<path d="${d}"/>`;
export const ICONS = {
  // facts
  atom: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)"/>',
  bolt: P('M13 2.5L4.5 13.5h6.5L10 21.5l8.5-11H12z'),
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/>' + P('M9 20h6M12 16v4'),
  book: P('M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5'),
  wifi: P('M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.6 15.8a5 5 0 0 1 6.8 0') + '<circle cx="12" cy="19" r="1.2"/>',
  code: P('M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4.5l-3 15'),
  // values
  shield: P('M12 2.8l7.5 3v6c0 4.6-3.2 8-7.5 9.4C7.7 19.8 4.5 16.4 4.5 11.8v-6z') + P('M8.5 12l2.4 2.4 4.6-4.8'),
  flame: P('M12 21.5c-3.9 0-6.5-2.6-6.5-6.1 0-3.8 3-5.8 3.6-9.9 2 1.2 3.4 3.3 3.6 5.4 1-.7 1.6-1.9 1.7-3.2 2.4 1.9 4.1 4.6 4.1 7.7 0 3.5-2.6 6.1-6.5 6.1z'),
  heart: P('M12 20.5s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 8 2.5c0 5.9-8 10.6-8 10.6z'),
  scale: P('M12 3.5v17M7 20.5h10M4.5 7h15M12 5a1.2 1.2 0 1 0 0-.1M4.5 7L2 13a2.5 2.5 0 0 0 5 0zM19.5 7L17 13a2.5 2.5 0 0 0 5 0z'),
  people: '<circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9.5" r="2.4"/>' + P('M2.8 20c.4-3.6 3-5.8 6.2-5.8s5.8 2.2 6.2 5.8M15.5 14.4c2.8-.4 5.1 1.6 5.6 4.6'),
  spectrum: '<circle cx="9" cy="9.5" r="5"/><circle cx="15" cy="9.5" r="5"/><circle cx="12" cy="14.5" r="5"/>',
  link: P('M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1'),
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.2"/>' + P('M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M3 12.5h18M11 12.5v2h2v-2'),
  star: P('M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1-4.5-4.3 6.1-.8z'),
};
export const icon = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONS[k] || ''}</svg>`;

const pad = (n) => String(n).padStart(2, '0');
const picture = (base, name, widths, sizes, alt, cls, loading = 'lazy') => {
  const set = (ext) => widths.map((w) => `${base}img/about/${name}-${w}.${ext} ${w}w`).join(', ');
  return `<picture class="${cls}"><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img src="${base}img/about/${name}-${widths[0]}.webp" alt="${esc(alt)}" loading="${loading}" decoding="async"></picture>`;
};

export function aboutParts(base) {
  const h = about.hero;
  const parts = {};

  parts.stats = h.stats
    .map(
      (s) => `<li class="ab-stat" data-stat><span class="ab-stat__num"><span data-count-to="${s.value}">${s.value}</span>${s.suffix}</span><span class="ab-stat__label">${esc(s.label)}</span></li>`,
    )
    .join('');

  parts.student = picture(base, 'student', [560, 900], '(max-width: 760px) 92vw, 44vw', 'A student of the Institute in a Student Council sash', 'ab-hero__student-pic', 'eager');

  // intro: one span per word; *word* highlights
  parts.intro = about.intro
    .split(/\s+/)
    .map((w) => {
      const hi = /^\*(.+)\*([.,;—]*)$/.exec(w);
      return hi ? `<span class="ab-w ab-w--hi">${esc(hi[1])}</span><span class="ab-w">${esc(hi[2])}</span>` : `<span class="ab-w">${esc(w)}</span>`;
    })
    .join(' ')
    .replace(/<span class="ab-w"><\/span>/g, '');

  parts.facts = about.facts
    .map((f) => `<li class="ab-fact" data-fact>${icon(f.icon, 'ab-fact__icon')}<p class="ab-fact__big">${esc(f.big)}</p><p class="ab-fact__text">${esc(f.text)}</p></li>`)
    .join('');

  parts.story = about.story
    .map(
      (s, i) => `<li class="ab-chapter" data-chapter><span class="ab-chapter__dot" aria-hidden="true"></span><p class="ab-chapter__year" aria-hidden="true">${esc(s.year)}</p><div class="ab-chapter__body"><p class="ab-chapter__kicker">Chapter ${pad(i + 1)} · ${esc(s.year)}</p><h3 class="ab-chapter__title">${esc(s.title)}</h3><p class="ab-chapter__text">${esc(s.text)}</p></div></li>`,
    )
    .join('');

  parts.campusTabs = about.campuses
    .map(
      (c, i) => `<button class="ab-campus__tab" type="button" role="tab" id="tab-${c.id}" aria-controls="campus-panel" aria-selected="${i === 0}" data-campus-tab="${c.id}"><span class="ab-campus__tab-name">${esc(c.short)}</span><span class="ab-campus__tab-note">${esc(c.note)}</span></button>`,
    )
    .join('');

  parts.campusScenes = about.campuses
    .map((c, i) => {
      const img = c.img
        ? picture(base, c.img, c.widths || [1280, 1920], '100vw', `${c.name}, The Women University Multan`, 'ab-campus__building-pic', 'lazy')
        : `<div class="ab-campus__soon"><img src="${base}img/about/wum-logo.png" alt="" width="120" height="120" loading="lazy"><p>${esc(c.name)} photo coming soon</p></div>`;
      return `<div class="ab-campus__scene ab-campus__scene--${c.sky}${i === 0 ? ' is-active' : ''}" data-campus-scene="${c.id}" data-name="${esc(c.name)}" data-text="${esc(c.text)}"${i ? ' aria-hidden="true"' : ''}><div class="ab-campus__sky"></div><div class="ab-campus__building">${img}</div></div>`;
    })
    .join('');
  parts.campusFirstName = esc(about.campuses[0].name);
  parts.campusFirstText = esc(about.campuses[0].text);

  parts.vision = esc(about.vision.statement);
  parts.horizon = about.vision.horizon.map((t) => `<li>${esc(t)}</li>`).join('');

  parts.mission = about.mission
    .map(
      (m, i) => `<li class="ab-mcard" data-mcard style="--i:${i}"><span class="ab-mcard__num">${pad(i + 1)}</span><p class="ab-mcard__word">${esc(m.word)}</p><h3 class="ab-mcard__title">${esc(m.title)}</h3><p class="ab-mcard__text">${esc(m.text)}</p></li>`,
    )
    .join('');
  parts.missionHow = about.missionHow.map((t) => `<li>${esc(t)}</li>`).join('');

  parts.objectives = about.objectives
    .map(
      (o, i) => `<li class="ab-obj" data-obj><span class="ab-obj__num">${pad(i + 1)}</span><svg class="ab-obj__tick" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><path d="M12.5 20.5l5 5 10-11"/></svg><div><h3 class="ab-obj__title">${esc(o.title)}</h3><p class="ab-obj__text">${esc(o.text)}</p></div></li>`,
    )
    .join('');

  parts.values = about.values
    .map(
      (v, i) => `<li class="ab-value${i % 2 ? ' ab-value--low' : ''}" data-value style="--i:${i}"><span class="ab-value__icon">${icon(v.icon)}</span><div class="ab-value__body"><div class="ab-value__head"><h3 class="ab-value__title">${esc(v.title)}</h3><span class="ab-value__num" aria-hidden="true">${i + 1}</span></div><p class="ab-value__text">${esc(v.text)}</p></div></li>`,
    )
    .join('');
  parts.valuesCount = String(about.values.length);

  return parts;
}
