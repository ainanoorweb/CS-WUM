/**
 * Events asset pipeline.  `npm run events`
 *  - Trims + encodes the supplied central hero asset (keeps alpha) → public/img/events/hero/
 *  - Encodes every event photo (avif + webp, 2 widths) → public/img/events/<slug>/
 *  - Writes src/data/events-media.json  { hero:{...}, events:{ <slug>:[{avif,webp,w,h}] } }
 * Source photos are never modified. 0-byte / unreadable files are skipped.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'source/Events/Events');
const HERO_SRC = '/tmp/claude-0/-home-user/1c221f31-f0cb-53da-8070-ed512da054d4/images/1.webp';
const OUT = path.join(ROOT, 'public/img/events');
const WIDTHS = [820, 1600];

// folder on disk -> event slug. Folders not listed here are ignored.
const MAP = {
  'Conference 2024': 'conference-2024',
  'Conferece 2025': 'conference-2025',
  Conference: 'conference-2025', // same 2025 conference, extra photos
  'Tec expo 2024': 'tech-expo-2024',
  'Tech Expo 2026': 'tech-expo-2026',
  '7th Convocation': 'convocation-7',
  '8th Convocation 2026': 'convocation-8',
  '1 day nattive': 'react-native-seminar',
  'Conference 2026': 'conference-2026',
  'Tech Expo 2025': 'tech-expo-2025',
  'MOU The Net Rider': 'mou-net-rider',
  'MOU Cyber Zone': 'mou-cs-zone',
  Sports: 'pink-games-2026',
};

const ok = (f) => { try { return fs.statSync(f).size > 1024; } catch { return false; } };
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

async function encode(input, outDir, stem) {
  const img = sharp(input, { failOn: 'none' }).rotate();
  const meta = await img.metadata();
  const srcW = meta.width || WIDTHS[0];
  const alpha = (meta.hasAlpha && meta.channels === 4) || false;
  const outW = WIDTHS.filter((w) => w <= srcW).concat(srcW < WIDTHS[0] ? [srcW] : []);
  const variants = { avif: [], webp: [], w: srcW, h: meta.height || 0, alpha };
  for (const w of [...new Set(outW)].sort((a, b) => a - b)) {
    for (const fmt of ['avif', 'webp']) {
      const name = `${stem}-${w}.${fmt}`;
      await sharp(input, { failOn: 'none' })
        .rotate()
        .resize({ width: w, withoutEnlargement: true })
        [fmt]({ quality: fmt === 'avif' ? 52 : 74 })
        .toFile(path.join(outDir, name));
      variants[fmt].push({ w, src: `/img/events/${path.basename(outDir)}/${name}` });
    }
  }
  return variants;
}

// ---- hero ----
const heroDir = path.join(OUT, 'hero');
fs.mkdirSync(heroDir, { recursive: true });
const trimmed = await sharp(HERO_SRC).trim({ threshold: 6 }).toBuffer();
const heroMeta = await sharp(trimmed).metadata();
for (const fmt of ['avif', 'webp', 'png']) {
  await sharp(trimmed).resize({ width: 1100, withoutEnlargement: true })[fmt === 'png' ? 'png' : fmt](fmt === 'png' ? { compressionLevel: 9 } : { quality: fmt === 'avif' ? 60 : 82 }).toFile(path.join(heroDir, `core.${fmt}`));
}
// solid silhouette of the asset (alpha thresholded + slightly grown): used as a CSS mask so the
// EVENT letters never show through the asset's glassy, semi-transparent areas
{
  const a = await sharp(path.join(heroDir, 'core.png')).extractChannel('alpha').threshold(10).dilate(2).raw().toBuffer({ resolveWithObject: true });
  const { width, height } = a.info;
  await sharp({ create: { width, height, channels: 3, background: '#fff' } })
    .joinChannel(a.data, { raw: { width, height, channels: 1 } })
    .png({ compressionLevel: 9 }).toFile(path.join(heroDir, 'core-mask.png'));
}
const hero = { w: heroMeta.width, h: heroMeta.height, ar: `${heroMeta.width} / ${heroMeta.height}`, avif: '/img/events/hero/core.avif', webp: '/img/events/hero/core.webp', png: '/img/events/hero/core.png' };

// ---- events ----
const events = {};
for (const [folder, slug] of Object.entries(MAP)) {
  const dir = path.join(SRC, folder);
  if (!fs.existsSync(dir)) { console.warn('missing folder', folder); continue; }
  const files = fs.readdirSync(dir).filter((f) => /\.(jpe?g|jfif|png|webp)$/i.test(f) && ok(path.join(dir, f))).sort();
  if (!files.length) continue;
  const outDir = path.join(OUT, slug);
  fs.mkdirSync(outDir, { recursive: true });
  events[slug] = events[slug] || [];
  for (let i = 0; i < files.length; i++) {
    try {
      const v = await encode(path.join(dir, files[i]), outDir, `${slug}-${events[slug].length + 1}`);
      events[slug].push(v);
    } catch (e) { console.warn('skip', files[i], e.message); }
  }
  console.log(slug.padEnd(22), events[slug].length, 'photos');
}

fs.writeFileSync(path.join(ROOT, 'src/data/events-media.json'), JSON.stringify({ hero, events }, null, 2));
console.log('hero', hero.w + '×' + hero.h, '· wrote src/data/events-media.json');
