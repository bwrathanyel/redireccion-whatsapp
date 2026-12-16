// Tooltips propios para todo el CRM. Reemplaza el globo nativo de Chrome/Android
// que sale de cualquier atributo `title`: no hay que tocar los cientos de title=
// existentes ni los que se rendericen después — todo va por delegación.
//
// - Mouse: aparece a los 380 ms; si otro acaba de cerrarse, al instante (recorrer
//   una barra de iconos se siente como en una app nativa).
// - Teclado: aparece al enfocar con :focus-visible.
// - Táctil: mantener presionado ~420 ms muestra el globo con un toque háptico; ese
//   toque largo no dispara el click ni el menú contextual del navegador.
//
// El title se quita solo mientras el globo está activo (así el nativo no sale) y se
// devuelve al cerrar: el código que lee `el.title` sigue funcionando igual.
// Excluir un elemento: atributo `data-tip-nativo`.
(() => {
  'use strict';
  const RETARDO_MOUSE = 380, RETARDO_TACTIL = 420, CALIENTE_MS = 600, VIDA_TACTIL = 2200, MARGEN = 8, SEP = 9;
  const EXCLUIR = 'iframe, input[pattern], .ssx-tira, [data-tip-nativo]';

  let globo = null, texto = null;
  let actual = null, txtActual = '', labelPuesto = false;
  let tEntrar = 0, tVida = 0, cerradoEn = 0;
  let presion = null; // { el, x, y, t, mostrado }
  let obs = null;

  const crearGlobo = () => {
    if (globo) return;
    globo = document.createElement('div');
    globo.className = 'tip-lotus';
    globo.id = 'tip-lotus';
    globo.setAttribute('role', 'tooltip');
    texto = document.createElement('span');
    globo.appendChild(texto);
    document.body.appendChild(globo);
    obs = new MutationObserver(() => {
      // el código cambió el title con el globo abierto (p. ej. «Enviar» ↔ «Grabar audio»)
      if (!actual || !actual.hasAttribute('title')) return;
      const nuevo = actual.getAttribute('title').trim();
      actual.removeAttribute('title');
      if (!nuevo) return ocultar();
      txtActual = nuevo;
      texto.textContent = nuevo;
      ubicar();
    });
  };

  const objetivo = (nodo) => {
    const el = nodo?.closest?.('[title]');
    if (!el || el === document.documentElement || el === document.body) return null;
    if (el.closest(EXCLUIR) || el instanceof SVGElement) return null;
    return el.getAttribute('title').trim() ? el : null;
  };

  // Quita el title para que el nativo no aparezca, conservando el nombre accesible.
  const tomar = (el) => {
    if (actual === el) return true;
    soltar();
    const t = el.getAttribute('title')?.trim();
    if (!t) return false;
    actual = el; txtActual = t;
    el.removeAttribute('title');
    labelPuesto = !el.hasAttribute('aria-label') && !el.textContent.trim();
    if (labelPuesto) el.setAttribute('aria-label', t);
    crearGlobo();
    obs.observe(el, { attributes: true, attributeFilter: ['title'] });
    return true;
  };

  const soltar = () => {
    if (!actual) return;
    obs?.disconnect();
    if (!actual.hasAttribute('title')) actual.setAttribute('title', txtActual);
    if (labelPuesto) actual.removeAttribute('aria-label');
    actual.removeAttribute('aria-describedby');
    actual = null; txtActual = ''; labelPuesto = false;
  };

  const ubicar = () => {
    if (!actual || !globo) return;
    const r = actual.getBoundingClientRect();
    if (!r.width && !r.height) return ocultar();
    // body lleva zoom CSS (.8–1.25 según Mi Perfil → tamaño de letra): getBoundingClientRect
    // da px de pantalla, pero left/top del globo (hijo de body) se multiplican por ese zoom.
    // Todo se calcula en px de pantalla y se divide por z al escribir.
    const z = parseFloat(getComputedStyle(document.body).zoom) || 1;
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    const w = globo.offsetWidth * z, h = globo.offsetHeight * z;
    const cx = r.left + r.width / 2;
    const x = Math.max(MARGEN, Math.min(vw - w - MARGEN, cx - w / 2));
    const arriba = r.top - h - SEP >= MARGEN || r.bottom + h + SEP > vh - MARGEN;
    globo.classList.toggle('abajo', !arriba);
    globo.style.left = `${(x / z).toFixed(1)}px`;
    globo.style.top = `${((arriba ? r.top - h - SEP : r.bottom + SEP) / z).toFixed(1)}px`;
    globo.style.setProperty('--ax', `${(Math.max(12 * z, Math.min(w - 12 * z, cx - x)) / z).toFixed(1)}px`);
  };

  const mostrar = (el) => {
    clearTimeout(tEntrar);
    if (!el.isConnected || !tomar(el)) return;
    texto.textContent = txtActual;
    el.setAttribute('aria-describedby', 'tip-lotus');
    globo.classList.remove('on');
    ubicar();
    void globo.offsetWidth; // reinicia la transición de entrada
    globo.classList.add('on');
  };

  const ocultar = () => {
    clearTimeout(tEntrar); clearTimeout(tVida);
    if (globo?.classList.contains('on')) cerradoEn = Date.now();
    globo?.classList.remove('on');
    soltar();
  };

  const programar = (el, ms) => {
    clearTimeout(tEntrar);
    if (!tomar(el)) return;
    if (ms <= 0) return mostrar(el);
    tEntrar = setTimeout(() => mostrar(el), ms);
  };

  // ---------- Mouse ----------
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    // el activo ya no tiene title: si el puntero sigue dentro, es el mismo objetivo
    const el = actual?.contains(e.target) ? actual : objetivo(e.target);
    if (el && el === actual) return; // ya visible o en espera
    if (!el) return ocultar();
    const caliente = globo?.classList.contains('on') || Date.now() - cerradoEn < CALIENTE_MS;
    programar(el, caliente ? 0 : RETARDO_MOUSE);
  }, true);

  document.addEventListener('pointerout', (e) => {
    if (e.pointerType !== 'mouse' || !actual) return;
    if (e.relatedTarget && actual.contains(e.relatedTarget)) return;
    ocultar();
  }, true);

  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return ocultar();
    // ---------- Táctil: mantener presionado ----------
    ocultar();
    if (presion) { clearTimeout(presion.t); presion.el.classList.remove('tip-presionando'); presion = null; }
    const el = objetivo(e.target);
    if (!el) return;
    // Un toque normal no toca el DOM: recién si se mantiene apretado se quita
    // el title y se prepara el globo. Antes cada toque escribía atributos/clases
    // (en <html> con selector `*`) y forzaba ~80-150 ms de estilos en el Poco.
    presion = { el, x: e.clientX, y: e.clientY, mostrado: false };
    presion.t = setTimeout(() => {
      if (!presion || !el.isConnected) return;
      if (!tomar(el)) return;
      presion.mostrado = true;
      el.classList.add('tip-presionando');
      navigator.vibrate?.(8);
      mostrar(el);
    }, RETARDO_TACTIL);
  }, { capture: true, passive: true });

  const finPresion = (e) => {
    if (!presion) return;
    const el = presion.el;
    clearTimeout(presion.t);
    el.classList.remove('tip-presionando');
    const { mostrado } = presion;
    presion = null;
    if (!mostrado) return soltar();
    tVida = setTimeout(ocultar, VIDA_TACTIL);
    if (e?.type === 'pointerup') {
      // el dedo se levantó tras un toque largo: ese click no es una acción
      const comer = (c) => { c.preventDefault(); c.stopPropagation(); };
      document.addEventListener('click', comer, { capture: true, once: true });
      setTimeout(() => document.removeEventListener('click', comer, true), 450);
    }
  };

  document.addEventListener('pointermove', (e) => {
    if (actual && !actual.isConnected) return ocultar(); // la vista se re-renderizó debajo
    if (!presion || presion.mostrado) return;
    if (Math.hypot(e.clientX - presion.x, e.clientY - presion.y) > 10) finPresion(e); // está haciendo scroll
  }, { capture: true, passive: true });
  document.addEventListener('pointerup', finPresion, true);
  document.addEventListener('pointercancel', finPresion, true);
  document.addEventListener('contextmenu', (e) => {
    if (presion || (actual && globo?.classList.contains('on') && actual.contains(e.target))) e.preventDefault();
  }, true);

  // ---------- Teclado ----------
  document.addEventListener('focusin', (e) => {
    const el = objetivo(e.target);
    if (el && e.target.matches?.(':focus-visible')) programar(el, 0);
  });
  document.addEventListener('focusout', (e) => { if (actual && actual.contains(e.target)) ocultar(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && globo?.classList.contains('on')) ocultar(); }, true);

  // ---------- Cierre por contexto ----------
  window.addEventListener('scroll', () => { if (actual && !presion) ocultar(); }, { capture: true, passive: true });
  window.addEventListener('resize', ocultar, { passive: true });
  window.addEventListener('blur', ocultar);
  document.addEventListener('visibilitychange', ocultar);
})();
