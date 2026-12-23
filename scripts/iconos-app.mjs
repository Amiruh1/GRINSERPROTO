// Grinser · genera los íconos de la app (PWA y Google Play) a partir del símbolo en vector img/app/simbolo.svg
// (fotocopiadora blanca y franjas de colores) centrado sobre el azul de la marca. Al ser vector, se ve nítido
// en cualquier tamaño: pantalla de carga de 1200 px, ícono del lanzador de Android y los de la web.
// Uso: node scripts/iconos-app.mjs
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'img', 'app');
const res = join(root, 'android', 'app', 'src', 'main', 'res');
mkdirSync(out, { recursive: true });

const AZUL = { r: 0x21, g: 0x5f, b: 0x9a, alpha: 1 };
const TRANSPARENTE = { r: 0, g: 0, b: 0, alpha: 0 };
// Símbolo grande y sin márgenes; cada ícono lo reduce desde aquí (reducir no pierde nitidez).
const simbolo = await sharp(join(out, 'simbolo.svg'), { density: 90 }).resize(2400, 2400, { fit: 'inside' }).trim().png().toBuffer();

/** Cuadrado azul de `tam` px con el símbolo ocupando `proporcion` del lado. */
async function icono(tam, proporcion, archivo) {
  const lado = Math.round(tam * proporcion);
  const marca = await sharp(simbolo).resize(lado, lado, { fit: 'contain', background: TRANSPARENTE, kernel: 'lanczos3' }).toBuffer();
  mkdirSync(dirname(archivo), { recursive: true });
  await sharp({ create: { width: tam, height: tam, channels: 4, background: AZUL } })
    .composite([{ input: marca, gravity: 'center' }]).png().toFile(archivo);
}

// Web (PWA).
await icono(192, 0.72, join(out, 'icon-192.png'));
await icono(512, 0.72, join(out, 'icon-512.png'));
await icono(512, 0.56, join(out, 'maskable-512.png')); // zona segura de Android: el círculo central del 80 %
await icono(180, 0.72, join(out, 'apple-touch-icon.png'));

// Android: densidades mdpi → xxxhdpi.
const DENSIDADES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, x] of Object.entries(DENSIDADES)) {
  // Pantalla de carga (300 dp).
  await icono(Math.round(300 * x), 0.72, join(res, `drawable-${d}`, 'splash.png'));
  // Ícono clásico (Android 7 o anterior), 48 dp.
  await icono(Math.round(48 * x), 0.72, join(res, `mipmap-${d}`, 'ic_launcher.png'));
  // Ícono adaptable (Android 8+): capa de 108 dp; el lanzador muestra el centro (72 dp) con la forma que elija.
  await icono(Math.round(108 * x), 0.5, join(res, `mipmap-${d}`, 'ic_maskable.png'));
}

// Google Play: ícono de la ficha y gráfico destacado (1024×500, logo completo sobre blanco).
await icono(512, 0.72, join(root, 'android', 'store_icon.png'));
await icono(512, 0.72, join(root, 'android', 'ficha-play', 'icono-512.png'));
const logo = await sharp(join(root, 'img', 'logo-grinser1-letras-azules.webp')).resize(900, 300, { fit: 'contain', background: '#ffffff' }).toBuffer();
await sharp({ create: { width: 1024, height: 500, channels: 3, background: '#ffffff' } })
  .composite([{ input: logo, gravity: 'center' }]).png().toFile(join(root, 'android', 'ficha-play', 'grafico-destacado-1024x500.png'));
console.log('Íconos listos en img/app/, android/app/src/main/res/ y android/ficha-play/');
