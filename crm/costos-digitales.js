// IA > Costos digitales: suscripciones fijas (Claude, Zernio, Supabase...) + consumo
// medido de IA, por mes. RPCs costos_digitales / guardar_suscripcion (solo admin).
// Cada cobro entra solo a `gastos` (Balance) el día de cobro: generar_cargos_suscripciones.
// Plan: ~/.claude/plans/quiero-que-dentro-del-cheerful-iverson.md
// Estilos en index.html (clases iar-*, compartidas con Rendimiento IA, donde vive esta tarjeta desde 2026-12-01).
const ICO = {
  chev: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg>',
  mas: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 2v8M2 6h8"/></svg>',
};
const GRUPOS = [
  ['ia', 'IA y modelos', 'var(--amber)', 'IA'],
  ['automatizacion', 'Automatización y mensajería', 'var(--purple)', 'Automatización'],
  ['infraestructura', 'Infraestructura', 'var(--blue)', 'Infraestructura'],
];
// Para qué sirve cada servicio, en lenguaje de negocio (pedido del dueño: que lo entienda el jefe).
const DESC = {
  Claude: 'asistente de inteligencia artificial con el que se construye y mejora el CRM y la página web',
  Supabase: 'donde se guarda toda la información del CRM: clientes, ventas, reservas y pagos',
  Zernio: 'conecta Instagram, Facebook y WhatsApp con el CRM para responder mensajes y publicar',
  ManyChat: 'respondía de forma automática los mensajes de Instagram y Facebook',
  DeepSeek: 'la inteligencia artificial que atiende a los clientes por chat',
};
const DESC_FUENTE = {
  ventas: 'la IA que atiende a los clientes por chat y les pide sus datos',
  tarifario: 'la IA que lee y carga los precios de hoteles y paquetes',
  habitaciones: 'la IA que ordena las fotos de las habitaciones',
  induccion: 'los clientes simulados con los que practican los asesores nuevos',
};
const FUENTES = { ventas: 'Bot de ventas (DeepSeek)',tarifario: 'Carga del tarifario', habitaciones: 'Fotos de habitaciones', induccion: 'Inducción (clientes IA)' };
const ERRORES = {
  falta_proveedor: 'Falta el proveedor.', grupo_invalido: 'Elige un grupo.', monto_invalido: 'El monto tiene que ser mayor a 0.',
  ciclo_invalido: 'Ciclo inválido.', dia_invalido: 'El día de cobro va del 1 al 28.', mes_invalido: 'Un plan anual necesita el mes de cobro.',
  hasta_invalido: 'La fecha de fin es anterior al inicio.', no_encontrada: 'La suscripción ya no existe.',
};
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function crearCostosDigitales({ sb, esc, ok, error, confirmar, hoy, rol = 'admin', raiz, leadsMes }) {
  const admin = rol === 'admin';
  let montado = false, off = 0, datos = null, pedido = 0, ind = null, reloj = null, leads = null;
  const $ = sel => raiz.querySelector(sel);
  const usd = n => '$' + Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const mesIso = () => { const [y, m] = hoy().split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + off, 1)); return d.toISOString().slice(0, 10); };
  const mesTxt = iso => { const [y, m] = iso.split('-').map(Number); return `${MESES[m - 1]} ${y}`; };
  const dd = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7);

  function marco() {
    raiz.innerHTML = `
      <div class="iar-card-cab"><h2>Costos digitales</h2>
        ${admin ? `<button class="iar-btn" type="button" data-cd="nueva">${ICO.mas} Agregar suscripción</button>` : ''}</div>
      <div class="iar-costos">
        <div class="iar-costo-total">
          <div class="iar-mes"><button class="iar-icono" type="button" data-cd="ant" aria-label="Mes anterior" title="Mes anterior">${ICO.chev}</button><span id="cd-etiqueta">—</span><button class="iar-icono" type="button" data-cd="sig" aria-label="Mes siguiente" title="Mes siguiente">${ICO.chev}</button></div>
          <div id="cd-resumen" style="display:grid;gap:12px"><div class="iar-dif">Cargando…</div></div>
        </div>
        <div class="iar-tb iar-subs" id="cd-cuerpo"></div>
      </div>
      <div id="cd-ind-caja"></div>`;
    raiz.addEventListener('click', clic);
  }

  function clic(e) {
    const b = e.target.closest('[data-cd]');
    if (!b) return;
    const a = b.dataset.cd;
    if (a === 'ant') { off--; cargar(); }
    else if (a === 'sig' && off < 0) { off++; cargar(); }
    else if (a === 'nueva') editar(null);
    else if (a === 'editar') editar((datos?.suscripciones || []).find(s => String(s.id) === b.dataset.id));
    else if (a === 'modelo') modelo(b.dataset.v);
  }

  // Práctica con clientes IA del modo prueba (inducción): gasto contra el tope y modelo en uso.
  // El tope (US$40) se cambia solo en app_config, con el dueño: acá no se edita.
  function tarjetaInd() {
    if (!ind || off !== 0) return '';
    const pct = Math.min(100, Number(ind.tope) ? Number(ind.gastado) / Number(ind.tope) * 100 : 0);
    const btn = (v, t) => `<button class="iar-btn" type="button" data-cd="modelo" data-v="${v}" aria-pressed="${ind.modelo === v}"${admin ? '' : ' disabled'}>${t}</button>`;
    return `<div class="iar-ind" id="cd-ind"><div><span>Inducción IA</span><span>${usd(ind.gastado)} de ${usd(ind.tope)} · ${pct.toFixed(1)}%</span></div>
      <div class="iar-pila${pct >= 80 ? ' alto' : ''}" aria-hidden="true"><i style="width:${pct.toFixed(1)}%"></i></div>
      <div>Clientes simulados de la práctica de los asesores nuevos; al llegar al tope la práctica se pausa sola. Hoy: ${usd(ind.hoy)} · ${Number(ind.llamadas_hoy || 0).toLocaleString('es-VE')} llamadas (${Number(ind.llamadas || 0).toLocaleString('es-VE')} en total).</div>
      <div class="botones">${btn('realista', 'Modelo realista')}${btn('economico', 'Modelo económico')}</div></div>`;
  }
  async function cargarInd() {
    const { data, error: e } = await sb.rpc('prueba_ia_config');
    if (e || !data) return;
    ind = data;
    $('#cd-ind-caja').innerHTML = tarjetaInd();
  }
  async function modelo(v) {
    if (!admin || !ind || ind.modelo === v) return;
    const { data, error: e } = await sb.rpc('prueba_ia_config_guardar', { p_modelo: v });
    if (e || !data?.ok) { error('No se pudo cambiar el modelo'); return; }
    ok(v === 'economico' ? 'La práctica usa el modelo económico' : 'La práctica usa el modelo realista');
    cargarInd();
  }

  // Una suscripción cuenta en el mes solo cuando ya se cobró (pedido del dueño 2026-11-02);
  // las del mes que faltan quedan como «Por cobrar», sin sumar.
  const porCobrar = s => s.activa && s.vigente && !s.cargo && (s.ciclo === 'mensual' || s.mes_cobro === Number(datos.mes.slice(5, 7)));

  const chip = g => { const x = GRUPOS.find(r => r[0] === g); return x ? `<span class="iar-chip" style="--c:${x[2]}">${x[3]}</span>` : ''; };
  const quien = (nombre, sub) => `<span class="iar-quien"><span style="min-width:0"><b>${esc(nombre)}</b><small>${sub}</small></span></span>`;
  function filaSus(s, pend) {
    const meta = [s.plan ? esc(s.plan) : '', s.ciclo === 'anual' ? 'Anual' : 'Mensual',
      pend ? `Por cobrar el día ${s.dia_cobro}` : `<span style="color:var(--green)">Cobrado ${dd(s.cargo.fecha)}</span>`].filter(Boolean).join(' · ');
    const sub = meta + (DESC[s.proveedor] ? ` — ${DESC[s.proveedor]}` : '');
    const celdas = `${quien(s.proveedor, sub)}<span class="c-grupo">${chip(s.grupo)}</span><span${pend ? ' class="off"' : ''}>${usd(pend ? s.monto_usd : s.cargo.monto)}</span><span class="chev">${admin ? ICO.chev : ''}</span>`;
    return admin ? `<button class="iar-fila" type="button" data-cd="editar" data-id="${s.id}" title="Editar">${celdas}</button>` : `<div class="iar-fila">${celdas}</div>`;
  }
  function filaConsumo(c) {
    const [base, sub] = String(c.fuente).split(':');
    const nombre = sub ? `Tareas · ${sub}` : (FUENTES[base] || base);
    const meta = [c.modelo, `${Number(c.llamadas || 0).toLocaleString('es-VE')} llamadas`].filter(Boolean).map(esc).join(' · ') + (DESC_FUENTE[base] ? ` — ${DESC_FUENTE[base]}` : '');
    return `<div class="iar-fila">${quien(nombre, meta)}<span class="c-grupo"><span class="iar-chip" style="--c:var(--accent)">Por uso</span></span><span>${usd(c.usd)}</span><span></span></div>`;
  }

  function resumen() {
    const d = datos, t = d.totales || {}, a = d.anterior || {}, fijo = Number(t.cargado || 0), cons = Number(t.consumo || 0), total = fijo + cons;
    const dif = total - Number(a.total || 0), pct = n => total ? (n / total * 100).toFixed(1) : 0;
    const mesAnt = mesTxt(new Date(Date.UTC(+d.mes.slice(0, 4), +d.mes.slice(5, 7) - 2, 1)).toISOString());
    const porLead = leads == null ? '…' : leads ? '≈ ' + usd(total / leads) : '—';
    $('#cd-resumen').innerHTML = `<div class="iar-total">${usd(total)}<small>en el mes</small></div>
      ${Number(a.total) ? `<div class="iar-dif">${dif >= 0 ? '+' : '−'}${usd(Math.abs(dif))} vs ${mesAnt}</div>` : ''}
      <div class="iar-pila" aria-hidden="true"><i style="width:${pct(fijo)}%;background:var(--blue)"></i><i style="width:${pct(cons)}%;background:var(--accent)"></i></div>
      <div class="iar-ley"><div><u style="background:var(--blue)"></u>Suscripciones<b>${usd(fijo)}</b></div><div><u style="background:var(--accent)"></u>Consumo de IA por uso<b>${usd(cons)}</b></div></div>
      <div class="iar-por-lead" title="Total del mes dividido entre los leads que trajo la IA en el mes"><span>Costo por lead de la IA${leads ? ` (${leads.toLocaleString('es-VE')} leads)` : ''}</span><b>${porLead}</b></div>`;
  }

  function render() {
    const d = datos, pend = d.suscripciones.filter(porCobrar), lista = d.suscripciones.filter(s => s.cargo), cons = d.consumo || [];
    $('#cd-etiqueta').textContent = mesTxt(d.mes);
    $('[data-cd="sig"]').disabled = off >= 0;
    resumen();
    $('#cd-cuerpo').innerHTML = `<div class="iar-fila iar-cab" style="border-top:0"><span>Suscripción</span><span class="c-grupo">Tipo</span><span>Monto</span><span></span></div>`
      + (lista.length || pend.length ? lista.map(s => filaSus(s, false)).join('') + pend.map(s => filaSus(s, true)).join('') : '<div class="iar-vacio">Nada cobrado este mes.</div>')
      + cons.map(filaConsumo).join('');
    $('#cd-ind-caja').innerHTML = tarjetaInd();
  }

  // Costo por lead = total del mes ÷ leads que trajo la IA en ese mes (día de Caracas, UTC-4).
  async function contarLeads(mes) {
    if (!leadsMes) return;
    const [y, m] = mes.split('-').map(Number), sig = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
    const hasta = new Date(Math.min(Date.now(), Date.parse(sig + 'T04:00:00Z'))).toISOString();
    try { const n = await leadsMes(mes + 'T04:00:00Z', hasta); if (mes === mesIso()) { leads = Number(n) || 0; if (datos) resumen(); } } catch (e) { console.error('costo por lead', e); }
  }

  async function cargar() {
    if (!montado) { marco(); montado = true; }
    const n = ++pedido, mes = mesIso();
    $('#cd-etiqueta').textContent = mesTxt(mes);
    leads = null; contarLeads(mes);
    const { data, error: e } = await sb.rpc('costos_digitales', { p_mes: mes });
    if (n !== pedido) return;
    if (e || !data) { error('No se pudieron cargar los costos digitales'); return; }
    datos = data; render();
    cargarInd();
    // Refresco cada 60 s solo con la sección a la vista y en el mes actual. La
    // sección activa se consulta por clase (offsetParent forzaba layout).
    reloj ||= setInterval(() => { if (off === 0 && raiz.closest('.section')?.classList.contains('active') && !document.hidden) cargarInd(); }, 60000);
  }

  async function editar(s) {
    const f = await confirmar({ titulo: s ? 'Editar suscripción' : 'Agregar suscripción', textoOk: 'Guardar',
      detalle: s ? 'Cambiar el monto no toca los cargos ya cobrados.' : 'Si el día de cobro de este mes ya pasó, el cargo entra hoy al Balance.', campos: [
      { id: 'proveedor', label: 'Proveedor', placeholder: 'Ej: Claude, Zernio, Supabase', valor: s?.proveedor || '', requerido: true },
      { id: 'plan', label: 'Plan', placeholder: 'Ej: Max, Pro, 5 cuentas', valor: s?.plan || '' },
      { id: 'grupo', label: 'Grupo', tipo: 'select', opciones: GRUPOS.map(([v, t]) => ({ v, t })), valor: s?.grupo || 'ia', requerido: true },
      { id: 'monto', label: 'Monto por cobro (USD)', tipo: 'number', step: 0.01, min: 0, valor: s?.monto_usd ?? '', requerido: true },
      { id: 'ciclo', label: 'Ciclo', tipo: 'select', opciones: [{ v: 'mensual', t: 'Mensual' }, { v: 'anual', t: 'Anual' }], valor: s?.ciclo || 'mensual', requerido: true },
      { id: 'dia', label: 'Día de cobro (1 a 28)', tipo: 'number', step: 1, min: 1, max: 28, valor: s?.dia_cobro ?? 1, requerido: true },
      { id: 'mes', label: 'Mes de cobro (solo si es anual)', tipo: 'select', opciones: [{ v: '', t: '—' }, ...MESES.map((m, i) => ({ v: i + 1, t: m }))], valor: s?.mes_cobro ?? '', requeridoSi: o => o.ciclo === 'anual' },
      { id: 'desde', label: 'Desde', tipo: 'date', valor: s?.desde || hoy(), requerido: true },
      { id: 'activa', label: 'Activa (se sigue cobrando)', tipo: 'check', valor: s ? s.activa : true },
      { id: 'notas', label: 'Notas', tipo: 'textarea', valor: s?.notas || '' },
    ] });
    if (!f) return;
    const { data, error: e } = await sb.rpc('guardar_suscripcion', {
      p_proveedor: f.proveedor, p_plan: f.plan || null, p_grupo: f.grupo, p_monto_usd: Number(String(f.monto).replace(',', '.')),
      p_ciclo: f.ciclo, p_dia_cobro: Number(f.dia), p_mes_cobro: f.ciclo === 'anual' ? Number(f.mes) : null,
      p_activa: f.activa, p_desde: f.desde, p_hasta: s?.hasta ?? null, p_notas: f.notas || null, p_id: s?.id ?? null,
    });
    if (e || !data?.ok) { error(ERRORES[data?.error] || 'No se pudo guardar: ' + (e?.message || data?.error || '')); return; }
    ok(data.cargos ? 'Guardada · cargo de este mes enviado al Balance' : 'Suscripción guardada');
    cargar();
  }

  return { cargar };
}
