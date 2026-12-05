// Prueba del «Modo ruta» con el mapa y el «Modo automático» del Registro del conductor (v265, Lorena 3/12/2026).
// Uso: NODE_PATH=$(npm root -g) node pruebas/registro-auto.cjs [carpeta para las capturas]
const { chromium } = require("playwright"); const fs = require("fs");
const MOCK = fs.readFileSync(__dirname + "/mock-supabase.js", "utf8"); const OUT = process.argv[2] || require("os").tmpdir() + "/";
let mal = 0; const ok = (c, t) => { if (!c) { mal++; console.log("FALLA:", t); } else console.log("bien:", t); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [nom, vp, oscuro] of [["movil", { width: 360, height: 780 }, false], ["oscuro", { width: 360, height: 780 }, true], ["pc", { width: 1280, height: 860 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, serviceWorkers: "block", colorScheme: oscuro ? "dark" : "light", permissions: ["geolocation"], geolocation: { latitude: 41.98, longitude: 2.82, accuracy: 10 } });
    await ctx.addInitScript(() => { try { localStorage.setItem("ccoo-registro-modo", "todo"); } catch (_) { /* nada */ } }); // v269: estas pruebas miran «Ver todo»
    await ctx.route("**/lib/supabase.js*", r => r.fulfill({ contentType: "application/javascript", body: MOCK }));
    await ctx.route("https://tile.openstreetmap.org/**", r => r.abort());
    await ctx.addInitScript(() => { addEventListener("DOMContentLoaded", () => document.querySelectorAll("#v-registro details").forEach(d => { d.open = true; })); localStorage.setItem("ccoo-bienvenida", "1"); localStorage.setItem("ccoo-aviso-privacidad", "1"); });
    const p = await ctx.newPage();
    p.on("pageerror", e => errs.push(nom + " pageerror " + e.message)); p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(nom + " " + m.text()); });
    await p.clock.install({ time: new Date("2026-12-03T07:00:00") });
    await p.goto("http://localhost:8765/index.html#registro", { waitUntil: "load" }); await p.clock.runFor(1500);
    await p.addStyleTag({ content: "#bienvenida,.aviso-privacidad,.banda-instalar{display:none!important}" });
    // Orden: lo escrito arriba, después el modo ruta con el mapa y el botón
    const orden = await p.evaluate(() => { const y = (s) => document.querySelector(s).getBoundingClientRect().top; return y("#rg-botones") < y("#rg-ruta") && y("#rg-mapa-sitio") <= y("#rg-auto-btn") && y("#rg-auto-btn") < y("#rg-ruta-onoff"); });
    ok(orden && await p.isVisible("[data-k='c']") && await p.isVisible("#rg-marcas"), nom + ": arriba lo escrito; abajo el modo ruta con el mapa y el botón");
    ok(!(await p.isVisible("#rg-auto")) && !(await p.$("#rg-modo-auto")), nom + ": sin pestañas; el registro automático no sale hasta encenderlo");
    await p.evaluate(() => document.getElementById("rg-mapa-sitio").scrollIntoView());
    for (let i = 0; i < 20 && !(await p.$(".rg-mapa.leaflet-container")); i++) { await p.clock.runFor(300); await p.waitForTimeout(100); }
    const box = await p.evaluate(() => { const c = document.querySelector(".rg-mapa-capa"); if (!c) return null; const r = c.getBoundingClientRect(); return { pos: getComputedStyle(c).position, h: r.height, leaflet: !!document.querySelector(".rg-mapa.leaflet-container"), x: getComputedStyle(c.querySelector(".rg-mapa-x")).display }; });
    ok(box && box.pos === "relative" && box.h >= 330 && box.leaflet && box.x === "none", nom + ": el mapa se carga solo al llegar, dentro de la página, sin X: " + JSON.stringify(box));
    await p.click("[data-m=grande]"); await p.clock.runFor(400);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector(".rg-mapa-capa")).position) === "fixed" && await p.isVisible(".rg-mapa-x"), nom + ": «Ver en grande» a pantalla completa con X");
    await p.click(".rg-mapa-x"); await p.clock.runFor(300);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector(".rg-mapa-capa")).position) === "relative" && await p.isVisible(".rg-mapa-capa"), nom + ": la X vuelve al mapa de la página (no lo quita)");
    // Encender el modo automático
    await p.click("#rg-auto-btn"); await p.clock.runFor(1200);
    ok(await p.isVisible("#rg-auto") && await p.getAttribute("#rg-auto-btn", "aria-pressed") === "true" && /terminar/i.test(await p.textContent("#rg-auto-btn")), nom + ": encendido: sale el registro automático y el botón dice terminar");
    ok(/Grabando|Buscando/.test(await p.textContent("#rg-ruta-estado")), nom + ": la ruta del mapa se apunta: " + (await p.textContent("#rg-ruta-estado")).slice(0, 50));
    const pos = (v) => p.evaluate((v) => { const t = Date.now(); dispatchEvent(new CustomEvent("rg-pos", { detail: { t, la: 41.98 + t / 1e10, lo: 2.82, ac: 10, v } })); }, v);
    // 30 s parado, luego 90 s a 20 m/s (72 km/h): conducción desde que empezó a moverse
    for (let i = 0; i < 3; i++) { await pos(0); await p.clock.runFor(10000); }
    const t0 = await p.evaluate(() => Date.now());
    for (let i = 0; i < 9; i++) { await pos(20); await p.clock.runFor(10000); }
    let st = await p.evaluate(() => window.RegistroAuto.estado());
    ok(st.log.length === 2 && st.log[0].k === "r" && st.log[1].k === "c" && Math.abs(st.log[1].s - t0) < 1000, nom + ": apunta Conducción a la hora en que empezó a moverse");
    // Elige «Otros trabajos» al parar; 3 min parado
    await p.selectOption("#rg-auto-parado", "o");
    const t1 = await p.evaluate(() => Date.now());
    for (let i = 0; i < 18; i++) { await pos(0); await p.clock.runFor(10000); }
    st = await p.evaluate(() => window.RegistroAuto.estado());
    ok(st.log.length === 3 && st.log[2].k === "o" && Math.abs(st.log[2].s - t1) < 1000 && st.parado === "o", nom + ": al parar 2 min apunta lo elegido (Otros trabajos) desde que se paró");
    await pos(3); await p.clock.runFor(1000); await pos(0); // ir despacio (maniobra) no cambia nada
    st = await p.evaluate(() => window.RegistroAuto.estado());
    ok(st.log.length === 3, nom + ": una maniobra lenta no apunta conducción");
    await p.clock.runFor(1200);
    ok(await p.$$eval("#rg-auto-lista li", l => l.length) === 3 && /Conducción/.test(await p.textContent("#rg-auto-cifras")) && await p.$$eval("#rg-auto-avisos .rg-al", l => l.length) >= 1, nom + ": recuadro como el de arriba: lista, cifras y avisos");
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem("ccoo-registro") || '{"log":[]}').log.length) === 0, nom + ": lo escrito de arriba no se toca");
    await p.evaluate(() => document.getElementById("rg-auto").scrollIntoView()); await p.clock.runFor(1200);
    await p.screenshot({ path: OUT + "auto-" + nom + ".png" });
    await p.addStyleTag({ content: ".cabecera,header,.barra-abajo,.zc-nav,#arriba,.subir{visibility:hidden!important}" }).catch(() => {});
    await p.evaluate(() => document.activeElement && document.activeElement.blur());
    await p.locator("#rg-ruta").screenshot({ path: OUT + "ruta-" + nom + ".png" });
    await p.addStyleTag({ content: ".cabecera,header,.barra-abajo,.zc-nav,#arriba,.subir{visibility:visible!important}" }).catch(() => {});
    // Pasarlo arriba
    await p.click("#rg-auto-pasa"); await p.clock.runFor(500);
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem("ccoo-registro")).log.length) === 3 && /3 apuntes/.test(await p.textContent("#rg-auto-msg")), nom + ": «Pasarlo a lo escrito de arriba» añade los 3");
    await p.click("#rg-auto-pasa"); await p.clock.runFor(300);
    ok(/Ya estaba todo/.test(await p.textContent("#rg-auto-msg")), nom + ": pasarlo dos veces no duplica");
    // Segunda copia
    const copia = await p.evaluate(() => new Promise(ok => { const r = indexedDB.open("ccoo-registro-copia"); r.onsuccess = () => { const q = r.result.transaction("kv").objectStore("kv").get("ccoo-registro-auto"); q.onsuccess = () => ok(q.result && JSON.parse(q.result.texto).log.length); q.onerror = () => ok(-1); }; r.onerror = () => ok(-2); }));
    ok(copia === 3, nom + ": el registro automático tiene segunda copia");
    // Terminar la jornada
    await p.click("#rg-auto-btn"); await p.clock.runFor(200);
    ok(await p.isVisible("#rg-auto-pide-fin"), nom + ": pregunta antes de terminar");
    await p.click("#rg-auto-si-fin"); await p.clock.runFor(1200);
    st = await p.evaluate(() => window.RegistroAuto.estado());
    ok(!st.on && st.log[st.log.length - 1].k === "r" && st.marcas.length === 2 && await p.isVisible("#rg-auto"), nom + ": terminar apunta descanso, se queda lo apuntado");
    ok(!/Grabando/.test(await p.textContent("#rg-ruta-estado")), nom + ": al terminar deja de apuntar la ruta (no conduce)");
    // Borrar con pregunta
    await p.click("#rg-auto-borra"); await p.click("#rg-auto-si-borra"); await p.clock.runFor(300);
    ok(!(await p.isVisible("#rg-auto")) && await p.evaluate(() => JSON.parse(localStorage.getItem("ccoo-registro")).log.length) === 3, nom + ": borrar lo automático no toca lo de arriba");
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), nom + ": sin scroll lateral");
    // El botón «Ver la ruta de hoy en el mapa» lleva al mapa
    await p.evaluate(() => scrollTo(0, 0)); await p.click("#rg-ruta-mapa"); await p.clock.runFor(1500); await p.waitForTimeout(1200);
    ok(await p.evaluate(() => { const r = document.getElementById("rg-mapa-sitio").getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), nom + ": «Ver la ruta de hoy en el mapa» lleva al mapa");
    await ctx.close();
  }
  ok(!errs.length, "sin errores: " + JSON.stringify(errs.slice(0, 4)));
  await b.close(); console.log(mal ? mal + " FALLAN" : "TODO BIEN");
})();
