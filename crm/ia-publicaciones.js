// IA › Publicaciones (2026-12-09): el admin prende o apaga las respuestas de la IA a los
// comentarios de cada post de IG/FB. Escribe publicacion_oferta.bot_pausado vía
// ia_publicacion_pausar; zernio-comentarios-webhook lo lee en cada comentario.
// Los DMs no dependen del post: la pausa solo frena la respuesta a comentarios.
const CSS = `
.ipu-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 14px}
.ipu-top input[type=search]{flex:1 1 220px;min-width:0;padding:8px 12px;border:1px solid var(--line2);border-radius:10px;background:var(--panel);color:inherit;font:inherit}
.ipu-resumen{font-size:12px;color:var(--muted);margin:0 0 10px}
.ipu-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px}
.ipu-card{display:flex;flex-direction:column;gap:8px;padding:12px 14px;border:1px solid var(--line2);border-radius:14px;background:var(--panel)}
.ipu-card.off{border-color:#e11d48;box-shadow:0 0 0 1px #e11d4833 inset}
.ipu-cab{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--muted)}
.ipu-cab .ipu-red{font-size:15px}
.ipu-cab .ipu-tipo{font-weight:700;letter-spacing:.04em}
.ipu-cab a{margin-left:auto;color:var(--accent-ink);text-decoration:none;font-weight:600}
.ipu-texto{font-size:13px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line}
.ipu-texto.vacio{color:var(--muted);font-style:italic}
.ipu-prod{font-size:11.5px;color:var(--muted)}
.ipu-pie{display:flex;align-items:center;gap:10px;margin-top:auto;padding-top:6px;border-top:1px solid var(--line2)}
.ipu-estado{flex:1;font-size:12.5px;font-weight:700}
.ipu-estado.on{color:#16a34a}.ipu-estado.off{color:#e11d48}
.ipu-estado small{display:block;font-weight:500;color:var(--muted);font-size:11px}
.ipu-sw{position:relative;width:46px;height:26px;flex:none;border:none;border-radius:99px;background:#e11d48;cursor:pointer;transition:background .15s;padding:0}
.ipu-sw[aria-checked=true]{background:#16a34a}
.ipu-sw::after{content:'';position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .15s}
.ipu-sw[aria-checked=true]::after{transform:translateX(20px)}
.ipu-sw:disabled{opacity:.5;cursor:wait}
.ipu-vacio{padding:24px 0;text-align:center;color:var(--muted);font-size:13px}
`;
const RED = { instagram: ['fa-instagram', 'Instagram'], facebook: ['fa-facebook', 'Facebook'] };
const TIPO = { REEL: 'Reel', VIDEO: 'Video', IMAGE: 'Foto', CAROUSEL_ALBUM: 'Carrusel', photo: 'Foto', video: 'Video' };

export function crearIaPublicaciones({ sb, esc, ok, error, raiz }) {
  let montado = false, posts = [], red = 'todas', filtro = 'todas', q = '';
  const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const enlace = p => p.permalink || (p.canal === 'facebook' ? `https://www.facebook.com/${p.post_id}` : '');
  const fecha = s => s ? new Date(s).toLocaleString('es-VE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Sin fecha aún';

  function montar() {
    if (montado) return;
    montado = true;
    if (!document.getElementById('ipu-css')) { const st = document.createElement('style'); st.id = 'ipu-css'; st.textContent = CSS; document.head.appendChild(st); }
    raiz.innerHTML = `
      <div class="ipu-top">
        <div class="seg-group" id="ipu-red"><button class="seg on" data-v="todas">Todas</button><button class="seg" data-v="instagram"><i class="fa-brands fa-instagram"></i> Instagram</button><button class="seg" data-v="facebook"><i class="fa-brands fa-facebook"></i> Facebook</button></div>
        <div class="seg-group" id="ipu-filtro"><button class="seg on" data-v="todas">Todas</button><button class="seg" data-v="off">IA apagada</button></div>
        <input type="search" id="ipu-q" placeholder="Buscar por texto del post" aria-label="Buscar por texto del post">
        <button class="btn-sm" id="ipu-recargar" title="Recargar"><i class="fas fa-rotate"></i></button>
      </div>
      <p class="ipu-resumen" id="ipu-resumen"></p>
      <div class="ipu-lista" id="ipu-lista"></div>`;
    const seg = (id, set) => raiz.querySelector(`#${id}`).onclick = e => {
      const b = e.target.closest('.seg'); if (!b) return;
      raiz.querySelectorAll(`#${id} .seg`).forEach(x => x.classList.toggle('on', x === b)); set(b.dataset.v); pintar();
    };
    seg('ipu-red', v => red = v);
    seg('ipu-filtro', v => filtro = v);
    raiz.querySelector('#ipu-q').oninput = e => { q = norm(e.target.value.trim()); pintar(); };
    raiz.querySelector('#ipu-recargar').onclick = cargar;
    raiz.querySelector('#ipu-lista').onclick = e => { const b = e.target.closest('[data-ipu]'); if (b) cambiar(b); };
  }

  function tarjeta(p) {
    const on = !p.bot_pausado, [ico, nombre] = RED[p.canal] || ['fa-hashtag', p.canal], url = enlace(p);
    return `<article class="ipu-card${on ? '' : ' off'}">
      <div class="ipu-cab"><i class="fa-brands ${ico} ipu-red" title="${esc(nombre)}"></i><span class="ipu-tipo">${esc(TIPO[p.tipo] || p.tipo || 'Publicación')}</span><span>${esc(fecha(p.publicado_en))}</span>
        ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener">Ver <i class="fas fa-arrow-up-right-from-square"></i></a>` : ''}</div>
      <div class="ipu-texto${p.caption ? '' : ' vacio'}">${esc(p.caption || 'Todavía sin datos de la publicación (se completan en unos minutos)')}</div>
      ${p.producto ? `<div class="ipu-prod"><i class="fas fa-hotel"></i> ${esc(p.producto)}</div>` : ''}
      <div class="ipu-pie">
        <span class="ipu-estado ${on ? 'on' : 'off'}">${on ? 'IA responde comentarios' : 'IA apagada'}${!on && p.pausa_motivo ? `<small>${esc(p.pausa_motivo)}</small>` : ''}</span>
        <button class="ipu-sw" role="switch" aria-checked="${on}" aria-label="Respuestas de la IA" data-ipu="${esc(p.post_id)}"></button>
      </div>
    </article>`;
  }

  function pintar() {
    const lista = posts.filter(p => (red === 'todas' || p.canal === red) && (filtro === 'todas' || p.bot_pausado) && (!q || norm(p.caption).includes(q)));
    const apagadas = posts.filter(p => p.bot_pausado).length;
    raiz.querySelector('#ipu-resumen').textContent = `${posts.length} publicaciones · IA apagada en ${apagadas}. Apagar frena la respuesta a comentarios de ese post; los mensajes directos siguen igual.`;
    raiz.querySelector('#ipu-lista').innerHTML = lista.length ? lista.map(tarjeta).join('') : '<div class="ipu-vacio"><i class="fas fa-inbox"></i> Nada coincide con el filtro</div>';
  }

  async function cargar() {
    montar();
    raiz.querySelector('#ipu-lista').innerHTML = '<div class="ipu-vacio"><i class="fas fa-spinner fa-spin"></i> Cargando publicaciones...</div>';
    const { data, error: e } = await sb.rpc('ia_publicaciones_listar', { p_limite: 200 });
    if (e) { console.error('ia_publicaciones_listar', e); raiz.querySelector('#ipu-lista').innerHTML = '<div class="ipu-vacio">No se pudieron cargar las publicaciones.</div>'; return; }
    posts = data || [];
    pintar();
  }

  async function cambiar(b) {
    const p = posts.find(x => x.post_id === b.dataset.ipu); if (!p) return;
    const pausar = !p.bot_pausado;
    b.disabled = true;
    const { error: e } = await sb.rpc('ia_publicacion_pausar', { p_post_id: p.post_id, p_canal: p.canal, p_pausado: pausar, p_motivo: pausar ? 'apagada desde el CRM' : null });
    b.disabled = false;
    if (e) { console.error('ia_publicacion_pausar', e); error('No se pudo cambiar. Intenta de nuevo.'); return; }
    p.bot_pausado = pausar; p.pausa_motivo = pausar ? 'apagada desde el CRM' : null;
    ok(pausar ? 'IA apagada en esta publicación' : 'IA encendida en esta publicación');
    pintar();
  }

  return { cargar };
}
