'use strict';
// Grinser · cuentas, roles y ventana de inicio de sesión.
// Roles: 'admin' (panel de empresa) y 'cliente' (tienda). Con Google Sheets configurado,
// las credenciales se validan en Apps Script; sin conexión configurada se usa el modo local.
(function () {
  const GR = window.GR;
  // 'tecnico' y 'distribuidor' compran en la tienda con sus propios precios; solo el
  // administrador los asigna (el registro público siempre crea cuentas de cliente).
  GR.ROLES = { admin: 'Administrador', cliente: 'Cliente', tecnico: 'Técnico', distribuidor: 'Distribuidor', contador: 'Contador' };
  // Cuentas que entran al panel de empresa. El contador solo ve y descarga lo relacionado con SUNAT.
  GR.panelRole = (user) => Boolean(user && (user.rol === 'admin' || user.rol === 'contador'));
  const norm = (e) => String(e || '').trim().toLowerCase();
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const REMOTE_PASSWORD_ITERATIONS = 120000;

  async function hash(salt, text) {
    const data = new TextEncoder().encode(`grinser:${salt}:${text}`);
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', data);
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 5381; for (const b of data) h = ((h << 5) + h + b) >>> 0; // respaldo si no hay crypto.subtle
    return 'x' + h.toString(16);
  }
  const newSalt = () => Math.random().toString(36).slice(2, 12);

  async function passwordVerifier(password, salt) {
    if (!window.crypto || !crypto.subtle || !crypto.getRandomValues) {
      throw new Error('Este navegador no admite el inicio de sesión seguro. Actualiza el navegador e inténtalo nuevamente.');
    }
    if (!salt) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      salt = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    }
    const saltBytes = new Uint8Array(salt.match(/.{2}/g).map((part) => parseInt(part, 16)));
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(password)), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: saltBytes,
      iterations: REMOTE_PASSWORD_ITERATIONS,
    }, key, 256);
    const hashValue = [...new Uint8Array(bits)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
    return { passwordSalt: salt, passwordHash: hashValue };
  }
  GR.passwordVerifier = passwordVerifier;

  GR.getUsers = () => GR.read('usuarios', []);
  GR.saveUsers = (list) => GR.write('usuarios', list);

  /** Crea una cuenta (usado por el registro y por el panel de empresa). */
  GR.createUser = async ({ nombre, email, password, telefono = '', rol = 'cliente' }) => {
    nombre = String(nombre || '').trim(); email = norm(email);
    telefono = String(telefono || '').trim();
    if (nombre.length < 3) throw new Error('Escribe tu nombre completo.');
    if (!EMAIL_RE.test(email)) throw new Error('Escribe un correo válido.');
    if (telefono && !/^[0-9+()\s.-]{7,20}$/.test(telefono)) throw new Error('Escribe un teléfono válido.');
    if (String(password || '').length < 8 || password.length > 64) throw new Error('La contraseña debe tener entre 8 y 64 caracteres.');
    const users = GR.getUsers();
    if (users.some((u) => u.email === email)) throw new Error('Ese correo ya está registrado.');
    const salt = newSalt();
    const user = { id: GR.uid('u'), nombre, email, telefono, rol: GR.ROLES[rol] ? rol : 'cliente', activo: true, salt, pass: await hash(salt, password), creado: new Date().toISOString() };
    GR.saveUsers([...users, user]);
    return user;
  };

  // Ya no se crean cuentas de prueba. Se borran las que quedaron guardadas en navegadores que
  // abrieron versiones anteriores de la página (y su sesión, si estaba abierta).
  const REMOVED_DEMO_EMAILS = ['admin@grinser.com', 'cliente@grinser.com'];
  GR.authReady = (async () => {
    const users = GR.read('usuarios', null);
    if (!Array.isArray(users)) { GR.saveUsers([]); return; }
    const demoIds = users.filter((u) => REMOVED_DEMO_EMAILS.includes(norm(u && u.email))).map((u) => u.id);
    if (!demoIds.length) return;
    GR.saveUsers(users.filter((u) => !demoIds.includes(u.id)));
    if (demoIds.includes(GR.read('sesion', null))) GR.write('sesion', null);
    demoIds.forEach((id) => { GR.write(`direcciones_${id}`, null); GR.write(`checkout_${id}`, null); });
  })();

  GR.currentUser = () => {
    const id = GR.read('sesion', null);
    const u = id && GR.getUsers().find((x) => x.id === id);
    return u && u.activo ? u : null;
  };
  const emitSession = () => window.dispatchEvent(new CustomEvent('gr:session', { detail: GR.currentUser() }));
  const syncingClients = new Set();
  const CLIENT_PROFILE_SHEETS_SYNC_VERSION = 2;
  function syncClientProfile(user) {
    if (!GR.sheetsConfigured || !user || user.rol !== 'cliente') return;
    let synced = GR.read('clientesSheetsSync', {});
    if (!synced || typeof synced !== 'object' || Array.isArray(synced)) synced = {};
    if (synced[user.id] === CLIENT_PROFILE_SHEETS_SYNC_VERSION || syncingClients.has(user.id)) return;
    syncingClients.add(user.id);
    GR.saveClientToSheets({ nombre: user.nombre, email: user.email, telefono: user.telefono })
      .then(() => {
        GR.write('clientesSheetsSync', { ...synced, [user.id]: CLIENT_PROFILE_SHEETS_SYNC_VERSION });
      })
      .catch((error) => {
        GR.toast(`Tu cuenta está activa en este navegador, pero no se pudo sincronizar el perfil con Google Sheets: ${error.message}`, 'error');
      })
      .finally(() => syncingClients.delete(user.id));
  }

  function rememberRemoteUser(user) {
    const users = GR.getUsers().filter((saved) => saved.email !== user.email);
    GR.saveUsers([...users, user]);
    return user;
  }

  function startSession(user) {
    GR.write('sesion', user.id);
    emitSession();
    syncClientProfile(user);
    return user;
  }

  async function loginLocally(email, password, modo) {
    const user = GR.getUsers().find((item) => item.email === norm(email));
    if (!user || (await hash(user.salt, password || '')) !== user.pass) throw new Error('Correo o contraseña incorrectos.');
    if (!user.activo) throw new Error('Tu cuenta está desactivada. Comunícate con Grinser.');
    if (modo === 'empresa' && !GR.panelRole(user)) throw new Error('Esta cuenta no tiene acceso al panel de empresa.');
    return startSession(user);
  }

  async function migrateLegacyClient(email, password) {
    const user = GR.getUsers().find((item) => item.email === email && item.rol === 'cliente');
    if (!user || (await hash(user.salt, password || '')) !== user.pass) return null;
    const verifier = await passwordVerifier(password || '');
    const result = await GR.registerUserToSheets({
      nombre: user.nombre,
      email: user.email,
      telefono: user.telefono || '',
      ...verifier,
    });
    if (!result.data || !result.data.user) throw new Error('No se pudo migrar la cuenta a Google Sheets.');
    return {
      ...result.data.user,
      sessionToken: result.data.sessionToken,
      ...(result.data.profile || {}),
    };
  }

  GR.login = async (email, password, modo = 'cliente') => {
    await GR.authReady;
    if (!GR.sheetsConfigured) return loginLocally(email, password, modo);
    const normalizedEmail = norm(email);
    const challenge = await GR.getUserSaltFromSheets(normalizedEmail);
    if (!challenge.data || !/^[a-f0-9]{32}$/i.test(challenge.data.salt)) {
      throw new Error('Google Sheets devolvió un desafío de inicio de sesión no válido.');
    }
    const verifier = await passwordVerifier(password || '', challenge.data.salt);
    let user = null;
    try {
      const result = await GR.loginUserFromSheets({ email: normalizedEmail, ...verifier });
      if (result.data && result.data.user) {
        user = { ...result.data.user, sessionToken: result.data.sessionToken, ...(result.data.profile || {}) };
      }
    } catch (error) {
      // El servidor responde igual si la cuenta no existe o la contraseña falla. Si en este navegador
      // queda una cuenta antigua (solo local) con esa contraseña, se migra a Google Sheets.
      const legacy = GR.getUsers().some((item) => item.email === normalizedEmail && item.rol === 'cliente' && item.pass);
      if (!legacy) throw error;
      try {
        user = await migrateLegacyClient(normalizedEmail, password || '');
      } catch {
        throw error;
      }
      if (!user) throw error;
    }
    if (!user) throw new Error('Correo o contraseña incorrectos.');
    if (modo === 'empresa' && !GR.panelRole(user)) throw new Error('Esta cuenta no tiene acceso al panel de empresa.');
    return startSession(rememberRemoteUser(user));
  };

  GR.register = async (data) => {
    await GR.authReady;
    const email = norm(data.email);
    if (GR.sheetsConfigured) {
      if (String(data.password || '').length < 8 || String(data.password || '').length > 64) {
        throw new Error('La contraseña debe tener entre 8 y 64 caracteres.');
      }
      const verifier = await passwordVerifier(String(data.password || ''));
      const result = await GR.registerUserToSheets({ ...data, email, ...verifier, rol: 'cliente' });
      if (!result.data || !result.data.user) throw new Error('No se pudo crear la cuenta en Google Sheets.');
      return startSession(rememberRemoteUser({
        ...result.data.user,
        sessionToken: result.data.sessionToken,
        ...(result.data.profile || {}),
      }));
    }
    const u = await GR.createUser({ ...data, rol: 'cliente' });
    return startSession(u);
  };

  /** Envía al correo un código para crear una nueva contraseña (solo con Google Sheets). */
  GR.requestPasswordReset = async (email) => {
    await GR.authReady;
    if (!GR.sheetsConfigured) {
      throw new Error('Para recuperar tu contraseña, escríbenos por WhatsApp y te ayudamos.');
    }
    const normalizedEmail = norm(email);
    if (!EMAIL_RE.test(normalizedEmail)) throw new Error('Escribe un correo válido.');
    await GR.requestPasswordResetFromSheets(normalizedEmail);
    return normalizedEmail;
  };

  /** Cambia la contraseña con el código recibido por correo e inicia sesión. */
  GR.resetPassword = async (email, code, password, modo = 'cliente') => {
    await GR.authReady;
    if (!GR.sheetsConfigured) throw new Error('Para recuperar tu contraseña, escríbenos por WhatsApp y te ayudamos.');
    if (!/^\d{6}$/.test(String(code || '').trim())) throw new Error('Escribe el código de 6 dígitos que te enviamos.');
    if (String(password || '').length < 8 || String(password || '').length > 64) {
      throw new Error('La contraseña debe tener entre 8 y 64 caracteres.');
    }
    const verifier = await passwordVerifier(String(password));
    const result = await GR.confirmPasswordResetInSheets({ email: norm(email), code: String(code).trim(), ...verifier });
    if (!result.data || !result.data.user) throw new Error('No se pudo cambiar la contraseña.');
    const user = { ...result.data.user, sessionToken: result.data.sessionToken, ...(result.data.profile || {}) };
    if (modo === 'empresa' && !GR.panelRole(user)) {
      GR.revokeSessionInSheets(user.sessionToken).catch(() => {});
      throw new Error('Tu contraseña se cambió, pero esta cuenta no tiene acceso al panel de empresa.');
    }
    return startSession(rememberRemoteUser(user));
  };

  GR.authReady.then(() => syncClientProfile(GR.currentUser())).catch((error) => {
    GR.toast(`No se pudo cargar la cuenta local: ${error.message}`, 'error');
  });

  GR.logout = (message = 'Sesión cerrada.') => {
    const user = GR.currentUser();
    if (user && GR.sheetsConfigured) {
      // El token deja de valer en el servidor y en este navegador no quedan el token ni los datos
      // personales de la cuenta (DNI, teléfono, direcciones), útil en computadoras compartidas.
      if (user.sessionToken) GR.revokeSessionInSheets(user.sessionToken).catch(() => {});
      GR.saveUsers(GR.getUsers().filter((saved) => saved.id !== user.id));
      GR.write(`checkout_${user.id}`, null);
      GR.write(`direcciones_${user.id}`, null);
      GR.write('catalogoCache', null);
    }
    GR.write('sesion', null);
    GR.toast(message, message === 'Sesión cerrada.' ? undefined : 'error');
    emitSession();
  };

  // Google Sheets informa el rol real de la sesión al entregar el catálogo. Si el administrador cambió
  // el rol, se actualiza aquí; si la sesión de un técnico o distribuidor venció, se pide volver a ingresar
  // para no mostrarle precios de cliente sin avisar.
  window.addEventListener('gr:catalog-session', (event) => {
    const user = GR.currentUser();
    if (!user || !user.sessionToken) return;
    const { role, expired } = event.detail || {};
    if (expired) {
      if (GR.ROLE_PRICE_FIELD && GR.ROLE_PRICE_FIELD[user.rol]) {
        GR.logout(`Tu sesión expiró. Vuelve a iniciar sesión para ver tus precios de ${GR.ROLES[user.rol].toLowerCase()}.`);
      }
      return;
    }
    if (role && GR.ROLES[role] && role !== user.rol) {
      GR.saveUsers(GR.getUsers().map((saved) => (saved.id === user.id ? { ...saved, rol: role } : saved)));
      emitSession();
    }
  });

  // ── Persona de Grinser: polo azul (color del logo) con el logo en el pecho ──
  // mood: 'idle' (mira lo que escribes) | 'shy' (se tapa los ojos) | 'peek' (los abre) | 'error'
  const C = { polo: '#215f9a', poloDark: '#163f69', skin: '#f1c29c', skinDark: '#dca57c', hair: '#2b1d16' };
  const SHOULDER = { l: [50, 204], r: [170, 204] };
  const HANDS = {
    idle: [[44, 272], [176, 272]],  // brazos abajo, a los lados
    error: [[44, 272], [176, 272]],
    shy: [[93, 100], [127, 100]],   // tapando los ojos
    peek: [[80, 142], [140, 142]],  // en las mejillas, dejando ver
  };
  const armSVG = (side) => `
    <g class="p-arm p-arm-${side}">
      <path class="p-forearm" fill="none" stroke="${C.skin}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="p-sleeve" fill="none" stroke="${C.polo}" stroke-width="28" stroke-linecap="round"/>
      <path class="p-cuff" fill="none" stroke="${C.poloDark}" stroke-width="28"/>
      <g class="p-palm">
        <path d="M-12 5c0-12 5-20 12-20s12 8 12 20c0 6-5 9-12 9s-12-3-12-9Z" fill="${C.skin}" stroke="${C.skinDark}" stroke-width="1.5"/>
        <path d="M-5-10v7M0-12v8M5-10v7" stroke="${C.skinDark}" stroke-width="1.5" stroke-linecap="round"/>
      </g>
    </g>`;

  GR.personaSVG = () => `
  <svg class="persona p-idle" viewBox="0 0 220 230" aria-hidden="true" focusable="false">
    <defs><clipPath id="p-clip"><rect x="0" y="0" width="220" height="230"/></clipPath></defs>
    <g clip-path="url(#p-clip)">
      <g class="p-body">
        <!-- polo -->
        <path d="M22 240c0-44 22-70 60-78h56c38 8 60 34 60 78Z" fill="${C.polo}"/>
        <path d="M60 186c-5 14-7 32-7 54M160 186c5 14 7 32 7 54" stroke="${C.poloDark}" stroke-width="2" fill="none" opacity=".5"/>
        <!-- cuello de la persona -->
        <path d="M96 136h28v28c-8 8-20 8-28 0Z" fill="${C.skinDark}"/>
        <!-- cuello del polo y botones -->
        <path d="M82 162 110 186 99 199 74 170Z" fill="${C.poloDark}"/>
        <path d="M138 162 110 186 121 199 146 170Z" fill="${C.poloDark}"/>
        <rect x="106" y="186" width="8" height="34" rx="2" fill="${C.poloDark}"/>
        <circle cx="110" cy="196" r="2.2" fill="#fff"/><circle cx="110" cy="209" r="2.2" fill="#fff"/>
        <!-- logo de la empresa bordado en el pecho -->
        <image class="p-logo" href="${GR.assetPath('img/logo-grinser1-azul.webp')}" x="137" y="198" width="42" height="13.1" preserveAspectRatio="xMidYMid meet"/>
        <!-- Fiestas Patrias: escarapela a la izquierda y logo a la derecha -->
        <g class="p-acc p-acc-fiestas_patrias" transform="translate(-76 -12)">
          <path d="M141 210l-6 22 6-3 4 5 3-20Z" fill="#d9102a"/>
          <path d="M155 210l6 22-6-3-4 5-3-20Z" fill="#d9102a" stroke="#a80b20" stroke-width=".8"/>
          <circle cx="148" cy="204" r="13" fill="#d9102a" stroke="#a80b20" stroke-width="2.4" stroke-dasharray="2.4 1.6"/>
          <circle cx="148" cy="204" r="8.5" fill="#fff"/>
          <circle cx="148" cy="204" r="4.5" fill="#d9102a"/>
          <circle cx="146.5" cy="202.5" r="1.3" fill="#fff" opacity=".7"/>
        </g>
        <!-- cabeza -->
        <ellipse cx="60" cy="102" rx="8" ry="11" fill="${C.skinDark}"/>
        <ellipse cx="160" cy="102" rx="8" ry="11" fill="${C.skinDark}"/>
        <ellipse cx="110" cy="98" rx="50" ry="54" fill="${C.skin}"/>
        <path d="M60 96C55 58 80 38 112 38s56 22 48 58c-6-16-16-26-30-30-14 9-40 12-58 7-6 5-10 13-12 23Z" fill="${C.hair}"/>
        <ellipse cx="80" cy="122" rx="8" ry="5" fill="#f08f80" opacity=".35"/>
        <ellipse cx="140" cy="122" rx="8" ry="5" fill="#f08f80" opacity=".35"/>
        <!-- Navidad: gorro navideño -->
        <g class="p-acc p-acc-navidad" transform="translate(0 13)">
          <path d="M66 54Q76 6 126 6q34 2 52 30l-9 7q-12-14-26-10 10 10 13 21Z" fill="#d42a2a"/>
          <path d="M126 6q34 2 52 30l-9 7q-12-14-26-10" fill="none" stroke="#a51d1d" stroke-width="2" opacity=".5"/>
          <path d="M84 50Q92 20 120 14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".25"/>
          <rect x="56" y="44" width="110" height="18" rx="9" fill="#fff" stroke="#dfe6ee" stroke-width="1.5"/>
          <path d="M66 53h6M82 51h6M100 54h6M118 51h6M136 54h6M152 52h6" stroke="#e3e9f0" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="176" cy="42" r="10" fill="#fff" stroke="#dfe6ee" stroke-width="1.5"/>
        </g>
        <!-- cara: se mueve hacia lo que escribes -->
        <g class="p-face">
          <path class="p-brows" d="M80 83q11-6 22 0M118 83q11-6 22 0" stroke="${C.hair}" stroke-width="4" stroke-linecap="round" fill="none"/>
          <path class="p-brows-sad" d="M80 82q11 1 22 5M118 87q11-4 22-5" stroke="${C.hair}" stroke-width="4" stroke-linecap="round" fill="none"/>
          <g class="p-eyes">
            <ellipse class="p-eye" cx="92" cy="100" rx="6" ry="8" fill="#1f2433"/>
            <ellipse class="p-eye" cx="128" cy="100" rx="6" ry="8" fill="#1f2433"/>
            <circle cx="94.5" cy="97" r="2" fill="#fff"/><circle cx="130.5" cy="97" r="2" fill="#fff"/>
          </g>
          <path class="p-eyes-x" d="M86 95l10 5-10 5M134 95l-10 5 10 5" stroke="#1f2433" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          <path d="M110 104q-5 8 0 12" stroke="${C.skinDark}" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <path class="p-mouth" d="M98 124q12 10 24 0" stroke="#9c4a3c" stroke-width="3" fill="none" stroke-linecap="round"/>
          <ellipse class="p-mouth-o" cx="110" cy="126" rx="5" ry="6" fill="#9c4a3c"/>
          <path class="p-mouth-sad" d="M99 129q11-8 22 0" stroke="#9c4a3c" stroke-width="3" fill="none" stroke-linecap="round"/>
          <!-- Año Nuevo: lentes dorados de fiesta -->
          <g class="p-acc p-acc-ano_nuevo">
            <path d="M74 96 58 92M146 96l16-4" stroke="#c8961c" stroke-width="4" stroke-linecap="round"/>
            <rect x="73" y="87" width="38" height="26" rx="9" fill="#fff" fill-opacity=".22" stroke="#f2b824" stroke-width="5"/>
            <rect x="109" y="87" width="38" height="26" rx="9" fill="#fff" fill-opacity=".22" stroke="#f2b824" stroke-width="5"/>
            <path d="M80 93q4-3 9-3M116 93q4-3 9-3" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>
            <g font-family="Arial Black, Arial, sans-serif" font-weight="900" fill="#f7c531" stroke="#a8790f" stroke-width="1" paint-order="stroke" text-anchor="middle">
              <text x="86" y="73" font-size="12" transform="rotate(-8 86 73)">FELIZ</text>
              <text x="120" y="86" font-size="11.5" letter-spacing="-.3">AÑO NUEVO</text>
            </g>
            <circle cx="62" cy="80" r="2.4" fill="#ff5fa2"/><circle cx="158" cy="68" r="2.2" fill="#4fc3f7"/><path d="M140 60l1.6 3.6 3.6 1.6-3.6 1.6-1.6 3.6-1.6-3.6-3.6-1.6 3.6-1.6Z" fill="#f7c531"/>
          </g>
        </g>
        ${armSVG('l')}
        ${armSVG('r')}
      </g>
    </g>
  </svg>`;

  // Dibuja un brazo: manga corta del polo desde el hombro, antebrazo y mano.
  // El codo depende de la altura de la mano: abajo el brazo cuelga, arriba se dobla hacia la cara.
  function drawArm(svg, side, hx, hy) {
    const g = svg.querySelector(`.p-arm-${side}`);
    const [sx, sy] = SHOULDER[side];
    const t = Math.max(0, Math.min(1, (sy - hy) / (sy - 100)));
    const ex = (sx + (side === 'l' ? -2 : 2)) * (1 - t) + (sx + (hx - sx) * 0.3) * t;
    const ey = (sy + 40) * (1 - t) + (sy - 30) * t;
    // La manga apunta hacia el antebrazo.
    const tx = ex + (hx - ex) * 0.3 - sx, ty = ey + (hy - ey) * 0.3 - sy;
    const len = Math.hypot(tx, ty) || 1;
    const ux = tx / len, uy = ty / len;
    const cx = sx + ux * 24, cy = sy + uy * 24;
    const f = (n) => n.toFixed(1);
    g.querySelector('.p-forearm').setAttribute('d', `M${f(sx)} ${f(sy)}L${f(ex)} ${f(ey)}L${f(hx)} ${f(hy)}`);
    g.querySelector('.p-sleeve').setAttribute('d', `M${f(sx - ux * 6)} ${f(sy - uy * 6)}L${f(cx)} ${f(cy)}`);
    g.querySelector('.p-cuff').setAttribute('d', `M${f(cx - ux * 4)} ${f(cy - uy * 4)}L${f(cx + ux)} ${f(cy + uy)}`);
    g.querySelector('.p-palm').setAttribute('transform', `translate(${f(hx)} ${f(hy)})`);
  }

  // Movimiento breve y suave de las manos (sin rebote, para no recargar la página).
  const easeOut = (k) => 1 - Math.pow(1 - k, 3);
  const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Actualiza la persona. look: -1 … 1 (hacia dónde mira mientras escribes). */
  GR.setPersona = (svg, mood = 'idle', look = 0) => {
    if (!svg) return;
    svg.setAttribute('class', `persona p-${mood}`);
    svg.querySelector('.p-face').style.transform = `translateX(${Math.max(-1, Math.min(1, look)) * 6}px)`;
    const target = HANDS[mood] || HANDS.idle;
    if (svg._mood === mood && svg._pos) return;
    svg._mood = mood;
    const from = svg._pos || target;
    cancelAnimationFrame(svg._raf);
    const start = performance.now();
    const step = (now) => {
      const k = reduceMotion() ? 1 : Math.min(1, (now - start) / 220);
      const e = easeOut(k);
      svg._pos = from.map((p, i) => [p[0] + (target[i][0] - p[0]) * e, p[1] + (target[i][1] - p[1]) * e]);
      drawArm(svg, 'l', ...svg._pos[0]);
      drawArm(svg, 'r', ...svg._pos[1]);
      if (k < 1) svg._raf = requestAnimationFrame(step);
    };
    step(start);
  };

  // ── Ventana de inicio de sesión / registro ───────────────────────────
  const CAPTIONS = {
    login: '¡Hola! Soy del equipo Grinser. Te acompaño a tu cuenta.',
    register: '¡Bienvenido! Crea tu cuenta en segundos.',
    empresa: 'Acceso para el equipo de Grinser 🖨️',
    forgot: 'Tranquilo, te ayudo a recuperar tu cuenta 🔑',
    shy: 'No miro tu contraseña 🙈',
    peek: '¡Ups! Ahora sí la veo 👀',
    error: 'Algo no cuadra… revisa tus datos.',
  };
  const field = (id, label, icon, attrs, only = '') => `
    <div class="af-field"${only ? ` data-only="${only}"` : ''}>
      <label for="${id}">${label}</label>
      <div class="af-input">${GR.icon(icon, 18)}<input id="${id}" ${attrs}></div>
    </div>`;

  let ui = null;
  const st = { mode: 'login', modo: 'cliente', focus: null, showPass: false, failed: false, busy: false, onSuccess: null, lastFocus: null, resetStep: 'email', resetEmail: '' };

  function syncSeasonalAppearance() {
    if (!ui) return;
    const seasonal = GR.getActiveEvent?.();
    if (seasonal) ui.svg.dataset.event = seasonal.id; else delete ui.svg.dataset.event;
  }
  GR.subscribeEventUpdates?.(syncSeasonalAppearance);

  function build() {
    const wrap = document.createElement('div');
    wrap.className = 'auth-overlay';
    wrap.hidden = true;
    wrap.innerHTML = `
      <div class="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button type="button" class="auth-close" data-close aria-label="Cerrar">${GR.icon('x', 18)}</button>
        <aside class="auth-side" aria-hidden="true">
          <img class="auth-logo" src="${GR.assetPath('img/logo-grinser1-azul.webp')}" alt="" width="200" height="63">
          <div class="auth-stage"><div class="auth-persona">${GR.personaSVG()}</div></div>
          <p class="auth-caption"></p>
        </aside>
        <div class="auth-panel">
          <div class="auth-tabs" role="tablist" aria-label="Acceso">
            <button type="button" role="tab" data-mode="login">Iniciar sesión</button>
            <button type="button" role="tab" data-mode="register">Crear cuenta</button>
          </div>
          <div class="auth-title-row">
            <h2 id="auth-title" class="auth-title"></h2>
          </div>
          <p class="auth-sub"></p>
          <form novalidate>
            ${field('af-nombre', 'Nombre completo', 'user', 'name="nombre" autocomplete="name" maxlength="80"', 'register')}
            ${field('af-email', 'Correo', 'mail', 'name="email" type="email" autocomplete="email" placeholder="tucorreo@gmail.com" maxlength="120"')}
            ${field('af-code', 'Código de 6 dígitos', 'shield', 'name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="6" placeholder="000000"', 'forgot-code')}
            <div class="af-field" data-only="login register forgot-code">
              <div class="af-label-row">
                <label for="af-pass">Contraseña</label>
                <button type="button" class="link-btn af-forgot" data-go="forgot" data-only="login">¿Olvidaste tu contraseña?</button>
              </div>
              <div class="af-input">
                ${GR.icon('lock', 18)}
                <input id="af-pass" name="password" type="password" maxlength="64">
                <button type="button" class="af-eye" aria-pressed="false" aria-label="Mostrar contraseña">${GR.icon('eye-off', 18)}</button>
              </div>
              <span class="af-hint" data-only="register forgot-code">Entre 8 y 64 caracteres.</span>
            </div>
            ${field('af-pass2', 'Confirmar contraseña', 'lock', 'name="password2" type="password" autocomplete="new-password" maxlength="64"', 'register forgot-code')}
            <p class="err" role="alert" hidden></p>
            <button class="btn btn-primary af-submit" type="submit"><span class="af-submit-text"></span>${GR.icon('arrow-right', 17)}</button>
          </form>
          <p class="af-switch"></p>
        </div>
      </div>`;
    document.body.appendChild(wrap);

    const $ = (s) => wrap.querySelector(s);
    ui = { wrap, $, svg: $('.persona'), form: $('form'), err: $('.err'), pass: $('#af-pass'), pass2: $('#af-pass2'), email: $('#af-email'), nombre: $('#af-nombre'), code: $('#af-code'), eye: $('.af-eye') };

    wrap.querySelector('[data-close]').addEventListener('click', close);
    wrap.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => go(b.dataset.mode)));
    $('.af-forgot').addEventListener('click', () => go('forgot'));
    $('.af-switch').addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]');
      if (b) go(b.dataset.go);
      if (e.target.closest('[data-resend]')) resendCode();
    });
    ui.eye.addEventListener('click', () => { st.showPass = !st.showPass; render(); });

    wrap.querySelectorAll('input').forEach((inp) => {
      // Los campos de contraseña cuentan como «contraseña» para la persona (se tapa los ojos).
      const key = inp.id === 'af-pass2' ? 'af-pass' : inp.id;
      inp.addEventListener('focus', () => { st.focus = key; render(); });
      inp.addEventListener('blur', () => { st.focus = null; setTimeout(render, 0); });
      inp.addEventListener('input', () => {
        if (inp === ui.code) inp.value = inp.value.replace(/\D/g, '').slice(0, 6);
        st.failed = false; render();
      });
    });
    ui.form.addEventListener('submit', submit);
    wrap.addEventListener('keydown', onKey);
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const els = [...ui.wrap.querySelectorAll('button, input, a[href]')].filter((x) => !x.disabled && x.offsetParent);
    if (!els.length) return;
    if (e.shiftKey && document.activeElement === els[0]) { e.preventDefault(); els[els.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === els[els.length - 1]) { e.preventDefault(); els[0].focus(); }
  }

  function showErr(msg) { ui.err.textContent = msg; ui.err.hidden = !msg; }

  const setHTML = (el, html) => { if (el._html !== html) { el.innerHTML = html; el._html = html; } };

  function render() {
    if (!ui) return;
    const { $ } = ui;
    const reg = st.mode === 'register';
    const forgot = st.mode === 'forgot';
    const codeStep = forgot && st.resetStep === 'code';
    const empresa = !reg && st.modo === 'empresa';
    const view = forgot ? `forgot-${st.resetStep}` : st.mode;

    ui.wrap.querySelectorAll('[data-mode]').forEach((b) => { const on = b.dataset.mode === st.mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    ui.wrap.querySelectorAll('[data-only]').forEach((el) => { el.hidden = !el.dataset.only.split(' ').includes(view); });
    ui.wrap.querySelector('[data-mode="register"]').hidden = empresa;
    ui.email.readOnly = codeStep;
    $('label[for="af-pass"]').textContent = codeStep ? 'Nueva contraseña' : 'Contraseña';
    $('label[for="af-pass2"]').textContent = codeStep ? 'Confirmar nueva contraseña' : 'Confirmar contraseña';

    $('#auth-title').textContent = forgot ? 'Recuperar contraseña' : empresa ? 'Acceso empresa' : reg ? 'Crear cuenta' : 'Iniciar sesión';
    $('.auth-sub').textContent = codeStep
      ? `Te enviamos un código a ${st.resetEmail}. Revisa también la carpeta de spam; vence en 15 minutos.`
      : forgot ? 'Escribe el correo de tu cuenta y te enviaremos un código para crear una nueva contraseña.'
      : reg
      ? GR.sheetsConfigured
        ? 'Tu cuenta se guarda en este navegador. Nombre y correo se registran en la hoja; la contraseña no se comparte.'
        : 'Tu cuenta se guarda en este navegador para facilitar tus pedidos.'
      : empresa ? 'Solo para administradores: ingresa al panel de gestión de Grinser.'
      : 'Ingresa para finalizar tus pedidos.';
    $('.af-submit-text').textContent = st.busy ? 'Procesando…'
      : codeStep ? 'Cambiar contraseña' : forgot ? 'Enviar código'
      : empresa ? 'Ingresar al panel' : reg ? 'Crear cuenta' : 'Iniciar sesión';
    ui.form.querySelector('.af-submit').disabled = st.busy;
    setHTML($('.af-switch'), codeStep
      ? '¿No te llegó? <button type="button" class="link-btn" data-resend>Reenviar código</button> · <button type="button" class="link-btn" data-go="login">Volver</button>'
      : forgot ? '¿La recordaste? <button type="button" class="link-btn" data-go="login">Inicia sesión</button>'
      : empresa ? '' : reg
      ? '¿Ya tienes cuenta? <button type="button" class="link-btn" data-go="login">Inicia sesión</button>'
      : '¿No tienes cuenta? <button type="button" class="link-btn" data-go="register">Créala gratis</button>');

    ui.pass.type = ui.pass2.type = st.showPass ? 'text' : 'password';
    ui.pass.autocomplete = reg || codeStep ? 'new-password' : 'current-password';
    ui.eye.setAttribute('aria-pressed', st.showPass);
    ui.eye.setAttribute('aria-label', st.showPass ? 'Ocultar contraseña' : 'Mostrar contraseña');
    setHTML(ui.eye, GR.icon(st.showPass ? 'eye' : 'eye-off', 18));

    // La persona se tapa los ojos con la contraseña y mira el texto que escribes.
    const onPass = st.focus === 'af-pass' || (Boolean(ui.pass.value) && !st.focus);
    const mood = st.failed ? 'error' : onPass ? (st.showPass ? 'peek' : 'shy') : 'idle';
    const typed = st.focus === 'af-email' ? ui.email.value : st.focus === 'af-nombre' ? ui.nombre.value
      : st.focus === 'af-code' ? ui.code.value : null;
    const look = typed == null ? 0 : Math.min(typed.length, 28) / 14 - 1;
    GR.setPersona(ui.svg, mood, look);
    $('.auth-caption').textContent = mood === 'idle' ? CAPTIONS[forgot ? 'forgot' : empresa ? 'empresa' : st.mode] : CAPTIONS[mood];
  }

  function go(mode) {
    st.mode = mode; st.showPass = false; st.failed = false;
    st.resetStep = 'email'; st.resetEmail = '';
    ui.pass.value = ''; ui.pass2.value = ''; ui.code.value = '';
    showErr(''); render();
    setTimeout(() => (st.mode === 'register' ? ui.nombre : ui.email).focus(), 30);
  }

  async function submit(e) {
    e.preventDefault();
    if (st.busy) return;
    showErr(''); st.failed = false;
    const reg = st.mode === 'register';
    const fail = (msg, el) => { showErr(msg); st.failed = true; render(); el?.focus(); };
    if (st.mode === 'forgot') return submitForgot(fail);
    if (reg && ui.nombre.value.trim().length < 3) return fail('Escribe tu nombre completo.', ui.nombre);
    if (!EMAIL_RE.test(ui.email.value.trim())) return fail('Escribe un correo válido.', ui.email);
    if (!ui.pass.value) return fail('Escribe tu contraseña.', ui.pass);
    if (reg && ui.pass.value.length < 8) return fail('La contraseña debe tener al menos 8 caracteres.', ui.pass);
    if (reg && ui.pass.value !== ui.pass2.value) return fail('Las contraseñas no coinciden.', ui.pass2);

    st.busy = true; render();
    try {
      const u = reg
        ? await GR.register({ nombre: ui.nombre.value, email: ui.email.value, telefono: '', password: ui.pass.value })
        : await GR.login(ui.email.value, ui.pass.value, st.modo);
      finish(u, reg ? `¡Cuenta creada! Hola, ${u.nombre.split(' ')[0]}.` : `¡Hola, ${u.nombre.split(' ')[0]}!`);
    } catch (ex) {
      st.busy = false;
      fail(ex.message);
    }
  }

  function finish(u, message) {
    const cb = st.onSuccess;
    st.busy = false;
    close();
    GR.toast(message);
    // El administrador y el contador van al panel; el cliente se queda en la tienda.
    if (GR.panelRole(u) && !/\/admin(\.html)?$/.test(location.pathname)) { location.href = GR.pagePath('admin.html'); return; }
    cb?.(u);
  }

  // Olvidé mi contraseña: 1) correo → código por correo; 2) código + nueva contraseña.
  async function submitForgot(fail) {
    if (st.resetStep === 'email') {
      if (!EMAIL_RE.test(ui.email.value.trim())) return fail('Escribe un correo válido.', ui.email);
      st.busy = true; render();
      try {
        st.resetEmail = await GR.requestPasswordReset(ui.email.value);
        st.busy = false; st.resetStep = 'code';
        render();
        setTimeout(() => ui.code.focus(), 30);
      } catch (ex) {
        st.busy = false;
        fail(ex.message);
      }
      return;
    }
    if (!/^\d{6}$/.test(ui.code.value)) return fail('Escribe el código de 6 dígitos que te enviamos.', ui.code);
    if (ui.pass.value.length < 8) return fail('La contraseña debe tener al menos 8 caracteres.', ui.pass);
    if (ui.pass.value !== ui.pass2.value) return fail('Las contraseñas no coinciden.', ui.pass2);
    st.busy = true; render();
    try {
      const u = await GR.resetPassword(st.resetEmail, ui.code.value, ui.pass.value, st.modo);
      finish(u, `Contraseña actualizada. ¡Hola, ${u.nombre.split(' ')[0]}!`);
    } catch (ex) {
      st.busy = false;
      fail(ex.message, /código/i.test(ex.message) ? ui.code : null);
    }
  }

  async function resendCode() {
    if (st.busy || !st.resetEmail) return;
    showErr(''); st.busy = true; render();
    try {
      await GR.requestPasswordReset(st.resetEmail);
      ui.code.value = '';
      GR.toast('Te enviamos un nuevo código.');
    } catch (ex) {
      showErr(ex.message);
    }
    st.busy = false; render();
    ui.code.focus();
  }

  function close() {
    if (!ui || ui.wrap.hidden) return;
    ui.wrap.hidden = true;
    document.body.classList.remove('no-scroll');
    // Al cerrar no se conserva la contraseña.
    ui.pass.value = ''; ui.pass2.value = ''; ui.code.value = '';
    st.showPass = false; st.failed = false; st.focus = null; st.onSuccess = null;
    st.lastFocus?.focus?.({ preventScroll: true });
  }

  /** Abre la ventana. opts: { modo: 'cliente' | 'empresa', onSuccess(user) } */
  GR.openAuth = (mode = 'login', opts = {}) => {
    if (!ui) build();
    st.lastFocus = document.activeElement;
    st.modo = opts.modo || 'cliente';
    st.onSuccess = opts.onSuccess || null;
    // Accesorios del personaje según el evento activo (gorro, escarapela o lentes).
    syncSeasonalAppearance();
    ui.wrap.hidden = false;
    document.body.classList.add('no-scroll');
    go(mode);
  };
  GR.closeAuth = close;
})();
