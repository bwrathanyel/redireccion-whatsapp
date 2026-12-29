// Stop Sales › «Exportar»: la disponibilidad en texto (WhatsApp) o PDF, por destino, hotel o habitación.
// Sin DOM ni red: recibe el modelo que arma ssExpModelo (app.js) y devuelve texto o dibuja el PDF.
// Quien lo recibe es un cliente u otra agencia: tres estados, sin nombrar al proveedor ni decir quién confirmó.
//
// modelo = { titulo, ns: ['AAAA-MM-DD'], actualizado: Date, destinos: [{ etiqueta, hoteles: [{ nombre, est, habs: [{ nombre, est }] }] }] }
// `est` trae un estado de Stop Sales por noche; `est: null` en un hotel que se informa solo por habitación.

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const ESTADOS = ['si', 'confirmar', 'no'];
export const ETIQUETA = { si: 'Disponible', confirmar: 'Por confirmar', no: 'Sin cupo' };
const ICONO = { si: '🟢', confirmar: '🟡', no: '🔴' };
const GRUPO = { si: 'Disponibles todas esas noches', confirmar: 'Por confirmar todas esas noches', no: 'Sin cupo en todas esas noches' };
const PUBLICO = { conf: 'si', libre: 'si', stop: 'no' };
// «Sin dato», on request y confirmación vieja son lo mismo para quien lo lee: no se puede prometer.
export const estadoPublico = (e) => PUBLICO[e] || 'confirmar';

const dia = (iso) => Number(iso.slice(8));
const mes = (iso) => MESES[Number(iso.slice(5, 7)) - 1].slice(0, 3);
export const fechaCorta = (iso) => `${dia(iso)} ${mes(iso)}`;
export const fechaLarga = (iso) => `${fechaCorta(iso)} ${iso.slice(0, 4)}`;
export const fechaTramo = (a, b) => a === b ? fechaCorta(a) : a.slice(0, 7) === b.slice(0, 7) ? `${dia(a)} al ${fechaCorta(b)}` : `${fechaCorta(a)} al ${fechaCorta(b)}`;

export function tramos(ns, est) {
  const out = [];
  ns.forEach((n, i) => {
    const e = estadoPublico(est[i]), u = out.at(-1);
    if (u && u.e === e) { u.b = n; u.j = i; } else out.push({ e, a: n, b: n, i, j: i });
  });
  return out;
}
export const uniforme = (ns, est) => { const t = tramos(ns, est); return t.length === 1 ? t[0].e : null; };
const todas = (n) => n === 1 ? 'esa noche' : `las ${n} noches`;

// [{ e, texto }] en el orden que le sirve a quien vende: primero lo que se puede ofrecer.
export function renglones(ns, est) {
  const t = tramos(ns, est);
  if (t.length === 1) return [{ e: t[0].e, texto: `${ETIQUETA[t[0].e]} ${todas(ns.length)}` }];
  return ESTADOS.map((e) => ({ e, fechas: t.filter((x) => x.e === e).map((x) => fechaTramo(x.a, x.b)).join(', ') }))
    .filter((x) => x.fechas).map((x) => ({ e: x.e, texto: `${ETIQUETA[x.e]}: ${x.fechas}` }));
}

// Hoteles con el mismo estado todo el período van en una lista; el resto, uno por uno.
export function separar(ns, hoteles) {
  const grupos = { si: [], confirmar: [], no: [] }, detalle = [];
  for (const h of hoteles) {
    const u = h.est && !h.habs.length ? uniforme(ns, h.est) : null;
    if (u && hoteles.length > 1) grupos[u].push(h.nombre); else detalle.push(h);
  }
  return { grupos, detalle };
}

export const periodo = (ns) => ns.length === 1 ? `Noche del ${fechaLarga(ns[0])}` : `Noches del ${fechaLarga(ns[0])} al ${fechaLarga(ns.at(-1))}`;
const AYUDA = 'Cada fecha es una noche: «11 al 13 ene» es entrar el 11 y salir el 14.';
const AVISO = 'El cupo puede cambiar: se confirma al reservar.';
export const cuandoTexto = (d) => new Intl.DateTimeFormat('es-VE', { timeZone: 'America/Caracas', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(d).replace(/[\u202f\u00a0]/g, ' ');

const plano = (s) => String(s ?? '').replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim();
const negrita = (s) => `*${plano(s)}*`;

export function textoDisponibilidad(m) {
  const uno = m.destinos.reduce((n, d) => n + d.hoteles.length, 0) === 1;
  const bloques = [[negrita(`Disponibilidad: ${m.titulo}`), periodo(m.ns), `Actualizado: ${cuandoTexto(m.actualizado)}`]];
  const lineas = (est) => renglones(m.ns, est).map((r) => `${ICONO[r.e]} ${r.texto}`);
  for (const d of m.destinos) {
    if (!d.hoteles.length) continue;
    if (m.destinos.length > 1) bloques.push([negrita(d.etiqueta.toUpperCase())]);
    const { grupos, detalle } = separar(m.ns, d.hoteles);
    for (const h of detalle) {
      const b = uno ? [] : [negrita(h.nombre)];
      if (h.est) b.push(...lineas(h.est));
      if (b.length) bloques.push(b);
      // Una sola habitación pedida: ya va en el título.
      for (const x of h.habs) bloques.push([...(uno ? (h.est || h.habs.length > 1 ? [negrita(x.nombre)] : []) : [`• ${plano(x.nombre)}`]), ...lineas(x.est)]);
    }
    for (const e of ESTADOS) if (grupos[e].length) bloques.push([`${ICONO[e]} ${negrita(GRUPO[e])}`, ...grupos[e].map((n) => `• ${plano(n)}`)]);
  }
  bloques.push([AYUDA, AVISO], ['Destino y Eventos Lotus 360']);
  return bloques.map((b) => b.join('\n')).join('\n\n');
}

/* ---------- PDF (carta, jsPDF + autotable; mismo membrete que el voucher) ---------- */
const COLOR = { si: [74, 172, 116], confirmar: [245, 178, 66], no: [220, 74, 74] };
const TINTE = { si: [220, 241, 228], confirmar: [253, 236, 203], no: [248, 215, 215] };
// Un tramo no se parte entre renglones («17 ene al 10 / feb»): solo se corta después de una coma o de los dos puntos.
const junto = (t) => t.replace(/(?<![,:]) /g, '\u00a0');
const X0 = 40, X1 = 572, W = X1 - X0, YMAX = 742, YSIG = 58;

export function dibujarDisponibilidad(doc, m, { F, st, logo, VCP, membrete, limpiar = (s) => s }) {
  const { ns } = m, n = ns.length;
  const font = (s, size, rgb) => { doc.setFont(F, st(s)); doc.setFontSize(size); doc.setTextColor(...rgb); };
  const hoja = () => { doc.addPage(); return YSIG; };
  const cuadro = (x, y, e, lado = 8) => { doc.setFillColor(...COLOR[e]); doc.roundedRect(x, y, lado, lado, 1.5, 1.5, 'F'); };
  const unidades = m.destinos.flatMap((d) => d.hoteles.flatMap((h) => [...(h.est ? [{ nombre: h.nombre, est: h.est }] : []), ...h.habs]));
  const hoteles = m.destinos.reduce((s, d) => s + d.hoteles.length, 0);

  membrete(doc, { F, st, logo });
  let y = 128;
  font('bold', 16, VCP.navy);
  for (const l of doc.splitTextToSize(limpiar(`Disponibilidad: ${m.titulo}`), W)) { doc.text(l, X0, y); y += 19; }
  font('medium', 9.5, VCP.gris);
  doc.text(limpiar(`${periodo(ns)}  ·  Actualizado: ${cuandoTexto(m.actualizado)}`), X0, y); y += 18;
  let x = X0;
  for (const e of ESTADOS) { cuadro(x, y - 7, e); font('semibold', 9, VCP.cuerpo); doc.text(ETIQUETA[e], x + 12, y); x += doc.getTextWidth(ETIQUETA[e]) + 28; }
  y += 14;
  font('normal', 8.5, VCP.gris); doc.text(limpiar(AYUDA), X0, y); y += 18;

  // Meses del período con el índice de su primera y última noche.
  const meses = [];
  ns.forEach((f, i) => { const k = f.slice(0, 7), u = meses.at(-1); if (u?.k === k) u.j = i; else meses.push({ k, i, j: i }); });

  const tira = (x0, y0, w, h, est) => {
    const paso = w / n;
    for (const t of tramos(ns, est)) { doc.setFillColor(...COLOR[t.e]); doc.rect(x0 + t.i * paso, y0, (t.j - t.i + 1) * paso, h, 'F'); }
    doc.setDrawColor(255, 255, 255); doc.setLineWidth(.35);
    if (paso > 3) for (let i = 1; i < n; i++) doc.line(x0 + i * paso, y0, x0 + i * paso, y0 + h);
    doc.setLineWidth(1.4);
    for (const s of meses.slice(1)) doc.line(x0 + s.i * paso, y0, x0 + s.i * paso, y0 + h);
  };
  const eje = (x0, y0, w) => {
    const paso = w / n;
    for (const s of meses) {
      const nombre = MESES[+s.k.slice(5) - 1].replace(/^./, (l) => l.toUpperCase()), libre = (s.j - s.i + 1) * paso;
      font('semibold', 7.5, [255, 255, 255]);
      const t = [nombre, nombre.slice(0, 3)].find((v) => doc.getTextWidth(v) <= libre - 2);
      if (t) doc.text(t, x0 + s.i * paso, y0 + 10);
    }
    if (paso < 1.9) return;
    font('normal', 6.5, [203, 213, 225]);
    let hasta = -1;
    ns.forEach((f, i) => {
      // Hoy y cada lunes; si las celdas son anchas, todos los días.
      const marca = !i || paso >= 14 || new Date(f + 'T12:00:00Z').getUTCDay() === 1, px = x0 + i * paso;
      if (!marca || px < hasta || px + 7 > x0 + w) return;
      doc.text(String(dia(f)), px, y0 + 20); hasta = px + 14;
    });
  };

  const tabla = (filas, cabecera) => {
    const anchoTira = 210;
    doc.autoTable({
      startY: y, theme: 'plain', margin: { left: X0, right: 612 - X1, top: YSIG, bottom: 792 - YMAX }, tableWidth: W, rowPageBreak: 'avoid', showHead: 'everyPage',
      styles: { font: F, fontStyle: st('normal'), fontSize: 8.2, textColor: VCP.cuerpo, cellPadding: { top: 4, bottom: 4, left: 7, right: 7 }, valign: 'middle', lineColor: VCP.linea, lineWidth: { bottom: .6 } },
      headStyles: { fillColor: VCP.navy, textColor: 255, fontStyle: st('semibold'), fontSize: 8, minCellHeight: 26, lineWidth: 0 },
      columnStyles: { 0: { cellWidth: 138, fontStyle: st('semibold'), textColor: VCP.navy }, 1: { cellWidth: anchoTira }, 2: { cellWidth: W - 138 - anchoTira } },
      head: [[cabecera, '', 'Fechas']],
      body: filas.map((f) => [
        { content: limpiar(f.nombre), styles: f.sub ? { fontStyle: st('medium'), textColor: VCP.gris, cellPadding: { top: 4, bottom: 4, left: 18, right: 7 } } : {} },
        '', f.est ? renglones(ns, f.est).map((r) => junto(limpiar(r.texto))).join('\n') : 'Se informa por habitación:']),
      didDrawCell: (d) => {
        if (d.column.index !== 1) return;
        const { x: cx, y: cy, width, height } = d.cell;
        if (d.section === 'head') return eje(cx + 7, cy, width - 14);
        const est = filas[d.row.index]?.est;
        if (est) tira(cx + 7, cy + height / 2 - 5.5, width - 14, 11, est);
      },
    });
    y = doc.lastAutoTable.finalY + 16;
  };

  const lista = (e, nombres) => {
    if (y > YMAX - 50) y = hoja();
    cuadro(X0, y - 7, e); font('semibold', 9.5, VCP.navy); doc.text(`${GRUPO[e]} (${nombres.length})`, X0 + 13, y);
    const filas = Math.ceil(nombres.length / 3);
    doc.autoTable({
      startY: y + 5, theme: 'plain', margin: { left: X0 + 6, right: 612 - X1, top: YSIG, bottom: 792 - YMAX }, rowPageBreak: 'avoid',
      styles: { font: F, fontStyle: st('normal'), fontSize: 8.4, textColor: VCP.cuerpo, cellPadding: { top: 2.6, bottom: 2.6, left: 7, right: 6 } },
      columnStyles: { 0: { cellWidth: (W - 6) / 3 }, 1: { cellWidth: (W - 6) / 3 }, 2: { cellWidth: (W - 6) / 3 } },
      body: Array.from({ length: filas }, (_, i) => [0, 1, 2].map((c) => limpiar(nombres[i + c * filas] || ''))),
    });
    y = doc.lastAutoTable.finalY + 18;
  };

  const calendario = (est) => {
    const ancho = 164, hueco = (W - 3 * ancho) / 2, cw = ancho / 7, ch = 19, alto = 30 + 6 * ch + 12;
    meses.forEach((s, k) => {
      if (k % 3 === 0 && k) y += alto;
      if (k % 3 === 0 && y + alto > YMAX) y = hoja();
      const bx = X0 + (k % 3) * (ancho + hueco), [a, mm] = s.k.split('-').map(Number);
      font('semibold', 10, VCP.navy); doc.text(`${MESES[mm - 1].replace(/^./, (l) => l.toUpperCase())} ${a}`, bx, y + 8);
      font('semibold', 7, VCP.gris); ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach((l, i) => doc.text(l, bx + (i + .5) * cw, y + 22, { align: 'center' }));
      const offset = (new Date(Date.UTC(a, mm - 1, 1)).getUTCDay() + 6) % 7, dias = new Date(Date.UTC(a, mm, 0)).getUTCDate();
      for (let d = 1; d <= dias; d++) {
        const i = ns.indexOf(`${s.k}-${String(d).padStart(2, '0')}`), pos = offset + d - 1, px = bx + (pos % 7) * cw, py = y + 27 + Math.floor(pos / 7) * ch;
        const e = i < 0 ? null : estadoPublico(est[i]);
        if (e) { doc.setFillColor(...TINTE[e]); doc.roundedRect(px + 1, py + 1, cw - 2, ch - 2, 2.5, 2.5, 'F'); }
        font(e ? 'semibold' : 'normal', 8.4, e === 'no' ? COLOR.no : e ? VCP.navy : [180, 188, 200]);
        doc.text(String(d), px + cw / 2, py + ch / 2 + 3, { align: 'center' });
        // Tachado: «sin cupo» se distingue también impreso en blanco y negro.
        if (e === 'no') { doc.setDrawColor(...COLOR.no); doc.setLineWidth(.9); doc.line(px + 5, py + ch - 5, px + cw - 5, py + 5); }
        if (e === 'confirmar') { doc.setFillColor(...COLOR.confirmar); doc.circle(px + cw - 5, py + 5, 1.4, 'F'); }
      }
    });
    y += alto + 6;
    for (const r of renglones(ns, est)) {
      font('normal', 9.5, VCP.cuerpo);
      const ls = doc.splitTextToSize(junto(limpiar(r.texto)), W - 14);
      if (y + ls.length * 13 > YMAX) y = hoja();
      cuadro(X0, y - 7, r.e); font('normal', 9.5, VCP.cuerpo); doc.text(ls, X0 + 14, y, { lineHeightFactor: 1.35 }); y += ls.length * 13 + 5;
    }
  };

  if (unidades.length === 1) calendario(unidades[0].est);
  else for (const d of m.destinos) {
    if (!d.hoteles.length) continue;
    const { grupos, detalle } = separar(ns, d.hoteles);
    if (m.destinos.length > 1) {
      if (y > YMAX - 110) y = hoja();
      font('bold', 12.5, VCP.navy); doc.text(limpiar(d.etiqueta), X0, y + 4);
      doc.setDrawColor(...VCP.ambar); doc.setLineWidth(1.6); doc.line(X0, y + 10, X0 + 28, y + 10); y += 20;
    }
    const filas = hoteles === 1
      ? [...(d.hoteles[0].est ? [{ nombre: 'General', est: d.hoteles[0].est }] : []), ...d.hoteles[0].habs]
      : detalle.flatMap((h) => [{ nombre: h.nombre, est: h.est }, ...h.habs.map((r) => ({ ...r, sub: true }))]);
    if (filas.length) { if (y > YMAX - 80) y = hoja(); tabla(filas, hoteles === 1 ? 'Habitación' : 'Alojamiento'); }
    for (const e of ESTADOS) if (grupos[e].length) lista(e, grupos[e]);
  }

  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    if (p > 1) {
      font('semibold', 8.5, VCP.navy); doc.text(doc.splitTextToSize(limpiar(`Disponibilidad: ${m.titulo}`), W - 180)[0], X0, 36);
      font('normal', 8, VCP.gris); doc.text(limpiar(periodo(ns)), X1, 36, { align: 'right' });
      doc.setDrawColor(...VCP.linea); doc.setLineWidth(.8); doc.line(X0, 43, X1, 43);
    }
    font('normal', 7.8, VCP.gris);
    doc.text(limpiar(`Destino y Eventos Lotus 360  ·  ${AVISO}`), X0, 768); doc.text(`Página ${p} de ${total}`, X1, 768, { align: 'right' });
  }
  return doc;
}
