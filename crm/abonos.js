// Abonos de una reserva: lista + alta + edición + eliminación.
// Vive aparte de app.js (mismo patrón que documentos-revisiones.js) porque app.js
// ya está en 30k líneas y la UI de abonos tiene su propio ciclo de vida.
// La tabla reserva_abonos no tiene grants: todo pasa por las RPC.
const ERRORES = {
  reserva_no_disponible: 'La reserva no está disponible.',
  lead_fuera_de_ventas: 'El lead tiene que estar en Pago realizado o Venta completa para cobrar un pago.',
  supera_saldo: 'El pago supera el saldo pendiente de la reserva.',
  monto_invalido: 'Escribe un monto mayor a cero, con dos decimales como máximo.',
  moneda_invalida: 'Elige la moneda del pago.',
  metodo_invalido: 'Elige el método de pago.',
  referencia_requerida: 'Escribe la referencia o sube la captura del comprobante.',
  captura_requerida: 'Sube la captura del comprobante del pago (o elige Efectivo si no hay comprobante).',
  referencia_invalida: 'La referencia es demasiado larga.',
  nota_demasiado_larga: 'La nota es demasiado larga.',
  tasa_no_disponible: 'No hay tasa cargada para esa opción: elige otra tasa o registra el pago en dólares.',
  tasa_tipo_invalida: 'Elige la tasa del cobro: BCV dólar, BCV euro o USDT.',
  comprobante_path_invalido: 'La captura no quedó guardada en tu carpeta. Vuelve a subirla.',
  solicitud_requerida: 'No se pudo identificar la operación. Cierra el formulario y reintenta.',
  solicitud_con_otros_datos: 'Esa operación ya se registró con otros datos. Recarga la reserva y verifica.',
  abono_anulado: 'Ese pago está anulado: no se edita, se elimina.',
  fecha_invalida: 'La fecha del pago no puede ser futura.',
  tasa_invalida: 'Escribe una tasa mayor a cero.',
  abono_respaldo_no_anulable: 'El saldo anterior es el acumulado que ya tenía la reserva: no se elimina, edítalo con los datos del pago.',
  abono_no_encontrado: 'El pago no existe.',
  motivo_requerido: 'Explica el motivo con al menos 4 caracteres.',
  motivo_demasiado_largo: 'El motivo es demasiado largo.',
  saldo_incompatible: 'Anular dejaría el acumulado en negativo.',
  conflicto_revision: 'Otro usuario guardó una revisión del voucher. Recarga la reserva y reintenta.',
  documento_anulado: 'El voucher está anulado: no se le puede agregar el pago.',
  sincronizar_solo_pago: 'El voucher cambió de total: esto es una corrección, no un pago. Revísalo desde Voucher.',
  sincronizar_baja_pago: 'El voucher ya declara más cobrado que la reserva. Revísalo desde Voucher.',
  montos_invalidos: 'El voucher quedaría con más pagado que su total. Revísalo desde Voucher.',
  fechas_invalidas: 'El voucher tiene la salida antes de la entrada. Corrígelo desde Voucher.',
  nombre_requerido: 'El voucher no tiene nombre de cliente. Corrígelo desde Voucher.',
  selecciona_servicio: 'La reserva tiene varios servicios y ninguno es hospedaje: actualiza el voucher desde Voucher.',
  voucher_pendiente_confirmacion: 'El voucher todavía no está confirmado como venta.',
  pago_movil_en_bs: 'El Pago móvil se registra en bolívares: elige VES (puedes escribir el monto en dólares y se calcula en Bs).',
  sin_librerias: 'No cargaron las herramientas de PDF. Recarga la página y toca «Reintentar documentos».',
  voucher_no_leido: 'No se pudo leer el voucher de la reserva. Toca «Reintentar documentos».',
  servicio_invalido: 'Ese servicio ya no está en la reserva. Recarga la reserva y elige otro.',
  posible_duplicado: 'Ya hay un pago con ese monto y esa referencia en las últimas 48 horas.',
  orden_desactualizado: 'Los pagos cambiaron mientras los ordenabas: se recargó la lista, vuelve a ordenarlos.',
  abono_no_pendiente: 'Ese pago ya no está por verificar: otra persona lo resolvió. Recarga.',
  datos_invalidos: 'Faltan datos para verificar el pago.',
  abono_verificado: 'Ese pago ya fue conciliado con el banco por administración: pídele a administración que corrija el monto, el método o la referencia.',
  destino_invalido: 'Elige otra reserva para aplicar el saldo.',
  otro_cliente: 'Esa reserva es de otro cliente (otro teléfono): el saldo a favor solo pasa entre reservas del mismo cliente.',
  sin_saldo_a_favor: 'La reserva ya no tiene saldo a favor. Recarga.',
  supera_saldo_a_favor: 'El monto supera el saldo a favor de la reserva.',
  traslado_no_encontrado: 'Ese traslado no existe.',
  traslado_anulado: 'Ese traslado ya estaba deshecho.',
  referencia_demasiado_larga: 'La referencia es demasiado larga (máximo 120 caracteres).',
  reembolso_no_encontrado: 'Ese reembolso no existe.',
  reembolso_anulado: 'Ese reembolso ya estaba deshecho.',
};
// Finanzas Fase 1: aprobar o rechazar un abono por verificar. También lo usa el tablero de Pagos (app.js).
export async function verificarAbono(sb, id, aprobar, motivo = null) {
  const { data, error } = await sb.rpc('finanzas_abono_verificar', { p_abono_id: id, p_aprobar: aprobar, p_motivo: motivo });
  if (error) throw new Error(error.code === '42501' ? 'Solo administración verifica pagos.' : error.message);
  if (!data?.ok) throw new Error(ERRORES[data?.error] || data?.error || 'Sin respuesta del servidor');
  return data;
}
const TIPO_SERV = { hospedaje: 'Hospedaje', boleto_aereo: 'Boleto aéreo', traslado_terrestre: 'Traslado', full_day: 'Full day', seguro: 'Seguro', otro: 'Otro' };
// El abono en Bs se cobra a la tasa que se elija (pedido del dueño 30-oct); USDT es Binance P2P.
const TASAS = { USD: 'BCV dólar', EUR: 'BCV euro', USDT: 'USDT' };
const METODOS = ['Pago móvil', 'Zelle', 'Efectivo', 'Transferencia', 'TDC', 'Binance', 'Bizum'];
// Recargo que cobra el procesador y paga el cliente (dueño 8-dic). Espejo de recargo_metodo_pct en la base.
const recargoPct = (metodo, moneda) => metodo === 'TDC' ? 3.5 : metodo === 'Binance' ? 2 : metodo === 'Transferencia' && moneda === 'USD' ? 3 : 0;
const CSS = `
.ab-top{display:flex;flex-wrap:wrap;gap:7px;align-items:stretch;margin:0 0 14px}
.ab-kpi{flex:1 1 92px;min-width:92px;padding:9px 11px;border:1px solid var(--line2);border-radius:10px;background:var(--panel)}
.ab-kpi span{display:block;font-size:13px;font-weight:600;color:var(--muted)}
.ab-kpi b{font-size:18px;font-weight:800;color:var(--txt)}
.ab-kpi.ab-saldo b{color:var(--accent-ink)}
.ab-nuevo{flex:1 1 auto;min-height:44px;margin:0;font-size:14px}
.ab-registrar{flex-basis:100%}
.ab-form{margin:0 0 14px;padding:14px;border:1px solid var(--line2);border-radius:12px;background:var(--panel)}
.ab-grid{display:grid;grid-template-columns:1fr 1fr;gap:11px}
.ab-tasa{margin:9px 0 0;padding:9px 11px;border-radius:10px;background:var(--accent-soft);color:var(--accent-txt);font-size:13px}
.ab-tasa b{color:var(--txt)}
.ab-tasa .ab-chips{margin:0 0 7px}
.ab-tasa-fecha{color:var(--muted)}
.ab-tasa .ab-grid{margin-top:4px}
.ab-chips{display:flex;flex-wrap:wrap;gap:7px;margin:7px 0 0}
.ab-chip{min-height:44px;padding:0 14px;border:1px solid var(--line2);border-radius:999px;background:transparent;color:var(--txt);font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;transition:all var(--dur-rapida) var(--ease-salida)}
.ab-chip:hover{color:var(--txt);border-color:var(--line2)}
.ab-chip.on{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.ab-acciones{display:flex;flex-wrap:wrap;gap:9px;margin:14px 0 0}
.ab-acciones .dbtn{margin:0}
.ab-lista{display:flex;flex-direction:column;gap:9px;margin:0;padding:0;list-style:none}
.ab-fila{padding:11px 14px;border:1px solid var(--line2);border-radius:10px;background:var(--panel)}
.ab-fila-top{display:flex;flex-wrap:wrap;gap:7px;align-items:baseline}
.ab-fila-top b{font-size:16px;font-weight:800}
.ab-origen{font-size:13px;color:var(--muted)}
.ab-tag{padding:2px 9px;border-radius:999px;border:1px solid var(--line2);font-size:13px;font-weight:700;color:var(--muted)}
.ab-tag.ab-respaldo{color:var(--amber);border-color:var(--amber)}
.ab-tag.ab-tras-tag{color:var(--accent,var(--amber));border-color:currentColor}
.ab-tras-dest{display:grid;gap:6px;margin:0 0 10px}
.ab-tras-dest label{display:flex;gap:9px;align-items:flex-start;padding:9px 11px;border:1px solid var(--line2);border-radius:10px;cursor:pointer;font-size:13px}
.ab-tras-dest label:has(input:checked){border-color:var(--amber);background:color-mix(in srgb,var(--amber) 8%,transparent)}
.ab-tras-dest input{margin-top:2px}
.ab-tras-dest small{display:block;color:var(--muted);font-size:13px}
.ab-tag.ab-anulada-tag{color:var(--danger);border-color:var(--danger)}
.ab-tag.ab-pend-tag{color:var(--amber);border-color:var(--amber)}
.ab-fila.ab-rechazada{opacity:.75}
.ab-fila-sub{margin:4px 0 0;font-size:13px;line-height:1.4;color:var(--muted)}
.ab-fila.ab-anulada{opacity:.72}
.ab-mini,.ab-anular{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 14px;border:1px solid var(--line2);border-radius:10px;background:var(--panel);color:var(--txt);font-family:inherit;font-size:13px;font-weight:700;cursor:pointer}
.ab-anular{border-color:color-mix(in srgb,var(--danger) 45%,transparent);background:none;color:var(--danger)}
.ab-aviso{margin:0 0 14px;padding:9px 11px;border:1px solid var(--amber);border-radius:10px;font-size:13px;color:var(--txt)}
.ab-err{margin:11px 0 0;font-size:13px;color:var(--danger);min-height:0}
.rv-pie .ab-err{margin:0 0 8px}.ab-err:empty{display:none}
.ab-ia{margin:7px 0 0;font-size:13px;color:var(--muted)}
.ab-vacia{padding:14px;border:1px dashed var(--line2);border-radius:10px;font-size:14px;color:var(--muted)}
.ab-fila-acc{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:7px}
.ab-mini:hover{border-color:var(--accent)}
.ab-docs{font-size:13px;font-weight:700;padding:3px 9px;border-radius:6px;background:color-mix(in srgb,var(--amber) 14%,transparent);color:var(--amber)}
.ab-docs.fallo{background:color-mix(in srgb,var(--danger) 13%,transparent);color:var(--danger)}
.ab-orden-tit{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 10px;margin:0 0 7px;font-size:13px;color:var(--muted)}
.ab-orden-tit b{font-size:14px;font-weight:700;color:var(--txt)}
.ab-lista + .ab-lista,.ab-orden-pie + .ab-lista{margin-top:9px}
.ab-orden-pie{position:sticky;bottom:0;z-index:3;align-items:center;margin:9px 0 0;padding:9px 11px;border:1px solid var(--accent);border-radius:10px;background:var(--panel)}
.ab-orden-pie span{flex:1 1 100%;font-size:13px;font-weight:700;color:var(--accent-ink)}
.ab-fila.ab-mov{display:flex;gap:9px;align-items:flex-start;position:relative}
.ab-cuerpo{flex:1;min-width:0}
.ab-asa{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:44px;min-height:44px;justify-content:center;padding:4px 0;border:1px solid var(--line2);border-radius:8px;background:transparent;color:var(--muted);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none}
.ab-asa:hover,.ab-asa:focus-visible{color:var(--txt);border-color:var(--accent)}
.ab-asa b{font-size:13px;font-weight:800;color:var(--txt)}
.ab-asa i{font-size:11px}
.ab-asa:disabled{cursor:default;opacity:.6}
.ab-pos{flex:0 0 auto;min-width:34px;padding:4px 0;text-align:center;font-size:13px;font-weight:800;border:1px solid var(--line2);border-radius:8px}
.ab-acum{margin:4px 0 0;font-size:13px;color:var(--txt)}
.ab-acum span{color:var(--muted)}
.ab-fila.ab-arrastrando{z-index:2;border-color:var(--accent);box-shadow:0 10px 24px rgba(0,0,0,.18);cursor:grabbing}
.ab-fila.ab-arrastrando .ab-asa{cursor:grabbing;color:var(--accent-ink);border-color:var(--accent)}
@media (max-width:420px){.ab-grid{grid-template-columns:1fr}}
@media (max-width:760px){.ab-fila-acc{gap:12px}}
`;

export function crearAbonos(c) {
  const { sb, esc } = c;
  const usd = n => (Number(n) < 0 ? '−$' : '$') + Math.abs(Number(n || 0)).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = (n, d = 2) => Number(n || 0).toLocaleString('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d });
  const mensaje = e => ERRORES[e?.message || e] || (e?.message || e) || 'No se pudo completar la operación';
  const panel = () => document.querySelector('[data-rv-panel="abonos"]');
  const miUid = () => String(c.usuario() || '');
  const nombreServ = s => `${TIPO_SERV[s.tipo] || s.tipo}${s.descripcion ? ' · ' + s.descripcion : ''}`;
  // Regla del dueño: los abonos son del hospedaje y los boletos se pagan de contado.
  const tasaDe = (d, t) => Number(d?.tasas?.[t]?.tasa || (t === 'USD' ? d?.tasa_ves : 0) || 0);
  const nombreTasa = t => TASAS[t] || 'BCV dólar';
  const diaIso = f => new Date(f || Date.now()).toLocaleDateString('en-CA', { timeZone: 'America/Caracas' });
  const hospUnico = d => { const h = (d?.servicios || []).filter(s => s.tipo === 'hospedaje'); return h.length === 1 ? Number(h[0].id) : null; };
  const diaCorto = f => String(f || '').slice(0, 10).split('-').reverse().join('/');
  // Pago de un día anterior: la tasa de ese día (RPC tasas_del_dia), no la de hoy (pedido del dueño 7-nov).
  const tasaForm = t => Number(est.tasasFecha?.[t]?.tasa || 0) || tasaDe(est.datos, t);
  async function tasasDelDia(f) {
    if (!f || f >= diaIso(new Date())) return null;
    const { data, error } = await sb.rpc('tasas_del_dia', { p_fecha: f });
    return error || !data ? null : data;
  }
  // Lo verificado suma al pagado y entra al voucher; desde el 20-nov el del asesor nace verificado y
  // «por conciliar» (oficina lo coteja con el banco después). 'por_verificar' queda solo de legado.
  const cuenta = a => !a.anulado_en && (a.estado || 'verificado') === 'verificado';
  const ocupa = a => !a.anulado_en && a.estado !== 'rechazado';
  const oficina = () => !!c.oficina?.();
  let est = { reservaId: null, datos: null, token: 0, tokenIA: 0, tokenFecha: 0, metodo: '', moneda: 'USD', tasaTipo: 'USD', archivo: null, guardando: false, formAbierto: false, tasasFecha: null };

  function inyectarCss() {
    if (document.getElementById('ab-css')) return;
    const s = document.createElement('style'); s.id = 'ab-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  const formSucio = () => !!((est.formAbierto || est.traslado) && est.tocado);
  function asentar() {
    inyectarCss();
    const p = panel(); if (!p) return false;
    p.onclick = e => {
      const b = e.target.closest('[data-ab-accion]'); if (!b) return;
      const a = b.dataset.abAccion;
      // Estas acciones borran el formulario abierto: si ya escribieron algo, se pregunta antes.
      if (['nuevo', 'cerrar', 'editar', 'trasladar', 'reembolsar', 'cerrar-traslado'].includes(a) && formSucio()) {
        c.confirmar({ titulo: '¿Salir sin guardar?', detalle: 'Quedó a medias, sin guardar: un pago.', textoOk: 'Salir sin guardar', textoCancelar: 'Seguir editando', destructivo: true })
          .then(ok => { if (ok) { est.tocado = false; b.isConnected && b.click(); } });
        return;
      }
      if (a === 'metodo' || a === 'tasa') est.tocado = true;
      if (!['metodo', 'tasa', 'cerrar'].includes(a)) c.usoBoton?.('ab:' + a, est.reservaId);
      if (a === 'nuevo') abrirForm();
      else if (a === 'cerrar') { est.archivo = null; est.formAbierto = false; est.editando = null; est.tasasFecha = null; pintar(); }
      else if (a === 'guardar') guardar(b);
      else if (a === 'guardar-orden') guardarOrden(b);
      else if (a === 'deshacer-orden') deshacerOrden();
      else if (a === 'eliminar') eliminar(Number(b.dataset.id));
      else if (a === 'editar') abrirForm(Number(b.dataset.id));
      else if (a === 'recibo') verRecibo(b.dataset.id, b);
      else if (a === 'comprobante') verComprobante(b.dataset.path, b);
      else if (a === 'reintentar') reintentarDocumentos(Number(b.dataset.id), b);
      else if (a === 'verificar' || a === 'rechazar') verificar(Number(b.dataset.id), a === 'verificar', b);
      else if (a === 'trasladar') abrirTraslado();
      else if (a === 'cerrar-traslado') { est.traslado = null; pintar(); }
      else if (a === 'confirmar-traslado') confirmarTraslado(b);
      else if (a === 'deshacer-traslado') deshacerTraslado(b.dataset.tr, b);
      else if (a === 'reembolsar') { est.traslado = { reembolso: true, solicitud: crypto.randomUUID(), monto: favorDe(est.datos).toFixed(2) }; est.tocado = false; est.formAbierto = false; est.editando = null; pintar(); }
      else if (a === 'confirmar-reembolso') confirmarReembolso(b);
      else if (a === 'deshacer-reembolso') deshacerReembolso(b.dataset.tr, b);
      else if (a === 'metodo') {
        // Sin repintar: pintar() recrea el formulario y borraría lo ya escrito.
        est.metodo = b.dataset.metodo;
        p.querySelectorAll('[data-ab-accion="metodo"]').forEach(x => x.classList.toggle('on', x.dataset.metodo === est.metodo));
        const mon = document.getElementById('ab-moneda');
        if (est.metodo === 'Pago móvil' && mon) { if (mon.value !== 'VES') est.fuente = 'USD'; mon.value = 'VES'; est.moneda = 'VES'; actualizarTasa(); }
        // Los métodos en divisas cobran en dólares: pasar a USD (pedido del dueño 4-nov).
        else if (['Zelle', 'Binance'].includes(est.metodo) && mon && mon.value !== 'USD') { mon.value = 'USD'; est.moneda = 'USD'; actualizarTasa(); }
        // Bizum se cobra en euros (dueño 11-dic); euro y dólar van 1 a 1, sin conversión.
        else if (est.metodo === 'Bizum' && mon && mon.value !== 'EUR') { mon.value = 'EUR'; est.moneda = 'EUR'; actualizarTasa(); }
        actualizarRecargo();
      }
      else if (a === 'tasa') {
        est.tasaTipo = b.dataset.tasa;
        const man = document.getElementById('ab-tasa-manual'), ed = est.editando;
        if (man) man.value = ed?.moneda === 'VES' && ed.tasa_tipo === est.tasaTipo && !est.tasasFecha ? ed.tasa_usd_ves : tasaForm(est.tasaTipo) || '';
        p.querySelectorAll('[data-ab-accion="tasa"]').forEach(x => x.classList.toggle('on', x.dataset.tasa === est.tasaTipo));
        actualizarTasa();
      }
    };
    p.onpointerdown = arrastrar;
    p.onkeydown = moverConTeclado;
    // Pago en Bs: el monto se escribe en dólares o en bolívares y el otro se calcula con la tasa
    // (pedido del dueño 13-nov). `est.fuente` = el último que escribieron; ese no se recalcula.
    p.oninput = e => {
      const id = e.target.id;
      if (e.isTrusted && e.target.closest('.ab-form')) est.tocado = true;
      if (id === 'ab-monto') est.fuente = 'USD';
      else if (id === 'ab-monto-bs') est.fuente = 'VES';
      else if (id === 'ab-moneda') { est.fuente = 'USD'; est.moneda = e.target.value; }
      if (['ab-monto', 'ab-monto-bs', 'ab-moneda', 'ab-tasa-manual'].includes(id)) actualizarTasa();
    };
    p.onchange = e => {
      if (e.isTrusted && e.target.closest('.ab-form')) est.tocado = true;
      if (e.target.id === 'ab-file') { est.archivo = e.target.files?.[0] || null; if (est.archivo) leerComprobante(est.archivo); }
      else if (e.target.id === 'ab-fecha') cambiarFecha(e.target.value);
      else if (e.target.id === 'ab-recargo') actualizarRecargo();
    };
    return true;
  }
  function kpis(d) {
    return `<div class="ab-top">
      <div class="ab-kpi"><span>Total</span><b>${usd(d.monto_total)}</b></div>
      <div class="ab-kpi"><span>Pagado</span><b>${usd(d.monto_pagado)}</b></div>
      ${Number(d.monto_por_verificar) > 0 ? `<div class="ab-kpi" title="Cargado por el asesor: suma al pagado cuando administración lo verifique"><span>Por verificar</span><b>${usd(d.monto_por_verificar)}</b></div>` : ''}
      <div class="ab-kpi ab-saldo"><span>${Number(d.monto_pagado) > Number(d.monto_total) ? 'Saldo a favor' : 'Saldo pendiente'}</span><b>${usd(Math.abs(Number(d.monto_total) - Number(d.monto_pagado)))}</b></div>
      ${favorDe(d) > 0 && oficina() && !est.traslado ? '<button class="dbtn gh ab-nuevo" type="button" data-ab-accion="trasladar" title="Pasa el saldo a favor a otra reserva del mismo cliente"><i class="fas fa-right-left"></i> Aplicar a otra reserva</button><button class="dbtn gh ab-nuevo" type="button" data-ab-accion="reembolsar" title="El dinero se le devolvió al cliente: el saldo a favor deja de existir"><i class="fas fa-rotate-left"></i> Reembolsar</button>' : ''}
      ${est.formAbierto || est.traslado ? '' : '<button class="dbtn save ab-nuevo ab-registrar" type="button" data-ab-accion="nuevo"><i class="fas fa-plus" aria-hidden="true"></i> Registrar pago</button>'}
    </div>`;
  }
  // ------------------------------------------------ traslado de saldo a favor (2026-11-19)
  // Dos filas con el mismo traslado_id: «Saldo trasladado» (−) aquí y «Saldo a favor» (+) en el destino.
  const textoSaldo = saldo => Number(saldo) < 0 ? `saldo a favor: ${usd(-Number(saldo))}` : `saldo pendiente: ${usd(saldo)}`;
  const favorDe = d => Math.round((Number(d?.monto_pagado || 0) - Number(d?.monto_total || 0)) * 100) / 100;
  function trasladoHtml(d) {
    const t = est.traslado, favor = favorDe(d);
    if (t.reembolso) return reembolsoHtml(t, favor);
    if (t.cargando) return '<div class="ab-form"><p class="ab-fila-sub">Buscando reservas del mismo cliente…</p></div>';
    const lista = t.destinos || [];
    const cuerpo = !lista.length
      ? '<p class="ab-fila-sub">Este cliente no tiene otra reserva activa con saldo pendiente (se busca por el mismo lead o el mismo teléfono).</p>'
      : `<div class="ab-tras-dest" role="radiogroup" aria-label="Reserva que recibe el saldo">${lista.map(r => `<label><input type="radio" name="ab-tras-dest" value="${r.id}"${Number(r.id) === Number(t.destino) ? ' checked' : ''}>
          <span><b>${esc(r.codigo)}</b> · ${esc(r.destino || 'Sin destino')}${r.fecha_viaje_inicio ? ' · ' + esc(diaCorto(r.fecha_viaje_inicio)) : ''}
          <small>${esc(r.cliente || '')} · debe ${usd(r.saldo_pendiente)} de ${usd(r.monto_total)}</small></span></label>`).join('')}</div>
        <div class="ab-grid"><div><label class="fl" for="ab-tras-monto">Monto a aplicar (máx. ${usd(favor)})</label>
          <input class="ei" id="ab-tras-monto" type="number" min="0.01" step="0.01" inputmode="decimal" value="${esc(t.monto ?? '')}"></div></div>`;
    return `<div class="ab-form">
      <p class="ab-fila-sub">Saldo a favor de esta reserva: <b>${usd(favor)}</b>. Pasa a la otra reserva como «Saldo a favor»; aquí queda como «Saldo trasladado». No toca cuentas ni banco, y se puede deshacer.</p>
      ${cuerpo}
      <p class="ab-err" id="ab-tras-err"></p>
      <div class="ab-acciones">
        ${lista.length ? '<button class="dbtn save" type="button" data-ab-accion="confirmar-traslado"><i class="fas fa-right-left"></i> Aplicar saldo</button>' : ''}
        <button class="dbtn gh" type="button" data-ab-accion="cerrar-traslado">Cancelar</button>
      </div></div>`;
  }
  async function abrirTraslado() {
    const id = est.reservaId;
    est.traslado = { cargando: true }; est.tocado = false; est.formAbierto = false; est.editando = null; pintar();
    const { data, error } = await sb.rpc('traslado_saldo_destinos', { p_reserva_id: id });
    if (est.reservaId !== id || !est.traslado) return;
    if (error || !data?.ok) { est.traslado = null; pintar(); return c.error(error?.code === '42501' ? 'Solo administración aplica saldos a favor.' : rpcErr(error, data)); }
    const favor = favorDe(est.datos), primero = data.destinos?.[0];
    est.traslado = { destinos: data.destinos || [], destino: primero?.id ?? null, solicitud: crypto.randomUUID(),
      monto: primero ? Math.min(favor, Number(primero.saldo_pendiente)).toFixed(2) : null };
    pintar();
  }
  async function confirmarTraslado(btn) {
    const t = est.traslado; if (!t || est.guardando) return;
    const err = document.getElementById('ab-tras-err'), poner = m => { if (err) err.textContent = m || ''; };
    const destino = Number(panel()?.querySelector('input[name="ab-tras-dest"]:checked')?.value || 0);
    const monto = Math.round(Number(document.getElementById('ab-tras-monto')?.value || 0) * 100) / 100;
    const r = (t.destinos || []).find(x => Number(x.id) === destino);
    if (!r) return poner('Elige la reserva que recibe el saldo.');
    if (!(monto > 0)) return poner(ERRORES.monto_invalido);
    if (monto > favorDe(est.datos)) return poner(ERRORES.supera_saldo_a_favor);
    if (monto > Number(r.saldo_pendiente)) return poner(`${r.codigo} solo debe ${usd(r.saldo_pendiente)}.`);
    // Otro destino o monto = otra operación (el servidor rechaza reusar la solicitud con otros datos).
    if (t.destino !== destino || Number(t.monto) !== monto) { t.solicitud = crypto.randomUUID(); t.destino = destino; t.monto = monto.toFixed(2); }
    est.guardando = true; btn.disabled = true;
    try {
      const { data, error } = await sb.rpc('trasladar_saldo_a_favor', { p_origen_id: est.reservaId, p_destino_id: destino, p_monto: monto, p_solicitud_id: t.solicitud });
      if (error) return poner(error.code === '42501' ? 'Solo administración aplica saldos a favor.' : error.message);
      if (!data?.ok) return poner(mensaje(data?.error) + (data?.saldo_pendiente != null ? ` (${r.codigo} debe ${usd(data.saldo_pendiente)})` : ''));
      est.traslado = null; est.datos = null;
      await cargar(est.reservaId);
      c.pagosCambiaron?.();
      c.ok(`${usd(monto)} aplicados a ${r.codigo}${data.destino ? ` · ahora debe ${usd(data.destino.saldo_pendiente)}` : ''}. Si ya tenían voucher, actualízalo desde Voucher en cada reserva.`);
    } finally { est.guardando = false; if (btn.isConnected) btn.disabled = false; }
  }
  async function deshacerTraslado(trasladoId, btn) {
    const a = (est.datos?.abonos || []).find(x => x.traslado_id === trasladoId && !x.anulado_en);
    if (!a || est.guardando) return;
    const motivo = await c.pedir({ titulo: 'Deshacer traslado de saldo', detalle: `${usd(Math.abs(Number(a.monto_usd)))} entre esta reserva y ${a.referencia || 'la otra'}. Las dos reservas vuelven a como estaban.`,
      label: 'Motivo', tipo: 'textarea', requerido: true, textoOk: 'Deshacer', destructivo: true });
    if (!motivo) return;
    est.guardando = true; if (btn) btn.disabled = true;
    try {
      const { data, error } = await sb.rpc('deshacer_traslado_saldo', { p_traslado_id: trasladoId, p_motivo: motivo });
      if (error) return c.error(error.code === '42501' ? 'Solo administración deshace traslados.' : error.message);
      if (!data?.ok) return c.error(mensaje(data?.error));
      est.datos = null; await cargar(est.reservaId);
      c.pagosCambiaron?.();
      c.ok(`Traslado deshecho · ${data.origen?.codigo} vuelve a tener ${usd(data.origen?.saldo_a_favor)} a favor.`);
    } finally { est.guardando = false; if (btn?.isConnected) btn.disabled = false; }
  }
  // ------------------------------------------------ reembolso de saldo a favor (2026-11-19)
  // Una fila «Reembolso» (−) con traslado_id propio; sin cuenta ni banco (decisión del dueño). Viaja en est.traslado.
  function reembolsoHtml(t, favor) {
    return `<div class="ab-form">
      <p class="ab-fila-sub">Saldo a favor de esta reserva: <b>${usd(favor)}</b>. Registra lo que se le devolvió al cliente: queda una fila «Reembolso» y el saldo a favor baja. No toca cuentas ni banco, y se puede deshacer.</p>
      <div class="ab-grid">
        <div><label class="fl" for="ab-rb-monto">Monto devuelto (máx. ${usd(favor)})</label>
          <input class="ei" id="ab-rb-monto" type="number" min="0.01" step="0.01" inputmode="decimal" value="${esc(t.monto ?? '')}"></div>
        <div><label class="fl" for="ab-rb-ref">Referencia del reembolso</label>
          <input class="ei" id="ab-rb-ref" type="text" maxlength="120" placeholder="N.º de operación, Zelle, etc." value="${esc(t.ref ?? '')}"></div>
      </div>
      <label class="fl" for="ab-rb-motivo">Motivo</label>
      <textarea class="ei" id="ab-rb-motivo" rows="2" maxlength="500" placeholder="Por qué se devolvió el dinero">${esc(t.motivo ?? '')}</textarea>
      <p class="ab-err" id="ab-rb-err"></p>
      <div class="ab-acciones">
        <button class="dbtn save" type="button" data-ab-accion="confirmar-reembolso"><i class="fas fa-rotate-left"></i> Registrar reembolso</button>
        <button class="dbtn gh" type="button" data-ab-accion="cerrar-traslado">Cancelar</button>
      </div></div>`;
  }
  async function confirmarReembolso(btn) {
    const t = est.traslado; if (!t?.reembolso || est.guardando) return;
    const err = document.getElementById('ab-rb-err'), poner = m => { if (err) err.textContent = m || ''; };
    const monto = Math.round(Number(document.getElementById('ab-rb-monto')?.value || 0) * 100) / 100;
    const ref = (document.getElementById('ab-rb-ref')?.value || '').trim(), motivo = (document.getElementById('ab-rb-motivo')?.value || '').trim();
    if (!(monto > 0)) return poner(ERRORES.monto_invalido);
    if (monto > favorDe(est.datos)) return poner(ERRORES.supera_saldo_a_favor);
    if (ref.length < 3) return poner('Escribe la referencia del reembolso.');
    if (motivo.length < 4) return poner(ERRORES.motivo_requerido);
    if (Number(t.monto) !== monto) { t.solicitud = crypto.randomUUID(); t.monto = monto.toFixed(2); }
    t.ref = ref; t.motivo = motivo;
    est.guardando = true; btn.disabled = true;
    try {
      const { data, error } = await sb.rpc('registrar_reembolso_saldo', { p_reserva_id: est.reservaId, p_monto: monto, p_referencia: ref, p_motivo: motivo, p_solicitud_id: t.solicitud });
      if (error) return poner(error.code === '42501' ? 'Solo administración registra reembolsos.' : error.message);
      if (!data?.ok) return poner(mensaje(data?.error));
      est.traslado = null; est.datos = null;
      await cargar(est.reservaId);
      c.pagosCambiaron?.();
      c.ok(`Reembolso de ${usd(monto)} registrado${data.reserva ? ` · saldo a favor: ${usd(data.reserva.saldo_a_favor)}` : ''}. Si ya tenía voucher, actualízalo desde Voucher.`);
    } finally { est.guardando = false; if (btn.isConnected) btn.disabled = false; }
  }
  async function deshacerReembolso(id, btn) {
    const a = (est.datos?.abonos || []).find(x => x.traslado_id === id && !x.anulado_en);
    if (!a || est.guardando) return;
    const motivo = await c.pedir({ titulo: 'Deshacer reembolso', detalle: `${usd(Math.abs(Number(a.monto_usd)))} vuelven a quedar como saldo a favor de esta reserva.`,
      label: 'Motivo', tipo: 'textarea', requerido: true, textoOk: 'Deshacer', destructivo: true });
    if (!motivo) return;
    est.guardando = true; if (btn) btn.disabled = true;
    try {
      const { data, error } = await sb.rpc('deshacer_reembolso_saldo', { p_reembolso_id: id, p_motivo: motivo });
      if (error) return c.error(error.code === '42501' ? 'Solo administración deshace reembolsos.' : error.message);
      if (!data?.ok) return c.error(mensaje(data?.error));
      est.datos = null; await cargar(est.reservaId);
      c.pagosCambiaron?.();
      c.ok(`Reembolso deshecho · la reserva vuelve a tener ${usd(data.reserva?.saldo_a_favor)} a favor.`);
    } finally { est.guardando = false; if (btn?.isConnected) btn.disabled = false; }
  }
  function avisoCuadre(d) {
    const dif = Number(d.monto_pagado || 0) - Number(d.pagado_con_detalle || 0);
    if (Math.abs(dif) < 0.005) return '';
    return `<p class="ab-aviso">Hay ${usd(dif)} cobrados sin detalle de pago${(d.abonos || []).length ? '' : '. El próximo pago los agrupa como «Saldo anterior»'}.</p>`;
  }
  function formHtml(d) {
    const chips = METODOS.map(m => `<button class="ab-chip ${m === est.metodo ? 'on' : ''}" type="button" data-ab-accion="metodo" data-metodo="${esc(m)}">${esc(m)}</button>`).join('');
    const servs = d.servicios || [], hosp = hospUnico(d), ed = est.editando;
    const elegido = ed ? Number(ed.servicio_id || 0) : hosp;
    const servicio = servs.length > 1 ? `<label class="fl" for="ab-servicio">Servicio que paga</label><select class="ei" id="ab-servicio">
        ${hosp && !ed ? '' : '<option value="">Toda la reserva</option>'}${servs.map(s => `<option value="${s.id}"${Number(s.id) === elegido ? ' selected' : ''}>${esc(nombreServ(s))} · ${usd(s.precio_usd)}</option>`).join('')}</select>` : '';
    const captura = `<label class="fl" for="ab-file">${ed ? (ed.comprobante_path ? 'Leer otro comprobante (llena los datos; se conserva el guardado)' : 'Captura del comprobante (llena los datos y queda guardada)') : 'Captura del comprobante (opcional: llena los datos sola)'}</label>
      <input class="ei" id="ab-file" type="file" accept="image/jpeg,image/png,image/webp">
      <p class="ab-ia" id="ab-ia" hidden></p>`;
    return `<div class="ab-form ab-form-pago">
      <h3 class="rv-editor-sub"><i class="fas fa-money-bill-wave" aria-hidden="true"></i> ${ed ? 'Editar pago' : 'Registrar pago'}</h3>
      ${ed ? '' : captura}
      ${ed ? `<p class="ab-fila-sub">Editando el pago de ${usd(ed.monto_usd)} del ${esc(c.fecha(ed.fecha))}. El recibo se vuelve a generar.</p>` : ''}
      <div class="ab-grid">
        <div><label class="fl" for="ab-monto">Monto${est.moneda === 'EUR' ? ' en euros' : ' en dólares'}</label><input class="ei" id="ab-monto" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0,00" value="${ed ? esc(ed.moneda === 'VES' ? ed.monto_usd : ed.monto_original) : ''}"></div>
        <div><label class="fl" for="ab-moneda">Moneda</label><select class="ei" id="ab-moneda">
          <option value="USD"${est.moneda === 'USD' ? ' selected' : ''}>Dólares (USD)</option>
          <option value="VES"${est.moneda === 'VES' ? ' selected' : ''}>Bolívares (VES)</option>
          <option value="EUR"${est.moneda === 'EUR' ? ' selected' : ''}>Euros (EUR) · 1 a 1</option></select></div>
      </div>
      <div class="ab-tasa" id="ab-tasa-box" ${est.moneda === 'VES' ? '' : 'hidden'}>
        <div class="ab-chips" role="group" aria-label="Tasa del cobro">${Object.entries(TASAS).map(([t, n]) => `<button class="ab-chip ${t === est.tasaTipo ? 'on' : ''}" type="button" data-ab-accion="tasa" data-tasa="${t}"${tasaForm(t) || ed ? '' : ' disabled title="Sin tasa cargada"'}>${n}</button>`).join('')}</div>
        Tasa <span id="ab-tasa-nombre"></span> <b id="ab-tasa">—</b> Bs/USD <span class="ab-tasa-fecha" id="ab-tasa-fecha"></span>
        <div class="ab-grid">
          <div><label class="fl" for="ab-monto-bs">Monto en bolívares</label><input class="ei" id="ab-monto-bs" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Se calcula del monto en dólares" value="${ed?.moneda === 'VES' ? esc(ed.monto_original) : ''}"></div>
          ${ed ? `<div><label class="fl" for="ab-tasa-manual">Tasa del día del pago (Bs/USD)</label><input class="ei" id="ab-tasa-manual" type="number" min="0" step="0.0001" inputmode="decimal" value="${ed.moneda === 'VES' ? esc(ed.tasa_usd_ves || '') : esc(tasaDe(d, est.tasaTipo) || '')}"></div>` : ''}
        </div></div>
      <label class="fl">Método de pago</label>
      <div class="ab-chips">${chips}</div>
      <div class="ab-tasa" id="ab-recargo-box" hidden>
        <label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="ab-recargo"${!ed || Number(ed.recargo_usd) > 0 || Number(ed.recargo_pct) > 0 ? ' checked' : ''}> <span>El monto incluye el recargo <b id="ab-recargo-pct"></b></span></label>
        <div id="ab-recargo-det" style="margin-top:5px"></div></div>
      ${servicio}
      <label class="fl" for="ab-ref">Referencia</label><input class="ei" id="ab-ref" maxlength="120" placeholder="Número de operación" value="${ed ? esc(ed.referencia || '') : ''}">
      <label class="fl" for="ab-fecha">Fecha del pago</label><input class="ei" id="ab-fecha" type="date" min="2020-01-01" max="${diaIso(new Date())}" value="${ed ? diaIso(ed.fecha) : diaIso(new Date())}">
      <label class="fl" for="ab-nota">Nota (opcional)</label><textarea class="ei" id="ab-nota" maxlength="2000" rows="2">${ed ? esc(ed.nota || '') : ''}</textarea>
      ${ed ? captura : ''}
      <div class="rv-pie"><p class="ab-err" id="ab-err"></p><div class="rv-pie-btns">
        <button class="dbtn gh" type="button" data-ab-accion="cerrar">Cancelar</button>
        <button class="dbtn save" type="button" data-ab-accion="guardar"><i class="fas fa-floppy-disk"></i> ${ed ? 'Guardar cambios' : 'Registrar pago'}</button>
      </div></div>
    </div>`;
  }
  const btnComprobante = a => a.comprobante_path ? `<button class="ab-mini" type="button" data-ab-accion="comprobante" data-path="${esc(a.comprobante_path)}"><i class="fas fa-receipt"></i>Comprobante</button>` : '';
  // Vigentes con su puesto en el voucher (1°, 2°...) y lo que lleva abonado hasta ese abono.
  // `mover`: se puede arrastrar (más de uno y sin el formulario abierto, que pintar() borraría).
  function filaHtml(a, pos = 0, acum = 0, mover = false) {
    const tras = !!a.traslado_id, rb = tras && a.metodo === 'Reembolso';
    const ref = rb ? ` · ref. ${esc(a.referencia || '')}${a.nota ? ` · ${esc(a.nota)}` : ''}` : tras ? (a.nota ? ` · ${esc(a.nota)}` : '') : a.referencia ? ` · ${esc(a.referencia)}` : a.comprobante_path ? ' · captura adjunta' : '';
    const servs = est.datos?.servicios || [];
    const serv = servs.length > 1 && a.servicio_id ? servs.find(s => Number(s.id) === Number(a.servicio_id)) : null;
    const total = Number(est.datos?.monto_total || 0);
    const puesto = !pos ? '' : mover
      ? `<button class="ab-asa" type="button" data-ab-asa aria-label="Pago ${pos}° en el voucher: arrastra o usa las flechas para moverlo" title="Arrastra para cambiar el orden"><b>${pos}°</b><i class="fas fa-grip-lines"></i></button>`
      : `<span class="ab-pos" title="Puesto en el voucher">${pos}°</span>`;
    return `<li class="ab-fila${a.anulado_en ? ' ab-anulada' : a.estado === 'rechazado' ? ' ab-rechazada' : ''}${pos ? ' ab-mov' : ''}" data-id="${a.id}">${puesto}${pos ? '<div class="ab-cuerpo">' : ''}
      <div class="ab-fila-top"><b>${usd(a.monto_usd)}</b>
        ${tras ? '' : `<span class="ab-origen">${esc(a.moneda)} ${num(a.monto_original)}${a.moneda === 'VES' && a.tasa_usd_ves ? ` · tasa ${a.tasa_tipo ? nombreTasa(a.tasa_tipo) + ' ' : ''}${num(a.tasa_usd_ves, 4)}` : ''}${Number(a.recargo_usd) > 0 ? ` · recargo ${num(a.recargo_pct, a.recargo_pct % 1 ? 1 : 0)} %: ${usd(a.recargo_usd)}` : ''}</span>`}
        <span class="ab-tag${tras ? ' ab-tras-tag' : ''}"${rb ? ' title="Dinero devuelto al cliente: descuenta del saldo a favor"' : tras ? ' title="Saldo a favor movido entre reservas del mismo cliente: no es un cobro nuevo"' : ''}>${esc(a.metodo)}</span>
        ${serv ? `<span class="ab-tag" title="${esc(nombreServ(serv))}">${esc(TIPO_SERV[serv.tipo] || serv.tipo)}</span>` : ''}
        ${/^inicial/i.test(a.nota || '') ? '<span class="ab-tag">Inicial reserva</span>' : ''}
        ${a.respaldo ? '<span class="ab-tag ab-respaldo" title="Lo cobrado antes de que existiera el registro de pagos: no tiene recibo propio">Cobrado antes</span>' : ''}
        ${a.anulado_en ? '<span class="ab-tag ab-anulada-tag">Anulado</span>' : a.estado === 'por_verificar' ? '<span class="ab-tag ab-pend-tag" title="Suma al pagado cuando administración lo verifique">Por verificar</span>' : a.estado === 'rechazado' ? '<span class="ab-tag ab-anulada-tag">Rechazado</span>' : ''}
      </div>
      <p class="ab-fila-sub">${esc(c.fecha(a.fecha))}${ref}${a.asesor ? ' · ' + esc(a.asesor) : ''}</p>
      ${pos ? `<p class="ab-acum">Lleva abonado <b>${usd(acum)}</b> <span>de ${usd(total)} · resta ${usd(Math.max(0, total - acum))}</span></p>` : ''}
      ${tras ? (a.anulado_en ? `<p class="ab-fila-sub">${rb ? 'Reembolso' : 'Traslado'} deshecho: ${esc(a.anulado_motivo || 'sin motivo')}</p>`
          : oficina() ? `<div class="ab-fila-acc"><button class="ab-anular" type="button" data-ab-accion="deshacer-${rb ? 'reembolso' : 'traslado'}" data-tr="${esc(a.traslado_id)}">Deshacer ${rb ? 'reembolso' : 'traslado'}</button></div>` : '')
        : a.anulado_en ? `<p class="ab-fila-sub">Anulado: ${esc(a.anulado_motivo || 'sin motivo')}</p>
        <div class="ab-fila-acc"><button class="ab-anular" type="button" data-ab-accion="eliminar" data-id="${a.id}"><i class="fas fa-trash" aria-hidden="true"></i>Eliminar pago</button></div>`
        : a.estado === 'por_verificar' || a.estado === 'rechazado' ? `${a.estado === 'rechazado' ? `<p class="ab-fila-sub">Rechazado: ${esc(a.rechazado_motivo || 'sin motivo')}${oficina() ? '' : '. Corrígelo con «Editar» y vuelve a contar en el pagado.'}</p>` : ''}
        <div class="ab-fila-acc">
          ${btnComprobante(a)}
          ${a.estado === 'por_verificar' && oficina() ? `<button class="ab-mini" type="button" data-ab-accion="verificar" data-id="${a.id}"><i class="fas fa-check"></i>Verificar</button>
          <button class="ab-mini" type="button" data-ab-accion="rechazar" data-id="${a.id}"><i class="fas fa-xmark"></i>Rechazar</button>` : ''}
          <button class="ab-mini" type="button" data-ab-accion="editar" data-id="${a.id}"><i class="fas fa-pen"></i>Editar</button>
          <button class="ab-anular" type="button" data-ab-accion="eliminar" data-id="${a.id}"><i class="fas fa-trash" aria-hidden="true"></i>Eliminar pago</button>
        </div>`
        : a.respaldo ? `<div class="ab-fila-acc"><button class="ab-mini" type="button" data-ab-accion="editar" data-id="${a.id}"><i class="fas fa-pen"></i>Editar</button>${btnComprobante(a)}</div>` : `<div class="ab-fila-acc">
          ${btnComprobante(a)}
          ${a.recibo_documento_id ? `<button class="ab-mini" type="button" data-ab-accion="recibo" data-id="${a.recibo_documento_id}"><i class="fas fa-file-pdf"></i>Recibo</button>` : ''}
          ${a.documentos_estado && a.documentos_estado !== 'listo' ? `<span class="ab-docs${a.documentos_estado === 'fallido' ? ' fallo' : ''}" title="${esc(a.documentos_error || '')}">${a.documentos_estado === 'fallido' ? 'Documentos con error' : 'Documentos pendientes'}</span>
            <button class="ab-mini" type="button" data-ab-accion="reintentar" data-id="${a.id}"><i class="fas fa-rotate"></i>${a.documentos_estado === 'fallido' ? 'Reintentar documentos' : 'Generar documentos'}</button>` : ''}
          <button class="ab-mini" type="button" data-ab-accion="editar" data-id="${a.id}"><i class="fas fa-pen"></i>Editar</button>
          <button class="ab-anular" type="button" data-ab-accion="eliminar" data-id="${a.id}"><i class="fas fa-trash" aria-hidden="true"></i>Eliminar pago</button>
        </div>`}
    ${pos ? '</div>' : ''}</li>`;
  }
  function pintar() {
    const p = panel(); if (!p || !est.datos) return;
    const d = est.datos, ab = d.abonos || [];
    const vivos = ab.filter(cuenta), anulados = ab.filter(a => !cuenta(a));
    anulados.sort((x, y) => (x.estado === 'por_verificar' && !x.anulado_en ? 0 : 1) - (y.estado === 'por_verificar' && !y.anulado_en ? 0 : 1));
    const mover = vivos.length > 1 && !est.formAbierto && !est.traslado && !est.guardando;
    let acum = 0;
    const filas = vivos.map((a, i) => filaHtml(a, i + 1, acum += Number(a.monto_usd || 0), mover)).join('');
    p.innerHTML = kpis(d) + avisoCuadre(d) + (est.traslado ? trasladoHtml(d) : est.formAbierto ? formHtml(d) : '') +
      (ab.length ? (vivos.length ? `<p class="ab-orden-tit"><b>Orden en el voucher</b>${mover ? '<span>Arrastra <i class="fas fa-grip-lines"></i> para cambiarlo</span>' : ''}</p>
        <ul class="ab-lista" data-ab-orden>${filas}</ul>${est.ordenPrevio ? `<div class="ab-acciones ab-orden-pie"><span>Orden sin guardar</span>
          <button class="dbtn save" type="button" data-ab-accion="guardar-orden"><i class="fas fa-floppy-disk"></i> Guardar cambios</button>
          <button class="dbtn gh" type="button" data-ab-accion="deshacer-orden">Deshacer</button></div>` : ''}` : '') + (anulados.length ? `<ul class="ab-lista">${anulados.map(a => filaHtml(a)).join('')}</ul>` : '')
        : '<p class="ab-vacia">Todavía no hay pagos registrados en esta reserva.</p>');
    if (est.formAbierto) actualizarTasa();
  }
  // Orden del voucher: se arrastra por el asa (puntero o dedo) o con flechas del teclado, y se guarda al soltar.
  const idsLista = ul => [...ul.querySelectorAll(':scope > .ab-mov')].map(x => x.dataset.id);
  const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function flip(els, cambio) {
    const antes = new Map(els.map(x => [x, x.getBoundingClientRect().top]));
    cambio();
    if (sinMovimiento()) return;
    els.forEach(x => { const dy = antes.get(x) - x.getBoundingClientRect().top; if (dy) x.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }); });
  }
  function arrastrar(e) {
    const asa = e.target.closest('[data-ab-asa]');
    if (!asa || asa.disabled || e.button > 0 || est.ordenando) return;
    const li = asa.closest('.ab-mov'), ul = li?.parentElement; if (!ul) return;
    e.preventDefault();
    asa.setPointerCapture?.(e.pointerId);
    const antes = idsLista(ul), agarre = e.clientY - li.getBoundingClientRect().top;
    li.classList.add('ab-arrastrando');
    const seguir = y => { li.style.transform = ''; li.style.transform = `translateY(${y - agarre - li.getBoundingClientRect().top}px)`; };
    // En window y no en el asa: mover el <li> en el DOM suelta la captura del puntero y el pointerup
    // no llegaba al asa (el orden nunca se guardaba, reporte del dueño 13-nov).
    const mover = ev => {
      const otros = [...ul.querySelectorAll(':scope > .ab-mov')].filter(x => x !== li);
      const sig = otros.find(x => { const r = x.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; }) || null;
      if (li.nextElementSibling !== sig && !(sig === null && !li.nextElementSibling)) flip(otros, () => ul.insertBefore(li, sig));
      seguir(ev.clientY);
    };
    const soltar = () => {
      removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar); removeEventListener('pointercancel', soltar);
      const dy = li.style.transform;
      li.style.transform = '';
      li.classList.remove('ab-arrastrando');
      if (dy && !sinMovimiento()) li.animate([{ transform: dy }, { transform: 'none' }], { duration: 140, easing: 'ease-out' });
      fijarOrden(antes, idsLista(ul));
    };
    addEventListener('pointermove', mover); addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
  }
  function moverConTeclado(e) {
    const asa = e.target.closest('[data-ab-asa]');
    if (!asa || !['ArrowUp', 'ArrowDown'].includes(e.key) || est.ordenando) return;
    const li = asa.closest('.ab-mov'), ul = li.parentElement, antes = idsLista(ul);
    const otro = e.key === 'ArrowUp' ? li.previousElementSibling : li.nextElementSibling;
    if (!otro?.classList.contains('ab-mov')) return;
    e.preventDefault();
    if (e.key === 'ArrowUp') ul.insertBefore(li, otro); else otro.after(li);
    fijarOrden(antes, idsLista(ul), li.dataset.id);
  }
  // Mover solo cambia la lista en pantalla; «Guardar orden» lo manda al servidor (pedido del dueño 13-nov).
  function fijarOrden(antes, nuevo, foco = null) {
    if (antes.join() === nuevo.join()) return;
    const d = est.datos, previo = d.abonos || [], porId = new Map(previo.map(a => [String(a.id), a]));
    est.ordenPrevio = est.ordenPrevio || previo;
    d.abonos = [...nuevo.map(id => porId.get(id)), ...previo.filter(a => !cuenta(a))];
    pintar();
    if (foco) panel()?.querySelector(`.ab-mov[data-id="${foco}"] [data-ab-asa]`)?.focus();
  }
  function deshacerOrden() {
    if (!est.ordenPrevio || !est.datos) return;
    est.datos.abonos = est.ordenPrevio; est.ordenPrevio = null; pintar();
  }
  async function guardarOrden(btn) {
    const d = est.datos;
    if (!est.ordenPrevio || !d || est.ordenando) return;
    const ids = (d.abonos || []).filter(cuenta).map(a => Number(a.id));
    est.ordenando = true; btn.disabled = true;
    const { data, error } = await sb.rpc('reserva_abonos_ordenar', { p_reserva_id: est.reservaId, p_ids: ids });
    est.ordenando = false;
    if (est.datos !== d) return;
    if (btn.isConnected) btn.disabled = false;
    if (error || !data?.ok) {
      c.error(error?.code === '42501' ? 'Tu usuario no puede ordenar los pagos de esta reserva.' : mensaje(error?.message || data?.error));
      if (data?.error === 'orden_desactualizado') { est.ordenPrevio = null; cargar(est.reservaId); }
      return;
    }
    est.ordenPrevio = null; pintar();
    c.ok('Orden guardado: así salen los pagos en el próximo voucher.');
  }
  const tasaActual = () => { const man = Number(document.getElementById('ab-tasa-manual')?.value || 0); return man > 0 ? man : tasaForm(est.tasaTipo); };
  // Monto que se registra, en la moneda del pago (en Bs sale del campo de bolívares, ya sincronizado).
  function montoForm() {
    const moneda = document.getElementById('ab-moneda')?.value || 'USD';
    actualizarTasa();
    const usdV = Number(document.getElementById('ab-monto')?.value || 0), bsV = Number(document.getElementById('ab-monto-bs')?.value || 0);
    if (moneda !== 'VES') return { moneda, monto: usdV };
    if (est.fuente !== 'VES' && usdV > 0 && !(tasaActual() > 0)) return { moneda, error: 'tasa_no_disponible' };
    return { moneda, monto: bsV };
  }
  // Neto que abona a la reserva = monto / (1 + %); el resto es el recargo del medio de pago.
  function actualizarRecargo() {
    const box = document.getElementById('ab-recargo-box'); if (!box) return;
    const pct = recargoPct(est.metodo, document.getElementById('ab-moneda')?.value || est.moneda);
    box.hidden = !pct; if (!pct) return;
    document.getElementById('ab-recargo-pct').textContent = `${num(pct, pct % 1 ? 1 : 0)} %`;
    const bruto = Number(document.getElementById('ab-monto')?.value || 0), con = document.getElementById('ab-recargo')?.checked;
    const d = est.datos, ed = est.editando;
    const saldo = Math.round((Number(d?.monto_total || 0) - Number(d?.monto_pagado || 0) + (ed && cuenta(ed) ? Number(ed.monto_usd || 0) : 0)) * 100) / 100;
    const neto = Math.round(bruto / (1 + pct / 100) * 100) / 100;
    const cobrar = saldo > 0 ? `Para saldar ${usd(saldo)} se cobran <b>${usd(Math.round(saldo * (1 + pct / 100) * 100) / 100)}</b>.` : '';
    document.getElementById('ab-recargo-det').innerHTML = !(bruto > 0) ? cobrar
      : con ? `Abona a la reserva <b>${usd(neto)}</b> · recargo ${usd(Math.round((bruto - neto) * 100) / 100)}. ${cobrar}`
      : `Abona a la reserva el monto completo (${usd(bruto)}): el recargo lo asume la agencia. ${cobrar}`;
  }
  function actualizarTasa() {
    actualizarRecargo();
    const box = document.getElementById('ab-tasa-box'); if (!box) return;
    const moneda = document.getElementById('ab-moneda')?.value || est.moneda;
    const man = Number(document.getElementById('ab-tasa-manual')?.value || 0);
    const tasa = tasaActual();
    box.hidden = moneda !== 'VES';
    if (moneda !== 'VES') return;
    const usdIn = document.getElementById('ab-monto'), bsIn = document.getElementById('ab-monto-bs');
    if (tasa > 0 && usdIn && bsIn) {
      const r2 = n => Math.round(n * 100) / 100;
      if (est.fuente === 'VES') { const b = Number(bsIn.value || 0); usdIn.value = b > 0 ? r2(b / tasa) : ''; }
      else { const u = Number(usdIn.value || 0); bsIn.value = u > 0 ? r2(u * tasa) : ''; }
    }
    const en = est.datos?.tasas?.[est.tasaTipo]?.actualizado_en, delDia = est.tasasFecha?.[est.tasaTipo];
    document.getElementById('ab-tasa-nombre').textContent = nombreTasa(est.tasaTipo);
    document.getElementById('ab-tasa').textContent = tasa ? num(tasa, 4) : 'sin cargar';
    document.getElementById('ab-tasa-fecha').textContent = man > 0 && !delDia ? ''
      : delDia ? (delDia.historica ? `(del ${diaCorto(delDia.fecha)}, fecha del pago)` : '(no hay tasa guardada del día del pago: es la vigente)')
      : en ? `(${c.fecha(en)})` : '';
  }
  // Si suben la captura, se aprovecha para prellenar (EF analizar-comprobante).
  // Solo completa lo que está vacío; nunca registra nada.
  async function leerComprobante(archivo) {
    const aviso = document.getElementById('ab-ia'); if (!aviso) return;
    const token = ++est.tokenIA;
    aviso.hidden = false; aviso.textContent = 'Leyendo el comprobante…';
    const d = await analizarCaptura(archivo);
    if (token !== est.tokenIA || !document.getElementById('ab-ia')) return;
    if (!d) { aviso.textContent = 'No se pudo leer: completa los datos a mano.'; return; }
    // Al editar, el comprobante manda (para eso lo suben); en un abono nuevo solo llena lo vacío.
    const pisa = !!est.editando, puestos = [];
    const monto = document.getElementById('ab-monto'), bs = document.getElementById('ab-monto-bs'), moneda = document.getElementById('ab-moneda'), ref = document.getElementById('ab-ref');
    const montoVacio = !monto?.value && !bs?.value;
    if (['USD', 'VES'].includes(d.moneda) && moneda && (pisa || montoVacio)) { if (moneda.value !== d.moneda) puestos.push('moneda'); moneda.value = d.moneda; est.moneda = d.moneda; }
    if (d.monto != null && monto && (pisa || montoVacio)) {
      // En Bs se guarda el monto exacto del comprobante; los dólares salen de la tasa.
      if (moneda?.value === 'VES' && bs) { bs.value = d.monto; est.fuente = 'VES'; } else { monto.value = d.monto; est.fuente = 'USD'; }
      puestos.push('monto');
    }
    if (d.referencia && ref && (pisa || !ref.value)) { ref.value = d.referencia; puestos.push('referencia'); }
    if (d.metodo && METODOS.includes(d.metodo)) {
      est.metodo = d.metodo; puestos.push('método');
      panel()?.querySelectorAll('[data-ab-accion="metodo"]').forEach(x => x.classList.toggle('on', x.dataset.metodo === est.metodo));
    }
    // La fecha del comprobante manda sobre la de hoy (el campo nace con hoy): de ella sale la tasa.
    const fecha = document.getElementById('ab-fecha'), hoy = diaIso(new Date());
    if (d.fecha && fecha && d.fecha <= hoy && d.fecha >= '2020-01-01' && fecha.value !== d.fecha && (pisa || !fecha.value || fecha.value === hoy)) {
      fecha.value = d.fecha; puestos.push(`fecha (${diaCorto(d.fecha)})`);
      await cambiarFecha(d.fecha);
    }
    actualizarTasa();
    aviso.textContent = puestos.length ? `Leído del comprobante: ${puestos.join(', ')}${d.banco ? ` (${d.banco})` : ''}. Revísalo antes de registrar.` : 'No se encontraron datos en la captura.';
  }
  async function cambiarFecha(f) {
    const token = ++est.tokenFecha;
    const t = await tasasDelDia(f);
    if (token !== est.tokenFecha || !est.formAbierto) return;
    est.tasasFecha = t;
    const man = document.getElementById('ab-tasa-manual');
    if (man) man.value = tasaForm(est.tasaTipo) || man.value;
    actualizarTasa();
  }
  // null = no se pudo leer. También la usa el pago del formulario de servicio.
  async function analizarCaptura(archivo) {
    const imagen = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = () => r(null); fr.readAsDataURL(archivo); });
    if (!imagen) return null;
    const { data, error } = await sb.functions.invoke('analizar-comprobante', { body: { reserva_id: est.reservaId, mime: archivo.type || 'image/jpeg', imagen } });
    if (error || !data?.ok) return null;
    c.usoHerramienta?.(null, 'leer_comprobante', est.reservaId);
    return data.datos || {};
  }
  // `id`: editar ese abono (form precargado); sin id, abono nuevo.
  function abrirForm(id) {
    const ed = id ? (est.datos?.abonos || []).find(x => Number(x.id) === id) || null : null;
    est.editando = ed; est.traslado = null;
    if (ed) { est.metodo = METODOS.includes(ed.metodo) ? ed.metodo : ''; est.moneda = ed.moneda; }
    else { est.metodo = est.metodo || 'Zelle'; est.moneda = est.metodo === 'Pago móvil' ? 'VES' : 'USD'; }
    est.archivo = null; est.tocado = false; est.formAbierto = true; est.tasasFecha = null; est.tokenFecha++;
    est.tasaTipo = ed?.tasa_tipo || 'USD';
    // Abono en Bs ya cargado: manda el monto en bolívares guardado (no se recalcula si no lo tocan).
    est.fuente = ed?.moneda === 'VES' ? 'VES' : 'USD';
    est.solicitud = crypto.randomUUID();
    pintar();
    document.getElementById('ab-monto')?.focus();
  }
  async function cargar(reservaId) {
    const token = ++est.token;
    est.ordenPrevio = null;
    const p = panel(); if (!p) return;
    p.innerHTML = '<div class="tbl-state skel show"><div class="skel-bar"></div><div class="skel-bar"></div></div>';
    const { data, error } = await sb.rpc('reserva_abonos_lista', { p_reserva_id: reservaId });
    if (token !== est.token || reservaId !== est.reservaId) return;
    if (error || !data?.ok) {
      p.innerHTML = `<p class="ab-vacia">${esc(error?.code === '42501' ? 'Tu usuario no tiene acceso a los pagos de esta reserva.' : rpcErr(error, data))}</p>`;
      return;
    }
    est.datos = data; pintar();
  }
  const rpcErr = (error, data) => mensaje(error?.message || data?.error) || 'No se pudo cargar';
  async function subirCaptura(archivo) {
    const ext = (archivo.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
    const path = `${miUid()}/abonos/${crypto.randomUUID()}.${ext}`;
    const up = await sb.storage.from('vouchers-pdf').upload(path, archivo, { contentType: archivo.type || 'image/jpeg', upsert: false });
    if (up.error) throw new Error('No se pudo subir la captura. Reintenta o registra el pago con referencia.');
    return path;
  }
  async function guardar(btn) {
    if (est.guardando) return;
    if (est.editando) return guardarEdicion(btn);
    const err = document.getElementById('ab-err');
    const poner = m => { if (err) err.textContent = m || ''; };
    poner('');
    const v = id => (document.getElementById(id)?.value || '').trim();
    // La misma solicitud en cada reintento: si el primer intento sí entró, el servidor lo reconoce.
    est.solicitud = est.solicitud || crypto.randomUUID();
    const m = montoForm();
    if (m.error) return poner(mensaje(m.error));
    est.guardando = true;
    btn.disabled = true;
    try {
      await registrar({
        monto: m.monto, moneda: m.moneda, metodo: est.metodo, referencia: v('ab-ref'), nota: v('ab-nota'),
        archivo: est.archivo || document.getElementById('ab-file')?.files?.[0] || null, servicio: Number(v('ab-servicio') || 0) || null,
        tasaTipo: est.tasaTipo, solicitud: est.solicitud, fecha: v('ab-fecha'), tasasFecha: est.tasasFecha,
        conRecargo: !!document.getElementById('ab-recargo')?.checked,
      }, poner);
    } catch (e) {
      poner(mensaje(e));
      c.error(mensaje(e));
    } finally {
      est.guardando = false;
      if (btn?.isConnected) btn.disabled = false;
    }
  }
  // Alta de un abono con su cadena de documentos. La usan el formulario de Abonos y el pago del
  // formulario de servicio (pagarServicio). true = quedó registrado; los errores de validación van a `poner`.
  async function registrar(p, poner) {
    if (!(p.monto > 0)) { poner(ERRORES.monto_invalido); return false; }
    if (!p.metodo) { poner(ERRORES.metodo_invalido); return false; }
    // Pago móvil en dólares (formulario del servicio): se registra en Bs a la tasa elegida del día del pago.
    const pmUsd = p.metodo === 'Pago móvil' && p.moneda === 'USD';
    const ves = p.moneda === 'VES' || pmUsd, hoy = diaIso(new Date());
    if (p.fecha && (p.fecha > hoy || p.fecha < '2020-01-01')) { poner(ERRORES.fecha_invalida); return false; }
    const fecha = p.fecha && p.fecha < hoy ? p.fecha : null;
    const tasasF = fecha && ves ? p.tasasFecha || await tasasDelDia(fecha) : null;
    if (pmUsd) {
      const t = Number(tasasF?.[p.tasaTipo]?.tasa || 0) || tasaDe(est.datos, p.tasaTipo);
      if (!t) { poner(ERRORES.tasa_no_disponible); return false; }
      p = { ...p, moneda: 'VES', monto: Math.round(p.monto * t * 100) / 100 };
    }
    if (p.metodo === 'Pago móvil' && p.moneda !== 'VES') { poner(ERRORES.pago_movil_en_bs); return false; }
    const comprobante = p.archivo ? await subirCaptura(p.archivo) : null;
    const llamar = forzar => sb.rpc('registrar_abono_reserva_v2', {
      p_reserva_id: est.reservaId, p_monto_original: p.monto, p_moneda: p.moneda, p_metodo: p.metodo,
      p_solicitud_id: p.solicitud, p_referencia: p.referencia || null, p_nota: p.nota || null,
      p_comprobante_path: comprobante, p_comprobante_datos: null, p_servicio_id: p.servicio, p_forzar: forzar,
      p_tasa_tipo: ves ? p.tasaTipo : null, p_tasa_esperada: ves ? (Number(tasasF?.[p.tasaTipo]?.tasa || 0) || tasaDe(est.datos, p.tasaTipo)) || null : null,
      p_fecha: fecha, p_con_recargo: !!p.conRecargo && recargoPct(p.metodo, p.moneda) > 0,
    });
    let { data, error } = await llamar(false);
    // A3: el mismo pago cargado dos veces (R-000133). Solo sigue si confirman que es otro pago.
    if (!error && data?.error === 'posible_duplicado') {
      const x = data.duplicado || {};
      const otro = await c.confirmar({ titulo: '¿Es el mismo pago?', textoOk: 'Es otro pago: registrar', textoCancelar: 'No registrar',
        detalle: `Ya hay un pago de ${usd(x.monto_usd)} con la referencia ${x.referencia || '—'} del ${c.fecha(x.fecha)}${x.codigo ? ` en ${x.codigo}` : ''}.\nSi es el mismo pago, no lo cargues de nuevo.` });
      if (!otro) { poner('No se registró: ese pago ya estaba cargado.'); return false; }
      ({ data, error } = await llamar(true));
    }
    // M10: la tasa se actualizó con el form abierto. Se muestra la nueva y se pide confirmar de nuevo.
    if (!error && data?.error === 'tasa_cambio') {
      const destino = tasasF && tasasF === est.tasasFecha ? tasasF : (est.datos.tasas ||= {});
      (destino[data.tasa_tipo] ||= {}).tasa = data.tasa;
      actualizarTasa();
      poner(`La tasa ${nombreTasa(data.tasa_tipo)} cambió a ${num(data.tasa, 4)}. Revisa el equivalente y registra de nuevo.`);
      return false;
    }
    if (error) throw new Error(error.code === '42501' ? 'Tu usuario no puede registrar pagos en esta reserva.' : error.message);
    if (!data?.ok) throw new Error(data?.error || 'Sin respuesta del servidor');
    est.archivo = null; est.solicitud = null;
    est.formAbierto = false;
    // Legado: un servidor viejo devolvía 'por_verificar' para el asesor. Hoy nace verificado y sigue a documentos.
    if (data.estado === 'por_verificar') {
      c.ok(`Pago enviado a verificación · ${usd(data.monto_usd)}. Suma al pagado cuando administración lo confirme.`);
      est.datos = null;
      await cargar(est.reservaId);
      c.pagosCambiaron?.();
      return true;
    }
    // El pago ya quedó: ahora los documentos (voucher revisado + recibo).
    const docs = await cadenaAbono({
      id: data.abono_id, monto_usd: data.monto_usd, monto_original: data.monto_original,
      moneda: data.moneda, tasa_usd_ves: data.tasa_usd_ves, tasa_tipo: data.tasa_tipo, metodo: data.metodo,
      referencia: data.referencia, servicio_id: data.servicio_id ?? null, fecha: data.fecha || new Date().toISOString(),
    }, data.monto_pagado, data.saldo_pendiente);
    // El pago quedó guardado: nunca un toast de error, o lo vuelven a cargar (R-000133, abonos 66-68).
    if (docs.fallo) c.ok(`Pago registrado · ${textoSaldo(data.saldo_pendiente)}. Los documentos quedaron pendientes (${docs.fallo}): no lo cargues de nuevo, usa «Reintentar documentos».`);
    else c.ok(`Pago registrado · ${docs.voucherInfo ? `Voucher ${docs.voucherInfo.numero}${docs.voucherInfo.revision ? ` rev. ${docs.voucherInfo.revision}` : ''}` : 'sin voucher'}${docs.reciboId ? ' · Recibo' : ''} · ${textoSaldo(data.saldo_pendiente)}`);
    est.datos = null;
    await cargar(est.reservaId);
    c.pagosCambiaron?.();
    await ofrecerDocumento(docs, data.saldo_pendiente);
    return true;
  }
  // Lo ya cobrado de un servicio: sus abonos vivos y, si es el hospedaje (o el único servicio), también
  // los abonos de toda la reserva y lo cobrado sin detalle (regla del dueño: los abonos son del hospedaje).
  function pagadoDe(sid) {
    const d = est.datos; if (!d) return null;
    const servs = d.servicios || [], propio = (servs.length === 1 && Number(servs[0].id) === sid) || hospUnico(d) === sid;
    const suma = (d.abonos || []).filter(a => ocupa(a) && (Number(a.servicio_id) === sid || (propio && a.servicio_id == null))).reduce((s, a) => s + Number(a.monto_usd || 0), 0);
    return Math.round((suma + (propio ? Math.max(0, Number(d.monto_pagado || 0) - Number(d.pagado_con_detalle || 0)) : 0)) * 100) / 100;
  }
  // Pago cargado desde el formulario del servicio (recién guardado: se relee la reserva para que esté su
  // precio). `p.completo`: el monto es lo que le falta al servicio, sin pasar el saldo de la reserva.
  async function pagarServicio(reservaId, p, poner) {
    if (est.guardando) { poner('Ya hay un pago registrándose: espera a que termine.'); return false; }
    est.guardando = true;
    try {
      if (reservaId !== est.reservaId) throw new Error('reserva_no_disponible');
      est.datos = null; await cargar(reservaId);
      if (!est.datos) throw new Error('No se pudieron leer los pagos de la reserva.');
      if (p.completo) {
        const s = (est.datos.servicios || []).find(x => Number(x.id) === p.servicio);
        if (!s) throw new Error('servicio_invalido');
        const falta = Math.min(Math.round((Number(s.precio_usd || 0) - pagadoDe(p.servicio)) * 100) / 100, Number(est.datos.saldo_pendiente || 0) - Number(est.datos.monto_por_verificar || 0));
        if (!(falta > 0)) { poner('Ese servicio ya está pagado completo.'); return false; }
        const tasasFecha = p.moneda === 'VES' ? await tasasDelDia(p.fecha) : null;
        const tasa = Number(tasasFecha?.[p.tasaTipo]?.tasa || 0) || tasaDe(est.datos, p.tasaTipo);
        if (p.moneda === 'VES' && !tasa) throw new Error('tasa_no_disponible');
        // En Bs se redondea hacia abajo: así el pago calculado no excede el importe del servicio.
        p = { ...p, tasasFecha, monto: p.moneda === 'VES' ? Math.floor(falta * tasa * 100) / 100 : falta };
      }
      return await registrar({ ...p, solicitud: p.solicitud || crypto.randomUUID() }, poner);
    } catch (e) { poner(mensaje(e)); return false; }
    finally { est.guardando = false; }
  }
  async function guardarEdicion(btn) {
    const ed = est.editando, err = document.getElementById('ab-err');
    const poner = m => { if (err) err.textContent = m || ''; };
    poner('');
    const val = id => (document.getElementById(id)?.value || '').trim();
    const m = montoForm(), { monto, moneda } = m, tasa = moneda === 'VES' ? tasaActual() : 0;
    if (m.error) return poner(mensaje(m.error));
    if (!(monto > 0)) return poner(ERRORES.monto_invalido);
    if (!est.metodo) return poner(ERRORES.metodo_invalido);
    if (est.metodo === 'Pago móvil' && moneda !== 'VES') return poner(ERRORES.pago_movil_en_bs);
    if (moneda === 'VES' && !(tasa > 0)) return poner(ERRORES.tasa_invalida);
    // La captura se sube antes de tocar el abono: si falla, no queda nada a medias.
    const archivo = !ed.comprobante_path && (est.archivo || document.getElementById('ab-file')?.files?.[0]) || null;
    // La base exige referencia o captura en todo cobro real: el «Saldo anterior» sin datos que pasa a TDC/Zelle/etc. necesita una.
    if (!val('ab-ref') && !ed.comprobante_path && !archivo && !['Saldo anterior', 'Sin especificar'].includes(est.metodo)) return poner(ERRORES.referencia_requerida);
    est.guardando = true; btn.disabled = true;
    try {
      // La captura se adjunta antes de editar: así el abono ya la tiene cuando cambia de método.
      const comprobante = archivo ? await subirCaptura(archivo) : null;
      if (comprobante) {
        const r = await sb.rpc('abono_adjuntar_comprobante', { p_abono_id: ed.id, p_comprobante_path: comprobante });
        if (r.error || !r.data?.ok) throw new Error(`El comprobante no quedó guardado (${mensaje(r.error?.message || r.data?.error)}).`);
      }
      const { data, error } = await sb.rpc('editar_abono_reserva', {
        p_abono_id: ed.id, p_monto_original: monto, p_moneda: moneda, p_metodo: est.metodo,
        p_referencia: val('ab-ref') || null, p_nota: val('ab-nota') || null,
        p_servicio_id: document.getElementById('ab-servicio') ? Number(val('ab-servicio') || 0) : null,
        p_tasa_tipo: moneda === 'VES' ? est.tasaTipo : null, p_tasa: moneda === 'VES' && Number(val('ab-tasa-manual') || 0) > 0 ? Number(val('ab-tasa-manual')) : null,
        p_fecha: val('ab-fecha') || null, p_con_recargo: !!document.getElementById('ab-recargo')?.checked && recargoPct(est.metodo, moneda) > 0,
      });
      if (error) throw new Error(error.code === '42501' ? 'Tu usuario no puede editar este pago.' : error.message);
      if (!data?.ok) throw new Error(data?.error || 'Sin respuesta del servidor');
      est.formAbierto = false; est.editando = null; est.archivo = null;
      const adjunto = comprobante ? ' · comprobante guardado' : '';
      if (data.sin_cambios) {
        c.ok(adjunto ? 'Pago sin cambios' + adjunto : 'El pago no tenía cambios.');
        if (adjunto) { est.datos = null; await cargar(est.reservaId); } else pintar();
        return;
      }
      let docs = { fallo: null };
      // Rechazado (o legado por verificar): no cuenta, sin documentos.
      if (data.estado && data.estado !== 'verificado') { c.ok(`Pago editado${adjunto} · ${data.estado === 'por_verificar' ? 'queda por verificar' : 'sigue rechazado'}`); est.datos = null; await cargar(est.reservaId); c.pagosCambiaron?.(); return; }
      if (data.documentos_estado !== 'listo') docs = await cadenaAbono({
        id: data.abono_id, monto_usd: data.monto_usd, monto_original: data.monto_original,
        moneda: data.moneda, tasa_usd_ves: data.tasa_usd_ves, tasa_tipo: data.tasa_tipo, metodo: data.metodo,
        referencia: data.referencia, servicio_id: data.servicio_id ?? null, fecha: data.fecha,
      }, data.monto_pagado, data.saldo_pendiente);
      if (docs.fallo) c.ok(`Pago editado · ${textoSaldo(data.saldo_pendiente)}${adjunto}. Los documentos quedaron pendientes (${docs.fallo}): usa «Reintentar documentos».`);
      else c.ok(`Pago editado · ${textoSaldo(data.saldo_pendiente)}${docs.reciboId ? ' · Recibo nuevo' : ''}${adjunto}`);
      est.datos = null;
      await cargar(est.reservaId);
      c.pagosCambiaron?.();
    } catch (e) {
      poner(mensaje(e));
      c.error(mensaje(e));
    } finally {
      est.guardando = false;
      if (btn?.isConnected) btn.disabled = false;
    }
  }
  // Pedido del dueño: no quedan anulados. Borra el abono y su recibo; queda el evento en el historial.
  async function eliminar(id) {
    const a = (est.datos?.abonos || []).find(x => Number(x.id) === id); if (!a) return;
    const motivo = await c.pedir({
      titulo: 'Eliminar pago', detalle: `${usd(a.monto_usd)} · ${a.metodo}. ${a.anulado_en ? 'Ya estaba anulado: se borra de la lista.' : 'Se borra el pago y su recibo, y el acumulado de la reserva baja.'}`,
      label: 'Motivo', tipo: 'textarea', requerido: true, textoOk: 'Eliminar', destructivo: true,
    });
    if (!motivo) return;
    const { data, error } = await sb.rpc('eliminar_abono_reserva', { p_abono_id: id, p_motivo: motivo });
    if (error) return c.error(error.code === '42501' ? 'Tu usuario no puede eliminar este pago.' : error.message);
    if (!data?.ok) return c.error(mensaje(data?.error));
    if (Number(est.editando?.id) === id) { est.formAbierto = false; est.editando = null; }
    est.datos = null;
    await cargar(est.reservaId);
    c.pagosCambiaron?.();
    // El voucher se reimprime sin ese abono (un anulado ya no estaba en el voucher).
    let aviso = '';
    if (cuenta(a) && est.datos?.voucher?.id && puedeGenerar()) {
      try {
        const actual = (await rpcDoc('documento_historial', { p_tipo: 'voucher', p_id: String(est.datos.voucher.id) }))?.actual || null;
        // El abono ya no existe: sin abono_id, documento_preparar no lo busca.
        const v = await revisarVoucher({ ...a, id: null }, data.monto_pagado, actual, true);
        if (v) aviso = ` · voucher ${v.numero} rev. ${v.revision}`;
      } catch (e) { aviso = `. El voucher no se actualizó (${mensaje(e)}): revísalo desde Voucher`; }
    }
    c.ok(`Pago eliminado · ${textoSaldo(data.saldo_pendiente)}${aviso}`);
    if (aviso.startsWith(' ·')) { est.datos = null; await cargar(est.reservaId); }
  }
  // ------------------------------------------------ documentos del abono (fase 3)
  // El abono (el pago) ya está guardado y es la fuente de verdad: acá solo se arman los
  // documentos. Si algo falla, se registra el error en el abono y queda «Reintentar documentos».
  const diaMesAnio = d => { const f = new Date(d || Date.now()); return `${String(f.getDate()).padStart(2, '0')}/${String(f.getMonth() + 1).padStart(2, '0')}/${f.getFullYear()}`; };
  async function rpcDoc(fn, args) {
    const { data, error } = await sb.rpc(fn, args);
    if (error) throw new Error(error.code === '42501' ? 'Tu usuario no puede actualizar el voucher de esta reserva.' : error.message);
    if (data?.ok === false) throw new Error(mensaje(data.error) || 'No se pudo completar la operación');
    return data;
  }
  const puedeGenerar = () => !!(c.librerias && c.membrete && c.pdfVoucher);

  // Revisión automática del voucher con el ajuste sincronizar_abono: sube la revisión y NO
  // vuelve a sumar el pago a la reserva (eso ya lo hizo el abono).
  // `anulacion`: el abono se acaba de anular; el voucher baja y el abono sale del detalle.
  async function revisarVoucher(abono, pagado, actual, anulacion = false) {
    if (!actual || actual.anulado_en || !puedeGenerar()) return null;
    await c.librerias();
    const v = est.datos.voucher;
    const totalDoc = Number(actual.total_general || 0);
    const S = servicioDelVoucher(totalDoc);
    // D1: el abono de otro servicio (p. ej. el boleto de contado) no toca el voucher del hotel.
    if (S && abono.servicio_id && Number(abono.servicio_id) !== S) return null;
    const pagadoDoc = Math.min(totalDoc, S ? pagadoServicio(S, abono, anulacion) : Number(pagado));
    const datos = { ...actual, monto_pagado: pagadoDoc };
    const pre = await rpcDoc('documento_preparar', {
      p_tipo: 'voucher', p_id: String(v.id), p_version: actual.revision || 1,
      p_datos: datos, p_finanzas: { tipo: 'sincronizar_abono', abono_id: abono.id },
    });
    if (!pre?.candidato || Number(pre.candidato.monto_pagado) === Number(actual.monto_pagado)) return null;
    const operacion = crypto.randomUUID();
    const pdf = await c.pdfVoucher({ ...pre.candidato, abonos_detalle: abonosDetalle(anulacion ? null : abono, pagadoDoc, S) });
    const nombre = c.nombreArchivo ? c.nombreArchivo('voucher', pre.candidato) : `Voucher-${pre.candidato.numero_factura || v.id}-r${pre.candidato.revision}.pdf`;
    const path = `${miUid()}/documentos/voucher/${v.id}/r${pre.candidato.revision}-${operacion}.pdf`;
    const up = await sb.storage.from('vouchers-pdf').upload(path, pdf, { contentType: 'application/pdf' });
    if (up.error && String(up.error.statusCode) !== '409') throw new Error('No se pudo subir el PDF del voucher.');
    const adjunto = c.prepararAdjunto && pre.candidato.reserva_id
      ? await c.prepararAdjunto(pre.candidato.reserva_id, pre.impacto?.servicio_id ?? null, pdf, nombre)
      : null;
    let r;
    try {
      r = await rpcDoc('documento_guardar', {
        p_tipo: 'voucher', p_id: String(v.id), p_version: actual.revision || 1, p_datos: datos,
        p_motivo: `${anulacion ? 'Anulación del pago' : 'Pago'} ${usd(abono.monto_usd)} del ${diaMesAnio(abono.fecha)}`, p_operacion: operacion,
        p_huella: pre.huella, p_pdf_path: path,
        p_finanzas: { tipo: 'sincronizar_abono', abono_id: abono.id }, p_adjunto: adjunto,
      });
    } catch (e) {
      // Sin revisión guardada, el PDF subido no lo referencia nadie: se borra para no dejar huérfanos.
      sb.storage.from('vouchers-pdf').remove([path]).catch(() => {});
      throw e;
    }
    return { revision: r.documento?.revision ?? pre.candidato.revision, documentoId: r.documento?.revision_documento_reserva ?? null, numero: r.documento?.numero_factura || v.numero_factura, voucherId: v.id, pdf, nombre };
  }

  // Servicio que cubre el voucher: el de su documento; sin él, si el voucher no cubre toda la
  // reserva, el hospedaje. null = voucher de toda la reserva.
  function servicioDelVoucher(totalDoc) {
    const d = est.datos || {};
    if (d.voucher?.servicio_id) return Number(d.voucher.servicio_id);
    return totalDoc < Number(d.monto_total || 0) - 0.005 ? hospUnico(d) : null;
  }
  // Abono sin servicio = de toda la reserva: cuenta para cualquier voucher.
  const delServicio = (a, S) => !S || a.servicio_id == null || Number(a.servicio_id) === S;
  // Lo pagado del servicio: sus abonos vivos (+ el nuevo) y, en el hospedaje, lo cobrado sin detalle.
  function pagadoServicio(S, abono, anulacion) {
    const d = est.datos || {};
    const otros = (d.abonos || []).filter(a => cuenta(a) && Number(a.id) !== Number(abono.id) && delServicio(a, S));
    const sinDetalle = S === hospUnico(d) ? Math.max(0, Number(d.monto_pagado || 0) - Number(d.pagado_con_detalle || 0)) : 0;
    const suma = otros.reduce((s, a) => s + Number(a.monto_usd || 0), 0) + (anulacion ? 0 : Number(abono.monto_usd || 0)) + sinDetalle;
    return Math.round(suma * 100) / 100;
  }

  // Líneas de abonos del voucher reimpreso: los vigentes del servicio `S` + el nuevo (resaltado). Lo
  // cobrado sin fila de abono (p. ej. el pago que traía un voucher importado) va como «Pagos anteriores».
  function abonosDetalle(abono, pagado, S = null) {
    const fila = (a, nuevo) => ({ fecha: diaMesAnio(a.fecha), metodo: /^(saldo anterior|sin especificar)$/i.test(a.metodo || '') ? 'Pago' : a.metodo, referencia: a.referencia, monto: Number(a.monto_usd || 0), nuevo });
    // En el orden elegido en la lista; el abono editado conserva su puesto y el nuevo va al final.
    const vivos = (est.datos?.abonos || []).filter(a => !a.anulado_en && (Number(a.id) === Number(abono?.id) || (cuenta(a) && delServicio(a, S))));
    const filas = vivos.map(a => Number(a.id) === Number(abono?.id) ? fila(abono, true) : fila(a, false));
    if (abono && !vivos.some(a => Number(a.id) === Number(abono.id))) filas.push(fila(abono, true));
    const sinDetalle = Math.round((Number(pagado || 0) - filas.reduce((s, f) => s + f.monto, 0)) * 100) / 100;
    return sinDetalle > 0 ? [{ fecha: '—', metodo: 'Pago anterior', referencia: '', monto: sinDetalle }, ...filas] : filas;
  }

  // Reserva sin voucher propio: se reimprime desde la reserva con el N° del voucher importado
  // (sin N°, rotulado con el código de la reserva). No crea fila en vouchers ni gasta numeración.
  async function voucherDeReserva(abono, pagado, saldo) {
    const d = est.datos || {};
    if (!c.voucherReserva || !c.adjuntarVoucher || !puedeGenerar()) return null;
    const base = await c.voucherReserva({ reservaId: est.reservaId, pagado, saldo, metodo: abono.metodo, referencia: abono.referencia });
    if (!base) return null;
    const numero = d.voucher_importado?.numero_voucher ? String(d.voucher_importado.numero_voucher).padStart(6, '0') : '';
    const v = { ...base, numero_factura: numero, rotulo: `Voucher ${numero || d.codigo || ''} · pago del ${diaMesAnio(abono.fecha)}`, abonos_detalle: abonosDetalle(abono, pagado) };
    await c.librerias();
    const pdf = await c.pdfVoucher(v);
    const nombre = c.nombreArchivo ? c.nombreArchivo('voucher', { ...v, numero_factura: numero || d.codigo, fecha_entrada: null }) : `Voucher ${numero || d.codigo}.pdf`;
    await c.adjuntarVoucher(est.reservaId, pdf, nombre);
    return { numero: numero || d.codigo, revision: null, documentoId: null, pdf, nombre, cliente: v.cliente_nombre || '' };
  }

  // Tras el abono: el voucher al día (o, sin voucher, el recibo) listo para mandarlo al cliente.
  async function ofrecerDocumento(docs, saldo) {
    const v = docs.voucherInfo, doc = v?.pdf ? v : docs.recibo;
    if (!doc?.pdf || !c.confirmar) return;
    const file = new File([doc.pdf], doc.nombre, { type: 'application/pdf' });
    const compartir = !!navigator.canShare?.({ files: [file] });
    const titulo = v?.pdf ? `Voucher ${v.numero}${v.revision ? ` · revisión ${v.revision}` : ''} actualizado` : 'Recibo del pago listo';
    // El chat con ventana abierta va en la misma hoja: dos hojas seguidas se pisan. La bandeja muestra la vista previa y nada sale hasta tocar Enviar.
    const chat = await Promise.resolve(c.chatDeReserva?.(est.reservaId)).catch(() => null);
    const otra = compartir ? 'Compartir con el cliente' : 'Descargar PDF';
    const ok = await c.confirmar({ titulo, textoOk: chat ? 'Continuar' : otra, textoCancelar: 'Cerrar',
      detalle: `${v?.pdf ? 'El voucher quedó actualizado' : 'El recibo incluye el total pagado'}. La reserva tiene ${textoSaldo(saldo)}.\nYa quedó adjunto en la reserva.`,
      campos: chat ? [{ id: 'via', label: '¿Cómo se lo mandas?', tipo: 'radio', requerido: true, valor: 'chat', opciones: [{ v: 'chat', t: 'Al chat del cliente' }, { v: 'otra', t: otra }] }] : null });
    if (!ok) return;
    if (ok.via === 'chat') { await c.pdfAlChat(chat, doc.pdf, doc.nombre); return; }
    let accion = 'descarga';
    if (compartir) {
      try { await navigator.share({ files: [file], title: doc.nombre }); accion = 'compartir'; }
      catch (e) { if (e.name === 'AbortError') return; c.descargar(doc.pdf, doc.nombre); }
    } else c.descargar(doc.pdf, doc.nombre);
    if (v?.pdf && v.revision && v.voucherId) {
      try { await rpcDoc('documento_registrar_entrega', { p_tipo: 'voucher', p_id: String(v.voucherId), p_version: v.revision, p_accion: accion, p_operacion: crypto.randomUUID() }); }
      catch { /* la entrega ya ocurrió: solo falta el registro en el historial */ }
    }
  }

  // Recibo de abono: 1 página con el membrete del voucher.
  async function reciboPdf(d) {
    await c.librerias();
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const logo = c.logo ? await c.logo().catch(() => null) : null;
    c.membrete(doc, { F: 'helvetica', st: s => ({ bold: 'bold', semibold: 'bold', medium: 'normal', normal: 'normal' }[s] || 'normal'), logo });
    const X0 = 40, X1 = 572;
    let y = 152;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.setTextColor(20, 32, 60);
    doc.text('RECIBO DE PAGO', X0, y);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(110, 110, 110);
    if (d.codigo) doc.text(`Reserva ${d.codigo}`, X1, y - 12, { align: 'right' });
    if (d.numero) doc.text(`Voucher ${d.numero} · revisión ${d.revision || 1}`, X1, y, { align: 'right' });
    doc.setDrawColor(220, 224, 232); doc.setLineWidth(0.8); doc.line(X0, y + 12, X1, y + 12);
    y += 40;
    const monto = d.moneda === 'VES'
      ? `Bs ${num(d.monto_original)}${d.tasa ? ` · tasa ${d.tasa_tipo ? nombreTasa(d.tasa_tipo) + ' ' : ''}${num(d.tasa, 4)}` : ''}`
      : usd(d.monto_original);
    const filas = [['Fecha del pago', d.fechaTexto], ['Cliente', d.cliente], ['Monto recibido', monto],
      ...(d.moneda === 'USD' && Number(d.monto_original) - Number(d.monto_usd) > 0.015
        ? [['Recargo del medio de pago', usd(Number(d.monto_original) - Number(d.monto_usd))], ['Abonado a la reserva', usd(d.monto_usd)]]
        : [['Equivalente en dólares', usd(d.monto_usd)]]), ['Método de pago', d.metodo], ['Referencia', d.referencia]];
    doc.setFontSize(10);
    filas.filter(([, v]) => v).forEach(([k, v]) => {
      doc.setFont('helvetica', 'normal'); doc.setTextColor(122, 126, 134); doc.text(String(k).toUpperCase(), X0, y);
      doc.setFont('helvetica', 'bold'); doc.setTextColor(28, 32, 40); doc.text(String(v), X1, y, { align: 'right' });
      y += 22;
    });
    y += 8;
    doc.setFillColor(245, 247, 251); doc.roundedRect(X0, y, X1 - X0, 64, 8, 8, 'F');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(112, 116, 124);
    doc.text('TOTAL PAGADO DE LA RESERVA', X0 + 16, y + 25);
    doc.text(Number(d.saldo) < 0 ? 'SALDO A FAVOR' : 'SALDO PENDIENTE', X0 + 16, y + 47);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.setTextColor(20, 32, 60);
    doc.text(usd(d.total_pagado), X1 - 16, y + 27, { align: 'right' });
    doc.setFontSize(12); doc.setTextColor(172, 58, 40);
    doc.text(usd(Math.abs(Number(d.saldo))), X1 - 16, y + 49, { align: 'right' });
    y += 96;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(134, 138, 144);
    doc.text('Este recibo corresponde a un pago de la reserva.', X0, y, { maxWidth: X1 - X0 });
    doc.text('Destino y Eventos Lotus 360 · 0241-5144470 / 0424-4634041 · Destinoyeventoslotus360@gmail.com', X0, 806);
    return doc.output('blob');
  }

  async function adjuntarRecibo(blob, nombre) {
    const firma = await sb.functions.invoke('reservas-documentos', { body: { accion: 'subir', reserva_id: est.reservaId, servicio_id: null, tipo: 'recibo_abono', nombre, mime: 'application/pdf', tamano: blob.size } });
    if (firma.error || !firma.data?.ok) throw new Error(`No se pudo preparar el recibo en la reserva${c.errorFn ? ` (${await c.errorFn(firma.error, firma.data)})` : ''}.`);
    const up = await sb.storage.from('reservas-documentos').uploadToSignedUrl(firma.data.path, firma.data.token, blob, { contentType: 'application/pdf' });
    if (up.error) throw new Error('No se pudo subir el recibo a la reserva.');
    const r = await rpcDoc('registrar_documento', { p_reserva_id: est.reservaId, p_servicio_id: null, p_tipo: 'recibo_abono', p_storage_path: firma.data.path, p_nombre: nombre });
    return r.documento_id;
  }

  // `reciboPrevio`: al reintentar, el recibo que ya quedó adjunto no se vuelve a generar (no duplica).
  // `alAbono` ({ pagado, saldo }): los totales del recibo cuando no son los de hoy (reintento de un abono viejo).
  async function cadenaAbono(abono, pagado, saldo, reciboPrevio = null, alAbono = null) {
    const d = est.datos || {};
    let actual = null;
    if (d.voucher?.id) { try { actual = (await rpcDoc('documento_historial', { p_tipo: 'voucher', p_id: String(d.voucher.id) }))?.actual || null; } catch { actual = null; } }
    let voucherInfo = null, reciboId = reciboPrevio, recibo = null, fallo = null;
    if (!puedeGenerar()) fallo = ERRORES.sin_librerias;
    else if (d.voucher?.id && !actual) fallo = ERRORES.voucher_no_leido;
    try {
      if (!fallo) voucherInfo = d.voucher?.id ? await revisarVoucher(abono, pagado, actual) : await voucherDeReserva(abono, pagado, saldo);
    } catch (e) { fallo = mensaje(e); }
    try {
      if (puedeGenerar() && !reciboPrevio) {
        const blob = await reciboPdf({
          codigo: d.codigo, cliente: actual?.cliente_nombre || voucherInfo?.cliente, numero: voucherInfo?.numero || d.voucher?.numero_factura,
          revision: voucherInfo?.revision || d.voucher?.revision, fechaTexto: diaMesAnio(abono.fecha),
          monto_original: abono.monto_original, moneda: abono.moneda, tasa: abono.tasa_usd_ves, tasa_tipo: abono.tasa_tipo,
          monto_usd: abono.monto_usd, metodo: abono.metodo, referencia: abono.referencia,
          total_pagado: alAbono?.pagado ?? pagado, saldo: alAbono?.saldo ?? saldo,
        });
        recibo = { pdf: blob, nombre: c.nombreArchivo ? c.nombreArchivo('recibo', { cliente: actual?.cliente_nombre, codigo: d.codigo, fecha: abono.fecha }) : `Recibo de pago ${diaMesAnio(abono.fecha)}.pdf` };
        reciboId = await adjuntarRecibo(blob, recibo.nombre);
      }
    } catch (e) { fallo = fallo || mensaje(e); }
    // Si este registro se pierde, el recibo queda sin enlazar y un reintento lo duplicaría: se
    // reintenta una vez y, si igual falla, se avisa (el abono ya está guardado).
    const registro = { p_abono_id: abono.id, p_recibo_documento_id: reciboId,
      p_voucher_documento_id: voucherInfo?.documentoId ?? null,
      p_voucher_revision: voucherInfo?.revision ?? null, p_error: fallo ? String(fallo).slice(0, 300) : null };
    try { await rpcDoc('abono_documentos_registrar', registro); }
    catch { try { await rpcDoc('abono_documentos_registrar', registro); } catch (e) { fallo = fallo || `no quedó registrado en el abono (${mensaje(e)})`; } }
    return { voucherInfo, reciboId, recibo, fallo };
  }

  async function verRecibo(documentoId, btn) {
    if (btn) btn.disabled = true;
    const { data, error } = await sb.functions.invoke('reservas-documentos', { body: { accion: 'descargar', documento_id: Number(documentoId) } });
    if (error || !data?.ok) { if (btn) btn.disabled = false; return c.error('No se pudo abrir el recibo. Reintenta en unos segundos.'); }
    try { await c.entregarUrl(data.url, data.nombre || 'Recibo de pago.pdf', data.mime || 'application/pdf'); }
    catch { c.error('No se pudo abrir el recibo. Reintenta en unos segundos.'); }
    finally { if (btn) btn.disabled = false; }
  }

  // Captura del pago guardada en el abono (al registrarlo o desde el voucher de la reserva).
  async function verComprobante(path, btn) {
    if (!path) return;
    if (btn) btn.disabled = true;
    try {
      const { data, error } = await sb.storage.from('vouchers-pdf').createSignedUrl(path, 300);
      if (error || !data?.signedUrl) throw error || new Error('sin_url');
      const ext = (path.split('.').pop() || 'jpg').toLowerCase();
      await c.entregarUrl(data.signedUrl, `Comprobante de pago.${ext}`, ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg');
    } catch {
      c.error('No se pudo abrir el comprobante. Solo lo ven quien lo subió y administración.');
    } finally { if (btn) btn.disabled = false; }
  }

  // Totales del recibo al momento del pago: sus abonos vivos hasta él + lo cobrado sin fila.
  // El voucher sí se revisa con lo de hoy.
  function totalesAlAbono(d, abonoId) {
    const vivos = (d.abonos || []).filter(cuenta);
    const suma = l => l.reduce((s, x) => s + Number(x.monto_usd || 0), 0);
    const pagado = Math.round((suma(vivos.filter(x => Number(x.id) <= Number(abonoId))) + Math.max(0, Number(d.monto_pagado || 0) - suma(vivos))) * 100) / 100;
    return { pagado, saldo: Math.max(0, Math.round((Number(d.monto_total || 0) - pagado) * 100) / 100) };
  }
  const datosAbono = a => ({ id: a.id, monto_usd: a.monto_usd, monto_original: a.monto_original, moneda: a.moneda,
    tasa_usd_ves: a.tasa_usd_ves, tasa_tipo: a.tasa_tipo, metodo: a.metodo, referencia: a.referencia,
    servicio_id: a.servicio_id ?? null, fecha: a.fecha });
  // Cadena de documentos (voucher revisado + recibo) de los abonos en «pendiente» de una reserva,
  // sin depender de la ficha abierta. La usa app.js al crear la reserva con su pago inicial.
  async function generarDocumentosPendientes(reservaId, { abonoId = null } = {}) {
    const { data, error } = await sb.rpc('reserva_abonos_lista', { p_reserva_id: reservaId });
    if (error || !data?.ok) return { fallo: error?.message || data?.error || 'No se pudieron leer los pagos de la reserva.', generados: 0 };
    const pend = (data.abonos || []).filter(a => ocupa(a) && a.documentos_estado === 'pendiente' && (abonoId == null || Number(a.id) === Number(abonoId)));
    if (!pend.length) return { fallo: null, generados: 0 };
    const prev = { reservaId: est.reservaId, datos: est.datos };
    est.reservaId = reservaId; est.datos = data;
    let fallo = null, generados = 0;
    try {
      for (const a of pend) {
        const docs = await cadenaAbono(datosAbono(a), data.monto_pagado, data.saldo_pendiente, a.recibo_documento_id || null, totalesAlAbono(data, a.id));
        if (docs.fallo) { fallo = docs.fallo; break; }
        generados++;
      }
    } catch (e) { fallo = mensaje(e); }
    finally { if (est.reservaId === reservaId && est.datos === data) { est.reservaId = prev.reservaId; est.datos = prev.datos; } }
    return { fallo, generados };
  }
  // Al abrir la ficha con pagos pendientes, se generan solos. Los que quedaron «con error» siguen con su botón.
  async function autoDocumentosPendientes() {
    if (est.guardando || est.formAbierto || est.autoDocs || !puedeGenerar()) return;
    if (!(est.datos?.abonos || []).some(a => ocupa(a) && a.documentos_estado === 'pendiente')) return;
    est.autoDocs = true;
    const reservaId = est.reservaId;
    try {
      const r = await generarDocumentosPendientes(reservaId);
      if (est.reservaId !== reservaId) return;
      if (r.fallo) c.ok(`Los documentos del pago quedaron pendientes (${r.fallo}): usa «Reintentar documentos».`);
      else if (r.generados) c.ok('Documentos del pago generados.');
      est.datos = null; await cargar(reservaId);
    } finally { est.autoDocs = false; }
  }

  async function reintentarDocumentos(id, btn) {
    const a = (est.datos?.abonos || []).find(x => Number(x.id) === id);
    if (!a || !est.datos) return;
    const previo = btn?.innerHTML;
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generando...'; }
    const d = est.datos;
    const docs = await cadenaAbono(datosAbono(a), d.monto_pagado, d.saldo_pendiente, a.recibo_documento_id || null, totalesAlAbono(d, a.id));
    if (btn?.isConnected) { btn.disabled = false; btn.innerHTML = previo; }
    if (docs.fallo) c.error(`No se pudieron generar los documentos: ${docs.fallo}`);
    else c.ok('Documentos del pago generados.');
    est.datos = null; await cargar(est.reservaId);
    await ofrecerDocumento(docs, est.datos?.saldo_pendiente ?? a.saldo);
  }

  // Oficina aprueba o rechaza un abono por verificar. Al aprobar salen voucher y recibo, como en un alta.
  async function verificar(id, aprobar, btn) {
    const a = (est.datos?.abonos || []).find(x => Number(x.id) === id);
    if (!a || est.guardando) return;
    let motivo = null;
    if (!aprobar) {
      motivo = await c.pedir({ titulo: 'Rechazar pago', detalle: `${usd(a.monto_usd)} · ${a.metodo}${a.referencia ? ' · ' + a.referencia : ''}. ${a.por_conciliar ? 'Sale del pagado (el voucher ya emitido queda viejo)' : 'No suma al pagado'}; el asesor ve el motivo y puede corregirlo.`,
        label: 'Motivo', tipo: 'textarea', requerido: true, textoOk: 'Rechazar', destructivo: true });
      if (!motivo) return;
    }
    est.guardando = true; if (btn) btn.disabled = true;
    try {
      const data = await verificarAbono(sb, id, aprobar, motivo);
      c.pagosCambiaron?.();
      // Rechazo, o ya lo había resuelto otra persona (sus documentos los armó quien lo verificó).
      if (!aprobar || data.reutilizado) { est.datos = null; await cargar(est.reservaId); return c.ok(!aprobar ? (data.conciliado ? 'Pago rechazado: salió del pagado. Actualiza el voucher desde Voucher.' : 'Pago rechazado.') : 'Ese pago ya estaba verificado.'); }
      // Por conciliar: ya contaba y ya tiene sus documentos; solo queda conciliado.
      if (data.conciliado) { est.datos = null; await cargar(est.reservaId); return c.ok('Pago conciliado con el banco.'); }
      const docs = await cadenaAbono({ id, monto_usd: data.monto_usd, monto_original: data.monto_original, moneda: data.moneda,
        tasa_usd_ves: data.tasa_usd_ves, tasa_tipo: data.tasa_tipo, metodo: data.metodo, referencia: data.referencia,
        servicio_id: data.servicio_id ?? null, fecha: data.fecha }, data.monto_pagado, data.saldo_pendiente);
      if (docs.fallo) c.ok(`Pago verificado · ${textoSaldo(data.saldo_pendiente)}. Los documentos quedaron pendientes (${docs.fallo}): usa «Reintentar documentos».`);
      else c.ok(`Pago verificado · ${textoSaldo(data.saldo_pendiente)}${docs.reciboId ? ' · Recibo' : ''}`);
      est.datos = null; await cargar(est.reservaId);
      await ofrecerDocumento(docs, data.saldo_pendiente);
    } catch (e) { c.error(mensaje(e)); }
    finally { est.guardando = false; if (btn?.isConnected) btn.disabled = false; }
  }

  // Punto de montaje que llama app.js desde rvIniciar.
  // `captura`: comprobante que el usuario ya pegó en otra pantalla (Pagos, Crear reserva): entra al form y se lee.
  function montar(reservaId, conForm, captura = null) {
    if (!asentar()) return;
    est.reservaId = reservaId; est.tocado = !!captura; est.ordenPrevio = null;
    est.datos = null; est.archivo = null; est.editando = null; est.traslado = null; est.metodo = conForm ? 'Pago móvil' : ''; est.formAbierto = !!conForm;
    est.moneda = conForm ? 'VES' : 'USD'; est.solicitud = conForm ? crypto.randomUUID() : null;
    cargar(reservaId).then(() => {
      if (est.reservaId !== reservaId) return;
      autoDocumentosPendientes();
      if (!captura || !conForm || !est.formAbierto) return;
      est.archivo = captura;
      try { const dt = new DataTransfer(); dt.items.add(captura); const f = document.getElementById('ab-file'); if (f) f.files = dt.files; } catch { /* sin DataTransfer el archivo igual va en est.archivo */ }
      leerComprobante(captura);
    });
  }
  return {
    sucio: () => !!panel() && (formSucio() || !!est.ordenPrevio), soltar: () => { est.tocado = false; est.ordenPrevio = null; },
    montar, recargar: () => est.reservaId && cargar(est.reservaId), generarDocumentosPendientes,
    // Para el pago del formulario de servicio (app.js rvPagoHtml / rvGuardarServicio).
    pagarServicio, analizarCaptura, pagadoDe, editar: id => abrirForm(Number(id)), datos: () => est.datos, tasa: t => tasaDe(est.datos, t), METODOS, TASAS,
  };
}
