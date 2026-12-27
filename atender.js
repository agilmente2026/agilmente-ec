/* ÁGILMENTE. Panel del asesor. El código se escribe una vez por equipo; aquí se guarda una sesión, no el código. */
{
const $ = s => document.querySelector(s), { usd } = PRECIOS, K = 'agilmente_sesion', forma = $('#ingreso'), panel = $('#panel'), lista = $('#lista'), mal = $('#mal');
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), destino = /^#P[0-9A-F]{20}$/.test(location.hash) ? location.hash : '';
let S = null, L = []; try { S = JSON.parse(localStorage.getItem(K)); } catch (e) {}
const pide = d => AGIL.pide({ action: 'verProyecto', ...d }), avisa = t => { mal.hidden = !t; mal.textContent = t || ''; };
const GRUPOS = [['Transferencias por validar', p => p.porValidar], ['Precio por acordar', p => p.estado === 'Precio por acordar'], ['Esperan tu respuesta', p => p.estado === 'Espera al asesor'], ['En ajustes', p => p.estado === 'En ajustes'], ['Esperan al cliente', p => p.estado === 'Espera al cliente'], ['Falta el saldo', p => p.estado === 'Por pagar saldo'], ['Entregados', p => /^Entregado/.test(p.estado)], ['Pagos no validados', p => p.estado === 'Pago no validado']];
const fecha = f => f.replace(/^(\d+)-(\d+)-(\d+)/, '$3/$2/$1'), que = p => p.planos === 'articulo' ? 'Artículo' : p.planos === 'evaluacion' ? 'Evaluación' : p.social ? 'Interés social' : 'Planos';
function entra() { S = null; try { localStorage.removeItem(K); } catch (e) {} panel.hidden = true; forma.hidden = false; }
function pinta() {
  const b = $('#busca').value.trim().toLowerCase(), V = L.filter(p => !b || `${p.cliente} ${p.canton} ${p.codigo} ${que(p)}`.toLowerCase().includes(b)), ya = new Set();
  lista.innerHTML = GRUPOS.map(([t, f], i) => { const G = V.filter(p => !ya.has(p) && f(p)); G.forEach(p => ya.add(p)); return !G.length ? '' : `<section><h2>${t} <span>${G.length}</span></h2><ul class="at-lista">${G.map(p => `<li${i === 0 ? ' class="ya"' : ''}><a href="proyecto.html#${p.codigo.replace(/\W/g, '')}"><b>${esc(p.cliente)}</b><span>${p.porValidar ? usd(p.porValidar.valor) : p.estado === 'Por pagar saldo' ? `Debe ${usd(p.saldo)}` : ''}</span><small>${que(p)}${p.area ? `, ${Math.round(p.area)} m²` : ''}${p.canton ? `. ${esc(p.canton)}` : ''}. ${p.porValidar ? `Comprobante del ${esc(fecha(p.porValidar.subido))}` : esc(fecha(p.creado.slice(0, 10)))}</small></a></li>`).join('')}</ul></section>`; }).join('') || `<p>${b ? 'Ningún proyecto coincide.' : 'Todavía no hay proyectos.'}</p>`;
}
async function carga() {
  const o = $('#otra'); o.disabled = true; o.textContent = 'Actualizando…'; const r = await pide({ atender: 'lista', token: S.token }); o.disabled = false; o.textContent = 'Actualizar';
  if (r.codigo === 'sesion') { entra(); return avisa('Tu código cambió o tu acceso está suspendido. Ingresa otra vez.'); }
  if (r.status !== 'ok') { if (!L.length) lista.innerHTML = '<p>No se pudo cargar la lista. Revisa tu conexión y toca «Actualizar».</p>'; return; }
  L = r.proyectos; $('#hola').textContent = `Hola, ${r.nombre}. Las transferencias se validan en ${r.plazo} días; después se borran solas.`; pinta();
}
function abre() { forma.hidden = true; panel.hidden = false; lista.innerHTML = '<p>Cargando tus proyectos…</p>'; carga(); }
forma.addEventListener('submit', async e => {
  e.preventDefault(); avisa(''); const c = $('#codigo'), bt = forma.querySelector('button'); if (c.value.replace(/[^a-z0-9]/gi, '').length !== 12) { avisa('El código tiene 12 letras y números.'); c.focus(); return; }
  bt.disabled = true; bt.textContent = 'Un momento…'; const r = await pide({ atender: 'entrar', ingreso: c.value }); bt.disabled = false; bt.textContent = 'Ingresar';
  if (r.status !== 'ok') return avisa(r.codigo === 'ingreso' ? 'Ese código no es válido.' : r.codigo === 'espera' ? 'Hubo muchos intentos. Prueba en 10 minutos.' : 'No se pudo ingresar. Revisa tu conexión.');
  S = { token: r.token, nombre: r.nombre }; c.value = ''; try { localStorage.setItem(K, JSON.stringify(S)); } catch (x) { return avisa('Este navegador no guarda la sesión. Usa una ventana normal, no privada.'); }
  if (destino) location.href = 'proyecto.html' + destino; else abre();
});
$('#ver').addEventListener('change', e => { $('#codigo').type = e.target.checked ? 'text' : 'password'; });
$('#busca').addEventListener('input', pinta); $('#otra').addEventListener('click', carga); $('#salir').addEventListener('click', () => { entra(); avisa(''); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && !panel.hidden) carga(); });
addEventListener('DOMContentLoaded', () => { if (S?.token) { if (destino) location.replace('proyecto.html' + destino); else abre(); } else entra(); });
}
