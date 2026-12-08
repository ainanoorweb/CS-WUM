/** The single source of truth for Contact, FAQ and the chat assistant: public/data/wum-knowledge.json */
const BASE = import.meta.env.BASE_URL || '/';
let kb = null;
export const withBase = (p) => BASE.replace(/\/$/, '') + (p.startsWith('/') ? p : '/' + p);
export const loadKB = () => (kb ||= fetch(withBase('/data/wum-knowledge.json')).then((r) => {
  if (!r.ok) throw new Error('knowledge base ' + r.status);
  return r.json();
}));
export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** "061-9200811" -> "+92619200811" for tel: links (display text stays as published). */
export const telHref = (p) => 'tel:' + String(p).replace(/[^\d+]/g, '').replace(/^0/, '+92');
export const mapsHref = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
