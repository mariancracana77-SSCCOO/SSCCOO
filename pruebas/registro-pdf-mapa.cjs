// v271: mapa de fondo en el PDF de la ruta (solo se piden teselas de la zona, nunca los puntos; caché en el móvil; sin conexión, sale la ruta sola)
// node pruebas/registro-pdf-mapa.cjs [carpeta para capturas]
process.env.TZ = "Europe/Madrid";
const { chromium } = require("playwright"), fs = require("fs"), os = require("os"), path = require("path"), zlib = require("zlib");
const MOCK = fs.readFileSync(__dirname + "/mock-supabase.js", "utf8"), BASE = process.env.BASE || "http://localhost:8765/";
let mal = 0; const ok = (c, t) => { if (!c) mal++; console.log((c ? "bien: " : "FALLA: ") + t); };
// Tesela de prueba: cuadros de dos colores con una cruz gris en el centro (PNG hecho aquí, sin dependencias)
function png(r, g, b) {
  const W = 256, raw = Buffer.alloc((W * 3 + 1) * W);
  for (let y = 0; y < W; y++) { raw[y * (W * 3 + 1)] = 0; for (let x = 0; x < W; x++) { const o = y * (W * 3 + 1) + 1 + x * 3, l = Math.abs(x - 128) < 2 || Math.abs(y - 128) < 2; raw[o] = l ? 120 : r; raw[o + 1] = l ? 120 : g; raw[o + 2] = l ? 120 : b; } }
  const crc = (buf) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } c = 0xffffffff; for (const v of buf) c = t[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (ty, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(ty), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(W, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ih), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const A = png(200, 225, 200), B = png(225, 205, 170);
(async () => {
  const OUT = process.argv[2] || os.tmpdir() + "/";
  const b = await chromium.launch();
  const T0 = new Date("2026-12-04T06:00:00+01:00").getTime();
  async function hazPDF(conRed, nombre, paso = [0.00012, 0.00016]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block", acceptDownloads: true, timezoneId: "Europe/Madrid" });
    await ctx.route("**/lib/supabase.js*", r => r.fulfill({ contentType: "application/javascript", body: MOCK }));
    const pedidas = [];
    await ctx.route("https://tile.openstreetmap.org/**", r => { pedidas.push(r.request().url()); if (!conRed) return r.abort();
      const m = r.request().url().match(/(\d+)\/(\d+)\/(\d+)\.png$/); r.fulfill({ contentType: "image/png", headers: { "Access-Control-Allow-Origin": "*" }, body: (+m[2] + +m[3]) % 2 ? A : B }); });
    await ctx.addInitScript(([T0, paso]) => {
      localStorage.setItem("ccoo-registro-modo", "todo");
      localStorage.setItem("ccoo-registro", JSON.stringify({ v: 1, log: [{ k: "c", s: T0 }, { k: "r", s: T0 + 2 * 3600e3 }, { k: "c", s: T0 + 2.75 * 3600e3 }], seq: 1 }));
      const r = indexedDB.open("ccoo-ruta", 1); r.onupgradeneeded = () => r.result.createObjectStore("p", { keyPath: "t" });
      r.onsuccess = () => { const s = r.result.transaction("p", "readwrite").objectStore("p"); for (let i = 0; i < 240; i++) s.put({ t: T0 + i * 60000, la: +(41.97 + i * paso[0]).toFixed(6), lo: +(2.80 + i * paso[1]).toFixed(6), ac: 10 }); };
    }, [T0, paso]);
    const p = await ctx.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("console", m => { if (m.type() === "error" && !/ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await p.clock.install({ time: T0 + 4 * 3600e3 });
    await p.goto(BASE + "index.html#registro"); await p.clock.runFor(2500);
    await p.evaluate(() => { document.getElementById("rg-pdfc").open = true; });
    const [d] = await Promise.all([p.waitForEvent("download", { timeout: 60000 }), p.click("#rg-pdf"), (async () => { for (let i = 0; i < 40; i++) await p.clock.runFor(500); })()]);
    const f = path.join(OUT, nombre); await d.saveAs(f);
    await ctx.close(); return { txt: fs.readFileSync(f, "latin1"), pedidas, errs, f };
  }
  const r1 = await hazPDF(true, "rg-pdf-mapa.pdf");
  const zoom = (r) => +((r.pedidas[0] || "").match(/org\/(\d+)\//) || [0, 0])[1], ancho = (r) => Math.max(0, ...[...r.txt.matchAll(/\/Subtype \/Image \/Width (\d+)/g)].map(m => +m[1]));
  ok(r1.pedidas.length > 0 && r1.pedidas.length <= 30, "se piden pocas teselas (" + r1.pedidas.length + ", zoom " + zoom(r1) + ")");
  ok(ancho(r1) >= 740, "mapa nítido a todo el ancho (" + ancho(r1) + " px)");
  ok(/\(S\) Tj/.test(r1.txt) && /\(L\) Tj/.test(r1.txt) && /1 1 1 RG 5\.6 w/.test(r1.txt), "ruta gruesa con borde y salida S / llegada L");
  ok(r1.pedidas.every(u => /^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/.test(u)), "solo se piden teselas: ninguna URL lleva puntos de la ruta");
  ok(/\/Subtype \/Image \/Width \d+ \/Height \d+/.test(r1.txt) && /\/Im3 Do/.test(r1.txt), "el PDF lleva el mapa de fondo");
  ok(r1.txt.includes("OpenStreetMap"), "con la atribución de OpenStreetMap");
  ok(/\[3 3\] 0 d|0\.118 0\.31 0\.612 RG/.test(r1.txt), "la ruta va encima");
  ok(!r1.errs.length, "sin errores: " + r1.errs.join(" | "));
  const larga = await hazPDF(true, "rg-pdf-larga.pdf", [0.00055, 0.0007]); // unos 18 km en diagonal
  const corta = await hazPDF(true, "rg-pdf-corta.pdf", [0.000012, 0.000016]); // unos 400 m
  ok(larga.pedidas.length <= 30 && corta.pedidas.length <= 30 && zoom(corta) > zoom(r1) && zoom(r1) > zoom(larga), "zoom según la ruta: larga " + zoom(larga) + ", media " + zoom(r1) + ", corta " + zoom(corta));
  const r2 = await hazPDF(false, "rg-pdf-sinred.pdf");
  ok(!/\/Im3 Do/.test(r2.txt) && /0\.118 0\.31 0\.612 RG/.test(r2.txt), "sin conexión: sale la ruta sola, no en blanco");
  ok(/no se ha podido cargar/.test(r2.txt), "sin conexión: con el aviso");
  ok(!r2.errs.length, "sin errores sin conexión: " + r2.errs.join(" | "));
  await b.close(); console.log(mal ? "MAL: " + mal : "TODO BIEN"); process.exit(mal ? 1 : 0);
})();
