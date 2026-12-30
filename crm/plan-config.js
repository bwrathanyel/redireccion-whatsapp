// Finanzas › Plan de pagos: configuración de «Reserva hoy, viaja después» (admin).
// Edita app_config (fecha límite, aviso, gracia, activo, recordatorios WA) y los tramos de
// plan_abonos_tramos. La vista previa calcula en vivo con las mismas reglas que plan_calcular.
const CSS = `
.pc{max-width:1240px}
.pc [hidden]{display:none!important}
.pc-head{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:12px 20px;margin:0 0 14px}
.pc-head-txt{flex:1 1 420px;min-width:0}
.pc-eyebrow{margin:0 0 4px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--accent-ink)}
.pc-head h2{margin:0;font-size:22px;line-height:1.15;font-weight:800;color:var(--txt)}
.pc-head p{margin:6px 0 0;max-width:78ch;font-size:13px;line-height:1.5;color:var(--muted)}
.pc-head-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.pc-dirty{font-size:12px;color:var(--muted);white-space:nowrap}
.pc-dirty.on{color:var(--amber);font-weight:700}
.pc-btn{min-height:38px;padding:0 14px;border-radius:10px;border:1px solid var(--line2);background:transparent;color:var(--txt);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:7px;white-space:nowrap}
.pc-btn:hover:not(:disabled){border-color:var(--accent);color:var(--accent-ink)}
.pc-btn.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent,#fff)}
.pc-btn.primary:hover:not(:disabled){filter:brightness(1.06);color:var(--on-accent,#fff)}
.pc-btn:disabled{opacity:.45;cursor:not-allowed}
.pc-msg{margin:0 0 12px;padding:10px 12px;border-radius:11px;font-size:12.5px;line-height:1.45;border:1px solid var(--line2);background:var(--panel)}
.pc-msg.ok{border-color:color-mix(in srgb,var(--green) 45%,transparent);background:color-mix(in srgb,var(--green) 10%,var(--panel));color:var(--txt)}
.pc-msg.err{border-color:color-mix(in srgb,var(--danger) 45%,transparent);background:color-mix(in srgb,var(--danger) 10%,var(--panel));color:var(--txt)}
.pc-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(310px,.82fr);gap:16px;align-items:start}
.pc-col-main,.pc-col-preview{min-width:0;display:flex;flex-direction:column;gap:14px}
.pc-col-preview{position:sticky;top:82px}
.pc-card{border:1px solid var(--line2);border-radius:16px;background:var(--panel);padding:16px 18px;min-width:0}
.pc-card-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px;margin:0 0 14px}
.pc-card-head>div{flex:1 1 260px;min-width:0}
.pc-card h3{margin:0;font-size:15px;font-weight:800;color:var(--txt)}
.pc-card-head p{margin:4px 0 0;font-size:12px;line-height:1.45;color:var(--muted)}
.pc-switch{display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-size:12.5px;font-weight:700;color:var(--txt);white-space:nowrap}
.pc-switch input{position:absolute;opacity:0;pointer-events:none}
.pc-switch-track{position:relative;width:40px;height:22px;border-radius:999px;background:var(--line2);transition:background .15s;flex:none}
.pc-switch-thumb{position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .15s}
.pc-switch input:checked+.pc-switch-track{background:var(--accent)}
.pc-switch input:checked+.pc-switch-track .pc-switch-thumb{transform:translateX(18px)}
.pc-switch input:focus-visible+.pc-switch-track{outline:2px solid var(--accent);outline-offset:2px}
.pc-switch-lbl{color:var(--txt)}
.pc-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
.pc-field{display:flex;flex-direction:column;gap:5px;min-width:0;padding:12px;border:1px solid var(--line);border-radius:12px;background:color-mix(in srgb,var(--bg) 35%,transparent)}
.pc-lbl{font-size:11px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}
.pc-inline{display:flex;align-items:center;gap:6px;min-width:0}
.pc-inline .ei{min-width:0;flex:1;font-weight:800;font-size:15px;padding:7px 9px;height:38px}
.pc-suf{font-size:12px;font-weight:600;color:var(--muted);white-space:nowrap}
.pc-help{font-size:11.5px;line-height:1.4;color:var(--muted)}
.pc-checkline{display:flex;align-items:flex-start;gap:9px;padding:12px;border:1px solid var(--line);border-radius:12px;cursor:pointer;grid-column:1/-1;background:color-mix(in srgb,var(--bg) 35%,transparent)}
.pc-checkline input{margin-top:2px;width:17px;height:17px;accent-color:var(--accent);flex:none}
.pc-checkline span{display:flex;flex-direction:column;gap:2px;min-width:0}
.pc-checkline b{font-size:12.5px;color:var(--txt)}
.pc-checkline small{font-size:11.5px;line-height:1.4;color:var(--muted)}
.pc-tramos{display:flex;flex-direction:column;gap:6px}
.pc-tr{display:grid;grid-template-columns:minmax(120px,1.15fr) minmax(96px,.9fr) minmax(110px,1fr) minmax(110px,1fr) 36px;gap:8px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:12px;background:color-mix(in srgb,var(--bg) 25%,transparent);transition:border-color .15s,background .15s}
.pc-tr.pc-tr-head{padding:4px 10px;border:0;background:transparent;font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.pc-tr.pc-tr-active{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 9%,var(--panel))}
.pc-cell{min-width:0;display:flex;flex-direction:column;gap:3px}
.pc-mob{display:none;font-size:10px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}
.pc-hasta-val{display:inline-flex;align-items:center;min-height:38px;padding:0 10px;border-radius:9px;border:1px dashed var(--line2);font-size:13px;font-weight:700;color:var(--txt);white-space:nowrap;background:color-mix(in srgb,var(--bg) 30%,transparent)}
.pc-del{width:36px;height:36px;border-radius:9px;border:1px solid var(--line2);background:transparent;color:var(--muted);cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.pc-del:hover:not(:disabled){border-color:var(--danger);color:var(--danger)}
.pc-del:disabled{opacity:.35;cursor:not-allowed}
.pc-hint{margin:10px 0 0;padding:9px 11px;border:1px dashed var(--line2);border-radius:10px;font-size:11.5px;line-height:1.45;color:var(--muted)}
.pc-error{margin:0;padding:10px 12px;border-radius:11px;border:1px solid color-mix(in srgb,var(--danger) 45%,transparent);background:color-mix(in srgb,var(--danger) 10%,var(--panel));font-size:12.5px;line-height:1.45;color:var(--txt)}
.pc-foot{margin:0;font-size:11.5px;line-height:1.5;color:var(--muted)}
.pc-loading,.pc-empty{padding:26px 16px;text-align:center;font-size:13px;color:var(--muted);border:1px dashed var(--line2);border-radius:14px}
.pc-preview{border-color:color-mix(in srgb,var(--accent) 42%,var(--line2));background:linear-gradient(165deg,color-mix(in srgb,var(--accent) 7%,var(--panel)),var(--panel) 55%)}
.pc-badge{flex:none;display:inline-flex;align-items:center;padding:5px 10px;border-radius:999px;background:var(--accent-soft);color:var(--accent-ink);font-size:11px;font-weight:800;white-space:nowrap}
.pc-sim{display:flex;flex-direction:column;gap:10px;padding:11px 12px;border:1px solid var(--line);border-radius:12px;background:color-mix(in srgb,var(--bg) 40%,transparent);margin:0 0 12px}
.pc-sim-field{display:flex;flex-direction:column;gap:4px;font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted);min-width:0}
.pc-sim-field .ei{min-width:0;width:100%;font-size:13.5px;font-weight:700;height:36px;padding:6px 9px}
.pc-sim-lab{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
.pc-sim-lab b{font-size:13px;color:var(--txt);letter-spacing:0;text-transform:none}
.pc-range{width:100%;accent-color:var(--accent);height:22px;margin:0}
.pc-range-marks{display:flex;justify-content:space-between;font-size:10px;color:var(--muted);font-weight:600}
.pc-sim-pauta{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,.65fr);gap:8px}
.pc-preview-body{display:flex;flex-direction:column;gap:10px;min-width:0}
.pc-fechas{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.pc-fechas>div{display:flex;flex-direction:column;gap:1px;padding:8px 9px;border:1px solid var(--line);border-radius:10px;background:color-mix(in srgb,var(--bg) 30%,transparent);min-width:0}
.pc-fechas span{font-size:10px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
.pc-fechas b{font-size:12.5px;color:var(--txt);font-variant-numeric:tabular-nums;white-space:nowrap}
.pc-fechas small{font-size:10.5px;color:var(--muted);line-height:1.3}
.pc-resumen{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.pc-amount{display:flex;flex-direction:column;gap:2px;padding:9px 10px;border:1px solid var(--line);border-radius:10px;min-width:0}
.pc-amount span{font-size:10px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
.pc-amount b{font-size:15px;color:var(--txt);font-variant-numeric:tabular-nums;white-space:nowrap}
.pc-amount.total{border-color:color-mix(in srgb,var(--accent) 45%,var(--line));background:var(--accent-soft)}
.pc-amount.total b{color:var(--accent-ink)}
.pc-inicial{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;border-radius:12px;background:var(--accent);color:var(--on-accent,#fff)}
.pc-inicial span{display:block;font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;opacity:.85}
.pc-inicial small{display:block;margin-top:2px;font-size:11px;opacity:.85}
.pc-inicial b{font-size:22px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
.pc-cuotas{border:1px solid var(--line);border-radius:12px;padding:10px 11px;background:color-mix(in srgb,var(--bg) 24%,transparent)}
.pc-cuotas-head{display:flex;justify-content:space-between;gap:8px;align-items:baseline;margin:0 0 6px}
.pc-cuotas-head span{font-size:11px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
.pc-cuotas-head small{font-size:10.5px;color:var(--muted);text-align:right}
.pc-cuotas ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;max-height:220px;overflow:auto}
.pc-cuotas li{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px solid var(--line);font-size:12px}
.pc-cuotas li:first-child{border-top:0}
.pc-cuotas li span{color:var(--txt);min-width:0}
.pc-cuotas li small{color:var(--muted)}
.pc-cuotas li b{font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--txt)}
.pc-state{display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 14px;border:1px dashed var(--line2);border-radius:12px;text-align:center;color:var(--muted);font-size:12.5px;line-height:1.45}
.pc-state i{font-size:20px;color:var(--accent-ink)}
.pc-state b{font-size:13.5px;color:var(--txt)}
.pc-state p{margin:0;max-width:36ch}
@media(max-width:1040px){.pc-grid{grid-template-columns:1fr}.pc-col-preview{position:static}}
@media(max-width:620px){
  .pc-card{padding:14px}
  .pc-tr{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 36px;gap:6px 8px;padding:9px}
  .pc-tr-head{display:none}
  .pc-mob{display:block}
  .pc-tr .pc-cell:nth-child(4){grid-column:1/2}
  .pc-hasta-val{min-height:34px}
  .pc-fechas,.pc-resumen{grid-template-columns:repeat(3,minmax(0,1fr))}
  .pc-sim-pauta{grid-template-columns:1fr}
}
`;

const DIA = 86400000;
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const hoyISO = () => new Date(Date.now() - 4 * 3600 * 1000).toISOString().slice(0, 10);
const utc = s => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
const sumarDias = (s, n) => new Date(utc(s) + n * DIA).toISOString().slice(0, 10);
const diffDias = (a, b) => Math.round((utc(a) - utc(b)) / DIA);
const fmtFecha = s => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return '—';
  const [y, m, d] = s.split('-');
  return `${Number(d)} ${MESES[Number(m) - 1]} ${y}`;
};
const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
const montoTxt = n => '$' + (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const numLimpio = v => (v === '' || v == null || v === undefined ? NaN : Number(v));
const pctTxt = n => (Number.isInteger(Number(n)) ? String(Number(n)) : String(round2(n)));

function fechasDePago(hoy, corte, pauta, diaCobro, aviso) {
  const desde = sumarDias(hoy, Math.max(1, aviso));
  const out = [];
  if (pauta === 'cada_15') {
    for (let f = sumarDias(hoy, 15); f <= corte; f = sumarDias(f, 15)) out.push(f);
    return out;
  }
  if (desde > corte) return [];
  let anio = Number(desde.slice(0, 4)), mes = Number(desde.slice(5, 7));
  const anioFin = Number(corte.slice(0, 4)), mesFin = Number(corte.slice(5, 7));
  while (anio < anioFin || (anio === anioFin && mes <= mesFin)) {
    const ultimo = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
    const dias = pauta === 'quincenal' ? [15, ultimo] : [Math.min(Math.max(1, Math.round(diaCobro) || 1), ultimo)];
    for (const d of dias) {
      const f = `${anio}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (f >= desde && f <= corte && !out.includes(f)) out.push(f);
    }
    mes++;
    if (mes > 12) { mes = 1; anio++; }
  }
  return out.sort();
}

export function crearPlanConfig({ sb, esc, ok, error, raiz }) {
  let C = null, D = null, cargando = false, guardando = false, eventos = false, msg = null;
  const sim = { precio: 500, dias: 90, pauta: 'cada_15', dia: 15 };
  const PAUTA_TXT = { cada_15: 'cada 15 días desde el pago', quincenal: 'quincenal', mensual: 'mensual' };

  const clonar = o => JSON.parse(JSON.stringify(o));
  const normalizar = raw => ({
    activo: raw?.activo !== false,
    tope_dias: Math.max(0, Math.round(Number.isFinite(Number(raw?.tope_dias)) ? Number(raw.tope_dias) : 20)),
    aviso_dias: Math.max(1, Math.round(Number.isFinite(Number(raw?.aviso_dias)) ? Number(raw.aviso_dias) : 3)),
    gracia_dias: Math.max(1, Math.round(Number.isFinite(Number(raw?.gracia_dias)) ? Number(raw.gracia_dias) : 5)),
    recordatorios_wa: raw?.recordatorios_wa !== false,
    tc_version: String(raw?.tc_version || ''),
    tramos: (Array.isArray(raw?.tramos) ? raw.tramos : [])
      .filter(t => t && Number.isFinite(Number(t.min_dias)) && Number(t.pct_inicial) < 100)
      .map(t => ({ min_dias: Math.round(Number(t.min_dias)), pct_inicial: round2(Number(t.pct_inicial)), pct_recargo: round2(Number(t.pct_recargo ?? 0)) }))
      .sort((a, b) => a.min_dias - b.min_dias),
  });

  const serial = o => JSON.stringify({
    activo: !!o.activo, tope_dias: numLimpio(o.tope_dias), aviso_dias: numLimpio(o.aviso_dias), gracia_dias: numLimpio(o.gracia_dias),
    recordatorios_wa: !!o.recordatorios_wa,
    tramos: (o.tramos || []).map(t => ({ min_dias: numLimpio(t.min_dias), pct_inicial: numLimpio(t.pct_inicial), pct_recargo: numLimpio(t.pct_recargo) })),
  });
  const sucio = () => !!D && !!C && serial(D) !== serial(C);

  function validar() {
    if (!D) return { ok: false, error: 'Cargando la configuración…' };
    const ent = (v, min, max) => { const x = numLimpio(v); return Number.isFinite(x) && Number.isInteger(x) && x >= min && x <= max; };
    if (!ent(D.tope_dias, 0, 120)) return { ok: false, error: 'La fecha límite debe ser un número entero entre 0 y 120 días antes del viaje.' };
    if (!ent(D.aviso_dias, 1, 30)) return { ok: false, error: 'El aviso de cuota debe ser un número entero entre 1 y 30 días.' };
    if (!ent(D.gracia_dias, 1, 30)) return { ok: false, error: 'Los días de gracia deben ser un número entero entre 1 y 30 días.' };
    if (!Array.isArray(D.tramos) || !D.tramos.length) return { ok: false, error: 'Agrega al menos un tramo.' };
    const tramos = [];
    for (let i = 0; i < D.tramos.length; i++) {
      const t = D.tramos[i], min = numLimpio(t.min_dias), pi = numLimpio(t.pct_inicial), pr = numLimpio(t.pct_recargo);
      if (!(Number.isFinite(min) && Number.isInteger(min) && min >= 1 && min <= 3650)) return { ok: false, error: `Tramo ${i + 1}: «Desde» debe ser un número entero de días entre 1 y 3650.` };
      if (!(Number.isFinite(pi) && pi > 0 && pi < 100)) return { ok: false, error: `Tramo ${i + 1}: el % inicial debe ser mayor que 0 y menor que 100 (100 % significa sin plan).` };
      if (!(Number.isFinite(pr) && pr >= 0 && pr <= 100)) return { ok: false, error: `Tramo ${i + 1}: el % de recargo debe estar entre 0 y 100.` };
      tramos.push({ min_dias: min, pct_inicial: round2(pi), pct_recargo: round2(pr) });
    }
    tramos.sort((a, b) => a.min_dias - b.min_dias);
    for (let i = 1; i < tramos.length; i++) {
      if (tramos[i].min_dias === tramos[i - 1].min_dias) return { ok: false, error: 'Dos tramos tienen el mismo «Desde». Cada tramo debe empezar en un día distinto.' };
    }
    return { ok: true, payload: { activo: !!D.activo, tope_dias: numLimpio(D.tope_dias), aviso_dias: numLimpio(D.aviso_dias), gracia_dias: numLimpio(D.gracia_dias), recordatorios_wa: !!D.recordatorios_wa, tramos } };
  }

  function preview() {
    if (!D) return { html: '', tramoLabel: '', tramoMin: null };
    if (D.activo === false) {
      return { html: '<div class="pc-state"><i class="fas fa-circle-pause"></i><b>Plan desactivado</b><p>Mientras el interruptor esté apagado, «Reserva hoy, viaja después» no se ofrece en Cotizaciones ni en la web.</p></div>', tramoLabel: '', tramoMin: null };
    }
    const tNum = numLimpio(D.tope_dias), aNum = numLimpio(D.aviso_dias);
    const tope = Number.isFinite(tNum) && Number.isInteger(tNum) && tNum >= 0 ? tNum : 20;
    const aviso = Number.isFinite(aNum) && Number.isInteger(aNum) && aNum >= 1 ? aNum : 3;
    const hoy = hoyISO();
    const diasViaje = Math.min(365, Math.max(1, Math.round(Number.isFinite(Number(sim.dias)) ? Number(sim.dias) : 90)));
    const viaje = sumarDias(hoy, diasViaje);
    const limite = sumarDias(viaje, -tope);
    const diasLim = diffDias(limite, hoy);
    const tramos = (D.tramos || []).map(t => ({ min_dias: numLimpio(t.min_dias), pct_inicial: numLimpio(t.pct_inicial), pct_recargo: numLimpio(t.pct_recargo) }))
      .filter(t => Number.isFinite(t.min_dias) && Number.isFinite(t.pct_inicial) && Number.isFinite(t.pct_recargo))
      .sort((a, b) => a.min_dias - b.min_dias);
    let tramo = null, tramoMax = null, tramoIdx = -1;
    for (let i = 0; i < tramos.length; i++) {
      const min = tramos[i].min_dias, max = i < tramos.length - 1 ? tramos[i + 1].min_dias - 1 : null;
      if (diasLim >= min && (max == null || diasLim <= max)) { tramo = tramos[i]; tramoMax = max; tramoIdx = i; break; }
    }
    const fechasHtml = `<div class="pc-fechas">
      <div><span>Viaje de ejemplo</span><b>${fmtFecha(viaje)}</b><small>dentro de ${diasViaje} días</small></div>
      <div><span>Fecha límite</span><b>${fmtFecha(limite)}</b><small>${tope} días antes del viaje</small></div>
      <div><span>Hasta la fecha límite</span><b>${diasLim} días</b><small>${tramo ? `tramo ${tramo.min_dias}${tramoMax != null ? `–${tramoMax}` : '+'} días` : 'sin tramo'}</small></div>
    </div>`;
    const estado = (icono, titulo, texto) => `<div class="pc-state"><i class="fas ${icono}"></i><b>${titulo}</b><p>${texto}</p></div>`;
    if (!tramos.length) return { html: fechasHtml + estado('fa-circle-info', 'Falta un tramo', 'Agrega o completa al menos un tramo con días, % inicial y % de recargo para ver el ejemplo.'), tramoLabel: '', tramoMin: null };
    if (!tramo) {
      const mins = tramos.map(t => t.min_dias);
      const minMin = Math.min(...mins);
      const detalle = diasLim < minMin
        ? `Con estas reglas el plan no se ofrece cuando faltan menos de ${minMin} días hasta la fecha límite (este viaje tendría ${diasLim}).`
        : 'Ningún tramo cubre estos días hasta la fecha límite. Revisa los valores de «Desde» en los tramos.';
      return { html: fechasHtml + estado('fa-circle-info', 'Este viaje no tiene plan', detalle), tramoLabel: '', tramoMin: null };
    }
    const tramoLabel = `${tramo.min_dias}${tramoMax != null ? `–${tramoMax}` : '+'} días`;
    const precio = Math.max(0, round2(numLimpio(sim.precio) || 0));
    if (!(precio > 0)) return { html: fechasHtml + estado('fa-circle-info', 'Precio de ejemplo inválido', 'Escribe un precio de ejemplo mayor que 0 para ver los montos.'), tramoLabel, tramoMin: tramo.min_dias };
    const fechas = fechasDePago(hoy, limite, sim.pauta, sim.dia, aviso);
    if (!fechas.length) {
      return { html: fechasHtml + estado('fa-circle-info', 'Sin cuotas con esta pauta', 'Con esta forma de cobro no cae ninguna cuota entre hoy y la fecha límite. Prueba con cada 15 días u otro día del mes.'), tramoLabel, tramoMin: tramo.min_dias };
    }
    const pctIni = tramo.pct_inicial, pctRec = Math.max(0, tramo.pct_recargo);
    const base = precio;
    const total = Math.round(base * (1 + pctRec / 100));
    const recargoUsd = round2(total - base);
    const inicial = Math.round(total * pctIni / 100);
    const cuotaBase = Math.round((total - inicial) / fechas.length);
    if (!(inicial > 0) || inicial >= total || !(cuotaBase > 0)) {
      return { html: fechasHtml + estado('fa-triangle-exclamation', 'Porcentajes no válidos', 'Con este % inicial y % de recargo no se puede repartir el saldo en cuotas. Ajusta los porcentajes del tramo.'), tramoLabel, tramoMin: tramo.min_dias };
    }
    let acum = inicial;
    const cuotas = fechas.map((f, i) => {
      const monto = i === fechas.length - 1 ? round2(total - acum) : cuotaBase;
      acum = round2(acum + monto);
      return { n: i + 2, fecha: f, monto };
    });
    if (cuotas.some(c => !(c.monto > 0))) {
      return { html: fechasHtml + estado('fa-triangle-exclamation', 'Monto de cuota inválido', 'La última cuota quedaría en cero o negativa. Revisa el % inicial del tramo.'), tramoLabel, tramoMin: tramo.min_dias };
    }
    const html = `${fechasHtml}
      <div class="pc-resumen">
        <div class="pc-amount"><span>Contado</span><b>${montoTxt(base)}</b></div>
        <div class="pc-amount"><span>Recargo ${pctTxt(pctRec)} %</span><b>+${montoTxt(recargoUsd)}</b></div>
        <div class="pc-amount total"><span>Total del plan</span><b>${montoTxt(total)}</b></div>
      </div>
      <div class="pc-inicial">
        <div><span>Inicial hoy · ${pctTxt(pctIni)} %</span><small>Se paga al reservar</small></div>
        <b>${montoTxt(inicial)}</b>
      </div>
      <div class="pc-cuotas">
        <div class="pc-cuotas-head"><span>Cuotas restantes</span><small>${cuotas.length} cuota${cuotas.length === 1 ? '' : 's'} · ${PAUTA_TXT[sim.pauta]} · antes del ${fmtFecha(limite)}</small></div>
        <ol>${cuotas.map(c => `<li><span>Cuota ${c.n} <small>· ${fmtFecha(c.fecha)}</small></span><b>${montoTxt(c.monto)}</b></li>`).join('')}</ol>
      </div>`;
    return { html, tramoLabel, tramoMin: tramo.min_dias, tramoIdx };
  }

  function pintar() {
    if (!raiz || !D) return;
    raiz.innerHTML = `<div class="pc">
      <header class="pc-head">
        <div class="pc-head-txt">
          <div class="pc-eyebrow"><i class="fas fa-sliders"></i> Finanzas · Configuración</div>
          <h2>Reserva hoy, viaja después</h2>
          <p>Ajusta plazos, tramos, porcentaje inicial y recargos. La vista previa se calcula en vivo mientras editas; al guardar, los cambios rigen al instante en Cotizaciones, la web, los calendarios y los avisos.</p>
        </div>
        <div class="pc-head-actions">
          <span id="pc-dirty" class="pc-dirty"></span>
          <button type="button" class="pc-btn ghost" id="pc-descartar" data-pc="descartar"><i class="fas fa-rotate-left"></i> Descartar</button>
          <button type="button" class="pc-btn primary" id="pc-guardar" data-pc="guardar"><i class="fas fa-floppy-disk"></i> Guardar cambios</button>
        </div>
      </header>
      <div id="pc-msg" class="pc-msg" role="status" hidden></div>
      <div id="pc-error" class="pc-error" role="alert" hidden></div>
      <div class="pc-grid">
        <div class="pc-col-main">
          <section class="pc-card">
            <div class="pc-card-head">
              <div><h3>Reglas generales</h3><p>Fechas y plazos que usan todos los cálculos y avisos del plan.</p></div>
              <label class="pc-switch" title="Si lo apagas, el plan deja de ofrecerse en Cotizaciones y en la web.">
                <input type="checkbox" data-pc-field="activo" ${D.activo ? 'checked' : ''}>
                <span class="pc-switch-track"><span class="pc-switch-thumb"></span></span>
                <span id="pc-activo-lbl" class="pc-switch-lbl">${D.activo ? 'Plan activo' : 'Plan desactivado'}</span>
              </label>
            </div>
            <div class="pc-fields">
              <label class="pc-field"><span class="pc-lbl">Fecha límite</span>
                <span class="pc-inline"><input class="ei" type="number" min="0" max="120" step="1" inputmode="numeric" data-pc-field="tope_dias" value="${esc(String(D.tope_dias ?? ''))}"><span class="pc-suf">días antes del viaje</span></span>
                <small id="pc-tope-ayuda" class="pc-help"></small></label>
              <label class="pc-field"><span class="pc-lbl">Aviso de cuota</span>
                <span class="pc-inline"><input class="ei" type="number" min="1" max="30" step="1" inputmode="numeric" data-pc-field="aviso_dias" value="${esc(String(D.aviso_dias ?? ''))}"><span class="pc-suf">días antes</span></span>
                <small id="pc-aviso-ayuda" class="pc-help"></small></label>
              <label class="pc-field"><span class="pc-lbl">Días de gracia</span>
                <span class="pc-inline"><input class="ei" type="number" min="1" max="30" step="1" inputmode="numeric" data-pc-field="gracia_dias" value="${esc(String(D.gracia_dias ?? ''))}"><span class="pc-suf">tras vencer</span></span>
                <small id="pc-gracia-ayuda" class="pc-help"></small></label>
              <label class="pc-checkline" title="Activa o pausa los recordatorios automáticos por WhatsApp a los clientes con plan web.">
                <input type="checkbox" data-pc-field="recordatorios_wa" ${D.recordatorios_wa ? 'checked' : ''}>
                <span><b>Recordatorios por WhatsApp</b><small>Avisos automáticos de cuota a clientes con plan comprado en la web.</small></span>
              </label>
            </div>
          </section>
          <section class="pc-card">
            <div class="pc-card-head">
              <div><h3>Tramos: días, inicial y recargo</h3><p>Cada tramo aplica según los días que faltan hasta la fecha límite (fecha del viaje menos los días de la fecha límite). El «Hasta» se calcula solo con el «Desde» del tramo siguiente.</p></div>
              <button type="button" class="pc-btn ghost" data-pc="add-tramo"><i class="fas fa-plus"></i> Agregar tramo</button>
            </div>
            <div class="pc-tramos">
              <div class="pc-tr pc-tr-head"><span>Desde (días)</span><span>Hasta (días)</span><span>% inicial</span><span>% recargo</span><span></span></div>
              ${(D.tramos || []).map((t, i) => `<div class="pc-tr" data-pc-row="${i}">
                <label class="pc-cell"><span class="pc-mob">Desde</span><span class="pc-inline"><input class="ei" type="number" min="1" max="3650" step="1" inputmode="numeric" data-pc-tramo="${i}" data-pc-prop="min_dias" value="${esc(String(t.min_dias ?? ''))}" aria-label="Desde días del tramo ${i + 1}"><span class="pc-suf">días</span></span></label>
                <div class="pc-cell"><span class="pc-mob">Hasta</span><span data-pc-hasta class="pc-hasta-val">—</span></div>
                <label class="pc-cell"><span class="pc-mob">% inicial</span><span class="pc-inline"><input class="ei" type="number" min="1" max="99" step="any" data-pc-tramo="${i}" data-pc-prop="pct_inicial" value="${esc(String(t.pct_inicial ?? ''))}" aria-label="Porcentaje inicial del tramo ${i + 1}"><span class="pc-suf">%</span></span></label>
                <label class="pc-cell"><span class="pc-mob">% recargo</span><span class="pc-inline"><input class="ei" type="number" min="0" max="100" step="any" data-pc-tramo="${i}" data-pc-prop="pct_recargo" value="${esc(String(t.pct_recargo ?? ''))}" aria-label="Porcentaje de recargo del tramo ${i + 1}"><span class="pc-suf">%</span></span></label>
                <button type="button" class="pc-del" data-pc="del-tramo" data-idx="${i}" ${(D.tramos || []).length <= 1 ? 'disabled' : ''} title="Quitar tramo" aria-label="Quitar tramo ${i + 1}"><i class="fas fa-trash-can"></i></button>
              </div>`).join('')}
            </div>
            <p id="pc-tramos-ayuda" class="pc-hint"></p>
          </section>
          <p class="pc-foot">Los cambios se aplican de inmediato a los cálculos nuevos (Cotizaciones, link del calendario, reserva y checkout web). Los planes ya creados conservan sus montos y fechas congelados. Versión de condiciones vigente: <b>${esc(D.tc_version || '—')}</b>.</p>
        </div>
        <aside class="pc-col-preview">
          <section class="pc-card pc-preview">
            <div class="pc-card-head">
              <div><div class="pc-eyebrow">Vista previa en vivo</div><h3>Así se ve tu plan</h3></div>
              <span id="pc-tramo-badge" class="pc-badge" hidden></span>
            </div>
            <div class="pc-sim">
              <label class="pc-sim-field"><span>Precio de ejemplo</span><span class="pc-inline"><span class="pc-suf">$</span><input class="ei" type="number" min="1" step="50" data-pc-sim="precio" value="${esc(String(sim.precio))}"></span></label>
              <div class="pc-sim-field">
                <div class="pc-sim-lab"><span>Viaje dentro de</span><b id="pc-sim-dias-lbl">${esc(String(sim.dias))} días</b></div>
                <input type="range" min="5" max="160" step="1" value="${esc(String(sim.dias))}" data-pc-sim="dias" class="pc-range" aria-label="Días hasta el viaje de ejemplo">
                <div class="pc-range-marks"><span>5 d</span><span>60 d</span><span>120 d</span><span>160 d</span></div>
              </div>
              <div class="pc-sim-pauta">
                <label class="pc-sim-field"><span>Cobro</span><select class="ei" data-pc-sim="pauta"><option value="cada_15" ${sim.pauta === 'cada_15' ? 'selected' : ''}>Cada 15 días desde el pago</option><option value="quincenal" ${sim.pauta === 'quincenal' ? 'selected' : ''}>Quincenal (15 y último)</option><option value="mensual" ${sim.pauta === 'mensual' ? 'selected' : ''}>Mensual</option></select></label>
                <label class="pc-sim-field" id="pc-dia-wrap"><span>Día del mes</span><input class="ei" type="number" min="1" max="31" step="1" data-pc-sim="dia" value="${esc(String(sim.dia))}"></label>
              </div>
            </div>
            <div id="pc-preview-body" class="pc-preview-body"></div>
          </section>
        </aside>
      </div>
    </div>`;
    actualizar();
  }

  function actualizar() {
    if (!raiz || !D) return;
    const q = s => raiz.querySelector(s);
    const setTxt = (s, t) => { const el = q(s); if (el) el.textContent = t; };
    const tNum = numLimpio(D.tope_dias), aNum = numLimpio(D.aviso_dias), gNum = numLimpio(D.gracia_dias);
    const ent = (v, min, max) => Number.isFinite(v) && Number.isInteger(v) && v >= min && v <= max;
    setTxt('#pc-activo-lbl', D.activo ? 'Plan activo' : 'Plan desactivado');
    setTxt('#pc-tope-ayuda', ent(tNum, 0, 120) ? `La fecha límite será ${tNum} días antes de la fecha del viaje.` : 'Ingresa un número entero entre 0 y 120.');
    setTxt('#pc-aviso-ayuda', ent(aNum, 1, 30) ? `Se avisa ${aNum} días antes del vencimiento; las fechas de cobro arrancan a partir de hoy + ${aNum} días.` : 'Ingresa un número entero entre 1 y 30.');
    setTxt('#pc-gracia-ayuda', ent(gNum, 1, 30) ? `El cliente tiene ${gNum} días de gracia después del vencimiento antes de pasar a mora.` : 'Ingresa un número entero entre 1 y 30.');

    const mins = (D.tramos || []).map(t => numLimpio(t.min_dias)).filter(Number.isFinite).sort((a, b) => a - b);
    const topeVal = ent(tNum, 0, 120) ? tNum : 0;
    const minFirst = mins.length ? mins[0] : null;
    setTxt('#pc-tramos-ayuda', minFirst != null
      ? `Los viajes con menos de ${minFirst} días hasta la fecha límite (menos de ${minFirst + topeVal} días de anticipación) no tienen plan. «Hasta» es el día anterior al «Desde» del tramo siguiente; el último tramo no tiene tope.`
      : 'Agrega al menos un tramo con sus días, % inicial y % de recargo.');
    raiz.querySelectorAll('[data-pc-row]').forEach(tr => {
      const i = Number(tr.dataset.pcRow), t = D.tramos[i];
      const cell = tr.querySelector('[data-pc-hasta]');
      if (!t || !cell) return;
      const min = numLimpio(t.min_dias);
      if (!Number.isFinite(min)) { cell.textContent = '—'; return; }
      const next = mins.find(x => x > min);
      cell.textContent = next == null ? 'Sin límite' : `${next - 1} días`;
    });

    const v = validar();
    const errBox = q('#pc-error');
    if (errBox) { errBox.hidden = v.ok; errBox.textContent = v.ok ? '' : v.error; }
    const msgBox = q('#pc-msg');
    if (msgBox) {
      if (msg) { msgBox.hidden = false; msgBox.className = `pc-msg ${msg.tipo || 'ok'}`; msgBox.textContent = msg.texto || ''; }
      else { msgBox.hidden = true; msgBox.textContent = ''; }
    }
    const dirty = sucio();
    const sd = q('#pc-dirty');
    if (sd) { sd.textContent = guardando ? 'Guardando…' : dirty ? 'Cambios sin guardar' : 'Todo guardado'; sd.className = `pc-dirty${dirty ? ' on' : ''}`; }
    const bG = q('#pc-guardar'), bD = q('#pc-descartar');
    if (bG) { bG.disabled = guardando || !dirty; bG.innerHTML = `<i class="fas fa-floppy-disk"></i> ${guardando ? 'Guardando…' : 'Guardar cambios'}`; }
    if (bD) bD.disabled = guardando || !dirty;

    const pv = preview();
    const pb = q('#pc-preview-body'); if (pb) pb.innerHTML = pv.html;
    const badge = q('#pc-tramo-badge');
    if (badge) { badge.hidden = !pv.tramoLabel; badge.textContent = pv.tramoLabel ? `Tramo ${pv.tramoLabel}` : ''; }
    raiz.querySelectorAll('[data-pc-row]').forEach(tr => {
      const i = Number(tr.dataset.pcRow), t = D.tramos[i];
      const min = t ? numLimpio(t.min_dias) : NaN;
      tr.classList.toggle('pc-tr-active', pv.tramoMin != null && Number.isFinite(min) && min === pv.tramoMin);
    });
    const diaWrap = q('#pc-dia-wrap');
    if (diaWrap) diaWrap.hidden = sim.pauta !== 'mensual';
    setTxt('#pc-sim-dias-lbl', `${Number(sim.dias) || 0} días`);
  }

  async function guardar() {
    if (guardando || !D) return;
    const v = validar();
    if (!v.ok) { msg = { tipo: 'err', texto: v.error }; actualizar(); return; }
    guardando = true;
    msg = null;
    actualizar();
    let listo = false;
    try {
      const { data, error: err } = await sb.rpc('plan_config_guardar', { p_config: v.payload });
      if (err || !data?.ok) {
        console.error('plan_config_guardar', err || data);
        const code = err?.code === '42501' ? 'permiso' : data?.error;
        const textos = {
          permiso: 'No tienes permiso para cambiar esta configuración.',
          datos_invalidos: 'Revisa los valores: hay datos inválidos.',
          rangos_invalidos: 'Revisa los días: fecha límite de 0 a 120, aviso de 1 a 30 y gracia de 1 a 30.',
          tramos_invalidos: 'Revisa los tramos: debe haber al menos uno, con «Desde» distintos y crecientes.',
          porcentajes_invalidos: 'Revisa los porcentajes: inicial entre 1 y 99 y recargo entre 0 y 100.',
        };
        msg = { tipo: 'err', texto: textos[code] || 'No se pudo guardar la configuración. Intenta de nuevo.' };
        return;
      }
      C = normalizar(data); D = clonar(C);
      msg = { tipo: 'ok', texto: 'Configuración guardada. Ya rige en Cotizaciones, la web, los calendarios y los avisos.' };
      ok?.('Configuración del plan guardada');
      listo = true;
    } catch (e) {
      console.error('plan_config_guardar', e);
      msg = { tipo: 'err', texto: 'No se pudo guardar la configuración. Revisa la conexión e intenta de nuevo.' };
    } finally {
      guardando = false;
      if (listo) pintar(); else actualizar();
    }
  }

  function enlazarEventos() {
    if (eventos || !raiz) return;
    eventos = true;
    const onInput = e => {
      const el = e.target;
      if (!D) return;
      if (el.dataset.pcField) {
        const f = el.dataset.pcField;
        if (el.type === 'checkbox') D[f] = el.checked; else D[f] = numLimpio(el.value);
        msg = null; actualizar();
      } else if (el.dataset.pcTramo != null) {
        const i = Number(el.dataset.pcTramo), prop = el.dataset.pcProp;
        if (D.tramos[i]) { D.tramos[i][prop] = numLimpio(el.value); msg = null; actualizar(); }
      } else if (el.dataset.pcSim) {
        const k = el.dataset.pcSim;
        if (k === 'precio') sim.precio = el.value;
        else if (k === 'dias') sim.dias = Number(el.value) || 0;
        else if (k === 'pauta') sim.pauta = PAUTA_TXT[el.value] ? el.value : 'cada_15';
        else if (k === 'dia') sim.dia = Math.min(31, Math.max(1, Math.round(Number(el.value) || 1)));
        msg = null; actualizar();
      }
    };
    raiz.addEventListener('input', onInput);
    raiz.addEventListener('change', e => {
      const el = e.target;
      if (!D) return;
      if (el.dataset.pcTramo != null && el.dataset.pcProp === 'min_dias') {
        D.tramos.sort((a, b) => (Number.isFinite(numLimpio(a.min_dias)) ? numLimpio(a.min_dias) : 1e9) - (Number.isFinite(numLimpio(b.min_dias)) ? numLimpio(b.min_dias) : 1e9));
        pintar();
      } else if (el.dataset.pcSim === 'dia') {
        el.value = String(sim.dia);
      }
    });
    raiz.addEventListener('click', async e => {
      const b = e.target.closest('[data-pc]');
      if (!b) return;
      if (b.dataset.pc === 'reintentar') { D = null; C = null; cargar(); return; }
      if (!D) return;
      const accion = b.dataset.pc;
      if (accion === 'guardar') { await guardar(); return; }
      if (accion === 'descartar') { if (!C) return; D = clonar(C); msg = null; pintar(); return; }
      if (accion === 'add-tramo') {
        const orden = [...D.tramos].sort((a, b) => (numLimpio(a.min_dias) || 0) - (numLimpio(b.min_dias) || 0));
        const ult = orden[orden.length - 1] || { min_dias: 15, pct_inicial: 50, pct_recargo: 5 };
        const minUlt = Number.isFinite(numLimpio(ult.min_dias)) ? numLimpio(ult.min_dias) : 15;
        const sig = Math.min(3650, Math.max(1, minUlt + 30));
        D.tramos = [...orden, { min_dias: sig, pct_inicial: Number.isFinite(numLimpio(ult.pct_inicial)) ? numLimpio(ult.pct_inicial) : 50, pct_recargo: Number.isFinite(numLimpio(ult.pct_recargo)) ? numLimpio(ult.pct_recargo) : 0 }];
        msg = null; pintar(); return;
      }
      if (accion === 'del-tramo') {
        if (D.tramos.length <= 1) return;
        const i = Number(b.dataset.idx);
        if (Number.isInteger(i) && i >= 0 && i < D.tramos.length) { D.tramos.splice(i, 1); msg = null; pintar(); }
      }
    });
  }

  async function cargar() {
    if (!raiz) return;
    if (!document.getElementById('pc-css')) { const st = document.createElement('style'); st.id = 'pc-css'; st.textContent = CSS; document.head.appendChild(st); }
    enlazarEventos();
    if (cargando) return;
    if (D && sucio()) { pintar(); return; }
    cargando = true;
    if (!D) raiz.innerHTML = '<div class="pc-loading">Cargando configuración del plan de pagos…</div>';
    try {
      const { data, error: err } = await sb.rpc('plan_config_leer');
      if (err || !data?.ok) {
        console.error('plan_config_leer', err || data);
        raiz.innerHTML = `<div class="pc"><div class="pc-card"><div class="pc-state"><i class="fas fa-triangle-exclamation"></i><b>No se pudo cargar la configuración</b><p>${err?.code === '42501' ? 'Esta sección es solo para administradores.' : 'Revisa la conexión e intenta de nuevo.'}</p><button type="button" class="pc-btn primary" data-pc="reintentar"><i class="fas fa-rotate"></i> Reintentar</button></div></div></div>`;
        return;
      }
      C = normalizar(data); D = clonar(C); msg = null;
      pintar();
    } finally { cargando = false; }
  }

  return { cargar };
}
