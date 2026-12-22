'use strict';
// Grinser · panel: solicitudes para ser técnico o distribuidor («Usuarios y roles» → Solicitudes).
// Llegan desde el pie de página de la tienda (js/solicitud-rol.js). Aceptar cambia el rol de la cuenta con
// ese correo (así ve los precios de técnico o distribuidor) y le avisa por correo; rechazar solo le avisa.
(function () {
  const GR = window.GR;
  const $ = (s) => document.querySelector(s);
  const NOMBRE = { tecnico: 'Técnico', distribuidor: 'Distribuidor' };
  let solicitudes = [];
  let cargadas = false;
  let verResueltas = false;
  let ocupado = false;

  const ESTADO = { aceptada: 'Aceptada', rechazada: 'Rechazada' };
  const mismoCorreo = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  const detalleDe = (s) => {
    const d = s.detalle || {};
    const filas = s.rol === 'tecnico'
      ? [['Especialidad', (d.especialidad || []).join(', ')], ['Marcas', (d.marcas || []).join(', ')], ['Experiencia', d.experiencia], ['Taller propio', d.taller]]
      : [['Giro', d.giro], ['Zona', d.zona], ['Compra mensual', d.compra], ['Web o redes', d.web]];
    return filas.filter(([, v]) => v).map(([k, v]) => `<span><em>${k}:</em> ${GR.esc(v)}</span>`).join('');
  };

  function render() {
    const box = $('#u-requests');
    if (!box) return;
    const pendientes = solicitudes.filter((s) => s.estado === 'pendiente');
    const resueltas = solicitudes.filter((s) => s.estado !== 'pendiente');
    const lista = verResueltas ? solicitudes : pendientes;
    box.innerHTML = `
      <div class="rq-head">
        <h3>${GR.icon('users', 18)} Solicitudes de técnicos y distribuidores ${pendientes.length ? `<b class="rq-count">${pendientes.length}</b>` : ''}</h3>
        <div class="rq-tools">
          ${resueltas.length ? `<button type="button" class="link-btn" data-rq-toggle>${verResueltas ? 'Ver solo pendientes' : `Ver también resueltas (${resueltas.length})`}</button>` : ''}
          <button type="button" class="btn btn-sm" data-rq-refresh>${GR.icon('refresh', 15)} Actualizar</button>
        </div>
      </div>
      ${!cargadas ? '<p class="muted rq-empty">Cargando solicitudes…</p>'
        : !lista.length ? '<p class="muted rq-empty">No hay solicitudes pendientes. Llegan desde «Trabaja con nosotros», en el pie de página de la tienda.</p>'
          : `<ul class="rq-list">${lista.map((s) => `
            <li class="rq-item rq-${GR.esc(s.estado)}">
              <div class="rq-main">
                <div class="rq-title"><span class="pill rq-rol">${NOMBRE[s.rol] || GR.esc(s.rol)}</span><b>${GR.esc(s.nombre)}</b>${s.empresa ? `<span class="muted">· ${GR.esc(s.empresa)}</span>` : ''}</div>
                <div class="rq-data">
                  <span><em>Correo:</em> ${GR.esc(s.email)}</span><span><em>Tel.:</em> ${GR.esc(s.telefono)}</span>
                  <span><em>DNI/RUC:</em> ${GR.esc(s.documento)}</span><span><em>Ciudad:</em> ${GR.esc(s.ciudad)}</span>${detalleDe(s)}
                </div>
                ${s.mensaje ? `<p class="rq-msg">${GR.esc(s.mensaje)}</p>` : ''}
                <small class="muted">${GR.esc(s.fecha)}${s.resuelto ? ` · ${ESTADO[s.estado] || GR.esc(s.estado)} el ${GR.esc(s.resuelto)}` : ''}${s.nota ? ` · Nota: ${GR.esc(s.nota)}` : ''}</small>
              </div>
              <div class="rq-actions">${s.estado === 'pendiente' ? `
                <button type="button" class="btn btn-primary btn-sm" data-rq-accept="${GR.esc(s.id)}" ${ocupado ? 'disabled' : ''}>${GR.icon('check', 15)} Aceptar</button>
                <button type="button" class="btn btn-sm" data-rq-reject="${GR.esc(s.id)}" ${ocupado ? 'disabled' : ''}>Rechazar</button>`
                : `<span class="pill ${s.estado === 'aceptada' ? 'ok' : ''}">${ESTADO[s.estado] || GR.esc(s.estado)}</span>`}
              </div>
            </li>`).join('')}</ul>`}`;
  }

  async function cargar() {
    try {
      if (GR.sheetsConfigured) {
        const result = await GR.listarSolicitudesRol(GR.adminKey('consultar las solicitudes'));
        if (!result.data || !Array.isArray(result.data.solicitudes)) throw new Error('Google Sheets devolvió una lista no válida.');
        solicitudes = result.data.solicitudes;
      } else {
        solicitudes = GR.read('solicitudes_rol', []);
      }
      cargadas = true;
    } catch (error) {
      if (/no reconocida/i.test(error.message)) {
        cargadas = true;
        solicitudes = [];
        GR.toast('Falta instalar SolicitudesRol.gs en Google Apps Script (instrucciones al inicio del archivo).', 'error');
      } else {
        GR.forgetAdminKey?.();
        GR.toast(`No se pudieron cargar las solicitudes: ${error.message}`, 'error');
      }
    }
    render();
  }

  async function resolver(s, estado, nota = '') {
    if (GR.sheetsConfigured) {
      const result = await GR.resolverSolicitudRol(GR.adminKey('responder la solicitud'), s.id, estado, nota);
      const actual = result.data && result.data.solicitud;
      solicitudes = solicitudes.map((item) => (item.id === s.id ? { ...item, ...(actual || { estado }) } : item));
    } else {
      solicitudes = solicitudes.map((item) => (item.id === s.id ? { ...item, estado, nota, resuelto: new Date().toLocaleString('es-PE') } : item));
      GR.write('solicitudes_rol', solicitudes);
    }
  }

  async function aceptar(id) {
    const s = solicitudes.find((item) => item.id === id);
    if (!s) return;
    const users = await GR.adminUsers.all();
    const cuenta = users.find((u) => mismoCorreo(u.email, s.email));
    if (!cuenta) {
      // Para postular hay que iniciar sesión, así que esto solo pasa si la cuenta se borró después.
      GR.toast(`Ya no existe una cuenta con el correo ${s.email}. Pídele que se registre y vuelva a postular, o rechaza la solicitud.`, 'error');
      return;
    }
    if (cuenta.rol === 'admin' || cuenta.rol === 'contador') {
      GR.toast(`La cuenta ${s.email} es de ${GR.ROLES[cuenta.rol].toLowerCase()}: cambia su rol a mano si corresponde.`, 'error');
      return;
    }
    if (!confirm(`¿Aceptar a ${s.nombre} como ${NOMBRE[s.rol].toLowerCase()}?\n\nSu cuenta (${s.email}) verá los precios de ${NOMBRE[s.rol].toLowerCase()} y le avisaremos por correo.`)) return;
    ocupado = true; render();
    try {
      if (cuenta.rol !== s.rol) {
        const ok = await GR.adminUsers.update(cuenta.id, { rol: s.rol });
        if (!ok) return;
      }
      await resolver(s, 'aceptada');
      GR.toast(`${s.nombre} ahora es ${NOMBRE[s.rol].toLowerCase()}.`);
    } catch (error) {
      GR.toast(`El rol se cambió, pero no se pudo marcar la solicitud: ${error.message}`, 'error');
    } finally {
      ocupado = false; render();
    }
  }

  async function rechazar(id) {
    const s = solicitudes.find((item) => item.id === id);
    if (!s) return;
    const nota = prompt(`Rechazar la solicitud de ${s.nombre}.\n\nMotivo para el correo (opcional):`, '');
    if (nota == null) return;
    ocupado = true; render();
    try {
      await resolver(s, 'rechazada', nota.trim());
      GR.toast('Solicitud rechazada. Le avisamos por correo.');
    } catch (error) {
      GR.toast(`No se pudo rechazar la solicitud: ${error.message}`, 'error');
    } finally {
      ocupado = false; render();
    }
  }

  document.addEventListener('grinser:tab', (e) => { if (e.detail && e.detail.tab === 'usuarios') cargar(); });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || !t.closest('#u-requests')) return;
    if (t.hasAttribute('data-rq-refresh')) cargar();
    if (t.hasAttribute('data-rq-toggle')) { verResueltas = !verResueltas; render(); }
    if (t.dataset.rqAccept) aceptar(t.dataset.rqAccept);
    if (t.dataset.rqReject) rechazar(t.dataset.rqReject);
  });
})();
