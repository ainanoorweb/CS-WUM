// Offline retrieval over the knowledge base (no network, no API key needed).
// Pure functions only, so it can be unit-tested in Node and reused by the widget.

const STOP = new Set(('a an the is are am was were be to of in on at for and or do does did i you we my your our can could ' +
  'would should will how what when where which who whom why please tell me about it its this that there with from by as if ' +
  'any have has had get give need want know let hi hello hey').split(' '));

export function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s@.\-]/gu, ' ')
    .split(/\s+/)
    .map(t => t.replace(/^[.\-]+|[.\-]+$/g, ''))
    .filter(t => t && !STOP.has(t))
    .map(stem);
}

function stem(t) {
  if (t.length > 4 && t.endsWith('ies')) return t.slice(0, -3) + 'y';
  if (t.length > 4 && t.endsWith('es')) return t.slice(0, -2);
  if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss')) return t.slice(0, -1);
  return t;
}

export function buildIndex(items) {
  const docs = items.map(item => {
    const fields = [
      [item.q, 3],
      [(item.keywords || []).join(' '), 3],
      [item.a, 1]
    ];
    const tf = new Map();
    let len = 0;
    for (const [text, weight] of fields) {
      for (const tok of tokenize(text)) {
        tf.set(tok, (tf.get(tok) || 0) + weight);
        len += weight;
      }
    }
    return { item, tf, len };
  });
  const df = new Map();
  for (const d of docs) for (const tok of d.tf.keys()) df.set(tok, (df.get(tok) || 0) + 1);
  const avgLen = docs.reduce((s, d) => s + d.len, 0) / Math.max(docs.length, 1);
  return { docs, df, N: docs.length, avgLen };
}

export function search(index, query, limit = 3) {
  const qt = tokenize(query);
  if (!qt.length) return [];
  const k1 = 1.4, b = 0.7;
  const scored = index.docs.map(d => {
    let score = 0;
    for (const t of qt) {
      const f = d.tf.get(t);
      if (!f) continue;
      const n = index.df.get(t) || 0;
      const idf = Math.log(1 + (index.N - n + 0.5) / (n + 0.5));
      score += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * d.len) / index.avgLen)));
    }
    return { item: d.item, score };
  }).filter(r => r.score > 0).sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

// Quick intents that should always surface contact details, whatever the FAQ says.
export function detectIntent(text) {
  const t = String(text || '').toLowerCase();
  const has = re => re.test(t);
  if (has(/\b(human|real person|someone|staff|agent|representative|speak to|talk to)\b/)) return 'human';
  if (has(/\b(phone|call|number|ring|telephone|landline)\b/)) return 'phone';
  if (has(/\b(e-?mail|mail)\b/)) return 'email';
  if (has(/\b(where|address|location|map|direction|directions|reach campus|find you)\b/)) return 'location';
  if (has(/\b(thanks|thank you|shukriya|jazak)/)) return 'thanks';
  if (has(/^(hi|hello|hey|salam|assalam|aoa|good (morning|evening|afternoon))\b/)) return 'greeting';
  return null;
}
