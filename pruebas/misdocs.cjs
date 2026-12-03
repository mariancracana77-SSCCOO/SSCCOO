// Prueba de «Mis documentos» (v265): añadir, colores, banda en Inicio, calendario .ics, foto, copia en archivo y recuperar.
// Uso: servidor en el 8765 y NODE_PATH=$(npm root -g) node pruebas/misdocs.cjs [carpeta para capturas]
const { chromium } = require("playwright"); const fs = require("fs"); const path = require("path");
const MOCK = fs.readFileSync(path.join(__dirname, "mock-supabase.js"), "utf8");
const OUT = process.argv[2] || require("os").tmpdir() + "/";
let mal = 0; const ok = (c, t) => { if (!c) { mal++; console.log("FALLA:", t); } else console.log("bien:", t); };
const iso = (k) => { const f = new Date(); f.setDate(f.getDate() + k); return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`; };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 1, serviceWorkers: "block", acceptDownloads: true });
  await ctx.route("**/lib/supabase.js*", r => r.fulfill({ contentType: "application/javascript", body: MOCK }));
  await ctx.addInitScript(() => { if (localStorage.getItem("ccoo-bienvenida")) return; localStorage.setItem("ccoo-bienvenida", "1"); localStorage.setItem("ccoo-aviso-privacidad", "1"); });
  const p = await ctx.newPage();
  p.on("pageerror", e => errs.push("pageerror " + e.message)); p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const ir = async (h) => { await p.goto("http://localhost:8765/index.html#" + h, { waitUntil: "load" }); await p.waitForTimeout(1200); await p.addStyleTag({ content: "#bienvenida,.aviso-privacidad,.banda-instalar{display:none!important}" }); };
  const t = async s => (await p.textContent(s)).replace(/\s+/g, " ").trim();
  // Cuentas
  await ir("misdocs");
  const cu = await p.evaluate(() => { const M = window.MisDocsCuentas, h = new Date(2026, 2, 28); return {
    d1: M.dias("2026-03-29", h), d2: M.dias("2026-03-27", h), cambioHora: M.dias("2026-04-28", h), malo: M.fechaOk("2026-02-30"), bueno: M.fechaOk("2028-02-29"),
    n: [M.nivel(-3), M.nivel(30), M.nivel(31), M.nivel(90), M.nivel(91)], otroSinNombre: M.limpia({ tipo: "otro", cad: "2027-01-01" }),
    ics: M.ics([{ id: "dabc1", tipo: "tacografo", nombre: "", cad: "2026-05-10", nota: "", aviso: 90 }], new Date(2026, 0, 1, 12)), icsPasado: M.ics([{ id: "dabc1", tipo: "tacografo", nombre: "", cad: "2026-05-10", nota: "", aviso: 90 }], new Date(2026, 2, 1, 12)).eventos,
    icsDef: M.ics([{ id: "dabc2", tipo: "cap", nombre: "", cad: "2026-05-10", nota: "" }], new Date(2026, 0, 1, 12)),
    nAv: [M.nivel(50, 60), M.nivel(61, 60), M.nivel(121, 60), M.nivel(8, 7)], avMalo: M.limpia({ tipo: "cap", cad: "2027-01-01", aviso: 45 }).aviso,
    pronto: M.pronto([{ id: "a1111", tipo: "cap", nombre: "", cad: "2026-05-10", nota: "", aviso: 60 }, { id: "a2222", tipo: "carnet", nombre: "", cad: "2026-05-10", nota: "", aviso: 7 }], h).length }; });
  ok(cu.d1 === 1 && cu.d2 === -1 && cu.cambioHora === 31, "días bien contados, también con el cambio de hora");
  ok(!cu.malo && cu.bueno, "fechas imposibles fuera (30 de febrero), bisiesto bien");
  ok(JSON.stringify(cu.n) === '["rojo","rojo","naranja","naranja","verde"]', "colores: rojo hasta 30, naranja hasta 90, verde más");
  ok(cu.otroSinNombre === null, "«Otro» sin nombre no se guarda");
  ok(cu.ics.eventos === 3 && /DTSTART;VALUE=DATE:20260209/.test(cu.ics.texto) && /DTSTART;VALUE=DATE:20260510/.test(cu.ics.texto) && /\r\n/.test(cu.ics.texto) && /UID:misdocs-dabc1-90@/.test(cu.ics.texto) && cu.icsPasado === 2, "calendario con aviso de 3 meses: 3 avisos (90 y 7 días y el día) de día entero");
  ok(cu.icsDef.eventos === 3 && /UID:misdocs-dabc2-30@/.test(cu.icsDef.texto) && /caduca en 1 mes/.test(cu.icsDef.texto) && /TRIGGER;RELATED=START:PT9H/.test(cu.icsDef.texto), "sin elegir: aviso 1 mes antes, 1 semana antes y el día, con alarma a las 9");
  ok(JSON.stringify(cu.nAv) === '["rojo","naranja","verde","naranja"]' && cu.avMalo === 30, "el color sigue el aviso elegido; un aviso raro vuelve a 1 mes");
  ok(cu.pronto === 1, "la banda solo saca lo que ya está dentro de su aviso");
  // Pantalla vacía
  ok(await p.isVisible("#md-vacio") && await p.isDisabled("#md-cal"), "vacía: mensaje y botón de calendario apagado");
  // Sin fecha no deja
  await p.click("#md-guardar"); ok(/fecha de caducidad/.test(await t("#md-msg")), "sin fecha avisa");
  // Añadir tres
  const anade = async (tipo, cad, nombre = "", nota = "", aviso) => { await p.selectOption("#md-tipo", tipo); await p.fill("#md-nombre", nombre); await p.fill("#md-cad", cad); await p.fill("#md-nota", nota); if (aviso) await p.selectOption("#md-aviso", aviso); await p.click("#md-guardar"); await p.waitForTimeout(150); };
  await anade("tacografo", iso(20), "", "Pedir en Industria");
  await anade("carnet", iso(60), "C+E", "", "90");
  ok(await p.inputValue("#md-aviso") === "30", "tras guardar, el formulario vuelve a «1 mes antes»");
  await anade("otro", iso(400), "Seguro <b>del camión</b>");
  const docs = await p.$$eval("#md-lista .md-doc", l => l.map(x => x.className + " | " + x.textContent.replace(/\s+/g, " ").trim()));
  console.log(docs.join("\n"));
  ok(docs.length === 3 && /md-rojo/.test(docs[0]) && /Tarjeta de tacógrafo/.test(docs[0]) && /md-rojo/.test(docs[1]) && /Te aviso 3 meses antes/.test(docs[1]) && /Te aviso 1 mes antes/.test(docs[0]) && /md-verde/.test(docs[2]), "ordenados por fecha, con su color según el aviso elegido");
  ok(/Seguro <b>del camión<\/b>/.test(docs[2]) && !(await p.$("#md-lista b b")), "lo escrito sale como texto (sin HTML)");
  ok(/Caduca en 20 días/.test(docs[0]) && /15 días hábiles/.test(docs[0]), "días que faltan y ayuda del tacógrafo");
  ok(/caducan pronto/.test(await t("#md-resumen")) || /caduca pronto/.test(await t("#md-resumen")), "resumen arriba en rojo");
  const g = await p.evaluate(() => JSON.parse(localStorage.getItem("ccoo-misdocs")));
  ok(g.v === 1 && g.docs.length === 3 && g.seq === 3, "guardado en el móvil (ccoo-misdocs)");
  await p.screenshot({ path: OUT + "misdocs-lista.png", fullPage: true });
  // Cambiar
  await p.click('#md-lista .md-doc:nth-child(2) [data-md-edita]');
  ok(await p.inputValue("#md-nombre") === "C+E" && await p.isVisible("#md-cancelar"), "«Cambiar» rellena el formulario");
  await p.fill("#md-cad", iso(200)); await p.click("#md-guardar"); await p.waitForTimeout(150);
  ok((await p.$$("#md-lista .md-doc")).length === 3 && /md-verde/.test(await p.getAttribute("#md-lista .md-doc:nth-child(2)", "class")), "cambiado sin duplicar, ahora en verde");
  // Foto
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==", "base64");
  fs.writeFileSync(OUT + "md-foto.png", png);
  const [fc] = await Promise.all([p.waitForEvent("filechooser"), p.click('#md-lista .md-doc:nth-child(1) [data-md-foto]')]);
  await fc.setFiles(OUT + "md-foto.png"); await p.waitForTimeout(800);
  ok(/Foto guardada/.test(await t("#md-msg")) && await p.$("#md-lista img.md-foto[src^='blob:']"), "foto guardada y se ve");
  // Calendario
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#md-cal")]);
  const icsT = fs.readFileSync(await dl.path(), "utf8");
  ok(dl.suggestedFilename() === "mis-documentos.ics" && (icsT.match(/BEGIN:VEVENT/g) || []).length >= 7, "archivo de calendario con los avisos que aún no han pasado");
  // Banda en Inicio
  await ir("inicio");
  ok(/Mis documentos/.test(await t("#md-banda")) && /Tarjeta de tacógrafo/.test(await t("#md-banda")), "banda en Inicio con lo que caduca pronto");
  await p.screenshot({ path: OUT + "misdocs-inicio.png" });
  await p.click("[data-md-visto]"); ok(!(await p.$("#md-banda")), "«Hoy no me lo digas más» la quita");
  await ir("inicio"); ok(!(await p.$("#md-banda")), "y no vuelve hoy");
  // Copia en archivo, borrar todo y recuperar
  await ir("misdocs");
  const [d2] = await Promise.all([p.waitForEvent("download"), p.click("#md-archivo")]);
  const ruta = OUT + "md-copia.json"; await d2.saveAs(ruta);
  const js = JSON.parse(fs.readFileSync(ruta, "utf8"));
  ok(js.app === "ccoo-misdocs" && js.docs.length === 3 && Object.keys(js.fotos).length === 1, "copia con 3 documentos y 1 foto");
  ok(/Última copia en archivo/.test(await t("#md-copia-txt")), "apunta la última copia");
  // Borrar con confirmación en la página
  await p.click('#md-lista .md-doc:nth-child(3) [data-md-borra]');
  ok(/Seguro/.test(await t(".md-confirma")), "borrar pregunta antes");
  await p.click("[data-md-no]"); ok((await p.$$("#md-lista .md-doc")).length === 3, "«No» no borra");
  await p.evaluate(async () => { localStorage.removeItem("ccoo-misdocs"); await new Promise(r => { const q = indexedDB.deleteDatabase("ccoo-misdocs-fotos"); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
  await ir("misdocs"); await p.reload({ waitUntil: "load" }); await p.waitForTimeout(1000);
  ok((await p.$$("#md-lista .md-doc")).length === 0, "móvil vacío");
  await p.setInputFiles("#md-trae-in", ruta); await p.waitForTimeout(1200);
  ok(/3 documentos y 1 fotos/.test(await t("#md-msg")) && (await p.$$("#md-lista .md-doc")).length === 3 && await p.$("#md-lista img.md-foto[src^='blob:']"), "recuperado todo, foto incluida");
  await p.setInputFiles("#md-trae-in", ruta); await p.waitForTimeout(800);
  ok(/0 documentos/.test(await t("#md-msg")) && (await p.$$("#md-lista .md-doc")).length === 3, "recuperar otra vez no duplica");
  await p.click('#md-lista .md-doc:nth-child(1) [data-md-borra]'); await p.click("[data-md-si]"); await p.waitForTimeout(300);
  ok((await p.$$("#md-lista .md-doc")).length === 2, "«Sí, borrar» borra");
  // Oscuro y letra muy grande, 320 px
  await p.setViewportSize({ width: 320, height: 800 }); await p.emulateMedia({ colorScheme: "dark" });
  await p.evaluate(() => document.documentElement.style.fontSize = "150%"); await p.waitForTimeout(200);
  ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), "sin scroll lateral en 320 px, oscuro y letra grande");
  await p.screenshot({ path: OUT + "misdocs-oscuro.png", fullPage: true });
  ok(!errs.length, "sin errores de consola: " + JSON.stringify(errs.slice(0, 5)));
  await b.close();
  console.log(mal ? mal + " FALLAN" : "TODO BIEN");
})();
