/* ÁGILMENTE. Lee servicios y precios del mismo Google Sheets que edita el panel admin.
   Si Google no responde, la página se queda con los datos escritos en el HTML. */
{
const API = 'https://script.google.com/macros/s/AKfycbzfPJK6EQXuOULVVsv5RRXkoiqzpWYuxgcMQEWybnCIUSPUCoOD6-30_1FqapXRdWIK/exec';
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const html = document.documentElement, quieto = matchMedia('(prefers-reduced-motion: reduce)');
let cfg = {};

/* ---------- WhatsApp ---------- */
const MENSAJES = {
  planos: 'Hola ÁGILMENTE, quiero cotizar planos.\n\nCantón: \nMedidas del terreno (frente x fondo): \nNúmero de pisos: ',
  flash: 'Hola ÁGILMENTE, me interesan los Planos Flash en 48 horas.\n\nCantón: \nMedidas del terreno (frente x fondo): \nNúmero de pisos: ',
  social: 'Hola ÁGILMENTE, quiero un asesor para una vivienda de interés social.\n\nCantón: \nÁrea aproximada (m²): ',
  articulo: 'Hola ÁGILMENTE, quiero publicar un artículo.\n\nÁrea: \nTema: \n¿Tengo datos o investigación previa?: '
};
const tel = () => String(cfg.telefono_whatsapp || '593963334582').replace(/\D/g, '');
const wa = texto => `https://wa.me/${tel()}?text=${encodeURIComponent(texto)}`;
function enlaces() {
  $$('[data-wa]').forEach(a => { a.href = wa(MENSAJES[a.dataset.wa] || cfg.mensaje_whatsapp || 'Hola, me interesa conocer más sobre los servicios de ÁGILMENTE.'); });
}

/* Guarda la solicitud en el Google Sheets. Devuelve true solo si Google confirma que la guardó. */
async function enviar(d) {
  const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 20000);
  try {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d), signal: corte.signal }), j = await r.json();
    return r.ok && !j.error && j.success !== false && !/err|fail/i.test(j.status || '');
  } catch (e) { return false; } finally { clearTimeout(reloj); }
}
async function pide(d, espera = 45000) {
  const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), espera);
  try { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d), signal: corte.signal }); return await r.json(); }
  catch (e) { return { status: 'error', codigo: 'red' }; } finally { clearTimeout(reloj); }
}
window.AGIL = { wa, enviar, pide, API };

/* ---------- Datos del panel admin ---------- */
const precio = v => v === '' || v == null ? '' : isNaN(v) ? String(v) : 'Desde $' + v;
function pinta(c) {
  cfg = c;
  const lista = Array.isArray(c.servicios) ? c.servicios : [], conocidos = new Set();
  $$('[data-id]').forEach(el => {
    const s = lista.find(x => x.id === el.dataset.id); if (!s) return;
    conocidos.add(s.id);
    el.hidden = s.activo === false;
    const p = $('.precio', el); if (p) p.textContent = window.PRECIOS?.porM2(s.id) || precio(s.precio);   // los planos salen de la tabla por m², no del panel
    const d = $('[data-desc]', el); if (d && s.desc) d.textContent = s.desc;
    if (el.dataset.detalle != null && s.desc) el.dataset.detalle = s.desc;
  });
  const extra = $('#extra');                                   // servicios nuevos creados desde el admin
  if (extra) {
    $$('[data-nuevo]', extra).forEach(n => n.remove());
    lista.filter(s => s.activo !== false && !conocidos.has(s.id)).forEach(s => {
      const li = document.createElement('li'); li.dataset.nuevo = '';
      for (const [t, k, v] of [['h3', '', s.nombre], ['span', 'precio', precio(s.precio)], ['p', '', s.desc]]) { const e = document.createElement(t); if (k) e.className = k; e.textContent = v || ''; li.append(e); }
      extra.append(li);
    });
  }
  const pon = (id, v) => { const e = document.getElementById(id); if (e && v) e.textContent = v; };
  pon('heroTitle', c.hero_titulo); pon('heroSub', c.hero_subtitulo);
  const t = tel(), bonito = /^593\d{9}$/.test(t) ? `+593 ${t.slice(3, 5)} ${t.slice(5, 8)} ${t.slice(8)}` : '+' + t;
  $$('[data-tel]').forEach(a => { a.href = 'tel:+' + t; a.textContent = bonito; });
  if (c.email_contacto && !/^info@agilmente/.test(c.email_contacto)) $$('[data-correo]').forEach(a => { a.href = 'mailto:' + c.email_contacto; a.textContent = c.email_contacto; });
  enlaces(); if (plano) detalle(plano.dataset.capa);
}
async function carga() {
  try { const g = JSON.parse(localStorage.getItem('agilmente_cfg')); if (g) pinta(g); } catch (e) {}
  try {
    const d = await (await fetch(API + '?action=getConfig&t=' + Date.now())).json();
    if (d.status === 'ok' && d.config) { pinta(d.config); try { localStorage.setItem('agilmente_cfg', JSON.stringify(d.config)); } catch (e) {} }
  } catch (e) {}                                               // sin conexión: se quedan los datos del HTML
}

/* ---------- Planta por capas ---------- */
const plano = $('.plano'), botones = $$('.capas button');
function detalle(c) { const b = botones.find(x => x.dataset.c === c); if (b) $('#detalle').textContent = b.dataset.detalle; }
function capa(c) { plano.dataset.capa = c; botones.forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c)); detalle(c); }
let turno;
botones.forEach(b => b.addEventListener('click', () => { clearTimeout(turno); plano.dataset.viva = ''; plano.classList.remove('espera', 'traza'); capa(b.dataset.c); }));
function recorre() {                                           // un solo recorrido; tocar una capa lo detiene
  const orden = ['arq', 'estr', 'elec', 'hidro', 'todo'].filter(c => botones.some(b => b.dataset.c === c && !b.hidden));
  let i = 0; const paso = () => { if (i === 1) { plano.classList.remove('traza'); plano.dataset.viva = ''; } capa(orden[i++]); if (i < orden.length) turno = setTimeout(paso, i === 1 ? 2900 : 2300); };
  paso();
}

/* ---------- Movimiento ---------- */
const numera = svg => $$('.l,text,.doi', svg).forEach((p, i) => p.style.setProperty('--i', i));
function traza(svg) { if (!svg) return; numera(svg); svg.classList.remove('espera'); svg.classList.add('traza'); }
function dibujaPortada() { alVer($('.casa'), traza, .3); setTimeout(() => alVer($('.hojas'), traza, .5), 450); }   // cada dibujo empieza cuando se ve

function abre() {
  /* El logo entero, cae el rayo, se separan los hemisferios y se vuelven las dos puertas. */
  const caja = $('#mente'), R = caja.getBoundingClientRect(), W = R.width, H = R.height, apilado = matchMedia('(max-width:999px)').matches;
  const M = apilado ? $('.puerta.planos').offsetHeight : 0, k = apilado ? parseFloat(getComputedStyle($('.puerta.articulos')).paddingTop) - 24 : 0;
  const lob = [[-83, 174.5, 76.5], [-167.5, 92, 93.5], [-188, 0, 108.5], [-153.5, -102.5, 95.5], [-79, -178.5, 72.5]];   // los cinco lóbulos del logo
  const borde = [];                                            // contorno exterior del hemisferio izquierdo, de abajo hacia arriba
  const puntas = [130.6, 162.7, 200, 233], grados = [92.3, 93, 94, 95.5, 97.5, 267.8, 267, 266, 264.5, 262.5, ...puntas];      // las puntas entre lóbulos van exactas
  for (let g = 100; g <= 260; g += 2.5) if (puntas.every(q => Math.abs(q - g) > 1)) grados.push(g);
  for (const g of grados.sort((x, y) => x - y)) {
    const a = g * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a); let m = 0;
    for (const [x, y, r] of lob) { const b = dx * x + dy * y, q = b * b - x * x - y * y + r * r; if (q > 0) m = Math.max(m, b + Math.sqrt(q)); }
    borde.push([dx * m, dy * m]);
  }
  borde.unshift([-7.9, 159.9], [-6.5, 174.5]); borde.push([-6.5, -178.5], [-7.8, -164.7]);                                  // remate donde el rayo toca los lóbulos
  const s = Math.min(W / 690, (apilado ? Math.min(H, innerHeight - R.top) : H) / 560), cx = W / 2, cy = apilado ? Math.min(H, Math.max(300, innerHeight - R.top)) / 2 : H / 2;
  const der = p => [-p[0], p[1]];
  const rayoI = [[-12, -151], [-90, 39], [-6.5, 39], [-6.5, 174.5]], rayoD = [[6.5, -178.5], [6.5, -39], [90, -39], [12.5, 145]];
  const cerrado = r => r.map(p => [0, p[1]]);
  const junta = l => l.map(p => Math.abs(p[0]) < 14 ? [0, p[1]] : p);   // antes del rayo las dos mitades se tocan
  const gira = p => apilado ? [-p[1], p[0]] : p;               // en celular el cerebro nace de pie y gira 90 grados
  const pon = (pts, e) => pts.map(gira).map(([x, y]) => [cx + x * s * e, cy + y * s * e]);
  const u = H / 300;
  const finI = apilado ? [[W, M - 12], [.37 * W, M - k], [.37 * W, M - 4], [0, M - 4]] : [[W / 2 - 12 * u, 0], [W / 2 - 90 * u, .63 * H], [W / 2 - 6.5 * u, .63 * H], [W / 2 - 6.5 * u, H]];
  const finD = apilado ? [[W, M + 4], [.63 * W, M + 4], [.63 * W, M + k], [0, M + 12]] : [[W / 2 + 6.5 * u, 0], [W / 2 + 6.5 * u, .37 * H], [W / 2 + 90 * u, .37 * H], [W / 2 + 12 * u, H]];
  const caja4 = apilado ? { i: [0, 0, W, M], d: [0, M, W, H] } : { i: [0, 0, W / 2, H], d: [W / 2, 0, W, H] };
  function rect(pts, [x0, y0, x1, y1], ox, oy) {               // cada punto del lóbulo viaja al borde de su puerta
    const fin = pts.map(([px, py]) => {
      const dx = px - cx || 1e-6, dy = py - cy || 1e-6; let t = Infinity;
      for (const [d, o, a, b] of [[dx, ox, x0, x1], [dy, oy, y0, y1]]) { const z = d > 0 ? (b - o) / d : (a - o) / d; if (z >= 0) t = Math.min(t, z); }
      return [ox + dx * t, oy + dy * t];
    });
    for (const q of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
      if (Math.abs(q[0] - ox) < 1 || Math.abs(q[1] - oy) < 1) continue;
      let j = 0, m = Infinity; fin.forEach((f, i) => { const d = Math.hypot(f[0] - q[0], f[1] - q[1]); if (d < m) { m = d; j = i; } }); fin[j] = q;
    }
    return fin;
  }
  const poli = a => `polygon(${a.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',')})`;
  const bI = borde, bD = borde.map(der);
  const ejeX = apilado ? W / 2 : W / 2, ejeY = apilado ? M : H / 2;
  const capaIntro = document.createElement('div'); capaIntro.className = 'intro'; capaIntro.innerHTML = '<i class="a"></i><i class="b"></i>'; capaIntro.style.transformOrigin = `${cx}px ${cy}px`;
  caja.append(capaIntro);
  const cuadros = (rayo, lobs, fin, c) => { const L = pon(lobs, 1); return [
    { clipPath: poli([...pon(cerrado(rayo), .92), ...pon(junta(lobs), .92)]), easing: 'cubic-bezier(.2,.8,.3,1)' },
    { clipPath: poli([...pon(cerrado(rayo), 1), ...pon(junta(lobs), 1)]), offset: .14, easing: 'linear' },
    { clipPath: poli([...pon(cerrado(rayo), 1), ...pon(junta(lobs), 1)]), offset: .2, easing: 'cubic-bezier(.1,1,.3,1)' },
    { clipPath: poli([...pon(rayo, 1), ...L]), offset: .3, easing: 'linear' },
    { clipPath: poli([...pon(rayo, 1), ...L]), offset: .46, easing: 'cubic-bezier(.7,0,.15,1)' },
    { clipPath: poli([...fin, ...rect(L, c, ejeX, ejeY)]) }]; };
  const T = { duration: 1250, fill: 'both' };
  $('.a', capaIntro).animate(cuadros(rayoI, bI, finI, caja4.i), T);
  const fin = $('.b', capaIntro).animate(cuadros(rayoD, bD, finD, caja4.d), T);
  if (apilado) capaIntro.animate([{ transform: 'rotate(-90deg)' }, { transform: 'rotate(-90deg)', offset: .46, easing: 'cubic-bezier(.7,0,.15,1)' }, { transform: 'none' }], T);
  return fin.finished.then(() => { html.classList.replace('abre', 'abrio'); capaIntro.remove(); });
}

function alVer(el, f, r = .3) { if (!el) return; const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); f(el); } }, { threshold: r }); o.observe(el); }

addEventListener('DOMContentLoaded', () => {
  enlaces(); carga();
  const barra = $('.barra'), flota = $('.flota'), mente = $('#mente');
  const alBajar = () => barra.classList.toggle('baja', scrollY > 8); addEventListener('scroll', alBajar, { passive: true }); alBajar();
  if (flota && mente) { const ven = new Set(), o = new IntersectionObserver(L => { L.forEach(e => ven[e.isIntersecting ? 'add' : 'delete'](e.target)); flota.classList.toggle('lejos', ven.size > 0); }, { threshold: .12 }); [mente, $('.tu-lote .cuatro'), $('.tu-lote .tramo')].forEach(e => e && o.observe(e)); }   // no tapa la portada ni los campos del terreno
  if (plano) {
    if (quieto.matches) capa('todo');
    else { const sv = $('svg', plano); numera(sv); plano.classList.add('espera'); alVer(plano, () => { plano.classList.remove('espera'); plano.classList.add('traza'); recorre(); }, .35); }
  }
  if (quieto.matches) return html.classList.remove('abre');
  if (mente) {
    $$('.dibujo').forEach(d => { numera(d); d.classList.add('espera'); });
    if (html.classList.contains('abre')) abre().then(dibujaPortada).catch(() => { html.classList.remove('abre'); $('.intro')?.remove(); dibujaPortada(); });
    else dibujaPortada();
  }
  const art = $('.art'); if (art) { numera(art); art.classList.add('espera'); alVer(art, traza, .25); }
  $$('.pasos,.cierre').forEach(s => { s.classList.add('por-ver'); alVer(s, x => x.classList.remove('por-ver'), .35); });
});

/* ---------- Tu terreno: la casa que entra, en vivo ---------- */
const lote = $('#loteVivo');
if (lote) {
  const caja = lote.parentElement, fr = $('#l_frente'), fo = $('#l_fondo'), cabe = $('#cabe'), ir = $('#irDisena'), cm = (e, a, b) => { const v = parseFloat(e.value.replace(',', '.')); return v >= a && v <= b ? Math.round(v * 100) : null; }; let motor, reloj, hecho = '';
  const trae = () => motor ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'plano.js'; s.onload = ok; s.onerror = () => { motor = null; no(); }; document.head.append(s); });
  const dibuja = () => {
    const P = Plano, a = cm(fr, 5, 40), b = cm(fo, 6, 100), np = +$('[name=l_np]:checked').value; if (!a || !b) { cabe.textContent = 'El frente va de 5 a 40 m y el fondo de 6 a 100 m.'; return; } ir.href = `disenar.html#t${a}x${b}p${np}`; ir.dataset.t = `t${a}x${b}p${np}`;
    const w = caja.clientWidth, h = caja.clientHeight, clave = [a, b, np, w, h].join(); if (clave === hecho) return; const cambio = hecho && !hecho.endsWith(`${w},${h}`) ? false : !!hecho; hecho = clave;
    const S = P.casa({ ...P.nuevo(a, b), np, co: np > 2 ? [30, 30] : [25, 25] }), t = 24, l = 40, y = 62, u = Math.max(a / (w - 2 * l), b / (h - t - y)), W = w * u, H = h * u, z = P.zona(S), V = P.vanos(S), N = P.nombres(S), g = P.principal(S), R = P.resumen(S);
    lote.setAttribute('viewBox', `${-(W - a) / 2} ${-t * u - (H - b - (t + y) * u) / 2} ${W} ${H}`);
    lote.innerHTML = `<defs><pattern id="rayas" patternUnits="userSpaceOnUse" width="9" height="9" patternTransform="scale(${u}) rotate(45)"><path d="M0 0V9"/></pattern></defs>${P.pintaLote(S, u)}${P.pintaCotas(S, u)}<g class="casa-viva" transform="translate(${z.x} ${z.y})">${S.c.map(r => P.pintaCuarto(r, N, V, u, r.id === g, { S })).join('')}${P.pintaMuros(S, V)}</g>`;
    if (cambio && !quieto.matches) $('.casa-viva', lote).animate([{ opacity: 0 }, { opacity: 1 }], 260);
    const di = document.createElement('b'); di.textContent = `${R.area.toFixed(0)} m²`; if (S.c.length) cabe.replaceChildren('Entra una casa de ', di, np > 1 ? ` en ${np} plantas con ${P.lista(S)}.` : ` con ${P.lista(S)}.`); else cabe.textContent = np > 1 ? 'Con los retiros usuales no entra una casa con escalera. Entra al diseñador para ajustarlos o prueba con una planta.' : 'Con los retiros usuales no entra una casa cómoda. Entra al diseñador para ajustarlos.';
  };
  const pide = (e, ya) => { clearTimeout(reloj); reloj = setTimeout(() => trae().then(dibuja).catch(() => {}), ya ? 0 : 220); };
  for (const e of [fr, fo]) { e.addEventListener('input', pide); e.addEventListener('focus', () => { trae().catch(() => {}); e.select(); }); } $$('[name=l_np]').forEach(e => e.addEventListener('change', () => pide(0, true)));
  ir.addEventListener('click', () => { try { sessionStorage.setItem('agilmente_terreno', ir.dataset.t || ''); } catch (e) {} });   // por si el navegador pierde lo que va después del #
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); pide(0, true); new ResizeObserver(() => pide()).observe(caja); } }, { rootMargin: '500px' }).observe(caja);
}

/* ---------- Formularios ---------- */
const form = $('form[data-form]');
if (form) {
  const boton = $('.enviar', form), estado = $('.estado', form), listo = $('.listo'), rotulo = boton.textContent;
  const datos = () => {
    const d = { action: 'saveLead' };
    new FormData(form).forEach((v, k) => { if (k === 'website_url') return; d[k] = d[k] ? d[k] + ', ' + v : v; });
    for (const k in d) d[k] = String(d[k]).replace(/<[^>]*>/g, '').trim().substring(0, 500);
    return d;
  };
  const resumen = d => {
    const t = [form.dataset.form === 'planos' ? 'Hola ÁGILMENTE, quiero cotizar planos.' : 'Hola ÁGILMENTE, quiero publicar un artículo.', ''];
    $$('[data-n]', form).forEach(e => { const v = d[e.dataset.k || e.name]; if (v) t.push(`${e.dataset.n}: ${v}`); });
    return wa(t.join('\n'));
  };
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (form.website_url.value) return;
    const d = datos(); boton.disabled = true; boton.textContent = 'Enviando…'; estado.hidden = true;
    if (await enviar(d)) { form.hidden = true; $('[data-resumen]', listo).href = resumen(d); listo.hidden = false; listo.focus(); scrollTo({ top: 0 }); }
    else { $('[data-resumen]', estado).href = resumen(d); estado.hidden = false; estado.scrollIntoView({ block: 'center' }); }
    boton.disabled = false; boton.textContent = rotulo;
  });

  const canton = form.canton, aviso = $('#avisoCanton');
  if (canton && aviso) canton.addEventListener('change', () => {
    const si = ['Portoviejo', 'Manta'].includes(canton.value);
    aviso.hidden = !canton.value; aviso.classList.toggle('si', si); aviso.textContent = si ? 'Planos Flash en 48 horas disponible en tu cantón.' : 'Planos Flash en 48 horas solo está disponible en Portoviejo y Manta.';
  });

  const lote = $('.terreno');                                  // el terreno se dibuja a escala con lo que escribe la persona
  if (lote) {
    const mide = () => {
      const a = parseFloat(form.frente.value) || 0, b = parseFloat(form.fondo.value) || 0, ok = a > 0 && b > 0, x = ok ? a : 8, y = ok ? b : 12, q = 104 / Math.max(x, y), w = Math.max(10, x * q), h = Math.max(10, y * q), n = v => v.toLocaleString('es-EC', { maximumFractionDigits: 2 });
      const r = $('rect', lote), t = $$('text', lote);
      Object.entries({ x: 82 - w / 2, y: 62 - h / 2, width: w, height: h }).forEach(([k, v]) => { r.setAttribute(k, v); r.style[k] = v + 'px'; });
      t[0].setAttribute('x', 82); t[0].setAttribute('y', 62 + h / 2 + 20); t[0].textContent = ok ? n(a) + ' m' : 'Frente';
      t[1].setAttribute('transform', `translate(${82 - w / 2 - 9} 62) rotate(-90)`); t[1].textContent = ok ? n(b) + ' m' : 'Fondo';
      $('b', lote).textContent = ok ? n(a * b) + ' m²' : 'Tu terreno'; $('span', lote).textContent = ok ? 'Área del terreno, si es rectangular.' : 'Escribe el frente y el fondo para verlo a escala.';
    };
    form.frente.addEventListener('input', mide); form.fondo.addEventListener('input', mide); mide();
  }
}
}
