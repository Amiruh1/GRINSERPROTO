// Grinser · dibuja el fondo del avatar: la tienda (cartel con dirección, estructura azul,
// recargas de tóner por marca, un plotter y dos copiadoras dibujadas sin marca).
// Uso: node crear-fondo.mjs   →   public/fondo-tienda.webp (1080 x 1920, vertical)
import sharp from 'sharp';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const img = (ruta) => join(here, '..', 'img', ruta);
const W = 1080, H = 1920;
const DENSIDAD = 96 / 72;   // el PNG sale a 1440 x 2560 (el CSS lo escala)
const ALTO_BOTELLA = 160;   // en unidades del dibujo

// El dibujante de SVG no lee WebP: todo se pasa a PNG.
const aPng = (buf) => 'data:image/png;base64,' + buf.toString('base64');

// Quita el fondo blanco de una foto de producto: borra solo el blanco que toca los bordes
// (así no se agujerea una copiadora blanca) y recorta lo que sobra.
async function recortar(ruta, altoPx) {
  const { data, info } = await sharp(img(ruta)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const blanco = (i) => data[i + 3] < 20 || (Math.min(data[i], data[i + 1], data[i + 2]) > 232 && Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) < 18);
  const visto = new Uint8Array(w * h);
  const pila = [];
  for (let x = 0; x < w; x++) pila.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) pila.push(y * w, y * w + w - 1);
  while (pila.length) {
    const p = pila.pop();
    if (visto[p]) continue;
    visto[p] = 1;
    if (!blanco(p * 4)) continue;
    data[p * 4 + 3] = 0;
    const x = p % w, y = (p / w) | 0;
    if (x > 0) pila.push(p - 1);
    if (x < w - 1) pila.push(p + 1);
    if (y > 0) pila.push(p - w);
    if (y < h - 1) pila.push(p + w);
  }
  let salida = sharp(await sharp(data, { raw: info }).trim({ threshold: 1 }).png().toBuffer());
  // Se reduce aquí (Lanczos + enfoque) al tamaño exacto en que se verá: el dibujante del SVG reduce peor.
  if (altoPx) salida = salida.resize({ height: altoPx, kernel: 'lanczos3' }).sharpen({ sigma: 0.6 });
  const { data: png, info: fin } = await salida.png().toBuffer({ resolveWithObject: true });
  return { src: aPng(png), w: fin.width, h: fin.height };
}

const logo = aPng(await sharp(img('logo-grinser1-letras-azules.webp')).png().toBuffer());
const marcaLogo = async (n, soloArriba) => { let p = sharp(img(`marcas/${n}.webp`)).trim({ threshold: 10 }); if (soloArriba) { const t = await p.toBuffer({ resolveWithObject: true }); p = sharp(t.data).extract({ left: 0, top: 0, width: t.info.width, height: Math.round(t.info.height * soloArriba) }).trim({ threshold: 10 }); } const b = await p.png().toBuffer({ resolveWithObject: true }); return { src: aPng(b.data), w: b.info.width, h: b.info.height }; };

const RECARGAS = {
  ricoh: { logo: await marcaLogo('ricoh'), botellas: ['Cyan', 'Magenta', 'Amarillo', 'Negro'].map((c) => `toner_recargas/ricoh/color/Envase_Ricoh_Color_${c}.webp`).concat('toner_recargas/ricoh/mono/Envase_Ricoh.webp') },
  canon: { logo: await marcaLogo('canon'), botellas: ['Cyan', 'Magenta', 'Amarillo', 'Negro'].map((c) => `toner_recargas/canon/color/Envase_Canon_Color_${c}.webp`).concat('toner_recargas/canon/mono/Envase_Canon.webp') },
  konica: { logo: await marcaLogo('konica-minolta', 0.68), texto: 'KONICA MINOLTA', botellas: ['Cyan', 'Magenta', 'Amarillo', 'Negro'].map((c) => `toner_recargas/konika/color/Envase_Konica_Color_${c}.webp`).concat('toner_recargas/konika/mono/Envase_Konica.webp') },
};
for (const m of Object.values(RECARGAS)) m.botellas = await Promise.all(m.botellas.map((ruta) => recortar(ruta, Math.round(ALTO_BOTELLA * DENSIDAD))));

// ── Equipos del catálogo, dibujados (semirrealista) ──
const TRAZO = 'stroke="#4a5562" stroke-width="2" stroke-linejoin="round"';
const sombraPiso = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.09}" fill="#000" opacity=".32" filter="url(#difuso)"/>`;
const cajon = (x, y, w, h, tono = 'url(#eqCuerpo)') => `
  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${tono}" ${TRAZO}/>
  <rect x="${x + w * 0.34}" y="${y + h * 0.28}" width="${w * 0.32}" height="${h * 0.32}" rx="${h * 0.16}" fill="#aeb7c1" ${TRAZO}/>
  <rect x="${x + w * 0.36}" y="${y + h * 0.32}" width="${w * 0.28}" height="${h * 0.12}" rx="${h * 0.06}" fill="#7f8a96"/>`;
const tableta = (x, y, w, h, giro = -6) => `
  <g transform="rotate(${giro} ${x + w / 2} ${y + h / 2})">
    <rect x="${x + w * 0.45}" y="${y + h * 0.8}" width="${w * 0.1}" height="${h * 0.5}" fill="#8e98a3"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h * 0.1}" fill="#262b31" ${TRAZO}/>
    <rect x="${x + w * 0.06}" y="${y + h * 0.1}" width="${w * 0.88}" height="${h * 0.8}" rx="${h * 0.04}" fill="url(#pantalla)"/>
    ${[0, 1, 2, 3].map((k) => `<rect x="${x + w * (0.12 + k * 0.2)}" y="${y + h * 0.25}" width="${w * 0.14}" height="${h * 0.2}" rx="2" fill="${['#ffd400', '#5fd068', '#e5007d', '#fff'][k]}" opacity=".9"/>
    <rect x="${x + w * (0.12 + k * 0.2)}" y="${y + h * 0.55}" width="${w * 0.14}" height="${h * 0.2}" rx="2" fill="#fff" opacity=".75"/>`).join('')}
  </g>`;

// Multifuncional de piso (sin marca). Medida base: 300 x 480.
function multifuncional(cx, base, alto, { cajones = 3, adf = 'url(#eqOscuro)', bajo = 'url(#eqCuerpo)', lado = 'url(#eqLado)', panelIzq = false }) {
  const s = alto / 480;
  const yC = 468 - cajones * 46; // donde empiezan los cajones
  return `<g transform="translate(${cx - 160 * s} ${base - 480 * s}) scale(${s})">
    ${sombraPiso(165, 474, 200)}
    <!-- lado en perspectiva -->
    <path d="M300 52 L332 40 L332 462 L300 474 Z" fill="${lado}" ${TRAZO}/>
    <!-- alimentador de originales -->
    <path d="M14 52 L34 10 Q38 3 48 3 L268 3 Q279 3 283 12 L298 52 Z" fill="${adf}" ${TRAZO}/>
    <path d="M62 26 L246 26 L258 44 L50 44 Z" fill="#f4f6f8" ${TRAZO}/>
    <path d="M72 20 L236 20" stroke="#fff" stroke-width="4" opacity=".6"/>
    <!-- escáner -->
    <rect x="4" y="52" width="296" height="58" rx="5" fill="url(#eqCuerpo)" ${TRAZO}/>
    ${tableta(panelIzq ? 20 : 168, 62, 118, 70, panelIzq ? 5 : -6)}
    <!-- bandeja interna de salida -->
    <rect x="4" y="110" width="226" height="88" fill="#2a2f35" ${TRAZO}/>
    <rect x="4" y="110" width="226" height="14" fill="#000" opacity=".35"/>
    <path d="M24 176 L200 176 L212 196 L12 196 Z" fill="#fbfbfb"/>
    <rect x="230" y="110" width="70" height="88" fill="url(#eqCuerpo)" ${TRAZO}/>
    <circle cx="265" cy="130" r="7" fill="#d5dbe1" ${TRAZO}/>
    <!-- cuerpo -->
    <rect x="4" y="198" width="296" height="${yC - 198}" fill="${bajo}" ${TRAZO}/>
    <rect x="16" y="${yC - 26}" width="46" height="12" rx="4" fill="#8e99a5"/>
    ${Array.from({ length: cajones }, (_, k) => cajon(4, yC + k * 46, 296, 46, bajo)).join('')}
    <!-- brillo y ruedas -->
    <rect x="12" y="58" width="10" height="400" fill="#fff" opacity=".45"/>
    <rect x="10" y="468" width="290" height="8" rx="3" fill="#3a4048"/>
    <circle cx="34" cy="478" r="7" fill="#22262b"/><circle cx="270" cy="478" r="7" fill="#22262b"/>
  </g>`;
}

// Plotter HP DesignJet T650 en su base con cesta. Medida base: 520 x 420.
function plotterT650(cx, base, alto) {
  const s = alto / 420;
  return `<g transform="translate(${cx - 260 * s} ${base - 420 * s}) scale(${s})">
    ${sombraPiso(260, 414, 270)}
    <!-- patas en H con ruedas -->
    <rect x="70" y="150" width="18" height="250" fill="#2b2f35" ${TRAZO}/>
    <rect x="432" y="150" width="18" height="250" fill="#2b2f35" ${TRAZO}/>
    <rect x="30" y="396" width="100" height="14" rx="6" fill="#1d2025"/>
    <rect x="390" y="396" width="100" height="14" rx="6" fill="#1d2025"/>
    <rect x="88" y="300" width="344" height="12" fill="#3a3f46"/>
    <!-- cesta -->
    <path d="M88 170 Q 260 360, 432 170" stroke="#5d6672" stroke-width="5" fill="none"/>
    <!-- cuerpo -->
    <rect x="20" y="60" width="480" height="100" rx="30" fill="url(#plotter)" ${TRAZO}/>
    <rect x="34" y="70" width="452" height="22" rx="11" fill="#fff" opacity=".14"/>
    <!-- tapa del rollo -->
    <path d="M40 66 Q40 22 90 22 L430 22 Q480 22 480 66 Z" fill="url(#plotterTapa)" ${TRAZO}/>
    
    <!-- panel -->
    <rect x="380" y="96" width="90" height="46" rx="5" fill="#12161b"/>
    <rect x="388" y="102" width="74" height="34" rx="3" fill="url(#pantalla)"/>
    <!-- lámina impresa saliendo -->
    <path d="M80 152 L340 152 L332 300 L88 300 Z" fill="#fafafa" ${TRAZO}/>
    <rect x="104" y="166" width="210" height="80" fill="url(#lamina)"/>
    <rect x="104" y="256" width="140" height="10" fill="#9aa5b1"/>
    <rect x="104" y="274" width="180" height="8" fill="#c1c8d0"/>
  </g>`;
}

const C3000 = { cajones: 3 };
const C5560 = { cajones: 4, adf: 'url(#eqClaro)', bajo: 'url(#eqGris)', lado: 'url(#eqLadoOscuro)', panelIzq: false };

// ── Estantes: una columna por marca, con su letrero y sus recargas ──
const ESTANTES = [860, 1065];
function columnaMarca(m, x0, x1) {
  const ancho = x1 - x0;
  const lw = Math.min(ancho - 70, (m.logo.w / m.logo.h) * 44);
  const lh = (m.logo.h / m.logo.w) * lw;
  let s = `
  <rect x="${x0 + 18}" y="604" width="${ancho - 36}" height="62" rx="10" fill="#fff" stroke="#c9d3de" stroke-width="2"/>`;
  if (m.texto) {
    const sh = 40, sw = (m.logo.w / m.logo.h) * sh;
    s += `<image x="${x0 + 34}" y="${635 - sh / 2}" width="${sw}" height="${sh}" href="${m.logo.src}"/>
  <text x="${x0 + 34 + sw + 10}" y="645" font-family="Arial, Helvetica, sans-serif" font-size="${Math.min(25, (ancho - 36 - sw - 44) / (m.texto.length * 0.7))}" font-weight="700" fill="#1d2a6b">${m.texto}</text>`;
  } else s += `<image x="${x0 + ancho / 2 - lw / 2}" y="${635 - lh / 2}" width="${lw}" height="${lh}" href="${m.logo.src}"/>`;
  const alto = ALTO_BOTELLA;
  ESTANTES.forEach((ys, fila) => {
    // arriba los 4 colores; abajo el negro monocromo y otra vez colores
    const orden = fila === 0 ? [0, 1, 2, 3] : [4, 2, 1, 0];
    const fotos = orden.map((i) => m.botellas[i]);
    const anchos = fotos.map((f) => (f.w / f.h) * alto);
    const total = anchos.reduce((a, b) => a + b, 0);
    const hueco = (ancho - 24 - total) / (fotos.length + 1);
    let x = x0 + 12 + hueco;
    fotos.forEach((f, i) => {
      s += `<image x="${x}" y="${ys - alto}" width="${anchos[i]}" height="${alto}" href="${f.src}" preserveAspectRatio="none"/>`;
      x += anchos[i] + hueco;
    });
  });
  return s;
}
function repisas(x0, x1) {
  return ESTANTES.map((y) => `
    <rect x="${x0}" y="${y}" width="${x1 - x0}" height="14" fill="#c3ccd6"/>
    <rect x="${x0}" y="${y + 14}" width="${x1 - x0}" height="8" fill="#8f9aa7"/>
    <path d="M${x0} ${y + 22} h${x1 - x0}" stroke="#2f7d3b" stroke-width="10" stroke-dasharray="14 6" opacity=".85"/>`).join('');
}

function piso() {
  let lineas = '';
  const yH = 1330;
  const fuga = W / 2;
  for (let i = -12; i <= 12; i++) lineas += `<line x1="${fuga + i * 46}" y1="${yH}" x2="${fuga + i * 150}" y2="${H}" stroke="#b9c3cf" stroke-width="2.5"/>`;
  let y = yH, paso = 26;
  while (y < H) { lineas += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#b9c3cf" stroke-width="2.5"/>`; y += paso; paso *= 1.32; }
  return `<rect x="0" y="${yH}" width="${W}" height="${H - yH}" fill="url(#piso)"/>${lineas}
    <rect x="0" y="${yH}" width="${W}" height="${H - yH}" fill="url(#reflejo)"/>`;
}

const X0 = 96, X1 = W - 96, tercio = (X1 - X0) / 3;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
  <linearGradient id="pared" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7e3ef"/><stop offset="1" stop-color="#b8c8da"/></linearGradient>
  <linearGradient id="techo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#18283c"/><stop offset="1" stop-color="#2a4058"/></linearGradient>
  <pattern id="calamina" width="36" height="10" patternUnits="userSpaceOnUse"><rect width="36" height="10" fill="#2b78c2"/><rect width="10" height="10" fill="#4b97dd"/><rect x="10" width="4" height="10" fill="#1b5c9c"/></pattern>
  <linearGradient id="viga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d8fdb"/><stop offset=".5" stop-color="#1f6fb5"/><stop offset="1" stop-color="#16548c"/></linearGradient>
  <linearGradient id="columna" x1="0" x2="1"><stop offset="0" stop-color="#16548c"/><stop offset=".4" stop-color="#3d8fdb"/><stop offset="1" stop-color="#16548c"/></linearGradient>
  <linearGradient id="cartel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf9f3"/><stop offset="1" stop-color="#e7e2d5"/></linearGradient>
  <linearGradient id="piso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dde4ec"/><stop offset="1" stop-color="#f3f6f9"/></linearGradient>
  <linearGradient id="reflejo" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <linearGradient id="eqCuerpo" x1="0" x2="1"><stop offset="0" stop-color="#fdfdfe"/><stop offset=".7" stop-color="#eceff2"/><stop offset="1" stop-color="#d3d9df"/></linearGradient>
  <linearGradient id="eqGris" x1="0" x2="1"><stop offset="0" stop-color="#eef0f2"/><stop offset=".7" stop-color="#d9dde1"/><stop offset="1" stop-color="#bfc5cc"/></linearGradient>
  <linearGradient id="eqLado" x1="0" x2="1"><stop offset="0" stop-color="#bcc5ce"/><stop offset="1" stop-color="#98a3af"/></linearGradient>
  <linearGradient id="eqLadoOscuro" x1="0" x2="1"><stop offset="0" stop-color="#4a5059"/><stop offset="1" stop-color="#2a2e34"/></linearGradient>
  <linearGradient id="eqOscuro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a616b"/><stop offset="1" stop-color="#30353c"/></linearGradient>
  <linearGradient id="eqClaro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f5f7"/><stop offset="1" stop-color="#c8ced5"/></linearGradient>
  <linearGradient id="pantalla" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fd0ff"/><stop offset="1" stop-color="#1d6fb8"/></linearGradient>
  <linearGradient id="plotter" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a525c"/><stop offset=".5" stop-color="#2c3138"/><stop offset="1" stop-color="#1b1f24"/></linearGradient>
  <linearGradient id="plotterTapa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d6570"/><stop offset="1" stop-color="#363c44"/></linearGradient>
  <linearGradient id="lamina" x1="0" x2="1"><stop offset="0" stop-color="#1ea7e1"/><stop offset=".35" stop-color="#3d4194"/><stop offset=".7" stop-color="#e5007d"/><stop offset="1" stop-color="#ffd400"/></linearGradient>
  <radialGradient id="luz"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="viñeta" cx="50%" cy="50%" r="75%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
  <filter id="sombraCartel" x="-10%" y="-10%" width="120%" height="140%"><feDropShadow dx="0" dy="14" stdDeviation="14" flood-opacity=".4"/></filter>
  <filter id="difuso" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="8"/></filter>
</defs>

<!-- techo y fachada de calamina azul -->
<rect width="${W}" height="${H}" fill="url(#techo)"/>
<rect x="0" y="40" width="${W}" height="520" fill="url(#calamina)"/>
<rect x="0" y="40" width="${W}" height="520" fill="#0b2240" opacity=".18"/>

<!-- interior de la tienda -->
<rect x="70" y="560" width="${W - 140}" height="780" fill="url(#pared)"/>
<rect x="70" y="560" width="${W - 140}" height="40" fill="#0b2240" opacity=".15"/>
${[220, 540, 860].map((x) => `<ellipse cx="${x}" cy="600" rx="150" ry="50" fill="url(#luz)" opacity=".7"/>`).join('')}

<!-- estantes de recargas, separados por marca -->
<rect x="${X0}" y="596" width="${X1 - X0}" height="490" fill="#eef2f6" opacity=".6"/>
${repisas(X0, X1)}
${columnaMarca(RECARGAS.ricoh, X0, X0 + tercio)}
${columnaMarca(RECARGAS.canon, X0 + tercio, X0 + 2 * tercio)}
${columnaMarca(RECARGAS.konica, X0 + 2 * tercio, X1)}
${[1, 2].map((i) => `<rect x="${X0 + i * tercio - 4}" y="596" width="8" height="490" fill="#9aa6b3"/>`).join('')}

<!-- piso de cerámica -->
${piso()}

<!-- plotter a la izquierda y dos copiadoras -->
${plotterT650(250, 1590, 320)}
${multifuncional(860, 1720, 480, C3000)}
${multifuncional(70, 1935, 520, C5560)}

<!-- estructura azul -->
<rect x="0" y="540" width="${W}" height="44" fill="url(#viga)"/>
<rect x="30" y="540" width="44" height="900" fill="url(#columna)"/>
<rect x="${W - 74}" y="540" width="44" height="900" fill="url(#columna)"/>

<!-- cartel de la tienda -->
<g filter="url(#sombraCartel)">
  <rect x="70" y="130" width="${W - 140}" height="390" rx="6" fill="url(#cartel)"/>
</g>
<path d="M120 150 C 300 180, 500 140, 700 170 S 950 150, 1000 180" stroke="#cfc8b8" stroke-width="3" fill="none" opacity=".6"/>
<image x="110" y="140" width="860" height="290" href="${logo}" preserveAspectRatio="xMidYMid meet"/>
<line x1="110" y1="432" x2="970" y2="432" stroke="#c9c1ae" stroke-width="2"/>
<g font-family="Arial, Helvetica, sans-serif" font-weight="700" fill="#1b2a40">
  <text x="${W / 2}" y="470" text-anchor="middle" font-size="30">Jr. Lampa 960, Interior 104 · Cercado de Lima</text>
  <text x="112" y="505" font-size="25" fill="#2b3a55">grinsersac.com</text>
  <circle cx="752" cy="496" r="15" fill="#25d366"/>
  <path d="M746 502 l3 -7 a8 8 0 1 1 3.5 3.5 Z" fill="#fff"/>
  <text x="776" y="507" font-size="31">986 385 044</text>
</g>

<!-- viñeta -->
<rect width="${W}" height="${H}" fill="url(#viñeta)"/>
</svg>`;

const fondo = await sharp(Buffer.from(svg), { density: 96 }).png().toBuffer();
await sharp(fondo).webp({ quality: 92 }).toFile(join(here, 'public', 'fondo-tienda.webp'));
console.log('Listo: public/fondo-tienda.webp');
