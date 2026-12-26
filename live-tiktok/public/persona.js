'use strict';
// Grinser · dibujo del avatar: una persona con el polo de Grinser (mujer u hombre), en SVG.
// avatar.html la anima con estas clases: .cabeza, .torso, .cejas, .iris, .parpado, .boca-interior, .boca-clip, .labio-inf, .dientes.
(function () {
  const ESTILOS = {
    mujer: {
      piel: ['#f3c9a8', '#e2a882', '#c98b66'], labio: ['#c8565f', '#a8414b'], pelo: ['#3b2418', '#22140d'], brillo: '#6b4330',
      iris: ['#7a4a26', '#3e2210'], ceja: '#4a3022', cejaGrosor: 3.2,
      cara: 'M142 200 C 140 132, 260 132, 258 200 C 258 252, 236 296, 200 304 C 164 296, 142 252, 142 200 Z',
      peloAtras: 'M128 196 C 118 108, 282 108, 272 196 C 284 262, 292 330, 282 392 C 260 404, 140 404, 118 392 C 108 330, 116 262, 128 196 Z',
      peloFrente: 'M138 214 C 128 138, 176 112, 214 116 C 254 120, 274 150, 264 214 C 258 182, 246 162, 224 152 C 206 170, 170 176, 150 190 C 144 198, 140 206, 138 214 Z',
      mechones: '<path d="M224 152 C 238 170, 250 190, 258 214" stroke="#5a3826" stroke-width="2.5" fill="none" opacity=".7"/><path d="M196 122 C 176 132, 160 152, 150 186" stroke="#5a3826" stroke-width="2.5" fill="none" opacity=".6"/>',
      pestanas: '<path d="M161 209 C 158 207, 156 205, 155 203 M239 209 C 242 207, 244 205, 245 203" stroke="#1d120c" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
      aretes: '<circle cx="139" cy="240" r="3.5" fill="#ffd400"/><circle cx="261" cy="240" r="3.5" fill="#ffd400"/>',
      extra: '',
    },
    hombre: {
      piel: ['#e9b993', '#d29c74', '#b77d58'], labio: ['#b46a62', '#97544d'], pelo: ['#2a1c14', '#140d09'], brillo: '#4a3428',
      iris: ['#6a4426', '#33200f'], ceja: '#2a1c14', cejaGrosor: 6,
      cara: 'M140 196 C 138 130, 262 130, 260 196 C 262 248, 248 292, 214 306 C 206 309, 194 309, 186 306 C 152 292, 138 248, 140 196 Z',
      peloAtras: 'M137 206 C 126 118, 274 118, 263 206 C 258 176, 240 150, 200 146 C 160 150, 142 176, 137 206 Z',
      peloFrente: 'M138 200 C 130 136, 172 108, 208 110 C 250 112, 274 140, 262 200 C 260 176, 252 160, 238 150 C 216 160, 178 158, 152 170 C 146 178, 141 188, 138 200 Z',
      mechones: '<path d="M238 150 C 222 140, 196 138, 172 146" stroke="#4a3428" stroke-width="2.5" fill="none" opacity=".7"/>',
      pestanas: '',
      aretes: '',
      // sombra de barba afeitada
      extra: '<path d="M158 262 C 166 290, 186 304, 200 305 C 214 304, 234 290, 242 262 C 232 280, 216 292, 200 292 C 184 292, 168 280, 158 262 Z" fill="#7a5a48" opacity=".16"/>',
    },
  };

  window.personaSVG = function (tipo) {
    const e = ESTILOS[tipo] || ESTILOS.mujer;
    const id = tipo; // para que los degradados y recortes no choquen entre las dos personas
    return `
<svg viewBox="0 0 400 520" role="img" aria-label="Avatar de Grinser con polo de la empresa">
  <defs>
    <radialGradient id="${id}-piel" cx="45%" cy="38%" r="70%"><stop offset="0" stop-color="${e.piel[0]}"/><stop offset=".7" stop-color="${e.piel[1]}"/><stop offset="1" stop-color="${e.piel[2]}"/></radialGradient>
    <linearGradient id="${id}-cuello" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${e.piel[2]}"/><stop offset=".45" stop-color="${e.piel[1]}"/><stop offset="1" stop-color="${e.piel[1]}"/></linearGradient>
    <linearGradient id="${id}-pelo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${e.pelo[0]}"/><stop offset="1" stop-color="${e.pelo[1]}"/></linearGradient>
    <linearGradient id="${id}-polo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f2f8f"/><stop offset=".28" stop-color="#1f4fc8"/><stop offset=".52" stop-color="#2a5fe0"/><stop offset=".78" stop-color="#1d4bc0"/><stop offset="1" stop-color="#0f2f8f"/></linearGradient>
    <linearGradient id="${id}-solapa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dfe5ee"/></linearGradient>
    <radialGradient id="${id}-iris"><stop offset="0" stop-color="${e.iris[0]}"/><stop offset="1" stop-color="${e.iris[1]}"/></radialGradient>
    <linearGradient id="${id}-volumen" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".10"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>
    <linearGradient id="${id}-labio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${e.labio[0]}"/><stop offset="1" stop-color="${e.labio[1]}"/></linearGradient>
    <clipPath id="${id}-ojoI"><path d="M161 212 C 166 203, 186 203, 191 212 C 186 219, 166 219, 161 212 Z"/></clipPath>
    <clipPath id="${id}-ojoD"><path d="M209 212 C 214 203, 234 203, 239 212 C 234 219, 214 219, 209 212 Z"/></clipPath>
    <clipPath id="${id}-boca"><ellipse class="boca-clip" cx="200" cy="270" rx="15" ry="1"/></clipPath>
  </defs>

  <!-- cabello de atrás: va detrás del cuello y se mueve con la cabeza -->
  <g class="cabeza"><g transform="translate(200 232) scale(1.14) translate(-200 -200)">${e.peloAtras ? `<path d="${e.peloAtras}" fill="url(#${id}-pelo)"/>` : ''}</g></g>

  <g class="torso">
    <!-- polo -->
    <path d="M-12 520 C -8 450, 38 416, 116 403 C 140 399, 158 392, 168 385 L 232 385 C 242 392, 260 399, 284 403 C 362 416, 408 450, 412 520 Z" fill="url(#${id}-polo)"/>
    <path d="M96 470 C 110 452, 120 440, 128 420" stroke="#0b2675" stroke-width="3" fill="none" opacity=".55"/>
    <path d="M304 470 C 290 452, 280 440, 272 420" stroke="#0b2675" stroke-width="3" fill="none" opacity=".55"/>
    <!-- cuello de la persona -->
    <path d="M172 290 L 228 290 L 232 388 C 214 404, 186 404, 168 388 Z" fill="url(#${id}-cuello)"/>
    <path d="M172 300 C 186 322, 214 322, 228 300 L 228 318 C 214 334, 186 334, 172 318 Z" fill="${e.piel[2]}" opacity=".45"/>
    <!-- abertura y botones -->
    <path d="M186 386 L 200 430 L 214 386 Z" fill="url(#${id}-cuello)"/>
    <rect x="193" y="428" width="14" height="60" rx="3" fill="#1a44b4" stroke="#0f2f8f" stroke-width="1.5"/>
    <circle cx="200" cy="444" r="3" fill="#f4f6fa"/><circle cx="200" cy="468" r="3" fill="#f4f6fa"/>
    <!-- cuello del polo: blanco con rayas azules, como el uniforme de la empresa -->
    <path d="M168 380 L 140 398 L 178 446 L 200 428 L 186 386 Z" fill="url(#${id}-solapa)" stroke="#9fb0c8" stroke-width="1.5"/>
    <path d="M232 380 L 260 398 L 222 446 L 200 428 L 214 386 Z" fill="url(#${id}-solapa)" stroke="#9fb0c8" stroke-width="1.5"/>
    <path d="M146 401 L 180 441 M152 398 L 184 436 M158 395 L 187 430" stroke="#2a5fe0" stroke-width="2.4" fill="none"/>
    <path d="M254 401 L 220 441 M248 398 L 216 436 M242 395 L 213 430" stroke="#2a5fe0" stroke-width="2.4" fill="none"/>
    <path d="M168 380 L 186 386 M232 380 L 214 386" stroke="#c9d3e0" stroke-width="2"/>
    <!-- logo bordado en el pecho (parche blanco con borde azul) -->
    <g transform="translate(238 446) rotate(-2)">
      <rect x="0" y="0" width="82" height="32" rx="3" fill="#ffffff" stroke="#14379e" stroke-width="2"/>
      <image href="/img/logo-grinser1-letras-azules.webp" x="4" y="3" width="74" height="26" preserveAspectRatio="xMidYMid meet"/>
    </g>
  </g>

  <g class="cabeza"><g transform="translate(200 232) scale(1.14) translate(-200 -200)">
    <!-- orejas -->
    <ellipse cx="140" cy="218" rx="11" ry="20" fill="${e.piel[1]}"/><ellipse cx="260" cy="218" rx="11" ry="20" fill="${e.piel[1]}"/>
    <path d="M136 210 C 140 218, 140 226, 137 232" stroke="${e.piel[2]}" stroke-width="2.5" fill="none"/>
    <path d="M264 210 C 260 218, 260 226, 263 232" stroke="${e.piel[2]}" stroke-width="2.5" fill="none"/>
    ${e.aretes}
    <!-- cara -->
    <path d="${e.cara}" fill="url(#${id}-piel)"/>
    <path d="${e.cara}" fill="url(#${id}-volumen)"/>
    <path d="M152 254 C 160 282, 180 300, 200 303 C 220 300, 240 282, 248 254 C 240 290, 222 306, 200 306 C 178 306, 160 290, 152 254 Z" fill="#000" opacity=".07"/>
    <path d="M203 222 C 205 230, 206 236, 205 240" stroke="#fff" stroke-width="2.5" fill="none" opacity=".25" stroke-linecap="round"/>
    ${e.extra}
    <ellipse cx="164" cy="246" rx="15" ry="9" fill="#e8737a" opacity=".22"/>
    <ellipse cx="236" cy="246" rx="15" ry="9" fill="#e8737a" opacity=".22"/>

    <!-- ojos -->
    <path d="M161 212 C 166 203, 186 203, 191 212 C 186 219, 166 219, 161 212 Z" fill="#fbf8f5"/>
    <path d="M209 212 C 214 203, 234 203, 239 212 C 234 219, 214 219, 209 212 Z" fill="#fbf8f5"/>
    <g clip-path="url(#${id}-ojoI)"><g class="iris"><circle cx="176" cy="211" r="7.5" fill="url(#${id}-iris)"/><circle cx="176" cy="211" r="3.4" fill="#120a06"/><circle cx="178.6" cy="208.6" r="2" fill="#fff"/></g></g>
    <g clip-path="url(#${id}-ojoD)"><g class="iris"><circle cx="224" cy="211" r="7.5" fill="url(#${id}-iris)"/><circle cx="224" cy="211" r="3.4" fill="#120a06"/><circle cx="226.6" cy="208.6" r="2" fill="#fff"/></g></g>
    <g class="parpado"><path d="M159 212 C 165 201, 187 201, 193 212 C 187 220, 165 220, 159 212 Z" fill="${e.piel[1]}"/></g>
    <g class="parpado"><path d="M207 212 C 213 201, 235 201, 241 212 C 235 220, 213 220, 207 212 Z" fill="${e.piel[1]}"/></g>
    <path d="M160 211 C 166 202.5, 186 202.5, 192 211" stroke="#1d120c" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M208 211 C 214 202.5, 234 202.5, 240 211" stroke="#1d120c" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M165 216 C 172 219, 182 219, 188 216" stroke="${e.piel[2]}" stroke-width="1.4" fill="none" opacity=".7"/>
    <path d="M212 216 C 218 219, 228 219, 235 216" stroke="${e.piel[2]}" stroke-width="1.4" fill="none" opacity=".7"/>
    ${e.pestanas}

    <!-- cejas -->
    <g class="cejas" stroke="${e.ceja}" stroke-width="${e.cejaGrosor}" fill="none" stroke-linecap="round">
      <path d="M158 194 C 166 187, 182 186, 192 191"/><path d="M208 191 C 218 186, 234 187, 242 194"/>
    </g>

    <!-- nariz -->
    <path d="M202 214 C 204 228, 208 238, 208 244 C 205 248, 196 248, 192 245" stroke="${e.piel[2]}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <ellipse cx="200" cy="243" rx="10" ry="5" fill="${e.piel[2]}" opacity=".25"/>

    <!-- boca: el interior y el labio inferior se mueven al hablar -->
    <ellipse class="boca-interior" cx="200" cy="270" rx="15" ry="1" fill="#5a1d22"/>
    <g clip-path="url(#${id}-boca)">
      <rect class="dientes" x="186" y="266" width="28" height="6" rx="2" fill="#fbfaf7"/>
      <ellipse cx="200" cy="284" rx="10" ry="6" fill="#c2545c"/>
    </g>
    <path d="M182 268 C 189 262, 196 264, 200 265.5 C 204 264, 211 262, 218 268 C 210 270.5, 190 270.5, 182 268 Z" fill="url(#${id}-labio)"/>
    <g class="labio-inf"><path d="M183 270 C 190 279, 210 279, 217 270 C 209 273, 191 273, 183 270 Z" fill="url(#${id}-labio)"/><path d="M194 274.5 C 198 275.5, 203 275.5, 206 274.5" stroke="#fff" stroke-width="1.6" opacity=".35" stroke-linecap="round" fill="none"/></g>
    <path d="M180 267 C 181 269, 182 270, 184 270.5 M220 267 C 219 269, 218 270, 216 270.5" stroke="${e.piel[2]}" stroke-width="1.6" fill="none" stroke-linecap="round"/>

    <!-- cabello encima de la frente -->
    <path d="${e.peloFrente}" fill="url(#${id}-pelo)"/>
    ${e.mechones}
    <path d="M178 128 C 196 120, 222 120, 240 130" stroke="${e.brillo}" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round"/>
  </g></g>
</svg>`;
  };
})();
