// Compañeros cerca (Zona Conductores, peticiones 75 del panel / ficha 87, v251; permiso de Lorena del 1/12/2026).
// Módulo separable: este archivo, su sección #v-companeros de index.html, social.css y las funciones companeros_* de
// Supabase (herramientas/sql/companeros-mercadillo.sql). No usa nada de otras herramientas salvo esc/icono/sb y
// ZonaIdioma (traducción, grupo «companeros»).
// Privacidad (lo pidió Lorena): apagado por defecto; se acepta una vez con un texto claro y se puede retirar; apodo,
// nunca nombre; país y marca del camión opcionales; la posición la redondea el SERVIDOR a una casilla de unos 5 km
// (aquí tampoco se enseña la exacta); solo la ven quienes también comparten y tienen el código del grupo que pone el
// padre en el panel; sin historial: solo la última luz, que desaparece a los 5 minutos sin actualizar y al apagar.
// v252 (petición 78): se puede elegir un tiempo (15/30/60/120 min) en el que la luz sigue aunque se cierre la página;
// lo fija el servidor al encender (columna hasta) y no se alarga. Sin tiempo, como antes.
// v253 (lo pidió Lorena con su padre): al encender, el mapa se abre a pantalla completa (requestFullscreen si hay; si no,
// .completa ocupa toda la ventana) con «Salir» siempre a la vista; Atrás (una entrada en el historial) y Esc salen. El
// permiso de ubicación se explica en la página antes de que lo pida el navegador, y si se deniega se dice cómo activarlo.
// Sin límite de distancia: se ven todas las luces del mismo código, ordenadas por distancia (sin tope desde el 2/12/2026, Lorena: km ilimitados). El aviso de luz nueva sale a cualquier distancia.
// El aviso «X ha encendido su luz» sale en esta página (sin coordenadas), no como notificación al móvil.
// En el móvil solo se guarda «ccoo-companeros» {token, apodo, pais, marca, codigo, acepto, tiempo, hasta}.
(function () {
  const $ = (i) => document.getElementById(i);
  /* textos */
  const PAISES = [["ES", "España"], ["RO", "Rumanía"], ["PT", "Portugal"], ["FR", "Francia"], ["IT", "Italia"], ["DE", "Alemania"], ["PL", "Polonia"], ["BG", "Bulgaria"], ["MA", "Marruecos"], ["UA", "Ucrania"], ["LT", "Lituania"], ["CO", "Colombia"], ["AR", "Argentina"], ["VE", "Venezuela"], ["OT", "Otro país"]];
  const ERRORES = {
    codigo: "El código del grupo no es correcto. Pídeselo a la sección sindical.",
    sin_codigo: "Todavía no está abierto: la sección sindical no ha puesto el código del grupo.",
    apagado: "Ahora mismo está apagado por la sección sindical.",
    horario: "Solo funciona de noche, de 18:00 a 6:00.",
    apodo: "El apodo tiene que tener entre 2 y 20 letras.",
    marca: "La marca del camión puede tener como mucho 20 letras.",
    datos: "No pongas teléfonos ni correos en el apodo ni en la marca.",
    posicion: "No se ha podido saber dónde estás.",
    tope: "Hoy hay demasiado uso. Prueba más tarde.",
    bloqueado: "Has puesto mal el código demasiadas veces. Prueba mañana.",
    cerrado_hoy: "Hoy está cerrado por seguridad: alguien ha probado muchos códigos. Prueba mañana.",
    salto: "Tu posición ha cambiado de golpe y la luz se ha apagado. Vuelve a encenderla.",
    apagada: "Tu luz se ha apagado. Vuelve a encenderla.",
    tiempo: "Elige uno de los tiempos de la lista.",
    red: "No hay conexión. Lo intento otra vez en un minuto.",
  };
  /* fin textos */
  if (!$("v-companeros")) { window.CompanerosCuentas = { PAISES, ERRORES }; return; }
  const Z = typeof ZonaIdioma === "function" ? ZonaIdioma("companeros", "v-companeros", () => pinta()) : { T: (x) => x };
  const T = Z.T, KEY = "ccoo-companeros";
  let g = {};
  try { g = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { g = {}; }
  const guarda = () => { try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) { /* sin almacenamiento */ } };
  const token = () => {
    if (!/^[a-f0-9]{48}$/.test(g.token || "")) { const b = new Uint8Array(24); crypto.getRandomValues(b); g.token = [...b].map(x => x.toString(16).padStart(2, "0")).join(""); guarda(); }
    return g.token;
  };
  const nomPais = (c) => T((PAISES.find(p => p[0] === c) || [, ""])[1]);

  const conTiempo = () => !!g.hasta && g.hasta > Date.now();
  const hora = (ms) => new Date(ms).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  let encendida = false, reloj = null, vistos = null, LEAF = null, MAPA = null, ultimos = [], datos = false, grande = false;

  function msg(t, mal) { const m = $("cmp-msg"); m.textContent = t || ""; m.hidden = !t; m.className = mal ? "zc-error" : "zc-ok"; }
  function aviso(t) {
    const a = $("cmp-aviso"); a.textContent = t; a.hidden = false;
    clearTimeout(aviso.t); aviso.t = setTimeout(() => { a.hidden = true; }, 6000);
  }

  function pinta() {
    $("cmp-pais").innerHTML = `<option value="">${esc(T("Prefiero no decirlo"))}</option>` + PAISES.map(([c, n]) => `<option value="${c}"${g.pais === c ? " selected" : ""}>${esc(T(n))}</option>`).join("");
    $("cmp-acepto-caja").hidden = !!g.acepto;
    $("cmp-retirar").hidden = !g.acepto;
    $("cmp-boton").textContent = encendida ? T("Apagar mi luz") : T("Encender mi luz");
    $("cmp-boton").classList.toggle("apagar", encendida);
    $("cmp-estado").textContent = !encendida ? T("Tu luz está apagada. Nadie te ve.")
      : conTiempo() ? T("Tu luz está encendida hasta las {h}, aunque cierres la página. Luego se apaga sola.", { h: hora(g.hasta) })
      : T("Tu luz está encendida. Se apaga sola si cierras la página o pasan 5 minutos sin actualizarse.");
    $("cmp-tiempo").disabled = encendida;
    $("cmp-grande").hidden = !encendida || grande;
    $("cmp-solo-abierta").hidden = !encendida;
    $("cmp-zona-mapa").hidden = !encendida;
    $("v-companeros").classList.toggle("cmp-on", encendida);
    lista();
  }

  function cuenta() {
    if (!datos) return T("Buscando dónde estás…");
    if (!ultimos.length) return T("Ningún compañero con la luz encendida");
    return T(ultimos.length === 1 ? "1 compañero con la luz encendida" : "{n} compañeros con la luz encendida", { n: ultimos.length });
  }
  function lista() {
    const l = $("cmp-lista"), lg = $("cmp-lista-g");
    $("cmp-cuenta-g").textContent = encendida ? cuenta() : "";
    if (!encendida) { l.innerHTML = ""; lg.innerHTML = ""; return; }
    const html = !datos ? "" : ultimos.length
      ? `<h2>${esc(cuenta())}</h2><ul class="cmp-ul">` + ultimos.map(o => `<li><span class="cmp-luz" aria-hidden="true"></span><span><b translate="no">${esc(o.apodo)}</b>${o.pais ? ` <span class="cmp-pais" translate="no">${esc(o.pais)}</span>` : ""}${o.marca ? ` <span class="cmp-marca" translate="no">${esc(o.marca)}</span>` : ""}<small>${esc(T("a unos {km} km", { km: Math.max(5, o.km) }))} · ${esc(o.min < 1 ? T("ahora") : T("hace {n} min", { n: o.min }))}</small></span></li>`).join("") + "</ul>"
      : `<p class="zc-pista">${esc(T("Ahora no hay ningún compañero con la luz encendida."))}</p>`;
    l.innerHTML = html; lg.innerHTML = html;
  }

  function cargaLeaflet() {
    if (window.L && window.L.map) return Promise.resolve(window.L);
    if (LEAF) return LEAF;
    return (LEAF = new Promise((ok, mal) => {
      const v = typeof VERSION_WEB !== "undefined" ? VERSION_WEB : "";
      if (!document.querySelector('link[href^="lib/leaflet.css"]')) { const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "lib/leaflet.css?v=" + v; document.head.appendChild(css); }
      const js = document.createElement("script"); js.src = "lib/leaflet.js?v=" + v;
      js.onload = () => ok(window.L); js.onerror = () => { LEAF = null; js.remove(); mal(new Error("sin-mapa")); };
      document.head.appendChild(js);
    }));
  }
  async function mapa(yo) {
    let L; try { L = await cargaLeaflet(); } catch (e) { $("cmp-mapa-msg").textContent = T("No se ha podido cargar el mapa. La lista de abajo sí funciona."); $("cmp-mapa-msg").hidden = false; return; }
    if (!MAPA) {
      const tactil = L.Browser.mobile || "ontouchstart" in window;
      const m = L.map($("cmp-mapa"), { zoomControl: true, dragging: !tactil || grande, tap: true, maxZoom: 18, minZoom: 3 }); // petición 79: zoom hasta las calles
      m.attributionControl.setPrefix(false);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(m);
      MAPA = { m, capa: L.layerGroup().addTo(m), tactil, centrado: false };
      m.setView([yo.lat, yo.lon], 8);
    }
    // La primera vez, que se vean todas las luces (sin alejarse más de lo necesario)
    if (!MAPA.centrado) {
      MAPA.centrado = true;
      if (ultimos.length) MAPA.m.fitBounds([[yo.lat, yo.lon], ...ultimos.map(o => [o.lat, o.lon])], { padding: [40, 40], maxZoom: 9 });
    }
    const luz = (cls, titulo) => L.divIcon({ className: "cmp-pin-w", html: `<span class="cmp-pin ${cls}" title="${esc(titulo)}"></span>`, iconSize: [22, 22], iconAnchor: [11, 11] });
    MAPA.capa.clearLayers();
    // Cada luz es un círculo de 5 km, salvo quien ha elegido compartir su ubicación exacta (petición 79): un punto
    if (!yo.precisa) L.circle([yo.lat, yo.lon], { radius: 2500, className: "cmp-zona yo", interactive: false }).addTo(MAPA.capa);
    L.marker([yo.lat, yo.lon], { icon: luz("yo", yo.precisa ? T("Tú (ubicación exacta)") : T("Tú (zona aproximada)")), keyboard: false }).addTo(MAPA.capa);
    for (const o of ultimos) {
      if (!o.precisa) L.circle([o.lat, o.lon], { radius: 2500, className: "cmp-zona", interactive: false }).addTo(MAPA.capa);
      L.marker([o.lat, o.lon], { icon: luz("otro", o.apodo), title: o.apodo, alt: o.apodo })
        .bindPopup(`<b translate="no">${esc(o.apodo)}</b>${o.pais ? " · " + esc(nomPais(o.pais)) : ""}${o.marca ? "<br>" + esc(o.marca) : ""}<br><small>${esc(T("a unos {km} km", { km: o.precisa ? o.km : Math.max(5, o.km) }))}${o.precisa ? "<br>" + esc(T("Ubicación exacta")) : ""}</small>`)
        .addTo(MAPA.capa);
    }
  }

  const posicion = () => new Promise((ok, mal) => {
    if (!navigator.geolocation) { mal(new Error("posicion")); return; }
    navigator.geolocation.getCurrentPosition((p) => ok(p.coords), (e) => { const x = new Error("posicion"); x.code = e && e.code; mal(x); }, { enableHighAccuracy: !!g.precisa, maximumAge: g.precisa ? 30000 : 120000, timeout: 20000 });
  });

  async function ronda() {
    if (!encendida) return;
    if (g.hasta && g.hasta <= Date.now()) { apaga(true); msg(T("Se ha acabado el tiempo que elegiste: tu luz se ha apagado.")); return; }
    let c; try { c = await posicion(); } catch (e) {
      if (e.code === 1) { apaga(true); $("cmp-denegado").hidden = false; $("cmp-denegado").scrollIntoView({ block: "center" }); msg(T("Esta web no tiene permiso para saber dónde estás. Mira cómo activarlo aquí abajo."), true); return; }
      // GPS apagado (2) o tarda (3): se dice claro y se vuelve a intentar en la siguiente vuelta (cada minuto)
      msg(T(e.code === 3 ? "Está tardando en encontrar dónde estás. Mira que la ubicación (GPS) del móvil esté encendida; lo vuelvo a intentar en un minuto." : "No se encuentra tu posición: mira que la ubicación (GPS) del móvil esté encendida. Lo vuelvo a intentar en un minuto."), true);
      if (!datos) $("cmp-cuenta-g").textContent = T("Sin ubicación: mira que el GPS esté encendido");
      return;
    }
    try {
      const { data: r1, error: e1 } = await sb.rpc("companeros_poner", { p_token: token(), p_codigo: g.codigo || "", p_apodo: g.apodo || "", p_pais: g.pais || "", p_marca: g.marca || "", p_lat: c.latitude, p_lon: c.longitude, ...(g.precisa ? { p_minutos: g.tiempo ? +g.tiempo : null, p_precisa: true } : g.tiempo ? { p_minutos: +g.tiempo } : {}) }); // petición 79: p_precisa solo si lo marca
      if (e1) throw e1;
      if (r1?.hasta && g.tiempo) { const h = Date.parse(r1.hasta); if (h && h !== g.hasta) { g.hasta = h; guarda(); pinta(); } }
      if (r1?.error) { msg(T(ERRORES[r1.error] || "No se ha podido encender."), true); apaga(r1.error === "salto"); return; } // v252: con un salto se borra la luz del servidor
      const { data: r2, error: e2 } = await sb.rpc("companeros_ver", { p_token: token(), p_codigo: g.codigo || "" });
      if (e2) throw e2;
      if (r2?.error) { msg(T(ERRORES[r2.error] || "No se ha podido encender."), true); apaga(r2.error === "apagada" ? null : false); return; }
      ultimos = r2.otros || [];
      // Aviso dentro de la página cuando aparece alguien nuevo (no la primera vez)
      const ids = new Set(ultimos.map(o => o.id));
      if (vistos) for (const o of ultimos) if (!vistos.has(o.id)) aviso(T("{a} ha encendido su luz cerca de ti", { a: o.apodo }));
      vistos = ids; datos = true;
      msg("");
      lista();
      mapa(r2.yo);
    } catch (e) { msg(T(ERRORES.red), true); }
  }

  function enciende() {
    const ap = $("cmp-apodo").value.trim().replace(/\s+/g, " ");
    if (ap.length < 2 || ap.length > 20) { msg(T(ERRORES.apodo), true); $("cmp-apodo").focus(); return; }
    if (!g.acepto && !$("cmp-acepto").checked) { msg(T("Para encender tu luz tienes que marcar que lo has leído y aceptas."), true); $("cmp-acepto").focus(); return; }
    if (!$("cmp-codigo").value.trim()) { msg(T("Escribe el código del grupo."), true); $("cmp-codigo").focus(); return; }
    g.apodo = ap; g.pais = $("cmp-pais").value; g.marca = $("cmp-marca").value.trim().slice(0, 20); g.codigo = $("cmp-codigo").value.trim(); g.acepto = true; guarda();
    if (!navigator.geolocation) { msg(T("Este móvil o navegador no deja saber dónde estás."), true); return; }
    $("cmp-denegado").hidden = true;
    // Antes de que el navegador pregunte, se explica en la página (si ya tiene permiso, se enciende sin más)
    const pregunta = () => { $("cmp-permiso").hidden = false; $("cmp-permiso").scrollIntoView({ block: "center" }); $("cmp-permitir").focus(); };
    if (!navigator.permissions?.query) { pregunta(); return; }
    navigator.permissions.query({ name: "geolocation" }).then((r) => {
      if (r.state === "granted") arranca();
      else if (r.state === "denied") { $("cmp-denegado").hidden = false; $("cmp-denegado").scrollIntoView({ block: "center" }); }
      else pregunta();
    }, pregunta);
  }
  function arranca() {
    $("cmp-permiso").hidden = true; $("cmp-denegado").hidden = true;
    g.tiempo = $("cmp-tiempo").value; g.hasta = g.tiempo ? Date.now() + g.tiempo * 60000 : null; guarda();
    encendida = true; vistos = null; datos = false; ultimos = []; pinta();
    msg(T("Buscando dónde estás…"));
    abreGrande();
    ronda();
    clearInterval(reloj); reloj = setInterval(ronda, 60000);
  }

  // Pantalla completa: la caja del mapa pasa a .completa (toda la ventana, por encima de todo) y, si el navegador
  // deja, además a pantalla completa de verdad. Una entrada en el historial para que Atrás salga del mapa y no de la página.
  function ajusta() { if (MAPA) setTimeout(() => MAPA.m.invalidateSize(), 120); }
  function abreGrande() {
    if (grande) return;
    const z = $("cmp-zona-mapa"); z.hidden = false;
    grande = true; z.classList.add("completa"); document.documentElement.classList.add("mapa-completo");
    if (MAPA && MAPA.tactil) MAPA.m.dragging.enable();
    try { history.pushState({ cmpGrande: true }, ""); } catch (e) { /* sin historial */ }
    // Si mientras el navegador se pone a pantalla completa ya se ha cerrado el mapa (p. ej. código malo), se sale enseguida
    if (z.requestFullscreen && document.fullscreenEnabled) z.requestFullscreen({ navigationUI: "hide" }).then(() => { if (!grande && document.fullscreenElement) document.exitFullscreen().catch(() => {}); }, () => { /* se queda a toda la ventana */ });
    pinta(); ajusta(); $("cmp-salir").focus();
  }
  function cierraGrande(desdeAtras) {
    if (!grande) return;
    grande = false;
    const z = $("cmp-zona-mapa"); z.classList.remove("completa"); document.documentElement.classList.remove("mapa-completo");
    if (MAPA && MAPA.tactil) MAPA.m.dragging.disable();
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    if (!desdeAtras && history.state && history.state.cmpGrande) { try { history.back(); } catch (e) { /* */ } }
    pinta(); ajusta();
    if (encendida) $("cmp-grande").focus();
  }
  async function apaga(quitar) {
    if (grande) cierraGrande(false);
    encendida = false; clearInterval(reloj); reloj = null; ultimos = []; vistos = null; datos = false;
    if (quitar !== false && g.hasta) { g.hasta = null; guarda(); }
    if (MAPA) { MAPA.capa.clearLayers(); }
    pinta();
    if (quitar !== false && g.token) { try { await sb.rpc("companeros_quitar", { p_token: g.token }); } catch (e) { /* caduca sola a los 5 min */ } }
  }

  $("cmp-tiempo").value = g.tiempo || "";
  $("cmp-precisa").checked = !!g.precisa;
  // petición 79: se guarda al momento y se aplica en la siguiente vuelta (cada minuto); al desmarcarla, vuelve la zona de 5 km
  $("cmp-precisa").addEventListener("change", () => { g.precisa = $("cmp-precisa").checked; guarda(); if (encendida) ronda(); });
  $("cmp-apodo").value = g.apodo || ""; $("cmp-marca").value = g.marca || ""; $("cmp-codigo").value = g.codigo || "";
  $("cmp-boton").addEventListener("click", () => { if (encendida) { apaga(true); msg(T("Luz apagada. Ya no te ve nadie.")); } else enciende(); });
  $("cmp-permitir").addEventListener("click", arranca);
  $("cmp-ahora-no").addEventListener("click", () => { $("cmp-permiso").hidden = true; msg(T("Tu luz sigue apagada. Nadie te ve.")); });
  $("cmp-reintenta").addEventListener("click", arranca);
  $("cmp-denegado-cierra").addEventListener("click", () => { $("cmp-denegado").hidden = true; });
  $("cmp-grande").addEventListener("click", abreGrande);
  $("cmp-salir").addEventListener("click", () => cierraGrande(false));
  $("cmp-apaga-g").addEventListener("click", () => { apaga(true); msg(T("Luz apagada. Ya no te ve nadie.")); });
  addEventListener("popstate", () => { if (grande) cierraGrande(true); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && grande) cierraGrande(false); });
  // Si el móvil sale de la pantalla completa por su cuenta (gesto o botón Atrás del sistema), se sale también del mapa grande
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && grande) cierraGrande(false); });
  addEventListener("resize", ajusta);
  addEventListener("orientationchange", ajusta);
  // Retirar el permiso: apaga, borra lo del servidor y lo guardado en el móvil (confirmación en la página)
  $("cmp-retirar").addEventListener("click", () => { $("cmp-confirma").hidden = false; $("cmp-confirma-si").focus(); });
  $("cmp-confirma-no").addEventListener("click", () => { $("cmp-confirma").hidden = true; });
  $("cmp-confirma-si").addEventListener("click", async () => {
    $("cmp-confirma").hidden = true;
    await apaga(true);
    g = {}; try { localStorage.removeItem(KEY); } catch (e) { /* */ }
    $("cmp-apodo").value = ""; $("cmp-marca").value = ""; $("cmp-codigo").value = ""; $("cmp-acepto").checked = false;
    pinta(); msg(T("Hecho: se ha borrado todo lo tuyo, aquí y en el servidor."));
  });
  // Al salir de la página o de la herramienta, la luz se apaga (si eligió un tiempo, sigue hasta que se acabe)
  addEventListener("pagehide", () => { if (encendida && g.token && !conTiempo()) sb.rpc("companeros_quitar", { p_token: g.token }).then(() => {}, () => {}); });
  addEventListener("hashchange", () => {
    if (location.hash !== "#companeros" && grande) cierraGrande(true);
    if (!encendida) return;
    if (location.hash === "#companeros") return;
    if (conTiempo()) { clearInterval(reloj); reloj = null; } else apaga(true);
  });
  // Al volver con la luz aún encendida por tiempo, se sigue actualizando
  function sigue() {
    if (!conTiempo() || !g.token || location.hash !== "#companeros") return;
    if (!encendida) { encendida = true; vistos = null; pinta(); }
    if (!reloj) { ronda(); reloj = setInterval(ronda, 60000); }
  }
  addEventListener("hashchange", sigue);
  pinta();
  sigue();
})();
