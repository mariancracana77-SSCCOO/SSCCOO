// v261 (petición n.º 94): «Mis descansos» por día y semana en lista. Comprueba sobre todo que NADIE pierde lo guardado:
// datos con el formato de siempre (y uno muy antiguo, sin «jornadas»), copia exacta antes de nada, y que al usar las vistas
// nuevas lo de antes sigue igual. BASE=http://localhost:8765/ NODE_PATH=$(npm root -g) node pruebas/descansos-dia-v261.cjs
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const BASE = process.env.BASE || "http://localhost:8765/";
const MOCK = fs.readFileSync(path.join(__dirname, "mock-supabase.js"), "utf8");
const H = 3600000;

(async () => {
  const nav = await chromium.launch();
  const fallos = [], ok = (c, t) => { if (!c) fallos.push(t); };
  // Fechas: a las 8:00 de hace 6, 5 y 4 días (la última sin nada después: «falta el descanso»), y un semanal hace 9 días
  const d = (n, h, m = 0) => { const x = new Date(); x.setDate(x.getDate() - n); x.setHours(h, m, 0, 0); return x.getTime(); };
  const VIEJO = {
    lista: [{ id: "s1", ini: d(10, 18), fin: d(8, 18), casa: true, cabina: false }, { id: "c1", tipo: "comp", fin: d(8, 18), horas: 3 }],
    jornadas: [
      { id: "j1", ini: d(6, 8), fin: d(6, 17, 30), doble: false, partido: false, ferry: false },
      { id: "j2", ini: d(5, 6), fin: d(5, 18) - 15000, doble: false, partido: false, ferry: false },
      { id: "j0", ini: d(13, 6), fin: d(12, 10), doble: true, partido: false, ferry: false },
      { id: "j3", ini: d(4, 8), fin: d(4, 16), doble: false, partido: false, ferry: false },
    ],
    hoy: null, internacional: true, doble: false, avisos: false, filtro: "jornadas", tab: "lista", apunte: "jornada",
    ver: { semanal: true, diario: true }, aviso: { semanal: [12, 2], diario: 1 }, otro_dato_que_no_conozco: { x: 1 },
  };
  const MUY_VIEJO = { lista: [{ id: "s9", ini: d(20, 18), fin: d(18, 18), casa: false }], hoy: null };

  for (const [nombre, datos, w, tema] of [["normal 360 claro", VIEJO, 360, "light"], ["muy viejo 412 oscuro", MUY_VIEJO, 412, "dark"], ["normal PC", VIEJO, 1280, "light"]]) {
    const crudo = JSON.stringify(datos);
    const ctx = await nav.newContext({ viewport: { width: w, height: 800 }, colorScheme: tema, serviceWorkers: "block" });
    await ctx.addInitScript(([c]) => { if (!sessionStorage.getItem("sembrado")) { sessionStorage.setItem("sembrado", "1"); localStorage.setItem("ccoo-aviso-privacidad", "1"); localStorage.setItem("ccoo-descansos", c); } }, [crudo]);
    await ctx.route("**/lib/supabase.js*", r => r.fulfill({ contentType: "application/javascript", body: MOCK }));
    const p = await ctx.newPage(), errores = [];
    p.on("console", m => { if (m.type() === "error") errores.push(m.text()); });
    p.on("pageerror", e => errores.push(e.message));
    await p.goto(BASE + "index.html#descansos", { waitUntil: "load" });
    await p.waitForTimeout(1500);
    await p.locator("#bienvenida").click({ timeout: 1000 }).catch(() => {});
    const lee = () => p.evaluate(() => JSON.parse(localStorage.getItem("ccoo-descansos")));
    ok(await p.evaluate(() => localStorage.getItem("ccoo-descansos-antes-por-dia")) === crudo, `${nombre}: la copia exacta de antes no está o no es igual`);
    await p.locator('#v-descansos [data-tab="lista"]').click();
    await p.waitForTimeout(300);
    ok(await p.locator('[data-vista-desc="dia"][aria-pressed="true"]').count() === 1, `${nombre}: no sale primero «Por día»`);
    ok(await p.locator(".dsd-tira .dsd-d").count() === 7, `${nombre}: la tira no tiene 7 días`);
    // Lo guardado sigue igual (lista y jornadas, y el dato desconocido)
    let g = await lee();
    ok(JSON.stringify(g.lista) === JSON.stringify(datos.lista), `${nombre}: ha cambiado la lista de descansos semanales`);
    ok(JSON.stringify(g.jornadas || []) === JSON.stringify(datos.jornadas || []), `${nombre}: han cambiado las jornadas`);
    if (datos.otro_dato_que_no_conozco) ok(JSON.stringify(g.otro_dato_que_no_conozco) === JSON.stringify(datos.otro_dato_que_no_conozco), `${nombre}: se ha perdido un dato que no conoce`);
    // Ir a cada día de los últimos 7 sin errores; semana en lista y «Todo lo apuntado»
    for (let n = 0; n < 7; n++) {
      const t = await p.evaluate((n) => { const x = new Date(); x.setDate(x.getDate() - n); x.setHours(0, 0, 0, 0); return x.getTime(); }, n);
      if (!(await p.locator(`[data-dia-desc="${t}"]`).count())) await p.locator('[data-sem-mueve="-7"]').click();
      await p.locator(`[data-dia-desc="${t}"]`).click(); await p.waitForTimeout(80);
      const ancho = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ok(ancho <= 1, `${nombre}: día -${n}, la página se sale ${ancho} px`);
    }
    await p.locator('[data-vista-desc="semana"]').click(); await p.waitForTimeout(100);
    ok(await p.locator(".dsd-lista .dsd-fila").count() === 7, `${nombre}: «Semana en lista» no tiene 7 filas`);
    await p.locator('[data-vista-desc="todo"]').click(); await p.waitForTimeout(100);
    ok(await p.locator("#desc-lista").isVisible() && await p.locator("#desc-dia").isHidden(), `${nombre}: «Todo lo apuntado» no enseña la lista de antes`);
    await p.locator('[data-vista-desc="dia"]').click(); await p.waitForTimeout(100);

    if (datos === VIEJO) {
      const ir = async (n) => { const t = await p.evaluate((n) => { const x = new Date(); x.setDate(x.getDate() - n); x.setHours(0, 0, 0, 0); return x.getTime(); }, n);
        for (let i = 0; i < 3 && !(await p.locator(`[data-dia-desc="${t}"]`).count()); i++) {
          const primero = +(await p.locator("[data-dia-desc]").first().getAttribute("data-dia-desc"));
          await p.locator(`[data-sem-mueve="${t < primero ? -7 : 7}"]`).click(); }
        await p.locator(`[data-dia-desc="${t}"]`).click(); await p.waitForTimeout(100); };
      // Día de j1: 9 h 30 y descanso después 12 h 30 (normal)
      await ir(6);
      const txt = await p.locator(".dsd-det").innerText();
      ok(/9 h 30/.test(txt) && /12 h 30/.test(txt), `${nombre}: el día de j1 no enseña 9 h 30 y 12 h 30 (${txt.replace(/\s+/g, " ").slice(0, 160)})`);
      // j2 dura 11 h 59 min 45 s: tiene que salir «12 h», nunca «11 h 60»
      await ir(5);
      const t2 = await p.locator(".dsd-det").innerText();
      ok(/\b12 h\b/.test(t2) && !/ 60\b/.test(t2), `${nombre}: j2 no sale como 12 h (${t2.replace(/\s+/g, " ").slice(0, 80)})`);
      // j0, doble tripulación de 28 h: editar y guardar sin tocar nada no la recorta
      await ir(13);
      await p.locator('[data-dsd-edita="j0"]').click(); await p.click("#dsd-guarda"); await p.waitForTimeout(80);
      g = await lee();
      const j0 = g.jornadas.find(j => j.id === "j0");
      ok(j0.fin - j0.ini === 28 * H, `${nombre}: editar la jornada de 28 h la ha cambiado a ${(j0.fin - j0.ini) / H} h`);
      ok(JSON.stringify(g.jornadas) === JSON.stringify(datos.jornadas), `${nombre}: guardar sin tocar nada ha cambiado las jornadas`);
      // j1 (8:00 → 17:30): cambiar la salida a 05:00 da 21 h, nunca una salida dos días después
      await ir(6);
      await p.locator('[data-dsd-edita="j1"]').click(); await p.fill("#dsd-fin", "05:00"); await p.click("#dsd-guarda"); await p.waitForTimeout(80);
      let j1 = (await lee()).jornadas.find(j => j.id === "j1");
      ok(j1.fin - j1.ini === 21 * H, `${nombre}: salida 05:00 da ${(j1.fin - j1.ini) / H} h`);
      await p.locator('[data-dsd-edita="j1"]').click(); await p.fill("#dsd-fin", "17:30"); await p.click("#dsd-guarda"); await p.waitForTimeout(80);
      j1 = (await lee()).jornadas.find(j => j.id === "j1");
      ok(JSON.stringify(j1) === JSON.stringify(datos.jornadas.find(j => j.id === "j1")), `${nombre}: j1 no ha vuelto a como estaba`);
      // Día de j3: falta el descanso → apuntar 11 h a mano
      await ir(4);
      ok(/Falta apuntar el descanso/.test(await p.locator(".dsd-det").innerText()), `${nombre}: j3 no dice «Falta apuntar el descanso»`);
      await p.fill("#dsd-rapido-h", "abc"); await p.click("#dsd-rapido");
      ok(/Escribe las horas/.test(await p.locator("#dsd-msg").innerText()), `${nombre}: no avisa de horas mal escritas`);
      await p.fill("#dsd-rapido-h", "11,5"); await p.click("#dsd-rapido"); await p.waitForTimeout(100);
      g = await lee();
      ok(g.jornadas.find(j => j.id === "j3").desc_h === 11.5, `${nombre}: no se ha guardado desc_h 11,5 en j3`);
      ok(JSON.stringify(g.jornadas.filter(j => j.id !== "j3")) === JSON.stringify(datos.jornadas.filter(j => j.id !== "j3")), `${nombre}: al apuntar el descanso han cambiado otras jornadas`);
      ok(/11 h 30/.test(await p.locator(".dsd-det").innerText()), `${nombre}: no enseña el descanso apuntado a mano`);
      // Día vacío (hace 3 días): apuntar 22:00 → 06:00 (acaba al día siguiente)
      await ir(3);
      await p.fill("#dsd-ini", "22:00"); await p.fill("#dsd-fin", "06:00"); await p.click("#dsd-guarda"); await p.waitForTimeout(100);
      g = await lee();
      const nueva = g.jornadas.find(j => !["j0", "j1", "j2", "j3"].includes(j.id));
      ok(nueva && nueva.fin - nueva.ini === 8 * H && !("desc_h" in nueva), `${nombre}: la jornada nueva de noche no está bien (${JSON.stringify(nueva)})`);
      // j3 ya tiene jornada después: manda la siguiente, no las horas a mano
      await ir(4);
      ok(!/a mano/.test(await p.locator(".dsd-det").innerText()), `${nombre}: con jornada después sigue usando el descanso a mano`);
      // Borrar con pregunta en la página: Cancelar no borra; «Sí, borrarla» borra solo esa
      await ir(3);
      await p.locator("[data-dsd-borra]").first().click(); await p.locator("[data-dsd-cancela]").click(); await p.waitForTimeout(80);
      ok((await lee()).jornadas.length === 5, `${nombre}: Cancelar ha borrado`);
      await p.locator("[data-dsd-borra]").first().click(); await p.click("#dsd-borra-si"); await p.waitForTimeout(80);
      g = await lee();
      ok(g.jornadas.length === 4 && JSON.stringify(g.lista) === JSON.stringify(datos.lista), `${nombre}: borrar ha quitado algo más`);
      // La copia exacta sigue siendo la de antes (no se pisa)
      ok(await p.evaluate(() => localStorage.getItem("ccoo-descansos-antes-por-dia")) === crudo, `${nombre}: la copia de antes se ha pisado`);
      // Recargar: todo sigue
      await p.reload({ waitUntil: "load" }); await p.waitForTimeout(800);
      ok((await lee()).jornadas.find(j => j.id === "j3").desc_h === 11.5, `${nombre}: tras recargar se ha perdido desc_h`);
    }
    ok(!errores.length, `${nombre}: errores: ${errores.join(" | ")}`);
    await ctx.close();
  }
  await nav.close();
  if (fallos.length) { console.log("FALLOS:\n- " + fallos.join("\n- ")); process.exit(1); }
  console.log("descansos-dia-v261: todo bien");
})();
