// v244: comprueba que la letra que va dentro del PDF de «Mis incentivos» tiene todas las letras
// de los textos del PDF en cada idioma (si falta una, en Chrome y Android sale en blanco).
// Uso: node pruebas/letra-pdf.cjs
const fs = require("fs"), path = require("path"), vm = require("vm");
const RAIZ = path.join(__dirname, "..");
let mal = 0;
const falla = (m) => { mal++; console.log("MAL: " + m); };

// 1) Textos del PDF (PDF_TXT de ganancias.js)
const g = fs.readFileSync(path.join(RAIZ, "ganancias.js"), "utf8");
const ini = g.indexOf("const PDF_TXT = {");
const fin = g.lastIndexOf("}", g.indexOf("// Idioma del PDF", ini));
if (ini < 0 || fin < 0) { console.log("MAL: no encuentro PDF_TXT en ganancias.js"); process.exit(1); }
const PDF_TXT = vm.runInNewContext("(" + g.slice(ini + "const PDF_TXT = ".length, fin + 1) + ")");

// 2) Letras que el PDF puede escribir: windows-1252 + las de EXTRA (config.js)
const c = fs.readFileSync(path.join(RAIZ, "config.js"), "utf8");
const EXTRA = (c.match(/const EXTRA = "([^"]+)"/) || [])[1] || "";
const LLANA = (c.match(/LLANA = "([^"]+)"/) || [])[1] || "";
if (!EXTRA || EXTRA.length !== LLANA.length) falla("EXTRA y LLANA de config.js no cuadran");
const W = new TextDecoder("windows-1252");
const win = new Set();
for (let b = 32; b < 256; b++) { const ch = W.decode(new Uint8Array([b])); if (!/[\u007f-\u009f\ufffd]/.test(ch)) win.add(ch); }

// 3) Letras que tiene cada fuente (tabla cmap 3,1 formato 4)
function letras(archivo) {
  const d = fs.readFileSync(archivo), n = d.readUInt16BE(4), t = {};
  for (let i = 0; i < n; i++) { const o = 12 + i * 16; t[d.toString("latin1", o, o + 4)] = d.readUInt32BE(o + 8); }
  const cm = t.cmap, nt = d.readUInt16BE(cm + 2); let sub = -1;
  for (let i = 0; i < nt; i++) { const o = cm + 4 + i * 8; if (d.readUInt16BE(o) === 3 && d.readUInt16BE(o + 2) === 1) sub = cm + d.readUInt32BE(o + 4); }
  if (sub < 0 || d.readUInt16BE(sub) !== 4) throw new Error("sin cmap 3,1 formato 4");
  const seg = d.readUInt16BE(sub + 6) / 2, fins = sub + 14, inis = fins + seg * 2 + 2, deltas = inis + seg * 2, rangos = deltas + seg * 2;
  const tiene = new Set();
  for (let s = 0; s < seg; s++) {
    const e = d.readUInt16BE(fins + s * 2), a = d.readUInt16BE(inis + s * 2), dl = d.readInt16BE(deltas + s * 2), ro = d.readUInt16BE(rangos + s * 2);
    for (let cp = a; cp <= e && cp !== 0xffff; cp++) {
      let gid;
      if (!ro) gid = (cp + dl) & 0xffff;
      else { const p = rangos + s * 2 + ro + (cp - a) * 2; gid = d.readUInt16BE(p); if (gid) gid = (gid + dl) & 0xffff; }
      if (gid) tiene.add(String.fromCodePoint(cp));
    }
  }
  return tiene;
}
const FUENTES = ["fuentes/pdf/letra-pdf-regular.ttf", "fuentes/pdf/letra-pdf-bold.ttf"];
const fuentes = FUENTES.map(f => { try { return [f, letras(path.join(RAIZ, f))]; } catch (e) { falla(f + ": " + e.message); return [f, new Set()]; } });

// 4) Cada letra de cada idioma: que el PDF la sepa escribir y que esté en las dos fuentes
// (los números y signos que pinta el código: € · – … y los de las fechas)
const FIJO = "0123456789 ,.:;/+-–—·…€%()«»'’\"“”ªº";
for (const [idi, txt] of Object.entries(PDF_TXT)) {
  const todas = new Set([...Object.values(txt).join("") + FIJO].filter(ch => ch !== "\n"));
  // también los meses y días de la semana que pone el navegador en ese idioma
  for (let m = 0; m < 12; m++) {
    const f = new Date(Date.UTC(2026, m, 3 + m, 12));
    [{ month: "long" }, { month: "short" }, { weekday: "long" }, { weekday: "short" }].forEach(o => { for (const ch of f.toLocaleDateString(idi, { ...o, timeZone: "UTC" })) todas.add(ch); });
  }
  for (const ch of todas) {
    if (ch === " " || ch === " ") continue; // espacios finos: el PDF los cambia por espacio normal
    if (!win.has(ch) && !EXTRA.includes(ch)) { falla(`${idi}: «${ch}» (U+${ch.codePointAt(0).toString(16)}) no se puede escribir en el PDF`); continue; }
    for (const [f, t] of fuentes) if (!t.has(ch)) falla(`${idi}: «${ch}» no está en ${f}`);
  }
}
// 5) Todas las de EXTRA y windows-1252 están en las fuentes
for (const [f, t] of fuentes) for (const ch of [...EXTRA, ...win]) if (ch !== " " && ch !== "­" && !t.has(ch)) falla(`«${ch}» (U+${ch.codePointAt(0).toString(16)}) no está en ${f}`);

console.log(mal ? `${mal} fallos` : `Letra del PDF: bien (${Object.keys(PDF_TXT).join(", ")})`);
process.exit(mal ? 1 : 0);
