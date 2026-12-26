/* Precio de los planos por m² de construcción. Una sola tabla para Cotizar y para la página de pago.
   Todo en centavos, para que lo que se muestra y lo que se cobra sean el mismo número. */
{
const PLANOS = { arq: ['Planos arquitectónicos', 500], estr: ['Planos estructurales y memoria de cálculo', 300], elec: ['Planos eléctricos', 200], hidro: ['Planos hidrosanitarios', 200] };
const DESC_WEB = 25, DESC_TODO = 35, IVA = 15, EXIGEN_SUELOS = ['Portoviejo', 'Manta'];
const VIS = { max: 60, precio: 30000 };   // vivienda de interés social sin losas: proyecto completo, sin IVA. La misma tabla está en Pagos.gs, que es la que cobra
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
const tabla = R => `<table class="tabla-precio"><caption>${R.todo ? 'Juego completo de planos' : 'Tus planos'}, ${m2(R.area)} m² de construcción</caption><tbody>${R.filas.map(f => `<tr><th scope="row">${f.nombre}</th><td>${usd(f.normal)}</td></tr>`).join('')}
  <tr class="menos"><th scope="row">${R.vis ? 'Precio preferencial, vivienda de interés social' : `Descuento del ${R.desc} % ${R.todo ? 'por el juego completo' : 'por contratar en la web'}`}</th><td>−${usd(R.normal - R.sub)}</td></tr>${R.todo && !R.vis ? '<tr class="menos"><th scope="row">Presupuesto de construcción y cronograma valorado</th><td>Incluidos</td></tr>' : ''}
  <tr><th scope="row">Subtotal</th><td>${usd(R.sub)}</td></tr><tr><th scope="row">IVA ${IVA} %</th><td>${usd(R.iva)}</td></tr><tr class="total"><th scope="row">Total</th><td>${usd(R.total)}</td></tr></tbody></table>`;
const texto = R => `${R.vis ? 'Vivienda de interés social sin losas, proyecto completo' : R.todo ? 'Juego completo' : R.filas.map(f => f.nombre).join(', ')}; ${m2(R.area)} m²; ${usd(R.sub)} + IVA = ${usd(R.total)} (anticipo ${usd(R.anticipo)}).`;
const alcance = '<p>Recibes la documentación necesaria para cargar el proyecto en el municipio. No incluye el estudio de suelos ni el trámite municipal.</p>';
window.PRECIOS = { calcula, texto, usd, TODOS };

/* ---------- Cotizar ---------- */
const $ = s => document.querySelector(s), caja = $('#cuentaPlanos'), campo = $('#area_const');
const numero = t => { t = String(t).trim(); return parseFloat(/,\d{1,2}$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(',', '.')); };
if (caja) {
  const marcas = [...document.querySelectorAll('[data-plano]')], todas = $('#todosPlanos'), canton = $('#canton'), social = $('#interesSocial'), pisos = $('#pisos');
  const pinta = () => {
    const ids = marcas.filter(e => e.checked).map(e => e.dataset.plano), area = numero(campo.value), R = calcula(area, ids, social.checked); todas.checked = ids.length === TODOS.length;
    window.PRECIOS.actual = R;
    if (!R) { caja.innerHTML = `<p>${ids.length ? 'Escribe los m² de construcción para ver tu precio.' : 'Escoge al menos un plano para ver tu precio.'}</p>`; return; }
    const falta = R.todo ? null : calcula(R.area, TODOS);
    const nota = !social.checked || R.vis ? '' : R.area > VIS.max ? `El precio preferencial es para viviendas de hasta ${VIS.max} m². Aquí se aplica la tabla normal.` : 'Para esta área, el juego completo ya cuesta menos que el precio preferencial. Se aplica el más bajo.';
    caja.innerHTML = tabla(R) + (R.vis ? alcance : '') + (nota ? `<p>${nota}</p>` : '') + (falta ? `<p class="sube">El juego completo te sale en ${usd(falta.total)} con IVA, con presupuesto de construcción y cronograma valorado.</p>` : '') +
      `<p>${social.checked && R.area <= VIS.max ? 'Envía tu solicitud: un asesor define contigo la vivienda en el diseñador. Cuando estés de acuerdo, te pasa el link para pagar.' : 'Para pagar el anticipo del 50 %, primero <a href="disenar.html">termina tu casa en el diseñador</a>: el valor final sale de sus m².'}</p><div class="suelos">${suelos(canton.value, ids.includes('estr'))}</div>`;
  };
  marcas.forEach(e => e.addEventListener('change', () => { if (!e.checked) social.checked = false; pinta(); })); campo.addEventListener('input', pinta); canton.addEventListener('change', pinta);
  todas.addEventListener('change', () => { marcas.forEach(e => { e.checked = todas.checked; }); if (!todas.checked) social.checked = false; pinta(); });
  social.addEventListener('change', () => { if (social.checked) { marcas.forEach(e => { e.checked = true; }); if (+pisos.value !== 1) pisos.value = '1'; } pinta(); });   // sin losas: una sola planta
  pisos.addEventListener('change', () => { if (social.checked && pisos.value && pisos.value !== '1') { social.checked = false; pinta(); } });
  const h = /^#m(\d+(?:\.\d+)?)$/.exec(location.hash); if (h) campo.value = h[1].replace('.', ',');
  pinta(); addEventListener('pageshow', pinta);
}

/* ---------- Pago ---------- */
const pago = $('#cobro');
if (pago) {
  const lee = k => { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }, guarda = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };
  const pide = async d => {                                     // app.js se carga después: AGIL ya existe cuando se llama
    const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 45000);
    try { const r = await fetch(window.AGIL.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d), signal: corte.signal }); return await r.json(); }
    catch (e) { return { status: 'error', codigo: 'red' }; } finally { clearTimeout(reloj); }
  };
  const vuelta = new URLSearchParams(location.search), codigo = vuelta.get('clientTransactionId');

  const sin = t => { const s = $('#sinPedido'); s.hidden = false; if (t) $('p', s).textContent = t; };
  /* Dos formas de llegar: con un diseño terminado (#d1…) o con el link que crea el asesor (#oS…). */
  const muestraPedido = async () => {
    const q = location.hash.slice(1) || lee('agilmente_pago'), orden = /^oS[0-9A-F]{14}$/.test(q) ? q.slice(1) : ''; let c = {}, R, canton, diseno; try { c = JSON.parse(lee('agilmente_cliente') || '{}'); } catch (e) {}
    if (orden) {
      const tit = $('#tituloPago'), antes = tit.textContent; tit.textContent = 'Abriendo tu cuenta'; R = await pide({ action: 'verCobro', orden }); tit.textContent = antes;
      if (R.status !== 'ok') return sin(R.codigo === 'pedido' ? 'Este link de pago no es válido. Pídele uno nuevo a tu asesor.' : 'No pudimos abrir tu cuenta. Revisa tu conexión y vuelve a cargar la página.');
      if (R.pagado) return sin('Este anticipo ya está pagado. Tu asesor sigue con tu proyecto.');
      ({ canton, diseno } = R); if (!/^https:\/\/agilmente\.org\/disenar\.html#d1[\w-]+$/.test(diseno)) return sin();
      $('#cuentaPago').innerHTML = `<table class="tabla-precio"><caption>Vivienda de interés social, ${m2(R.area)} m² de construcción</caption><tbody><tr><th scope="row">Proyecto completo, tarifa preferencial</th><td>${usd(R.sub)}</td></tr><tr><th scope="row">IVA ${IVA} %</th><td>${usd(R.iva)}</td></tr><tr class="total"><th scope="row">Total</th><td>${usd(R.total)}</td></tr></tbody></table>${alcance}`;
      $('#cajaDiseno').hidden = false;
    } else {
      const P = typeof Plano === 'undefined' ? null : Plano, S = /^d1/.test(q) && P?.decodifica(q.slice(1)); if (!S) return sin();
      if (P.pendientes(S)) return sin('Tu diseño tiene puntos por revisar. Corrígelos en el diseñador o pide ayuda a un asesor antes de pagar.');
      R = calcula(P.resumen(S).area, TODOS); if (!R) return sin(); diseno = 'https://agilmente.org/disenar.html#' + q; canton = c.canton || ''; $('#cuentaPago').innerHTML = tabla(R);
    }
    guarda('agilmente_pago', q); pago.hidden = false; $('#verDiseno').href = 'disenar.html#' + diseno.split('#')[1];
    $('#hoy').textContent = usd(R.anticipo); $('#luego').textContent = usd(R.saldo); $('#suelosPago').innerHTML = suelos(canton, true);
    const acuerdo = $('#acuerdo'), ok = $('#entiendo'), cancela = $('#cancela'), nombre = $('#pagoNombre'), tel = $('#pagoTelefono'), b = $('#pagar'), app = $('#pagarApp'), av = $('#avisoPago');
    if (!nombre.value) nombre.value = c.nombre || ''; if (!tel.value) tel.value = c.telefono || '';
    const rotulo = b.textContent = `Pagar ${usd(R.anticipo)} con tarjeta`, avisa = (t, foco) => { av.hidden = false; av.textContent = t; foco?.focus(); };
    const ERRORES = { precio: 'El precio cambió. Vuelve a cargar la página para ver el valor actual.', pagado: 'Este anticipo ya está pagado.', espera: 'Hay muchos pagos en este momento. Intenta de nuevo en unos minutos.', contacto: 'Revisa tu nombre y tu teléfono.' };
    const completo = () => {                                    // las mismas condiciones para tarjeta, app y transferencia
      if (nombre.value.trim().length < 3) return !!avisa('Escribe tu nombre para continuar.', nombre);
      if (tel.value.replace(/\D/g, '').length < 7) return !!avisa('Escribe tu teléfono para continuar.', tel);
      if (orden && !acuerdo.checked) return !!avisa('Marca que estás de acuerdo con el diseño para continuar.', acuerdo);
      if (!ok.checked) return !!avisa('Marca la casilla del estudio de suelos para continuar.', ok);
      if (!cancela.checked) return !!avisa('Marca la casilla sobre la cancelación para continuar.', cancela);
      return true;
    };
    const paga = async por => {
      if (!completo()) return;
      b.disabled = app.disabled = true; b.textContent = 'Abriendo Payphone…'; av.hidden = true;
      guarda('agilmente_cliente', JSON.stringify({ ...c, nombre: nombre.value.trim(), telefono: tel.value.trim() }));
      const r = await pide({ action: 'crearPago', ...(orden ? { orden, aceptaDiseno: true } : { diseno, area: R.area, canton }), visto: R.anticipo, nombre: nombre.value.trim(), telefono: tel.value.trim(), aceptaSuelos: true, aceptaCancelacion: true }), url = r[por] || r.tarjeta;
      if (r.status === 'ok' && /^https:\/\/([a-z0-9-]+\.)*payphonetodoesposible\.com\//i.test(url || '')) { location.href = url; return; }
      b.disabled = app.disabled = false; b.textContent = rotulo;
      avisa(ERRORES[r.codigo] || 'No pudimos abrir Payphone y no se cobró nada. Intenta de nuevo o paga por transferencia, aquí abajo.');
    };
    $('#transfiere').addEventListener('click', e => {
      if (!completo()) { e.preventDefault(); av.scrollIntoView({ block: 'center' }); return; }
      const tipo = orden ? `Vivienda de interés social, código ${orden}` : 'Juego completo de planos';
      e.currentTarget.href = window.AGIL.wa(['Hola ÁGILMENTE, quiero pagar mi anticipo por transferencia.', '', `Nombre: ${nombre.value.trim()}`, `Teléfono: ${tel.value.trim()}`, ...(canton ? [`Cantón: ${canton}`] : []), `Proyecto: ${tipo}, ${m2(R.area)} m²`, `Total con IVA: ${usd(R.total)}`, `Anticipo: ${usd(R.anticipo)}`, '', 'Entiendo que no incluye estudio de suelos y acepto las condiciones de cancelación.', '', `Mi diseño: ${diseno}`].join('\n'));
    });
    b.addEventListener('click', () => paga('tarjeta')); app.addEventListener('click', () => paga('app'));
    [acuerdo, ok, cancela, nombre, tel].forEach(e => e.addEventListener('input', () => { av.hidden = true; }));
    addEventListener('pageshow', e => { if (e.persisted) { b.disabled = app.disabled = false; b.textContent = rotulo; } });   // volvió con «Atrás»
  };

  const confirma = async () => {
    const caja = $('#resultado'), tit = $('#tituloPago'), dice = (t, html) => { tit.textContent = t; caja.innerHTML = html; }, id = Number(vuelta.get('id')) || 0;
    const wa = t => `<a class="btn" target="_blank" rel="noopener" href="${window.AGIL.wa(t)}">Escribir por WhatsApp</a>`, seguro = codigo.replace(/[^0-9A-Za-z-]/g, '').slice(0, 30);
    caja.hidden = false; dice('Confirmando tu pago', '<p>Espera un momento y no cierres esta página.</p>');
    let r; for (let i = 0; i < 3; i++) { r = await pide({ action: 'confirmarPago', id, codigo }); if (r.status === 'ok' || r.codigo === 'pedido') break; await new Promise(s => setTimeout(s, 2500)); }
    if (r.estado === 'Aprobado') {
      try { sessionStorage.removeItem('agilmente_pago'); } catch (e) {}
      dice('Recibimos tu anticipo', `<p>Pagaste ${usd(r.anticipo)}. Un asesor te escribirá para empezar.</p><p>Al recibir tus planos pagas ${usd(r.saldo)}.</p><p>Código de tu pago: <b>${seguro}</b></p>${wa(`Hola ÁGILMENTE, ya pagué mi anticipo. Código: ${seguro}`)}`);
    } else if (r.estado === 'Cancelado') {
      history.replaceState(null, '', 'pago.html'); dice('Paga tu anticipo', '<p class="aviso-pago">El pago no se completó y no se cobró nada. Puedes intentarlo otra vez.</p>'); muestraPedido();
    } else dice('No pudimos confirmar tu pago', `<p>No vuelvas a pagar todavía. Escríbenos con este código y lo revisamos: <b>${seguro}</b></p>${wa(`Hola ÁGILMENTE, no se confirmó mi pago. Código: ${seguro}`)}`);
  };
  addEventListener('DOMContentLoaded', () => { codigo ? confirma() : muestraPedido(); });
}
}
