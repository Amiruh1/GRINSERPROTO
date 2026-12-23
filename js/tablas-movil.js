'use strict';
// Grinser · tablas del panel en el celular.
// En pantallas angostas (css: .tabla-tarjetas, max-width 720px) cada fila se muestra como una tarjeta y cada
// celda lleva arriba el título de su columna. Aquí se copia ese título (el <th> de la misma columna) en
// data-label de cada celda, y se vuelve a copiar cada vez que la tabla se redibuja.
(function () {
  function rotular(table) {
    const head = table.tHead && table.tHead.rows[0];
    if (!head) return;
    const titulos = [];
    [...head.cells].forEach((th) => {
      const texto = th.textContent.replace(/\s+/g, ' ').trim();
      for (let i = 0; i < th.colSpan; i += 1) titulos.push(texto);
    });
    [...table.tBodies].forEach((body) => [...body.rows].forEach((row) => {
      let columna = 0;
      [...row.cells].forEach((cell) => {
        const titulo = cell.colSpan > 1 ? '' : titulos[columna] || '';
        if (titulo) { if (cell.dataset.label !== titulo) cell.dataset.label = titulo; } else if (cell.dataset.label) delete cell.dataset.label;
        columna += cell.colSpan;
      });
    }));
  }

  const vistas = new WeakSet();
  function preparar(table) {
    if (vistas.has(table)) return;
    vistas.add(table);
    table.classList.add('tabla-tarjetas');
    rotular(table);
    new MutationObserver(() => rotular(table)).observe(table, { childList: true, subtree: true, characterData: true });
  }

  function buscar(root) {
    if (root.matches && root.matches('table.table')) preparar(root);
    if (root.querySelectorAll) root.querySelectorAll('table.table').forEach(preparar);
  }

  document.addEventListener('DOMContentLoaded', () => {
    buscar(document);
    // Tablas que se crean después (diálogos, historiales).
    new MutationObserver((cambios) => cambios.forEach((c) => c.addedNodes.forEach((n) => { if (n.nodeType === 1) buscar(n); })))
      .observe(document.body, { childList: true, subtree: true });
  });
})();
