// Prueba de lo del mapa del Registro del conductor (v267, Lorena 3/12/2026): salida y destino como un GPS, «Descanso» y
// «Seguir» dentro del mapa, y «Guardar la ruta» con tres opciones (para siempre, 7 días, no guardar con dos preguntas).
// Uso: NODE_PATH=$(npm root -g) node pruebas/registro-mapa.cjs [carpeta para las capturas]   (servidor en :8765)
const { chromium } = require("playwright"); const fs = require("fs");
const MOCK = fs.readFileSync(__dirname + "/mock-supabase.js", "utf8"); const OUT = process.argv[2] || require("os").tmpdir() + "/";
let mal = 0; const ok = (c, t) => { if (!c) { mal++; console.log("FALLA:", t); } else console.log("bien:", t); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [nom, vp, oscuro] of [["movil", { width: 360, height: 780 }, false], ["estrecho", { width: 320, height: 700 }, true], ["pc", { width: 1280, height: 860 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, serviceWorkers: "block", colorScheme: oscuro ? "dark" : "light", permissions: ["geolocation"], geolocation: { latitude: 41.98, longitude: 2.82, accuracy: 10 } });
    await ctx.route("**/lib/supabase.js*", r => r.fulfill({ contentType: "application/javascript", body: MOCK }));
    await ctx.route("https://tile.openstreetmap.org/**", r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem("ccoo-bienvenida", "1"); localStorage.setItem("ccoo-aviso-privacidad", "1"); });
    const p = await ctx.newPage();
    p.on("pageerror", e => errs.push(nom + " pageerror " + e.message)); p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(nom + " " + m.text()); });
    await p.clock.install({ time: new Date("2026-12-03T07:00:00") });
    await p.goto("http://localhost:8765/index.html#registro", { waitUntil: "load" }); await p.clock.runFor(1500);
    await p.addStyleTag({ content: "#bienvenida,.aviso-privacidad,.banda-instalar{display:none!important}" });
    const t = (s) => p.textContent(s);
    const viaje = () => p.evaluate(() => JSON.parse(localStorage.getItem("ccoo-registro-viaje") || "{}"));
    // Orden: salida y destino, el mapa, los mandos
    ok(await p.evaluate(() => { const y = (s) => document.querySelector(s).getBoundingClientRect().top; return y("#rg-botones") < y("#rg-viaje") && y("#rg-viaje") < y("#rg-mapa-sitio") && y("#rg-mapa-sitio") <= y("#rg-auto-btn"); }), nom + ": salida y destino, luego el mapa y luego los mandos");
    ok(!(await p.isVisible("#rg-auto-desc")) && await p.isVisible("#rg-auto-guarda") && /Empezar la jornada/.test(await t("#rg-auto-btn")), nom + ": apagado: «Empezar la jornada» y «Guardar la ruta»; «Descanso» no sale hasta empezar");
    // Salida escrita y con «Mi ubicación»
    await p.fill("#rg-v-ini", "Nave de <Girona>"); await p.press("#rg-v-ini", "Tab");
    ok((await viaje()).ini && (await viaje()).ini.nom === "Nave de Girona" && /Salida apuntada/.test(await t("#rg-v-msg")), nom + ": salida escrita (sin < >)");
    await p.click('#rg-viaje [data-v="yo"][data-p="ini"]'); for (let i = 0; i < 10 && !((await viaje()).ini || {}).la; i++) { await p.clock.runFor(300); await p.waitForTimeout(80); }
    let v = await viaje();
    ok(v.ini && Math.abs(v.ini.la - 41.98) < 1e-6 && v.ini.nom === "Nave de Girona" && /Puesto en el mapa/.test(await t("#rg-v-ini-d")), nom + ": «Mi ubicación» pone la salida y deja el nombre");
    // Destino tocando el mapa
    await p.click('#rg-viaje [data-v="toca"][data-p="fin"]');
    for (let i = 0; i < 25 && !(await p.$(".rg-mapa.leaflet-container")); i++) { await p.clock.runFor(300); await p.waitForTimeout(100); }
    await p.clock.runFor(500);
    ok(await p.getAttribute('#rg-viaje [data-v="toca"][data-p="fin"]', "aria-pressed") === "true" && await p.evaluate(() => document.querySelector(".rg-mapa-capa").classList.contains("rg-tocando")), nom + ": «Tocar en el mapa» abre el mapa y lo marca");
    await p.waitForTimeout(600); await p.locator(".rg-mapa").scrollIntoViewIfNeeded(); await p.clock.runFor(300); await p.waitForTimeout(300);
    const caja = await p.locator(".rg-mapa").boundingBox();
    await p.mouse.click(caja.x + caja.width * 0.3, caja.y + caja.height * 0.4); await p.clock.runFor(300);
    v = await viaje();
    ok(v.fin && isFinite(v.fin.la) && /Destino puesto/.test(await t("#rg-v-msg")) && await p.getAttribute('#rg-viaje [data-v="toca"][data-p="fin"]', "aria-pressed") === "false", nom + ": al tocar el mapa se pone el destino");
    ok(await p.$$eval(".rg-vm", l => l.length) === 2 && /En línea recta/.test(await t("#rg-v-km")), nom + ": salen la salida y el destino en el mapa y los km en línea recta");
    ok(await p.isVisible(".rg-mapa-capa .leaflet-interactive"), nom + ": se ve tu ubicación o la raya en el mapa");
    await p.click('#rg-viaje [data-v="quita"][data-p="fin"]'); await p.clock.runFor(200);
    ok(!(await viaje()).fin && await p.$$eval(".rg-vm", l => l.length) === 1, nom + ": «Quitar» quita el destino");
    // Empezar, Descanso, Seguir
    await p.click("#rg-auto-btn"); await p.clock.runFor(1200);
    ok(await p.isVisible("#rg-auto-desc") && /Terminar la jornada/.test(await t("#rg-auto-btn")) && /Grabando|Buscando/.test(await t("#rg-ruta-estado")), nom + ": al empezar sale «Descanso» y se graba la ruta");
    const pos = (vv) => p.evaluate((vv) => { const t = Date.now(); dispatchEvent(new CustomEvent("rg-pos", { detail: { t, la: 41.98 + t / 1e10, lo: 2.82, ac: 10, v: vv } })); }, vv);
    for (let i = 0; i < 9; i++) { await pos(20); await p.clock.runFor(10000); }
    let st = await p.evaluate(() => window.RegistroAuto.estado());
    ok(st.log[st.log.length - 1].k === "c", nom + ": conduciendo");
    await p.click("#rg-auto-desc"); await p.clock.runFor(1200);
    st = await p.evaluate(() => window.RegistroAuto.estado());
    ok(st.pausa === true && st.log[st.log.length - 1].k === "r" && st.marcas.some(m => m.que === "descanso") && /Seguir/.test(await t("#rg-auto-desc")) && /descanso/i.test(await t("#rg-auto-estado")), nom + ": «Descanso» apunta descanso y deja «Seguir»");
    ok(!/Grabando|Buscando/.test(await t("#rg-ruta-estado")), nom + ": en descanso la ruta se para: " + (await t("#rg-ruta-estado")).slice(0, 40));
    for (let i = 0; i < 9; i++) { await pos(20); await p.clock.runFor(10000); }
    st = await p.evaluate(() => window.RegistroAuto.estado());
    ok(st.log[st.log.length - 1].k === "r", nom + ": en descanso, aunque se mueva, sigue siendo descanso");
    ok(!(await p.isVisible("#rg-alertas .rg-al, #rg-alerta:not([hidden])")) || !/dejó de apuntarse/.test(await p.textContent("body")), nom + ": sin aviso de cierre brusco");
    await p.click("#rg-auto-desc"); await p.clock.runFor(1200);
    for (let i = 0; i < 9; i++) { await pos(20); await p.clock.runFor(10000); }
    st = await p.evaluate(() => window.RegistroAuto.estado());
    ok(st.pausa === false && st.log[st.log.length - 1].k === "c" && /Grabando|Buscando/.test(await t("#rg-ruta-estado")), nom + ": «Seguir» vuelve a grabar y apunta conducción al moverse");
    // Guardar: 7 días, y «No guardar» con dos preguntas
    const puntosHoy = () => p.evaluate(() => new Promise(r => { const q = indexedDB.open("ccoo-ruta"); q.onsuccess = () => { const g = q.result.transaction("p").objectStore("p").count(); g.onsuccess = () => r(g.result); }; }));
    const antes = await puntosHoy();
    ok(antes > 0, nom + ": hay puntos de la ruta: " + antes);
    await p.click("#rg-auto-guarda"); await p.clock.runFor(200);
    ok(await p.isVisible("#rg-g-pide") && /ruta de hoy/.test(await t("#rg-g-estado")), nom + ": «Guardar la ruta» pregunta cómo");
    await p.locator("#rg-auto").evaluate(e => e.scrollIntoView({ block: "end" }));
    await p.locator("#rg-ruta").screenshot({ path: OUT + "mapa-" + nom + ".png" }).catch(() => {});
    await p.click('#rg-g-pide [data-g="temp"]'); await p.clock.runFor(200);
    const gd = await p.evaluate(() => JSON.parse(localStorage.getItem("ccoo-registro-ruta-guarda") || "{}"));
    const k0 = Object.keys(gd)[0];
    ok(gd[k0] && gd[k0].m === "temp" && gd[k0].h - +k0 >= 6.9 * 864e5 && /Guardada hasta el 10\/12/.test(await t("#rg-g-msg")), nom + ": «7 días» se apunta hasta el 10/12");
    await p.click("#rg-auto-guarda"); await p.click('#rg-g-pide [data-g="no"]');
    ok(await p.isVisible("#rg-g-no1") && !(await p.isVisible("#rg-g-pide")), nom + ": «No guardar» pregunta una vez");
    await p.click("#rg-g-si1");
    ok(await p.isVisible("#rg-g-no2") && /Última pregunta/.test(await t("#rg-g-no2")), nom + ": y otra vez");
    await p.click("#rg-g-no-2"); await p.clock.runFor(300);
    ok(await puntosHoy() === antes && /No se ha borrado nada/.test(await t("#rg-g-msg")), nom + ": decir que no a la segunda no borra nada");
    const escrito = await p.evaluate(() => localStorage.getItem("ccoo-registro"));
    const autoLog = (await p.evaluate(() => window.RegistroAuto.estado())).log.length;
    await p.click("#rg-auto-guarda"); await p.click('#rg-g-pide [data-g="no"]'); await p.click("#rg-g-si1"); await p.click("#rg-g-si2");
    for (let i = 0; i < 10 && await puntosHoy() > 0; i++) { await p.clock.runFor(200); await p.waitForTimeout(80); }
    await p.clock.runFor(300);
    const copia = await p.evaluate(() => new Promise(r => { const q = indexedDB.open("ccoo-registro-copia"); q.onsuccess = () => { const g = q.result.transaction("p").objectStore("p").count(); g.onsuccess = () => r(g.result); }; }));
    ok(await puntosHoy() === 0 && copia === 0 && /Ruta borrada/.test(await t("#rg-g-msg")), nom + ": con las dos preguntas, se borra la ruta (y su copia)");
    ok(await p.evaluate(() => localStorage.getItem("ccoo-registro")) === escrito && (await p.evaluate(() => window.RegistroAuto.estado())).log.length === autoLog, nom + ": lo escrito y el registro automático no se tocan");
    // Sin scroll lateral
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), nom + ": sin scroll lateral");
    // Las de 7 días se borran solas al pasar el plazo (y la salida se queda al volver a abrir)
    await p.evaluate(() => new Promise(r => {
      const ayer = new Date(); ayer.setHours(0, 0, 0, 0); const a = ayer.getTime() - 864e5;
      localStorage.setItem("ccoo-registro-ruta-guarda", JSON.stringify({ [a]: { m: "temp", h: Date.now() - 1000 } }));
      const pon = (base, k, fin) => { const q = indexedDB.open(base); q.onsuccess = () => { const tx = q.result.transaction("p", "readwrite"); tx.objectStore("p").put({ t: a + 3600000, la: 41.9, lo: 2.8, ac: 10, n: 1 }); tx.oncomplete = fin; }; };
      pon("ccoo-ruta", "p", () => pon("ccoo-registro-copia", "p", r));
    }));
    await p.click("#rg-auto-btn"); await p.click("#rg-auto-si-fin"); await p.clock.runFor(500);
    await p.reload({ waitUntil: "load" }); await p.clock.runFor(1500);
    ok((await viaje()).ini && (await p.inputValue("#rg-v-ini")) === "Nave de Girona", nom + ": al volver a abrir, la salida sigue ahí");
    for (let i = 0; i < 12; i++) { await p.clock.runFor(1000); await p.waitForTimeout(60); }
    const quedan = await p.evaluate(() => new Promise(r => { const q = indexedDB.open("ccoo-ruta"); q.onsuccess = () => { const g = q.result.transaction("p").objectStore("p").count(); g.onsuccess = () => r(g.result); }; }));
    ok(quedan === 0 && Object.keys(await p.evaluate(() => JSON.parse(localStorage.getItem("ccoo-registro-ruta-guarda") || "{}"))).length === 0, nom + ": la ruta de 7 días ya pasados se borra sola");
    await ctx.close();
  }
  ok(!errs.length, "sin errores de consola: " + errs.slice(0, 5).join(" | "));
  await b.close();
  console.log(mal ? "HAY FALLOS: " + mal : "TODO BIEN");
  process.exit(mal ? 1 : 0);
})();
