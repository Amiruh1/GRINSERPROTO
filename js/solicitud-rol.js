'use strict';
// Grinser · «Trabaja con nosotros»: formularios para postular como técnico o distribuidor.
// Se agrega al pie de página de la tienda. Para postular hay que iniciar sesión: la solicitud queda ligada a la
// cuenta que recibirá el rol. Llega por correo (google-apps-script/SolicitudesRol.gs) y el administrador la acepta
// en el panel («Usuarios y roles» → Solicitudes): la cuenta pasa al rol y ve los precios especiales al instante.
(function () {
  const GR = window.GR;
  const ROLES = {
    tecnico: { titulo: 'Postula como técnico', icono: 'wrench', resumen: 'Para técnicos de fotocopiadoras, impresoras y plotters que compran repuestos y tóner.' },
    distribuidor: { titulo: 'Postula como distribuidor', icono: 'truck', resumen: 'Para empresas con RUC que revenden equipos, tóner y repuestos.' },
  };
  const ESPECIALIDADES = ['Fotocopiadoras', 'Impresoras', 'Plotters'];
  const MARCAS = ['Ricoh', 'Canon', 'Konica Minolta', 'Kyocera', 'HP', 'Otras'];
  const opciones = (name, list) => list.map((item) => `<label><input type="checkbox" name="${name}" value="${GR.esc(item)}"> ${GR.esc(item)}</label>`).join('');
  const select = (name, list, placeholder) => `<select name="${name}" required><option value="">${placeholder}</option>${list.map((item) => `<option>${GR.esc(item)}</option>`).join('')}</select>`;
  const randomId = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

  function footerBlock() {
    const grid = document.querySelector('.footer-grid');
    if (!grid || document.querySelector('.footer-join')) return;
    grid.insertAdjacentHTML('afterend', `
      <div class="wrap"><section class="footer-join" aria-labelledby="footer-join-title">
        <div class="footer-join-copy">
          <h2 id="footer-join-title">Trabaja con nosotros</h2>
          <p>¿Eres técnico o distribuidor? Postula y, al ser aceptado, verás precios especiales en todo el catálogo.</p>
        </div>
        <div class="footer-join-actions">
          <button type="button" class="footer-join-btn" data-solicitar-rol="tecnico">${GR.icon('wrench', 18)} Soy técnico</button>
          <button type="button" class="footer-join-btn" data-solicitar-rol="distribuidor">${GR.icon('truck', 18)} Soy distribuidor</button>
        </div>
      </section></div>`);
  }

  function camposDe(rol) {
    if (rol === 'tecnico') {
      return `
        <fieldset class="l-choice span-2"><legend>Especialidad *</legend>${opciones('especialidad', ESPECIALIDADES)}</fieldset>
        <fieldset class="l-choice span-2"><legend>Marcas que atiendes</legend>${opciones('marcas', MARCAS)}</fieldset>
        <label>Años de experiencia *${select('experiencia', ['Menos de 1 año', '1 a 3 años', '3 a 5 años', '5 a 10 años', 'Más de 10 años'], 'Elige…')}</label>
        <label>¿Tienes taller propio?<select name="taller"><option value="">Elige…</option><option>Sí</option><option>No</option></select></label>
        <label class="span-2">Empresa o taller (opcional)<input name="empresa" maxlength="150" autocomplete="organization"></label>`;
    }
    return `
      <label class="span-2">Razón social *<input name="empresa" required minlength="3" maxlength="150" autocomplete="organization"></label>
      <label>Giro del negocio *${select('giro', ['Venta de equipos y suministros', 'Servicio técnico', 'Centro de copiado / librería', 'Otro'], 'Elige…')}</label>
      <label>Compra mensual estimada${select('compra', ['Hasta S/ 2,000', 'S/ 2,000 a 5,000', 'S/ 5,000 a 15,000', 'Más de S/ 15,000'], 'Elige…').replace(' required', '')}</label>
      <label class="span-2">Zona donde distribuirías *<input name="zona" required minlength="3" maxlength="150" placeholder="Ej. Lima norte, Arequipa, Trujillo…"></label>
      <label class="span-2">Página web o redes (opcional)<input name="web" maxlength="200" placeholder="https://…"></label>`;
  }

  function dialog() {
    let dlg = document.querySelector('#rol-dialog');
    if (dlg) return dlg;
    document.body.insertAdjacentHTML('beforeend', `
      <dialog class="dlg rol-dlg" id="rol-dialog" aria-labelledby="rol-title">
        <form id="rol-form" novalidate>
          <div class="dlg-head"><h2 id="rol-title"></h2><button type="button" class="icon-btn" data-rol-close aria-label="Cerrar">${GR.icon('x', 18)}</button></div>
          <div class="dlg-body">
            <p class="rol-intro" id="rol-intro"></p>
            <p class="err rol-err" id="rol-err" role="alert" hidden></p>
            <div class="form-grid">
              <label class="span-2">Nombre completo *<input name="nombre" required minlength="3" maxlength="150" autocomplete="name"></label>
              <label>DNI o RUC *<input name="documento" required inputmode="numeric" maxlength="11" pattern="\\d{8}|\\d{11}" autocomplete="off"></label>
              <label>Teléfono / WhatsApp *<input name="telefono" required type="tel" maxlength="20" autocomplete="tel"></label>
              <label>Correo de tu cuenta<input name="email" type="email" readonly></label>
              <label>Ciudad o departamento *<input name="ciudad" required minlength="2" maxlength="100" autocomplete="address-level2"></label>
              <div class="span-2 form-grid rol-extra" id="rol-extra"></div>
              <label class="span-2">Mensaje (opcional)<textarea name="mensaje" rows="3" maxlength="1000" placeholder="Cuéntanos algo más sobre ti o tu negocio"></textarea></label>
              <input type="text" name="website" tabindex="-1" autocomplete="off" class="sr-only" aria-hidden="true">
            </div>
          </div>
          <div class="dlg-foot">
            <button type="button" class="btn" data-rol-close>Cancelar</button>
            <button type="submit" class="btn btn-primary" id="rol-send">${GR.icon('check', 16)} Enviar solicitud</button>
          </div>
        </form>
      </dialog>`);
    dlg = document.querySelector('#rol-dialog');
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-rol-close]')) dlg.close(); });
    dlg.querySelector('#rol-form').addEventListener('submit', enviar);
    return dlg;
  }

  function abrir(rol) {
    const user = GR.currentUser();
    if (!user) {
      GR.toast('Inicia sesión o crea tu cuenta para postular.', 'error');
      GR.openAuth('login', { onSuccess: () => abrir(rol) });
      return;
    }
    if (user.rol === rol) return GR.toast(`Tu cuenta ya es de ${GR.ROLES[rol].toLowerCase()}.`);
    if (user.rol !== 'cliente') return GR.toast(`Tu cuenta es de ${GR.ROLES[user.rol].toLowerCase()}. Para cambiarla, escríbenos.`, 'error');
    const dlg = dialog();
    const form = dlg.querySelector('#rol-form');
    form.reset();
    form.dataset.rol = rol;
    form.dataset.envio = randomId();
    dlg.querySelector('#rol-title').innerHTML = `${GR.icon(ROLES[rol].icono, 20)} ${ROLES[rol].titulo}`;
    dlg.querySelector('#rol-intro').textContent = `${ROLES[rol].resumen} Revisaremos tu solicitud y te avisaremos por correo. Al ser aceptado, verás los precios especiales con esta misma cuenta.`;
    dlg.querySelector('#rol-extra').innerHTML = camposDe(rol);
    dlg.querySelector('#rol-err').hidden = true;
    form.elements.nombre.value = user.nombre || '';
    form.elements.email.value = user.email || '';
    form.elements.telefono.value = user.telefono || '';
    form.elements.documento.placeholder = rol === 'distribuidor' ? 'RUC de 11 dígitos' : 'DNI o RUC';
    dlg.showModal();
  }

  function leer(form) {
    const f = form.elements;
    const marcados = (name) => [...form.querySelectorAll(`input[name="${name}"]:checked`)].map((input) => input.value);
    const rol = form.dataset.rol;
    const data = {
      rol, nombre: f.nombre.value.trim(), documento: f.documento.value.replace(/\D/g, ''), telefono: f.telefono.value.trim(),
      email: f.email.value.trim(), ciudad: f.ciudad.value.trim(), empresa: (f.empresa?.value || '').trim(), mensaje: f.mensaje.value.trim(),
    };
    if (data.nombre.length < 3) throw [f.nombre, 'Escribe tu nombre completo.'];
    if (!/^(\d{8}|\d{11})$/.test(data.documento)) throw [f.documento, 'Escribe tu DNI (8 dígitos) o RUC (11 dígitos).'];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) throw [f.email, 'Escribe un correo válido: ahí te responderemos.'];
    data.email = data.email.toLowerCase();
    if (!/^\+?[\d ]{7,19}$/.test(data.telefono)) throw [f.telefono, 'Escribe un teléfono válido.'];
    if (data.ciudad.length < 2) throw [f.ciudad, 'Escribe tu ciudad o departamento.'];
    if (rol === 'tecnico') {
      Object.assign(data, { especialidad: marcados('especialidad'), marcas: marcados('marcas'), experiencia: f.experiencia.value, taller: f.taller.value });
      if (!data.especialidad.length) throw [form.querySelector('input[name="especialidad"]'), 'Elige al menos una especialidad.'];
      if (!data.experiencia) throw [f.experiencia, 'Indica tus años de experiencia.'];
    } else {
      Object.assign(data, { giro: f.giro.value, compra: f.compra.value, zona: f.zona.value.trim(), web: f.web.value.trim() });
      if (data.documento.length !== 11) throw [f.documento, 'Para ser distribuidor necesitamos el RUC (11 dígitos).'];
      if (data.empresa.length < 3) throw [f.empresa, 'Escribe la razón social.'];
      if (!data.giro) throw [f.giro, 'Indica el giro del negocio.'];
      if (data.zona.length < 3) throw [f.zona, 'Indica la zona donde distribuirías.'];
    }
    return data;
  }

  async function enviar(e) {
    e.preventDefault();
    const form = e.target;
    const err = form.querySelector('#rol-err');
    const send = form.querySelector('#rol-send');
    let data;
    try {
      data = leer(form);
    } catch ([field, message]) {
      err.textContent = message; err.hidden = false;
      field?.focus({ preventScroll: true });
      err.scrollIntoView({ block: 'nearest' });
      return;
    }
    err.hidden = true;
    send.disabled = true;
    try {
      if (GR.sheetsConfigured) {
        await GR.solicitarRol(data, form.dataset.envio, form.elements.website.value);
      } else {
        // Sin Google Sheets: la solicitud queda en este navegador y el panel la muestra igual.
        const list = GR.read('solicitudes_rol', []);
        list.unshift({ ...data, id: `SR-${Date.now()}`, fecha: new Date().toLocaleString('es-PE'), estado: 'pendiente' });
        GR.write('solicitudes_rol', list);
      }
      document.querySelector('#rol-dialog').close();
      GR.toast('¡Solicitud enviada! Te avisaremos por correo cuando la revisemos.');
    } catch (error) {
      err.textContent = `No se pudo enviar la solicitud: ${error.message}`;
      err.hidden = false;
    } finally {
      send.disabled = false;
    }
  }

  const init = () => {
    footerBlock();
    document.addEventListener('click', (e) => {
      const button = e.target.closest('[data-solicitar-rol]');
      if (button) abrir(button.dataset.solicitarRol);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
