// Grinser · genera los íconos de la app (PWA y Google Play) a partir del logo.
// Toma el símbolo de la fotocopiadora del logo transparente, pinta de blanco lo negro y lo centra sobre el azul de la marca.
// Uso: node scripts/iconos-app.mjs
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'img', 'app');
mkdirSync(out, { recursive: true });
const AZUL = { r: 0x21, g: 0x5f, b: 0x9a, alpha: 1 };

// Símbolo (fotocopiadora + franjas de colores), sin las letras.
const { data, info } = await sharp(join(root, 'img', 'logo-grinser1-letras-azules.webp'))
  .extract({ left: 10, top: 35, width: 265, height: 275 })
  .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  const px = (i / 4) % info.width, py = Math.floor(i / 4 / info.width);
  const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
  // Ahí empieza la «G» de GRINSER: se borra todo lo que no sea franja verde o amarilla.
  if (px >= 162 && py >= 95 && !(g > b + 60)) { data[i + 3] = 0; continue; }
  if (Math.max(r, g, b) - Math.min(r, g, b) < 40) { // gris: negro → blanco opaco, blanco (contorno) → transparente
    data[i + 3] = Math.round(data[i + 3] * (255 - (r + g + b) / 3) / 255);
    data[i] = data[i + 1] = data[i + 2] = 255;
  }
}
const simbolo = await sharp(data, { raw: info }).trim().png().toBuffer();

async function icono(tam, proporcion, archivo) {
  const lado = Math.round(tam * proporcion);
  const marca = await sharp(simbolo).resize(lado, lado, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  await sharp({ create: { width: tam, height: tam, channels: 4, background: AZUL } })
    .composite([{ input: marca, gravity: 'center' }]).png().toFile(join(out, archivo));
}
await icono(192, 0.72, 'icon-192.png');
await icono(512, 0.72, 'icon-512.png');
await icono(512, 0.56, 'maskable-512.png'); // zona segura de Android: el círculo central del 80 %
await icono(180, 0.72, 'apple-touch-icon.png');

// Gráfico destacado de Google Play (1024×500): logo completo sobre blanco.
const logo = await sharp(join(root, 'img', 'logo-grinser1-letras-azules.webp')).resize(900, 300, { fit: 'contain', background: '#ffffff' }).toBuffer();
await sharp({ create: { width: 1024, height: 500, channels: 3, background: '#ffffff' } })
  .composite([{ input: logo, gravity: 'center' }]).png().toFile(join(root, 'android', 'ficha-play', 'grafico-destacado-1024x500.png'));
await sharp(join(out, 'icon-512.png')).toFile(join(root, 'android', 'ficha-play', 'icono-512.png'));
console.log('Íconos listos en img/app/ y android/ficha-play/');
