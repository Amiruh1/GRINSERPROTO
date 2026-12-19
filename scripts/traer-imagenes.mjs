// Grinser · trae a img/ las fotos del catálogo que están enlazadas desde otras webs y las convierte a WebP.
// Uso: npm run traer-imagenes
// 1. Lee el catálogo público de Google Sheets (no modifica la hoja).
// 2. Descarga cada foto externa a img/<categoría>/<marca>/… en WebP.
// 3. Escribe js/migrar-imagenes-datos.js. Después de publicar el sitio, en el panel aparece el botón
//    «Pasar N imágenes a img/», que cambia los enlaces en la hoja.
import sharp from 'sharp';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dataFile = join(root, 'js', 'migrar-imagenes-datos.js');
const MAX_SIDE = 1200;
const SMALL = 300; // por debajo de este lado (px) se avisa que la foto se verá borrosa
const COLORS = /[\s-]+(negro|cyan|cian|magenta|amarillo)$/i;

const slug = (text) => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-$/, '');
const external = (url) => /^https?:\/\//i.test(url || '') && !/^https?:\/\/(www\.)?grinsersac\.com\//i.test(url);

async function readCatalog() {
  const url = readFileSync(join(root, 'js', 'sheets-config.js'), 'utf8').match(/https:\/\/script\.google\.com[^'"]+/)?.[0];
  if (!url) throw new Error('Falta la URL de Google Sheets en js/sheets-config.js.');
  const text = await (await fetch(`${url}?action=catalog&callback=cb`, { signal: AbortSignal.timeout(60000) })).text();
  const catalog = JSON.parse(text.slice(text.indexOf('(') + 1, text.lastIndexOf(')')));
  if (!catalog.ok || !Array.isArray(catalog.products)) throw new Error('Google Sheets no devolvió el catálogo.');
  return catalog.products;
}

/** Carpeta y nombre de la foto, con el mismo orden que ya usa img/. */
function target(product) {
  const brand = slug(product.marca || 'otros');
  if (product.categoria === 'toner') {
    const name = slug(product.nombre.replace(/^toner\s+/i, ''));
    return [`img/toner/${brand}/${slug(product.nombre.replace(/^toner\s+/i, '').replace(COLORS, ''))}`, name];
  }
  if (product.categoria === 'repuestos' && brand === 'ricoh') {
    const type = (product.especificaciones || []).find((spec) => spec.nombre === 'Tipo de copiadora')?.valor || '';
    const color = /^color$/i.test(type) || (!type && /\b(MP ?C|IM ?C)\s?\d/i.test(product.nombre));
    return [`img/repuestos/ricoh/${color ? 'color' : 'bn'}`, slug(product.nombre)];
  }
  return [`img/${slug(product.categoria)}/${brand}`, slug(product.nombre)];
}

/** AliExpress y Alibaba enlazan miniaturas («….jpg_220x220q75.jpg_.avif»): primero se intenta la foto completa. */
const candidates = (url) => [...new Set([url.replace(/(\.(?:jpe?g|png|webp))_[^/]*$/i, '$1'), url])];

async function download(url) {
  let reason = '';
  for (const source of candidates(url)) {
    try {
      const response = await fetch(source, {
        headers: { 'user-agent': 'Mozilla/5.0', accept: 'image/avif,image/webp,image/*,*/*;q=0.8' },
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) { reason = `la web respondió ${response.status}`; continue; }
      const buffer = Buffer.from(await response.arrayBuffer());
      const { width, height } = await sharp(buffer).metadata();
      const webp = await sharp(buffer).rotate()
        .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82, alphaQuality: 90, effort: 5 }).toBuffer();
      return { webp, width, height };
    } catch (error) { reason = error.message; }
  }
  throw new Error(reason);
}

const previous = existsSync(dataFile) ? JSON.parse(readFileSync(dataFile, 'utf8').match(/= (\{[\s\S]*\});/)[1]) : { principales: {}, galeria: {} };
const products = await readCatalog();
const jobs = [];
const seen = new Set();
for (const product of products) {
  const [folder, name] = target(product);
  if (external(product.imagen)) jobs.push({ product, url: product.imagen, folder, name, main: true });
  (product.imagenes || []).forEach((url, index) => {
    if (external(url) && !seen.has(url)) { seen.add(url); jobs.push({ product, url, folder, name: `${name}-${index + 2}` }); }
  });
}

const taken = new Set();
for (const job of jobs) {
  const before = job.main ? previous.principales[job.product.id] : null;
  const known = job.main ? (before?.[1] === job.url ? before[0] : '') : previous.galeria[job.url];
  if (known && existsSync(join(root, known))) { job.path = known; job.done = true; taken.add(known); continue; }
  let path = `${job.folder}/${job.name}.webp`;
  for (let n = 2; taken.has(path) || existsSync(join(root, path)); n += 1) path = `${job.folder}/${job.name}-v${n}.webp`;
  taken.add(path);
  job.path = path;
}

const failed = [];
let next = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (next < jobs.length) {
    const job = jobs[next];
    next += 1;
    if (job.done) continue;
    try {
      const image = await download(job.url);
      mkdirSync(join(root, job.folder), { recursive: true });
      writeFileSync(join(root, job.path), image.webp);
      const small = Math.max(image.width, image.height) < SMALL;
      console.log(`${small ? 'PEQUEÑA' : 'OK     '} ${image.width}x${image.height} → ${Math.round(image.webp.length / 1024)} KB  ${job.path}`);
    } catch (error) { job.failed = true; failed.push(`${job.product.nombre}: ${error.message}\n          ${job.url}`); }
  }
}));

const data = { principales: {}, galeria: {} };
jobs.filter((job) => !job.failed).forEach((job) => {
  if (job.main) data.principales[job.product.id] = [job.path, job.url];
  else data.galeria[job.url] = job.path;
});
writeFileSync(dataFile, `// Generado por «npm run traer-imagenes». No lo edites a mano.\nwindow.GRINSER_IMAGENES_MIGRAR = ${JSON.stringify(data, null, 2)};\n`);
console.log(`\n${jobs.length} fotos externas · ${jobs.length - failed.length} listas en img/ · ${failed.length} con error`);
if (failed.length) console.log(`No se pudieron traer:\n - ${failed.join('\n - ')}`);
