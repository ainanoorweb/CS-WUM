/** "Choose your line": three yellow folders (shared folder component) built from contact.channels. */
import { initFolderCards } from './folder-card.js';
import { esc, telHref, mapsHref } from '../core/knowledge.js';

const TITLES = { admissions: ['Admissions office', 'Admissions'], general: ['University front desk', 'Front Desk'], director: ['Institute of CS&IT', 'The Institute'] };
const ORDER = ['admissions', 'general', 'director'];

const row = (k, v, extra = '') => `<li class="chf__row"><span class="chf__k">${esc(k)}</span><button type="button" class="chf__v" data-copy="${esc(v)}" aria-label="Copy ${esc(k)}: ${esc(v)}">${esc(v)}</button>${extra}</li>`;

export function renderChannelFolders(kb, { showPhones = true, base = '/' } = {}) {
  const list = document.querySelector('[data-folders]');
  const chans = ORDER.map((id) => kb.contact.channels.find((c) => c.id === id)).filter(Boolean);
  list.innerHTML = chans.map((c) => {
    const [label, title] = TITLES[c.id] || [c.label, c.label];
    const rows = [];
    if (c.name) rows.push(`<li class="chf__row chf__row--name"><span class="chf__k">Director</span><span class="chf__who">${esc(c.name)}</span></li>`);
    if (showPhones) (c.phone || []).forEach((p, i) => rows.push(row(i ? `Phone ${i + 1}` : 'Phone', p, `<a class="chf__mini" href="${telHref(p)}" aria-label="Call ${esc(p)}">Call</a>`)));
    if (showPhones && c.fax) rows.push(row('Fax', c.fax));
    if (c.email) rows.push(row('Email', c.email, `<a class="chf__mini" href="mailto:${esc(c.email)}" aria-label="Email ${esc(c.email)}">Email</a>`));
    if (c.address) rows.push(`<li class="chf__row chf__row--addr"><span class="chf__k">Address</span><button type="button" class="chf__v chf__v--wrap" data-copy="${esc(c.address)}" aria-label="Copy address">${esc(c.address)}</button></li>`);
    const actions = [
      c.portal && `<a class="chf__act" href="${esc(c.portal)}" target="_blank" rel="noopener">Admissions portal ↗</a>`,
      c.address && `<a class="chf__act" href="${mapsHref(c.address)}" target="_blank" rel="noopener">Directions ↗</a>`,
      c.id === 'director' && `<a class="chf__act" href="${base}faculty/">Meet the team →</a>`,
    ].filter(Boolean).join('');
    return `
<li class="folder-grid__item">
  <article class="folder folder--channel" aria-labelledby="ch-${c.id}" tabindex="0">
    <div class="folder__shadow" aria-hidden="true"></div>
    <div class="folder__tilt">
      <div class="folder__back" aria-hidden="true"></div>
      <div class="folder__paper">
        <div class="folder__paper-body chf__body">
          <ul class="chf__rows" role="list">${rows.join('')}</ul>
          ${actions ? `<div class="chf__acts">${actions}</div>` : ''}
          ${c.note ? `<p class="chf__note">${esc(c.note)}</p>` : ''}
        </div>
      </div>
      <div class="folder__flap">
        <div class="folder__flap-face" aria-hidden="true"></div>
        <div class="folder__flap-content">
          <p class="folder__post">${esc(label)}</p>
          <h3 class="folder__name" id="ch-${c.id}">${esc(title)}</h3>
          <span class="chf__open" aria-hidden="true">Open +</span>
        </div>
      </div>
    </div>
  </article>
</li>`;
  }).join('');
  return initFolderCards(list);
}
