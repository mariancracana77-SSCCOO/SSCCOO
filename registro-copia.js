// Que no se pierda nada del «Registro del conductor» (v264, petición n.º 96; lo pidió Lorena: «que todo el rato la
// información se coja, no solo a veces, por si se elimina sola sin querer o se para y está mal»).
//  - Segunda copia aparte en el móvil (IndexedDB «ccoo-registro-copia»): cada actividad, marca, corrección y punto de la
//    ruta se escribe en el mismo momento en su sitio de siempre y aquí. No se manda nada a ningún servidor.
//  - Al abrir se comparan las dos: si falta algo en el sitio de siempre, se recupera de la copia y se avisa.
//  - Pide al navegador que no borre los datos solo (almacenamiento persistente) y dice si lo ha concedido.
//  - Copia en un archivo que el conductor guarda o se envía (y «Recuperar de un archivo», que solo añade: no quita nada).
// Lo que no puede: si se borran los datos del navegador o se desinstala la app, se van las dos copias del móvil; por eso
// el archivo. Avisos arriba en #rg-alerta (también los usa ruta.js con RegistroCopia.alerta).
(function () {
  const $ = (i) => document.getElementById(i);
  if (!$("v-registro") || !window.RegistroCuentas) return;
  const RC = window.RegistroCuentas, { hora } = RC;
  const T = (x, o) => window.RegistroT ? window.RegistroT(x, o) : o ? String(x).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m)) : x;
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ico = (n) => `<svg class="icono" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const KEYS = ["ccoo-registro", "ccoo-registro-marcas", "ccoo-registro-km", "ccoo-registro-ruta", "ccoo-registro-marcas-pais", "ccoo-registro-auto", "ccoo-registro-viaje", "ccoo-registro-ruta-guarda"];
  const ARCHIVO_KEY = "ccoo-registro-archivo", APP = "ccoo-registro-copia";
  const fecha = (t) => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${hora(t)}`; };
  const lee = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const req = (r) => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
  const fin = (tx) => new Promise((ok, mal) => { tx.oncomplete = () => ok(); tx.onerror = () => mal(tx.error); tx.onabort = () => mal(tx.error); });

  // ---------- Avisos arriba (se quitan con «Entendido») ----------
  const AV = new Map();
  function pintaAlertas() {
    const c = $("rg-alerta"); if (!c) return;
    c.innerHTML = [...AV].map(([id, t]) => `<div class="rg-al rg-er">${ico("alerta")}<div><p>${esc(t)}</p><button type="button" class="btn sec" data-alerta-ok="${esc(id)}">${esc(T("Entendido"))}</button></div></div>`).join("");
    c.hidden = !AV.size;
  }
  function alerta(id, t) { if (t) AV.set(id, t); else AV.delete(id); pintaAlertas(); }
  $("rg-alerta").addEventListener("click", (e) => { const b = e.target.closest("[data-alerta-ok]"); if (b) alerta(b.dataset.alertaOk, null); });

  // ---------- La segunda copia (IndexedDB) ----------
  let BD = null;
  function bd() {
    if (BD) return BD;
    return (BD = new Promise((ok, mal) => {
      if (!("indexedDB" in window)) { mal(new Error("sin-idb")); return; }
      const r = indexedDB.open("ccoo-registro-copia", 1);
      r.onupgradeneeded = () => { r.result.createObjectStore("kv"); r.result.createObjectStore("p", { keyPath: "t" }); };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => { BD = null; mal(r.error || new Error("sin-idb")); };
      r.onblocked = () => { BD = null; mal(new Error("bloqueada")); };
    }));
  }
  let copiaMal = false;
  const marcaMal = () => { if (!copiaMal) { copiaMal = true; estado(); } };
  // Cada escritura va al momento, una a una (no por lotes)
  function guarda(k, texto) {
    if (typeof texto !== "string") return Promise.resolve();
    return bd().then(db => { const tx = db.transaction("kv", "readwrite"); tx.objectStore("kv").put({ texto, cuando: Date.now() }, k); return fin(tx); }).catch(marcaMal);
  }
  function punto(p) { return bd().then(db => { const tx = db.transaction("p", "readwrite"); tx.objectStore("p").put(p); return fin(tx); }).then(() => { if (ESTADO.puntos != null) { ESTADO.puntos++; estado(); } }, marcaMal); }
  // v267: borra los puntos de un día («No guardar» o los de 7 días que ya pasaron)
  function borraRango(a, b) { return bd().then(db => { const tx = db.transaction("p", "readwrite"); tx.objectStore("p").delete(IDBKeyRange.bound(a, b, false, true)); return fin(tx); }).then(() => { ESTADO.puntos = null; }); }
  function borraPuntos() { return bd().then(db => { const tx = db.transaction("p", "readwrite"); tx.objectStore("p").clear(); return fin(tx); }); }
  const claves = (db) => req(db.transaction("p", "readonly").objectStore("p").getAllKeys());
  const coge = (db, ks) => { const s = db.transaction("p", "readonly").objectStore("p"); return Promise.all(ks.map(k => req(s.get(k)))); };
  const pon = (db, l) => { const tx = db.transaction("p", "readwrite"), s = tx.objectStore("p"); l.forEach(p => s.put(p)); return fin(tx); };
  const todos = (db) => req(db.transaction("p", "readonly").objectStore("p").getAll());
  const seq = (texto) => { try { const g = JSON.parse(texto); return g && Array.isArray(g.log) ? (+g.seq || 0) : -1; } catch (_) { return -1; } };
  const sano = (k, texto) => { if (texto == null) return false; try { JSON.parse(texto); return k === "ccoo-registro" ? seq(texto) >= 0 : true; } catch (_) { return k === "ccoo-registro-marcas-pais"; } };
  const puntoBueno = (p) => p && isFinite(p.t) && p.t > 0 && isFinite(p.la) && Math.abs(p.la) <= 90 && isFinite(p.lo) && Math.abs(p.lo) <= 180 && isFinite(p.ac) && p.ac >= 0;

  // ---------- Comprobar al abrir que no falta nada ----------
  const ESTADO = { act: null, marcas: null, puntos: null, protegido: undefined };
  async function comprueba() {
    const rec = [];
    let db = null, dbr = null;
    try { db = await bd(); } catch (_) { copiaMal = true; }
    if (db) {
      for (const k of KEYS) {
        let c = null; try { c = await req(db.transaction("kv", "readonly").objectStore("kv").get(k)); } catch (_) { /* nada */ }
        let m = lee(k);
        const ct = c && typeof c.texto === "string" ? c.texto : null;
        if (k === "ccoo-registro" && ct != null && sano(k, ct) && sano(k, m) && seq(ct) > seq(m)) {
          // El sitio de siempre está, pero con menos cambios que la copia: se juntan las dos (nunca se quita lo que hay)
          const gm = JSON.parse(m), gc = JSON.parse(ct), ya = new Set(gm.log.map(x => x.s + "|" + x.k));
          const extra = gc.log.filter(x => x && RC.K[x.k] && isFinite(x.s) && !ya.has(x.s + "|" + x.k));
          gm.log = gm.log.concat(extra).sort((a, b) => a.s - b.s); gm.seq = Math.max(seq(ct), seq(m)) + 1;
          m = JSON.stringify(gm);
          try { localStorage.setItem(k, m); } catch (_) { /* nada */ }
          await guarda(k, m);
          if (extra.length) { rec.push(T("actividades")); if (window.RegistroPantalla && window.RegistroPantalla.relee) window.RegistroPantalla.relee(m); }
          continue;
        }
        const falta = ct != null && sano(k, ct) && (!sano(k, m) || (k === "ccoo-registro" && seq(ct) > seq(m)));
        if (falta) {
          try { localStorage.setItem(k, ct); } catch (_) { /* no se puede escribir: se usa la copia en pantalla */ }
          if (k === "ccoo-registro" && window.RegistroPantalla && window.RegistroPantalla.relee) window.RegistroPantalla.relee(ct);
          if (k === "ccoo-registro") rec.push(T("actividades")); else if (k === "ccoo-registro-marcas") rec.push(T("marcas de lugar")); else if (k === "ccoo-registro-km") rec.push(T("distancias corregidas")); else if (k === "ccoo-registro-ruta") rec.push(T("ajuste de la ruta")); else if (k === "ccoo-registro-auto") { rec.push(T("registro automático")); if (window.RegistroAuto) window.RegistroAuto.relee(ct); }
          else if (k === "ccoo-registro-viaje") { rec.push(T("salida y destino")); if (window.RegistroRuta && window.RegistroRuta.relee) window.RegistroRuta.relee(); }
        } else if (m != null && m !== ct && sano(k, m)) await guarda(k, m); // la copia se pone al día (o se crea la primera vez)
      }
    }
    try { dbr = window.RegistroRuta && window.RegistroRuta.bd ? await window.RegistroRuta.bd() : null; } catch (_) { dbr = null; }
    if (db && dbr) {
      try {
        const [km, kc] = await Promise.all([claves(dbr), claves(db)]), sm = new Set(km), sc = new Set(kc);
        const falta = kc.filter(k => !sm.has(k)), nuevos = km.filter(k => !sc.has(k));
        if (falta.length) { await pon(dbr, (await coge(db, falta)).filter(puntoBueno)); rec.push(T("{n} puntos de la ruta", { n: falta.length })); }
        if (nuevos.length) await pon(db, (await coge(dbr, nuevos)).filter(puntoBueno));
        ESTADO.puntos = sm.size + falta.length;
      } catch (_) { copiaMal = true; }
    } else if (dbr) { try { ESTADO.puntos = (await claves(dbr)).length; } catch (_) { /* nada */ } }
    if (rec.length) {
      alerta("recuperado", T("Faltaban datos en el sitio de siempre del móvil ({q}) y se han recuperado de la segunda copia. Revisa que esté todo y guarda una copia en un archivo.", { q: rec.join(", ") }));
      if (window.RegistroRuta && window.RegistroRuta.relee) window.RegistroRuta.relee();
    }
    await protege();
    estado();
  }
  // Pedir al navegador que no borre estos datos por su cuenta (lo decide él: suele darlo si la web está instalada como app)
  async function protege() {
    try {
      if (!(navigator.storage && navigator.storage.persisted)) { ESTADO.protegido = null; return; }
      let p = await navigator.storage.persisted();
      if (!p && navigator.storage.persist) p = await navigator.storage.persist();
      ESTADO.protegido = !!p;
    } catch (_) { ESTADO.protegido = null; }
  }
  function estado() {
    const u = $("rg-guarda-estado"); if (!u) return;
    let n = 0, nm = 0; try { const g = JSON.parse(lee("ccoo-registro") || "null"); n = g && Array.isArray(g.log) ? g.log.length : 0; } catch (_) { /* nada */ }
    try { const g = JSON.parse(lee("ccoo-registro-marcas") || "[]"); nm = Array.isArray(g) ? g.length : 0; } catch (_) { /* nada */ }
    const ar = +lee(ARCHIVO_KEY) || 0, li = [];
    li.push([true, T("Guardado al momento en este móvil: {a} actividades, {m} marcas y {p} puntos de ruta.", { a: n, m: nm, p: ESTADO.puntos == null ? "–" : ESTADO.puntos })]);
    li.push(copiaMal ? [false, T("Segunda copia: este navegador no la deja hacer (¿modo privado?). Guarda la copia en un archivo.")] : [true, T("Segunda copia aparte en el móvil: al día. Al abrir se comprueba que no falte nada.")]);
    li.push(ESTADO.protegido === true ? [true, T("Protección contra el borrado automático del navegador: activada.")]
      : ESTADO.protegido === false ? [false, T("El navegador no ha activado la protección contra el borrado automático (lo decide él; suele darla si instalas la web como app). Por eso hay segunda copia y copia en archivo.")]
      : ESTADO.protegido === null ? [false, T("Este navegador no deja pedir la protección contra el borrado automático.")] : [true, T("Comprobando…")]);
    li.push(ar ? [Date.now() - ar < 8 * 24 * 3600000, T("Última copia en archivo: {f}.", { f: fecha(ar) })] : [false, T("Aún no has guardado ninguna copia en archivo. Hazlo una vez a la semana y antes de cambiar de móvil.")]);
    u.innerHTML = li.map(([bien, t]) => `<li class="${bien ? "rg-ok" : "rg-wa"}">${ico(bien ? "check" : "alerta")}<span>${esc(t)}</span></li>`).join("");
  }

  // ---------- Copia en un archivo ----------
  async function datos() {
    const d = { app: APP, v: 1, creado: Date.now(), ls: {}, puntos: [] };
    let db = null; try { db = await bd(); } catch (_) { /* sin copia */ }
    for (const k of KEYS) {
      let v = lee(k);
      if (v == null && db) { try { const c = await req(db.transaction("kv", "readonly").objectStore("kv").get(k)); v = c && c.texto; } catch (_) { /* nada */ } }
      if (typeof v === "string") d.ls[k] = v;
    }
    try { d.puntos = await todos(await window.RegistroRuta.bd()); } catch (_) { try { d.puntos = db ? await todos(db) : []; } catch (_) { d.puntos = []; } }
    return d;
  }
  const nombre = () => { const d = new Date(), z = (n) => String(n).padStart(2, "0"); return `registro-conductor-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.json`; };
  const msg = (t, mal) => { const e = $("rg-guarda-msg"); e.textContent = t; e.className = "rg-guarda-msg" + (mal ? " zc-error" : ""); };
  const hecho = () => { try { localStorage.setItem(ARCHIVO_KEY, String(Date.now())); } catch (_) { /* nada */ } estado(); };
  $("rg-archivo").addEventListener("click", async () => {
    msg(T("Preparando la copia…"));
    try {
      const d = await datos(), n = nombre(), url = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: "application/json" }));
      const a = document.createElement("a"); a.href = url; a.download = n; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      hecho(); msg(T("Copia guardada en Descargas: {n}. Guárdala en un sitio seguro o envíatela.", { n }));
    } catch (_) { msg(T("No se ha podido preparar la copia."), true); }
  });
  const puedeEnviar = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(["{}"], "a.json", { type: "application/json" })] })); } catch (_) { return false; } };
  if (puedeEnviar()) $("rg-enviar").hidden = false;
  $("rg-enviar").addEventListener("click", async () => {
    msg(T("Preparando la copia…"));
    try {
      const d = await datos(), n = nombre();
      await navigator.share({ files: [new File([JSON.stringify(d)], n, { type: "application/json" })], title: T("Copia del registro del conductor") });
      hecho(); msg(T("Copia enviada: {n}.", { n }));
    } catch (e) { msg(e && e.name === "AbortError" ? T("No se ha enviado.") : T("No se ha podido enviar. Usa «Guardar copia en un archivo»."), !(e && e.name === "AbortError")); }
  });

  // Recuperar de un archivo: solo añade lo que falte; lo que ya hay no se toca
  $("rg-trae").addEventListener("click", () => $("rg-trae-in").click());
  $("rg-trae-in").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = "";
    if (!f) return;
    if (f.size > 80 * 1024 * 1024) { msg(T("El archivo es demasiado grande."), true); return; }
    let d; try { d = JSON.parse(await f.text()); } catch (_) { d = null; }
    if (!d || d.app !== APP || d.v !== 1 || typeof d.ls !== "object" || !d.ls) { msg(T("Este archivo no es una copia del registro del conductor."), true); return; }
    try {
      const r = await mezcla(d);
      msg(T("Recuperado del archivo del {f}: {a} actividades, {m} marcas y {p} puntos de ruta que faltaban. Lo que ya tenías no se ha tocado.", { f: fecha(+d.creado || 0), a: r.a, m: r.m, p: r.p }));
    } catch (_) { msg(T("No se ha podido recuperar el archivo."), true); }
    estado();
  });
  async function mezcla(d) {
    const r = { a: 0, m: 0, p: 0 }, js = (k, def) => { try { const v = JSON.parse(d.ls[k]); return v == null ? def : v; } catch (_) { return def; } };
    const reg = js("ccoo-registro", null);
    if (reg && Array.isArray(reg.log) && window.RegistroPantalla && window.RegistroPantalla.mezcla) r.a = window.RegistroPantalla.mezcla(reg.log);
    const mm = js("ccoo-registro-marcas", []);
    if (Array.isArray(mm) && mm.length) {
      let ya = []; try { ya = JSON.parse(lee("ccoo-registro-marcas") || "[]"); if (!Array.isArray(ya)) ya = []; } catch (_) { ya = []; }
      const s = new Set(ya.map(x => x && x.t + "|" + x.que)), nuevas = mm.filter(x => x && isFinite(x.t) && typeof x.que === "string" && !s.has(x.t + "|" + x.que));
      if (nuevas.length) { const l = ya.concat(nuevas).sort((a, b) => a.t - b.t), t = JSON.stringify(l); try { localStorage.setItem("ccoo-registro-marcas", t); } catch (_) { /* nada */ } guarda("ccoo-registro-marcas", t); r.m = nuevas.length; }
    }
    // Modo automático (v265): se añade lo que falte (misma hora y actividad = ya está); se queda apagado
    const au = js("ccoo-registro-auto", null);
    if (au && Array.isArray(au.log) && au.log.length) {
      let ya = null; try { ya = JSON.parse(lee("ccoo-registro-auto") || "null"); } catch (_) { ya = null; }
      if (!ya || !Array.isArray(ya.log)) ya = { v: 1, on: false, parado: "r", log: [], marcas: [] };
      const s = new Set(ya.log.map(x => x && x.s + "|" + x.k)), nuevos = au.log.filter(x => x && RC.K[x.k] && isFinite(x.s) && x.s > 0 && !s.has(x.s + "|" + x.k)).map(x => ({ k: x.k, s: +x.s }));
      if (nuevos.length) {
        ya.log = ya.log.concat(nuevos).sort((a, b) => a.s - b.s);
        const t = JSON.stringify(ya); try { localStorage.setItem("ccoo-registro-auto", t); } catch (_) { /* nada */ } guarda("ccoo-registro-auto", t);
        if (window.RegistroAuto) window.RegistroAuto.relee(t);
        r.a += nuevos.length;
      }
    }
    const kk = js("ccoo-registro-km", null);
    if (kk && kk.v === 1) {
      let ya = null; try { ya = JSON.parse(lee("ccoo-registro-km") || "null"); } catch (_) { ya = null; }
      if (!ya || ya.v !== 1) ya = { v: 1, d: {}, t: {} };
      let n = 0; ["d", "t"].forEach(q => Object.keys(kk[q] || {}).forEach(id => { if (!(id in (ya[q] = ya[q] || {})) && kk[q][id] && isFinite(kk[q][id].km)) { ya[q][id] = kk[q][id]; n++; } }));
      if (n) { const t = JSON.stringify(ya); try { localStorage.setItem("ccoo-registro-km", t); } catch (_) { /* nada */ } guarda("ccoo-registro-km", t); }
    }
    if (Array.isArray(d.puntos) && d.puntos.length && window.RegistroRuta && window.RegistroRuta.bd) {
      const dbr = await window.RegistroRuta.bd(), ya = new Set(await claves(dbr));
      const nuevos = d.puntos.filter(p => puntoBueno(p) && !ya.has(p.t)).map(p => { const q = { t: +p.t, la: +p.la, lo: +p.lo, ac: Math.round(+p.ac) }; if (p.n) q.n = 1; if (p.s) q.s = 1; return q; });
      if (nuevos.length) { await pon(dbr, nuevos); try { await pon(await bd(), nuevos); } catch (_) { /* nada */ } r.p = nuevos.length; ESTADO.puntos = (ESTADO.puntos || 0) + nuevos.length; }
    }
    if (window.RegistroRuta && window.RegistroRuta.relee) window.RegistroRuta.relee();
    return r;
  }

  window.RegistroCopia = { guarda, punto, borraPuntos, borraRango, alerta, estado };
  pintaAlertas();

  estado();
  addEventListener("rg-idioma", () => { estado(); pintaAlertas(); });
  // Se carga antes que ruta.js (que ya puede avisar al abrir); la comprobación espera a que esté todo
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", comprueba); else comprueba();
})();
