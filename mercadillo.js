// Mercadillo de compañeros (Zona Conductores, petición 76 del panel / ficha 88, v251; permiso de Lorena del 1/12/2026).
// Módulo separable: este archivo, su sección #v-mercadillo de index.html, social.css, las funciones mercadillo_* y el
// bucket «mercadillo» de Supabase (herramientas/sql/companeros-mercadillo.sql). Traducción: ZonaIdioma, grupo «mercadillo».
// Privacidad y permisos (lo pidió Lorena): el teléfono NO se enseña; el botón «Contactar por WhatsApp» lo pide al
// servidor solo al pulsarlo y abre WhatsApp. Consentimiento al publicar. Fotos reducidas en el móvil a 1280 px en JPEG
// con un lienzo (así se quitan los datos EXIF, también la ubicación). Solo el móvil que publica puede cerrar o borrar lo
// suyo (token en «ccoo-mercadillo», sin cuentas). Caduca a los 30 días. Topes por móvil (al día y a la vez) que elige el padre
// en el panel (v257; 3 y 10 al empezar; sin límite si quiere); con la sesión del panel no hay tope. Los borrados no cuentan.
// «Denunciar anuncio»: con 3 denuncias se oculta solo; el padre modera en el panel («Mercadillo de compañeros»).
(function () {
  const $ = (i) => document.getElementById(i);
  /* textos */
  const TIPOS = [["vendo", "Vendo"], ["regalo", "Regalo"], ["cambio", "Cambio"], ["busco", "Busco"]];
  const MOTIVOS = [["engaño", "Parece un engaño"], ["prohibido", "Es algo prohibido o peligroso"], ["ofensivo", "Es ofensivo"], ["datos", "Tiene datos de otra persona"], ["otro", "Otra cosa"]];
  const ERRORES = {
    titulo: "El título tiene que tener entre 3 y 80 letras.",
    texto: "La explicación puede tener como mucho 600 letras.",
    lugar: "El sitio puede tener como mucho 60 letras.",
    datos: "No pongas teléfonos ni correos en el texto: el WhatsApp va en su casilla y no se enseña.",
    telefono: "Escribe tu número de WhatsApp con el prefijo del país, por ejemplo +34 600 000 000.",
    precio: "El precio no es correcto.",
    fotos: "Las fotos no se han podido subir. Prueba otra vez.",
    tope_movil: "Desde este móvil ya has puesto {n} anuncios hoy. Mañana puedes poner más. Si borras uno, recuperas ese hueco.",
    tope_activos: "Ya tienes {n} anuncios puestos. Cierra o borra alguno para poner otro.",
    tope: "Hoy hay demasiados anuncios. Prueba mañana.",
    no_hay: "Este anuncio ya no está.",
    no_es_tuyo: "Este anuncio no es de este móvil.",
    red: "No hay conexión. Prueba otra vez.",
  };
  /* fin textos */
  if (!$("v-mercadillo")) { window.MercadilloCuentas = { TIPOS, MOTIVOS, ERRORES }; return; }
  const Z = typeof ZonaIdioma === "function" ? ZonaIdioma("mercadillo", "v-mercadillo", () => pinta()) : { T: (x) => x };
  const T = Z.T, KEY = "ccoo-mercadillo";
  let g = {};
  try { g = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { g = {}; }
  const guarda = () => { try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) { /* sin almacenamiento */ } };
  const token = () => {
    if (!/^[a-f0-9]{48}$/.test(g.token || "")) { const b = new Uint8Array(24); crypto.getRandomValues(b); g.token = [...b].map(x => x.toString(16).padStart(2, "0")).join(""); guarda(); }
    return g.token;
  };
  const hex = (n) => { const b = new Uint8Array(n); crypto.getRandomValues(b); return [...b].map(x => x.toString(16).padStart(2, "0")).join(""); };
  const urlFoto = (r) => sb.storage.from("mercadillo").getPublicUrl(r).data.publicUrl;
  const precioTxt = (p) => Number(p) === 0 ? T("Gratis") : Number(p).toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " €";
  const hace = (f) => { const d = Math.floor((Date.now() - new Date(f)) / 864e5); return d < 1 ? T("hoy") : d === 1 ? T("ayer") : T("hace {n} días", { n: d }); };

  let abierto = null, vuelveA = null, editando = null;
  let anuncios = [], mios = new Map(), filtro = "", busca = "", cargando = true, fallo = false, fotos = [];

  function msg(t, mal) { const m = (abierto && abierto.querySelector(".mer-ab-msg")) || $("mer-msg"); m.textContent = t || ""; m.hidden = !t; m.classList.toggle("zc-error", !!mal); m.classList.toggle("zc-ok", !mal); if (t) m.scrollIntoView({ block: "nearest" }); }

  async function carga() {
    cargando = true; fallo = false; pinta();
    try {
      const [a, b] = await Promise.all([sb.rpc("mercadillo_lista"), g.token ? sb.rpc("mercadillo_mios", { p_token: g.token }) : Promise.resolve({ data: [] })]);
      if (a.error) throw a.error;
      anuncios = Array.isArray(a.data) ? a.data : [];
      mios = new Map((Array.isArray(b.data) ? b.data : []).map(x => [x.id, x.estado]));
    } catch (e) { fallo = true; }
    cargando = false; pinta(); cupo();
    if (pendiente && !fallo) abrePendiente();
  }

  // v255 (lo pidió el padre, por Lorena): sin foto no se pone ningún dibujo, y cada anuncio se abre en grande
  // (fotos enteras, que se pasan con el dedo, y todo el texto) al tocarlo.
  function botones(x) {
    const mio = mios.has(x.id);
    return `<div class="mer-botones">
          ${x.whatsapp ? `<button type="button" class="btn zc-btn mer-wa" data-wa="${+x.id}"><svg class="icono p" aria-hidden="true"><use href="#i-whatsapp"/></svg>${esc(T("Contactar por WhatsApp"))}</button>` : ""}
          ${mio ? `${mios.get(x.id) === "activo" ? `<button type="button" class="btn sec" data-editar="${+x.id}">${esc(T("Editar mi anuncio"))}</button>` : ""}<button type="button" class="btn sec" data-cerrar="${+x.id}">${esc(T(x.tipo === "vendo" ? "Ya está vendido" : "Ya no lo necesito"))}</button><button type="button" class="btn sec" data-borrar="${+x.id}">${esc(T("Borrar mi anuncio"))}</button>` : `<button type="button" class="mer-denuncia" data-denuncia="${+x.id}">${esc(T("Denunciar anuncio"))}</button>`}
        </div>
        <div class="mer-pregunta" data-preg="${+x.id}" hidden></div>`;
  }
  function datos(x, largo) {
    const tipo = (TIPOS.find(t => t[0] === x.tipo) || [, ""])[1];
    return `<span class="mer-tipo ${esc(x.tipo)}">${esc(T(tipo))}</span>
        ${largo ? `<h2 id="mer-ab-tit" translate="no">${esc(x.titulo)}</h2>` : `<h3 translate="no"><button type="button" class="mer-abre" data-abre="${+x.id}">${esc(x.titulo)}</button></h3>`}
        ${x.tipo === "vendo" && x.precio != null ? `<p class="mer-precio">${esc(precioTxt(x.precio))}</p>` : ""}
        ${x.texto ? `<p class="mer-texto${largo ? "" : " corto"}" translate="no">${esc(x.texto)}</p>` : ""}
        <p class="mer-donde">${x.lugar ? `<span translate="no">${esc(x.lugar)}</span> · ` : ""}${esc(hace(x.creado))}</p>`;
  }
  function tarjeta(x) {
    const fs = x.fotos || [];
    return `<article class="panel mer-item" data-id="${+x.id}">
      ${fs.length ? `<button type="button" class="mer-foto" data-abre="${+x.id}" aria-label="${esc(T("Ver el anuncio entero"))}"><img src="${esc(urlFoto(fs[0]))}" alt="" loading="lazy">${fs.length > 1 ? `<span class="mer-nfotos">${esc(T("{n} fotos", { n: fs.length }))}</span>` : ""}</button>` : ""}
      <div class="mer-cuerpo">
        ${datos(x, false)}
        <button type="button" class="mer-ver" data-abre="${+x.id}">${esc(T("Ver el anuncio entero"))}</button>
        ${botones(x)}
      </div>
    </article>`;
  }

  // ---------- Anuncio abierto en grande ----------
  // v258 (lo pidió el padre, por Lorena): compartir el anuncio por WhatsApp. Sin teléfono ni datos del que lo pone:
  // título, tipo, precio, sitio y el enlace que abre ese anuncio en la web (#anuncio-<id>).
  function textoAnuncio(x) {
    const tipo = (TIPOS.find(t => t[0] === x.tipo) || [, ""])[1];
    const lin = [`*${T("Mercadillo de compañeros")}*`, "", `*${String(x.titulo || "").trim()}*`, T(tipo)];
    if (x.tipo === "vendo" && x.precio != null) lin.push(precioTxt(x.precio));
    if (x.lugar) lin.push(x.lugar);
    lin.push("", T("Míralo aquí:") + " " + WEB_URL + "#anuncio-" + (+x.id));
    return lin.join("\n");
  }
  function abre(id) {
    const x = anuncios.find(a => a.id === id); if (!x) return;
    cierra(true);
    const fs = x.fotos || [];
    const c = document.createElement("div");
    c.className = "mer-abierto"; c.setAttribute("role", "dialog"); c.setAttribute("aria-modal", "true"); c.setAttribute("aria-labelledby", "mer-ab-tit");
    c.innerHTML = `<div class="mer-ab-barra"><button type="button" class="btn sec mer-ab-cierra" data-cierra="1"><svg class="icono p" aria-hidden="true"><use href="#i-cerrar"/></svg>${esc(T("Cerrar"))}</button></div>
      <div class="mer-ab-cont">
        <div class="mer-ab-msg zc-ok" role="status" hidden></div>
        ${fs.length ? `<div class="mer-ab-fotos" tabindex="0" aria-label="${esc(T("Fotos del anuncio"))}">${fs.map((r, i) => `<figure><img src="${esc(urlFoto(r))}" alt="${esc(T("Foto {n} de {t}", { n: i + 1, t: fs.length }))}">${fs.length > 1 ? `<figcaption>${esc(T("Foto {n} de {t}", { n: i + 1, t: fs.length }))}</figcaption>` : ""}</figure>`).join("")}</div>
        ${fs.length > 1 ? `<div class="mer-ab-pasa"><button type="button" class="btn sec" data-foto="-1" aria-label="${esc(T("Foto anterior"))}"><svg class="icono p" aria-hidden="true"><use href="#i-izq"/></svg></button><p class="mer-ab-pista">${esc(T("Pasa el dedo de lado o usa las flechas para ver las otras fotos."))}</p><button type="button" class="btn sec" data-foto="1" aria-label="${esc(T("Foto siguiente"))}"><svg class="icono p" aria-hidden="true"><use href="#i-der"/></svg></button></div>` : ""}` : ""}
        <div class="mer-cuerpo">${datos(x, true)}${botones(x)}
          <a class="btn sec mer-compartir" href="${esc(enlaceWhatsApp(textoAnuncio(x)))}" target="_blank" rel="noopener"><svg class="icono p" aria-hidden="true"><use href="#i-whatsapp"/></svg>${esc(T("Compartir por WhatsApp"))}</a></div>
      </div>`;
    c.addEventListener("click", acciones);
    document.body.appendChild(c); document.body.classList.add("mer-abierto-on");
    abierto = c; vuelveA = document.activeElement;
    try { history.pushState({ merAbierto: id }, ""); } catch (e) { /* sin historial */ }
    c.querySelector("[data-cierra]").focus();
  }
  function cierra(sinVolver) {
    if (!abierto) return;
    abierto.remove(); abierto = null; document.body.classList.remove("mer-abierto-on");
    if (!sinVolver && history.state && history.state.merAbierto) { try { history.back(); } catch (e) { /* */ } }
    if (vuelveA && document.contains(vuelveA)) vuelveA.focus();
    vuelveA = null;
  }
  addEventListener("popstate", () => { if (abierto) { abierto.remove(); abierto = null; document.body.classList.remove("mer-abierto-on"); } });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && abierto) cierra(); });
  addEventListener("hashchange", () => { if (abierto && location.hash !== "#mercadillo") cierra(true); });

  function pinta() {
    $("mer-chips").innerHTML = [["", "Todo"], ...TIPOS].map(([k, n]) => `<button type="button" class="zc-chip${filtro === k ? " activa" : ""}" data-f="${k}" aria-pressed="${filtro === k}">${esc(T(n))}</button>`).join("");
    if (cargando) { $("mer-lista").innerHTML = `<p class="zc-pista">${esc(T("Cargando anuncios…"))}</p>`; return; }
    if (fallo) { $("mer-lista").innerHTML = `<p class="zc-error">${esc(T("No se han podido cargar los anuncios. Comprueba que tienes internet."))}</p><button type="button" class="btn sec" id="mer-reintenta">${esc(T("Reintentar"))}</button>`; return; }
    const q = busca.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const l = anuncios.filter(x => (!filtro || x.tipo === filtro) && (!q || (x.titulo + " " + (x.texto || "") + " " + (x.lugar || "")).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q)));
    $("mer-lista").innerHTML = l.length ? `<div class="mer-grid">${l.map(tarjeta).join("")}</div>`
      : `<p class="zc-pista">${esc(anuncios.length ? T("No hay anuncios con eso.") : T("Todavía no hay ningún anuncio. Pon tú el primero."))}</p>`;
  }

  // ---------- Poner un anuncio ----------
  // v257: cuántos anuncios puede poner todavía este móvil (lo elige el padre en el panel)
  async function cupo() {
    const c = $("mer-cupo"); if (!c) return;
    try {
      const { data, error } = await sb.rpc("mercadillo_cupo", { p_token: token() });
      if (error || !data) throw error || 0;
      if (data.admin) { c.textContent = T("Tienes abierta la sesión del panel: puedes poner todos los anuncios que quieras."); c.hidden = false; return; }
      const partes = [];
      if (data.tope_dia == null) partes.push(T("Puedes poner todos los anuncios que quieras."));
      else { const q = Math.max(0, data.tope_dia - data.hoy); partes.push(T(q === 1 ? "Hoy puedes poner 1 anuncio más (como mucho {t} al día)." : "Hoy puedes poner {q} anuncios más (como mucho {t} al día).", { q, t: data.tope_dia })); }
      if (data.tope_activos != null) partes.push(T("Puedes tener {t} anuncios puestos a la vez; ahora tienes {a}.", { t: data.tope_activos, a: data.activos }));
      partes.push(T("Si te equivocas y borras un anuncio, recuperas ese hueco."));
      c.textContent = partes.join(" "); c.hidden = false;
    } catch (e) { c.hidden = true; }
  }
  // v260 (lo pidió el padre, por Lorena: «Si es tuyo»): editar un anuncio propio con el mismo formulario
  function modoEditar(x) {
    editando = x ? x.id : null;
    $("mer-form-tit").textContent = T(x ? "Editar mi anuncio" : "Poner un anuncio");
    $("mer-publica").textContent = T(x ? "Guardar los cambios" : "Publicar el anuncio");
    $("mer-tel").placeholder = x ? T("Déjalo vacío para no cambiarlo") : "+34 600 000 000";
    fotos.forEach(f => { if (!f.ruta) URL.revokeObjectURL(f.url); }); fotos = [];
    if (x) {
      $("mer-tipo").value = x.tipo; $("mer-titulo").value = x.titulo || ""; $("mer-texto").value = x.texto || "";
      $("mer-precio").value = x.precio != null ? String(x.precio).replace(".", ",") : ""; $("mer-lugar").value = x.lugar || ""; $("mer-tel").value = "";
      fotos = (x.fotos || []).map(r => ({ ruta: r, url: urlFoto(r) }));
    }
    pintaFotos();
  }
  function abreForm(si) {
    if (!si && editando) { $("mer-form").reset(); modoEditar(null); }
    $("mer-form").hidden = !si; $("mer-nuevo").hidden = si;
    if (si) { $("mer-precio-caja").hidden = $("mer-tipo").value !== "vendo"; $("mer-titulo").focus(); }
  }
  // Foto a JPEG de 1280 px como mucho: el lienzo no copia los datos EXIF (fecha, móvil, ubicación)
  function reduce(file) {
    return new Promise((ok, mal) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight));
        const c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        let q = 0.82; const sale = () => c.toBlob((b) => { if (!b) { mal(new Error("foto")); return; } if (b.size > 950000 && q > 0.45) { q -= 0.12; sale(); } else ok(b); }, "image/jpeg", q);
        sale();
      };
      im.onerror = () => { URL.revokeObjectURL(url); mal(new Error("foto")); };
      im.src = url;
    });
  }
  function pintaFotos() {
    $("mer-fotos-ver").innerHTML = fotos.map((f, i) => `<span class="mer-mini"><img src="${esc(f.url)}" alt=""><button type="button" data-quita="${i}" aria-label="${esc(T("Quitar esta foto"))}"><svg class="icono p" aria-hidden="true"><use href="#i-cerrar"/></svg></button></span>`).join("");
    $("mer-foto-btn").hidden = fotos.length >= 3;
  }
  $("mer-foto-in").addEventListener("change", async (e) => {
    for (const file of [...e.target.files].slice(0, 3 - fotos.length)) {
      try { const b = await reduce(file); fotos.push({ blob: b, url: URL.createObjectURL(b) }); } catch (er) { msg(T("Esa foto no se puede usar. Prueba con otra."), true); }
    }
    e.target.value = ""; pintaFotos();
  });
  $("mer-fotos-ver").addEventListener("click", (e) => { const b = e.target.closest("[data-quita]"); if (!b) return; const i = +b.dataset.quita; if (!fotos[i].ruta) URL.revokeObjectURL(fotos[i].url); fotos.splice(i, 1); pintaFotos(); });
  $("mer-tipo").addEventListener("change", () => { $("mer-precio-caja").hidden = $("mer-tipo").value !== "vendo"; });
  $("mer-nuevo").addEventListener("click", () => abreForm(true));
  $("mer-cancela").addEventListener("click", () => abreForm(false));
  $("mer-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const b = $("mer-publica");
    if (!$("mer-acepto").checked) { msg(T("Para publicar tienes que marcar que lo has leído y aceptas."), true); $("mer-acepto").focus(); return; }
    const tel = $("mer-tel").value.replace(/[\s().-]/g, "");
    if (!(editando && tel === "") && !/^\+?[0-9]{8,15}$/.test(tel)) { msg(T(ERRORES.telefono), true); $("mer-tel").focus(); return; }
    const pr = $("mer-precio").value.trim().replace(/\./g, "").replace(",", ".");
    b.disabled = true; msg(T(editando ? "Guardando…" : "Publicando…"));
    try {
      const rutas = [];
      for (const f of fotos) {
        if (f.ruta) { rutas.push(f.ruta); continue; } // foto que ya tenía el anuncio
        const r = "a/" + hex(16) + ".jpg";
        const { error } = await sb.storage.from("mercadillo").upload(r, f.blob, { contentType: "image/jpeg", upsert: false });
        if (error) { msg(T(ERRORES.fotos), true); b.disabled = false; return; }
        rutas.push(r);
      }
      if (editando) {
        const { data, error } = await sb.rpc("mercadillo_editar", { p_id: editando, p_token: token(), p_tipo: $("mer-tipo").value, p_titulo: $("mer-titulo").value, p_texto: $("mer-texto").value, p_precio: pr === "" ? null : Number(pr), p_lugar: $("mer-lugar").value, p_telefono: tel, p_fotos: rutas });
        if (error) throw error;
        if (data?.error) { msg(T(ERRORES[data.error] || "No se ha podido guardar."), true); b.disabled = false; return; }
        $("mer-form").reset(); modoEditar(null); abreForm(false);
        msg(T("Cambios guardados."));
        await carga(); b.disabled = false; return;
      }
      const { data, error } = await sb.rpc("mercadillo_publicar", { p_token: token(), p_tipo: $("mer-tipo").value, p_titulo: $("mer-titulo").value, p_texto: $("mer-texto").value, p_precio: pr === "" ? null : Number(pr), p_lugar: $("mer-lugar").value, p_telefono: tel, p_fotos: rutas });
      if (error) throw error;
      if (data?.error) { msg(T(ERRORES[data.error] || "No se ha podido publicar.", { n: data.tope }), true); b.disabled = false; cupo(); return; }
      $("mer-form").reset(); fotos.forEach(f => URL.revokeObjectURL(f.url)); fotos = []; pintaFotos(); abreForm(false);
      msg(T("Anuncio publicado. Se quita solo a los 30 días."));
      await carga();
    } catch (er) { msg(T(ERRORES.red), true); }
    b.disabled = false;
  });

  // ---------- Botones de cada anuncio ----------
  function pregunta(id, html) { const p = (abierto || $("mer-lista")).querySelector(`[data-preg="${id}"]`); if (!p) return; p.innerHTML = html; p.hidden = !html; if (html) p.querySelector("button, select")?.focus(); }
  async function acciones(e) {
    const t = e.target.closest("button");
    if (!t) { const card = e.target.closest(".mer-item"); if (card && !e.target.closest("a, .mer-pregunta") && !getSelection().toString()) abre(+card.dataset.id); return; }
    if (t.dataset.cierra) { cierra(); return; }
    if (t.dataset.foto) { const f = abierto && abierto.querySelector(".mer-ab-fotos"); if (f) f.scrollBy({ left: +t.dataset.foto * f.clientWidth, behavior: "smooth" }); return; }
    if (t.dataset.abre) { abre(+t.dataset.abre); return; }
    if (t.id === "mer-reintenta") { carga(); return; }
    if (t.dataset.wa) {
      t.disabled = true;
      try {
        const { data, error } = await sb.rpc("mercadillo_contacto", { p_id: +t.dataset.wa });
        if (error) throw error;
        if (data?.error) msg(T(ERRORES[data.error] || ERRORES.red), true);
        else location.href = "https://wa.me/" + String(data.telefono).replace(/\D/g, "") + "?text=" + encodeURIComponent(T("Hola, te escribo por tu anuncio del mercadillo de compañeros."));
      } catch (er) { msg(T(ERRORES.red), true); }
      t.disabled = false; return;
    }
    if (t.dataset.editar) {
      const x = anuncios.find(a => a.id === +t.dataset.editar); if (!x) return;
      cierra(); modoEditar(x); abreForm(true); $("mer-form").scrollIntoView({ block: "start" });
      return;
    }
    if (t.dataset.denuncia) {
      const id = +t.dataset.denuncia;
      pregunta(id, `<label for="mer-mot-${id}">${esc(T("¿Qué le pasa a este anuncio?"))}</label><select id="mer-mot-${id}">${MOTIVOS.map(([k, n]) => `<option value="${esc(k)}">${esc(T(n))}</option>`).join("")}</select><div class="mer-preg-bot"><button type="button" class="btn" data-denuncia-si="${id}">${esc(T("Enviar la denuncia"))}</button><button type="button" class="btn sec" data-no="${id}">${esc(T("Cancelar"))}</button></div>`);
      return;
    }
    if (t.dataset.denunciaSi) {
      const id = +t.dataset.denunciaSi, m = $("mer-mot-" + id).value;
      try { await sb.rpc("mercadillo_denunciar", { p_id: id, p_motivo: m, p_token: token() }); } catch (er) { /* */ }
      pregunta(id, ""); msg(T("Gracias. La sección sindical lo revisará."));
      return;
    }
    if (t.dataset.cerrar || t.dataset.borrar) {
      const id = +(t.dataset.cerrar || t.dataset.borrar), borrar = !!t.dataset.borrar;
      pregunta(id, `<p>${esc(T(borrar ? "¿Seguro que quieres borrar tu anuncio? No se puede deshacer." : "¿Quitar el anuncio? Ya no lo verá nadie."))}</p><div class="mer-preg-bot"><button type="button" class="btn" data-si="${id}" data-modo="${borrar ? "b" : "c"}">${esc(T(borrar ? "Sí, borrarlo" : "Sí, quitarlo"))}</button><button type="button" class="btn sec" data-no="${id}">${esc(T("Cancelar"))}</button></div>`);
      return;
    }
    if (t.dataset.no) { pregunta(+t.dataset.no, ""); return; }
    if (t.dataset.si) {
      const id = +t.dataset.si;
      try {
        const { data, error } = await sb.rpc("mercadillo_cerrar", { p_id: id, p_token: token(), p_borrar: t.dataset.modo === "b" });
        if (error) throw error;
        if (data?.error) { msg(T(ERRORES[data.error] || ERRORES.red), true); return; }
        cierra();
        msg(T(t.dataset.modo === "b" ? "Anuncio borrado." : "Anuncio quitado."));
        await carga();
      } catch (er) { msg(T(ERRORES.red), true); }
    }
  }
  $("mer-lista").addEventListener("click", acciones);
  $("mer-chips").addEventListener("click", (e) => { const b = e.target.closest("[data-f]"); if (!b) return; filtro = b.dataset.f; pinta(); });
  $("mer-busca").addEventListener("input", (e) => { busca = e.target.value.trim(); pinta(); });
  let cargado = false;
  let pendiente = null;
  const mira = () => {
    const m = location.hash.match(/^#anuncio-(\d+)$/);
    if (m) { pendiente = +m[1]; history.replaceState(null, "", "#mercadillo"); }
    if (location.hash !== "#mercadillo") return;
    if (!cargado) { cargado = true; carga(); } else if (pendiente && !cargando) abrePendiente();
  };
  function abrePendiente() {
    const id = pendiente; pendiente = null; if (!id) return;
    if (anuncios.some(a => a.id === id)) abre(id); else msg(T(ERRORES.no_hay), true);
  }
  addEventListener("hashchange", mira);
  $("mer-tipo").innerHTML = TIPOS.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join("");
  pinta(); mira();
  if (location.hash !== "#mercadillo") { cargando = false; }
})();
