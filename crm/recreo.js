// Recreo Lotus (2026-12): juego diario del equipo dentro del CRM. Lunes a viernes, un juego por día sorteado cada
// lunes de un banco de 9; ranking semanal con racha y corona. El juego corre en un iframe (recreo-app/, generado
// por ruleta-evento/crm/build-recreo.mjs) que habla con Supabase a través de window.recreoPuente (sesión del CRM).
// Backend: migración 20261208690000_recreo.sql (RPC recreo_*). Plan: ~/.claude/plans/vamos-a-hacer-un-virtual-clover.md
const CSS = `
.rc{--rc-dusk:#12262b;--rc-dusk2:#1c3238;--rc-gold:#fbc000;--rc-gold-soft:#f6d77a;--rc-ink:#3a1505;--rc-soft:#a9bfbc;--rc-fg:#eaf1ef;--rc-ok:#2f9e63;
  --c-memoria:#52c9cc;--c-torre:#e0743f;--c-postal:#ec6a7a;--c-aterriza:#86cdf7;--c-maleta:#8f8cf0;--c-corte:#7bbf86;--c-palabra:#fbc000;--c-trivia:#fc7300;--c-destino:#3e827d;
  display:flex;flex-direction:column;gap:16px;max-width:1100px}
.rc-cab{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}
.rc-cab h2{margin:0;font-size:26px;font-weight:800;letter-spacing:-.03em}
.rc-cab p{margin:2px 0 0;color:var(--muted);font-size:13px}
.rc-racha{display:flex;flex-direction:column;align-items:flex-end;gap:1px;font-size:11px;color:var(--muted)}
.rc-racha b{font-size:22px;font-weight:800;color:var(--accent-ink);font-variant-numeric:tabular-nums;line-height:1}
.rc-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:18px;align-items:start}
.rc-col{display:flex;flex-direction:column;gap:14px;min-width:0}
.rc-hoy{position:relative;overflow:hidden;display:flex;flex-direction:column;gap:12px;padding:18px;border-radius:18px;background:var(--rc-dusk);color:var(--rc-fg)}
.rc-hoy::after{content:"";position:absolute;right:-30px;top:-30px;width:130px;height:130px;border-radius:50%;background:radial-gradient(circle,rgba(251,192,0,.28),transparent 70%);pointer-events:none}
.rc-kicker{font-family:ui-monospace,"Space Mono",monospace;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--rc-gold-soft)}
.rc-hoy h3{margin:0;font-size:26px;font-weight:800;line-height:1.05;letter-spacing:-.01em}
.rc-hoy p{margin:0;color:var(--rc-soft);font-size:13px}
.rc-tries{display:flex;gap:6px;align-items:center}
.rc-tries i{width:26px;height:8px;border-radius:999px;background:var(--rc-gold)}
.rc-tries i.used{background:rgba(234,241,239,.18)}
.rc-tries span{margin-left:6px;font-size:12px;color:var(--rc-soft)}
.rc-stats{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.rc-stat{display:flex;flex-direction:column;gap:2px;padding:9px 11px;border-radius:12px;background:var(--rc-dusk2);min-width:0}
.rc-stat small{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--rc-soft)}
.rc-stat b{font-family:ui-monospace,"Space Mono",monospace;font-size:13px;overflow-wrap:anywhere}
.rc-jugar{appearance:none;border:0;border-radius:12px;min-height:46px;background:var(--rc-gold);color:var(--rc-ink);font-weight:800;font-size:15px;font-family:inherit;cursor:pointer;box-shadow:0 10px 22px rgba(251,192,0,.22)}
.rc-jugar[disabled]{background:rgba(234,241,239,.14);color:var(--rc-soft);box-shadow:none;cursor:default}
.rc-jugar:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.rc-panel{display:flex;flex-direction:column;gap:8px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.rc-ph{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.rc-ph h4{margin:0;font-size:13px;font-weight:800}
.rc-ph small{color:var(--muted);font-size:11px}
.rc-sem{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.rc-sem li{display:grid;grid-template-columns:34px 12px 1fr auto;gap:10px;align-items:center;padding:9px 4px;border-top:1px solid var(--line)}
.rc-sem li:first-child{border-top:0}
.rc-sem .d{font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.rc-dot{width:10px;height:10px;border-radius:50%;background:var(--dot,var(--muted))}
.rc-dot.q{background:transparent;border:1.5px dashed var(--line2)}
.rc-sem .n{font-size:13px;font-weight:700}
.rc-sem .r{font-size:11.5px;font-weight:700;text-align:right;font-variant-numeric:tabular-nums;color:var(--muted)}
.rc-sem li.fut .n{color:var(--muted);font-weight:600}
.rc-sem li.hoy{background:var(--accent-soft);border-radius:10px;border-top-color:transparent}
.rc-sem li.hoy .r{color:var(--accent-ink)}
.rc-tabla{overflow-x:auto}
.rc-tabla table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.rc-tabla th{padding:0 6px 8px;font-size:9.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);text-align:center}
.rc-tabla th.nm,.rc-tabla td.nm{text-align:left}
.rc-tabla td{padding:9px 6px;border-top:1px solid var(--line);text-align:center;font-size:13px}
.rc-tabla td.nm{font-weight:600;min-width:130px}
.rc-tabla td.tot{font-weight:800;font-size:15px}
.rc-tabla td.dim{color:var(--muted)}
.rc-tabla .hoy{background:var(--accent-soft)}
.rc-tabla tr.yo td{font-weight:700}
.rc-quien{display:flex;align-items:center;gap:7px}
.rc-av{display:grid;place-items:center;flex:none;width:22px;height:22px;border-radius:50%;background:var(--accent);color:var(--on-accent);font-size:10px;font-weight:800;overflow:hidden}
.rc-av img{width:100%;height:100%;object-fit:cover}
.rc-corona{flex:none;width:15px;height:15px;color:var(--accent-ink)}
.rc-racha-n{font-size:10.5px;font-weight:700;color:var(--muted);margin-left:2px}
.rc-yo{font-size:9px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--accent-ink)}
.rc-hist{display:flex;flex-direction:column;gap:6px}
.rc-hist div{display:flex;justify-content:space-between;gap:10px;font-size:12px}
.rc-hist span{color:var(--muted)}
.rc-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11.5px;color:var(--muted)}
.rc-chip{padding:3px 9px;border:1px solid var(--line2);border-radius:999px}
.rc-chip b{color:var(--txt)}
.rc-banco{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.rc-g{display:flex;flex-direction:column;gap:5px;padding:11px 13px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.rc-g.sem{border-color:var(--accent)}
.rc-gt{display:flex;align-items:center;gap:8px}
.rc-gt h5{flex:1;margin:0;font-size:13px;font-weight:800}
.rc-gt small{font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.rc-g p{margin:0;font-size:12px;color:var(--muted)}
.rc-vacio{padding:18px 0;text-align:center;color:var(--muted);font-size:13px}
.rc-nav{display:flex;gap:6px}
.rc-nav button{appearance:none;border:1px solid var(--line2);border-radius:8px;background:transparent;color:var(--txt);font-weight:700;font-size:12px;font-family:inherit;min-height:30px;padding:0 10px;cursor:pointer}
.rc-nav button[disabled]{opacity:.4;cursor:default}
.rc-overlay{position:fixed;inset:0;z-index:3000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,11,22,.72)}
.rc-marco{position:relative;width:min(100%,760px);height:min(100%,900px);border-radius:18px;overflow:hidden;background:var(--rc-dusk);box-shadow:0 30px 80px rgba(0,0,0,.5)}
.rc-marco iframe{display:block;width:100%;height:100%;border:0}
.rc-x{position:absolute;top:10px;right:10px;z-index:2;width:36px;height:36px;border:0;border-radius:50%;background:rgba(11,24,28,.7);color:var(--rc-fg);font-size:18px;cursor:pointer}
.rc-x:focus-visible{outline:2px solid var(--rc-gold);outline-offset:2px}
@media (max-width:900px){.rc-cols{grid-template-columns:1fr}}
@media (max-width:700px){.rc-overlay{padding:0}.rc-marco{width:100%;height:100%;border-radius:0}.rc-cab h2{font-size:22px}}
`;
const BANCO = [
  ['memoria', 'Memoria del catálogo', 3, 'Une cada foto de hotel con su nombre. Mismo mazo para todos.'],
  ['torre', 'Torre de maletas', 3, 'Suelta cada maleta justo encima de la anterior.'],
  ['postal', 'Postal oculta', 2, 'Arma el rompecabezas y adivina el hotel: sumas bonus.'],
  ['aterriza', 'Aterriza el avión', 3, 'Toca cuando el avión esté en la franja.'],
  ['maleta', 'Sigue tu maleta', 3, 'Mira cuál se mueve y señálala al final.'],
  ['corte', 'Corte tropical', 3, 'Corta las frutas al vuelo con el dedo o el mouse.'],
  ['palabra', 'Palabra viajera', 1, '5 letras de viajes y Venezuela, 6 intentos.'],
  ['trivia', 'Trivia relámpago', 1, '5 preguntas, 20 segundos cada una.'],
  ['destino', 'Destino oculto', 1, 'Foto tapada en mosaico: adivina el destino y el hotel.'],
];
const NOMBRE = Object.fromEntries(BANCO.map(([id, n]) => [id, n]));
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
const CORONA = '<svg class="rc-corona" viewBox="0 0 24 24" fill="currentColor" aria-label="Ganó la semana pasada"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>';
const dot = id => `<i class="rc-dot" style="--dot:var(--c-${id})"></i>`;
const seg = ms => (Number(ms) / 1000).toFixed(1).replace('.', ',') + ' s';
const nivs = n => `${n} ${n === 1 ? 'nivel' : 'niveles'}`;
const ini = n => String(n || '?').trim().slice(0, 1).toUpperCase();

export function crearRecreo({ sb, esc, ok, error, raiz }) {
  let montado = false, hoy = null, rk = null, lunesVista = null, overlay = null, hoteles = null;

  const rpc = async (fn, args) => {
    const { data, error: e } = await sb.rpc(fn, args || {});
    if (e) throw new Error(e.message);
    return data;
  };
  const css = () => { if (document.getElementById('rc-css')) return; const st = document.createElement('style'); st.id = 'rc-css'; st.textContent = CSS; document.head.appendChild(st); };

  // Puente para el iframe del juego (mismo origen): usa la sesión ya abierta del CRM.
  window.recreoPuente = {
    rpc,
    hoteles: () => hoteles ||= sb.from('productos').select('id,nombre,destino').eq('tipo', 'hotel').or('activo.eq.true,solo_crm.eq.true').order('nombre').limit(1000)
      .then(({ data }) => data || []),
    cerrar: () => cerrarJuego(),
    refrescar: () => cargar(true),
  };

  function abrirJuego() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'rc-overlay';
    overlay.innerHTML = '<div class="rc-marco"><button class="rc-x" type="button" aria-label="Cerrar">✕</button><iframe title="Recreo Lotus" allow="fullscreen"></iframe></div>';
    overlay.querySelector('.rc-x').onclick = cerrarJuego;
    overlay.querySelector('iframe').src = 'recreo-app/index.html';
    document.body.appendChild(overlay);
  }
  function cerrarJuego() {
    if (!overlay) return;
    overlay.remove();
    overlay = null;
    cargar(true);
  }

  function estadoHoy(j) {
    const e = j.estado || {};
    if (j.id === 'palabra') return e.terminado ? 'listo' : (e.intentos || []).length ? 'seguir' : 'jugar';
    if (j.id === 'trivia') return e.terminado ? 'listo' : e.iniciado ? 'seguir' : 'jugar';
    if (j.id === 'destino') return e.terminado ? 'listo' : (e.fallos || e.destino_ok) ? 'seguir' : 'jugar';
    return j.intentos_usados >= j.intentos_max ? 'listo' : j.intentos_usados ? 'otro' : 'jugar';
  }

  function tarjetaHoy() {
    const j = hoy.juego;
    if (!j) return `<div class="rc-hoy"><div class="rc-kicker">${hoy.finde ? 'Fin de semana' : 'Sin juego'}</div><h3>Vuelve el lunes</h3><p>El Recreo se juega de lunes a viernes. Abajo está el podio de la semana.</p></div>`;
    const st = estadoHoy(j), multi = j.intentos_max > 1;
    const barras = multi ? Array.from({ length: j.intentos_max }, (_, i) => `<i class="${i < j.intentos_usados ? 'used' : ''}"></i>`).join('') : `<i class="${st === 'listo' ? 'used' : ''}"></i>`;
    const quedan = j.intentos_max - j.intentos_usados;
    const txtT = multi ? `${quedan > 0 ? quedan : 'Sin'} ${quedan === 1 ? 'intento' : 'intentos'}${quedan > 0 ? ' hoy' : ' por hoy'}` : st === 'listo' ? 'Listo por hoy' : st === 'seguir' ? 'En curso' : 'Una sola partida';
    const stats = [];
    if (j.mejor) stats.push(['Tu mejor', `${nivs(j.mejor.niveles)} · ${seg(j.mejor.ms)}`]);
    if (j.record) stats.push(['Récord', `${esc(j.record.nombre)} · ${nivs(j.record.niveles)}`]);
    stats.push(['Tu puesto hoy', j.mi_pos ? `${j.mi_pos}º` : '—'], ['Jugaron hoy', String(j.jugadores_hoy || 0)]);
    const etiqueta = { jugar: 'Jugar', otro: 'Otro intento', seguir: 'Seguir', listo: 'Listo por hoy' }[st];
    return `<div class="rc-hoy"><div class="rc-kicker">Hoy · ${esc(DIAS[Math.max(0, hoy.semana.findIndex(d => d.hoy))] || '')}</div>
      <h3>${esc(j.nombre)}</h3><p>${esc(BANCO.find(b => b[0] === j.id)?.[3] || '')}</p>
      <div class="rc-tries">${barras}<span>${txtT}</span></div>
      <div class="rc-stats">${stats.map(([k, v]) => `<div class="rc-stat"><small>${k}</small><b>${v}</b></div>`).join('')}</div>
      <button class="rc-jugar" type="button" data-rc="jugar"${st === 'listo' ? ' disabled' : ''}>${etiqueta}</button></div>`;
  }

  function semana() {
    return `<div class="rc-panel"><div class="rc-ph"><h4>La semana</h4><small>El juego de cada día es sorpresa</small></div><ul class="rc-sem">${hoy.semana.map(d => {
      const fut = !d.juego && !d.hoy;
      const r = d.puntos != null ? `${d.puntos} pts${d.pos ? ` · ${d.pos}º` : ''}` : d.hoy ? 'hoy' : d.juego ? 'no jugaste' : '';
      return `<li class="${d.hoy ? 'hoy' : ''}${fut ? ' fut' : ''}"><span class="d">${esc(d.dia)}</span>${fut ? '<i class="rc-dot q"></i>' : dot(d.juego)}<span class="n">${fut ? '?' : esc(d.nombre || NOMBRE[d.juego] || '')}</span><span class="r">${r}</span></li>`;
    }).join('')}</ul></div>`;
  }

  function ranking() {
    const filas = rk.filas || [];
    const actual = rk.actual;
    const lun = new Date(rk.lunes + 'T12:00:00');
    const etiqueta = actual ? 'Esta semana' : `Semana del ${lun.toLocaleDateString('es-VE', { day: 'numeric', month: 'short' })}`;
    const cab = DIAS.map((d, i) => `<th class="${rk.filas[0]?.por_dia?.[i]?.fecha === rk.hoy ? 'hoy' : ''}">${d}</th>`).join('');
    const cuerpo = filas.map(f => `<tr class="${f.yo ? 'yo' : ''}"><td>${f.pos}</td>
      <td class="nm"><div class="rc-quien"><span class="rc-av">${f.avatar_url ? `<img src="${esc(f.avatar_url)}" alt="" loading="lazy">` : esc(ini(f.nombre))}</span>${esc(f.nombre)}${f.corona ? CORONA : ''}${f.racha > 1 ? `<span class="rc-racha-n" title="Días hábiles seguidos jugando">🔥${f.racha}</span>` : ''}${f.yo ? ' <span class="rc-yo">tú</span>' : ''}</div></td>
      ${f.por_dia.map(p => `<td class="${p.fecha === rk.hoy ? 'hoy' : ''}${p.puntos == null ? ' dim' : ''}">${p.puntos == null ? '·' : p.puntos}</td>`).join('')}<td class="tot">${f.total}</td></tr>`).join('');
    const gan = (rk.ganadores || []).map(g => `<div><b>${esc((g.nombres || []).join(' y '))}</b><span>${new Date(g.lunes + 'T12:00:00').toLocaleDateString('es-VE', { day: 'numeric', month: 'short' })} · ${g.total} pts</span></div>`).join('');
    return `<div class="rc-panel"><div class="rc-ph"><h4>${etiqueta}</h4><div class="rc-nav"><button type="button" data-rc="ant" aria-label="Semana anterior">‹</button><button type="button" data-rc="sig" aria-label="Semana siguiente"${actual ? ' disabled' : ''}>›</button></div></div>
      ${filas.length ? `<div class="rc-tabla"><table><thead><tr><th>#</th><th class="nm">Jugador</th>${cab}<th>Total</th></tr></thead><tbody>${cuerpo}</tbody></table></div>` : '<div class="rc-vacio">Nadie ha jugado esta semana todavía. Sé el primero.</div>'}
      <div class="rc-chips"><span class="rc-chip">1º <b>10</b></span><span class="rc-chip">2º <b>8</b></span><span class="rc-chip">3º <b>6</b></span><span class="rc-chip">4º <b>5</b></span><span class="rc-chip">5º <b>4</b></span><span class="rc-chip">jugó <b>2</b></span></div></div>
      ${gan ? `<div class="rc-panel"><div class="rc-ph"><h4>Ganadores recientes</h4></div><div class="rc-hist">${gan}</div></div>` : ''}`;
  }

  function banco() {
    const vistos = new Set(hoy.semana.filter(d => d.juego).map(d => d.juego));
    return `<div class="rc-panel"><div class="rc-ph"><h4>El banco de juegos</h4><small>Cada lunes se sortean 5 de 9</small></div><div class="rc-banco">${BANCO.map(([id, n, i, d]) =>
      `<div class="rc-g${vistos.has(id) ? ' sem' : ''}"><div class="rc-gt">${dot(id)}<h5>${esc(n)}</h5><small>${i} ${i === 1 ? 'intento' : 'intentos'}</small></div><p>${esc(d)}</p></div>`).join('')}</div></div>`;
  }

  function pintar() {
    const racha = hoy.racha || 0;
    raiz.innerHTML = `<div class="rc"><div class="rc-cab"><div><h2>Recreo</h2><p>Un juego corto al día, de lunes a viernes. Voluntario y sin premios en dinero: solo la corona.</p></div>
      <div class="rc-racha"><b>${racha}</b>${racha === 1 ? 'día seguido' : 'días seguidos'}</div></div>
      <div class="rc-cols"><div class="rc-col">${tarjetaHoy()}${semana()}</div><div class="rc-col">${ranking()}</div></div>${banco()}</div>`;
  }

  async function cargar(silencioso) {
    css();
    if (!montado) {
      raiz.addEventListener('click', e => {
        const b = e.target.closest('[data-rc]');
        if (!b || b.disabled) return;
        const a = b.dataset.rc;
        if (a === 'jugar') abrirJuego();
        else if (a === 'ant' || a === 'sig') verSemana(a === 'ant' ? -7 : 7);
      });
      montado = true;
    }
    if (!silencioso && !hoy) raiz.innerHTML = '<div class="rc-vacio">Cargando...</div>';
    try {
      [hoy, rk] = await Promise.all([rpc('recreo_hoy'), rpc('recreo_ranking', lunesVista ? { p_lunes: lunesVista } : {})]);
      if (rk.actual) lunesVista = null;
      pintar();
    } catch (e) {
      if (!hoy) raiz.innerHTML = '<div class="rc-vacio">No se pudo cargar el Recreo. Revisa tu conexión.</div>';
      error?.('Recreo: ' + (e.message || e));
    }
  }

  async function verSemana(dias) {
    const base = new Date((lunesVista || rk.lunes) + 'T12:00:00');
    base.setDate(base.getDate() + dias);
    lunesVista = base.toISOString().slice(0, 10);
    try { rk = await rpc('recreo_ranking', { p_lunes: lunesVista }); if (rk.actual) lunesVista = null; pintar(); } catch (e) { error?.('Recreo: ' + (e.message || e)); }
  }

  // Para la mini-tarjeta de «Hoy»: { texto, pendiente } o null si hoy no hay juego / no se pudo leer.
  async function resumen() {
    try {
      const h = await rpc('recreo_hoy');
      const j = h.juego;
      if (!j) return null;
      const st = estadoHoy(j);
      const texto = st === 'listo' ? `${j.nombre} · listo${j.mi_pos ? ` · vas ${j.mi_pos}º` : ''}` : `${j.nombre} · ${j.intentos_max > 1 ? `${j.intentos_max - j.intentos_usados} ${j.intentos_max - j.intentos_usados === 1 ? 'intento' : 'intentos'}` : 'una partida'}`;
      return { texto, pendiente: st !== 'listo', racha: h.racha || 0 };
    } catch { return null; }
  }

  return { cargar, resumen };
}
