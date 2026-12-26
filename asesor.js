/* ÁGILMENTE. Ficha para el asesor: arma el mensaje de WhatsApp con el cantón y las necesidades marcadas.
   La ubicación no sale del teléfono: el cantón se busca aquí mismo en cantones.json (límites del INEC, paquete ec-atlas, licencia MIT). */
{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const forma = $('#ficha'), canton = $('#a_canton'), boton = $('#ubicar'), dice = $('#diceCanton'), falta = $('#falta');
const INTRO = {
  social: 'Vivienda de hasta 60 m², de una planta y sin losas, por $300 + IVA. Tu asesor define el área contigo: marca lo que necesitas.',
  nuevo: 'Marca lo que necesitas. Tu asesor recibe la lista completa y te propone un proyecto y un precio.'
};
let flash = false, diseno = '', datos = null;

/* ---------- Tipo de proyecto ---------- */
const tipo = () => forma.tipo.value;
function pinta() {
  const t = tipo(); $('#intro').textContent = INTRO[t]; $$('[data-solo]').forEach(e => { e.hidden = e.dataset.solo !== t; });
  const casa = t === 'social' || !/Local comercial/.test(forma.obra.value); $('#cajaDorm').hidden = !casa; falta.hidden = true;
}
function deDireccion() {
  const [que, d] = location.hash.slice(1).split('~'); flash = que === 'flash'; forma.tipo.value = que === 'social' ? 'social' : 'nuevo'; diseno = /^d1[\w-]+$/.test(d || '') ? d : ''; $('#conDiseno').hidden = !diseno; pinta();
}
forma.addEventListener('change', e => { if (e.target.name === 'tipo') flash = false; pinta(); });

/* ---------- Cantón ---------- */
async function trae() {
  datos ||= fetch('cantones.json?v=1').then(r => { if (!r.ok) throw 0; return r.json(); }).then(T => {
    const { scale: [sx, sy], translate: [tx, ty] } = T.transform, A = T.arcs.map(a => { let x = 0, y = 0; return a.map(p => [(x += p[0]) * sx + tx, (y += p[1]) * sy + ty]); });
    const anillo = r => r.flatMap(i => i < 0 ? [...A[~i]].reverse() : A[i]), L = T.objects.c.geometries.map(g => ({ n: g.properties.n, R: (g.type === 'Polygon' ? [g.arcs] : g.arcs).flatMap(p => p.map(anillo)) }));
    $('#cantones').innerHTML = L.map(c => c.n).sort((a, b) => a.localeCompare(b, 'es')).map(n => `<option value="${n}">`).join(''); return L;
  }).catch(e => { datos = null; throw e; });
  return datos;
}
const dentro = ([x, y], R) => { let d = false; for (const r of R) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, e] = r[j]; if (b > y !== e > y && x < (c - a) * (y - b) / (e - b) + a) d = !d; } return d; };
const di = (t, mal) => { dice.textContent = t; dice.className = 'aviso' + (mal ? ' falta' : ''); };
function ubica() {
  if (!navigator.geolocation) return di('Tu navegador no comparte la ubicación. Escribe tu cantón.', true);
  const rot = $('span', boton); boton.disabled = true; rot.textContent = 'Buscando…';
  const fin = () => { boton.disabled = false; rot.textContent = 'Usar mi ubicación'; };
  navigator.geolocation.getCurrentPosition(async p => {
    try { const c = (await trae()).find(c => dentro([p.coords.longitude, p.coords.latitude], c.R)); if (c) { canton.value = c.n; falta.hidden = true; di('Es el cantón donde estás ahora. Cámbialo si tu terreno queda en otro.'); } else di('Tu ubicación queda fuera de los cantones del Ecuador. Escribe el del terreno.', true); }
    catch (e) { di('No se pudo buscar el cantón. Escríbelo.', true); } fin();
  }, e => { di(e.code === 1 ? 'No diste permiso para usar tu ubicación. Escribe tu cantón.' : 'No se encontró tu ubicación. Escribe tu cantón.', true); fin(); }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 });
}
boton.addEventListener('click', ubica);
canton.addEventListener('focus', () => trae().catch(() => {}), { once: true });
navigator.permissions?.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted' && !canton.value) ubica(); }).catch(() => {});   // si ya dio permiso antes, se llena solo

/* ---------- Mensaje ---------- */
const limpio = v => v.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim(), una = n => $$(`[name="${n}"]:checked`, forma).find(e => !e.closest('[hidden]'))?.value || '', varias = n => $$(`[name="${n}"]:checked`, forma).filter(e => !e.closest('[hidden]')).map(e => e.value).join(', ');
function mensaje() {
  const s = tipo() === 'social', a = limpio(forma.frente.value), b = limpio(forma.fondo.value), filas = [
    ['Nombre', limpio(forma.nombre.value)], ['Cantón', limpio(canton.value)], ['Obra', una('obra')], ['Terreno', !s && (a || b) ? `${a || '?'} × ${b || '?'} m` : ''], ['Plantas', una('plantas')], ['Dormitorios', una('dorm')], ['Baños', una('banos')],
    ['Ambientes', varias('amb')], ['Además necesito', varias('extra')], ['Planos', varias('planos')], ['Ya tengo', varias('tengo')], ['Servicios en el terreno', varias('serv')], ['Para cuándo', una('cuando')], ['Detalles', limpio(forma.nota.value)], ['Mi diseño', diseno ? 'https://agilmente.org/disenar.html#' + diseno : '']];
  return `Hola ÁGILMENTE, ${s ? 'quiero un asesor para una vivienda de interés social' : flash ? 'me interesan los Planos Flash en 48 horas' : 'quiero un asesor para un proyecto nuevo'}.\n\n${filas.filter(f => f[1]).map(f => `${f[0]}: ${f[1]}`).join('\n')}`;
}
forma.addEventListener('submit', e => {
  e.preventDefault(); const q = !limpio(canton.value) ? ['Escribe el cantón de tu terreno o usa tu ubicación.', canton] : tipo() === 'nuevo' && !una('obra') ? ['Marca qué quieres construir.', $('[name=obra]')] : !$('#cajaDorm').hidden && !una('dorm') ? ['Marca cuántos dormitorios necesitas.', $('[name=dorm]')] : null;
  falta.hidden = !q; if (q) { falta.textContent = q[0]; q[1].focus({ preventScroll: true }); q[1].closest('fieldset,.c').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
  const u = AGIL.wa(mensaje()), v = window.open(u, '_blank'); if (v) v.opener = null; else location.href = u;
});
addEventListener('hashchange', deDireccion); addEventListener('pageshow', pinta); deDireccion();
}
