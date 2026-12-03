// Ruta por ubicación del «Registro del conductor» (v264, petición n.º 96 del padre, por Lorena y el Coordinador).
// Lo pedido: «que vaya cogiendo automáticamente en modo ruta y se apunte la información por donde pasa (aunque tenga que
// tenerlo abierto, como emergencia sirve)», ver la ruta en el mapa con los descansos, elegir de qué hora a qué hora, cómodo.
// Lo que hace:
//  - Empieza sola al pulsar Conducción (la primera vez pregunta en la página y luego el móvil pide el permiso) y para con
//    cualquier otra actividad. Al cambiar de actividad apunta un punto suelto, para saber dónde fue la carga o el descanso.
//  - Guarda cada punto al momento en IndexedDB del móvil (base «ccoo-ruta»): si se cierra la web o se apaga el móvil, lo
//    guardado hasta ahí se queda. No se manda nada a ningún servidor ni a servicios de fuera (sin nombres de calles).
//  - Poco gasto: un punto cuando te mueves 30 m o pasa 1 minuto; descarta los muy imprecisos (más de 500 m) y marca los
//    dudosos (más de 50 m). Mantiene la pantalla encendida mientras graba (Wake Lock) si el móvil lo deja.
//  - Lo que NO puede (es una web): grabar con la pantalla apagada o con otra app delante. Ahí queda un hueco: en el mapa y
//    en el PDF no se une con una línea, se marca (RegistroCuentas.trozosRuta).
//  - Mapa (Leaflet alojado aquí y fondo de tile.openstreetmap.org, que ya está en la CSP y lo usan Aparcamientos y Muelles):
//    las teselas solo se piden al abrir el mapa y el servidor ve la zona que se mira, no la ruta guardada.
// Ajuste en localStorage «ccoo-registro-ruta» {on: true | false} (sin él, se pregunta la primera vez).
(function () {
  const RC = window.RegistroCuentas, $ = (i) => document.getElementById(i);
  if (!RC || !$("v-registro")) return;
  const { hora, dur, inicioDia, diaSiguiente, diaAnterior, trozosRuta, km, tramo, NOMBRE_DESCANSO, K, distancias, lugares, lugarTxt, QUE_LUGAR } = RC;
  const H = 3600000, M = 60000, AJ_KEY = "ccoo-registro-ruta", T = (x, o) => o ? String(x).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m)) : x;
  const ico = (n) => `<svg class="icono" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  let AJ = { on: null };
  try { const g = JSON.parse(localStorage.getItem(AJ_KEY) || "null"); if (g && typeof g.on === "boolean") AJ.on = g.on; } catch (_) { /* sin ajuste: se pregunta */ }
  const copia = (k, texto) => { if (window.RegistroCopia) window.RegistroCopia.guarda(k, texto); }; // segunda copia (registro-copia.js)
  const guardaAj = () => { const t = JSON.stringify(AJ); copia(AJ_KEY, t); try { localStorage.setItem(AJ_KEY, t); } catch (_) { /* nada */ } };

  // ---------- Guardado en el móvil (IndexedDB) ----------
  let BD = null;
  function bd() {
    if (BD) return BD;
    return (BD = new Promise((ok, mal) => {
      if (!("indexedDB" in window)) { mal(new Error("sin-idb")); return; }
      const r = indexedDB.open("ccoo-ruta", 1);
      r.onupgradeneeded = () => { r.result.createObjectStore("p", { keyPath: "t" }); };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => { BD = null; mal(r.error || new Error("sin-idb")); };
      r.onblocked = () => { BD = null; mal(new Error("bloqueada")); };
    }));
  }
  // Cada punto se escribe al momento, uno a uno, aquí y en la segunda copia (no se espera a juntar varios)
  async function guardaPunto(p) {
    if (window.RegistroCopia) window.RegistroCopia.punto(p);
    const db = await bd();
    return new Promise((ok, mal) => { const tx = db.transaction("p", "readwrite"); tx.objectStore("p").put(p); tx.oncomplete = () => ok(); tx.onerror = () => mal(tx.error); tx.onabort = () => mal(tx.error); });
  }
  async function puntos(a, b) {
    const db = await bd();
    return new Promise((ok, mal) => { const tx = db.transaction("p", "readonly"), q = tx.objectStore("p").getAll(IDBKeyRange.bound(a, b, false, true)); q.onsuccess = () => ok(q.result || []); q.onerror = () => mal(q.error); });
  }
  async function cuantos() {
    const db = await bd();
    return new Promise((ok) => { const q = db.transaction("p", "readonly").objectStore("p").count(); q.onsuccess = () => ok(q.result); q.onerror = () => ok(0); });
  }
  async function borraTodo() {
    if (window.RegistroCopia) await window.RegistroCopia.borraPuntos(); // si no, la copia la volvería a poner al abrir
    const db = await bd();
    return new Promise((ok, mal) => { const tx = db.transaction("p", "readwrite"); tx.objectStore("p").clear(); tx.oncomplete = () => ok(); tx.onerror = () => mal(tx.error); });
  }

  // ---------- Grabar ----------
  let VIGIA = null, CANDADO = null, ULT = null, FIX = null, nuevoTrozo = true, estado = "", fallo = "", hay = 0, manual = false; // manual: la ruta la ha empezado el conductor con «Empiezo la jornada aquí»
  const conduciendo = () => { const u = window.RegistroPantalla && window.RegistroPantalla.actual(); return !!(u && u.k === "c"); };
  // Lorena (3/12/2026): con el «Modo automático» encendido (auto.js, «ccoo-registro-auto»), la ruta se apunta toda la jornada
  const autoOn = () => { try { const g = JSON.parse(localStorage.getItem("ccoo-registro-auto") || "null"); return !!(g && g.on === true); } catch (_) { return false; } };
  const graba = () => conduciendo() || manual || autoOn();
  async function candado() { try { if (VIGIA != null && !document.hidden && "wakeLock" in navigator && !CANDADO) { CANDADO = await navigator.wakeLock.request("screen"); CANDADO.addEventListener("release", () => { CANDADO = null; }); } } catch (_) { CANDADO = null; } }
  function suelta() { try { CANDADO && CANDADO.release(); } catch (_) { /* nada */ } CANDADO = null; }
  // Latido (v264, Lorena): mientras graba, cada 30 s se apunta «sigo grabando». Si al volver el último latido es viejo,
  // la grabación se paró (web cerrada, pantalla apagada, móvil reiniciado): se avisa con las horas del hueco y sigue sola.
  const GRABA_KEY = "ccoo-registro-graba";
  let LATE = null;
  const leeGraba = () => { try { const g = JSON.parse(localStorage.getItem(GRABA_KEY) || "null"); return g && typeof g.on === "boolean" && isFinite(g.ult) ? g : null; } catch (_) { return null; } };
  const latido = (on) => { try { localStorage.setItem(GRABA_KEY, JSON.stringify({ on, ult: Date.now(), manual })); } catch (_) { /* nada */ } };
  const cuando = (t) => { const d = new Date(t); return (inicioDia(t) === inicioDia(Date.now()) ? "" : `${d.getDate()}/${d.getMonth() + 1} `) + hora(t); };
  function revisa() {
    const g = leeGraba(), ahora = Date.now();
    if (!g || !g.on || ahora - g.ult <= RC.HUECO) return;
    const sigue = AJ.on === true && graba();
    if (window.RegistroCopia) window.RegistroCopia.alerta("parada", T("La ruta dejó de apuntarse de {a} a {b} ({d}): se cerró la web, se apagó la pantalla o se reinició el móvil. Ese rato sale como hueco en el día, el mapa y el PDF.", { a: cuando(g.ult), b: hora(ahora), d: dur(ahora - g.ult) }) + " " + (sigue ? T("Ya se vuelve a apuntar.") : T("Para seguir, pulsa Conducción o «Empiezo la jornada aquí».")));
    latido(sigue);
  }
  function empieza() {
    if (VIGIA != null) return;
    if (!("geolocation" in navigator)) { fallo = T("Este navegador no da la ubicación: no se puede apuntar la ruta."); pinta(); return; }
    fallo = ""; estado = T("Buscando la señal del GPS…"); nuevoTrozo = true;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (_) { /* nada */ }
    VIGIA = navigator.geolocation.watchPosition(llega, error, { enableHighAccuracy: true, maximumAge: 5000, timeout: 60000 });
    latido(true); clearInterval(LATE); LATE = setInterval(() => { if (VIGIA != null && !document.hidden) latido(true); }, 30000);
    candado(); pinta();
  }
  function para() {
    if (VIGIA != null) { try { navigator.geolocation.clearWatch(VIGIA); } catch (_) { /* nada */ } }
    VIGIA = null; suelta(); nuevoTrozo = true; estado = ""; clearInterval(LATE); LATE = null; latido(false); pinta();
  }
  function llega(pos) {
    const c = pos.coords, t = Date.now();
    FIX = { la: c.latitude, lo: c.longitude, ac: c.accuracy, t };
    // Para el modo automático (auto.js): cada posición con su velocidad, antes de filtrar
    try { dispatchEvent(new CustomEvent("rg-pos", { detail: { t, la: c.latitude, lo: c.longitude, ac: c.accuracy, v: c.speed } })); } catch (_) { /* nada */ }
    if (mapa.abierto) mapa.yo();
    if (!(c.accuracy <= 500)) { estado = T("Ubicación muy poco precisa ({m} m): no se apunta hasta que mejore.", { m: Math.round(c.accuracy) }); pinta(); return; }
    const p = { t, la: +c.latitude.toFixed(6), lo: +c.longitude.toFixed(6), ac: Math.round(c.accuracy) };
    if (nuevoTrozo) p.n = 1;
    if (!nuevoTrozo && ULT && t - ULT.t < M && km(ULT, p) * 1000 < Math.max(30, c.accuracy / 2)) { estado = T("Grabando la ruta"); pinta(); return; }
    nuevoTrozo = false; ULT = p;
    guardaPunto(p).then(() => { hay++; fallo = ""; estado = T("Grabando la ruta · último punto a las {h}", { h: hora(t) }) + (p.ac > 50 ? " · " + T("poco preciso ({m} m)", { m: p.ac }) : ""); pinta(); mapa.nuevo(p); if (window.RegistroPantalla) window.RegistroPantalla.refresca(); },
      () => { fallo = T("No se ha podido guardar la ruta en el móvil (¿memoria llena o modo privado?). El registro de actividades sigue bien."); pinta(); });
  }
  function error(e) {
    if (e && e.code === 1) { para(); fallo = T("Sin permiso de ubicación. Para apuntar la ruta, dale permiso en Ajustes del móvil > Aplicaciones > el navegador (o esta app) > Permisos > Ubicación, y vuelve a pulsar Conducción."); if (window.RegistroCopia) window.RegistroCopia.alerta("permiso", T("La ruta no se puede apuntar: falta el permiso de ubicación.") + " " + T("Dale permiso en Ajustes del móvil > Aplicaciones > el navegador (o esta app) > Permisos > Ubicación.")); }
    else estado = T("Sin señal del GPS ahora mismo. Se sigue intentando; el tiempo sin señal saldrá como hueco.");
    pinta();
  }
  // Un punto suelto al cambiar de actividad (dónde fue el descanso, la carga…). Vale el último si es reciente.
  function puntoSuelto() {
    if (AJ.on !== true || !("geolocation" in navigator)) return;
    const guarda = (la, lo, ac) => { if (!(ac <= 500)) return; const t = Date.now(), p = { t, la: +la.toFixed(6), lo: +lo.toFixed(6), ac: Math.round(ac), n: 1, s: 1 }; guardaPunto(p).then(() => { hay++; mapa.nuevo(p); if (window.RegistroPantalla) window.RegistroPantalla.refresca(); pinta(); }, () => {}); };
    if (FIX && Date.now() - FIX.t < 2 * M) guarda(FIX.la, FIX.lo, FIX.ac);
    else try { navigator.geolocation.getCurrentPosition(p => guarda(p.coords.latitude, p.coords.longitude, p.coords.accuracy), () => {}, { enableHighAccuracy: true, maximumAge: 60000, timeout: 20000 }); } catch (_) { /* nada */ }
  }
  // Lo llama registro.js al pulsar una actividad
  function actividad(k) {
    if (k === "c") {
      if (AJ.on === true) { empieza(); puntoSuelto(); }
      else if (AJ.on === null) { $("rg-ruta-pide").hidden = false; $("rg-ruta-pide").scrollIntoView({ block: "nearest" }); }
    } else { manual = false; if (!autoOn()) para(); puntoSuelto(); }
    pinta();
  }
  // Lo llama registro.js tras deshacer, borrar, recuperar o un cambio en otra pestaña
  function sincroniza() { if (AJ.on === true && graba()) empieza(); else para(); }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { nuevoTrozo = true; return; } // la web deja de recibir la ubicación: lo que venga después es otro trozo
    if (VIGIA != null) revisa();
    if (AJ.on === true && graba()) { if (VIGIA == null) empieza(); else candado(); }
    pinta();
  });

  // ---------- En la página ----------
  function pinta() {
    const e = $("rg-ruta-estado"), on = AJ.on === true, b = $("rg-ruta-onoff");
    b.setAttribute("aria-pressed", String(on));
    b.querySelector("span").textContent = T(on ? "Apuntar la ruta al conducir: Sí" : "Apuntar la ruta al conducir: No");
    let t, cl = "";
    if (fallo) { t = fallo; cl = "rg-er"; }
    else if (!on) t = AJ.on === null ? T("La ruta no se apunta todavía. Se pregunta al pulsar Conducción.") : T("Apagado: la ruta no se apunta.");
    else if (VIGIA != null) { t = estado || T("Grabando la ruta"); cl = "rg-ok"; if (!CANDADO && "wakeLock" in navigator && !document.hidden) t += " · " + T("ojo: el móvil no deja mantener la pantalla encendida; súbele el tiempo de apagado"); }
    else t = conduciendo() ? T("Lista para grabar.") : T("En pausa: se apunta solo mientras conduces.");
    e.textContent = t; e.className = "rg-ruta-estado " + cl;
    $("rg-ruta-borra").hidden = !hay;
  }
  $("rg-ruta-si").addEventListener("click", () => { AJ.on = true; guardaAj(); $("rg-ruta-pide").hidden = true; if (graba()) { empieza(); puntoSuelto(); } pinta(); });
  $("rg-ruta-no").addEventListener("click", () => { AJ.on = false; guardaAj(); $("rg-ruta-pide").hidden = true; pinta(); });
  $("rg-ruta-onoff").addEventListener("click", () => {
    AJ.on = AJ.on !== true; guardaAj(); fallo = ""; $("rg-ruta-pide").hidden = true;
    if (AJ.on && conduciendo()) { empieza(); puntoSuelto(); } else if (!AJ.on) para();
    pinta();
  });
  $("rg-ruta-borra").addEventListener("click", () => { $("rg-ruta-pide-borra").hidden = false; });
  $("rg-ruta-no-borra").addEventListener("click", () => { $("rg-ruta-pide-borra").hidden = true; });
  $("rg-ruta-si-borra").addEventListener("click", () => {
    borraTodo().then(() => { hay = 0; ULT = null; nuevoTrozo = true; $("rg-ruta-pide-borra").hidden = true; if (window.RegistroPantalla) window.RegistroPantalla.refresca(); pinta(); },
      () => { fallo = T("No se ha podido borrar la ruta."); pinta(); });
  });
  // Lorena (3/12/2026): el mapa está siempre aquí, debajo de lo escrito (se carga al llegar a él). «Ver en grande» lo pone
  // a pantalla completa y la X (solo en grande) lo vuelve a dejar en la página. Este botón lleva al mapa de hoy.
  $("rg-ruta-mapa").addEventListener("click", () => mapa.abre(inicioDia(Date.now()), true));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((l) => { if (l.some(x => x.isIntersecting)) { io.disconnect(); if (!mapa.abierto) mapa.abre(inicioDia(Date.now())); } }, { rootMargin: "200px" });
    io.observe($("rg-mapa-sitio"));
  }

  // ---------- Lugar a mano, como en el tacógrafo (v264, Lorena) ----------
  // El conductor apunta el país al empezar y acabar la jornada y al entrar en otro país (Reg. 165/2014, art. 34.7).
  // Se guarda la hora y, si el móvil deja, la ubicación. Solo en este móvil (localStorage ccoo-registro-marcas).
  const MARCAS_KEY = "ccoo-registro-marcas";
  const marcas = () => { try { const g = JSON.parse(localStorage.getItem(MARCAS_KEY) || "[]"); return Array.isArray(g) ? g.filter(m => m && isFinite(m.t) && typeof m.que === "string") : []; } catch (_) { return []; } };
  const guardaMarcas = (l) => { const t = JSON.stringify(l); copia(MARCAS_KEY, t); try { localStorage.setItem(MARCAS_KEY, t); return true; } catch (_) { return false; } };
  // «No usar mi ubicación» (Lorena): se recuerda en este móvil
  try { $("rg-marca-sinubi").checked = localStorage.getItem(MARCAS_KEY + "-sinubi") === "1"; } catch (_) { /* nada */ }
  $("rg-marca-sinubi").addEventListener("change", (e) => { try { localStorage.setItem(MARCAS_KEY + "-sinubi", e.target.checked ? "1" : "0"); } catch (_) { /* nada */ } });
  try { const p = localStorage.getItem(MARCAS_KEY + "-pais"); if (p && $("rg-pais").querySelector(`option[value="${CSS.escape(p)}"]`)) $("rg-pais").value = p; } catch (_) { /* nada */ }
  const msgMarca = (t, mal) => { const e = $("rg-marca-msg"); e.textContent = t; e.className = "rg-marca-msg" + (mal ? " zc-error" : ""); };
  const pintaQuita = () => { const l = marcas(); $("rg-marca-quita").hidden = !l.length || Date.now() - l[l.length - 1].t > 24 * H; };
  let marcando = false;
  $("rg-marcas").addEventListener("click", (e) => {
    const b = e.target.closest("[data-marca]"); if (!b || marcando) return;
    // Hora a mano (Lorena: «poder poner inicio»): si se pone, es de hoy (o de ayer si aún no ha llegado) y sin ubicación
    const hv = $("rg-marca-h").value, ahora = Date.now();
    let t = ahora;
    if (/^\d{2}:\d{2}$/.test(hv)) { const d = new Date(ahora), [hh, mm] = hv.split(":").map(Number); d.setHours(hh, mm, 0, 0); t = d.getTime(); if (t > ahora + M) { d.setDate(d.getDate() - 1); t = d.getTime(); } } // setDate guarda la hora aunque cambie la hora oficial
    const sinUbi = $("rg-marca-sinubi").checked, aMano = sinUbi || Math.abs(ahora - t) > 5 * M;
    const que = b.dataset.marca, pais = $("rg-pais").value, NOM = { inicio: "Inicio de jornada", fin: "Fin de jornada", frontera: "Entrada en el país" };
    copia(MARCAS_KEY + "-pais", pais); try { localStorage.setItem(MARCAS_KEY + "-pais", pais); } catch (_) { /* nada */ }
    const l = marcas(), u = l[l.length - 1];
    if (u && u.que === que && t - u.t < 2 * M) { msgMarca(T("Ya lo has apuntado hace un momento.")); return; }
    const guarda = (pos) => {
      const m = { t, que, pais }; if (pos && pos.ac <= 500) Object.assign(m, { la: +pos.la.toFixed(6), lo: +pos.lo.toFixed(6), ac: Math.round(pos.ac) });
      const l2 = marcas(); l2.push(m);
      if (!guardaMarcas(l2)) { msgMarca(T("No se ha podido guardar en este móvil."), true); marcando = false; return; }
      marcando = false;
      $("rg-marca-h").value = "";
      msgMarca(T("Apuntado: {q} a las {h} · {p}", { q: T(NOM[que]), h: (inicioDia(t) === inicioDia(ahora) ? "" : T("ayer") + " ") + hora(t), p: T(RC.PAISES[pais] || pais) }) + (aMano ? " · " + (sinUbi ? T("sin ubicación (lo has elegido)") : T("sin ubicación (hora puesta a mano)")) : m.la != null ? " · " + T("con tu ubicación") + (m.ac > 50 ? " (" + T("poco precisa") + ")" : "") : " · " + T("sin ubicación (el móvil no la ha dado)")));
      if (que === "inicio") { manual = true; if (VIGIA != null) latido(true); if (AJ.on === true) empieza(); } // la ruta es un extra: si está apagada, la marca se apunta igual y no se pregunta nada
      if (que === "fin") { manual = false; if (!conduciendo()) para(); else latido(true); }
      pintaQuita(); pinta(); if (window.RegistroPantalla) window.RegistroPantalla.refresca();
    };
    marcando = true; msgMarca(T("Buscando tu ubicación…"));
    if (aMano) guarda(null);
    else if (FIX && ahora - FIX.t < 2 * M) guarda(FIX);
    else if (!("geolocation" in navigator)) guarda(null);
    else try { navigator.geolocation.getCurrentPosition(p => { FIX = { la: p.coords.latitude, lo: p.coords.longitude, ac: p.coords.accuracy, t: Date.now() }; guarda(FIX); }, () => guarda(null), { enableHighAccuracy: true, maximumAge: 60000, timeout: 15000 }); } catch (_) { guarda(null); }
  });
  $("rg-marca-quita").addEventListener("click", () => {
    const l = marcas(); if (!l.length) return;
    const u = l.pop(); if (!guardaMarcas(l)) { msgMarca(T("No se ha podido guardar en este móvil."), true); return; }
    msgMarca(T("Quitada la marca de las {h}.", { h: hora(u.t) })); pintaQuita(); if (window.RegistroPantalla) window.RegistroPantalla.refresca();
  });
  pintaQuita();

  // ---------- Mapa a pantalla completa ----------
  let LEAFLET = null;
  function cargaLeaflet() {
    if (LEAFLET) return LEAFLET;
    return (LEAFLET = new Promise((ok, mal) => {
      if (window.L && window.L.map) { ok(window.L); return; }
      const v = typeof VERSION_WEB !== "undefined" ? VERSION_WEB : "";
      const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "lib/leaflet.css?v=" + v; document.head.appendChild(css);
      const js = document.createElement("script"); js.src = "lib/leaflet.js?v=" + v;
      js.onload = () => ok(window.L); js.onerror = () => { LEAFLET = null; js.remove(); mal(new Error("sin-leaflet")); };
      document.head.appendChild(js);
    }));
  }
  const OSCURO_KEY = "ccoo-registro-mapa-oscuro";
  const mapa = {
    abierto: false, capa: null, m: null, L: null, dia: 0, rango: "todo", grupo: null, yoM: null, seguir: true, vivos: null,
    async abre(dia, ir) {
      this.dia = dia; this.rango = "todo"; this.seguir = true;
      if (!this.capa) this.monta();
      if (ir) $("rg-mapa-sitio").scrollIntoView({ behavior: "smooth", block: "start" });
      this.capa.querySelector("[data-m=rango]").value = "todo"; this.capa.querySelector(".rg-mapa-entre").hidden = true;
      this.capa.hidden = false; this.abierto = true;
      this.msg("");
      try { this.L = await cargaLeaflet(); } catch (_) { this.msg(T("No se ha podido cargar el mapa. Comprueba la conexión; la ruta sigue guardada y sale en el PDF.")); return; }
      if (!this.m) {
        const L = this.L;
        this.m = L.map(this.capa.querySelector(".rg-mapa"), { zoomControl: false, attributionControl: true });
        this.m.attributionControl.setPrefix(false);
        const t = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(this.m);
        let avisado = false;
        t.on("tileerror", () => { if (!avisado) { avisado = true; this.msg(T("Sin internet no se ve el fondo del mapa, pero la ruta sí, y se sigue guardando.")); } });
        this.m.on("dragstart", () => { this.seguir = false; });
        this.m.setView([40.4, -3.7], 6);
      }
      setTimeout(() => { if (this.m) { this.m.invalidateSize(); this.encuadra(); } }, 80); // encuadrar otra vez cuando la capa ya tiene su tamaño
      this.pinta(true);
    },
    // «Cerrar» solo sale de la pantalla completa: el mapa se queda en la página.
    cierra() { if (this.capa && this.capa.classList.contains("rg-mapa-grande")) this.grande(false); },
    grande(on) {
      const c = this.capa; c.classList.toggle("rg-mapa-grande", on); document.body.classList.toggle("rg-mapa-abierto", on);
      if (on) { c.setAttribute("role", "dialog"); c.setAttribute("aria-modal", "true"); } else { c.removeAttribute("role"); c.removeAttribute("aria-modal"); }
      const g = c.querySelector("[data-m=grande]"); g.setAttribute("aria-pressed", String(on)); g.setAttribute("aria-label", on ? T("Ver el mapa más pequeño") : T("Ver el mapa en grande"));
      (on ? c.querySelector(".rg-mapa-x") : g).focus();
      setTimeout(() => { if (this.m) { this.m.invalidateSize(); this.encuadra(); } }, 80);
    },
    msg(t) { if (this.capa) this.capa.querySelector(".rg-mapa-msg").textContent = t; },
    monta() {
      const c = document.createElement("div"); c.className = "rg-mapa-capa"; c.hidden = true;
      c.setAttribute("aria-label", T("Mapa de la ruta"));
      try { if (localStorage.getItem(OSCURO_KEY) === "1") c.classList.add("rg-oscuro"); } catch (_) { /* sin almacenamiento: mapa claro */ }
      c.innerHTML = `<div class="rg-mapa-barra"><button type="button" class="rg-mb" data-m="ant" aria-label="${T("Día anterior")}">${ico("izq")}</button><b class="rg-mapa-tit"></b><button type="button" class="rg-mb" data-m="sig" aria-label="${T("Día siguiente")}">${ico("der")}</button><button type="button" class="rg-mb" data-m="grande" aria-pressed="false" aria-label="${T("Ver el mapa en grande")}">${ico("grande")}</button><button type="button" class="rg-mb rg-mapa-x" data-m="x" aria-label="${T("Cerrar el mapa")}">${ico("cerrar")}</button></div>
        <div class="rg-mapa-horas"><label><span>${T("Horas")}</span><select data-m="rango"><option value="todo">${T("Todo el día")}</option><option value="2h">${T("Últimas 2 horas")}</option><option value="man">${T("Mañana (0 a 12 h)")}</option><option value="tar">${T("Tarde (12 a 24 h)")}</option><option value="elegir">${T("Elegir horas")}</option></select></label>
        <span class="rg-mapa-entre" hidden><input type="time" data-m="a" aria-label="${T("Desde")}" value="00:00"> – <input type="time" data-m="b" aria-label="${T("Hasta")}" value="23:59"></span></div>
        <div class="rg-mapa-caja"><div class="rg-mapa"></div>
        <div class="rg-mapa-bot"><button type="button" class="rg-mb" data-m="mas" aria-label="${T("Acercar")}">${ico("mas")}</button><button type="button" class="rg-mb" data-m="menos" aria-label="${T("Alejar")}">${ico("menos")}</button><button type="button" class="rg-mb" data-m="yo" aria-label="${T("Ver mi ubicación")}">${ico("diana")}</button><button type="button" class="rg-mb" data-m="toda" aria-label="${T("Ver toda la ruta")}">${ico("mapa")}</button><button type="button" class="rg-mb" data-m="oscuro" aria-label="${T("Pantalla oscura para gastar menos batería")}" aria-pressed="false">${ico("luna")}</button></div></div>
        <p class="rg-mapa-msg" aria-live="polite"></p><div class="rg-mapa-res"></div>`;
      $("rg-mapa-sitio").appendChild(c); this.capa = c;
      c.addEventListener("click", (e) => {
        const b = e.target.closest("[data-m]"); if (!b || b.tagName === "SELECT" || b.tagName === "INPUT") return;
        const q = b.dataset.m;
        if (q === "x") this.cierra();
        else if (q === "grande") this.grande(!c.classList.contains("rg-mapa-grande"));
        else if (q === "mas" && this.m) this.m.zoomIn();
        else if (q === "menos" && this.m) this.m.zoomOut();
        else if (q === "toda") { this.seguir = false; this.encuadra(); }
        else if (q === "yo") this.miUbicacion();
        else if (q === "oscuro") { const on = c.classList.toggle("rg-oscuro"); b.setAttribute("aria-pressed", String(on)); try { localStorage.setItem(OSCURO_KEY, on ? "1" : "0"); } catch (_) { /* nada */ } if (on) this.msg(T("Pantalla oscura: gasta menos batería. La web no puede bajar el brillo del móvil; bájalo tú si hace falta.")); }
        else if (q === "ant") { this.dia = diaAnterior(this.dia); this.seguir = false; this.pinta(true); }
        else if (q === "sig" && this.dia < inicioDia(Date.now())) { this.dia = diaSiguiente(this.dia); this.pinta(true); }
      });
      c.addEventListener("change", (e) => {
        const q = e.target.dataset.m;
        if (q === "rango") { this.rango = e.target.value; c.querySelector(".rg-mapa-entre").hidden = this.rango !== "elegir"; this.pinta(true); }
        else if (q === "a" || q === "b") this.pinta(true);
      });
      c.addEventListener("keydown", (e) => { if (e.key === "Escape") this.cierra(); });
      c.querySelector("[data-m=oscuro]").setAttribute("aria-pressed", String(c.classList.contains("rg-oscuro")));
    },
    // De qué hora a qué hora se mira
    tramo() {
      const a = this.dia, b = diaSiguiente(a), now = Date.now(), en = (hhmm) => { const [h, m] = String(hhmm || "0:0").split(":").map(Number); const d = new Date(a); d.setHours(h || 0, m || 0, 0, 0); return d.getTime(); };
      if (this.rango === "2h") return [Math.max(a, Math.min(b, now) - 2 * H), Math.min(b, now)];
      if (this.rango === "man") return [a, en("12:00")];
      if (this.rango === "tar") return [en("12:00"), b];
      if (this.rango === "elegir") { const x = en(this.capa.querySelector("[data-m=a]").value), y = this.capa.querySelector("[data-m=b]").value === "23:59" ? b : en(this.capa.querySelector("[data-m=b]").value); return y > x ? [x, y] : [x, x]; }
      return [a, b];
    },
    async pinta(encuadrar) {
      if (!this.abierto) return;
      const hoy = inicioDia(Date.now()), d = new Date(this.dia).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
      this.capa.querySelector(".rg-mapa-tit").textContent = this.dia === hoy ? T("Hoy") : d.charAt(0).toUpperCase() + d.slice(1);
      this.capa.querySelector("[data-m=sig]").disabled = this.dia >= hoy;
      const [a, b] = this.tramo();
      let p = [];
      try { p = await puntos(a, b); } catch (_) { this.msg(T("No se ha podido leer la ruta guardada en el móvil.")); }
      this.dibuja(p, a, b, encuadrar);
    },
    dibuja(p, a, b, encuadrar) {
      const L = this.L; if (!L || !this.m) return;
      if (this.grupo) this.grupo.remove();
      const g = L.layerGroup().addTo(this.m), r = trozosRuta(p);
      r.trozos.forEach(t => { if (t.length > 1) L.polyline(t.map(q => [q.la, q.lo]), { color: "#1e4f9c", weight: 6, opacity: 0.9 }).addTo(g); });
      // Huecos: no se dibuja el camino (no se sabe), solo dónde se perdió y dónde volvió la ubicación
      r.trozos.forEach((t, i) => {
        if (i > 0) L.circleMarker([t[0].la, t[0].lo], { radius: 6, color: "#6b6b6b", fillColor: "#fff", fillOpacity: 1, weight: 3 }).bindTooltip(T("Vuelve la ubicación ({h})", { h: hora(t[0].t) })).addTo(g);
        if (i < r.trozos.length - 1) { const u = t[t.length - 1]; L.circleMarker([u.la, u.lo], { radius: 6, color: "#6b6b6b", fillColor: "#6b6b6b", fillOpacity: 1, weight: 3 }).bindTooltip(T("Hueco: sin ubicación desde las {h}", { h: hora(u.t) })).addTo(g); }
      });
      // v264 (Lorena): dónde empieza y acaba la jornada y dónde se para o se cambia de actividad (punto guardado más cercano, hasta 5 min)
      const log = (() => { try { return JSON.parse(localStorage.getItem(RC.KEY) || "null").log || []; } catch (_) { return []; } })().filter(x => x && K[x.k] && isFinite(x.s)).sort((x, y) => x.s - y.s);
      const now = Date.now(), dd = tramo(log, a, b, now), lu = lugares(log, a, b, p, now, marcas());
      const COL = { inicio: "#1b7f3b", fin: "#ab1012", sale: "#1e4f9c", para: "#c76b00", tres: "#ffffff", frontera: "#6b4a99" };
      lu.forEach(x => {
        if (!x.p) return;
        const grande = x.que === "inicio" || x.que === "fin";
        L.circleMarker([x.p.la, x.p.lo], { radius: grande ? 12 : 8, color: grande || x.que === "tres" ? "#111" : "#fff", fillColor: x.k === "r" && !grande ? "#1b7f3b" : COL[x.que], fillOpacity: 1, weight: 3 }).bindTooltip(`${hora(x.t)} · ${esc(T(lugarTxt(x)))}`).addTo(g);
      });
      if (p.length) {
        L.circleMarker([p[0].la, p[0].lo], { radius: 8, color: "#fff", fillColor: "#1b7f3b", fillOpacity: 1, weight: 3 }).bindTooltip(T("Primer punto ({h})", { h: hora(p[0].t) })).addTo(g);
        const u = p[p.length - 1];
        L.circleMarker([u.la, u.lo], { radius: 8, color: "#fff", fillColor: "#ab1012", fillOpacity: 1, weight: 3 }).bindTooltip(T("Último punto ({h})", { h: hora(u.t) })).addTo(g);
      }
      this.grupo = g; this.vivos = { p, a, b };
      const desc = dd.descansos.filter(x => !x.tipo.startsWith("pausa15"));
      const corr = (() => { try { return JSON.parse(localStorage.getItem(RC.KEY_KM) || "null") || {}; } catch (_) { return {}; } })();
      const todoDia = a === this.dia && b === diaSiguiente(this.dia), ds = distancias(p, todoDia ? this.dia : null, todoDia ? corr : {}, log, now);
      const fk = (x) => x.toFixed(1).replace(".", ","), fv = (v) => v == null ? "–" : Math.round(v) + " km/h";
      this.capa.querySelector(".rg-mapa-res").innerHTML = `<p><b>${p.length ? T("{km} km", { km: fk(ds.km) }) + " (" + (ds.mano || ds.manoTrozos ? T("modificado a mano") : T("calculado")) + ") · " + T("media {m} · máxima {x}", { m: fv(ds.media), x: fv(ds.vmax) }) : T("Sin ruta apuntada en estas horas.")}</b>${ds.huecos.length ? ` · <span class="rg-dudoso">${(ds.huecos.length === 1 ? T("1 hueco sin datos") : T("{n} huecos sin datos", { n: ds.huecos.length }))}: ${ds.huecos.map(h => hora(h.s) + "–" + hora(h.e)).join(", ")}</span>` : ""}</p>`
        + (desc.length ? `<ul>${desc.map(x => `<li class="rg-r">${esc(T(NOMBRE_DESCANSO[x.tipo]))}: ${esc(hora(x.s))} – ${esc(x.abierta ? T("ahora") : hora(x.e))} (${esc(dur(x.e - x.s))})</li>`).join("")}</ul>` : "")
        + (lu.length ? `<ul>${lu.map(x => `<li class="rg-l-${x.que}">${esc(hora(x.t) + " · " + T(lugarTxt(x)))}${x.p ? "" : ` · <span class="rg-dudoso">${esc(T("sin ubicación"))}</span>`}</li>`).join("")}</ul>` : "");
      if (!p.length) this.msg(this.dia === inicioDia(Date.now()) && AJ.on !== true ? T("La ruta está apagada. Enciéndela con «Apuntar la ruta al conducir».") : "");
      this.yo();
      if (encuadrar) this.encuadra();
    },
    encuadra() {
      if (!this.m || !this.vivos) return;
      const p = this.vivos.p;
      if (p.length > 1) this.m.fitBounds(p.map(q => [q.la, q.lo]), { paddingTopLeft: [40, 40], paddingBottomRight: [80, 40], maxZoom: 16 });
      else if (p.length === 1) this.m.setView([p[0].la, p[0].lo], 15);
      else if (FIX) this.m.setView([FIX.la, FIX.lo], 14);
    },
    // Mi ubicación ahora (punto azul con su círculo de precisión). Si estoy grabando y no he movido el mapa, el mapa me sigue.
    yo() {
      if (!this.L || !this.m || !FIX || Date.now() - FIX.t > 5 * M) { if (this.yoM) { this.yoM.remove(); this.yoM = null; } return; }
      const L = this.L, ll = [FIX.la, FIX.lo];
      if (!this.yoM) this.yoM = L.layerGroup([L.circle(ll, { radius: FIX.ac, color: "#1e4f9c", weight: 1, fillOpacity: 0.12 }), L.circleMarker(ll, { radius: 7, color: "#fff", fillColor: "#1e4f9c", fillOpacity: 1, weight: 3 })]).addTo(this.m);
      else this.yoM.eachLayer(l => { l.setLatLng(ll); if (l.setRadius && l instanceof L.Circle) l.setRadius(FIX.ac); });
      if (this.seguir && VIGIA != null && this.dia === inicioDia(Date.now())) this.m.panTo(ll);
    },
    miUbicacion() {
      this.seguir = true;
      if (FIX && Date.now() - FIX.t < M) { this.yo(); this.m && this.m.setView([FIX.la, FIX.lo], Math.max(this.m.getZoom(), 15)); return; }
      if (!("geolocation" in navigator)) { this.msg(T("Este navegador no da la ubicación.")); return; }
      this.msg(T("Buscando tu ubicación…"));
      navigator.geolocation.getCurrentPosition((p) => { FIX = { la: p.coords.latitude, lo: p.coords.longitude, ac: p.coords.accuracy, t: Date.now() }; this.msg(p.coords.accuracy > 100 ? T("Ubicación poco precisa ({m} m).", { m: Math.round(p.coords.accuracy) }) : ""); this.yo(); this.m && this.m.setView([FIX.la, FIX.lo], 15); },
        (e) => this.msg(e && e.code === 1 ? T("Sin permiso de ubicación. Dáselo en Ajustes del móvil para ver dónde estás.") : T("No se encuentra la señal del GPS. Prueba en un sitio más abierto.")),
        { enableHighAccuracy: true, maximumAge: 30000, timeout: 20000 });
    },
    // Punto nuevo mientras el mapa está abierto: se añade sin volver a pintar todo si cae en lo que se mira
    nuevo(p) {
      if (!this.abierto || !this.vivos || p.t < this.vivos.a || p.t >= this.vivos.b) return;
      this.vivos.p.push(p); this.dibuja(this.vivos.p, this.vivos.a, this.vivos.b, false);
    },
  };

  // Volver a leer lo guardado (lo recuperado de la segunda copia o de un archivo)
  function relee() {
    try { const g = JSON.parse(localStorage.getItem(AJ_KEY) || "null"); if (g && typeof g.on === "boolean") AJ.on = g.on; } catch (_) { /* nada */ }
    cuantos().then(n => { hay = n; pinta(); }, () => {});
    pintaQuita(); sincroniza(); if (window.RegistroPantalla) window.RegistroPantalla.refresca();
  }
  window.RegistroRuta = { actividad, sincroniza, enciende: () => { if (AJ.on !== true) { AJ.on = true; guardaAj(); } $("rg-ruta-pide").hidden = true; sincroniza(); pinta(); }, ultimo: () => FIX, puntos, marcas, bd, relee, abreMapa: (dia) => mapa.abre(dia, true) };
  // Al abrir la web: si se estaba grabando (conduciendo o jornada empezada a mano), se avisa del hueco y sigue grabando sola
  cuantos().then(n => { hay = n; pinta(); }, () => { fallo = T("Este navegador no deja guardar la ruta (¿modo privado?). El registro de actividades funciona igual."); pinta(); });
  { const g = leeGraba(); if (g && g.on && g.manual) manual = true; }
  revisa();
  if (AJ.on === true && graba()) empieza();
  try { if (AJ.on === true && navigator.permissions) navigator.permissions.query({ name: "geolocation" }).then(p => { if (p.state === "denied" && window.RegistroCopia) window.RegistroCopia.alerta("permiso", T("La ruta no se puede apuntar: falta el permiso de ubicación.") + " " + T("Dale permiso en Ajustes del móvil > Aplicaciones > el navegador (o esta app) > Permisos > Ubicación.")); }, () => {}); } catch (_) { /* nada */ }
  pinta();
  if (window.RegistroPantalla) window.RegistroPantalla.refresca(); // la ruta de hoy en «Día a día»
})();
