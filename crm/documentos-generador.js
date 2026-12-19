// Corporativo › Redactar documentos (2026-12-11): genera PDFs con el membrete de la
// empresa a partir de plantillas (alianza, propuesta comercial, reserva, autorización
// y carta). Reutiliza el motor de PDF del CRM (jsPDF + Poppins + vcpMembrete) y el
// mismo visor/entrega de los demás documentos. No guarda historial: generar, ver y compartir.
const CSS = `
.dg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px}
.dg-card{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:14px;background:var(--panel);overflow:hidden;transition:border-color .16s,box-shadow .16s,transform .16s}
.dg-card:hover,.dg-card:focus-within{border-color:var(--accent);box-shadow:0 8px 22px rgba(0,0,0,.12);transform:translateY(-1px)}
.dg-card-btn{display:flex;align-items:center;gap:13px;width:100%;min-height:84px;padding:13px;border:0;background:transparent;color:var(--txt);font:inherit;text-align:left;cursor:pointer}
.dg-card-btn:hover{background:color-mix(in srgb,var(--txt) 4%,transparent)}
.dg-card-btn:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.dg-ejemplo{display:flex;align-items:center;gap:7px;width:100%;min-height:38px;padding:0 13px;border:0;border-top:1px solid var(--line);background:transparent;color:var(--muted);font:inherit;font-size:11.5px;font-weight:700;cursor:pointer;text-align:left}
.dg-ejemplo:hover{background:var(--accent-soft);color:var(--accent-ink)}
.dg-ejemplo-form{margin-left:auto;align-self:center;width:auto;min-height:40px;padding:0 12px;border:1px solid var(--line2);border-radius:10px;background:var(--panel-solid);color:var(--txt)}
.dg-ico{flex:0 0 44px;height:44px;border-radius:12px;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent-ink);font-size:17px}
.dg-card-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.dg-card-t b{font-size:13.5px}
.dg-card-t small{font-size:11.5px;color:var(--muted);line-height:1.35}
.dg-flecha{color:var(--muted);flex:0 0 auto}
.dg-form-cab{display:flex;align-items:flex-start;gap:14px;margin:0 0 14px}
.dg-volver{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 12px;border:1px solid var(--line2);border-radius:10px;background:transparent;color:var(--muted);font:inherit;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}
.dg-volver:hover{color:var(--txt);border-color:var(--muted2)}
.dg-form-cab h3{margin:0;font-size:15px}
.dg-form{display:grid;grid-template-columns:1fr 1fr;gap:12px;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px}
.dg-campo{display:flex;flex-direction:column;gap:5px;min-width:0}
.dg-campo.ancho{grid-column:1/-1}
.dg-lbl{font-size:11.5px;font-weight:700;color:var(--muted);letter-spacing:.02em}
.dg-lbl b{color:var(--danger)}
.dg-in{width:100%;min-height:42px;padding:9px 11px;border:1px solid var(--line2);border-radius:10px;background:var(--panel-solid);color:var(--txt);font:inherit;font-size:13px;transition:border-color .16s,box-shadow .16s}
.dg-in:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
textarea.dg-in{resize:vertical;line-height:1.5}
.dg-acciones{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.dg-btn{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border:1px solid var(--line2);border-radius:10px;background:var(--panel-solid);color:var(--txt);font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.dg-btn:hover{border-color:var(--muted2)}
.dg-btn.pri{background:linear-gradient(135deg,var(--accent),var(--accent-deep));color:#fff;border-color:transparent;box-shadow:0 8px 18px rgba(255,145,0,.2)}
.dg-btn:disabled{opacity:.6;cursor:default}
@media (max-width:700px){.dg-form{grid-template-columns:1fr}.dg-form-cab{flex-wrap:wrap}}
`;

const EMPRESA = {
  nombre: 'DESTINO Y EVENTOS LOTUS 360',
  rif: 'J-41293558-5',
  telefono: '0241-5144470 · 0424-4634041',
  correo: 'Destinoyeventoslotus360@gmail.com',
  web: 'destinoyeventoslotus360.com',
};

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const PLANTILLAS = [
  {
    id: 'alianza', nombre: 'Propuesta de alianza', icono: 'fa-handshake',
    descripcion: 'Para proponer una alianza estratégica a otra empresa, marca o creador.',
    titulo: 'PROPUESTA DE ALIANZA ESTRATÉGICA',
    ejemplo: {
      destinatario: 'María Pérez', empresa: 'Viajes Caribe C.A.', cargo: 'Gerente de Alianzas · +58 412 555 0101',
      asunto: 'Alianza para la promoción de destinos',
      cuerpo: 'Reciba un cordial saludo de parte de Destino y Eventos Lotus 360. Admiramos el trabajo que realiza Viajes Caribe C.A. y creemos que podemos construir juntos una alianza que beneficie a ambos clientes. Nuestra agencia cuenta con una comunidad de más de 900 mil seguidores y una operación consolidada en Los Roques, Margarita y la costa venezolana.',
      beneficios: 'Visibilidad de su marca en nuestras redes y campañas.\nTarifas preferenciales para sus clientes.\nAtención personalizada de nuestro equipo de reservas.\nContenido conjunto para promocionar destinos.',
      condiciones: 'La alianza se formalizará con un acuerdo escrito. Cada parte conserva su autonomía comercial y sus políticas de precios.',
      vigencia: '30 días desde la fecha', firma: 'Bwrathanyel Quintero', cargo_firma: 'Director de Operaciones',
    },
    campos: [
      { k: 'destinatario', t: 'Nombre del destinatario', req: true, ph: 'Ej.: María Pérez' },
      { k: 'empresa', t: 'Empresa o marca', ph: 'Ej.: Viajes Caribe C.A.' },
      { k: 'cargo', t: 'Cargo o contacto', ph: 'Ej.: Gerente de alianzas · +58 412 000 0000' },
      { k: 'asunto', t: 'Asunto', req: true, ph: 'Ej.: Alianza para la promoción de destinos' },
      { k: 'cuerpo', t: 'Texto de la propuesta', tipo: 'area', filas: 6, ancho: true, req: true, ph: 'Explica el motivo de la alianza y qué buscan construir juntos.' },
      { k: 'beneficios', t: 'Beneficios propuestos (uno por línea)', tipo: 'area', filas: 5, ancho: true, ph: 'Visibilidad en nuestras redes\nTarifas preferenciales para sus clientes' },
      { k: 'condiciones', t: 'Condiciones', tipo: 'area', filas: 3, ancho: true },
      { k: 'vigencia', t: 'Vigencia de la propuesta', ph: 'Ej.: 30 días desde la fecha' },
      { k: 'firma', t: 'Nombre de quien firma', req: true },
      { k: 'cargo_firma', t: 'Cargo de quien firma', ph: 'Ej.: Directora de Alianzas' },
    ],
  },
  {
    id: 'comercial', nombre: 'Propuesta comercial', icono: 'fa-file-invoice-dollar',
    descripcion: 'Cotización formal de servicios turísticos para una empresa.',
    titulo: 'PROPUESTA COMERCIAL',
    ejemplo: {
      empresa: 'Corporación Andes C.A.', rif: 'J-30123456-7', contacto: 'Luis Rueda · Gerente de Compras · +58 414 555 0202',
      asunto: 'Propuesta de viaje corporativo a Los Roques',
      servicios: 'Hospedaje 4 noches en posada con desayuno y cena.\nTraslados aeropuerto–hotel–aeropuerto.\nExcursión a Cayo de Agua para 12 personas.\nSeguro de asistencia en viaje.',
      monto: 'USD 4.500,00', forma_pago: '50% al confirmar y 50% 15 días antes del viaje.', vigencia: '15 días desde la fecha',
      condiciones: 'Tarifas sujetas a disponibilidad al momento de la confirmación. No incluye gastos personales.',
      firma: 'Bwrathanyel Quintero', cargo_firma: 'Director de Operaciones',
    },
    campos: [
      { k: 'empresa', t: 'Empresa / institución', req: true },
      { k: 'rif', t: 'RIF de la empresa' },
      { k: 'contacto', t: 'Contacto', ph: 'Nombre, cargo y teléfono' },
      { k: 'asunto', t: 'Asunto', req: true, ph: 'Ej.: Propuesta de viaje corporativo' },
      { k: 'servicios', t: 'Servicios ofrecidos (uno por línea)', tipo: 'area', filas: 6, ancho: true, req: true, ph: 'Hospedaje en hotel 5 estrellas\nTraslados aeropuerto–hotel' },
      { k: 'monto', t: 'Monto total', ph: 'Ej.: USD 4.500,00' },
      { k: 'forma_pago', t: 'Forma de pago' },
      { k: 'vigencia', t: 'Vigencia de la cotización' },
      { k: 'condiciones', t: 'Condiciones', tipo: 'area', filas: 3, ancho: true },
      { k: 'firma', t: 'Nombre de quien firma', req: true },
      { k: 'cargo_firma', t: 'Cargo de quien firma' },
    ],
  },
  {
    id: 'reserva', nombre: 'Confirmación de reserva', icono: 'fa-hotel',
    descripcion: 'Confirma al cliente los servicios, fechas y montos de su reserva.',
    titulo: 'CONFIRMACIÓN DE RESERVA',
    ejemplo: {
      cliente: 'Ana Martínez', documento: 'V-18.765.432', telefono: '+58 412 555 0303', reserva: 'R-000512',
      destino: 'Los Roques · Posada Lagunita', fechas: 'del 08 al 12 de enero de 2027', pax: '2 adultos y 1 niño',
      servicios: 'Hospedaje 4 noches en habitación doble.\nDesayuno y cena incluidos.\nTraslado aeropuerto–posada–aeropuerto.\nExcursión a Cayo de Agua.',
      monto: 'USD 1.850,00', forma_pago: 'Abono de USD 925,00 recibido; saldo al check-in.', asesor: 'Bwrathanyel Quintero',
      firma: 'Bwrathanyel Quintero', cargo_firma: 'Director de Operaciones',
    },
    campos: [
      { k: 'cliente', t: 'Nombre del cliente', req: true },
      { k: 'documento', t: 'Documento de identidad' },
      { k: 'telefono', t: 'Teléfono' },
      { k: 'reserva', t: 'N° de reserva o localizador' },
      { k: 'destino', t: 'Destino', req: true },
      { k: 'fechas', t: 'Fechas del viaje', req: true, ph: 'Ej.: del 08 al 12 de enero de 2027' },
      { k: 'pax', t: 'Pasajeros', ph: 'Ej.: 2 adultos y 1 niño' },
      { k: 'servicios', t: 'Servicios incluidos (uno por línea)', tipo: 'area', filas: 5, ancho: true },
      { k: 'monto', t: 'Monto total' },
      { k: 'forma_pago', t: 'Forma de pago' },
      { k: 'asesor', t: 'Asesor(a) que atiende' },
    ],
  },
  {
    id: 'autorizacion', nombre: 'Carta de autorización', icono: 'fa-file-signature',
    descripcion: 'Autoriza a una persona a gestionar o recibir algo en nombre propio.',
    titulo: 'CARTA DE AUTORIZACIÓN',
    ejemplo: {
      autorizante: 'Bwrathanyel Quintero', doc_autorizante: 'V-15.123.456', autorizado: 'Carlos Méndez', doc_autorizado: 'V-19.876.543',
      motivo: 'Retirar en nuestra oficina los documentos de reserva y los vouchers del paquete R-000512, así como realizar los trámites de confirmación con los proveedores.',
      vigencia: 'Hasta el 31 de enero de 2027',
      observaciones: 'La persona autorizada debe presentar su cédula de identidad al momento de retirar los documentos.',
      firma: 'Bwrathanyel Quintero', cargo_firma: 'Director de Operaciones',
    },
    campos: [
      { k: 'autorizante', t: 'Quién autoriza', req: true },
      { k: 'doc_autorizante', t: 'Documento de quien autoriza' },
      { k: 'autorizado', t: 'Quién recibe la autorización', req: true },
      { k: 'doc_autorizado', t: 'Documento del autorizado' },
      { k: 'motivo', t: 'Motivo de la autorización', tipo: 'area', filas: 5, ancho: true, req: true },
      { k: 'vigencia', t: 'Vigencia' },
      { k: 'observaciones', t: 'Observaciones', tipo: 'area', filas: 3, ancho: true },
      { k: 'firma', t: 'Nombre de quien firma', req: true },
      { k: 'cargo_firma', t: 'Cargo de quien firma' },
    ],
  },
  {
    id: 'carta', nombre: 'Carta genérica', icono: 'fa-envelope-open-text',
    descripcion: 'Una carta formal con membrete para cualquier comunicación.',
    titulo: 'CARTA',
    ejemplo: {
      destinatario: 'Señores Hotel Lagunita', cargo: 'Departamento de Reservas', asunto: 'Solicitud de confirmación de disponibilidad',
      cuerpo: 'Por medio de la presente solicitamos la confirmación de disponibilidad para el grupo de 12 personas que viajará a Los Roques entre el 08 y el 12 de enero de 2027.\n\nAgradecemos indicarnos las tarifas aplicables, la política de cancelación y los datos para realizar el depósito.\n\nQuedamos atentos a su respuesta.',
      firma: 'Bwrathanyel Quintero', cargo_firma: 'Director de Operaciones',
    },
    campos: [
      { k: 'destinatario', t: 'Destinatario', req: true },
      { k: 'cargo', t: 'Cargo o empresa' },
      { k: 'asunto', t: 'Asunto', req: true },
      { k: 'cuerpo', t: 'Cuerpo de la carta', tipo: 'area', filas: 9, ancho: true, req: true },
      { k: 'firma', t: 'Nombre de quien firma', req: true },
      { k: 'cargo_firma', t: 'Cargo de quien firma' },
    ],
  },
];

export function crearDocumentosGenerador({ raiz, esc, ok, error, librerias, fuentes, membrete, logo, entregar, limpiarTexto }) {
  const P = { navy: [15, 23, 42], naranja: [234, 118, 22], ambarOsc: [180, 83, 9], gris: [100, 116, 139], linea: [226, 232, 240], cuerpo: [30, 41, 59] };
  const X0 = 40, X1 = 572, W = X1 - X0, LIMITE = 728;
  let montado = false, actual = null;
  const valores = {};
  const $ = sel => raiz.querySelector(sel);

  const fechaCaracas = () => {
    const f = new Date(Date.now() - 4 * 3600e3);
    return `Caracas, ${f.getUTCDate()} de ${MESES[f.getUTCMonth()]} de ${f.getUTCFullYear()}`;
  };
  const limpio = s => (limpiarTexto ? limpiarTexto(String(s ?? '').replace(/\r\n/g, '\n')) : String(s ?? '').replace(/\r\n/g, '\n')).replace(/\n{3,}/g, '\n\n').trim();
  const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, ' ').trim();

  function css() {
    if (document.getElementById('dg-css')) return;
    const st = document.createElement('style'); st.id = 'dg-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  function marco() {
    raiz.innerHTML = `
      <div class="pvc-cab"><div><h2>Redactar documentos</h2>
        <div class="ria-sub">Propuestas, cartas y confirmaciones con el membrete de la empresa. Elige una plantilla, completa los datos y descarga o comparte el PDF.</div></div></div>
      <div id="dg-panel"></div>`;
    raiz.addEventListener('click', clic);
    raiz.addEventListener('input', e => {
      const el = e.target.closest('[data-campo]');
      if (el) valores[el.dataset.campo] = el.value;
    });
    pintarTarjetas();
  }

  function pintarTarjetas() {
    actual = null;
    const panel = $('#dg-panel');
    if (!panel) return;
    panel.innerHTML = `<div class="dg-grid">${PLANTILLAS.map(p => `
      <div class="dg-card">
        <button class="dg-card-btn" type="button" data-dg="${p.id}">
          <span class="dg-ico"><i class="fas ${p.icono}"></i></span>
          <span class="dg-card-t"><b>${esc(p.nombre)}</b><small>${esc(p.descripcion)}</small></span>
          <i class="fas fa-arrow-right dg-flecha"></i>
        </button>
        <button class="dg-ejemplo" type="button" data-dg-ejemplo="${p.id}"><i class="fas fa-eye"></i> Ver ejemplo</button>
      </div>`).join('')}</div>`;
  }

  function campoHtml(c) {
    const v = esc(valores[c.k] || '');
    const req = c.req ? 'required' : '';
    const control = c.tipo === 'area'
      ? `<textarea class="dg-in" data-campo="${esc(c.k)}" rows="${c.filas || 4}" placeholder="${esc(c.ph || '')}" aria-label="${esc(c.t)}" ${req}>${v}</textarea>`
      : `<input class="dg-in" type="text" data-campo="${esc(c.k)}" value="${v}" placeholder="${esc(c.ph || '')}" aria-label="${esc(c.t)}" ${req}>`;
    return `<label class="dg-campo${c.ancho ? ' ancho' : ''}"><span class="dg-lbl">${esc(c.t)}${c.req ? ' <b>*</b>' : ''}</span>${control}</label>`;
  }

  function abrirPlantilla(id) {
    const p = PLANTILLAS.find(x => x.id === id);
    if (!p) return;
    actual = id;
    for (const k of Object.keys(valores)) delete valores[k];
    const panel = $('#dg-panel');
    panel.innerHTML = `
      <div class="dg-form-cab">
        <button class="dg-volver" type="button" data-dg-volver><i class="fas fa-arrow-left"></i> Plantillas</button>
        <div><h3><i class="fas ${p.icono}"></i> ${esc(p.nombre)}</h3><div class="ria-sub">${esc(p.descripcion)}</div></div>
        <button class="dg-ejemplo dg-ejemplo-form" type="button" data-dg-ejemplo="${p.id}"><i class="fas fa-eye"></i> Ver ejemplo</button>
      </div>
      <div class="dg-form">${p.campos.map(campoHtml).join('')}</div>
      <div class="dg-acciones">
        <button class="dg-btn pri" type="button" data-dg-generar><i class="fas fa-file-pdf"></i> Generar PDF</button>
        <button class="dg-btn" type="button" data-dg-limpiar><i class="fas fa-eraser"></i> Limpiar</button>
      </div>`;
    panel.querySelector('[data-campo]')?.focus();
  }

  function clic(e) {
    const b = e.target.closest('[data-dg],[data-dg-ejemplo],[data-dg-volver],[data-dg-generar],[data-dg-limpiar]');
    if (!b) return;
    if (b.dataset.dg) abrirPlantilla(b.dataset.dg);
    else if (b.dataset.dgEjemplo) verEjemplo(b.dataset.dgEjemplo);
    else if (b.hasAttribute('data-dg-volver')) pintarTarjetas();
    else if (b.hasAttribute('data-dg-generar')) generar();
    else if (b.hasAttribute('data-dg-limpiar')) {
      for (const k of Object.keys(valores)) delete valores[k];
      raiz.querySelectorAll('#dg-panel [data-campo]').forEach(el => { el.value = ''; });
      raiz.querySelector('#dg-panel [data-campo]')?.focus();
    }
  }

  async function renderPdf(t, d) {
    await librerias();
    const { jsPDF } = window.jspdf;
    let fs = [], F = 'helvetica', st = s => (s === 'normal' || s === 'medium' ? 'normal' : 'bold');
    try { fs = await fuentes(); F = 'Poppins'; st = s => s; } catch (_e) { /* sin Poppins sale en Helvetica */ }
    const doc = new jsPDF({ unit: 'pt', format: 'letter', compress: true });
    fs.forEach(([a, e, b]) => { doc.addFileToVFS(a, b); doc.addFont(a, 'Poppins', e); });
    let logoData = null;
    try { const l = await logo(); if (String(l).startsWith('data:image/png')) logoData = l; } catch (_e) { /* sin logo el membrete igual sale */ }
    doc.setProperties({ title: t.nombre, author: EMPRESA.nombre, creator: 'CRM Lotus 360' });
    dibujar(doc, t, d, { F, st, logo: logoData });
    return doc.output('blob');
  }

  async function generar() {
    const t = PLANTILLAS.find(p => p.id === actual);
    if (!t) return;
    const d = {};
    raiz.querySelectorAll('#dg-panel [data-campo]').forEach(el => { d[el.dataset.campo] = el.value.trim(); });
    const falta = t.campos.filter(c => c.req && !d[c.k]);
    if (falta.length) { error(`Completa: ${falta.map(c => c.t).join(', ')}`); raiz.querySelector(`#dg-panel [data-campo="${falta[0].k}"]`)?.focus(); return; }
    const btn = raiz.querySelector('[data-dg-generar]');
    const antes = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generando…'; }
    try {
      await entregar(await renderPdf(t, d), nombreArchivo(t, d));
      ok('Documento generado');
    } catch (e) {
      error('No se pudo generar el documento' + (e?.message ? `: ${e.message}` : ''));
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = antes; }
    }
  }

  let ejemploCargando = false;
  async function verEjemplo(id) {
    const t = PLANTILLAS.find(p => p.id === id);
    if (!t || !t.ejemplo || ejemploCargando) return;
    ejemploCargando = true;
    try {
      await entregar(await renderPdf(t, t.ejemplo), `Ejemplo - ${slug(t.nombre)}.pdf`);
    } catch (e) {
      error('No se pudo abrir el ejemplo' + (e?.message ? `: ${e.message}` : ''));
    } finally {
      ejemploCargando = false;
    }
  }

  function nombreArchivo(t, d) {
    const quien = d.cliente || d.empresa || d.destinatario || d.autorizado || '';
    const fecha = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);
    return `Lotus360 - ${slug(t.nombre)}${quien ? ' - ' + slug(quien) : ''} - ${fecha}.pdf`;
  }

  function dibujar(doc, t, d, ctx) {
    const { F, st } = ctx;
    let y = 124;
    const font = (s, size, rgb) => { doc.setFont(F, st(s)); doc.setFontSize(size); doc.setTextColor(...rgb); };
    const nuevaPagina = () => {
      doc.addPage('letter', 'portrait');
      doc.setFillColor(...P.naranja); doc.rect(0, 0, 612, 3, 'F');
      font('bold', 9, P.navy); doc.text(EMPRESA.nombre, X0, 34);
      font('normal', 7.4, P.gris); doc.text(`RIF ${EMPRESA.rif}`, X1, 34, { align: 'right' });
      doc.setDrawColor(...P.linea); doc.setLineWidth(.6); doc.line(X0, 42, X1, 42);
      y = 58;
    };
    const salto = n => { if (y + n > LIMITE) nuevaPagina(); };

    const parrafo = (txt, o = {}) => {
      const texto = limpio(txt);
      if (!texto) return;
      const size = o.size || 9.6, lh = o.lh || 14.6, x = o.x || X0, w = o.w || W, estilo = o.bold ? 'bold' : 'normal';
      const bloques = texto.split('\n');
      for (const b of bloques) {
        if (!b.trim()) { y += lh * .55; continue; }
        font(estilo, size, o.color || P.cuerpo);
        const lineas = doc.splitTextToSize(b, w);
        for (const ln of lineas) {
          if (y + lh > LIMITE) { nuevaPagina(); font(estilo, size, o.color || P.cuerpo); }
          doc.text(ln, x, y);
          y += lh;
        }
      }
      y += o.gap ?? 9;
    };

    const tituloSeccion = texto => {
      if (!texto) return;
      salto(27);
      font('bold', 8.4, P.ambarOsc);
      doc.text(String(texto).toUpperCase(), X0, y, { charSpace: 1.1 });
      y += 6;
      doc.setDrawColor(...P.linea); doc.setLineWidth(.8); doc.line(X0, y, X1, y);
      y += 14;
    };

    const lista = (titulo, txt) => {
      const items = limpio(txt).split('\n').map(s => s.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
      if (!items.length) return;
      tituloSeccion(titulo);
      for (const item of items) {
        font('normal', 9.6, P.cuerpo);
        const lineas = doc.splitTextToSize(item, W - 16);
        lineas.forEach((ln, i) => {
          if (y + 14.2 > LIMITE) nuevaPagina();
          font('normal', 9.6, P.cuerpo);
          if (i === 0) { doc.setFillColor(...P.naranja); doc.circle(X0 + 3.4, y - 3, 2.4, 'F'); }
          doc.text(ln, X0 + 16, y);
          y += 14.2;
        });
        y += 3;
      }
      y += 8;
    };

    const fila = (etiqueta, valor) => {
      const et = String(etiqueta || '').toUpperCase();
      font('semibold', 8.2, P.gris); const etL = doc.splitTextToSize(et, 150);
      font('normal', 9.4, P.cuerpo); const vaL = doc.splitTextToSize(limpio(valor) || '—', W - 158);
      const alto = Math.max(etL.length, vaL.length) * 13 + 7;
      salto(alto);
      const y0 = y;
      font('semibold', 8.2, P.gris); etL.forEach((l, i) => doc.text(l, X0, y0 + i * 13));
      font('normal', 9.4, P.cuerpo); vaL.forEach((l, i) => doc.text(l, X0 + 158, y0 + i * 13));
      y = y0 + alto;
    };

    const destinatario = (nombre, extras) => {
      const filas = [[nombre, true], ...(extras || []).filter(Boolean).map(e => [e, false])];
      for (const [txt, bold] of filas) {
        if (!limpio(txt)) continue;
        font(bold ? 'bold' : 'normal', bold ? 10.5 : 9.6, bold ? P.navy : P.cuerpo);
        const ls = doc.splitTextToSize(limpio(txt), W);
        for (const l of ls) { salto(14); font(bold ? 'bold' : 'normal', bold ? 10.5 : 9.6, bold ? P.navy : P.cuerpo); doc.text(l, X0, y); y += 14; }
      }
      y += 10;
    };

    const asunto = txt => {
      if (!limpio(txt)) return;
      salto(16);
      font('bold', 9.6, P.navy);
      const ls = doc.splitTextToSize(`Asunto: ${limpio(txt)}`, W);
      for (const l of ls) { salto(14); font('bold', 9.6, P.navy); doc.text(l, X0, y); y += 14; }
      y += 12;
    };

    const firma = () => {
      salto(84);
      font('normal', 9.6, P.cuerpo); doc.text('Atentamente,', X0, y); y += 42;
      font('bold', 10.5, P.navy); doc.text(limpio(d.firma) || EMPRESA.nombre, X0, y); y += 13;
      font('normal', 8.6, P.gris); doc.text(limpio(d.cargo_firma) || 'Agencia de Viajes', X0, y); y += 12;
      font('normal', 8.2, P.gris); doc.text(`RIF ${EMPRESA.rif}`, X0, y);
    };

    const pie = () => {
      const total = doc.getNumberOfPages();
      for (let p = 1; p <= total; p++) {
        doc.setPage(p);
        doc.setDrawColor(...P.linea); doc.setLineWidth(.6); doc.line(X0, 746, X1, 746);
        font('normal', 7.2, P.gris);
        doc.text(`${EMPRESA.nombre}  ·  RIF ${EMPRESA.rif}  ·  ${EMPRESA.web}`, X0, 760);
        doc.text(`${EMPRESA.telefono}  ·  ${EMPRESA.correo}`, X0, 770);
        doc.text(String(p), X1, 760, { align: 'right' });
      }
    };

    membrete(doc, ctx);
    doc.setFillColor(...P.navy); doc.rect(X0, y, W, 36, 'F');
    font('bold', 15, [255, 255, 255]); doc.text(t.titulo, X0 + 14, y + 23.5, { charSpace: .5 });
    y += 36 + 16;

    font('normal', 9, P.gris); doc.text(fechaCaracas(), X1, y, { align: 'right' }); y += 24;

    if (t.id === 'alianza') {
      destinatario(d.destinatario, [d.cargo, d.empresa]);
      asunto(d.asunto);
      parrafo(d.cuerpo);
      lista('Beneficios propuestos', d.beneficios);
      if (limpio(d.condiciones)) { tituloSeccion('Condiciones'); parrafo(d.condiciones); }
      if (limpio(d.vigencia)) { fila('Vigencia de la propuesta', d.vigencia); y += 6; }
      parrafo('Quedamos a su disposición para ampliar cualquier detalle y coordinar una reunión cuando lo consideren conveniente.', { gap: 22 });
      firma();
    } else if (t.id === 'comercial') {
      destinatario(d.empresa, [d.rif && `RIF ${d.rif}`, d.contacto]);
      asunto(d.asunto);
      parrafo('Reciba un cordial saludo de parte de Destino y Eventos Lotus 360. A continuación presentamos la propuesta de servicios turísticos preparada para su empresa:');
      lista('Servicios ofrecidos', d.servicios);
      if (limpio(d.monto)) fila('Monto total', d.monto);
      if (limpio(d.forma_pago)) fila('Forma de pago', d.forma_pago);
      if (limpio(d.vigencia)) fila('Vigencia de la cotización', d.vigencia);
      if (limpio(d.condiciones)) { y += 4; tituloSeccion('Condiciones'); parrafo(d.condiciones); }
      parrafo('Quedamos atentos a sus observaciones y a la confirmación para iniciar las reservas.', { gap: 22 });
      firma();
    } else if (t.id === 'reserva') {
      destinatario(d.cliente, [d.documento && `C.I. / Pasaporte: ${d.documento}`, d.telefono]);
      parrafo('Por medio de la presente confirmamos la reserva de los servicios turísticos que se detallan a continuación:', { gap: 12 });
      if (limpio(d.reserva)) fila('N° de reserva / localizador', d.reserva);
      fila('Destino', d.destino);
      fila('Fechas del viaje', d.fechas);
      if (limpio(d.pax)) fila('Pasajeros', d.pax);
      if (limpio(d.monto)) fila('Monto total', d.monto);
      if (limpio(d.forma_pago)) fila('Forma de pago', d.forma_pago);
      if (limpio(d.asesor)) fila('Asesor(a) que atiende', d.asesor);
      lista('Servicios incluidos', d.servicios);
      parrafo('Los servicios quedan sujetos a las condiciones y políticas de los proveedores. Cualquier cambio o anulación debe solicitarse por escrito a la agencia.', { gap: 22 });
      firma();
    } else if (t.id === 'autorizacion') {
      parrafo(`Yo, ${limpio(d.autorizante) || '________________'}${limpio(d.doc_autorizante) ? `, titular de la cédula de identidad ${limpio(d.doc_autorizante)}` : ''}, autorizo a ${limpio(d.autorizado) || '________________'}${limpio(d.doc_autorizado) ? `, titular de la cédula de identidad ${limpio(d.doc_autorizado)}` : ''}, para:`, { gap: 10 });
      parrafo(d.motivo, { gap: 14 });
      if (limpio(d.vigencia)) fila('Vigencia de la autorización', d.vigencia);
      if (limpio(d.observaciones)) { tituloSeccion('Observaciones'); parrafo(d.observaciones); }
      parrafo('La presente autorización se emite para los fines indicados y queda sin efecto al vencimiento señalado.', { gap: 22 });
      firma();
    } else {
      destinatario(d.destinatario, [d.cargo]);
      asunto(d.asunto);
      parrafo(d.cuerpo);
      firma();
    }

    pie();
  }

  return {
    cargar() {
      if (!montado) { css(); marco(); montado = true; }
    },
  };
}
