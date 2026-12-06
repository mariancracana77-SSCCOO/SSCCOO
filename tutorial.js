/* Tutorial visual de «Pasar mis datos» (v277, lo pidió Lorena el 06/12/2026: «estaría bien un tutorial visual, para los
   que no entienden; es importante las traducciones también» y «cuanto más entendible mejor»).
   7 pasos, una acción por paso, con un dibujo de móvil hecho con la propia página (no fotos): así cambia solo con el idioma
   y con el modo claro u oscuro. Se abre con «Ver cómo se hace» ([data-tutorial]) en el aviso y en Zona Conductores.
   Solo enseña: no lee ni cambia ningún dato del móvil. Los nombres de los botones son los mismos que en mudanza.js. */
(() => {
  "use strict";
  const T = {"es":{"titulo":"Cómo pasar tus datos","paso":"Paso","p1":"Pulsa «{b}»","p2":"Se guarda un archivo en tu móvil","p3":"Abre derechoenruta.app","p4":"Instala la app","ios":"En iPhone: Compartir y «Añadir a pantalla de inicio»","p5":"Pulsa «{b}»","p6":"Elige ese archivo","p7":"Listo: tus datos ya están en la app nueva","descargas":"Descargas","llevar":"Llevarme mis datos","traer":"Traer mis datos","ninst":"Instalar la app","cerrar":"Cerrar"},"ca":{"titulo":"Com passar les teves dades","paso":"Pas","p1":"Prem «{b}»","p2":"Es desa un fitxer al mòbil","p3":"Obre derechoenruta.app","p4":"Instal·la l'app","ios":"A l'iPhone: Compartir i «Afegir a la pantalla d'inici»","p5":"Prem «{b}»","p6":"Tria aquest fitxer","p7":"Fet: les teves dades ja són a l'app nova","descargas":"Baixades","llevar":"Emportar-me les dades","traer":"Portar les meves dades","ninst":"Instal·lar l'app","cerrar":"Tancar"},"en":{"titulo":"How to move your data","paso":"Step","p1":"Tap «{b}»","p2":"A file is saved on your phone","p3":"Open derechoenruta.app","p4":"Install the app","ios":"On iPhone: Share, then «Add to Home Screen»","p5":"Tap «{b}»","p6":"Choose that file","p7":"Done: your data is now in the new app","descargas":"Downloads","llevar":"Take my data","traer":"Bring my data","ninst":"Install the app","cerrar":"Close"},"ro":{"titulo":"Cum îți muți datele","paso":"Pasul","p1":"Apasă «{b}»","p2":"Se salvează un fișier pe telefon","p3":"Deschide derechoenruta.app","p4":"Instalează aplicația","ios":"Pe iPhone: Partajare, apoi «Adaugă pe ecranul principal»","p5":"Apasă «{b}»","p6":"Alege acel fișier","p7":"Gata: datele tale sunt acum în aplicația nouă","descargas":"Descărcări","llevar":"Iau datele mele","traer":"Aduc datele mele","ninst":"Instalează aplicația","cerrar":"Închide"},"ar":{"titulo":"كيف تنقل بياناتك","paso":"الخطوة","p1":"اضغط «{b}»","p2":"يُحفظ ملف في هاتفك","p3":"افتح derechoenruta.app","p4":"ثبّت التطبيق","ios":"في iPhone: مشاركة ثم «إضافة إلى الشاشة الرئيسية»","p5":"اضغط «{b}»","p6":"اختر ذلك الملف","p7":"تم: بياناتك الآن في التطبيق الجديد","descargas":"التنزيلات","llevar":"خذ بياناتي","traer":"أحضر بياناتي","ninst":"تثبيت التطبيق","cerrar":"إغلاق"},"fr":{"titulo":"Comment transférer tes données","paso":"Étape","p1":"Appuie sur «{b}»","p2":"Un fichier est enregistré sur ton téléphone","p3":"Ouvre derechoenruta.app","p4":"Installe l'appli","ios":"Sur iPhone : Partager, puis «Sur l'écran d'accueil»","p5":"Appuie sur «{b}»","p6":"Choisis ce fichier","p7":"C'est fait : tes données sont dans la nouvelle appli","descargas":"Téléchargements","llevar":"Emporter mes données","traer":"Récupérer mes données","ninst":"Installer l'appli","cerrar":"Fermer"},"pt":{"titulo":"Como passar os teus dados","paso":"Passo","p1":"Carrega em «{b}»","p2":"Fica guardado um ficheiro no telemóvel","p3":"Abre derechoenruta.app","p4":"Instala a app","ios":"No iPhone: Partilhar e «Adicionar ao ecrã principal»","p5":"Carrega em «{b}»","p6":"Escolhe esse ficheiro","p7":"Pronto: os teus dados já estão na app nova","descargas":"Transferências","llevar":"Levar os meus dados","traer":"Trazer os meus dados","ninst":"Instalar a app","cerrar":"Fechar"},"de":{"titulo":"So überträgst du deine Daten","paso":"Schritt","p1":"Tippe auf «{b}»","p2":"Eine Datei wird auf dem Handy gespeichert","p3":"Öffne derechoenruta.app","p4":"Installiere die App","ios":"Auf dem iPhone: Teilen, dann «Zum Home-Bildschirm»","p5":"Tippe auf «{b}»","p6":"Wähle diese Datei","p7":"Fertig: deine Daten sind in der neuen App","descargas":"Downloads","llevar":"Meine Daten mitnehmen","traer":"Meine Daten holen","ninst":"App installieren","cerrar":"Schließen"},"pl":{"titulo":"Jak przenieść dane","paso":"Krok","p1":"Naciśnij «{b}»","p2":"Plik zapisze się w telefonie","p3":"Otwórz derechoenruta.app","p4":"Zainstaluj aplikację","ios":"Na iPhonie: Udostępnij, potem «Do ekranu początkowego»","p5":"Naciśnij «{b}»","p6":"Wybierz ten plik","p7":"Gotowe: twoje dane są już w nowej aplikacji","descargas":"Pobrane","llevar":"Zabieram moje dane","traer":"Przywróć moje dane","ninst":"Zainstaluj aplikację","cerrar":"Zamknij"},"sr":{"titulo":"Како да пренесеш податке","paso":"Корак","p1":"Притисни «{b}»","p2":"Датотека се чува на телефону","p3":"Отвори derechoenruta.app","p4":"Инсталирај апликацију","ios":"На iPhone-у: Дели, па «Додај на почетни екран»","p5":"Притисни «{b}»","p6":"Изабери ту датотеку","p7":"Готово: твоји подаци су у новој апликацији","descargas":"Преузимања","llevar":"Носим своје податке","traer":"Донеси своје податке","ninst":"Инсталирај апликацију","cerrar":"Затвори"}};
  const NOM = {"es":"Español","ca":"Català","en":"English","ro":"Română","ar":"العربية","fr":"Français","pt":"Português","de":"Deutsch","pl":"Polski","sr":"Српски"};
  const ec = (x) => String(x ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[c]);
  const deLaWeb = () => { const v = typeof miIdioma === "function" ? miIdioma() : ""; return T[v] ? v : "es"; };
  const URL_DR = "https://derechoenruta.app/";
  const FICH = "mis-datos-ccoo.json";
  const dedo = '<span class="tu-dedo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 11V4.5a1.5 1.5 0 0 1 3 0V10l.5-.1a1.5 1.5 0 0 1 2.4.9l.1.2a1.5 1.5 0 0 1 2.5 1l.3.1a1.5 1.5 0 0 1 2.2 1.3V17c0 2.8-2.2 5-5 5h-2.3a5 5 0 0 1-3.9-1.9L5.3 16.6a1.5 1.5 0 0 1 2.2-2L9 16z"/></svg></span>';
  const flecha = '<div class="tu-flecha" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 4v15M6 13l6 6 6-6"/></svg></div>';
  const bien = (g) => `<span class="tu-circ${g ? " g" : ""}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>`;
  const baja = '<span class="tu-circ g" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v12M6.5 11.5 12 17l5.5-5.5"/></svg></span>';

  function html(l) {
    const t = T[l] || T.es, f = (x, b) => ec(x).replace("{b}", ec(b));
    const paso = (n, txt, movil, extra = "", az = false) => `<li class="tu-paso${az ? " az" : ""}"><div class="tu-cab"><span class="tu-num" aria-hidden="true">${n}</span><p><span class="sr-only">${ec(t.paso)} ${n}: </span>${txt}</p></div>
      <div class="tu-movil" aria-hidden="true">${movil}</div>${extra}</li>`;
    const P = [
      paso(1, f(t.p1, t.llevar), `<div class="tu-barra r">CCOO</div><div class="tu-cuerpo"><div class="tu-ln"></div><div class="tu-ln c"></div><div class="tu-bt tu-ojo">${ec(t.llevar)}${dedo}</div><div class="tu-ln"></div></div>`),
      paso(2, ec(t.p2), `<div class="tu-barra r">CCOO</div><div class="tu-cuerpo"><div class="tu-noti">${bien(true)}<span><b>${FICH}</b>${ec(t.descargas)}</span></div><div class="tu-grande">${baja}</div></div>`),
      paso(3, ec(t.p3), `<div class="tu-barra n"><span class="tu-url tu-ojo">derechoenruta.app${dedo}</span></div><div class="tu-cuerpo"><div class="tu-logo">DR</div><div class="tu-ln"></div><div class="tu-ln c"></div></div>`, "", true),
      paso(4, ec(t.p4), `<div class="tu-barra n"><span class="tu-url">derechoenruta.app</span><span class="tu-puntos tu-ojo">&#8942;</span></div><div class="tu-cuerpo"><div class="tu-menu"><div>…</div><div class="tu-ojo">${ec(t.ninst)}${dedo}</div><div>…</div></div></div>`, `<p class="tu-peq">${ec(t.ios)}</p>`, true),
      paso(5, f(t.p5, t.traer), `<div class="tu-barra a">Derecho en Ruta</div><div class="tu-cuerpo"><div class="tu-ln"></div><div class="tu-ln c"></div><div class="tu-bt a tu-ojo">${ec(t.traer)}${dedo}</div><div class="tu-ln"></div></div>`, "", true),
      paso(6, ec(t.p6), `<div class="tu-barra n">${ec(t.descargas)}</div><div class="tu-cuerpo"><div class="tu-fila tu-ojo"><span class="tu-ic"></span><b>${FICH}</b>${dedo}</div><div class="tu-fila gris"><span class="tu-ic"></span>…</div><div class="tu-fila gris"><span class="tu-ic"></span>…</div></div>`, "", true),
      paso(7, ec(t.p7), `<div class="tu-barra a">Derecho en Ruta</div><div class="tu-cuerpo"><div class="tu-grande">${bien(true)}</div><div class="tu-ln"></div><div class="tu-ln c"></div></div>`, "", true)];
    return `<div class="tu-arriba"><button type="button" class="btn sec tu-x" data-tu-cerrar>${ec(t.cerrar)}</button></div><div class="tu-idi" role="group" aria-label="Idioma · Language">${Object.keys(T).map(k => `<button type="button" class="filtro" data-tu-l="${k}" lang="${k}" aria-pressed="${k === l}">${ec(NOM[k])}</button>`).join("")}</div>
      <h2 id="tu-tit">${ec(t.titulo)}</h2><ol class="tu-pasos">${P.join(`<li class="tu-sep" aria-hidden="true">${flecha}</li>`)}</ol>
      <div class="tu-fin"><button type="button" class="btn" data-mudanza>${ec(t.llevar)}</button>
      <a class="btn sec" href="${URL_DR}" target="_blank" rel="noopener">Derecho en Ruta</a>
      <button type="button" class="btn sec" data-tu-cerrar>${ec(t.cerrar)}</button></div>`;
  }

  function abrir() {
    document.querySelectorAll(".modal-velo").forEach(x => x.remove());
    const v = document.createElement("div"); v.className = "modal-velo";
    const m = document.createElement("div"); m.className = "modal tu-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-labelledby", "tu-tit");
    const pinta = (l) => { m.lang = l; m.dir = l === "ar" ? "rtl" : "ltr"; m.innerHTML = html(l); };
    pinta(deLaWeb()); v.appendChild(m); document.body.appendChild(v);
    const cierra = () => { v.remove(); removeEventListener("popstate", atras); };
    const atras = () => cierra(); try { history.pushState({ tutorial: 1 }, ""); addEventListener("popstate", atras); } catch (_) {}
    v.addEventListener("click", (e) => {
      const b = e.target.closest("[data-tu-l]"); if (b) { pinta(b.dataset.tuL); m.querySelector(`[data-tu-l="${b.dataset.tuL}"]`)?.focus(); return; }
      if (e.target.closest("[data-tu-cerrar]") || e.target === v) { history.state?.tutorial ? history.back() : cierra(); }
      else if (e.target.closest("[data-mudanza]")) cierra();
    });
    v.addEventListener("keydown", (e) => { if (e.key === "Escape") history.state?.tutorial ? history.back() : cierra(); });
    m.querySelector("h2").setAttribute("tabindex", "-1"); m.querySelector("h2").focus({ preventScroll: true });
  }
  document.addEventListener("click", (e) => { if (e.target.closest?.("[data-tutorial]")) { e.preventDefault(); abrir(); } });
  window.abrirTutorial = abrir;
})();
