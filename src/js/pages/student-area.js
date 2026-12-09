/**
 * Student Area — a technical hub for Fall 2026.
 * Program → shift → semester → section, then a desk with four tabs: the official timetable page, the official
 * date-sheet page, the HEC outline pages of each course, and a bookshelf of free textbooks (spines turn to show
 * their cover; a click opens the book). Papers are page images and page PDFs cut from the official files by
 * scripts/student-assets.py — nothing is retyped.
 */
import { initLenis } from '../core/lenis.js';
import { initHeader } from '../core/header.js';
import { initFooter } from '../core/footer.js';
import { gsap } from '../core/gsap.js';
import { $, $$ } from '../core/utils.js';
import { prefersReducedMotion } from '../core/motion.js';
import { initCursor } from '../core/cursor.js';
import { initPageTransition } from '../core/page-transition.js';
import data from '../../data/student.json';
import { books } from '../../data/books.js';

const lenis = initLenis();
initHeader();
initFooter();
initCursor();
initPageTransition();

const BASE = import.meta.env.BASE_URL;
const url = (p) => BASE + p;
const reduced = prefersReducedMotion();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ORD = { 3: '3rd', 5: '5th', 7: '7th' };
const PROGRAM = { BSCS: 'BS Computer Science', BSIT: 'BS Information Technology' };
const ICON = {
  dl: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0-5-5m5 5 5-5M4 20h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
  out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6m0-6L10 14M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

/* =========================================================
   STATE
   ========================================================= */
const state = { program: '', shift: '', semester: 0, section: '' };
const classOf = () => data.classes.find((c) => c.program === state.program && c.semester === state.semester && c.section === state.section);
const complete = () => state.program && state.shift === 'morning' && state.semester && state.section;

function restore() {
  const m = (location.hash.slice(1) || localStorage.getItem('sa-class') || '').match(/^(bscs|bsit)-(\d)-([a-d])$/i);
  if (!m) return false;
  const c = data.classes.find((x) => x.id === m[0].toLowerCase());
  if (!c) return false;
  Object.assign(state, { program: c.program, shift: 'morning', semester: c.semester, section: c.section });
  return true;
}

/* =========================================================
   PICKER
   ========================================================= */
const picker = $('[data-picker]');
const pathEl = $('[data-path]');

function semesterOptions() {
  const sems = [...new Set(data.classes.filter((c) => !state.program || c.program === state.program).map((c) => c.semester))].sort();
  $('[data-semesters]').innerHTML = sems
    .map((s) => {
      const any = data.classes.find((c) => c.semester === s && (!state.program || c.program === state.program));
      return `<label class="sa-opt"><input type="radio" name="semester" value="${s}"${state.semester === s ? ' checked' : ''} /><span><b>${ORD[s]}</b><small>Session ${esc(any?.session || '')}</small></span></label>`;
    })
    .join('');
}
function sectionOptions() {
  const secs = data.classes.filter((c) => c.program === state.program && c.semester === state.semester).map((c) => c.section);
  const all = secs.length ? secs : ['A', 'B', 'C', 'D'];
  $('[data-sections]').innerHTML = all
    .map((s) => `<label class="sa-opt sa-opt--sq${secs.length ? '' : ' sa-opt--wait'}"><input type="radio" name="section" value="${s}"${state.section === s ? ' checked' : ''}${secs.length ? '' : ' disabled'} /><span><b>${s}</b></span></label>`)
    .join('');
}
function syncPicker() {
  for (const k of ['program', 'shift']) $$(`input[name="${k}"]`, picker).forEach((i) => (i.checked = i.value === state[k]));
  semesterOptions();
  sectionOptions();
  const steps = { program: !!state.program, shift: !!state.shift, semester: !!state.semester, section: !!state.section };
  $$('[data-step]', picker).forEach((f) => f.classList.toggle('is-done', steps[f.dataset.step]));
  const evening = state.shift === 'evening';
  picker.classList.toggle('is-evening', evening);
  const parts = [state.program && state.program.toLowerCase(), state.shift, state.semester && `semester-${state.semester}`, !evening && state.section && `section-${state.section.toLowerCase()}`].filter(Boolean);
  typePath(parts.join('/') + (evening ? '  # not published yet' : ''));
}

let typed = '';
let typeTween;
function typePath(next) {
  typeTween?.kill();
  if (reduced) return void (pathEl.textContent = typed = next);
  let keep = 0;
  while (keep < typed.length && typed[keep] === next[keep]) keep++;
  const o = { n: typed.length };
  const back = typed.length - keep;
  typeTween = gsap.timeline()
    .to(o, { n: keep, duration: back * 0.012, ease: 'none', onUpdate: () => (pathEl.textContent = typed.slice(0, Math.round(o.n))) })
    .to(o, { n: next.length, duration: (next.length - keep) * 0.02, ease: 'none', onUpdate: () => (pathEl.textContent = next.slice(0, Math.round(o.n))) });
  typed = next;
}

picker.addEventListener('change', (e) => {
  const { name, value } = e.target;
  if (name === 'program') {
    state.program = value;
    if (!data.classes.some((c) => c.program === value && c.semester === state.semester)) state.semester = 0;
    if (!classOf()) state.section = '';
  } else if (name === 'shift') state.shift = value;
  else if (name === 'semester') {
    state.semester = +value;
    if (!classOf()) state.section = '';
  } else if (name === 'section') state.section = value;
  syncPicker();
  renderDesk(true);
});

/* =========================================================
   DESK
   ========================================================= */
const desk = $('[data-desk]');
let activeTab = 'timetable';
let current = null;

function fmtDate(s) {
  const [d, m, y] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return { dt, day: dt.toLocaleDateString('en-GB', { weekday: 'short' }), dm: dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) };
}
const today = () => {
  const t = new Date();
  return new Date(t.getFullYear(), t.getMonth(), t.getDate());
};

function paper({ kind, img, w, h, pdf, title, alt }) {
  return `<figure class="sa-paper sa-paper--${kind}">
    <button class="sa-paper__sheet" type="button" data-view='${esc(JSON.stringify({ title, pdf, imgs: [{ src: img, w, h }] }))}' aria-label="Open ${esc(title)} full size">
      <img src="${url(img)}" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async" />
      <span class="sa-paper__zoom">${ICON.eye} View full size</span>
    </button>
    <figcaption class="sa-paper__bar">
      <span class="sa-paper__name"><b>${esc(title)}</b><small>Official paper · PDF</small></span>
      <a class="sa-btn sa-btn--yellow" href="${url(pdf)}" download>${ICON.dl}<span>Download</span></a>
    </figcaption>
  </figure>`;
}

function timetablePanel(c) {
  const rows = c.courses
    .map((x) => `<tr><td class="sa-mono">${esc(x.code)}</td><td>${esc(x.title)}${x.abbr ? ` <span class="sa-abbr">${esc(x.abbr)}</span>` : ''}</td><td class="sa-mono">${esc(x.credits)}</td><td>${esc(x.teacher) || '<span class="sa-dim">—</span>'}</td></tr>`)
    .join('');
  return `<div class="sa-split">
    ${paper({ kind: 'land', img: `docs/fall-2026/timetable/${c.id}.webp`, w: c.timetable.w, h: c.timetable.h, pdf: `docs/fall-2026/timetable/${c.id}.pdf`, title: `${c.program} ${ORD[c.semester]} · Section ${c.section} — Timetable`, alt: `Official Fall 2026 timetable of ${c.program} ${ORD[c.semester]} semester, section ${c.section}` })}
    <div class="sa-side">
      <p class="sa-label">Courses on this timetable</p>
      <div class="sa-table-wrap"><table class="sa-table"><thead><tr><th>Code</th><th>Course</th><th>Cr.</th><th>Teacher</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="sa-note">Read from the official timetable page beside it. Room codes and lab slots are on the paper.</p>
    </div>
  </div>`;
}

function datesheetPanel(c) {
  const ds = c.datesheet;
  const t0 = today();
  const exams = ds.exams.map((e) => ({ ...e, f: fmtDate(e.date) }));
  const next = exams.find((e) => e.f.dt >= t0);
  const days = next ? Math.round((next.f.dt - t0) / 864e5) : null;
  const status = !next
    ? 'All papers of this date sheet are done.'
    : days === 0
      ? `Today: <b>${esc(next.subject)}</b> at ${esc(next.time)}`
      : `Next paper in <b>${days} day${days > 1 ? 's' : ''}</b>: ${esc(next.subject)}`;
  const list = exams
    .map((e) => `<li class="sa-exam${e === next ? ' is-next' : ''}${e.f.dt < t0 ? ' is-past' : ''}"><span class="sa-exam__date"><b>${e.f.dm}</b><small>${e.f.day}</small></span><span class="sa-exam__subj">${esc(e.subject)}</span><span class="sa-exam__meta sa-mono">${esc(e.time)} · ${esc(e.venue)}</span></li>`)
    .join('');
  return `<div class="sa-split">
    ${paper({ kind: 'land', img: `docs/fall-2026/datesheet/${c.id}.webp`, w: ds.w, h: ds.h, pdf: `docs/fall-2026/datesheet/${c.id}.pdf`, title: `${c.program} ${ORD[c.semester]} · Section ${c.section} — Date sheet`, alt: `Official Fall 2026 date sheet of ${c.program} ${ORD[c.semester]} semester, section ${c.section}` })}
    <div class="sa-side">
      <p class="sa-countdown"><span class="sa-tag__dot"></span><span>${status}</span></p>
      <ol class="sa-exams" role="list">${list}</ol>
      <p class="sa-note">From the official date sheet. If the paper and this list ever differ, the paper is right.</p>
    </div>
  </div>`;
}

function outlinesPanel(c) {
  const items = c.courses
    .filter((x) => !/final year project/i.test(x.title))
    .map((x, i) => {
      const o = data.outlines[x.abbr];
      return `<li><button class="sa-course${i === 0 ? ' is-on' : ''}" type="button" data-course="${esc(x.abbr || x.code)}" aria-pressed="${i === 0}"><span class="sa-mono">${esc(x.code)}</span><b>${esc(x.title)}</b><small>${o ? `HEC p. ${o.pages.join('–')}` : 'Not in the HEC CS booklet'}</small></button></li>`;
    })
    .join('');
  return `<div class="sa-outline">
    <div class="sa-outline__list">
      <p class="sa-label">Pick a course</p>
      <ul role="list">${items}</ul>
      <div class="sa-outline__scheme">
        <p class="sa-label">HEC Curriculum of Computer Science 2025</p>
        <a class="sa-btn sa-btn--line" href="${url(data.scheme.pdf)}" download>${ICON.dl}<span>Scheme of studies (p. ${data.scheme.pages[0]}–${data.scheme.pages.at(-1)})</span></a>
        <a class="sa-btn sa-btn--line" href="${url(data.files.curriculum)}" download>${ICON.dl}<span>Full curriculum booklet</span></a>
      </div>
    </div>
    <div class="sa-outline__view" data-outline-view aria-live="polite"></div>
  </div>`;
}

function outlineView(c, key) {
  const x = c.courses.find((k) => (k.abbr || k.code) === key);
  const o = data.outlines[key];
  const view = $('[data-outline-view]');
  if (!o) {
    view.innerHTML = `<div class="sa-empty"><p class="sa-label">${esc(x.code)} · ${esc(x.title)}</p><p class="sa-empty__big">No HEC outline page for this one.</p><p>The HEC Computer Science 2025 booklet gives learning outcomes for the computing courses. General-education and supporting courses such as this follow the university’s own outline — ask your course teacher for it.</p></div>`;
  } else {
    const shots = o.shots.map((s) => `<img src="${url(s.src)}" width="${s.w}" height="${s.h}" alt="HEC curriculum page with the learning outcomes of ${esc(o.name)}" loading="lazy" decoding="async" />`).join('');
    view.innerHTML = `<figure class="sa-paper sa-paper--port">
      <button class="sa-paper__sheet sa-paper__sheet--stack" type="button" data-view='${esc(JSON.stringify({ title: `HEC outline — ${o.name}`, pdf: o.pdf, imgs: o.shots }))}' aria-label="Open the HEC pages full size">${shots}<span class="sa-paper__zoom">${ICON.eye} View full size</span></button>
      <figcaption class="sa-paper__bar"><span class="sa-paper__name"><b>${esc(o.name)}</b><small>HEC Curriculum 2025 · p. ${o.pages.join('–')} · course learning outcomes</small></span><a class="sa-btn sa-btn--yellow" href="${url(o.pdf)}" download>${ICON.dl}<span>Download</span></a></figcaption>
    </figure>`;
  }
  if (!reduced) gsap.from(view.firstElementChild, { y: 18, autoAlpha: 0, duration: 0.5, ease: 'power3.out' });
}

/* ---------- books ---------- */
const MOTIF = {
  tree: '<circle cx="50" cy="18" r="6"/><circle cx="30" cy="46" r="6"/><circle cx="70" cy="46" r="6"/><circle cx="20" cy="76" r="5"/><circle cx="40" cy="76" r="5"/><circle cx="80" cy="76" r="5"/><path d="M50 24 30 40M50 24l20 16M30 52 20 71M30 52l10 19M70 52l10 19" fill="none"/>',
  graph: '<circle cx="20" cy="30" r="5"/><circle cx="78" cy="22" r="5"/><circle cx="50" cy="55" r="5"/><circle cx="25" cy="82" r="5"/><circle cx="82" cy="78" r="5"/><path d="M20 30 78 22 50 55 20 30M50 55 25 82M50 55l32 23M78 22l4 56" fill="none"/>',
  stack: '<rect x="18" y="16" width="64" height="16" rx="3" fill="none"/><rect x="18" y="42" width="64" height="16" rx="3" fill="none"/><rect x="18" y="68" width="64" height="16" rx="3"/>',
  chip: '<rect x="28" y="28" width="44" height="44" rx="5" fill="none"/><rect x="40" y="40" width="20" height="20"/><path d="M36 28V14M50 28V14M64 28V14M36 86V72M50 86V72M64 86V72M28 36H14M28 50H14M28 64H14M86 36H72M86 50H72M86 64H72" fill="none"/>',
  automaton: '<circle cx="22" cy="50" r="11" fill="none"/><circle cx="78" cy="50" r="11" fill="none"/><circle cx="78" cy="50" r="7" fill="none"/><path d="M33 44q17-14 34 0M67 56q-17 14-34 0" fill="none"/><path d="M4 50h7" fill="none"/>',
  net: '<circle cx="18" cy="25" r="5"/><circle cx="18" cy="50" r="5"/><circle cx="18" cy="75" r="5"/><circle cx="50" cy="37" r="5"/><circle cx="50" cy="63" r="5"/><circle cx="82" cy="50" r="5"/><path d="M18 25l32 12M18 25l32 38M18 50l32-13M18 50l32 13M18 75l32-38M18 75l32-12M50 37l32 13M50 63l32-13" fill="none"/>',
  lock: '<rect x="24" y="44" width="52" height="40" rx="6"/><path d="M34 44V32a16 16 0 0 1 32 0v12" fill="none"/>',
  table: '<rect x="14" y="20" width="72" height="60" rx="4" fill="none"/><path d="M14 36h72M14 52h72M14 66h72M40 20v60" fill="none"/>',
  brackets: '<path d="M34 20 14 50l20 30M66 20l20 30-20 30M56 18 44 82" fill="none"/>',
  cube: '<path d="M50 12 84 30v40L50 88 16 70V30z M16 30l34 18 34-18M50 48v40" fill="none"/>',
  list: '<path d="M30 24h56M30 50h56M30 76h40" fill="none"/><rect x="12" y="18" width="10" height="10" rx="2"/><rect x="12" y="44" width="10" height="10" rx="2"/><rect x="12" y="70" width="10" height="10" rx="2" fill="none"/>',
  curve: '<path d="M10 86C34 86 40 14 90 14M10 86h80M10 86V10" fill="none"/>',
  bars: '<rect x="14" y="56" width="12" height="30"/><rect x="34" y="34" width="12" height="52"/><rect x="54" y="18" width="12" height="68"/><rect x="74" y="44" width="12" height="42"/>',
  lines: '<path d="M14 22h72M14 38h72M14 54h72M14 70h44" fill="none"/>',
  spark: '<path d="M50 10v80M10 50h80M22 22l56 56M78 22 22 78" fill="none"/><circle cx="50" cy="50" r="10"/>',
};
const cover = (b) => `<span class="sa-cover" style="--h:${b.hue}">
  <span class="sa-cover__top"><span>Free book</span><span>${esc(b.licence)}</span></span>
  <svg class="sa-cover__art" viewBox="0 0 100 100" aria-hidden="true">${MOTIF[b.motif] || MOTIF.lines}</svg>
  <span class="sa-cover__title">${esc(b.title)}</span>
  <span class="sa-cover__by">${esc(b.by)}</span>
</span>`;

function booksFor(c) {
  const abbrs = c.courses.map((x) => x.abbr);
  return books.filter((b) => b.for.some((a) => abbrs.includes(a)));
}
function booksPanel(c) {
  const mine = booksFor(c);
  const list = [...mine, ...books.filter((b) => !mine.includes(b))];
  const courses = c.courses.filter((x) => mine.some((b) => b.for.includes(x.abbr)));
  const without = c.courses.filter((x) => !/final year project/i.test(x.title) && !mine.some((b) => b.for.includes(x.abbr)));
  const tabs = [
    `<button class="sa-chip is-on" type="button" data-shelf-filter="mine">My semester · ${mine.length}</button>`,
    ...courses.map((x) => `<button class="sa-chip" type="button" data-shelf-filter="${esc(x.abbr)}">${esc(x.abbr)}</button>`),
    `<button class="sa-chip" type="button" data-shelf-filter="">Whole library · ${list.length}</button>`,
  ].join('');
  const spines = list
    .map(
      (b, i) => `<li class="sa-bk" style="--h:${b.hue}" data-book-id="${b.id}" data-for="${b.for.join(' ')}" data-mine="${mine.includes(b)}">
      <button class="sa-bk__btn" type="button" aria-label="${esc(b.title)} by ${esc(b.by)}">
        <span class="sa-bk__spine"><span class="sa-bk__no">${String(i + 1).padStart(2, '0')}</span><span class="sa-bk__t">${esc(b.short || b.title)}</span><span class="sa-bk__mark">${esc(b.for[0])}</span></span>
        <span class="sa-bk__front">${cover(b)}</span>
      </button>
    </li>`,
    )
    .join('');
  return `<div class="sa-shelf" data-shelf>
    <div class="sa-shelf__top"><div class="sa-chips" role="group" aria-label="Filter by course">${tabs}</div><p class="sa-note sa-note--tight">Free and legal. Each book opens on its author’s or publisher’s own page, where the PDF or online edition is offered.</p></div>
    <div class="sa-shelf__stage"><ul class="sa-shelf__row" role="list" data-shelf-row>${spines}</ul></div>
    <div class="sa-shelf__foot">
      <button class="sa-arrow" type="button" data-shelf-prev aria-label="Previous book">←</button>
      <p class="sa-shelf__now" data-shelf-now aria-live="polite"></p>
      <button class="sa-arrow" type="button" data-shelf-next aria-label="Next book">→</button>
    </div>
    ${without.length ? `<p class="sa-note">No free textbook we could verify yet for: ${without.map((x) => esc(x.title)).join(', ')}. Your course teacher’s reading list comes first.</p>` : ''}
  </div>`;
}

let shelf = null;
function initShelf(c) {
  const root = $('[data-shelf]');
  if (!root) return;
  const row = $('[data-shelf-row]', root);
  const all = $$('.sa-bk', row);
  const now = $('[data-shelf-now]', root);
  const pick = (f) => all.filter((el) => (f === 'mine' ? el.dataset.mine === 'true' : !f || el.dataset.for.split(' ').includes(f)));
  let visible = pick('mine');
  all.forEach((el) => el.classList.toggle('is-gone', !visible.includes(el)));
  let idx = 0;
  function show(i, instant) {
    idx = (i + visible.length) % visible.length;
    all.forEach((el) => el.classList.toggle('is-open', el === visible[idx]));
    const b = books.find((x) => x.id === visible[idx].dataset.bookId);
    now.innerHTML = `<b>${esc(b.title)}</b><small>${esc(b.by)} · ${esc(b.ed)}</small>`;
    // keep the open book in the middle of the stage
    requestAnimationFrame(() => {
      const el = visible[idx];
      const stage = row.parentElement;
      // where the open book will sit once the widths have settled (the transition is still running)
      const open = parseFloat(getComputedStyle(el).getPropertyValue('--open'));
      let left = 0;
      for (const x of visible) {
        if (x === el) break;
        left += parseFloat(getComputedStyle(x).getPropertyValue('--w')) + 7;
      }
      const target = left + 14 + open / 2 - (stage.clientWidth - parseFloat(getComputedStyle(stage).paddingLeft) * 2) / 2;
      gsap.to(row, { x: -target, duration: instant || reduced ? 0 : 0.8, ease: 'power3.out' });
    });
  }
  $$('[data-shelf-filter]', root).forEach((btn) =>
    btn.addEventListener('click', () => {
      $$('[data-shelf-filter]', root).forEach((b) => b.classList.toggle('is-on', b === btn));
      const f = btn.dataset.shelfFilter;
      visible = pick(f);
      all.forEach((el) => el.classList.toggle('is-gone', !visible.includes(el)));
      show(0);
    }),
  );
  all.forEach((el) =>
    $('.sa-bk__btn', el).addEventListener('click', () => {
      const i = visible.indexOf(el);
      if (i === idx && el.classList.contains('is-open')) openBook(el);
      else show(i);
    }),
  );
  $('[data-shelf-prev]', root).addEventListener('click', () => show(idx - 1));
  $('[data-shelf-next]', root).addEventListener('click', () => show(idx + 1));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(idx + 1);
    if (e.key === 'ArrowLeft') show(idx - 1);
  });
  show(0, true);
  shelf = { refresh: () => show(idx, true) };
}

/* ---------- book overlay (the cover flies out of the shelf) ---------- */
const bookDlg = $('[data-book]');
let lastBookEl = null;
function openBook(el) {
  const b = books.find((x) => x.id === el.dataset.bookId);
  const cls = current;
  const course = cls.courses.find((x) => b.for.includes(x.abbr));
  lastBookEl = el;
  $('[data-book-text]').innerHTML = `
    <p class="sa-label">${esc(course ? `${course.code} · ${course.title}` : `Library · ${b.for.join(', ')}`)}</p>
    <h3 class="sa-book__title" id="sa-book-title">${esc(b.title)}</h3>
    <p class="sa-book__by">${esc(b.by)} <span>· ${esc(b.ed)}</span></p>
    <p class="sa-book__about">${esc(b.about)}</p>
    <dl class="sa-book__facts"><div><dt>Licence</dt><dd>${esc(b.licence)}</dd></div><div><dt>Source</dt><dd>${esc(new URL(b.url).hostname)}</dd></div></dl>
    <a class="sa-btn sa-btn--yellow sa-btn--big" href="${esc(b.url)}" target="_blank" rel="noopener">${ICON.dl}<span>Get the free book</span>${ICON.out}</a>
    <p class="sa-note">Opens the official page in a new tab — download the PDF or read online there.</p>`;
  const stage = $('[data-book-stage]');
  stage.innerHTML = `<div class="sa-book__cover">${cover(b)}</div>`;
  bookDlg.hidden = false;
  document.documentElement.classList.add('sa-lock');
  lenis?.stop?.();
  const big = $('.sa-book__cover', stage);
  const from = $('.sa-bk__front', el).getBoundingClientRect();
  const to = big.getBoundingClientRect();
  const tl = gsap.timeline();
  tl.fromTo(bookDlg, { autoAlpha: 0 }, { autoAlpha: 1, duration: reduced ? 0 : 0.35 });
  if (!reduced) {
    tl.fromTo(
      big,
      { x: from.left - to.left, y: from.top - to.top, scaleX: from.width / to.width, scaleY: from.height / to.height, rotateY: -18, transformOrigin: '0 0' },
      { x: 0, y: 0, scaleX: 1, scaleY: 1, rotateY: 0, duration: 0.9, ease: 'expo.inOut' },
      0,
    ).fromTo($$('[data-book-text] > *'), { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.05, duration: 0.6, ease: 'power3.out', clearProps: 'transform' }, 0.45);
  }
  $('[data-book-close]').focus({ preventScroll: true });
}
function closeBook() {
  if (bookDlg.hidden) return;
  gsap.to(bookDlg, {
    autoAlpha: 0,
    duration: reduced ? 0 : 0.3,
    onComplete: () => {
      bookDlg.hidden = true;
      document.documentElement.classList.remove('sa-lock');
      lenis?.start?.();
      $('.sa-bk__btn', lastBookEl)?.focus({ preventScroll: true });
    },
  });
}
$('[data-book-close]').addEventListener('click', closeBook);
bookDlg.addEventListener('click', (e) => e.target === bookDlg && closeBook());

/* ---------- paper viewer ---------- */
const viewer = $('[data-viewer]');
let lastViewBtn = null;
function openViewer(btn) {
  const v = JSON.parse(btn.dataset.view);
  lastViewBtn = btn;
  $('[data-viewer-title]').textContent = v.title;
  $('[data-viewer-dl]').href = url(v.pdf);
  $('[data-viewer-scroll]').innerHTML = v.imgs.map((s) => `<img src="${url(s.src)}" width="${s.w}" height="${s.h}" alt="" />`).join('');
  viewer.hidden = false;
  document.documentElement.classList.add('sa-lock');
  lenis?.stop?.();
  gsap.fromTo(viewer, { autoAlpha: 0 }, { autoAlpha: 1, duration: reduced ? 0 : 0.3 });
  if (!reduced) gsap.from($$('[data-viewer-scroll] img'), { y: 40, scale: 0.96, duration: 0.6, ease: 'power3.out', stagger: 0.08 });
  $('[data-viewer-close]').focus({ preventScroll: true });
}
function closeViewer() {
  if (viewer.hidden) return;
  gsap.to(viewer, {
    autoAlpha: 0,
    duration: reduced ? 0 : 0.25,
    onComplete: () => {
      viewer.hidden = true;
      document.documentElement.classList.remove('sa-lock');
      lenis?.start?.();
      lastViewBtn?.focus({ preventScroll: true });
    },
  });
}
$('[data-viewer-close]').addEventListener('click', closeViewer);
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  closeViewer();
  closeBook();
});
document.addEventListener('click', (e) => {
  const v = e.target.closest('[data-view]');
  if (v) openViewer(v);
});

/* ---------- tabs ---------- */
const tabs = $$('[data-tab]');
const ink = $('[data-tab-ink]');
function moveInk(instant) {
  const t = tabs.find((x) => x.dataset.tab === activeTab);
  gsap.to(ink, { x: t.offsetLeft, width: t.offsetWidth, duration: instant || reduced ? 0 : 0.5, ease: 'power3.out' });
}
function setTab(name, focus) {
  activeTab = name;
  tabs.forEach((t) => {
    const on = t.dataset.tab === name;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    if (on && focus) t.focus();
    if (on && t.parentElement.scrollWidth > t.parentElement.clientWidth) t.parentElement.scrollTo({ left: t.offsetLeft - 24, behavior: reduced ? 'auto' : 'smooth' });
  });
  $$('[data-panel]').forEach((p) => (p.hidden = p.dataset.panel !== name));
  moveInk();
  const p = $(`[data-panel="${name}"]`);
  if (!reduced) gsap.from(p.children, { y: 20, autoAlpha: 0, duration: 0.55, ease: 'power3.out', stagger: 0.06, clearProps: 'all' });
  if (name === 'books') shelf?.refresh();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => setTab(t.dataset.tab));
  t.addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (d) setTab(tabs[(i + d + tabs.length) % tabs.length].dataset.tab, true);
  });
});
addEventListener('resize', () => moveInk(true));

function renderDesk(fromUser) {
  const c = complete() ? classOf() : null;
  desk.classList.toggle('is-empty', !c);
  const kicker = $('[data-desk-kicker]');
  const title = $('[data-desk-title]');
  const meta = $('[data-desk-meta]');
  if (!c) {
    current = null;
    const evening = state.shift === 'evening';
    kicker.textContent = evening ? 'Evening shift' : 'Pick your class above';
    title.textContent = evening ? 'Not published yet' : 'Your desk';
    meta.innerHTML = '';
    const msg = evening
      ? `<div class="sa-empty"><p class="sa-empty__big">The Fall 2026 papers we have are for the morning shift.</p><p>Evening timetables and date sheets will appear here once the Institute publishes them.</p></div>`
      : `<div class="sa-empty"><p class="sa-empty__big">Four taps to your papers.</p><p>Choose program, shift, semester and section. Your timetable, date sheet, outlines and books land here.</p></div>`;
    $$('[data-panel]').forEach((p) => (p.innerHTML = p.dataset.panel === activeTab ? msg : ''));
    return;
  }
  current = c;
  localStorage.setItem('sa-class', c.id);
  history.replaceState(null, '', `#${c.id}`);
  kicker.textContent = `${PROGRAM[c.program]} · Morning`;
  title.textContent = `${c.program} ${ORD[c.semester]} — Section ${c.section}`;
  meta.innerHTML = `<div><dt>Session</dt><dd>${esc(c.session)}</dd></div><div><dt>Courses</dt><dd>${c.courses.length}</dd></div><div><dt>Papers</dt><dd>${c.datesheet.exams.length}</dd></div><div><dt>Term</dt><dd>${esc(data.term)}</dd></div>`;
  $('[data-panel="timetable"]').innerHTML = timetablePanel(c);
  $('[data-panel="datesheet"]').innerHTML = datesheetPanel(c);
  $('[data-panel="outlines"]').innerHTML = outlinesPanel(c);
  $('[data-panel="books"]').innerHTML = booksPanel(c);
  const first = $('[data-course]');
  if (first) outlineView(c, first.dataset.course);
  $$('[data-course]').forEach((b) =>
    b.addEventListener('click', () => {
      $$('[data-course]').forEach((x) => {
        x.classList.toggle('is-on', x === b);
        x.setAttribute('aria-pressed', x === b);
      });
      outlineView(c, b.dataset.course);
    }),
  );
  initShelf(c);
  setTab(activeTab);
  if (!reduced) gsap.from(title, { yPercent: 60, autoAlpha: 0, duration: 0.7, ease: 'power3.out' });
  if (fromUser) setTimeout(() => (lenis ? lenis.scrollTo(desk, { offset: -90, duration: 1.2 }) : desk.scrollIntoView({ behavior: 'smooth' })), 250);
}

/* ---------- complete files ---------- */
$('[data-files]').innerHTML = [
  ['Class timetable — all classes', 'PDF · 20 pages', data.files.timetable],
  ['Date sheet — all classes', 'PDF · 20 pages', data.files.datesheetPdf],
  ['Date sheet — original', 'Word document', data.files.datesheetDocx],
  ['HEC Curriculum of Computer Science 2025', 'PDF · 86 pages', data.files.curriculum],
]
  .map(([t, s, f]) => `<li><a class="sa-file" href="${url(f)}" download><span class="sa-file__icon">${ICON.dl}</span><span><b>${esc(t)}</b><small>${esc(s)}</small></span></a></li>`)
  .join('');

/* ---------- boot ---------- */
const had = restore();
syncPicker();
renderDesk(false);
moveInk(true);

if (!reduced) {
  const tl = gsap.timeline({ delay: 0.15 });
  tl.from('[data-sa-title] span', { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.08 })
    .from('[data-sa-rise]', { y: 20, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 }, 0.3)
    .from('.sa-step', { x: 30, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08, clearProps: 'transform' }, 0.35)
    .from('.sa-picker__path', { autoAlpha: 0, duration: 0.5 }, 0.3);
}
if (had && location.hash) setTimeout(() => desk.scrollIntoView(), 50);
