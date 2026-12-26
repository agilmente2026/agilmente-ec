/* ÁGILMENTE. Proyecto con enlace único: #P… abre como cliente; #P….K… abre como asesor.
   Los datos y las reglas están en Proyectos.gs. Aquí solo se muestran. */
{
const $ = s => document.querySelector(s), { usd } = PRECIOS, caja = $('#proyecto'), aviso = $('#aviso');
const [, codigo, clave] = /^#(P[0-9A-F]{20})(?:\.(K[0-9A-F]{20}))?$/.exec(location.hash) || [], quien = { proyecto: codigo, ...(clave ? { clave } : {}) };
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), m2 = v => v.toLocaleString('es-EC', { maximumFractionDigits: 2 }) + ' m²', dif = c => (c > 0 ? '+' : c < 0 ? '−' : '') + usd(Math.abs(c));
const pide = d => AGIL.pide({ ...quien, ...d }), link = `https://agilmente.org/proyecto.html#${codigo}`;
const ERRORES = { margen: 'El área cambió más de lo permitido.', cambio: 'El proyecto cambió mientras lo veías. Ya está actualizado.', precio: 'El saldo cambió. Ya está actualizado.', turno: 'Eso todavía no se puede hacer. Ya actualizamos la página.', pagado: 'Este proyecto ya está pagado.', espera: 'Hay muchos pagos en este momento. Intenta en unos minutos.' };
const avisa = t => { aviso.hidden = !t; aviso.textContent = t || ''; if (t) aviso.scrollIntoView({ block: 'center' }); };
let D; const esArt = () => D.planos === 'articulo';

/* El teléfono del asesor recuerda sus proyectos: si abre el enlace del cliente, le ofrece entrar como asesor. No sale de este navegador. */
const lee = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }, guarda = (k, o) => { try { localStorage.setItem(k, JSON.stringify(Object.fromEntries(Object.entries(o).slice(-80)))); } catch (e) {} };

/* Qué hay que contarle a la otra persona, con el mensaje escrito. El enlace es siempre el del cliente: el del asesor lleva su clave. */
function porAvisar() {
  const art = esArt(), V = D.versiones, u = V[V.length - 1], yo = D.rol, ases = yo === 'Asesor', vale = V.find(v => v.n === D.vale), espera = V.find(v => v.n === D.espera), i = V.indexOf(u);
  const hola = ases ? `Hola ${D.cliente}, te escribo de ÁGILMENTE.` : `Hola ÁGILMENTE, soy ${D.cliente}.`, nota = u.nota ? `Cambio: ${u.nota}` : '', saldo = t => t < 0 ? `A favor: ${usd(-t)}` : `Por pagar: ${usd(t)}`;
  const de = (a, b) => art ? [b.diseno, `Total con IVA: ${usd(b.total)}`] : [`Área: ${m2(a.area)} → ${m2(b.area)}`, `Total con IVA: ${usd(a.total)} → ${usd(b.total)}`], arma = (k, tit, lineas, fin) => ({ k: `${codigo}:${k}`, tit, t: [hola, '', ...lineas.filter(Boolean), '', `${fin} ${link}`].join('\n') });
  if (espera) return espera.autor !== yo ? null : arma('p' + espera.n, ases ? 'Envíale el cambio a tu cliente' : 'Avísale a tu asesor', [art ? 'Propongo un cambio en el tema del artículo.' : ases ? 'Te propongo un cambio en tu casa.' : 'Propongo un cambio en mi casa.', nota, ...de(vale, espera), saldo(espera.total - D.pagado)], ases ? 'Míralo y dime si lo aceptas aquí:' : 'Míralo aquí:');
  if (ases && D.listo) return D.saldo > 0 ? arma('l' + u.n, art ? 'Avísale que su artículo está listo' : 'Avísale que sus planos están listos', [art ? 'Tu artículo está listo.' : 'Tus planos definitivos están listos.', saldo(D.saldo)], art ? 'Paga el saldo y descárgalo aquí:' : 'Paga el saldo y descárgalos aquí:') : D.entrega ? arma('e' + u.n + D.hasta, art ? 'Avísale que ya puede descargar su artículo' : 'Avísale que ya puede descargar sus planos', [art ? 'Ya puedes descargar tu artículo definitivo.' : 'Ya puedes descargar tus planos definitivos.'], art ? 'Ábrelo aquí:' : 'Ábrelos aquí:') : null;
  if (!D.listo && i > 0 && u.autor !== yo && /^(Aprobada|No aceptada)$/.test(u.decision)) {
    const si = u.decision === 'Aprobada', antes = [...V.slice(0, i)].reverse().find(v => /^(Inicial|Aprobada)$/.test(v.decision)) || V[0];
    return arma('r' + u.n, ases ? 'Envíale tu respuesta a tu cliente' : 'Avísale a tu asesor', si ? [ases ? 'Acepté el cambio que pediste.' : 'Acepté el cambio que me propusiste.', nota, ...de(antes, u), saldo(D.saldo)] : [ases ? 'Revisé el cambio que pediste y no lo acepté.' : 'No acepté el cambio que me propusiste.', nota, art ? `Sigue la versión ${vale.n}. ${vale.diseno}` : `Sigue la versión ${vale.n}: ${m2(vale.area)}, ${usd(vale.total)} con IVA`], 'El proyecto está aquí:');
  }
  return null;
}
const numero = t => { let n = String(t || '').replace(/\D/g, '').replace(/^00/, ''); if (/^0\d{9}$/.test(n)) n = '593' + n.slice(1); else if (/^9\d{8}$/.test(n)) n = '593' + n; return n.length >= 11 ? n : ''; };   // la hoja puede quitarle el cero al celular
const waA = t => D.rol === 'Asesor' ? `https://wa.me/${numero(D.telefono)}?text=${encodeURIComponent(t)}` : AGIL.wa(t);
const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';

/* Los m² que valen son los del dibujo: si no calzan con lo registrado, se avisa. */
const areaDe = v => { const h = /#d(1[\w-]+)$/.exec(v.diseno), S = h && Plano.decodifica(h[1]); return S ? Plano.resumen(S).area : null; };
const abre = (v, t, c = 'enlace') => { const h = /#(d1[\w-]+)$/.exec(v.diseno); return h ? `<a class="${c}" href="disenar.html?proyecto#${h[1]}~${codigo}${clave ? '~' + clave : ''}">${t}</a>` : ''; };
const DECISION = { Inicial: 'La del anticipo', Aprobada: 'Aprobada', 'No aceptada': 'No aceptada', Reemplazada: 'Reemplazada por otra', 'Por decidir': 'Por decidir' };

function pinta() {
  const art = esArt(), yo = D.rol, V = D.versiones, vale = V.find(v => v.n === D.vale), espera = V.find(v => v.n === D.espera), ini = V[0], fin = D.listo && D.saldo <= 0 && !espera;
  const fecha = f => f.replace(/^(\d+)-(\d+)-(\d+).*/, '$3/$2/$1'), cerrada = fin && !D.entrega;
  const planos = D.planos ? D.planos.split(',').map(i => PRECIOS.PLANOS[i]?.[0].replace('Planos ', '')).join(', ') : 'juego completo';
  $('#titulo').textContent = yo === 'Asesor' ? `Proyecto de ${D.cliente}` : 'Tu proyecto';
  const paso = espera ? (espera.autor === yo ? `Esperando la respuesta ${yo === 'Asesor' ? 'del cliente' : 'de tu asesor'} al cambio propuesto.` : 'Hay un cambio por decidir.') : !D.listo ? (yo === 'Asesor' ? (art ? 'En redacción. Sube el artículo a la carpeta y márcalo como listo.' : 'En ajustes. Sube los planos a la carpeta y márcalos como listos.') : art ? 'En redacción. Tu asesor te avisa cuando esté lista la muestra.' : 'En ajustes. Tu asesor puede proponerte cambios, y tú también a él.') : D.saldo > 0 ? (yo === 'Asesor' ? `${art ? 'Artículo listo' : 'Planos listos'}. La carpeta se abre sola cuando el cliente pague el saldo.` : art ? 'Tu artículo está listo. Se descarga al pagar el saldo.' : 'Tus planos definitivos están listos. Se descargan al pagar el saldo.') : 'Proyecto entregado.';
  let o = `<p class="py-paso">${paso}</p>`; const A = porAvisar(), ya = A && lee('agilmente_avisos')[A.k];
  if (yo === 'Cliente' && lee('agilmente_asesor')[codigo]) o += '<button class="btn-app" type="button" data-hace="asesor">Abrir como asesor</button>';
  if (A) o += `<section class="py-cambio py-avisa"><h2>${A.tit}</h2><p id="yaAviso">${ya ? 'Ya abriste el mensaje en WhatsApp. Si no lo enviaste, ábrelo otra vez.' : 'El mensaje ya está escrito, con el enlace del proyecto. Solo falta que lo envíes.'}</p><a class="btn" target="_blank" rel="noopener" data-avisa="${esc(A.k)}" href="${esc(waA(A.t))}">${ICONO}Enviar por WhatsApp</a></section>`;
  if (espera) {
    const real = art ? 0 : areaDe(espera), raro = !art && (real == null || Math.abs(real - espera.area) > .06), mio = espera.autor === yo;
    o += `<section class="py-cambio"><h2>${mio ? 'Tu propuesta' : espera.autor === 'Asesor' ? 'Tu asesor te propone un cambio' : 'El cliente propone un cambio'}</h2>${espera.nota ? `<p>«${esc(espera.nota)}»</p>` : ''}
      ${art ? PRECIOS.fichaHtml(espera.diseno) : ''}<dl class="cot">${art ? '' : `<div><dt>Área</dt><dd>${m2(vale.area)} → ${m2(espera.area)}</dd></div>`}<div><dt>Total con IVA</dt><dd>${usd(vale.total)} → ${usd(espera.total)}</dd></div><div class="total"><dt>${espera.total - D.pagado < 0 ? 'Quedaría a favor' : 'Quedaría por pagar'}</dt><dd>${usd(Math.abs(espera.total - D.pagado))}</dd></div></dl>
      ${raro ? '<p class="aviso-pago">Los m² registrados no coinciden con el dibujo. Revísalo antes de aceptar.</p>' : ''}${abre(espera, 'Ver el diseño propuesto')}
      ${mio ? '' : `<div class="py-dos"><button class="btn" type="button" data-hace="si">Aceptar el cambio</button><button class="btn-app" type="button" data-hace="no">No aceptar</button></div>`}</section>`;
  }
  o += `<section class="cuenta-caja"><h2>Cuenta</h2><dl class="cot"><div><dt>${art ? 'Redacción de tu artículo' : `${m2(vale.area)}, ${esc(planos)}`}</dt><dd>${usd(vale.total)}</dd></div>${vale.total !== ini.total ? `<div><dt>Frente al diseño inicial</dt><dd>${dif(vale.total - ini.total)}</dd></div>` : ''}<div><dt>Pagado</dt><dd>${usd(D.pagado)}</dd></div><div class="total"><dt>${D.saldo < 0 ? 'A favor del cliente' : 'Saldo'}</dt><dd>${usd(Math.abs(D.saldo))}</dd></div></dl><p>${art ? 'Total con IVA, menos lo pagado. Cambiar de tema no cambia el precio.' : 'Total con IVA de la última versión aprobada, menos lo pagado.'}</p>${fin || art ? '' : (([a, b]) => `<p>El área puede quedar entre ${m2(a)} y ${m2(b)}: hasta ${PRECIOS.MARGEN} % menos o más que la del anticipo.</p>`)(PRECIOS.rango(ini.area))}</section>`;
  if (art) o += `<section class="py-cambio ficha-art"><h2>${yo === 'Asesor' ? 'Solicitud del cliente' : 'Tu artículo'}</h2>${PRECIOS.fichaHtml(vale.diseno)}</section>`;
  const pagada = D.saldo <= 0 && D.listo; o += `<section class="py-cambio"><h2>Factura</h2><p>${D.factura ? `Emitida. Número: <b>${esc(D.factura)}</b>.${yo === 'Cliente' ? ' La recibes en el correo que nos diste.' : ''}` : pagada ? (yo === 'Asesor' ? 'El pago final está confirmado: emite la factura y escribe su número en la hoja «proyectos», columna «N.º de factura».' : 'Tu pago final está confirmado. Estamos emitiendo tu factura electrónica y su número aparecerá aquí.') : 'Se emite después de confirmar el pago final, por el valor total del proyecto y con el IVA detallado.'}</p>${yo === 'Asesor' ? `<p>${D.datosFactura ? `Datos: ${esc(D.datosFactura)}` : 'El cliente todavía no ha dado sus datos de factura. Pídelos y escríbelos en la hoja «proyectos».'}</p>` : D.tieneFactura || D.factura ? '' : '<p>Envíale a tu asesor tu cédula o RUC, tu nombre o razón social y tu correo.</p>'}</section>`;
  if (D.saldo < 0) o += `<p>${yo === 'Asesor' ? 'Coordina la devolución y corrige «Pagado» en la hoja.' : (art ? 'Pagaste de más. Tu asesor coordina contigo la devolución.' : 'Tu casa quedó más pequeña y pagaste de más. Tu asesor coordina contigo la devolución.')}</p>`;
  if (yo === 'Asesor' && D.carpeta) o += `<section class="py-cambio"><h2>Archivos</h2><p>${art ? 'El artículo va en «3 Artículo definitivo»' : 'Los planos van en «3 Planos definitivos»'} y una copia con marca de agua en «2 Muestra». El expediente nunca lo ve el cliente.</p><a class="btn-app py-link" target="_blank" rel="noopener" href="${esc(D.carpeta)}">Abrir la carpeta en Drive</a>${D.listo ? `<p>${D.muestra ? 'El cliente ya puede ver la muestra.' : 'No hay muestra: el cliente solo ve el aviso.'}${D.entrega ? ` ${art ? 'El artículo está abierto' : 'Los planos están abiertos'} hasta el ${fecha(D.hasta)}.` : ''}</p>${fin ? `<button class="btn-app" type="button" data-hace="abrir">Abrir otros 90 días</button>` : ''}<button class="btn-app" type="button" data-hace="ajustes">Volver a ajustes</button>` : espera ? '<p>Primero hay que decidir el cambio propuesto.</p>' : `<button class="btn" type="button" data-hace="lista">${art ? 'Marcar artículo listo' : 'Marcar planos listos'}</button>`}</section>`;
  if (yo === 'Cliente' && D.muestra && !fin) o += `<a class="btn-app py-link" target="_blank" rel="noopener" href="${esc(D.muestra)}">Ver una muestra de ${art ? 'mi artículo' : 'mis planos'}</a>`;
  if (yo === 'Cliente' && cerrada) o += `<p>La descarga de ${art ? 'tu artículo' : 'tus planos'} está cerrada. Escríbele a tu asesor para abrirla otra vez.</p>`;
  if (yo === 'Cliente' && D.entrega && D.hasta) o += `<p>Puedes ${art ? 'descargarlo' : 'descargarlos'} hasta el ${fecha(D.hasta)}. Guarda una copia.</p>`;
  if (D.entrega) o += `<a class="btn" target="_blank" rel="noopener" href="${esc(D.entrega)}">${yo === 'Asesor' ? (art ? 'Ver el artículo definitivo' : 'Ver los planos definitivos') : art ? 'Descargar mi artículo definitivo' : 'Descargar mis planos definitivos'}</a>`;
  if (yo === 'Cliente' && D.listo && !espera && D.saldo > 0) o += `<button class="btn" type="button" data-hace="tarjeta">Pagar ${usd(D.saldo)} con tarjeta</button><button class="btn-app" type="button" data-hace="app">Pagar con la app Payphone</button>
      <a class="btn-app py-link" target="_blank" rel="noopener" href="${AGIL.wa(`Hola ÁGILMENTE, quiero pagar mi saldo por transferencia.\n\nSaldo: ${usd(D.saldo)}\nMi proyecto: ${link}`)}">Pagar por transferencia</a>`;
  if (art) { if (!fin) o += `<details class="py-tema"><summary>Proponer un cambio de tema</summary><label for="temaNuevo">Tema nuevo</label><textarea id="temaNuevo" maxlength="600"></textarea><label for="temaNota">Motivo del cambio</label><input id="temaNota" maxlength="300"><button class="btn" type="button" data-hace="tema">Enviar la propuesta</button></details>`; } else if (!fin) o += abre(espera || vale, espera ? 'Ajustar el diseño propuesto' : 'Abrir y ajustar el diseño', 'btn-app py-link'); else o += abre(vale, 'Ver el diseño final', 'btn-app py-link');
  if (!A) o += `<a class="btn-app py-link" target="_blank" rel="noopener" href="${esc(waA(yo === 'Asesor' ? `Hola ${D.cliente}, te escribo de ÁGILMENTE. Este es el enlace de tu proyecto: ${link}` : `Hola ÁGILMENTE, soy ${D.cliente}. Te escribo por mi proyecto: ${link}`))}">${yo === 'Asesor' ? 'Escribir al cliente por WhatsApp' : 'Escribirle a mi asesor por WhatsApp'}</a>`;
  o += `<section><h2>Registro de cambios</h2><ol class="py-hist">${[...V].reverse().map(v => { const a = V[V.indexOf(v) - 1]; return `<li class="${v.n === D.vale ? 'vale' : ''}"><div><b>Versión ${v.n}</b><span>${DECISION[v.decision] || esc(v.decision)}${v.n === D.vale ? ', vigente' : ''}</span></div>${art ? PRECIOS.fichaHtml(v.diseno) : `<p>${m2(v.area)}, ${usd(v.total)} con IVA</p>`}<p class="py-chica">${esc(v.autor)}, ${esc(v.fecha.replace(/^(\d+)-(\d+)-(\d+)/, '$3/$2/$1'))}${v.nota ? `. ${esc(v.nota)}` : ''}</p>${abre(v, 'Ver esta versión')}</li>`; }).join('')}</ol></section>`;
  o += `<div class="guarda"><label for="miLink">${yo === 'Asesor' ? 'Enlace para el cliente' : 'Enlace de tu proyecto. Guárdalo: con él se aprueban los cambios'}</label><div><input id="miLink" readonly value="${link}"><button type="button" class="sec" data-hace="copia">Copiar</button></div></div>`;
  caja.innerHTML = o;
}
async function carga() {
  if (!codigo) { caja.innerHTML = '<p>Este enlace no está completo. Pídele a tu asesor el enlace de tu proyecto.</p>'; return; }
  const r = await pide({ action: 'verProyecto' });
  if (r.status !== 'ok') { caja.innerHTML = `<p>${r.codigo === 'proyecto' ? 'No encontramos este proyecto. Revisa que el enlace esté completo.' : 'No pudimos abrir el proyecto. Revisa tu conexión y vuelve a cargar la página.'}</p>`; return; }
  D = r; if (clave) guarda('agilmente_asesor', { ...lee('agilmente_asesor'), [codigo]: clave }); pinta();
}
caja.addEventListener('click', async e => {
  const w = e.target.closest('[data-avisa]'); if (w) { guarda('agilmente_avisos', { ...lee('agilmente_avisos'), [w.dataset.avisa]: 1 }); $('#yaAviso').textContent = 'Ya abriste el mensaje en WhatsApp. Si no lo enviaste, ábrelo otra vez.'; return; }
  const b = e.target.closest('[data-hace]'); if (!b || b.disabled) return; const h = b.dataset.hace, antes = b.textContent; avisa('');
  if (h === 'asesor') { location.hash = `${codigo}.${lee('agilmente_asesor')[codigo]}`; return; }
  if (h === 'copia') { const c = $('#miLink'); try { await navigator.clipboard.writeText(c.value); b.textContent = 'Copiado'; } catch (x) { c.select(); b.textContent = 'Selecciónalo'; } setTimeout(() => { b.textContent = antes; }, 2500); return; }
  if (h === 'tema' && $('#temaNuevo').value.trim().length < 10) { avisa('Escribe el tema nuevo con un poco más de detalle.'); return; }
  const art = esArt(), todos = [...caja.querySelectorAll('button')]; todos.forEach(x => { x.disabled = true; }); b.textContent = 'Un momento…';
  if (h === 'tema') {
    const base = D.versiones.find(v => v.n === (D.espera || D.vale)).diseno.split(' | ').filter(l => !/^Tema: /.test(l)), nuevo = 'Tema: ' + $('#temaNuevo').value.replace(/[|\s]+/g, ' ').trim(); base.splice(1, 0, nuevo);
    const r = await pide({ action: 'guardarVersion', diseno: base.join(' | '), nota: $('#temaNota').value.trim() });
    if (r.status === 'ok') { D = r; pinta(); avisa(`Propuesta guardada. Avísale ${D.rol === 'Asesor' ? 'a tu cliente' : 'a tu asesor'} con el botón de abajo.`); return; }
    avisa({ igual: 'Ese es el tema que ya tiene el proyecto.', cerrado: 'El artículo ya se entregó: no se puede cambiar el tema.' }[r.codigo] || 'No se pudo guardar. Intenta de nuevo.');
  } else if (['lista', 'ajustes', 'abrir'].includes(h)) {
    const r = await pide({ action: 'decidirVersion', entrega: h });
    if (r.status === 'ok') { D = r; pinta(); avisa({ lista: `${art ? 'Artículo listo' : 'Planos listos'}. ${D.saldo > 0 ? 'El cliente ya puede pagar el saldo.' : 'La descarga está abierta: el cliente ya pagó todo.'}`, ajustes: 'El proyecto volvió a ajustes y la descarga quedó cerrada.', abrir: 'La carpeta queda abierta otros 90 días.' }[h]); return; }
    if (r.codigo === 'turno') await carga();
    avisa(r.codigo === 'vacia' ? art ? 'La carpeta «3 Artículo definitivo» está vacía. Sube el artículo primero.' : 'La carpeta «3 Planos definitivos» está vacía. Sube los planos primero.' : ERRORES[r.codigo] || 'No se pudo guardar. Intenta de nuevo.');
  } else if (h === 'si' || h === 'no') {
    const r = await pide({ action: 'decidirVersion', version: D.espera, acepta: h === 'si' });
    const falta = `Ahora avísale ${D.rol === 'Asesor' ? 'a tu cliente' : 'a tu asesor'} con el botón de abajo.`; if (r.status === 'ok') { D = r; pinta(); avisa(h === 'si' ? `Cambio aceptado. La cuenta ya está actualizada. ${falta}` : `No aceptaste el cambio. Sigue valiendo la versión anterior. ${falta}`); return; }
    if (ERRORES[r.codigo]) { await carga(); avisa(ERRORES[r.codigo]); return; }
    avisa('No pudimos guardar tu respuesta. Intenta de nuevo.');
  } else {
    const r = await pide({ action: 'crearPago', visto: D.saldo }), url = r[h] || r.tarjeta;
    if (r.status === 'ok' && /^https:\/\/([a-z0-9-]+\.)*payphonetodoesposible\.com\//i.test(url || '')) { location.href = url; return; }
    if (['precio', 'turno', 'pagado'].includes(r.codigo)) await carga();
    avisa(ERRORES[r.codigo] || 'No pudimos abrir Payphone y no se cobró nada. Intenta de nuevo o paga por transferencia.');
  }
  todos.forEach(x => { x.disabled = false; }); b.textContent = antes;
});
addEventListener('hashchange', () => location.reload());
addEventListener('pageshow', e => { if (e.persisted) carga(); });
carga();
}
