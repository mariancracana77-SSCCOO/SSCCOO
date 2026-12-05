// Prueba de la v269 (petición n.º 80 del panel): modo sencillo del Registro del conductor y avisos que vibran y suenan.
// Uso: NODE_PATH=$(npm root -g) node pruebas/registro-avisos.cjs [carpeta para las capturas]   (servidor en :8765)
const { chromium } = require("playwright"); const fs = require("fs");
const MOCK = fs.readFileSync(__dirname + "/mock-supabase.js", "utf8"); const OUT = process.argv[2] || require("os").tmpdir() + "/";
const PUERTO = process.env.BASE || "http://localhost:8765/";
let mal = 0; const ok = (c, t) => { if (!c) { mal++; console.log("FALLA:", t); } else console.log("bien:", t); };
const H = 3600000, M = 60000;
(async () => {
  const b = await chromium.launch(); const errs = [];
  const AHORA = new Date("2026-12-04T10:00:00").getTime();
  async function abre(nom, vp, oscuro, guardado) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, serviceWorkers: "block", colorScheme: oscuro ? "dark" : "light" });
    await ctx.route("**/lib/supabase.js*", r => r.fulfill({ contentType: "application/javascript", body: MOCK }));
    await ctx.route("https://tile.openstreetmap.org/**", r => r.abort());
    await ctx.addInitScript((g) => {
      localStorage.setItem("ccoo-bienvenida", "1"); localStorage.setItem("ccoo-aviso-privacidad", "1");
      if (g) for (const [k, v] of Object.entries(g)) if (!sessionStorage.getItem("puesto-" + k)) { localStorage.setItem(k, v); sessionStorage.setItem("puesto-" + k, "1"); }
      window.__vib = []; navigator.vibrate = (p) => { window.__vib.push(p); return true; };
      window.__not = []; window.Notification = function (t, o) { window.__not.push([t, o && o.body]); };
      window.Notification.permission = "granted"; window.Notification.requestPermission = async () => "granted";
    }, guardado || null);
    const p = await ctx.newPage();
    p.on("pageerror", e => errs.push(nom + " pageerror " + e.message)); p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(nom + " " + m.text()); });
    await p.clock.install({ time: AHORA });
    await p.goto(PUERTO + "index.html#registro", { waitUntil: "load" }); await p.clock.runFor(1500);
    await p.addStyleTag({ content: "#bienvenida,.aviso-privacidad,.banda-instalar{display:none!important}" });
    return { ctx, p };
  }
  for (const [nom, vp, oscuro] of [["movil", { width: 360, height: 780 }, false], ["estrecho", { width: 320, height: 700 }, true], ["pc", { width: 1280, height: 860 }, false]]) {
    // 1) Sin nada apuntado: modo sencillo por defecto
    let { ctx, p } = await abre(nom, vp, oscuro);
    const vis = (s) => p.isVisible(s);
    ok(await p.evaluate(() => document.getElementById("v-registro").classList.contains("rg-sencillo")), nom + ": abre en modo sencillo");
    ok(await vis("#rg-botones") && await vis("#rg-avisa") && await vis("#rg-cifras") && await vis("#rg-resumen") && await vis("#rg-auto-btn"), nom + ": en sencillo se ven botones, avisos, cuentas, resumen y mapa");
    ok(!(await vis("#rg-marcas")) && !(await vis("#rg-apuntado")) && !(await vis("#rg-dias")) && !(await vis("#rg-pdfc")) && !(await vis("#rg-guarda")), nom + ": en sencillo no se ven país, lo apuntado, día a día, PDF ni copias");
    await p.screenshot({ path: OUT + "avisos-" + nom + "-sencillo.png", fullPage: true });
    await p.click('#rg-modo [data-modo="todo"]');
    ok(await vis("#rg-marcas") && await vis("#rg-apuntado") && await vis("#rg-dias") && await vis("#rg-pdfc") && await vis("#rg-guarda"), nom + ": «Ver todo» enseña lo demás");
    ok(await p.evaluate(() => localStorage.getItem("ccoo-registro-modo")) === "todo", nom + ": recuerda «Ver todo»");
    await p.reload(); await p.clock.runFor(1500);
    ok(await vis("#rg-dias"), nom + ": tras recargar sigue en «Ver todo»");
    await p.click('#rg-modo [data-modo="sencillo"]');
    ok(!(await vis("#rg-dias")), nom + ": vuelve a sencillo");
    // 2) Conduciendo: a las 4 h 15 sale el aviso naranja y vibra una sola vez
    await p.click('#rg-botones [data-k="c"]');
    await p.clock.fastForward(4 * H + 16 * M); await p.clock.runFor(25000);
    let v = await p.evaluate(() => ({ vib: window.__vib.length, not: window.__not.slice() }));
    ok(v.vib === 1 && v.not.length === 1 && /15 minutos/.test(v.not[0][1]), nom + ": a las 4 h 16 vibra y sale el aviso de la barra (" + JSON.stringify(v) + ")");
    ok(/15 minutos/.test(await p.textContent("#rg-alerta")) && await vis("#rg-alerta"), nom + ": aviso arriba con «Entendido»");
    await p.clock.fastForward(5 * M); await p.clock.runFor(25000);
    v = await p.evaluate(() => window.__vib.length);
    ok(v === 1, nom + ": no repite el mismo aviso");
    await p.clock.fastForward(10 * M); await p.clock.runFor(25000);
    v = await p.evaluate(() => ({ vib: window.__vib.length, ult: window.__vib[window.__vib.length - 1], not: window.__not.map(x => x[1]) }));
    ok(v.vib === 2 && v.ult.length === 5 && /4 h 30/.test(v.not[1]), nom + ": al pasar de 4 h 30, aviso rojo (vibra más)");
    await p.screenshot({ path: OUT + "avisos-" + nom + "-aviso.png" });
    // 3) Apagar los avisos: no vibra
    await p.uncheck("#rg-av-on");
    ok(await p.isDisabled("#rg-av-son") && /apagados/.test(await p.textContent("#rg-av-msg")), nom + ": apagados (sonido gris)");
    await p.click('#rg-botones [data-k="o"]'); await p.clock.fastForward(10 * M); await p.click('#rg-botones [data-k="c"]');
    await p.clock.fastForward(6 * H); await p.clock.runFor(25000);
    ok(await p.evaluate(() => window.__vib.length) === 2, nom + ": con los avisos apagados no vibra");
    await ctx.close();
    // 4) Al abrir con avisos que ya estaban (de antes de esta versión) no suena de golpe
    const log = JSON.stringify({ v: 1, log: [{ k: "c", s: AHORA - 5 * H }], deshacer: null, copia: null, seq: 1 });
    ({ ctx, p } = await abre(nom, vp, oscuro, { "ccoo-registro": log }));
    await p.clock.runFor(25000);
    ok(await p.evaluate(() => window.__vib.length) === 0, nom + ": lo que ya pasaba antes de esta versión no suena de golpe");
    ok(/Empieza el descanso diario|Descansando/.test(await p.textContent("#rg-cifras")), nom + ": las cuentas cortas dicen cuándo empieza el descanso");
    // 5) El registro automático también avisa
    const auto = JSON.stringify({ v: 1, on: true, pausa: false, parado: "r", log: [{ k: "c", s: AHORA + 25000 - 4 * H - 20 * M }], marcas: [] });
    await p.evaluate((a) => localStorage.setItem("ccoo-registro-auto", a), auto);
    await p.clock.runFor(25000);
    v = await p.evaluate(() => window.__not.map(x => x[1]));
    ok(v.length === 1 && /15 minutos/.test(v[0]), nom + ": el registro automático también avisa (" + JSON.stringify(v) + ")");
    await ctx.close();
  }
  ok(!errs.length, "sin errores de consola: " + errs.join(" | "));
  await b.close();
  console.log(mal ? "MAL: " + mal : "TODO BIEN"); process.exit(mal ? 1 : 0);
})();
