/**
 * Achievements asset pipeline.  `npm run achievements`
 *  - HOD bust (upper chest, bottom edge rounded to the hero circle): source/Achievements/hod-bust.png.
 *  - Decorative award objects: source/Achievements/elements/<name>.png (trophy, badge, medal, certificate).
 *  - Achievement photos from source/Achievements/photos/<NN>-<slug>.jpg (AVIF + WebP, 2 widths).
 *  - Writes src/data/achievements-media.json. Source files are never modified.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'source/Achievements');
const OUT = path.join(ROOT, 'public/img/achievements');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// ---- HOD bust (travelling subject of the page) ----
const bustSrc = path.join(SRC, 'hod-bust.png');
let bust = null;
if (fs.existsSync(bustSrc)) {
  const bm = await sharp(bustSrc).metadata();
  bust = { w: bm.width, h: bm.height, avif: [], webp: [] };
  for (const w of [380, 760]) {
    for (const fmt of ['avif', 'webp']) {
      const name = `hod-bust-${w}.${fmt}`;
      await sharp(bustSrc).resize({ width: w })[fmt]({ quality: fmt === 'avif' ? 60 : 84 }).toFile(path.join(OUT, name));
      bust[fmt].push({ w, src: `/img/achievements/${name}` });
    }
  }
}

// ---- award objects (decoration) ----
const elements = {};
const elDir = path.join(SRC, 'elements');
for (const f of fs.existsSync(elDir) ? fs.readdirSync(elDir).sort() : []) {
  if (!/\.png$/i.test(f)) continue;
  const name = f.replace(/\.png$/i, '');
  const meta = await sharp(path.join(elDir, f)).metadata();
  const w = Math.min(480, meta.width);
  await sharp(path.join(elDir, f)).resize({ width: w }).webp({ quality: 82, alphaQuality: 90 }).toFile(path.join(OUT, `el-${name}.webp`));
  elements[name] = { w, h: Math.round((meta.height * w) / meta.width), src: `/img/achievements/el-${name}.webp` };
}

// ---- photos ----
const photos = {};
const photoDir = path.join(SRC, 'photos');
for (const f of fs.existsSync(photoDir) ? fs.readdirSync(photoDir).sort() : []) {
  if (!/\.(jpe?g|png|webp)$/i.test(f)) continue;
  const slug = f.replace(/^\d+-/, '').replace(/\.[^.]+$/, '');
  const file = path.join(photoDir, f);
  const meta = await sharp(file).metadata();
  const v = { w: meta.width, h: meta.height, avif: [], webp: [] };
  for (const w of [820, 1500].filter((w) => w <= meta.width).concat(meta.width < 820 ? [meta.width] : [])) {
    for (const fmt of ['avif', 'webp']) {
      const name = `${slug}-${w}.${fmt}`;
      await sharp(file).rotate().resize({ width: w })[fmt]({ quality: fmt === 'avif' ? 55 : 78 }).toFile(path.join(OUT, name));
      v[fmt].push({ w, src: `/img/achievements/${name}` });
    }
  }
  photos[slug] = v;
  console.log(slug.padEnd(34), `${meta.width}×${meta.height}`);
}

// ---- finale medallions: square crops (x, y, size in source px), never altered otherwise ----
const FINALE = {
  'finale-sports': { file: 'photos/02-tayyaba-mansab-boxing-gold.jpg', crop: [600, 270, 340] },
  'finale-academic': { file: 'finale/academic-techxpo-2024.jpg', crop: [290, 30, 570] },
};
for (const [name, { file, crop }] of Object.entries(FINALE)) {
  const f = path.join(SRC, file);
  if (!fs.existsSync(f)) continue;
  const [left, top, size] = crop;
  for (const fmt of ['avif', 'webp'])
    await sharp(f).rotate().extract({ left, top, width: size, height: size }).resize(360)[fmt]({ quality: fmt === 'avif' ? 58 : 80 }).toFile(path.join(OUT, `${name}.${fmt}`));
}

fs.writeFileSync(path.join(ROOT, 'src/data/achievements-media.json'), JSON.stringify({ bust, elements, photos }, null, 2));
console.log('bust', bust ? `${bust.w}×${bust.h}` : 'missing (source/Achievements/hod-bust.png)', '· elements', Object.keys(elements).join(', '));
