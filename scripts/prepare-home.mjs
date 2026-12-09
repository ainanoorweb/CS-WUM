/**
 * Home page asset pipeline.  `npm run home`
 *  - Runs scripts/home-cutout.py (sky removed from the building photo, fog textures).
 *  - Converts source/Home/* to AVIF/WebP in public/img/home/. Source files are never modified.
 *  Sources:
 *    building-main.jpg            hero (main building, Matital campus)
 *    vc.jpg                       Vice-Chancellor portrait (wum.edu.pk, "A message from Vice-Chancellor")
 *    journey-<slug>.jpg           "What you will get" stops (one photo per stop, never swapped)
 *    campus-map.png               reference used to model the 3D campus map
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'source/Home');
const GEN = path.join(SRC, 'generated');
const OUT = path.join(ROOT, 'public/img/home');
fs.mkdirSync(OUT, { recursive: true });

execFileSync('python3', [path.join(ROOT, 'scripts/home-cutout.py')], { stdio: 'inherit' });

const jobs = [
  // [source, name, widths, keep alpha]
  [path.join(GEN, 'building-cutout.png'), 'building', [1280, 1920], true],
  [path.join(GEN, 'fog-back.png'), 'fog-back', [1600], true],
  [path.join(GEN, 'fog-mid.png'), 'fog-mid', [1600], true],
  [path.join(GEN, 'fog-front.png'), 'fog-front', [1600], true],
  [path.join(SRC, 'vc.jpg'), 'vc', [450], false],
];
for (const f of fs.readdirSync(SRC)) {
  const m = f.match(/^journey-(.+)\.(jpe?g|png)$/i);
  if (m) jobs.push([path.join(SRC, f), `journey-${m[1]}`, [500, 820], false]);
}

for (const f of fs.readdirSync(GEN)) {
  const m = f.match(/^soc-(.+)\.png$/);
  if (m) jobs.push([path.join(GEN, f), `soc-${m[1]}`, [300], true]);
}

fs.copyFileSync(path.join(SRC, 'campus-map.png'), path.join(OUT, 'campus-map.png'));

for (const [file, name, widths, alpha] of jobs) {
  const meta = await sharp(file).metadata();
  for (const w of widths.filter((w) => w <= meta.width).concat(widths.every((w) => w > meta.width) ? [meta.width] : [])) {
    const img = () => sharp(file).rotate().resize({ width: w });
    await img().webp({ quality: alpha ? 80 : 80, alphaQuality: 85 }).toFile(path.join(OUT, `${name}-${w}.webp`));
    await img().avif({ quality: alpha ? 55 : 52 }).toFile(path.join(OUT, `${name}-${w}.avif`));
  }
  console.log(name.padEnd(22), `${meta.width}×${meta.height}`);
}
