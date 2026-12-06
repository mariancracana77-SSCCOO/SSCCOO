// Conexión con Supabase. Esta clave es pública: solo permite LEER.
// Para publicar hace falta iniciar sesión con la cuenta de admin.
window.SUPABASE_URL = "https://kdfedwcskymaitvpryvg.supabase.co";
window.SUPABASE_KEY = "sb_publishable_RLt0HuAMskXkKl2hxhUF2w_sCexGznp";
window.sb = supabase.createClient(window.SUPABASE_URL, window.SUPABASE_KEY);
window.VERSION_WEB = "276"; // cambiar junto con ?v= en los HTML y VERSION en sw.js
// v250 (lo pidió Lorena): los enlaces que se comparten (WhatsApp, copiar, encuestas, cartel) van siempre a la dirección
// nueva, aunque se comparta desde github.io. El aviso «Pasar mis datos» de github.io sigue igual (mudanza.js).
// v276 (separación de las webs, 06/12/2026): esta es la web de la Sección Sindical, en su dirección de siempre.
// Zona Conductores está en derechoenruta.app (otro repositorio). WEB_SINDICATO apaga aquí el aviso viejo de «dirección nueva».
window.WEB_URL = "https://mariancracana77-ssccoo.github.io/SSCCOO/";
window.WEB_SINDICATO = true;
// Clave pública de las notificaciones (la privada solo está en el servidor)
window.VAPID_PUBLICA = "BMMdZjehtNipsScHJ__kzOIn9XCgIpya3UDDRlexxOAWJU-J6ZICDlf72ItPOebzl-SfzoU234pd82Chp87Vm1w";

// ---- Listas editables (categorías y tipos) ----
// Se guardan en la tabla "opciones" y se editan desde Ajustes en el panel.
// Estas de aquí solo se usan si no se puede leer la base de datos.
window.OPC = {
  aviso: [["General", "gris"], ["Asamblea", "rojo"], ["Convenio", "azul"], ["Nóminas", "verde"]],
  evento: [["Asamblea", "rojo"], ["Reunión", "azul"], ["Negociación", "ambar"], ["Elecciones", "morado"], ["Festivo", "verde"], ["Otro", "gris"]],
  acta: [["Comité de empresa", "azul"], ["Asamblea", "rojo"], ["Negociación", "ambar"], ["Otra", "gris"]],
  convenio: [["General", "gris"], ["Jornada", "azul"], ["Vacaciones", "ambar"], ["Permisos", "verde"], ["Salario", "rojo"]],
  documento: [["Convenio", "azul"], ["Otros", "gris"]],
  pregunta: [["General", "gris"]],
};
window.COLORES = { rojo: "Rojo", azul: "Azul", ambar: "Ámbar", verde: "Verde", morado: "Morado", turquesa: "Turquesa", rosa: "Rosa", gris: "Gris" };
window.cargarOpciones = async () => {
  const { data, error } = await sb.from("opciones").select("*").order("orden").order("id");
  if (error || !data?.length) return;
  const n = {}; data.forEach(o => (n[o.lista] ||= []).push([o.nombre, o.color, o.id]));
  Object.keys(OPC).forEach(k => OPC[k] = n[k] || []);
  window.OPC_FILAS = data;
};
window.nombres = (lista) => (OPC[lista] || []).map(o => o[0]);
const colorDe = (t) => { for (const l of ["evento", "acta", "aviso", "convenio", "documento", "pregunta"]) { const o = (OPC[l] || []).find(x => x[0] === t); if (o) return o[1]; } return "gris"; };

// ---- Utilidades ----
window.esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Convierte texto sencillo en HTML: párrafos, listas con "- ", **negrita** y enlaces.
window.textoHTML = (s, resaltar) => {
  const linea = (t) => {
    let h = esc(t)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(https?:\/\/(?:(?!&quot;|&#39;)[^\s<])*(?:(?!&quot;|&#39;)[^\s<.,;:!?)&]))/g, '<a href="$1" target="_blank" rel="noopener">$1</a>'); // sin el punto, la coma o el paréntesis del final
    if (resaltar) {
      const r = resaltar.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      h = h.replace(new RegExp(`(?![^<]*>)(${r})`, "gi"), "<mark>$1</mark>");
    }
    return h;
  };
  // Agrupa las líneas: las que empiezan por "- " forman listas; el resto, párrafos.
  const esLista = (l) => /^\s*[-•*]\s+/.test(l);
  return String(s ?? "").trim().split(/\n\s*\n/).map(bloque => {
    const out = []; let lista = [], texto = [];
    const cerrarTexto = () => { if (texto.length) out.push("<p>" + texto.map(linea).join("<br>") + "</p>"); texto = []; };
    const cerrarLista = () => { if (lista.length) out.push("<ul>" + lista.map(l => "<li>" + linea(l.replace(/^\s*[-•*]\s+/, "")) + "</li>").join("") + "</ul>"); lista = []; };
    bloque.split("\n").forEach(l => { if (esLista(l)) { cerrarTexto(); lista.push(l); } else { cerrarLista(); texto.push(l); } });
    cerrarTexto(); cerrarLista();
    return out.join("");
  }).join("");
};

window.fechaLarga = (d) => new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
window.fechaDia = (iso) => new Date(iso + "T12:00:00");
window.hoyISO = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
window.claseTipo = (t, lista) => {
  const o = lista && (OPC[lista] || []).find(x => x[0] === t);
  return "c-" + String(o ? o[1] : colorDe(t)).replace(/[^\w-]/g, ""); // el color sale de la tabla «opciones»: solo letras
};
// v154 (petición 24): los festivos con lugar «España» llevan su bandera y los de «Cataluña»/«Catalunya», la senyera
// (dibujadas con CSS en styles.css, .bandera). Solo mira el tipo y el lugar que pone el padre en el panel.
window.banderaDe = (e) => {
  if ((e.tipo || "").toLowerCase() !== "festivo") return "";
  const l = (e.lugar || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return /catal/.test(l) ? "cat" : /espan/.test(l) ? "es" : "";
};
window.bandera = (e, extra) => {
  const b = banderaDe(e), nom = b === "es" ? "Festivo en España" : "Festivo en Cataluña";
  return b ? `<span class="bandera b-${b} ${extra || ""}" role="img" aria-label="${esc(nom)}" title="${esc(nom)}"></span>` : "";
};
// v166 (lo pidió Lorena): bandera de cada país en Zona Conductores (restricciones, prohibiciones y peajes). Vale el código
// (ES, FR…) o el nombre («Francia», «Cataluña»). Dibujadas con CSS (.bandera.b-xx en styles.css), sin emojis; si no la hay, nada.
window.BANDERAS = { es: "España", cat: "Cataluña", fr: "Francia", it: "Italia", pt: "Portugal", ad: "Andorra", de: "Alemania", ch: "Suiza", be: "Bélgica", nl: "Países Bajos", lu: "Luxemburgo", at: "Austria", gb: "Reino Unido", ie: "Irlanda", ro: "Rumanía", pl: "Polonia", ma: "Marruecos" };
window.codigoPais = (p) => {
  const t = String(p || "").trim(); if (!t) return "";
  if (/^[a-z]{2,3}$/i.test(t) && BANDERAS[t.toLowerCase()]) return t.toLowerCase();
  const n = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/catal/.test(n)) return "cat";
  for (const [k, v] of Object.entries(BANDERAS)) if (n === v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()) return k;
  return { "reino unido": "gb", "gran bretana": "gb", "inglaterra": "gb", "holanda": "nl", "rumania": "ro" }[n] || "";
};
window.banderaPais = (p, extra) => {
  const c = codigoPais(p);
  return c ? `<span class="bandera b-${c} ${extra || ""}" role="img" aria-label="${esc("Bandera de " + BANDERAS[c])}"></span>` : "";
};
// v167 (lo pidió Lorena: al padre se le borraban los datos recuperados). Lo que apuntan los conductores (Mis descansos,
// Mis incentivos, Mis aparcamientos) se guarda en el móvil. Si la app estaba abierta dos veces (la instalada en segundo plano
// y una pestaña), la ventana vieja guardaba su memoria vacía encima. Ahora: (1) si otra ventana cambia los datos, esta los
// vuelve a leer (evento storage y al volver a la app) y avisa; (2) antes de guardar se mira si lo guardado sigue siendo lo que
// esta ventana leyó: si no, no se guarda, se relee y se avisa; (3) cada vez que se guarda algo con datos, una copia de seguridad
// en otra clave del móvil («ccoo-seguridad-…»), y si la herramienta está vacía y hay copia, un cuadro para recuperarla;
// (4) se pide almacenamiento persistente. No cambia ni mueve las claves de siempre.
window.datosMovil = (clave, o) => {
  const crudo = () => { try { return localStorage.getItem(clave); } catch (_) { return null; } };
  const SEG = "ccoo-seguridad-" + clave.replace(/^ccoo-/, ""), NO = "ccoo-seguridad-no-" + clave.replace(/^ccoo-/, "");
  let ultimo = crudo();
  const avisa = () => o.aviso && o.aviso("Tus datos se han cambiado en otra ventana de la app y los he vuelto a cargar aquí. Si estabas apuntando algo, repítelo.");
  const seguridad = () => { try { const c = JSON.parse(localStorage.getItem(SEG) || "null"); return c && typeof c.d === "string" && c.t ? c : null; } catch (_) { return null; } };
  const vacioGuardado = () => { try { return o.vacio(JSON.parse(crudo() || "null")); } catch (_) { return true; } };
  const caja = () => {
    const v = document.getElementById(o.vista); if (!v) return;
    let el = v.querySelector(`.seguridad-caja[data-clave="${clave}"]`);
    const c = seguridad(); let no = ""; try { no = localStorage.getItem(NO) || ""; } catch (_) {}
    if (!c || !vacioGuardado() || no === String(c.t)) { el?.remove(); return; }
    if (!el) { el = document.createElement("div"); el.className = "recupera-caja seguridad-caja"; el.dataset.clave = clave; v.prepend(el); }
    el.innerHTML = `<h2>${icono("alerta")}<span>Hay una copia de seguridad en este móvil</span></h2>
      <p>${esc(o.nombre)} está vacío, pero este móvil guardó una copia de lo que tenías apuntado el ${esc(new Date(c.t).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }))}.</p>
      <p class="botones"><button type="button" class="btn" data-seg-recupera="${esc(clave)}">Recuperarla</button> <button type="button" class="btn sec" data-seg-no="${esc(clave)}">No, gracias</button></p>`;
  };
  const recarga = () => { ultimo = crudo(); o.recarga(); caja(); };
  const mira = () => { if (crudo() !== ultimo) { recarga(); avisa(); return true; } return false; };
  addEventListener("storage", (e) => { if ((e.key === clave || e.key === null) && (!e.storageArea || e.storageArea === localStorage)) mira(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") mira(); });
  addEventListener("pageshow", mira);
  // Antes de que cualquier botón de la herramienta cambie algo, que la memoria esté al día (fase de captura: va antes que los botones)
  const antes = (e) => { if (e.target.closest?.("#" + o.vista)) mira(); };
  document.addEventListener("pointerdown", antes, true); document.addEventListener("keydown", antes, true);
  document.addEventListener("click", (e) => {
    const r = e.target.closest(`[data-seg-recupera="${clave}"]`), n = e.target.closest(`[data-seg-no="${clave}"]`);
    if (r) { const c = seguridad(); if (!c) return; try { localStorage.setItem(clave, c.d); } catch (_) { return; } recarga(); o.aviso && o.aviso("Copia de seguridad recuperada.", true); }
    if (n) { const c = seguridad(); try { if (c) localStorage.setItem(NO, String(c.t)); } catch (_) {} caja(); }
  });
  try { if (!vacioGuardado()) navigator.storage?.persist?.().catch(() => {}); } catch (_) {}
  setTimeout(caja, 0);
  return {
    // Antes de cambiar algo a partir de lo que hay (recuperar una copia, borrar): que la memoria esté al día
    al: () => { if (crudo() !== ultimo) recarga(); },
    // false: no se ha guardado porque otra ventana había cambiado los datos (ya se han releído). Lanza si el móvil no deja guardar.
    guarda: (datos) => {
      if (mira()) return false;
      const t = JSON.stringify(datos); localStorage.setItem(clave, t); ultimo = t;
      if (!o.vacio(datos)) {
        try { localStorage.setItem(SEG, JSON.stringify({ t: Date.now(), d: t })); } catch (_) {}
        try { navigator.storage?.persist?.().catch(() => {}); } catch (_) {}
      }
      caja(); return true;
    },
  };
};
window.cartel = (iso, tipo, lista) => {
  const d = fechaDia(iso);
  return `<div class="cartel ${claseTipo(tipo, lista)}"><b>${d.getDate()}</b><span>${d.toLocaleDateString("es-ES", { month: "short" }).replace(".", "")}</span></div>`;
};

// ---- Compartir y calendario ----
const limpioTxt = (t, n) => { t = String(t || "").replace(/\*\*/g, "").trim(); return n && t.length > n ? t.slice(0, n - 1) + "…" : t; };
window.textoCompartir = (titulo, cuerpo, ancla) => `*${limpioTxt(titulo)}*\n\n${limpioTxt(cuerpo, 500)}\n\nMás información: ${WEB_URL}${ancla ? "#" + ancla : ""}`;
window.enlaceWhatsApp = (texto) => "https://wa.me/?text=" + encodeURIComponent(texto);
window.compartir = async (titulo, texto) => {
  if (navigator.share) { try { await navigator.share({ title: titulo, text: texto }); return; } catch (e) { if (e.name === "AbortError") return; } }
  window.open(enlaceWhatsApp(texto), "_blank");
};
// Archivo .ics para añadir una fecha al calendario del móvil
window.descargarICS = (e) => {
  const d = e.fecha.replace(/-/g, ""), ahora = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  // Postgres da las horas como «10:00:00»; el panel, a veces, «10:00». Se queda solo con horas y minutos (HHMM00).
  const hm = (h) => { const [a, b] = String(h || "0:0").split(":"); return String(+a || 0).padStart(2, "0") + String(+b || 0).padStart(2, "0") + "00"; };
  // Sin hora de fin: una hora después (y como mucho a las 23:59 del mismo día)
  const finPorDefecto = (h) => { const [a, b] = String(h).split(":"); const n = (+a || 0) + 1; return n > 23 ? "23:59" : String(n).padStart(2, "0") + ":" + String(+b || 0).padStart(2, "0"); };
  const escI = (t) => String(t || "").replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  let ini, fin;
  if (e.hora && !window.esTodoElDia?.(e)) { ini = `DTSTART;TZID=Europe/Madrid:${d}T${hm(e.hora)}`; fin = `DTEND;TZID=Europe/Madrid:${d}T${hm(e.hora_fin || finPorDefecto(e.hora))}`; }
  else { const sig = new Date(fechaDia(e.fecha).getTime() + 86400000); ini = `DTSTART;VALUE=DATE:${d}`; fin = `DTEND;VALUE=DATE:${sig.getFullYear()}${String(sig.getMonth() + 1).padStart(2, "0")}${String(sig.getDate()).padStart(2, "0")}`; }
  // Avisos del calendario del móvil: el día antes y 2 horas antes (si es de todo el día, la tarde anterior a las 18:00)
  const alarma = (t, txt) => ["BEGIN:VALARM", "TRIGGER:" + t, "ACTION:DISPLAY", "DESCRIPTION:" + escI(txt), "END:VALARM"];
  const alarmas = ini.includes("VALUE=DATE") ? alarma("-PT6H", "Mañana: " + e.titulo) : [...alarma("-P1D", "Mañana: " + e.titulo), ...alarma("-PT2H", e.titulo)];
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CCOO Calsina Carre//ES", "BEGIN:VEVENT", `UID:evento-${e.id || d}@ccoo-calsina`, `DTSTAMP:${ahora}`, ini, fin,
    `SUMMARY:${escI(e.titulo)}`, e.lugar ? `LOCATION:${escI(e.lugar)}` : "", `DESCRIPTION:${escI((e.descripcion || "") + "\nSección Sindical CCOO Calsina Carré")}`,
    ...alarmas, "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  a.download = (e.titulo || "evento").replace(/[^\wáéíóúñ ]+/gi, "").slice(0, 40) + ".ics";
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
};

// ---- Ajustes de lectura (botón Aa): se guardan solo en este móvil ----
window.LECTURA = (() => { try { return JSON.parse(localStorage.getItem("ccoo-lectura") || "{}"); } catch (_) { return {}; } })();
window.aplicarLectura = () => {
  const h = document.documentElement, L = window.LECTURA;
  L.letra && L.letra !== "normal" ? h.setAttribute("data-letra", L.letra) : h.removeAttribute("data-letra");
  L.contraste === "alto" ? h.setAttribute("data-contraste", "alto") : h.removeAttribute("data-contraste");
  L.tema && L.tema !== "auto" ? h.setAttribute("data-theme", L.tema) : h.removeAttribute("data-theme");
};
// v248 (lo pidió Lorena): en «Aa» se dice si la app ya se puede abrir sin internet en este móvil, con la versión guardada.
// Lo contesta el service worker (mensaje «estado»): «lista» = está todo lo necesario para abrirla; «faltan» = extras.
function pintaOffline(p) {
  if (!p) return;
  // v249 (Lorena: «que sea apto para los dos»): en iPhone, Safari borra lo guardado de una web que no se abre en unos días,
  // y la app de la pantalla de inicio guarda aparte de la pestaña de Safari. Se explica aquí mismo.
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const enInicio = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const iphone = () => !ios ? "" : enInicio ? " En iPhone, ábrela con internet de vez en cuando (al menos una vez por semana): si pasa mucho tiempo sin usarla, el iPhone puede borrar lo guardado y habría que abrirla otra vez con internet."
    : " En iPhone, para usarla sin internet añádela a la pantalla de inicio (botón Compartir, «Añadir a pantalla de inicio») y ábrela desde ese icono una vez con internet: lo que se guarda en Safari no sirve para el icono.";
  const pon = (t) => { p.textContent = t; }, noAun = "Lista para usar sin conexión: todavía no (abre la app con internet un momento).";
  if (!("serviceWorker" in navigator)) return pon("Este navegador no permite usar la app sin conexión.");
  navigator.serviceWorker.getRegistration().then(r => {
    const sw = r && r.active;
    if (!sw) return pon(noAun + iphone());
    const espera = setTimeout(() => { navigator.serviceWorker.removeEventListener("message", oye); pon(noAun + iphone()); }, 4000);
    function oye(e) {
      if (!e.data || e.data.tipo !== "estado") return;
      clearTimeout(espera); navigator.serviceWorker.removeEventListener("message", oye);
      const x = e.data, ver = " Versión " + String(x.version).replace(/[^0-9]/g, "") + ".";
      pon((x.lista ? "Lista para usar sin conexión: sí." + ver + (x.faltan ? " Algunos extras (3D, lector de PDF, mapas) se terminan de guardar solos la próxima vez que la abras con internet." : "")
        : noAun + ver) + iphone());
    }
    navigator.serviceWorker.addEventListener("message", oye);
    sw.postMessage({ tipo: "estado" });
  }).catch(() => pon(noAun));
}
window.abrirLectura = () => {
  const L = window.LECTURA, op = (grupo, val, txt, muestra) => `<button data-g="${grupo}" data-v="${val}" class="${(L[grupo] || (grupo === "letra" ? "normal" : grupo === "tema" ? "auto" : "normal")) === val ? "activa" : ""}" aria-pressed="${(L[grupo] || (grupo === "letra" ? "normal" : grupo === "tema" ? "auto" : "normal")) === val}">${muestra || ""}<span>${txt}</span></button>`;
  const v = document.createElement("div"); v.className = "modal-velo";
  v.innerHTML = `<div class="modal lectura" role="dialog" aria-modal="true" aria-label="Ajustes de lectura"><h2>Ajustes de lectura</h2>
    <p class="fecha-txt" style="margin:0">Solo cambian en este móvil u ordenador.</p>
    <h3>Tamaño de letra</h3><div class="opciones-lectura letra4">
      ${op("letra", "pequena", "Pequeña", '<span class="muestra" style="font-size:.9em">Aa</span>')}
      ${op("letra", "normal", "Normal", '<span class="muestra" style="font-size:1.1em">Aa</span>')}
      ${op("letra", "grande", "Grande", '<span class="muestra" style="font-size:1.35em">Aa</span>')}
      ${op("letra", "muy-grande", "Muy grande", '<span class="muestra" style="font-size:1.6em">Aa</span>')}</div>
    <h3>Contraste</h3><div class="opciones-lectura" style="grid-template-columns:1fr 1fr">
      ${op("contraste", "normal", "Normal")}${op("contraste", "alto", "Alto")}</div>
    <h3>Colores</h3><div class="opciones-lectura">
      ${op("tema", "auto", "Automático")}${op("tema", "light", "Claro")}${op("tema", "dark", "Oscuro")}</div>
    ${/* v230: «Pasar mis datos» (mudanza.js; solo en la web pública, el panel no lo carga) */ ""}${window.Mudanza ? `<h3>Tus datos</h3><button type="button" class="btn sec lectura-mudanza" data-mudanza>Pasar mis datos a otro móvil o a la dirección nueva</button>` : ""}
    ${/* v270 (lo pidió Lorena): «Sin internet» y «Versión» plegados, para que el panel quepa en el móvil */ ""}<details class="lectura-mas"><summary>Sin internet y versión</summary>
    <p class="fecha-txt lectura-offline" aria-live="polite">Comprobando si está guardada en este móvil…</p>
    ${"serviceWorker" in navigator ? `<p class="fecha-txt lectura-version" aria-live="polite">Esta página: versión ${esc(String(window.VERSION_WEB))}.</p><button type="button" class="btn sec" data-buscar-version>Buscar versión nueva</button>` : ""}</details>
    <div class="botones lectura-pie"><button class="btn" data-cerrar>Listo</button></div></div>`;
  pintaOffline(v.querySelector(".lectura-offline"));
  v.onclick = (e) => {
    // v259: «Buscar versión nueva»
    const bv = e.target.closest("[data-buscar-version]");
    if (bv && window.buscarVersion) {
      const t = v.querySelector(".lectura-version"); bv.disabled = true; t.textContent = "Buscando versión nueva…";
      window.buscarVersion().then(r => new Promise(ok => setTimeout(() => ok(r), 1200))).then(r => {
        if (r && r.installing) t.textContent = "Hay una versión nueva y se está bajando. No cierres la app: cuando acabe, abajo sale «Actualizar».";
        else if (document.querySelector("#banda-version[data-lista]")) t.textContent = "Hay una versión nueva: pulsa «Actualizar» abajo.";
        else t.textContent = `Ya tienes la última versión (${String(window.VERSION_WEB)}).`;
      }).catch(() => { t.textContent = "No se ha podido comprobar. Mira que tengas internet."; }).finally(() => { bv.disabled = false; });
      return;
    }
    const b = e.target.closest("[data-g]");
    if (b) { L[b.dataset.g] = b.dataset.v; try { localStorage.setItem("ccoo-lectura", JSON.stringify(L)); } catch (_) {}
      // Al cambiar los colores, el nuevo se extiende en círculo desde el botón (si el navegador lo permite y no se ha pedido reducir movimiento)
      if (b.dataset.g === "tema" && document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const r = b.getBoundingClientRect(), h = document.documentElement;
        h.style.setProperty("--vt-x", (r.left + r.width / 2) + "px"); h.style.setProperty("--vt-y", (r.top + r.height / 2) + "px");
        document.startViewTransition(() => aplicarLectura());
      } else aplicarLectura();
      v.querySelectorAll(`[data-g="${b.dataset.g}"]`).forEach(x => { x.classList.toggle("activa", x === b); x.setAttribute("aria-pressed", String(x === b)); }); return; }
    if (e.target === v || e.target.closest("[data-cerrar]")) v.remove();
  };
  document.body.appendChild(v); v.querySelector(".activa")?.focus();
};
aplicarLectura();

// Botón «Aa» (tamaño de letra y colores)
document.addEventListener("click", (e) => { if (e.target.closest?.("[data-aa]")) abrirLectura(); });

// ---- PDF sencillo hecho aquí mismo (sin librerías ni servidores): copias de «Mis descansos» y «Mis incentivos» ----
// lineas = [texto, tamaño, negrita, sangría]. «marca» va en una línea de comentario que los lectores de PDF no enseñan
// (ahí van los datos para recuperarlos). Letra Helvetica en Windows-1252: solo alfabeto latino.
// Semana del año (ISO 8601: de lunes a domingo; la semana 1 es la que tiene el primer jueves). Es la numeración de los
// calendarios de pared, los tacógrafos y las empresas de transporte (v84, lo pidió el padre: «estamos en la 44»).
// Devuelve { n: número de semana, a: año al que pertenece (una semana de enero puede ser la 52/53 del año anterior) }.
window.semanaISO = (d) => {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), dia = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - dia); // al jueves de esa semana
  const a = x.getUTCFullYear(), n = Math.ceil(((x - Date.UTC(a, 0, 1)) / 864e5 + 1) / 7);
  return { n, a };
};
// Lunes (hora local, a mediodía) de la semana n del año a (ISO)
window.lunesSemanaISO = (a, n) => {
  const j4 = new Date(a, 0, 4, 12), lunes1 = new Date(j4); lunes1.setDate(j4.getDate() - ((j4.getDay() + 6) % 7));
  lunes1.setDate(lunes1.getDate() + (n - 1) * 7); return lunes1;
};
// Cuántas semanas ISO tiene un año (52 o 53)
window.semanasDelAnio = (a) => semanaISO(new Date(a, 11, 28)).n;

// v88: el logo como JPEG con fondo blanco (192 px) para ponerlo en los PDF; se prepara una vez y se guarda
let LOGO_PDF = null;
window.logoParaPDF = () => LOGO_PDF || (LOGO_PDF = new Promise(res => {
  const im = new Image();
  im.onload = () => { try { const c = document.createElement("canvas"); c.width = c.height = 192; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 192, 192); g.drawImage(im, 0, 0, 192, 192); res({ jpeg: atob(c.toDataURL("image/jpeg", .9).split(",")[1]), w: 192, h: 192 }); } catch (_) { res(null); } };
  im.onerror = () => res(null); im.src = "logo.png";
}));
// op.logo = { jpeg, w, h } (de logoParaPDF): sale en la primera página arriba a la izquierda, 58 pt; las primeras líneas deben llevar x = 70 para no pisarlo
// op.fotos = [{ jpeg, w, h, titulo }] (v142, petición n.º 13): una foto por página A4 al final (la hoja de trabajo en Mis incentivos)
window.pdfSencillo = (lineas, marca, op = {}) => {
  // Partir en renglones que quepan (Helvetica ~0,5 em por letra) y en páginas A4
  // v88: cada línea puede llevar color (5.º valor, [r, g, b] de 0 a 1; sin él, negro) y hay bandas de color con letra blanca: { banda: "texto", color, tam }
  const ANCHO = 515, renglones = [], rgb = (c) => (c || [0, 0, 0]).map(v => (+v).toFixed(3)).join(" ");
  lineas.forEach((ln) => {
    if (ln && !Array.isArray(ln) && ln.banda != null) { renglones.push({ banda: String(ln.banda), color: ln.color, tam: ln.tam || 14, x: ln.x || 0 }); return; }
    // v243: fila con varias columnas (para tablas y tarjetas): { fila: [{ t, x, a: "l"|"r", tam, neg, color }], alto, fondo, linea }
    // x en puntos desde el margen (0–515); con a: "r", x es donde acaba el texto. fondo = recuadro de color detrás; linea = raya fina debajo
    if (ln && !Array.isArray(ln) && ln.fila) { renglones.push({ fila: ln.fila, alto: ln.alto || 20, fondo: ln.fondo || null, linea: ln.linea || null, junto: ln.junto || 0 }); return; }
    // v246: { salto: true } = empezar página nueva (si la de ahora ya tiene algo); junto = alto que tiene que caber con esa fila (para que una cabecera no se quede sola al pie)
    if (ln && !Array.isArray(ln) && ln.salto) { renglones.push({ salto: true }); return; }
    // v264 (Registro del conductor): { barra: [{ a, b, h, color }], alto } = barra de 24 h como la del tacógrafo (a y b de 0 a 1,
    // h = altura de 0 a 1); { dibujo: { trozos: [[[x, y]…]], marcas: [{ p: [x, y], color }] }, alto } = la ruta dibujada en un recuadro
    if (ln && !Array.isArray(ln) && (ln.barra || ln.dibujo)) { renglones.push({ ...ln, alto: ln.alto || 30, junto: ln.junto || 0 }); return; }
    const [t, tam = 10, neg = false, x = 0, color = null] = ln;
    const max = Math.floor((ANCHO - x) / (tam * 0.5)); let resto = String(t);
    if (!resto) { renglones.push(["", tam, neg, x, color]); return; }
    while (resto.length > max) { let i = resto.lastIndexOf(" ", max); if (i < max * 0.5) i = max; renglones.push([resto.slice(0, i), tam, neg, x, color]); resto = resto.slice(i).trimStart(); }
    renglones.push([resto, tam, neg, x, color]);
  });
  const paginas = [[]]; let y = 800;
  renglones.forEach(r => { if (r.salto) { if (paginas[paginas.length - 1].length) { paginas.push([]); y = 800; } return; }
    const alto = r.fila || r.barra || r.dibujo ? r.alto : r.banda ? r.tam * 2.2 : r[1] * 1.45; if (y - Math.max(alto, r.junto || 0) < 50) { paginas.push([]); y = 800; } y -= alto; paginas[paginas.length - 1].push(r.banda || r.fila || r.barra || r.dibujo ? { ...r, y } : [...r, y]); });
  // Ancho aproximado de un texto en Helvetica (para alinear a la derecha los importes): cifras 0,556 em; espacio, coma y punto 0,278
  const LT = op.letra && op.letra.regular && op.letra.bold ? op.letra : null; // v244: letra metida en el PDF (ver letraPDF)
  const ancho = (t, tam, neg) => LT ? [...cp(String(t)).replace(/\\([0-7]{3})/g, (m, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\([\\()])/g, "$1")].reduce((s, ch) => s + (LT[neg ? "bold" : "regular"].anchos[ch.charCodeAt(0)] || 0), 0) / 1000 * tam
    : [...String(t)].reduce((s, ch) => s + (/[0-9€+]/.test(ch) ? 0.556 : /[ ,.:;·'il|]/.test(ch) ? 0.278 : /[A-ZÑÁÉÍÓÚÀÈÒ]/.test(ch) ? 0.68 : /[mwMW]/.test(ch) ? 0.84 : 0.53) * (neg ? 1.04 : 1), 0) * tam;
  // Texto en Windows-1252 (letras con tilde, ñ, «») y escapado para el PDF
  // v243: letras de rumano y polaco que no están en Windows-1252 (ă ș ț, ą ę ł ś ż…): van en los huecos 1–26 con /Differences.
  // v244: la Helvetica que pone el lector (Chrome y Android, PDFium) NO las tiene y salían en blanco. Por eso, con op.letra, va
  // metida en el PDF una letra con todas ellas (fuentes/pdf, Liberation Sans recortada). Sin op.letra, esas letras se cambian
  // por la normal (ă → a, ł → l), para que nunca salgan en blanco. Se escriben como \ooo para no meter bytes raros.
  const EXTRA = "ăĂșȘțȚşŞţŢąĄćĆęĘłŁńŃśŚźŹżŻ", LLANA = "aAsStTsStTaAcCeElLnNsSzZzZ", GLIFOS = "abreve Abreve scommaaccent Scommaaccent tcommaaccent Tcommaaccent scedilla Scedilla tcedilla Tcedilla aogonek Aogonek cacute Cacute eogonek Eogonek lslash Lslash nacute Nacute sacute Sacute zacute Zacute zdotaccent Zdotaccent";
  const cp = (t) => [...t].map(ch => { const n = ch.charCodeAt(0), e = EXTRA.indexOf(ch); if (e >= 0) return LT ? "\x00" + String.fromCharCode(e + 1) : LLANA[e]; return n < 256 ? ch : ({ "–": "\x96", "—": "\x97", "‘": "'", "’": "'", "“": '"', "”": '"', "€": "\x80", "…": "..." }[ch] || "?"); }).join("")
    .replace(/[\\()]/g, m => "\\" + m).replace(/\x00([\s\S])/g, (m, c) => "\\" + c.charCodeAt(0).toString(8).padStart(3, "0"));
  const ENC = `<< /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [1 ${GLIFOS.split(" ").map(g => "/" + g).join(" ")}] >>`;
  const objs = [], pag = [];
  objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objs[3] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding ${ENC} >>`;
  objs[4] = `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding ${ENC} >>`;
  const letraObjs = () => { if (!LT) return; // TrueType metida en el PDF, con sus anchos (1–255) y la misma codificación
    [["regular", 3, "LetraPDFCCOO-Regular", 0], ["bold", 4, "LetraPDFCCOO-Bold", 1]].forEach(([k, n, nom]) => { const f = LT[k], d = objs.length, ff = d + 1;
      objs[n] = `<< /Type /Font /Subtype /TrueType /BaseFont /${nom} /FirstChar 1 /LastChar 255 /Widths [${f.anchos.slice(1, 256).join(" ")}] /Encoding ${ENC} /FontDescriptor ${d} 0 R >>`;
      objs[d] = `<< /Type /FontDescriptor /FontName /${nom} /Flags 32 /FontBBox [${f.caja.join(" ")}] /ItalicAngle 0 /Ascent ${f.sube} /Descent ${f.baja} /CapHeight ${f.alta} /StemV ${k === "bold" ? 120 : 80} /FontFile2 ${ff} 0 R >>`;
      objs[ff] = `<< /Length ${f.bin.length} /Length1 ${f.bin.length} >>\nstream\n${f.bin}\nendstream`; }); };
  const logo = op.logo && op.logo.jpeg ? op.logo : null, base = logo ? 6 : 5;
  const fotos = (op.fotos || []).filter(f => f && f.jpeg && f.w > 0 && f.h > 0), totalPag = paginas.length + fotos.length;
  const numPag = (i) => typeof op.pagina === "function" ? op.pagina(i, totalPag) : "Página " + i + " de " + totalPag; // v243: op.pagina, para el PDF en otro idioma
  if (logo) objs[5] = `<< /Type /XObject /Subtype /Image /Width ${logo.w} /Height ${logo.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.jpeg.length} >>\nstream\n${logo.jpeg}\nendstream`;
  const mapas = [], mapaObj = (j) => base + paginas.length * 2 + fotos.length * 3 + j; // v271: mapas de fondo de los dibujos de ruta, al final
  paginas.forEach((ls, i) => {
    const usa = [];
    const n = base + i * 2, cont = (logo && i === 0 ? "q 58 0 0 58 40 744 cm /Im1 Do Q\n" : "") + ls.map(r => {
      if (r.fila) return (r.fondo ? `q ${rgb(r.fondo)} rg 40 ${r.y.toFixed(1)} ${ANCHO} ${r.alto} re f Q\n` : "") + (r.linea ? `q ${rgb(r.linea)} RG 0.6 w 40 ${r.y.toFixed(1)} m ${40 + ANCHO} ${r.y.toFixed(1)} l S Q\n` : "")
        + r.fila.filter(k => k && k.t).map(k => { const tam = k.tam || 10, x = 40 + (k.a === "r" ? (k.x ?? ANCHO) - ancho(k.t, tam, k.neg) : (k.x || 0)) ; return `BT /${k.neg ? "F2" : "F1"} ${tam} Tf ${k.blanco ? "1 1 1" : rgb(k.color)} rg ${x.toFixed(1)} ${(r.y + (r.alto - tam * 0.72) / 2).toFixed(1)} Td (${cp(k.t)}) Tj ET`; }).join("\n");
      if (r.barra) { // fondo gris, cada actividad con su alto y color, y las marcas de 0, 6, 12, 18 y 24 h debajo
        const x0 = 48, W = ANCHO - 16, y0 = r.y + 10, h = r.alto - 12;
        return `q 0.93 0.93 0.94 rg ${x0} ${y0.toFixed(1)} ${W} ${h} re f Q\n` + r.barra.map(g => `q ${rgb(g.color)} rg ${(x0 + g.a * W).toFixed(2)} ${y0.toFixed(1)} ${Math.max(0.6, (g.b - g.a) * W).toFixed(2)} ${(h * (g.h || 1)).toFixed(1)} re f Q`).join("\n")
          + [0, 6, 12, 18, 24].map(i => `\nq 0.42 0.42 0.42 RG 0.5 w ${(x0 + i / 24 * W).toFixed(1)} ${y0.toFixed(1)} m ${(x0 + i / 24 * W).toFixed(1)} ${(y0 - 3).toFixed(1)} l S Q BT /F1 7 Tf 0.42 0.42 0.42 rg ${(x0 + i / 24 * W - (i < 10 ? 2 : 4)).toFixed(1)} ${(r.y + 0.5).toFixed(1)} Td (${i}) Tj ET`).join("");
      }
      if (r.dibujo) { // recuadro, la ruta en azul (cada trozo por separado: los huecos no se unen) y las marcas
        const x0 = 48, y0 = r.y + 3, w = ANCHO - 16, h = r.alto - 6, d = r.dibujo;
        const P = (p) => `${(x0 + p[0]).toFixed(2)} ${(y0 + p[1]).toFixed(2)}`; // v270: huecos discontinuos, puntos sueltos y marcas de tamaño propio
        let fondo = "";
        if (d.fondo && d.fondo.jpeg) { mapas.push(d.fondo); const nom = "Im" + (mapas.length + 2); usa.push(`/${nom} ${mapaObj(mapas.length - 1)} 0 R`);
          fondo = `q ${w} 0 0 ${h} ${x0} ${y0.toFixed(2)} cm /${nom} Do Q\n`; }
        const atrib = d.fondo && d.fondo.jpeg ? `\nq 1 1 1 rg ${x0 + w - 150} ${y0.toFixed(2)} 150 11 re f Q BT /F1 7.5 Tf 0.25 0.25 0.25 rg ${x0 + w - 147} ${(y0 + 3).toFixed(2)} Td (${cp("© colaboradores de OpenStreetMap")}) Tj ET` : "";
        return fondo + `q 0.85 0.85 0.87 RG 0.6 w ${x0} ${y0.toFixed(1)} ${w} ${h} re S Q\n`
          + (d.huecos || []).map(g => `q 0.5 0.5 0.52 RG 1.2 w [3 3] 0 d ${P(g[0])} m ${P(g[1])} l S Q\n`).join("")
          // v273 (Lorena: «que se vea el mapa bien»): ruta gruesa con borde blanco (se ve sobre las calles), salida y llegada
          // con letra (S, L) y descansos con número y su hora al lado
          + (d.trozos || []).filter(t => t.length > 1).map(t => { const c = t.map((p, i) => `${P(p)} ${i ? "l" : "m"}`).join(" ");
            return (d.fondo ? `q 1 1 1 RG 5.6 w 1 J 1 j ${c} S Q\n` : "") + `q 0.118 0.31 0.612 RG ${d.fondo ? 3.2 : 1.8} w 1 J 1 j ${c} S Q`; }).join("\n")
          + (d.sueltos || []).map(p => `\nq 0.118 0.31 0.612 rg ${(x0 + p[0] - 2.2).toFixed(2)} ${(y0 + p[1] - 2.2).toFixed(2)} 4.4 4.4 re f Q`).join("")
          + (d.marcas || []).map(m => { const t = m.tam || 7, cx = x0 + m.p[0], cy = y0 + m.p[1];
            if (!m.letra) return `\nq ${rgb(m.color)} rg ${(cx - t / 2).toFixed(2)} ${(cy - t / 2).toFixed(2)} ${t} ${t} re f Q`;
            const rr = t / 2, k = rr * 0.5523, f = (v) => v.toFixed(2), tl = t * 0.62, aw = ancho(m.letra, tl, true);
            const circ = `${f(cx + rr)} ${f(cy)} m ${f(cx + rr)} ${f(cy + k)} ${f(cx + k)} ${f(cy + rr)} ${f(cx)} ${f(cy + rr)} c ${f(cx - k)} ${f(cy + rr)} ${f(cx - rr)} ${f(cy + k)} ${f(cx - rr)} ${f(cy)} c ${f(cx - rr)} ${f(cy - k)} ${f(cx - k)} ${f(cy - rr)} ${f(cx)} ${f(cy - rr)} c ${f(cx + k)} ${f(cy - rr)} ${f(cx + rr)} ${f(cy - k)} ${f(cx + rr)} ${f(cy)} c`;
            let o = `\nq ${rgb(m.color)} rg 1 1 1 RG 1.4 w ${circ} B Q BT /F2 ${f(tl)} Tf 1 1 1 rg ${f(cx - aw / 2)} ${f(cy - tl * 0.36)} Td (${cp(m.letra)}) Tj ET`;
            if (m.rotulo) { const tr = 7.5, rw = ancho(m.rotulo, tr, true) + 4; o += `\nq 1 1 1 rg ${f(cx + rr + 1)} ${f(cy - 5)} ${f(rw)} 10 re f Q BT /F2 ${tr} Tf ${rgb(m.color)} rg ${f(cx + rr + 3)} ${f(cy - 2.6)} Td (${cp(m.rotulo)}) Tj ET`; }
            return o; }).join("") + atrib;
      }
      if (r.banda) return `q ${rgb(r.color)} rg ${40 + r.x} ${(r.y - r.tam * 0.55).toFixed(1)} ${ANCHO - r.x} ${(r.tam * 2).toFixed(1)} re f Q BT /F2 ${r.tam} Tf 1 1 1 rg ${50 + r.x} ${(r.y + r.tam * 0.1).toFixed(1)} Td (${cp(r.banda)}) Tj ET`;
      const [t, tam, neg, x, color, yy] = r; return t ? `BT /${neg ? "F2" : "F1"} ${tam} Tf ${rgb(color)} rg ${40 + x} ${yy.toFixed(1)} Td (${cp(t)}) Tj ET` : "";
    }).filter(Boolean).join("\n")
      + `\nBT /F1 8 Tf 0.42 0.42 0.42 rg 40 30 Td (${cp(numPag(i + 1))}) Tj ET`;
    const xo = (logo ? ["/Im1 5 0 R"] : []).concat(usa);
    objs[n] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xo.length ? " /XObject << " + xo.join(" ") + " >>" : ""} >> /Contents ${n + 1} 0 R >>`;
    objs[n + 1] = `<< /Length ${cont.length} >>\nstream\n${cont}\nendstream`;
    pag.push(`${n} 0 R`);
  });
  // Fotos: cada una en su página (vertical u horizontal según la foto), con un título pequeño arriba y el número abajo
  fotos.forEach((f, j) => {
    const n = base + paginas.length * 2 + j * 3, ap = f.w > f.h, W = ap ? 842 : 595, H = ap ? 595 : 842, M = 18, ARR = f.titulo ? 22 : 0;
    const k = Math.min((W - 2 * M) / f.w, (H - 2 * M - ARR - 14) / f.h), w = f.w * k, h = f.h * k, x = (W - w) / 2, y = 26 + (H - 26 - ARR - h) / 2;
    const cont = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im2 Do Q`
      + (f.titulo ? `\nBT /F2 11 Tf 0.671 0.063 0.071 rg ${M} ${H - M - 10} Td (${cp(f.titulo)}) Tj ET` : "")
      + `\nBT /F1 8 Tf 0 0 0 rg ${M} 12 Td (${cp(numPag(paginas.length + j + 1))}) Tj ET`;
    objs[n] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Im2 ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`;
    objs[n + 1] = `<< /Length ${cont.length} >>\nstream\n${cont}\nendstream`;
    objs[n + 2] = `<< /Type /XObject /Subtype /Image /Width ${f.w} /Height ${f.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${f.jpeg.length} >>\nstream\n${f.jpeg}\nendstream`;
    pag.push(`${n} 0 R`);
  });
  mapas.forEach((f, j) => { objs[mapaObj(j)] = `<< /Type /XObject /Subtype /Image /Width ${f.w} /Height ${f.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${f.jpeg.length} >>\nstream\n${f.jpeg}\nendstream`; });
  objs[2] = `<< /Type /Pages /Kids [${pag.join(" ")}] /Count ${pag.length} >>`;
  letraObjs();
  let out = "%PDF-1.4\n%\xe2\xe3\xcf\xd3\n" + (marca ? marca + "\n" : "");
  const pos = [];
  for (let i = 1; i < objs.length; i++) { pos[i] = out.length; out += `${i} 0 obj\n${objs[i]}\nendobj\n`; }
  const xref = out.length;
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n` + pos.slice(1).map(p => String(p).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new Blob([Uint8Array.from(out, ch => ch.charCodeAt(0) & 255)], { type: "application/pdf" });
};
// v244: la letra del PDF (fuentes/pdf, ~21 KB cada una; se guarda en el móvil con el service worker). Se baja una vez y se
// lee aquí: de la tabla de la letra salen los anchos de cada código (1–26 = EXTRA de pdfSencillo, 32–255 = Windows-1252).
// Si no se puede (sin internet y sin copia), da null y el PDF sale con Helvetica y las letras raras cambiadas por la normal.
window.letraTTF = (bin) => {
  const u = Uint8Array.from(bin, c => c.charCodeAt(0) & 255), v = new DataView(u.buffer), tabla = {}, n = v.getUint16(4);
  for (let i = 0; i < n; i++) { const o = 12 + i * 16; tabla[String.fromCharCode(...u.subarray(o, o + 4))] = v.getUint32(o + 8); }
  const h = tabla.head, hh = tabla.hhea, em = v.getUint16(h + 18), k = (x) => Math.round(x * 1000 / em), nmet = v.getUint16(hh + 34);
  const adv = (g) => v.getUint16(tabla.hmtx + 4 * Math.min(g, nmet - 1));
  // cmap de Windows (3,1), formato 4
  const cm = tabla.cmap; let sub = 0; for (let i = 0; i < v.getUint16(cm + 2); i++) { const o = cm + 4 + i * 8; if (v.getUint16(o) === 3 && v.getUint16(o + 2) === 1) sub = cm + v.getUint32(o + 4); }
  const seg = v.getUint16(sub + 6) / 2, fin = sub + 14, ini = fin + seg * 2 + 2, del = ini + seg * 2, rng = del + seg * 2;
  const glifo = (c) => { for (let i = 0; i < seg; i++) { const e = v.getUint16(fin + i * 2); if (c > e) continue; const s = v.getUint16(ini + i * 2); if (c < s) return 0;
    const r = v.getUint16(rng + i * 2); if (!r) return (c + v.getInt16(del + i * 2)) & 0xffff; const g = v.getUint16(rng + i * 2 + r + (c - s) * 2); return g ? (g + v.getInt16(del + i * 2)) & 0xffff : 0; } return 0; };
  const EXTRA = "ăĂșȘțȚşŞţŢąĄćĆęĘłŁńŃśŚźŹżŻ", W = new TextDecoder("windows-1252"), anchos = new Array(256).fill(0);
  for (let c = 1; c < 256; c++) { const ch = c <= EXTRA.length ? EXTRA[c - 1] : c >= 32 ? W.decode(new Uint8Array([c])) : ""; const g = ch && glifo(ch.charCodeAt(0)); anchos[c] = g ? k(adv(g)) : 0; }
  return { bin, anchos, tiene: (ch) => glifo(ch.charCodeAt(0)) > 0, caja: [36, 38, 40, 42].map(o => k(v.getInt16(h + o))), sube: k(v.getInt16(hh + 4)), baja: k(v.getInt16(hh + 6)), alta: k(v.getInt16(hh + 4)) * 0.72 | 0 };
};
let letraPromesa = null;
window.letraPDF = () => letraPromesa || (letraPromesa = Promise.all(["regular", "bold"].map(n => fetch("fuentes/pdf/letra-pdf-" + n + ".ttf").then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
  .then(b => { const u = new Uint8Array(b); let t = ""; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return letraTTF(t); })))
  .then(([regular, bold]) => ({ regular, bold })).catch(() => { letraPromesa = null; return null; }));
// Lee los datos guardados en la «marca» de un PDF hecho con pdfSencillo (o un .json antiguo)
window.leePDFSencillo = (txt, marca) => {
  if (!txt.startsWith("%PDF")) return JSON.parse(txt);
  const i = txt.indexOf(marca); if (i < 0) throw 0;
  return JSON.parse(decodeURIComponent(escape(atob(txt.slice(i + marca.length, txt.indexOf("\n", i)).trim()))));
};

// Solo enlaces web, email o teléfono (nunca «javascript:» ni otros esquemas)
window.urlSegura = (u) => { u = String(u || "").trim(); return /^(https?:\/\/|mailto:|tel:)/i.test(u) ? u : "#"; };

// ---------- Buscar perdonando faltas (v52) ----------
// «bacasiones» encuentra «vacaciones», «nomina» encuentra «nómina», «asanblea» encuentra «asamblea».
// Primero se busca tal cual; si no, por cómo suena (b/v, c/z/s, ll/y, h muda, g/j…) y con una o dos letras de diferencia.
window.fonetico = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/ch/g, "7").replace(/ll/g, "y").replace(/qu/g, "k").replace(/c([ei])/g, "s$1").replace(/z/g, "s").replace(/c/g, "k")
  .replace(/g([ei])/g, "j$1").replace(/[vw]/g, "b").replace(/h/g, "").replace(/x/g, "ks").replace(/7/g, "ch").replace(/m([bp])/g, "n$1").replace(/(.)\1+/g, "$1");
const distancia = (a, b, max) => { // letras de diferencia (Levenshtein), parando en cuanto pasa de «max»
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let menor = i;
    for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); menor = Math.min(menor, cur[j]); }
    if (menor > max) return max + 1; prev = cur;
  }
  return prev[b.length];
};
const CACHE_FON = new Map();
window.coincide = (texto, q) => {
  const sin = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const Q = sin(q).trim(); if (!Q) return true;
  const T = sin(texto); if (T.includes(Q)) return true;
  let f = CACHE_FON.get(T);
  if (!f) { const tf = fonetico(T); f = { tf, palabras: [...new Set(tf.split(/[^a-z0-9ñ]+/).filter(p => p.length > 2))] }; if (CACHE_FON.size > 3000) CACHE_FON.clear(); CACHE_FON.set(T, f); }
  return fonetico(Q).split(/[^a-z0-9ñ]+/).filter(Boolean).every(w => {
    if (f.tf.includes(w)) return true;
    if (w.length < 4 || !/[a-z]/.test(w)) return false;
    const max = w.length >= 7 ? 2 : 1;
    return f.palabras.some(p => distancia(w, p, max) <= max || (p.length > w.length && distancia(w, p.slice(0, w.length), max) <= max));
  });
};

// Ventanas (.modal-velo), en la web y en el panel: el foco entra en la ventana (el lector de pantalla lee su título),
// Tab no se sale de ella, Escape la cierra como «Cancelar» y, al cerrarse, el foco vuelve a donde estaba.
(function () {
  let n = 0;
  const FOCO = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
  const ultima = () => { const vs = document.querySelectorAll(".modal-velo"); return vs[vs.length - 1] || null; };
  // Último sitio con foco fuera de las ventanas: algunas ventanas meten el foco dentro antes de que se vean aquí
  let ultimoFuera = null;
  document.addEventListener("focusin", (e) => { if (e.target instanceof Element && !e.target.closest(".modal-velo")) ultimoFuera = e.target; }, true);
  const preparar = (v) => {
    const m = v.querySelector("[role=dialog], .modal"); if (!m) return;
    const act = document.activeElement;
    v._antes = act && act !== document.body && !act.closest?.(".modal-velo") ? act : ultimoFuera;
    m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true");
    const h = m.querySelector("h2, h3");
    if (h && !m.hasAttribute("aria-labelledby")) { h.id = h.id || "ventana-tit-" + (++n); m.setAttribute("aria-labelledby", h.id); }
    if (!m.hasAttribute("tabindex")) m.setAttribute("tabindex", "-1");
    requestAnimationFrame(() => { if (v.isConnected && !m.contains(document.activeElement)) m.focus({ preventScroll: true }); });
  };
  new MutationObserver((ms) => ms.forEach(r => {
    r.addedNodes.forEach(el => { if (el.nodeType === 1 && el.classList.contains("modal-velo")) preparar(el); });
    r.removedNodes.forEach(el => {
      if (el.nodeType !== 1 || !el.classList.contains("modal-velo")) return;
      const a = el._antes, act = document.activeElement;
      if (a && a.isConnected && !ultima() && (!act || act === document.body || !act.isConnected)) a.focus({ preventScroll: true });
    });
  })).observe(document.body, { childList: true });
  document.addEventListener("keydown", (e) => {
    const v = ultima(); if (!v) return;
    if (e.key === "Escape") {
      const no = v.querySelector("[data-no], [data-r='no'], [data-r='volver'], [data-cerrar]");
      if (no) no.click(); else v.click(); // tocar fuera de la ventana también la cierra
      e.preventDefault(); e.stopPropagation();
    } else if (e.key === "Tab") {
      const fs = [...v.querySelectorAll(FOCO)].filter(x => x.offsetParent !== null); if (!fs.length) return e.preventDefault();
      const i = fs.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); fs[fs.length - 1].focus(); }
      else if (!e.shiftKey && (i === -1 || i === fs.length - 1)) { e.preventDefault(); fs[0].focus(); }
    }
  }, true);
})();

// Versión nueva: cuando el service worker nuevo toma el control (se publicó otra versión), se avisa con una banda
// «Actualizar». Sin esto, la app instalada que se reanuda (Android la deja abierta en segundo plano) seguía enseñando
// la versión vieja. Al volver a la app se pregunta si hay versión nueva.
// v259 (lo pidió Lorena: el móvil del padre se quedaba en la versión vieja sin avisar): mientras se baja la versión nueva
// sale «Bajando la versión nueva… no cierres la app» con cuántos archivos lleva; si la página va por detrás del
// service worker (se abrió una copia vieja), sale «Actualizar» aunque el cambio fuera antes; y en «Aa», «Buscar versión nueva».
(function () {
  if (!("serviceWorker" in navigator)) return;
  const SW = navigator.serviceWorker, num = (v) => +String(v || "").replace(/[^0-9]/g, "") || 0;
  const habia = !!SW.controller; // la primera vez que se instala no hay que avisar de nada
  function banda(texto, actualizar) {
    let b = document.getElementById("banda-version");
    if (!b) { b = document.createElement("div"); b.id = "banda-version"; b.className = "banda-version"; b.setAttribute("role", "status"); document.body.appendChild(b); }
    if (b.dataset.lista && !actualizar) return; // si ya pide «Actualizar», no se vuelve a «Bajando…»
    b.innerHTML = `<span></span>${actualizar ? `<button type="button" class="btn">Actualizar</button>` : ""}`;
    b.querySelector("span").textContent = texto;
    if (actualizar) { b.dataset.lista = "1"; b.querySelector("button").addEventListener("click", () => location.reload()); }
  }
  const listo = () => banda("Hay una versión nueva.", true);
  // Mientras se instala: pregunta al service worker nuevo cuánto lleva
  let siguiendo = null;
  function sigue(r) {
    if (siguiendo || !habia) return;
    const paso = () => {
      const w = r.installing;
      if (!w) { clearInterval(siguiendo); siguiendo = null; return; }
      w.postMessage({ tipo: "progreso" });
    };
    banda("Bajando la versión nueva… No cierres la app.");
    siguiendo = setInterval(paso, 1500); paso();
  }
  SW.addEventListener("message", (e) => {
    const d = e.data || {};
    if (d.tipo === "progreso" && d.total && !document.querySelector("#banda-version[data-lista]")) banda(`Bajando la versión nueva (${+d.hay} de ${+d.total})… No cierres la app.`);
  });
  // La página va por detrás del service worker activo: se abrió una copia vieja
  function porDetras(r) {
    const a = r && r.active; if (!a || !habia) return;
    const oye = (e) => { if (!e.data || e.data.tipo !== "estado") return; SW.removeEventListener("message", oye); if (num(e.data.version) > num(window.VERSION_WEB)) listo(); };
    SW.addEventListener("message", oye); setTimeout(() => SW.removeEventListener("message", oye), 5000);
    a.postMessage({ tipo: "estado" });
  }
  const comprobar = () => SW.getRegistration().then(r => {
    if (!r) return null;
    if (r.installing) sigue(r);
    return r.update().then(() => { if (r.installing) sigue(r); porDetras(r); return r; }).catch(() => { porDetras(r); return r; });
  }).catch(() => null);
  window.buscarVersion = comprobar;
  SW.getRegistration().then(r => { if (r) r.addEventListener("updatefound", () => sigue(r)); }).catch(() => {});
  document.addEventListener("visibilitychange", () => { if (!document.hidden) comprobar(); });
  SW.ready.then(r => porDetras(r)).catch(() => {});
  SW.addEventListener("controllerchange", () => {
    if (!habia) return;
    clearInterval(siguiendo); siguiendo = null; listo();
  });
})();

// v95: botón «Ir» de las guías rápidas: baja hasta el sitio y lo resalta un momento (espera a que se pinte si tarda)
window.irAGuia = (sel) => {
  let n = 0;
  document.querySelectorAll(".guia-destaca").forEach(x => x.classList.remove("guia-destaca"));
  const busca = () => {
    const el = typeof sel === "function" ? sel() : document.querySelector(sel);
    if (!el || !el.offsetParent) { if (n++ < 20) setTimeout(busca, 100); return; }
    el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    document.querySelectorAll(".guia-destaca").forEach(x => x.classList.remove("guia-destaca")); void el.offsetWidth; el.classList.add("guia-destaca");
    clearTimeout(irAGuia.t); irAGuia.t = setTimeout(() => el.classList.remove("guia-destaca"), 2600);
  };
  setTimeout(busca, 60);
};
// tx = { ir, irA(t) }: los textos del botón, ya traducidos por cada sección (tienen que estar escritos como T("…") en su archivo para que se traduzcan)
window.guiaPasosHTML = (pasos, tx) => `<ol class="desc-guia-pasos">${pasos.map(([t, d, ir], i) => `<li><b>${esc(t)}</b><span>${esc(d)}</span>${ir ? `<button type="button" class="guia-ir" data-guia-ir="${i}" aria-label="${esc(tx.irA(t))}">${esc(tx.ir)}<svg class="icono p" aria-hidden="true"><use href="#i-der"/></svg></button>` : ""}</li>`).join("")}</ol>`;
