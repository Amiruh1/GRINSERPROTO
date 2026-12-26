// Grinser · empaqueta Grini en un solo programa: dist/Grini.exe
// Uso: node crear-exe.mjs
// El .exe lleva dentro el servidor, el panel de ajustes, el avatar, el fondo y la búsqueda del catálogo.
// Al abrirlo arranca Grini y abre el panel y la ventana del avatar en Edge (como iniciar-grini.bat).
// La llave de Claude NO va dentro: se guarda en esta computadora (%APPDATA%\Grini\.env), desde el panel.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const dist = join(here, 'dist');
const exe = join(dist, 'Grini.exe');
mkdirSync(dist, { recursive: true });
const paso = (t) => console.log(`· ${t}`);

// 1. Todo el código del servidor y sus librerías en un solo archivo.
paso('Juntando el código…');
await build({
  entryPoints: [join(here, 'server.mjs')],
  bundle: true, platform: 'node', format: 'cjs', target: 'node24',
  outfile: join(dist, 'grini.cjs'),
  logLevel: 'error',
});

// 2. Archivos que van dentro del .exe (se leen con leer() en server.mjs).
const assets = {};
for (const f of readdirSync(join(here, 'public'))) assets[`public/${f}`] = join(here, 'public', f);
for (const f of ['sheets-config.js', 'toner-compatible.js', 'busqueda-productos.js']) assets[`js/${f}`] = join(root, 'js', f);
for (const f of ['logo-grinser1-azul.webp', 'logo-grinser1-letras-azules.webp']) assets[`img/${f}`] = join(root, 'img', f);
for (const c of ['Negro', 'Cyan', 'Magenta', 'Amarillo']) { // los usa la demo (?demo=1)
  const f = `toner_recargas/ricoh/color/Envase_Ricoh_Color_${c}.webp`;
  assets[`img/${f}`] = join(root, 'img', f);
}
const config = join(dist, 'sea-config.json');
writeFileSync(config, JSON.stringify({
  main: join(dist, 'grini.cjs'),
  output: join(dist, 'grini.blob'),
  disableExperimentalSEAWarning: true,
  useCodeCache: false,
  assets,
}, null, 2));

// 3. El paquete que se inyecta en el programa de Node.
paso('Preparando el paquete…');
execFileSync(process.execPath, ['--experimental-sea-config', config], { stdio: 'inherit' });

// 4. Copia de node.exe con el ícono de Grinser, y el paquete adentro.
paso('Armando Grini.exe…');
if (existsSync(exe)) rmSync(exe);
copyFileSync(process.execPath, exe);
const ico = join(dist, 'grini.ico');
writeFileSync(ico, await icono(join(root, 'img', 'favicon.png')));
const { rcedit } = await import('rcedit');
await rcedit(exe, {
  icon: ico,
  'version-string': { ProductName: 'Grini en vivo', FileDescription: 'Grini en vivo · Grinser', CompanyName: 'GRUPO INNOVA SERVICE S.A.C.' },
});
execFileSync(process.execPath, [join(here, 'node_modules', 'postject', 'dist', 'cli.js'), exe, 'NODE_SEA_BLOB', join(dist, 'grini.blob'),
  '--sentinel-fuse', 'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2'], { stdio: 'inherit' });

// 5. La llave no va dentro ni al lado del .exe: Grini.exe la lee de %APPDATA%\Grini\.env (se guarda desde el panel).
//    En esta computadora, si aún no está ahí, se copia la de live-tiktok/.env para no tener que pegarla.
const llaveUsuario = join(process.env.APPDATA, 'Grini', '.env');
if (existsSync(join(here, '.env')) && !existsSync(llaveUsuario)) {
  mkdirSync(dirname(llaveUsuario), { recursive: true });
  copyFileSync(join(here, '.env'), llaveUsuario);
  paso('Tu llave de Claude quedó guardada en esta computadora (%APPDATA%\\Grini).');
}
rmSync(join(dist, '.env'), { force: true });
for (const f of ['grini.cjs', 'grini.blob', 'sea-config.json', 'grini.ico']) rmSync(join(dist, f), { force: true });
console.log(`\nListo: ${exe}`);

// Ícono .ico con imágenes PNG de 256, 48, 32 y 16 px.
async function icono(png) {
  const tamanos = [256, 48, 32, 16];
  const imagenes = await Promise.all(tamanos.map((t) => sharp(png).resize(t, t, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()));
  const cab = Buffer.alloc(6 + 16 * tamanos.length);
  cab.writeUInt16LE(0, 0); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(tamanos.length, 4);
  let pos = cab.length;
  tamanos.forEach((t, i) => {
    const e = 6 + 16 * i;
    cab.writeUInt8(t >= 256 ? 0 : t, e); cab.writeUInt8(t >= 256 ? 0 : t, e + 1);
    cab.writeUInt16LE(1, e + 4); cab.writeUInt16LE(32, e + 6);
    cab.writeUInt32LE(imagenes[i].length, e + 8); cab.writeUInt32LE(pos, e + 12);
    pos += imagenes[i].length;
  });
  return Buffer.concat([cab, ...imagenes]);
}
