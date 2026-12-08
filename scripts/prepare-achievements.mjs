/**
 * Achievements asset pipeline.  `npm run achievements`
 *  - HOD transparent cutout (the travelling subject). Uses source/Achievements/hod-cutout.png
 *    when supplied, otherwise the cutout from the Faculty archive. Trimmed, alpha kept.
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
const HOD_CANDIDATES = [
  path.join(SRC, 'hod-cutout.png'),
  path.join(ROOT, 'source/Faculty/Elemets/802007924_2097649827525318_6054416726177549977_n.png'),
];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

// ---- HOD cutout ----
const hodSrc = HOD_CANDIDATES.find((f) => fs.existsSync(f) && fs.statSync(f).size > 1024);
if (!hodSrc) throw new Error('HOD cutout not found (expected source/Achievements/hod-cutout.png)');
const trimmed = await sharp(hodSrc).trim({ threshold: 4 }).png().toBuffer();
const hm = await sharp(trimmed).metadata();
const hod = { w: hm.width, h: hm.height, source: path.relative(ROOT, hodSrc), avif: [], webp: [], png: '' };
for (const w of [640, 1100].filter((w) => w <= hm.width).concat(hm.width < 640 ? [hm.width] : [])) {
  for (const fmt of ['avif', 'webp']) {
    const name = `hod-${w}.${fmt}`;
    await sharp(trimmed).resize({ width: w })[fmt]({ quality: fmt === 'avif' ? 58 : 82 }).toFile(path.join(OUT, name));
    hod[fmt].push({ w, src: `/img/achievements/${name}` });
  }
}
await sharp(trimmed).resize({ width: 1100, withoutEnlargement: true }).png({ compressionLevel: 9 }).toFile(path.join(OUT, 'hod.png'));
hod.png = '/img/achievements/hod.png';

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

fs.writeFileSync(path.join(ROOT, 'src/data/achievements-media.json'), JSON.stringify({ hod, photos }, null, 2));
console.log('hod', `${hod.w}×${hod.h}`, 'from', hod.source);
