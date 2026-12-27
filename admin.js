/* ÁGILMENTE. Panel de administrador: cuenta, tarifas y usuarios. El código vive solo en la memoria de esta página: no se guarda en el equipo. */
{
const $ = (s, d = document) => d.querySelector(s), { usd } = PRECIOS, NOM = { arq: 'Arquitectónicos', estr: 'Estructurales y memoria de cálculo', elec: 'Eléctricos', hidro: 'Hidrosanitarios' }, RUB = Object.keys(NOM);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), fecha = f => f.replace(/^(\d+)-(\d+)-(\d+)/, '$3/$2/$1');
const forma = $('#ingreso'), panel = $('#panel'), mal = $('#mal'); let cod = '', D = null, ocupado = false;
const ERR = { espera: 'Hubo muchos intentos. Prueba en 10 minutos.', rol: 'Tu usuario es de asesor. Pide acceso a un administrador.', numero: 'El número de cuenta de Banco Pichincha tiene 10 dígitos.', titular: 'Revisa el nombre del titular. Va sin números.', valores: 'Revisa los precios y los descuentos. Los descuentos van de 0 a 90.', nombre: 'Escribe el nombre de la persona.', repetido: 'Ya hay un usuario con ese nombre.', muchos: 'Ya hay 30 usuarios. Suspende o borra alguno en la hoja «asesores».', cambio: 'La lista cambió. Se volvió a cargar: intenta de nuevo.', propio: 'No puedes quitarte el acceso a ti mismo.' };
const pide = d => AGIL.pide({ action: 'verProyecto', ...d, ingreso: cod }), di = (f, t) => { const a = $('.aviso-pago', f); a.hidden = !t; a.textContent = t || ''; if (t) a.scrollIntoView({ block: 'nearest' }); };
const num = v => { let t = String(v).replace(/[$\s]/g, ''); t = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : /\.\d{3}$/.test(t) ? t.replace(/\./g, '') : t; return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; }, cent = v => Math.round(num(v) * 100), plata = c => (c / 100).toFixed(2).replace('.', ',');

function sale(t) { cod = ''; D = null; panel.hidden = true; forma.hidden = false; $('#fCuenta').reset(); mal.hidden = !t; mal.textContent = t || ''; $('#nuevo').hidden = true; $('#nuevo').innerHTML = ''; $('#titulo').scrollIntoView(); }
/* ---------- Tarifas ---------- */
$('#rubros').innerHTML = RUB.map(i => `<fieldset class="ad-rubro"><legend>${NOM[i]}</legend><div class="c"><label for="p_${i}">Precio por m² ($)</label><input id="p_${i}" inputmode="decimal" maxlength="7"></div><div class="c"><label for="d_${i}">Descuento (%)</label><input id="d_${i}" inputmode="numeric" maxlength="2"></div><p id="q_${i}"></p></fieldset>`).join('');
const leeT = () => { const T = Object.fromEntries(RUB.map(i => [i, [cent($(`#p_${i}`).value), num($(`#d_${i}`).value)]])); return { ...T, todo: num($('#tTodo').value), social: cent($('#tSoc').value), art: cent($('#tArt').value) }; };
const buena = T => RUB.every(i => T[i][0] >= 10 && T[i][0] <= 20000 && Number.isInteger(T[i][1]) && T[i][1] >= 0 && T[i][1] <= 90) && Number.isInteger(T.todo) && T.todo >= 0 && T.todo <= 90 && T.social >= 1000 && T.social <= 1e6 && T.art >= 1000 && T.art <= 1e6;
function ejemplo() {
  const T = leeT(), ok = buena(T); RUB.forEach(i => { const [p, d] = T[i]; $(`#q_${i}`).innerHTML = p > 0 && d >= 0 && d <= 90 ? `El cliente ve: ${PRECIOS.oferta(usd(p), d, `${usd(p * (100 - d) / 100)} por m²`)}` : 'Falta un valor.'; });
  if (!ok) { $('#ejemplo').innerHTML = '<p>Completa los valores para ver un ejemplo.</p>'; return; }
  const R = PRECIOS.calcula(120, PRECIOS.TODOS, false, T), solo = RUB.reduce((s, i) => s + PRECIOS.calcula(120, [i], false, T).sub, 0), iva = c => Math.round(c * (100 + PRECIOS.IVA) / 100);
  $('#ejemplo').innerHTML = `<p><b>Así queda una casa de 120 m²</b></p><dl class="cot"><div><dt>Juego completo</dt><dd>${usd(R.sub)}</dd></div><div><dt>Los cuatro planos por separado</dt><dd>${usd(solo)}</dd></div><div class="total"><dt>Juego completo con IVA</dt><dd>${usd(R.total)}</dd></div></dl><p>Artículo con IVA: ${usd(iva(T.art))}. Interés social con IVA: ${usd(iva(T.social))}.</p>${R.sub > solo ? '<p class="aviso-pago">El juego completo sale más caro que los planos por separado. Revisa los descuentos.</p>' : ''}`;
}
/* ---------- Pantalla ---------- */
function pinta(que) {
  $('#hola').textContent = `Hola, ${D.nombre}.`; const c = D.cuenta;
  $('#cuentaHoy').innerHTML = c.hay ? `Encendidas. Los clientes transfieren a la cuenta que termina en <b>${esc(c.fin)}</b>, a nombre de <b>${esc(c.titular)}</b>.` : 'Apagadas. Escribe tu número de cuenta para que los clientes puedan transferir.';
  $('#apaga').hidden = !c.hay; if (!que || que === 'cuenta') { $('#cNum').value = $('#cNum2').value = ''; $('#cTit').value = c.titular; }
  if (!que || que === 'tarifas') { const T = D.tarifas; RUB.forEach(i => { $(`#p_${i}`).value = plata(T[i][0]); $(`#d_${i}`).value = T[i][1]; }); $('#tTodo').value = T.todo; $('#tSoc').value = plata(T.social); $('#tArt').value = plata(T.art); ejemplo(); }
  $('#usuarios').innerHTML = D.asesores.map(a => `<li${a.activo ? '' : ' class="no"'} data-f="${a.fila}"><div><b>${esc(a.nombre)}</b><small>${a.admin ? 'Administrador' : 'Asesor'}${a.yo ? ', tú' : ''}${a.activo ? '' : ', acceso suspendido'}. ${a.ultimo ? `Último ingreso: ${esc(fecha(a.ultimo))}` : 'Todavía no ingresa'}</small></div><div class="ad-bot"><button class="btn-app" type="button" data-h="codigo">Dar código nuevo</button>${a.yo ? '' : `<button class="btn-app" type="button" data-h="estado" data-v="${a.activo ? 'Suspendido' : 'Activo'}">${a.activo ? 'Suspender' : 'Devolver el acceso'}</button><button class="btn-app" type="button" data-h="rol" data-v="${a.admin ? 'Asesor' : 'Administrador'}">${a.admin ? 'Dejar como asesor' : 'Hacer administrador'}</button>`}</div></li>`).join('');
  $('#historial').innerHTML = D.historial.map(h => `<li><b>${esc(h.que)}</b>${h.antes ? `<small>Antes: ${esc(h.antes)}</small>` : ''}<small>${h.antes ? 'Ahora: ' : ''}${esc(h.ahora)}</small><small>${esc(h.quien)}, ${esc(fecha(h.fecha))}</small></li>`).join('') || '<li>Todavía no hay cambios.</li>';
}
async function manda(d, f, b, que) {
  if (ocupado) return null; ocupado = true; const t = b.textContent; b.disabled = true; b.textContent = 'Guardando…'; di(f); const r = await pide(d); ocupado = false; b.disabled = false; b.textContent = t;
  if (r.codigo === 'ingreso') { sale('Tu código cambió. Ingresa otra vez.'); return null; }
  if (r.status !== 'ok') { di(f, ERR[r.codigo] || 'No se pudo guardar. Revisa tu conexión e intenta de nuevo.'); if (r.codigo === 'cambio') { const x = await pide({ admin: 'ver' }); if (x.status === 'ok') { D = x; pinta('usuarios'); } } return null; }
  if (!r.propio) { D = r; pinta(que); } b.textContent = 'Guardado'; setTimeout(() => { if (b.textContent === 'Guardado') b.textContent = t; }, 2200); return r;
}
function muestraCodigo(c, nombre, mio) {
  const n = $('#nuevo'), msj = `Hola ${nombre.split(' ')[0]}, este es tu acceso a los proyectos de Ágilmente.\n\nEntra a https://agilmente.org/atender.html\nCódigo: ${c}\n\nNo lo compartas.`; n.hidden = false;
  n.innerHTML = `<h2>${mio ? 'Tu código nuevo' : `Código de ${esc(nombre)}`}</h2><p class="ad-cod">${esc(c)}</p><p>${mio ? 'Guárdalo. El anterior ya no sirve en ningún equipo.' : 'Envíaselo solo a esa persona. El anterior, si tenía, ya no sirve.'} No se vuelve a mostrar aquí; queda en la hoja «asesores».</p><button class="btn-app" type="button">${mio ? 'Copiar el código' : 'Copiar el mensaje para enviarle'}</button>`;
  $('button', n).addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(mio ? c : msj); b.textContent = 'Copiado'; } catch (x) { getSelection().selectAllChildren($('.ad-cod', n)); } }); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'center' });
}
forma.addEventListener('submit', async e => {
  e.preventDefault(); const c = $('#codigo'), b = $('button', forma); mal.hidden = true; if (c.value.replace(/[^a-z0-9]/gi, '').length !== 12) { mal.hidden = false; mal.textContent = 'El código tiene 12 letras y números.'; c.focus(); return; }
  cod = c.value; b.disabled = true; b.textContent = 'Un momento…'; const r = await pide({ admin: 'ver' }); b.disabled = false; b.textContent = 'Ingresar';
  if (r.status !== 'ok') { cod = ''; mal.hidden = false; mal.textContent = r.codigo === 'ingreso' ? 'Ese código no es válido.' : ERR[r.codigo] || 'No se pudo ingresar. Revisa tu conexión.'; return; }
  c.value = ''; D = r; forma.hidden = true; panel.hidden = false; pinta();
});
$('#fCuenta').addEventListener('submit', e => {
  e.preventDefault(); const f = e.currentTarget, l = i => $(i).value.replace(/[\s-]/g, ''), n = l('#cNum'); if (!n && !D.cuenta.hay) return di(f, 'Escribe tu número de cuenta.');
  if (n && !/^\d{10}$/.test(n)) return di(f, ERR.numero); if (n !== l('#cNum2')) return di(f, 'Los dos números no son iguales. Revísalos.');
  manda({ admin: 'cuenta', numero: n, titular: $('#cTit').value.trim() }, f, $('button[type=submit]', f), 'cuenta');
});
/* Los botones que quitan algo piden un segundo toque. */
const seguro = b => { if (b.dataset.si) { delete b.dataset.si; return true; } const t = b.textContent; b.dataset.si = 1; b.textContent = `Toca otra vez para confirmar`; setTimeout(() => { if (b.dataset.si) { delete b.dataset.si; b.textContent = t; } }, 5000); b.dataset.t = t; return false; };
$('#apaga').addEventListener('click', e => { const b = e.currentTarget; if (!seguro(b)) return; b.textContent = b.dataset.t; manda({ admin: 'cuenta', apaga: true }, $('#fCuenta'), b, 'cuenta'); });
$('#fTar').addEventListener('input', () => { di($('#fTar')); ejemplo(); });
$('#fTar').addEventListener('submit', async e => { e.preventDefault(); const f = e.currentTarget, T = leeT(); if (!buena(T)) return di(f, ERR.valores); const r = await manda({ admin: 'tarifas', valores: T }, f, $('button[type=submit]', f), 'tarifas'); if (r) try { localStorage.setItem('agilmente_tarifas', JSON.stringify(r.tarifas)); } catch (x) {} });
$('#fNuevo').addEventListener('submit', async e => { e.preventDefault(); const f = e.currentTarget, nombre = $('#nNom').value.replace(/\s+/g, ' ').trim(); if (nombre.length < 3) return di(f, ERR.nombre); const r = await manda({ admin: 'asesor', hace: 'nuevo', nombre, rol: $('#nRol').value }, f, $('button', f), 'usuarios'); if (r) { f.reset(); muestraCodigo(r.nuevo, nombre); } });
$('#usuarios').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const a = D.asesores.find(x => x.fila === Number(b.closest('li').dataset.f)); if (!seguro(b)) return; b.textContent = b.dataset.t;
  const r = await manda({ admin: 'asesor', hace: b.dataset.h, fila: a.fila, nombre: a.nombre, valor: b.dataset.v }, $('#fNuevo'), b, 'usuarios'); if (r?.nuevo) { if (r.propio) cod = r.nuevo; muestraCodigo(r.nuevo, a.nombre, r.propio); }
});
$('#ver').addEventListener('change', e => { $('#codigo').type = e.target.checked ? 'text' : 'password'; });
$('#salir').addEventListener('click', () => sale('')); addEventListener('pagehide', () => { cod = ''; }); addEventListener('pageshow', e => { if (e.persisted) sale(''); });
}
