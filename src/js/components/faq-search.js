/**
 * FAQ search: one implementation shared with the chat assistant.
 * Loads public/chat-widget/search.js (BM25 over q + keywords + a) at runtime and
 * adds a substring fallback so partial words ("schol", "hoste") still match while typing.
 */
const BASE = import.meta.env.BASE_URL || '/';

export async function createFaqSearch(items) {
  const mod = await import(/* @vite-ignore */ `${BASE}chat-widget/search.js`);
  const index = mod.buildIndex(items);
  const hay = items.map((i) => `${i.q} ${(i.keywords || []).join(' ')} ${i.a}`.toLowerCase());

  /** Returns { ids: Set of matching ids (best first in .order), terms: words to highlight }. */
  function query(text) {
    const q = String(text || '').trim();
    if (!q) return null;
    const ranked = mod.search(index, q, items.length).map((r) => r.item.id);
    const words = q.toLowerCase().split(/\s+/).filter((w) => w.length >= 3);
    // partial-word fallback: every typed word (3+ letters) appears somewhere in the item
    const partial = words.length
      ? items.filter((_, n) => words.every((w) => hay[n].includes(w))).map((i) => i.id)
      : [];
    const order = [...new Set([...ranked, ...partial])];
    const terms = [...new Set([...words, ...mod.tokenize(q)])].filter((t) => t.length >= 3);
    return { ids: new Set(order), order, terms };
  }
  return { query };
}

/** Wrap matching text in <mark> inside an element's text nodes (no innerHTML re-parse). */
export function highlight(root, terms) {
  root.querySelectorAll('mark.fq-hl').forEach((m) => m.replaceWith(...m.childNodes));
  root.normalize();
  if (!terms?.length) return;
  const re = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    const text = node.nodeValue;
    if (!re.test(text)) return;
    re.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let last = 0;
    text.replace(re, (m, _g, at) => {
      frag.append(text.slice(last, at));
      const mark = document.createElement('mark');
      mark.className = 'fq-hl';
      mark.textContent = m;
      frag.append(mark);
      last = at + m.length;
      return m;
    });
    frag.append(text.slice(last));
    node.replaceWith(frag);
  });
}
