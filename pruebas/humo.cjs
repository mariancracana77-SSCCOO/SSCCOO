// Prueba rápida de la web y el panel con datos de prueba (sin conectarse a Supabase).
// Uso, desde la carpeta del proyecto:
//   python3 -m http.server 8765 &        (servidor local)
//   NODE_PATH=$(npm root -g) node pruebas/humo.cjs
// Recorre todas las pestañas en móvil (320 y 412 px) y PC, en claro y oscuro y con letra «muy grande»,
// y falla si hay errores en la consola o de la política de seguridad (CSP), o si la página se sale de lado.
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:8765/";
const MOCK = fs.readFileSync(path.join(__dirname, "mock-supabase.js"), "utf8");
const VISTAS = ["inicio", "avisos", "calendario", "convenio", "actas", "documentos", "preguntas", "info", "calcula", "descansos", "ganancias", "aparcar", "restricciones", "carga", "sobresale", "conversor", "muelles", "ferry", "testigos", "galibos", "companeros", "mercadillo", "jubilacion", "baja", "nomina", "tapar", "buscar", "ap-comite", "ap-zona-conductores"];
const CASOS = [
  { nombre: "móvil 320 claro", w: 320, h: 640, tema: "light" },
  { nombre: "móvil 412 oscuro", w: 412, h: 860, tema: "dark" },
  { nombre: "móvil 360 letra muy grande", w: 360, h: 740, tema: "light", letra: "muy-grande" },
  { nombre: "PC oscuro", w: 1366, h: 800, tema: "dark" },
];

(async () => {
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const fallos = [];
  for (const c of CASOS) {
    const ctx = await nav.newContext({ viewport: { width: c.w, height: c.h }, colorScheme: c.tema, hasTouch: c.w < 800, serviceWorkers: "block" });
    await ctx.addInitScript(([letra]) => {
      localStorage.setItem("ccoo-aviso-privacidad", "1");
      if (letra) localStorage.setItem("ccoo-lectura", JSON.stringify({ letra }));
    }, [c.letra || ""]);
    await ctx.route("**/lib/supabase.js*", r => r.fulfill({ contentType: "application/javascript", body: MOCK }));
    const p = await ctx.newPage(), errores = [];
    p.on("console", m => { if (m.type() === "error") errores.push(m.text()); });
    p.on("pageerror", e => errores.push(e.message));
    await p.goto(BASE + "index.html", { waitUntil: "load" });
    await p.waitForTimeout(800);
    await p.locator("#bienvenida").click({ timeout: 2000 }).catch(() => {});
    await p.waitForTimeout(1500);
    for (const v of VISTAS) {
      await p.evaluate(h => { location.hash = h; }, v);
      await p.waitForTimeout(250);
      const ancho = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (ancho > 1) fallos.push(`${c.nombre} · #${v}: la página se sale ${ancho} px de lado`);
    }
    // Ventana: entra el foco y se cierra con Escape
    await p.evaluate(() => modal("Prueba", "<p>Hola</p>"));
    await p.waitForTimeout(100);
    const foco = await p.evaluate(() => !!document.activeElement.closest(".modal"));
    await p.keyboard.press("Escape");
    const sigue = await p.locator(".modal-velo").count();
    if (!foco) fallos.push(`${c.nombre}: la ventana no recibe el foco`);
    if (sigue) fallos.push(`${c.nombre}: Escape no cierra la ventana`);
    // Volver a la web al momento no debe recargarlo todo
    const antes = await p.evaluate(() => __LLAMADAS.length);
    await p.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await p.waitForTimeout(300);
    if (await p.evaluate(() => __LLAMADAS.length) !== antes) fallos.push(`${c.nombre}: recarga al volver aunque se cargó hace nada`);
    // Panel: pantalla de entrar
    const pa = await ctx.newPage();
    pa.on("console", m => { if (m.type() === "error") errores.push("panel: " + m.text()); });
    pa.on("pageerror", e => errores.push("panel: " + e.message));
    await pa.goto(BASE + "admin.html", { waitUntil: "load" });
    await pa.waitForTimeout(800);
    // Panel con sesión de prueba: abrir cada página y el editor de cada sección
    const ps = await ctx.newPage();
    ps.on("console", m => { if (m.type() === "error") errores.push("panel con sesión: " + m.text()); });
    ps.on("pageerror", e => errores.push("panel con sesión: " + e.message));
    await ps.addInitScript(() => localStorage.setItem("prueba-sesion", "1"));
    await ps.goto(BASE + "admin.html", { waitUntil: "load" });
    await ps.waitForTimeout(1200);
    if (!(await ps.evaluate(() => !document.getElementById("s-panel").classList.contains("oculto")))) fallos.push(`${c.nombre}: el panel no entra con la sesión de prueba`);
    const paginas = await ps.evaluate(() => Object.keys(PAGINAS));
    for (const k of paginas) {
      await ps.evaluate(k => abrir(k), k); await ps.waitForTimeout(150);
      const ancho = await ps.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (ancho > 1) fallos.push(`${c.nombre} · panel #${k}: la página se sale ${ancho} px de lado`);
    }
    for (const k of await ps.evaluate(() => Object.keys(SECCIONES))) {
      await ps.evaluate(k => { try { abrirEditor(k); } catch (e) { console.error("abrirEditor " + k + ": " + e.message); } }, k);
      await ps.waitForTimeout(120);
      await ps.evaluate(() => { if (window.ED) { ED.sucio = false; return cerrarEditor(); } });
      await ps.waitForTimeout(120);
    }
    // v132: el asistente de actas tapa nombres y datos antes de enviar y los nombres vuelven al acta
    if (c.nombre === CASOS[0].nombre) {
      await ps.evaluate(() => abrirEditor("actas")); await ps.waitForTimeout(200);
      await ps.evaluate(() => { const d = document.querySelector("#notas-ia"); d.closest("details").open = true; d.value = "Asisten el compañero Pérez y Marta Soler. Teléfono 612 345 678, correo juan@gmail.com, DNI 12345678Z. Marta Soler pidió la jornada intensiva."; d.dispatchEvent(new Event("input")); });
      await ps.click("#b-ia"); await ps.waitForSelector("#ia-revision:not([hidden]) [data-ia-enviar]", { timeout: 3000 }).catch(() => fallos.push(`${c.nombre}: asistente: no sale «Esto es lo que se enviará»`));
      await ps.click("[data-ia-enviar]").catch(() => {}); await ps.waitForTimeout(400);
      const r = await ps.evaluate(() => ({ notas: window.__IA?.notas || "", resumen: document.getElementById("f-resumen")?.value || "" }));
      ["Pérez", "612", "juan@", "12345678", "Marta"].forEach(x => { if (r.notas.includes(x)) fallos.push(`${c.nombre}: asistente: «${x}» se envía sin tapar`); });
      if (!/^(Pérez|Marta Soler) pidió/.test(r.resumen)) fallos.push(`${c.nombre}: asistente: el nombre no vuelve al acta (${r.resumen})`);
      await ps.evaluate(() => { ED.sucio = false; return cerrarEditor(); }); await ps.waitForTimeout(150);
    }
    errores.filter(e => !/favicon|ERR_|Failed to load resource/.test(e)).forEach(e => fallos.push(`${c.nombre}: ${e}`));
    await ctx.close();
    console.log("Hecho:", c.nombre);
  }
  await nav.close();
  if (fallos.length) { console.error("\nFALLOS:\n- " + fallos.join("\n- ")); process.exit(1); }
  console.log("\nTodo bien.");
})();
