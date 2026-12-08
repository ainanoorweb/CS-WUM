/**
 * "Choose your line": a three-row directory built from contact.channels.
 * Each row = number + desk name, the details (tap to copy) and direct actions.
 * Rows: Admissions (blue), Front Desk (light), The Institute (yellow).
 */
import { esc, telHref, mapsHref } from '../core/knowledge.js';

const DESKS = {
  admissions: { label: 'Admissions office', title: 'Admissions', blurb: 'Applying, eligibility, merit lists and admission dates.' },
  general: { label: 'University front desk', title: 'Front Desk', blurb: 'General enquiries for the university, hostels and offices.' },
  director: { label: 'Institute of CS&IT', title: 'The Institute', blurb: 'Programmes, faculty and everything about CS & IT.' },
};
const ORDER = ['admissions', 'general', 'director'];
const ICON = {
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3c.8 0 1.3.4 1.6 1.2l1.2 2.9c.3.8.1 1.4-.5 1.9L8 10.2a12 12 0 0 0 5.8 5.8l1.2-1.3c.5-.6 1.1-.8 1.9-.5l2.9 1.2c.8.3 1.2.8 1.2 1.6v2.4c0 1.1-.9 2-2 2C10.3 21.4 2.6 13.7 2.6 5c0-1.1.9-2 2-2H7Z" fill="currentColor"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.6 7-12a7 7 0 1 0-14 0c0 5.4 7 12 7 12Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.6" fill="currentColor"/></svg>',
  fax: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4.5 4.2-6.5 8-6.5s7 2 8 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};

const detail = (icon, k, v, copy = true) => `<li class="dir__item">
  <span class="dir__ico">${ICON[icon]}</span>
  <span class="dir__k">${esc(k)}</span>
  ${copy ? `<button type="button" class="dir__v" data-copy="${esc(v)}" data-cursor="COPY" aria-label="Copy ${esc(k)}: ${esc(v)}">${esc(v)}</button>` : `<span class="dir__v dir__v--plain">${esc(v)}</span>`}
</li>`;

export function renderChannelDirectory(kb, { showPhones = true, base = '/' } = {}) {
  const list = document.querySelector('[data-directory]');
  if (!list) return [];
  const chans = ORDER.map((id) => kb.contact.channels.find((c) => c.id === id)).filter(Boolean);
  list.innerHTML = chans.map((c, i) => {
    const d = DESKS[c.id] || { label: c.label, title: c.label, blurb: '' };
    const items = [];
    if (c.name) items.push(detail('user', 'Director', c.name, false));
    if (showPhones && c.phone?.length) items.push(...c.phone.map((p, n) => detail('phone', n ? `Phone ${n + 1}` : 'Phone', p)));
    if (showPhones && c.fax) items.push(detail('fax', 'Fax', c.fax));
    if (c.email) items.push(detail('mail', 'Email', c.email));
    if (c.address) items.push(detail('pin', 'Address', c.address));
    const first = showPhones && c.phone?.[0];
    const acts = [
      first && `<a class="dir__btn dir__btn--solid" href="${telHref(first)}" data-cursor="CALL" data-magnet>${ICON.phone}<span>Call</span></a>`,
      c.email && `<a class="dir__btn" href="mailto:${esc(c.email)}" data-cursor="SEND" data-magnet>${ICON.mail}<span>Email</span></a>`,
      c.portal && `<a class="dir__btn" href="${esc(c.portal)}" target="_blank" rel="noopener" data-magnet><span>Admissions portal ↗</span></a>`,
      c.address && `<a class="dir__btn" href="${mapsHref(c.address)}" target="_blank" rel="noopener" data-magnet><span>Directions ↗</span></a>`,
      c.id === 'director' && `<a class="dir__btn" href="${base}faculty/" data-magnet><span>Meet the team →</span></a>`,
    ].filter(Boolean).join('');
    return `<li class="dir dir--${esc(c.id)}" aria-labelledby="dir-${esc(c.id)}">
  <div class="dir__head">
    <span class="dir__num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
    <div>
      <p class="dir__label">${esc(d.label)}</p>
      <h3 class="dir__title" id="dir-${esc(c.id)}">${esc(d.title)}</h3>
      <p class="dir__blurb">${esc(d.blurb)}</p>
    </div>
  </div>
  <ul class="dir__items" role="list">${items.join('')}</ul>
  <div class="dir__acts">${acts}</div>
  ${c.note ? `<p class="dir__note">${esc(c.note)}</p>` : ''}
  ${c.verify ? '<p class="dir__verify">Please confirm with the department</p>' : ''}
</li>`;
  }).join('');
  return [...list.children];
}
