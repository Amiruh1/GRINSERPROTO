'use strict';
// Grinser · Libro de Reclamaciones virtual. Registra la hoja con el Apps Script
// (google-apps-script/LibroReclamaciones.gs) y muestra la constancia para imprimir.
(function () {
  const GR = window.GR;
  const form = document.querySelector('#lr-form');
  const receipt = document.querySelector('#lr-ok');
  const errorBox = document.querySelector('#lr-error');
  const submit = form.querySelector('[type="submit"]');
  const el = form.elements;
  const DOCS = { DNI: /^\d{8}$/, CE: /^[A-Z0-9]{8,12}$/i, Pasaporte: /^[A-Z0-9]{6,12}$/i, RUC: /^\d{11}$/ };
  // Identifica este formulario: si se reintenta el envío, el servidor no crea otra hoja.
  const envio = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

  const syncMinor = () => {
    const minor = el.menor_edad.checked;
    document.querySelector('#lr-apoderado').hidden = !minor;
    [el.apoderado, el.apoderado_documento].forEach((input) => { input.required = minor; input.disabled = !minor; });
  };
  const checkDocument = () => {
    const value = el.documento_numero.value.trim();
    const valid = !value || DOCS[el.documento_tipo.value].test(value);
    el.documento_numero.setCustomValidity(valid ? '' : 'El número no corresponde al tipo de documento.');
  };
  el.menor_edad.addEventListener('change', syncMinor);
  el.documento_tipo.addEventListener('change', checkDocument);
  el.documento_numero.addEventListener('input', checkDocument);
  syncMinor();
  checkDocument();

  const showReceipt = (data, result) => {
    const type = data.tipo.toLowerCase();
    const rows = [
      ['Fecha', result.fecha],
      ['Tipo', data.tipo],
      ['Consumidor', data.nombre],
      ['Documento', `${data.documento_tipo} ${data.documento_numero}`],
      ['Domicilio', data.domicilio],
      ['Teléfono', data.telefono],
      ['Correo', data.email],
      ...(data.menor_edad ? [['Padre, madre o apoderado', `${data.apoderado} (${data.apoderado_documento})`]] : []),
      ['Bien contratado', `${data.bien_tipo}: ${data.bien_descripcion}`],
      ['Monto reclamado', data.monto === '' ? 'No indicado' : GR.money(Number(data.monto))],
      ['Pedido o comprobante', data.pedido || 'No indicado'],
      ['Detalle', data.detalle],
      ['Pedido del consumidor', data.solicitud],
    ];
    receipt.innerHTML = `
      <h2 tabindex="-1">Hoja de reclamación ${GR.esc(result.numero)}</h2>
      <p>${GR.esc(GR.EMPRESA.razonSocial)} · RUC ${GR.esc(GR.EMPRESA.ruc)}<br>${GR.esc(GR.EMPRESA.direccion)}</p>
      <p class="lr-note">${result.correo
        ? `Registramos tu ${type} y enviamos una copia a ${GR.esc(data.email)}.`
        : `Registramos tu ${type}. No pudimos confirmar el envío de la copia por correo: imprime o guarda esta constancia.`}
        Te responderemos en un plazo máximo de 15 días hábiles.</p>
      <dl class="lr-data">${rows.map(([name, value]) => `<div><dt>${GR.esc(name)}</dt><dd>${GR.esc(value)}</dd></div>`).join('')}</dl>
      <button type="button" class="btn btn-primary lr-print">Imprimir o guardar en PDF</button>`;
    form.hidden = true;
    receipt.hidden = false;
    receipt.querySelector('.lr-print').addEventListener('click', () => window.print());
    receipt.querySelector('h2').focus();
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    errorBox.hidden = true;
    const data = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    const { website } = data;
    delete data.website;
    delete data.conforme;
    data.menor_edad = el.menor_edad.checked;
    submit.disabled = true;
    submit.textContent = 'Registrando…';
    try {
      const result = await GR.registrarReclamo(data, envio, website);
      if (!result.data?.numero) throw new Error('No recibimos el número de la hoja.');
      showReceipt(data, result.data);
    } catch (error) {
      errorBox.textContent = `No se pudo registrar la hoja. ${error.message} Tus datos siguen en el formulario: vuelve a intentarlo o escríbenos a ${GR.EMPRESA.correo}.`;
      errorBox.hidden = false;
      errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } finally {
      submit.disabled = false;
      submit.textContent = 'Enviar hoja de reclamación';
    }
  });
})();
