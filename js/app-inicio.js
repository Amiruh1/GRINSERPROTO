'use strict';
// Grinser · pantalla de entrada de la app (app.html): inicio de sesión, registro y recuperar contraseña.
// Usa las mismas cuentas que la web (GR.login, GR.register, GR.requestPasswordReset y GR.resetPassword de auth.js).
(function () {
  const GR = window.GR;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  // app-entrada.js no vuelve a mostrar esta pantalla en la misma sesión de la app.
  try { sessionStorage.setItem('grinser_app_entrada', '1'); } catch {}

  const destino = (user) => (GR.panelRole(user) ? '/paginas_html/admin' : '/');

  // Si ya hay una sesión abierta, se entra directo a la tienda.
  const actual = GR.currentUser();
  if (actual) { location.replace(destino(actual)); return; }

  const $ = (s) => document.querySelector(s);
  const ui = {
    form: $('.ap-form'), err: $('.ap-form .err'), submit: $('.ap-submit'),
    nombre: $('#ap-nombre'), email: $('#ap-email'), code: $('#ap-code'),
    pass: $('#ap-pass'), pass2: $('#ap-pass2'), eye: $('.af-eye'),
  };
  const st = { mode: new URLSearchParams(location.search).get('modo') === 'registro' ? 'register' : 'login', step: 'email', resetEmail: '', showPass: false, busy: false };

  function render() {
    const reg = st.mode === 'register';
    const forgot = st.mode === 'forgot';
    const codeStep = forgot && st.step === 'code';
    const view = forgot ? `forgot-${st.step}` : st.mode;

    document.querySelectorAll('[data-mode]').forEach((b) => {
      const on = b.dataset.mode === st.mode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on);
    });
    $('.ap-tabs').hidden = forgot;
    document.querySelectorAll('[data-only]').forEach((el) => { el.hidden = !el.dataset.only.split(' ').includes(view); });

    $('#ap-title').textContent = forgot ? 'Recuperar contraseña' : reg ? 'Crea tu cuenta' : '¡Hola de nuevo!';
    $('.ap-sub').textContent = codeStep
      ? `Te enviamos un código a ${st.resetEmail}. Revisa también spam; vence en 15 minutos.`
      : forgot ? 'Escribe el correo de tu cuenta y te enviaremos un código.'
      : reg ? 'Compra más rápido y sigue tus pedidos.'
      : 'Ingresa para ver tus pedidos y comprar más rápido.';
    $('.ap-submit-text').textContent = st.busy ? 'Procesando…'
      : codeStep ? 'Cambiar contraseña' : forgot ? 'Enviar código'
      : reg ? 'Crear cuenta' : 'Ingresar';
    ui.submit.disabled = st.busy;
    ui.email.readOnly = codeStep;
    $('label[for="ap-pass"]').textContent = codeStep ? 'Nueva contraseña' : 'Contraseña';

    $('.ap-switch').innerHTML = codeStep
      ? '¿No te llegó? <button type="button" class="link-btn" data-resend>Reenviar código</button> · <button type="button" class="link-btn" data-go="login">Volver</button>'
      : forgot ? '¿La recordaste? <button type="button" class="link-btn" data-go="login">Inicia sesión</button>'
      : reg ? '¿Ya tienes cuenta? <button type="button" class="link-btn" data-go="login">Inicia sesión</button>'
      : '¿Eres nuevo? <button type="button" class="link-btn" data-go="register">Crea tu cuenta gratis</button>';

    ui.pass.type = ui.pass2.type = st.showPass ? 'text' : 'password';
    ui.pass.autocomplete = reg || codeStep ? 'new-password' : 'current-password';
    ui.eye.setAttribute('aria-pressed', st.showPass);
    ui.eye.setAttribute('aria-label', st.showPass ? 'Ocultar contraseña' : 'Mostrar contraseña');
    ui.eye.innerHTML = GR.icon(st.showPass ? 'eye' : 'eye-off', 18);
  }

  const showErr = (msg) => { ui.err.textContent = msg || ''; ui.err.hidden = !msg; };
  const fail = (msg, el) => { showErr(msg); el?.focus(); };

  function go(mode) {
    st.mode = mode; st.step = 'email'; st.resetEmail = ''; st.showPass = false;
    ui.pass.value = ''; ui.pass2.value = ''; ui.code.value = '';
    showErr(''); render();
  }

  function finish(user, message) {
    GR.toast(message);
    setTimeout(() => location.replace(destino(user)), 500);
  }

  async function submit(e) {
    e.preventDefault();
    if (st.busy) return;
    showErr('');
    if (st.mode === 'forgot') return submitForgot();
    const reg = st.mode === 'register';
    if (reg && ui.nombre.value.trim().length < 3) return fail('Escribe tu nombre completo.', ui.nombre);
    if (!EMAIL_RE.test(ui.email.value.trim())) return fail('Escribe un correo válido.', ui.email);
    if (!ui.pass.value) return fail('Escribe tu contraseña.', ui.pass);
    if (reg && ui.pass.value.length < 8) return fail('La contraseña debe tener al menos 8 caracteres.', ui.pass);
    if (reg && ui.pass.value !== ui.pass2.value) return fail('Las contraseñas no coinciden.', ui.pass2);

    st.busy = true; render();
    try {
      const u = reg
        ? await GR.register({ nombre: ui.nombre.value, email: ui.email.value, telefono: '', password: ui.pass.value })
        : await GR.login(ui.email.value, ui.pass.value);
      finish(u, reg ? `¡Cuenta creada! Hola, ${u.nombre.split(' ')[0]}.` : `¡Hola, ${u.nombre.split(' ')[0]}!`);
    } catch (ex) {
      st.busy = false; render();
      fail(ex.message);
    }
  }

  async function submitForgot() {
    if (st.step === 'email') {
      if (!EMAIL_RE.test(ui.email.value.trim())) return fail('Escribe un correo válido.', ui.email);
      st.busy = true; render();
      try {
        st.resetEmail = await GR.requestPasswordReset(ui.email.value);
        st.step = 'code';
      } catch (ex) {
        showErr(ex.message);
      }
      st.busy = false; render();
      if (st.step === 'code') ui.code.focus();
      return;
    }
    if (!/^\d{6}$/.test(ui.code.value)) return fail('Escribe el código de 6 dígitos que te enviamos.', ui.code);
    if (ui.pass.value.length < 8) return fail('La contraseña debe tener al menos 8 caracteres.', ui.pass);
    if (ui.pass.value !== ui.pass2.value) return fail('Las contraseñas no coinciden.', ui.pass2);
    st.busy = true; render();
    try {
      const u = await GR.resetPassword(st.resetEmail, ui.code.value, ui.pass.value);
      finish(u, `Contraseña actualizada. ¡Hola, ${u.nombre.split(' ')[0]}!`);
    } catch (ex) {
      st.busy = false; render();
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
  }

  document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => go(b.dataset.mode)));
  $('.ap-forgot').addEventListener('click', () => go('forgot'));
  $('.ap-switch').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) go(b.dataset.go);
    if (e.target.closest('[data-resend]')) resendCode();
  });
  ui.eye.addEventListener('click', () => { st.showPass = !st.showPass; render(); });
  ui.code.addEventListener('input', () => { ui.code.value = ui.code.value.replace(/\D/g, '').slice(0, 6); });
  ui.form.addEventListener('input', () => showErr(''));
  ui.form.addEventListener('submit', submit);

  GR.paintIcons();
  render();
  document.body.classList.add('is-ready');
})();
