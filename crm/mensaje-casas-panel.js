// Disponibilidad › «Pegar mensaje de casas»: el mensaje completo del grupo de WhatsApp se lee
// (mensaje-casas.js), se revisa casa por casa y se publica todo junto (RPC disp_casas_publicar).
import { leerMensajeCasas, emparejarCasas, nochesCasa, periodoCasas, claveAlias, masDias } from './mensaje-casas.js';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const dia = (f) => `${Number(f.slice(8))} ${MESES[Number(f.slice(5, 7)) - 1]}`;
const NO = 'no';

export function crearMensajeCasas({ sb, esc, okToast, errToast, esOficina, alPublicar }) {
  const $ = (id) => document.getElementById(id);
  let datos = null, texto = '', casas = [], raras = [], ultimoSeDuerme = false, ocupado = false;

  const clave = (u) => JSON.stringify([Number(u.producto_id), u.habitacion]);
  const unidadDe = (v) => datos.unidades.find((u) => clave(u) === v) || null;
  const tramos = (noches) => {
    const t = [];
    for (const f of [...noches].sort()) { const u = t.at(-1); if (u && masDias(u[1], 1) === f) u[1] = f; else t.push([f, f]); }
    return t;
  };
  const chip = ([a, b], cls = '') => `<span class="ss-disp-chip ${cls}">${a === b ? `noche del ${dia(a)}` : `${dia(a)} al ${dia(b)}`}</span>`;

  function calcular(c) {
    const p = periodoCasas(datos.hoy), n = nochesCasa(c.rangos, p.desde, p.hasta, ultimoSeDuerme), u = c.eleccion && c.eleccion !== NO ? unidadDe(c.eleccion) : null;
    const antes = new Set();
    if (u) for (const b of datos.bloqueos.filter((x) => clave(x) === clave(u))) for (let f = b.fecha_desde < p.desde ? p.desde : b.fecha_desde; f <= b.fecha_hasta && f <= p.hasta; f = masDias(f, 1)) antes.add(f);
    const libres = new Set(n.libres), cerradas = n.bloqueos.flatMap((b) => { const o = []; for (let f = b.fecha_desde; f <= b.fecha_hasta; f = masDias(f, 1)) o.push(f); return o; });
    return { ...p, ...n, u, abre: [...antes].filter((f) => libres.has(f)), cierra: cerradas.filter((f) => !antes.has(f)) };
  }
  const repetida = (c) => c.eleccion && c.eleccion !== NO && casas.some((o) => o !== c && o.eleccion === c.eleccion);

  function tarjeta(c, i) {
    const r = calcular(c), fallo = c.problemas.length > 0, rep = repetida(c);
    const [cls, est] = fallo ? ['mal', 'No se entiende: no se carga'] : rep ? ['mal', 'Casa repetida'] : !c.eleccion ? ['falta', 'Elige la casa']
      : c.eleccion === NO ? ['no', c.sinCasa ? 'No está en el CRM' : 'No se carga'] : ['ok', 'Lista'];
    const opciones = `<option value="">— elige la casa —</option>${datos.unidades.map((u) => `<option value="${esc(clave(u))}"${c.eleccion === clave(u) ? ' selected' : ''}>${esc(u.habitacion)} · ${esc(u.producto)}</option>`).join('')}<option value="${NO}"${c.eleccion === NO ? ' selected' : ''}>No cargar esta casa</option>`;
    const fin = tramos(r.libres).map(([a, b]) => b === r.hasta ? `<span class="ss-disp-chip">desde el ${dia(a)} en adelante</span>` : chip([a, b])).join('');
    const avisos = [...c.problemas, ...c.supuestos,
      ...(c.choca && !c.eleccion ? [`El mensaje trae otra línea que parece ser la misma casa.${c.sugerida ? ` ¿Esta es «${c.sugerida.habitacion}»?` : ''}`] : []),
      ...(rep ? ['Dos líneas del mensaje tienen elegida esta casa.'] : [])];
    return `<div class="mc-casa ${cls}">
      <div class="mc-cab"><b>${esc(c.nombre)}</b><small>${esc(c.seccion)}</small><span class="mc-est">${est}</span></div>
      <div class="mc-txt">${esc(c.texto)}</div>
      ${avisos.map((a) => `<div class="ss-disp-aviso"><i class="fas fa-triangle-exclamation"></i> ${esc(a)}</div>`).join('')}
      ${fallo ? '' : `<label><span class="fl">Casa en el CRM</span><select class="ei" data-mc-casa="${i}">${opciones}</select></label>
      <div class="ss-disp-sec"><h4>Noches con cupo</h4><div class="ss-disp-lista">${fin || 'Ninguna'}</div></div>`}
      ${!fallo && r.u && r.abre.length ? `<div class="ss-disp-sec"><h4>Estaban sin cupo y ahora se abren: revisa que no haya una venta</h4><div class="ss-disp-lista">${tramos(r.abre).map((t) => chip(t, 'am')).join('')}</div></div>` : ''}
      ${!fallo && r.u && r.cierra.length ? `<div class="ss-disp-sec"><h4>Se cierran</h4><div class="ss-disp-lista">${tramos(r.cierra).map((t) => chip(t, 'st')).join('')}</div></div>` : ''}
    </div>`;
  }

  const aCargar = () => casas.filter((c) => !c.problemas.length && c.eleccion && c.eleccion !== NO);
  function pintar() {
    const box = $('mc-revision'), n = aCargar().length;
    const faltan = casas.filter((c) => !c.problemas.length && (!c.eleccion || repetida(c))).length;
    box.innerHTML = `<fieldset class="mc-salida"><legend>Cuando dice «del 7 al 9», la noche del 9…</legend>
        <label><input type="radio" name="mc-salida" value="0"${ultimoSeDuerme ? '' : ' checked'}> No se vende: el 9 es la salida</label>
        <label><input type="radio" name="mc-salida" value="1"${ultimoSeDuerme ? ' checked' : ''}> Sí se vende</label></fieldset>
      ${raras.map((r) => `<div class="ss-disp-aviso"><i class="fas fa-triangle-exclamation"></i> No se entendió «${esc(r)}» y no se carga.</div>`).join('')}
      <div class="mc-lista">${casas.map(tarjeta).join('')}</div>
      <div class="mc-pie"><span>${faltan ? `Falta revisar ${faltan} casa${faltan === 1 ? '' : 's'}.` : `Lo que publiques reemplaza el cupo de esas casas del ${dia(datos.hoy)} al ${dia(periodoCasas(datos.hoy).hasta)}.`}</span>
        <button class="dbtn save" type="button" id="mc-publicar"${faltan || !n ? ' disabled' : ''}><i class="fas fa-check"></i> Publicar ${n} casa${n === 1 ? '' : 's'}</button></div>`;
  }

  async function leer() {
    texto = $('mc-texto').value.trim();
    if (!texto || ocupado) { if (!texto) errToast('Pega primero el mensaje.'); return; }
    ocupado = true;
    const { data, error } = await sb.rpc('disp_casas_datos');
    ocupado = false;
    if (error) return errToast('No se pudo leer: ' + error.message);
    datos = data;
    const l = leerMensajeCasas(texto, datos.hoy);
    raras = l.raras;
    casas = emparejarCasas(l.casas, datos.unidades, datos.alias).map((c) => ({ ...c, sinCasa: !c.unidad && !c.choca, eleccion: c.unidad ? clave(c.unidad) : c.choca ? '' : NO }));
    if (!casas.length) { $('mc-revision').innerHTML = '<div class="ss-v-error">No encontré ninguna casa con fechas en el mensaje.</div>'; return; }
    pintar();
  }

  async function publicar() {
    const btn = $('mc-publicar'), lista = aCargar();
    if (ocupado || !lista.length || btn.disabled) return;
    ocupado = true; btn.disabled = true;
    const p = periodoCasas(datos.hoy);
    const { data, error } = await sb.rpc('disp_casas_publicar', {
      p_texto: texto, p_desde: p.desde, p_hasta: p.hasta, p_origen: 'crm',
      p_casas: lista.map((c) => { const r = calcular(c); return { clave: claveAlias(c), producto_id: r.u.producto_id, habitacion: r.u.habitacion, texto: c.texto, bloqueos: r.bloqueos }; }),
      p_lineas: casas.map((c) => ({ seccion: c.seccion, nombre: c.nombre, texto: c.texto, habitacion: lista.includes(c) ? unidadDe(c.eleccion).habitacion : null })),
    });
    ocupado = false;
    if (error) { btn.disabled = false; return errToast('No se publicó nada: ' + error.message); }
    okToast(`Disponibilidad publicada en ${data.casas} casa${data.casas === 1 ? '' : 's'}.`);
    $('mc-texto').value = ''; $('mc-revision').innerHTML = ''; casas = [];
    ultimo(); alPublicar();
  }

  async function ultimo() {
    const box = $('mc-ultimo');
    if (!box) return;
    const { data, error } = await sb.rpc('disp_casas_ultimo');
    if (error || !data) { box.hidden = true; return; }
    const cuando = new Date(data.creado_en).toLocaleString('es-VE', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'America/Caracas' });
    $('mc-ultimo-meta').textContent = `· ${cuando}${data.creado_por ? ' por ' + data.creado_por : ''}`;
    const fuera = (data.lineas || []).filter((l) => !l.habitacion).length;
    $('mc-ultimo-cuerpo').innerHTML = `<div class="mc-txt">${esc(data.texto)}</div>${fuera ? `<div class="ss-disp-aviso"><i class="fas fa-circle-info"></i> ${fuera === 1 ? 'Una casa de este mensaje no se cargó' : `${fuera} casas de este mensaje no se cargaron`} en el calendario: ${esc((data.lineas || []).filter((l) => !l.habitacion).map((l) => `${l.nombre} (${l.seccion})`).join(', '))}. Míralas aquí.</div>` : ''}`;
    box.hidden = false;
  }

  function iniciar() {
    $('mc-leer')?.addEventListener('click', leer);
    $('mc-revision')?.addEventListener('change', (e) => {
      if (e.target.name === 'mc-salida') ultimoSeDuerme = e.target.value === '1';
      else if (e.target.dataset.mcCasa) casas[Number(e.target.dataset.mcCasa)].eleccion = e.target.value;
      else return;
      pintar();
    });
    $('mc-revision')?.addEventListener('click', (e) => { if (e.target.closest('#mc-publicar')) publicar(); });
  }
  function mostrar() { const b = $('mc-box'); if (b) b.style.display = esOficina() ? '' : 'none'; ultimo(); }
  return { iniciar, mostrar };
}
