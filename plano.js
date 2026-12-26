/* ÁGILMENTE. Motor del diseñador de casas: geometría y dibujo, sin tocar la pantalla.
   Todo va en centímetros. El lote se mira desde arriba, con la vía abajo.
   Los cuartos se miden entre ejes de pared, desde la esquina posterior izquierda de la zona edificable. */
const Plano = (() => {
let ME = 15, MI = 15, MURO = 15, CA = 25, CB = 25, KP = 105;     // del diseño activo: pared exterior, interior y la mayor; lados de la columna; pasillo entre ejes
let ES = { t: 'U', an: 110, de: 110, hu: 30 }, AL = [280, 280, 280], NP = 1, TOP = false;   // escalera, altura de cada piso, número de plantas y si se mira la última
function usa(S) {
  [ME, MI] = S.pa; MURO = Math.max(ME, MI); [CA, CB] = S.co; KP = 90 + MURO; ES = S.es; AL = S.al; NP = S.np; TOP = S.np > 1 && S.k === S.np - 1;
  const m = medidaEsc(), T = TIPOS.escalera; T.ide = [m.L + MURO, m.A + MURO]; T.area = m.L * m.A / 1e4; T.min = Math.min(m.L, m.A);
}
const EJE = [['x', 'w', 'y', 'h'], ['y', 'h', 'x', 'w']];
const suma = (a, f) => a.reduce((s, v) => s + f(v), 0), topa = (v, a, b) => Math.max(a, Math.min(b, v)), cinco = v => Math.round(v / 5) * 5;

/* min: lado mínimo libre. Dormitorio, baños, cocina, sala y comedor salen de los lineamientos del MIDUVI (2024).
   area: área cómoda en m². luz: cuánto pesa quedarse sin ventana. */
const TIPOS = {
  sala:       { c: 's', n: 'Sala', fr: 6, min: 270, area: 14, prop: 1.6, cre: 4, luz: 6, v: 200, ide: [390, 390] },
  salacomedor:{ c: 'u', n: 'Sala comedor', fr: 6, s: 'Sala com.', min: 270, area: 17.5, prop: 2, cre: 4, luz: 7, v: 200, ide: [390, 480] },
  comedor:    { c: 'c', n: 'Comedor', min: 270, area: 9.6, prop: 1.6, cre: 2, luz: 1, v: 150, ide: [315, 330] },
  cocina:     { c: 'k', n: 'Cocina', min: 150, area: 7.2, prop: 2.1, cre: 1.6, luz: 4.5, v: 120, ide: [255, 315] },
  dormitorio: { c: 'd', n: 'Dormitorio', s: 'Dorm.', min: 220, area: 10, prop: 1.55, cre: 3, luz: 14, v: 150, p: 90, ide: [315, 330] },
  bano:       { c: 'b', n: 'Baño', min: 120, area: 3.4, prop: 2.4, cre: .5, luz: .8, v: 60, p: 70, ide: [150, 240] },
  medio:      { c: 'm', n: 'Medio baño', s: '½ baño', min: 90, area: 1.7, prop: 2.2, cre: .3, luz: .3, v: 50, p: 70, ide: [110, 165] },
  lavanderia: { c: 'l', n: 'Lavandería', s: 'Lavand.', min: 130, area: 3.9, prop: 2.5, cre: .6, luz: 3, v: 80, p: 80, ide: [165, 240] },
  pasillo:    { c: 'p', n: 'Pasillo', min: 90, area: 3, prop: 9, cre: 1, luz: 0, v: 0, p: 90, ide: [105, 300] },
  estudio:    { c: 'e', n: 'Estudio', min: 200, area: 7.4, prop: 1.6, cre: 1.5, luz: 6, v: 120, p: 80, ide: [270, 285] },
  escalera:   { c: 'z', n: 'Escalera', min: 90, area: 6, prop: 4.8, cre: .2, luz: 0, v: 0, ide: [315, 215] },
  bodega:     { c: 'q', n: 'Bodega', min: 100, area: 2.8, prop: 2.2, cre: .4, luz: 0, v: 0, p: 80, ide: [165, 195] },
  garaje:     { c: 'g', baja: 1, n: 'Garaje', fr: 14, hondo: 480, min: 250, area: 15.8, prop: 2.3, cre: .3, luz: 0, v: 0, p: 80, ide: [315, 565] },
  local:      { c: 't', baja: 1, n: 'Local comercial', fr: 14, s: 'Local', min: 250, area: 15, prop: 1.9, cre: 1, luz: 0, v: 0, p: 90, ide: [390, 420] },
  recibidor:  { c: 'h', baja: 1, n: 'Recibidor', s: 'Recib.', fr: 14, min: 120, area: 4, prop: 2.2, cre: .4, luz: 0, v: 50, ide: [180, 225] },   // hall de ingreso: solo en la fachada de adelante
  porche:     { c: 'o', baja: 1, n: 'Porche', fr: 14, min: 100, area: 4.6, prop: 4, cre: .3, luz: 0, v: 0, abierto: 1, ide: [390, 165] },
  estar:      { c: 'r', n: 'Sala de estar', s: 'Estar', min: 230, area: 8.5, prop: 1.9, cre: 2, luz: 4, v: 180, ide: [300, 315] },
  vestidor:   { c: 'w', n: 'Walk-in closet', s: 'Walk-in', min: 120, area: 3.4, prop: 2.4, cre: .4, luz: 0, v: 0, p: 80, ide: [165, 225] },
  balcon:     { c: 'n', n: 'Balcón', min: 80, area: 3.6, prop: 6, cre: .2, luz: 12, v: 0, p: 160, abierto: 1, alta: 1, ide: [315, 115] },
  terraza:    { c: 'x', n: 'Terraza', min: 185, area: 13, prop: 2.6, cre: 3, luz: 9, v: 0, p: 160, abierto: 1, cielo: 1, alta: 1, ide: [390, 330] },
  patio:      { c: 'i', baja: 1, n: 'Patio', min: 185, area: 6, prop: 2.2, cre: .5, luz: 0, v: 0, p: 90, abierto: 1, cielo: 1, ide: [300, 300] }
};
/* Dormitorio con su baño, su walk-in closet o los dos: el reparto lo trata como un solo bloque y al final se divide. No salen al recorrer TIPOS. */
const SUITE = { suiteb: ['bano'], suitew: ['vestidor'], suite: ['vestidor', 'bano'], suitei: ['banow'], suitej: ['banow'] };   // suitei: al walk-in se entra desde el baño (los dos con la marca wi en el walk-in). Si no hay ancho, banow: todo en un solo ambiente, que en la casa es un baño con la marca wi. suitej: solo de esa última manera
Object.defineProperty(TIPOS, 'banow', { value: { ...TIPOS.bano, min: 150, area: 7, prop: 2.6, ide: [175, 260] } });
Object.entries(SUITE).forEach(([k, L], i) => Object.defineProperty(TIPOS, k, { value: { ...TIPOS.dormitorio, c: String(i + 1), su: k, min: 235, prop: 3, area: k === 'suitei' ? TIPOS.dormitorio.area + 9.2 : L.reduce((a, t) => a + TIPOS[t].area + 1.2, TIPOS.dormitorio.area) } }));
const LETRA = Object.fromEntries([...Object.entries(TIPOS), ...Object.keys(SUITE).map(k => [k, TIPOS[k]])].map(([k, t]) => [t.c, k]));

/* ---------- Terreno ---------- */
const LADOS = { f: 'Frente', p: 'Atrás', i: 'Izquierda', d: 'Derecha' };
const nuevo = (a = 1000, b = 2000) => ({ a, b, l: { f: { t: 'v', r: 300 }, p: { t: 'l', r: 200 }, i: { t: 'a', r: 0 }, d: { t: 'l', r: 200 } }, np: 1, vo: { f: 100, p: 0, i: 0, d: 0 }, pa: [15, 15], co: [25, 25], es: { t: 'U', an: 110, de: 110, hu: 30 }, al: [280, 280, 280], k: 0, pl: [[]], c: [], n: 1 });
/* Un diseño tiene hasta tres plantas. S.c es la planta activa (S.k); las demás están en S.pl. */
const plantas = S => Array.from({ length: S.np }, (_, i) => i === S.k ? S.c : S.pl[i] || []);
const enPlanta = (S, k) => ({ ...S, pl: plantas(S), k, c: k === S.k ? S.c : S.pl[k] || [] });
const volado = (S, k) => S.l[k].t === 'a' ? 0 : S.l[k].t === 'v' ? S.vo[k] : Math.min(S.vo[k], S.l[k].r);       // cuánto puede salir la planta alta sobre ese lado
/* x,y: origen en el lote. W,H: zona edificable entre ejes de pared. X0..Y1: hasta dónde llega esta planta, con volados. g: paredes de las otras plantas, para alinear. */
function zona(S) {
  usa(S); const z = { x: S.l.i.r + ME / 2, y: S.l.p.r + ME / 2, W: S.a - S.l.i.r - S.l.d.r - ME, H: S.b - S.l.p.r - S.l.f.r - ME, X0: 0, Y0: 0, g: { x: [], y: [] } }; z.X1 = z.W; z.Y1 = z.H;
  const F = S.k && marco(S.pl[0]); if (F) { z.X0 = F.x - volado(S, 'i'); z.X1 = F.x + F.w + volado(S, 'd'); z.Y0 = F.y - volado(S, 'p'); z.Y1 = F.y + F.h + volado(S, 'f'); }
  if (S.np > 1) { const X = new Set(), Y = new Set(); plantas(S).forEach((C, i) => { if (i !== S.k) for (const r of C) { X.add(r.x).add(r.x + r.w); Y.add(r.y).add(r.y + r.h); } }); z.g = { x: [...X], y: [...Y] }; }
  return z;
}
const aire = l => l.t === 'v' ? 9999 : l.r;                    // aire libre delante de una pared que da a ese lado

/* ---------- Cuartos: choques, imán y paredes compartidas ---------- */
const pisa = (r, q) => r.x < q.x + q.w && q.x < r.x + r.w && r.y < q.y + q.h && q.y < r.y + r.h;
const choca = (r, q) => { const A = partes(r), B = partes(q); return A || B ? (A || [r]).some(a => (B || [q]).some(b => pisa(a, b))) : pisa(r, q); };
/* La escalera en L ocupa solo sus dos tramos: la esquina de adentro queda libre en todas las plantas. En la última, además, la losa tapa los primeros escalones, donde ya hay 2,20 m libres debajo.
   partes: los rectángulos que de verdad ocupa; null si ocupa todo su cuadro. S.es.lb está puesto cuando el diseño ya tiene esa esquina abierta. */
const PASO_ALTO = 220, _pz = new Map();
function piezasL(r) {                                          // en medidas de la casa: tramo de arranque, tramo de llegada, esquina libre y, en la última planta, lo que tapa la losa
  const k = [r.w, r.h, ES.g, ES.an, ES.hu, ES.tr, AL.join(), NP, MURO, TOP].join('/'); let q = _pz.get(k);
  if (!q) {
    const G = ES.g % 4, vol = ES.g > 3, gi = G % 2, L = gi ? r.h : r.w, A = gi ? r.w : r.h, th = ES.an + MURO, E = escalera({ x: 0, y: 0, w: r.w - MURO, h: r.h - MURO }, ES.g, Math.max(0, NP - 2)), n = Math.min(E.T[0].n - 1, Math.floor((AL[Math.max(0, NP - 2)] - 15 - PASO_ALTO) / E.h + .001)), c0 = TOP && n > 0 ? cinco(E.T[0].x + n * ES.hu - 2) : 0, corte = c0 >= 60 ? c0 : 0;
    const m = (u, v) => { const w = vol ? A - v : v; return G === 0 ? [u, w] : G === 1 ? [A - w, u] : G === 2 ? [L - u, A - w] : [w, L - u]; }, caja = (u0, v0, u1, v1) => { const [a, b] = m(u0, v0), [c, d] = m(u1, v1); return { x: Math.min(a, c), y: Math.min(b, d), w: Math.abs(a - c), h: Math.abs(b - d) }; };
    q = { ocupa: [caja(corte, A - th, L, A), caja(L - th, 0, L, A - th)], libre: [caja(0, 0, L - th, A - th), ...(corte ? [caja(0, A - th, corte, A)] : [])], tapa: corte ? n : 0, bien: L - th >= 60 && A - th >= 60 && E.cabe >= E.N && E.ancho };
    if (_pz.size > 400) _pz.clear(); _pz.set(k, q);
  }
  const en = b => ({ ...b, x: b.x + r.x, y: b.y + r.y }); return { ...q, ocupa: q.ocupa.map(en), libre: q.libre.map(en) };
}
/* Un ambiente puede tener extensiones (r.al): rectángulos que se le suman sin pared en medio. x,y,w,h es su parte principal. */
const trozos = r => r.al ? [{ x: r.x, y: r.y, w: r.w, h: r.h }, ...r.al] : [r];
const enL = r => r.t === 'escalera' && ES.lb && ES.t === 'L' && ES.g != null;
const partes = r => enL(r) ? piezasL(r).ocupa : r.al ? trozos(r) : null;
const celdas = C => C.flatMap(r => { const P = partes(r); return P ? P.map(b => ({ ...b, id: r.id, t: r.t })) : [r]; });
const contiene = (r, p) => (partes(r) || [r]).some(b => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h), area_ = r => suma(partes(r) || [r], b => b.w * b.h);
const firmaL = S => { const E = plantas(S)[0]?.find(r => r.t === 'escalera'); return E ? [E.x, E.y, E.w, E.h, S.es.g, S.es.an, S.es.hu, S.es.tr, S.al.slice(0, S.np - 1), S.np, S.pa].join() : ''; };
const extra = r => r.ex && r.t === 'pasillo';
/* Cierra la esquina: la escalera vuelve a ocupar todo su cuadro mientras se mueve, se gira o se reparte la planta. */
const cierraL = S => { if (!S.es.lb) return S; const pl = plantas(S).map(C => C.filter(r => !extra(r))); return { ...S, es: { ...S.es, lb: undefined }, pl, c: pl[S.k] }; };
const debeL = S => S.np > 1 && S.es.t === 'L' && plantas(S).every(C => C.some(r => r.t === 'escalera')) && S.es.lb !== firmaL(S);
function vacios(C, R) {                                        // rectángulos libres dentro de R, de mayor a menor
  const o = []; let L = C.filter(q => pisa(q, R)); const X = () => [...new Set([R.x, R.x + R.w, ...L.flatMap(q => [q.x, q.x + q.w])])].filter(v => v >= R.x && v <= R.x + R.w).sort((a, b) => a - b), Y = () => [...new Set([R.y, R.y + R.h, ...L.flatMap(q => [q.y, q.y + q.h])])].filter(v => v >= R.y && v <= R.y + R.h).sort((a, b) => a - b);
  for (let v = 0; v < 4; v++) { let g = null; const x = X(), y = Y(); for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) for (let k = 0; k < y.length; k++) for (let l = k + 1; l < y.length; l++) { const u = { x: x[i], y: y[k], w: x[j] - x[i], h: y[l] - y[k] }; if (u.w < 60 || u.h < 60 || g && u.w * u.h <= g.w * g.h || L.some(q => pisa(q, u))) continue; g = u; } if (!g) break; o.push(g); L = [...L, g]; } return o;
}
/* Abre la esquina: lo que la escalera no ocupa pasa a ser hall arriba y extensión de la sala, el comedor o el pasillo abajo. Después se trata como cualquier ambiente. */
function abreL(S0, gira_) {                                     // gira_: si así no queda paso, puede voltear la escalera
  const D = abre_(S0); if (!D.es.lb) return D; const C = cierraL(S0), cuenta_ = S => { let n = 0; for (let k = 0; k < S.np; k++) { const T = enPlanta(S, k), V = vanos(T); n += sinPaso(T, V).length + suma([...V.esc.values()], E => E.faltan * 2); } return n; }, n0 = cuenta_(C), sola = S => plantas(S).some((c, k) => { const N = nombres(enPlanta(S, k)); return c.some(r => extra(r) && N[r.id].n === 'Espacio libre'); }); if (cuenta_(D) <= n0 && !(gira_ && sola(D))) { usa(D); return D; }
  if (gira_) {                                                 // la vuelta que deja paso en todas las plantas, la esquina unida al hall y menos cosas movidas
    let m = null; for (let g = 0; g < 8; g++) for (const limpia of [0, 1]) { const A = abre_({ ...C, es: { ...C.es, g } }), Q = limpia ? despeja(A) : A; if (!Q?.es.lb || cuenta_(Q) > n0) continue; let n = limpia * 2 + (g === D.es.g ? 0 : .5); for (let k = 0; k < Q.np; k++) { const N = nombres(enPlanta(Q, k)); n += males(Q, k) * 4 + suma(plantas(Q)[k].filter(r => extra(r) && N[r.id]?.n === 'Espacio libre'), () => 5); } if (!m || n < m.n) m = { n, Q }; }
    if (m) { usa(m.Q); return m.Q; }
  }
  if (encimados(C)) { usa(D); return D; } usa(C); return C;    // si abrirla deja algo sin paso, se queda como estaba
}
/* Deja paso delante de cada boca de la escalera: corre la pared del cuarto que la tapa. null si alguno queda muy chico. */
function despeja(S) {
  if (!S.es.lb) return null; const l = ladosEsc(S.es.g); let N = S;
  for (let k = 0; k < S.np; k++) {
    const D = enPlanta(N, k), z = zona(D), E = D.c.find(r => r.t === 'escalera'); for (const s of [...(k < S.np - 1 ? [l.entra] : []), ...(k ? [l.sale] : [])]) {
      if (Math.max(0, ...D.c.filter(q => CIRCULA[q.t] >= 1 && q !== E).map(q => juntoA(E, s, q))) >= 90) continue; const b = partes(E).find(b => [b.y === E.y, b.x + b.w === E.x + E.w, b.y + b.h === E.y + E.h, b.x === E.x][s] && Math.abs((s % 2 ? b.h : b.w) - S.es.an - MURO) < 1); if (!b) return null;
      const H0 = [{ x: b.x, y: E.y - KP, w: b.w, h: KP }, { x: E.x + E.w, y: b.y, w: KP, h: b.h }, { x: b.x, y: E.y + E.h, w: b.w, h: KP }, { x: E.x - KP, y: b.y, w: KP, h: b.h }][s], [o, t] = s % 2 ? ['y', 'h'] : ['x', 'w'], F = marco(D.c), tocan = D.c.filter(r => r !== E && pisa(r, H0)); let g = null;
      for (const a of new Set([H0[o], ...tocan.map(r => r[o])])) for (const c of new Set([H0[o] + H0[t], ...tocan.map(r => r[o] + r[t])])) {   // el paso puede alargarse hasta donde empieza el hall
        if (a > H0[o] || c < H0[o] + H0[t]) continue; const H = { ...H0, [o]: a, [t]: c - a }; if (!dentro(H, { X0: F.x, Y0: F.y, X1: F.x + F.w, Y1: F.y + F.h }) || D.c.some(r => LIBRE.test(r.t) && choca(r, H)) || !D.c.some(r => r !== E && LIBRE.test(r.t) && !extra(r) && contacto(r, H) >= 85)) continue;
        const C = []; let mal = false; for (const r of D.c) { if (!choca(r, H)) { C.push(r); continue; } const v = recorta(r, H); if (!v) { mal = true; break; } C.push({ ...v, m: 0, o: undefined, f: undefined }); } if (!mal && (!g || c - a < g.H[t])) g = { H, C };
      }
      if (!g) return null; D.c = funde([...g.C, { id: D.n, t: 'pasillo', ...g.H }]); D.n++;
    }
    N = enPlanta({ ...D, pl: plantas(D) }, S.k);
  }
  return N;
}
function abre_(...a) { return conAlas(abre_$, a); }
function abre_$(S0) {
  let S = cierraL(S0); if (S.np < 2 || S.es.t !== 'L') return S; const B = enPlanta(S, 0), E = B.c.find(r => r.t === 'escalera'); if (!E || !plantas(S).every(C => C.some(r => r.t === 'escalera' && r.x === E.x && r.y === E.y && r.w === E.w && r.h === E.h))) return S;
  usa(B); const g = S.es.g ?? orienta(B, E); S = { ...S, es: { ...S.es, g } }; usa(S); if (!piezasL(E).bien) return S0.es.g == null ? cierraL(S0) : S; S.es.lb = firmaL(S); let n = S.n; const ju = [...(S.ju || [])];
  const pl = plantas(S).map((C, k) => {
    usa(enPlanta(S, k)); const e = C.find(r => r.t === 'escalera'), N = []; for (const R of piezasL(e).libre) for (const v of vacios(celdas([...C, ...N]), R)) N.push({ id: n++, t: 'pasillo', ...v, ex: 1 });
    for (const v of N) for (const t of ['sala', 'salacomedor', 'estar', 'comedor']) { const q = C.filter(r => r.t === t && contacto(r, v) >= 70).sort((a, b) => contacto(b, v) - contacto(a, v))[0]; if (!q || k && t !== 'estar') continue; if (!k) v.nn = 1; ju.push([v.id, q.id, 1]); break; }
    return [...C, ...N];
  });
  const D = { ...S, pl, c: pl[S.k], n, ...(ju.length ? { ju } : {}) }; usa(D); return D;
}
/* Hace algo con la escalera cerrada y la vuelve a abrir. f devuelve un diseño o { S }. */
const encimados = S => { for (let k = 0; k < S.np; k++) { const D = enPlanta(S, k); usa(D); const E = D.c.find(r => r.t === 'escalera'); if (E && D.c.some(q => q !== E && choca(q, E))) return true; } usa(S); return false; };
/* Si algo quedó sobre un tramo de la escalera: arregla recorta esos cuartos; si no, se deja como estaba. */
function conL(S, f, arregla) {
  if (!S.es.lb) return f(S); const C = cierraL(S), r = f(C); if (!r) return r; if (r === C || r.S === C) return r === C ? S : { ...r, S };
  let D = r.S || r; if (!D.c) return r; D = abreL(D); if (encimados(D)) { if (!arregla) return r.S ? { ...r, S } : arregla === null ? S : null; for (let k = 0; k < D.np; k++) { const T = enPlanta(D, k); usa(T); const E = T.c.find(q => q.t === 'escalera'); if (T.c.some(q => q !== E && choca(q, E))) D = enPlanta({ ...abreSitio(T, E).S }, r.S ? r.S.k : r.k); } D = abreL(D); }
  return r.S ? { ...r, S: D } : D;
}
const dentro = (r, z) => r.x >= z.X0 && r.y >= z.Y0 && r.x + r.w <= z.X1 && r.y + r.h <= z.Y1;
function rendija(r, q) {                                       // separación inútil: dos paredes a menos de 45 cm
  for (const [p, s, o, t] of EJE) if (r[o] < q[o] + q[t] && q[o] < r[o] + r[t]) { const g = Math.max(q[p] - r[p] - r[s], r[p] - q[p] - q[s]); if (g > 0 && g < 45) return true; }
  return false;
}
/* Lugar válido más cercano a donde se suelta el cuarto. Prefiere alinearse con las paredes que ya existen. */
function lugar(C, z, r, x, y, tope = Infinity) {
  const O = celdas(C.filter(q => q.id !== r.id)), can = [];
  for (const [p, s] of EJE) {
    const a = p === 'x' ? z.X0 : z.Y0, b = (p === 'x' ? z.X1 : z.Y1) - r[s], v = p === 'x' ? x : y; if (b < a) return null; const m = new Map([[topa(cinco(v), a, b), 0], [a, 1], [b, 1]]), pon = c => { if (c >= a && c <= b) m.set(c, 1); };
    for (const q of O) { pon(q[p] - r[s]); pon(q[p] + q[s]); pon(q[p]); pon(q[p] + q[s] - r[s]); } for (const c of z.g[p]) { pon(c); pon(c - r[s]); }
    can.push([...m].map(([c, i]) => [c, Math.abs(c - v), i]));
  }
  let g = null;
  for (const [cx, dx, ix] of can[0]) for (const [cy, dy, iy] of can[1]) {
    const n = Math.hypot(dx, dy) - (ix && dx < 45 ? 22 : 0) - (iy && dy < 45 ? 22 : 0);
    if (n > tope || (g && n >= g.n)) continue;
    const t = { ...r, x: cx, y: cy }; if (O.some(q => choca(t, q) || rendija(t, q))) continue;
    g = { x: cx, y: cy, n };
  }
  return g;
}
const chico = t => TIPOS[t].min < 200 ? KP : 165;               // tamaño por debajo del cual ya no se deja reducir (entre ejes): donde aún entra una puerta
/* Lo más que se puede reducir un cuarto en una dirección. La escalera conserva siempre lo que piden sus tramos. */
function minimo(S, q, s) { if (extra(q)) return 0; if (q.t !== 'escalera') return Math.min(q[s], chico(q.t)); return Math.min(q[s], pide(S, q, s)); }
const pide = (S, q, s) => { const m = medidaEsc(), g = orienta(S, q) % 2; return ((s === 'w') === !g ? m.L : m.A) + MURO; };   // lo que ocupa la escalera, entre ejes
/* La pared que se arrastra mueve a todos los cuartos que la comparten. lado 0: borde menor; 1: borde mayor. */
function pared(C, r, e, lado) {
  const [p, s, o, t] = EJE[e], c = lado ? r[p] + r[s] : r[p], G = [new Set(), new Set()]; G[lado ? 0 : 1].add(r);
  for (let sigue = true; sigue;) {
    sigue = false;
    const orilla = (q, k) => { const P = enL(q) && partes(q); return P ? P.filter(b => (k ? b[p] : b[p] + b[s]) === c) : [q]; };
    for (const q of C) for (const k of [0, 1]) if ((k ? q[p] : q[p] + q[s]) === c && !G[k].has(q))
      for (const v of G[1 - k]) if (orilla(v, 1 - k).some(v => orilla(q, k).some(q => v[o] < q[o] + q[t] && q[o] < v[o] + v[t]))) { G[k].add(q); sigue = true; break; }
  }
  return { c, menor: [...G[0]], mayor: [...G[1]] };            // menor: cuartos antes de la pared; mayor: después
}
function muevePared(...a) { return conAlas(muevePared$, a); }
function muevePared$(S, id, e, lado, c, exacto) {
  if (!exacto) { const r0 = S.c.find(q => q.id === id), [p, s] = EJE[e], c0 = lado ? r0[p] + r0[s] : r0[p]; if (Math.abs(c - c0) > 40 && (c > c0) === !!lado) for (const D of remates(S, id)) { const r = D.c.find(q => q.id === id), c1 = lado ? r[p] + r[s] : r[p]; if (Math.abs(c1 - c0) > 1 && Math.abs(c - c0) > Math.abs(c1 - c0) / 2) return D; } }   // jalada hasta pasar la mitad del pasillo, se queda con su punta
  const z = zona(S), C = S.c, r = C.find(q => q.id === id), [p, s, o, t] = EJE[e], G = pared(C, r, e, lado), en = new Set([...G.menor, ...G.mayor]);
  const E = S.np > 1 && [...en].find(q => q.t === 'escalera'), suya = E && E.id === id, A0 = Math.max(e ? z.Y0 : z.X0, suya ? 0 : -1e9), B0 = Math.min(e ? z.Y1 : z.X1, suya ? (e ? z.H : z.W) : 1e9); let a = A0, b = B0;
  for (const q of G.menor) a = Math.max(a, q[p] + minimo(S, q, s)); for (const q of G.mayor) b = Math.min(b, q[p] + q[s] - minimo(S, q, s));
  const tapa = (u, v) => u[o] < v[o] + v[t] && v[o] < u[o] + u[t];
  for (const q0 of C) if (!en.has(q0)) for (const q of partes(q0) || [q0]) {
    if (q[p] >= G.c && G.menor.some(m => tapa(m, q))) b = Math.min(b, q[p]);
    if (q[p] + q[s] <= G.c && G.mayor.some(m => tapa(m, q))) a = Math.max(a, q[p] + q[s]);
  }
  if (a > b) return S;
  let d = topa(exacto ? Math.round(c * 2) / 2 : cinco(c), a, b); const imanes = exacto ? [] : [a, b, A0, B0, ...z.g[p], ...(S.e ? (e ? S.e.Y : S.e.X).map(q => q.c) : [])];
  if (!exacto) for (const q of C) if (!en.has(q)) imanes.push(q[p], q[p] + q[s]);
  for (const m of imanes) if (m >= a && m <= b && Math.abs(m - c) <= 14 && Math.abs(m - c) <= Math.abs(d - c) + 9) d = m;
  for (const [L, sg] of [[G.menor, 1], [G.mayor, -1]]) for (const q of L) if (extra(q)) { const queda = q[s] + sg * (d - G.c); if (queda > 0 && queda < 60) { const c1 = G.c - sg * q[s]; d = c1 >= a && c1 <= b ? c1 : G.c + sg * (60 - q[s]); } }   // la esquina libre se cede entera, sin dejar rendijas
  let v = d - G.c, fija = false; if (!v) return S;
  if (E && !suya && (G.menor.includes(E) ? v > 0 : v < 0)) {   // la escalera no se estira: hasta HOLGURA queda más amplia; de ahí en adelante, lo que sobra es pasillo
    const sg = Math.sign(v), hasta = Math.max(0, Math.min(pide(S, E, s) + HOLGURA - E[s], sg > 0 ? (e ? z.H : z.W) - G.c : G.c)), otros = (sg > 0 ? G.mayor : G.menor).some(q => tapa(q, E));
    if (Math.abs(v) > hasta) {
      const paso = sg > 0 ? b - G.c : G.c - a, junto = C.some(q => q !== E && LIBRE.test(q.t) && tapa({ [o]: E[o] - 1, [t]: E[t] + 2 }, q) && (en.has(q) || (q[p] < Math.max(G.c, d) && Math.min(G.c, d) < q[p] + q[s])));
      if (otros ? junto && paso >= KP && Math.abs(v) >= (hasta + KP) / 2 : Math.abs(v) >= 45) { fija = true; if (otros && Math.abs(v) < KP) v = sg * KP; } else v = sg * hasta;
    }
    if (!v) return S;
  }
  const N = { ...S, c: C.map(q => fija && q === E ? q : G.menor.includes(q) ? { ...q, [s]: q[s] + v } : G.mayor.includes(q) ? { ...q, [p]: q[p] + v, [s]: q[s] - v } : q) }; if (N.c.some(q => q[s] <= 0)) { const M = { ...N, c: N.c.filter(q => q[s] > 0) }; return M.c.some(q => extra(q) && (q.w < 60 || q.h < 60)) || M.c.some((u, i) => M.c.some((q, j) => j > i && choca(u, q))) ? S : M; }
  if (N.c.some(q => extra(q) && (q.w < 60 || q.h < 60)) || N.c.some((u, i) => en.has(C[i]) && N.c.some(q => q !== u && choca(u, q)))) return S;
  if (fija) { const H = { id: N.n, t: 'pasillo', [p]: Math.min(G.c, G.c + v), [s]: Math.abs(v), [o]: E[o], [t]: E[t] }; if (Math.abs(v) >= KP && !N.c.some(q => choca(q, H)) && N.c.some(q => q !== E && LIBRE.test(q.t) && q.t !== 'escalera' && contacto(q, H) >= 88)) return { ...N, c: funde([...N.c, H]), n: N.n + 1 }; }
  return N;
}
const HOLGURA = 60;
/* ¿La pared se detuvo por la escalera? Para explicarlo mientras se arrastra. */
function topaEscalera(S, id, e, lado, D, c) {
  zona(S); const [p, s] = EJE[e], de = T => { const r = T.c.find(q => q.id === id); return lado ? r[p] + r[s] : r[p]; }, v = de(D), G = pared(S.c, S.c.find(q => q.id === id), e, lado), E = (c < v ? G.menor : G.mayor).find(q => q.t === 'escalera'); if (!E || Math.abs(c - v) < 30) return false;
  const n = D.c.find(q => q.id === E.id); return n[s] - minimo(D, n, s) < 1;
}
/* Cambia una medida desde el panel: empuja la pared que tenga espacio. */
function mide(...a) { return conAlas(mide$, a); }
function mide$(S, id, e, medida) {
  zona(S); const r = S.c.find(q => q.id === id), [p, s] = EJE[e], d = Math.max(chico(r.t) - r[s], medida - interiores(S.c).get(id)[s]); if (Math.abs(d) < .25) return S;
  let m = S, f = Math.abs(d);
  for (const k of [1, 0]) { const N = muevePared(S, id, e, k, k ? r[p] + r[s] + d : r[p] - d, true), q = N.c.find(u => u.id === id), g = Math.abs(r[s] + d - q[s]); if (g < f - .01) { f = g; m = N; } }
  return m;
}
/* Medidas por dentro de cada cuarto: descuenta media pared exterior o interior según el lado. */
function interiores(C, T = tramos(C)) {
  const ab = Object.fromEntries(C.map(r => [r.id, !!TIPOS[r.t].abierto])), m = new Map(C.map(r => [r.id, { i: MI / 2, d: MI / 2, n: MI / 2, s: MI / 2 }]));
  const caja_ = new Map(C.filter(r => partes(r)).map(r => [r.id, r])), dentroL = (t, id) => { const r = caja_.get(id); return r && (t.c !== (t.e ? r.y : r.x) && t.c !== (t.e ? r.y + r.h : r.x + r.w) || r.al && (t.e ? t.b <= r.x || t.a >= r.x + r.w : t.b <= r.y || t.a >= r.y + r.h)); };
  for (const t of T) { const { e, n: [a, b] } = t; if (dentroL(t, a) || dentroL(t, b)) continue; if ((a == null || ab[a]) !== (b == null || ab[b])) { if (a != null) m.get(a)[e ? 's' : 'd'] = ME / 2; if (b != null) m.get(b)[e ? 'n' : 'i'] = ME / 2; } }
  return new Map(C.map(r => { const k = m.get(r.id); return [r.id, { x: r.x + k.i, y: r.y + k.n, w: r.w - k.i - k.d, h: r.h - k.n - k.s }]; }));
}
const cabe = (t, q) => q.w >= chico(t) && q.h >= chico(t) && Math.min(q.w, q.h) - MURO >= TIPOS[t].min * .8 && Math.max(q.w, q.h) - MURO >= Math.sqrt(TIPOS[t].area * 1e4) * .62;
const baja = (S, q) => { const z = zona(S); return S.np < 2 || (q.x >= 0 && q.y >= 0 && q.x + q.w <= z.W && q.y + q.h <= z.H); };   // la escalera tiene que caber también en la planta baja
function permuta(...a) { return conAlas(permuta$, a); }
function permuta$(S, a, b) { const N = permuta_(S, a, b); const e = S.c.some(q => q.t === 'escalera' && (q.id === a || q.id === b)); return N && e && N.c.some((q, i) => N.c.some((r, j) => j > i && choca(q, r))) ? null : N; }
function permuta_(S, a, b) {                                    // intercambia el espacio de dos cuartos
  if (S.es.lb && S.c.some(q => q.t === 'escalera' && (q.id === a || q.id === b))) { S = cierraL(S); if (!S.c.some(q => q.id === a) || !S.c.some(q => q.id === b)) return null; }
  const A = S.c.find(q => q.id === a), B = S.c.find(q => q.id === b); if (!cabe(A.t, B) || !cabe(B.t, A) || (A.t === 'escalera' && !baja(S, B)) || (B.t === 'escalera' && !baja(S, A))) return null;
  const de = (q, r) => ({ ...q, x: r.x, y: r.y, w: r.w, h: r.h, m: 0, o: undefined });
  return sigueAlFrente(S, { ...S, c: S.c.map(q => q === A ? de(A, B) : q === B ? de(B, A) : q) });
}
const sigueAlFrente = (S, N) => alFrente(N) || !alFrente(S) ? N : null;   // el recibidor no se saca de la fachada, ni le queda un cuarto delante
/* Un baño con su walk-in por dentro se mueve como una sola pieza. */
const pareja = (S, id) => { const w = S.c.find(r => r.t === 'vestidor' && r.wi && r.su && (r.id === id || S.c.some(q => q.id === id && q.t === 'bano' && q.su === r.su))), b = w && S.c.find(q => q.t === 'bano' && q.su === w.su); return b && contacto(b, w) >= 76 ? (b.id === id ? w : w.id === id ? b : null) : null; };
function sueltaDos(S, r, q, x, y, sobre) {
  const M = marco([r, q]), otros = S.c.filter(c => c !== r && c !== q), entero = Math.abs(M.w * M.h - r.w * r.h - q.w * q.h) < 1, dx = r.x - M.x, dy = r.y - M.y, pon = L => { const N = { ...S, c: S.c.map(c => c === r ? L[0] : c === q ? L[1] : c) }; return sigueAlFrente(S, N); }, suelto = c => c.m ? { m: 0, o: undefined } : {};
  if (entero && sobre && !otros.every(c => c.id !== sobre)) {   // se intercambia con otro cuarto: se reparten el sitio en la misma proporción
    const B = otros.find(c => c.id === sobre), J = { ...M, id: -9, t: 'bano' }; if (cabe(B.t, J) && B.t !== 'escalera' && !TIPOS[B.t].abierto) for (const giro of (M.w > M.h) === (B.w > B.h) ? [0, 1] : [1, 0]) {
      const e = Math.abs(r.y - q.y) < 1 && Math.abs(r.h - q.h) < 1 ? 0 : 1, f = giro ? 1 - e : e, [p, s, o, t] = EJE[f], uno = r[EJE[e][0]] <= q[EJE[e][0]] ? r : q, dos = uno === r ? q : r, l = cinco(B[s] * uno[EJE[e][1]] / M[EJE[e][1]]), A = { ...uno, ...suelto(uno), gi: undefined, f: undefined, [p]: B[p], [s]: l, [o]: B[o], [t]: B[t] }, C = { ...dos, ...suelto(dos), gi: undefined, f: undefined, [p]: B[p] + l, [s]: B[s] - l, [o]: B[o], [t]: B[t] };
      if ([A, C].some(k => Math.min(k.w, k.h) < chico(k.t))) continue; const N = pon(uno === r ? [A, C] : [C, A]); if (!N) continue; return { S: { ...N, c: N.c.map(c => c.id === B.id ? { ...B, x: M.x, y: M.y, w: M.w, h: M.h, m: 0, o: undefined } : c) }, con: sobre };
    }
  }
  const z = zona(S); if (entero) { const g = lugar(otros, z, { ...M, id: -9, t: 'bano' }, x - dx, y - dy), N = g && pon([{ ...r, x: g.x + dx, y: g.y + dy }, { ...q, x: g.x + q.x - M.x, y: g.y + q.y - M.y }]); return N ? { S: N, n: g.n } : null; }
  const g = lugar(otros, z, r, x, y), Q = g && { ...q, x: q.x + g.x - r.x, y: q.y + g.y - r.y }; if (!g || !dentro(Q, z) || otros.some(c => choca(c, Q))) return null; const N = pon([{ ...r, x: g.x, y: g.y }, Q]); return N && { S: N, n: g.n };
}
/* Huecos vacíos que contienen un punto: los rectángulos más grandes entre los cuartos y el límite de la planta. */
function huecos(C, z, p) {
  C = celdas(C);
  const L = [], de = [...new Set([z.X0, ...C.map(q => q.x + q.w)])].filter(v => v >= z.X0 && v <= p.x), a_ = [...new Set([z.X1, ...C.map(q => q.x)])].filter(v => v <= z.X1 && v >= p.x);
  if (p.y < z.Y0 || p.y > z.Y1) return L;
  for (const a of de) for (const b of a_) {
    if (b - a < 60) continue; let lo = z.Y0, hi = z.Y1, bien = true;
    for (const q of C) if (q.x < b && a < q.x + q.w) { if (q.y + q.h <= p.y) lo = Math.max(lo, q.y + q.h); else if (q.y >= p.y) hi = Math.min(hi, q.y); else { bien = false; break; } }
    if (bien && hi - lo >= 60 && !L.some(h => h.x <= a && h.y <= lo && h.x + h.w >= b && h.y + h.h >= hi)) L.push({ x: a, y: lo, w: b - a, h: hi - lo });
  }
  return L;
}
/* Acomoda una pieza de w por h en el hueco: conserva su tamaño si entra; si no, la ajusta, y no deja rendijas contra las paredes. */
function acomoda(H, w, h, x, y) {
  const eje = (lo, L, m, v) => { let l = Math.min(m, L); if (L - l < 60) return [lo, L]; let c = topa(cinco(v), lo, lo + L - l); if (c - lo < 45) c = lo; else if (lo + L - l - c < 45) c = lo + L - l; return [c, l]; }, [a, A] = eje(H.x, H.w, w, x), [b, B] = eje(H.y, H.h, h, y); return { x: a, y: b, w: A, h: B };
}
/* Soltar en un hueco donde el cuarto no entra tal como está: se angosta, se voltea o se acomoda. Un baño con su walk-in entra junto si alcanza; si no, entra solo el que se lleva. */
function encaja(S, id, x, y, p) {
  const r = S.c.find(q => q.id === id), dos = pareja(S, id), z = suelo(S, r), M = dos ? marco([r, dos]) : r, otros = S.c.filter(q => q !== r && q !== dos), nuevo_ = { m: 0, o: undefined, f: undefined, gi: undefined };
  const busca = (C, m, px, py, sirve) => { let g = null; for (const H of huecos(C, z, p)) for (const giro of [0, 1]) { const [w, h] = giro ? [m.h, m.w] : [m.w, m.h], u = acomoda(H, w, h, giro ? px + (m.w - m.h) / 2 : px, giro ? py + (m.h - m.w) / 2 : py), n = Math.min(1, u.w * u.h / (m.w * m.h)) - giro * .08 - Math.hypot(u.x + u.w / 2 - px - m.w / 2, u.y + u.h / 2 - py - m.h / 2) / 1500; if (g && n <= g.n) continue; const L = sirve(u); if (L) g = { n, L, u }; } return g; };
  const pon = (L, x = {}) => sigueAlFrente(S, { ...S, c: S.c.map(c => { const q = L.find(q => q.id === c.id); return q || (x[c.id] ? { ...c, ...x[c.id] } : c); }) });
  if (dos) {
    const parte = u => { let g = null; for (const e of [0, 1]) for (const k of [0, 1]) { const [a, c] = k ? [dos, r] : [r, dos], [q, s] = EJE[e], fr = a.w * a.h / (a.w * a.h + c.w * c.h), l = topa(cinco(u[s] * fr), chico(a.t), Math.max(chico(a.t), u[s] - chico(c.t))), A = { ...a, ...u, id: a.id, ...nuevo_, [s]: l }, B = { ...c, ...u, id: c.id, ...nuevo_, [q]: u[q] + l, [s]: u[s] - l }; if (!cabe(A.t, A) || !cabe(B.t, B)) continue; const N = pon([A, B]); if (!N) continue; const b = A.t === 'bano' ? A : B; if (faltaClave(b, vanos(N))) continue; const n = Math.min(A.w, A.h) + Math.min(B.w, B.h) - (k ? 1 : 0); if (!g || n > g.n) g = { n, L: [A, B] }; } return g && g.L; };
    const g = busca(otros, M, x - r.x + M.x, y - r.y + M.y, parte); if (g) return { S: pon(g.L), n: g.n, ajusta: g.u };
  }
  const C = S.c.filter(q => q !== r), g = busca(C, r, x, y, u => { const q = { ...r, ...u, id: r.id, ...nuevo_ }; if (dos) delete q.wi; return cabe(r.t, q) && pon([q]) ? [q] : null; });
  if (g) return { S: pon(g.L, dos ? { [dos.id]: { wi: undefined, m: 0, o: undefined } } : {}), n: g.n, ajusta: g.u, ...(dos ? { solo: dos.id } : {}) };
  const H = huecos(C, z, p).sort((a, b) => Math.min(b.w, b.h) - Math.min(a.w, a.h))[0]; return H ? { poco: [H.w - MURO, H.h - MURO] } : null;
}
/* Soltar con el dedo en p. Primero su tamaño de siempre; si ahí no entra, se ajusta al hueco. */
function sueltaEn(...a) { return conAlas(sueltaEn$, a); }
function sueltaEn$(S, id, x, y, p, sobre, como) {
  const r = S.c.find(q => q.id === id), dos = pareja(S, id), otros = S.c.filter(q => q.id !== id && q !== dos), en = c => otros.find(q => contiene(q, c)), c = { x: x + r.w / 2, y: y + r.h / 2 };
  let q = en(p) ? null : p; if (!q && !en(c)) { const B = otros.find(q => q.id === sobre), t = B ? Math.max(0, Math.min(x + r.w, B.x + B.w) - Math.max(x, B.x)) * Math.max(0, Math.min(y + r.h, B.y + B.h) - Math.max(y, B.y)) : 0; if (t < r.w * r.h * .35) q = c; }   // el dedo roza un cuarto, pero la pieza está casi toda en el hueco
  if (!q && sobre && sobre !== id && como !== 'cambia') { const B = S.c.find(k => k.id === sobre), T = B && trozos(B).find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h), medio = T && Math.abs(p.x - T.x - T.w / 2) < T.w * .17 && Math.abs(p.y - T.y - T.h / 2) < T.h * .17; if (como === 'abre' || !medio) { const a = abreEn(S, id, x, y, sobre); if (a) return a; } }
  const s = suelta(S, id, x, y, q ? undefined : sobre); if (!q || r.t === 'escalera' || r.t === 'recibidor') return s;
  const n = s && s.S.c.find(k => k.id === id); if (n && Math.hypot(n.x - x, n.y - y) <= 45) return s;
  const e = encaja(S, id, x, y, q); if (e?.S) return e; return n && Math.hypot(n.x - x, n.y - y) <= 150 ? s : e || s;
}
function suelta(...a) { return conAlas(suelta$, a); }
function suelta$(S, id, x, y, sobre) {                          // resultado de soltar el cuarto en x,y; sobre: cuarto que está bajo el dedo
  const dos = pareja(S, id); if (dos) return sueltaDos(S, S.c.find(r => r.id === id), dos, x, y, sobre === dos.id ? null : sobre);
  if (sobre && sobre !== id) { const N = permuta(S, id, sobre); if (N) return { S: N, con: sobre }; }
  const r = S.c.find(q => q.id === id), g = lugar(S.c, suelo(S, r), r, x, y); if (!g) return null;
  const N = sigueAlFrente(S, { ...S, c: S.c.map(q => q === r ? { ...r, x: g.x, y: g.y } : q) }); return N && { S: N, n: g.n };
}
const suelo = (S, r, z = zona(S)) => r.t === 'escalera' && S.np > 1 ? { ...z, X0: Math.max(0, z.X0), Y0: Math.max(0, z.Y0), X1: Math.min(z.W, z.X1), Y1: Math.min(z.H, z.Y1) } : z;   // la escalera no sale de la planta baja
/* Cada giro suma 90 grados en el sentido del reloj, con sus muebles. Si el cuarto girado no entra en su sitio, gira lo de adentro. */
function gira(...a) { return conAlas(gira$, a); }
function gira$(S, id) {
  usa(S); const r = S.c.find(q => q.id === id), t = { ...r, w: r.h, h: r.w, m: 0, o: undefined }, dx = r.x + (r.w - r.h) / 2, dy = r.y + (r.h - r.w) / 2;
  if (r.t === 'escalera') { const g = lugar(S.c, suelo(S, r), t, dx, dy, 220); return g && { ...S, c: S.c.map(q => q === r ? { ...t, x: g.x, y: g.y } : q) }; }
  const V = vanos(S), I = V.int.get(id), q0 = r.gi ?? giroDe(r, V), va = q => ({ ...S, c: S.c.map(c => c === r ? q : c) }), de = D => D.c.find(c => c.id === id), sin = sinPaso(S).length;
  const f = r.f && { w: r.f.h, h: r.f.w, p: r.f.p.map(p => { const h = huella(p); return { ...p, x: r.f.h - h.y - h.h, y: h.x, r: (p.r + 1) % 4 }; }) }, g = Math.abs(r.w - r.h) > 4 && lugar(S.c.filter(q => q !== r), suelo(S, r), t, dx, dy, 70), bien = D => sinPaso(D).length <= sin && alFrente(D), mira = (D, q) => { const W = vanos(D); return !faltaClave(de(D), W) && ULTIMO.q === q; };
  for (let n = 1; n < 4; n++) {                // si de un lado no hay cómo poner sus piezas, sigue al siguiente
    const q = (q0 + n) % 4, L = [];
    if (g && n % 2) { const D = va({ ...t, x: g.x, y: g.y, gi: q, ...(f ? { f } : {}) }), k = de(D); if (!S.c.some(c => c !== r && choca(c, k)) && bien(D) && (!r.su || grupos(D.c).some(z => [z.d.id, z.b?.id, z.w?.id].includes(id)))) L.push(D); }
    L.push(va({ ...r, gi: q, f: n === 1 && f && cabeAdentro(f, I) ? f : undefined })); 
    if (L.some(D => de(D).f)) return L.find(D => de(D).f); let D = L.find(D => mira(D, q)); if (D) return D;
    for (const B of L) if ((D = correPuerta(B, id, D => bien(D) && mira(D, q)))) return D;
  }
  return null;
}
/* Prueba otros sitios para la puerta de un cuarto, en las paredes por donde ya se puede entrar, hasta que sirva. */
function correPuerta(S, id, sirve) {
  const V = vanos(S), v = V.find(v => v.k === 'p' && v.de === id && v.f < 0) || V.find(v => v.k === 'p' && v.n.includes(id) && v.f < 0); if (!v || v.de !== id) return null; const vec = v.n.find(i => i !== id), B = quitaVano(S, V, v), W = vanos(B), l = v.b - v.a;
  for (const t of W.T) if (t.n.includes(id) && t.n.includes(vec)) { const k = t.n[1] === id ? 1 : -1, P = [t.a + l / 2, t.b - l / 2]; for (let u = t.a + l / 2 + 25; u < t.b - l / 2; u += 25) P.push(u); for (const h of [0, 1]) for (const u of P) for (const g of [0, 1]) { const s = ponVano(B, W, 'p', t.e ? u : t.c + k, t.e ? t.c + k : u, l, { g, h }); if (s && s.id === id && sirve(s.S)) return s.S; } }
  return null;
}
const cabeAdentro = (f, I) => { const P = f.p.map(p => { const h = huella(p), x = p.x + h.w / 2 > f.w / 2 ? p.x + I.w - f.w : p.x, y = p.y + h.h / 2 > f.h / 2 ? p.y + I.h - f.h : p.y; return { x, y, w: h.w, h: h.h }; }); return P.every((p, i) => p.x > -3 && p.y > -3 && p.x + p.w < I.w + 3 && p.y + p.h < I.h + 3 && P.every((q, j) => j <= i || solape(p, q) < 60)); };
const giroDe = (r, V) => { arregla(r, V); return ULTIMO.q; }, faltaClave = (r, V) => { arregla(r, V); return ULTIMO.sin; };
/* Cuarto nuevo: busca el hueco donde queda más pegado a la casa; si no hay, lo achica hasta su mínimo. */
/* El recibidor va siempre en la fachada de adelante. Un porche puede quedar delante de él. */
const fachada = C => Math.max(...C.filter(r => !TIPOS[r.t].abierto).flatMap(trozos).map(r => r.y + r.h)), alFrente = S => S.k || !S.c.some(r => r.t === 'recibidor') || S.c.every(r => r.t !== 'recibidor' || r.y + r.h > fachada(S.c) - 6);
function agrega(...a) { return conAlas(agrega$, a); }
function agrega$(S, t, med) {
  const T = TIPOS[t], z = zona(S), [iw, ih] = med || T.ide, lo = T.min + MURO, F = marco(S.c);
  for (const f of [1, .92, .84, .76, .68, .6]) {
    let g = null;
    for (const [w0, h0] of iw === ih ? [[iw, ih]] : [[iw, ih], [ih, iw]]) {
      const r = { id: S.n, t, w: Math.max(lo, cinco(w0 * f)), h: Math.max(lo, cinco(h0 * f)) }; if (r.w > z.X1 - z.X0 || r.h > z.Y1 - z.Y0) continue;
      const X = new Set([z.X0, z.X1 - r.w]), Y = new Set([z.Y0, z.Y1 - r.h]); for (const c of z.g.x) X.add(c).add(c - r.w); for (const c of z.g.y) Y.add(c).add(c - r.h);
      for (const q of celdas(S.c)) { for (const c of [q.x - r.w, q.x + q.w, q.x, q.x + q.w - r.w]) X.add(c); for (const c of [q.y - r.h, q.y + q.h, q.y, q.y + q.h - r.h]) Y.add(c); }
      for (const x of X) for (const y of Y) {
        const u = { ...r, x, y }; if (!dentro(u, z) || S.c.some(q => choca(u, q) || rendija(u, q)) || (t === 'recibidor' && S.c.length && y + r.h < fachada(S.c) - 5)) continue;
        let n = 0, toca = 0, pasa = t !== 'pasillo'; for (const q of S.c) { const k = contacto(u, q); toca += k; if (k > 70) n += VECINO[t]?.[q.t] || 0; if (k >= 88 && LIBRE.test(q.t) && q.t !== 'escalera') pasa = true; } if (!pasa) continue;
        const N = F && marco([F, u]); n += toca / 60 - (N ? (N.w * N.h - F.w * F.h) / 4e4 : 0) + (/garaje|porche|local|balcon/.test(t) ? y / 60 : 0) + (t === 'lavanderia' && !S.k && !S.c.some(q => !TIPOS[q.t].cielo && q.y + q.h <= y && q.x < x + r.w && x < q.x + q.w) ? 6 : 0);
        if (!g || n > g.n) g = { n, u };
      }
    }
    if (g) return { S: { ...S, n: S.n + 1, c: [...S.c, infla(S.c, z, g.u)] }, id: S.n };
  }
  return null;
}
const VECINO = { dormitorio: { pasillo: 6, sala: 2, comedor: 2, bano: 2 }, bano: { pasillo: 6, dormitorio: 3, comedor: 1 }, medio: { sala: 3, pasillo: 4, comedor: 2 }, cocina: { comedor: 7, sala: 3, lavanderia: 2 }, comedor: { sala: 7, cocina: 6 }, sala: { comedor: 7, recibidor: 7 }, recibidor: { sala: 8, salacomedor: 8, comedor: 4, pasillo: 6 }, lavanderia: { cocina: 6, pasillo: 2 }, estudio: { sala: 4, pasillo: 4 }, garaje: { sala: 2, lavanderia: 2 }, porche: { sala: 9 }, bodega: { cocina: 3, lavanderia: 3, garaje: 2 }, escalera: { sala: 5, comedor: 4, pasillo: 4 }, patio: { comedor: 4, sala: 3, pasillo: 2 }, pasillo: { dormitorio: 3, sala: 2, comedor: 2, escalera: 6 }, local: { sala: 1 }, estar: { pasillo: 5, escalera: 5, balcon: 3 }, vestidor: { dormitorio: 8 }, balcon: { dormitorio: 6, estar: 6 }, terraza: { estar: 5, pasillo: 3, dormitorio: 3 } };
const contacto = (r, q) => { const A = partes(r), B = partes(q); return A || B ? Math.max(...(A || [r]).flatMap(a => (B || [q]).map(b => toca_(a, b)))) : toca_(r, q); };
const toca_ = (r, q) => { for (const [p, s, o, t] of EJE) if (r[p] + r[s] === q[p] || q[p] + q[s] === r[p]) return Math.max(0, Math.min(r[o] + r[t], q[o] + q[t]) - Math.max(r[o], q[o])); return 0; };
const marco = C => { if (!C.length) return null; if (C.some(r => r.al)) C = C.flatMap(trozos); const x = Math.min(...C.map(q => q.x)), y = Math.min(...C.map(q => q.y)); return { x, y, w: Math.max(...C.map(q => q.x + q.w)) - x, h: Math.max(...C.map(q => q.y + q.h)) - y }; };
function infla(C, z, r) {                                      // estira hasta tocar lo que tenga a menos de 60 cm
  C = celdas(C);
  for (const [p, s, o, t] of EJE) for (const k of [0, 1]) {
    const c = k ? r[p] + r[s] : r[p]; let f = p === 'x' ? (k ? z.X1 : z.X0) : k ? z.Y1 : z.Y0, hay = false;
    for (const q of C) if (r[o] < q[o] + q[t] && q[o] < r[o] + r[t]) { const v = k ? q[p] : q[p] + q[s]; if (k ? v >= c && v <= f : v <= c && v >= f) { f = v; hay = true; } }
    const d = Math.abs(f - c); if (d && d < 60 && (hay || d < 45)) { const u = k ? { ...r, [s]: r[s] + d } : { ...r, [p]: r[p] - d, [s]: r[s] + d }; if (!C.some(q => choca(u, q))) r = u; }
  }
  return r;
}

/* ---------- Escalera ---------- */
/* Contrahuella de hasta 18 cm: el número de escalones sale de la altura del piso. Cada descanso cuenta como un escalón.
   Tipos: R recta con descanso al medio, L dos tramos en esquina, U dos tramos paralelos, C tres tramos con dos descansos. */
const CONTRA = 18, subidas = k => { const n = Math.max(3, Math.ceil(AL[k] / CONTRA - 1e-9)); return { n, h: AL[k] / n }; };
/* Escalones de cada tramo elegidos por la persona (S.es.tr: los del primero y, en la C, los del medio). El último tramo lleva los que faltan. null: los sugiere la página. */
function tramosEsc(N) { const { t, tr } = ES; if (!tr) return null; if (t === 'C') { const q = N - 3, b = topa(tr[1] || 3, 1, q - 2), a = topa(tr[0], 1, q - b - 1); return [a, b, q - a - b]; } const a = topa(tr[0], 1, N - 3); return [a, N - 2 - a]; }
function medidaEsc() {                                         // espacio libre que necesita para el piso más alto
  const N = Math.max(...AL.slice(0, Math.max(1, NP - 1)).map((_, k) => subidas(k).n)), { t, an, de, hu } = ES, f = Math.ceil((N - 2) / 2), TR = ES.tr && AL.slice(0, Math.max(1, NP - 1)).map((_, k) => tramosEsc(subidas(k).n)), mx = i => Math.max(...TR.map(q => q[i])); if (TR) return t === 'R' ? { L: (N - 2) * hu + de, A: an } : t === 'L' ? { L: mx(0) * hu + an, A: mx(1) * hu + an } : t === 'U' ? { L: Math.max(mx(0), mx(1)) * hu + de, A: 2 * an } : { L: Math.max(mx(0), mx(2)) * hu + an, A: 2 * an + mx(1) * hu };
  return t === 'R' ? { L: (N - 2) * hu + de, A: an } : t === 'L' ? { L: f * hu + an, A: (N - 2 - f) * hu + an } : t === 'U' ? { L: f * hu + de, A: 2 * an } : { L: Math.ceil((N - 6) / 2) * hu + an, A: 2 * an + 3 * hu };
}
/* En el dibujo base sube desde la izquierda (u=0) hacia la derecha. g: 0 a 3 cuartos de vuelta, +4 volteada. Lados: 0 atrás, 1 derecha, 2 adelante, 3 izquierda. */
const ladosEsc = g => { const v = [3, 0, 1, 2][g % 4], c = [0, 1, 2, 3][g % 4], sale = { R: (v + 2) % 4, U: v, C: v, L: g > 3 ? (c + 2) % 4 : c }[ES.t]; return { entra: v, sale }; };
function escalera(I, g, k) {                                   // I: rectángulo libre. Devuelve tramos, descansos, recorrido y cuántas subidas caben
  const { t, an: W, de: E, hu: P } = ES, gi = g % 2, L = gi ? I.h : I.w, A = gi ? I.w : I.h, { n: N, h } = subidas(Math.min(k, AL.length - 1)), cab = d => Math.max(0, Math.floor(d / P + .001)), T = [], D = [], tr = tramosEsc(N); let cabe, ruta;
  const flujo = (x, y, a, b, n, e) => T.push({ x, y, a, b, n, e });   // tramo: rectángulo a × b con n huellas; e 0: huellas a lo largo de u, 1: a lo largo de v
  if (t === 'R') { const m = cab(L - E), q = Math.min(m, N - 2), n1 = tr ? Math.min(tr[0], q) : Math.ceil(q / 2), n2 = q - n1, x = L - E - q * P; cabe = m + 2; flujo(x, 0, n1 * P, A, n1, 0); D.push([x + n1 * P, 0, E, A]); flujo(x + n1 * P + E, 0, n2 * P, A, n2, 0); ruta = [[Math.max(4, x - 20), A / 2], [L - 6, A / 2]]; }
  else if (t === 'L') { const m1 = cab(L - W), m2 = cab(A - W), n1 = Math.min(m1, Math.max(N - 2 - m2, tr ? tr[0] : Math.ceil((N - 2) / 2))), n2 = Math.min(m2, N - 2 - n1), x = L - W - n1 * P, y = A - W - n2 * P; cabe = m1 + m2 + 2; flujo(x, A - W, n1 * P, W, n1, 0); D.push([L - W, A - W, W, W]); flujo(L - W, y, W, n2 * P, n2, 1); ruta = [[Math.max(4, x - 20), A - W / 2], [L - W / 2, A - W / 2], [L - W / 2, Math.max(6, y - 14)]]; }
  else if (t === 'U') { const m = cab(L - E), n1 = Math.min(m, tr ? Math.max(tr[0], N - 2 - m) : Math.ceil((N - 2) / 2)), n2 = Math.min(m, N - 2 - n1), x1 = L - E - n1 * P, x2 = L - E - n2 * P, b = Math.min(W, A / 2); cabe = 2 * m + 2; flujo(x1, A - b, n1 * P, b, n1, 0); D.push([L - E, 0, E, A]); flujo(x2, 0, n2 * P, b, n2, 0); ruta = [[Math.max(4, x1 - 20), A - b / 2], [L - E / 2, A - b / 2], [L - E / 2, b / 2], [Math.max(6, x2 - 14), b / 2]]; }
  else { const b = Math.min(W, A / 2), m = cab(L - W), n2 = Math.max(0, Math.min(cab(A - 2 * b), tr ? Math.max(tr[1], N - 3 - 2 * m) : N - 3)), q = N - 3 - n2, n1 = Math.min(m, tr ? Math.max(tr[0], q - m) : Math.ceil(q / 2)), n3 = Math.min(m, q - n1), x1 = L - W - n1 * P, x3 = L - W - n3 * P; cabe = 2 * m + n2 + 3; flujo(x1, A - b, n1 * P, b, n1, 0); D.push([L - W, A - b, W, b]); flujo(L - W, b, W, A - 2 * b, n2, 1); D.push([L - W, 0, W, b]); flujo(x3, 0, n3 * P, b, n3, 0); ruta = [[Math.max(4, x1 - 20), A - b / 2], [L - W / 2, A - b / 2], [L - W / 2, b / 2], [Math.max(6, x3 - 14), b / 2]]; }
  return { N, h, cabe, T, D, ruta, L, A, g, ancho: t === 'U' || t === 'C' ? A / 2 >= W - 1 : A >= W - 1, m: [['', `translate(${I.x} ${I.y})`], ['', `translate(${I.x + A} ${I.y})rotate(90)`], ['', `translate(${I.x + L} ${I.y + A})rotate(180)`], ['', `translate(${I.x} ${I.y + L})rotate(270)`]][g % 4][1] + (g > 3 ? `translate(0 ${A})scale(1 -1)` : ''), ...ladosEsc(g) };
}
/* ---------- Bajo la escalera ---------- */
/* El último tramo deja un espacio debajo, en la planta baja. S.es.b: 1 medio baño, 2 bodega. El techo es la rampa: bajo al fondo y alto hacia donde termina de subir.
   Devuelve { r: cuarto, P: muebles, puerta, muros, alto: [al fondo, en la punta], lados: por dónde puede ir la puerta, tapa: parte de la boca que ocupa } en medidas de la casa. */
const LOSA = 15, TABIQUE = 10, ENTRA_BAJO = { pasillo: 9, recibidor: 7, estar: 7, sala: 6, salacomedor: 6, comedor: 3 };
function bajoEscalera(S, T, tipo, E, I, r, V = []) {        // V: puertas y pasos que ya están; la de abajo no se les encima
  const { an: W, hu, t } = ES, q = E.T[E.T.length - 1], G = E.g % 4, volteada = E.g > 3, { L, A } = E, m = (u, v) => { const w = volteada ? A - v : v; return G === 0 ? [I.x + u, I.y + w] : G === 1 ? [I.x + A - w, I.y + u] : G === 2 ? [I.x + L - u, I.y + A - w] : [I.x + w, I.y + L - u]; };
  const caja = (u0, v0, u1, v1) => { const [a, b] = m(u0, v0), [c, d] = m(u1, v1); return { x: Math.min(a, c), y: Math.min(b, d), w: Math.abs(a - c), h: Math.abs(b - d) }; }, enCasa = s => ((volteada && s % 2 === 0 ? 2 - s : s) + G) % 4;
  const hL = (suma(E.T.slice(0, -1), x => x.n) + E.T.length - 1) * E.h, sube = E.h / hu, baja = LOSA * Math.hypot(1, sube), b = q.b, media = MI / 2, llano = t === 'C' && hL - LOSA >= 150 ? W : 0;   // llano: el segundo descanso ya deja altura
  let z, f, tapa = null;                                       // z: hueco libre bajo el tramo; f: del fondo hacia la punta
  if (t === 'R') { z = [q.x, 0, L, A]; f = [1, 0]; } else if (t === 'L') { z = [L - W + TABIQUE, 0, L, A - W]; f = [0, -1]; }
  else { z = [0, 0, t === 'U' ? L - ES.de : L - W + llano, b - TABIQUE]; f = [-1, 0]; const k = caja(0, 0, 1, b); tapa = enCasa(3) % 2 ? [k.y, k.y + k.h] : [k.x, k.x + k.w]; }
  /* x: distancia desde la punta (donde termina de subir) hacia el fondo; negativa, hacia afuera de la escalera. y: a lo ancho del tramo. */
  const D0 = f[0] ? z[2] - z[0] : z[3] - z[1], w = f[0] ? z[3] - z[1] : z[2] - z[0], alto = d => d <= llano ? hL - LOSA : hL - baja + (d - llano) * sube; if (D0 < 110 || w < 60 || alto(D0) < 190) return null;
  const uv = (x, y) => t === 'R' ? [L - x, y] : t === 'L' ? [z[0] + y, x] : [x, y], cj = (x0, y0, x1, y1) => caja(...uv(x0, y0), ...uv(x1, y1)), [sP, sF, sA, sB] = { R: [1, 3, 0, 2], L: [0, 2, 3, 1], U: [3, 1, 0, 2], C: [3, 1, 0, 2] }[t], yP = t === 'R' ? [] : [t === 'L' ? 0 : 1], bl = S.es.bl || 0;   // lados: punta, fondo, y = 0, y = w; yP: cuáles son tabique
  /* Cuánto puede salir hacia el hall o la sala dejando 90 cm de paso, sin tapar puertas. */
  const p0 = cj(-MURO - 12, w / 2 - 1, -MURO - 10, w / 2 + 1), Q = S.c.filter(q => q.id !== r.id && ENTRA_BAJO[q.t]).flatMap(q => trozos(q).map(b => ({ ...b, id: q.id, t: q.t }))).find(q => p0.x > q.x && p0.x < q.x + q.w && p0.y > q.y && p0.y < q.y + q.h); let max = 0, sale = 0;
  if (Q) { const o = cj(-1, 0, 0, w), v = enCasa(sP), M2 = MURO / 2, lado = v % 2 ? [o.y - Q.y, Q.y + Q.h - o.y - o.h] : [o.x - Q.x, Q.x + Q.w - o.x - o.w]; const tope_ = lado.some(d => d < -1) ? 0 : cinco((v === 0 ? o.y - Q.y : v === 2 ? Q.y + Q.h - o.y : v === 3 ? o.x - Q.x : Q.x + Q.w - o.x) - M2 - TABIQUE - 90 - 2);
    const libre = (e, W) => { const b = crece(cj(-e, 0, 0, w), TABIQUE); return !W.some(q => { if (q.k === 'v' || q.boca || q.bajo || !q.n.includes(Q.id)) return false; const g = q.k === 'p' && q.n[q.hacia] === Q.id ? barre(q) : q.e ? { x: q.a, y: q.c - 45, w: q.b - q.a, h: 90 } : { x: q.c - 45, y: q.a, w: 90, h: q.b - q.a }; return q.k === 'a' ? solape(g, b) > 0 && (q.b - q.a) - (q.e ? Math.min(q.b, b.x + b.w) - Math.max(q.a, b.x) : Math.min(q.b, b.y + b.h) - Math.max(q.a, b.y)) < 88 : solape(g, b) > 0; }); };
    const baja_ = (e, W) => { for (; e > 0 && !libre(e, W); e -= 5); return e < 20 ? 0 : e; }; max = baja_(tope_, V.filter(q => q.m != null)); if (bl > D0) sale = baja_(topa(cinco(bl - D0), 0, max), V); }
  const D = bl ? topa(bl, 110, D0) : D0, X = sale, largo = D + X, R = cj(-X, 0, D, w), bano = S.es.b === 1;
  /* Puertas posibles: [lado, x0, y0, x1, y1, clase]. 0: pared de la escalera; 1: tabique. ducha: si deja sitio para ella en la punta. */
  const x0 = Math.max(8, 86 - X), C2 = []; if (!X) C2.push([sP, 0, 0, 0, w, 0]); else { C2.push([5, -X - 5, 0, -X - 5, w, 1]); const q = X >= 160 ? 86 : 6, fin = Math.min(-6, -X + q + 72); if (fin + X - q >= 64) for (const y of [0, 1]) { const g = cj(-X + q, y ? w + 40 : -42, fin, y ? w + 42 : -40); if (dentroDe(g, Q)) C2.push([6, -X + q, y ? w + 5 : -5, fin, y ? w + 5 : -5, 1, q > 80]); } }
  for (const y of [0, 1]) if (!yP.includes(y)) for (const a of new Set([x0, 8])) if (a + 70 <= D) C2.push([y ? sB : sA, a, y * w, a + 70, y * w, 0, X >= 75 && a >= 86 - X]); if (t === 'L' && L - W >= 85) for (const a of new Set([x0, 8])) if (a + 70 <= D) C2.push([4, a, -5, a + 70, -5, 1, X >= 75 && a >= 86 - X]);
  let g = null; const lados = []; for (const [s0, u0, v0, u1, v1, tq, du] of C2) {
    const s = s0 >= 4 ? s0 : enCasa(s0), k = cj(u0, v0, u1, v1), e = k.h < k.w ? 1 : 0, punta = s0 === sP || s0 === 5; let [a, l] = e ? [k.x, k.w] : [k.y, k.h], lar = Math.min(70, l - 6), c, n, gr, pasa; if (lar < 58) continue; a += (l - lar) / 2;
    if (tq) { c = e ? k.y : k.x; n = [r.id, r.id]; gr = TABIQUE; pasa = s0 === 4 ? (E.faltan ? 0 : 8) : ENTRA_BAJO[Q.t]; }
    else { c = [r.y, r.x + r.w, r.y + r.h, r.x][s]; const x = T.find(x => x.e === e && x.c === c && x.n[s === 0 || s === 3 ? 1 : 0] === r.id && x.a <= a + .5 && x.b >= a + lar - .5); if (!x) continue; n = x.n; gr = x.g; pasa = ENTRA_BAJO[tipo(x.n[0] === r.id ? x.n[1] : x.n[0])] || 0; }
    if (!pasa || V.some(q => q.e === e && Math.abs(q.c - c) < 1 && q.a < a + lar + 6 && a - 6 < q.b)) continue; lados.push(s); const v = pasa + (punta ? .6 : 0) - (alto(D0 - (punta ? 0 : Math.max(0, Math.max(u0, u1) - 4))) < 190 ? 4 : 0) + (bano && du ? 15 : 0) + (S.es.bs === s ? 50 : 0); if (!g || v > g.v) g = { v, s, e, c, a, b: a + lar, n, w: gr, punta, du, y: v0 > w / 2 ? 1 : 0 };
  }
  let puerta = null; if (g) {                                  // abre hacia adentro si queda sitio; la bisagra, del lado de la punta
    const dentro_ = largo >= 200, mas = (g.e ? R.y + R.h / 2 : R.x + R.w / 2) > g.c ? 1 : 0, o = cj(-X, 0, -X, 0), p = g.e ? o.x : o.y;
    puerta = { k: 'p', e: g.e, c: g.c, a: g.a, b: g.b, de: r.id, n: g.n, f: -1, w: g.w, hacia: dentro_ ? mas : 1 - mas, g: Math.abs(g.b - p) < Math.abs(g.a - p) ? 1 : 0, bajo: 1, lado: g.s };
  }
  /* Inodoro al fondo, donde solo hay que sentarse; lavamanos frente a la puerta; ducha en la punta, donde hay altura. */
  const P = [], pone = (k, a, b, c, d, s, x) => { const q = cj(a, b, c, d); P.push({ k, x: q.x - R.x, y: q.y - R.y, r: enCasa(s), ...(x ? { r: 0, l: q.w, f: q.h } : {}) }); }, lleno = bano && !!g?.du && !!puerta;
  if (bano) {
    pone('inodoro', D - 65, w / 2 - 20, D, w / 2 + 20, sF); const y = g && !g.punta ? 1 - g.y : yP.length ? yP[0] : 1;
    if (largo >= 185 && D >= 122) pone('lavamanos', D - 122, y ? w - 45 : 0, D - 72, y ? w : 45, y ? sB : sA);
    if (lleno) { const fin = X >= 160 && g.s === 6 ? -X + 82 : x0 - 4; pone('ducha', -X, 0, Math.min(fin, -X + 90), w, sP, 1); }
  }
  const fondo = D < D0 || !(t === 'C' && llano), ma = yP.includes(0) ? 10 : media, mb = yP.includes(1) ? 10 : media, pared = [];
  for (const y of [0, 1]) { const v = y ? w + 5 : -5; if (yP.includes(y)) pared.push([X ? -X - 10 : -media, v, D + (fondo ? TABIQUE : media), v]); else if (X) pared.push([-X - 10, v, media, v]); }
  if (fondo) pared.push([D + 5, -ma, D + 5, w + mb]); if (X) pared.push([-X - 5, -10, -X - 5, w + 10]);
  const tab = pared.map(([a, b, c, d]) => { const [p, q] = m(...uv(a, b)), [x, y] = m(...uv(c, d)); return [p, q, x, y]; }); let paso = null;
  if (X) { const s = enCasa(sP), e = s % 2 ? 0 : 1, c = [r.y, r.x + r.w, r.y + r.h, r.x][s], q = cj(-1, 0, 0, w), n = s === 0 || s === 3 ? [Q.id, r.id] : [r.id, Q.id]; paso = { k: 'a', e, c, a: e ? q.x : q.y, b: e ? q.x + q.w : q.y + q.h, de: r.id, n, f: -1, w: MI, hacia: 0, g: 0, bajo: 1 }; }
  return { r: { id: -1, t: S.es.b === 2 ? 'bodega' : lleno ? 'bano' : 'medio', ...R }, P, puerta, muros: tab, alto: [alto(D0 - D), X ? (S.al?.[0] || 280) - 20 : alto(D0)], medidas: [w, largo], lados: [...new Set(lados)], tapa, largo, dentro: D, base: D0, max: D0 + max, lleno, paso, en: X ? Q.id : null, fuera: X ? crece(cj(-X, 0, 0, w), TABIQUE) : null };
}
const dentroDe = (g, q) => q && g.x >= q.x && g.y >= q.y && g.x + g.w <= q.x + q.w && g.y + g.h <= q.y + q.h;
const CIRCULA = { pasillo: 5, estar: 5, sala: 4, salacomedor: 4, comedor: 3.6, recibidor: 3, porche: 1, cocina: .6, estudio: .4 };
const juntoA = (r, s, q) => { if (q.al) return Math.max(...trozos(q).map(b => juntoA(r, s, b))); const P = r.t === 'escalera' && partes(r); return P ? Math.max(...P.filter(b => [b.y === r.y, b.x + b.w === r.x + r.w, b.y + b.h === r.y + r.h, b.x === r.x][s]).map(b => alLado(b, s, q)), 0) : alLado(r, s, q); };
const alLado = (r, s, q) => { const v = s % 2, a = v ? (s === 1 ? r.x + r.w : r.x) : s ? r.y + r.h : r.y; return (v ? (s === 1 ? q.x : q.x + q.w) : s ? q.y : q.y + q.h) === a ? Math.max(0, v ? Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y) : Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x)) : 0; };
/* Frente de cada boca: por dónde se pisa el primer escalón y por dónde se sale del último. s: lado; a, b: tramo de ese lado que debe quedar despejado. Si delante de los escalones sobra sitio dentro de su cuadro, sirve todo el lado. */
const FRENTE = 88;                                             // paso libre mínimo delante de un tramo
function frentes(r, g, k) {                                    // k: planta de la que sale la escalera
  const L = (g % 2 ? r.h : r.w) - MURO, A = (g % 2 ? r.w : r.h) - MURO, E = escalera({ x: 0, y: 0, w: r.w - MURO, h: r.h - MURO }, g, k), G = g % 4, vol = g > 3, p = E.T[0], q = E.T[E.T.length - 1];
  const m = (u, v) => { const w = vol ? A - v : v; return G === 0 ? [u, w] : G === 1 ? [A - w, u] : G === 2 ? [L - u, A - w] : [w, L - u]; };
  const hace = (s, u0, v0, u1, v1, hueco) => { const P = m(u0, v0), Q = m(u1, v1), e = s % 2, o = (e ? r.y : r.x) + MURO / 2, T = e ? r.h : r.w; return hueco >= FRENTE ? { s, a: o - MURO / 2, b: o - MURO / 2 + T } : { s, a: o + Math.min(P[e], Q[e]), b: o + Math.max(P[e], Q[e]) }; };
  const entra = hace(E.entra, 0, p.y, 0, p.y + p.b, p.x), sale = ES.t === 'R' ? hace(E.sale, L, 0, L, A, 0) : ES.t === 'L' ? hace(E.sale, q.x, 0, q.x + q.a, 0, q.y) : hace(E.sale, 0, q.y, 0, q.y + q.b, q.x); return { entra, sale };
}
const despejado = (r, f, q) => q.al ? suma(trozos(q), b => despejado(r, f, b)) : desp_(r, f, q), desp_ = (r, f, q) => { if (!alLado(r, f.s, q)) return 0; const e = f.s % 2; return Math.max(0, Math.min(f.b, e ? q.y + q.h : q.x + q.w) - Math.max(f.a, e ? q.y : q.x)); };   // cuánto del frente de una boca da a q
/* Hacia dónde mira la escalera: la que la persona eligió, o la que deja entrada y salida junto a un paso en cada planta. */
function orienta(S, r) {
  if (S.es.g != null) return S.es.g; const P = plantas(S), m = medidaEsc(), boca = (C, f) => C.reduce((n, q) => { const c = CIRCULA[q.t]; if (!c) return n; const d = despejado(r, f, q); return Math.max(n, d >= FRENTE ? c * (.9 + Math.min(1, d / 110) * .1) : c * Math.min(1, juntoA(r, f.s, q) / 100) * .15); }, 0); let g = null;
  for (let o = 0; o < 8; o++) {
    const L = (o % 2 ? r.h : r.w) - MURO, A = (o % 2 ? r.w : r.h) - MURO; let n = (L >= m.L - 3 && A >= m.A - 3 ? 12 : 0) - Math.abs(L - m.L) / 200 - (o > 3 ? .01 : 0);
    for (let k = 0; k < Math.max(1, P.length - 1); k++) { const f = frentes(r, o, k); n += boca(P[k], f.entra); if (P[k + 1]) n += boca(P[k + 1], f.sale); } if (!g || n > g.n) g = { n, o };
  }
  return g.o;
}

/* ---------- Casa de entrada: reparte los cuartos en el terreno ---------- */
const cuenta = C => C.reduce((m, r) => (m[r.t] = (m[r.t] || 0) + 1, m), {});
/* Qué hay a cada lado de un rectángulo (norte = atrás, sur = vía), en dos bits por lado: 0 otra cosa, 1 aire libre, 2 paso. */
const lados = (n, s, e, o) => n | s << 2 | e << 4 | o << 6, hayLado = k => Array.from({ length: 256 }, (_, d) => [0, 2, 4, 6].some(b => (d >> b & 3) === k)), AIRE = hayLado(1), PASO = hayLado(2);
const listas = {};
function lista(L) {                                            // tipos, áreas acumuladas y órdenes posibles de un grupo de cuartos
  const k = L.join(); if (listas[k]) return listas[k]; L = [...L]; const a = [0]; L.forEach((t, i) => a.push(a[i] + TIPOS[t].area + 1.2));
  return listas[k] = { L, T: L.map(t => TIPOS[t]), a, area: a[L.length], get ordenes() { delete this.ordenes; return this.ordenes = ordena(L).map(lista); } };
}
const ordena = L => { if (L.length < 2) return [L]; const o = [], ya = new Set(); L.forEach((t, i) => { if (!ya.has(t)) { ya.add(t); ordena([...L.slice(0, i), ...L.slice(i + 1)]).forEach(r => o.push([t, ...r])); } }); return o; };
let CRECE = 3, GASTO = 0;                                                 // cuánto cuesta agrandar de más un baño, una bodega o un garaje
function nota(T, w, h, D) {                                    // qué tan mal queda un cuarto de w × h con esos lados
  if (T.su) return notaSuite(T.su, w, h, D);
  const a = w - MURO, b = h - MURO, lo = Math.min(a, b), hi = Math.max(a, b), l = Math.log(a * b / 1e4 / T.area);
  let n = (l < 0 ? 7 : T.cre < 1 ? CRECE : 3) * l * l; if (lo < T.min) n += 9 + (T.min - lo) / 3; if (T.hondo && b < T.hondo) n += 4 + (T.hondo - b) / 25; if (hi > lo * T.prop) n += (hi / lo - T.prop) * 3.5;
  if (T.luz && !AIRE[D]) n += T.luz; if (T.fr && (D >> 2 & 3) !== 1) n += T.fr;
  if ((T.p || T.c === 'k') && !PASO[D]) n += T.c === 'l' || T.c === 'q' ? .6 : 9;
  return n;
}
/* Maneras de dividir un bloque de dormitorio con baño o walk-in. La franja privada va en uno de los cuatro lados: lado a lado, o el walk-in de paso hacia el baño. */
const FORMAS = new Map(), NOTAS = new Map();
function formas(k, w, h) {
  const c = `${k},${w},${h},${MURO}`; if (FORMAS.has(c)) return FORMAS.get(c); if (FORMAS.size > 2e4) FORMAS.clear();
  const o = k === 'suitei' ? [...corteSuite(['bano', 'vestidor'], w, h, 145), ...corteSuite(SUITE[k], w, h).map(F => { F.mas = 7; return F; })] : corteSuite(SUITE[k], w, h); FORMAS.set(c, o); return o;   // mas: lo que cuesta de entrada esa manera
}
/* L[0] es el que queda de paso cuando van en fila. ba: ancho mínimo del baño, si además hay que cruzarlo. */
function corteSuite(L, w, h, ba) {
  const o = [], min = t => (t === 'bano' && ba || TIPOS[t].min) + MURO, m = Math.max(...L.map(min)), md = 220 + MURO, a = t => (TIPOS[t].area + (t === 'bano' && ba ? .8 : 0)) * 1e4;
  for (let s = 0; s < 4; s++) {
    const lar = s % 2 ? h : w, hon = s % 2 ? w : h, caja = (t, y, d, x, l) => ({ t, ...(s === 0 ? { x, y, w: l, h: d } : s === 2 ? { x, y: h - y - d, w: l, h: d } : s === 3 ? { x: y, y: x, w: d, h: l } : { x: w - y - d, y: x, w: d, h: l }) }); if (lar < md) continue;
    const S1 = suma(L, min) <= lar ? [L, ...(L.length > 1 ? [[...L].reverse()] : [])] : [], d0 = suma(L, a) / (lar - MURO * L.length) + MURO;
    for (const d of new Set([.85, 1, 1.25].map(f => cinco(Math.max(m, d0 * f))))) if (hon - d >= md) for (const O of S1) for (const f of O.length > 1 ? [.42, .5, .58] : [1]) { const l = O.length > 1 ? cinco(topa(lar * f, min(O[0]), lar - min(O[1]))) : lar; o.push([caja('dormitorio', d, hon - d, 0, lar), caja(O[0], 0, d, 0, l), ...(O[1] ? [caja(O[1], 0, d, l, lar - l)] : [])]); }
    if (L.length > 1) { const [P, U] = L, dp = cinco(Math.max(min(P), a(P) / (lar - MURO) + MURO)), du = cinco(Math.max(min(U), a(U) / (lar - MURO) + MURO)); if (hon - dp - du >= md) { const q = [caja('dormitorio', dp + du, hon - dp - du, 0, lar), caja(P, du, dp, 0, lar), caja(U, 0, du, 0, lar)]; q.mas = .8; o.push(q); } }
  }
  return o;
}
function notaSuite(k, w, h, D) {
  const c = `${k},${w},${h},${D},${MURO},${CRECE}`; let n = NOTAS.get(c); if (n != null) return n; if (NOTAS.size > 2e5) NOTAS.clear(); n = 200;
  for (const F of formas(k, w, h)) { const t = notaForma(F, w, h, D, n); if (t < n) n = t; }
  NOTAS.set(c, n); return n;
}
function notaForma(F, w, h, D, tope) { let t = F.mas || 0; for (const q of F) { const u = q.t === 'dormitorio' ? 0 : 2; t += nota(TIPOS[q.t], q.w, q.h, lados(q.y ? u : D & 3, q.y + q.h < h ? u : D >> 2 & 3, q.x + q.w < w ? u : D >> 4 & 3, q.x ? u : D >> 6 & 3)); if (t >= tope) break; } return t; }
/* Divide los bloques de una planta ya armada, mirando qué tiene cada uno alrededor. Los cuartos de un mismo bloque llevan el mismo número en su. */
function parte(S) {
  if (!S.c.some(r => TIPOS[r.t].su)) return S; const z = S._z || zona(S); let C = S.c, n = S.n || 1, g = Math.max(0, ...C.map(r => r.su || 0));
  for (const r of S.c) if (TIPOS[r.t].su) {
    const otros = C.filter(q => q !== r), paso = otros.filter(q => LIBRE.test(q.t)); let m = null;
    const aire_ = (q, s) => { const l = S.l['pdfi'[s]], [p, w, o, t] = EJE[s % 2 ? 0 : 1], mas = s === 1 || s === 2; let d = l.t === 'v' ? 9999 : l.r + (mas ? (s === 1 ? z.W : z.H) - q[p] - q[w] : q[p]); for (const u of otros) if (!TIPOS[u.t].abierto) { const toca = Math.min(u[o] + u[t], q[o] + q[t]) - Math.max(u[o], q[o]); if (toca <= 0 || q[t] - toca >= 150) continue; const v = mas ? u[p] - q[p] - q[w] : q[p] - u[p] - u[w]; if (v >= 0) d = Math.min(d, v); } return d >= 95 ? 1 : 0; };
    for (const F of formas(r.t, r.w, r.h)) {
      let t = F.mas || 0; const P = F.map(q => ({ ...q, x: q.x + r.x, y: q.y + r.y }));
      P.forEach((q, i) => { const f = F[i], D = [f.y ? 0 : aire_(q, 0), f.x + f.w < r.w ? 0 : aire_(q, 1), f.y + f.h < r.h ? 0 : aire_(q, 2), f.x ? 0 : aire_(q, 3)]; if (q.t === 'dormitorio') { const e = Math.max(0, ...paso.map(u => contacto(q, u))); if (e < 86 + MURO) t += e < 85 ? 40 : 6; } const j = D.indexOf(0); if (j >= 0) D[j] = 2; t += nota(TIPOS[q.t], q.w, q.h, lados(D[0], D[2], D[1], D[3])); });
      if (!m || t < m.t) m = { t, P };
    }
    if (!m) { C = C.map(q => q === r ? { ...r, t: 'dormitorio' } : q); continue; }
    g++; C = [...otros, ...m.P.map((q, i) => ({ ...(i ? {} : r), ...q, ...(q.t === 'banow' ? { t: 'bano', wi: 1 } : q.t === 'vestidor' && r.t === 'suitei' ? { wi: 1 } : {}), id: i ? n++ : r.id, su: g }))];
  }
  return { ...S, c: C, n };
}
/* Lo contrario: los dormitorios que siguen junto a su baño o su walk-in, como un solo bloque. */
function grupos(C) {
  return C.filter(r => r.t === 'dormitorio' && r.su).map(d => {
    const de = t => C.find(q => q.su === d.su && q.t === t), toca = (p, q) => p && q && contacto(p, q) >= 76; let w = de('vestidor'), b = de('bano');
    if (w?.wi) { if (!toca(b, d)) b = undefined; if (!toca(w, b) && !toca(w, d)) w = undefined; } else { if (!toca(w, d)) w = undefined; if (!toca(b, d) && !toca(b, w)) b = undefined; }
    return { d, w, b, por: !!w?.wi && !!toca(w, b) };           // por: al walk-in se entra por el baño
  }).filter(g => g.w || g.b);
}
function enSuites(C) {
  const G = grupos(C), van = new Set(G.flatMap(g => [g.d, g.w, g.b])); return [...C.filter(r => !van.has(r)), ...G.map(g => ({ id: g.d.id, t: g.por || g.b?.wi && !g.w ? 'suitei' : g.w && g.b ? 'suite' : g.w ? 'suitew' : 'suiteb', ...marco([g.d, g.w, g.b].filter(Boolean)) }))];
}
/* Divide un rectángulo entre los cuartos i..j de la lista probando todos los cortes. guias y gx: paredes ya usadas a lo alto y a lo ancho, para que coincidan. */
function corta(Q, i, j, y, w, h, D, guias, tope, x = 0, gx) {
  GASTO++;
  if (j - i === 1) { const n = nota(Q.T[i], w, h, D); return n < tope ? { n } : null; }
  let g = null;
  for (let k = i + 1; k < j; k++) {
    let ma = 0, mb = 0; for (let u = i; u < j; u++) if (u < k) ma = Math.max(ma, Q.T[u].min); else mb = Math.max(mb, Q.T[u].min); ma += MURO; mb += MURO;
    for (let v = 0; v < 2; v++) {
      const T = v ? w : h; if (ma + mb > T) continue; let q = topa(cinco(T * (Q.a[k] - Q.a[i]) / (Q.a[j] - Q.a[i])), ma, T - mb);
      const L = v ? gx : guias, z = v ? x : y; if (L) for (const u of L) if (Math.abs(u - z - q) < (v ? 170 : 75) && u - z >= ma && u - z <= T - mb) { q = u - z; break; }
      const p = v ? corta(Q, i, k, y, q, h, D & ~48, guias, tope, x, gx) : corta(Q, i, k, y, w, q, D & ~12, guias, tope, x, gx); if (!p) continue;
      const s = v ? corta(Q, k, j, y, w - q, h, D & ~192, guias, tope - p.n, x + q, gx) : corta(Q, k, j, y + q, w, h - q, D & ~3, guias, tope - p.n, x, gx); if (!s) continue;
      tope = p.n + s.n; g = { n: tope, v, q, k, p, s };
    }
  }
  return g;
}
function arma(g, Q, i, j, x, y, w, h, c = []) {                // del corte a los rectángulos
  if (j - i === 1) c.push({ t: Q.L[i], x, y, w, h });
  else if (g.v) { arma(g.p, Q, i, g.k, x, y, g.q, h, c); arma(g.s, Q, g.k, j, x + g.q, y, w - g.q, h, c); }
  else { arma(g.p, Q, i, g.k, x, y, w, g.q, c); arma(g.s, Q, g.k, j, x, y + g.q, w, h - g.q, c); }
  return c;
}
function mejor(Qs, x, y, w, h, D, guias, tope) {               // el mejor orden de los cuartos dentro del rectángulo
  let g = null, q; for (const Q of Qs) { const r = corta(Q, 0, Q.L.length, y, w, h, D, guias, tope); if (r) { g = r; q = Q; tope = r.n; } }
  return g && { n: g.n, get c() { return arma(g, q, 0, q.L.length, x, y, w, h); } };
}
/* Fondos de una fila de cuartos de ancho w. Sin T devuelve el mínimo y lo cómodo; con T, los fondos que suman T. */
function fila(L, w, T) {
  const I = L.map(t => { const q = TIPOS[t], m = Math.max(q.min, cinco(q.area * 6400 / (w - MURO))) + MURO; return { m, i: Math.max(m, q.area * 1e4 / (w - MURO) + MURO), k: q.cre }; }), m = suma(I, i => i.m), d = suma(I, i => i.i);
  if (T == null) return { m, d }; if (m > T) return null;
  let s = 0, u = 0; return I.map(T <= d ? i => i.m + (i.i - i.m) * (T - m) / (d - m || 1) : i => i.i + i.k * (T - d) / suma(I, j => j.k)).map((c, j) => { s += c; const q = j === L.length - 1 ? T - u : cinco(s) - u; u += q; return q; });
}
function pila(L, x, y, w, h, n, s, e, o) {                     // cuartos uno detrás de otro; el primero queda adelante
  const f = fila(L, w, h); if (!f) return null; let v = y + h, m = 0;
  const c = L.map((t, i) => { m += nota(TIPOS[t], w, f[i], lados(i < L.length - 1 ? +(L[i + 1] === 'patio') : n, i ? +(L[i - 1] === 'patio') : s, e, o)); return { t, x, y: v -= f[i], w, h: f[i] }; });
  return { n: m, c };
}
/* Dormitorios y baños intercalados, de adelante hacia atrás. Si el costado no tiene aire, un patio ventila a los del medio. */
function intimos(d, b, aire) {
  const o = new Map(); for (const f of [j => topa(Math.round(j * d / (b + 1)), 1, d), j => topa(Math.floor(j * d / (b + 1)), 1, d), j => Math.floor((j - 1) * d / b)]) { const L = Array(d).fill('dormitorio'); for (let j = b; j; j--) L.splice(d ? f(j) : 0, 0, 'bano'); o.set(L.join(), L); }
  return [...o.values()].map(L => { const m = aire ? -1 : L.findIndex((t, i) => t === 'dormitorio' && i && i < L.length - 1); return m < 0 ? L : [...L.slice(0, m + 1), 'patio', ...L.slice(m + 1)]; });
}
const junta = (c, a, b) => { const A = c.filter(r => r.t === a), B = c.filter(r => r.t === b); return !A.length || !B.length || A.some(r => B.some(q => contacto(r, q) >= 95)); };
/* Cuartos que no tocan ningún ambiente por donde se circula: obligarían a cruzar otro cuarto. */
const encerrados = c => { const L = c.filter(q => LIBRE.test(q.t)), B = c.filter(q => q.t === 'bano'); return suma(c, u => { if (!/^(dormitorio|bano|medio|estudio|estar|suite.?)$/.test(u.t) || L.some(q => q !== u && contacto(u, q) >= 85)) return 0; return u.t === 'bano' && B.some(b => b !== u && L.some(q => contacto(b, q) >= 85)) && c.some(q => q.t === 'dormitorio' && contacto(u, q) >= 85) ? .5 : 12; }); };
/* Prueba varias maneras de armar la casa y devuelve la mejor: { n, c } o null.
   lib: costados con aire {i, d, p}. prog: cuántos cuartos de cada tipo. */
const corre_ = g => { let r; do r = g.next(); while (!r.done); return r.value; }, reparte = (...a) => corre_(reparte_(...a));   // de una sola vez; reparte_ va por partes
function* reparte_(z, lib, prog, Q = null, todas = 0) {
  if (lib.i && !lib.d) { const r = yield* reparte_(z, { i: false, d: true, p: lib.p }, prog, Q && Q.map(q => ({ ...q, x: z.W - q.x })), todas), v = r => ({ ...r, c: r.c.map(q => ({ ...q, x: z.W - q.x - q.w })) }); return r && (todas ? r.map(v) : v(r)); }
  const W = z.W, H = Math.floor(z.H / 5) * 5, de = (...L) => L.flatMap(t => Array(prog[t] || 0).fill(t)), D = prog.dormitorio || 0, B = prog.bano || 0;
  const frente = de('garaje', 'local'), extra = de('medio', 'bodega', 'estudio', 'patio', 'estar', 'vestidor'), serv = de('cocina', 'lavanderia'), social = de('salacomedor', 'comedor', 'escalera', 'sala', 'recibidor', 'porche'), comer = prog.comedor ? 'comedor' : prog.salacomedor ? 'salacomedor' : 'sala', SU = de('suite', 'suiteb', 'suitew', 'suitei', 'suitej');
  if (!social.length || W < 240 || H < 285) return null;
  const O = +lib.i, E = +lib.d, N = +lib.p, M = [], cab = todas ? 16 : 6, tope = () => M.length < cab ? 60 : M[cab - 1].n, SO = [lista(social)], firma = c => c.map(r => [Math.round((r.y + r.h / 2) / 190), Math.round((r.x + r.w / 2) / 190), r.t]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(r => r[2]).join();
  function guarda(n, c) {
    if (n >= tope()) return; if (Q) n += lejosDe(c, Q, z.H - Math.max(...c.map(r => r.y + r.h))); n += encerrados(c); if (!junta(c, 'cocina', comer)) n += 8; if (!junta(c, 'cocina', 'lavanderia') && !junta(c, 'pasillo', 'lavanderia')) n += 5;
    if (n < tope()) { if (todas) { const f = firma(c), i = M.findIndex(m => m.f === f); if (i >= 0) { if (M[i].n <= n) return; M.splice(i, 1); } M.push({ n, c, f }); } else M.push({ n, c }); M.sort((a, b) => a.n - b.n); if (M.length > cab) M.pop(); }
  }
  const anchos = [...new Set([780, 900, 1080].map(v => Math.min(W, v)))], pierde = w => (W - w) / 500, hondos = (m, d) => [...new Set([d, d * .9, d * 1.12].map(v => cinco(topa(v, m, H))))].filter(v => v >= m && v <= H);

  /* A. Lo íntimo en una franja junto al costado con aire; lo social al otro lado, y lo que sobra atrás con pasillo. */
  for (const wt of anchos) for (const wp of [300, 270, 285, 315, 330, 360]) {
    if (wt - wp < 285 || wp > wt * .56) continue; yield;
    for (let dq = 0; dq <= (wt - wp > 600 ? 2 : 1) && dq < Math.max(D, 1); dq++) for (let bq = 0; bq <= 1 && bq <= B; bq++) for (const [L, SB] of intimos(D - dq, B - bq, lib.d).flatMap(L => SU.length ? [[[...L, ...SU], []], [[...SU, ...L], []], [L, SU]] : [[L, []]])) for (const tres of wt - wp >= 555 ? [1, 0] : [0]) {
      const LP = tres ? L : [...frente, ...L], LB = [...(tres ? [] : serv), ...extra, ...SB, ...de('dormitorio').slice(0, dq), ...de('bano').slice(0, bq)], LS = tres ? [...frente, ...serv] : []; if (!LP.length || LB.length > 5 || (tres && !LS.length)) continue;
      const f = fila(LP, wp); if (f.m > H) continue; const QB = lista(LB), GB = LB.length > 4 ? [QB, lista([...LB].reverse())] : QB.ordenes;
      const ws = tres ? cinco(topa(lista(LS).area * 1e4 / Math.max(800, f.d) + 15, prog.garaje ? 285 : 240, 330)) : 0, wq = wt - wp - ws; if (wq < 285) continue;
      for (const h of hondos(f.m, Math.max(f.d, ws ? fila(LS, ws).d : 0))) {
        const P = pila(LP, wt - wp, 0, wp, h, N, 1, E, 2); if (!P || P.n >= tope()) continue;
        const Q = ws ? pila(LS, 0, 0, ws, h, N, 1, 2, O) : { n: 0, c: [] }; if (!Q || P.n + Q.n >= tope()) continue;
        const cortes = P.c.map(r => r.y), ult = P.c[P.c.length - 1];
        for (const yf of LB.length ? cortes : [0]) {
          const hf = h - yf; if (hf < 285 || (LB.length && yf < 150)) continue;
          const F = mejor(SO, ws, yf, wq, hf, lados(LB.length ? 2 : N, 1, 2, ws ? 2 : O), cortes, tope() - P.n - Q.n); if (!F) continue;
          const lejos = P.c.filter(r => TIPOS[r.t].p && !/garaje|local/.test(r.t) && r.y + r.h - yf < 100);
          for (const modo of !lejos.length ? [0] : ult.t === 'dormitorio' && lejos.length > 1 ? [2, 1] : [1]) {   // 0 sin pasillo, 1 pasillo hasta el fondo, 2 el último dormitorio remata el pasillo
            const wb = wq - (modo ? KP : 0), cola = modo === 2 ? ult.h : 0; if ((LB.length && wb < 165) || (modo && yf - cola < 95)) continue;
            const n = P.n + Q.n + F.n + pierde(wt) + (modo ? .4 + (yf - cola) * KP / 4e4 : 0), G = LB.length ? mejor(GB, ws, 0, wb, yf, lados(N, 2, modo ? 2 : 0, ws ? 0 : O), cortes, tope() - n) : { n: 0, c: [] }; if (!G) continue;
            guarda(n + G.n, [...F.c, ...G.c, ...P.c.map(r => r === ult && cola ? { ...r, x: r.x - KP, w: r.w + KP } : r), ...Q.c, ...(modo ? [{ t: 'pasillo', x: ws + wb, y: cola, w: KP, h: yf - cola }] : [])]);
          }
        }
      }
    }
  }
  /* B. Lo social adelante a todo el ancho; lo íntimo atrás, a los lados de un pasillo. C. Igual, pero sin pasillo: todo da a lo social. */
  const co = prog.cocina || 0, QF = lista([...serv.slice(0, co), ...social, ...frente]), LA = [...serv.slice(co), ...extra, ...SU], OF = QF.L.length > 4 ? [QF, lista([...QF.L].reverse())] : QF.ordenes, memo = {};
  function delante(wt, hb, hf, px) {                           // lo social en la banda de adelante; el pasillo tiene que salir a la sala o al comedor
    const k = wt + ',' + hf; if (!(k in memo)) memo[k] = mejor(OF, 0, 0, wt, hf, lados(2, 1, E, O), null, 40); const g = memo[k]; if (!g) return null;
    const c = memo[k + 'c'] ||= g.c; return { n: g.n + (px != null && c.some(r => !r.y && r.x < px && px < r.x + r.w && !/sala|comedor/.test(r.t)) ? 9 : 0), c: c.map(r => ({ ...r, y: r.y + hb })) };
  }
  for (const wt of anchos) {
    const hf0 = QF.area * 1e4 / wt, frentes = hb => [...new Set([hf0, hf0 * .85, H - hb].map(v => cinco(topa(v, 285, H - hb))))];
    for (const xc of [0, 255, 285, 315, 345]) {
      const wr = wt - xc - KP; if (wr < 225 || wr > 445 || (xc && wt < 600)) continue; yield;
      for (let dl = 0; dl <= (xc ? D : 0); dl++) for (let bl = 0; bl <= (xc ? B : 0); bl++) {
        if (xc && !(dl + bl)) continue;
        const A = xc ? [...LA, ...de('bano').slice(0, bl), ...de('dormitorio').slice(0, dl)] : [];
        for (const R0 of xc ? [[...de('bano').slice(bl), ...de('dormitorio').slice(dl)]] : intimos(D, B, lib.d).map(L => [...LA, ...L])) {
          if (!R0.length) continue; const a = fila(R0, wr), b = A.length ? fila(A, xc) : { m: 0, d: 0 }, m = Math.max(a.m, b.m); if (m > H - 285) continue;
          for (const hb of new Set([Math.max(a.d, b.d), A.length ? (a.d + b.d) / 2 : a.d * .88, m].map(v => cinco(topa(v, m, H - 285))))) {
            if (hb > H - 285) continue;
            const R = pila(R0, xc + KP, 0, wr, hb, N, 0, E, 2), Q = A.length ? pila(A, 0, 0, xc, hb, N, 0, 2, O) : { n: 0, c: [] }; if (!R || !Q || R.n + Q.n >= tope()) continue;
            const ult = R.c[R.c.length - 1];
            for (const modo of ult.t === 'dormitorio' && R.c.length > 1 ? [1, 0] : [0]) {
              const cola = modo ? ult.h : 0; if (hb - cola < 95 || (modo && Q.c.some(q => q.y + q.h < cola + 95))) continue;
              for (const hf of frentes(hb)) { const F = delante(wt, hb, hf, xc + KP / 2), n = F && F.n + R.n + Q.n + pierde(wt) + .4 + (hb - cola) * KP / 4e4; if (F && n < tope()) guarda(n, [...F.c, ...R.c.map(r => r === ult && modo ? { ...r, x: r.x - KP, w: r.w + KP } : r), ...Q.c, { t: 'pasillo', x: xc, y: cola, w: KP, h: hb - cola }]); }
            }
          }
        }
      }
    }
    const QT = lista([...LA, ...de('bano', 'dormitorio')]); if (!QT.L.length || QT.L.length > 5) continue; const hb0 = QT.area * 1e4 / wt;
    for (const hb of new Set([hb0, hb0 * .88, hb0 * 1.12, 330, 235].map(v => cinco(topa(v, 235, H - 285))))) { if (hb > H - 285) continue; const T = mejor(QT.ordenes, 0, 0, wt, hb, lados(N, 2, E, O), null, tope()); if (T) for (const hf of frentes(hb)) { const F = delante(wt, hb, hf), n = F && F.n + T.n + pierde(wt); if (F && n < tope()) guarda(n, [...F.c, ...T.c]); } }
  }
  /* De las mejores, gana la que además resuelve bien puertas y ventanas. */
  let g = null; const T_ = [], S = { a: 9999, b: 9999, np: 1, k: 0, pl: [], pa: [ME, MI], co: [CA, CB], es: ES, al: AL, vo: {}, l: { f: { t: 'v', r: 300 }, p: { t: 'l', r: N * 200 }, i: { t: 'l', r: O * 200 }, d: { t: 'l', r: E * 200 } }, _z: z };
  z = { ...z, X0: 0, Y0: 0, X1: W, Y1: z.H, g: { x: [], y: [] } }; S._z = z;
  for (const m of M) {
    if (g && m.n >= g.n && !todas) break; if (todas) yield; const f = z.H - Math.max(...m.c.map(r => r.y + r.h)), c = parte({ ...S, n: m.c.length + 1, c: m.c.map((q, i) => ({ ...q, id: i + 1, y: q.y + f })) }).c, V = vanos({ ...S, c }), R = Object.fromEntries(c.map(r => [r.id, r.t]));
    const n = m.n + suma(revisa({ ...S, c }, V), a => ({ acceso: 12, luz: 3, min: 3, frente: 20 })[a.k] || 0) + ingresoMal({ ...S, c }, V) + suma(V.filter(v => v.k === 'p' && v.n[0] != null && v.n[1] != null), v => Math.max(0, 5 - (PASA[R[v.de]]?.[R[v.n[0] === v.de ? v.n[1] : v.n[0]]] || 0)) * .7);
    if (g && n >= g.n && !todas) continue; const G = columnas({ ...S, c }), t = n + G.sueltas * 2 + (G.luz > TOPE ? 2 : 0) + 12 * G.tapa; T_.push({ n: t, m: m.n, c }); if (!g || t < g.n) g = { n: t, c };
  }
  return todas ? T_.sort((a, b) => a.n - b.n) : g;
}
/* Programas de más completo a más sencillo; el número es lo que cuesta renunciar a algo. */
const CASAS = [['scklbbddd', 1], ['sckbbddd', 3], ['scklbddd', 4], ['uklbddd', 6], ['scklbdd', 7], ['uklbdd', 8], ['ukbdd', 10], ['uklbd', 14.5], ['ukbd', 15]];
const programa = s => [...s].reduce((m, c) => (m[LETRA[c]] = (m[LETRA[c]] || 0) + 1, m), {});
const aires = S => ({ i: aire(S.l.i) >= 100, d: aire(S.l.d) >= 100, p: aire(S.l.p) >= 100 });
function casa(S) { if (S.es.lb) S = { ...S, es: { ...S.es, lb: undefined } };                                             // la casa que se ubica sola al escribir el terreno
  if (S.np > 1) return casaPisos(S);
  const z = zona(S), A = z.W * z.H / 1e4; let g = null, k = 0;
  for (const [s, cuesta] of CASAS) {
    if (g && cuesta >= g.n) continue;
    if (lista([...s].map(c => LETRA[c])).area * (s.length > 6 ? 1.05 : .8) > A) continue;
    const r = reparte(z, aires(S), programa(s)); if (r && (!g || r.n + cuesta < g.n)) g = { n: r.n + cuesta, c: r.c, s }; if (r && ++k > 2) break;
  }
  const D = g && { ...S, c: g.c, n: g.c.length + 1, _s: g.s, _n: g.n }; return D && !sinPaso(D).length ? D : { ...S, c: [], n: 1 };   // si a algún cuarto no hay cómo entrar, ahí no cabe
}

/* ---------- Dos y tres plantas ---------- */
/* Con la escalera fija, cada planta se arma en franjas: atrás (B), al medio junto al pasillo (M), al otro lado de la escalera (O) y adelante (F). */
const DONDE = [
  { sala: 'F', salacomedor: 'F', comedor: 'BF', cocina: 'BFM', lavanderia: 'BMO', medio: 'MBFO', bano: 'MBFO', dormitorio: 'BF', estudio: 'FBM', garaje: 'F', local: 'F', porche: 'F', recibidor: 'F', bodega: 'MOB', patio: 'BO', estar: 'BF', vestidor: 'MB', suite: 'BF', suiteb: 'BF', suitew: 'BF', suitei: 'BF', suitej: 'BF' },
  { dormitorio: 'BF', bano: 'MBFO', medio: 'MBFO', balcon: 'FB', terraza: 'FB', estar: 'FBM', estudio: 'FBM', vestidor: 'MBF', lavanderia: 'MBO', bodega: 'MOB', cocina: 'BF', comedor: 'BF', sala: 'FB', salacomedor: 'FB', suite: 'BF', suiteb: 'BF', suitew: 'BF', suitei: 'BF', suitej: 'BF' }
];
function entrada(p, C, hall, Z) {// cuánto cuesta entrar a un cuarto en esa posición
  const pide = abre(p.t), toca = t => C.some(q => q !== p && t.test(q.t) && contacto(p, q) >= pide), h = [].concat(hall).some(q => contacto(p, q) >= pide);
  if (TIPOS[p.t].su) {                                         // Z: la franja. El dormitorio del bloque tiene que tocar el hall; cuenta lo que se pierda al voltearlo para eso
    const H = [].concat(hall), so = C.filter(q => /^(sala|comedor|salacomedor|estar)$/.test(q.t)), { D } = Z, d = lados(p.y ? 0 : D & 3, p.y + p.h < Z.h ? 0 : D >> 2 & 3, p.x + p.w < Z.x + Z.w ? 0 : D >> 4 & 3, p.x > Z.x ? 0 : D >> 6 & 3), n0 = notaSuite(p.t, p.w, p.h, d); let m = 20;
    for (const F of formas(p.t, p.w, p.h)) { const q = { ...F[0], x: F[0].x + p.x, y: F[0].y + p.y }, c = H.some(u => contacto(q, u) >= pide) ? 0 : so.some(u => contacto(q, u) >= pide) ? 0 : 20; if (c < m) m = Math.min(m, c + Math.max(0, notaForma(F, p.w, p.h, d, 99) - n0)); } return m;
  }
  if (p.t === 'recibidor') return h || toca(/^(sala|salacomedor)$/) ? 0 : toca(/comedor/) ? 1 : 20;
  if (p.t === 'cocina') return toca(/comedor/) ? 0 : h || toca(/^sala$/) ? 5 : 20; if (h) return 0; if (p.t === 'lavanderia' && toca(/cocina/)) return 0;
  if (/balcon|terraza/.test(p.t)) return toca(/dormitorio|estar|sala/) ? 0 : 9; if (/vestidor|bano/.test(p.t) && toca(/dormitorio/)) return 1.2;
  if (/^(dormitorio|bano|medio|estudio)$/.test(p.t) && toca(/^(sala|salacomedor|estar)$/)) return 0;   // a la sala o a la sala de estar se abren igual que al hall
  return toca(/^(sala|comedor|salacomedor|estar)$/) ? .4 : /porche|garaje|local|patio/.test(p.t) ? 0 : 20;
}
/* Q: dónde estaba cada cuarto; cuesta alejarlo de ahí. */
const lejosDe = (C, Q, dy = 0) => Q ? suma(C, u => { let m = 5; for (const q of Q) if (q.t === u.t) m = Math.min(m, Math.hypot(u.x + u.w / 2 - q.x, u.y + dy + u.h / 2 - q.y) / 100); return m * .9; }) : 0;
/* R: contorno { x0, y0, x1, y1 }. E: escalera. A: lados con aire { n, s, e, o }. k: 0 baja, 1 altas. ya: memoria entre llamadas. */
function porBandas(R, E, A, k, prog, tope = 60, ya = new Map(), pie = false, hacia = 0, sitios = null) {
  const der = R.x1 - E.x - E.w, izq = E.x - R.x0, lado = hacia > 0 && der >= KP ? 1 : hacia < 0 && izq >= KP ? -1 : der >= izq ? 1 : -1, libre = lado > 0 ? der : izq, hayB = E.y - R.y0 >= 135, hayF = R.y1 - E.y - E.h >= 135, m0 = hayB ? E.y : R.y0, m1 = hayF ? E.y + E.h : R.y1, w = R.x1 - R.x0; if (libre < KP) return null;
  const largo = E.h > 480, van = t => DONDE[k][t] + (largo && /dormitorio|suite|comedor|cocina|estudio|estar/.test(t) && !DONDE[k][t].includes('M') ? 'M' : ''), L = Object.keys(prog).filter(t => t !== 'escalera' && t !== 'pasillo' && prog[t] && DONDE[k][t]).sort((a, b) => DONDE[k][a].length - DONDE[k][b].length).flatMap(t => Array(prog[t]).fill(t)); let g = null;
  for (const wh of new Set([KP, 150, 195, 240].filter(v => v === KP || v <= libre).map(v => libre - v < 120 ? libre : v))) {
    const hall = { t: 'pasillo', x: lado > 0 ? E.x + E.w : E.x - wh, y: m0, w: wh, h: m1 - m0 }, xm = lado > 0 ? hall.x + wh : R.x0, xo = lado > 0 ? R.x0 : E.x + E.w, gx = [hall.x + wh / 2, hall.x, hall.x + wh], reg = {
      B: { x: R.x0, y: R.y0, w, h: hayB ? E.y - R.y0 : 0, D: lados(A.n, 2, A.e, A.o) }, F: { x: R.x0, y: m1, w, h: hayF ? R.y1 - m1 : 0, D: lados(2, A.s, A.e, A.o) },
      M: { x: xm, y: m0, w: libre - wh, h: m1 - m0, D: lados(hayB ? 0 : A.n, hayF ? 0 : A.s, lado > 0 ? A.e : 2, lado > 0 ? 2 : A.o) }, O: { x: xo, y: m0, w: lado > 0 ? izq : der, h: m1 - m0, D: lados(hayB ? 0 : A.n, hayF ? 0 : A.s, lado > 0 ? 0 : A.e, lado > 0 ? A.o : 0) } };
    const usa_ = { B: [], F: [], M: [], O: [] }, vale = l => reg[l].w >= 105 && reg[l].h >= 105;
    function franja(l) {                                       // lo mejor que se puede hacer con esos cuartos en esa franja
      const q = reg[l], T = usa_[l], a = q.w * q.h / 1e4; if (!T.length) return { n: a > .3 ? (l === 'M' || l === 'O' ? a * .9 : 8 + a * .5) : 0, c: [] };
      const c = `${l}${q.x},${q.w},${q.h},${q.D},${hall.x},${wh},${k},${pie},${T.join()}`; if (ya.has(c)) return ya.get(c); let v = null; const Q = lista(T), p = a / Q.area;
      if (p > .58 && p < (largo ? 2.3 : l === 'M' || l === 'O' ? 3.4 : 2.3)) { const lo = { ...hall, y: hall.y - q.y }; for (const o of Q.ordenes) for (const G of T.length > 1 ? [gx, null] : [null]) { const r = corta(o, 0, T.length, 0, q.w, q.h, q.D, null, v ? v.n : 40, q.x, G); if (!r) continue; const C = arma(r, o, 0, T.length, q.x, 0, q.w, q.h), n = r.n + lejosDe(C, sitios, q.y) + suma(C, u => entrada(u, C, lo, q)) + (pie && l === 'F' && !C.some(u => (CIRCULA[u.t] || 0) >= 1 && u.y === 0 && Math.min(u.x + u.w, E.x + E.w) - Math.max(u.x, E.x) >= 90) ? 18 : 0); if (!v || n < v.n) v = { n, c: C }; } }
      ya.set(c, v); return v;
    }
    const base = .4 + wh * hall.h / 3e4;
    (function reparto(i, min) {
      if (i === L.length) { let n = base; const c = []; for (const l of 'FBMO') { const f = franja(l); if (!f || (n += f.n) >= tope) return; for (const r of f.c) c.push({ ...r, y: r.y + reg[l].y }); } const B = c.filter(r => r.t === 'bano'); if (B.length && c.filter(r => r.t === 'dormitorio').length > 1 && !B.some(b => contacto(b, hall) >= 90 || c.some(q => LIBRE.test(q.t) && contacto(b, q) >= 90))) { n += 14; if (n >= tope) return; } tope = n; g = { n, c: [...c, hall] }; return; }   // al menos un baño se abre al hall
      const t = L[i], O = van(t); for (let j = i && L[i - 1] === t ? min : 0; j < O.length; j++) { const l = O[j]; if (!vale(l) || usa_[l].length > 3) continue; usa_[l].push(t); reparto(i + 1, j); usa_[l].pop(); }
    })(0, 0);
  }
  return g;
}
const BAJAS = [['scklbd', 0], ['scklme', .6], ['scklm', 1.6], ['sckbd', 2.2], ['sckm', 3.4], ['sckb', 3.8], ['uklm', 4.4], ['ukm', 5.6], ['ukb', 6], ['ukl', 9], ['uk', 11]], ALTAS = [['dddbbn', 0], ['dddbbr', .4], ['dddbb', .7], ['dddbn', 2.4], ['dddb', 3], ['ddbbn', 3.4], ['ddbbr', 3.6], ['ddbb', 4], ['ddbn', 5.2], ['ddb', 6], ['dbr', 10], ['db', 11]], TERCERAS = [['ddbx', 0], ['ddbbx', .4], ['dbrx', .6], ['dbx', 2.4], ['rbx', 3], ['ddb', 3], ['db', 6], ['x', 9]];
function mejorPrograma(P, R, E, A, k, ya, pie, tope = 60) {                    // prueba los programas que caben por área y se queda con el mejor
  const a = (R.x1 - R.x0) * (R.y1 - R.y0) / 1e4 - E.w * E.h / 1e4 - 2.5; let g = null;
  for (const [s, c] of P) { if (c >= (g ? g.n : tope)) continue; const q = lista([...s].map(l => LETRA[l])).area; if (q * .74 > a || q * 1.9 < a) continue; const r = porBandas(R, E, A, k, programa(s), (g ? g.n : tope) - c, ya, pie); if (r) g = { n: r.n + c, c: r.c, s }; } return g;
}
function casaPisos(...a) { return conAlas(casaPisos$, a); }
function casaPisos$(S, suyo = []) {                             // suyo: cuartos que ya eligió la persona en cada planta, en letras
  const z = zona(S.k ? enPlanta(S, 0) : S), lib = aires(S), gira = lib.i && !lib.d, m = medidaEsc(), recta = ES.t === 'R', pie = recta || ES.t === 'L', [ew, eh] = pie ? [m.A + MURO, m.L + MURO + (recta ? KP : 0)] : [m.L + MURO, m.A + MURO], { W, H } = z, v = { f: volado(S, 'f'), p: volado(S, 'p'), i: volado(S, gira ? 'd' : 'i'), d: volado(S, gira ? 'i' : 'd') }, A = { n: +lib.p, s: 1, e: +(gira ? lib.i : lib.d), o: +(gira ? lib.d : lib.i) }, ya = new Map(), progs = suyo.map(q => [[q, 0]]); let C = [];
  const hbs = [...(recta ? [290, 0, 340] : [330, 290, 385]), ...(suyo.length ? [480] : [])], hfs = [355, 305, 420, ...(suyo.length ? [520] : [])], anchos = [...new Set([600, 690, 785, 900].map(q => Math.min(W, q)))];
  const prueba = (w, hb, hf) => {
    const h = hb + eh + hf; if (h > H || ew + KP > w) return 99; const E = { t: 'escalera', x: 0, y: hb, w: ew, h: eh }, m0 = (W - w) / 450, g = mejorPrograma(progs[0] || BAJAS, { x0: 0, y0: 0, x1: w, y1: h }, E, A, 0, ya, pie, (C.length < 7 ? 60 : C[6].n) - m0); if (!g) return 60;
    C.push({ n: g.n + m0, P: [g], E, w, h }); C.sort((a, b) => a.n - b.n).splice(7); return g.n + m0;
  };
  const orden = anchos.map(w => [prueba(w, hbs[0], hfs[0]), w]).sort((a, b) => a[0] - b[0]), buenos = orden[0][0] < 60 ? orden.slice(0, 2) : orden;   // primero el fondo medio; los demás, solo con los dos mejores anchos
  for (const [, w] of buenos) for (const hb of hbs) for (const hf of hfs) if (hb !== hbs[0] || hf !== hfs[0]) prueba(w, hb, hf);
  if (!C.length) for (const w of anchos) for (const hf of new Set([355, 305, 420, cinco(topa(H - eh, 285, 480))])) prueba(w, 0, hf);   // lote corto: la escalera se arrima al fondo
  let g = null;
  for (const c of C) {
    const R = { x0: -v.i, y0: -v.p, x1: c.w + v.d, y1: c.h + v.f }; for (let k = 1; k < S.np; k++) { const p = mejorPrograma(progs[k] || (k === 1 ? ALTAS : TERCERAS), R, c.E, A, 1, ya, pie && k < S.np - 1, g ? Math.min(60, g._n - c.n) : 60); if (!p) { c.n = 99; break; } c.P.push(p); c.n += p.n; } if (c.n > 60) continue;
    const nucleo = recta ? [{ ...c.E, y: c.E.y + KP, h: c.E.h - KP }, { t: 'pasillo', x: c.E.x, y: c.E.y, w: c.E.w, h: KP }] : [c.E]; let id = 1; const D = { ...S, k: 0, pl: c.P.map(p => [...p.c, ...nucleo].map(r => ({ t: r.t, x: gira ? W - r.x - r.w : r.x, y: r.y + H - c.h, w: r.w, h: r.h, id: id++ }))) }; D.c = D.pl[0]; D.n = id; Object.assign(D, partesD(D));
    for (let k = 0; k < S.np; k++) { const q = enPlanta(D, k), N = Object.fromEntries(q.c.map(r => [r.id, r.t])), V = vanos(q); c.n += suma(revisa(q, V), a => ({ acceso: 10, luz: 3, min: 3, aire: 6 })[a.k] || 0) + suma(V.filter(u => u.k === 'p' && u.n[0] != null && u.n[1] != null), u => Math.max(0, 5 - (PASA[N[u.de]]?.[N[u.n[0] === u.de ? u.n[1] : u.n[0]]] || 0)) * .6); }
    const G = columnas(D); if (G) c.n += G.sueltas * 1.5 + (G.luz > TOPE ? 2 : 0) + 10 * G.tapa; if (!g || c.n < g._n) g = { ...D, _n: c.n, _s: c.P.map(p => p.s).join('/') };
  }
  return g && plantas(g).every((_, k) => !trabada(enPlanta(g, k))) ? enPlanta(g, Math.min(S.k, S.np - 1)) : { ...S, k: 0, c: [], pl: [[]], n: 1 };
}
/* ---------- La casa con los ambientes que pide la persona ---------- */
const ocupan = f => suma(Object.entries(f), ([t, n]) => n * (TIPOS[t].area + 1.2)), abre = t => (/bano|medio|bodega|lavanderia|vestidor/.test(t) ? 76 : 86) + MURO;   // m² que piden, con sus paredes; y cuánta pared hace falta para que entre la puerta
/* Una planta alrededor de la escalera (E). El hall sale a su lado y puede seguir como pasillo hacia atrás o hacia el frente:
   B y F, franjas a todo el ancho, atrás y adelante; I y J, detrás y delante de la escalera; M, al otro lado del hall; O, al otro lado de la escalera.
   En casas angostas el pasillo también dobla junto a la escalera (en vez de I o J), para que dos cuartos a lo ancho tengan entrada. */
function porZonas(R, E, A, k, prog, { tope = 60, ya = new Map(), pie = false, hacia = 0, sitios = null } = {}) {
  const der = R.x1 - E.x - E.w, izq = E.x - R.x0, lado = hacia > 0 && der >= KP ? 1 : hacia < 0 && izq >= KP ? -1 : der >= izq ? 1 : -1, libre = lado > 0 ? der : izq; if (libre < KP) return null;
  const e0 = E.y, e1 = E.y + E.h, hb = e0 - R.y0, hf = R.y1 - e1, w = R.x1 - R.x0, T = Object.keys(prog).filter(t => prog[t] && t !== 'escalera' && t !== 'pasillo'), N = T.map(t => prog[t]), cuantos = suma(T, t => prog[t] * (SUITE[t] ? 2 : 1)), Y = T.map(t => TIPOS[t].area + 1.2), [co_, c1_, c2_] = ['cocina', 'comedor', 'salacomedor'].map(t => T.indexOf(t)); if (T.some(t => !DONDE[k][t])) return null;
  const lim = GASTO + 9e5, largo = cuantos > 3 || (!k && !T.some(t => /^(sala|salacomedor|comedor)$/.test(t))), hasta = (h, borde, e, s, pie) => h < 135 ? [[borde, 0]] : !largo ? [[e, 0]] : [[e, 0], ...(pie ? [] : [[borde, 0], ...(h >= 435 ? [[borde + s * 315, 0]] : [])]), ...(h >= KP + 235 ? [[e - s * KP, 1]] : [])], P0 = hasta(hb, R.y0, e0, 1), P1 = hasta(hf, R.y1, e1, -1, pie); let g = null;
  for (const wh of new Set([KP, 150, 210, 250].filter(v => v === KP || v <= libre).map(v => libre - v < 120 ? libre : v))) for (const [c0, d0] of P0) for (const [c1, d1] of P1) {
    if (c1 - c0 > Math.max(E.h, 300) && wh > 150 && wh < libre || c0 < e0 && c1 > e1 && hb >= 135 && hf >= 135 && (d0 && d1 ? cuantos < 5 : cuantos < 8)) continue; const hall = { t: 'pasillo', x: lado > 0 ? E.x + E.w : E.x - wh, y: c0, w: wh, h: c1 - c0 }, xc = lado > 0 ? R.x0 : hall.x + wh, wc = w - libre, H = [hall, ...(d0 ? [{ t: 'pasillo', x: xc, y: c0, w: wc, h: KP }] : []), ...(d1 ? [{ t: 'pasillo', x: xc, y: e1, w: wc, h: KP }] : [])], base = .4 + suma(H, q => q.w * q.h) / 3e4 + (H.length - 1) * 2.2 + Math.max(0, wh - 150) * Math.max(0, hall.h - 240) / 6e3; if (base >= tope) continue;
    const atras = c0 === R.y0 ? A.n : 0, frente = c1 === R.y1 ? A.s : 0, mi = lado > 0 ? [A.e, 2] : [2, A.o], co = lado > 0 ? [2, A.o] : [A.e, 2], Z = [
      ['O', lado > 0 ? R.x0 : E.x + E.w, e0, lado > 0 ? izq : der, E.h, lados(hb < 135 ? A.n : 0, hf < 135 ? A.s : 0, lado > 0 ? 0 : A.e, lado > 0 ? A.o : 0)], ...(d0 ? [] : [['I', xc, c0, wc, e0 - c0, lados(atras, 0, ...co)]]), ...(d1 ? [] : [['J', xc, e1, wc, c1 - e1, lados(0, frente, ...co)]]),
      ['M', lado > 0 ? hall.x + wh : R.x0, c0, libre - wh, c1 - c0, lados(atras, frente, ...mi)], ['B', R.x0, R.y0, w, c0 - R.y0, lados(A.n, 2, A.e, A.o)], ['F', R.x0, c1, w, R.y1 - c1, lados(2, A.s, A.e, A.o)]].map(([l, x, y, a, h, D]) => ({ l, x, y, w: a, h, D, a: a * h / 1e4 })).filter(q => q.a > .3);
    const va = (q, t) => { const D = DONDE[k][t], alto = q.h > 480; return Math.min(q.w, q.h) >= TIPOS[t].min + MURO - 5 && (/[BFO]/.test(q.l) ? D.includes(q.l) : q.l === 'I' ? /[BMO]/.test(D) : q.l === 'J' ? /[FMO]/.test(D) : D.includes('M') || (alto && (!/garaje|local|porche|recibidor|balcon|terraza/.test(t) || c1 === R.y1))) && !(/garaje|local|porche|recibidor/.test(t) && q.l !== 'F' && !frente); };
    for (const q of Z) {                     // grupos de cuartos que entran por área en cada zona, del que mejor la llena al que peor
      const max = /[BF]/.test(q.l) ? 2.3 : 3.4, L = [], v = T.map(() => 0), P = T.map((t, i) => va(q, t) ? N[i] : 0); q.nada = /[BF]/.test(q.l) ? 8 + q.a * .5 : q.a * .9;
      (function sub(i, ar, n, lo) { if (i === T.length) { if (n && ar * max >= q.a && (q.w >= 270 || lo <= q.h)) { const l = Math.log(q.a / ar); L.push({ v: [...v], n, lb: n * (l < 0 ? 7 : 3) * l * l * .75 + (v[co_] && !v[c1_] && !v[c2_] ? 5 : 0) }); } return; } for (let c = 0; c <= P[i] && n + c <= 4; c++) { const x = ar + c * Y[i]; if (x * .58 > q.a) break; v[i] = c; sub(i + 1, x, n + c, lo + c * (TIPOS[T[i]].min + MURO)); } v[i] = 0; })(0, 0, 0, 0);
      q.L = L.sort((a, b) => a.lb - b.lb).slice(0, 18); q.min = Math.min(q.nada, L.length ? L[0].lb : 99);
    }
    if (!Z.length) continue; Z.forEach((q, i) => { q.resto = suma(Z.slice(i + 1), u => u.min); }); const gx = [hall.x + wh / 2, hall.x, hall.x + wh], gy = [e0, e1];
    const zona_ = (q, v, max) => {                             // lo mejor que se puede hacer con esos cuartos en esa zona, si cuesta menos que max
      const L = T.flatMap((t, i) => Array(v[i]).fill(t)), franja = /[BF]/.test(q.l), Gy = franja ? null : gy.map(v => v - q.y), c = `${q.l}${q.x},${q.w},${q.h},${q.D},${hall.x},${wh},${k},${pie},${q.l === 'B' ? d0 : q.l === 'F' ? d1 : Gy},${sitios ? q.y : ''},${L.join()}`, h = ya.get(c); if (h && (h.c || h.n >= max)) return h.c && h; let m = null; const Q = lista(L); const lo = H.map(u => ({ ...u, y: u.y - q.y }));
      for (const G of L.length > 1 ? [1, 0] : [0]) if (G || !m || m.n > 3) for (const o of Q.ordenes) { const r = corta(o, 0, L.length, 0, q.w, q.h, q.D, G ? Gy : null, m ? m.n : max, q.x, G && franja ? gx : null); if (!r) continue; const C = arma(r, o, 0, L.length, q.x, 0, q.w, q.h), n = r.n + lejosDe(C, sitios, q.y) + suma(C, u => entrada(u, C, lo, q) + (!k && u.y + u.h === q.h && (q.D >> 2 & 3) === 1 ? ATRAS[u.t] || 0 : 0) + (!k && A.n === 1 && u.t === 'lavanderia' && !(u.y === 0 && (q.D & 3) === 1) ? 9 : 0)) + (pie && q.l === 'F' && !C.some(u => (CIRCULA[u.t] || 0) >= 1 && u.y === 0 && Math.min(u.x + u.w, E.x + E.w) - Math.max(u.x, E.x) >= 90) ? 18 : 0); if (n < (m ? m.n : max)) m = { n, c: C }; }
      ya.set(c, m || { n: max }); return m;
    };
    const van = []; (function reparto(i, R_, n) {
      if (n >= tope || GASTO > lim) return; if (i === Z.length) {
        if (R_.some(v => v)) return; const c = van.flat(), B = c.filter(r => r.t === 'bano'); if (B.length && c.filter(r => r.t === 'dormitorio').length > 1 && !B.some(b => H.some(q => contacto(b, q) >= 91) || c.some(q => LIBRE.test(q.t) && contacto(b, q) >= 91))) n += 14;   // al menos un baño se abre al hall
        if (!k && c1 !== R.y1 && !c.some(r => /^(sala|salacomedor|comedor|recibidor|porche)$/.test(r.t) && r.y + r.h === R.y1)) n += 12; if (n >= tope) return; tope = n; g = { n, c: [...c, ...H] }; return;   // que se entre desde la calle
      }
      const q = Z[i], ult = i === Z.length - 1; for (const s of q.L) { if (n + s.lb + q.resto >= tope) break; if (s.v.some((c, j) => c > R_[j] || (ult && c !== R_[j]))) continue; const f = zona_(q, s.v, tope - n - q.resto); if (!f || n + f.n + q.resto >= tope) continue; van.push(f.c.map(r => ({ ...r, y: r.y + q.y }))); reparto(i + 1, R_.map((c, j) => c - s.v[j]), n + f.n); van.pop(); }
      if (n + q.nada + q.resto < tope) reparto(i + 1, R_, n + q.nada);
    })(0, N, base);
  }
  return g;
}
const ATRAS = { lavanderia: 3.5, bano: 1.6, medio: 1.2, bodega: 1.6, cocina: 1.4, patio: 2 };   // lo que no conviene poner en la fachada de la calle
/* Contornos posibles para una planta alta: toda la de abajo con sus volados o solo una parte, cortada donde ya hay paredes. */
function contornos(F, C, E, pide, v, mas = 0) {               // mas: lo que va a necesitar la planta más grande de encima
  const de = (p, s) => [...new Set(C.flatMap(r => [r[p], r[p] + r[s]]))], X = de('x', 'w'), Yy = de('y', 'h'), L = [], x0 = [F.x0 - v.i, F.x0], x1 = [F.x1 + v.d, F.x1, ...X.filter(c => c >= E.x + E.w + KP && c < F.x1 - 60)], y0 = [F.y0 - v.p, F.y0, ...Yy.filter(c => c <= E.y && c > F.y0 + 60)], y1 = [F.y1 + v.f, F.y1, ...Yy.filter(c => c >= E.y + E.h && c < F.y1 - 60)], ya = new Set();
  for (const a of x0) for (const b of x1) for (const c of y0) for (const d of y1) { const k = [a, b, c, d].join(); if (ya.has(k)) continue; ya.add(k); const r = (b - a) * (d - c) / 1e4 / Math.max(pide, mas); if (r < .9 || r > 1.75) continue; const q = { x: a, y: c, w: b - a, h: d - c }, vacio_ = (solape(q, { x: F.x0, y: F.y0, w: F.x1 - F.x0, h: F.y1 - F.y0 }) - suma(C, u => TIPOS[u.t].cielo ? 0 : solape(q, u))) / 1e4; L.push({ R: { x0: a, x1: b, y0: c, y1: d }, n: (vacio_ > .3 ? 4 + vacio_ * 3 : 0) + (r < 1.08 ? (1.08 - r) * 30 : (r - 1.08) * 9) + (b < F.x1 - 1 ? 1.2 : 0) + (d < F.y1 - 1 ? 1 : 0) + (c > F.y0 + 1 ? .4 : 0) }); }
  return L.sort((a, b) => a.n - b.n);
}
const partesD = D => { for (let k = 0; k < D.np; k++) D = parte(enPlanta(D, k)); return enPlanta(D, 0); };
/* Casas de dos o tres plantas con esos cuartos, de la mejor a la peor. Va por partes (yield) para no congelar la pantalla. */
function* conPisos(S, pisos) {
  const z = zona(S.k ? enPlanta(S, 0) : S), lib = aires(S), gira = lib.i && !lib.d, m = medidaEsc(), recta = ES.t === 'R', pie = recta || ES.t === 'L', [ew, eh] = pie ? [m.A + MURO, m.L + MURO + (recta ? KP : 0)] : [m.L + MURO, m.A + MURO], { W, H } = z, v = { f: volado(S, 'f'), p: volado(S, 'p'), i: volado(S, gira ? 'd' : 'i'), d: volado(S, gira ? 'i' : 'd') }, A = { n: +lib.p, s: 1, e: +(gira ? lib.i : lib.d), o: +(gira ? lib.d : lib.i) };
  const ya = new Map(), pide = pisos.map(f => ocupan(f) + ew * eh / 1e4 + 3.2), F = [0, 240, 285, 330, 385, 440, 500, 570, 650, 740, 840], G = [], topes = [...new Set([580, 615, 690, 785, 900, 1010, 1130, 1260].map(q => Math.min(W, q)))].filter(w => w >= ew + KP);
  for (const w of topes) for (const hb of new Set([...F, H - eh - 355])) for (const hf of new Set([...F, H - eh - hb])) {
    const h = hb + eh + hf, a = w * h / 1e4, sube = (w + v.i + v.d) * (h + v.p + v.f) / 1e4; if (h > H || hb < 0 || hf < 0 || (hb && hb < 235) || (hf && hf < 235) || a < pide[0] * .92 || pisos.some((_, k) => k && sube < pide[k] * .94)) continue;
    const meta = Math.max(...pisos.map((_, k) => k ? pide[k] - (sube - a) : pide[0])), r = a / meta; if (r > 1.55) continue; G.push({ w, hb, hf, h, n: (W - w) / 450 + (r < 1.05 ? (1.05 - r) * 22 : (r - 1.05) * 12) });
  }
  let C = []; G.sort((a, b) => a.n - b.n).splice(60);
  const g0 = GASTO; for (const cota of [11, 19, 32, 60]) {            // por tandas: primero solo lo muy bueno; si con eso alcanza, no se busca más
    C = []; for (const q of G) {
      if (GASTO > g0 + (C.length > 2 ? 3e6 : 4.5e6)) break;
      const tope = Math.min(cota, C.length < 16 ? 60 : C[15].n) - q.n; if (tope <= 0) continue; usa(S); const E = { t: 'escalera', x: 0, y: q.hb, w: ew, h: eh }, g = porZonas({ x0: 0, y0: 0, x1: q.w, y1: q.h }, E, { ...A, e: +(A.e || W - q.w >= 100) }, 0, pisos[0], { tope, ya, pie }); yield;
      if (g) { C.push({ n: g.n + q.n, P: [g], E, w: q.w, h: q.h }); C.sort((a, b) => a.n - b.n).splice(16); }
    }
    if (C.length > 3 || C.length && GASTO > g0 + 3e6) break;
  }
  const L = [];
  for (const c of C) {
    let cu = [...c.P[0].c, c.E]; const F0 = marco(cu), tope = L.length > 4 ? L[4].n + 4 : 90; let R0 = { x0: F0.x, y0: F0.y, x1: F0.x + F0.w, y1: F0.y + F0.h }; if (GASTO > g0 + (L.length ? 5e6 : 7e6)) break;
    const otras = [];                                          // segundas opciones de la última planta: la casa entera decide cuál queda mejor
    for (let k = 1; k < S.np && c.n < tope; k++) {
      let p = null; const V = []; for (const r of contornos(R0, cu, c.E, pide[k], k > 1 ? { f: 0, p: 0, i: 0, d: 0 } : v, Math.max(0, ...pide.slice(k + 1))).slice(0, 7)) { usa(S); const u = k === S.np - 1 ? 5 : 0, g = porZonas(r.R, c.E, { n: +(A.n || r.R.y0 >= 100), s: 1, e: +(A.e || W - r.R.x1 >= 100), o: A.o }, 1, pisos[k], { tope: Math.min(60, (p ? p.n + u : tope - c.n) - r.n), ya, pie: pie && k < S.np - 1 }); yield; if (g) { const q = { n: g.n + r.n, c: g.c, R: r.R }; V.push(q); if (!p || q.n < p.n) p = q; } }
      if (!p) { c.n = 999; break; } if (k === S.np - 1) otras.push(...V.filter(q => q !== p).sort((a, b) => a.n - b.n).slice(0, 2).map(q => ({ ...c, n: c.n + q.n, P: [...c.P, q] }))); c.P.push(p); c.n += p.n; R0 = p.R; cu = [...p.c, c.E];
    }
    if (c.n >= tope || c.P.length < S.np) continue;
    for (const c_ of [c, ...otras]) { if (c_.n >= tope) continue; usa(S);
    const nucleo = recta ? [{ ...c.E, y: c.E.y + KP, h: c.E.h - KP }, { t: 'pasillo', x: c.E.x, y: c.E.y, w: c.E.w, h: KP }] : [c.E]; let id = 1; const D = { ...S, e: undefined, k: 0, es: { ...S.es, g: undefined }, pl: c_.P.map(p => funde([...p.c, ...nucleo]).map(r => ({ t: r.t, x: gira ? W - r.x - r.w : r.x, y: r.y + H - c.h, w: r.w, h: r.h, id: id++ }))) }; D.c = D.pl[0]; D.n = id; const E = partesD(D); L.push({ S: E, n: c_.n + pesa(E) }); L.sort((a, b) => a.n - b.n); yield; }
  }
  return L;
}
/* La lavandería va contra el retiro de atrás, para tender y salir al patio. Cuántas de la planta baja no llegan a él; 0 si la casa está adosada atrás. */
const lavaMal = S => { const D = enPlanta(S, 0), L = D.c.filter(r => r.t === 'lavanderia'); if (!L.length || !+aires(D).p) return 0; const T = tramos(D.c); return L.filter(r => !T.some(t => t.e && t.c === r.y && t.n[1] === r.id && t.n[0] == null && t.b - t.a >= 80 && !D.c.some(q => q !== r && !TIPOS[q.t].cielo && q.y + q.h <= r.y && q.x < t.b && t.a < q.x + q.w))).length; };
/* Qué tan ordenada se ve la casa: proporciones, dormitorios parejos, poco pasillo, paredes que siguen de largo, contorno sin huecos y baños juntos. Menos es mejor. */
function armonia(D) {
  let n = 0; for (const C of plantas(D)) {
    const L = C.filter(r => !TIPOS[r.t].abierto); if (!L.length) continue; const a = r => (r.w - MURO) * (r.h - MURO) / 1e4, total = suma(L, r => r.w * r.h) / 1e4;
    for (const r of L) if (/^(dormitorio|sala|comedor|salacomedor|estar|estudio|cocina)$/.test(r.t)) { const p = (Math.max(r.w, r.h) - MURO) / (Math.min(r.w, r.h) - MURO), m = r.t === 'salacomedor' || r.t === 'cocina' ? 1.9 : 1.45; n += Math.max(0, p - m) * 3 + Math.max(0, a(r) / TIPOS[r.t].area - 1.7) * 4; }
    for (const r of L) if (/^(garaje|bano|medio|bodega|lavanderia|recibidor)$/.test(r.t)) n += Math.max(0, a(r) / TIPOS[r.t].area - 1.35) * 4;
    const d = L.filter(r => r.t === 'dormitorio').map(a); if (d.length > 1) n += Math.max(0, Math.max(...d) / Math.min(...d) - 1.45) * 2.5;
    n += Math.max(0, suma(L.filter(r => r.t === 'pasillo'), r => r.w * r.h) / 1e4 / total - .08) * 45;
    for (const [p, s] of [['x', 'w'], ['y', 'h']]) { const E = [...new Set(L.flatMap(r => [r[p], r[p] + r[s]]))].sort((a, b) => a - b); for (let i = 1; i < E.length; i++) { const e = E[i] - E[i - 1]; if (e > 2 && e < 70) n += .7; } n += Math.max(0, E.length - 5) * .25; }
    const F = marco(L); n += Math.max(0, F.w * F.h / 1e4 - total - .3) * .5;
    const G = L.filter(r => /^(bano|medio|cocina|lavanderia)$/.test(r.t)); if (G.length > 1) n += suma(G, r => G.some(q => q !== r && contacto(q, r) >= 60) ? 0 : .5);
  } return n;
}
/* La puerta principal: en la fachada de adelante y a un ambiente donde se recibe. */
const ingresoMal = (S, V) => { if (S.k) return 0; const v = V.find(v => v.ingreso); return !v ? 0 : (v.e && v.f === 1 ? 0 : 10) + (/^(cocina|estudio|escalera)$/.test(S.c.find(r => r.id === v.de)?.t) ? 6 : 0); };
/* Lo que se ve recién con la casa entera: puertas, ventanas, columnas y baños uno sobre otro. */
function pesa(D) {
  let n = armonia(D) * 1.4 + lavaMal(D) * 14; for (let k = 0; k < D.np; k++) { const q = enPlanta(D, k), R = Object.fromEntries(q.c.map(r => [r.id, r.t])), V = vanos(q); n += ingresoMal(q, V) + 1.6 * V.filter(u => u.k === 'p' && /^(bano|medio)$/.test(R[u.de]) && u.n.some(i => /^(comedor|cocina)$/.test(R[i]))).length; if (trabada(q)) n += 30; n += suma(revisa(q, V), a => ({ acceso: 12, luz: 5, min: 3, aire: 8, frente: 20 })[a.k] || 0) + suma(V.filter(u => u.k === 'p' && u.n[0] != null && u.n[1] != null), u => Math.max(0, 5 - (PASA[R[u.de]]?.[R[u.n[0] === u.de ? u.n[1] : u.n[0]]] || 0)) * .6);
    if (k) { const agua = plantas(D)[k - 1].filter(r => /bano|medio|cocina|lavanderia/.test(r.t)); n += suma(q.c.filter(r => /bano|medio/.test(r.t)), r => agua.some(u => choca(u, r)) ? 0 : .7); } }
  const G = columnas(D); return n + (G ? G.sueltas * 1.5 + (G.luz > TOPE ? 2 : 0) + 10 * G.tapa : 0);
}
/* Una planta: las mejores maneras de armarla con esos cuartos. Al reparto de siempre se suma el de zonas, con un pasillo al medio en lugar de escalera. */
function* unaPlanta(S, f) {
  usa(S); const z = zona(S), lib = aires(S), gira = lib.i && !lib.d, A = { n: +lib.p, s: 1, e: +(gira ? lib.i : lib.d), o: +(gira ? lib.d : lib.i) }, ya = new Map(), pide = ocupan(f) + 3, { W, H } = z, G = [], pon = (n, c, dy = 0) => { let D = { ...S, e: undefined, k: 0, c: c.map((r, i) => ({ t: r.t, x: r.x, y: r.y + dy, w: r.w, h: r.h, id: i + 1, ...(r.su ? { su: r.su } : {}), ...(r.wi ? { wi: 1 } : {}) })), n: c.length + 1 }; D = parte(D); if (!sinPaso(D).length) L.push({ n: n + pesa(D), S: D }); }, L = [];
  for (const { m, c } of (yield* reparte_(z, lib, f, null, 1)) || []) { pon(m, c); yield; }
  L.sort((a, b) => a.n - b.n); if (distintas(L, 3).length > 2 && L[0].n < 14) return L;   // con eso ya hay de dónde escoger
  for (const w of new Set([690, 785, 900, 1010, 1130].map(q => Math.min(W, q)))) for (const lw of [285, 345]) for (const hf of [300, 390]) { const h = Math.min(Math.floor(H / 5) * 5, cinco(pide * 1.08e4 / w)), hb = h - hf; if (hb < 285 || w - lw - KP < 225 || w * h / 1e4 < pide * .9) continue; G.push({ w, lw, hb, hf, h, n: (W - w) / 450 }); }
  const T = [], g0 = GASTO; for (const cota of [12, 30]) { for (const q of G) { if (GASTO > g0 + (T.length ? 8e5 : 2e6)) break; usa(S); const g = porZonas({ x0: 0, y0: 0, x1: q.w, y1: q.h }, { t: 'escalera', x: 0, y: q.hb, w: q.lw, h: 0 }, { ...A, e: +(A.e || W - q.w >= 100) }, 0, f, { tope: Math.min(cota, T.length < 5 ? 60 : T[4].n) - q.n, ya }); yield; if (g) { T.push({ n: g.n + q.n, c: g.c, h: q.h }); T.sort((a, b) => a.n - b.n).splice(5); } } if (T.length) break; }
  for (const t of T) { usa(S); pon(t.n, gira ? t.c.map(r => ({ ...r, x: W - r.x - r.w })) : t.c, H - t.h); yield; }
  return L.sort((a, b) => a.n - b.n);
}
/* Qué tan distintas se ven dos casas: cuánto se corre, en promedio, cada cuarto (cm) en una planta o, si no se dice cuál, en la que más cambia. */
function difieren(A, B, n) {
  const de = (C, k) => { const Q = (plantas(B)[k] || []).filter(r => r.t !== 'pasillo'), L = (C || []).filter(r => r.t !== 'pasillo' && r.t !== 'escalera'); return L.length ? suma(L, r => Math.min(600, ...Q.filter(q => q.t === r.t).map(q => Math.hypot(r.x + r.w / 2 - q.x - q.w / 2, r.y + r.h / 2 - q.y - q.h / 2)))) / L.length : 0; };
  return n == null ? Math.max(...plantas(A).map(de)) : de(plantas(A)[n], n);
}
function distintas(L, n) { const o = []; for (const q of L) { if (o.length >= n || (o.length && q.n > o[0].n + 16)) break; if (o.every(p => difieren(p.S, q.S) > 165)) o.push(q); } return o; }
/* Corre un poco las paredes que casi coinciden, si la casa queda igual o mejor. */
function pule(o) {
  usa(o.S); let { S, n } = o, p = pesa(S); const A = alinea(S); if (A !== S) { const b = pesa(A); if (b <= p) { n += b - p; p = b; S = A; } }
  for (let v = 0, k = 0; v < 6 && k < S.np;) {                 // el final de un pasillo que solo sirve a un cuarto pasa a ser de ese cuarto
    let g = null; for (const D of remates(enPlanta(S, k))) { const E = enPlanta(D, 0), b = pesa(E) - 3; if (b <= p && (!g || b < g.b)) g = { E, b }; }
    if (g) { S = g.E; n += g.b - p; p = g.b; v++; } else k++;
  }
  return S === o.S ? o : { ...o, S, n };
}
/* Puntas de pasillo que se puede quedar un cuarto del costado: crece todo el ancho del pasillo, el pasillo termina en su pared y se entra de frente. id: solo ese cuarto. */
function remates(...a) { return conAlas(remates$, a); }
function remates$(S, id) {
  usa(S); const o_ = [], faltan = sinPaso(S).length, n0 = revisa(S, vanos(S)).length;
  for (const h of S.c) if (h.t === 'pasillo' && h.de == null) for (const [p, s, o, t] of EJE) for (const k of [0, 1]) for (const r of S.c) {
    if (id != null ? r.id !== id : r.m) continue; if (/^(pasillo|escalera)$/.test(r.t) || TIPOS[r.t].abierto) continue;
    const fin = k ? h[p] + h[s] : h[p], borde = k ? r[p] : r[p] + r[s]; if (Math.abs((k ? r[p] + r[s] : r[p]) - fin) > 1 || (k ? borde - h[p] : h[p] + h[s] - borde) < KP) continue;   // r llega justo hasta la punta y antes queda pasillo
    const lado = Math.abs(r[o] - h[o] - h[t]) < 1 ? 0 : Math.abs(r[o] + r[t] - h[o]) < 1 ? 1 : -1; if (lado < 0) continue;
    const R = { ...r, [o]: lado ? r[o] : h[o], [t]: r[t] + h[t], ...(r.m ? { m: 0, o: undefined } : {}), f: undefined }, H = { ...h, [p]: k ? h[p] : borde, [s]: k ? borde - h[p] : h[p] + h[s] - borde, ...(h.m ? { m: 0, o: undefined } : {}) };
    const D = { ...S, c: S.c.map(q => q === r ? R : q === h ? H : q) }; if (D.c.some(q => q.id !== r.id && choca(R, q))) continue;
    const V = vanos(D); if (sinPaso(D, V).length > faltan || trabada(D) || revisa(D, V).length > n0) continue; if (!V.some(v => v.k === 'p' && v.de === r.id && v.n.includes(h.id)) && id == null) continue; o_.push(D);
  } return o_;
}
/* Lo que se deja afuera primero cuando no entra todo. */
const CEDE = ['porche', 'patio', 'recibidor', 'vestidor', 'balcon', 'bodega', 'terraza', 'estar', 'estudio', 'medio', 'lavanderia', 'local', 'garaje', 'bano', 'dormitorio', 'comedor'];
/* Saca un cuarto del pedido y dice cuál. Primero los sueltos; un dormitorio con su walk-in o su baño los pierde antes que perderse él. */
function cede(f) {
  const cambia = (a, b) => { if (!--f[a]) delete f[a]; if (b) f[b] = (f[b] || 0) + 1; }, S = f.suite || f.suiteb || f.suitew || f.suitei || f.suitej;
  for (const t of CEDE) {
    if (t === 'vestidor' && !f[t] && (f.suitew || f.suite || f.suitei || f.suitej)) { f.suitew ? cambia('suitew', 'dormitorio') : cambia(f.suite ? 'suite' : f.suitei ? 'suitei' : 'suitej', 'suiteb'); return t; }
    if (t === 'bano' && f.suiteb && (f.bano || 0) < 2) { cambia('suiteb', 'dormitorio'); return t; }
    if (f[t] && (!/bano|dormitorio/.test(t) || f[t] > 1 || (t === 'dormitorio' && S))) { cambia(t); return t; }
  }
  const t = CEDE.find(t => f[t]); if (t) cambia(t); return t;
}
const sueltas = f => { const o = {}; for (const [t, n] of Object.entries(f)) for (const u of SUITE[t] ? ['dormitorio', ...SUITE[t].map(q => q === 'banow' ? 'bano' : q)] : [t]) o[u] = (o[u] || 0) + n; return o; };
/* m² que hay y que piden los cuartos en cada planta. */
function cuentas(S, pisos) {
  const z = zona(S.k ? enPlanta(S, 0) : S), m = medidaEsc(), e = S.np > 1 ? (m.L + MURO) * (m.A + MURO) / 1e4 + 3.2 : 2.5, W = z.W + ME, H = z.H + ME, pide = pisos.map(f => ocupan(f) + (Object.values(f).some(n => n) || S.np > 1 ? e : 0)), vuela = (volado(S, 'i') + volado(S, 'd')) / 100 * 8 + (volado(S, 'f') + volado(S, 'p')) / 100 * 7;
  return pisos.map((f, k) => { const lote = Math.max(0, k ? (W + volado(S, 'i') + volado(S, 'd')) * (H + volado(S, 'f') + volado(S, 'p')) : W * H) / 1e4, abajo = k ? pide[0] * 1.9 + vuela : 1e9; return { hay: Math.min(lote, abajo), pide: pide[k], sostiene: abajo < lote }; });   // sostiene: el límite lo pone la planta baja, no el terreno
}
/* Medio baño (1) o bodega (2) debajo del último tramo. Si la punta no da al hall, voltea la escalera. null si no hay cómo entrar. */
/* Si el baño completo no entra, corre una pared de la sala, el comedor o el hall, lo menos posible y sin dejar cuartos bajo su mínimo. */
function sitioBajo(S) {
  usa(S); const B = enPlanta(S, 0), V = vanos(B), malos = D => { const X = enPlanta(D, 0); return revisa(X, vanos(X)).filter(a => a.k !== 'bajo').length; }, n0 = malos(S), L = [];
  for (const d of [30, 45, 60, 75, 90]) for (const r of B.c) if (/^(sala|comedor|salacomedor|pasillo|estar)$/.test(r.t)) for (const e of [0, 1]) {
    const D = mide(B, r.id, e, V.int.get(r.id)[e ? 'h' : 'w'] + d); if (D === B || sinPaso(D).length) continue; const Q = enPlanta(D, S.k); if (malos(Q) > n0) continue; const F = conBajo(Q, 1, true, 1); if (F && malos(F) <= n0) return F;
  } return null;
}
/* Cuartos de abajo que se quedan sin paso por dentro de la casa: se cuentan desde el ingreso, sin contar puertas al patio. */
function conPaso(S, W) { const B = enPlanta(S, 0), V = W || vanos(B), L = V.une, v = new Set([V.find(v => v.ingreso)?.de ?? V.find(v => v.f >= 0 && v.k !== 'v')?.de]); for (let s = true; s;) { s = false; for (const [p, q] of L) if (v.has(p) !== v.has(q)) { v.add(p).add(q); s = true; } } return B.c.filter(r => !v.has(r.id) && !/porche|patio|garaje|local/.test(r.t)).length; }
/* El largo más cercano al pedido que no tapa ningún paso. */
function largoBajo(S, l) { const n = conPaso({ ...S, es: { ...S.es, bl: undefined } }), con = l => ({ ...S, es: { ...S.es, bl: l } }), B = D => vanos(enPlanta(D, 0)).bajo; usa(S); let D = con(l), b = B(D); for (l = Math.min(l, b ? Math.max(b.largo, b.base) : l); b && l > b.base && (conPaso(D) > n || !b.puerta); ) { l = Math.max(b.base, l - 5); D = con(l); b = B(D); } return b ? con(b.largo) : S; }
const conBajo = (S, ...a) => conL(S, D => conBajo_(D, ...a));
function conBajo_(...a) { return conAlas(conBajo_$, a); }
function conBajo_$(S, v, lleno, solo) {                                // lleno: baño completo, con ducha; sale lo justo hacia el hall
  const con = es => ({ ...S, es: { ...S.es, b: v, bs: undefined, bl: lleno ? 900 : undefined, ...es } }), de0 = conPaso(S), sirve = D => { const W = vanos(enPlanta(D, 0)), e = [...W.esc.values()][0]; if (conPaso(D, W) > de0) return false; if (!W.bajo?.puerta || (lleno && !W.bajo.lleno) || !e || e.faltan || e.cabe < e.N) return false; for (let k = 1; k < D.np; k++) if (trabada(enPlanta(D, k))) return false; return true; };
  const justo = D => { if (!D || !lleno) return D; const b = vanos(enPlanta(D, 0)).bajo.base; for (const x of [75, 80, 90, 100, 130, 160]) { const E = { ...D, es: { ...D.es, bl: b + x } }; if (sirve(E)) return E; } return D; };
  const D = con({}); if (sirve(D)) return justo(D); const B = enPlanta(S, 0), E = B.c.find(r => r.t === 'escalera'); if (!E) return null; const g = orienta(B, E), q = (g + 2) % 4 + (g > 3 ? 4 : 0); return justo([(g + 4) % 8, q, (q + 4) % 8].map(g => con({ g })).find(sirve)) || (lleno && !solo ? sitioBajo(S) : null);
}
/* Propuestas para un terreno y los ambientes que se quieren en cada planta. Si no entra todo, primero pone el medio baño bajo la escalera, luego junta sala y comedor y al final deja algo afuera, y lo cuenta.
   Se llama a next() hasta que termina con { L: [{ S, n }], faltan: [{ k, t }], junto: [plantas], bajo }: entre una llamada y otra la pantalla sigue viva. */
function propone(S, pisos, cuantas = 4) { S = cierraL(S); const g = arma_(S, pisos, cuantas); return { next() { CRECE = 5.5; usa(S); try { return g.next(); } finally { CRECE = 3; } } }; }
function* arma_(S, pisos, cuantas) {
  S = { ...S, k: 0, c: [], pl: Array(S.np).fill([]), n: 1, e: undefined, es: { ...S.es, g: undefined, b: undefined, bs: undefined, bl: undefined }, ju: undefined }; usa(S); const P = pisos.map(f => Object.fromEntries(Object.entries(f).filter(([, n]) => n > 0))), faltan = [], junto = [], bien = D => plantas(D).every((_, k) => !revisa(enPlanta(D, k)).some(a => a.k === 'acceso')), enOrden = L => { const q = L.map(o => { if (bien(o.S)) return o; const D = enPlanta(daPasos(null, enPlanta(o.S, 0)).S, 0); return bien(D) ? { ...o, S: { ...D, e: undefined }, n: o.n + 6 } : o; }), b = q.filter(o => bien(o.S)); const F = b.length ? b : q, l = F.filter(o => !lavaMal(o.S)); return (l.length ? l : F).sort((a, b) => a.n - b.n); };   // ninguna propuesta sale con un cuarto incomunicado o la escalera tapada si se puede arreglar
  let bajo = 0, mejor_ = null, van = 0; GASTO = 0;
  for (let v = 0; v < 40 && (van < 6 && GASTO < 8e6 || van < 14 && GASTO < 2e7 && !(mejor_ && bien(mejor_.L[0].S))); v++) {   // mientras no salga una casa bien comunicada, se sigue cediendo
    const Q = cuentas(S, P), r = Q.map(q => q.pide / Math.max(1, q.hay)), peor = r.indexOf(Math.max(...r));
    if (r[peor] <= 1.06 - Math.min(van, 6) * .05) {
      van++; let L = yield* S.np > 1 ? conPisos(S, P) : unaPlanta(S, P[0]); if (bajo) { const q = L.map(o => ({ ...o, S: conBajo(o.S, bajo) })).filter(o => o.S); if (q.length) L = q; else { faltan.unshift({ k: 0, t: bajo === 1 ? 'medio' : 'bodega' }); bajo = 0; } }
      if (L.length > 1) { const q = L.filter(o => bien(o.S)), l = q.filter(o => !lavaMal(o.S)); if (q.length) L = l.length ? l : q; }   // antes que nada, que a todos se entre
      if (S.es.t === 'L' && S.np > 1) { const q = L.filter(o => abreL(enPlanta(o.S, 0), 1).es.lb); usa(S); if (q.length) L = q; }   // en L, que la llegada dé de frente al hall: así la esquina se aprovecha
      const o = L.length && { L: enOrden(distintas(L, cuantas).map(pule)), faltan: [...faltan], junto: [...junto], bajo }; if (o && (!mejor_ || o.L[0].n < mejor_.L[0].n - 25)) mejor_ = o;
      if (o && bien(o.L[0].S)) return bien(mejor_.L[0].S) ? mejor_ : o;                  // con cuartos sin entrada, mejor ceder algo más
    }
    const k = r[peor] > .9 ? peor : P.map((f, i) => [suma(Object.values(f), n => n), i]).sort((a, b) => b[0] - a[0])[0][1], f = P[k];
    if (!k && S.np > 1 && !bajo && !faltan.length && (f.medio || f.bodega)) { bajo = f.medio ? 1 : 2; const t = f.medio ? 'medio' : 'bodega'; if (!--f[t]) delete f[t]; continue; }
    const J = (r[peor] > 1 ? [f] : P).filter(f => f.suitei); if (J.length) { for (const f of J) { f.suitej = (f.suitej || 0) + f.suitei; delete f.suitei; } continue; }   // antes de quitar nada, baño y walk-in en un solo ambiente
    if (f.sala && f.comedor) { f.salacomedor = (f.salacomedor || 0) + 1; for (const t of ['sala', 'comedor']) if (!--f[t]) delete f[t]; junto.push(k); continue; }
    const t = cede(f); if (!t) break; faltan.push({ k, t });
  }
  if (mejor_ && bien(mejor_.L[0].S)) return mejor_; const U = porPartes(S, pisos); return mejor_ && mejor_.L[0].n <= U.L[0]?.n + 20 * U.faltan.length || !U.L.length ? mejor_ || { L: [], faltan, junto, bajo } : U;
}
/* Cuando un pedido no da para una casa ordenada (solo una bodega y un local, por ejemplo): un pasillo desde la entrada y los cuartos pegados a él, uno por uno. */
function porPartes(S, pisos) {
  const z = zona(S), m = medidaEsc(), E = S.np > 1 && [m.L + MURO, m.A + MURO], faltan = []; if (E && (z.W < E[0] + KP || z.H < E[1])) return { L: [], faltan, junto: [], bajo: 0 };
  const y = E && cinco(topa(z.H - E[1] - 420, 0, z.H - E[1])), x = E ? E[0] : topa(300, 0, z.W - KP), lar = E ? E[1] : Math.min(z.H, 420), base = [...(E ? [{ t: 'escalera', x: 0, y, w: E[0], h: E[1] }] : []), { t: 'pasillo', x, y: E ? y : z.H - lar, w: KP, h: lar }]; let id = 1, D = { ...S, pl: pisos.map(() => base.map(r => ({ ...r, id: id++ }))) }; D.c = D.pl[0]; D.n = id;
  const solto = pisos.some(f => Object.keys(f).some(t => SUITE[t] && f[t])); pisos = pisos.map(sueltas);
  pisos.forEach((f, k) => { D = enPlanta(D, k); for (const t of Object.keys(TIPOS).sort((a, b) => CEDE.indexOf(b) - CEDE.indexOf(a))) for (let i = 0; i < (f[t] || 0); i++) { const q = agrega(D, t); if (q) D = q.S; else faltan.push({ k, t }); } });
  D = enPlanta(D, 0); D = { ...daPasos(null, D).S, e: undefined }; return { L: [{ S: D, n: 40 + pesa(D) }], faltan, junto: [], bajo: 0, solto };
}
const letras = C => enSuites(C).filter(r => r.t !== 'pasillo' && r.t !== 'escalera').map(r => TIPOS[r.t].c).sort().join('');
/* Reparte una planta alrededor de la escalera que ya está puesta. Si se entra o se sale por una punta, ahí va un pedazo de pasillo. */
function alrededor(S, E, R, k, prog, tope, ya, Q) {
  const lib = aires(S), A = { n: +lib.p, s: 1, e: +lib.d, o: +lib.i }, l = ladosEsc(orienta({ ...enPlanta(S, k), c: [E] }, E)), pide = new Set([...(k < S.np - 1 ? [l.entra] : []), ...(k ? [l.sale] : [])]); let g = null;
  for (const pie of !k && pide.has(2) ? [true, false] : [false]) {
    let y0 = E.y, y1 = E.y + E.h; const extra = [];
    for (const s of [0, 2]) if (pide.has(s) && !(s && pie)) { const hay = s ? R.y1 - y1 : y0 - R.y0; if (hay < KP) continue; const h = hay - KP < 135 ? hay : KP; if (s) { extra.push({ t: 'pasillo', x: E.x, y: y1, w: E.w, h }); y1 += h; } else { y0 -= h; extra.push({ t: 'pasillo', x: E.x, y: y0, w: E.w, h }); } }
    const e = { ...E, y: y0, h: y1 - y0 }, hacia = pide.has(1) ? 1 : pide.has(3) ? -1 : 0, t = g ? g.n : tope; let r = porBandas(R, e, A, k ? 1 : 0, prog, t, ya, pie, hacia, Q); if (!r || r.n > 26) r = porZonas(R, e, A, k ? 1 : 0, prog, { tope: Math.min(40, r ? r.n : t), ya: ya.z ||= new Map(), pie, hacia, sitios: Q }) || r; if (r) g = { n: r.n, c: funde([...r.c, E, ...extra]) };
  }
  return g;
}
/* Reparte otra vez una planta con los mismos cuartos, sin mover la escalera. mas: cuartos extra que se quieren hacer entrar. cerca: que cada uno quede lo más cerca posible de donde está. */
const reacomoda = (S, ...a) => conL(S, D => reacomoda_(D, ...a));
function reacomoda_(...a) { return conAlas(reacomoda_$, a); }
function reacomoda_$(S, mas, cerca) {
  const C0 = enSuites(S.c), n = cuenta(C0); delete n.pasillo; for (const t of [].concat(mas || [])) n[t] = (n[t] || 0) + 1; const z = zona(S), E = S.np > 1 && S.c.find(r => r.t === 'escalera'), Q = cerca ? C0.filter(r => r.t !== 'pasillo').map(r => ({ t: r.t, x: r.x + r.w / 2, y: r.y + r.h / 2 })) : null; let g = null;
  if (!E) g = reparte(z, aires(S), n, Q);
  else {
    const F = marco(S.c), ya = new Map(), Rs = S.k ? [{ x0: z.X0, y0: z.Y0, x1: z.X1, y1: z.Y1 }] : [];
    if (!S.k) for (const x1 of new Set([F.x + F.w, z.W])) for (const x0 of new Set([F.x, 0])) for (const d of [0, 60, 150, 260]) { const y0 = Math.max(0, F.y - d); if (E.x >= x0 && E.x + E.w <= x1) Rs.push({ x0, y0, x1, y1: Math.max(F.y + F.h, E.y + E.h) }); }
    for (const R of Rs) { const c = Math.max(0, (R.x1 - R.x0) * (R.y1 - R.y0) - F.w * F.h) / 8e4, r = alrededor(S, E, R, S.k, n, (g ? g.n : 90) - c, ya, Q); if (r) g = { n: r.n + c, c: r.c }; }   // c: que no crezca sin necesidad
  }
  if (!g) return null; g.c = parte({ ...S, c: g.c }).c; const hay = cuenta(g.c.filter(r => r.t !== 'vestidor' || !r.wi)), son = sueltas(n); if (Object.keys(son).some(t => t !== 'escalera' && son[t] !== (hay[t] || 0))) return null; return { ...S, ...conserva(g.c, S.c, S.n) };   // no se pierde ningún cuarto por el camino
}
function conserva(C, antes, k) {                               // cada cuarto conserva su identidad y sus gustos
  const ids = {}; for (const c of antes) (ids[c.t] ||= []).push(c); return { c: C.map(c => { const L = ids[c.t] || [], i = Math.max(0, L.findIndex(q => !q.su === !c.su)), v = L.splice(i, 1)[0]; return { t: c.t, x: c.x, y: c.y, w: c.w, h: c.h, id: v ? v.id : k++, ...(c.su ? { su: c.su } : {}), ...(c.wi || (!c.su && v?.wi && c.t === 'bano') ? { wi: 1 } : {}), ...(v && v.ab === 0 ? { ab: 0 } : {}) }; }), n: k };
}
/* Una planta alta nueva sobre lo que ya hay. */
function plantaAlta(...a) { return conAlas(plantaAlta$, a); }
function plantaAlta$(S, k) {
  const D = enPlanta({ ...S, pl: plantas(S).map((c, i) => i === k ? [] : c), c: S.k === k ? [] : S.c }, k), z = zona(D), E = plantas(D).flat().find(r => r.t === 'escalera'); if (!E) return null;
  const R = { x0: z.X0, y0: z.Y0, x1: z.X1, y1: z.Y1 }, a = (R.x1 - R.x0) * (R.y1 - R.y0) / 1e4 - E.w * E.h / 1e4 - 2.5, ya = new Map(); let g = null;
  for (const [s, c] of k === 1 ? ALTAS : TERCERAS) { if (g && c >= g.n) continue; const q = lista([...s].map(l => LETRA[l])).area; if (q * .7 > a || q * 2 < a) continue; const r = alrededor(D, E, R, k, programa(s), (g ? g.n : 60) - c, ya); if (r) g = { n: r.n + c, c: r.c }; }
  let N = { ...D, ...conserva(g ? g.c : [E], [], S.n) }; if (!g) { const q = agrega(N, 'pasillo'); if (q) N = q.S; } return N;
}
/* Agrega o quita plantas. Conserva lo que la persona ya diseñó; que: '' igual, 're' reacomodada, 'nueva' desde cero. */
const conPlantas = (S, ...a) => conL(S, D => conPlantas_(D, ...a), 1);
function conPlantas_(...a) { return conAlas(conPlantas_$, a); }
function conPlantas_$(S, np, tocado) {
  if (np === S.np) return { S, que: '' }; const co = S.co[0] === minCol(S.np) && S.co[1] === S.co[0] || S.co[0] < minCol(np) ? [minCol(np), minCol(np)].map(v => Math.max(v, 25)) : S.co, base = { ...enPlanta(S, 0), co, e: undefined }; let N;
  if (!tocado || !S.c.length) { const q = casa({ ...base, np, pl: [[]] }); return q.c.length || !S.c.length ? { S: q, que: '' } : { S, que: 'no' }; }
  if (np < S.np) { N = enPlanta({ ...base, np, pl: base.pl.slice(0, np) }, Math.min(S.k, np - 1)); if (np === 1) N = { ...N, c: N.c.filter(r => r.t !== 'escalera') }; return { S: N, que: '' }; }
  let que = ''; N = { ...base, np, pl: [...base.pl.slice(0, S.np), ...Array(np - S.np).fill([])] };
  if (S.np === 1) {
    const m = meteEscalera(N); if (m) N = m; else { que = 're'; const q = casaPisos(N, [letras(N.c)]); if (!q.c.length) { const u = casa({ ...base, np, pl: [[]] }); return u.c.length ? { S: u, que: 'nueva' } : { S, que: 'no' }; } return { S: q, que }; }
  }
  for (let k = S.np; k < np; k++) { const q = plantaAlta(N, k); if (q) N = enPlanta(q, 0); } return { S: enPlanta(N, S.np), que };
}
/* Primera escalera en una planta baja ya diseñada: donde menos estorbe. Devuelve null si obliga a perder o aislar cuartos. */
function meteEscalera(S) {
  const z = zona(S), m = medidaEsc(), F = marco(S.c), malos = D => revisa(D).filter(a => /acceso|min|luz/.test(a.k)).length, eran = malos(S), L = [];
  for (const [w, h] of [[m.L + MURO, m.A + MURO], [m.A + MURO, m.L + MURO]]) for (const x of new Set([F.x, F.x + F.w - w, ...S.c.flatMap(q => [q.x, q.x + q.w, q.x - w, q.x + q.w - w])])) for (const y of new Set([F.y, F.y + F.h - h, F.y - h, ...S.c.flatMap(q => [q.y, q.y + q.h, q.y - h, q.y + q.h - h])])) {
    if (x < 0 || y < 0 || x + w > z.W || y + h > z.H) continue; const E = { t: 'escalera', x, y, w, h }; let n = 0; for (const c of S.c) if (choca(c, E)) n += 2 + 9 * (Math.min(c.x + c.w, x + w) - Math.max(c.x, x)) * (Math.min(c.y + c.h, y + h) - Math.max(c.y, y)) / (c.w * c.h);
    const N = marco([F, E]); n += (N.w * N.h - F.w * F.h) / 6e4 - Math.max(0, ...S.c.map(c => choca(c, E) ? 0 : (CIRCULA[c.t] || 0) * Math.min(1, contacto(E, c) / 100))) * .8; L.push({ n, E });
  }
  let g = null; for (const { n, E } of L.sort((a, b) => a.n - b.n).slice(0, 14)) { const q = abreSitio({ ...S, n: S.n + 1 }, { ...E, id: S.n }); if (q.perdidos.length) continue; const t = malos(q.S) - eran; if (t <= 0 && (!g || n < g.n)) g = { n, S: q.S }; } return g && g.S;
}
/* Cambia el terreno, los retiros o los volados. La casa que la persona ajustó se conserva mientras entre. */
const mudanza = (S, D, tocado) => { const r = conL(S, C => mudanza_(C, cierraL(D), tocado), 1); return r; };
function mudanza_(...a) { return conAlas(mudanza_$, a); }
function mudanza_$(S, D, tocado) {
  if (!tocado || !S.c.length) return { S: casa({ ...D, e: undefined }), que: '' };
  const z = zona(enPlanta(S, 0)), zD = zona(enPlanta({ ...D, pl: S.pl, c: S.c, k: S.k }, 0)), lib = q => ['i', 'd'].map(k => +(q.l[k].t !== 'a')).join(''), vol = lib(S) !== lib(D) && lib(D) === [...lib(S)].reverse().join(''), dx = zD.W - z.W, dy = zD.H - z.H;
  let P = plantas(S).map(C => C.map(r => ({ ...r, y: r.y + dy, ...(vol ? { x: zD.W - r.x - r.w, m: 0, o: undefined, f: undefined } : S.l.d.t === 'a' && S.l.i.t !== 'a' ? { x: r.x + dx } : {}) }))); const F = marco(P[0].length ? P[0] : P.flat());
  if (F.w <= zD.W && F.h <= zD.H) {
    const mx = topa(0, -F.x, zD.W - F.x - F.w), my = topa(0, -F.y, zD.H - F.y - F.h); P = P.map(C => C.map(r => ({ ...r, x: r.x + mx, y: r.y + my }))); let N = { ...D, pl: P, k: S.k, c: P[S.k], n: S.n, ...(vol ? { es: { ...D.es, g: undefined }, e: undefined } : {}) };
    if (S.np > 1) { const va = (k, q) => volado(q, k); for (const [k, e, l] of [['i', 0, 0], ['d', 0, 1], ['p', 1, 0], ['f', 1, 1]]) { const d = va(k, N) - va(vol && !e ? (k === 'i' ? 'd' : 'i') : k, S); if (!d) continue; const [p, s] = EJE[e]; P = P.map((C, i) => { if (!i) return C; const G = marco(P[0]), c = l ? G[p] + G[s] + va(k, N) - d : G[p] - va(k, N) + d; return C.map(r => r.t !== 'escalera' && (l ? r[p] + r[s] : r[p]) === c && r[s] + d >= chico(r.t) ? (l ? { ...r, [s]: r[s] + d } : { ...r, [p]: r[p] - d, [s]: r[s] + d }) : r); }); } N = { ...N, pl: P, c: P[S.k] }; }
    if (S.e && !N.e && !vol) N.e = S.e; if (N.e && !vol) N.e = corre(N.e, mx + (S.l.d.t === 'a' && S.l.i.t !== 'a' ? dx : 0), my + dy); return { S: N, que: '' };
  }
  const L = plantas(S).map(letras), q = S.np > 1 ? casaPisos({ ...D, e: undefined, k: 0, c: [], pl: [[]] }, L) : reacomoda({ ...D, e: undefined, c: S.c, n: S.n, k: 0 }); if (q && q.c.length) return { S: S.np > 1 ? enPlanta(q, S.k) : q, que: 're' };
  return { S: casa({ ...D, e: undefined, k: 0, c: [], pl: [[]] }), que: 'nueva' };
}
const corre = (e, dx, dy) => ({ ...e, X: e.X.map(v => ({ ...v, c: v.c + dx, w: v.w + dx })), Y: e.Y.map(v => ({ ...v, c: v.c + dy, w: v.w + dy })) });
/* Cambia el espesor de las paredes: lo que tocaba el límite sigue tocándolo y la escalera recupera su medida libre. */
const engrosa = (S, pa) => conL(S, D => engrosa_(D, pa), 1);
function engrosa_(...a) { return conAlas(engrosa_$, a); }
function engrosa_$(S, pa) {
  const z = zona(enPlanta(S, 0)), N = { ...S, pa }, y = zona(enPlanta(N, 0)), F = marco(plantas(S)[0]); if (!F) return N; const sale = [F.x + F.w, F.y + F.h], d = [z.W, z.H].map((v, e) => (sale[e] >= v - .1 ? [y.W, y.H][e] : Math.min(sale[e], [y.W, y.H][e])) - sale[e]);
  const P = plantas(S).map(C => C.map(r => { const q = { ...r }; for (const e of [0, 1]) if (d[e]) { const [p, s] = EJE[e]; if (q[p] >= sale[e] - .1) { q[p] += d[e]; q[s] -= d[e]; } if (q[p] + q[s] >= sale[e] - .1) q[s] += d[e]; else if (q[p] + q[s] > sale[e] + d[e]) q[s] = sale[e] + d[e] - q[p]; } return q; })); let D = { ...N, pl: P, c: P[S.k] };
  if (S.np > 1) {                                              // la escalera conserva su medida libre: se empuja una pared, no se cambia de sitio
    const E = D.c.find(r => r.t === 'escalera'), I0 = E && interiores(S.c).get(E.id); usa(D); if (E) for (const [k, e] of [['w', 0], ['h', 1]]) { const I = interiores(D.c).get(E.id); if (I[k] < I0[k] - .1) D = mide(D, E.id, e, I0[k]); } D = enlaza(D).S;
  }
  return D;
}
/* Hace sitio a un rectángulo: recorta los cuartos que toca y busca otro lugar a los que quedarían muy chicos. */
function abreSitio(...a) { return conAlas(abreSitio$, a); }
function abreSitio$(S, E) {
  const van = [], C = []; for (const r of S.c) {
    if (r.t === 'escalera') continue; if (!choca(r, E)) { C.push(r); continue; }
    const L = [{ ...r, w: E.x - r.x }, { ...r, x: E.x + E.w, w: r.x + r.w - E.x - E.w }, { ...r, h: E.y - r.y }, { ...r, y: E.y + E.h, h: r.y + r.h - E.y - E.h }].filter(q => q.w >= chico(r.t) && q.h >= chico(r.t)).sort((a, b) => b.w * b.h - a.w * a.h)[0];
    if (L && L.w * L.h > r.w * r.h * .42) C.push({ ...L, m: 0, o: undefined, f: undefined }); else van.push(r);
  }
  let N = { ...S, c: [...C, E] }; const perdidos = []; for (const r of van) { const q = agrega(N, r.t, [r.w, r.h]); if (q) N = q.S; else perdidos.push(r); } return { S: N, perdidos };
}
/* La escalera es una sola: lo que cambie en la planta activa se copia a las demás. */
function enlaza(...a) { return conAlas(enlaza$, a); }
function enlaza$(S) {
  if (S.np < 2) return { S, perdidos: [] }; const E = S.c.find(r => r.t === 'escalera') || plantas(S).flat().find(r => r.t === 'escalera'); if (!E) return { S, perdidos: [] }; let N = S; const perdidos = [];
  for (let k = 0; k < S.np; k++) { const D = enPlanta(N, k), e = D.c.find(r => r.t === 'escalera'); if (e && e.x === E.x && e.y === E.y && e.w === E.w && e.h === E.h && (usa(D), !D.c.some(q => q !== e && choca(q, e)))) continue; const q = abreSitio(D, { id: e ? e.id : N.n, t: 'escalera', x: E.x, y: E.y, w: E.w, h: E.h }); perdidos.push(...q.perdidos.map(r => ({ ...r, k }))); N = enPlanta({ ...q.S, n: Math.max(q.S.n, N.n + 1) }, S.k); }
  return { S: N, perdidos };
}
/* Vuelve a dar a la escalera el tamaño que pide su tipo, su ancho y la altura de los pisos, moviendo lo menos posible. */
function sitiosEscalera(S) {                                   // dónde cabe con su medida nueva, de lo que menos estorba a lo que más
  zona(S); const r = S.c.find(q => q.t === 'escalera'), m = medidaEsc(), z = zona(S), P = plantas(S), L = new Map();
  for (const [w, h] of [[m.L + MURO, m.A + MURO], [m.A + MURO, m.L + MURO]]) for (const x of [r.x, r.x + r.w - w, 0, z.W - w]) for (const y of [r.y, r.y + r.h - h, 0, z.H - h]) {
    if (x < 0 || y < 0 || x + w > z.W || y + h > z.H || S.es.g != null && Math.abs((S.es.g % 2 ? h : w) - m.L - MURO) > 1) continue; const E = { ...r, x, y, w, h, m: 0, o: undefined }, q = orienta(S, E); let n = Math.hypot(x + w / 2 - r.x - r.w / 2, y + h / 2 - r.y - r.h / 2) / 60;
    P.forEach((C, k) => { for (const c of C) if (c.t !== 'escalera' && choca(c, E)) { const a = Math.min(c.x + c.w, x + w) - Math.max(c.x, x), b = Math.min(c.y + c.h, y + h) - Math.max(c.y, y); n += 1 + 9 * a * b / (c.w * c.h) + (CIRCULA[c.t] ? 2 : 0); } const b = f => C.reduce((v, c) => Math.max(v, (CIRCULA[c.t] || 0) >= 1 && !choca(c, E) ? despejado(E, f, c) : 0), 0); if (k < P.length - 1 || P.length === 1) n += b(frentes(E, q, k).entra) < FRENTE ? 7 : 0; if (k) n += b(frentes(E, q, k - 1).sale) < FRENTE ? 7 : 0; });
    const c = [x, y, w, h].join(); if (!L.has(c) || n < L.get(c).n) L.set(c, { n, E });
  }
  return [...L.values()].sort((a, b) => a.n - b.n);
}
function llevaEscalera(S, E) { const q = abreSitio(S, E), e = enlaza(q.S); return { S: e.S, perdidos: [...q.perdidos.map(r => ({ ...r, k: S.k })), ...e.perdidos] }; }
function ajustaEscalera(S) { if (!S.c.some(q => q.t === 'escalera')) return { S, perdidos: [] }; const L = sitiosEscalera(S); return L.length ? llevaEscalera(S, L[0].E) : null; }
/* ---------- Hall y pasillos ---------- */
const PIDE = /^(dormitorio|bano|medio|estudio|sala|salacomedor|comedor|cocina|estar|lavanderia|bodega|vestidor|pasillo)$/;
const aparte = (S, V, r) => !S.k && (/^(garaje|local|patio)$/.test(r.t) || r.m && /^(lavanderia|bodega)$/.test(r.t)) && V.some(v => v.k !== 'v' && v.n.includes(r.id));   // en la planta baja se entra a estos desde afuera; a la lavandería y la bodega, solo si la persona les puso esa puerta
const sinPaso = (S, V = vanos(S)) => S.c.filter(r => PIDE.test(r.t) && !extra(r) && !V.llega.has(r.id) && !aparte(S, V, r));   // cuartos a los que no se llega sin cruzar otro que no corresponde
function recorta(q, H) {                                       // lo que queda de un cuarto al quitarle una franja; null si queda muy chico
  return [{ ...q, w: H.x - q.x }, { ...q, x: H.x + H.w, w: q.x + q.w - H.x - H.w }, { ...q, h: H.y - q.y }, { ...q, y: H.y + H.h, h: q.y + q.h - H.y - H.h }].filter(v => v.w >= chico(q.t) && v.h >= chico(q.t) && Math.min(v.w, v.h) - MURO >= Math.min(TIPOS[q.t].min, Math.min(q.w, q.h) - MURO) - 1).sort((a, b) => b.w * b.h - a.w * a.h)[0] || null;
}
function funde(C) {                                            // dos pedazos de pasillo que comparten un lado entero son uno solo
  for (let s = true; s;) { s = false; const H = C.filter(r => r.t === 'pasillo' && !r.ex && r.de == null); for (const a of H) for (const b of H) if (!s && a !== b) for (const [p, w, o, t] of EJE) if (a[p] + a[w] === b[p] && a[o] === b[o] && a[t] === b[t]) { C = C.filter(r => r !== b).map(r => r === a ? { ...a, [w]: a[w] + b[w] } : r); s = true; break; } }
  return C;
}
/* Abre un pasillo del ancho mínimo desde donde ya se circula hasta los cuartos aislados, quitándoles lo menos posible a los demás. Devuelve el diseño nuevo o null. */
function abrePasillo(...a) { return conAlas(abrePasillo$, a); }
function abrePasillo$(S0) {
  let S = S0; const z = zona(S);
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    const V = vanos(S), F = sinPaso(S, V).filter(r => r.t !== 'pasillo'); if (!F.length) return S === S0 ? null : S;
    const C = S.c, libre = C.filter(r => LIBRE.test(r.t)), base = libre.filter(r => V.llega.has(r.id) && (r.t !== 'escalera' || S.k)), pega = (H, L) => L.some(r => (r.t !== 'escalera' || bocas(S, V, r).some(f => despejado(r, f, H) >= FRENTE)) && contacto(H, r) >= 88), U = [];
    const lineas = p => { const [, s] = EJE[p === 'x' ? 0 : 1], L = new Set([p === 'x' ? z.X0 : z.Y0, p === 'x' ? z.X1 : z.Y1]); for (const r of C) L.add(r[p]).add(r[p] + r[s]); return [...L].sort((a, b) => a - b); }, LX = lineas('x'), LY = lineas('y');
    const prueba = H => {                                      // qué cuartos corta y cuánto cuesta
      if (H.x < z.X0 || H.y < z.Y0 || H.x + H.w > z.X1 || H.y + H.h > z.Y1 || libre.some(r => choca(r, H))) return null; let n = H.w * H.h / 1e4; const N = []; let dentro_ = 0;
      for (const r of C) { if (!choca(r, H)) { N.push(r); continue; } const v = recorta(r, H); if (!v) return null; const pierde = (r.w * r.h - v.w * v.h) / 1e4; dentro_ += pierde; n += .8 + pierde * (r.t === 'bano' || r.t === 'medio' ? 1.6 : 1); N.push({ ...v, m: 0, o: undefined, f: undefined }); }
      return { H, C: N, n: n + Math.max(0, dentro_ - H.w * H.h / 1e4) * 1.5 };
    };
    for (const [A, B, h] of [[LY, LX, true], [LX, LY, false]]) for (const a of A) for (const y of [a, a - KP]) for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const l = B[j] - B[i]; if (l < 88 || l > 1400) continue; const p = prueba(h ? { x: B[i], y, w: l, h: KP } : { x: y, y: B[i], w: KP, h: l }); if (p) U.push(p); }
    const toca = U.filter(p => pega(p.H, base)), da = p => p.C.filter(r => F.some(f => f.id === r.id) && contacto(p.H, r) >= 88).length, L = toca.map(p => ({ ...p, d: da(p) })).filter(p => p.d).map(p => ({ n: p.n - p.d * 1.5, C: p.C, H: [p.H] }));
    if (!L.length) {                                           // en L: un tramo sale del hall y otro llega al cuarto
      const X = toca.sort((a, b) => a.n - b.n).slice(0, 60), Y = U.filter(p => da(p)).sort((a, b) => a.n - b.n).slice(0, 60);
      for (const p of X) for (const q of Y) { if (choca(p.H, q.H) || contacto(p.H, q.H) < 88) continue; let mal = false; const N = p.C.map(r => { if (!choca(r, q.H)) return r; const v = recorta(r, q.H); if (!v) mal = true; return v && { ...v, m: 0, o: undefined, f: undefined }; }); if (!mal) L.push({ n: p.n + q.n, C: N, H: [p.H, q.H] }); }
    }
    let g = null; for (const p of L.sort((a, b) => a.n - b.n).slice(0, 26)) { if (g && p.n >= g.n) break;
      let k = S.n; const D = { ...S, c: funde([...p.C, ...p.H.map(H => ({ id: k++, t: 'pasillo', ...H }))]), n: k }, W = vanos(D), quedan = sinPaso(D, W).length; if (quedan >= F.length) continue; const n = p.n + quedan * 14 + suma(revisa(D, W), a => ({ min: 5, luz: 4 })[a.k] || 0); if (!g || n < g.n) g = { n, D };
    }
    if (!g) return S === S0 ? null : S; S = g.D;
  }
  return S;
}
/* Frentes por donde se entra o se sale de la escalera en esta planta. */
const bocas = (S, V, r) => { const E = V.esc.get(r.id); return E ? [...(S.k < S.np - 1 || S.np === 1 ? [frentes(r, E.g, S.k).entra] : []), ...(S.k ? [frentes(r, E.g, S.k - 1).sale] : [])] : []; };
/* Que a cada cuarto se entre desde el hall. Primero abre un pasillo; si no alcanza, reparte la planta otra vez dejando cada cuarto cerca de donde estaba (menos si solo: true).
   que: '' ya estaba bien, 'pasillo', 're' o 'no'. */
const trabada = S => S.np > 1 && [...vanos(S).esc.values()].some(E => E.faltan);   // la escalera quedó sin por dónde entrar o llegar
function daPaso(S, solo) {
  const n0 = sinPaso(S).length, sal = trabada(S); if (!n0 && !sal) return { S, que: '' }; const a = n0 ? abrePasillo(S) : null; if (a && !sinPaso(a).length && !trabada(a)) return { S: a, que: 'pasillo' };
  const r = solo ? null : reacomoda(S, null, true); if (r && males(r, r.k) <= males(S, S.k)) { const q = sinPaso(r).length ? abrePasillo(r) || r : r; if (!sinPaso(q).length && !trabada(q)) return { S: q, que: 're' }; } return { S: a || S, que: a ? 'pasillo' : 'no' };
}
/* Lo mismo para toda la casa, después de un cambio. Solo atiende lo que ese cambio dejó sin entrada; lo que ya estaba así se respeta.
   Devuelve { S, que, eran: a quiénes les faltaba, quedan: los que siguen sin entrada }, cada uno { id, k }. */
function daPasos(antes, S, solo) {
  let que = ''; const quedan = [], eran = [], k0 = S.k, S0 = S; S = encoge(S); if (S !== S0) que = 'pasillo';
  for (let k = 0; k < S.np; k++) {
    const D = enPlanta(S, k), T = antes && k < antes.np ? enPlanta(antes, k) : null, ya = new Set(T ? sinPaso(T).map(r => r.id) : []), nuevo_ = sinPaso(D).filter(r => !ya.has(r.id)), sal = trabada(D) && !(T && trabada(T)); if (!nuevo_.length && !sal) continue; for (const r of nuevo_) if (r.t !== 'pasillo') eran.push({ id: r.id, k });
    const r = daPaso(D, solo && k === k0); S = r.S; if (r.que === 're' || r.que === 'pasillo') que = que === 're' ? 're' : r.que; for (const q of sinPaso(S)) if (!ya.has(q.id)) quedan.push({ id: q.id, k });
  }
  return { S: enPlanta(S, k0), que, quedan, eran };
}
/* La escalera ocupa lo que necesita: si quedó mucho más grande (al intercambiarla, o en un diseño de antes), vuelve a su medida y lo que sobra pasa a ser pasillo en cada planta. */
const encoge = S => conL(S, encoge_, null);
function encoge_(...a) { return conAlas(encoge_$, a); }
function encoge_$(S) {
  if (S.np < 2 || !plantas(S).every(C => C.some(r => r.t === 'escalera'))) return S; let N = S; const total = D => { let n = 0; for (let k = 0; k < D.np; k++) n += males(D, k) * 3 + sinPaso(enPlanta(D, k)).length * 2; return n; };
  for (const [p, s, o, t] of EJE) {
    zona(N); const E = plantas(N)[0].find(r => r.t === 'escalera'), m = pide(enPlanta(N, 0), E, s), sobra = E[s] - m; if (sobra < KP) continue; let g = null;
    for (const l of [0, 1]) for (const lleno of [1, 0]) {        // lleno: con pasillo en lo que sobra; si no, queda libre
      let id = N.n; const pl = plantas(N).map(C => { const R = C.map(r => r.t === 'escalera' ? { ...r, [p]: l ? E[p] + sobra : E[p], [s]: m } : r); return lleno ? funde([...R, { id: id++, t: 'pasillo', [p]: l ? E[p] : E[p] + m, [s]: sobra, [o]: E[o], [t]: E[t] }]) : R; }), D = { ...N, es: { ...N.es, g: undefined }, pl, c: pl[N.k], n: id }, n = total(D) + (lleno ? 0 : 1); if (!g || n < g.n) g = { n, D };
    }
    N = g.D;
  }
  if (N === S) return S; const D = enPlanta(N, 0); usa(D); return { ...N, es: { ...N.es, g: orienta(D, D.c.find(r => r.t === 'escalera')) } };
}
/* Después de mover o cambiar la escalera: las plantas que quedaron peor que antes se reparten otra vez. mano: planta que la persona está ordenando y no se toca. */
const males = (S, k) => revisa(enPlanta(S, k)).filter(a => /acceso|aire|min|luz/.test(a.k)).length, vacio = C => { const F = marco(C); return F ? (F.w * F.h - suma(C, area_)) / 1e4 : 0; };   // vacio: m² sin uso dentro del contorno
function cuadra(...a) { return conAlas(cuadra$, a); }
function cuadra$(antes, N, perdidos, mano) {
  let que = ''; const quedan = [];
  for (let k = 0; k < N.np; k++) {
    const van = perdidos.filter(r => r.k === k), era = k < antes.np ? males(antes, k) : 0, es = males(N, k), v0 = vacio(plantas(antes)[k] || []), v1 = vacio(plantas(N)[k]), hoyo = v1 > v0 + .7; if (k === mano || (!van.length && es <= era && !hoyo)) { quedan.push(...van); continue; }   // hoyo: quedó un pedazo de casa sin uso
    const r = reacomoda(enPlanta(N, k), van.map(v => v.t)); if (r && males(r, k) <= Math.max(era, van.length || hoyo ? es : es - 1) && (!hoyo || van.length || vacio(r.c) < v1 - .5)) { N = r; que = 're'; } else quedan.push(...van);
  }
  return { S: enPlanta(N, antes.k), perdidos: quedan, que };
}
/* Otro tipo, ancho, huella o altura de piso. x: { es, al }. Prueba los mejores sitios y se queda con el que menos desarma la casa. null si no entra. */
const cambiaEscalera = (S, ...a) => cambiaEscalera_(cierraL(S), ...a);   // queda cerrada: se abre al terminar de acomodar la casa
function cambiaEscalera_(...a) { return conAlas(cambiaEscalera_$, a); }
function cambiaEscalera_$(S, x, tocado) {
  const D = { ...S, es: { ...S.es, ...x.es }, al: x.al || S.al }; if (!plantas(S).flat().some(r => r.t === 'escalera')) return { S: D, perdidos: [], que: '' };
  if (!tocado) { const q = casa({ ...enPlanta(D, 0), e: undefined }); return q.c.length ? { S: enPlanta(q, S.k), perdidos: [], que: '' } : null; }
  let g = null; for (const { n, E } of sitiosEscalera(D).slice(0, 6)) {
    const l = llevaEscalera(D, E), q = cuadra(S, l.S, l.perdidos, -1); let t = n * .25 + q.perdidos.length * 25 + (q.que ? 1.5 : 0) + Math.max(0, suma(plantas(q.S).flat(), r => r.w * r.h) - suma(plantas(S).flat(), r => r.w * r.h)) / 6e4; plantas(q.S).forEach((C, k) => t += males(q.S, k) * 10 + vacio(C) * 3); if (!g || t < g.t) g = { t, q };
  }
  return g && g.q;
}
/* La escalera sigue mirando a donde miraba, salvo que así quede sin entrada o sin llegada. */
function quieta(antes, S) {
  const de = T => T.c.find(r => r.t === 'escalera'), a = de(antes), b = de(S); if (S.np < 2 || !a || !b || antes.es.t !== S.es.t) return S;
  const con = g => S.es.lb ? g === S.es.g ? S : abreL({ ...cierraL(S), es: { ...S.es, lb: undefined, g } }) : { ...S, es: { ...S.es, g } }, malas = D => { let n = D.es.lb && encimados(D) ? 50 : 0; for (let k = 0; k < D.np; k++) { const T = enPlanta(D, k); for (const E of vanos(T).esc.values()) n += E.faltan * 3 + (E.cabe < E.N || !E.ancho ? 4 : 0); } return n; };
  usa(antes); const g0 = antes.es.g ?? orienta(antes, a), D0 = con(S.es.g ?? g0), m0 = malas(D0); if (!m0) return D0; const A = con(undefined); if (malas(A) >= m0) return D0; usa(A); return con(orienta(A, b));
}
/* Quitar, mover o girar algo en una planta y dejar la escalera igual en todas. */
function enlazaBien(antes, S) { const q = enlaza(S); return q.S === S && !q.perdidos.length ? { S, perdidos: [], que: '' } : cuadra(antes, q.S, q.perdidos, S.k); }

/* ---------- Ambientes en L ---------- */
const conL_ = S => plantas(S).some(C => C.some(r => r.al));
/* Suelta las extensiones: cada una pasa a ser un pasillo que recuerda de quién es. */
function sueltaL(S) {
  if (!conL_(S)) return S; let n = S.n; const pl = plantas(S).map(C => C.flatMap(r => { if (!r.al) return [r]; const { al, ...q } = r; return [q, ...al.map(p => ({ ...p, id: n++, t: 'pasillo', de: r.id }))]; }));
  return { ...S, n, pl, c: pl[S.k] };
}
/* Las vuelve a unir a su cuarto si todavía lo tocan; si no, se quedan como pasillo. */
function uneL(S) {
  const P = plantas(S); if (!P.some(C => C.some(r => r.de != null))) return S;
  const pl = P.map(C => { let L = C; for (let s = true; s;) { s = false; for (const h of L) if (h.de != null) { const r = L.find(q => q.id === h.de && q.de == null), q = r && trozos(r); if (r && q.length < 8 && q.some(p => toca_(p, h) >= Math.min(60, Math.max(h.w, h.h)))) { L = L.filter(q => q !== h).map(q => q === r ? { ...r, al: [...(r.al || []), { x: h.x, y: h.y, w: h.w, h: h.h }] } : q); s = true; break; } } } return L.map(r => { if (r.de == null) return r; const { de, ...q } = r; return q; }); });
  return { ...S, pl, c: pl[S.k] };
}
const une_ = r => !r ? r : Array.isArray(r) ? r.map(une_) : r.c && r.l ? uneL(r) : r.S ? { ...r, S: uneL(r.S) } : r, suelto_ = a => a && a.c && a.l ? sueltaL(a) : a;   // las operaciones que mueven cuartos se hacen con las extensiones sueltas y al final se unen otra vez
function conAlas(f, a) {
  if (!a.some(x => x && x.c && x.l && conL_(x))) return f(...a); const era = new Map(), r = f(...a.map(x => { const y = suelto_(x); if (y !== x) era.set(y, x); return y; }));
  const v = q => era.get(q) || une_(q); return Array.isArray(r) ? r.map(v) : r && r.S ? { ...r, S: v(r.S) } : v(r);
}
/* Descompone una figura en los rectángulos más grandes que la llenan, de mayor a menor. */
function rectas(P) {
  const o = [], X = [...new Set(P.flatMap(p => [p.x, p.x + p.w]))].sort((a, b) => a - b), Y = [...new Set(P.flatMap(p => [p.y, p.y + p.h]))].sort((a, b) => a - b), G = Y.slice(1).map((_, j) => X.slice(1).map((_, i) => P.some(p => p.x <= X[i] && p.x + p.w >= X[i + 1] && p.y <= Y[j] && p.y + p.h >= Y[j + 1])));
  for (;;) {
    let g = null; for (let j = 0; j < G.length; j++) for (let i = 0; i < X.length - 1; i++) { let m = X.length - 1; for (let k = j; k < G.length && G[k][i]; k++) { let e = i; while (e < m && G[k][e]) e++; m = e; const w = X[m] - X[i], h = Y[k + 1] - Y[j], n = w * h * (1 + Math.min(w, h) / Math.max(w, h) * .15); if (!g || n > g.n) g = { n, i, j, m, k }; } }
    if (!g) return o; for (let k = g.j; k <= g.k; k++) for (let i = g.i; i < g.m; i++) G[k][i] = false; o.push({ x: X[g.i], y: Y[g.j], w: X[g.m] - X[g.i], h: Y[g.k + 1] - Y[g.j] });
  }
}
const resta = (p, F) => !pisa(p, F) ? [p] : [{ x: p.x, y: p.y, w: p.w, h: F.y - p.y }, { x: p.x, y: F.y + F.h, w: p.w, h: p.y + p.h - F.y - F.h }, { x: p.x, y: Math.max(p.y, F.y), w: F.x - p.x, h: Math.min(p.y + p.h, F.y + F.h) - Math.max(p.y, F.y) }, { x: F.x + F.w, y: Math.max(p.y, F.y), w: p.x + p.w - F.x - F.w, h: Math.min(p.y + p.h, F.y + F.h) - Math.max(p.y, F.y) }].filter(q => q.w > 0 && q.h > 0);
/* Área por dentro de un cuarto en L, sin sus paredes, en cm². */
const neta = r => { const T = tramos([r]), m = MI / 2; return area_(r) - suma(T, t => t.b - t.a) * m + 4 * m * m; };
const unida = L => { const v = new Set([0]); for (let s = true; s;) { s = false; L.forEach((p, i) => { if (!v.has(i) && [...v].some(j => toca_(L[j], p) >= Math.min(60, Math.max(p.w, p.h), Math.max(L[j].w, L[j].h)))) { v.add(i); s = true; } }); } return v.size === L.length; };
/* Una franja delgada vale si se apoya de lado a lado en otra pieza: es una muesca, no un corredor. */
const firme = (L, p) => Math.min(p.w, p.h) >= 60 || L.some(q => q !== p && toca_(q, p) >= Math.max(p.w, p.h) - 1);
/* Un cuarto con otra forma. Sus puertas y ventanas puestas a mano se quedan donde estaban, si esa pared sigue siendo suya. */
function conForma(r, P) {
  const L = rectas(P); if (!L.length || L.length > 7 || !unida(L) || L.some(p => !firme(L, p))) return null; const { al, f, ...q } = r, N = { ...q, ...L[0], ...(L.length > 1 ? { al: L.slice(1) } : {}) }, igual = f && L[0].x === r.x && L[0].y === r.y && L[0].w === r.w && L[0].h === r.h; if (igual) N.f = f;
  if (r.m) { const Q = trozos(r); N.o = (r.o || []).flatMap(o => { const p = Q[o.pi || 0]; if (!p) return []; const e = o.s % 2 ? 0 : 1, c = [p.y, p.x + p.w, p.y + p.h, p.x][o.s], a = (e ? p.x : p.y) + o.d, m = a + o.l / 2, z = enPieza(N, e, c, m), { pi, s, p: b } = z; if ([b.y, b.x + b.w, b.y + b.h, b.x][s] !== c || m < (e ? b.x : b.y) || m > (e ? b.x + b.w : b.y + b.h)) return []; const { pi: _, ...o2 } = o; return [{ ...o2, s, d: a - (e ? b.x : b.y), ...(pi ? { pi } : {}) }]; }); }
  return N;
}
const basta = (r, N) => r.t === 'pasillo' ? Math.min(N.w, N.h) >= 60 : N.w >= Math.min(r.w, chico(r.t)) && N.h >= Math.min(r.h, chico(r.t)) && Math.min(N.w, N.h) - MURO >= Math.min(Math.min(r.w, r.h) - MURO, TIPOS[r.t].min * .8) - 1;
/* Un cuarto toma el rectángulo F, sea pasillo, hueco o parte de otro cuarto. A los demás se les recorta y pueden quedar en L. null si a alguno no le alcanza. */
function toma(S, id, F) {
  usa(S); const z = zona(S), r = S.c.find(q => q.id === id); if (!r || r.t === 'escalera' || F.w < 1 || F.h < 1 || !dentro(F, z)) return null; let mio = [...trozos(r), F], n = S.n; const C = [];
  for (const q of S.c) {
    if (q === r) { C.push(q); continue; } if (!choca(q, F)) { C.push(q); continue; } if (q.t === 'escalera') return null;
    let L = rectas(trozos(q).flatMap(p => resta({ x: p.x, y: p.y, w: p.w, h: p.h }, F))); const flaco = L.filter(p => !firme(L, p)); L = L.filter(p => !flaco.includes(p)); mio.push(...flaco);   // las tiras inservibles van con lo que se tomó
    if (q.t === 'pasillo') { const N = L.length && conForma({ ...q, m: 0, o: undefined }, L); if (N && basta(q, N)) { C.push(N); continue; } for (const p of L) C.push({ ...q, al: undefined, m: 0, o: undefined, ...p, id: C.some(c => c.id === q.id) ? n++ : q.id }); continue; }
    const N = L.length && conForma(q, L); if (!N || !basta(q, N)) return null; C.push(N);
  }
  const N = conForma(r, mio); if (!N || rectas(mio).length > 7) return null; return { ...S, n, c: C.map(q => q === r ? N : q) };
}
/* Le quita F a un cuarto. Se lo queda el vecino que lo toca de lado a lado; si no hay, queda libre. */
function cedeL(S, id, F) {
  usa(S); const r = S.c.find(q => q.id === id), L = trozos(r).flatMap(p => resta(p, F)), N = L.length && conForma(r, L); if (!N || !basta(r, N)) return null; let D = { ...S, c: S.c.map(q => q === r ? N : q) }, g = null;
  for (const q of D.c) if (q.id !== id && q.t !== 'escalera' && !TIPOS[q.t].abierto) { const k = Math.max(...trozos(q).map(p => toca_(p, F))); if (k >= Math.max(F.w, F.h) - 1 || k >= Math.min(F.w, F.h) - 1 && k >= 60) if (!g || k + (q.t === 'pasillo' ? 1 : 0) > g.k) { const T = conForma(q, [...trozos(q), F]); if (T) g = { k, q, T }; } }
  return g ? { ...D, c: D.c.map(q => q === g.q ? g.T : q) } : D;
}
/* Jala un borde de la extensión i hasta c. Hacia afuera se mete en lo que haya; hacia adentro, lo devuelve. */
function mueveAla(S, id, i, e, lado, c, exacto) {
  usa(S); const r = S.c.find(q => q.id === id), P = r && trozos(r)[i]; if (!P) return S; const [p, s] = EJE[e], z = zona(S), c0 = lado ? P[p] + P[s] : P[p]; let d = topa(exacto ? c : cinco(c), e ? z.Y0 : z.X0, e ? z.Y1 : z.X1);
  if (!exacto) for (const q of celdas(S.c)) for (const m of [q[p], q[p] + q[s]]) if (Math.abs(m - c) <= 14 && Math.abs(m - c) < Math.abs(d - c) + 9) d = m;
  d = lado ? Math.max(d, P[p] + 60) : Math.min(d, P[p] + P[s] - 60); if (d === c0) return S; const F = { ...P, [p]: Math.min(d, c0), [s]: Math.abs(d - c0) };
  return ((lado ? d > c0 : d < c0) ? toma(S, id, F) : cedeL(S, id, F)) || S;
}
/* Por qué lados crece una extensión: los que no están pegados a otra pieza del mismo cuarto. */
const bordesAla = (r, i) => { const L = trozos(r), P = L[i]; return [[1, 0], [0, 1], [1, 1], [0, 0]].map(([e, l], s) => ({ e, lado: l, pega: Math.max(0, ...L.filter((_, j) => j !== i).map(q => alLado(P, s, q))) })).filter(b => b.pega < (b.e ? P.w : P.h) - 60); };
/* Lo que se le puede sumar a un cuarto: pasillos que lo tocan, huecos de la planta y un metro de cada vecino. Solo lo que no deja a nadie sin entrada. */
function ampliables(S, id) {
  usa(S); const z = zona(S), r = S.c.find(q => q.id === id); if (!r || r.t === 'escalera') return []; const L = [], V0 = vanos(S), ya = new Set(sinPaso(S, V0).map(q => q.id)), tr0 = [...V0.esc.values()].some(E => E.faltan), mal0 = revisa(S, V0).filter(a => /min|luz/.test(a.k)).length, M = marco(S.c.filter(q => !TIPOS[q.t].abierto)) || r;
  const prueba = (R, k, n) => { if (R.w < 60 || R.h < 60 || L.length > 11 || L.some(l => solape(l.R, R) > .5 * Math.min(l.R.w * l.R.h, R.w * R.h))) return; const D = toma(S, id, R); if (!D) return; const V = vanos(D); if (k === 'vecino' && revisa(D, V).filter(a => /min|luz/.test(a.k)).length > mal0) return; if (sinPaso(D, V).some(q => !ya.has(q.id)) || !tr0 && [...V.esc.values()].some(E => E.faltan)) return; L.push({ R, k, n }); };
  for (const q of S.c) if (q.t === 'pasillo' && contacto(q, r) >= 60) for (const p of trozos(q)) if (trozos(r).some(a => toca_(a, p) >= 60)) prueba({ x: p.x, y: p.y, w: p.w, h: p.h }, 'pasillo', q.id);
  for (const a of trozos(r)) for (const s of [0, 1, 2, 3]) {
    const e = s % 2, m = e ? { x: s === 1 ? a.x + a.w + 5 : a.x - 5 } : { y: s ? a.y + a.h + 5 : a.y - 5 };
    for (const f of [.5, .12, .88]) { const p = e ? { ...m, y: a.y + a.h * f } : { x: a.x + a.w * f, ...m }; if (S.c.some(q => contiene(q, p))) continue; const H = huecos(S.c, z, p).map(h => { const x0 = Math.max(h.x, e ? (s === 1 ? h.x : Math.max(h.x, h.x + h.w - 300)) : a.x), x1 = Math.min(h.x + h.w, e ? (s === 1 ? h.x + 300 : h.x + h.w) : a.x + a.w), y0 = Math.max(h.y, e ? a.y : (s ? h.y : h.y + h.h - 300)), y1 = Math.min(h.y + h.h, e ? a.y + a.h : (s ? h.y + 300 : h.y + h.h)); return { x: Math.max(x0, Math.min(M.x, r.x)), y: Math.max(y0, Math.min(M.y, r.y)), x1: Math.min(x1, Math.max(M.x + M.w, r.x + r.w)), y1: Math.min(y1, Math.max(M.y + M.h, r.y + r.h)) }; }).map(h => ({ x: h.x, y: h.y, w: h.x1 - h.x, h: h.y1 - h.y })).filter(h => h.w >= 60 && h.h >= 60).sort((a, b) => b.w * b.h - a.w * a.h)[0]; if (H) prueba(H, 'libre'); }
    for (const q of S.c) if (q !== r && q.t !== 'escalera' && q.t !== 'pasillo') for (const b of trozos(q)) { const l = alLado(a, s, b); if (l < 90) continue; const [p, w] = e ? ['y', 'h'] : ['x', 'w'], ini = Math.max(a[p], b[p]), largo = Math.min(l, b[w]) >= b[w] - 1 ? cinco(l / 2) : l; for (const u of [ini, ini + l - largo]) for (const hondo of [100, 80, 60]) if ((e ? b.w : b.h) - hondo >= 60) prueba(e ? { x: s === 1 ? b.x : b.x + b.w - hondo, y: u, w: hondo, h: largo } : { x: u, y: s ? b.y : b.y + b.h - hondo, w: largo, h: hondo }, 'vecino', q.id); }
  }
  return L;
}
/* Lo que un cuarto deja al irse lo toma el vecino que lo toca de lado a lado, mejor si no queda en L. Si no hay, queda libre. */
function llena(S, H, pref, no) {
  for (const h of rectas(H)) {
    if (h.w < 5 || h.h < 5) continue; let g = null;
    for (const q of S.c) {
      if (q.id === no || q.t === 'escalera' || TIPOS[q.t].abierto) continue; const k = Math.max(...trozos(q).map(p => { const t = toca_(p, h); return t && t >= (p.x + p.w === h.x || h.x + h.w === p.x ? h.h : h.w) - 1 ? t : 0; })); if (!k) continue;
      const T = conForma(q, [...trozos(q), h]); if (!T) continue; const social = /^(pasillo|sala|salacomedor|comedor|estar|recibidor)$/.test(q.t), ele = (T.al?.length || 0) - (q.al?.length || 0); if (ele > 0 && !social) continue;
      const n = Math.max(0, ele) * 3 + (q.id === pref ? 0 : 1.5) + (/^(bano|medio|bodega|vestidor|lavanderia)$/.test(q.t) ? 3 : 0) + (q.t === 'recibidor' ? 1 : 0); if (!g || n < g.n) g = { n, q, T };
    }
    if (g) S = { ...S, c: S.c.map(q => q === g.q ? g.T : q) };
  }
  return S;
}
/* Suelta un cuarto encima de otros y se abre sitio ahí: a los que estaban se les recorta, sin cambiarlos de lugar. x,y: esquina donde lo dejó la persona. */
function abreEn(...a) { return conAlas(abreEn$, a); }
function abreEn$(S, id, x, y, sobre) {
  usa(S); const r = S.c.find(q => q.id === id), B = S.c.find(q => q.id === sobre); if (!r || !B || r.t === 'escalera' || B.t === 'escalera' || B === r) return null; const z = zona(S), dos = pareja(S, id); if (dos && dos.id === sobre) return null;
  const M = dos ? marco([r, dos]) : { x: r.x, y: r.y, w: r.w, h: r.h }, X = x - r.x + M.x, Y = y - r.y + M.y, cx = X + M.w / 2, cy = Y + M.h / 2, van = dos ? [r, dos] : [r], limpio = { m: 0, o: undefined, f: undefined, gi: undefined }, L = [], area = M.w * M.h;
  const pone = (w, h, x0, y0, n) => { w = cinco(w); h = cinco(h); const F = { x: cinco(topa(x0, z.X0, z.X1 - w)), y: cinco(topa(y0, z.Y0, z.Y1 - h)), w, h }; if (w > z.X1 - z.X0 || h > z.Y1 - z.Y0 || L.some(l => l.F.x === F.x && l.F.y === F.y && l.F.w === F.w && l.F.h === F.h)) return; L.push({ F, n: n + Math.hypot(F.x + w / 2 - cx, F.y + h / 2 - cy) / 60 + Math.max(0, 1 - w * h / area) * 9 }); };
  const quietos = S.c.filter(q => !van.includes(q)), lx = [z.X0, z.X1], ly = [z.Y0, z.Y1]; for (const q of celdas(quietos)) { lx.push(q.x, q.x + q.w); ly.push(q.y, q.y + q.h); } const cerca = (V, v, l) => { let g = v; let d = 71; for (const m of V) for (const k of [m, m - l]) if (Math.abs(k - v) < d) { d = Math.abs(k - v); g = k; } return g; };
  for (const [w, h, giro] of [[M.w, M.h, 0], [M.h, M.w, 1]]) for (const f of [1, .85, .72, .58]) { if (giro && (dos || Math.abs(w - h) < 40)) continue; const a = w * Math.sqrt(f), b = h * Math.sqrt(f), px = cx - a / 2, py = cy - b / 2; pone(a, b, cerca(lx, px, a), cerca(ly, py, b), giro * 1.2); pone(a, b, cerca(lx, px, a), py, giro * 1.2 + .5); pone(a, b, px, cerca(ly, py, b), giro * 1.2 + .5); }
  if (!dos) for (const p of trozos(B)) for (const s of [0, 1, 2, 3]) for (const m of [1, .75, .55]) { const e = s % 2, lado = e ? p.h : p.w, hondo = topa(area * m / lado, chico(r.t), (e ? p.w : p.h) * .62); pone(e ? hondo : p.w, e ? p.h : hondo, s === 1 ? p.x + p.w - hondo : p.x, s === 2 ? p.y + p.h - hondo : p.y, -.3); }   // de pared a pared, por uno de sus lados
  for (const p of trozos(B)) for (const [w, h] of dos || Math.abs(M.w - M.h) < 40 ? [[M.w, M.h]] : [[M.w, M.h], [M.h, M.w]]) for (const f of [1, .8, .62]) { const a = w * Math.sqrt(f), b = h * Math.sqrt(f), g = w === M.w ? .8 : 2; for (const y0 of [p.y, p.y + p.h - b, cy - b / 2]) { pone(a, b, p.x - a, y0, g); pone(a, b, p.x + p.w, y0, g); } for (const x0 of [p.x, p.x + p.w - a, cx - a / 2]) { pone(a, b, x0, p.y - b, g); pone(a, b, x0, p.y + p.h, g); } }   // o justo al lado, si adentro no entra
  let g = null; const ya = new Set(sinPaso(S).map(q => q.id)), m0 = revisa(S).length, tr0 = trabada(S);
  for (const { F, n } of L.sort((a, b) => a.n - b.n).slice(0, 140)) {
    if (g && n >= g.n) break; const N = van.map(q => dos ? { ...q, ...limpio, x: cinco(F.x + (q.x - M.x) * F.w / M.w), y: cinco(F.y + (q.y - M.y) * F.h / M.h), w: cinco(q.w * F.w / M.w), h: cinco(q.h * F.h / M.h) } : { ...q, ...limpio, ...F }); if (N.some(q => !cabe(q.t, q))) continue;
    let D = { ...S, c: S.c.map(q => N.find(k => k.id === q.id) || q) }; const otros = D.c.filter(q => !van.some(v => v.id === q.id)); D = { ...D, c: otros };   // se recorta a los demás y luego se pone el cuarto
    const T = toma({ ...D, c: [...otros, { id: -7, t: 'bodega', ...F }] }, -7, F); if (!T) continue; const extra_ = T.c.find(q => q.id === -7); if (extra_.al || extra_.w !== F.w || extra_.h !== F.h) continue; D = { ...T, c: S.c.flatMap(q => { const k = N.find(k => k.id === q.id); return k ? [k] : T.c.filter(t => t.id === q.id); }).concat(T.c.filter(t => t.id !== -7 && !S.c.some(q => q.id === t.id))) };
    D = llena(D, resta({ x: M.x, y: M.y, w: M.w, h: M.h }, F).flatMap(h => D.c.reduce((P, q) => P.flatMap(p => trozos(q).reduce((A, b) => A.flatMap(a => resta(a, b)), [p])), [h])).filter(h => h.w > 0 && h.h > 0), sobre, id); if (!sigueAlFrente(S, D)) continue; if (S.es.lb && encimados(D)) continue;
    const V = vanos(D), sin = sinPaso(D, V).filter(q => !ya.has(q.id)).length, t = n + sin * 5 + Math.max(0, revisa(D, V).length - m0 - sin) * 3.2 + (!tr0 && [...V.esc.values()].some(E => E.faltan) ? 12 : 0) + suma(D.c, q => q.al ? q.al.length * .5 : 0); usa(S); if (!g || t < g.n) g = { n: t, S: D };
  }
  if (!g) return null; const yo = g.S.c.find(q => q.id === id); return { S: g.S, abre: sobre, junto: !trozos(B).some(b => choca(b, yo)), n: 0 };
}
/* Un pasillo que sobra: lo absorbe el ambiente social de al lado que deje a todos con entrada. null si ninguno puede. */
function absorbe(S, id) {
  usa(S); const h = S.c.find(q => q.id === id), ya = new Set(sinPaso(S).map(q => q.id)), tr0 = trabada(S); let g = null; if (!h) return null;
  for (const r of S.c) if (/^(sala|salacomedor|comedor|estar|recibidor)$/.test(r.t) && contacto(r, h) >= 60) { let D = S; for (const p of trozos(h)) D = D && toma(D, r.id, { x: p.x, y: p.y, w: p.w, h: p.h }); if (!D) continue; const mal = sinPaso(D).filter(q => !ya.has(q.id)).length; if (mal || !tr0 && trabada(D)) continue; const n = revisa(D).length * 10 - contacto(r, h) / 100; if (!g || n < g.n) g = { n, S: D, id: r.id }; }
  return g;
}

/* ---------- Paredes ---------- */
/* Tramos de pared: e 0 vertical (x=c) o 1 horizontal (y=c); n[0] cuarto del lado menor, n[1] del lado mayor. */
function tramos(C) {
  const L = new Map(), T = [], pon = (e, c, a, b, id, k) => { const q = e + ':' + c; if (!L.has(q)) L.set(q, []); L.get(q).push([a, b, id, k]); };
  for (const r of celdas(C)) { pon(0, r.x, r.y, r.y + r.h, r.id, 1); pon(0, r.x + r.w, r.y, r.y + r.h, r.id, 0); pon(1, r.y, r.x, r.x + r.w, r.id, 1); pon(1, r.y + r.h, r.x, r.x + r.w, r.id, 0); }
  for (const [q, B] of L) {
    const [e, c] = q.split(':').map(Number), P = [...new Set(B.flatMap(b => [b[0], b[1]]))].sort((a, b) => a - b); let u = null;
    for (let i = 0; i + 1 < P.length; i++) {
      const m = (P[i] + P[i + 1]) / 2, n = [null, null]; for (const b of B) if (b[0] < m && m < b[1]) n[b[3]] = b[2];
      if (n[0] === n[1]) u = null;
      else if (u && u.b === P[i] && u.n[0] === n[0] && u.n[1] === n[1]) u.b = P[i + 1];
      else T.push(u = { e, c, a: P[i], b: P[i + 1], n });
    }
  }
  return T;
}

/* ---------- Puertas, pasos y ventanas ---------- */
/* Cada vano: k p puerta, c corrediza, a paso abierto, v ventana, g portón; e,c línea de pared; a,b dónde empieza y termina;
   de: cuarto dueño; hacia: lado al que abre; g: bisagra en a (0) o en b (1). */
const PASA = {                                                 // por dónde conviene entrar a cada cuarto
  dormitorio: { pasillo: 9, estar: 9, sala: 8, salacomedor: 8, comedor: 6, vestidor: 2, estudio: 3, cocina: 1.5 }, bano: { pasillo: 9, estar: 8.5, vestidor: 5, comedor: 5, salacomedor: 7, sala: 7, dormitorio: 3.5, estudio: 2, lavanderia: 1.5, cocina: 1 },
  medio: { pasillo: 8, recibidor: 7, estar: 8, sala: 7, salacomedor: 7, comedor: 6, estudio: 2 }, cocina: { comedor: 9, salacomedor: 9, sala: 7, pasillo: 6, lavanderia: 2 }, comedor: { sala: 9, recibidor: 7, cocina: 8, pasillo: 6 }, sala: { comedor: 9, recibidor: 9, pasillo: 7, cocina: 6, garaje: 2 }, salacomedor: { cocina: 8, recibidor: 9, pasillo: 7, garaje: 2 },
  pasillo: { sala: 8, recibidor: 9, salacomedor: 8, comedor: 9, pasillo: 9, cocina: 4, escalera: 4 }, lavanderia: { cocina: 9, pasillo: 6, estar: 4, terraza: 4, garaje: 5, comedor: 3, patio: 3 }, estudio: { sala: 8, recibidor: 8, salacomedor: 8, pasillo: 9, estar: 8, comedor: 6 }, bodega: { cocina: 8, lavanderia: 8, pasillo: 6, garaje: 6, estar: 3, comedor: 2 },
  garaje: { sala: 6, salacomedor: 6, comedor: 5, pasillo: 6, lavanderia: 6, cocina: 5 }, escalera: { sala: 9, recibidor: 7, salacomedor: 9, pasillo: 8, comedor: 8, estar: 9 }, estar: { pasillo: 9, escalera: 9, sala: 8, comedor: 7 }, vestidor: { dormitorio: 9, bano: 3, pasillo: 1 }, balcon: { estar: 9, dormitorio: 8, sala: 8, pasillo: 6, comedor: 6, estudio: 6 }, terraza: { estar: 9, pasillo: 8, dormitorio: 6, sala: 7, estudio: 6 }, local: { sala: 3, pasillo: 3 }, recibidor: { sala: 9, salacomedor: 9, pasillo: 9, comedor: 7, escalera: 3 }, patio: { comedor: 8, salacomedor: 8, sala: 7, pasillo: 6, cocina: 5, estudio: 3 }, porche: {}
};
/* Circulación. Se pasa libremente por hall, sala y comedor. Nunca se entra a un dormitorio cruzando otro dormitorio, un baño o la cocina; por un dormitorio solo se llega a su baño, su vestidor o su balcón. */
const LIBRE = /^(pasillo|escalera|estar|sala|salacomedor|comedor|recibidor|porche)$/;
const DEJA = { bano: /^vestidor$/, cocina: /^(lavanderia|bodega|comedor|sala|salacomedor|pasillo|patio|terraza|balcon)$/, lavanderia: /^(patio|bodega|terraza|garaje|cocina)$/, garaje: /^(sala|salacomedor|comedor|pasillo|lavanderia|bodega|cocina|escalera|medio)$/, dormitorio: /^(bano|vestidor|balcon|terraza)$/, vestidor: /^bano$/, estudio: /^(balcon|terraza|medio)$/, terraza: /^(lavanderia|bodega|patio)$/ };
const deja = (a, b) => LIBRE.test(a) || !!DEJA[a]?.test(b);
const FUNDE = /^(sala|comedor|salacomedor|cocina)$/, seFunden = (a, b) => ABIERTO.some(([u, v]) => (a === u && b === v) || (a === v && b === u));
const ABIERTO = [['recibidor', 'sala'], ['recibidor', 'salacomedor'], ['recibidor', 'pasillo'], ['recibidor', 'comedor'], ['sala', 'comedor'], ['salacomedor', 'cocina'], ['salacomedor', 'sala'], ['salacomedor', 'comedor'], ['pasillo', 'salacomedor'], ['estar', 'pasillo'], ['estar', 'sala'], ['estar', 'comedor'], ['comedor', 'cocina'], ['sala', 'cocina'], ['pasillo', 'sala'], ['pasillo', 'comedor'], ['pasillo', 'pasillo'], ['pasillo', 'cocina']];
const barre = v => { const l = v.b - v.a, u = v.hacia ? v.c : v.c - l; return v.e ? { x: v.a, y: u, w: l, h: l } : { x: u, y: v.a, w: l, h: l }; };   // cuadro que ocupa la hoja al abrir
const crece = (r, m) => ({ x: r.x - m, y: r.y - m, w: r.w + 2 * m, h: r.h + 2 * m });
function vanos(S, cols = []) {                                 // cols: columnas { x, y, a, b } que puertas y ventanas deben esquivar
  const z = S._z || zona(S), alta = S.k > 0, C = S.c, T = tramos(C), R = Object.fromEntries(C.map(r => [r.id, r])), V = [], une = [], entra = new Set(), int = interiores(C, T); let desde = null;   // desde: por dónde se llega a esta planta
  const tipo = id => id == null ? null : R[id].t, cerr = id => id != null && !TIPOS[R[id].t].abierto;
  const fuera = t => cerr(t.n[0]) === cerr(t.n[1]) ? -1 : cerr(t.n[0]) ? 1 : 0;                                             // lado que da al aire, o -1 si es pared interior
  function claro(t, k) {                                       // aire libre delante de la pared: hasta el lindero o hasta otro cuarto
    const [p, s, o, w] = EJE[t.e], l = t.e ? (k ? S.l.f : S.l.p) : (k ? S.l.d : S.l.i), fin = k ? (t.e ? z.H : z.W) + ME / 2 + l.r : -ME / 2 - l.r; let d = l.t === 'v' ? 9999 : Math.abs(fin - t.c);
    for (const r of celdas(C)) if (!TIPOS[r.t].abierto && r[o] < t.b && t.a < r[o] + r[w]) { const g = k ? r[p] - t.c : t.c - r[p] - r[s]; if (g >= 0) d = Math.min(d, g); }
    return d;
  }
  const ju = t => S.ju && S.ju.find(([a, b]) => t.n.includes(a) && t.n.includes(b))?.[2];   // 1: la persona quitó esa pared; 0: la quiso entera
  T.forEach(t => { t.f = fuera(t); t.d = t.f < 0 ? 0 : claro(t, t.f); t.g = t.f >= 0 ? ME : cerr(t.n[0]) && !(t.n[0] != null && t.n[1] != null && extra(R[t.n[0]]) && extra(R[t.n[1]])) ? MI : 0; });
  if (S.es.lb) for (const r of C) if (enL(r)) for (const t of T) if (t.n.includes(r.id) && t.c !== (t.e ? r.y : r.x) && t.c !== (t.e ? r.y + r.h : r.x + r.w)) { t.in = 1; if (t.f < 0 && LIBRE.test(tipo(t.n[0])) && LIBRE.test(tipo(t.n[1]))) { t.bar = 1; t.g = 0; } }   // in: costado de un tramo, por ahí no se pasa; bar: lleva baranda en lugar de pared   // g: espesor; 0 donde no hay pared
  function libre_(t, mar) {                                    // pedazos del tramo sin puertas, ventanas ni columnas
    if (t.in && t.f < 0) return [];
    let L = [[t.a + MURO / 2 + mar, t.b - MURO / 2 - mar]]; const quita = (a, b) => { L = L.flatMap(([u, v]) => b <= u || a >= v ? [[u, v]] : [[u, a], [b, v]]); };
    for (const v of V) if (v.e === t.e && v.c === t.c) quita(v.a - 14, v.b + 14);
    if (RES?.fuera && t.n.includes(RES.en) && !t.n.includes(esc0.id)) { const b = RES.fuera, [p, s, o, w] = EJE[t.e]; if (t.c > b[p] - 14 && t.c < b[p] + b[s] + 14) quita(b[o] - 6, b[o] + b[w] + 6); }
    if (mar) for (const q of cols) { const [u, v, m, n] = t.e ? [q.y, q.x, q.b, q.a] : [q.x, q.y, q.a, q.b]; if (Math.abs(u - t.c) < (m + t.g) / 2) quita(v - n / 2 - 4, v + n / 2 + 4); }
    return L;
  }
  const esc0 = !alta && S.np > 1 && S.es.b && S.es.bl ? C.find(r => r.t === 'escalera') : null, RES = esc0 && bajoEscalera(S, T, tipo, escalera(int.get(esc0.id), orienta(S, esc0), 0), int.get(esc0.id), esc0);   // sitio que el baño de la escalera ocupa en el hall: ahí no van puertas ni pasos
  function hueco(t, lar, pref, mar = 8) {                      // sitio libre de largo lar dentro del tramo, lo más cerca de pref
    let g = null; for (const [u, v] of libre_(t, mar)) if (v - u >= lar - .01) { const a = topa(pref - lar / 2, u, v - lar), d = Math.abs(a + lar / 2 - pref); if (!g || d < g.d) g = { a, d }; }
    return g && g.a;
  }
  const pon = (k, t, a, lar, de, x) => { const v = { k, e: t.e, c: t.c, a, b: a + lar, de, n: t.n, f: t.f, w: t.g, ...x }; V.push(v); if (k !== 'v') { if (t.f >= 0 && !alta) entra.add(t.n[1 - t.f]); if (t.n[0] != null && t.n[1] != null) une.push([t.n[0], t.n[1]]); } return v; };
  function puerta(t, de, lar, k = 'p') {                       // pegada a la esquina del cuarto dueño, abriendo contra la pared
    const [, , o, w] = EJE[t.e], r = R[de]; let g = null;
    const hacia = t.n[1] === de ? 1 : 0;
    const cabe = Math.floor(Math.max(0, ...libre_(t, 4).map(([u, v]) => v - u))), min = /bano|medio|bodega|lavanderia|vestidor/.test(tipo(de)) ? 60 : 70;
    for (const [l, mar] of [[lar, 8], [lar, 4], [Math.min(lar, cabe), 4], [Math.min(lar, 80), 4], [Math.min(lar, 70), 4]]) {   // si una columna u otra puerta le quita sitio, se arrima más o se hace más angosta
      if (l < Math.min(lar, min) || g && g.n < 250) continue;
      for (const h of [0, 1]) { const a = hueco(t, l, h ? t.b : t.a, mar); if (a == null) continue; const esq = h ? r[o] + r[w] - a - l : a - r[o], n = esq + (h ? t.b - a - l : a - t.a) * .3 + (desde ? Math.hypot((t.e ? a + l / 2 : t.c) - desde[0], (t.e ? t.c : a + l / 2) - desde[1]) / 60 : 0) + (V.some(v => v.k === 'p' && choca(barre(v), crece(barre({ e: t.e, c: t.c, a, b: a + l, hacia }), 12))) ? 300 : 0); if (!g || n < g.n) g = { a, h, n, l }; }
    }
    return g && pon(k, t, g.a, g.l, de, { hacia: g.n > 250 && t.f >= 0 ? 1 - hacia : hacia, g: g.h });
  }
  /* 1. Lo que la persona ya decidió */
  for (const r of C) if (r.m) (r.o || []).forEach((q, i) => {
    const pz = trozos(r)[q.pi || 0]; if (!pz) return; const e = q.s % 2 ? 0 : 1, c = [pz.y, pz.x + pz.w, pz.y + pz.h, pz.x][q.s], base = e ? pz.x : pz.y, m = base + q.d + q.l / 2, t = T.find(t => t.e === e && t.c === c && t.a <= m && m <= t.b && t.n.includes(r.id)); if (!t) return; const j = ju(t); if (j === 1 && q.k !== 'v' || j === 0 && q.k === 'a') return;
    const lar = Math.min(q.l, t.b - t.a - MURO); if (lar < 45 || (q.k === 'v' && t.d < 60)) return;
    pon(q.k, t, topa(base + q.d, t.a + MURO / 2, t.b - MURO / 2 - lar), lar, r.id, { m: i, hacia: q.h ? (t.n[1] === r.id ? 0 : 1) : (t.n[1] === r.id ? 1 : 0), g: q.g || 0 });
  });
  const auto = id => id != null && !R[id].m, largo = t => t.b - t.a - MURO;
  /* 2. Ambientes que se comunican sin puerta. La cocina abierta pierde la pared; la cerrada la conserva y lleva puerta. */
  const abierta = id => tipo(id) !== 'cocina' || R[id].ab !== 0;
  for (const [u, v] of ABIERTO) for (const t of T) {
    const a = tipo(t.n[0]), b = tipo(t.n[1]); if (!((a === u && b === v) || (a === v && b === u)) || largo(t) < 70) continue; const j = ju(t); if (j === 0) continue;
    if (j !== 1 && (!abierta(t.n[0]) || !abierta(t.n[1]) || (!auto(t.n[0]) || !auto(t.n[1])) && (!(FUNDE.test(a) && FUNDE.test(b)) || V.some(q => q.e === t.e && q.c === t.c && q.a < t.b && t.a < q.b)))) continue;   // sala, comedor y cocina abierta se juntan aunque sus puertas sean a mano
    const k = a === 'cocina' ? t.n[0] : b === 'cocina' ? t.n[1] : null; if (j !== 1 && k != null && u !== 'comedor' && u !== 'salacomedor' && une.some(p => p.includes(k))) continue;
    const lar = j !== 1 && u === 'pasillo' && v !== 'pasillo' ? Math.min(largo(t), 120) : largo(t), p = hueco(t, lar, (t.a + t.b) / 2, 0); if (p != null) pon('a', t, p, lar, k ?? (a === v || (a === u && a === b) ? t.n[0] : t.n[1]), { hacia: 0, g: 0 });
  }
  /* La escalera se abre entera por donde se entra a subir (menos en la última planta) y por donde se llega (menos en la primera). */
  V.esc = new Map();
  for (const r of C) if (r.t === 'escalera') {
    const E = escalera(int.get(r.id), orienta(S, r), Math.min(S.k, Math.max(0, S.np - 2))), pide = bocas({ k: S.k, np: S.np }, { esc: new Map([[r.id, E]]) }, r), ya_ = new Set(); if (alta) entra.add(r.id); E.faltan = 0; V.esc.set(r.id, E); const debajo = !alta && S.np > 1 && S.es.b ? bajoEscalera(S, T, tipo, E, int.get(r.id), r) : null; if (r.m) { V.bajo = debajo; continue; }
    for (const f of pide) {
      const s = f.s;
      const e = s % 2 ? 0 : 1, c = [r.y, r.x + r.w, r.y + r.h, r.x][s], L = T.filter(t => t.e === e && t.c === c && t.n[s === 0 || s === 3 ? 1 : 0] === r.id && t.f < 0 && largo(t) >= 70); let hay = 0;
      for (const t of L) { const o = t.n[0] === r.id ? t.n[1] : t.n[0]; if (!CIRCULA[tipo(o)] || CIRCULA[tipo(o)] < 1 || !auto(o)) continue; let lo = t.a + MURO / 2, hi = t.b - MURO / 2; if (debajo?.tapa && s === E.entra) { const [p, q] = debajo.tapa; if (p <= lo + 2) lo = Math.max(lo, q); else if (q >= hi - 2) hi = Math.min(hi, p); } if (hi - lo < 58) continue; const libre = Math.max(0, Math.min(hi + 1, f.b) - Math.max(lo - 1, f.a)); if (ya_.has(t)) { hay += libre; continue; } const a = hueco(t, hi - lo, (lo + hi) / 2, 0); if (a != null) { pon('a', t, a, hi - lo, r.id, { hacia: 0, g: 0, boca: 1 }); hay += libre; ya_.add(t); } } if (hay < 80) E.faltan++;   // el frente de los escalones tiene que quedar despejado, no solo una esquina de ese lado
    }
    V.bajo = debajo;
  }
  /* 3. Ingreso desde la vía */
  const social = { recibidor: 25, porche: 9, sala: 8, salacomedor: 8, comedor: 5, pasillo: 4, cocina: 2, escalera: 3, estudio: 1 };
  if (!alta && ![...entra].some(id => social[tipo(id)])) {
    const L = []; for (const t of T) { if (t.f < 0 || t.d < 90 || largo(t) < 100) continue; const de = t.n[1 - t.f], q = social[tipo(de)]; if (!q || !auto(de)) continue; const via = t.e ? (t.f ? S.l.f : S.l.p) : (t.f ? S.l.d : S.l.i); L.push({ t, de, n: q + (tipo(t.n[t.f]) === 'porche' ? 9 : 0) + (t.e && t.f ? 40 : 0) + (via.t === 'v' ? 3 : 0) + Math.min(2, largo(t) / 200) }); }
    for (const { t, de } of L.sort((a, b) => b.n - a.n)) {
      const r = R[de], lar = Math.min(100, largo(t) - 16), [, , o, w] = EJE[t.e]; let q = null;
      for (const [x, m] of [[0, 22], [0, 8], [0, 4], [10, 4]]) { if (q || lar - x < 80 && x) break; for (const h of [0, 1]) { const l = lar - x, a = hueco(t, l, h ? t.b : t.a, m); if (a == null) continue; const n = Math.abs(a + l / 2 - (h ? r[o] + r[w] : r[o])) + (h ? 0 : 1); if (!q || n < q.n) q = { a, h, n, l }; } }
      if (q) { pon('p', t, q.a, q.l, de, { hacia: t.n[1] === de ? 1 : 0, g: q.h, ingreso: 1 }); break; }
    }
  }
  if (!alta) for (const r of C) if (auto(r.id) && (r.t === 'garaje' || r.t === 'local')) {                                              // portón a la vía
    const t = T.filter(t => t.f >= 0 && t.n[1 - t.f] === r.id && (t.e ? (t.f ? S.l.f : S.l.p) : (t.f ? S.l.d : S.l.i)).t === 'v' && largo(t) >= 150).sort((a, b) => (b.e && b.f) - (a.e && a.f) || largo(b) - largo(a))[0];
    if (t) for (let lar = Math.min(r.t === 'garaje' ? 300 : 240, largo(t) - 20); lar >= 130; lar -= 10) { const a = hueco(t, lar, (t.a + t.b) / 2, 5); if (a != null) { pon('g', t, a, lar, r.id, { hacia: 0, g: 0 }); entra.delete(r.id); break; } }
  }
  if (alta) { for (const r of C) if (r.t === 'escalera') { const s = V.esc.get(r.id).sale; desde = [r.x + [r.w / 2, r.w, r.w / 2, 0][s], r.y + [0, r.h / 2, r.h, r.h / 2][s]]; } } else { const v = V.find(v => v.ingreso); if (v) desde = v.e ? [(v.a + v.b) / 2, v.c] : [v.c, (v.a + v.b) / 2]; }
  /* 4. Cada cuarto se conecta con lo que ya tiene entrada */
  /* La casa se recorre por dentro desde una sola entrada: una puerta al patio o al costado no sirve para decir que un cuarto está comunicado. */
  const raiz = L => { const i = V.find(v => v.ingreso); if (i && L.includes(i.de)) return [i.de]; const n = id => (social[tipo(id)] || 0) + (V.some(v => v.k !== 'v' && v.e && v.f === 1 && v.n.includes(id)) ? 20 : 0); return L.length ? [L.reduce((a, b) => n(b) > n(a) ? b : a)] : []; };
  const cruza = (a, b) => tipo(a) === 'cocina' && R[a].ab === 0 && tipo(b) === 'pasillo';   // una cocina cerrada no se atraviesa
  const llega = () => {                                        // desde el ingreso (o desde la escalera, arriba) y solo por donde se debe pasar
    const E = [...entra].filter(id => !/garaje|local|patio|balcon|terraza/.test(tipo(id))), so = E.filter(id => LIBRE.test(tipo(id))), v = new Set(alta ? so.length ? so : E : raiz(so.length ? so : E)); for (let s = true; s;) { s = false; for (const [p, q] of une) for (const [a, b] of [[p, q], [q, p]]) if (v.has(a) && !v.has(b) && deja(tipo(a), tipo(b)) && !cruza(a, b)) { v.add(b); s = true; } } return v;
  };
  /* Baño y walk-in anclados a un dormitorio: solo se entra desde él, mientras se sigan tocando. */
  const G_ = grupos(C), suyo = new Set(G_.flatMap(g => [g.b?.id, g.w?.id]).filter(i => i != null)); const por = new Set(G_.filter(g => g.por).map(g => g.w.id)); V.wic = new Set(G_.filter(g => g.w || g.b.wi).map(g => g.d.id));
  const prin = G_.some(g => g.b) ? null : principal(S), no = new Set();
  for (let s = true; s;) {
    s = false; const v = llega(); let g = null;
    for (const t of T) for (const k of [0, 1]) {
      const de = t.n[k], a = t.n[1 - k]; if (!auto(de) || a == null || v.has(de) || !v.has(a) || no.has(t) || /porche|escalera/.test(tipo(de)) || /porche|balcon|terraza/.test(tipo(a)) || (tipo(a) === 'escalera' && tipo(de) !== 'pasillo' && tipo(de) !== 'estar')) continue;
      const lar = Math.min(TIPOS[tipo(de)].p || 90, largo(t) - (largo(t) < 98 ? 10 : 16)); if (lar < 60) continue;
      let n = PASA[tipo(de)]?.[tipo(a)]; if (!n || !deja(tipo(a), tipo(de)) || cruza(a, de)) continue; const banos = C.filter(r => r.t === 'bano'), camas = C.filter(r => r.t === 'dormitorio').length;
      if (suyo.has(de) ? R[a].su !== R[de].su : tipo(de) === 'bano' && R[a].su && (camas > 1 || tipo(a) !== 'dormitorio')) continue; if (por.has(de) && tipo(a) !== 'bano') continue; if (suyo.has(de) && (tipo(a) === 'dormitorio' || por.has(de))) n = 12;
      if (!suyo.has(de) && tipo(de) === 'bano' && tipo(a) === 'dormitorio' && camas > 1 && !banos.some(r => r.id !== de && v.has(r.id))) continue;   // el único baño no puede quedar dentro de un dormitorio
      if (tipo(de) === 'bano' && a === prin && C.filter(r => r.t === 'bano').length > 1 && C.some(r => r.t === 'bano' && r.id !== de && v.has(r.id))) n = 12;   // baño propio del dormitorio principal
      n += (tipo(de) === 'pasillo' ? 4 : /dormitorio|bano/.test(tipo(de)) ? 0 : 2) + Math.min(1, largo(t) / 120) - (desde ? Math.min(.9, Math.hypot((t.e ? topa(desde[0], t.a, t.b) : t.c) - desde[0], (t.e ? t.c : topa(desde[1], t.a, t.b)) - desde[1]) / 800) : 0); if (!g || n > g.n) g = { n, t, de, lar };
    }
    if (g) { s = true; if (/balcon|terraza/.test(tipo(g.de))) { let a = null, l = g.lar; for (; l >= 80 && (a = hueco(g.t, l, (g.t.a + g.t.b) / 2)) == null; l -= 20); if (a != null) pon('c', g.t, a, l, g.de, { hacia: 0, g: 0 }); else if (!puerta(g.t, g.de, Math.min(80, largo(g.t) - 16))) no.add(g.t); } else if (!puerta(g.t, g.de, g.lar)) no.add(g.t); }
  }
  const v = llega();
  if (!alta) for (const r of C) if (auto(r.id) && !v.has(r.id) && !/porche|garaje|local|dormitorio|bano|medio|vestidor/.test(r.t)) { const t = T.filter(t => t.f >= 0 && t.n[1 - t.f] === r.id && t.d >= 90 && largo(t) >= 76).sort((a, b) => largo(b) - largo(a))[0]; if (t) puerta(t, r.id, Math.min(90, largo(t) - 16)); }
  /* la lavandería sale siempre al patio de atrás */
  if (!alta) for (const r of C) if (r.t === 'lavanderia' && auto(r.id) && !V.some(q => q.k !== 'v' && q.f >= 0 && q.n.includes(r.id))) { const t = T.find(t => t.f === 0 && t.e && t.n[1] === r.id && t.d >= 90 && largo(t) >= 76); if (t) puerta(t, r.id, Math.min(80, largo(t) - 10)); }
  /* salida al patio de atrás */
  if (!alta && !V.some(q => q.k !== 'v' && q.f === 0 && q.e)) for (const u of ['lavanderia', 'cocina', 'pasillo', 'comedor']) { const t = T.find(t => t.f === 0 && t.e && tipo(t.n[1]) === u && auto(t.n[1]) && t.d >= 90 && largo(t) >= 86); if (t && puerta(t, t.n[1], u === 'pasillo' ? Math.min(90, largo(t) - 10) : 80)) break; }
  /* 5. Ventanas */
  for (const r of C) if (auto(r.id) && TIPOS[r.t].v) {
    const L = T.filter(t => t.f >= 0 && t.n[1 - t.f] === r.id && t.d >= 95).map(t => ({ t, n: Math.min(largo(t), 330) / 100 + (t.e ? 1.4 : 0) + (t.d > 250 ? .8 : 0) })).sort((a, b) => b.n - a.n); let q = /^sala|estar/.test(r.t) ? 2 : 1;
    for (const { t } of L) { if (!q) break; for (const [f, mar] of [[1, 15], [.75, 15], [.5, 15], [.5, 6], [.35, 6]]) { const lar = cinco(Math.min(TIPOS[r.t].v * f, largo(t) - 40)), a = lar >= 40 ? hueco(t, lar, (t.a + t.b) / 2, mar) : null; if (a != null) { pon('v', t, a, lar, r.id); q--; break; } } }
  }
  if (V.bajo) { const r = C.find(r => r.t === 'escalera'); V.bajo = bajoEscalera(S, T, tipo, V.esc.get(r.id), int.get(r.id), r, V); int.set(-1, V.bajo.r); if (V.bajo.puerta) V.push(V.bajo.puerta); if (V.bajo.paso) V.push(V.bajo.paso); }
  V.bar = T.filter(t => t.bar); V.une = une; V.T = T; V.hueco = hueco; V.llega = llega(); V.int = int; return V;
}
/* Vanos a mano: al tocar uno, su cuarto deja de acomodarlos solo y recuerda los suyos. */
const enPieza = (r, e, c, m) => { const L = trozos(r), i = r.al ? Math.max(0, L.findIndex(p => e ? (c === p.y || c === p.y + p.h) && m > p.x && m < p.x + p.w : (c === p.x || c === p.x + p.w) && m > p.y && m < p.y + p.h)) : 0, p = L[i]; return { p, s: e ? (c === p.y ? 0 : 2) : (c === p.x ? 3 : 1), ...(i ? { pi: i } : {}) }; };
const deCuarto = (r, v) => { const { p, ...z } = enPieza(r, v.e, v.c, (v.a + v.b) / 2); return deCuarto_(r, v, p, z); };
const deCuarto_ = (r, v, p, z) => ({ k: v.k, ...z, d: v.a - (v.e ? p.x : p.y), l: v.b - v.a, g: v.g || 0, h: v.hacia === (v.n[1] === r.id ? 1 : 0) ? 0 : 1 });
const congela = (S, V, id, f = o => o) => ({ ...S, c: S.c.map(r => r.id === id ? { ...r, m: 1, o: f(V.filter(v => v.de === id && !v.bajo).map(v => deCuarto(r, v))) } : r) });
const quitaVano = (S, V, v) => { const i = V.filter(q => q.de === v.de).indexOf(v); return congela(S, V, v.de, o => o.filter((_, j) => j !== i)); };
const cambiaVano = (S, V, v, x) => { const i = V.filter(q => q.de === v.de).indexOf(v); return congela(S, V, v.de, o => o.map((q, j) => j === i ? { ...q, ...x } : q)); };
/* Pone un vano en la pared más cercana a x,y. Devuelve { S, id, i } o null si ahí no va. V son los vanos sin el que se mueve. */
function ponVano(S, V, k, x, y, l, x0 = {}) {
  const R = Object.fromEntries(S.c.map(r => [r.id, r])), cerr = id => id != null && !TIPOS[R[id].t].abierto; let g = null;
  for (const t of V.T) {
    if ((!cerr(t.n[0]) && !cerr(t.n[1])) || (k === 'v' && (t.f < 0 || t.d < 60)) || t.b - t.a - MURO < 50 || (k !== 'v' && t.n.every(i => i != null && R[i].t === 'dormitorio'))) continue;   // entre dos dormitorios no va puerta
    const [u, v] = t.e ? [x, y] : [y, x], d = Math.hypot(u - topa(u, t.a, t.b), v - t.c); if (!g || d < g.d) g = { t, d, u, lado: v >= t.c ? 1 : 0 };
  }
  if (!g) return null; const { t, u } = g, lar = Math.min(l, cinco(t.b - t.a - MURO - 4)), a = V.hueco(t, lar, cinco(u), 2); if (a == null) return null;
  const id = cerr(t.n[g.lado]) ? t.n[g.lado] : t.n[1 - g.lado], r = R[id], { p: pz, ...lado_ } = enPieza(r, t.e, t.c, a + lar / 2), q = { k, ...lado_, d: a - (t.e ? pz.x : pz.y), l: lar, g: x0.g ?? (a - t.a < t.b - a - lar ? 0 : 1), h: x0.h || 0 };
  const N = congela(S, V, id, o => [...o, q]); return { S: N, id, i: N.c.find(c => c.id === id).o.length - 1, d: g.d };
}
/* Paredes de un cuarto que se pueden quitar o volver a poner: [{ id, abierta }]. */
function juntas(S, V, id) { const R = Object.fromEntries(S.c.map(r => [r.id, r])), o = []; for (const t of V.T) { if (!t.n.includes(id) || t.b - t.a - MURO < 70) continue; const q = t.n[0] === id ? t.n[1] : t.n[0]; if (q == null || !seFunden(R[id].t, R[q].t)) continue; const l = Math.max(0, ...V.filter(v => v.k === 'a' && v.e === t.e && v.c === t.c && v.a >= t.a && v.b <= t.b).map(v => v.b - v.a)), e = l >= t.b - t.a - MURO - 6, y = o.find(z => z.id === q); if (y) y.abierta &&= e; else o.push({ id: q, abierta: e }); } return o; }
const ponJunta = (S, a, b, v) => ({ ...S, ju: [...(S.ju || []).filter(([p, q]) => !(p === a && q === b || p === b && q === a)), [a, b, v]] });
const entreCamas = (S, V, x, y) => { let g = null; for (const t of V.T) { const [u, v] = t.e ? [x, y] : [y, x], d = Math.hypot(u - topa(u, t.a, t.b), v - t.c); if (!g || d < g.d) g = { t, d }; } return !!g && g.t.n.every(i => S.c.find(r => r.id === i)?.t === 'dormitorio'); };   // ¿la pared más cercana separa dos dormitorios?
const principal = S => { const D = S.c.filter(r => r.t === 'dormitorio'); return D.length ? D.reduce((a, b) => b.w * b.h > a.w * a.h ? b : a).id : null; };
const sinNombre = /^(pasillo|recibidor|estar|sala|comedor|salacomedor)$/;   // ambientes abiertos: su nombre y sus medidas se pueden borrar del plano
function nombres(S) {                                           // se numeran a lo largo de toda la casa; los pasillos, por planta
  const P = plantas(S), n = cuenta(P.flat()), i = {}, m = {}; for (const C of P) { const baja = C === P[0]; const aqui = cuenta(C); i.pasillo = 0; for (const r of C) { i[r.t] = (i[r.t] || 0) + 1; const k = r.t !== 'escalera' && (r.t === 'pasillo' ? aqui : n)[r.t] > 1 ? ' ' + i[r.t] : ''; m[r.id] = { n: TIPOS[r.t].n + k + (r.wi && r.t === 'bano' ? ' con walk-in' : ''), s: (TIPOS[r.t].s || TIPOS[r.t].n) + k }; }
    const H = C.filter(r => r.t === 'pasillo'); for (const r of H) { const hall = Math.min(r.w, r.h) - MURO >= 135, mudo = H.some(q => q !== r && contacto(r, q) >= 60 && (q.w * q.h > r.w * r.h || (q.w * q.h === r.w * r.h && q.id < r.id))), t = !hall ? 'Pasillo' : !baja ? 'Hall' : !n.recibidor && !r.ex && r.y + r.h > fachada(C) - 6 ? 'Recibidor' : 'Pasillo'; if (r.ex && !C.some(q => q !== r && !extra(q) && q.t !== 'escalera' && LIBRE.test(q.t) && contacto(q, r) >= 60)) { const solo = !H.some(q => q !== r && extra(q) && contacto(q, r) >= 60 && q.w * q.h > r.w * r.h); m[r.id] = { n: 'Espacio libre', s: 'Libre', mudo: !solo }; continue; } m[r.id] = { n: t, s: t, mudo }; }
    for (const r of C) if (r.nn && sinNombre.test(r.t)) m[r.id].mudo = true;   // la persona borró su nombre del plano
  } return m;
}
const metros = (v, d = 2) => (v / 100).toFixed(d).replace('.', ',');
function revisa(S, V = vanos(S)) {
  const A = [], N = nombres(S), n = cuenta(plantas(S).flat()), abajo = S.k ? S.pl[0].filter(r => !TIPOS[r.t].cielo) : null, zk = S.k ? zona(S) : null, vuela = S.k ? Math.max(volado(S, 'f'), volado(S, 'p'), volado(S, 'i'), volado(S, 'd')) : 0;
  for (const r of S.c) {
    const T = TIPOS[r.t], I = V.int.get(r.id), lo = Math.min(I.w, I.h), pone = (k, m) => A.push({ k, id: r.id, m: `${N[r.id].n}: ${m}` });
    if (r.t !== 'escalera' && !extra(r) && lo < T.min - 1) pone('min', `tiene ${metros(lo)} m por dentro y lo mínimo es ${metros(T.min)} m.`);
    const claro = id => V.some(v => (v.k === 'v' && v.de === id) || (v.k === 'c' && v.n.includes(id)));   // la cocina abierta se ventila por la sala o el comedor
    if (/^(dormitorio|sala|salacomedor|estudio|estar|cocina)$/.test(r.t) && !claro(r.id) && !(r.t === 'cocina' && V.some(v => v.k === 'a' && v.b - v.a >= 90 && v.n.includes(r.id) && v.n.some(i => i != null && i !== r.id && /sala|comedor/.test(S.c.find(q => q.id === i)?.t) && claro(i)))) && !(/^sala/.test(r.t) && V.some(v => v.k === 'a' && v.b - v.a >= 150 && v.n.includes(r.id) && v.n.some(i => i != null && i !== r.id && S.c.find(q => q.id === i)?.t === 'recibidor' && claro(i))))) pone('luz', 'no tiene ventana. Necesita una pared que dé a la calle o a un patio.');
    if (r.t === 'escalera') { const e = V.esc.get(r.id); if (e.cabe < e.N) pone('min', `caben ${e.cabe} subidas y para ${metros(S.al[Math.min(S.k, 2)])} m hacen falta ${e.N}. Dale más espacio o cambia el tipo.`); else if (!e.ancho) pone('min', `los tramos quedan con menos de ${metros(S.es.an)} m de ancho.`); if (e.faltan && !r.m) pone('acceso', S.np === 1 || !S.k ? 'no hay cómo entrar a subir. Gírala o ponle un pasillo o la sala al lado.' : 'no hay cómo salir de ella en esta planta. Gírala o ponle un pasillo al lado.'); }
    else if (r.t !== 'porche' && !extra(r) && !V.llega.has(r.id) && !aparte(S, V, r)) pone('acceso', /dormitorio|bano|medio|estudio/.test(r.t) ? `no tiene entrada desde ${S.k ? 'el hall o la sala de estar' : 'el pasillo, la sala o el comedor'}.` : S.k ? 'no se puede entrar desde el hall ni la sala de estar.' : 'no se puede entrar desde el resto de la casa.');
    if (r.t === 'recibidor' && !S.k && r.y + r.h < fachada(S.c) - 5) pone('frente', 'debe quedar en la fachada de adelante, por donde se entra a la casa.');
    if (abajo) { let m = 0; for (const p of trozos(r)) for (const [x, y] of [[p.x, p.y], [p.x + p.w, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h]]) m = Math.max(m, Math.min(9999, ...abajo.flatMap(trozos).map(q => Math.hypot(Math.max(q.x - x, 0, x - q.x - q.w), Math.max(q.y - y, 0, y - q.y - q.h))))); const pasa = Math.max(...trozos(r).map(r => Math.max(zk.X0 - r.x, zk.Y0 - r.y, r.x + r.w - zk.X1, r.y + r.h - zk.Y1))); if (pasa > 5) pone('aire', `vuela ${metros(pasa)} m más de lo permitido. Achícalo o agranda la planta baja.`); else if (m > vuela * 1.42 + 15) pone('aire', `queda en el aire: debajo no hay casa en ${metros(m)} m.`); }
  }
  if (S.es.b && S.np > 1 && !S.k) { const e = S.c.find(r => r.t === 'escalera'), q = S.es.b === 1 ? 'Baño bajo la escalera' : 'Bodega bajo la escalera'; if (e) { if (!V.bajo) A.push({ k: 'bajo', id: e.id, m: `${q}: no hay espacio debajo del último tramo.` }); else if (!V.bajo.puerta) A.push({ k: 'bajo', id: e.id, m: `${q}: no tiene por dónde entrar. El último tramo debe dar al hall o a la sala.` }); else if (S.es.b === 1 && V.bajo.medidas[0] < 89) A.push({ k: 'bajo', id: e.id, m: `${q}: quedan ${metros(V.bajo.medidas[0])} m de ancho y lo mínimo es 0,90 m. Dale más ancho al tramo.` }); } }
  if (!n.bano) A.push({ k: 'falta', t: 'bano', m: 'Falta un baño.' }); if (!n.cocina) A.push({ k: 'falta', t: 'cocina', m: 'Falta la cocina.' });
  return A;
}

/* ---------- Muebles ---------- */
/* w × h en cm con el respaldo arriba. p: va contra la pared. alto: no va delante de una ventana. l: largo ajustable [mín, máx]. */
const O_ = (x, y, a, b = a) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0`, B_ = (x, y, w, h, r = 0) => r ? `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}z` : `M${x} ${y}h${w}v${h}h${-w}z`;
const almohadas = w => w > 120 ? B_(8, 8, w / 2 - 12, 36, 8) + B_(w / 2 + 4, 8, w / 2 - 12, 36, 8) : B_(14, 8, w - 28, 36, 8), cama = (w, h) => B_(0, 0, w, h, 6) + almohadas(w) + `M0 62h${w}M0 78h${w}`;
const sillas = (w, y, n) => Array.from({ length: n }, (_, i) => B_(w * (i + .5) / n - 21, y, 42, 42, 8)).join(''), sofa = n => (w, h) => B_(0, 0, w, h, 14) + `M18 ${h}V22H${w - 18}V${h}` + Array.from({ length: n - 1 }, (_, i) => `M${18 + (w - 36) * (i + 1) / n} 22V${h}`).join('');
const MUEBLES = {
  meson:     { c: 'A', n: 'Mesón', w: 120, h: 60, p: 1, l: [20, 400], d: (w, h) => B_(0, 0, w, h) },
  fregadero: { c: 'B', n: 'Fregadero', w: 80, h: 60, p: 1, d: (w, h) => B_(0, 0, w, h) + B_(14, 14, w - 28, 34, 7) + `M${w / 2} 5v14` + O_(w / 2, 32, 2.5) },
  estufa:    { c: 'C', n: 'Cocina de hornillas', w: 60, h: 60, p: 1, d: (w, h) => B_(0, 0, w, h) + O_(17, 17, 9) + O_(43, 17, 9) + O_(17, 40, 9) + O_(43, 40, 9) + `M0 54h60` },
  refri:     { c: 'D', n: 'Refrigeradora', w: 70, h: 70, p: 1, alto: 1, d: (w, h) => B_(0, 0, w, h, 4) + `M0 60h${w}M${w - 12} 64h-16` },
  barra:     { c: 'E', n: 'Barra', w: 160, h: 50, l: [90, 300], d: (w, h) => { const n = Math.max(1, Math.floor(w / 62)); let o = B_(0, 0, w, h, 5); for (let i = 0; i < n; i++) o += O_(w * (i + .5) / n, h + 20, 15); return o; } },
  isla:      { c: 'F', n: 'Isla', w: 150, h: 85, l: [100, 260], d: (w, h) => B_(0, 0, w, h, 4) + B_(8, 8, w - 16, h - 16, 3) },
  ducha:     { c: 'G', n: 'Ducha', w: 90, h: 90, p: 1, l: [70, 160], d: (w, h) => B_(0, 0, w, h) + `M0 0L${w} ${h}M${w} 0L0 ${h}` + O_(w / 2, h / 2, 5) },
  tina:      { c: 'H', n: 'Tina', w: 160, h: 75, p: 1, d: (w, h) => B_(0, 0, w, h) + B_(8, 8, w - 16, h - 16, 26) + O_(26, h / 2, 3) },
  inodoro:   { c: 'I', n: 'Inodoro', w: 40, h: 65, p: 1, d: () => B_(1, 0, 38, 18, 4) + O_(20, 42, 17, 23) + O_(20, 44, 11, 16) },
  lavamanos: { c: 'J', n: 'Lavamanos', w: 50, h: 45, p: 1, d: (w, h) => B_(0, 0, w, h, 10) + O_(w / 2, 25, 17, 13) + `M${w / 2} 4v10` },
  mesonb:    { c: 'K', n: 'Mesón con lavamanos', w: 100, h: 52, p: 1, l: [80, 220], d: (w, h) => B_(0, 0, w, h) + O_(w / 2, 29, 20, 14) + `M${w / 2} 5v11` },
  cama1:     { c: 'L', n: 'Cama de 1½ plaza', w: 105, h: 190, p: 1, d: cama },
  cama2:     { c: 'M', n: 'Cama de 2 plazas', w: 135, h: 190, p: 1, d: cama },
  cama3:     { c: 'N', n: 'Cama de 2½ plazas', w: 160, h: 200, p: 1, d: cama },
  cama4:     { c: 'O', n: 'Cama de 3 plazas', w: 200, h: 200, p: 1, d: cama },
  velador:   { c: 'P', n: 'Velador', w: 45, h: 40, p: 1, d: (w, h) => B_(0, 0, w, h, 3) + O_(w / 2, h / 2, 9) },
  closet:    { c: 'Q', n: 'Clóset', w: 180, h: 60, p: 1, alto: 1, l: [90, 400], d: (w, h) => { let o = B_(0, 0, w, h) + `M0 28h${w}`; for (let x = 14; x < w - 6; x += 20) o += `M${x} 10l4 36`; return o + `M${w / 2} 60v-6`; } },
  escritorio:{ c: 'R', n: 'Escritorio', w: 120, h: 60, p: 1, l: [90, 200], d: (w, h) => B_(0, 0, w, h, 3) + B_(w / 2 - 22, 42, 44, 44, 10) },
  tocador:   { c: 'S', n: 'Tocador', w: 100, h: 45, p: 1, d: (w, h) => B_(0, 0, w, h, 3) + `M15 5h${w - 30}` + O_(w / 2, 56, 17) },
  sofa3:     { c: 'T', n: 'Sofá de 3 puestos', w: 210, h: 90, p: 1, d: sofa(3) },
  sofa2:     { c: 'U', n: 'Sofá de 2 puestos', w: 150, h: 90, p: 1, d: sofa(2) },
  sillon:    { c: 'V', n: 'Sillón', w: 85, h: 85, p: 1, d: sofa(1) },
  centro:    { c: 'W', n: 'Mesa de centro', w: 100, h: 55, d: (w, h) => B_(0, 0, w, h, 8) + B_(8, 8, w - 16, h - 16, 5) },
  tv:        { c: 'X', n: 'Mueble de TV', w: 160, h: 40, p: 1, l: [100, 260], d: (w, h) => B_(0, 0, w, h, 3) + `M22 14h${w - 44}` },
  mesa4:     { c: 'Y', n: 'Comedor de 4 puestos', w: 120, h: 164, d: w => B_(0, 40, w, 84, 6) + sillas(w, 0, 2) + sillas(w, 122, 2) },
  mesa6:     { c: 'Z', n: 'Comedor de 6 puestos', w: 175, h: 170, d: w => B_(0, 40, w, 90, 6) + sillas(w, 0, 3) + sillas(w, 128, 3) },
  mesa8:     { c: 'a', n: 'Comedor de 8 puestos', w: 230, h: 180, d: w => B_(0, 40, w, 100, 6) + sillas(w, 0, 4) + sillas(w, 138, 4) },
  redonda:   { c: 'b', n: 'Mesa redonda', w: 180, h: 180, d: () => O_(90, 90, 54) + B_(69, 0, 42, 38, 8) + B_(69, 142, 42, 38, 8) + B_(0, 69, 38, 42, 8) + B_(142, 69, 38, 42, 8) },
  lavadora:  { c: 'c', n: 'Lavadora', w: 60, h: 60, p: 1, d: (w, h) => B_(0, 0, w, h, 4) + O_(30, 34, 19) + `M8 9h14` },
  secadora:  { c: 'd', n: 'Secadora', w: 60, h: 60, p: 1, d: (w, h) => B_(0, 0, w, h, 4) + O_(30, 34, 19) + O_(30, 34, 11) + `M8 9h14` },
  piedra:    { c: 'e', n: 'Piedra de lavar', w: 80, h: 60, p: 1, d: (w, h) => B_(0, 0, w, h) + B_(7, 8, 28, h - 16, 4) + [16, 26, 36, 46].map(y => `M42 ${y}h${w - 49}`).join('') },
  librero:   { c: 'f', n: 'Librero', w: 120, h: 32, p: 1, alto: 1, l: [60, 300], d: (w, h) => { let o = B_(0, 0, w, h); for (let x = 30; x < w; x += 30) o += `M${x} 0v${h}`; return o; } },
  estante:   { c: 'g', n: 'Estantería', w: 150, h: 45, p: 1, alto: 1, l: [60, 400], d: (w, h) => B_(0, 0, w, h) + `M0 0L${w} ${h}M${w} 0L0 ${h}` },
  mostrador: { c: 'h', n: 'Mostrador', w: 180, h: 55, l: [90, 400], d: (w, h) => B_(0, 0, w, h, 3) + `M0 14h${w}` },
  auto:      { c: 'i', n: 'Auto', w: 180, h: 440, d: () => B_(0, 0, 180, 440, 40) + 'M20 128Q90 96 160 128L146 176Q90 160 34 176zM36 326Q90 340 144 326L156 368Q90 390 24 368zM34 190v124M146 190v124' },
  moto:      { c: 'j', n: 'Moto', w: 80, h: 200, d: () => B_(28, 0, 24, 58, 12) + B_(28, 142, 24, 58, 12) + B_(26, 66, 28, 78, 12) + 'M4 52Q40 36 76 52' },
  hamaca:    { c: 'k', n: 'Hamaca', w: 240, h: 70, d: () => 'M0 35L30 35M210 35L240 35M30 35Q120 -22 210 35Q120 92 30 35zM30 35Q120 12 210 35M30 35Q120 58 210 35' },
  parrilla:  { c: 'l', n: 'Parrilla', w: 110, h: 60, p: 1, d: (w, h) => B_(0, 0, w, h, 3) + B_(10, 10, 60, 40, 3) + [20, 30, 40, 50, 60].map(x => `M${x} 10v40`).join('') },
  planta:    { c: 'm', n: 'Planta', w: 50, h: 50, d: () => O_(25, 25, 11) + [0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3, x = 25 + 24 * Math.cos(a), y = 25 + 24 * Math.sin(a), p = 25 + 15 * Math.cos(a + .7), q = 25 + 15 * Math.sin(a + .7); return `M25 25Q${p.toFixed(0)} ${q.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}`; }).join('') },
  arbol:     { c: 'n', n: 'Árbol', w: 160, h: 160, d: () => { let o = 'M'; for (let i = 0; i <= 12; i++) { const a = i * Math.PI / 6, r = 70, x = 80 + r * Math.cos(a), y = 80 + r * Math.sin(a); o += i ? `A20 20 0 0 1 ${x.toFixed(0)} ${y.toFixed(0)}` : `${x.toFixed(0)} ${y.toFixed(0)}`; } return o + O_(80, 80, 6); } }
};
const PIEZA = Object.fromEntries(Object.entries(MUEBLES).map(([k, m]) => [m.c, k]));
const CAMAS = ['cama1', 'cama2', 'cama3', 'cama4'];
const SURTIDO = {                                              // lo que se puede poner en cada cuarto
  cocina: ['meson', 'fregadero', 'estufa', 'refri', 'barra', 'isla', 'mesa4'], bano: ['ducha', 'tina', 'inodoro', 'lavamanos', 'mesonb'], medio: ['inodoro', 'lavamanos', 'mesonb'], dormitorio: [...CAMAS, 'velador', 'closet', 'escritorio', 'tocador', 'tv', 'sillon'],
  sala: ['sofa3', 'sofa2', 'sillon', 'centro', 'tv', 'librero', 'hamaca', 'planta'], comedor: ['mesa4', 'mesa6', 'mesa8', 'redonda', 'librero', 'planta'], salacomedor: ['sofa3', 'sofa2', 'sillon', 'centro', 'tv', 'mesa4', 'mesa6', 'redonda', 'hamaca', 'planta'],
  lavanderia: ['lavadora', 'secadora', 'piedra', 'meson', 'estante'], estudio: ['escritorio', 'librero', 'sillon', 'sofa2', 'cama1'], bodega: ['estante'], garaje: ['auto', 'moto', 'estante'], local: ['mostrador', 'estante', 'mesa4', 'escritorio', 'refri'],
  recibidor: ['tocador', 'librero', 'sillon', 'planta', 'closet'], porche: ['hamaca', 'sillon', 'planta', 'redonda'], patio: ['arbol', 'planta', 'hamaca', 'parrilla', 'redonda', 'piedra'], pasillo: ['librero', 'planta'], escalera: [], estar: ['sofa3', 'sofa2', 'sillon', 'centro', 'tv', 'librero', 'escritorio', 'planta'], vestidor: ['closet', 'tocador'], balcon: ['sillon', 'planta', 'hamaca', 'redonda'], terraza: ['redonda', 'parrilla', 'hamaca', 'sillon', 'planta', 'lavadora', 'piedra']
};
const huella = p => { const m = MUEBLES[p.k], w = p.l || m.w, h = p.f || m.h; return p.r % 2 ? { x: p.x, y: p.y, w: h, h: w } : { x: p.x, y: p.y, w, h }; };   // lo que ocupa en el piso, ya girado
const solape = (r, q) => Math.max(0, Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x)) * Math.max(0, Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y));
/* Zonas del cuarto que un mueble no debe tapar: el barrido de las puertas, los pasos y (solo lo alto) las ventanas. */
function libres(r, V) {
  const Z = [], { x: X, y: Y, w: W, h: H } = V.int.get(r.id);
  for (const v of V) {
    const k = v.n.indexOf(r.id); if (k < 0) continue; const l = v.b - v.a, u = v.a - (v.e ? X : Y), largo = v.k === 'p' && v.hacia === k ? l : v.k === 'v' ? 30 : 60;
    const [a, b] = v.k === 'a' && l > 170 ? [u + 72, l - 144] : v.k === 'p' ? [u - 4, l + 8] : [u, l], m = k ? 0 : (v.e ? H : W) - largo;
    Z.push({ ...(v.e ? { x: a, y: m, w: b, h: largo } : { x: m, y: a, w: largo, h: b }), k: v.k, lado: v.e ? (k ? 0 : 2) : (k ? 3 : 1), l });
  }
  for (const p of r.al || []) for (const s of [0, 1, 2, 3]) if (alLado(r, s, p)) { const e = s % 2 ? 0 : 1, a = Math.max(e ? r.x : r.y, e ? p.x : p.y), b = Math.min(e ? r.x + r.w : r.y + r.h, e ? p.x + p.w : p.y + p.h), l = b - a, u = a - (e ? X : Y), [i, k] = l > 170 ? [u + 72, l - 144] : [u, l]; Z.push({ ...(e ? { x: i, y: s ? H - 60 : 0, w: k, h: 60 } : { x: s === 1 ? W - 60 : 0, y: i, w: 60, h: k }), k: 'a', lado: s, l }); }
  if (V.bajo?.en === r.id) { const b = V.bajo.fuera; Z.push({ x: b.x - X, y: b.y - Y, w: b.w, h: b.h, k: 'p', lado: -1, l: 0 }); }   // lo que el baño de la escalera sale hacia este cuarto
  return Z;
}
/* Arreglos típicos en un cuarto de a × b con la pared principal arriba. Cada pieza: [mueble, x, y, giro, largo, fondo]. */
const mesonada = (x0, x1, L, y = 0) => { const f = L.reduce((s, k) => s + (MUEBLES[k].w), 0), s = x1 - x0 - f; if (s < -1) return null; const o = []; let x = x0; const g = s < 25 ? [0, 0, s] : L.length > 1 ? [Math.min(35, s * .25), s - Math.min(35, s * .25) * 2, Math.min(35, s * .25)] : [s / 2, s / 2]; g.forEach((d, i) => { if (d > 5) o.push(['meson', x, y, 0, d]); x += d; if (L[i]) { o.push([L[i], x, y, 0]); x += MUEBLES[L[i]].w; } }); return o; };
const ARREGLOS = {
  cocina(a, b) {
    const A = [], una = mesonada(70, a, ['estufa', 'fregadero']), lado = y => Math.min(y, 185), pega = (L, y) => L.map(([k, x, , , l]) => [k, a - 60, x + y, 1, l]); if (una) A.push([0, [['refri', 0, 0, 0], ...una]]);
    if (a >= 150 && b >= 190) A.push([-4, [...mesonada(0, a - 60, ['fregadero']), ['meson', a - 60, 0, 0, 60], ...pega(mesonada(0, lado(b - 130), ['estufa']), 60), ['refri', a - 70, 60 + lado(b - 130), 1]]]);
    if (a >= 215 && b >= 125) A.push([-3.8, [['refri', 0, 0, 0], ...mesonada(70, a - 60, ['fregadero']), ['meson', a - 60, 0, 0, 60], ...pega(mesonada(0, lado(b - 60), ['estufa']), 60)]]);
    const dos = mesonada(0, a, ['estufa', 'fregadero']); if (dos) A.push([5, dos]); const min = mesonada(0, a, ['fregadero']); if (min) A.push([14, min]); return A;
  },
  banow(a, b) {                                                // clósets en un extremo y baño en el otro, o cada cosa en su pared
    const A = [], en = (L, x) => L.map(([k, u, ...z]) => [k, u + x, ...z]);
    for (const c of [240, 200, 160, 120]) if (a - c >= 130) for (const [n, L] of ARREGLOS.bano(a - c - 8, b)) if (n < 6) A.push([n + (240 - c) / 40, [['closet', 0, 0, 0, c], ...(b >= 200 ? [['closet', 0, b - 60, 2, c]] : []), ...en(L, c + 8)]], [n + (240 - c) / 40 + .8, [['closet', 0, 0, 0, c], ...en(L, c + 8)]]);
    if (b >= 215) for (const [n, L] of ARREGLOS.bano(a, b - 125)) if (n < 6) for (const c of [Math.min(a, 260), Math.min(a - 85, 200)]) if (c >= 110) A.push([n + (260 - c) / 60, [...L, ['closet', 0, b - 60, 2, c]]], [n + (260 - c) / 60, [...L, ['closet', a - c, b - 60, 2, c]]]);
    for (const [n, L] of ARREGLOS.bano(a, b)) A.push([n + 9, L]); return A;
  },
  bano(a, b) {
    const A = [], d = b <= 135 ? b : Math.min(110, b), ds = a >= 235 ? 95 : a >= 205 ? 85 : 75, x = ds + 12;
    if (a - ds >= 260 - 95) A.push([a >= 300 ? -1 : 0, [['ducha', 0, 0, 0, ds, d], ['inodoro', x, 0, 0], ['mesonb', x + 52, 0, 0, Math.min(140, a - x - 52)]]]);
    if (a >= ds + 112) A.push([1, [['ducha', 0, 0, 0, ds, d], ['inodoro', x, 0, 0], ['lavamanos', Math.min(a - 50, x + 56), 0, 0]]]);
    if (b >= 160) { A.push([2, [['ducha', 0, 0, 0, Math.min(90, a), Math.min(90, b - 70)], ['inodoro', 0, b - 65, 2], ['lavamanos', a - 50, b - 45, 2]]]); if (a >= 145) A.push([2.5, [['ducha', 0, 0, 0, 80, 90], ['inodoro', a - 45, 0, 0], ['lavamanos', a - 45, 80, 1]]]); }
    if (a >= 140 && b >= 145) for (const [u, v] of [[80, 80], [90, 90], [80, 110], [70, 100], [100, 70]]) if (a >= u + 45 && b >= v + 55) {   // con dos puertas: cada pieza donde quede pared libre
      const D = ['ducha', 0, 0, 0, u, v]; A.push([3.5, [D, ['inodoro', u + 8, 0, 0], ['lavamanos', 0, v + 5, 3]]], [3.6, [D, ['lavamanos', u + 5, 0, 0], ['inodoro', 0, v + 8, 3]]], [3.8, [D, ['inodoro', u + 8, 0, 0], ['lavamanos', 0, b - 45, 2]]], [3.8, [D, ['inodoro', u + 8, 0, 0], ['lavamanos', a - 45, b - 50, 1]]], [4, [D, ['inodoro', a - 65, 0, 1], ['lavamanos', a - 45, 50, 1]]], [4, [D, ['lavamanos', a - 45, 0, 1], ['inodoro', a - 65, 58, 1]]]);
      if (b >= v + 100) A.push([4, [D, ['inodoro', 0, v + 5, 3], ['lavamanos', 0, v + 50, 3]]], [4, [D, ['lavamanos', 0, v + 5, 3], ['inodoro', 0, v + 60, 3]]]);
    }
    if (a >= 105 && a <= 175 && b >= 205) for (const y of [0, 74]) if (b >= 205 + y) A.push([4.6 + y / 50, [['ducha', 0, 0, 0, a, 85], ['inodoro', 0, 92 + y, 3], ['lavamanos', 0, 142 + y, 3]]], [4.7 + y / 50, [['ducha', 0, 0, 0, a, 85], ['lavamanos', 0, 92 + y, 3], ['inodoro', 0, 152 + y, 3]]], [4.8 + y / 50, [['ducha', 0, 0, 0, a, 85], ['inodoro', 0, 92 + y, 3], ['lavamanos', a - 45, 92 + y, 1]]]);   // angosto: la ducha en la punta, a todo el ancho
    A.push([6, [['ducha', 0, 0, 0, Math.min(80, a), Math.min(80, b)], ['inodoro', Math.min(a - 40, 90), 0, 0]]]); return A;
  },
  medio: (a, b) => [[0, [['inodoro', 6, 0, 0], ['lavamanos', a - 50, 0, 0]]], [1, [['inodoro', (a - 40) / 2, 0, 0], ['lavamanos', a - 45, b - 50, 1]]], [4, [['inodoro', (a - 40) / 2, 0, 0], ['lavamanos', (a - 50) / 2, b - 45, 2]]]],
  dormitorio(a, b, r, gran) {
    const A = []; for (const [k, n] of [[gran ? 'cama3' : 'cama2', 0], ['cama2', 1.5], ['cama1', 5]]) {
      const { w, h } = MUEBLES[k]; if (h + 45 > b || w + 45 > a) continue;
      for (const [x, m] of [[(a - w) / 2, 0], [47, .6], [a - w - 47, .6]]) {
        const ve = []; if (x >= 45) ve.push(['velador', x - 46, 0, 0]); if (a - x - w >= 45) ve.push(['velador', x + w + 1, 0, 0]); const base = [[k, x, 0, 0], ...ve], sob = b - h - 60;
        if (sob >= 55) for (const l of [Math.min(240, a), Math.min(180, a - 100), Math.min(140, a - 100)]) if (l >= 110) { A.push([n + m + (240 - l) / 90, [...base, ['closet', a - l, b - 60, 2, l]]]); A.push([n + m + (240 - l) / 90, [...base, ['closet', 0, b - 60, 2, l]]]); }
        const der = a - x - w - 60; if (der >= 50) for (const l of [Math.min(200, b), Math.min(150, b - 100)]) if (l >= 110) A.push([n + m + .4 + (240 - l) / 90, [base[0], ...ve.filter(v => v[1] < x), ['closet', a - 60, b - l, 1, l]]]);
        A.push([n + m + 9, base]);
      }
    } return A;
  },
  sala(a, b) {
    const A = [], s = a >= 320 ? 'sofa3' : 'sofa2', w = MUEBLES[s].w;
    for (const [x, m] of [[(a - w) / 2, 0], [0, .5], [a - w, .5], [Math.max(0, a - w - 95), .3], [Math.min(95, a - w), .3]]) {
      const c = ['centro', x + w / 2 - 50, 125, 0], base = [[s, x, 0, 0], c], tv = ['tv', topa(x + w / 2 - 80, 0, a - 160), b - 40, 2];
      if (b >= 270 && a >= 160) { if (x >= 95 && b >= 300) A.push([m - 2.2, [...base, ['sofa2', 0, 100, 3], tv]]); if (x >= 90) A.push([m - 1, [...base, ['sillon', 0, 108, 3], tv]]); A.push([m, [...base, tv]]); }
      if (x >= 95 && b >= 260) A.push([m + 1.5, [...base, ['sofa2', 0, 100, 3]]]); A.push([m + 3, base]);
    }
    A.push([7, [['sofa2', (a - 150) / 2, 0, 0]]]); return A;
  },
  comedor(a, b) { const A = [], m = (k, n) => { const { w, h } = MUEBLES[k]; if (a >= w + 80 && b >= h + 60) A.push([n, [[k, (a - w) / 2, (b - h) / 2, 0]]]); }; m('mesa8', a * b > 16e4 ? 0 : 3); m('mesa6', 1); m('mesa4', 2); if (!A.length) A.push([5, [['mesa4', (a - 120) / 2, (b - 164) / 2, 0]]]); return A; },
  salacomedor(a, b) {                                          // comedor de un lado, sala del otro, a lo largo
    const A = []; if (b >= 380) { const k = a >= 290 && b >= 470 ? 'mesa6' : 'mesa4', m = MUEBLES[k], h = b - m.h - 50; for (const [n, L] of ARREGLOS.sala(a, h)) A.push([n, [[k, (a - m.w) / 2, 25, 0], ...L.map(([q, x, y, r, ...z]) => [q, x, y + m.h + 50, r, ...z])]]); for (const [n, L] of ARREGLOS.sala(a, h)) A.push([n + .3, [[k, (a - m.w) / 2, 25, 0], ...L.map(([q, x, y, r, ...z]) => { const g = MUEBLES[q], w = r % 2 ? g.w : g.h; return [q, x, b - y - w, r === 0 ? 2 : r === 2 ? 0 : r, ...z]; })]]); }
    A.push([9, [['mesa4', 20, (b - 164) / 2, 0]]]); return A;
  },
  lavanderia: a => { const A = []; for (const [n, L] of [[0, ['piedra', 'lavadora', 'secadora']], [1, ['piedra', 'lavadora']], [3, ['lavadora']]]) { let x = 0; const o = L.map(k => { const q = [k, x, 0, 0]; x += MUEBLES[k].w + 2; return q; }); if (x <= a + 2) A.push([n, o]); } return A; },
  estar: (a, b) => ARREGLOS.sala(a, b),
  vestidor: (a, b) => [[0, [['closet', 0, 0, 0, a], ...(b >= 190 ? [['closet', 0, b - 60, 2, a]] : [])]], [2, [['closet', 0, 0, 0, a]]], ...(a >= 170 ? [[3, [['closet', 0, 0, 0, a - 88]]], [3.2, [['closet', 88, 0, 0, a - 88]]]] : [])],
  balcon: (a, b) => a >= 200 && b >= 75 ? [[0, [['planta', 5, 5, 0], ['sillon', a - 95, 0, 0]]], [1, [['planta', 5, 5, 0]]]] : [],
  terraza: (a, b) => a >= 260 && b >= 260 ? [[0, [['redonda', (a - 180) / 2, (b - 180) / 2, 0], ['parrilla', 5, 0, 0]]], [2, [['redonda', (a - 180) / 2, (b - 180) / 2, 0]]]] : [[0, [['planta', 5, 5, 0]]]],
  estudio: (a, b) => [[0, [['escritorio', (a - 140) / 2, 0, 0, 140], ['librero', 0, b - 32, 2, Math.min(180, a - 95)]]], [0, [['escritorio', (a - 140) / 2, 0, 0, 140], ['librero', a - Math.min(180, a - 95), b - 32, 2, Math.min(180, a - 95)]]], [2, [['escritorio', (a - 120) / 2, 0, 0]]]],
  bodega: (a, b) => [[0, [['estante', 0, 0, 0, a]]]],
  garaje: (a, b) => b >= 445 && a >= 190 ? [(a - 180) / 2, 5, a - 185].flatMap(x => [Math.max(5, (b - 440) / 2), 2, b - 442].map((y, i) => [(x === (a - 180) / 2 ? 0 : 1) + i * .3, [['auto', x, y, 0]]])) : [],
  local: (a, b) => [[0, [['estante', 0, 0, 0, Math.min(400, a)], ['mostrador', 40, 130, 0, Math.min(300, a - 130)]]]],
  recibidor: (a, b) => [[0, [['planta', 5, 5, 0], ['librero', 62, 0, 0, Math.min(120, a - 62)]]], [1, [['planta', 5, 5, 0]]], [2, [['planta', a - 55, b - 55, 0]]]].filter(([, L]) => L.length < 2 || a >= 145),
  porche: (a, b) => a >= 260 && b >= 80 ? [[0, [['hamaca', (a - 240) / 2, (b - 70) / 2, 0]]]] : [],
  patio: (a, b) => { const m = Math.min(a, b); return m >= 260 ? [[0, [['arbol', 10, 10, 0]]]] : [[0, [['planta', 8, 8, 0], ['planta', a - 58, 8, 0]]]]; }
};
/* Muebles de un cuarto: los que puso la persona, o el arreglo típico que mejor esquiva puertas y ventanas. */
/* Hacia dónde mira un cuarto: 0 arriba, 1 derecha, 2 abajo, 3 izquierda. Lo dice su pieza principal: la pared del clóset, la cabecera o el fregadero; en el baño, la esquina de la ducha. */
const GUIA = { bano: /ducha|tina/, medio: /inodoro/, vestidor: /closet/, dormitorio: /cama/, sala: /sofa/, estar: /sofa|sillon/, salacomedor: /sofa/, cocina: /fregadero/, lavanderia: /lavadora/ };
function mira_(t, P, W, H, q) { const p = GUIA[t] && P.find(p => GUIA[t].test(p.k)); if (!p) return q; if (t !== 'bano') return p.r; const h = huella(p), i = P.find(p => p.k === 'inodoro')?.r, x = W - h.w < 25 ? (i === 1 ? 1 : i === 3 ? 0 : 0) : +(h.x + h.w / 2 > W / 2), y = H - h.h < 25 ? (i === 2 ? 1 : 0) : +(h.y + h.h / 2 > H / 2); return y ? 3 - x : x; }
const CLAVE = /cama|ducha|inodoro|lavamanos|mesonb|fregadero|estufa|sofa3/;
let ULTIMO = { q: 0, sin: 0 };                                 // cómo quedó el último cuarto que se amobló: hacia dónde mira y cuántas piezas claves le faltan
function arregla(r, V) { ULTIMO = { q: 0, sin: 0 }; return amuebla(r, V); }
function amuebla(r, V, gran) {
  const { w: W, h: H } = V.int.get(r.id);
  if (r.f) return r.f.p.map((p, i) => { const h = huella(p), x = p.x + h.w / 2 > r.f.w / 2 ? p.x + W - r.f.w : p.x, y = p.y + h.h / 2 > r.f.h / 2 ? p.y + H - r.f.h : p.y; return { ...p, i, x: topa(x, 0, Math.max(0, W - h.w)), y: topa(y, 0, Math.max(0, H - h.h)) }; });
  const f = ARREGLOS[r.wi && r.t === 'bano' ? 'banow' : r.t]; if (!f) return [];
  const Z = libres(r, V), abierto = Z.filter(z => z.k === 'a' && z.l > 150).map(z => z.lado); let g = null;
  const porton = r.t === 'garaje' && V.find(v => v.k === 'g' && v.de === r.id);   // el auto, derecho al portón
  let gg = null; for (let q = 0; q < 4; q++) if (!porton || !!porton.e === !(q % 2)) for (const [n0, L] of f(q % 2 ? H : W, q % 2 ? W : H, r, gran)) for (const e of [0, 1]) {
    const a = q % 2 ? H : W, b = q % 2 ? W : H; let n = n0, sin = 0, cl = 0; const P = [];
    for (const [k, x0, y0, r0, l, fo] of L) {
      if (k === 'closet' && r.t === 'dormitorio' && V.wic?.has(r.id)) continue;
      const m = MUEBLES[k], w = l || m.w, h = fo || m.h, [pw, ph] = r0 % 2 ? [h, w] : [w, h], u = e ? a - x0 - pw : x0, rr = (e && r0 % 2 ? 4 - r0 : r0) + q, [x, y] = q === 0 ? [u, y0] : q === 1 ? [b - y0 - ph, u] : q === 2 ? [a - u - pw, b - y0 - ph] : [y0, a - u - pw];
      const p = { k, x: Math.round(x), y: Math.round(y), r: rr % 4 }; if (l) p.l = Math.round(l); if (fo) p.f = Math.round(fo); const t = huella(p); let mal = t.x < -2 || t.y < -2 || t.x + t.w > W + 2 || t.y + t.h > H + 2;
      for (const z of Z) if (z.k === 'v' ? m.alto : z.k !== 'g' || k !== 'auto') { const s = solape(t, z); if (s > 60) mal = true; }
      if (m.p && abierto.includes(p.r)) mal = true;
      if (mal) { sin++; if (CLAVE.test(k)) cl++; n += /cama|ducha|inodoro|fregadero|estufa|sofa3|piedra/.test(k) ? 14 : k === 'meson' ? 2.5 : 6; continue; }
      if (/cama|sofa/.test(k) && Z.some(z => z.k === 'v' && z.lado === p.r)) n += .8; if (k === 'fregadero' && Z.some(z => z.k === 'v' && z.lado === p.r && solape(t, z) > 200)) n -= 2;
      P.push(p);
    }
    if (r.t === 'vestidor' && !P.length) cl++;
    if (!g || n < g.n) g = { n, P, q, cl }; if (r.gi != null && !cl && (!gg || n < gg.n) && mira_(r.t, P, W, H, q) === r.gi) gg = { n, P, q, cl };
  }
  g = gg || g;
  if (g) ULTIMO = { q: mira_(r.t, g.P, W, H, g.q), sin: g.cl };
  const P = g ? g.P : [];
  if (r.t === 'cocina') for (const z of Z) if (z.k === 'a' && z.l >= 190) {     // cocina abierta: barra hacia el comedor, dejando paso
    const v = z.lado % 2, hondo = v ? W : H, l = Math.min(200, Math.round(z.l - 95)); if (hondo < 205) continue;
    for (const s of [0, 1]) { const t = v ? { x: z.lado === 1 ? W - 50 : 0, y: s ? H - l : 0, w: 50, h: l } : { x: s ? W - l : 0, y: z.lado === 2 ? H - 50 : 0, w: l, h: 50 }, ancho = { x: t.x - (v ? 80 : 0), y: t.y - (v ? 0 : 80), w: t.w + (v ? 160 : 0), h: t.h + (v ? 0 : 160) }; if (P.some(p => solape(huella(p), ancho) > 50) || Z.some(q => q.k === 'p' && solape(q, t) > 0)) continue; P.push({ k: 'barra', x: t.x, y: t.y, r: (z.lado + 2) % 4, l }); break; }
  }
  return P;
}
/* Sitio para una pieza nueva: contra una pared libre, o al centro si no va pegada. */
function ponMueble(r, V, P, k, l) {
  const { w: W, h: H } = V.int.get(r.id), m = MUEBLES[k], Z = libres(r, V), O = P.map(huella); let g = null;
  for (const lar of [...new Set([l || m.w, ...(m.l ? [m.w * .8, m.w * .65, m.l[0]].map(cinco) : [])])]) { for (let q = 0; q < 4; q++) {
    const p = { k, x: 0, y: 0, r: q }; if (lar !== m.w) p.l = lar; const t = huella(p); if (t.w > W || t.h > H) continue;
    const X = m.p ? (q === 1 ? [W - t.w] : q === 3 ? [0] : null) : null, Y = m.p ? (q === 0 ? [0] : q === 2 ? [H - t.h] : null) : null, paso = L => { const o = []; for (let i = 0; i < L; i += 10) o.push(i); o.push(L); return o; };
    for (const x of X || paso(W - t.w)) for (const y of Y || paso(H - t.h)) { const u = { ...t, x, y }; if (O.some(o => solape(u, o) > 0) || Z.some(z => (z.k !== 'v' || m.alto) && solape(u, z) > 0)) continue; const n = m.p ? Math.min(...O.map(o => Math.abs(o.x + o.w / 2 - x - u.w / 2) + Math.abs(o.y + o.h / 2 - y - u.h / 2)), 400) / 100 + Math.min(x, y, W - x - u.w, H - y - u.h) / 100 : Math.hypot(x + u.w / 2 - W / 2, y + u.h / 2 - H / 2) / 60; if (!g || n < g.n) g = { n, p: { ...p, x, y } }; }
  } if (g) break; }
  return g && g.p;
}
/* Arrastrar una pieza: cerca de una pared se voltea sola para darle la espalda y se pega; no se monta sobre otras. */
function mueveMueble(r, V, P, i, cx, cy, fijo) {
  const { w: W, h: H } = V.int.get(r.id), p = { ...P[i] }, m = MUEBLES[p.k], fondo = p.f || m.h;
  if (m.p && !fijo) { const d = [cy, W - cx, H - cy, cx], q = d.indexOf(Math.min(...d)); if (d[q] < fondo / 2 + 28 && (d[q] + 14 < d[p.r] || d[p.r] > fondo / 2 + 28)) p.r = q; }
  const t = huella(p), O = P.filter((_, j) => j !== i).map(huella), can = [[cx - t.w / 2, W - t.w, 'x', 'w'], [cy - t.h / 2, H - t.h, 'y', 'h']].map(([v, L, a, s]) => { const o = new Map([[topa(Math.round(v), 0, Math.max(0, L)), 0], [0, 1], [Math.max(0, L), 1]]); for (const q of O) for (const c of [q[a] - t[s], q[a] + q[s], q[a], q[a] + q[s] - t[s]]) if (c >= 0 && c <= L) o.set(c, 1); return [...o].map(([c, k]) => [c, Math.abs(c - v), k]); });
  let g = null; for (const [x, dx, ix] of can[0]) for (const [y, dy, iy] of can[1]) { const n = Math.hypot(dx, dy) - (ix && dx < 16 ? 12 : 0) - (iy && dy < 16 ? 12 : 0); if ((g && n >= g.n) || O.some(o => solape({ ...t, x, y }, o) > 1)) continue; g = { n, x, y }; }
  return g ? { ...p, x: g.x, y: g.y } : P[i];
}

/* ---------- Columnas ---------- */
/* NEC-SE-VIVIENDA (hasta dos pisos): luces de hasta 4 m para columnas de 20×20 (un piso) y 25×25 (dos pisos), con tope de 5 m. NEC-SE-HM: lado mínimo de 30 cm. */
const LUZ = 400, TOPE = 500, minCol = np => np > 2 ? 30 : np > 1 ? 25 : 20;
/* Pedazos de pared que quedan después de abrir los vanos que cumplen f. A y B: extremos ya rematados en la esquina. */
function muros(S, V, f = () => true) {
  const M = [], cruza = (e, c, q) => { let m = 0; for (const t of V.T) if (t.g && t.e !== e && t.c === q && t.a <= c && c <= t.b) m = Math.max(m, t.g); return m; };
  for (const t of V.T) {
    if (!t.g) continue; let u = t.a, ini = 1; const pon = (a, b, i, j) => { if (b - a > (i && j ? -1 : 8)) M.push({ e: t.e, c: t.c, a, b, g: t.g, x: t.f >= 0, A: a - (i ? (cruza(t.e, t.c, a) || t.g) / 2 : 0), B: b + (j ? (cruza(t.e, t.c, b) || t.g) / 2 : 0) }); };
    for (const v of V.filter(v => v.e === t.e && v.c === t.c && v.b > t.a && v.a < t.b && f(v)).sort((p, q) => p.a - q.a)) { pon(u, Math.max(v.a, t.a), ini, 0); u = v.b; ini = 0; } pon(u, t.b, ini, 1);
  }
  return M;
}
/* Posición de la columna respecto a su pared. al: 0 centrada; 1 y -1 al ras de una cara, sobresaliendo a un lado; 2 y -2 pegada por fuera. */
const desfase = (al, e, g, D = e ? CB : CA) => { return !al ? 0 : Math.sign(al) * (Math.abs(al) === 1 ? Math.max(0, D - g) : D + g) / 2; };
/* Compara combinaciones de paredes como ejes, mirando todas las plantas. Gana la que alinea más pared, mantiene luces cortas y no deja columnas en medio de un ambiente.
   Si la persona movió los ejes (S.e), se respetan y solo se vuelven a prender de su pared. */
/* Cuartos que pierden la puerta o la ventana por culpa de las columnas: [{ k: planta, id, n: nombre, que }]. */
const faltas = (D, V) => new Map(revisa(D, V).filter(a => a.k === 'luz' || a.k === 'acceso').sort((a, b) => a.k === 'acceso' ? 1 : -1).map(a => [a.id, a.k === 'luz' ? 'ventana' : 'puerta']));
function tapadas(S, G) {
  return !G ? [] : plantas(S).flatMap((c, k) => { const D = enPlanta(S, k); if (!c.length) return []; const A = faltas(D, vanos(D)), N = nombres(D); return [...faltas(D, vanos(D, G.K))].filter(([id, q]) => A.get(id) !== q).map(([id, que]) => ({ k, id, que, n: N[id].n })); });
}
const cierra = (D, V) => suma([...faltas(D, V).values()], q => q === 'puerta' ? 1 : .4) + (!D.k && !V.some(v => v.ingreso) ? 1 : 0);
function columnas(S) {
  const z0 = zona(enPlanta(S, 0)), niv = plantas(S).map((c, k) => { const D = enPlanta(S, k); return { C: c.filter(r => !TIPOS[r.t].cielo), M: c.length ? muros(D, vanos(D), v => v.k === 'a') : [] }; }), C = niv[0].C; if (!C.length) return null; usa(S);
  const F = marco(C), INI = [F.x, F.y], FIN = [F.x + F.w, F.y + F.h], peso = [new Map(), new Map()], gros = [new Map(), new Map()];
  niv.forEach(({ M }, k) => { for (const m of M) if (m.c > INI[m.e] - 1 && m.c < FIN[m.e] + 1) { peso[m.e].set(m.c, (peso[m.e].get(m.c) || 0) + (m.b - m.a) * (k ? .7 : 1)); gros[m.e].set(m.c, Math.max(gros[m.e].get(m.c) || 0, m.g)); } });
  const grueso = (e, w) => gros[e].get(w) || ME, eje = (e, w, al) => ({ w, al, c: w + desfase(al, e, grueso(e, w)) }), orla = (e, w) => w === INI[e] ? 1 : w === FIN[e] ? -1 : 0;   // en el contorno crece hacia adentro
  const cuesta = s => 1.8 + (s < 250 ? (250 - s) / 22 : 0) + (s < 180 ? (180 - s) / 5 : 0) + (s > LUZ ? (s - LUZ) / 16 : 0) + (s > TOPE ? 20 + (s - TOPE) / 5 : 0);
  function ejes(e) {                                           // las ocho mejores listas de ejes en esa dirección
    const ini = INI[e], fin = FIN[e]; let L = [...peso[e]].filter(([c, l]) => c > ini && c < fin && l > 60).map(([c, l]) => ({ c, l })); if (L.length > 11) L = L.sort((a, b) => b.l - a.l).slice(0, 11);
    L.sort((a, b) => a.c - b.c); const N = []; [{ c: ini }, ...L, { c: fin }].forEach((p, i, T) => { if (i && i < T.length - 1) N.push(p); const d = i + 1 < T.length ? T[i + 1].c - p.c : 0; if (d > TOPE) for (let k = Math.ceil(d / 430), j = 1; j < k; j++) N.push({ c: cinco(p.c + d * j / k), l: 0 }); });
    const n = Math.min(N.length, 13), o = []; for (let b = 0; b < 1 << n; b++) { let k = 0, u = ini; for (let i = 0; i < n; i++) if (b >> i & 1) { k += cuesta(N[i].c - u); u = N[i].c; } else k += N[i].l / 105; k += cuesta(fin - u); if (o.length < 8 || k < o[7].k) { o.push({ k, b }); o.sort((p, q) => p.k - q.k); o.length = Math.min(8, o.length); } }
    return o.map(({ k, b }) => ({ k, L: [ini, ...N.slice(0, n).filter((_, i) => b >> i & 1).map(p => p.c), fin].map(w => eje(e, w, orla(e, w))) }));
  }
  const cub = (k, x, y) => niv[k].C.some(r => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h), cuartos = (k, x, y) => [[-4, -4], [4, -4], [-4, 4], [4, 4]].filter(([a, b]) => cub(k, x + a, y + b)).length;
  const enMuro = (k, x, y, a, b) => niv[k].M.some(m => m.e ? Math.abs(m.c - y) < (b + m.g) / 2 - .5 && x + a / 2 > m.a + 1 && x - a / 2 < m.b - 1 : Math.abs(m.c - x) < (a + m.g) / 2 - .5 && y + b / 2 > m.a + 1 && y - b / 2 < m.b - 1), ya = new Map();
  function nudo(X, Y, a = CA, b = CB) {                        // q: cuadrantes con casa en planta baja; s: plantas donde queda suelta en medio de un ambiente
    const c = [X.w, X.c, Y.w, Y.c, a, b].join(); if (!ya.has(c)) { const q = cuartos(0, X.w, Y.w); let s = 0, s0 = 0; if (q) { if (q !== 1 && q !== 3 && !enMuro(0, X.c, Y.c, a, b)) s0 = 1; for (let k = 1; k < niv.length; k++) if (cuartos(k, X.w, Y.w) === 4 && !enMuro(k, X.c, Y.c, a, b)) s++; } ya.set(c, { q, s, s0 }); } return ya.get(c);
  }
  function arma(X, Y, Q = {}) {
    const K = [], vacios = []; Y.forEach((y, j) => X.forEach((x, i) => { const f = Q[i + ',' + j], [a, b] = Array.isArray(f) ? f : [CA, CB], n = nudo(x, y, a, b); if (n.q) K.push({ i, j, x: x.al ? x.w + desfase(x.al, 0, grueso(0, x.w), a) : x.c, y: y.al ? y.w + desfase(y.al, 1, grueso(1, y.w), b) : y.c, a, b, f, ...n }); }));
    const vec = (k, e) => { const [p, o] = e ? ['y', 'j', 'i'] : ['x', 'i', 'j'], fijo = e ? 'i' : 'j'; let a = -Infinity, b = Infinity; for (const n of K) if (n !== k && !n.no && n[fijo] === k[fijo]) { if (n[o] < k[o]) a = Math.max(a, n[p]); else b = Math.min(b, n[p]); } return b - a; };
    let quita = 0; for (const k of K) if (k.f === 0) k.no = 3; else if (k.f == null && (k.s || k.s0) && (k.s0 || k.q === 4)) { const h = vec(k, 0), v = vec(k, 1); if (Math.min(h, v) <= TOPE) { k.no = h <= v ? 1 : 2; quita++; } }   // 1: ahí pasa una viga horizontal, 2: una vertical
    let luz = 0; for (const e of [0, 1]) { const [p, fijo] = e ? ['y', 'i'] : ['x', 'j'], otros = e ? X : Y; otros.forEach((o, n) => { const L = K.filter(k => k[fijo] === n && (!k.no || k.no === (e ? 1 : 2))).map(k => k[p]).sort((a, b) => a - b); for (let i = 0; i + 1 < L.length; i++) { const m = (L[i] + L[i + 1]) / 2; if ([-4, 4].some(d => e ? cub(0, o.w + d, m) : cub(0, m, o.w + d))) luz = Math.max(luz, L[i + 1] - L[i]); } }); }
    const V = K.filter(k => !k.no); for (const k of K) if (k.no) vacios.push(k); const s0 = V.filter(k => k.s0).length, s = suma(V, k => k.s); return { X, Y, K: V, vacios, luz, sueltas: s0 + s, n: 6 * s0 + 3.5 * s + .8 * quita + .22 * V.length + (luz > TOPE ? 14 : 0) };
  }
  /* Cuántos cuartos se quedan sin puerta (o sin ventana) por culpa de las columnas. */
  const pisos = niv.map((_, k) => { const D = enPlanta(S, k), V = vanos(D); return { D, a: cierra(D, V) }; }), tapa = G => suma(pisos, ({ D, a }) => D.c.length ? Math.max(0, cierra(D, vanos(D, G.K)) - a) : 0);
  let g = null;
  if (S.e) {
    const prende = e => (e ? S.e.Y : S.e.X).map(o => { if (o.al == null) return { c: o.c, w: o.c, al: null }; let m = null; for (const c of [...peso[e].keys(), INI[e], FIN[e]]) if (Math.abs(c - o.w) <= 15 && (m == null || Math.abs(c - o.w) < Math.abs(m - o.w))) m = c; return m == null ? { c: o.c, w: o.c, al: null } : eje(e, m, o.al); }).sort((a, b) => a.c - b.c);
    g = arma(prende(0), prende(1), S.e.q); g.manual = 1;
  } else {
    const EX = ejes(0), EY = ejes(1), L = []; for (const x of EX) for (const y of EY) { if (L.length > 7 && x.k + y.k >= L[7].n) continue; const G = arma(x.L, y.L); G.n += x.k + y.k; L.push(G); L.sort((a, b) => a.n - b.n); L.length = Math.min(8, L.length); }
    for (const G of L) { if (g && G.n >= g.n) break; G.tapa = tapa(G); G.n += 9 * G.tapa; if (!g || G.n < g.n) g = G; if (!G.tapa) break; }
    for (let v = 0; v < 2 && g.tapa; v++) for (const e of [0, 1]) for (let i = 1; i < (e ? g.Y : g.X).length - 1 && g.tapa; i++) for (const al of [1, -1]) {   // arrimar un eje al costado de la pared libera la puerta
      const o = (e ? g.Y : g.X)[i]; if (o.al === al) continue; const M = (e ? g.Y : g.X).map((q, j) => j === i ? eje(e, o.w, al) : q), G = arma(e ? g.X : M, e ? M : g.Y); G.tapa = tapa(G); if (G.tapa < g.tapa && G.sueltas <= g.sueltas) { G.n = g.n; g = G; }
    }
  }
  g.lin = [0, 1].flatMap(e => [...peso[e]].filter(([, l]) => l >= 90).map(([c, l]) => { const L = e ? g.Y : g.X, d = L.reduce((m, v) => Math.abs(v.w - c) < Math.abs(m) ? v.w - c : m, 1e9); return { e, c, l, d, ok: Math.abs(d) < 3 }; }));
  g.paredes = [0, 1].map(e => [...new Set([...peso[e].keys(), INI[e], FIN[e]])].map(w => ({ w, g: grueso(e, w) }))); g.lim = [[0, z0.W], [0, z0.H]]; g.fuera = marco(niv.flatMap(q => q.C)); return g;
}
/* Columnas que quedan en medio de un ambiente de esta planta, sin tocar pared: [{ x, y, id }]. */
function estorban(S, G, V) { const o = []; if (G) for (const k of G.K) for (const r of S.c) { if (r.t === 'escalera' || TIPOS[r.t].abierto) continue; const I = V.int.get(r.id); if (k.x - k.a / 2 > I.x + 4 && k.x + k.a / 2 < I.x + I.w - 4 && k.y - k.b / 2 > I.y + 4 && k.y + k.b / 2 < I.y + I.h - 4) { const d = [[k.x - r.x, 'izquierda', 0, 0], [r.x + r.w - k.x, 'derecha', 0, 1], [k.y - r.y, 'de atrás', 1, 0], [r.y + r.h - k.y, 'de adelante', 1, 1]].sort((a, b) => a[0] - b[0]).find(l => {   // solo se propone una pared que de verdad llega hasta la columna
        const c = l[2] ? k.y : k.x, D = muevePared(S, r.id, l[2], l[3], c, 1), q = D.c.find(u => u.id === r.id), x = l[2] ? q.y + (l[3] ? q.h : 0) : q.x + (l[3] ? q.w : 0); return Math.abs(x - c) <= 2; });
      o.push({ i: k.i, j: k.j, id: r.id, d: d ? Math.round(d[0]) : 0, lado: d ? d[1] : '' }); } } return o; }
const suyos = (S, G) => S.e || { X: G.X.map(({ c, w, al }) => ({ c, w, al })), Y: G.Y.map(({ c, w, al }) => ({ c, w, al })), q: {} };   // pasa los ejes automáticos a manos de la persona
/* Arrastrar un eje: cerca de una pared se ajusta al centro o a sus caras; lejos, queda libre cada 5 cm. Nunca sale de la zona edificable. */
function mueveEje(S, G, e, i, v, al, u = 0) {                  // u: cm por píxel, para que el imán se sienta igual con el dedo
  usa(S); const E = suyos(S, G), k = e ? 'Y' : 'X', L = (e ? G.Y : G.X).map(({ c, w, al }) => ({ c, w, al })), D = e ? CB : CA, [a, b] = G.lim[e], m = ME / 2 - D / 2; v = topa(v, i ? L[i - 1].c + 50 : a - m, i < L.length - 1 ? L[i + 1].c - 50 : b + m);
  const [i0, i1, i2] = [Math.max(8, 5 * u), Math.max(19, 12 * u), Math.max(34, 20 * u)]; let p = null; for (const q of G.paredes[e]) { const d = v - q.w; if (Math.abs(d) <= i2 && (!p || Math.abs(d) < Math.abs(p.d))) p = { ...q, d }; }
  if (p) { let o = al ?? (Math.abs(p.d) <= i0 ? 0 : Math.sign(p.d) * (Math.abs(p.d) <= i1 ? 1 : 2)); if (p.w <= a + .1) o = Math.max(1, o); if (p.w >= b - .1) o = Math.min(-1, o); L[i] = { w: p.w, al: o, c: p.w + desfase(o, e, p.g) }; } else { const c = topa(cinco(v), a - m, b + m); L[i] = { w: c, c, al: null }; }
  return { ...S, e: { ...E, [k]: L } };
}
const correQ = (q, e, i, d) => Object.fromEntries(Object.entries(q).flatMap(([k, v]) => { const n = k.split(',').map(Number); if (d < 0 && n[e] === i) return []; if (n[e] >= i) n[e] += d; return [[n.join(), v]]; }));   // los cambios por columna siguen a su eje
function agregaEje(S, G, e) {                                  // en la luz más larga, sobre la pared más cercana al medio
  usa(S); const E = suyos(S, G), k = e ? 'Y' : 'X', L = (e ? G.Y : G.X).map(({ c, w, al }) => ({ c, w, al })); let i = 1; for (let j = 1; j < L.length; j++) if (L[j].c - L[j - 1].c > L[i].c - L[i - 1].c) i = j; const m = (L[i].c + L[i - 1].c) / 2; if (L[i].c - L[i - 1].c < 110) return null;
  const p = G.paredes[e].filter(q => q.w > L[i - 1].c + 50 && q.w < L[i].c - 50).sort((a, b) => Math.abs(a.w - m) - Math.abs(b.w - m))[0]; L.splice(i, 0, p ? { w: p.w, al: 0, c: p.w } : { w: cinco(m), c: cinco(m), al: null }); return { S: { ...S, e: { ...E, [k]: L, q: correQ(E.q, e, i, 1) } }, i };
}
function quitaEje(S, G, e, i) { const E = suyos(S, G), k = e ? 'Y' : 'X', L = (e ? G.Y : G.X).map(({ c, w, al }) => ({ c, w, al })); if (L.length < 3) return null; L.splice(i, 1); return { ...S, e: { ...E, [k]: L, q: correQ(E.q, e, i, -1) } }; }
const ponNodo = (S, G, i, j, v) => { const E = suyos(S, G), q = { ...E.q }; if (v === undefined) delete q[i + ',' + j]; else q[i + ',' + j] = v; return { ...S, e: { ...E, X: G.X.map(({ c, w, al }) => ({ c, w, al })), Y: G.Y.map(({ c, w, al }) => ({ c, w, al })), q } }; };   // 0 la quita, 1 la obliga, [a, b] le da otro tamaño
/* Mueve hasta 45 cm las paredes que casi caen en un eje, en todas las plantas a la vez, si ningún cuarto queda bajo su mínimo. */
function alinea(...a) { return conAlas(alinea$, a); }
function alinea$(S, G = columnas(S)) {
  let N = S; if (!G) return S;
  for (const l of G.lin.filter(l => !l.ok && Math.abs(l.d) <= 45).sort((a, b) => Math.abs(a.d) - Math.abs(b.d))) {
    const [p, s] = EJE[l.e], c = l.c + l.d, A = plantas(N), P = A.map(C => C.map(q => q[p] === l.c ? { ...q, [p]: c, [s]: q[s] - l.d } : q[p] + q[s] === l.c ? { ...q, [s]: q[s] + l.d } : q));
    if (P.every((C, k) => { const z = zona({ ...N, pl: P, k, c: C }); return C.every((q, i) => dentro(q, z) && q[s] - MURO >= Math.min(q.t === 'escalera' ? 9999 : TIPOS[q.t].min, A[k][i][s] - MURO)) && !C.some((q, i) => C.some((u, j) => j > i && choca(q, u))); })) N = { ...N, pl: P, c: P[N.k] };
  }
  return N;
}

/* ---------- Dibujo ---------- */
/* Devuelve pedazos de SVG en centímetros. u: cuántos cm mide un píxel, para que letras y cotas se lean igual a cualquier escala. */
const n1 = v => +v.toFixed(1), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const letra = (x, y, t, px, u, c, x2 = '') => `<text class="${c}" x="${n1(x)}" y="${n1(y)}" font-size="${n1(px * u)}"${x2}>${t}</text>`;
function pintaLote(S, u, sinCotas) {
  const { a, b, l } = S, r = { i: l.i.r, d: l.d.r, p: l.p.r, f: l.f.r }, x0 = r.i, y0 = r.p, x1 = a - r.d, y1 = b - r.f, G = 27 * u; let o = `<rect class="lote" width="${a}" height="${b}"/>`;
  if (x1 > x0 && y1 > y0) o += `<path class="retiro" fill-rule="evenodd" d="M0 0H${a}V${b}H0zM${x0} ${y0}V${y1}H${x1}V${y0}z"/><path class="limite" d="M${x0} ${y0}H${x1}V${y1}H${x0}z"/>`;
  const L = { f: [0, b, a, b], p: [0, 0, a, 0], i: [0, 0, 0, b], d: [a, 0, a, b] };
  for (const k in L) {
    const [p, q, s, t] = L[k], v = l[k].t, h = k === 'f' || k === 'p', m = k === 'f' || k === 'd' ? 1 : -1; o += `<path class="lindero ${v === 'v' ? 'da' : r[k] ? '' : 'junto'}" d="M${p} ${q}L${s} ${t}"/>`;
    if (v === 'v') { const e = 5 * u, x = h ? -2e4 : m > 0 ? a + e : -e - G, y = h ? (m > 0 ? b + e : -e - G) : -2e4, w = h ? 5e4 : G, g = h ? G : 5e4, cx = h ? a / 2 : x + G / 2, cy = h ? y + G / 2 : b / 2; o += `<rect class="via" x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(g)}"/><path class="raya" stroke-dasharray="${n1(12 * u)} ${n1(9 * u)}" d="M${n1(h ? -2e4 : cx)} ${n1(h ? cy : -2e4)}${h ? 'H' : 'V'}3e4"/>` + letra(cx, cy, 'Vía', 13, u, 'tvia', h ? ` dy=".36em"` : ` dy=".36em" transform="rotate(-90 ${n1(cx)} ${n1(cy)})"`); }
    if (r[k] && !sinCotas) { const c = h ? [a * .5, m > 0 ? b - r.f / 2 : r.p / 2] : [m > 0 ? a - r.d / 2 : r.i / 2, b * .5], d = r[k] / u; if (d > 15) o += `<path class="cotar" d="${h ? `M${n1(c[0] + 34 * u)} ${n1(c[1] - r[k] / 2)}v${r[k]}` : `M${n1(c[0] - r[k] / 2)} ${n1(c[1] + 15 * u)}h${r[k]}`}"/>` + letra(c[0], c[1], metros(r[k]) + ' m', 12.5, u, 'tret', ` dy=".36em"${!h && d < 46 ? ` transform="rotate(-90 ${n1(c[0])} ${n1(c[1])})"` : ''}`); }
  }
  return o;
}
function pintaCotas(S, u) {                                    // frente y fondo por fuera del lote
  const { a, b, l } = S, y = b + (l.f.t === 'v' ? 45 : 14) * u, x = l.i.t === 'v' ? a + (l.d.t === 'v' ? 45 : 14) * u : -14 * u, t = 4 * u;
  return `<path class="cota" d="M0 ${n1(y)}H${a}M0 ${n1(y - t)}v${n1(2 * t)}M${a} ${n1(y - t)}v${n1(2 * t)}M${n1(x)} 0V${b}M${n1(x - t)} 0h${n1(2 * t)}M${n1(x - t)} ${b}h${n1(2 * t)}"/>` + letra(a / 2, y, metros(a) + ' m', 14, u, 'tcota', ' dy=".36em"') + letra(x, b / 2, metros(b) + ' m', 14, u, 'tcota', ` dy=".36em" transform="rotate(-90 ${n1(x)} ${n1(b / 2)})"`);
}
/* En las plantas altas: la de abajo en tenue y hasta dónde puede volar esta. */
function pintaAbajo(S) {
  if (!S.k || !(S.pl[0] || []).length) return ''; const z = zona(S), top = TOP; TOP = false; const T = tramos(S.pl[S.k - 1] || []); TOP = top; const F = marco(S.pl[0]); let d = ''; for (const t of T) d += t.e ? `M${t.a} ${t.c}H${t.b}` : `M${t.c} ${t.a}V${t.b}`;
  return `<rect class="volado" x="${z.X0 - ME / 2}" y="${z.Y0 - ME / 2}" width="${z.X1 - z.X0 + ME}" height="${z.Y1 - z.Y0 + ME}"/>${F ? `<rect class="base" x="${F.x - ME / 2}" y="${F.y - ME / 2}" width="${F.w + ME}" height="${F.h + ME}"/>` : ''}<path class="abajo" d="${d}"/>`;
}
const giro = (p, X, Y) => { const m = MUEBLES[p.k], w = p.l || m.w, h = p.f || m.h, x = X + p.x, y = Y + p.y; return [`translate(${x} ${y})`, `translate(${x + h} ${y})rotate(90)`, `translate(${x + w} ${y + h})rotate(180)`, `translate(${x} ${y + w})rotate(270)`][p.r]; };
const pieza = (p, X = 0, Y = 0, x = '') => { const m = MUEBLES[p.k]; return `<path class="mu"${x} transform="${giro(p, X, Y)}" d="${m.d(p.l || m.w, p.f || m.h)}"/>`; };
function rotulo(r, N, P, u, V, tapado) {                               // nombre y medidas donde menos estorben muebles y puertas
  const I = V.int.get(r.id), W = I.w / u, H = I.h / u, cx = I.x + I.w / 2, cy = I.y + I.h / 2, ancho = (t, f) => t.length * f * .6; let gira = false, f = 13, t = N.n;
  const cabeEn = w => { for (const [a, b] of [[N.n, 13.5], [N.n, 12], [N.s, 12.5], [N.s, 11]]) if (ancho(a, b) < w - 5) { t = a; f = b; return true; } };
  if (!cabeEn(W)) { if (H > W && cabeEn(H)) gira = true; else return ''; } const med = N.falta || (r.al ? `${metros(neta(r) / 100, 1)} m²` : `${metros(I.w)} × ${metros(I.h)}`), L = gira ? H : W, A = gira ? W : H; if (A < 14) return '';
  const dos = L > ancho(med, 11.5) * .95 && A > 34, h = (dos ? 31 : 16) * u, w = Math.max(ancho(t, f), dos ? ancho(med, 11.5) : 0) * u, O = P.map(p => { const q = huella(p); return { x: I.x + q.x, y: I.y + q.y, w: q.w, h: q.h }; }).concat(V.filter(v => v.k === 'p' && (v.bajo ? r.id === -1 : v.n[v.hacia] === r.id)).map(barre)); let g = null;
  if (!gira) for (const fy of [0, -.26, .26, -.4, .4]) for (const fx of [0, -.22, .22]) { const x = topa(cx + fx * I.w, I.x + w / 2 + 3 * u, I.x + I.w - w / 2 - 3 * u), y = topa(cy + fy * I.h, I.y + h / 2 + 3 * u, I.y + I.h - h / 2 - 3 * u), c = { x: x - w / 2, y: y - h / 2, w, h }, n = suma(O, o => solape(c, o)) / (w * h) + (tapado ? solape(c, tapado) / (w * h) * 6 : 0) + (Math.abs(fx) + Math.abs(fy)) * .35; if (!g || n < g.n) g = { n, x, y }; }
  const x = g ? g.x : cx, y = g ? g.y : cy; return `<g class="rot"${gira ? ` transform="rotate(-90 ${n1(x)} ${n1(y)})"` : ''}>` + letra(x, y, esc(t), f, u, 'tn', ` dy="${dos ? '-.12em' : '.36em'}"`) + (dos ? letra(x, y, med, 11.5, u, N.falta ? 'tm tf' : 'tm', ' dy="1.15em"') : '') + '</g>';
}
/* Escalones, descansos y flecha de recorrido. En la primera planta se corta a media altura, como en un plano. */
function pintaEscalera(E, S, u, B) {                        // B: lo que hay debajo; el tramo que le pasa por encima va aparte, en línea de puntos: [lo de siempre, lo de encima]
  if (S.es?.lb && TOP && E.T.length === 2) { const n = piezasL({ x: 0, y: 0, w: E.g % 2 ? E.A + MURO : E.L + MURO, h: E.g % 2 ? E.L + MURO : E.A + MURO }).tapa, t = E.T[0]; if (n) { const x = t.x + n * ES.hu; E = { ...E, T: [{ ...t, x, a: t.a - n * ES.hu, n: t.n - n }, E.T[1]], ruta: [[x + 8, E.ruta[0][1]], ...E.ruta.slice(1)] }; } }   // esos escalones quedan debajo de la losa
  const sube = S.k < S.np - 1 || S.np === 1; let lleno = '', corte = '', sobre = '', n = 0; const mitad = E.N * .55, q = S.k === 0;
  E.T.forEach((t, i) => { const tapa = B && i === E.T.length - 1; for (let j = 0; j <= t.n; j++) { const k = i === 0 || E.T.length === 1 ? j : i === 2 || E.T.length === 2 ? t.n - j : t.n - j, d = t.e ? `M${n1(t.x)} ${n1(t.y + t.b * (t.n ? j / t.n : 0))}h${n1(t.a)}` : `M${n1(t.x + t.a * (t.n ? j / t.n : 0))} ${n1(t.y)}v${n1(t.b)}`; if (tapa) sobre += d; else if (q && n + k > mitad) corte += d; else lleno += d; } const b = `M${n1(t.x)} ${n1(t.y)}${t.e ? `v${n1(t.b)}m${n1(t.a)} 0v${n1(-t.b)}` : `h${n1(t.a)}m0 ${n1(t.b)}h${n1(-t.a)}`}`; if (tapa) sobre += b; else if (q && n > mitad) corte += b; else lleno += b; n += t.n + 1; });
  const alto2 = i => B && ES.t === 'C' && i === 1 && B.dentro > E.T[2].n * ES.hu + 40, caja = L => L.map(([x, y, a, b]) => B_(n1(x), n1(y), n1(a), n1(b))).join(''), D = caja(E.D.filter((_, i) => !alto2(i))), R = B ? (ES.t === 'R' ? [E.ruta[0], [E.D[0][0] + E.D[0][2] / 2, E.ruta[1][1]]] : E.ruta.slice(0, ES.t === 'L' ? 2 : ES.t === 'C' && B.dentro > E.T[2].n * ES.hu + 40 ? 2 : 3)) : sube ? E.ruta : [...E.ruta].reverse(), Z = E.ruta, F = B ? Z : R, f = F[F.length - 1], p = F[F.length - 2], an = Math.atan2(f[1] - p[1], f[0] - p[0]), c = Math.min(16, 9 * u + 6), pt = a => `${n1(f[0] - c * Math.cos(an + a))} ${n1(f[1] - c * Math.sin(an + a))}`;
  if (B) { sobre += caja(E.D.filter((_, i) => alto2(i))); const u0 = R[R.length - 1]; sobre = `<g class="sobre" transform="${E.m}"><path class="mu" d="${sobre}"/><path class="sube" d="M${[u0, ...Z.slice(ES.t === 'R' ? Z.length - 1 : R.length)].map(v => v.map(n1).join(' ')).join('L')}"/><path class="sube punta" d="M${pt(.45)}L${f.map(n1).join(' ')}L${pt(-.45)}"/></g>`; }
  const base = `<g transform="${E.m}"><path class="mu" d="${lleno}${D}"/>${corte ? `<path class="mu corte" d="${corte}"/>` : ''}<path class="sube" d="M${R.map(v => v.map(n1).join(' ')).join('L')}${B ? '' : `M${pt(.45)}L${f.map(n1).join(' ')}L${pt(-.45)}`}"/><circle class="arranca" cx="${n1(R[0][0])}" cy="${n1(R[0][1])}" r="${n1(3.4 * u)}"/></g>`; return [base, sobre];
}
function pintaCuarto(r, N, V, u, gran, o = {}) {
  const T = TIPOS[r.t], I = V.int.get(r.id), P = o.sinMuebles ? [] : amuebla(r, V, gran), E = r.t === 'escalera' && !o.sinMuebles && V.esc.get(r.id), B = E && V.bajo, [ba, so] = E ? pintaEscalera(E, o.S || { k: 0, np: 1 }, u, B) : ['', ''], capa = B ? `<rect class="piso" x="${n1(B.r.x)}" y="${n1(B.r.y)}" width="${n1(B.r.w)}" height="${n1(B.r.h)}"/>${so}<g class="mus">${B.P.map(p => pieza(p, B.r.x, B.r.y)).join('')}</g>${o.sinRotulo ? '' : rotulo(B.r, { n: TIPOS[B.r.t].s || TIPOS[B.r.t].n, s: TIPOS[B.r.t].s || TIPOS[B.r.t].n }, B.P, u, V)}` : '';
  if (E && o.clase !== 'fantasma') V.capa = capa;                  // lo de abajo de la escalera puede salir hacia el hall: se dibuja encima de los pisos, con los muros
  return `<g class="cuarto${T.abierto ? ' ab' : ''}${o.clase ? ' ' + o.clase : ''}" data-id="${r.id}"${o.attr || ''}>${partes(r) ? `<path class="piso" d="${partes(r).map(b => `M${b.x} ${b.y}h${b.w}v${b.h}h${-b.w}z`).join('')}"/>` : `<rect class="piso" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}"/>`}${ba}${o.clase === 'fantasma' ? capa : ''}<g class="mus">${P.map(p => pieza(p, I.x, I.y)).join('')}</g>${o.sinRotulo || N[r.id].mudo ? '' : rotulo(r, N[r.id], P, u, V, enL(r) ? piezasL(r).libre[0] : B ? B.r : V.bajo?.en === r.id && V.bajo.fuera)}</g>`;
}
function pintaMuros(S, V) {
  usa(S); let x = '', i = ''; for (const w of muros(S, V)) { const d = w.e ? `M${n1(w.A)} ${w.c}H${n1(w.B)}` : `M${w.c} ${n1(w.A)}V${n1(w.B)}`; if (w.x) x += d; else i += d; }
  let o = (V.capa ? `<g class="bajo_">${V.capa}</g>` : '') + `<path class="mi" style="stroke-width:${MI}" d="${i}"/><path class="me" style="stroke-width:${ME}" d="${x}"/>`, ve = '', ho = '', ar = '', go = '', en = '', co = '';
  for (const v of V) {
    const l = v.b - v.a, m = v.w / 2; if (v.k === 'v') ve += v.e ? `M${v.a} ${v.c - m}h${l}v${v.w}h${-l}zM${v.a} ${v.c}h${l}` : `M${v.c - m} ${v.a}v${l}h${v.w}v${-l}zM${v.c} ${v.a}v${l}`;
    else if (v.k === 'p') { const d = v.hacia ? 1 : -1, h = v.g ? v.b : v.a, q = v.g ? v.a : v.b; if (v.e) { ho += `M${h} ${v.c}v${d * l}`; ar += `M${h} ${v.c + d * l}A${l} ${l} 0 0 ${(v.g ? 0 : 1) ^ (d > 0 ? 1 : 0)} ${q} ${v.c}`; } else { ho += `M${v.c} ${h}h${d * l}`; ar += `M${v.c + d * l} ${h}A${l} ${l} 0 0 ${(v.g ? 1 : 0) ^ (d > 0 ? 1 : 0)} ${v.c} ${q}`; }
      if (v.ingreso) { const c = (v.a + v.b) / 2, s = v.f ? 1 : -1; en += v.e ? `M${c - 16} ${v.c + s * 46}h32l-16 ${-s * 26}z` : `M${v.c + s * 46} ${c - 16}v32l${-s * 26} -16z`; } }
    else if (v.k === 'g') go += v.e ? `M${v.a} ${v.c - 5}h${l}M${v.a} ${v.c + 5}h${l}` : `M${v.c - 5} ${v.a}v${l}M${v.c + 5} ${v.a}v${l}`;
    else if (v.k === 'c') { const h = l * .54; co += v.e ? `M${v.a} ${v.c - 4}h${n1(h)}M${v.b} ${v.c + 4}h${n1(-h)}` : `M${v.c - 4} ${v.a}v${n1(h)}M${v.c + 4} ${v.b}v${n1(-h)}`; }
  }
  if (V.bajo) { const q = V.bajo.puerta; let d = ''; for (const [a, b, c, e] of V.bajo.muros) { const h = Math.abs(b - e) < .5, pasa = q && q.lado >= 4 && (h ? q.e && Math.abs(q.c - b) < 1 : !q.e && Math.abs(q.c - a) < 1); if (!pasa) d += `M${n1(a)} ${n1(b)}L${n1(c)} ${n1(e)}`; else { const [p, s] = h ? [Math.min(a, c), Math.max(a, c)] : [Math.min(b, e), Math.max(b, e)]; d += h ? `M${n1(p)} ${n1(b)}H${n1(q.a)}M${n1(q.b)} ${n1(b)}H${n1(s)}` : `M${n1(a)} ${n1(p)}V${n1(q.a)}M${n1(a)} ${n1(q.b)}V${n1(s)}`; } } o += `<path class="mi" style="stroke-width:${TABIQUE}" d="${d}"/>`; }
  let llega = ''; if (S.k) for (const E of V.esc.values()) { const [x, y] = E.ruta[E.ruta.length - 1], a = { R: 0, L: -90, U: 180, C: 180 }[ES.t]; llega += `<path class="entra" transform="${E.m}translate(${n1(a === 0 ? E.L : a === 180 ? 0 : x)} ${n1(a === -90 ? 0 : y)})rotate(${a})" d="M${ME / 2 + 14} -14v28l24 -14z"/>`; }   // por donde se llega al subir
  if (V.bar?.length) o += `<path class="baranda" d="${V.bar.map(t => t.e ? `M${t.a} ${t.c}H${t.b}` : `M${t.c} ${t.a}V${t.b}`).join('')}"/>`;
  return o + llega + `<path class="ven" d="${ve}"/><path class="arco" d="${ar}"/><path class="hoja" d="${ho}${co}"/><path class="porton" d="${go}"/><path class="entra" d="${en}"/>`;
}
const LETRAS = i => i < 26 ? String.fromCharCode(65 + i) : 'A' + String.fromCharCode(39 + i);
function pintaEjes(G, u, o = {}) {                             // o.edita: con zonas para arrastrar y tocar; o.solo: solo columnas; o.sel: { e, i } eje o { i, j } columna
  const { X, Y, K, fuera: Q } = G, x0 = Math.min(X[0].c, Q.x, ...K.map(k => k.x)), y1 = Math.max(Y[Y.length - 1].c, Q.y + Q.h, ...K.map(k => k.y)), uy = Y[0].c, ux = X[X.length - 1].c, y = y1 + 42 * u, x = x0 - 42 * u, R = 11.5 * u, es = (e, i) => o.sel && o.sel.e === e && o.sel.i === i && o.sel.j == null; let l = '', t = '', b = '', z = '';
  const globo = (e, i, cx, cy, n) => `<circle class="glo${es(e, i) ? ' sel' : ''}" cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(es(e, i) ? R * 1.25 : R)}"/>` + letra(cx, cy, n, 13, u, `tglo${es(e, i) ? ' sel' : ''}`, ' dy=".36em"'), pulsa = (e, i, n, d) => `<path class="toca ${e ? 'h' : 'v'}" data-eje="${e},${i}" tabindex="0" role="button" aria-label="Eje ${n}" d="${d}"/>`;
  if (o.solo) return K.map((k, i) => `<rect class="col${o.mal?.some(m => m.i === k.i && m.j === k.j) ? ' mala' : ''}" style="--i:${i}" x="${n1(k.x - k.a / 2)}" y="${n1(k.y - k.b / 2)}" width="${k.a}" height="${k.b}"/>`).join('');
  X.forEach(({ c }, i) => { l += `<path class="eje${es(0, i) ? ' sel' : ''}" d="M${n1(c)} ${n1(uy - 18 * u)}V${n1(y - R)}"/>`; b += globo(0, i, c, y, LETRAS(i)); if (i && (c - X[i - 1].c) / u > 56) t += letra((c + X[i - 1].c) / 2, y, metros(c - X[i - 1].c), 11.5, u, 'teje', ' dy=".36em"'); if (o.edita) z += pulsa(0, i, LETRAS(i), `M${n1(c)} ${n1(uy - 18 * u)}V${n1(y + R)}`); });
  Y.forEach(({ c }, i) => { l += `<path class="eje${es(1, i) ? ' sel' : ''}" d="M${n1(x + R)} ${n1(c)}H${n1(ux + 18 * u)}"/>`; b += globo(1, i, x, c, i + 1); if (i && (c - Y[i - 1].c) / u > 56) { const m = (c + Y[i - 1].c) / 2; t += letra(x, m, metros(c - Y[i - 1].c), 11.5, u, 'teje', ` dy=".36em" transform="rotate(-90 ${n1(x)} ${n1(m)})"`); } if (o.edita) z += pulsa(1, i, i + 1, `M${n1(x - R)} ${n1(c)}H${n1(ux + 18 * u)}`); });
  const caja = (k, c, x = '') => `<rect class="${c}${o.sel && o.sel.j === k.j && o.sel.i === k.i ? ' sel' : ''}"${x} x="${n1(k.x - k.a / 2)}" y="${n1(k.y - k.b / 2)}" width="${k.a}" height="${k.b}"/>`, m = 30 * u, toca = (k, v) => `<rect class="toca c" data-nudo="${k.i},${k.j}" tabindex="0" role="button" aria-label="${v ? 'Cruce sin columna' : 'Columna'} ${LETRAS(k.i)}${k.j + 1}" x="${n1(k.x - Math.max(m, k.a) / 2)}" y="${n1(k.y - Math.max(m, k.b) / 2)}" width="${n1(Math.max(m, k.a))}" height="${n1(Math.max(m, k.b))}"/>`;
  return `<g class="lineas" style="stroke-dasharray:13 4 2 4">${l}</g>${b}${t}${o.edita ? G.vacios.map(k => caja(k, 'hueco')).join('') : ''}${K.map((k, i) => caja(k, 'col', ` style="--i:${i}"`)).join('')}${z}${o.edita ? G.vacios.map(k => toca(k, 1)).join('') + K.map(k => toca(k)).join('') : ''}`;
}

/* ---------- Resumen y enlace ---------- */
function resumen(S) {
  usa(S); const P = plantas(S), n = cuenta(P.flat()); if (n.escalera) n.escalera = 1; if (S.np > 1 && S.es.b) { const k = S.es.b === 1 ? 'medio' : 'bodega'; n[k] = (n[k] || 0) + 1; } const areas = P.map((c, k_) => { usa(enPlanta(S, k_)); const C = c.filter(r => !TIPOS[r.t].abierto), T = tramos(C); let p = 0; for (const t of T) if (t.n[0] == null || t.n[1] == null) p += t.b - t.a; return (suma(C, area_) + p * ME / 2) / 1e4; });
  usa(S); return { n, areas, area: suma(areas, v => v), pisos: S.np };
}
const plural = (k, n) => { const t = TIPOS[k].n.toLowerCase(); return n === 1 ? t : `${n} ${{ bano: 'baños', medio: 'medios baños', salacomedor: 'salas comedor', local: 'locales comerciales', comedor: 'comedores', estar: 'salas de estar' }[k] || (/[aeiou]$/.test(t) ? t + 's' : t + 'es')}`; };
const lista_ = S => { const { n } = resumen(S), L = Object.keys(TIPOS).filter(k => n[k] && !/pasillo|escalera/.test(k)).map(k => k === 'dormitorio' || k === 'bano' ? (n[k] === 1 ? '1 ' : '') + plural(k, n[k]) : plural(k, n[k])); return L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1]; };
/* El diseño cabe en un enlace corto: bits empaquetados en letras de URL. Posiciones cada 5 cm; si no caen ahí, cada medio centímetro. */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', CT = [...'scukdbmlpezqgtorwnxih'].map(c => LETRA[c]), CM = Object.keys(MUEBLES), CL = 'vla', CV = 'pavgc', CE = 'RLUC', D0 = 300;
function codifica(S, conMuebles = true) {
  let b = ''; const w = (v, n) => { b += topa(Math.round(v), 0, 2 ** n - 1).toString(2).padStart(n, '0'); }, z = zona(S), P = plantas(S), si = v => w(v ? 1 : 0, 1);
  w(S.a, 13); w(S.b, 14); for (const k of 'fpid') { w(CL.indexOf(S.l[k].t), 2); w(S.l[k].r, 11); } w(S.pa[0], 6); w(S.pa[1], 6); w(S.co[0], 7); w(S.co[1], 7); w(S.np, 2);
  const conE = S.np > 1 || P[0].some(r => r.t === 'escalera'); si(conE); if (conE) { for (const k of 'fpid') w(S.vo[k] / 5, 6); for (const h of S.al) w(h, 9); w(CE.indexOf(S.es.t), 2); w(S.es.an, 8); w(S.es.de, 8); w(S.es.hu, 6); w(S.es.g == null ? 15 : S.es.g, 4); }
  for (const C of P) { w(C.length, 6); for (const r of C) {
    const q = [r.x + D0, z.H - r.y - r.h + D0, r.w, r.h], g = q.every(v => v % 5 === 0); w(CT.indexOf(r.t), 5); si(g); if (g) { w(q[0] / 5, 10); w(q[1] / 5, 12); w(q[2] / 5, 10); w(q[3] / 5, 10); } else { w(q[0] * 2, 14); w(q[1] * 2, 15); w(q[2] * 2, 13); w(q[3] * 2, 13); }
    si(r.ab === 0); si(r.m); const f = conMuebles && r.f; si(f);
    if (r.m) { w((r.o || []).length, 4); for (const o of r.o || []) { w(CV.indexOf(o.k), 3); w(o.s, 2); w(o.d, 12); w(o.l, 11); w(o.g || 0, 1); w(o.h || 0, 1); } }
    if (f) { w(f.w, 12); w(f.h, 12); w(f.p.length, 5); for (const p of f.p) { w(CM.indexOf(p.k), 6); w(p.r, 2); w(p.x / 2, 10); w(p.y / 2, 10); si(p.l); if (p.l) w(p.l / 5, 7); si(p.f); if (p.f) w(p.f / 5, 6); } }
  } }
  si(S.e); if (S.e) { for (const L of [S.e.X, S.e.Y]) { w(L.length, 4); for (const e of L) { w((e.c + D0) * 2, 15); w(e.al == null ? 7 : e.al + 2, 3); if (e.al != null) w((e.w + D0) * 2, 15); } } const Q = Object.entries(S.e.q); w(Q.length, 6); for (const [k, v] of Q) { const [i, j] = k.split(','); w(+i, 4); w(+j, 4); w(v === 0 ? 0 : v === 1 ? 1 : 2, 2); if (v && v !== 1) { w(v[0], 7); w(v[1], 7); } } }
  if (S.np > 1 && S.es.b) { si(1); w(S.es.b, 2); w(S.es.bs ?? 7, 3); }
  const JU = (S.ju || []).map(([a, b, v]) => { const f = id => { for (let k = 0; k < P.length; k++) { const i = P[k].findIndex(r => r.id === id); if (i >= 0) return [k, i]; } }, p = f(a), q = f(b); return p && q && [...p, ...q, v]; }).filter(Boolean).slice(-31), mas = JU.length || P.some(C => C.some(r => r.gi != null)) || (S.np > 1 && S.es.b && S.es.bl) || P.some(C => C.some(r => r.nn || r.al)) || S.es.lb || S.es.tr, hayB = S.np > 1 && S.es.b, haySu = P.some(C => C.some(r => r.su));
  if (haySu || mas) { if (!hayB) si(0); si(haySu); } if (haySu) { for (const C of P) for (const r of C) w(r.su || 0, 3); if (P.some(C => C.some(r => r.wi))) { si(1); for (const C of P) for (const r of C) if (/^(bano|vestidor)$/.test(r.t)) si(r.wi); if (!mas) w(0, 5); } else if (mas) si(0); } else if (mas) si(0);
  if (mas) { si(1); w(hayB && S.es.bl ? S.es.bl / 5 : 0, 8); for (const C of P) for (const r of C) w(r.gi == null ? 0 : r.gi + 1, 3); w(JU.length, 5); for (const [a, b, c, d, v] of JU) { w(a, 2); w(b, 6); w(c, 2); w(d, 6); si(v); } for (const [v, k] of [[P.some(C => C.some(r => r.nn)), 'nn'], [S.es.lb, 'ex']]) { si(v); if (v) for (const C of P) for (const r of C) si(r[k]); } si(S.es.tr); if (S.es.tr) { w(S.es.tr[0], 5); w(S.es.tr[1] || 0, 5); } const hayL = P.some(C => C.some(r => r.al)); si(hayL); if (hayL) for (const C of P) for (const r of C) { w(r.al ? r.al.length : 0, 3); for (const p of r.al || []) { w((p.x + D0) * 2, 14); w((z.H - p.y - p.h + D0) * 2, 15); w(p.w * 2, 13); w(p.h * 2, 13); } if (r.al && r.m) for (const o of r.o || []) w(o.pi || 0, 3); } w(0, 5); }
  while (b.length % 6) b += '0'; return '1' + b.match(/.{6}/g).map(x => B64[parseInt(x, 2)]).join('');
}
function decodifica(t) {                                       // un enlace viene de afuera: se valida todo y, ante la duda, no se abre
  try {
    if (!/^1[\w-]{12,4000}$/.test(t)) return null; const b = [...t.slice(1)].map(c => B64.indexOf(c).toString(2).padStart(6, '0')).join(''); let i = 0; const r = n => { if (i + n > b.length) throw 0; const v = parseInt(b.slice(i, i + n), 2); i += n; return v; }, en = (v, a, c) => { if (!(v >= a && v <= c)) throw 0; return v; };
    const S = { ...nuevo(), a: en(r(13), 300, 4000), b: en(r(14), 300, 10000), l: {}, k: 0, pl: [], c: [] }; for (const k of 'fpid') { const q = CL[r(2)], v = r(11); if (!q) return null; S.l[k] = { t: k === 'f' ? 'v' : q, r: v }; }
    S.pa = [en(r(6), 5, 40), en(r(6), 5, 40)]; S.co = [en(r(7), 10, 120), en(r(7), 10, 120)]; S.np = en(r(2), 1, 3);
    if (r(1)) { for (const k of 'fpid') S.vo[k] = r(6) * 5; S.al = [0, 1, 2].map(() => en(r(9), 200, 500)); S.es = { t: CE[r(2)], an: en(r(8), 60, 250), de: en(r(8), 60, 250), hu: en(r(6), 20, 45) }; const g = r(4); if (g < 8) S.es.g = g; }
    let id = 1; const H = zona(S).H; for (let p = 0; p < S.np; p++) { const C = [], n = en(r(6), 0, 40); for (let k = 0; k < n; k++) {
      const q = CT[r(5)], g = r(1), [x, y, w, h] = g ? [r(10) * 5, r(12) * 5, r(10) * 5, r(10) * 5] : [r(14) / 2, r(15) / 2, r(13) / 2, r(13) / 2], ce = r(1), m = r(1), f = r(1); if (!q || w < 60 || h < 60) return null; const c = { id: id++, t: q, x: x - D0, y: H - (y - D0) - h, w, h }; if (ce) c.ab = 0;
      if (m) { c.m = 1; c.o = Array.from({ length: r(4) }, () => ({ k: CV[r(3)], s: r(2), d: r(12), l: r(11), g: r(1), h: r(1) })).filter(o => o.k); }
      if (f) { const fw = r(12), fh = r(12); c.f = { w: fw, h: fh, p: Array.from({ length: r(5) }, () => { const p = { k: CM[r(6)], r: r(2), x: r(10) * 2, y: r(10) * 2 }; if (r(1)) p.l = r(7) * 5; if (r(1)) p.f = r(6) * 5; return p; }).filter(p => p.k) }; }
      C.push(c); } S.pl.push(C); }
    if (r(1)) { const L = () => Array.from({ length: en(r(4), 2, 15) }, () => { const c = r(15) / 2 - D0, a = r(3); return a === 7 ? { c, w: c, al: null } : { c, al: en(a, 0, 4) - 2, w: r(15) / 2 - D0 }; }); S.e = { X: L(), Y: L(), q: {} }; const n = r(6); for (let k = 0; k < n; k++) { const c = r(4) + ',' + r(4), v = r(2); S.e.q[c] = v < 2 ? v : [en(r(7), 10, 120), en(r(7), 10, 120)]; } }
    if (b.length - i >= 6 && r(1)) { const q = r(2), s = r(3); if (q === 1 || q === 2) { S.es.b = q; if (s < 7) S.es.bs = s; } }
    if (b.length - i >= 6 && r(1)) for (const C of S.pl) for (const c of C) { const s = r(3); if (s) c.su = s; }
    if (b.length - i >= 6 && r(1)) for (const C of S.pl) for (const c of C) if (/^(bano|vestidor)$/.test(c.t) && r(1)) c.wi = 1;
    let JU = []; if (b.length - i >= 6 && r(1)) { const l = r(8) * 5; if (l && S.es?.b) S.es.bl = topa(l, 110, 900); for (const C of S.pl) for (const c of C) { const g = r(3); if (g) c.gi = (g - 1) % 4; } JU = Array.from({ length: r(5) }, () => [r(2), r(6), r(2), r(6), r(1)]); if (b.length - i >= 6 && r(1)) for (const C of S.pl) for (const c of C) if (r(1) && sinNombre.test(c.t)) c.nn = 1; if (b.length - i >= 6 && r(1)) { for (const C of S.pl) for (const c of C) if (r(1) && c.t === 'pasillo') c.ex = 1; if (S.es.t !== 'L' || S.es.g == null || S.np < 2) return null; S.es.lb = 1; } if (b.length - i >= 6 && r(1)) { const q = [r(5), r(5)]; if (S.es.t) S.es.tr = [topa(q[0], 1, 30), topa(q[1], 0, 30)]; } if (b.length - i >= 6 && r(1)) for (const C of S.pl) for (const c of C) { const n = r(3); if (n && c.t === 'escalera') throw 0; for (let k = 0; k < n; k++) { const x = r(14) / 2, y = r(15) / 2, w = en(r(13) / 2, 5, 4000), h = en(r(13) / 2, 5, 9000); (c.al ||= []).push({ x: x - D0, y: H - (y - D0) - h, w, h }); } if (n && c.m) for (const o of c.o) { const p = r(3); if (p > n) throw 0; if (p) o.pi = p; } if (n) { const L = trozos(c); if (!unida(L) || L.some((a, i) => L.some((q, j) => j > i && pisa(a, q)))) throw 0; } } } JU = JU.map(([a, b, c, d, v]) => [S.pl[a]?.[b]?.id, S.pl[c]?.[d]?.id, v]).filter(q => q[0] && q[1]); if (JU.length) S.ju = JU;
    S.n = id; S.c = S.pl[0]; for (let k = 0; k < S.np; k++) { const D = enPlanta(S, k), z = zona(D), C = D.c; if (C.some((c, i) => (k ? c.x < -D0 || c.y < -D0 || c.x + c.w > z.W + D0 || c.y + c.h > z.H + D0 : !dentro(c, z)) || c.al && c.al.some(p => k ? p.x < -D0 || p.y < -D0 || p.x + p.w > z.W + D0 || p.y + p.h > z.H + D0 : !dentro(p, z)) || C.some((d, j) => j > i && choca(c, d)))) return null; } if (S.es.lb) S.es.lb = firmaL(S); return S;
  } catch (e) { return null; }
}

/* Lo que impide dar por terminado un diseño: cualquier aviso, en cualquier planta. */
const pendientes = S => { let n = 0; for (let k = 0; k < S.np; k++) { const q = enPlanta(S, k); usa(q); n += revisa(q, vanos(q)).length; } usa(S); return n; };
const API = { abreEn, trozos, neta, enL, toma, cedeL, mueveAla, bordesAla, ampliables, absorbe, sueltaL, uneL, pendientes, frentes, despejado, cierraL, abreL, debeL, contiene, partes, piezasL, sueltaEn, huecos, sinNombre, pareja, estorban, suyos, remates, largoBajo, conPaso, juntas, ponJunta, giroDe, faltaClave, grupos, armonia, alFrente, propone, conBajo, cuentas, difieren, porZonas, TIPOS, LADOS, MUEBLES, SURTIDO, TOPE, minCol, get MURO() { return MURO; }, usa, nuevo, zona, plantas, enPlanta, volado, casa, casaPisos, reparte, reacomoda, daPaso, daPasos, encoge, trabada, abrePasillo, sinPaso, deja, entreCamas, plantaAlta, conPlantas, mudanza, engrosa, porBandas, programa, aires, cuenta, vanos, revisa, tramos, interiores, nombres, principal, metros, marco, choca, dentro, lugar, suelta, permuta, muevePared, topaEscalera, pared, mide, gira, agrega, infla, chico, contacto, enlaza, abreSitio, ajustaEscalera, cambiaEscalera, enlazaBien, quieta, medidaEsc, subidas: (S, k) => { usa(S); return subidas(k); }, orienta, deCuarto, congela, quitaVano, cambiaVano, ponVano, columnas, tapadas, mueveEje, agregaEje, quitaEje, ponNodo, alinea, amuebla, huella, solape, libres, ponMueble, mueveMueble, barre, pintaLote, pintaCotas, pintaAbajo, pintaCuarto, pintaMuros, pintaEjes, pieza, giro, resumen, lista: lista_, codifica, decodifica, esc, letraEje: LETRAS };
if (typeof module !== 'undefined') module.exports = API;
return API;
})();
