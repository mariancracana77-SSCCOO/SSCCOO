// Prueba de «Que no se pierda nada» del Registro del conductor (v264). Con el servidor en el 8765: NODE_PATH=$(npm root -g) node pruebas/registro-copia.cjs
const { chromium } = require("playwright"); const fs = require("fs");
const MOCK = fs.readFileSync(require("path").join(__dirname, "mock-supabase.js"), "utf8"); const OUT = process.argv[2] || require("os").tmpdir() + "/";
let mal = 0; const ok = (c, t) => { if (!c) { mal++; console.log("FALLA:", t); } else console.log("bien:", t); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: "block", permissions: ["geolocation"], geolocation: { latitude: 41.98, longitude: 2.82, accuracy: 10 }, acceptDownloads: true });
  await ctx.addInitScript(() => { try { localStorage.setItem("ccoo-registro-modo", "todo"); } catch (_) { /* nada */ } }); // v269: estas pruebas miran «Ver todo»
  await ctx.route("**/lib/supabase.js*", r => r.fulfill({ contentType: "application/javascript", body: MOCK }));
  await ctx.route("https://tile.openstreetmap.org/**", r => r.abort());
  await ctx.addInitScript(() => { addEventListener("DOMContentLoaded", () => document.querySelectorAll("#v-registro details").forEach(d => { d.open = true; })); if (localStorage.getItem("ccoo-bienvenida")) return; localStorage.setItem("ccoo-bienvenida", "1"); localStorage.setItem("ccoo-aviso-privacidad", "1"); localStorage.setItem("ccoo-registro-ruta", JSON.stringify({ on: true })); });
  const p = await ctx.newPage();
  p.on("pageerror", e => errs.push("pageerror " + e.message)); p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED/.test(m.text())) errs.push(m.text()); });
  const URL = "http://localhost:8765/index.html#registro";
  const abre = async () => { if (p.url() === URL) await p.reload({ waitUntil: "load" }); else await p.goto(URL, { waitUntil: "load" }); await p.waitForTimeout(1800); await p.addStyleTag({ content: "#bienvenida,.aviso-privacidad,.banda-instalar{display:none!important}" }); };
  const t = async s => (await p.textContent(s)).replace(/\s+/g, " ").trim();
  // Lee las dos bases de IndexedDB y localStorage
  const mira = () => p.evaluate(async () => {
    const op = (n) => new Promise(r => { const q = indexedDB.open(n); q.onsuccess = () => r(q.result); });
    const all = (db, s) => new Promise(r => { const q = db.transaction(s).objectStore(s).getAll(); q.onsuccess = () => r(q.result); });
    const cp = await op("ccoo-registro-copia"), ru = await op("ccoo-ruta");
    const kv = await new Promise(r => { const q = cp.transaction("kv").objectStore("kv").get("ccoo-registro"); q.onsuccess = () => r(q.result); });
    const o = { ls: JSON.parse(localStorage.getItem("ccoo-registro") || "null"), copia: kv ? JSON.parse(kv.texto) : null, puntos: (await all(ru, "p")).length, puntosCopia: (await all(cp, "p")).length };
    cp.close(); ru.close(); return o;
  });
  await abre();
  ok(await p.isVisible("#rg-guarda"), "sale el panel «Que no se pierda nada»");
  // 1) Al momento
  await p.click('[data-k="c"]'); await p.waitForTimeout(150);
  let m = await mira();
  ok(m.ls && m.ls.log.length === 1 && m.copia && m.copia.log.length === 1 && m.copia.seq === m.ls.seq, "Conducción se guarda al momento en el móvil y en la segunda copia (mismo número de cambios)");
  for (let i = 1; i <= 4; i++) { await ctx.setGeolocation({ latitude: 41.98 + i * 0.003, longitude: 2.82 + i * 0.002, accuracy: 12 }); await p.waitForTimeout(250); }
  m = await mira();
  ok(m.puntos >= 3 && m.puntos === m.puntosCopia, `cada punto va al momento a las dos (${m.puntos} y ${m.puntosCopia})`);
  console.log("estado:", await t("#rg-guarda-estado"));
  // 2) Se borra el sitio de siempre (actividades y puntos): al abrir se recupera y se avisa
  const antes = m;
  await p.evaluate(async () => { localStorage.removeItem("ccoo-registro"); await new Promise(r => { const q = indexedDB.open("ccoo-ruta"); q.onsuccess = () => { const tx = q.result.transaction("p", "readwrite"); tx.objectStore("p").clear(); tx.oncomplete = () => { q.result.close(); r(); }; }; }); });
  await abre(); await p.waitForTimeout(800);
  m = await mira();
  ok(m.ls && m.ls.log.length === antes.ls.log.length && m.puntos >= antes.puntos, "lo borrado se recupera de la segunda copia");
  const al = await t("#rg-alerta");
  ok(/Faltaban datos/.test(al) && /actividades/.test(al) && /puntos de la ruta/.test(al), "y avisa arriba: " + al.slice(0, 160));
  ok(/Conducción/.test(await t("#rg-que")), "la pantalla enseña la conducción recuperada");
  await p.screenshot({ path: OUT + "copia-recuperado.png" });
  await p.click("[data-alerta-ok]"); ok(!(await p.isVisible("#rg-alerta")), "«Entendido» quita el aviso");
  // 3) La grabación se paró (web cerrada 20 min): aviso con el hueco y sigue sola
  await p.evaluate(() => localStorage.setItem("ccoo-registro-graba", JSON.stringify({ on: true, ult: Date.now() - 20 * 60000, manual: false })));
  await abre();
  const al2 = await t("#rg-alerta");
  ok(/dejó de apuntarse/.test(al2) && /Ya se vuelve a apuntar/.test(al2), "aviso del hueco al volver: " + al2.slice(0, 200));
  await ctx.setGeolocation({ latitude: 42.1, longitude: 2.9, accuracy: 9 }); await p.waitForTimeout(600);
  ok(/Grabando/.test(await t("#rg-ruta-estado")), "y sigue grabando sola");
  await p.screenshot({ path: OUT + "copia-hueco.png" });
  // Con la jornada empezada a mano (sin conducir), también sigue sola
  await p.click('[data-k="o"]'); await p.waitForTimeout(200);
  await p.evaluate(() => localStorage.setItem("ccoo-registro-graba", JSON.stringify({ on: true, ult: Date.now() - 10 * 60000, manual: true })));
  await abre();
  ok(/Grabando|Buscando/.test(await t("#rg-ruta-estado")) && /dejó de apuntarse/.test(await t("#rg-alerta")), "jornada empezada a mano: aviso y sigue grabando");
  // 4) Copia en archivo y recuperarla en un móvil vacío
  await p.evaluate(() => document.getElementById("rg-guarda").scrollIntoView());
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#rg-archivo")]);
  const ruta = OUT + "copia.json"; await dl.saveAs(ruta);
  const js = JSON.parse(fs.readFileSync(ruta, "utf8"));
  ok(js.app === "ccoo-registro-copia" && js.puntos.length >= 3 && JSON.parse(js.ls["ccoo-registro"]).log.length >= 2, `archivo ${dl.suggestedFilename()} con ${js.puntos.length} puntos`);
  ok(/Última copia en archivo/.test(await t("#rg-guarda-estado")), "apunta cuándo fue la última copia");
  await p.screenshot({ path: OUT + "copia-panel.png" });
  const total = (await mira());
  await p.evaluate(async () => { localStorage.clear(); localStorage.setItem("ccoo-bienvenida", "1"); for (const n of ["ccoo-ruta", "ccoo-registro-copia"]) await new Promise(r => { const q = indexedDB.deleteDatabase(n); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
  await abre();
  m = await mira(); ok(!m.ls || !m.ls.log.length, "móvil vacío (como si se hubieran borrado los datos)");
  await p.setInputFiles("#rg-trae-in", ruta); await p.waitForTimeout(1200);
  console.log("msg:", await t("#rg-guarda-msg"));
  m = await mira();
  ok(m.ls.log.length === total.ls.log.length && m.puntos === total.puntos && m.puntosCopia === total.puntos, "recuperado del archivo: todo (actividades y puntos, también en la copia)");
  await p.setInputFiles("#rg-trae-in", ruta); await p.waitForTimeout(800);
  ok(/0 actividades, 0 marcas y 0 puntos/.test(await t("#rg-guarda-msg")), "recuperar otra vez no duplica nada");
  // 5) Una versión vieja guardó sin el número de cambios: se juntan, no se pierde nada
  await p.evaluate(() => { const g = JSON.parse(localStorage.getItem("ccoo-registro")); g.log.push({ k: "r", s: Date.now() - 1000 }); delete g.seq; localStorage.setItem("ccoo-registro", JSON.stringify(g)); });
  const n0 = (await mira()).ls.log.length;
  await abre(); await p.waitForTimeout(600);
  m = await mira();
  ok(m.ls.log.length === n0 && m.copia.log.length === n0 && m.ls.seq > 0, "versión vieja sin número de cambios: no se pierde lo nuevo y la copia se pone al día");
  // 6) Borrar la ruta borra también la segunda copia (no vuelve a salir)
  await p.evaluate(() => document.getElementById("rg-ruta-borra").click()); await p.click("#rg-ruta-si-borra"); await p.waitForTimeout(500);
  await abre(); await p.waitForTimeout(600); m = await mira();
  ok(m.puntos === 0 && m.puntosCopia === 0, "«Borrar toda la ruta» borra las dos y no vuelve");
  // Oscuro
  await p.emulateMedia({ colorScheme: "dark" }); await p.evaluate(() => document.getElementById("rg-guarda").scrollIntoView()); await p.waitForTimeout(300);
  await p.screenshot({ path: OUT + "copia-oscuro.png" });
  ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), "sin scroll lateral");
  ok(!errs.length, "sin errores de consola: " + JSON.stringify(errs.slice(0, 5)));
  await b.close();
  console.log(mal ? mal + " FALLAN" : "TODO BIEN"); process.exit(mal ? 1 : 0);
})();
