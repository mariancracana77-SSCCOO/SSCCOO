// Prueba de la separación (v276): la web de la Sección Sindical sustituye a la app vieja (sindicato + Zona Conductores)
// La versión sale de config.js (antes estaba escrita a mano y fallaba al subir de versión).
const VER = require("fs").readFileSync(require("path").join(__dirname, "..", "config.js"), "utf8").match(/VERSION_WEB = "(\d+)"/)[1];
// sin borrar nada del móvil. Dos partes:
//  A) Actualización de verdad con service worker: en http://localhost:<PUERTO>/SSCCOO/ se sirve primero la v275 (carpeta
//     VIEJA_DIR, clon del repositorio derechoenruta) con datos de conductor en las 6 bases y en localStorage, y luego esta
//     versión. Se comprueba que todo el almacenamiento sigue idéntico, que sale el aviso «Las herramientas de conductores están ahora en Derecho en Ruta»
//     una vez, que la caché nueva se llama «sind-v…» y que la de la otra web («ccoo-v…») no se toca.
//  B) «Llevarme mis datos» con las 6 bases: de github.io a derechoenruta.app (direcciones simuladas con ctx.route) y
//     comparar todo lo traído con el original, que sigue igual.
// Uso: VIEJA_DIR=/ruta/a/derechoenruta-v275 NODE_PATH=$(npm root -g) node pruebas/separacion.cjs [carpeta-capturas]
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os"), http = require("http");
const RAIZ = path.join(__dirname, ".."), MOCK = fs.readFileSync(path.join(__dirname, "mock-supabase.js"), "utf8");
const VIEJA_DIR = process.env.VIEJA_DIR || "", CAP = process.argv[2] || "", PUERTO = 8771;
const TIPOS = { ".html": "text/html", ".js": "application/javascript", ".mjs": "application/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".ttf": "font/ttf", ".ico": "image/x-icon" };
let fallos = 0; const bien = (c, txt) => { console.log((c ? "bien: " : "MAL:  ") + txt); if (!c) fallos++; };
const cap = async (p, n, sel) => { if (!CAP) return; const el = sel ? await p.$(sel) : null; await (el || p).screenshot({ path: path.join(CAP, n + ".png") }); };
const archivo = (dir, p) => { if (p.endsWith("/")) p += "index.html"; const f = path.join(dir, decodeURIComponent(p)); return f.startsWith(dir) && fs.existsSync(f) && fs.statSync(f).isFile() ? f : null; };

// Datos de conductor de mentira: localStorage (herramientas y ajustes) y las 6 bases de IndexedDB
const LS = { "ccoo-descansos": JSON.stringify({ jornadas: [{ id: "j1", ini: "2026-11-20T06:00", fin: "2026-11-20T15:00" }] }), "ccoo-ganancias": JSON.stringify({ salario: "1500", dias: { "2026-11-18": { plaza: 1 } }, libres: {} }),
  "ccoo-aparcar-mios": JSON.stringify([{ id: 1, n: "Área X", lat: 41.9, lng: 2.8 }]), "ccoo-registro": JSON.stringify({ log: [{ t: 1, a: "conducir" }], seq: 4 }),
  "ccoo-misdocs": JSON.stringify({ docs: [{ id: "d1", n: "DNI" }] }), "ccoo-pruebas": JSON.stringify({ casos: [{ id: "c1" }] }),
  "ccoo-lectura": JSON.stringify({ letra: "grande" }), "ccoo-visto": "{\"avisos\":3}", "otra-web-clave": "del Comité, no tocar" };
const PON_IDB = async () => {
  const c = document.createElement("canvas"); c.width = 40; c.height = 30; const g = c.getContext("2d"); g.fillStyle = "#c00"; g.fillRect(0, 0, 40, 30);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .9)), pdf = new Blob(["%PDF-1.4 prueba"], { type: "application/pdf" });
  const ESQ = { "ccoo-ganancias-hojas": { hojas: null }, "ccoo-muelles-fotos": { fotos: null }, "ccoo-misdocs-fotos": { fotos: null }, "ccoo-pruebas": { notas: "id", archivos: "id" }, "ccoo-registro-copia": { kv: null, p: "t" }, "ccoo-ruta": { p: "t" } };
  const DAT = { "ccoo-ganancias-hojas": { hojas: [["2026-47", [{ w: 40, h: 30, blob }]]] }, "ccoo-muelles-fotos": { fotos: [["muelle-7", blob]] }, "ccoo-misdocs-fotos": { fotos: [["d1", pdf], ["d2", blob]] },
    "ccoo-pruebas": { notas: [[null, { id: "n1", texto: "Me pararon en Lyon", f: "2026-11-20" }]], archivos: [[null, { id: "a1", nota: "n1", blob }]] },
    "ccoo-registro-copia": { kv: [["estado", { activo: true, seq: 4 }]], p: [[null, { t: 1000, lat: 41.9, lng: 2.8 }], [null, { t: 2000, lat: 42, lng: 2.9 }]] }, "ccoo-ruta": { p: [[null, { t: 3000, lat: 43, lng: 3 }]] } };
  for (const db of Object.keys(ESQ)) await new Promise((ok, mal) => { const r = indexedDB.open(db, 1);
    r.onupgradeneeded = () => { for (const [st, kp] of Object.entries(ESQ[db])) if (!r.result.objectStoreNames.contains(st)) r.result.createObjectStore(st, kp ? { keyPath: kp } : undefined); };
    r.onsuccess = () => { const tx = r.result.transaction(Object.keys(ESQ[db]), "readwrite");
      for (const [st, filas] of Object.entries(DAT[db])) for (const [k, v] of filas) k === null ? tx.objectStore(st).put(v) : tx.objectStore(st).put(v, k);
      tx.oncomplete = () => { r.result.close(); ok(); }; tx.onerror = () => mal(tx.error); }; r.onerror = () => mal(r.error); });
};
// Todo el almacenamiento del origen, en texto (los Blob, con tamaño, tipo y contenido en base64)
const VUELCA = async () => {
  const b64 = async (b) => { const a = new Uint8Array(await b.arrayBuffer()); let s = ""; for (const x of a) s += String.fromCharCode(x); return "blob:" + b.type + ":" + b.size + ":" + btoa(s); };
  const pasa = async (v) => v instanceof Blob ? b64(v) : Array.isArray(v) ? Promise.all(v.map(pasa)) : v && typeof v === "object" ? Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await pasa(x)]))) : v;
  const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); }
  const idb = {}; for (const d of await indexedDB.databases()) {
    idb[d.name] = await new Promise((ok) => { const r = indexedDB.open(d.name); r.onsuccess = async () => { const db = r.result, out = { version: db.version };
      for (const st of db.objectStoreNames) { const tx = db.transaction(st); const s = tx.objectStore(st);
        const [ks, vs] = await Promise.all([new Promise(o => { const q = s.getAllKeys(); q.onsuccess = () => o(q.result); }), new Promise(o => { const q = s.getAll(); q.onsuccess = () => o(q.result); })]);
        out[st] = { keyPath: s.keyPath, filas: ks.map((k, i) => [k, vs[i]]) }; }
      for (const st of Object.keys(out)) if (out[st].filas) out[st].filas = await pasa(out[st].filas);
      db.close(); ok(out); }; r.onerror = () => ok("error"); }); }
  return { ls, idb };
};
// Lo que la web reescribe sola en cada visita (última visita, bienvenida, copia de los avisos para sin conexión y la marca
// de cuándo se miró cada sección, que solo añade): no son datos del conductor
const SOLAS = ["ccoo-bienvenida", "ccoo-ultima-visita", "ccoo-copia", "ccoo-visto"];
const mismo = (a, b, nombre) => { const dif = [];
  for (const k of Object.keys(a.ls)) if (!SOLAS.includes(k) && a.ls[k] !== b.ls[k]) dif.push("localStorage " + k);
  for (const k of SOLAS) if (k in a.ls && !(k in b.ls)) dif.push("localStorage " + k + " (desaparece)");
  for (const d of Object.keys(a.idb)) if (JSON.stringify(a.idb[d]) !== JSON.stringify(b.idb[d])) dif.push("base " + d);
  bien(!dif.length, nombre + (dif.length ? ": cambia " + dif.join(", ") : ": todo igual (" + Object.keys(a.ls).length + " claves y " + Object.keys(a.idb).length + " bases)")); };

async function parteA(b) {
  if (!VIEJA_DIR) { bien(false, "falta VIEJA_DIR (clon de la v275) para la parte A"); return; }
  let dirSind = VIEJA_DIR; // lo que se sirve en /SSCCOO/: primero la v275, luego esta versión
  const srv = http.createServer((q, r) => { const u = new URL(q.url, "http://x"); let dir, p;
    if (u.pathname.startsWith("/SSCCOO/")) { dir = dirSind; p = u.pathname.slice(7); } else if (u.pathname.startsWith("/derechoenruta/")) { dir = VIEJA_DIR; p = u.pathname.slice(14); } else { r.writeHead(404); return r.end(); }
    if (p.endsWith("/lib/supabase.js")) { r.writeHead(200, { "content-type": "application/javascript" }); return r.end(MOCK); }
    const f = archivo(dir, p); if (!f) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream", "cache-control": "no-cache" }); r.end(fs.readFileSync(f)); });
  await new Promise(o => srv.listen(PUERTO, o));
  const BASE = `http://localhost:${PUERTO}/`;
  // Sin ctx.route aquí: con el service worker de verdad, Playwright a veces deja colgadas las navegaciones si hay rutas
  // interceptadas. El servidor de la prueba ya sirve el supabase de mentira.
  const ctx = await b.newContext({ viewport: { width: 390, height: 860 }, deviceScaleFactor: 1 });
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem("ccoo-bienvenida", String(Date.now())); localStorage.setItem("ccoo-aviso-privacidad", "1"); } catch (_) {} });
  // La otra web (github.io/derechoenruta/, v275) también abierta en este móvil: su caché es «ccoo-v275»
  const o = await ctx.newPage(); await o.goto(BASE + "derechoenruta/index.html"); await o.evaluate(() => navigator.serviceWorker.ready); await o.close();
  await p.goto(BASE + "SSCCOO/index.html"); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(1500);
  bien(await p.evaluate(() => VERSION_WEB) === "275", "antes: la app instalada es la v275 (sindicato + Zona Conductores)");
  await p.evaluate(d => { for (const k in d) localStorage.setItem(k, d[k]); }, LS); await p.evaluate(PON_IDB);
  const antes = await p.evaluate(VUELCA);
  bien(Object.keys(antes.idb).filter(d => d.startsWith("ccoo-") && d !== "ccoo-mudanza").length >= 6, "antes: las 6 bases con datos: " + Object.keys(antes.idb).join(", "));
  // Llega la versión nueva (lo que pasa al publicar): el service worker se actualiza al volver a abrir
  dirSind = RAIZ;
  await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r && r.update()));
  await p.waitForFunction(() => caches.keys().then(k => k.includes("sind-v" + VER)), null, { timeout: 30000 }).catch(() => {});
  // Cada paso en una pestaña nueva: en Chromium sin pantalla, volver a cargar la misma pestaña justo después de que cambie
  // el service worker a veces se queda esperando (pasa igual actualizando la v275 a sí misma; no es de esta versión)
  await p.close();
  // (por eso, si una pestaña no carga en 15 s, se cierra y se prueba otra, hasta 3 veces; se apunta cuántas veces pasa)
  let reintentos = 0;
  const pestana = async (hash = "") => { for (let i = 0; ; i++) { const x = await ctx.newPage(); x.on("pageerror", e => errs.push(String(e)));
    try { await x.goto(BASE + "SSCCOO/index.html" + hash, { waitUntil: "domcontentloaded", timeout: 15000 }); await x.waitForTimeout(2500); return x; }
    catch (e) { await x.close().catch(() => {}); reintentos++; if (i >= 2) throw e; } } };
  let x = await pestana();
  bien(await x.evaluate(() => VERSION_WEB) !== "275", "después: abre la web nueva de la Sección Sindical (v" + await x.evaluate(() => VERSION_WEB) + ")");
  bien(await x.$(".cond-mudada-modal") !== null, "sale el aviso «Las herramientas de conductores están ahora en Derecho en Ruta» (hay datos de conductor)");
  await cap(x, "sep-1-aviso-movil", ".cond-mudada-modal");
  const ks = await x.evaluate(() => caches.keys());
  bien(ks.includes("sind-v" + VER) && ks.includes("ccoo-v275"), "cachés: la nueva es sind-v" + VER + " y la de la otra web (ccoo-v275) sigue: " + ks.join(", "));
  mismo(antes, await x.evaluate(VUELCA), "tras actualizar, el almacenamiento del móvil");
  await x.click("[data-cm-cerrar]"); await x.waitForTimeout(300); await x.close();
  x = await pestana();
  bien(await x.$(".cond-mudada-modal") === null, "tras «Ver la web de la Sección Sindical» ya no vuelve a salir");
  await x.close(); x = await pestana("#descansos");
  bien(/ap-/.test(await x.evaluate(() => location.hash)) && await x.$("#ap-extra .cond-mudada") !== null, "un enlace viejo (#descansos) lleva a Zona Conductores con la explicación y «Llevarme mis datos»");
  await cap(x, "sep-2-apartado-movil");
  mismo(antes, await x.evaluate(VUELCA), "tras cerrar el aviso y volver a entrar, el almacenamiento");
  await x.close();
  // Sin datos de conductor no sale el aviso
  const c2 = await b.newContext({ viewport: { width: 390, height: 860 } });
  const q = await c2.newPage(); await q.addInitScript(() => { try { localStorage.setItem("ccoo-bienvenida", String(Date.now())); localStorage.setItem("ccoo-aviso-privacidad", "1"); } catch (_) {} });
  await q.goto(BASE + "SSCCOO/index.html"); await q.waitForTimeout(2000);
  bien(await q.$(".cond-mudada-modal") === null, "en un móvil sin datos de conductor no sale el aviso");
  if (reintentos) console.log("nota: " + reintentos + " pestaña(s) no cargaron a la primera (cosa del navegador de pruebas)");
  bien(!errs.length, "sin errores de JavaScript" + (errs.length ? ": " + errs.join(" | ") : ""));
  await c2.close(); await ctx.close(); srv.close();
}

async function parteB(b) {
  const VIEJA = "https://mariancracana77-ssccoo.github.io/SSCCOO/", NUEVA = "https://derechoenruta.app/";
  const ctx = await b.newContext({ acceptDownloads: true, deviceScaleFactor: 1, serviceWorkers: "block" });
  for (const base of [VIEJA, NUEVA]) await ctx.route(base + "**", (r) => { const u = new URL(r.request().url());
    if (u.pathname.endsWith("/lib/supabase.js")) return r.fulfill({ contentType: "application/javascript", body: MOCK });
    const f = archivo(RAIZ, u.pathname.replace(/^\/SSCCOO/, "") || "/"); if (!f) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ contentType: TIPOS[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) }); });
  const abre = async (url, tema) => { const p = await ctx.newPage(); await p.setViewportSize({ width: 390, height: 860 }); await p.emulateMedia({ colorScheme: tema });
    await p.addInitScript(() => { try { localStorage.setItem("ccoo-bienvenida", String(Date.now())); localStorage.setItem("ccoo-aviso-privacidad", "1"); } catch (_) {} });
    await p.goto(url + "index.html#inicio"); await p.waitForTimeout(1500); return p; };
  const v = await abre(VIEJA, "dark");
  await v.evaluate(d => { for (const k in d) localStorage.setItem(k, d[k]); }, LS); await v.evaluate(PON_IDB);
  const orig = await v.evaluate(VUELCA);
  await v.reload(); await v.waitForTimeout(1800);
  bien(await v.$(".cond-mudada-modal") !== null, "github.io/SSCCOO con datos: sale el aviso");
  await cap(v, "sep-3-aviso-oscuro", ".cond-mudada-modal");
  await v.click(".cond-mudada-modal [data-mudanza]"); await v.waitForSelector(".modal.mudanza");
  const [dl] = await Promise.all([v.waitForEvent("download"), v.click("[data-mud='llevar']")]);
  const f = path.join(os.tmpdir(), "separacion-prueba.json"); await dl.saveAs(f);
  const j = JSON.parse(fs.readFileSync(f, "utf8"));
  const llaves = Object.keys(j.idb || {}).sort().join(", ");
  bien(["ccoo-ganancias-hojas", "ccoo-muelles-fotos", "ccoo-misdocs-fotos", "ccoo-pruebas/notas", "ccoo-pruebas/archivos", "ccoo-registro-copia/kv", "ccoo-registro-copia/p", "ccoo-ruta/p"].every(k => (j.idb[k] || []).length), "el archivo lleva las 6 bases: " + llaves);
  mismo(orig, await v.evaluate(VUELCA), "en github.io, después de llevarse los datos, el original");
  const n = await abre(NUEVA, "light");
  await n.evaluate(() => Mudanza.abrir("traer")); await n.waitForSelector(".modal.mudanza");
  const [fc] = await Promise.all([n.waitForEvent("filechooser"), n.click("[data-mud='traer']")]); await fc.setFiles(f);
  await n.waitForFunction(() => /ok/.test(document.querySelector(".mud-msg")?.className || ""), null, { timeout: 15000 });
  await cap(n, "sep-4-traido", ".modal.mudanza");
  const nuevo = await n.evaluate(VUELCA);
  const conductor = (x) => ({ ls: Object.fromEntries(Object.entries(x.ls).filter(([k]) => /^ccoo-(descansos|ganancias|aparcar-mios|registro|misdocs|pruebas|lectura)$/.test(k))), idb: Object.fromEntries(Object.entries(x.idb).filter(([d]) => d !== "ccoo-mudanza")) });
  mismo(conductor(orig), conductor(nuevo), "en derechoenruta.app, lo traído comparado con el original");
  bien(!("otra-web-clave" in nuevo.ls), "lo que no es de esta web (otra-web-clave) no viaja");
  await ctx.close();
}

(async () => {
  const b = await chromium.launch();
  try { await parteA(b); } catch (e) { bien(false, "parte A: " + e.message); }
  try { await parteB(b); } catch (e) { bien(false, "parte B: " + e.message); }
  await b.close();
  console.log(fallos ? `\n${fallos} FALLO(S)` : "\nTodo bien"); process.exit(fallos ? 1 : 0);
})();
