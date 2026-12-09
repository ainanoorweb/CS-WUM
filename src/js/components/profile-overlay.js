/**
 * Expanded profile (state C).
 *  - Deep link: #/faculty/<slug>  (opening the URL opens the profile; Back closes it)
 *  - Shared-element transition: the folder's paper grows into the sheet (GSAP Flip.fit) and back.
 *  - role=dialog + aria-modal, focus trap, Esc, focus returns to the control that opened it.
 */
import { gsap, Flip } from '../core/gsap.js';
import { stopScroll, startScroll } from '../core/lenis.js';
import { trapFocus } from '../core/utils.js';
import { prefersReducedMotion } from '../core/motion.js';
import { esc, memberPhoto, withBase, ICON, initials } from '../render/markup.js';
import { setOpen } from './folder-card.js';
import site from '../../site.config.js';

const BASE = import.meta.env.BASE_URL;
const ROUTE = /^#\/faculty\/([a-z0-9-]+)$/;

const SVG = {
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 7l8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3.5l2.6.4 1.3 4-2 1.5a12 12 0 0 0 6 6l1.6-2 4 1.3.4 2.6c-.2 1.4-1.4 2.4-2.8 2.4C9.6 19.7 4.3 14.4 4.2 6.3c0-1.4 1-2.6 2.4-2.8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true" width="18"><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="6" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="19" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  award: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="5.5" fill="none" stroke="#000" stroke-width="1.8"/><path d="M8.5 13.5L7 21l5-2.6 5 2.6-1.5-7.5" fill="none" stroke="#000" stroke-width="1.8" stroke-linejoin="round"/></svg>',
};

/** Escape, then turn URLs and DOIs into links. */
function linkify(text) {
  let s = esc(text);
  s = s.replace(/https?:\/\/[^\s<]+[^\s<.,;)]/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
  s = s.replace(/(^|[\s(:])(10\.\d{4,9}\/[^\s<,;]+[^\s<,;.)])/g, (m, pre, doi) => `${pre}<a href="https://doi.org/${doi}" target="_blank" rel="noopener">${doi}</a>`);
  return s;
}

function section(id, title, body, count) {
  return body
    ? `<section class="psec reveal" id="p-${id}" aria-labelledby="p-${id}-h" data-psec><h3 class="psec__title" id="p-${id}-h">${title}${count > 1 ? `<sup class="psec__count">${count}</sup>` : ''}</h3>${body}</section>`
    : '';
}

function render(m) {
  const lowRes = m.photo?.lowRes;
  const portrait = m.photo
    ? memberPhoto(m, { base: BASE, variant: 'full', sizes: '220px', loading: 'eager' })
    : `<span class="monogram" aria-hidden="true"><span class="monogram__letters">${esc(initials(m.name))}</span></span>`;
  const lowResBg = lowRes ? ` style="--lowres-bg:url('${withBase(BASE, m.photo.full)}${m.photo.fullWidths.length > 1 ? '@' + m.photo.fullWidths[0] : ''}.jpg')"` : '';

  const list = (k) => m[k] || [];
  const academic = m.academic.length
    ? `<ol class="timeline" role="list">${m.academic
        .map(
          (a) => `<li class="timeline__item">${a.year ? `<span class="timeline__year">${esc(a.year)}</span>` : ''}
            <p class="timeline__title">${esc(a.degree)}${a.level ? ` <span class="timeline__level">${esc(a.level)}</span>` : ''}</p>
            ${a.institution ? `<p class="timeline__meta">${esc(a.institution)}</p>` : ''}
            ${a.note ? `<p class="timeline__note">${esc(a.note)}</p>` : ''}</li>`,
        )
        .join('')}</ol>`
    : '';
  const experience = m.experience.length
    ? `<ul class="xp-grid" role="list">${m.experience
        .map((x) => {
          const head = `${x.role ? `<p class="xp__role">${esc(x.role)}</p>` : ''}<p class="${x.role ? 'xp__org' : 'xp__role'}">${esc(x.org)}</p>${x.duration ? `<span class="xp__dur">${esc(x.duration)}</span>` : ''}`;
          const notes = x.notes?.length
            ? `<details class="xp__more"><summary>Key work <span aria-hidden="true">+</span></summary><ul role="list">${x.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></details>`
            : '';
          return `<li class="xp${notes ? ' xp--notes' : ''}">${head}${notes}</li>`;
        })
        .join('')}</ul>`
    : '';
  const dated = (items, cls = 'rows') =>
    items.length
      ? `<ul class="${cls}" role="list">${items.map((r) => `<li>${linkify(r.text)}${r.dates || r.duration ? ` <span class="xp__dur">${esc(r.dates || r.duration)}</span>` : ''}</li>`).join('')}</ul>`
      : '';
  const chips = (items, mod = '') => (items.length ? `<ul class="tags${mod}" role="list">${items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '');
  const sub = (title, body) => (body ? `<div class="psub"><h4 class="psub__title">${title}</h4>${body}</div>` : '');

  const theses = list('theses').length
    ? `<ul class="theses" role="list">${list('theses')
        .map((t) => `<li class="thesis"><span class="thesis__level">${esc(t.level)}</span><p class="thesis__title">${esc(t.title)}</p>${t.note ? `<p class="thesis__note">${esc(t.note)}</p>` : ''}</li>`)
        .join('')}</ul>`
    : '';

  const pubCount = m.publications.length;
  const pubItem = (p) => {
    const extra = [p.url && !p.text.includes(p.url) ? p.url : '', p.doi && !p.text.includes(p.doi) && !(p.url || '').includes(p.doi) ? p.doi : '']
      .filter(Boolean)
      .map((l) => ` ${linkify(l)}`)
      .join('');
    const more = (p.links || []).slice(1).map((l) => ` · ${linkify(l)}`).join('');
    return `<li class="pub">${linkify(p.text)}${extra}${more}</li>`;
  };
  const groups = [...new Set(m.publications.map((p) => p.group || ''))];
  const collapsible = pubCount > 6;
  const pubs = pubCount
    ? `${pubCount > 4 ? `<label class="pubs__search"><span class="sr-only">Search publications</span><input type="search" placeholder="Search ${pubCount} publications by title, venue or year" data-pubs-search autocomplete="off"></label><p class="pubs__empty" data-pubs-empty hidden>No publication matches that search.</p>` : ''}
      <div class="pubs-wrap${collapsible ? ' pubs--collapsed' : ''}" data-pubs>${groups
        .map((g) => {
          const items = m.publications.filter((p) => (p.group || '') === g);
          return `${g ? `<h4 class="psub__title pubs__group">${esc(g)} <span class="count">${items.length}</span></h4>` : ''}<ol class="pubs" role="list">${items.map(pubItem).join('')}</ol>`;
        })
        .join('')}</div>${collapsible ? `<button class="pill pill--ink pubs__more" type="button" aria-expanded="false" data-pubs-toggle>Show all ${pubCount}</button>` : ''}${
        m.publicationsNote ? `<p class="pubs__note">${esc(m.publicationsNote)}</p>` : ''
      }`
    : '';
  const honours = m.honours.length
    ? `<ul class="badges" role="list">${m.honours
        .map((h) => `<li class="badge"><span class="badge__icon">${SVG.award}</span><p>${esc(h.text)}${h.dates ? `<span class="badge__date">${esc(h.dates)}</span>` : ''}</p></li>`)
        .join('')}</ul>`
    : '';
  const certs = list('certifications').length
    ? `${m.certificationsNote ? `<p class="psub__note">${esc(m.certificationsNote)}</p>` : ''}${
        list('certifications').length > 8
          ? `${chips(list('certifications').slice(0, 8), ' tags--cert')}<details class="more-chips"><summary>Show ${list('certifications').length - 8} more</summary>${chips(list('certifications').slice(8), ' tags--cert')}</details>`
          : chips(list('certifications'), ' tags--cert')
      }`
    : '';

  const n = (k) => list(k).length;
  const blocks = [
    ['summary', 'Summary', m.summary ? `<p class="psec__lead">${esc(m.summary)}</p>` : '', 0],
    ['academic', 'Education', academic, m.academic.length],
    ['experience', 'Experience', experience, m.experience.length],
    ['roles', 'Roles', dated(list('roles')), n('roles')],
    ['research', 'Research', sub('Research interests', chips(list('interests'), ' tags--blue')) + sub('Theses', theses) + sub('Research work', dated(m.research.map((r) => ({ text: r.text, dates: r.duration })))), n('interests') + n('theses') + m.research.length],
    ['teaching', 'Teaching', chips(list('courses')), n('courses')],
    ['projects', 'Projects', dated(list('projects')), n('projects')],
    ['publications', 'Publications', pubs, pubCount],
    ['events', 'Events', dated(list('events'), 'rows rows--events'), n('events')],
    ['honours', 'Honours', honours, m.honours.length],
    ['certifications', 'Certifications', certs, n('certifications')],
    ['skills', 'Skills', sub('Technical skills', chips(list('skills'))) + sub('Languages', chips(list('languages'), ' tags--lang')), n('skills')],
  ].filter(([, , b]) => b);

  const metrics = list('metrics').length
    ? `<dl class="profile__metrics">${list('metrics').map((x) => `<div><dt>${esc(x.label)}</dt><dd>${esc(x.value)}</dd></div>`).join('')}</dl>`
    : '';
  const links = list('links').length
    ? `<div class="profile__links">${list('links').map((l) => `<a class="chip chip--link" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}<span aria-hidden="true">↗</span></a>`).join('')}</div>`
    : '';
  const phone = site.SHOW_PHONE && m.phone;
  return `
  <div class="profile__progress" data-progress></div>
  <button class="profile__close" type="button" data-profile-close aria-label="Close profile">${SVG.close}</button>
  <div class="profile__layout">
    <aside class="profile__rail" aria-label="Contact and downloads">
      <div class="grain"></div>
      <div class="profile__portrait${lowRes ? ' profile__portrait--lowres' : ''}"${lowResBg}>
        <svg class="profile__orbit" viewBox="0 0 200 200" aria-hidden="true"><ellipse cx="100" cy="100" rx="96" ry="78" transform="rotate(-24 100 100)"/><circle cx="187" cy="64" r="6"/></svg>
        <div class="profile__portrait-frame" data-flip-photo>${portrait}</div>
      </div>
      <h2 class="profile__name" id="profile-name">${esc(m.name)}</h2>
      <p class="profile__post">${esc(m.post)}</p>
      ${m.qualification ? `<p class="profile__qual">${esc(m.qualification)}</p>` : ''}
      <div class="profile__chips">
        ${m.email ? `<a class="chip" href="mailto:${esc(m.email)}">${SVG.mail}<span>${esc(m.email)}</span></a>` : ''}
        ${phone ? `<a class="chip" href="tel:${esc(m.phone.replace(/[^\d+]/g, ''))}">${SVG.phone}<span>${esc(m.phone)}</span></a>` : ''}
      </div>
      ${metrics}${links}
      <div class="profile__actions">
        ${
          m.cv
            ? `<a class="pill pill--yellow" href="${withBase(BASE, m.cv)}" download>${ICON.download}Download CV</a>`
            : `<p class="profile__cv-soon">CV coming soon</p>`
        }
        <button class="profile__share" type="button" data-share>${SVG.share}Share profile</button>
      </div>
    </aside>
    <div class="profile__main">
      <p class="profile__kicker">${m.isHod ? 'Director' : 'Faculty profile'} · ${esc(site.shortName)}</p>
      <p class="profile__headline" aria-hidden="true">${esc(m.name)}</p>
      ${blocks.length > 1 ? `<nav class="profile__nav" aria-label="Profile sections">${blocks.map(([id, t, , c]) => `<a href="#p-${id}" data-spy="${id}">${t}${c ? ` <span class="count">${c}</span>` : ''}</a>`).join('')}</nav>` : ''}
      ${blocks.map(([id, t, b, c]) => section(id, t, b, c)).join('')}
    </div>
  </div>`;
}

export function initProfileOverlay(faculty) {
  const root = document.querySelector('[data-profile]');
  const sheet = root.querySelector('[data-profile-sheet]');
  const bySlug = new Map(faculty.map((m) => [m.slug, m]));
  let current = null, opener = null, releaseTrap = null, pushed = false, io = null;
  const baseTitle = document.title;

  const findCard = (slug) => document.querySelector(`.folder[data-slug="${slug}"]`);

  async function open(slug, { fromHistory = false } = {}) {
    const m = bySlug.get(slug);
    if (!m || current === slug) return;
    current = slug;
    opener = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : findCard(slug)?.querySelector('.folder__more');
    pushed = !fromHistory;

    sheet.innerHTML = render(m);
    root.hidden = false;
    document.documentElement.classList.add('profile-open');
    stopScroll();
    document.title = `${m.name} — Faculty — ${site.instituteName}`;

    const card = findCard(slug);
    const paper = card?.querySelector('.folder__paper');
    const paperVisible = paper && paper.getBoundingClientRect().bottom > 0 && paper.getBoundingClientRect().top < innerHeight;
    const reduced = prefersReducedMotion();
    gsap.set(sheet.children, { autoAlpha: 0 });
    gsap.fromTo(root.querySelector('.profile__scrim'), { autoAlpha: 0 }, { autoAlpha: 1, duration: reduced ? 0.2 : 0.6 });
    if (paperVisible && !reduced) {
      card.classList.add('is-open');
      Flip.fit(sheet, paper, { scale: true });
      gsap.set(sheet, { borderRadius: 10 });
      await gsap.to(sheet, { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0, borderRadius: 32, duration: 0.95, ease: 'expo.inOut' });
    } else {
      await gsap.fromTo(sheet, { autoAlpha: 0, y: 40, scale: 0.98 }, { autoAlpha: 1, y: 0, scale: 1, duration: reduced ? 0.2 : 0.6, ease: 'power3.out' });
    }
    gsap.set(sheet, { clearProps: 'transform,borderRadius' });
    gsap.set(sheet.children, { visibility: 'visible' }); // focusable right away
    gsap.to(sheet.children, { opacity: 1, duration: 0.45, stagger: 0.04 });
    gsap.from(sheet.querySelector('[data-flip-photo]'), { scale: 0.6, rotation: -8, duration: 0.9, ease: 'back.out(1.6)' });

    wireInside(m);
    sheet.querySelector('[data-profile-close]').focus({ preventScroll: true });
    releaseTrap = trapFocus(root);
  }

  async function close({ fromHistory = false } = {}) {
    if (!current) return;
    const slug = current;
    current = null;
    io?.disconnect();
    releaseTrap?.();
    const card = findCard(slug);
    const paper = card?.querySelector('.folder__paper');
    const reduced = prefersReducedMotion();
    gsap.to(sheet.children, { autoAlpha: 0, duration: 0.25 });
    gsap.to(root.querySelector('.profile__scrim'), { autoAlpha: 0, duration: 0.6, delay: 0.2 });
    document.documentElement.classList.remove('profile-open');
    if (paper && !reduced && paper.getBoundingClientRect().bottom > 0 && paper.getBoundingClientRect().top < innerHeight) {
      card.classList.add('is-open');
      const state = { x: 0, y: 0 };
      await gsap.to(state, { duration: 0.15 }); // let the content fade first
      await gsap.to(sheet, { ...fitVars(sheet, paper), borderRadius: 10, duration: 0.85, ease: 'expo.inOut' });
      setTimeout(() => !card.matches(':hover') && setOpen(card, false), 1400);
    } else {
      await gsap.to(sheet, { autoAlpha: 0, y: 30, duration: reduced ? 0.15 : 0.4 });
    }
    root.hidden = true;
    gsap.set(sheet, { clearProps: 'all' });
    sheet.innerHTML = '';
    startScroll();
    document.title = baseTitle;
    if (!fromHistory) {
      if (pushed) history.back();
      else history.replaceState(null, '', location.pathname + location.search);
    }
    (opener && document.contains(opener) ? opener : card?.querySelector('.folder__more'))?.focus({ preventScroll: true });
  }

  /** Flip.fit vars for animating the sheet back onto the paper. */
  function fitVars(el, target) {
    return Flip.fit(el, target, { scale: true, getVars: true });
  }

  function wireInside(m) {
    sheet.querySelectorAll('[data-profile-close]').forEach((b) => b.addEventListener('click', () => close()));
    const toggle = sheet.querySelector('[data-pubs-toggle]');
    toggle?.addEventListener('click', () => {
      const list = sheet.querySelector('[data-pubs]');
      const collapsed = list.classList.toggle('pubs--collapsed');
      if (collapsed) sheet.querySelector('#p-publications')?.scrollIntoView({ block: 'start' });
      toggle.setAttribute('aria-expanded', String(!collapsed));
      toggle.textContent = collapsed ? `Show all ${m.publications.length}` : 'Show fewer';
    });
    const search = sheet.querySelector('[data-pubs-search]');
    search?.addEventListener('input', () => {
      const q = search.value.trim().toLowerCase();
      const wrap = sheet.querySelector('[data-pubs]');
      wrap.classList.toggle('is-searching', !!q);
      let hits = 0;
      wrap.querySelectorAll('.pub').forEach((li) => {
        const ok = !q || li.textContent.toLowerCase().includes(q);
        li.hidden = !ok;
        hits += ok;
      });
      wrap.querySelectorAll('.pubs').forEach((ol) => {
        const h = ol.previousElementSibling;
        const any = [...ol.children].some((li) => !li.hidden);
        ol.hidden = !any;
        if (h?.matches('.pubs__group')) h.hidden = !any;
      });
      sheet.querySelector('[data-pubs-empty]').hidden = hits > 0;
      if (toggle) toggle.hidden = !!q;
    });
    sheet.querySelector('[data-share]')?.addEventListener('click', async () => {
      const url = `${location.origin}${location.pathname}#/faculty/${m.slug}`;
      try {
        if (navigator.share) await navigator.share({ title: m.name, text: `${m.name} — ${m.post}`, url });
        else {
          await navigator.clipboard.writeText(url);
          toast('Profile link copied');
        }
      } catch {
        /* share sheet dismissed */
      }
    });
    // section chips: smooth scroll inside the sheet
    sheet.querySelectorAll('[data-spy]').forEach((a) =>
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const t = sheet.querySelector(a.getAttribute('href'));
        const nav = sheet.querySelector('.profile__nav');
        sheet.scrollTo({ top: t.offsetTop - (nav?.offsetHeight || 0) - 6, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }),
    );
    // reveal + scroll-spy + progress
    const chips = new Map([...sheet.querySelectorAll('[data-spy]')].map((a) => [a.dataset.spy, a]));
    io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            const id = e.target.id.replace('p-', '');
            chips.forEach((a, k) => a.classList.toggle('is-active', k === id));
            const act = chips.get(id), nav = act?.parentElement;
            if (act && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: act.offsetLeft - 16, behavior: 'smooth' });
          }
        }),
      { root: sheet, rootMargin: '-20% 0px -55% 0px' },
    );
    sheet.querySelectorAll('[data-psec]').forEach((s, i) => (i < 2 ? s.classList.add('is-in') : io.observe(s)));
    const bar = sheet.querySelector('[data-progress]');
    sheet.addEventListener('scroll', () => {
      const p = sheet.scrollTop / Math.max(1, sheet.scrollHeight - sheet.clientHeight);
      bar.style.transform = `scaleX(${p})`;
    }, { passive: true });
  }

  function toast(msg) {
    const t = Object.assign(document.createElement('p'), { className: 'toast', textContent: msg });
    t.setAttribute('role', 'status');
    document.body.append(t);
    gsap.fromTo(t, { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.3, onComplete: () => gsap.to(t, { autoAlpha: 0, delay: 1.8, onComplete: () => t.remove() }) });
  }

  root.querySelector('[data-profile-close]').addEventListener('click', () => close());
  document.addEventListener('keydown', (e) => e.key === 'Escape' && current && close());

  // links (folder "+" / "More Details" / "Meet our HOD") just change the hash → router below
  addEventListener('hashchange', () => {
    const m = location.hash.match(ROUTE);
    if (m) open(m[1]);
    else if (current) close({ fromHistory: true });
  });

  // deep link on load
  const initial = location.hash.match(ROUTE);
  if (initial && bySlug.has(initial[1])) {
    pushed = false;
    requestAnimationFrame(() => open(initial[1], { fromHistory: true }));
  }

  return { open, close };
}
