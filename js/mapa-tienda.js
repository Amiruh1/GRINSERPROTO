/* Mapas propios de las tiendas (reemplazan al mapa de Google).
   Una tienda usa uno de estos mapas con  mapaPropio: 'jr-lampa'  en GR.TIENDAS (js/data.js). */
(() => {
  'use strict';
  const GR = window.GR;
  if (!GR) return;

  GR.MAPAS_TIENDA = {
    'jr-lampa': `
      <svg class="mapa-propio" viewBox="-158 100 1085 580" preserveAspectRatio="xMidYMid slice" role="img"
        aria-label="Mapa: desde la Estación Colmena, cruza la Av. Nicolás de Piérola, pasa el Jurado Nacional de Elecciones y sigue por Jr. Lampa hasta Fotocopiadoras Grinser. La Plaza de la Democracia queda frente al Jurado.">
        <rect class="mp-land" x="-700" y="-200" width="2200" height="1200"/>
        <g class="mp-road">
          <path class="thin" d="M-80,687 L232,222 L420,-58"/>
          <path d="M-747,-464 L1480,1068"/>
          <path d="M177,860 L870,-180"/>
        </g>
        <path class="mp-median" d="M-747,-464 L1480,1068"/>
        <path class="mp-median" d="M177,860 L450,450"/>
        <path class="mp-plaza" d="M385,20 L590,155 L478,322 Q470,334 458,326 L274,200 Q264,193 271,183 Z"/>
        <path class="mp-jne" d="M234,262 L412,384 L338,495 L160,373 Z"/>
        <path class="mp-station" d="M545,308 L655,143"/>
        <path class="mp-store" d="M178,545 L275,611 L250,648 L153,582 Z"/>
        <g class="mp-street">
          <text transform="translate(664,514) rotate(34.5)" dy="-14">Av. Nicolás de Piérola</text>
          <text transform="translate(383,551) rotate(-56.3)" dy="24">Jr. Lampa</text>
        </g>
        <path class="mp-route" d="M538,322 L482,338 L424,412 L288,616 L262,612"/>
        <g class="mp-place green" text-anchor="middle">
          <text x="440" y="190">Plaza de la<tspan x="440" dy="27">Democracia</tspan></text>
        </g>
        <g class="mp-place" text-anchor="middle">
          <text x="286" y="373">Jurado Nacional<tspan x="286" dy="26">de Elecciones</tspan></text>
        </g>
        <g class="mp-place">
          <circle cx="594" cy="235" r="20"/>
          <path class="mp-bus" d="M585,226 h18 v15 h-18 Z M585,234 h18 M589,241 v4 M599,241 v4"/>
          <text x="655" y="230">Estación<tspan x="655" dy="26">Colmena</tspan></text>
        </g>
        <g class="mp-grinser">
          <rect x="18" y="528" width="200" height="66" rx="14"/>
          <text x="118" y="555" text-anchor="middle">FOTOCOPIADORAS<tspan class="big" x="118" dy="27">GRINSER</tspan></text>
          <circle class="mp-pulse" cx="250" cy="612" r="16"/>
          <path class="mp-pin" d="M250,612 C238,588 224,578 224,558 a26,26 0 0 1 52,0 C276,578 262,588 250,612 Z"/>
          <circle class="mp-pin-dot" cx="250" cy="558" r="10"/>
        </g>
      </svg>`,
    'av-bolivia': `
      <svg class="mapa-propio" viewBox="-182 160 1085 580" preserveAspectRatio="xMidYMid slice" role="img"
        aria-label="Mapa: Fotocopiadoras Grinser está en la Av. Bolivia, entre la Av. Garcilaso de la Vega y el Jr. Jacinto López. Enfrente están Oechsle Centro Cívico y Reniec Centro Cívico; al otro lado del Jr. Jacinto López, el C.C. Centro Lima.">
        <rect class="mp-land" x="-700" y="-200" width="2200" height="1200"/>
        <path class="mp-plaza" d="M343,290 L427,454 L347,459 Z"/>
        <g class="mp-road">
          <path class="thin" d="M326,540 L330,420 Q340,330 404,300"/>
          <path class="mid" d="M-9,-100 L24,560 L52,1000"/>
          <path class="mid" d="M416,-100 L403,270 Q402,400 552,518"/>
          <path class="mid" d="M-700,634 L24,572 L530,524 Q620,519 1500,516"/>
        </g>
        <path class="mp-median" d="M-700,634 L24,572 L530,524 Q620,519 1500,516"/>
        <path class="mp-jne" d="M66,616 L340,594 L352,860 L80,860 Z"/>
        <path class="mp-jne" d="M470,-100 L452,160 L450,335 L494,338 L494,378 L478,390 Q520,440 566,456 L1100,448 L1100,-100 Z"/>
        <path class="mp-jne" d="M470,596 L735,586 L742,860 L476,860 Z"/>
        <path class="mp-store" d="M217,397 L304,391 L302,492 L225,498 Z"/>
        <g class="mp-street">
          <text transform="translate(190,557) rotate(-5.4)" dy="7">Av. Bolivia</text>
          <text transform="translate(4,290) rotate(87)" dy="7">Av. Garcilaso de la Vega</text>
          <path id="mp-jacinto" fill="none" d="M411,150 L403,270 Q402,400 552,518"/>
          <text dy="7" style="stroke:none"><textPath href="#mp-jacinto" startOffset="46%">Jr. Jacinto López</textPath></text>
        </g>
        <g class="mp-place" text-anchor="middle">
          <text x="205" y="672">Oechsle<tspan x="205" dy="27">Centro Cívico</tspan></text>
          <text x="604" y="662">Reniec<tspan x="604" dy="27">Centro Cívico</tspan></text>
          <text x="612" y="275">C.C. Centro Lima</text>
        </g>
        <g class="mp-grinser">
          <rect x="38" y="352" width="188" height="66" rx="14"/>
          <text x="132" y="379" text-anchor="middle">FOTOCOPIADORAS<tspan class="big" x="132" dy="27">GRINSER</tspan></text>
          <circle class="mp-pulse" cx="262" cy="440" r="16"/>
          <path class="mp-pin" d="M262,440 C250,416 236,406 236,386 a26,26 0 0 1 52,0 C288,406 274,416 262,440 Z"/>
          <circle class="mp-pin-dot" cx="262" cy="386" r="10"/>
        </g>
      </svg>`,
  };
})();
