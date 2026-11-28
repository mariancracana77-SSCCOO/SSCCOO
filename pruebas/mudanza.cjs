// Prueba de «Pasar mis datos» (v230): ida y vuelta entre la dirección de siempre (github.io) y la nueva
// (derechoenruta.app) con datos de mentira. Las dos direcciones se sirven desde los archivos locales (ctx.route), así
// cada una tiene su propio localStorage e IndexedDB, como en el móvil. Uso:
//   NODE_PATH=$(npm root -g) node pruebas/mudanza.cjs [carpeta-capturas]
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os");
const RAIZ = path.join(__dirname, ".."), MOCK = fs.readFileSync(path.join(__dirname, "mock-supabase.js"), "utf8");
const CAP = process.argv[2] || "";
const TIPOS = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".ico": "image/x-icon" };
let fallos = 0; const bien = (c, txt) => { console.log((c ? "bien: " : "MAL:  ") + txt); if (!c) fallos++; };

async function sirve(ctx, base) {
  await ctx.route(base + "**", async (r) => {
    const u = new URL(r.request().url());
    if (u.pathname.endsWith("/lib/supabase.js")) return r.fulfill({ contentType: "application/javascript", body: MOCK });
    let p = u.pathname.replace(/^\/SSCCOO/, "") || "/"; if (p.endsWith("/")) p += "index.html";
    const f = path.join(RAIZ, decodeURIComponent(p));
    if (!f.startsWith(RAIZ) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ contentType: TIPOS[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) });
  });
}
const VIEJA = "https://mariancracana77-ssccoo.github.io/SSCCOO/", NUEVA = "https://derechoenruta.app/";
const DATOS = { "ccoo-descansos": JSON.stringify({ jornadas: [{ dia: "2026-11-20", conduce: 540 }] }), "ccoo-ganancias": JSON.stringify({ salario: "1500", dias: { "2026-11-20": { noche: 1 } } }), "ccoo-lectura": JSON.stringify({ letra: "grande", tema: "dark" }), "ccoo-push": "endpoint-de-mentira", "ccoo-adm-pet-vistos": "1", "ccoo-sem-2026": "1" };

async function abrir(ctx, url, tema = "light", w = 390) {
  const p = await ctx.newPage(); await p.setViewportSize({ width: w, height: 860 }); await p.emulateMedia({ colorScheme: tema });
  const errs = []; p.on("pageerror", e => errs.push(String(e))); p.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.addInitScript(() => { try { localStorage.setItem("ccoo-bienvenida", String(Date.now())); } catch (_) {} });
  await p.goto(url + "index.html#inicio"); await p.waitForTimeout(1800); await p.evaluate(() => document.getElementById("bienvenida")?.remove());
  p._errs = errs; return p;
}
// Una foto de mentira en las dos bases de IndexedDB, guardada igual que la guardan las herramientas
const ponFotos = (p) => p.evaluate(async () => {
  const c = document.createElement("canvas"); c.width = 40; c.height = 30; const g = c.getContext("2d"); g.fillStyle = "#c00"; g.fillRect(0, 0, 40, 30);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .9));
  const pon = (db, st, k, v) => new Promise((ok, mal) => { const r = indexedDB.open(db, 1); r.onupgradeneeded = () => r.result.createObjectStore(st);
    r.onsuccess = () => { const tx = r.result.transaction(st, "readwrite"); tx.objectStore(st).put(v, k); tx.oncomplete = () => { r.result.close(); ok(); }; tx.onerror = () => mal(tx.error); }; r.onerror = () => mal(r.error); });
  await pon("ccoo-ganancias-hojas", "hojas", "2026-47", [{ w: 40, h: 30, blob }]);
  await pon("ccoo-muelles-fotos", "fotos", "muelle-7", blob);
  return blob.size;
});
const leeFotos = (p) => p.evaluate(async () => {
  const lee = (db, st, k) => new Promise((ok) => { const r = indexedDB.open(db, 1); r.onupgradeneeded = () => r.result.createObjectStore(st);
    r.onsuccess = () => { const q = r.result.transaction(st).objectStore(st).get(k); q.onsuccess = () => { r.result.close(); ok(q.result); }; q.onerror = () => ok(null); }; r.onerror = () => ok(null); });
  const h = await lee("ccoo-ganancias-hojas", "hojas", "2026-47"), m = await lee("ccoo-muelles-fotos", "fotos", "muelle-7");
  return { hoja: Array.isArray(h) && h[0] && h[0].blob instanceof Blob ? h[0].blob.size + ":" + h[0].w : null, muelle: m instanceof Blob ? m.size + ":" + m.type : null };
});
const ls = (p, k) => p.evaluate(k => localStorage.getItem(k), k);
const cap = async (p, n, sel) => { if (!CAP) return; const el = sel ? await p.$(sel) : null; await (el || p).screenshot({ path: path.join(CAP, n + ".png") }); };

(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ acceptDownloads: true, deviceScaleFactor: 1, serviceWorkers: "block" });
  await sirve(ctx, VIEJA); await sirve(ctx, NUEVA);
  // 1) Dirección de siempre: aviso y «Llevarme mis datos»
  const v = await abrir(ctx, VIEJA);
  await v.evaluate(d => { for (const k in d) localStorage.setItem(k, d[k]); }, DATOS);
  const tam = await ponFotos(v);
  await v.reload(); await v.waitForTimeout(1500); await v.evaluate(() => document.getElementById("bienvenida")?.remove());
  bien(await v.$("#banda-dominio") !== null, "en github.io sale el aviso de dirección nueva");
  await cap(v, "1-aviso-vieja-oscuro", "#banda-dominio");
  await v.click("#banda-dominio [data-mudanza]"); await v.waitForSelector(".modal.mudanza");
  await cap(v, "2-ventana-vieja", ".modal.mudanza");
  const [dl] = await Promise.all([v.waitForEvent("download"), v.click("[data-mud='llevar']")]);
  const archivo = path.join(os.tmpdir(), "mudanza-prueba.json"); await dl.saveAs(archivo);
  bien(/^mis-datos-ccoo-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()), "nombre del archivo: " + dl.suggestedFilename());
  const j = JSON.parse(fs.readFileSync(archivo, "utf8"));
  bien(j.app === "ccoo-calsina-carre" && j.ls["ccoo-descansos"] === DATOS["ccoo-descansos"], "el archivo lleva Mis descansos");
  bien(!("ccoo-push" in j.ls) && !("ccoo-adm-pet-vistos" in j.ls) && !("ccoo-sem-2026" in j.ls), "no lleva avisos push, panel ni contadores");
  bien(!Object.keys(j.ls).some(k => !k.startsWith("ccoo-")), "solo claves ccoo- (nada de la sesión de Supabase)");
  bien(j.idb["ccoo-ganancias-hojas"]?.length === 1 && j.idb["ccoo-muelles-fotos"]?.length === 1, "lleva las fotos de las dos herramientas");
  await cap(v, "3-guardado", ".modal.mudanza");
  // Cerrar el aviso
  await v.click("[data-cerrar]"); await v.click("#banda-dominio .bd-cerrar");
  await v.reload(); await v.waitForTimeout(1200);
  bien(await v.$("#banda-dominio") === null, "cerrado, el aviso no vuelve a salir");

  // 2) Dirección nueva vacía: sin aviso, «Traer mis datos» sin preguntar
  const n = await abrir(ctx, NUEVA, "dark");
  bien(await n.$("#banda-dominio") === null, "en derechoenruta.app NO sale el aviso");
  await n.click("[data-aa]"); await n.waitForSelector(".lectura-mudanza");
  await cap(n, "4-aa-nueva", ".modal.lectura");
  await n.click(".lectura-mudanza"); await n.waitForSelector(".modal.mudanza");
  await cap(n, "5-ventana-nueva-oscuro", ".modal.mudanza");
  const [fc] = await Promise.all([n.waitForEvent("filechooser"), n.click("[data-mud='traer']")]); await fc.setFiles(archivo);
  await n.waitForFunction(() => /ok/.test(document.querySelector(".mud-msg")?.className || ""));
  bien(await n.$eval(".mud-pregunta", e => getComputedStyle(e).display === "none"), "vacía: no pregunta, trae directamente");
  bien(await ls(n, "ccoo-descansos") === DATOS["ccoo-descansos"] && await ls(n, "ccoo-ganancias") === DATOS["ccoo-ganancias"], "Mis descansos y Mis incentivos llegan iguales");
  bien(await ls(n, "ccoo-push") === null, "lo de avisos push no se trae");
  const fotos = await leeFotos(n);
  bien(fotos.hoja === tam + ":40" && fotos.muelle === tam + ":image/jpeg", "las fotos llegan iguales (" + JSON.stringify(fotos) + ")");
  await cap(n, "6-traido", ".modal.mudanza");
  await Promise.all([n.waitForNavigation(), n.click("[data-cerrar]")]); await n.waitForTimeout(1200);
  bien(await n.evaluate(() => document.documentElement.getAttribute("data-letra")) === "grande", "tras volver a abrir, se aplican la letra y los colores traídos");

  // 3) Ya hay datos distintos: pregunta; «Juntar» no pisa; «Sustituir» sí; «Deshacer» vuelve
  await n.evaluate(() => { localStorage.setItem("ccoo-descansos", "{\"mio\":1}"); localStorage.removeItem("ccoo-ganancias"); });
  await n.evaluate(() => document.getElementById("bienvenida")?.remove());
  await n.evaluate(() => Mudanza.abrir("traer")); await n.waitForSelector(".modal.mudanza");
  let [fc2] = await Promise.all([n.waitForEvent("filechooser"), n.click("[data-mud='traer']")]); await fc2.setFiles(archivo);
  await n.waitForSelector(".mud-pregunta:not([hidden])");
  bien(true, "con datos distintos, pregunta Juntar o Sustituir");
  await cap(n, "7-pregunta", ".modal.mudanza");
  await n.click("[data-mud='juntar']"); await n.waitForFunction(() => /ok/.test(document.querySelector(".mud-msg")?.className || ""));
  bien(await ls(n, "ccoo-descansos") === "{\"mio\":1}" && await ls(n, "ccoo-ganancias") === DATOS["ccoo-ganancias"], "Juntar: se queda lo de aquí y se añade lo que faltaba");
  await n.click("[data-mud='deshacer']"); await n.waitForFunction(() => /ok/.test(document.querySelector(".mud-msg")?.className || ""));
  bien(await ls(n, "ccoo-descansos") === "{\"mio\":1}" && await ls(n, "ccoo-ganancias") === null, "Deshacer tras Juntar: como antes");
  [fc2] = await Promise.all([n.waitForEvent("filechooser"), n.click("[data-mud='traer']")]); await fc2.setFiles(archivo);
  await n.waitForSelector(".mud-pregunta:not([hidden])"); await n.click("[data-mud='sustituir']");
  await n.waitForFunction(() => /ok/.test(document.querySelector(".mud-msg")?.className || ""));
  bien(await ls(n, "ccoo-descansos") === DATOS["ccoo-descansos"], "Sustituir: queda lo del archivo");
  await n.click("[data-mud='deshacer']"); await n.waitForFunction(() => /ok/.test(document.querySelector(".mud-msg")?.className || ""));
  bien(await ls(n, "ccoo-descansos") === "{\"mio\":1}", "Deshacer tras Sustituir: vuelve lo que había (no se pierde nada)");

  // 4) Archivos malos: se rechazan sin tocar nada
  const malos = { "no-json.json": "esto no es json", "otra-app.json": JSON.stringify({ app: "otra", formato: 1, ls: { "ccoo-descansos": "x" } }),
    "clave-rara.json": JSON.stringify({ app: "ccoo-calsina-carre", formato: 1, ls: { "sb-kdf-auth-token": "robado", "<img src=x onerror=alert(1)>": "x" } }),
    "foto-no-imagen.json": JSON.stringify({ app: "ccoo-calsina-carre", formato: 1, ls: {}, idb: { "ccoo-muelles-fotos": [{ k: "a", v: { __blob: "PHNjcmlwdD4=", tipo: "text/html" } }] } }) };
  for (const [nom, txt] of Object.entries(malos)) {
    const f = path.join(os.tmpdir(), nom); fs.writeFileSync(f, txt);
    const [c] = await Promise.all([n.waitForEvent("filechooser"), n.click("[data-mud='traer']")]); await c.setFiles(f);
    await n.waitForFunction(() => /err/.test(document.querySelector(".mud-msg")?.className || ""));
    bien(await ls(n, "ccoo-descansos") === "{\"mio\":1}" && await ls(n, "sb-kdf-auth-token") === null, "archivo malo rechazado sin tocar nada: " + nom);
  }
  await cap(n, "8-archivo-malo", ".modal.mudanza");

  // 5) Idioma: la ventana sale en el idioma de Zona Conductores (árabe, de derecha a izquierda)
  await n.selectOption("#mud-idioma", "ar"); await n.waitForTimeout(300);
  bien(await n.$eval(".modal.mudanza", e => e.dir === "rtl" && /بياناتي/.test(e.textContent)), "en árabe y de derecha a izquierda");
  await cap(n, "9-arabe", ".modal.mudanza");
  await n.selectOption("#mud-idioma", "");

  // 6) PC con el aviso, y letra muy grande en 320
  await v.evaluate(() => localStorage.removeItem("ccoo-aviso-dominio"));
  const pc = await abrir(ctx, VIEJA, "light", 1280); await pc.waitForTimeout(500);
  await cap(pc, "10-aviso-pc-claro", "#banda-dominio");
  const m320 = await abrir(ctx, VIEJA, "light", 320);
  await m320.evaluate(() => { localStorage.setItem("ccoo-lectura", JSON.stringify({ letra: "muy-grande" })); }); await m320.reload(); await m320.waitForTimeout(1500);
  await m320.evaluate(() => document.getElementById("bienvenida")?.remove());
  bien(!(await m320.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)), "320 px letra muy grande: sin scroll lateral");
  await cap(m320, "11-aviso-320-muygrande", "#banda-dominio");
  await m320.click("#banda-dominio [data-mudanza]"); await m320.waitForSelector(".modal.mudanza");
  await cap(m320, "12-ventana-320-muygrande");
  // 7) v231: bienvenida en la dirección nueva (instalar + traer datos), solo allí
  bien(await v.$("#banda-nueva") === null, "en github.io NO sale la bienvenida de la nueva");
  const nb = await abrir(ctx, NUEVA, "light", 390);
  bien(await nb.$("#banda-nueva") !== null, "en derechoenruta.app sale la bienvenida (instalar y traer datos)");
  bien(await nb.evaluate(() => { const b = document.getElementById("banda-nueva"); return b && b.nextElementSibling?.classList.contains("portada") && b.getBoundingClientRect().top < 200; }), "la bienvenida está arriba del inicio");
  await cap(nb, "13-bienvenida-nueva-claro", "#banda-nueva");
  await nb.click("#banda-nueva [data-bn='instalar']"); await nb.waitForSelector("#ins-tit");
  bien(await nb.$$eval(".modal ol li", l => l.length) === 3, "sin instalación del navegador: salen los 3 pasos para instalar");
  await cap(nb, "14-pasos-instalar", ".modal"); await nb.click(".modal [data-cerrar]");
  await nb.click("#banda-nueva [data-mudanza]"); await nb.waitForSelector(".modal.mudanza");
  bien(await nb.evaluate(() => document.activeElement?.dataset?.mud === "traer"), "«Traer mis datos de la app anterior» abre la ventana en «Traer mis datos»");
  await nb.click(".modal.mudanza [data-cerrar]");
  await nb.click("#banda-nueva .bd-cerrar"); await nb.reload(); await nb.waitForTimeout(1200);
  bien(await nb.$("#banda-nueva") === null, "cerrada, la bienvenida no vuelve a salir");
  const nbo = await abrir(ctx, NUEVA, "dark", 320);
  await nbo.evaluate(() => { localStorage.removeItem("ccoo-aviso-nueva"); localStorage.setItem("ccoo-lectura", JSON.stringify({ letra: "muy-grande", tema: "dark" })); });
  await nbo.reload(); await nbo.waitForTimeout(1500); await nbo.evaluate(() => document.getElementById("bienvenida")?.remove());
  bien(await nbo.$("#banda-nueva") !== null && !(await nbo.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)), "320 px oscuro y letra muy grande: sale y sin scroll lateral");
  await cap(nbo, "15-bienvenida-320-oscuro-muygrande", "#banda-nueva");
  const npc = await abrir(ctx, NUEVA, "light", 1280); await npc.waitForTimeout(500);
  await cap(npc, "16-bienvenida-pc");
  const inst = await ctx.newPage(); await inst.setViewportSize({ width: 390, height: 860 });
  await inst.emulateMedia({ media: "screen" }); await inst.addInitScript(() => { const mm = window.matchMedia; window.matchMedia = (q) => /standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm.call(window, q); });
  await inst.goto(NUEVA + "index.html#inicio"); await inst.waitForTimeout(1500);
  bien(await inst.$("#banda-nueva") !== null && await inst.$("#banda-nueva [data-bn='instalar']") === null && await inst.$("#banda-nueva [data-mudanza]") !== null, "abierta como app instalada: sale sin «Instalar», con «Traer mis datos»");
  await inst.evaluate(() => document.getElementById("bienvenida")?.remove()); await cap(inst, "17-bienvenida-instalada", "#banda-nueva");
  for (const p of [nb, nbo, npc]) bien(!p._errs.length, "sin errores de consola (nueva)" + (p._errs.length ? ": " + p._errs.join(" | ") : ""));
  for (const p of [v, n, pc, m320]) bien(!p._errs.length, "sin errores de consola" + (p._errs.length ? ": " + p._errs.join(" | ") : ""));
  await b.close();
  console.log(fallos ? `\n${fallos} fallo(s).` : "\nTodo bien."); process.exit(fallos ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
