/* ÁGILMENTE. Pantalla del diseñador de casas. La geometría y el dibujo están en plano.js; el envío y los precios, en app.js. */
{
const P = Plano, $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const svg = $('#lienzo'), mesa = $('.mesa'), vivo = $('.plano-vivo'), quieto = matchMedia('(prefers-reduced-motion: reduce)'), movil = matchMedia('(max-width:999px),(max-height:520px)'), vertical = matchMedia('(max-width:559px),(max-width:999px) and (min-height:521px)'), panel = $('#panel');   // movil: el plano ocupa toda la pantalla y lo demás flota; vertical: de pie
const g = Object.fromEntries('LHBCMESFT'.split('').map(k => [k, $('#g' + k)])), rayas = $('#rayas');
/* Abierto desde un proyecto pagado: disenar.html?proyecto#d1…~P…~K…  La clave se saca de la dirección apenas se lee. */
let proy = null; if (location.search === '?proyecto') { const h = /^#(d1[\w-]+)~(P[0-9A-F]{20})(?:~(K[0-9A-F]{20}))?$/.exec(location.hash); try { if (h) { sessionStorage.setItem('agilmente_proyecto', JSON.stringify({ p: h[2], k: h[3] || '' })); history.replaceState(null, '', '?proyecto#' + h[1]); } proy = JSON.parse(sessionStorage.getItem('agilmente_proyecto')); } catch (e) { if (h) proy = { p: h[2], k: h[3] || '' }; } }
const quien = () => ({ proyecto: proy.p, ...(proy.k ? { clave: proy.k } : {}) }), aProyecto = () => { location.href = `proyecto.html#${proy.p}${proy.k ? '.' + proy.k : ''}`; };
const GUARDA = 'agilmente_diseno', ENLACE = 'https://agilmente.org/disenar.html#d', m2 = v => v.toFixed(0), M = P.metros, tope = (v, a, b) => Math.max(a, Math.min(b, v)), coma = v => String(+v.toFixed(1)).replace('.', ',');
let S, V, G, N, gran, z, avisos = [], lejos = [];             // el diseño y lo que se deduce de él. lejos: cuántos avisos hay en las otras plantas
let paso = 1, sel = null, modo = null, tocado = false, hist = [], pos = -1;   // sel: { k:'c', id } cuarto, { k:'v', ... } vano, { k:'m', id, i } mueble, { k:'e', e, i } eje, { k:'n', i, j } columna. modo: 'p' o 'v' poniendo un vano, 'm' amoblando
let vista = { x: 0, y: 0, w: 1000, h: 1000 }, cw = 390, ch = 400, u = 2.5, u0 = 2.5, aMano = false, gesto = null, vuelo = 0;
const cuarto = id => S.c.find(r => r.id === id), guardado = { lee(k = '') { try { return localStorage.getItem(GUARDA + k); } catch (e) { return null; } }, pon(v, k = '') { try { localStorage.setItem(GUARDA + k, v); } catch (e) {} } };   // '': el diseño actual; '_suyo': si la persona lo tocó; '_anterior': el último que dejó
const NIVELES = { 1: ['Planta baja'], 2: ['Planta baja', 'Planta alta'], 3: ['Planta baja', 'Segunda planta', 'Tercera planta'] }, nivel = (k, np = S.np) => NIVELES[np][k], minus = t => t[0].toLowerCase() + t.slice(1);
let sub = null, tarjeta = null, opciones = [], cual = 0;      // celular: qué muestra la barra ('med', 'mas'…) y qué hay en la tarjeta ('mas', 'tipo', 'avisos'). opciones: distribuciones propuestas y cuál se ve
const suyos = new WeakMap();                                  // de cada diseño del historial, si la persona ya lo había ajustado
const junta = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1];

/* ---------- Celular: hoja, barra y tarjeta ---------- */
/* En Datos el panel es una hoja al pie. En Casa y Columnas no hay panel: al elegir algo sale una barra de una fila, y el botón redondo abre una tarjeta que se cierra sola. En Planos es una tarjeta que se despliega. */
const elegida = () => document.body.classList.contains('elige'), flotante = () => movil.matches && (paso === 2 || paso === 3), clase = (k, si) => { mesa.classList.toggle(k, si); document.body.classList.toggle(k, si); };
const elige = si => clase('elige', si);
function hoja(v, sin) {                                             // último paso: la pregunta sola, o con precios y enlace
  mesa.dataset.hoja = v; const b = $('#detalles'); b.setAttribute('aria-expanded', v === 'larga'); b.textContent = v === 'larga' ? 'Ver menos' : 'Escoger planos y ver el detalle'; panel.scrollTop = 0; if (!sin && movil.matches && !aMano) encuadra(true);
}
function abreTarjeta(q) { if (tarjeta === q) return; tarjeta = q; if (q) esconde(); clase('tarjeta', !!q); limpia(false); panel2(); panel3(); pintaOpciones(); fab(); if (q && mesa.classList.contains('teclas')) $('button', panel.querySelector('[data-p]:not([hidden])'))?.focus({ preventScroll: true }); }
function limpia(si) { if (document.body.classList.contains('limpia') === si) return; clase('limpia', si); if (si) { pista('x', 'Toca otra vez para mostrar los botones', 1900); } else esconde(); if (!aMano) encuadra(true); }
new ResizeObserver(() => { mesa.style.setProperty('--alto', panel.offsetHeight + 'px'); mesa.style.setProperty('--ancho', panel.offsetWidth + 'px'); }).observe(panel);
/* Lo que tapan los controles del celular: arriba, derecha, abajo, izquierda, en píxeles. Acostado hay dos maneras de repartir el sitio y se usa la que deja el plano más grande. */
let tapas = [0, 0, 0, 0];
function tapados() {
  const b = svg.getBoundingClientRect(), p = panel.getBoundingClientRect(); if (paso === 1 && !document.body.classList.contains('limpia')) return [[movil.matches && vertical.matches ? 50 : 8, 0, b.bottom - p.top + 4, sel?.k === 'l' && !vertical.matches ? $('#cajaLado').getBoundingClientRect().right - b.left + 14 : 0]];   // en Terreno solo tapa la barra de abajo
  if (!movil.matches) return [[0, 0, 0, p.right - b.left]]; const pie = b.bottom - ($('#fab').hidden ? $('.etapas') : $('#fab')).getBoundingClientRect().top + 8;
  if (document.body.classList.contains('limpia')) return [[8, 0, 8, 0]]; if (vertical.matches) return [[56, 0, flotante() ? pie : b.bottom - p.top + 6, 0]];
  return flotante() ? [[56, 0, pie, 0], [12, 346, 8, 122]] : [[56, p.width, paso === 4 ? pie : 0, 0], ...(paso === 4 ? [] : [[12, p.width, 0, 66]])];
}
function visible() { const [t, r, a, l] = tapas; return { x0: vista.x + l * u, y0: vista.y + t * u, x1: vista.x + vista.w - r * u, y1: vista.y + vista.h - a * u }; }

/* ---------- El diseño ---------- */
let verCol = true, malas = [];                                 // columnas a la vista mientras se arreglan los ambientes; aparecen cuando ya se definieron
const conCol = () => paso === 2 && verCol && !!S.e;
let espera_; function pideCuanto() { cancelAnimationFrame(espera_); espera_ = requestAnimationFrame(() => cuanto()); }
function deduce() {
  pideCuanto();
  if (!gesto && P.debeL(S)) S = P.abreL(S, !tocado);
  z = P.zona(S); G = (paso >= 3 || conCol()) && P.plantas(S)[0].length ? P.columnas(S) : null; V = P.vanos(S, G ? G.K : []); N = P.nombres(S); gran = P.principal(S); avisos = P.revisa(S, V); malas = paso === 2 && G ? P.estorban(S, G, V) : [];
  const esq = S.np > 1 && S.es.t === 'L' && !S.es.lb && S.c.find(r => r.t === 'escalera'); if (esq && paso === 2) avisos.push({ k: 'esq', id: esq.id, m: 'Escalera: su esquina libre no se puede usar porque la entrada o la llegada topa con un cuarto. Gírala, voltéala o deja paso delante.' });
  for (const m of malas) avisos.push({ k: 'col', id: m.id, m: `${N[m.id].n}: le queda una columna en medio. ${m.lado ? `Lleva hasta ella la pared ${m.lado} (${M(m.d)} m) o muévela` : 'No hay sitio para llevar una pared hasta ella: muévela'} en Columnas.` });
  lejos = paso === 2 && S.np > 1 ? P.plantas(S).map((_, k) => k === S.k ? 0 : P.revisa(P.enPlanta(S, k)).filter(a => a.id).length) : [];
}
function pon(D, o = {}) {                                      // cambia el diseño. o.sin: sin historial; o.anima: deslizar lo que se movió
  const A = S, zA = z; S = D; deduce(); if (sel && !vale()) sel = null;
  if (!o.sin) anota(); pinta(); if (o.anima) desliza(A, zA); if (!o.quieto) { pisos(); panel1(); panel2(); panel3(); pintaOpciones(); }
}
/* Un cambio de cuartos: deja la escalera igual en todas las plantas y cuenta lo que tuvo que moverse. antes: el diseño del que se partió. */
function confirma(D, o = {}, antes = S) {
  const x = S.np > 1 ? P.enlazaBien(antes, D) : { S: D, perdidos: [], que: '' }, y = P.daPasos(o.todo ? null : antes, P.quieta(antes, x.S), o.solo); tocado = true; pon(y.S, y.que ? { ...o, anima: true } : o);
  if (x.perdidos.length) avisa(`No quedó sitio para ${sobra(x.perdidos)}.`, 'Deshacer', () => vuelve(-1)); else if (y.que || y.quedan.length) dicePaso(y); else if (x.que) avisa('Reacomodé las otras plantas alrededor de la escalera.', 'Deshacer', () => vuelve(-1)); else return false;
  if (y.que === 're') entera(); return true;                   // true: ya se dijo algo sobre el cambio
}
/* Circulación: a cada cuarto se entra desde el hall, la sala o el comedor, nunca cruzando un dormitorio. */
const quienes = L => { const T = L.map(({ id, k }) => { const n = P.nombres(P.enPlanta(S, k))[id]?.n; return n && n + (k === S.k ? '' : ` (${minus(nivel(k))})`); }).filter(Boolean); return T.length > 3 ? '' : junta(T); };
function dicePaso(y) {
  const q = quienes(y.quedan), e = quienes(y.eran), des = ['Deshacer', () => vuelve(-1)];
  if (y.quedan.length) return avisa(`${q || 'Varios cuartos'} ${y.quedan.length > 1 ? 'quedaron' : 'quedó'} sin entrada desde el hall. ${y.quedan.length > 1 ? 'Acércalos' : 'Acércalo'} a la casa o quita otro cuarto.`, ...des);
  avisa(y.que === 're' ? `Reacomodé la planta para que ${e ? `a ${e} se entre` : 'a cada cuarto se entre'} sin cruzar otro cuarto.` : `Abrí un pasillo para entrar a ${e || 'cada cuarto'} sin cruzar otro cuarto.`, ...des);
}
const sobra = L => junta(L.map(r => `${P.TIPOS[r.t].n.toLowerCase()} (${minus(nivel(r.k))})`));
const vale = () => sel.k === 'l' ? paso === 1 : sel.k === 'c' || sel.k === 'm' ? !!cuarto(sel.id) : sel.k === 'v' ? !!vano() : !!G && (sel.k === 'e' ? !!(sel.e ? G.Y : G.X)[sel.i] : !!nudo());
function anota() {
  if (!$('button', tostada).hidden) tostada.hidden = true;     // un «Deshacer» viejo desharía otro cambio
  const t = performance.now(); if (tecla && tecla === seguida.k && t - seguida.t < 900 && pos > 0) { hist.length = pos + 1; hist[pos] = S; } else { hist.length = pos + 1; hist.push(S); pos++; if (hist.length > 80) { hist.shift(); pos--; } } seguida = { k: tecla, t }; suyos.set(S, tocado); recuerda(); historial();
}
/* Deja guardado en el navegador, y en la dirección, el diseño que se está viendo. */
function recuerda() { const c = P.codifica(S); guardado.pon(c); guardado.pon(tocado ? '1' : '', '_suyo'); try { history.replaceState(null, '', '#d' + c); } catch (e) {} }
let tecla = null, seguida = { k: null, t: 0 };                 // varios toques seguidos al mismo + o − cuentan como un solo cambio
const fija = D => { S = D; hist[pos] = S; suyos.set(S, tocado); };   // el mismo diseño visto de otra manera (otra planta): no es un cambio
function historial() { $('[data-act=deshacer]').disabled = pos <= 0; $('[data-act=rehacer]').disabled = pos >= hist.length - 1; }
function vuelve(d) {
  if (!hist[pos + d]) return; tostada.hidden = true; pos += d; const A = S, zA = z; S = hist[pos]; tocado = suyos.get(S) ?? tocado; turno++; ocupado(false); if (paso === 1 && !S.c.length) tocado = false; pedido = null; pidio = false; falto = null; clearTimeout(espera); if (modo !== 'm') modo = null; deduce(); if (modo === 'm' && !cuarto(amoblando)) { modo = null; amoblando = null; } if (sel && !vale()) sel = null;
  historial(); recuerda(); llenaTerreno(true); if (paso === 1.5) panelPide(true); pintaOpciones(); if (paso > 1 && !P.plantas(S)[0].length) return irA(1);   // ahí todavía no había casa
  if (paso === 4) { panel4(); return encuadra(true); } pinta(); if (A.k === S.k) desliza(A, zA); pisos(); panel2(); panel3();
}
const vano = () => sel && sel.k === 'v' ? V.find(v => v.de === sel.de && (sel.m != null ? v.m === sel.m : v.m == null && v.k === sel.vk && v.e === sel.e && v.c === sel.c && Math.abs(v.a - sel.a) < 1)) : null;
const marca = v => ({ k: 'v', de: v.de, m: v.m, vk: v.k, e: v.e, c: v.c, a: v.a }), nudo = (s = sel) => G && (G.K.find(k => k.i === s.i && k.j === s.j) || G.vacios.find(k => k.i === s.i && k.j === s.j));
/* Un cuarto con puertas propias que quedó aislado al moverlo vuelve a acomodarlas solo. */
function conPuerta(D, id) { const r = D.c.find(q => q.id === id); if (!r || !r.m) return D; const W = P.vanos(D); return W.llega.has(id) ? D : { ...D, c: D.c.map(q => q === r ? { ...q, m: 0, o: undefined } : q) }; }

/* ---------- Plantas ---------- */
function pisos() {
  const c = $('#pisos'); c.hidden = S.np < 2 || paso === 4 || paso === 1.5; if (c.hidden) return; const f = document.activeElement?.dataset?.planta;
  c.innerHTML = Array.from({ length: S.np }, (_, i) => S.np - 1 - i).map(k => `<button type="button" data-planta="${k}" aria-pressed="${k === S.k}" title="${nivel(k)}" aria-label="${nivel(k)}${lejos[k] ? ', con avisos' : ''}">${k ? k + 1 : 'PB'}${lejos[k] ? '<i></i>' : ''}</button>`).join(''); if (f != null) $(`[data-planta="${f}"]`, c)?.focus();
}
function vePlanta(k) {
  if (k === S.k || !(k < S.np)) return; if (modo) { modo = null; amoblando = null; pista(); } fija(P.enPlanta(S, k)); if (sel && !/[en]/.test(sel.k)) sel = null; deduce(); pinta(); pisos(); panel2(); panel3(); if (paso === 1.5) { enP = k; panelPide(true); } di(nivel(k));
  aparece();
}
const aparece = () => { if (!quieto.matches) for (const e of [g.B, g.C, g.M]) e.animate([{ opacity: .1 }, { opacity: 1 }], { duration: 240 }); };
const ocupa = f => { mesa.classList.add('piensa'); requestAnimationFrame(() => setTimeout(() => { try { f(); } finally { mesa.classList.remove('piensa'); } })); };   // deja pintar el botón pulsado antes de un cálculo largo
const cuantasL = () => P.plantas(S).flat().filter(r => r.al).length, cuidaL = n => { if (cuantasL() < n && tostada.hidden) avisa('Con ese cambio no entró la forma en L de un cuarto.', 'Deshacer', () => vuelve(-1)); };
function cambiaPlantas(np) {
  if (np === S.np) return; const nL = cuantasL(); ocupa(() => {
    const r = P.conPlantas(S, np, tocado); if (tocado && r.que !== 'no') r.S = P.daPasos(S, r.S).S; if (r.que === 'no') { llenaTerreno(true); return avisa(`En este terreno no entra una casa de ${np === 2 ? 'dos' : 'tres'} plantas con su escalera. Prueba otro tipo de escalera o reduce un retiro.`); }
    const antes = S.np, quita = tocado && np < antes; if (r.que === 'nueva') tocado = false; sel = null; pedido = null; pidio = false; falto = null; opciones = []; pon(r.S); llenaTerreno(true); encuadra(true); di(`Casa de ${np} ${np > 1 ? 'plantas' : 'planta'}`);
    if (quita) avisa(np === 1 ? 'La casa quedó en una planta. Donde estaba la escalera hay espacio libre.' : 'Quitaste la tercera planta.', 'Deshacer', () => vuelve(-1)); else if (r.que) avisa(r.que === 're' ? 'Reacomodé la planta baja para hacerle sitio a la escalera.' : 'Armé otra casa para que entre la escalera.', 'Deshacer', () => vuelve(-1)); else if (np > 1 && paso === 2) avisa(`Esta es la ${minus(nivel(S.k))}. Cambia de planta con los botones ${movil.matches ? 'de arriba' : 'de la derecha'}.`); cuidaL(nL);
  });
}

/* ---------- Dibujo ---------- */
/* Nombres para el plano: al cuarto al que no se puede entrar se le ve escrito. */
const conFalta = (D, V_, N_) => { const L = P.sinPaso(D, V_); if (!L.length) return N_; N_ = { ...N_ }; for (const r of L) N_[r.id] = { ...N_[r.id], mudo: false, falta: 'Sin entrada' }; return N_; };
function pinta(ejes) {                                         // ejes: solo paredes y columnas, mientras se arrastra un eje
  P.usa(S); if (paso === 4 && S.np > 1 && P.plantas(S)[0].length) return pintaTodas(); const viva = paso === 2, lleva = gesto?.k === 'cuarto' && gesto.id, va = id => lleva && (id === lleva || id === gesto.dos), act = document.activeElement, foco = act?.closest?.('.cuarto')?.dataset.id, fe = act?.dataset?.eje, fn = act?.dataset?.nudo;
  if (!ejes) {
    rayas.setAttribute('patternTransform', `scale(${u}) rotate(45)`);
    g.L.innerHTML = P.pintaLote(S, u, paso > 1) + (paso === 1 ? P.pintaCotas(S, u) : ''); g.H.setAttribute('transform', `translate(${z.x} ${z.y})`); g.B.innerHTML = modo === 'm' ? '' : P.pintaAbajo(S);
    const NF = paso > 1 && !gesto ? conFalta(S, V, N) : N; g.C.innerHTML = S.c.map(r => P.pintaCuarto(r, NF, V, u, r.id === gran, { S, clase: [va(r.id) ? 'destino' : '', NF[r.id].falta ? 'falta' : '', sel?.k === 'c' && sel.id === r.id ? 'sel' : '', modo === 'm' && amoblando !== r.id ? 'apaga' : ''].join(' ').trim(), sinMuebles: va(r.id), sinRotulo: va(r.id) || (modo === 'm' && amoblando === r.id),
      attr: viva ? ` tabindex="0" role="button" aria-pressed="${sel?.k === 'c' && sel.id === r.id}" aria-label="${N[r.id].n}, ${M(V.int.get(r.id).w)} por ${M(V.int.get(r.id).h)} metros${NF[r.id].falta ? ', sin entrada' : ''}"` : '' })).join('');
  }
  if (!ejes) g.T.innerHTML = paso === 1 ? jaladores() : '';
  g.M.innerHTML = P.pintaMuros(S, V) + (viva && !modo ? V.map((v, i) => v.bajo ? '' : `<path class="toca" data-v="${i}" d="${v.e ? `M${v.a} ${v.c}H${v.b}` : `M${v.c} ${v.a}V${v.b}`}"/>`).join('') : ''); g.M.setAttribute('class', modo === 'm' ? 'apaga' : modo ? 'ponvano' : '');
  g.E.innerHTML = G ? P.pintaEjes(G, u, { edita: paso === 3, solo: paso === 4 || paso === 2, mal: malas, sel: sel && /[en]/.test(sel.k) ? sel : null }) : ''; g.S.innerHTML = lleva ? '' : seleccion();
  if (foco) $(`.cuarto[data-id="${foco}"]`, g.C)?.focus({ preventScroll: true }); else if (fe) $(`[data-eje="${fe}"]`, g.E)?.focus({ preventScroll: true }); else if (fn) $(`[data-nudo="${fn}"]`, g.E)?.focus({ preventScroll: true });
}
/* Último paso: todas las plantas, una al lado de otra. */
const HUECO = 130, todas = () => { const F = P.marco(P.plantas(S).flat()); return { F, x: k => k * (F.w + HUECO), w: S.np * F.w + (S.np - 1) * HUECO }; };
function pintaTodas() {
  const { F, x } = todas(), corto = F.w / u < 118; for (const k of 'BCMESFT') g[k].innerHTML = ''; g.L.innerHTML = Array.from({ length: S.np }, (_, k) => {
    const D = P.enPlanta(S, k), W = P.vanos(D, G ? G.K : []), N_ = conFalta(D, W, P.nombres(D)), gr = P.principal(D), cx = F.x + F.w / 2, y = F.y + F.h + 34 * u;
    return `<g transform="translate(${z.x + x(k)} ${z.y})">${D.c.map(r => P.pintaCuarto(r, N_, W, u, r.id === gr, { S: D, clase: N_[r.id].falta ? 'falta' : '' })).join('')}${P.pintaMuros(D, W)}${G ? P.pintaEjes(G, u, { solo: 1 }) : ''}<text class="tplanta" x="${cx}" y="${y}" font-size="${(corto ? 13 : 14) * u}">${corto ? nivel(k).replace(/ ?planta ?/i, '').replace(/^./, t => t.toUpperCase()) : nivel(k)}</text></g>`; }).join('');
}
/* Paso 1: los linderos y los retiros se jalan en el plano, y al tocar un lado se eligen sus opciones. */
const OPUESTO = { i: 'd', d: 'i', f: 'p', p: 'f' };
function jaladores() {
  const { a, b, l } = S, t = 22 * u, h1 = Math.max(18 * u, Math.min(a * .27, a / 2 - 50 * u)), v1 = Math.max(26 * u, Math.min(b * .3, b / 2 - 50 * u)), h2 = Math.min(a - 4 * u, Math.max(a * .86, a / 2 + 48 * u)), v2 = Math.min(b - 16 * u, Math.max(b * .7, b / 2 + 44 * u)), L = { f: [h1, b - l.f.r, 0], p: [h1, l.p.r, 0], i: [l.i.r, v1, 1], d: [a - l.d.r, v1, 1] }   /* lejos de las medidas, para no taparlas */, c = 34 * u, x = l.i.t === 'v' ? a + (l.d.t === 'v' ? 45 : 14) * u : -14 * u, y = b + 45 * u; let o = '';
  o += `<rect class="toca" data-campo="frente" x="${a / 2 - 1.7 * c}" y="${y - .55 * c}" width="${3.4 * c}" height="${1.1 * c}"/><rect class="toca" data-campo="fondo" x="${x - .55 * c}" y="${b / 2 - 1.7 * c}" width="${1.1 * c}" height="${3.4 * c}"/>`;
  if (sel?.k === 'l') o += `<path class="lado-sel" d="${{ f: `M0 ${b}H${a}`, p: `M0 0H${a}`, i: `M0 0V${b}`, d: `M${a} 0V${b}` }[sel.l]}"/>`;
  for (const k in L) { const [X, Y, v] = L[k], r = l[k].r / 2, m = { f: [a / 2, b - r], p: [a / 2, r], i: [r, b / 2], d: [a - r, b / 2] }[k]; if (l[k].r / u > 15) o += `<rect class="toca" data-lado="${k}" x="${m[0] - (v ? .6 : 1.3) * c}" y="${m[1] - .6 * c}" width="${(v ? 1.2 : 2.6) * c}" height="${1.2 * c}"/>`; o += `<g class="jala${v ? ' v' : ''}${sel?.k === 'l' && sel.l === k ? ' sel' : ''}" data-lado="${k}"><rect class="toca" x="${X - t}" y="${Y - t}" width="${2 * t}" height="${2 * t}"/><rect class="pastilla" x="${X - (v ? 4 : 13) * u}" y="${Y - (v ? 13 : 4) * u}" width="${(v ? 8 : 26) * u}" height="${(v ? 26 : 8) * u}" rx="${4 * u}"/></g>`; }
  const q = 6 * u, w = 3.2 * u; for (const [k, X, Y, f] of [['a', a, v2, `M${a - q} ${v2}H${a + q}M${a - q + w} ${v2 - w}l${-w} ${w}l${w} ${w}M${a + q - w} ${v2 - w}l${w} ${w}l${-w} ${w}`], ['b', h2, 0, `M${h2} ${-q}V${q}M${h2 - w} ${-q + w}l${w} ${-w}l${w} ${w}M${h2 - w} ${q - w}l${w} ${w}l${w} ${-w}`]]) o += `<g class="jala${k === 'a' ? ' v' : ''}" data-lote="${k}"><rect class="toca" x="${X - t}" y="${Y - t}" width="${2 * t}" height="${2 * t}"/><circle class="bola" cx="${X}" cy="${Y}" r="${12 * u}"/><path class="fle" d="${f}"/></g>`;
  return o;
}
const pastilla = (x, y, v, e, l) => `<g class="manija" data-m="${e},${l}"><rect class="toca" x="${x - 22 * u}" y="${y - 22 * u}" width="${44 * u}" height="${44 * u}"/><rect class="pastilla" x="${x - (v ? 5 : 17) * u}" y="${y - (v ? 17 : 5) * u}" width="${(v ? 10 : 34) * u}" height="${(v ? 34 : 10) * u}" rx="${5 * u}"/></g>`;
function seleccion() {
  if (paso === 2 && modo === 'L') return zonas.map((l, i) => { const { x, y, w, h } = l.R, k = Math.min(11 * u, w * .3, h * .3), cx = x + w / 2, cy = y + h / 2; return `<g class="zona ${l.k}" data-zona="${i}" tabindex="0" role="button" aria-label="Tomar ${{ pasillo: 'el pasillo', libre: 'el espacio libre', vecino: `parte de ${l.n != null ? minus(N[l.n].n) : 'el vecino'}` }[l.k]}, ${M(w)} por ${M(h)} metros"><rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="${4 * u}"/><path d="M${cx - k} ${cy}H${cx + k}M${cx} ${cy - k}V${cy + k}"/></g>`; }).join('');
  if (paso !== 2 || !sel && modo !== 'm') return '';
  if (modo === 'm') {
    const r = cuarto(amoblando), I = V.int.get(r.id); return `<rect class="aro fino" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>` + P.amuebla(r, V, r.id === gran).map((p, i) => { const h = P.huella(p), e = Math.max(0, (34 * u - Math.min(h.w, h.h)) / 2); return `<rect class="toca" data-mu="${i}" x="${I.x + h.x - e}" y="${I.y + h.y - e}" width="${h.w + 2 * e}" height="${h.h + 2 * e}"/>` + (sel?.k === 'm' && sel.i === i ? `<rect class="aro" x="${I.x + h.x}" y="${I.y + h.y}" width="${h.w}" height="${h.h}"/>` : ''); }).join('');
  }
  if (sel.k === 'v') { const v = vano(); return v ? `<path class="vsel" data-v="${V.indexOf(v)}" d="${v.e ? `M${v.a} ${v.c}H${v.b}` : `M${v.c} ${v.a}V${v.b}`}"/>` : ''; }
  const r = cuarto(sel.id); if (!r) return ''; const cx = r.x + r.w / 2, cy = r.y + r.h / 2; if (r.t === 'escalera' && P.partes(r)) return `<path class="aro" d="${P.tramos([r]).map(t => t.e ? `M${t.a} ${t.c}H${t.b}` : `M${t.c} ${t.a}V${t.b}`).join('')}"/>`; if (r.t === 'escalera') return `<rect class="aro" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>`;   // la escalera tiene la medida que piden sus escalones
  const L = P.trozos(r), i = ala(r), p = L[i], tira = P.bordesAla(r, i).map(({ e, lado }) => { const c = e ? (lado ? p.y + p.h : p.y) : (lado ? p.x + p.w : p.x), m = medioLibre(L, i, e, c); return e ? pastilla(m, c, 0, 1, lado) : pastilla(c, m, 1, 0, lado); }).join('');
  if (!r.al) return `<rect class="aro" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>` + tira;
  return `<path class="aro" d="${P.tramos([r]).map(t => t.e ? `M${t.a} ${t.c}H${t.b}` : `M${t.c} ${t.a}V${t.b}`).join('')}"/>` + (i ? `<rect class="aro fino" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"/>` : '') + tira;
}
/* Ambientes en L. sel.a: qué extensión del cuarto se está tocando; sin ella, la parte principal. */
let zonas = [], amplia = null;
const ala = r => r?.al && sel?.a && sel.a <= r.al.length ? sel.a : 0, trozoEn = (r, p) => { const i = P.trozos(r).findIndex(q => p.x >= q.x && p.x <= q.x + q.w && p.y >= q.y && p.y <= q.y + q.h); return i > 0 ? i : undefined; }, centro2 = p => ({ x: p.x + p.w / 2, y: p.y + p.h / 2 });
function medioLibre(L, i, e, c) {                              // el medio del pedazo de borde que no da a otra pieza del mismo cuarto
  const p = L[i], [a, b] = e ? [p.x, p.x + p.w] : [p.y, p.y + p.h]; let Q = [[a, b]]; L.forEach((q, j) => { if (j === i || !(e ? q.y === c || q.y + q.h === c : q.x === c || q.x + q.w === c)) return; const [u, v] = e ? [q.x, q.x + q.w] : [q.y, q.y + q.h]; Q = Q.flatMap(([m, n]) => v <= m || u >= n ? [[m, n]] : [[m, u], [v, n]].filter(([m, n]) => n > m)); }); const g = Q.sort((x, y) => y[1] - y[0] - x[1] + x[0])[0] || [a, b]; return (g[0] + g[1]) / 2;
}
function abreAmplia(id) {
  zonas = P.ampliables(S, id); if (!zonas.length) return avisa(`Junto a ${minus(N[id].n)} no hay espacio que pueda tomar sin dejar a otro cuarto muy chico o sin entrada.`); amplia = id; modo = 'L'; sel = null; sub = null; if (tarjeta) abreTarjeta(null); pinta(); panel2(); pista('L');
}
function tomaZona(i) {
  const l = zonas[i], D = l && P.toma(S, amplia, l.R), id = amplia; if (!D) return; modo = null; zonas = []; const n = N[id].n; pista(); sel = { k: 'c', id }; const r = D.c.find(q => q.id === id); sel.a = trozoEn(r, centro2(l.R)); if (!confirma(D)) avisa(`${n}: ahora ${m2(P.neta(cuarto(id)) / 1e4)} m².${sel?.a ? ' Jala los bordes para ajustarla.' : ''}`, 'Deshacer', () => vuelve(-1)); di(`${n} ampliado`);
}
function quitaAla() {
  const r = cuarto(sel.id), p = P.trozos(r)[ala(r)], D = P.cedeL(S, r.id, p); if (!D) return avisa('Esa parte une a las demás. Quita primero la que está al final.'); sel = { k: 'c', id: r.id }; if (!confirma(D)) avisa('Quitaste la extensión.', 'Deshacer', () => vuelve(-1));
}
function unePasillo(id) {
  const n = N[id].n, x = P.absorbe(S, id); if (!x) return false; const a = N[x.id].n; sel = { k: 'c', id: x.id }; if (!confirma(x.S)) avisa(`${n} pasó a ser parte de ${minus(a)}.`, 'Deshacer', () => vuelve(-1)); return true;
}
/* Los cuartos que cambiaron de sitio se deslizan desde donde estaban. */
function desliza(A, zA = z) {
  if (quieto.matches || !A) return; let algo = false;
  for (const r of S.c) {
    const a = A.c.find(q => q.id === r.id), e = $(`.cuarto[data-id="${r.id}"]`, g.C); if (!e || gesto?.k === 'cuarto' && gesto.id === r.id) continue;
    if (!a) { e.animate([{ opacity: 0, transform: `translate(${r.x + r.w / 2}px,${r.y + r.h / 2}px) scale(.7) translate(${-r.x - r.w / 2}px,${-r.y - r.h / 2}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,1.5,.5,1)' }); algo = true; continue; }
    const dx = a.x + a.w / 2 - r.x - r.w / 2 + zA.x - z.x, dy = a.y + a.h / 2 - r.y - r.h / 2 + zA.y - z.y; if (Math.abs(dx) + Math.abs(dy) > 1) { e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)' }); algo = true; }
  }
  if (algo) g.M.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 240 });
}

/* ---------- Vista: encuadre, acercamiento y paseo ---------- */
function marco([T, R, A, I]) {                                 // qué se encuadra en cada paso, con márgenes en píxeles: arriba, derecha, abajo, izquierda. Recibe lo que tapan los controles
  const F = P.marco(P.plantas(S).flat()), via = k => S.l[k].t === 'v' ? 34 : 0, m = movil.matches, lado = m ? 14 : S.np > 1 ? 58 : 26, mas = ([x, y, w, h, t, r, a, l]) => {
    t += T; r += R; a += A; l += I;
    if (!m && paso > 1) { const n = Math.max(w / Math.max(60, cw - l - r), h / Math.max(60, ch - t - a), .28), eje = (cw + l - r) / 2, medio = w / n / 2; if (eje - medio - (paso === 3 ? 52 : 0) < 124 || eje + medio > cw - 176) t = Math.max(t, 72); }   // si el plano llega a las esquinas, empieza debajo de los botones
    return [x, y, w, h, t, r, a, l];
  };
  if (modo === 'm') { const r = cuarto(amoblando); return mas([z.x + r.x, z.y + r.y, r.w, r.h, m ? 14 : 40, m ? 18 : lado, m ? 20 : 34, m ? 18 : 34]); }
  if (paso === 3 && F) return mas([z.x + F.x, z.y + F.y, F.w, F.h, m ? 12 : 34, m ? 24 : lado, m ? 58 : 66, m ? 58 : 66]);
  if (paso === 4 && S.np > 1 && F) { const T_ = todas(); return mas([z.x + F.x, z.y + F.y, T_.w, F.h, m ? 14 : 40, m ? vertical.matches ? 16 : 36 : 40, m ? 46 : 60, m ? 16 : 40]); }
  if (paso > 1 && F) return mas([z.x + F.x, z.y + F.y, F.w, F.h, m ? 12 : 34, lado, (m ? 30 : paso === 4 ? 30 : 62) + ($('#opciones').hidden ? 0 : m ? 44 : 14), m ? 14 : 26]);
  return mas([0, 0, S.a, S.b, (m && !(paso === 1 && vertical.matches) ? 8 : 16) + via('p'), Math.max(lado, 18 + via('d') + (S.l.i.t === 'v' ? 24 : 0)), 58, (m ? 10 : 18) + via('i') + (S.l.i.t === 'v' ? 0 : 20)]);
}
function encuadra(anima) {
  const b = svg.getBoundingClientRect(); if (b.width < 20 || b.height < 20) return; cw = b.width; ch = b.height; let g = null;
  for (const q of tapados()) { const m = marco(q), [, , w, h, t, r, a, l] = m, n = Math.max(w / Math.max(60, cw - l - r), h / Math.max(60, ch - t - a), .28); if (!g || n < g.n - .001) g = { n, m, q }; } tapas = g.q;
  const { n, m: [x, y, w, h, t, r, a, l] } = g, W = cw * n, H = ch * n;
  aMano = false; centro_(); u0 = n; ve({ x: x - l * n - (W - w - (l + r) * n) / 2, y: y - t * n - (H - h - (t + a) * n) / 2, w: W, h: H }, anima);
}
const caja = v => svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
function ve(v, anima) {                                        // las letras se dibujan ya con la escala final
  const a = { ...vista }; cancelAnimationFrame(vuelo); vista = v; u = v.w / cw; pinta(); if (!anima || quieto.matches) return caja(v);
  const t0 = performance.now(); const cuadro = t => { const k = tope((t - t0) / 380, 0, 1), f = 1 - (1 - k) ** 3; caja({ x: a.x + (v.x - a.x) * f, y: a.y + (v.y - a.y) * f, w: a.w + (v.w - a.w) * f, h: a.h + (v.h - a.h) * f }); if (k < 1) vuelo = requestAnimationFrame(cuadro); }; caja(a); vuelo = requestAnimationFrame(cuadro);
}
function acerca(f, px = cw / 2, py = ch / 2, fin = true) { const n = tope(u * f, .22, Math.max(S.a, S.b) * 2.2 / Math.min(cw, ch)), x = vista.x + px * u, y = vista.y + py * u; cancelAnimationFrame(vuelo); vista = { x: x - px * n, y: y - py * n, w: cw * n, h: ch * n }; u = n; aMano = true; centro_(); if (fin) pinta(); caja(vista); }
const centro_ = () => mesa.classList.toggle('amano', aMano);   // el botón de centrar solo hace falta si la persona movió el plano

/* ---------- Dedo y ratón ---------- */
const dedos = new Map(), punto = e => { const b = svg.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top; return { px, py, x: vista.x + px * u - z.x, y: vista.y + py * u - z.y }; };
const pares = t => t.split(',').map(Number);
addEventListener('keydown', () => { mesa.classList.add('teclas'); limpia(false); }, true); addEventListener('pointerdown', () => mesa.classList.remove('teclas'), true);   // el foco se marca solo a quien usa el teclado
svg.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button) return; cancelAnimationFrame(vuelo); caja(vista); const p = punto(e); dedos.set(e.pointerId, p); try { svg.setPointerCapture(e.pointerId); } catch (x) {} const cerro = !!tarjeta; if (cerro) abreTarjeta(null);
  if (dedos.size === 2) { suelta(true); const [a, b] = [...dedos.values()]; gesto = { k: 'pellizco', d: Math.hypot(a.px - b.px, a.py - b.py), u, v: { ...vista }, cx: (a.px + b.px) / 2, cy: (a.py + b.py) / 2 }; aparta(true); return; }
  if (dedos.size > 2) return; const t = e.target, de = s => t.closest(s), m = de('[data-m]'), v = de('[data-v]'), q = de('[data-mu]'), c = de('.cuarto'), x = de('[data-eje]'), n = de('[data-nudo]');
  gesto = { k: 'toque', p, cerro, dedo: e.pointerType !== 'mouse', v0: { ...vista }, obj: paso === 1 ? (de('[data-lado]') ? { k: 'lado', l: de('[data-lado]').dataset.lado } : de('[data-lote]') ? { k: 'lote', l: de('[data-lote]').dataset.lote } : de('[data-campo]') ? { k: 'campo', id: de('[data-campo]').dataset.campo } : null) : paso === 3 ? (n ? { k: 'nudo', ij: pares(n.dataset.nudo) } : x ? { k: 'eje', ei: pares(x.dataset.eje) } : null) : paso !== 2 ? null : m ? { k: 'pared', m: pares(m.dataset.m) } : q ? { k: 'mueble', i: +q.dataset.mu } : v ? { k: 'vano', v: V[+v.dataset.v] } : c && modo !== 'm' ? { k: 'cuarto', id: +c.dataset.id } : null };
  if (gesto.obj?.k === 'pared' && !modo) {                       // con el cuarto elegido, los tiradores solo mandan cerca de su pared: el resto sigue siendo el cuarto
    const r = P.trozos(cuarto(sel.id))[ala(cuarto(sel.id))], [h, l] = gesto.obj.m, a = h ? p.y - r.y : p.x - r.x, L_ = h ? r.h : r.w, d = (l ? L_ - a : a) / u, al = Math.abs(h ? p.x - r.x - r.w / 2 : p.y - r.y - r.h / 2) / u;
    if (p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h && (d > Math.max(9, Math.min(22, L_ / u * .24)) || al > 24)) gesto.obj = { k: 'cuarto', id: sel.id };
  }
  if (gesto.obj?.k === 'cuarto' && !modo) { const q = gesto; q.sosten = setTimeout(() => { if (gesto !== q || q.k !== 'toque') return; q.sosten = 0; q.lista = 1; empieza(); }, q.dedo ? 320 : 220); }   // tocar elige y deja cambiar medidas; mantener presionado, mover
});
svg.addEventListener('pointermove', e => {
  if (!dedos.has(e.pointerId) || !gesto) return; const p = punto(e); dedos.set(e.pointerId, p);
  if (gesto.k === 'pellizco') { if (dedos.size < 2) return; const [a, b] = [...dedos.values()], d = Math.max(20, Math.hypot(a.px - b.px, a.py - b.py)), cx = (a.px + b.px) / 2, cy = (a.py + b.py) / 2, n = tope(gesto.u * gesto.d / d, .22, Math.max(S.a, S.b) * 2.2 / Math.min(cw, ch)); vista = { x: gesto.v.x + gesto.cx * gesto.u - cx * n, y: gesto.v.y + gesto.cy * gesto.u - cy * n, w: cw * n, h: ch * n }; u = n; aMano = true; centro_(); return caja(vista); }
  if (gesto.k === 'toque') { if (Math.hypot(p.px - gesto.p.px, p.py - gesto.p.py) < (e.pointerType === 'mouse' ? 4 : 8)) return; if (gesto.sosten) { clearTimeout(gesto.sosten); gesto.sosten = 0; gesto.obj = null; if (!vistas.z) { vistas.z = 1; setTimeout(() => pista('x', 'Mantén presionado un cuarto para moverlo', 3200), 0); } } empieza(); }
  gesto.q = p; if (!gesto.rAF) gesto.rAF = requestAnimationFrame(() => { if (gesto) { gesto.rAF = 0; arrastra(gesto.q); orilla(); } });
});
const fin = e => { if (!dedos.delete(e.pointerId)) return; if (gesto?.k === 'pellizco') { if (!dedos.size) { gesto = null; aparta(false); pinta(); } return; } if (!dedos.size) suelta(e.type === 'pointercancel'); };
svg.addEventListener('contextmenu', e => { if (paso > 1) e.preventDefault(); }); svg.addEventListener('pointerup', fin); svg.addEventListener('pointercancel', fin);
svg.addEventListener('wheel', e => { e.preventDefault(); if (gesto) return; const p = punto(e); acerca(Math.exp(tope(e.deltaY, -120, 120) * (e.ctrlKey ? .01 : .0022)), p.px, p.py, false); clearTimeout(svg._t); svg._t = setTimeout(pinta, 90); }, { passive: false });
svg.addEventListener('dblclick', e => { if (!e.target.closest('.cuarto,[data-v],[data-mu],[data-eje],[data-nudo]')) encuadra(true); });

/* Con el plano acercado, al llevar algo hasta el borde la vista lo sigue. */
let sigue = 0;
function orilla() {
  if (sigue || !gesto || !aMano || !/cuarto|pared|vano|mueble|eje/.test(gesto.k)) return; const paso_ = () => {
    sigue = 0; const q = gesto; if (!q || !q.q || !/cuarto|pared|vano|mueble|eje/.test(q.k)) return; const [t, r, a, l] = tapas, M_ = 38, v = (p, lo, hi) => p < lo + M_ ? -Math.min(1, (lo + M_ - p) / M_) : p > hi - M_ ? Math.min(1, (p - hi + M_) / M_) : 0, dx = v(q.q.px, l, cw - r) * 9 * u, dy = v(q.q.py, t, ch - a) * 9 * u; if (!dx && !dy) return;
    vista = { ...vista, x: vista.x + dx, y: vista.y + dy }; caja(vista); q.q = { ...q.q, x: q.q.x + dx, y: q.q.y + dy }; arrastra(q.q); sigue = requestAnimationFrame(paso_);
  }; sigue = requestAnimationFrame(paso_);
}
const vibra = n => { try { navigator.vibrate?.(n); } catch (e) {} };

/* Mientras dura el gesto, lo que el dedo tocó sigue en la página aunque se redibuje: en iPhone, si ese elemento desaparece, el arrastre se corta. */
let viejos = [];
function guarda() { for (const k of 'CMES') { const v = g[k], n = v.cloneNode(false); v.after(n); v.removeAttribute('id'); v.style.display = 'none'; g[k] = n; viejos.push(v); } }
const bota = () => { const L = viejos; viejos = []; if (L.length) setTimeout(() => L.forEach(v => v.remove())); };
const aparta = si => clase('moviendo', si && flotante());
function empieza() {
  const o = gesto.obj, p = gesto.p; gesto.base = S; esconde(); aparta(true);
  if (!o || o.k === 'campo' || (modo && modo !== 'm')) return gesto.k = 'paseo';
  if (o.k === 'lado' || o.k === 'lote') { mesa.classList.add('midiendo'); vibra(8); return Object.assign(gesto, { k: o.k, l: o.l, z: { ...z } }); }
  guarda(); pinta(); if (gesto.dedo) vibra(8);
  if (o.k === 'cuarto') { if (cuarto(o.id).t === 'escalera' && S.es.lb) { S = gesto.base = P.cierraL(S); deduce(); } const r = cuarto(o.id); const dos = P.pareja(S, r.id), J = dos ? P.marco([r, dos]) : r; Object.assign(gesto, { k: 'cuarto', id: r.id, dos: dos?.id, r, dx: p.x - r.x, dy: p.y - r.y, clave: null }); sel = { k: 'c', id: r.id }; g.F.innerHTML = `<rect class="sombra" x="${J.x + 10}" y="${J.y + 14}" width="${J.w}" height="${J.h}"/>` + P.pintaCuarto(r, N, V, u, r.id === gran, { S, clase: 'fantasma' }) + (dos ? P.pintaCuarto(dos, N, V, u, false, { S, clase: 'fantasma' }) : '') + `<rect class="borde" x="${J.x}" y="${J.y}" width="${J.w}" height="${J.h}"/>`; mesa.classList.add('lleva'); pinta(); }
  else if (o.k === 'pared') { const R_ = cuarto(sel.id), a = ala(R_), r = { ...P.trozos(R_)[a], id: R_.id }, [e, l] = o.m; if (a) Object.assign(gesto, { a, en: centro2(r) }); const c = e ? (l ? r.y + r.h : r.y) : (l ? r.x + r.w : r.x); Object.assign(gesto, { k: 'pared', id: r.id, e, l, c0: c, d: c - (e ? p.y : p.x) }); }
  else if (o.k === 'vano') { const v = o.v, base = P.quitaVano(S, V, v), r = cuarto(v.de), q = P.deCuarto(r, v); Object.assign(gesto, { k: 'vano', v, b: base, Vb: P.vanos(base), l: v.b - v.a, h: q.h, dx: (v.e ? (v.a + v.b) / 2 : v.c) - p.x, dy: (v.e ? v.c : (v.a + v.b) / 2) - p.y }); }
  else if (o.k === 'mueble') { const r = cuarto(amoblando), I = V.int.get(r.id), L = P.amuebla(r, V, r.id === gran), h = P.huella(L[o.i]); sel = { k: 'm', id: r.id, i: o.i }; Object.assign(gesto, { k: 'mueble', r, I, L, i: o.i, dx: I.x + h.x + h.w / 2 - p.x, dy: I.y + h.y + h.h / 2 - p.y }); }
  else if (o.k === 'eje') { const [e, i] = o.ei; sel = { k: 'e', e, i }; g.E.setAttribute('class', ''); Object.assign(gesto, { k: 'eje', G, L: [[e, i, (e ? G.Y : G.X)[i].c - (e ? p.y : p.x)]] }); mesa.classList.add('lleva'); }
  else if (o.k === 'nudo') { const [i, j] = o.ij; sel = { k: 'n', i, j }; g.E.setAttribute('class', ''); Object.assign(gesto, { k: 'eje', G, L: [[0, i, G.X[i].c - p.x], [1, j, G.Y[j].c - p.y]], p0: p }); mesa.classList.add('lleva'); }
}
/* Jalar un lindero o un retiro: mientras dura solo se mueve el terreno; la casa se acomoda al soltar. */
function mideLote(q, p) {
  const B = q.base, x = p.x + q.z.x, y = p.y + q.z.y, r = v => Math.round(v / 10) * 10; let D, dice, dy = 0;
  if (q.k === 'lote') { D = q.l === 'a' ? { ...B, a: tope(r(x), 500, 4000) } : { ...B, b: tope(r(B.b - y), 600, 10000) }; dy = B.b - D.b; dice = q.l === 'a' ? `Frente: ${M(D.a)} m` : `Fondo: ${M(D.b)} m`; }
  else {
    const k = q.l, L = B.l[k], v = { f: B.b - y, p: y, i: x, d: B.a - x }[k], n = tope(r(v), 0, Math.min(2000, Math.max(0, (k === 'f' || k === 'p' ? B.b : B.a) - B.l[OPUESTO[k]].r - 200))), junto = /[id]/.test(k) && L.t !== 'v' && n < 40;
    D = { ...B, l: { ...B.l, [k]: junto ? { t: 'a', r: 0 } : { t: L.t === 'a' ? 'l' : L.t, r: n } } }; dice = junto ? `Adosada a la ${k === 'i' ? 'izquierda' : 'derecha'}` : `Retiro ${{ f: 'del frente', p: 'de atrás', i: 'izquierdo', d: 'derecho' }[k]}: ${M(n)} m`;
  }
  S = D; g.L.innerHTML = P.pintaLote(S, u) + P.pintaCotas(S, u); g.T.innerHTML = jaladores(); for (const e of [g.L, g.T]) e.setAttribute('transform', `translate(0 ${dy})`); if (dice !== q.dice) { q.dice = dice; pista('x', dice); }
}
function arrastra(p) {
  const q = gesto; if (q.k === 'lado' || q.k === 'lote') return mideLote(q, p); if (q.k === 'paseo') { vista = { ...vista, x: q.v0.x - (p.px - q.p.px) * u, y: q.v0.y - (p.py - q.p.py) * u }; aMano = true; centro_(); return caja(vista); }
  if (q.k === 'cuarto') {
    const x = p.x - q.dx, y = p.y - q.dy; g.F.setAttribute('transform', `translate(${x - q.r.x} ${y - q.r.y})`);
    const en = q.base.c.find(c => c.id !== q.id && c.id !== q.dos && P.contiene(c, p)), R_ = P.sueltaEn(q.base, q.id, x, y, p, en?.id), s = R_?.S ? R_ : null, k = s ? clave(s.S) : ''; if (!s && !q.dicho && q.r.t === 'recibidor') { q.dicho = 1; avisa('El recibidor va siempre en la fachada de adelante.'); } q.poco = R_?.poco; const av_ = s?.abre ? `Abrir espacio ${s.junto ? 'junto a' : 'en'} ${minus(N[s.abre]?.n || 'este lugar')}` : s?.con ? `Intercambiar con ${minus(N[s.con]?.n || '')}` : s?.ajusta ? s.solo ? `Aquí entra ${minus(N[q.id].n)}, pero solo` : 'Se ajusta a este espacio' : q.poco ? `Aquí quedan ${q.poco.map(v => M(Math.max(0, v))).join(' × ')} m: no alcanza` : '';
    if (av_ !== (q.dice || '')) { q.dice = av_; if (av_) pista('x', av_); else esconde(); } if (k === q.clave) return; q.con = s?.con; q.sobre = s?.abre || s?.con; q.en_ = [x, y, p]; q.clave = k; q.s = s; const A = S; S = s ? s.S : q.base; deduce(); pinta(); desliza(A);
  } else if (q.k === 'pared') { const c = (q.e ? p.y : p.x) + q.d, D = q.a ? P.mueveAla(q.base, q.id, q.a, q.e, q.l, c) : P.muevePared(q.base, q.id, q.e, q.l, c); if (D !== S) { S = D; if (q.a) sel = { k: 'c', id: q.id, a: trozoEn(cuarto(q.id), q.en) }; deduce(); pinta(); panel2(); if (q.a) return pista('x', `${N[q.id].n}: ${m2(P.neta(cuarto(q.id)) / 1e4)} m²`); if (D.n !== q.base.n) q.abrio = 1; const I = V.int.get(q.id); pista('x', D.n !== q.base.n ? 'Lo que sobra junto a la escalera queda como pasillo' : `${q.e ? 'Largo' : 'Ancho'}: ${M(q.e ? I.h : I.w)} m`); } if (!q.a && !q.dicho && Math.abs(c - q.c0) > 45 && P.topaEscalera(q.base, q.id, q.e, q.l, D, c)) { q.dicho = 1; avisa('Hasta aquí: la escalera necesita ese espacio. Puedes moverla o cambiar su tipo.'); } }
  else if (q.k === 'vano') { const s = P.ponVano(q.b, q.Vb, q.v.k, p.x + q.dx, p.y + q.dy, q.l, { h: q.h }); if (s) { S = s.S; sel = { k: 'v', de: s.id, m: s.i }; deduce(); pinta(); } }
  else if (q.k === 'mueble') { P.usa(S); const n = P.mueveMueble(q.r, V, q.L, q.i, p.x + q.dx - q.I.x, p.y + q.dy - q.I.y); ponPiezas(q.r, q.L.map((m, i) => i === q.i ? n : m), true); }
  else if (q.k === 'eje') {                                    // una columna que se arrastra lleva sus dos ejes; un desvío chico no cuenta
    let D = q.base; const L = q.L.length < 2 ? q.L : q.L.filter(([e]) => Math.abs(e ? p.py - q.p0.py : p.px - q.p0.px) > 9);
    for (const [e, i, d] of L) D = P.mueveEje(D, D === q.base ? q.G : P.columnas(D), e, i, (e ? p.y : p.x) + d, undefined, u); if (D === q.base) return; S = D; G = P.columnas(S); V = P.vanos(S, G.K); pinta(true); pista('x', L.map(([e, i]) => dondeEje(e, i, true)).join('. ')); panel3();
  }
}
/* Después de soltar un cuarto sobre otro: ofrece la otra manera, abrirse espacio o intercambiar. */
function otraForma(q, abrio) {
  const junto = abrio ? q.s.junto : 0, como = abrio ? 'cambia' : 'abre', R = P.sueltaEn(q.base, q.id, ...q.en_, q.sobre, como), sirve = R?.S && (abrio ? R.con : R.abre); if (!sirve) { P.usa(S); return false; } P.usa(S); const a = N[q.id]?.n || 'El cuarto', b = minus(P.nombres(q.base)[q.sobre]?.n || 'el otro');
  avisa(abrio ? `${a} se abrió espacio ${junto ? 'junto a' : 'en'} ${b}.` : `${a} y ${b} cambiaron de lugar.`, abrio ? 'Mejor intercambiar' : 'Mejor abrir espacio', () => { if (hist[pos - 1] === undefined) return; vuelve(-1); sel = { k: 'c', id: q.id }; confirma(conPuerta(q.dos ? conPuerta(R.S, q.dos) : R.S, q.id), { anima: true }, q.base); otraForma(q, !abrio); }); return true;
}
function suelta(cancela) {
  const q = gesto; if (!q) return; clearTimeout(q.sosten); aparta(false);
  if (q.k === 'lado' || q.k === 'lote') { if (q.rAF) { cancelAnimationFrame(q.rAF); if (!cancela && q.q) mideLote(q, q.q); } gesto = null; mesa.classList.remove('midiendo'); for (const e of [g.L, g.T]) e.removeAttribute('transform'); esconde(); const D = S; S = q.base; if (cancela) return pinta(); if (q.k === 'lado') sel = { k: 'l', l: q.l }; return ocupa(() => terreno(q.k === 'lote' ? { a: D.a, b: D.b } : { l: D.l })); }
  bota(); if (q.rAF) { cancelAnimationFrame(q.rAF); q.rAF = 0; if (!cancela && q.q && q.k !== 'toque') arrastra(q.q); } gesto = null;
  if (q.k === 'toque') { if (!cancela) toca(q); return; } if (q.k === 'paseo') return; g.F.innerHTML = ''; mesa.classList.remove('lleva');
  if (q.k === 'cuarto' && !q.q) cancela = true;                // presionó y soltó sin moverlo
  if (cancela) { S = q.base; deduce(); pinta(); panel2(); panel3(); return; }
  if (q.k === 'cuarto') {
    const r = cuarto(q.id), t = /translate\((\S+) (\S+)\)/.exec(g.F.getAttribute('transform') || ''); g.F.removeAttribute('transform'); esconde(); let dicho = !q.s; if (!q.s) avisa(q.poco ? `En ese espacio quedan ${q.poco.map(v => M(Math.max(0, v))).join(' × ')} m y ${minus(N[q.id].n)} no alcanza.` : 'Ahí no entra. Prueba en otro lugar.');
    if (q.clave === clave(q.base) || !q.s) { S = q.base; deduce(); pinta(); panel2(); } else { const A = P.juntas(q.base, P.vanos(q.base), q.id).map(j => j.id); dicho = confirma(conPuerta(q.dos ? conPuerta(S, q.dos) : S, q.id), {}, q.base); if (q.sobre) dicho = otraForma(q, !!q.s.abre) || dicho; if (!dicho && q.s.solo) { dicho = true; avisa(`En ese espacio entra ${minus(N[q.id].n)}. ${N[q.s.solo].n} se quedó en su sitio.`, 'Deshacer', () => vuelve(-1)); } const F = /^(sala|comedor|salacomedor|cocina)$/, j = !dicho && F.test(r.t) && P.juntas(S, V, q.id).find(j => !j.abierta && !A.includes(j.id) && F.test(cuarto(j.id).t)); if (j) { dicho = true; avisa(`${N[q.id].n} y ${minus(N[j.id].n)} comparten pared.`, 'Quitar la pared', () => { sel = { k: 'c', id: q.id }; HACE.junta({ id: j.id, v: 1 }); }); } }
    if (t && !quieto.matches) $(`.cuarto[data-id="${q.id}"]`, g.C)?.animate([{ transform: `translate(${+t[1] + q.r.x - r.x}px,${+t[2] + q.r.y - r.y}px)` }, { transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2,.8,.3,1)' }); di(`${N[q.id]?.n}${q.dos ? ` y ${N[q.dos]?.n}` : ''} movido${q.dos ? 's' : ''}`); if (q.con) vistas[2] = 1; return dicho || pista(2);
  }
  if (S === q.base) return pinta(); if (q.k === 'pared') esconde(); if (q.k === 'eje') { const A = P.tapadas(q.base, q.G).length; pista(); tocado = true; pon(S); const B = tapadas_(); if (B.length > A) avisa(`${B[0][0]} se queda sin ${B[0][1]}: ahí la tapa una columna.`, 'Deshacer', () => vuelve(-1)); return; } if (q.k === 'pared') return confirma(S, {}, q.base); tocado = true; pon(S);
}
const clave = D => D.c.map(c => [c.x, c.y, c.w, c.h]).join();
function toca(q) {
  const o = q.obj, p = q.p; if (flotante() && !o && !sel && !modo) { if (!q.cerro) limpia(!document.body.classList.contains('limpia')); return; } limpia(false);
  if (paso === 1) { if (o?.k === 'campo') { const e = $('#' + o.id); sel = null; panel1(); pinta(); e.focus({ preventScroll: true }); return e.select(); } sel = o?.k === 'lado' ? { k: 'l', l: o.l } : null; pinta(); return panel1(); }
  if (paso === 3) { sel = !o ? null : o.k === 'eje' ? { k: 'e', e: o.ei[0], i: o.ei[1] } : { k: 'n', i: o.ij[0], j: o.ij[1] }; g.E.setAttribute('class', ''); pinta(true); panel3(); return; }
  if (paso !== 2) return;
  if (modo === 'p' || modo === 'v') { if (modo === 'p' && P.entreCamas(S, V, p.x, p.y)) return avisa('Entre dos dormitorios no va puerta: a cada uno se entra desde el hall.'); const s = P.ponVano(S, V, modo, p.x, p.y, modo === 'p' ? 90 : 120); if (!s || s.d > Math.max(80, 34 * u)) return avisa(modo === 'v' ? 'Toca una pared que dé a la calle, al retiro o a un patio.' : 'Toca más cerca de una pared.'); modo = null; tocado = true; sel = { k: 'v', de: s.id, m: s.i }; pista(); return pon(s.S); }
  if (modo === 'L') { let g = null; zonas.forEach(({ R }, i) => { const d = Math.hypot(Math.max(R.x - p.x, 0, p.x - R.x - R.w), Math.max(R.y - p.y, 0, p.y - R.y - R.h)); if (d < 20 * u && (!g || d < g.d || d === g.d && R.w * R.h < g.n)) g = { d, i, n: R.w * R.h }; }); return g ? tomaZona(g.i) : avisa('Toca una de las zonas marcadas con +.'); }
  if (modo === 'm') { sel = o?.k === 'mueble' ? { k: 'm', id: amoblando, i: o.i } : null; }
  else if (o?.k === 'pared') return; else sel = !o ? null : o.k === 'vano' ? marca(o.v) : { k: 'c', id: o.id, a: cuarto(o.id)?.al ? trozoEn(cuarto(o.id), p) : undefined };
  pinta(); panel2(); if (sel?.k === 'c' && cuarto(sel.id)?.t !== 'escalera') pista(3);
}
const FLECHA = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
svg.addEventListener('keydown', e => {                          // teclado: flechas mueven, con Mayús cambian el tamaño, Supr quita
  const F = FLECHA[e.key], x = e.target.dataset, entra = e.key === 'Enter' || e.key === ' ', borra = e.key === 'Delete' || e.key === 'Backspace';
  if (modo === 'L') { if (e.key === 'Escape') { e.preventDefault(); return HACE.listo(); } if (entra && x.zona != null) { e.preventDefault(); tomaZona(+x.zona); } return; }
  if (paso === 3 && (x.eje || x.nudo)) {
    const [a, b] = pares(x.eje || x.nudo), s = x.eje ? { k: 'e', e: a, i: b } : { k: 'n', i: a, j: b }; if (!F && !entra && !borra) return; e.preventDefault(); sel = s; if (entra) { pinta(true); return panel3(); } if (borra) return HACE['acc-x']();
    const e1 = F[0] ? 0 : 1, i = x.eje ? (a === e1 ? b : -1) : e1 ? b : a; if (i < 0) return; const L = e1 ? G.Y : G.X; for (let k = 1; k < 9; k++) { const D = P.mueveEje(S, G, e1, i, L[i].c + (F[0] + F[1]) * 5 * k), n = D.e[e1 ? 'Y' : 'X'][i]; if (Math.abs(n.c - L[i].c) > .2) { tocado = true; pon(D); return di(dondeEje(e1, i)); } } return;
  }
  const c = e.target.closest('.cuarto'); if (!c || paso !== 2) return; const id = +c.dataset.id, r = cuarto(id);
  if (entra) { e.preventDefault(); sel = { k: 'c', id }; pinta(); panel2(); } else if (borra) { e.preventDefault(); quita(id); }
  else if (F) {
    e.preventDefault(); sel = { k: 'c', id }; const I = V.int.get(id); if (e.shiftKey) { const D = P.mide(S, id, F[0] ? 0 : 1, (F[0] ? I.w : I.h) + (F[0] + F[1]) * 10); return D === S ? null : confirma(D); }
    for (let k = 1; k < 90; k++) { const s = P.suelta(S, id, r.x + F[0] * 10 * k, r.y + F[1] * 10 * k), n = s && s.S.c.find(q => q.id === id); if (n && (n.x - r.x) * F[0] + (n.y - r.y) * F[1] > 0) return confirma(conPuerta(s.S, id), { anima: true }); }
    const e1 = F[0] ? 0 : 1, [p, s, o, t] = [['x', 'w', 'y', 'h'], ['y', 'h', 'x', 'w']][e1], q = F[0] + F[1], L = S.c.filter(c => c !== r && (q > 0 ? c[p] >= r[p] + r[s] : c[p] + c[s] <= r[p]) && c[o] < r[o] + r[t] && r[o] < c[o] + c[t]).sort((a, b) => Math.abs(a[p] - r[p]) - Math.abs(b[p] - r[p]));   // sin sitio libre: se intercambia con el vecino de ese lado
    for (const c of L) { const D = P.permuta(S, id, c.id); if (D) { confirma(conPuerta(D, id), { anima: true }); return di(`Intercambiado con ${N[c.id].n}`); } } di('Ahí no entra');
  }
});
addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.key === 'Escape' && !$('#menu').hidden) return abreMenu(false); if (e.key === 'Escape' && (sel || modo)) HACE.listo(); else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); vuelve(e.shiftKey ? 1 : -1); } });

/* ---------- Muebles ---------- */
let amoblando = null;
function ponPiezas(r, L, sin) { const I = V.int.get(r.id), D = { ...S, c: S.c.map(q => q.id === r.id ? { ...q, f: { w: Math.round(I.w), h: Math.round(I.h), p: L.map(({ k, x, y, r, l, f }) => ({ k, x: Math.round(x), y: Math.round(y), r, ...(l ? { l } : {}), ...(f ? { f } : {}) })) } } : q) }; tocado = true; if (sin) { S = D; deduce(); pinta(); } else pon(D); }
const piezas = () => P.amuebla(cuarto(amoblando), V, amoblando === gran);
function abreMuebles(id) { modo = 'm'; amoblando = id; sel = null; sub = null; panel2(); encuadra(true); pista(4); }
function cierraMuebles() { modo = null; sel = amoblando ? { k: 'c', id: amoblando } : null; amoblando = null; panel2(); encuadra(true); pista(); }

/* ---------- Mensajes sobre el plano ---------- */
const tostada = $('#tostada'), pistas = { L: 'Toca el espacio que quieres sumar', 1: 'Toca un cuarto para cambiar sus medidas. Mantenlo presionado para moverlo', 2: 'Suéltalo sobre otro para abrirse espacio, o en su centro para intercambiarlos', 3: 'Jala los bordes para cambiar el tamaño', 4: 'Arrastra cada mueble a su lugar', 5: 'Arrastra un eje para moverlo', 6: 'Jala los linderos y los retiros', p: 'Toca la pared donde va la puerta', v: 'Toca una pared que dé al aire libre' }, vistas = {};
let reloj;
function avisa(t, rot, f) { esconde(); $('span', tostada).textContent = t; const b = $('button', tostada); b.hidden = !rot; b.textContent = rot || ''; b.onclick = () => { tostada.hidden = true; f(); }; tostada.hidden = false; clearTimeout(reloj); reloj = setTimeout(() => tostada.hidden = true, rot ? 9000 : Math.max(3800, t.length * 62)); }
const di = t => { $('#voz').textContent = t; }, esconde = () => { $('#pista').hidden = true; };
function pista(k, t, ms = typeof k === 'number' ? 5600 : 0) { const p = $('#pista'); if (!k || (vistas[k] && typeof k === 'number')) { p.hidden = true; return; } if (k !== 'x') vistas[k] = 1; tostada.hidden = true; p.textContent = t || pistas[k]; p.hidden = false; clearTimeout(p._t); if (ms) p._t = setTimeout(esconde, ms); }

/* ---------- Paso 1: terreno ---------- */
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; }, f1 = $('#frente'), f2 = $('#fondo'), opuesto = { i: 'd', d: 'i' };
const pega = (D, ks) => ({ ...D, l: { ...D.l, ...Object.fromEntries([...ks].filter(k => D.l[k].t !== 'v').map(k => [k, { t: 'a', r: 0 }])) } }), cabe = D => P.casa(D).c.length > 0;
/* Cuando con esos retiros no entra la casa: lo que menos cambia y ya la deja entrar. */
function salida() {
  const que = S.np > 1 ? `una casa de ${S.np === 2 ? 'dos' : 'tres'} plantas con su escalera` : 'una vivienda cómoda', base = `Con estos retiros no entra ${que}. `, un = 'id'.split('').find(k => S.l[k].t === 'l' && cabe(pega(S, k)));
  if (un) return { t: base + `Si te adosas al costado ${un === 'i' ? 'izquierdo' : 'derecho'}, sí.`, b: `Adosar a la ${un === 'i' ? 'izquierda' : 'derecha'}`, f: () => terreno({ l: pega(S, un).l }) };
  if ('id'.split('').some(k => S.l[k].t === 'l') && cabe(pega(S, 'id'))) return { t: base + 'Si te adosas a los dos costados, sí.', b: 'Adosar a los dos costados', f: () => terreno({ l: pega(S, 'id').l }) };
  if (S.np > 1 && cabe({ ...S, np: 1 })) return { t: base + 'De una planta, sí.', b: 'Dejarla en una planta', f: () => cambiaPlantas(1) };
  return { t: base + 'Reduce un retiro o revisa las medidas.' };
}
function llenaTerreno(todo) {
  const pone = (e, v) => { if (todo || document.activeElement !== e) e.value = M(v); }; pone(f1, S.a); pone(f2, S.b); for (const r of $$('[name=np]')) r.checked = +r.value === S.np;
  const w = Math.max(0, S.a - S.l.i.r - S.l.d.r), h = Math.max(0, S.b - S.l.p.r - S.l.f.r); $('#cuentaLote').textContent = `${M(w)} × ${M(h)} m`;
  anterior(); const hay = P.plantas(S).some(c => c.length), no = $('#estrecho'); no.hidden = hay; $('#sigue1').disabled = !hay; $('#sigue1').textContent = tocado ? 'Volver a mi casa' : 'Elegir ambientes'; $('#sigue1').dataset.paso = tocado ? 2 : 1.5; $('#otros1').hidden = !tocado || !hay; if (hay) return;
  const o = salida(), bo = $('button', no); $('p', no).textContent = o.t; bo.hidden = !o.f; bo.textContent = o.b || '';
}
/* Cambia el terreno. Si la persona no ha tocado la casa, se arma otra a la medida; si ya la ajustó, se conserva mientras entre. raiz: el diseño antes de empezar a teclear. */
let raiz = null;
function terreno(x, sin) {
  const nL = cuantasL(), base = raiz || { S, tocado }, r = P.mudanza(base.S, { ...base.S, ...x }, base.tocado); if (base.tocado && r.que !== 'nueva') { const y = P.daPasos(base.S, r.S); r.S = y.S; if (y.que === 're') r.que = 're'; } S = r.S; tocado = base.tocado && r.que !== 'nueva'; if (sel?.k !== 'l') sel = null; if (!tocado) { opciones = []; falto = null; if (!pidio) pedido = null; } deduce(); if (!sin) { raiz = null; anota(); } llenaTerreno(!sin); pisos(); panel1(); if (sel?.k !== 'l' || !movil.matches) encuadra(false); else { pinta(); entera(true); } panel2(); if (!tocado && pidio) arma();
  if (!sin && r.que) avisa(r.que === 're' ? 'Reacomodé la casa para que entre en el terreno.' : !P.plantas(S)[0].length ? 'Con esas medidas tu casa ya no entra.' : 'Esa casa ya no entra. Armé otra a la medida de este terreno.', 'Deshacer', () => { vuelve(-1); tocado = true; }); if (!sin) cuidaL(nL);
}
let tecleo; const alTeclear = () => { const a = num(f1.value), b = num(f2.value), ok = a >= 5 && a <= 40 && b >= 6 && b <= 100; $('#malLote').hidden = ok || a == null || b == null || !f1.value || !f2.value; clearTimeout(tecleo); if (!ok) return; raiz ||= { S, tocado }; tecleo = setTimeout(() => terreno({ a: Math.round(a * 100), b: Math.round(b * 100) }, true), 180); };
for (const f of [f1, f2]) {
  f.addEventListener('input', alTeclear); f.addEventListener('focus', () => f.select());
  f.addEventListener('change', () => { clearTimeout(tecleo); $('#malLote').hidden = true; const a = Math.round(tope(num(f1.value) ?? S.a / 100, 5, 40) * 100), b = Math.round(tope(num(f2.value) ?? S.b / 100, 6, 100) * 100), q = raiz?.S || S; if (q.a === a && q.b === b && !raiz) return llenaTerreno(true); terreno({ a, b }); });
}
/* El lado que se tocó en el plano: retiro, adosada u otra vía. */
const LADO = { f: 'Frente', p: 'Atrás', i: 'Costado izquierdo', d: 'Costado derecho' };
function panel1() {                                            // una sola tarjeta para los cuatro lados: retiro, adosada u otra vía
  const c = $('#cajaLado'), k = paso === 1 && sel?.k === 'l' ? sel.l : null; c.hidden = !k; $('#abreRet').setAttribute('aria-expanded', !!k); if (paso === 1) elige(!!k); if (!k) { c.innerHTML = ''; return; } const L = S.l[k];
  llenaCaja(c, seg('cual', 'Lado del terreno', [['f', 'Frente'], ['p', 'Atrás'], ['i', 'Izquierda'], ['d', 'Derecha']], k).replace('"seg"', '"seg lados"') + (k === 'f' ? '' : seg('lado', `Qué hay ${k === 'p' ? 'atrás' : `a la ${k === 'i' ? 'izquierda' : 'derecha'}`}`, [['l', 'Con retiro'], ...(k === 'p' ? [] : [['a', 'Adosada']]), ['v', 'Otra vía']], L.t)) +
    `<div class="medio">${L.t === 'a' ? '<p class="ayuda">La casa va pegada a ese lindero.</p>' : medida('Retiro (m)', 'ret', L.r) + (S.np > 1 ? medida('Volado (m)', 'vol', P.volado(S, k)) : '')}${S.np > 1 ? medida(S.np > 2 ? 'Alto planta baja (m)' : 'Alto de piso a piso (m)', 'al0', S.al[0]) : ''}${S.np > 2 ? medida('Alto segunda (m)', 'al1', S.al[1]) : ''}<button type="button" class="sec" data-act="listo">Listo</button></div><p class="nota">Son un punto de partida: tu municipio confirma los de tu zona.</p>`, 'l' + k + L.t + S.np);
}
function ponLado(k, t) {                                       // donde hay vía no se adosa: el adosamiento pasa al otro costado
  const l = { ...S.l }, o = opuesto[k], era = l[k].t === 'a'; l[k] = t === 'v' ? { t, r: 300 } : t === 'a' ? { t, r: 0 } : { t: 'l', r: 200 }; if (t === 'v' && era && l[o].t === 'l') l[o] = { t: 'a', r: 0 }; ocupa(() => terreno({ l }));
}
for (const e of $$('[name=np]')) e.addEventListener('change', () => cambiaPlantas(+e.value));
$('#estrecho button').addEventListener('click', () => salida().f?.());

/* ---------- Los ambientes de cada planta ---------- */
/* pedido: cuántos cuartos de cada tipo se quieren por planta. pidio: si la persona cambió algún número. falto: qué no entró en la última propuesta. */
/* anclas: por planta, qué lleva cada dormitorio puertas adentro: { b: baño propio, w: walk-in closet, j: al walk-in se entra por el baño, o va en el mismo ambiente si falta ancho }. Los números de la lista ya los cuentan. */
let anclas = [], pedido = null, pidio = false, falto = null, enP = 0, turno = 0, espera;
const PIDE = [['sala', 'comedor', 'salacomedor', 'cocina', 'recibidor', 'dormitorio', 'bano', 'medio', 'lavanderia', 'garaje', 'estudio', 'bodega', 'porche', 'patio', 'local', 'estar', 'vestidor'], ['dormitorio', 'bano', 'estar', 'balcon', 'vestidor', 'estudio', 'terraza', 'lavanderia', 'medio', 'bodega', 'sala', 'comedor', 'salacomedor', 'cocina']];
const VARIOS = { dormitorio: 'Dormitorios', bano: 'Baños completos', medio: 'Medios baños', salacomedor: 'Sala y comedor juntos', garaje: 'Garaje para un auto', vestidor: 'Walk-in closets', recibidor: 'Recibidor en la entrada' }, MAXI = { recibidor: 1, dormitorio: 6, bano: 6, local: 3, vestidor: 6 };
const tiene = g => { const j = !!g && (g.por || !!g.b?.wi && !g.w); return { b: !!g?.b, w: !!g?.w && !j, j }; };
const deCasa = D => { anclas = P.plantas(D).map(C => { const G = P.grupos(C), L = C.filter(r => r.t === 'dormitorio').map(d => { const g = G.find(g => g.d.id === d.id); return tiene(g); }); return L; }); return P.plantas(D).map((C, k) => { const n = P.cuenta(C); for (const g of P.grupos(C)) if (g.por && !--n.vestidor) delete n.vestidor; delete n.pasillo; delete n.escalera; if (!k && D.np > 1 && D.es.b) { const t = D.es.b === 1 ? 'medio' : 'bodega'; n[t] = (n[t] || 0) + 1; } return n; }); };
const cuantas = (k, q) => (anclas[k] || []).filter(a => a[q]).length;
/* Después de tocar un número: una fila por dormitorio, y ningún dormitorio con un baño o un walk-in que ya no está. */
function cuadraAnclas(k) {
  const f = pedido[k], A = anclas[k] ||= [], n = f.dormitorio || 0; while (A.length > n) A.pop(); while (A.length < n) A.push({ b: false, w: false, j: false });
  for (const [q, t] of [['b', 'bano'], ['w', 'vestidor']]) for (let i = A.length - 1; i >= 0 && cuantas(k, q) > (f[t] || 0); i--) { A[i][q] = false; if (q === 'b') A[i].j = false; }
}
/* El pedido como lo entiende el motor: cada dormitorio con lo suyo es una sola pieza. */
const conAnclas = () => pedido.map((f, k) => { const n = { ...f }, va = (t, d) => { n[t] = (n[t] || 0) + d; if (!n[t]) delete n[t]; }; for (const a of anclas[k] || []) if (a.b || a.w) { va('dormitorio', -1); if (a.b) va('bano', -1); if (a.w) va('vestidor', -1); va(a.j ? 'suitei' : a.b && a.w ? 'suite' : a.b ? 'suiteb' : 'suitew', 1); } return n; });
const ocupado = si => { $('#armando').hidden = !si; mesa.classList.toggle('arma', si); };
/* Arma la casa con lo pedido. Trabaja en ratos cortos para que la pantalla siga respondiendo; si se pide otra cosa mientras tanto, empieza de nuevo. */
function arma(como) {                                          // como: 'mas' busca alternativas a la casa que se ve; 'otra', una distinta de la que la persona ajustó
  clearTimeout(espera); pedido ||= deCasa(S); const t = ++turno, base = { ...P.enPlanta(S, 0), c: [], pl: [] }, w = P.propone(base, conAnclas(), como ? 5 : 4); ocupado(como !== 'mas');
  const sigue = () => { if (t !== turno) return; if (S.np !== base.np) return ocupado(false); const t0 = performance.now(); let r; do r = w.next(); while (!r.done && performance.now() - t0 < 22); P.usa(S); if (!r.done) return setTimeout(sigue); ocupado(false); llega_(r.value, como); }; setTimeout(sigue, 40);
}
/* Que el «Dormitorio 2» de la lista sea el «Dormitorio 2» del plano: los ordena como se pidieron. */
function enOrden(D) {
  for (let k = 0; k < D.np; k++) { const X = P.enPlanta(D, k), G = P.grupos(X.c), Q = X.c.filter(r => r.t === 'dormitorio'), es = d => { const g = G.find(g => g.d.id === d.id); const a = tiene(g); return a.j ? 4 : +a.b + 2 * a.w; }, O = []; for (const a of anclas[k] || []) { const i = Q.findIndex(d => es(d) === (a.j ? 4 : +a.b + 2 * a.w)); if (i >= 0) O.push(...Q.splice(i, 1)); } O.push(...Q); D = { ...X, c: X.c.map(r => r.t === 'dormitorio' ? O.shift() : r) }; }
  return P.enPlanta(D, 0);
}
function llega_(r, como) {
  let L = r.L.map(o => enOrden(o.S)); if (como) L = r.faltan.length || r.junto.length ? [] : L.filter(D => P.difieren(S, D) > 110);
  if (como === 'mas') { if (L.length && !tocado) { opciones = [P.enPlanta(S, 0), ...L].slice(0, 4); cual = 0; pintaOpciones(); if (!aMano && (paso === 1.5 || paso === 2)) encuadra(true); } return; }
  if (como && !L.length) return avisa('No encontré otra distribución mejor con esos mismos ambientes.');
  if (!L.length) { falto = r; if (paso === 1.5) panelPide(); return avisa('Con esos ambientes no sale una casa. Quita alguno o agrega otra planta.'); }
  if (como) L.sort((a, b) => (P.difieren(S, b, S.k) > 110) - (P.difieren(S, a, S.k) > 110));   // primero las que cambian lo que se está mirando
  const era = tocado, A = S, k = Math.min(paso !== 1.5 ? S.k : enP, S.np - 1); falto = r; opciones = L.slice(0, 4); cual = 0; tocado = false; sel = null; modo = null; pon(P.enPlanta(opciones[0], k)); aparece(); if (paso === 1.5) panelPide(); encuadra(true);
  const otra = como && cambiaEn(A); if (era) avisa(como ? `Armé otra distribución con los mismos ambientes${otra == null ? '' : `: cambia la ${minus(nivel(otra))}`}.` : 'Armé otra casa con esos ambientes.', 'Volver a la mía', () => vuelve(-1)); else di(`${opciones.length > 1 ? `${opciones.length} distribuciones` : 'Una distribución'} con esos ambientes`);
}
function pintaOpciones() { const c = $('#opciones'), si = opciones.length > 1 && !tocado && (paso === 1.5 || paso === 2) && !sel && !modo && !tarjeta; c.hidden = !si; if (si) $('#cualOp').textContent = `Opción ${cual + 1} de ${opciones.length}`; }
/* Si en la planta que se mira casi no cambió nada, en cuál sí. */
function cambiaEn(A) { if (S.np < 2 || P.difieren(A, S, S.k) > 60) return null; const d = P.plantas(S).map((_, k) => P.difieren(A, S, k)), m = Math.max(...d); return m > 60 ? d.indexOf(m) : null; }
function ponOpcion(i) { const A = S; cual = (i + opciones.length) % opciones.length; fija(P.enPlanta(opciones[cual], S.k)); recuerda(); deduce(); pinta(); aparece(); pisos(); panel2(); pintaOpciones(); encuadra(true); if (paso === 1.5) panelPide(); const k = cambiaEn(A); if (k != null) pista('x', `Cambia la ${minus(nivel(k))}`, 2600); else esconde(); }
/* Otra manera de repartir los mismos cuartos: primero las que ya están armadas. */
function otraVez() { abreTarjeta(null); if (opciones.length > 1 && !tocado) return ponOpcion(cual + 1); if (tocado) respalda(P.codifica(S)); pedido = deCasa(S); arma('otra'); }
function pideMas(t, d) {
  const f = pedido[enP]; f[t] = tope((f[t] || 0) + d, 0, MAXI[t] || 2); if (!f[t]) delete f[t]; cuadraAnclas(enP); pidio_(); di(`${VARIOS[t] || P.TIPOS[t].n}: ${f[t] || 0}`);
}
function pidio_() { pidio = true; falto = null; if (tocado) respalda(P.codifica(S)); panelPide(); clearTimeout(espera); turno++; ocupado(false); if (pedido.some(f => Object.keys(f).length)) espera = setTimeout(() => arma(), 320); }
/* Baño propio o walk-in de un dormitorio. Usa uno suelto de esa planta; si no hay, lo agrega. El único baño queda para los demás dormitorios. */
function ancla(i, q) {
  const f = pedido[enP], A = anclas[enP], a = A[i], menos = t => { if (f[t] && !--f[t]) delete f[t]; };
  const pon = (q, t) => { if (a[q]) return; a[q] = true; const libres = (f[t] || 0) - cuantas(enP, q) + 1, resto = q === 'b' && A.some(o => !o.b) ? 1 : 0; if (libres <= resto) f[t] = Math.min(MAXI[t], (f[t] || 0) + 1); if (cuantas(enP, q) > (f[t] || 0)) a[q] = false; };
  const sinW = () => { if (a.w) { a.w = false; menos('vestidor'); } };   // un walk-in suelto no sirve: se va del pedido
  if (q === 'j') { if (a.j) a.j = a.b = false; else { sinW(); pon('b', 'bano'); a.j = a.b; } }
  else if (q === 'w') { if (a.w) sinW(); else { a.j = false; pon('w', 'vestidor'); } }
  else if (a.j) a.j = false; else if (a.b) a.b = false; else pon('b', 'bano');
  pidio_(); di(`${$$('.anclas span')[i]?.textContent || 'Dormitorio'}: ${[a.j ? 'baño con walk-in closet, al que se entra por el baño' : a.b && 'baño propio', a.w && 'walk-in closet'].filter(Boolean).join(' y ') || 'sin baño ni walk-in propios'}`);
}
function panelPide(todo) {
  if (paso !== 1.5) return; if (!pedido || pedido.length !== S.np) { pedido = deCasa(S); todo = true; } enP = Math.min(enP, S.np - 1); const c = $('#pide'), f = pedido[enP], q = P.cuentas(S, conAnclas())[enP], no = t => (falto?.faltan || []).filter(x => x.k === enP && x.t === t).length;
  if (todo || c.dataset.k !== enP + '/' + S.np) { c.dataset.k = enP + '/' + S.np; c.scrollTop = 0; c.innerHTML = PIDE[enP ? 1 : 0].map(t => { const n = VARIOS[t] || P.TIPOS[t].n; return `<li data-t="${t}">${icono((FICHAS.find(x => x[0] === t) || [])[1] || ['0 0 1 1', ''])}<span class="que">${n}<small></small></span><div class="cuenta" role="group" aria-label="${n}"><button type="button" data-pide="${t}" data-d="-1" aria-label="Quitar ${P.TIPOS[t].n.toLowerCase()}">−</button><output></output><button type="button" data-pide="${t}" data-d="1" aria-label="Agregar ${P.TIPOS[t].n.toLowerCase()}">+</button></div>${t === 'dormitorio' ? '<div class="anclas"></div>' : ''}</li>`; }).join(''); }
  cuadraAnclas(enP); const A = anclas[enP], ca = $('.anclas', c), van = pedido.slice(0, enP).reduce((n, f) => n + (f.dormitorio || 0), 0), marca = van + JSON.stringify(A); if (ca && ca.dataset.v !== marca) {
    if (ca.children.length !== A.length || ca.dataset.van !== '' + van) ca.innerHTML = A.map((_, i) => `<div role="group" aria-label="Dormitorio ${van + i + 1}"><span>Dormitorio ${van + i + 1}</span><button type="button" data-ancla="${i}" data-q="b">Baño propio</button><button type="button" data-ancla="${i}" data-q="w" >Walk-in closet</button><button type="button" data-ancla="${i}" data-q="j" aria-label="Baño con walk-in closet, al que se entra por el baño">Baño con walk-in</button></div>`).join('');
    for (const b of $$('button', ca)) { const a = A[b.dataset.ancla], q = b.dataset.q; b.setAttribute('aria-pressed', q === 'b' ? a.b && !a.j : a[q]); } ca.dataset.v = marca; ca.dataset.van = van;
  }
  for (const li of c.children) { const t = li.dataset.t, n = f[t] || 0, m = no(t), [a, b] = $$('button', li); $('output', li).textContent = n; li.classList.toggle('hay', n > 0); li.classList.toggle('fuera', m > 0); const den = t === 'bano' ? cuantas(enP, 'b') : t === 'vestidor' ? cuantas(enP, 'w') : 0; $('small', li).textContent = !m ? (!den ? '' : den >= n ? (n > 1 ? 'Dentro de los dormitorios' : 'Dentro de un dormitorio') : `${den} dentro de ${den > 1 ? 'dormitorios' : 'un dormitorio'}`) : m >= n ? 'No entró' : `${m === 1 ? 'Uno no entró' : `${m} no entraron`}`; a.disabled = !n; b.disabled = n >= (MAXI[t] || 2); }
  const e = $('#enPlanta'); e.hidden = S.np < 2; e.innerHTML = S.np < 2 ? '' : NIVELES[S.np].map((n, k) => `<button type="button" data-enp="${k}" aria-pressed="${k === enP}"><span>${n}</span></button>`).join('');
  const x = q.pide / Math.max(1, q.hay), T = q.pide > q.hay * 1.03 ? (q.sostiene ? `Piden unos <b>${m2(q.pide)} m²</b> y lo que hay abajo sostiene unos ${m2(q.hay)} m². Agrega ambientes en la planta baja.` : `Piden unos <b>${m2(q.pide)} m²</b> y en esta planta puedes construir ${m2(q.hay)} m².`) : `Ocupan unos <b>${m2(q.pide)} m²</b> de ${m2(q.hay)} m² posibles.`;
  $('#medidor').innerHTML = `<div class="nivel${x > 1.03 ? ' pasa' : x > .92 ? ' justo_' : ''}"><i style="width:${Math.min(100, x * 100).toFixed(0)}%"></i></div><p>${T}</p>`; const dice = loQueSalio(), pie = $('#cuentaPide'); pie.innerHTML = dice; pie.classList.toggle('simple', dice.startsWith('Tu casa')); const vacio = !pedido.some(f => Object.keys(f).length); $('#sigue2').disabled = vacio; $('#sigue2').textContent = tocado ? 'Volver a mi casa' : 'Ver mi casa';
}
/* En palabras, qué hizo la propuesta con lo pedido. */
function loQueSalio() {
  if (!pedido.some(f => Object.keys(f).length)) return 'Agrega el primer ambiente.'; const r = falto, L = []; if (r) {
    const n = {}; for (const { t } of r.faltan) n[t] = (n[t] || 0) + 1; if (r.faltan.length) L.push(`No entró todo. Quedó afuera: ${junta(Object.entries(n).map(([t, c]) => c > 1 ? `${c} ${(VARIOS[t] || P.TIPOS[t].n + 's').toLowerCase()}` : P.TIPOS[t].n.toLowerCase()))}. ${S.np < 3 ? 'Quita algo, agrega otra planta o reduce un retiro.' : 'Quita algo o reduce un retiro.'}`);
    if (r.junto.length) L.push('Puse sala y comedor en un solo espacio para que entre lo demás.'); if (r.solto) L.push('No pude dejar los baños o walk-in pegados a su dormitorio.'); if (r.bajo) L.push(`${r.bajo === 1 ? 'El medio baño' : 'La bodega'} va bajo la escalera.`); if (S.np < 2 && P.cuenta(S.c).patio > (pedido[0].patio || 0)) L.push('Agregué un patio para dar luz a los dormitorios.');
  } if (L.length) return L.join(' '); const R = P.resumen(S); return `Tu casa: <b>${m2(R.area)} m²</b>${S.np > 1 ? ` en ${S.np} plantas` : ''}.`;
}
$('#pide').addEventListener('click', e => { const q = e.target.closest('[data-ancla]'); if (q) return ancla(+q.dataset.ancla, q.dataset.q); const b = e.target.closest('[data-pide]'); if (b && !b.disabled) pideMas(b.dataset.pide, +b.dataset.d); });
$('#enPlanta').addEventListener('click', e => { const b = e.target.closest('[data-enp]'); if (!b) return; enP = +b.dataset.enp; if (S.k !== enP && P.plantas(S)[enP]) vePlanta(enP); else panelPide(true); $(`[data-enp="${enP}"]`)?.focus({ preventScroll: true }); });

/* ---------- Paso 2: la casa ---------- */
const icono = d => `<svg viewBox="${d[0]}" aria-hidden="true"><path d="${d[1]}"/></svg>`, dib = (k, m = 6) => { const q = P.MUEBLES[k]; return [`${-m} ${-m} ${q.w + 2 * m} ${q.h + 2 * m}`, q.d(q.w, q.h)]; };
const PUERTA = ['-8 -8 116 116', 'M0 100H16M100 100V6A94 94 0 0 0 6 100M100 100h0'], VENTANA = ['-6 -6 112 112', 'M0 38H100V62H0zM0 50H100'];
const FICHAS = [['dormitorio', dib('cama2')], ['bano', dib('inodoro')], ['bajo', ['-6 -6 112 112', 'M0 100V80H20V60H40V40H60V20H80V0H100V100zM66 60h18v14H66zM75 74a10 12 0 1 0 .1 0z']], ['cocina', dib('estufa')], ['sala', dib('sofa2')], ['comedor', dib('mesa4')], ['p', PUERTA], ['v', VENTANA], ['recibidor', ['-6 -6 112 112', 'M0 0H100V100H78M42 100H0V0M42 100V64A36 36 0 0 1 78 100M60 52V14M48 26L60 14L72 26']], ['estar', dib('sillon')], ['balcon', ['-6 -6 112 112', 'M0 0V74H100V0M0 60H100M20 60V74M40 60V74M60 60V74M80 60V74']], ['terraza', dib('redonda')], ['vestidor', dib('closet', 10)], ['lavanderia', dib('lavadora')], ['medio', dib('lavamanos')], ['garaje', dib('auto', 16)], ['porche', dib('hamaca', 12)], ['patio', dib('arbol', 4)], ['+', ['-6 -6 112 112', 'M0 100V80H20V60H40V40H60V20H80V0H100V100zM10 30L40 0M40 0H22M40 0V18']], ['estudio', dib('escritorio')], ['pasillo', ['-6 -6 112 112', 'M28 0V100M72 0V100M50 84V22M38 36L50 20L62 36']], ['bodega', dib('estante')], ['local', dib('mostrador')], ['salacomedor', dib('mesa6')]];
const RUBRO = { L: 'Ampliar', p: 'Puerta', v: 'Ventana', '+': 'Otra planta', bajo: 'Baño bajo escalera' }, ACC = { m: ['Muebles', dib('sillon')], p: ['Puerta', PUERTA], v: ['Ventana', VENTANA], g: ['Girar', ['0 0 24 24', 'M19 12a7 7 0 1 1-2.2-5.1M17 2v5h-5']], d: ['Duplicar', ['0 0 24 24', 'M8 8h12v12H8zM16 8V4H4v12h4']], x: ['Quitar', ['0 0 24 24', 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13']], l: ['Otro lado', ['0 0 24 24', 'M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4']], h: ['Abrir al revés', ['0 0 24 24', 'M12 3v18M8 7l-4 5 4 5M16 7l4 5-4 5']], e: ['Voltear', ['0 0 24 24', 'M12 3v18M8 7l-4 5 4 5M16 7l4 5-4 5']],
  D: ['Mover puerta', ['0 0 24 24', 'M4 21h16M8 21V4h8v17M13.5 12.5h.1M3 9l-2 2.500L3 14M21 9l2 2.500L21 14']], X: ['Eje vertical', ['0 0 24 24', 'M12 8v13M12 2a3 3 0 1 1 0 6a3 3 0 0 1 0-6M3 15h5M5.5 12.5v5']], Y: ['Eje horizontal', ['0 0 24 24', 'M8 12h13M2 12a3 3 0 1 1 6 0a3 3 0 0 1-6 0M15 4v5M12.5 6.5h5']], c: ['Poner columna', ['0 0 24 24', 'M7 7h10v10H7zM12 1v6M12 17v6M1 12h6M17 12h6']], r: ['Como las demás', ['0 0 24 24', 'M5 12a7 7 0 1 0 2.2-5.1M7 2v5h5']] };
const acc = (k, t = ACC[k][0]) => `<button type="button" class="util" data-act="acc-${k}">${icono(ACC[k][1])}<span>${t}</span></button>`;
const medida = (et, k, v, cm) => `<div class="medida"><span id="et_${k}">${et}</span><div><button type="button" data-act="menos" data-k="${k}" aria-label="Reducir ${et.toLowerCase()}">−</button><input data-k="${k}"${cm ? ' data-cm="1"' : ''} inputmode="decimal" autocomplete="off" aria-labelledby="et_${k}" value="${cm ? coma(v) : M(v)}"><button type="button" data-act="mas" data-k="${k}" aria-label="Aumentar ${et.toLowerCase()}">+</button></div></div>`;
const cab = (t, cierre = 'Listo') => `<div class="cab">${t}<button type="button" class="sec" data-act="listo">${cierre}</button></div>`;
const seg = (n, et, L, v) => `<div class="seg" role="radiogroup" aria-label="${et}">${L.map(([k, t]) => `<label><input type="radio" name="${n}" value="${k}"${String(k) === String(v) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
const aqui = k => { const T = P.TIPOS[k]; return !T || !(S.k ? T.baja : T.alta); };   // qué cuartos van en esta planta
function llenaCaja(c, o, que, otra) {                          // cambia el panel sin perder el foco ni el lugar de la lista
  const act = document.activeElement, d = c.contains(act) ? act.dataset : null, busca = d && (d.act ? `[data-act="${d.act}"]${d.k ? `[data-k="${d.k}"]` : ''}` : d.agrega ? `[data-agrega="${d.agrega}"]` : d.k ? `input[data-k="${d.k}"]` : act.name && act.type === 'radio' ? `[name="${act.name}"]:checked` : null), x = $('.fichas', c)?.scrollLeft || 0, y = $('.panel').scrollTop;
  c.innerHTML = o; if (c.dataset.que === que) { const f = $('.fichas', c); if (f) f.scrollLeft = x; } else if (!otra) $('.panel').scrollTop = 0; else $('.panel').scrollTop = y; c.dataset.que = que; if (busca) $(busca, c)?.focus({ preventScroll: true });
}
const boCol = () => { const b = $('#colB'); b.parentElement.hidden = !(paso === 2 && S?.e && !modo); b.setAttribute('aria-pressed', verCol); };
function chip() {  boCol();                                              // cuántas cosas hay por revisar, a la vista aunque el panel esté corto
  const c = $('#chip'), n = paso === 2 && !sel && !modo ? avisos.length + lejos.reduce((a, b) => a + b, 0) : 0; c.hidden = !n || !!tarjeta; c.textContent = n === 1 ? '1 aviso' : `${n} avisos`;
}
function panel2() {
  const c = $('#caja'); if (!c || !S || paso !== 2) return; let o = '', que = ''; elige(!!(sel || modo)); if (movil.matches) return panelCelular(c);
  if (modo === 'm') {
    const r = cuarto(amoblando), L = piezas(), p = sel?.k === 'm' ? L[sel.i] : null, q = p && P.MUEBLES[p.k]; que = 'm' + r.t;
    o = cab(`<h2>Muebles de ${N[r.id].n.toLowerCase()}</h2>`) + (p ? `<p class="ayuda">${q.n}, ${M(p.l || q.w)} × ${M(p.f || q.h)} m</p><div class="fila2">${q.l ? medida('Largo', 'l', p.l || q.w) : ''}<div class="utiles">${acc('g')}${acc('x')}</div></div>` : `<div class="fichas">${P.SURTIDO[r.t].map(k => `<button type="button" class="ficha" data-pieza="${k}">${icono(dib(k, P.MUEBLES[k].w / 12))}<span>${P.MUEBLES[k].n}</span></button>`).join('')}</div>`) + (r.f ? '<button type="button" class="enlace" data-act="sugeridos">Volver a los muebles sugeridos</button>' : '');
  } else if (modo) { que = 'v'; o = cab(`<h2>${RUBRO[modo]}</h2>`, 'Cancelar') + `<p class="ayuda">${pistas[modo]}. ${modo === 'L' ? `Se une a ${minus(N[amplia].n)} sin pared en medio. Después jalas sus bordes para darle la forma que quieras.` : 'Luego puedes arrastrarla o cambiar su ancho.'}</p>`; }
  else if (sel?.k === 'v' && vano()) {
    const v = vano(), n = { p: 'Puerta', a: 'Paso abierto', v: 'Ventana', g: 'Portón', c: 'Puerta corrediza' }[v.k], otro = v.n.find(i => i != null && i !== v.de), en = i => N[i].n.toLowerCase(); que = 's';
    o = cab(`<h2>${v.ingreso ? 'Puerta de ingreso' : n}</h2>`) + `<p class="ayuda">${v.k === 'v' || otro == null ? `En ${en(v.de)}` : `Entre ${en(v.de)} y ${en(otro)}`}. <span class="amplio"> Arrástrala por la pared para moverla.</span></p><div class="fila2 hueco-f">${medida('Ancho', 'vano', v.b - v.a)}<div class="utiles">${v.k === 'p' ? acc('l') + acc('h') : ''}${v.k === 'a' ? `<button type="button" class="util" data-act="cierra">${icono(PUERTA)}<span>Poner puerta</span></button>` : ''}${deJunta(v) ? `<button type="button" class="util" data-act="acc-x">${icono(IC.pared)}<span>Poner pared</span></button>` : acc('x')}</div></div>`;
  } else if (sel?.k === 'c' && cuarto(sel.id)?.t === 'escalera') { que = 'z'; o = panelEscalera(cuarto(sel.id)); }
  else if (sel?.k === 'c' && cuarto(sel.id)) {
    const r = cuarto(sel.id), T = P.TIPOS[r.t], I = V.int.get(r.id); que = 'c';
    o = cab(`<label class="tipo"><span class="oculto">Uso del cuarto</span><select data-act="tipo">${Object.entries(P.TIPOS).filter(([k]) => k === r.t || (aqui(k) && k !== 'escalera')).map(([k, t]) => `<option value="${k}"${k === r.t ? ' selected' : ''}>${k === r.t ? N[r.id].n : t.n}</option>`).join('')}</select></label>`) +
      (r.al ? `<p class="ayuda">${m2(P.neta(r) / 1e4)} m² en total. ${ala(r) ? 'Medidas de la extensión:' : 'Medidas de la parte principal:'}</p>` : '') + `<div class="fila2 dos mas">${medida('Ancho', ala(r) ? 'aw' : 'w', ala(r) ? P.trozos(r)[ala(r)].w : I.w)}${medida('Largo', ala(r) ? 'ah' : 'h', ala(r) ? P.trozos(r)[ala(r)].h : I.h)}</div>` + (r.t === 'cocina' ? seg('ab', 'Tipo de cocina', [[1, 'Cocina abierta'], [0, 'Cerrada']], r.ab === 0 ? 0 : 1) : '') +
      `<div class="utiles">${botonesL(r, (k, t, ic) => `<button type="button" class="util" data-act="${k}">${icono(ic)}<span>${t}</span></button>`)}${P.SURTIDO[r.t].length ? acc('m') : ''}${T.abierto ? '' : acc('p') + acc('v')}${acc('g')}${acc('d')}${acc('x')}${P.remates(S, r.id).length ? `<button type="button" class="util" data-act="remata">${icono(IC.ocupa)}<span>Ocupar pasillo</span></button>` : ''}${boNom(r) ? `<button type="button" class="util" data-act="nombre">${icono(boNom(r)[1])}<span>${boNom(r)[0]}</span></button>` : ''}</div>` + (J => J.length ? `<div class="junta"><span class="tit">Paredes que se pueden quitar</span><div class="utiles">${J.map(j => `<button type="button" class="util" data-act="junta" data-id="${j.id}" data-v="${j.abierta ? 0 : 1}">${icono(j.abierta ? IC.pared : IC.abre)}<span>${j.abierta ? 'Poner' : 'Quitar'}: ${minus(N[j.id].s || N[j.id].n)}</span></button>`).join('')}</div></div>` : '')(P.juntas(S, V, r.id)) + lista(avisos.filter(a => a.id === r.id));
  } else { que = 'n' + S.k; o = `<div class="cab"><h2>${S.np > 1 ? `Arma la ${minus(nivel(S.k))}` : 'Arma tu casa'}</h2></div>` + fichas() + botones() + lista(avisos, lejos); }
  llenaCaja(c, o, que); chip(); pie2(); pintaOpciones();
}
const botonesL = (r, b) => (r.t === 'pasillo' && P.absorbe(S, r.id) ? b('unir', `Unir a ${minus(N[P.absorbe(S, r.id).id].s || '')}`, IC.une) : '') + b('amplia', 'Ampliar', IC.ele) + (ala(r) ? b('quitaAla', 'Quitar extensión', IC.menosL) : '');
const fichas = () => `<div class="fichas">${FICHAS.filter(([k]) => k === '+' ? S.np < 3 : k === 'bajo' ? S.np > 1 && !S.k && !S.es.b : aqui(k)).map(([k, d]) => `<button type="button" class="ficha" data-agrega="${k}">${icono(d)}<span>${RUBRO[k] || P.TIPOS[k].n}</span></button>`).join('')}</div>`;
const botones = () => `<div class="botones"><button type="button" class="sec" data-act="otra">Otra distribución</button><button type="button" class="sec" data-act="ordena">Reacomodar</button></div>`;
function pie2() { const R = P.resumen(S); $('#cuentaCasa').innerHTML = R.area ? `<b>${m2(R.area)} m²</b>${S.np > 1 ? ` en ${S.np} plantas` : ' de construcción'}<span>: ${P.lista(S)}</span>.` : 'Agrega el primer cuarto.'; $('[data-p="2"] .btn[data-paso]').disabled = !P.plantas(S)[0].length; }
/* En el celular el panel solo aparece como tarjeta; lo demás va en la barra. */
function panelCelular(c) {
  let o = '', que = tarjeta + S.k; const r = sel?.k === 'c' && cuarto(sel.id); if (tarjeta === 'tipo' && !r) tarjeta = null, clase('tarjeta', false);
  if (tarjeta === 'mas') o = `<div class="cab"><h2>${S.np > 1 ? `Agregar a la ${minus(nivel(S.k))}` : 'Agregar a tu casa'}</h2></div>` + fichas() + botones();
  else if (tarjeta === 'avisos') o = `<div class="cab"><h2>Por revisar</h2></div>` + (lista(avisos, lejos, 9) || '<p class="ayuda">Todo en orden en esta planta.</p>');
  else if (tarjeta === 'tipo') { que += r.id; o = `<div class="cab"><h2>Cambiar ${N[r.id].n.toLowerCase()} por</h2></div><div class="fichas">${FICHAS.filter(([k]) => P.TIPOS[k] && aqui(k) && k !== r.t).map(([k, d]) => `<button type="button" class="ficha" data-tipo="${k}">${icono(d)}<span>${P.TIPOS[k].n}</span></button>`).join('')}</div>`; }
  llenaCaja(c, o, que); chip(); pie2(); barra();
}

/* ---------- La barra del celular ---------- */
/* Una sola fila que cambia según lo que se eligió. Las opciones con varias respuestas (medidas, tipo de escalera…) ocupan la misma fila, con una flecha para volver. */
const RAYA = d => ['0 0 24 24', d], IC = { ele: RAYA('M3.500 3.500h8v8.500h9v8.500h-17zM16 3v6M13 6h6'), menosL: RAYA('M3.500 3.500h8v8.500h9v8.500h-17zM13 6h6'), une: RAYA('M3 5h7v14H3zM14 5h7v14h-7M10 12h4'), nombre: RAYA('M5 7V5h14v2M12 5v14M9 19h6'), sinNom: RAYA('M5 7V5h14v2M12 5v14M9 19h6M4 20L20 4'), ocupa: RAYA('M3 4h7v16H3zM10 4h11v7H10M20 7.500h-6M16.500 5L14 7.500L16.500 10M10 20h11'), med: RAYA('M3 7v10M21 7v10M3 12h18M7 8.500L3.500 12L7 15.500M17 8.500l3.500 3.500L17 15.500'), tipo: RAYA('M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4'), mas: RAYA('M5.500 12h.01M12 12h.01M18.500 12h.01'), vuelve: RAYA('M15 5l-7 7 7 7'), ok: RAYA('M5 12.500l4.500 4.500L19 7.500'), no: RAYA('M6 6l12 12M18 6L6 18'), bajo: ['-6 -6 112 112', 'M0 100V80H20V60H40V40H60V20H80V0H100V100zM66 60h18v14H66zM75 74a10 12 0 1 0 .1 0z'], pared: RAYA('M3 5h18v14H3zM12 5v14'), abre: RAYA('M3 5h18v14H3zM12 5v2.500M12 16.500v2.500'), sola: RAYA('M12 4v16M4 12h16'), ajusta: RAYA('M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5'), cierra: RAYA('M6 6l12 12M18 6L6 18') };
const FORMA = { R: RAYA('M2.500 8.500h19v7h-19zM6.500 8.500v7M10 8.500v7M14 8.500v7M17.500 8.500v7'), L: RAYA('M4 3.500h7v10h9.500v7H4zM4 7h7M4 10.500h7M14 13.500v7M17.300 13.500v7M4 13.500h7v7'), U: RAYA('M3.500 4h17v16h-17zM3.500 12h11.500M7 4v16M11 4v16M15 4v16'), C: RAYA('M20.500 4h-17v16h17M20.500 4v5.500h-11v5h11V20M13 4v5.500M17 4v5.500M13 14.500V20M17 14.500V20M3.500 9.500h6M3.500 14.500h6') };
const bo = (act, t, ic, x = '') => `<button type="button" data-act="${act}"${x}>${icono(ic)}<span>${t}</span></button>`, aSub = (k, t, ic) => bo('sub', t, ic, ` data-sub="${k}"`), atras = `<button type="button" class="orilla_" data-act="sub" data-sub="" aria-label="Volver">${icono(IC.vuelve)}</button>`, listo_ = `<button type="button" class="orilla_ ok" data-act="listo" aria-label="Listo">${icono(IC.ok)}</button>`, quitar = t => bo('acc-x', t || 'Quitar', ACC.x[1]);
const elegido = v => ` aria-pressed="${!!v}"`;
let duenio = '';                                               // de quién es la barra: al elegir otra cosa vuelve a lo principal
function barra() {
  const f = $('#mando'), ti = $('#titulo'), no = $('#nota'), d = !flotante() || !(sel || modo) ? '' : modo && modo !== 'm' ? modo : `${modo || ''}${sel?.k || ''}${sel?.id ?? sel?.de ?? ''}/${sel?.i ?? sel?.m ?? ''}/${sel?.e ?? ''}/${sel?.j ?? ''}`; if (d !== duenio) { if (duenio.split('/')[0] !== d.split('/')[0] || !/^v/.test(d)) sub = null; duenio = d; }
  let o = '', que = d + sub, t = '', dt = '', av = '';
  if (d && modo === 'm') {
    const r = cuarto(amoblando), L = piezas(), p = sel?.k === 'm' ? L[sel.i] : null, q = p && P.MUEBLES[p.k]; que = 'm' + (p ? 1 : 0) + r.id; t = q ? q.n : `Muebles de ${N[r.id].n.toLowerCase()}`; dt = q ? `${M(p.l || q.w)} × ${M(p.f || q.h)} m` : '';
    o = p ? `<button type="button" class="orilla_" data-act="suelta" aria-label="Volver a los muebles">${icono(IC.vuelve)}</button>${bo('acc-g', 'Girar', ACC.g[1])}${q.l ? medida('Largo', 'l', p.l || q.w) : ''}${quitar()}` : `${listo_}<div class="rollo">${P.SURTIDO[r.t].map(k => `<button type="button" data-pieza="${k}">${icono(dib(k, P.MUEBLES[k].w / 12))}<span>${P.MUEBLES[k].n}</span></button>`).join('')}${r.f ? bo('sugeridos', 'Los sugeridos', ACC.r[1]) : ''}</div>`;
  } else if (d && modo) { t = RUBRO[modo]; o = `<p>${pistas[modo]}</p><button type="button" class="texto" data-act="listo">Cancelar</button>`; }
  else if (d && sel.k === 'v' && vano()) {
    const v = vano(), otro = v.n.find(i => i != null && i !== v.de), en = i => N[i].s; t = v.ingreso ? 'Puerta de ingreso' : { p: 'Puerta', a: 'Paso abierto', v: 'Ventana', g: 'Portón', c: 'Puerta corrediza' }[v.k]; dt = v.k === 'v' || otro == null ? en(v.de) : `${en(v.de)} y ${en(otro)}`;
    o = listo_ + medida('Ancho', 'vano', v.b - v.a) + (v.k === 'p' ? bo('acc-l', 'Otro lado', ACC.l[1]) + bo('acc-h', 'Al revés', ACC.h[1]) : v.k === 'a' ? bo('cierra', 'Poner puerta', PUERTA) : '') + (deJunta(v) ? bo('acc-x', 'Poner pared', IC.pared) : quitar());
  } else if (d && sel.k === 'c' && cuarto(sel.id)) {
    const r = cuarto(sel.id), T = P.TIPOS[r.t], I = V.int.get(r.id), A = avisos.filter(a => a.id === r.id), J = r.t === 'escalera' ? [] : P.juntas(S, V, r.id).slice(0, 4), F_ = r.t !== 'escalera' && P.remates(S, r.id).length > 0; t = N[r.id].n; if (sub === 'muros' && !J.length) sub = 'forma'; dt = r.al ? `${m2(P.neta(r) / 1e4)} m²${ala(r) ? ', extensión' : ''}` : `${M(I.w)} × ${M(I.h)} m`; av = lista(A, [], 1);
    if (r.t === 'escalera') {
      const E = V.esc.get(r.id), k = tramo(), dos = /[RU]/.test(S.es.t); dt = sub === 'tramos' ? `Escalones por tramo, ${E.N} en total` : `${E.N} escalones de ${coma(E.h)} cm`; const B = /^(bajo|largo)$/.test(sub || '') && bajo_(); if (B) dt = `Abajo: ${M(B.medidas[0])} × ${M(B.medidas[1])} m`;
      o = sub === 'forma' ? atras + GRADAS.map(([k, n]) => bo('forma', n, FORMA[k], ` data-v="${k}"${elegido(S.es.t === k)}`)).join('') : sub === 'med' ? atras + `<div class="pares">${medida('Ancho', 'an', S.es.an)}${dos ? medida('Descanso', 'de', S.es.de) : ''}${medida('Huella', 'hu', S.es.hu)}${medida('Piso a piso', 'al', S.al[k])}</div>`
        : sub === 'tramos' ? atras + `<div class="pares">${porTramo()}</div>` + (S.es.tr ? `<button type="button" class="orilla_" data-act="sugiere" aria-label="Volver al reparto sugerido" title="Volver al reparto sugerido">${icono(ACC.r[1])}</button>` : '')
        : sub === 'largo' && B ? atras + medida('Largo', 'bl', B.largo) + (B.lados.length > 1 ? bo('acc-D', 'Mover puerta', ACC.D[1]) : '')
        : sub === 'bajo' ? atras + BAJOS.map(([v, n, ic]) => bo('bajo', n, ic, ` data-v="${v}"${elegido(cualBajo(B) === v)}`)).join('') + (B ? aSub('largo', 'Largo', IC.med) : '')
        : listo_ + aSub('forma', 'Forma', FORMA[S.es.t]) + aSub('med', 'Medidas', IC.med) + aSub('tramos', 'Escalones', FORMA.R) + bo('acc-g', 'Girar', ACC.g[1]) + bo('acc-e', 'Voltear', ACC.e[1]) + (S.np > 1 ? aSub('bajo', 'Debajo', IC.bajo) : quitar());
    } else o = sub === 'med' ? atras + (ala(r) ? medida('Ancho', 'aw', P.trozos(r)[ala(r)].w) + medida('Largo', 'ah', P.trozos(r)[ala(r)].h) : medida('Ancho', 'w', I.w) + medida('Largo', 'h', I.h)) : sub === 'forma' ? atras + botonesL(r, bo) + (J.length ? aSub('muros', 'Paredes', IC.pared) : '') + (F_ ? bo('remata', 'Ocupar pasillo', IC.ocupa) : '') + bo('acc-g', 'Girar', ACC.g[1]) : sub === 'mas' ? atras + (T.abierto ? '' : bo('acc-p', 'Puerta', PUERTA) + bo('acc-v', 'Ventana', VENTANA)) + bo('tipos', 'Cambiar', IC.tipo, ` aria-expanded="${tarjeta === 'tipo'}"`) + (boNom(r) ? bo('nombre', ...boNom(r)) : '') + bo('acc-d', 'Duplicar', ACC.d[1])
      : sub === 'muros' ? atras.replace('data-sub=""', 'data-sub="forma"') + J.map(j => bo('junta', `${j.abierta ? 'Poner' : 'Quitar'}: ${minus(N[j.id].s || N[j.id].n)}`, j.abierta ? IC.pared : IC.abre, ` data-id="${j.id}" data-v="${j.abierta ? 0 : 1}"`)).join('') + (/^(pasillo|recibidor)$/.test(r.t) ? bo('nombre', ...boNom(r)) : '')
      : listo_ + aSub('med', 'Medidas', IC.med) + aSub('forma', 'Forma', IC.ele) + (P.SURTIDO[r.t].length ? bo('acc-m', 'Muebles', ACC.m[1]) : '') + quitar() + aSub('mas', 'Más', IC.mas);
  } else if (d && sel.k === 'e' && G) {
    const { e, i } = sel, L = e ? G.Y : G.X, v = L[i], A = e ? ['Por fuera, atrás', 'Al ras, sobresale atrás', 'Al centro de la pared', 'Al ras, sobresale adelante', 'Por fuera, adelante'] : ['Por fuera, a la izquierda', 'Al ras, sobresale a la izquierda', 'Al centro de la pared', 'Al ras, sobresale a la derecha', 'Por fuera, a la derecha'], S_ = al => { const m = /<svg viewBox="([^"]+)"[^>]*>(.*)<\/svg>/.exec(muestra(al, e)); return `<svg class="mu_" viewBox="${m[1]}" aria-hidden="true">${m[2]}</svg>`; };
    const [n, ...q] = dondeEje(e, i, true).split(/(?<=^Eje \S+) |, a /); t = n.trim(); dt = dondeEje(e, i, true).replace(/^Eje \S+ /, '').replace(/, a [\d,]+ m del eje \S+$/, '').replace(/^./, c => c.toUpperCase());
    o = sub === 'pos' ? atras + [-2, -1, 0, 1, 2].map((al, k) => `<button type="button" class="dib" data-act="pos" data-v="${al}" aria-label="${A[k]}"${elegido(v.al === al)}>${S_(al)}</button>`).join('') : listo_ + `<button type="button" data-act="sub" data-sub="pos">${S_(v.al ?? 0)}<span>Posición</span></button>` + (i ? medida(`Al eje ${nomEje(e, i - 1)}`, 'dist', v.c - L[i - 1].c) : '') + quitar('Quitar eje');
  } else if (d && sel.k === 'n' && nudo()) {
    const k = nudo(), hay = G.K.includes(k); t = `${hay ? 'Columna' : 'Cruce'} ${nomEje(0, k.i)}${nomEje(1, k.j)}`; dt = hay ? `${coma(k.a)} × ${coma(k.b)} cm` : 'Aquí no hay columna';
    o = !hay ? listo_ + bo('acc-c', 'Poner columna', ACC.c[1]) : sub === 'med' ? atras + medida('Ancho (cm)', 'na', k.a, 1) + medida('Fondo (cm)', 'nb', k.b, 1) : listo_ + aSub('med', 'Medidas', IC.med) + (k.a !== k.b ? bo('acc-g', 'Girar', ACC.g[1]) : '') + quitar() + (Array.isArray(k.f) ? bo('acc-r', 'Como las demás', ACC.r[1]) : '');
  }
  pintaOpciones(); f.hidden = !o; f.classList.toggle('doble', /class="pares"/.test(o)); f.setAttribute('aria-label', t ? `Opciones: ${t}` : 'Opciones'); if (o) llenaBarra(f, o, que); ti.hidden = !t; ti.innerHTML = t ? `<b>${t}</b>${dt ? `<span>${dt}</span>` : ''}` : ''; no.hidden = !av || tarjeta === 'tipo'; no.innerHTML = av;
  if (t) { const a = $('.herr').getBoundingClientRect(), b = $('#pisos').getBoundingClientRect(), v = vivo.getBoundingClientRect(); ti.style.left = a.right - v.left + 8 + 'px'; ti.style.right = (b.width ? v.right - b.left : 10) + 8 + 'px'; }   // entre deshacer y las plantas
}
function llenaBarra(c, o, que) {                               // sin perder el foco ni el lugar de la lista de muebles
  if (c._o === o) return; const act = document.activeElement, d = c.contains(act) ? act.dataset : null, busca = d && (d.pieza ? `[data-pieza="${d.pieza}"]` : act.tagName === 'INPUT' ? `input[data-k="${d.k}"]` : d.act ? `[data-act="${d.act}"]${d.k ? `[data-k="${d.k}"]` : ''}${d.v ? `[data-v="${d.v}"]` : ''}` : null), x = $('.rollo', c)?.scrollLeft || 0, igual = c.dataset.que === que; c._o = o;
  c.innerHTML = o; c.dataset.que = que; const f = $('.rollo', c); if (f && igual) f.scrollLeft = x; if (d) (busca && $(busca, c) || $('button', c))?.focus({ preventScroll: true });
}
/* El botón redondo: agregar en la casa, opciones en las columnas. */
function fab() { const b = $('#fab'), a = tarjeta === 'mas', col = paso === 3; b.hidden = !flotante(); if (b.hidden) return; const t = a ? 'Cerrar' : col ? 'Opciones de columnas y paredes' : 'Agregar un cuarto, una puerta o una ventana'; if (b.dataset.t === t) return; b.dataset.t = t; b.setAttribute('aria-label', t); b.setAttribute('aria-expanded', a); b.innerHTML = icono(a ? IC.cierra : col ? IC.ajusta : RAYA('M12 4.500v15M4.500 12h15')); }
const lista = (A, otras = [], n = 3) => { const L = [...A.slice(0, n).map(a => `<li>${a.id ? `<button type="button" data-ve="${a.id}">${a.m}</button>` : `<span>${a.m}</span><button type="button" data-agrega="${a.t}">Agregar</button>`}${a.k === 'acceso' ? `<button type="button" data-entrada="${a.id}">Dar entrada</button>` : ''}</li>`), ...otras.map((n, k) => n ? `<li><span>En la ${minus(nivel(k))} hay ${n === 1 ? 'algo' : `${n} cosas`} por revisar.</span><button type="button" data-planta="${k}" class="va">Ver</button></li>` : '')].filter(Boolean); return L.length ? `<ul class="avisos">${L.join('')}</ul>` : ''; };

/* Escalera: tipo, ancho, huella y altura del piso. Los escalones salen solos, con contrahuella de hasta 18 cm. */
const GRADAS = [['R', 'Recta'], ['L', 'En L'], ['U', 'En U'], ['C', 'En C']], tramo = () => Math.min(S.k, Math.max(0, S.np - 2));
/* Escalones por tramo: la página sugiere el reparto y la persona lo cambia; lo que se suma en un tramo se resta en otro. */
const huellas = () => { const r = S.c.find(q => q.t === 'escalera'), k = tramo(), T = r && P.vanos(P.enPlanta(S, k)).esc.get(P.enPlanta(S, k).c.find(q => q.t === 'escalera').id); return T ? T.T.map(t => t.n) : []; };
const cuenta_ = (et, i, v) => medida(et, 't' + i, v * 100).replace(`value="${M(v * 100)}"`, `value="${v}"`).replace('inputmode="decimal"', 'inputmode="numeric"');
const porTramo = () => huellas().map((n, i) => cuenta_(`Tramo ${i + 1}`, i, n)).join('');
function ponHuellas(i, v) {
  const H = huellas(), total = H.reduce((a, b) => a + b, 0), N_ = [...H]; v = Math.round(v); let d = v - H[i]; if (!d) return panel2(); const otros = H.map((n, j) => j).filter(j => j !== i).sort((a, b) => H.length === 3 && i !== 1 ? (a === 1) - (b === 1) : d > 0 ? H[b] - H[a] : H[a] - H[b]);
  N_[i] = Math.max(1, Math.min(total - H.length + 1, v)); d = N_[i] - H[i]; for (const j of otros) { const q = Math.min(d, N_[j] - 1); N_[j] -= q; d -= q; } if (N_[i] === H[i]) return avisa('Cada tramo necesita al menos un escalón.'), panel2();
  ocupa(() => ponEscalera({ es: { tr: [N_[0], H.length === 3 ? N_[1] : 0] } }, 'Con ese reparto la escalera no entra en esta casa. Prueba con otro número.'));
}
function panelEscalera(r) {
  const E = V.esc.get(r.id), k = tramo(), desc = { R: 'un descanso', U: 'un descanso', L: 'un descanso', C: 'dos descansos' }[S.es.t], corto = S.es.an < 110 || (/[RU]/.test(S.es.t) && S.es.de < 110);
  return cab('<h2>Escalera</h2>') + seg('es', 'Tipo de escalera', GRADAS, S.es.t) + `<p class="ayuda mas"><b>${E.N} escalones de ${coma(E.h)} cm</b> para subir ${M(S.al[k])} m, con ${desc}. El límite es 18 cm.</p>` +
    `<div class="fila2 dos mas">${medida('Ancho del tramo', 'an', S.es.an)}${/[RU]/.test(S.es.t) ? medida('Descanso', 'de', S.es.de) : medida('Huella', 'hu', S.es.hu)}${/[RU]/.test(S.es.t) ? medida('Huella', 'hu', S.es.hu) : ''}${medida(S.np > 2 ? `Piso a piso, ${k ? 'planta 2' : 'planta baja'}` : 'De piso a piso', 'al', S.al[k])}</div>` +
    `<div class="porTramo"><span class="tit">Escalones por tramo</span><div class="fila2 dos mas">${porTramo()}</div>${S.es.tr ? `<button type="button" class="util" data-act="sugiere">${icono(ACC.r[1])}<span>Volver al reparto sugerido</span></button>` : ''}</div>` +
    (S.np > 1 ? `<div class="debajo"><span class="tit"><span class="amplio">Debajo de la escalera</span><span class="justo">Debajo</span></span>${seg('bajo', 'Debajo de la escalera', [[0, 'Libre'], [1, 'Medio baño'], [3, 'Baño completo'], [2, 'Bodega']], cualBajo(bajo_()))}</div>${S.es.b && bajo_() ? `<div class="fila2 dos mas">${medida('Largo', 'bl', bajo_().largo)}</div>` : ''}${notaBajo()}` : '') +
    `<div class="utiles">${acc('g')}${acc('e')}${S.np > 1 && (bajo_()?.lados.length || 0) > 1 ? acc('D') : ''}${S.np < 2 ? acc('x') : ''}</div>` + (corto ? '<p class="nota mas">Lo usual es que tramos y descansos tengan al menos 1,10 m.</p>' : '') + lista(avisos.filter(a => a.id === r.id));
}
/* Medio baño o bodega debajo del último tramo, en la planta baja. El techo es la rampa: se avisa qué altura queda. */
const BAJOS = [[0, 'Libre', IC.sola], [1, 'Medio baño', dib('inodoro')], [3, 'Baño completo', dib('ducha')], [2, 'Bodega', dib('estante')]], cualBajo = B => S.es.b === 1 && B?.lleno ? 3 : S.es.b || 0;
const enBaja = (D = S) => P.enPlanta(D, 0), bajo_ = (D = S) => D.es.b ? P.vanos(enBaja(D)).bajo : null;
function notaBajo() { const B = bajo_(); return !B ? '' : `<p class="ayuda mas">Queda de ${M(B.medidas[0])} × ${M(B.medidas[1])} m. El techo sube de ${M(B.alto[0])} m al fondo a ${M(B.alto[1])} m en la punta.${B.max > B.largo + 9 ? ` Puede llegar a ${M(B.max)} m si queda paso.` : ''}</p>`; }
function ponBajo(v) {
  const base = S; if (!v) { tocado = true; const D = { ...S, es: { ...S.es, b: undefined, bs: undefined, bl: undefined } }; pon(D); return panel2(); }
  const lleno = v === 3; if (lleno) v = 1;
  const g0 = P.orienta(enBaja(), enBaja().c.find(r => r.t === 'escalera')), D = P.conBajo(base, v, lleno); if (!D) { panel2(); return avisa(lleno ? 'Aquí no entra un baño completo: tiene que salir unos 75 cm hacia el hall o la sala y dejar 90 cm de paso. Agranda el hall o prueba otra forma de escalera.' : `Para ${v === 1 ? 'el baño' : 'la bodega'} hace falta que la punta del último tramo dé al hall o a la sala. Mueve la escalera o cambia su tipo.`); }
  tocado = true; const volteo = (D.es.g ?? g0) !== g0, corrio = clave(enBaja(base)) !== clave(enBaja(D)); if (S.k) fija(P.enPlanta(S, 0)); pon(P.enPlanta(D, 0), { anima: volteo }); const e = S.c.find(r => r.t === 'escalera'); sel = { k: 'c', id: e.id }; pinta(); pisos(); panel2(); asoma(e.id);
  const B = V.bajo; avisa(`${v === 1 ? (B.lleno ? 'Baño completo' : 'Medio baño') : 'Bodega'} de ${M(B.medidas[0])} × ${M(B.medidas[1])} m bajo la escalera, con ${M(B.alto[0])} m de alto al fondo.${volteo && corrio ? ' Volteé la escalera y corrí una pared para que entre.' : volteo ? ' Volteé la escalera para que tenga entrada.' : corrio ? ' Corrí una pared para que entre.' : ''}`, 'Deshacer', () => vuelve(-1));
}
function ponEscalera(x, mal) {                                 // cambia tipo, medidas o giro y reacomoda lo que haga falta
  const r = P.cambiaEscalera(S, x, tocado); tostada.hidden = true; if (!r) { avisa(mal || 'Esa escalera no entra en esta casa. Agranda la casa o prueba otro tipo.'); return panel2(); }
  const y = P.daPasos(tocado ? S : null, { ...r.S, es: { ...S.es, ...x.es, lb: undefined }, al: x.al || S.al }), D = y.S; if (y.quedan.length && tocado) { avisa('Con esa escalera no queda sitio para el hall. Agranda la casa o prueba otro tipo.'); return panel2(); } pon(D, { anima: true }); const e = S.c.find(q => q.t === 'escalera'); if (paso === 2 && e) { sel = { k: 'c', id: e.id }; pinta(); panel2(); } if (paso > 1) entera();
  if (r.perdidos.length) avisa(`No quedó sitio para ${sobra(r.perdidos)}.`, 'Deshacer', () => vuelve(-1)); else if (r.que) avisa('Reacomodé los cuartos alrededor de la escalera.', 'Deshacer', () => vuelve(-1));
}
function cambiaAltura(k, v) { const al = S.al.map((a, i) => i === k ? v : a); ocupa(() => { ponEscalera({ al }, 'Con esa altura la escalera ya no entra. Agranda la casa o prueba otro tipo.'); llenaTerreno(true); }); }
function miraEscalera(f) { const r = S.c.find(q => q.t === 'escalera'), g0 = P.orienta(S, r); for (let i = 0, o = g0; i < 8; i++) { o = f(o); const S_ = P.cierraL(S), D = { ...S_, es: { ...S_.es, g: o } }, m = D.c.find(q => q.t === 'escalera'), t = P.vanos(D).esc.get(m.id); if (o !== g0 && t.cabe >= t.N && t.ancho) { tocado = true; return pon(D); } if (o === g0 && i) break; } const o = f(g0), giro = o % 2 !== g0 % 2; if (!giro) { tocado = true; return pon({ ...S, es: { ...S.es, g: o } }); } const s = P.gira(S, r.id); if (!s) return avisa('Girada no entra ahí. Muévela a un lugar con más espacio.'); confirma({ ...s, es: { ...S.es, g: o } }, { anima: true }); }

/* Desde un aviso: primero las puertas solas; si no alcanza, un pasillo; si tampoco, la planta reacomodada. */
function daEntrada(id) {
  const falta = D => P.sinPaso(D).some(r => r.id === id), D = { ...S, c: S.c.map(r => r.id === id ? { ...r, m: 0, o: undefined } : r) }; if (cuarto(id).m && !falta(D)) { tocado = true; pon(D); return avisa(`${N[id].n} ya tiene su puerta.`, 'Deshacer', () => vuelve(-1)); }
  const y = P.daPaso(D); if (y.S === D || (cuarto(id).t !== 'escalera' && falta(y.S)) || y.que === 'no') return avisa('No encontré por dónde abrirle paso. Acércalo al hall o quita otro cuarto.'); tocado = true; const e = [{ id, k: S.k }]; pon(y.S, { anima: true }); dicePaso({ que: y.que, eran: e, quedan: [] });
}
function quita(id) { const r = cuarto(id), n = N[id].n; if (r.t === 'escalera' && S.np > 1) return avisa('La escalera une las plantas. Para quitarla, deja la casa en una planta desde Terreno.'); const D = { ...S, c: S.c.filter(q => q !== r) };
  if (r.t === 'pasillo') { const ya = P.sinPaso(S).map(q => q.id), L = P.sinPaso(D).filter(q => !ya.includes(q.id) && q.t !== 'pasillo'); if (L.length && unePasillo(id)) return; if (L.length) return avisa(`Por ese ${n.toLowerCase()} se entra a ${quienes(L.map(q => ({ id: q.id, k: S.k }))) || `${L.length} cuartos`}. Si lo quitas, ${L.length > 1 ? 'quedan' : 'queda'} sin entrada.`); }
  sel = null; if (!confirma(D)) avisa(`Quitaste ${n.toLowerCase()}.`, 'Deshacer', () => vuelve(-1)); }
function agrega(t) {
  if (t === '+') return cambiaPlantas(S.np + 1); if (t === 'bajo') return ponBajo(1); if (t === 'p' || t === 'v') { modo = t; sel = null; pinta(); panel2(); return pista(t); }
  const s = P.agrega(S, t), n = P.TIPOS[t].n.toLowerCase(); if (s) { sel = { k: 'c', id: s.id }; const dicho = confirma(s.S, { anima: true }); asoma(s.id); di(`${N[s.id]?.n || P.TIPOS[t].n} agregado`); return dicho || pista(1); }
  if (t === 'pasillo') return avisa('Junto al hall no queda espacio libre. El pasillo se abre solo cuando a un cuarto le falta entrada, y se ensancha jalando su pared.');
  let D = P.reacomoda(S, t); if (D) { const y = P.daPasos(null, D); D = y.quedan.length ? null : y.S; } if (D) avisa(`No queda espacio libre para ${n}.`, 'Reacomodar todo', () => { sel = null; confirma(D, { anima: true }); encuadra(true); }); else avisa(`No entra ${n} en esta planta. Achica o quita otro cuarto${S.np < 3 ? ', o agrega otra planta' : ''}.`); if (t === 'medio' && S.np > 1 && !S.k && !S.es.b) avisa('No queda espacio libre para medio baño, pero cabe bajo la escalera.', 'Ponerlo ahí', () => ponBajo(1));
}
function entera() { const F = P.marco(P.plantas(S).flat()); if (!F) return encuadra(true); const v = visible(), x = z.x + F.x, y = z.y + F.y; if (x < v.x0 || y < v.y0 || x + F.w > v.x1 || y + F.h > v.y1) encuadra(true); }   // si la casa creció y se sale, se vuelve a encuadrar
function asoma(id) { const r = cuarto(id), v = visible(); if (!r) return; const x = z.x + r.x, y = z.y + r.y; if (x < v.x0 || y < v.y0 || x + r.w > v.x1 || y + r.h > v.y1) encuadra(true); }
const PASO_ = { an: 5, de: 5, hu: 1, al: 10, me: 1, mi: 1, ca: 5, cb: 5, na: 5, nb: 5, dist: 5, ret: 10, vol: 10 };
function cambia(k, s, exacto) { tecla = exacto == null ? k : null; try { return cambia_(k, s, exacto); } finally { tecla = null; } }
const d_ = s => s * 10;
function cambia_(k, s, exacto) {                               // botones + y −, o medida escrita; todo en cm
  if (k === 'al0' || k === 'al1') { cambiaAltura(+k[2], Math.round(tope(exacto ?? S.al[+k[2]] + s * 10, 220, 450))); return panel1(); }
  if ((k === 'aw' || k === 'ah') && sel) { const r = cuarto(sel.id), i = ala(r), e = k === 'aw' ? 0 : 1, p = P.trozos(r)[i], l = e ? p.h : p.w, n = Math.max(60, exacto ?? l + d_(s)), en = centro2(p); for (const b of P.bordesAla(r, i).filter(b => b.e === e).sort((a, b) => a.pega - b.pega)) { const c = (e ? p.y : p.x) + (b.lado ? n : l - n), D = P.mueveAla(S, r.id, i, e, b.lado, c, true); if (D === S) continue; sel = { k: 'c', id: r.id, a: trozoEn(D.c.find(q => q.id === r.id), en) }; return confirma(D); } return avisa('Por ese lado no hay más espacio.'), panel2(); }
  if (!sel && /^(w|h|vano|l|ret|vol|na|nb|dist)$/.test(k)) return; const d = s * (PASO_[k] || 10), otra = (v, a, b) => tope(exacto ?? v + d, a, b);
  if (k === 'w' || k === 'h') { const e = k === 'w' ? 0 : 1, r = cuarto(sel.id), i = V.int.get(r.id)[k], D = P.mide(S, r.id, e, exacto ?? i + d); if (D === S && (d > 0 || exacto > i) && P.remates(S, r.id).some(T => Math.abs(T.c.find(q => q.id === r.id)[k] - r[k]) > 1)) return HACE.remata(); if (D === S) return avisa(d > 0 || exacto > i ? 'No hay espacio de ese lado. Mueve o achica un cuarto vecino.' : 'Más pequeño ya no se puede.'), panel2(); return confirma(D); }
  if (k === 'vano') { const v = vano(), l = otra(v.b - v.a, 50, 600), base = P.quitaVano(S, V, v), r = cuarto(v.de), q = P.deCuarto(r, v), l1 = v.n[1] === v.de ? 1 : -1, s = P.ponVano(base, P.vanos(base), v.k, v.e ? (v.a + v.b) / 2 : v.c + l1, v.e ? v.c + l1 : (v.a + v.b) / 2, l, { g: q.g, h: q.h }); if (!s) return; tocado = true; sel = { k: 'v', de: s.id, m: s.i }; return pon(s.S); }
  if (k === 'l') { const L = piezas(), p = L[sel.i], q = P.MUEBLES[p.k], l = otra(p.l || q.w, ...q.l), r = cuarto(amoblando), I = V.int.get(r.id), n = P.mueveMueble(r, V, L.map((m, i) => i === sel.i ? { ...m, l } : m), sel.i, ...centro(p), true), h = P.huella(n); if (h.w > I.w || h.h > I.h) return avisa('No entra más largo.'); return ponPiezas(r, L.map((m, i) => i === sel.i ? n : m)); }
  if (k === 'ret' || k === 'vol') { const l = sel.l, L = S.l[l]; if (k === 'vol' && exacto > (L.t === 'v' ? 200 : Math.min(200, L.r))) avisa(L.t === 'v' ? 'El volado llega hasta 2 m.' : 'El volado no puede pasar del retiro: no se vuela sobre el vecino.'); if (k === 'ret') return terreno({ l: { ...S.l, [l]: { ...L, r: Math.round(otra(L.r, 0, 2000)) } } }); return terreno({ vo: { ...S.vo, [l]: Math.round(otra(P.volado(S, l), 0, L.t === 'v' ? 200 : Math.min(200, L.r)) / 5) * 5 } }); }
  if (/^t\d$/.test(k)) { const i = +k[1], n = huellas()[i]; return ponHuellas(i, exacto != null ? exacto / 100 : n + (d > 0 ? 1 : -1)); }
  if (k === 'an' || k === 'de') return ponEscalera({ es: { [k]: otra(S.es[k], 80, 240), g: undefined } }); if (k === 'hu') return ponEscalera({ es: { hu: otra(S.es.hu, 25, 40), g: undefined } }); if (k === 'al') return cambiaAltura(tramo(), Math.round(otra(S.al[tramo()], 220, 450)));
  if (k === 'bl') { const B = bajo_(); if (!B) return; const v = Math.round(otra(B.largo, 110, 900) / 5) * 5, D = P.largoBajo(S, v), l = P.vanos(enBaja(D)).bajo; if (!l) return; tocado = true; pon({ ...S, es: { ...S.es, bl: l.largo } }); if (l.largo < v - 4) avisa(`Hasta ${M(l.largo)} m. Más largo taparía el paso.`); else if (S.es.b === 1 && l.lleno !== B.lleno) avisa(l.lleno ? 'Ya entra la ducha: es un baño completo.' : 'Con ese largo queda como medio baño, sin ducha.'); return; }
  if (k === 'me' || k === 'mi') { const i = k === 'me' ? 0 : 1, pa = [...S.pa]; pa[i] = Math.round(otra(pa[i], 7, 25)); const y = P.daPasos(S, P.engrosa(S, pa)); if (y.quedan.length) { avisa('Con paredes tan gruesas el pasillo queda muy angosto.'); return panel3(); } tocado = true; return pon(y.S); }
  if (k === 'ca' || k === 'cb') { const co = [...S.co]; co[k === 'ca' ? 0 : 1] = Math.round(otra(co[k === 'ca' ? 0 : 1], 15, 100)); return pon({ ...S, co }); }
  if (k === 'na' || k === 'nb') { const n = nudo(), v = [n.a, n.b]; v[k === 'na' ? 0 : 1] = Math.round(otra(v[k === 'na' ? 0 : 1], 15, 100)); return pon(P.ponNodo(S, G, sel.i, sel.j, v)); }
  if (k === 'dist') { const L = sel.e ? G.Y : G.X, i = sel.i, a = L[i - 1].c; return pon(ejeEn(sel.e, i, a + otra(L[i].c - a, 50, 2000))); }
}
const deJunta = v => v.k === 'a' && !v.boca && !v.bajo && v.n.every(i => i != null && cuarto(i)?.t !== 'escalera');
const centro = p => { const h = P.huella(p); return [h.x + h.w / 2, h.y + h.h / 2]; };
const rotula = (id, v) => { if (!cuarto(id)) return; const n = N[id].n; pon({ ...S, c: S.c.map(r => r.id === id ? { ...r, nn: v || undefined } : r) }); panel2(); avisa(v ? `Borré «${n}» y sus medidas del plano.` : `«${n}» vuelve a verse en el plano.`, 'Deshacer', () => vuelve(-1)); };
const boNom = r => P.sinNombre.test(r.t) ? [r.nn ? 'Ver nombre' : 'Borrar nombre', r.nn ? IC.nombre : IC.sinNom] : null;
const HACE = {
  amplia: () => abreAmplia(sel.id), quitaAla: () => quitaAla(), unir: () => unePasillo(sel.id),
  retiros: () => { sel = sel?.k === 'l' ? null : { k: 'l', l: 'f' }; pinta(); panel1(); encuadra(true); },
  verCol: () => { verCol = !verCol; deduce(); pinta(); panel2(); boCol(); },
  remata: () => { const id = sel.id, D = P.remates(S, id)[0]; if (!D) return; confirma(D, { anima: true }) || avisa(`${N[id].n} ocupó el final del pasillo. Ahora se entra de frente.`, 'Deshacer', () => vuelve(-1)); },
  junta: d => {
    const v = +d.v, D = P.ponJunta(S, sel.id, +d.id, v), h = [sel.id, +d.id].find(i => /^(pasillo|recibidor)$/.test(cuarto(i)?.t) && !cuarto(i).nn && !N[i].mudo);
    if (confirma(D)) return; const t = `${v ? 'Quité' : 'Puse'} la pared entre ${minus(N[sel.id].n)} y ${minus(N[+d.id].n)}.`; if (v && h) avisa(t, `Borrar «${N[h].n}»`, () => rotula(h, 1)); else avisa(t, 'Deshacer', () => vuelve(-1));
  },
  sugiere: () => ocupa(() => ponEscalera({ es: { tr: undefined } })),
  nombre: () => rotula(sel.id, cuarto(sel.id).nn ? 0 : 1),
  deshacer: () => vuelve(-1), rehacer: () => vuelve(1), cerca: () => acerca(.75), lejos: () => acerca(1.33), centra: () => encuadra(true),
  listo: () => { if (modo === 'm') return cierraMuebles(); const deLote = paso === 1; modo = null; sel = null; if (deLote) { pinta(); panel1(); encuadra(true); return $('#abreRet').focus({ preventScroll: true }); } sub = null; if (tarjeta) abreTarjeta(null); pista(); pinta(); panel1(); panel2(); panel3(); pintaOpciones(); },
  sub: d => { sub = d.sub || null; if (tarjeta) abreTarjeta(null); else { panel2(); panel3(); } }, tipos: () => abreTarjeta(tarjeta === 'tipo' ? null : 'tipo'), fab: () => abreTarjeta(tarjeta === 'mas' ? null : 'mas'), suelta: () => { sel = null; pinta(); panel2(); },
  forma: d => { if (d.v !== S.es.t) cambiaForma(d.v); }, bajo: d => ponBajo(+d.v), pos: d => pon(ejeAl(sel.e, sel.i, +d.v)), abre: () => ponCocina(cuarto(sel.id).ab === 0 ? 1 : 0), otra: () => otraVez(), opMas: () => ponOpcion(cual + 1), opMenos: () => ponOpcion(cual - 1),
  avisos: () => { if (!avisos.length) { const k = lejos.findIndex(n => n > 0); if (k >= 0) vePlanta(k); } if (movil.matches) return abreTarjeta('avisos'); $('#caja .avisos')?.scrollIntoView({ block: 'center', behavior: quieto.matches ? 'auto' : 'smooth' }); },
  hoja: () => hoja(mesa.dataset.hoja === 'larga' ? 'corta' : 'larga'), menu: () => abreMenu($('#menu').hidden),
  pantalla: () => { abreMenu(false); const d = document; d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => avisa('Este navegador no permite la pantalla completa.')); },
  instala: () => { abreMenu(false); if (!oferta) return avisa('En Safari toca Compartir y luego «Añadir a pantalla de inicio».'); oferta.prompt(); oferta = null; $('[data-act=instala]').hidden = true; },
  nuevo: () => { abreMenu(false); const c = P.codifica(S), era = tocado; if (era) respalda(c); tocado = false; sel = null; modo = null; pedido = null; pidio = false; falto = null; opciones = []; ocupa(() => { pon(P.casa({ ...P.nuevo(S.a, S.b), l: S.l, np: S.np, co: S.np > 2 ? [30, 30] : [25, 25] })); llenaTerreno(true); irA(1); if (era) avisa('Empecemos otra vez. Tu casa anterior sigue guardada.', 'Volver a ella', () => { vuelve(-1); irA(2); }); }); },
  ordena: () => ocupa(() => { if (tarjeta) abreTarjeta(null); let D = P.reacomoda(S); if (D) { const y = P.daPasos(null, D); if (y.quedan.length <= P.sinPaso(S).length) D = y.S; } if (!D) return avisa('Todos esos cuartos no entran en esta planta. Quita alguno o reduce un retiro.'); sel = null; confirma({ ...D, e: undefined }, { anima: true }); encuadra(true); }),
  'acc-m': () => abreMuebles(sel.id), 'acc-p': () => ponEn('p'), 'acc-v': () => ponEn('v'),
  'acc-d': () => { const r = cuarto(sel.id), s = P.agrega(S, r.t, [r.w, r.h]); if (!s) return avisa('No queda espacio libre para otro igual.'); sel = { k: 'c', id: s.id }; confirma(s.S, { anima: true }); asoma(s.id); },
  'acc-x': () => {
    if (sel.k === 'c') return quita(sel.id); tocado = true; if (sel.k === 'v' && deJunta(vano())) { const v = vano(); sel = null; return confirma(P.ponJunta(S, v.n[0], v.n[1], 0)); } if (sel.k === 'v') { const v = vano(), D = P.quitaVano(S, V, v); sel = null; return pon(D); } if (sel.k === 'n') return pon(P.ponNodo(S, G, sel.i, sel.j, 0));
    if (sel.k === 'e') { const D = P.quitaEje(S, G, sel.e, sel.i); if (!D) return avisa('Deja al menos dos ejes en cada sentido.'); sel = null; return pon(D); } const r = cuarto(amoblando), L = piezas().filter((_, i) => i !== sel.i); sel = null; ponPiezas(r, L);
  },
  'acc-g': () => {
    if (sel.k === 'm') { const r = cuarto(amoblando), L = piezas(), p = L[sel.i], q = { ...p, r: (p.r + 1) % 4 }, n = P.mueveMueble(r, V, L.map((m, i) => i === sel.i ? q : m), sel.i, ...centro(p), true); return ponPiezas(r, L.map((m, i) => i === sel.i ? n : m)); }
    if (sel.k === 'n') { const n = nudo(); return pon(P.ponNodo(S, G, sel.i, sel.j, [n.b, n.a])); } if (cuarto(sel.id).t === 'escalera') return miraEscalera(o => (o + 1) % 4 + (o > 3 ? 4 : 0));
    const id = sel.id, q0 = P.giroDe(cuarto(id), V), D = P.gira(S, id); if (!D) return avisa('Girado no entra ahí: sus piezas chocan con la puerta o no caben. Dale más ancho o mueve la puerta.'); const n = (P.giroDe(D.c.find(c => c.id === id), P.vanos(D)) - q0 + 4) % 4; if (!confirma(D, { anima: true }) && n > 1) avisa(`Lo giré ${n * 90} grados: en el medio sus piezas chocaban con la puerta.`);
  },
  'acc-D': () => { const B = bajo_(), L = B.lados, i = L.indexOf(B.puerta.lado); tocado = true; if (S.k) vePlanta(0); pon({ ...S, es: { ...S.es, bs: L[(i + 1) % L.length] } }); },
  'acc-e': () => miraEscalera(o => (o + 4) % 8),
  'acc-l': () => { const v = vano(), i = V.filter(q => q.de === v.de).indexOf(v), D = P.cambiaVano(S, V, v, { g: 1 - (v.g || 0) }); tocado = true; sel = { k: 'v', de: v.de, m: i }; pon(D); },
  'acc-h': () => { const v = vano(), i = V.filter(q => q.de === v.de).indexOf(v), D = P.cambiaVano(S, V, v, { h: 1 - P.deCuarto(cuarto(v.de), v).h }); tocado = true; sel = { k: 'v', de: v.de, m: i }; pon(D); },
  'acc-X': () => masEje(0), 'acc-Y': () => masEje(1), 'acc-c': () => pon(P.ponNodo(S, G, sel.i, sel.j, 1)), 'acc-r': () => pon(P.ponNodo(S, G, sel.i, sel.j, undefined)),
  cierra: () => { const v = vano(), i = V.filter(q => q.de === v.de).indexOf(v), l = v.b - v.a, D = P.cambiaVano(S, V, v, { k: 'p', l: Math.min(90, l), d: P.deCuarto(cuarto(v.de), v).d + 5, g: 0 }); tocado = true; sel = { k: 'v', de: v.de, m: i }; pon(D); },
  sugeridos: () => { sel = null; pon({ ...S, c: S.c.map(r => r.id === amoblando ? { ...r, f: undefined } : r) }); },
  alinea: () => { const D = P.alinea(S, G); tocado = true; pon(D, { anima: true }); }, solas: () => { sel = null; pon({ ...S, e: undefined }); clava(); }
};
/* Menú del celular, pantalla completa e instalación como aplicación. */
let oferta = null;
function abreMenu(si) { const m = $('#menu'); if (m.hidden === !si) return; m.hidden = !si; $('#menuB').setAttribute('aria-expanded', si); if (si) $('a,button:not([hidden])', m).focus(); else if (m.contains(document.activeElement) || document.activeElement === document.body) $('#menuB').focus({ preventScroll: true }); }
addEventListener('pointerdown', e => { if (!$('#menu').hidden && !e.target.closest('#menu,#menuB')) abreMenu(false); }, true);
const suelta_ = matchMedia('(display-mode:standalone),(display-mode:fullscreen)');
if (document.fullscreenEnabled) { const rot = () => { for (const b of $$('[data-act=pantalla]')) { b.hidden = suelta_.matches && !document.fullscreenElement; $('span', b).textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'; } }; rot(); document.addEventListener('fullscreenchange', rot); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); oferta = e; $('[data-act=instala]').hidden = false; }); addEventListener('appinstalled', () => { $('[data-act=instala]').hidden = true; });
if (/iP(hone|ad|od)/.test(navigator.userAgent) && navigator.standalone === false && window.top === window) $('[data-act=instala]').hidden = false;
function ponEn(k) {                                            // puerta o ventana en el cuarto elegido: en su pared más larga que la admita
  const r = cuarto(sel.id), L = V.T.filter(t => t.n.includes(r.id) && (k === 'p' ? !t.n.every(i => cuarto(i)?.t === 'dormitorio') : t.f >= 0 && t.d >= 60)).sort((a, b) => (k === 'p' ? V.some(v => v.k !== 'v' && v.e === a.e && v.c === a.c) - V.some(v => v.k !== 'v' && v.e === b.e && v.c === b.c) : 0) || (b.b - b.a) - (a.b - a.a)), l = k === 'p' ? P.TIPOS[r.t].p || 90 : P.TIPOS[r.t].v || 100;
  for (const f of [1, .7]) for (const t of L) { const m = (t.a + t.b) / 2, s1 = t.n[1] === r.id ? 2 : -2, s = P.ponVano(S, V, k, t.e ? m : t.c + s1, t.e ? t.c + s1 : m, Math.round(l * f / 10) * 10); if (s && s.id === r.id) { tocado = true; sel = { k: 'v', de: s.id, m: s.i }; return pon(s.S); } }
  avisa(k === 'v' ? 'Ese cuarto no tiene una pared libre que dé al aire.' : 'No queda pared libre para otra puerta.');
}
const ponTipo = t => confirma({ ...S, c: S.c.map(r => r.id === sel.id ? { id: r.id, t, x: r.x, y: r.y, w: r.w, h: r.h, ...(r.al ? { al: r.al } : {}) } : r) }), ponCocina = ab => { tocado = true; pon({ ...S, c: S.c.map(r => r.id === sel.id ? { ...r, ab, m: 0, o: undefined } : r), ju: (S.ju || []).filter(([a, b]) => a !== sel.id && b !== sel.id) }); };
const cambiaForma = t => ocupa(() => ponEscalera({ es: { t, g: undefined, tr: undefined } }, `La escalera ${TIPO_ES[t]} no entra en esta casa. Agranda la casa o prueba otro tipo.`));
/* Mantener presionado + o − sigue sumando o restando. */
let sigueMas = 0, sostuvo = false; const paraMas = () => { clearTimeout(sigueMas); sigueMas = 0; };
document.addEventListener('pointerdown', e => { const b = e.target.closest('[data-act=mas],[data-act=menos]'); paraMas(); sostuvo = false; if (!b || b.disabled || e.button) return; const { k, act } = b.dataset, otra = () => { sostuvo = true; cambia(k, act === 'mas' ? 1 : -1); sigueMas = setTimeout(otra, 130); }; sigueMas = setTimeout(otra, 480); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, paraMas, true); addEventListener('blur', e => { if (e.target === window) paraMas(); });
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.paso) { e.preventDefault(); irA(+d.paso); } else if (d.planta) { vePlanta(+d.planta); if (tarjeta === 'avisos') panel2(); } else if (d.act === 'mas' || d.act === 'menos') { if (!sostuvo) cambia(d.k, d.act === 'mas' ? 1 : -1); sostuvo = false; } else if (d.act && HACE[d.act]) HACE[d.act](d);
  else if (d.agrega) { if (tarjeta) abreTarjeta(null); agrega(d.agrega); } else if (d.tipo) { abreTarjeta(null); ponTipo(d.tipo); } else if (d.ve) { if (tarjeta) { sel = { k: 'c', id: +d.ve }; abreTarjeta(null); pinta(); } else { sel = { k: 'c', id: +d.ve }; pinta(); panel2(); } } else if (d.entrada) daEntrada(+d.entrada);
  else if (d.pieza) { const r = cuarto(amoblando), L = piezas(), p = P.ponMueble(r, V, L, d.pieza); if (!p) return avisa('No entra: falta espacio libre junto a la pared.'); sel = { k: 'm', id: r.id, i: L.length }; ponPiezas(r, [...L, p]); }
});
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.act === 'tipo') ponTipo(t.value); else if (t.name === 'ab') ponCocina(+t.value);
  else if (t.name === 'cual') { sel = { k: 'l', l: t.value }; pinta(); panel1(); } else if (t.name === 'lado') { if (sel?.k === 'l') ponLado(sel.l, t.value); } else if (t.name === 'bajo') ponBajo(+t.value); else if (t.name === 'es') cambiaForma(t.value); else if (t.name === 'al') pon(ejeAl(sel.e, sel.i, +t.value));
  else if (t.dataset.k && t.matches('.medida input')) { const v = num(t.value); if (v == null) { panel1(); panel2(); panel3(); } else cambia(t.dataset.k, 0, t.dataset.cm ? v : Math.round(v * 100)); }
});

/* ---------- Paso 3: columnas ---------- */
const nomEje = (e, i) => e ? String(i + 1) : P.letraEje(i);
function dondeEje(e, i, corto) {                               // dónde quedó el eje, en palabras
  const v = (e ? G.Y : G.X)[i], n = `Eje ${nomEje(e, i)}`; if (v.al == null) return i ? `${n} libre, a ${M(v.c - (e ? G.Y : G.X)[i - 1].c)} m del ${corto ? '' : 'eje '}${nomEje(e, i - 1)}` : `${n} libre`;
  if (corto && v.al) return `${n} ${Math.abs(v.al) < 2 ? 'al ras' : 'por fuera'}, ${e ? (v.al < 0 ? 'atrás' : 'adelante') : v.al < 0 ? 'a la izquierda' : 'a la derecha'}`; const l = e ? (v.al < 0 ? 'hacia atrás' : 'hacia adelante') : (v.al < 0 ? 'a la izquierda' : 'a la derecha'); return !v.al ? `${n} al centro de la pared` : Math.abs(v.al) < 2 ? `${n} al ras de la pared, sobresale ${l}` : `${n} por fuera de la pared, ${l}`;
}
const ejeEn = (e, i, c) => P.mueveEje(S, G, e, i, c), ejeAl = (e, i, al) => { const v = (e ? G.Y : G.X)[i], w = v.al == null ? G.paredes[e].reduce((a, b) => Math.abs(b.w - v.c) < Math.abs(a.w - v.c) ? b : a).w : v.w; return P.mueveEje(S, G, e, i, w, al); };
function masEje(e) { const r = P.agregaEje(S, G, e); if (!r) return avisa('Ya no hay espacio para otro eje en ese sentido.'); sel = { k: 'e', e, i: r.i }; pon(r.S); }
const muestra = (al, e) => { const D = 16, w = 8, x = 24 + (Math.abs(al) === 1 ? Math.sign(al) * (D - w) / 2 : Math.sign(al) * (Math.abs(al) === 2 ? (D + w) / 2 : 0)); return `<svg viewBox="0 0 48 34" aria-hidden="true"><g${e ? ' transform="rotate(90 24 17)"' : ''}><path class="pa" d="M24 -8V42"/><rect class="co" x="${x - D / 2}" y="${17 - D / 2}" width="${D}" height="${D}"/></g></svg>`; };
/* Los cuartos a los que una columna les tapa la puerta o la ventana, con su nombre y su planta. */
const tapadas_ = () => P.tapadas(S, G).map(a => [a.n + (a.k !== S.k ? ` (${minus(nivel(a.k))})` : ''), a.que]);
function panel3() {
  const c = $('#cajaCol'); if (paso !== 3) return; if (!G) { c.innerHTML = ''; return; } let o, que; const cel = movil.matches;
  if (cel && sel) o = que = ''; else if (sel?.k === 'e') {
    const { e, i } = sel, L = e ? G.Y : G.X, v = L[i], A = e ? ['Por fuera, atrás', 'Al ras, sobresale atrás', 'Al centro de la pared', 'Al ras, sobresale adelante', 'Por fuera, adelante'] : ['Por fuera, a la izquierda', 'Al ras, sobresale a la izquierda', 'Al centro de la pared', 'Al ras, sobresale a la derecha', 'Por fuera, a la derecha']; que = 'e' + e;
    o = cab(`<h2>Eje ${nomEje(e, i)}</h2>`) + `<p class="ayuda">${dondeEje(e, i).replace(/^Eje \S+ /, '').replace(/^./, t => t.toUpperCase())}. <span class="amplio">Arrástralo o elige cómo se apoya.</span></p>` + `<div class="seg dibujos" role="radiogroup" aria-label="Posición respecto a la pared">${[-2, -1, 0, 1, 2].map((al, k) => `<label title="${A[k]}"><input type="radio" name="al" value="${al}" aria-label="${A[k]}"${v.al === al ? ' checked' : ''}><span>${muestra(al, e)}</span></label>`).join('')}</div>` + `<div class="fila2 dos">${i ? medida(`Distancia al eje ${nomEje(e, i - 1)}`, 'dist', v.c - L[i - 1].c) : ''}<div class="utiles una">${acc('x', 'Quitar eje')}</div></div>`;
  } else if (sel?.k === 'n' && nudo()) {
    const k = nudo(), hay = G.K.includes(k); que = 'k' + hay;
    o = cab(`<h2>${hay ? 'Columna' : 'Cruce'} ${nomEje(0, k.i)}${nomEje(1, k.j)}</h2>`) + (hay ? `<div class="fila2 dos">${medida('Ancho (cm)', 'na', k.a, 1)}${medida('Fondo (cm)', 'nb', k.b, 1)}</div><div class="utiles">${k.a !== k.b ? acc('g') : ''}${acc('x', 'Quitar columna')}${Array.isArray(k.f) ? acc('r') : ''}</div>` : `<p class="ayuda">Aquí no hay columna${k.no === 3 ? '' : ': quedaría suelta en medio de un ambiente'}.</p><div class="utiles">${acc('c')}</div>`);
  } else {
    const si = G.lin.filter(l => l.ok).length, cerca = G.lin.filter(l => !l.ok && Math.abs(l.d) <= 45), D = cerca.length ? P.alinea(S, G) : S, mejor = D !== S && P.columnas(D).lin.filter(l => l.ok).length > si, lo = P.minCol(S.np); P.usa(S); que = 'g';
    o = `<div class="cab"><h2>${G.K.length} columnas<span class="amplio"> sobre ${G.X.length} × ${G.Y.length} ejes</span></h2></div><p class="mas">${si === G.lin.length ? 'Todas las paredes caen sobre un eje.' : `${si} de ${G.lin.length} paredes caen sobre un eje.`} La mayor distancia entre columnas es ${M(G.luz)} m.</p>` +
      `<div class="botones">${mejor ? '<button type="button" class="sec" data-act="alinea">Alinear más paredes con los ejes</button>' : ''}${S.e ? '<button type="button" class="sec" data-act="solas">Ubicarlas solas otra vez</button>' : ''}</div>` +
      `<div class="fila2 dos mas">${medida('Columna, ancho (cm)', 'ca', S.co[0], 1)}${medida('Columna, fondo (cm)', 'cb', S.co[1], 1)}${medida('Pared exterior (cm)', 'me', S.pa[0], 1)}${medida('Pared interior (cm)', 'mi', S.pa[1], 1)}</div><div class="utiles dos">${acc('X')}${acc('Y')}</div>` +
      (() => { const A = tapadas_().map(([t, q]) => `${t}: una columna le tapa la ${q}. Mueve ese eje o arrímalo a un costado de la pared.`); if (G.luz > P.TOPE) A.push(`Hay ${M(G.luz)} m entre dos columnas. Más de 5 m pide vigas especiales: agrega un eje.`); if (Math.min(...S.co) < lo) A.push(`Para ${S.np === 1 ? 'una planta' : S.np === 2 ? 'dos plantas' : 'tres plantas'} parte de columnas de ${lo} × ${lo} cm o más.`); return A.length ? `<ul class="avisos">${A.map(a => `<li><span>${a}</span></li>`).join('')}</ul>` : ''; })() +
      `<p class="nota mas">Es una ubicación de partida. ${S.np > 2 ? 'La norma simplificada de vivienda (NEC-SE-VIVIENDA) llega hasta dos pisos: con tres, la estructura completa se calcula aparte.' : `Parte de los límites de la norma de vivienda (NEC-SE-VIVIENDA): hasta dos pisos y 5 m entre columnas.${G.luz > 400 ? ' Sus secciones mínimas valen para luces de hasta 4 m.' : ''}`} Sección, acero y cimentación salen del cálculo estructural.</p>`;
  }
  elige(!!sel); llenaCaja(c, o, que); if (cel) barra();
}
let clavo; function clava() { if (quieto.matches) return; g.E.setAttribute('class', 'clava'); clearTimeout(clavo); clavo = setTimeout(() => g.E.setAttribute('class', ''), 1500); }

/* ---------- Paso 4: la pregunta y el envío ---------- */
const forma = $('#pedido'), pregunta = $('#pregunta'), hecho = $('#hecho');
const enlace = m => ENLACE + P.codifica(S, m), lados_ = () => ['f', 'p', 'i', 'd'].map(k => `${P.LADOS[k].toLowerCase()} ${S.l[k].t === 'a' ? 'adosado' : M(S.l[k].r) + (S.l[k].t === 'v' ? ' (vía)' : '')}`).join(', ');
const TIPO_ES = { R: 'recta', L: 'en L', U: 'en U', C: 'en C' };
function ficha() {
  const R = P.resumen(S), C = P.columnas(S), vue = 'fpid'.split('').filter(k => P.volado(S, k)).map(k => `${P.LADOS[k].toLowerCase()} ${M(P.volado(S, k))}`).join(', ');
  const breve = `Terreno ${M(S.a)}×${M(S.b)} m; retiros: ${lados_()}. ${S.np > 1 ? `${S.np} plantas (${R.areas.map(m2).join('+')} m²)` : `${m2(R.area)} m²`}: ${P.lista(S)}.${S.np > 1 ? ` Escalera ${TIPO_ES[S.es.t]}.` : ''} ${C.K.length} columnas ${S.co.join('×')} cm.`;
  return { R, C, breve, texto: `Terreno ${M(S.a)} × ${M(S.b)} m; retiros: ${lados_()}. ${S.np > 1 ? `${S.np} plantas, ${R.areas.map(m2).join(' + ')} m²` : `${m2(R.area)} m²`}: ${P.lista(S)}. ${S.np > 1 ? `Escalera ${TIPO_ES[S.es.t]} de ${M(S.es.an)} m${S.es.b ? ` con ${S.es.b === 1 ? (bajo_()?.lleno ? 'baño completo' : 'medio baño') : 'bodega'} debajo` : ''}; pisos de ${S.al.slice(0, S.np - 1).map(v => M(v)).join(' y ')} m${vue ? `; volados: ${vue}` : ''}. ` : ''}${C.K.length} columnas de ${S.co.join('×')} cm; paredes de ${S.pa.join(' y ')} cm.` };
}
/* La cotización sale de los m² del diseño: cambia con cada ambiente que se agrega, se quita o se mueve. */
let elegidos = [...PRECIOS.TODOS];
const { usd } = PRECIOS, precioDe = (ids = elegidos) => !S || !P.plantas(S)[0].length ? null : proy?.d ? PRECIOS.deProyecto(P.resumen(S).area, proy.d.planos, proy.d.tarifa) : PRECIOS.calcula(P.resumen(S).area, ids);
function cuanto() {
  const c = paso > 1 && paso < 4 ? precioDe(PRECIOS.TODOS) : null, b = $('#cuanto');
  $$('.cuanto-p').forEach(p => { p.hidden = !c; if (c) p.innerHTML = proy ? `Total con este cambio: <b>${usd(c.total)}</b> con IVA` : `Planos completos: <span class="oferta">${PRECIOS.oferta(usd(c.normal), c.desc, usd(c.sub))}</span> + IVA`; });
  b.hidden = !c || paso < 2; if (c) { b.innerHTML = proy ? `<b>${usd(c.total)}</b> con IVA` : `<b>${usd(c.sub)}</b> + IVA`; b.setAttribute('aria-label', `Planos completos, ${usd(c.sub)} más IVA. Ver mi cotización`); }
}
function cotizaProyecto() {
  const c = $('#cotiza'), d = proy.d, R = precioDe(), b = $('#siQuiero'), nota = $('#notaCambio')?.value || ''; $('#pregunta h2').textContent = 'Cambio en el proyecto'; $('#detalles').hidden = $('.guarda').hidden = true; mesa.dataset.hoja = 'larga';
  if (!d) { c.innerHTML = `<p>${proy.falla ? 'No pudimos abrir el proyecto. Revisa tu conexión y vuelve a cargar la página.' : 'Abriendo el proyecto…'}</p>`; b.disabled = true; return; }
  const vale = d.versiones.find(v => v.n === d.vale), saldo = R ? R.total - d.pagado : 0, cerrado = d.listo && d.saldo <= 0, base = d.versiones.find(v => v.n === d.espera) || vale, igual = base.diseno === enlace(true), falta = P.pendientes(S), [mA, mB] = PRECIOS.rango(d.versiones[0].area), fuera = !!R && !cerrado && !igual && (R.area < mA || R.area > mB); b.textContent = 'Guardar y proponer este cambio'; b.disabled = !R || cerrado || igual || fuera;
  c.innerHTML = !R ? '<p>Agrega ambientes a la casa.</p>' : `<dl class="cot"><div><dt>Área</dt><dd>${m2(vale.area)} → ${m2(R.area)} m²</dd></div><div><dt>Total con IVA</dt><dd>${usd(vale.total)} → ${usd(R.total)}</dd></div><div><dt>Pagado</dt><dd>${usd(d.pagado)}</dd></div><div class="total"><dt>${saldo < 0 ? 'Quedaría a favor' : 'Quedaría por pagar'}</dt><dd>${usd(Math.abs(saldo))}</dd></div></dl>` +
    (cerrado ? '<p>Este proyecto ya está entregado. El diseño se puede ver, pero no cambiar.</p>' : igual ? '<p>Cambia algo en la casa para proponerlo.</p>' : fuera ? `<p class="aviso-pago">El área debe quedar entre ${m2(mA)} y ${m2(mB)} m², porque el anticipo se pagó por ${m2(d.versiones[0].area)} m². ${R.area > mB ? 'Achica la casa' : 'Agranda la casa'} para poder proponer el cambio.</p>` : `<label for="notaCambio"><b>¿Qué cambió y por qué?</b></label><textarea id="notaCambio" maxlength="500"></textarea>${falta ? `<p>El diseño tiene ${falta === 1 ? 'un aviso' : `${falta} avisos`} por revisar.</p>` : ''}<p>${d.rol === 'Asesor' ? 'El cliente' : 'Tu asesor'} debe aceptarlo para que valga.</p>`) + '<p class="aviso-pago" id="avisoCambio" role="alert" hidden></p><button type="button" class="enlace" id="alProyecto">Volver al proyecto sin guardar</button>';
  if ($('#notaCambio')) $('#notaCambio').value = nota; $('#alProyecto').addEventListener('click', aProyecto);
}
async function guardaCambio() {
  const b = $('#siQuiero'), R = precioDe(), av = $('#avisoCambio'), nota = $('#notaCambio').value.trim(); if (nota.length < 4) { av.hidden = false; av.textContent = 'Escribe qué cambió, para que quede en el registro.'; $('#notaCambio').focus(); return; }
  b.disabled = true; b.textContent = 'Guardando…'; const r = await AGIL.pide({ action: 'guardarVersion', ...quien(), diseno: enlace(true), area: R.area, nota }); if (r.status === 'ok') return aProyecto();
  b.disabled = false; b.textContent = 'Guardar y proponer este cambio'; av.hidden = false; av.textContent = r.codigo === 'cerrado' ? 'Este proyecto ya está entregado.' : r.codigo === 'igual' ? 'Este diseño es igual al último guardado.' : r.codigo === 'margen' ? `El área no puede variar más de ${PRECIOS.MARGEN} % frente a la del anticipo.` : 'No pudimos guardar el cambio. Intenta de nuevo.';
}
if (proy) AGIL.pide({ action: 'verProyecto', ...quien() }).then(r => { if (r.status === 'ok') proy.d = r; else proy.falla = true; pideCuanto(); if (paso === 4) cotiza(); });
function cotiza() {
  if (proy) return cotizaProyecto();
  const R = precioDe(), T = precioDe(PRECIOS.TODOS), c = $('#cotiza'); $('#siQuiero').disabled = !R; if (!T) { c.innerHTML = '<p>Agrega ambientes a tu casa para ver el precio.</p>'; return; }
  const foco = c.contains(document.activeElement) ? document.activeElement.value : '', V = PRECIOS.VIS, social = S.np === 1 && T.area <= V.max && V.precio < T.sub;
  const dR = R?.todo ? PRECIOS.DESC_TODO : PRECIOS.DESC_WEB;
  c.innerHTML = `<fieldset class="mas"><legend>Escoge tus planos</legend><div class="cot-planos">${PRECIOS.TODOS.map((id, i) => `<label><input type="checkbox" value="${id}"${elegidos.includes(id) ? ' checked' : ''}><span>${T.filas[i].nombre.replace('Planos ', '').replace(/^./, x => x.toUpperCase())}</span><span class="oferta">${PRECIOS.oferta(usd(T.filas[i].normal), dR, usd(Math.round(T.filas[i].normal * (100 - dR) / 100)))}</span></label>`).join('')}</div></fieldset>` +
    (R ? `<dl class="cot"><div class="antes"><dt>${R.todo ? 'Juego completo' : R.lista.length > 1 ? `${R.lista.length} planos` : 'Un plano'}, ${m2(R.area)} m²</dt><dd><s>${usd(R.normal)}</s></dd></div><div class="baja"><dt>Descuento del ${R.desc} %${R.todo ? ' por el juego completo' : ' por contratar en la web'}</dt><dd>−${usd(R.normal - R.sub)}</dd></div><div class="mas"><dt>Subtotal</dt><dd>${usd(R.sub)}</dd></div><div class="mas"><dt>IVA ${PRECIOS.IVA} %</dt><dd>${usd(R.iva)}</dd></div><div class="total"><dt>Total con IVA</dt><dd>${usd(R.total)}</dd></div></dl>
      <p class="mas">${R.todo ? 'Incluye el presupuesto de construcción y el cronograma valorado. ' : `El juego completo cuesta ${usd(T.total)} con IVA y añade presupuesto de construcción y cronograma valorado. `}Pagas ${usd(R.anticipo)} de anticipo y ${usd(R.saldo)} al recibir tus planos.</p>` : '<p>Escoge al menos un plano.</p>') +
    (social ? `<div class="condicion"><h3>¿Es una vivienda de interés social?</h3><p>Si no lleva losas, el proyecto completo cuesta ${usd(V.precio)} + IVA. Un asesor la define contigo.</p><a class="enlace" target="_blank" rel="noopener" href="asesor.html#social~${enlace(true).split('#')[1]}">Hablar con un asesor</a></div>` : '') +
    `<div class="suelos mas">${PRECIOS.suelos('', false)}</div><p class="nota mas">El trámite en el municipio se cotiza aparte.</p>`;
  if (foco) $(`[value="${foco}"]`, c)?.focus({ preventScroll: true });
}
$('#cotiza').addEventListener('change', e => { if (e.target.type !== 'checkbox') return; elegidos = $$('#cotiza input:checked').map(x => x.value); cotiza(); });
function panel4() { const R = P.resumen(S); $('#tuCasa').textContent = `Tu casa: ${S.np > 1 ? `${S.np} plantas y ` : ''}${m2(R.area)} m² con ${P.lista(S).replace(/(\d) /g, '$1\u00a0')}.`; $('#enlaceD').value = enlace(true); cotiza(); }
const arriba = () => { panel.scrollTop = 0; $('.panel>[data-p]:not([hidden])').scrollTop = 0; };
$('#siQuiero').addEventListener('click', () => { if (proy) return guardaCambio(); pregunta.hidden = true; forma.hidden = false; mesa.classList.add('pide'); (movil.matches ? $('h2', forma) : $('#p_nombre')).focus({ preventScroll: true }); arriba(); });   // en el celular no se abre el teclado de golpe
const comparte = !!navigator.share && movil.matches; if (comparte) $('#copia').textContent = 'Compartir';
$('#copia').addEventListener('click', async e => { const c = $('#enlaceD'), b = e.currentTarget; let ok = false; if (comparte) try { return await navigator.share({ title: 'Mi casa en ÁGILMENTE', url: c.value }); } catch (x) { if (x.name === 'AbortError') return; } try { await navigator.clipboard.writeText(c.value); ok = true; } catch (x) { c.select(); try { ok = document.execCommand('copy'); } catch (y) {} } b.textContent = ok ? 'Copiado' : 'Selecciónalo y cópialo'; setTimeout(() => b.textContent = comparte ? 'Compartir' : 'Copiar', 2600); });
forma.addEventListener('submit', async e => {
  e.preventDefault(); if (forma.website_url.value) return; const f = ficha(), n = f.R.n, v = k => forma[k].value.replace(/<[^>]*>/g, '').trim().substring(0, 200), boton = $('.enviar', forma), rot = boton.textContent, estado = $('.estado', forma);
  const corto = enlace(true).length < 330 ? enlace(true) : enlace(false), extra = ['recibidor', 'garaje', 'patio', 'lavanderia', 'local', 'estudio', 'porche', 'terraza', 'balcon', 'bodega'].filter(k => n[k]).map(k => P.TIPOS[k].n).join(', ');
  const d = { action: 'saveLead', nombre: v('nombre'), cedula: '', telefono: v('telefono'), email: v('email'), canton: v('canton'), frente: String(S.a / 100), fondo: String(S.b / 100), terreno_regular: '', pisos: String(S.np), dormitorios: String(n.dormitorio || 0), banos: String((n.bano || 0) + (n.medio || 0)), espacios: extra, urgencia: '', subir_proyecto: 'Sí', comentarios: `${corto} ${PRECIOS.texto(precioDe())} ${f.breve}`.substring(0, Math.max(500, corto.length)), servicio: 'Planos' };
  const w = AGIL.wa(['Hola ÁGILMENTE, diseñé mi casa en su web y quiero mis planos aprobados.', '', `Nombre: ${d.nombre}`, `Teléfono: ${d.telefono}`, `Cantón: ${d.canton}`, f.texto, '', `Cotización: ${PRECIOS.texto(precioDe())}`, '', `Mi diseño: ${enlace(true)}`].join('\n'));
  $$('[data-wa-d]').forEach(a => a.href = w); boton.disabled = true; boton.textContent = 'Enviando…'; estado.hidden = true; const ok = await AGIL.enviar(d); boton.disabled = false; boton.textContent = rot;
  if (ok) {                                                     // solo se paga un diseño terminado; con algo por corregir, primero lo ve un asesor
    const c = precioDe(), falta = P.pendientes(S), q = enlace(true).split('#')[1] + (c && !c.todo ? '.' + c.lista.join('-') : ''); $('#pagaD').hidden = !c; $('#irPago').hidden = !!falta;
    if (c) $('#cuentaD').textContent = falta ? 'Tu diseño tiene puntos por revisar. Un asesor los ve contigo antes del pago.' : `${c.todo ? 'Tus planos completos cuestan' : 'Los planos que escogiste cuestan'} ${PRECIOS.usd(c.total)} con IVA. Si quieres empezar ya, paga el 50 % de anticipo.`;
    $('#irPago').textContent = c ? `Pagar anticipo de ${PRECIOS.usd(c.anticipo)}` : ''; $('#irPago').href = 'pago.html#' + q; try { sessionStorage.setItem('agilmente_pago', q); sessionStorage.setItem('agilmente_cliente', JSON.stringify({ nombre: d.nombre, telefono: d.telefono, canton: d.canton })); } catch (x) {}
    forma.hidden = true; hecho.hidden = false; hecho.focus({ preventScroll: true }); arriba(); } else { estado.hidden = false; estado.scrollIntoView({ block: 'nearest' }); }
});

/* ---------- Pasos ---------- */
function irA(n) {
  if (n === 2 && paso >= 3 && G && !S.e) fija({ ...S, e: P.suyos(S, G) }); if (n === 2 && paso >= 3) verCol = true;   // al volver de Columnas se quedan en su sitio y se ven sobre los ambientes
  if (n > 1 && !P.plantas(S)[0].length) { if (paso === 1) { const o = salida(); avisa(o.t, o.b, o.f); } return; } const antes = paso; amoblando = null; paso = n; sel = null; modo = null; sub = null; tarjeta = null; clase('tarjeta', false); clase('limpia', false); pista(); tostada.hidden = true; mesa.dataset.paso = n; elige(false); $$('[data-p]').forEach(p => p.hidden = +p.dataset.p !== n);
  $$('.etapas [data-paso]').forEach(b => { b.removeAttribute('aria-current'); if (+b.dataset.paso === Math.floor(n)) b.setAttribute('aria-current', 'step'); b.parentElement.classList.toggle('prox', +b.dataset.paso === Math.floor(n) + 1); }); hoja('corta', true);
  arriba(); mesa.classList.remove('pide'); if (n === 3 && S.k) fija(P.enPlanta(S, 0)); if (n === 1.5) { enP = S.k; if (!pedido || antes > 2) { pedido = deCasa(S); pidio = false; falto = null; } if (!tocado && !opciones.length) arma('mas'); } deduce(); if (n === 1) llenaTerreno(true); if (n === 4) { pregunta.hidden = false; forma.hidden = true; hecho.hidden = true; panel4(); } pisos(); panel1(); panelPide(true); panel2(); panel3(); if (movil.matches && !flotante()) barra(); chip(); fab(); pintaOpciones(); encuadra(true); if (n === 3) { clava(); pista(5); } if (n === 2) pista(1); if (n === 1 && movil.matches) pista(6);
}
movil.addEventListener('change', () => { tarjeta = null; sub = null; clase('tarjeta', false); clase('limpia', false); for (const c of [$('#caja'), $('#cajaCol')]) c.innerHTML = ''; panel1(); panel2(); panel3(); barra(); chip(); fab(); pintaOpciones(); encuadra(false); });

/* ---------- Arranque ---------- */
/* Un diseño trabajado no se pierde al entrar con otras medidas o con el enlace de otra persona: queda como anterior y se puede volver a él. */
function respalda(c) { if (c && guardado.lee('_suyo') && P.decodifica(c)) { guardado.pon(c, '_anterior'); return true; } }
function anterior() { const c = guardado.lee('_anterior'), D = c && c !== P.codifica(S) && P.decodifica(c), b = $('#anterior'); b.hidden = !D; if (D) b.textContent = `Volver a mi diseño${D.np > 1 ? ` de ${D.np} plantas` : ''}`; return D; }
function alAnterior() { const D = anterior(); if (!D) return; const c = P.codifica(S); if (tocado) guardado.pon(c, '_anterior'); tocado = true; S = D; sel = null; hist = []; pos = -1; deduce(); anota(); llenaTerreno(true); irA(2); }
$('#anterior').addEventListener('click', alAnterior);
function abre() {
  let h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {} try { h ||= sessionStorage.getItem('agilmente_terreno') || ''; sessionStorage.removeItem('agilmente_terreno'); } catch (e) {} const t = /^t(\d{3,4})x(\d{3,5})(?:p([123]))?$/.exec(h), d = /^d1/.test(h) && P.decodifica(h.slice(1)); let ini = 1, dice = ''; raiz = null;
  const mio = guardado.lee() || '', suyo = !!guardado.lee('_suyo'); let vuelta = false; if (d) { S = d; tocado = mio !== h.slice(1) || suyo; ini = mio === h.slice(1) ? suyo ? 2 : 1 : 3; if (ini === 3) { dice = 'Este es el diseño guardado en el enlace.'; vuelta = respalda(mio); } }
  else { const a = P.decodifica(mio); if (t) { const [x, y, np] = [tope(+t[1], 500, 4000), tope(+t[2], 600, 10000), +(t[3] || 1)]; if (a && a.a === x && a.b === y && a.np === np) { S = a; tocado = suyo; } else { vuelta = respalda(mio); if (vuelta) dice = `Tu diseño de ${M(a.a)} × ${M(a.b)} m sigue guardado.`; tocado = false; S = P.casa({ ...P.nuevo(x, y), np, ...(np > 2 ? { co: [30, 30] } : {}) }); } ini = tocado ? 2 : 1.5; } else if (a) { S = a; tocado = suyo; ini = suyo ? 2 : 1; if (suyo) dice = 'Seguimos donde te quedaste.'; } else S = P.casa(P.nuevo()); }
  const viejo = !d && tocado && guardado.lee('_v') !== '2'; guardado.pon('2', '_v');
  if (/^d1/.test(h) && !d) dice = 'Ese enlace no se pudo leer. Puedes empezar uno nuevo aquí.';
  hist = []; pos = -1; pedido = null; pidio = false; falto = null; opciones = []; paso = ini; deduce(); anota(); llenaTerreno(true); if (!S.c.length) ini = 1; irA(ini); if (viejo) { const y = P.daPasos(null, S); if (y.que) { pon(y.S); encuadra(false); return avisa('Le abrí un hall a tu diseño: ahora a cada cuarto se entra sin cruzar otro.', 'Deshacer', () => vuelve(-1)); } } if (dice) vuelta ? avisa(dice, 'Abrir el mío', alAnterior) : avisa(dice, ini === 3 || !tocado ? '' : 'Empezar de nuevo', () => HACE.nuevo());
}
new ResizeObserver(() => { const b = svg.getBoundingClientRect(); if (Math.abs(b.width - cw) > 1 || Math.abs(b.height - ch) > 1) { if (aMano && !gesto) { const n = u; cw = b.width; ch = b.height; vista = { ...vista, w: cw * n, h: ch * n }; caja(vista); } else if (S) encuadra(false); } }).observe(vivo);
addEventListener('hashchange', () => { if (/^#(d1|t\d)/.test(location.hash) && location.hash.slice(2) !== P.codifica(S)) abre(); });
abre(); mesa.classList.add('lista');
}
