// v270: la ruta del PDF no sale en blanco con el GPS a ratos (puntos sueltos, huecos y descansos): node pruebas/registro-pdf-ruta.cjs
process.env.TZ = "Europe/Madrid";
const { chromium } = require("playwright"), fs = require("fs"), os = require("os"), path = require("path");
const MOCK = fs.readFileSync(__dirname + "/mock-supabase.js", "utf8"), BASE = process.env.BASE || "http://localhost:8765/";
let mal = 0; const ok = (c, t) => { if (!c) mal++; console.log((c ? "bien: " : "FALLA: ") + t); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", acceptDownloads: true, timezoneId: "Europe/Madrid" });
  await ctx.route("**/lib/supabase.js*", r => r.fulfill({ contentType: "application/javascript", body: MOCK }));
  await ctx.route("https://tile.openstreetmap.org/**", r => r.abort());
  const T0 = new Date("2026-12-04T06:00:00+01:00").getTime();
  await ctx.addInitScript((T0) => {
    localStorage.setItem("ccoo-registro-modo", "todo");
    localStorage.setItem("ccoo-registro", JSON.stringify({ v: 1, log: [{ k: "c", s: T0 }, { k: "r", s: T0 + 2 * 3600e3 }, { k: "c", s: T0 + 2.75 * 3600e3 }], seq: 1 }));
    const r = indexedDB.open("ccoo-ruta", 1); r.onupgradeneeded = () => r.result.createObjectStore("p", { keyPath: "t" });
    r.onsuccess = () => { const s = r.result.transaction("p", "readwrite").objectStore("p"); for (let i = 0; i < 24; i++) s.put({ t: T0 + i * 600000, la: +(41.98 + i * 0.008).toFixed(6), lo: +(2.82 + i * 0.011).toFixed(6), ac: 10 }); };
  }, T0);
  const p = await ctx.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.clock.install({ time: T0 + 4 * 3600e3 });
  await p.goto(BASE + "index.html#registro"); await p.clock.runFor(2500);
  await p.evaluate(() => { document.getElementById("rg-pdfc").open = true; });
  const [d] = await Promise.all([p.waitForEvent("download"), p.click("#rg-pdf")]);
  const f = path.join(os.tmpdir(), "rg-pdf-ruta.pdf"); await d.saveAs(f); const txt = fs.readFileSync(f, "latin1");
  ok((txt.match(/4\.4 4\.4 re f/g) || []).length >= 20, "los puntos sueltos se dibujan");
  ok(/\[3 3\] 0 d/.test(txt), "los ratos sin datos salen con línea discontinua");
  ok(/\(1\) Tj/.test(txt) && /\(S\) Tj/.test(txt) && /\(L\) Tj/.test(txt), "salida S, llegada L y el descanso numerado");
  ok(!errs.length, "sin errores: " + errs.join(" | "));
  await b.close(); console.log(mal ? "MAL: " + mal : "TODO BIEN"); process.exit(mal ? 1 : 0);
})();
