// Supabase de mentira para las pruebas: sustituye a lib/supabase.js (lo cambia humo.cjs al cargar la página).
// Devuelve datos de ejemplo sin conectarse a nada. No se usa nunca en la web publicada.
(function () {
  const hoy = new Date(), dia = (n) => { const d = new Date(hoy); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  // v238: visitas de ejemplo (fechas de hoy hacia atrás) y lo mismo por dirección, para ver el panel
  const isoM = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const diasM = [...Array(14)].map((_, i) => isoM(new Date(Date.now() - i * 864e5)));
  const lunesM = (() => { const d = new Date(); return isoM(new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7)); })(), mesM = diasM[0].slice(0, 7);
  const VIS = {
    visitas_dia: diasM.map((dia, i) => ({ dia, visitas: 60 - i * 2, dispositivos: 31 - i })),
    moviles_periodo: [{ periodo: "S" + lunesM, n: 84 }, { periodo: "M" + mesM, n: 142 }],
    visitas_origen: diasM.slice(0, 7).flatMap(dia => [{ dia, origen: "app", n: 20 }, { dia, origen: "navegador", n: 14 }]),
    contador_sitio: [
      ...diasM.slice(0, 7).flatMap((periodo, i) => [{ tipo: "visitas", periodo, sitio: "github", n: 40 - i }, { tipo: "visitas", periodo, sitio: "dominio", n: 22 - i },
        { tipo: "dispositivos", periodo, sitio: "github", n: 20 - i }, { tipo: "dispositivos", periodo, sitio: "dominio", n: 13 - i }]),
      { tipo: "semana", periodo: lunesM, sitio: "github", n: 61 }, { tipo: "semana", periodo: lunesM, sitio: "dominio", n: 35 },
      { tipo: "mes", periodo: mesM, sitio: "github", n: 108 }, { tipo: "mes", periodo: mesM, sitio: "dominio", n: 49 },
      { tipo: "dup_dia", periodo: diasM[0], sitio: "dominio", n: 2 }, { tipo: "dup_semana", periodo: lunesM, sitio: "dominio", n: 12 }, { tipo: "dup_mes", periodo: mesM, sitio: "dominio", n: 15 },
      { tipo: "llevar", periodo: diasM[1], sitio: "github", n: 23 }, { tipo: "llevar", periodo: diasM[0], sitio: "github", n: 9 },
      { tipo: "traer", periodo: diasM[1], sitio: "dominio", n: 18 }, { tipo: "traer", periodo: diasM[0], sitio: "dominio", n: 7 }] };
  const T = { ...VIS,
    comunicados: [
      { id: 1, titulo: "Asamblea general de la plantilla", contenido: "Se convoca asamblea en el comedor.\n\n" + "Texto largo de prueba. ".repeat(60), fecha: hoy.toISOString(), categoria: "Asamblea", urgente: true, fijado: false, adjuntos: [] },
      { id: 2, titulo: "Calendario de vacaciones", contenido: "Ya está disponible el calendario.", fecha: new Date(hoy - 864e5 * 3).toISOString(), categoria: "General", adjuntos: [] },
    ],
    eventos: [
      { id: 1, titulo: "Reunión con la empresa", fecha: dia(5), hora: "10:00:00", lugar: "Sala de juntas", tipo: "Reunión", importante: true },
      { id: 2, titulo: "Festivo local", fecha: dia(12), hora: "00:00", tipo: "Festivo" },
    ],
    convenio_secciones: [{ id: 1, titulo: "Vacaciones", contenido: "23 días laborables.", categoria: "Vacaciones", articulo: "28", orden: 1, visible: true, adjuntos: [] }],
    documentos: [{ id: 1, titulo: "Convenio de Girona", fecha: dia(-30), categoria: "Convenio", url: "https://example.com/c.pdf", nombre_archivo: "convenio.pdf", tipo_archivo: "application/pdf", tamano: 120000 }],
    actas: [{ id: 1, titulo: "Comité de octubre", fecha: dia(-10), tipo: "Comité de empresa", resumen: "Resumen del acta.", acuerdos: "- Acuerdo uno\n- Acuerdo dos", adjuntos: [] }],
    paginas: [{ slug: "inicio", contenido: "Bienvenida de prueba." }, { slug: "quienes", contenido: "Somos la sección sindical." }],
    preguntas: [{ id: 1, pregunta: "¿Cuántos días de vacaciones tengo?", respuesta: "Los que marca el convenio.", categoria: "General", orden: 1 }],
    delegados: [{ id: 1, nombre: "Delegado de prueba", cargo: "Secretario", orden: 1 }],
    enlaces: [], plantillas: [], restricciones: [], normas_pais: [{ id: 1, pais: "DE", tema: "prohibicion", titulo: "Domingos y festivos", texto: "Prohibido de 0 a 22 h.", peso: "Más de 7,5 t", vigencia: "todo", fechas: "", fuente: "BALM", url: "https://www.balm.bund.de/", revisado: "2026-11-10", orden: 1, visible: true }, { id: 2, pais: "FR", tema: "invierno", titulo: "Sin comprobar", texto: "x", orden: 2, visible: false }], encuestas: [], encuesta_votos: [], opciones: [],
    apartados: [
      { id: 1, slug: "comite", titulo: "Comité", descripcion: "", icono: "", orden: 1, visible: true, padre_id: null },
      { id: 2, slug: "zona-conductores", titulo: "Zona Conductores", descripcion: "", icono: "", orden: 2, visible: true, padre_id: null },
      { id: 3, slug: "convenio-y-leyes", titulo: "Convenio y leyes", descripcion: "", icono: "", orden: 3, visible: true, padre_id: null },
      { id: 4, slug: "prl", titulo: "PRL", descripcion: "", icono: "", orden: 4, visible: true, padre_id: null },
      { id: 5, slug: "actas-prl", titulo: "Actas de PRL", descripcion: "", icono: "", orden: 1, visible: true, padre_id: 4 },
    ],
    publicaciones: [{ id: 1, apartado_id: 2, titulo: "Normas de descanso", contenido: "Contenido de prueba.", fecha: dia(-2), publicado: true, adjuntos: [] },
      { id: 2, apartado_id: 5, titulo: "Reunión de seguridad y salud", contenido: "Se revisa la evaluación de riesgos.", fecha: dia(-3), publicado: true, adjuntos: [] }],
    calc_permisos: [], calc_categorias: [], calc_ajustes: [{ clave: "vac_dias", valor: "23" }],
    // «Aparcamientos en mi ruta»: unos cuantos en la AP-7 / A9 entre Girona y Narbona (datos de prueba)
    aparcamientos: [
      { osm: "w1", pais: "ES", lat: 42.1600, lon: 2.8650, nombre: "Área de prueba", horario: null, pago: 0, precio: null, vigilado: false, duchas: true, aseos: true, plazas: 40, area: true, camion: true },
      { osm: "w2", pais: "ES", lat: 42.3500, lon: 2.8900, nombre: "Parking vigilado de prueba", horario: "24/7", pago: 1, precio: "2 EUR/hour", vigilado: true, duchas: true, aseos: true, plazas: 80, area: false, camion: true },
      { osm: "w3", pais: "FR", lat: 42.6000, lon: 2.9200, nombre: "Aire de prueba", horario: null, pago: null, precio: null, vigilado: false, duchas: false, aseos: true, plazas: null, area: true, camion: false },
      { osm: "w4", pais: "FR", lat: 42.8000, lon: 2.9500, nombre: "Parking que cierra", horario: "Mo-Fr 08:00-09:00", pago: 0, precio: null, vigilado: false, duchas: false, aseos: false, plazas: 12, area: false, camion: true },
      { osm: "w5", pais: "FR", lat: 43.0500, lon: 2.9900, nombre: null, cerca: "Sigean", horario: null, pago: null, precio: null, vigilado: false, duchas: false, aseos: false, plazas: null, area: false, camion: true },
      { osm: "w7", pais: "ES", lat: 42.2467, lon: 2.8612, nombre: "Área sentido Francia", horario: null, pago: null, precio: null, vigilado: false, duchas: true, aseos: true, plazas: 25, area: true, camion: true },
      { osm: "w8", pais: "ES", lat: 42.2467, lon: 2.8588, nombre: "Área sentido Barcelona", horario: null, pago: null, precio: null, vigilado: false, duchas: true, aseos: true, plazas: 25, area: true, camion: true },
      { osm: "w6", pais: "FR", lat: 44.9000, lon: 4.8000, nombre: "Lejos de la ruta", horario: null, pago: 0, precio: null, vigilado: false, duchas: false, aseos: false, plazas: null, area: true, camion: true },
    ],
    // Avisos de compañeros (el «Aire de prueba» avisado cerrado hace un rato)
    // v182: Multas en Europa (una oculta, para ver que no sale)
    multas_paises: [
      { id: 1, pais: "FR", nombre: "Francia", tema: "descansos", titulo: "Descanso semanal normal en la cabina", importe: "Hasta 1.500 € (3.000 € si se repite)", texto: "Multa de quinta clase al conductor. A la empresa: hasta 30.000 € y un año de prisión.", en_el_acto: true, fuente: "Ministerio de Transición Ecológica", url: "https://www.ecologie.gouv.fr/", revisado: "2026-11-16", revisar: false, orden: 1, visible: true },
      { id: 2, pais: "FR", nombre: "Francia", tema: "pago", titulo: "Depósito para conductores extranjeros", importe: "El importe de la multa", texto: "Si no pagas, el camión se puede inmovilizar.", en_el_acto: true, fuente: "Prueba", url: "https://www.example.org/", revisado: "2026-11-16", revisar: true, orden: 2, visible: true },
      { id: 3, pais: "BE", nombre: "Bélgica", tema: "descansos", titulo: "Descanso semanal normal en la cabina", importe: "1.800 €", texto: "Texto de prueba.", en_el_acto: null, fuente: "Prueba", url: null, revisado: null, revisar: false, orden: 3, visible: true },
      { id: 4, pais: "DE", nombre: "Alemania", tema: "velocidad", titulo: "Oculta", importe: "1 €", texto: "No debe salir.", en_el_acto: null, fuente: "Prueba", url: null, revisado: null, revisar: true, orden: 4, visible: false }],
    peajes_paises: [
      { id: 1, pais: "ES", nombre: "España", cobra: "peaje", precio_km: 0.17, nota: "Estimación. Revisar.", orden: 1, visible: true },
      { id: 2, pais: "FR", nombre: "Francia", cobra: "peaje", precio_km: 0.25, nota: "Estimación clase 4. Revisar.", orden: 2, visible: true },
      { id: 3, pais: "AT", nombre: "Austria", cobra: "autopista", precio_km: 0.5724, nota: "ASFINAG 2026.", orden: 6, visible: true }],
    cortes: [
      { id: "dgt:1", pais: "ES", fuente: "dgt", tipo: "carril", via: "AP-7", lat: 42.34, lon: 2.874, lat2: 42.352, lon2: 2.8758, rumbo: 0, texto: "carril derecho · por obras · km 30–31,5 · Pont de molins", inicio: null, fin: null },
      { id: "dgt:2", pais: "ES", fuente: "dgt", tipo: "cortada", via: "AP-7", lat: 42.58, lon: 2.91, lat2: null, lon2: null, rumbo: null, texto: "km 1 · La jonquera", inicio: null, fin: new Date(Date.now() + 5 * 3600000).toISOString() },
      { id: "dgt:3", pais: "ES", fuente: "dgt", tipo: "accidente", via: "AP-7", lat: 42.70, lon: 2.928, lat2: null, lon2: null, rumbo: 180, texto: "sentido contrario: no debe salir", inicio: null, fin: null },
      { id: "dgt:4", pais: "ES", fuente: "dgt", tipo: "cortada", via: "GI-555", lat: 42.30, lon: 2.95, lat2: null, lon2: null, rumbo: null, texto: "otra carretera: no debe salir", inicio: null, fin: null }],
    avisos_aparcamiento: [{ id: 1, osm: "w3", tipo: "cerrado", cuando: new Date(Date.now() - 40 * 60000).toISOString() }],
    prohibiciones_camion: [
      { id: 1, pais: "FR", motivo: "Fin de semana", tipo: "semanal", dia_desde: 6, hora_desde: "22:00:00", dia_hasta: 0, hora_hasta: "22:00:00", mes_desde: null, mes_hasta: null, inicio: null, fin: null, nota: "Regla general. Revisar.", url: "", orden: 40, visible: true },
      { id: 2, pais: "FR", motivo: "Festivo de prueba", tipo: "fecha", dia_desde: null, hora_desde: null, dia_hasta: null, hora_hasta: null, mes_desde: null, mes_hasta: null, inicio: new Date(Date.now() - 36e5).toISOString(), fin: new Date(Date.now() + 2 * 864e5).toISOString(), nota: "", url: "https://www.bison-fute.gouv.fr/", orden: 41, visible: true },
      { id: 3, pais: "DE", motivo: "Domingo", tipo: "semanal", dia_desde: 0, hora_desde: "00:00:00", dia_hasta: 0, hora_hasta: "22:00:00", mes_desde: null, mes_hasta: null, inicio: null, fin: null, nota: "", url: "", orden: 10, visible: true },
    ],
    peticiones_estado: [{ id: 1, pausa: true }],
    peticiones_claude: [{ id: 1, creado: "2026-11-04T18:00:00Z", texto: "Que la dieta festiva salga arriba del todo.", adjuntos: [], estado: "lista", propuesta: "2026-11-04T18:41:00Z", decision: null, respuesta: "Hecho y probado. Mira las fotos y decide.", ficha: { titulo: "Dieta festiva arriba del todo", entendido: "En Mis incentivos, que la dieta festiva salga la primera de la lista y también en el PDF.", hecho: ["La dieta festiva sale arriba del todo en Día.", "En el PDF también sale la primera."], capturas: [] }, mensajes: [{ quien: "padre", cuando: "2026-11-04T18:20:00Z", texto: "Y que se vea también en el PDF.", adjuntos: [] }, { quien: "claude", cuando: "2026-11-04T18:40:00Z", texto: "**Hecho también en el PDF.** Así se ve:\n- Arriba del todo en Día.\n- La primera en el PDF.", adjuntos: [{ nombre: "Captura de prueba", url: location.origin + "/og.png", tipo: "image/png" }] }] }, { id: 2, creado: "2026-11-04T19:00:00Z", texto: "Que se borren todas las actas viejas.", adjuntos: [], estado: "no_hecha", respuesta: "No lo he hecho: borrar actas enteras va contra las condiciones de Lorena.", mensajes: [] }, { id: 3, creado: "2026-11-04T20:00:00Z", texto: "Pon el título en azul.", adjuntos: [], estado: "publicada", version: "122", respuesta: "Hecho y publicado (versión 122).", ficha: { titulo: "Título en azul", entendido: "Que el título de la web salga en azul.", hecho: ["Título en azul en claro y en oscuro."] }, mensajes: [{ quien: "claude", cuando: "2026-11-04T20:30:00Z", texto: "Ya está en la web (versión 122)." }] }, { id: 4, creado: "2026-11-05T09:00:00Z", texto: "Que el calendario se pueda ver por semanas.", adjuntos: [], estado: "publicada", version: "134", pasada_lorena: "2026-11-05T09:30:00Z", hecha_lorena: "2026-11-05T11:00:00Z", respuesta: "Lo ha hecho Lorena (versión 134).", ficha: { titulo: "Calendario por semanas", entendido: "Ver el calendario semana a semana.", hecho: ["Botón «Semana» en el calendario.", "Funciona en móvil y PC."] }, mensajes: [{ quien: "padre", cuando: "2026-11-05T09:30:00Z", texto: "Se la he pasado a Lorena: que la siga ella.", aviso: true }, { quien: "lorena", cuando: "2026-11-05T11:00:00Z", texto: "Ya está: en el calendario hay un botón «Semana» (versión 134)." }] }, { id: 5, creado: "2026-11-05T12:00:00Z", texto: "Que los festivos salgan en rojo en el calendario.", adjuntos: [], estado: "lista", propuesta: "2026-11-05T12:40:00Z", decision: null, respuesta: "Hecho y probado.", ficha: { titulo: "Festivos en rojo", visto_bueno_lorena: "2026-11-05T13:00:00Z", hecho: ["Los festivos salen en rojo."] }, mensajes: [] }],
    aparcamientos_correcciones: [
      { id: 1, osm: "w4", nombre: "Parking que cierra", lat: 42.8, lon: 2.95, tipo: "no_existe", plazas: null, nota: "", estado: "aplicado", dia: "2026-11-01" },
      { id: 2, osm: "w2", nombre: "Parking vigilado de prueba", lat: 42.35, lon: 2.89, tipo: "otro", plazas: null, nota: "La barrera se abre llamando al timbre.", estado: "aplicado", dia: "2026-11-02" },
      { id: 3, osm: "w1", nombre: "Área de prueba", lat: 42.16, lon: 2.865, tipo: "plazas", plazas: 55, nota: "", estado: "pendiente", dia: "2026-11-04" },
    ],
    companeros_ajustes: [{ id: 1, codigo: "CAMION", horario: "siempre", activo: true, mer_tope_dia: 3, mer_tope_activos: 10 }],
    mercadillo_anuncios: [{ id: 1, tipo: "vendo", titulo: "Nevera de 12 V para cabina", texto: "Funciona bien.", precio: 60, lugar: "Girona", fotos: [], estado: "activo", denuncias: 0, creado: "2026-11-30T10:00:00Z" }, { id: 3, tipo: "vendo", titulo: "Anuncio raro", texto: "Algo que no está bien.", precio: 5, lugar: "", fotos: [], estado: "oculto", denuncias: 3, motivos: "engaño", creado: "2026-11-28T10:00:00Z" }],
    aparcamientos_compas: [
      { id: 1, lat: 42.45, lon: 2.87, nombre: "Gasolinera de prueba (de un compañero)", nota: "Se llena a partir de las 19 h.", plazas: 12, vigilado: false, duchas: true, aseos: true, estado: "aprobado", dia: "2026-11-01" },
      { id: 2, lat: 42.6, lon: 2.9, nombre: "Propuesta pendiente", nota: "", plazas: 0, vigilado: false, duchas: false, aseos: false, estado: "pendiente", dia: "2026-11-04" },
    ],
    tarifas_conductor: [
      { id: 1, grupo: "Salario", concepto: "Salario bruto (sin antigüedad)", importe: 1725.28, unidad: "mes", pago: "Mensual", sin_pagar: 0, max_mes: null, nota: "", orden: 10, visible: true },
      { id: 2, grupo: "Dieta completa", concepto: "Dieta completa internacional", importe: 67.48, importe_nuevo: 69.83, desde: "2027-01-01", unidad: "dia", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 20, visible: true },
      { id: 3, grupo: "Dieta completa", concepto: "Dieta completa nacional", importe: 48.6, importe_nuevo: 50.82, desde: "2027-01-01", unidad: "dia", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 30, visible: true },
      { id: 28, grupo: "Dieta completa", concepto: "Dieta completa nacional festiva", importe: 51.99, unidad: "dia", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 32, visible: true },
      { id: 5, grupo: "Suplementos", concepto: "Fin de semana fuera (domingo)", importe: 100, unidad: "finde", pago: "Semanal", sin_pagar: 0, max_mes: 2, nota: "Como mucho 2 al mes.", orden: 50, visible: true },
      { id: 7, grupo: "Dieta fraccionada nacional", concepto: "Desayuno", importe: 5.72, importe_nuevo: 5.92, desde: "2027-01-01", unidad: "vez", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 70, visible: true },
      { id: 6, grupo: "Dieta fraccionada nacional", concepto: "Dormir", importe: 13.74, unidad: "vez", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 60, visible: true },
      { id: 29, grupo: "Dieta fraccionada nacional festiva", concepto: "Dormir festivo", importe: 14.71, unidad: "vez", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 91, visible: true },
      { id: 30, grupo: "Dieta fraccionada nacional festiva", concepto: "Desayuno festivo", importe: 6.12, unidad: "vez", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 92, visible: true },
      { id: 31, grupo: "Dieta fraccionada nacional festiva", concepto: "Comer festivo", importe: 16.45, unidad: "vez", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 93, visible: true },
      { id: 32, grupo: "Dieta fraccionada nacional festiva", concepto: "Cenar festivo", importe: 14.71, unidad: "vez", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 94, visible: true },
      { id: 10, grupo: "Dieta fraccionada internacional", concepto: "Dormir", importe: 15.6, unidad: "vez", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 100, visible: true },
      { id: 11, grupo: "Dieta fraccionada internacional", concepto: "Desayuno", importe: 6.2, unidad: "vez", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 110, visible: true },
      { id: 15, grupo: "Dieta GB-CG-MA", concepto: "Dormir", importe: 18, unidad: "vez", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 150, visible: true },
      { id: 20, grupo: "Otros pluses", concepto: "ADR (por minuto)", importe: 0.00812196, unidad: "minuto", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "Promedio: depende de la antigüedad.", orden: 200, visible: true },
      { id: 21, grupo: "Otros pluses", concepto: "ADR (fijo al mes)", importe: 70, unidad: "mes", pago: "Mensual", sin_pagar: 0, max_mes: null, nota: "Solo si haces ADR.", orden: 210, visible: true },
      { id: 22, grupo: "Otros pluses", concepto: "Carga o descarga internacional (de la 2.ª en adelante)", importe: 6, unidad: "vez", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "La primera no se paga. Apunta solo las que hagas a partir de la segunda: 6 € cada una.", orden: 220, visible: true },
      { id: 27, grupo: "Otros pluses", concepto: "Plaça", importe: 12.53, importe_nuevo: 13.49, desde: "2027-01-01", unidad: "dia", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 260, visible: true },
      { id: 24, grupo: "Otros pluses", concepto: "Nocturnidad", importe: 4.04, unidad: "hora", pago: "Mensual", sin_pagar: 0, max_mes: null, nota: "", orden: 240, visible: true },
      { id: 26, grupo: "Otros pluses", concepto: "Horas sindicales", importe: 0, unidad: "hora", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "Cada persona cobra distinto: pon tu precio por hora en «Ajustes» > «Lo que cobras tú».", orden: 245, visible: true },
      { id: 19, grupo: "Otros pluses", concepto: "Festivo", importe: 50, unidad: "dia", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 190, visible: true },
      { id: 25, grupo: "Otros pluses", concepto: "Kilómetros", importe: 0.037, unidad: "km", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 250, visible: true },
      { id: 33, grupo: "Otros pluses", concepto: "Km Catalunya", importe: 0, unidad: "km", pago: "Semanal", sin_pagar: 0, max_mes: null, nota: "", orden: 251, visible: true },
    ],
  };
  window.__LLAMADAS = []; // lo que la web ha pedido (para comprobar que no recarga de más)
  function consulta(tabla) {
    let filas = (T[tabla] || []).slice(), unica = false, op = "select";
    const q = {
      select() { return q; }, order() { return q; }, limit() { return q; }, range() { return q; }, in() { return q; },
      gte() { return q; }, lte() { return q; }, gt() { return q; }, lt() { return q; }, neq() { return q; }, is() { return q; }, not() { return q; }, or() { return q; }, ilike() { return q; },
      eq(c, v) { filas = filas.filter(f => !(c in f) || String(f[c]) === String(v)); return q; },
      single() { unica = true; return q; }, maybeSingle() { unica = true; return q; },
      insert(f) { op = "insert"; filas = [Object.assign({ id: 99 }, f)]; return q; },
      update(f) { op = "update"; filas = filas.map(x => Object.assign({}, x, f)); return q; },
      upsert(f) { op = "upsert"; return q; }, delete() { op = "delete"; return q; },
      then(ok, mal) { window.__LLAMADAS.push(op + ":" + tabla); return Promise.resolve({ data: unica ? (filas[0] || null) : filas, error: null, count: filas.length }).then(ok, mal); },
    };
    return q;
  }
  const canal = { on() { return canal; }, subscribe() { return canal; }, unsubscribe() {} };
  // Ruta de prueba Girona → Narbona: un punto cada ~1,5 km por la AP-7/A9 a 75 km/h
  const RUTA_PRUEBA = (() => { const p = [], n = 90; for (let i = 0; i <= n; i++) { const f = i / n; p.push([+(41.98 + f * 1.2).toFixed(5), +(2.82 + f * 0.18).toFixed(5), +(f * 135).toFixed(1), Math.round(f * 108)]); }
    return { desde: { nombre: "Girona", lat: 41.98, lon: 2.82 }, hasta: { nombre: "Narbona, Francia", lat: 43.18, lon: 3.0 }, km: 135, min: 108, peaje: true, ferry: false,
      tramos: [{ via: "", km: 4, hacia: "" }, { via: "AP-7", km: 70, hacia: "La Jonquera / França" }, { via: "A9", km: 61, hacia: "Narbonne" }], puntos: p, fina: p.map(x => [x[0], x[1]]), autopista: [[4, 135]], peajes: [[70, 135]],
    alternativas: [{ km: 142, min: 124, peaje: false, ferry: false, tramos: [{ via: "N-II", km: 60, hacia: "La Jonquera" }, { via: "D900", km: 82, hacia: "Narbonne" }],
      puntos: p.map(x => [x[0], +(x[1] - 0.06).toFixed(5), +(x[2] * 1.05).toFixed(1), Math.round(x[3] * 1.15)]), fina: p.map(x => [x[0], +(x[1] - 0.06).toFixed(5)]), autopista: [], peajes: [] }] }; })();
  // Con localStorage «prueba-sesion» = 1, el panel entra como administrador de prueba
  const SES = (() => { try { return localStorage.getItem("prueba-sesion") === "1"; } catch (_) { return false; } })()
    ? { access_token: "x", user: { id: "u1", email: "prueba@example.com" } } : null;
  const auth = {
    getSession: async () => ({ data: { session: SES }, error: null }),
    onAuthStateChange: (cb) => { Promise.resolve().then(() => cb(SES ? "SIGNED_IN" : "INITIAL_SESSION", SES)); return { data: { subscription: { unsubscribe() {} } } }; },
    signInWithPassword: async () => ({ data: null, error: { message: "Invalid login credentials" } }),
    signOut: async () => ({ error: null }), getUser: async () => ({ data: { user: null } }),
    mfa: { getAuthenticatorAssuranceLevel: async () => ({ data: { currentLevel: "aal1", nextLevel: "aal1" } }), listFactors: async () => ({ data: { totp: [], all: [] } }) },
  };
  // v251: «Compañeros cerca» y «Mercadillo» (peticiones 75 y 76). Simula las RPC con sus reglas: código del grupo, caducidad y teléfono solo al pedirlo.
  const SOC = { luces: {}, anuncios: [
    { id: 1, tipo: "vendo", titulo: "Nevera de 12 V para cabina", texto: "Funciona bien, poco uso.", precio: 60, lugar: "Girona", fotos: [], whatsapp: true, creado: "2026-11-30T10:00:00Z", caduca: "2026-12-30T10:00:00Z", tel: "+34600000001", huella: "x" },
    { id: 2, tipo: "regalo", titulo: "Cinchas usadas", texto: "Seis cinchas, alguna gastada.", precio: null, lugar: "La Jonquera", fotos: [], whatsapp: false, creado: "2026-11-29T10:00:00Z", caduca: "2026-12-29T10:00:00Z", tel: null, huella: "x" },
  ], ajustes: { codigo: "CAMION", activo: true } };
  window.__SOC = SOC;
  window.__SOCIAL = (n, p) => {
    const ok = (data) => ({ data, error: null });
    if (n === "companeros_poner") {
      if (!SOC.ajustes.activo) return ok({ error: "apagado" });
      if (String(p.p_codigo || "").toUpperCase() !== SOC.ajustes.codigo) return ok({ error: "codigo" });
      const r = (x) => Math.round(x / 0.045) * 0.045;
      if (p.p_minutos != null && ![15, 30, 60, 120].includes(p.p_minutos)) return ok({ error: "tiempo" });
      const antes = SOC.luces[p.p_token];
      const viva = antes && (antes.hasta || antes.t + 5 * 60000) > Date.now();
      const hasta = viva ? antes.hasta : (p.p_minutos ? Date.now() + p.p_minutos * 60000 : null);
      SOC.luces[p.p_token] = { apodo: p.p_apodo, pais: p.p_pais, marca: p.p_marca, lat: r(p.p_lat), lon: r(p.p_lon), t: Date.now(), hasta };
      return ok({ ok: true, hasta: hasta ? new Date(hasta).toISOString() : null });
    }
    if (n === "companeros_ver") {
      const yo = SOC.luces[p.p_token];
      if (!yo || (yo.hasta || yo.t + 5 * 60000) <= Date.now()) return ok({ error: "apagada" });
      const otros = [{ id: "a1", apodo: "Lobo", pais: "RO", marca: "DAF", lat: yo.lat + 0.09, lon: yo.lon + 0.045, km: 11, min: 1 }, { id: "a2", apodo: "Paco", pais: "ES", marca: "", lat: yo.lat - 0.045, lon: yo.lon, km: 5, min: 3 }, { id: "a3", apodo: "Hans", pais: "DE", marca: "MAN", lat: yo.lat + 6.3, lon: yo.lon + 6.8, km: 905, min: 2 }];
      return ok({ ok: true, yo: { lat: yo.lat, lon: yo.lon }, otros: window.__SOC_SOLO ? [] : otros });
    }
    if (n === "companeros_cuantas") return ok(Object.keys(SOC.luces).length);
    if (n === "companeros_fallos") return ok(window.__SOC_FALLOS || 0);
    if (n === "companeros_quitar") { delete SOC.luces[p.p_token]; return ok({ ok: true }); }
    if (n === "mercadillo_lista") return ok(SOC.anuncios.filter(a => !a.estado || a.estado === "activo").map(({ tel, huella, estado, ...a }) => a));
    // v257: cupo de anuncios por móvil (los topes los elige el padre en el panel; null = sin límite)
    if (n === "mercadillo_cupo") { const hoy = SOC.anuncios.filter(a => a.huella === p.p_token && a.estado !== "borrado").length; return ok({ admin: false, tope_dia: SOC.ajustes.mer_tope_dia === undefined ? 3 : SOC.ajustes.mer_tope_dia, hoy, tope_activos: SOC.ajustes.mer_tope_activos === undefined ? 10 : SOC.ajustes.mer_tope_activos, activos: hoy }); }
    if (n === "mercadillo_mios") return ok(SOC.anuncios.filter(a => a.huella === p.p_token && (!a.estado || a.estado === "activo")).map(a => ({ id: a.id, estado: "activo" })));
    if (n === "mercadillo_publicar") {
      if (/@|\d{9}/.test(p.p_texto || "")) return ok({ error: "datos" });
      const id = SOC.anuncios.length + 10;
      SOC.anuncios.unshift({ id, tipo: p.p_tipo, titulo: p.p_titulo, texto: p.p_texto, precio: p.p_precio, lugar: p.p_lugar, fotos: p.p_fotos || [], whatsapp: !!p.p_telefono, creado: new Date().toISOString(), caduca: new Date(Date.now() + 30 * 864e5).toISOString(), tel: p.p_telefono, huella: p.p_token });
      return ok({ ok: true, id });
    }
    if (n === "mercadillo_contacto") { const a = SOC.anuncios.find(x => x.id === p.p_id); window.__WA = a?.tel; return ok(a?.tel ? { ok: true, telefono: a.tel } : { error: "no_hay" }); }
    // v260: editar un anuncio propio
    if (n === "mercadillo_editar") { const a = SOC.anuncios.find(x => x.id === p.p_id && x.huella === p.p_token && (!x.estado || x.estado === "activo")); if (!a) return ok({ error: "no_es_tuyo" }); Object.assign(a, { tipo: p.p_tipo, titulo: p.p_titulo, texto: p.p_texto, precio: p.p_tipo === "vendo" ? p.p_precio : null, lugar: p.p_lugar, fotos: p.p_fotos }); if (p.p_telefono) a.tel = p.p_telefono; window.__EDITADO = p; return ok({ ok: true }); }
    if (n === "mercadillo_cerrar") { const a = SOC.anuncios.find(x => x.id === p.p_id && x.huella === p.p_token); if (!a) return ok({ error: "no_tuyo" }); a.estado = p.p_borrar ? "borrado" : "cerrado"; return ok({ ok: true }); }
    if (n === "mercadillo_denunciar") { window.__DEN = p; return ok({ ok: true }); }
    return null;
  };
  window.supabase = {
    createClient: () => ({
      from: consulta, auth, channel: () => canal, removeChannel() {},
      rpc: async (n, p) => { const soc = window.__SOCIAL && window.__SOCIAL(n, p); if (soc) return soc; if (n === "contar_mudanza") { (window.__MUD = window.__MUD || []).push(Object.assign({ tipo: p.p_tipo }, p)); return { data: null, error: null }; } if (n === "suscribir_push_admin") { window.__PA = true; return { data: "ok", error: null }; } if (n === "push_admin_activo") return { data: !!window.__PA, error: null }; if (n === "desuscribir_push_admin") { window.__PA = false; return { data: "ok", error: null }; } if (n === "decidir_peticion") { const x = T.peticiones_claude.find(z => z.id === p.p_id); if (!x || !x.propuesta || x.decision) return { data: "no_propuesta", error: null }; x.decision = p.p_decision; if (p.p_decision === "descartar") x.estado = "descartada"; x.mensajes = (x.mensajes || []).concat([{ quien: "padre", cuando: new Date().toISOString(), texto: p.p_decision === "publicar" ? "Me gusta: publícalo." : "Lo descarto: no lo publiques.", adjuntos: [], aviso: true }]); return { data: "ok", error: null }; } if (n === "deshacer_peticion") { const x = T.peticiones_claude.find(z => z.id === p.p_id); if (x) x.deshacer = new Date().toISOString(); return { data: "ok", error: null }; } if (n === "pasar_a_lorena") { const x = T.peticiones_claude.find(z => z.id === p.p_id); if (x) { x.pasada_lorena = new Date().toISOString(); x.mensajes = (x.mensajes || []).concat([{ quien: "padre", cuando: new Date().toISOString(), texto: "Se la he pasado a Lorena: que la siga ella.", adjuntos: [], aviso: true }]); } return { data: x ? "ok" : "no_existe", error: null }; } if (n === "quitar_de_mi_lista") { const x = T.peticiones_claude.find(z => z.id === p.p_id); if (x) x.oculta_padre = p.p_quitar ? new Date().toISOString() : null; return { data: x ? "ok" : "no_existe", error: null }; } if (n === "pedir_lorena") { const x = T.peticiones_claude.find(z => z.id === p.p_id); if (x) x.mensajes = (x.mensajes || []).concat([{ quien: "padre", cuando: new Date().toISOString(), texto: "He pedido que lo mire Lorena.", adjuntos: [], aviso: true }]); return { data: "ok", error: null }; } if (n === "anadir_a_peticion") { const x = T.peticiones_claude.find(z => z.id === p.p_id); if (x) { x.mensajes = (x.mensajes || []).concat([{ quien: "padre", cuando: new Date().toISOString(), texto: p.p_texto, adjuntos: p.p_adjuntos }]); x.estado = "nueva"; } return { data: x ? "ok" : "no_existe", error: null }; } if (n === "opiniones_aparcamientos2") return { data: [{ osm: "co:1", plazas: 15, plazas_n: 2, confirman: 3, ultima: new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10), aseos_si: 0, aseos_no: 0, duchas_si: 0, duchas_no: 0, vigilado_si: 2, vigilado_no: 0, comida_si: 1, comida_no: 0 }], error: null }; if (n === "proponer_aparcamiento") { (window.__PROPUESTAS = window.__PROPUESTAS || []).push(p); return { data: "ok:9:0123456789abcdef0123456789abcdef", error: null }; } if (n === "proponer_aparcamiento" || n === "corregir_aparcamiento" || n === "opinar_aparcamiento" || n === "opinar_aparcamiento2" || n === "quitar_opinion_aparcamiento" || n === "quitar_mi_aparcamiento") (window.__PROPUESTAS = window.__PROPUESTAS || []).push(p); return { data: ["avisar_aparcamiento", "proponer_aparcamiento", "corregir_aparcamiento", "opinar_aparcamiento", "opinar_aparcamiento2", "quitar_opinion_aparcamiento", "quitar_mi_aparcamiento"].includes(n) ? "ok" : n === "is_admin" ? true : null, error: null }; },
      // «Fleuré» sin código postal: hay dos pueblos y la función pregunta cuál (como la de verdad)
      functions: { invoke: async (n, o) => n === "generar-acta" ? (window.__IA = o?.body, { data: { acta: { titulo: "Reunión de prueba", tipo: "", fecha: "2026-11-05", resumen: /\[PERSONA 1\]/.test(o?.body?.notas || "") ? "[PERSONA 1] pidió la jornada intensiva." : "Sin nombres.", acuerdos: "- Seguir hablando.", avisos: "" } }, error: null }) : ({ data: n === "traducir" && o?.body?.modo === "textos" ? { textos: { "Ir": "Mergi", "Ir a: {t}": "Mergi la: {t}", "Calcular la ruta": "Calculează ruta", "Cada día": "În fiecare zi", "Al empezar a trabajar": "Când începi lucrul" } } : n !== "ruta" ? null : typeof o?.body?.buscar === "string" ? (window.__BUSCADO = o.body.buscar, { lugares: /lerdia|barzelona|zzz|lyon|lione|alcaras|m.nchen/i.test(o.body.buscar) ? [] : /fleur/i.test(o.body.buscar)
          ? [{ nombre: "Fleuré, France", detalle: "61200, Orne, Normandie, France", lat: 48.69, lon: -0.058 }, { nombre: "Fleuré, France", detalle: "86340, Vienne, Nouvelle-Aquitaine, France", lat: 46.478, lon: 0.522 }]
          : [{ nombre: "Figueres, España", detalle: "17600, Girona, Catalunya, España", lat: 42.266, lon: 2.96 }] }) : (o?.body?.elegir && typeof o.body.hasta === "string" && /fleur/i.test(o.body.hasta) && !o.body.cp_hasta)
        ? { elegir: { hasta: [{ nombre: "Fleuré, France", detalle: "61200, Orne, Normandie, France", cp: "61200", lat: 48.69, lon: -0.058 }, { nombre: "Fleuré, France", detalle: "86340, Vienne, Nouvelle-Aquitaine, France", cp: "86340", lat: 46.478, lon: 0.522 }] } }
        : (window.__RUTA_BODY = o?.body, typeof o?.body?.hasta === "string" && /lyon/i.test(o.body.hasta)) ? { error: "No encuentro el destino." } : RUTA_PRUEBA, error: null }) },
      storage: { from: () => ({ upload: async () => ({ error: null }), getPublicUrl: (r) => ({ data: { publicUrl: "https://example.com/documentos/" + r } }), remove: async () => ({}), list: async () => ({ data: [] }) }) },
    }),
  };
})();
