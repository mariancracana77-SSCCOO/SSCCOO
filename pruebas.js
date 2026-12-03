// Mi carpeta de pruebas (Zona Conductores > Utilidades en ruta; lo pidió Lorena el 3/12/2026, plan en el vault:
// «2026-12-03 Mis documentos y carpeta de pruebas»). Fotos, papeles, mensajes y notas de lo que pasa en el trabajo,
// con fecha y hora, tipo, asunto y lugar. Todo SOLO en este móvil: IndexedDB «ccoo-pruebas» (almacenes «notas» y
// «archivos»), base nueva que no toca nada de lo de antes. Nada va a ningún servidor.
//  - «Foto rápida»: cámara y se guarda al momento con la hora (tipo = el último usado); luego se completa con «Cambiar».
//  - Las fotos se enderezan y reducen a 2000 px (JPEG) para no llenar el móvil, salvo «máxima calidad».
//    De cada archivo se guarda el código de comprobación (SHA-256) del original, la hora en que se añadió y su nombre.
//  - «Sacar PDF para enseñar» lo que se ve con el buscador (páginas dibujadas en canvas y metidas como JPEG).
//    Cada cosa va seguida de sus fotos.
//  - Copia de seguridad en un archivo (.json con todo, fotos incluidas) y «Cargar copia», que solo añade.
//    Recuerda la última copia (localStorage «ccoo-pruebas-copia») y avisa si hay cosas nuevas sin copia.
//  - Pide al navegador que no lo borre solo (almacenamiento persistente) y avisa si no lo concede.
// Se dice «ayuda a conservar la prueba», nunca que la haga válida.
(function () {
  const $ = (i) => document.getElementById(i);
  const raiz = $("pr-app");
  if (!raiz) return;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ico = (n) => `<svg class="icono p" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  // [clave, nombre largo, nombre corto para los botones]
  const TIPOS = [["control", "Control en carretera", "Control"], ["tacografo", "Fallo del tacógrafo", "Tacógrafo"], ["averia", "Avería del camión", "Avería"],
    ["accidente", "Accidente o golpe", "Accidente"], ["muelle", "Carga, descarga o espera en muelle", "Muelle o espera"], ["multa", "Multa o denuncia", "Multa"],
    ["empresa", "Problema con la empresa", "Empresa"], ["salud", "Salud o lesión", "Salud"], ["otro", "Otro", "Otro"]];
  const esTipo = (t) => TIPOS.some(x => x[0] === t);
  const nomTipo = (t) => (TIPOS.find(x => x[0] === t) || TIPOS[TIPOS.length - 1])[1];
  const MAX_ARCHIVO = 25 * 1024 * 1024, MAX_FOTO_ORIGINAL = 80 * 1024 * 1024, MAX_FOTOS = 12, FILTROS_DESDE = 6;
  const dos = (n) => String(n).padStart(2, "0");
  const fechaHora = (t) => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${dos(d.getHours())}:${dos(d.getMinutes())}`; };
  const aLocal = (t) => { const d = new Date(t); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}`; };
  const megas = (b) => b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + " KB" : (b / 1024 / 1024).toFixed(1).replace(".", ",") + " MB";
  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  // Fecha válida (milisegundos) o el valor por defecto
  const fechaOk = (v, def) => { if (v === null || v === "" || typeof v === "boolean") return def; const n = Number(v); return Number.isFinite(n) && Math.abs(n) < 8.64e15 ? n : def; };
  const leeLS = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const ponLS = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };

  // ---------- Base de datos del móvil ----------
  let BD = null, SIN_BD = false;
  const bd = () => BD || (BD = new Promise((ok, mal) => {
    if (!("indexedDB" in window)) { SIN_BD = true; mal(new Error("sin-idb")); return; }
    let r; try { r = indexedDB.open("ccoo-pruebas", 1); } catch (x) { BD = null; SIN_BD = true; mal(x); return; }
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains("notas")) db.createObjectStore("notas", { keyPath: "id" }); if (!db.objectStoreNames.contains("archivos")) db.createObjectStore("archivos", { keyPath: "id" }); };
    // iPhone cierra la conexión al pasar a segundo plano: se olvida y se abre otra la próxima vez
    r.onsuccess = () => { const db = r.result; db.onclose = db.onversionchange = () => { try { db.close(); } catch (_) {} BD = null; }; ok(db); };
    r.onerror = () => { BD = null; SIN_BD = true; mal(r.error); };
  }));
  // Una transacción: si algo falla dentro (sin sitio, archivo roto), se deshace entera
  async function op(almacenes, modo, f, otra) {
    const db = await bd(); let tx;
    try { tx = db.transaction(almacenes, modo); }
    catch (x) { if (!otra && x && x.name === "InvalidStateError") { BD = null; return op(almacenes, modo, f, true); } throw x; }
    return new Promise((ok, mal) => {
      let res, fallo = null;
      const aborta = (x) => { if (!fallo) fallo = x || new Error("abortada"); try { tx.abort(); } catch (_) {} };
      tx.oncomplete = () => ok(res);
      tx.onabort = () => mal(fallo || tx.error || new Error("abortada"));
      tx.onerror = () => { if (!fallo) fallo = tx.error; };
      try { Promise.resolve(f((n) => tx.objectStore(n))).then(v => { res = v; }, aborta); } catch (x) { aborta(x); }
    });
  }
  const req = (r) => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
  const todas = () => op(["notas"], "readonly", (s) => req(s("notas").getAll()));
  const archivo = (id) => op(["archivos"], "readonly", (s) => req(s("archivos").get(id)));

  // ---------- Fotos y códigos de comprobación ----------
  async function huella(blob) {
    try { const h = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join(""); }
    catch (_) { return ""; }
  }
  async function reduce(file) {
    let bm;
    try { bm = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (_) { bm = await createImageBitmap(file); }
    const k = Math.min(1, 2000 / Math.max(bm.width, bm.height)), c = document.createElement("canvas");
    c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bm, 0, 0, c.width, c.height); if (bm.close) bm.close();
    const blob = await new Promise(res => c.toBlob(res, "image/jpeg", .82));
    if (!blob) throw new Error("foto");
    return blob;
  }
  // Prepara un archivo elegido: {id, nombre, tipo, tam, original, huella, reducido, anadido, fechaArchivo, blob}
  async function prepara(file, calidad) {
    const esFoto = /^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type), reducible = esFoto && !calidad;
    // Lo que no se va a reducir se mira antes de leerlo, para no llenar la memoria
    if (file.size > (reducible ? MAX_FOTO_ORIGINAL : MAX_ARCHIVO)) throw new Error("grande");
    const h = await huella(file);
    let blob = file, reducido = false, nombre = String(file.name || "archivo").slice(0, 120);
    if (reducible) { try { const r = await reduce(file); if (r.size < file.size) { blob = r; reducido = true; nombre = nombre.replace(/\.[a-z0-9]{2,5}$/i, "") + ".jpg"; } } catch (_) {} }
    if (blob.size > MAX_ARCHIVO) throw new Error("grande");
    return { id: nuevoId(), nombre, tipo: blob.type || file.type || "application/octet-stream", tam: blob.size,
      original: file.size, huella: h, reducido, anadido: Date.now(), fechaArchivo: file.lastModified || null, blob };
  }

  // ---------- Pedir que no se borre solo ----------
  let PERSISTE = null;
  async function persistir() {
    try { if (navigator.storage && navigator.storage.persisted) { PERSISTE = await navigator.storage.persisted(); if (!PERSISTE && navigator.storage.persist) PERSISTE = await navigator.storage.persist(); } } catch (_) {}
  }
  const dias = (t) => Math.floor((Date.now() - t) / 86400000);
  function pintaEstado(notas) {
    const c = $("pr-estado"); if (!c) return;
    if (SIN_BD) { c.innerHTML = `<p class="pr-ojo">${ico("alerta")}<span>Este navegador no deja guardar cosas en el móvil (quizá estás en modo privado). Abre la web de forma normal o instala la app.</span></p>`; return; }
    let ocupa = 0, ultimo = 0; notas.forEach(n => { (n.archivos || []).forEach(a => { ocupa += a.tam || 0; }); ultimo = Math.max(ultimo, n.creado || 0, n.cambiado || 0); });
    const copia = fechaOk(leeLS("ccoo-pruebas-copia"), 0), sinCopia = notas.length && ultimo > copia;
    const cuando = !copia ? "nunca" : dias(copia) === 0 ? "hoy" : dias(copia) === 1 ? "ayer" : `hace ${dias(copia)} días`;
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) && !(matchMedia("(display-mode: standalone)").matches || navigator.standalone);
    c.innerHTML = `<p>${ico("carpeta")}<span>${!notas.length ? "Nada guardado todavía." : notas.length === 1 ? "1 cosa guardada · ocupa " + esc(megas(ocupa)) : esc(notas.length + " cosas guardadas · ocupan " + megas(ocupa))}</span></p>`
      + (notas.length ? (sinCopia
        ? `<div class="pr-ojo pr-recuerda">${ico("alerta")}<span>Tienes cosas sin copia de seguridad (última copia: ${esc(cuando)}). Si pierdes el móvil, se pierden.</span><button type="button" class="btn sec" data-pr-copia-ya>${ico("descargar")}Hacer copia ahora</button></div>`
        : `<p>${ico("check")}<span>Copia de seguridad al día (${esc(cuando)}).</span></p>`) : "")
      + (PERSISTE === false || ios ? `<p class="pr-ojo">${ico("alerta")}<span>${esc(ios ? "En iPhone, si no instalas la app, Safari puede borrar lo guardado si pasas unos días sin abrirla. Instálala y haz copia de seguridad." : "Este navegador no ha prometido guardarlo siempre: si el móvil se queda sin sitio podría borrarlo. Haz copia de seguridad de vez en cuando.")}</span></p>` : "");
  }

  // ---------- Pantalla ----------
  const chips = TIPOS.map(t => `<button type="button" class="zc-chip" data-pr-tipo="${t[0]}" aria-pressed="false">${esc(t[2])}</button>`).join("");
  raiz.innerHTML = `
    <div class="pr-estado" id="pr-estado" aria-live="polite"></div>
    <p id="pr-msg" class="pr-msg" role="status" aria-live="polite"></p>
    <div class="pr-acciones" id="pr-acciones">
      <button type="button" class="btn pr-grande" id="pr-nuevo">${ico("mas")}Guardar lo que me ha pasado</button>
      <button type="button" class="btn sec pr-grande" data-pr-pulsa="pr-rapida">${ico("camara")}Foto rápida</button>
      <input type="file" id="pr-rapida" accept="image/*" capture="environment" hidden>
    </div>
    <form class="panel zc-caja pr-form" id="pr-form" hidden novalidate>
      <h2 id="pr-form-t" tabindex="-1">Guardar lo que me ha pasado</h2>
      <fieldset class="pr-arch">
        <legend>Fotos y papeles</legend>
        <div class="botones">
          <button type="button" class="btn sec" data-pr-pulsa="pr-camara">${ico("camara")}Hacer una foto</button>
          <button type="button" class="btn sec" data-pr-pulsa="pr-elegir">${ico("clip")}Elegir del móvil</button>
        </div>
        <input type="file" id="pr-camara" accept="image/*" capture="environment" hidden>
        <input type="file" id="pr-elegir" accept="image/*,application/pdf,.pdf,.doc,.docx,.txt" multiple hidden>
        <ul class="pr-lista-arch" id="pr-arch"></ul>
        <label class="pr-check"><input type="checkbox" id="pr-original"> Foto en máxima calidad (ocupa más)</label>
      </fieldset>
      <p class="pr-etiq" id="pr-tipo-t">¿Qué ha pasado?</p>
      <div class="zc-chips pr-chips" role="group" aria-labelledby="pr-tipo-t">${chips}</div>
      <label for="pr-cuando">¿Cuándo? (si no lo cambias, ahora)</label>
      <input id="pr-cuando" type="datetime-local">
      <label for="pr-asunto">Título (si quieres)</label>
      <input id="pr-asunto" type="text" maxlength="100" autocomplete="off" placeholder="Ej.: Control de la Guardia Civil en la A-2">
      <label for="pr-lugar">Dónde (si quieres)</label>
      <input id="pr-lugar" type="text" maxlength="100" autocomplete="off" placeholder="Pueblo, carretera y km, cliente…">
      <label for="pr-texto">Qué pasó (si quieres)</label>
      <textarea id="pr-texto" rows="4" maxlength="5000" placeholder="Con quién hablaste, qué te dijeron… También puedes pegar un mensaje."></textarea>
      <p class="zc-error" id="pr-form-err" role="alert" hidden></p>
      <div class="botones pr-botones-form"><button type="submit" class="btn" id="pr-guardar">Guardar</button><button type="button" class="btn sec" id="pr-cancelar">Cancelar</button></div>
    </form>
    <div class="panel zc-caja pr-filtros" id="pr-filtros" hidden>
      <div class="buscador"><svg class="icono p" aria-hidden="true"><use href="#i-buscar"/></svg><input id="pr-buscar" type="search" placeholder="Buscar en la carpeta" aria-label="Buscar en la carpeta"></div>
      <details class="pr-mas-filtros"><summary>Más filtros</summary>
        <div class="zc-dos">
          <div><label for="pr-f-tipo">Qué pasó</label><select id="pr-f-tipo"><option value="">Todo</option>${TIPOS.map(t => `<option value="${t[0]}">${esc(t[2])}</option>`).join("")}</select></div>
          <div><label for="pr-f-desde">Desde</label><input id="pr-f-desde" type="date"></div>
          <div><label for="pr-f-hasta">Hasta</label><input id="pr-f-hasta" type="date"></div>
        </div>
      </details>
    </div>
    <p class="zc-pista" id="pr-cuenta" aria-live="polite"></p>
    <div id="pr-lista"></div>
    <div class="panel zc-caja pr-copia">
      <h2>Sacar y guardar</h2>
      <button type="button" class="btn pr-grande" id="pr-pdf">${ico("pdf")}Sacar PDF para enseñar</button>
      <p class="zc-pista">Con lo que se ve en la lista y sus fotos.</p>
      <div class="botones">
        <button type="button" class="btn sec" id="pr-copia">${ico("copia")}Guardar copia de seguridad</button>
        <button type="button" class="btn sec" data-pr-pulsa="pr-recupera-f">${ico("recuperar")}Cargar copia de seguridad</button>
      </div>
      <input type="file" id="pr-recupera-f" accept=".json,application/json" hidden>
      <p class="zc-pista">La copia lleva todo en un archivo: guárdala fuera del móvil (correo, ordenador). Cargarla solo añade, no borra nada.</p>
    </div>`;

  const msg = (t, error) => { const m = $("pr-msg"); clearTimeout(msg.t); m.textContent = t || ""; m.className = "pr-msg " + (error ? "zc-mal" : "zc-ok"); if (t) msg.t = setTimeout(() => { m.textContent = ""; }, 7000); };

  // ---------- Formulario (añadir y cambiar) ----------
  let EDITA = null, NUEVOS = [], QUITAR = new Set(), PREVIAS = [], TIPO = "otro", SESION = 0, CUANDO_TOCADO = false;
  const URLS = new Set();
  const urlDe = (blob) => { const u = URL.createObjectURL(blob); URLS.add(u); return u; };
  const sueltaUrls = () => { URLS.forEach(u => URL.revokeObjectURL(u)); URLS.clear(); };
  const ultimoTipo = () => { const t = leeLS("ccoo-pruebas-tipo"); return esTipo(t) ? t : "otro"; };
  function ponTipo(t) { TIPO = esTipo(t) ? t : "otro"; raiz.querySelectorAll("[data-pr-tipo]").forEach(b => { const si = b.dataset.prTipo === TIPO; b.classList.toggle("activa", si); b.setAttribute("aria-pressed", si ? "true" : "false"); }); }
  function pintaArchForm() {
    const fila = (a, nuevo) => {
      const q = !nuevo && QUITAR.has(a.id);
      return `<li class="${q ? "pr-quita" : ""}"><span>${esc(a.nombre)} <small>(${esc(megas(a.tam))}${a.reducido ? ", reducida" : ""})</small></span>`
        + `<button type="button" class="btn sec" data-pr-${nuevo ? "fuera" : "quita"}="${esc(a.id)}">${esc(q ? "No quitar" : "Quitar")}</button></li>`;
    };
    $("pr-arch").innerHTML = PREVIAS.map(a => fila(a, false)).join("") + NUEVOS.map(a => fila(a, true)).join("");
  }
  function abreForm(n) {
    SESION++; EDITA = n || null; NUEVOS = []; QUITAR = new Set(); PREVIAS = n ? (n.archivos || []).slice() : []; CUANDO_TOCADO = !!n;
    $("pr-form-t").textContent = n ? "Cambiar lo guardado" : "Guardar lo que me ha pasado";
    $("pr-cuando").value = aLocal(n ? n.cuando : Date.now());
    ponTipo(n ? n.tipo : ultimoTipo());
    $("pr-asunto").value = n && !n.sinTitulo ? n.asunto : ""; $("pr-lugar").value = n ? (n.lugar || "") : ""; $("pr-texto").value = n ? (n.texto || "") : "";
    $("pr-original").checked = false; $("pr-form-err").hidden = true;
    pintaArchForm();
    $("pr-form").hidden = false; $("pr-acciones").hidden = true;
    $("pr-form").scrollIntoView({ block: "start", behavior: "smooth" }); setTimeout(() => $("pr-form-t").focus({ preventScroll: true }), 300);
  }
  function cierraForm() { SESION++; $("pr-form").hidden = true; $("pr-acciones").hidden = false; EDITA = null; NUEVOS = []; PREVIAS = []; $("pr-nuevo").focus({ preventScroll: true }); }
  $("pr-nuevo").addEventListener("click", () => abreForm(null));
  $("pr-cancelar").addEventListener("click", cierraForm);
  $("pr-cuando").addEventListener("input", () => { CUANDO_TOCADO = true; });
  raiz.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pr-pulsa]"); if (b) { $(b.dataset.prPulsa).click(); return; }
    const t = e.target.closest("[data-pr-tipo]"); if (t) { ponTipo(t.dataset.prTipo); return; }
    if (e.target.closest("[data-pr-copia-ya]")) $("pr-copia").click();
  });
  const errArchivo = (x, f) => x && x.message === "grande" ? `«${f.name}» ocupa demasiado (más de 25 MB).` : `No se ha podido leer «${f.name}».`;
  async function anade(files) {
    const err = $("pr-form-err"), yo = SESION; err.hidden = true;
    for (const f of files) {
      if (PREVIAS.length - QUITAR.size + NUEVOS.length >= MAX_FOTOS) { err.textContent = `Como mucho ${MAX_FOTOS} fotos o papeles en cada cosa guardada.`; err.hidden = false; break; }
      try { const a = await prepara(f, $("pr-original").checked); if (yo !== SESION) return; NUEVOS.push(a); }
      catch (x) { if (yo !== SESION) return; err.textContent = errArchivo(x, f); err.hidden = false; }
    }
    pintaArchForm();
  }
  ["pr-camara", "pr-elegir"].forEach(id => $(id).addEventListener("change", async (e) => { const fs = [...e.target.files]; e.target.value = ""; $("pr-guardar").disabled = true; try { await anade(fs); } finally { $("pr-guardar").disabled = false; } }));
  $("pr-arch").addEventListener("click", (e) => {
    const f = e.target.closest("[data-pr-fuera]"), q = e.target.closest("[data-pr-quita]");
    if (f) { NUEVOS = NUEVOS.filter(a => a.id !== f.dataset.prFuera); pintaArchForm(); }
    if (q) { const id = q.dataset.prQuita; if (QUITAR.has(id)) QUITAR.delete(id); else QUITAR.add(id); pintaArchForm(); }
  });
  const errGuardar = (x) => x && x.name === "QuotaExceededError" ? "No queda sitio en el móvil. Haz copia de seguridad y borra cosas viejas." : "No se ha podido guardar. Prueba otra vez.";
  async function guarda(nota, nuevos, quitar) {
    await op(["notas", "archivos"], "readwrite", (s) => {
      s("notas").put(nota);
      nuevos.forEach(a => s("archivos").put({ id: a.id, blob: a.blob }));
      quitar.forEach(id => s("archivos").delete(id));
    });
    if (PERSISTE === null) await persistir();
  }
  $("pr-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("pr-form-err"), ahora = Date.now();
    const cuando = CUANDO_TOCADO ? new Date($("pr-cuando").value).getTime() : (EDITA ? EDITA.cuando : ahora);
    if (!Number.isFinite(cuando)) { err.textContent = "Pon la fecha y la hora."; err.hidden = false; $("pr-cuando").focus(); return; }
    const titulo = $("pr-asunto").value.trim(), quedan = PREVIAS.filter(a => !QUITAR.has(a.id));
    const nota = { id: EDITA ? EDITA.id : nuevoId(), creado: EDITA ? EDITA.creado : ahora, cambiado: EDITA ? ahora : null, cuando, tipo: TIPO,
      asunto: (titulo || nomTipo(TIPO)).slice(0, 100), sinTitulo: !titulo, lugar: $("pr-lugar").value.trim().slice(0, 100), texto: $("pr-texto").value.trim().slice(0, 5000),
      archivos: quedan.concat(NUEVOS.map(({ blob, ...a }) => a)) };
    $("pr-guardar").disabled = true;
    try {
      await guarda(nota, NUEVOS, QUITAR);
      ponLS("ccoo-pruebas-tipo", TIPO);
      const era = !!EDITA; cierraForm(); await pinta(); msg(era ? "Cambios guardados en este móvil." : "Guardado en este móvil.");
    } catch (x) { err.textContent = errGuardar(x); err.hidden = false; }
    finally { $("pr-guardar").disabled = false; }
  });
  // Foto rápida: se guarda al momento con la hora
  $("pr-rapida").addEventListener("change", async (e) => {
    const fs = [...e.target.files].slice(0, MAX_FOTOS); e.target.value = ""; if (!fs.length) return;
    msg("Guardando la foto…");
    const listos = [];
    for (const f of fs) { try { listos.push(await prepara(f, false)); } catch (x) { msg(errArchivo(x, f), true); } }
    if (!listos.length) return;
    const ahora = Date.now(), tipo = ultimoTipo();
    const nota = { id: nuevoId(), creado: ahora, cambiado: null, cuando: ahora, tipo, asunto: "Foto rápida", sinTitulo: true, rapida: true, lugar: "", texto: "", archivos: listos.map(({ blob, ...a }) => a) };
    try { await guarda(nota, listos, []); await pinta(); msg("Foto guardada con la hora. Pulsa «Cambiar» para decir qué pasó."); }
    catch (x) { msg(errGuardar(x), true); }
  });

  // ---------- Lista con buscador ----------
  let NOTAS = [], VISTAS = [], CONFIRMA = null;
  const sinTildes = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  function filtra() {
    const q = sinTildes($("pr-buscar").value.trim()), t = $("pr-f-tipo").value;
    const d = $("pr-f-desde").value ? new Date($("pr-f-desde").value + "T00:00").getTime() : -Infinity, h = $("pr-f-hasta").value ? new Date($("pr-f-hasta").value + "T23:59:59").getTime() : Infinity;
    return NOTAS.filter(n => (!t || n.tipo === t) && n.cuando >= d && n.cuando <= h
      && (!q || sinTildes([n.asunto, n.lugar, n.texto, nomTipo(n.tipo)].join(" ")).includes(q)))
      .sort((a, b) => b.cuando - a.cuando);
  }
  async function pintaLista() {
    sueltaUrls();
    const conFiltros = NOTAS.length >= FILTROS_DESDE;
    if (!conFiltros) { $("pr-buscar").value = ""; $("pr-f-tipo").value = ""; $("pr-f-desde").value = ""; $("pr-f-hasta").value = ""; }
    $("pr-filtros").hidden = !conFiltros;
    VISTAS = filtra();
    $("pr-cuenta").textContent = NOTAS.length && VISTAS.length !== NOTAS.length ? `Se ven ${VISTAS.length} de ${NOTAS.length}.` : "";
    if (!NOTAS.length) { $("pr-lista").innerHTML = `<p class="vacio">Todavía no has guardado nada.</p>`; return; }
    if (!VISTAS.length) { $("pr-lista").innerHTML = `<p class="vacio">No sale nada con esa búsqueda.</p>`; return; }
    $("pr-lista").innerHTML = VISTAS.map(n => `<article class="panel pr-item" data-id="${esc(n.id)}">
      <p class="pr-cab"><span class="pr-tipo">${esc(nomTipo(n.tipo))}</span><time datetime="${esc(new Date(n.cuando).toISOString())}">${esc(fechaHora(n.cuando))}</time></p>
      <h3>${esc(n.asunto)}</h3>
      ${n.rapida && !n.cambiado ? `<p class="pr-falta">Falta decir qué pasó: pulsa «Cambiar».</p>` : ""}
      ${n.lugar ? `<p class="pr-lugar">${ico("lugar")}${esc(n.lugar)}</p>` : ""}
      ${n.texto ? `<p class="pr-texto">${esc(n.texto)}</p>` : ""}
      ${(n.archivos || []).length ? `<div class="pr-fotos">${n.archivos.map(a => /^image\//.test(a.tipo)
        ? `<button type="button" class="pr-mini" data-pr-ver="${esc(a.id)}" aria-label="${esc("Ver " + a.nombre)}"><img alt="" data-pr-img="${esc(a.id)}"></button>`
        : `<button type="button" class="btn sec pr-doc" data-pr-abre="${esc(a.id)}">${ico("archivo")}${esc(a.nombre)}</button>`).join("")}</div>` : ""}
      <p class="pr-meta">Guardado el ${esc(fechaHora(n.creado))}${n.cambiado ? ` · cambiado el ${esc(fechaHora(n.cambiado))}` : ""}</p>
      ${CONFIRMA === n.id
        ? `<div class="pr-seguro"><p>¿Borrar esto y sus fotos de este móvil? No se puede deshacer (salvo que tengas copia de seguridad).</p><div class="botones"><button type="button" class="btn pr-rojo" data-pr-borra-si="${esc(n.id)}">Sí, borrar</button><button type="button" class="btn sec" data-pr-borra-no>No</button></div></div>`
        : `<div class="pr-botones-item"><button type="button" class="btn sec" data-pr-edita="${esc(n.id)}">${ico("editar")}Cambiar</button><button type="button" class="btn sec pr-borrar" data-pr-borra="${esc(n.id)}">${ico("borrar")}Borrar</button></div>`}
    </article>`).join("");
    // Miniaturas (desde la base, sin internet)
    for (const img of $("pr-lista").querySelectorAll("[data-pr-img]")) {
      archivo(img.dataset.prImg).then(r => { if (r && r.blob && img.isConnected) img.src = urlDe(r.blob); }).catch(() => {});
    }
  }
  async function pinta() {
    try { NOTAS = await todas(); } catch (_) { NOTAS = []; }
    await pintaLista(); pintaEstado(NOTAS);
  }
  let espera = null;
  ["pr-buscar", "pr-f-tipo", "pr-f-desde", "pr-f-hasta"].forEach(id => $(id).addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(() => { CONFIRMA = null; pintaLista(); }, 200); }));
  const enfoca = (sel) => { const x = $("pr-lista").querySelector(sel); if (x) x.focus(); };
  $("pr-lista").addEventListener("click", async (e) => {
    const b = (s) => e.target.closest(s);
    if (b("[data-pr-edita]")) { const n = NOTAS.find(x => x.id === b("[data-pr-edita]").dataset.prEdita); if (n) abreForm(n); return; }
    if (b("[data-pr-borra]")) { CONFIRMA = b("[data-pr-borra]").dataset.prBorra; await pintaLista(); enfoca("[data-pr-borra-no]"); return; }
    if (b("[data-pr-borra-no]")) { const id = CONFIRMA; CONFIRMA = null; await pintaLista(); enfoca(`[data-pr-borra="${CSS.escape(id || "")}"]`); return; }
    if (b("[data-pr-borra-si]")) {
      const n = NOTAS.find(x => x.id === b("[data-pr-borra-si]").dataset.prBorraSi); CONFIRMA = null; if (!n) return;
      try { await op(["notas", "archivos"], "readwrite", (s) => { s("notas").delete(n.id); (n.archivos || []).forEach(a => s("archivos").delete(a.id)); }); msg("Borrado de este móvil."); }
      catch (_) { msg("No se ha podido borrar.", true); }
      await pinta(); $("pr-nuevo").focus({ preventScroll: true }); return;
    }
    if (b("[data-pr-ver]")) { verFoto(b("[data-pr-ver]").dataset.prVer); return; }
    if (b("[data-pr-abre]")) {
      const id = b("[data-pr-abre]").dataset.prAbre, n = NOTAS.find(x => (x.archivos || []).some(a => a.id === id)), a = n && n.archivos.find(x => x.id === id), r = await archivo(id).catch(() => null);
      if (r && r.blob) baja(r.blob, a ? a.nombre : "documento"); else msg("No se ha podido abrir.", true);
    }
  });

  // ---------- Ver una foto en grande ----------
  let cierraVisor = null;
  function verFoto(id) {
    const n = NOTAS.find(x => (x.archivos || []).some(a => a.id === id)), a = n && n.archivos.find(x => x.id === id);
    archivo(id).then(r => {
      if (!r || !r.blob) return;
      if (cierraVisor) cierraVisor();
      const caja = document.createElement("div"), u = URL.createObjectURL(r.blob), antes = document.activeElement;
      caja.className = "pr-visor"; caja.setAttribute("role", "dialog"); caja.setAttribute("aria-modal", "true"); caja.setAttribute("aria-label", "Foto");
      caja.innerHTML = `<div class="pr-visor-barra"><b>${esc(a ? a.nombre : "")}</b><button type="button" class="btn sec" data-cierra>${ico("cerrar")}Cerrar</button></div>
        <img src="${esc(u)}" alt="${esc(a ? a.nombre : "")}">
        <p class="pr-visor-pie">${a ? esc(`Añadida el ${fechaHora(a.anadido)}${a.reducido ? " · reducida" : ""}`) : ""}${a && a.huella ? `<br><small class="pr-codigo" translate="no">Código de comprobación del original: ${esc(a.huella)}</small>` : ""}</p>`;
      const boton = () => caja.querySelector("[data-cierra]");
      const cierra = () => { removeEventListener("keydown", tecla); caja.remove(); URL.revokeObjectURL(u); document.body.classList.remove("pr-visor-abierto"); cierraVisor = null; if (antes && antes.isConnected && antes.focus) antes.focus(); };
      // Escape cierra; Tab se queda en «Cerrar» (es lo único que hay dentro)
      const tecla = (ev) => { if (ev.key === "Escape") cierra(); else if (ev.key === "Tab") { ev.preventDefault(); boton().focus(); } };
      caja.addEventListener("click", (ev) => { if (ev.target.closest("[data-cierra]") || ev.target === caja) cierra(); });
      addEventListener("keydown", tecla);
      document.body.appendChild(caja); document.body.classList.add("pr-visor-abierto"); boton().focus();
      cierraVisor = cierra;
    }).catch(() => {});
  }

  // ---------- Descargar o enviar un archivo ----------
  async function baja(blob, nombre, enviar) {
    if (enviar && navigator.canShare) { try { const f = new File([blob], nombre, { type: blob.type }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: nombre }); return "enviado"; } } catch (e) { if (e && e.name === "AbortError") return "cancelado"; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
    return "bajado";
  }
  const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`; };

  // ---------- PDF (páginas A4 dibujadas en canvas) ----------
  const PW = 1240, PH = 1754, M = 90, ABAJO = PH - 110;
  function lienzo() { const c = document.createElement("canvas"); c.width = PW; c.height = PH; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, PW, PH); g.textBaseline = "top"; return { c, g }; }
  const fuente = (px, negrita) => `${negrita ? "700 " : ""}${px}px "Atkinson Hyperlegible", Arial, sans-serif`;
  function partes(g, texto, ancho) {
    const lineas = [];
    String(texto).split("\n").forEach(par => {
      let l = ""; par.split(/\s+/).forEach(w => {
        while (g.measureText(w).width > ancho) { const ch = [...w]; let i = ch.length; while (i > 1 && g.measureText(ch.slice(0, i).join("")).width > ancho) i--; if (l) { lineas.push(l); l = ""; } lineas.push(ch.slice(0, i).join("")); w = ch.slice(i).join(""); }
        const p = l ? l + " " + w : w; if (g.measureText(p).width > ancho && l) { lineas.push(l); l = w; } else l = p;
      });
      lineas.push(l);
    });
    return lineas;
  }
  const aJpeg = (c) => new Promise((ok, mal) => c.toBlob(b => b ? ok({ w: c.width, h: c.height, blob: b }) : mal(new Error("pdf")), "image/jpeg", .85));
  async function paginas(lista) {
    const out = []; let p = null, y = 0, num = 0, sinFoto = 0;
    const pie = () => { p.g.font = fuente(20); p.g.fillStyle = "#666"; p.g.fillText(`Mi carpeta de pruebas · CCOO Calsina Carré · sacado el ${fechaHora(Date.now())} · página ${num}`, M, PH - 60); };
    const nueva = async () => { if (p) { pie(); out.push(await aJpeg(p.c)); } p = lienzo(); num++; y = M; };
    const cabe = async (alto) => { if (!p || y + alto > ABAJO) await nueva(); };
    const linea = async (texto, px, negrita, color) => {
      p.g.font = fuente(px, negrita);
      for (const l of partes(p.g, texto, PW - 2 * M)) { await cabe(px * 1.35); p.g.font = fuente(px, negrita); p.g.fillStyle = color || "#111"; p.g.fillText(l, M, y); y += px * 1.35; }
    };
    await nueva();
    p.g.fillStyle = "#AB1012"; p.g.font = fuente(46, true); p.g.fillText("Mi carpeta de pruebas", M, y); y += 64;
    await linea(`${lista.length === 1 ? "1 cosa guardada" : lista.length + " cosas guardadas"}, de la más nueva a la más vieja. Guardado solo en el móvil del conductor.`, 24, false, "#444");
    y += 20;
    for (const n of lista) {
      await cabe(220);
      p.g.fillStyle = "#AB1012"; p.g.fillRect(M, y, PW - 2 * M, 4); y += 18;
      await linea(`${fechaHora(n.cuando)} · ${nomTipo(n.tipo)}`, 26, true, "#AB1012");
      await linea(n.asunto, 34, true);
      if (n.lugar) await linea("Dónde: " + n.lugar, 26);
      if (n.texto) await linea(n.texto, 26);
      await linea(`Guardado el ${fechaHora(n.creado)}${n.cambiado ? " · cambiado el " + fechaHora(n.cambiado) : ""}`, 20, false, "#666");
      // Sus fotos y papeles, justo debajo
      for (const a of (n.archivos || [])) {
        let bm = null;
        if (/^image\//.test(a.tipo)) { const r = await archivo(a.id).catch(() => null); if (r && r.blob) { try { bm = await createImageBitmap(r.blob); } catch (_) { bm = null; } } }
        const datos = `${a.nombre} · añadido el ${fechaHora(a.anadido)}${a.reducido ? " · foto reducida" : ""}`;
        if (!bm) {
          if (/^image\//.test(a.tipo)) sinFoto++;
          await linea(`${datos} · ${/^image\//.test(a.tipo) ? "foto no incluida en el PDF (está en el móvil y en la copia de seguridad)" : "papel no incluido en el PDF (está en el móvil y en la copia de seguridad)"}`, 20, false, "#444");
          if (a.huella) await linea("Código de comprobación: " + a.huella, 15, false, "#888");
          continue;
        }
        const ancho = PW - 2 * M, maxAlto = 1000;
        let k = Math.min(ancho / bm.width, maxAlto / bm.height, 3);
        if (y + bm.height * k + 90 > ABAJO) { if (ABAJO - y - 90 < 450) await nueva(); k = Math.min(k, (ABAJO - y - 90) / bm.height); }
        y += 12; p.g.drawImage(bm, M + (ancho - bm.width * k) / 2, y, bm.width * k, bm.height * k); y += bm.height * k + 8; if (bm.close) bm.close();
        await linea(datos, 20, false, "#444");
        if (a.huella) await linea("Código de comprobación del original: " + a.huella, 15, false, "#888");
      }
      y += 26;
    }
    pie(); out.push(await aJpeg(p.c));
    return { out, sinFoto };
  }
  function pdf(pags) {
    const enc = (t) => Uint8Array.from(t, ch => ch.charCodeAt(0) & 255), trozos = [], pos = [];
    let largo = 0; const pon = (x) => { const u = typeof x === "string" ? enc(x) : x; trozos.push(u); largo += u.length; };
    const obj = (n, cabeza, datos) => { pos[n] = largo; pon(`${n} 0 obj\n${cabeza}\n`); if (datos) { pon("stream\n"); pon(datos); pon("\nendstream\n"); } pon("endobj\n"); };
    return (async () => {
      pon("%PDF-1.4\n");
      obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
      obj(2, `<< /Type /Pages /Count ${pags.length} /Kids [${pags.map((_, i) => (4 + i * 3) + " 0 R").join(" ")}] >>`);
      obj(3, "<< /Title (Mi carpeta de pruebas) >>");
      for (let i = 0; i < pags.length; i++) {
        const q = pags[i], n = 4 + i * 3, cont = "q 595 0 0 842 0 0 cm /Im0 Do Q";
        obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
        obj(n + 1, `<< /Length ${cont.length} >>`, enc(cont));
        const bytes = new Uint8Array(await q.blob.arrayBuffer());
        obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${q.w} /Height ${q.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>`, bytes);
      }
      const ini = largo, total = 4 + pags.length * 3;
      pon(`xref\n0 ${total}\n0000000000 65535 f \n`);
      for (let n = 1; n < total; n++) pon(String(pos[n]).padStart(10, "0") + " 00000 n \n");
      pon(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${ini}\n%%EOF\n`);
      return new Blob(trozos, { type: "application/pdf" });
    })();
  }
  $("pr-pdf").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    if (!VISTAS.length) { msg("No hay nada que sacar: guarda algo primero o cambia la búsqueda.", true); return; }
    b.disabled = true; msg("Preparando el PDF…");
    try {
      try { if (document.fonts) { await document.fonts.load(fuente(26, true)); await document.fonts.load(fuente(26)); } } catch (_) {}
      const r = await paginas(VISTAS), f = await pdf(r.out), como = await baja(f, `carpeta-de-pruebas-${hoy()}.pdf`, true);
      if (como !== "cancelado") msg((como === "bajado" ? "PDF listo: está en Descargas (o en Archivos)." : "PDF listo.") + (r.sinFoto ? ` ${r.sinFoto === 1 ? "Una foto no se ha podido meter" : r.sinFoto + " fotos no se han podido meter"}: siguen en el móvil.` : ""), !!r.sinFoto);
      else msg("");
    } catch (_) { msg("No se ha podido hacer el PDF.", true); }
    finally { b.disabled = false; }
  });

  // ---------- Copia de seguridad y cargarla ----------
  const aB64 = (blob) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => mal(r.error); r.readAsDataURL(blob); });
  const deB64 = (s, tipo) => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: tipo }); };
  $("pr-copia").addEventListener("click", async (e) => {
    const b = e.currentTarget; let notas;
    try { notas = await todas(); } catch (_) { msg("No se ha podido leer la carpeta.", true); return; }
    if (!notas.length) { msg("No hay nada guardado todavía.", true); return; }
    b.disabled = true; msg("Preparando la copia…");
    try {
      const archivos = [];
      for (const n of notas) for (const a of (n.archivos || [])) { const r = await archivo(a.id).catch(() => null); if (r && r.blob) archivos.push({ id: a.id, tipo: r.blob.type || a.tipo, datos: await aB64(r.blob) }); }
      const js = JSON.stringify({ app: "ccoo-pruebas", v: 1, hecho: Date.now(), notas, archivos });
      const como = await baja(new Blob([js], { type: "application/json" }), `copia-carpeta-de-pruebas-${hoy()}.json`, true);
      if (como === "cancelado") { msg(""); return; }
      ponLS("ccoo-pruebas-copia", String(Date.now()));
      pintaEstado(NOTAS);
      msg("Copia hecha. Guárdala fuera del móvil (correo, ordenador).");
    } catch (_) { msg("No se ha podido hacer la copia.", true); }
    finally { b.disabled = false; }
  });
  $("pr-recupera-f").addEventListener("change", async (e) => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    try {
      let js; try { js = JSON.parse(await f.text()); } catch (_) { js = null; }
      if (!js || js.app !== "ccoo-pruebas" || !Array.isArray(js.notas)) { msg("Ese archivo no es una copia de «Mi carpeta de pruebas».", true); return; }
      const ya = new Set((await todas()).map(n => n.id));
      const yaArch = new Set(await op(["archivos"], "readonly", (s) => req(s("archivos").getAllKeys())));
      const datos = new Map((Array.isArray(js.archivos) ? js.archivos : []).filter(a => a && typeof a.id === "string").map(a => [a.id, a]));
      const notas = [], blobs = [], vistos = new Set();
      // Todo se prepara ANTES de escribir: si algo está roto, no se guarda nada a medias
      for (const n of js.notas) {
        if (!n || typeof n.id !== "string" || !n.id || ya.has(n.id) || vistos.has(n.id) || typeof n.asunto !== "string") continue;
        const cuando = fechaOk(n.cuando, null); if (cuando === null) continue;
        vistos.add(n.id);
        const arch = [];
        for (const a of (Array.isArray(n.archivos) ? n.archivos : [])) {
          if (!a || typeof a.id !== "string" || !datos.has(a.id)) continue;
          const d = datos.get(a.id); let blob;
          try { blob = deB64(String(d.datos || ""), String(d.tipo || a.tipo || "")); } catch (_) { continue; }
          // Si ese id ya existe (en el móvil o en otra nota del archivo), se le pone uno nuevo: nunca se machaca nada
          const id = yaArch.has(a.id) ? nuevoId() : a.id; yaArch.add(id);
          blobs.push({ id, blob });
          arch.push({ id, nombre: String(a.nombre || "archivo").slice(0, 120), tipo: String(blob.type || a.tipo || "").slice(0, 100), tam: blob.size, original: fechaOk(a.original, 0),
            huella: /^[0-9a-f]{64}$/.test(a.huella) ? a.huella : "", reducido: !!a.reducido, anadido: fechaOk(a.anadido, Date.now()), fechaArchivo: fechaOk(a.fechaArchivo, null) });
        }
        notas.push({ id: n.id, creado: fechaOk(n.creado, Date.now()), cambiado: fechaOk(n.cambiado, null), cuando, tipo: esTipo(n.tipo) ? n.tipo : "otro",
          asunto: String(n.asunto).slice(0, 100) || "Sin título", sinTitulo: !!n.sinTitulo, rapida: !!n.rapida, lugar: String(n.lugar || "").slice(0, 100), texto: String(n.texto || "").slice(0, 5000), archivos: arch });
      }
      if (notas.length) {
        await op(["notas", "archivos"], "readwrite", (s) => { notas.forEach(n => s("notas").put(n)); blobs.forEach(b => s("archivos").put(b)); });
        if (PERSISTE === null) await persistir();
      }
      await pinta();
      msg(notas.length ? `Cargado: ${notas.length === 1 ? "1 cosa" : notas.length + " cosas"}. Lo que ya tenías se queda igual.` : "Todo lo de ese archivo ya estaba en este móvil.");
    } catch (x) { msg(x && x.name === "QuotaExceededError" ? "No queda sitio en el móvil para cargar la copia. No se ha cargado nada." : "No se ha podido cargar ese archivo. No se ha cargado nada.", true); }
  });

  // Solo se abre la base cuando se entra en la carpeta
  if (location.hash === "#pruebas") pinta();
  addEventListener("hashchange", () => { if (cierraVisor) cierraVisor(); if (location.hash === "#pruebas") pinta(); else sueltaUrls(); });
})();
