// Lee el mensaje completo de disponibilidad que mandan al grupo de WhatsApp (varias casas y
// complejos en un solo texto) y calcula las noches sin cupo de cada casa. Lógica pura: la usan
// el CRM y Lyra. La copia de supabase/functions/_shared/mensaje-casas.js tiene que ser idéntica
// (scripts/test-mensaje-casas.mjs lo comprueba).
const MESES = [['ene', 'enero'], ['feb', 'febrero'], ['mar', 'marzo'], ['abr', 'abril'], ['may', 'mayo'], ['jun', 'junio'], ['jul', 'julio'],
  ['ago', 'agosto'], ['sep', 'sept', 'septiembre', 'setiembre'], ['oct', 'octubre'], ['nov', 'noviembre'], ['dic', 'diciembre']];
const MES = '(' + MESES.flat().sort((a, b) => b.length - a.length).join('|') + ')\\b\\.?(?:\\s*(?:del?\\s*)?(20\\d\\d))?';
const DIA = '(\\d{1,2})(?!\\d)(?:\\s*(?:de\\s+)?' + MES + ')?';
const RE_FECHAS = () => new RegExp(
  '(?:\\b(?:del?|desde(?:\\s+el)?|a\\s+partir\\s+del?)[\\s.]*)' + DIA + '\\s*(?:en|para)\\s+adelante'
  + '|(?:\\b(?:del?|desde(?:\\s+el)?)[\\s.]*)?(?<![#\\d])' + DIA + '\\s*(?:\\bal?\\b|\\bhasta(?:\\s+el)?\\b|-|–)\\s*' + DIA, 'g');
const RE_OCUPADO = /bloquead|ocupad|no\s+disponible|no\s+hay|sin\s+cupo|vendid|reservad|cerrad/;
const RE_LIBRE = /disponible|libre|con\s+cupo/;
const DIA_MS = 864e5;
const PERIODO_MAX = 92; // tope de la RPC stop_sales_disponibilidad_aplicar

export const normCasas = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const iso = (a, m, d) => `${a}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
export const masDias = (f, n) => new Date(Date.parse(f + 'T00:00:00Z') + n * DIA_MS).toISOString().slice(0, 10);
const existe = (a, m, d) => d >= 1 && d <= new Date(Date.UTC(a, m + 1, 0)).getUTCDate();
const iMes = (t) => (t ? MESES.findIndex((n) => n.includes(t)) : null);
const limpiarNombre = (s) => s.replace(/^[^\p{L}\p{N}#]+/u, '').replace(/[\s:.,;(\-–]+$/u, '').replace(/\s+/g, ' ').trim();

// Sin año escrito: el más cercano a hoy, aceptando hasta 60 días atrás («del 3 enero en adelante» leído el 5).
function anioDe(m, d, hoy) {
  const a = Number(hoy.slice(0, 4));
  return iso(a, m, d) < masDias(hoy, -60) ? a + 1 : a;
}

function leerRangos(l, hoy, mesPrevio, problemas, supuestos) {
  const ms = [...l.matchAll(RE_FECHAS())].map((x) => ({ i: x.index, f: x.index + x[0].length, crudo: x[0].trim(), abierto: x[1] != null,
    d1: Number(x[1] ?? x[4]), m1: iMes(x[2] ?? x[5]), a1: Number(x[3] ?? x[6]) || null,
    d2: x[7] ? Number(x[7]) : null, m2: iMes(x[8]), a2: Number(x[9]) || null }));
  const rangos = [];
  let previo = mesPrevio, estado = null;
  ms.forEach((x, k) => {
    const antes = l.slice(k ? ms[k - 1].f : 0, x.i).split(/[,.;()]/).at(-1);
    const despues = l.slice(x.f, ms[k + 1]?.i ?? l.length).split(/[,.;()]/)[0];
    estado = RE_OCUPADO.test(antes) || RE_OCUPADO.test(despues) ? 'ocupado'
      : RE_LIBRE.test(antes) || RE_LIBRE.test(despues) ? 'libre'
      : k && /^\s*(y|e|,)?\s*$/.test(antes) && !/[()]/.test(l.slice(ms[k - 1].f, x.i)) ? estado : 'libre';
    let { m1, m2 } = x;
    if (!x.abierto) {
      if (m1 == null && m2 != null) m1 = x.d1 <= x.d2 ? m2 : (m2 + 11) % 12;
      if (m2 == null && m1 != null) m2 = x.d2 >= x.d1 ? m1 : (m1 + 1) % 12;
    }
    if (m1 == null) {
      const sig = ms.slice(k + 1).find((y) => y.m1 != null || y.m2 != null);
      if (previo) m1 = previo.deLinea && x.d1 < previo.dia ? (previo.mes + 1) % 12 : previo.mes;
      else if (sig) m1 = sig.m1 ?? sig.m2;
      if (m1 == null) { problemas.push(`«${x.crudo}» no dice el mes.`); return; }
      if (!previo?.deLinea || m1 !== previo.mes) supuestos.push(`«${x.crudo}» no dice el mes: se tomó ${MESES[m1].at(-1)}.`);
      if (!x.abierto) m2 = x.d2 >= x.d1 ? m1 : (m1 + 1) % 12;
    }
    const a1 = x.a1 || (x.a2 && m1 <= m2 ? x.a2 : x.a2 ? x.a2 - 1 : anioDe(m1, x.d1, hoy));
    const a2 = x.abierto ? null : x.a2 || (m2 < m1 ? a1 + 1 : a1);
    if (!existe(a1, m1, x.d1) || (!x.abierto && !existe(a2, m2, x.d2))) { problemas.push(`«${x.crudo}» no es una fecha válida.`); return; }
    const r = { desde: iso(a1, m1, x.d1), hasta: x.abierto ? null : iso(a2, m2, x.d2), estado };
    if (r.hasta && r.hasta < r.desde) { problemas.push(`«${x.crudo}» termina antes de empezar.`); return; }
    rangos.push(r);
    previo = { mes: x.abierto ? m1 : m2, dia: x.abierto ? x.d1 : x.d2, deLinea: true };
  });
  let resto = l;
  for (const x of [...ms].reverse()) resto = resto.slice(0, x.i) + ' ' + resto.slice(x.f);
  return { rangos, resto: ms.length ? resto.slice(ms[0].i) : resto, inicio: ms.length ? ms[0].i : -1, previo };
}

// Devuelve { casas: [{ seccion, nombre, texto, rangos, problemas, supuestos }], raras: [línea] }.
export function leerMensajeCasas(texto, hoy) {
  const casas = [], raras = [];
  let seccion = '', previo = null;
  for (const linea of String(texto || '').split(/\r?\n/)) {
    const crudo = linea.replace(/\*/g, '').trim();
    // Minúsculas y sin acentos pero con el mismo largo, para poder cortar el nombre original.
    const l = [...crudo.normalize('NFC')].map((c) => { const n = c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); return n.length === c.length ? n : c; }).join('');
    if (!/[a-z0-9]/.test(l)) continue;
    const problemas = [], supuestos = [];
    const r = leerRangos(l, hoy, previo, problemas, supuestos);
    if (r.inicio < 0) {
      if (/\d/.test(l) || RE_OCUPADO.test(l)) { raras.push(crudo); continue; }
      const t = limpiarNombre(crudo.normalize('NFC').replace(/^\W*(disponibilidad|disponibles?)\b[\s.:,-]*/i, ''));
      if (t) { seccion = t; previo = null; }
      continue;
    }
    if (/\d/.test(r.resto)) problemas.push(`Hay algo más que no se entendió en «${crudo}».`);
    const nombre = limpiarNombre(crudo.normalize('NFC').slice(0, r.inicio).replace(/\b(no\s+)?(disponibles?|libres?|bloquead[ao]s?|ocupad[ao]s?|reservad[ao]s?|vendid[ao]s?)\b.*$/i, ''));
    if (r.previo) previo = { ...r.previo, deLinea: false };
    if (!nombre) {
      const ult = casas.at(-1);
      if (!ult || ult.seccion !== seccion) { raras.push(crudo); continue; }
      ult.rangos.push(...r.rangos); ult.problemas.push(...problemas); ult.supuestos.push(...supuestos); ult.texto += '\n' + crudo;
      continue;
    }
    casas.push({ seccion, nombre, texto: crudo, rangos: r.rangos, problemas, supuestos });
  }
  for (const c of casas) if (c.rangos.length && !c.rangos.some((r) => r.estado === 'libre')) c.problemas.push('Solo dice lo ocupado: falta saber qué queda libre.');
  return { casas, raras };
}

const tokens = (s) => normCasas(s).replace(/\bsin (\p{L}+)/gu, 'sin$1').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter((t) => t && !['con', 'de', 'la', 'el', 'y', 'casa'].includes(t));
const casi = (a, b) => {
  if (a === b) return true;
  if (/\d/.test(a + b) || Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (a[i] === b[i] && i < a.length) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
};
const tiene = (lista, t) => lista.some((x) => casi(x, t));
const num = (t) => /^\d+$/.test(t);
export const claveAlias = (c) => `${normCasas(c.seccion)}|${normCasas(c.nombre)}`;

// unidades: [{ producto_id, producto, habitacion }]; alias: { clave: { producto_id, habitacion } }.
// A cada casa le pone `unidad` (o null) y, si no está seguro, `sugerida` para que decida una persona.
export function emparejarCasas(casas, unidades, alias = {}) {
  const igual = (a, b) => a && b && Number(a.producto_id) === Number(b.producto_id) && a.habitacion === b.habitacion;
  const res = casas.map((c) => {
    const al = alias[claveAlias(c)], fija = al && unidades.find((u) => igual(u, al));
    if (fija) return { ...c, unidad: fija, via: 'alias', sugerida: null, opciones: [fija] };
    const tn = tokens(c.nombre), ts = tokens(c.seccion);
    const cand = unidades.filter((u) => { const tp = tokens(u.producto); return ts.length ? ts.every((t) => tiene(tp, t)) : tn.some((t) => !num(t) && tiene(tp, t)); });
    const n = tn.find((t) => num(t));
    if (n) {
      const ex = cand.filter((u) => tokens(u.habitacion).some((t) => num(t) && Number(t) === Number(n)));
      return { ...c, unidad: ex.length === 1 ? ex[0] : null, via: 'numero', sugerida: null, opciones: ex };
    }
    const puntos = cand.map((u) => { const tp = tokens(u.producto), th = tokens(u.habitacion); return { u, p: tn.filter((t) => !tiene(tp, t) && tiene(th, t)).length }; })
      .filter((x) => x.p).sort((a, b) => b.p - a.p);
    const gana = puntos.length && (puntos.length === 1 || puntos[0].p > puntos[1].p) ? puntos[0].u : null;
    return { ...c, unidad: gana, via: 'nombre', sugerida: null, opciones: puntos.map((x) => x.u) };
  });
  // Dos líneas para la misma casa: queda la más segura (elegida antes > número > nombre) y la otra se pregunta.
  const peso = { alias: 2, numero: 1, nombre: 0 };
  for (const c of res) {
    const otras = c.unidad ? res.filter((o) => o !== c && igual(o.unidad, c.unidad)) : [];
    if (otras.some((o) => peso[o.via] >= peso[c.via])) c.choca = true;
  }
  const tomadas = res.filter((c) => c.unidad && !c.choca).map((c) => c.unidad);
  for (const c of res) if (c.choca) {
    c.unidad = null;
    const quedan = c.opciones.filter((u) => !tomadas.some((t) => igual(t, u)));
    c.sugerida = quedan.length === 1 ? quedan[0] : null;
  }
  return res.map(({ opciones, via, ...c }) => c);
}

// Noches libres y bloqueos de una casa en el período. «del 7 al 9» = entra el 7 y sale el 9, salvo que
// ultimoSeDuerme; lo ocupado se bloquea con su último día incluido, para no vender de más.
export function nochesCasa(rangos, desde, hasta, ultimoSeDuerme = false) {
  const libre = (f) => rangos.some((r) => r.estado === 'libre' && f >= r.desde && (!r.hasta || f < r.hasta || (ultimoSeDuerme && f === r.hasta)))
    && !rangos.some((r) => r.estado === 'ocupado' && f >= r.desde && (!r.hasta || f <= r.hasta));
  const libres = [], bloqueos = [];
  let abierto = null;
  for (let f = desde; f <= hasta; f = masDias(f, 1)) {
    if (libre(f)) { libres.push(f); abierto = null; continue; }
    if (abierto) abierto.fecha_hasta = f; else bloqueos.push(abierto = { fecha_desde: f, fecha_hasta: f, estado: 'stop_sale' });
  }
  return { libres, bloqueos };
}

export const periodoCasas = (hoy) => ({ desde: hoy, hasta: masDias(hoy, PERIODO_MAX) });

// ¿El texto es un mensaje de casas y no una pregunta suelta? Dos o más casas con fechas.
export const pareceMensajeCasas = (texto, hoy) => leerMensajeCasas(texto, hoy).casas.length >= 2;
