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
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
// Helvetica de jsPDF solo trae WinAnsi: cualquier otro carácter sale como basura en el PDF.
const WIN_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const pdfTxt = s => String(s ?? '').replace(/[≤]/g, '<=').replace(/[≥]/g, '>=').replace(/→/g, '>').replace(/[  ]/g, ' ')
  .split('').filter(c => c.charCodeAt(0) <= 0xff || WIN_EXTRA.includes(c)).join('');
const fmtFechaHora = d => d.toLocaleString('es-VE', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Caracas' });

export function crearLibroTarifas({ esc, raiz, error, cargarProductos, ensurePdf, imagenLocal, fotoMini, t: T }) {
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
  function celda(t) {
    const p = T.precio(t, 'dbl'), dia = T.diaDe(t);
    const otros = T.preciosLista(t).filter(q => q.k !== p.k).map(q => `${corto(q.k)} ${T.monto(t, q.k)}`);
    const lista = T.preciosLista(t), ps = lista.length ? Object.fromEntries(lista.map(q => [q.k, T.monto(t, q.k)])) : { _: p.txt };
    return { dia: dia?.etq || '', monto: p.txt, etq: p.k ? (p.k === 'dbl' ? '' : corto(p.k)) : p.etq, otros, ps };
  }
  function preciosDe(t) {
    const ps = T.preciosLista(t).map(q => [T.etiqueta(q.k), T.monto(t, q.k)]);
    if (ps.length) return ps;
    const c = T.precioCorto(t);
    return c ? [[c.unidad || 'Precio', `${c.desde ? 'Desde ' : ''}${c.monto}`]] : t.precio_texto ? [['Precio', t.precio_texto]] : [];
  }
  function armarPlan(x, plan, filas) {
    const nombre = plan === T.sinPlan ? 'Tarifas' : T.oracion(plan);
    const unidad = UNIDAD[T.unidad(filas[0]).unidad] || '';
    const { lineas, comunes } = T.notasPlan(filas);
    const ninos = [...new Set(filas.map(T.ninoGratis).filter(Boolean).map(n => n.label))];
    // Todo lo que trae el tarifario, no solo lo común a todas las filas: suplementos, mínimos,
    // política de niños, «otras» del bloque y condiciones sueltas de cada tarifa (dueño 2026-12-09).
    const bs = [...new Set(filas.map(T.bloque).filter(Boolean))];
    const extra = [
      ...filas.flatMap(T.condiciones).map(c => c.txt),
      ...bs.map(b => b.ninos?.politica && `Niños${b.ninos.chd_desde != null ? ` ${b.ninos.chd_desde}–${b.ninos.chd_hasta ?? ''} años` : ''}: ${b.ninos.politica}`),
      ...bs.flatMap(b => b.otras || []),
      ...filas.map(t => typeof t.condiciones === 'string' ? t.condiciones : ''),
    ].map(x => String(x || '').trim()).filter(Boolean);
    const notas = [...new Set([...lineas.map(T.oracion), ...comunes.map(c => c.txt), ...ninos, ...extra])];
    const incluye = [...new Set(filas.flatMap(t => T.bloque(t)?.incluye || []).map(s => T.oracion(String(s).trim())).filter(Boolean))];
    const g = T.armarGrilla(filas, x.tipo === 'hotel');
    if (!g) {
      const lista = filas.slice().sort((a, b) => (a.orden_pdf ?? 0) - (b.orden_pdf ?? 0) || a.id - b.id)
        .map(t => ({ titulo: T.oracion(t.titulo || t.habitacion || 'Tarifa'), fechas: fechasDe(t), precios: preciosDe(t) }));
      return { nombre, unidad, lista, incluye, notas, buscar: lista.map(l => l.titulo).join(' ') };
    }
    const temporadas = g.filas.map(f => { const r = T.resumenTemp(f); return { k: f.k, nom: T.nombreTemp(f.t, x.nombre), fechas: fechasDe(f.t), min: r.minCol, hoy: r.hoy }; });
    const habs = g.cols.map(c => {
      const caps = c.tarifas.map(T.capacidad).filter(Boolean).map(k => k.max);
      return { k: c.k, nom: T.nombreHab(c.t), cap: caps.length ? Math.max(...caps) : null };
    });
    const celdas = temporadas.map(f => habs.map(c => {
      const key = f.k + '|' + c.k, ts = g.dias?.get(key) || [g.celdas.get(key)].filter(Boolean);
      return ts.length ? ts.map(celda) : null;
    }));
    const conMin = temporadas.some(f => f.min);
    return { nombre, unidad, temporadas, habs, celdas, conMin, incluye, notas, buscar: [...temporadas.map(f => f.nom), ...habs.map(h => h.nom)].join(' ') };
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
  function armar(productos) {
    const prods = productos.map(armarProducto).filter(Boolean);
    const destinos = new Map();
    for (const p of prods) {
      const k = norm(p.destino);
      if (!destinos.has(k)) destinos.set(k, { k, nombre: p.destino, ancla: `lb-d-${slug(p.destino)}`, prods: [] });
      destinos.get(k).prods.push(p);
    }
    const orden = Object.fromEntries(TIPOS.map(([k], i) => [k, i]));
    const lista = [...destinos.values()].sort((a, b) => (a.k === 'sin destino') - (b.k === 'sin destino') || a.nombre.localeCompare(b.nombre, 'es', { numeric: true }));
    lista.forEach(d => d.prods.sort((a, b) => (orden[a.tipo] ?? 9) - (orden[b.tipo] ?? 9) || a.nombre.localeCompare(b.nombre, 'es', { numeric: true })));
    return { destinos: lista, prods, tarifas: prods.reduce((s, p) => s + p.n, 0), ultima: prods.reduce((m, p) => p.actualizado > m ? p.actualizado : m, '') };
  }

  /* ---------- Filtro ---------- */
  const coincide = p => (!filtro.tipo || p.tipo === filtro.tipo) && norm(filtro.q).split(/\s+/).filter(Boolean).every(w => p.buscar.includes(w));
  const visibles = () => datos.destinos.map(d => ({ ...d, prods: d.prods.filter(coincide) })).filter(d => d.prods.length);
  const hayFiltro = () => !!(filtro.q.trim() || filtro.tipo);

  /* ---------- Pantalla ---------- */
  function planHtml(q) {
    const vacia = '<td class="lb-vacia"><span aria-hidden="true">—</span><span class="sr-only">Sin tarifa</span></td>';
    const num = v => v ? `<td class="lb-num">${esc(v)}</td>` : vacia;
    const ksL = q.lista && columnasLista(q);
    const tabla = q.lista
      ? `<table class="lb-tabla lb-grid lb-lista"><thead><tr><th scope="col">Tarifa</th><th scope="col">Vigencia</th>${(ksL || ['Precios']).map(k => `<th scope="col" class="lb-num">${esc(k)}</th>`).join('')}</tr></thead><tbody>${q.lista.map(l => `<tr><th scope="row">${esc(l.titulo)}</th><td class="lb-fechas">${esc(l.fechas || '—')}</td>${ksL ? ksL.map(k => num(l.precios.find(([e]) => e === k)?.[1])).join('') : `<td>${l.precios.length ? l.precios.map(([e, m]) => `<span class="lb-par"><span>${esc(e)}</span><b>${esc(m)}</b></span>`).join('') : 'Consultar'}</td>`}</tr>`).join('')}</tbody></table>`
      : (({ ks, grupos }) => `<table class="lb-tabla lb-grid"><thead><tr><th scope="col">Vigencia</th><th scope="col">Habitación</th>${ks.map(k => `<th scope="col" class="lb-num">${esc(ocupacion(k))}</th>`).join('')}</tr></thead>${grupos.map(({ f, filas }) => `<tbody${f.hoy ? ' class="lb-hoy"' : ''}>${filas.map((x, i) => `<tr>${i ? '' : `<th scope="rowgroup" rowspan="${filas.length}" class="lb-vig"><span class="lb-temp">${esc(f.nom)}${f.hoy ? '<span class="lb-chip-hoy">Hoy</span>' : ''}</span>${f.fechas ? `<span class="lb-fechas">${esc(f.fechas)}</span>` : ''}${f.min ? `<span class="lb-fechas">Mínimo ${esc(f.min)} noche${String(f.min) === '1' ? '' : 's'}</span>` : ''}</th>`}<td class="lb-hab">${esc(x.hab)}${x.cap ? `<span class="lb-cap">máx. ${x.cap}</span>` : ''}</td>${ks.map(k => num(x.ps[k])).join('')}</tr>`).join('')}</tbody>`).join('')}</table>`)(grillaPlan(q));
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
    raiz.querySelector('[data-lb-pdf] span').textContent = hayFiltro() ? `PDF de lo filtrado (${n})` : 'Descargar PDF';
    raiz.querySelector('[data-lb-pdf]').disabled = !n;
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
          <button type="button" class="lb-btn" data-lb-recargar><i class="fas fa-rotate"></i><span>Actualizar</span></button>
          <button type="button" class="lb-btn lb-btn-pri" data-lb-pdf disabled><i class="fas fa-file-pdf"></i><span>Descargar PDF</span></button>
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
        document.getElementById(ir.dataset.lbIr)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      if (e.target.closest('[data-lb-abrir-indice]')) return abrirIndice(true);
      if (e.target.closest('[data-lb-cerrar-indice]')) return abrirIndice(false);
      if (e.target.closest('[data-lb-recargar]')) return cargar(true);
      if (e.target.closest('[data-lb-pdf]')) return descargarPdf();
    });
    raiz.addEventListener('keydown', e => { if (e.key === 'Escape') abrirIndice(false); });
  }
  async function cargar(forzar) {
    if (!raiz.querySelector('.lb')) pintarCascaron();
    if (datos && !forzar) return;
    if (cargando) return cargando;
    const btn = raiz.querySelector('[data-lb-recargar]');
    btn.disabled = true;
    cargando = (async () => {
      const { data, error: err } = await cargarProductos();
      if (err) throw err;
      datos = armar(data || []);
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
  const ANCHO_FICHA = 384, ANCHO_PAGINA = 1280, EN_PARALELO = 6;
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

  async function descargarPdf() {
    const btn = raiz.querySelector('[data-lb-pdf]'), lbl = btn.querySelector('span'), antes = lbl.textContent;
    btn.disabled = true; lbl.textContent = 'Armando PDF…';
    try {
      const ds = visibles();
      const [, logo] = await Promise.all([ensurePdf(), imagenLocal('logo-color.png').catch(() => null)]);
      const grandes = [fotoPortada(ds), ...ds.map(d => conFoto(d.prods)[0]?.foto)].filter(Boolean).map(f => fotoMini(f, ANCHO_PAGINA));
      const chicas = ds.flatMap(d => d.prods.flatMap(p => p.fotos.map(f => fotoMini(f, ANCHO_FICHA))));
      const fotos = await bajarFotos([...grandes, ...chicas], (n, de) => { lbl.textContent = `Fotos ${n}/${de}…`; });
      lbl.textContent = 'Armando PDF…';
      await new Promise(r => setTimeout(r, 30));
      const doc = armarPdf(ds, logo, (f, ancho) => f && fotos.get(fotoMini(f, ancho)) || null);
      doc.save(`Tarifario-Lotus360-${hoyIso()}${hayFiltro() ? '-filtrado' : ''}.pdf`);
    } catch (e) {
      error('No se pudo armar el PDF: ' + (e.message || e));
    } finally { btn.disabled = false; lbl.textContent = antes; }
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
    const POR_COL = 28, COLS = 3, lineasIndice = ds.reduce((s, d) => s + 1 + d.prods.length, 0);
    // + 2 líneas por destino: un destino no arranca en las dos últimas líneas de una columna.
    const pagsIndice = Math.max(1, Math.ceil((lineasIndice + 2 * ds.length) / (POR_COL * COLS)));
    for (let i = 0; i < pagsIndice; i++) doc.addPage();
    const primeraIndice = 2;
    const paginaDe = new Map();

    // Tablas en grilla completa (estilo tarifario de operador): cada dato en su celda, cabecera gris,
    // temporada combinada a lo alto de sus habitaciones y las condiciones como filas dentro de la misma grilla.
    const BORDE = [206, 203, 197], GRIS = [236, 234, 230], NOTA = [246, 245, 242];
    const cabTabla = { fillColor: GRIS, textColor: C.tinta, fontStyle: 'bold', fontSize: 6.8, halign: 'center', valign: 'middle', cellPadding: 1.9, lineWidth: 0.2, lineColor: BORDE };
    const estiloTabla = { font: 'helvetica', fontSize: 7.4, textColor: C.tinta, lineColor: BORDE, lineWidth: 0.2, cellPadding: { top: 1.6, bottom: 1.6, left: 2.2, right: 2.2 }, valign: 'middle', halign: 'center', overflow: 'linebreak' };
    let y = 0;
    const nuevaPagina = () => { doc.addPage(); y = TOPE; };
    const espacio = h => { if (y + h > PIE - 8) nuevaPagina(); };
    const mayus = s => pdfTxt(s).toUpperCase();
    const tabla = (head, body, extra = {}) => {
      doc.autoTable({
        startY: y, margin: { left: M, right: M, bottom: 18, top: TOPE }, head: head.map(r => r.map(mayus)), body, theme: 'grid', styles: estiloTabla, headStyles: cabTabla,
        rowPageBreak: 'avoid', showHead: 'everyPage', ...extra,
        didDrawCell: d => { if (d.section === 'body' && d.cell.raw?.lbHoy) { fill(C.naranja); doc.rect(d.cell.x, d.cell.y, 1, d.cell.height, 'F'); } },
      });
      y = doc.lastAutoTable.finalY + 5;
    };
    const parrafo = (s, tam = 7.6, c = C.suave, estilo = 'normal', ancho = ANCHO, x = M) => {
      fuente(tam, estilo); color(c);
      const alto = tam * 0.48;
      for (const l of partir(s, ancho)) { espacio(alto + 1); txt(l, x, y + alto * 0.8); y += alto; }
      y += 0.8;
    };
    const filasNota = (notas, n) => notas.map(s => [{ content: pdfTxt('* ' + s), colSpan: n, styles: { halign: 'left', fillColor: NOTA, fontSize: 6.6, cellPadding: { top: 1.5, bottom: 1.5, left: 2.4, right: 2.4 } } }]);
    const notasDe = q => [...(q.incluye.length ? ['Incluye: ' + q.incluye.join(' · ')] : []), ...q.notas];

    const planPdf = q => {
      espacio(26);
      fuente(10.5, 'bold'); color(C.tinta); txt(mayus(q.nombre), M, y + 4);
      if (q.unidad) { fuente(6.6, 'bold'); color(C.suave); txt(mayus(q.unidad), W - M, y + 4, { align: 'right' }); }
      y += 6.5;
      const notas = notasDe(q);
      if (q.lista) {
        const ks = columnasLista(q), n = 2 + (ks ? ks.length : 1);
        const body = q.lista.map(l => [{ content: pdfTxt(l.titulo), styles: { halign: 'left', fontStyle: 'bold' } }, pdfTxt(l.fechas || '—'),
          ...(ks ? ks.map(k => pdfTxt(l.precios.find(([e]) => e === k)?.[1] || '—')) : [pdfTxt(l.precios.map(([e, m]) => `${e} ${m}`).join('\n') || 'Consultar')])]);
        tabla([['Tarifa', 'Vigencia', ...(ks || ['Precios'])]], [...body, ...filasNota(notas, n)], { columnStyles: { 0: { cellWidth: 78 }, 1: { cellWidth: 52 } } });
        return;
      }
      const { ks, grupos } = grillaPlan(q), n = 2 + ks.length;
      const body = grupos.flatMap(({ f, filas }) => {
        const vig = [mayus(f.nom), f.hoy ? 'Vigente hoy' : '', f.fechas, f.min ? `Mínimo ${f.min} noche${String(f.min) === '1' ? '' : 's'}` : ''].filter(Boolean).map(pdfTxt).join('\n');
        return filas.map((x, i) => [
          ...(i ? [] : [{ content: vig, rowSpan: filas.length, lbHoy: f.hoy, styles: f.hoy ? { fillColor: C.crema } : {} }]),
          pdfTxt(`${x.hab}${x.cap ? ` (máx. ${x.cap})` : ''}`), ...ks.map(k => pdfTxt(x.ps[k] || '—')),
        ]);
      });
      tabla([['Vigencia', 'Tipo de habitación', ...ks.map(ocupacion)]], [...body, ...filasNota(notas, n)],
        { columnStyles: { 0: { cellWidth: 52 }, 1: { cellWidth: Math.min(62, Math.max(40, ANCHO - 52 - ks.length * 22)) } } });
    };

    // Descripción al lado de las fotos, en tarjetas como el tarifario de operador; si el texto es largo va arriba a todo el ancho.
    const CW = 66, CH = 46, SEP = 5;
    const tarjeta = (img, x, yy, w = CW, h = CH) => {
      fill([228, 225, 219]); doc.roundedRect(x + 0.7, yy + 0.9, w, h, 2.2, 2.2, 'F');
      cubrir(img, x, yy, w, h, 2.2);
      draw(BORDE); doc.setLineWidth(0.2); doc.roundedRect(x, yy, w, h, 2.2, 2.2, 'S');
    };
    // Si al pie de la página quedan al menos 34 mm, las tarjetas se achican antes que saltar de página.
    const alto = h => { const libre = PIE - 8 - y - 4; if (libre >= h) return h; if (libre >= 34) return libre; nuevaPagina(); return h; };
    const tarjetas = (p, desc) => {
      const imgs = p.fotos.map(f => foto(f, ANCHO_FICHA)).filter(Boolean);
      if (!imgs.length && !desc) return;
      const anchoFotos = imgs.length * CW + (imgs.length - 1) * SEP, anchoTxt = ANCHO - anchoFotos - 8;
      fuente(8.4); const ls = desc ? partir(desc, anchoTxt) : [];
      if (!imgs.length || ls.length * 4 > CH + 16) {
        if (desc) parrafo(desc, 8.4, C.tinta);
        if (!imgs.length) return;
        const h = alto(CH), w = CW * h / CH;
        imgs.forEach((im, i) => tarjeta(im, M + i * (w + SEP), y, w, h));
        y += h + 6; return;
      }
      const altoTxt = ls.length * 4;
      if (PIE - 12 - y < altoTxt) nuevaPagina();
      const k = Math.min(1, alto(Math.max(CH, altoTxt)) / CH), w = CW * k, aF = imgs.length * w + (imgs.length - 1) * SEP;
      fuente(8.4); color(C.tinta); ls.forEach((l, i) => txt(l, M, y + 3.4 + i * 4));
      imgs.forEach((im, i) => tarjeta(im, W - M - aF + i * (w + SEP), y, w, CH * k));
      y += Math.max(CH * k, altoTxt) + 6;
    };

    const fichaPdf = (p, primera) => {
      // Hotel o paquete: página propia, como cada hotel en un tarifario de operador. Excursiones y traslados van seguidos.
      if (!primera && y > TOPE + 1) {
        if (p.tipo === 'hotel' || p.tipo === 'paquete') nuevaPagina();
        else { espacio(60); if (y > TOPE + 1) { draw(C.linea); doc.setLineWidth(0.3); doc.line(M, y - 2, W - M, y - 2); y += 4; } }
      }
      fuente(19, 'bold');
      const nombre = partir(mayus(p.nombre), ANCHO - 70).slice(0, 2);
      espacio(nombre.length * 7.6 + 40);
      paginaDe.set(p.ancla, doc.getNumberOfPages());
      let yy = y + 6.5;
      color(C.tinta); nombre.forEach(l => { doc.text(l, M - 0.4, yy); yy += 7.6; });
      const lugar = [p.localidad && norm(p.localidad) !== norm(p.destino) ? p.localidad : '', p.destino].filter(Boolean).join(', ');
      espaciado([TIPO_UNO[p.tipo] || 'Producto', lugar].filter(Boolean).join('  ·  '), M, yy - 1.6, 7.6, C.hondo, 0.7);
      // Esquina derecha: lo que en el tarifario del operador es el logo del hotel.
      let yd = y + 3.5;
      const derecha = [[p.checkIn && `Check-in ${p.checkIn}`, C.tinta], [p.checkOut && `Check-out ${p.checkOut}`, C.tinta],
        [`${p.n} tarifa${p.n === 1 ? '' : 's'} vigente${p.n === 1 ? '' : 's'} · ${p.planes.length} ${p.planes.length === 1 ? 'plan' : 'planes'}`, C.tenue]];
      derecha.filter(([s]) => s).forEach(([s, c]) => { fuente(7.4, c === C.tenue ? 'normal' : 'bold'); color(c); txt(s, W - M, yd, { align: 'right' }); yd += 4; });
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
        tabla([], info.map(([t, v]) => [{ content: mayus(t), styles: { fontStyle: 'bold', fontSize: 6.8, fillColor: GRIS, textColor: t === 'Aviso importante' ? C.hondo : C.tinta } }, { content: pdfTxt(v), styles: { halign: 'left' } }]),
          { columnStyles: { 0: { cellWidth: 52 } } });
      }
      tarjetas(p, p.info.find(([t]) => t === 'Descripción')?.[1] || '');
      y += 2;
    };

    const PLURAL = { hotel: ['hotel', 'hoteles'], paquete: ['paquete', 'paquetes'], excursion: ['excursión', 'excursiones'], traslado: ['traslado', 'traslados'] };
    const portadilla = d => {
      doc.addPage();
      const n = doc.getNumberOfPages();
      sinPie.add(n); paginaDe.set(d.ancla, n);
      const img = foto(conFoto(d.prods)[0]?.foto, ANCHO_PAGINA);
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
      d.prods.forEach((p, i) => fichaPdf(p, i === 0));
    }

    /* Índice con enlaces internos + marcadores del visor. */
    let pag = primeraIndice, col = 0, fila = 0;
    const colW = (ANCHO - 10 * (COLS - 1)) / COLS, Y0 = M + 34;
    doc.setPage(pag);
    const cabIndice = () => {
      espaciado('Tarifario Lotus 360', M, M + 2, 7, C.hondo, 1.4);
      color(C.tinta); fuente(28, 'bold'); txt('Contenido', M, M + 16);
      fuente(8.2); color(C.suave); txt('Cada destino y cada producto llevan a su página.', M, M + 23);
    };
    cabIndice();
    const linea = (s, ancla, fuerte) => {
      if (fila >= POR_COL) { fila = 0; col++; if (col >= COLS) { col = 0; pag++; if (pag >= primeraIndice + pagsIndice) return; doc.setPage(pag); cabIndice(); } }
      if (pag >= primeraIndice + pagsIndice) return;
      const x = M + col * (colW + 10), yy = Y0 + fila * 5, n = paginaDe.get(ancla);
      if (fuerte) { fill(C.crema); doc.rect(x - 1.5, yy - 3.6, colW + 3, 5, 'F'); }
      fuente(fuerte ? 8.4 : 8.2, fuerte ? 'bold' : 'normal'); color(fuerte ? C.hondo : C.tinta);
      const base = fuerte ? pdfTxt(s).toUpperCase() : s;
      const ls = partir(base, colW - 14), corte = ls.length > 1 ? ls[0].replace(/\s*\S*$/, '') + '…' : ls[0];
      if (n) doc.textWithLink(corte, x + (fuerte ? 0 : 3), yy, { pageNumber: n }); else txt(corte, x, yy);
      if (n) { fuente(8, fuerte ? 'bold' : 'normal'); color(fuerte ? C.hondo : C.tenue); txt(String(n), x + colW, yy, { align: 'right' }); }
      fila++;
    };
    for (const d of ds) {
      if (fila && fila >= POR_COL - 2) fila = POR_COL;
      else if (fila) fila++;
      linea(d.nombre, d.ancla, true);
      d.prods.forEach(p => linea(p.nombre, p.ancla));
    }
    if (doc.outline) {
      for (const d of ds) {
        const nodo = doc.outline.add(null, pdfTxt(d.nombre), { pageNumber: paginaDe.get(d.ancla) });
        d.prods.forEach(p => doc.outline.add(nodo, pdfTxt(p.nombre), { pageNumber: paginaDe.get(p.ancla) }));
      }
    }

    /* Cabecera y pie: no van en la portada ni en las portadillas. */
    const N = doc.getNumberOfPages();
    for (let i = 2; i <= N; i++) {
      if (sinPie.has(i)) continue;
      doc.setPage(i);
      const d = ds.findLast(x => paginaDe.get(x.ancla) < i);
      if (d) {
        espaciado('Tarifario Lotus 360', M, 9.5, 6.4, C.tenue, 1.1);
        fuente(7, 'bold'); color(C.hondo); doc.text(pdfTxt(d.nombre).toUpperCase(), W - M, 9.5, { align: 'right' });
      }
      draw(C.linea); doc.setLineWidth(0.2); doc.line(M, PIE - 4, W - M, PIE - 4);
      fuente(6.8); color(C.tenue);
      txt(`Precios de venta · actualizado al ${fecha} · confirmar disponibilidad antes de cobrar`, M, PIE);
      fuente(6.8, 'bold'); color(C.tinta); txt(`${i} / ${N}`, W - M, PIE, { align: 'right' });
    }
    return doc;
  }

  return { cargar: () => cargar(false) };
}
