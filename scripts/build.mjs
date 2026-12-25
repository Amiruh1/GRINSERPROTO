// Grinser · prepara la carpeta dist/ que se publica en Cloudflare Pages.
// Copia solo los archivos públicos del sitio (deja fuera google-apps-script/, README, .git, etc.).
// Uso: node scripts/build.mjs
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist');
const PUBLIC = ['index.html', 'app.html', 'offline.html', 'manifest.webmanifest', 'sw.js', '.well-known', 'css', 'js', 'img', 'paginas_html', '_redirects', '_headers', 'robots.txt', 'sitemap.xml'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const item of PUBLIC) {
  const src = join(root, item);
  if (existsSync(src)) cpSync(src, join(out, item), { recursive: true });
}
// Si alguien agregó un PNG/JPG a img/ sin convertirlo, aquí se crea su versión WebP (las páginas piden .webp).
try {
  execFileSync(process.execPath, [join(root, 'scripts', 'optimizar-imagenes.mjs'), out, '--conservar'], { stdio: 'inherit' });
} catch (error) {
  console.warn('Aviso: no se pudieron convertir las imágenes nuevas a WebP (¿falta npm install?).');
}
console.log(`Sitio listo en dist/ (${PUBLIC.filter((i) => existsSync(join(root, i))).join(', ')})`);
