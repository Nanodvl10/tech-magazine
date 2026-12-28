/* Tech Magazine · la revista. Lee la base de datos que rellena la redacción y guarda lo que hace el lector. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const e = v => String(v ?? '').replace(/(\d) (?=[%$€])/g, '$1\u00a0').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const url = u => /^https:\/\//.test(u || '') ? e(u) : '#portada';
const CAT = { ia: 'Inteligencia artificial', informatica: 'Informática y tecnología', cripto: 'Bitcoin y criptomonedas', economia: 'Economía digital', ciencia: 'Ciencia e innovación', herramientas: 'Aplicaciones y herramientas' };
const CATC = { ia: 'IA', informatica: 'Informática', cripto: 'Cripto', economia: 'Economía', ciencia: 'Ciencia', herramientas: 'Herramientas' };
const WEB = !!window.TM_WEB; /* true en GitHub Pages, donde las fotos son archivos del repositorio */
const NIV = { imprescindible: ['Imprescindible', 4], 'muy-importante': ['Muy importante', 3], interesante: ['Interesante', 2], secundaria: ['Secundaria', 1] };
const CRIT = { mundial: ['Importancia mundial', 20], tecnologica: ['Relevancia tecnológica', 15], novedad: ['Novedad', 10], economico: ['Impacto económico', 15], empresarial: ['Impacto empresarial', 10], futuro: ['Repercusión futura', 15], fiabilidad: ['Fiabilidad de las fuentes', 10], interes: ['Interés para el lector', 5] };
const EST = { confirmado: 'Confirmado', 'segun-fuentes': 'Según fuentes', 'una-fuente': 'Una sola fuente', prevision: 'Previsión' };
const ESTX = { confirmado: 'Lo respaldan la fuente original o varios medios independientes.', 'segun-fuentes': '', 'una-fuente': '', prevision: '' };
const CERT = { confirmado: 'Confirmado', previsto: 'Previsto', 'sin-confirmar': 'Sin confirmar' };
const DEFEMP = ['openai', 'nvidia', 'google', 'microsoft', 'apple', 'anthropic', 'tesla'];
const FL = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const FM = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const FC = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const FH = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
const FDH = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
const DIA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' });
const dia = f => new Date(f + 'T12:00:00Z'), may = s => s.charAt(0).toUpperCase() + s.slice(1);
const larga = f => may(FL.format(dia(f))), corta = f => FC.format(dia(f)).replace('.', '').replace(' ', '\u00a0');
const hora = i => { const d = new Date(i); return isNaN(d) ? '' : FH.format(d); };
const hoy = () => DIA.format(new Date());

/* ---------- estado ---------- */
const D = { ed: new Map(), no: new Map(), ra: new Map(), em: new Map(), fo: new Map(), sis: null, listo: false, todo: false, error: '' };
let lec = { leidas: {}, guardadas: {}, empresas: DEFEMP, favoritas: [], ocultar: true, tema: '', visita: {} };
let db = null, refLec = null, remoto = false, cola = [], q = '', qc = '', qn = '', ruta = '', previa = 0;
try { const l = JSON.parse(localStorage.getItem('senal') || 'null'); if (l) lec = { ...lec, ...l }; } catch {}
const tema = () => { const r = document.documentElement; lec.tema ? r.dataset.tema = lec.tema : delete r.dataset.tema; };
tema();
let guardando = false, pendiente = false;
const guardar = async () => {
  try { localStorage.setItem('senal', JSON.stringify(lec)); } catch {}
  if (!refLec || !remoto) return;
  if (guardando) { pendiente = true; return; }
  guardando = true;
  try { await refLec.set(JSON.parse(JSON.stringify(lec))); } catch (x) { if (x?.code === 'quota_exceeded') avisar('No se ha podido guardar: el espacio está lleno'); else if (x?.code === 'invalid_argument') { refLec = null; remoto = false; } /* visitante sin permiso de escritura: se queda en su dispositivo */ }
  guardando = false; if (pendiente) { pendiente = false; guardar(); }
};
const cambiar = fn => { fn(lec); if (!remoto) cola.push(fn); guardar(); };
const leida = n => (lec.leidas[n.id] || 0) >= (n.rev || 1), actualizada = n => lec.leidas[n.id] && !leida(n);
const nueva = n => previa && Date.parse(n.tocada) > previa;
let tAviso; const avisar = t => { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 2600); };
/* ---------- piezas ---------- */
const TX = n => [n.titular, n.entradilla, n.resumen, ...(n.que || []), ...(n.contexto || []), ...(n.consecuencias || []), ...(n.siguiente || []), ...(n.analisis || [])].join(' ');
const mins = n => n._m ??= Math.max(1, Math.round(TX(n).split(/\s+/).length / 240));
/* Si una noticia no tiene foto, dibuja ondas a partir de su identificador: siempre la misma para la misma noticia. */
const onda = id => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; const x = 60 + h % 280, y = 40 + (h >>> 5) % 170; let s = ''; for (let k = 1; k < 15; k++) s += `<circle cx="${x}" cy="${y}" r="${k * 24}" opacity="${(1 - k / 16).toFixed(2)}"/>`; return `<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`; };
const foto = (id, semilla, prisa) => { const f = D.fo.get(id); return `<div class="foto">${f && /^[a-f0-9]{16,64}$/.test(f.asset) ? `<img src="${WEB ? `fotos/${f.asset}.jpg` : `/_blob/${f.asset}`}" alt="${e(f.alt)}" ${prisa ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : onda(semilla)}</div>`; };
const credito = id => { const f = D.fo.get(id); return f ? `${e(f.pie)}. Foto de archivo: <a href="${url(f.origen)}">${e(f.autor)}</a>, ${e(f.licencia)}.` : 'Ilustración de Tech Magazine.'; };
const ICO = {
  g: '<svg class="r" viewBox="0 0 24 24"><path d="M6.5 4h11v16L12 15.8 6.5 20z"/></svg>', c: '<svg viewBox="0 0 24 24"><path d="M12 15V4M8 7.5 12 3.5l4 4M5.5 12v8h13v-8"/></svg>',
  l: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>', v: '<svg viewBox="0 0 24 24"><path d="M14.5 5 8 12l6.5 7"/></svg>', s: '<svg viewBox="0 0 24 24"><path d="m9.5 5 6.5 7-6.5 7"/></svg>',
  b: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>', a: '<svg viewBox="0 0 24 24"><path d="M4 7.5h8.5M17.5 7.5H20M4 16.5h2.5M11.5 16.5H20"/><circle cx="15" cy="7.5" r="2.5"/><circle cx="9" cy="16.5" r="2.5"/></svg>',
  e: '<svg class="r" viewBox="0 0 24 24"><path d="m12 4 2.5 5.2 5.7.8-4.1 4 1 5.7L12 17l-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/></svg>'
};
const iconos = `<span class="der"><a class="ico" href="#buscar" aria-label="Buscar">${ICO.b}</a><a class="ico" href="#ajustes" aria-label="Ajustes">${ICO.a}</a></span>`;
const marcas = n => actualizada(n) ? '<em>Actualizada</em>' : leida(n) ? '<span>Leída</span>' : nueva(n) ? '<em>Nueva</em>' : '';
const cuando = n => { const p = n.publicada || {}; return p.fecha ? corta(p.fecha) + (p.hora ? `, ${e(p.hora)}` : '') : ''; };
const meta = n => `<p class="meta"><b>${CATC[n.categoria] || ''}</b><span>${mins(n)} min</span>${marcas(n)}</p>`;
const cl = (n, c) => `class="${c}${leida(n) ? ' leida' : ''}" href="#n-${e(n.id)}"`;
const tarjeta = n => `<a ${cl(n, 'tar')}>${foto(n.foto, n.id)}${meta(n)}<h3>${e(n.titular)}</h3></a>`;
const fila = n => `<li><a ${cl(n, 'fila')}><div>${meta(n)}<h3>${e(n.titular)}</h3></div>${foto(n.foto, n.id)}</a></li>`;
const edActual = () => [...D.ed.values()].sort(porFecha)[0];
const deEd = ed => (ed.noticias || []).map(i => D.no.get(i)).filter(Boolean);
const favorita = n => lec.favoritas.includes(n.categoria) ? 0 : 1;
const enlaces = f => (f || []).map(x => `<a href="${url(x.url)}">${e(x.medio)}</a>`).join(', ');
const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0, porFecha = (a, b) => cmp(b.fecha, a.fecha);
const hm = r => /\d\d:\d\d/.exec(r.cuando)?.[0];
const clave = r => r.orden + (hm(r) || '99'), agenda = () => { const h = hoy(); return [...D.ra.values()].filter(r => r.orden >= h).sort((a, b) => cmp(clave(a), clave(b))); };
const cuandoA = r => r.orden === hoy() ? 'Hoy' + (hm(r) ? `, ${hm(r)}` : '') : e(r.cuando);
const agendaLi = r => `<li><p class="cu">${cuandoA(r)}<span class="cert ${e(r.certeza)}">${CERT[r.certeza] || ''}</span></p><h3>${e(r.titulo)}</h3><p>${e(r.que)}</p><details><summary>Por qué importa</summary><p>${e(r.porque)}</p><p class="fu">Fuentes: ${enlaces(r.fuentes)}</p></details></li>`;
const novLi = v => { const n = v.noticia && D.no.get(v.noticia); return `<li><time datetime="${e(v.fecha)}">${corta(v.fecha)}</time><span>${n ? `<a href="#n-${e(v.noticia)}">${e(v.t)}</a>` : v.url ? `${e(v.t)} <a class="fu" href="${url(v.url)}">${e(v.medio || 'Fuente')}</a>` : e(v.t)}</span></li>`; };
const pie = () => { const s = D.sis || {}; return `<footer class="ancho"><p class="marca-pie">Tech Magazine</p><p>Una revista personal que redacta una IA: Claude, de Anthropic. Contrasta y resume, pero puede equivocarse; cada noticia enlaza sus fuentes para que puedas comprobarla. Lo que cuenta sobre mercados es información, no asesoramiento.</p><p>${s.ultima ? `Última revisión: ${e(FDH.format(new Date(s.ultima)))}. ` : ''}${e(s.mensaje || '')}</p><p><a href="#archivo">Ediciones anteriores</a><a href="#ajustes">Ajustes</a></p></footer>`; };
const tit = (t, extra = '') => `<div class="tit"><h2>${t}</h2>${extra}</div>`;
const carril = (id, nombre, piezas) => `<div class="carril" id="${id}" data-noswipe tabindex="0" role="region" aria-label="${nombre}">${piezas.join('')}</div>`;
const flechas = id => `<span class="flechas"><button class="ico" data-car="${id}" data-d="-1" aria-label="Anteriores">${ICO.v}</button><button class="ico" data-car="${id}" data-d="1" aria-label="Siguientes">${ICO.s}</button></span>`;
const ps = a => (a || []).map(p => `<p>${e(p)}</p>`).join('');
const puntos = a => `<ul class="pun">${(a || []).map(x => `<li>${e(x)}</li>`).join('')}</ul>`;
const vacio = (t, p) => `<div class="vacio"><h2>${t}</h2><p>${p}</p></div>`;

/* ---------- vistas ---------- */
const V = {};
V.edicion = (ed, archivo) => {
  if (!ed) return `<div class="cargando"><p>${D.error || 'Todavía no hay ninguna edición publicada.'}</p></div>`;
  const ns = deEd(ed), ocultar = lec.ocultar && !archivo;
  const pri = D.no.get(ed.portada) || ns[0], ap = ocultar && pri && leida(pri) ? ns.find(n => !leida(n)) || pri : pri;
  const antes = (a, b) => (ocultar ? !!leida(a) - !!leida(b) : 0) || favorita(a) - favorita(b);
  const imp = (ed.imprescindibles || []).map(i => D.no.get(i)).filter(n => n && n !== ap).sort(antes);
  const resto = ns.filter(n => n !== ap && !imp.includes(n)).sort(antes);
  const nuevas = archivo ? 0 : ns.filter(n => !leida(n) && nueva(n)).length, total = ns.reduce((a, n) => a + mins(n), 0), pend = ns.filter(n => !leida(n)).length;
  const ant = [...D.ed.values()].filter(x => x.fecha < ed.fecha).sort(porFecha)[0];
  const mov = r => { if (!ant) return ''; const a = (ant.ranking || []).find(x => x.id === r.id); return `<small>${!a ? 'Entra hoy' : a.puesto === r.puesto ? 'Se mantiene' : a.puesto > r.puesto ? `Sube desde el ${a.puesto}` : `Baja desde el ${a.puesto}`}</small>`; };
  const puesto = r => { const n = D.no.get(r.id); return n ? `<li><a href="#n-${e(r.id)}"><b>${e(r.puesto)}</b><div><h3>${e(n.titular)}</h3><p>${e(r.motivo)}</p>${mov(r)}</div></a></li>` : ''; };
  const an = ed.analisis, c = ed.cierre || {}, rk = ed.ranking || [], ds = ed.descubrimientos || [];
  const estado = archivo ? '<a href="#portada">Ir a la edición de hoy</a>' : ed.fecha < hoy() ? 'La edición de hoy se está preparando' : nuevas && nuevas < ns.length ? `<em>${nuevas === 1 ? 'Una noticia nueva' : `${nuevas} noticias nuevas`} desde tu última visita</em>` : pend ? '' : 'Estás al día: lo has leído todo';
  let h = `<header class="cabecera ancho"><div class="linea"><span>${larga(ed.fecha).replace(/ de \d{4}$/, '')}</span>${iconos}</div><p class="mancheta" aria-label="Tech Magazine">Tech Magazine</p></header>`;
  if (ap) h += `<a class="cubierta" href="#n-${e(ap.id)}">${foto(ap.foto, ap.id, true)}<div class="ancho"><p class="meta"><b>${CAT[ap.categoria]}</b><span>${mins(ap)} min</span>${marcas(ap)}</p><h1 tabindex="-1">${e(ap.titular)}</h1><p>${e(ap.entradilla)}</p></div></a>`;
  h += `<section class="carta ancho"><p>${e(ed.carta)}</p><p class="meta"><span>Edición ${e(ed.numero)}</span><span>${ns.length} noticias, ${total} min</span><span>Actualizada a las ${hora(ed.actualizada)}</span>${estado ? `<span>${estado}</span>` : ''}</p></section>`;
  if (imp.length) h += `<section class="ancho">${tit('Lo imprescindible', flechas('c-imp'))}${carril('c-imp', 'Lo imprescindible de hoy', imp.map(tarjeta))}</section>`;
  if (an) h += `<section class="noche"><a class="gran" href="#analisis-${e(ed.fecha)}">${foto(an.foto, 'a' + ed.fecha)}<div><p class="meta"><b>El análisis del día</b></p><h2>${e(an.titulo)}</h2><p>${e(an.entradilla)}</p><span class="mas">Leer el análisis${ICO.s}</span></div></a></section>`;
  if (rk.length) h += `<section class="ancho">${tit('Las diez de hoy')}<ol class="rank">${rk.slice(0, 5).map(puesto).join('')}</ol>${rk.length > 5 ? `<details class="resto"><summary>Ver del 6 al ${rk.length}</summary><ol class="rank">${rk.slice(5).map(puesto).join('')}</ol></details>` : ''}</section>`;
  if (resto.length) h += `<section class="ancho">${tit('Más noticias', '<a href="#secciones">Por secciones</a>')}<ul class="filas">${resto.map(fila).join('')}</ul></section>`;
  if ((ed.indicadores || []).length) h += `<section class="ancho">${tit('Mercados')}<div class="valores">${ed.indicadores.map(i => `<a href="${url(i.url)}"><span>${e(i.n)}</span><b>${e(i.v)}</b><small>${e(i.c)}<br>${e(i.nota)}</small></a>`).join('')}</div></section>`;
  if (ds.length) h += `<section class="ancho">${tit('Para probar', flechas('c-des'))}${carril('c-des', 'Herramientas para probar', ds.map(x => `<a class="util" href="#seccion-herramientas"><p class="meta"><b>${e(x.tipo)}</b></p><h3>${e(x.nombre)}</h3><p>${e(x.que)}</p><small>${e(x.precio)}</small></a>`))}</section>`;
  const ag = archivo ? [] : agenda().slice(0, 3);
  if (ag.length) h += `<section class="ancho">${tit('Lo que viene', '<a href="#agenda">Ver la agenda</a>')}<ul class="citas">${ag.map(r => `<li><a href="#agenda"><span>${cuandoA(r)}</span><h3>${e(r.titulo)}</h3></a></li>`).join('')}</ul></section>`;
  const hay = new Set(ns.map(n => n.categoria)), sin = Object.keys(CAT).filter(k => k !== 'herramientas' && !hay.has(k)).map(k => CAT[k]);
  h += `<section class="ancho plegados"><details><summary>Qué se quedó fuera y por qué</summary><ul>${(c.descartadas || []).map(x => `<li><b>${e(x.t)}.</b> ${e(x.m)}</li>`).join('')}</ul></details><details><summary>Cómo se hizo esta edición</summary><ul><li><b>Fuentes consultadas.</b> ${e((c.fuentes || []).join(', '))}.</li>${(c.fallos || []).map(x => `<li><b>${e(x.medio)}.</b> ${e(x.que)}</li>`).join('')}${sin.length ? `<li><b>Secciones vacías.</b> Hoy no hay noticias que merezcan sitio en ${sin.join(' ni en ')}.</li>` : ''}<li><b>Puntuación.</b> Cada noticia suma de 0 a 100 puntos en ocho criterios. Desde 85 es imprescindible; desde 70, muy importante; desde 55, interesante. El desglose está al final de cada noticia.</li></ul></details></section>`;
  return h + pie();
};
V.desc = l => `<ul class="desc">${l.map(x => `<li><p class="meta"><b>${e(x.tipo)}</b><span>${e(x.precio)}</span></p><h3>${e(x.nombre)}</h3><p>${e(x.que)}</p><details><summary>Para qué, a favor y en contra</summary><dl><dt>Para qué</dt><dd>${e(x.para)}</dd><dt>A favor</dt><dd>${e(x.ventajas)}</dd><dt>Ojo</dt><dd>${e(x.ojo)}</dd><dt>Dato</dt><dd>${e(x.dato)}</dd></dl></details><a class="mas" href="${url(x.url)}">${x.tipo === 'Oportunidad' ? 'Empezar aquí' : 'Probarlo'}${ICO.s}</a></li>`).join('')}</ul>`;
const fuentes = f => `<ul class="fuentes">${f.map(x => `<li><a href="${url(x.url)}"><b>${e(x.medio)}${x.tipo === 'original' ? ', fuente original' : x.tipo === 'oficial' ? ', documento oficial' : ''}</b><span>${e(x.titulo || x.t)}${x.fecha ? ` · ${corta(x.fecha)}` : ''}</span></a></li>`).join('')}</ul>`;
const cabArt = (f, sem, kick, titular, ent) => `<figure class="foto-art">${foto(f, sem, true)}</figure><header class="art">${kick}<h1 tabindex="-1">${e(titular)}</h1><p class="ent">${e(ent)}</p></header>`;
V.noticia = n => {
  const ed = edActual(), li = ed ? [...new Set([...(ed.imprescindibles || []), ...(ed.noticias || [])])] : [];
  const sig = li.slice(li.indexOf(n.id) + 1).concat(li).map(i => D.no.get(i)).find(x => x && x.id !== n.id && !leida(x));
  const p = n.publicada || {}, ac = n.actualizaciones || [], nota = n.estadoNota || ESTX[n.estado];
  return `<article>${cabArt(n.foto, n.id, `<p class="meta"><a href="#seccion-${e(n.categoria)}"><b>${CAT[n.categoria]}</b></a><span>${mins(n)} min</span><span>${cuando(n)}</span></p>`, n.titular, n.entradilla)}
  <div class="art cuerpo">${n.estado !== 'confirmado' ? `<p class="ojo"><b>${EST[n.estado] || ''}.</b> ${e(nota)}</p>` : ''}${ac.map(a => `<p class="ojo"><b>Actualización, ${corta(a.fecha)}${a.hora ? `, ${e(a.hora)}` : ''}.</b> ${e(a.t)}</p>`).join('')}
  <p class="res">${e(n.resumen)}</p>
  ${(n.datos || []).length ? `<dl class="cifras">${n.datos.map(d => `<div><dt>${e(d.v)}</dt><dd>${e(d.t)}</dd></div>`).join('')}</dl>` : ''}
  <h2>Qué ha pasado</h2>${ps(n.que)}<h2>Por qué ocurre</h2>${ps(n.contexto)}
  <h2>Qué puede cambiar</h2>${puntos(n.consecuencias)}<h2>Qué mirar a partir de ahora</h2>${puntos(n.siguiente)}
  <aside class="opin"><p class="meta"><b>Opinión</b></p><h2>El análisis de Tech Magazine</h2>${ps(n.analisis)}</aside>
  <div class="acc"><button class="bot" data-guardar="${e(n.id)}" aria-pressed="${!!lec.guardadas[n.id]}">${ICO.g}<span>${lec.guardadas[n.id] ? 'Guardada' : 'Guardar'}</span></button><button class="bot" data-compartir="${e(n.id)}">${ICO.c}<span>Compartir</span></button><button class="bot" data-leida="${e(n.id)}" aria-pressed="${!!leida(n)}">${ICO.l}<span>Leída</span></button></div>
  <div class="plegados"><details><summary>Quién está implicado</summary><ul>${(n.implicados || []).map(x => `<li><b>${e(x.n.replace(/\.$/, ''))}.</b> ${e(may(x.r).replace(/\.$/, ''))}.</li>`).join('')}</ul></details>
  <details><summary>${(n.fuentes || []).length === 1 ? 'Una fuente' : `${(n.fuentes || []).length} fuentes`}</summary><p class="fu"><b>${EST[n.estado] || ''}.</b> ${e(nota)} ${p.hora ? `Publicada el ${corta(p.fecha)} a las ${e(p.hora)}, hora peninsular, según ${e(p.segun)}.` : 'La fuente no indica la hora de publicación.'}</p>${fuentes(n.fuentes || [])}</details>
  <details><summary>Por qué tiene ${e(n.puntuacion)} puntos</summary><ul class="crit">${Object.entries(CRIT).map(([c, [t, m]]) => { const v = +(n.puntos || {})[c] || 0; return `<li><span>${t}</span><i><b style="width:${Math.min(100, v / m * 100)}%"></b></i><span>${v} de ${m}</span></li>`; }).join('')}</ul></details></div>
  <p class="fu">${credito(n.foto)}</p></div>
  ${sig ? `<a class="sig" href="#n-${e(sig.id)}">${foto(sig.foto, sig.id)}<div><p class="meta"><b>Siguiente noticia</b><span>${mins(sig)} min</span></p><h2>${e(sig.titular)}</h2></div></a>` : `<a class="sig fin" href="#portada"><div><p class="meta"><b>No te queda nada pendiente</b></p><h2>Volver a la portada</h2></div></a>`}</article>`;
};
V.analisis = ed => { const a = ed?.analisis; if (!a) return V.nada('Este análisis no está disponible.'); return `<article>${cabArt(a.foto, 'a' + ed.fecha, `<p class="meta"><b>El análisis del día</b><span>${corta(ed.fecha)}</span></p>`, a.titulo, a.entradilla)}<div class="art cuerpo">
  <h2>Los hechos</h2><ul class="pun">${a.hechos.map(h => `<li>${e(h.t)} <a class="fu" href="${url(h.url)}">${e(h.medio)}</a></li>`).join('')}</ul>
  <aside class="opin"><p class="meta"><b>Opinión</b></p><h2>Nuestra lectura</h2>${a.bloques.map(b => `<h3>${e(b.h)}</h3>${ps(b.p)}`).join('')}</aside>
  <h2>Qué puede pasar</h2><ul class="esc">${a.escenarios.map(s => `<li><p class="meta"><b>${e(s.prob)}</b></p><h3>${e(s.nombre)}</h3><p>${e(s.t)}</p><p><b>Señal a vigilar.</b> ${e(s.senal)}</p></li>`).join('')}</ul>
  <h2>Lo que no sabemos</h2>${puntos(a.dudas)}${(a.practica || []).length ? `<h2>Qué puedes hacer tú</h2>${puntos(a.practica)}` : ''}<p class="fu" style="margin-top:36px">${credito(a.foto)}</p></div>
  <a class="sig fin" href="#portada"><div><p class="meta"><b>Has terminado el análisis</b></p><h2>Volver a la portada</h2></div></a></article>`; };
const pagina = (t, intro, cuerpo) => `<header class="cabecera ancho"><div class="linea"><span></span>${iconos}</div><h1 tabindex="-1">${t}</h1>${intro ? `<p class="intro">${intro}</p>` : ''}</header><div class="ancho pag">${cuerpo}</div>`;
V.nada = t => pagina(e(t), '', '<a class="mas" href="#portada">Volver a la portada</a>');
const todas = () => [...D.no.values()].sort((a, b) => cmp(b.edicion, a.edicion) || b.puntuacion - a.puntuacion);
V.secciones = () => { const usadas = new Set(); return pagina('Secciones', '', `<ul class="losas">${Object.entries(CAT).map(([c, t]) => { const l = todas().filter(n => n.categoria === c), x = l.find(n => n.foto && !usadas.has(n.foto)), f = lec.favoritas.includes(c); if (x) usadas.add(x.foto); return `<li><a href="#seccion-${c}">${foto(x?.foto, c)}<div><h2>${t}</h2><p>${l.length ? l.length === 1 ? 'Una noticia' : `${l.length} noticias` : c === 'herramientas' ? 'Para probar' : 'Aún sin noticias'}</p></div></a><button class="ico" data-fav="${c}" aria-pressed="${f}" aria-label="${f ? 'Quitar de favoritas' : 'Marcar como favorita'}: ${t}">${ICO.e}</button></li>`; }).join('')}</ul><p class="fu">Marca con la estrella tus favoritas y sus noticias saldrán primero en la portada.</p><a class="enlace" href="#archivo"><h3>Ediciones anteriores</h3>${ICO.s}</a>`); };
V.seccion = c => { const l = todas().filter(n => n.categoria === c), eds = [...new Set(l.map(n => n.edicion))], ds = c === 'herramientas' ? [...D.ed.values()].sort(porFecha).flatMap(x => x.descubrimientos || []) : [];
  return pagina(CAT[c], '', `${eds.map((f, k) => { const t = l.filter(n => n.edicion === f); return `<h2 class="dia">${larga(f)}</h2>${k ? '' : `<div class="lider">${tarjeta(t[0])}</div>`}<ul class="filas">${t.slice(k ? 0 : 1).map(fila).join('')}</ul>`; }).join('')}${ds.length ? V.desc(ds) : ''}${!l.length && !ds.length ? vacio('Nada por ahora', 'Esta sección solo se llena cuando hay algo que merece la pena.') : ''}`); };
V.empresas = () => { const t = [...D.em.entries()].sort((a, b) => (a[1].orden ?? 99) - (b[1].orden ?? 99)), s = t.filter(([i]) => lec.empresas.includes(i));
  return pagina('Empresas', '', `<div class="fichas corre" id="c-emp" data-noswipe>${t.map(([i, c]) => `<button class="ficha" data-emp="${e(i)}" aria-pressed="${lec.empresas.includes(i)}">${e(c.nombre)}</button>`).join('')}</div>${s.map(([, c]) => { const v = c.novedades || []; return `<section class="emp"><div><h2>${e(c.nombre)}</h2><p>${e(c.momento)}</p></div><div><ul class="nov">${v.slice(0, 3).map(novLi).join('') || '<li>Sin novedades recientes.</li>'}</ul>${v.length > 3 ? `<details><summary>${v.length - 3} más</summary><ul class="nov">${v.slice(3).map(novLi).join('')}</ul></details>` : ''}</div></section>`; }).join('') || vacio('No sigues a ninguna empresa', 'Toca alguna de las de arriba para seguirla.')}`); };
V.agenda = () => { const a = agenda(); let mes = ''; return pagina('Lo que viene', '', a.length ? `<ul class="agenda">${a.map(r => { const m = may(FM.format(dia(r.orden))), c = m !== mes; mes = m; return (c ? `<li class="mes"><h2>${m}</h2></li>` : '') + agendaLi(r); }).join('')}</ul><p class="fu">Las horas son peninsulares.</p>` : vacio('Agenda vacía', 'No hay citas próximas.')); };
V.guardadas = () => { const l = Object.entries(lec.guardadas).sort((a, b) => b[1] - a[1]).map(([i]) => D.no.get(i)).filter(Boolean); return pagina('Guardadas', '', l.length ? `<ul class="filas">${l.map(fila).join('')}</ul>` : vacio('Aún no has guardado nada', `Pulsa «Guardar» en cualquier noticia y la tendrás aquí${WEB ? '' : ', también en tus otros dispositivos'}.`)); };
V.archivo = () => pagina('Ediciones', '', `<ul class="filas">${[...D.ed.values()].sort(porFecha).map(x => { const n = D.no.get(x.portada); return `<li><a class="fila" href="#edicion-${e(x.fecha)}"><div><p class="meta"><b>${larga(x.fecha)}</b></p><h3>${e(n?.titular || x.analisis?.titulo || 'Edición ' + x.numero)}</h3><p class="meta"><span>Edición ${e(x.numero)}</span><span>${(x.noticias || []).length} noticias</span></p></div>${foto(n?.foto, x.fecha)}</a></li>`; }).join('')}</ul>`);
V.ajustes = () => pagina('Ajustes', '', `<div class="op"><div><h3>Aspecto</h3><p>En automático sigue el de tu dispositivo.</p></div><div class="fichas">${[['', 'Auto'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([v, t]) => `<button class="ficha" data-tema="${v}" aria-pressed="${(lec.tema || '') === v}">${t}</button>`).join('')}</div></div>
  <div class="op"><div><h3 id="l-oc">Apartar lo que ya he leído</h3><p>Lo leído pasa al final y deja sitio a lo pendiente.</p></div><button class="int" role="switch" aria-labelledby="l-oc" aria-checked="${!!lec.ocultar}" data-ocultar></button></div>
  <div class="op"><div><h3>Lecturas</h3><p>${Object.keys(lec.leidas).length} leídas y ${Object.keys(lec.guardadas).length} guardadas. ${remoto ? 'Se sincronizan entre tus dispositivos.' : 'Se guardan solo en este dispositivo.'}</p></div><button class="ficha" data-reset>Empezar de cero</button></div>
  <div class="op"><div><h3>Redacción</h3><p>${D.sis ? e(D.sis.mensaje || '') : 'Sin datos.'}</p></div></div>
  <div class="op"><div><h3>Quién la escribe</h3><p>Una IA: Claude, de Anthropic. Contrasta y resume, pero puede equivocarse; cada noticia enlaza sus fuentes.</p></div></div>
  <div class="plegados"><details><summary>Últimas revisiones</summary><ul>${(D.sis?.historial || []).slice(0, 8).map(x => `<li><b>${e(may(FDH.format(new Date(x.hora))))}.</b> ${e(x.t)}</li>`).join('')}</ul></details></div>`);
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const resultados = () => { const w = norm(q).split(/\s+/).filter(Boolean); const l = todas().filter(n => (!qc || n.categoria === qc) && (!qn || n.nivel === qn) && w.every(x => (n._t ??= norm(TX(n) + ' ' + (n.implicados || []).map(i => i.n).join(' ') + ' ' + (n.fuentes || []).map(f => f.medio).join(' ') + ' ' + (n.empresas || []).join(' '))).includes(x)));
  return `<p class="meta"><span>${l.length === 1 ? 'Una noticia' : `${l.length} noticias`}${D.todo ? '' : ', cargando el archivo…'}</span></p>${l.length ? `<ul class="filas">${l.slice(0, 80).map(fila).join('')}</ul>` : vacio('Sin resultados', 'Prueba con menos palabras o quita algún filtro.')}`; };
V.buscar = () => pagina('Buscar', '', `<label class="caja">${ICO.b}<input id="q" type="search" placeholder="Nvidia, cifrado, batería…" aria-label="Buscar noticias" autocomplete="off" value="${e(q)}"></label><div class="fichas corre" id="c-qc" data-noswipe role="group" aria-label="Sección">${[['', 'Todo'], ...Object.entries(CATC)].map(([c, t]) => `<button class="ficha" data-qc="${c}" aria-pressed="${qc === c}">${t}</button>`).join('')}</div><div class="fichas corre" id="c-qn" data-noswipe role="group" aria-label="Importancia">${[['', 'Cualquier importancia'], ...Object.entries(NIV).map(([k, [t]]) => [k, t])].map(([c, t]) => `<button class="ficha" data-qn="${c}" aria-pressed="${qn === c}">${t}</button>`).join('')}</div><div id="res">${resultados()}</div>`);

/* ---------- barra de abajo: el mismo movimiento que en CARRERAAP ----------
   Vive fuera del contenido: al cambiar de pantalla no se destruye, solo se desliza el indicador.
   Se puede tocar, arrastrar el dedo por encima o pasar de pestaña deslizando la página. */
const TABS = ['portada', 'secciones', 'empresas', 'agenda', 'guardadas'];
const nav = $('#nav'), ind = $('.nav-ind', nav), its = $$('.navitem', nav);
let activa = 'portada';
const entre = (a, v, b) => Math.max(a, Math.min(b, v)), iAct = () => Math.max(0, TABS.indexOf(activa));
const vibrar = () => { try { navigator.vibrate?.(8); } catch {} };
const cajas = () => { const r = nav.getBoundingClientRect(); return its.map(b => { const c = b.getBoundingClientRect(); return { x: c.left - r.left, w: c.width }; }); };
const indicador = i => {
  const c = cajas(), n = c.length - 1; if (!c[0].w) return;
  i = entre(0, i, n); const k = Math.floor(i), a = c[k], b = c[Math.min(n, k + 1)], t = i - k;
  ind.style.width = a.w + (b.w - a.w) * t - 16 + 'px'; ind.style.transform = `translateX(${a.x + (b.x - a.x) * t + 8}px)`; ind.style.opacity = 1;
  its.forEach((el, j) => { const d = Math.max(0, 1 - Math.abs(j - i)); $('.ni-ic', el).style.transform = `translateY(${(-2 * d).toFixed(2)}px) scale(${(1 + .12 * d).toFixed(3)})`; el.classList.toggle('active', j === Math.round(i)); });
};
const colocar = () => { indicador(iAct()); its.forEach((b, j) => j === iAct() ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); };
const ir = k => { if ((decodeURIComponent(location.hash.slice(1)) || 'portada') === k) { colocar(); scrollTo({ top: 0, behavior: 'smooth' }); } else { if (k === activa) alto[k] = 0; location.hash = k; } };
{
  let arr = false, ult = -1, tocado = 0;
  const idx = cx => { const r = nav.getBoundingClientRect(), x = cx - r.left, c = cajas().map(b => b.x + b.w / 2); if (x <= c[0]) return 0; for (let i = 0; i < c.length - 1; i++) if (x <= c[i + 1]) return i + (x - c[i]) / (c[i + 1] - c[i]); return c.length - 1; };
  const mover = cx => { const i = idx(cx); indicador(i); const n = Math.round(i); if (n !== ult) { ult = n; vibrar(); } };
  const empezar = cx => { arr = true; ult = iAct(); nav.classList.add('dragging'); mover(cx); };
  const acabar = () => { if (!arr) return; arr = false; tocado = Date.now(); nav.classList.remove('dragging'); indicador(ult); ir(TABS[entre(0, ult, TABS.length - 1)]); };
  nav.addEventListener('touchstart', ev => { if (ev.touches.length === 1) empezar(ev.touches[0].clientX); }, { passive: true });
  nav.addEventListener('touchmove', ev => { if (!arr) return; if (ev.cancelable) ev.preventDefault(); mover(ev.touches[0].clientX); }, { passive: false });
  nav.addEventListener('touchend', ev => { if (!arr) return; if (ev.cancelable) ev.preventDefault(); acabar(); }, { passive: false });
  nav.addEventListener('touchcancel', () => { arr = false; nav.classList.remove('dragging'); colocar(); }, { passive: true });
  nav.addEventListener('mousedown', ev => { if (ev.button) return; ev.preventDefault(); empezar(ev.clientX); });
  addEventListener('mousemove', ev => { if (arr) mover(ev.clientX); });
  addEventListener('mouseup', acabar);
  nav.addEventListener('click', ev => { const b = ev.target.closest('.navitem'); if (b && Date.now() - tocado > 500) ir(b.dataset.k); }); /* teclado y lectores de pantalla */
  addEventListener('resize', colocar);
}
{ /* deslizar la página para cambiar de pestaña */
  const m = $('#contenido'); let x0 = null, y0 = 0, dx = 0, eje = '', base = 0;
  const soltar = () => { nav.classList.remove('dragging'); m.style.transition = 'transform .3s cubic-bezier(.22,.9,.3,1),opacity .3s'; m.style.transform = m.style.opacity = ''; x0 = null; };
  m.addEventListener('touchstart', ev => {
    x0 = null; const t = ev.touches[0];
    if (ev.touches.length !== 1 || !TABS.includes(ruta) || nav.offsetParent === null && !nav.offsetWidth || t.clientX < 22 || ev.target.closest('input,textarea,[data-noswipe]')) return;
    x0 = t.clientX; y0 = t.clientY; dx = 0; eje = ''; base = iAct(); m.style.transition = 'none';
  }, { passive: true });
  m.addEventListener('touchmove', ev => {
    if (x0 === null) return; const t = ev.touches[0], dy = t.clientY - y0; dx = t.clientX - x0;
    if (!eje && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) { eje = Math.abs(dx) > Math.abs(dy) * 1.25 ? 'x' : 'y'; if (eje === 'x') nav.classList.add('dragging'); }
    if (eje !== 'x') return; if (ev.cancelable) ev.preventDefault();
    indicador(base - entre(-1, dx / (m.clientWidth || 360), 1) * 1.15);
    m.style.transform = `translateX(${dx * .4}px)`; m.style.opacity = Math.max(.55, 1 - Math.abs(dx) / 700);
  }, { passive: false });
  m.addEventListener('touchend', () => { if (x0 === null) return; const i = base + (dx < 0 ? 1 : -1), si = eje === 'x' && Math.abs(dx) > 55 && TABS[i]; soltar(); if (si) { vibrar(); ir(si); } else colocar(); }, { passive: true });
  m.addEventListener('touchcancel', () => { if (x0 === null) return; soltar(); colocar(); }, { passive: true });
}

/* ---------- rutas ---------- */
let tLeer; const alto = {}, pila = [], tope = $('#tope'), avance = $('#avance');
const alBajar = () => { const y = scrollY, modo = tope.dataset.modo; tope.classList.toggle('on', y > (modo === 'foto' ? 260 : 90)); if (modo === 'foto') avance.style.transform = `scaleX(${entre(0, y / Math.max(1, document.documentElement.scrollHeight - innerHeight), 1)})`; };
addEventListener('scroll', alBajar, { passive: true });
const pintar = nuevaRuta => {
  if (!D.listo) return;
  const h = decodeURIComponent(location.hash.slice(1)) || 'portada', m = $('#contenido');
  if (nuevaRuta && ruta) alto[ruta] = scrollY;
  if (document.activeElement?.id === 'q' && !nuevaRuta) { $('#res').innerHTML = resultados(); return; }
  let v, titulo = 'Tech Magazine', modo = 'raiz', pest = '', nota = ''; clearTimeout(tLeer);
  if (h.startsWith('n-')) { const n = D.no.get(h.slice(2)); modo = 'foto';
    if (n) { nota = n.id; v = V.noticia(n); titulo = n.titular; if (nuevaRuta) tLeer = setTimeout(() => { if (!leida(n)) { cambiar(l => l.leidas[n.id] = n.rev || 1); $('.bot[data-leida]')?.setAttribute('aria-pressed', 'true'); } }, 9000); }
    else { modo = 'sub'; v = V.nada('Buscando esta noticia…'); traer(h.slice(2)); } }
  else if (h.startsWith('analisis-')) { const x = D.ed.get(h.slice(9)); v = V.analisis(x); modo = x?.analisis ? 'foto' : 'sub'; }
  else if (h.startsWith('edicion-')) { const x = D.ed.get(h.slice(8)); faltan(x); v = x ? V.edicion(x, x !== edActual()) : V.nada('No encontramos esa edición.'); modo = 'sub'; }
  else if (h.startsWith('seccion-') && CAT[h.slice(8)]) { v = V.seccion(h.slice(8)); pest = 'secciones'; modo = 'sub'; todo(); }
  else if (['secciones', 'empresas', 'agenda', 'guardadas'].includes(h)) { v = V[h](); pest = h; if (h === 'guardadas') todo(); }
  else if (['archivo', 'ajustes', 'buscar'].includes(h)) { v = V[h](); modo = 'sub'; if (h !== 'ajustes') todo(); }
  else { v = V.edicion(edActual()); pest = 'portada'; }
  const y = scrollY, dir = pest && nuevaRuta && ruta && TABS.includes(h) ? Math.sign(TABS.indexOf(pest) - iAct()) : 0;
  /* al repintar por datos nuevos, los carruseles y desplegables se quedan como estaban */
  const lados = nuevaRuta ? [] : $$('[id^="c-"]', m).map(x => [x.id, x.scrollLeft]), abiertos = nuevaRuta ? [] : $$('details', m).map(x => x.open);
  m.innerHTML = v; document.title = titulo;
  lados.forEach(([i, l]) => { const x = document.getElementById(i); if (x) x.scrollLeft = l; }); if (abiertos.length) $$('details', m).forEach((x, i) => x.open = !!abiertos[i]);
  if (pest) activa = pest; colocar();
  $$('.principal a').forEach(a => a.getAttribute('href') === '#' + (h === 'archivo' ? h : activa) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  tope.dataset.modo = modo; const g = $('#t-guardar'), s = $('#t-compartir'); g.hidden = s.hidden = !nota; g.dataset.guardar = s.dataset.compartir = nota; g.setAttribute('aria-pressed', !!lec.guardadas[nota]);
  if (nuevaRuta) {
    if (ruta) { m.className = ''; void m.offsetWidth; m.className = dir > 0 ? 'entra-d' : dir < 0 ? 'entra-i' : 'entra'; }
    const atras = pila.at(-2) === h; atras ? pila.pop() : pila.push(h);
    scrollTo(0, TABS.includes(h) || atras ? alto[h] || 0 : 0);
    if (h === 'buscar') $('#q')?.focus(); else if (ruta) ($('h1[tabindex]', m) || m).focus({ preventScroll: true });
  } else scrollTo(0, y);
  ruta = h; alBajar();
};
let tP; const repintar = () => { clearTimeout(tP); tP = setTimeout(() => pintar(false), 60); };
addEventListener('hashchange', () => pintar(true));

/* ---------- acciones ---------- */
const alternar = (l, k, v) => { const a = l[k]; l[k] = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; };
const hoja = $('#hoja');
hoja.addEventListener('click', ev => { if (ev.target === hoja || ev.target.closest('a,[data-cerrar]')) hoja.close(); });
const compartir = async n => {
  const u = n.fuentes?.[0]?.url || '', txt = `${n.titular}\n\n${n.entradilla}\n\n${u}`;
  if (WEB && navigator.share) { try { await navigator.share({ title: n.titular, text: `${n.titular}\n\n${n.entradilla}`, url: u || undefined }); return; } catch (x) { if (x?.name === 'AbortError') return; } }
  $('#hoja-in').innerHTML = `<h2>Compartir</h2><p>${e(n.titular)}</p><a class="bot" href="https://wa.me/?text=${encodeURIComponent(txt)}">WhatsApp</a><a class="bot" href="https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(n.titular)}">Telegram</a><button class="bot" data-copiar="${e(txt)}">Copiar titular, resumen y enlace</button><button class="bot plano" data-cerrar>Cerrar</button>`; hoja.showModal();
};
document.addEventListener('click', async ev => {
  const t = ev.target.closest('button,a[data-volver]'); if (!t || t.closest('#nav')) return; const d = t.dataset;
  if ('volver' in d) { if (ruta && history.length > 1 && sessionPrev) { ev.preventDefault(); history.back(); } else if (activa !== 'portada') { ev.preventDefault(); location.hash = activa; } }
  else if (d.guardar) { const id = d.guardar, si = !lec.guardadas[id]; cambiar(l => { if (si) l.guardadas[id] = Date.now(); else delete l.guardadas[id]; }); $$('[data-guardar]').forEach(b => { b.setAttribute('aria-pressed', si); const s = $('span', b); if (s) s.textContent = si ? 'Guardada' : 'Guardar'; }); vibrar(); avisar(si ? 'Guardada' : 'Quitada de guardadas'); }
  else if (d.compartir) { const n = D.no.get(d.compartir); if (n) compartir(n); }
  else if (d.leida) { const n = D.no.get(d.leida), si = !leida(n); clearTimeout(tLeer); cambiar(l => { if (si) l.leidas[n.id] = n.rev || 1; else delete l.leidas[n.id]; }); t.setAttribute('aria-pressed', si); avisar(si ? 'Marcada como leída' : 'Vuelve a estar pendiente'); }
  else if (d.copiar) { try { await navigator.clipboard.writeText(d.copiar); avisar('Copiado'); } catch { avisar('Tu navegador no ha dejado copiar'); } hoja.close(); }
  else if (d.car) { const c = document.getElementById(d.car); c.scrollBy({ left: d.d * c.clientWidth * .8, behavior: 'smooth' }); }
  else if (d.fav) { cambiar(l => alternar(l, 'favoritas', d.fav)); vibrar(); pintar(false); }
  else if (d.emp) { cambiar(l => alternar(l, 'empresas', d.emp)); vibrar(); pintar(false); }
  else if ('tema' in d) { cambiar(l => l.tema = d.tema); tema(); pintar(false); }
  else if ('ocultar' in d) { cambiar(l => l.ocultar = !l.ocultar); pintar(false); }
  else if ('reset' in d) { cambiar(l => l.leidas = {}); pintar(false); avisar('Todo vuelve a estar pendiente'); }
  else if ('qc' in d) { qc = d.qc; pintar(false); } else if ('qn' in d) { qn = d.qn; pintar(false); }
});
let sessionPrev = false; addEventListener('hashchange', () => sessionPrev = true, { once: true });
document.addEventListener('input', ev => { if (ev.target.id === 'q') { q = ev.target.value; $('#res').innerHTML = resultados(); } });
document.addEventListener('keydown', ev => { if (ev.key === '/' && !/INPUT|TEXTAREA/.test(ev.target.tagName) && !ev.metaKey && !ev.ctrlKey) { ev.preventDefault(); location.hash = 'buscar'; } });

/* ---------- datos ---------- */
const canon = v => JSON.stringify(v, (_, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x);
const meter = (m, s) => s.docs.forEach(d => m.set(d.id, { ...d.data(), id: d.id }));
const pedidas = new Set();
const traer = async id => { if (!db || pedidas.has(id) || !/^[a-z0-9-]+$/.test(id)) return; pedidas.add(id); try { const s = await db.doc('noticias/' + id).get(); if (s.exists) { D.no.set(id, { ...s.data(), id }); repintar(); } else if (ruta === 'n-' + id || location.hash === '#n-' + id) $('#contenido').innerHTML = V.nada('Esta noticia no existe.'); } catch {} };
const faltan = x => { if (x) [...(x.noticias || []), ...(x.ranking || []).map(r => r.id)].forEach(i => D.no.has(i) || traer(i)); };
let pidiendo = false;
const todo = async () => { if (!db || D.todo || pidiendo) return; pidiendo = true; try { const [a, b] = await Promise.all([db.collection('noticias').orderBy('tocada', 'desc').limit(1000).get(), db.collection('ediciones').orderBy('fecha', 'desc').limit(366).get()]); meter(D.no, a); meter(D.ed, b); D.todo = true; repintar(); } catch {} pidiendo = false; };
const visita = () => { const a = Date.now(), v = lec.visita || {}; if (v.actual && a - v.actual > 18e5) { previa = v.actual; cambiar(l => l.visita = { previa: v.actual, actual: a }); } else { previa = v.previa || 0; cambiar(l => l.visita = { previa: v.previa || 0, actual: a }); } };
const fallo = t => { if (!D.listo) { D.error = t; $('#cargando p') && ($('#cargando p').textContent = t); } };
const arrancar = async st => {
  if (st?.q) q = st.q;
  const lento = setTimeout(() => fallo('Está tardando más de lo normal. Comprueba la conexión; la edición aparecerá en cuanto llegue.'), 10000);
  db = await window.claude?.use?.('db') ?? null;
  if (!db) { clearTimeout(lento); fallo(WEB ? 'No se ha podido abrir la revista. Comprueba la conexión y vuelve a entrar.' : 'No se puede abrir la revista en esta vista. Ábrela con tu sesión de Claude iniciada.'); return; }
  const espera = { ed: 1, no: 1, fo: 1 };
  const listo = k => { delete espera[k]; if (!Object.keys(espera).length && !D.listo) { D.listo = true; clearTimeout(lento); faltan(edActual()); pintar(true); } else if (D.listo) repintar(); };
  const err = k => () => { clearTimeout(lento); fallo('No se ha podido leer la edición. Vuelve a abrir la revista en un momento.'); };
  db.collection('ediciones').orderBy('fecha', 'desc').limit(3).onSnapshot(s => { if (s.empty && s.metadata.fromCache) return; meter(D.ed, s); if (D.listo) faltan(edActual()); listo('ed'); }, err('ed'));
  db.collection('noticias').orderBy('tocada', 'desc').limit(45).onSnapshot(s => { if (s.empty && s.metadata.fromCache) return; meter(D.no, s); listo('no'); }, err('no'));
  db.collection('fotos').limit(400).onSnapshot(s => { if (s.empty && s.metadata.fromCache) return; meter(D.fo, s); listo('fo'); }, () => listo('fo'));
  db.collection('radar').limit(200).onSnapshot(s => { D.ra = new Map(); meter(D.ra, s); if (D.listo) repintar(); }, () => {});
  db.collection('empresas').limit(80).onSnapshot(s => { meter(D.em, s); if (D.listo) repintar(); }, () => {});
  db.doc('sistema/estado').onSnapshot(s => { D.sis = s.exists ? s.data() : null; if (D.listo) repintar(); }, () => {});
  const us = await window.claude.use('user'), id = us && await us.id();
  if (!id) { visita(); return; }
  refLec = db.doc('data/users/' + id + '/lector');
  let primera = true;
  refLec.onSnapshot(s => {
    if (s.metadata.fromCache || s.metadata.hasPendingWrites) return;
    if (primera) { primera = false; if (s.exists) lec = { ...lec, ...JSON.parse(JSON.stringify(s.data())) }; cola.forEach(f => f(lec)); cola = []; remoto = true; visita(); tema(); if (D.listo) repintar(); }
    else if (s.exists && !guardando && !pendiente) { const n = s.data(); if (canon(n) !== canon(lec)) { lec = { ...lec, ...JSON.parse(JSON.stringify(n)) }; tema(); if (!ruta.startsWith('n-')) repintar(); } }
  }, () => { visita(); });
};
window.claude?.hot?.snapshot?.(() => ({ q }));
window.claude?.hot?.ready ? window.claude.hot.ready(arrancar) : arrancar(window.claude?.hot?.data ?? {});
}
