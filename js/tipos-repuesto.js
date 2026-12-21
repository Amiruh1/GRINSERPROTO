'use strict';
// Grinser · tipos de repuesto (cuchillas, sellos, touch, rodillos…). El tipo se deduce del nombre
// del producto; si la ficha tiene la especificación «Tipo de repuesto», manda la especificación.
(function () {
  const GR = window.GR;
  const OTROS = 'Otros repuestos';

  // Orden en que se muestran en la tienda.
  const TIPOS = [
    'Cuchillas', 'Sellos', 'Touch y paneles', 'Rodillos', 'Cilindros', 'Chips',
    'Films, telas y ceras de fusor', 'Fajas de transferencia', 'Revelado', 'Uñas',
    'Piñones y embragues', 'Bocinas y rodajes', 'Ruedas, pads y pick up', 'Tolvas y espirales',
    'Sensores, termistores y coronas', 'Guías, bases y soportes', OTROS,
  ];

  // Se aplican en orden sobre el nombre sin tildes ni eñes: gana la primera que coincida.
  const REGLAS = [
    ['Chips', /^chip\b/],
    ['Touch y paneles', /\btouch\b|mascara de panel/],
    ['Cuchillas', /^cuchillas?\b|cleaning (clade|blade)/],
    ['Sellos', /^(kit de )?sellos?\b|^myl[ea]r\b/],
    ['Cilindros', /^(cilindro|opc drum)\b/],
    ['Uñas', /^(unas|resortes de unas|base de una)\b/],
    ['Bocinas y rodajes', /^(bocin|rodaje|aros\b|reten\b)/],
    ['Piñones y embragues', /pinon|^pnon\b|^closh\b/],
    ['Revelado', /^(revelador|developer|unidad de revelado|base de revelado|eje magnetico|rodillo magnetico|und?ad de imagen|batidor)\b/],
    ['Rodillos', /^(rodillo|roller)\b/],
    ['Films, telas y ceras de fusor', /^(film|fuser film|tela lubricante|cera lubricante|manta)\b/],
    ['Fajas de transferencia', /^faja\b/],
    ['Tolvas y espirales', /^espiral\b|\btolva\b|^deposito residual/],
    ['Ruedas, pads y pick up', /\bruedas?\b|\bpick ?up\b|\bpad\b|^separador\b/],
    ['Sensores, termistores y coronas', /^(th?ermistor|calefactor|lamparas?|fusible|sensor|actuador|hilo de corona|grilla|rejilla)\b/],
    ['Guías, bases y soportes', /^(guia|base|tapa|brazo|gancho|manija|soporte|regleta|inversor|brisaga)\b/],
  ];

  const plano = (text) => String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

  GR.TIPOS_REPUESTO = TIPOS;
  GR.esSpecTipoRepuesto = (nombre) => plano(nombre) === 'tipo de repuesto';
  GR.tipoRepuesto = (product) => {
    const manual = GR.specsOf(product).find((spec) => GR.esSpecTipoRepuesto(spec.nombre));
    if (manual) return TIPOS.find((tipo) => plano(tipo) === plano(manual.valor)) || manual.valor;
    const nombre = plano(product.nombre);
    const regla = REGLAS.find(([, re]) => re.test(nombre));
    return regla ? regla[0] : OTROS;
  };
})();
