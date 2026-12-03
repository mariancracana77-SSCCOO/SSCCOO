// Modo automático del Registro del conductor (v265; petición n.º 96, lo pidió Lorena el 3/12/2026: «un botón de modo
// automático al lado del mapa que, al darle, empiece a recoger la información en otro texto nuevo debajo, como el de
// arriba, pero que se llene solo mientras estás en ruta»).
//  - Usa la misma ubicación que la ruta del mapa (ruta.js avisa de cada posición con el evento «rg-pos»): no abre otro GPS.
//  - Con el camión en marcha (10 km/h o más durante 1 minuto) apunta Conducción; parado 2 minutos o más, lo que el
//    conductor elija («Pausa o descanso», «Otros trabajos» o «Disponibilidad»). La hora es la de cuando empezó a moverse
//    o a pararse, no la del aviso.
//  - Es un registro aparte: no toca lo escrito de arriba. «Pasarlo a lo escrito de arriba» lo añade allí (se puede deshacer).
//  - Las cuentas y los avisos son los mismos de arriba (RegistroCuentas), con este registro.
// v267 (Lorena, 3/12/2026: «en el mapa, un botón de descanso… que te lo cuente como descanso y no que se ha cerrado de
// golpe»): «Descanso» apunta Descanso, para la ruta y la velocidad (pausa) hasta «Seguir». Sin hueco ni aviso de cierre.
// Guarda solo en este móvil: localStorage «ccoo-registro-auto» {v: 1, on, pausa, parado, log: [{k, s}], marcas: [{t, que, la, lo}]},
// con segunda copia (registro-copia.js).
(function () {
  const $ = (i) => document.getElementById(i);
  if (!$("rg-auto-btn") || !window.RegistroCuentas) return;
  const RC = window.RegistroCuentas, KEY = "ccoo-registro-auto", M = 60000;
  const T = (x, o) => window.RegistroT ? window.RegistroT(x, o) : o ? String(x).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m)) : x;
  const ico = (n) => `<svg class="icono" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const dia = (t) => { const d = new Date(t); return d.getDate() + "/" + (d.getMonth() + 1); };
  const PARADO = ["r", "o", "d"];
  const ANDA = 10, QUIETO = 5, ANDA_MS = M, QUIETO_MS = 2 * M; // km/h y cuánto rato seguido

  const nuevo = () => ({ v: 1, on: false, pausa: false, parado: "r", log: [], marcas: [] });
  function desde(g) {
    if (!g || typeof g !== "object") return null;
    const st = nuevo();
    st.on = g.on === true;
    st.pausa = st.on && g.pausa === true;
    st.parado = PARADO.includes(g.parado) ? g.parado : "r";
    st.log = (Array.isArray(g.log) ? g.log : []).filter(x => x && RC.K[x.k] && isFinite(x.s) && x.s > 0).map(x => ({ k: x.k, s: +x.s })).sort((a, b) => a.s - b.s);
    st.marcas = (Array.isArray(g.marcas) ? g.marcas : []).filter(m => m && isFinite(m.t) && ["inicio", "fin", "descanso", "sigue"].includes(m.que)).slice(-200);
    return st;
  }
  let st = nuevo();
  try { st = desde(JSON.parse(localStorage.getItem(KEY) || "null")) || nuevo(); } catch (_) { /* nada */ }
  function guarda() {
    const t = JSON.stringify(st);
    if (window.RegistroCopia) window.RegistroCopia.guarda(KEY, t);
    try { localStorage.setItem(KEY, t); } catch (_) { msg(T("No se ha podido guardar en el móvil (¿memoria llena o modo privado?).")); }
  }
  const msg = (t) => { $("rg-auto-msg").textContent = t; };
  const ult = () => st.log[st.log.length - 1] || null;
  // Apunta una actividad que empezó a las «s» (nunca antes de la última ya apuntada)
  function apunta(k, s) {
    const u = ult();
    if (u && u.k === k) return;
    s = Math.min(Date.now(), Math.max(s, u ? u.s + 1000 : s));
    st.log.push({ k, s }); guarda();
  }
  function marca(que) {
    const f = window.RegistroRuta && window.RegistroRuta.ultimo(), m = { t: Date.now(), que };
    if (f && Date.now() - f.t < 2 * M && f.ac <= 500) Object.assign(m, { la: +f.la.toFixed(6), lo: +f.lo.toFixed(6) });
    st.marcas.push(m); if (st.marcas.length > 200) st.marcas = st.marcas.slice(-200);
  }

  // ---------- La velocidad ----------
  let ANT = null, movDesde = null, parDesde = null, ultPos = 0;
  function posicion(p) {
    if (!st.on || st.pausa || !p || !(p.ac <= 100)) return;
    ultPos = p.t;
    let v = isFinite(p.v) && p.v != null && p.v >= 0 ? p.v * 3.6 : null; // el GPS da m/s
    if (v == null && ANT && p.t - ANT.t >= 5000) v = RC.km(ANT, p) / ((p.t - ANT.t) / 3600000);
    if (!ANT || p.t - ANT.t >= 5000) ANT = p;
    if (v == null) return;
    const u = ult();
    if (v >= ANDA) {
      parDesde = null;
      if (movDesde == null) movDesde = p.t;
      if ((!u || u.k !== "c") && p.t - movDesde >= ANDA_MS) { apunta("c", movDesde); pinta(); }
    } else if (v < QUIETO) {
      movDesde = null;
      if (parDesde == null) parDesde = p.t;
      if (u && u.k === "c" && p.t - parDesde >= QUIETO_MS) { apunta(st.parado, parDesde); pinta(); }
    }
  }
  addEventListener("rg-pos", (e) => posicion(e.detail));

  // ---------- Encender y apagar ----------
  $("rg-auto-btn").addEventListener("click", () => {
    if (st.on) { $("rg-auto-pide-fin").hidden = false; $("rg-auto-si-fin").focus(); return; }
    st.on = true; st.pausa = false; movDesde = parDesde = ANT = null;
    apunta(st.parado, Date.now()); marca("inicio"); guarda();
    if (window.RegistroRuta) window.RegistroRuta.enciende();
    msg(T("Modo automático encendido. Deja la web abierta con la pantalla encendida (mejor enchufado)."));
    pinta(); $("rg-auto").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  $("rg-auto-no-fin").addEventListener("click", () => { $("rg-auto-pide-fin").hidden = true; $("rg-auto-btn").focus(); });
  $("rg-auto-si-fin").addEventListener("click", () => {
    $("rg-auto-pide-fin").hidden = true;
    st.on = false; st.pausa = false; apunta("r", Date.now()); marca("fin"); guarda();
    if (window.RegistroRuta) window.RegistroRuta.sincroniza();
    msg(T("Jornada terminada. Lo apuntado se queda aquí; puedes pasarlo a lo escrito de arriba."));
    pinta();
  });
  // Descanso / Seguir (como la tecla de la cama del tacógrafo)
  $("rg-auto-desc").addEventListener("click", () => {
    if (!st.on) return;
    movDesde = parDesde = ANT = null;
    if (!st.pausa) {
      st.pausa = true; apunta("r", Date.now()); marca("descanso"); guarda();
      msg(T("En descanso desde las {h}. La ruta no se apunta y el tiempo cuenta como descanso. Puedes salir de la web: al volver, pulsa «Seguir».", { h: RC.hora(Date.now()) }));
    } else {
      st.pausa = false; marca("sigue"); guarda();
      msg(T("Sigues la jornada. En cuanto el camión se mueva, se apunta Conducción."));
    }
    if (window.RegistroRuta) window.RegistroRuta.sincroniza();
    pinta();
  });
  $("rg-auto-parado").addEventListener("change", (e) => {
    if (!PARADO.includes(e.target.value)) return;
    st.parado = e.target.value;
    const u = ult(); if (st.on && !st.pausa && u && u.k !== "c") { u.k = st.parado; } // lo de ahora mismo también cambia (en descanso, no)
    guarda(); pinta();
  });
  $("rg-auto-pasa").addEventListener("click", () => {
    if (!st.log.length || !window.RegistroPantalla) return;
    const n = window.RegistroPantalla.mezcla(st.log);
    msg(n ? T("Añadido arriba: {n} apuntes. Si no querías, pulsa «Deshacer el último cambio» arriba.", { n }) : T("Ya estaba todo arriba: no se ha añadido nada."));
  });
  $("rg-auto-borra").addEventListener("click", () => { $("rg-auto-pide-borra").hidden = false; $("rg-auto-si-borra").focus(); });
  $("rg-auto-no-borra").addEventListener("click", () => { $("rg-auto-pide-borra").hidden = true; });
  $("rg-auto-si-borra").addEventListener("click", () => {
    const on = st.on; st = nuevo(); st.on = false; guarda(); $("rg-auto-pide-borra").hidden = true;
    if (on && window.RegistroRuta) window.RegistroRuta.sincroniza();
    msg(T("Registro automático borrado. Lo escrito de arriba no se ha tocado.")); pinta();
  });

  // ---------- Pantalla ----------
  let pintaRes = null;
  function pinta() {
    const now = Date.now(), u = ult(), b = $("rg-auto-btn");
    b.setAttribute("aria-pressed", String(st.on));
    b.querySelector("span").textContent = T(st.on ? "Terminar la jornada" : "Empezar la jornada");
    const d = $("rg-auto-desc"); d.hidden = !st.on; d.setAttribute("aria-pressed", String(st.pausa));
    d.querySelector("span").textContent = T(st.pausa ? "Seguir (acabar el descanso)" : "Descanso");
    $("rg-auto-parado").value = st.parado;
    const caja = $("rg-auto"); caja.hidden = !st.on && !st.log.length;
    if (caja.hidden) return;
    const e = $("rg-auto-estado");
    if (!st.on) { e.textContent = T("Apagado. Lo de abajo es lo que se apuntó solo."); e.className = "rg-auto-estado"; }
    else if (st.pausa) { e.textContent = T("En descanso. La ruta está parada hasta que pulses «Seguir»."); e.className = "rg-auto-estado rg-wa"; }
    else if (!ultPos || now - ultPos > 2 * M) { e.textContent = T("Encendido. Esperando la señal del GPS…"); e.className = "rg-auto-estado rg-wa"; }
    else { e.textContent = T("Encendido. Apuntando solo según la velocidad."); e.className = "rg-auto-estado rg-ok"; }
    if (u) {
      $("rg-auto-que").innerHTML = ico(RC.K[u.k].ic) + `<span>${esc(T(RC.K[u.k].n))}</span>`;
      $("rg-auto-tiempo").textContent = RC.dur(now - u.s, true);
      $("rg-auto-desde").textContent = T("desde las {h} ({d})", { h: RC.hora(u.s), d: dia(u.s) });
    }
    $("rg-auto-ahora").className = "rg-ahora" + (u ? " rg-" + RC.K[u.k].t : "");
    $("rg-auto-avisos").innerHTML = RC.avisos(st.log, now).map(x => `<p class="rg-al rg-${x.n}">${ico(x.n === "ok" ? "check" : "alerta")}<span>${esc(T(x.x))}</span></p>`).join("");
    $("rg-auto-cifras").innerHTML = window.RegistroPantalla ? window.RegistroPantalla.cifras(st.log, now, !!$("rg-auto-cifras").querySelector("details[open]")) : "";
    if (window.RegistroPantalla) { if (!pintaRes) pintaRes = window.RegistroPantalla.resumen($("rg-auto-resumen"), () => st.log); else if (!$("rg-auto-resumen").contains(document.activeElement)) pintaRes(); }
    const g = RC.tramos(st.log, now), n = g.length;
    let h = "";
    for (let i = n - 1; i >= Math.max(0, n - 40); i--) {
      const x = g[i], abierta = st.on && i === n - 1;
      h += `<li class="rg-fila"><span class="rg-fq">${ico(RC.K[x.k].ic)}<span><b>${esc(T(RC.K[x.k].n))}</b><small>${esc(dia(x.s))} · ${esc(RC.hora(x.s))} → ${esc(abierta ? T("ahora") : RC.hora(x.e))}</small></span></span><span class="rg-fd">${esc(RC.dur(x.e - x.s))}</span></li>`;
    }
    $("rg-auto-lista").innerHTML = h || `<li class="zc-pista">${esc(T("Aún no hay nada apuntado."))}</li>`;
    $("rg-auto-pasa").disabled = !st.log.length;
  }
  setInterval(() => { if (!document.hidden && $("v-registro") && $("v-registro").classList.contains("activa")) pinta(); }, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) pinta(); });
  addEventListener("rg-idioma", () => { if (pintaRes) pintaRes(); pinta(); });
  // Otra pestaña, o lo recuperado de la segunda copia o de un archivo
  function relee(texto) {
    try { const g = desde(JSON.parse(texto == null ? localStorage.getItem(KEY) || "null" : texto)); if (g) { st = g; pinta(); if (window.RegistroRuta) window.RegistroRuta.sincroniza(); } } catch (_) { /* nada */ }
  }
  addEventListener("storage", (e) => { if (e.key === KEY) relee(e.newValue); });
  window.RegistroAuto = { relee, estado: () => JSON.parse(JSON.stringify(st)), posicion };
  // Al abrir la web con el modo encendido, la ruta sigue grabando (ruta.js lo mira con «ccoo-registro-auto»)
  pinta();
})();
