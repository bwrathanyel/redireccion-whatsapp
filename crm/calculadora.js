// Calculadora flotante (2026-12-18): botón fijo en todas las pantallas del CRM con
// calculadora normal y conversor de tasas del día (RPC tasas_del_dia). DOM y CSS propios
// a nivel body para quedar fuera del contexto aislado de .app.
const CSS = `
.calc-fab{position:fixed;right:30px;bottom:86px;z-index:58;width:40px;height:40px;padding:0;border-radius:50%;border:1px solid var(--line2);background:color-mix(in srgb,var(--panel-solid) 78%,transparent);color:var(--muted);font:inherit;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 6px 16px -10px rgba(0,0,0,.5);opacity:.72;transition:transform var(--dur-rapida) var(--ease-salida),border-color var(--dur-rapida),opacity var(--dur-rapida),background var(--dur-rapida),color var(--dur-rapida)}
.calc-fab:hover,.calc-fab:focus-visible{opacity:1;color:var(--accent-ink);border-color:var(--accent);background:var(--panel-solid);transform:translateY(-1px)}
.calc-fab i{font-size:14px}
.calc-fab[aria-expanded="true"]{opacity:1;color:var(--accent-ink);border-color:color-mix(in srgb,var(--accent) 55%,var(--line2));background:var(--accent-soft)}
body:not(.chat-on) .calc-fab{right:22px;bottom:22px}
body.chat-abierto .calc-fab,body.lyra-abierta .calc-fab,body.en-whatsapp .calc-fab,body.ver-chat-on .calc-fab,body.teclado .calc-fab{opacity:0;pointer-events:none;transform:translateY(18px) scale(.85)}
.calc-fondo{display:none}
.calc-panel{position:fixed;right:22px;bottom:136px;z-index:59;width:368px;max-width:calc(100vw - 32px);max-height:min(640px,calc(100dvh / var(--zoom,1) - 165px));display:flex;flex-direction:column;overflow:hidden;background:var(--bg2);color:var(--txt);border:1px solid color-mix(in srgb,var(--accent) 26%,var(--line2));border-radius:20px;box-shadow:0 26px 70px -18px rgba(0,0,0,.65),0 0 40px -24px color-mix(in srgb,var(--accent) 55%,transparent);opacity:0;visibility:hidden;pointer-events:none;transform:translateY(12px) scale(.98);transform-origin:right bottom;transition:opacity .2s,transform .26s var(--ease-salida),visibility 0s .26s}
.calc-panel.abierto{opacity:1;visibility:visible;pointer-events:auto;transform:none;transition:opacity .2s,transform .26s var(--ease-salida),visibility 0s}
body:not(.chat-on) .calc-panel{bottom:72px}
.calc-panel:focus{outline:none}
.calc-panel :focus-visible,.calc-fab:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.calc-asa{display:none}
.calc-head{display:flex;align-items:center;gap:8px;padding:12px 12px 8px 16px;flex-shrink:0}
.calc-tit{flex:1;min-width:0;display:flex;align-items:center;gap:8px;font-size:14.5px;font-weight:800}
.calc-tit i{color:var(--accent-ink);font-size:14px}
.calc-x{width:34px;height:34px;padding:0;border:none;border-radius:50%;background:transparent;color:var(--muted);font-size:15px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}
.calc-x:hover{background:rgba(var(--ink-rgb),.08);color:var(--txt)}
.calc-tabs{display:flex;gap:4px;margin:0 14px 12px;padding:4px;border:1px solid var(--line2);border-radius:12px;background:var(--panel);flex-shrink:0}
.calc-tab{flex:1;min-height:34px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0 8px;border:none;border-radius:9px;background:transparent;color:var(--muted);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;transition:background var(--dur-rapida),color var(--dur-rapida)}
.calc-tab i{font-size:11.5px}
.calc-tab.on{background:var(--accent-soft);color:var(--accent-txt)}
.calc-tab:hover:not(.on){color:var(--txt)}
.calc-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 14px 16px}
.calc-vista[hidden]{display:none}
.calc-pantalla{display:flex;flex-direction:column;align-items:flex-end;justify-content:flex-end;gap:4px;min-height:88px;padding:12px 14px;margin-bottom:10px;border:1px solid var(--line2);border-radius:14px;background:var(--panel)}
.calc-hist{min-height:16px;max-width:100%;font-size:12px;font-weight:600;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.calc-out{display:block;width:100%;text-align:right;font-size:32px;line-height:1.1;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--txt);white-space:nowrap;overflow-x:auto;scrollbar-width:none}
.calc-out::-webkit-scrollbar{display:none}
.calc-teclas{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.calc-k{min-height:46px;padding:0;border:1px solid var(--line);border-radius:12px;background:rgba(var(--ink-rgb),.05);color:var(--txt);font:inherit;font-size:18px;font-weight:700;font-variant-numeric:tabular-nums;cursor:pointer;display:flex;align-items:center;justify-content:center;user-select:none;transition:background var(--dur-rapida),border-color var(--dur-rapida),transform .08s var(--ease-salida)}
.calc-k:hover{border-color:var(--line2);background:rgba(var(--ink-rgb),.09)}
.calc-k:active{transform:scale(.96)}
.calc-k.fn{background:rgba(var(--ink-rgb),.09);color:var(--muted);font-size:15px}
.calc-k.op{background:var(--accent-soft);border-color:transparent;color:var(--accent-ink);font-size:20px;font-weight:800}
.calc-k.igual{background:linear-gradient(135deg,var(--accent),var(--accent-deep,var(--accent)));border-color:transparent;color:var(--on-accent);font-size:22px;font-weight:800;box-shadow:0 8px 18px -10px rgba(var(--accent-rgb),.55)}
.calc-tasas-cab{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px}
.calc-tasas-fecha{min-width:0;display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--muted)}
.calc-tasas-fecha i{flex-shrink:0;color:var(--muted)}
.calc-tasas-fecha.hoy i{color:var(--green)}
.calc-tasas-fecha.pasada i{color:var(--amber)}
.calc-refresh{flex-shrink:0;min-height:30px;padding:0 10px;border:1px solid var(--line2);border-radius:8px;background:var(--panel-solid);color:var(--txt);font:inherit;font-size:11.5px;font-weight:600;display:inline-flex;align-items:center;gap:5px;cursor:pointer}
.calc-refresh:hover{border-color:var(--accent)}
.calc-refresh:disabled{opacity:.65;cursor:default}
.calc-refresh.girando i{animation:calc-giro .8s linear infinite}
@keyframes calc-giro{to{transform:rotate(360deg)}}
.calc-tasas{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}
.calc-vacio-tasas{grid-column:1/-1}
.calc-t{position:relative;display:flex;flex-direction:column;gap:2px;min-width:0;padding:9px 9px 9px 12px;border:1px solid var(--line);border-radius:12px;background:rgba(var(--ink-rgb),.04);overflow:hidden}
.calc-t::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--tc,var(--accent))}
.calc-t b{font-size:9.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.calc-t strong{font-size:12.5px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.calc-t small{font-size:10px;font-weight:600;color:var(--muted2);white-space:nowrap}
.calc-t small.hoy{color:var(--green)}
.calc-campo{display:flex;flex-direction:column;gap:4px;font-size:11px;font-weight:700;color:var(--muted)}
.calc-campo input{width:100%;height:42px;padding:0 12px;border:1px solid var(--line2);border-radius:10px;background:var(--panel-solid);color:var(--txt);font:inherit;font-size:18px;font-weight:700;font-variant-numeric:tabular-nums}
.calc-campo input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.calc-de{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:10px 0 12px}
.calc-de button{min-height:38px;padding:0 4px;border:1px solid var(--line2);border-radius:10px;background:var(--panel-solid);color:var(--muted);font:inherit;font-size:12px;font-weight:700;cursor:pointer;transition:background var(--dur-rapida),border-color var(--dur-rapida),color var(--dur-rapida)}
.calc-de button:hover{border-color:var(--accent)}
.calc-de button.on{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-ink)}
.calc-res{display:flex;flex-direction:column;gap:6px}
.calc-r{display:flex;align-items:center;gap:8px;padding:9px 10px 9px 12px;border:1px solid var(--line);border-radius:11px;background:var(--panel)}
.calc-r.principal{border-color:color-mix(in srgb,var(--accent) 32%,var(--line2));background:var(--accent-soft)}
.calc-r-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.calc-r-t b{font-size:11px;font-weight:700;color:var(--muted)}
.calc-r.principal .calc-r-t b{color:var(--accent-txt)}
.calc-r-t small{font-size:10.5px;color:var(--muted2);overflow-wrap:anywhere}
.calc-r-v{flex-shrink:0;font-size:16.5px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right;color:var(--txt)}
.calc-r.principal .calc-r-v{color:var(--accent-txt)}
.calc-copy{flex-shrink:0;width:30px;height:30px;padding:0;border:1px solid var(--line);border-radius:9px;background:transparent;color:var(--muted);font-size:11.5px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.calc-copy:hover{border-color:var(--accent);color:var(--accent-ink)}
.calc-vacio{padding:18px 8px;text-align:center;color:var(--muted);font-size:12.5px;line-height:1.5}
.calc-vacio i{margin-right:6px}
.calc-nota{margin-top:10px;font-size:10.5px;line-height:1.45;color:var(--muted2)}
@media(max-width:760px){
  .calc-fab{right:23px;bottom:calc(18px + var(--safe-b) + var(--bi-h,0px));z-index:54;width:42px;height:42px;opacity:.82}
  .calc-fab i{font-size:15px}
  body:not(.chat-on) .calc-fab{bottom:calc(18px + var(--safe-b) + var(--bi-h,0px))}
  body.chat-on .calc-fab{bottom:calc(82px + var(--safe-b) + var(--bi-h,0px))}
  body.con-mfab .calc-fab{bottom:calc(86px + var(--safe-b) + var(--bi-h,0px))}
  body.chat-on.con-mfab .calc-fab{bottom:calc(140px + var(--safe-b) + var(--bi-h,0px))}
  body.en-voucher .calc-fab{bottom:calc(146px + var(--safe-b) + var(--bi-h,0px))}
  body.en-cotiz-boletos .calc-fab{bottom:calc(194px + var(--safe-b) + var(--bi-h,0px))}
  .calc-fab:active{transform:scale(.94)}
  .calc-fondo{display:block;position:fixed;inset:0;z-index:68;background:rgba(4,6,12,.55);opacity:0;pointer-events:none;transition:opacity .25s}
  .calc-fondo.abierto{opacity:1;pointer-events:auto}
  .calc-panel,body:not(.chat-on) .calc-panel{left:0;right:0;top:auto;bottom:0;width:auto;max-width:none;max-height:88dvh;z-index:69;border:1px solid var(--line2);border-bottom:0;border-radius:22px 22px 0 0;box-shadow:0 -18px 50px -12px rgba(0,0,0,.6);transform:translateY(100%);transition:opacity .2s,transform .32s var(--ease-salida),visibility 0s .32s}
  .calc-panel.abierto{transform:none;transition:opacity .2s,transform .32s var(--ease-salida),visibility 0s}
  .calc-asa{display:block;position:absolute;top:0;left:50%;width:72px;height:14px;margin-left:-36px;pointer-events:none}
  .calc-asa::before{content:'';position:absolute;top:6px;left:16px;right:16px;height:4px;border-radius:3px;background:var(--line2)}
  .calc-head{padding-top:16px}
  .calc-body{padding-bottom:calc(18px + var(--safe-b))}
  .calc-k{min-height:48px}
  .calc-campo input{font-size:16px}
}
@media(prefers-reduced-motion:reduce){
  .calc-panel,.calc-panel.abierto,.calc-fondo,.calc-fab,.calc-k,.calc-refresh.girando i{transition:none!important;animation:none!important}
}
`;

const MON = ['USD', 'EUR', 'USDT'];
const NOM = { USD: 'Dólar BCV', EUR: 'Euro BCV', USDT: 'Binance (USDT)', VES: 'Bolívares' };
const CORTO = { USD: 'Dólar BCV', EUR: 'Euro BCV', USDT: 'USDT' };
const ETQ = { USD: 'En $ BCV', EUR: 'En € BCV', USDT: 'En USDT (efectivo/Zelle)', VES: 'En bolívares' };
const TASA_NOM = { USD: 'tasa BCV dólar', EUR: 'tasa euro', USDT: 'tasa Binance P2P' };
const SIMB = { USD: '$ BCV', EUR: '€', USDT: 'USDT', VES: 'Bs' };
const COLOR = { USD: 'var(--blue)', EUR: 'var(--amber)', USDT: 'var(--green)' };
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const nf2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf4 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
const nfN = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 4 });
const nfEnt = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const fmt = n => Number.isFinite(n) ? nf2.format(n) : '—';
const fmt4 = n => Number.isFinite(n) ? nf4.format(n) : '—';
const fmtN = n => Number.isFinite(n) ? nfN.format(n) : '—';
const fm = (m, n) => `${SIMB[m]} ${fmt(n)}`;
// Acepta «1.234,56», «1234,56» y «1234.56». Con solo puntos, «926.359» son miles; «926.3592» es decimal.
function num(s) {
  s = String(s ?? '').trim().replace(/[^\d.,-]/g, '');
  if (!s || s === '-') return NaN;
  const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (c >= 0) s = (s.match(/,/g) || []).length > 1 ? s.replace(/,/g, '') : s.replace(',', '.');
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}
const hoyCaracas = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Caracas' });
const fechaLarga = iso => { const p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 && +p[0] && +p[2] ? `${+p[2]} ${MES[+p[1] - 1] || ''} ${p[0]}` : ''; };

export function calcInicial() { return { cur: '0', acc: null, op: null, espera: true, hist: '' }; }
const calcSimbolo = op => ({ '+': '+', '-': '−', '*': '×', '/': '÷' }[op] || op);
const calcNorm = n => Number.isFinite(n) ? String(Number(n.toPrecision(12))) : 'Error';
const calcAplicar = (a, b, op) => op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : op === '/' ? (b === 0 ? NaN : a / b) : b;
export function calcBella(s) {
  if (s === 'Error' || s === '') return s;
  if (/e/i.test(s)) return s;
  const neg = s[0] === '-', raw = neg ? s.slice(1) : s;
  const [e, d] = raw.split('.');
  return (neg ? '-' : '') + nfEnt.format(Number(e || '0')) + (d !== undefined ? ',' + d : '');
}
export function calcExpresion(st) {
  if (st.hist) return st.hist;
  if (st.op !== null) return `${calcBella(calcNorm(st.acc))} ${calcSimbolo(st.op)}`;
  return '';
}
export function calcTecla(st, k) {
  if (k === 'clear') { Object.assign(st, calcInicial()); return; }
  if (k === 'back') {
    if (st.cur === 'Error') { Object.assign(st, calcInicial()); return; }
    if (st.espera) return;
    st.cur = st.cur.slice(0, -1);
    if (!st.cur || st.cur === '-') st.cur = '0';
    return;
  }
  if (/^[0-9.]$/.test(k)) {
    if (st.cur === 'Error') Object.assign(st, calcInicial());
    if (st.espera) { st.cur = k === '.' ? '0.' : k; st.espera = false; st.hist = ''; return; }
    if (k === '.') { if (!st.cur.includes('.')) st.cur += '.'; return; }
    if (st.cur === '0') st.cur = k;
    else if (st.cur === '-0') st.cur = '-' + k;
    else if (st.cur.replace('-', '').replace('.', '').length < 12) st.cur += k;
    return;
  }
  if (k === 'sign') {
    if (st.cur === 'Error' || st.cur === '0') return;
    st.cur = st.cur.startsWith('-') ? st.cur.slice(1) : '-' + st.cur;
    return;
  }
  if (k === 'pct') {
    if (st.cur === 'Error') return;
    const v = parseFloat(st.cur);
    const dentro = st.acc !== null && (st.op === '+' || st.op === '-') ? st.acc * v / 100 : v / 100;
    st.cur = calcNorm(dentro); st.espera = true;
    return;
  }
  if (k === '+' || k === '-' || k === '*' || k === '/') {
    if (st.cur === 'Error') return;
    if (st.op !== null && st.espera) { st.op = k; return; }
    if (st.op !== null) {
      const r = calcAplicar(st.acc, parseFloat(st.cur), st.op);
      if (!Number.isFinite(r)) { Object.assign(st, calcInicial(), { cur: 'Error' }); return; }
      st.acc = r;
    } else {
      st.acc = parseFloat(st.cur);
    }
    st.cur = '0'; st.op = k; st.espera = true; st.hist = '';
    return;
  }
  if (k === '=') {
    if (st.cur === 'Error' || st.op === null) { if (st.op === null) st.espera = true; return; }
    const b = parseFloat(st.cur);
    const r = calcAplicar(st.acc, b, st.op);
    if (!Number.isFinite(r)) { Object.assign(st, calcInicial(), { cur: 'Error' }); return; }
    st.hist = `${calcBella(calcNorm(st.acc))} ${calcSimbolo(st.op)} ${calcBella(st.cur)} =`;
    st.cur = calcNorm(r); st.acc = null; st.op = null; st.espera = true;
  }
}

export function convertirTasas(amt, de, R) {
  if (!(Number.isFinite(amt) && amt >= 0)) return null;
  if (de !== 'VES' && !(R[de] > 0)) return null;
  const bs = de === 'VES' ? amt : amt * R[de];
  const filas = [];
  if (de !== 'VES') filas.push({ m: 'VES', v: bs, principal: true, f: `${fmtN(amt)} ${SIMB[de]} × ${fmt4(R[de])} (${TASA_NOM[de]})` });
  for (const m of MON) {
    if (m === de || !(R[m] > 0)) continue;
    filas.push({ m, v: bs / R[m], principal: false, f: `Bs ${fmtN(de === 'VES' ? amt : bs)} ÷ ${fmt4(R[m])} (${TASA_NOM[m]})` });
  }
  return filas;
}

export function crearCalculadora({ sb, esc, ok, error: errToast, capa }) {
  if (document.getElementById('calc-fab')) return { abrir: () => {}, cerrar: () => {} };
  if (!document.getElementById('calc-css')) {
    const st = document.createElement('style'); st.id = 'calc-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  const R = { base: {}, fechas: {}, cargado: false, cargando: false, error: false, ts: 0 };
  const T = { monto: '100', de: 'USD' };
  const C = calcInicial();
  let abierto = false, tab = 'normal', navRelease = null;

  const fab = document.createElement('button');
  fab.type = 'button'; fab.id = 'calc-fab'; fab.className = 'calc-fab';
  fab.title = 'Calculadora normal y tasas del día';
  fab.setAttribute('aria-label', 'Abrir calculadora'); fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-controls', 'calc-panel');
  fab.innerHTML = '<i class="fas fa-calculator" aria-hidden="true"></i>';
  const fondo = document.createElement('div');
  fondo.id = 'calc-fondo'; fondo.className = 'calc-fondo'; fondo.setAttribute('aria-hidden', 'true');
  const panel = document.createElement('aside');
  panel.id = 'calc-panel'; panel.className = 'calc-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Calculadora');
  panel.setAttribute('aria-hidden', 'true'); panel.setAttribute('inert', ''); panel.setAttribute('tabindex', '-1');
  panel.innerHTML = `
    <div class="calc-asa" aria-hidden="true"></div>
    <header class="calc-head">
      <div class="calc-tit"><i class="fas fa-calculator" aria-hidden="true"></i><span>Calculadora</span></div>
      <button class="calc-x" id="calc-x" type="button" title="Cerrar (Esc)" aria-label="Cerrar calculadora"><i class="fas fa-xmark" aria-hidden="true"></i></button>
    </header>
    <div class="calc-tabs" role="tablist" aria-label="Modo de calculadora">
      <button class="calc-tab on" type="button" role="tab" id="calc-tab-normal" aria-selected="true" aria-controls="calc-vista-normal" data-calc-tab="normal"><i class="fas fa-calculator" aria-hidden="true"></i>Normal</button>
      <button class="calc-tab" type="button" role="tab" id="calc-tab-tasas" aria-selected="false" aria-controls="calc-vista-tasas" data-calc-tab="tasas"><i class="fas fa-money-bill-transfer" aria-hidden="true"></i>Tasas del día</button>
    </div>
    <div class="calc-body">
      <section class="calc-vista" id="calc-vista-normal" role="tabpanel" aria-labelledby="calc-tab-normal" data-calc-vista="normal">
        <div class="calc-pantalla" aria-live="polite">
          <div class="calc-hist" id="calc-hist"></div>
          <output class="calc-out" id="calc-out" aria-label="Resultado">0</output>
        </div>
        <div class="calc-teclas" role="group" aria-label="Teclado de la calculadora">
          <button class="calc-k fn" type="button" data-ck="clear" title="Limpiar (C)">C</button>
          <button class="calc-k fn" type="button" data-ck="back" title="Borrar" aria-label="Borrar último dígito"><i class="fas fa-delete-left" aria-hidden="true"></i></button>
          <button class="calc-k fn" type="button" data-ck="pct" title="Porcentaje (%)">%</button>
          <button class="calc-k op" type="button" data-ck="/" aria-label="Dividir">÷</button>
          <button class="calc-k" type="button" data-ck="7">7</button>
          <button class="calc-k" type="button" data-ck="8">8</button>
          <button class="calc-k" type="button" data-ck="9">9</button>
          <button class="calc-k op" type="button" data-ck="*" aria-label="Multiplicar">×</button>
          <button class="calc-k" type="button" data-ck="4">4</button>
          <button class="calc-k" type="button" data-ck="5">5</button>
          <button class="calc-k" type="button" data-ck="6">6</button>
          <button class="calc-k op" type="button" data-ck="-" aria-label="Restar">−</button>
          <button class="calc-k" type="button" data-ck="1">1</button>
          <button class="calc-k" type="button" data-ck="2">2</button>
          <button class="calc-k" type="button" data-ck="3">3</button>
          <button class="calc-k op" type="button" data-ck="+" aria-label="Sumar">+</button>
          <button class="calc-k fn" type="button" data-ck="sign" title="Cambiar signo" aria-label="Cambiar signo">±</button>
          <button class="calc-k" type="button" data-ck="0">0</button>
          <button class="calc-k" type="button" data-ck="." aria-label="Separador decimal">,</button>
          <button class="calc-k igual" type="button" data-ck="=" aria-label="Igual">=</button>
        </div>
      </section>
      <section class="calc-vista" id="calc-vista-tasas" role="tabpanel" aria-labelledby="calc-tab-tasas" data-calc-vista="tasas" hidden>
        <div class="calc-tasas-cab">
          <span class="calc-tasas-fecha" id="calc-tasas-fecha"><i class="fas fa-calendar-day" aria-hidden="true"></i><span>Tasas del día</span></span>
          <button class="calc-refresh" id="calc-tasas-refresh" type="button"><i class="fas fa-rotate" aria-hidden="true"></i><span>Actualizar</span></button>
        </div>
        <div class="calc-tasas" id="calc-tasas-grid"><div class="calc-vacio calc-vacio-tasas">Cargando tasas del día…</div></div>
        <label class="calc-campo" for="calc-tasas-monto">Monto a convertir
          <input id="calc-tasas-monto" inputmode="decimal" autocomplete="off" placeholder="Ej: 100" value="100">
        </label>
        <div class="calc-de" id="calc-tasas-de" role="group" aria-label="Moneda de origen">
          <button type="button" data-calc-de="USD">$ BCV</button>
          <button type="button" data-calc-de="EUR">€ BCV</button>
          <button type="button" data-calc-de="USDT">USDT</button>
          <button type="button" data-calc-de="VES">Bs</button>
        </div>
        <div class="calc-res" id="calc-tasas-res" aria-live="polite"></div>
        <p class="calc-nota">Dólar y euro oficiales del BCV; USDT según Binance P2P, tomado como dólar en efectivo o Zelle. Las tasas se consultan al abrir la calculadora; si pasaron más de 5 minutos se renuevan solas o al tocar «Actualizar».</p>
      </section>
    </div>`;
  document.body.append(fab, fondo, panel);

  const q = sel => panel.querySelector(sel);
  const copiar = txt => {
    const listo = () => ok?.('Copiado: ' + txt);
    const fallo = () => errToast?.('No se pudo copiar');
    if (navigator.clipboard?.writeText) { navigator.clipboard.writeText(txt).then(listo, fallo); return; }
    try {
      const ta = document.createElement('textarea');
      ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const hecho = document.execCommand('copy');
      ta.remove();
      hecho ? listo() : fallo();
    } catch { fallo(); }
  };

  function pintarCalc() {
    q('#calc-hist').textContent = calcExpresion(C);
    q('#calc-out').textContent = calcBella(C.cur);
  }
  function pintarDe() {
    panel.querySelectorAll('[data-calc-de]').forEach(b => {
      const on = b.dataset.calcDe === T.de;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    });
  }
  function pintarResultadoTasas() {
    const cont = q('#calc-tasas-res');
    if (!R.cargado) { cont.innerHTML = ''; return; }
    const amt = num(T.monto);
    if (!(Number.isFinite(amt) && amt >= 0)) { cont.innerHTML = '<div class="calc-vacio">Escribe un monto para ver la conversión.</div>'; return; }
    const filas = convertirTasas(amt, T.de, R.base);
    if (!filas) { cont.innerHTML = `<div class="calc-vacio">Falta la tasa de ${esc(NOM[T.de])}.</div>`; return; }
    if (!filas.length) { cont.innerHTML = '<div class="calc-vacio">No hay tasas disponibles para convertir.</div>'; return; }
    cont.innerHTML = filas.map(f => {
      const valor = fm(f.m, f.v);
      return `<div class="calc-r${f.principal ? ' principal' : ''}">
        <div class="calc-r-t"><b>${esc(ETQ[f.m])}</b><small>${esc(f.f)}</small></div>
        <div class="calc-r-v">${esc(valor)}</div>
        <button class="calc-copy" type="button" data-calc-copia="${esc(valor)}" title="Copiar" aria-label="Copiar ${esc(valor)}"><i class="far fa-copy" aria-hidden="true"></i></button>
      </div>`;
    }).join('');
  }
  function pintarTasas() {
    const fechaEl = q('#calc-tasas-fecha'), btn = q('#calc-tasas-refresh'), grid = q('#calc-tasas-grid');
    const hoy = hoyCaracas();
    let txt = 'Tasas del día', cls = '';
    if (!R.cargado) {
      if (R.cargando) txt = 'Consultando tasas del día…';
      else if (R.error) { txt = 'No se pudieron cargar las tasas'; cls = 'pasada'; }
    } else {
      const fechas = MON.map(m => R.fechas[m]).filter(Boolean).sort();
      const f = fechas[fechas.length - 1] || '';
      if (f === hoy && fechas.every(x => x === hoy)) { txt = `Tasas de hoy · ${fechaLarga(f)}`; cls = 'hoy'; }
      else if (f && f < hoy) { txt = `Últimas tasas · ${fechaLarga(f)}`; cls = 'pasada'; }
      else if (f) txt = `Tasas del ${fechaLarga(f)}`;
      if (R.error) { cls = 'pasada'; txt += ' · sin actualizar'; }
    }
    fechaEl.className = 'calc-tasas-fecha' + (cls ? ' ' + cls : '');
    const ico = R.cargando && !R.cargado ? 'spinner fa-spin' : R.error && !R.cargado ? 'triangle-exclamation' : cls === 'hoy' ? 'circle-check' : 'calendar-day';
    fechaEl.innerHTML = `<i class="fas fa-${ico}" aria-hidden="true"></i><span>${esc(txt)}</span>`;
    btn.disabled = R.cargando;
    btn.classList.toggle('girando', R.cargando);
    btn.querySelector('span').textContent = R.cargando ? 'Actualizando…' : 'Actualizar';
    if (!R.cargado) {
      grid.innerHTML = R.error && !R.cargando
        ? '<div class="calc-vacio calc-vacio-tasas">No se pudieron cargar las tasas. Revisa la conexión y toca «Actualizar».</div>'
        : '<div class="calc-vacio calc-vacio-tasas"><i class="fas fa-spinner fa-spin" aria-hidden="true"></i>Cargando tasas del día…</div>';
    } else {
      grid.innerHTML = MON.map(m => {
        const t = R.base[m], f = R.fechas[m] || '', esHoy = f === hoy;
        if (!(t > 0)) return `<div class="calc-t" style="--tc:${COLOR[m]}"><b>${esc(CORTO[m])}</b><strong>—</strong><small>Sin tasa</small></div>`;
        const titulo = `${NOM[m]}: Bs ${fmt4(t)} por 1 ${m}`;
        return `<div class="calc-t" style="--tc:${COLOR[m]}" title="${esc(titulo)}"><b>${esc(CORTO[m])}</b><strong>${fmt4(t)}</strong><small class="${esHoy ? 'hoy' : ''}">Bs · ${esHoy ? 'hoy' : esc(fechaLarga(f))}</small></div>`;
      }).join('');
    }
    pintarDe();
    pintarResultadoTasas();
  }
  async function traerTasas() {
    if (R.cargando) return false;
    R.cargando = true; pintarTasas();
    let data = null, err = null;
    try { ({ data, error: err } = await sb.rpc('tasas_del_dia', { p_fecha: null })); } catch (e) { err = e; }
    R.cargando = false;
    if (err || !data) {
      if (!R.cargado) R.error = true;
      pintarTasas();
      if (R.cargado) errToast?.('No se pudieron actualizar las tasas');
      return false;
    }
    const base = {}, fechas = {};
    for (const m of MON) {
      const x = data[m], v = Number(x?.tasa);
      if (!x || !(v > 0)) continue;
      base[m] = v; fechas[m] = String(x.fecha || '').slice(0, 10);
    }
    if (!MON.some(m => base[m] > 0)) {
      if (!R.cargado) R.error = true;
      pintarTasas();
      return false;
    }
    R.base = base; R.fechas = fechas; R.cargado = true; R.error = false; R.ts = Date.now();
    pintarTasas();
    return true;
  }
  function asegurarTasas(forzar) {
    if (R.cargando) return;
    if (!forzar && R.cargado && Date.now() - R.ts < 5 * 60 * 1000) { pintarTasas(); return; }
    traerTasas();
  }
  function pintarTab() {
    panel.querySelectorAll('[data-calc-tab]').forEach(b => {
      const on = b.dataset.calcTab === tab;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
    });
    panel.querySelectorAll('[data-calc-vista]').forEach(v => { v.hidden = v.dataset.calcVista !== tab; });
    q('.calc-body').scrollTop = 0;
    if (tab === 'tasas') asegurarTasas(false);
  }
  function abrir() {
    if (abierto) return;
    abierto = true;
    panel.classList.add('abierto'); panel.removeAttribute('inert'); panel.setAttribute('aria-hidden', 'false');
    fab.setAttribute('aria-expanded', 'true');
    fondo.classList.add('abierto');
    try { navRelease = capa?.(() => cerrar(true)); } catch { navRelease = null; }
    asegurarTasas(false);
    pintarCalc();
    requestAnimationFrame(() => { try { panel.focus({ preventScroll: true }); } catch { /* sin foco */ } });
  }
  function cerrar(desdeNav) {
    if (!abierto) return;
    abierto = false;
    panel.classList.remove('abierto'); panel.setAttribute('inert', ''); panel.setAttribute('aria-hidden', 'true');
    fab.setAttribute('aria-expanded', 'false');
    fondo.classList.remove('abierto');
    if (desdeNav) navRelease = null;
    else { const r = navRelease; navRelease = null; try { r?.(); } catch { /* sin historial */ } try { fab.focus({ preventScroll: true }); } catch { /* sin foco */ } }
  }

  fab.addEventListener('click', () => { if (abierto) cerrar(); else abrir(); });
  fondo.addEventListener('click', () => cerrar());
  panel.addEventListener('click', e => {
    const b = e.target.closest('[data-ck],[data-calc-tab],[data-calc-de],[data-calc-copia],#calc-x,#calc-tasas-refresh');
    if (!b || !panel.contains(b)) return;
    if (b.dataset.ck !== undefined) { calcTecla(C, b.dataset.ck); pintarCalc(); return; }
    if (b.dataset.calcTab) { tab = b.dataset.calcTab; pintarTab(); return; }
    if (b.dataset.calcDe) { T.de = b.dataset.calcDe; pintarDe(); pintarResultadoTasas(); return; }
    if (b.dataset.calcCopia) { copiar(b.dataset.calcCopia); return; }
    if (b.id === 'calc-x') { cerrar(); return; }
    if (b.id === 'calc-tasas-refresh') { asegurarTasas(true); }
  });
  panel.addEventListener('input', e => {
    if (e.target.id === 'calc-tasas-monto') { T.monto = e.target.value; pintarResultadoTasas(); }
  });
  document.addEventListener('keydown', e => {
    if (!abierto) return;
    const ae = document.activeElement;
    if (e.key === 'Escape') {
      if (e.defaultPrevented || e.isComposing) return;
      if (ae && ae !== document.body && !panel.contains(ae)) return;
      cerrar();
      e.stopPropagation();
      return;
    }
    if (tab !== 'normal' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (ae && ae !== document.body && !panel.contains(ae)) return;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable)) return;
    const k = e.key;
    let tecla = null;
    if (/^[0-9]$/.test(k)) tecla = k;
    else if (k === ',' || k === '.') tecla = '.';
    else if (k === '+' || k === '-' || k === '*' || k === '/' || k === 'x' || k === 'X') tecla = (k === 'x' || k === 'X') ? '*' : k;
    else if (k === 'Enter' || k === '=') tecla = '=';
    else if (k === 'Backspace') tecla = 'back';
    else if (k === '%') tecla = 'pct';
    else if (k === 'Delete' || k === 'c' || k === 'C') tecla = 'clear';
    if (tecla === null) return;
    e.preventDefault();
    calcTecla(C, tecla); pintarCalc();
  });

  pintarCalc(); pintarDe(); pintarTasas();
  return { abrir, cerrar, actualizarTasas: () => asegurarTasas(true) };
}
