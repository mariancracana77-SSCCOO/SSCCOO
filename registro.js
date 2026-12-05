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
  // v264: «ti» = el símbolo del tacógrafo (volante, martillos, cuadro con raya, cama); carga y descarga son «otros trabajos»
  const K = {
    c: { n: "Conducción", ic: "volante", t: "c" },
    ca: { n: "Carga", ic: "descargar", t: "o" },
    de: { n: "Descarga", ic: "subir", t: "o" },
    o: { n: "Otros trabajos", ic: "martillos", t: "o" },
    d: { n: "Disponibilidad", ic: "dispon", t: "d" },
    r: { n: "Descanso", ic: "cama", t: "r" },
  };
  const TIPO = { c: "Conducción", o: "Otros trabajos", d: "Disponibilidad", r: "Pausa o descanso" };
  /* fin textos */
  const ORDEN = ["c", "ca", "de", "o", "d", "r"];
  const DIA = 24 * H;

  // Lunes 00:00 (hora del móvil) de la semana de «t»
  function lunes(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  function semanaAntes(l) { const d = new Date(l); d.setDate(d.getDate() - 7); return d.getTime(); }
  // Medianoche del día de «t» y del día siguiente (con el cambio de hora un día puede tener 23 o 25 h)
  function inicioDia(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function diaSiguiente(t) { const d = new Date(inicioDia(t)); d.setDate(d.getDate() + 1); return d.getTime(); }
  function diaAnterior(t) { const d = new Date(inicioDia(t)); d.setDate(d.getDate() - 1); return d.getTime(); }
  // Lo que cae de [s, e] dentro de [a, b]
  const dentro = (s, e, a, b) => Math.max(0, Math.min(e, b) - Math.max(s, a));
  // Cada actividad con su fin (el inicio de la siguiente, o ahora). m = hora corregida a mano
  function tramos(log, now) {
    return log.map((x, i) => ({ k: x.k, t: (K[x.k] || K.o).t, s: x.s, e: i + 1 < log.length ? log[i + 1].s : Math.max(x.s, now), m: !!x.m, abierta: i === log.length - 1 }));
  }
  // Tramos seguidos del mismo tipo (p. ej. carga y luego descarga = otros trabajos) juntos en uno, para las cuentas
  function bloques(log, now) {
    const b = [];
    tramos(log, now).forEach(g => { const u = b[b.length - 1]; if (u && u.t === g.t && u.e === g.s) { u.e = g.e; u.abierta = g.abierta; } else b.push({ t: g.t, s: g.s, e: g.e, abierta: g.abierta }); });
    return b;
  }
  // Las cuentas del Reglamento (CE) 561/2006 (artículos 4, 6, 7 y 8; ver la nota de la petición 96 en el vault)
  //  - pausa: 45 min tras 4 h 30, o 15 min y luego 30 min (art. 7). Solo cuenta el descanso (la disponibilidad no).
  //  - descanso diario (art. 4 g): normal 11 h; partido 3 h + 9 h (en ese orden); reducido 9 h a 11 h (máx. 3 entre
  //    dos semanales, art. 8.4). Tiene que estar hecho dentro de las 24 h desde el final del descanso anterior (art. 8.2).
  //  - descanso semanal (art. 4 h): normal 45 h, reducido 24 h. Empezarlo antes de que acaben seis periodos de 24 h desde
  //    el final del anterior (art. 8.6). Un descanso semanal también cierra la jornada.
  function calcula(log, now) {
    const sem = lunes(now), semAnt = semanaAntes(sem);
    let cont = 0, parte15 = false, jd = 0, jw = 0, jdisp = 0, jIni = log.length ? log[0].s : now, jIniSeguro = false, wk = 0, pw = 0;
    let parte3 = false, reducidos = 0, semanal = null;
    const jornadas = [], descansos = []; // descansos: {s, e, tipo, abierta}
    bloques(log, now).forEach((g) => {
      const d = g.e - g.s;
      if (g.t === "c") {
        cont += d; jd += d; jw += d;
        wk += dentro(g.s, g.e, sem, now);
        pw += dentro(g.s, g.e, semAnt, sem);
      } else if (g.t === "o") {
        jw += d;
      } else if (g.t === "d") {
        jdisp += d; // la disponibilidad no es pausa ni descanso: no cambia la conducción seguida
      } else if (g.t === "r") {
        let tipo;
        if (d >= 24 * H) tipo = d >= 45 * H ? "semanal" : "semanal-reducido";
        else if (d >= 9 * H) tipo = d >= 11 * H ? "diario" : parte3 ? "diario-partido" : "diario-reducido";
        else if (d >= 3 * H) tipo = "parte3";
        else if (d >= 45 * M) tipo = "pausa";
        else if (parte15 && d >= 30 * M) tipo = "pausa30";
        else if (!parte15 && cont > 0 && d >= 15 * M) tipo = "pausa15";
        else tipo = "corto";
        if (tipo.startsWith("semanal") || tipo.startsWith("diario")) {
          if (jd > 0 || jw > 0) jornadas.push({ ini: jIni, fin: g.s, cond: jd, trab: jw });
          jd = 0; jw = 0; jdisp = 0; cont = 0; parte15 = false; parte3 = false; jIni = g.e; jIniSeguro = true;
          if (tipo.startsWith("semanal")) { semanal = { s: g.s, e: g.e, reducido: tipo === "semanal-reducido", abierta: g.abierta }; reducidos = 0; }
          else if (tipo === "diario-reducido") reducidos++;
        } else if (tipo === "parte3" || tipo === "pausa" || tipo === "pausa30") { cont = 0; parte15 = false; if (tipo === "parte3") parte3 = true; }
        else if (tipo === "pausa15") parte15 = true;
        if (tipo !== "corto") descansos.push({ s: g.s, e: g.e, tipo, abierta: g.abierta });
      }
    });
    const ampliadas = jornadas.filter(j => j.ini >= sem && j.cond > 9 * H).length;
    const ult = log[log.length - 1], enDescanso = !!ult && (K[ult.k] || K.o).t === "r";
    const tope = ampliadas >= 2 ? 9 * H : jd > 9 * H ? 10 * H : 9 * H;
    // Descanso diario: tiene que acabar dentro de las 24 h desde jIni → empezarlo como tarde a jIni + 24 h − 11 h (o − 9 h)
    const diario = { limite: jIni + DIA, normalAntes: jIni + DIA - 11 * H, reducidoAntes: reducidos < 3 ? jIni + DIA - 9 * H : null, seguro: jIniSeguro };
    // Descanso semanal: empezarlo como tarde al acabar seis periodos de 24 h desde el final del anterior
    const semanalProx = semanal && !semanal.abierta ? { antes: semanal.e + 6 * DIA } : null;
    return {
      cont, parte15, jd, jw, jdisp, wk, pw, dos: wk + pw, ampliadas, jIni, jIniSeguro, jornadas, descansos, reducidos, semanal, semanalProx, diario, tope,
      quedaSeguida: Math.max(0, 4.5 * H - cont), quedaDia: Math.max(0, tope - jd),
      quedaSemana: Math.max(0, Math.min(56 * H - wk, 90 * H - wk - pw)),
      abierta: ult ? Math.max(0, now - ult.s) : 0, enDescanso,
    };
  }
  // Nombre corto de cada tipo de descanso (para la lista, la vista por días y el PDF)
  const NOMBRE_DESCANSO = { semanal: "Descanso semanal (45 h o más)", "semanal-reducido": "Descanso semanal reducido (24 h a 45 h)", diario: "Descanso diario (11 h o más)",
    "diario-partido": "Descanso diario partido (segunda parte, 9 h o más)", "diario-reducido": "Descanso diario reducido (9 h a 11 h)", parte3: "Primera parte del descanso partido (3 h o más)",
    pausa: "Pausa (45 min o más)", pausa30: "Segunda parte de la pausa (30 min o más)", pausa15: "Primera parte de la pausa (15 min o más)" };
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
    if (c.semanalProx && !c.enDescanso) {
      if (now > c.semanalProx.antes) a.push({ n: "er", x: "Ya han pasado seis periodos de 24 h desde el último descanso semanal: tenías que haber empezado otro." });
      else if (c.semanalProx.antes - now < 12 * H) a.push({ n: "wa", x: "Quedan menos de 12 h para tener que empezar el descanso semanal." });
    }
    if (!a.length) a.push({ n: "ok", x: "Dentro de los límites." });
    return a;
  }
  // Un día del calendario (de 00:00 a 24:00, como la impresión diaria del tacógrafo) o cualquier tramo [a, b]:
  // actividades recortadas al tramo, totales por tipo y descansos que caen dentro. La pantalla y el PDF usan esto mismo.
  function tramo(log, a, b, now) {
    const tot = { c: 0, o: 0, d: 0, r: 0 }, acts = [];
    tramos(log, now).forEach(g => {
      const s = Math.max(g.s, a), e = Math.min(g.e, b);
      if (e <= s && !(g.abierta && g.s >= a && g.s < b)) return;
      tot[g.t] += Math.max(0, e - s);
      acts.push({ k: g.k, t: g.t, s, e, sReal: g.s, eReal: g.e, viene: g.s < a, sigue: g.e > b, m: g.m, abierta: g.abierta && g.e <= b, abiertaReal: g.abierta });
    });
    const desc = calcula(log, now).descansos.filter(x => x.e > a && x.s < b);
    return { a, b, tot, acts, descansos: desc };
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
  // Horas y minutos sin redondear hacia arriba (como el tacógrafo, que cuenta minutos enteros)
  function dur(ms, seg) { ms = Math.max(0, ms); const h = Math.floor(ms / H), m = Math.floor(ms % H / M), s = Math.floor(ms % M / 1000); return h + ":" + dos(m) + (seg ? ":" + dos(s) : ""); }
  function hora(t) { const d = new Date(t); return dos(d.getHours()) + ":" + dos(d.getMinutes()); }
  function dia(t) { const d = new Date(t); return d.getDate() + "/" + (d.getMonth() + 1); }
  // Distancia en km entre dos puntos {la, lo} (fórmula del haversine)
  function km(p, q) {
    const R = 6371.0088, r = Math.PI / 180, dLa = (q.la - p.la) * r, dLo = (q.lo - p.lo) * r;
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(p.la * r) * Math.cos(q.la * r) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
  }
  // La ruta partida en trozos: si entre dos puntos pasan más de HUECO (o hay una marca de parada), no se une con una
  // línea (no se inventa el camino): es un hueco. Devuelve {trozos: [[p…]], huecos: [{s, e}], km}
  const HUECO = 3 * M;
  function trozosRuta(puntos) {
    const trozos = [], huecos = []; let kmT = 0, t = null;
    puntos.forEach(p => {
      const u = t && t[t.length - 1];
      if (!u || (p.n && p.t - u.t > M) || p.t - u.t > HUECO) { if (u) huecos.push({ s: u.t, e: p.t }); t = [p]; trozos.push(t); } // marca de trozo nuevo con más de 1 min sin datos, o más de HUECO
      else { kmT += km(u, p); t.push(p); }
    });
    return { trozos, huecos, km: kmT };
  }
  // v264 (petición 96, Lorena): distancia y velocidad exactas con la ruta. Entre puntos, distancia sobre la esfera
  // (haversine). No cuentan: los puntos con más de 100 m de error ni los saltos imposibles (más de 200 km/h desde el
  // último bueno), y los huecos no suman nada. La velocidad máxima se mide en ratos de al menos 30 s (un punto suelto
  // no la dispara). corr = correcciones a mano {d: {<día>: {km, orig}}, t: {<inicio del tramo>: {km, orig}}}.
  const PRECISO = 100, SALTO = 200, VENTANA = 30000;
  function distancias(puntos, dia0, corr, log, now) {
    corr = corr || {}; const cd = corr.d || {}, ct = corr.t || {};
    const r = trozosRuta(puntos), trozos = []; let descartados = 0;
    r.trozos.forEach(t => {
      let u = null, kmT = 0, ms = 0, vmax = 0, vk = 0, vms = 0;
      t.forEach(p => {
        if (!(p.ac <= PRECISO)) { descartados++; return; }
        if (u) {
          const d = km(u, p), h = (p.t - u.t) / H;
          if (h <= 0 || d / h > SALTO) { descartados++; return; }
          kmT += d; ms += p.t - u.t; vk += d; vms += p.t - u.t;
          if (vms >= VENTANA) { vmax = Math.max(vmax, vk / (vms / H)); vk = 0; vms = 0; }
        }
        u = p;
      });
      const c = ct[t[0].t], mano = !!(c && isFinite(c.km));
      trozos.push({ s: t[0].t, e: t[t.length - 1].t, km: mano ? +c.km : kmT, kmCalc: kmT, mano, ms, media: ms >= VENTANA ? kmT / (ms / H) : null, vmax: vmax || null, puntos: t.length });
    });
    const kmCalc = trozos.reduce((x, t) => x + t.kmCalc, 0), kmTrozos = trozos.reduce((x, t) => x + t.km, 0), ms = trozos.reduce((x, t) => x + t.ms, 0);
    const c = dia0 != null ? cd[dia0] : null, mano = !!(c && isFinite(c.km));
    const vmaxes = trozos.map(t => t.vmax).filter(Boolean);
    return { trozos, huecos: log ? huecosConduciendo(r.huecos, log, now) : r.huecos, kmCalc, km: mano ? +c.km : kmTrozos, mano, manoTrozos: trozos.some(t => t.mano), ms, media: ms >= VENTANA ? kmCalc / (ms / H) : null, vmax: vmaxes.length ? vmaxes.reduce((m, z) => z > m ? z : m, 0) : null, descartados };
  }
  // v264 (petición 96, Lorena): dónde empieza y acaba la jornada y dónde se para o se cambia de actividad. El lugar es el
  // punto guardado más cercano en el tiempo (hasta 5 min); si no hay, sale «sin ubicación» (no se inventa).
  // Los huecos que importan son los que caen mientras se conducía (parado, la ruta no se apunta y no es un fallo)
  function huecosConduciendo(huecos, log, now) {
    const c = tramos(log, now).filter(g => g.t === "c");
    return huecos.filter(h => c.some(g => Math.min(g.e, h.e) - Math.max(g.s, h.s) > HUECO));
  }
  const CERCA = 5 * M;
  // Como el tacógrafo inteligente (Reg. 165/2014, art. 8): posición al empezar y acabar la jornada, en cargas y descargas,
  // cada 3 h de conducción acumulada y al cruzar fronteras; y el país que apunta el conductor a mano (art. 34.7).
  // marcas = las que apunta el conductor a mano: [{t, que: inicio|fin|frontera, pais, la, lo, ac}]
  function lugares(log, a, b, puntos, now, marcas) {
    const desc = calcula(log, now).descansos.filter(x => /^(diario|semanal)/.test(x.tipo));
    const cerca = (t) => { let m = null, dm = CERCA + 1; puntos.forEach(q => { const d = Math.abs(q.t - t) - (q.s ? 1 : 0); if (d < dm) { dm = d; m = q; } }); return m; };
    const kEn = (t) => { let k = null; log.forEach(x => { if (x.s <= t) k = x.k; }); return k; };
    const out = log.filter(x => x.s >= a && x.s < b).map(x => {
      const empieza = desc.find(d => d.s === x.s), acaba = desc.find(d => d.e === x.s && !d.abierta);
      const que = acaba ? "inicio" : empieza ? "fin" : (x.k === "c" ? "sale" : "para");
      return { t: x.s, k: x.k, que, p: cerca(x.s) };
    });
    // Cada 3 h de conducción acumulada (contando toda la conducción apuntada, como el tacógrafo del camión)
    let acc = 0;
    tramos(log, now).filter(g => g.t === "c").forEach(g => {
      const d = g.e - g.s;
      for (let n = Math.floor(acc / (3 * H)) + 1; n * 3 * H <= acc + d; n++) { const t = g.s + n * 3 * H - acc; if (t >= a && t < b) out.push({ t, k: "c", que: "tres", p: cerca(t) }); }
      acc += d;
    });
    (marcas || []).filter(m => m && m.t >= a && m.t < b && QUE_LUGAR[m.que]).forEach(m => out.push({ t: m.t, k: kEn(m.t), que: m.que, mano: true, pais: m.pais || "", zona: typeof m.zona === "string" ? m.zona.slice(0, 60) : "", p: isFinite(m.la) && isFinite(m.lo) ? { t: m.t, la: m.la, lo: m.lo, ac: m.ac } : null }));
    return out.sort((x, y) => x.t - y.t);
  }
  const lugarTxt = (x) => QUE_LUGAR[x.que] + (x.mano ? " (apuntado a mano)" : "") + (x.pais ? " · " + (PAISES[x.pais] || x.pais) : "") + (x.zona ? " · " + x.zona : "") + (x.k && K[x.k] && !x.mano ? " · " + K[x.k].n : "");
  // Países con su símbolo del tacógrafo (el conductor apunta dónde empieza y acaba la jornada y a qué país entra)
  const PAISES = { E: "España", AND: "Andorra", F: "Francia", P: "Portugal", I: "Italia", D: "Alemania", B: "Bélgica", NL: "Países Bajos", L: "Luxemburgo", CH: "Suiza", A: "Austria", UK: "Reino Unido", IRL: "Irlanda", MC: "Mónaco", PL: "Polonia", CZ: "Chequia", SK: "Eslovaquia", H: "Hungría", SLO: "Eslovenia", HR: "Croacia", RO: "Rumanía", BG: "Bulgaria", DK: "Dinamarca", S: "Suecia", FIN: "Finlandia", N: "Noruega", GR: "Grecia", MA: "Marruecos" };
  const QUE_LUGAR = { inicio: "Inicio de jornada", fin: "Fin de jornada", sale: "Sale (conducción)", para: "Parada", tres: "3 h de conducción acumulada", frontera: "Cruce de frontera" };
  window.RegistroCuentas = { K, TIPO, NOMBRE_DESCANSO, calcula, avisos, tramo, tramos, corrige, dur, hora, lunes, inicioDia, diaSiguiente, diaAnterior, km, trozosRuta, distancias, lugares, lugarTxt, PAISES, huecosConduciendo, QUE_LUGAR, HUECO, KEY: "ccoo-registro", KEY_KM: "ccoo-registro-km" };

  const $ = (i) => document.getElementById(i);
  if (!$("v-registro")) return;
  // De momento solo en español: la función «traducir» aún no conoce el grupo «registro» (es del servidor, protegida).
  // Lorena (3/12/2026: «ten en cuenta las traducciones, es muy importante»): idiomas como las demás herramientas
  // (zona-idioma.js, grupo «registro» de la función traducir: registro.js, ruta.js, auto.js y registro-copia.js)
  const T = typeof ZonaIdioma === "function" ? ZonaIdioma("registro", "v-registro", () => { todo(); dispatchEvent(new Event("rg-idioma")); }).T : (x, o) => o ? String(x).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m)) : x;
  window.RegistroT = T; // ruta.js, auto.js y registro-copia.js traducen con este
  const KEY = "ccoo-registro", MAX = 50000; // v264: antes 3000 (se quitaban las más viejas sin avisar); 50000 son muchos años
  let st = { v: 1, log: [], deshacer: null, copia: null, seq: 0 };
  const copia = (k, texto) => { if (window.RegistroCopia) window.RegistroCopia.guarda(k, texto); }; // v264: segunda copia (registro-copia.js)
  let pide = null; // pregunta abierta en la página: {que: "uno", i} | {que: "todo"}
  let fallo = "";
  // seq: cuántas veces se ha guardado (la segunda copia lo usa para saber cuál de las dos está más al día)
  const desde = (g) => (g && Array.isArray(g.log) ? { v: 1, log: g.log.filter(x => x && K[x.k] && isFinite(x.s)).sort((a, b) => a.s - b.s), deshacer: g.deshacer && Array.isArray(g.deshacer.log) ? g.deshacer : null, copia: g.copia && Array.isArray(g.copia.log) ? g.copia : null, seq: +g.seq || 0 } : null);
  try { const g = desde(JSON.parse(localStorage.getItem(KEY) || "null")); if (g) st = g; } catch (e) { /* sin datos o dañados: se empieza vacío, pero no se escribe encima hasta el primer cambio (la segunda copia lo recupera al abrir) */ }
  function guarda() {
    if (st.log.length > MAX) st.log = st.log.slice(-MAX);
    st.seq = (st.seq || 0) + 1;
    const texto = JSON.stringify(st);
    try { localStorage.setItem(KEY, texto); fallo = ""; }
    catch (e) { fallo = "No se ha podido guardar en el móvil (¿memoria llena?). Queda en la segunda copia; guarda también una copia en un archivo."; }
    copia(KEY, texto); // en el mismo momento, aparte
    if (window.RegistroCopia) window.RegistroCopia.estado();
  }
  // Todo cambio deja «Deshacer» con lo de antes
  function cambia(que, fn) {
    const antes = st.log.map(x => ({ ...x }));
    fn();
    st.deshacer = { log: antes, que };
    pide = null;
    guarda(); todo();
  }
  // v264: tras deshacer, borrar o recuperar, la ruta se pone de acuerdo con la última actividad
  const sincroniza = () => { if (window.RegistroRuta && window.RegistroRuta.sincroniza) window.RegistroRuta.sincroniza(); };
  function empieza(k) {
    const u = st.log[st.log.length - 1];
    if (u && u.k === k) return;
    cambia("empezar " + K[k].n, () => st.log.push({ k, s: Date.now() }));
    $("rg-fix").hidden = true;
    if (window.RegistroRuta) window.RegistroRuta.actividad(k); // v264: la ruta empieza sola con Conducción y para con lo demás
  }

  const ico = (n) => `<svg class="icono" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  function botones() {
    const u = st.log[st.log.length - 1];
    // Lorena (3/12/2026): «un botón de me hago un descanso y pum, que pare». Como la tecla del tacógrafo: un toque.
    // Lorena (3/12/2026): «si los dos son lo mismo, quita uno». El descanso solo está en el botón grande; las demás, abajo.
    const enDesc = !!(u && u.k === "r");
    $("rg-rapido").innerHTML = `<button type="button" class="rg-rapido-b rg-${K.r.t}${enDesc ? " on" : ""}" data-k="r" aria-pressed="${enDesc}">${ico(K.r.ic)}<span>${esc(enDesc ? T("En descanso") : T("Me hago un descanso"))}</span></button>`;
    $("rg-botones").innerHTML = ORDEN.filter(k => k !== "r").map(k => `<button type="button" class="rg-b rg-${K[k].t}${u && u.k === k ? " on" : ""}" data-k="${k}" aria-pressed="${!!(u && u.k === k)}">${ico(K[k].ic)}<span>${esc(T(K[k].n))}</span></button>`).join("");
  }
  function reloj() {
    const now = Date.now(), u = st.log[st.log.length - 1];
    if (u) {
      $("rg-que").innerHTML = ico(K[u.k].ic) + `<span>${esc(T(K[u.k].n))}</span>`;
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
    $("rg-cifras").innerHTML = cifras(calcula(st.log, now), now, st.log, !!$("rg-cifras").querySelector("details[open]"));
  }
  // v264 (petición n.º 96: «como suelen ser los tacógrafos»): los tiempos en tres grupos, como la pantalla del aparato.
  // Cada fila: lo que llevas, el máximo y lo que queda (en rojo si te pasas). Lo dudoso sale marcado.
  const cuando = (t, now) => (inicioDia(t) === inicioDia(now) ? T("hoy") : inicioDia(t) === diaSiguiente(now) ? T("mañana") : dia(t)) + " " + T("a las") + " " + hora(t);
  function cifras(c, now, log = st.log, abierto = false) {
    const fila = (n, v, max, extra, mal) => `<div class="rg-cf${mal ? " rg-mal" : ""}"><span>${esc(n)}</span><b>${esc(v)}${max ? ` <small>/ ${esc(max)}</small>` : ""}</b>${extra ? `<small class="rg-cf-x">${esc(extra)}</small>` : ""}</div>`;
    const queda = (q, v, max) => v > max ? T("te pasas {x}", { x: dur(v - max) }) : T("quedan {x}", { x: dur(Math.ceil(q / M) * M) }); // lo usado se redondea hacia abajo y lo que queda hacia arriba: siempre suman el límite
    const tope = c.tope / H + ":00";
    let h = `<section class="rg-grupo"><h3>${ico("volante")}${esc(T("Conducción"))}</h3><div class="rg-filas">`
      + fila(T("Seguida, desde la última pausa"), dur(c.cont), "4:30", queda(c.quedaSeguida, c.cont, 4.5 * H) + (c.parte15 ? " · " + T("ya hiciste 15 min de pausa: falta la de 30") : ""), c.cont > 4.5 * H)
      + fila(T("En la jornada"), dur(c.jd), tope, queda(c.quedaDia, c.jd, c.tope) + (c.ampliadas < 2 && c.jd <= 9 * H ? " · " + T("hasta 10 h si te quedan jornadas de 10 h") : ""), c.jd > c.tope)
      + fila(T("Esta semana (desde el lunes)"), dur(c.wk), "56:00", queda(Math.max(0, 56 * H - c.wk), c.wk, 56 * H), c.wk > 56 * H)
      + fila(T("Esta semana y la anterior"), dur(c.dos), "90:00", queda(Math.max(0, 90 * H - c.dos), c.dos, 90 * H), c.dos > 90 * H)
      + fila(T("Jornadas de 10 h esta semana"), String(c.ampliadas), "2", c.ampliadas >= 2 ? T("ya no quedan: hoy, 9 h como mucho") : T("quedan {n}", { n: 2 - c.ampliadas }), c.ampliadas > 2)
      + `</div></section>`;
    const dd = c.diario;
    h += `<section class="rg-grupo rg-gr"><h3>${ico("cama")}${esc(T("Descansos"))}</h3><div class="rg-filas">`;
    if (c.enDescanso) {
      const u = log[log.length - 1], d = now - u.s;
      const ya = d >= 45 * H ? "ya vale como descanso semanal normal" : d >= 24 * H ? "ya vale como descanso semanal reducido (24 h)" : d >= 11 * H ? "ya vale como descanso diario normal (11 h)"
        : d >= 9 * H ? "ya vale como descanso diario reducido (9 h)" : d >= 45 * M ? "ya vale como pausa (45 min)" : "aún no llega a pausa (45 min)";
      h += fila(T("Descansando desde las {h}", { h: hora(u.s) }), dur(d), "", T(ya));
    } else {
      h += fila(T("Desde el último descanso diario"), dur(now - c.jIni), "", dd.seguro ? T("desde {c}", { c: cuando(c.jIni, now) }) : T("dato dudoso: no hay ningún descanso diario apuntado antes; se cuenta desde el primer apunte"), !dd.seguro ? false : now - c.jIni > 15 * H)
        + fila(T("Empieza el descanso diario"), T("antes de {c}", { c: cuando(dd.normalAntes, now) }), "", T("para hacer 11 h") + (dd.reducidoAntes ? " · " + T("o antes de {c} si es reducido de 9 h", { c: cuando(dd.reducidoAntes, now) }) : " · " + T("ya has hecho 3 reducidos: tiene que ser de 11 h")), now > (dd.reducidoAntes || dd.normalAntes));
    }
    h += fila(T("Descansos diarios reducidos"), String(c.reducidos), "3", T("desde el último descanso semanal"), c.reducidos > 3);
    if (c.semanal) {
      const s = c.semanal, d = s.e - s.s;
      h += fila(s.abierta ? T("Descanso semanal (ahora)") : T("Último descanso semanal"), dur(d), "", (s.reducido ? T("reducido (menos de 45 h)") + " · " : "") + T("del {a} al {b}", { a: dia(s.s) + " " + hora(s.s), b: s.abierta ? T("ahora") : dia(s.e) + " " + hora(s.e) }));
      if (c.semanalProx) h += fila(T("Empieza el descanso semanal"), T("antes de {c}", { c: cuando(c.semanalProx.antes, now) }), "", T("seis periodos de 24 h desde el final del último"), now > c.semanalProx.antes);
    } else h += fila(T("Descanso semanal"), T("sin datos"), "", T("aún no hay ningún descanso de 24 h o más apuntado"));
    h += `</div></section><section class="rg-grupo rg-go"><h3>${ico("martillos")}${esc(T("Jornada"))}</h3><div class="rg-filas">`
      + fila(T("Trabajo (conducción y otros trabajos)"), dur(c.jw), "", "")
      + fila(T("Disponibilidad"), dur(c.jdisp), "", "")
      + `</div></section>`;
    // Lorena (3/12/2026, el padre: «demasiada información»): arriba solo lo que queda de conducción; lo demás, plegado
    const corto = `<div class="rg-filas rg-corto">`
      + fila(T("Conducción seguida"), dur(c.cont), "4:30", queda(c.quedaSeguida, c.cont, 4.5 * H), c.cont > 4.5 * H)
      + fila(T("Conducción hoy"), dur(c.jd), tope, queda(c.quedaDia, c.jd, c.tope), c.jd > c.tope)
      + fila(T("Conducción esta semana"), dur(c.wk), "56:00", queda(Math.max(0, 56 * H - c.wk), c.wk, 56 * H), c.wk > 56 * H)
      // Petición n.º 97 (el padre: «cálculos para todas las actividades»): también el descanso, sin abrir nada
      + (c.enDescanso && log.length ? fila(T("Descansando"), dur(now - log[log.length - 1].s), "", T("desde las {h}", { h: hora(log[log.length - 1].s) }))
        : log.length ? fila(T("Empieza el descanso diario"), T("antes de {c}", { c: cuando(c.diario.normalAntes, now) }), "", T("para hacer 11 h"), c.diario.seguro && now > (c.diario.reducidoAntes || c.diario.normalAntes)) : "")
      + `</div>`;
    return corto + `<details class="rg-todo"${abierto ? " open" : ""}><summary>${esc(T("Ver todos los tiempos y descansos"))}</summary><div class="rg-todo-dentro">${h}</div></details>`;
  }
  // Lorena (3/12/2026): «un mini por día, semana o mes de lo que tienes guardado», para el manual y para el automático
  /* textos */
  const PER = { dia: "Hoy", semana: "Esta semana", mes: "Este mes" };
  /* fin textos */
  function periodo(per, now) {
    if (per === "semana") { const a = lunes(now), d = new Date(a); d.setDate(d.getDate() + 7); return [a, d.getTime()]; }
    if (per === "mes") { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(1); const a = d.getTime(); d.setMonth(d.getMonth() + 1); return [a, d.getTime()]; }
    return [inicioDia(now), diaSiguiente(now)];
  }
  function resumen(caja, dameLog) {
    const pinta = () => {
      const now = Date.now(), per = PER[caja.dataset.per] ? caja.dataset.per : "dia", [a, b] = periodo(per, now), log = dameLog();
      const r = tramo(log, a, Math.min(b, now), now), dias = new Set(r.acts.filter(x => x.t !== "r").map(x => inicioDia(x.s))).size;
      const cf = (t, n, v) => `<div class="rg-res-c rg-${t}">${ico(K[t === "o" ? "o" : t].ic)}<span>${esc(T(n))}</span><b translate="no">${esc(dur(v))}</b></div>`;
      caja.innerHTML = `<div class="rg-res-per" role="group" aria-label="${esc(T("Resumen de"))}">${Object.keys(PER).map(k => `<button type="button" class="rg-res-b" data-per="${k}" aria-pressed="${k === per}">${esc(T(PER[k]))}</button>`).join("")}</div>`
        + (r.acts.length ? `<div class="rg-res-cifras">${cf("c", "Conducción", r.tot.c)}${cf("o", "Otros trabajos", r.tot.o)}${cf("d", "Disponibilidad", r.tot.d)}${cf("r", "Descanso", r.tot.r)}</div>`
          + (per !== "dia" ? `<p class="zc-pista rg-res-dias">${esc(T("Días trabajados: {n}", { n: dias }))}</p>` : "")
          : `<p class="zc-pista">${esc(T("Aún no hay nada apuntado en este tiempo."))}</p>`);
    };
    caja.addEventListener("click", (e) => { const b = e.target.closest("[data-per]"); if (!b) return; caja.dataset.per = b.dataset.per; pinta(); const n = caja.querySelector(`[data-per="${b.dataset.per}"]`); if (n) n.focus(); });
    pinta();
    return pinta;
  }
  const pintaResumen = resumen($("rg-resumen"), () => st.log);

  function lista() {
    const now = Date.now(), g = tramos(st.log, now), n = st.log.length;
    let h = "";
    for (let i = n - 1; i >= Math.max(0, n - 40); i--) {
      const x = g[i], ultimo = i === n - 1;
      h += `<li class="rg-fila"><span class="rg-fq">${ico(K[x.k].ic)}<span><b>${esc(T(K[x.k].n))}</b><small>${esc(dia(x.s))} · ${esc(hora(x.s))} → ${esc(ultimo ? T("ahora") : hora(x.e))}${x.m ? ` · <span class="rg-dudoso">${esc(T("hora corregida a mano"))}</span>` : ""}</small></span></span><span class="rg-fd">${esc(dur(x.e - x.s))}<button type="button" class="rg-x" data-borra="${i}" aria-label="${esc(T("Borrar este registro"))}">${ico("borrar")}</button></span>`;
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
    $("rg-pdf").disabled = !st.log.length; $("rg-pdf-mandar").disabled = !st.log.length;
    $("rg-pide-todo").hidden = !(pide && pide.que === "todo");
  }
  function todo() { botones(); reloj(); lista(); porDias(); pintaResumen(); }

  $("rg-botones").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) empieza(b.dataset.k); });
  $("rg-rapido").addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b && !b.classList.contains("on")) { empieza(b.dataset.k); const n = $("rg-rapido").querySelector("button"); if (n) n.focus(); } });
  $("rg-lista").addEventListener("click", (e) => {
    const b = e.target.closest("[data-borra]"), si = e.target.closest("[data-si-borra]");
    if (si) {
      const i = +si.dataset.siBorra;
      cambia("borrar un registro", () => { st.copia = { log: st.log.map(x => ({ ...x })), cuando: Date.now() }; st.log.splice(i, 1); }); sincroniza();
    } else if (b) { pide = { que: "uno", i: +b.dataset.borra }; lista(); }
    else if (e.target.closest("[data-no]")) { pide = null; lista(); }
  });
  $("rg-deshacer").addEventListener("click", () => {
    if (!st.deshacer) return;
    st.log = st.deshacer.log; st.deshacer = null; pide = null;
    guarda(); todo(); sincroniza();
  });
  $("rg-borra-todo").addEventListener("click", () => { pide = { que: "todo" }; lista(); $("rg-pide-todo").scrollIntoView({ block: "nearest" }); });
  $("rg-no-todo").addEventListener("click", () => { pide = null; lista(); });
  $("rg-si-todo").addEventListener("click", () => {
    cambia("borrar todo", () => { st.copia = { log: st.log.map(x => ({ ...x })), cuando: Date.now() }; st.log = []; }); sincroniza();
  });
  $("rg-recupera").addEventListener("click", () => {
    if (!st.copia) return;
    cambia("recuperar lo borrado", () => { st.log = st.copia.log.map(x => ({ ...x })); }); sincroniza();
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
    cambia("corregir la hora", () => { const u = st.log[st.log.length - 1]; u.s = r.t; u.m = 1; });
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
  // ---------- Día a día (v264, petición n.º 96: «registrar por días en un sitio y ver lo que has hecho») ----------
  // Un día de 00:00 a 24:00, como la impresión diaria del tacógrafo: barra de 24 h, totales, descansos, actividades y ruta.
  const fechaLarga = (t) => { const o = { weekday: "long", day: "numeric", month: "long", year: "numeric" }; let s; try { s = new Date(t).toLocaleDateString((typeof miIdioma === "function" && miIdioma()) || "es-ES", o); } catch (_) { s = new Date(t).toLocaleDateString("es-ES", o); } return s.charAt(0).toUpperCase() + s.slice(1); };
  const ALTO = { c: 100, o: 75, d: 50, r: 25 }; // en la barra, como en el tacógrafo: conducción la más alta, descanso la más baja
  // Marcas de lo dudoso o recortado de cada actividad (la pantalla y el PDF dicen lo mismo)
  function marcas(x) {
    const m = [];
    if (x.viene) m.push(T("empezó el {d} a las {h}", { d: dia(x.sReal), h: hora(x.sReal) }));
    if (x.sigue) m.push(x.abiertaReal ? T("sigue ahora") : T("sigue hasta el {d} a las {h}", { d: dia(x.eReal), h: hora(x.eReal) }));
    if (x.m) m.push(T("hora corregida a mano"));
    return m;
  }
  function diaHTML(d, now) {
    const largo = d.b - d.a;
    if (!d.acts.length) return `<p class="zc-pista">${esc(T("Nada apuntado este día."))}</p>`;
    const barra = d.acts.map(x => `<span class="rg-bs rg-${x.t}" style="left:${((x.s - d.a) / largo * 100).toFixed(3)}%;width:${Math.max(0.3, (x.e - x.s) / largo * 100).toFixed(3)}%;height:${ALTO[x.t]}%"></span>`).join("");
    const resumen = ["c", "o", "d", "r"].map(t => `${T(TIPO[t])} ${dur(d.tot[t])}`).join(", ");
    let h = `<div class="rg-barra" role="img" aria-label="${esc(T("Barra del día: {r}", { r: resumen }))}">${barra}</div><div class="rg-escala" aria-hidden="true"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>`;
    h += `<div class="rg-tot">${["c", "o", "d", "r"].map(t => `<div class="rg-tot-${t}">${ico({ c: "volante", o: "martillos", d: "dispon", r: "cama" }[t])}<span>${esc(T(TIPO[t]))}</span><b>${esc(dur(d.tot[t]))}</b></div>`).join("")}</div>`;
    const ds = d.descansos.filter(x => !x.tipo.startsWith("pausa15"));
    if (ds.length) h += `<h3 class="rg-h3">${esc(T("Descansos y pausas"))}</h3><ul class="rg-dlista">${ds.map(x => `<li><b>${esc(T(NOMBRE_DESCANSO[x.tipo]))}</b><span>${esc(dia(x.s) + " " + hora(x.s))} → ${esc(x.abierta ? T("ahora") : dia(x.e) + " " + hora(x.e))} · ${esc(dur(x.e - x.s))}${x.abierta ? " · " + esc(T("en curso")) : ""}</span></li>`).join("")}</ul>`;
    h += `<h3 class="rg-h3">${esc(T("Actividades"))}</h3><ul class="rg-dlista">${d.acts.map(x => { const m = marcas(x);
      return `<li class="rg-da rg-${x.t}">${ico(K[x.k].ic)}<span><b>${esc(T(K[x.k].n))}</b> ${esc(hora(x.s))} → ${esc(x.abierta && !x.sigue ? T("ahora") : (x.e === d.b ? "24:00" : hora(x.e)))} · <b>${esc(dur(x.e - x.s))}</b>${m.length ? `<small class="${x.m ? "rg-dudoso" : ""}">${esc(m.join(" · "))}</small>` : ""}</span></li>`; }).join("")}</ul>`;
    return h + `<div id="rg-dia-ruta" class="rg-dia-ruta"></div>`;
  }
  let diaVer = null; // inicio del día que se mira (null = hoy)
  function porDias() {
    const now = Date.now(), hoy = inicioDia(now), a = diaVer == null ? hoy : diaVer, b = diaSiguiente(a);
    const primero = st.log.length ? inicioDia(st.log[0].s) : hoy;
    $("rg-dfecha").textContent = fechaLarga(a);
    $("rg-dant").disabled = a <= primero; $("rg-dsig").disabled = a >= hoy; $("rg-dhoy").hidden = a === hoy;
    $("rg-dia").innerHTML = diaHTML(tramo(st.log, a, b, now), now);
    rutaDia(a, b);
  }
  // La ruta de ese día (la guarda ruta.js en el móvil). Se pinta cuando llega, si aún se mira el mismo día.
  // v264: distancia y velocidad (calculadas, o corregidas a mano guardando la calculada) y los lugares de cada cambio.
  const leeKm = () => { try { const g = JSON.parse(localStorage.getItem("ccoo-registro-km") || "null"); return g && g.v === 1 ? g : { v: 1, d: {}, t: {} }; } catch (_) { return { v: 1, d: {}, t: {} }; } };
  const guardaKm = (g) => { const t = JSON.stringify(g); copia("ccoo-registro-km", t); try { localStorage.setItem("ccoo-registro-km", t); return true; } catch (_) { return false; } };
  const fkm = (x) => x.toFixed(1).replace(".", ",");
  const fvel = (v) => v == null ? "–" : Math.round(v) + " km/h";
  const marcaKm = (x) => x.mano ? T("modificado a mano (calculado: {km} km)", { km: fkm(x.kmCalc) }) : T("calculado");
  let diaRuta = null;
  function rutaDia(a, b) {
    const caja = $("rg-dia-ruta"), R = window.RegistroRuta;
    if (!caja || !R) return;
    diaRuta = { a, b };
    R.puntos(a, b).then(p => {
      if ($("rg-dia-ruta") !== caja) return;
      const abierto = !!caja.querySelector(".rg-tramos[open]"); // que un punto nuevo del GPS no cierre la lista de tramos
      const now = Date.now(), lu = lugares(st.log, a, b, p, now, R.marcas ? R.marcas() : []);
      let h = "";
      if (!p.length) h = ""; // sin ruta no se dice nada: la ruta es un extra (Lorena)
      else {
        const r = distancias(p, a, leeKm(), st.log, now);
        h = `<h3 class="rg-h3">${ico("mapa")}${esc(T("Ruta"))}</h3>`
          + `<p><b>${esc(T("Distancia: {km} km", { km: fkm(r.km) }))}</b> <span class="${r.mano ? "rg-dudoso" : "rg-calc"}">${esc(marcaKm(r))}</span>${r.huecos.length ? ` · <span class="rg-dudoso">${esc(huecosTxt(r.huecos.length))}</span>` : ""}</p>`
          + `<p>${esc(T("Velocidad media: {m} · máxima: {x}", { m: fvel(r.media), x: fvel(r.vmax) }))} <span class="rg-calc">${esc(T("calculado"))}</span></p>`
          + (r.descartados ? `<p class="zc-pista">${esc(T("{n} puntos imprecisos o con saltos no se han contado.", { n: r.descartados }))}</p>` : "")
          + `<div class="rg-km-bot"><button type="button" class="btn zc-btn" data-km="d" data-km-id="${a}" data-km-val="${fkm(r.km)}">${esc(T("Corregir la distancia del día"))}</button>${r.mano ? `<button type="button" class="btn zc-btn" data-km-quita="d" data-km-id="${a}">${esc(T("Volver al calculado"))}</button>` : ""}</div>`
          + `<details class="rg-tramos"${abierto ? " open" : ""}><summary>${esc(T("Tramos con ubicación ({n})", { n: r.trozos.filter(t => t.puntos > 1 || t.mano).length }))}</summary><ul class="rg-dlista">${r.trozos.filter(t => t.puntos > 1 || t.mano).map(t => `<li><b>${esc(hora(t.s))} – ${esc(hora(t.e))} · ${esc(fkm(t.km))} km</b><span>${esc(T("media {m} · máxima {x}", { m: fvel(t.media), x: fvel(t.vmax) }))} · <span class="${t.mano ? "rg-dudoso" : "rg-calc"}">${esc(marcaKm(t))}</span></span><span class="rg-km-bot"><button type="button" class="btn zc-btn" data-km="t" data-km-id="${t.s}" data-km-val="${fkm(t.km)}">${esc(T("Corregir"))}</button>${t.mano ? `<button type="button" class="btn zc-btn" data-km-quita="t" data-km-id="${t.s}">${esc(T("Volver al calculado"))}</button>` : ""}</span></li>`).join("")}</ul></details>`
          + `<form class="rg-km-form" id="rg-km-form" hidden><label for="rg-km-in" id="rg-km-lab"></label><input id="rg-km-in" inputmode="decimal" autocomplete="off"><button type="submit" class="btn zc-btn">${esc(T("Guardar"))}</button><button type="button" class="btn zc-btn" id="rg-km-no">${esc(T("Cancelar"))}</button><p class="zc-error" id="rg-km-msg" role="alert"></p></form>`;
      }
      if (lu.length) h += `<h3 class="rg-h3">${esc(T("Lugares"))}</h3><ul class="rg-dlista rg-lugares">${lu.map(x => `<li class="rg-l-${x.que}"><b>${esc(hora(x.t))} · ${esc(T(lugarTxt(x)))}</b><span>${x.p ? esc(coord(x.p)) + (x.p.ac > 50 ? ` · <span class="rg-dudoso">${esc(T("ubicación imprecisa"))}</span>` : "") : `<span class="rg-dudoso">${esc(T("sin ubicación"))}</span>`}</span></li>`).join("")}</ul>`;
      if (p.length) h += `<button type="button" class="btn zc-btn" data-mapa-dia="${a}">${ico("mapa")}<span>${esc(T("Ver la ruta de este día en el mapa"))}</span></button>`;
      caja.innerHTML = h;
    }, () => { caja.innerHTML = `<p class="zc-error">${esc(T("No se ha podido leer la ruta guardada."))}</p>`; });
  }
  // Corregir la distancia a mano (p. ej. con el cuentakilómetros): se guarda la calculada al lado y se puede volver a ella
  let kmEdita = null;
  $("rg-dia").addEventListener("click", (e) => {
    const b = e.target.closest("[data-km]"), q = e.target.closest("[data-km-quita]");
    if (b) {
      const f = $("rg-km-form"); if (!f) return;
      kmEdita = { que: b.dataset.km, id: b.dataset.kmId };
      $("rg-km-lab").textContent = b.dataset.km === "d" ? T("Kilómetros de todo el día") : T("Kilómetros de este tramo");
      $("rg-km-in").value = b.dataset.kmVal; $("rg-km-msg").textContent = ""; f.hidden = false; $("rg-km-in").focus();
    } else if (q) {
      const g = leeKm(); delete (g[q.dataset.kmQuita] || {})[q.dataset.kmId];
      if (!guardaKm(g)) return;
      if (diaRuta) rutaDia(diaRuta.a, diaRuta.b);
    } else if (e.target.id === "rg-km-no") { $("rg-km-form").hidden = true; kmEdita = null; }
  });
  $("rg-dia").addEventListener("submit", (e) => {
    if (e.target.id !== "rg-km-form") return;
    e.preventDefault();
    const v = +String($("rg-km-in").value).trim().replace(",", ".");
    if (!kmEdita || !isFinite(v) || v < 0 || v > 3000 || $("rg-km-in").value.trim() === "") { $("rg-km-msg").textContent = T("Escribe los kilómetros con números, por ejemplo 245,5."); return; }
    guardaCorreccion(kmEdita, v);
  });
  function guardaCorreccion(ed, v) {
    const R = window.RegistroRuta; if (!R || !diaRuta) return;
    R.puntos(diaRuta.a, diaRuta.b).then(p => {
      const g = leeKm(), r = distancias(p, diaRuta.a, {}), orig = ed.que === "d" ? r.kmCalc : (r.trozos.find(t => String(t.s) === ed.id) || {}).kmCalc;
      g[ed.que] = g[ed.que] || {}; g[ed.que][ed.id] = { km: Math.round(v * 10) / 10, orig: orig == null ? null : Math.round(orig * 1000) / 1000, cuando: Date.now() };
      if (!guardaKm(g)) { $("rg-km-msg").textContent = T("No se ha podido guardar en este móvil."); return; }
      kmEdita = null; rutaDia(diaRuta.a, diaRuta.b);
    });
  }
  const huecosTxt = (n) => n === 1 ? T("1 hueco sin datos") : T("{n} huecos sin datos", { n });
  const coord = (p) => p.la.toFixed(4).replace(".", ",") + " / " + p.lo.toFixed(4).replace(".", ",");
  $("rg-dant").addEventListener("click", () => { diaVer = diaAnterior(diaVer == null ? Date.now() : diaVer); porDias(); });
  $("rg-dsig").addEventListener("click", () => { const s = diaSiguiente(diaVer == null ? Date.now() : diaVer); diaVer = s >= inicioDia(Date.now()) ? null : s; porDias(); });
  $("rg-dhoy").addEventListener("click", () => { diaVer = null; porDias(); });
  $("rg-dia").addEventListener("click", (e) => { const b = e.target.closest("[data-mapa-dia]"); if (b && window.RegistroRuta) window.RegistroRuta.abreMapa(+b.dataset.mapaDia); });

  // ---------- PDF (v263; v264: elegir qué días u horas, día a día como la impresión del tacógrafo, y la ruta) ----------
  // Hecho con pdfSencillo (config.js), como los de Mis descansos y Mis incentivos. No guarda ni cambia nada.
  let LOGO = null;
  if (typeof logoParaPDF === "function") logoParaPDF().then(l => { LOGO = l; });
  const ROJO = [0.671, 0.063, 0.071], VERDE = [0.106, 0.498, 0.231], NARANJA = [0.78, 0.42, 0], AZUL = [0.118, 0.31, 0.612],
    GRIS = [0.42, 0.42, 0.42], MORADO = [0.42, 0.29, 0.6], ASFALTO = [0.082, 0.098, 0.118], CLARO = [0.94, 0.94, 0.95], RAYA = [0.85, 0.85, 0.87];
  const COLOR = { c: AZUL, o: NARANJA, d: MORADO, r: VERDE };
  const fecha = (t, op) => new Date(t).toLocaleDateString("es-ES", op);
  const LARGA = { day: "numeric", month: "long", year: "numeric" };
  // Qué sacar: [a, b] según lo elegido. Devuelve {a, b} o {error}
  function rangoPDF(que, now) {
    const hoy = inicioDia(now), l = lunes(now);
    if (que === "hoy") return { a: hoy, b: now };
    if (que === "ayer") return { a: diaAnterior(now), b: hoy };
    if (que === "semana") return { a: l, b: now };
    if (que === "semana-ant") return { a: semanaAntes(l), b: l };
    if (que === "7") { let a = hoy; for (let i = 0; i < 6; i++) a = diaAnterior(a); return { a, b: now }; }
    if (que === "todo") return { a: st.log.length ? inicioDia(st.log[0].s) : hoy, b: now };
    const a = new Date($("rg-pdf-a").value).getTime(), b = new Date($("rg-pdf-b").value).getTime();
    if (!isFinite(a) || !isFinite(b)) return { error: "Pon el día y la hora de inicio y de fin." };
    if (b <= a) return { error: "La hora de fin tiene que ser después de la de inicio." };
    return { a, b: Math.min(b, now) };
  }
  // v271 (Lorena, 5/12/2026: «que se baje esa parte del mapa sin enseñar la ruta, y luego tú pones la ruta encima»):
  // mapa de fondo para el PDF. Solo se piden las teselas de OpenStreetMap del recuadro de la zona; los puntos de la ruta
  // no salen nunca del móvil. Las teselas se guardan en el móvil (caché «ccoo-teselas») y se reutilizan. Si no cargan, null.
  // v273 (Lorena: «que se vea el mapa bien»): mapa grande a todo el ancho, con el zoom más cercano en el que cabe la ruta
  // entera (poco margen), dibujado a 1,5 píxeles por punto (nítido al imprimir), sin velo blanco; como mucho 30 teselas.
  const TESELA = "https://tile.openstreetmap.org/", CACHE_T = "ccoo-teselas", MAX_T = 30, MAX_CACHE = 400, NITIDO = 1.5, MAPA_ANCHO = 499;
  const mx_ = (lo, z) => (lo + 180) / 360 * 256 * 2 ** z;
  const my_ = (la, z) => { const s = Math.sin(Math.max(-85, Math.min(85, la)) * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256 * 2 ** z; };
  const mnv = v => v.reduce((m, z) => z < m ? z : m, Infinity), mxv = v => v.reduce((m, z) => z > m ? z : m, -Infinity);
  // Recuadro de la ruta con poco margen (8 % por lado) y como mínimo unos 700 m, para que una ruta corta se vea de cerca
  function cajaRuta(p) {
    let la0 = mnv(p.map(q => q.la)), la1 = mxv(p.map(q => q.la)), lo0 = mnv(p.map(q => q.lo)), lo1 = mxv(p.map(q => q.lo));
    const cos = Math.max(0.2, Math.cos((la0 + la1) / 2 * Math.PI / 180)), mla = 0.0065, mlo = mla / cos;
    if (la1 - la0 < mla) { const c = (la0 + la1) / 2; la0 = c - mla / 2; la1 = c + mla / 2; }
    if (lo1 - lo0 < mlo) { const c = (lo0 + lo1) / 2; lo0 = c - mlo / 2; lo1 = c + mlo / 2; }
    const dla = (la1 - la0) * 0.08, dlo = (lo1 - lo0) * 0.08;
    return { la0: la0 - dla, la1: la1 + dla, lo0: lo0 - dlo, lo1: lo1 + dlo };
  }
  // Alto del dibujo según la forma de la ruta (más alto si va de norte a sur), entre 300 y 520 puntos
  function altoMapa(p) {
    const c = cajaRuta(p), w = mx_(c.lo1, 0) - mx_(c.lo0, 0), h = my_(c.la0, 0) - my_(c.la1, 0);
    return Math.round(Math.max(300, Math.min(520, MAPA_ANCHO * h / Math.max(1e-12, w))));
  }
  function tesela(z, x, y) {
    const url = TESELA + z + "/" + x + "/" + y + ".png";
    const carga = (src, revoca) => new Promise((ok, mal) => { const im = new Image(); im.crossOrigin = "anonymous"; const t = setTimeout(() => mal(new Error("tarda")), 10000);
      im.onload = () => { clearTimeout(t); if (revoca) URL.revokeObjectURL(src); ok(im); }; im.onerror = () => { clearTimeout(t); if (revoca) URL.revokeObjectURL(src); mal(new Error("tesela")); }; im.src = src; });
    const guarda = async (im) => { try { const c = document.createElement("canvas"); c.width = c.height = 256; c.getContext("2d").drawImage(im, 0, 0);
      const b = await new Promise(ok => c.toBlob(ok, "image/png")); if (!b) return; const ca = await caches.open(CACHE_T); await ca.put(url, new Response(b, { headers: { "Content-Type": "image/png" } }));
      const ks = await ca.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - MAX_CACHE))) await ca.delete(k); } catch (_) { /* sin caché, no pasa nada */ } };
    return (async () => {
      try { if (window.caches) { const r = await (await caches.open(CACHE_T)).match(url); if (r) return await carga(URL.createObjectURL(await r.blob()), true); } } catch (_) { /* sigue */ }
      const im = await carga(url, false); guarda(im); return im;
    })();
  }
  async function fondoMapa(p, w, h) {
    try {
      const k = cajaRuta(p), W = Math.round(w * NITIDO), H = Math.round(h * NITIDO);
      for (let z = 17; z >= 3; z--) {
        // El zoom en el que la ruta casi llena el recuadro; se amplía o reduce un poco (entre 0,85 y 1,7; así los nombres de las calles se leen) para que encaje justo
        const bx0 = mx_(k.lo0, z), bx1 = mx_(k.lo1, z), by0 = my_(k.la1, z), by1 = my_(k.la0, z), e = Math.min(W / (bx1 - bx0), H / (by1 - by0));
        if (e < 0.85 && z > 3) continue;
        const sw = W / e, sh = H / e, fx0 = (bx0 + bx1) / 2 - sw / 2, fy0 = (by0 + by1) / 2 - sh / 2;
        const tx0 = Math.floor(fx0 / 256), tx1 = Math.floor((fx0 + sw - 1) / 256), ty0 = Math.floor(fy0 / 256), ty1 = Math.floor((fy0 + sh - 1) / 256);
        if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) > MAX_T) continue;
        const c = document.createElement("canvas"); c.width = W; c.height = H;
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = "high";
        const n = 2 ** z, lista = [];
        for (let x = tx0; x <= tx1; x++) for (let y = ty0; y <= ty1; y++) if (y >= 0 && y < n) lista.push([x, y]);
        const ims = await Promise.all(lista.map(([x, y]) => tesela(z, ((x % n) + n) % n, y).then(im => ({ x, y, im }), () => null)));
        if (ims.filter(Boolean).length < lista.length / 2) return null;
        ims.filter(Boolean).forEach(t => { const x = (t.x * 256 - fx0) * e, y = (t.y * 256 - fy0) * e; g.drawImage(t.im, x, y, 256 * e + 0.6, 256 * e + 0.6); });
        const jpeg = atob(c.toDataURL("image/jpeg", 0.9).split(",")[1]);
        return { jpeg, w: W, h: H, z, teselas: lista.length, xy: (q) => [(mx_(q.lo, z) - fx0) * e / NITIDO, h - (my_(q.la, z) - fy0) * e / NITIDO] };
      }
      return null;
    } catch (_) { return null; }
  }
  // La ruta dibujada (sin mapa de fondo: no se manda nada fuera), dentro de un recuadro de ancho «w» y alto «h» puntos
  const descansosRuta = (p, descansos) => (descansos || []).filter(x => x.s >= p[0].t - HUECO && x.s <= p[p.length - 1].t + HUECO);
  function dibujoRuta(p, w, h, descansos, fondo) {
    const r = trozosRuta(p), cos = Math.cos(p.reduce((s, q) => s + q.la, 0) / p.length * Math.PI / 180);
    const xs = p.map(q => q.lo * cos), ys = p.map(q => q.la), mn = v => v.reduce((m, z) => z < m ? z : m, Infinity), mx = v => v.reduce((m, z) => z > m ? z : m, -Infinity), x0 = mn(xs), x1 = mx(xs), y0 = mn(ys), y1 = mx(ys);
    const esc_ = Math.min((w - 20) / Math.max(1e-6, x1 - x0), (h - 20) / Math.max(1e-6, y1 - y0)), dx = (w - (x1 - x0) * esc_) / 2, dy = (h - (y1 - y0) * esc_) / 2;
    // v271: con el mapa de fondo, la misma proyección que las teselas (así la ruta cae encima de sus calles)
    const xy = fondo ? fondo.xy : (q) => [dx + (q.lo * cos - x0) * esc_, dy + (q.la - y0) * esc_];
    // v270 (Lorena, 5/12/2026: «el mapa sale en blanco»): con el GPS a ratos (pantalla apagada) los trozos de un solo punto no se veían.
    // Ahora: los puntos sueltos como puntos, los huecos sin datos con una línea discontinua gris y los descansos marcados (gris oscuro).
    const cerca = (t) => p.reduce((m, q) => Math.abs(q.t - t) < Math.abs(m.t - t) ? q : m, p[0]);
    const huecos = []; for (let i = 1; i < r.trozos.length; i++) { const a = r.trozos[i - 1], b = r.trozos[i]; huecos.push([xy(a[a.length - 1]), xy(b[0])]); }
    // v273: descansos numerados con su hora; salida «S» en verde y llegada «L» en rojo
    const desc = descansosRuta(p, descansos).map((x, i) => ({ p: xy(cerca(x.s)), color: ASFALTO, tam: 11, letra: String(i + 1), rotulo: hora(x.s) }));
    return { fondo: fondo ? { jpeg: fondo.jpeg, w: fondo.w, h: fondo.h } : null, trozos: r.trozos.filter(t => t.length > 1).map(t => t.map(xy)), sueltos: r.trozos.filter(t => t.length === 1).map(t => xy(t[0])), huecos,
      marcas: desc.concat([{ p: xy(p[0]), color: VERDE, tam: 14, letra: "S" }, { p: xy(p[p.length - 1]), color: ROJO, tam: 14, letra: "L" }]) };
  }
  function hazPDF(now, a, b, puntos, fondos, pide) {
    const L = [], X = LOGO ? 70 : 0, conAhora = b >= now - M;
    const B = (t) => L.push({ banda: t, color: ASFALTO, tam: 12 }, ["", 4]);
    L.push({ banda: T("Registro del conductor · Sección Sindical CCOO Calsina Carré"), color: ROJO, tam: 13, x: X }, ["", 4]);
    L.push([T("Registro del conductor"), 22, true, X, ROJO]);
    L.push([T("Hecho el {f} a las {h}", { f: fecha(now, LARGA), h: hora(now) }), 9, false, X, GRIS]);
    L.push([T("Del {a} a las {ha} al {b} a las {hb}. Apuntado a mano en este móvil.", { a: fecha(a, LARGA), ha: hora(a), b: fecha(b, LARGA), hb: hora(b) }), 9, true, X, ASFALTO], ["", 8]);
    const par = (x, y) => L.push({ fila: [
      { t: T(x[0]), x: 8, tam: 9, color: GRIS }, { t: x[1], x: 250, a: "r", tam: 12, neg: true, color: x[2] },
      y && { t: T(y[0]), x: 272, tam: 9, color: GRIS }, y && { t: y[1], x: 507, a: "r", tam: 12, neg: true, color: y[2] },
    ], alto: 24, fondo: CLARO }, ["", 3]);
    if (conAhora) {
      const c = calcula(st.log, now), col = (v, max) => v > max ? ROJO : AZUL;
      B(T("Situación ahora"));
      par(["Conducción seguida", dur(c.cont) + " / 4:30", col(c.cont, 4.5 * H)], ["Conducción de la jornada", dur(c.jd) + " / " + c.tope / H + ":00", col(c.jd, c.tope)]);
      par(["Conducción esta semana", dur(c.wk) + " / 56:00", col(c.wk, 56 * H)], ["Esta semana y la anterior", dur(c.dos) + " / 90:00", col(c.dos, 90 * H)]);
      par(["Trabajo de la jornada", dur(c.jw), ASFALTO], ["Jornadas de 10 h esta semana", c.ampliadas + " / 2", c.ampliadas > 2 ? ROJO : AZUL]);
      par(["Disponibilidad de la jornada", dur(c.jdisp), ASFALTO], ["Descansos diarios reducidos", c.reducidos + " / 3", c.reducidos > 3 ? ROJO : AZUL]);
      L.push(["", 4]);
      if (!c.enDescanso) {
        L.push([T("Descanso diario: empezarlo antes del {d} a las {h} (11 h)", { d: dia(c.diario.normalAntes), h: hora(c.diario.normalAntes) }) + (c.diario.reducidoAntes ? T(", o antes del {d} a las {h} si es reducido (9 h)", { d: dia(c.diario.reducidoAntes), h: hora(c.diario.reducidoAntes) }) : "") + ".", 10, true, 0, AZUL]);
        if (!c.diario.seguro) L.push([T("Dato dudoso: no hay ningún descanso diario apuntado antes; la jornada se cuenta desde el primer apunte."), 9, false, 0, NARANJA]);
      }
      L.push([c.semanalProx ? T("Descanso semanal: empezarlo antes del {d} a las {h} (seis periodos de 24 h desde el final del último).", { d: dia(c.semanalProx.antes), h: hora(c.semanalProx.antes) })
        : c.semanal ? T("Descanso semanal: en curso desde el {d} a las {h}.", { d: dia(c.semanal.s), h: hora(c.semanal.s) }) : T("Descanso semanal: sin datos (no hay ningún descanso de 24 h o más apuntado)."), 10, true, 0, AZUL], ["", 4]);
      avisos(st.log, now).forEach(x => L.push(["- " + T(x.x), 10, x.n !== "ok", 6, x.n === "er" ? ROJO : x.n === "wa" ? NARANJA : VERDE]));
      L.push(["", 8]);
    }
    // Totales de todo lo elegido
    const tt = tramo(st.log, a, b, now);
    B(T("Totales de lo elegido"));
    par([TIPO.c, dur(tt.tot.c), AZUL], [TIPO.o, dur(tt.tot.o), NARANJA]);
    par([TIPO.d, dur(tt.tot.d), MORADO], [TIPO.r, dur(tt.tot.r), VERDE]);
    const corr = leeKm();
    if (puntos.length) {
      let kmT = 0, mano = false; for (let d0 = inicioDia(a); d0 < b; d0 = diaSiguiente(d0)) { const pd = puntos.filter(q => q.t >= Math.max(a, d0) && q.t < Math.min(b, diaSiguiente(d0))), entero = a <= d0 && b >= diaSiguiente(d0); if (pd.length) { const r = distancias(pd, entero ? d0 : null, entero ? corr : {}); kmT += r.km; mano = mano || r.mano || r.manoTrozos; } }
      const r = distancias(puntos, null, {}, st.log, now);
      L.push([T("Ruta: {km} km ({m}), {n} puntos{h}. Velocidad media {v}, máxima {x} (calculado).", { km: fkm(kmT), m: mano ? T("con distancias modificadas a mano") : T("calculado"), n: puntos.length, h: r.huecos.length ? ", " + huecosTxt(r.huecos.length) : "", v: fvel(r.media), x: fvel(r.vmax) }), 10, true, 0, ASFALTO]);
    }
    L.push(["", 8]);
    // Día a día
    B(T("Día a día"));
    L.push([T("Barra de 24 h como la del tacógrafo: azul alto = conducción · naranja = otros trabajos (carga, descarga) · morado = disponibilidad · verde bajo = pausa o descanso."), 8, false, 0, GRIS], ["", 4]);
    for (let d0 = inicioDia(a); d0 < b; d0 = diaSiguiente(d0)) {
      const d1 = diaSiguiente(d0), d = tramo(st.log, Math.max(a, d0), Math.min(b, d1), now), largo = d1 - d0;
      if (!d.acts.length) continue;
      L.push({ fila: [{ t: fechaLarga(d0), x: 8, tam: 11, neg: true, color: ASFALTO }, (a > d0 || b < d1) ? { t: T("de {a} a {b}", { a: hora(d.a), b: d.b === d1 ? "24:00" : hora(d.b) }), x: 507, a: "r", tam: 9, color: GRIS } : null], alto: 20, fondo: CLARO, junto: 90 });
      L.push({ barra: d.acts.map(x => ({ a: (x.s - d0) / largo, b: (x.e - d0) / largo, h: ALTO[x.t] / 100, color: COLOR[x.t] })), alto: 34 }, ["", 2]);
      L.push({ fila: [{ t: T("Inicio"), x: 8, tam: 8, color: GRIS }, { t: T("Fin"), x: 62, tam: 8, color: GRIS }, { t: T("Actividad"), x: 116, tam: 8, color: GRIS }, { t: T("Duración"), x: 507, a: "r", tam: 8, color: GRIS }], alto: 14 });
      d.acts.forEach(x => {
        const m = marcas(x), fin = x.abierta && !x.sigue ? T("ahora") : x.e === d1 ? "24:00" : hora(x.e);
        L.push({ fila: [{ t: hora(x.s), x: 8, tam: 10 }, { t: fin, x: 62, tam: 10 }, { t: T(K[x.k].n), x: 116, tam: 10, neg: true, color: COLOR[x.t] }, m.length ? { t: m.join(" · "), x: 220, tam: 8, color: x.m ? NARANJA : GRIS } : null, { t: dur(x.e - x.s), x: 507, a: "r", tam: 10, neg: true }], alto: 16, linea: RAYA });
      });
      L.push([T("Total del día: conducción {c} · otros trabajos {o} · disponibilidad {d} · pausa o descanso {r}", { c: dur(d.tot.c), o: dur(d.tot.o), d: dur(d.tot.d), r: dur(d.tot.r) }), 8, true, 8, ASFALTO]);
      d.descansos.filter(x => !x.tipo.startsWith("pausa15")).forEach(x => L.push([T(NOMBRE_DESCANSO[x.tipo]) + ": " + dia(x.s) + " " + hora(x.s) + " – " + (x.abierta ? T("ahora") : dia(x.e) + " " + hora(x.e)) + " (" + dur(x.e - x.s) + ")", 8, false, 8, VERDE]));
      const p = puntos.filter(q => q.t >= d.a && q.t < d.b);
      const lu = lugares(st.log, d.a, d.b, p, now, window.RegistroRuta && window.RegistroRuta.marcas ? window.RegistroRuta.marcas() : []);
      if (lu.some(x => x.p || x.mano)) {
        L.push([T("Lugares (hora · qué · coordenadas), como los apunta el tacógrafo:"), 8, true, 8, ASFALTO]);
        lu.forEach(x => L.push([hora(x.t) + " · " + T(lugarTxt(x)) + " · " + (x.p ? coord(x.p) + (x.p.ac > 50 ? " (" + T("ubicación imprecisa") + ")" : "") : T("sin ubicación")), 8, x.que === "inicio" || x.que === "fin", 16, x.p ? ASFALTO : NARANJA]));
      }
      if (p.length) {
        const entero = d.a === d0 && d.b === d1, r = distancias(p, entero ? d0 : null, entero ? corr : {}, st.log, now);
        L.push([T("Distancia: {km} km ({m}) · velocidad media {v} · máxima {x} (calculado)", { km: fkm(r.km), m: marcaKm(r), v: fvel(r.media), x: fvel(r.vmax) }), 8, true, 8, r.mano ? NARANJA : ASFALTO]);
        r.trozos.filter(t => t.puntos > 1 || t.mano).forEach(t => L.push([T("Tramo {a}–{b}: {km} km ({m}) · media {v} · máxima {x}", { a: hora(t.s), b: hora(t.e), km: fkm(t.km), m: marcaKm(t), v: fvel(t.media), x: fvel(t.vmax) }), 8, false, 16, t.mano ? NARANJA : GRIS]));
        if (r.descartados) L.push([T("{n} puntos imprecisos o con saltos no se han contado.", { n: r.descartados }), 8, false, 8, GRIS]);
        if (r.huecos.length) L.push([T("Huecos sin datos de ubicación (pantalla apagada, sin señal o la web cerrada): ") + r.huecos.map(g => hora(g.s) + "–" + hora(g.e)).join(", "), 8, false, 8, NARANJA]);
        if (p.length > 1) {
          const clave = d.a + "-" + d.b, fondo = fondos && fondos[clave], alto = altoMapa(p); if (pide) pide.push({ clave, p, alto });
          L.push({ dibujo: dibujoRuta(p, MAPA_ANCHO, alto, d.descansos, fondo), alto: alto + 6 });
          L.push([T("En el mapa: S, la salida; L, la llegada; los números, los descansos; línea discontinua, rato sin datos de ubicación."), 8, false, 8, GRIS]);
          const ds = descansosRuta(p, d.descansos);
          if (ds.length) L.push([ds.map((x, i) => (i + 1) + ": " + hora(x.s) + "–" + (x.abierta ? T("ahora") : hora(x.e)) + " " + T(NOMBRE_DESCANSO[x.tipo] || "Descanso").toLowerCase()).join(" · "), 8, false, 8, ASFALTO]);
          if (fondos && clave in fondos && !fondo) L.push([T("El mapa de fondo no se ha podido cargar (sin conexión): sale solo la ruta. Vuelve a hacer el PDF con internet para tener el mapa."), 8, false, 8, NARANJA]);
        }
      }
      L.push(["", 8]);
    }
    L.push({ banda: T("Importante"), color: ROJO, tam: 11 }, ["", 4]);
    L.push([T("No sustituye al registro oficial (tacógrafo, hoja de registro o certificado de actividades). Es una ayuda para apuntar tus tiempos mientras el tacógrafo no funciona o para tenerlos a mano."), 10, true, 0, ASFALTO]);
    L.push([T("Los tiempos salen del reloj de este móvil. Lo dudoso va marcado: hora corregida a mano, jornada sin descanso anterior apuntado y huecos de la ruta. La ruta es la del GPS del móvil, solo con la pantalla encendida y la web abierta; no es un dato oficial."), 9, false, 0, GRIS]);
    L.push([T("Límites del Reglamento (CE) 561/2006: 4 h 30 de conducción seguida y pausa de 45 min (o 15 + 30); 9 h de conducción al día (10 h dos veces por semana); 56 h a la semana; 90 h en dos semanas seguidas; descanso diario de 11 h (9 h reducido, tres veces entre dos semanales; o 3 h + 9 h) dentro de las 24 h; descanso semanal de 45 h (24 h reducido) como tarde al acabar seis periodos de 24 h."), 9, false, 0, GRIS]);
    L.push([T("Los datos solo están en tu móvil: nadie más los ve. Herramienta de la Sección Sindical CCOO Calsina Carré · derechoenruta.app"), 9, false, 0, GRIS]);
    return pdfSencillo(L, null, { logo: LOGO });
  }
  const nombrePDF = (a, b) => { const f = (t) => { const d = new Date(t); return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate()); }; return "registro-del-conductor-" + f(a) + (f(a) === f(b) ? "" : "-al-" + f(b - 1)) + ".pdf"; };
  const puedeMandar = () => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([""], "a.pdf", { type: "application/pdf" })] })); } catch (_) { return false; } };
  $("rg-pdf-mandar").hidden = !puedeMandar();
  $("rg-pdf-que").addEventListener("change", () => {
    const elegir = $("rg-pdf-que").value === "elegir";
    $("rg-pdf-entre").hidden = !elegir;
    if (elegir && !$("rg-pdf-a").value) { const t = (x) => { const d = new Date(x); return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate()) + "T" + hora(x); }; const now = Date.now(); $("rg-pdf-a").value = t(inicioDia(now)); $("rg-pdf-b").value = t(now); }
  });
  // Prepara el PDF de lo elegido (con la ruta, si hay). Devuelve {blob, nombre} o null (y dice por qué)
  async function preparaPDF() {
    const msg = $("rg-pdf-msg"), now = Date.now(), r = rangoPDF($("rg-pdf-que").value, now);
    msg.textContent = "";
    if (r.error) { msg.textContent = T(r.error); return null; }
    if (!tramo(st.log, r.a, r.b, now).acts.length) { msg.textContent = T("No hay nada apuntado en esas fechas."); return null; }
    let p = [];
    try { if (window.RegistroRuta) p = await window.RegistroRuta.puntos(r.a, r.b); } catch (_) { p = []; }
    // v271: primero se mira qué días llevan dibujo; se baja solo el trozo de mapa de cada zona (nunca los puntos) y luego se hace el PDF
    let fondos = null;
    try {
      const pide = []; hazPDF(now, r.a, r.b, p, null, pide);
      if (pide.length) { msg.textContent = T("Preparando el mapa…"); fondos = {}; for (const x of pide.slice(0, 7)) fondos[x.clave] = await fondoMapa(x.p, MAPA_ANCHO, x.alto); msg.textContent = ""; }
    } catch (_) { fondos = fondos || {}; msg.textContent = ""; }
    try { return { blob: hazPDF(now, r.a, r.b, p, fondos), nombre: nombrePDF(r.a, r.b) }; } catch (e) { msg.textContent = T("No se ha podido hacer el PDF."); return null; }
  }
  $("rg-pdf").addEventListener("click", async () => {
    if (!st.log.length) return;
    const r = await preparaPDF(); if (!r) return;
    const a = document.createElement("a"); a.href = URL.createObjectURL(r.blob);
    a.download = r.nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    $("rg-pdf-msg").textContent = T("PDF guardado en Descargas.");
  });
  $("rg-pdf-mandar").addEventListener("click", async () => {
    if (!st.log.length) return;
    const r = await preparaPDF(); if (!r) return;
    try { await navigator.share({ files: [new File([r.blob], r.nombre, { type: "application/pdf" })], title: r.nombre }); }
    catch (e) { if (!e || e.name !== "AbortError") $("rg-pdf-msg").textContent = T("No se ha podido mandar. Prueba «Guardar en PDF»."); }
  });

  // Cada segundo, solo la hora y los avisos (la lista, cada minuto, para no cerrar preguntas abiertas)
  let vuelta = 0;
  setInterval(() => {
    if (document.hidden || !$("v-registro").classList.contains("activa")) return;
    reloj();
    if (++vuelta % 60 === 0 && !pide && !$("rg-lista").contains(document.activeElement)) lista();
    if (vuelta % 60 === 0 && !$("rg-resumen").contains(document.activeElement)) pintaResumen();
    if (vuelta % 60 === 0 && diaVer == null && !$("rg-dias").contains(document.activeElement)) porDias();
  }, 1000);
  // Al volver a la app (bloqueo, otra app) se recalcula enseguida
  document.addEventListener("visibilitychange", () => { if (!document.hidden) todo(); });
  addEventListener("pageshow", todo);
  // Si se cambia en otra pestaña, se lee de nuevo
  addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    relee(e.newValue);
  });
  // Volver a leer lo guardado (otra pestaña, o lo recuperado de la segunda copia)
  function relee(texto) { try { const g = desde(JSON.parse(texto || "null")); if (g) { st = g; pide = null; todo(); sincroniza(); } } catch (_) { /* nada */ } }
  // Añadir lo de una copia en archivo: solo lo que falte (misma hora y actividad = ya está); se puede deshacer
  function mezcla(log) {
    const ya = new Set(st.log.map(x => x.s + "|" + x.k));
    const nuevos = (Array.isArray(log) ? log : []).filter(x => x && K[x.k] && isFinite(x.s) && x.s > 0 && !ya.has(x.s + "|" + x.k)).map(x => (x.m ? { k: x.k, s: +x.s, m: 1 } : { k: x.k, s: +x.s }));
    if (nuevos.length) { cambia("recuperar de un archivo", () => { st.log = st.log.concat(nuevos).sort((a, b) => a.s - b.s); }); sincroniza(); }
    return nuevos.length;
  }
  // Petición n.º 97 (panel 80, el padre, 4/12/2026): «un modo simple y eficiente… y que me avise cuando paso los tiempos».
  // 1) Modo sencillo (lo primero al abrir): esconde lo que no se usa en ruta (país, lo apuntado, día a día, PDF, copias y
  //    ajustes del mapa) con la clase «rg-solo-todo»; «Ver todo» lo enseña. No se quita ni se borra nada.
  //    Se recuerda en este móvil: localStorage «ccoo-registro-modo» ("sencillo" | "todo").
  // 2) Avisos de verdad: cuando sale un aviso nuevo (naranja o rojo) del registro escrito o del automático, el móvil vibra,
  //    pita y, si se ha dado permiso, saca un aviso en la barra del móvil. Todo en el propio móvil, sin servidor.
  //    Una vez por aviso y jornada. localStorage «ccoo-registro-avisos» {on, sonido, dados: {clave: hora}}.
  //    Límite de una web: solo avisa con la web abierta (con el mapa en marcha la pantalla no se apaga); con el móvil
  //    bloqueado o la web cerrada, avisa al volver a abrirla.
  const KEY_MODO = "ccoo-registro-modo", KEY_AV = "ccoo-registro-avisos";
  function ponModo(m, guardar) {
    const sencillo = m !== "todo";
    $("v-registro").classList.toggle("rg-sencillo", sencillo);
    document.querySelectorAll("#rg-modo [data-modo]").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.modo === "todo") !== sencillo)));
    if (guardar) try { localStorage.setItem(KEY_MODO, sencillo ? "sencillo" : "todo"); } catch (_) { /* nada */ }
  }
  let modo0 = "sencillo"; try { modo0 = localStorage.getItem(KEY_MODO) || "sencillo"; } catch (_) { /* nada */ }
  ponModo(modo0, false);
  $("rg-modo").addEventListener("click", (e) => { const b = e.target.closest("[data-modo]"); if (b) ponModo(b.dataset.modo, true); });

  const av = { on: true, sonido: true, dados: {} };
  function leeAv() {
    try {
      const g = JSON.parse(localStorage.getItem(KEY_AV) || "null");
      if (g && typeof g === "object") { av.on = g.on !== false; av.sonido = g.sonido !== false; av.dados = g.dados && typeof g.dados === "object" && !Array.isArray(g.dados) ? g.dados : {}; }
    } catch (_) { /* nada */ }
  }
  leeAv();
  function guardaAv() {
    const viejo = Date.now() - 3 * DIA; // no hace falta acordarse de más de tres días
    Object.keys(av.dados).forEach(k => { if (!(av.dados[k] > viejo)) delete av.dados[k]; });
    try { localStorage.setItem(KEY_AV, JSON.stringify(av)); } catch (_) { /* nada */ }
  }
  // El navegador solo deja sonar después de un toque en la página: el sonido se prepara con el primer toque
  let audio = null;
  const preparaAudio = () => {
    try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; if (!audio) audio = new C(); if (audio.state === "suspended") audio.resume(); } catch (_) { audio = null; }
  };
  $("v-registro").addEventListener("pointerdown", preparaAudio, { passive: true });
  function pita(fuerte) {
    if (!av.sonido || !audio) return;
    try {
      const t = audio.currentTime;
      (fuerte ? [0, 0.3, 0.6] : [0, 0.3]).forEach(d => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.frequency.value = fuerte ? 988 : 784; o.connect(g); g.connect(audio.destination);
        g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.5, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.22);
        o.start(t + d); o.stop(t + d + 0.25);
      });
    } catch (_) { /* nada */ }
  }
  function avisoBarra(texto) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const op = { body: texto, tag: "ccoo-registro", renotify: true, icon: "icon-192.png", badge: "badge-96.png", data: { url: "./#registro" } };
    const solo = () => { try { new Notification(T("Registro del conductor"), op); } catch (_) { /* nada */ } };
    if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification(T("Registro del conductor"), op)).catch(solo);
    else solo();
  }
  // Mira los avisos de los dos registros y avisa de los nuevos. «de»: "a" (escrito) o "b" (automático)
  function vigila(log, de, now) {
    if (!av.on || !log.length) return [];
    const ini = calcula(log, now).jIni;
    const nuevos = avisos(log, now).filter(x => x.n !== "ok").filter(x => !av.dados[de + "|" + ini + "|" + x.x]);
    nuevos.forEach(x => { av.dados[de + "|" + ini + "|" + x.x] = now; });
    return nuevos;
  }
  function logAuto() {
    try { const g = JSON.parse(localStorage.getItem("ccoo-registro-auto") || "null"); return g && Array.isArray(g.log) ? g.log.filter(x => x && K[x.k] && isFinite(x.s) && x.s > 0).map(x => ({ k: x.k, s: +x.s })).sort((a, b) => a.s - b.s) : []; }
    catch (_) { return []; }
  }
  function compruebaAvisos() {
    if (!av.on) return;
    leeAv(); // otra pestaña puede haber avisado ya
    const now = Date.now(), nuevos = vigila(st.log, "a", now).concat(vigila(logAuto(), "b", now));
    if (!nuevos.length) return;
    guardaAv();
    const fuerte = nuevos.some(x => x.n === "er");
    try { if (navigator.vibrate) navigator.vibrate(fuerte ? [400, 150, 400, 150, 400] : [300, 150, 300]); } catch (_) { /* nada */ }
    pita(fuerte);
    const txt = T(nuevos[0].x) + (nuevos.length > 1 ? " " + T("(y {n} avisos más)", { n: nuevos.length - 1 }) : "");
    avisoBarra(txt);
    if (window.RegistroCopia && window.RegistroCopia.alerta) window.RegistroCopia.alerta("limites", txt); // arriba, con «Entendido»
  }
  function pintaAvisa() {
    $("rg-av-on").checked = av.on;
    $("rg-av-son").checked = av.sonido; $("rg-av-son").disabled = !av.on;
    const hay = "Notification" in window;
    const ok = hay && Notification.permission === "granted";
    $("rg-av-barra").hidden = !av.on || !hay || ok || Notification.permission === "denied";
    $("rg-av-msg").textContent = !av.on ? T("Avisos apagados.")
      : ok ? T("Vibra, suena y sale en la barra de avisos del móvil.")
      : hay && Notification.permission === "denied" ? T("Vibra y suena. La barra de avisos está bloqueada en los ajustes del móvil.")
      : T("Vibra y suena con la web abierta.");
  }
  $("rg-av-on").addEventListener("change", () => {
    av.on = $("rg-av-on").checked;
    if (av.on) { // al encender, lo que ya está pasando no vuelve a sonar de golpe
      const now = Date.now(); vigila(st.log, "a", now); vigila(logAuto(), "b", now);
    }
    guardaAv(); pintaAvisa();
  });
  $("rg-av-son").addEventListener("change", () => { av.sonido = $("rg-av-son").checked; guardaAv(); if (av.sonido) { preparaAudio(); pita(false); } });
  $("rg-av-barra").addEventListener("click", async () => {
    try { await Notification.requestPermission(); } catch (_) { /* nada */ }
    pintaAvisa();
  });
  addEventListener("rg-idioma", pintaAvisa);
  pintaAvisa();
  // Lo que ya estaba avisado en pantalla al abrir esta versión no suena de golpe (solo lo nuevo de ahora en adelante)
  if (av.on && !Object.keys(av.dados).length) { const now = Date.now(); vigila(st.log, "a", now); vigila(logAuto(), "b", now); guardaAv(); }
  // Cada 20 s, esté donde esté en la web; y al volver a la web
  setInterval(() => { if (!document.hidden) compruebaAvisos(); }, 20000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(compruebaAvisos, 500); });
  addEventListener("storage", (e) => { if (e.key === KEY_AV) { leeAv(); pintaAvisa(); } });

  // Lorena (3/12/2026): el registro automático (auto.js) pinta sus cifras igual que las de arriba, con su propio log
  window.RegistroPantalla = { cifras: (log, now, abierto) => cifras(calcula(log, now), now, log, abierto), log: () => st.log.slice(), resumen, relee, mezcla, refresca: () => { const f = $("rg-km-form"); if (diaVer == null && !(f && !f.hidden)) rutaDia(inicioDia(Date.now()), diaSiguiente(Date.now())); }, actual: () => st.log[st.log.length - 1] || null };
  todo();
})();
