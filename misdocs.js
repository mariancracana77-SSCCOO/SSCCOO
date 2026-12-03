// Mis documentos (Zona Conductores, junto a Mis descansos y Mis incentivos; v265, encargo del Coordinador pedido por
// Lorena el 3/12/2026). Caducidades del conductor: carnet, CAP, tarjeta de tacógrafo, reconocimiento médico, DNI,
// pasaporte, ADR, ITV y revisión del tacógrafo del camión, y otros con nombre libre.
// Todo se guarda SOLO en este móvil: la lista en localStorage «ccoo-misdocs» {v: 1, seq, docs: [{id, tipo, nombre,
// cad: "AAAA-MM-DD", aviso (días antes: 7, 15, 30, 60, 90 o 180; por defecto 30), nota, creado}], archivo} y la foto de cada documento (opcional) en IndexedDB «ccoo-misdocs-fotos»
// (almacén «fotos», clave = id), reducida con un canvas (también quita los datos de la foto: EXIF, posición). Nada va
// a Supabase.
// Avisos: sin servidor la web no puede avisar con la app cerrada. Por eso: (1) al abrir la web, si algo está dentro del
// aviso que eligió el conductor o ya ha caducado, sale una banda arriba en Inicio (se puede cerrar hasta el día siguiente); (2) «Añadir a mi
// calendario» hace un archivo .ics con eventos de día entero el día del aviso elegido, una semana antes y el mismo día (con
// alarma a las 9), y el calendario
// del móvil avisa aunque la web esté cerrada. Copia en archivo (JSON con las fotos) y recuperar (solo añade).
// Todo lo escrito por el conductor se pinta con esc() y lleva translate="no". Cuentas sin pantalla en «MisDocsCuentas»
// (las prueba pruebas/misdocs.cjs).
// v265, segunda vuelta (Lorena, 3/12/2026: «que pueda subir fotos o archivos… que aparezca algo como quiero añadir mi tal…
// por apartados… y ten en cuenta las traducciones»; el padre: «con foto si se puede a la hora de subir documentos»):
// botones rápidos «Mi carnet», «Mi CAP»…; el formulario sale al elegir uno, con «Hacer una foto» y «Elegir foto o PDF»
// (el PDF se guarda tal cual, hasta 5 MB, en el mismo almacén que las fotos); la ayuda, el calendario y la copia van plegados.
// Traducción con ZonaIdioma (grupo «misdocs» de la función traducir): textos en T("...") y entre /* textos */.
(function () {
  let repinta = null;
  const ZI = typeof ZonaIdioma === "function" && document.getElementById("v-misdocs") ? ZonaIdioma("misdocs", "v-misdocs", () => { if (repinta) repinta(); }) : null;
  const T = ZI ? ZI.T : (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m);
  const KEY = "ccoo-misdocs", VISTO = "ccoo-misdocs-visto", TOPE = 60, APP = "ccoo-misdocs";
  // [id, nombre, ayuda, botón, icono]. Plazos orientativos: la fecha la pone cada uno mirando su documento.
  /* textos */
  const TIPOS = [
    ["carnet", "Carnet de conducir (C / C+E)", "Dura 5 años hasta los 65 y 3 años desde los 65. Se renueva con el reconocimiento en un centro de conductores, y se puede hacer antes de que caduque.", "Mi carnet de conducir", "volante"],
    ["cap", "CAP (tarjeta de cualificación)", "Dura 5 años. Para renovarlo hay que hacer el curso de 35 horas antes de que caduque: busca centro con tiempo.", "Mi CAP", "texto"],
    ["tacografo", "Tarjeta de tacógrafo", "Dura 5 años. Pide la nueva al menos 15 días hábiles antes de que caduque para no quedarte sin ella.", "Mi tarjeta de tacógrafo", "reloj"],
    ["medico", "Reconocimiento médico", "Si el médico te dio menos tiempo del normal, pon la fecha que te dieron.", "Mi reconocimiento médico", "salud"],
    ["adr", "Carnet ADR", "Dura 5 años. Se renueva con un curso y un examen antes de que caduque.", "Mi carnet ADR", "alerta"],
    ["dni", "DNI", "Para viajes fuera de España lo pueden pedir en cualquier control.", "Mi DNI", "archivo"],
    ["pasaporte", "Pasaporte", "Hace falta para países de fuera de la Unión Europea, como el Reino Unido.", "Mi pasaporte", "idioma"],
    ["itv", "ITV del camión", "Mira la fecha en la tarjeta ITV o en la pegatina del cristal.", "La ITV del camión", "martillos"],
    ["revtaco", "Revisión del tacógrafo del camión", "Mira la fecha en la placa del tacógrafo (suele estar en la puerta o junto al aparato).", "La revisión del tacógrafo", "reloj2"],
    ["otro", "Otro documento", "", "Otro documento", "mas"],
  ];
  /* fin textos */
  // Cuánto antes avisa (lo elige el conductor en cada documento; lo pidió el padre: «pongo yo cuánto tiempo antes»)
  /* textos */ const AVISO_OPC = [[7, "1 semana antes"], [15, "15 días antes"], [30, "1 mes antes"], [60, "2 meses antes"], [90, "3 meses antes"], [180, "6 meses antes"]]; /* fin textos */
  const AVISO_DEF = 30;
  const avisoDe = (d) => AVISO_OPC.some(o => o[0] === +(d && d.aviso)) ? +d.aviso : AVISO_DEF;
  const avisoTxt = (n) => T((AVISO_OPC.find(o => o[0] === n) || AVISO_OPC[2])[1]);
  const LARGO = { nombre: 60, nota: 300 };
  const txt = (x, n) => String(x ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, n);
  const tipo = (id) => TIPOS.find(t => t[0] === id) || TIPOS[TIPOS.length - 1];
  const nombreDe = (d) => d.tipo === "otro" ? (d.nombre || T("Otro documento")) : T(tipo(d.tipo)[1]) + (d.nombre ? " · " + d.nombre : "");
  const fechaOk = (s) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return false; const [y, m, d] = s.split("-").map(Number); const f = new Date(y, m - 1, d); return y >= 1990 && y <= 2100 && f.getMonth() === m - 1 && f.getDate() === d; };
  const aFecha = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const loc = () => (typeof miIdioma === "function" && miIdioma()) || "es-ES";
  const iso = (f) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
  const nuevoId = () => "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  // Días que faltan (negativo = caducado), contando días del calendario (sin líos con el cambio de hora)
  function dias(cad, hoy = new Date()) {
    const a = aFecha(cad), b = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    return Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5);
  }
  // nivel: rojo (caducado o ya dentro del aviso elegido), naranja (se acerca), verde
  function nivel(n, av = AVISO_DEF) { return n <= av ? "rojo" : n <= Math.max(90, 2 * av) ? "naranja" : "verde"; }
  function cuanto(n) {
    if (n < 0) return n === -1 ? T("Caducó ayer") : T("Caducó hace {n} días", { n: -n });
    if (n === 0) return T("Caduca hoy");
    if (n === 1) return T("Caduca mañana");
    if (n <= 90) return T("Caduca en {n} días", { n });
    const m = Math.round(n / 30.44);
    return m < 24 ? T("Caduca en {n} meses", { n: m }) : T("Caduca en {n} años", { n: Math.floor(n / 365.25) });
  }
  function limpia(d) {
    if (!d || typeof d !== "object") return null;
    const t = tipo(String(d.tipo || "otro"))[0];
    if (!fechaOk(d.cad)) return null;
    const id = /^[a-z0-9]{4,30}$/.test(String(d.id || "")) ? d.id : nuevoId();
    const nombre = txt(d.nombre, LARGO.nombre);
    if (t === "otro" && !nombre) return null;
    return { id, tipo: t, nombre, cad: d.cad, aviso: avisoDe(d), nota: txt(d.nota, LARGO.nota), creado: Number.isFinite(d.creado) ? d.creado : Date.now() };
  }
  const ordena = (l) => l.slice().sort((a, b) => a.cad < b.cad ? -1 : a.cad > b.cad ? 1 : nombreDe(a).localeCompare(nombreDe(b), "es"));
  // Lo que ya está dentro del aviso elegido (o caducado), para la banda de Inicio
  const pronto = (l, hoy) => ordena(l).filter(d => dias(d.cad, hoy) <= avisoDe(d));
  // Días antes en que avisa el calendario: el elegido, una semana antes y el mismo día
  const avisosDe = (d) => [...new Set([avisoDe(d), 7, 0])].sort((a, b) => b - a);
  // Calendario .ics: eventos de día entero con aviso a las 9 de la mañana (solo los que aún no han pasado)
  const escI = (t) => String(t || "").replace(/([,;\\])/g, "\\$1").replace(/\r?\n/g, "\\n");
  const diaIcs = (f) => iso(f).replace(/-/g, "");
  function ics(l, ahora = new Date()) {
    const sello = ahora.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    const out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CCOO Calsina Carre//Mis documentos//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Mis documentos"];
    let n = 0;
    for (const d of ordena(l)) {
      const cad = aFecha(d.cad), nom = nombreDe(d);
      for (const a of avisosDe(d)) {
        const f = new Date(cad.getFullYear(), cad.getMonth(), cad.getDate() - a);
        if (dias(iso(f), ahora) < 0) continue;
        const sig = new Date(f.getFullYear(), f.getMonth(), f.getDate() + 1);
        const t = a === 0 ? T("Hoy caduca: {d}", { d: nom }) : T("{d}: caduca en {c}", { d: nom, c: a === 7 ? T("1 semana") : a % 30 === 0 ? (a === 30 ? T("1 mes") : T("{n} meses", { n: a / 30 })) : T("{n} días", { n: a }) });
        out.push("BEGIN:VEVENT", `UID:misdocs-${d.id}-${a}@derechoenruta.app`, `DTSTAMP:${sello}`, `DTSTART;VALUE=DATE:${diaIcs(f)}`, `DTEND;VALUE=DATE:${diaIcs(sig)}`,
          `SUMMARY:${escI(t)}`, `DESCRIPTION:${escI(`${T("Caduca el {f}.", { f: cad.toLocaleDateString(loc()) })} ${tipo(d.tipo)[2] ? T(tipo(d.tipo)[2]) : ""}`.trim())}`, "TRANSP:TRANSPARENT",
          "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escI(t)}`, "TRIGGER;RELATED=START:PT9H", "END:VALARM", "END:VEVENT");
        n++;
      }
    }
    out.push("END:VCALENDAR");
    // Líneas de 75 octetos como mucho (norma del formato)
    const plega = (s) => { const r = []; let cur = ""; for (const ch of s) { if (new TextEncoder().encode(cur + ch).length > (r.length ? 74 : 75)) { r.push(cur); cur = ch; } else cur += ch; } r.push(cur); return r.join("\r\n "); };
    return { texto: out.map(plega).join("\r\n") + "\r\n", eventos: n };
  }
  // Junta lo de un archivo con lo que hay: solo añade (por id; si el id ya está, no se toca)
  function junta(actual, traidos) {
    const ids = new Set(actual.map(d => d.id)), nuevos = [];
    for (const x of Array.isArray(traidos) ? traidos : []) { const d = limpia(x); if (d && !ids.has(d.id)) { ids.add(d.id); nuevos.push(d); } }
    return { docs: actual.concat(nuevos).slice(0, TOPE), nuevos };
  }
  window.MisDocsCuentas = { TIPOS, AVISO_OPC, avisoDe, avisosDe, dias, nivel, cuanto, limpia, pronto, ics, junta, fechaOk };

  const $ = (i) => document.getElementById(i);
  // ---------- Datos ----------
  let st = { v: 1, seq: 0, docs: [], archivo: 0 };
  function lee() {
    try {
      const g = JSON.parse(localStorage.getItem(KEY) || "null");
      if (g && Array.isArray(g.docs)) st = { v: 1, seq: Number(g.seq) || 0, docs: g.docs.map(limpia).filter(Boolean).slice(0, TOPE), archivo: Number(g.archivo) || 0 };
    } catch (e) { /* datos rotos: se queda la lista vacía, el texto guardado no se toca hasta que se guarde algo */ }
  }
  function guarda() {
    st.seq++;
    try { localStorage.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { return false; }
  }
  lee();

  // ---------- Banda en Inicio (también sin abrir la pestaña) ----------
  function banda() {
    const ini = $("v-inicio"); if (!ini) return;
    let b = $("md-banda");
    const hoy = iso(new Date());
    let visto = ""; try { visto = localStorage.getItem(VISTO) || ""; } catch (e) { /* sin almacenamiento */ }
    const l = pronto(st.docs);
    if (!l.length || visto === hoy) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "md-banda"; b.className = "md-banda"; b.setAttribute("role", "status"); ini.prepend(b); }
    const lin = l.slice(0, 3).map(d => `<li><b translate="no">${esc(nombreDe(d))}</b>: ${esc(cuanto(dias(d.cad)).toLowerCase())}</li>`).join("");
    b.innerHTML = `<p>${icono("alerta", "p")}<span><b>${esc(T("Mis documentos"))}:</b> ${esc(l.length === 1 ? T("tienes uno que caduca pronto") : T("tienes {n} que caducan pronto", { n: l.length }))}</span></p><ul>${lin}</ul>
      <div class="md-banda-acc"><a class="btn zc-btn" href="#misdocs">${esc(T("Ver mis documentos"))}</a><button type="button" class="btn sec" data-md-visto>${esc(T("Hoy no me lo digas más"))}</button></div>`;
  }
  document.addEventListener("click", (ev) => {
    if (ev.target.closest?.("[data-md-visto]")) { try { localStorage.setItem(VISTO, iso(new Date())); } catch (e) { /* sin almacenamiento */ } banda(); }
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", banda); else banda();
  addEventListener("storage", (ev) => { if (ev.key === KEY) { lee(); banda(); if ($("v-misdocs")) pinta(); } });

  if (!$("v-misdocs")) return;
  // ---------- Fotos y PDF (IndexedDB, opcionales; clave = id del documento) ----------
  // Hasta 2 por documento (lo pensamos por el carnet y el DNI: delante y detrás). Clave en IndexedDB: id (la 1.ª) e id + "-2" (la 2.ª).
  const ADJ = new Map(), URLS = new Map(); // clave -> "foto" | "pdf"
  const CARAS = [1, 2], clave = (id, n) => n === 1 ? id : id + "-2", deClave = (k) => String(k).replace(/-2$/, "");
  const PDF_MAX = 5 * 1024 * 1024;
  let fotoBD = null;
  function bd() {
    if (fotoBD) return fotoBD;
    fotoBD = new Promise((ok, mal) => {
      try {
        const r = indexedDB.open("ccoo-misdocs-fotos", 1);
        r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("fotos")) r.result.createObjectStore("fotos"); };
        r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
      } catch (e) { mal(e); }
    });
    fotoBD.catch(() => { fotoBD = null; });
    return fotoBD;
  }
  async function fotoOp(modo, fn) {
    const db = await bd();
    return new Promise((ok, mal) => {
      const tx = db.transaction("fotos", modo), s = tx.objectStore("fotos");
      let res; const r = fn(s); if (r) r.onsuccess = () => { res = r.result; };
      tx.oncomplete = () => ok(res); tx.onerror = () => mal(tx.error); tx.onabort = () => mal(tx.error);
    });
  }
  const fotoLee = (id) => fotoOp("readonly", s => s.get(id));
  const fotoPon = (id, b) => fotoOp("readwrite", s => s.put(b, id));
  const fotoQuita = (id) => fotoOp("readwrite", s => s.delete(id));
  const clase = (b) => b && b.type === "application/pdf" ? "pdf" : "foto";
  const soltar = (id) => { const u = URLS.get(id); if (u) { URL.revokeObjectURL(u); URLS.delete(id); } };
  async function cargaFotos() {
    try {
      const db = await bd();
      const todo = await new Promise((ok, mal) => {
        const out = [], tx = db.transaction("fotos", "readonly"), c = tx.objectStore("fotos").openCursor();
        c.onsuccess = () => { const k = c.result; if (k) { out.push([k.key, clase(k.value)]); k.continue(); } };
        tx.oncomplete = () => ok(out); tx.onerror = () => mal(tx.error); tx.onabort = () => mal(tx.error);
      });
      ADJ.clear(); (todo || []).forEach(([k, c]) => { if (st.docs.some(d => d.id === deClave(k))) ADJ.set(k, c); });
    } catch (e) { ADJ.clear(); }
  }
  function reduce(archivo, lado = 1600, calidad = 0.85) {
    return new Promise((ok, mal) => {
      const u = URL.createObjectURL(archivo), im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(u);
        const k = Math.min(1, lado / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(b => b ? ok(b) : mal(new Error("sin foto")), "image/jpeg", calidad);
      };
      im.onerror = () => { URL.revokeObjectURL(u); mal(new Error("no es una foto")); };
      im.src = u;
    });
  }
  // Un PDF de verdad empieza por «%PDF»
  const esPdf = async (b) => { try { return new TextDecoder().decode(await b.slice(0, 5).arrayBuffer()).startsWith("%PDF"); } catch (e) { return false; } };
  const aTexto = (b) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => mal(r.error); r.readAsDataURL(b); });
  // De «data:…;base64,…» a archivo, sin fetch (la CSP no deja pedir data:)
  const deTexto = async (t) => { const [cab, b64] = t.split(","), bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: cab.slice(5).split(";")[0] }); };
  const urlDe = async (id) => { if (!URLS.has(id)) { const b = await fotoLee(id); if (!b) return null; URLS.set(id, URL.createObjectURL(b)); } return URLS.get(id); };
  async function pintaFotos() {
    for (const el of $("md-lista").querySelectorAll("[data-foto-de]")) {
      const id = el.dataset.fotoDe; let u = null;
      try { u = await urlDe(id); } catch (e) { /* sin archivo */ }
      if (!u || !el.isConnected) continue;
      if (el.tagName === "IMG") el.src = u; else el.href = u;
    }
  }
  const kb = (n) => n >= 1048576 ? (n / 1048576).toLocaleString(loc(), { maximumFractionDigits: 1 }) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

  // ---------- Pantalla ----------
  const msg = (t, mal) => { const m = $("md-msg"); m.textContent = t; m.classList.toggle("zc-error", !!mal); };
  let editando = null, borrando = null, tipoSel = "carnet";
  // Lo elegido en el formulario y aún sin guardar, por cara: {blob, clase, nombre}; quitar[n] = quitar la que ya tenía
  let nuevo = { 1: null, 2: null }, quitar = { 1: false, 2: false }, vistas = [];
  const tiene = (n) => !!nuevo[n] || (!!editando && ADJ.has(clave(editando, n)) && !quitar[n]);
  function pintaRapidos() {
    $("md-rapidos").innerHTML = TIPOS.map(([id, , , boton, ic]) => {
      const ya = id !== "otro" && st.docs.some(d => d.tipo === id);
      return `<button type="button" class="md-rapido${ya ? " md-ya" : ""}" data-md-nuevo="${esc(id)}">${icono(ic)}<span>${esc(T(boton))}</span>${ya ? `<small>${icono("check", "p")}${esc(T("Ya apuntado"))}</small>` : ""}</button>`;
    }).join("");
  }
  function ayudaTipo() {
    const t = tipo(tipoSel);
    $("md-ayuda").textContent = t[2] ? T(t[2]) : ""; $("md-ayuda-caja").hidden = !t[2];
    $("md-nombre-l").textContent = tipoSel === "otro" ? T("Nombre del documento") : T("Detalle (si quieres)");
    $("md-nombre").placeholder = tipoSel === "otro" ? T("Ej.: seguro del camión") : T("Ej.: C+E");
    $("md-form-t").textContent = (editando ? T("Cambiar: {d}", { d: nombreDe(st.docs.find(x => x.id === editando) || { tipo: tipoSel, nombre: "" }) }) : T("Añadir: {d}", { d: T(t[1]) }));
  }
  function pintaAdj() {
    const v = $("md-adj-ver");
    vistas.forEach(u => URL.revokeObjectURL(u)); vistas = [];
    const filas = CARAS.filter(tiene).map(n => {
      const x = nuevo[n], c = x ? x.clase : ADJ.get(clave(editando, n));
      const quien = n === 1 ? T("1.ª") : T("2.ª");
      const texto = x ? (c === "foto" ? T("{q} foto lista", { q: quien }) : T("{q}: PDF listo ({n})", { q: quien, n: x.nombre })) + " · " + kb(x.blob.size)
        : (c === "pdf" ? T("{q}: ya tiene un PDF", { q: quien }) : T("{q}: ya tiene una foto", { q: quien }));
      let img = "";
      if (x && c === "foto") { const u = URL.createObjectURL(x.blob); vistas.push(u); img = `<img class="md-mini" data-vista="${vistas.length - 1}" alt="${esc(T("Foto elegida"))}">`; }
      return `<div class="md-adj-fila">${img || icono(c === "pdf" ? "pdf" : "imagen")}<span>${esc(texto)}</span><button type="button" class="btn sec" data-md-sinadj="${n}">${esc(T("Quitar"))}</button></div>`;
    });
    v.innerHTML = filas.join("");
    v.querySelectorAll("img[data-vista]").forEach(i => { i.src = vistas[+i.dataset.vista]; });
    v.hidden = !filas.length;
    const llenas = CARAS.filter(tiene).length;
    $("md-adj-botones").hidden = llenas >= 2;
    $("md-adj-pista").textContent = llenas === 0 ? T("Puedes poner hasta 2: por ejemplo, delante y detrás.") : llenas === 1 ? T("Si quieres, añade la otra cara (la de detrás).") : T("Ya tiene las 2. Para cambiar una, quítala primero.");
  }
  function abre(t, id) {
    editando = id || null; tipoSel = t; nuevo = { 1: null, 2: null }; quitar = { 1: false, 2: false };
    const d = id ? st.docs.find(x => x.id === id) : null;
    $("md-nombre").value = d ? d.nombre : ""; $("md-cad").value = d ? d.cad : ""; $("md-nota").value = d ? d.nota : ""; $("md-aviso").value = String(d ? avisoDe(d) : AVISO_DEF);
    $("md-guardar").querySelector("span").textContent = d ? T("Guardar los cambios") : T("Guardar documento");
    $("md-nombre-caja").hidden = false;
    ayudaTipo(); pintaAdj();
    $("md-anadir").hidden = true; $("md-form").hidden = false;
    $("md-form").scrollIntoView({ block: "start" });
    (t === "otro" && !d ? $("md-nombre") : $("md-cad")).focus();
  }
  function cierra() {
    editando = null; nuevo = { 1: null, 2: null }; quitar = { 1: false, 2: false }; pintaAdj();
    $("md-form").hidden = true; $("md-anadir").hidden = false;
  }
  function pinta() {
    const l = ordena(st.docs);
    $("md-vacio").textContent = l.length ? T("Toca el que quieras añadir.") : T("Aún no has apuntado ningún documento. Toca el que quieras añadir.");
    $("md-cal").disabled = !l.length; $("md-archivo").disabled = !l.length;
    $("md-lista").innerHTML = l.map(d => {
      const n = dias(d.cad), av = avisoDe(d), nv = nivel(n, av), t = tipo(d.tipo), caras = CARAS.filter(c => ADJ.has(clave(d.id, c)));
      const conf = borrando === d.id ? `<div class="md-confirma" role="alert"><p>${esc(T("¿Seguro que quieres borrar «{d}»? No se puede deshacer.", { d: nombreDe(d) }))}</p>
        <button type="button" class="btn zc-btn" data-md-si="${esc(d.id)}">${esc(T("Sí, borrar"))}</button> <button type="button" class="btn sec" data-md-no>${esc(T("No"))}</button></div>` : "";
      return `<li class="md-doc md-${nv}" id="md-${esc(d.id)}">
        <div class="md-cab"><span class="md-punto" aria-hidden="true"></span><div><b translate="no">${esc(nombreDe(d))}</b>
          <span class="md-cuando">${esc(cuanto(n))}</span><small>${esc(T("Caduca el {f}", { f: aFecha(d.cad).toLocaleDateString(loc(), { day: "numeric", month: "long", year: "numeric" }) }))}</small><small class="md-aviso">${icono("campana", "p")}${esc(T("Te aviso {c}", { c: avisoTxt(av) }))}</small></div></div>
        ${d.nota ? `<p class="md-nota" translate="no">${esc(d.nota)}</p>` : ""}
        ${caras.some(c => ADJ.get(clave(d.id, c)) === "foto") ? `<div class="md-fotos">${caras.filter(c => ADJ.get(clave(d.id, c)) === "foto").map(c => `<a data-foto-de="${esc(clave(d.id, c))}" target="_blank" rel="noopener"><img class="md-foto" data-foto-de="${esc(clave(d.id, c))}" alt="${esc(T("Foto de {d}", { d: nombreDe(d) }))}"></a>`).join("")}</div>` : ""}
        ${n <= Math.max(90, av) && t[2] ? `<details class="md-plega md-info"><summary>${esc(T("Cómo se renueva"))}</summary><p class="zc-pista">${esc(T(t[2]))}</p></details>` : ""}
        <div class="md-acc">
          ${caras.filter(c => ADJ.get(clave(d.id, c)) === "pdf").map((c, i, l) => `<a class="btn sec" data-foto-de="${esc(clave(d.id, c))}" download="${esc((nombreDe(d).replace(/[^\p{L}\p{N} .+-]/gu, "").trim() || "documento") + (c === 2 ? " 2" : "") + ".pdf")}" target="_blank" rel="noopener">${icono("pdf", "p")}${esc(l.length > 1 ? T("Ver el PDF {n}", { n: i + 1 }) : T("Ver el PDF"))}</a>`).join("")}
          <button type="button" class="btn sec" data-md-edita="${esc(d.id)}">${icono("editar", "p")}${esc(T("Cambiar"))}</button>
          <button type="button" class="btn sec" data-md-borra="${esc(d.id)}">${icono("borrar", "p")}${esc(T("Borrar"))}</button>
        </div>${conf}</li>`;
    }).join("");
    const p = pronto(st.docs);
    $("md-resumen").innerHTML = !l.length ? "" : p.length
      ? `${icono("alerta", "p")}<span>${esc(p.length === 1 ? T("Uno caduca pronto o ya ha caducado. Míralo cuanto antes.") : T("{n} caducan pronto o ya han caducado. Míralo cuanto antes.", { n: p.length }))}</span>`
      : `${icono("check", "p")}<span>${esc(T("Todo al día: nada está dentro del aviso que has elegido."))}</span>`;
    $("md-resumen").className = "md-resumen " + (p.length ? "md-rojo" : "md-verde");
    $("md-resumen").hidden = !l.length;
    pintaRapidos(); pintaCopia(); pintaFotos(); banda();
  }
  repinta = () => { pinta(); ayudaTipo(); pintaAdj(); };
  function pintaCopia() {
    $("md-copia-txt").textContent = st.archivo
      ? T("Última copia en archivo: {f}.", { f: new Date(st.archivo).toLocaleString(loc(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) })
      : T("Aún no has guardado ninguna copia en archivo.");
  }
  $("md-rapidos").addEventListener("click", (ev) => { const b = ev.target.closest("[data-md-nuevo]"); if (b) { msg(""); abre(b.dataset.mdNuevo); } });
  // Foto o PDF desde el formulario
  $("md-hacer-foto").addEventListener("click", () => $("md-cam-in").click());
  $("md-elegir").addEventListener("click", () => $("md-adj-in").click());
  async function eligeArchivo(inp) {
    const a = inp.files && inp.files[0]; inp.value = "";
    if (!a) return;
    const n = CARAS.find(c => !tiene(c));
    if (!n) { msg(T("Ya tiene las 2. Para cambiar una, quítala primero."), true); return; }
    const pdf = a.type === "application/pdf" || /\.pdf$/i.test(a.name || "");
    if (pdf) {
      if (a.size > PDF_MAX) { msg(T("Ese PDF es muy grande (más de 5 MB). Prueba con una foto del documento."), true); return; }
      if (!(await esPdf(a))) { msg(T("Ese archivo no es un PDF."), true); return; }
      nuevo[n] = { blob: new Blob([a], { type: "application/pdf" }), clase: "pdf", nombre: txt(a.name, 60) || "documento.pdf" };
    } else {
      if (!/^image\//.test(a.type || "image/")) { msg(T("Solo valen fotos o PDF."), true); return; }
      msg(T("Preparando la foto…"));
      try { nuevo[n] = { blob: await reduce(a), clase: "foto", nombre: "" }; } catch (e) { msg(T("No se ha podido abrir esa foto. Prueba con otra."), true); return; }
    }
    quitar[n] = false; msg(""); pintaAdj();
  }
  $("md-cam-in").addEventListener("change", () => eligeArchivo($("md-cam-in")));
  $("md-adj-in").addEventListener("change", () => eligeArchivo($("md-adj-in")));
  $("md-adj-ver").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-md-sinadj]"); if (!b) return;
    const n = +b.dataset.mdSinadj; if (nuevo[n]) nuevo[n] = null; else quitar[n] = true;
    // Si se quita la 1.ª y queda la 2.ª nueva, pasa a ser la 1.ª
    if (n === 1 && !tiene(1) && nuevo[2] && !(editando && ADJ.has(clave(editando, 1)) && !quitar[1])) { nuevo[1] = nuevo[2]; nuevo[2] = null; }
    pintaAdj(); $("md-elegir").focus();
  });
  $("md-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const cad = $("md-cad").value;
    if (tipoSel === "otro" && !txt($("md-nombre").value, LARGO.nombre)) { msg(T("Escribe el nombre del documento."), true); $("md-nombre").focus(); return; }
    if (!fechaOk(cad)) { msg(T("Pon la fecha de caducidad (la que viene en el documento)."), true); $("md-cad").focus(); return; }
    if (!editando && st.docs.length >= TOPE) { msg(T("Como mucho caben {n} documentos.", { n: TOPE }), true); return; }
    const d = limpia({ id: editando || nuevoId(), tipo: tipoSel, nombre: $("md-nombre").value, cad, aviso: +$("md-aviso").value, nota: $("md-nota").value, creado: Date.now() });
    const antes = st.docs.slice(), era = editando;
    if (era) { const i = st.docs.findIndex(x => x.id === era); if (i >= 0) { d.creado = st.docs[i].creado; st.docs[i] = d; } }
    else st.docs.push(d);
    if (!guarda()) { st.docs = antes; msg(T("No se ha podido guardar en este móvil. Mira si el navegador está en modo privado o sin espacio."), true); return; }
    try { navigator.storage?.persist?.(); } catch (e) { /* no pasa nada */ }
    let extra = "", mal = false, puestas = 0;
    for (const n of CARAS) {
      const k = clave(d.id, n);
      if (nuevo[n]) {
        try { await fotoPon(k, nuevo[n].blob); soltar(k); ADJ.set(k, nuevo[n].clase); puestas++; }
        catch (e) { mal = true; }
      } else if (quitar[n] && ADJ.has(k)) {
        try { await fotoQuita(k); soltar(k); ADJ.delete(k); } catch (e) { /* se queda */ }
      }
    }
    // Si quedó solo la 2.ª, se pasa a la 1.ª para que no haya huecos
    const k1 = clave(d.id, 1), k2 = clave(d.id, 2);
    if (!ADJ.has(k1) && ADJ.has(k2)) { try { const bl = await fotoLee(k2); await fotoPon(k1, bl); await fotoQuita(k2); soltar(k1); soltar(k2); ADJ.set(k1, ADJ.get(k2)); ADJ.delete(k2); } catch (e) { /* se queda como está */ } }
    if (mal) extra = T(" Pero la foto o el PDF no se ha podido guardar (¿modo privado o sin espacio?).");
    else if (puestas) extra = puestas === 2 ? T(" Con sus 2 fotos o PDF.") : T(" Con su foto o PDF.");
    msg((era ? T("Cambiado: {d}.", { d: nombreDe(d) }) : T("Guardado: {d}.", { d: nombreDe(d) })) + " " + cuanto(dias(d.cad)) + "." + extra, mal);
    cierra(); pinta();
    $("md-" + d.id)?.scrollIntoView({ block: "nearest" });
  });
  $("md-cancelar").addEventListener("click", () => { cierra(); msg(""); $("md-rapidos").querySelector("button")?.focus(); });
  $("md-lista").addEventListener("click", async (ev) => {
    const b = ev.target.closest("button"); if (!b) return;
    if (b.dataset.mdEdita) { const d = st.docs.find(x => x.id === b.dataset.mdEdita); if (d) { msg(""); abre(d.tipo, d.id); } return; }
    if (b.dataset.mdBorra) { borrando = b.dataset.mdBorra; pinta(); $("md-" + borrando)?.querySelector("[data-md-si]")?.focus(); return; }
    if (b.hasAttribute("data-md-no")) { const id = borrando; borrando = null; pinta(); $("md-" + id)?.querySelector("[data-md-borra]")?.focus(); return; }
    if (b.dataset.mdSi) {
      const id = b.dataset.mdSi, antes = st.docs.slice(), d = st.docs.find(x => x.id === id);
      st.docs = st.docs.filter(x => x.id !== id); borrando = null;
      if (!guarda()) { st.docs = antes; msg(T("No se ha podido borrar. Prueba otra vez."), true); pinta(); return; }
      for (const n of CARAS) { const k = clave(id, n); try { await fotoQuita(k); } catch (e) { /* sin foto */ } soltar(k); ADJ.delete(k); }
      if (editando === id) cierra();
      msg(T("Borrado: {d}.", { d: d ? nombreDe(d) : T("documento") })); pinta();
    }
  });

  // ---------- Calendario ----------
  const bajar = (nombre, texto, tipoMime) => {
    const u = URL.createObjectURL(new Blob([texto], { type: tipoMime })), a = document.createElement("a");
    a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  };
  $("md-cal").addEventListener("click", async () => {
    const r = ics(st.docs);
    if (!r.eventos) { msg(T("No hay avisos que poner: las fechas ya han pasado."), true); return; }
    const f = new File([r.texto], "mis-documentos.ics", { type: "text/calendar" });
    try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: "Mis documentos" }); msg(T("Listo: {n} avisos. Elige tu calendario para guardarlos.", { n: r.eventos })); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    bajar("mis-documentos.ics", r.texto, "text/calendar");
    msg(T("Archivo de calendario con {n} avisos. Ábrelo y elige tu calendario para guardarlos.", { n: r.eventos }));
  });

  // ---------- Copia en archivo ----------
  $("md-archivo").addEventListener("click", async () => {
    const fotos = {};
    for (const id of ADJ.keys()) { try { const b = await fotoLee(id); if (b) fotos[id] = await aTexto(b); } catch (e) { /* esa foto no */ } }
    const ahora = new Date();
    const datos = JSON.stringify({ app: APP, v: 1, creado: ahora.toISOString(), docs: st.docs, fotos });
    const nom = `mis-documentos-${iso(ahora)}.json`;
    let hecho = false;
    try { const f = new File([datos], nom, { type: "application/json" }); if (navigator.canShare?.({ files: [f] }) && $("md-enviar").dataset.usar === "1") { await navigator.share({ files: [f], title: "Copia de mis documentos" }); hecho = true; } } catch (e) { if (e && e.name === "AbortError") return; }
    if (!hecho) bajar(nom, datos, "application/json");
    st.archivo = Date.now(); guarda(); pintaCopia();
    msg(T("Copia guardada: {n} documentos y {f} fotos o PDF. Guárdala fuera del móvil.", { n: st.docs.length, f: Object.keys(fotos).length }));
  });
  try { if (navigator.canShare?.({ files: [new File(["x"], "x.json", { type: "application/json" })] })) $("md-enviar").hidden = false; } catch (e) { /* sin compartir */ }
  $("md-enviar").addEventListener("click", () => { $("md-enviar").dataset.usar = "1"; $("md-archivo").click(); $("md-enviar").dataset.usar = ""; });
  $("md-trae").addEventListener("click", () => $("md-trae-in").click());
  $("md-trae-in").addEventListener("change", async () => {
    const inp = $("md-trae-in"), a = inp.files && inp.files[0]; inp.value = "";
    if (!a) return;
    let g; try { g = JSON.parse(await a.text()); } catch (e) { msg(T("Ese archivo no es una copia de Mis documentos."), true); return; }
    if (!g || g.app !== APP || !Array.isArray(g.docs)) { msg(T("Ese archivo no es una copia de Mis documentos."), true); return; }
    const antes = st.docs.slice(), r = junta(st.docs, g.docs);
    st.docs = r.docs;
    if (!guarda()) { st.docs = antes; msg(T("No se ha podido guardar en este móvil."), true); return; }
    let nf = 0;
    for (const d of r.nuevos) for (const n of CARAS) {
      const k = clave(d.id, n), t = g.fotos && g.fotos[k];
      if (typeof t !== "string" || !/^data:(image\/(jpeg|png|webp)|application\/pdf);base64,/.test(t) || t.length > 8e6) continue;
      try {
        const crudo = await deTexto(t), pdf = crudo.type === "application/pdf";
        if (pdf && (crudo.size > PDF_MAX || !(await esPdf(crudo)))) continue;
        await fotoPon(k, pdf ? crudo : await reduce(crudo)); ADJ.set(k, pdf ? "pdf" : "foto"); nf++;
      } catch (e) { /* ese archivo no */ }
    }
    msg(T("Recuperado: {n} documentos y {f} fotos o PDF. Lo que ya tenías no se ha tocado.", { n: r.nuevos.length, f: nf }));
    pinta();
  });

  cargaFotos().then(pinta);
  pinta();
})();
