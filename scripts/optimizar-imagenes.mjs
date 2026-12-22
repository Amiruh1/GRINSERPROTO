// Grinser · convierte las imágenes de img/ a WebP en un tamaño adecuado para la web.
// Uso: npm run imagenes            (convierte y borra el PNG/JPG original)
//      node scripts/optimizar-imagenes.mjs <carpeta> --conservar   (convierte sin borrar; lo usa build.mjs en dist/)
// Las rutas antiguas .png/.jpg que sigan guardadas en Google Sheets funcionan igual: GR.assetPath (js/data.js)
// las cambia a .webp al mostrarlas.
import sharp from 'sharp';
import { readdirSync, statSync, unlinkSync, existsSync, writeFileSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

sharp.cache(false); // en Windows la caché deja el archivo bloqueado y no se puede sobrescribir
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const keepOriginals = args.includes('--conservar');
const base = args.find((arg) => !arg.startsWith('--')) || root;
const dir = join(base, 'img');

// Se quedan como están: el ícono de la pestaña y la imagen para compartir en redes (WhatsApp y Facebook piden JPG/PNG).
const SKIP = new Set(['favicon.png', 'og-grinser.jpg']);
// Fichas técnicas del fabricante (img/fichas/): se imprimen a hoja completa en la cotización y su letra es
// muy pequeña. Achicarlas a 1200 px las dejaba borrosas, así que se publican tal cual.
const SKIP_FOLDER = /[\\/]img[\\/]fichas[\\/]/;
// Lado más largo permitido, en píxeles.
const maxSide = (file) => (/toner_recargas/.test(file) ? 1000 : 1200);

const walk = (folder) => readdirSync(folder, { withFileTypes: true })
  .flatMap((entry) => (entry.isDirectory() ? walk(join(folder, entry.name)) : [join(folder, entry.name)]));

let before = 0;
let after = 0;
for (const file of walk(dir)) {
  const name = file.split(/[\\/]/).pop();
  if (SKIP.has(name) || SKIP_FOLDER.test(file)) continue;
  const isWebp = /\.webp$/i.test(name);
  if (!isWebp && !/\.(png|jpe?g)$/i.test(name)) continue;
  const target = file.replace(/\.(png|jpe?g|webp)$/i, '.webp');
  if (!isWebp && existsSync(target) && keepOriginals) continue; // ya convertida
  const size = statSync(file).size;
  const meta = await sharp(file).metadata();
  const limit = maxSide(file);
  // Un WebP que ya es liviano y del tamaño correcto no se vuelve a comprimir.
  if (isWebp && size < 200 * 1024 && Math.max(meta.width, meta.height) <= limit) continue;
  const buffer = await sharp(file)
    .rotate()
    .resize({ width: limit, height: limit, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80, alphaQuality: 90, effort: 6 })
    .toBuffer();
  if (isWebp && buffer.length >= size) continue;
  writeFileSync(target, buffer);
  if (!isWebp && !keepOriginals) unlinkSync(file);
  before += size;
  after += buffer.length;
  console.log(`${relative(base, target)}  ${Math.round(size / 1024)} KB → ${Math.round(buffer.length / 1024)} KB`);
}
if (before) console.log(`Total: ${(before / 1048576).toFixed(1)} MB → ${(after / 1048576).toFixed(1)} MB`);
else console.log('No había imágenes nuevas para convertir.');
