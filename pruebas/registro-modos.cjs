// Prueba de «Modo automático» y «Modo mapa» del Registro del conductor (v265). Uso: NODE_PATH=$(npm root -g) node pruebas/registro-modos.cjs [carpeta]
const { chromium } = require("playwright"); const fs = require("fs");
const MOCK = fs.readFileSync("/home/user/SSCCOO/pruebas/mock-supabase.js", "utf8"); const OUT = process.argv[2] || require("os").tmpdir() + "/";
let mal = 0; const ok = (c, t) => { if (!c) { mal++; console.log("FALLA:", t); } else console.log("bien:", t); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const [nom, vp, oscuro] of [["movil", { width: 360, height: 780 }, false], ["oscuro", { width: 360, height: 780 }, true], ["pc", { width: 1280, height: 860 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, serviceWorkers: "block", colorScheme: oscuro ? "dark" : "light", permissions: ["geolocation"], geolocation: { latitude: 41.98, longitude: 2.82, accuracy: 10 } });
    await ctx.route("**/lib/supabase.js*", r => r.fulfill({ contentType: "application/javascript", body: MOCK }));
    await ctx.route("https://tile.openstreetmap.org/**", r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem("ccoo-bienvenida", "1"); localStorage.setItem("ccoo-aviso-privacidad", "1"); if (!localStorage.getItem("ccoo-registro-ruta")) localStorage.setItem("ccoo-registro-ruta", JSON.stringify({ on: true })); });
    const p = await ctx.newPage();
    p.on("pageerror", e => errs.push(nom + " pageerror " + e.message)); p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(nom + " " + m.text()); });
    await p.goto("http://localhost:8765/index.html#registro", { waitUntil: "load" }); await p.waitForTimeout(1500);
    await p.addStyleTag({ content: "#bienvenida,.aviso-privacidad,.banda-instalar{display:none!important}" });
    ok(await p.isVisible("#rg-marcas") && await p.isVisible("#rg-acts, .rg-botones, [data-k='c']"), nom + ": arriba lo escrito, igual");
    ok(await p.getAttribute("#rg-modo-auto", "aria-pressed") === "true" && await p.isVisible("#rg-ruta-onoff") && !(await p.isVisible("#rg-mapa-sitio")), nom + ": empieza en modo automático");
    await p.click('[data-k="c"]'); await p.waitForTimeout(600);
    await p.evaluate(() => scrollTo(0, document.getElementById("rg-ruta").getBoundingClientRect().top + scrollY - 150));
    await p.screenshot({ path: OUT + "modos-auto-" + nom + ".png" });
    await p.click("#rg-modo-mapa"); await p.waitForTimeout(1500);
    const box = await p.evaluate(() => { const c = document.querySelector(".rg-mapa-capa"); const r = c.getBoundingClientRect(); return { pos: getComputedStyle(c).position, h: r.height, w: r.width, dentro: !!c.closest("#rg-ruta"), leaflet: !!document.querySelector(".rg-mapa.leaflet-container"), lineas: document.querySelectorAll(".rg-mapa .leaflet-interactive").length }; });
    console.log(nom, JSON.stringify(box));
    ok(box.dentro && box.pos === "relative" && box.h >= 330 && box.leaflet && !(await p.isVisible("#rg-ruta-onoff")), nom + ": modo mapa: mapa dentro del apartado, no en otra pantalla");
    ok(await p.isVisible("#rg-marcas"), nom + ": lo escrito sigue arriba con el mapa abierto");
    await p.evaluate(() => scrollTo(0, document.getElementById("rg-ruta").getBoundingClientRect().top + scrollY - 150)); await p.waitForTimeout(300);
    await p.screenshot({ path: OUT + "modos-mapa-" + nom + ".png" });
    await p.click("[data-m=grande]"); await p.waitForTimeout(400);
    const g = await p.evaluate(() => { const c = document.querySelector(".rg-mapa-capa"); return { pos: getComputedStyle(c).position, h: c.getBoundingClientRect().height, dlg: c.getAttribute("role") }; });
    ok(g.pos === "fixed" && g.h >= 700 && g.dlg === "dialog", nom + ": «Ver en grande» a pantalla completa");
    await p.keyboard.press("Escape"); await p.waitForTimeout(300);
    ok(await p.evaluate(() => getComputedStyle(document.querySelector(".rg-mapa-capa")).position) === "relative" && await p.isVisible("#rg-mapa-sitio"), nom + ": cerrar lo grande vuelve al mapa de la página");
    await p.click("#rg-modo-auto"); await p.waitForTimeout(300);
    ok(!(await p.isVisible("#rg-mapa-sitio")) && await p.isVisible("#rg-ruta-onoff") && /Grabando|Buscando|Apuntando/.test(await p.textContent("#rg-ruta-estado")), nom + ": vuelta a modo automático y la ruta sigue: " + (await p.textContent("#rg-ruta-estado")).slice(0, 60));
    await p.click("#rg-ruta-mapa"); await p.waitForTimeout(500);
    ok(await p.isVisible("#rg-mapa-sitio") && await p.getAttribute("#rg-modo-mapa", "aria-pressed") === "true", nom + ": «Ver la ruta de hoy en el mapa» pasa a modo mapa");
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), nom + ": sin scroll lateral");
    await ctx.close();
  }
  ok(!errs.length, "sin errores: " + JSON.stringify(errs.slice(0, 4)));
  await b.close(); console.log(mal ? mal + " FALLAN" : "TODO BIEN");
})();
