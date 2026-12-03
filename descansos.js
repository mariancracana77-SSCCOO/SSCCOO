// ===== «Mis descansos»: descansos diario y semanal de los conductores (Zona Conductores) =====
// v60: jornadas (descanso diario normal 11 h, reducido 9 h —máx. 3 entre dos semanales—, partido 3 h + 9 h, doble
// tripulación 9 h en 30 h, ferry/tren). v63: solo descansos (sin horas de conducción ni pausas, lo pidió el padre),
// pantalla en cuatro pestañas (Hoy, Apuntar, Lo apuntado, Ajustes) y guía rápida plegable.
// Según el Reglamento (CE) 561/2006 y el cuadernillo «Tiempos de conducción y descanso» de FENADISMER (mayo 2026),
// más los mínimos del II Acuerdo Marco (descansos en casa). Es orientativo: manda lo que registra el tacógrafo.
// Los horarios se guardan SOLO en este móvil (localStorage «ccoo-descansos»). Si el conductor quiere avisos, al servidor
// va únicamente cuándo avisar y el texto (RPC programar_descanso, unido al permiso de avisos del móvil); se borra al enviarse.
(function () {
  const CLAVE = "ccoo-descansos", H = 3600000, DIA = 24 * H;
  const MIN = 60000;
  const ABIERTAS = new Set(); // v149: semanas de «Lo apuntado» que has abierto (solo en memoria, no se guarda)
  const DEF = () => ({ lista: [], jornadas: [], hoy: null, internacional: false, doble: false, avisos: true, filtro: "todo", tab: "hoy", apunte: "jornada",
    ver: { semanal: true, diario: true }, aviso: { semanal: [12, 2], diario: 1 } });
  const completa = (d) => { const b = DEF(); return { ...b, ...d, jornadas: Array.isArray(d.jornadas) ? d.jornadas : [], ver: { ...b.ver, ...(d.ver || {}) }, aviso: { ...b.aviso, ...(d.aviso || {}) } }; };
  const lee = () => { try { const d = JSON.parse(localStorage.getItem(CLAVE) || "null"); if (d && Array.isArray(d.lista)) return completa(d); } catch (_) {} return DEF(); };
  // v261 (petición n.º 94): antes de que la versión con «Por día» guarde nada, una copia exacta de lo que había en el móvil
  // (otra clave; no se toca la de siempre ni su formato: lo nuevo es solo el dato opcional desc_h de una jornada)
  try { const crudo = localStorage.getItem(CLAVE); if (crudo && !localStorage.getItem("ccoo-descansos-antes-por-dia")) localStorage.setItem("ccoo-descansos-antes-por-dia", crudo); } catch (_) {}
  let DATOS = lee();
  // v167: con datosMovil (config.js) una ventana vieja de la app ya no pisa lo guardado en otra
  const MOVIL = datosMovil(CLAVE, { vista: "v-descansos", nombre: "Mis descansos",
    vacio: (d) => !d || ((!Array.isArray(d.lista) || !d.lista.length) && (!Array.isArray(d.jornadas) || !d.jornadas.length) && !d.hoy),
    recarga: () => { DATOS = lee(); if ($("v-descansos")?.classList.contains("activa")) pinta(); },
    aviso: (t, bien) => (bien ? ok : aviso)(T(t)) });
  const guarda = () => {
    try { MOVIL.guarda(DATOS); } catch (_) { aviso(T("No se ha podido guardar en este móvil (¿modo incógnito?). Haz una copia.")); }
  };
  const aviso = (t) => { const m = $("desc-msg"); if (m) { m.textContent = t; m.className = "msg err"; } };
  const ok = (t) => { const m = $("desc-msg"); if (m) { m.textContent = t; m.className = "msg ok"; } };

  // ---------- Idioma (v58) ----------
  // Los textos van escritos con T(texto) o TH(texto con **negrita**) y huecos {así}. La función «traducir» (modo textos) saca ella misma
  // esas frases de este archivo publicado y las traduce de una vez (solo estas: no acepta texto de fuera).
  // El idioma elegido (localStorage «ccoo-mi-idioma») vale también para los avisos al móvil. La copia en PDF va en español.
  const LOCALES = { ca: "ca-ES", en: "en-GB", ro: "ro-RO", ar: "ar-u-nu-latn", fr: "fr-FR", pt: "pt-PT", de: "de-DE", pl: "pl-PL", sr: "sr-Cyrl-RS" };
  let MAPA = {}, LOC = "es-ES";
  const T = (s, v) => (MAPA[s] || s).replace(/\{(\w+)\}/g, (m, k) => v && v[k] != null ? v[k] : m);
  const TH = (s, v) => esc(T(s, v)).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  const FIJOS = () => ({
    titulo: T("Mis descansos"),
    intro: T("Tu descanso diario y semanal: cuándo te toca y cuántas horas tienes que compensar. Se guarda solo en este móvil."),
    guiatit: T("Cómo se usa (guía rápida)"),
    tabhoy: T("Hoy"), tabapuntar: T("Apuntar"), tablista: T("Lo apuntado"), tabajustes: T("Ajustes"),
    apjornada: T("Una jornada"), apsemanal: T("Un descanso semanal"), apcomp: T("Una compensación"),
    ayudaj: T("Desde que empezaste a trabajar después de un descanso hasta que paraste para el descanso diario. Si usas «Empiezo la jornada» en «Hoy», se apunta sola."),
    jini: T("Empecé a trabajar"), jfin: T("Terminé (empieza el descanso)"),
    jpartido: T("Hice el descanso partido: una parada de 3 h o más durante la jornada (y 9 h al final)"),
    jdoble: T("Fui con otro conductor (doble tripulación)"), jferry: T("El descanso se cortó por un ferry o un tren"), jguardar: T("Guardar jornada"),
    ayudasem: T("El descanso semanal puede ser cualquier día de la semana: no tiene por qué caer en fin de semana."),
    empezo: T("Empezó"), acabo: T("Acabó"),
    casa: T("Lo hice en casa (o en la base de la empresa)"), cabina: T("Lo hice en la cabina del camión"), guardar: T("Guardar descanso"),
    ayudacomp: T("Cuando devuelves horas de un descanso semanal reducido sumándolas a un descanso diario, apúntalo aquí."),
    compfin: T("Cuándo acabó ese descanso"), comph: T("Horas de compensación"), compguardar: T("Apuntar compensación"),
    internacional: T("Hago transporte internacional"), doble: T("Suelo ir con otro conductor (doble tripulación)"),
    avisar: T("Avisarme en el móvil antes de mis descansos y de los plazos de compensación. Al servidor solo va cuándo avisarte y el texto del aviso, sin tu nombre; se borra al enviarse."),
    copia: T("Guardar una copia (PDF)"), recupera: T("Recuperar una copia"), borrar: T("Borrar todo"),
    ayudacopia: T("Guarda una copia de vez en cuando (y antes de cambiar de móvil): si se borran los datos del navegador, se pierde lo apuntado."),
    oficial: T("Solo es una ayuda para organizarte: sirve para saber cuándo te toca descansar y llevar la cuenta de lo que tienes que compensar. No es una prueba oficial ni sustituye al tacógrafo: manda lo que registra el tacógrafo y el Reglamento (CE) 561/2006. Cálculos según el cuadernillo «Tiempos de conducción y descanso» de FENADISMER (mayo 2026) y el II Acuerdo Marco. Ante la duda, pregunta a un delegado."),
  });
  // Guía rápida (plegable, traducible)
  const GUIA = () => [
    [T("Al empezar a trabajar"), T("En «Hoy», pulsa «Empiezo la jornada» (si empezaste antes, pon antes la hora real). Te digo hasta qué hora puedes estar antes de parar para el descanso diario (11 h, 9 h reducido o partido 3 h + 9 h)."), { tab: "hoy", sel: () => document.querySelector("#desc-empieza") || document.querySelector("#desc-termina") }],
    [T("Si empezaste antes"), T("Si ya son las 10 y empezaste a las 8, pon las 8 en el campo de la hora antes de pulsar «Empiezo la jornada». Con la jornada en marcha, también puedes cambiarla en «Cambiar la hora de inicio». Esas horas cuentan igual."), { tab: "hoy", sel: () => document.querySelector("#desc-hoy-hora") || document.querySelector("#desc-hoy-cambia") }],
    [T("Al parar"), T("Pulsa «Termino la jornada»: se apunta sola y empieza a contar tu descanso diario."), { tab: "hoy", sel: () => document.querySelector("#desc-termina") || document.querySelector("#desc-empieza") }],
    [T("El descanso semanal"), T("Cuando lo termines, ve a «Apuntar» > «Un descanso semanal» y pon cuándo empezó y acabó. Te calculo cuándo te toca el siguiente y si tienes horas que compensar."), { tab: "apuntar", apunte: "semanal", sel: '[data-form="semanal"]' }],
    [T("Si se te olvidó"), T("En «Apuntar» puedes poner a mano cualquier jornada o descanso de días pasados."), { tab: "apuntar", sel: "[data-panel=apuntar] [data-apunte]" }],
    [T("Revisar"), T("En «Lo apuntado» ves todo, con filtros (semanales, en fin de semana, entre semana o jornadas). Lo que no cumple sale marcado en rojo."), { tab: "lista", sel: () => { if (VISTA !== "todo") { VISTA = "todo"; pinta(); } return document.querySelector("#desc-filtro"); } }],
    [T("Corregir lo apuntado"), T("En «Lo apuntado», pulsa el lápiz de una jornada o de un descanso semanal para cambiar la hora de inicio o de fin."), { tab: "lista", sel: () => { if (VISTA !== "todo") { VISTA = "todo"; pinta(); } return document.querySelector("#desc-lista [data-edita]") || document.querySelector("#desc-lista"); } }],
    [T("Avisos y copia"), T("En «Ajustes» eliges cuándo te avisa el móvil. Guarda de vez en cuando la copia en PDF (en «Lo apuntado», abajo del todo) para no perder nada."), { tab: "ajustes", sel: () => [document.querySelector("#desc-avisar-caja"), document.querySelector("[data-panel=ajustes] .desc-opciones")].find(e => e && e.offsetParent) }],
  ];
  function pintaGuia() {
    const pasos = GUIA(); $("desc-guia-cuerpo").innerHTML = `${guiaPasosHTML(pasos, { ir: T("Ir"), irA: (t) => T("Ir a: {t}", { t }) })}
      <p class="ayuda">${esc(T("Los descansos: diario de 11 h (o 9 h reducido, como mucho 3 veces entre dos semanales); semanal de 45 h (o 24 h reducido, devolviendo lo que falta antes de que acabe la tercera semana siguiente). Empieza el semanal antes de que pasen 6 días (144 h) desde el anterior."))}</p>`;
    $("desc-guia-cuerpo").querySelectorAll("[data-guia-ir]").forEach(b => b.onclick = () => { const d = pasos[+b.dataset.guiaIr][2]; DATOS.tab = d.tab; if (d.apunte) DATOS.apunte = d.apunte; guarda(); pinta(); irAGuia(d.sel); });
  }
  function pintaFijos() {
    const f = FIJOS(), v = $("v-descansos"), idi = miIdioma();
    v.querySelectorAll("[data-dt]").forEach(el => { const t = f[el.dataset.dt]; if (t) el.textContent = t; });
    $("desc-comp-h").placeholder = T("Ej: 9"); pintaGuia();
    // v86: a partir de la segunda visita el aviso legal sale plegado (ocupaba media pantalla cada vez); el texto no cambia
    const av = v.querySelector(".aviso-oficial");
    if (av) {
      let b = av.querySelector(".aviso-mas");
      if (!b && !av.dataset.visto) {
        av.dataset.visto = "1";
        let visto = false; try { visto = !!localStorage.getItem("ccoo-desc-aviso"); localStorage.setItem("ccoo-desc-aviso", "1"); } catch (_) {}
        if (visto) { av.classList.add("plegado"); b = document.createElement("button"); b.type = "button"; b.className = "aviso-mas"; b.onclick = () => { av.classList.remove("plegado"); b.remove(); }; av.appendChild(b); }
      }
      if (b) b.textContent = T("Leer el aviso completo");
    }
    v.setAttribute("dir", idi === "ar" ? "rtl" : "ltr"); v.setAttribute("lang", idi || "es");
    const sel = $("desc-idioma");
    if (!sel.options.length) sel.innerHTML = `<option value="">Español</option>` + Object.entries(IDIOMAS).map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join("");
    sel.value = idi;
  }
  async function cargaIdioma() {
    const idi = miIdioma(), m = $("desc-idioma-msg");
    LOC = LOCALES[idi] || "es-ES"; m.textContent = ""; m.className = "msg";
    if (!idi) { MAPA = {}; return; }
    const CACHE = "ccoo-textos-descansos";
    try { const c = JSON.parse(localStorage.getItem(CACHE) || "null"); if (c && c.idioma === idi && c.v === VERSION_WEB && Date.now() - c.t < 86400000) { MAPA = c.mapa; return; } } catch (_) {}
    m.textContent = "…"; m.className = "msg";
    try {
      const { data, error } = await sb.functions.invoke("traducir", { body: { modo: "textos", grupo: "descansos", idioma: idi } });
      if (error || !data?.textos) throw 0;
      if (miIdioma() !== idi) return;
      MAPA = data.textos; m.textContent = "";
      try { localStorage.setItem(CACHE, JSON.stringify({ idioma: idi, v: VERSION_WEB, t: Date.now(), mapa: MAPA })); } catch (_) {}
    } catch (_) { MAPA = {}; LOC = "es-ES"; m.textContent = "La traducción no está disponible ahora mismo. Prueba más tarde."; m.className = "msg err"; }
  }

  // ---------- Fechas ----------
  const lunes = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
  const fmt = (t) => new Date(t).toLocaleString(LOC, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const fmtDia = (t) => new Date(t).toLocaleDateString(LOC, { weekday: "long", day: "numeric", month: "long" });
  const horas = (h) => { const t = Math.round(h * 60), e = Math.floor(t / 60), m = t % 60; return m ? `${e} h ${m} min` : `${e} h`; };
  const falta = (ms) => {
    const tm = Math.round(ms / 60000), h = Math.floor(tm / 60), d = Math.floor(h / 24), mi = tm % 60; // v143: antes 4 h 59,6 min salía «4 h»
    if (d) return h % 24 ? (d === 1 ? T("1 día y {h} h", { h: h % 24 }) : T("{d} días y {h} h", { d, h: h % 24 })) : (d === 1 ? T("1 día") : T("{d} días", { d }));
    if (h) return mi ? `${h} h ${mi} min` : `${h} h`;
    return `${Math.max(1, Math.round(ms / 60000))} min`;
  };
  const aLocal = (t) => { const d = new Date(t - new Date(t).getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
  // ¿El descanso toca sábado o domingo? (el II Acuerdo Marco lo cuenta como «en fin de semana»)
  const tocaFinde = (ini, fin) => { for (let t = ini; t < fin; t += H) { const d = new Date(t).getDay(); if (d === 0 || d === 6) return true; } return false; };

  // ---------- Cálculo ----------
  function calcula() {
    const sem = DATOS.lista.filter(x => x.tipo !== "comp").map(x => ({ ...x, h: (x.fin - x.ini) / H })).sort((a, b) => a.ini - b.ini);
    sem.forEach(x => x.clase = x.h >= 45 ? "normal" : x.h >= 24 ? "reducido" : "corto");
    const validos = sem.filter(x => x.clase !== "corto"), alertas = [];
    // Empezar tarde: después de 6 periodos de 24 h (144 h) desde el final del anterior
    validos.forEach((x, i) => { if (i) { const lim = validos[i - 1].fin + 144 * H; if (x.ini > lim + 60000) x.tarde = (x.ini - lim) / H; } });
    // Dos semanas seguidas sin descanso normal (en internacional se permiten dos reducidos seguidos fuera de España)
    validos.forEach((x, i) => {
      const p = validos[i - 1], pp = validos[i - 2];
      if (x.clase === "reducido" && p?.clase === "reducido" && lunes(x.ini) - lunes(p.ini) <= 7 * DIA) {
        if (!DATOS.internacional || (pp?.clase === "reducido" && lunes(p.ini) - lunes(pp.ini) <= 7 * DIA)) x.seguidos = true;
      }
    });
    // Deudas de los reducidos: lo que falta hasta 45 h, antes de que acabe la 3.ª semana siguiente
    const deudas = validos.filter(x => x.clase === "reducido").map(x => ({ de: x, horas: 45 - x.h, queda: 45 - x.h, plazo: lunes(x.ini) + 4 * 7 * DIA }));
    // Con qué se compensa: horas de más en un descanso semanal (por encima de 45 h) o las que se apuntan sumadas a un descanso diario
    const fuentes = [...validos.filter(x => x.h > 45).map(x => ({ t: x.ini, h: x.h - 45 })),
      ...DATOS.lista.filter(x => x.tipo === "comp").map(x => ({ t: x.fin - x.horas * H, h: +x.horas || 0 }))].sort((a, b) => a.t - b.t);
    fuentes.forEach(f => { for (const d of deudas) { if (f.h <= 0) break; if (d.queda > 0 && d.de.fin <= f.t + 60000 && f.t <= d.plazo) { const u = Math.min(d.queda, f.h); d.queda -= u; f.h -= u; } } });
    const pendientes = deudas.filter(d => d.queda > 0.05);
    // Próximo descanso semanal
    const ult = validos[validos.length - 1], prev = validos[validos.length - 2];
    let prox = null;
    if (ult) {
      const limite = ult.fin + 144 * H;
      let normal = false;
      if (ult.clase === "reducido") normal = !DATOS.internacional || (prev?.clase === "reducido" && lunes(ult.ini) - lunes(prev.ini) <= 7 * DIA);
      prox = { limite, normal, casa: DATOS.internacional && ult.clase === "reducido" && prev?.clase === "reducido" };
    }
    // II Acuerdo Marco: de cada 12 descansos semanales, en casa al menos 7 (nacional) o 5 (internacional); uno en fin de semana cada 12 semanas
    const ultimos12 = validos.slice(-12), enCasa = ultimos12.filter(x => x.casa).length, findeCasa = ultimos12.filter(x => x.casa && tocaFinde(x.ini, x.fin)).length;
    const ultimoNormalCasa = [...validos].reverse().find(x => x.casa && x.h >= 45);
    validos.forEach(x => { if (x.cabina && x.h >= 45) x.enCabina = true; });
    return { sem, validos, deudas, pendientes, prox, ultimos12, enCasa, findeCasa, ultimoNormalCasa, alertas };
  }

  // ---------- Descanso diario (v60) ----------
  // Una jornada va desde que se empieza a trabajar tras un descanso hasta que empieza el siguiente descanso diario.
  // Dentro de las 24 h desde que empieza (30 h con doble tripulación) tiene que caber el descanso diario:
  // 11 h (normal), 9 h (reducido, como mucho 3 entre dos descansos semanales), partido 3 h + 9 h, o 9 h con doble tripulación.
  function calculaDiario(c) {
    const js = DATOS.jornadas.filter(j => Number.isFinite(j.ini) && Number.isFinite(j.fin) && j.fin > j.ini).map(j => ({ ...j })).sort((a, b) => a.ini - b.ini);
    js.forEach((j, i) => {
      j.limite = j.ini + (j.doble ? 30 : 24) * H;
      const ns = c.validos.find(x => x.ini >= j.fin - MIN), nj = js[i + 1];
      const cand = [nj && nj.ini >= j.fin - MIN ? nj.ini : null, ns ? ns.ini : null].filter(x => x != null);
      let prox = cand.length ? Math.min(...cand) : null;
      // v261 (petición n.º 94): si no hay jornada ni semanal después, valen las horas de descanso apuntadas a mano (desc_h)
      if (prox == null && +j.desc_h > 0) { j.manual = true; prox = j.fin + j.desc_h * H; }
      if (prox == null) { j.clase = "pendiente"; return; }
      j.semanal = !!ns && prox === ns.ini;
      j.descanso = (prox - j.fin) / H;
      // Lo que cae dentro de las 24 h (o 30 h); si sigue el semanal (24 h o más), todo lo que queda de esas horas es descanso
      const fin = j.semanal ? j.limite : Math.min(prox, j.limite);
      const d = Math.max(0, (fin - j.fin) / H), e = 1e-6;
      j.dentro = d;
      j.clase = j.doble ? (d >= 9 - e ? "normal" : "falta") : d >= 11 - e ? "normal" : j.partido && d >= 9 - e ? "partido" : d >= 9 - e ? "reducido" : "falta";
    });
    // Reducidos entre dos descansos semanales (como mucho 3)
    const periodo = (t) => c.validos.filter(x => x.fin <= t + MIN).length;
    const red = {};
    js.forEach(j => { if (j.clase !== "reducido") return; const k = periodo(j.ini); red[k] = (red[k] || 0) + 1; if (red[k] > 3) j.demasiados = true; });
    const reducidosAhora = red[periodo(Date.now())] || 0;
    return { js, reducidosAhora };
  }

  // ---------- Avisos al móvil ----------
  const endpoint = () => { try { return localStorage.getItem("ccoo-push") || ""; } catch (_) { return ""; } };
  const avisosPosibles = () => typeof suscrito !== "undefined" && suscrito && !!endpoint();
  let tAvisos = 0;
  let ultimoEnvio = "";
  function programaAvisos(c) {
    clearTimeout(tAvisos);
    tAvisos = setTimeout(async () => {
      const ep = endpoint(); if (!ep || typeof suscrito === "undefined" || !suscrito) return;
      const lista = [], ahora = Date.now(), A = DATOS.aviso, V = DATOS.ver;
      const pon = (cuando, titulo, cuerpo) => { if (cuando > ahora + MIN) lista.push({ cuando: new Date(Math.round(cuando / MIN) * MIN).toISOString(), titulo: titulo.slice(0, 80), cuerpo: cuerpo.slice(0, 180) }); };
      if (DATOS.avisos && V.semanal && c.prox) {
        const fecha = fmt(c.prox.limite), cuerpo = c.prox.normal ? T("Tu descanso semanal tiene que empezar antes del {fecha} y tiene que ser normal (45 h).", { fecha }) : T("Tu descanso semanal tiene que empezar antes del {fecha}.", { fecha });
        [...new Set((A.semanal || []).map(Number).filter(n => n > 0))].slice(0, 2).forEach(n => pon(c.prox.limite - n * H, T("Descanso semanal: quedan {tiempo}", { tiempo: falta(n * H) }), cuerpo));
      }
      if (DATOS.avisos && V.semanal) c.pendientes.slice(0, 3).forEach(d => pon(d.plazo - 3 * DIA, T("Compensación de descanso pendiente"), T("Te quedan {horas} por compensar antes del {dia} a medianoche.", { horas: horas(d.queda), dia: fmtDia(d.plazo - 1) })));
      const h = DATOS.hoy;
      if (DATOS.avisos && V.diario && h && +A.diario > 0) {
        const lim = h.ini + (h.doble ? 21 : 13) * H, hora = new Date(lim).toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" });
        pon(lim - A.diario * H, T("Descanso diario"), h.doble ? T("Tu descanso diario de 9 h tiene que empezar antes de las {hora}.", { hora }) : T("Tu descanso diario de 11 h tiene que empezar antes de las {hora}.", { hora }));
      }
      const firma = ep + JSON.stringify(lista);
      if (firma === ultimoEnvio) return; // no repetir lo mismo cada minuto
      try { const { error } = await sb.rpc("programar_descanso", { p_endpoint: ep, p_avisos: lista }); if (!error) ultimoEnvio = firma; } catch (_) {}
    }, 800);
  }

  // ---------- Jornada de hoy ----------
  const hora = (t) => new Date(t).toLocaleTimeString(LOC, { hour: "2-digit", minute: "2-digit" });
  // «14:30» -> momento más reciente con esa hora que no sea futuro (si es más tarde que ahora, es de ayer)
  const horaAMs = (v) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(v || ""); if (!m) return null;
    const d = new Date(); d.setHours(+m[1], +m[2], 0, 0);
    if (d.getTime() > Date.now() + MIN) d.setDate(d.getDate() - 1);
    return d.getTime();
  };
  const avisoHoy = (t) => { const m = $("desc-hoy-msg"); if (m) { m.textContent = t; m.className = "msg err"; } };
  const horaInput = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
  // v143 (petición n.º 14, propuesta C): el tiempo que queda en grande, en verde, naranja (queda poco) o rojo (te has pasado)
  const relojGrande = (queda, sub, poco) => `<div class="desc-cuenta ${queda < 0 ? "tarde" : queda < poco ? "pronto" : ""}">
      <span class="desc-cuenta-et">${esc(queda < 0 ? T("Te has pasado") : T("Te quedan"))}</span>
      <b class="desc-cuenta-num">${esc(falta(Math.abs(queda)))}</b><span class="desc-cuenta-sub">${esc(sub)}</span></div>`;
  // Línea del día: desde que empezaste (izquierda) hasta la última hora límite; verde = descanso normal, naranja = solo reducido, rojo = te has pasado.
  // Lo rayado es lo que ya llevas.
  function lineaDia(ini, ahora, ult, tramos) {
    const fin = Math.max(ult, ahora), pc = (t) => Math.min(100, Math.max(0, (t - ini) / (fin - ini) * 100)).toFixed(1);
    let antes = ini; const partes = tramos.map(([t, c]) => { const x = `<i class="desc-tramo ${c}" style="left:${pc(antes)}%;width:${(pc(t) - pc(antes)).toFixed(1)}%"></i>`; antes = t; return x; });
    if (ahora > ult) partes.push(`<i class="desc-tramo tarde" style="left:${pc(ult)}%;width:${(100 - pc(ult)).toFixed(1)}%"></i>`);
    const a = +pc(ahora), aEt = Math.min(88, Math.max(12, a));
    return `<div class="desc-linea" role="img" aria-label="${esc(T("Empezaste a las {ini}. Ahora son las {ahora}.", { ini: hora(ini), ahora: hora(ahora) }))}">
      <span class="desc-linea-et ini">${esc(T("Empezaste {hora}", { hora: hora(ini) }))}</span>
      <span class="desc-linea-et ahora" style="left:${aEt}%">${esc(T("Ahora"))}</span>
      <div class="desc-riel">${partes.join("")}<i class="desc-ya" style="width:${a}%"></i></div>
      <i class="desc-marca" style="left:${a}%"></i>
      ${tramos.map(([t, c]) => `<i class="desc-tope ${c}" style="left:${pc(t)}%"></i>`).join("")}</div>`;
  }
  // Los días que quedan hasta el límite del descanso semanal (7 casillas desde hoy)
  function diasSemanal(ahora, limite) {
    const hoy0 = new Date(ahora); hoy0.setHours(0, 0, 0, 0); const lim0 = new Date(limite); lim0.setHours(0, 0, 0, 0);
    return `<div class="desc-dias" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = new Date(hoy0); d.setDate(hoy0.getDate() + i);
      const c = limite < ahora ? "" : d.getTime() < lim0.getTime() ? "ok" : d.getTime() === lim0.getTime() ? "limite" : "";
      return `<i class="${c}">${esc(d.toLocaleDateString(LOC, { weekday: "short" }).replace(".", ""))}${c === "limite" ? `<small>${esc(hora(limite))}</small>` : ""}</i>`; }).join("")}</div>`;
  }
  function pintaHoy(dd) {
    const h = DATOS.hoy, ahora = Date.now(), quedanRed = Math.max(0, 3 - dd.reducidosAhora);
    const red = `<p class="desc-red"><span class="desc-puntos">${[0, 1, 2].map(i => `<i class="${i < dd.reducidosAhora ? "usado" : ""}"></i>`).join("")}</span>${esc(T("Descansos diarios reducidos usados: {n} de 3 (hasta el próximo descanso semanal).", { n: Math.min(3, dd.reducidosAhora) }))}</p>`;
    if (!h) {
      $("desc-hoy").innerHTML = `<h2 class="desc-tit">${icono("reloj", "p")}${esc(T("Descanso diario"))}</h2>
        <p class="desc-vacio">${esc(T("Pulsa al empezar a trabajar y te digo hasta qué hora puedes estar antes de parar para el descanso diario."))}</p>
        <label class="desc-antes"><span>${esc(T("¿Empezaste antes? Pon la hora real (si lo dejas vacío, cuenta desde ahora)"))}</span><input type="time" id="desc-hoy-hora"></label>
        <button class="btn grande" id="desc-empieza">${icono("reloj", "p")}${esc(T("Empiezo la jornada"))}</button>
        <p class="msg" id="desc-hoy-msg" role="alert"></p>
        <label class="check"><input type="checkbox" id="desc-hoy-doble" ${DATOS.doble ? "checked" : ""}><span>${esc(T("Hoy voy con otro conductor (doble tripulación)"))}</span></label>
        ${red}`;
      $("desc-empieza").onclick = () => {
        const v = $("desc-hoy-hora").value, ini = v ? horaAMs(v) : Date.now();
        if (ini == null || Date.now() - ini > 30 * H) return avisoHoy(T("Esa hora es de hace más de 30 horas. Si fue antes, apúntala en «Apuntar» > «Una jornada»."));
        DATOS.hoy = { ini, doble: $("desc-hoy-doble").checked, partido: false }; guarda(); pinta();
      };
      return;
    }
    const l11 = h.ini + 13 * H, l9 = h.ini + 15 * H, l30 = h.ini + 21 * H;
    const lim = h.doble ? [`<li>${TH("Tu descanso diario de **9 h** tiene que empezar antes de las **{hora}** (doble tripulación: 9 h dentro de 30 h).", { hora: fmt(l30) })}</li>`]
      : [`<li>${TH("Descanso normal de **11 h**: empieza antes de las **{hora}**.", { hora: fmt(l11) })}</li>`,
        quedanRed ? `<li>${TH("O reducido de **9 h**: antes de las **{hora}** (te quedan {n} de 3 hasta el próximo descanso semanal).", { hora: fmt(l9), n: quedanRed })}</li>` : `<li>${esc(T("Ya has usado los 3 descansos reducidos: hasta el próximo semanal tienen que ser de 11 h."))}</li>`,
        `<li>${TH("O partido: una parada de **3 h** durante la jornada y **9 h** al final, antes de las **{hora}**.", { hora: fmt(l9) })}</li>`];
    const limActual = h.doble ? l30 : l11, tarde = ahora > (h.doble ? l30 : l9), queda = limActual - ahora;
    // v143 (petición n.º 14 del padre, propuesta C «Línea del día»): «Te quedan» en grande y una línea desde que empezó hasta la hora límite
    const conRed = !h.doble && quedanRed > 0, ult = h.doble ? l30 : conRed ? l9 : l11;
    const tramos = h.doble ? [[l30, "ok"]] : conRed ? [[l11, "ok"], [l9, "red"]] : [[l11, "ok"]];
    const chips = h.doble ? [["ok", T("Doble tripulación, 9 h: para antes de las {hora}", { hora: hora(l30) })]]
      : [["ok", T("Normal, 11 h: para antes de las {hora}", { hora: hora(l11) })], conRed ? ["red", T("Reducido, 9 h: antes de las {hora} (te quedan {n} de 3)", { hora: hora(l9), n: quedanRed })] : ["no", T("Reducido de 9 h: ya has usado los 3")]];
    $("desc-hoy").innerHTML = `<h2 class="desc-tit">${icono("reloj", "p")}${esc(T("Descanso diario"))}</h2>
      ${(() => { // pasado el de 11 h pero aún a tiempo del reducido: cuenta hasta el de 9 h (en naranja)
        if (!h.doble && conRed && ahora > l11 && ahora <= l9) return relojGrande(l9 - ahora, T("Ya solo te queda el reducido de 9 h: para antes de las {hora}", { hora: hora(l9) }), Infinity);
        return relojGrande(queda, queda < 0 ? T("Tenías que parar antes de las {hora}", { hora: hora(limActual) }) : T("Para el descanso antes de las {hora}", { hora: hora(limActual) }), H);
      })()}
      ${lineaDia(h.ini, ahora, ult, tramos)}
      <div class="desc-chips">${chips.map(([c, t]) => `<span class="desc-chip ${c}">${esc(t)}</span>`).join("")}</div>
      ${h.doble ? "" : `<details class="desc-mas"><summary>${esc(T("¿Y el descanso partido?"))}</summary><ul class="desc-limites">${lim[2]}</ul></details>`}
      ${h.doble ? "" : `<label class="check"><input type="checkbox" id="desc-hoy-partido" ${h.partido ? "checked" : ""}><span>${esc(T("Hoy hago el descanso partido (una parada de 3 h o más y 9 h al final)"))}</span></label>`}
      <details class="desc-mas"><summary>${esc(T("Cambiar la hora de inicio"))}</summary>
        <label class="desc-antes"><span>${esc(T("Hora a la que empezaste de verdad"))}</span><input type="time" id="desc-hoy-cambia" value="${horaInput(h.ini)}"></label>
        <button class="btn" id="desc-cambia-ok">${esc(T("Cambiar la hora"))}</button>
        <p class="msg" id="desc-hoy-msg" role="alert"></p></details>
      <div class="botones desc-hoy-bot">
        <button class="btn grande" id="desc-termina">${esc(T("Termino la jornada"))}</button>
        <button class="enlace-desact" id="desc-cancela">${esc(T("Anular esta jornada"))}</button></div>
      ${red}`;
    $("desc-cambia-ok").onclick = () => {
      const ini = horaAMs($("desc-hoy-cambia").value);
      if (ini == null || Date.now() - ini > 30 * H) return avisoHoy(T("Esa hora es de hace más de 30 horas. Si fue antes, apúntala en «Apuntar» > «Una jornada»."));
      h.ini = ini; guarda(); pinta();
    };
    $("desc-termina").onclick = () => {
      const t = Date.now(), corta = t - h.ini < 10 * MIN;
      if (!confirm(corta ? T("¿Terminar la jornada? Lleva menos de 10 minutos, así que no se apuntará.") : T("¿Terminar la jornada ahora? Se apuntará y empezará tu descanso diario."))) return;
      if (corta) { DATOS.hoy = null; guarda(); pinta(); return; }
      DATOS.jornadas.push({ id: Date.now().toString(36), ini: h.ini, fin: t, doble: !!h.doble, partido: !!h.partido, ferry: false });
      DATOS.hoy = null; guarda(); pinta();
      const m = $("desc-j-msg"); m.textContent = T("Jornada apuntada. Tu descanso diario empieza ahora."); m.className = "msg ok";
    };
    if ($("desc-hoy-partido")) $("desc-hoy-partido").onchange = () => { h.partido = $("desc-hoy-partido").checked; guarda(); };
    $("desc-cancela").onclick = () => { if (!confirm(T("¿Anular la jornada de hoy? No se apuntará."))) return; DATOS.hoy = null; guarda(); pinta(); };
  }
  function pintaPersonaliza() {
    const c = $("desc-personaliza-cuerpo"), firma = (miIdioma() || "es") + JSON.stringify(DATOS.ver) + JSON.stringify(DATOS.aviso);
    if (!c || c.dataset.firma === firma) return;
    c.dataset.firma = firma;
    const V = DATOS.ver, A = DATOS.aviso;
    const sel = (id, ops, val) => `<select id="${id}">${ops.map(([v, t]) => `<option value="${v}" ${String(v) === String(val) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
    const hOps = [[0, T("No avisar")], [0.5, "30 min"], [1, "1 h"], [2, "2 h"], [3, "3 h"], [6, "6 h"], [12, "12 h"], [24, "24 h"]];
    c.innerHTML = `<div class="desc-perso">
      <fieldset><legend>${esc(T("Qué quiero ver en «Hoy»"))}</legend>
        ${[["diario", T("Descanso diario (jornada de hoy)")], ["semanal", T("Descanso semanal y compensaciones")]].map(([k, t]) => `<label class="check"><input type="checkbox" data-ver="${k}" ${V[k] ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}
      </fieldset>
      <fieldset><legend>${esc(T("Cuándo avisarme"))}</legend>
        <label>${esc(T("Descanso semanal, primer aviso"))} ${sel("desc-av-s1", hOps, (A.semanal || [])[0] ?? 0)}</label>
        <label>${esc(T("Descanso semanal, segundo aviso"))} ${sel("desc-av-s2", hOps, (A.semanal || [])[1] ?? 0)}</label>
        <label>${esc(T("Descanso diario"))} ${sel("desc-av-d", hOps.slice(0, 5), A.diario)}</label>
        <p class="ayuda">${esc(T("Antes de la hora límite. Los avisos solo llegan si los tienes activados en este móvil."))}</p>
      </fieldset>
      <p class="ayuda">${esc(T("La semana va de lunes a las 00:00 a domingo a las 24:00: lo dice el Reglamento (CE) 561/2006 y no se puede cambiar."))}</p></div>`;
    c.querySelectorAll("[data-ver]").forEach(i => i.onchange = () => { DATOS.ver[i.dataset.ver] = i.checked; guarda(); pinta(); });
    const num = (id) => +$(id).value || 0;
    ["desc-av-s1", "desc-av-s2", "desc-av-d"].forEach(id => $(id).onchange = () => {
      DATOS.aviso = { semanal: [num("desc-av-s1"), num("desc-av-s2")], diario: num("desc-av-d") }; guarda(); pinta();
    });
  }

  // ---------- Pintar ----------
  const lista = (items) => `<ul class="desc-riesgos">${items.map(t => `<li>${esc(t)}</li>`).join("")}</ul>`;
  function pinta() {
    const v = $("v-descansos"); if (!v) return;
    const c = calcula(), ahora = Date.now();
    // Invitar a instalar la app y a activar los avisos (sin ellos se pierden datos o no llegan los avisos)
    const inst = typeof INSTALADA === "function" && INSTALADA();
    // Avisos de abajo, en una sola línea (v87: los dos chips uno al lado del otro): el de la app se abre al tocarlo
    $("desc-app").innerHTML = `<div class="desc-minis"><details class="desc-mini">${inst
      ? `<summary>${icono("alerta", "p")}<span>${esc(T("Para no perder tus descansos"))}</span></summary><div><p>${esc(T("Se guardan solo en este móvil (no en internet). Se pierden si:"))}</p>${lista([T("desinstalas la app,"), T("borras los datos de la app o del navegador en los ajustes del móvil,"), T("cambias de móvil o lo restableces.")])}<p>${esc(T("Descarga de vez en cuando la copia en PDF: con ella lo recuperas todo."))}</p></div>`
      : `<summary>${icono("movil", "p")}<span>${esc(T("Instala la app"))}</span></summary><div><p>${TH("Ahora lo estás usando desde el navegador. Tus descansos se guardan solo en este móvil y aquí **se pueden borrar** si:")}</p>${lista([T("borras el historial o los datos de navegación,"), T("usas una pestaña de incógnito (se pierde todo al cerrarla),"), T("en iPhone, pasas unos días sin entrar (Safari lo borra solo),"), T("cambias de móvil o lo restableces.")])}<p>${esc(T("Con la app se guardan mejor y te llegan los avisos. Descarga de vez en cuando la copia en PDF (en iPhone, sirve también para pasar tus datos a la app)."))}</p><button class="btn" id="desc-instalar">${icono("descargar", "p")}${esc(T("Instalar la app"))}</button></div>`}</details>` +
      // v87: al lado, en la misma línea; todo el chip es el botón (un solo toque, como antes)
      (!avisosPosibles() ? `<button type="button" class="desc-mini fila-aviso" id="desc-avisos" title="${esc(T("Activa los avisos y te recuerdo tus descansos."))}">${icono("campana", "p")}<span>${esc(T("Activa los avisos"))}</span></button>` : "") + `</div>`;
    // v151: vacío → cuadro para recuperar lo de la app antigua; con datos → «Guardar mi copia ahora» si hace 7 días o más
    if (typeof cajaRecuperar === "function") {
      const vacio = !DATOS.lista.length && !DATOS.jornadas.length, paso3 = T("Entra en «Mis descansos» > «Lo apuntado» y toca «Guardar una copia (PDF)».");
      $("desc-app").insertAdjacentHTML("afterbegin", vacio ? cajaRecuperar({ entrada: "desc-recupera", paso3, arriba: true, clave: "descansos", T }) : botonCopiaAhora({ copia: "desc-copia", T }));
      const aj = $("desc-recupera-aj"); if (aj) { const ab = !!aj.querySelector("details")?.open; aj.innerHTML = cajaRecuperar({ entrada: "desc-recupera", paso3, T }) + (vacio ? "" : botonCopiaAhora({ copia: "desc-copia", T, siempre: true })); if (ab) aj.querySelector("details").open = true; }
    }
    if ($("desc-instalar")) $("desc-instalar").onclick = () => instalar();
    if ($("desc-avisos")) $("desc-avisos").onclick = async () => { await activarAvisos(); pinta(); };

    // Estado
    let h = `<h2 class="desc-tit">${icono("calendario", "p")}${esc(T("Descanso semanal"))}</h2>`;
    if (!c.validos.length) h += `<p class="desc-vacio">${esc(T("Apunta tu último descanso semanal (en «Apuntar») y te calculo cuándo te toca el siguiente."))}</p><button class="btn sec" data-ir-apunte="semanal">${esc(T("Apuntar un descanso semanal"))}</button>`;
    else {
      const p = c.prox, quedan = p.limite - ahora, tarde = quedan < 0;
      const tipo = p.normal
        ? (p.casa ? TH("Tiene que ser **normal: 45 horas seguidas** o más, en tu casa o en la base de la empresa, sumando las horas que debes.") : TH("Tiene que ser **normal: 45 horas seguidas** o más."))
        : TH("Puede ser **reducido (24 horas)** o **normal (45 horas)**.") + (DATOS.internacional ? " " + esc(T("Dos reducidos seguidos solo si los dos son fuera de España.")) : "");
      // v143 (petición n.º 14, propuesta C): «Te quedan» en grande y los días que quedan
      h += `${relojGrande(quedan, tarde ? T("Tenía que empezar antes del {fecha}", { fecha: fmt(p.limite) }) : T("Empieza el descanso semanal antes del {fecha}", { fecha: fmt(p.limite) }), 12 * H)}
        ${diasSemanal(ahora, p.limite)}
        <p class="desc-tipo">${tipo}</p>`;
      const total = c.pendientes.reduce((t, d) => t + d.queda, 0);
      if (c.pendientes.length) h += `<div class="desc-bloque"><h3>${esc(T("Horas por compensar"))}</h3>
        <p class="desc-total"><span>${esc(T("Total por compensar"))}</span><b>${esc(horas(total))}</b></p><ul class="desc-deudas">${c.pendientes.map(d => { const v = { horas: horas(d.queda), desde: fmt(d.de.ini), dia: fmtDia(d.plazo - 1) };
          return `<li class="${d.plazo < ahora ? "vencida" : ""}">${d.plazo < ahora ? TH("**{horas}** del descanso del {desde}. El plazo acabó el {dia} a medianoche.", v) : TH("**{horas}** del descanso del {desde}. Antes del {dia} a medianoche.", v)}</li>`; }).join("")}</ul>
        <p class="ayuda">${esc(T("Se compensan de una vez, sumándolas a otro descanso de al menos 9 horas (por ejemplo, a tu próximo descanso semanal)."))}</p></div>`;
      const min = DATOS.internacional ? 5 : 7, n = c.ultimos12.length;
      h += `<details class="desc-bloque desc-mas"><summary>${esc(T("En casa y en fin de semana"))} · ${c.enCasa}/${n}</summary><div class="desc-cifras">
        <div><b>${c.enCasa}<small> ${esc(T("de {n}", { n }))}</small></b><span>${esc(n < 12 ? T("descansos en casa. Mínimo {min} de cada 12.", { min }) : T("descansos en casa (últimos 12). Mínimo {min} de cada 12.", { min }))}</span></div>
        <div><b>${c.findeCasa}</b><span>${esc(T("en casa y en fin de semana (sábado o domingo). Al menos 1 cada 12 semanas."))}</span></div></div>
        <p class="ayuda">${esc(DATOS.internacional ? T("Según el II Acuerdo Marco del transporte de mercancías (internacional). Al menos la mitad de los descansos en casa del año deben ser normales.") : T("Según el II Acuerdo Marco del transporte de mercancías (nacional). Al menos la mitad de los descansos en casa del año deben ser normales."))}</p></details>`;
      if (c.ultimoNormalCasa && ahora - c.ultimoNormalCasa.fin > 28 * DIA || !c.ultimoNormalCasa && c.validos.length >= 4)
        h += `<p class="desc-alerta">${icono("alerta", "p")}<span>${esc(T("Hace más de 4 semanas que no apuntas un descanso normal en casa o en la base. La empresa debe organizar el trabajo para que puedas volver cada 4 semanas."))}</span></p>`;
    }
    $("desc-estado").innerHTML = h;

    v.querySelectorAll("[data-ir-apunte]").forEach(b => b.onclick = () => { DATOS.apunte = b.dataset.irApunte; DATOS.tab = "apuntar"; guarda(); pinta(); });

    // Jornada de hoy y descanso diario
    const dd = calculaDiario(c), V = DATOS.ver;
    pintaHoy(dd); pintaPersonaliza();
    v.querySelectorAll("[data-bloque]").forEach(el => { el.hidden = !V[el.dataset.bloque]; });
    // Pestañas: solo se ve una parte cada vez
    const TAB = DATOS.tab || "hoy";
    v.querySelectorAll("[data-tab]").forEach(b => { const on = b.dataset.tab === TAB; b.classList.toggle("activa", on); b.setAttribute("aria-selected", String(on)); });
    v.querySelectorAll("[data-panel]").forEach(p => { p.hidden = p.dataset.panel !== TAB; });
    const AP = DATOS.apunte || "jornada";
    v.querySelectorAll("[data-apunte]").forEach(b => { const on = b.dataset.apunte === AP; b.classList.toggle("activo", on); b.setAttribute("aria-pressed", String(on)); });
    v.querySelectorAll("[data-form]").forEach(f => { f.hidden = f.dataset.form !== AP; });

    // Lo apuntado: descansos semanales, compensaciones y jornadas, con filtro
    const F = DATOS.filtro || "todo";
    const FILTROS = [["todo", T("Todo")], ["semanal", T("Descansos semanales")], ["finde", T("En fin de semana")], ["entre", T("Entre semana")], ["jornadas", T("Jornadas")]];
    $("desc-filtro").innerHTML = FILTROS.map(([k, t]) => `<button type="button" class="filtro ${k === F ? "activo" : ""}" data-filtro-desc="${k}" aria-pressed="${k === F}">${esc(t)}</button>`).join("");
    $("desc-filtro").querySelectorAll("[data-filtro-desc]").forEach(b => b.onclick = () => { DATOS.filtro = b.dataset.filtroDesc; guarda(); pinta(); });
    const pasa = (x) => {
      if (F === "todo") return true;
      if (F === "jornadas") return x._j;
      if (x._j) return false;
      if (F === "semanal") return true;
      if (x.tipo === "comp") return false;
      return F === "finde" ? tocaFinde(x.ini, x.fin) : !tocaFinde(x.ini, x.fin);
    };
    const filas = [...DATOS.lista, ...dd.js.map(j => ({ ...j, _j: true }))].filter(pasa).sort((a, b) => b.fin - a.fin);
    const quitar = (id, txt, edita) => (edita ? `<button class="btn-ic" data-edita="${esc(id)}" aria-label="${esc(T("Cambiar las horas"))}" title="${esc(T("Cambiar las horas"))}">${icono("editar", "p")}</button>` : "") + `<button class="btn-ic" data-quita="${esc(id)}" aria-label="${esc(txt)}">${icono("borrar", "p")}</button>`;
    // Colores (de la v144): verde bien, naranja reducido, rojo no cumple, gris lo demás.
    const COLOR = { normal: "v", partido: "v", reducido: "a", corto: "r", falta: "r", pendiente: "g", comp: "g" };
    // v149 (petición n.º 18 del padre: al final eligió la propuesta E «Por semanas» en vez de la F): lo apuntado va
    // agrupado por semanas (lunes a domingo, la del día en que empieza cada cosa). Cada semana es una tarjeta con
    // tres cifras (horas trabajadas, reducidos usados de 3 y el descanso semanal), una tabla de las jornadas
    // (día · trabajo · descanso después, con un punto del color del descanso) y debajo los descansos semanales y las
    // compensaciones en franjas de color. La más reciente sale abierta; las pasadas, plegadas (se recuerda cuáles has
    // abierto mientras no recargues). Solo cambia cómo se ve: no toca lo guardado.
    const hCorta = (h) => { const t = Math.round(h * 60), e = Math.floor(t / 60), m = t % 60; return m ? `${e} h ${String(m).padStart(2, "0")}` : `${e} h`; };
    const diaC = (t) => new Date(t).toLocaleDateString(LOC, { weekday: "short", day: "numeric" });
    const diaM = (t) => new Date(t).toLocaleDateString(LOC, { day: "numeric", month: "short" });
    const diaH = (t) => new Date(t).toLocaleDateString(LOC, { weekday: "short", day: "numeric", month: "short" }) + ", " + hora(t);
    const lunesDe = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
    const grupos = new Map();
    filas.forEach(x => { const k = lunesDe(x.ini); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(x); });
    const claves = [...grupos.keys()].sort((a, b) => b - a);
    const fila = (x) => { // una jornada: fila de la tabla (y debajo sus avisos)
      const tipo = { normal: x.doble ? T("normal (doble tripulación)") : T("normal"), reducido: T("reducido"), partido: T("partido (3 h + 9 h)"), falta: T("no llega") }[x.clase];
      const notas = [x.semanal ? T("le sigue el descanso semanal") : "", x.ferry ? T("cortado por ferry o tren") : ""].filter(Boolean);
      const malas = [x.clase === "falta" ? (x.doble ? T("No caben 9 h de descanso dentro de las 30 h desde que empezaste.") : T("No caben 9 h de descanso dentro de las 24 h desde que empezaste.")) : "",
        x.demasiados ? T("Más de 3 descansos diarios reducidos entre dos descansos semanales.") : "",
        x.ferry ? T("Con ferry o tren, el descanso se puede cortar como mucho 2 veces y 1 h en total, y hay que tener cama o litera.") : ""].filter(Boolean);
      const col = COLOR[x.clase] || "g", otroDia = new Date(x.ini).toDateString() !== new Date(x.fin).toDateString();
      const desc = x.descanso != null ? `<b><i class="ds-punto ${col}"></i>${esc(hCorta(x.descanso))}</b><small>${esc(tipo || "")}</small>`
        : `<b class="ds-sin">${esc(x.semanal ? T("Semanal") : x.clase === "pendiente" ? T("Falta apuntar") : T("todavía no apuntado"))}</b>`;
      return `<tr class="ds-fila ${malas.length ? "con-mal" : ""}"><td><b>${esc(diaC(x.ini))}</b><span class="ds-bots">${quitar(x.id, T("Quitar esta jornada"), 1)}</span></td>
        <td><b>${esc(hCorta((x.fin - x.ini) / H))}</b><small>${esc(hora(x.ini))} → ${esc(hora(x.fin))}${otroDia ? " (" + esc(diaC(x.fin)) + ")" : ""}</small></td>
        <td>${desc}${notas.length ? `<small>${esc(notas.join(" · "))}</small>` : ""}</td></tr>
        ${malas.length ? `<tr class="ds-malas"><td colspan="3">${malas.map(m => `<span class="desc-mal">${icono("alerta", "p")}${esc(m)}</span>`).join("")}</td></tr>` : ""}`;
    };
    const banda = (x) => { // un descanso semanal o una compensación: franja de color debajo de la tabla
      if (x.tipo === "comp") return `<div class="ds-banda g"><div class="ds-banda-cab"><span>${esc(T("Compensación"))}</span><b>${esc(hCorta(+x.horas))}</b></div>
        <small>${esc(T("Sumadas al descanso que acabó"))} ${esc(fmt(x.fin))}</small><span class="ds-bots">${quitar(x.id, T("Quitar"))}</span></div>`;
      const s = c.sem.find(y => y.id === x.id), et = s.clase === "normal" ? T("Normal") : s.clase === "reducido" ? T("Reducido") : T("No llega a 24 h"), deuda = c.deudas.find(d => d.de.id === x.id);
      const notas = [x.casa ? T("En casa") : "", tocaFinde(x.ini, x.fin) ? T("Fin de semana") : T("Entre semana"), x.cabina ? T("En la cabina") : "",
        deuda ? (deuda.queda > 0.05 ? T("faltan {horas} por compensar", { horas: horas(deuda.queda) }) : T("compensado")) : ""].filter(Boolean);
      const malas = [s.clase === "corto" ? T("Un descanso semanal tiene que ser de 24 horas o más.") : "",
        s.tarde ? T("Empezó {horas} tarde: tenía que empezar antes de 6 días (144 h) desde el anterior.", { horas: horas(s.tarde) }) : "",
        s.seguidos ? T("Dos semanas seguidas sin descanso normal: en dos semanas tiene que haber al menos uno normal.") : "",
        s.enCabina ? T("El descanso normal (45 h o más) no se puede hacer en la cabina: la empresa paga un alojamiento.") : ""].filter(Boolean);
      return `<div class="ds-banda ${COLOR[s.clase] || "g"}"><div class="ds-banda-cab"><span>${esc(T("Descanso semanal"))} · ${esc(et)}</span><b>${esc(hCorta(s.h))}</b></div>
        <small>${esc(diaH(x.ini))} → ${esc(diaH(x.fin))}</small>
        ${notas.length ? `<div class="desc-pills">${notas.map(t => `<i>${esc(t.charAt(0).toUpperCase() + t.slice(1))}</i>`).join("")}</div>` : ""}
        ${malas.map(m => `<span class="desc-mal">${icono("alerta", "p")}${esc(m)}</span>`).join("")}
        <span class="ds-bots">${quitar(x.id, T("Quitar este descanso"), 1)}</span></div>`;
    };
    $("desc-lista").innerHTML = claves.length ? claves.map((k, i) => {
      const xs = grupos.get(k).slice().sort((a, b) => a.ini - b.ini), js = xs.filter(x => x._j), otros = xs.filter(x => !x._j);
      const w = semanaISO(new Date(k + 12 * H)), fin = k + 6 * DIA + 12 * H;
      const trab = js.reduce((t, x) => t + (x.fin - x.ini) / H, 0), red = js.filter(x => x.clase === "reducido").length;
      const sems = otros.filter(x => x.tipo !== "comp").map(x => c.sem.find(y => y.id === x.id)).filter(Boolean), s1 = sems[sems.length - 1];
      const abierta = ABIERTAS.size ? ABIERTAS.has(k) : i === 0;
      const cifras = `<div class="ds-cifras">
          <div><b>${esc(js.length ? hCorta(trab) : "—")}</b><span>${esc(T("trabajadas"))}</span></div>
          <div class="${red > 3 ? "r" : red ? "a" : ""}"><b>${esc(js.length ? T("{n} de 3", { n: red }) : "—")}</b><span>${esc(T("reducidos usados"))}</span></div>
          <div class="${s1 ? COLOR[s1.clase] || "" : ""}"><b>${esc(s1 ? hCorta(s1.h) : "—")}</b><span>${esc(s1 ? (s1.clase === "normal" ? T("semanal normal") : s1.clase === "reducido" ? T("semanal reducido") : T("semanal corto")) : T("sin semanal"))}</span></div></div>`;
      const tabla = js.length ? `<div class="ds-tabla-env"><table class="ds-tabla"><thead><tr><th>${esc(T("Día"))}</th><th>${esc(T("Trabajo"))}</th><th>${esc(T("Descanso después"))}</th></tr></thead><tbody>${js.map(fila).join("")}</tbody></table></div>` : "";
      return `<li class="desc-sem"><details data-sem-k="${k}" ${abierta ? "open data-ini-abierta" : ""}><summary class="ds-cab"><span>${esc(T("Semana {n}", { n: w.n }))} <small>${esc(diaM(k + 12 * H))} – ${esc(diaM(fin))}</small></span><b>${esc(js.length ? hCorta(trab) : s1 ? T("semanal") + " " + hCorta(s1.h) : "")}</b>${icono("der", "p")}</summary>
        ${js.length || sems.length ? cifras : ""}${tabla}${otros.length ? `<div class="ds-bandas">${otros.map(banda).join("")}</div>` : ""}</details></li>`;
    }).join("") : `<li class="desc-vacio">${esc(F === "todo" ? T("Todavía no has apuntado nada.") : T("No hay nada de este tipo."))}</li>`;
    $("desc-lista").querySelectorAll("details[data-sem-k]").forEach(d => d.addEventListener("toggle", () => {
      if (!d.dataset.tocada && d.open === d.hasAttribute("data-ini-abierta")) return; // el aviso del propio pintado, no de un toque
      d.dataset.tocada = "1"; ABIERTAS.clear(); ABIERTAS.add(-1); // -1: ya has tocado algo, no vuelve a abrir sola la primera
      $("desc-lista").querySelectorAll("details[data-sem-k][open]").forEach(o => ABIERTAS.add(+o.dataset.semK));
    }));
    $("desc-lista").querySelectorAll("[data-quita]").forEach(b => b.onclick = () => {
      if (!confirm(T("¿Quitarlo de tu lista?"))) return;
      DATOS.lista = DATOS.lista.filter(x => x.id !== b.dataset.quita); DATOS.jornadas = DATOS.jornadas.filter(x => x.id !== b.dataset.quita); guarda(); pinta();
    });
    $("desc-lista").querySelectorAll("[data-edita]").forEach(b => b.onclick = () => {
      const li = b.closest("li"), id = b.dataset.edita, j = DATOS.jornadas.find(x => x.id === id), x = j || DATOS.lista.find(y => y.id === id);
      if (!x || li.querySelector(".desc-edita")) return;
      const f = document.createElement("div"); f.className = "desc-edita";
      f.innerHTML = `<label>${esc(j ? T("Empezaste") : T("Empezó el descanso"))}<input type="datetime-local" id="ed-ini" value="${aLocal(x.ini)}"></label>
        <label>${esc(j ? T("Terminaste") : T("Terminó el descanso"))}<input type="datetime-local" id="ed-fin" value="${aLocal(x.fin)}"></label>
        <p class="msg" id="ed-msg" role="alert"></p>
        <div class="botones"><button class="btn" id="ed-ok">${esc(T("Guardar los cambios"))}</button><button class="enlace-desact" id="ed-no">${esc(T("Cancelar"))}</button></div>`;
      // v149: en la tabla, en una fila nueva justo debajo de la jornada; en un semanal, dentro de su franja
      const tr = b.closest("tr"), caja = tr ? document.createElement("tr") : f;
      if (tr) { caja.className = "ds-edita"; const td = document.createElement("td"); td.colSpan = 3; td.appendChild(f); caja.appendChild(td); tr.after(caja); }
      else b.closest(".ds-banda").appendChild(f);
      $("ed-no").onclick = () => caja.remove();
      $("ed-ok").onclick = () => {
        const ini = new Date($("ed-ini").value).getTime(), fin = new Date($("ed-fin").value).getTime(), m = $("ed-msg");
        const mal = (t) => { m.textContent = t; m.className = "msg err"; };
        if (!ini || !fin) return mal(T("Pon cuándo empezó y cuándo acabó."));
        if (fin <= ini) return mal(T("El final tiene que ser después del principio."));
        if (fin > Date.now() + MIN) return mal(T("El final no puede ser en el futuro."));
        if (j ? fin - ini > 30 * H : fin - ini > 14 * DIA) return mal(j ? T("Una jornada no puede pasar de 30 horas. Revisa las fechas.") : T("Un descanso de más de 14 días no parece un descanso semanal (¿vacaciones?). Revisa las fechas."));
        if (DATOS.jornadas.some(y => y.id !== id && ini < y.fin && fin > y.ini) && j) return mal(T("Se solapa con otra jornada que ya tienes apuntada."));
        if (DATOS.lista.some(y => y.id !== id && y.tipo !== "comp" && ini < y.fin && fin > y.ini)) return mal(T("Se solapa con otro descanso que ya tienes apuntado."));
        x.ini = ini; x.fin = fin; guarda(); pinta();
      };
    });
    pintaDia(dd);
    $("desc-doble").checked = !!DATOS.doble;
    $("desc-internacional").checked = !!DATOS.internacional;
    $("desc-avisar").checked = DATOS.avisos !== false;
    $("desc-avisar-caja").hidden = !avisosPosibles();
    programaAvisos(c);
  }

  // ---------- «Lo apuntado» por día y semana en lista (v261, petición n.º 94 del padre, con el diseño «Jornadas: día y lista») ----------
  // Solo cambia cómo se ve y una forma más rápida de apuntar: lee y guarda las mismas jornadas de siempre (DATOS.jornadas).
  // Lo único nuevo que se guarda es desc_h (horas de descanso apuntadas a mano) en una jornada sin nada apuntado después.
  // La vista elegida, el día y lo que se está editando van solo en memoria (no se guardan).
  let VISTA = "dia", SEL = null, MODO = "";
  const dia0 = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const masDias = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
  const hc = (h) => { const t = Math.round(h * 60), e = Math.floor(t / 60), m = t % 60; return m ? `${e} h ${String(m).padStart(2, "0")}` : `${e} h`; };
  const COL_D = { normal: "v", partido: "v", reducido: "a", falta: "r" };
  const tipoD = (j) => ({ normal: j.doble ? T("normal (doble tripulación)") : T("normal"), reducido: T("reducido"), partido: T("partido (3 h + 9 h)"), falta: T("no llega") }[j.clase] || "");
  // De un día y unas horas «HH:MM» a la hora exacta; si la salida no es después de la entrada, acaba al día siguiente
  const enDia = (d, v) => { if (!/^\d{1,2}:\d{2}$/.test(v || "")) return null; const [a, b] = v.split(":").map(Number); const x = new Date(d); x.setHours(a, b, 0, 0); return x.getTime(); };
  const leeHoras = (v) => { const n = parseFloat(String(v || "").replace(",", ".")); return Number.isFinite(n) ? n : NaN; };

  function pintaDia(dd) {
    const vis = $("desc-vistas"), caja = $("desc-dia"); if (!vis || !caja) return;
    const VISTAS = [["dia", T("Por día")], ["semana", T("Semana en lista")], ["todo", T("Todo lo apuntado")]];
    vis.innerHTML = VISTAS.map(([k, t]) => `<button type="button" data-vista-desc="${k}" aria-pressed="${k === VISTA}">${esc(t)}</button>`).join("");
    vis.querySelectorAll("[data-vista-desc]").forEach(b => b.onclick = () => { VISTA = b.dataset.vistaDesc; MODO = ""; pinta(); });
    $("desc-filtro").hidden = $("desc-lista").hidden = VISTA !== "todo";
    caja.hidden = VISTA === "todo";
    if (VISTA === "todo") { caja.innerHTML = ""; return; }

    const hoy = dia0(Date.now());
    if (SEL == null) SEL = hoy;
    const lun = lunes(SEL), dias = [0, 1, 2, 3, 4, 5, 6].map(i => masDias(lun, i));
    const deDia = (d) => dd.js.filter(j => dia0(j.ini) === d);
    const w = semanaISO(new Date(lun + 12 * H));
    const corto = (t, o) => new Date(t).toLocaleDateString(LOC, o);
    const estado = (js) => !js.length ? "" : js.some(j => j.clase === "pendiente") ? "p" : js.some(j => j.clase === "falta") ? "r" : js.some(j => j.clase === "reducido") ? "a" : "v";
    const otroDia = (j) => dia0(j.fin) !== dia0(j.ini) ? " (" + corto(j.fin, { weekday: "short" }) + ")" : "";

    let h = `<div class="dsd-cab"><button type="button" class="btn-ic" data-sem-mueve="-7" aria-label="${esc(T("Semana anterior"))}" title="${esc(T("Semana anterior"))}">${icono("izq", "p")}</button>
      <div><b>${esc(T("Semana {n}", { n: w.n }))}</b><small>${esc(corto(lun, { day: "numeric", month: "short" }))} – ${esc(corto(dias[6], { day: "numeric", month: "short" }))}</small></div>
      <button type="button" class="btn-ic" data-sem-mueve="7" aria-label="${esc(T("Semana siguiente"))}" title="${esc(T("Semana siguiente"))}" ${lun >= lunes(hoy) ? "disabled" : ""}>${icono("der", "p")}</button></div>
      ${lun !== lunes(hoy) ? `<p class="dsd-hoy"><button type="button" class="enlace-desact" data-sem-hoy>${esc(T("Volver a hoy"))}</button></p>` : ""}`;

    if (VISTA === "dia") {
      h += `<div class="dsd-tira" role="group" aria-label="${esc(T("Días de la semana"))}">${dias.map(d => {
        const e = estado(deDia(d));
        return `<button type="button" class="dsd-d${d === hoy ? " hoy" : ""}" data-dia-desc="${d}" aria-pressed="${d === SEL}"><small>${esc(corto(d, { weekday: "short" }))}</small><b>${new Date(d).getDate()}</b><i class="dsd-p ${e}"></i></button>`;
      }).join("")}</div>`;
      const js = deDia(SEL);
      const tit = `<p class="dsd-fecha">${esc(corto(SEL, { weekday: "long", day: "numeric", month: "long" }))}${SEL === hoy ? " · " + esc(T("hoy")) : ""}</p>`;
      let det = tit;
      const campos = (j) => `<div class="dsd-campos"><label>${esc(T("Entrada"))}<input type="time" id="dsd-ini" value="${j ? horaInput(j.ini) : ""}"></label>
          <label>${esc(T("Salida"))}<input type="time" id="dsd-fin" value="${j ? horaInput(j.fin) : ""}"></label></div>
        ${!j || j.clase === "pendiente" || j.manual ? `<label class="dsd-una">${esc(T("Descanso después (horas, si ya lo sabes)"))}<input type="text" inputmode="decimal" id="dsd-desc" value="${j && j.manual ? esc(String(j.desc_h).replace(".", ",")) : ""}" placeholder="11"></label>` : ""}
        <p class="ayuda">${esc(T("Si la salida es antes que la entrada, se apunta que acabaste al día siguiente."))}</p>
        <p class="msg" id="dsd-msg" role="alert"></p>`;
      if (MODO === "nueva" || (!js.length && SEL <= hoy)) {
        det += `<h3 class="dsd-sub">${esc(js.length ? T("Otra jornada este día") : T("Sin apuntar"))}</h3>${campos(null)}
          <div class="botones"><button type="button" class="btn" id="dsd-guarda">${esc(T("Guardar jornada"))}</button>${js.length ? `<button type="button" class="enlace-desact" data-dsd-cancela>${esc(T("Cancelar"))}</button>` : ""}</div>`;
      } else if (!js.length) {
        det += `<p class="desc-vacio">${esc(T("Este día todavía no ha llegado."))}</p>`;
      }
      if (MODO !== "nueva") js.forEach(j => {
        const sel = MODO.slice(2) === j.id, ini = Math.max(0, (j.ini - SEL) / DIA * 100), fin = Math.min(100, (j.fin - SEL) / DIA * 100);
        det += `<div class="dsd-j" data-j="${esc(j.id)}">`;
        if (sel && MODO[0] === "e") {
          det += `<h3 class="dsd-sub">${esc(T("Cambiar la jornada"))}</h3>${campos(j)}
            <div class="botones"><button type="button" class="btn" id="dsd-guarda" data-id="${esc(j.id)}">${esc(T("Guardar los cambios"))}</button><button type="button" class="enlace-desact" data-dsd-cancela>${esc(T("Cancelar"))}</button></div>`;
        } else {
          det += `<div class="dsd-grande"><b><bdi>${esc(hc((j.fin - j.ini) / H))}</bdi></b><span><bdi>${esc(hora(j.ini))} → ${esc(hora(j.fin))}</bdi>${esc(otroDia(j))}</span></div>
            <div class="dsd-pista" role="img" aria-label="${esc(T("Lo trabajado dentro de las 24 horas del día"))}"><i style="left:${ini.toFixed(1)}%;width:${Math.max(1, fin - ini).toFixed(1)}%"></i></div>
            <div class="dsd-marcas"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>`;
          if (j.clase === "pendiente") {
            det += `<div class="dsd-caja p"><b>${esc(T("Falta apuntar el descanso"))}</b><small>${esc(T("Se apunta solo cuando apuntes la jornada siguiente o el descanso semanal. Si ya lo sabes, pon aquí las horas."))}</small></div>`;
            // mientras se edita o se borra otra cosa, sin la casilla rápida (así solo hay un #dsd-msg en la página)
            if (!MODO) det += `<label class="dsd-una">${esc(T("Descanso después (horas)"))}<input type="text" inputmode="decimal" id="dsd-rapido-h" placeholder="11"></label>
              <p class="msg" id="dsd-msg" role="alert"></p>
              <div class="botones"><button type="button" class="btn" id="dsd-rapido" data-id="${esc(j.id)}">${esc(T("Guardar descanso"))}</button></div>`;
          } else {
            const col = COL_D[j.clase] || "g";
            det += `<div class="dsd-caja ${col}"><b>${esc(j.semanal ? T("Le sigue el descanso semanal") : T("Descanso después: {h}", { h: hc(j.descanso) }))}</b><small>${esc([j.semanal ? hc(j.descanso) : tipoD(j), j.manual ? T("apuntado a mano") : ""].filter(Boolean).join(" · "))}</small></div>`;
            if (j.clase === "falta") det += `<p class="desc-mal">${icono("alerta", "p")}${esc(j.doble ? T("No caben 9 h de descanso dentro de las 30 h desde que empezaste.") : T("No caben 9 h de descanso dentro de las 24 h desde que empezaste."))}</p>`;
            if (j.demasiados) det += `<p class="desc-mal">${icono("alerta", "p")}${esc(T("Más de 3 descansos diarios reducidos entre dos descansos semanales."))}</p>`;
          }
          if (sel && MODO[0] === "b") det += `<div class="dsd-pregunta" role="alert"><p>${esc(T("¿Borrar esta jornada? No se puede deshacer."))}</p>
              <div class="botones"><button type="button" class="btn peligro" id="dsd-borra-si" data-id="${esc(j.id)}">${esc(T("Sí, borrarla"))}</button><button type="button" class="enlace-desact" data-dsd-cancela>${esc(T("Cancelar"))}</button></div></div>`;
          else det += `<div class="botones dsd-bots"><button type="button" class="btn sec" data-dsd-edita="${esc(j.id)}">${icono("editar", "p")}${esc(T("Editar"))}</button><button type="button" class="btn sec" data-dsd-borra="${esc(j.id)}">${icono("borrar", "p")}${esc(T("Borrar"))}</button></div>`;
        }
        det += `</div>`;
      });
      if (js.length && !MODO && SEL <= hoy) det += `<p class="dsd-otra"><button type="button" class="enlace-desact" data-dsd-nueva>${esc(T("Apuntar otra jornada este día"))}</button></p>`;
      if (SEL === hoy && DATOS.hoy) det += `<p class="ayuda">${esc(T("Tienes una jornada en marcha desde las {hora}: se apunta sola al pulsar «Termino la jornada» en «Hoy».", { hora: hora(DATOS.hoy.ini) }))}</p>`;
      h += `<section class="dsd-det" aria-live="polite">${det}</section>`;
    } else {
      h += `<div class="dsd-lista">${dias.map(d => {
        const js = deDia(d), e = estado(js), ult = js[js.length - 1];
        const tot = js.reduce((t, j) => t + (j.fin - j.ini) / H, 0);
        const centro = js.length ? `<b><bdi>${esc(hc(tot))}</bdi></b><span>${js.map(j => "<bdi>" + esc(hora(j.ini)) + " → " + esc(hora(j.fin)) + "</bdi>" + esc(otroDia(j))).join(" · ")}</span>`
          : `<b class="ds-sin">${esc(T("Sin apuntar"))}</b><span>${esc(d > hoy ? "" : d === hoy ? T("Hoy · toca para apuntar") : T("Toca para apuntar"))}</span>`;
        const der = !ult ? "" : ult.clase === "pendiente" ? `<b>${esc(T("Falta"))}</b>${esc(T("descanso"))}` : ult.semanal ? `<b>${esc(T("Semanal"))}</b>${esc(T("descanso"))}` : `<b><bdi>${esc(hc(ult.descanso))}</bdi></b>${esc(T("descanso"))}`;
        return `<button type="button" class="dsd-fila${d === hoy ? " hoy" : ""}" data-dia-lista="${d}"><i class="dsd-p ${e}"></i><span class="dsd-nom">${esc(corto(d, { weekday: "short", day: "numeric" }))}</span><span class="dsd-centro">${centro}</span><span class="dsd-der ${e}">${der}</span></button>`;
      }).join("")}</div>`;
    }
    // Total de la semana
    const deSemana = dd.js.filter(j => j.ini >= lun && j.ini < masDias(lun, 7));
    const trab = deSemana.reduce((t, j) => t + (j.fin - j.ini) / H, 0);
    const red = lun === lunes(hoy) ? T("{n} reducidos libres", { n: Math.max(0, 3 - dd.reducidosAhora) }) : T("{n} reducidos", { n: deSemana.filter(j => j.clase === "reducido").length });
    h += `<p class="dsd-total"><span>${esc(T("Esta semana"))}</span><span><b><bdi>${esc(hc(trab))}</bdi></b> · ${esc(red)}</span></p>
      <p class="dsd-leyenda"><span><i class="dsd-p v"></i>${esc(T("normal"))}</span><span><i class="dsd-p a"></i>${esc(T("reducido"))}</span><span><i class="dsd-p r"></i>${esc(T("no llega"))}</span><span><i class="dsd-p p"></i>${esc(T("falta el descanso"))}</span></p>`;
    caja.innerHTML = h;

    // Botones
    caja.querySelectorAll("[data-sem-mueve]").forEach(b => b.onclick = () => { SEL = Math.min(hoy, masDias(SEL, +b.dataset.semMueve)); MODO = ""; pinta(); });
    caja.querySelectorAll("[data-sem-hoy]").forEach(b => b.onclick = () => { SEL = hoy; MODO = ""; pinta(); });
    caja.querySelectorAll("[data-dia-desc]").forEach(b => b.onclick = () => { SEL = +b.dataset.diaDesc; MODO = ""; pinta(); });
    caja.querySelectorAll("[data-dia-lista]").forEach(b => b.onclick = () => { SEL = +b.dataset.diaLista; VISTA = "dia"; MODO = ""; pinta(); });
    caja.querySelectorAll("[data-dsd-cancela]").forEach(b => b.onclick = () => { MODO = ""; pinta(); });
    caja.querySelectorAll("[data-dsd-nueva]").forEach(b => b.onclick = () => { MODO = "nueva"; pinta(); });
    caja.querySelectorAll("[data-dsd-edita]").forEach(b => b.onclick = () => { MODO = "e:" + b.dataset.dsdEdita; pinta(); });
    caja.querySelectorAll("[data-dsd-borra]").forEach(b => b.onclick = () => { MODO = "b:" + b.dataset.dsdBorra; pinta(); });
    const mal = (t) => { const m = $("dsd-msg"); if (m) { m.textContent = t; m.className = "msg err"; } };
    const descOk = (v) => { if (String(v || "").trim() === "") return null; const n = leeHoras(v); return Number.isFinite(n) && n > 0 && n <= 24 * 14 ? Math.round(n * 60) / 60 : NaN; };
    if ($("dsd-borra-si")) $("dsd-borra-si").onclick = () => {
      const id = $("dsd-borra-si").dataset.id; MOVIL.al();
      DATOS.jornadas = DATOS.jornadas.filter(x => x.id !== id); MODO = ""; guarda(); pinta();
    };
    if ($("dsd-rapido")) $("dsd-rapido").onclick = () => {
      const n = descOk($("dsd-rapido-h").value);
      if (n == null || Number.isNaN(n)) return mal(T("Escribe las horas de descanso (por ejemplo 11 o 9,5)."));
      const x = DATOS.jornadas.find(y => y.id === $("dsd-rapido").dataset.id); if (!x) return;
      if (x.fin + n * H > Date.now() + MIN) return mal(T("Ese descanso todavía no ha terminado. Apúntalo cuando acabe."));
      x.desc_h = n; guarda(); pinta();
    };
    if ($("dsd-guarda")) $("dsd-guarda").onclick = () => {
      const id = $("dsd-guarda").dataset.id, x = id ? DATOS.jornadas.find(y => y.id === id) : null;
      const ini = enDia(SEL, $("dsd-ini").value); let fin = enDia(SEL, $("dsd-fin").value);
      if (ini == null || fin == null) return mal(T("Pon la hora de entrada y la de salida."));
      if (fin <= ini) fin = enDia(masDias(SEL, 1), $("dsd-fin").value);
      // Al cambiar una jornada de más de 24 h (doble tripulación), la salida puede ser un día más tarde: la más cercana a la que tenía
      const otra = enDia(masDias(dia0(fin), 1), $("dsd-fin").value);
      if (x && x.fin - x.ini > 24 * H && Math.abs(otra - x.fin) < Math.abs(fin - x.fin)) fin = otra;
      if (fin - ini > 30 * H) return mal(T("Una jornada no puede pasar de 30 horas. Revisa las fechas."));
      if (fin > Date.now() + MIN) return mal(T("El final no puede ser en el futuro."));
      if (DATOS.jornadas.some(y => y.id !== id && ini < y.fin && fin > y.ini)) return mal(T("Se solapa con otra jornada que ya tienes apuntada."));
      if (DATOS.lista.some(y => y.tipo !== "comp" && ini < y.fin && fin > y.ini)) return mal(T("Se solapa con un descanso semanal apuntado."));
      const dc = $("dsd-desc") ? descOk($("dsd-desc").value) : undefined;
      if (Number.isNaN(dc)) return mal(T("Escribe las horas de descanso (por ejemplo 11 o 9,5)."));
      if (dc && fin + dc * H > Date.now() + MIN) return mal(T("Ese descanso todavía no ha terminado. Apúntalo cuando acabe."));
      if (x) { x.ini = ini; x.fin = fin; if (dc !== undefined) { if (dc) x.desc_h = dc; else delete x.desc_h; } }
      else { const n = { id: Date.now().toString(36), ini, fin, partido: false, doble: !!DATOS.doble, ferry: false }; if (dc) n.desc_h = dc; DATOS.jornadas.push(n); }
      MODO = ""; guarda(); pinta();
    };
  }

  // ---------- Copia en PDF ----------
  // Un PDF sencillo hecho aquí mismo (sin librerías ni servidores): se puede leer, imprimir o mandar.
  // Lleva dentro, en una línea de comentario que los lectores de PDF no enseñan, los datos para recuperarlos
  // con «Recuperar una copia» (también valen las copias antiguas en .json).
  const MARCA = "%CCOO-DESCANSOS:";
  function hazPDF() {
    const locAntes = LOC; LOC = "es-ES"; // la copia va siempre en español (y la letra del PDF no tiene alfabetos como el árabe)
    try { return hazPDFes(); } finally { LOC = locAntes; }
  }
  function hazPDFes() {
    // v115 (lo pidió el padre: «es mucha info y mucho texto, te puede liar»): como el PDF de «Mis incentivos», con bandas y colores fijos:
    // verde = bien (normal, compensado, en casa), naranja = reducido, rojo = atención o por compensar, azul = información; gris = notas
    const c = calcula(), lineas = []; // [texto, tamaño, negrita, sangría, color] o { banda, color, tam }
    const ROJO = [0.671, 0.063, 0.071], VERDE = [0.106, 0.498, 0.231], NARANJA = [0.78, 0.42, 0], AZUL = [0.118, 0.31, 0.612], GRIS = [0.42, 0.42, 0.42], ASFALTO = [0.082, 0.098, 0.118];
    const L = (t, tam = 10, neg = false, x = 0, color) => lineas.push([t, tam, neg, x, color]);
    const B = (t) => lineas.push({ banda: t, color: ASFALTO, tam: 12 }, ["", 3]);
    const X = LOGO ? 70 : 0; // con el logo a la izquierda (v88)
    lineas.push({ banda: "Mis descansos · Sección Sindical CCOO Calsina Carré", color: ROJO, tam: 13, x: X }, ["", 4]);
    L("Mis descansos", 22, true, X, ROJO);
    L("Copia hecha el " + new Date().toLocaleString("es-ES", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) + " · Transporte " + (DATOS.internacional ? "internacional" : "nacional"), 9, false, X, GRIS);
    L("Colores: azul = tiempos de descanso · verde = bien · naranja = reducido · rojo = atención o por compensar", 9, true, X, GRIS); L("", 6);
    if (c.prox) {
      B("Próximo descanso semanal");
      L("Tiene que empezar antes del " + fmt(c.prox.limite) + ".", 13, true, 0, AZUL);
      L(c.prox.normal ? "Tiene que ser normal: 45 horas seguidas o más." : "Puede ser reducido (24 horas) o normal (45 horas).", 11, true, 0, c.prox.normal ? ROJO : VERDE); L("");
    }
    if (c.pendientes.length) {
      B("Horas por compensar");
      L("Total por compensar: " + horas(c.pendientes.reduce((t, d) => t + d.queda, 0)), 14, true, 0, ROJO);
      c.pendientes.forEach(d => L("- " + horas(d.queda) + " del descanso del " + fmt(d.de.ini) + ". " + (d.plazo < Date.now() ? "El plazo acabó el " : "Antes del ") + fmtDia(d.plazo - 1) + " a medianoche.", 10, d.plazo < Date.now(), 6, d.plazo < Date.now() ? ROJO : NARANJA));
      L("");
    }
    if (c.ultimos12.length) {
      B("En casa y en fin de semana");
      const min = DATOS.internacional ? 5 : 7;
      // Rojo solo si ya no se llega al mínimo; azul mientras faltan descansos por apuntar de los 12
      const n = c.ultimos12.length, falta = 12 - n;
      L(`${c.enCasa} de ${n} descansos en casa (mínimo ${min} de cada 12).`, 11, true, 0, c.enCasa >= min ? VERDE : c.enCasa + falta >= min ? AZUL : ROJO);
      L(`${c.findeCasa} en casa y en fin de semana (al menos 1 cada 12 semanas).`, 11, true, 0, c.findeCasa ? VERDE : falta > 0 ? AZUL : ROJO); L("");
    }
    const dd = calculaDiario(c);
    if (dd.js.length) {
      B("Jornadas y descanso diario");
      const COL = { normal: VERDE, reducido: NARANJA, partido: AZUL, falta: ROJO, pendiente: GRIS };
      [...dd.js].reverse().forEach(j => {
        L(fmt(j.ini) + "  a  " + fmt(j.fin), 10, true);
        const et = { normal: j.doble ? "descanso diario de 9 h (doble tripulación)" : "descanso diario normal", reducido: "descanso diario reducido", partido: "descanso diario partido (3 h + 9 h)", falta: "descanso diario insuficiente", pendiente: "falta apuntar lo siguiente" }[j.clase];
        // v127 (petición n.º 2 del padre: «todos los tiempos de descanso en azul, mejor visual»): la jornada en una línea y el descanso en otra, en azul y más grande
        L([horas((j.fin - j.ini) / H) + " de jornada", j.ferry ? "cortado por ferry o tren" : ""].filter(Boolean).join(" · "), 10, false, 12);
        if (j.descanso != null) L("Descanso después: " + horas(j.descanso) + " · " + et + (j.semanal ? " · le sigue el descanso semanal" : ""), 11, true, 12, AZUL);
        else L(et + (j.semanal ? " · le sigue el descanso semanal" : ""), 10, false, 12, COL[j.clase]);
        if (j.clase === "falta") L("Atención: descanso diario insuficiente.", 10, true, 12, ROJO);
        if (j.demasiados) L("Atención: más de 3 descansos diarios reducidos entre dos semanales.", 10, true, 12, ROJO);
        L("", 4);
      });
      L("");
    }
    B("Descansos semanales");
    const filas = [...DATOS.lista].sort((a, b) => b.fin - a.fin);
    if (!filas.length) L("Todavía no hay nada apuntado.", 10, false, 0, GRIS);
    filas.forEach(x => {
      if (x.tipo === "comp") { L("Compensación de " + horas(+x.horas) + ", sumada a un descanso que acabó el " + fmt(x.fin) + ".", 10, true, 0, VERDE); return; }
      const sd = c.sem.find(y => y.id === x.id), deuda = c.deudas.find(d => d.de.id === x.id);
      L(fmt(x.ini) + "  a  " + fmt(x.fin), 10, true);
      L("Descanso: " + horas(sd.h) + " · " + (sd.clase === "normal" ? "normal" : sd.clase === "reducido" ? "reducido" : "no llega a 24 h"), 11, true, 12, AZUL);
      if (sd.clase !== "normal" && sd.clase !== "reducido") L("Atención: un descanso semanal tiene que ser de 24 horas o más.", 10, true, 12, ROJO);
      const det = [x.casa ? "en casa" : "", tocaFinde(x.ini, x.fin) ? "fin de semana" : "", x.cabina ? "en la cabina" : ""].filter(Boolean).join(" · ");
      if (det) L(det, 10, false, 12);
      if (deuda) L(deuda.queda > 0.05 ? "Faltan " + horas(deuda.queda) + " por compensar" : "Compensado", 10, true, 12, deuda.queda > 0.05 ? ROJO : VERDE);
      if (sd.tarde) L("Atención: empezó " + horas(sd.tarde) + " tarde (más de 6 días desde el anterior).", 10, true, 12, ROJO);
      if (sd.seguidos) L("Atención: dos semanas seguidas sin descanso normal.", 10, true, 12, ROJO);
      if (sd.enCabina) L("Atención: el descanso normal no se puede hacer en la cabina.", 10, true, 12, ROJO);
      L("", 4);
    });
    L("");
    L("Solo es una ayuda para organizarte; no es una prueba oficial ni sustituye al tacógrafo. Manda lo que registra el tacógrafo y el Reglamento (CE) 561/2006. Cálculos según el cuadernillo «Tiempos de conducción y descanso» de FENADISMER (mayo 2026) y el II Acuerdo Marco.", 8, false, 0, GRIS);
    L("Para volver a cargar estos datos en la app: Zona Conductores > Mis descansos > Recuperar una copia, y elige este PDF.", 8, false, 0, GRIS);
    return pdfSencillo(lineas, MARCA + btoa(JSON.stringify({ app: "ccoo-descansos", ...DATOS })), { logo: LOGO });
  }

  // ---------- Formularios ----------
  let LOGO = null; // el logo para el PDF (v88)
  function prepara() {
    if (!$("v-descansos")) return;
    if (typeof logoParaPDF === "function") logoParaPDF().then(l => { LOGO = l; });
    const ahora = new Date(); ahora.setMinutes(0, 0, 0);
    $("desc-ini").value = aLocal(ahora.getTime() - 48 * H); $("desc-fin").value = aLocal(ahora.getTime());
    $("desc-guardar").onclick = () => {
      const ini = new Date($("desc-ini").value).getTime(), fin = new Date($("desc-fin").value).getTime(), m = $("desc-msg");
      m.className = "msg";
      if (!ini || !fin) return aviso(T("Pon cuándo empezó y cuándo acabó el descanso."));
      if (fin <= ini) return aviso(T("El final tiene que ser después del principio."));
      if (fin - ini > 14 * DIA) return aviso(T("Un descanso de más de 14 días no parece un descanso semanal (¿vacaciones?). Revisa las fechas."));
      if (DATOS.lista.some(x => x.tipo !== "comp" && ini < x.fin && fin > x.ini)) return aviso(T("Se solapa con otro descanso que ya tienes apuntado."));
      DATOS.lista.push({ id: Date.now().toString(36), ini, fin, casa: $("desc-casa").checked, cabina: $("desc-cabina").checked });
      guarda(); ok(T("Descanso guardado en este móvil."));
      $("desc-casa").checked = $("desc-cabina").checked = false; pinta();
    };
    $("desc-comp-guardar").onclick = () => {
      const fin = new Date($("desc-comp-fin").value).getTime(), n = parseFloat(String($("desc-comp-h").value).replace(",", "."));
      if (!fin || !(n > 0 && n < 45)) return aviso(T("Pon cuándo acabó ese descanso y cuántas horas de compensación le sumaste."));
      DATOS.lista.push({ id: Date.now().toString(36), tipo: "comp", fin, horas: n });
      guarda(); $("desc-comp-h").value = ""; ok(T("Compensación apuntada.")); pinta();
    };
    $("desc-comp-fin").value = aLocal(ahora.getTime());
    $("desc-internacional").onchange = () => { DATOS.internacional = $("desc-internacional").checked; guarda(); pinta(); };
    $("desc-doble").onchange = () => { DATOS.doble = $("desc-doble").checked; $("desc-j-doble").checked = DATOS.doble; guarda(); pinta(); };
    // Jornada apuntada a mano
    $("desc-j-ini").value = aLocal(ahora.getTime() - 10 * H); $("desc-j-fin").value = aLocal(ahora.getTime()); $("desc-j-doble").checked = !!DATOS.doble;
    $("desc-j-guardar").onclick = () => {
      const ini = new Date($("desc-j-ini").value).getTime(), fin = new Date($("desc-j-fin").value).getTime(), m = $("desc-j-msg");
      const mal = (t) => { m.textContent = t; m.className = "msg err"; };
      if (!ini || !fin) return mal(T("Pon cuándo empezaste y cuándo terminaste."));
      if (fin <= ini) return mal(T("El final tiene que ser después del principio."));
      if (fin - ini > 30 * H) return mal(T("Una jornada no puede pasar de 30 horas. Revisa las fechas."));
      if (DATOS.jornadas.some(x => ini < x.fin && fin > x.ini)) return mal(T("Se solapa con otra jornada que ya tienes apuntada."));
      if (DATOS.lista.some(x => x.tipo !== "comp" && ini < x.fin && fin > x.ini)) return mal(T("Se solapa con un descanso semanal apuntado."));
      DATOS.jornadas.push({ id: Date.now().toString(36), ini, fin, partido: $("desc-j-partido").checked, doble: $("desc-j-doble").checked, ferry: $("desc-j-ferry").checked });
      guarda(); m.textContent = T("Jornada guardada en este móvil."); m.className = "msg ok";
      $("desc-j-partido").checked = $("desc-j-ferry").checked = false; pinta();
    };
    $("desc-avisar").onchange = () => { DATOS.avisos = $("desc-avisar").checked; guarda(); pinta(); };
    // Copia en un archivo: para el móvil nuevo o por si se borran los datos del navegador
    $("desc-copia").onclick = () => {
      const blob = hazPDF();
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "mis-descansos-" + new Date().toISOString().slice(0, 10) + ".pdf";
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    $("desc-recupera").onchange = async () => {
      const f = $("desc-recupera").files[0]; $("desc-recupera").value = ""; if (!f) return;
      try {
        const txt = await f.text(), i = txt.indexOf(MARCA);
        const d = JSON.parse(txt.startsWith("%PDF") ? (i < 0 ? "" : atob(txt.slice(i + MARCA.length, txt.indexOf("\n", i)).trim())) : txt);
        if (d.app !== "ccoo-descansos" || !Array.isArray(d.lista)) throw 0;
        const lista = d.lista.filter(x => x && typeof x.id === "string" && Number.isFinite(x.fin) && (x.tipo === "comp" ? Number.isFinite(+x.horas) : Number.isFinite(x.ini)))
          .map(x => x.tipo === "comp" ? { id: x.id, tipo: "comp", fin: x.fin, horas: +x.horas } : { id: x.id, ini: x.ini, fin: x.fin, casa: !!x.casa, cabina: !!x.cabina });
        const jornadas = (Array.isArray(d.jornadas) ? d.jornadas : []).filter(j => j && typeof j.id === "string" && Number.isFinite(j.ini) && Number.isFinite(j.fin))
          .map(j => ({ id: j.id, ini: j.ini, fin: j.fin, cond: Number.isFinite(+j.cond) ? +j.cond : 0, doble: !!j.doble, partido: !!j.partido, ferry: !!j.ferry, ...(+j.desc_h > 0 ? { desc_h: +j.desc_h } : {}) }));
        // v151: ya no se sustituye lo que hay: se añaden los apuntes que no estén en el móvil (mismo id = el mismo apunte, se queda el del móvil)
        MOVIL.al();
        const vacio = !DATOS.lista.length && !DATOS.jornadas.length;
        const nl = lista.filter(x => !DATOS.lista.some(y => y.id === x.id)), nj = jornadas.filter(j => !DATOS.jornadas.some(y => y.id === j.id));
        if (!nl.length && !nj.length) { aviso(T("Esa copia no tiene apuntes nuevos: ya los tienes todos en este móvil.")); return; }
        if (!confirm(vacio ? T("La copia tiene {n} apuntes. ¿Recuperarlos en este móvil?", { n: nl.length + nj.length })
          : T("La copia tiene {n} apuntes que no están en este móvil. Se añaden a los que ya tienes (no se borra nada). ¿Seguir?", { n: nl.length + nj.length }))) return;
        if (vacio) DATOS = completa({ lista: nl, jornadas: nj, internacional: !!d.internacional, doble: !!d.doble, avisos: d.avisos !== false, ver: d.ver || {}, aviso: d.aviso || {} });
        else { DATOS.lista.push(...nl); DATOS.jornadas.push(...nj); DATOS = completa(DATOS); }
        guarda(); pinta();
        ok(T("Copia recuperada."));
      } catch (_) { aviso(T("Ese archivo no es una copia de «Mis descansos». Elige el PDF (o el .json antiguo) que guardaste con «Guardar una copia».")); }
    };
    $("desc-borrar").onclick = () => {
      if (!confirm(T("¿Borrar todos tus descansos de este móvil? Si no tienes copia, no se podrán recuperar."))) return;
      MOVIL.al();
      DATOS = completa({ lista: [], jornadas: [], hoy: null, internacional: DATOS.internacional, doble: DATOS.doble, avisos: DATOS.avisos, ver: DATOS.ver, aviso: DATOS.aviso }); guarda();
      const ep = endpoint(); if (ep) sb.rpc("programar_descanso", { p_endpoint: ep, p_avisos: [] }).then(() => {}, () => {});
      pinta();
    };
    document.querySelectorAll("#v-descansos [data-tab]").forEach(b => b.onclick = () => { DATOS.tab = b.dataset.tab; guarda(); pinta(); });
    document.querySelectorAll("#v-descansos [data-apunte]").forEach(b => b.onclick = () => { DATOS.apunte = b.dataset.apunte; guarda(); pinta(); });
    $("desc-idioma").onchange = async () => { ponMiIdioma($("desc-idioma").value); };
    addEventListener("mi-idioma", async () => { await cargaIdioma(); pintaFijos(); pinta(); });
    pintaFijos(); pinta();
    cargaIdioma().then(() => { if (miIdioma()) { pintaFijos(); pinta(); } });
    // Cada minuto se actualiza la cuenta atrás si está a la vista
    setInterval(() => { if ($("v-descansos").classList.contains("activa")) pinta(); }, 30000);
    addEventListener("hashchange", () => { if (location.hash === "#descansos") pinta(); });
  }
  prepara();
})();
