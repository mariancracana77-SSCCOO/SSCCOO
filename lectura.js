// Aplica tamaño de letra, contraste y tema antes de pintar (evita parpadeo)
try{var L=JSON.parse(localStorage.getItem("ccoo-lectura")||"{}"),h=document.documentElement;if(L.letra&&L.letra!=="normal")h.setAttribute("data-letra",L.letra);if(L.contraste==="alto")h.setAttribute("data-contraste","alto");if(L.tema&&L.tema!=="auto")h.setAttribute("data-theme",L.tema)}catch(e){}
// Bienvenida corta si salió entera hace menos de BV_HORAS horas (12, igual que en app.js): se decide aquí, antes de pintar, para que no asome el camión de la larga
try{var B=Number(localStorage.getItem("ccoo-bienvenida")),P=Date.now()-B;if(B>0&&P>=0&&P<12*36e5)document.documentElement.classList.add("bv-corta")}catch(e){}
// No permitir que otra web meta esta dentro de un marco (protege el panel)
if (window.top !== window.self) { try { window.top.location = window.location.href; } catch (e) { document.documentElement.style.display = "none"; } }
// v248 (sin internet en los móviles): el service worker se registra lo primero, no al final de app.js. En una primera visita
// corta o con poca cobertura ya empieza a guardar la app. Cada vez que se abre con internet se le pide que termine de guardar
// lo que falte (3D, lector de PDF, mapas…). En la app instalada se pide además que el navegador no borre lo guardado
// (Safari borra los datos de las webs que no se abren en unos días; instalada en la pantalla de inicio aguanta más).
if ("serviceWorker" in navigator) (function () { try {
  navigator.serviceWorker.register("sw.js").catch(function () {});
  navigator.serviceWorker.ready.then(function (r) { if (r.active && navigator.onLine !== false) r.active.postMessage({ tipo: "completa" }); }).catch(function () {});
  var instalada = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  if (instalada && navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(function (p) { if (!p) return navigator.storage.persist(); }).catch(function () {});
} catch (e) {} })();
