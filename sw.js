// Service worker: permite instalar la web como app, abrirla sin conexión
// y recibir notificaciones aunque la app esté cerrada.
const VERSION = "273"; // súbelo en cada actualización
const CACHE = "ccoo-v" + VERSION;
// v248 (urgente, lo pidió Lorena: en los móviles no iba sin internet). Antes se guardaba todo de golpe (unos 5,5 MB) y, si
// la primera visita era corta o con poca cobertura, no se guardaba nada y en la siguiente visita se empezaba otra vez de cero.
// Ahora: (1) ESQUELETO: lo justo para abrir la app (portada, estilos, letras principales y los scripts que carga la portada).
// Se instala primero y se puede reanudar: lo que ya se bajó en una visita no se vuelve a bajar en la siguiente.
// (2) RESTO y FIJOS (3D, lector de PDF, mapas, más letras): se bajan después, por detrás, cada vez que se abre con internet,
// y si falta alguno no impide que la app funcione sin conexión.
// En el orden en que hacen falta: la portada, los estilos y los scripts que carga (todos: si falta uno, esa parte no
// funcionaría sin internet), las letras principales y las imágenes que enseña la bienvenida.
const ESQUELETO = ["./", ...["fuentes.css", "styles.css", "social.css", "web-pc.css", "lectura.js", "lib/supabase.js", "iconos.js", "config.js", "render.js", "app.js", "descansos.js", "ganancias.js", "ciudades.js", "aparcar.js", "zona-idioma.js", "convenio-girona.js", "finiquito.js", "adr.js", "hora.js", "nomina-lector.js", "jubilacion.js", "baja.js", "nomina.js", "tapar.js", "diccionario.js", "carga.js", "ejes.js", "multas.js", "sobresale.js", "conversor.js", "registro.js", "registro-copia.js", "pruebas.js", "ruta.js", "auto.js", "muelles.js", "misdocs.js", "ferry.js", "testigos-iconos.js", "testigos.js", "galibos-datos.js", "galibos.js", "companeros.js", "mercadillo.js", "mudanza.js", "web-pc.js"].map(f => f + "?v=" + VERSION),
  "fuentes/atkinson-hyperlegible-latin-400-normal.woff2", "fuentes/atkinson-hyperlegible-latin-700-normal.woff2", "fuentes/barlow-condensed-latin-700-normal.woff2", "manifest.json", "logo.png", "icon-192.png", "camion.webp", "icon-512.png"];
const RESTO = ["billete-100.svg", "billete-onda.svg", "badge-96.png", ...["ciudades.json", "lib/leaflet.js", "lib/leaflet.css", "lib/jszip.min.js", "carga-3d.js"].map(f => f + "?v=" + VERSION)];
// v242: archivos que casi nunca cambian (el 3D, el lector de PDF de la nómina y el resto de fuentes). Van en una caché aparte
// (ccoo-lib-…) que no se borra con cada versión: se bajan una vez y solo si faltan.
const LIBS = "ccoo-lib-1";
const FIJOS = ["fuentes/pdf/letra-pdf-regular.ttf", "fuentes/pdf/letra-pdf-bold.ttf", "lib/three/three.module.min.js?v=170", "lib/three/OrbitControls.js?v=170", "lib/three/RoundedBoxGeometry.js?v=170", "lib/pdfjs/pdf.min.mjs", "lib/pdfjs/pdf.worker.min.mjs",
  ...["atkinson-hyperlegible-latin-ext-400", "atkinson-hyperlegible-latin-ext-700", "barlow-condensed-latin-600", "barlow-condensed-latin-ext-600", "barlow-condensed-latin-ext-700", "barlow-latin-400", "barlow-latin-500", "barlow-latin-600", "barlow-latin-700", "barlow-latin-ext-400", "barlow-latin-ext-500", "barlow-latin-ext-600", "barlow-latin-ext-700"].map(f => "fuentes/" + f + "-normal.woff2")];
// v242: en derechoenruta.app (Cloudflare) «index.html» redirige a «/» y «admin.html» a «/admin». El navegador no acepta abrir una
// página guardada que venía de una redirección (sin red salía su pantalla de error al abrir la app instalada, que empieza en
// index.html). Por eso se guarda siempre una copia limpia, sin la marca de redirección.
const limpia = (r) => r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
// Guarda en la caché «nombre» los archivos de «lista» que aún no estén. La portada y el manifest se piden sin caché
// (cache: "no-store": GitHub Pages los guarda 10 minutos y podría quedarse una portada de la versión anterior). Lo demás
// se toma de lo que el navegador ya bajó al pintar la página, sin volver a gastar datos: lo que lleva ?v=N (único de cada
// versión) sin preguntar siquiera al servidor; lo demás (letras, iconos) preguntando si ha cambiado. Devuelve cuántos faltan todavía.
// Se piden de 6 en 6 y en el orden de la lista (lo más necesario primero): si se piden todos a la vez, con poca cobertura
// no termina ninguno antes de cerrar la app y no se guarda nada.
const guardaFaltan = (nombre, lista) => caches.open(nombre).then(c => {
  let i = 0, fallos = 0;
  const uno = (u) => c.match(u).then(r => r || fetch(new Request(u, { cache: u === "./" || u === "manifest.json" ? "no-store" : u.includes("?v=") ? "force-cache" : "default" })).then(r => {
    if (!r.ok) throw new Error("No se ha podido guardar " + u);
    return limpia(r).then(l => c.put(u, l));
  })).catch(() => { fallos++; });
  const sigue = () => i < lista.length ? uno(lista[i++]).then(sigue) : null;
  return Promise.all([sigue(), sigue(), sigue(), sigue(), sigue(), sigue()]).then(() => fallos);
});
// Lo que no es imprescindible, por detrás. Si ya se está bajando, no se empieza otra vez.
let completando = null;
const completa = () => completando || (completando = Promise.all([guardaFaltan(CACHE, ESQUELETO.concat(RESTO)), guardaFaltan(LIBS, FIJOS)])
  .then(([a, b]) => a + b).finally(() => { completando = null; }));
// Cómo va (para el aviso de «Aa»): lista = se puede abrir sin conexión; faltan = extras aún sin guardar (3D, PDF, mapas…)
const estado = () => Promise.all([caches.open(CACHE), caches.open(LIBS)]).then(([c, l]) => Promise.all([
  Promise.all(ESQUELETO.map(u => c.match(u))), Promise.all(RESTO.map(u => c.match(u))), Promise.all(FIJOS.map(u => l.match(u)))]))
  .then(([e, r, f]) => ({ version: VERSION, lista: e.every(Boolean) && !!self.registration.active, faltan: e.concat(r, f).filter(x => !x).length, total: ESQUELETO.length + RESTO.length + FIJOS.length }));
self.addEventListener("install", e => {
  // Solo el esqueleto: si la visita se corta, lo ya guardado se queda y la próxima vez se sigue desde ahí
  e.waitUntil(guardaFaltan(CACHE, ESQUELETO).then(n => { if (n) throw new Error("Faltan " + n + " archivos del esqueleto"); }));
  self.skipWaiting();
});
// La página pide «completa» cada vez que se abre con internet y «estado» al abrir «Aa»
self.addEventListener("message", e => {
  const d = e.data || {};
  if (d.tipo === "completa") e.waitUntil(completa().catch(() => {}));
  if (d.tipo === "estado") e.waitUntil(estado().then(x => e.source && e.source.postMessage({ tipo: "estado", ...x })).catch(() => {}));
  // v259: cuánto lleva bajado el arranque de esta versión (la página lo enseña mientras se instala una versión nueva)
  if (d.tipo === "progreso") e.waitUntil(caches.open(CACHE).then(c => Promise.all(ESQUELETO.map(u => c.match(u))))
    .then(l => e.source && e.source.postMessage({ tipo: "progreso", version: VERSION, hay: l.filter(Boolean).length, total: ESQUELETO.length })).catch(() => {}));
});
// Solo se borran las cachés viejas de ESTA web (ccoo-v…): la web del Comité está en la misma dirección
// (mariancracana77-ssccoo.github.io) y sus cachés (comite-v…) son suyas
// v248: al activarse (también cuando sustituye a uno viejo de antes de la v242) toma el control de las páginas abiertas al
// momento y se pone a bajar lo que falte por detrás.
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ccoo-v") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()).then(() => { completa().catch(() => {}); })); });
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // los datos van siempre en directo
  const pagina = e.request.mode === "navigate" || url.pathname.endsWith(".html") || url.pathname.endsWith("/");
  // Solo se guarda lo que ha llegado bien (un error no debe sustituir a la copia buena)
  const guarda = (r) => { if (r.ok && r.type === "basic") { const c = r.clone(); limpia(c).then(l => caches.open(CACHE).then(k => k.put(e.request, l))).catch(() => {}); } return r; };
  // Archivos con número de versión (?v=N): no cambian nunca, así que salen del móvil al instante.
  // Cuando hay versión nueva, la página pide otro ?v= y ese sí se descarga.
  if (!pagina && url.searchParams.has("v")) {
    e.respondWith(caches.match(e.request).then(c => c || fetch(e.request).then(guarda)));
    return;
  }
  // Páginas, logo, fuentes…: primero internet (para tener lo último) y, sin conexión, lo guardado
  const red = fetch(pagina ? new Request(e.request, { cache: "no-store" }) : e.request).then(guarda);
  // Sin conexión: los enlaces compartidos llegan con añadidos (?fbclid=…) que no están guardados; se busca sin ellos
  // v242: la portada (con o sin «index.html») sale de la copia de «./»; el panel, de «admin.html» o «/admin»
  const portada = /\/(index\.html)?$/.test(url.pathname), panel = /\/admin(\.html)?$/.test(url.pathname);
  const copia = () => (pagina
    ? (portada ? caches.match("./") : Promise.resolve(null))
      .then(r => r || caches.match(e.request, { ignoreSearch: true }))
      .then(r => r || (portada ? caches.match("index.html") : panel ? caches.match("admin.html", { ignoreSearch: true }).then(x => x || caches.match("admin", { ignoreSearch: true })) : r))
    : caches.match(e.request)).then(r => r && limpia(r));
  // v249: con cobertura que se queda colgada (el móvil cree que hay red pero no contesta nada), las letras, el logo y los
  // iconos esperaban para siempre aunque estuvieran guardados. Si en 3 segundos no llega, se usa lo guardado (si lo hay)
  // y la descarga sigue por detrás para dejar la copia al día.
  if (e.request.mode !== "navigate") {
    e.waitUntil(red.catch(() => {}));
    const tope3 = new Promise((_, no) => setTimeout(() => no(new Error("tarda")), 3000));
    e.respondWith(Promise.race([red, tope3]).catch(() => copia().then(r => r || red)));
    return;
  }
  // Al abrir la web con poca cobertura, internet puede tardar mucho en contestar: si en 4 segundos no llega, se enseña
  // lo guardado (si lo hay) y la descarga sigue por detrás para dejar la copia al día
  e.waitUntil(red.catch(() => {}));
  const tope = new Promise((_, no) => setTimeout(() => no(new Error("tarda")), 4000));
  e.respondWith(Promise.race([red, tope]).catch(() => copia().then(r => r || red.catch(() => sinCopia(panel, portada)))));
});

// v242: sin internet y sin copia guardada de esa página (p. ej. el panel nunca abierto con red): un aviso claro en vez de
// la pantalla de error del navegador. Sin scripts: solo texto y un enlace a la portada, que sí está guardada.
function sinCopia(panel, portada) {
  const t = panel ? "El panel necesita internet para entrar. Vuelve a probar cuando tengas conexión."
    : portada ? "La app todavía no está guardada en este móvil. Ábrela un momento con internet (con cobertura o wifi) y después funcionará también sin conexión."
    : "Esta página necesita internet y no está guardada en el móvil.";
  const html = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión</title>
<body style="margin:0;font-family:system-ui,sans-serif;font-size:1.2rem;line-height:1.5;background:#f5f3ee;color:#15191e;padding:24px 16px">
<h1 style="font-size:1.5rem;color:#ab1012;margin:0 0 12px">Sin conexión</h1><p>${t}</p><p>${portada ? '<a href="./" style="color:#ab1012;font-weight:700">Volver a probar</a>' : '<a href="./" style="color:#ab1012;font-weight:700">Ir a la portada</a> (funciona sin internet).'}</p></body></html>`;
  return new Response(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

// Notificación recibida
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data.json(); } catch (_) { d = { titulo: "Sección Sindical CCOO", cuerpo: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titulo || "Sección Sindical CCOO", {
    body: d.cuerpo || "", icon: "icon-192.png", badge: "badge-96.png", tag: d.etiqueta || undefined,
    data: { url: d.url || "./" }, vibrate: [120, 60, 120],
  }));
});
// Al tocar la notificación: abre la web en la sección correspondiente
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const destino = e.notification.data && e.notification.data.url || "./";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    for (const w of ws) if (w.url.startsWith(self.registration.scope)) { w.navigate(destino); return w.focus(); }
    return clients.openWindow(destino);
  }));
});
