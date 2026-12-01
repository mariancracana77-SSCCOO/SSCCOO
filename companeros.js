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
  let encendida = false, reloj = null, vistos = null, LEAF = null, MAPA = null, ultimos = [];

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
    $("v-companeros").classList.toggle("cmp-on", encendida);
    lista();
  }

  function lista() {
    const l = $("cmp-lista");
    if (!encendida) { l.innerHTML = ""; return; }
    l.innerHTML = ultimos.length
      ? `<h2>${esc(T(ultimos.length === 1 ? "1 compañero a menos de 100 km" : "{n} compañeros a menos de 100 km", { n: ultimos.length }))}</h2><ul class="cmp-ul">` + ultimos.map(o => `<li><span class="cmp-luz" aria-hidden="true"></span><span><b translate="no">${esc(o.apodo)}</b>${o.pais ? ` <span class="cmp-pais" translate="no">${esc(o.pais)}</span>` : ""}${o.marca ? ` <span class="cmp-marca" translate="no">${esc(o.marca)}</span>` : ""}<small>${esc(T("a unos {km} km", { km: Math.max(5, o.km) }))} · ${esc(o.min < 1 ? T("ahora") : T("hace {n} min", { n: o.min }))}</small></span></li>`).join("") + "</ul>"
      : `<p class="zc-pista">${esc(T("Ahora no hay ningún compañero con la luz encendida a menos de 100 km."))}</p>`;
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
    $("cmp-mapa").hidden = false;
    if (!MAPA) {
      const tactil = L.Browser.mobile || "ontouchstart" in window;
      const m = L.map($("cmp-mapa"), { zoomControl: true, dragging: !tactil, tap: true, maxZoom: 11, minZoom: 4 });
      m.attributionControl.setPrefix(false);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 11, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(m);
      MAPA = { m, capa: L.layerGroup().addTo(m) };
      m.setView([yo.lat, yo.lon], 8);
    }
    const luz = (cls, titulo) => L.divIcon({ className: "cmp-pin-w", html: `<span class="cmp-pin ${cls}" title="${esc(titulo)}"></span>`, iconSize: [22, 22], iconAnchor: [11, 11] });
    MAPA.capa.clearLayers();
    // Cada luz es un círculo de 5 km: nunca un punto exacto
    L.circle([yo.lat, yo.lon], { radius: 2500, className: "cmp-zona yo", interactive: false }).addTo(MAPA.capa);
    L.marker([yo.lat, yo.lon], { icon: luz("yo", T("Tú (zona aproximada)")), keyboard: false }).addTo(MAPA.capa);
    for (const o of ultimos) {
      L.circle([o.lat, o.lon], { radius: 2500, className: "cmp-zona", interactive: false }).addTo(MAPA.capa);
      L.marker([o.lat, o.lon], { icon: luz("otro", o.apodo), title: o.apodo, alt: o.apodo })
        .bindPopup(`<b translate="no">${esc(o.apodo)}</b>${o.pais ? " · " + esc(nomPais(o.pais)) : ""}${o.marca ? "<br>" + esc(o.marca) : ""}<br><small>${esc(T("a unos {km} km", { km: Math.max(5, o.km) }))}</small>`)
        .addTo(MAPA.capa);
    }
  }

  const posicion = () => new Promise((ok, mal) => {
    if (!navigator.geolocation) { mal(new Error("posicion")); return; }
    navigator.geolocation.getCurrentPosition((p) => ok(p.coords), () => mal(new Error("posicion")), { enableHighAccuracy: false, maximumAge: 120000, timeout: 20000 });
  });

  async function ronda() {
    if (!encendida) return;
    if (g.hasta && g.hasta <= Date.now()) { apaga(true); msg(T("Se ha acabado el tiempo que elegiste: tu luz se ha apagado.")); return; }
    let c; try { c = await posicion(); } catch (e) { msg(T("No se ha podido saber dónde estás. Dale permiso de ubicación a esta web en el móvil."), true); if (!conTiempo()) apaga(false); return; }
    try {
      const { data: r1, error: e1 } = await sb.rpc("companeros_poner", { p_token: token(), p_codigo: g.codigo || "", p_apodo: g.apodo || "", p_pais: g.pais || "", p_marca: g.marca || "", p_lat: c.latitude, p_lon: c.longitude, ...(g.tiempo ? { p_minutos: +g.tiempo } : {}) });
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
      vistos = ids;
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
    g.tiempo = $("cmp-tiempo").value; g.hasta = g.tiempo ? Date.now() + g.tiempo * 60000 : null;
    g.apodo = ap; g.pais = $("cmp-pais").value; g.marca = $("cmp-marca").value.trim().slice(0, 20); g.codigo = $("cmp-codigo").value.trim(); g.acepto = true; guarda();
    encendida = true; vistos = null; pinta();
    msg(T("Buscando dónde estás…"));
    ronda();
    clearInterval(reloj); reloj = setInterval(ronda, 60000);
  }
  async function apaga(quitar) {
    encendida = false; clearInterval(reloj); reloj = null; ultimos = []; vistos = null;
    if (quitar !== false && g.hasta) { g.hasta = null; guarda(); }
    if (MAPA) { MAPA.capa.clearLayers(); }
    $("cmp-mapa").hidden = true;
    pinta();
    if (quitar !== false && g.token) { try { await sb.rpc("companeros_quitar", { p_token: g.token }); } catch (e) { /* caduca sola a los 5 min */ } }
  }

  $("cmp-tiempo").value = g.tiempo || "";
  $("cmp-apodo").value = g.apodo || ""; $("cmp-marca").value = g.marca || ""; $("cmp-codigo").value = g.codigo || "";
  $("cmp-boton").addEventListener("click", () => { if (encendida) { apaga(true); msg(T("Luz apagada. Ya no te ve nadie.")); } else enciende(); });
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
