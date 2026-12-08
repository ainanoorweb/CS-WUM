/**
 * "Find us": Leaflet + OpenStreetMap tiles (attribution kept), brand-tinted with a CSS filter.
 * Yellow pins drop with a bounce when the section enters the viewport; the segmented toggle
 * flies between campuses; a dashed line joins them with the haversine distance.
 * Leaflet is loaded only when the section is near the viewport. If it fails, the info card
 * (with Google Maps links) still works on its own.
 */
import { gsap } from '../core/gsap.js';
import { esc, telHref, mapsHref } from '../core/knowledge.js';
import { prefersReducedMotion } from '../core/motion.js';

export function haversineKm(a, b) {
  const R = 6371, rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function initCampusMap(kb, { showPhones = true } = {}) {
  const campuses = kb.contact.campuses || [];
  const el = document.querySelector('[data-map]');
  const seg = document.querySelector('[data-seg]');
  const card = document.querySelector('[data-campus-card]');
  if (!el || !campuses.length) return;
  let current = 0, map = null, markers = [];

  const cardHTML = (c) => `
    <p class="ct-map__kicker">${esc(c.name)}</p>
    <p class="ct-map__addr">${esc(c.address)}</p>
    <ul class="ct-map__rows" role="list">
      ${showPhones && c.phone ? `<li><span>Phone</span><a href="${telHref(c.phone)}">${esc(c.phone)}</a></li>` : ''}
      ${c.email ? `<li><span>Email</span><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></li>` : ''}
    </ul>
    <div class="ct-map__acts">
      <a class="btn-ink" href="${mapsHref(c.mapQuery || c.address)}" target="_blank" rel="noopener" data-magnet>Open in Google Maps ↗</a>
      <button class="btn-ghost" type="button" data-copy="${esc(c.address)}">Copy address</button>
    </div>`;

  seg.innerHTML = campuses.map((c, i) => `<button type="button" role="tab" class="seg__b" aria-selected="${i === 0}" data-i="${i}">${esc(c.name.replace(/\s*\(.*\)/, ''))}</button>`).join('') + '<span class="seg__ind" aria-hidden="true"></span>';
  card.innerHTML = cardHTML(campuses[0]);
  const ind = seg.querySelector('.seg__ind');
  const placeInd = () => {
    const b = seg.querySelectorAll('.seg__b')[current];
    gsap.to(ind, { x: b.offsetLeft, width: b.offsetWidth, duration: prefersReducedMotion() ? 0 : 0.5, ease: 'power3.out' });
  };
  requestAnimationFrame(placeInd);
  addEventListener('resize', placeInd);

  const select = (i) => {
    if (i === current) return;
    current = i;
    seg.querySelectorAll('.seg__b').forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
    placeInd();
    const swap = () => { card.innerHTML = cardHTML(campuses[i]); };
    if (prefersReducedMotion()) swap();
    else gsap.timeline().to(card, { yPercent: -8, autoAlpha: 0, duration: 0.25, ease: 'power2.in', onComplete: swap }).fromTo(card, { yPercent: 10 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: 'power3.out' });
    if (map) map.flyTo([campuses[i].lat, campuses[i].lng], 14, { duration: prefersReducedMotion() ? 0 : 1.4 });
  };
  seg.addEventListener('click', (e) => { const b = e.target.closest('.seg__b'); if (b) select(+b.dataset.i); });
  seg.addEventListener('keydown', (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const n = (current + (e.key === 'ArrowRight' ? 1 : -1) + campuses.length) % campuses.length;
    select(n);
    seg.querySelectorAll('.seg__b')[n].focus();
  });

  if (campuses.length > 1) {
    const d = haversineKm(campuses[0], campuses[1]);
    const tag = document.querySelector('[data-distance]');
    tag.textContent = `≈ ${d.toFixed(1)} km apart (straight line)`;
    tag.hidden = false;
  }

  // lazy Leaflet
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    try {
      const [{ default: L }] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]);
      map = L.map(el, { scrollWheelZoom: false, zoomControl: true, attributionControl: true }).setView([campuses[0].lat, campuses[0].lng], 13);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
      el.classList.add('is-ready');
      const icon = L.divIcon({ className: 'pin', html: '<span class="pin__body"></span><span class="pin__shadow"></span>', iconSize: [34, 46], iconAnchor: [17, 44] });
      markers = campuses.map((c, i) => L.marker([c.lat, c.lng], { icon, title: c.name, keyboard: true }).addTo(map).on('click', () => select(i)));
      if (campuses.length > 1) {
        const line = L.polyline(campuses.map((c) => [c.lat, c.lng]), { color: '#356bff', weight: 3, dashArray: '6 10', className: 'ct-map__line' }).addTo(map);
        map.fitBounds(line.getBounds(), { padding: [60, 60] });
        setTimeout(() => map.flyTo([campuses[current].lat, campuses[current].lng], 14, { duration: prefersReducedMotion() ? 0 : 1.4 }), 1600);
      }
      if (!prefersReducedMotion()) {
        markers.forEach((m, i) => {
          const body = m.getElement()?.querySelector('.pin__body');
          const shadow = m.getElement()?.querySelector('.pin__shadow');
          gsap.fromTo(body, { y: -160, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: 'bounce.out', delay: 0.2 + i * 0.25 });
          gsap.fromTo(shadow, { scale: 0.2, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1, ease: 'power2.out', delay: 0.2 + i * 0.25 });
        });
      }
    } catch (err) {
      el.classList.add('is-failed');
      el.innerHTML = `<div class="ct-map__fallback"><p>The map couldn't load. Use the Google Maps links instead:</p><ul>${campuses.map((c) => `<li><a href="${mapsHref(c.mapQuery || c.address)}" target="_blank" rel="noopener">${esc(c.name)} ↗</a></li>`).join('')}</ul></div>`;
    }
  }, { rootMargin: '300px' });
  io.observe(el);
}
