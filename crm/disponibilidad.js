// Solicitudes de disponibilidad (2026-11-18): el asesor pide hoteles/posadas/apartamentos, un admin
// la toma, consulta al proveedor por WhatsApp y responde cada alojamiento. Escritura solo por RPC disp_*.
// Plan: ~/.claude/plans/vamos-a-crear-una-joyful-boot.md
const CSS = `
#dp-f [hidden]{display:none!important}
#dp-f .dp-fechas.un-dia{grid-template-columns:minmax(0,1fr)}
#dp-f .dp-servicio .dp-op{min-height:40px;padding:0 13px}

.dp-top{display:flex;flex-wrap:wrap;align-items:center;gap:9px;margin:0 0 14px}
.dp-tit{flex:1 1 auto;min-width:0}
.dp-tit h2{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.dp-tit p{margin:0;font-size:14px;font-weight:600;color:var(--muted)}
.dp-seg{display:inline-flex;border:1px solid var(--line2);border-radius:10px;overflow:hidden}
.dp-seg button{min-height:40px;background:transparent;border:0;padding:7px 14px;font:inherit;font-size:13px;font-weight:700;color:var(--muted);cursor:pointer;transition:background .16s,color .16s}
.dp-seg button[aria-pressed="true"]{background:var(--accent-soft);color:var(--accent-ink)}
.dp-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:0 0 9px}
.dp-kpi{display:flex;align-items:center;gap:11px;min-width:0;padding:11px 14px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.dp-kpi>i{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:10px;font-size:14px;background:var(--accent-soft);color:var(--accent-ink)}
.dp-kpi[data-c="azul"]>i{background:rgba(74,158,255,.14);color:var(--blue)}
.dp-kpi[data-c="verde"]>i{background:rgba(16,185,129,.15);color:var(--green)}
.dp-kpi[data-c="ambar"]>i{background:rgba(245,181,68,.15);color:var(--amber)}
.dp-kpi div{min-width:0}
.dp-kpi small{display:block;font-size:13px;font-weight:700;color:var(--muted)}
.dp-kpi b{display:block;font-size:20px;font-weight:800;line-height:1.2}
.dp-kpi span{display:block;font-size:13px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dp-rend{margin:0 0 14px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.dp-rend summary{display:flex;align-items:center;gap:7px;padding:9px 14px;font-size:11.5px;font-weight:700;color:var(--muted);cursor:pointer;list-style:none}
.dp-rend summary::-webkit-details-marker,.dp-mas-op summary::-webkit-details-marker{display:none}
.dp-rend summary::after,.dp-mas-op summary::after{content:'▾';margin-left:auto;transition:transform .16s}
.dp-rend[open] summary::after,.dp-mas-op[open] summary::after{transform:rotate(180deg)}
.dp-rend-g{display:grid;grid-template-columns:1fr 1fr;gap:22px;padding:2px 14px 14px}
.dp-rend h4{margin:0 0 7px;font-size:9px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.dp-rend h4 small{font-weight:600;letter-spacing:0;text-transform:none;color:var(--muted2)}
.dp-rfila{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 9px;align-items:center;padding:4px 0;font-size:12px}
.dp-rfila>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.dp-rfila em{font-style:normal;font-size:11px;color:var(--muted)}
.dp-barrita{grid-column:1/-1;height:4px;border-radius:999px;background:var(--line)}
.dp-barrita i{display:block;height:100%;border-radius:inherit;background:var(--accent)}
.dp-tabs{display:none;gap:4px;margin:0 0 9px;overflow-x:auto}
.dp-tabs button{flex:1 0 auto;background:var(--panel-solid);border:1px solid var(--line2);border-radius:999px;padding:7px 14px;font:inherit;font-size:13px;font-weight:700;color:var(--muted);cursor:pointer}
.dp-tabs button[aria-pressed="true"]{border-color:var(--accent-ink);color:var(--accent-ink)}
.dp-kanban{display:grid;grid-template-columns:var(--dp-cols,repeat(4,minmax(0,1fr)));gap:9px;align-items:start}
.dp-col{display:flex;flex-direction:column;min-width:0;min-height:120px;border:1px solid var(--line);border-radius:14px;background:var(--bg2);transition:border-color .16s}
.dp-col.sobre{border-color:var(--accent-ink)}
.dp-col h3{flex:none;display:flex;align-items:center;gap:7px;margin:0;padding:11px 11px 9px;font-size:14px;font-weight:800;color:var(--txt)}
.dp-col h3 span{margin-left:auto;min-width:22px;padding:2px 7px;border-radius:999px;background:var(--line);font-size:13px;text-align:center;color:var(--txt)}
.dp-col-l{display:flex;flex-direction:column;gap:7px;padding:0 9px 9px}
.dp-mas{flex:none;min-height:40px;border:1px dashed var(--line2);border-radius:10px;background:transparent;color:var(--muted);font:inherit;font-size:13px;font-weight:700;cursor:pointer;transition:border-color .16s,color .16s}
.dp-mas:hover{border-color:var(--accent-ink);color:var(--accent-ink)}
.dp-card{flex:none;display:flex;flex-direction:column;gap:9px;padding:11px 14px;border:1px solid var(--line2);border-radius:12px;background:var(--panel);cursor:pointer;transition:border-color .16s}
.dp-card:hover{border-color:var(--accent-ink)}
.dp-card:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.dp-card.urg{box-shadow:inset 3px 0 0 var(--danger)}
.dp-card.apagada{opacity:.62}
.dp-cab{display:flex;align-items:center;gap:7px;font-size:15px;font-weight:800}
.dp-cab span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dp-cab small{font-size:13px;font-weight:600;color:var(--muted)}
.dp-meta{display:flex;flex-wrap:wrap;gap:4px 11px;font-size:13px;color:var(--muted)}
.dp-meta span{display:inline-flex;align-items:center;gap:4px}
.dp-meta b{color:var(--txt);font-weight:700}
.dp-meta i{font-size:12px;opacity:.75}
.dp-chips{display:flex;flex-wrap:wrap;gap:4px}
.dp-chip{font-size:13px;font-weight:700;padding:2px 9px;border-radius:999px;background:var(--line);color:var(--muted);white-space:nowrap}
.dp-chip.rojo{background:rgba(239,68,68,.14);color:var(--danger)}
.dp-chip.ambar{background:rgba(245,181,68,.15);color:var(--amber)}
.dp-chip.azul{background:rgba(74,158,255,.14);color:var(--blue)}
.dp-chip.verde{background:rgba(16,185,129,.15);color:var(--green)}
.dp-chip.acc{background:var(--accent-soft);color:var(--accent-ink)}
.dp-ss:empty{display:none}.dp-ss{display:grid;gap:6px}
.dp-dist{display:grid;gap:6px;margin-top:7px;padding:8px 9px;border:1px solid var(--line);border-radius:10px;background:var(--bg2)}
.dp-dist-fila{display:grid;gap:4px}
.dp-dist-fila>span{font-size:13px;font-weight:700;color:var(--txt)}
.dp-dist-fila>span small{font-weight:600;color:var(--muted)}
.dp-dist .dp-ops{margin-top:0}
.dp-ss-v{--c:var(--muted);display:flex;gap:9px;align-items:flex-start;padding:9px 11px;border-radius:10px;border:1px solid color-mix(in srgb,var(--c) 35%,transparent);background:color-mix(in srgb,var(--c) 10%,transparent)}
.dp-ss-v.rojo{--c:var(--danger)}.dp-ss-v.ambar{--c:var(--amber)}.dp-ss-v.verde{--c:var(--green)}
.dp-ss-v>i{margin-top:2px;color:var(--c)}
.dp-ss-v b{display:block;font-size:13px;font-weight:800;color:var(--c)}
.dp-ss-v p{margin:2px 0 4px;font-size:13px;color:var(--txt)}
.dp-env-bloq{opacity:.55}
.dp-linea{font-size:13px;color:var(--muted)}
.dp-linea b{color:var(--txt);font-weight:700}
.dp-alos{display:flex;flex-direction:column;gap:4px;margin:0;padding:0;list-style:none}
.dp-alos li{display:flex;align-items:center;gap:7px;min-width:0;font-size:13px}
.dp-alos li label{display:flex;align-items:center;gap:7px;min-width:0;flex:1;cursor:pointer}
.dp-alos li span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dp-alos li>span:nth-child(2){flex:1}
.dp-alos em{margin-left:auto;font-style:normal;font-size:13px;font-weight:800;white-space:nowrap;color:var(--muted)}
.dp-alos em.verde{color:var(--green)}.dp-alos em.rojo{color:var(--danger)}.dp-alos em.ambar{color:var(--amber)}
.dp-alos li label{min-height:28px}
.dp-punto{display:inline-block;width:8px;height:8px;border-radius:50%;flex:none;background:var(--muted2)}
.dp-punto.tomada{background:var(--amber)}.dp-punto.consultando{background:var(--blue)}.dp-punto.disponible{background:var(--green)}.dp-punto.no_disponible,.dp-punto.sin_respuesta{background:var(--danger)}.dp-punto.alternativa{background:var(--amber)}
.dp-pie{display:flex;align-items:center;gap:7px;min-width:0;padding-top:7px;border-top:1px solid var(--line);font-size:13px;color:var(--muted)}
.dp-qs{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0;line-height:1.4;overflow-wrap:anywhere}
.dp-qs span:first-child{color:var(--txt)}
.dp-est{font-size:14px;font-weight:700;line-height:1.35;color:var(--c)}
.dp-ava{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;font-size:11px;font-weight:800;background:var(--accent-soft);color:var(--accent-ink)}
.dp-ava[data-c="1"]{background:rgba(74,158,255,.14);color:var(--blue)}
.dp-ava[data-c="2"]{background:rgba(16,185,129,.15);color:var(--green)}
.dp-ava[data-c="3"]{background:rgba(245,181,68,.15);color:var(--amber)}
.dp-ava[data-c="4"]{background:rgba(160,107,255,.15);color:var(--purple)}
.dp-cargando{opacity:.75;pointer-events:none}.dp-cargando::after{content:'';display:inline-block;width:.8em;height:.8em;margin-left:.45em;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;vertical-align:-.12em;animation:dp-gira .6s linear infinite}
@keyframes dp-gira{to{transform:rotate(360deg)}}
.dp-vacio{padding:14px 4px;text-align:center;font-size:13px;color:var(--muted)}
.dp-nada{display:flex;flex-direction:column;align-items:center;gap:9px;padding:28px 14px;border:1px dashed var(--line2);border-radius:14px;text-align:center;color:var(--muted)}
.dp-nada>i{font-size:22px;color:var(--accent-ink)}
.dp-nada p{max-width:440px;margin:0;font-size:14px;line-height:1.5}
.dp-espera{font-style:normal;font-weight:800;white-space:nowrap}
.dp-espera.rojo{color:var(--danger)}.dp-espera.ambar{color:var(--amber)}
.dp-rank{display:flex;flex-direction:column;gap:9px}
.dp-rank-top{display:flex;flex-wrap:wrap;align-items:center;gap:9px}
.dp-rank-top p{flex:1 1 260px;margin:0;font-size:13px;line-height:1.45;color:var(--muted)}
.dp-rank-l{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}
.dp-rank-i{--c:var(--muted);display:grid;grid-template-columns:26px minmax(0,1fr) auto auto;gap:3px 12px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-left:3px solid var(--c);border-radius:12px;background:var(--panel)}
.dp-rank-i[data-c="verde"]{--c:var(--green)}.dp-rank-i[data-c="ambar"]{--c:var(--amber)}.dp-rank-i[data-c="rojo"]{--c:var(--danger)}
.dp-rank-p{font-size:13px;font-weight:800;color:var(--muted);text-align:right}
.dp-rank-n{min-width:0;display:flex;flex-direction:column;gap:1px}
.dp-rank-n b{font-size:14px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dp-rank-n small{font-size:13px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dp-rank-h{display:flex;flex-direction:column;align-items:flex-end;gap:1px;text-align:right}
.dp-rank-h b{font-size:15px;font-weight:800;color:var(--c);line-height:1.1;white-space:nowrap}
.dp-rank-h small{font-size:13px;font-weight:700;color:var(--muted);white-space:nowrap}
.dp-pedir{flex:none;display:grid;place-items:center;width:40px;height:40px;border:1px solid var(--line2);border-radius:10px;background:transparent;color:var(--muted);cursor:pointer;font-size:14px;transition:color .16s,border-color .16s}
.dp-pedir:hover{color:var(--accent-ink);border-color:var(--accent-ink)}
.dp-pedir[data-mini]{width:28px;height:28px;border-radius:8px;font-size:12px}
.dp-mini{margin:0 0 12px;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
.dp-mini-cab{display:flex;align-items:center;gap:9px;margin:0;font-size:13px}
.dp-mini-cab+.dp-mini-l{margin-top:7px}
.dp-mini-cab b{flex:1;font-weight:800}
.dp-mini-cab b i{margin-right:5px;opacity:.75}
.dp-mini-tog{flex:none;display:inline-grid;place-items:center;width:36px;height:36px;border:1px solid var(--line2);border-radius:8px;background:transparent;color:var(--muted);cursor:pointer;font-size:12px}
.dp-mini-tog:hover{color:var(--accent-ink);border-color:var(--accent-ink)}
.dp-mini-tog i{transition:transform .16s}
.dp-mini-tog.open i{transform:rotate(180deg)}
.dp-mini-l{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(4,auto);grid-auto-flow:column;gap:2px 24px;margin:0;padding:0;list-style:none}
.dp-mini-r{--c:var(--muted);position:relative;display:grid;grid-template-columns:18px minmax(0,1fr) auto 28px;align-items:center;gap:0 9px;padding:4px 0 5px;font-size:13px;min-width:0}
.dp-mini-r[data-c="verde"]{--c:var(--green)}.dp-mini-r[data-c="ambar"]{--c:var(--amber)}.dp-mini-r[data-c="rojo"]{--c:var(--danger)}
.dp-mini-r::after{content:'';position:absolute;left:0;right:0;bottom:0;height:2px;border-radius:2px;background:var(--line)}
.dp-mini-r::before{content:'';position:absolute;left:0;bottom:0;z-index:1;height:2px;border-radius:2px;width:var(--w,10%);background:var(--c)}
.dp-mini-p{font-size:13px;font-weight:800;color:var(--muted);text-align:right}
.dp-mini-n{min-width:0;display:flex;align-items:baseline;gap:7px;line-height:1.3}
.dp-mini-n b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:600}
.dp-mini-n small{flex:0 1 auto;min-width:0;font-size:13px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dp-mini-r em{font-style:normal;font-weight:800;white-space:nowrap;color:var(--c)}
.dp-grupo{margin:0 0 22px}
.dp-grupo>h3{display:flex;align-items:center;gap:7px;margin:0 0 9px;font-size:15px;font-weight:800;color:var(--txt)}
.dp-grupo>h3 span{padding:2px 9px;border-radius:999px;background:var(--line);font-size:13px;color:var(--txt)}
.dp-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr));gap:9px}
.dp-barra{position:sticky;bottom:calc(11px + env(safe-area-inset-bottom,0px));z-index:5;display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin-top:14px;padding:9px 11px;border:1px solid var(--accent-ink);border-radius:12px;background:var(--panel-solid);box-shadow:0 8px 24px rgba(0,0,0,.25)}
.dp-barra[hidden]{display:none}
.dp-barra span{flex:1 1 auto;font-size:14px;font-weight:700}
.dp-barra :is(.btn-sec,.btn-acc){min-height:44px;font-size:14px}
#disponibilidad-root .dp-top .btn-acc{position:relative;min-height:40px;padding:7px 14px;border-radius:10px;font-size:14px}
/* Resplandor del botón principal: respira cambiando solo la opacidad. Quieto si el equipo pide menos movimiento. */
.dp-top .btn-acc::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 1px color-mix(in srgb,var(--accent) 60%,transparent),0 0 22px 3px color-mix(in srgb,var(--accent) 62%,transparent);pointer-events:none;animation:dp-brilla 2.8s ease-in-out infinite alternate}
.dp-top .btn-acc:hover::after{animation:none;opacity:1}
body:has(.dp-velo) .dp-top .btn-acc::after{animation:none}
@keyframes dp-brilla{from{opacity:.45}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.dp-top .btn-acc::after{animation:none;opacity:.8}}
/* Pestaña pegada al borde derecho de la ventana: abre lo mismo que el botón de arriba. Solo en computadora y con la sección abierta. */
.dp-lado{display:none}
@media (min-width:821px){
  body.dp-activa>.dp-lado{position:fixed;right:0;top:50%;z-index:40;display:flex;align-items:center;justify-content:center;gap:9px;width:34px;margin:0;padding:18px 0;writing-mode:vertical-rl;transform:translateY(-50%) rotate(180deg);border:1px solid color-mix(in srgb,var(--accent) 50%,transparent);border-left:0;border-radius:0 12px 12px 0;background:var(--panel-solid);color:var(--accent-ink);font-family:inherit;font-size:13px;font-weight:700;line-height:1;white-space:nowrap;cursor:pointer;transition:background .16s,color .16s}
  body.dp-activa>.dp-lado:hover{background:var(--accent);color:var(--on-accent)}
  body.dp-activa>.dp-lado:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  body.dp-activa:has(>.dp-lado) #disponibilidad-root{padding-right:20px}
}
:is(#disponibilidad-root,.dp-panel) .btn-sm{min-height:36px;font-size:13px}
.dp-velo{position:fixed;inset:0;z-index:1200;display:flex;justify-content:flex-end;background:rgba(0,0,0,.45)}
/* Las hojas globales (confirmación al cerrar, etc.) van por encima del panel de disponibilidad. */
body:has(.dp-velo) #sheet-bg.open{z-index:1240}
body:has(.dp-velo) .sheet.open{z-index:1250}
.dp-velo.centro{justify-content:center;align-items:center;padding:14px}
.dp-panel{display:flex;flex-direction:column;width:min(560px,100%);height:100%;background:var(--panel-solid);border-left:1px solid var(--line2);box-shadow:0 20px 60px rgba(0,0,0,.4)}
.dp-velo.centro .dp-panel{height:auto;max-height:92%;border:1px solid var(--line2);border-radius:14px}
.dp-pcab{display:flex;align-items:center;gap:9px;padding:14px 14px 11px;border-bottom:1px solid var(--line)}
.dp-pcab h3{flex:1;margin:0;font-size:16px;font-weight:800}
.dp-x{flex:none;width:36px;height:36px;border:1px solid var(--line2);border-radius:9px;background:transparent;color:var(--txt);cursor:pointer;font-size:14px}
.dp-cuerpo{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:14px}
.dp-bloque{display:flex;flex-direction:column;gap:9px}
.dp-bloque>h4{margin:0;font-size:14px;font-weight:800;color:var(--txt)}
.dp-datos{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:11px;padding:11px 14px;border:1px solid var(--line);border-radius:12px;background:var(--bg2)}
.dp-datos small{display:block;font-size:13px;font-weight:600;color:var(--muted)}
.dp-datos b{display:block;margin-top:2px;font-size:14px;font-weight:700}
.dp-datos span{display:block;font-size:13px;color:var(--muted)}
.dp-nota{display:flex;align-items:baseline;gap:7px;padding:9px 11px;border-radius:10px;background:var(--bg2);font-size:13px;color:var(--muted)}
.dp-nota b{color:var(--txt)}
.dp-nota[hidden],.dp-cq[hidden]{display:none}
.dp-cq{display:grid;gap:8px;padding:10px;border-radius:10px;background:var(--bg2);margin-top:6px}
.dp-acc{display:flex;flex-wrap:wrap;gap:7px}
.dp-item{display:flex;flex-direction:column;gap:7px;padding:11px;border:1px solid var(--line2);border-radius:12px}
.dp-item.viejo{opacity:.62}
.dp-item h5{display:flex;align-items:center;gap:7px;margin:0;font-size:14px;font-weight:800}
.dp-item h5 span{flex:1}
.dp-item h5 .dp-punto,.dp-item h5 .dp-chip{flex:none}
.dp-precio{font-size:15px;font-weight:800;color:var(--green)}
.dp-alt{display:flex;align-items:center;gap:7px;padding:7px 9px;border:1px dashed var(--line2);border-radius:9px;font-size:13px}
.dp-alt span{flex:1}
.dp-form{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.dp-form .ancho{grid-column:1/-1}
.dp-campo{display:flex;flex-direction:column;gap:4px;min-width:0}
.dp-campo>span{font-size:13px;font-weight:700;color:var(--muted)}
.dp-campo input,.dp-campo select,.dp-campo textarea,.dp-chat textarea,.dp-busca input,.dp-edades input{width:100%;box-sizing:border-box;min-height:40px;padding:8px 10px;border:1px solid var(--line2);border-radius:10px;background:var(--bg2);color:var(--txt);font:inherit;font-size:14px}
.dp-campo textarea{min-height:64px;resize:vertical}
.dp-campo input:focus,.dp-campo select:focus,.dp-campo textarea:focus,.dp-chat textarea:focus,.dp-busca input:focus,.dp-edades input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.dp-fila{display:flex;flex-wrap:wrap;align-items:flex-end;gap:7px;padding:9px;border:1px solid var(--line);border-radius:12px}
.dp-fila .dp-campo{flex:1 1 90px}
.dp-fila .dp-campo.grande{flex:3 1 200px}
.dp-sug{display:flex;flex-direction:column;border:1px solid var(--line2);border-radius:10px;background:var(--panel-solid);max-height:260px;overflow:auto}
.dp-sug button{display:flex;align-items:center;gap:9px;text-align:left;background:transparent;border:0;border-bottom:1px solid var(--line);padding:9px 11px;color:var(--txt);font:inherit;font-size:13px;cursor:pointer}
.dp-sug button:last-child{border-bottom:0}
.dp-sug button:hover,.dp-sug button:focus-visible{background:var(--accent-soft);outline:none}
.dp-sug button>i{flex:none;width:14px;font-size:11px;color:var(--muted)}
.dp-sug button>span{flex:1;min-width:0;font-weight:600}
.dp-sug small{display:block;font-size:13px;font-weight:400;color:var(--muted)}
.dp-sug em{flex:none;font-style:normal;font-size:13px;font-weight:800;color:var(--green)}
.dp-check{display:flex;align-items:center;gap:9px;min-height:44px;font-size:13px;font-weight:600}
.dp-ppie{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:7px;padding:11px 14px calc(11px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--line)}
.dp-ppie .btn-acc,.dp-ppie .btn-sec{min-height:40px}
.dp-resumen{flex:1 1 160px;min-width:0;font-size:13px;color:var(--muted)}
.dp-pform{display:flex;flex-direction:column;gap:22px}
.dp-paso{display:flex;flex-direction:column;gap:9px}
.dp-paso>h4{display:flex;align-items:center;gap:7px;margin:0;font-size:13px;font-weight:800;color:var(--muted)}
.dp-paso>h4 b{display:grid;place-items:center;width:18px;height:18px;border-radius:50%;background:var(--accent-soft);color:var(--accent-ink);font-size:10px;letter-spacing:0}
.dp-busca{position:relative}
.dp-busca input{min-height:44px;font-size:14px}
.dp-busca .dp-sug{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:3;box-shadow:0 12px 30px rgba(0,0,0,.35)}
.dp-elegido{display:flex;flex-direction:column;gap:9px;padding:11px;border:1px solid var(--line2);border-radius:12px;background:var(--bg2)}
.dp-elegido-cab{display:flex;align-items:flex-start;gap:9px}
.dp-elegido-cab>i{margin-top:3px;color:var(--accent-ink)}
.dp-elegido-cab div{flex:1;min-width:0}
.dp-elegido-cab b{display:block;font-size:13.5px;font-weight:800}
.dp-elegido-cab small{display:block;font-size:13px;color:var(--muted)}
.dp-ops{display:flex;flex-wrap:wrap;align-items:center;gap:4px}
.dp-ops>span{margin-right:4px;font-size:13px;font-weight:700;color:var(--muted)}
.dp-op{min-height:36px;padding:4px 11px;border:1px solid var(--line2);border-radius:999px;background:transparent;color:var(--txt);font:inherit;font-size:13px;cursor:pointer;transition:border-color .16s,background .16s}
.dp-op:hover{border-color:var(--accent-ink)}
.dp-op[aria-pressed="true"]{border-color:var(--accent-ink);background:var(--accent-soft);color:var(--accent-ink);font-weight:700}
.dp-apto-caja{display:flex;flex-direction:column;gap:7px}
.dp-apto-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.dp-apto{position:relative;display:flex;flex-direction:column;gap:2px;padding:0 0 8px;border:1px solid var(--line2);border-radius:11px;background:var(--panel);color:var(--txt);font:inherit;text-align:left;overflow:hidden;cursor:pointer;transition:border-color .16s,box-shadow .16s}
.dp-apto:hover:not(:disabled){border-color:var(--accent-ink)}
.dp-apto[aria-pressed="true"]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);background:var(--accent-soft)}
.dp-apto:disabled{opacity:.58;cursor:not-allowed}
.dp-apto-foto{display:block;width:100%;aspect-ratio:16/10;overflow:hidden;background:var(--bg2)}
.dp-apto-foto img{display:block;width:100%;height:100%;object-fit:cover}
.dp-apto-foto>i{display:grid;place-items:center;width:100%;height:100%;font-size:20px;color:var(--muted)}
.dp-apto-nom{display:block;padding:6px 8px 0;font-size:13px;font-weight:800;line-height:1.25}
.dp-apto-meta{display:block;padding:0 8px;font-size:13px;color:var(--muted)}
.dp-apto-est{display:flex;align-items:center;min-height:20px;padding:3px 8px 0}
.dp-apto-est small{font-size:13px;color:var(--muted)}
.dp-apto-est .dp-chip{margin:0}
.dp-apto-check{position:absolute;top:5px;right:5px;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--accent);color:var(--on-accent);font-size:10px;box-shadow:0 2px 6px rgba(0,0,0,.35)}
.dp-fechas{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.dp-fecha{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;min-height:40px;padding:8px 10px;border:1px solid var(--line2);border-radius:10px;background:var(--bg2);color:var(--txt);font:inherit;font-size:13px;text-align:left;cursor:pointer;transition:border-color .16s,background .16s}
.dp-fecha>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}
.dp-fecha>i{flex:none;font-size:12px;color:var(--accent)}
.dp-fecha.vacia>span{color:var(--muted)}
.dp-fecha:hover{border-color:var(--accent-ink)}
.dp-fecha:focus-visible,.dp-fecha[aria-expanded="true"]{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.dp-fecha[aria-expanded="true"]{background:var(--accent-soft)}
.dp-hab{display:flex;flex-direction:column;gap:2px;padding:7px 11px;border:1px solid var(--line);border-radius:12px}
.dp-hab-cab{display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:800;color:var(--muted)}
.dp-aco{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:9px 11px;border:1px solid var(--line);border-radius:12px;background:var(--bg2)}
.dp-aco>.dp-ops{flex:1 1 100%}
.dp-aco .dp-step{min-height:38px}
.dp-tipos{display:flex;flex-wrap:wrap;gap:5px}
.dp-tipo{padding:2px 9px;border-radius:999px;background:var(--accent-soft);color:var(--accent-ink);font-size:13px;font-weight:700}
.dp-tipos-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.dp-tipo-step{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:3px 8px;border:1px solid var(--line);border-radius:10px;font-size:13px;font-weight:600}
.dp-tipo-step small{font-size:13px;font-weight:400;color:var(--muted)}
.dp-tipo-step .dp-step-c button{width:32px;height:34px}
.dp-tipo-step .dp-step-c input{width:26px;font-size:13px}
.dp-step{display:flex;align-items:center;justify-content:space-between;gap:9px;min-height:44px}
.dp-step>span:first-child{font-size:13px;font-weight:600}
.dp-step small{font-size:13px;font-weight:400;color:var(--muted)}
.dp-step-c{display:inline-flex;align-items:center;border:1px solid var(--line2);border-radius:10px;overflow:hidden}
.dp-step-c button{width:40px;height:38px;border:0;background:transparent;color:var(--txt);font:inherit;font-size:16px;cursor:pointer;transition:background .16s}
.dp-step-c button:hover:not(:disabled){background:var(--accent-soft)}
.dp-step-c button:disabled{opacity:.35;cursor:default}
.dp-step-c input{width:34px;height:38px;min-width:0;margin:0;padding:0;border:0;border-radius:0;outline:0;background:transparent;color:var(--txt);text-align:center;font:inherit;font-size:16px;font-weight:800;cursor:text}
.dp-step-c input:hover{background:color-mix(in srgb,var(--txt) 7%,transparent)}
.dp-step-c input:focus{background:var(--accent-soft);box-shadow:inset 0 0 0 2px var(--accent)}
.dp-edades{display:flex;flex-wrap:wrap;gap:7px;padding:2px 0 7px}
.dp-edades label{display:flex;align-items:center;gap:7px;font-size:13px;color:var(--muted)}
.dp-edades input{width:72px;min-height:36px}
.dp-edades input.falta{border-color:var(--danger)}
.dp-mas-op{border:1px solid var(--line);border-radius:12px}
.dp-mas-op summary{display:flex;align-items:center;gap:7px;min-height:44px;padding:0 11px;font-size:13px;font-weight:700;color:var(--muted);cursor:pointer;list-style:none}
.dp-mas-op .dp-form{padding:2px 11px 11px}
.dp-link{align-self:flex-start;background:transparent;border:0;padding:4px 0;color:var(--accent-ink);font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.dp-link:hover{text-decoration:underline}
.dp-tl{display:flex;flex-direction:column;gap:4px;margin:0;padding:0;list-style:none}
.dp-tl li{font-size:13px;color:var(--muted);padding-left:11px;border-left:2px solid var(--line2)}
.dp-tl li b{color:var(--txt)}
.dp-chat{display:flex;flex-direction:column;gap:7px}
.dp-msgs{display:flex;flex-direction:column;gap:7px;max-height:300px;overflow:auto}
.dp-msg{max-width:82%;padding:7px 11px;border-radius:12px 12px 12px 4px;background:var(--bg2);font-size:14px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
.dp-msg.mio{align-self:flex-end;border-radius:12px 12px 4px 12px;background:var(--accent-soft)}
.dp-msg small{display:block;font-size:13px;font-weight:700;color:var(--muted);margin-bottom:2px}
.dp-chat form{display:flex;gap:7px;align-items:flex-end}
.dp-chat textarea{min-height:40px;max-height:120px;resize:none}
.dp-wa{display:flex;flex-direction:column;gap:7px;padding:11px;border:1px solid var(--line2);border-radius:12px}
.dp-wa pre{margin:0;padding:9px;border-radius:9px;background:var(--bg2);font:inherit;font-size:13px;white-space:pre-wrap}
.dp-chip.morado{background:rgba(160,107,255,.15);color:var(--purple)}
.dp-modos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.dp-modo{display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:9px 11px;border:1px solid var(--line2);border-radius:11px;background:transparent;color:var(--txt);font:inherit;text-align:left;cursor:pointer}
.dp-modo b{display:flex;align-items:center;gap:7px;font-size:14px;font-weight:800}
.dp-modo span{font-size:13px;line-height:1.35;color:var(--muted)}
.dp-modo[aria-pressed="true"]{border-color:var(--accent);background:var(--accent-soft)}
.dp-modo[aria-pressed="true"] b{color:var(--accent-ink)}
.dp-ly{display:flex;gap:11px;padding:11px;border:1px solid var(--line2);border-radius:12px}
.dp-ly-ava{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--accent-soft);color:var(--accent-ink);font-size:12px}
.dp-ly-cu{display:flex;flex-direction:column;gap:7px;flex:1;min-width:0}
.dp-ly-top{display:flex;flex-wrap:wrap;align-items:center;gap:7px;font-size:13px;font-weight:800}
.dp-ly-top b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dp-ly-prev{padding:7px 9px;border-radius:9px;background:var(--bg2);font-size:13px;color:var(--muted);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.dp-ch-cuerpo{gap:14px}
.dp-ch-aviso{display:flex;gap:9px;align-items:flex-start;padding:9px 11px;border-radius:10px;background:rgba(160,107,255,.12);font-size:13px;color:var(--txt)}
.dp-ch-aviso>i{margin-top:2px;color:var(--purple)}
.dp-ch-pide{display:flex;flex-direction:column;gap:7px}
.dp-ch-it{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:10px;background:var(--bg2);font-size:13px}
.dp-ch-it b{font-weight:800}
.dp-ch-it em{font-style:normal;font-size:13px;color:var(--muted)}
.dp-ch-it em.verde{color:var(--green)}.dp-ch-it em.rojo{color:var(--danger)}.dp-ch-it em.ambar{color:var(--amber)}
.dp-hilo{display:flex;flex-direction:column;gap:7px}
.dp-hilo .dp-msg.mio{background:var(--accent-soft)}
.dp-dia{align-self:center;padding:2px 9px;border-radius:999px;background:var(--line);font-size:13px;font-weight:700;color:var(--muted)}
.dp-pil{align-self:center;max-width:92%;padding:3px 10px;border-radius:999px;background:rgba(160,107,255,.12);font-size:13px;font-weight:700;color:var(--purple);text-align:center;overflow-wrap:anywhere}
.dp-ch-pie{display:flex;flex-direction:column;gap:7px;flex:1}
.dp-ch-pie form{display:flex;gap:7px;align-items:flex-end}
.dp-ch-pie textarea{flex:1;min-height:40px;max-height:120px;resize:none}
.dp-sug{display:flex;flex-wrap:wrap;gap:7px}
.dp-escribe{display:flex;align-items:center;gap:7px;font-size:13px;color:var(--muted)}
.dp-chats{display:grid;grid-template-columns:minmax(250px,340px) minmax(0,1fr);grid-template-rows:minmax(0,1fr);flex:1;min-height:0}
.dp-dock{display:flex;flex-direction:column;min-width:0;border:1px solid var(--line);border-radius:14px;background:var(--panel-solid);overflow:hidden}
.dp-dk-cab{flex:none;display:flex;align-items:center;gap:7px;min-height:48px;padding:2px 7px 2px 14px;border-bottom:1px solid var(--line)}
.dp-dk-cab>i{color:var(--accent-ink)}
.dp-dk-cab b{flex:1;min-width:0;font-size:14px;font-weight:800;color:var(--txt)}
.dp-dk-cab .dp-chip:empty,.dp-dk-rail .dp-chip:empty{display:none}
.dp-dk-b{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:40px;min-height:40px;padding:0 9px;border:0;border-radius:10px;background:transparent;color:var(--accent-ink);font:inherit;font-size:13px;font-weight:700;cursor:pointer;transition:background .16s}
.dp-dk-b:hover{background:var(--accent-soft)}
.dp-dk-b:focus-visible,.dp-dk-rail:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.dp-dk-rail{display:none;flex:1;flex-direction:column;align-items:center;gap:11px;width:100%;padding:14px 0;border:0;background:transparent;color:var(--txt);font:inherit;font-size:14px;font-weight:800;cursor:pointer;transition:background .16s}
.dp-dk-rail:hover{background:var(--accent-soft)}
.dp-dk-rail i{color:var(--accent-ink)}
.dp-dk-rail b{writing-mode:vertical-rl;transform:rotate(180deg)}
.dp-ver-chat{display:inline-flex;align-items:center;gap:4px;min-height:28px;padding:2px 9px;border:1px solid var(--line2);border-radius:999px;background:transparent;color:var(--accent-ink);font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.dp-ver-chat:hover{background:var(--accent-soft)}
.dp-ver-chat:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.dp-cl{display:flex;flex-direction:column;min-width:0;min-height:0;border-right:1px solid var(--line)}
.dp-cl-b{display:flex;align-items:center;gap:9px;margin:11px 11px 7px;padding:0 11px;border:1px solid var(--line2);border-radius:10px;background:var(--bg2);color:var(--muted)}
.dp-cl-b:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.dp-cl-b input{flex:1;min-width:0;min-height:42px;border:0;background:transparent;color:var(--txt);font:inherit;font-size:14px;outline:none}
.dp-cl-f{display:flex;flex-wrap:wrap;gap:6px;padding:0 11px 9px}
.dp-cl-f:empty{display:none}
.dp-cl-f .dp-op{min-height:36px;font-size:13px}
.dp-cl-l{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;border-top:1px solid var(--line)}
.dp-cl-i{display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:3px 11px;align-items:start;width:100%;padding:11px;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--txt);font:inherit;text-align:left;cursor:pointer;transition:background .16s}
.dp-cl-i:hover{background:var(--bg2)}
.dp-cl-i[aria-current="true"]{background:var(--accent-soft);box-shadow:inset 3px 0 0 var(--accent)}
.dp-cl-i:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
.dp-cl-i .dp-ava,.dp-ct-cab .dp-ava{width:38px;height:38px;font-size:14px}
.dp-cl-n{display:flex;flex-direction:column;gap:4px;min-width:0}
.dp-cl-n>b{font-size:14px;font-weight:800;line-height:1.25;overflow-wrap:anywhere}
.dp-cl-n>small{font-size:13px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dp-cl-n .dp-chips{align-items:center;font-size:13px;color:var(--muted)}
.dp-cl-i time{font-size:13px;color:var(--muted);white-space:nowrap}
.dp-ct{display:flex;flex-direction:column;min-width:0;min-height:0;flex:1}
.dp-ct-cab{display:flex;align-items:center;gap:11px;padding:11px 14px;border-bottom:1px solid var(--line)}
.dp-ct-cab>div{display:flex;flex-wrap:wrap;align-items:center;gap:4px 11px;flex:1;min-width:0}
.dp-ct-cab b{flex:1 1 100%;font-size:16px;font-weight:800;line-height:1.25;overflow-wrap:anywhere}
.dp-ct-cab span:not(.dp-ava,.dp-chip){font-size:13px;color:var(--muted)}
.dp-ct-cab .dp-chip i{margin-right:4px}
.dp-ct-volver{display:none}
.dp-ct-cuerpo,.dp-ct-pie{padding-left:var(--dp-izq,14px);padding-right:var(--dp-der,14px)}
.dp-ct-cuerpo{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:9px;padding-top:14px;padding-bottom:14px;background:var(--bg2)}
.dp-ct-cuerpo>*{flex:none}
.dp-ct-cuerpo .dp-msg{align-self:flex-start;max-width:min(82%,580px);padding:9px 14px;border:1px solid var(--line);border-radius:14px 14px 14px 4px;background:var(--panel-solid);font-size:15px;line-height:1.45;white-space:normal}
.dp-ct-cuerpo .dp-msg.mio{align-self:flex-end;border-radius:14px 14px 4px 14px;background:color-mix(in srgb,var(--accent) 14%,var(--panel-solid))}
.dp-ct-cuerpo .dp-msg.sigue{margin-top:-4px}
.dp-ct-cuerpo .dp-msg small{margin-bottom:2px;font-size:13px;font-weight:800;color:var(--accent-ink)}
.dp-ct-cuerpo .dp-msg small.lyra{color:var(--purple)}
.dp-ct-cuerpo .dp-msg small.equipo{color:var(--blue)}
.dp-ct-cuerpo .dp-msg time{display:block;margin-top:2px;font-size:13px;text-align:right;color:var(--muted)}
.dp-ct-cuerpo .dp-msg .btn-sm{margin-top:7px;white-space:normal;text-align:left}
.dp-tx{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.dp-tx b{font-weight:800}
.dp-voz{display:flex;align-items:center;gap:11px;width:min(360px,100%);min-width:220px;padding:2px 0}
.dp-voz button{flex:none;display:grid;place-items:center;width:44px;height:44px;border:0;border-radius:50%;background:var(--accent);color:var(--on-accent);font-size:16px;cursor:pointer}
.dp-voz button:focus-visible,.dp-voz input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.dp-voz input{flex:1;min-width:0;height:28px;margin:0;accent-color:var(--accent);cursor:pointer}
.dp-voz input:disabled{cursor:default}
.dp-voz span{flex:none;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--muted)}
.dp-voz-dice{margin-top:7px;padding-top:7px;border-top:1px solid var(--line2);font-size:14px;color:var(--muted)}
.dp-pil{border-radius:12px}
.dp-pil.ambar{align-self:flex-start;background:rgba(245,181,68,.15);color:var(--amber)}
.dp-ct-cuerpo .dp-dia,.dp-ct-cuerpo .dp-pil{font-size:13px}
.dp-ct-sol{align-self:center;width:min(100%,580px);margin:4px 0;border:1px solid var(--line2);border-radius:14px;background:var(--panel-solid);font-size:14px}
.dp-ct-sol header{display:flex;flex-wrap:wrap;align-items:center;gap:9px 11px;padding:11px 14px}
.dp-ct-sol header>i{flex:none;font-size:16px;color:var(--accent-ink)}
.dp-ct-sol header>div{flex:1 1 200px;min-width:0}
.dp-ct-sol b{display:block;font-weight:800;line-height:1.35;overflow-wrap:anywhere}
.dp-ct-sol header span{font-size:13px;color:var(--muted)}
.dp-ct-sol ul{margin:0;padding:4px 14px 9px;border-top:1px solid var(--line);list-style:none}
.dp-ct-sol li{display:flex;align-items:center;gap:9px;padding:4px 0}
.dp-ct-sol li>span:first-child{flex:1;min-width:0;overflow-wrap:anywhere}
.dp-ct-aviso{display:flex;gap:9px;align-items:baseline;padding:11px 14px;background:rgba(245,181,68,.15);font-size:14px;line-height:1.45;color:var(--txt)}
.dp-ct-aviso>i{color:var(--amber)}
.dp-ct-pie{display:flex;flex-direction:column;gap:9px;padding-top:11px;padding-bottom:11px;border-top:1px solid var(--line)}
.dp-ct-pie>:empty{display:none}
.dp-ct-est{display:flex;gap:9px;align-items:center;font-size:13px;line-height:1.45;color:var(--muted)}
.dp-ct-est>span{flex:1 1 220px;min-width:0}
.dp-ct-est b{color:var(--txt)}
.dp-ct-est>i{flex:none}
.dp-ct-est .btn-sm{flex:none;min-height:40px}
.dp-ct-est.cerrada{padding:11px 14px;border-radius:12px;background:var(--bg2);font-size:14px;color:var(--txt)}
.dp-ct-est.cerrada>i{color:var(--amber)}
.dp-ct-caja{display:flex;align-items:flex-end;gap:9px}
.dp-ct-caja textarea{flex:1;min-width:0;box-sizing:border-box;min-height:48px;max-height:170px;padding:11px 14px;border:1px solid var(--line2);border-radius:12px;background:var(--bg2);color:var(--txt);field-sizing:content;resize:vertical;font:inherit;font-size:16px;line-height:1.4}
.dp-ct-caja textarea:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.dp-ct-caja .btn-acc{flex:none;min-height:48px;padding:7px 18px;border-radius:12px;font-size:15px}
@media(max-width:560px){.dp-ct-est{flex-wrap:wrap}.dp-ct-est .btn-sm{width:100%}.dp-ct-cuerpo .dp-msg{max-width:88%}}
.dp-ct-nada{flex:1;display:grid;place-content:center;justify-items:center;gap:11px;padding:28px 18px;text-align:center;font-size:14px;line-height:1.5;color:var(--muted)}
.dp-ct-nada>i{font-size:24px;color:var(--accent-ink)}
.dp-ct-nada p{max-width:340px;margin:0}
/* La ventana de una solicitud: a la izquierda en qué va cada posada, a la derecha el chat. */
.dp-ver [hidden]{display:none!important}
.dp-ver .dp-pcab h3{min-width:0;font-size:18px;overflow-wrap:anywhere}
.dp-ver .dp-pcab h3 small{margin-left:9px;font-size:14px;font-weight:600;color:var(--muted)}
.dp-ver-c{flex:1;min-height:0;display:flex;flex-direction:column}
.dp-ver .dp-cuerpo:has(>.dp-ver-c){padding:0;overflow:hidden}
.dp-ver-lado{flex:none;margin:9px 14px}
.dp-ver-lado button{flex:1;min-height:44px}
.dp-ver-iz{flex:1;min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:18px;padding:14px}
.dp-ver-iz>*{flex:none}
.dp-ver-iz>:empty{display:none}
.dp-ver-de{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column}
.dp-ver-q{margin:0;font-size:16px;font-weight:700;line-height:1.4;color:var(--txt)}
.dp-ver-d{margin:0;font-size:14px;line-height:1.45;color:var(--muted)}
.dp-ver .dp-item{gap:11px;padding:14px}
.dp-ver .dp-item>:empty{display:none}
.dp-ver .dp-item h5{flex-wrap:wrap;gap:4px 11px;font-size:16px}
.dp-ver .dp-item h5 em{font-style:normal;font-size:14px;color:var(--c)}
.dp-ver-t{display:flex;flex-direction:column;gap:7px}
.dp-pasos{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin:4px 0 0;padding:0;list-style:none;font-size:13px;line-height:1.35}
.dp-pasos li{position:relative;padding:20px 9px 0 0;color:var(--muted);overflow-wrap:break-word}
.dp-pasos li::before{content:'';position:absolute;left:0;top:0;width:12px;height:12px;border-radius:50%;background:var(--muted)}
.dp-pasos li::after{content:'';position:absolute;left:18px;right:6px;top:5px;height:2px;background:var(--line2)}
.dp-pasos li:last-child::after{display:none}
.dp-pasos b{display:block;font-size:14px;font-weight:700;color:var(--txt)}
.dp-pasos span{display:block;margin-top:2px}
.dp-pasos .va::before{background:var(--c);box-shadow:0 0 0 4px color-mix(in srgb,var(--c) 25%,transparent)}
.dp-pasos .va b,.dp-pasos .fin b{color:var(--c)}
.dp-pasos .fin::before{background:var(--c)}
.dp-pasos .no::before{background:none;box-shadow:inset 0 0 0 2px var(--line2)}
.dp-pasos .no b{font-weight:500;color:var(--muted)}
.dp-hace{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:0}
.dp-hace label{display:flex;align-items:center;gap:4px;height:42px;padding:0 11px;border:1px solid var(--line2);border-radius:10px;background:var(--bg2);color:var(--muted);font-size:14px}
.dp-hace label:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.dp-hace :is(input,select){height:40px;max-width:100%;padding:0;border:0;outline:0!important;background:none;color:var(--txt);font:inherit}
.dp-hace select option{background:var(--panel-solid);color:var(--txt)}
.dp-hace input{width:128px}
.dp-hace .larga{flex:1 1 240px}
.dp-hace .larga input{width:100%}
.dp-hace :is(.btn-acc,.btn-sec){min-height:42px;font-size:14px}
.dp-enlace{min-height:36px;padding:0 4px;border:0;background:none;color:var(--accent-ink);font:inherit;font-size:14px;font-weight:600;cursor:pointer}
.dp-enlace:hover{text-decoration:underline}
.dp-enlace:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.dp-ver-h summary{min-height:36px;display:flex;align-items:center;font-size:14px;font-weight:700;color:var(--muted);cursor:pointer}
.dp-ver-tabs{flex:none;align-self:stretch;margin:11px 14px;overflow-x:auto}
.dp-ver-tabs button{flex:1 0 auto;min-height:40px;white-space:nowrap}
.dp-lleva{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:7px 14px;padding:11px 14px;border-bottom:1px solid var(--line);font-size:14px;line-height:1.45;color:var(--muted)}
.dp-lleva:empty{display:none}
.dp-lleva b{color:var(--txt)}
.dp-lleva span{flex:1 1 220px}
@media (min-width:900px){
  .dp-velo.dp-ver{justify-content:center;align-items:center;padding:18px}
  .dp-ver .dp-panel{width:min(1160px,100%);height:min(780px,100%);border:1px solid var(--line2);border-radius:16px;overflow:hidden}
  .dp-ver-c{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
  .dp-ver-lado{display:none}
  .dp-ver-iz{padding:18px}
  .dp-ver-de{border-left:1px solid var(--line)}
}
@media (max-width:899px){
  .dp-ver .dp-panel{width:100%;border-left:0}
  .dp-ver-c[data-lado="iz"]>.dp-ver-de,.dp-ver-c[data-lado="de"]>.dp-ver-iz{display:none}
}
@media (max-width:560px){
  .dp-pasos{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 0}
  .dp-pasos li:nth-child(2)::after{display:none}
  .dp-hace :is(.btn-acc,.btn-sec){flex:1 1 auto;min-height:44px}
}
#dp-f{font-size:13px;gap:14px}
#dp-f .dp-paso{gap:9px}
.dp-cols,.dp-izq,.dp-der{display:flex;flex-direction:column;gap:18px;min-width:0}
.dp-cabz{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:7px;min-height:40px}
.dp-cabz .dp-acc{gap:6px}
#dp-f .dp-cabz h4{display:flex;align-items:center;gap:7px;margin:0;font-size:15px;font-weight:800;letter-spacing:-.01em;color:var(--txt)}
#dp-f .dp-cabz h4 b{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--accent-soft);color:var(--accent-ink);font-size:13px}
.dp-cabz .dp-bt{padding:4px 10px}
.dp-fin{display:flex;flex-wrap:wrap;align-items:flex-start;gap:7px 18px}
.dp-fin .dp-mas-op{flex:1 1 250px}
.dp-fin .dp-mas-op[open]{flex-basis:100%}
#dp-f .dp-campo>span:first-child,#dp-f .dp-ops>span,#dp-f .dp-et{font-size:13px;font-weight:700;letter-spacing:0;text-transform:none;color:var(--muted)}
#dp-f .dp-campo input,#dp-f .dp-campo textarea,#dp-f .dp-campo select,#dp-f .dp-busca input,#dp-f .dp-fecha{min-height:46px;font-size:14px}
#dp-f .dp-campo>.dp-busca{font-size:14px;font-weight:400;letter-spacing:0;text-transform:none;color:var(--txt)}
#dp-f .dp-linea,#dp-f .dp-nota,#dp-f .dp-check,#dp-f .dp-mas-op summary,#dp-f .dp-hab-cab,#dp-f .dp-step small,#dp-f .dp-ss-v b,#dp-f .dp-ss-v p,#dp-f .dp-link,#dp-f .dp-apto-nom,#dp-f .dp-apto-meta,#dp-f .dp-apto-est small,#dp-f .dp-chip,#dp-f .btn-sm{font-size:13px;letter-spacing:0}
#dp-f .dp-linea>i{margin-right:4px;color:var(--accent-ink)}
#dp-f .dp-ops{gap:7px}
#dp-f .dp-op{min-height:44px;min-width:44px;padding:4px 14px;border-radius:10px;font-size:13px;font-weight:600}
#dp-f .dp-op small{display:block;font-size:13px;font-weight:400}
#dp-f .dp-op:disabled{cursor:not-allowed;border-style:dashed;color:var(--muted)}
#dp-f .dp-op:disabled:hover{border-color:var(--line2)}
#dp-f .dp-step{flex-direction:column;align-items:stretch;gap:6px;min-height:0}
#dp-f .dp-step>span:first-child{font-size:14px;line-height:1.3}
#dp-f .dp-step small{display:block}
#dp-f .dp-step-c{display:flex;align-items:center}
#dp-f .dp-step-c button{flex:1 1 0;width:auto;min-width:0;height:44px;font-size:18px}
#dp-f .dp-step-c input{flex:1 1 34px;width:34px;height:44px;font-size:16px}
#dp-f .dp-hab{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;padding:9px 11px 11px}
#dp-f .dp-hab-cab,.dp-eds{grid-column:1/-1}
.dp-eds{display:flex;flex-wrap:wrap;gap:7px 14px}
#dp-f .dp-masc{margin-top:9px;align-items:center}
#dp-f .dp-masc .dp-step-c output{flex:1 1 34px;text-align:center;font-size:16px;font-weight:600}
.dp-masc-l{grid-column:2/-1;display:grid;gap:7px}
#dp-f .dp-masc-l input{flex:1 1 110px;min-width:0;height:44px;padding:8px 10px;border:1px solid var(--line2);border-radius:10px;background:var(--bg2);color:var(--txt);font:inherit;font-size:16px}
#dp-f .dp-x{width:44px;height:44px}
#dp-f .btn-acc,#dp-f .btn-sm,#dp-f .dp-link{min-height:44px}
.dp-gru{display:grid;gap:7px}
.dp-ed{display:flex;align-items:center;gap:7px;font-size:13px;color:var(--muted)}
.dp-ed[data-abierta]{display:grid;flex:1 1 100%}
#dp-f .dp-ed[data-abierta] .dp-ops{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px}
#dp-f .dp-ed[data-abierta] .dp-op{min-width:0;padding:0}
.dp-ed.falta>span{color:var(--danger);font-weight:700}
.dp-fil{padding-top:7px;border-top:1px solid var(--line);font-size:13px}
.dp-bt{display:inline-flex;align-items:center;justify-content:center;gap:7px;justify-self:start;align-self:flex-start;min-height:44px;padding:4px 14px;border:1px solid var(--line2);border-radius:10px;background:transparent;color:var(--accent-ink);font:inherit;font-size:13px;font-weight:700;text-align:left;cursor:pointer;transition:border-color .16s,background .16s}
.dp-bt:hover:not(:disabled){border-color:var(--accent-ink);background:var(--accent-soft)}
.dp-bt:disabled{opacity:.5;cursor:default}
.dp-foto{position:relative;flex:none;display:grid;place-items:center;width:52px;height:52px;border-radius:10px;overflow:hidden;background:var(--accent-soft);color:var(--accent-ink);font-size:16px}
.dp-foto img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#dp-f .dp-ta{gap:9px;padding:11px;border-radius:14px;background:var(--panel)}
.dp-ta .dp-elegido-cab{flex-wrap:wrap;align-items:center;gap:7px 11px}
.dp-ta .dp-elegido-cab>div{flex:1 1 0;min-width:120px}
.dp-ta .dp-elegido-cab .dp-foto{width:56px;height:56px;font-size:18px}
.dp-ta .dp-elegido-cab .dp-ta-est{order:8;flex:1 1 0;min-width:170px}
.dp-ta .dp-elegido-cab .dp-bt[data-abrir]{order:9;align-self:center}
.dp-ta.plegada .dp-elegido-cab .dp-foto{width:48px;height:48px}
.dp-ta .dp-elegido-cab b{font-size:15px;line-height:1.25;overflow-wrap:anywhere}
.dp-ta .dp-elegido-cab small{font-size:13px}
.dp-ta-est{--c:var(--muted);display:flex;flex-wrap:wrap;align-items:center;gap:7px}
.dp-ta[data-e="listo"] .dp-ta-est{--c:var(--green)}.dp-ta[data-e="falta"] .dp-ta-est{--c:var(--amber)}.dp-ta[data-e="no"] .dp-ta-est{--c:var(--danger)}.dp-ta[data-e="marg"] .dp-ta-est{--c:var(--blue)}
.dp-ta-chip{padding:4px 11px;border-radius:10px;background:color-mix(in srgb,var(--c) 14%,transparent);color:var(--txt);font-size:13px;font-weight:700;line-height:1.4}
.dp-ta-chip i{color:var(--c)}
#dp-f .dp-ta[data-e="falta"]{border-color:var(--amber)}
#dp-f .dp-ta[data-e="no"]{border-color:var(--danger)}
.dp-rep{display:flex;flex-wrap:wrap;align-items:baseline;gap:9px;padding:9px 11px;border-radius:10px;background:var(--bg2);font-size:13px;line-height:1.45;color:var(--txt)}
.dp-rep>i{color:var(--accent-ink)}
.dp-rep>span{flex:1;min-width:0}
#dp-f .dp-busca{display:flex;align-items:center;gap:7px}
#dp-f .dp-busca>i{position:absolute;left:14px;color:var(--muted);pointer-events:none}
#dp-f .dp-busca>i+input{padding-left:38px}
.dp-bl{position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:4;display:block;max-height:340px;overflow:auto;border:1px solid var(--line2);border-radius:12px;background:var(--panel-solid);box-shadow:0 12px 30px rgba(0,0,0,.35)}
#dp-f .dp-bl>.dp-et{display:block;padding:11px 14px 4px}
.dp-bl button{display:flex;align-items:center;gap:11px;width:100%;min-height:48px;padding:7px 11px;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--txt);font:inherit;font-size:14px;text-align:left;cursor:pointer}
.dp-bl button:last-child{border-bottom:0}
.dp-bl button:hover,.dp-bl button[aria-selected="true"]{background:var(--accent-soft)}
.dp-bl button>span:not(.dp-foto){flex:1;min-width:0;font-weight:700}
.dp-bl small{display:block;font-size:13px;font-weight:400;color:var(--muted)}
.dp-bl em{flex:none;font-style:normal;font-size:13px;font-weight:800;color:var(--green)}
.dp-bl button>i{color:var(--accent-ink)}
.dp-ppie:has(#dp-res) .dp-resumen{flex:1 1 100%;font-size:13px}
.dp-ppie:has(#dp-res) .btn-acc,.dp-ppie:has(#dp-res) .btn-sec{min-height:44px;font-size:14px}
#dp-res b{display:block;color:var(--txt)}
#dp-res [data-aviso-env] span{display:block;margin-top:4px}
#dp-res .ambar i{color:var(--amber)}
/* En el teléfono todo va en una columna y lo opcional queda al final; en computadora va abajo a la izquierda. */
.dp-izq{display:contents}
.dp-der{order:1}
.dp-fin{order:2}
#dp-f .dp-check{cursor:pointer}
:is(.dp-check,.dp-alos) input{appearance:none;flex:none;display:grid;place-items:center;width:22px;height:22px;margin:0;border:1.5px solid color-mix(in srgb,var(--txt) 45%,transparent);border-radius:7px;background:transparent;cursor:pointer}
:is(.dp-check,.dp-alos) input:checked{border-color:var(--accent);background:var(--accent)}
:is(.dp-check,.dp-alos) input:checked::before{content:"";width:11px;height:6px;border:solid var(--on-accent);border-width:0 0 2.5px 2.5px;transform:translateY(-1.5px) rotate(-45deg)}
:is(.dp-check,.dp-alos) input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
/* Sugerencias con foto: llenan la columna mientras no hay nada elegido; después queda una tira corta para agregar otro. */
.dp-gal{display:flex;flex-direction:column;gap:9px;min-width:0}
.dp-gal[hidden]{display:none}
.dp-gal-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
.dp-gc{position:relative;display:flex;flex-direction:column;min-width:0;padding:0;overflow:hidden;border:1px solid var(--line2);border-radius:14px;background:var(--panel);color:var(--txt);font:inherit;text-align:left;cursor:pointer;transition:border-color .16s,background .16s}
.dp-gc:hover{border-color:var(--accent-ink);background:var(--accent-soft)}
.dp-gc:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.dp-gc .dp-foto{width:100%;height:auto;aspect-ratio:16/10;border-radius:0;font-size:22px}
.dp-gc-t{flex:none;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 9px;min-width:0;padding:9px 11px 11px}
.dp-gc-t b{flex:1 1 100%;font-size:14px;font-weight:800;line-height:1.3;overflow-wrap:anywhere}
.dp-gc-t small{min-width:0;font-size:13px;color:var(--muted)}
.dp-gc em{flex:none;color:var(--green);font-size:13px;font-style:normal;font-weight:800}
.dp-gc em:empty{display:none}
.dp-gc.vacia{min-height:150px;cursor:default;opacity:.5}
.dp-gal.corta .dp-gc{flex-direction:row;align-items:center;padding:7px 11px 7px 7px}
.dp-gal.corta .dp-gc .dp-foto{flex:none;width:48px;height:48px;aspect-ratio:auto;border-radius:9px;font-size:16px}
.dp-gal.corta .dp-gc-t{flex:1;padding:0 9px}
.dp-gal.corta .dp-gc>i{margin-left:9px;color:var(--accent-ink)}
@media (max-width:899px){
  .dp-gal .dp-gc:nth-child(n+5),.dp-gal.corta .dp-gc:nth-child(n+4){display:none}
  .dp-gal.corta .dp-gal-g{grid-template-columns:1fr}
}
@media (min-width:900px){
  /* Ventana centrada, no un cajón pegado a la derecha. Alto fijo: no salta al elegir. */
  .dp-velo:has(#dp-f){justify-content:center;align-items:center;padding:18px}
  .dp-panel:has(#dp-f){width:min(1160px,100%);height:min(780px,100%);border:1px solid var(--line2);border-radius:16px;overflow:hidden}
  .dp-izq{display:flex;background:color-mix(in srgb,var(--txt) 3%,var(--panel-solid))}
  .dp-der{background:var(--panel-solid)}
  .dp-izq>*,.dp-der>*{flex:none}
  .dp-izq .dp-fin{flex-flow:column nowrap;align-items:stretch;gap:7px;margin-top:auto;padding-top:11px;border-top:1px solid var(--line)}
  .dp-izq .dp-fin .dp-mas-op{flex:none}
  .dp-gal:not(.corta){flex:1 1 0;min-height:415px}
  .dp-gal:not(.corta) .dp-gal-g{flex:1 1 0;min-height:0;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(160px,240px);align-content:start}
  .dp-gal:not(.corta) .dp-gc .dp-foto{flex:1 1 84px;min-height:84px;aspect-ratio:auto}
  .dp-gal.corta{margin-top:auto;padding-top:11px;border-top:1px solid var(--line)}
  .dp-cuerpo:has(>#dp-f){padding:0;overflow:hidden}
  #dp-f{flex:1;min-height:0;gap:0}
  #dp-f>.dp-nota{margin:11px 18px 0}
  .dp-cols{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,430px) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:0}
  .dp-izq,.dp-der{overflow:auto;overscroll-behavior:contain;padding:14px 18px}
  .dp-der{border-left:1px solid var(--line)}
  #dp-f .dp-op,#dp-f .dp-bt,#dp-f .dp-ta .dp-x{min-height:40px}
  #dp-f .dp-ta .dp-x{width:40px;height:40px}
  .dp-ta .dp-elegido-cab{flex-wrap:nowrap}
  .dp-ta .dp-elegido-cab .dp-ta-est{order:0;flex:0 1 auto;min-width:0;max-width:46%;justify-content:flex-end}
  .dp-ta .dp-elegido-cab .dp-bt[data-abrir]{order:0;flex:none}
  .dp-ta>.dp-gru:not(:has(>.dp-fil)),.dp-ta .dp-fil{grid-template-columns:96px minmax(0,1fr);align-items:start}
  .dp-ta>.dp-gru:not(:has(>.dp-fil))>.dp-et,.dp-ta .dp-fil>span{padding-top:10px}
  .dp-ta>.dp-gru:not(:has(>.dp-fil))>.dp-bt{grid-column:2}
  #dp-f .dp-apto-grid{grid-template-columns:repeat(auto-fill,minmax(134px,1fr))}
  .dp-der .dp-bl{max-height:300px}
  .dp-cq:not([hidden]){grid-template-columns:minmax(0,1fr) auto;align-items:end}
  .dp-cq>.dp-linea{grid-column:1/-1}
  .dp-ppie:has(#dp-res) .dp-resumen{flex:1 1 0}
}
/* La sección llega hasta abajo de la ventana. Como en Correo: .main mide la ventana (entre --zoom) y la sección llena lo que
   sobra. Las clases dp-* de <body> las pone marcarVista(): el pie y los botones flotantes viven fuera de la sección. */
@media (min-width:761px){
  body.dp-en-chats .foot-note{display:none}
  body.dp-en-chats .main{display:flex;flex-direction:column;height:calc(100vh / var(--zoom,1));height:calc(100dvh / var(--zoom,1))}
  body.dp-en-chats :is(#sec-disponibilidad,#disponibilidad-root,.dp-marco){flex:1;min-height:0;display:flex;flex-direction:column}
  body.dp-en-chats .dp-dock{flex:1;min-height:0}
  .dp-top{margin-bottom:9px}
  /* En grande, a la derecha queda la franja de los botones flotantes: ni «Enviar» ni los mensajes pasan por debajo. */
  .dp-dock[data-modo="grande"] .dp-ct{--dp-izq:max(18px,calc((100% - 900px) / 2));--dp-der:max(92px,calc((100% - 900px) / 2))}
  .dp-barra{margin-right:78px}
}
/* Computadora: los chats van fijos a la izquierda y el tablero corre a su lado. En grande, los chats tapan el tablero sin moverlo:
   la lista queda en el mismo sitio y con el mismo ancho, y no hay que volver a acomodar las tarjetas. */
@media (min-width:821px){
  .dp-solo-tel{display:none}
  body.dp-activa .foot-note{display:none}
  body.dp-activa .main{display:flex;flex-direction:column;height:calc(100vh / var(--zoom,1));height:calc(100dvh / var(--zoom,1))}
  body.dp-activa :is(#sec-disponibilidad,#disponibilidad-root){flex:1;min-height:0;display:flex;flex-direction:column}
  body.dp-activa .dp-marco{--dp-dock:clamp(300px,28%,380px);display:block;position:relative;flex:1;min-height:0}
  .dp-vista{position:absolute;inset:0 0 0 calc(var(--dp-dock) + 11px);display:flex;flex-direction:column;overflow:auto;overscroll-behavior:contain;container:dp-vista / inline-size}
  .dp-marco:not(:has(.dp-dock)) .dp-vista{left:0}
  .dp-marco[data-dock="rail"] .dp-vista{left:59px}
  .dp-vista>*{flex:none}
  .dp-vista>.dp-grupo:last-child,.dp-vista>.dp-rank{padding-bottom:92px}
  .dp-vista>.dp-kanban{flex:1 0 360px;min-height:360px;grid-template-rows:minmax(0,1fr);align-items:stretch}
  .dp-dock{position:absolute;inset:0 auto 0 0;z-index:6;width:var(--dp-dock)}
  .dp-dock[data-modo="rail"]{width:48px}
  .dp-dock[data-modo="rail"]>:not(.dp-dk-rail){display:none}
  .dp-dock[data-modo="rail"]>.dp-dk-rail{display:flex}
  .dp-dock[data-modo="grande"]{width:100%}
  .dp-dock[data-modo="grande"] .dp-chats{grid-template-columns:var(--dp-dock) minmax(0,1fr)}
  .dp-dock[data-modo="grande"] [data-chats-modo="rail"]{display:none}
  .dp-dock[data-modo="lado"] .dp-chats{grid-template-columns:minmax(0,1fr)}
  .dp-dock[data-modo="lado"] .dp-cl{border-right:0}
  .dp-dock[data-modo="lado"] .dp-chats:not(.con-hilo) .dp-ct,.dp-dock[data-modo="lado"] .dp-chats.con-hilo .dp-cl{display:none}
  .dp-dock[data-modo="lado"] .dp-ct-volver{display:block}
  .dp-dock[data-modo="lado"] .dp-ct-cuerpo .dp-msg{max-width:90%}
  .dp-dock[data-modo="lado"] .dp-ct-est{flex-wrap:wrap}
  .dp-col{min-height:0}
  .dp-col-l{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain}
  /* El botón flotante del chat queda debajo de la lista, nunca encima de una tarjeta. */
  .dp-col:last-child .dp-col-l{margin-bottom:84px}
}
@container dp-vista (max-width:860px){
  .dp-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .dp-mini-n small{display:none}
}
@container dp-vista (max-width:680px){
  .dp-kanban{grid-template-columns:repeat(4,minmax(200px,1fr));overflow-x:auto}
}
/* Teléfono: la lista corre con la página; un chat abierto ocupa toda la pantalla, también con el teclado (--dp-alto, medirAlto()). */
@media (max-width:760px){
    .dp-chats:not(.con-hilo) .dp-cl-l{overflow:visible}
  body.dp-en-hilo :is(.chat-fab,.calc-fab,.lyra-fab,.chat-globo,.lyra-globo,.mobile-brand,.nav-tabs-sec,.foot-note,#recordatorios-banner-m,#disponibilidad-root .dp-top){display:none!important}
  body.dp-en-hilo .main{padding:0!important}
  body.dp-en-hilo .dp-dock{border:0;border-radius:0}
  body.dp-en-hilo .dp-chats{flex:none;height:calc(var(--dp-alto,100dvh) - var(--chat-pie,0px));padding-top:env(safe-area-inset-top,0px)}
  body.con-vp.dp-en-hilo .dp-chats{height:calc(var(--dp-alto,100dvh) - var(--vp-h,56px) - var(--chat-pie,0px));padding-top:0}
  .dp-chats .dp-ct-cab{padding:9px 11px}
  .dp-dock .dp-ct{--dp-izq:11px;--dp-der:11px}
  .dp-chats .dp-ct-pie{padding-bottom:calc(11px + var(--safe-b,0px))}
  body.bi-on:not(.teclado) .dp-chats .dp-ct-pie{padding-bottom:11px}
  body.teclado .dp-chats .dp-ct-est:not(.cerrada){display:none}
  body.dp-en-hilo #toasts{bottom:auto;top:calc(8px + env(safe-area-inset-top,0px))}
  .dp-barra{bottom:calc(11px + var(--safe-b,0px) + var(--bi-h,0px))}
  body.dp-con-barra :is(.chat-fab,.calc-fab,.lyra-fab){display:none!important}
}
@media (max-width:1100px) and (min-width:821px){
  .dp-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .dp-mini-n small{display:none}
}
@media (max-width:820px){
  .dp-top .dp-seg{width:100%;overflow-x:auto}
  .dp-top .dp-seg button{flex:1 0 auto;min-height:40px;white-space:nowrap}
  .dp-dock:not([data-modo="grande"]),.dp-dk-cab,.dp-marco[data-grande] .dp-vista{display:none}
  .dp-chats{grid-template-columns:minmax(0,1fr)}
  .dp-ver-chat{min-height:44px;padding:2px 14px}
  .dp-chats .dp-cl{border-right:0}
  .dp-chats:not(.con-hilo) .dp-ct,.dp-chats.con-hilo .dp-cl{display:none}
  .dp-chats .dp-ct-volver{display:block}
  .dp-tabs{display:flex}
  .dp-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .dp-kpi{padding:9px 11px}
  .dp-kpi>i{display:none}
  .dp-rend-g{grid-template-columns:1fr}
  .dp-kanban{grid-template-columns:1fr}
  .dp-kanban .dp-col{display:none}
  .dp-kanban .dp-col.activa{display:flex}
  .dp-form{grid-template-columns:1fr}
  .dp-panel{border-left:0}
  .dp-resumen{flex-basis:100%}
  .dp-modos{grid-template-columns:1fr}
  .dp-mini-l{grid-template-columns:1fr;grid-template-rows:none;grid-auto-flow:row}
  .dp-ly{padding:9px}
  .dp-op,.dp-tabs button,.dp-mas,.dp-pedir,.dp-mini-tog,.dp-x,.dp-step-c button,.dp-tipo-step .dp-step-c button{min-height:44px}
  .dp-pedir,.dp-mini-tog,.dp-x{min-width:44px;width:44px;height:44px}
  .dp-link{padding:10px 0}
}
`;
const COLS = [['en_cola', 'En cola'], ['tomada', 'Tomada'], ['consultando', 'Consultando'], ['respondida', 'Respondida']];
const ESTADO_SOL = { en_cola: 'En cola', tomada: 'Tomada', consultando: 'Consultando', respondida: 'Respondida', cancelada: 'Cancelada' };
const ESTADO_ITEM = { pendiente: 'Pendiente', consultando: 'Consultando', disponible: 'Disponible', no_disponible: 'No disponible', alternativa: 'Alternativa', sin_respuesta: 'Sin respuesta (48 h)' };
const COLOR_ITEM = { consultando: 'azul', disponible: 'verde', no_disponible: 'rojo', alternativa: 'ambar', sin_respuesta: 'rojo' };
const UNIDAD = { noche: 'por habitación / noche', persona_noche: 'por persona / noche', total: 'total de la estadía', persona_total: 'por persona (estadía)' };
const UNIDAD_FULL_DAY = { persona_total: 'por persona', total: 'total del grupo' };
const esFullDay = s => s.tipo_servicio === 'full_day';
const fechaSolicitud = s => esFullDay(s) ? fCorta(s.check_in) : `${fCorta(s.check_in)} → ${fCorta(s.check_out)}`;
const fechasConsulta = s => esFullDay(s) ? `Fecha del Full Day: ${fCorta(s.check_in)}`
  : `Entrada ${fCorta(s.check_in)} · Salida ${fCorta(s.check_out)} (${plural(noches(s), 'noche')})`;
const CANALES = { crm: 'CRM', cotizacion: 'Cotización', lead: 'Lead', lyra_crm: 'Lyra', lyra_telegram: 'Lyra · Telegram', lyra_whatsapp: 'Lyra · WhatsApp', web: 'Página web' };
const ERRORES = {
  ya_pedida: 'Ya pediste ese alojamiento con esas fechas y sigue abierta', faltan_fechas: 'Faltan las fechas', fechas_invalidas: 'Fechas inválidas',
  entrada_en_el_pasado: 'La entrada ya pasó', salida_antes_de_entrada: 'La salida tiene que ser después de la entrada', demasiadas_noches: 'Máximo 60 noches',
  faltan_habitaciones: 'Agrega al menos una habitación', habitacion_invalida: 'Revisa las habitaciones (1 a 12 adultos cada una)', edad_invalida: 'Edad de niño inválida (0 a 17)',
  personas_invalidas: 'Máximo 60 personas', falta_alojamiento: 'Agrega al menos un alojamiento', mascotas_invalidas: 'Indica qué mascota llevan', demasiados_alojamientos: 'Máximo 10 alojamientos',
  destino_vacio: 'Escribe el destino', destino_ambiguo: 'Hay varios destinos con ese nombre: sé más específico', destino_sin_alojamientos: 'No hay alojamientos con tarifa vigente y sin stop sale en ese destino',
  lead_no_disponible: 'Ese lead no está disponible', cotizacion_no_existe: 'La cotización no existe', ya_cerrada: 'La solicitud ya está cerrada',
  full_day_fecha_unica: 'El Full Day tiene una sola fecha', grupo_full_day_invalido: 'Revisa las cantidades del grupo',
  producto_no_es_excursion: 'Elige una excursión del tarifario', producto_no_es_alojamiento: 'Elige un alojamiento',
  no_existe: 'No existe', estado_invalido: 'Elige una respuesta', precio_invalido: 'Precio inválido', falta_alternativa: 'Escribe la alternativa',
  alternativas_invalidas: 'Alternativas inválidas', moneda_invalida: 'Moneda inválida', alternativa_no_existe: 'Esa alternativa no existe',
  producto_no_existe: 'Ese alojamiento no está en el tarifario', ya_tomada: 'Otro admin ya la tomó', sin_items: 'Elige al menos un alojamiento',
  items_no_disponibles: 'Algún alojamiento ya no está abierto: recarga', no_tomada: 'Nadie la tenía tomada', destino_invalido: 'Ese admin no está activo',
  padre_no_disponible: 'La solicitud original no está disponible', item_no_existe: 'Ese alojamiento ya no está en la solicitud',
  requiere_plan: 'Elige el plan del alojamiento', plan_no_vigente: 'Ese plan ya no está vigente en el tarifario',
  requiere_habitacion: 'Elige la habitación y la distribución por habitación', distribucion_invalida: 'Revisa la distribución por habitación (tipo y personas)',
  distribucion_no_coincide: 'La distribución por habitación no coincide con las personas de la solicitud', habitacion_no_vigente: 'Esa habitación ya no está vigente en el tarifario',
  min_pax_habitacion: 'Esa habitación pide un mínimo de personas que no se cumple', capacidad_habitacion: 'Hay más adultos de los que admite esa habitación',
  requiere_apartamento: 'Elige el apartamento del alojamiento', apartamento_no_vigente: 'Ese apartamento ya no está vigente en Apartamentos',
  web_requiere_total: 'Es una compra de la web sin precio automático: carga el precio total de venta, en USD o EUR',
  web_excede_tope: 'Ese total pasa el máximo que se puede pagar en la web',
};
// Lyra consulta al proveedor (Edge Function lyra-proveedores, 2026-11-23).
const ESTADO_LYRA = { esperando: ['Lyra espera respuesta', 'azul'], repreguntada: ['Lyra repreguntó', 'azul'], respondida: ['Respondió a Lyra', 'verde'],
  sin_respuesta: ['No respondió', 'rojo'], escalada: ['Necesita un humano', 'ambar'], pausada: ['La lleva un admin', ''], cerrada: ['Cerrada', ''] };
const TEMA_PROV = { tarifa: 'Tarifas', promocion: 'Promoción', politica: 'Políticas', cierre_ventas: 'Cierre de cupo', pago: 'Pagos', reclamo: 'Reclamo', negociacion: 'Negociación', reserva: 'Reserva', pregunta: 'Pregunta', aviso: 'Aviso' };
const ERRORES_LYRA = {
  lyra_apagada: 'Lyra está apagada para proveedores', ya_consultando_lyra: 'Lyra ya tiene una consulta en curso para esos alojamientos', canal_invalido: 'Elige WhatsApp o correo', destino_invalido: 'Revisa el WhatsApp o el correo del proveedor',
  varios_proveedores: 'Esos alojamientos son de proveedores distintos', sin_proveedor: 'Elige el proveedor', tope_diario: 'Lyra llegó al tope de mensajes de hoy',
  fechas_distintas_whatsapp: 'Por WhatsApp el primer mensaje admite una sola fecha: consulta cada fecha por separado o usa correo',
  remitente_sin_gmail: 'El correo de la empresa está desconectado del CRM: reconéctalo en Correo', sin_remitente: 'Falta el correo remitente de Lyra',
  ventana_cerrada: 'WhatsApp no deja escribir libre a ese número ahora', mensaje_largo: 'El mensaje es demasiado largo', no_activa: 'Esa consulta ya no está activa',
  destino_ocupado: 'Ese proveedor ya tiene una consulta de Lyra en curso: termínala o espera su respuesta', prueba_invalida: 'Modo de prueba inválido', sin_texto: 'Escribe lo que diría la posada',
  full_day_consulta_manual: 'Consulta el Full Day por WhatsApp desde esta solicitud', no_existe: 'Esa prueba ya no existe', no_configurado: 'Lyra no está configurada',
  chat_manual: 'Ese chat lo lleva una persona: devuélveselo a Lyra en «Chats con proveedores» y vuelve a intentar', envio_apagado: 'Los mensajes a proveedores están apagados',
  envio_rechazado: 'WhatsApp no aceptó el mensaje. Tu texto sigue aquí: intenta otra vez en un momento', sin_mensaje: 'Escribe el mensaje', no_autorizado: 'Solo un administrador puede escribirle al proveedor',
  sin_confirmar: 'No sabemos si el mensaje salió. Pregunta o espera respuesta antes de mandarlo otra vez, para que no le llegue dos veces',
};
const MODOS_LYRA = [[null, 'De verdad', 'fa-paper-plane', 'Lyra escribe al proveedor y carga la respuesta en la solicitud.'],
  ['posada', 'Prueba con la posada', 'fa-flask', 'El mensaje sale de verdad, pero la respuesta no toca la solicitud ni avisa al asesor.'],
  ['simulada', 'Simulada', 'fa-vial', 'No sale nada: escribes como la posada y ves qué contesta Lyra y qué cargaría.']];
const ESTADO_CARGA = { disponible: ['Cargaría: disponible', 'verde'], no_disponible: ['Cargaría: no disponible', 'rojo'], alternativa: ['Cargaría: alternativa', 'ambar'] };
const DIA = 864e5;
const hoyISO = () => new Date(Date.now() - 4 * 36e5).toISOString().slice(0, 10);
const fCorta = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '';
const noches = s => Math.round((new Date(s.check_out) - new Date(s.check_in)) / DIA);
const hace = t => { const m = Math.max(0, Math.round((Date.now() - new Date(t)) / 6e4)); return m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : Math.floor(m / 1440) + ' d'; };
const hora = t => new Date(t).toLocaleString('es-VE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Caracas' });
// Habitación por tipo (2026-12-07): la cantidad de adultos define Sencilla, Doble, Triple, Cuádruple o Familiar.
const TIPOS_HAB = [[1, 'Sencilla'], [2, 'Doble'], [3, 'Triple'], [4, 'Cuádruple'], [5, 'Familiar']];
const tipoHab = n => TIPOS_HAB[Math.max(0, Math.min(4, (+n || 1) - 1))][1];
const cuentaTipos = h => {
  const m = new Map();
  (h || []).forEach(x => { const t = tipoHab(x.adultos); m.set(t, (m.get(t) || 0) + 1); });
  return [...m];
};
const tipoPlural = (t, n) => `${n} ${n === 1 ? t.toLowerCase() : t === 'Familiar' ? 'familiares' : t.toLowerCase() + 's'}`;
const tiposHabTxt = h => cuentaTipos(h).map(([t, n]) => tipoPlural(t, n)).join(' + ');
// Edad vacía = el asesor no la cargó (antes salía «0 años» desde Cotizaciones).
const ninosTxt = ns => ns.map(e => e == null || e === '' ? '?' : e).join(', ');
const habTxt = (h, unidad = 'Hab') => (h || []).map((x, i) => `${unidad} ${i + 1} (${tipoHab(x.adultos)}): ${x.adultos}A` + ((x.ninos || []).length ? `+${x.ninos.length}N (${ninosTxt(x.ninos)} años)` : '') + (x.infantes ? `+${x.infantes}inf` : '')).join(' · ');
const habLargo = (h, unidad = 'Hab') => (h || []).map((x, i) => `${unidad} ${i + 1} (${tipoHab(x.adultos)}): ${x.adultos} adulto${x.adultos > 1 ? 's' : ''}` + ((x.ninos || []).length ? ` + ${x.ninos.length} niño${x.ninos.length > 1 ? 's' : ''} (${ninosTxt(x.ninos)} años)` : '') + (x.infantes ? ` + ${x.infantes} infante${x.infantes > 1 ? 's' : ''}` : '')).join('\n');
const plural = (n, s, p) => `${n} ${n === 1 ? s : (p || s + 's')}`;
// Unidad de alojamiento: si todas las habitaciones de la tarifa son cabañas (p. ej. Cabañas Juanita),
// el formulario de disponibilidad y los mensajes piden disponibilidad por cabaña, no por habitación.
const UNIDAD_HAB = Object.freeze({ singular: 'Habitación', plural: 'Habitaciones', min: 'habitación', minPlural: 'habitaciones', abbr: 'Hab.', pax: 'hab.' });
const UNIDAD_CABANA = Object.freeze({ singular: 'Cabaña', plural: 'Cabañas', min: 'cabaña', minPlural: 'cabañas', abbr: 'Cabaña', pax: 'cabañas' });
const esNombreCabana = s => /^caba(?:ñ|n)a(?:s)?(?:\s|$)/i.test(String(s ?? '').trim());
export const unidadDeHabitaciones = nombres => {
  const xs = [...(nombres || [])].map(s => String(s ?? '').trim()).filter(Boolean);
  return xs.length && xs.every(esNombreCabana) ? UNIDAD_CABANA : UNIDAD_HAB;
};
const normTar = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const normTarTxt = s => normTar(s).replace(/[^a-z0-9]+/g, ' ').trim();
const TAR_OCUP = new Map([
  ['sgl', 1], ['sencilla', 1], ['hab_sgl', 1], ['1_persona', 1],
  ['dbl', 2], ['doble', 2], ['hab_dbl', 2], ['dbl_pax', 2],
  ['tpl', 3], ['trpl', 3], ['triple', 3],
  ['cdp', 4], ['cpl', 4], ['cdl', 4], ['cdpl', 4], ['qdpl', 4], ['cua', 4], ['cuad', 4], ['cuadruple', 4], ['cpl_cua', 4],
  ['qpl', 5], ['quin', 5], ['quint', 5], ['qtp', 5], ['qtpl', 5], ['qui', 5], ['qpl_qui', 5],
  ['sext', 6], ['sex', 6], ['sept', 7], ['octpl', 8],
]);
const TAR_PAX_ADIC = new Set(['pax_adic', 'pax_adicional', 'pax_adic_12', 'extra_pax', 'adic_adt', 'persona_adicional', 'tpl_qdpl_pax_adicional']);
const esNumPrecio = v => v !== null && v !== '' && v !== undefined && typeof v !== 'boolean' && Number.isFinite(Number(v));
const minPaxDe = precios => { const m = String(precios?.min_pax ?? '').match(/\d+/); const n = m ? +m[0] : 0; return n > 1 ? Math.floor(n) : 0; };
const capDePrecios = (precios, fichaCap = 0) => {
  let cap = 0;
  for (const [k, v] of Object.entries(precios || {})) {
    if (!esNumPrecio(v)) continue;
    const key = normTar(k), mx = /^pax_([1-9]\d*)$/.exec(key);
    const n = mx ? +mx[1] : (TAR_OCUP.get(key) || 0);
    if (n > cap) cap = n;
  }
  if (cap > 0 && Object.keys(precios || {}).some(k => TAR_PAX_ADIC.has(normTar(k)) && esNumPrecio(precios[k]) && Number(precios[k]) > 0)) cap += 1;
  return Math.max(cap, Number(fichaCap) || 0);
};
const childMaxDe = precios => {
  let max = null;
  for (const [k, v] of Object.entries(precios || {})) {
    const n = normTar(k);
    const m = /(?:^|_)(?:chd|ninos?)_(\d{1,2})_(\d{1,2})(?:_anos)?$/.exec(n);
    if (m && +m[1] <= +m[2] && +m[2] <= 17) { max = max === null ? +m[2] : Math.max(max, +m[2]); continue; }
    if (n === 'edad_nino' && Array.isArray(v) && v.length === 2 && +v[0] <= +v[1] && +v[1] <= 17) max = max === null ? +v[1] : Math.max(max, +v[1]);
  }
  return max;
};
// `tarifas.habitacion` no siempre nombra una habitación: a veces trae el plan, los días, la temporada o la promoción
// («CARNAVAL Y SEMANA SANTA», Posada Acuario; dueño 2026-12-22). Misma lista que la web: lib/cotizador/nombreHabitacion.ts.
const DIA_SEM = '(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)';
const DIAS_TAR = `(?:todos\\s+los\\s+d[ií]as|${DIA_SEM}\\s*(?:-|–|a|al|y)\\s*${DIA_SEM})`;
const DIAS_PARENTESIS = new RegExp(`\\(\\s*${DIAS_TAR}\\s*\\)`, 'gi');
const DIAS_BORDE = new RegExp(`^${DIAS_TAR}(?=\\s|$)|\\s${DIAS_TAR}$`, 'gi');
const ES_PLAN = /^(?:plan\b.*|american plan\b.*|todo incluido|all inclusive|(?:full|media) pension|pension completa|(?:(?:solo|con) )?(?:alojamiento y )?desayuno(?: incluido)?|solo (?:alojamiento|hospedaje)|cena y desayuno|desayuno y cena)$/;
const ES_FECHA_O_PAQUETE = /^(?:(?:temporada )?(?:super )?(?:alta|baja|media|regular)|\d+ ?n(?:oches?)?|\d+ dias?\b.*|noche adicional\b.*|tarifa\b.*|carnaval\b.*|navidad\b.*|cap\.? ?max\b.*|personas?)$/;
const llanoTar = s => normTar(s).replace(/\s+/g, ' ');
export const nombreSoloHab = (habitacion, plan = '') => {
  const nombre = String(habitacion ?? '').trim().replace(DIAS_PARENTESIS, ' ').trim().replace(DIAS_BORDE, ' ').replace(/\s+/g, ' ').trim(), n = llanoTar(nombre);
  return !n || ES_PLAN.test(n) || ES_FECHA_O_PAQUETE.test(n) || n === llanoTar(plan) ? '' : nombre;
};
export const planDeTarifa = t => String(t.plan ?? '').trim() || (ES_PLAN.test(llanoTar(t.habitacion)) ? String(t.habitacion).trim() : '');
export const limpiarSeleccion = a => {
  // «A + B» es la lista de habitaciones de una cotización combinada; «SUITE + JACUZZI» es un solo nombre.
  const solo = h => String(h ?? '').split(' + ').some(p => nombreSoloHab(p, a.plan)) ? nombreSoloHab(h, a.plan) : '';
  return { ...a, plan: planDeTarifa(a), habitacion: solo(a.habitacion), ...(Array.isArray(a.habsSel) ? { habsSel: a.habsSel.map(solo) } : {}),
    ...(Array.isArray(a.habitaciones_lista) ? { habitaciones_lista: a.habitaciones_lista.map(r => ({ ...r, hab: solo(r?.hab) })) } : {}) };
};
const tarifaUtil = (t, hoy) => t.vigente !== false && !t.necesita_revision && (!t.venta_desde || t.venta_desde <= hoy) && (!(t.venta_hasta || t.fecha_venta_fin) || (t.venta_hasta || t.fecha_venta_fin) >= hoy) && (!t.fecha_fin || t.fecha_fin >= hoy);
export function resumirTarifas(filas, { hoy, stopHab = false, fichaCap = () => 0 }) {
  // Con stop sale o mínimo de personas por habitación, _disp_validar_items compara contra el texto exacto de la tarifa.
  const literal = stopHab || filas.some(t => minPaxDe(t.precios) > 1);
  const x = { planes: new Map(), habs: new Map(), planHabs: new Map(), reglas: new Map(), desde: null, minimos: [], stopHab, literal, habOculta: false };
  filas.filter(t => tarifaUtil(t, hoy)).forEach(t => {
    const crudo = String(t.habitacion || '').trim(), tal = literal || t.productos?.tipo === 'paquete';
    const plan = tal ? String(t.plan || '').trim() : planDeTarifa(t), hab = tal ? crudo : nombreSoloHab(crudo, t.plan);
    const pk = normTar(plan), hk = normTar(hab);
    if (crudo && !hab) x.habOculta = true;
    if (plan && !x.planes.has(pk)) x.planes.set(pk, plan);
    if (hab && !x.habs.has(hk)) x.habs.set(hk, hab);
    if (pk && hk) { if (!x.planHabs.has(pk)) x.planHabs.set(pk, new Set()); x.planHabs.get(pk).add(hk); }
    const min = Number(t.minimo_noches);
    if (min > 1) (Array.isArray(t.ventanas) && t.ventanas.length ? t.ventanas : [{ desde: t.disfrute_desde, hasta: t.fecha_fin }])
      .filter(w => w?.desde && w?.hasta).forEach(w => x.minimos.push({ min, desde: w.desde, hasta: w.hasta, hab: hk, plan: pk }));
    const p = Number(t.precio_desde_usd); if (p > 0 && (x.desde == null || p < x.desde)) x.desde = p;
    const rk = `${pk}|${hk}`; let reg = x.reglas.get(rk);
    if (!reg) x.reglas.set(rk, reg = { minPax: 0, cap: 0, childMax: null });
    reg.minPax = Math.max(reg.minPax, minPaxDe(t.precios));
    reg.cap = Math.max(reg.cap, capDePrecios(t.precios, fichaCap(crudo) || fichaCap(hab)));
    const cm = childMaxDe(t.precios); if (cm !== null) reg.childMax = reg.childMax === null ? cm : Math.max(reg.childMax, cm);
  });
  return x;
}
// Vuelta a la cotización: allá la habitación es el texto exacto de la tarifa, así que se busca la fila de esas fechas.
export function habDeTarifa(filas, { plan = '', nombre = '', actual = '', cubre = () => true } = {}) {
  const n = llanoTar(nombre);
  if (n && llanoTar(nombreSoloHab(nombre, plan)) !== n) return nombre;
  const delPlan = t => t.plan || !plan || !planDeTarifa(t) || normTar(planDeTarifa(t)) === normTar(plan);
  const xs = filas.filter(t => String(t.habitacion || '').trim() && delPlan(t)).map(t => ({ t, k: llanoTar(nombreSoloHab(t.habitacion, t.plan)) }));
  const iguales = xs.filter(x => x.k === n);
  if (!iguales.length) return nombre;
  const posibles = n ? [...iguales, ...xs.filter(x => !x.k)] : iguales;
  return (posibles.find(x => normTar(x.t.habitacion) === normTar(actual)) || posibles.find(x => cubre(x.t)) || iguales[0]).t.habitacion;
}
const habOcupTxt = r => `${r.adultos} adulto${r.adultos === 1 ? '' : 's'}` + ((r.ninos || []).length ? ` + ${r.ninos.length} niño${r.ninos.length === 1 ? '' : 's'} (${ninosTxt(r.ninos)} años)` : '') + (r.infantes ? ` + ${r.infantes} infante${r.infantes === 1 ? '' : 's'}` : '');
const prefDist = (r, i) => esNombreCabana(r?.hab) ? '' : `Hab. ${i + 1}: `;
const distTxt = it => (Array.isArray(it?.habitaciones_lista) ? it.habitaciones_lista : []).map((r, i) => `${prefDist(r, i)}${r.hab} (${habOcupTxt(r)})`).join(' · ');
const distLargo = it => (Array.isArray(it?.habitaciones_lista) ? it.habitaciones_lista : []).map((r, i) => `${prefDist(r, i)}${r.hab} — ${habOcupTxt(r)}`).join('\n');
const unidadDeItem = it => unidadDeHabitaciones([it?.habitacion, ...(Array.isArray(it?.habitaciones_lista) ? it.habitaciones_lista.map(r => r?.hab) : [])]);
const unidadDeSolicitud = s => unidadDeHabitaciones((s?.items || []).flatMap(it => [it?.habitacion, ...(Array.isArray(it?.habitaciones_lista) ? it.habitaciones_lista.map(r => r?.hab) : [])]));
const planesDe = inf => inf ? [...inf.planes.values()] : [];
const habsDePlan = (inf, plan) => {
  if (!inf || !inf.habs.size) return [];
  const pk = normTar(plan), set = pk && inf.planHabs.get(pk);
  const keys = set && set.size ? [...set] : [...inf.habs.keys()];
  return keys.map(k => inf.habs.get(k)).filter(Boolean);
};
const reglaDe = (inf, plan, hab) => {
  if (!inf) return null;
  const hk = normTar(hab), pk = normTar(plan);
  let r = inf.reglas.get(`${pk}|${hk}`);
  if (r) return r;
  if (!pk) for (const [k, v] of inf.reglas) if (k.endsWith(`|${hk}`)) return v;
  return inf.reglas.get(`${pk}|`) || null;
};
const autoRepartoBase = n => {
  n = Math.max(1, Math.min(60, Math.trunc(+n || 1)));
  if (n <= 3) return [n];
  if (n === 4) return [2, 2];
  if (n <= 40) return n % 2 ? [...Array((n - 3) / 2).fill(2), 3] : Array(n / 2).fill(2);
  const q = Math.floor(n / 4), r = n % 4;
  return r === 0 ? Array(q).fill(4) : r === 1 ? [...Array(q - 1).fill(4), 3, 2] : r === 2 ? [...Array(q).fill(4), 2] : [...Array(q).fill(4), 3];
};
// Reparto automático de adultos entre habitaciones. Sin tarifas cargadas aún (inf null) usa el reparto parejo;
// con tarifas respeta la capacidad máxima de las habitaciones del plan elegido.
export function repartoAutomatico(total, { inf = null, plan = '', soloApto = false } = {}) {
  let objetivo = autoRepartoBase(total);
  if (soloApto) {
    const nH = Math.max(1, Math.ceil(total / 12)), base = Math.floor(total / nH), resto = total % nH;
    return Array.from({ length: nH }, (_, j) => base + (j < resto ? 1 : 0)).filter(x => x > 0);
  }
  if (!inf) return objetivo;
  const rooms = habsDePlan(inf, plan);
  const caps = (rooms.length ? rooms : inf.habs.size ? [...inf.habs.values()] : ['']).map(r => reglaDe(inf, plan, r)?.cap || 0).filter(n => n > 0);
  const cap = caps.length ? Math.max(...caps) : 0, minP = Math.max(1, ...[...inf.habs.values()].map(r => reglaDe(inf, '', r)?.minPax || 0));
  if (cap > 0 && !(minP > 1 && total < minP)) {
    const nH = Math.min(20, Math.max(1, Math.ceil(total / cap)));
    if (nH >= Math.max(1, Math.ceil(total / Math.min(cap, total || 1)))) {
      const base = Math.floor(total / nH), resto = total % nH;
      objetivo = Array.from({ length: nH }, (_, j) => base + (j < resto ? 1 : 0)).filter(x => x > 0);
    }
  }
  return objetivo;
}
// Reparto propio de cada alojamiento (2026-12-29): el asesor carga un solo grupo y cada hotel lo acomoda según lo que cabe
// en sus habitaciones. Los niños ocupan plaza (los infantes no); con tarifa de niño, una doble admite además un niño.
const edadesDe = ninos => (ninos || []).map(v => v === '' || v == null ? null : Number(v));
const reglasPosibles = (inf, plan, hab) => {
  if (!inf) return [];
  if (hab) return [reglaDe(inf, plan, hab)].filter(Boolean);
  const rooms = habsDePlan(inf, plan);
  return (rooms.length ? rooms : ['']).map(r => reglaDe(inf, plan, r)).filter(Boolean);
};
const pasaEdad = (edad, regla) => edad !== null && regla?.childMax != null && edad > regla.childMax;
const topeDe = r => !r?.cap ? 0 : r.childMax != null ? Math.max(r.cap, 3) : r.cap;
export function repartoGrupo(grupo, { inf = null, plan = '', hab = '', tipos = null, soloApto = false } = {}) {
  const adultos = Math.max(1, Math.trunc(+grupo?.adultos || 1)), edades = edadesDe(grupo?.ninos), infantes = Math.max(0, Math.trunc(+grupo?.infantes || 0));
  const total = adultos + edades.length, ocup = adultos + edades.filter(e => e === null || e >= 5).length;
  let reglas, base = null;
  if (tipos?.length) {
    const mayor = reglasPosibles(inf, plan, '').sort((a, b) => b.cap - a.cap)[0];
    reglas = tipos.map(t => (t && reglaDe(inf, plan, t)) || mayor || null);
  } else if (soloApto) reglas = repartoAutomatico(adultos, { soloApto }).map(() => null);
  else {
    const xs = reglasPosibles(inf, plan, hab).sort((a, b) => b.cap - a.cap), r = xs.find(x => x.minPax <= ocup) || xs[0] || null;
    if (r?.cap) {
      const pesan = adultos + edades.filter(e => pasaEdad(e, r)).length;
      reglas = Array(Math.max(Math.ceil(pesan / r.cap), Math.ceil(total / topeDe(r)))).fill(r);
    } else { base = autoRepartoBase(adultos); reglas = base.map(() => r); }
  }
  reglas = reglas.slice(0, Math.min(20, adultos));
  const habs = reglas.map((_, j) => ({ adultos: base?.[j] || 1, ninos: [], infantes: 0 })), peso = habs.map(h => h.adultos), gente = [...peso];
  // Va a la que esté más vacía en proporción a lo que admite; primero las que todavía no llegan a su mínimo.
  const elegir = (carga, tope) => habs.map((_, j) => ({ j, falta: gente[j] < (reglas[j]?.minPax || 0), llena: tope(j) > 0 && carga[j] >= tope(j), uso: carga[j] / (tope(j) || 1) }))
    .sort((a, b) => a.llena - b.llena || b.falta - a.falta || a.uso - b.uso || a.j - b.j)[0].j;
  const cap = j => reglas[j]?.cap || 0, tope = j => topeDe(reglas[j]);
  for (let n = peso.reduce((a, b) => a + b, 0); n < adultos; n++) { const j = elegir(peso, cap); habs[j].adultos++; peso[j]++; gente[j]++; }
  const orden = edades.map((e, k) => ({ e, k, grande: reglas.some(r => pasaEdad(e, r)) })).sort((a, b) => b.grande - a.grande || a.k - b.k), destino = [];
  orden.forEach(({ e, k, grande }) => { const j = grande ? elegir(peso, cap) : elegir(gente, tope); if (grande) peso[j]++; gente[j]++; destino[k] = j; });
  edades.forEach((e, k) => habs[destino[k]].ninos.push(e));
  for (let n = 0; n < infantes; n++) habs.reduce((a, b) => b.infantes < a.infantes ? b : a).infantes++;
  return habs;
}
// Mismas reglas que _disp_validar_items: mínimo de personas y tope de adultos por habitación. '' = se puede pedir.
export function problemaReparto(habs, { inf = null, plan = '', tipos = [], uni = UNIDAD_HAB, nombre = '' } = {}) {
  if (!inf) return '';
  for (let j = 0; j < habs.length; j++) {
    const h = habs[j], hab = tipos[j] || '', reg = hab ? reglaDe(inf, plan, hab) : reglasPosibles(inf, plan, '').sort((a, b) => b.cap - a.cap)[0];
    if (!reg) continue;
    const edades = edadesDe(h.ninos), ocup = (+h.adultos || 0) + edades.filter(e => e === null || e >= 5).length, en = habs.length > 1 ? ` En la ${uni.abbr} ${j + 1} hay ${ocup}.` : '';
    if (hab && reg.minPax > 1 && ocup < reg.minPax) return `${hab} es solo para ${reg.minPax} personas o más (mínimo ${reg.minPax}, contando niños desde 5 años).${en}`;
    const mayores = edades.filter(e => pasaEdad(e, reg)).length, ad = (+h.adultos || 0) + mayores;
    if (reg.cap && ad > reg.cap) return `${hab || nombre || 'Este alojamiento'} admite hasta ${reg.cap} adultos por ${uni.min}${mayores ? ' (los niños mayores al rango del hotel cuentan como adultos)' : ''}${habs.length > 1 ? `: en la ${uni.abbr} ${j + 1} hay ${ad}` : ` y hay ${ad}`}.`;
  }
  return '';
}
// Dentro de una solicitud todos los alojamientos comparten reparto (disp_crear y el mensaje de Lyra): se envía una por reparto.
export function agruparEnvio(entradas) {
  const grupos = new Map();
  (entradas || []).forEach(x => {
    const k = JSON.stringify(x.habs.map(h => [h.adultos, h.ninos, h.infantes]));
    if (!grupos.has(k)) grupos.set(k, { habitaciones: x.habs, entradas: [] });
    grupos.get(k).entradas.push(x);
  });
  return [...grupos.values()];
}
const paxTxt = (h, unidad = 'hab.') => {
  const t = (h || []).reduce((a, x) => ({ a: a.a + (+x.adultos || 0), n: a.n + (x.ninos || []).length, i: a.i + (+x.infantes || 0) }), { a: 0, n: 0, i: 0 });
  return [plural(t.a, 'adulto'), t.n && plural(t.n, 'niño'), t.i && plural(t.i, 'infante')].filter(Boolean).join(' + ') + ((h || []).length > 1 ? ` · ${h.length} ${unidad}` : '');
};
// Misma forma que en Cotizaciones: [{ tipo, cual }]; `cual` solo cuando es otra.
const MASCOTAS = { perro: 'Perro', gato: 'Gato', ave: 'Ave', otra: 'Otra' };
export const mascotasTxt = ms => {
  const c = new Map();
  (Array.isArray(ms) ? ms : []).forEach(m => { const n = m.tipo === 'otra' ? String(m.cual || '').trim().toLowerCase() || 'mascota' : m.tipo; c.set(n, (c.get(n) || 0) + 1); });
  return [...c].map(([n, q]) => q === 1 || /^(perro|gato|ave|mascota)$/.test(n) ? plural(q, n) : `${q} mascotas (${n})`).join(' y ');
};
// leads.personas es texto libre («2», «2 adultos», «{{cuf_…}}»): solo se usa si dice claramente cuántos adultos.
const paxDeLead = p => { const s = String(p || ''), m = s.match(/(\d{1,2})\s*adult/i) || (/ni[ñn]/i.test(s) ? null : s.match(/^\s*(\d{1,2})\s*(personas?|pax)?\s*$/i)); const n = m ? +m[1] : 0; return n >= 1 && n <= 12 ? n : 2; };
const sumarDias = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const TIPOS = ['hotel', 'posada', 'apartamento', 'paquete'];
const iniciales = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
const tono = n => [...String(n || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 5;
const precioCorto = it => `${it.moneda === 'EUR' ? '€' : it.moneda === 'VES' ? 'Bs ' : '$'}${Number(it.precio_confirmado).toLocaleString('es-VE', { maximumFractionDigits: 0 })}`;
const pronto = s => (new Date(s.check_in) - new Date(hoyISO())) / DIA <= 7;
const viejo = it => it.respondida_en && ['disponible', 'alternativa'].includes(it.estado) && Date.now() - new Date(it.respondida_en) > DIA;
// Ranking de proveedores (2026-12-18): cuánto suele tardar cada posada en responder, para
// saber a quién reclamar primero cuando una solicitud se queda parada.
const fmtH = h => h == null ? '—' : h < 1 ? Math.max(1, Math.round(h * 60)) + ' min' : h < 48 ? (h < 10 ? h.toFixed(1).replace('.0', '') : Math.round(h)) + ' h' : Math.round(h / 24) + ' d';
const telWa = t => { let d = String(t || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '58' + d.slice(1); return d.length >= 10 ? d : ''; };
// Búsqueda de alojamiento por nombre (2026-12-07): el asesor escribe rápido y sale del campo sin tocar la lista.
// Se ordena por qué tan bien calza el nombre y, si hay un ganador claro, se elige solo. Lo usan también Cotizaciones,
// Reservas y Vouchers (app.js). Puntaje: 6 nombre exacto, 5 empieza igual, 4 frase al inicio de una palabra,
// 3 frase en cualquier parte, 2 cada palabra empieza una palabra del nombre, 1 con un error de tipeo, 0.5 solo por destino.
export const normAloj = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const GENERICO_ALOJ = /^(hotel|posada|apartamentos?|apto|cabanas?|resort|hostal|villa|club|campamento|casa)\s+/;
const unError = (a, b) => {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
};
export function puntajeAloj(nombre, q, extra = '') {
  const n = normAloj(nombre), s = n.replace(GENERICO_ALOJ, ''), t = normAloj(q).replace(GENERICO_ALOJ, '');
  if (!t) return 1;
  if (n === t || s === t) return 6;
  if (n.startsWith(t) || s.startsWith(t)) return 5;
  if ((' ' + n).includes(' ' + t)) return 4;
  if (n.includes(t)) return 3;
  const ws = t.split(' '), pal = n.split(' ');
  if (ws.every(w => pal.some(p => p.startsWith(w)))) return 2;
  if (ws.every(w => pal.some(p => p.startsWith(w) || w.length >= 4 && (unError(w, p) || unError(w, p.slice(0, w.length)))))) return 1;
  const todo = n + ' ' + normAloj(extra);
  return ws.every(w => todo.includes(w)) ? 0.5 : 0;
}
// Devuelve [{ p, s }] de mayor a menor puntaje; a igual puntaje conserva el orden de entrada (populares, destino, nombre).
// Sugerencias del formulario: lo más pedido primero y, entre iguales, quien responde más rápido. Nunca lo ya elegido.
export function sugeridos(todos, { veces = new Map(), ya = new Set(), dest = '', vel = () => 0, n = 6 } = {}) {
  const v = p => veces.get(Number(p.id)) || 0, por = new Map(), q = normAloj(dest || '');
  todos.forEach(p => { if (p.destino) { const x = por.get(p.destino) || [0, 0]; por.set(p.destino, [x[0] + v(p), x[1] + 1]); } });
  const d = (q && [...por.keys()].find(x => normAloj(x) === q)) || '';
  const destinos = [...por].sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1] || a[0].localeCompare(b[0])).slice(0, 5).map(x => x[0]);
  if (d && !destinos.includes(d)) destinos.splice(4, 1, d);
  const xs = todos.filter(p => !ya.has(Number(p.id)) && (!d || p.destino === d))
    .sort((a, b) => v(b) - v(a) || vel(a) - vel(b) || String(a.nombre).localeCompare(String(b.nombre))).slice(0, n);
  return { dest: d, destinos, xs };
}
export const rankAloj = (lista, q, extraDe = p => p.destino) => lista.map((p, k) => ({ p, k, s: puntajeAloj(p.nombre, q, extraDe(p)) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s || a.k - b.k);
// Ganador claro: nombre exacto único; o el único que empieza así y el resto calza mucho peor; o el único que calza por
// nombre sin otros por destino. «hesperia» (Isla Margarita y Morrocoy) o «roques» (un destino) no se eligen solos.
export function alojClaro(rank, q) {
  const [a, b] = rank || [];
  if (normAloj(q).length < 3 || !a || a.s < 1) return null;
  const s2 = b?.s || 0;
  if (a.s === 6) return s2 < 6 ? a.p : null;
  if (a.s === 5) return s2 < 4 ? a.p : null;
  return !b ? a.p : null;
}
const precioTxt = (it, full = false) => it.precio_confirmado != null ? `${it.moneda === 'EUR' ? '€' : it.moneda === 'VES' ? 'Bs ' : '$'}${Number(it.precio_confirmado).toLocaleString('es-VE', { maximumFractionDigits: 2 })} ${(full ? UNIDAD_FULL_DAY : UNIDAD)[it.precio_unidad] || ''}` : '';

const NOTA_BT_SOLICITUD = 'Cupo bajo solicitud en BT Travel.';

// Calendario de Disponibilidad (2026-12-26): en vez del selector nativo de Android usa el mismo
// calendario del CRM que Cotizaciones (clases cb-cal de index.html), con rango entrada → salida o fecha única.
const DP_MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const dpFechaUtc = iso => new Date(`${iso}T00:00:00Z`);
const dpIsoUtc = d => d.toISOString().slice(0, 10);
const dpMesDe = iso => iso.slice(0, 7) + '-01';
const dpLunes = iso => sumarDias(iso, -((dpFechaUtc(iso).getUTCDay() + 6) % 7));
const dpMoverMes = (iso, n) => { const d = dpFechaUtc(iso), fin = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)); return dpIsoUtc(new Date(Date.UTC(fin.getUTCFullYear(), fin.getUTCMonth(), Math.min(d.getUTCDate(), fin.getUTCDate())))); };
const dpMesLargo = iso => dpFechaUtc(iso).toLocaleDateString('es', { timeZone: 'UTC', month: 'long', year: 'numeric' });
const dpMesCorto = iso => dpFechaUtc(iso).toLocaleDateString('es', { timeZone: 'UTC', month: 'short' }).replace('.', '');
const dpFechaLarga = iso => { if (!iso) return ''; const [y, m, d] = iso.slice(0, 10).split('-'); return `${d} ${DP_MESES[+m - 1]} ${y}`; };
const dpFechaAria = iso => dpFechaUtc(iso).toLocaleDateString('es', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
function pintarBotonesFecha(contenedor) {
  contenedor.querySelectorAll('[data-dp-fecha]').forEach(b => {
    const inp = b.closest('.dp-campo')?.querySelector('input'), txt = b.querySelector('[data-dp-fecha-txt]');
    const v = inp?.value || '';
    if (txt) txt.textContent = v ? dpFechaLarga(v) : 'Elegir fecha';
    b.classList.toggle('vacia', !v);
  });
}
function crearCalendarioDp({ esc }) {
  const doc = document, win = doc.defaultView, SEMANAS = 3;
  const panel = doc.createElement('div');
  panel.id = 'dp-calendario'; panel.className = 'cb-cal'; panel.hidden = true;
  panel.setAttribute('popover', 'manual'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Elegir fechas de la solicitud');
  doc.body.append(panel);
  let estado = null;
  const hoy = () => hoyISO();
  const abierto = () => !!estado && estado.boton.isConnected && panel.isConnected;
  function cerrar(foco = false) {
    if (!estado) return;
    const boton = estado.boton;
    estado = null;
    try { if (panel.matches(':popover-open')) panel.hidePopover(); } catch { /* sin popover */ }
    panel.hidden = true; panel.innerHTML = '';
    boton.setAttribute('aria-expanded', 'false');
    if (foco) boton.focus({ preventScroll: true });
  }
  function escala() { return parseFloat(win.getComputedStyle(doc.body).zoom) || 1; }
  function colocar() {
    if (!abierto()) { cerrar(); return; }
    const z = escala(), movil = win.innerWidth <= 720, vv = win.visualViewport;
    if (movil) {
      const margen = 8, ancho = win.innerWidth, alto = (vv?.height || win.innerHeight), arriba = vv?.offsetTop || 0;
      panel.style.width = `${Math.min(420, (ancho - margen * 2) / z)}px`;
      panel.style.maxHeight = `${Math.max(240, alto / z - margen * 2)}px`;
      const r = panel.getBoundingClientRect();
      const x = Math.max(margen, (ancho - r.width) / 2);
      const y = arriba + Math.max(margen, (alto - r.height) / 2);
      panel.style.left = `${x / z}px`; panel.style.top = `${y / z}px`;
      return;
    }
    const b = estado.boton.getBoundingClientRect();
    const margen = win.innerWidth < 360 ? 0 : 8, ancho = (win.innerWidth - margen * 2) / z;
    panel.style.width = `${Math.min(380, ancho)}px`;
    const r = panel.getBoundingClientRect();
    const x = Math.max(margen, Math.min(b.left, win.innerWidth - r.width - margen));
    const abajo = b.bottom + 6, arriba = b.top - r.height - 6;
    const y = abajo + r.height <= win.innerHeight - margen ? abajo : Math.max(margen, arriba);
    panel.style.left = `${x / z}px`; panel.style.top = `${y / z}px`;
    panel.style.maxHeight = `${(win.innerHeight - margen * 2) / z}px`;
  }
  function diaHtml(iso, etiqueta) {
    const it = estado.it, unico = estado.unico, pasado = iso < hoy();
    const inicio = iso === it.ida, fin = !unico && iso === it.vuelta, dentro = !unico && it.ida && it.vuelta && iso > it.ida && iso < it.vuelta;
    const clase = [inicio && 'inicio', fin && 'fin', dentro && 'rango', pasado && 'pasado'].filter(Boolean).join(' ');
    const nota = inicio ? ', entrada' : fin ? ', salida' : dentro ? ', en la estancia' : pasado ? ', ya pasó' : '';
    return `<button type="button" role="gridcell" class="cb-cal-dia ${clase}" data-dp-cal-dia="${iso}" tabindex="${iso === estado.foco ? 0 : -1}" aria-selected="${!!(inicio || fin || dentro)}"${pasado ? ' aria-disabled="true"' : ''} aria-label="${esc(dpFechaAria(iso) + nota)}"${iso === hoy() ? ' aria-current="date"' : ''}>${etiqueta}</button>`;
  }
  function gridHtml(titulo, celdas, sube = 0) {
    const semanas = Array.from({ length: celdas.length / 7 }, (_, j) => `<div role="row" class="cb-cal-semana">${celdas.slice(j * 7, j * 7 + 7).join('')}</div>`).join('');
    return `<section class="cb-cal-mes"><h4>${esc(titulo)}</h4><div class="cb-cal-dias${sube ? ' sube' : ''}"${sube ? ` style="--cb-cal-filas:${Math.abs(sube)}"` : ''} role="grid" aria-label="${esc(titulo)}"><div role="row" class="cb-cal-semana">${['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map(s => `<span role="columnheader">${s}</span>`).join('')}</div>${semanas}</div></section>`;
  }
  function mesHtml(mes) {
    const d = dpFechaUtc(mes), desfase = (d.getUTCDay() + 6) % 7, dias = (dpFechaUtc(dpMoverMes(mes, 1)).getTime() - d.getTime()) / DIA;
    const celdas = Array.from({ length: Math.ceil((desfase + dias) / 7) * 7 }, (_, j) => j < desfase || j >= desfase + dias ? '<span role="gridcell"></span>' : diaHtml(sumarDias(mes, j - desfase), j - desfase + 1));
    return gridHtml(dpMesLargo(mes), celdas);
  }
  function ventanaHtml(desde, sube) {
    const hasta = sumarDias(desde, SEMANAS * 7 - 1), anio = d => d.slice(0, 4);
    const titulo = dpMesLargo(desde) === dpMesLargo(hasta) ? dpMesLargo(desde) : `${anio(desde) === anio(hasta) ? dpMesCorto(desde) : dpMesLargo(desde)} – ${dpMesLargo(hasta)}`;
    const celdas = Array.from({ length: SEMANAS * 7 }, (_, j) => { const iso = sumarDias(desde, j), n = Number(iso.slice(8)); return diaHtml(iso, n === 1 ? `${n}<small>${esc(dpMesCorto(iso))}</small>` : n); });
    return gridHtml(titulo, celdas, sube);
  }
  function pintar(enfocar = true) {
    if (!abierto()) { cerrar(); return; }
    estado.it = estado.leer() || {};
    const it = estado.it, cont = !estado.unico && estado.extremo === 'vuelta' && !!it.ida;
    if (cont && !estado.semana) estado.semana = dpLunes(it.ida);
    const sube = estado.sube || 0; estado.sube = 0;
    const alInicio = cont ? estado.semana <= dpLunes(hoy()) : estado.mes <= dpMesDe(hoy());
    const meses = cont ? ventanaHtml(estado.semana, sube) : mesHtml(estado.mes);
    const n = !estado.unico && it.ida && it.vuelta && it.vuelta > it.ida ? Math.round((+dpFechaUtc(it.vuelta) - +dpFechaUtc(it.ida)) / DIA) : 0;
    const titulo = estado.unico ? 'Elige fecha' : estado.extremo === 'ida' ? 'Elige entrada' : 'Elige salida';
    const extremos = estado.unico ? '' : `<div class="cb-cal-extremos">${[['ida', 'Check-in'], ['vuelta', 'Check-out']].map(([k, s]) => `<button type="button" data-dp-cal-extremo="${k}" aria-pressed="${estado.extremo === k}"><small>${s}</small><span>${esc(dpFechaLarga(it[k]) || 'Elegir fecha')}</span></button>`).join('')}</div>`;
    const pie = estado.unico
      ? (it.ida ? `Fecha elegida: ${esc(dpFechaLarga(it.ida))}` : 'Selecciona el día')
      : (n > 0 ? `${n} ${n === 1 ? 'noche' : 'noches'}` : it.ida ? 'Selecciona una salida posterior a la entrada' : 'Selecciona el día de llegada');
    panel.innerHTML = `<div class="cb-cal-cab"><button type="button" data-dp-cal-mes="-1" aria-label="${cont ? 'Semana anterior' : 'Mes anterior'}"${alInicio ? ' disabled' : ''}><span aria-hidden="true">‹</span></button><strong aria-live="polite">${titulo}</strong><button type="button" data-dp-cal-mes="1" aria-label="${cont ? 'Semana siguiente' : 'Mes siguiente'}"><span aria-hidden="true">›</span></button><button type="button" data-dp-cal-cerrar aria-label="Cerrar calendario"><span aria-hidden="true">×</span></button></div>${extremos}<div class="cb-cal-meses">${meses}</div><div class="cb-cal-pie" aria-live="polite">${pie}</div>`;
    colocar();
    if (enfocar) panel.querySelector(`[data-dp-cal-dia="${estado.foco}"]`)?.focus({ preventScroll: true });
  }
  function elegir(iso) {
    if (!abierto()) { cerrar(); return; }
    if (iso < hoy()) return;
    const st = estado, it = st.leer() || {};
    if (st.unico) { st.aplicar({ ida: iso, vuelta: '' }); cerrar(true); return; }
    let ida = it.ida || '', vuelta = it.vuelta || '', completo = false;
    if (st.extremo === 'ida' || !ida || iso < ida) { ida = iso; if (vuelta <= ida) vuelta = ''; }
    else if (iso > ida) { vuelta = iso; completo = true; }
    else return;
    st.aplicar({ ida, vuelta });
    st.it = st.leer() || {};
    if (completo) { cerrar(true); return; }
    st.extremo = 'vuelta';
    const base = st.it.ida || ida;
    st.semana = dpLunes(base);
    st.foco = st.it.vuelta && st.it.vuelta > st.it.ida ? st.it.vuelta : sumarDias(base, 1);
    st.mes = dpMesDe(base);
    st.sube = Math.round((+dpFechaUtc(st.semana) - +dpFechaUtc(dpLunes(dpMesDe(base)))) / DIA / 7);
    pintar();
  }
  function abrir({ boton, campo, unico, leer, aplicar }) {
    const it = leer() || {};
    const extremo = campo === 'check_out' && it.ida && !unico ? 'vuelta' : 'ida';
    const foco = unico || extremo === 'ida' ? (it.ida || hoy()) : (it.vuelta && it.vuelta > it.ida ? it.vuelta : sumarDias(it.ida, 1));
    const inicioSemana = extremo === 'vuelta' && it.ida ? dpLunes(it.ida) : null;
    if (estado) cerrar();
    estado = { boton, campo, extremo, unico: !!unico, leer, aplicar, it, foco, mes: dpMesDe(foco), semana: inicioSemana && foco >= sumarDias(inicioSemana, SEMANAS * 7) ? dpLunes(foco) : inicioSemana, sube: 0 };
    boton.setAttribute('aria-expanded', 'true');
    panel.hidden = false;
    try { if (panel.showPopover && !panel.matches(':popover-open')) panel.showPopover(); } catch { /* sin popover: cae a fixed */ }
    pintar();
  }
  panel.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !estado) return;
    if (b.hasAttribute('data-dp-cal-cerrar')) { cerrar(true); return; }
    if (b.dataset.dpCalDia) { elegir(b.dataset.dpCalDia); return; }
    if (b.dataset.dpCalMes) {
      const paso = Number(b.dataset.dpCalMes);
      if (!estado.unico && estado.extremo === 'vuelta' && estado.it?.ida) { estado.semana = sumarDias(estado.semana, paso * 7); estado.foco = estado.semana; estado.sube = paso; pintar(false); }
      else { estado.mes = dpMoverMes(estado.mes, paso); estado.foco = estado.mes; pintar(false); }
      return;
    }
    if (b.dataset.dpCalExtremo) {
      const quiere = b.dataset.dpCalExtremo === 'vuelta' && estado.it?.ida;
      estado.extremo = quiere ? 'vuelta' : 'ida';
      const it = estado.it || {};
      if (quiere) { estado.semana = dpLunes(it.ida); estado.foco = it.vuelta && it.vuelta > it.ida ? it.vuelta : it.ida; estado.sube = 0; }
      else { estado.mes = dpMesDe(it.ida || hoy()); estado.foco = it.ida || hoy(); }
      pintar(false);
    }
  });
  panel.addEventListener('keydown', e => {
    if (!estado) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(true); return; }
    const iso = e.target.dataset?.dpCalDia; if (!iso) return;
    const dia = (dpFechaUtc(iso).getUTCDay() + 6) % 7;
    const saltos = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -dia, End: 6 - dia };
    let siguiente;
    if (Object.hasOwn(saltos, e.key)) siguiente = sumarDias(iso, saltos[e.key]);
    else if (e.key === 'PageUp' || e.key === 'PageDown') siguiente = dpMoverMes(iso, e.key === 'PageUp' ? -1 : 1);
    else return;
    e.preventDefault(); estado.foco = siguiente;
    if (!estado.unico && estado.extremo === 'vuelta' && estado.it?.ida) {
      const fin = sumarDias(estado.semana, SEMANAS * 7);
      if (siguiente < estado.semana) { estado.semana = dpLunes(siguiente); estado.sube = -1; }
      else if (siguiente >= fin) { estado.semana = sumarDias(dpLunes(siguiente), -7 * (SEMANAS - 1)); estado.sube = 1; }
    } else if (siguiente < estado.mes || siguiente >= dpMoverMes(estado.mes, 1)) estado.mes = dpMesDe(siguiente);
    pintar();
  });
  doc.addEventListener('pointerdown', e => { if (estado && !panel.contains(e.target) && !e.target.closest?.('[data-dp-fecha]')) cerrar(); });
  doc.addEventListener('focusin', e => { if (estado && !panel.contains(e.target) && !e.target.closest?.('[data-dp-fecha]')) cerrar(); });
  doc.addEventListener('keydown', e => { if (estado && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(true); } }, true);
  win.addEventListener('resize', () => { if (estado) pintar(false); });
  win.addEventListener('scroll', () => { if (estado) colocar(); }, true);
  return { abrir, cerrar, abiertoEn: boton => !!estado && estado.boton === boton };
}

// WhatsApp marca *negrita* y _cursiva_: primero se escapa y después se dibuja.
export const textoWa = (t, esc) => esc(t)
  .replace(/(^|[^\p{L}\p{N}*])\*(\S(?:[^*\n]*\S)?)\*(?![\p{L}\p{N}*])/gu, '$1<b>$2</b>')
  .replace(/(^|[^\p{L}\p{N}_/])_(\S(?:[^_\n]*\S)?)_(?![\p{L}\p{N}_/])/gu, '$1<em>$2</em>');
// La nota de voz con la que Lyra se presenta (AUDIO_PRESENTACION en lyra-proveedores) se guarda en el chat solo como texto.
// Se reconoce por una frase propia de esa grabación: si Lyra manda otra, no suena esta debajo de un texto que no es el suyo.
// Los mensajes que dicen «Gilda» quedan solo con el texto: esa grabación se reemplazó el 30-dic y ya no existe.
const VOZ_LYRA = { bucket: 'voz-generados', dice: 'la señorita Andreina ya no está trabajando con nosotros',
  conSaludo: 'lyra/presentacion-proveedores-v1.ogg', sinSaludo: 'lyra/presentacion-proveedores-v1-sin-saludo.ogg' };
const MARCA_VOZ = /^🎤 Nota de voz: «([\s\S]*)»$/;
export const vozDeMensaje = m => {
  const g = m.general, lyra = m.autor === 'lyra' && MARCA_VOZ.exec(m.texto || '')?.[1];
  if (lyra) return { dice: lyra, ...(lyra.includes(VOZ_LYRA.dice) ? { bucket: VOZ_LYRA.bucket, ruta: lyra.startsWith('Hola') ? VOZ_LYRA.conSaludo : VOZ_LYRA.sinSaludo } : {}) };
  return g?.audio ? { dice: g.transcripcion || '', ...(g.ruta ? { bucket: 'proveedores-archivos', ruta: g.ruta } : {}) } : null;
};
export const minSeg = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// ---------- Lista y seguimiento ----------
// En qué va cada solicitud, en palabras. ctx: admin, uid, ahora (ms), chats de la solicitud,
// tarda(it) = horas que suele tardar esa posada, escribio(it) = quienEscribio(). Solo dicen lo que quedó registrado.
const SIGLA = /^(?:[IVX]+|VIP|[^AEIOUYÁÉÍÓÚ]+|(?:[A-Z]\.)+)$/, ENLACES = new Set(['de', 'del', 'y', 'e', 'en', 'a', 'al']), ARTICULOS = new Set(['la', 'las', 'los', 'el', 'lo']);
export const nombreLindo = t => {
  const s = String(t ?? '').trim().replace(/\s+/g, ' '); if (s !== s.toUpperCase()) return s;
  let antes = '';
  return s.split(' ').map(w => {
    const l = w.toLowerCase(), chica = antes && (ENLACES.has(l) || ARTICULOS.has(l) && ENLACES.has(antes));
    antes = /\p{L}|\p{N}/u.test(w) ? l : '';
    return chica ? l : SIGLA.test(w) ? w : l.replace(/^([^\p{L}]*)(\p{L})/u, (_, a, b) => a + b.toUpperCase());
  }).join(' ');
};
export const pila = n => String(n || '').trim().split(/\s+/)[0];
export const lapso = min => min < 60 ? `${Math.max(1, Math.floor(min))} min` : min < 1440 ? `${Math.floor(min / 60)} h` : plural(Math.floor(min / 1440), 'día');
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const diaMes = d => `${+d.slice(8, 10)} de ${MESES[+d.slice(5, 7) - 1]}`;
export const fechasLindas = s => !s.check_in ? '' : esFullDay(s) || !s.check_out ? diaMes(s.check_in) : `${s.check_in.slice(0, 7) === s.check_out.slice(0, 7) ? +s.check_in.slice(8, 10) : diaMes(s.check_in)} al ${diaMes(s.check_out)}`;
const minDesde = (t, ahora) => Math.max(0, (ahora - Date.parse(t)) / 6e4);
const haceT = (t, ahora) => { const m = minDesde(t, ahora); return m < 1 ? 'recién' : 'hace ' + lapso(m); };
export const horaCorta = (t, ahora) => {
  const dia = x => new Date(x - 144e5).toISOString().slice(0, 10), h = new Date(t).toLocaleTimeString('es-VE', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Caracas' }), d = dia(Date.parse(t));
  return d === dia(ahora) ? h : d === dia(ahora - DIA) ? 'Ayer ' + h : `${fCorta(d)} ${h}`;
};
const sinRespuesta = it => ['pendiente', 'consultando'].includes(it.estado);
// Una posada reabierta vuelve a «pendiente» y conserva la consulta vieja: esa no cuenta.
const leEscribieron = it => !!it.consultado_en && it.estado !== 'pendiente';
const demoraLyra = (it, ahora) => it.consulta_agente === 'lyra' && it.estado === 'consultando' && !!it.consultado_en && minDesde(it.consultado_en, ahora) >= 24 * 60;
const atrasada = (it, ctx) => it.consulta_agente === 'lyra' ? demoraLyra(it, ctx.ahora) : it.estado === 'consultando' && !!it.consultado_en && minDesde(it.consultado_en, ctx.ahora) / 60 > Math.max(4, (ctx.tarda?.(it) ?? 8) * 3);
const cupoTxt = it => 'Hay cupo' + (it.precio_confirmado != null ? ', ' + precioCorto(it) : '');
export const estadoPosada = (it, ctx) => it.estado === 'disponible' ? ['verde', cupoTxt(it)] : it.estado === 'no_disponible' ? ['rojo', 'No hay cupo'] : it.estado === 'alternativa' ? ['ambar', 'Otra opción']
  : it.estado === 'sin_respuesta' ? ['rojo', ESTADO_ITEM.sin_respuesta] : demoraLyra(it, ctx.ahora) ? ['ambar', 'Respuesta demorada']
  : leEscribieron(it) ? [atrasada(it, ctx) ? 'rojo' : 'azul', 'Esperando ' + lapso(minDesde(it.consultado_en, ctx.ahora))] : ['gris', 'Sin consultar'];
// Tercera línea de cada fila. g: 0 necesita atención, 1 esperando, 2 respondida; o: orden dentro del grupo; c: color; t: texto.
export function prioridad(s, ctx) {
  const { admin, uid, ahora, chats = [] } = ctx, L = (g, o, c, t) => ({ g, o, c, t }), al = s.items || [], full = esFullDay(s);
  if (s.estado === 'cancelada') return L(2, 0, 'gris', 'Cancelada');
  const si = al.filter(i => i.estado === 'disponible'), falta = al.filter(sinRespuesta), vencidas = al.filter(i => i.estado === 'sin_respuesta').length, ya = al.length - falta.length - vencidas;
  if (s.estado === 'respondida' || al.length && !falta.length) {
    const precio = si.find(i => i.precio_confirmado != null);
    if (!si.length && !al.some(i => i.estado === 'alternativa') && vencidas) return L(2, 0, 'rojo', vencidas === al.length ? 'Sin respuesta (48 h)' : `${vencidas} de ${al.length} sin respuesta (48 h)`);
    return si.length ? L(2, 0, 'verde', (al.length > 1 ? `Hay cupo en ${si.length} de ${al.length}` : 'Hay cupo') + (precio ? ', ' + precioCorto(precio) : ''))
      : al.some(i => i.estado === 'alternativa') ? L(2, 0, 'ambar', 'Ofrecen otra opción') : L(2, 0, 'rojo', 'No hay cupo');
  }
  const pide = chats.find(c => admin ? c.atencion : c.estado_lyra === 'escalada'), mia = s.tomada_por_id === uid, quien = pila(s.tomada_por_nombre) || 'El equipo';
  if (pide) return admin ? L(0, 0, 'ambar', `${nombreLindo(pide.nombre)} necesita que le respondas`) : L(1, 0, 'azul', `${nombreLindo(pide.nombre)} respondió, falta un detalle`);
  if (s.estado === 'en_cola' && s.lyra) return L(1, 0, 'azul', falta.some(i => i.en_cola_lyra_en) ? 'En la cola de Lyra' : 'Atiende Lyra');
  if (s.estado === 'en_cola') return admin ? L(0, 1, 'ambar', 'Nadie la ha tomado') : L(1, 0, 'azul', `Puesto ${s.puesto || '—'} en la cola${s.fuera_horario ? ', se atiende desde las 7:00' : ''}`);
  const espera = falta.filter(leEscribieron), tarde = espera.filter(i => atrasada(i, ctx)), viejaDe = xs => lapso(Math.max(...xs.map(i => minDesde(i.consultado_en, ahora))));
  const varias = n => `${n} ${full ? 'proveedores' : 'posadas'}`;
  if (!ya && !espera.length && !vencidas) {
    const desde = s.tomada_en || s.creado_en, cuanto = haceT(desde, ahora);
    if (minDesde(desde, ahora) >= 60) return L(0, 2, 'ambar', mia ? `La tienes ${cuanto} y no has marcado si ya le escribiste` : `${quien} la tiene ${cuanto}, sin novedades`);
    return L(1, 0, 'azul', mia ? 'La tomaste, falta escribirle' : `${quien} la tomó ${cuanto}`);
  }
  if (tarde.length) return L(0, 3, 'rojo', tarde.length > 1 ? `${varias(tarde.length)} llevan ${viejaDe(tarde)} sin responder` : `${nombreLindo(tarde[0].alojamiento)} lleva ${viejaDe(tarde)} sin responder`);
  if (vencidas) return L(1, 0, 'ambar', `${vencidas} de ${al.length} sin respuesta (48 h)${falta.length ? ' · sigue consultando' : ''}`);
  if (ya) return L(1, 0, 'azul', `${ya} de ${al.length} ${ya > 1 ? 'respondieron' : 'respondió'}, ${si.length ? 'hay cupo' : 'sin cupo hasta ahora'}`);
  if (admin) return L(1, 0, 'azul', 'Esperando a ' + (espera.length > 1 ? varias(espera.length) : nombreLindo(espera[0].alojamiento)));
  const por = ctx.escribio?.(espera[0])?.nombre, cuando = haceT(espera[0].consultado_en, ahora);
  if (espera.length > 1) return L(1, 0, 'azul', por ? `${por} le escribió a ${varias(espera.length)} ${cuando}` : `Consultadas ${varias(espera.length)} ${cuando}`);
  return L(1, 0, 'azul', por ? `${por} le escribió ${full ? 'al proveedor' : 'a la posada'} ${cuando}` : `${full ? 'Consultado el proveedor' : 'Consultada la posada'} ${cuando}`);
}
// ctxDe(s): los chats y quién escribió cambian con cada solicitud.
export const porPrioridad = (xs, ctx) => xs.map(s => ({ s, e: prioridad(s, typeof ctx === 'function' ? ctx(s) : ctx) }))
  .sort((a, b) => a.e.g - b.e.g || a.e.o - b.e.o || !!b.s.urgente - !!a.s.urgente || String(a.s.check_in).localeCompare(String(b.s.check_in)) || a.s.id - b.s.id);
// Pedida, La tomó, Le escribió, Respuesta. k: ok hecho, va en curso, no todavía, fin respondida.
const viaLyra = it => /^Vía Lyra/.test(it.respuesta_texto || '') || it.estado === 'sin_respuesta' && it.consulta_agente === 'lyra';
export function pasosPosada(s, it, ctx) {
  const { admin, uid, ahora } = ctx, P = (k, t, d = '', c = 'gris') => ({ k, t, d, c }), hora = t => t ? horaCorta(t, ahora) : '', yo = id => id != null && id === uid;
  const suele = ctx.tarda?.(it), tardaTxt = suele != null ? 'Suele tardar ' + lapso(suele * 60) : '', quien = pila(s.tomada_por_nombre) || 'El equipo', tomada = !!s.tomada_por_id, por = ctx.escribio?.(it), [c, t] = estadoPosada(it, ctx);
  const respondio = !sinRespuesta(it), lleva = minDesde(s.tomada_en || s.creado_en, ahora);
  return [
    P('ok', yo(s.creado_por_id) ? 'La pediste' : 'La pidió ' + (pila(s.creado_por_nombre) || 'el equipo'), hora(s.creado_en)),
    s.lyra && (!respondio || viaLyra(it)) ? P('ok', respondio ? 'La atendió Lyra' : 'Atiende Lyra', hora(s.tomada_en)) : tomada ? P('ok', yo(s.tomada_por_id) ?'La tomaste' : 'La tomó ' + quien, hora(s.tomada_en)) : respondio ? P('ok', 'Atendida') : P('va', admin ? 'Nadie la ha tomado' : `Puesto ${s.puesto || '—'} en la cola`, s.fuera_horario ? 'Se atiende desde las 7:00' : 'Espera ' + haceT(s.creado_en, ahora), admin ? 'ambar' : 'azul'),
    leEscribieron(it) ? P('ok', !por ? 'Consultada' : yo(por.id) ? 'Le escribiste' : por.nombre + ' le escribió', hora(it.consultado_en))
      : it.en_cola_lyra_en && !respondio ? P('va', 'En la cola de Lyra', 'Sale cuando responda la solicitud anterior')
      : respondio ? P('no', 'No quedó marcado cuándo le escribió') : !tomada ? P('no', 'Escribirle a la posada')
      : P('va', lleva >= 60 && !admin ? 'Sin novedades' : 'Falta escribirle', `${yo(s.tomada_por_id) ? 'La tienes' : quien + ' la tiene'} ${haceT(s.tomada_en || s.creado_en, ahora)}`, lleva >= 60 ? 'ambar' : 'azul'),
    respondio ? P('fin', t, [hora(it.respondida_en), viaLyra(it) ? 'lo anotó Lyra' : yo(it.respondida_por_id) ? 'lo marcaste tú' : it.respondida_por_nombre ? 'lo marcó ' + pila(it.respondida_por_nombre) : ''].filter(Boolean).join(' · '), c)
      : leEscribieron(it) ? P('va', demoraLyra(it, ahora) ? 'Respuesta demorada · ' + haceT(it.consultado_en, ahora) : 'Esperando ' + haceT(it.consultado_en, ahora), tardaTxt, c) : P('no', 'Respuesta', tardaTxt),
  ];
}
// Qué chat le toca a cada posada. directa: la consulta vigente de esa posada la hizo Lyra en ese chat.
export function chatsPorPosada(s, hilos) {
  const m = new Map(), cons = hilos.flatMap(h => (h.cons || []).filter(c => !c.prueba).map(c => ({ c, clave: h.clave })));
  for (const it of s.items || []) {
    const d = it.consulta_id != null && cons.find(x => x.c.id === it.consulta_id), r = d || cons.find(x => x.c.solicitudes.some(z => z.id === s.id && z.items.some(i => i.id === it.id)));
    if (r) m.set(it.id, { clave: r.clave, directa: !!d });
  }
  return m;
}
// El evento «consultada» lleva el nombre del admin responsable aunque haya escrito Lyra: sin los chats revisados (seguro) no se dice quién fue.
export function quienEscribio(s, it, { mapa, seguro, eventos = [] }) {
  if (!leEscribieron(it)) return null;
  const suyo = e => e.detalle?.consulta_id === it.consulta_id;
  if (mapa?.get(it.id)?.directa || eventos.some(e => /^lyra_/.test(e.accion) && suyo(e))) return { nombre: 'Lyra', id: null };
  if (!seguro) return null;
  const ev = eventos.find(e => e.accion === 'consultada' && suyo(e));
  return ev?.usuario_nombre ? { nombre: pila(ev.usuario_nombre), id: ev.usuario_id } : s.tomada_por_nombre ? { nombre: pila(s.tomada_por_nombre), id: s.tomada_por_id } : null;
}

export function crearDisponibilidad({ sb, esc, ok, error, confirmar, rol, uid, raiz, abrirLead, aplicarCotizacion, prepararCotizacionBt, veredictoStop, abrirStopSale }) {
  const admin = rol === 'admin', puedeCrear = ['admin', 'asesor', 'administrativo'].includes(rol);
  let vista = admin ? 'tablero' : 'mias', lista = [], colMovil = 'en_cola', abierta = null, canal = null, recarga = null, admins = null, vigilando = false;
  let dpCal = null;
  const calendario = () => (dpCal ||= crearCalendarioDp({ esc }));
  const sel = new Set();
  let rank = [], rankDias = 90, rankAbierto = false;
  if (!document.getElementById('dp-css')) { const st = document.createElement('style'); st.id = 'dp-css'; st.textContent = CSS; document.head.appendChild(st); }

  async function rpc(fn, args, silencio) {
    const { data, error: e } = await sb.rpc(fn, args);
    if (e) { if (!silencio) error(e.code === '42501' ? 'No tienes permiso para esto' : e.message); return null; }
    if (data && data.ok === false) { if (!silencio) error(ERRORES[data.error] || data.error); return null; }
    return data ?? {};
  }

  function badge() {
    const todas = admin ? listas.tablero || [] : lista, n = admin ? todas.filter(s => ['en_cola', 'tomada', 'consultando'].includes(s.estado)).length : lista.reduce((a, s) => a + (s.no_leidos || 0), 0);
    const b = document.getElementById('nav-disp-count'); if (b) { b.textContent = n; b.hidden = !n; b.style.display = n ? '' : 'none'; }
    if (admin) {
      const sinTomar = todas.some(s => s.estado === 'en_cola'), li = document.querySelector('#sidebar-nav > .nav-item[data-sec="disponibilidad"]');
      li?.classList.toggle('pendientes', sinTomar); li?.classList.toggle('atendiendo', n > 0 && !sinTomar);
    }
  }
  // Cada lista queda guardada: al cambiar de pestaña se pinta la que ya está y se actualiza por detrás.
  const listas = {}, turnoLista = {};
  const claveLista = () => admin && vista !== 'mias' ? 'tablero' : 'mias';
  async function traerLista(k) {
    const tk = turnoLista[k] = (turnoLista[k] || 0) + 1, d = await rpc('disp_listar', { p_vista: k, p_dias: 7 }, true);
    if (tk !== turnoLista[k] || !d) return;
    listas[k] = Array.isArray(d) ? d : [];
    if (k === claveLista()) lista = listas[k];
  }
  async function traer() {
    const k = claveLista();
    await Promise.all([traerLista(k), admin && k === 'mias' ? traerLista('tablero') : null]);
    badge();
  }
  function ocupado(b) { if (!b) return () => {}; b.disabled = true; b.classList.add('dp-cargando'); return () => { b.disabled = false; b.classList.remove('dp-cargando'); }; }
  // Tras una acción propia refrescamos al toque (lista y detalle en paralelo) y callamos el eco de realtime de esa misma acción.
  let silencio = 0, abrirTk = 0;
  async function refrescar(id, eco) {
    clearTimeout(recarga); if (!eco) silencio = Date.now() + 2000;
    const tk = abrirTk, [, d] = await Promise.all([traer(), id ? rpc('disp_detalle', { p_id: id }, true) : null]);
    if (raiz?.offsetParent) pintar();
    if (id && d && tk === abrirTk) abrir(id, true, d);
  }
  // Un mensaje de chat ajeno no se calla aunque llegue justo tras una acción propia: antes se perdía hasta el próximo evento.
  function programar(ev) {
    const ajeno = ev?.table === 'disponibilidad_mensajes' && ev.new?.usuario_id && ev.new.usuario_id !== uid();
    if (Date.now() < silencio && !ajeno) return; clearTimeout(recarga); recarga = setTimeout(() => refrescar(abierta, true), 400);
  }
  function vigilar() {
    if (vigilando || !puedeCrear) return; vigilando = true;
    canal = sb.channel('disp-' + Math.random().toString(36).slice(2));
    ['disponibilidad_solicitudes', 'disponibilidad_items', 'disponibilidad_mensajes'].forEach(t => canal.on('postgres_changes', { event: '*', schema: 'public', table: t }, programar));
    canal.subscribe();
    traer();
  }

  const aLaVista = () => !!raiz?.offsetParent;
  let extrasEn = 0;
  function traerExtras() {
    if (!admin || Date.now() - extrasEn < 60000) return; extrasEn = Date.now();
    metricas(); cargarRanking().then(() => { if (aLaVista() && vista !== 'mias') pintar(); });
  }
  async function cargar() {
    vigilar(); armar();
    grande = false; dock = 'rail'; rankAbierto = false; hilo = null; caja('.dp-chats')?.classList.remove('con-hilo');
    ponerDock(); pintar(); pintarListaChats(); if (!hilo) pintarHilo(null);
    if (!latidoChats) latidoChats = setInterval(latirChats, 8000);
    traerExtras();
    const primera = !chats;
    await Promise.all([traer().then(() => { if (aLaVista()) pintar(); }), cargarChats().then(() => { pintarListaChats(); if (primera && listas[claveLista()]) pintar(); })]);
    if (admin && !listas.mias) traerLista('mias');
  }
  function cambiarVista(v) {
    if (grande) modoChats(dock);
    if (v === vista) return;
    vista = v; sel.clear(); lista = listas[claveLista()] || [];
    pintar(); caja('.dp-vista').scrollTop = 0;
    traerExtras();
    return traer().then(() => { if (vista === v && aLaVista()) pintar(); });
  }
  async function cargarRanking() {
    const r = await rpc('disp_ranking_proveedores', { p_dias: rankDias }, true);
    if (r) rank = r.filas || [];
  }

  function chips(s) {
    return [s.urgente && ['en_cola', 'tomada', 'consultando'].includes(s.estado) && `<span class="dp-chip ${s.estado === 'en_cola' ? 'rojo' : ''}">Urgente</span>`, pronto(s) && s.estado !== 'respondida' && '<span class="dp-chip ambar">Viaja en 7 días o menos</span>',
      s.cambio_tras_consulta && '<span class="dp-chip acc">Cambió</span>', s.fuera_horario && s.estado === 'en_cola' && '<span class="dp-chip">Fuera de horario</span>',
      s.no_leidos && `<span class="dp-chip azul"><i class="fas fa-comment"></i> ${s.no_leidos}</span>`, s.padre_id && `<span class="dp-chip">Alternativa de #${s.padre_id}</span>`].filter(Boolean).join('');
  }
  const TONO = { rojo: 'var(--danger)', verde: 'var(--green)', ambar: 'var(--amber)', azul: 'var(--blue)', gris: 'var(--muted)' };
  const quienPidio = s => `${s.canal === 'web' ? 'Compra de la página web' : s.creado_por_id === uid() ? 'La pediste' : 'La pidió ' + (nombreLindo(s.creado_por_nombre) || 'el equipo')} ${haceT(s.creado_en, Date.now())}`;
  const quienAtiende = s => {
    const ya = ['respondida', 'cancelada'].includes(s.estado), cuando = s.estado === 'respondida' && s.respondida_en ? ', respondida ' + haceT(s.respondida_en, Date.now()) : '';
    if (s.lyra && !ya) return 'Atiende Lyra';
    if (s.lyra && s.estado === 'respondida' && (s.items || []).some(viaLyra)) return 'La atendió Lyra' + cuando;
    if (s.estado === 'en_cola') return admin ? 'Nadie la ha tomado' : `Puesto ${s.puesto || '—'} en la cola`;
    if (!s.tomada_por_nombre) return ya ? cuando && 'Respondida ' + haceT(s.respondida_en, Date.now()) : '';
    return (s.tomada_por_id === uid() ? (ya ? 'La atendiste tú' : 'La atiendes tú') : `${ya ? 'La atendió' : 'La atiende'} ${nombreLindo(s.tomada_por_nombre)}`) + cuando;
  };
  const ava = n => n ? `<span class="dp-ava" data-c="${tono(n)}" title="${esc(n)}">${esc(iniciales(n))}</span>` : '';
  const rankDe = it => rank.find(r => r.clave === (it.proveedor_id ? 'p:' + it.proveedor_id : 'n:' + normAloj(it.alojamiento)));
  // Para las sugerencias del formulario: la misma posada puede venir como proveedor o como producto.
  const rankProd = p => rank.find(r => (r.producto_id && p.id && Number(r.producto_id) === Number(p.id))
    || normAloj(r.producto_nombre || '') === normAloj(p.nombre) || normAloj(r.nombre) === normAloj(p.nombre));
  const velProd = p => rankProd(p)?.med_h ?? 1e6;
  // Tiempo que lleva esperando ese alojamiento, contra lo que ese proveedor suele tardar.
  const esperaItem = it => {
    const r = rankDe(it);
    if (demoraLyra(it, Date.now())) return '<em class="dp-espera ambar" title="El proveedor lleva 24 horas o más sin responder">Respuesta demorada</em>';
    if (!r || !it.consultado_en || !['pendiente', 'consultando'].includes(it.estado)) return '';
    const h = Math.max(0, (Date.now() - new Date(it.consultado_en)) / 36e5);
    const tope = Math.max(4, (r.med_h ?? 8) * 3);
    const atrasada = h > tope;
    const ref = r.med_h != null ? ` · suele ${fmtH(r.med_h)}` : '';
    const title = `Lleva ${fmtH(h)} sin respuesta.` + (r.med_h != null ? ` Mediana del proveedor: ${fmtH(r.med_h)} en ${r.consultas} consulta${r.consultas === 1 ? '' : 's'}.` : '');
    return `<em class="dp-espera ${atrasada ? 'rojo' : 'ambar'}" title="${esc(title)}">${atrasada ? '⏰ ' : ''}${fmtH(h)}${ref}</em>`;
  };
  function tarjeta(s, conSel) {
    const items = (s.items || []).map(it => {
      const marcable = conSel && admin && ['pendiente', 'consultando'].includes(it.estado);
      const der = it.estado === 'disponible' && it.precio_confirmado != null ? `<em class="verde">${esc(precioCorto(it))}</em>`
        : ['disponible', 'no_disponible', 'alternativa', 'sin_respuesta'].includes(it.estado) ? `<em class="${COLOR_ITEM[it.estado]}">${ESTADO_ITEM[it.estado]}</em>` : esperaItem(it);
      const txt = `<span class="dp-punto ${it.estado}" title="${ESTADO_ITEM[it.estado]}"></span><span>${esc(it.alojamiento)}</span>`;
      return `<li>${marcable ? `<label data-no-abrir><input type="checkbox" data-sel="${it.id}"${sel.has(it.id) ? ' checked' : ''} aria-label="Elegir ${esc(it.alojamiento)}">${txt}</label>` : txt}${der}</li>`;
    }).join('');
    const conChat = chatsDe(s.id).length, ch = chips(s) + (conChat ? `<button type="button" class="dp-ver-chat" data-ver-chat="${s.id}" data-no-abrir><i class="fas fa-comments"></i> Ver chat${conChat > 1 ? `s · ${conChat}` : ''}</button>` : '');
    // Fuera del tablero no hay columnas que digan en qué va: lo dice una línea en cada tarjeta.
    const va = vista === 'tablero' ? null : prioridad(s, ctxDe(s)), atiende = va && s.estado === 'en_cola' ? '' : quienAtiende(s);
    return `<article class="dp-card${s.urgente && s.estado === 'en_cola' ? ' urg' : ''}${s.estado === 'cancelada' ? ' apagada' : ''}" data-abrir="${s.id}" draggable="${admin}" tabindex="0">
      <div class="dp-cab"><span>${esc(s.cliente_nombre || s.destino || 'Solicitud')}</span><small>#${s.id}</small></div>
      <div class="dp-meta"><span><i class="fas fa-calendar"></i><b>${fechaSolicitud(s)}</b> · ${esFullDay(s) ? 'Full Day' : `${noches(s)} n`}</span><span><i class="fas fa-user-group"></i>${esc(paxTxt(s.habitaciones, unidadDeSolicitud(s).pax))}</span>${s.mascotas?.length ? `<span><i class="fas fa-paw"></i>${esc(mascotasTxt(s.mascotas))}</span>` : ''}</div>
      ${ch ? `<div class="dp-chips">${ch}</div>` : ''}
      <ul class="dp-alos">${items}</ul>
      ${va ? `<div class="dp-est" style="--c:${TONO[va.c]}">${esc(va.t)}</div>` : ''}
      <div class="dp-pie"><div class="dp-qs"><span>${esc(quienPidio(s))}</span>${atiende ? `<span>${esc(atiende)}</span>` : ''}</div>${admin && s.estado === 'en_cola' && !s.lyra ? `<button class="btn-sm" data-tomar="${s.id}" data-no-abrir>Tomar</button>` : ''}</div>
    </article>`;
  }

  // Marco fijo: cabecera, vista y chats. Cambiar de pestaña solo reemplaza la vista; el chat sigue donde estaba.
  const caja = q => raiz.querySelector(q);
  function armar() {
    if (caja('.dp-marco')) return;
    raiz.innerHTML = `<div class="dp-cabeza"></div><div class="dp-marco"><div class="dp-vista"></div>${puedeCrear ? ESQUELETO_CHATS : ''}</div>`;
  }
  let verResp = false;
  const COL_PUNTO = { en_cola: '', tomada: 'tomada', consultando: 'consultando', respondida: 'disponible' };
  const GRUPOS = [['Esperando al admin', s => ['en_cola', 'tomada'].includes(s.estado)], ['Consultando al proveedor', s => s.estado === 'consultando'],
    ['Respondidas', s => s.estado === 'respondida'], ['Canceladas', s => s.estado === 'cancelada']];
  const nada = txt => `<div class="dp-nada"><i class="fas fa-calendar-check"></i><p>${txt}</p>${puedeCrear ? '<button class="btn-acc" data-nueva><i class="fas fa-plus"></i> Consultar Disponibilidad</button>' : ''}</div>`;
  // Ranking de proveedores: se ordena por la mediana real de respuesta, de la más rápida a la
  // más lenta; las que nunca respondieron quedan al final. Sin puntajes que haya que explicar.
  const rankOrden = () => [...rank].sort((a, b) => (a.med_h ?? Infinity) - (b.med_h ?? Infinity) || b.consultas - a.consultas);
  const colorRank = r => r.med_h == null ? 'rojo' : r.med_h <= 2 ? 'verde' : r.med_h <= 8 ? '' : r.med_h <= 24 ? 'ambar' : 'rojo';
  function vistaRanking() {
    const filas = rankOrden().map((r, i) => {
      const col = colorRank(r), n = r.consultas;
      const det = `${r.destino ? `${r.destino} · ` : ''}${n} consulta${n === 1 ? '' : 's'} · ${r.sin_responder ? `${r.sin_responder} sin responder` : 'respondió todas'}${n < 3 ? ' · pocos datos' : ''}`;
      return `<li class="dp-rank-i" data-c="${col}" title="Peor caso: ${fmtH(r.max_h)} · ${r.pct_disponible ?? 0} % con cupo · última respuesta ${r.ultima_respuesta ? hace(r.ultima_respuesta) : '—'}"><span class="dp-rank-p">${i + 1}</span><span class="dp-rank-n"><b>${esc(r.nombre)}</b><small>${esc(det)}</small></span><span class="dp-rank-h"><b>${r.med_h == null ? '—' : fmtH(r.med_h)}</b><small>${r.med_h == null ? 'sin respuesta' : 'mediana'}</small></span><button type="button" class="dp-pedir" data-pedir-rank="${esc(r.clave)}" title="Consultar disponibilidad a ${esc(r.nombre)}" aria-label="Consultar disponibilidad a ${esc(r.nombre)}"><i class="fas fa-calendar-plus"></i></button></li>`;
    }).join('');
    const lentas = rank.filter(r => r.consultas >= 3 && (r.med_h == null || r.med_h > 24)).map(r => r.nombre);
    return `<div class="dp-rank"><div class="dp-rank-top"><p>De la que responde más rápido a la que más tarda. El tiempo va desde que se registra la consulta hasta que se carga la respuesta. Las que no contestaron quedan al final.${lentas.length ? `<br><b>Más de 24 h:</b> ${lentas.map(esc).join(', ')}.` : ''}</p>
      <div class="dp-seg" role="group" aria-label="Período">${[30, 90, 180].map(d => `<button data-rank-dias="${d}" aria-pressed="${rankDias === d}">${d} días</button>`).join('')}</div></div>
      ${rank.length ? `<ol class="dp-rank-l">${filas}</ol>` : '<div class="dp-nada"><i class="fas fa-stopwatch"></i><p>Todavía no hay consultas registradas en este período.</p></div>'}</div>`;
  }
  // Ventanita del tablero: las 8 que más rápido responden, en orden, con una barra que se lee de un vistazo.
  function rankMini() {
    const box = document.getElementById('dp-rank-mini'); if (!box) return;
    const todos = rankOrden(), conDatos = todos.filter(r => r.consultas >= 3), base = conDatos.length >= 8 ? conDatos : todos;
    if (!base.length) { box.innerHTML = ''; return; }
    const ocho = base.slice(0, 8), tope = Math.max(...ocho.map(r => r.med_h ?? 72), 1);
    const fila = (r, i) => {
      const ancho = r.med_h == null ? 6 : Math.max(6, Math.round(100 * (1 - Math.min(r.med_h, tope) / (tope * 1.08))));
      return `<li class="dp-mini-r" data-c="${colorRank(r)}" style="--w:${ancho}%" title="${esc(`${r.consultas} consultas · ${r.sin_responder ? r.sin_responder + ' sin responder' : 'respondió todas'}`)}"><span class="dp-mini-p">${i + 1}</span><span class="dp-mini-n"><b>${esc(r.nombre)}</b><small>${esc(r.destino || 'Sin destino')}</small></span><em>${r.med_h == null ? 'sin respuesta' : fmtH(r.med_h)}</em><button type="button" class="dp-pedir" data-mini data-pedir-rank="${esc(r.clave)}" title="Consultar disponibilidad a ${esc(r.nombre)}" aria-label="Consultar disponibilidad a ${esc(r.nombre)}"><i class="fas fa-calendar-plus"></i></button></li>`;
    };
    box.innerHTML = `<div class="dp-mini"><div class="dp-mini-cab"><b><i class="fas fa-stopwatch"></i> Las 8 que responden más rápido · ${rankDias} días</b><button type="button" class="btn-sm" data-vista="proveedores">Ver ranking</button><button type="button" class="dp-mini-tog${rankAbierto ? ' open' : ''}" data-rank-toggle aria-expanded="${rankAbierto}" aria-controls="dp-mini-l" aria-label="${rankAbierto ? 'Ocultar' : 'Mostrar'} ranking rápido" title="${rankAbierto ? 'Ocultar' : 'Mostrar'}"><i class="fas fa-chevron-down"></i></button></div>
      ${rankAbierto ? `<ol class="dp-mini-l" id="dp-mini-l">${ocho.map(fila).join('')}</ol>` : ''}</div>`;
  }
  function pintar(soloCabeza) {
    const abiertas = lista.filter(s => ['en_cola', 'tomada', 'consultando'].includes(s.estado)), urg = abiertas.filter(s => s.urgente).length;
    const sub = (abiertas.length ? plural(abiertas.length, 'abierta') + (urg ? ` · ${plural(urg, 'urgente')}` : '') : 'Nada pendiente') + ' · últimos 7 días';
    const pesta = (v, t, c = '') => `<button data-vista="${v}"${c} aria-pressed="${v === 'chats' ? grande : !grande && vista === v}">${t}</button>`, chatsTel = pesta('chats', 'Chats', ' class="dp-solo-tel"');
    const cab = `<div class="dp-top"><div class="dp-tit"><h2>Disponibilidad</h2><p>${listas[claveLista()] ? sub : 'Cargando…'}</p></div>
      ${admin ? `<div class="dp-seg" role="group" aria-label="Vista">${pesta('tablero', 'Tablero')}${pesta('mias', 'Mis solicitudes')}${chatsTel}${pesta('proveedores', 'Proveedores')}</div>`
      : puedeCrear ? `<div class="dp-seg dp-solo-tel" role="group" aria-label="Vista">${pesta('mias', 'Mis solicitudes')}${chatsTel}</div>` : ''}
      ${puedeCrear ? '<button class="btn-acc" data-nueva><i class="fas fa-plus"></i> Consultar Disponibilidad</button>' : ''}</div>`;
    armar();
    const cz = caja('.dp-cabeza'), vis = caja('.dp-vista'), alto = vis.scrollTop;
    if (cz.dpHtml !== cab) {
      const foco = cz.contains(document.activeElement) ? document.activeElement.dataset.vista : null;
      cz.dpHtml = cab; cz.innerHTML = cab;
      if (foco) cz.querySelector(`[data-vista="${foco}"]`)?.focus({ preventScroll: true });
    }
    marcarVista(); if (soloCabeza === true) return;
    if (vista === 'proveedores') { vis.innerHTML = vistaRanking(); vis.scrollTop = alto; return; }
    if (!listas[claveLista()]) { vis.innerHTML = '<div class="dp-vacio">Cargando…</div>'; return; }
    if (vista === 'tablero') {
      const por = Object.fromEntries(COLS.map(([k]) => [k, lista.filter(s => s.estado === k)]));
      por.respondida.sort((a, b) => String(b.respondida_en || '').localeCompare(String(a.respondida_en || '')));
      const col = (k, t) => {
        const xs = por[k], ver = k === 'respondida' && !verResp ? xs.slice(0, 6) : xs;
        const mas = xs.length > ver.length ? `<button class="dp-mas" data-mas-resp>Ver ${xs.length - ver.length} más</button>` : k === 'respondida' && verResp && xs.length > 6 ? '<button class="dp-mas" data-mas-resp>Ver menos</button>' : '';
        return `<section class="dp-col${colMovil === k ? ' activa' : ''}" data-columna="${k}"><h3><i class="dp-punto ${COL_PUNTO[k]}"></i>${t}<span>${xs.length}</span></h3>
          <div class="dp-col-l">${ver.map(s => tarjeta(s, k !== 'respondida')).join('') || '<div class="dp-vacio">Nada aquí</div>'}${mas}</div></section>`;
      };
      // Las columnas vacías se angostan (siguen ahí para soltar una tarjeta) y cada una conserva por dónde iba.
      const llenas = COLS.filter(([k]) => por[k].length).length, cols = COLS.map(([k]) => llenas && !por[k].length ? 'minmax(120px,.35fr)' : 'minmax(0,1fr)').join(' ');
      const alturas = Object.fromEntries([...raiz.querySelectorAll('.dp-col')].map(c => [c.dataset.columna, c.querySelector('.dp-col-l').scrollTop]));
      vis.innerHTML = `${admin ? '<div id="dp-met"></div><div id="dp-rank-mini"></div>' : ''}<div class="dp-tabs" role="group">${COLS.map(([k, t]) => `<button data-col="${k}" aria-pressed="${colMovil === k}">${t} ${por[k].length}</button>`).join('')}</div>
        <div class="dp-kanban" style="--dp-cols:${cols}">${COLS.map(([k, t]) => col(k, t)).join('')}</div>
        <div class="dp-barra" id="dp-barra"${sel.size ? '' : ' hidden'}><span>${sel.size} alojamiento${sel.size === 1 ? '' : 's'} elegido${sel.size === 1 ? '' : 's'}</span>
          <button class="btn-sec" data-limpiar>Quitar selección</button><button class="btn-acc" data-juntas><i class="fa-brands fa-whatsapp"></i> Consultar juntas</button></div>`;
      raiz.querySelectorAll('.dp-col').forEach(c => { c.querySelector('.dp-col-l').scrollTop = alturas[c.dataset.columna] || 0; });
      metricasPintar();
      rankMini();
    } else {
      vis.innerHTML = (lista.length ? GRUPOS.map(([t, f]) => { const xs = lista.filter(f); return xs.length ? `<section class="dp-grupo"><h3>${t}<span>${xs.length}</span></h3><div class="dp-lista">${xs.map(s => tarjeta(s, false)).join('')}</div></section>` : ''; }).join('')
        : nada('No tienes solicitudes en los últimos 7 días. Puedes pedir desde aquí, desde una cotización, desde el lead, desde la ficha del Tarifario o escribiéndole a Lyra por WhatsApp.'));
    }
    vis.scrollTop = alto;
  }

  const seccion = raiz?.closest('.section');
  const huella = n => n.tagName + '|' + (n.name || '') + '|' + JSON.stringify(n.dataset);
  function poner(el, html) {
    if (!el || el.dpHtml === html) return false;
    const a = document.activeElement, k = el !== a && el.contains(a) ? huella(a) : null, alto = el.scrollTop;
    el.dpHtml = html; el.innerHTML = html; if (alto) el.scrollTop = alto;
    if (k) [...el.querySelectorAll('button,input,select,textarea')].find(n => huella(n) === k)?.focus({ preventScroll: true });
    return true;
  }
  document.querySelector('body>.dp-lado')?.remove();
  if (puedeCrear && raiz) {
    const lado = Object.assign(document.createElement('button'), { type: 'button', className: 'dp-lado', innerHTML: '<i class="fas fa-plus" aria-hidden="true"></i>Consultar Disponibilidad' });
    lado.addEventListener('click', () => pedir({})); document.body.append(lado);
  }
  function marcarVista() {
    const activa = !!seccion?.classList.contains('active'), tab = activa && !grande && vista === 'tablero', b = document.body.classList;
    b.toggle('dp-activa', activa); b.toggle('dp-en-chats', activa && grande); b.toggle('dp-en-hilo', activa && grande && !!hilo);
    b.toggle('dp-con-barra', tab && sel.size > 0);
    if (!(activa && chatsVisibles()) && !hiloPanel) pararVoz();
    medirAlto();
  }
  if (seccion) new MutationObserver(marcarVista).observe(seccion, { attributes: true, attributeFilter: ['class'] });
  // En iPhone el teclado no achica 100dvh: el alto del chat abierto sale de lo que de verdad se ve.
  function medirAlto() {
    const pv = document.querySelector('.dp-ver .dp-panel'), ve = window.visualViewport;
    if (pv) pv.style.height = matchMedia('(min-width:900px)').matches || !ve || Math.abs(ve.scale - 1) > .01 ? '' : Math.round(ve.height / (parseFloat(getComputedStyle(document.body).zoom) || 1)) + 'px';
    const caja = raiz?.querySelector('.dp-chats.con-hilo'); if (!caja || !document.body.classList.contains('dp-en-hilo')) return;
    const vv = window.visualViewport; if (vv && Math.abs(vv.scale - 1) > .01) return;
    caja.style.setProperty('--dp-alto', Math.round((vv?.height || window.innerHeight) / (parseFloat(getComputedStyle(document.body).zoom) || 1)) + 'px');
  }
  (window.visualViewport || window).addEventListener('resize', medirAlto);

  // Los chats: a un lado del tablero, recogidos en una franja o en grande. En el teléfono solo hay «en grande», desde su pestaña.
  const movil = () => !matchMedia('(min-width:821px)').matches;
  let grande = false, dock = 'rail', animDock = null;
  const chatsVisibles = () => grande || (dock === 'lado' && !movil());
  const suave = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CURVA = 'cubic-bezier(.22,1,.36,1)';
  const entrar = el => { if (el?.animate && suave()) el.animate([{ opacity: 0, transform: 'translateX(11px)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: CURVA }); };
  function ponerDock() {
    const d = caja('.dp-dock'), m = caja('.dp-marco'); if (!d) return;
    d.dataset.modo = grande ? 'grande' : dock; m.dataset.dock = dock; m.toggleAttribute('data-grande', grande);
    caja('.dp-vista').inert = grande;
    const b = d.querySelector('[data-chats-tam]'), txt = grande ? 'Volver al tablero' : 'Ver en grande';
    b.dataset.chatsModo = grande ? dock : 'grande'; b.title = txt; b.setAttribute('aria-label', txt);
    b.innerHTML = `<i class="fas ${grande ? 'fa-compress' : 'fa-expand'}"></i>${grande ? ' ' + (vista === 'tablero' ? txt : 'Reducir') : ''}`;
  }
  // La animación recorta la caja con clip-path: el tablero no se vuelve a acomodar en cada cuadro.
  function modoChats(m) {
    const d = caja('.dp-dock'); if (!d) return;
    const antes = d.offsetWidth, eraGrande = grande, tel = movil();
    animDock?.cancel(); animDock = null;
    grande = m === 'grande';
    if (!grande && dock !== m) dock = m;
    if (tel && !grande) { hilo = null; caja('.dp-chats').classList.remove('con-hilo'); }
    const anima = !tel && eraGrande !== grande && d.animate && suave();
    const recorte = w => `inset(0 ${Math.max(0, w)}px 0 0 round 14px)`;
    const fin = () => {
      ponerDock();
      if (!grande && hilo?.solo) { hilo = null; pararVoz(); caja('.dp-chats').classList.remove('con-hilo'); pintarListaChats(); }
      marcarVista();
    };
    if (grande) {
      fin();
      if (!tel && !hilo && chats?.[0]) abrirHilo(chats[0], true);
      if (anima) animDock = d.animate([{ clipPath: recorte(d.offsetWidth - antes) }, { clipPath: recorte(0) }], { duration: 260, easing: CURVA });
      else if (tel) irA(0);
    } else if (anima) {
      caja('.dp-vista').inert = false;
      const w = dock === 'rail' ? 48 : caja('.dp-vista').offsetLeft - 11;
      animDock = d.animate([{ clipPath: recorte(0) }, { clipPath: recorte(antes - w) }], { duration: 200, easing: CURVA, fill: 'forwards' });
      const a = animDock; a.onfinish = () => { animDock = null; fin(); a.cancel(); if (hilo) entrar(caja('.dp-ct')); };
    } else { fin(); if (dock === 'lado') entrar(d); }
    pintar(true);
    if (chatsVisibles() && Date.now() - chatsEn > 30000) cargarChats().then(pintarListaChats);
  }
  // Desde la tarjeta: abre ahí mismo el chat de esa solicitud; si son varios, la lista queda filtrada por ella.
  const chatsDe = id => (chats || []).filter(c => c.solicitudes.some(s => s.id === id));
  function verChatDe(id) {
    const xs = chatsDe(id); if (!xs.length) return;
    if (movil()) modoChats('grande'); else if (!grande && dock !== 'lado') modoChats('lado');
    if (xs.length === 1) return abrirHilo(xs[0]);
    if (hilo) cerrarHilo();
    chatFiltro = ''; chatQ = '#' + id; caja('[data-chat-q]').value = chatQ; pintarListaChats();
  }
  function cerrarHilo() { hilo = null; pararVoz(); caja('.dp-chats').classList.remove('con-hilo'); marcarVista(); pintarListaChats(); }

  let ultMet = null;
  async function metricas() { ultMet = await rpc('disp_metricas', {}, true); metricasPintar(); }
  function metricasPintar() {
    const box = document.getElementById('dp-met'); if (!box || !ultMet) return;
    const m = ultMet, min = v => v == null ? '—' : v < 60 ? Math.round(v) + ' min' : (v / 60).toFixed(1) + ' h';
    const kpi = (c, ic, t, v, s) => `<div class="dp-kpi" data-c="${c}"><i class="fas ${ic}"></i><div><small>${t}</small><b>${v}</b><span>${s}</span></div></div>`;
    box.innerHTML = `<div class="dp-kpis">${kpi('acc', 'fa-inbox', 'Pendientes', m.pendientes ?? 0, `${m.en_cola ?? 0} en cola`)}${kpi('ambar', 'fa-hand', 'Hasta tomarla', min(m.min_tomar), 'mediana')}${kpi('azul', 'fa-stopwatch', 'Hasta responder', min(m.min_respuesta), 'mediana')}${kpi('verde', 'fa-circle-check', 'Disponible', m.pct_disponible != null ? Math.round(m.pct_disponible) + ' %' : '—', `de ${m.creadas ?? 0} pedidas`)}</div>`;
  }

  raiz.addEventListener('click', async e => {
    const t = e.target.closest('button,[data-abrir],input'); if (!t) return;
    if (t.dataset.vista) return t.dataset.vista === 'chats' ? modoChats('grande') : cambiarVista(t.dataset.vista);
    if (t.dataset.chatsModo) { const m = t.dataset.chatsModo; modoChats(m); return caja(m === 'rail' ? '.dp-dk-rail' : '[data-chats-tam]')?.focus({ preventScroll: true }); }
    if (t.dataset.verChat) return verChatDe(+t.dataset.verChat);
    if (t.dataset.rankDias) { rankDias = +t.dataset.rankDias; return cargarRanking().then(pintar); }
    if (t.dataset.rankToggle !== undefined) { rankAbierto = !rankAbierto; return rankMini(); }
    if (t.dataset.pedirRank !== undefined) { const r = rank.find(x => String(x.clave) === t.dataset.pedirRank); if (r) pedirDesdeRank(r); return; }
    if (t.dataset.chat) { const c = chats?.find(x => claveChat(x) === t.dataset.chat); return c && abrirHilo(c); }
    if (t.dataset.chatFiltro !== undefined) { chatFiltro = t.dataset.chatFiltro; return pintarListaChats(); }
    if (t.dataset.chatVolver !== undefined) { cerrarHilo(); entrar(caja('.dp-cl')); return movil() ? irA(iba) : undefined; }
    if (t.dataset.chatReintentar !== undefined) return cargarChats().then(pintarListaChats);
    if (t.dataset.chatSoltar !== undefined) return soltarChat(t);
    if (t.dataset.abrirSol) return abrir(+t.dataset.abrirSol);
    if (t.dataset.archivo) return abrirArchivo(t);
    if (t.dataset.col) { colMovil = t.dataset.col; return pintar(); }
    if (t.dataset.nueva !== undefined) return pedir({});
    if (t.dataset.masResp !== undefined) { verResp = !verResp; return pintar(); }
    if (t.dataset.sel) { const id = +t.dataset.sel; t.checked ? sel.add(id) : sel.delete(id); const b = document.getElementById('dp-barra'); if (b) { b.hidden = !sel.size; b.querySelector('span').textContent = `${sel.size} alojamiento${sel.size === 1 ? '' : 's'} elegido${sel.size === 1 ? '' : 's'}`; } return marcarVista(); }
    if (t.dataset.limpiar !== undefined) { sel.clear(); return pintar(); }
    if (t.dataset.juntas !== undefined) return consultar([...sel]);
    if (t.dataset.tomar) { const listo = ocupado(t); if (await rpc('disp_tomar', { p_id: +t.dataset.tomar })) { ok('Tomada'); await refrescar(); } listo(); return; }
    if (e.target.closest('[data-no-abrir]')) return;
    if (t.dataset.abrir) abrir(+t.dataset.abrir);
  });
  raiz.addEventListener('input', e => {
    if (e.target.dataset?.chatQ !== undefined) { chatQ = e.target.value; pintarListaChats(); }
    if (hilo && e.target.closest?.('[data-chat-f]')) borradores.set(claveChat(hilo), e.target.value);
  });
  raiz.addEventListener('submit', e => { const f = e.target.closest('[data-chat-f]'); if (f) { e.preventDefault(); enviarAlProveedor(f); } });
  raiz.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.dataset?.abrir) abrir(+e.target.dataset.abrir);
    if (e.key === 'Escape' && grande && !movil() && !e.target.matches('input,textarea')) modoChats(dock);
  });
  // Al pasar por un chat se va trayendo: cuando se toca, ya está.
  let asomo = null;
  raiz.addEventListener('pointerover', e => {
    const b = e.target.closest?.('[data-chat]'); clearTimeout(asomo); if (!b || hilos.has(b.dataset.chat)) return;
    asomo = setTimeout(() => { const c = chats?.find(x => claveChat(x) === b.dataset.chat); if (c && !hilos.has(b.dataset.chat)) traerHilo(hiloDe(c)); }, 90);
  });
  // Arrastrar entre columnas: En cola → Tomada toma; Tomada → En cola suelta. El resto se hace en el detalle.
  raiz.addEventListener('dragstart', e => { const c = e.target.closest?.('[data-abrir]'); if (c) e.dataTransfer.setData('text/plain', c.dataset.abrir); });
  raiz.addEventListener('dragover', e => { const col = e.target.closest?.('.dp-col'); if (col) { e.preventDefault(); col.classList.add('sobre'); } });
  raiz.addEventListener('dragleave', e => e.target.closest?.('.dp-col')?.classList.remove('sobre'));
  raiz.addEventListener('drop', async e => {
    const col = e.target.closest?.('.dp-col'); if (!col) return; e.preventDefault(); col.classList.remove('sobre');
    const id = +e.dataTransfer.getData('text/plain'), s = lista.find(x => x.id === id); if (!s) return;
    const a = col.dataset.columna, card = raiz.querySelector(`[data-abrir="${id}"]`);
    if (a !== s.estado && !(s.estado === 'en_cola' || (s.estado === 'tomada' && a === 'en_cola'))) { abrir(id); return; }
    if (a === s.estado) return;
    if (card) { card.classList.add('dp-cargando'); col.querySelector('h3').after(card); }
    if (s.estado === 'en_cola') { if (await rpc('disp_tomar', { p_id: id })) ok('Tomada'); }
    else if (await rpc('disp_soltar', { p_id: id })) ok('Devuelta a la cola');
    await refrescar();
  });

  // ---------- Panel lateral / modal ----------
  function panel(titulo, html, pie, centro, alCerrar) {
    cerrarPanel();
    const v = document.createElement('div'); v.className = 'dp-velo' + (centro ? ' centro' : ''); v.id = 'dp-velo';
    v.innerHTML = `<div class="dp-panel" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><div class="dp-pcab"><h3>${titulo}</h3><button class="dp-x" data-cerrar aria-label="Cerrar">✕</button></div>
      <div class="dp-cuerpo">${html}</div>${pie ? `<div class="dp-ppie">${pie}</div>` : ''}</div>`;
    const pedirCerrar = async () => { if (alCerrar && await alCerrar() === false) return; cerrarPanel(); };
    v.addEventListener('click', e => { if (e.target === v || e.target.closest('[data-cerrar]')) pedirCerrar(); });
    v.addEventListener('keydown', e => { if (e.key === 'Escape') pedirCerrar(); });
    document.body.appendChild(v);
    v.querySelector('.dp-x').focus();
    return v;
  }
  let chatAbierto = null, ultD = null, chatTimer = null;
  function cerrarPanel() { dpCal?.cerrar(); document.getElementById('dp-velo')?.remove(); abierta = null; V = null; abrirTk++; chatAbierto = null; soltarPanel(); clearInterval(chatTimer); }
  function soltarPanel() { const h = hiloPanel; if (!h) return; hiloPanel = null; pararVoz(); ponerBorrador(h); }
  function ponerBorrador(h) { const ta = h === hilo && document.querySelector('#dp-ct [data-chat-f] textarea'); if (ta) ta.value = borradores.get(claveChat(h)) || ''; }

  // ---------- La ventana de una solicitud ----------
  // Se abre sobre el tablero. Cada parte se cambia sola y solo si es distinta (poner): un dato nuevo no borra lo que se
  // está escribiendo, no corta el audio ni cambia el chat abierto. V: lo que se ve y lo que se está corrigiendo.
  let V = null;
  const detalles = new Map();
  const visible = (el, si) => { if (el) el.hidden = !si; };
  const ventana = () => abierta != null && V ? document.querySelector('#dp-velo.dp-ver .dp-ver-c') : null;
  function hilosDe(s) {
    const cs = chatsDe(s.id), hs = cs.map(c => hilos.get(claveChat(c))).filter(h => h?.listo);
    return { cs, mapa: chatsPorPosada(s, hs.map(h => ({ clave: claveChat(h), cons: h.cons }))), seguro: !!chats && hs.length === cs.length, eventos: detalles.get(s.id)?.eventos || [] };
  }
  const ctxDe = s => { const x = hilosDe(s); return { admin, uid: uid(), ahora: Date.now(), chats: x.cs, tarda: it => rankDe(it)?.med_h, escribio: it => quienEscribio(s, it, x), x }; };
  // La tarjeta ya trae casi todo: la ventana se pinta al instante con ella y se completa cuando llega el detalle.
  function solVentana() {
    const fila = [...(listas.tablero || []), ...(listas.mias || [])].find(s => s.id === abierta), det = detalles.get(abierta)?.solicitud;
    if (!fila || !det) return det || fila || null;
    const [base, manda] = V.fresco ? [fila, det] : [det, fila], otros = new Map((base.items || []).map(i => [i.id, i]));
    return { ...base, ...manda, no_leidos: fila.no_leidos, items: (manda.items || []).map(i => ({ ...otros.get(i.id), ...i })) };
  }
  // `pre`: el detalle ya vino con el refresco.
  async function abrir(id, refresco, pre) {
    if (pre?.solicitud) detalles.set(id, pre);
    if (refresco && chatAbierto && abierta === id) { if (pre) ultD = pre; pintarChatLyra(); return; }
    if (abierta !== id || !ventana()) armarVentana(id);
    if (pre) V.fresco = true;
    pintarVer();
    if (pre) return;
    const tk = abrirTk, d = await rpc('disp_detalle', { p_id: id }, refresco);
    if (tk !== abrirTk) return;
    if (!d?.solicitud) { if (!refresco && !solVentana()) cerrarPanel(); return; }
    detalles.set(id, d); V.fresco = true; pintarVer();
  }
  function armarVentana(id) {
    const v = panel(`#${id}`, `<div class="dp-ver-c" data-lado="iz"><div class="dp-seg dp-ver-lado" role="group" aria-label="Qué ver"><button type="button" data-lado="iz" aria-pressed="true">En qué va</button><button type="button" data-lado="de" aria-pressed="false">Chat</button></div>
      <div class="dp-ver-iz"><div class="dp-bloque" data-v="cab"></div><div class="dp-bloque" data-v="items"></div><div class="dp-bloque" data-v="lyra"></div><details class="dp-ver-h"><summary>Historial</summary><ul class="dp-tl" data-v="hist"></ul></details></div>
      <div class="dp-ver-de"><div class="dp-seg dp-ver-tabs" role="group" aria-label="Con quién es el chat" data-v="tabs"></div><div class="dp-lleva" data-v="lleva"></div>
        <section class="dp-ct" data-hilo-panel hidden></section>
        <section class="dp-ct" data-v="int" hidden><div class="dp-ct-cuerpo" id="dp-msgs" tabindex="0" aria-label="Chat interno"></div><div class="dp-ct-pie"><form class="dp-ct-caja" id="dp-chat-f"><textarea rows="1" maxlength="4000"></textarea><button class="btn-acc" type="submit"><i class="fas fa-paper-plane"></i> Enviar</button></form></div></section></div></div>`);
    v.classList.add('dp-ver'); v.querySelector('.dp-panel').setAttribute('aria-label', `Solicitud #${id}`);
    abierta = id; V = { s: null, fresco: false, chat: null, fijo: false, corrige: null, otra: null, leidos: 0 };
    v.querySelector('#dp-chat-f textarea').value = borradores.get('int|' + id) || '';
    pegarAbajo(v.querySelector('#dp-msgs')); medirAlto();
    if (!latidoChats) latidoChats = setInterval(latirChats, 8000);
    const traerHilos = () => abierta === id && chatsDe(id).forEach(c => { const h = hiloDe(c); if (!h.listo) traerHilo(h); });
    if (chats) traerHilos(); else cargarChats().then(() => { pintarListaChats(); traerHilos(); pintarVer(); });
    v.addEventListener('input', e => {
      if (e.target.closest('#dp-chat-f')) borradores.set('int|' + id, e.target.value);
      else if (hiloPanel && e.target.closest('[data-chat-f]')) borradores.set(claveChat(hiloPanel), e.target.value);
    });
    v.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && e.target.closest('#dp-chat-f textarea')) { e.preventDefault(); e.target.form.requestSubmit(); } });
    v.addEventListener('submit', e => {
      const f = e.target; if (!f.matches('[data-sim-f],[data-chat-f],#dp-chat-f,[data-hace-f]')) return; e.preventDefault();
      if (f.matches('[data-sim-f]')) enviarSimulado(f); else if (f.matches('[data-chat-f]')) enviarAlProveedor(f); else if (f.id === 'dp-chat-f') enviarInterno(f, id);
      else if (V.otra != null) hacer(f.querySelector('[data-hace="alt"]'));
    });
    v.addEventListener('click', e => clicVentana(e, v, id));
  }

  // Con quién se habla en el chat interno. Null: la pidió y la lleva la misma persona.
  const otroDe = s => admin && s.creado_por_id !== uid() ? pila(nombreLindo(s.creado_por_nombre)) || 'quien la pidió' : s.tomada_por_id && s.tomada_por_id !== uid() ? pila(nombreLindo(s.tomada_por_nombre)) : admin ? null : 'quien la tome';
  const CARGANDO = '<div class="dp-vacio">Cargando…</div>';
  function pintarVer() {
    const c = ventana(); if (!c) return;
    const p = k => c.querySelector(`[data-v="${k}"]`), s = V.s = solVentana(), d = detalles.get(abierta);
    if (!s) { poner(p('cab'), CARGANDO); return; }
    ultD = { ...d, solicitud: s };
    const ctx = ctxDe(s), cs = ctx.x.cs, full = esFullDay(s);
    poner(c.closest('.dp-panel').querySelector('.dp-pcab h3'), `${esc(nombreLindo(s.cliente_nombre || s.destino || 'Solicitud'))}<small>#${s.id}</small>`);
    poner(p('cab'), cabVentana(s));
    // Las posadas: cada una guarda su caja, con el formulario que tenga abierto.
    const cont = p('items'), ids = s.items.map(i => i.id).join();
    if (cont.dataset.ids !== ids) {
      cont.dataset.ids = ids; const antes = new Map([...cont.children].map(n => [n.dataset.item, n]));
      s.items.forEach(it => {
        let n = antes.get(String(it.id)); antes.delete(String(it.id));
        if (!n) { n = document.createElement('div'); n.className = 'dp-item'; n.dataset.item = it.id; n.innerHTML = '<div class="dp-ver-t" data-p="info"></div><ol class="dp-pasos" data-p="pasos"></ol><div class="dp-ver-t" data-p="resp"></div><div data-p="hace"></div><div class="dp-acc" data-p="mas"></div><div class="dp-ver-t" data-resp-form></div>'; }
        cont.append(n);
      });
      antes.forEach(n => n.remove());
    }
    s.items.forEach((it, ix) => {
      const n = cont.children[ix], q = k => n.querySelector(`[data-p="${k}"]`), [color, estado] = estadoPosada(it, ctx), sinDatos = full ? '' : `Sin plan ni ${unidadDeItem(it).min}`;
      const dist = it.habitaciones_lista || [], linea = [it.plan, dist.length ? '' : it.habitacion, it.proveedor_nombre && normAloj(it.proveedor_nombre) !== normAloj(it.alojamiento) ? nombreLindo(it.proveedor_nombre) : ''].filter(Boolean).map(esc).join(' · ') || (dist.length ? '' : sinDatos);
      poner(q('info'), `<h5><span>${esc(nombreLindo(it.alojamiento))}</span><em style="--c:${TONO[color]}">${esc(estado)}</em></h5>${linea ? `<div class="dp-linea">${linea}</div>` : ''}${dist.length ? `<div class="dp-linea">${dist.map((r, j) => `${prefDist(r, j)}<b>${esc(r.hab)}</b> (${esc(habOcupTxt(r))})`).join(' · ')}</div>` : ''}`);
      poner(q('pasos'), pasosPosada(s, it, ctx).map(x => `<li class="${x.k}" style="--c:${TONO[x.c]}"><b>${esc(x.t)}</b><span>${esc(x.d)}</span></li>`).join(''));
      q('pasos').setAttribute('aria-label', 'En qué va ' + nombreLindo(it.alojamiento));
      poner(q('resp'), respuestaDe(s, it)); poner(q('hace'), botonesDe(s, it, ctx)); poner(q('mas'), masDe(s, it, ix));
    });
    const conChat = new Set(cs.map(claveChat)), enChat = x => conChat.has(claveChat(x)) || cs.some(k => hilos.get(claveChat(k))?.cons.some(y => y.id === x.id));
    if (poner(p('lyra'), d ? bloqueLyra(d, enChat) : '') && p('lyra').firstElementChild) pintarLyra(c, d);
    visible(c.querySelector('.dp-ver-h'), d?.eventos?.length);
    poner(p('hist'), (d?.eventos || []).map(ev => `<li>${hora(ev.creado_en)} · <b>${esc(ev.usuario_nombre || 'Sistema')}</b> ${esc(accionTxt(ev, s))}</li>`).join(''));
    pintarLado(c, p, s, d, ctx);
  }
  function cabVentana(s) {
    const full = esFullDay(s), mia = s.creado_por_id === uid(), cerrada = ['respondida', 'cancelada'].includes(s.estado), abiertos = s.items.filter(sinRespuesta), habs = s.habitaciones || [], ninos = habs.some(h => (h.ninos || []).length);
    const accs = [
      admin && s.estado === 'en_cola' && '<button class="btn-acc" data-a="tomar">Tomar</button>',
      admin && s.tomada_por_id && !cerrada && '<button class="btn-sm" data-a="soltar">Soltar</button>',
      admin && !cerrada && '<button class="btn-sm" data-a="pasar">Pasar a…</button>',
      admin && !cerrada && abiertos.length > 1 && '<button class="btn-sm" data-a="consultar"><i class="fa-brands fa-whatsapp"></i> Consultar a todas</button>',
      (mia || admin) && !cerrada && '<button class="btn-sm" data-a="editar"><i class="fas fa-pen"></i> Editar</button>',
      s.estado === 'respondida' && (mia || admin) && s.items.some(viejo) && '<button class="btn-sm" data-a="reconfirmar"><i class="fas fa-rotate"></i> Re-confirmar</button>',
      s.lead_id && abrirLead && `<button class="btn-sm" data-a="lead">Abrir lead #${s.lead_id}</button>`,
      (mia || admin) && s.estado !== 'cancelada' && '<button class="btn-sm" data-a="cancelar">Cancelar solicitud</button>',
    ].filter(Boolean).join('');
    const grupo = full ? (ninos ? 'Edades: ' + ninosTxt(habs[0].ninos) : '') : ninos || habs.length > 1 ? habTxt(habs, unidadDeSolicitud(s).singular) : '', avisos = chips({ ...s, no_leidos: 0 });
    return `<p class="dp-ver-q">${esc(quienPidio(s))}${quienAtiende(s) ? `<br>${esc(s.estado === 'cancelada' ? 'Cancelada' : quienAtiende(s))}` : ''}</p>
      <p class="dp-ver-d">${[s.cliente_nombre && nombreLindo(s.destino), fechasLindas(s), full ? 'Full Day' : plural(noches(s), 'noche'), paxTxt(habs, unidadDeSolicitud(s).pax), s.mascotas?.length && 'Llevan ' + mascotasTxt(s.mascotas), s.canal && s.canal !== 'web' && 'Desde ' + (CANALES[s.canal] || s.canal)].filter(Boolean).map(esc).join(' · ')}${grupo ? `<br>${esc(grupo)}` : ''}</p>
      ${avisos ? `<div class="dp-chips">${avisos}</div>` : ''}${s.estado === 'en_cola' && s.fuera_horario ? '<div class="dp-nota"><i class="fas fa-moon"></i> Llegó fuera de horario: se atenderá desde las 7:00.</div>' : ''}
      ${s.notas ? `<div class="dp-nota"><i class="fas fa-note-sticky"></i> ${esc(s.notas)}</div>` : ''}${accs ? `<div class="dp-acc">${accs}</div>` : ''}`;
  }
  function respuestaDe(s, it) {
    const full = esFullDay(s), puede = admin || s.creado_por_id === uid();
    return `${it.precio_confirmado != null ? `<div class="dp-precio">${esc(precioTxt(it, full))}</div>` : ''}${it.respuesta_texto ? `<div class="dp-linea">${esc(it.respuesta_texto)}</div>` : ''}${viejo(it) ? '<div class="dp-linea">Respondida hace más de 24 h: puede haber cambiado.</div>' : ''}${(it.alternativas || []).map((a, k) => `<div class="dp-alt"><span><b>${esc(nombreLindo(a.alojamiento || it.alojamiento))}</b>${a.check_in ? ` · ${full ? fCorta(a.check_in) : `${fCorta(a.check_in)} al ${fCorta(a.check_out || s.check_out)}`}` : ''}${a.precio ? ` · $${esc(String(a.precio))}` : ''}${a.texto ? ` · ${esc(a.texto)}` : ''}</span>${a.solicitud_id ? `<button class="btn-sm" data-ir="${a.solicitud_id}">Ver #${a.solicitud_id}</button>` : puede ? `<button class="btn-sm" data-aceptar="${it.id}:${k}">Aceptar alternativa</button>` : ''}</div>`).join('')}`;
  }
  function masDe(s, it, ix) {
    const puede = admin || s.creado_por_id === uid();
    return `${puedeCrear && puede && sinRespuesta(it) && s.notas?.includes(NOTA_BT_SOLICITUD) && prepararCotizacionBt ? `<button class="btn-sm" data-cotizar-bt="${ix}">Preparar cotización</button>` : ''}${it.estado === 'disponible' && it.precio_confirmado != null && puede && aplicarCotizacion ? `<button class="btn-sm" data-aplicar="${ix}">${it.aplicado_cotizacion_en ? 'Aplicada · volver a aplicar' : s.cotizacion_id || it.cotizacion_item_idx != null ? 'Aplicar a la cotización' : 'Cotizar con esto'}</button>` : ''}`;
  }
  // Lo que se marca con un toque. Las compras de la web van siempre por el formulario: al guardar, el cliente recibe la respuesta.
  const unidadesDe = (s, it) => esFullDay(s) ? UNIDAD_FULL_DAY : it.tipo === 'paquete' ? { persona_total: 'por persona (paquete completo)', total: 'total del grupo (paquete completo)' } : UNIDAD;
  const unidadDef = (s, it) => s.canal === 'web' ? 'total' : esFullDay(s) || it.tipo === 'paquete' ? 'persona_total' : 'noche';
  function botonesDe(s, it, ctx) {
    if (!admin || ['cancelada', 'en_cola'].includes(s.estado)) return '';
    const b = (k, t, c = 'btn-sec') => `<button type="button" class="${c}" data-hace="${k}">${t}</button>`, enlace = (k, t) => b(k, t, 'dp-enlace');
    const f = x => `<form class="dp-hace" data-hace-f data-item="${it.id}">${x}</form>`, resp = !sinRespuesta(it), web = s.canal === 'web', edita = V.corrige === it.id;
    if (resp && !edita) return f(enlace(web ? 'detalles' : 'corregir', it.estado === 'sin_respuesta' ? 'Anotar respuesta tardía' : 'Corregir respuesta'));
    if (!edita && !leEscribieron(it)) return f(b('escribi', 'Ya le escribí', 'btn-acc') + b('wa', '<i class="fa-brands fa-whatsapp"></i> Escribirle ahora') + (esFullDay(s) ? '' : b('lyra', 'Que le escriba Lyra')) + enlace(web ? 'detalles' : 'corregir', 'Ya respondió'));
    if (web) return f(b('detalles', 'Anotar la respuesta', 'btn-acc'));
    if (!edita && ctx.escribio(it)?.nombre === 'Lyra') return f(enlace('corregir', 'Anotar la respuesta yo'));
    if (V.otra === it.id) return f(`<label class="larga"><input name="otra" maxlength="1000" placeholder="¿Qué ofrece?" aria-label="Qué ofrece" value="${esc(it.estado === 'alternativa' ? it.respuesta_texto || '' : '')}" autocomplete="off"></label>${b('alt', 'Guardar', 'btn-acc')}${b('sinotra', 'Cancelar')}`);
    const moneda = resp && it.moneda || 'USD', und = resp && it.precio_unidad || unidadDef(s, it);
    return f(`<label>${{ EUR: '€', VES: 'Bs' }[moneda] || '$'}<input name="precio" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Precio, si lo dio" aria-label="Precio, si lo dio" value="${resp ? it.precio_confirmado ?? '' : ''}"></label><label><select name="unidad" aria-label="El precio es">${Object.entries(unidadesDe(s, it)).map(([k, t]) => `<option value="${k}"${k === und ? ' selected' : ''}>${t}</option>`).join('')}</select></label>${b('si', 'Hay cupo')}${b('no', 'No hay')}${b('otra', 'Otra opción')}${enlace('detalles', 'Más detalles')}${edita ? enlace('nocorrige', 'Cancelar') : ''}`);
  }
  async function hacer(b) {
    const k = b.dataset.hace, f = b.closest('form'), s = V?.s, it = s?.items.find(i => i.id === +f.dataset.item); if (!it || f.inert) return;
    const cj = f.closest('.dp-item'), form = cj.querySelector('[data-resp-form]'), foco = q => (cj.querySelector(`.dp-hace ${q}`) || cj.querySelector('.dp-hace button'))?.focus({ preventScroll: true });
    if (k === 'corregir') { V.corrige = it.id; V.otra = null; pintarVer(); return foco('[name=precio]'); }
    if (k === 'nocorrige') { V.corrige = V.otra = null; pintarVer(); return foco('button'); }
    if (k === 'otra' || k === 'sinotra') { V.otra = k === 'otra' ? it.id : null; pintarVer(); return foco(V.otra ? '[name=otra]' : '[name=precio]'); }
    if (k === 'detalles') { formRespuesta(form, s, it); return form.querySelector('select')?.focus(); }
    if (k === 'lyra') return lyraForm(form, [{ ...it, s }], s, null);
    const otro = otroDe(s), loVe = otro && otro !== 'quien la tome' ? `. ${otro} ya lo ve` : '';
    let hecho, w = null, fn, args;
    if (k === 'escribi' || k === 'wa') {
      const wa = telWa(it.proveedor_telefono), g = (k === 'wa' && it.proveedor_id ? s.items.filter(i => i.proveedor_id === it.proveedor_id && sinRespuesta(i) && !leEscribieron(i)) : [it]).map(i => ({ ...i, s })), msg = textoConsulta(g);
      if (k === 'wa' && !wa) return consultar(g.map(i => i.id), s);
      if (k === 'wa') w = window.open('', '_blank');
      fn = 'disp_registrar_consulta'; args = { p_item_ids: g.map(i => i.id), p_mensaje: msg, p_telefono: it.proveedor_telefono || null, p_proveedor_id: it.proveedor_id || null };
      hecho = () => { if (k === 'wa') { const url = `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`; if (w) w.location = url; else window.open(url, '_blank'); } ok((g.length > 1 ? `Marcadas ${g.length}` : 'Marcado') + loVe); };
    } else {
      const estado = { si: 'disponible', no: 'no_disponible', alt: 'alternativa' }[k]; if (!estado) return;
      const igual = it.estado === estado, precio = f.elements.precio, texto = k === 'alt' ? f.elements.otra.value.trim() : igual ? it.respuesta_texto || '' : '';
      if (k === 'alt' && !texto) return f.elements.otra.focus();
      if (k === 'si' && !precio.checkValidity()) { error('Revisa el precio'); return precio.focus(); }
      fn = 'disp_responder_item';
      args = { p_item_id: it.id, p: { estado, precio: k === 'si' ? precio.value : k === 'alt' && igual ? it.precio_confirmado ?? '' : '', moneda: !sinRespuesta(it) && it.moneda || 'USD', precio_unidad: f.elements.unidad?.value || it.precio_unidad || unidadDef(s, it), texto, alternativas: (it.alternativas || []).filter(a => igual || a.solicitud_id) } };
      hecho = () => ok('Listo' + loVe);
    }
    f.inert = true; const listo = ocupado(b);
    try {
      if (!await rpc(fn, args)) return void w?.close();
      hecho(); if (V) V.corrige = V.otra = null; form.innerHTML = ''; await refrescar(abierta === s.id ? s.id : null);
      if (cj.isConnected && !movil()) foco('button');
    } finally { f.inert = false; listo(); }
  }

  // ----- El lado del chat -----
  function pintarLado(c, p, s, d, ctx) {
    const cs = ctx.x.cs, otro = otroDe(s), con = otro && otro !== 'quien la tome' ? otro : 'el equipo', claves = cs.map(claveChat);
    // Lo que se abre solo se decide una vez, cuando ya se sabe qué chats hay; después manda la persona.
    if (!V.fijo) { V.chat = s.no_leidos ? 'int' : claves[Math.max(0, cs.findIndex(x => admin && x.atencion))] || 'int'; V.fijo = !!chats || chatsFallo; }
    if (V.chat !== 'int' && !claves.includes(V.chat)) V.chat = 'int';
    const x = cs[claves.indexOf(V.chat)], h = x ? hiloDe(x) : null, ms = d?.mensajes, aLaVistaInt = !h && (c.dataset.lado === 'de' || matchMedia('(min-width:900px)').matches);
    if (aLaVistaInt && ms?.length && (s.no_leidos || V.leidos !== ms.length)) {
      V.leidos = ms.length; s.no_leidos = 0; Object.values(listas).flat().forEach(y => { if (y.id === s.id) y.no_leidos = 0; });
      rpc('disp_marcar_leido', { p_id: s.id }, true); badge();
    }
    const sinLeer = s.no_leidos ? ` · ${s.no_leidos} sin leer` : '', tab = (k, t) => `<button type="button" data-ver-tab="${esc(k)}" aria-pressed="${V.chat === k}">${t}</button>`;
    visible(p('tabs'), cs.length);
    poner(p('tabs'), cs.map(y => tab(claveChat(y), esc(nombreLindo(y.nombre)))).join('') + tab('int', `Con ${esc(con)}${sinLeer}`));
    poner(c.querySelector('button[data-lado="de"]'), 'Chat' + sinLeer);
    poner(p('lleva'), h ? tomarDeLyra(d, h) : cs.length ? '' : llevaDe(s, ctx, con));
    if (h !== hiloPanel) { if (hiloPanel) pararVoz(); hiloPanel = h; if (h) { h.bajar = true; traerHilo(h); } }
    visible(c.querySelector('[data-hilo-panel]'), h); visible(p('int'), !h);
    if (h) return pintarHilo(h);
    const cu = c.querySelector('#dp-msgs'), ta = c.querySelector('#dp-chat-f textarea'), abajo = !cu.dataset.listo || cu.scrollHeight - cu.scrollTop - cu.clientHeight < 90, ahora = Date.now();
    const nuevo = poner(cu, !ms ? CARGANDO : ms.map((m, i) => { const a = ms[i - 1], sigue = a && a.mio === m.mio && a.usuario_nombre === m.usuario_nombre; return `<div class="dp-msg${m.mio ? ' mio' : ''}${sigue ? ' sigue' : ''}">${sigue ? '' : `<small>${m.mio ? 'Tú' : esc(nombreLindo(m.usuario_nombre))}${CANAL_MSG[m.canal] ? ' · ' + CANAL_MSG[m.canal] : ''}</small>`}<p class="dp-tx">${esc(m.texto)}</p><time>${horaCorta(m.creado_en, ahora)}</time></div>`; }).join('')
      || `<div class="dp-ct-nada"><p>Sin mensajes. Lo que escribas aquí le llega ${con === 'el equipo' ? 'al equipo' : 'a ' + esc(con)} al momento.</p></div>`);
    if (nuevo && abajo) cu.scrollTop = cu.scrollHeight; if (ms) cu.dataset.listo = '1';
    visible(ta.form, s.estado !== 'cancelada');
    const pista = con === 'el equipo' ? 'Escribe al equipo…' : `Escribe a ${con}…`; if (ta.placeholder !== pista) { ta.placeholder = pista; ta.setAttribute('aria-label', pista); }
  }
  function tomarDeLyra(d, h) {
    const c = admin && !h.manual && lyraDe(d).find(x => !x.prueba && ['esperando', 'repreguntada', 'escalada'].includes(x.estado_lyra) && h.cons.some(y => y.id === x.id));
    return c ? `<span>Lyra le escribe a este proveedor.</span><button type="button" class="btn-sm" data-lyra-pausar="${c.id}">Lo tomo yo</button>` : '';
  }
  // Sin chat en el CRM: quién la lleva. Nunca se dice que alguien escribió si no quedó marcado.
  function llevaDe(s, ctx, con) {
    if (s.estado === 'en_cola' || s.estado === 'cancelada' || !s.tomada_por_id) return `<span>Chat con <b>${esc(con)}</b></span>`;
    if (s.tomada_por_id === uid()) return `<span><b>La llevas tú por tu WhatsApp.</b> ${con === 'el equipo' ? 'Aquí queda lo que marques.' : esc(con) + ' ve aquí lo que marques.'}</span>`;
    const por = s.items.map(it => ctx.escribio(it)).find(x => x && x.nombre !== 'Lyra');
    return por ? `<span><b>La lleva ${esc(nombreLindo(por.nombre))} por su WhatsApp.</b> Esa conversación no se ve aquí; en qué va, sí.</span>` : `<span><b>La tiene ${esc(pila(nombreLindo(s.tomada_por_nombre)) || 'el equipo')}.</b> Cuando marque algo, lo ves aquí al momento.</span>`;
  }
  async function enviarInterno(f, id) {
    const ta = f.querySelector('textarea'), b = f.querySelector('button'), txt = ta.value.trim(); if (!txt || b.disabled) return ta.focus();
    const listo = ocupado(b); ta.readOnly = true;
    const r = await rpc('disp_mensaje', { p_id: id, p_texto: txt, p_canal: 'crm' });
    listo(); ta.readOnly = false; ta.focus();
    if (r) { borradores.delete('int|' + id); ta.value = ''; delete f.closest('.dp-ct').querySelector('.dp-ct-cuerpo').dataset.listo; await refrescar(abierta === id ? id : null); }
  }

  async function clicVentana(e, v, id) {
    const b = e.target.closest('button'); if (!b || b.closest('.dp-voz')) return;
    if (b.dataset.hace) return hacer(b);
    if (b.dataset.lado) { const c = ventana(); if (!c) return; c.dataset.lado = b.dataset.lado; c.querySelectorAll('.dp-ver-lado button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); if (hiloPanel) hiloPanel.bajar = true; return pintarVer(); }
    if (b.dataset.verTab) { V.chat = b.dataset.verTab; V.fijo = true; return pintarVer(); }
    if (b.dataset.archivo) return abrirArchivo(b);
    if (b.dataset.chatSoltar !== undefined) return soltarChat(b);
    if (b.dataset.volver !== undefined) { chatAbierto = null; soltarPanel(); clearInterval(chatTimer); abierta = null; abrir(id, false, ultD); return refrescar(id, true); }
    if (b.dataset.sug) { const ta = v.querySelector('[data-sim-f] textarea'); if (ta && !ta.disabled) { ta.value = SUG_SIM[+b.dataset.sug]; ta.focus(); } return; }
    if (b.dataset.lyraChat) return abrirChatLyra(+b.dataset.lyraChat);
    if (b.dataset.lyraPausar) {
      if (!(await confirmar({ titulo: '¿Lo tomas tú?', detalle: 'Lyra deja de escribirle a este proveedor. Lo que conteste te llega por Telegram.', textoOk: 'Lo tomo yo' }))) return;
      const listo = ocupado(b), r = await lyra({ modo: 'pausar', consulta_id: +b.dataset.lyraPausar }); listo();
      if (r?.ok) { ok('Lyra ya no le escribe'); if (hiloPanel) traerHilo(hiloPanel); await refrescar(id); }
      return;
    }
    if (b.dataset.lyraTerminar) {
      const listo = ocupado(b), r = await lyra({ modo: 'pausar', consulta_id: +b.dataset.lyraTerminar }); listo();
      if (r?.ok) { ok('Prueba terminada'); await refrescar(id); }
      return;
    }
    const s = V?.s, a = b.dataset.a; if (!s) return;
    const simple = { tomar: ['disp_tomar', 'Tomada'], soltar: ['disp_soltar', 'Devuelta a la cola'], cancelar: ['disp_cancelar', 'Cancelada'], reconfirmar: ['disp_reconfirmar', 'Pedida otra vez: vuelve a la cola'] }[a];
    if (simple) {
      if (a === 'cancelar' && !(await confirmar({ titulo: '¿Cancelar esta solicitud?', detalle: 'El admin deja de atenderla.', textoOk: 'Cancelar solicitud', destructivo: true }))) return;
      const listo = ocupado(b);
      if (await rpc(simple[0], { p_id: id })) { ok(simple[1]); await refrescar(id); }
      return listo();
    }
    if (a === 'pasar') return pasar(s);
    if (a === 'consultar') return consultar(s.items.filter(sinRespuesta).map(i => i.id), s);
    if (a === 'editar') return pedir({ editar: s });
    if (a === 'lead') { cerrarPanel(); return abrirLead(s.lead_id); }
    if (b.dataset.ir) return abrir(+b.dataset.ir);
    if (b.dataset.aceptar) { const [iid, k] = b.dataset.aceptar.split(':'), listo = ocupado(b), r = await rpc('disp_aceptar_alternativa', { p_item_id: +iid, p_idx: +k }); listo(); if (r) { ok(r.ya_aceptada ? 'Ya estaba aceptada' : `Nueva solicitud #${r.solicitud_id}`); return refrescar(r.solicitud_id); } return; }
    if (b.dataset.cotizarBt !== undefined) { if (prepararCotizacionBt(s, s.items[+b.dataset.cotizarBt], true)) cerrarPanel(); return; }
    if (b.dataset.aplicar) { const it = s.items[+b.dataset.aplicar]; cerrarPanel(); if (await aplicarCotizacion(s, it)) await rpc('disp_marcar_aplicado', { p_item_id: it.id }, true); }
  }
  function accionTxt(ev, s) {
    const d = ev.detalle || {}, it = s.items.find(i => i.id === ev.item_id), nom = it ? ` ${it.alojamiento}` : '';
    const full = esFullDay(s);
    const campos = { check_in: full ? 'fecha' : 'entrada', check_out: 'salida', habitaciones: full ? 'grupo' : 'habitaciones', mascotas: 'mascotas', notas: 'notas', urgente: 'urgente', cliente_nombre: 'cliente', destino: 'destino' };
    const val = (k, v) => k === 'mascotas' ? mascotasTxt(v) || 'ninguna' : k === 'habitaciones' ? (full ? paxTxt(v) : habTxt(v, unidadDeSolicitud(s).singular)) : k.startsWith('check') ? fCorta(v) : v === true ? 'sí' : v === false ? 'no' : (v ?? '—');
    switch (ev.accion) {
      case 'creada': return 'creó la solicitud' + (d.padre_id ? ` (alternativa de #${d.padre_id})` : '');
      case 'tomada': return 'la tomó';
      case 'soltada': return 'la devolvió a la cola';
      case 'pasada': return 'la pasó a otro admin';
      case 'consultada': return 'consultó al proveedor';
      case 'editada': return 'editó: ' + Object.entries(d.cambios || {}).filter(([k]) => !full || k !== 'check_out').map(([k, c]) => `${campos[k] || k} ${val(k, c.antes)} → ${val(k, c.despues)}`).join('; ') + (d.reabiertos ? ` (${d.reabiertos} respuesta${d.reabiertos > 1 ? 's' : ''} vuelven a consultarse)` : '');
      case 'item_reabierto': return `reabrió${nom}` + (d.estado ? ` (antes: ${ESTADO_ITEM[d.estado] || d.estado}${d.precio != null ? ' ' + d.precio + ' ' + (d.moneda || '') : ''})` : '');
      case 'respondida': return `respondió${nom}: ${ESTADO_ITEM[d.estado] || d.estado}${d.precio != null ? ' ' + d.precio + ' ' + (d.moneda || '') : ''}`;
      case 'respuesta_editada': return `actualizó la respuesta de${nom}: ${ESTADO_ITEM[d.estado] || d.estado}${d.precio != null ? ' ' + d.precio + ' ' + (d.moneda || '') : ''}` + (d.antes ? ` (antes ${ESTADO_ITEM[d.antes.estado] || ''}${d.antes.precio != null ? ' ' + d.antes.precio : ''})` : '');
      case 'alternativa_aceptada': return `aceptó una alternativa → #${d.nueva_id}`;
      case 'aplicada_cotizacion': return `aplicó${nom} a la cotización`;
      case 'cancelada': return 'canceló' + (d.motivo ? ': ' + d.motivo : '');
      case 'reconfirmada': return 'pidió re-confirmar';
      case 'item_agregado': return `agregó${nom}`;
      case 'item_quitado': return `quitó${nom}`;
      case 'lyra_respondio': return `· Lyra cargó la respuesta de ${d.proveedor || 'el proveedor'}`;
      case 'lyra_escalo': return `· Lyra pidió ayuda con ${d.proveedor || 'el proveedor'}${d.motivo ? ': ' + d.motivo : ''}`;
      case 'lyra_vencio_48h': return `· ${d.alojamiento || 'El alojamiento'} no respondió en 48 h`;
      case 'lyra_sin_respuesta': return `· ${d.proveedor || 'El proveedor'} no le respondió a Lyra`;
      case 'lyra_mensaje': return `· ${d.proveedor || 'El proveedor'} escribió: ${String(d.texto || '').slice(0, 120)}`;
      case 'lyra_pausada': return 'tomó la conversación con el proveedor (Lyra en pausa)';
      case 'lyra_devuelta': return 'le devolvió la conversación con el proveedor a Lyra';
      default: return ev.accion.replace(/_/g, ' ');
    }
  }
  const CANAL_MSG = { telegram: 'Telegram', lyra: 'vía Lyra' };
  function formRespuesta(box, s, it) {
    const full = esFullDay(s), paq = it.tipo === 'paquete';
    const unidades = full ? UNIDAD_FULL_DAY : paq ? { persona_total: 'por persona (paquete completo)', total: 'total del grupo (paquete completo)' } : UNIDAD;
    const web = s.canal === 'web';
    const unidadDef = web ? 'total' : full || paq ? 'persona_total' : 'noche';
    const alts = (it.alternativas || []).filter(a => !a.solicitud_id);
    box.innerHTML = `<form class="dp-form">
      <label class="dp-campo"><span>Respuesta</span><select name="estado">${['disponible', 'no_disponible', 'alternativa'].map(k => `<option value="${k}"${it.estado === k ? ' selected' : ''}>${ESTADO_ITEM[k]}</option>`).join('')}</select></label>
      <label class="dp-campo"><span>Precio confirmado</span><input name="precio" type="number" min="0" step="0.01" inputmode="decimal" value="${it.precio_confirmado ?? ''}"></label>
      <label class="dp-campo"><span>Moneda</span><select name="moneda">${['USD', 'EUR', 'VES'].map(k => `<option${(it.moneda || 'USD') === k ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
      <label class="dp-campo"><span>El precio es</span><select name="unidad">${Object.entries(unidades).map(([k, t]) => `<option value="${k}"${(it.precio_unidad || unidadDef) === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="dp-campo ancho"><span>Nota para el asesor</span><textarea name="texto" maxlength="1000">${esc(it.respuesta_texto || '')}</textarea></label>
      <div class="dp-campo ancho"><span>Alternativas</span><div data-alts></div><button type="button" class="btn-sm" data-alt-mas>+ Alternativa</button></div>
      ${web ? '<p class="dp-linea ancho">Compra de la web: al guardar, el cliente recibe la respuesta por WhatsApp y correo.</p>' : ''}
      <div class="dp-acc ancho"><button class="btn-acc" type="submit">Guardar respuesta</button><button class="btn-sec" type="button" data-cancelar>Cancelar</button></div></form>`;
    const f = box.querySelector('form'), cont = f.querySelector('[data-alts]');
    const filaAlt = (a = {}) => { const d = document.createElement('div'); d.className = 'dp-fila'; d.innerHTML = `<label class="dp-campo grande"><span>${full ? 'Excursión' : 'Alojamiento'}</span><input data-k="alojamiento" value="${esc(a.alojamiento || '')}" placeholder="${esc(it.alojamiento)}"></label>
      <div class="dp-campo"><span>${full ? 'Fecha' : 'Entrada'}</span><input type="hidden" data-k="check_in" value="${a.check_in || ''}"><button type="button" class="dp-fecha" data-dp-fecha="check_in" aria-haspopup="dialog" aria-expanded="false" aria-controls="dp-calendario"><i class="far fa-calendar" aria-hidden="true"></i><span data-dp-fecha-txt>Elegir fecha</span></button></div>${full ? '' : `<div class="dp-campo"><span>Salida</span><input type="hidden" data-k="check_out" value="${a.check_out || ''}"><button type="button" class="dp-fecha" data-dp-fecha="check_out" aria-haspopup="dialog" aria-expanded="false" aria-controls="dp-calendario"><i class="far fa-calendar" aria-hidden="true"></i><span data-dp-fecha-txt>Elegir fecha</span></button></div>`}
      <label class="dp-campo"><span>Precio</span><input data-k="precio" type="number" min="0" step="0.01" value="${a.precio ?? ''}"></label><label class="dp-campo grande"><span>Detalle</span><input data-k="texto" value="${esc(a.texto || '')}"></label>
      <button type="button" class="btn-sm" data-alt-x aria-label="Quitar alternativa">✕</button>`; cont.appendChild(d); pintarBotonesFecha(d); };
    alts.forEach(filaAlt);
    f.addEventListener('click', e => {
      const bf = e.target.closest('[data-dp-fecha]');
      if (bf) {
        const fila = bf.closest('.dp-fila'), ci = fila?.querySelector('[data-k="check_in"]'), co = fila?.querySelector('[data-k="check_out"]'), cal = calendario();
        if (ci) {
          if (cal.abiertoEn(bf)) cal.cerrar(true);
          else cal.abrir({ boton: bf, campo: bf.dataset.dpFecha, unico: full,
            leer: () => ({ ida: ci.value, vuelta: co?.value || '' }),
            aplicar: ({ ida, vuelta }) => {
              if (ci.value !== ida) ci.value = ida;
              if (!full && co && co.value !== (vuelta || '')) co.value = vuelta || '';
              pintarBotonesFecha(fila);
            } });
        }
        return;
      }
      if (e.target.closest('[data-alt-mas]')) filaAlt(); if (e.target.closest('[data-alt-x]')) e.target.closest('.dp-fila').remove(); if (e.target.closest('[data-cancelar]')) box.innerHTML = '';
    });
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const nuevas = [...cont.querySelectorAll('.dp-fila')].map(r => Object.fromEntries([...r.querySelectorAll('[data-k]')].map(i => [i.dataset.k, i.type === 'number' ? (i.value === '' ? null : Number(i.value)) : i.value.trim()]).filter(([, v]) => v !== '' && v != null))).filter(a => Object.keys(a).length);
      const p = { estado: f.estado.value, precio: f.precio.value, moneda: f.moneda.value, precio_unidad: f.unidad.value, texto: f.texto.value, alternativas: [...(it.alternativas || []).filter(a => a.solicitud_id), ...nuevas] };
      const listo = ocupado(f.querySelector('[type=submit]'));
      if (await rpc('disp_responder_item', { p_item_id: it.id, p })) { ok('Respuesta guardada'); box.innerHTML = ''; await refrescar(s.id); }
      listo();
    });
  }

  async function pasar(s) {
    admins ||= ((await sb.from('usuarios').select('id,nombre').eq('rol', 'admin').is('desactivado_at', null).order('nombre')).data || []).filter(a => !a.nombre.startsWith('__gate'));
    const v = panel('Pasar a otro admin', `<div class="dp-acc">${admins.filter(a => a.id !== s.tomada_por_id).map(a => `<button class="btn-sm" data-a="${a.id}">${esc(a.nombre)}</button>`).join('')}</div>`, '', true);
    v.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b) return; const listo = ocupado(b); if (await rpc('disp_pasar', { p_id: s.id, p_a: b.dataset.a })) { ok('Pasada a ' + b.textContent); await refrescar(s.id); } listo(); });
  }

  // ---------- Consultar al proveedor (WhatsApp prellenado, agrupado por proveedor) ----------
  const textoConsulta = g => 'Buenas, ¿me confirma disponibilidad y tarifa para:\n\n' + g.map(i => {
    const dist = (i.habitaciones_lista || []).length, uni = unidadDeItem(i);
    const oc = dist ? distLargo(i).replace(/\n/g, '\n  ') : habLargo(i.s.habitaciones, uni.singular).replace(/\n/g, '\n  ');
    return `• ${i.alojamiento}${i.plan ? ' · ' + i.plan : ''}${!dist && i.habitacion ? ' · ' + i.habitacion : ''}\n  ${fechasConsulta(i.s)}\n  ${esFullDay(i.s) ? paxTxt(i.s.habitaciones) + (i.s.habitaciones[0]?.ninos?.length ? ` · edades ${ninosTxt(i.s.habitaciones[0].ninos)}` : '') : oc}${i.s.mascotas?.length ? `\n  Llevan ${mascotasTxt(i.s.mascotas)}` : ''}`;
  }).join('\n\n') + '\n\n¡Gracias!';
  async function consultar(ids, sol) {
    if (!ids.length) return error(ERRORES.sin_items);
    const fuente = sol ? [sol] : lista;
    const elegidos = fuente.flatMap(s => (s.items || []).filter(i => ids.includes(i.id)).map(i => ({ ...i, s })));
    const grupos = [...elegidos.reduce((m, i) => { const k = i.proveedor_id || 'sin-' + i.id; if (!m.has(k)) m.set(k, []); m.get(k).push(i); return m; }, new Map()).values()]
      .sort((a, b) => (rankDe(b[0])?.indice ?? -1) - (rankDe(a[0])?.indice ?? -1));
    const v = panel(grupos.length > 1 ? `Consultar a ${grupos.length} proveedores` : 'Consultar al proveedor', grupos.map((g, k) => `<div class="dp-wa" data-g="${k}">
      <div class="dp-cab"><span>${esc(g[0].proveedor_nombre || g[0].alojamiento)}</span><small>${g.every(i => esFullDay(i.s)) ? plural(g.length, 'excursión', 'excursiones') : plural(g.length, 'opción', 'opciones')}${rankDe(g[0])?.med_h != null ? ` · suele responder ${fmtH(rankDe(g[0]).med_h)}` : ''}</small></div>
      <label class="dp-campo"><span>WhatsApp del proveedor</span><input data-tel inputmode="tel" value="${esc(g[0].proveedor_telefono || '')}" placeholder="0414…"></label>
      ${g[0].proveedor_id && !g[0].proveedor_telefono ? '<div class="dp-linea">Sin teléfono en Proveedores: el que escribas se guarda.</div>' : ''}
      <label class="dp-campo"><span>Mensaje</span><textarea data-msg rows="8">${esc(textoConsulta(g))}</textarea></label>
      <div class="dp-acc"><button class="btn-acc" data-enviar="${k}"><i class="fa-brands fa-whatsapp"></i> Abrir WhatsApp y marcar consultando</button><button class="btn-sm" data-solo="${k}">Solo marcar consultando</button>${g.some(i => esFullDay(i.s)) ? '' : `<button class="btn-sm" data-lyra="${k}"><i class="fas fa-robot"></i> Que consulte Lyra</button>`}</div></div>`).join(''), '', false);
    v.addEventListener('click', async e => {
      const bl = e.target.closest('[data-lyra]');
      if (bl) { const k = +bl.dataset.lyra; return lyraForm(v.querySelector(`[data-g="${k}"]`), grupos[k], sol, () => { grupos[k].forEach(i => sel.delete(i.id)); }); }
      const b = e.target.closest('[data-enviar],[data-solo]'); if (!b) return;
      const k = +(b.dataset.enviar ?? b.dataset.solo), caja = v.querySelector(`[data-g="${k}"]`), g = grupos[k];
      const tel = caja.querySelector('[data-tel]').value.trim(), msg = caja.querySelector('[data-msg]').value.trim(), wa = telWa(tel);
      if (b.dataset.enviar !== undefined && !wa) return error('Escribe el WhatsApp del proveedor');
      const w = b.dataset.enviar !== undefined ? window.open('', '_blank') : null;
      const listo = ocupado(b);
      const r = await rpc('disp_registrar_consulta', { p_item_ids: g.map(i => i.id), p_mensaje: msg, p_telefono: tel || null, p_proveedor_id: g[0].proveedor_id || null });
      if (!r) { w?.close(); listo(); return; }
      if (w) w.location = `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`;
      g.forEach(i => sel.delete(i.id));
      caja.innerHTML = `<div class="dp-linea"><b>${esc(g[0].proveedor_nombre || g[0].alojamiento)}</b>: consultando.</div>`;
      const fin = !v.querySelector('[data-enviar]');
      if (fin && !sol) cerrarPanel();
      await refrescar(fin && sol ? sol.id : null);
    });
  }

  // ---------- Lyra le escribe al proveedor y sigue la conversación ----------
  async function lyra(body, silencio = false) {
    const { data, error: e } = await sb.functions.invoke('lyra-proveedores', { body });
    if (e || !data) { if (!silencio) error('No se pudo hablar con Lyra'); return null; }
    if (!data.ok) { if (!silencio) error(ERRORES_LYRA[data.error] || ERRORES[data.error] || data.error || 'Error'); return data; }
    return data;
  }
  let proveedoresLyra = null;
  async function lyraForm(caja, g, sol, alEnviar) {
    const ids = g.map(i => i.id), st = { canal: undefined, destino: undefined, proveedor_id: g[0].proveedor_id || null, prueba: null, mensaje: undefined, asunto: undefined };
    let b = null;
    const guardarEdicion = () => {
      const d = caja.querySelector('[data-dest]'), m = caja.querySelector('[data-msg]'), a = caja.querySelector('[data-asunto]');
      if (d) st.destino = d.value; if (m && !m.readOnly) st.mensaje = m.value; if (a) st.asunto = a.value;
    };
    const cargar = async () => {
      caja.innerHTML = '<div class="dp-vacio">Lyra prepara el mensaje…</div>';
      b = await lyra({ modo: 'borrador', item_ids: ids, canal: st.canal, destino: st.destino, proveedor_id: st.proveedor_id });
      if (b?.error === 'sin_proveedor') return elegirProveedor();
      if (!b?.ok) { caja.innerHTML = `<div class="dp-linea">${esc(ERRORES_LYRA[b?.error] || 'No se pudo preparar')}</div>`; return; }
      st.canal = b.canal; st.destino = b.destino; st.proveedor_id = b.proveedor.id; st.mensaje = undefined; st.asunto = undefined;
      pintar();
    };
    const pintar = () => {
      const activa = (b.lyra_activa || []).length, p = st.prueba;
      caja.innerHTML = `<div class="dp-cab"><span><i class="fas fa-robot"></i> Lyra consulta a ${esc(b.proveedor.nombre)}</span><small>${g.length} alojamiento${g.length > 1 ? 's' : ''}</small></div>
        <div class="dp-modos" role="group" aria-label="Modo">${MODOS_LYRA.map(([k, t, ic, d]) => `<button type="button" class="dp-modo" data-modo="${k || ''}" aria-pressed="${k === p}"><b><i class="fas ${ic}"></i> ${t}</b><span>${d}</span></button>`).join('')}</div>
        ${!p && b.config && !b.config.envio_real ? '<div class="dp-linea"><b>Modo prueba:</b> el mensaje queda registrado pero no le llega al proveedor (salvo números de prueba).</div>' : ''}
        ${p === 'posada' ? '<div class="dp-linea"><b>Ojo:</b> la posada recibe este mensaje de verdad y no sabe que es una prueba.</div>' : ''}
        ${activa && !p ? '<div class="dp-linea">Lyra ya tiene una consulta abierta con estos alojamientos.</div>' : ''}
        <div class="dp-acc">${['whatsapp', 'correo'].map(c => `<button type="button" class="btn-sm${st.canal === c ? ' btn-acc' : ''}" data-canal="${c}"><i class="${c === 'whatsapp' ? 'fa-brands fa-whatsapp' : 'fas fa-envelope'}"></i> ${c === 'whatsapp' ? 'WhatsApp' : 'Correo'}</button>`).join('')}</div>
        <label class="dp-campo"><span>${st.canal === 'whatsapp' ? 'WhatsApp del proveedor' : 'Correo del proveedor'}${p === 'simulada' ? ' (no se le envía nada)' : ''}</span><input data-dest ${st.canal === 'whatsapp' ? 'inputmode="tel" placeholder="584141234567"' : 'type="email" placeholder="reservas@hotel.com"'} value="${esc(st.destino ?? b.destino ?? '')}"></label>
        ${b.asunto != null ? `<label class="dp-campo"><span>Asunto</span><input data-asunto maxlength="200" value="${esc(st.asunto ?? b.asunto)}"></label>` : ''}
        <label class="dp-campo"><span>Mensaje${b.editable ? '' : ' (plantilla aprobada de WhatsApp, no se edita)'}</span><textarea data-msg rows="8"${b.editable ? '' : ' readonly'}>${esc(b.editable ? (st.mensaje ?? b.mensaje) : b.mensaje)}</textarea></label>
        <div class="dp-linea">Lyra solo pregunta disponibilidad y tarifa. Si el proveedor pide confirmar, pagar o negociar, te avisa por Telegram.</div>
        <div class="dp-acc"><button class="btn-acc" data-lyra-enviar><i class="fas ${p === 'simulada' ? 'fa-vial' : p === 'posada' ? 'fa-flask' : 'fa-paper-plane'}"></i> ${p === 'simulada' ? 'Empezar simulación' : p === 'posada' ? 'Enviar prueba a la posada' : 'Enviar con Lyra'}</button></div>`;
      caja.onclick = async e => {
        const m = e.target.closest('[data-modo]');
        if (m) { guardarEdicion(); st.prueba = m.dataset.modo || null; return pintar(); }
        const c = e.target.closest('[data-canal]');
        if (c && c.dataset.canal !== st.canal) { st.canal = c.dataset.canal; st.destino = undefined; return cargar(); }
        const env = e.target.closest('[data-lyra-enviar]'); if (!env) return;
        const destino = caja.querySelector('[data-dest]').value.trim();
        if (!destino) return error(st.canal === 'whatsapp' ? 'Escribe el WhatsApp del proveedor' : 'Escribe el correo del proveedor');
        const listo = ocupado(env);
        const r = await lyra({ modo: 'enviar', item_ids: ids, canal: st.canal, destino: st.canal === 'whatsapp' ? (telWa(destino) || destino) : destino, prueba: st.prueba,
          proveedor_id: st.proveedor_id, mensaje: b.editable ? caja.querySelector('[data-msg]').value : null, asunto: caja.querySelector('[data-asunto]')?.value || null });
        listo();
        if (!r?.ok) return;
        caja.onclick = null;
        if (r.prueba) {
          ok(r.prueba === 'simulada' ? 'Simulación lista: escribe como la posada' : 'Prueba enviada a la posada');
          caja.innerHTML = `<div class="dp-linea"><i class="fas fa-flask"></i> <b>${esc(b.proveedor.nombre)}</b>: prueba ${r.prueba === 'simulada' ? 'simulada' : 'con la posada'} en curso.</div>`;
          if (!sol) return;
          await refrescar(sol.id);
          return abrirChatLyra(r.consulta_id);
        }
        alEnviar?.();
        ok(r.simulado ? 'Registrado en modo prueba' : 'Lyra le escribió al proveedor');
        caja.innerHTML = `<div class="dp-linea"><i class="fas fa-robot"></i> <b>${esc(b.proveedor.nombre)}</b>: Lyra está consultando${r.simulado ? ' (prueba)' : ''}.</div>`;
        await refrescar(sol ? sol.id : null);
      };
    };
    const elegirProveedor = async () => {
      proveedoresLyra ||= (await rpc('listar_proveedores', { p_solo_activos: true }, true)) || [];
      caja.innerHTML = `<label class="dp-campo"><span>¿A qué proveedor le escribe Lyra?</span><select data-prov><option value="">Elegir…</option>${proveedoresLyra.map(p => `<option value="${p.id}">${esc(p.nombre)}</option>`).join('')}</select></label>`;
      caja.querySelector('[data-prov]').onchange = e => { if (e.target.value) { st.proveedor_id = +e.target.value; cargar(); } };
    };
    await cargar();
  }

  // ---------- Conversaciones de Lyra con proveedores (tarjetas + vista de chat) ----------
  const lyraDe = d => (d?.consultas || []).filter(c => c.agente === 'lyra');
  const consultaLyra = id => lyraDe(ultD).find(c => c.id === id);
  const vivaLyra = c => ['esperando', 'repreguntada'].includes(c.estado_lyra);
  const modoChip = c => c.prueba ? `<span class="dp-chip morado">${c.prueba === 'simulada' ? 'Simulada' : 'Prueba · posada real'}</span>` : '';
  function bloqueLyra(d, enChat = () => false) {
    const cs = lyraDe(d).filter(c => c.prueba || !enChat(c));
    if (!admin || !cs.length) return '';
    return `<h4>Lyra con proveedores</h4>${cs.map(c => {
      const [txt, color] = ESTADO_LYRA[c.estado_lyra] || [c.estado_lyra, ''];
      const toma = ['esperando', 'repreguntada', 'escalada'].includes(c.estado_lyra);
      return `<div class="dp-ly" data-lyra-cons="${c.id}"><div class="dp-ly-ava"><i class="fas fa-robot"></i></div><div class="dp-ly-cu">
        <div class="dp-ly-top"><b>${esc(c.proveedor_nombre || 'Proveedor')}</b>${modoChip(c)}<span class="dp-chip ${color}">${esc(txt)}</span></div>
        <div class="dp-linea">${c.canal === 'whatsapp' ? 'WhatsApp' : 'Correo'} · ${esc(c.destino || '')} · pidió ${esc(c.admin_nombre || '')} hace ${hace(c.enviado_en)}${c.recordatorios ? ` · ${c.recordatorios} recordatorio${c.recordatorios > 1 ? 's' : ''}` : ''}</div>
        ${c.escalado_motivo && ['escalada', 'sin_respuesta'].includes(c.estado_lyra) ? `<div class="dp-linea"><b>Motivo:</b> ${esc(c.escalado_motivo)}</div>` : ''}
        <div class="dp-ly-prev" data-lyra-prev="${c.id}">Cargando…</div>
        <div class="dp-acc"><button class="btn-sm" data-lyra-chat="${c.id}"><i class="fas fa-comments"></i> Ver conversación<span data-lyra-n="${c.id}"></span></button>
          ${c.prueba ? (toma || c.estado_lyra === 'pausada' ? `<button class="btn-sm" data-lyra-terminar="${c.id}">Terminar prueba</button>` : '') : toma ? `<button class="btn-sm" data-lyra-pausar="${c.id}">Lo tomo yo</button>` : ''}</div></div></div>`;
    }).join('')}`;
  }
  async function pintarLyra(v, d) {
    const ids = lyraDe(d).map(c => c.id);
    if (!admin || !ids.length) return;
    const { data } = await sb.from('disponibilidad_consulta_mensajes').select('consulta_id,direccion,texto,creado_en').in('consulta_id', ids).order('creado_en');
    for (const id of ids) {
      const ms = (data || []).filter(m => m.consulta_id === id), u = ms[ms.length - 1];
      const prev = v.querySelector(`[data-lyra-prev="${id}"]`), n = v.querySelector(`[data-lyra-n="${id}"]`);
      if (prev) prev.innerHTML = u ? `<b>${u.direccion === 'saliente' ? 'Lyra' : 'Proveedor'}:</b> ${esc(u.texto)}` : 'Sin mensajes.';
      if (n) n.textContent = ms.length ? ` (${ms.length})` : '';
    }
  }

  const SUG_SIM = ['Sí, tenemos disponibilidad para esas fechas', 'No tenemos cupo para esas fechas', 'Tenemos, son $120 la noche', '¿Para cuántas personas es?', 'Le confirmo y me pasa el abono'];
  const diaDe = t => new Date(t).toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Caracas' });
  let simulando = null;
  function abrirChatLyra(cid) {
    const v = document.getElementById('dp-velo'), c = consultaLyra(cid); if (!v || !c) return;
    soltarPanel(); chatAbierto = cid; simulando = null;
    v.querySelector('.dp-panel').innerHTML = `<div class="dp-pcab"><button class="dp-x" data-volver aria-label="Volver"><i class="fas fa-arrow-left"></i></button><h3>Lyra · ${esc(c.proveedor_nombre || 'Proveedor')}</h3><button class="dp-x" data-cerrar aria-label="Cerrar">✕</button></div>
      <div class="dp-cuerpo dp-ch-cuerpo"><div class="dp-vacio">Cargando conversación…</div></div><div class="dp-ppie" hidden><div class="dp-ch-pie"></div></div>`;
    v.querySelector('[data-volver]').focus();
    clearInterval(chatTimer); chatTimer = setInterval(sondearChat, 6000);
    return pintarChatLyra();
  }
  async function sondearChat() {
    const c = consultaLyra(chatAbierto); if (!c || c.prueba === 'simulada' || !vivaLyra(c) || document.hidden || simulando) return;
    const id = abierta, d = await rpc('disp_detalle', { p_id: id }, true);
    if (d && chatAbierto && abierta === id) { ultD = d; pintarChatLyra(); }
  }
  const nombreItem = id => ultD?.solicitud?.items?.find(i => i.id === id)?.alojamiento || `Alojamiento #${id}`;
  const cargaTxt = r => { const [t, col] = ESTADO_CARGA[r.estado] || [r.estado, '']; const p = r.precio != null ? ' · ' + precioTxt({ precio_confirmado: r.precio, moneda: r.moneda, precio_unidad: r.precio_unidad }).trim() : ''; return [t + p, col]; };
  function pildora(m, nombre = nombreItem) {
    const a = m.analisis; if (!a || m.direccion !== 'saliente') return '';
    if (a.recordatorio) return 'Recordatorio automático';
    const acc = { cerrar: 'Lyra dio la consulta por cerrada', repreguntar: 'Lyra repregunta', esperar: 'Lyra espera', escalar: 'Lyra pasa la consulta a un humano' }[a.accion];
    const its = (a.modelo?.items || []).map(i => `${nombre(i.item_id)}: ${(ESTADO_ITEM[i.estado] || i.estado || '').toLowerCase()}${i.precio ? ' · ' + i.precio + (i.moneda ? ' ' + i.moneda : '') : ''}`);
    return [acc, a.accion === 'escalar' ? a.motivo : null, ...its].filter(Boolean).join(' · ');
  }
  async function pintarChatLyra() {
    const cid = chatAbierto, v = document.getElementById('dp-velo'), c = consultaLyra(cid); if (!v || !c) return;
    const { data } = await sb.from('disponibilidad_consulta_mensajes').select('direccion,autor,texto,simulado,creado_en,analisis').eq('consulta_id', cid).order('creado_en');
    if (chatAbierto !== cid) return;
    const cu = v.querySelector('.dp-ch-cuerpo'), pie = v.querySelector('.dp-ppie'); if (!cu || !pie) return;
    const sim = c.prueba === 'simulada', viva = vivaLyra(c), ms = data || [];
    const abajo = !cu.dataset.listo || cu.scrollHeight - cu.scrollTop - cu.clientHeight < 90;
    const itemsIds = c.prueba ? (c.prueba_items || []) : (ultD?.solicitud?.items || []).filter(i => i.consulta_id === c.id).map(i => i.id);
    const filas = (itemsIds.length ? itemsIds : (ultD?.solicitud?.items || []).map(i => i.id)).map(id => {
      const it = ultD?.solicitud?.items?.find(i => i.id === id) || {};
      const [t, col] = c.prueba ? (c.prueba_resultado?.[id] ? cargaTxt(c.prueba_resultado[id]) : ['Aún sin respuesta', '']) : [ESTADO_ITEM[it.estado] || '', COLOR_ITEM[it.estado] || ''];
      return `<div class="dp-ch-it"><b>${esc(nombreItem(id))}</b><div class="dp-linea">${[it.plan, (it.habitaciones_lista || []).length ? distTxt(it) : it.habitacion].filter(Boolean).map(esc).join(' · ')}</div><em class="${col}">${esc(t)}</em></div>`;
    }).join('');
    let dia = '';
    let hilo = ms.map(m => {
      const d = diaDe(m.creado_en), sep = d !== dia ? `<div class="dp-dia">${esc(d)}</div>` : ''; dia = d;
      const lyraDice = m.direccion === 'saliente', p = pildora(m);
      return `${sep}<div class="dp-msg${lyraDice ? ' mio' : ''}"><small>${lyraDice ? 'Lyra' : (sim ? 'Tú, como la posada' : 'Proveedor')} · ${hora(m.creado_en)}${m.simulado && !sim ? ' · prueba, no enviado' : ''}</small>${esc(m.texto)}</div>${p ? `<div class="dp-pil">${esc(p)}</div>` : ''}`;
    }).join('');
    const ultEnt = [...ms].reverse().find(m => m.direccion === 'entrante');
    if (simulando && ultEnt?.texto !== simulando) hilo += `<div class="dp-msg"><small>Tú, como la posada · ahora</small>${esc(simulando)}</div>`;
    if (simulando) hilo += '<div class="dp-escribe"><i class="fas fa-ellipsis fa-beat-fade"></i> Lyra está escribiendo…</div>';
    cu.innerHTML = `${c.prueba ? `<div class="dp-ch-aviso"><i class="fas fa-flask"></i><span>${sim ? '<b>Simulación.</b> A la posada no le llega nada: escribe como la posada y mira qué contesta Lyra y qué cargaría.' : '<b>Prueba con la posada.</b> El mensaje salió de verdad. Lo que conteste no toca la solicitud ni avisa al asesor.'}</span></div>` : ''}
      <div class="dp-ch-pide"><div class="dp-cab"><span>Lo que Lyra pregunta</span>${modoChip(c)}<span class="dp-chip ${(ESTADO_LYRA[c.estado_lyra] || [])[1] || ''}" style="flex:none">${esc((ESTADO_LYRA[c.estado_lyra] || [c.estado_lyra])[0])}</span></div>${filas}</div>
      <div class="dp-hilo">${hilo || '<div class="dp-vacio">Sin mensajes.</div>'}</div>`;
    if (abajo) cu.scrollTop = cu.scrollHeight;
    cu.dataset.listo = '1';
    const key = [c.prueba, c.estado_lyra].join('|');
    if (pie.dataset.k !== key) {
      pie.dataset.k = key; pie.hidden = false;
      const cabeza = sim && viva ? `<div class="dp-sug">${SUG_SIM.map((t, k) => `<button type="button" class="btn-sm" data-sug="${k}">${esc(t)}</button>`).join('')}</div>
          <form data-sim-f><textarea rows="2" placeholder="Escribe como la posada…" aria-label="Mensaje de la posada"></textarea><button class="btn-acc" type="submit" aria-label="Enviar"><i class="fas fa-paper-plane"></i></button></form>`
        : viva ? '<div class="dp-linea"><i class="fas fa-robot"></i> Lyra contesta sola cuando el proveedor responda.</div>'
        : `<div class="dp-linea">${c.prueba ? 'Prueba terminada.' : 'Esta consulta ya no está activa.'}</div>`;
      const activa = ['esperando', 'repreguntada', 'escalada'].includes(c.estado_lyra), toma = !c.prueba && activa, termina = c.prueba && (activa || c.estado_lyra === 'pausada');
      pie.innerHTML = `<div class="dp-ch-pie">${cabeza}${toma || termina ? `<div class="dp-acc">${toma ? `<button class="btn-sm" data-lyra-pausar="${c.id}">Lo tomo yo</button>` : `<button class="btn-sm" data-lyra-terminar="${c.id}">Terminar prueba</button>`}</div>` : ''}</div>`;
      pie.querySelector('[data-sim-f] textarea')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.target.form.requestSubmit(); } });
    }
  }
  async function enviarSimulado(f) {
    const ta = f.querySelector('textarea'), btn = f.querySelector('[type=submit]'), txt = ta.value.trim(), cid = chatAbierto;
    if (!txt || simulando || !cid) return;
    simulando = txt; ta.value = ''; ta.disabled = true; btn.disabled = true; pintarChatLyra();
    const r = await lyra({ modo: 'simular', consulta_id: cid, texto: txt });
    simulando = null;
    if (r?.ok && r.motivo) ok(r.motivo === 'humano_a_cargo' ? 'La simulación ya no está viva' : 'Lyra no tenía nada más que preguntar');
    await refrescar(abierta);
    ta.disabled = false; btn.disabled = false; if (!r?.ok) ta.value = txt; ta.focus();
  }

  // ---------- Chats de Lyra con proveedores ----------
  // El admin ve todas las conversaciones; el asesor, solo lo hablado por sus solicitudes. Lo decide la base (disp_chats, disp_chat).
  const ESQUELETO_CHATS = `<aside class="dp-dock" data-modo="rail" aria-label="Chats con proveedores"><button type="button" class="dp-dk-rail" data-chats-modo="lado" title="Mostrar los chats con proveedores"><i class="fas fa-comments"></i><span class="dp-chip ambar" data-chats-n></span><b>Chats con proveedores</b></button>
    <header class="dp-dk-cab"><i class="fas fa-comments"></i><b>Chats con proveedores</b><span class="dp-chip ambar" data-chats-n></span><button type="button" class="dp-dk-b" data-chats-tam data-chats-modo="grande"></button><button type="button" class="dp-dk-b" data-chats-modo="rail" title="Ocultar los chats" aria-label="Ocultar los chats"><i class="fas fa-chevron-left"></i></button></header>
    <div class="dp-chats"><aside class="dp-cl"><label class="dp-cl-b"><i class="fas fa-magnifying-glass"></i><input type="search" data-chat-q placeholder="Buscar proveedor o solicitud" aria-label="Buscar proveedor o solicitud"></label>
    <div class="dp-cl-f" id="dp-cl-f"></div><div class="dp-cl-l" id="dp-cl-l"></div></aside><section class="dp-ct" id="dp-ct"></section></div></aside>`;
  let chats = null, chatsEn = 0, chatQ = '', chatFiltro = '', hilo = null, hiloPanel = null, latidoChats = null, chatsFallo = false;
  const borradores = new Map(), hilos = new Map();
  const claveChat = c => c.canal + '|' + c.destino;
  const contactoTxt = c => c.canal === 'correo' ? 'Correo · ' + c.destino : 'WhatsApp · +' + c.destino;
  const vistaPrevia = m => MARCA_VOZ.test(m.texto || '') ? '🎤 Nota de voz' : esc((m.texto || '').replace(/\*([^*\n]+)\*/g, '$1'));
  const quienDice = m => m.autor === 'lyra' ? 'Lyra' : m.autor === 'equipo' ? 'Equipo' : 'Proveedor';
  const chipChat = c => {
    if (admin && c.atencion) return `<span class="dp-chip ambar">${c.manual ? 'Falta responderle' : 'Necesita a una persona'}</span>`;
    if (c.manual) return `<span class="dp-chip">La lleva ${esc(c.manual.persona || 'una persona del equipo')}</span>`;
    const [txt, color] = c.estado_lyra === 'escalada' ? ['La ve una persona del equipo', 'ambar'] : ESTADO_LYRA[c.estado_lyra] || ['', ''];
    return txt ? `<span class="dp-chip ${color}">${esc(txt)}</span>` : '';
  };
  async function cargarChats() {
    const d = await rpc('disp_chats', {}, true);
    if (d) { chats = d.chats || []; chatsEn = Date.now(); }
    chatsFallo = !d;
  }
  // Mientras se mira: lo nuevo del chat abierto cada 8 s; la lista, cada 30 s (cada minuto si está recogida).
  async function latirChats() {
    if (document.hidden) return;
    if (hiloPanel) traerHilo(hiloPanel);
    if (!aLaVista() || (movil() && !grande)) return;
    if (hilo && chatsVisibles()) traerHilo(hilo);
    if (Date.now() - chatsEn > (chatsVisibles() ? 30000 : 60000)) { chatsEn = Date.now(); await cargarChats(); pintarListaChats(); pintarVer(); }
  }
  function pintarListaChats() {
    const box = document.getElementById('dp-cl-l'), fil = document.getElementById('dp-cl-f'); if (!box) return;
    if (!chats && !chatsFallo) { box.innerHTML = '<div class="dp-ct-nada"><p>Cargando chats…</p></div>'; return; }
    if (!chats) { box.innerHTML = '<div class="dp-ct-nada"><p>No se pudieron cargar los chats.</p><button type="button" class="btn-sm" data-chat-reintentar>Volver a intentar</button></div>'; return; }
    const aten = admin ? chats.filter(c => c.atencion) : [], q = normAloj(chatQ);
    raiz.querySelectorAll('[data-chats-n]').forEach(n => { n.textContent = aten.length || ''; n.title = aten.length ? plural(aten.length, 'chat necesita', 'chats necesitan') + ' a una persona' : ''; });
    if (!aten.length) chatFiltro = '';
    fil.innerHTML = aten.length ? `<button type="button" class="dp-op" data-chat-filtro="" aria-pressed="${!chatFiltro}">Todos · ${chats.length}</button><button type="button" class="dp-op" data-chat-filtro="atencion" aria-pressed="${!!chatFiltro}">Necesitan a una persona · ${aten.length}</button>` : '';
    const deSol = /^#(\d+)$/.exec(chatQ.trim())?.[1];
    const xs = (chatFiltro ? aten : chats).filter(c => deSol ? c.solicitudes.some(s => String(s.id) === deSol) : !q || normAloj([c.nombre, c.destino, ...c.solicitudes.map(s => `${s.id} ${s.titulo || ''} ${s.pidio || ''}`)].join(' ')).includes(q));
    const pos = box.scrollTop, foco = box.contains(document.activeElement) ? document.activeElement.dataset.chat : null;
    box.innerHTML = xs.map(c => {
      const sols = c.solicitudes.slice(0, 3).map(s => '#' + s.id).join(' ') + (c.solicitudes.length > 3 ? ' y más' : '');
      return `<button type="button" class="dp-cl-i" data-chat="${esc(claveChat(c))}" aria-current="${!!hilo && claveChat(hilo) === claveChat(c)}">${ava(c.nombre)}<span class="dp-cl-n"><b>${esc(c.nombre)}</b><small>${quienDice(c.ultimo)}: ${vistaPrevia(c.ultimo)}</small><span class="dp-chips">${chipChat(c)}${sols ? `<span>${sols}</span>` : ''}</span></span><time datetime="${esc(c.ultimo.creado_en)}">${hace(c.ultimo.creado_en)}</time></button>`;
    }).join('') || `<div class="dp-ct-nada"><i class="fas fa-comments"></i><p>${q ? 'Ningún chat coincide con esa búsqueda.' : admin ? 'Lyra no ha hablado con proveedores en los últimos 60 días.' : 'Cuando Lyra le escriba a un proveedor por una solicitud tuya, la conversación aparece aquí.'}</p></div>`;
    box.scrollTop = pos;
    if (foco) [...box.querySelectorAll('[data-chat]')].find(b => b.dataset.chat === foco)?.focus({ preventScroll: true });
  }
  const nuevoHilo = (c, solicitud) => ({ ...c, solicitud, ms: new Map(), cons: [], consJ: '', manual: null, escribe: null, listo: false, error: false });
  const hiloVivo = h => h === hilo || h === hiloPanel;
  // En el teléfono el chat tapa la lista: al volver, la página queda donde estaba.
  let iba = 0;
  const irA = y => { window.scrollTo(0, y); document.body.scrollTop = y; };
  // Un chat ya visto se abre al instante con lo guardado y solo se pide lo nuevo. `solo`: lo abrió la pantalla grande, no una persona.
  function hiloDe(c) {
    const k = claveChat(c), h = hilos.get(k) || nuevoHilo(c, null);
    hilos.set(k, Object.assign(h, { nombre: c.nombre })); return h;
  }
  function abrirHilo(c, solo = false) {
    if (!hilo) iba = window.scrollY || document.body.scrollTop || 0;
    const h = hiloDe(c), otro = h !== hilo;
    if (otro) pararVoz(); hilo = h; h.solo = solo; h.bajar = otro;
    const dc = caja('.dp-chats'), entra = !dc.classList.contains('con-hilo') && !grande; dc.classList.add('con-hilo');
    marcarVista(); pintarListaChats(); pintarHilo(h); if (entra) entrar(caja('.dp-ct'));
    return traerHilo(h);
  }
  async function traerHilo(h) {
    // Dos minutos de margen: el archivo de un mensaje termina de guardarse después de que el mensaje aparece.
    const ult = [...h.ms.values()].reduce((a, m) => Math.max(a, Date.parse(m.creado_en)), 0);
    const d = await rpc('disp_chat', { p_canal: h.canal, p_destino: h.destino, p_solicitud: h.solicitud, p_desde: ult ? new Date(ult - 12e4).toISOString() : null }, true);
    if (!d) { if (!h.listo && hiloVivo(h)) { h.error = true; pintarHilo(h); } return; }
    let cambio = !h.listo;
    for (const m of d.mensajes) { const j = JSON.stringify(m); if (h.ms.get(m.clave)?.j !== j) { h.ms.set(m.clave, { ...m, j }); cambio = true; } }
    // La hora entra en la comparación: a las 24 horas la caja se cierra aunque no llegue nada nuevo.
    const consJ = JSON.stringify([d.consultas, d.manual, d.escribe, Date.parse(d.escribe?.hasta) > Date.now()]);
    if (consJ !== h.consJ) { h.cons = d.consultas; h.manual = d.manual || null; h.escribe = d.escribe || null; h.consJ = consJ; cambio = true; }
    h.listo = true; h.error = false;
    if (cambio && hiloVivo(h)) pintarHilo(h);
    if (cambio) pintarVer();
  }
  const consultaHtml = (c, enPanel) => c.solicitudes.map(s => `<article class="dp-ct-sol"><header><i class="fas fa-calendar-check"></i><div><b>Solicitud #${s.id} · ${esc(s.cliente_nombre || s.destino || '')}</b><span>${fechaSolicitud(s)} · ${esc(paxTxt(s.habitaciones, unidadDeSolicitud(s).pax))}${admin && s.pidio ? ' · pidió ' + esc(s.pidio) : ''}</span></div>${enPanel ? '' : `<button type="button" class="btn-sm" data-abrir-sol="${s.id}">Abrir solicitud</button>`}</header>
      ${s.items.length ? `<ul>${s.items.map(i => `<li><span>${esc(i.alojamiento)}</span><span class="dp-chip ${COLOR_ITEM[i.estado] || ''}">${ESTADO_ITEM[i.estado] || esc(i.estado)}</span></li>`).join('')}</ul>` : ''}</article>`).join('');
  const vozHtml = (m, v) => (v.ruta ? `<div class="dp-voz" data-voz="${esc(m.clave)}" data-bucket="${v.bucket}" data-ruta="${esc(v.ruta)}"${v.dice ? ' data-dice' : ''}><button type="button" aria-label="Escuchar la nota de voz"><i class="fas fa-play"></i></button><input type="range" min="0" max="1000" step="1" value="0" disabled aria-label="Avance de la nota de voz"><span>Nota de voz</span></div>` : '<p class="dp-tx">🎤 Nota de voz</p>')
    + (v.dice ? `<p class="dp-tx dp-voz-dice">«${esc(v.dice)}»</p>` : '');
  // `sigue`: el mensaje anterior es de la misma persona, no hace falta repetir quién habla.
  function mensajeHtml(m, nombre, sigue) {
    const g = m.general, voz = vozDeMensaje(m), partes = [];
    if (m.texto && !(voz && (MARCA_VOZ.test(m.texto) || m.texto.trim() === voz.dice.trim()))) partes.push(`<p class="dp-tx">${textoWa(m.texto, esc)}</p>`);
    if (voz) partes.push(vozHtml(m, voz));
    else if (g?.ruta) partes.push(`<button type="button" class="btn-sm" data-archivo="${esc(g.ruta)}"><i class="fas fa-paperclip"></i> ${esc(g.nombre || 'Abrir archivo')}</button>`);
    else if (g?.adjunto) partes.push('<p class="dp-tx">📎 Envió un archivo que no se pudo guardar</p>');
    const falta = { persona: 'necesita a una persona', por_revisar: 'por revisar' }[g?.estado];
    const nota = m.analisis ? pildora({ direccion: m.direccion, analisis: { ...m.analisis, modelo: { items: Array.isArray(m.analisis.items) ? m.analisis.items : [] } } }, nombre) : '';
    return `<div class="dp-msg${m.direccion === 'saliente' ? ' mio' : ''}${sigue ? ' sigue' : ''}">${sigue ? '' : `<small class="${esc(m.autor)}">${esc(m.persona || quienDice(m))}</small>`}${partes.join('')}<time datetime="${esc(m.creado_en)}">${hora(m.creado_en).split(', ').pop()}</time></div>${falta ? `<div class="dp-pil ambar">${esc([TEMA_PROV[g.tipo], falta].filter(Boolean).join(' · '))}</div>` : ''}${nota ? `<div class="dp-pil">${esc(nota)}</div>` : ''}`;
  }

  // ---------- Notas de voz ----------
  // Un solo reproductor, fuera del HTML: el hilo se vuelve a dibujar con cada mensaje nuevo y lo que suena no se corta.
  let voz = null;
  const vozUrl = new Map(), vozDur = new Map();
  async function urlVoz(bucket, ruta) {
    const g = vozUrl.get(ruta); if (g?.hasta > Date.now()) return g.url;
    const { data, error: e } = await sb.storage.from(bucket).createSignedUrl(ruta, 3600);
    if (e || !data?.signedUrl) return null;
    vozUrl.set(ruta, { url: data.signedUrl, hasta: Date.now() + 33e5 });
    return data.signedUrl;
  }
  const anotarDur = (a, ruta) => { if (a.duration > 0 && isFinite(a.duration)) { vozDur.set(ruta, a.duration); pintarVoz(); } };
  function pararVoz() {
    const v = voz; if (!v) return; voz = null;
    v.a.pause(); v.a.removeAttribute('src'); v.a.load(); pintarVoz();
  }
  async function tocarVoz(c) {
    const { voz: clave, bucket, ruta } = c.dataset;
    const falla = (v, e) => { if (voz !== v || e?.name === 'AbortError') return; pararVoz(); error('No se pudo reproducir la nota de voz' + (c.dataset.dice === undefined ? '' : '. Debajo está escrito lo que dice')); };
    if (voz?.clave === clave) { const v = voz; if (v.cargando) return; return v.a.paused ? v.a.play().catch(e => falla(v, e)) : v.a.pause(); }
    pararVoz();
    const a = new Audio(), v = voz = { a, clave, ruta, cargando: true };
    ['timeupdate', 'play', 'pause', 'seeked'].forEach(ev => a.addEventListener(ev, pintarVoz));
    a.addEventListener('playing', () => { v.cargando = false; pintarVoz(); });
    a.addEventListener('durationchange', () => anotarDur(a, ruta));
    a.addEventListener('ended', () => { a.currentTime = 0; pintarVoz(); });
    a.addEventListener('error', () => falla(v));
    pintarVoz();
    const url = await urlVoz(bucket, ruta).catch(() => null);
    if (voz !== v) return;
    if (!url) return falla(v);
    a.src = url; a.play().catch(e => falla(v, e));
  }
  function pintarVoz() {
    document.querySelectorAll('.dp-voz').forEach(c => {
      const v = voz?.clave === c.dataset.voz ? voz : null, suena = !!v && !v.a.paused, dur = vozDur.get(c.dataset.ruta) || 0, t = v?.a.currentTime || 0;
      const b = c.querySelector('button'), r = c.querySelector('input'), icono = v?.cargando ? 'fas fa-spinner fa-spin' : suena ? 'fas fa-pause' : 'fas fa-play';
      if (b.firstElementChild.className !== icono) b.firstElementChild.className = icono;
      b.setAttribute('aria-label', suena ? 'Pausar la nota de voz' : 'Escuchar la nota de voz');
      r.disabled = !v || !dur; r.value = dur ? Math.round(t / dur * 1000) : 0;
      const txt = !dur ? 'Nota de voz' : v ? `${minSeg(t)} / ${minSeg(dur)}` : minSeg(dur);
      r.setAttribute('aria-valuetext', txt); c.querySelector('span').textContent = txt;
    });
  }
  // Deja lista la dirección y la duración: así el primer toque suena al instante (el iPhone no deja esperar entre el toque y el sonido).
  function prepararVoz(box) {
    [...new Map([...box.querySelectorAll('.dp-voz')].map(c => [c.dataset.ruta, c.dataset.bucket]))].slice(-5).forEach(async ([ruta, bucket]) => {
      if (vozDur.has(ruta)) return; vozDur.set(ruta, 0);
      const url = await urlVoz(bucket, ruta).catch(() => null); if (!url) return vozDur.delete(ruta);
      const a = new Audio(); a.preload = 'metadata'; a.addEventListener('loadedmetadata', () => anotarDur(a, ruta)); a.src = url;
    });
  }
  // Los clics se escuchan en la caja del hilo: el panel de una solicitud cuelga de <body> y no pasa por `raiz`.
  function oirVoz(box) {
    if (box.dpVoz) return; box.dpVoz = true;
    box.addEventListener('click', e => { const b = e.target.closest('.dp-voz button'); if (b) tocarVoz(b.parentElement); });
    box.addEventListener('input', e => {
      const c = e.target.closest('.dp-voz'), dur = c && vozDur.get(c.dataset.ruta);
      if (dur && voz?.clave === c.dataset.voz) voz.a.currentTime = e.target.value / 1000 * dur;
    });
  }
  // Quién lleva la conversación, en la cabecera.
  const quienLleva = h => {
    const [icono, txt, color] = h.manual ? ['fa-user', h.manual.mio ? 'La llevas tú' : 'La lleva ' + (h.manual.persona || 'una persona del equipo'), 'azul']
      : h.cons.some(c => c.estado_lyra === 'escalada') ? ['fa-hand', admin ? 'Necesita a una persona' : 'La ve una persona del equipo', 'ambar'] : ['fa-robot', 'La lleva Lyra', 'morado'];
    return `<span class="dp-chip ${color}"><i class="fas ${icono}"></i>${esc(txt)}</span>`;
  };
  function pintarHilo(h) {
    const bajar = h?.bajar;
    if (!h || h === hilo) pintarHiloEn(h, document.getElementById('dp-ct'), false);
    if (h && h === hiloPanel) { h.bajar = bajar; pintarHiloEn(h, document.querySelector('#dp-velo [data-hilo-panel]'), true); }
  }
  function pintarHiloEn(h, box, enPanel) {
    if (!box) return;
    if (!h) { delete box.dataset.hilo; box.innerHTML = '<div class="dp-ct-nada"><i class="fas fa-comments"></i><p>Elige un proveedor de la lista para leer la conversación.</p></div>'; return; }
    const cab = `<button type="button" class="dp-x dp-ct-volver" data-chat-volver aria-label="Volver a la lista"><i class="fas fa-arrow-left"></i></button>${ava(h.nombre)}<div><b>${esc(h.nombre)}</b><span>${esc(contactoTxt(h))}</span>${h.listo ? quienLleva(h) : ''}</div>`;
    if (!h.listo) { delete box.dataset.hilo; box.innerHTML = `<div class="dp-ct-cab">${cab}</div><div class="dp-ct-nada"><p>${h.error ? 'No se pudo abrir la conversación. Se vuelve a intentar sola en unos segundos.' : 'Cargando conversación…'}</p></div>`; return; }
    const items = new Map(h.cons.flatMap(c => c.solicitudes.flatMap(s => s.items.map(i => [i.id, i.alojamiento]))));
    const nombre = id => items.get(id) || 'Alojamiento', vistas = new Set();
    let dia = '', antes = '';
    const cuerpo = [...h.ms.values()].sort((a, b) => Date.parse(a.creado_en) - Date.parse(b.creado_en)).map(m => {
      const d = diaDe(m.creado_en), sep = d !== dia ? `<div class="dp-dia">${esc(d)}</div>` : ''; dia = d;
      const nuevas = h.cons.filter(c => m.consulta_ids.includes(c.id) && !vistas.has(c.id)); nuevas.forEach(c => vistas.add(c.id));
      const quien = m.autor + '|' + (m.persona || ''), sigue = !sep && !nuevas.length && quien === antes; antes = quien;
      return sep + nuevas.map(c => consultaHtml(c, enPanel)).join('') + mensajeHtml(m, nombre, sigue);
    }).join('');
    const pide = admin && !h.manual ? h.cons.filter(c => c.estado_lyra === 'escalada') : [];
    // Las partes se cambian por separado: lo que se está escribiendo no se toca cuando llega un mensaje.
    if (box.dataset.hilo !== claveChat(h) || !box.querySelector('[data-ct-caja]')) {
      box.dataset.hilo = claveChat(h);
      box.innerHTML = `<div class="dp-ct-cab" data-ct-cab></div><div data-ct-aviso></div><div class="dp-ct-cuerpo" tabindex="0" aria-label="Mensajes con ${esc(h.nombre)}"></div><div class="dp-ct-pie"><div data-ct-estado></div><div data-ct-caja></div></div>`;
      oirVoz(box); pegarAbajo(box.querySelector('.dp-ct-cuerpo'));
    }
    const cu = box.querySelector('.dp-ct-cuerpo'), abajo = h.bajar || !cu.dataset.listo || cu.scrollHeight - cu.scrollTop - cu.clientHeight < 90, pos = cu.scrollTop;
    const poner = (sel, html) => { const el = box.querySelector(sel); if (el.dpHtml !== html) { el.dpHtml = html; el.innerHTML = html; return el; } };
    poner('[data-ct-cab]', cab);
    poner('[data-ct-aviso]', pide.length ? `<div class="dp-ct-aviso"><i class="fas fa-hand"></i><span><b>Necesita a una persona.</b> ${esc([...new Set(pide.map(c => c.motivo).filter(Boolean))].join(' · '))}</span></div>` : '');
    poner('.dp-ct-cuerpo', cuerpo || '<div class="dp-vacio">Sin mensajes.</div>');
    poner('[data-ct-estado]', estadoHilo(h));
    const ta = poner('[data-ct-caja]', cajaHilo(h))?.querySelector('textarea');
    if (ta) ta.value = borradores.get(claveChat(h)) || '';
    cu.dataset.listo = '1'; h.bajar = false;
    cu.scrollTop = abajo ? cu.scrollHeight : pos;
    pintarVoz(); prepararVoz(cu);
  }
  // Si se estaba leyendo lo último, sigue a la vista cuando la caja crece o se abre el teclado.
  function pegarAbajo(cu) {
    let abajo = true;
    cu.addEventListener('scroll', () => { abajo = cu.scrollHeight - cu.scrollTop - cu.clientHeight < 90; }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(() => { if (abajo) cu.scrollTop = cu.scrollHeight; }).observe(cu);
  }
  // Escribirle a mano al proveedor: solo admins y solo por WhatsApp. Al escribir, Lyra deja de contestar hasta que se le devuelva el chat.
  const cajaAbierta = h => Date.parse(h.escribe?.hasta) > Date.now();
  function estadoHilo(h) {
    const linea = (icono, txt, boton = '', clase = '') => `<div class="dp-ct-est${clase}"><i class="fas ${icono}"></i><span>${txt}</span>${boton}</div>`;
    const viva = h.cons.some(c => ['esperando', 'repreguntada'].includes(c.estado_lyra));
    if (!h.escribe) return h.manual ? linea('fa-user', 'Esta conversación la lleva una persona del equipo. Aquí se lee; no se puede escribir.')
      : linea('fa-robot', (viva ? 'Lyra contesta sola cuando el proveedor responda. ' : '') + 'Aquí se lee la conversación; no se puede escribir.');
    const soltar = h.manual ? '<button type="button" class="btn-sm" data-chat-soltar><i class="fas fa-robot"></i> Devolver a Lyra</button>' : '';
    const lleva = h.manual ? `<b>Esta conversación la ${h.manual.mio ? 'llevas tú' : 'lleva ' + esc(h.manual.persona || 'otra persona')}.</b> Lyra no contesta aquí.` : '';
    if (!cajaAbierta(h)) return linea('fa-clock', (h.escribe.hasta ? '<b>Pasaron 24 horas sin que el proveedor escriba.</b> WhatsApp no deja mandarle mensajes desde aquí hasta que vuelva a escribir.' : '<b>El proveedor todavía no ha contestado.</b> WhatsApp deja escribirle desde aquí cuando él responda.') + (lleva && '<br>' + lleva), soltar, ' cerrada');
    const abierta = h.cons.some(c => ['esperando', 'repreguntada', 'escalada', 'pausada'].includes(c.estado_lyra)) ? ' Lo que escribas también lo ve quien pidió la solicitud.' : '';
    return h.manual ? linea('fa-user', lleva + abierta, soltar) : linea('fa-robot', `Si escribes, Lyra deja de contestar hasta que le devuelvas la conversación.${abierta}`);
  }
  const cajaHilo = h => cajaAbierta(h) ? `<form class="dp-ct-caja" data-chat-f><textarea rows="1" maxlength="4000" placeholder="Escribe al proveedor…" aria-label="Mensaje para ${esc(h.nombre)}"></textarea><button type="submit" class="btn-acc"><i class="fas fa-paper-plane"></i> Enviar</button></form>` : '';
  async function enviarAlProveedor(f) {
    const h = f.closest('[data-hilo-panel]') ? hiloPanel : hilo, ta = f.querySelector('textarea'), texto = ta.value.trim(), b = f.querySelector('button'); if (!h || b.disabled) return;
    if (!texto) return ta.focus();
    const listo = ocupado(b); ta.readOnly = true;
    const r = await lyra({ modo: 'chat_escribir', destino: h.destino, texto }, true);
    listo(); ta.readOnly = false;
    if (r?.ok) {
      borradores.delete(claveChat(h)); ta.value = ''; ponerBorrador(h); h.bajar = true;
      if (r.sin_guardar) error('El mensaje salió, pero no quedó guardado en este chat. No lo repitas');
    } else error(!r ? ERRORES_LYRA.sin_confirmar : ERRORES_LYRA[r.error] || 'No se pudo enviar. Tu texto sigue aquí');
    if (hiloVivo(h)) { await traerHilo(h); if (r?.ok) ta.focus(); }
    await cargarChats(); pintarListaChats();
  }
  async function soltarChat(b) {
    const h = b.closest('[data-hilo-panel]') ? hiloPanel : hilo; if (!h) return;
    const listo = ocupado(b), { data: r, error: e } = await sb.rpc('disp_chat_soltar', { p_destino: h.destino }); listo();
    if (e || !r?.ok && r?.error !== 'no_manual') return error('No se pudo devolver la conversación. Intenta otra vez');
    const f = r.faltan || [];
    ok('Lyra vuelve a contestar en este chat' + (f.length ? `. Falta anotar la respuesta en la solicitud ${f.map(x => '#' + x).join(', ')}` : ''));
    await Promise.all([hiloVivo(h) && traerHilo(h), cargarChats()]); pintarListaChats();
  }
  async function abrirArchivo(b) {
    const w = window.open('', '_blank'), listo = ocupado(b);
    const { data, error: e } = await sb.storage.from('proveedores-archivos').createSignedUrl(b.dataset.archivo, 300);
    listo();
    if (e || !data?.signedUrl) { w?.close(); return error('No se pudo abrir el archivo'); }
    if (w) w.location = data.signedUrl; else window.location.assign(data.signedUrl);
  }
  // ---------- Formulario (nueva o editar) ----------
  // Lo mínimo es alojamiento + fechas + personas (decisión del dueño 2026-11-25). Plan y habitación salen
  // de las tarifas vigentes del producto; cliente, destino y notas quedan plegados.
  let buscarTk = 0;
  const infoProd = new Map(), fotos = new Map();
  // Complejos de Apartamentos ligados a un producto del tarifario (ej. Paikla 1030): sus unidades se
  // eligen por apartamento con foto en vez de plan/habitación cuando las tarifas no traen esas columnas.
  let APTO_CFG = null, APTO_CFG_P = null, APTO_UNIS = null, APTO_UNIS_P = null, APTO_FALLBACK = new Map();
  const aptoDatos = async () => {
    if (APTO_CFG && APTO_UNIS) return;
    APTO_CFG_P ??= sb.rpc('listar_apto_proveedores').then(({ data, error }) => { if (error) throw error; return Array.isArray(data) ? data : []; }).catch(e => { console.warn('listar_apto_proveedores', e?.message || e); APTO_CFG_P = null; return []; });
    APTO_UNIS_P ??= sb.rpc('listar_apartamentos').then(({ data, error }) => { if (error) throw error; return Array.isArray(data) ? data : []; }).catch(e => { console.warn('listar_apartamentos', e?.message || e); APTO_UNIS_P = null; return []; });
    const [cfg, unis] = await Promise.all([APTO_CFG_P, APTO_UNIS_P]);
    if (APTO_CFG && APTO_UNIS) return;
    APTO_CFG = new Map(); APTO_UNIS = new Map(); APTO_FALLBACK = new Map();
    (cfg || []).forEach(p => { if (p && p.activo !== false && p.producto_id != null) APTO_CFG.set(Number(p.producto_id), p); });
    (unis || []).forEach(u => {
      if (!u || u.activo === false) return;
      const pid = Number(u.proveedor_id);
      if (u.tipo === 'areas_comunes') { if (u.foto_principal && !APTO_FALLBACK.has(pid)) APTO_FALLBACK.set(pid, u.foto_principal); return; }
      if (!APTO_UNIS.has(pid)) APTO_UNIS.set(pid, []);
      APTO_UNIS.get(pid).push(u);
    });
    APTO_UNIS.forEach(list => list.sort((a, b) => (Number(a.orden) || 0) - (Number(b.orden) || 0) || Number(a.id) - Number(b.id)));
  };
  async function infoProductos(ids) {
    const faltan = [...new Set(ids.filter(id => id && !infoProd.has(id)))];
    if (faltan.length) {
      const hoy = hoyISO();
      const [tarRes, fichaRes, stopRes] = await Promise.all([
        sb.from('tarifas').select('producto_id,plan,habitacion,precio_desde_usd,minimo_noches,disfrute_desde,fecha_fin,ventanas,precios,venta_desde,venta_hasta,fecha_venta_fin,necesita_revision,orden_pdf,productos(tipo)').in('producto_id', faltan).eq('vigente', true).limit(2000),
        sb.from('producto_habitaciones').select('producto_id,nombre,capacidad_max').in('producto_id', faltan).limit(1000),
        sb.rpc('stop_sales_habitaciones'),
      ]);
      await aptoDatos();
      const data = tarRes?.data || [], fichas = new Map(), stopSet = new Set((stopRes?.data || []).map(x => Number(x.producto_id)));
      (fichaRes?.data || []).forEach(h => { const k = normTarTxt(h.nombre); if (k && Number(h.capacidad_max) > 0) fichas.set(`${h.producto_id}|${k}`, Number(h.capacidad_max)); });
      faltan.forEach(id => infoProd.set(id, resumirTarifas(data.filter(t => t.producto_id === id), {
        hoy, stopHab: stopSet.has(Number(id)), fichaCap: h => fichas.get(`${id}|${normTarTxt(h)}`) || 0 })));
      infoProd.forEach((x, id) => {
        x.apto = !x.planes.size && !x.habs.size && !x.habOculta ? (APTO_CFG?.get(Number(id))?.id ?? null) : null;
        x.estricto = !x.apto && (!!x.stopHab || [...x.reglas.values()].some(r => r.minPax > 1));
      });
    }
    return Object.fromEntries(ids.filter(Boolean).map(id => [id, infoProd.get(id)]));
  }
  const lugarDe = p => [...new Set([p.localidad, p.destino].filter(Boolean))].join(' · ');

  function pedirDesdeRank(r) {
    pedir({ destino: r.destino || '', items: [{ producto_id: r.producto_id || undefined, alojamiento: r.producto_nombre || r.nombre, tipo: TIPOS.includes(r.tipo) ? r.tipo : 'posada', destino: r.destino || '' }] });
  }

  function pedir({ editar, lead, cotizacion, producto, items: pre, canal: canalIn, habitaciones, check_in, check_out, cliente, destino, tipo_servicio, excursiones, fechaExcursion, reconfirmarRoques } = {}) {
    if (!puedeCrear) return error('Tu rol no pide disponibilidad');
    const s = editar || {}, hoy = hoyISO();
    let full = editar ? esFullDay(s) : tipo_servicio === 'full_day' || producto?.tipo === 'excursion';
    const inicial = full ? 'full_day' : 'hospedaje';
    const leadSel = editar ? (s.lead_id ? { id: s.lead_id } : null) : lead || null;
    const habBase = (s.habitaciones || habitaciones || [{ adultos: lead ? paxDeLead(lead.personas) : 2, ninos: [], infantes: 0 }])
      .map(h => ({ adultos: Math.max(1, +h.adultos || 1), ninos: edadesDe(h.ninos), infantes: +h.infantes || 0 }));
    const conSel = a => {
      const xs = Array.isArray(a.habitaciones_lista) ? a.habitaciones_lista.map(r => r?.hab || '') : [], mixto = new Set(xs.map(normTar)).size > 1;
      return { ...a, plan: a.plan || '', habitacion: mixto ? '' : xs[0] || a.habitacion || '', mixto, habsSel: mixto ? xs : undefined };
    };
    const alos = editar ? s.items.map(i => conSel({ id: i.id, producto_id: i.producto_id, alojamiento: i.alojamiento, tipo: i.tipo, plan: i.plan || '', habitacion: i.habitacion || '', habitaciones_lista: i.habitaciones_lista, cotizacion_item_idx: i.cotizacion_item_idx }))
      : producto ? [{ producto_id: producto.id, alojamiento: producto.nombre, tipo: full ? 'full_day' : TIPOS.includes(producto.tipo) ? producto.tipo : 'otro', lugar: lugarDe(producto), destino: producto.destino || '', plan: '', habitacion: '' }]
      : pre?.length ? pre.map(conSel) : [{}];
    const leadCi = lead?.fecha_viaje_desde >= hoy ? lead.fecha_viaje_desde : '';
    const ci = s.check_in || check_in || (full && pre?.length ? '' : leadCi), co = s.check_out || check_out || (leadCi && lead.fecha_viaje_hasta > leadCi ? lead.fecha_viaje_hasta : '');
    const alosModo = { [inicial]: alos, [full ? 'hospedaje' : 'full_day']: excursiones?.length ? excursiones.map(a => ({ ...a })) : [{}] };
    const entradaModo = { [inicial]: ci, [full ? 'hospedaje' : 'full_day']: full ? leadCi : fechaExcursion || '' };
    // Un solo grupo para toda la solicitud (2026-12-29): cada alojamiento lo reparte según sus habitaciones (repartoGrupo).
    // «A mano» (y al editar) es un reparto común, el de `habs`; `a.auto` deja a un alojamiento con el suyo propio.
    const sumar = hs => hs.reduce((a, h) => ({ adultos: a.adultos + h.adultos, ninos: [...a.ninos, ...h.ninos], infantes: a.infantes + h.infantes }), { adultos: 0, ninos: [], infantes: 0 });
    const grupos = { hospedaje: sumar(habBase), full_day: sumar(habBase) };
    let mascotas = (s.mascotas || []).map(m => ({ ...m }));
    let grupo = grupos[inicial], habs = habBase, manual = !!editar || !!habitaciones?.length, edadAbierta = '';
    let destAuto = !(s.destino || destino || lead?.destino), ultNoches = 0, salidaHotel = co > ci ? co : '';
    const modoBloqueado = !!editar || !!producto || !!pre?.length && !excursiones?.length;
    let tocado = false;
    const v = panel(editar ? `Editar solicitud #${s.id}` : 'Consultar Disponibilidad', `<form class="dp-pform" id="dp-f" novalidate>
      ${editar && s.estado === 'consultando' ? '<div class="dp-nota"><i class="fas fa-circle-info"></i> Ya se consultó al proveedor: si cambias fechas o personas, el admin recibe aviso y vuelve a consultar.</div>' : ''}
      ${leadSel ? `<div class="dp-nota"><i class="fas fa-user"></i><span>Para el lead <b>${esc(leadSel.nombre || '#' + leadSel.id)}</b></span></div>` : ''}
      <div class="dp-cols"><div class="dp-izq">
      <section class="dp-paso"><div class="dp-cabz"><h4><b>1</b> Fechas</h4>${modoBloqueado ? '' : `<div class="dp-ops dp-servicio" role="group" aria-label="Tipo de servicio"><button type="button" class="dp-op" data-servicio="hospedaje"><i class="fas fa-bed"></i> Hospedaje</button><button type="button" class="dp-op" data-servicio="full_day"><i class="fas fa-sun"></i> Full Day</button></div>`}</div>
        <div class="dp-fechas">
          <div class="dp-campo"><span data-fecha-titulo></span><input type="hidden" name="check_in" value="${ci}"><button type="button" class="dp-fecha" data-dp-fecha="check_in" aria-haspopup="dialog" aria-expanded="false" aria-controls="dp-calendario"><i class="far fa-calendar" aria-hidden="true"></i><span data-dp-fecha-txt>Elegir fecha</span></button></div>
          <div class="dp-campo" data-salida><span>Salida</span><input type="hidden" name="check_out" value="${co}"><button type="button" class="dp-fecha" data-dp-fecha="check_out" aria-haspopup="dialog" aria-expanded="false" aria-controls="dp-calendario"><i class="far fa-calendar" aria-hidden="true"></i><span data-dp-fecha-txt>Elegir fecha</span></button></div>
        </div>
        <div class="dp-ops" data-noches><span>Noches</span>${[1, 2, 3, 4, 5, 7].map(n => `<button type="button" class="dp-op" data-n="${n}" aria-label="${n} ${n === 1 ? 'noche' : 'noches'}" aria-pressed="false">${n}</button>`).join('')}</div></section>
      <section class="dp-paso" data-habs></section>
      <div class="dp-fin"><label class="dp-check"><input type="checkbox" name="urgente"${s.urgente ? ' checked' : ''}><i class="fas fa-bolt"></i> Urgente: cliente en línea</label>
      <details class="dp-mas-op"${editar && (s.notas || s.cliente_nombre) ? ' open' : ''}><summary><i class="fas fa-sliders"></i> Cliente, destino y notas</summary><div class="dp-form">
        <label class="dp-campo"><span>Cliente</span><input name="cliente" maxlength="120" value="${esc(s.cliente_nombre || cliente || leadSel?.nombre || '')}"></label>
        <label class="dp-campo"><span>Destino</span><span class="dp-busca"><input name="destino" data-dest maxlength="120" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" value="${esc(s.destino || destino || lead?.destino || producto?.destino || '')}"><span class="dp-bl" role="listbox" hidden></span></span></label>
        <label class="dp-campo ancho"><span>Notas para el admin</span><textarea name="notas" maxlength="1000" placeholder="Vista al mar, cama matrimonial, llegada tarde…">${esc(s.notas || '')}</textarea></label></div></details></div></div><div class="dp-der">
      <section class="dp-paso"><div class="dp-cabz"><h4><b>3</b> <span data-servicio-titulo></span></h4><div class="dp-acc"><button type="button" class="dp-bt" data-alo-mas><i class="fas fa-plus"></i> <span data-alo-mas-txt></span></button>${editar ? '' : '<button type="button" class="dp-bt" data-cq aria-expanded="false"><i class="fas fa-wand-magic-sparkles"></i> Cualquiera del destino</button>'}</div></div>
        ${editar ? '' : `<div class="dp-cq" data-cq-caja hidden><label class="dp-campo"><span>Destino</span><span class="dp-busca"><input data-cq-dest data-dest maxlength="120" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" placeholder="Los Roques" value="${esc(s.destino || destino || lead?.destino || producto?.destino || '')}"><span class="dp-bl" role="listbox" hidden></span></span></label>
          <div class="dp-acc"><button type="button" class="btn-acc" data-cq-n="3">Las 3 más pedidas</button><button type="button" class="dp-bt" data-cq-n="10">Todas las que haya (hasta 10)</button></div>
          <div class="dp-linea">Solo con tarifa vigente y sin stop sale en las fechas. Puedes quitar las que no quieras.</div></div>
        <div class="dp-nota" data-cq-res hidden></div>`}<div class="dp-paso" data-alos></div></section>
      <div class="dp-gal" data-gal hidden></div></div></div>
    </form>`, `<span class="dp-resumen" id="dp-res" aria-live="polite"></span><button class="btn-sec" data-cerrar>Cancelar</button><button class="btn-acc" data-enviar>${editar ? 'Guardar cambios' : 'Enviar solicitud'}</button>`, false, async () => {
      if (!tocado) return true;
      return confirmar({ titulo: '¿Cerrar sin enviar?', detalle: 'Se perderá lo escrito en la solicitud.', textoOk: 'Cerrar sin enviar', destructivo: true });
    });
    let opcionesActivas = alos;
    v.querySelector('.dp-mas-op').addEventListener('toggle', e => { if (e.target.open && e.target.contains(document.activeElement)) e.target.scrollIntoView({ block: 'nearest' }); });
    const f = v.querySelector('#dp-f'), cAlos = f.querySelector('[data-alos]'), cHabs = f.querySelector('[data-habs]'), cGal = f.querySelector('[data-gal]'), res = v.querySelector('#dp-res'), ultSug = new Map();
    const botonFecha = k => f.querySelector(`[data-dp-fecha="${k}"]`);
    // Fechas con el calendario propio del CRM, no el selector nativo de Android. Los <input type=hidden>
    // siguen siendo los que leen y escriben todo el formulario (resumir, Stop Sales, BT Travel y envío).
    function abrirCalendarioFechas(b) {
      const cal = calendario();
      if (cal.abiertoEn(b)) { cal.cerrar(true); return; }
      cal.abrir({
        boton: b, campo: b.dataset.dpFecha, unico: full,
        leer: () => ({ ida: f.check_in.value, vuelta: f.check_out.value }),
        aplicar: ({ ida, vuelta }) => {
          const ci = f.check_in, co = f.check_out;
          const cambiaCi = ci.value !== ida, cambiaCo = !full && co.value !== (vuelta || '');
          if (cambiaCi) ci.value = ida;
          if (cambiaCo) co.value = vuelta || '';
          if (cambiaCi) ci.dispatchEvent(new Event('input', { bubbles: true }));
          if (cambiaCo) co.dispatchEvent(new Event('input', { bubbles: true }));
          if (cambiaCi) ci.dispatchEvent(new Event('change', { bubbles: true }));
          if (cambiaCo) co.dispatchEvent(new Event('change', { bubbles: true }));
          pintarBotonesFecha(f);
        },
      });
    }
    const marcarTocado = () => { tocado = true; };
    f.addEventListener('input', marcarTocado);
    f.addEventListener('change', marcarTocado);
    f.addEventListener('click', e => { if (e.target.closest('button')) tocado = true; });

    // ---------- Stop Sales (2026-11-30) ----------
    // Misma regla que Cotizaciones, para todos los roles: noches en stop sale no se piden. Margarita libre según el
    // PDF de BT se pide como cualquier otra; el aviso con la fecha del PDF es solo informativo (dueño, 2026-12-30).
    // «A confirmar» sí se pide. Al editar sin tocar las fechas no se vuelve a evaluar.
    const vers = new Map(), btnEnv = v.querySelector('[data-enviar]'), etiqEnv = btnEnv.innerHTML;
    let ssTk = 0, ssActivo = false, aptoDispo = null, aptoDispoKey = '', diaStop = '';
    const pdfStop = sb.rpc('stop_sales_pdf_actual').then(({ data }) => data?.[0]?.creado_en ? new Date(data[0].creado_en).toLocaleDateString('en-CA', { timeZone: 'America/Caracas' }) : '', () => '');
    const infoDe = a => a?.producto_id ? infoProd.get(a.producto_id) : null;
    const unidadActual = () => {
      const activos = opcionesActivas.filter(a => a.alojamiento);
      if (!activos.length) return UNIDAD_HAB;
      const nombres = [];
      for (const a of activos) {
        const inf = infoDe(a);
        if (!inf?.habs?.size) return UNIDAD_HAB;
        nombres.push(...inf.habs.values());
      }
      return unidadDeHabitaciones(nombres);
    };
    const cancTar = (vals, actual) => { const k = normTar(actual); return k ? ((vals || []).find(x => normTar(x) === k) || '') : ''; };
    const uniDe = inf => inf?.habs?.size ? unidadDeHabitaciones([...inf.habs.values()]) : UNIDAD_HAB;
    const conManual = a => manual && !a?.auto;
    const repartoDe = a => {
      if (full) return [grupo];
      if (conManual(a)) return habs;
      const inf = infoDe(a);
      return repartoGrupo(grupo, { inf, plan: a?.plan, soloApto: !!inf?.apto, hab: a?.mixto ? '' : cancTar(habsDePlan(inf, a?.plan), a?.habitacion), tipos: a?.mixto ? a.habsSel : null });
    };
    const tiposDe = (a, rep = repartoDe(a)) => {
      const inf = infoDe(a), rooms = habsDePlan(inf, a.plan);
      return rep.map((_, j) => a.mixto ? a.habsSel?.[j] || '' : cancTar(rooms, a.habitacion) || (rooms.length === 1 ? rooms[0] : inf?.estricto ? '' : String(a.habitacion || '').trim()));
    };
    function normalizarAlos() {
      const gk = JSON.stringify(manual ? habs : grupo);
      opcionesActivas.forEach(a => {
        const inf = infoDe(a); if (!inf || full) return;
        if (inf.apto) {
          const cur = aptoUnisDe(inf).find(u => normTar(u.nombre) === normTar(a.habitacion));
          Object.assign(a, { plan: '', habitacion: cur ? cur.nombre : '', mixto: false, habsSel: undefined });
          return;
        }
        if (!inf.literal && a.tipo !== 'paquete') Object.assign(a, limpiarSeleccion(a));
        const planes = planesDe(inf);
        if (planes.length) a.plan = cancTar(planes, a.plan) || (planes.length === 1 ? planes[0] : inf.estricto ? '' : a.plan || '');
        const rooms = habsDePlan(inf, a.plan);
        if (a.mixto && rooms.length > 1) {
          const n = conManual(a) ? habs.length : a.gk && a.gk !== gk ? repartoGrupo(grupo, { inf, plan: a.plan }).length : Math.min(grupo.adultos, a.habsSel?.length || 1);
          a.habsSel = Array.from({ length: n }, (_, j) => cancTar(rooms, a.habsSel?.[j]));
          if (n < 2) Object.assign(a, { mixto: false, habitacion: a.habsSel[0], habsSel: undefined });
        } else { a.mixto = false; a.habsSel = undefined; }
        if (!a.mixto && inf.habs.size) a.habitacion = cancTar(rooms, a.habitacion) || (rooms.length === 1 ? rooms[0] : inf.estricto ? '' : a.habitacion || '');
        a.gk = gk;
      });
    }
    const roomsSel = a => infoDe(a)?.habs.size ? [...new Set(tiposDe(a).filter(Boolean))] : a.habitacion ? [a.habitacion] : [];
    const claveSs = a => `${a.producto_id}|${f.check_in.value}|${f.check_out.value}|${roomsSel(a).map(normTar).join('+')}`;
    const claveSsUni = (pid, hab) => `${pid}|${f.check_in.value}|${f.check_out.value}|${normTar(hab)}`;
    const verDe = a => (ssActivo && a?.producto_id && vers.get(claveSs(a))) || null;
    // Solo la solicitud puntual que abrió el cotizador reconsulta un stop sale de Los Roques.
    const reconfirmar = (a, x) => x?.roques && reconfirmarRoques
      && Number(a.producto_id) === Number(reconfirmarRoques.producto_id)
      && f.check_in.value === reconfirmarRoques.check_in && f.check_out.value === reconfirmarRoques.check_out;
    function ssHtml(a, i) {
      const x = verDe(a); if (!x) return '';
      const noche = (n, txt) => `${n === 1 ? 'la noche del' : 'las noches del'} ${txt}`;
      const [cls, ic, t, p] = x.stop ? ['rojo', 'fa-ban', x.margarita ? 'No disponible esas fechas' : 'No vender',
          `Sin cupo ${x.stopDetalle ? `(${x.stopDetalle})` : noche(x.stop, x.stopTxt)}.${reconfirmar(a, x) ? ' Puedes consultar con el proveedor si el cupo se liberó.' : `${x.libreTxt ? ` Disponible desde el ${x.libreTxt}.` : ''} Propón otras fechas u otro alojamiento.`}`]
        : x.rq ? ['ambar', 'fa-clock', 'A confirmar', `Stop Sale marca a confirmar ${x.rqDetalle ? `(${x.rqDetalle})` : noche(x.rq, x.rqTxt)}: pide la disponibilidad antes de cobrar.`]
        : x.margarita ? ['verde', 'fa-circle-check', 'Aparece disponible', `En el Stop Sale${diaStop ? ` del ${fCorta(diaStop)}` : ' de BT'} aparecía disponible en esas noches. Es solo un aviso: puedes enviar la solicitud igual.`]
        : [];
      return cls ? `<div class="dp-ss-v ${cls}" role="${x.stop ? 'alert' : 'status'}"><i class="fas ${ic}"></i><div><b>${t}</b><p>${esc(p)}</p><button type="button" class="dp-link" data-ss-ver="${i}">Ver en Stop Sale</button></div></div>` : '';
    }
    // Mínimo de noches de la tarifa (columna minimo_noches) que toca alguna noche de la estadía.
    function minInfoDe(a, ci, co) {
      const inf = infoDe(a), ms = inf?.minimos || [];
      if (full || !ci || !(co > ci) || !ms.length) return null;
      const ultima = new Date(new Date(co) - DIA).toISOString().slice(0, 10), rooms = roomsSel(a).map(normTar).filter(Boolean), plan = normTar(a.plan);
      const toca = ms.filter(m => m.desde <= ultima && m.hasta >= ci && (!plan || !m.plan || m.plan === plan));
      const fuente = rooms.length ? toca.filter(m => !m.hab || rooms.includes(m.hab)) : toca;
      if (!fuente.length) return null;
      return { min: Math.max(...fuente.map(m => m.min)), ms: fuente, rooms, plan, ci, co, ultima };
    }
    function minHtml(a) {
      const x = minInfoDe(a, f.check_in.value, f.check_out.value); if (!x) return '';
      const { min, ms, ci, co, ultima } = x, n = noches({ check_in: ci, check_out: co });
      // Ventanas contiguas con el mismo mínimo se muestran como un solo rango (Etapa 1 + Etapa 2 = 01/12 al 15/01).
      const sig = d => new Date(+new Date(d) + DIA).toISOString().slice(0, 10), tramos = [];
      ms.filter(m => m.min === min).sort((p, q) => p.desde < q.desde ? -1 : 1).forEach(m => {
        const u = tramos.at(-1); if (u && m.desde <= sig(u.hasta)) { if (m.hasta > u.hasta) u.hasta = m.hasta; } else tramos.push({ desde: m.desde, hasta: m.hasta });
      });
      const r = tramos.find(t => t.desde <= ultima && t.hasta >= ci) || ms[0];
      const txt = `Mínimo ${min} noches del ${fCorta(r.desde)} al ${fCorta(r.hasta)}.`;
      return n < min ? `<div class="dp-ss-v ambar" role="alert"><i class="fas fa-moon"></i><div><b>Estadía mínima ${min} noches</b><p>${esc(`${txt} La solicitud tiene ${plural(n, 'noche')}: ajusta las fechas.`)}</p></div></div>`
        : `<div class="dp-ss-v"><i class="fas fa-moon"></i><div><b>Estadía mínima ${min} noches</b><p>${esc(txt)}</p></div></div>`;
    }
    // Cada alojamiento tiene su propio estado: uno con problema no frena a los demás (dueño, 2026-12-29).
    function estadoDe(a) {
      if (a.fallo) return { t: 'no', msg: a.fallo, reintenta: true };
      const ci = f.check_in.value, co = f.check_out.value, inf = infoDe(a), x = verDe(a);
      if (!full && inf) {
        if (x?.stop && !reconfirmar(a, x)) return { t: 'no', msg: 'Sin cupo en esas fechas' };
        const uni = uniDe(inf), mx = inf.apto || inf.habs.size || inf.habOculta ? minInfoDe(a, ci, co) : null;
        if (inf.apto) {
          const u = aptoUniDe(a, inf);
          if (!u) return { t: 'falta', msg: 'Elige el apartamento' };
          if (aptoEstadoDe(a, u)?.bloqueada) return { t: 'no', msg: `${u.nombre} no está libre en esas fechas` };
        }
        if (mx && noches({ check_in: ci, check_out: co }) < mx.min) return { t: 'no', msg: `Pide mínimo ${mx.min} noches` };
        if (!inf.apto) {
          if (inf.estricto && planesDe(inf).length && !cancTar(planesDe(inf), a.plan)) return { t: 'falta', msg: 'Elige el plan' };
          if (inf.habs.size || inf.habOculta) {
            const rooms = habsDePlan(inf, a.plan), rep = repartoDe(a), tipos = tiposDe(a, rep), vacio = tipos.indexOf('');
            if (inf.habs.size && !rooms.length) return { t: 'no', msg: `Sin ${uni.minPlural} vigentes con ese plan` };
            if (inf.habs.size && vacio >= 0 && (inf.estricto || a.mixto && tipos.some(Boolean))) return { t: 'falta', msg: a.mixto ? `Elige el tipo de la ${uni.abbr} ${vacio + 1}` : `Elige la ${uni.min}` };
            const p = problemaReparto(rep, { inf, plan: a.plan, tipos, uni, nombre: a.alojamiento });
            if (p) return { t: 'no', msg: p, reparto: true };
          }
        }
      }
      if (!ci || (!full && !(co > ci))) return { t: 'espera', msg: full ? 'Falta la fecha' : 'Faltan las fechas' };
      return { t: 'listo', msg: a.producto_id && !inf && !full ? 'Buscando sus planes…' : 'Listo para pedir' };
    }
    const sePide = e => e.t === 'listo' || e.t === 'espera';
    const ICONO_EST = { listo: 'fa-circle-check', espera: 'fa-calendar', falta: 'fa-hand-pointer', no: 'fa-ban' };
    function pintarEstados() {
      const es = opcionesActivas.map(a => a.alojamiento ? estadoDe(a) : null), xs = es.filter(Boolean), van = opcionesActivas.filter((a, i) => es[i] && sePide(es[i]));
      cAlos.querySelectorAll('[data-est-i]').forEach(n => {
        const i = +n.dataset.estI, e = es[i], a = opcionesActivas[i]; if (!e) return;
        n.closest('.dp-ta').dataset.e = e.t;
        n.innerHTML = `<span class="dp-ta-chip"><i class="fas ${ICONO_EST[e.t]}"></i> ${esc(e.t === 'listo' && plegada(a) ? 'Listo' : e.msg)}</span>${e.reparto && manual && !editar && !a.auto ? `<button type="button" class="dp-bt" data-auto="${i}"><i class="fas fa-wand-magic-sparkles"></i> Acomodar solo este alojamiento</button>` : ''}`;
      });
      const fuera = xs.length - van.length, nSol = editar || full ? 1 : agruparEnvio(van.map(a => ({ habs: repartoDe(a) }))).length;
      btnEnv.innerHTML = !editar && van.length && fuera ? `<i class="fas fa-paper-plane"></i> Enviar ${van.length} de ${xs.length}` : nSol > 1 ? `<i class="fas fa-paper-plane"></i> Enviar ${nSol} solicitudes` : etiqEnv;
      btnEnv.classList.toggle('dp-env-bloq', !!xs.length && !van.length);
      const av = v.querySelector('[data-aviso-env]');
      if (av) {
        const linea = (ts, txt) => { const xs = opcionesActivas.filter((a, i) => es[i] && ts.includes(es[i].t)); return xs.length ?`<span class="ambar"><i class="fas fa-triangle-exclamation"></i> ${txt}: ${esc(xs.map(a => a.alojamiento).join(', '))}</span>` : ''; };
        av.innerHTML = [linea(['falta'], 'Falta elegir en'), linea(['no'],van.length && !editar ? 'Queda fuera' : 'Revisa'),
          nSol > 1 ? `<span><i class="fas fa-layer-group"></i> Se enviarán ${nSol} solicitudes: no todos reparten igual las habitaciones</span>` : ''].filter(Boolean).join('');
      }
    }
    async function veredictoDe(a, fresco) {
      const list = [...new Set(roomsSel(a))];
      const hs = list.length ? (infoDe(a)?.stopHab ? list : [list[0]]) : [''];
      const xs = await Promise.all(hs.map(h => veredictoStop({ producto_id: a.producto_id, destino: a.destino, check_in: f.check_in.value, check_out: f.check_out.value, habitacion: h || null }, fresco)));
      const val = xs.filter(Boolean); if (!val.length) return null;
      if (val.length === 1) return { ...val[0], hab: hs[0] || val[0].hab || '' };
      const pares = hs.map((h, k) => ({ h, x: xs[k] })).filter(u => u.x);
      const conStop = pares.filter(u => u.x.stop && !u.x.margarita);
      const conRq = pares.filter(u => u.x.rq && !(u.x.stop && !u.x.margarita));
      const det = arr => arr.map(u => `${u.h}: ${u.x.stopTxt || u.x.rqTxt}`).join('; ');
      const txt = (arr, k) => !arr.length ? '' : (hs.length > 1 ? arr.map(u => `${u.h}: ${u.x[k] || ''}`).join('; ') : (arr[0].x[k] || ''));
      const base = val[0];
      if (!conStop.length && !conRq.length && base.margarita) return { ...base, margarita: true, roques: val.some(x => x.roques) };
      return { ...base, margarita: val.every(x => x.margarita), roques: val.some(x => x.roques),
        noches: Math.max(...val.map(x => Number(x.noches) || 0)),
        stop: conStop.reduce((s, u) => s + (Number(u.x.stop) || 0), 0),
        rq: conRq.reduce((s, u) => s + (Number(u.x.rq) || 0), 0),
        stopTxt: txt(conStop, 'stopTxt'), rqTxt: txt(conRq, 'rqTxt'),
        stopDetalle: conStop.length ? det(conStop) : '', rqDetalle: conRq.length ? det(conRq) : '',
        habStop: conStop.map(u => u.h).filter(Boolean).join(', '), libreTxt: '' };
    }
    let aptoDispoP = null;
    const traerAptoDispo = (ci, co) => {
      const rk = ci + '|' + co; if (aptoDispoKey === rk) return aptoDispoP;
      aptoDispoKey = rk; aptoDispo = null;
      return aptoDispoP = sb.rpc('apto_disponibilidad', { p_desde: ci, p_hasta: co }).then(({ data, error }) => {
        if (error || !data?.ok || aptoDispoKey !== rk) return;
        aptoDispo = new Map((data.unidades || []).map(u => [Number(u.id), u]));
      }).catch(() => {});
    };
    async function evaluarStops(fresco) {
      if (!veredictoStop) return;
      const tk = ++ssTk, ci = f.check_in.value, co = f.check_out.value;
      const activo = !full && !!ci && co > ci && !(editar && ci === s.check_in && co === s.check_out);
      if (activo) {
        const tareas = opcionesActivas.filter(a => a.producto_id && (fresco || !vers.has(claveSs(a)))).map(async a => {
          const k = claveSs(a), x = await veredictoDe(a, fresco);
          vers.set(k, x);
        });
        const aptos = opcionesActivas.filter(a => a.alojamiento && a.producto_id && infoDe(a)?.apto);
        if (aptos.length) {
          tareas.push(traerAptoDispo(ci, co));
          aptos.forEach(a => aptoUnisDe(infoDe(a)).forEach(u => {
            const ku = claveSsUni(a.producto_id, u.nombre);
            if (fresco || !vers.has(ku)) tareas.push((async () => {
              const vv = await veredictoStop({ producto_id: a.producto_id, destino: a.destino, check_in: ci, check_out: co, habitacion: u.nombre }, fresco);
              vers.set(ku, vv);
            })());
          }));
        }
        await Promise.all(tareas);
        diaStop = await pdfStop;
      }
      if (tk !== ssTk || !v.isConnected) return;
      ssActivo = activo;
      if (opcionesActivas.some(a => a.alojamiento && infoDe(a)?.apto)) conFoco(pintarAlos);
      else cAlos.querySelectorAll('[data-ss-i]').forEach(n => { n.innerHTML = ssHtml(opcionesActivas[+n.dataset.ssI], +n.dataset.ssI) + minHtml(opcionesActivas[+n.dataset.ssI]); });
      pintarEstados();
    }
    const irStopSale = async a => {
      if (tocado && !(await confirmar({ titulo: '¿Cerrar sin enviar?', detalle: 'Se perderá lo escrito en la solicitud.', textoOk: 'Cerrar sin enviar', destructivo: true }))) return;
      const datos = { producto_id: a.producto_id, destino: a.destino, check_in: f.check_in.value, check_out: f.check_out.value };
      cerrarPanel(); abrirStopSale?.(datos);
    };

    const chipHtml = (attr, val, txt, on, motivo = '') => `<button type="button" class="dp-op" ${attr} data-v="${esc(val)}" aria-pressed="${!!on}"${motivo && !on ? ' disabled' : ''}>${on ? '<i class="fas fa-check" aria-hidden="true"></i> ' : ''}${esc(txt)}${motivo ? `<small>${esc(motivo)}</small>` : ''}</button>`;
    // Un tipo que no admite al grupo se ve, con el motivo, pero no se puede elegir.
    const motivoTipo = (a, inf, hab, rep = conManual(a) ? habs : repartoGrupo(grupo, { inf, plan: a.plan, hab })) => {
      if (!problemaReparto(rep, { inf, plan: a.plan, tipos: rep.map(() => hab) })) return '';
      const r = reglaDe(inf, a.plan, hab), pocos = rep.some(h => h.adultos + h.ninos.filter(e => e == null || e >= 5).length < (r?.minPax || 0));
      return pocos ? `mínimo ${r.minPax} personas` : `hasta ${r.cap} adultos`;
    };
    const planHtml = (a, i, inf) => {
      const planes = planesDe(inf);
      if (!planes.length) return '';
      const xs = [...(a.plan && !cancTar(planes, a.plan) ? [a.plan] : []), ...planes];
      return `<div class="dp-gru" role="group" aria-label="Plan"><span class="dp-et">Plan</span><div class="dp-ops">${!inf.estricto && planes.length > 1 ? chipHtml(`data-op="${i}:plan"`, '', 'Cualquier plan', !a.plan) : ''}${xs.map(x => chipHtml(`data-op="${i}:plan"`, x, x, normTar(a.plan) === normTar(x))).join('')}</div></div>`;
    };
    const tiposHtml = (a, i, inf) => {
      const uni = uniDe(inf), rooms = [...new Set(habsDePlan(inf, a.plan))], rep = repartoDe(a);
      if (!rooms.length) return '';
      const libre = !inf.estricto && rooms.length > 1, cual = 'La que tenga disponible';
      if (a.mixto) return `<div class="dp-gru"><span class="dp-et">Tipo de cada ${uni.min}</span>${rep.map((h, j) => `<div class="dp-gru dp-fil" role="group" aria-label="${uni.singular} ${j + 1}"><span>${uni.singular} ${j + 1} · ${esc(habOcupTxt(h))}</span><div class="dp-ops">${rooms.map(r => chipHtml(`data-habsel="${i}:${j}"`, r, r, normTar(a.habsSel?.[j]) === normTar(r))).join('')}</div></div>`).join('')}
        <button type="button" class="dp-bt" data-mixto="${i}"><i class="fas fa-equals"></i> El mismo tipo en todas</button></div>`;
      const xs = [...(!inf.estricto && a.habitacion && !cancTar(rooms, a.habitacion) ? [a.habitacion] : []), ...rooms];
      return `<div class="dp-gru" role="group" aria-label="Tipo de ${uni.min}"><span class="dp-et">${uni.singular}</span><div class="dp-ops">${libre ? chipHtml(`data-op="${i}:habitacion"`, '', cual, !a.habitacion) : ''}${xs.map(r => chipHtml(`data-op="${i}:habitacion"`, r, r, normTar(a.habitacion) === normTar(r), motivoTipo(a, inf, r))).join('')}</div>
        ${rep.length > 1 && rooms.length > 1 ? `<button type="button" class="dp-bt" data-mixto="${i}"><i class="fas fa-list-ul"></i> Elegir un tipo para cada ${uni.min}</button>` : ''}</div>`;
    };
    const repartoHtml = (a, i, inf) => {
      if (full) return '';
      const rep = repartoDe(a), uni = uniDe(inf);
      const cab = inf?.apto ? (rep.length > 1 ? `${rep.length} grupos` : 'Grupo') : plural(rep.length, uni.min, uni.minPlural);
      return `<div class="dp-rep"><i class="fas ${inf?.apto ? 'fa-users' : 'fa-bed'}"></i><span><b>${cab}</b>: ${rep.map(h => esc(habOcupTxt(h))).join(' · ')}</span>${a.auto && manual ? `<button type="button" class="dp-bt" data-auto-x="${i}">Usar el reparto a mano</button>` : ''}</div>`;
    };
    const campoHtml = (i, k, titulo, val, ayuda = 'Opcional') => `<label class="dp-campo"><span>${titulo}</span><input data-campo="${i}:${k}" maxlength="120" value="${esc(val)}" placeholder="${ayuda}"></label>`;
    const aptoUnisDe = inf => (inf?.apto && APTO_UNIS?.get(Number(inf.apto))) || [];
    const aptoUniDe = (a, inf) => { const k = normTar(a?.habitacion); return k ? (aptoUnisDe(inf).find(u => normTar(u.nombre) === k) || null) : null; };
    const aptoFotoUrl = ruta => ruta ? `https://fotos.destinoyeventoslotus360.com/_d/384/${ruta}.jpg?v=2` : '';
    const aptoEstadoDe = (a, u) => {
      const ci = f.check_in.value, co = f.check_out.value;
      if (!ci || !(co > ci) || !a?.producto_id || !u) return null;
      const vv = vers.get(claveSsUni(a.producto_id, u.nombre));
      const bloq = aptoDispo?.get(Number(u.id))?.bloqueos?.length > 0;
      if (bloq || (vv && vv.stop && !vv.margarita && !reconfirmar(a, vv))) return { t: 'Sin cupo en esas fechas', c: 'rojo', bloqueada: true };
      if (vv && vv.rq) return { t: 'A confirmar', c: 'ambar', bloqueada: false };
      if (vv && !vv.margarita) return { t: 'Libre en esas fechas', c: 'verde', bloqueada: false };
      return null;
    };
    const aptoSelectorHtml = (a, i, inf) => {
      const unis = aptoUnisDe(inf);
      if (!unis.length) return '<div class="dp-linea">No hay apartamentos cargados para este complejo.</div>';
      const sel = aptoUniDe(a, inf), ci = f.check_in.value, co = f.check_out.value, hayFechas = !!(ci && co > ci);
      const fallback = APTO_FALLBACK?.get(Number(inf.apto)) || '';
      const cards = unis.map(u => {
        const on = !!sel && Number(sel.id) === Number(u.id);
        const e = aptoEstadoDe(a, u), img = u.foto_principal || fallback;
        const meta = [u.capacidad_max ? `Hasta ${u.capacidad_max} personas` : '', u.propietario ? `Dueño: ${u.propietario}` : ''].filter(Boolean).join(' · ');
        return `<button type="button" class="dp-apto" data-apto-uni="${i}:${u.id}" aria-pressed="${on}"${e?.bloqueada && !on ? ' disabled' : ''}>
          <span class="dp-apto-foto">${img ? `<img src="${esc(aptoFotoUrl(img))}" alt="" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><i class="fas fa-house" hidden></i>` : '<i class="fas fa-house"></i>'}</span>
          ${on ? '<span class="dp-apto-check"><i class="fas fa-check" aria-hidden="true"></i></span>' : ''}
          <span class="dp-apto-nom">${esc(u.nombre)}</span>
          ${meta ? `<small class="dp-apto-meta">${esc(meta)}</small>` : ''}
          <span class="dp-apto-est" data-apto-ver="${i}:${u.id}">${e ? `<em class="dp-chip ${e.c}">${esc(e.t)}</em>` : (!hayFechas ? '<small>Elige fechas para ver cupo</small>' : '')}</span>
        </button>`;
      }).join('');
      const todasBloq = hayFechas && unis.every(u => aptoEstadoDe(a, u)?.bloqueada);
      return `<div class="dp-apto-caja"><div class="dp-linea"><b>Apartamento</b> · elige cuál quieres consultar</div><div class="dp-apto-grid">${cards}</div>${todasBloq ? '<div class="dp-linea">Ningún apartamento de este complejo está libre en esas fechas.</div>' : ''}</div>`;
    };
    const fotoHtml = (id, ic, w) => { const p = fotos.get(Number(id)); return `<span class="dp-foto" data-foto="${id || ''}"${w ? ` data-foto-w="${w}"` : ''}><i class="fas ${ic}"></i>${p ? `<img${w ? ' decoding="sync"' : ''} src="${esc(fotoUrl(p, w))}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`; };
    let abierto = null;
    const variosAlos = () => !full && opcionesActivas.length > 1, plegada = a => variosAlos() && a !== abierto;
    const resumenAlo = (a, inf) => {
      if (a.producto_id && !inf) return 'Buscando sus planes…';
      const uni = uniDe(inf), n = repartoDe(a).length, libre = inf && !inf.estricto && !inf.apto;
      const plan = a.plan || (libre && planesDe(inf).length ? 'Cualquier plan' : '');
      const hab = a.mixto ? [...new Set(a.habsSel.filter(Boolean))].join(' + ') : a.habitacion || (libre && inf.habs.size ? `Cualquier ${uni.min}` : '');
      const elegido = !a.plan && !a.mixto && !a.habitacion && plan && hab ? [`Cualquier plan y ${uni.min}`] : [plan, hab];
      return [...elegido, inf?.apto ? '' : plural(n, uni.min, uni.minPlural)].filter(Boolean).join(' · ');
    };
    function pintarAlos() {
      normalizarAlos();
      f.querySelector('[data-alo-mas]').hidden = opcionesActivas.some(a => !a.alojamiento);
      cAlos.innerHTML = opcionesActivas.map((a, i) => {
        if (!a.alojamiento) return `<div class="dp-busca"><i class="fas fa-magnifying-glass" aria-hidden="true"></i><input data-buscar="${i}" value="${esc(a.q || '')}" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="dp-bl-${i}" placeholder="${full ? 'Busca una excursión o Full Day…' : 'Escribe el hotel, posada, apartamento o paquete…'}" aria-label="${full ? 'Buscar excursión' : 'Buscar alojamiento'} en el tarifario">${opcionesActivas.length > 1 ? `<button type="button" class="dp-x" data-quitar="${i}" aria-label="Quitar este buscador">✕</button>` : ''}<div class="dp-bl" id="dp-bl-${i}" role="listbox" hidden></div></div>`;
        const inf = infoDe(a), libre = !a.producto_id, paq = a.tipo === 'paquete';
        const sub = libre ? (a.id ? '' : 'Fuera del tarifario') : [a.lugar, inf?.desde ? `desde $${Math.round(inf.desde)}` : ''].filter(Boolean).join(' · ');
        const cerrada = plegada(a), pide = cerrada && estadoDe(a).t === 'falta';
        let cuerpo = '';
        if (!full && !cerrada) {
          if (libre) cuerpo = `<div class="dp-form">${campoHtml(i, 'plan', 'Plan', a.plan)}${campoHtml(i, 'habitacion', 'Habitación', a.habitacion)}</div>`;
          else if (!inf) cuerpo = '<div class="dp-linea"><i class="fas fa-spinner fa-spin"></i> Buscando planes en el tarifario…</div>';
          else if (inf.apto) cuerpo = aptoSelectorHtml(a, i, inf);
          else {
            const hayPlan = planesDe(inf).length > 0;
            cuerpo = planHtml(a, i, inf) + tiposHtml(a, i, inf);
            const campos = (hayPlan ? '' : campoHtml(i, 'plan', 'Plan', a.plan)) + (inf.habs.size ? '' : paq ? campoHtml(i, 'habitacion', 'Categoría o variante', a.habitacion, 'Opcional: categoría del paquete') : hayPlan ? '' : campoHtml(i, 'habitacion', uniDe(inf).singular, a.habitacion));
            if (campos) cuerpo += `<div class="dp-form">${campos}</div>`;
          }
        }
        return `<article class="dp-elegido dp-ta${cerrada ? ' plegada' : ''}" data-prod="${a.producto_id || ''}" data-idx="${a.cotizacion_item_idx ?? ''}" aria-label="${esc(a.alojamiento)}"><div class="dp-elegido-cab">${fotoHtml(a.producto_id, full ? 'fa-sun' : paq ? 'fa-suitcase-rolling' : 'fa-hotel')}<div><b>${esc(a.alojamiento)}</b>${cerrada || sub ? `<small>${esc(cerrada ? resumenAlo(a, inf) : sub)}</small>` : ''}</div>
            <span class="dp-ta-est" data-est-i="${i}" role="status"></span>
            ${variosAlos() ? `<button type="button" class="dp-bt" data-abrir="${i}" aria-expanded="${!cerrada}" aria-label="${cerrada ? pide ? 'Elegir en' : 'Cambiar' : 'Plegar'} ${esc(a.alojamiento)}">${cerrada ? pide ? '<i class="fas fa-hand-pointer"></i> Elegir' : '<i class="fas fa-pen"></i> Cambiar' : '<i class="fas fa-check"></i> Listo'}</button>` : ''}
            ${opcionesActivas.length > 1 || !a.id ? `<button type="button" class="dp-x" data-quitar="${i}" aria-label="Quitar ${esc(a.alojamiento)}">✕</button>` : ''}</div>
          ${cuerpo}${cerrada ? '' : repartoHtml(a, i, inf)}
          ${libre || full || cerrada ? '' : `<div class="dp-ss" data-ss-i="${i}">${ssHtml(a, i)}${minHtml(a)}</div>`}</article>`;
      }).join('');
      pintarEstados();
      cargarFotos(opcionesActivas.map(a => a.producto_id));
      pintarGaleria();
    }
    const paso = (i, k, titulo, sub, val, mn, mx) => `<div class="dp-step"><span>${titulo}${sub ? ` <small>${sub}</small>` : ''}</span><span class="dp-step-c">
      <button type="button" data-paso="${i}:${k}:-1" aria-label="Quitar ${titulo.toLowerCase()}"${val <= mn ? ' disabled' : ''}>−</button><input type="text" inputmode="numeric" maxlength="2" autocomplete="off" data-num="${i}:${k}" data-min="${mn}" data-max="${mx}" value="${val}" aria-label="${titulo}">
      <button type="button" data-paso="${i}:${k}:1" aria-label="Agregar ${titulo.toLowerCase()}"${val >= mx ? ' disabled' : ''}>+</button></span></div>`;
    const personasEn = i => i === 'g' ? grupo : habs[+i];
    const anios = e => `${e} ${e === 1 ? 'año' : 'años'}`;
    const edadesHtml = (i, ninos) => ninos.map((e, j) => {
      const tit = `Edad del niño${ninos.length > 1 ? ' ' + (j + 1) : ''}`, abierta = e == null || e === '' || edadAbierta === `${i}:${j}`;
      return `<div class="dp-gru dp-ed" role="group" aria-label="${tit}" data-ed="${i}:${j}"${abierta ? ' data-abierta' : ''}><span>${abierta ? tit : `Niño${ninos.length > 1 ? ' ' + (j + 1) : ''}`}</span>${abierta ? `<div class="dp-ops">${Array.from({ length: 16 }, (_, k) => k + 2).map(n => `<button type="button" class="dp-op" data-edad="${i}:${j}:${n}" aria-label="${n} años" aria-pressed="${e === n}">${n}</button>`).join('')}</div>`
        : `<button type="button" class="dp-op" data-edad-abrir="${i}:${j}" aria-pressed="true" aria-label="${tit}: ${anios(e)}. Cambiar">${anios(e)} <i class="fas fa-pen"></i></button>`}</div>`;
    }).join('');
    const pasosDe = (i, h, tope) => paso(i, 'adultos', 'Adultos', '18 años o más', h.adultos, 1, tope[0]) + paso(i, 'ninos', 'Niños', '2 a 17 años', h.ninos.length, 0, tope[1]) + paso(i, 'infantes', 'Infantes', 'menores de 2', h.infantes, 0, tope[2]) + (h.ninos.length ? `<div class="dp-eds">${edadesHtml(i, h.ninos)}</div>` : '');
    const mascotasHtml = () => `<div class="dp-hab dp-masc" role="group" aria-label="Mascotas"><div class="dp-step"><span><i class="fas fa-paw" aria-hidden="true"></i> Mascotas</span><span class="dp-step-c">
      <button type="button" data-masc="-1" aria-label="Quitar mascota"${mascotas.length ? '' : ' disabled'}>−</button><output aria-live="polite">${mascotas.length}</output><button type="button" data-masc="1" aria-label="Agregar mascota"${mascotas.length >= 6 ? ' disabled' : ''}>+</button></span></div>
      <div class="dp-masc-l">${mascotas.length ? mascotas.map((m, j) => `<div class="dp-ops" role="group" aria-label="Mascota ${j + 1}">${Object.entries(MASCOTAS).map(([k, tx]) => `<button type="button" class="dp-op" data-masc-tipo="${j}:${k}" aria-pressed="${m.tipo === k}">${tx}</button>`).join('')}${m.tipo === 'otra' ? `<input type="text" maxlength="30" data-masc-cual="${j}" value="${esc(m.cual || '')}" placeholder="¿Cuál?" aria-label="Qué mascota es">` : ''}</div>`).join('') : '<span class="dp-linea">Si llevan, se le avisa al alojamiento al preguntar.</span>'}</div></div>`;
    function pintarHabs() {
      const uni = full ? UNIDAD_HAB : unidadActual(), apto = !full && opcionesActivas.some(a => a.alojamiento) && opcionesActivas.every(a => !a.alojamiento || infoDe(a)?.apto);
      const cab = b => `<div class="dp-cabz"><h4><b>2</b> Personas</h4>${b}</div>`;
      if (full || !manual) {
        cHabs.innerHTML = `${cab(full || apto ? '' : `<button type="button" class="dp-bt" data-aco="manual"><i class="fas fa-sliders"></i> Ajustar ${uni.minPlural} a mano</button>`)}<div class="dp-hab">${pasosDe('g', grupo, full ? [60, 59, 59] : [60, 30, 6 * repartoGrupo(grupo).length])}</div>${full ? '' : mascotasHtml()}
          ${full ? '' : `<div class="dp-linea"><i class="fas fa-wand-magic-sparkles"></i> ${apto ? 'Indica cuántos viajan en total.' : 'Cada alojamiento muestra su reparto.'}</div>`}`;
        return;
      }
      cHabs.innerHTML = `${cab(`<button type="button" class="dp-bt" data-aco="auto"><i class="fas fa-wand-magic-sparkles"></i> Repartir solo</button>`)}<div class="dp-linea"><b>${paxTxt([grupo])}</b> en ${plural(habs.length, uni.min, uni.minPlural)} · el mismo reparto para todos los alojamientos</div>
        ${habs.map((h, i) => `<div class="dp-hab"><div class="dp-hab-cab"><span>${apto ? `Grupo${habs.length > 1 ? ' ' + (i + 1) : ''}` : `${uni.singular} ${i + 1}`}</span>${habs.length > 1 ? `<button type="button" class="dp-bt" data-hab-x="${i}"><i class="fas fa-trash-can"></i> Quitar</button>` : ''}</div>${pasosDe(i, h, [12, 8, 6])}</div>`).join('')}${mascotasHtml()}
        <div class="dp-acc"><button type="button" class="dp-bt" data-hab-mas${habs.length >= 20 ? ' disabled' : ''}><i class="fas fa-plus"></i> Otra ${uni.min}</button></div>`;
    }
    // Repinta sin perder el foco del botón que se acaba de tocar.
    const conFoco = pinta => {
      const el = document.activeElement, clave = el && f.contains(el) ? [...el.attributes].filter(x => x.name.startsWith('data-') && x.value).map(x => `[${x.name}="${x.value.replace(/["\\]/g, '\\$&')}"]`).join('') : '';
      pinta();
      if (clave && !f.contains(document.activeElement)) f.querySelector(clave)?.focus({ preventScroll: true });
    };
    const repintar = () => conFoco(() => { normalizarAlos(); pintarHabs(); pintarAlos(); resumir(); });
    function resumir() {
      pintarBotonesFecha(f);
      const n = !full && f.check_in.value && f.check_out.value > f.check_in.value ? noches({ check_in: f.check_in.value, check_out: f.check_out.value }) : 0;
      const na = opcionesActivas.filter(a => a.alojamiento).length;
      res.innerHTML = `<b>${esc([full ? f.check_in.value && fCorta(f.check_in.value) : n && plural(n, 'noche'), paxTxt([grupo]), !full && mascotasTxt(mascotas), na && plural(na, full ? 'excursión' : 'alojamiento', full ? 'excursiones' : 'alojamientos')].filter(Boolean).join(' · '))}</b><span data-aviso-env></span>`;
      f.querySelectorAll('[data-n]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.n === n)));
      pintarEstados();
      evaluarStops();
      const fechas = f.check_in.value + '|' + f.check_out.value;
      if (fechas !== galFechas) { galFechas = fechas; pintarGaleria(); }
    }
    const asignar = (i, p) => {
      opcionesActivas[i] = { producto_id: p.id, alojamiento: p.nombre, tipo: full ? 'full_day' : TIPOS.includes(p.tipo) ? p.tipo : 'otro', lugar: lugarDe(p), destino: p.destino || '', plan: '', habitacion: '' };
      if (destAuto && p.destino) f.destino.value = p.destino;
    };
    async function elegir(i, p, mover = true) {
      const foco = document.activeElement?.dataset?.buscar;
      asignar(i, p); abierto = opcionesActivas[i]; repintar();
      if (!mover && foco != null && +foco !== i) cAlos.querySelector(`[data-buscar="${foco}"]`)?.focus();
      await infoProductos([p.id]);
      if (!v.isConnected) return;
      repintar();
      if (!mover) return;
      const k = opcionesActivas.findIndex(a => a.producto_id === p.id), tarjeta = cAlos.querySelector(`[data-est-i="${k}"]`)?.closest('.dp-ta');
      if (!tarjeta || f.contains(document.activeElement)) return;
      tarjeta.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      (tarjeta.querySelector('[data-apto-uni]:not(:disabled),.dp-op:not(:disabled)') || tarjeta.querySelector('[data-quitar]') || f.querySelector('[data-alo-mas]'))?.focus({ preventScroll: true });
    }
    // Fotos de todos a la vez; '' = no tiene. Solo existen los anchos 256, 384, 640, 1280 y 2048 (Worker de fotos).
    const fotoUrl = (p, w = 256) => `https://fotos.destinoyeventoslotus360.com/_d/${w}/${p}.jpg?v=2`;
    async function cargarFotos(ids) {
      const faltan = [...new Set(ids.filter(Boolean).map(Number))].filter(id => !fotos.has(id));
      if (faltan.length) {
        faltan.forEach(id => fotos.set(id, ''));
        const { data, error: e } = await sb.from('producto_fotos').select('producto_id,storage_path').in('producto_id', faltan).eq('activo', true).is('reemplazada_en', null).is('habitacion_id', null)
          .order('es_principal', { ascending: false }).order('orden').limit(400);
        if (e) faltan.forEach(id => fotos.delete(id));
        (data || []).forEach(x => { if (!fotos.get(Number(x.producto_id))) fotos.set(Number(x.producto_id), x.storage_path); });
      }
      if (!v.isConnected) return;
      f.querySelectorAll('[data-foto]').forEach(n => {
        const p = fotos.get(Number(n.dataset.foto)); if (!p || n.querySelector('img')) return;
        const im = new Image(); im.alt = ''; im.loading = 'lazy'; if (n.dataset.fotoW) im.decoding = 'sync'; im.onerror = () => im.remove(); im.src = fotoUrl(p, n.dataset.fotoW); n.append(im);
      });
    }
    const abrirLista = (inp, html) => { const l = inp.parentElement.querySelector('.dp-bl'); l.innerHTML = html; l.hidden = !html; inp.setAttribute('aria-expanded', String(!!html)); inp.removeAttribute('aria-activedescendant'); };
    const cerrarLista = inp => abrirLista(inp, '');
    const pintarSug = (inp, i, q, xs, info) => abrirLista(inp, `${q ? '' : `<span class="dp-et">${full ? 'Pedidas hace poco' : 'Los que más se piden'}</span>`}${xs.map((p, k) => `<button type="button" role="option" id="dp-o-${i}-${k}" tabindex="-1" data-sug="${i}:${k}">${fotoHtml(p.id, full ? 'fa-sun' : 'fa-hotel')}<span>${esc(p.nombre)}${lugarDe(p) ? `<small>${esc(lugarDe(p))}</small>` : ''}</span>${info?.[p.id]?.desde ? `<em>desde $${Math.round(info[p.id].desde)}</em>` : ''}</button>`).join('')}${
      q ? `<button type="button" role="option" id="dp-o-${i}-x" tabindex="-1" data-libre="${i}"><span class="dp-foto"><i class="fas fa-pen"></i></span><span>Usar «${esc(q)}»<small>No está en el tarifario: el admin lo busca igual</small></span></button>` : ''}`);
    // El catálogo (≈200 alojamientos) se trae una vez y se filtra aquí: sin espera entre teclas y con errores de tipeo.
    const catalogos = {};
    const catalogo = () => {
      const k = full ? 'full_day' : 'hospedaje';
      return catalogos[k] ??= sb.from('productos').select('id,nombre,destino,localidad,tipo').in('tipo', full ? ['excursion'] : TIPOS).eq('activo', true).order('nombre').limit(2000)
        .then(({ data, error: e }) => { if (e) { delete catalogos[k]; return []; } return data || []; });
    };
    const cercaDe = p => !!f.destino.value.trim() && normAloj(p.destino) === normAloj(f.destino.value);
    async function sugerir(q) {
      return rankAloj(await catalogo(), q).sort((a, b) => b.s - a.s || cercaDe(b.p) - cercaDe(a.p) || (velProd(a.p) - velProd(b.p)) || a.k - b.k).slice(0, 8);
    }
    // Campo vacío: primero los del destino del cliente y, dentro de ellos, los que más aparecen en las solicitudes cargadas.
    const vecesPedido = () => {
      const m = new Map();
      lista.forEach(x => (x.items || []).forEach(it => { if (it.producto_id) m.set(Number(it.producto_id), (m.get(Number(it.producto_id)) || 0) + 1); }));
      return m;
    };
    // Con fechas puestas no se sugiere lo que ya se sabe sin cupo: cierre del alojamiento, de todas sus habitaciones o de
    // todos sus apartamentos. Si el dato no carga, se sugiere igual. Buscarlo por su nombre siempre lo muestra.
    let stopsLeidos = false;
    async function conCupo(xs, n) {
      const ci = f.check_in.value, co = f.check_out.value;
      if (full || !veredictoStop || !ci || !(co > ci) || !xs.length) return { xs: xs.slice(0, n), fuera: 0 };
      const cerrado = async (p, habitacion = null, fresco = false) => !!(await veredictoStop({ producto_id: p.id, destino: p.destino, check_in: ci, check_out: co, habitacion }, fresco).catch(() => null))?.stop;
      const todas = async (p, nombres) => nombres.length > 0 && (await Promise.all(nombres.map(h => cerrado(p, h)))).every(Boolean);
      const sinCupo = async (p, inf) => {
        if (!inf) return false;
        if (!inf.apto) return !!inf.stopHab && todas(p, [...inf.habs.values()]);
        await traerAptoDispo(ci, co);
        const unis = aptoUnisDe(inf), abiertas = unis.filter(u => !aptoDispo?.get(Number(u.id))?.bloqueos?.length);
        return unis.length > 0 && (!abiertas.length || todas(p, abiertas.map(u => u.nombre)));
      };
      if (!stopsLeidos) { stopsLeidos = true; await cerrado(xs[0], null, true); }
      const ok = []; let fuera = 0;
      for (let i = 0; i < xs.length && ok.length < n; i += 12) {
        const tanda = xs.slice(i, i + 12), hotel = await Promise.all(tanda.map(p => cerrado(p))), info = await infoProductos(tanda.filter((_, k) => !hotel[k]).map(p => p.id));
        const no = await Promise.all(tanda.map((p, k) => hotel[k] || sinCupo(p, info[p.id])));
        for (let k = 0; k < tanda.length && ok.length < n; k++) if (no[k]) fuera++; else ok.push(tanda[k]);
      }
      return { xs: ok, fuera };
    }
    let galDest = null, galTk = 0, galXs = [], galFechas = '';
    async function pintarGaleria() {
      const hay = opcionesActivas.filter(a => a.alojamiento), corta = hay.length > 0, tk = ++galTk;
      if (corta && (editar || cotizacion || hay.length > 3)) { cGal.hidden = true; return; }
      if (cGal.dpHtml && cGal.classList.contains('corta') !== corta) cGal.hidden = true;
      if (!corta && !cGal.dpHtml) cGal.hidden = !poner(cGal, `<div class="dp-gal-g">${'<span class="dp-gc vacia"></span>'.repeat(6)}</div>`);
      const todos = await catalogo();
      if (tk !== galTk || !v.isConnected) return;
      const veces = vecesPedido(), g = sugeridos(todos, { veces, ya: new Set(opcionesActivas.map(a => Number(a.producto_id))), dest: corta ? hay.at(-1).destino || f.destino.value : galDest ?? f.destino.value, vel: velProd, n: Infinity });
      const c = await conCupo(g.xs, corta ? 4 : 6);
      if (tk !== galTk || !v.isConnected) return;
      galXs = c.xs; cGal.classList.toggle('corta', corta); cGal.hidden = !c.xs.length && (corta || !g.destinos.length);
      const en = `${g.dest ? ` en ${esc(g.dest)}` : ''}${c.xs.length && c.fuera ? ` · ${plural(c.fuera, 'oculto', 'ocultos')} sin cupo en esas fechas` : ''}`;
      const cab = corta ? `<span class="dp-et">Agrega ${full ? 'otra' : 'otro'}${en}</span>`
        : `<div class="dp-ops" role="group" aria-label="Ver por destino">${['', ...g.destinos].map(x => `<button type="button" class="dp-op" data-gal-dest="${esc(x)}" aria-pressed="${x === g.dest}">${x ? esc(x) : 'Todos'}</button>`).join('')}</div><span class="dp-et">${!c.xs.length ? `Ninguno${g.dest ? ` de ${esc(g.dest)}` : ''} tiene cupo en esas fechas, según lo que ya se sabe. Si quieres preguntar igual, escribe el nombre arriba.` : `${veces.get(Number(c.xs[0].id)) ? `${full ? 'Las' : 'Los'} que más se piden` : 'Del tarifario'}${en}`}</span>`;
      poner(cGal, `${cab}<div class="dp-gal-g">${c.xs.map((p, k) => `<button type="button" class="dp-gc" data-gal-k="${k}">${fotoHtml(p.id, full ? 'fa-sun' : 'fa-hotel', corta ? 256 : 384)}<span class="dp-gc-t"><b>${esc(p.nombre)}</b>${lugarDe(p) ? `<small>${esc(lugarDe(p))}</small>` : ''}<em data-desde="${p.id}"></em></span>${corta ? '<i class="fas fa-plus" aria-hidden="true"></i>' : ''}</button>`).join('')}</div>`);
      const ids = c.xs.map(p => p.id);
      cargarFotos(ids);
      const info = await infoProductos(ids);
      if (tk === galTk && v.isConnected) cGal.querySelectorAll('[data-desde]').forEach(n => { const x = info?.[n.dataset.desde]?.desde; if (x) n.textContent = `desde $${Math.round(x)}`; });
    }
    async function frecuentes() {
      const veces = vecesPedido(), ya = new Set(opcionesActivas.map(a => Number(a.producto_id)));
      return (await conCupo((await catalogo()).filter(p => !ya.has(Number(p.id)) && (veces.has(Number(p.id)) || cercaDe(p)))
        .sort((a, b) => cercaDe(b) - cercaDe(a) || (veces.get(Number(b.id)) || 0) - (veces.get(Number(a.id)) || 0)), 6)).xs;
    }
    async function buscarEn(t) {
      const i = +t.dataset.buscar, q = t.value.trim(), tk = ++buscarTk;
      const xs = q.length < 2 ? (q || !cGal.hidden ? [] : await frecuentes()) : (await sugerir(q)).map(x => x.p);
      if (tk !== buscarTk || !t.isConnected || document.activeElement !== t) return;
      ultSug.set(i, xs);
      if (!xs.length && q.length < 2) return cerrarLista(t);
      pintarSug(t, i, q, xs); cargarFotos(xs.map(p => p.id));
      if (xs.length) setTimeout(() => { if (tk === buscarTk) infoProductos(xs.map(p => p.id)).then(info => {
        if (tk !== buscarTk || t.getAttribute('aria-expanded') !== 'true' || t.getAttribute('aria-activedescendant')) return;
        pintarSug(t, i, q, xs, info);
      }); }, 250);
    }
    async function buscarDestino(t) {
      const q = normAloj(t.value), n = new Map(), tk = ++buscarTk;
      (await catalogo()).forEach(p => { if (p.destino) n.set(p.destino, (n.get(p.destino) || 0) + 1); });
      if (tk !== buscarTk || !t.isConnected || document.activeElement !== t) return;
      const xs = [...n].filter(([d]) => !q || normAloj(d).split(' ').some(w => w.startsWith(q)) || normAloj(d).includes(q)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 7);
      if (xs.length === 1 && normAloj(xs[0][0]) === q) return cerrarLista(t);
      abrirLista(t, xs.map(([d, c], k) => `<button type="button" role="option" id="dp-d-${t.name || 'cq'}-${k}" tabindex="-1" data-dest-op="${esc(d)}"><i class="fas fa-location-dot"></i><span>${esc(d)}</span><small>${plural(c, full ? 'excursión' : 'alojamiento', full ? 'excursiones' : 'alojamientos')}</small></button>`).join(''));
    }
    // Al salir del campo (o enviar) con texto escrito y sin elegir: se toma el alojamiento si el match es claro.
    async function autoElegir(inp) {
      const q = inp?.value.trim() || '', i = +inp?.dataset.buscar;
      if (q.length < 3 || opcionesActivas[i]?.alojamiento) return;
      const p = alojClaro(await sugerir(q), q);
      if (p && inp.isConnected && inp.value.trim() === q && !opcionesActivas[i]?.alojamiento) await elegir(i, p, false);
    }

    let auto = null;
    async function cualquiera(cant, b) {
      const inp = f.querySelector('[data-cq-dest]'), dest = inp.value.trim();
      if (dest.length < 2) { inp.focus(); return error(ERRORES.destino_vacio); }
      const listo = ocupado(b);
      const antes = opcionesActivas;
      const r = await rpc('disp_populares', { p_destino: dest, p_cantidad: cant, p_check_in: f.check_in.value || null, p_check_out: f.check_out.value > f.check_in.value ? f.check_out.value : null });
      listo(); if (!r || full || antes !== opcionesActivas || !v.isConnected) return;
      const nuevos = r.items.filter(x => !opcionesActivas.some(a => a.producto_id === x.producto_id));
      const lista = [...opcionesActivas.filter(a => a.alojamiento), ...nuevos.map(x => ({ producto_id: x.producto_id, alojamiento: x.nombre, tipo: TIPOS.includes(x.tipo) ? x.tipo : 'otro', destino: x.destino || r.destino || '', plan: '', habitacion: '' }))].slice(0, 10);
      opcionesActivas.splice(0, opcionesActivas.length, ...lista);
      auto = { destino: r.destino, ids: new Set(r.items.map(x => x.producto_id)) };
      if (!f.destino.value.trim()) { f.destino.value = r.destino; destAuto = false; }
      const rs = f.querySelector('[data-cq-res]');
      rs.innerHTML = `<i class="fas fa-wand-magic-sparkles"></i><span>${r.items.length === 1 ? 'Elegí el más pedido' : `Elegí los ${r.items.length} más pedidos`} de <b>${esc(r.destino)}</b>${r.candidatos > r.items.length ? ` (hay ${r.candidatos} con tarifa vigente)` : ''}. Quita con ✕ los que no quieras.${r.con_stop_sale?.length ? ` Con stop sale en esas fechas, omitidos: ${esc(r.con_stop_sale.join(', '))}.` : ''}</span>`;
      rs.hidden = false; f.querySelector('[data-cq-caja]').hidden = true;
      repintar();
      infoProductos(r.items.map(x => x.producto_id)).then(() => { if (v.isConnected) repintar(); });
    }
    f.addEventListener('submit', e => e.preventDefault());
    // El número se aplica mientras se escribe. Vacío o por debajo del mínimo no cambia nada; al salir vuelve a verse el vigente.
    const cuantos = clave => { const [i, k] = clave.split(':'), h = personasEn(i); return h && (k === 'ninos' ? h.ninos.length : h[k]); };
    function escribirNumero(t) {
      const clave = t.dataset.num, [i, k] = clave.split(':'), h = personasEn(i), txt = t.value.replace(/\D/g, ''), n = Math.min(+t.dataset.max, +txt);
      if (t.value !== txt) t.value = txt;
      if (!h || !txt || n < +t.dataset.min) return;
      if (n === cuantos(clave)) { if (+txt !== n) t.value = n; return; }
      if (k === 'ninos') h.ninos = Array.from({ length: n }, (_, j) => h.ninos[j] ?? null); else h[k] = n;
      edadAbierta = ''; sincronizar(); repintar();
      const nuevo = cHabs.querySelector(`[data-num="${clave}"]`);
      if (nuevo) { nuevo.focus({ preventScroll: true }); nuevo.setSelectionRange(nuevo.value.length, nuevo.value.length); }
    }
    f.addEventListener('click', e => { if (e.target.dataset?.num) e.target.select(); });
    f.addEventListener('focusout', e => { const t = e.target; if (t.dataset?.num && t.isConnected) t.value = cuantos(t.dataset.num) ?? t.value; });
    f.addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.num) return escribirNumero(t);
      if (t.dataset.mascCual) { mascotas[+t.dataset.mascCual].cual = t.value; return; }
      if (t.name === 'destino') destAuto = false;
      if (t.dataset.dest !== undefined) { buscarDestino(t); return; }
      if (t.dataset.campo) { const [i, k] = t.dataset.campo.split(':'); opcionesActivas[+i][k] = t.value; return; }
      if (t.dataset.buscar !== undefined) { opcionesActivas[+t.dataset.buscar].q = t.value; buscarEn(t); }
    });
    f.addEventListener('focusin', e => {
      const t = e.target;
      if (t.dataset?.buscar !== undefined) buscarEn(t); else if (t.dataset?.dest !== undefined) buscarDestino(t);
    });
    f.addEventListener('change', e => {
      if (!full && e.target.name === 'check_in' && f.check_in.value) {
        f.check_out.min = sumarDias(f.check_in.value, 1);
        if (!f.check_out.value || f.check_out.value <= f.check_in.value) f.check_out.value = sumarDias(f.check_in.value, ultNoches || 2);
      }
      resumir();
    });
    f.addEventListener('keydown', e => {
      const t = e.target; if (t.dataset?.num && e.key === 'Enter') { e.preventDefault(); return t.blur(); }
      if (t.dataset?.buscar === undefined && t.dataset?.dest === undefined) return;
      const l = t.parentElement.querySelector('.dp-bl'), ops = l.hidden ? [] : [...l.querySelectorAll('[role=option]')], act = ops.findIndex(o => o.id === t.getAttribute('aria-activedescendant'));
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && ops.length) {
        e.preventDefault();
        const o = ops[(act + (e.key === 'ArrowDown' ? 1 : act < 0 ? 0 : -1) + ops.length) % ops.length];
        ops.forEach(x => x.setAttribute('aria-selected', String(x === o))); t.setAttribute('aria-activedescendant', o.id); o.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Escape' && ops.length) { e.stopPropagation(); buscarTk++; cerrarLista(t); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (act >= 0) return ops[act].click();
        if (t.dataset.dest !== undefined) return cerrarLista(t);
        const q = t.value.trim(), i = +t.dataset.buscar;
        if (q.length >= 2) sugerir(q).then(r => { if (t.isConnected && t.value.trim() === q && !opcionesActivas[i]?.alojamiento) { if (r.length) elegir(i, r[0].p); else usarLibre(i, q); } });
      }
    });
    f.addEventListener('focusout', e => {
      const caja = e.target.closest?.('.dp-busca'); if (!caja || caja.contains(e.relatedTarget)) return;
      setTimeout(() => { if (caja.contains(document.activeElement)) return; const inp = caja.querySelector('input'); if (!inp) return; cerrarLista(inp); if (inp.dataset.buscar !== undefined) autoElegir(inp); }, 180);
    });
    // En móvil tocar una opción quita el foco del campo antes del clic: sin esto la lista se cierra sola.
    f.addEventListener('pointerdown', e => { if (e.target.closest?.('[role=option]')) e.preventDefault(); });
    const usarLibre = (i, q) => { if (q) { opcionesActivas[i] = { alojamiento: q.slice(0, 160), tipo: full ? 'full_day' : 'hotel', plan: '', habitacion: '' }; abierto = opcionesActivas[i]; repintar(); } };
    const alCambiar = a => { if (a) a.fallo = ''; };
    const sincronizar = () => { if (manual && !full) Object.assign(grupo, sumar(habs)); opcionesActivas.forEach(alCambiar); };
    f.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset;
      if (d.dpFecha) { abrirCalendarioFechas(b); return; }
      if (d.servicio) {
        const siguiente = d.servicio === 'full_day';
        if (siguiente === full) return;
        if (!full) salidaHotel = f.check_out.value;
        entradaModo[full ? 'full_day' : 'hospedaje'] = f.check_in.value;
        full = siguiente;
        const tipo = full ? 'full_day' : 'hospedaje';
        opcionesActivas = alosModo[tipo]; grupo = grupos[tipo]; edadAbierta = '';
        f.check_in.value = entradaModo[tipo];
        buscarTk++; ultSug.clear(); ssActivo = false;
        if (!full) {
          f.check_out.min = sumarDias(f.check_in.value || hoy, 1);
          f.check_out.value = salidaHotel >= f.check_out.min ? salidaHotel : '';
        }
        pintarTipo(); repintar();
        const ids = opcionesActivas.map(a => a.producto_id).filter(Boolean);
        if (ids.length) infoProductos(ids).then(() => { if (v.isConnected) repintar(); });
        return;
      }
      if (d.ssVer) { const a = opcionesActivas[+d.ssVer]; if (a?.producto_id) irStopSale(a); return; }
      if (d.cq !== undefined) { const c = f.querySelector('[data-cq-caja]'); c.hidden = !c.hidden; b.setAttribute('aria-expanded', String(!c.hidden)); if (!c.hidden) c.querySelector('input').focus(); return; }
      if (d.cqN) { cualquiera(+d.cqN, b); return; }
      if (d.destOp) { const inp = b.closest('.dp-busca').querySelector('input'); inp.value = d.destOp; if (inp.name === 'destino') destAuto = false; buscarTk++; cerrarLista(inp); return; }
      if (d.galDest !== undefined) { galDest = d.galDest; pintarGaleria(); return; }
      if (d.galK) {
        const p = galXs[+d.galK]; if (!p) return;
        let i = opcionesActivas.findIndex(a => !a.alojamiento); if (i < 0) i = opcionesActivas.push({}) - 1;
        b.blur(); buscarTk++; marcarTocado(); elegir(i, p); return;
      }
      if (d.sug) { const [i, k] = d.sug.split(':').map(Number), p = ultSug.get(i)?.[k]; buscarTk++; if (p) elegir(i, p); return; }
      if (d.libre) { buscarTk++; usarLibre(+d.libre, cAlos.querySelector(`[data-buscar="${d.libre}"]`)?.value.trim()); return; }
      if (d.aptoUni) {
        const [i, uid] = d.aptoUni.split(':'), a = opcionesActivas[+i], u = aptoUnisDe(infoDe(a)).find(x => Number(x.id) === Number(uid));
        if (!a || !u) return;
        a.habitacion = u.nombre; a.plan = ''; alCambiar(a); repintar(); return;
      }
      if (d.abrir) {
        const a = opcionesActivas[+d.abrir]; abierto = abierto === a ? null : a; conFoco(pintarAlos);
        cAlos.querySelector(`[data-abrir="${d.abrir}"]`)?.closest('.dp-ta').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return;
      }
      if (d.quitar) { const i = +d.quitar; if (opcionesActivas.length > 1) opcionesActivas.splice(i, 1); else opcionesActivas[0] = {}; repintar(); (cAlos.querySelector('[data-buscar]') || f.querySelector('[data-alo-mas]'))?.focus(); return; }
      if (d.habsel) { const [i, j] = d.habsel.split(':').map(Number), a = opcionesActivas[i]; if (!a) return; a.habsSel[j] = d.v; alCambiar(a); repintar(); return; }
      if (d.mixto) {
        const a = opcionesActivas[+d.mixto]; if (!a) return;
        if (a.mixto) Object.assign(a, { mixto: false, habitacion: a.habsSel?.find(Boolean) || '', habsSel: undefined });
        else { const t = tiposDe(a); Object.assign(a, { habsSel: t, mixto: true, gk: '' }); }
        alCambiar(a); repintar(); return;
      }
      if (d.op) { const [i, k] = d.op.split(':'), a = opcionesActivas[+i]; if (!a) return; a[k] = d.v; alCambiar(a); repintar(); return; }
      if (d.auto || d.autoX) { const a = opcionesActivas[+(d.auto || d.autoX)]; if (a) { a.auto = !!d.auto; alCambiar(a); repintar(); } return; }
      if (d.aloMas !== undefined) {
        const libre = cAlos.querySelector('[data-buscar]'); if (libre) return libre.focus();
        if (opcionesActivas.length >= 10) return error(ERRORES.demasiados_alojamientos);
        opcionesActivas.push({}); abierto = null; repintar(); cAlos.querySelector(`[data-buscar="${opcionesActivas.length - 1}"]`)?.focus(); return;
      }
      if (d.n) { if (!f.check_in.value) { botonFecha('check_in')?.focus(); return error('Elige primero la fecha de entrada'); } ultNoches = +d.n; f.check_out.value = sumarDias(f.check_in.value, ultNoches); resumir(); return; }
      if (d.aco) {
        const a = opcionesActivas.find(x => x.alojamiento && infoDe(x)), inf = infoDe(a);
        // Al editar la solicitud ya tiene un solo reparto: «Repartir solo» lo recalcula y sigue siendo común.
        if (d.aco === 'manual') { habs = structuredClone(a ? repartoDe(a) : repartoGrupo(grupo)); manual = true; }
        else if (editar) habs = repartoGrupo(grupo, { inf, plan: a?.plan, soloApto: !!inf?.apto });
        else manual = false;
        opcionesActivas.forEach(x => { x.auto = false; }); edadAbierta = '';
        sincronizar(); repintar(); return;
      }
      if (d.edadAbrir) { edadAbierta = d.edadAbrir; pintarHabs(); cHabs.querySelector(`[data-ed="${d.edadAbrir}"] [aria-pressed="true"],[data-ed="${d.edadAbrir}"] button`)?.focus(); return; }
      if (d.edad) {
        const [i, j, n] = d.edad.split(':'); personasEn(i).ninos[+j] = +n; edadAbierta = '';
        sincronizar(); repintar();
        (cHabs.querySelector('[data-edad]') || cHabs.querySelector(`[data-edad-abrir="${i}:${j}"]`))?.focus({ preventScroll: true }); return;
      }
      if (d.paso) {
        const [i, k, x] = d.paso.split(':'), h = personasEn(i), dd = +x;
        if (k === 'ninos') { if (dd > 0) h.ninos.push(null); else h.ninos.pop(); }
        else h[k] = Math.max(k === 'adultos' ? 1 : 0, h[k] + dd);
        edadAbierta = ''; sincronizar(); repintar();
        if (!cHabs.contains(document.activeElement)) cHabs.querySelector(`[data-paso^="${i}:${k}:"]:not(:disabled)`)?.focus();
        return;
      }
      if (d.masc) {
        if (+d.masc > 0) mascotas.push({ tipo: 'perro' }); else mascotas.pop();
        tocado = true; repintar(); if (!cHabs.contains(document.activeElement)) cHabs.querySelector('[data-masc]:not(:disabled)')?.focus(); return;
      }
      if (d.mascTipo) {
        const [j, k] = d.mascTipo.split(':'); mascotas[+j] = { tipo: k }; tocado = true; repintar();
        if (k === 'otra') cHabs.querySelector(`[data-masc-cual="${j}"]`)?.focus(); return;
      }
      if (d.habMas !== undefined) { habs.push({ adultos: 2, ninos: [], infantes: 0 }); sincronizar(); repintar(); return; }
      if (d.habX) {
        const [x] = habs.splice(+d.habX, 1);
        habs[0].ninos.push(...x.ninos); habs[0].infantes += x.infantes; edadAbierta = '';
        sincronizar(); repintar();
      }
    });
    const distribucionDe = (a, rep) => {
      const inf = infoDe(a); if (!inf?.habs.size || full) return null;
      const tipos = tiposDe(a, rep);
      return tipos.every(Boolean) ? rep.map((h, j) => ({ hab: tipos[j], adultos: h.adultos, ninos: h.ninos.map(Number), infantes: h.infantes })) : null;
    };
    const itemDe = (a, rep) => {
      const dist = distribucionDe(a, rep);
      return { id: a.id, producto_id: a.producto_id || undefined, alojamiento: a.alojamiento, tipo: a.tipo || 'hotel', plan: (a.plan || '').trim(),
        habitacion: dist ? [...new Set(dist.map(r => r.hab))].join(' + ') : a.mixto ? '' : (a.habitacion || '').trim(), habitaciones_lista: dist, cotizacion_item_idx: a.cotizacion_item_idx ?? undefined };
    };
    const irA = a => { if (plegada(a)) { abierto = a; pintarAlos(); } const n = cAlos.querySelector(`[data-est-i="${opcionesActivas.indexOf(a)}"]`)?.closest('.dp-ta'); n?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); n?.querySelector('.dp-op:not(:disabled),[data-apto-uni]:not(:disabled),[data-auto],[data-quitar]')?.focus({ preventScroll: true }); };
    btnEnv.addEventListener('click', async () => {
      const pend = [...cAlos.querySelectorAll('[data-buscar]')].map(x => [+x.dataset.buscar, x.value.trim()]).filter(([i, q]) => q.length >= 3 && !opcionesActivas[i]?.alojamiento);
      for (const [i, q] of pend) { const p = alojClaro(await sugerir(q), q); if (p && !opcionesActivas[i]?.alojamiento) asignar(i, p); }
      if (!opcionesActivas.some(a => a.alojamiento)) { cAlos.querySelector('[data-buscar]')?.focus(); return error(full ? 'Elige la excursión' : 'Elige el alojamiento'); }
      if (!f.check_in.value || (!full && !f.check_out.value)) { (f.check_in.value ? botonFecha('check_out') : botonFecha('check_in'))?.focus(); return error(ERRORES.faltan_fechas); }
      if (!full && f.check_out.value <= f.check_in.value) return error(ERRORES.salida_antes_de_entrada);
      if (grupo.adultos + grupo.ninos.length + grupo.infantes > 60) return error(ERRORES.personas_invalidas);
      if (grupo.ninos.some(e => e == null)) { const x = cHabs.querySelector('[data-edad]'); x?.closest('.dp-ed').classList.add('falta'); x?.focus(); return error('Toca la edad de cada niño'); }
      const sinCual = full ? -1 : mascotas.findIndex(m => m.tipo === 'otra' && !String(m.cual || '').trim());
      if (sinCual >= 0) { cHabs.querySelector(`[data-masc-cual="${sinCual}"]`)?.focus(); return error(ERRORES.mascotas_invalidas); }
      opcionesActivas.forEach(alCambiar);
      const listo = ocupado(btnEnv);
      try {
        await infoProductos(opcionesActivas.map(a => a.producto_id).filter(Boolean));
        await evaluarStops(true); // lista fresca al enviar, como cotizaciones al generar
        repintar();
        const elegidos = opcionesActivas.filter(a => a.alojamiento), van = elegidos.filter(a => sePide(estadoDe(a))), fuera = elegidos.filter(a => !van.includes(a));
        if (!van.length || (editar && fuera.length)) { irA(fuera[0]); return void error(`${fuera[0].alojamiento}: ${estadoDe(fuera[0]).msg}`); }
        if (fuera.length && !(await confirmar({ titulo: `¿Enviar ${van.length} de ${elegidos.length}?`, detalle: `Quedan fuera: ${fuera.map(a => `${a.alojamiento} (${estadoDe(a).msg})`).join('; ')}.`, textoOk: `Enviar ${van.length}` }))) { irA(fuera[0]); return; }
        const nAuto = auto ? van.filter(a => auto.ids.has(a.producto_id)).length : 0;
        const notaAuto = nAuto ? `Sin alojamiento específico: se consultaron ${nAuto === 1 ? 'el más pedido' : `los ${nAuto} más pedidos`} de ${auto.destino}. El cliente acepta cualquiera con cupo.` : '';
        const base = { cliente_nombre: f.cliente.value.trim(), destino: f.destino.value.trim(), tipo_servicio: full ? 'full_day' : 'hospedaje', check_in: f.check_in.value, check_out: full ? f.check_in.value : f.check_out.value,
          mascotas: full ? [] : mascotas, urgente: f.urgente.checked, notas: [notaAuto, f.notas.value.trim()].filter(Boolean).join(' ').slice(0, 1000) };
        const paquetes = agruparEnvio(van.map(a => ({ a, habs: editar && !full ? habs : repartoDe(a) }))).map(g => ({ alos: g.entradas.map(x => x.a),
          p: { ...base, habitaciones: g.habitaciones.map(h => ({ adultos: h.adultos, ninos: h.ninos.map(Number), infantes: h.infantes })), items: g.entradas.map(x => itemDe(x.a, x.habs)) } }));
        if (editar) {
          const r = await rpc('disp_editar', { p_id: s.id, p: paquetes[0].p });
          if (!r) return;
          ok(r.reabiertos ? 'Guardado: el admin vuelve a consultar' : 'Guardado');
          return void await refrescar(s.id);
        }
        const hechas = [];
        for (const { p, alos: suyos } of paquetes) {
          const r = await rpc('disp_crear', { p: { ...p, canal: canalIn || (cotizacion ? 'cotizacion' : lead ? 'lead' : 'crm'), lead_id: leadSel?.id || null, cotizacion_id: cotizacion || null } });
          if (r) hechas.push({ r, p, suyos }); else suyos.forEach(a => { a.fallo = 'No se envió: revisa y vuelve a intentar'; });
        }
        if (!hechas.length) { pintarEstados(); return; }
        const enviados = new Set(hechas.flatMap(h => h.suyos));
        if (hechas.length < paquetes.length) {
          // Lo enviado sale del formulario para que un segundo intento no lo repita.
          opcionesActivas.splice(0, opcionesActivas.length, ...opcionesActivas.filter(a => !enviados.has(a)));
          repintar(); refrescar();
          return void error(`Se enviaron ${enviados.size}. No salieron: ${opcionesActivas.filter(a => a.fallo).map(a => a.alojamiento).join(', ')}`);
        }
        const [{ r, p }] = hechas;
        if (r.fuera_horario && !p.urgente) ok(`${hechas.length > 1 ? `${hechas.length} solicitudes enviadas` : 'Enviada'}. Llegó fuera de horario: se atenderá desde las 7:00`);
        else ok(hechas.length > 1 ? `${hechas.length} solicitudes enviadas · desde el puesto ${r.puesto} en la cola` : `Enviada · puesto ${r.puesto} en la cola`);
        if (hechas.length > 1) { cerrarPanel(); await refrescar(); }
        else await refrescar(r.solicitud_id);
      } finally { listo(); }
    });
    function pintarTipo() {
      f.querySelector('[data-servicio-titulo]').textContent = full ? 'Excursiones' : 'Alojamientos';
      f.querySelector('[data-alo-mas-txt]').textContent = full ? 'Otra excursión' : 'Otro alojamiento';
      f.querySelector('[data-fecha-titulo]').textContent = full ? 'Fecha del Full Day' : 'Entrada';
      f.querySelector('.dp-fechas').classList.toggle('un-dia', full);
      f.querySelectorAll('[data-salida],[data-noches],[data-cq]').forEach(x => { x.hidden = full; });
      if (full) f.querySelectorAll('[data-cq-caja],[data-cq-res]').forEach(x => { x.hidden = true; });
      f.querySelectorAll('[data-servicio]').forEach(x => x.setAttribute('aria-pressed', String((x.dataset.servicio === 'full_day') === full)));
    }
    pintarTipo(); repintar(); evaluarStops(true);
    const conProd = opcionesActivas.map(a => a.producto_id).filter(Boolean);
    if (conProd.length) infoProductos(conProd).then(() => { if (v.isConnected) repintar(); });
    setTimeout(() => (!f.check_in.value ? botonFecha('check_in') : opcionesActivas.some(a => !a.alojamiento) ? cAlos.querySelector('[data-buscar]') : btnEnv)?.focus({ preventScroll: true }), 50);
  }

  return { cargar, vigilar, pedir, abrir };
}
