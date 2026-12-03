// Registro del conductor (Zona Conductores, v262; petición n.º 95 del padre, que pasó Lorena). Es su borrador
// «registro-del-conductor.html» hecho pantalla de la web: botones grandes para apuntar la actividad (conducción, carga,
// descarga, otros trabajos, disponibilidad, descanso) cuando el tacógrafo no funciona, con el tiempo que llevas y los
// límites del Reglamento (CE) 561/2006. Cambios sobre el borrador:
//  - CSP: sin <script> en línea, sin onclick, sin confirm/prompt/alert (se pregunta en la propia página), textos con esc().
//  - Sin emojis: iconos de iconos.js.
//  - Cuenta aunque el móvil se bloquee o se cierre la web: solo se guarda la hora de inicio de cada actividad y el tiempo
//    se calcula con la hora del reloj (Date.now()), así que los cambios de hora de verano/invierno no lo descuadran.
//  - Deshacer el último cambio, copia antes de borrar (y «Recuperar lo borrado»), corregir la hora de inicio con
//    comprobaciones (no en el futuro, no antes de la actividad anterior) y aviso si una actividad lleva demasiado abierta.
//  - Cuentas revisadas: pausa de 45 o 15 + 30 (solo cuenta el descanso), 9 h diarias ampliables a 10 h dos veces por
//    semana, 56 h a la semana (de lunes a domingo), 90 h en dos semanas seguidas y descanso diario dentro de las 24 h.
// Guarda en localStorage «ccoo-registro» (clave nueva: no toca los datos de ninguna otra herramienta)
// {v: 1, log: [{k, s}], deshacer: {log, que} | null, copia: {log, cuando} | null}. Cuentas sin pantalla en
// «RegistroCuentas» (las prueba pruebas/registro-v262.cjs).
(function () {
  const H = 3600000, M = 60000;
  /* textos */
  const K = {
    c: { n: "Conducción", ic: "mapa", t: "c" },
    ca: { n: "Carga", ic: "descargar", t: "o" },
    de: { n: "Descarga", ic: "subir", t: "o" },
    o: { n: "Otros trabajos", ic: "ajustes", t: "o" },
    d: { n: "Disponibilidad", ic: "arena", t: "d" },
    r: { n: "Descanso", ic: "reloj", t: "r" },
  };
  /* fin textos */
  const ORDEN = ["c", "ca", "de", "o", "d", "r"];

  // Lunes 00:00 (hora del móvil) de la semana de «t»
  function lunes(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  function semanaAntes(l) { const d = new Date(l); d.setDate(d.getDate() - 7); return d.getTime(); }
  // Lo que cae de [s, e] dentro de [a, b]
  const dentro = (s, e, a, b) => Math.max(0, Math.min(e, b) - Math.max(s, a));
  function tramos(log, now) {
    return log.map((x, i) => ({ k: x.k, t: (K[x.k] || K.o).t, s: x.s, e: i + 1 < log.length ? log[i + 1].s : Math.max(x.s, now) }));
  }
  // Las cuentas del Reglamento 561/2006
  function calcula(log, now) {
    const sem = lunes(now), semAnt = semanaAntes(sem);
    let cont = 0, parte15 = false, jd = 0, jw = 0, jIni = log.length ? log[0].s : now, wk = 0, pw = 0;
    const jornadas = []; // jornadas ya cerradas con un descanso diario: {ini, cond}
    tramos(log, now).forEach((g) => {
      const d = g.e - g.s;
      if (g.t === "c") {
        cont += d; jd += d; jw += d;
        wk += dentro(g.s, g.e, sem, now);
        pw += dentro(g.s, g.e, semAnt, sem);
      } else if (g.t === "o") {
        jw += d;
      } else if (g.t === "r") {
        if (d >= 9 * H) { // descanso diario (11 h; 9 h reducido; o la parte de 9 h del partido 3 + 9)
          if (jd > 0 || jw > 0) jornadas.push({ ini: jIni, cond: jd });
          jd = 0; jw = 0; cont = 0; parte15 = false; jIni = g.e;
        } else if (d >= 45 * M) { cont = 0; parte15 = false; }
        else if (parte15 && d >= 30 * M) { cont = 0; parte15 = false; }
        else if (!parte15 && d >= 15 * M) parte15 = true;
      }
      // La disponibilidad no es pausa ni descanso: no cambia nada
    });
    const ampliadas = jornadas.filter(j => j.ini >= sem && j.cond > 9 * H).length;
    const ult = log[log.length - 1];
    return {
      cont, parte15, jd, jw, wk, pw, dos: wk + pw, ampliadas, jIni,
      abierta: ult ? Math.max(0, now - ult.s) : 0,
      enDescanso: !!ult && (K[ult.k] || K.o).t === "r",
    };
  }
  // Avisos: {n: "er" | "wa" | "ok", x: texto}
  function avisos(log, now) {
    const c = calcula(log, now), a = [], ult = log[log.length - 1];
    if (!ult) return a;
    if (c.cont >= 4.5 * H) a.push({ n: "er", x: "Más de 4 h 30 conduciendo seguido. Para y haz la pausa: 45 minutos, o 15 y luego 30." });
    else if (c.cont >= 4.25 * H) a.push({ n: "wa", x: "Te quedan menos de 15 minutos de conducción antes de la pausa." });
    if (c.parte15 && c.cont > 0) a.push({ n: "wa", x: "Ya hiciste la primera parte de la pausa (15 min). Te falta la segunda, de 30 min como mínimo." });
    const tope = c.ampliadas >= 2 ? 9 * H : 10 * H;
    if (c.jd > 10 * H) a.push({ n: "er", x: "Más de 10 h de conducción en la jornada. El máximo es 10 h, y solo dos veces por semana." });
    else if (c.jd > 9 * H && c.ampliadas >= 2) a.push({ n: "er", x: "Más de 9 h de conducción y esta semana ya has usado las dos jornadas de 10 h." });
    else if (c.jd > 9 * H) a.push({ n: "wa", x: "Pasas de 9 h de conducción. Se puede llegar a 10 h solo dos veces por semana." });
    else if (c.jd > tope - 15 * M) a.push({ n: "wa", x: "Te quedan menos de 15 minutos de conducción para el máximo de la jornada." });
    if (c.wk > 56 * H) a.push({ n: "er", x: "Más de 56 h de conducción esta semana." });
    if (c.dos > 90 * H) a.push({ n: "er", x: "Más de 90 h de conducción entre esta semana y la anterior." });
    if (!c.enDescanso) {
      const desde = now - c.jIni;
      if (desde > 15 * H) a.push({ n: "er", x: "Llevas más de 15 h desde tu último descanso diario. El descanso diario (11 h, o 9 h reducido) tiene que caber dentro de las 24 h." });
      else if (desde > 13 * H) a.push({ n: "wa", x: "Llevas más de 13 h desde tu último descanso diario. Empieza pronto el descanso: 11 h (o 9 h reducido, como mucho tres veces entre descansos semanales)." });
      const lim = ult.k === "c" ? 6 * H : 8 * H;
      if (c.abierta > lim) a.push({ n: "wa", x: "Llevas mucho rato en la misma actividad. Si se te olvidó cambiarla, pulsa la que toca y luego «Corregir hora de inicio»." });
    }
    if (!a.length) a.push({ n: "ok", x: "Dentro de los límites." });
    return a;
  }
  // Hora de inicio corregida: «hh:mm» del día de hoy (o de ayer si aún no ha llegado). Devuelve {t} o {error}
  function corrige(log, hhmm, now) {
    const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(hhmm || "").trim());
    if (!m || +m[1] > 23 || +m[2] > 59) return { error: "Escribe la hora así: 07:30." };
    const ult = log[log.length - 1];
    if (!ult) return { error: "Todavía no hay ninguna actividad." };
    const d = new Date(now); d.setHours(+m[1], +m[2], 0, 0);
    if (d.getTime() > now) d.setDate(d.getDate() - 1);
    const t = d.getTime(), ant = log[log.length - 2];
    if (t > now) return { error: "La hora no puede ser en el futuro." };
    if (ant && t <= ant.s) return { error: "Esa hora es anterior al inicio de la actividad de antes (" + hora(ant.s) + "). Corrige primero esa o bórrala." };
    if (now - t > 24 * H) return { error: "Solo se puede corregir dentro de las últimas 24 horas." };
    return { t };
  }
  const dos = (n) => (n < 10 ? "0" : "") + n;
  function dur(ms, seg) { ms = Math.max(0, ms); const h = Math.floor(ms / H), m = Math.floor(ms % H / M), s = Math.floor(ms % M / 1000); return h + ":" + dos(m) + (seg ? ":" + dos(s) : ""); }
  function hora(t) { const d = new Date(t); return dos(d.getHours()) + ":" + dos(d.getMinutes()); }
  function dia(t) { const d = new Date(t); return d.getDate() + "/" + (d.getMonth() + 1); }
  window.RegistroCuentas = { K, calcula, avisos, corrige, dur, lunes, KEY: "ccoo-registro" };

  const $ = (i) => document.getElementById(i);
  if (!$("v-registro")) return;
  // De momento solo en español: la función «traducir» aún no conoce el grupo «registro» (es del servidor, protegida).
  const T = (x, o) => o ? String(x).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m)) : x;
  const KEY = "ccoo-registro", MAX = 3000;
  let st = { v: 1, log: [], deshacer: null, copia: null };
  let pide = null; // pregunta abierta en la página: {que: "uno", i} | {que: "todo"}
  let fallo = "";
  try {
    const g = JSON.parse(localStorage.getItem(KEY) || "null");
    if (g && Array.isArray(g.log)) {
      st.log = g.log.filter(x => x && K[x.k] && isFinite(x.s)).sort((a, b) => a.s - b.s);
      st.deshacer = g.deshacer && Array.isArray(g.deshacer.log) ? g.deshacer : null;
      st.copia = g.copia && Array.isArray(g.copia.log) ? g.copia : null;
    }
  } catch (e) { /* sin datos o dañados: se empieza vacío, pero no se escribe encima hasta el primer cambio */ }
  function guarda() {
    if (st.log.length > MAX) st.log = st.log.slice(-MAX);
    try { localStorage.setItem(KEY, JSON.stringify(st)); fallo = ""; }
    catch (e) { fallo = "No se ha podido guardar en el móvil (¿memoria llena?). Apunta también a mano."; }
  }
  // Todo cambio deja «Deshacer» con lo de antes
  function cambia(que, fn) {
    const antes = st.log.map(x => ({ k: x.k, s: x.s }));
    fn();
    st.deshacer = { log: antes, que };
    pide = null;
    guarda(); todo();
  }
  function empieza(k) {
    const u = st.log[st.log.length - 1];
    if (u && u.k === k) return;
    cambia("empezar " + K[k].n, () => st.log.push({ k, s: Date.now() }));
    $("rg-fix").hidden = true;
  }

  const ico = (n) => `<svg class="icono" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  function botones() {
    const u = st.log[st.log.length - 1];
    $("rg-botones").innerHTML = ORDEN.map(k => `<button type="button" class="rg-b rg-${K[k].t}${u && u.k === k ? " on" : ""}" data-k="${k}" aria-pressed="${!!(u && u.k === k)}">${ico(K[k].ic)}<span>${esc(T(K[k].n))}</span></button>`).join("");
  }
  function reloj() {
    const now = Date.now(), u = st.log[st.log.length - 1];
    if (u) {
      $("rg-que").textContent = T(K[u.k].n);
      $("rg-desde").textContent = T("desde las {h} ({d})", { h: hora(u.s), d: dia(u.s) });
      $("rg-tiempo").textContent = dur(now - u.s, true);
    } else {
      $("rg-que").textContent = T("Sin actividad");
      $("rg-desde").textContent = T("Pulsa una actividad para empezar");
      $("rg-tiempo").textContent = "0:00:00";
    }
    $("rg-antes").hidden = !(u && now - u.s < 10 * M); // recién pulsada: se puede poner la hora real (p. ej. a mitad de trayecto)
    $("rg-ahora").className = "rg-ahora" + (u ? " rg-" + K[u.k].t : "");
    const a = avisos(st.log, now);
    if (fallo) a.unshift({ n: "er", x: fallo });
    $("rg-avisos").innerHTML = a.map(x => `<p class="rg-al rg-${x.n}">${ico(x.n === "ok" ? "check" : "alerta")}<span>${esc(T(x.x))}</span></p>`).join("");
    const c = calcula(st.log, now), tope = c.ampliadas >= 2 ? "9:00" : (c.jd > 9 * H ? "10:00" : "9:00");
    const fila = (n, v, m) => `<div><span>${esc(T(n))}</span><b>${esc(dur(v))}${m ? ` <small>/ ${esc(m)}</small>` : ""}</b></div>`;
    $("rg-cifras").innerHTML = fila("Conducción seguida", c.cont, "4:30") + fila("Conducción de la jornada", c.jd, tope)
      + fila("Trabajo de la jornada", c.jw) + fila("Conducción esta semana", c.wk, "56:00")
      + fila("Esta semana y la anterior", c.dos, "90:00")
      + `<div><span>${esc(T("Jornadas de 10 h esta semana"))}</span><b>${c.ampliadas} <small>/ 2</small></b></div>`;
  }
  function lista() {
    const now = Date.now(), g = tramos(st.log, now), n = st.log.length;
    let h = "";
    for (let i = n - 1; i >= Math.max(0, n - 40); i--) {
      const x = g[i], ultimo = i === n - 1;
      h += `<li class="rg-fila"><span class="rg-fq">${ico(K[x.k].ic)}<span><b>${esc(T(K[x.k].n))}</b><small>${esc(dia(x.s))} · ${esc(hora(x.s))} → ${esc(ultimo ? T("ahora") : hora(x.e))}</small></span></span><span class="rg-fd">${esc(dur(x.e - x.s))}<button type="button" class="rg-x" data-borra="${i}" aria-label="${esc(T("Borrar este registro"))}">${ico("borrar")}</button></span>`;
      if (pide && pide.que === "uno" && pide.i === i) {
        h += `<div class="rg-pregunta" role="alert"><p>${esc(T(i > 0 ? "¿Borrar este registro? Su tiempo pasa a la actividad de antes. Podrás deshacerlo." : "¿Borrar este registro? Podrás deshacerlo."))}</p><div class="rg-acc"><button type="button" class="btn rg-si" data-si-borra="${i}">${esc(T("Sí, borrar"))}</button><button type="button" class="btn sec" data-no>${esc(T("No"))}</button></div></div>`;
      }
      h += "</li>";
    }
    $("rg-lista").innerHTML = h || `<li class="zc-pista">${esc(T("Aún no hay registros."))}</li>`;
    const d = $("rg-deshacer");
    d.hidden = !st.deshacer;
    if (st.deshacer) d.querySelector("span").textContent = T("Deshacer el último cambio");
    $("rg-recupera").hidden = !(st.copia && !st.log.length);
    $("rg-borra-todo").hidden = !st.log.length;
    $("rg-fix-btn").disabled = !st.log.length;
    $("rg-copiar").disabled = !st.log.length;
    $("rg-pide-todo").hidden = !(pide && pide.que === "todo");
  }
  function todo() { botones(); reloj(); lista(); }

  $("rg-botones").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) empieza(b.dataset.k); });
  $("rg-lista").addEventListener("click", (e) => {
    const b = e.target.closest("[data-borra]"), si = e.target.closest("[data-si-borra]");
    if (si) {
      const i = +si.dataset.siBorra;
      cambia("borrar un registro", () => { st.copia = { log: st.log.map(x => ({ ...x })), cuando: Date.now() }; st.log.splice(i, 1); });
    } else if (b) { pide = { que: "uno", i: +b.dataset.borra }; lista(); }
    else if (e.target.closest("[data-no]")) { pide = null; lista(); }
  });
  $("rg-deshacer").addEventListener("click", () => {
    if (!st.deshacer) return;
    st.log = st.deshacer.log; st.deshacer = null; pide = null;
    guarda(); todo();
  });
  $("rg-borra-todo").addEventListener("click", () => { pide = { que: "todo" }; lista(); $("rg-pide-todo").scrollIntoView({ block: "nearest" }); });
  $("rg-no-todo").addEventListener("click", () => { pide = null; lista(); });
  $("rg-si-todo").addEventListener("click", () => {
    cambia("borrar todo", () => { st.copia = { log: st.log.map(x => ({ ...x })), cuando: Date.now() }; st.log = []; });
  });
  $("rg-recupera").addEventListener("click", () => {
    if (!st.copia) return;
    cambia("recuperar lo borrado", () => { st.log = st.copia.log.map(x => ({ ...x })); });
  });
  // Corregir la hora de inicio de la actividad de ahora (en la página, sin prompt)
  const abreFix = () => {
    const u = st.log[st.log.length - 1];
    if (!u) return;
    $("rg-fix").hidden = false;
    $("rg-fix-msg").textContent = "";
    $("rg-fix-que").textContent = T("Hora real en que empezaste: {a}", { a: T(K[u.k].n) });
    $("rg-fix-h").value = hora(u.s);
    $("rg-fix-h").focus();
    $("rg-fix").scrollIntoView({ block: "center" });
  };
  $("rg-fix-btn").addEventListener("click", abreFix);
  $("rg-antes").addEventListener("click", abreFix);
  $("rg-fix-no").addEventListener("click", () => { $("rg-fix").hidden = true; });
  $("rg-fix").addEventListener("submit", (e) => {
    e.preventDefault();
    const r = corrige(st.log, $("rg-fix-h").value, Date.now());
    if (r.error) { $("rg-fix-msg").textContent = T(r.error); return; }
    cambia("corregir la hora", () => { st.log[st.log.length - 1].s = r.t; });
    $("rg-fix").hidden = true;
  });
  // Copiar el resumen; si el móvil no deja, se enseña el texto para copiarlo a mano
  $("rg-copiar").addEventListener("click", () => {
    const now = Date.now(), c = calcula(st.log, now);
    let t = T("REGISTRO MANUAL DE ACTIVIDADES") + "\n";
    tramos(st.log, now).forEach((g, i) => { t += dia(g.s) + " " + hora(g.s) + "-" + (i === st.log.length - 1 ? T("ahora") : hora(g.e)) + " " + T(K[g.k].n) + " (" + dur(g.e - g.s) + ")\n"; });
    t += "\n" + T("Conducción de la jornada") + ": " + dur(c.jd) + " | " + T("Conducción esta semana") + ": " + dur(c.wk) + "\n" + T("No sustituye al registro oficial.");
    const caja = $("rg-texto"), msg = $("rg-copiado");
    const aMano = () => { caja.value = t; caja.hidden = false; msg.textContent = T("Mantén pulsado el texto para copiarlo."); caja.select(); };
    try { navigator.clipboard.writeText(t).then(() => { caja.hidden = true; msg.textContent = T("Copiado. Ya puedes pegarlo en un mensaje."); }, aMano); }
    catch (e) { aMano(); }
  });
  // Cada segundo, solo la hora y los avisos (la lista, cada minuto, para no cerrar preguntas abiertas)
  let vuelta = 0;
  setInterval(() => {
    if (document.hidden || !$("v-registro").classList.contains("activa")) return;
    reloj();
    if (++vuelta % 60 === 0 && !pide && !$("rg-lista").contains(document.activeElement)) lista();
  }, 1000);
  // Al volver a la app (bloqueo, otra app) se recalcula enseguida
  document.addEventListener("visibilitychange", () => { if (!document.hidden) todo(); });
  addEventListener("pageshow", todo);
  // Si se cambia en otra pestaña, se lee de nuevo
  addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    try { const g = JSON.parse(e.newValue || "null"); if (g && Array.isArray(g.log)) { st = { v: 1, log: g.log.filter(x => x && K[x.k] && isFinite(x.s)).sort((a, b) => a.s - b.s), deshacer: g.deshacer || null, copia: g.copia || null }; todo(); } } catch (_) { /* nada */ }
  });
  todo();
})();
