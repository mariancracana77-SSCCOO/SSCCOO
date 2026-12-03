// Lo escrito del Registro del conductor funciona sin mapa y sin ubicación (v264). Con el servidor en el 8765: NODE_PATH=$(npm root -g) node pruebas/registro-escrito.cjs
const { chromium } = require("playwright"); const fs = require("fs");
const MOCK = fs.readFileSync(require("path").join(__dirname, "mock-supabase.js"), "utf8"); const OUT = process.argv[2] || require("os").tmpdir() + "/";
let mal = 0; const ok = (c, t) => { if (!c) { mal++; console.log("FALLA:", t); } else console.log("bien:", t); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: "block", permissions: [], acceptDownloads: true });
  await ctx.route("**/lib/supabase.js*", r => r.fulfill({ contentType: "application/javascript", body: MOCK }));
  await ctx.route("**/lib/leaflet*", r => r.abort()); await ctx.route("https://tile.openstreetmap.org/**", r => r.abort());
  await ctx.addInitScript(() => { if (localStorage.getItem("ccoo-bienvenida")) return; localStorage.setItem("ccoo-bienvenida", "1"); localStorage.setItem("ccoo-aviso-privacidad", "1"); localStorage.setItem("ccoo-registro-ruta", JSON.stringify({ on: true })); });
  const p = await ctx.newPage();
  p.on("pageerror", e => errs.push("pageerror " + e.message)); p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED|leaflet/i.test(m.text())) errs.push(m.text()); });
  await p.goto("http://localhost:8765/index.html#registro", { waitUntil: "load" }); await p.waitForTimeout(1500);
  await p.addStyleTag({ content: "#bienvenida,.aviso-privacidad,.banda-instalar{display:none!important}" });
  const t = async s => (await p.textContent(s)).replace(/\s+/g, " ").trim();
  const orden = await p.evaluate(() => ["rg-cifras", "rg-marcas", "rg-lista", "rg-dias", "rg-guarda", "rg-ruta"].map(i => document.getElementById(i).getBoundingClientRect().top + scrollY));
  ok(orden.every((x, i) => !i || orden[i - 1] < x) && orden[2] < (await p.evaluate(() => document.querySelector(".rg-pdfc").getBoundingClientRect().top + scrollY)), "orden: cifras, inicio/fin, lo apuntado, día a día, PDF, que no se pierda, y el mapa al final");
  await p.screenshot({ path: OUT + "escrito-arriba.png", fullPage: false });
  // Inicio de jornada a las 07:30, sin ubicación
  await p.fill("#rg-marca-h", "00:05"); await p.click('[data-marca="inicio"]'); await p.waitForTimeout(400);
  const mi = await t("#rg-marca-msg"); ok(/Inicio de jornada a las 00:05/.test(mi) && /hora puesta a mano/.test(mi), "inicio con hora puesta: " + mi);
  ok(!(await p.isVisible("#rg-ruta-pide")), "no pregunta nada de la ruta al marcar");
  // «No usar mi ubicación»: aunque haya permiso, se apunta solo hora y país, y se recuerda
  await p.check("#rg-marca-sinubi"); await p.click('[data-marca="inicio"]'); await p.waitForTimeout(300);
  ok(/lo has elegido/.test(await t("#rg-marca-msg")), "inicio con «No usar mi ubicación»: " + await t("#rg-marca-msg"));
  await p.reload({ waitUntil: "load" }); await p.waitForTimeout(1200); await p.addStyleTag({ content: "#bienvenida,.aviso-privacidad,.banda-instalar{display:none!important}" });
  ok(await p.isChecked("#rg-marca-sinubi"), "la casilla se recuerda al volver");
  await p.uncheck("#rg-marca-sinubi");
  await p.click('[data-k="c"]'); await p.waitForTimeout(1500);
  ok(/Conducción/.test(await t("#rg-que")), "Conducción funciona sin permiso de ubicación");
  await p.click('[data-k="r"]'); await p.waitForTimeout(300);
  await p.click('[data-marca="frontera"]'); await p.waitForTimeout(2000);
  ok(/Entrada en el país/.test(await t("#rg-marca-msg")) && /sin ubicación/.test(await t("#rg-marca-msg")), "frontera sin ubicación: " + await t("#rg-marca-msg"));
  await p.click('[data-marca="fin"]'); await p.waitForTimeout(2000);
  ok(/Fin de jornada/.test(await t("#rg-marca-msg")), "fin de jornada apuntado");
  // Corregir la hora de inicio de la actividad
  await p.click("#rg-fix-btn"); await p.waitForTimeout(200);
  const vis = await p.isVisible("#rg-fix"); ok(vis, "sale «Corregir hora» de lo de ahora");
  const lis = await t("#rg-lista"); ok(/Conducción/.test(lis) && /Descanso/.test(lis), "lo apuntado sale en la lista");
  const dia = await t("#rg-dia"); ok(/Inicio de jornada \(apuntado a mano\)/.test(dia) && /Fin de jornada \(apuntado a mano\)/.test(dia), "día a día con inicio y fin a mano: " + dia.slice(0, 200));
  await p.evaluate(() => document.querySelector(".rg-pdfc").scrollIntoView());
  const [dl] = await Promise.all([p.waitForEvent("download", { timeout: 15000 }), p.click("#rg-pdf")]);
  await dl.saveAs(OUT + "escrito.pdf"); ok(fs.statSync(OUT + "escrito.pdf").size > 2000, "el PDF sale sin mapa ni ubicación");
  await p.evaluate(() => document.getElementById("rg-ruta-mapa").click()); await p.waitForTimeout(1500);
  ok(/No se ha podido cargar el mapa/.test(await t(".rg-mapa-msg")), "si el mapa no carga, lo dice y no rompe nada");
  // v265: el mapa se queda en la página (la X solo sale en grande)
  await p.click('[data-k="o"]'); await p.waitForTimeout(200); ok(/Otros trabajos/.test(await t("#rg-que")), "tras el mapa roto, se sigue apuntando");
  ok(!errs.length, "sin errores de consola: " + JSON.stringify(errs.slice(0, 4)));
  await p.evaluate(() => scrollTo(0, document.getElementById("rg-marcas").getBoundingClientRect().top + scrollY - 140)); await p.screenshot({ path: OUT + "escrito-marcas.png" });
  await b.close(); console.log(mal ? mal + " FALLAN" : "TODO BIEN"); process.exit(mal ? 1 : 0);
})();
