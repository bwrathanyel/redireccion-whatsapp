// Libro de tarifas (2026-12-09): todo el tarifario vendible como un documento propio de Lotus.
// Se lee en vivo de la base cada vez que se abre, así que está al día apenas se carga o
// retira una tarifa; el PDF sale de los mismos datos (y del mismo filtro) en el momento.
// Solo precios de venta (los de `tarifas.precios`, lo mismo que ve el asesor en el
// Tarifario): netos y comisiones no pasan por acá (dueño 2026-12-09).
// La lectura de tablas (temporadas × habitaciones, precio por día, mínimo de noches) usa
// las mismas funciones tg*/tar* del Tarifario, inyectadas desde app.js, para que el libro
// y la ficha del hotel nunca digan precios distintos.

const TIPOS = [['hotel', 'Hoteles y posadas'], ['paquete', 'Paquetes'], ['excursion', 'Excursiones y full days'], ['traslado', 'Traslados']];
const TIPO_LABEL = Object.fromEntries(TIPOS);
const TIPO_UNO = { hotel: 'Hotel', paquete: 'Paquete', excursion: 'Excursión', traslado: 'Traslado' };
const UNIDAD = { persona_noche: 'Por persona, por noche', habitacion_noche: 'Por habitación, por noche', persona: 'Por persona, paquete completo' };
const CORTO = { sgl: 'SGL', dbl: 'DBL', tpl: 'TPL', cdp: 'CUÁD', cpl: 'CUÁD', cdl: 'CUÁD', cua: 'CUÁD', qpl: 'QUÍNT', qui: 'QUÍNT', sex: 'SÉXT', pax_adic: 'Pax adic.' };
const PLAN_RANGO = [/todo incluido|all inclusive/, /completa/, /media pensi/, /plus/, /desayuno|american/, /alojamiento/];
const FOTOS_FICHA = 2;
const ORDEN_OCUP = ['sgl', 'dbl', 'tpl', 'cdp', 'cpl', 'cdl', 'cua', 'qpl', 'qui', 'sex', 'pax_adic'];

const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const hoyIso = () => new Date().toISOString().slice(0, 10);
const rangoPlan = p => { const n = norm(p); const i = PLAN_RANGO.findIndex(r => r.test(n)); return i < 0 ? 99 : i; };
// Un bloque puede traer el «Incluye» de varios planes juntos (Guaripete):
// «PLAN FULL PENSIÓN … INCLUYE: …», «PLAN MEDIA PENSIÓN … INCLUYE: …». Cada plan
// muestra solo su línea; las líneas sin rótulo de plan se conservan.
const PLAN_INCLUYE_RE = /^\s*plan\s+(.+?)(?:\s+por\s+persona(?:\s+por\s+noche)?)?\s+incluye\s*:/i;
const planClave = s => {
  const n = norm(s).replace(/\s+/g, ' ');
  if (!n) return '';
  if (/\btodo incluido\b|\ball inclusive\b/.test(n)) return 'todo incluido';
  if (/\bfull pension\b|\bpension completa\b/.test(n)) return 'full pension';
  if (/\bmedia pension\b/.test(n)) return 'media pension';
  if (/desayuno\b|^b\.?\s*b\.?$/.test(n)) return 'desayuno';
  if (/\bsolo alojamiento\b|\bsolo habitacion\b/.test(n)) return 'solo alojamiento';
  return n;
};
export function incluyeDelPlan(incluye, plan) {
  const lista = (Array.isArray(incluye) ? incluye : []).filter(s => typeof s === 'string' && s.trim());
  const etiquetadas = lista.map(s => ({ s, m: PLAN_INCLUYE_RE.exec(s) })).filter(x => x.m);
  if (etiquetadas.length < 2 || new Set(etiquetadas.map(x => planClave(x.m[1]))).size < 2) return lista;
  const propio = planClave(plan);
  const mias = new Set(etiquetadas.filter(x => planClave(x.m[1]) === propio).map(x => x.s));
  if (!mias.size) return lista;
  return lista.filter(s => !PLAN_INCLUYE_RE.test(s) || mias.has(s));
}
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
// Helvetica de jsPDF solo trae WinAnsi: cualquier otro carácter sale como basura en el PDF.
const WIN_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const pdfTxt = s => String(s ?? '').replace(/[≤]/g, '<=').replace(/[≥]/g, '>=').replace(/→/g, '>').replace(/[  ]/g, ' ')
  .split('').filter(c => c.charCodeAt(0) <= 0xff || WIN_EXTRA.includes(c)).join('');
const fmtFechaHora = d => d.toLocaleString('es-VE', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Caracas' });

/* Tarifas por persona por noche con capacidad (Playa del Sur, 2026-12-14): un mismo precio
   por persona en todas las ocupaciones (pax_4..pax_10 → total = N × tarifa) o una base para
   2 adultos + persona adicional + niño de 0 a 5 incluido (dbl + pax_adicional). Cuando TODAS
   las filas del plan encajan, la tabla se arma limpia —Temporada | Habitación | Capacidad |
   Precio— en vez de una columna por cada PAX, y el plan se rotula «Por persona, por noche». */
const PERSONA_PAX = /^pax_([1-9]\d*)$/;
const PERSONA_ADIC = new Set(['pax_adic', 'pax_adicional', 'pax_adic_12', 'extra_pax', 'adic_adt', 'persona_adicional', 'tpl_qdpl_pax_adicional']);
const PERSONA_NINO = /^(?:\d+(?:er|do|to)_)?(?:chd|ninos?)(?:_\d{1,2}_\d{1,2})?$/i;
const personaNum = (t, k) => { const v = t?.precios?.[k]; if (v === null || v === '' || v === undefined || typeof v === 'boolean') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
export function modoPersona(t) {
  const p = t?.precios;
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const positivas = Object.keys(p).filter(k => k !== 'base' && !/_eur$/.test(k) && !PERSONA_NINO.test(k) && (personaNum(t, k) ?? 0) > 0);
  if (!positivas.length) return null;
  if (positivas.every(k => PERSONA_PAX.test(k))) {
    const ns = positivas.map(k => +PERSONA_PAX.exec(k)[1]).sort((a, b) => a - b);
    if (ns.some((n, i) => i && n !== ns[i - 1] + 1)) return null;
    const unit = personaNum(t, positivas[0]) / (+PERSONA_PAX.exec(positivas[0])[1]);
    if (!positivas.every(k => Math.abs(personaNum(t, k) / (+PERSONA_PAX.exec(k)[1]) - unit) < 0.005)) return null;
    return { tipo: 'pp', min: ns[0], max: ns[ns.length - 1], unit: Math.round(unit * 100) / 100 };
  }
  const dblK = positivas.find(k => k === 'dbl' || k === 'doble'), adicK = positivas.find(k => PERSONA_ADIC.has(k));
  if (!dblK || !adicK || positivas.some(k => k !== dblK && k !== adicK)) return null;
  const ninoK = Object.keys(p).find(k => PERSONA_NINO.test(k) && /_(\d{1,2})_(\d{1,2})$/.test(k) && personaNum(t, k) === 0);
  const nm = ninoK && /_(\d{1,2})_(\d{1,2})$/.exec(ninoK);
  const base = personaNum(t, dblK), adic = personaNum(t, adicK);
  return { tipo: 'a2', base, adic, min: 2, max: 3, unit: Math.round(base / 2 * 100) / 100, nino: nm ? [+nm[1], +nm[2]] : null };
}
export const personaCapacidad = m => m.tipo === 'pp' ? (m.min === m.max ? `${m.min} personas` : `${m.min} a ${m.max} personas`) : `Hasta ${m.max} personas`;
export function personaPrecio(m, moneda, T) {
  const monto = n => T.monto({ moneda, precios: { v: n } }, 'v');
  if (m.tipo === 'pp') return { monto: monto(m.unit), unidad: 'por persona/noche', detalle: '' };
  return { monto: monto(m.base), unidad: 'por noche (2 adultos)',
    detalle: [`Persona adicional +${monto(m.adic)}`, m.nino ? `Niño de ${m.nino[0]} a ${m.nino[1]} años incluido` : ''].filter(Boolean).join(' · ') };
}

export function crearLibroTarifas({ esc, raiz, error, cargarProductos, cargarRanking, ensurePdf, imagenLocal, fotoMini, abrirPdf, capa, t: T }) {
  let datos = null, cargando = null, cargadoEn = null;
  const filtro = { q: '', tipo: '' };

  if (!document.querySelector('link[data-lb-css]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = new URL('./libro-tarifas.css', import.meta.url).href; link.dataset.lbCss = '';
    document.head.append(link);
  }

  /* ---------- Modelo: un solo armado para pantalla y PDF ---------- */
  const corto = k => CORTO[k] || T.etiqueta(k);
  function fechasDe(t) {
    const h = hoyIso();
    const vs = T.ventanas(t).filter(([, b]) => !b || b >= h);
    return vs.length ? vs.map(w => T.rango(w)).join(' · ') : (t.vigencia_texto || '');
  }
  // `precios` mezcla montos con datos que no son plata (flags, ids, cupos, horas, capacidad):
  // sin este filtro salían como «$1», «$273» o «$0» en excursiones y traslados.
  const NO_MONTO = /^(incluye_traslado|no_incluye|posada_id|items|pax_min|pax_max|min_pax|horas|hora_extra|capacidad|edad_.*|margen|tasas|vigencia_.*|ruta.*|etiqueta|modalidad|sentido|tramo|vehiculo|clase|naviera|buque|notas)$/;
  const preciosVenta = t => T.preciosLista(t).filter(q => !NO_MONTO.test(q.k) && !/_eur$/.test(q.k) && typeof t.precios?.[q.k] !== 'boolean');
  function celda(t) {
    const p = T.precio(t, 'dbl'), dia = T.diaDe(t);
    const otros = preciosVenta(t).filter(q => q.k !== p.k).map(q => `${corto(q.k)} ${T.monto(t, q.k)}`);
    const lista = preciosVenta(t), ps = lista.length ? Object.fromEntries(lista.map(q => [q.k, T.monto(t, q.k)])) : { _: p.txt };
    return { dia: dia?.etq || '', monto: p.txt, etq: p.k ? (p.k === 'dbl' ? '' : corto(p.k)) : p.etq, otros, ps, modo: modoPersona(t), moneda: t.moneda || 'USD' };
  }
  function grillaPersona(q) {
    return q.temporadas.map((f, r) => ({
      f,
      filas: q.habs.flatMap((h, c) => (q.celdas[r][c] || []).map(cs => {
        if (!cs.modo) return null;
        return { hab: h.completo || h.nom, cap: personaCapacidad(cs.modo), modo: cs.modo, moneda: cs.moneda, dia: cs.dia || '' };
      }).filter(Boolean)),
    })).filter(g => g.filas.length);
  }
  function planPersonaTabla(q) {
    return `<table class="lb-tabla lb-grid lb-persona"><thead><tr><th scope="col">Vigencia</th><th scope="col">Habitación</th><th scope="col">Capacidad</th><th scope="col">Precio por persona / noche</th></tr></thead>${grillaPersona(q).map(({ f, filas }) => `<tbody${f.hoy ? ' class="lb-hoy"' : ''}>${filas.map((x, i) => {
      const p = personaPrecio(x.modo, x.moneda, T);
      return `<tr>${i ? '' : `<th scope="rowgroup" rowspan="${filas.length}" class="lb-vig"><span class="lb-temp">${esc(f.nom)}${f.hoy ? '<span class="lb-chip-hoy">Hoy</span>' : ''}</span>${f.fechas ? `<span class="lb-fechas">${esc(f.fechas)}</span>` : ''}${f.min ? `<span class="lb-fechas">Mínimo ${esc(f.min)} noche${String(f.min) === '1' ? '' : 's'}</span>` : ''}</th>`}<td class="lb-hab">${esc(x.hab)}${x.dia ? `<span class="lb-cap">${esc(x.dia)}</span>` : ''}</td><td class="lb-cap2">${esc(x.cap)}</td><td><div class="lb-precio"><b>${esc(p.monto)}</b><span class="lb-etq">${esc(p.unidad)}</span>${p.detalle ? `<small>${esc(p.detalle)}</small>` : ''}</div></td></tr>`;
    }).join('')}</tbody>`).join('')}</table>`;
  }
  function preciosDe(t) {
    const ps = preciosVenta(t).map(q => [T.etiqueta(q.k), T.monto(t, q.k)]);
    const items = Array.isArray(t.precios?.items) ? t.precios.items.filter(i => i && i.monto != null) : [];
    if (items.length) ps.push(['Precios', items.map(i => `${i.concepto || 'Servicio'}: $${i.monto}${i.por ? ` ${i.por}` : ''}`).join('\n')]);
    if (ps.length) return ps;
    const c = T.precioCorto(t);
    return c ? [[c.unidad || 'Precio', `${c.desde ? 'Desde ' : ''}${c.monto}`]] : t.precio_texto ? [['Precio', t.precio_texto]] : [];
  }
  function armarPlan(x, plan, filas) {
    const nombre = plan === T.sinPlan ? 'Tarifas' : T.oracion(plan);
    const unidadBase = UNIDAD[T.unidad(filas[0]).unidad] || '';
    const { lineas, comunes } = T.notasPlan(filas);
    const ninos = [...new Set(filas.map(T.ninoGratis).filter(Boolean).map(n => n.label))];
    // Todo lo que trae el tarifario, no solo lo común a todas las filas: suplementos, mínimos,
    // política de niños, «otras» del bloque y condiciones sueltas de cada tarifa (dueño 2026-12-09).
    const bs = [...new Set(filas.map(T.bloque).filter(Boolean))];
    const extra = [
      ...filas.flatMap(T.condiciones).map(c => c.txt).filter(txt => !/^mínimo \d+ noches?$/i.test(String(txt || '').trim())),
      ...bs.map(b => b.ninos?.politica && `Niños${b.ninos.chd_desde != null ? ` ${b.ninos.chd_desde}–${b.ninos.chd_hasta ?? ''} años` : ''}: ${b.ninos.politica}`),
      ...bs.flatMap(b => b.otras || []),
      ...filas.flatMap(t => Array.isArray(t.incluye_tags) ? t.incluye_tags : []).filter(s => /^regalo/i.test(String(s))).map(s => T.oracion(String(s))),
      ...filas.map(t => typeof t.condiciones === 'string' ? t.condiciones : ''),
    ].map(x => String(x || '').trim()).filter(Boolean);
    const notas = [...new Set([...lineas.map(T.oracion), ...comunes.map(c => c.txt), ...ninos, ...extra])];
    const incluye = [...new Set(filas.flatMap(t => { const b = T.bloque(t); return incluyeDelPlan(b?.incluye, plan === T.sinPlan ? b?.plan : plan); }).map(s => T.oracion(String(s).trim())).filter(Boolean))];
    const g = T.armarGrilla(filas, x.tipo === 'hotel');
    if (!g) {
      const lista = filas.slice().sort((a, b) => (a.orden_pdf ?? 0) - (b.orden_pdf ?? 0) || a.id - b.id)
        .map(t => ({ titulo: T.oracion(t.titulo || t.habitacion || 'Tarifa'), fechas: fechasDe(t), precios: preciosDe(t) }));
      return { nombre, unidad: unidadBase, lista, incluye, notas, buscar: lista.map(l => l.titulo).join(' ') };
    }
    const temporadas = g.filas.map(f => { const r = T.resumenTemp(f); return { k: f.k, nom: T.nombreTemp(f.t, x.nombre), fechas: fechasDe(f.t), min: r.minCol, hoy: r.hoy }; });
    const habs = g.cols.map(c => {
      const caps = c.tarifas.map(T.capacidad).filter(Boolean).map(k => k.max);
      return { k: c.k, nom: T.nombreHab(c.t), completo: T.oracion(String(c.t.habitacion || '').trim()) || T.nombreHab(c.t), cap: caps.length ? Math.max(...caps) : null };
    });
    const celdas = temporadas.map(f => habs.map(c => {
      const key = f.k + '|' + c.k, ts = g.dias?.get(key) || [g.celdas.get(key)].filter(Boolean);
      return ts.length ? ts.map(celda) : null;
    }));
    const modos = filas.map(modoPersona);
    const persona = x.tipo === 'hotel' && modos.every(Boolean) && modos.some(m => m.tipo === 'pp');
    const unidad = persona ? 'Por persona, por noche' : unidadBase;
    const conMin = temporadas.some(f => f.min);
    return { nombre, unidad, persona, temporadas, habs, celdas, conMin, incluye, notas, buscar: [...temporadas.map(f => f.nom), ...habs.map(h => h.completo || h.nom)].join(' ') };
  }
  // Vista de tarifario de operador: una fila por habitación y una columna por ocupación (SGL, DBL, TPL... y niños).
  const ocupacion = k => k === '_' ? 'Precio' : corto(k);
  function grillaPlan(q) {
    const vistas = [];
    q.celdas.flat().forEach(cs => (cs || []).forEach(c => Object.keys(c.ps).forEach(k => vistas.includes(k) || vistas.push(k))));
    const pos = k => { const i = ORDEN_OCUP.indexOf(k); return i < 0 ? 50 + vistas.indexOf(k) : i; };
    const grupos = q.temporadas.map((f, r) => ({
      f, filas: q.habs.flatMap((h, c) => (q.celdas[r][c] || []).map(cs => ({ hab: `${h.nom}${cs.dia ? ` · ${cs.dia}` : ''}`, cap: h.cap, ps: cs.ps }))),
    })).filter(g => g.filas.length);
    return { ks: [...vistas].sort((a, b) => pos(a) - pos(b)), grupos };
  }
  const columnasLista = q => { const ks = []; q.lista.forEach(l => l.precios.forEach(([e]) => ks.includes(e) || ks.push(e))); return ks.length && ks.length <= 7 ? ks : null; };
  function armarProducto(x) {
    if (x.activo === false || x.oculto_sin_foto) return null;
    const vivas = (x.tarifas || []).filter(T.vendible);
    if (!vivas.length) return null;
    const grupos = new Map();
    for (const t of vivas) { const k = t.plan || T.sinPlan; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(t); }
    const planes = [...grupos.keys()].sort((a, b) => rangoPlan(a) - rangoPlan(b) || a.localeCompare(b, 'es')).map(p => armarPlan(x, p, grupos.get(p)));
    const b = vivas.map(T.bloque).find(Boolean);
    const fotos = (x.producto_fotos || []).filter(f => f.activo !== false && f.storage_path)
      .sort((a, c) => Number(!!c.es_principal) - Number(!!a.es_principal) || (a.orden ?? 99) - (c.orden ?? 99)), foto = fotos[0];
    const destino = String(x.destino || '').trim() || 'Sin destino';
    const p = {
      id: x.id, nombre: T.oracion(x.nombre), tipo: x.tipo, destino, localidad: String(x.localidad || '').trim(),
      checkIn: b?.check_in || '', checkOut: b?.check_out || '', foto: foto?.storage_path || null, fotos: [...new Set(fotos.map(f => f.storage_path))].slice(0, FOTOS_FICHA), planes, n: vivas.length,
      info: [['Descripción', x.descripcion], ['Políticas y requisitos', x.requisitos], ['Aviso importante', x.aviso_obligatorio],
        ['Ubicación', x.ubicacion || x.ubicacion_corta], ['Playas cercanas', (x.playas_cercanas || []).join(' · ')]]
        .map(([t, v]) => [t, String(v || '').trim()]).filter(([, v]) => v),
      habitaciones: (x.producto_habitaciones || []).map(h => ({
        nombre: T.oracion(h.nombre || 'Habitación'),
        datos: [h.metros2 && `${h.metros2} m²`, h.camas, h.capacidad_max && `hasta ${h.capacidad_max} personas`, h.vista].filter(Boolean).join(' · '),
        amenities: (h.amenities || []).join(' · '), descripcion: String(h.descripcion || '').trim(),
      })),
      actualizado: vivas.reduce((m, t) => (t.updated_at || t.created_at || '') > m ? (t.updated_at || t.created_at) : m, ''),
    };
    p.ancla = `lb-p-${x.id}`;
    p.buscar = norm([p.nombre, destino, p.localidad, TIPO_LABEL[x.tipo], ...planes.map(q => q.nombre + ' ' + q.buscar)].join(' '));
    return p;
  }
  // Orden pedido por el dueño (2026-12-09): destinos y, dentro de cada tipo, productos de más
  // cotizados a menos (catalogo_metricas, 60 días); empate por leads y después por nombre.
  function armar(productos, ranking = new Map()) {
    const prods = productos.map(armarProducto).filter(Boolean);
    for (const p of prods) { const r = ranking.get(Number(p.id)); p.cot = r?.cotizaciones || 0; p.leads = r?.leads || 0; }
    const suma = (d, k) => d.prods.reduce((s, p) => s + p[k], 0);
    const porDemanda = (a, b) => b.cot - a.cot || b.leads - a.leads;
    const destinos = new Map();
    for (const p of prods) {
      const k = norm(p.destino);
      if (!destinos.has(k)) destinos.set(k, { k, nombre: p.destino, ancla: `lb-d-${slug(p.destino)}`, prods: [] });
      destinos.get(k).prods.push(p);
    }
    const orden = Object.fromEntries(TIPOS.map(([k], i) => [k, i]));
    for (const d of destinos.values()) { d.cot = suma(d, 'cot'); d.leads = suma(d, 'leads'); }
    const lista = [...destinos.values()].sort((a, b) => (a.k === 'sin destino') - (b.k === 'sin destino') || porDemanda(a, b) || a.nombre.localeCompare(b.nombre, 'es', { numeric: true }));
    lista.forEach(d => d.prods.sort((a, b) => (orden[a.tipo] ?? 9) - (orden[b.tipo] ?? 9) || porDemanda(a, b) || a.nombre.localeCompare(b.nombre, 'es', { numeric: true })));
    return { destinos: lista, prods, tarifas: prods.reduce((s, p) => s + p.n, 0), ultima: prods.reduce((m, p) => p.actualizado > m ? p.actualizado : m, '') };
  }

  /* ---------- Filtro ---------- */
  const coincide = p => (!filtro.tipo || p.tipo === filtro.tipo) && norm(filtro.q).split(/\s+/).filter(Boolean).every(w => p.buscar.includes(w));
  const visibles = () => datos.destinos.map(d => ({ ...d, prods: d.prods.filter(coincide) })).filter(d => d.prods.length);
  const hayFiltro = () => !!(filtro.q.trim() || filtro.tipo);

  /* ---------- Pantalla ---------- */
  function planHtml(q) {
    const vacia = '<td class="lb-vacia"><span aria-hidden="true">—</span><span class="sr-only">Sin tarifa</span></td>';
    const num = (v, l) => v ? `<td class="lb-num" data-l="${esc(l)}">${esc(v)}</td>` : vacia;
    const ksL = q.lista && columnasLista(q);
    const tabla = q.lista
      ? `<table class="lb-tabla lb-grid lb-lista"><thead><tr><th scope="col">Tarifa</th><th scope="col">Vigencia</th>${(ksL || ['Precios']).map(k => `<th scope="col" class="lb-num">${esc(k)}</th>`).join('')}</tr></thead><tbody>${q.lista.map(l => `<tr><th scope="row">${esc(l.titulo)}</th><td class="lb-fechas">${esc(l.fechas || '—')}</td>${ksL ? ksL.map(k => num(l.precios.find(([e]) => e === k)?.[1], k)).join('') : `<td>${l.precios.length ? l.precios.map(([e, m]) => `<span class="lb-par"><span>${esc(e)}</span><b>${esc(m)}</b></span>`).join('') : 'Consultar'}</td>`}</tr>`).join('')}</tbody></table>`
      : q.persona ? planPersonaTabla(q)
      : (({ ks, grupos }) => `<table class="lb-tabla lb-grid"><thead><tr><th scope="col">Vigencia</th><th scope="col">Habitación</th>${ks.map(k => `<th scope="col" class="lb-num">${esc(ocupacion(k))}</th>`).join('')}</tr></thead>${grupos.map(({ f, filas }) => `<tbody${f.hoy ? ' class="lb-hoy"' : ''}>${filas.map((x, i) => `<tr>${i ? '' : `<th scope="rowgroup" rowspan="${filas.length}" class="lb-vig"><span class="lb-temp">${esc(f.nom)}${f.hoy ? '<span class="lb-chip-hoy">Hoy</span>' : ''}</span>${f.fechas ? `<span class="lb-fechas">${esc(f.fechas)}</span>` : ''}${f.min ? `<span class="lb-fechas">Mínimo ${esc(f.min)} noche${String(f.min) === '1' ? '' : 's'}</span>` : ''}</th>`}<td class="lb-hab">${esc(x.hab)}${x.cap ? `<span class="lb-cap">máx. ${x.cap}</span>` : ''}</td>${ks.map(k => num(x.ps[k], ocupacion(k))).join('')}</tr>`).join('')}</tbody>`).join('')}</table>`)(grillaPlan(q));
    return `<section class="lb-plan">
      <header class="lb-plan-cab"><h4>${esc(q.nombre)}</h4>${q.unidad ? `<span>${esc(q.unidad)}</span>` : ''}</header>
      <div class="lb-tabla-wrap" tabindex="0" role="region" aria-label="${esc(`Tarifas ${q.nombre}`)}">${tabla}</div>
      ${q.incluye.length ? `<p class="lb-incluye"><b>Incluye:</b> ${esc(q.incluye.join(' · '))}</p>` : ''}
      ${q.notas.length ? `<ul class="lb-notas">${q.notas.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    </section>`;
  }
  function fichaHtml(p) {
    const sub = [TIPO_UNO[p.tipo], p.localidad && norm(p.localidad) !== norm(p.destino) ? p.localidad : '', p.checkIn ? `Check-in ${p.checkIn}` : '', p.checkOut ? `Check-out ${p.checkOut}` : ''].filter(Boolean);
    return `<article class="lb-ficha" id="${p.ancla}" data-lb-p="${p.id}">
      <header class="lb-ficha-cab">
        ${p.foto ? `<img class="lb-foto" src="${esc(fotoMini(p.foto, 256))}" alt="" loading="lazy" decoding="async" width="72" height="72">` : '<div class="lb-foto lb-foto-vacia" aria-hidden="true"><i class="fas fa-hotel"></i></div>'}
        <div><h3>${esc(p.nombre)}</h3><p>${esc(sub.join(' · '))}</p></div>
      </header>
      ${p.planes.map(planHtml).join('')}
    </article>`;
  }
  function indiceHtml(ds) {
    return `<div class="lb-indice-cab"><b>Índice</b><button type="button" class="lb-ico" data-lb-cerrar-indice aria-label="Cerrar índice"><i class="fas fa-xmark"></i></button></div>
      ${ds.map(d => `<details${hayFiltro() || ds.length <= 3 ? ' open' : ''}><summary><a class="lb-ind-dest" href="#${d.ancla}" data-lb-ir="${d.ancla}">${esc(d.nombre)}</a><span>${d.prods.length}</span></summary>
        <ul>${d.prods.map(p => `<li><a href="#${p.ancla}" data-lb-ir="${p.ancla}">${esc(p.nombre)}</a></li>`).join('')}</ul></details>`).join('')}`;
  }
  function pintarDoc() {
    const ds = visibles(), n = ds.reduce((s, d) => s + d.prods.length, 0);
    raiz.querySelector('.lb-cuenta').textContent = hayFiltro() ? `${n} de ${datos.prods.length} productos` : `${n} productos · ${datos.tarifas} tarifas`;
    raiz.querySelector('[data-lb-ver] span').textContent = hayFiltro() ? `Ver lo filtrado (${n})` : 'Ver PDF';
    raiz.querySelectorAll('[data-lb-pdf],[data-lb-ver]').forEach(b => { b.disabled = !n; });
    raiz.querySelector('.lb-indice').innerHTML = indiceHtml(ds);
    raiz.querySelector('.lb-doc').innerHTML = n ? ds.map(d => `<section class="lb-destino" id="${d.ancla}"><h2>${esc(d.nombre)} <span>${d.prods.length}</span></h2>
        ${TIPOS.map(([k, label]) => { const ps = d.prods.filter(p => p.tipo === k); return ps.length ? `${d.prods.some(p => p.tipo !== k) ? `<h3 class="lb-tipo">${esc(label)}</h3>` : ''}${ps.map(fichaHtml).join('')}` : ''; }).join('')}
      </section>`).join('')
      : `<div class="lb-vacio"><i class="fas fa-magnifying-glass"></i><p>Nada coincide con «${esc(filtro.q)}». Prueba con el nombre del hotel, el destino o el plan.</p></div>`;
  }
  function pintarCascaron() {
    raiz.innerHTML = `<div class="lb">
      <header class="lb-cab">
        <div class="lb-cab-txt"><h1>Libro de tarifas</h1><p class="lb-sello" data-lb-sello>Leyendo la base…</p></div>
        <div class="lb-cab-acc">
          <label class="lb-fotos" title="Más lento: baja ~2 fotos por producto"><input type="checkbox" data-lb-fotos${conFotos ? ' checked' : ''}><span>Con fotos</span></label>
          <button type="button" class="lb-btn" data-lb-recargar><i class="fas fa-rotate"></i><span>Actualizar</span></button>
          <button type="button" class="lb-btn" data-lb-pdf disabled><i class="fas fa-download"></i><span>Descargar PDF</span></button>
          <button type="button" class="lb-btn lb-btn-pri" data-lb-ver disabled><i class="fas fa-file-pdf"></i><span>Ver PDF</span></button>
        </div>
      </header>
      <div class="lb-barra">
        <button type="button" class="lb-btn lb-btn-indice" data-lb-abrir-indice><i class="fas fa-list"></i><span>Índice</span></button>
        <label class="lb-buscar"><i class="fas fa-magnifying-glass" aria-hidden="true"></i><span class="sr-only">Buscar</span><input type="search" data-lb-q placeholder="Buscar hotel, destino, plan, habitación…" autocomplete="off" value="${esc(filtro.q)}"></label>
        <div class="lb-chips" role="group" aria-label="Tipo">${[['', 'Todo'], ...TIPOS].map(([k, l]) => `<button type="button" class="lb-chip${filtro.tipo === k ? ' on' : ''}" data-lb-tipo="${k}" aria-pressed="${filtro.tipo === k}">${esc(k ? l.split(' ')[0] : l)}</button>`).join('')}</div>
        <span class="lb-cuenta" aria-live="polite"></span>
      </div>
      <div class="lb-cuerpo">
        <nav class="lb-indice" aria-label="Índice del libro"></nav>
        <div class="lb-velo" data-lb-cerrar-indice></div>
        <div class="lb-doc"><div class="lb-cargando"><i class="fas fa-spinner fa-spin"></i> Armando el libro con las tarifas vigentes…</div></div>
      </div>
    </div>`;
    enganchar();
  }
  function pintarSello() {
    const el = raiz.querySelector('[data-lb-sello]');
    const ult = datos.ultima ? fmtFechaHora(new Date(datos.ultima)) : '';
    el.textContent = `Al día: leído de la base el ${fmtFechaHora(cargadoEn)}${ult ? ` · última tarifa cargada el ${ult}` : ''}. Solo precios de venta.`;
  }
  // Las fichas lejanas usan content-visibility:auto con alto estimado: al saltar, cada ficha que se pinta
  // cambia la altura de lo de arriba y el destino se corre. Salto inmediato y re-anclaje hasta que quede quieto.
  let irId = 0;
  function irA(el) {
    if (!el) return;
    const id = ++irId;
    let quieto = 0, antes = null, n = 0;
    const paso = () => {
      if (id !== irId) return;
      const top = el.getBoundingClientRect().top;
      if (antes !== null && Math.abs(top - antes) < 1) quieto++; else quieto = 0;
      el.scrollIntoView({ behavior: 'auto', block: 'start' });
      antes = el.getBoundingClientRect().top;
      if (quieto < 3 && ++n < 40) requestAnimationFrame(paso);
    };
    paso();
  }
  let tBuscar = 0;
  function enganchar() {
    const indice = raiz.querySelector('.lb-indice');
    const abrirIndice = on => { raiz.querySelector('.lb').classList.toggle('lb-indice-abierto', on); if (on) indice.querySelector('a')?.focus(); };
    raiz.querySelector('[data-lb-q]').addEventListener('input', e => { clearTimeout(tBuscar); tBuscar = setTimeout(() => { filtro.q = e.target.value; if (datos) pintarDoc(); }, 140); });
    raiz.addEventListener('click', e => {
      const tipo = e.target.closest('[data-lb-tipo]');
      if (tipo) {
        filtro.tipo = tipo.dataset.lbTipo;
        raiz.querySelectorAll('[data-lb-tipo]').forEach(b => { const on = b === tipo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        if (datos) pintarDoc();
        return;
      }
      const ir = e.target.closest('[data-lb-ir]');
      if (ir) {
        e.preventDefault();
        abrirIndice(false);
        irA(document.getElementById(ir.dataset.lbIr));
        return;
      }
      if (e.target.closest('[data-lb-abrir-indice]')) return abrirIndice(true);
      if (e.target.closest('[data-lb-cerrar-indice]')) return abrirIndice(false);
      if (e.target.closest('[data-lb-recargar]')) return cargar(true);
      const pdf = e.target.closest('[data-lb-pdf],[data-lb-ver]');
      if (pdf) return conPdf(pdf, 'lbVer' in pdf.dataset ? abrirVisor : entregarPdf);
    });
    raiz.addEventListener('change', e => { if (e.target.matches('[data-lb-fotos]')) conFotos = e.target.checked; });
    raiz.addEventListener('keydown', e => { if (e.key === 'Escape') abrirIndice(false); });
  }
  async function cargar(forzar) {
    if (!raiz.querySelector('.lb')) pintarCascaron();
    if (datos && !forzar) return;
    if (cargando) return cargando;
    const btn = raiz.querySelector('[data-lb-recargar]');
    btn.disabled = true;
    cargando = (async () => {
      // El ranking es opcional: si falla, el libro sale en orden alfabético igual.
      const [{ data, error: err }, rk] = await Promise.all([cargarProductos(), cargarRanking ? cargarRanking().then(r => r, () => ({})) : {}]);
      if (err) throw err;
      datos = armar(data || [], new Map((rk?.data || []).map(r => [Number(r.producto_id), r])));
      cargadoEn = new Date();
      pintarSello();
      pintarDoc();
    })().catch(e => {
      error('No se pudo leer el tarifario: ' + (e.message || e));
      if (!datos) raiz.querySelector('.lb-doc').innerHTML = '<div class="lb-vacio"><i class="fas fa-triangle-exclamation"></i><p>No se pudo leer el tarifario. Toca «Actualizar» para reintentar.</p></div>';
    }).finally(() => { cargando = null; btn.disabled = false; });
    return cargando;
  }

  /* ---------- PDF (jsPDF + autotable, mismas libs que el voucher) ---------- */
  const C = { tinta: [31, 35, 48], suave: [107, 114, 128], tenue: [156, 163, 175], linea: [229, 224, 216], naranja: [255, 145, 0], hondo: [224, 87, 10], crema: [255, 246, 233], fila: [250, 249, 246], noche: [17, 21, 31], cab: [30, 35, 48] };
  // Fotos del Worker (CORS abierto). Miniatura chica para la ficha y grande solo para portada y
  // portadillas: con 640 en cada ficha el PDF completo pasaba de 15 MB.
  const PUNTO = { hotel: C.naranja, paquete: [79, 70, 229], excursion: [13, 148, 136], traslado: [100, 116, 139] };
  // Ligero (2026-12-10): ficha 256, portadillas 640 (van oscurecidas), solo la portada a 1280; 8 descargas a la vez.
  const ANCHO_FICHA = 256, ANCHO_PORT = 640, ANCHO_PAGINA = 1280, EN_PARALELO = 8;
  const nivelDe = new Map();
  async function bajarImagen(url) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(url, { signal: ctl.signal });
      const tipo = r.headers.get('content-type') || '';
      if (!r.ok || !/jpe?g|png/.test(tipo)) throw new Error(`foto ${r.status}`);
      const b = new Uint8Array(await r.arrayBuffer());
      let s = '';
      for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
      const fmt = /png/.test(tipo) ? 'PNG' : 'JPEG';
      return { data: `data:image/${fmt.toLowerCase()};base64,${btoa(s)}`, fmt, alias: url };
    } finally { clearTimeout(t); }
  }
  async function bajarFotos(urls, avance) {
    const cola = [...new Set(urls)], fotos = new Map();
    let i = 0, hechas = 0;
    const trabajador = async () => {
      while (i < cola.length) {
        const u = cola[i++];
        try { fotos.set(u, await bajarImagen(u)); } catch { /* sin foto: la ficha sale sin imagen */ }
        avance(++hechas, cola.length);
      }
    };
    await Promise.all(Array.from({ length: EN_PARALELO }, trabajador));
    return fotos;
  }
  const conFoto = ps => ps.filter(p => p.foto);
  // Portada: la foto de un hotel del destino con más productos (la segunda, si hay, para no repetir la portadilla).
  const fotoPortada = ds => { const d = ds.slice().sort((a, b) => b.prods.length - a.prods.length)[0]; const ps = d ? conFoto(d.prods) : []; return (ps[1] || ps[0])?.foto || null; };

  // Ver y descargar reusan el mismo armado mientras no cambien datos ni filtro: bajar las fotos
  // es lo lento, y abrir el visor y después descargar no debe pagarlo dos veces.
  let pdfHecho = null;
  // Primera carga rápida: sin fotos en las fichas (solo portada y portadillas). «Con fotos» las suma (bajar ~2 por producto es lo lento).
  let conFotos = false;
  const clavePdf = () => `${+cargadoEn}|${filtro.tipo}|${norm(filtro.q)}|${conFotos}`;
  const nombrePdf = () => `Tarifario-Lotus360-${hoyIso()}${hayFiltro() ? '-filtrado' : ''}.pdf`;
  async function construirPdf(lbl) {
    const clave = clavePdf();
    if (pdfHecho?.clave === clave) return pdfHecho.doc;
    const ds = visibles();
    const [, logo] = await Promise.all([ensurePdf(), imagenLocal('logo-color.png').catch(() => null)]);
    const grandes = [[fotoPortada(ds), ANCHO_PAGINA], ...ds.map(d => [conFoto(d.prods)[0]?.foto, ANCHO_PORT])].filter(([f]) => f).map(([f, w]) => fotoMini(f, w));
    const chicas = conFotos ? ds.flatMap(d => d.prods.flatMap(p => p.fotos.map(f => fotoMini(f, ANCHO_FICHA)))) : [];
    const fotos = await bajarFotos([...grandes, ...chicas], (n, de) => { lbl.textContent = `Fotos ${n}/${de}…`; });
    lbl.textContent = 'Armando PDF…';
    await new Promise(r => setTimeout(r, 30));
    const doc = armarPdf(ds, logo, (f, ancho) => f && fotos.get(fotoMini(f, ancho)) || null);
    pdfHecho = { clave, doc };
    return doc;
  }
  async function conPdf(btn, usar) {
    const lbl = btn.querySelector('span'), antes = lbl.textContent, bs = raiz.querySelectorAll('[data-lb-pdf],[data-lb-ver]');
    bs.forEach(b => { b.disabled = true; }); lbl.textContent = 'Armando PDF…';
    try { await usar(await construirPdf(lbl)); }
    catch (e) { error('No se pudo armar el PDF: ' + (e.message || e)); }
    finally { bs.forEach(b => { b.disabled = false; }); lbl.textContent = antes; }
  }
  const tactil = () => matchMedia('(pointer: coarse)').matches;
  // En el teléfono «bajar» es compartir (WhatsApp, Archivos); si el sistema no deja, se guarda.
  async function entregarPdf(doc) {
    const nombre = nombrePdf();
    if (tactil() && navigator.canShare) {
      const file = new File([doc.output('blob')], nombre, { type: 'application/pdf' });
      if (navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: nombre }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
    }
    doc.save(nombre);
  }

  /* ---------- Visor del PDF dentro del CRM ----------
     pdf.js a canvas y no <iframe>: iOS y Android no muestran un PDF embebido. Cada página se
     pinta al ancho que ocupa en pantalla × devicePixelRatio (nítida en retina sin pagar píxeles
     de más) y solo las cercanas a la vista; las lejanas sueltan su canvas, que el catálogo
     completo pasa de 90 páginas y un teléfono no aguanta 90 lienzos. Todas las páginas miden
     lo mismo (A4 horizontal), así que la posición de cada una se calcula sin medir el DOM. */
  // Zoom inicial 120 % (dueño 2026-12-09) sin pasarse del ancho; el canvas se pinta al menos a 2× y
  // hasta 1,5× la densidad de la pantalla: a 1× la letra chica del PDF salía borrosa en monitores comunes.
  // Tope 10 MP por canvas y solo se guardan la vista ±1: iOS corta la memoria de canvas cerca de 384 MB.
  const GAP = 12, MAX_PX = tactil() ? 8e6 : 16e6, ZOOM_MAX = 4, ZOOM_INI = 1.2;
  let visor = null;
  async function abrirVisor(doc) {
    if (visor) return;
    const el = document.createElement('div');
    el.className = 'lbv'; el.tabIndex = -1;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Libro de tarifas en PDF');
    el.innerHTML = `<div class="lbv-barra">
        <button type="button" class="lbv-b" data-lbv="cerrar" aria-label="Cerrar"><i class="fas fa-arrow-left"></i></button>
        <div class="lbv-tit"><b>${esc(nombrePdf())}</b><small data-lbv-pag>Abriendo…</small></div>
        <button type="button" class="lbv-b" data-lbv="buscar" aria-label="Buscar en el libro" title="Buscar (Ctrl+F)"><i class="fas fa-magnifying-glass"></i><span>Buscar</span></button>
        <button type="button" class="lbv-b" data-lbv="indice" aria-label="Ir al índice" title="Volver al índice"><i class="fas fa-list-ol"></i><span>Índice</span></button>
        <label class="lbv-ir"><i class="fas fa-list" aria-hidden="true"></i><span class="sr-only">Ir a</span><select data-lbv-ir disabled><option value="">Ir a…</option></select></label>
        <div class="lbv-zoom" role="group" aria-label="Zoom">
          <button type="button" class="lbv-b" data-lbv="menos" aria-label="Alejar"><i class="fas fa-minus"></i></button>
          <button type="button" class="lbv-b lbv-pct" data-lbv="ajustar" title="Ajustar a la pantalla">100%</button>
          <button type="button" class="lbv-b" data-lbv="mas" aria-label="Acercar"><i class="fas fa-plus"></i></button>
        </div>
        <button type="button" class="lbv-b lbv-pri" data-lbv="bajar"><i class="fas ${tactil() ? 'fa-share-nodes' : 'fa-download'}"></i><span>${tactil() ? 'Compartir' : 'Descargar'}</span></button>
      </div>
      <div class="lbv-cuerpo">
        <aside class="lbv-panel" aria-label="Buscar en el libro">
          <label class="lbv-q"><i class="fas fa-magnifying-glass" aria-hidden="true"></i><span class="sr-only">Buscar en el libro</span><input type="search" data-lbv-q placeholder="Buscar hotel, destino, plan…" autocomplete="off"></label>
          <div class="lbv-res" data-lbv-res></div>
        </aside>
        <div class="lbv-vp"><div class="lbv-hoja"><div class="lbv-aviso"><i class="fas fa-spinner fa-spin"></i> Abriendo el PDF…</div></div></div>
      </div>`;
    const vp = el.querySelector('.lbv-vp'), hoja = el.querySelector('.lbv-hoja'), sel = el.querySelector('[data-lbv-ir]');
    const qIn = el.querySelector('[data-lbv-q]'), res = el.querySelector('[data-lbv-res]'), ents = doc.lbEntradas || [];
    const angosto = () => matchMedia('(max-width:899px)').matches;
    if (!angosto()) el.classList.add('lbv-con-panel');
    // Buscador lateral: resuelve contra el índice del propio PDF (destino/producto → página), sin leer el texto de las páginas.
    const pintarRes = () => {
      const ws = norm(qIn.value).split(/\s+/).filter(Boolean), hay = ws.length > 0;
      const f = ents.filter(e => ws.every(w => e.b.includes(w))).slice(0, 200);
      res.innerHTML = f.length ? f.map(e => `<button type="button" class="lbv-r" data-p="${e.p}" data-t="${e.t}"><i class="lbv-pt"></i><span><b>${esc(e.n)}</b>${hay && e.t !== 'destino' ? `<small>${esc(e.d)}</small>` : ''}</span><em>${e.p}</em></button>`).join('') : `<div class="lbv-nada">Nada coincide con «${esc(qIn.value)}».</div>`;
    };
    const panel = on => { el.classList.toggle('lbv-con-panel', on); if (on) { qIn.focus(); qIn.select(); } };
    let tQ = 0;
    qIn.addEventListener('input', () => { clearTimeout(tQ); tQ = setTimeout(pintarRes, 100); });
    pintarRes();
    const s = visor = { el, vp, hoja, pdf: null, n: 0, ratio: Math.SQRT2, zoom: 1, pw: 0, ph: 0, paginas: [], lienzos: new Map(), claves: new Map(), enlaces: new Set(), destinos: new WeakMap(), ocupado: false, foco: document.activeElement };
    document.body.append(el); el.focus();
    s.soltarNav = capa?.(() => cerrarVisor(true));

    const baseDe = () => Math.max(160, Math.min(vp.clientWidth - 2 * GAP, (vp.clientHeight - 2 * GAP) * s.ratio));
    const layout = () => {
      const base = baseDe();
      s.pw = Math.round(base * s.zoom); s.ph = Math.round(s.pw / s.ratio);
      hoja.style.setProperty('--pw', s.pw + 'px'); hoja.style.setProperty('--ph', s.ph + 'px');
      el.querySelector('.lbv-pct').textContent = Math.round(s.zoom * 100) + '%';
    };
    const paso = () => s.ph + GAP;
    const rango = () => [Math.max(0, Math.floor((vp.scrollTop - GAP) / paso())), Math.min(s.n - 1, Math.floor((vp.scrollTop + vp.clientHeight) / paso()))];
    const pagActual = () => Math.min(s.n - 1, Math.max(0, Math.floor((vp.scrollTop + vp.clientHeight / 2 - GAP) / paso())));
    const irPagina = i => { vp.scrollTop = i * paso(); };
    const marcarPagina = () => { if (s.n) el.querySelector('[data-lbv-pag]').textContent = `Página ${pagActual() + 1} de ${s.n}`; };

    async function bombear() {
      if (s.ocupado || !s.pdf || visor !== s) return;
      const [a, b] = rango();
      s.lienzos.forEach((c, i) => { if (i < a - 1 || i > b + 1) { c.width = c.height = 0; c.remove(); s.lienzos.delete(i); s.claves.delete(i); } });
      // Fluidez: mientras hay scroll/zoom se pinta solo lo visible y a baja resolución (barato);
      // al quedar quieto se repinta fino. Así el desplazamiento no espera lienzos de varios MP.
      const dev = window.devicePixelRatio || 1;
      const dpr = s.activo ? Math.max(1, Math.min(dev, 1.5)) : Math.min(4, Math.max(3, dev * 2));
      let cw = Math.round(s.pw * dpr), ch = Math.round(s.ph * dpr);
      if (cw * ch > MAX_PX) { const k = Math.sqrt(MAX_PX / (cw * ch)); cw = Math.floor(cw * k); ch = Math.floor(ch * k); }
      const clave = `${cw}x${ch}`, fuera = i => i < a || i > b;
      const cola = [];
      const ext = s.activo ? 0 : 1;
      for (let i = Math.max(0, a - ext); i <= Math.min(s.n - 1, b + ext); i++) cola.push(i);
      const i = cola.sort((x, y) => fuera(x) - fuera(y)).find(i => s.activo ? !s.claves.has(i) : s.claves.get(i) !== clave);
      if (i === undefined) return;
      s.ocupado = true;
      try {
        const page = await s.pdf.getPage(i + 1);
        const c = document.createElement('canvas'); c.width = cw; c.height = ch;
        const ctx = c.getContext('2d', { alpha: false });
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);
        await page.render({ canvasContext: ctx, viewport: page.getViewport({ scale: cw / page.getViewport({ scale: 1 }).width }) }).promise;
        if (visor !== s) { c.width = c.height = 0; return; }
        const viejo = s.lienzos.get(i);
        if (viejo) { viejo.replaceWith(c); viejo.width = viejo.height = 0; } else s.paginas[i].prepend(c);
        s.lienzos.set(i, c); s.claves.set(i, clave);
        if (!s.enlaces.has(i)) { s.enlaces.add(i); await enlaces(page, s.paginas[i]); }
        page.cleanup();
      } catch (e) {
        if (visor === s) { console.warn('visor libro: página', i + 1, e); s.claves.set(i, clave); }
      } finally { s.ocupado = false; }
      bombear();
    }
    // Índice y enlaces internos del PDF (jsPDF los escribe como anotaciones Link): botones
    // encima del canvas, en % de la página para que sigan en su lugar con cualquier zoom.
    async function enlaces(page, div) {
      const v = page.getViewport({ scale: 1 });
      for (const an of await page.getAnnotations().catch(() => [])) {
        if (an.subtype !== 'Link' || !(an.dest || an.url)) continue;
        const [x1, y1, x2, y2] = v.convertToViewportRectangle(an.rect);
        const l = document.createElement(an.url ? 'a' : 'button');
        l.className = 'lbv-link';
        Object.assign(l.style, { left: Math.min(x1, x2) / v.width * 100 + '%', top: Math.min(y1, y2) / v.height * 100 + '%', width: Math.abs(x2 - x1) / v.width * 100 + '%', height: Math.abs(y2 - y1) / v.height * 100 + '%' });
        if (an.url) Object.assign(l, { href: an.url, target: '_blank', rel: 'noopener' });
        else { l.type = 'button'; l.setAttribute('aria-label', 'Ir a la página enlazada'); s.destinos.set(l, an.dest); }
        div.append(l);
      }
    }
    async function irDestino(dest) {
      const d = typeof dest === 'string' ? await s.pdf.getDestination(dest) : dest;
      if (!d) return;
      irPagina(typeof d[0] === 'object' ? await s.pdf.getPageIndex(d[0]) : d[0]);
    }
    function zoomA(z, ax = vp.clientWidth / 2, ay = vp.clientHeight / 2) {
      z = Math.min(ZOOM_MAX, Math.max(1, z));
      if (Math.abs(z - s.zoom) < .01 || !s.n) return;
      const r = z / s.zoom, x = vp.scrollLeft + ax, y = vp.scrollTop + ay;
      s.zoom = z; layout();
      vp.scrollLeft = x * r - ax; vp.scrollTop = y * r - ay;
      programar();
    }
    let tProg = 0, rafScroll = 0, tIdle = 0;
    const actividad = () => { s.activo = true; clearTimeout(tIdle); tIdle = setTimeout(() => { s.activo = false; bombear(); }, 200); };
    const programar = () => { actividad(); clearTimeout(tProg); tProg = setTimeout(bombear, 60); };

    el.addEventListener('click', e => {
      const link = e.target.closest('.lbv-link');
      if (link && s.destinos.has(link)) { irDestino(s.destinos.get(link)); return; }
      const r = e.target.closest('[data-p]');
      if (r) { if (angosto()) el.classList.remove('lbv-con-panel'); irPagina(Number(r.dataset.p) - 1); return; }
      const b = e.target.closest('[data-lbv]');
      if (!b) { if (e.target === vp || e.target === hoja) cerrarVisor(); return; }
      const a = b.dataset.lbv;
      if (a === 'cerrar') cerrarVisor();
      else if (a === 'bajar') entregarPdf(doc);
      else if (a === 'buscar') panel(!el.classList.contains('lbv-con-panel'));
      else if (a === 'indice') { if (angosto()) el.classList.remove('lbv-con-panel'); irPagina((doc.lbIndice || 2) - 1); }
      else if (a === 'ajustar') zoomA(1);
      else zoomA(s.zoom * (a === 'mas' ? 1.25 : 0.8));
    });
    el.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); cerrarVisor(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); panel(true); return; }
      if (e.target === sel || e.target === qIn || e.ctrlKey || e.metaKey) return;
      if (e.key === '+' || e.key === '=') zoomA(s.zoom * 1.25);
      else if (e.key === '-') zoomA(s.zoom * 0.8);
      else if (e.key === '0') zoomA(1);
    });
    sel.addEventListener('change', () => { const o = sel.selectedOptions[0]; if (o?.dest) irDestino(o.dest); sel.value = ''; vp.focus(); });
    vp.addEventListener('scroll', () => { actividad(); cancelAnimationFrame(rafScroll); rafScroll = requestAnimationFrame(() => { marcarPagina(); bombear(); }); }, { passive: true });
    // Ctrl + rueda: así llega el pellizco del trackpad en escritorio. La vista previa es un transform
    // (compositor, sin relayout de todas las páginas); el zoom real se aplica al pausar la rueda.
    let rueda = null, tRueda = 0;
    vp.addEventListener('wheel', e => {
      if (!e.ctrlKey || !s.n) return;
      e.preventDefault();
      if (!rueda) {
        const r = vp.getBoundingClientRect(), ax = e.clientX - r.left, ay = e.clientY - r.top;
        rueda = { z: s.zoom, k: 1, ax, ay };
        hoja.style.transformOrigin = `${vp.scrollLeft + ax}px ${vp.scrollTop + ay}px`;
      }
      rueda.k = Math.min(ZOOM_MAX, Math.max(1, rueda.z * rueda.k * Math.exp(-e.deltaY / 300))) / rueda.z;
      hoja.style.transform = `scale(${rueda.k})`;
      actividad();
      clearTimeout(tRueda);
      tRueda = setTimeout(() => { const w = rueda; rueda = null; hoja.style.transform = ''; zoomA(w.z * w.k, w.ax, w.ay); }, 140);
    }, { passive: false });
    // Pellizco en el teléfono: mientras dura se escala la hoja con CSS (fluido) y al soltar se
    // fija el zoom y se repintan las páginas a la resolución nueva.
    let pinza = null;
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    vp.addEventListener('touchstart', e => {
      if (e.touches.length !== 2 || !s.n) return;
      const r = vp.getBoundingClientRect(), [p, q] = e.touches;
      pinza = { d: dist(e.touches), z: s.zoom, k: 1, ax: (p.clientX + q.clientX) / 2 - r.left, ay: (p.clientY + q.clientY) / 2 - r.top };
      hoja.style.transformOrigin = `${vp.scrollLeft + pinza.ax}px ${vp.scrollTop + pinza.ay}px`;
    }, { passive: true });
    vp.addEventListener('touchmove', e => {
      if (!pinza || e.touches.length !== 2) return;
      e.preventDefault();
      pinza.k = Math.min(ZOOM_MAX, Math.max(1, pinza.z * dist(e.touches) / pinza.d)) / pinza.z;
      hoja.style.transform = `scale(${pinza.k})`;
    }, { passive: false });
    const soltarPinza = e => {
      if (!pinza || e.touches.length >= 2) return;
      const p = pinza; pinza = null;
      hoja.style.transform = '';
      zoomA(p.z * p.k, p.ax, p.ay);
    };
    vp.addEventListener('touchend', soltarPinza);
    vp.addEventListener('touchcancel', soltarPinza);
    // Rotar el teléfono, partir la ventana o cambiar el zoom del navegador (cambia el DPR y el
    // ancho en px CSS): se reacomoda en la misma página y se repinta a la resolución nueva.
    s.ro = new ResizeObserver(() => {
      if (!s.n) return;
      const i = pagActual(), dentro = (vp.scrollTop - i * paso()) / paso();
      layout();
      vp.scrollTop = (i + dentro) * paso();
      programar();
    });

    try {
      const pdf = await abrirPdf(await doc.output('arraybuffer'));
      if (visor !== s) { pdf.destroy(); return; }
      s.pdf = pdf; s.n = pdf.numPages;
      const v1 = (await pdf.getPage(1)).getViewport({ scale: 1 });
      s.ratio = v1.width / v1.height;
      hoja.innerHTML = Array.from({ length: s.n }, (_, i) => `<div class="lbv-pag" data-i="${i}" aria-label="Página ${i + 1}"></div>`).join('');
      s.paginas = [...hoja.children];
      s.zoom = Math.max(1, Math.min(ZOOM_INI, (vp.clientWidth - 2 * GAP) / baseDe()));
      layout(); marcarPagina(); s.ro.observe(vp); vp.tabIndex = 0;
      bombear();
      const indice = await pdf.getOutline().catch(() => null);
      if (indice?.length && visor === s) {
        sel.innerHTML = '<option value="">Ir a…</option>';
        for (const d of indice) {
          const g = document.createElement('optgroup'); g.label = d.title;
          [{ ...d, title: `${d.title} · portada` }, ...(d.items || [])].forEach(it => { const o = new Option(it.title, ''); o.dest = it.dest; g.append(o); });
          sel.append(g);
        }
        sel.disabled = false;
      }
    } catch (e) {
      console.error('visor libro', e);
      if (visor === s) hoja.innerHTML = '<div class="lbv-aviso"><i class="fas fa-triangle-exclamation"></i> No se pudo mostrar el PDF aquí. Usa «Descargar».</div>';
    }
  }
  function cerrarVisor(desdeNav) {
    const s = visor; if (!s) return;
    visor = null;
    s.ro?.disconnect();
    s.lienzos.forEach(c => { c.width = c.height = 0; });
    s.pdf?.destroy(); s.el.remove();
    if (!desdeNav) s.soltarNav?.();
    s.foco?.focus?.();
  }

  function armarPdf(ds, logo, foto) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape', compress: true });
    // Horizontal: en un monitor (con las barras del visor de PDF) la página entra entera a lo ancho.
    doc.setDisplayMode('fullwidth', 'continuous', 'UseOutlines');
    const W = 297, H = 210, M = 14, ANCHO = W - 2 * M, PIE = H - 10, TOPE = M + 8;
    const fill = c => doc.setFillColor(...c), color = c => doc.setTextColor(...c), draw = c => doc.setDrawColor(...c);
    const fuente = (tam, estilo = 'normal') => { doc.setFont('helvetica', estilo); doc.setFontSize(tam); };
    const txt = (s, x, y, o) => doc.text(pdfTxt(s), x, y, o);
    const partir = (s, w) => doc.splitTextToSize(pdfTxt(s), w);
    const total = ds.reduce((s, d) => s + d.prods.length, 0);
    const nTarifas = ds.reduce((s, d) => s + d.prods.reduce((a, p) => a + p.n, 0), 0);
    const fecha = fmtFechaHora(cargadoEn || new Date());
    const sinPie = new Set([1]);

    const opaco = (a, fn) => { doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: a, 'stroke-opacity': a })); fn(); doc.restoreGraphicsState(); };
    // Degradado sin costuras: rectángulos anidados que terminan todos en y1, cada uno con poca opacidad.
    const degradado = (y0, y1, c, hasta, haciaArriba = false, pasos = 28) => {
      const a = 1 - Math.pow(1 - hasta, 1 / pasos), h = (y1 - y0) / pasos;
      fill(c);
      for (let i = 0; i < pasos; i++) opaco(a, () => doc.rect(0, haciaArriba ? y0 : y0 + i * h, W, y1 - y0 - i * h, 'F'));
    };
    // Horizontal: opaco en x0, transparente en x1.
    const degradadoX = (x0, x1, c, hasta, pasos = 28) => {
      const a = 1 - Math.pow(1 - hasta, 1 / pasos), w = (x1 - x0) / pasos;
      fill(c);
      for (let i = 0; i < pasos; i++) opaco(a, () => doc.rect(x0, 0, x1 - x0 - i * w, H, 'F'));
    };
    // addImage no recorta: se recorta con un trazado de clip para que la foto llene el marco sin deformarse.
    const cubrir = (img, x, y, w, h, r = 0) => {
      img.w ||= doc.getImageProperties(img.data).width; img.h ||= doc.getImageProperties(img.data).height;
      const k = Math.max(w / img.w, h / img.h), iw = img.w * k, ih = img.h * k;
      doc.saveGraphicsState();
      if (r) doc.roundedRect(x, y, w, h, r, r, null); else doc.rect(x, y, w, h, null);
      doc.clip(); doc.discardPath();
      doc.addImage(img.data, img.fmt, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih, img.alias, 'FAST');
      doc.restoreGraphicsState();
    };
    const marcaAgua = (x, y, w) => { if (!logo) return; const ip = doc.getImageProperties(logo); opaco(0.08, () => doc.addImage(logo, 'PNG', x, y, w, w * ip.height / ip.width, 'lb-logo')); };
    const espaciado = (s, x, y, tam, c, sep = 1.2, estilo = 'bold', derecha = false) => {
      fuente(tam, estilo); color(c);
      const t = pdfTxt(s).toUpperCase();
      doc.text(t, derecha ? x - doc.getTextWidth(t) - sep * (t.length - 1) : x, y, { charSpace: sep });
    };
    const fondoNoche = () => { fill(C.noche); doc.rect(0, 0, W, H, 'F'); };

    /* Portada: panel de marca a la izquierda y foto a la derecha, pensada para verse entera en pantalla. */
    const fp = foto(fotoPortada(ds), ANCHO_PAGINA), PX = 118, PW = PX - M - 10;
    fondoNoche();
    if (fp) {
      cubrir(fp, PX - 30, 0, W - PX + 30, H);
      opaco(0.12, () => { fill(C.noche); doc.rect(PX - 30, 0, W - PX + 30, H, 'F'); });
      degradadoX(PX - 30, PX + 40, C.noche, 0.98);
      fill(C.noche); doc.rect(0, 0, PX - 27, H, 'F');
      degradado(H - 50, H, C.noche, 0.5);
    } else marcaAgua(W - 130, 20, 170);
    if (logo) { const ip = doc.getImageProperties(logo), w = 14; doc.addImage(logo, 'PNG', M, M, w, w * ip.height / ip.width, 'lb-logo'); }
    espaciado('Destino y Eventos', M + 19, M + 7.5, 8, [255, 255, 255], 1.3);
    espaciado('Lotus 360', M + 19, M + 12.8, 8, C.naranja, 1.3);
    espaciado('Hoteles · paquetes · excursiones · traslados', M, 72, 7, C.naranja, 1.1);
    color([255, 255, 255]); fuente(54, 'bold'); txt('Tarifario', M - 1.2, 94);
    fuente(10.5); color([209, 213, 219]); txt(`Actualizado al ${fecha}`, M, 104);
    const cifras = [[total, total === 1 ? 'producto' : 'productos'], [nTarifas, 'tarifas vigentes'], [ds.length, ds.length === 1 ? 'destino' : 'destinos']];
    const colCifra = PW / 3;
    cifras.forEach(([n, et], i) => {
      const x = M + i * colCifra;
      if (i) { draw([55, 62, 78]); doc.setLineWidth(0.25); doc.line(x - 5, 120, x - 5, 137); }
      color([255, 255, 255]); fuente(22, 'bold'); txt(String(n), x, 130);
      fuente(7.6); color(C.tenue); txt(et, x, 136);
    });
    if (hayFiltro()) { espaciado(`Selección: ${[filtro.tipo && TIPO_LABEL[filtro.tipo], filtro.q.trim() && `«${filtro.q.trim()}»`].filter(Boolean).join(' · ')}`, M, 150, 7, C.naranja, 0.5); }
    espaciado('Documento interno', M, H - 34, 6.6, C.tenue, 1.1);
    fuente(7); color(C.tenue);
    partir('Precios de venta al público tal como están cargados en el CRM, sujetos a disponibilidad y a cambios del proveedor: confirmar antes de cobrar. Este PDF es una foto del momento en que se descargó; la versión siempre al día está en el CRM, Tarifario > Libro de tarifas.', PW)
      .forEach((l, k) => txt(l, M, H - 28 + k * 3.4));
    fill(C.naranja); doc.rect(0, H - 3, W * 0.62, 3, 'F'); fill(C.hondo); doc.rect(W * 0.62, H - 3, W * 0.38, 3, 'F');

    /* Índice: se reservan sus páginas y se llena al final, cuando ya se sabe dónde cayó cada producto. */
    const Y0 = M + 38, RP = 5.6, POR_COL = Math.floor((PIE - 8 - Y0) / RP) + 1, COLS = 3;
    // Mismo recorrido que el llenado de abajo, para reservar las páginas justas (la cuenta
    // aproximada de antes dejaba una página de índice vacía con el catálogo real).
    const pagsIndice = (() => {
      let c = 0, f = 0, pg = 0;
      const paso = () => { if (f >= POR_COL) { f = 0; if (++c >= COLS) { c = 0; pg++; } } f++; };
      for (const d of ds) { if (f && f >= POR_COL - 2) f = POR_COL; else if (f) f++; paso(); d.prods.forEach(paso); }
      return pg + 1;
    })();
    for (let i = 0; i < pagsIndice; i++) doc.addPage();
    const primeraIndice = 2;
    const paginaDe = new Map();

    // Tablas en grilla completa (estilo tarifario de operador): cada dato en su celda, cabecera gris,
    // temporada combinada a lo alto de sus habitaciones y las condiciones como filas dentro de la misma grilla.
    const NEGRO = [12, 14, 22], BORDE = [206, 203, 197], GRIS = [236, 234, 230], NOTA = [246, 245, 242];
    const cabTabla = { fillColor: GRIS, textColor: C.tinta, fontStyle: 'bold', fontSize: 6.8, halign: 'center', valign: 'middle', cellPadding: 1.9, lineWidth: 0.2, lineColor: BORDE };
    const estiloTabla = { font: 'helvetica', fontSize: 7.4, textColor: NEGRO, lineColor: BORDE, lineWidth: 0.2, cellPadding: { top: 1.6, bottom: 1.6, left: 2.2, right: 2.2 }, valign: 'middle', halign: 'center', overflow: 'linebreak' };
    // Niveles de apretado: un hotel o paquete se prueba en el 0 y, si se pasa de una página, en los
    // siguientes (letra, rellenos y fotos más chicos). Sin esto cada hotel dejaba una segunda página
    // casi vacía con las políticas y las fotos (dueño 2026-12-09: 345 páginas).
    const NIVELES = [
      { f: 9.6, fc: 8.4, fn: 8.6, pad: 1.8, padc: 2.1, sep: 5, ch: 48, txt: 10.4, tit: 21, plan: 12, et: 8.6 },
      { f: 8.8, fc: 7.8, fn: 7.9, pad: 1.4, padc: 1.6, sep: 4.2, ch: 42, txt: 9.6, tit: 18.5, plan: 11, et: 8.1 },
      { f: 8, fc: 7.2, fn: 7.2, pad: 1, padc: 1.2, sep: 3.2, ch: 36, txt: 8.8, tit: 16, plan: 10, et: 7.6 },
      // Último recurso, igual al apretado de antes (6.2 pt): lo que entraba en una página sigue entrando.
      { f: 7, fc: 6.4, fn: 6.4, pad: 0.7, padc: 0.9, sep: 2.6, ch: 30, txt: 7.8, tit: 14, plan: 9, et: 7.2 },
      { f: 6.2, fc: 5.9, fn: 5.7, pad: 0.7, padc: 0.9, sep: 2.6, ch: 30, txt: 7.2, tit: 14, plan: 8.8, et: 7 },
    ];
    let nv = NIVELES[0];
    let y = 0;
    const nuevaPagina = () => { doc.addPage(); y = TOPE; };
    const espacio = h => { if (y + h > PIE - 8) nuevaPagina(); };
    const mayus = s => pdfTxt(s).toUpperCase();
    const tabla = (head, body, extra = {}) => {
      doc.autoTable({
        startY: y, margin: { left: M, right: M, bottom: 18, top: TOPE }, head: head.map(r => r.map(mayus)), body, theme: 'grid', styles: { ...estiloTabla, fontSize: nv.f, cellPadding: { top: nv.pad, bottom: nv.pad, left: 2.2, right: 2.2 } }, headStyles: { ...cabTabla, fontSize: nv.fc, cellPadding: nv.padc },
        rowPageBreak: 'avoid', showHead: 'everyPage', ...extra,
        didDrawCell: d => { if (d.section === 'body' && d.cell.raw?.lbHoy) { fill(C.naranja); doc.rect(d.cell.x, d.cell.y, 1, d.cell.height, 'F'); } },
      });
      y = doc.lastAutoTable.finalY + nv.sep;
    };
    const parrafo = (s, tam = 7.6, c = C.suave, estilo = 'normal', ancho = ANCHO, x = M) => {
      fuente(tam, estilo); color(c);
      const alto = tam * 0.48;
      for (const l of partir(s, ancho)) { espacio(alto + 1); txt(l, x, y + alto * 0.8); y += alto; }
      y += 0.8;
    };
    const filasNota = (notas, n) => notas.map(s => [{ content: pdfTxt('* ' + s), colSpan: n, styles: { halign: 'left', fillColor: NOTA, fontSize: nv.fn, cellPadding: { top: nv.pad * 0.94, bottom: nv.pad * 0.94, left: 2.4, right: 2.4 } } }]);
    const notasDe = q => [...(q.incluye.length ? ['Incluye: ' + q.incluye.join(' · ')] : []), ...q.notas];

    const planPdf = q => {
      // Título + cabecera + primera temporada juntos: si no, la cabecera queda huérfana al pie.
      const fila = nv.f * 0.41 + 2 * nv.pad, primeras = q.lista ? 2 : q.persona ? grillaPersona(q)[0]?.filas.length || 1 : grillaPlan(q).grupos[0]?.filas.length || 1;
      espacio(nv.plan * 0.62 + nv.fc * 0.41 + 2 * nv.padc + primeras * fila + 2);
      fuente(nv.plan, 'bold'); color(C.tinta); txt(mayus(q.nombre), M, y + 4);
      if (q.unidad) { fuente(nv.fc, 'bold'); color(C.suave); txt(mayus(q.unidad), W - M, y + 4, { align: 'right' }); }
      y += nv.plan * 0.62;
      const notas = notasDe(q);
      if (q.lista) {
        const ks = columnasLista(q), n = 2 + (ks ? ks.length : 1);
        const body = q.lista.map(l => [{ content: pdfTxt(l.titulo), styles: { halign: 'left', fontStyle: 'bold' } }, pdfTxt(l.fechas || '—'),
          ...(ks ? ks.map(k => { const m = l.precios.find(([e]) => e === k)?.[1]; return m ? { content: pdfTxt(m), styles: { fontStyle: 'bold' } } : '—'; }) : [pdfTxt(l.precios.map(([e, m]) => `${e} ${m}`).join('\n') || 'Consultar')])]);
        tabla([['Tarifa', 'Vigencia', ...(ks || ['Precios'])]], [...body, ...filasNota(notas, n)], { columnStyles: { 0: { cellWidth: 78 }, 1: { cellWidth: 52 } } });
        return;
      }
      if (q.persona) {
        const body = grillaPersona(q).flatMap(({ f, filas }) => {
          const vig = [mayus(f.nom), f.hoy ? 'Vigente hoy' : '', f.fechas, f.min ? `Mínimo ${f.min} noche${String(f.min) === '1' ? '' : 's'}` : ''].filter(Boolean).map(pdfTxt).join('\n');
          return filas.map((x, i) => {
            const p = personaPrecio(x.modo, x.moneda, T);
            const precio = `${p.monto} ${p.unidad}${p.detalle ? '\n' + p.detalle : ''}`;
            return [
              ...(i ? [] : [{ content: vig, rowSpan: filas.length, lbHoy: f.hoy, styles: f.hoy ? { fillColor: C.crema } : {} }]),
              { content: pdfTxt(`${x.hab}${x.dia ? ` · ${x.dia}` : ''}`), styles: { fontStyle: 'bold' } },
              pdfTxt(x.cap),
              { content: pdfTxt(precio), styles: { halign: 'left', fontStyle: p.detalle ? 'normal' : 'bold' } },
            ];
          });
        });
        tabla([['Vigencia', 'Habitación', 'Capacidad', 'Precio por persona / noche']], [...body, ...filasNota(notas, 4)],
          { columnStyles: { 0: { cellWidth: 62 }, 1: { cellWidth: 54 }, 2: { cellWidth: 36 } } });
        return;
      }
      const { ks, grupos } = grillaPlan(q), n = 2 + ks.length;
      const body = grupos.flatMap(({ f, filas }) => {
        const vig = [mayus(f.nom), f.hoy ? 'Vigente hoy' : '', f.fechas, f.min ? `Mínimo ${f.min} noche${String(f.min) === '1' ? '' : 's'}` : ''].filter(Boolean).map(pdfTxt).join('\n');
        return filas.map((x, i) => [
          ...(i ? [] : [{ content: vig, rowSpan: filas.length, lbHoy: f.hoy, styles: f.hoy ? { fillColor: C.crema } : {} }]),
          { content: pdfTxt(`${x.hab}${x.cap ? ` (máx. ${x.cap})` : ''}`), styles: { fontStyle: 'bold' } }, ...ks.map(k => x.ps[k] ? { content: pdfTxt(x.ps[k]), styles: { fontStyle: 'bold' } } : '—'),
        ]);
      });
      tabla([['Vigencia', 'Tipo de habitación', ...ks.map(ocupacion)]], [...body, ...filasNota(notas, n)],
        { columnStyles: { 0: { cellWidth: 52 }, 1: { cellWidth: Math.min(62, Math.max(40, ANCHO - 52 - ks.length * 22)) } } });
    };

    // Descripción al lado de las fotos, en tarjetas como el tarifario de operador; si el texto es largo va arriba a todo el ancho.
    const SEP = 5;
    const tarjeta = (img, x, yy, w, h) => {
      fill([228, 225, 219]); doc.roundedRect(x + 0.7, yy + 0.9, w, h, 2.2, 2.2, 'F');
      cubrir(img, x, yy, w, h, 2.2);
      draw(BORDE); doc.setLineWidth(0.2); doc.roundedRect(x, yy, w, h, 2.2, 2.2, 'S');
    };
    // Si al pie de la página quedan al menos 34 mm, las tarjetas se achican antes que saltar de página.
    const alto = h => { const libre = PIE - 8 - y - 4; if (libre >= h) return h; if (libre >= 34) return libre; nuevaPagina(); return h; };
    const tarjetas = (p, desc) => {
      const imgs = p.fotos.map(f => foto(f, ANCHO_FICHA)).filter(Boolean);
      if (!imgs.length && !desc) return;
      const CH = nv.ch, CW = CH * 66 / 46, LH = nv.txt * 0.48;
      const anchoFotos = imgs.length * CW + (imgs.length - 1) * SEP, anchoTxt = ANCHO - anchoFotos - 8;
      fuente(nv.txt); const ls = desc ? partir(desc, anchoTxt) : [];
      if (!imgs.length || ls.length * LH > CH + 16) {
        if (desc) parrafo(desc, nv.txt, C.tinta);
        if (!imgs.length) return;
        const h = alto(CH), w = CW * h / CH;
        imgs.forEach((im, i) => tarjeta(im, M + i * (w + SEP), y, w, h));
        y += h + 6; return;
      }
      const altoTxt = ls.length * LH;
      if (PIE - 12 - y < altoTxt) nuevaPagina();
      const k = Math.min(1, alto(Math.max(CH, altoTxt)) / CH), w = CW * k, aF = imgs.length * w + (imgs.length - 1) * SEP;
      fuente(nv.txt); color(C.tinta); ls.forEach((l, i) => txt(l, M, y + LH * 0.85 + i * LH));
      imgs.forEach((im, i) => tarjeta(im, W - M - aF + i * (w + SEP), y, w, CH * k));
      y += Math.max(CH * k, altoTxt) + nv.sep + 1;
    };

    const fichaPdf = (p, primera) => {
      // Hotel o paquete: página propia, como cada hotel en un tarifario de operador. Excursiones y traslados van seguidos.
      if (!primera && y > TOPE + 1) {
        if (p.tipo === 'hotel' || p.tipo === 'paquete') nuevaPagina();
        else { espacio(60); if (y > TOPE + 1) { draw(C.linea); doc.setLineWidth(0.3); doc.line(M, y - 2, W - M, y - 2); y += 4; } }
      }
      fuente(nv.tit, 'bold');
      const nombre = partir(mayus(p.nombre), ANCHO - 70).slice(0, 2), lt = nv.tit * 0.4;
      espacio(nombre.length * lt + 40);
      paginaDe.set(p.ancla, doc.getNumberOfPages());
      let yy = y + 6.5;
      color(C.tinta); nombre.forEach(l => { doc.text(l, M - 0.4, yy); yy += lt; });
      const lugar = [p.localidad && norm(p.localidad) !== norm(p.destino) ? p.localidad : '', p.destino].filter(Boolean).join(', ');
      espaciado([TIPO_UNO[p.tipo] || 'Producto', lugar].filter(Boolean).join('  ·  '), M, yy - 1.6, nv.et, C.hondo, 0.7, 'bold');
      // Esquina derecha: lo que en el tarifario del operador es el logo del hotel.
      let yd = y + 3.5;
      const derecha = [[p.checkIn && `Check-in ${p.checkIn}`, C.tinta], [p.checkOut && `Check-out ${p.checkOut}`, C.tinta],
        [`${p.n} tarifa${p.n === 1 ? '' : 's'} vigente${p.n === 1 ? '' : 's'} · ${p.planes.length} ${p.planes.length === 1 ? 'plan' : 'planes'}`, C.tenue]];
      derecha.filter(([s]) => s).forEach(([s, c]) => { fuente(nv.et, c === C.tenue ? 'normal' : 'bold'); color(c === C.tenue ? C.suave : c); txt(s, W - M, yd, { align: 'right' }); yd += nv.et * 0.55; });
      y = Math.max(yy + 1.5, yd);
      fill(C.naranja); doc.rect(M, y, 16, 0.9, 'F');
      y += 5;
      p.planes.forEach(planPdf);
      const info = p.info.filter(([t]) => t !== 'Descripción');
      if (p.habitaciones.length) {
        espacio(20);
        tabla([['Habitación', 'Detalles', 'Equipamiento y descripción']], p.habitaciones.map(h => [{ content: pdfTxt(h.nombre), styles: { fontStyle: 'bold' } }, pdfTxt(h.datos || '—'),
          { content: pdfTxt([h.amenities, h.descripcion].filter(Boolean).join(String.fromCharCode(10)) || '—'), styles: { halign: 'left' } }]),
          { columnStyles: { 0: { cellWidth: 52 }, 1: { cellWidth: 62 } } });
      }
      if (info.length) {
        espacio(14);
        tabla([], info.map(([t, v]) => [{ content: mayus(t), styles: { fontStyle: 'bold', fontSize: nv.fc, fillColor: GRIS, textColor: t === 'Aviso importante' ? C.hondo : C.tinta } }, { content: pdfTxt(v), styles: { halign: 'left' } }]),
          { columnStyles: { 0: { cellWidth: 52 } } });
      }
      tarjetas(p, p.info.find(([t]) => t === 'Descripción')?.[1] || '');
      y += 2;
    };

    // Hotel o paquete: se arma, y si ocupó más de una página se borra y se rearma más apretado.
    // Se queda el primer nivel que entra en una página; si ninguno entra, el que use menos.
    const fichaEntera = (p, primera) => {
      if (p.tipo !== 'hotel' && p.tipo !== 'paquete') return fichaPdf(p, primera);
      if (!primera && y > TOPE + 1) nuevaPagina();
      const ini = doc.getNumberOfPages();
      const probar = i => { nv = NIVELES[i]; fichaPdf(p, true); return doc.getNumberOfPages() - ini + 1; };
      const deshacer = () => { while (doc.getNumberOfPages() >= ini) doc.deletePage(doc.getNumberOfPages()); nuevaPagina(); };
      // El nivel que entró queda en memoria: rearmar el PDF (otro filtro) no repite los intentos.
      const clave = `${p.id}|${p.actualizado}|${p.n}|${conFotos}`, previo = nivelDe.get(clave);
      if (previo !== undefined) { probar(previo); nv = NIVELES[0]; return; }
      let mejor = 0, menos = probar(0), usado = 0;
      for (let i = 1; menos > 1 && i < NIVELES.length; i++) { deshacer(); usado = i; const k = probar(i); if (k < menos) { menos = k; mejor = i; } }
      if (usado !== mejor) { deshacer(); probar(mejor); }
      nivelDe.set(clave, mejor);
      nv = NIVELES[0];
    };

    const PLURAL = { hotel: ['hotel', 'hoteles'], paquete: ['paquete', 'paquetes'], excursion: ['excursión', 'excursiones'], traslado: ['traslado', 'traslados'] };
    const portadilla = d => {
      doc.addPage();
      const n = doc.getNumberOfPages();
      sinPie.add(n); paginaDe.set(d.ancla, n);
      const img = foto(conFoto(d.prods)[0]?.foto, ANCHO_PORT);
      fondoNoche();
      if (img) {
        cubrir(img, 0, 0, W, H);
        opaco(0.2, () => { fill(C.noche); doc.rect(0, 0, W, H, 'F'); });
        degradado(0, 40, C.noche, 0.6, true);
        degradado(H * 0.3, H, C.noche, 0.95);
      } else marcaAgua(W - 140, 20, 170);
      espaciado('Tarifario Lotus 360', M, M + 6, 7.5, [255, 255, 255], 1.4);
      const cuenta = Object.entries(d.prods.reduce((m, p) => (m[p.tipo] = (m[p.tipo] || 0) + 1, m), {}))
        .sort(([a], [b]) => TIPOS.findIndex(t => t[0] === a) - TIPOS.findIndex(t => t[0] === b))
        .map(([t, k]) => `${k} ${(PLURAL[t] || ['producto', 'productos'])[k === 1 ? 0 : 1]}`).join('  ·  ');
      fuente(44, 'bold');
      const ls = partir(d.nombre, ANCHO).slice(0, 3);
      let yy = H - 36 - (ls.length - 1) * 16;
      espaciado('Destino', M, yy - 18, 8, C.naranja, 2);
      fuente(44, 'bold'); color([255, 255, 255]); ls.forEach(l => { doc.text(l, M - 0.8, yy); yy += 16; });
      fill(C.naranja); doc.rect(M, yy - 9, 18, 1, 'F');
      fuente(10); color([209, 213, 219]); txt(cuenta, M, yy + 1);
    };

    for (const d of ds) {
      portadilla(d);
      nuevaPagina();
      d.prods.forEach((p, i) => fichaEntera(p, i === 0));
    }

    /* Índice con enlaces internos + marcadores del visor. */
    let pag = primeraIndice, col = 0, fila = 0;
    const GAP = 9, colW = (ANCHO - GAP * (COLS - 1)) / COLS;
    const enIndice = new Set(ds.flatMap(d => d.prods.map(p => p.tipo)));
    doc.setPage(pag);
    const cabIndice = () => {
      color(C.tinta); fuente(30, 'bold'); txt('Contenido', M - 0.6, M + 16);
      fill(C.naranja); doc.rect(M, M + 20, 16, 0.9, 'F');
      fuente(8.8); color(C.suave); txt('Tocá un destino o un producto para ir a su página.', M, M + 27);
      // Leyenda de los puntos de color, solo con los tipos que hay en este PDF.
      let lx = W - M;
      TIPOS.filter(([t]) => enIndice.has(t)).reverse().forEach(([t]) => {
        fuente(8.2); color(C.suave); const s = pdfTxt(TIPO_UNO[t] || t), w = doc.getTextWidth(s);
        txt(s, lx, M + 27, { align: 'right' }); fill(PUNTO[t] || C.tenue); doc.circle(lx - w - 2.4, M + 26.1, 1, 'F'); lx -= w + 9;
      });
      draw(C.linea); doc.setLineWidth(0.25);
      for (let c = 1; c < COLS; c++) { const xs = M + c * (colW + GAP) - GAP / 2; doc.line(xs, Y0 - 5, xs, Y0 + (POR_COL - 1) * RP + 2); }
    };
    cabIndice();
    const linea = (s, ancla, fuerte, tipo) => {
      if (fila >= POR_COL) { fila = 0; col++; if (col >= COLS) { col = 0; pag++; if (pag >= primeraIndice + pagsIndice) return; doc.setPage(pag); cabIndice(); } }
      if (pag >= primeraIndice + pagsIndice) return;
      const x = M + col * (colW + GAP), yy = Y0 + fila * RP, n = paginaDe.get(ancla), num = n ? String(n) : '';
      fuente(8.4, 'bold'); const anchoNum = doc.getTextWidth(num);
      if (fuerte) {
        fill(C.cab); doc.roundedRect(x - 1.5, yy - 4, colW + 3, RP - 0.4, 1, 1, 'F');
        fill(C.naranja); doc.rect(x - 1.5, yy - 4, 1.1, RP - 0.4, 'F');
      } else { fill(PUNTO[tipo] || C.tenue); doc.circle(x + 1, yy - 1.1, 0.85, 'F'); }
      const xt = x + (fuerte ? 1.6 : 3.8), anchoTxt = x + colW - anchoNum - 4 - xt;
      const base = fuerte ? pdfTxt(s).toUpperCase() : pdfTxt(s);
      fuente(fuerte ? 8.4 : 8.8, fuerte ? 'bold' : 'normal');
      const ls = doc.splitTextToSize(base, anchoTxt), corte = ls.length > 1 ? ls[0].replace(/\s*\S*$/, '') + '…' : ls[0];
      color(fuerte ? [255, 255, 255] : C.tinta); doc.text(corte, xt, yy);
      if (!fuerte && n) {
        const x0 = xt + doc.getTextWidth(corte) + 1.5, x1 = x + colW - anchoNum - 1.5;
        if (x1 > x0) { draw(C.tenue); doc.setLineWidth(0.25); doc.setLineDashPattern([0.25, 1.1], 0); doc.line(x0, yy - 0.3, x1, yy - 0.3); doc.setLineDashPattern([], 0); }
      }
      if (n) { fuente(8.4, 'bold'); color(fuerte ? C.naranja : C.suave); doc.text(num, x + colW, yy, { align: 'right' }); doc.link(x - 1.5, yy - 4, colW + 3, RP - 0.4, { pageNumber: n }); }
      fila++;
    };
    for (const d of ds) {
      if (fila && fila >= POR_COL - 2) fila = POR_COL;
      else if (fila) fila++;
      linea(d.nombre, d.ancla, true);
      d.prods.forEach(p => linea(p.nombre, p.ancla, false, p.tipo));
    }
    // Para el buscador del visor: página de cada destino y producto.
    doc.lbIndice = primeraIndice;
    doc.lbEntradas = ds.flatMap(d => [{ n: d.nombre, d: d.nombre, t: 'destino', p: paginaDe.get(d.ancla), b: norm(d.nombre) }, ...d.prods.map(p => ({ n: p.nombre, d: d.nombre, t: p.tipo, p: paginaDe.get(p.ancla), b: p.buscar }))]).filter(e => e.p);
    if (doc.outline) {
      for (const d of ds) {
        const nodo = doc.outline.add(null, pdfTxt(d.nombre), { pageNumber: paginaDe.get(d.ancla) });
        d.prods.forEach(p => doc.outline.add(nodo, pdfTxt(p.nombre), { pageNumber: paginaDe.get(p.ancla) }));
      }
    }

    /* Cabecera y pie: no van en la portada ni en las portadillas. */
    // Banda de marca: misma noche y misma franja naranja de la portada, con el logo de la agencia.
    const BANDA = 12.5;
    const cabecera = (derecha, conIndice) => {
      fill(C.noche); doc.rect(0, 0, W, BANDA, 'F');
      fill(C.naranja); doc.rect(0, BANDA, W * 0.62, 0.8, 'F'); fill(C.hondo); doc.rect(W * 0.62, BANDA, W * 0.38, 0.8, 'F');
      let x = M;
      if (logo) { const ip = doc.getImageProperties(logo), h = 9, w = h * ip.width / ip.height; doc.addImage(logo, 'PNG', M, (BANDA - h) / 2, w, h, 'lb-logo'); x += w + 3.2; }
      espaciado('Destino y Eventos', x, 5.7, 6.6, [255, 255, 255], 1.1);
      espaciado('Lotus 360', x, 9.6, 6.6, C.naranja, 1.1);
      const xt = x + 52;
      draw([55, 62, 78]); doc.setLineWidth(0.25); doc.line(xt - 5, 3.2, xt - 5, BANDA - 3.2);
      espaciado('Tarifario', xt, 7.9, 7, C.tenue, 1.6);
      if (derecha) espaciado(derecha, W - M - (conIndice ? 28 : 0), 7.9, 8.4, [255, 255, 255], 1.4, 'bold', true);
      if (conIndice) botonIndice(W - M - 23, 2.9, 23, 6.7, C.naranja);
    };
    // Botón «Índice»: pastilla con enlace a la página del índice, para volver y buscar otro producto.
    const botonIndice = (x, y, w, h, c, a = 1) => {
      opaco(a, () => { fill(c); doc.roundedRect(x, y, w, h, 1.6, 1.6, 'F'); });
      fuente(6.6, 'bold'); color([255, 255, 255]); txt('ÍNDICE', x + w / 2 + 2.2, y + h / 2 + 1.1, { align: 'center' });
      doc.setLineWidth(0.5); draw([255, 255, 255]);
      doc.line(x + 3.6, y + h / 2 - 1.2, x + 5.8, y + h / 2 - 1.2); doc.line(x + 3.6, y + h / 2, x + 5.8, y + h / 2); doc.line(x + 3.6, y + h / 2 + 1.2, x + 5.8, y + h / 2 + 1.2);
      doc.link(x, y, w, h, { pageNumber: primeraIndice });
    };
    const N = doc.getNumberOfPages();
    for (let i = 2; i <= N; i++) {
      if (sinPie.has(i)) continue;
      doc.setPage(i);
      const d = ds.findLast(x => paginaDe.get(x.ancla) < i);
      cabecera(d ? d.nombre : i < primeraIndice + pagsIndice ? 'Contenido' : '', i >= primeraIndice + pagsIndice);
      draw(C.linea); doc.setLineWidth(0.2); doc.line(M, PIE - 4, W - M, PIE - 4);
      fuente(7.4); color(C.suave);
      txt(`Precios de venta · actualizado al ${fecha} · confirmar disponibilidad antes de cobrar`, M, PIE);
      fuente(7.6, 'bold'); color(C.tinta); txt(`${i} / ${N}`, W - M, PIE, { align: 'right' });
    }
    // Portadillas (sin cabecera): pastilla translúcida arriba a la derecha.
    for (const d of ds) { doc.setPage(paginaDe.get(d.ancla)); botonIndice(W - M - 23, M + 1.5, 23, 7, C.noche, 0.7); }
    return doc;
  }

  return { cargar: () => cargar(false) };
}
