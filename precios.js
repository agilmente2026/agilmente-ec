/* Precio de los planos por m² de construcción. Una sola tabla para el diseñador, la portada y la página de pago.
   Todo en centavos, para que lo que se muestra y lo que se cobra sean el mismo número. */
{
const PLANOS = { arq: ['Planos arquitectónicos'], estr: ['Planos estructurales y memoria de cálculo'], elec: ['Planos eléctricos'], hidro: ['Planos hidrosanitarios'] };
/* Tarifas vigentes. Se cambian en admin.html y las guarda el servidor, que es el que cobra. Lo de aquí es la tabla inicial, por si no hay conexión.
   Cada rubro: centavos por m² y descuento de la web. todo: descuento del juego completo. social y art: precio sin IVA. */
let T = { arq: [500, 25], estr: [300, 25], elec: [200, 25], hidro: [200, 25], todo: 35, social: 30000, art: 40000 };
const sirve = t => !!t && ['arq', 'estr', 'elec', 'hidro'].every(i => t[i]?.[0] > 0 && t[i][1] >= 0) && t.todo >= 0 && t.social > 0 && t.art > 0;
try { const g = JSON.parse(localStorage.getItem('agilmente_tarifas')); if (sirve(g)) T = g; } catch (e) {}
const MARGEN = 20;   // cuánto puede variar el área después del anticipo, en %. La misma cifra está en Pagos.gs
const rango = a => [Math.ceil(a * (100 - MARGEN)) / 100, Math.floor(a * (100 + MARGEN)) / 100];
const IVA = 15, EXIGEN_SUELOS = ['Portoviejo', 'Manta'];
const VIS = { max: 60, get precio() { return T.social; } };   // vivienda de interés social sin losas: proyecto completo, sin IVA
const DATOS = { si: 'Sí, tiene datos', parte: 'Tiene una parte', no: 'Empieza de cero' };
const TODOS = Object.keys(PLANOS);

function calcula(area, ids, vis, X = T) {
  area = Math.round(area * 100) / 100;
  const lista = TODOS.filter(i => ids.includes(i)); if (!(area >= 1 && area <= 5000) || !lista.length) return null;
  const todo = lista.length === TODOS.length, dd = i => todo ? X.todo : X[i][1], desc = lista.every(i => dd(i) === dd(lista[0])) ? dd(lista[0]) : 0;   // desc en 0: cada plano lleva el suyo
  const filas = lista.map(i => { const normal = Math.round(area * X[i][0]); return { id: i, nombre: PLANOS[i][0], normal, desc: dd(i), valor: Math.round(normal * (100 - dd(i)) / 100) }; });
  const suma = k => filas.reduce((s, f) => s + f[k], 0), normal = suma('normal'), tablaSub = suma('valor'), social = !!vis && todo && area <= VIS.max && VIS.precio < tablaSub, sub = social ? VIS.precio : tablaSub, iva = Math.round(sub * IVA / 100), total = sub + iva, anticipo = Math.ceil(total / 2);
  return { area, lista, todo, vis: social, desc, filas, normal, sub, iva, total, anticipo, saldo: total - anticipo };
}
const usd = c => '$' + (c / 100).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true }).replace(/\s/g, '.');
const m2 = a => a.toLocaleString('es-EC', { maximumFractionDigits: 2 });
const suelos = (canton, estr) => {
  const si = EXIGEN_SUELOS.includes(canton), donde = si ? `En ${canton} es necesario` : 'En los cantones que lo exigen, como Portoviejo y Manta, es necesario';
  return `<h3>El estudio de suelos no está incluido</h3><p>${donde} para elaborar los planos estructurales. Se contrata aparte.${estr && si ? ' Tenlo listo antes de empezar.' : ''}</p>`;
};
const tabla = R => `<table class="tabla-precio"><caption>${R.todo ? 'Juego completo de planos' : 'Tus planos'}, ${m2(R.area)} m² de construcción</caption><tbody>${R.filas.map(f => `<tr><th scope="row">${f.nombre}</th><td class="oferta">${R.vis ? usd(f.normal) : oferta(usd(f.normal), f.desc, usd(f.valor))}</td></tr>`).join('')}
  ${R.normal > R.sub ? `<tr class="menos"><th scope="row">${R.vis ? 'Precio preferencial, vivienda de interés social' : `Ahorras ${R.desc ? `${R.desc} % ` : ''}${R.todo ? 'por el juego completo' : 'por contratar en la web'}`}</th><td>${R.vis ? '−' : ''}${usd(R.normal - R.sub)}</td></tr>` : ''}${R.todo && !R.vis ? '<tr class="menos"><th scope="row">Presupuesto de construcción y cronograma valorado</th><td>Incluidos</td></tr>' : ''}
  <tr><th scope="row">Subtotal</th><td>${usd(R.sub)}</td></tr><tr><th scope="row">IVA ${IVA} %</th><td>${usd(R.iva)}</td></tr><tr class="total"><th scope="row">Total</th><td>${usd(R.total)}</td></tr></tbody></table>`;
const texto = R => `${R.vis ? 'Vivienda de interés social sin losas, proyecto completo' : R.todo ? 'Juego completo' : R.filas.map(f => f.nombre).join(', ')}; ${m2(R.area)} m²; ${usd(R.sub)} + IVA = ${usd(R.total)} (anticipo ${usd(R.anticipo)}).`;
const alcance = '<p>Recibes la documentación necesaria para cargar el proyecto en el municipio. No incluye el estudio de suelos ni el trámite municipal. Los planos y las actas de responsabilidad van firmados por el técnico asistente responsable.</p>';
/* Tarifa normal tachada, descuento y precio de ahora. */
const oferta = (antes, desc, ahora) => !desc ? `<b>${ahora}</b>` : `<s><i class="solo-voz">Antes </i>${antes}</s> <em>−${desc} %</em> <b>${ahora}</b>`;
const porM2 = id => { const todo = id === 'flash', c = todo ? TODOS.reduce((s, i) => s + T[i][0], 0) : TODOS.includes(id) ? T[id][0] : 0, d = todo ? T.todo : T[id]?.[1]; return c ? oferta(usd(c), d, `${d ? 'Ahora ' : ''}${usd(c * (100 - d) / 100)} por m²`) : ''; };   // para la portada
/* Lo mismo que cuentaProyecto en Proyectos.gs: la tarifa de interés social vale hasta 60 m². tarifa en centavos. */
const deProyecto = (area, planos, tarifa, X) => { const R = calcula(area, planos ? planos.split(/[\s,]+/) : TODOS, false, sirve(X) ? X : T); if (!R || !(tarifa > 0 && R.area <= VIS.max)) return R; const iva = Math.round(tarifa * IVA / 100); return { ...R, sub: tarifa, iva, total: tarifa + iva }; };
const cuentaArticulo = () => { const iva = Math.round(T.art * IVA / 100), total = T.art + iva, anticipo = Math.ceil(total / 2); return { articulo: true, sub: T.art, iva, total, anticipo, saldo: total - anticipo }; };
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fichaHtml = t => String(t).split(' | ').map(l => { const i = l.indexOf(': '); return i > 0 && i < 12 ? `<p><b>${esc(l.slice(0, i))}:</b> ${esc(l.slice(i + 2))}</p>` : `<p>${esc(l)}</p>`; }).join('');   // «Área: … | Tema: … | Datos: …»
/* ---------- Transferencia: datos de la cuenta, comprobante y aviso al asesor ---------- */
/* La cuenta no está en la web: la entrega el servidor cuando la persona ya llenó sus datos. */
const aJpg = async f => {                                      // achica la foto para que suba rápido y siempre sea JPG
  const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .82).split(',')[1]; } finally { URL.revokeObjectURL(u); }
};
function transferencia(caja, r, lineas = []) {                 // r: { codigo, valor, banco, titular, cuenta }. Sin cuenta, solo pide el comprobante
  const cod = String(r.codigo).replace(/\W/g, '');
  caja.hidden = false; caja.innerHTML = `<section class="py-cambio transfer"><h2>${r.cuenta ? 'Transfiere desde tu Banco Pichincha' : r.titulo || 'Sube tu comprobante'}</h2>${r.dice ? `<p>${r.dice}</p>` : ''}
    ${r.cuenta ? `<p>Solo recibimos transferencias de Banco Pichincha a Banco Pichincha.</p><dl class="cot"><div><dt>Banco</dt><dd>${esc(r.banco)}</dd></div><div><dt>Número de cuenta</dt><dd><span id="numCuenta">${esc(r.cuenta)}</span></dd></div><div><dt>A nombre de</dt><dd>${esc(r.titular)}</dd></div><div class="total"><dt>Valor exacto</dt><dd>${usd(r.valor)}</dd></div></dl><button type="button" class="sec" data-copia>Copiar el número de cuenta</button><p>Antes de confirmar en tu banco, revisa que el nombre coincida.</p>` : ''}
    <label class="sube"><span>Imagen del comprobante</span><input type="file" accept="image/*"></label><p class="aviso-pago" role="alert" hidden></p><button type="button" class="btn" data-sube>Enviar el comprobante</button></section>`;
  const f = $('input[type=file]', caja), av = $('.aviso-pago', caja), b = $('[data-sube]', caja), di = t => { av.hidden = false; av.textContent = t; };
  $('[data-copia]', caja)?.addEventListener('click', async e => { const x = e.currentTarget; try { await navigator.clipboard.writeText(r.cuenta); x.textContent = 'Copiado'; } catch (y) { getSelection().selectAllChildren($('#numCuenta', caja)); x.textContent = 'Número seleccionado'; } setTimeout(() => { x.textContent = 'Copiar el número de cuenta'; }, 2500); });
  f.addEventListener('change', () => { av.hidden = true; });
  b.addEventListener('click', async () => {
    if (!f.files[0]) return di('Escoge la imagen de tu comprobante.'); b.disabled = true; b.textContent = 'Subiendo…'; av.hidden = true;
    let imagen = ''; try { imagen = await aJpg(f.files[0]); } catch (e) {} const q = imagen ? await window.AGIL.pide({ action: 'crearPago', comprobante: { codigo: cod, imagen } }) : { codigo: 'imagen' };
    if (q.status !== 'ok') { b.disabled = false; b.textContent = 'Enviar el comprobante'; return di(q.codigo === 'imagen' ? 'No pudimos leer esa imagen. Prueba con una captura de pantalla.' : q.codigo === 'espera' ? 'Ya subiste varias imágenes. Escríbele a tu asesor si hace falta otra.' : 'No se pudo subir. Intenta de nuevo.'); }
    const suyo = `https://agilmente.org/proyecto.html#${String(q.proyecto).replace(/\W/g, '')}`;
    caja.innerHTML = `<section class="py-cambio py-avisa"><h2>Recibimos tu comprobante</h2><p>Tu proyecto ya está creado. Envíale el enlace a tu asesor: ahí valida tu pago y empiezan.</p><a class="btn" target="_blank" rel="noopener" href="${esc(window.AGIL.wa(['Hola ÁGILMENTE, hice una transferencia y ya subí el comprobante.', '', ...lineas, `Valor: ${usd(r.valor)}`, `Código: ${cod}`, '', `Mi proyecto: ${suyo}`].join('\n')))}">Enviar por WhatsApp</a><a class="btn-app py-link" href="${suyo}" data-ver>Ver mi proyecto</a><p>Código: <b>${cod}</b></p></section>`; $('[data-ver]', caja).addEventListener('click', () => { if (location.pathname.endsWith('proyecto.html')) setTimeout(() => location.reload()); }); caja.scrollIntoView({ block: 'center' });
  });
  if (!r.quieto) caja.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
const corto = c => usd(c).replace(/,00$/, '');
/* Los precios escritos en la página llevan data-tarifa: arq, estr, elec, hidro, flash, social o art. */
const pintaTarifas = () => document.querySelectorAll('[data-tarifa]').forEach(e => { const k = e.dataset.tarifa, h = k === 'social' || k === 'art' ? `${corto(T[k])} + IVA` : porM2(k); if (h && e.innerHTML !== h) e.innerHTML = h; });
let avisado; const listo = new Promise(r => { avisado = r; });
const traeTarifas = async () => {
  const r = await window.AGIL.pide({ action: 'verProyecto', tarifas: true }, 15000);
  if (r.status === 'ok' && sirve(r.tarifas)) { const cambia = JSON.stringify(r.tarifas) !== JSON.stringify(T); T = r.tarifas; try { localStorage.setItem('agilmente_tarifas', JSON.stringify(T)); } catch (e) {} if (cambia) { pintaTarifas(); document.dispatchEvent(new Event('tarifas')); } }
  avisado();
};
addEventListener('DOMContentLoaded', () => { pintaTarifas(); if (document.querySelector('[data-tarifa],#cotiza,#cobro')) traeTarifas(); else avisado(); });
window.PRECIOS = { transferencia, fichaHtml, MARGEN, rango, deProyecto, calcula, texto, usd, corto, suelos, porM2, oferta, listo, TODOS, PLANOS, VIS, IVA, get T() { return T; } };

const $ = s => document.querySelector(s);

/* ---------- Pedir un artículo ---------- */
const pide1 = $('#pideArticulo');
if (pide1) {
  const lee = k => { try { return JSON.parse(sessionStorage.getItem(k)) || {}; } catch (e) { return {}; } }, av = $('#avisoArticulo'), E = pide1.elements;
  { const c = lee('agilmente_cliente'), a = lee('agilmente_articulo'); E.nombre.value ||= c.nombre || ''; E.telefono.value ||= c.telefono || ''; E.area.value ||= a.area || ''; E.tema.value ||= a.tema || ''; if (a.datos && !E.datos.value) E.datos.value = a.datos; }   // si volvió del pago, no escribe otra vez
  const avisa = (t, foco) => { av.hidden = false; av.textContent = t; foco.focus(); };
  pide1.addEventListener('submit', e => {
    e.preventDefault(); const v = k => E[k].value.replace(/[|\s]+/g, ' ').trim();
    if (v('nombre').length < 3) return avisa('Escribe tu nombre.', E.nombre);
    if (v('telefono').replace(/\D/g, '').length < 7) return avisa('Escribe tu WhatsApp.', E.telefono);
    if (v('area').length < 3) return avisa('Escribe el área de tu artículo.', E.area);
    if (v('tema').length < 10) return avisa('Cuéntanos un poco más de tu tema.', E.tema);
    if (!E.datos.value) return avisa('Marca si ya tienes datos o investigación.', E.datos[0]);
    if (!E.autoriza.checked) return avisa('Marca la casilla de autorización para continuar.', E.autoriza);
    try { sessionStorage.setItem('agilmente_cliente', JSON.stringify({ ...lee('agilmente_cliente'), nombre: v('nombre'), telefono: v('telefono') })); sessionStorage.setItem('agilmente_articulo', JSON.stringify({ area: v('area'), tema: v('tema'), datos: E.datos.value })); } catch (x) { return avisa('Tu navegador no deja guardar la solicitud. Escríbenos por WhatsApp.', E.nombre); }
    location.href = 'pago.html#articulo';
  });
  pide1.addEventListener('input', () => { av.hidden = true; });
}

/* ---------- Pago ---------- */
const pago = $('#cobro');
if (pago) {
  const lee = k => { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }, guarda = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
  const pide = d => window.AGIL.pide(d);                        // app.js se carga después: AGIL ya existe cuando se llama
  const vuelta = new URLSearchParams(location.search), codigo = vuelta.get('clientTransactionId');

  const sin = t => { const s = $('#sinPedido'); s.hidden = false; if (t) $('p', s).textContent = t; };
  /* Dos formas de llegar: con un diseño terminado (#d1…) o con el link que crea el asesor (#oS…). */
  const muestraPedido = async () => {
    const q = location.hash.slice(1) || lee('agilmente_pago'), orden = /^oS[0-9A-F]{14}$/.test(q) ? q.slice(1) : ''; let c = {}, R, canton, diseno; try { c = JSON.parse(lee('agilmente_cliente') || '{}'); } catch (e) {}
    let sol = null, art = null; if (q === 'articulo') try { art = JSON.parse(lee('agilmente_articulo') || 'null'); } catch (e) {}
    if (q === 'articulo') {
      const falta = !(art && art.area && art.tema && DATOS[art.datos]); if (falta) { sin('Primero cuéntanos de tu artículo. Son cinco datos.'); const a = $('#sinPedido .btn'); a.href = 'articulos.html#solicitud'; a.textContent = 'Llenar mi solicitud'; return; }
      R = cuentaArticulo(); canton = ''; document.querySelectorAll('[data-planos]').forEach(e => { e.hidden = true; }); document.querySelectorAll('[data-articulo]').forEach(e => { e.hidden = false; });
      $('#cuentaPago').innerHTML = `<table class="tabla-precio"><caption>Redacción de tu artículo</caption><tbody><tr><th scope="row">Artículo científico completo</th><td>${usd(R.sub)}</td></tr><tr><th scope="row">IVA ${IVA} %</th><td>${usd(R.iva)}</td></tr><tr class="total"><th scope="row">Total</th><td>${usd(R.total)}</td></tr></tbody></table><div class="ficha-art">${fichaHtml(`Área: ${art.area} | Tema: ${art.tema} | Datos: ${DATOS[art.datos]}`)}<a class="enlace" href="articulos.html#solicitud">Corregir mi solicitud</a></div>`;
      $('#cuandoLuego').textContent = 'Al recibir tu artículo, 50 %'; $('#quienesColaboran').textContent = 'quienes trabajaron en tu artículo';
      $('#txtEntiendo').textContent = 'Entiendo que la publicación depende de la revista y que, si mi tema no se puede desarrollar, lo cambio por otro.'; $('#txtCancela').textContent = 'Acepto las condiciones de cancelación.';
    } else if (q === 'solicitud') {
      try { sol = JSON.parse(lee('agilmente_solicitud') || 'null'); } catch (e) {} const so = sol?.tipo === 'social', x = sol && (so ? calcula(sol.area, TODOS, false) : calcula(sol.area, TODOS));
      if (!x || so && sol.area > VIS.max) { sin('Primero cuéntanos de tu proyecto.'); const a = $('#sinPedido .btn'); a.href = 'asesor.html'; a.textContent = 'Evaluar mi proyecto'; return; }
      canton = sol.canton; diseno = ''; if (so) { const iva = Math.round(VIS.precio * IVA / 100), total = VIS.precio + iva, anticipo = Math.ceil(total / 2); R = { ...x, sub: VIS.precio, iva, total, anticipo, saldo: total - anticipo }; } else R = x;
      const datos = fichaHtml([sol.obra && `Obra: ${sol.obra}`, sol.ambientes && `Pide: ${sol.ambientes}`, sol.detalle && `Notas: ${sol.detalle}`].filter(Boolean).join(' | ')), corrige = `<div class="ficha-art">${datos}<a class="enlace" href="asesor.html${so ? '#social' : ''}">Corregir mis datos</a></div>`;
      $('#cuentaPago').innerHTML = so ? `<table class="tabla-precio"><caption>Vivienda de interés social, hasta ${VIS.max} m²</caption><tbody><tr><th scope="row">Proyecto completo, tarifa preferencial</th><td>${usd(R.sub)}</td></tr><tr><th scope="row">IVA ${IVA} %</th><td>${usd(R.iva)}</td></tr><tr class="total"><th scope="row">Total</th><td>${usd(R.total)}</td></tr></tbody></table>${alcance}${corrige}`
        : `<table class="tabla-precio"><caption>Evaluación de tu proyecto</caption><tbody><tr class="total"><th scope="row">Área ${sol.boceto ? 'estimada' : 'indicada'}</th><td>${m2(R.area)} m²</td></tr><tr><th scope="row">Tarifa de referencia, juego completo</th><td class="oferta">${porM2('flash')}</td></tr></tbody></table>${corrige}`;
      $('#verDiseno').closest('p').hidden = true; $('#cajaMargen').hidden = true; $('#txtCancela').textContent = 'Acepto las condiciones de cancelación.';
      if (!so) { $('.partes').classList.add('sola'); $('.partes>div:last-child').hidden = true; $('.partes .hoy dt').textContent = 'Pagas hoy, IVA incluido'; $('#cajaPrecio').hidden = $('#cajaAcuerdo').hidden = false; $('#txtPrecio').textContent = `El anticipo es el 50 % de la tarifa de referencia por ${m2(R.area)} m², más IVA. Tu asesor revisa la obra y registra en tu proyecto el área y el precio acordados. Ves ese valor y lo aceptas antes de pagar el saldo. Si no llegan a un acuerdo, se aplica la condición de cancelación.`; }
    } else if (orden) {
      const tit = $('#tituloPago'), antes = tit.textContent; tit.textContent = 'Abriendo tu cuenta'; R = await pide({ action: 'verCobro', orden }); tit.textContent = antes;
      if (R.status !== 'ok') return sin(R.codigo === 'pedido' ? 'Este link de pago no es válido. Pídele uno nuevo a tu asesor.' : 'No pudimos abrir tu cuenta. Revisa tu conexión y vuelve a cargar la página.');
      if (R.pagado) return sin('Este anticipo ya está pagado. Tu asesor sigue con tu proyecto.');
      ({ canton, diseno } = R); if (!/^https:\/\/agilmente\.org\/disenar\.html#d1[\w-]+$/.test(diseno)) return sin();
      $('#cuentaPago').innerHTML = `<table class="tabla-precio"><caption>Vivienda de interés social, ${m2(R.area)} m² de construcción</caption><tbody><tr><th scope="row">Proyecto completo, tarifa preferencial</th><td>${usd(R.sub)}</td></tr><tr><th scope="row">IVA ${IVA} %</th><td>${usd(R.iva)}</td></tr><tr class="total"><th scope="row">Total</th><td>${usd(R.total)}</td></tr></tbody></table>${alcance}`;
      $('#cajaDiseno').hidden = false;
    } else {
      const P = typeof Plano === 'undefined' ? null : Plano, h = /^(d1[\w-]+)(?:\.([a-z-]+))?$/.exec(q), S = h && P?.decodifica(h[1].slice(1)); if (!S) return sin();   // después del punto van los planos escogidos; sin punto, el juego completo
      if (P.pendientes(S)) return sin('Tu diseño tiene puntos por revisar. Corrígelos en el diseñador antes de pagar.');
      R = calcula(P.resumen(S).area, h[2] ? h[2].split('-') : TODOS); if (!R) return sin(); diseno = 'https://agilmente.org/disenar.html#' + h[1]; canton = c.canton || ''; $('#cuentaPago').innerHTML = tabla(R);
    }
    guarda('agilmente_pago', q); pago.hidden = false; if (!art && !sol) $('#verDiseno').href = 'disenar.html#' + diseno.split('#')[1];
    $('#hoy').textContent = usd(R.anticipo); $('#luego').textContent = usd(R.saldo); if (!art) $('#suelosPago').innerHTML = suelos(String(canton).split(',')[0], !!orden || R.lista.includes('estr'));
    if (!art && !sol) { const [a, b] = rango(R.area); $('#margenPago').textContent = `Pagas el anticipo por una casa de ${m2(R.area)} m². Después se puede ajustar el diseño, pero el área final debe quedar entre ${m2(a)} y ${m2(b)} m², es decir, hasta un ${MARGEN} % menos o más.`; }
    const fId = $('#facId'), fCo = $('#facCorreo'), fNo = $('#facNombre'), fDi = $('#facDir'), factura = () => ({ id: fId.value.trim(), nombre: fNo.value.trim() || nombre.value.trim(), correo: fCo.value.trim(), direccion: fDi.value.trim() });
    const acuerdo = $('#acuerdo'), ok = $('#entiendo'), cancela = $('#cancela'), nombre = $('#pagoNombre'), tel = $('#pagoTelefono'), b = $('#pagar'), app = $('#pagarApp'), av = $('#avisoPago');
    if (!nombre.value) nombre.value = c.nombre || ''; if (!tel.value) tel.value = c.telefono || '';
    const rotulo = b.textContent = art ? `Pagar ${usd(R.anticipo)} con tarjeta y enviar` : `Pagar ${usd(R.anticipo)} con tarjeta`, avisa = (t, foco) => { av.hidden = false; av.textContent = t; foco?.focus(); };
    const ERRORES = { precio: 'El precio cambió. Vuelve a cargar la página para ver el valor actual.', pagado: 'Este anticipo ya está pagado.', espera: 'Hay muchos pagos en este momento. Intenta de nuevo en unos minutos.', cuenta: 'La transferencia no está disponible en este momento. Paga con tarjeta o con la app Payphone.', contacto: 'Revisa tu nombre y tu teléfono.', pedido: art || sol ? 'Falta un dato de tu solicitud. Revísala e intenta otra vez.' : 'No pudimos comprobar los m² de tu diseño. Vuelve a abrirlo en el diseñador e intenta otra vez.' };
    const completo = () => {                                    // las mismas condiciones para tarjeta, app y transferencia
      if (nombre.value.trim().length < 3) return !!avisa('Escribe tu nombre para continuar.', nombre);
      if (tel.value.replace(/\D/g, '').length < 7) return !!avisa('Escribe tu teléfono para continuar.', tel);
      { const i = fId.value.replace(/[^0-9a-z]/gi, ''), n = /^\d+$/.test(i) ? i.length === 10 || i.length === 13 : i.length >= 5; if (!n) return !!avisa('Revisa la cédula, el RUC o el pasaporte para tu factura.', fId); }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(fCo.value.trim())) return !!avisa('Escribe el correo donde quieres recibir tu factura.', fCo);
      if (orden && !acuerdo.checked) return !!avisa('Marca que estás de acuerdo con el diseño para continuar.', acuerdo);
      if (!$('#cajaAcuerdo').hidden && !$('#acuerda').checked) return !!avisa('Marca la casilla sobre el precio final para continuar.', $('#acuerda'));
      if (!ok.checked) return !!avisa(art ? 'Marca la casilla sobre la publicación y el tema para continuar.' : 'Marca la casilla del estudio de suelos para continuar.', ok);
      if (!cancela.checked) return !!avisa(art || sol ? 'Marca la casilla de cancelación para continuar.' : 'Marca la casilla de cancelación y cambios de área para continuar.', cancela);
      return true;
    };
    const datosPago = () => ({ action: 'crearPago', ...(sol ? { solicitud: sol, ...(sol.tipo === 'social' ? {} : { aceptaPrecio: true }) } : art ? { articulo: art, aceptaTema: true } : orden ? { orden, aceptaDiseno: true } : { diseno, area: R.area, planos: R.lista, canton }), visto: R.anticipo, nombre: nombre.value.trim(), telefono: tel.value.trim(), ...(art ? {} : { aceptaSuelos: true }), ...(art || sol ? {} : { aceptaMargen: true }), aceptaCancelacion: true, factura: factura() });
    const tr = $('#transfiere'), rotT = tr.textContent, todosB = [b, app, tr];
    const paga = async por => {
      if (!completo()) return;
      todosB.forEach(x => { x.disabled = true; }); const cual = por === 'transferencia' ? tr : b; cual.textContent = por === 'transferencia' ? 'Un momento…' : 'Abriendo Payphone…'; av.hidden = true;
      guarda('agilmente_cliente', JSON.stringify({ ...c, nombre: nombre.value.trim(), telefono: tel.value.trim() }));
      const r = await pide({ ...datosPago(), ...(por === 'transferencia' ? { via: por } : {}) }), url = r[por] || r.tarjeta;
      if (por === 'transferencia' && r.status === 'ok' && r.cuenta) { todosB.forEach(x => { x.hidden = true; }); const que = sol ? (sol.tipo === 'social' ? 'Vivienda de interés social' : `Evaluación: ${sol.obra}, ${m2(R.area)} m²`) : art ? 'Redacción de un artículo' : orden ? 'Vivienda de interés social' : `Planos, ${m2(R.area)} m²`; return transferencia($('#cajaTransfer'), r, [`Nombre: ${nombre.value.trim()}`, `Servicio: ${que}`]); }
      if (r.status === 'ok' && /^https:\/\/([a-z0-9-]+\.)*payphonetodoesposible\.com\//i.test(url || '')) { location.href = url; return; }
      todosB.forEach(x => { x.disabled = false; }); b.textContent = rotulo; tr.textContent = rotT;
      avisa(ERRORES[r.codigo] || (por === 'transferencia' ? 'No pudimos abrir la transferencia. Intenta de nuevo.' : 'No pudimos abrir Payphone y no se cobró nada. Intenta de nuevo o paga por transferencia.')); av.scrollIntoView({ block: 'center' });
    };
    tr.addEventListener('click', () => paga('transferencia'));
    b.addEventListener('click', () => paga('tarjeta')); app.addEventListener('click', () => paga('app'));
    [$('#acuerda'), acuerdo, ok, cancela, nombre, tel, fId, fCo].forEach(e => e.addEventListener('input', () => { av.hidden = true; }));
    addEventListener('pageshow', e => { if (e.persisted) { b.disabled = app.disabled = false; b.textContent = rotulo; } });   // volvió con «Atrás»
  };

  const confirma = async () => {
    const caja = $('#resultado'), tit = $('#tituloPago'), dice = (t, html) => { tit.textContent = t; caja.innerHTML = html; }, id = Number(vuelta.get('id')) || 0;
    const wa = (t, rot = 'Escribir por WhatsApp') => `<a class="btn" target="_blank" rel="noopener" href="${window.AGIL.wa(t)}">${rot}</a>`, seguro = codigo.replace(/[^0-9A-Za-z-]/g, '').slice(0, 30);
    caja.hidden = false; dice('Confirmando tu pago', '<p>Espera un momento y no cierres esta página.</p>');
    let r; for (let i = 0; i < 3; i++) { r = await pide({ action: 'confirmarPago', id, codigo }); if (r.status === 'ok' || r.codigo === 'pedido') break; await new Promise(s => setTimeout(s, 2500)); }
    if (r.estado === 'Aprobado') {
      try { sessionStorage.removeItem('agilmente_pago'); sessionStorage.removeItem(r.articulo ? 'agilmente_articulo' : 'agilmente_solicitud'); } catch (e) {}
      const ev = r.solicitud, art = r.articulo || ev;
      const esSaldo = r.concepto === 'Saldo', suyo = /^P[0-9A-F]{20}$/.test(r.proyecto || '') ? `https://agilmente.org/proyecto.html#${r.proyecto}` : '';
      dice(esSaldo ? 'Recibimos tu pago' : 'Recibimos tu anticipo', (esSaldo ? `<p>Pagaste ${usd(r.anticipo)}. ${r.articulo ? 'Tu artículo definitivo ya está' : 'Tus planos definitivos ya están'} en tu proyecto.</p><p>Con tu pago final confirmado, emitimos tu factura electrónica por el valor total. Te llega al correo que nos diste.</p>` : `<p>Pagaste ${usd(r.anticipo)}. ${art ? 'Tu solicitud quedó registrada. Envíasela a tu asesor con el botón de abajo.' : 'Un asesor te escribirá para ajustar tu casa contigo.'} El plazo de tu proyecto empieza a contar hoy.</p><p>Tu factura se emite después de confirmar tu pago final.</p>`) +
        (suyo ? `<div class="condicion"><h2>Este es el enlace de tu proyecto</h2><p>${esSaldo ? `Ahí descargas ${r.articulo ? 'tu artículo' : 'tus planos'} y queda el registro de los cambios.` : ev ? 'Guárdalo. Ahí ves el área y el precio que acuerdes con tu asesor, y los aceptas.' : art ? 'Guárdalo. Ahí ves la muestra, los cambios de tema y cuánto falta por pagar.' : 'Guárdalo. Ahí ves los cambios que te propone tu asesor, los apruebas y sabes cuánto falta por pagar.'}</p><a class="btn" style="margin-top:12px" href="proyecto.html#${r.proyecto}">Abrir mi proyecto</a></div>` : `<p>El saldo es de ${usd(r.saldo)}.</p>`) +
        `<p>Código de tu pago: <b>${seguro}</b></p>${wa(art && !esSaldo ? `Hola ÁGILMENTE, ya pagué el anticipo de ${ev ? 'mi proyecto' : 'mi artículo'}.\n\n${art.split(' | ').join('\n')}\n\nPagado: ${usd(r.anticipo)}${ev ? '' : `\nPor pagar: ${usd(r.saldo)}`}\nCódigo: ${seguro}${suyo ? `\n\nMi proyecto: ${suyo}` : ''}` : `Hola ÁGILMENTE, ya hice un pago. Código: ${seguro}${suyo ? `\nMi proyecto: ${suyo}` : ''}`, art && !esSaldo ? 'Enviar mi solicitud por WhatsApp' : undefined)}`);
    } else if (['Esperando comprobante', 'Por validar', 'Comprobante no válido'].includes(r.estado)) {
      if (r.estado === 'Por validar') dice('Estamos validando tu transferencia', `<p>Recibimos tu comprobante por ${usd(r.anticipo)}. Tu asesor confirma que el dinero llegó a la cuenta y ahí empieza tu proyecto. </p>${/^P[0-9A-F]{20}$/.test(r.proyecto || '') ? `<a class="btn-app py-link" href="proyecto.html#${r.proyecto}">Ver mi proyecto</a>` : ''}<p>Código de tu pago: <b>${seguro}</b></p>${wa(`Hola ÁGILMENTE, hice una transferencia y ya subí el comprobante.\n\nValor: ${usd(r.anticipo)}\nCódigo: ${seguro}`, 'Avisar por WhatsApp')}`);
      else { dice(r.estado === 'Esperando comprobante' ? 'Falta tu comprobante' : 'No pudimos validar tu transferencia', `<p>${r.estado === 'Esperando comprobante' ? 'Si ya hiciste la transferencia, sube la imagen del comprobante.' : 'El dinero no aparece en la cuenta o la imagen no corresponde. Sube el comprobante correcto.'}</p><div id="otroComp"></div>`); transferencia($('#otroComp'), { codigo: seguro, valor: r.anticipo }); }
    } else if (r.estado === 'Cancelado' && r.proyecto) {
      dice('El pago no se completó', `<p>No se cobró nada. Puedes intentarlo otra vez desde tu proyecto.</p><a class="btn" href="proyecto.html#${String(r.proyecto).replace(/\W/g, '')}">Volver a mi proyecto</a>`);
    } else if (r.estado === 'Cancelado') {
      history.replaceState(null, '', 'pago.html'); dice('Paga tu anticipo', '<p class="aviso-pago">El pago no se completó y no se cobró nada. Puedes intentarlo otra vez.</p>'); muestraPedido();
    } else dice('No pudimos confirmar tu pago', `<p>No vuelvas a pagar todavía. Escríbenos con este código y lo revisamos: <b>${seguro}</b></p>${wa(`Hola ÁGILMENTE, no se confirmó mi pago. Código: ${seguro}`)}`);
  };
  addEventListener('DOMContentLoaded', async () => { if (codigo) return confirma(); const tit = $('#tituloPago'), antes = tit.textContent; tit.textContent = 'Calculando tu valor'; await PRECIOS.listo; tit.textContent = antes; muestraPedido(); });
}
}
