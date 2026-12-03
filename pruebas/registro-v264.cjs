// Prueba de las cuentas nuevas del «Registro del conductor» (v264, petición 96): node pruebas/registro-v264.cjs
process.env.TZ = "Europe/Madrid";
const fs = require("fs"), vm = require("vm"), path = require("path");
const ctx = { window: {}, document: { getElementById: () => null } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "registro.js"), "utf8"), ctx);
const R = ctx.window.RegistroCuentas, H = 3600000, M = 60000;
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log("FALLA:", t); } else console.log("bien:", t); };
const seq = (t0, ...p) => { let t = t0; return p.map(([k, min]) => { const x = { k, s: t }; t += min * M; return x; }); };
const fin = (t0, ...p) => t0 + p.reduce((s, x) => s + x[1], 0) * M;

// Descansos: tipos
const d0 = new Date(2026, 11, 1, 6, 0).getTime(); // martes 1/12/2026 06:00
let p = [["c", 240], ["r", 11 * 60], ["c", 60]], c = R.calcula(seq(d0, ...p), fin(d0, ...p));
ok(c.descansos.some(x => x.tipo === "diario"), "11 h es descanso diario");
p = [["c", 240], ["r", 9 * 60], ["c", 60]]; c = R.calcula(seq(d0, ...p), fin(d0, ...p));
ok(c.descansos.some(x => x.tipo === "diario-reducido") && c.reducidos === 1, "9 h es diario reducido y cuenta 1 de 3");
p = [["c", 240], ["r", 3 * 60], ["c", 120], ["r", 9 * 60], ["c", 30]]; c = R.calcula(seq(d0, ...p), fin(d0, ...p));
ok(c.descansos.some(x => x.tipo === "diario-partido") && c.reducidos === 0, "3 h + 9 h es diario partido y no cuenta como reducido");
p = [["c", 240], ["r", 24 * 60], ["c", 30]]; c = R.calcula(seq(d0, ...p), fin(d0, ...p));
ok(c.descansos.some(x => x.tipo === "semanal-reducido"), "24 h es semanal reducido");
p = [["c", 240], ["r", 45 * 60], ["c", 30]]; c = R.calcula(seq(d0, ...p), fin(d0, ...p));
ok(c.descansos.some(x => x.tipo === "semanal"), "45 h es semanal");
ok(c.semanalProx && c.semanalProx.antes === c.semanal.e + 6 * 24 * H, "el próximo semanal, como tarde 6 periodos de 24 h después");

// Cuándo empezar el diario
p = [["c", 240]]; c = R.calcula(seq(d0, ...p), fin(d0, ...p));
ok(c.diario.normalAntes === c.jIni + 13 * H, "diario normal: empezar antes de 13 h desde el inicio de jornada");
ok(c.diario.reducidoAntes === c.jIni + 15 * H, "diario reducido: antes de 15 h");

// Pausa 15 + 30
p = [["c", 200], ["r", 15], ["c", 40], ["r", 30], ["c", 10]]; c = R.calcula(seq(d0, ...p), fin(d0, ...p));
ok(c.cont === 10 * M, "15 + 30 deja la conducción seguida a cero");

// Cambio de día: un tramo cortado a medianoche
const n0 = new Date(2026, 11, 1, 22, 0).getTime(); p = [["c", 180], ["r", 60]];
const log = seq(n0, ...p), now = fin(n0, ...p);
const hoy = R.inicioDia(now), ayer = R.diaAnterior(hoy);
const t1 = R.tramo(log, ayer, hoy, now), t2 = R.tramo(log, hoy, R.diaSiguiente(hoy), now);
ok(t1.tot.c === 2 * H && t2.tot.c === 1 * H, "conducción de 22 a 01 se reparte 2 h + 1 h");
ok(t1.acts[0].sigue && t2.acts[0].viene, "el tramo partido dice que sigue y que viene");

// Semana y dos semanas
const lun = new Date(2026, 10, 30, 0, 0).getTime();
ok(R.lunes(new Date(2026, 11, 6, 23, 59).getTime()) === lun, "domingo pertenece a la semana del lunes 30/11");
ok(R.lunes(new Date(2026, 11, 7, 0, 0).getTime()) === new Date(2026, 11, 7).getTime(), "lunes 00:00 empieza semana nueva");

// Horario de verano/invierno: días de 23 y 25 h
const marzo = new Date(2026, 2, 29).getTime(), oct = new Date(2026, 9, 25).getTime();
ok(R.diaSiguiente(marzo) - marzo === 23 * H, "29/3/2026 dura 23 h");
ok(R.diaSiguiente(oct) - oct === 25 * H, "25/10/2026 dura 25 h");
const a = new Date(2026, 2, 29, 1, 0).getTime(); c = R.calcula([{ k: "c", s: a }], a + 2 * H);
ok(c.cont === 2 * H, "conducir de 01 a 04 (hora nueva) son 2 h reales");

// Ruta: trozos y huecos
const t0 = d0, P = (min, extra) => Object.assign({ t: t0 + min * M, la: 41.98 + min / 1000, lo: 2.82, ac: 10 }, extra || {});
let r = R.trozosRuta([P(0, { s: 1, n: 1 }), P(0.1, { n: 1 }), P(1), P(2), P(10), P(11)]);
ok(r.trozos.length === 2 && r.huecos.length === 1, "un hueco de 8 min parte la ruta; un punto suelto seguido no");
r = R.trozosRuta([P(0), P(1), P(3, { n: 1 }), P(4)]);
ok(r.trozos.length === 2, "pantalla apagada (marca) con más de 1 min sin datos es hueco");
r = R.trozosRuta([]);
ok(r.trozos.length === 0 && r.km === 0, "sin puntos no inventa nada");
ok(Math.abs(R.km({ la: 41, lo: 2 }, { la: 42, lo: 2 }) - 111.2) < 0.5, "1 grado de latitud son unos 111 km");

// Distancia y velocidad (trayecto conocido): hacia el norte 0,005° cada 30 s durante 10 min = 0,1° = 11,12 km a 66,7 km/h
const Rt = 6371.0088 * Math.PI / 180;
const tr = []; for (let i = 0; i <= 20; i++) tr.push({ t: t0 + i * 30000, la: 41 + i * 0.005, lo: 2, ac: 10 });
let ds = R.distancias(tr, null, {});
ok(Math.abs(ds.km - 0.1 * Rt) < 0.001, "10 min al norte: " + ds.km.toFixed(3) + " km (esperado " + (0.1 * Rt).toFixed(3) + ")");
ok(Math.abs(ds.media - 0.1 * Rt * 6) < 0.1 && Math.abs(ds.vmax - 0.1 * Rt * 6) < 0.1, "velocidad media y máxima 66,7 km/h");
const tr2 = tr.slice(); tr2.splice(5, 0, { t: t0 + 4 * 30000 + 10000, la: 41.3, lo: 2, ac: 300 }, { t: t0 + 4 * 30000 + 20000, la: 42, lo: 2, ac: 10 });
ds = R.distancias(tr2, null, {});
ok(Math.abs(ds.km - 0.1 * Rt) < 0.001 && ds.descartados === 2, "un punto impreciso y un salto imposible no cuentan");
ds = R.distancias(tr, t0, { d: { [t0]: { km: 12, orig: 11.12 } } });
ok(ds.km === 12 && ds.mano && Math.abs(ds.kmCalc - 0.1 * Rt) < 0.001, "corregida a mano: 12 km, y se guarda la calculada");
ds = R.distancias(tr, t0, { t: { [t0]: { km: 10 } } });
ok(ds.km === 10 && !ds.mano && ds.manoTrozos && ds.trozos[0].kmCalc > 11, "corrección de un tramo");
ds = R.distancias(tr, t0, {});
ok(!ds.mano && !ds.manoTrozos, "sin corrección: calculado");
const tr3 = tr.slice(0, 5).concat(tr.slice(15));
ds = R.distancias(tr3, null, {});
ok(ds.trozos.length === 2 && Math.abs(ds.km - 0.045 * Rt) < 0.001, "el hueco de 5 min no suma distancia (4 + 5 pasos)");

// Lugares: inicio y fin de jornada, paradas; sin ubicación no se inventa
const j0 = new Date(2026, 11, 1, 6, 0).getTime();
const lg = [{ k: "c", s: j0 }, { k: "ca", s: j0 + 2 * H }, { k: "c", s: j0 + 3 * H }, { k: "r", s: j0 + 4 * H }, { k: "c", s: j0 + 15 * H }];
const pts = [{ t: j0 + 10000, la: 41, lo: 2, ac: 10 }, { t: j0 + 2 * H + 30000, la: 41.5, lo: 2, ac: 10, s: 1, n: 1 }, { t: j0 + 4 * H, la: 41.9, lo: 2, ac: 10, s: 1, n: 1 }, { t: j0 + 15 * H + 60000, la: 41.9, lo: 2.01, ac: 10 }];
const lu = R.lugares(lg, j0, j0 + 24 * H, pts, j0 + 16 * H).filter(x => x.que !== "tres");
ok(lu.length === 5, "un lugar por cada cambio");
ok(lu[1].que === "para" && lu[1].p && lu[1].p.la === 41.5, "la carga sale donde se paró");
ok(lu[2].que === "sale" && !lu[2].p, "sin punto cerca: sin ubicación (no se inventa)");
ok(lu[3].que === "fin" && lu[3].p.la === 41.9, "fin de jornada con su lugar");
ok(lu[4].que === "inicio" && lu[4].p.lo === 2.01, "inicio de jornada tras el descanso de 11 h");

// Como el tacógrafo: posición cada 3 h de conducción acumulada y marcas a mano con país
const c0 = new Date(2026, 11, 1, 6, 0).getTime();
const lg2 = [{ k: "c", s: c0 }, { k: "r", s: c0 + 2 * H }, { k: "c", s: c0 + 2.75 * H }, { k: "r", s: c0 + 4.75 * H }];
const pts2 = [{ t: c0 + 3.75 * H, la: 42, lo: 3, ac: 10 }];
let lu2 = R.lugares(lg2, c0, c0 + 24 * H, pts2, c0 + 6 * H, []);
const tres = lu2.filter(x => x.que === "tres");
ok(tres.length === 1 && tres[0].t === c0 + 3.75 * H && tres[0].p && tres[0].p.la === 42, "a las 3 h de conducción (2 h + 1 h tras la pausa) se apunta la posición");
lu2 = R.lugares(lg2, c0, c0 + 24 * H, [], c0 + 6 * H, [{ t: c0 - 60000, que: "inicio", pais: "E", la: 41.9, lo: 2.8, ac: 8 }, { t: c0 + H, que: "frontera", pais: "F" }, { t: c0 + 5 * H, que: "fin", pais: "F", la: 43.3, lo: 3.2, ac: 9 }]);
ok(lu2.filter(x => x.mano).length === 2, "las marcas a mano de fuera del día no salen; las de dentro sí");
const fr = lu2.find(x => x.que === "frontera");
ok(fr && fr.p === null && R.lugarTxt(fr) === "Cruce de frontera (apuntado a mano) · Francia", "frontera sin ubicación: sale el país y no se inventa el lugar");
ok(R.lugarTxt(lu2.find(x => x.que === "fin" && x.mano)) === "Fin de jornada (apuntado a mano) · Francia", "fin de jornada a mano con su país");
ok(lu2.every((x, i) => !i || lu2[i - 1].t <= x.t), "los lugares salen en orden de hora");
ok(R.lugares(lg2, c0, c0 + 24 * H, [], c0 + 6 * H, [{ t: c0 + H, que: "raro" }, null, { t: "x", que: "inicio" }]).filter(x => x.mano).length === 0, "marcas estropeadas no rompen nada");

// Arreglos de la revisión (v264)
{
const e0 = new Date(2026, 11, 2, 8, 0).getTime();
let lg9 = [{ k: "c", s: e0 }], tr9 = R.tramo(lg9, e0, e0 + 2 * H, e0 + 5 * H);
ok(tr9.acts[0].sigue && tr9.acts[0].abiertaReal, "la conducción que sigue ahora se marca como abierta aunque se mire solo un trozo del día");
lg9 = [{ k: "c", s: e0 }, { k: "r", s: e0 + H }, { k: "c", s: e0 + 3 * H }];
tr9 = R.tramo(lg9, e0, e0 + 2 * H, e0 + 5 * H);
ok(tr9.acts[0].sigue === false && !tr9.acts[0].abiertaReal, "una actividad ya cerrada no sale como «sigue ahora»");
lg9 = [{ k: "o", s: e0 }, { k: "r", s: e0 + H }, { k: "c", s: e0 + H + 20 * M }];
const c9 = R.calcula(lg9, e0 + 3 * H);
ok(!c9.descansos.some(x => x.tipo === "pausa15"), "una pausa de 15 min antes de conducir no cuenta como primera parte");
}

console.log(mal ? mal + " FALLAN" : "TODO BIEN");
process.exit(mal ? 1 : 0);
