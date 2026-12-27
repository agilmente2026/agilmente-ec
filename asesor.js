/* ÁGILMENTE. Evaluación de proyectos especiales y vivienda de interés social. El área sale del mismo motor del diseñador (plano.js); aquí solo se muestran los m².
   La ubicación no sale del teléfono: el cantón se busca aquí mismo en cantones.json (límites del INEC, paquete ec-atlas, licencia MIT). */
{
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const forma = $('#ficha'), canton = $('#a_canton'), boton = $('#ubicar'), dice = $('#diceCanton'), falta = $('#falta'), P = Plano, V = PRECIOS.VIS;
const m2 = v => v.toLocaleString('es-EC', { maximumFractionDigits: 0 }), limpio = v => v.replace(/[<>|]/g, '').replace(/\s+/g, ' ').trim(), una = n => $(`[name="${n}"]:checked`, forma)?.value || '';
const INTRO = {
  especial: 'Para obras que no entran en el diseñador. Marca lo que necesitas, mira el área estimada y empieza con el anticipo. El precio final lo acuerdas con tu asesor, según el área.',
  get social() { return `Vivienda de hasta 60 m², de una planta y sin losas, por ${PRECIOS.corto(V.precio)} + IVA. Empiezas con el 50 % y tu asesor define la casa contigo.`; }
};
const NOMBRE = { social: ['sala, comedor y cocina', 'juegos de sala, comedor y cocina'], dormitorio: ['dormitorio', 'dormitorios'], bano: ['baño', 'baños'], lavanderia: ['lavandería', 'lavanderías'], local: ['local', 'locales'], garaje: ['garaje', 'garajes'] }, TOPE = { social: 6, dormitorio: 12, bano: 12, lavanderia: 4, local: 6, garaje: 4 };
let datos = null, diseno = '', E = null, turno = 0, reloj;                 // E: { area, boceto } o { area } si la escribió la persona
const N = { social: { social: 1, dormitorio: 2, bano: 1, lavanderia: 0, local: 0, garaje: 0 }, especial: { social: 0, dormitorio: 0, bano: 0, lavanderia: 0, local: 0, garaje: 0 } };
const tipo = () => forma.tipo.value, cuenta = () => N[tipo()], escrita = () => { const v = parseFloat(forma.area.value.replace(',', '.')); return !$('#cajaArea').hidden && v >= 10 && v <= 3000 ? Math.round(v * 100) / 100 : 0; };

/* ---------- Área ---------- */
/* Reparte lo pedido por plantas: abajo lo social y los locales, arriba los dormitorios. */
function porPlantas(n, np) {
  const F = Array.from({ length: np }, () => ({})), pon = (k, t, q) => { if (q) F[k][t] = (F[k][t] || 0) + q; }, soc = n.social || 0, abajo = soc || n.local || n.garaje;
  for (let i = 0; i < soc; i++) for (const t of ['sala', 'comedor', 'cocina']) pon(soc > 2 ? i % np : 0, t, 1);
  for (const t of ['lavanderia', 'local', 'garaje']) pon(0, t, n[t]);
  for (let i = 0; i < n.dormitorio; i++) pon(np > 1 && abajo ? 1 + i % (np - 1) : i % np, 'dormitorio', 1);
  for (let i = 0; i < n.bano; i++) pon((i + (np > 1 && abajo ? 1 : 0)) % np, 'bano', 1);
  return F;
}
/* La casa más compacta que sale con esos ambientes. Prueba terrenos cada vez más grandes, en ratos cortos para no trabar la pantalla. */
function estima(n, np, listo) {
  const t = ++turno, lotes = [[1000, 2000], [1200, 2400], [1500, 3000], [2000, 3500], [2500, 4500]], F = porPlantas(n, np); let i = 0, w = null, mejor = null;
  if (F.some(f => !Object.keys(f).length)) return listo(null);
  const sigue = () => {
    if (t !== turno) return; const t0 = performance.now();
    while (performance.now() - t0 < 24) {
      if (!w) { if (i >= lotes.length || mejor && i > 1) return listo(mejor); const [a, b] = lotes[i++]; w = P.propone({ ...P.nuevo(a, b), np, co: np > 2 ? [30, 30] : [25, 25] }, F, 4); }
      let r; try { r = w.next(); } catch (e) { w = null; continue; } if (!r.done) continue; w = null;
      if (!r.value.faltan.length) for (const o of r.value.L) { const q = P.codifica(P.enPlanta(o.S, 0)), D = P.decodifica(q); if (!D) continue; const a = Math.round(P.resumen(D).area * 100) / 100; if (!mejor || a < mejor.area) mejor = { area: a, boceto: 'https://agilmente.org/disenar.html#d' + q }; }
    } setTimeout(sigue);
  }; setTimeout(sigue);
}
const caja = $('#areaEst'), muestra = (v, t = '', mal) => { $('b', caja).textContent = v; $('p', caja).textContent = t; $('p', caja).hidden = !t; caja.classList.toggle('mal', !!mal); };
function calcula() {
  clearTimeout(reloj); turno++; E = null; falta.hidden = true; const n = cuenta(), v = escrita(), so = tipo() === 'social';
  if (diseno) { const D = P.decodifica(diseno.slice(1)), a = D && Math.round(P.resumen(D).area * 100) / 100; if (so && a > V.max) return muestra(m2(a) + ' m²', 'Tu diseño pasa de 60 m². Achícalo en el diseñador para esta tarifa.', true); E = { area: a, boceto: 'https://agilmente.org/disenar.html#' + diseno }; return muestra(m2(a) + ' m²', 'Es el área del diseño que ya hiciste.'); }
  if (v) { E = { area: v }; return muestra(m2(v) + ' m²', 'Es el área que escribiste.'); }
  if (!Object.values(n).some(Boolean)) return muestra('—', 'Agrega ambientes para estimarla.');
  muestra('…'); reloj = setTimeout(() => estima(n, so ? 1 : +una('plantas') || 1, r => {
    if (!r) return muestra('—', 'Con esos ambientes no sale una distribución. Agrega ambientes o cambia las plantas.', true);
    if (r.area < 10) return muestra(m2(r.area) + ' m²', 'El área mínima es de 10 m². Agrega un ambiente.', true);
    if (so && r.area > V.max) return muestra(m2(r.area) + ' m²', 'Pasa de 60 m². Quita un ambiente o marca «Proyecto especial».', true);
    E = r; muestra(m2(r.area) + ' m²', so ? 'Tu asesor la ajusta contigo, hasta 60 m².' : 'Es una estimación. El área final la acuerdas con tu asesor.');
  }), 250);
}

/* ---------- Formulario ---------- */
function pinta() {
  const t = tipo(), n = cuenta(), so = t === 'social'; $('#intro').textContent = INTRO[t]; $$('[data-solo]').forEach(e => { e.hidden = e.dataset.solo !== t || diseno && e.matches('[data-cuenta]'); }); $$('[data-cuenta]:not([data-solo])').forEach(e => { e.hidden = !!diseno; });
  $('#cajaArea').hidden = so || !!diseno || !/Ampliación|Regularizar/.test(una('obra'));
  for (const li of $$('.cuentas li')) { const k = li.dataset.k; $('output', li).textContent = n[k]; $('[data-d="-1"]', li).disabled = n[k] <= (so && k !== 'lavanderia' ? 1 : 0); $('[data-d="1"]', li).disabled = n[k] >= (so ? { dormitorio: 3, bano: 2, lavanderia: 1 }[k] ?? 1 : TOPE[k]); }
}
const todo = () => { pinta(); calcula(); };
$('.cuentas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cuenta()[b.closest('li').dataset.k] += +b.dataset.d; todo(); });
forma.addEventListener('change', e => { if (/^(tipo|obra|plantas)$/.test(e.target.name)) todo(); });
forma.area.addEventListener('input', calcula);
function deDireccion() {
  const [que, d] = location.hash.slice(1).split('~'); forma.tipo.value = que === 'social' ? 'social' : 'especial'; diseno = /^d1[\w-]+$/.test(d || '') && P.decodifica(d.slice(1)) ? d : ''; if (!una('plantas')) forma.plantas.value = '1';
  try { const c = JSON.parse(sessionStorage.getItem('agilmente_cliente')) || {}; forma.nombre.value ||= c.nombre || ''; forma.telefono.value ||= c.telefono || ''; canton.value ||= c.canton || ''; } catch (e) {}
  todo();
}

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

/* ---------- Al pago ---------- */
const lista = () => Object.entries(cuenta()).filter(([, q]) => q).map(([k, q]) => q === 1 ? (/social|lavanderia/.test(k) ? '' : '1 ') + NOMBRE[k][0] : `${q} ${NOMBRE[k][1]}`).join(', ');
forma.addEventListener('submit', e => {
  e.preventDefault(); const so = tipo() === 'social', q = limpio(canton.value).length < 3 ? ['Escribe el cantón de tu terreno o usa tu ubicación.', canton] : !so && !una('obra') ? ['Marca qué vas a hacer.', $('[name=obra]')] : !E ? [$('b', caja).textContent === '…' ? 'Espera un momento: estamos estimando el área.' : 'Revisa los ambientes: falta el área.', $('.cuentas button:not(:disabled)') || forma.area] : limpio(forma.nombre.value).length < 3 ? ['Escribe tu nombre.', forma.nombre] : forma.telefono.value.replace(/\D/g, '').length < 7 ? ['Escribe tu WhatsApp.', forma.telefono] : !$('#autoriza').checked ? ['Marca la casilla de autorización para continuar.', $('#autoriza')] : null;
  falta.hidden = !q; if (q) { falta.textContent = q[0]; q[1].focus({ preventScroll: true }); (q[1].closest('fieldset,.c,.entiendo') || q[1]).scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); return; }
  const np = diseno ? P.decodifica(diseno.slice(1)).np : so ? 1 : +una('plantas') || 1, S = { tipo: tipo(), canton: limpio(canton.value), obra: so ? '' : una('obra'), plantas: np, ambientes: diseno ? P.lista(P.decodifica(diseno.slice(1))) : lista(), detalle: limpio(forma.nota.value), ...E };
  try { sessionStorage.setItem('agilmente_solicitud', JSON.stringify(S)); sessionStorage.setItem('agilmente_cliente', JSON.stringify({ nombre: limpio(forma.nombre.value), telefono: limpio(forma.telefono.value), canton: S.canton })); } catch (x) { falta.hidden = false; falta.textContent = 'Tu navegador no deja guardar los datos. Prueba en una ventana normal, no privada.'; return; }
  location.href = 'pago.html#solicitud';
});
addEventListener('hashchange', deDireccion); addEventListener('pageshow', e => { if (e.persisted) todo(); }); deDireccion();
}
