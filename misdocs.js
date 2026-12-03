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
(function () {
  const KEY = "ccoo-misdocs", VISTO = "ccoo-misdocs-visto", TOPE = 60, APP = "ccoo-misdocs";
  // [id, nombre, ayuda]. Plazos orientativos: la fecha la pone cada uno mirando su documento.
  const TIPOS = [
    ["carnet", "Carnet de conducir (C / C+E)", "Dura 5 años hasta los 65 y 3 años desde los 65. Se renueva con el reconocimiento en un centro de conductores, y se puede hacer antes de que caduque."],
    ["cap", "CAP (tarjeta de cualificación)", "Dura 5 años. Para renovarlo hay que hacer el curso de 35 horas antes de que caduque: busca centro con tiempo."],
    ["tacografo", "Tarjeta de tacógrafo", "Dura 5 años. Pide la nueva al menos 15 días hábiles antes de que caduque para no quedarte sin ella."],
    ["medico", "Reconocimiento médico", "Si el médico te dio menos tiempo del normal, pon la fecha que te dieron."],
    ["adr", "Carnet ADR", "Dura 5 años. Se renueva con un curso y un examen antes de que caduque."],
    ["dni", "DNI", "Para viajes fuera de España lo pueden pedir en cualquier control."],
    ["pasaporte", "Pasaporte", "Hace falta para países de fuera de la Unión Europea, como el Reino Unido."],
    ["itv", "ITV del camión", "Mira la fecha en la tarjeta ITV o en la pegatina del cristal."],
    ["revtaco", "Revisión del tacógrafo del camión", "Mira la fecha en la placa del tacógrafo (suele estar en la puerta o junto al aparato)."],
    ["otro", "Otro documento", ""],
  ];
  // Cuánto antes avisa (lo elige el conductor en cada documento; lo pidió el padre: «pongo yo cuánto tiempo antes»)
  const AVISO_OPC = [[7, "1 semana antes"], [15, "15 días antes"], [30, "1 mes antes"], [60, "2 meses antes"], [90, "3 meses antes"], [180, "6 meses antes"]];
  const AVISO_DEF = 30;
  const avisoDe = (d) => AVISO_OPC.some(o => o[0] === +(d && d.aviso)) ? +d.aviso : AVISO_DEF;
  const avisoTxt = (n) => (AVISO_OPC.find(o => o[0] === n) || AVISO_OPC[2])[1];
  const LARGO = { nombre: 60, nota: 300 };
  const txt = (x, n) => String(x ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, n);
  const tipo = (id) => TIPOS.find(t => t[0] === id) || TIPOS[TIPOS.length - 1];
  const nombreDe = (d) => d.tipo === "otro" ? (d.nombre || "Otro documento") : tipo(d.tipo)[1] + (d.nombre ? " · " + d.nombre : "");
  const fechaOk = (s) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) return false; const [y, m, d] = s.split("-").map(Number); const f = new Date(y, m - 1, d); return y >= 1990 && y <= 2100 && f.getMonth() === m - 1 && f.getDate() === d; };
  const aFecha = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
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
    if (n < 0) return n === -1 ? "Caducó ayer" : `Caducó hace ${-n} días`;
    if (n === 0) return "Caduca hoy";
    if (n === 1) return "Caduca mañana";
    if (n <= 90) return `Caduca en ${n} días`;
    const m = Math.round(n / 30.44);
    return m < 24 ? `Caduca en ${m} meses` : `Caduca en ${Math.floor(n / 365.25)} años`;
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
        const t = a === 0 ? `Hoy caduca: ${nom}` : `${nom}: caduca en ${a === 7 ? "1 semana" : a % 30 === 0 ? (a === 30 ? "1 mes" : `${a / 30} meses`) : `${a} días`}`;
        out.push("BEGIN:VEVENT", `UID:misdocs-${d.id}-${a}@derechoenruta.app`, `DTSTAMP:${sello}`, `DTSTART;VALUE=DATE:${diaIcs(f)}`, `DTEND;VALUE=DATE:${diaIcs(sig)}`,
          `SUMMARY:${escI(t)}`, `DESCRIPTION:${escI(`Caduca el ${cad.toLocaleDateString("es-ES")}. ${tipo(d.tipo)[2] || ""}`.trim())}`, "TRANSP:TRANSPARENT",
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
    b.innerHTML = `<p>${icono("alerta", "p")}<span><b>Mis documentos:</b> ${l.length === 1 ? "tienes uno que caduca pronto" : `tienes ${l.length} que caducan pronto`}</span></p><ul>${lin}</ul>
      <div class="md-banda-acc"><a class="btn zc-btn" href="#misdocs">Ver mis documentos</a><button type="button" class="btn sec" data-md-visto>Hoy no me lo digas más</button></div>`;
  }
  document.addEventListener("click", (ev) => {
    if (ev.target.closest?.("[data-md-visto]")) { try { localStorage.setItem(VISTO, iso(new Date())); } catch (e) { /* sin almacenamiento */ } banda(); }
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", banda); else banda();
  addEventListener("storage", (ev) => { if (ev.key === KEY) { lee(); banda(); if ($("v-misdocs")) pinta(); } });

  if (!$("v-misdocs")) return;
  // ---------- Fotos (IndexedDB, opcionales) ----------
  const FOTOS = new Set(), URLS = new Map();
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
  const soltar = (id) => { const u = URLS.get(id); if (u) { URL.revokeObjectURL(u); URLS.delete(id); } };
  async function cargaFotos() {
    try { const ids = await fotoOp("readonly", s => s.getAllKeys()); FOTOS.clear(); (ids || []).forEach(id => { if (st.docs.some(d => d.id === id)) FOTOS.add(id); }); }
    catch (e) { FOTOS.clear(); }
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
  const aTexto = (b) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => mal(r.error); r.readAsDataURL(b); });
  // De «data:image/…;base64,…» a foto, sin fetch (la CSP no deja pedir data:)
  const deTexto = async (t) => { const [cab, b64] = t.split(","), bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: cab.slice(5).split(";")[0] }); };
  async function pintaFotos() {
    for (const img of $("md-lista").querySelectorAll("img[data-foto-de]")) {
      const id = img.dataset.fotoDe;
      if (!URLS.has(id)) { try { const b = await fotoLee(id); if (!b) continue; URLS.set(id, URL.createObjectURL(b)); } catch (e) { continue; } }
      if (img.isConnected) img.src = URLS.get(id);
    }
  }

  // ---------- Pantalla ----------
  const msg = (t, mal) => { const m = $("md-msg"); m.textContent = t; m.classList.toggle("zc-error", !!mal); };
  let editando = null, borrando = null, fotoPara = null;
  const sel = $("md-tipo");
  sel.innerHTML = TIPOS.map(([id, n]) => `<option value="${esc(id)}">${esc(n)}</option>`).join("");
  function ayudaTipo() {
    const t = tipo(sel.value);
    $("md-ayuda").textContent = t[2]; $("md-ayuda").hidden = !t[2];
    $("md-nombre-l").textContent = sel.value === "otro" ? "Nombre del documento" : "Detalle (si quieres)";
    $("md-nombre").placeholder = sel.value === "otro" ? "Ej.: seguro del camión" : "Ej.: C+E";
  }
  sel.addEventListener("change", ayudaTipo);
  function vacia() {
    editando = null; sel.value = "carnet"; $("md-nombre").value = ""; $("md-cad").value = ""; $("md-nota").value = ""; $("md-aviso").value = String(AVISO_DEF);
    $("md-guardar").querySelector("span").textContent = "Guardar documento"; $("md-cancelar").hidden = true; $("md-form-t").textContent = "Añadir un documento";
    ayudaTipo();
  }
  function pinta() {
    const l = ordena(st.docs);
    $("md-vacio").hidden = !!l.length;
    $("md-cal").disabled = !l.length; $("md-archivo").disabled = !l.length;
    $("md-lista").innerHTML = l.map(d => {
      const n = dias(d.cad), av = avisoDe(d), nv = nivel(n, av), t = tipo(d.tipo);
      const conf = borrando === d.id ? `<div class="md-confirma" role="alert"><p>¿Seguro que quieres borrar <b translate="no">${esc(nombreDe(d))}</b>${FOTOS.has(d.id) ? " y su foto" : ""}? No se puede deshacer.</p>
        <button type="button" class="btn zc-btn" data-md-si="${esc(d.id)}">Sí, borrar</button> <button type="button" class="btn sec" data-md-no>No</button></div>` : "";
      return `<li class="md-doc md-${nv}" id="md-${esc(d.id)}">
        <div class="md-cab"><span class="md-punto" aria-hidden="true"></span><div><b translate="no">${esc(nombreDe(d))}</b>
          <span class="md-cuando">${esc(cuanto(n))}</span><small>Caduca el ${esc(aFecha(d.cad).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }))}</small><small class="md-aviso">${icono("campana", "p")}Te aviso ${esc(avisoTxt(av).replace(" antes", ""))} antes</small></div></div>
        ${d.nota ? `<p class="md-nota" translate="no">${esc(d.nota)}</p>` : ""}
        ${n <= Math.max(90, av) && t[2] ? `<p class="zc-pista">${esc(t[2])}</p>` : ""}
        ${FOTOS.has(d.id) ? `<img class="md-foto" data-foto-de="${esc(d.id)}" alt="Foto de ${esc(nombreDe(d))}">` : ""}
        <div class="md-acc">
          <button type="button" class="btn sec" data-md-edita="${esc(d.id)}">${icono("editar", "p")}Cambiar</button>
          <button type="button" class="btn sec" data-md-foto="${esc(d.id)}">${icono("camara", "p")}${FOTOS.has(d.id) ? "Cambiar la foto" : "Añadir foto"}</button>
          ${FOTOS.has(d.id) ? `<button type="button" class="btn sec" data-md-sinfoto="${esc(d.id)}">Quitar la foto</button>` : ""}
          <button type="button" class="btn sec" data-md-borra="${esc(d.id)}">${icono("borrar", "p")}Borrar</button>
        </div>${conf}</li>`;
    }).join("");
    const p = pronto(st.docs);
    $("md-resumen").innerHTML = !l.length ? "" : p.length
      ? `${icono("alerta", "p")}<span>${p.length === 1 ? "Uno caduca pronto o ya ha caducado." : `${p.length} caducan pronto o ya han caducado.`} Míralo cuanto antes.</span>`
      : `${icono("check", "p")}<span>Todo al día: nada está dentro del aviso que has elegido.</span>`;
    $("md-resumen").className = "md-resumen " + (p.length ? "md-rojo" : "md-verde");
    $("md-resumen").hidden = !l.length;
    pintaCopia();
    pintaFotos();
    banda();
  }
  function pintaCopia() {
    $("md-copia-txt").textContent = st.archivo
      ? `Última copia en archivo: ${new Date(st.archivo).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}.`
      : "Aún no has guardado ninguna copia en archivo.";
  }
  $("md-form").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const cad = $("md-cad").value;
    if (!fechaOk(cad)) { msg("Pon la fecha de caducidad (la que viene en el documento).", true); $("md-cad").focus(); return; }
    if (sel.value === "otro" && !txt($("md-nombre").value, LARGO.nombre)) { msg("Escribe el nombre del documento.", true); $("md-nombre").focus(); return; }
    if (!editando && st.docs.length >= TOPE) { msg(`Como mucho caben ${TOPE} documentos.`, true); return; }
    const d = limpia({ id: editando || nuevoId(), tipo: sel.value, nombre: $("md-nombre").value, cad, aviso: +$("md-aviso").value, nota: $("md-nota").value, creado: Date.now() });
    const antes = st.docs.slice();
    if (editando) { const i = st.docs.findIndex(x => x.id === editando); if (i >= 0) { d.creado = st.docs[i].creado; st.docs[i] = d; } }
    else st.docs.push(d);
    if (!guarda()) { st.docs = antes; msg("No se ha podido guardar en este móvil. Mira si el navegador está en modo privado o sin espacio.", true); return; }
    try { navigator.storage?.persist?.(); } catch (e) { /* no pasa nada */ }
    msg(`${editando ? "Cambiado" : "Guardado"}: ${nombreDe(d)}. ${cuanto(dias(d.cad))}.`);
    vacia(); pinta();
    $("md-" + d.id)?.scrollIntoView({ block: "nearest" });
  });
  $("md-cancelar").addEventListener("click", () => { vacia(); msg(""); });
  $("md-lista").addEventListener("click", async (ev) => {
    const b = ev.target.closest("button"); if (!b) return;
    if (b.dataset.mdEdita) {
      const d = st.docs.find(x => x.id === b.dataset.mdEdita); if (!d) return;
      editando = d.id; sel.value = d.tipo; ayudaTipo(); $("md-nombre").value = d.nombre; $("md-cad").value = d.cad; $("md-nota").value = d.nota; $("md-aviso").value = String(avisoDe(d));
      $("md-guardar").querySelector("span").textContent = "Guardar los cambios"; $("md-cancelar").hidden = false; $("md-form-t").textContent = "Cambiar: " + nombreDe(d);
      $("md-form").scrollIntoView({ block: "start" }); $("md-cad").focus(); return;
    }
    if (b.dataset.mdBorra) { borrando = b.dataset.mdBorra; pinta(); $("md-" + borrando)?.querySelector("[data-md-si]")?.focus(); return; }
    if (b.hasAttribute("data-md-no")) { const id = borrando; borrando = null; pinta(); $("md-" + id)?.querySelector("[data-md-borra]")?.focus(); return; }
    if (b.dataset.mdSi) {
      const id = b.dataset.mdSi, antes = st.docs.slice(), d = st.docs.find(x => x.id === id);
      st.docs = st.docs.filter(x => x.id !== id); borrando = null;
      if (!guarda()) { st.docs = antes; msg("No se ha podido borrar. Prueba otra vez.", true); pinta(); return; }
      try { await fotoQuita(id); } catch (e) { /* sin foto */ }
      soltar(id); FOTOS.delete(id); if (editando === id) vacia();
      msg(`Borrado: ${d ? nombreDe(d) : "documento"}.`); pinta(); return;
    }
    if (b.dataset.mdFoto) { fotoPara = b.dataset.mdFoto; $("md-foto-in").click(); return; }
    if (b.dataset.mdSinfoto) {
      const id = b.dataset.mdSinfoto;
      try { await fotoQuita(id); } catch (e) { msg("No se ha podido quitar la foto.", true); return; }
      soltar(id); FOTOS.delete(id); msg("Foto quitada."); pinta();
    }
  });
  $("md-foto-in").addEventListener("change", async () => {
    const inp = $("md-foto-in"), a = inp.files && inp.files[0], id = fotoPara; inp.value = ""; fotoPara = null;
    if (!a || !id || !st.docs.some(d => d.id === id)) return;
    if (!/^image\//.test(a.type || "image/")) { msg("Ese archivo no es una foto.", true); return; }
    msg("Preparando la foto…");
    let bl; try { bl = await reduce(a); } catch (e) { msg("No se ha podido abrir esa foto. Prueba con otra.", true); return; }
    try { await fotoPon(id, bl); } catch (e) { msg("No se ha podido guardar la foto en este móvil. Mira si el navegador está en modo privado o sin espacio.", true); return; }
    soltar(id); FOTOS.add(id); msg("Foto guardada. Solo está en este móvil."); pinta();
  });

  // ---------- Calendario ----------
  const bajar = (nombre, texto, tipoMime) => {
    const u = URL.createObjectURL(new Blob([texto], { type: tipoMime })), a = document.createElement("a");
    a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  };
  $("md-cal").addEventListener("click", async () => {
    const r = ics(st.docs);
    if (!r.eventos) { msg("No hay avisos que poner: las fechas ya han pasado.", true); return; }
    const f = new File([r.texto], "mis-documentos.ics", { type: "text/calendar" });
    try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: "Mis documentos" }); msg(`Listo: ${r.eventos} avisos. Elige tu calendario para guardarlos.`); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    bajar("mis-documentos.ics", r.texto, "text/calendar");
    msg(`Archivo de calendario con ${r.eventos} avisos. Ábrelo y elige tu calendario para guardarlos.`);
  });

  // ---------- Copia en archivo ----------
  $("md-archivo").addEventListener("click", async () => {
    const fotos = {};
    for (const id of FOTOS) { try { const b = await fotoLee(id); if (b) fotos[id] = await aTexto(b); } catch (e) { /* esa foto no */ } }
    const ahora = new Date();
    const datos = JSON.stringify({ app: APP, v: 1, creado: ahora.toISOString(), docs: st.docs, fotos });
    const nom = `mis-documentos-${iso(ahora)}.json`;
    let hecho = false;
    try { const f = new File([datos], nom, { type: "application/json" }); if (navigator.canShare?.({ files: [f] }) && $("md-enviar").dataset.usar === "1") { await navigator.share({ files: [f], title: "Copia de mis documentos" }); hecho = true; } } catch (e) { if (e && e.name === "AbortError") return; }
    if (!hecho) bajar(nom, datos, "application/json");
    st.archivo = Date.now(); guarda(); pintaCopia();
    msg(`Copia guardada (${st.docs.length} documentos${Object.keys(fotos).length ? ` y ${Object.keys(fotos).length} fotos` : ""}). Guárdala fuera del móvil.`);
  });
  try { if (navigator.canShare?.({ files: [new File(["x"], "x.json", { type: "application/json" })] })) $("md-enviar").hidden = false; } catch (e) { /* sin compartir */ }
  $("md-enviar").addEventListener("click", () => { $("md-enviar").dataset.usar = "1"; $("md-archivo").click(); $("md-enviar").dataset.usar = ""; });
  $("md-trae").addEventListener("click", () => $("md-trae-in").click());
  $("md-trae-in").addEventListener("change", async () => {
    const inp = $("md-trae-in"), a = inp.files && inp.files[0]; inp.value = "";
    if (!a) return;
    let g; try { g = JSON.parse(await a.text()); } catch (e) { msg("Ese archivo no es una copia de Mis documentos.", true); return; }
    if (!g || g.app !== APP || !Array.isArray(g.docs)) { msg("Ese archivo no es una copia de Mis documentos.", true); return; }
    const antes = st.docs.slice(), r = junta(st.docs, g.docs);
    st.docs = r.docs;
    if (!guarda()) { st.docs = antes; msg("No se ha podido guardar en este móvil.", true); return; }
    let nf = 0;
    for (const d of r.nuevos) {
      const t = g.fotos && g.fotos[d.id];
      if (typeof t !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(t) || t.length > 8e6) continue;
      try { const bl = await reduce(await deTexto(t)); await fotoPon(d.id, bl); FOTOS.add(d.id); nf++; } catch (e) { /* esa foto no */ }
    }
    msg(`Recuperado: ${r.nuevos.length} documentos${nf ? ` y ${nf} fotos` : ""}. Lo que ya tenías no se ha tocado.`);
    pinta();
  });

  vacia();
  cargaFotos().then(pinta);
  pinta();
})();
