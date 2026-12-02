// Medición de rendimiento en los dispositivos reales (plan de rendimiento, Fase 0).
// Script clásico que carga ANTES de app.js; app.js lo usa con `window.__rum?.…`, así que si
// falta (shell mezclado, SW viejo) la app sigue igual. Solo escribe vía la RPC registrar_rendimiento.
(function () {
  if (window.__rum) return;
  const MAX_COLA = 200, LOTE = 50, CADA_MS = 30000, PAUSA_ERROR_MS = 300000;
  const sesion = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  let cola = [], sb = null, enviando = false, pausadoHasta = 0, seccion = null, ultimoToque = -1e9, loafMin = 0, loafN = 0, nSec = 0;

  const cuerpo = (n) => (n === undefined || n === null || !isFinite(n)) ? null : Math.round(n * 10) / 10;
  function meter(tipo, nombre, v, d) {
    if (cola.length >= MAX_COLA) cola.shift();
    cola.push({ tipo, nombre, v: cuerpo(v), d: d ? Object.assign({ sec: seccion }, d) : (seccion ? { sec: seccion } : null), ts: Date.now() });
  }
  function contexto() {
    const c = navigator.connection || {};
    const mov = navigator.userAgentData ? navigator.userAgentData.mobile : /Mobi|Android/i.test(navigator.userAgent);
    return {
      w: innerWidth, h: innerHeight, dpr: devicePixelRatio, mem: navigator.deviceMemory || null, cpu: navigator.hardwareConcurrency || null,
      net: c.effectiveType || null, rtt: c.rtt || null, mov: !!mov,
      pwa: matchMedia('(display-mode: standalone)').matches, sw: !!(navigator.serviceWorker && navigator.serviceWorker.controller),
      ua: (navigator.userAgent.match(/(Chrome|Firefox|Safari|Edg)\/[\d.]+/g) || []).slice(-2).join(' ').slice(0, 60),
    };
  }

  // Marca temporal absoluta (ms desde el inicio de la navegación) + marca de performance para DevTools.
  function mark(nombre, d) {
    try { performance.mark(nombre); } catch (_) { /* sin User Timing */ }
    meter('marca', nombre.replace(/[^a-z0-9:_.\-]/gi, '-').toLowerCase(), performance.now(), d);
  }
  // Duración entre dos marcas de performance ya hechas.
  function medir(nombre, desde, hasta) {
    try {
      const m = performance.measure(nombre, desde, hasta);
      meter('medida', nombre, m.duration);
    } catch (_) { /* marca inexistente */ }
  }
  // Cronómetro simple: const t = __rum.cronometro('tabla:carga'); … t();
  function cronometro(nombre, d) {
    const t0 = performance.now();
    return () => { meter('medida', nombre, performance.now() - t0, d); };
  }
  // Ficha: t0 = último toque/tecla si fue hace < 1,5 s (toque real), si no ahora.
  function drawer(id) {
    const ahora = performance.now();
    const t0 = (ahora - ultimoToque < 1500) ? ultimoToque : ahora;
    let visibleHecho = false, datosHecho = false;
    return {
      visible() {
        if (visibleHecho) return; visibleHecho = true;
        requestAnimationFrame(() => requestAnimationFrame(() => meter('medida', 'drawer:visible', performance.now() - t0, { id })));
      },
      datos() {
        if (datosHecho) return; datosHecho = true;
        meter('medida', 'drawer:datos', performance.now() - t0, { id });
      },
    };
  }

  function observar(tipo, opciones, cb) {
    try {
      if (!PerformanceObserver.supportedEntryTypes || !PerformanceObserver.supportedEntryTypes.includes(tipo)) return;
      new PerformanceObserver((lista) => { try { lista.getEntries().forEach(cb); } catch (_) { /* nunca romper la app */ } })
        .observe(Object.assign({ type: tipo }, opciones));
    } catch (_) { /* navegador sin soporte */ }
  }

  // Frames largos: atribuye script vs estilo/layout y la función responsable.
  observar('long-animation-frame', { buffered: true }, (e) => {
    if (e.duration < 100) return;
    if (loafMin !== Math.floor(Date.now() / 60000)) { loafMin = Math.floor(Date.now() / 60000); loafN = 0; }
    if (++loafN > 10) return;
    const sc = (e.scripts || []).slice().sort((a, b) => b.duration - a.duration).slice(0, 3).map((s) => ({
      f: (s.sourceFunctionName || s.invoker || '').slice(0, 60), t: s.invokerType, ms: cuerpo(s.duration),
      pos: s.sourceCharPosition, src: (s.sourceURL || '').split('/').pop().slice(0, 30), fz: cuerpo(s.forcedStyleAndLayoutDuration),
    }));
    const finFrame = e.startTime + e.duration;
    meter('loaf', 'loaf', e.duration, {
      bloq: cuerpo(e.blockingDuration), rend: e.renderStart ? cuerpo(finFrame - e.renderStart) : null,
      est: e.styleAndLayoutStart ? cuerpo(finFrame - e.styleAndLayoutStart) : null,
      scr: cuerpo((e.scripts || []).reduce((a, s) => a + s.duration, 0)), at: cuerpo(e.startTime), s: sc,
    });
  });
  // Interacciones lentas (base del INP), umbral 100 ms.
  observar('event', { durationThreshold: 100, buffered: true }, (e) => {
    if (!e.interactionId) return;
    const t = e.target, desc = t && t.tagName ? (t.tagName.toLowerCase() + (t.id ? '#' + t.id : '') + (typeof t.className === 'string' && t.className ? '.' + t.className.trim().split(/\s+/)[0] : '')).slice(0, 60) : null;
    meter('inp', e.name, e.duration, {
      ent: cuerpo(e.processingStart - e.startTime), proc: cuerpo(e.processingEnd - e.processingStart),
      pres: cuerpo(e.startTime + e.duration - e.processingEnd), el: desc,
    });
  });
  observar('paint', { buffered: true }, (e) => { if (e.name === 'first-contentful-paint') meter('vital', 'fcp', e.startTime); });
  let lcp = 0;
  observar('largest-contentful-paint', { buffered: true }, (e) => { lcp = e.startTime; });

  addEventListener('pointerdown', () => { ultimoToque = performance.now(); }, { capture: true, passive: true });
  addEventListener('keydown', () => { ultimoToque = performance.now(); }, { capture: true, passive: true });

  function navegacion() {
    try {
      const n = performance.getEntriesByType('navigation')[0];
      if (!n) return;
      const r = performance.getEntriesByType('resource').find((x) => /\/app\.js(\?|$)/.test(x.name));
      meter('nav', 'nav', n.duration, {
        ttfb: cuerpo(n.responseStart), dcl: cuerpo(n.domContentLoadedEventEnd), load: cuerpo(n.loadEventEnd), tipo: n.type,
        appjs: r ? { ms: cuerpo(r.duration), kb: Math.round(r.transferSize / 1024), dec: Math.round(r.decodedBodySize / 1024) } : null,
        html: { kb: Math.round(n.decodedBodySize / 1024) },
      });
    } catch (_) { /* sin Navigation Timing */ }
  }
  if (document.readyState === 'complete') setTimeout(navegacion, 0); else addEventListener('load', () => setTimeout(navegacion, 0), { once: true });

  async function enviar() {
    if (enviando || !sb || !cola.length || Date.now() < pausadoHasta) return;
    enviando = true;
    const lote = cola.splice(0, LOTE);
    try {
      const { data, error } = await sb.rpc('registrar_rendimiento', { p_eventos: lote, p_ctx: contexto(), p_sesion: sesion });
      if (error || (data && data.ok === false && data.error !== 'sin sesion')) throw error || new Error(data.error);
      if (data && data.ok === false) cola = lote.concat(cola); // todavía sin sesión: se reintenta
    } catch (_) {
      pausadoHasta = Date.now() + PAUSA_ERROR_MS; // sin red o RPC ausente: no insistir, no acumular
    } finally { enviando = false; }
  }

  setInterval(enviar, CADA_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden') return;
    if (lcp) { meter('vital', 'lcp', lcp); lcp = 0; }
    enviar();
  });

  window.__rum = {
    sesion, mark, medir, cronometro, drawer,
    conectar(cliente) { sb = cliente; },
    fijarSeccion(s) { seccion = s || null; if (s && ++nSec <= 2) mark('seccion:' + String(s).replace(/[^a-z0-9_-]/gi, '')); },
    _cola: () => cola.slice(),
  };
  mark('rum:inicio');
})();
