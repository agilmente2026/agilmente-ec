/* ÁGILMENTE. Proyecto con enlace único: #P… abre como cliente; #P….K… abre como asesor.
   Los datos y las reglas están en Proyectos.gs. Aquí solo se muestran. */
{
const $ = s => document.querySelector(s), { usd } = PRECIOS, caja = $('#proyecto'), aviso = $('#aviso');
const [, codigo, clave] = /^#(P[0-9A-F]{20})(?:\.(K[0-9A-F]{20}))?$/.exec(location.hash) || [], quien = { proyecto: codigo, ...(clave ? { clave } : {}) };
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), m2 = v => v.toLocaleString('es-EC', { maximumFractionDigits: 2 }) + ' m²', dif = c => (c > 0 ? '+' : c < 0 ? '−' : '') + usd(Math.abs(c));
const pide = d => AGIL.pide({ ...quien, ...d }), link = `https://agilmente.org/proyecto.html#${codigo}`;
const ERRORES = { cambio: 'El proyecto cambió mientras lo veías. Ya está actualizado.', precio: 'El saldo cambió. Ya está actualizado.', turno: 'Eso todavía no se puede hacer. Ya actualizamos la página.', pagado: 'Este proyecto ya está pagado.', espera: 'Hay muchos pagos en este momento. Intenta en unos minutos.' };
const avisa = t => { aviso.hidden = !t; aviso.textContent = t || ''; if (t) aviso.scrollIntoView({ block: 'center' }); };
let D;

/* Los m² que valen son los del dibujo: si no calzan con lo registrado, se avisa. */
const areaDe = v => { const h = /#d(1[\w-]+)$/.exec(v.diseno), S = h && Plano.decodifica(h[1]); return S ? Plano.resumen(S).area : null; };
const abre = (v, t, c = 'enlace') => { const h = /#(d1[\w-]+)$/.exec(v.diseno); return h ? `<a class="${c}" href="disenar.html?proyecto#${h[1]}~${codigo}${clave ? '~' + clave : ''}">${t}</a>` : ''; };
const DECISION = { Inicial: 'Diseño del anticipo', Aprobada: 'Aprobada', 'No aceptada': 'No aceptada', Reemplazada: 'Reemplazada por otra', 'Por decidir': 'Por decidir' };

function pinta() {
  const yo = D.rol, V = D.versiones, vale = V.find(v => v.n === D.vale), espera = V.find(v => v.n === D.espera), ini = V[0], fin = D.listo && D.saldo <= 0 && !espera;
  const fecha = f => f.replace(/^(\d+)-(\d+)-(\d+).*/, '$3/$2/$1'), cerrada = fin && !D.entrega;
  const planos = D.planos ? D.planos.split(',').map(i => PRECIOS.PLANOS[i]?.[0].replace('Planos ', '')).join(', ') : 'juego completo';
  $('#titulo').textContent = yo === 'Asesor' ? `Proyecto de ${D.cliente}` : 'Tu proyecto';
  const paso = espera ? (espera.autor === yo ? `Esperando la respuesta ${yo === 'Asesor' ? 'del cliente' : 'de tu asesor'} al cambio propuesto.` : 'Hay un cambio por decidir.') : !D.listo ? (yo === 'Asesor' ? 'En ajustes. Sube los planos a la carpeta y márcalos como listos.' : 'En ajustes. Tu asesor puede proponerte cambios, y tú también a él.') : D.saldo > 0 ? (yo === 'Asesor' ? 'Planos listos. La carpeta se abre sola cuando el cliente pague el saldo.' : 'Tus planos definitivos están listos. Se descargan al pagar el saldo.') : 'Proyecto entregado.';
  let o = `<p class="py-paso">${paso}</p>`;
  if (espera) {
    const real = areaDe(espera), raro = real == null || Math.abs(real - espera.area) > .06, mio = espera.autor === yo;
    o += `<section class="py-cambio"><h2>${mio ? 'Tu propuesta' : espera.autor === 'Asesor' ? 'Tu asesor te propone un cambio' : 'El cliente propone un cambio'}</h2>${espera.nota ? `<p>«${esc(espera.nota)}»</p>` : ''}
      <dl class="cot"><div><dt>Área</dt><dd>${m2(vale.area)} → ${m2(espera.area)}</dd></div><div><dt>Total con IVA</dt><dd>${usd(vale.total)} → ${usd(espera.total)}</dd></div><div class="total"><dt>${espera.total - D.pagado < 0 ? 'Quedaría a favor' : 'Quedaría por pagar'}</dt><dd>${usd(Math.abs(espera.total - D.pagado))}</dd></div></dl>
      ${raro ? '<p class="aviso-pago">Los m² registrados no coinciden con el dibujo. Revísalo antes de aceptar.</p>' : ''}${abre(espera, 'Ver el diseño propuesto')}
      ${mio ? '' : `<div class="py-dos"><button class="btn" type="button" data-hace="si">Aceptar el cambio</button><button class="btn-app" type="button" data-hace="no">No aceptar</button></div>`}</section>`;
  }
  o += `<section class="cuenta-caja"><h2>Cuenta</h2><dl class="cot"><div><dt>${m2(vale.area)}, ${esc(planos)}</dt><dd>${usd(vale.total)}</dd></div>${vale.total !== ini.total ? `<div><dt>Frente al diseño inicial</dt><dd>${dif(vale.total - ini.total)}</dd></div>` : ''}<div><dt>Pagado</dt><dd>${usd(D.pagado)}</dd></div><div class="total"><dt>${D.saldo < 0 ? 'A favor del cliente' : 'Saldo'}</dt><dd>${usd(Math.abs(D.saldo))}</dd></div></dl><p>Total con IVA de la última versión aprobada, menos lo pagado.</p></section>`;
  if (D.saldo < 0) o += `<p>${yo === 'Asesor' ? 'Coordina la devolución y corrige «Pagado» en la hoja.' : 'Tu casa quedó más pequeña y pagaste de más. Tu asesor coordina contigo la devolución.'}</p>`;
  if (yo === 'Asesor' && D.carpeta) o += `<section class="py-cambio"><h2>Archivos</h2><p>Los planos van en «3 Planos definitivos» y una copia con marca de agua en «2 Muestra». El expediente nunca lo ve el cliente.</p><a class="btn-app py-link" target="_blank" rel="noopener" href="${esc(D.carpeta)}">Abrir la carpeta en Drive</a>${D.listo ? `<p>${D.muestra ? 'El cliente ya puede ver la muestra.' : 'No hay muestra: el cliente solo ve el aviso.'}${D.entrega ? ` Los planos están abiertos hasta el ${fecha(D.hasta)}.` : ''}</p>${fin ? `<button class="btn-app" type="button" data-hace="abrir">Abrir otros 90 días</button>` : ''}<button class="btn-app" type="button" data-hace="ajustes">Volver a ajustes</button>` : espera ? '<p>Primero hay que decidir el cambio propuesto.</p>' : '<button class="btn" type="button" data-hace="lista">Marcar planos listos</button>'}</section>`;
  if (yo === 'Cliente' && D.muestra && !fin) o += `<a class="btn-app py-link" target="_blank" rel="noopener" href="${esc(D.muestra)}">Ver una muestra de mis planos</a>`;
  if (yo === 'Cliente' && cerrada) o += '<p>La descarga de tus planos está cerrada. Escríbele a tu asesor para abrirla otra vez.</p>';
  if (yo === 'Cliente' && D.entrega && D.hasta) o += `<p>Puedes descargarlos hasta el ${fecha(D.hasta)}. Guarda una copia.</p>`;
  if (D.entrega) o += `<a class="btn" target="_blank" rel="noopener" href="${esc(D.entrega)}">${yo === 'Asesor' ? 'Ver los planos definitivos' : 'Descargar mis planos definitivos'}</a>`;
  if (yo === 'Cliente' && D.listo && !espera && D.saldo > 0) o += `<button class="btn" type="button" data-hace="tarjeta">Pagar ${usd(D.saldo)} con tarjeta</button><button class="btn-app" type="button" data-hace="app">Pagar con la app Payphone</button>
      <a class="btn-app py-link" target="_blank" rel="noopener" href="${AGIL.wa(`Hola ÁGILMENTE, quiero pagar mi saldo por transferencia.\n\nSaldo: ${usd(D.saldo)}\nMi proyecto: ${link}`)}">Pagar por transferencia</a>`;
  if (!fin) o += abre(espera || vale, espera ? 'Ajustar el diseño propuesto' : 'Abrir y ajustar el diseño', 'btn-app py-link'); else o += abre(vale, 'Ver el diseño final', 'btn-app py-link');
  if (yo === 'Asesor') { const tel = D.telefono.replace(/\D/g, '').replace(/^0/, '593'); o += `<a class="btn-app py-link" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(`Hola ${D.cliente}, te escribo de ÁGILMENTE. ${espera && espera.autor === 'Asesor' ? 'Te propuse un cambio en tu casa.' : D.listo && D.saldo > 0 ? 'Tus planos están listos.' : 'Este es el enlace de tu proyecto.'} Ábrelo aquí: ${link}`)}">Escribir al cliente por WhatsApp</a>`; }
  o += `<section><h2>Registro de cambios</h2><ol class="py-hist">${[...V].reverse().map(v => { const a = V[V.indexOf(v) - 1]; return `<li class="${v.n === D.vale ? 'vale' : ''}"><div><b>Versión ${v.n}</b><span>${DECISION[v.decision] || esc(v.decision)}${v.n === D.vale ? ', vigente' : ''}</span></div><p>${m2(v.area)}, ${usd(v.total)} con IVA</p><p class="py-chica">${esc(v.autor)}, ${esc(v.fecha.replace(/^(\d+)-(\d+)-(\d+)/, '$3/$2/$1'))}${v.nota ? `. ${esc(v.nota)}` : ''}</p>${abre(v, 'Ver esta versión')}</li>`; }).join('')}</ol></section>`;
  o += `<div class="guarda"><label for="miLink">${yo === 'Asesor' ? 'Enlace para el cliente' : 'Enlace de tu proyecto. Guárdalo: con él se aprueban los cambios'}</label><div><input id="miLink" readonly value="${link}"><button type="button" class="sec" data-hace="copia">Copiar</button></div></div>`;
  caja.innerHTML = o;
}
async function carga() {
  if (!codigo) { caja.innerHTML = '<p>Este enlace no está completo. Pídele a tu asesor el enlace de tu proyecto.</p>'; return; }
  const r = await pide({ action: 'verProyecto' });
  if (r.status !== 'ok') { caja.innerHTML = `<p>${r.codigo === 'proyecto' ? 'No encontramos este proyecto. Revisa que el enlace esté completo.' : 'No pudimos abrir el proyecto. Revisa tu conexión y vuelve a cargar la página.'}</p>`; return; }
  D = r; pinta();
}
caja.addEventListener('click', async e => {
  const b = e.target.closest('[data-hace]'); if (!b || b.disabled) return; const h = b.dataset.hace, antes = b.textContent; avisa('');
  if (h === 'copia') { const c = $('#miLink'); try { await navigator.clipboard.writeText(c.value); b.textContent = 'Copiado'; } catch (x) { c.select(); b.textContent = 'Selecciónalo'; } setTimeout(() => { b.textContent = antes; }, 2500); return; }
  const todos = [...caja.querySelectorAll('button')]; todos.forEach(x => { x.disabled = true; }); b.textContent = 'Un momento…';
  if (['lista', 'ajustes', 'abrir'].includes(h)) {
    const r = await pide({ action: 'decidirVersion', entrega: h });
    if (r.status === 'ok') { D = r; pinta(); avisa({ lista: D.saldo > 0 ? 'Planos listos. El cliente ya puede pagar el saldo.' : 'Planos listos y abiertos: el cliente ya pagó todo.', ajustes: 'El proyecto volvió a ajustes y la descarga quedó cerrada.', abrir: 'La carpeta queda abierta otros 90 días.' }[h]); return; }
    if (r.codigo === 'turno') await carga();
    avisa(r.codigo === 'vacia' ? 'La carpeta «3 Planos definitivos» está vacía. Sube los planos primero.' : ERRORES[r.codigo] || 'No se pudo guardar. Intenta de nuevo.');
  } else if (h === 'si' || h === 'no') {
    const r = await pide({ action: 'decidirVersion', version: D.espera, acepta: h === 'si' });
    if (r.status === 'ok') { D = r; pinta(); avisa(h === 'si' ? 'Cambio aceptado. La cuenta ya está actualizada.' : 'No aceptaste el cambio. Sigue valiendo la versión anterior.'); return; }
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
