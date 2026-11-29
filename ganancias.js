// ===== «Mis incentivos»: lo que gana el conductor cada día, semana y mes (Zona Conductores, v81) =====
// Los importes (salario, dietas, suplementos, pluses) los pone el padre en el panel (tabla tarifas_conductor, página
// «Importes conductores»). Cada concepto tiene una unidad que dice cómo se apunta:
//   mes → fijo al mes (salario, plus fijo); dia/noche/finde → casilla (sí o no ese día); vez → contador; hora/km/minuto → número.
// sin_pagar = las primeras N de cada día no se pagan (p. ej. la primera carga). max_mes = como mucho N al mes (fin de semana x2).
// Lo apuntado se guarda SOLO en este móvil (localStorage «ccoo-ganancias»): no va a ningún servidor.
// v83: cada conductor puede poner su propio importe de cualquier concepto (DATOS.precio, «Lo que cobras tú»): cada uno cobra
// distinto (antigüedad, horas sindicales…). Los conceptos que quita en Ajustes no cuentan. La nómina del mes suma el salario,
// los fijos y lo que se paga «Mensual» (nocturnidad, ADR; festivo y las horas sindicales son semanales desde la v88). Descargar en PDF por semanas o días
// elegidos en un calendario.
(function () {
  const CLAVE = "ccoo-ganancias", CACHE_TARIFAS = "ccoo-tarifas";
  const DEF = () => ({ dias: {}, libres: {}, salario: "", precio: {}, oculto: {}, fijo: {}, tab: "dia", dia: "", semana: "", mes: "", inicio: "" });
  const lee = () => { try { const d = JSON.parse(localStorage.getItem(CLAVE) || "null"); if (d && typeof d.dias === "object") { const x = { ...DEF(), ...d }; if (!x.precio || typeof x.precio !== "object") x.precio = {}; if (!x.libres || typeof x.libres !== "object") x.libres = {}; return x; } } catch (_) {} return DEF(); };
  let DATOS = lee();
  // v167: con datosMovil (config.js) una ventana vieja de la app ya no pisa lo guardado en otra
  const lleno = (o) => !!o && typeof o === "object" && Object.keys(o).length > 0;
  const MOVIL = datosMovil(CLAVE, { vista: "v-ganancias", nombre: "Mis incentivos",
    vacio: (d) => !d || (!lleno(d.dias) && !lleno(d.libres) && !d.salario && !lleno(d.precio)),
    recarga: () => { DATOS = lee(); if ($("v-ganancias")?.classList.contains("activa")) pinta(); },
    aviso: (t, bien) => msg(T(t), !bien) });
  const guarda = () => {
    try { MOVIL.guarda(DATOS); } catch (_) { msg(T("No se ha podido guardar en este móvil (¿modo incógnito?). Haz una copia."), true); }
  };
  const msg = (t, mal) => { const m = $("gan-msg"); if (m) { m.textContent = t; m.className = "msg " + (mal ? "err" : "ok"); } };
  let TARIFAS = (() => { try { return JSON.parse(localStorage.getItem(CACHE_TARIFAS) || "[]"); } catch (_) { return []; } })();
  // v241 (lo pidió Lorena: «que vaya sin internet»): la fecha en que se bajaron los importes (ccoo-tarifas-fecha, aaaa-mm-dd)
  // y cómo fue la última vez: "cargando" | "ok" | "sinred". Sin red se calcula con los guardados y se dice de qué día son.
  let TAR_FECHA = (() => { try { return localStorage.getItem(CACHE_TARIFAS + "-fecha") || ""; } catch (_) { return ""; } })();
  let TAR_ESTADO = "cargando";

  // ---------- Idioma (como «Mis descansos») ----------
  // Textos con T("...") literal: la función «traducir» (modo textos, grupo ganancias) los saca de este archivo publicado
  // y añade los nombres de los conceptos de la tabla. Nada de texto de fuera.
  const LOCALES = { ca: "ca-ES", en: "en-GB", ro: "ro-RO", ar: "ar-u-nu-latn", fr: "fr-FR", pt: "pt-PT", de: "de-DE", pl: "pl-PL", sr: "sr-Cyrl-RS" };
  let MAPA = {}, LOC = "es-ES";
  const T = (s, v) => (MAPA[s] || s).replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m);
  const TH = (s, v) => esc(T(s, v)).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  const TD = (s) => MAPA[s] || s; // textos de la tabla (los pone el panel)
  const FIJOS = () => ({
    titulo: T("Mis incentivos"),
    intro: T("Apunta lo que haces cada día y te calculo lo que ganas: dietas, suplementos y pluses, por día, por semana y por mes. Se guarda solo en este móvil."),
    guiatit: T("Cómo se usa (guía rápida)"),
    tabdia: T("Día"), tabsemana: T("Semana"), tabmes: T("Mes"), tabkm: T("Km"), tabajustes: T("Ajustes"),
    copia: T("Copia de todo (PDF)"), recupera: T("Recuperar una copia"), borrar: T("Borrar todo"),
    ayudacopia: T("Guarda una copia de vez en cuando (y antes de cambiar de móvil): si se borran los datos del navegador, se pierde lo apuntado."),
    oficial: T("Orientativo y en bruto (antes de impuestos y descuentos). Los importes los pone la sección sindical según la tabla de la empresa. Manda tu nómina: si no cuadra, pregunta a un delegado."),
  });
  // v95: cada paso lleva su botón «Ir» (pestaña y sitio al que lleva)
  const GUIA = () => [
    [T("Cada día"), T("En «Día», marca lo que has hecho: dieta completa o partes (dormir, desayuno, comida, cena), noche fuera, cargas… El total sale arriba y se guarda solo. Los kilómetros van aparte, en «Km»."), { tab: "dia", sel: "#gan-dia .gan-total" }],
    [T("Día libre"), T("Si un día no has trabajado, en «Día» pulsa «Marcar este día como libre». En «Semana» saldrá «Libre» en vez de «Sin apuntar», y en el PDF de la semana."), { tab: "dia", sel: "#gan-libre" }],
    [T("Otro día"), T("Cambia de día con las flechas o tocando la fecha. «Copiar el día anterior» rellena lo mismo que el último día apuntado."), { tab: "dia", sel: "#gan-dia .gan-nav" }],
    [T("El ADR"), T("En «Día», el ADR se apunta en horas y minutos: las horas arriba y los minutos abajo. Ves el precio por hora y por minuto, y va en el cobro semanal. La nocturnidad también se apunta en horas y minutos."), { tab: "dia", sel: () => document.querySelector("#gan-dia [data-en=minuto]")?.closest(".gan-fila") }],
    [T("Cobro semanal y nómina"), T("Lo que la empresa paga por semanas (dietas, suplementos, cargas, festivos, ADR por minuto, horas sindicales) sale como «Cobro semanal». Lo que va con el salario a fin de mes (nocturnidad, ADR fijo) sale como «En la nómina». Es la columna «Periodicidad pago» de la tabla de la empresa."), { tab: "mes", sel: "#gan-mes .gan-cifras" }],
    [T("La semana y el mes"), T("Arriba del todo ves siempre lo de hoy, lo de esta semana y lo del mes: toca una cifra para ir a esa vista. En «Semana» va cada día con la semana del año (la 44, la 45…) y puedes ir a una escribiendo su número. En «Mes», el total con el salario y lo que se cobra con la nómina, semana por semana."), { sel: "#gan-tira" }],
    [T("La hoja de trabajo"), T("En «Semana», abajo, haz una foto a la hoja de papel de esa semana (o elígela de la galería). Se guarda en este móvil con esa semana y la puedes bajar en PDF A4 para imprimirla. Cada semana tiene la suya."), { tab: "semana", sel: "#gan-hoja .botones" }],
    [T("Lo que cobras tú"), T("En «Ajustes», pon tu salario y lo que cobras tú de cada cosa (por ejemplo, el precio de tus horas sindicales). Si lo dejas vacío, se usa el de la tabla."), { tab: "ajustes", sel: "#gan-ajustes .gan-precios" }],
    [T("Descargar y enviar"), T("En «Semana» y en «Mes» hay un botón para descargar el PDF y otro para enviarlo por WhatsApp a un delegado si algo no cuadra. El PDF de la semana lleva detrás la hoja de trabajo y te pregunta dónde guardarlo. En «Ajustes», elige en el calendario las semanas o los días que quieras."), { tab: "ajustes", sel: "#gan-descarga" }],
    [T("Copia de seguridad"), T("Lo apuntado se guarda solo en este móvil. En «Ajustes», «Copia de todo (PDF)» lo guarda y «Recuperar una copia» lo vuelve a poner (por ejemplo, en un móvil nuevo). Las fotos de la hoja no van en la copia: descárgalas en PDF."), { tab: "ajustes", sel: "#gan-copia" }],
  ];
  function pintaFijos() {
    const f = FIJOS(), v = $("v-ganancias"), idi = miIdioma();
    v.querySelectorAll("[data-gt]").forEach(el => { const t = f[el.dataset.gt]; if (t) el.textContent = t; });
    const pasos = GUIA(), guia = $("gan-guia-cuerpo");
    guia.innerHTML = guiaPasosHTML(pasos, { ir: T("Ir"), irA: (t) => T("Ir a: {t}", { t }) });
    guia.querySelectorAll("[data-guia-ir]").forEach(b => b.onclick = () => { const d = pasos[+b.dataset.guiaIr][2]; if (d.tab) { DATOS.tab = d.tab; guarda(); pinta(); } irAGuia(d.sel); });
    v.setAttribute("dir", idi === "ar" ? "rtl" : "ltr"); v.setAttribute("lang", idi || "es");
    const sel = $("gan-idioma");
    if (!sel.options.length) sel.innerHTML = `<option value="">Español</option>` + Object.entries(IDIOMAS).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join("");
    sel.value = idi;
  }
  // La caché depende también de los nombres de la tabla: si el panel los cambia, se vuelve a traducir
  // v247 (lo eligió Lorena): traducciones fijas que mandan sobre la automática. «Plaça» es la plaza de aparcamiento
  // (se pinta con la señal de la P) y la traducción automática decía «Piață» (plaza de pueblo, mercado)
  const FIJAS = { ro: { "Plaça": "Loc de parcare" } };
  const fija = (idi, m) => ({ ...m, ...(FIJAS[idi] || {}) });
  const firmaTabla = () => TARIFAS.map(t => t.grupo + "|" + t.concepto + "|" + t.nota).join("\n");
  async function cargaIdioma() {
    const idi = miIdioma(), m = $("gan-idioma-msg");
    LOC = LOCALES[idi] || "es-ES"; m.textContent = ""; m.className = "msg";
    if (!idi) { MAPA = {}; return; }
    const CACHE = "ccoo-textos-ganancias", firma = firmaTabla();
    try { const c = JSON.parse(localStorage.getItem(CACHE) || "null"); if (c && c.idioma === idi && c.v === VERSION_WEB && c.f === firma && Date.now() - c.t < 86400000) { MAPA = fija(idi, c.mapa); return; } } catch (_) {}
    m.textContent = "…";
    try {
      const { data, error } = await sb.functions.invoke("traducir", { body: { modo: "textos", grupo: "ganancias", idioma: idi } });
      if (error || !data?.textos) throw 0;
      if (miIdioma() !== idi) return;
      MAPA = fija(idi, data.textos); m.textContent = "";
      try { localStorage.setItem(CACHE, JSON.stringify({ idioma: idi, v: VERSION_WEB, f: firma, t: Date.now(), mapa: MAPA })); } catch (_) {}
    } catch (_) { MAPA = {}; LOC = "es-ES"; m.textContent = "La traducción no está disponible ahora mismo. Prueba más tarde."; m.className = "msg err"; }
  }

  // ---------- Importes de la tabla ----------
  async function cargaTarifas() {
    try {
      const { data, error } = await sb.from("tarifas_conductor").select("*").order("orden").order("id");
      if (error || !Array.isArray(data)) { TAR_ESTADO = "sinred"; return; }
      TARIFAS = data.filter(t => t.visible !== false).map(t => ({ id: t.id, grupo: t.grupo || "", concepto: t.concepto, importe: +t.importe || 0, unidad: t.unidad, pago: t.pago, sin_pagar: +t.sin_pagar || 0, max_mes: +t.max_mes > 0 ? +t.max_mes : null, /* 0 o vacío = sin tope */ nota: t.nota || "", nuevo: +t.importe_nuevo > 0 ? +t.importe_nuevo : null, desde: /^\d{4}-\d\d-\d\d$/.test(t.desde || "") ? t.desde : null }));
      TAR_ESTADO = "ok"; TAR_FECHA = hoy();
      try { localStorage.setItem(CACHE_TARIFAS, JSON.stringify(TARIFAS)); localStorage.setItem(CACHE_TARIFAS + "-fecha", TAR_FECHA); } catch (_) {}
    } catch (_) { TAR_ESTADO = "sinred"; /* sin conexión: los de la última vez */ }
  }
  // Aviso discreto arriba cuando no se han podido poner al día los importes
  function notaTarifas() {
    if (TAR_ESTADO !== "sinred" || !TARIFAS.length) return "";
    const f = /^\d{4}-\d\d-\d\d$/.test(TAR_FECHA) ? new Date(TAR_FECHA + "T12:00:00").toLocaleDateString(LOC, { day: "numeric", month: "long", year: "numeric" }) : "";
    const t = f ? T("Sin conexión: importes del {f}. Se calcula con ellos y se ponen al día solos cuando vuelva internet.", { f }) : T("Sin conexión: importes de la última vez que entraste con internet. Se ponen al día solos cuando vuelva.");
    return `<p class="gan-sinred" role="status">${icono("alerta", "p")}<span>${esc(t)}</span></p>`;
  }
  const CASILLA = ["dia", "noche", "finde"], NUMERO = ["hora", "km", "minuto"];
  const UNIDAD = () => ({ mes: T("al mes"), dia: T("por día"), noche: T("por noche"), finde: T("por fin de semana"), vez: T("cada una"), hora: T("por hora"), km: T("por km"), minuto: T("por minuto") });
  // v105 (lo pidió el padre): la nocturnidad (por hora) también se apunta en horas y minutos; se guarda en horas
  const enHM = (t) => t.unidad === "hora" && /nocturn/i.test(t.concepto || "");
  const QUE = () => ({ hora: T("horas"), km: T("km"), minuto: T("minutos"), vez: T("veces") });
  const variables = () => TARIFAS.filter(t => t.unidad !== "mes");
  // v232 (lo pidió Lorena, 28/11/2026: «la empresa calcula los km aparte»): los conceptos «por km» van en su pestaña «Km»,
  // con su propia cuenta, y no se suman a «Mis incentivos» (Día, Semana, Mes, tira y PDF). Lo guardado no cambia de formato.
  const esKm = (t) => t.unidad === "km";
  const fijosMes = () => TARIFAS.filter(t => t.unidad === "mes");
  const salarioPropio = () => { const n = parseFloat(String(DATOS.salario || "").replace(",", ".")); return n > 0 ? n : null; };
  // ¿Cobra este fijo al mes? El primero (salario) sí por defecto; los demás (p. ej. plus ADR) solo si lo marca
  const cobraFijo = (t) => DATOS.fijo[t.id] ?? (t === fijosMes()[0]);
  // Importe de cada uno: el suyo si lo ha puesto en Ajustes; si no, el de la tabla (el salario antiguo de la v81 también vale)
  // v89: el precio de la tabla depende del día: desde «desde» vale el importe nuevo (la tabla de 2027 a partir del 1 de enero, por ejemplo);
  // los días de antes siguen con el de siempre. Sin día, el de hoy.
  const base = (t, f) => t.nuevo != null && t.desde && (f || hoy()) >= t.desde ? t.nuevo : t.importe;
  const imp = (t, f) => { const p = DATOS.precio[t.id]; if (typeof p === "number" && p >= 0) return p; if (t === fijosMes()[0] && salarioPropio()) return salarioPropio(); return base(t, f); };
  const esPropio = (t, f) => imp(t, f) !== base(t, f);
  const usa = (t) => !DATOS.oculto[t.id];

  // ---------- Fechas (días como «aaaa-mm-dd», hora local) ----------
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const deIso = (s) => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d, 12); };
  const suma = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); };
  const lunesDe = (s) => { const d = deIso(s); return suma(s, -((d.getDay() + 6) % 7)); };
  const hoy = () => iso(new Date());
  // Semana del año (ISO, la de los calendarios de pared y los tacógrafos): «Semana 44». Lo pidió el padre en la v84.
  const semDe = (s) => semanaISO(deIso(s));
  const semTxt = (s) => T("Semana {n}", { n: semDe(s).n });
  const nombreSem = (l) => { const w = semDe(l); return "semana-" + w.n + "-" + w.a; };
  const diasDe = (l) => Array.from({ length: 7 }, (_, i) => suma(l, i));
  const fDia = (s, larga) => deIso(s).toLocaleDateString(LOC, larga ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short", day: "numeric", month: "short" });
  const fMes = (m) => deIso(m + "-01").toLocaleDateString(LOC, { month: "long", year: "numeric" });
  const eur = (n) => (Math.round(n * 100) / 100).toLocaleString(LOC, { style: "currency", currency: "EUR" });
  const precio = (n) => n.toLocaleString(LOC, { minimumFractionDigits: 2, maximumFractionDigits: n < 1 ? 4 : 2 }) + " €"; // v86: 0,0081 € y no 0,00812196 €
  const num = (v) => { const n = parseFloat(String(v ?? "").replace(",", ".")); return Number.isFinite(n) && n > 0 ? n : 0; };

  // ---------- Cálculo ----------
  // Recorre todos los días en orden para aplicar los topes al mes (max_mes) y lo que no se paga cada día (sin_pagar).
  function calcula() {
    const res = {}, usados = {};
    Object.keys(DATOS.dias).sort().forEach(f => {
      const dia = DATOS.dias[f] || {}, mes = f.slice(0, 7), lineas = [];
      let total = 0, semanal = 0, mensual = 0;
      variables().filter(usa).filter(t => !esKm(t)).forEach(t => {
        const n = num(dia[t.id]); if (!n) return;
        let pagadas = Math.max(0, n - t.sin_pagar), tope = false;
        if (t.max_mes != null) { const k = mes + "|" + t.id, ya = usados[k] || 0, cabe = Math.max(0, t.max_mes - ya); if (pagadas > cabe) { pagadas = cabe; tope = true; } usados[k] = ya + pagadas; }
        const im = pagadas * imp(t, f);
        lineas.push({ t, n, pagadas, imp: im, tope }); total += im;
        if (t.pago === "Mensual") mensual += im; else semanal += im;
      });
      res[f] = { total, semanal, mensual, lineas };
    });
    return res;
  }
  // Suma de varios días, por concepto
  function resumen(c, dias) {
    const por = new Map(); let total = 0, semanal = 0, mensual = 0, apuntados = 0;
    dias.forEach(f => { const r = c[f]; if (!r || !r.lineas.length) return; apuntados++; total += r.total; semanal += r.semanal; mensual += r.mensual;
      r.lineas.forEach(l => { const p = por.get(l.t.id) || { t: l.t, n: 0, imp: 0, tope: false }; p.n += l.pagadas; p.imp += l.imp; p.tope ||= l.tope; por.set(l.t.id, p); }); });
    return { total, semanal, mensual, apuntados, por: [...por.values()] };
  }
  // Cuentas de un mes: la nómina (salario, fijos y lo que se paga «Mensual») y lo que se cobra cada semana
  function cuentasMes(c, m) {
    const [a, mm] = m.split("-").map(Number), n = new Date(a, mm, 0).getDate();
    const dias = Array.from({ length: n }, (_, i) => `${m}-${String(i + 1).padStart(2, "0")}`), r = resumen(c, dias);
    const fijos = fijosMes().filter(cobraFijo).map(t => ({ t, imp: imp(t, m + "-01") })), totalFijo = fijos.reduce((s, x) => s + x.imp, 0);
    return { r, fijos, totalFijo, nomina: totalFijo + r.mensual, semanal: r.semanal, total: totalFijo + r.total };
  }
  const hm = (n) => ({ h: Math.floor(n / 60), m: Math.round((n - Math.floor(n / 60) * 60) * 100) / 100 });
  const horasMin = (n) => { const { h, m } = hm(n); return h && m ? T("{h} h {m} min", { h, m: m.toLocaleString(LOC) }) : h ? T("{h} h", { h }) : T("{m} min", { m: m.toLocaleString(LOC) }); };
  const cantidadTxt = (t, n) => CASILLA.includes(t.unidad) ? (n === 1 ? "" : "× " + n) : t.unidad === "vez" ? "× " + n : t.unidad === "minuto" ? horasMin(n) : enHM(t) ? horasMin(n * 60) : n.toLocaleString(LOC, { maximumFractionDigits: 2 }) + " " + QUE()[t.unidad];
  // v96: nacional, internacional y GB-CG-MA tienen conceptos que se llaman igual (Dormir, Desayuno…): cada fila lleva su etiqueta (lo pidió el padre)
  const zonaTxt = (x) => /GB-CG-MA/i.test(x) ? "gb" : /internacional/i.test(x) ? "int" : /\bnacional/i.test(x) ? "nac" : "";
  // La zona sale del grupo («Dieta fraccionada internacional») o, en las dietas de un grupo sin zona («Dieta completa»), del nombre
  const zona = (t) => zonaTxt(t.grupo) || (/dieta/i.test(t.grupo + " " + t.concepto) ? zonaTxt(t.concepto) : "");
  const ZONA_TXT = () => ({ nac: T("Nacional"), int: T("Internacional"), gb: T("Reino Unido, Suiza y Marruecos") });
  // Etiqueta en cada fila, salvo si el grupo ya pinta la zona y el nombre también la dice («Dieta completa GB-CG-MA»)
  // v113 (lo pidió el padre: «se ven iguales y se puede confundir»): las dietas festivas llevan, junto a la zona, la etiqueta roja «Festivo» con un calendario;
  // la fila va en rojo suave y el grupo con el sello del calendario en la cabecera
  const esFest = (t) => /festiv/i.test(t.grupo + " " + t.concepto) && /dieta/i.test(t.grupo + " " + t.concepto);
  const zonaHTML = (t) => { const z = zona(t), f = esFest(t); if (!z || !(f || !(zonaTxt(t.grupo) && zonaTxt(t.concepto) === z))) return "";
    const zh = `<span class="gan-zona z-${z}">${z === "gb" ? `<span class="sr-only">${esc(ZONA_TXT()[z])}</span>` : esc(ZONA_TXT()[z])}</span>`;
    return f ? `<span class="gan-zonas">${zh}<span class="gan-fest-etq">${icono("calendario", "p")}${esc(T("Festivo"))}</span></span>` : zh; };
  const SELLO_FEST = `<span class="gan-fest-sello" aria-hidden="true">${icono("calendario")}</span>`; // GB-CG-MA: solo las tres banderas (el texto no cabe)
  // v109 (lo pidió el padre): la Plaça destaca como una plaza de aparcamiento (señal azul con la P y fila de asfalto con las rayas blancas)
  // v171 (petición n.º 36): «Km Catalunya»: km que se apuntan a 0 € para llevar la cuenta; no suman dinero. Salen de otro color
  // (la senyera) debajo de «Kilómetros», y en los totales de km se separan los pagados y los de Catalunya.
  const kmCat = (t) => t.unidad === "km" && /catalu/i.test(t.concepto || "");
  const nombreCat = () => TD((TARIFAS.find(kmCat) || {}).concepto || "Km Catalunya");
  const esPlaza = (t) => /^pla[cçz]a\b/i.test(t.concepto || "");
  const SENAL_P = '<span class="gan-p" aria-hidden="true">P</span>';
  const desglose = (r) => r.por.length ? `<ul class="gan-desglose">${r.por.map(p => `<li><span>${esc(TD(p.t.concepto))}${p.t.grupo && !p.t.concepto.includes(p.t.grupo) ? ` <small>· ${esc(TD(p.t.grupo))}</small>` : ""}${p.n && cantidadTxt(p.t, p.n) ? ` <small>${esc(cantidadTxt(p.t, p.n))}</small>` : ""}${p.tope ? ` <small class="gan-tope">${esc(p.n ? T("con tope al mes") : T("no suma: ya estaba el máximo del mes"))}</small>` : ""}</span><b>${esc(eur(p.imp))}</b></li>`).join("")}</ul>` : "";
  // v172 (petición n.º 37): en «Semana» la cifra grande es solo el cobro semanal; debajo «Cobro semanal» y, en azul, lo que va con la nómina (no se suma)
  const nominaAparte = (r) => r.mensual ? `<div class="gan-reparto"><p>${esc(T("Cobro semanal"))}: <b>${esc(eur(r.semanal))}</b></p><p class="gan-nomina-aparte">${esc(T("En la nómina de fin de mes"))}: <b>${esc(eur(r.mensual))}</b><small>${esc(T("No se suma aquí: este dinero lo verás en la nómina de final de mes, no en el cobro semanal."))}</small></p></div>` : "";

  // ---------- Pintar ----------
  // Las cifras que cambian dan un pequeño «salto» (clase gan-pulsa): se compara el texto de antes con el de después
  const antesDe = (sel) => [...document.querySelectorAll(sel)].map(e => e.textContent);
  const pulsa = (sel, antes) => { if (!antes.length) return; [...document.querySelectorAll(sel)].forEach((e, i) => { if (antes[i] !== undefined && antes[i] !== e.textContent) { e.classList.remove("gan-pulsa"); void e.offsetWidth; e.classList.add("gan-pulsa"); } }); };
  function pintaTira(c) {
    const caja = $("gan-tira"); if (!caja) return;
    const h = hoy(), l = lunesDe(h), m = h.slice(0, 7), w = semDe(h), rs = resumen(c, diasDe(l)), k = cuentasMes(c, m), TAB = DATOS.tab || "dia";
    const antes = antesDe("#gan-tira b");
    const celda = (tab, et, v, extra) => `<button type="button" data-tira="${tab}" class="${TAB === tab ? "activa" : ""}" aria-current="${TAB === tab ? "true" : "false"}"><span>${esc(et)}</span><b>${esc(eur(v))}</b>${extra ? `<small>${esc(extra)}</small>` : ""}</button>`;
    caja.innerHTML = celda("dia", T("Hoy"), c[h]?.semanal || 0, fDia(h)) + celda("semana", T("Semana {n}", { n: w.n }), rs.semanal, T("incentivos")) + celda("mes", fMes(m).replace(/ de \d{4}$| \d{4}$/, ""), k.semanal, T("incentivos"));
    pulsa("#gan-tira b", antes);
    caja.querySelectorAll("[data-tira]").forEach(b => b.onclick = () => { DATOS.tab = b.dataset.tira; DATOS.dia = h; DATOS.semana = ""; DATOS.mes = ""; guarda(); pinta(); });
  }
  function pinta() {
    const v = $("v-ganancias"); if (!v) return;
    const TAB = DATOS.tab || "dia";
    v.querySelectorAll("[data-gtab]").forEach(b => { const on = b.dataset.gtab === TAB; b.classList.toggle("activa", on); b.setAttribute("aria-selected", String(on)); });
    v.querySelectorAll("[data-gpanel]").forEach(p => { p.hidden = p.dataset.gpanel !== TAB; });
    const inst = typeof INSTALADA === "function" && INSTALADA();
    $("gan-app").innerHTML = `<details class="desc-mini"><summary>${icono(inst ? "alerta" : "movil", "p")}<span>${esc(inst ? T("Para no perder lo apuntado") : T("Instala la app para no perder lo apuntado"))}</span></summary><div><p>${esc(T("Se guarda solo en este móvil (no en internet). Se pierde si borras los datos de la app o del navegador, si usas una pestaña de incógnito o si cambias de móvil. Guarda de vez en cuando la copia en PDF (en «Ajustes»)."))}</p>${inst ? "" : `<button class="btn" id="gan-instalar">${icono("descargar", "p")}${esc(T("Instalar la app"))}</button>`}</div></details>`;
    if ($("gan-instalar")) $("gan-instalar").onclick = () => instalar();
    // v151: vacío → cuadro para recuperar lo de la app antigua; con datos → «Guardar mi copia ahora» si hace 7 días o más
    if (typeof cajaRecuperar === "function") {
      const vacio = !Object.keys(DATOS.dias).length, paso3 = T("Entra en «Mis incentivos» > «Ajustes» y toca «Copia de todo (PDF)».");
      $("gan-app").insertAdjacentHTML("afterbegin", vacio ? cajaRecuperar({ entrada: "gan-recupera", paso3, arriba: true, clave: "ganancias", T }) : botonCopiaAhora({ copia: "gan-copia", T }));
      const aj = $("gan-recupera-aj"); if (aj) { const ab = !!aj.querySelector("details")?.open; aj.innerHTML = cajaRecuperar({ entrada: "gan-recupera", paso3, T }) + (vacio ? "" : botonCopiaAhora({ copia: "gan-copia", T, siempre: true })); if (ab) aj.querySelector("details").open = true; }
    }
    $("gan-app").insertAdjacentHTML("afterbegin", notaTarifas());
    if (!TARIFAS.length) {
      // v241: si no hay importes guardados y no hay internet, decirlo claro (antes se quedaba en «Cargando…» y no calculaba nada)
      const sin = TAR_ESTADO === "sinred";
      const t = sin ? T("Este móvil aún no tiene los importes guardados y ahora no hay internet, así que todavía no puedo calcular. Abre «Mis incentivos» una vez con internet: se guardan en el móvil y desde entonces funciona sin conexión.") : T("Cargando los importes…");
      ["gan-dia", "gan-semana", "gan-mes", "gan-km"].forEach(id => $(id).innerHTML = `<p class="${sin ? "gan-sinimportes" : "desc-vacio"}">${esc(t)}</p>`); $("gan-tira").innerHTML = ""; pintaAjustes(); return;
    }
    const c = calcula();
    pintaTira(c);
    if (TAB === "dia") pintaDia(c);
    if (TAB === "semana") pintaSemana(c);
    if (TAB === "mes") pintaMes(c);
    if (TAB === "km") pintaKm();
    if (TAB === "ajustes") pintaAjustes();
  }

  // v155–v156 (petición 25 del padre, opción C): cuadro plegable «Cuándo se cobra cada parte de la dieta internacional» arriba del Día,
  // con la tabla de horarios y la regla del festivo. Si el padre escribe el texto en el panel (Textos → «Horarios de la dieta»,
  // paginas.horarios_dieta), sale ese en lugar de la tabla. En la v156 el padre pidió quitar el ayudante «¿Qué me toca?».
  let horAbierto = false;
  const HORARIOS = () => [
    [T("Dormir"), T("Sales antes de las 4:00 o llegas a partir de las 00:01.")],
    [T("Desayuno"), T("Sales antes de las 10:00 y llegas a partir de las 4:00. Si llegas antes de las 4:00 y cierras la jornada, no toca: solo dormir.")],
    [T("Comida"), T("Sales antes de las 15:00 y llegas a partir de las 13:00.")],
    [T("Cena"), T("Sales antes de las 22:00 y llegas a partir de las 20:00.")],
  ];
  function horariosDieta() {
    if (!TARIFAS.some(t => /dieta/i.test(t.grupo + " " + t.concepto))) return "";
    const propio = String((typeof D !== "undefined" && D.paginas?.horarios_dieta) || "").trim();
    const tabla = propio ? `<div class="gan-hor-txt">${textoHTML(propio)}</div>`
      : `<table class="gan-hor-tabla"><tbody>${HORARIOS().map(([p, x]) => `<tr><th scope="row">${esc(p)}</th><td>${esc(x)}</td></tr>`).join("")}</tbody></table>
        <p class="gan-hor-fest">${SELLO_FEST}<span><b>${esc(T("Festivo al 100 %"))}</b> ${esc(T("si pasas de las 12:00 del mediodía trabajando o tienes más de 5 horas de conducción. Si no, se cobra al 50 %."))}</span></p>`;
    return `<details class="gan-horarios" id="gan-horarios"${horAbierto ? " open" : ""}><summary>${icono("reloj", "p")}<span>${esc(T("Cuándo se cobra cada parte de la dieta internacional"))}</span>${icono("der", "p")}</summary>${tabla}</details>`;
  }
  function pintaDia(c) {
    const f = DATOS.dia || hoy(), dia = DATOS.dias[f] || {}, r = c[f] || { total: 0, semanal: 0, mensual: 0, lineas: [] };
    const lista = variables().filter(t => !DATOS.oculto[t.id] && !esKm(t));
    const grupos = []; lista.forEach(t => { let g = grupos.find(x => x.n === t.grupo); if (!g) grupos.push(g = { n: t.grupo, ts: [] }); g.ts.push(t); });
    const linea = (t) => r.lineas.find(l => l.t.id === t.id);
    const control = (t) => {
      const n = num(dia[t.id]), id = "gan-c" + t.id;
      if (CASILLA.includes(t.unidad)) return `<input type="checkbox" id="${id}" data-c="${t.id}" ${n ? "checked" : ""}>`;
      if (t.unidad === "vez") return `<span class="gan-paso"><button type="button" class="btn-ic" data-menos="${t.id}" aria-label="${esc(T("Quitar una"))}">−</button><b id="${id}" aria-live="polite">${n}</b><button type="button" class="btn-ic" data-mas="${t.id}" aria-label="${esc(T("Añadir una"))}">+</button></span>`;
      if (t.unidad === "minuto" || enHM(t)) { const { h, m } = hm(t.unidad === "hora" ? n * 60 : n), val = (x) => x ? esc(String(x).replace(".", ",")) : ""; // v94: horas arriba y minutos abajo (se guardan como minutos)
        return `<span class="gan-hm"><label><input id="${id}" class="gan-hm-i" data-hm="${t.id}" data-en="${t.unidad}" data-parte="h" inputmode="numeric" value="${val(h)}" placeholder="0" aria-label="${esc(T("horas"))}"><small>${esc(T("horas"))}</small></label><label><input class="gan-hm-i" data-hm="${t.id}" data-en="${t.unidad}" data-parte="m" inputmode="decimal" value="${val(m)}" placeholder="0" aria-label="${esc(T("minutos"))}"><small>${esc(T("minutos"))}</small></label></span>`; }
      return `<input id="${id}" class="gan-num" data-c="${t.id}" inputmode="decimal" value="${n ? esc(String(n).replace(".", ",")) : ""}" placeholder="0" aria-label="${esc(QUE()[t.unidad])}"><small>${esc(QUE()[t.unidad])}</small>`;
    };
    const fila = (t) => { const l = linea(t), nota = [t.nota && TD(t.nota),
        // v89: si el precio va a cambiar después de este día, se avisa («Desde el 1 de enero de 2027: 50,82 €»)
        t.nuevo != null && t.desde && f < t.desde && !esPropio(t, t.desde) ? T("Desde el {d}: {p}", { d: deIso(t.desde).toLocaleDateString(LOC, { day: "numeric", month: "long", year: "numeric" }), p: precio(t.nuevo) }) : "", t.sin_pagar ? (t.sin_pagar === 1 ? T("La primera de cada día no se paga.") : T("Las primeras {n} de cada día no se pagan.", { n: t.sin_pagar })) : "", t.max_mes != null ? T("Como mucho {n} al mes.", { n: t.max_mes }) : ""].filter(Boolean);
      const unicos = [...new Set(nota)];
      return `<li class="gan-fila ${l ? "con" : ""} ${zonaHTML(t) ? "con-zona" : ""} ${zona(t) && !zonaTxt(t.grupo) ? "fila-z-" + zona(t) : ""}${esPlaza(t) ? " gan-placa" : ""}${esFest(t) ? " gan-festiva" : ""}${kmCat(t) ? " gan-km-cat" : ""}">${zonaHTML(t)}<label for="gan-c${t.id}"><b>${esPlaza(t) ? SENAL_P : ""}${esc(TD(t.concepto))}</b><small>${kmCat(t) && !imp(t, f) ? esc(T("0 € por km · no suma dinero: solo para llevar la cuenta")) : imp(t, f) ? `${t.unidad === "minuto" ? esc(T("{h} por hora · {m} por minuto", { h: eur(imp(t, f) * 60), m: precio(imp(t, f)) })) : `${esc(precio(imp(t, f)))} ${esc(UNIDAD()[t.unidad])}`}${esPropio(t, f) ? " · " + esc(T("el tuyo")) : ""}` : `<span class="gan-tope">${esc(T("Pon tu precio en «Ajustes»"))}</span>`}${kmCat(t) && !imp(t, f) ? "" : t.pago === "Mensual" ? " · " + esc(T("en la nómina")) : " · " + esc(T("cobro semanal"))}</small>${unicos.map(x => `<small class="gan-nota">${esc(x)}</small>`).join("")}${kmCat(t) ? (() => { const tot = kmDe([f]), cat = kmDe([f], "cat"); return tot ? `<small class="gan-km-suma">${esc(T("Este día: {p} pagados + {c} = {t}", { p: kmTxt(kmDe([f], "pag")), c: kmTxt(cat), t: kmTxt(tot) }))}</small>` : ""; })() : ""}${l?.tope ? `<small class="gan-tope">${esc(T("Ya llevas el máximo de este mes: este no suma."))}</small>` : ""}</label>
        <div class="gan-ctrl">${control(t)}</div><span class="gan-imp">${l ? esc(eur(l.imp)) : ""}</span></li>`; };
    // ¿Dieta completa y partes el mismo día? Normalmente es una u otra
    const lleva = (p) => r.lineas.some(l => /dieta/i.test(l.t.grupo + " " + l.t.concepto) && p(l.t));
    const doble = lleva(t => CASILLA.includes(t.unidad) && /complet/i.test(t.grupo + " " + t.concepto)) && lleva(t => t.unidad === "vez" && !/carga/i.test(t.concepto));
    const kmIds = new Set(TARIFAS.filter(esKm).map(t => String(t.id))), sinKm = (o) => Object.keys(o || {}).filter(k => !kmIds.has(k)).length;
    const anterior = Object.keys(DATOS.dias).filter(x => x < f && sinKm(DATOS.dias[x])).sort().pop();
    const antes = antesDe("#gan-dia .gan-total b, #gan-dia .gan-mini-mes b");
    $("gan-dia").innerHTML = `<div class="gan-nav"><button type="button" class="btn-ic" data-dia="-1" aria-label="${esc(T("Día anterior"))}">${icono("izq")}</button>
        <label class="gan-fecha"><span>${esc(fDia(f, true))}${f === hoy() ? ` · ${esc(T("hoy"))}` : ""}</span><small class="gan-sem-n">${esc(semTxt(f))}</small><input type="date" id="gan-fecha" value="${f}" aria-label="${esc(T("Elegir día"))}"></label>
        <button type="button" class="btn-ic" data-dia="1" aria-label="${esc(T("Día siguiente"))}">${icono("der")}</button></div>
      ${/* v239 (lo pidió Lorena, 29/11/2026): lo de la nómina no se suma al día: sale aparte en azul */""}${totalYKm(T("Este día"), r.semanal, [f])}${nominaAparte(r)}
      ${kmEnlace(f)}
      ${(() => { const k = cuentasMes(c, f.slice(0, 7)); return `<button type="button" class="gan-mini-mes" data-ir-mes><span>${esc(T("Nómina de {mes}", { mes: fMes(f.slice(0, 7)) }))} <b>${esc(eur(k.nomina))}</b></span> <span>${esc(T("Cobro semanal del mes"))} <b>${esc(eur(k.semanal))}</b></span>${icono("der", "p")}</button>`; })()}
      ${DATOS.libres[f] ? `<div class="gan-libre-aviso">${icono("check", "p")}<span>${esc(T("Día libre: este día no has trabajado."))}</span><button type="button" class="btn sec" id="gan-libre">${esc(T("Quitar «libre»"))}</button></div>`
        : `<button type="button" class="btn sec gan-libre-btn" id="gan-libre">${icono("calendario", "p")}${esc(T("Marcar este día como libre (no he trabajado)"))}</button>`}
      ${horariosDieta()}
      ${doble ? `<p class="desc-alerta">${icono("alerta", "p")}<span>${esc(T("Has marcado la dieta completa y también partes de la dieta. Normalmente se cobra una cosa o la otra: revísalo."))}</span></p>` : ""}
      ${grupos.map(g => `<section class="gan-grupo ${zonaTxt(g.n) ? "z-" + zonaTxt(g.n) : ""}${/festiv/i.test(g.n || "") ? " festiva" : ""}">${g.n ? `<h3>${/festiv/i.test(g.n) ? SELLO_FEST : ""}${esc(TD(g.n))}</h3>` : ""}<ul>${g.ts.map(fila).join("")}</ul></section>`).join("")}
      ${lista.length < variables().filter(t => !esKm(t)).length ? `<p class="ayuda">${esc(T("Hay conceptos escondidos. Los vuelves a sacar en «Ajustes»."))}</p>` : ""}
      <div class="botones">${anterior && !sinKm(dia) ? `<button class="btn sec" id="gan-copiar">${icono("copia", "p")}${esc(T("Copiar el día anterior ({fecha})", { fecha: fDia(anterior) }))}</button>` : ""}
        ${sinKm(dia) ? `<button class="btn sec" id="gan-vaciar">${icono("borrar", "p")}${esc(T("Vaciar este día"))}</button>` : ""}</div>`;
    pulsa("#gan-dia .gan-total b, #gan-dia .gan-mini-mes b", antes);
    const v = $("gan-dia"), pon = (id, n, prec = 100) => { const d = { ...(DATOS.dias[f] || {}) }; if (n > 0) d[id] = Math.round(n * prec) / prec; else delete d[id]; if (Object.keys(d).length) DATOS.dias[f] = d; else delete DATOS.dias[f]; guarda(); };
    $("gan-horarios")?.addEventListener("toggle", (e) => { horAbierto = e.target.open; });
    v.querySelectorAll("[data-dia]").forEach(b => b.onclick = () => { DATOS.dia = suma(f, +b.dataset.dia); guarda(); pinta(); });
    v.querySelector("[data-ir-km]")?.addEventListener("click", () => { DATOS.tab = "km"; guarda(); pinta(); });
    v.querySelector("[data-ir-mes]").onclick = () => { DATOS.mes = f.slice(0, 7); DATOS.tab = "mes"; guarda(); pinta(); };
    $("gan-libre").onclick = () => { if (DATOS.libres[f]) delete DATOS.libres[f]; else DATOS.libres[f] = true; guarda(); pinta(); }; // v102: día libre (lo pidió el padre)
    $("gan-fecha").onchange = () => { if (/^\d{4}-\d\d-\d\d$/.test($("gan-fecha").value)) { DATOS.dia = $("gan-fecha").value; guarda(); pinta(); } };
    v.querySelectorAll("input[type=checkbox][data-c]").forEach(i => i.onchange = () => { pon(i.dataset.c, i.checked ? 1 : 0); pinta(); });
    v.querySelectorAll("[data-mas],[data-menos]").forEach(b => b.onclick = () => { const id = b.dataset.mas || b.dataset.menos; pon(id, Math.max(0, num(dia[id]) + (b.dataset.mas ? 1 : -1))); pinta(); $(`gan-c${id}`)?.parentElement.querySelector(b.dataset.mas ? "[data-mas]" : "[data-menos]")?.focus(); });
    v.querySelectorAll(".gan-hm-i").forEach(i => i.onchange = () => { const q = (p) => v.querySelector(`[data-hm="${i.dataset.hm}"][data-parte="${p}"]`).value; const min = Math.min(Math.floor(num(q("h"))) * 60 + num(q("m")), 100000); // v105: las horas (nocturnidad…) también con minutos; se guardan en horas
      pon(i.dataset.hm, i.dataset.en === "hora" ? min / 60 : min, i.dataset.en === "hora" ? 1e6 : 100); pinta(); });
    v.querySelectorAll(".gan-num").forEach(i => i.onchange = () => { pon(i.dataset.c, Math.min(num(i.value), 100000)); pinta(); });
    // v232: «Copiar» y «Vaciar» del Día no tocan los km (van aparte, en «Km»)
    const idsKm = new Set(TARIFAS.filter(esKm).map(t => String(t.id))), soloKm = (o, si) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => idsKm.has(k) === si));
    const ponDia = (d) => { if (Object.keys(d).length) DATOS.dias[f] = d; else delete DATOS.dias[f]; guarda(); pinta(); };
    if ($("gan-copiar")) $("gan-copiar").onclick = () => ponDia({ ...soloKm(DATOS.dias[anterior], false), ...soloKm(DATOS.dias[f], true) });
    if ($("gan-vaciar")) $("gan-vaciar").onclick = () => { if (!confirm(T("¿Vaciar lo apuntado este día?"))) return; ponDia(soloKm(DATOS.dias[f], true)); };
  }

  // ---------- Hoja de trabajo de la semana (v94): fotos guardadas SOLO en este móvil (IndexedDB) y pasadas a PDF A4 ----------
  const HOJAS_MAX = 6;
  const hojaBD = () => new Promise((ok, no) => { try { const r = indexedDB.open("ccoo-ganancias-hojas", 1); r.onupgradeneeded = () => r.result.createObjectStore("hojas"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } });
  const hojaOp = async (modo, f) => { const db = await hojaBD(); return new Promise((ok, no) => { const t = db.transaction("hojas", modo), r = f(t.objectStore("hojas")); t.oncomplete = () => { db.close(); ok(r.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }); };
  const hojaClave = (w) => w.a + "-" + String(w.n).padStart(2, "0");
  const hojaLee = (w) => hojaOp("readonly", st => st.get(hojaClave(w))).then(x => Array.isArray(x) ? x : []).catch(() => []);
  const hojaGuarda = (w, paginas) => hojaOp("readwrite", st => paginas.length ? st.put(paginas, hojaClave(w)) : st.delete(hojaClave(w)));
  // La foto se endereza (EXIF), se reduce a 2000 px y pasa a JPEG: pesa poco y cabe bien en una hoja A4
  async function fotoAJpeg(file) {
    const bm = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, 2000 / Math.max(bm.width, bm.height)), c = document.createElement("canvas");
    c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bm, 0, 0, c.width, c.height); bm.close && bm.close();
    const blob = await new Promise(res => c.toBlob(res, "image/jpeg", .85));
    if (!blob) throw 0;
    return { w: c.width, h: c.height, blob };
  }
  // PDF con una foto por página (A4, vertical u horizontal según la foto), hecho a mano como los demás
  async function pdfHoja(paginas, titulo) {
    const enc = (t) => Uint8Array.from(t, ch => ch.charCodeAt(0) & 255), trozos = [], pos = [];
    let largo = 0; const pon = (x) => { const u = typeof x === "string" ? enc(x) : x; trozos.push(u); largo += u.length; };
    const obj = (n, cabeza, datos) => { pos[n] = largo; pon(`${n} 0 obj\n${cabeza}\n`); if (datos) { pon("stream\n"); pon(datos); pon("\nendstream\n"); } pon("endobj\n"); };
    pon("%PDF-1.4\n");
    const kids = paginas.map((_, i) => 4 + i * 3);
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, `<< /Type /Pages /Count ${paginas.length} /Kids [${kids.map(k => k + " 0 R").join(" ")}] >>`);
    obj(3, "<< /Title (" + titulo.replace(/[^\x20-\x7e]/g, "").replace(/[()\\]/g, "") + ") >>");
    for (let i = 0; i < paginas.length; i++) {
      const p = paginas[i], n = 4 + i * 3, ap = p.w > p.h, W = ap ? 842 : 595, H = ap ? 595 : 842, M = 18;
      const k = Math.min((W - 2 * M) / p.w, (H - 2 * M) / p.h), w = p.w * k, h = p.h * k, x = (W - w) / 2, y = (H - h) / 2;
      const cont = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im0 Do Q`;
      obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
      obj(n + 1, `<< /Length ${cont.length} >>`, enc(cont));
      const bytes = new Uint8Array(await p.blob.arrayBuffer());
      obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>`, bytes);
    }
    const ini = largo, total = 4 + paginas.length * 3;
    pon(`xref\n0 ${total}\n0000000000 65535 f \n`);
    for (let n = 1; n < total; n++) pon(String(pos[n]).padStart(10, "0") + " 00000 n \n");
    pon(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${ini}\n%%EOF\n`);
    return new Blob(trozos, { type: "application/pdf" });
  }
  async function hojaPDF(w, accion) {
    const paginas = await hojaLee(w); if (!paginas.length) return;
    const nombre = `hoja-de-trabajo-semana-${w.n}-${w.a}.pdf`, pdf = await pdfHoja(paginas, "Hoja de trabajo semana " + w.n + " de " + w.a);
    if (accion === "enviar") { try { await navigator.share({ files: [new File([pdf], nombre, { type: "application/pdf" })], title: nombre }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(pdf); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  // v228 (petición del padre, por Lorena): ver la foto de la hoja en grande sin descargar ni abrir otra aplicación.
  // Visor encima de la página: zoom con dos dedos, doble toque, botones + / −, girar, página anterior/siguiente y «Cerrar»
  // (también con Esc y con el botón Atrás del móvil: se apunta un paso en el historial con la MISMA dirección, así no salta «hashchange»).
  // Con modo "pdf" enseña cómo queda el PDF (cada foto en su hoja A4) con «Descargar» y «Enviar». Solo lee las fotos: no cambia nada guardado.
  let VISOR = null;
  function cierraVisor(desdeAtras) {
    if (!VISOR) return;
    const v = VISOR; VISOR = null;
    removeEventListener("popstate", v.alAtras); removeEventListener("keydown", v.alTecla); removeEventListener("hashchange", v.alAtras);
    v.caja.remove(); document.body.classList.remove("gan-visor-abierto");
    if (!desdeAtras && history.state && history.state.ganVisor) history.back();
    if (v.antes && v.antes.focus) try { v.antes.focus(); } catch (_) {}
  }
  function abreVisor(urls, inicio, modo, acciones) {
    cierraVisor(true);
    const caja = document.createElement("div");
    caja.className = "gan-visor" + (modo === "pdf" ? " pdf" : "");
    caja.setAttribute("role", "dialog"); caja.setAttribute("aria-modal", "true");
    caja.setAttribute("aria-label", modo === "pdf" ? T("Así queda la hoja en PDF") : T("Foto de la hoja"));
    const v = { caja, i: inicio || 0, z: 1, x: 0, y: 0, giro: 0, antes: document.activeElement, dedos: new Map() };
    const barra = `<div class="gan-visor-barra">
        <b class="gan-visor-tit" id="gan-visor-tit"></b>
        <button type="button" class="btn sec" data-v="cerrar">${icono("cerrar", "p")}${esc(T("Cerrar"))}</button></div>`;
    if (modo === "pdf") {
      caja.innerHTML = barra + `<div class="gan-visor-hojas">${urls.map((u, i) => `<figure class="gan-a4${urls.length && acciones.horizontal && acciones.horizontal[i] ? " apaisada" : ""}"><img src="${u}" alt="${esc(T("Página {n} de la hoja", { n: i + 1 }))}"><figcaption>${esc(T("Página {n} de {t}", { n: i + 1, t: urls.length }))}</figcaption></figure>`).join("")}</div>
        <div class="gan-visor-pie botones"><button type="button" class="btn" data-v="descargar">${icono("descargar", "p")}${esc(T("Descargar la hoja en PDF"))}</button>${acciones.enviar ? `<button type="button" class="btn sec" data-v="enviar">${icono("compartir", "p")}${esc(T("Enviar"))}</button>` : ""}</div>`;
    } else {
      caja.innerHTML = barra + `<div class="gan-visor-zona" id="gan-visor-zona"><img id="gan-visor-img" alt="" draggable="false"></div>
        <div class="gan-visor-pie">
          ${urls.length > 1 ? `<button type="button" class="btn-ic" data-v="ant" aria-label="${esc(T("Página anterior"))}">${icono("izq")}</button>` : ""}
          <button type="button" class="btn-ic" data-v="menos" aria-label="${esc(T("Alejar"))}"><b aria-hidden="true">−</b></button>
          <button type="button" class="btn-ic" data-v="mas" aria-label="${esc(T("Acercar"))}">${icono("mas")}</button>
          <button type="button" class="btn sec" data-v="girar">${esc(T("Girar"))}</button>
          ${urls.length > 1 ? `<button type="button" class="btn-ic" data-v="sig" aria-label="${esc(T("Página siguiente"))}">${icono("der")}</button>` : ""}
        </div>
        <p class="gan-visor-ayuda">${esc(T("Abre o cierra los dedos para acercar. Toca dos veces para ampliar."))}</p>`;
    }
    document.body.appendChild(caja); document.body.classList.add("gan-visor-abierto");
    const tit = caja.querySelector("#gan-visor-tit"), img = caja.querySelector("#gan-visor-img"), zona = caja.querySelector("#gan-visor-zona");
    const aplica = () => { if (img) img.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.z}) rotate(${v.giro}deg)`; };
    const limita = () => { v.z = Math.min(5, Math.max(1, v.z)); if (v.z === 1) { v.x = 0; v.y = 0; } aplica(); };
    const pagina = (i) => {
      v.i = (i + urls.length) % urls.length; v.z = 1; v.x = 0; v.y = 0; v.giro = 0;
      if (img) { img.src = urls[v.i]; img.alt = T("Página {n} de la hoja", { n: v.i + 1 }); aplica(); }
      tit.textContent = modo === "pdf" ? T("Así queda la hoja en PDF") : (urls.length > 1 ? T("Página {n} de {t}", { n: v.i + 1, t: urls.length }) : T("Foto de la hoja"));
    };
    pagina(v.i);
    caja.addEventListener("click", (e) => {
      const b = e.target.closest("[data-v]"); if (!b) return;
      const q = b.dataset.v;
      if (q === "cerrar") cierraVisor(false);
      else if (q === "mas") { v.z *= 1.5; limita(); }
      else if (q === "menos") { v.z /= 1.5; limita(); }
      else if (q === "girar") { v.giro = (v.giro + 90) % 360; aplica(); }
      else if (q === "ant") pagina(v.i - 1);
      else if (q === "sig") pagina(v.i + 1);
      else if (q === "descargar" && acciones.descargar) acciones.descargar();
      else if (q === "enviar" && acciones.enviar) acciones.enviar();
    });
    if (zona) {
      let toque = 0, pellizco = null, arrastre = null;
      const dist = () => { const p = [...v.dedos.values()]; return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
      zona.addEventListener("pointerdown", (e) => {
        v.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { zona.setPointerCapture(e.pointerId); } catch (_) {}
        if (v.dedos.size === 2) { pellizco = { d: dist(), z: v.z }; arrastre = null; }
        else if (v.dedos.size === 1) {
          const ahora = Date.now();
          if (ahora - toque < 300) { v.z = v.z > 1 ? 1 : 2.5; limita(); toque = 0; } else toque = ahora;
          arrastre = { x: e.clientX - v.x, y: e.clientY - v.y };
        }
      });
      zona.addEventListener("pointermove", (e) => {
        if (!v.dedos.has(e.pointerId)) return;
        v.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pellizco && v.dedos.size === 2) { v.z = pellizco.z * dist() / (pellizco.d || 1); limita(); }
        else if (arrastre && v.z > 1) { v.x = e.clientX - arrastre.x; v.y = e.clientY - arrastre.y; aplica(); }
      });
      const suelta = (e) => { v.dedos.delete(e.pointerId); if (v.dedos.size < 2) pellizco = null; if (!v.dedos.size) arrastre = null; };
      zona.addEventListener("pointerup", suelta); zona.addEventListener("pointercancel", suelta);
      zona.addEventListener("wheel", (e) => { e.preventDefault(); v.z *= e.deltaY < 0 ? 1.2 : 1 / 1.2; limita(); }, { passive: false });
    }
    v.alAtras = () => cierraVisor(true);
    v.alTecla = (e) => { if (e.key === "Escape") cierraVisor(false); else if (urls.length > 1 && modo !== "pdf" && e.key === "ArrowLeft") pagina(v.i - 1); else if (urls.length > 1 && modo !== "pdf" && e.key === "ArrowRight") pagina(v.i + 1); };
    try { history.pushState({ ganVisor: 1 }, "", location.href); } catch (_) {}
    addEventListener("popstate", v.alAtras); addEventListener("keydown", v.alTecla); addEventListener("hashchange", v.alAtras);
    VISOR = v;
    caja.querySelector('[data-v="cerrar"]').focus();
  }
  async function pintaHoja(w) {
    const caja = $("gan-hoja"); if (!caja) return;
    const pag = await hojaLee(w); if (!$("gan-hoja") || $("gan-hoja") !== caja) return;
    const urls = pag.map(p => URL.createObjectURL(p.blob)), llena = pag.length >= HOJAS_MAX;
    { const bs = $("gan-pdf-semana"); if (bs && bs.lastChild) bs.lastChild.textContent = pag.length ? T("Descargar la semana y la hoja (PDF)") : T("Descargar esta semana (PDF)"); }
    caja.innerHTML = `<h3 class="gan-sub">${esc(T("Hoja de trabajo de la semana {n}", { n: w.n }))}</h3>
      <p class="ayuda">${esc(T("Haz una foto a la hoja de la semana: se guarda aquí y la puedes bajar en PDF para imprimirla. Se queda solo en este móvil."))}</p>
      ${pag.length ? `<ul class="gan-hoja-lista">${pag.map((p, i) => `<li><button type="button" class="gan-hoja-ver" data-hoja-ver="${i}" aria-label="${esc(T("Ver en grande la página {n}", { n: i + 1 }))}"><img src="${urls[i]}" alt="${esc(T("Página {n} de la hoja", { n: i + 1 }))}" loading="lazy"><span class="gan-hoja-lupa">${icono("grande", "p")}${esc(T("Ver en grande"))}</span></button><button type="button" class="btn sec" data-hoja-quita="${i}">${esc(T("Quitar"))}</button></li>`).join("")}</ul>` : ""}
      <div class="botones">
        <label class="btn ${pag.length ? "sec" : ""} ${llena ? "desact" : ""}" for="gan-hoja-cam">${icono("camara", "p")}${esc(pag.length ? T("Otra foto") : T("Hacer foto a la hoja"))}</label>
        <label class="btn sec ${llena ? "desact" : ""}" for="gan-hoja-gal">${icono("subir", "p")}${esc(T("Elegir de la galería"))}</label>
        <input type="file" id="gan-hoja-cam" accept="image/*" capture="environment" hidden><input type="file" id="gan-hoja-gal" accept="image/*" multiple hidden>
      </div>
      ${pag.length ? `<div class="botones"><button class="btn sec" id="gan-hoja-verpdf">${icono("ver", "p")}${esc(T("Ver la hoja en PDF"))}</button><button class="btn" id="gan-hoja-pdf">${icono("descargar", "p")}${esc(T("Descargar la hoja en PDF"))}</button>${puedeCompartir() ? `<button class="btn sec" id="gan-hoja-env">${icono("compartir", "p")}${esc(T("Enviar"))}</button>` : ""}</div>` : ""}
      <p class="msg" id="gan-hoja-msg" role="status"></p>`;
    const m = (t, mal) => { const e = $("gan-hoja-msg"); if (e) { e.textContent = t; e.className = "msg " + (mal ? "err" : "ok"); } };
    const anade = async (ficheros) => {
      const lista = [...ficheros].filter(f => /^image\//.test(f.type)).slice(0, HOJAS_MAX - pag.length);
      if (!lista.length) return m(llena ? T("Ya hay {n} páginas: quita alguna para añadir otra.", { n: HOJAS_MAX }) : T("Elige una foto."), true);
      m(T("Guardando…"));
      try { const nuevas = []; for (const f of lista) nuevas.push(await fotoAJpeg(f)); await hojaGuarda(w, [...pag, ...nuevas]); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }
      catch (_) { return m(T("No he podido guardar la foto. Prueba con otra."), true); }
      urls.forEach(u => URL.revokeObjectURL(u)); pintaHoja(w);
    };
    $("gan-hoja-cam").onchange = (e) => { const f = [...e.target.files]; e.target.value = ""; anade(f); };
    $("gan-hoja-gal").onchange = (e) => { const f = [...e.target.files]; e.target.value = ""; anade(f); };
    caja.querySelectorAll("[data-hoja-quita]").forEach(b => b.onclick = async () => { if (!confirm(T("¿Quitar esta página de la hoja?"))) return; await hojaGuarda(w, pag.filter((_, i) => i !== +b.dataset.hojaQuita)).catch(() => {}); urls.forEach(u => URL.revokeObjectURL(u)); pintaHoja(w); });
    caja.querySelectorAll("[data-hoja-ver]").forEach(b => b.onclick = () => abreVisor(urls, +b.dataset.hojaVer, "foto", {}));
    if ($("gan-hoja-verpdf")) $("gan-hoja-verpdf").onclick = () => abreVisor(urls, 0, "pdf", {
      horizontal: pag.map(p => p.w > p.h),
      descargar: () => hojaPDF(w, "descarga").catch(() => m(T("No he podido hacer el PDF."), true)),
      enviar: puedeCompartir() ? () => hojaPDF(w, "enviar").catch(() => m(T("No he podido hacer el PDF."), true)) : null });
    if ($("gan-hoja-pdf")) $("gan-hoja-pdf").onclick = () => hojaPDF(w, "descarga").catch(() => m(T("No he podido hacer el PDF."), true));
    if ($("gan-hoja-env")) $("gan-hoja-env").onclick = () => hojaPDF(w, "enviar").catch(() => m(T("No he podido hacer el PDF."), true));
  }

  // v146 (petición n.º 17): «Todas las semanas», una debajo de otra con lo ganado, como la lista de los días.
  // Solo lee lo apuntado (no cambia nada guardado). La más reciente arriba; a partir de la 9.ª, plegadas.
  function todasSemanas(c, actual) {
    const lunes = [...new Set(Object.keys(c).filter(f => c[f].lineas.length).map(lunesDe))].sort().reverse();
    if (!lunes.length) return "";
    const anio = +hoy().slice(0, 4);
    const fila = (l) => { const ds = diasDe(l), x = resumen(c, ds), w = semDe(l);
      return `<li><button type="button" data-ir-sem="${l}" class="${l === actual ? "hoy" : ""}" ${l === actual ? 'aria-current="true"' : ""}><span>${esc(T("Semana {n}", { n: w.n }))}${w.a !== anio ? " · " + w.a : ""}<small>${esc(T("Del {a} al {b}", { a: fDia(ds[0]), b: fDia(ds[6]) }))}</small><small>${esc(x.apuntados === 1 ? T("1 día apuntado") : T("{n} días apuntados", { n: x.apuntados }))}</small></span><b>${esc(eur(x.semanal))}</b>${icono("der", "p")}</button></li>`; };
    const PRIMERAS = 8, resto = lunes.slice(PRIMERAS);
    return `<h3 class="gan-sub" id="gan-todas-sem">${esc(T("Todas las semanas"))}</h3>
      <ul class="gan-dias gan-semanas gan-todas">${lunes.slice(0, PRIMERAS).map(fila).join("")}</ul>
      ${resto.length ? `<details class="gan-ir-caja gan-mas-sem"><summary>${icono("calendario", "p")}<span>${esc(T("Ver {n} semanas más antiguas", { n: resto.length }))}</span></summary><ul class="gan-dias gan-semanas gan-todas">${resto.map(fila).join("")}</ul></details>` : ""}`;
  }
  function pintaSemana(c) {
    const l = DATOS.semana || lunesDe(DATOS.dia || hoy()), dias = diasDe(l), r = resumen(c, dias), w = semDe(l), esta = lunesDe(hoy());
    const pasada = resumen(c, diasDe(suma(l, -7))), wp = semDe(suma(l, -7));
    $("gan-semana").innerHTML = `<div class="gan-nav"><button type="button" class="btn-ic" data-sem="-7" aria-label="${esc(T("Semana anterior"))}">${icono("izq")}</button>
        <b class="gan-fecha"><span>${esc(T("Semana {n}", { n: w.n }))}${l === esta ? ` · ${esc(T("esta semana"))}` : ""}</span><small>${esc(T("Del {a} al {b}", { a: fDia(dias[0]), b: fDia(dias[6]) }))}${w.a !== +l.slice(0, 4) ? " · " + w.a : ""}</small></b>
        <button type="button" class="btn-ic" data-sem="7" aria-label="${esc(T("Semana siguiente"))}">${icono("der")}</button></div>
      ${totalYKm(T("Esta semana"), r.semanal, dias)}${(() => { const km = kmCaja(dias, T("Kilómetros de esta semana"), T("Km en total esta semana")); return km ? `<div class="desc-cifras gan-cifras gan-km-arriba">${km}</div>` : ""; })()}${nominaAparte(r)}
      <ul class="gan-dias">${(() => dias.map(f => { const x = c[f]; // v102: sin los km de cada día (cargaba mucho la lista); el total de la semana va arriba
        return `<li><button type="button" data-ir-dia="${f}" class="${f === hoy() ? "hoy" : ""}"><span>${esc(fDia(f))}</span><b>${x && x.lineas.length ? esc(eur(x.semanal)) : `${DATOS.libres[f] ? `<small class="gan-libre-etq">${esc(T("Libre"))}</small>` : `<small>${esc(T("Sin apuntar"))}</small>`}`}</b>${icono("der", "p")}</button></li>`; }).join(""))()}</ul>
      <details class="gan-ir-caja"><summary>${icono("calendario", "p")}<span>${esc(T("Ir a otra semana"))}</span></summary>
        <form class="gan-ir-sem" id="gan-ir-sem"><label><span>${esc(T("Semana número"))}</span><input type="number" id="gan-sem-n" min="1" max="53" inputmode="numeric" value="${w.n}" aria-label="${esc(T("Número de semana"))}"></label>
        <label><span>${esc(T("del año"))}</span><input type="number" id="gan-sem-a" min="2020" max="2100" inputmode="numeric" value="${w.a}" aria-label="${esc(T("Año"))}"></label>
        <button class="btn sec">${esc(T("Ir"))}</button>${l !== esta ? `<button type="button" class="btn sec" data-sem="hoy">${esc(T("Esta semana"))}</button>` : ""}</form></details>
      ${(() => { // v148 (petición n.º 19): «Todas las semanas» y la comparación con la pasada, en una caja con fondo suave
        const dentro = todasSemanas(c, l) + (pasada.apuntados ? `<p class="gan-compara">${esc(T("La semana pasada (semana {n}): {total}", { n: wp.n, total: eur(pasada.semanal) }))}${r.apuntados ? ` · <b class="${r.semanal >= pasada.semanal ? "mas" : "menos"}">${r.semanal >= pasada.semanal ? "+" : "−"}${esc(eur(Math.abs(r.semanal - pasada.semanal)))}</b>` : ""}</p>` : "");
        return dentro ? `<div class="gan-caja-sem">${dentro}</div>` : ""; })()}
      ${r.por.length ? `<h3 class="gan-sub">${esc(T("Por conceptos"))}</h3>${desglose(r)}` : `<p class="desc-vacio">${esc(T("Esta semana todavía no has apuntado ningún día. Toca un día para apuntar."))}</p>`}
      <p class="ayuda">${esc(T("Cobro semanal: dietas, suplementos, cargas, festivos, ADR por minuto y horas sindicales (te los pagan por semanas). En la nómina: nocturnidad y el ADR fijo (van con el salario a fin de mes, en «Mes»)."))}</p>
      <div class="gan-hoja" id="gan-hoja"></div>
      ${idiomaPDF()}<div class="botones"><button class="btn sec" id="gan-pdf-semana">${icono("descargar", "p")}${esc(T("Descargar esta semana (PDF)"))}</button>${botonEnviar("gan-env-semana")}</div>
      <div class="borra-sem" id="gan-borra-sem"></div>`;
    const v = $("gan-semana"); pintaHoja(w);
    // v152 (lo pidió Lorena): «Borrar toda la semana» con dos pasos en la página y «Deshacer» unos segundos.
    // Borra solo esos 7 días: lo apuntado (DATOS.dias), los días libres (DATOS.libres) y las fotos de la hoja de esa semana.
    (async () => {
      const caja = $("gan-borra-sem"); if (!caja || typeof pintaBorrarSemana !== "function") return;
      const hay = dias.some(f => DATOS.dias[f] || DATOS.libres[f]) || (await hojaLee(w)).length > 0;
      if (!hay || $("gan-borra-sem") !== caja) return;
      pintaBorrarSemana(caja, { fechas: T("{a} al {b}", { a: fDia(dias[0]), b: fDia(dias[6]) }), copia: "gan-copia", T, hecho: () => pinta(),
        borrar: async () => {
          const antes = { dias: {}, libres: {} };
          dias.forEach(f => { if (DATOS.dias[f]) antes.dias[f] = DATOS.dias[f]; if (DATOS.libres[f]) antes.libres[f] = DATOS.libres[f]; });
          const hoja = await hojaLee(w);
          dias.forEach(f => { delete DATOS.dias[f]; delete DATOS.libres[f]; }); guarda();
          if (hoja.length) { try { await hojaGuarda(w, []); } catch (_) { /* si falla la foto, lo demás ya está borrado: sigue saliendo «Deshacer» */ } }
          return async () => { Object.assign(DATOS.dias, antes.dias); Object.assign(DATOS.libres, antes.libres); guarda(); if (hoja.length) await hojaGuarda(w, hoja); pinta(); };
        } });
    })();
    // v142 (petición n.º 13): la semana con la hoja de trabajo detrás, y pregunta dónde guardarlo
    $("gan-pdf-semana").onclick = async () => { const nom = "mis-incentivos-" + nombreSem(l) + ".pdf"; let pdf; try { pdf = await pdfSemana(dias, l); } catch (_) { pdf = hazPDF(dias); } preguntaDonde(pdf, nom); };
    if ($("gan-env-semana")) $("gan-env-semana").onclick = async () => {
      const nom = "mis-incentivos-" + nombreSem(l) + ".pdf"; let pdf; try { pdf = await pdfSemana(dias, l); } catch (_) { pdf = hazPDF(dias); }
      try { await navigator.share({ files: [new File([pdf], nom, { type: "application/pdf" })], title: nom }); } catch (e) { if (e && e.name !== "AbortError") bajaArchivo(pdf, nom); }
    };
    v.querySelectorAll("[data-sem]").forEach(b => b.onclick = () => { DATOS.semana = b.dataset.sem === "hoy" ? esta : suma(l, +b.dataset.sem); guarda(); pinta(); });
    v.querySelectorAll("[data-ir-sem]").forEach(b => b.onclick = () => { DATOS.semana = b.dataset.irSem; guarda(); pinta(); const n = document.querySelector("#gan-semana .gan-nav"); if (n) n.scrollIntoView({ block: "start" }); });
    $("gan-ir-sem").onsubmit = (e) => {
      e.preventDefault();
      const n = parseInt($("gan-sem-n").value, 10), a = parseInt($("gan-sem-a").value, 10);
      if (!(a >= 2020 && a <= 2100) || !(n >= 1 && n <= semanasDelAnio(a))) return msg(T("Ese año tiene {n} semanas: escribe un número entre 1 y {n}.", { n: semanasDelAnio(a) }), true);
      DATOS.semana = iso(lunesSemanaISO(a, n)); guarda(); pinta();
    };
    v.querySelectorAll("[data-ir-dia]").forEach(b => b.onclick = () => { DATOS.dia = b.dataset.irDia; DATOS.tab = "dia"; guarda(); pinta(); });
  }

  // v99: kilómetros apuntados en esos días (conceptos «por km» que se usan), para «Mes» y su PDF (lo pidió el padre)
  // v171 (petición n.º 36): «cual» = "cat" solo los km a 0 € (Km Catalunya), "pag" solo los pagados; sin nada, todos.
  const kmDe = (ds, cual) => { const ids = TARIFAS.filter(t => t.unidad === "km" && !DATOS.oculto[t.id] && (!cual || kmCat(t) === (cual === "cat"))).map(t => t.id); return Math.round(ds.reduce((s, f) => s + ids.reduce((x, id) => x + num((DATOS.dias[f] || {})[id]), 0), 0) * 100) / 100; };
  const kmTxt = (n) => n.toLocaleString(LOC, { maximumFractionDigits: 1 }) + " km";
  // v171: las cajas de kilómetros. Sin km Catalunya, como siempre (una cifra); con ellos, pagados, Catalunya y la suma.
  const kmCaja = (ds, txtTodo, txtSuma) => { const tot = kmDe(ds), cat = kmDe(ds, "cat"); if (!tot) return "";
if (!cat) return `<div class="gan-km-mes"><b>${esc(kmTxt(tot))}</b><span>${esc(txtTodo)}</span></div>`;
    return `<div class="gan-km-mes"><b>${esc(kmTxt(kmDe(ds, "pag")))}</b><span>${esc(T("Km pagados"))}</span></div><div class="gan-km-mes gan-km-cat"><b>${esc(kmTxt(cat))}</b><span>${esc(T("{c} (a 0 €)", { c: nombreCat() }))}</span></div><div class="gan-km-mes gan-km-suma-c"><b>${esc(kmTxt(tot))}</b><span>${esc(txtSuma)}</span></div>`; };
  // v232 (lo pidió Lorena, 28/11/2026): pestaña «Km». Se apuntan los km de cada día y se ven los de ese día, la semana
  // y el mes (se van sumando cada día), con su dinero aparte. Cuenta todos los «por km» que no estén escondidos.
  const kmLista = () => TARIFAS.filter(t => esKm(t) && !DATOS.oculto[t.id]);
  const kmEur = (ds) => Math.round(ds.reduce((s, f) => s + kmLista().reduce((x, t) => x + num((DATOS.dias[f] || {})[t.id]) * imp(t, f), 0), 0) * 100) / 100;
  const diasMes = (m) => { const [a, mm] = m.split("-").map(Number); return Array.from({ length: new Date(a, mm, 0).getDate() }, (_, i) => `${m}-${String(i + 1).padStart(2, "0")}`); };
  // v234 (lo pidió Lorena, 28/11/2026, con un dibujo): debajo del total del día, la semana y el mes, una barra aparte con
  // los km pagados y el dinero que dan («1892 km  +70,00 €»; v236: el número de km en vez de la palabra). No se suma al total: la empresa los paga aparte.
  // v236 (lo pidió Lorena, 28/11/2026): si hay km con dinero, en vez del total rojo sale la cuenta: el dinero sin los km,
  // el extra de los km (con los km pagados) y, en el recuadro rojo, el total con kilómetros. Sin km, el total de siempre.
  const totalYKm = (txt, total, ds) => { const e = kmEur(ds);
    if (!(e > 0)) return `<div class="gan-total"><span>${esc(txt)}</span><b>${esc(eur(total))}</b></div>`;
    return `<div class="gan-km-bloque"><div class="gan-km-cuenta"><div><span>${esc(T("Sin kilómetros"))}</span><b>${esc(eur(total))}</b></div><div><span>${esc(T("Kilómetros"))}<small>${esc(kmTxt(kmDe(ds, "pag")))}</small></span><b>+${esc(eur(e))}</b></div></div><div class="gan-total gan-total-km"><span>${esc(T("Total con kilómetros"))}</span><b>${esc(eur(Math.round((total + e) * 100) / 100))}</b></div></div>`; };
  const kmEnlace = (f) => kmLista().length ? `<button type="button" class="gan-mini-mes gan-km-enlace" data-ir-km><span>${esc(T("Kilómetros: van aparte, en la pestaña «Km»"))}</span>${icono("der", "p")}</button>` : "";
  function pintaKm() {
    const caja = $("gan-km"); if (!caja) return;
    const f = DATOS.dia || hoy(), lista = kmLista(), m = f.slice(0, 7), ds = diasDe(lunesDe(f)), dm = diasMes(m);
    if (!lista.length) { caja.innerHTML = `<p class="desc-vacio">${esc(T("No hay conceptos por km. Si los has escondido, los vuelves a sacar en «Ajustes»."))}</p>`; return; }
    const hayEur = lista.some(t => imp(t, f) > 0);
    const celda = (et, d) => `<div><span>${esc(et)}</span><b>${esc(kmTxt(kmDe(d)))}</b>${hayEur ? `<small>${esc(eur(kmEur(d)))}</small>` : ""}</div>`;
    const fila = (t) => { const n = num((DATOS.dias[f] || {})[t.id]), id = "gan-k" + t.id;
      return `<li class="gan-fila ${n ? "con" : ""}${kmCat(t) ? " gan-km-cat" : ""}"><label for="${id}"><b>${esc(TD(t.concepto))}</b><small>${imp(t, f) ? `${esc(precio(imp(t, f)))} ${esc(UNIDAD().km)}${esPropio(t, f) ? " · " + esc(T("el tuyo")) : ""}` : esc(T("0 € por km · no suma dinero: solo para llevar la cuenta"))}</small>${t.nota ? `<small class="gan-nota">${esc(TD(t.nota))}</small>` : ""}</label>
        <div class="gan-ctrl"><input id="${id}" class="gan-num" data-k="${t.id}" inputmode="decimal" value="${n ? esc(String(n).replace(".", ",")) : ""}" placeholder="0" aria-label="${esc(T("km"))}"><small>${esc(T("km"))}</small></div><span class="gan-imp">${n && imp(t, f) ? esc(eur(n * imp(t, f))) : ""}</span></li>`; };
    const antes = antesDe("#gan-km .gan-km-dest b");
    caja.innerHTML = `<div class="gan-nav"><button type="button" class="btn-ic" data-kdia="-1" aria-label="${esc(T("Día anterior"))}">${icono("izq")}</button>
        <label class="gan-fecha"><span>${esc(fDia(f, true))}${f === hoy() ? ` · ${esc(T("hoy"))}` : ""}</span><small class="gan-sem-n">${esc(semTxt(f))}</small><input type="date" id="gan-kfecha" value="${f}" aria-label="${esc(T("Elegir día"))}"></label>
        <button type="button" class="btn-ic" data-kdia="1" aria-label="${esc(T("Día siguiente"))}">${icono("der")}</button></div>
      <section class="gan-km-dest" aria-label="${esc(T("Kilómetros"))}"><h3>${icono("mapa", "p")}${esc(T("Kilómetros"))}</h3><div class="gan-km-dest-c">${celda(T("Este día"), [f])}${celda(T("Semana {n}", { n: semDe(f).n }), ds)}${celda(fMes(m).replace(/ de \d{4}$| \d{4}$/, ""), dm)}</div>
        <p class="ayuda">${esc(T("Los kilómetros se cuentan aparte: no se suman al total de «Mis incentivos», como hace la empresa."))}</p></section>
      <section class="gan-grupo"><h3>${esc(T("Apunta los km de este día"))}</h3><ul>${lista.map(fila).join("")}</ul></section>`;
    pulsa("#gan-km .gan-km-dest b", antes);
    caja.querySelectorAll("[data-kdia]").forEach(b => b.onclick = () => { DATOS.dia = suma(f, +b.dataset.kdia); guarda(); pinta(); });
    $("gan-kfecha").onchange = () => { if (/^\d{4}-\d\d-\d\d$/.test($("gan-kfecha").value)) { DATOS.dia = $("gan-kfecha").value; guarda(); pinta(); } };
    caja.querySelectorAll("[data-k]").forEach(i => i.onchange = () => { const v = Math.min(num(i.value), 100000), d = { ...(DATOS.dias[f] || {}) };
      if (v > 0) d[i.dataset.k] = Math.round(v * 100) / 100; else delete d[i.dataset.k];
      if (Object.keys(d).length) DATOS.dias[f] = d; else delete DATOS.dias[f]; guarda(); pinta(); });
  }
  function pintaMes(c) {
    const m = DATOS.mes || (DATOS.dia || hoy()).slice(0, 7), [a, mm] = m.split("-").map(Number), k = cuentasMes(c, m), r = k.r;
    const otroMes = (x) => iso(new Date(a, mm - 1 + x, 1)).slice(0, 7);
    const enNomina = r.por.filter(p => p.t.pago === "Mensual"), semanales = r.por.filter(p => p.t.pago !== "Mensual");
    $("gan-mes").innerHTML = `<div class="gan-nav"><button type="button" class="btn-ic" data-mes="-1" aria-label="${esc(T("Mes anterior"))}">${icono("izq")}</button>
        <b class="gan-fecha"><span>${esc(fMes(m))}</span></b>
        <button type="button" class="btn-ic" data-mes="1" aria-label="${esc(T("Mes siguiente"))}">${icono("der")}</button></div>
      ${/* v239: el mes sin lo de la nómina (salario, nocturnidad, ADR fijo): sale aparte en azul */""}${totalYKm(T("Cobro semanal del mes"), k.semanal, Array.from({ length: new Date(a, mm, 0).getDate() }, (_, i) => `${m}-${String(i + 1).padStart(2, "0")}`))}
      <div class="desc-cifras gan-cifras">
        ${/* v234 (lo pidió Lorena con su padre, 28/11/2026): los km, lo primero, justo debajo del total y su franja */""}
        ${kmCaja(Array.from({ length: new Date(a, mm, 0).getDate() }, (_, i) => `${m}-${String(i + 1).padStart(2, "0")}`), T("Kilómetros del mes: la suma de todas las semanas"), T("Km en total del mes"))}
        <div class="gan-cifra-nomina"><b>${esc(eur(k.nomina))}</b><span>${esc(T("En la nómina de fin de mes: salario y lo que se paga con la nómina (nocturnidad, ADR fijo)"))}</span></div>
        <div><b>${esc(eur(k.semanal))}</b><span>${esc(T("Cobro semanal: dietas, suplementos, cargas, festivos, ADR por minuto y horas sindicales de {n} días apuntados (te los pagan por semanas)", { n: r.apuntados }))}</span></div>
      </div>
      ${(() => { const ult = `${m}-${String(new Date(a, mm, 0).getDate()).padStart(2, "0")}`, sems = []; for (let l = lunesDe(m + "-01"); l <= ult; l = suma(l, 7)) sems.push(l);
        const filas = sems.map(l => { const todos = diasDe(l), ds = todos.filter(f => f.slice(0, 7) === m), x = resumen(c, ds), w = semDe(l); return { l, ds, x, w, km: kmDe(ds), cat: kmDe(ds, "cat"), parte: ds.length < 7 }; }).filter(f => f.x.apuntados);
        return filas.length ? `<h3 class="gan-sub">${esc(T("Por semanas"))}</h3><ul class="gan-dias gan-semanas">${filas.map(f => `<li><button type="button" data-ir-sem="${f.l}"><span>${esc(T("Semana {n}", { n: f.w.n }))}<small>${esc(T("Del {a} al {b}", { a: fDia(f.ds[0]), b: fDia(f.ds[f.ds.length - 1]) }))}${f.parte ? " · " + esc(T("solo los días de este mes")) : ""}</small>${f.km ? `<small class="gan-km">${esc(kmTxt(f.km))}${f.cat ? ` <span class="gan-km-cat-txt">${esc(T("({c} a 0 €)", { c: kmTxt(f.cat) }))}</span>` : ""}</small>` : ""}</span><b>${esc(eur(f.x.semanal))}</b>${icono("der", "p")}</button></li>`).join("")}</ul>` : ""; })()}
      <h3 class="gan-sub">${esc(T("En la nómina"))}</h3>
      <ul class="gan-desglose">${k.fijos.map(x => `<li><span>${esc(TD(x.t.concepto))}${esPropio(x.t) ? ` <small>${esc(T("el tuyo, de «Ajustes»"))}</small>` : ""}</span><b>${esc(eur(x.imp))}</b></li>`).join("")}</ul>
      ${desglose({ por: enNomina })}
      ${semanales.length ? `<h3 class="gan-sub">${esc(T("Cobro semanal"))}</h3>${desglose({ por: semanales })}` : ""}
      ${r.por.length ? "" : `<p class="desc-vacio">${esc(T("Este mes todavía no has apuntado ningún día."))}</p>`}
      <p class="ayuda">${esc(T("Las horas extra y los descuentos (IRPF, Seguridad Social) no están incluidos. Si cobras antigüedad, pon tu salario en «Ajustes»."))}</p>
      ${idiomaPDF()}<div class="botones"><button class="btn sec" id="gan-pdf-mes">${icono("descargar", "p")}${esc(T("Descargar este mes (PDF)"))}</button>${botonEnviar("gan-env-mes")}</div>`;
    $("gan-mes").querySelectorAll("[data-mes]").forEach(b => b.onclick = () => { DATOS.mes = otroMes(+b.dataset.mes); guarda(); pinta(); });
    // v88: el mes entero en PDF, con la nómina al final; título «Octubre de 2026»
    const diasMes = Array.from({ length: new Date(a, mm, 0).getDate() }, (_, i) => `${m}-${String(i + 1).padStart(2, "0")}`), tituloMes = fMes(m).replace(/^./, ch => ch.toUpperCase()), opMes = { titulo: tituloMes, mes: m };
    $("gan-pdf-mes").onclick = async () => { await tradPDF(pdfIdi()); descarga(diasMes, "mes-" + m, opMes); };
    if ($("gan-env-mes")) $("gan-env-mes").onclick = async () => { await tradPDF(pdfIdi()); comparte(diasMes, "mes-" + m, opMes); };
    $("gan-mes").querySelectorAll("[data-ir-sem]").forEach(b => b.onclick = () => { DATOS.semana = b.dataset.irSem; DATOS.tab = "semana"; guarda(); pinta(); });
  }

  // ---------- Ajustes ----------
  function pintaResumenAj() {
    const caja = $("gan-aj-resumen"); if (!caja) return;
    const m = hoy().slice(0, 7), k = cuentasMes(calcula(), m);
    caja.innerHTML = `<b>${esc(T("Así queda {mes}", { mes: fMes(m) }))}</b><span>${esc(T("En la nómina"))}: <b>${esc(eur(k.nomina))}</b></span><span>${esc(T("Cobro semanal"))}: <b>${esc(eur(k.semanal))}</b></span>`;
  }
  function pintaAjustes() {
    const fm = fijosMes(), vs = variables(), sal = fm[0];
    const valor = (t) => { const p = DATOS.precio[t.id]; if (typeof p === "number") return String(p).replace(".", ","); return t === sal && DATOS.salario ? String(DATOS.salario).replace(".", ",") : ""; };
    const grupos = []; TARIFAS.forEach(t => { let g = grupos.find(x => x.n === t.grupo); if (!g) grupos.push(g = { n: t.grupo, ts: [] }); g.ts.push(t); });
    $("gan-ajustes").innerHTML = `<div class="gan-aj-resumen" id="gan-aj-resumen" aria-live="polite"></div>
      <details class="gan-checks gan-precios" open><summary>${esc(T("Lo que cobras tú"))}</summary>
        <p class="ayuda">${esc(T("Cada persona cobra distinto (antigüedad, horas sindicales…). Pon tu importe donde no te cuadre la tabla; si lo dejas vacío, se usa el de la tabla."))}</p>
        ${grupos.map(g => `<div class="gan-precios-grupo ${zonaTxt(g.n) ? "z-" + zonaTxt(g.n) : ""}${/festiv/i.test(g.n || "") ? " festiva" : ""}">${g.n ? `<h4>${/festiv/i.test(g.n) ? SELLO_FEST : ""}${esc(TD(g.n))}</h4>` : ""}${g.ts.map(t => `<label class="gan-precio${esPlaza(t) ? " gan-placa" : ""}${esFest(t) ? " gan-festiva" : ""}"><span>${zonaHTML(t)}${esPlaza(t) ? SENAL_P : ""}${esc(TD(t.concepto))}<small>${esc(UNIDAD()[t.unidad])}${t === sal ? " · " + esc(T("con antigüedad")) : ""}</small></span>
          <input inputmode="decimal" data-precio="${t.id}" value="${esc(valor(t))}" placeholder="${esc(base(t) ? precio(base(t)) : T("tu precio"))}" aria-label="${esc(TD(t.concepto) + " · " + UNIDAD()[t.unidad])}"></label>`).join("")}</div>`).join("")}
      </details>
      ${fm.length ? `<fieldset class="gan-checks"><legend>${esc(T("Lo que cobro fijo cada mes"))}</legend>${fm.map(t => `<label class="check"><input type="checkbox" data-fijo="${t.id}" ${cobraFijo(t) ? "checked" : ""}><span>${esc(TD(t.concepto))} · ${esc(precio(imp(t)))}</span></label>`).join("")}</fieldset>` : ""}
      <fieldset class="gan-checks gan-inicio"><legend>${esc(T("Al abrir «Mis incentivos», enséñame"))}</legend><div class="gan-cal-rapido">${[["", T("Lo último que miré")], ["dia", T("Día")], ["semana", T("Semana")], ["mes", T("Mes")], ["km", T("Km")]].map(([k, n]) => `<label class="filtro ${(DATOS.inicio || "") === k ? "activo" : ""}"><input type="radio" name="gan-inicio" value="${k}" ${(DATOS.inicio || "") === k ? "checked" : ""}>${esc(n)}</label>`).join("")}</div></fieldset>
      ${vs.length ? `<fieldset class="gan-checks"><legend>${esc(T("Conceptos que uso"))}</legend><p class="ayuda">${esc(T("Quita los que no usas nunca: salen de «Día» y no cuentan en los totales."))}</p>${vs.map(t => `<label class="check"><input type="checkbox" data-ver="${t.id}" ${DATOS.oculto[t.id] ? "" : "checked"}><span>${esc(TD(t.concepto))}${t.grupo && !t.concepto.includes(t.grupo) ? ` <small>· ${esc(TD(t.grupo))}</small>` : ""}</span></label>`).join("")}</fieldset>` : ""}`;
    const v = $("gan-ajustes");
    v.querySelectorAll("[data-precio]").forEach(i => i.onchange = () => {
      const id = i.dataset.precio, txt = String(i.value).trim(), n = parseFloat(txt.replace(",", "."));
      if (!txt) delete DATOS.precio[id]; else if (Number.isFinite(n) && n >= 0 && n < 100000) DATOS.precio[id] = Math.round(n * 1e8) / 1e8; else { i.value = valor(TARIFAS.find(t => String(t.id) === id)); return msg(T("Escribe solo el número, por ejemplo 12,50."), true); }
      if (sal && id === String(sal.id)) DATOS.salario = ""; // el salario va ya con los demás importes
      guarda(); msg(T("Guardado.")); pintaResumenAj();
      v.querySelectorAll("[data-fijo]").forEach(c => { const t = TARIFAS.find(x => String(x.id) === c.dataset.fijo); c.nextElementSibling.textContent = TD(t.concepto) + " · " + precio(imp(t)); });
    });
    v.querySelectorAll("[data-fijo]").forEach(i => i.onchange = () => { DATOS.fijo[i.dataset.fijo] = i.checked; guarda(); pintaResumenAj(); });
    v.querySelectorAll("[name=gan-inicio]").forEach(i => i.onchange = () => { DATOS.inicio = i.value; guarda(); msg(T("Guardado.")); v.querySelectorAll(".gan-inicio .filtro").forEach(f => f.classList.toggle("activo", f.querySelector("input").checked)); });
    v.querySelectorAll("[data-ver]").forEach(i => i.onchange = () => { if (i.checked) delete DATOS.oculto[i.dataset.ver]; else DATOS.oculto[i.dataset.ver] = true; guarda(); pintaResumenAj(); });
    pintaResumenAj(); pintaCalendario();
  }

  // ---------- Descargar por semanas o días (calendario) ----------
  let CAL = "", ELEGIDOS = new Set();
  function pintaCalendario() {
    const caja = $("gan-descarga"); if (!caja) return;
    const m = CAL || hoy().slice(0, 7), [a, mm] = m.split("-").map(Number), ini = lunesDe(m + "-01");
    const semanas = []; for (let l = ini; l.slice(0, 7) <= m || semanas.length === 0; l = suma(l, 7)) { if (l.slice(0, 7) > m) break; semanas.push(l); }
    const nombres = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(LOC, { weekday: "narrow" }));
    const hay = (f) => DATOS.dias[f] && Object.keys(DATOS.dias[f]).length;
    const n = ELEGIDOS.size, conDatos = [...ELEGIDOS].filter(hay).length;
    caja.innerHTML = `<h3 class="gan-sub">${esc(T("Descargar en PDF"))}</h3>
      <p class="ayuda">${esc(T("Toca los días o la semana entera (el botón de la izquierda) y descarga solo eso."))}</p>
      <div class="gan-nav"><button type="button" class="btn-ic" data-cmes="-1" aria-label="${esc(T("Mes anterior"))}">${icono("izq")}</button>
        <b class="gan-fecha"><span>${esc(fMes(m))}</span></b>
        <button type="button" class="btn-ic" data-cmes="1" aria-label="${esc(T("Mes siguiente"))}">${icono("der")}</button></div>
      <div class="gan-cal-rapido"><button type="button" class="filtro" data-crap="estasem">${esc(T("Esta semana"))}</button><button type="button" class="filtro" data-crap="pasada">${esc(T("La semana pasada"))}</button><button type="button" class="filtro" data-crap="mes">${esc(T("Todo el mes"))}</button>${n ? `<button type="button" class="filtro" data-crap="nada">${esc(T("Quitar"))}</button>` : ""}</div>
      <div class="gan-cal" role="grid" aria-label="${esc(fMes(m))}">
        <span></span>${nombres.map(x => `<span class="gan-cal-cab">${esc(x)}</span>`).join("")}
        ${semanas.map((l, i) => { const ds = Array.from({ length: 7 }, (_, k) => suma(l, k)), todas = ds.every(d => ELEGIDOS.has(d));
          return `<button type="button" class="gan-cal-sem ${todas ? "sel" : ""}" data-csem="${l}" aria-pressed="${todas}" aria-label="${esc(T("Semana {n}", { n: semDe(l).n }) + ", " + T("Del {a} al {b}", { a: fDia(ds[0]), b: fDia(ds[6]) }))}">${esc(T("S{n}", { n: semDe(l).n }))}</button>` +
            ds.map(d => `<button type="button" class="gan-cal-dia ${d.slice(0, 7) !== m ? "fuera" : ""} ${ELEGIDOS.has(d) ? "sel" : ""} ${hay(d) ? "con" : ""} ${d === hoy() ? "hoy" : ""}" data-cdia="${d}" aria-pressed="${ELEGIDOS.has(d)}" aria-label="${esc(fDia(d, true))}">${+d.slice(8)}</button>`).join(""); }).join("")}
      </div>
      <p class="gan-cal-ley"><span class="gan-cal-dia con"></span>${esc(T("con algo apuntado"))}</p>
      ${idiomaPDF()}<div class="botones"><button class="btn" id="gan-pdf-elegidos" ${conDatos ? "" : "disabled"}>${icono("descargar", "p")}${esc(n ? T("Descargar {n} días elegidos (PDF)", { n }) : T("Elige días o semanas"))}</button></div>
      ${n && !conDatos ? `<p class="ayuda">${esc(T("En los días elegidos no hay nada apuntado."))}</p>` : ""}`;
    const semana = (l) => Array.from({ length: 7 }, (_, k) => suma(l, k));
    const pon = (ds) => { const todas = ds.every(d => ELEGIDOS.has(d)); ds.forEach(d => todas ? ELEGIDOS.delete(d) : ELEGIDOS.add(d)); pintaCalendario(); };
    caja.querySelectorAll("[data-cmes]").forEach(b => b.onclick = () => { CAL = iso(new Date(a, mm - 1 + +b.dataset.cmes, 1)).slice(0, 7); pintaCalendario(); });
    caja.querySelectorAll("[data-csem]").forEach(b => b.onclick = () => pon(semana(b.dataset.csem)));
    caja.querySelectorAll("[data-cdia]").forEach(b => b.onclick = () => { const d = b.dataset.cdia; ELEGIDOS.has(d) ? ELEGIDOS.delete(d) : ELEGIDOS.add(d); pintaCalendario(); });
    caja.querySelectorAll("[data-crap]").forEach(b => b.onclick = () => {
      const k = b.dataset.crap; ELEGIDOS = new Set();
      if (k === "estasem") { semana(lunesDe(hoy())).forEach(d => ELEGIDOS.add(d)); CAL = hoy().slice(0, 7); }
      if (k === "pasada") { const l = suma(lunesDe(hoy()), -7); semana(l).forEach(d => ELEGIDOS.add(d)); CAL = l.slice(0, 7); }
      if (k === "mes") { const dm = new Date(a, mm, 0).getDate(); for (let i = 1; i <= dm; i++) ELEGIDOS.add(`${m}-${String(i).padStart(2, "0")}`); }
      pintaCalendario();
    });
    $("gan-pdf-elegidos").onclick = () => { const ds = [...ELEGIDOS].sort(), l = lunesDe(ds[0]); descarga(ds, ds.length === 1 ? ds[0] : ds.length === 7 && ds.join() === diasDe(l).join() ? nombreSem(l) : ds[0] + "-a-" + ds[ds.length - 1]); };
  }

  // ---------- PDF ----------
  // v242 (lo pidió Lorena, 29/11/2026): más limpio (sin el desglose por conceptos: días, totales y km a la vista) y en el idioma
  // que se elija al descargar. Los textos van aquí mismo (no dependen de internet ni de «traducir»). Árabe y serbio no:
  // la letra del PDF (Helvetica) no tiene esas letras. El rumano y el polaco sí (config.js, «EXTRA»).
  // Lleva dentro (en la «marca») los días que salen, para poder recuperarlos con «Recuperar una copia» (igual que antes).
  const MARCA = "%CCOO-GANANCIAS:";
  const PDF_NOMBRE = { es: "Español", ca: "Català", en: "English", ro: "Română", fr: "Français", pt: "Português", de: "Deutsch", pl: "Polski" };
  const PDF_TXT = {
    es: { ndias1: "1 día apuntado", dia: "Día", kmcol: "Km", ganas: "Lo que ganas", subtotal: "Total de la semana", libre: "Libre", ndias: "{n} días apuntados", app: "Mis incentivos", sem: "Semana {n} de {a}", sems: "Semanas {a} a {b} de {y}", todo: "Todo lo apuntado", elegidos: "Días elegidos", del: "Del {a} al {b}", hecho: "Hecho el {f}",
      ley: "Verde: lo que ganas · Azul: cobro semanal · Gris: en la nómina de fin de mes", vacio: "No hay nada apuntado en esos días.", bsem: "Semana {n} de {a} · del {d1} al {d2}",
      libres: "Días libres: {l}", sinkm: "Sin kilómetros", km: "Kilómetros", totkm: "Total con kilómetros", cobro: "Cobro semanal", nomina: "En la nómina de fin de mes", cat: "{c} en Cataluña a 0 €",
      mes: "Cuentas del mes", estos: "Todos estos días", nominames: "En la nómina de fin de mes (salario, nocturnidad, ADR fijo)", fotos: "Al final va la hoja de trabajo de la semana ({n}).",
      hoja: "Hoja de trabajo · semana {n} de {a}", hojapag: " · página {i} de {t}", pie1: "Orientativo y en bruto (antes de impuestos y descuentos): mira tu nómina.",
      pie2: "Para volver a cargar estos días: Mis incentivos > Ajustes > Recuperar una copia.", totdia: "Total del día", z_nac: "nacional", z_int: "internacional", ennom: "en la nómina", concepto: "Concepto", unidades: "Unidades", precio: "Precio", importe: "Importe", extras: "Incentivos", kmfila: "Kilómetros pagados", totsem: "Total de la semana", resmes: "Resumen", nomaparte: "Va en la nómina de fin de mes (no se suma aquí)", u_dia: "día", u_noche: "noche", u_finde: "fin de semana", u_vez: "vez", u_hora: "hora", u_km: "km", u_minuto: "hora", u_mes: "mes", tope: "con tope al mes", pag: "Página {i} de {t}" },
    ca: { ndias1: "1 dia apuntat", dia: "Dia", kmcol: "Km", ganas: "El que guanyes", subtotal: "Total de la setmana", libre: "Lliure", ndias: "{n} dies apuntats", app: "Els meus incentius", sem: "Setmana {n} de {a}", sems: "Setmanes {a} a {b} de {y}", todo: "Tot el que s'ha apuntat", elegidos: "Dies triats", del: "Del {a} al {b}", hecho: "Fet el {f}",
      ley: "Verd: el que guanyes · Blau: cobrament setmanal · Gris: a la nòmina de final de mes", vacio: "No hi ha res apuntat en aquests dies.", bsem: "Setmana {n} de {a} · del {d1} al {d2}",
      libres: "Dies lliures: {l}", sinkm: "Sense quilòmetres", km: "Quilòmetres", totkm: "Total amb quilòmetres", cobro: "Cobrament setmanal", nomina: "A la nòmina de final de mes", cat: "{c} a Catalunya a 0 €",
      mes: "Comptes del mes", estos: "Tots aquests dies", nominames: "A la nòmina de final de mes (salari, nocturnitat, ADR fix)", fotos: "Al final hi ha el full de treball de la setmana ({n}).",
      hoja: "Full de treball · setmana {n} de {a}", hojapag: " · pàgina {i} de {t}", pie1: "Orientatiu i en brut (abans d'impostos i descomptes): mira la teva nòmina.",
      pie2: "Per tornar a carregar aquests dies: Els meus incentius > Ajustos > Recuperar una còpia.", totdia: "Total del dia", z_nac: "nacional", z_int: "internacional", ennom: "a la nòmina", concepto: "Concepte", unidades: "Unitats", precio: "Preu", importe: "Import", extras: "Incentius", kmfila: "Quilòmetres pagats", totsem: "Total de la setmana", resmes: "Resum", nomaparte: "Va a la nòmina de final de mes (no se suma aquí)", u_dia: "dia", u_noche: "nit", u_finde: "cap de setmana", u_vez: "vegada", u_hora: "hora", u_km: "km", u_minuto: "hora", u_mes: "mes", tope: "amb límit al mes", pag: "Pàgina {i} de {t}" },
    en: { ndias1: "1 day recorded", dia: "Day", kmcol: "Km", ganas: "What you earn", subtotal: "Week total", libre: "Day off", ndias: "{n} days recorded", app: "My incentives", sem: "Week {n} of {a}", sems: "Weeks {a} to {b} of {y}", todo: "Everything recorded", elegidos: "Chosen days", del: "From {a} to {b}", hecho: "Made on {f}",
      ley: "Green: what you earn · Blue: weekly pay · Grey: in the end-of-month payslip", vacio: "Nothing recorded on those days.", bsem: "Week {n} of {a} · {d1} to {d2}",
      libres: "Days off: {l}", sinkm: "Without kilometres", km: "Kilometres", totkm: "Total with kilometres", cobro: "Weekly pay", nomina: "In the end-of-month payslip", cat: "{c} in Catalonia at 0 €",
      mes: "Month totals", estos: "All these days", nominames: "In the end-of-month payslip (salary, night work, fixed ADR)", fotos: "The week's work sheet is at the end ({n}).",
      hoja: "Work sheet · week {n} of {a}", hojapag: " · page {i} of {t}", pie1: "Approximate and gross (before tax and deductions): check your payslip.",
      pie2: "To load these days again: My incentives > Settings > Restore a copy.", totdia: "Day total", z_nac: "national", z_int: "international", ennom: "in the payslip", concepto: "Item", unidades: "Units", precio: "Rate", importe: "Amount", extras: "Incentives", kmfila: "Paid kilometres", totsem: "Week total", resmes: "Summary", nomaparte: "Goes in the end-of-month payslip (not added here)", u_dia: "day", u_noche: "night", u_finde: "weekend", u_vez: "time", u_hora: "hour", u_km: "km", u_minuto: "hour", u_mes: "month", tope: "with a monthly cap", pag: "Page {i} of {t}" },
    ro: { ndias1: "1 zi notată", dia: "Ziua", kmcol: "Km", ganas: "Ce câștigi", subtotal: "Totalul săptămânii", libre: "Liber", ndias: "{n} zile notate", app: "Stimulentele mele", sem: "Săptămâna {n} din {a}", sems: "Săptămânile {a}–{b} din {y}", todo: "Tot ce este notat", elegidos: "Zilele alese", del: "De la {a} până la {b}", hecho: "Făcut pe {f}",
      ley: "Verde: ce câștigi · Albastru: plata săptămânală · Gri: în salariul de la sfârșitul lunii", vacio: "Nu este nimic notat în acele zile.", bsem: "Săptămâna {n} din {a} · {d1} – {d2}",
      libres: "Zile libere: {l}", sinkm: "Fără kilometri", km: "Kilometri", totkm: "Total cu kilometri", cobro: "Plata săptămânală", nomina: "În salariul de la sfârșitul lunii", cat: "{c} în Catalonia la 0 €",
      mes: "Socoteala lunii", estos: "Toate aceste zile", nominames: "În salariul de la sfârșitul lunii (salariu, spor de noapte, ADR fix)", fotos: "La sfârșit este foaia de lucru a săptămânii ({n}).",
      hoja: "Foaie de lucru · săptămâna {n} din {a}", hojapag: " · pagina {i} din {t}", pie1: "Orientativ și brut (înainte de impozite și rețineri): verifică fluturașul de salariu.",
      pie2: "Pentru a încărca din nou aceste zile: Stimulentele mele > Setări > Recuperează o copie.", totdia: "Totalul zilei", z_nac: "național", z_int: "internațional", ennom: "în salariu", concepto: "Concept", unidades: "Unități", precio: "Preț", importe: "Sumă", extras: "Stimulente", kmfila: "Kilometri plătiți", totsem: "Totalul săptămânii", resmes: "Rezumat", nomaparte: "Intră în salariul de la sfârșitul lunii (nu se adună aici)", u_dia: "zi", u_noche: "noapte", u_finde: "weekend", u_vez: "dată", u_hora: "oră", u_km: "km", u_minuto: "oră", u_mes: "lună", tope: "cu plafon lunar", pag: "Pagina {i} din {t}" },
    fr: { ndias1: "1 jour noté", dia: "Jour", kmcol: "Km", ganas: "Ce que tu gagnes", subtotal: "Total de la semaine", libre: "Repos", ndias: "{n} jours notés", app: "Mes primes", sem: "Semaine {n} de {a}", sems: "Semaines {a} à {b} de {y}", todo: "Tout ce qui est noté", elegidos: "Jours choisis", del: "Du {a} au {b}", hecho: "Fait le {f}",
      ley: "Vert : ce que tu gagnes · Bleu : paiement hebdomadaire · Gris : sur la fiche de paie de fin de mois", vacio: "Rien n'est noté ces jours-là.", bsem: "Semaine {n} de {a} · du {d1} au {d2}",
      libres: "Jours de repos : {l}", sinkm: "Sans kilomètres", km: "Kilomètres", totkm: "Total avec kilomètres", cobro: "Paiement hebdomadaire", nomina: "Sur la fiche de paie de fin de mois", cat: "{c} en Catalogne à 0 €",
      mes: "Comptes du mois", estos: "Tous ces jours", nominames: "Sur la fiche de paie de fin de mois (salaire, travail de nuit, ADR fixe)", fotos: "La feuille de travail de la semaine est à la fin ({n}).",
      hoja: "Feuille de travail · semaine {n} de {a}", hojapag: " · page {i} sur {t}", pie1: "Indicatif et brut (avant impôts et retenues) : vérifie ta fiche de paie.",
      pie2: "Pour recharger ces jours : Mes primes > Réglages > Récupérer une copie.", totdia: "Total du jour", z_nac: "national", z_int: "international", ennom: "sur la fiche de paie", concepto: "Élément", unidades: "Unités", precio: "Prix", importe: "Montant", extras: "Primes", kmfila: "Kilomètres payés", totsem: "Total de la semaine", resmes: "Résumé", nomaparte: "Va sur la fiche de paie de fin de mois (non ajouté ici)", u_dia: "jour", u_noche: "nuit", u_finde: "week-end", u_vez: "fois", u_hora: "heure", u_km: "km", u_minuto: "heure", u_mes: "mois", tope: "avec plafond mensuel", pag: "Page {i} sur {t}" },
    pt: { ndias1: "1 dia registado", dia: "Dia", kmcol: "Km", ganas: "O que ganhas", subtotal: "Total da semana", libre: "Folga", ndias: "{n} dias registados", app: "Os meus incentivos", sem: "Semana {n} de {a}", sems: "Semanas {a} a {b} de {y}", todo: "Tudo o que foi registado", elegidos: "Dias escolhidos", del: "De {a} a {b}", hecho: "Feito em {f}",
      ley: "Verde: o que ganhas · Azul: pagamento semanal · Cinzento: no recibo de fim do mês", vacio: "Não há nada registado nesses dias.", bsem: "Semana {n} de {a} · de {d1} a {d2}",
      libres: "Dias de folga: {l}", sinkm: "Sem quilómetros", km: "Quilómetros", totkm: "Total com quilómetros", cobro: "Pagamento semanal", nomina: "No recibo de fim do mês", cat: "{c} na Catalunha a 0 €",
      mes: "Contas do mês", estos: "Todos estes dias", nominames: "No recibo de fim do mês (salário, trabalho noturno, ADR fixo)", fotos: "No fim vai a folha de trabalho da semana ({n}).",
      hoja: "Folha de trabalho · semana {n} de {a}", hojapag: " · página {i} de {t}", pie1: "Orientativo e em bruto (antes de impostos e descontos): confirma no teu recibo.",
      pie2: "Para voltar a carregar estes dias: Os meus incentivos > Definições > Recuperar uma cópia.", totdia: "Total do dia", z_nac: "nacional", z_int: "internacional", ennom: "no recibo de vencimento", concepto: "Conceito", unidades: "Unidades", precio: "Preço", importe: "Montante", extras: "Incentivos", kmfila: "Quilómetros pagos", totsem: "Total da semana", resmes: "Resumo", nomaparte: "Vai no recibo de vencimento do fim do mês (não se soma aqui)", u_dia: "dia", u_noche: "noite", u_finde: "fim de semana", u_vez: "vez", u_hora: "hora", u_km: "km", u_minuto: "hora", u_mes: "mês", tope: "com limite mensal", pag: "Página {i} de {t}" },
    de: { ndias1: "1 Tag eingetragen", dia: "Tag", kmcol: "Km", ganas: "Was du verdienst", subtotal: "Summe der Woche", libre: "Frei", ndias: "{n} Tage eingetragen", app: "Meine Zulagen", sem: "Woche {n} von {a}", sems: "Wochen {a} bis {b} von {y}", todo: "Alles Eingetragene", elegidos: "Gewählte Tage", del: "Vom {a} bis {b}", hecho: "Erstellt am {f}",
      ley: "Grün: was du verdienst · Blau: wöchentliche Zahlung · Grau: in der Lohnabrechnung am Monatsende", vacio: "An diesen Tagen ist nichts eingetragen.", bsem: "Woche {n} von {a} · {d1} bis {d2}",
      libres: "Freie Tage: {l}", sinkm: "Ohne Kilometer", km: "Kilometer", totkm: "Gesamt mit Kilometern", cobro: "Wöchentliche Zahlung", nomina: "In der Lohnabrechnung am Monatsende", cat: "{c} in Katalonien zu 0 €",
      mes: "Monatsrechnung", estos: "Alle diese Tage", nominames: "In der Lohnabrechnung am Monatsende (Gehalt, Nachtarbeit, feste ADR-Zulage)", fotos: "Am Ende folgt der Arbeitsbogen der Woche ({n}).",
      hoja: "Arbeitsbogen · Woche {n} von {a}", hojapag: " · Seite {i} von {t}", pie1: "Ungefähr und brutto (vor Steuern und Abzügen): prüfe deine Lohnabrechnung.",
      pie2: "Um diese Tage wieder zu laden: Meine Zulagen > Einstellungen > Kopie wiederherstellen.", totdia: "Tagessumme", z_nac: "national", z_int: "international", ennom: "in der Lohnabrechnung", concepto: "Posten", unidades: "Menge", precio: "Satz", importe: "Betrag", extras: "Zulagen", kmfila: "Bezahlte Kilometer", totsem: "Summe der Woche", resmes: "Übersicht", nomaparte: "Kommt in die Lohnabrechnung zum Monatsende (hier nicht mitgezählt)", u_dia: "Tag", u_noche: "Nacht", u_finde: "Wochenende", u_vez: "Mal", u_hora: "Stunde", u_km: "km", u_minuto: "Stunde", u_mes: "Monat", tope: "mit Monatsgrenze", pag: "Seite {i} von {t}" },
    pl: { dia: "Dzień", kmcol: "Km", ganas: "Ile zarabiasz", subtotal: "Razem w tygodniu", libre: "Wolne", ndias: "Zapisane dni: {n}", app: "Moje dodatki", sem: "Tydzień {n} z {a}", sems: "Tygodnie {a}–{b} z {y}", todo: "Wszystko, co zapisane", elegidos: "Wybrane dni", del: "{a} – {b}", hecho: "Utworzono {f}",
      ley: "Zielony: ile zarabiasz · Niebieski: wypłata tygodniowa · Szary: w pensji na koniec miesiąca", vacio: "W tych dniach nic nie zapisano.", bsem: "Tydzień {n} z {a} · {d1} – {d2}",
      libres: "Dni wolne: {l}", sinkm: "Bez kilometrów", km: "Kilometry", totkm: "Razem z kilometrami", cobro: "Wypłata tygodniowa", nomina: "W pensji na koniec miesiąca", cat: "{c} w Katalonii po 0 €",
      mes: "Rozliczenie miesiąca", estos: "Wszystkie te dni", nominames: "W pensji na koniec miesiąca (pensja, praca nocna, stały ADR)", fotos: "Na końcu jest karta pracy z tygodnia ({n}).",
      hoja: "Karta pracy · tydzień {n} z {a}", hojapag: " · strona {i} z {t}", pie1: "Orientacyjnie i brutto (przed podatkami i potrąceniami): sprawdź swój pasek wypłaty.",
      pie2: "Aby znów wczytać te dni: Moje dodatki > Ustawienia > Odzyskaj kopię.", totdia: "Razem za dzień", z_nac: "krajowy", z_int: "międzynarodowy", ennom: "w pensji", concepto: "Składnik", unidades: "Ilość", precio: "Stawka", importe: "Kwota", extras: "Dodatki", kmfila: "Płatne kilometry", totsem: "Razem w tygodniu", resmes: "Podsumowanie", nomaparte: "Wchodzi do wypłaty na koniec miesiąca (nie liczy się tutaj)", u_dia: "dzień", u_noche: "noc", u_finde: "weekend", u_vez: "raz", u_hora: "godz.", u_km: "km", u_minuto: "godz.", u_mes: "mies.", tope: "z limitem miesięcznym", pag: "Strona {i} z {t}" } };
  // Idioma del PDF: el que se elige al descargar (solo mientras la página está abierta: no se guarda nada); si no, el de la web si se puede, y si no, español
  let PDF_IDI = "", LETRA = null;
  // v246 (lo pidió Lorena: «la traducción rumana que sea en todo»): los nombres de los conceptos (los pone el panel)
  // también van traducidos en el PDF. Se piden a la función «traducir» (la misma que usa la web) para el idioma del PDF
  // y se quedan en memoria mientras la página está abierta. Sin conexión, los nombres salen en español como antes.
  const TRAD_PDF = {};
  const tradPDF = async (idi) => {
    if (!idi || idi === "es" || TRAD_PDF[idi]) return;
    if (idi === miIdioma() && Object.keys(MAPA).length) { TRAD_PDF[idi] = MAPA; return; }
    try {
      const r = await Promise.race([sb.functions.invoke("traducir", { body: { modo: "textos", grupo: "ganancias", idioma: idi } }), new Promise(ok => setTimeout(() => ok(null), 4000))]);
      if (r && !r.error && r.data && r.data.textos) TRAD_PDF[idi] = fija(idi, r.data.textos);
    } catch (_) {}
  };
  const pdfIdi = () => PDF_IDI || (PDF_TXT[miIdioma()] ? miIdioma() : "es");
  const pdfT = (idi, k, v) => ((PDF_TXT[idi] || PDF_TXT.es)[k] || PDF_TXT.es[k]).replace(/\{(\w+)\}/g, (m, x) => v && v[x] != null ? v[x] : m);
  const idiomaPDF = () => `<label class="gan-pdf-idioma"><span>${esc(T("Idioma del PDF"))}</span><select data-pdf-idioma>${Object.entries(PDF_NOMBRE).map(([k, n]) => `<option value="${k}" lang="${k}"${k === pdfIdi() ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>${PDF_TXT[miIdioma() || "es"] ? "" : `<p class="ayuda">${esc(T("En árabe y en serbio no se puede: la letra del PDF no tiene esas letras."))}</p>`}`;
  // op.titulo: encabezado grande propio; op.mes: «AAAA-MM» para las cuentas del mes; op.fotos: la hoja de trabajo
  function hazPDF(elegidos, op = {}) {
    const idi = op.idioma || pdfIdi(), P = (k, v) => pdfT(idi, k, v);
    // En el PDF el dinero siempre con «€» detrás (en rumano, Intl pone «EUR»)
    const eur = (n) => (Math.round(n * 100) / 100).toLocaleString(LOC, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
    const locAntes = LOC, mapaAntes = MAPA; LOC = idi === "es" ? "es-ES" : LOCALES[idi] || "es-ES"; MAPA = idi === "es" ? {} : TRAD_PDF[idi] || (idi === miIdioma() ? mapaAntes : {});
    try {
      const c = calcula(), L = [], todos = !elegidos;
      const dias = (elegidos || Object.keys(DATOS.dias)).filter(f => c[f]?.lineas.length).sort();
      // Colores de la web: rojo del logo en la cabecera; verde = lo que ganas, azul = cobro semanal, gris = en la nómina
      const ROJO = [0.671, 0.063, 0.071], VERDE = [0.106, 0.498, 0.231], AZUL = [0.118, 0.31, 0.612], GRIS = [0.42, 0.42, 0.42], OSCURO = [0.27, 0.27, 0.27], NEGRO = [0.082, 0.098, 0.118];
      const ROSA = [0.984, 0.925, 0.925], CLARO = [0.957, 0.953, 0.937], VERDE_S = [0.91, 0.961, 0.925], RAYA = [0.85, 0.84, 0.82];
      const X = LOGO ? 70 : 0;
      // Cuentas de unos días: sem = cobro semanal (sin la nómina), e = dinero de los km, km = todos los km, kp = pagados, kc = Cataluña
      const tot = (ds, nom) => { const r = resumen(c, ds), e = kmEur(ds); return { sem: r.semanal, e, con: Math.round((r.semanal + e) * 100) / 100, km: kmDe(ds), kp: kmDe(ds, "pag"), kc: kmDe(ds, "cat"), nom: nom ?? r.mensual, n: r.apuntados }; };
      const semanas = [...new Set(dias.map(lunesDe))].map(l => { const ds = dias.filter(f => lunesDe(f) === l); return { l, w: semDe(l), ds, t: tot(ds), libres: diasDe(l).filter(f => DATOS.libres[f] && (!elegidos || elegidos.includes(f)) && !(c[f] && c[f].lineas.length)) }; });
      const T0 = op.mes ? tot(dias, cuentasMes(c, op.mes).nomina) : tot(dias);
      const corto = (f) => fDia(f), rango = (l) => fDia(l) + " – " + fDia(suma(l, 6));
      // ----- Cabecera -----
      L.push({ banda: P("app") + " · Sección Sindical CCOO Calsina Carré", color: ROJO, tam: 13, x: X }, ["", 4]);
      const ws = [...new Set(dias.map(f => { const w = semDe(f); return w.n + "|" + w.a; }))];
      if (op.mes) L.push([fMes(op.mes).replace(/^./, ch => ch.toUpperCase()), 22, true, X, ROJO]);
      else if (op.titulo) L.push([op.titulo, 22, true, X, ROJO]);
      else if (dias.length && !todos) { const [n1, a1] = ws[0].split("|"), [n2, a2] = ws[ws.length - 1].split("|"); L.push([ws.length === 1 ? P("sem", { n: n1, a: a1 }) : P("sems", { a: n1, b: n2, y: a2 }), 22, true, X, ROJO]); }
      else L.push([todos ? P("todo") : P("elegidos"), 22, true, X, ROJO]);
      if (dias.length) L.push([P("del", { a: fDia(dias[0], true), b: fDia(dias[dias.length - 1], true) }), 11, true]);
      L.push([P("hecho", { f: new Date().toLocaleString(LOC, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) }), 9, false, 0, GRIS], ["", 8]);
      if (!dias.length) L.push([P("vacio")]);
      const hueco = (alto) => L.push({ fila: [], alto });
      if (dias.length) {
        // v243 (Lorena eligió el B1 de 5 diseños: «que se parezca a una nómina, por cada semana»):
        // cada semana con su banda oscura (para que se vea dónde empieza), los incentivos como los devengos de una nómina
        // (concepto, unidades, precio, importe), los km y el total de la semana en verde; el rojo, solo en el total final.
        // Lo de la nómina de fin de mes va aparte, en azul, y no se suma.
        const AZUL_S = [0.906, 0.933, 0.976], PIZARRA = [0.2, 0.235, 0.29], CAB = [0.89, 0.886, 0.867], cortaT = (t, n) => t.length > n ? t.slice(0, n - 1) + "…" : t;
        const XU = 290, XP = 420, XI = 505, orden = (ps) => ps.sort((a, b) => TARIFAS.indexOf(a.t) - TARIFAS.indexOf(b.t));
        const cab = () => L.push({ fila: [{ t: P("concepto"), x: 10, tam: 8.5, neg: true, color: OSCURO }, { t: P("unidades"), a: "r", x: XU, tam: 8.5, neg: true, color: OSCURO }, { t: P("precio"), a: "r", x: XP, tam: 8.5, neg: true, color: OSCURO }, { t: P("importe"), a: "r", x: XI, tam: 8.5, neg: true, color: OSCURO }], alto: 19, fondo: CAB });
        const uni = (t, n) => t.unidad === "minuto" ? horasMin(n) : t.unidad === "hora" ? n.toLocaleString(LOC, { maximumFractionDigits: 2 }) + " h" : t.unidad === "km" ? kmTxt(n) : n.toLocaleString(LOC, { maximumFractionDigits: 2 });
        const pre = (t, p) => (t.unidad === "minuto" ? eur(p * 60) : p < 1 ? p.toLocaleString(LOC, { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + " €" : eur(p)) + " / " + P("u_" + t.unidad);
        // Una línea por concepto: p = { t, n, imp, tope } de resumen(); el precio sale de lo cobrado (por si cambió a mitad)
        // Nombre del concepto en el idioma del PDF (y la zona, si el nombre no la dice ya)
        const nomPDF = (t) => { const z = zona(t); return TD(t.concepto) + (z && zonaTxt(t.concepto) !== z ? " (" + (z === "gb" ? "GB-CG-MA" : P("z_" + z)) + ")" : ""); };
        const fila = (p, ds, i, color, fondo, extra) => { const pr = p.n ? p.imp / p.n : imp(p.t, ds[0]);
          L.push({ fila: [{ t: cortaT(nomPDF(p.t), extra ? 40 - extra.length : 42) + (extra || "") + (p.tope ? " *" : ""), x: 10, tam: 9.5, color }, { t: uni(p.t, p.n), a: "r", x: XU, tam: 9.5, color }, { t: pre(p.t, pr), a: "r", x: XP, tam: 8, color: color || GRIS }, { t: eur(p.imp), a: "r", x: XI, tam: 9.5, neg: true, color }], alto: 18, fondo: fondo || (i % 2 ? CLARO : null) }); };
        const kmFila = (ds, i) => kmLista().filter(t => !kmCat(t)).forEach(t => { const n = ds.reduce((s, f) => s + num((DATOS.dias[f] || {})[t.id]), 0); if (!n) return; const e = ds.reduce((s, f) => s + num((DATOS.dias[f] || {})[t.id]) * imp(t, f), 0);
          fila({ t: { ...t, concepto: t.concepto || P("kmfila") }, n, imp: e }, ds, i); });
        const xsDe = (n) => n === 3 ? [10, 180, 350] : n === 2 ? [10, 260] : [10];
        // Total de la semana: en verde (lo que ganas), que se vea pero menos que el total final
        const verde = (cols) => { const xs = xsDe(cols.length);
          L.push({ fila: cols.map((k, i) => ({ t: k[0], x: xs[i], tam: 8.5, color: OSCURO })), alto: 17, fondo: VERDE_S });
          L.push({ fila: cols.map((k, i) => ({ t: k[1], x: xs[i], tam: i === cols.length - 1 ? 15 : 12, neg: true, color: VERDE })), alto: 25, fondo: VERDE_S, linea: VERDE }); };
        // Total final: la franja roja grande
        const franja = (cols) => { const xs = xsDe(cols.length);
          L.push({ fila: cols.map((k, i) => ({ t: k[0], x: xs[i], tam: 8.5, blanco: true })), alto: 17, fondo: ROJO });
          L.push({ fila: cols.map((k, i) => ({ t: k[1], x: xs[i], tam: i === cols.length - 1 ? 20 : 14, neg: true, blanco: true })), alto: 32, fondo: ROJO }); };
        const colsDe = (t, fin) => t.e > 0 ? [[P("extras"), eur(t.sem)], [P("km") + " (" + kmTxt(t.kp) + ")", "+" + eur(t.e)], [P("totkm"), eur(t.con)]] : [[fin ? P("extras") : P("totsem"), eur(t.sem)]];
        const nomBloque = (lista, total, txt) => { if (!(total > 0)) return;
          L.push({ fila: [{ t: P(txt), x: 10, tam: 9, neg: true, color: AZUL }, { t: eur(total), a: "r", x: XI, tam: 11, neg: true, color: AZUL }], alto: 22, fondo: AZUL_S });
          lista.forEach(p => fila(p, [p.f || dias[0]], 0, AZUL, AZUL_S));
          L.push({ fila: [{ t: P("nomaparte"), x: 10, tam: 8, color: AZUL }], alto: 16, fondo: AZUL_S }); };
        // v246 (lo pidió Lorena: «que se vea lo que has hecho todos esos días de esa semana»): día a día.
        // Cada día con su cabecera (fecha y total del día), una línea por cada cosa apuntada (lo de la nómina, en azul y sin sumar)
        // y sus km. Los días libres salen en una línea gris; los días sin nada no salen.
        // Lorena eligió la forma A (el día a día dentro de cada semana) y pidió que los días se distingan mejor:
        // cabecera del día más oscura con raya debajo y más aire entre un día y otro.
        const DIA_F = [0.835, 0.855, 0.89];
        const unDia = (f) => {
          if (!(c[f] && c[f].lineas.length)) { L.push({ fila: [{ t: fDia(f, true).replace(/^./, ch => ch.toUpperCase()), x: 10, tam: 9, color: GRIS }, { t: P("libre"), a: "r", x: XI, tam: 9, color: GRIS }], alto: 18, linea: RAYA }); hueco(12); return; }
          const r = c[f], ds = [f], aP = (l) => ({ t: l.t, n: l.pagadas, imp: l.imp, tope: l.tope });
          const sem = orden(r.lineas.filter(l => l.t.pago !== "Mensual").map(aP)), mens = orden(r.lineas.filter(l => l.t.pago === "Mensual").map(aP));
          const tDia = Math.round((r.semanal + kmEur(ds)) * 100) / 100, kc = kmDe(ds, "cat");
          L.push({ fila: [{ t: fDia(f, true).replace(/^./, ch => ch.toUpperCase()), x: 10, tam: 10.5, neg: true, color: NEGRO }, { t: P("totdia") + ": " + eur(tDia), a: "r", x: XI, tam: 9.5, neg: true, color: VERDE }], alto: 23, fondo: DIA_F, linea: PIZARRA, junto: 23 + 18 * 2 });
          sem.forEach((p, i) => fila(p, ds, i)); kmFila(ds, sem.length);
          mens.forEach(p => fila(p, ds, 0, AZUL, AZUL_S, " · " + P("ennom")));
          if (kc) L.push({ fila: [{ t: P("cat", { c: kmTxt(kc) }), x: 10, tam: 8.5, color: GRIS }], alto: 16 });
          hueco(12);
        };
        const diasSem = (s) => diasDe(s.l).filter(f => s.ds.includes(f) || s.libres.includes(f));
        const bandaSem = (s, txt) => L.push({ fila: [{ t: txt, x: 10, tam: 12, neg: true, blanco: true }, { t: rango(s.l) + "  ·  " + P(s.t.n === 1 && PDF_TXT[idi]?.ndias1 ? "ndias1" : "ndias", { n: s.t.n }), a: "r", x: XI, tam: 9, blanco: true }], alto: 26, fondo: PIZARRA, junto: 26 + 19 + 21 + 18 });
        semanas.forEach(s => {
          const r = resumen(c, s.ds), sem = orden(r.por.filter(p => p.t.pago !== "Mensual"));
          bandaSem(s, P("sem", { n: s.w.n, a: s.w.a }));
          cab();
          // El día a día solo en el PDF de la semana: el del mes sigue con las cuentas por conceptos (lo pidió Lorena)
          if (!op.mes) diasSem(s).forEach(unDia);
          else {
            sem.forEach((p, i) => fila(p, s.ds, i)); kmFila(s.ds, sem.length);
            if (s.t.kc) L.push({ fila: [{ t: P("cat", { c: kmTxt(s.t.kc) }), x: 10, tam: 8.5, color: GRIS }], alto: 16 });
            if (s.libres.length) L.push({ fila: [{ t: P("libres", { l: s.libres.map(corto).join(", ") }), x: 10, tam: 8.5, color: GRIS }], alto: 16 });
          }
          if (r.por.some(p => p.tope)) L.push({ fila: [{ t: "* " + P("tope"), x: 10, tam: 8, color: GRIS }], alto: 15 });
          hueco(4);
          // Una sola semana y sin mes: ese total es el final, va en rojo
          if (semanas.length === 1 && !op.mes) franja(colsDe(s.t, true)); else verde(colsDe(s.t));
          hueco(6);
          if (!op.mes) nomBloque([], s.t.nom, "nomina");
          hueco(18);
        });
        // Resumen de todo el periodo (si hay más de una semana, o es el mes)
        if (semanas.length > 1 || op.mes) {
          L.push({ fila: [{ t: (op.mes ? P("mes") : P("resmes")).toUpperCase(), x: 10, tam: 11, neg: true, color: ROJO }, { t: P(T0.n === 1 && PDF_TXT[idi]?.ndias1 ? "ndias1" : "ndias", { n: T0.n }) + (T0.km ? "  ·  " + kmTxt(T0.km) : ""), a: "r", x: XI, tam: 9, color: OSCURO }], alto: 24, fondo: ROSA });
          semanas.forEach(s => L.push({ fila: [{ t: P("sem", { n: s.w.n, a: s.w.a }), x: 10, tam: 9.5 }, { t: rango(s.l), x: 160, tam: 8.5, color: GRIS }, { t: eur(s.t.e > 0 ? s.t.con : s.t.sem), a: "r", x: XI, tam: 9.5, neg: true }], alto: 18, linea: RAYA }));
          hueco(4); franja(colsDe(T0, true));
          if (T0.kc) L.push({ fila: [{ t: P("cat", { c: kmTxt(T0.kc) }), x: 10, tam: 8.5, color: GRIS }], alto: 16 });
          hueco(8);
        }
        if (op.mes) { const k = cuentasMes(c, op.mes);
          nomBloque([...k.fijos.map(x => ({ t: x.t, n: 1, imp: x.imp, f: op.mes + "-01" })), ...k.r.por.filter(p => p.t.pago === "Mensual")], k.nomina, "nominames"); }
        else if (semanas.length > 1 && T0.nom > 0) L.push({ fila: [{ t: P("nomina"), x: 10, tam: 9, neg: true, color: AZUL }, { t: eur(T0.nom), a: "r", x: XI, tam: 11, neg: true, color: AZUL }], alto: 22, fondo: AZUL_S }, { fila: [{ t: P("nomaparte"), x: 10, tam: 8, color: AZUL }], alto: 16, fondo: AZUL_S });
      }
      hueco(10);
      if (op.fotos && op.fotos.length) L.push([P("fotos", { n: op.fotos.length }), 10, true], [""]);
      L.push([P("pie1"), 8, false, 0, GRIS], [P("pie2"), 8, false, 0, GRIS]);
      const datos = { app: "ccoo-ganancias", dias: Object.fromEntries((elegidos ? dias : Object.keys(DATOS.dias)).map(f => [f, DATOS.dias[f]])), libres: Object.fromEntries(Object.keys(DATOS.libres).filter(f => !elegidos || elegidos.includes(f)).map(f => [f, true])), salario: DATOS.salario, precio: DATOS.precio, oculto: DATOS.oculto, fijo: DATOS.fijo };
      return pdfSencillo(L, MARCA + btoa(unescape(encodeURIComponent(JSON.stringify(datos)))), { logo: LOGO, fotos: op.fotos, letra: LETRA, pagina: (i, t) => P("pag", { i, t }) });
    } finally { LOC = locAntes; MAPA = mapaAntes; }
  }
  // v88: enviar el PDF por WhatsApp u otra app con el menú de compartir del móvil (si el navegador lo permite con archivos)
  const puedeCompartir = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File(["x"], "x.pdf", { type: "application/pdf" })] })); } catch (_) { return false; } };
  const botonEnviar = (id) => puedeCompartir() ? `<button class="btn sec" id="${id}">${icono("compartir", "p")}${esc(T("Enviar por WhatsApp u otra app"))}</button>` : "";
  async function comparte(dias, nombre, op) {
    const nom = "mis-incentivos-" + nombre + ".pdf", f = new File([hazPDF(dias, op)], nom, { type: "application/pdf" });
    try { await navigator.share({ files: [f], title: nom }); } catch (e) { if (e && e.name !== "AbortError") descarga(dias, nombre, op); }
  }
  // v142 (petición n.º 13 del padre): PDF de la semana con las fotos de la hoja de trabajo al final (solo se leen, no se cambia nada)
  const binario = async (blob) => { const u = new Uint8Array(await blob.arrayBuffer()); let t = ""; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return t; };
  async function pdfSemana(dias, l) {
    await tradPDF(pdfIdi());
    const w = semDe(l), pag = await hojaLee(w), fotos = [];
    for (let i = 0; i < pag.length; i++) fotos.push({ jpeg: await binario(pag[i].blob), w: pag[i].w, h: pag[i].h, titulo: pdfT(pdfIdi(), "hoja", { n: w.n, a: w.a }) + (pag.length > 1 ? pdfT(pdfIdi(), "hojapag", { i: i + 1, t: pag.length }) : "") });
    return hazPDF(dias, { fotos });
  }
  function bajaArchivo(blob, nombre) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  // Pregunta dónde guardar: en el PC (Chrome/Edge) la ventana de «Guardar como»; en el móvil, Descargas u otra app (Archivos, Drive…)
  function preguntaDonde(blob, nombre) {
    const pc = typeof window.showSaveFilePicker === "function", comp = puedeCompartir();
    if (!pc && !comp) return bajaArchivo(blob, nombre);
    const v = document.createElement("div"); v.className = "modal-velo";
    v.innerHTML = `<div class="modal gan-donde" role="dialog" aria-modal="true" aria-labelledby="gan-donde-tit"><h2 id="gan-donde-tit">${esc(T("¿Dónde lo guardo?"))}</h2>
      <p class="ayuda gan-donde-nom">${icono("descargar", "p")}<span>${esc(nombre)}</span></p>
      <div class="gan-donde-ops">
        ${pc ? `<button type="button" class="btn" data-donde="elegir">${icono("carpeta", "p")}${esc(T("Elegir la carpeta y el nombre"))}</button>` : ""}
        <button type="button" class="btn ${pc ? "sec" : ""}" data-donde="descargas">${icono("descargar", "p")}${esc(pc ? T("En la carpeta Descargas") : T("En Descargas del móvil"))}</button>
        ${comp ? `<button type="button" class="btn sec" data-donde="app">${icono("compartir", "p")}${esc(T("En otra app (Archivos, Drive, WhatsApp…)"))}</button>` : ""}
      </div>
      <p class="msg" role="status"></p>
      <div class="botones"><button type="button" class="btn sec" data-donde="no">${esc(T("Cancelar"))}</button></div></div>`;
    document.body.appendChild(v);
    const cierra = () => v.remove(), msg = v.querySelector(".msg");
    v.onclick = async (e) => {
      if (e.target === v) return cierra();
      const b = e.target.closest("[data-donde]"); if (!b) return;
      const d = b.dataset.donde;
      if (d === "no") return cierra();
      if (d === "descargas") { bajaArchivo(blob, nombre); return cierra(); }
      try {
        if (d === "elegir") { const h = await window.showSaveFilePicker({ suggestedName: nombre, types: [{ description: "PDF", accept: { "application/pdf": [".pdf"] } }] }); const st = await h.createWritable(); await st.write(blob); await st.close(); }
        else await navigator.share({ files: [new File([blob], nombre, { type: "application/pdf" })], title: nombre });
        cierra();
      } catch (er) { if (er && er.name === "AbortError") return; msg.textContent = T("No se ha podido. Prueba «En Descargas»."); msg.className = "msg err"; }
    };
  }
  function descarga(dias, nombre, op) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(hazPDF(dias, op)); a.download = "mis-incentivos-" + nombre + ".pdf";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ---------- Arranque ----------
  let LOGO = null; // el logo para el PDF, listo en cuanto carga (v88)
  function prepara() {
    if (!$("v-ganancias")) return;
    if (typeof logoParaPDF === "function") logoParaPDF().then(l => { LOGO = l; });
    // v244: la letra que va dentro del PDF (para que ă, ș, ț, ł… no salgan en blanco en Chrome y Android)
    if (typeof letraPDF === "function") letraPDF().then(l => { if (l) LETRA = l; });
    document.querySelectorAll("#v-ganancias [data-gtab]").forEach(b => b.onclick = () => { DATOS.tab = b.dataset.gtab; guarda(); pinta(); });
    $("gan-copia").onclick = () => descarga(null, "copia-" + hoy());
    // v242: el idioma del PDF que se elige al descargar (Semana, Mes y Ajustes van a la vez; no se guarda en el móvil)
    $("v-ganancias").addEventListener("change", (e) => { const s = e.target.closest("[data-pdf-idioma]"); if (!s || !PDF_TXT[s.value]) return; PDF_IDI = s.value; document.querySelectorAll("[data-pdf-idioma]").forEach(x => { x.value = s.value; }); tradPDF(s.value); });
    $("gan-recupera").onchange = async () => {
      const f = $("gan-recupera").files[0]; $("gan-recupera").value = ""; if (!f) return;
      try {
        const d = leePDFSencillo(await f.text(), MARCA);
        if (d.app !== "ccoo-ganancias" || !d.dias || typeof d.dias !== "object") throw 0;
        const dias = {};
        Object.entries(d.dias).forEach(([k, x]) => { if (/^\d{4}-\d\d-\d\d$/.test(k) && x && typeof x === "object") { const y = {}; Object.entries(x).forEach(([id, n]) => { if (/^\d+$/.test(id) && num(n)) y[id] = num(n); }); if (Object.keys(y).length) dias[k] = y; } });
        // Se añaden a lo que ya hay (los mismos días se sustituyen): así sirven también los PDF de una semana
        MOVIL.al();
        if (!confirm(T("La copia tiene {n} días apuntados. Se añaden a lo que tienes en este móvil (si un día ya está, se cambia por el de la copia). ¿Seguir?", { n: Object.keys(dias).length }))) return;
        const limpio = (o) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([k]) => /^\d+$/.test(k)).map(([k, v]) => [k, !!v]));
        const precios = Object.fromEntries(Object.entries(d.precio && typeof d.precio === "object" ? d.precio : {}).filter(([k, v]) => /^\d+$/.test(k) && Number.isFinite(+v) && +v >= 0 && +v < 100000).map(([k, v]) => [k, +v]));
        const libres = Object.fromEntries(Object.keys(d.libres && typeof d.libres === "object" ? d.libres : {}).filter(k => /^\d{4}-\d\d-\d\d$/.test(k)).map(k => [k, true]));
        DATOS = { ...DATOS, dias: { ...DATOS.dias, ...dias }, libres: { ...DATOS.libres, ...libres }, salario: num(d.salario) ? String(num(d.salario)) : DATOS.salario, precio: { ...DATOS.precio, ...precios }, oculto: { ...DATOS.oculto, ...limpio(d.oculto) }, fijo: { ...DATOS.fijo, ...limpio(d.fijo) }, tab: "ajustes" };
        guarda(); pinta(); msg(T("Copia recuperada."));
      } catch (_) { msg(T("Ese archivo no es una copia de «Mis incentivos». Elige el PDF que guardaste con «Guardar una copia»."), true); }
    };
    $("gan-borrar").onclick = () => {
      if (!confirm(T("¿Borrar todo lo apuntado en este móvil? Si no tienes copia, no se podrá recuperar."))) return;
      MOVIL.al();
      DATOS = { ...DEF(), tab: "dia" }; guarda(); pinta(); msg(T("Borrado."));
    };
    $("gan-idioma").onchange = () => ponMiIdioma($("gan-idioma").value);
    addEventListener("mi-idioma", async () => { await cargaIdioma(); pintaFijos(); pinta(); });
    // Al entrar, el día de hoy (salvo que se esté mirando otro en esta visita)
    const alEntrar = () => { if (location.hash === "#ganancias") { DATOS.dia = hoy(); DATOS.semana = ""; DATOS.mes = ""; if (["dia", "semana", "mes", "km"].includes(DATOS.inicio)) DATOS.tab = DATOS.inicio; pinta(); } };
    addEventListener("hashchange", alEntrar);
    pintaFijos(); alEntrar(); pinta();
    cargaTarifas().then(async () => { await cargaIdioma(); pintaFijos(); pinta(); });
    // v241: al volver internet, se ponen al día los importes solos
    addEventListener("online", () => { cargaTarifas().then(() => { pintaFijos(); pinta(); }); });
    // Con muy poca cobertura la respuesta puede no llegar: a los 8 segundos se avisa y se calcula con los guardados
    setTimeout(() => { if (TAR_ESTADO === "cargando") { TAR_ESTADO = "sinred"; pinta(); } }, 8000);
  }
  prepara();
})();
