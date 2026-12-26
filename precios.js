/* Precio de los planos por m² de construcción. Una sola tabla para el diseñador, la portada y la página de pago.
   Todo en centavos, para que lo que se muestra y lo que se cobra sean el mismo número. */
{
const PLANOS = { arq: ['Planos arquitectónicos', 500], estr: ['Planos estructurales y memoria de cálculo', 300], elec: ['Planos eléctricos', 200], hidro: ['Planos hidrosanitarios', 200] };
const MARGEN = 20;   // cuánto puede variar el área después del anticipo, en %. La misma cifra está en Pagos.gs
const rango = a => [Math.ceil(a * (100 - MARGEN)) / 100, Math.floor(a * (100 + MARGEN)) / 100];
const DESC_WEB = 25, DESC_TODO = 35, IVA = 15, EXIGEN_SUELOS = ['Portoviejo', 'Manta'];
const VIS = { max: 60, precio: 30000 };   // vivienda de interés social sin losas: proyecto completo, sin IVA. La misma tabla está en Pagos.gs, que es la que cobra
const ARTICULO = 40000;   // redacción de un artículo, sin IVA. La misma cifra está en Pagos.gs, que es la que cobra
const DATOS = { si: 'Sí, tiene datos', parte: 'Tiene una parte', no: 'Empieza de cero' };
const TODOS = Object.keys(PLANOS);

function calcula(area, ids, vis) {
  area = Math.round(area * 100) / 100;
  const lista = TODOS.filter(i => ids.includes(i)); if (!(area >= 1 && area <= 5000) || !lista.length) return null;
  const todo = lista.length === TODOS.length, desc = todo ? DESC_TODO : DESC_WEB;
  const filas = lista.map(i => { const normal = Math.round(area * PLANOS[i][1]); return { id: i, nombre: PLANOS[i][0], normal, valor: Math.round(normal * (100 - desc) / 100) }; });
  const suma = k => filas.reduce((s, f) => s + f[k], 0), normal = suma('normal'), tablaSub = suma('valor'), social = !!vis && todo && area <= VIS.max && VIS.precio < tablaSub, sub = social ? VIS.precio : tablaSub, iva = Math.round(sub * IVA / 100), total = sub + iva, anticipo = Math.ceil(total / 2);
  return { area, lista, todo, vis: social, desc, filas, normal, sub, iva, total, anticipo, saldo: total - anticipo };
}
const usd = c => '$' + (c / 100).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true }).replace(/\s/g, '.');
const m2 = a => a.toLocaleString('es-EC', { maximumFractionDigits: 2 });
const suelos = (canton, estr) => {
  const si = EXIGEN_SUELOS.includes(canton), donde = si ? `En ${canton} es necesario` : 'En los cantones que lo exigen, como Portoviejo y Manta, es necesario';
  return `<h3>El estudio de suelos no está incluido</h3><p>${donde} para elaborar los planos estructurales. Se contrata aparte.${estr && si ? ' Tenlo listo o pregúntanos antes de pagar.' : ''}</p>`;
};
const tabla = R => `<table class="tabla-precio"><caption>${R.todo ? 'Juego completo de planos' : 'Tus planos'}, ${m2(R.area)} m² de construcción</caption><tbody>${R.filas.map(f => `<tr><th scope="row">${f.nombre}</th><td class="oferta">${R.vis ? usd(f.normal) : oferta(usd(f.normal), R.desc, usd(f.valor))}</td></tr>`).join('')}
  <tr class="menos"><th scope="row">${R.vis ? 'Precio preferencial, vivienda de interés social' : `Ahorras ${R.desc} % ${R.todo ? 'por el juego completo' : 'por contratar en la web'}`}</th><td>${R.vis ? '−' : ''}${usd(R.normal - R.sub)}</td></tr>${R.todo && !R.vis ? '<tr class="menos"><th scope="row">Presupuesto de construcción y cronograma valorado</th><td>Incluidos</td></tr>' : ''}
  <tr><th scope="row">Subtotal</th><td>${usd(R.sub)}</td></tr><tr><th scope="row">IVA ${IVA} %</th><td>${usd(R.iva)}</td></tr><tr class="total"><th scope="row">Total</th><td>${usd(R.total)}</td></tr></tbody></table>`;
const texto = R => `${R.vis ? 'Vivienda de interés social sin losas, proyecto completo' : R.todo ? 'Juego completo' : R.filas.map(f => f.nombre).join(', ')}; ${m2(R.area)} m²; ${usd(R.sub)} + IVA = ${usd(R.total)} (anticipo ${usd(R.anticipo)}).`;
const alcance = '<p>Recibes la documentación necesaria para cargar el proyecto en el municipio. No incluye el estudio de suelos ni el trámite municipal. Los planos y las actas de responsabilidad van firmados por el técnico asistente responsable.</p>';
/* Tarifa normal tachada, descuento y precio de ahora. */
const oferta = (antes, desc, ahora) => `<s><i class="solo-voz">Antes </i>${antes}</s> <em>−${desc} %</em> <b>${ahora}</b>`;
const porM2 = id => { const todo = id === 'flash', c = todo ? TODOS.reduce((s, i) => s + PLANOS[i][1], 0) : PLANOS[id]?.[1], d = todo ? DESC_TODO : DESC_WEB; return c ? oferta(usd(c), d, `Ahora ${usd(c * (100 - d) / 100)} por m²`) : ''; };   // para la portada
/* Lo mismo que cuentaProyecto en Proyectos.gs: la tarifa de interés social vale hasta 60 m². tarifa en centavos. */
const deProyecto = (area, planos, tarifa) => { const R = calcula(area, planos ? planos.split(/[\s,]+/) : TODOS); if (!R || !(tarifa > 0 && R.area <= VIS.max)) return R; const iva = Math.round(tarifa * IVA / 100); return { ...R, sub: tarifa, iva, total: tarifa + iva }; };
const cuentaArticulo = () => { const iva = Math.round(ARTICULO * IVA / 100), total = ARTICULO + iva, anticipo = Math.ceil(total / 2); return { articulo: true, sub: ARTICULO, iva, total, anticipo, saldo: total - anticipo }; };
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fichaHtml = t => String(t).split(' | ').map(l => { const i = l.indexOf(': '); return i > 0 && i < 9 ? `<p><b>${esc(l.slice(0, i))}:</b> ${esc(l.slice(i + 2))}</p>` : `<p>${esc(l)}</p>`; }).join('');   // «Área: … | Tema: … | Datos: …»
window.PRECIOS = { fichaHtml, MARGEN, rango, deProyecto, calcula, texto, usd, suelos, porM2, oferta, DESC_WEB, DESC_TODO, TODOS, PLANOS, VIS, IVA };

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
    let art = null; if (q === 'articulo') try { art = JSON.parse(lee('agilmente_articulo') || 'null'); } catch (e) {}
    if (q === 'articulo') {
      const falta = !(art && art.area && art.tema && DATOS[art.datos]); if (falta) { sin('Primero cuéntanos de tu artículo. Son cinco datos.'); const a = $('#sinPedido .btn'); a.href = 'articulos.html#solicitud'; a.textContent = 'Llenar mi solicitud'; return; }
      R = cuentaArticulo(); canton = ''; document.querySelectorAll('[data-planos]').forEach(e => { e.hidden = true; }); document.querySelectorAll('[data-articulo]').forEach(e => { e.hidden = false; });
      $('#cuentaPago').innerHTML = `<table class="tabla-precio"><caption>Redacción de tu artículo</caption><tbody><tr><th scope="row">Artículo científico completo</th><td>${usd(R.sub)}</td></tr><tr><th scope="row">IVA ${IVA} %</th><td>${usd(R.iva)}</td></tr><tr class="total"><th scope="row">Total</th><td>${usd(R.total)}</td></tr></tbody></table><div class="ficha-art">${fichaHtml(`Área: ${art.area} | Tema: ${art.tema} | Datos: ${DATOS[art.datos]}`)}<a class="enlace" href="articulos.html#solicitud">Corregir mi solicitud</a></div>`;
      $('#cuandoLuego').textContent = 'Al recibir tu artículo, 50 %'; $('#quienesColaboran').textContent = 'quienes trabajaron en tu artículo';
      $('#txtEntiendo').textContent = 'Entiendo que la publicación depende de la revista y que, si mi tema no se puede desarrollar, lo cambio por otro.'; $('#txtCancela').textContent = 'Acepto las condiciones de cancelación.';
    } else if (orden) {
      const tit = $('#tituloPago'), antes = tit.textContent; tit.textContent = 'Abriendo tu cuenta'; R = await pide({ action: 'verCobro', orden }); tit.textContent = antes;
      if (R.status !== 'ok') return sin(R.codigo === 'pedido' ? 'Este link de pago no es válido. Pídele uno nuevo a tu asesor.' : 'No pudimos abrir tu cuenta. Revisa tu conexión y vuelve a cargar la página.');
      if (R.pagado) return sin('Este anticipo ya está pagado. Tu asesor sigue con tu proyecto.');
      ({ canton, diseno } = R); if (!/^https:\/\/agilmente\.org\/disenar\.html#d1[\w-]+$/.test(diseno)) return sin();
      $('#cuentaPago').innerHTML = `<table class="tabla-precio"><caption>Vivienda de interés social, ${m2(R.area)} m² de construcción</caption><tbody><tr><th scope="row">Proyecto completo, tarifa preferencial</th><td>${usd(R.sub)}</td></tr><tr><th scope="row">IVA ${IVA} %</th><td>${usd(R.iva)}</td></tr><tr class="total"><th scope="row">Total</th><td>${usd(R.total)}</td></tr></tbody></table>${alcance}`;
      $('#cajaDiseno').hidden = false;
    } else {
      const P = typeof Plano === 'undefined' ? null : Plano, h = /^(d1[\w-]+)(?:\.([a-z-]+))?$/.exec(q), S = h && P?.decodifica(h[1].slice(1)); if (!S) return sin();   // después del punto van los planos escogidos; sin punto, el juego completo
      if (P.pendientes(S)) return sin('Tu diseño tiene puntos por revisar. Corrígelos en el diseñador o pide ayuda a un asesor antes de pagar.');
      R = calcula(P.resumen(S).area, h[2] ? h[2].split('-') : TODOS); if (!R) return sin(); diseno = 'https://agilmente.org/disenar.html#' + h[1]; canton = c.canton || ''; $('#cuentaPago').innerHTML = tabla(R);
    }
    guarda('agilmente_pago', q); pago.hidden = false; if (!art) $('#verDiseno').href = 'disenar.html#' + diseno.split('#')[1];
    $('#hoy').textContent = usd(R.anticipo); $('#luego').textContent = usd(R.saldo); if (!art) $('#suelosPago').innerHTML = suelos(canton, !!orden || R.lista.includes('estr'));
    if (!art) { const [a, b] = rango(R.area); $('#margenPago').textContent = `Pagas el anticipo por una casa de ${m2(R.area)} m². Después se puede ajustar el diseño, pero el área final debe quedar entre ${m2(a)} y ${m2(b)} m², es decir, hasta un ${MARGEN} % menos o más.`; }
    const fId = $('#facId'), fCo = $('#facCorreo'), fNo = $('#facNombre'), fDi = $('#facDir'), factura = () => ({ id: fId.value.trim(), nombre: fNo.value.trim() || nombre.value.trim(), correo: fCo.value.trim(), direccion: fDi.value.trim() });
    const acuerdo = $('#acuerdo'), ok = $('#entiendo'), cancela = $('#cancela'), nombre = $('#pagoNombre'), tel = $('#pagoTelefono'), b = $('#pagar'), app = $('#pagarApp'), av = $('#avisoPago');
    if (!nombre.value) nombre.value = c.nombre || ''; if (!tel.value) tel.value = c.telefono || '';
    const rotulo = b.textContent = art ? `Pagar ${usd(R.anticipo)} con tarjeta y enviar` : `Pagar ${usd(R.anticipo)} con tarjeta`, avisa = (t, foco) => { av.hidden = false; av.textContent = t; foco?.focus(); };
    const ERRORES = { precio: 'El precio cambió. Vuelve a cargar la página para ver el valor actual.', pagado: 'Este anticipo ya está pagado.', espera: 'Hay muchos pagos en este momento. Intenta de nuevo en unos minutos.', contacto: 'Revisa tu nombre y tu teléfono.', pedido: art ? 'Falta un dato de tu solicitud. Revísala e intenta otra vez.' : 'No pudimos comprobar los m² de tu diseño. Vuelve a abrirlo en el diseñador e intenta otra vez.' };
    const completo = () => {                                    // las mismas condiciones para tarjeta, app y transferencia
      if (nombre.value.trim().length < 3) return !!avisa('Escribe tu nombre para continuar.', nombre);
      if (tel.value.replace(/\D/g, '').length < 7) return !!avisa('Escribe tu teléfono para continuar.', tel);
      { const i = fId.value.replace(/[^0-9a-z]/gi, ''), n = /^\d+$/.test(i) ? i.length === 10 || i.length === 13 : i.length >= 5; if (!n) return !!avisa('Revisa la cédula, el RUC o el pasaporte para tu factura.', fId); }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(fCo.value.trim())) return !!avisa('Escribe el correo donde quieres recibir tu factura.', fCo);
      if (orden && !acuerdo.checked) return !!avisa('Marca que estás de acuerdo con el diseño para continuar.', acuerdo);
      if (!ok.checked) return !!avisa(art ? 'Marca la casilla sobre la publicación y el tema para continuar.' : 'Marca la casilla del estudio de suelos para continuar.', ok);
      if (!cancela.checked) return !!avisa(art ? 'Marca la casilla de cancelación para continuar.' : 'Marca la casilla de cancelación y cambios de área para continuar.', cancela);
      return true;
    };
    const paga = async por => {
      if (!completo()) return;
      b.disabled = app.disabled = true; b.textContent = 'Abriendo Payphone…'; av.hidden = true;
      guarda('agilmente_cliente', JSON.stringify({ ...c, nombre: nombre.value.trim(), telefono: tel.value.trim() }));
      const r = await pide({ action: 'crearPago', ...(art ? { articulo: art, aceptaTema: true } : orden ? { orden, aceptaDiseno: true } : { diseno, area: R.area, planos: R.lista, canton }), visto: R.anticipo, nombre: nombre.value.trim(), telefono: tel.value.trim(), ...(art ? {} : { aceptaSuelos: true, aceptaMargen: true }), aceptaCancelacion: true, factura: factura() }), url = r[por] || r.tarjeta;
      if (r.status === 'ok' && /^https:\/\/([a-z0-9-]+\.)*payphonetodoesposible\.com\//i.test(url || '')) { location.href = url; return; }
      b.disabled = app.disabled = false; b.textContent = rotulo;
      avisa(ERRORES[r.codigo] || 'No pudimos abrir Payphone y no se cobró nada. Intenta de nuevo o paga por transferencia, aquí abajo.');
    };
    $('#transfiere').addEventListener('click', e => {
      if (!completo()) { e.preventDefault(); av.scrollIntoView({ block: 'center' }); return; }
      const tipo = art ? '' : orden ? `Vivienda de interés social, código ${orden}` : R.todo ? 'Juego completo de planos' : R.filas.map(f => f.nombre).join(', ');
      e.currentTarget.href = window.AGIL.wa(['Hola ÁGILMENTE, quiero pagar mi anticipo por transferencia.', '', `Nombre: ${nombre.value.trim()}`, `Teléfono: ${tel.value.trim()}`, ...(canton ? [`Cantón: ${canton}`] : []), ...(art ? ['Servicio: redacción de un artículo', `Área: ${art.area}`, `Tema: ${art.tema}`, `Datos: ${DATOS[art.datos]}`] : [`Proyecto: ${tipo}, ${m2(R.area)} m²`]), `Total con IVA: ${usd(R.total)}`, `Anticipo: ${usd(R.anticipo)}`, '', ...(f => ['Datos para mi factura:', `${f.id}, ${f.nombre}, ${f.correo}${f.direccion ? ', ' + f.direccion : ''}`])(factura()), '', ...(art ? ['Entiendo que la publicación depende de la revista y acepto las condiciones de cambio de tema y de cancelación.'] : ['Entiendo que no incluye estudio de suelos y acepto las condiciones de cancelación y de cambios de área.', '', `Mi diseño: ${diseno}`])].join('\n'));
    });
    b.addEventListener('click', () => paga('tarjeta')); app.addEventListener('click', () => paga('app'));
    [acuerdo, ok, cancela, nombre, tel, fId, fCo].forEach(e => e.addEventListener('input', () => { av.hidden = true; }));
    addEventListener('pageshow', e => { if (e.persisted) { b.disabled = app.disabled = false; b.textContent = rotulo; } });   // volvió con «Atrás»
  };

  const confirma = async () => {
    const caja = $('#resultado'), tit = $('#tituloPago'), dice = (t, html) => { tit.textContent = t; caja.innerHTML = html; }, id = Number(vuelta.get('id')) || 0;
    const wa = (t, rot = 'Escribir por WhatsApp') => `<a class="btn" target="_blank" rel="noopener" href="${window.AGIL.wa(t)}">${rot}</a>`, seguro = codigo.replace(/[^0-9A-Za-z-]/g, '').slice(0, 30);
    caja.hidden = false; dice('Confirmando tu pago', '<p>Espera un momento y no cierres esta página.</p>');
    let r; for (let i = 0; i < 3; i++) { r = await pide({ action: 'confirmarPago', id, codigo }); if (r.status === 'ok' || r.codigo === 'pedido') break; await new Promise(s => setTimeout(s, 2500)); }
    if (r.estado === 'Aprobado') {
      try { sessionStorage.removeItem('agilmente_pago'); if (r.articulo) sessionStorage.removeItem('agilmente_articulo'); } catch (e) {}
      const art = r.articulo;
      const esSaldo = r.concepto === 'Saldo', suyo = /^P[0-9A-F]{20}$/.test(r.proyecto || '') ? `https://agilmente.org/proyecto.html#${r.proyecto}` : '';
      dice(esSaldo ? 'Recibimos tu pago' : 'Recibimos tu anticipo', (esSaldo ? `<p>Pagaste ${usd(r.anticipo)}. ${art ? 'Tu artículo definitivo ya está' : 'Tus planos definitivos ya están'} en tu proyecto.</p><p>Con tu pago final confirmado, emitimos tu factura electrónica por el valor total. Te llega al correo que nos diste.</p>` : `<p>Pagaste ${usd(r.anticipo)}. ${art ? 'Tu solicitud quedó registrada. Envíasela a tu asesor con el botón de abajo.' : 'Un asesor te escribirá para ajustar tu casa contigo.'} El plazo de tu proyecto empieza a contar hoy.</p><p>Tu factura se emite después de confirmar tu pago final.</p>`) +
        (suyo ? `<div class="condicion"><h2>Este es el enlace de tu proyecto</h2><p>${esSaldo ? `Ahí descargas ${art ? 'tu artículo' : 'tus planos'} y queda el registro de los cambios.` : art ? 'Guárdalo. Ahí ves la muestra, los cambios de tema y cuánto falta por pagar.' : 'Guárdalo. Ahí ves los cambios que te propone tu asesor, los apruebas y sabes cuánto falta por pagar.'}</p><a class="btn" style="margin-top:12px" href="proyecto.html#${r.proyecto}">Abrir mi proyecto</a></div>` : `<p>El saldo es de ${usd(r.saldo)}.</p>`) +
        `<p>Código de tu pago: <b>${seguro}</b></p>${wa(art && !esSaldo ? `Hola ÁGILMENTE, ya pagué el anticipo de mi artículo.\n\n${art.split(' | ').join('\n')}\n\nPagado: ${usd(r.anticipo)}\nPor pagar: ${usd(r.saldo)}\nCódigo: ${seguro}${suyo ? `\n\nMi proyecto: ${suyo}` : ''}` : `Hola ÁGILMENTE, ya hice un pago. Código: ${seguro}${suyo ? `\nMi proyecto: ${suyo}` : ''}`, art && !esSaldo ? 'Enviar mi solicitud por WhatsApp' : undefined)}`);
    } else if (r.estado === 'Cancelado' && r.proyecto) {
      dice('El pago no se completó', `<p>No se cobró nada. Puedes intentarlo otra vez desde tu proyecto.</p><a class="btn" href="proyecto.html#${String(r.proyecto).replace(/\W/g, '')}">Volver a mi proyecto</a>`);
    } else if (r.estado === 'Cancelado') {
      history.replaceState(null, '', 'pago.html'); dice('Paga tu anticipo', '<p class="aviso-pago">El pago no se completó y no se cobró nada. Puedes intentarlo otra vez.</p>'); muestraPedido();
    } else dice('No pudimos confirmar tu pago', `<p>No vuelvas a pagar todavía. Escríbenos con este código y lo revisamos: <b>${seguro}</b></p>${wa(`Hola ÁGILMENTE, no se confirmó mi pago. Código: ${seguro}`)}`);
  };
  addEventListener('DOMContentLoaded', () => { codigo ? confirma() : muestraPedido(); });
}
}
