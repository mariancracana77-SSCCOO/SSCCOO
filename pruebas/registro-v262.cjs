// Prueba de las cuentas del «Registro del conductor» (v262, petición 95): node pruebas/registro-v262.cjs
const fs = require("fs"), vm = require("vm"), path = require("path");
const ctx = { window: {}, document: { getElementById: () => null } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "registro.js"), "utf8"), ctx);
const R = ctx.window.RegistroCuentas, H = 3600000, M = 60000;
let mal = 0;
const ok = (c, t) => { if (!c) { mal++; console.log("FALLA:", t); } else console.log("bien:", t); };
const base = new Date(2026, 11, 2, 6, 0).getTime(); // miércoles 2/12/2026 06:00
const L = (...p) => { let t = base; return p.map(([k, min]) => { const x = { k, s: t }; t += min * M; return x; }); };
let log = L(["c", 270]); let c = R.calcula(log, base + 270 * M);
ok(c.cont === 4.5 * H, "4:30 seguidas");
ok(R.avisos(log, base + 271 * M).some(a => a.n === "er" && /4 h 30/.test(a.x)), "aviso al pasar de 4:30");
log = L(["c", 120], ["r", 45], ["c", 60]); c = R.calcula(log, base + 225 * M);
ok(c.cont === 1 * H, "pausa de 45 reinicia");
log = L(["c", 120], ["r", 15], ["c", 60], ["r", 30], ["c", 30]); c = R.calcula(log, base + 255 * M);
ok(c.cont === 30 * M, "pausa 15 + 30 reinicia");
log = L(["c", 120], ["r", 30], ["c", 60], ["r", 15], ["c", 30]); c = R.calcula(log, base + 255 * M);
ok(c.cont === 210 * M, "30 + 15 (al revés) no reinicia");
log = L(["c", 120], ["d", 60], ["c", 60]); c = R.calcula(log, base + 240 * M);
ok(c.cont === 180 * M, "disponibilidad no es pausa");
log = L(["c", 120], ["o", 60], ["c", 60]); c = R.calcula(log, base + 240 * M);
ok(c.cont === 180 * M && c.jw === 240 * M, "otros trabajos no es pausa y cuenta como trabajo");
log = L(["c", 240], ["r", 11 * 60], ["c", 60]); c = R.calcula(log, base + (240 + 660 + 60) * M);
ok(c.jd === 1 * H, "descanso de 11 h empieza jornada nueva");
// Semana: lunes 30/11 00:00
ok(R.lunes(base) === new Date(2026, 10, 30).getTime(), "la semana empieza el lunes");
// Corregir hora
const now = new Date(2026, 11, 2, 10, 0).getTime();
log = [{ k: "c", s: new Date(2026, 11, 2, 8, 0).getTime() }, { k: "r", s: new Date(2026, 11, 2, 9, 30).getTime() }];
ok(!R.corrige(log, "09:00", now).error, "corregir a 09:00 vale");
ok(R.corrige(log, "07:00", now).error, "antes de la anterior no vale");
ok(R.corrige(log, "25:00", now).error, "hora rara no vale");
ok(R.corrige(log, "10:30", now).error, "10:30 sería ayer: antes de la anterior");
// Cambio de hora (25/10/2026 a las 3 vuelve a las 2): 3 h de reloj real
const a = new Date(2026, 9, 25, 1, 0).getTime();
log = [{ k: "c", s: a }]; c = R.calcula(log, a + 3 * H);
ok(c.jd === 3 * H, "el cambio de hora no descuadra");
// Dos jornadas de 10 h ya usadas
const lun = new Date(2026, 10, 30, 6, 0).getTime();
log = [{ k: "c", s: lun }, { k: "r", s: lun + 9.5 * H }, { k: "c", s: lun + 20.5 * H }, { k: "r", s: lun + 30 * H }, { k: "c", s: lun + 41 * H }];
c = R.calcula(log, lun + 41 * H + 9.2 * H);
ok(c.ampliadas === 2, "cuenta 2 jornadas de más de 9 h");
ok(R.avisos(log, lun + 41 * H + 9.2 * H).some(a => a.n === "er" && /dos jornadas/.test(a.x)), "tercera de más de 9 h da error");
console.log(mal ? mal + " FALLAN" : "TODO BIEN");
process.exit(mal ? 1 : 0);
