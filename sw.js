// Service worker: permite instalar la web como app, abrirla sin conexión
// y recibir notificaciones aunque la app esté cerrada.
const VERSION = "247"; // súbelo en cada actualización
const CACHE = "ccoo-v" + VERSION;
const BASE = ["./", "index.html", "logo.png", "icon-192.png", "camion.webp", "billete-100.svg", "billete-onda.svg", "icon-512.png", "badge-96.png", "manifest.json", "fuentes/atkinson-hyperlegible-latin-400-normal.woff2", "fuentes/atkinson-hyperlegible-latin-700-normal.woff2", "fuentes/barlow-condensed-latin-700-normal.woff2", ...["styles.css", "web-pc.css", "web-pc.js", "fuentes.css", "lectura.js", "lib/supabase.js", "config.js", "iconos.js", "render.js", "app.js", "descansos.js", "ganancias.js", "aparcar.js", "ciudades.js", "ciudades.json", "zona-idioma.js", "convenio-girona.js", "finiquito.js", "jubilacion.js", "baja.js", "nomina.js", "nomina-lector.js", "tapar.js", "adr.js", "hora.js", "diccionario.js", "carga.js", "ejes.js", "multas.js", "sobresale.js", "conversor.js", "muelles.js", "ferry.js", "testigos-iconos.js", "testigos.js", "galibos-datos.js", "galibos.js", "mudanza.js", "lib/leaflet.js", "lib/leaflet.css", "lib/jszip.min.js", "carga-3d.js"].map(f => f + "?v=" + VERSION)];
// v242 (sin internet, lo pidió Lorena): archivos que casi nunca cambian (el 3D, el lector de PDF de la nómina y el resto de
// fuentes). Van en una caché aparte (ccoo-lib-…) que no se borra con cada versión: se bajan una vez y solo si faltan.
const LIBS = "ccoo-lib-1";
const FIJOS = ["fuentes/pdf/letra-pdf-regular.ttf", "fuentes/pdf/letra-pdf-bold.ttf", "lib/three/three.module.min.js?v=170", "lib/three/OrbitControls.js?v=170", "lib/three/RoundedBoxGeometry.js?v=170", "lib/pdfjs/pdf.min.mjs", "lib/pdfjs/pdf.worker.min.mjs",
  ...["atkinson-hyperlegible-latin-ext-400", "atkinson-hyperlegible-latin-ext-700", "barlow-condensed-latin-600", "barlow-condensed-latin-ext-600", "barlow-condensed-latin-ext-700", "barlow-latin-400", "barlow-latin-500", "barlow-latin-600", "barlow-latin-700", "barlow-latin-ext-400", "barlow-latin-ext-500", "barlow-latin-ext-600", "barlow-latin-ext-700"].map(f => "fuentes/" + f + "-normal.woff2")];
// v242: en derechoenruta.app (Cloudflare) «index.html» redirige a «/» y «admin.html» a «/admin». El navegador no acepta abrir una
// página guardada que venía de una redirección (sin red salía su pantalla de error al abrir la app instalada, que empieza en
// index.html). Por eso se guarda siempre una copia limpia, sin la marca de redirección.
const limpia = (r) => r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : Promise.resolve(r);
// cache: "reload": se piden a internet, no a la caché normal del navegador (GitHub Pages la guarda 10 minutos y
// se podría quedar con una portada de la versión anterior junto a los archivos de la nueva)
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(BASE.map(u => fetch(new Request(u, { cache: "reload" })).then(r => {
    if (!r.ok) throw new Error("No se ha podido guardar " + u);
    return limpia(r).then(l => c.put(u, l));
  })))).then(() => caches.open(LIBS)).then(c => Promise.all(FIJOS.map(u => c.match(u).then(r => r || c.add(u).catch(() => {}))))));
  self.skipWaiting();
});
// Solo se borran las cachés viejas de ESTA web (ccoo-v…): la web del Comité está en la misma dirección
// (mariancracana77-ssccoo.github.io) y sus cachés (comite-v…) son suyas
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ccoo-v") && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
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
  if (e.request.mode !== "navigate") { e.respondWith(red.catch(copia)); return; }
  // Al abrir la web con poca cobertura, internet puede tardar mucho en contestar: si en 4 segundos no llega, se enseña
  // lo guardado (si lo hay) y la descarga sigue por detrás para dejar la copia al día
  e.waitUntil(red.catch(() => {}));
  const tope = new Promise((_, no) => setTimeout(() => no(new Error("tarda")), 4000));
  e.respondWith(Promise.race([red, tope]).catch(() => copia().then(r => r || red.catch(() => sinCopia(panel)))));
});

// v242: sin internet y sin copia guardada de esa página (p. ej. el panel nunca abierto con red): un aviso claro en vez de
// la pantalla de error del navegador. Sin scripts: solo texto y un enlace a la portada, que sí está guardada.
function sinCopia(panel) {
  const t = panel ? "El panel necesita internet para entrar. Vuelve a probar cuando tengas conexión." : "Esta página necesita internet y no está guardada en el móvil.";
  const html = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión</title>
<body style="margin:0;font-family:system-ui,sans-serif;font-size:1.2rem;line-height:1.5;background:#f5f3ee;color:#15191e;padding:24px 16px">
<h1 style="font-size:1.5rem;color:#ab1012;margin:0 0 12px">Sin conexión</h1><p>${t}</p><p><a href="./" style="color:#ab1012;font-weight:700">Ir a la portada</a> (funciona sin internet).</p></body></html>`;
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
