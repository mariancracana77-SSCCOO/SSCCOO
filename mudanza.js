// v230 (lo pidió Lorena, 28/11): «Pasar mis datos» a la dirección nueva (derechoenruta.app) o a otro móvil.
// Lo que cada conductor apunta (Mis descansos, Mis incentivos, aparcamientos, ajustes de letra y colores…) vive solo en
// el almacenamiento de su navegador, y cada dirección tiene el suyo: al cambiar de github.io a derechoenruta.app no se
// pasa solo. Aquí:
//  - «Llevarme mis datos»: junta en UN archivo .json lo de localStorage que empieza por «ccoo-» (menos lo que solo vale
//    en esta dirección: avisos push, contadores, cachés y lo del panel) y las fotos de IndexedDB (hojas de trabajo de Mis
//    incentivos y fotos de muelles). El archivo se queda en el móvil (Descargas): NO se envía a ningún servidor.
//  - «Traer mis datos»: lee ese archivo, lo comprueba entero (formato, nombres de clave, tamaños, solo imágenes en las
//    fotos) y, si en este móvil ya hay datos, pregunta «Juntar» o «Sustituir». Antes de escribir guarda lo que había
//    (IndexedDB «ccoo-mudanza») y deja «Deshacer», así nunca se pierde nada.
//  - Aviso «Tenemos dirección nueva» solo en mariancracana77-ssccoo.github.io (se puede cerrar), nunca en la nueva.
// Nada de eval ni de HTML con lo que trae el archivo: los textos de la ventana son fijos (traducidos aquí, para que
// funcione sin conexión y sin tocar la función «traducir») y del archivo solo se usan claves y valores como datos.
(function () {
  const VIEJA = "mariancracana77-ssccoo.github.io", NUEVA = "derechoenruta.app", URL_NUEVA = "https://derechoenruta.app/";
  const APP = "ccoo-calsina-carre", FORMATO = 1, MAX_ARCHIVO = 80 * 1024 * 1024, MAX_VALOR = 8 * 1024 * 1024;
  // Lo que no se lleva: solo sirve en esta dirección (push), es del panel, son contadores o cachés que se rehacen solos
  const FUERA = /^ccoo-(push|adm-|borrador-|olvido|revisado|sem-|mes-|dia-|contad|textos-|copia$|v$|recupera-oculto-|aviso-dominio|tarifas$|bienvenida$|desc-aviso$|ultima-visita$)/;
  // Ajustes que las herramientas guardan solas al abrirlas (valores por defecto): no cuentan para preguntar «juntar o sustituir»
  const AJUSTES = /^ccoo-(ejes|ferry|sobresale|conversor|galibos|remolque|lectura|mi-idioma|idioma|ultimo-idioma|vista-cal|aviso-privacidad)$/;
  const CLAVE = /^ccoo-[a-z0-9_.-]{1,80}$/i;
  // Bases de IndexedDB de las herramientas, con su almacén (se abren igual que las abre cada herramienta)
  const BASES = { "ccoo-ganancias-hojas": "hojas", "ccoo-muelles-fotos": "fotos" };
  const ES_VIEJA = location.hostname === VIEJA, ES_NUEVA = location.hostname === NUEVA || location.hostname === "www." + NUEVA;

  /* ---------- Textos (español + los 9 idiomas de Zona Conductores) ---------- */
  const TX = {
    es: { titulo: "Pasar mis datos", intro: "Lo que apuntas en las herramientas (Mis descansos, Mis incentivos, aparcamientos, letra y colores…) se guarda solo en este móvil. Para llevarlo a la dirección nueva o a otro móvil, se pasa con un archivo. No se envía a ningún sitio.", como: "Cómo se hace", p1: "En la app de siempre, pulsa «Llevarme mis datos». Se guarda un archivo en el móvil (en Descargas).", p2: "Abre derechoenruta.app e instálala.", p3: "En la nueva, pulsa «Traer mis datos» y elige ese archivo.", llevar: "Llevarme mis datos", traer: "Traer mis datos", cerrar: "Cerrar", listo: "Listo", vacio: "En este móvil no hay datos tuyos que pasar.", guardado: "Archivo guardado: {f}. Búscalo en Descargas.", malo: "Ese archivo no es una copia de esta web. Elige el archivo «mis-datos-ccoo…».", grande: "El archivo es demasiado grande.", ya: "En este móvil ya tienes datos. ¿Qué hacemos?", juntar: "Juntar: me quedo con lo de aquí y añado lo que falta", sustituir: "Sustituir por lo del archivo", cancelar: "Cancelar", traido: "Hecho: tus datos ya están aquí.", nada: "No había nada nuevo que traer: ya lo tenías todo.", deshacer: "Deshacer: volver a como estaba antes de traer", deshecho: "Hecho: todo está como antes de traer el archivo.", error: "No se ha podido. Prueba otra vez.", banda: "Tenemos dirección nueva: derechoenruta.app", bcomo: "Cómo pasar mis datos", bir: "Ir a la nueva", bcerrar: "Cerrar el aviso", idioma: "Idioma · Language", trabajando: "Un momento…" },
    ca: { titulo: "Passar les meves dades", intro: "El que apuntes a les eines (Els meus descansos, Els meus incentius, aparcaments, lletra i colors…) es desa només en aquest mòbil. Per portar-ho a l'adreça nova o a un altre mòbil, es passa amb un fitxer. No s'envia enlloc.", como: "Com es fa", p1: "A l'app de sempre, prem «Emportar-me les dades». Es desa un fitxer al mòbil (a Baixades).", p2: "Obre derechoenruta.app i instal·la-la.", p3: "A la nova, prem «Portar les meves dades» i tria aquest fitxer.", llevar: "Emportar-me les dades", traer: "Portar les meves dades", cerrar: "Tancar", listo: "Fet", vacio: "En aquest mòbil no hi ha dades teves per passar.", guardado: "Fitxer desat: {f}. Busca'l a Baixades.", malo: "Aquest fitxer no és una còpia d'aquesta web. Tria el fitxer «mis-datos-ccoo…».", grande: "El fitxer és massa gran.", ya: "En aquest mòbil ja tens dades. Què fem?", juntar: "Ajuntar: em quedo amb el d'aquí i afegeixo el que falta", sustituir: "Substituir pel del fitxer", cancelar: "Cancel·lar", traido: "Fet: les teves dades ja són aquí.", nada: "No hi havia res de nou per portar: ja ho tenies tot.", deshacer: "Desfer: tornar a com estava abans de portar", deshecho: "Fet: tot està com abans de portar el fitxer.", error: "No s'ha pogut. Torna-ho a provar.", banda: "Tenim adreça nova: derechoenruta.app", bcomo: "Com passar les meves dades", bir: "Anar a la nova", bcerrar: "Tancar l'avís", idioma: "Idioma · Language", trabajando: "Un moment…" },
    en: { titulo: "Move my data", intro: "What you save in the tools (My rest times, My bonuses, parking, text size and colours…) is kept only on this phone. To take it to the new address or to another phone, you move it with a file. It is not sent anywhere.", como: "How to do it", p1: "In the old app, tap «Take my data». A file is saved on your phone (in Downloads).", p2: "Open derechoenruta.app and install it.", p3: "In the new one, tap «Bring my data» and choose that file.", llevar: "Take my data", traer: "Bring my data", cerrar: "Close", listo: "Done", vacio: "There is no data of yours on this phone to move.", guardado: "File saved: {f}. Look for it in Downloads.", malo: "That file is not a copy from this website. Choose the file «mis-datos-ccoo…».", grande: "The file is too big.", ya: "You already have data on this phone. What shall we do?", juntar: "Combine: keep what is here and add what is missing", sustituir: "Replace with the file", cancelar: "Cancel", traido: "Done: your data is here now.", nada: "There was nothing new to bring: you already had everything.", deshacer: "Undo: go back to how it was before", deshecho: "Done: everything is as it was before bringing the file.", error: "It did not work. Try again.", banda: "We have a new address: derechoenruta.app", bcomo: "How to move my data", bir: "Go to the new one", bcerrar: "Close the notice", idioma: "Idioma · Language", trabajando: "One moment…" },
    ro: { titulo: "Mută datele mele", intro: "Ce notezi în instrumente (Pauzele mele, Bonusurile mele, parcări, mărimea literei și culori…) se păstrează doar pe acest telefon. Ca să le duci la adresa nouă sau pe alt telefon, le muți cu un fișier. Nu se trimit nicăieri.", como: "Cum se face", p1: "În aplicația veche, apasă «Iau datele mele». Se salvează un fișier pe telefon (în Descărcări).", p2: "Deschide derechoenruta.app și instaleaz-o.", p3: "În cea nouă, apasă «Aduc datele mele» și alege acel fișier.", llevar: "Iau datele mele", traer: "Aduc datele mele", cerrar: "Închide", listo: "Gata", vacio: "Pe acest telefon nu sunt date de-ale tale de mutat.", guardado: "Fișier salvat: {f}. Caută-l în Descărcări.", malo: "Acest fișier nu este o copie a acestui site. Alege fișierul «mis-datos-ccoo…».", grande: "Fișierul este prea mare.", ya: "Pe acest telefon ai deja date. Ce facem?", juntar: "Combin: păstrez ce e aici și adaug ce lipsește", sustituir: "Înlocuiesc cu ce e în fișier", cancelar: "Anulează", traido: "Gata: datele tale sunt acum aici.", nada: "Nu era nimic nou de adus: aveai deja tot.", deshacer: "Anulează: revin la cum era înainte", deshecho: "Gata: totul e ca înainte de a aduce fișierul.", error: "Nu s-a putut. Încearcă din nou.", banda: "Avem o adresă nouă: derechoenruta.app", bcomo: "Cum îmi mut datele", bir: "Mergi la cea nouă", bcerrar: "Închide anunțul", idioma: "Idioma · Language", trabajando: "Un moment…" },
    ar: { titulo: "نقل بياناتي", intro: "ما تسجّله في الأدوات (فترات راحتي، حوافزي، المواقف، حجم الخط والألوان…) يُحفظ في هذا الهاتف فقط. لنقله إلى العنوان الجديد أو إلى هاتف آخر، يُنقل بملف. لا يُرسل إلى أي مكان.", como: "طريقة العمل", p1: "في التطبيق القديم، اضغط «خذ بياناتي». يُحفظ ملف في الهاتف (في التنزيلات).", p2: "افتح derechoenruta.app وثبّته.", p3: "في الجديد، اضغط «أحضر بياناتي» واختر ذلك الملف.", llevar: "خذ بياناتي", traer: "أحضر بياناتي", cerrar: "إغلاق", listo: "تم", vacio: "لا توجد في هذا الهاتف بيانات لك لنقلها.", guardado: "تم حفظ الملف: {f}. ابحث عنه في التنزيلات.", malo: "هذا الملف ليس نسخة من هذا الموقع. اختر الملف «mis-datos-ccoo…».", grande: "الملف كبير جدًا.", ya: "لديك بيانات في هذا الهاتف. ماذا نفعل؟", juntar: "دمج: أحتفظ بما هنا وأضيف ما ينقص", sustituir: "استبدال بما في الملف", cancelar: "إلغاء", traido: "تم: بياناتك هنا الآن.", nada: "لم يكن هناك شيء جديد لإحضاره: كان لديك كل شيء.", deshacer: "تراجع: العودة إلى ما كان عليه من قبل", deshecho: "تم: كل شيء كما كان قبل إحضار الملف.", error: "لم ينجح. حاول مرة أخرى.", banda: "لدينا عنوان جديد: derechoenruta.app", bcomo: "كيف أنقل بياناتي", bir: "اذهب إلى الجديد", bcerrar: "إغلاق التنبيه", idioma: "Idioma · Language", trabajando: "لحظة…" },
    fr: { titulo: "Transférer mes données", intro: "Ce que tu notes dans les outils (Mes repos, Mes primes, parkings, taille du texte et couleurs…) est gardé seulement sur ce téléphone. Pour l'emporter vers la nouvelle adresse ou un autre téléphone, on le passe avec un fichier. Rien n'est envoyé nulle part.", como: "Comment faire", p1: "Dans l'ancienne appli, appuie sur «Emporter mes données». Un fichier est enregistré sur le téléphone (dans Téléchargements).", p2: "Ouvre derechoenruta.app et installe-la.", p3: "Dans la nouvelle, appuie sur «Récupérer mes données» et choisis ce fichier.", llevar: "Emporter mes données", traer: "Récupérer mes données", cerrar: "Fermer", listo: "Terminé", vacio: "Il n'y a pas de données à toi sur ce téléphone.", guardado: "Fichier enregistré : {f}. Cherche-le dans Téléchargements.", malo: "Ce fichier n'est pas une copie de ce site. Choisis le fichier «mis-datos-ccoo…».", grande: "Le fichier est trop gros.", ya: "Tu as déjà des données sur ce téléphone. Que faisons-nous ?", juntar: "Combiner : je garde ce qui est ici et j'ajoute ce qui manque", sustituir: "Remplacer par le fichier", cancelar: "Annuler", traido: "Terminé : tes données sont ici.", nada: "Rien de nouveau à récupérer : tu avais déjà tout.", deshacer: "Annuler : revenir comme avant", deshecho: "Terminé : tout est comme avant d'importer le fichier.", error: "Ça n'a pas marché. Réessaie.", banda: "Nous avons une nouvelle adresse : derechoenruta.app", bcomo: "Comment transférer mes données", bir: "Aller à la nouvelle", bcerrar: "Fermer l'avis", idioma: "Idioma · Language", trabajando: "Un instant…" },
    pt: { titulo: "Passar os meus dados", intro: "O que apontas nas ferramentas (Os meus descansos, Os meus incentivos, estacionamentos, letra e cores…) fica guardado só neste telemóvel. Para o levar para o endereço novo ou outro telemóvel, passa-se com um ficheiro. Não é enviado para lado nenhum.", como: "Como se faz", p1: "Na app antiga, carrega em «Levar os meus dados». Fica guardado um ficheiro no telemóvel (em Transferências).", p2: "Abre derechoenruta.app e instala-a.", p3: "Na nova, carrega em «Trazer os meus dados» e escolhe esse ficheiro.", llevar: "Levar os meus dados", traer: "Trazer os meus dados", cerrar: "Fechar", listo: "Pronto", vacio: "Neste telemóvel não há dados teus para passar.", guardado: "Ficheiro guardado: {f}. Procura-o em Transferências.", malo: "Esse ficheiro não é uma cópia deste site. Escolhe o ficheiro «mis-datos-ccoo…».", grande: "O ficheiro é demasiado grande.", ya: "Já tens dados neste telemóvel. O que fazemos?", juntar: "Juntar: fico com o que está aqui e junto o que falta", sustituir: "Substituir pelo do ficheiro", cancelar: "Cancelar", traido: "Pronto: os teus dados já estão aqui.", nada: "Não havia nada novo para trazer: já tinhas tudo.", deshacer: "Desfazer: voltar a como estava antes", deshecho: "Pronto: está tudo como antes de trazer o ficheiro.", error: "Não foi possível. Tenta outra vez.", banda: "Temos um endereço novo: derechoenruta.app", bcomo: "Como passar os meus dados", bir: "Ir para o novo", bcerrar: "Fechar o aviso", idioma: "Idioma · Language", trabajando: "Um momento…" },
    de: { titulo: "Meine Daten übertragen", intro: "Was du in den Werkzeugen speicherst (Meine Pausen, Meine Prämien, Parkplätze, Schriftgröße und Farben…), liegt nur auf diesem Handy. Um es zur neuen Adresse oder auf ein anderes Handy zu bringen, überträgst du es mit einer Datei. Es wird nirgendwohin gesendet.", como: "So geht's", p1: "Tippe in der alten App auf «Meine Daten mitnehmen». Eine Datei wird auf dem Handy gespeichert (unter Downloads).", p2: "Öffne derechoenruta.app und installiere sie.", p3: "Tippe in der neuen auf «Meine Daten holen» und wähle diese Datei.", llevar: "Meine Daten mitnehmen", traer: "Meine Daten holen", cerrar: "Schließen", listo: "Fertig", vacio: "Auf diesem Handy gibt es keine Daten von dir zum Übertragen.", guardado: "Datei gespeichert: {f}. Du findest sie unter Downloads.", malo: "Diese Datei ist keine Kopie dieser Webseite. Wähle die Datei «mis-datos-ccoo…».", grande: "Die Datei ist zu groß.", ya: "Auf diesem Handy hast du schon Daten. Was machen wir?", juntar: "Zusammenführen: behalten, was hier ist, und Fehlendes ergänzen", sustituir: "Durch die Datei ersetzen", cancelar: "Abbrechen", traido: "Fertig: deine Daten sind jetzt hier.", nada: "Es gab nichts Neues: du hattest schon alles.", deshacer: "Rückgängig: wie vorher", deshecho: "Fertig: alles ist wie vor dem Holen der Datei.", error: "Das hat nicht geklappt. Versuche es noch einmal.", banda: "Wir haben eine neue Adresse: derechoenruta.app", bcomo: "So überträgst du deine Daten", bir: "Zur neuen", bcerrar: "Hinweis schließen", idioma: "Idioma · Language", trabajando: "Einen Moment…" },
    pl: { titulo: "Przenieś moje dane", intro: "To, co zapisujesz w narzędziach (Moje przerwy, Moje premie, parkingi, wielkość liter i kolory…), jest tylko na tym telefonie. Aby przenieść to pod nowy adres lub na inny telefon, przenosi się to plikiem. Nic nie jest nigdzie wysyłane.", como: "Jak to zrobić", p1: "W starej aplikacji naciśnij «Zabieram moje dane». Plik zapisze się w telefonie (w Pobranych).", p2: "Otwórz derechoenruta.app i zainstaluj ją.", p3: "W nowej naciśnij «Przywróć moje dane» i wybierz ten plik.", llevar: "Zabieram moje dane", traer: "Przywróć moje dane", cerrar: "Zamknij", listo: "Gotowe", vacio: "Na tym telefonie nie ma twoich danych do przeniesienia.", guardado: "Plik zapisany: {f}. Znajdziesz go w Pobranych.", malo: "Ten plik nie jest kopią z tej strony. Wybierz plik «mis-datos-ccoo…».", grande: "Plik jest za duży.", ya: "Masz już dane na tym telefonie. Co robimy?", juntar: "Połącz: zostawiam to, co tu jest, i dodaję brakujące", sustituir: "Zastąp danymi z pliku", cancelar: "Anuluj", traido: "Gotowe: twoje dane są już tutaj.", nada: "Nie było nic nowego: miałeś już wszystko.", deshacer: "Cofnij: wróć do stanu sprzed", deshecho: "Gotowe: wszystko jest jak przed przywróceniem pliku.", error: "Nie udało się. Spróbuj ponownie.", banda: "Mamy nowy adres: derechoenruta.app", bcomo: "Jak przenieść moje dane", bir: "Przejdź do nowej", bcerrar: "Zamknij komunikat", idioma: "Idioma · Language", trabajando: "Chwileczkę…" },
    sr: { titulo: "Пренеси моје податке", intro: "Оно што бележиш у алатима (Моје паузе, Моји бонуси, паркинзи, величина слова и боје…) чува се само на овом телефону. Да би то пренео на нову адресу или други телефон, преноси се датотеком. Ништа се никуда не шаље.", como: "Како се ради", p1: "У старој апликацији притисни «Носим своје податке». Датотека се чува на телефону (у Преузимањима).", p2: "Отвори derechoenruta.app и инсталирај је.", p3: "У новој притисни «Донеси своје податке» и изабери ту датотеку.", llevar: "Носим своје податке", traer: "Донеси своје податке", cerrar: "Затвори", listo: "Готово", vacio: "На овом телефону нема твојих података за пренос.", guardado: "Датотека сачувана: {f}. Потражи је у Преузимањима.", malo: "Ова датотека није копија са овог сајта. Изабери датотеку «mis-datos-ccoo…».", grande: "Датотека је превелика.", ya: "На овом телефону већ имаш податке. Шта радимо?", juntar: "Споји: задржавам ово овде и додајем оно што недостаје", sustituir: "Замени подацима из датотеке", cancelar: "Откажи", traido: "Готово: твоји подаци су сада овде.", nada: "Није било ничег новог: већ си имао све.", deshacer: "Поништи: врати како је било пре", deshecho: "Готово: све је као пре доношења датотеке.", error: "Није успело. Покушај поново.", banda: "Имамо нову адресу: derechoenruta.app", bcomo: "Како да пренесем податке", bir: "Иди на нову", bcerrar: "Затвори обавештење", idioma: "Idioma · Language", trabajando: "Тренутак…" }
  };
  const idi = () => { const v = typeof miIdioma === "function" ? miIdioma() : ""; return TX[v] ? v : "es"; };
  const t = (k, d) => { let s = (TX[idi()] || TX.es)[k] || TX.es[k] || k; if (d) for (const x in d) s = s.replace("{" + x + "}", d[x]); return s; };
  const ec = (s) => (typeof esc === "function" ? esc(s) : String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));

  /* ---------- IndexedDB ---------- */
  // Se abre con la versión 1 y, si hace falta, se crea el almacén igual que lo hace la herramienta: así nunca queda una
  // base vacía sin su almacén (que rompería la herramienta).
  const abre = (nombre, almacen) => new Promise((ok, mal) => {
    try { const r = indexedDB.open(nombre, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(almacen)) r.result.createObjectStore(almacen); };
      r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); r.onblocked = () => mal(new Error("bloqueada"));
    } catch (e) { mal(e); } });
  const op = async (nombre, almacen, modo, fn) => { const db = await abre(nombre, almacen);
    return new Promise((ok, mal) => { let res; try { const tx = db.transaction(almacen, modo), r = fn(tx.objectStore(almacen)); if (r) r.onsuccess = () => { res = r.result; };
      tx.oncomplete = () => { db.close(); ok(res); }; tx.onerror = tx.onabort = () => { db.close(); mal(tx.error); }; } catch (e) { db.close(); mal(e); } }); };
  const leeTodo = async (nombre, almacen) => { const db = await abre(nombre, almacen);
    return new Promise((ok, mal) => { const out = [];
      try { const tx = db.transaction(almacen, "readonly"), c = tx.objectStore(almacen).openCursor();
        c.onsuccess = () => { const k = c.result; if (k) { out.push({ k: k.key, v: k.value }); k.continue(); } };
        tx.oncomplete = () => { db.close(); ok(out); }; tx.onerror = tx.onabort = () => { db.close(); mal(tx.error); };
      } catch (e) { db.close(); mal(e); } }); };
  const ponVarios = (nombre, almacen, filas) => op(nombre, almacen, "readwrite", st => { filas.forEach(f => st.put(f.v, f.k)); });
  const borraVarios = (nombre, almacen, claves) => op(nombre, almacen, "readwrite", st => { claves.forEach(k => st["del" + "ete"](k)); });

  // Fotos (Blob) a texto y de vuelta, en cualquier sitio de un valor (las hojas son listas de {w, h, blob})
  const aB64 = (blob) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => mal(r.error); r.readAsDataURL(blob); });
  async function plano(v, prof = 0) {
    if (prof > 6) return null;
    if (v instanceof Blob) return { __blob: await aB64(v), tipo: v.type || "" };
    if (Array.isArray(v)) { const o = []; for (const x of v) o.push(await plano(x, prof + 1)); return o; }
    if (v && typeof v === "object") { const o = {}; for (const k of Object.keys(v)) o[k] = await plano(v[k], prof + 1); return o; }
    return v;
  }
  function vivo(v, prof = 0) {
    if (prof > 6) throw new Error("hondo");
    if (Array.isArray(v)) return v.map(x => vivo(x, prof + 1));
    if (v && typeof v === "object") {
      if (typeof v.__blob === "string") {
        if (!/^image\/(jpeg|png|webp|gif)$/.test(v.tipo || "")) throw new Error("tipo");
        const bin = atob(v.__blob), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        return new Blob([u], { type: v.tipo });
      }
      const o = {}; for (const k of Object.keys(v)) { if (k === "__proto__" || k === "constructor" || k === "prototype") continue; o[k] = vivo(v[k], prof + 1); } return o;
    }
    if (v === null || ["string", "number", "boolean"].includes(typeof v)) return v;
    throw new Error("valor");
  }

  /* ---------- Llevarme mis datos ---------- */
  const misClaves = () => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && CLAVE.test(k) && !FUERA.test(k)) out.push(k); } } catch (_) {} return out.sort(); };
  async function junta() {
    const ls = {}; misClaves().forEach(k => { try { const v = localStorage.getItem(k); if (v != null) ls[k] = v; } catch (_) {} });
    const idb = {};
    for (const [nombre, almacen] of Object.entries(BASES)) {
      try { const filas = await leeTodo(nombre, almacen); if (filas.length) idb[nombre] = await Promise.all(filas.map(async f => ({ k: f.k, v: await plano(f.v) }))); } catch (_) {}
    }
    return { app: APP, formato: FORMATO, creado: new Date().toISOString(), desde: location.hostname, ls, idb };
  }
  async function llevar(msg) {
    msg(t("trabajando"));
    const d = await junta();
    if (!Object.keys(d.ls).length && !Object.keys(d.idb).length) { msg(t("vacio")); return; }
    const hoy = new Date(), f = `mis-datos-ccoo-${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}.json`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: "application/json" })); a.download = f;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    msg(t("guardado", { f }), "ok");
  }

  /* ---------- Traer mis datos ---------- */
  function valida(d) {
    if (!d || typeof d !== "object" || d.app !== APP || d.formato !== FORMATO) throw new Error("malo");
    const ls = {}, idb = {};
    if (d.ls && typeof d.ls === "object") for (const k of Object.keys(d.ls)) {
      const v = d.ls[k]; if (!CLAVE.test(k) || FUERA.test(k)) continue;
      if (typeof v !== "string" || v.length > MAX_VALOR) throw new Error("malo"); ls[k] = v;
    }
    if (d.idb && typeof d.idb === "object") for (const nombre of Object.keys(d.idb)) {
      if (!Object.hasOwn(BASES, nombre) || !Array.isArray(d.idb[nombre])) continue;
      idb[nombre] = d.idb[nombre].map(f => { if (!f || !(typeof f.k === "string" || typeof f.k === "number") || String(f.k).length > 100) throw new Error("malo"); return { k: f.k, v: vivo(f.v) }; });
    }
    if (!Object.keys(ls).length && !Object.keys(idb).length) throw new Error("malo");
    return { ls, idb };
  }
  // Lo que ya hay aquí y chocaría con el archivo (misma clave con otro valor)
  async function choques(d) {
    let n = 0; for (const k of Object.keys(d.ls)) { try { const v = localStorage.getItem(k); if (v != null && v !== d.ls[k] && !AJUSTES.test(k)) n++; } catch (_) {} }
    for (const nombre of Object.keys(d.idb)) { try { const aqui = await leeTodo(nombre, BASES[nombre]); const ks = new Set(aqui.map(f => String(f.k))); n += d.idb[nombre].filter(f => ks.has(String(f.k))).length; } catch (_) {} }
    return n;
  }
  // Copia de lo que había antes de traer (para «Deshacer»): en IndexedDB, que tiene más sitio que localStorage
  const COPIA = ["ccoo-mudanza", "antes"];
  async function guardaAntes(d, modo) {
    const antes = { cuando: Date.now(), ls: {}, idb: {} };
    for (const k of Object.keys(d.ls)) { let v = null; try { v = localStorage.getItem(k); } catch (_) {} antes.ls[k] = v; }
    for (const nombre of Object.keys(d.idb)) {
      const aqui = await leeTodo(nombre, BASES[nombre]).catch(() => []), mapa = new Map(aqui.map(f => [String(f.k), f]));
      antes.idb[nombre] = d.idb[nombre].map(f => mapa.has(String(f.k)) ? { k: f.k, v: mapa.get(String(f.k)).v, habia: true } : { k: f.k, habia: false });
    }
    antes.modo = modo;
    await op(COPIA[0], COPIA[1], "readwrite", st => st.put(antes, "ultima"));
  }
  const leeAntes = () => op(COPIA[0], COPIA[1], "readonly", st => st.get("ultima")).catch(() => null);
  async function escribe(d, modo) {
    let n = 0;
    for (const k of Object.keys(d.ls)) {
      let ya = null; try { ya = localStorage.getItem(k); } catch (_) {}
      if (modo === "juntar" && ya != null) continue;
      if (ya === d.ls[k]) continue;
      localStorage.setItem(k, d.ls[k]); n++;
    }
    for (const nombre of Object.keys(d.idb)) {
      let filas = d.idb[nombre];
      if (modo === "juntar") { const aqui = await leeTodo(nombre, BASES[nombre]).catch(() => []), ks = new Set(aqui.map(f => String(f.k))); filas = filas.filter(f => !ks.has(String(f.k))); }
      if (filas.length) { await ponVarios(nombre, BASES[nombre], filas); n += filas.length; }
    }
    return n;
  }
  async function deshacer() {
    const a = await leeAntes(); if (!a) return false;
    for (const k of Object.keys(a.ls || {})) { try { a.ls[k] == null ? localStorage.removeItem(k) : localStorage.setItem(k, a.ls[k]); } catch (_) {} }
    for (const nombre of Object.keys(a.idb || {})) {
      if (!Object.hasOwn(BASES, nombre)) continue;
      const habia = a.idb[nombre].filter(f => f.habia), nuevas = a.idb[nombre].filter(f => !f.habia).map(f => f.k);
      if (nuevas.length) await borraVarios(nombre, BASES[nombre], nuevas);
      if (habia.length) await ponVarios(nombre, BASES[nombre], habia);
    }
    await op(COPIA[0], COPIA[1], "readwrite", st => st["del" + "ete"]("ultima"));
    return true;
  }

  /* ---------- Ventana ---------- */
  function abrir(enfoque) {
    document.querySelectorAll(".modal-velo").forEach(x => x.remove());
    const v = document.createElement("div"); v.className = "modal-velo";
    const ar = idi() === "ar";
    const ops = `<option value="">Español</option>` + Object.entries(window.IDIOMAS || {}).map(([k, n]) => `<option value="${ec(k)}">${ec(n)}</option>`).join("");
    v.innerHTML = `<div class="modal mudanza" role="dialog" aria-modal="true" aria-labelledby="mud-tit" lang="${ar ? "ar" : idi()}" dir="${ar ? "rtl" : "ltr"}">
      <h2 id="mud-tit">${ec(t("titulo"))}</h2>
      <label class="mud-idioma"><span translate="no">${ec(t("idioma"))}</span><select id="mud-idioma">${ops}</select></label>
      <p class="mud-intro">${ec(t("intro"))}</p>
      <h3>${ec(t("como"))}</h3>
      <ol class="mud-pasos"><li>${ec(t("p1"))}</li><li>${ec(t("p2"))}</li><li>${ec(t("p3"))}</li></ol>
      <div class="mud-botones">
        <button type="button" class="btn${enfoque === "traer" ? " sec" : ""}" data-mud="llevar">${ec(t("llevar"))}</button>
        <button type="button" class="btn${enfoque === "traer" ? "" : " sec"}" data-mud="traer">${ec(t("traer"))}</button>
        <input type="file" accept=".json,application/json" hidden id="mud-archivo">
      </div>
      <div class="mud-pregunta" hidden><p>${ec(t("ya"))}</p>
        <button type="button" class="btn" data-mud="juntar">${ec(t("juntar"))}</button>
        <button type="button" class="btn sec" data-mud="sustituir">${ec(t("sustituir"))}</button>
        <button type="button" class="btn sec" data-mud="cancelar">${ec(t("cancelar"))}</button></div>
      <p class="msg mud-msg" role="status" aria-live="polite"></p>
      <button type="button" class="btn sec mud-deshacer" data-mud="deshacer" hidden>${ec(t("deshacer"))}</button>
      <div class="botones"><button type="button" class="btn sec" data-cerrar>${ec(t("cerrar"))}</button></div></div>`;
    const $m = (s) => v.querySelector(s), msg = (txt, cls) => { const m = $m(".mud-msg"); m.textContent = txt; m.className = "msg mud-msg" + (cls ? " " + cls : ""); };
    $m("#mud-idioma").value = idi() === "es" ? "" : idi();
    let pendiente = null, recargar = false;
    leeAntes().then(a => { if (a) $m(".mud-deshacer").hidden = false; });
    $m("#mud-idioma").onchange = (e) => { if (typeof ponMiIdioma === "function") ponMiIdioma(e.target.value); abrir(enfoque); };
    const trae = async (modo) => {
      $m(".mud-pregunta").hidden = true; msg(t("trabajando"));
      try { await guardaAntes(pendiente, modo); const n = await escribe(pendiente, modo); pendiente = null;
        if (!n) { msg(t("nada"), "ok"); return; }
        msg(t("traido"), "ok"); $m(".mud-deshacer").hidden = false; recargar = true; $m("[data-cerrar]").textContent = t("listo");
      } catch (_) { msg(t("error"), "err"); leeAntes().then(a => { if (a) $m(".mud-deshacer").hidden = false; }); }
    };
    $m("#mud-archivo").onchange = async (e) => {
      const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
      if (f.size > MAX_ARCHIVO) { msg(t("grande"), "err"); return; }
      msg(t("trabajando"));
      try { pendiente = valida(JSON.parse(await f.text())); } catch (_) { pendiente = null; msg(t("malo"), "err"); return; }
      if (await choques(pendiente)) { msg(""); $m(".mud-pregunta").hidden = false; $m("[data-mud='juntar']").focus(); }
      else trae("sustituir");
    };
    v.onclick = async (e) => {
      const b = e.target.closest("[data-mud]");
      if (b) { const q = b.dataset.mud;
        if (q === "llevar") { try { await llevar(msg); } catch (_) { msg(t("error"), "err"); } }
        else if (q === "traer") $m("#mud-archivo").click();
        else if (q === "juntar" || q === "sustituir") trae(q);
        else if (q === "cancelar") { pendiente = null; $m(".mud-pregunta").hidden = true; msg(""); }
        else if (q === "deshacer") { msg(t("trabajando")); try { if (await deshacer()) { msg(t("deshecho"), "ok"); $m(".mud-deshacer").hidden = true; recargar = true; $m("[data-cerrar]").textContent = t("listo"); } } catch (_) { msg(t("error"), "err"); } }
        return; }
      if (e.target === v || e.target.closest("[data-cerrar]")) { v.remove(); if (recargar) location.reload(); }
    };
    v.addEventListener("keydown", (e) => { if (e.key === "Escape") { v.remove(); if (recargar) location.reload(); } });
    document.body.appendChild(v); $m(enfoque === "traer" ? "[data-mud='traer']" : "[data-mud='llevar']").focus();
  }

  /* ---------- Aviso de dirección nueva (solo en la dirección de siempre) ---------- */
  function banda() {
    if (!ES_VIEJA || document.getElementById("banda-dominio")) return;
    try { if (localStorage.getItem("ccoo-aviso-dominio") === "cerrado") return; } catch (_) {}
    const b = document.createElement("div"); b.id = "banda-dominio"; b.className = "banda-dominio"; b.setAttribute("role", "region"); b.setAttribute("aria-label", t("banda"));
    if (idi() === "ar") b.dir = "rtl";
    b.innerHTML = `<p>${ec(t("banda"))}</p><div class="bd-acciones"><button type="button" class="btn" data-mudanza>${ec(t("bcomo"))}</button>
      <a class="btn sec" href="${ec(URL_NUEVA)}" target="_blank" rel="noopener">${ec(t("bir"))}</a>
      <button type="button" class="bd-cerrar" aria-label="${ec(t("bcerrar"))}" title="${ec(t("bcerrar"))}">×</button></div>`;
    b.querySelector(".bd-cerrar").onclick = () => { try { localStorage.setItem("ccoo-aviso-dominio", "cerrado"); } catch (_) {} b.remove(); };
    const sitio = document.getElementById("principal");
    sitio ? sitio.prepend(b) : document.body.prepend(b);
  }

  document.addEventListener("click", (e) => { if (e.target.closest?.("[data-mudanza]")) { e.preventDefault(); abrir(ES_VIEJA ? "llevar" : "traer"); } });
  window.Mudanza = { abrir, ES_VIEJA, ES_NUEVA, _valida: valida };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", banda); else banda();
})();
