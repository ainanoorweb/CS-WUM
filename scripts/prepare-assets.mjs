#!/usr/bin/env node
/**
 * Asset pipeline — re-runnable.
 *   node scripts/prepare-assets.mjs [path/to/Faculty]   (default: source/Faculty)
 *
 *  1. Extracts source/Faculty.rar if the folder is missing (needs unar, unrar or 7z).
 *  2. Converts cut-outs, member photos and logo to AVIF + WebP + PNG/JPEG (1x/2x when possible).
 *  3. Optimises the 4096 px ID-card render (and blanks its baked-in job title so the page
 *     can print the data-driven one on top).
 *  4. Measures the laptop mockup's transparent screen → src/data/laptop-screen.json.
 *  5. Copies CVs → public/cv/<slug>.pdf and fonts → public/fonts (woff2).
 *  6. Writes src/data/media.json (what exists for each member) for build-faculty-data.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { MEMBERS } from './members.config.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.resolve(process.argv[2] || path.join(ROOT, 'source/Faculty'));
const PUB = path.join(ROOT, 'public');
const IMG = path.join(PUB, 'img');
const DATA = path.join(ROOT, 'src/data');
const log = (...a) => console.log('·', ...a);

/* ---------- 0. source ---------- */
if (!fs.existsSync(SRC)) {
  const rar = [path.join(ROOT, 'source/Faculty.rar'), path.join(ROOT, 'Faculty.rar')].find(fs.existsSync);
  if (!rar) throw new Error(`No ${SRC} and no Faculty.rar found`);
  const out = path.dirname(SRC);
  fs.mkdirSync(out, { recursive: true });
  const tools = [`unar -q -f -o "${out}" "${rar}"`, `unrar x -o+ "${rar}" "${out}/"`, `7z x -y -o"${out}" "${rar}"`];
  const ok = tools.some((cmd) => spawnSync('sh', ['-c', cmd], { stdio: 'inherit' }).status === 0);
  if (!ok && !fs.existsSync(SRC)) throw new Error('Could not extract Faculty.rar — install unar');
}

for (const d of ['img/hero', 'img/faculty', 'img/brand', 'cv', 'fonts']) fs.mkdirSync(path.join(PUB, d), { recursive: true });
fs.mkdirSync(DATA, { recursive: true });

export const slugify = (s) =>
  s
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .replace(/\b(dr|ms|mrs|mr|prof)\b\.?/gi, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const find = (dir, re) => fs.readdirSync(dir).filter((f) => re.test(f) && !f.startsWith('._'));

/** Write avif + webp + fallback for a sharp pipeline at the given widths. */
async function emit(input, outBase, widths, { alpha = false, quality = 78, fit } = {}) {
  const meta = await sharp(input).metadata();
  const made = [];
  for (const w of widths) {
    if (w > meta.width * 1.001 && made.length) continue; // never upscale (keep at least one size)
    const width = Math.min(w, meta.width);
    const suffix = widths.length > 1 ? `@${width}` : '';
    const base = sharp(input, { failOn: 'none' }).resize({ width, fit, withoutEnlargement: true });
    await base.clone().avif({ quality: quality - 18, effort: 5 }).toFile(`${outBase}${suffix}.avif`);
    await base.clone().webp({ quality, alphaQuality: 90, effort: 5 }).toFile(`${outBase}${suffix}.webp`);
    if (alpha) await base.clone().png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(`${outBase}${suffix}.png`);
    else await base.clone().flatten({ background: '#ffffff' }).jpeg({ quality, mozjpeg: true }).toFile(`${outBase}${suffix}.jpg`);
    made.push(width);
  }
  return made;
}

/** Trim transparent margins and return a buffer. */
const trimAlpha = async (file) => sharp(file, { failOn: 'none' }).trim({ threshold: 1 }).png().toBuffer();

/* ---------- 1. elements ---------- */
const EL = path.join(SRC, 'Elemets');
const elFile = (re) => path.join(EL, find(EL, re)[0]);
const out = (p) => path.join(IMG, p);
const manifest = { hero: {}, brand: {}, members: {} };

// sharp fails on truncated PNGs → re-encode through Pillow-tolerant path via sharp failOn:'none'
async function loadTolerant(file) {
  return sharp(file, { failOn: 'none' }).png().toBuffer();
}

log('woman cut-out');
{
  const buf = await loadTolerant(elFile(/Woman/i));
  const trimmed = await sharp(buf).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  manifest.hero.woman = { w: trimmed.info.width, h: trimmed.info.height, offX: -trimmed.info.trimOffsetLeft || 0, offY: -trimmed.info.trimOffsetTop || 0 };
  manifest.hero.woman.widths = await emit(trimmed.data, out('hero/woman'), [600], { alpha: true, quality: 80 });
}
log('desk');
{
  const t = await sharp(elFile(/Desk/i)).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  manifest.hero.desk = { w: t.info.width, h: t.info.height };
  manifest.hero.desk.widths = await emit(t.data, out('hero/desk'), [700], { alpha: true });
}
log('laptop mockup + screen rect');
{
  const t = await sharp(elFile(/Laptop Mockup/i)).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  const { data, info } = await sharp(t.data).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, A = (x, y) => data[(y * W + x) * 4 + 3];
  // walk out from the centre of the (transparent) screen until alpha appears
  const cx = Math.round(W / 2), cy = Math.round(H * 0.42);
  let l = cx, r = cx, tp = cy, b = cy;
  while (l > 0 && A(l - 1, cy) < 20) l--;
  while (r < W - 1 && A(r + 1, cy) < 20) r++;
  while (tp > 0 && A(cx, tp - 1) < 20) tp--;
  while (b < H - 1 && A(cx, b + 1) < 20) b++;
  // corner radius: how far in from the corner along the diagonal until transparent
  let rad = 0;
  while (rad < 60 && A(l + rad, tp + rad) >= 20) rad++;
  const screen = {
    source: 'laptop-mockup.png',
    image: { width: W, height: H },
    px: { left: l, top: tp, right: r + 1, bottom: b + 1 },
    left: +((l / W) * 100).toFixed(4),
    top: +((tp / H) * 100).toFixed(4),
    width: +(((r + 1 - l) / W) * 100).toFixed(4),
    height: +(((b + 1 - tp) / H) * 100).toFixed(4),
    radius: +(((rad * 1.6) / W) * 100).toFixed(4),
  };
  fs.writeFileSync(path.join(DATA, 'laptop-screen.json'), JSON.stringify(screen, null, 2));
  manifest.hero.laptop = { w: W, h: H };
  manifest.hero.laptop.widths = await emit(t.data, out('hero/laptop-mockup'), [900, 1500], { alpha: true });
  log('  screen', screen);
}
log('ID card (optimise + blank baked-in title)');
{
  const file = elFile(/id_card/i);
  const meta = await sharp(file).metadata();
  // The render prints "ASSISTANT DIRECTOR // ASSISTANT PROFESSOR" at this strip (4096-px space).
  // Paint it with the card's own off-white so the DOM can print the data-driven post instead.
  const strip = { left: 1030, top: 3338, width: 2110, height: 128 };
  const { data: px } = await sharp(file).extract({ left: 1060, top: 3300, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  const patch = await sharp({ create: { width: strip.width, height: strip.height, channels: 4, background: { r: px[0], g: px[1], b: px[2], alpha: 1 } } }).png().toBuffer();
  const blanked = await sharp(file).composite([{ input: patch, left: strip.left, top: strip.top }]).png().toBuffer();
  const t = await sharp(blanked).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  const offL = -(t.info.trimOffsetLeft || 0), offT = -(t.info.trimOffsetTop || 0);
  manifest.hero.idcard = {
    w: t.info.width,
    h: t.info.height,
    // title strip position as % of the trimmed image, so CSS can overlay text
    title: {
      left: +(((strip.left - offL) / t.info.width) * 100).toFixed(3),
      top: +(((strip.top - offT) / t.info.height) * 100).toFixed(3),
      width: +((strip.width / t.info.width) * 100).toFixed(3),
      height: +((strip.height / t.info.height) * 100).toFixed(3),
    },
    // lanyard top-centre (the pivot) as % of width
    pivotX: +(((2048 - offL) / t.info.width) * 100).toFixed(3),
    source: `${meta.width}x${meta.height}`,
  };
  manifest.hero.idcard.widths = await emit(t.data, out('hero/id-card'), [420, 840], { alpha: true, quality: 80 });
}
log('HOD cut-out');
{
  const t = await sharp(elFile(/^802007924/)).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  manifest.hero.hod = { w: t.info.width, h: t.info.height };
  manifest.hero.hod.widths = await emit(t.data, out('hero/hod-cutout'), [640, 1024], { alpha: true });
}

/* ---------- 2. brand ---------- */
log('logo + favicons');
{
  const LOGO = path.join(SRC, 'Logo');
  const t = await trimAlpha(path.join(LOGO, find(LOGO, /bg Removed/i)[0]));
  manifest.brand.crest = await emit(t, out('brand/crest'), [96, 192, 360], { alpha: true, quality: 85 });
  await sharp(t).resize(32, 32).png().toFile(path.join(PUB, 'favicon-32.png'));
  await sharp(t).resize(180, 180, { fit: 'contain', background: '#ffffff' }).flatten({ background: '#ffffff' }).png().toFile(path.join(PUB, 'apple-touch-icon.png'));
  await sharp(t).resize(512, 512).png().toFile(path.join(PUB, 'icon-512.png'));
  fs.writeFileSync(
    path.join(PUB, 'favicon.svg'),
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 64 64"><image width="64" height="64" href="data:image/png;base64,${(await sharp(t).resize(64, 64).png().toBuffer()).toString('base64')}"/></svg>`,
  );
  const uni = find(LOGO, /universit/i);
  manifest.brand.universityCrest = uni.length ? await emit(await trimAlpha(path.join(LOGO, uni[0])), out('brand/university-crest'), [96, 192], { alpha: true }) : null;
}
log('grain tile');
{
  const N = 160, buf = Buffer.alloc(N * N * 4);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N * N; i++) {
    const v = Math.round(rnd() * 255);
    buf.set([v, v, v, 255], i * 4);
  }
  await sharp(buf, { raw: { width: N, height: N, channels: 4 } }).png().toFile(out('brand/grain.png'));
}

/* ---------- 3. members ---------- */
const memberDirs = fs
  .readdirSync(SRC, { withFileTypes: true })
  .filter((d) => d.isDirectory() && find(path.join(SRC, d.name), /Data\.pdf$/i).length)
  .map((d) => d.name);

for (const dir of memberDirs) {
  const slug = slugify(dir);
  const cfg = MEMBERS[slug] || {};
  const abs = path.join(SRC, dir);
  const files = find(abs, /./);
  const m = { folder: dir, dataPdf: path.join(abs, find(abs, /Data\.pdf$/i)[0]), photo: null, cv: null };

  // CV: any pdf that is not the Data.pdf
  const cv = files.find((f) => /\.pdf$/i.test(f) && !/Data\.pdf$/i.test(f));
  if (cv) {
    fs.copyFileSync(path.join(abs, cv), path.join(PUB, 'cv', `${slug}.pdf`));
    m.cv = `/cv/${slug}.pdf`;
  }

  // Photo
  const photos = files.filter((f) => /\.(jpe?g|jfif|png|webp)$/i.test(f));
  const pick = (cfg.photo && photos.find((f) => f.includes(cfg.photo))) || photos[0];
  if (pick) {
    let img = sharp(path.join(abs, pick), { failOn: 'none' }).rotate();
    let meta = await img.metadata();
    let buf = await img.toBuffer();
    if (cfg.trim) {
      const dx = Math.round(meta.width * cfg.trim), dy = Math.round(meta.height * cfg.trim * 0.8);
      buf = await sharp(buf).extract({ left: dx, top: dy, width: meta.width - 2 * dx, height: meta.height - 2 * dy }).toBuffer();
      meta = await sharp(buf).metadata();
    }
    const [fx, fy] = cfg.focal || [0.5, 0.35];
    // square crop centred on the face — side = 62% of the short edge (head & shoulders)
    const side = Math.round(Math.min(meta.width, meta.height) * (cfg.zoom || (meta.width > meta.height * 0.9 ? 0.8 : 0.72)));
    const left = Math.max(0, Math.min(meta.width - side, Math.round(fx * meta.width - side / 2)));
    const top = Math.max(0, Math.min(meta.height - side, Math.round(fy * meta.height - side * 0.42)));
    const square = await sharp(buf).extract({ left, top, width: side, height: side }).toBuffer();
    const base = path.join(IMG, 'faculty', slug);
    const cardW = await emit(square, `${base}-card`, [160, 320], { quality: 76 });
    const fullW = await emit(buf, `${base}-full`, [480, 900], { quality: 74 });
    m.photo = {
      card: `/img/faculty/${slug}-card`,
      full: `/img/faculty/${slug}-full`,
      cardWidths: cardW,
      fullWidths: fullW,
      source: { width: meta.width, height: meta.height, bytes: fs.statSync(path.join(abs, pick)).size },
      lowRes: meta.width < 600,
      aspect: +(meta.width / meta.height).toFixed(4),
      focal: [fx, fy],
    };
  }
  if (cfg.cutout) m.cutout = '/img/hero/hod-cutout';
  manifest.members[slug] = m;
  log(`member ${slug}: photo=${!!m.photo} cv=${!!m.cv}`);
}

/* ---------- 4. fonts ---------- */
log('fonts');
{
  const FONTS = path.join(PUB, 'fonts');
  const nm = (p) => path.join(ROOT, 'node_modules', p);
  const copy = (from, to) => fs.copyFileSync(from, path.join(FONTS, to));
  // Instrument Serif (OFL) — serif accent
  for (const sub of ['latin', 'latin-ext'])
    for (const st of ['normal', 'italic']) copy(nm(`@fontsource/instrument-serif/files/instrument-serif-${sub}-400-${st}.woff2`), `instrument-serif-${sub}-${st}.woff2`);
  // Anton (OFL) — stand-in for Thunder until its files are supplied
  for (const sub of ['latin', 'latin-ext']) copy(nm(`@fontsource/anton/files/anton-${sub}-400-normal.woff2`), `anton-${sub}.woff2`);
  // Space Grotesk — one variable woff2 covers 300–700 (the static Medium.ttf in the archive is 0 bytes)
  const sg = path.join(SRC, 'Fonts/Space_Grotesk/SpaceGrotesk-VariableFont_wght.ttf');
  execSync(`python3 -I -c "from fontTools.ttLib import TTFont; f=TTFont('${sg}'); f.flavor='woff2'; f.save('${path.join(FONTS, 'space-grotesk-var.woff2')}')"`);
  // Thunder — use the real files when present
  const webTT = path.join(SRC, 'Fonts/THUNDER/Fonts/Web-TT');
  const thunder = {};
  // Real font files only: macOS "._" placeholders (214 bytes) are skipped by the size check.
  // A .woff2 is copied; a .ttf/.otf (anywhere under Fonts/THUNDER) is converted to woff2.
  const thunderRoot = path.join(SRC, 'Fonts/THUNDER');
  const findFont = (name) => {
    const hits = [];
    const walk = (d) => fs.existsSync(d) && fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (!e.name.startsWith('._') && new RegExp(`^${name}\\.(woff2|ttf|otf)$`, 'i').test(e.name) && fs.statSync(p).size > 1024) hits.push(p);
    });
    walk(thunderRoot);
    return hits.sort((a, b) => (b.endsWith('.woff2') ? 1 : 0) - (a.endsWith('.woff2') ? 1 : 0))[0];
  };
  for (const [w, name] of [
    [600, 'Thunder-HC'], // display weight used for titles
    [700, 'Thunder-BoldLC'], // Events headings (EVENT, "Where ideas meet action")
    [900, 'Thunder-BlackHC'], // hero / giant words
  ]) {
    const f = findFont(name) || path.join(webTT, `${name}.woff2`);
    if (!fs.existsSync(f) || fs.statSync(f).size <= 1024) continue;
    const out = path.join(FONTS, `${name.toLowerCase()}.woff2`);
    if (f.endsWith('.woff2')) fs.copyFileSync(f, out);
    else execSync(`python3 -I -c "from fontTools.ttLib import TTFont; f=TTFont('${f}'); f.flavor='woff2'; f.save('${out}')"`);
    thunder[w] = `/fonts/${name.toLowerCase()}.woff2`;
  }
  const faces = [];
  const face = (family, url, weight = 400, style = 'normal', range = '') =>
    `@font-face{font-family:"${family}";src:url("${url}") format("woff2");font-weight:${weight};font-style:${style};font-display:swap;${range ? `unicode-range:${range};` : ''}}`;
  const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
  const LATIN_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';
  for (const [w, url] of Object.entries(thunder)) faces.push(face('Thunder', url, w));
  faces.push(face('Anton', '/fonts/anton-latin.woff2', 400, 'normal', LATIN), face('Anton', '/fonts/anton-latin-ext.woff2', 400, 'normal', LATIN_EXT));
  faces.push(face('Space Grotesk', '/fonts/space-grotesk-var.woff2', '300 700'));
  for (const st of ['normal', 'italic'])
    faces.push(face('Instrument Serif', `/fonts/instrument-serif-latin-${st}.woff2`, 400, st, LATIN), face('Instrument Serif', `/fonts/instrument-serif-latin-ext-${st}.woff2`, 400, st, LATIN_EXT));
  fs.mkdirSync(path.join(ROOT, 'src/styles/generated'), { recursive: true });
  fs.writeFileSync(
    path.join(ROOT, 'src/styles/generated/fonts.css'),
    `/* GENERATED by scripts/prepare-assets.mjs — do not edit. Thunder files ${Object.keys(thunder).length ? 'FOUND' : 'MISSING → Anton fallback'}. */\n${faces.join('\n')}\n`,
  );
  manifest.fonts = { thunder: Object.keys(thunder).length > 0, preload: Object.keys(thunder).length ? Object.values(thunder) : ['/fonts/anton-latin.woff2', '/fonts/space-grotesk-var.woff2'] };
}

fs.writeFileSync(path.join(DATA, 'media.json'), JSON.stringify(manifest, null, 2));
{
  // geometry of the generated images as CSS custom properties
  const h = manifest.hero, t = h.idcard.title;
  const scr = JSON.parse(fs.readFileSync(path.join(DATA, 'laptop-screen.json'), 'utf8'));
  const css = `/* GENERATED by scripts/prepare-assets.mjs — image geometry. */
:root {
  --woman-ar: ${h.woman.w} / ${h.woman.h};
  --desk-ar: ${h.desk.w} / ${h.desk.h};
  --laptop-ar: ${h.laptop.w} / ${h.laptop.h};
  --idcard-ar: ${h.idcard.w} / ${h.idcard.h};
  --hod-ar: ${h.hod.w} / ${h.hod.h};
  --id-title-left: ${t.left}%;
  --id-title-top: ${t.top}%;
  --id-title-width: ${t.width}%;
  --id-title-height: ${t.height}%;
  --id-pivot-x: ${h.idcard.pivotX}%;
  --screen-left: ${scr.left}%;
  --screen-top: ${scr.top}%;
  --screen-width: ${scr.width}%;
  --screen-height: ${scr.height}%;
}
`;
  fs.writeFileSync(path.join(ROOT, 'src/styles/generated/media.css'), css);
}
log('done →', path.relative(ROOT, path.join(DATA, 'media.json')));
