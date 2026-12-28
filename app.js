/* Tech Magazine · la revista. Lee la base de datos que rellena la redacción y guarda lo que hace el lector. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const e = v => String(v ?? '').replace(/(\d) (?=[%$€])/g, '$1\u00a0').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const url = u => /^https:\/\//.test(u || '') ? e(u) : '#portada';
const CAT = { ia: 'Inteligencia artificial', informatica: 'Informática y tecnología', cripto: 'Bitcoin y criptomonedas', economia: 'Economía digital', ciencia: 'Ciencia e innovación', herramientas: 'Aplicaciones y herramientas' };
const NIV = { imprescindible: ['Imprescindible', 4], 'muy-importante': ['Muy importante', 3], interesante: ['Interesante', 2], secundaria: ['Secundaria', 1] };
const CRIT = { mundial: ['Importancia mundial', 20], tecnologica: ['Relevancia tecnológica', 15], novedad: ['Novedad', 10], economico: ['Impacto económico', 15], empresarial: ['Impacto empresarial', 10], futuro: ['Repercusión futura', 15], fiabilidad: ['Fiabilidad de las fuentes', 10], interes: ['Interés para el lector', 5] };
const EST = { confirmado: 'Confirmado', 'segun-fuentes': 'Según fuentes', 'una-fuente': 'Una sola fuente', prevision: 'Previsión' };
const ESTX = { confirmado: 'Lo respaldan la fuente original o varios medios independientes.', 'segun-fuentes': '', 'una-fuente': '', prevision: '' };
const CERT = { confirmado: 'Confirmado', previsto: 'Previsto', 'sin-confirmar': 'Sin confirmar' };
const DEFEMP = ['openai', 'nvidia', 'google', 'microsoft', 'apple', 'anthropic', 'tesla'];
const FL = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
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
let db = null, refLec = null, remoto = false, cola = [], q = '', qc = '', qn = '', scrollPortada = 0, ruta = '', previa = 0;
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
const sen = nivel => { const [t, k] = NIV[nivel] || NIV.secundaria; return `<span class="niv"><span class="sen" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i class="${i <= k ? 'on' : ''}"></i>`).join('')}</span>${t}</span>`; };
const onda = id => { let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; const f = 1.4 + h % 5 * .5; let s = ''; for (let k = 0; k < 9; k++) { let d = ''; for (let x = 0; x <= 400; x += 4) d += `${x ? 'L' : 'M'}${x} ${(125 + (k - 4) * 21 + Math.sin(x / 400 * 6.28 * f + k * .5) * (30 - Math.abs(k - 4) * 5)).toFixed(1)}`; s += `<path d="${d}" stroke="${k === 4 ? 'var(--rojo)' : 'currentColor'}" stroke-width="${k === 4 ? 6 : 2}" opacity="${k === 4 ? 1 : .35}"/>`; } return `<svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`; };
const foto = (id, semilla, prisa) => { const f = D.fo.get(id); return `<div class="foto">${f && /^[a-f0-9]{16,64}$/.test(f.asset) ? `<img src="fotos/${f.asset}.jpg" alt="${e(f.alt)}" ${prisa ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">` : onda(semilla)}</div>`; };
const credito = id => { const f = D.fo.get(id); return f ? `<figcaption>${e(f.pie)}. Foto de archivo: <a href="${url(f.origen)}">${e(f.autor)}</a>, ${e(f.licencia)}.</figcaption>` : `<figcaption>Ilustración de Tech Magazine.</figcaption>`; };
const marcas = n => (actualizada(n) ? '<span class="chapa b">Actualizada</span>' : !leida(n) && nueva(n) ? '<span class="chapa">Nueva</span>' : '');
const cuando = n => { const p = n.publicada || {}; return p.fecha ? corta(p.fecha) + (p.hora ? `, ${e(p.hora)}` : '') : ''; };
const meta = (n, cat = true) => `<div class="meta">${sen(n.nivel)}${cat ? `<span>${e(CAT[n.categoria])}</span>` : ''}<span>${cuando(n)}</span>${marcas(n)}</div>`;
const tarjeta = n => `<a class="tar" href="#n-${e(n.id)}">${foto(n.foto, n.id)}<div>${meta(n, false)}<h3>${e(n.titular)}</h3><p>${e(n.entradilla)}</p></div></a>`;
const fila = n => `<li><a href="#n-${e(n.id)}" class="${leida(n) ? 'leida' : ''}">${meta(n)}<h3>${e(n.titular)}</h3><p>${e(n.entradilla)}</p></a></li>`;
const edActual = () => [...D.ed.values()].sort(porFecha)[0];
const deEd = ed => (ed.noticias || []).map(i => D.no.get(i)).filter(Boolean);
const orden = () => [...lec.favoritas.filter(c => CAT[c]), ...Object.keys(CAT).filter(c => !lec.favoritas.includes(c))];
const enlaces = f => (f || []).map(x => `<a href="${url(x.url)}">${e(x.medio)}</a>`).join(', ');
const agendaLi = r => `<li><div><div class="cu">${r.orden === hoy() ? 'Hoy, ' + e(/\d\d:\d\d/.exec(r.cuando)?.[0] || r.cuando) : e(r.cuando)}</div><span class="cert ${e(r.certeza)}">${CERT[r.certeza] || ''}</span></div><div><h3>${e(r.titulo)}</h3><p>${e(r.que)}</p><p><b>Por qué importa.</b> ${e(r.porque)}</p><p class="fu">Fuentes: ${enlaces(r.fuentes)}</p></div></li>`;
const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0, porFecha = (a, b) => cmp(b.fecha, a.fecha);
const clave = r => r.orden + (/\d\d:\d\d/.exec(r.cuando)?.[0] || '99'), agenda = () => { const h = hoy(); return [...D.ra.values()].filter(r => r.orden >= h).sort((a, b) => cmp(clave(a), clave(b))); };
const novLi = v => { const n = v.noticia && D.no.get(v.noticia); return `<li><time datetime="${e(v.fecha)}">${corta(v.fecha)}</time><span>${v.noticia && n ? `<a href="#n-${e(v.noticia)}">${e(v.t)}</a>` : v.url ? `${e(v.t)} <small><a href="${url(v.url)}">${e(v.medio || 'Fuente')}</a></small>` : e(v.t)}</span></li>`; };
const pie = () => { const s = D.sis || {}; return `<footer><div class="ancho"><p>Tech Magazine es una revista personal que redacta una IA: Claude, de Anthropic. Contrasta y resume, pero puede equivocarse; cada noticia enlaza sus fuentes para que puedas comprobarla. Lo que cuenta sobre mercados es información, no asesoramiento.</p><p>${s.ultima ? `Última revisión de la redacción: ${e(FDH.format(new Date(s.ultima)))}. ` : ''}${e(s.mensaje || '')} <a href="#archivo">Ediciones anteriores</a> · <a href="#ajustes">Ajustes</a></p></div></footer>`; };

/* ---------- vistas ---------- */
const V = {};
V.edicion = (ed, archivo) => {
  if (!ed) return `<div class="cargando"><p>${D.error || 'Todavía no hay ninguna edición publicada.'}</p></div>`;
  const ns = deEd(ed), pend = ns.filter(n => !leida(n)), ocultar = lec.ocultar && !archivo;
  const pri = D.no.get(ed.portada) || ns[0];
  const ap = ocultar && pri && leida(pri) ? (pend[0] || null) : pri;
  const nuevas = archivo ? [] : ns.filter(n => !leida(n) && nueva(n));
  const imp = (ed.imprescindibles || []).map(i => D.no.get(i)).filter(Boolean);
  const impO = ocultar ? [...imp.filter(n => !leida(n)), ...imp.filter(leida)] : imp;
  const mm = imp.filter(n => !leida(n)).reduce((a, n) => a + mins(n), 0);
  const ant = [...D.ed.values()].filter(x => x.fecha < ed.fecha).sort(porFecha)[0];
  const mov = r => { if (!ant) return ''; const a = (ant.ranking || []).find(x => x.id === r.id); return `<small>${!a ? 'Entra hoy' : a.puesto === r.puesto ? `Se mantiene en el ${r.puesto}` : a.puesto > r.puesto ? `Sube desde el ${a.puesto}` : `Baja desde el ${a.puesto}`}</small>`; };
  const an = ed.analisis, viejo = !archivo && ed.fecha < hoy();
  let h = `<div class="ancho"><div class="fecha"><strong>${larga(ed.fecha)}</strong><span>Edición ${e(ed.numero)}</span><span>Actualizada a las ${hora(ed.actualizada)}</span>${viejo ? '<span>La edición de hoy aún se está preparando.</span>' : ''}${archivo ? '<span><a href="#portada" style="text-decoration:underline">Ir a la edición de hoy</a></span>' : ''}</div>
  ${(ed.indicadores || []).length ? `<div class="cinta" tabindex="0" role="region" aria-label="Indicadores">${ed.indicadores.map(i => `<a href="${url(i.url)}"><b>${e(i.v)}</b>${e(i.c)}<small>${e(i.n)} · ${e(i.nota)}</small></a>`).join('')}</div>` : ''}</div>`;
  if (nuevas.length && nuevas.length < ns.length) h += `<div class="novedad"><div class="ancho">${nuevas.length === 1 ? 'Una noticia nueva o actualizada' : `${nuevas.length} noticias nuevas o actualizadas`} desde tu última visita.</div></div>`;
  h += ap ? `<div><a class="apertura" href="#n-${e(ap.id)}">${foto(ap.foto, ap.id, true)}<div class="losa"><div class="int-l">${meta(ap)}<h1>${e(ap.titular)}</h1><p>${e(ap.entradilla)}</p></div></div></a></div>`
    : `<div class="ancho" style="padding-top:24px"><div class="vacio"><b>Estás al día</b>Has leído las ${ns.length} noticias de esta edición. Si hay novedades importantes, aparecerán aquí. Mientras tanto, puedes ver <a href="#agenda" style="text-decoration:underline">lo que viene</a>.</div></div>`;
  h += `<div class="ancho"><p class="carta">${e(ed.carta)}</p></div>`;
  h += `<section><div class="ancho"><div class="tit"><h2>Lo imprescindible de hoy</h2><p>${imp.length} noticias${mm ? `, ${mm} minutos de lectura` : ', todas leídas'}</p></div><ol class="impre">${impO.map(n => `<li class="${leida(n) ? 'leida' : ''}"><a href="#n-${e(n.id)}"><h3>${e(n.titular)}</h3><p>${e(n.entradilla)}</p>${foto(n.foto, n.id)}<div class="meta">${leida(n) ? '<span>Leída</span>' : sen(n.nivel)}<span>${mins(n)} min</span>${marcas(n)}</div></a></li>`).join('')}</ol></div></section>`;
  h += `<section class="noche"><div class="ancho"><div class="tit"><h2>Las diez del mundo tecnológico</h2><p>Ordenadas por importancia, no por visitas</p></div><ol class="rank">${(ed.ranking || []).map(r => { const n = D.no.get(r.id); return n ? `<li><a href="#n-${e(r.id)}"><span class="n">${e(r.puesto)}</span><div><h3>${e(n.titular)}</h3><p>${e(r.motivo)}</p>${mov(r)}</div></a></li>` : ''; }).join('')}</ol></div></section>`;
  if (an) h += `<section><div class="ancho"><a class="gran" href="#analisis-${e(ed.fecha)}">${foto(an.foto, 'a' + ed.fecha)}<div class="txt"><div class="meta"><span class="niv">El análisis del día</span></div><h2>${e(an.titulo)}</h2><p>${e(an.entradilla)}</p><span class="mas">Leer el análisis</span></div></a></div></section>`;
  const vacias = [];
  h += '<div class="bloques">' + orden().map(c => {
    const t = ns.filter(n => n.categoria === c).sort((a, b) => (a === ap) - (b === ap)), v = ocultar ? t.filter(n => !leida(n)) : t, l = ocultar ? t.filter(leida) : [];
    if (!t.length) { if (c !== 'herramientas') vacias.push(CAT[c]); return ''; }
    return `<section class="bloque" ><div class="ancho"><div class="tit"><h2>${CAT[c]}</h2><a href="#seccion-${c}">Ver toda la sección</a></div>${v.length ? `<div class="rej ${v.length === 1 ? 'uno' : v.length === 3 ? 'tres' : ''}">${v.map(tarjeta).join('')}</div>` : ''}${l.length ? `<div class="yalei">Ya leídas${l.map(n => `<a href="#n-${e(n.id)}">${e(n.titular)}</a>`).join('')}</div>` : ''}</div></section>`;
  }).join('') + '</div>';
  if (vacias.length) h += `<div class="ancho"><p class="cierre">Hoy no hay noticias que merezcan sitio en ${vacias.join(' ni en ')}. Preferimos dejarlo vacío a rellenarlo.</p></div>`;
  if ((ed.descubrimientos || []).length) h += `<section class="bloque" id="descubrimientos"><div class="ancho"><div class="tit"><h2>Descubrimientos y oportunidades</h2><p>Qué hacen, para qué sirven y qué vigilar</p></div>${V.desc(ed.descubrimientos)}</div></section>`;
  if (!archivo) {
    const ag = agenda().slice(0, 4), sg = lec.empresas.map(i => D.em.get(i)).filter(Boolean);
    if (ag.length) h += `<section class="bloque"><div class="ancho"><div class="tit"><h2>Lo que viene</h2><a href="#agenda">Ver toda la agenda</a></div><ul class="agenda">${ag.map(agendaLi).join('')}</ul></div></section>`;
    if (sg.length) { const nv = sg.flatMap(c => (c.novedades || []).map(v => ({ ...v, c: c.nombre }))).sort(porFecha); const vis = new Set(), r = nv.filter(v => { const k = v.c; if (vis.has(k)) return false; vis.add(k); return true; });
      h += `<section class="bloque"><div class="ancho"><div class="tit"><h2>Las empresas que sigues</h2><a href="#empresas">Ver y elegir empresas</a></div><ul class="nov">${r.map(v => novLi({ ...v, t: `${v.c}. ${v.t}` })).join('')}</ul></div></section>`; }
  }
  const c = ed.cierre || {};
  h += `<section class="bloque"><div class="ancho cierre"><details><summary>Qué se quedó fuera y por qué</summary><ul>${(c.descartadas || []).map(x => `<li><b>${e(x.t)}.</b> ${e(x.m)}</li>`).join('')}</ul></details><details><summary>Cómo se hizo esta edición</summary><ul><li><b>Fuentes consultadas.</b> ${e((c.fuentes || []).join(', '))}.</li>${(c.fallos || []).map(x => `<li><b>${e(x.medio)}.</b> ${e(x.que)}</li>`).join('')}<li><b>Puntuación.</b> Cada noticia suma de 0 a 100 puntos en ocho criterios. Desde 85 es imprescindible; desde 70, muy importante; desde 55, interesante. El desglose está al final de cada noticia.</li></ul></details></div></section>`;
  return h + pie();
};
V.desc = l => `<ul class="desc">${l.map(x => `<li><div class="meta"><span>${e(x.tipo)}</span><span>${e(x.precio)}</span></div><h3>${e(x.nombre)}</h3><p class="que">${e(x.que)}</p><dl><div><dt>Para qué</dt><dd>${e(x.para)}</dd></div><div><dt>A favor</dt><dd>${e(x.ventajas)}</dd></div><div><dt>Ojo</dt><dd>${e(x.ojo)}</dd></div></dl><div class="pie"><a href="${url(x.url)}">${x.tipo === 'Oportunidad' ? 'Empezar aquí' : 'Probarlo'}</a><span>${e(x.dato)}</span></div></li>`).join('')}</ul>`;
const ICO = { g: '<svg class="r" viewBox="0 0 24 24"><path d="M6 4h12v16l-6-4.5L6 20z"/></svg>', c: '<svg viewBox="0 0 24 24"><path d="M12 15V4M8 7.5 12 3.5l4 4M5 12v8h14v-8"/></svg>', l: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>', v: '<svg viewBox="0 0 24 24"><path d="M14.5 5 8 12l6.5 7"/></svg>' };
const ps = a => (a || []).map(p => `<p>${e(p)}</p>`).join('');
const fuentes = f => `<ul class="fuentes" style="margin-top:12px">${f.map(x => `<li><a href="${url(x.url)}"><b>${e(x.medio)}${x.tipo === 'original' ? ' · fuente original' : x.tipo === 'oficial' ? ' · documento oficial' : ''}</b><span>${e(x.titulo || x.t)}${x.fecha ? ` · ${corta(x.fecha)}` : ''}</span></a></li>`).join('')}</ul>`;
V.noticia = n => {
  const ed = edActual(), li = ed ? [...new Set([...(ed.imprescindibles || []), ...(ed.noticias || [])])] : [];
  const sig = li.slice(li.indexOf(n.id) + 1).concat(li).map(i => D.no.get(i)).find(x => x && x.id !== n.id && !leida(x));
  const p = n.publicada || {}, txt = `${n.titular}\n\n${n.entradilla}\n\n${n.fuentes?.[0]?.url || ''}`, k = (n.datos || []).length;
  return `<article><div class="art"><a class="volver" href="#portada" data-volver>${ICO.v}Volver</a><div class="meta">${sen(n.nivel)}<a href="#seccion-${e(n.categoria)}" style="text-decoration:underline;text-underline-offset:3px">${e(CAT[n.categoria])}</a><span>${mins(n)} min</span></div><h1 tabindex="-1">${e(n.titular)}</h1><p class="ent">${e(n.entradilla)}</p>
  <div class="datos-pub"><span><b>${p.fecha ? corta(p.fecha) + ' ' + p.fecha.slice(0, 4) : ''}${p.hora ? `, ${e(p.hora)}` : ''}</b> ${p.hora ? `(hora peninsular, según ${e(p.segun)})` : '(la fuente no indica la hora)'}</span><span><b>${EST[n.estado] || ''}.</b> ${e(n.estadoNota || ESTX[n.estado])}</span></div>
  <div class="acc"><button class="bot" data-guardar="${e(n.id)}" aria-pressed="${!!lec.guardadas[n.id]}">${ICO.g}<span>${lec.guardadas[n.id] ? 'Guardada' : 'Guardar'}</span></button><button class="bot" data-comp aria-expanded="false">${ICO.c}Compartir</button><button class="bot" data-leida="${e(n.id)}" aria-pressed="${!!leida(n)}">${ICO.l}<span>Leída</span></button></div>
  <div class="comp" hidden><a class="bot" href="https://wa.me/?text=${encodeURIComponent(txt)}">WhatsApp</a><a class="bot" href="https://t.me/share/url?url=${encodeURIComponent(n.fuentes?.[0]?.url || '')}&text=${encodeURIComponent(n.titular)}">Telegram</a><button class="bot" data-copiar="${e(txt)}">Copiar titular, resumen y enlace</button></div></div>
  <figure class="portada-art">${foto(n.foto, n.id, true)}${credito(n.foto)}</figure>
  <div class="art txt-l">${(n.actualizaciones || []).map(a => `<div class="act"><b>Actualización, ${corta(a.fecha)}${a.hora ? `, ${e(a.hora)}` : ''}</b><p style="font-size:17px;margin-top:5px">${e(a.t)}</p></div>`).join('')}
  <p class="res" ${(n.actualizaciones || []).length ? 'style="margin-top:22px"' : ''}>${e(n.resumen)}</p>
  ${k ? `<dl class="cifras c${k === 3 ? 3 : k === 4 ? 4 : 2}">${n.datos.map(d => `<div><dt>${e(d.v)}</dt><dd>${e(d.t)}</dd></div>`).join('')}</dl>` : ''}
  <h2>Qué ha pasado</h2>${ps(n.que)}<h2>Por qué ocurre</h2>${ps(n.contexto)}
  <h2>Quién está implicado</h2><ul class="quien">${(n.implicados || []).map(x => `<li><b>${e(x.n.replace(/\.$/, ''))}.</b> ${e(may(x.r).replace(/\.$/, ''))}.</li>`).join('')}</ul>
  <h2>Qué puede cambiar</h2><ul class="pun">${(n.consecuencias || []).map(x => `<li>${e(x)}</li>`).join('')}</ul>
  <h2>Qué mirar a partir de ahora</h2><ul class="pun">${(n.siguiente || []).map(x => `<li>${e(x)}</li>`).join('')}</ul>
  <div class="opin"><h2>El análisis de Tech Magazine</h2><small>Esto es opinión, no información.</small>${ps(n.analisis)}</div>
  <h2>Fuentes</h2>${fuentes(n.fuentes || [])}
  <details><summary>Por qué tiene ${e(n.puntuacion)} puntos</summary><ul class="crit">${Object.entries(CRIT).map(([c, [t, m]]) => { const v = +(n.puntos || {})[c] || 0; return `<li><span>${t}</span><i><b style="width:${Math.min(100, v / m * 100)}%"></b></i><span>${v} de ${m}</span></li>`; }).join('')}</ul></details>
  ${sig ? `<a class="sig" href="#n-${e(sig.id)}"><small>Siguiente noticia · ${mins(sig)} min</small><h3>${e(sig.titular)}</h3></a>` : `<a class="sig" href="#portada"><small>No te queda nada pendiente</small><h3>Volver a la portada</h3></a>`}</div></article>${pie()}`;
};
V.analisis = ed => { const a = ed?.analisis; if (!a) return V.nada('Este análisis no está disponible.'); return `<article><div class="art"><a class="volver" href="#portada" data-volver>${ICO.v}Volver</a><div class="meta"><span class="niv">El análisis del día</span><span>${corta(ed.fecha)}</span></div><h1 tabindex="-1">${e(a.titulo)}</h1><p class="ent">${e(a.entradilla)}</p></div><figure class="portada-art">${foto(a.foto, 'a' + ed.fecha, true)}${credito(a.foto)}</figure><div class="art txt-l">
  <h2 style="margin-top:8px">Los hechos</h2><ul class="pun">${a.hechos.map(h => `<li>${e(h.t)} <a href="${url(h.url)}" style="font:500 15px var(--t);color:var(--gris);text-decoration:underline;text-underline-offset:3px">${e(h.medio)}</a></li>`).join('')}</ul>
  <div class="opin larga"><h2>Nuestra lectura</h2><small>A partir de aquí hay interpretación: razonada, pero nuestra.</small>${a.bloques.map(b => `<h3>${e(b.h)}</h3>${ps(b.p)}`).join('')}</div>
  <h2>Qué puede pasar</h2><ul class="esc">${a.escenarios.map(s => `<li><h3>${e(s.nombre)}</h3><small>${e(s.prob)}</small><p>${e(s.t)}</p><p><b>Señal a vigilar.</b> ${e(s.senal)}</p></li>`).join('')}</ul>
  <h2>Lo que no sabemos</h2><ul class="pun">${a.dudas.map(x => `<li>${e(x)}</li>`).join('')}</ul>
  ${(a.practica || []).length ? `<h2>Qué puedes hacer tú</h2><ul class="pun">${a.practica.map(x => `<li>${e(x)}</li>`).join('')}</ul>` : ''}
  <a class="sig" href="#portada"><small>Has terminado el análisis</small><h3>Volver a la portada</h3></a></div></article>${pie()}`; };
V.nada = t => `<div class="ancho pag"><div class="vacio"><b>${e(t)}</b><a href="#portada" style="text-decoration:underline">Volver a la portada</a></div></div>`;
const pagina = (t, intro, cuerpo) => `<div class="ancho pag"><h1 tabindex="-1">${t}</h1>${intro ? `<p class="intro">${intro}</p>` : ''}${cuerpo}</div>${pie()}`;
const todas = () => [...D.no.values()].sort((a, b) => cmp(b.edicion, a.edicion) || b.puntuacion - a.puntuacion);
V.secciones = () => pagina('Secciones', 'Marca tus favoritas y saldrán primero en la portada.', Object.entries(CAT).map(([c, t]) => { const l = todas().filter(n => n.categoria === c), f = lec.favoritas.includes(c); return `<div class="op"><a href="#seccion-${c}" style="flex:1"><b style="font-size:23px;letter-spacing:-.02em">${t}</b><p>${l[0] ? e(l[0].titular) : c === 'herramientas' ? 'Herramientas, proyectos y oportunidades' : 'Aún sin noticias'}</p></a><button class="ficha" data-fav="${c}" aria-pressed="${f}">${f ? 'Favorita' : 'Marcar'}</button></div>`; }).join(''));
V.seccion = c => { const l = todas().filter(n => n.categoria === c), eds = [...new Set(l.map(n => n.edicion))]; const ds = c === 'herramientas' ? [...D.ed.values()].sort(porFecha).flatMap(x => x.descubrimientos || []) : [];
  return pagina(CAT[c], '', `${eds.map(f => `<h2 style="font-size:20px;margin:26px 0 14px;color:var(--gris)">${larga(f)}</h2><div class="rej">${l.filter(n => n.edicion === f).map(tarjeta).join('')}</div>`).join('')}${ds.length ? V.desc(ds) : ''}${!l.length && !ds.length ? '<div class="vacio"><b>Nada por ahora</b>Esta sección solo se llena cuando hay algo que merece la pena.</div>' : ''}`); };
V.empresas = () => { const t = [...D.em.entries()].sort((a, b) => (a[1].orden ?? 99) - (b[1].orden ?? 99)), s = t.filter(([i]) => lec.empresas.includes(i));
  return pagina('Empresas', 'Toca una empresa para seguirla o dejar de seguirla. Aquí tienes reunidas sus novedades.', `<div class="fichas" style="margin-bottom:30px">${t.map(([i, c]) => `<button class="ficha" data-emp="${e(i)}" aria-pressed="${lec.empresas.includes(i)}">${e(c.nombre)}</button>`).join('')}</div>${s.map(([i, c]) => `<div class="emp"><div><h3>${e(c.nombre)}</h3><p class="mo">${e(c.momento)}</p></div><ul class="nov">${(c.novedades || []).map(novLi).join('') || '<li><span></span><span>Sin novedades recientes.</span></li>'}</ul></div>`).join('') || '<div class="vacio"><b>No sigues a ninguna empresa</b>Elige alguna arriba.</div>'}`); };
V.agenda = () => { const a = agenda(); return pagina('Lo que viene', 'Tecnologías, lanzamientos y citas que pueden importar en los próximos meses. El círculo lleno está confirmado; el medio, previsto; el vacío, sin confirmar. Las horas son peninsulares.', a.length ? `<ul class="agenda">${a.map(agendaLi).join('')}</ul>` : '<div class="vacio"><b>Agenda vacía</b>No hay citas próximas.</div>'); };
V.guardadas = () => { const l = Object.entries(lec.guardadas).sort((a, b) => b[1] - a[1]).map(([i]) => D.no.get(i)).filter(Boolean); return pagina('Guardadas', '', l.length ? `<ul class="res-l">${l.map(fila).join('')}</ul>` : '<div class="vacio"><b>Aún no has guardado nada</b>Pulsa «Guardar» en cualquier noticia y la tendrás aquí.</div>'); };
V.archivo = () => { const l = [...D.ed.values()].sort(porFecha); return pagina('Archivo', 'Todas las ediciones, de la más reciente a la primera.', `<ul class="edi">${l.map(x => { const n = D.no.get(x.portada); return `<li><a href="#edicion-${e(x.fecha)}"><span class="d">${+x.fecha.slice(8)}<small>${e(new Intl.DateTimeFormat('es-ES', { month: 'long', timeZone: 'UTC' }).format(dia(x.fecha)))} ${x.fecha.slice(0, 4)}</small></span><div><h3>${e(n?.titular || x.analisis?.titulo || 'Edición ' + x.numero)}</h3><p>${(x.noticias || []).length} noticias. Análisis: ${e(x.analisis?.titulo || '')}</p></div></a></li>`; }).join('')}</ul>`); };
V.ajustes = () => pagina('Ajustes', '', `<div class="op"><div><b>Aspecto</b><p>Por defecto sigue el de tu dispositivo.</p></div><div class="fichas">${[['', 'Auto'], ['claro', 'Claro'], ['oscuro', 'Oscuro']].map(([v, t]) => `<button class="ficha" data-tema="${v}" aria-pressed="${(lec.tema || '') === v}">${t}</button>`).join('')}</div></div>
  <div class="op"><div><b id="l-oc">Apartar lo que ya he leído</b><p>Las noticias leídas dejan su sitio a las pendientes y solo vuelven si hay novedades importantes.</p></div><button class="int" role="switch" aria-labelledby="l-oc" aria-checked="${!!lec.ocultar}" data-ocultar></button></div>
  <div class="op"><div><b>Lecturas</b><p>Leídas: ${Object.keys(lec.leidas).length}. Guardadas: ${Object.keys(lec.guardadas).length}.</p></div><button class="ficha" data-reset>Marcar todo como no leído</button></div>
  <div class="op"><div><b>Secciones favoritas</b><p>${lec.favoritas.length ? lec.favoritas.map(c => CAT[c]).join(', ') : 'Ninguna todavía'}.</p></div><a class="ficha" href="#secciones">Elegir</a></div>
  <div class="op"><div><b>Estado de la redacción</b><p>${D.sis ? `${e(D.sis.mensaje || '')} Última revisión: ${D.sis.ultima ? e(FDH.format(new Date(D.sis.ultima))) : 'sin datos'}.` : 'Sin datos.'}</p>${(D.sis?.historial || []).slice(0, 6).map(x => `<p>${e(FDH.format(new Date(x.hora)))}: ${e(x.t)}</p>`).join('')}</div></div>
  <div class="op"><div><b>Dónde se guarda</b><p>${remoto ? 'Tus lecturas y ajustes están en la base de datos de la revista, solo para ti, y se sincronizan entre dispositivos.' : 'Ahora mismo solo se guardan en este dispositivo.'}</p></div></div>`);
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const resultados = () => { const w = norm(q).split(/\s+/).filter(Boolean); const l = todas().filter(n => (!qc || n.categoria === qc) && (!qn || n.nivel === qn) && w.every(x => (n._t ??= norm(TX(n) + ' ' + (n.implicados || []).map(i => i.n).join(' ') + ' ' + (n.fuentes || []).map(f => f.medio).join(' ') + ' ' + (n.empresas || []).join(' '))).includes(x)));
  return `<p class="meta" style="margin:8px 0 14px">${l.length === 1 ? 'Una noticia' : `${l.length} noticias`}${D.todo ? '' : ', cargando el archivo…'}</p>${l.length ? `<ul class="res-l">${l.slice(0, 80).map(fila).join('')}</ul>` : '<div class="vacio"><b>Sin resultados</b>Prueba con menos palabras o quita algún filtro.</div>'}`; };
V.buscar = () => pagina('Buscar', '', `<div class="caja"><input id="q" type="search" placeholder="Nvidia, cifrado, batería…" aria-label="Buscar noticias" autocomplete="off" value="${e(q)}"></div><div class="filtros" role="group" aria-label="Sección">${[['', 'Todo'], ...Object.entries(CAT)].map(([c, t]) => `<button class="ficha" data-qc="${c}" aria-pressed="${qc === c}">${t}</button>`).join('')}</div><div class="filtros" role="group" aria-label="Importancia">${[['', 'Cualquier importancia'], ...Object.entries(NIV).map(([k, [t]]) => [k, t])].map(([c, t]) => `<button class="ficha" data-qn="${c}" aria-pressed="${qn === c}">${t}</button>`).join('')}</div><div id="res">${resultados()}</div>`);

/* ---------- rutas ---------- */
let tLeer;
const pintar = nuevaRuta => {
  if (!D.listo) return;
  const h = decodeURIComponent(location.hash.slice(1)) || 'portada', m = $('#contenido');
  if (nuevaRuta && ruta === 'portada' && h !== 'portada') scrollPortada = scrollY;
  const foco = document.activeElement?.id === 'q' && !nuevaRuta;
  if (foco) { $('#res').innerHTML = resultados(); return; }
  let v, act = h.split('-')[0], tit = 'Tech Magazine'; clearTimeout(tLeer);
  if (h.startsWith('n-')) { const n = D.no.get(h.slice(2)); act = 'portada';
    if (n) { v = V.noticia(n); tit = n.titular; if (nuevaRuta) tLeer = setTimeout(() => { if (!leida(n)) { cambiar(l => l.leidas[n.id] = n.rev || 1); const b = $('[data-leida]'); if (b) { b.setAttribute('aria-pressed', 'true'); } } }, 9000); }
    else { v = V.nada('Buscando esta noticia…'); traer(h.slice(2)); } }
  else if (h.startsWith('analisis-')) { v = V.analisis(D.ed.get(h.slice(9))); act = 'portada'; }
  else if (h.startsWith('edicion-')) { const x = D.ed.get(h.slice(8)); faltan(x); v = x ? V.edicion(x, x !== edActual()) : V.nada('No encontramos esa edición.'); act = 'archivo'; }
  else if (h.startsWith('seccion-') && CAT[h.slice(8)]) { v = V.seccion(h.slice(8)); act = 'secciones'; todo(); }
  else if (['secciones', 'empresas', 'agenda', 'guardadas', 'archivo', 'ajustes', 'buscar'].includes(h)) { v = V[h](); if (['buscar', 'archivo', 'guardadas'].includes(h)) todo(); }
  else { v = V.edicion(edActual()); act = 'portada'; }
  const y = scrollY; m.innerHTML = v; document.title = tit;
  $$('.principal a,.pestanas a').forEach(a => a.getAttribute('href') === '#' + act ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (nuevaRuta) { scrollTo(0, h === 'portada' ? scrollPortada : 0); if (h === 'buscar') $('#q')?.focus(); else if (ruta) ($('h1[tabindex]', m) || m).focus({ preventScroll: true }); } else scrollTo(0, y);
  ruta = h;
};
let tP; const repintar = () => { clearTimeout(tP); tP = setTimeout(() => pintar(false), 60); };
addEventListener('hashchange', () => pintar(true));

/* ---------- acciones ---------- */
const alternar = (l, k, v) => { const a = l[k]; l[k] = a.includes(v) ? a.filter(x => x !== v) : [...a, v]; };
document.addEventListener('click', async ev => {
  const t = ev.target.closest('button,a[data-volver]'); if (!t) return; const d = t.dataset;
  if ('volver' in d && ruta && history.length > 1 && sessionPrev) { ev.preventDefault(); history.back(); }
  else if (t.id === 'tema') { const osc = getComputedStyle(document.documentElement).colorScheme === 'dark' || (getComputedStyle(document.documentElement).colorScheme !== 'light' && matchMedia('(prefers-color-scheme:dark)').matches); cambiar(l => l.tema = osc ? 'claro' : 'oscuro'); tema(); if (ruta === 'ajustes') pintar(false); }
  else if (d.guardar) { const id = d.guardar, si = !lec.guardadas[id]; cambiar(l => { if (si) l.guardadas[id] = Date.now(); else delete l.guardadas[id]; }); t.setAttribute('aria-pressed', si); t.lastElementChild.textContent = si ? 'Guardada' : 'Guardar'; avisar(si ? 'Guardada' : 'Quitada de guardadas'); }
  else if (d.leida) { const n = D.no.get(d.leida), si = !leida(n); clearTimeout(tLeer); cambiar(l => { if (si) l.leidas[n.id] = n.rev || 1; else delete l.leidas[n.id]; }); t.setAttribute('aria-pressed', si); avisar(si ? 'Marcada como leída' : 'Vuelve a estar pendiente'); }
  else if ('comp' in d) { const c = $('.comp'); c.hidden = !c.hidden; t.setAttribute('aria-expanded', !c.hidden); }
  else if (d.copiar) { try { await navigator.clipboard.writeText(d.copiar); avisar('Copiado'); } catch { avisar('Tu navegador no ha dejado copiar'); } }
  else if (d.fav) { cambiar(l => alternar(l, 'favoritas', d.fav)); pintar(false); }
  else if (d.emp) { cambiar(l => alternar(l, 'empresas', d.emp)); pintar(false); }
  else if ('tema' in d && t.id !== 'tema') { cambiar(l => l.tema = d.tema); tema(); pintar(false); }
  else if ('ocultar' in d) { cambiar(l => l.ocultar = !l.ocultar); pintar(false); }
  else if ('reset' in d) { cambiar(l => l.leidas = {}); pintar(false); avisar('Todo como no leído'); }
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
  if (!db) { clearTimeout(lento); fallo('No se ha podido abrir la revista. Comprueba la conexión y vuelve a entrar.'); return; }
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
