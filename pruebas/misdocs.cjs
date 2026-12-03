// Prueba de «Mis documentos» (v265): botones rápidos, añadir, colores, banda en Inicio, calendario .ics, foto y PDF, copia en archivo y recuperar.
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
  ok(/Aún no has apuntado/.test(await t("#md-vacio")) && await p.isDisabled("#md-cal") && !(await p.isVisible("#md-form")), "vacía: mensaje, calendario apagado y sin formulario a la vista");
  ok((await p.$$("#md-rapidos [data-md-nuevo]")).length === 10 && /Mi carnet de conducir/.test(await t("#md-rapidos")), "botones rápidos «Mi carnet…»");
  // Elegir uno abre el formulario con su título; sin fecha no deja
  await p.click('[data-md-nuevo="tacografo"]');
  ok(await p.isVisible("#md-form") && !(await p.isVisible("#md-rapidos")) && /Añadir: Tarjeta de tacógrafo/.test(await t("#md-form-t")), "el formulario sale con «Añadir: Tarjeta de tacógrafo»");
  ok(!(await p.isVisible("#md-ayuda")) && await p.isVisible("#md-ayuda-caja summary"), "la ayuda va plegada");
  await p.click("#md-guardar"); ok(/fecha de caducidad/.test(await t("#md-msg")), "sin fecha avisa");
  await p.click("#md-cancelar"); ok(!(await p.isVisible("#md-form")) && await p.isVisible("#md-rapidos"), "«Cancelar» vuelve a los botones");
  // Foto desde el formulario (lo pidió el padre)
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==", "base64");
  fs.writeFileSync(OUT + "md-foto.png", png);
  fs.writeFileSync(OUT + "md-doc.pdf", "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
  fs.writeFileSync(OUT + "md-falso.pdf", "esto no es un pdf");
  // Añadir tres
  const anade = async (tipo, cad, nombre = "", nota = "", aviso, archivo) => { await p.click(`[data-md-nuevo="${tipo}"]`); await p.fill("#md-nombre", nombre); await p.fill("#md-cad", cad); await p.fill("#md-nota", nota); if (aviso) await p.selectOption("#md-aviso", aviso);
    if (archivo) { const [fc] = await Promise.all([p.waitForEvent("filechooser"), p.click("#md-elegir")]); await fc.setFiles(archivo); await p.waitForSelector("#md-adj-ver:not([hidden])"); }
    await p.click("#md-guardar"); await p.waitForTimeout(250); };
  await p.click('[data-md-nuevo="tacografo"]');
  const [fc0] = await Promise.all([p.waitForEvent("filechooser"), p.click("#md-elegir")]); await fc0.setFiles(OUT + "md-falso.pdf"); await p.waitForTimeout(600);
  ok(/no es un PDF/.test(await t("#md-msg")) && !(await p.isVisible("#md-adj-ver")), "un archivo que no es PDF no se acepta");
  const [fc1] = await Promise.all([p.waitForEvent("filechooser"), p.click("#md-elegir")]); await fc1.setFiles(OUT + "md-foto.png"); await p.waitForSelector("#md-adj-ver:not([hidden])");
  ok(/1.ª foto lista/.test(await t("#md-adj-ver")) && await p.$("#md-adj-ver img.md-mini[src^='blob:']"), "la foto elegida se ve antes de guardar");
  const [fc2] = await Promise.all([p.waitForEvent("filechooser"), p.click("#md-elegir")]); await fc2.setFiles(OUT + "md-foto.png"); await p.waitForTimeout(500);
  ok(/2.ª foto lista/.test(await t("#md-adj-ver")) && !(await p.isVisible("#md-elegir")) && /Ya tiene las 2/.test(await t("#md-adj-pista")), "2 fotos (delante y detrás) y no deja más");
  await p.click('[data-md-sinadj="1"]'); await p.waitForTimeout(200);
  ok((await p.$$("#md-adj-ver .md-adj-fila")).length === 1 && /1.ª foto lista/.test(await t("#md-adj-ver")) && await p.isVisible("#md-elegir"), "quitar la 1.ª: la otra pasa a ser la 1.ª y se puede añadir otra");
  const [fc3] = await Promise.all([p.waitForEvent("filechooser"), p.click("#md-elegir")]); await fc3.setFiles(OUT + "md-foto.png"); await p.waitForTimeout(500);
  await p.fill("#md-cad", iso(20)); await p.fill("#md-nota", "Pedir en Industria"); await p.click("#md-guardar"); await p.waitForTimeout(400);
  ok(/Con sus 2 fotos/.test(await t("#md-msg")) && (await p.$$("#md-lista img.md-foto[src^='blob:']")).length === 2, "guardado con sus 2 fotos y se ven");
  await anade("carnet", iso(60), "C+E", "", "90");
  await p.click('[data-md-nuevo="cap"]'); ok(await p.inputValue("#md-aviso") === "30", "al añadir otro, vuelve a «1 mes antes»"); await p.click("#md-cancelar");
  await anade("otro", iso(400), "Seguro <b>del camión</b>", "", undefined, OUT + "md-doc.pdf");
  ok(/Con su foto o PDF/.test(await t("#md-msg")) && await p.$("#md-lista a[download][href^='blob:']"), "guardado con su PDF y botón «Ver el PDF»");
  ok(/Ya apuntado/.test(await t('[data-md-nuevo="tacografo"]')) && !/Ya apuntado/.test(await t('[data-md-nuevo="otro"]')), "los botones marcan «Ya apuntado»");
  const docs = await p.$$eval("#md-lista .md-doc", l => l.map(x => x.className + " | " + x.textContent.replace(/\s+/g, " ").trim()));
  console.log(docs.join("\n"));
  ok(docs.length === 3 && /md-rojo/.test(docs[0]) && /Tarjeta de tacógrafo/.test(docs[0]) && /md-rojo/.test(docs[1]) && /Te aviso 3 meses antes/.test(docs[1]) && /Te aviso 1 mes antes/.test(docs[0]) && /md-verde/.test(docs[2]), "ordenados por fecha, con su color según el aviso elegido");
  ok(/Seguro <b>del camión<\/b>/.test(docs[2]) && !(await p.$("#md-lista b b")), "lo escrito sale como texto (sin HTML)");
  ok(/Caduca en 20 días/.test(docs[0]) && /15 días hábiles/.test(docs[0]) && await p.$("#md-lista .md-doc:nth-child(1) details.md-info:not([open])"), "días que faltan y ayuda del tacógrafo (plegada)");
  ok(/caducan pronto/.test(await t("#md-resumen")) || /caduca pronto/.test(await t("#md-resumen")), "resumen arriba en rojo");
  const g = await p.evaluate(() => JSON.parse(localStorage.getItem("ccoo-misdocs")));
  ok(g.v === 1 && g.docs.length === 3 && g.seq === 3, "guardado en el móvil (ccoo-misdocs)");
  await p.screenshot({ path: OUT + "misdocs-lista.png", fullPage: true });
  // Cambiar
  await p.click('#md-lista .md-doc:nth-child(2) [data-md-edita]');
  ok(await p.inputValue("#md-nombre") === "C+E" && await p.isVisible("#md-cancelar") && /Cambiar: Carnet/.test(await t("#md-form-t")), "«Cambiar» rellena el formulario");
  await p.fill("#md-cad", iso(200)); await p.click("#md-guardar"); await p.waitForTimeout(150);
  ok((await p.$$("#md-lista .md-doc")).length === 3 && /md-verde/.test(await p.getAttribute("#md-lista .md-doc:nth-child(2)", "class")), "cambiado sin duplicar, ahora en verde");
  // Cambiar la foto: el de la foto avisa que ya tiene; se puede quitar
  await p.click('#md-lista .md-doc:nth-child(1) [data-md-edita]');
  ok(/1.ª: ya tiene una foto/.test(await t("#md-adj-ver")) && /2.ª: ya tiene una foto/.test(await t("#md-adj-ver")), "al cambiar, dice que ya tiene las 2 fotos");
  await p.click('[data-md-sinadj="1"]'); await p.click("#md-guardar"); await p.waitForTimeout(400);
  ok((await p.$$("#md-lista .md-doc:nth-child(1) img.md-foto")).length === 1 && await p.evaluate(() => new Promise(r => { const q = indexedDB.open("ccoo-misdocs-fotos"); q.onsuccess = () => { const g = q.result.transaction("fotos").objectStore("fotos").getAllKeys(); g.onsuccess = () => r(!g.result.some(k => /-2$/.test(k))); }; })), "quitar una al cambiar: queda una, sin hueco");
  // Calendario
  ok(!(await p.isVisible("#md-cal")), "el calendario va plegado");
  const abreTodo = () => p.evaluate(() => document.querySelectorAll("#v-misdocs details.panel").forEach(d => { d.open = true; }));
  await abreTodo();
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
  await abreTodo();
  const [d2] = await Promise.all([p.waitForEvent("download"), p.click("#md-archivo")]);
  const ruta = OUT + "md-copia.json"; await d2.saveAs(ruta);
  const js = JSON.parse(fs.readFileSync(ruta, "utf8"));
  ok(js.app === "ccoo-misdocs" && js.docs.length === 3 && Object.keys(js.fotos).length === 2 && Object.values(js.fotos).some(x => x.startsWith("data:application/pdf")), "copia con 3 documentos, la foto y el PDF");
  ok(/Última copia en archivo/.test(await t("#md-copia-txt")), "apunta la última copia");
  // Borrar con confirmación en la página
  await p.click('#md-lista .md-doc:nth-child(3) [data-md-borra]');
  ok(/Seguro/.test(await t(".md-confirma")), "borrar pregunta antes");
  await p.click("[data-md-no]"); ok((await p.$$("#md-lista .md-doc")).length === 3, "«No» no borra");
  await p.evaluate(async () => { localStorage.removeItem("ccoo-misdocs"); await new Promise(r => { const q = indexedDB.deleteDatabase("ccoo-misdocs-fotos"); q.onsuccess = q.onerror = q.onblocked = () => r(); }); });
  await ir("misdocs"); await p.reload({ waitUntil: "load" }); await p.waitForTimeout(1000);
  ok((await p.$$("#md-lista .md-doc")).length === 0, "móvil vacío");
  await abreTodo();
  await p.setInputFiles("#md-trae-in", ruta); await p.waitForTimeout(1200);
  ok(/3 documentos y 2 fotos o PDF/.test(await t("#md-msg")) && (await p.$$("#md-lista .md-doc")).length === 3 && await p.$("#md-lista img.md-foto[src^='blob:']") && await p.$("#md-lista a[download][href^='blob:']"), "recuperado todo, foto y PDF incluidos");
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
