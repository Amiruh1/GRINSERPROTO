'use strict';
// Grinser · panel de empresa: kit de tóner en boletas, facturas y boletas simples.
// Al completar los 4 colores del mismo modelo se agrupan en una sola línea («KIT TONER GPR58») por la suma
// de sus precios, sin descuento; con «Por separado» vuelve cada color a su línea.
// Al elegir una opción el aviso desaparece; vuelve a salir si se quitan todos los tóneres de ese modelo y se agregan de nuevo.
// La línea del kit lleva productId «KIT:id|id|id|id»: productStockChanges_ de Code.gs descuenta cada color.
(function () {
  const GR = window.GR;
  const $ = (s) => document.querySelector(s);
  const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const plain = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const COLORS = {
    negro: /\b(negro|negra|black|bk)\b/g, cian: /\b(cian|cyan)\b/g,
    magenta: /\bmagenta\b/g, amarillo: /\b(amarillo|amarilla|yellow)\b/g,
  };
  const colorIn = (text) => Object.keys(COLORS).find((color) => plain(text).search(COLORS[color]) >= 0);

  /** { key, modelo, color } de un tóner, o null. El modelo es el nombre sin el color. */
  GR.tonerModelo = (product) => {
    if (!product || product.categoria !== 'toner') return null;
    const spec = GR.specsOf(product).find((s) => plain(s.nombre) === 'color');
    const color = colorIn(spec && spec.valor) || colorIn(product.nombre);
    if (!color) return null;
    const words = String(product.nombre || '').split(/[\s()|,/–_-]+/).filter((word) => word && !colorIn(word));
    const modelo = words.join(' ');
    return modelo ? { key: plain(`${product.marca || ''}|${modelo}`), modelo, color } : null;
  };

  /** Controla los kits de un formulario. Las líneas usan { key, productId, codigo, descripcion, unidad, cantidad, precio }. */
  GR.crearKitToner = ({ box, getLines, enabled = () => true, onChange }) => {
    const choices = new Map(); // modelo → 'kit' | 'separado', lo que ya se eligió
    const sum = (parts) => round2(parts.reduce((total, part) => total + Number(part.precio || 0), 0));

    /** Juegos de 4 colores que están en líneas separadas. */
    function groups() {
      const catalog = new Map(GR.getProducts().map((p) => [p.id, p]));
      const models = new Map();
      getLines().forEach((line) => {
        if (!line.productId || line.kit || line.unidad !== 'NIU' || line.precio === '') return;
        const toner = GR.tonerModelo(catalog.get(line.productId));
        if (!toner) return;
        if (!models.has(toner.key)) models.set(toner.key, { key: toner.key, modelo: toner.modelo, colors: {} });
        const { colors } = models.get(toner.key);
        if (!colors[toner.color]) colors[toner.color] = line;
      });
      return [...models.values()].map((group) => {
        const parts = GR.TONER_KIT.colores.map((color) => group.colors[color]).filter(Boolean);
        const kits = Math.min(...parts.map((line) => Number(line.cantidad) || 0));
        return parts.length === GR.TONER_KIT.colores.length && kits >= 1 && Number.isInteger(kits) ? { ...group, parts, kits } : null;
      }).filter(Boolean);
    }

    function join(group) {
      const lines = getLines();
      const existing = lines.find((line) => line.kit && line.kit.key === group.key);
      const index = lines.indexOf(lines.find((line) => group.parts.includes(line)));
      if (existing) existing.cantidad = round2(Number(existing.cantidad || 0) + group.kits);
      else {
        const parts = group.parts.map((line) => ({ ...line, key: GR.uid('ln') }));
        lines.splice(index, 0, {
          key: GR.uid('ln'),
          productId: `KIT:${parts.map((part) => part.productId).join('|')}`,
          codigo: `KIT-${group.modelo.replace(/^t[oó]ner\s+/i, '').replace(/\s+/g, '-')}`.slice(0, 30),
          descripcion: `KIT ${group.modelo}`,
          unidad: 'NIU',
          cantidad: group.kits,
          precio: sum(parts),
          kit: { key: group.key, modelo: group.modelo, parts },
        });
      }
      // Lo que sobra de un color (p. ej. un negro más) queda en su propia línea.
      group.parts.forEach((line) => {
        const left = round2(Number(line.cantidad) - group.kits);
        if (left > 0) line.cantidad = left;
        else lines.splice(lines.indexOf(line), 1);
      });
    }

    function split(line) {
      const lines = getLines();
      const parts = line.kit.parts.filter((part) => {
        const same = lines.find((item) => item.productId === part.productId);
        if (same) same.cantidad = round2(Number(same.cantidad || 0) + Number(line.cantidad || 0));
        return !same;
      }).map((part) => ({ ...part, key: GR.uid('ln'), cantidad: line.cantidad }));
      lines.splice(lines.indexOf(line), 1, ...parts);
    }

    function render() {
      const el = $(box);
      const list = enabled() ? getLines().filter((line) => line.kit && !choices.has(line.kit.key)).map((line) => line.kit) : [];
      el.hidden = !list.length;
      el.innerHTML = list.map((group) => {
        const option = (kit, title, note) => `<button type="button" data-kit-key="${GR.esc(group.key)}" data-kit-on="${kit ? 1 : ''}" aria-pressed="${kit}"><b>${title}</b><small>${note}</small></button>`;
        return `<div class="bill-kit" role="group" aria-label="Cómo mostrar los 4 colores de ${GR.esc(group.modelo)}">
          <p><b>${GR.esc(group.modelo)}</b> · 4 colores completos</p>
          <div>${option(true, 'Agrupar en kit', 'Una sola línea con el precio total')}${option(false, 'Por separado', 'Cada color con su precio')}</div>
        </div>`;
      }).join('');
    }

    /** Olvida lo elegido para los modelos que ya no están en el comprobante. */
    function forget() {
      if (!choices.size) return;
      const catalog = new Map(GR.getProducts().map((p) => [p.id, p]));
      const present = new Set(getLines().map((line) => (line.kit || GR.tonerModelo(catalog.get(line.productId)) || {}).key));
      [...choices.keys()].filter((key) => !present.has(key)).forEach((key) => choices.delete(key));
    }

    /** Agrupa los juegos completos (salvo los que se dejaron por separado) y muestra las opciones por elegir. */
    function sync() {
      forget();
      if (enabled()) groups().filter((group) => choices.get(group.key) !== 'separado').forEach(join);
      render();
    }

    /** Cambia el precio de una línea con reprice(line); en un kit, el de cada color y luego el total. */
    function reprice(line, change) {
      if (!line.kit) return change(line);
      const automatic = Number(line.precio) === sum(line.kit.parts);
      const results = line.kit.parts.map(change);
      if (automatic) line.precio = sum(line.kit.parts);
      return automatic && results.every(Boolean);
    }

    document.addEventListener('click', (e) => {
      const button = e.target.closest(`${box} [data-kit-key]`);
      if (!button) return;
      const { kitKey, kitOn } = button.dataset;
      choices.set(kitKey, kitOn ? 'kit' : 'separado');
      if (!kitOn) getLines().filter((line) => line.kit && line.kit.key === kitKey).forEach(split);
      onChange();
    });

    /** Si el Apps Script publicado aún no conoce los kits, explica qué falta (no se emitió nada) y vuelve a mostrar las opciones. */
    function explain(message) {
      if (!getLines().some((line) => line.kit) || !/ya no existe en el cat[aá]logo/i.test(message)) return message;
      [...choices].filter(([, choice]) => choice === 'kit').forEach(([key]) => choices.delete(key));
      render();
      return 'No se emitió: falta actualizar el Apps Script para descontar el stock de los kits. Mientras tanto, elige «Por separado».';
    }

    return { sync, render, reprice, explain, reset: () => choices.clear() };
  };

  /** Productos del catálogo que contiene una línea (4 si es un kit). */
  GR.productosDeLinea = (line) => (line.kit ? line.kit.parts.map((part) => part.productId) : [line.productId].filter(Boolean));
})();
