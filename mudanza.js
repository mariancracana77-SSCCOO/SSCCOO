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
  const FUERA = /^ccoo-(push|adm-|borrador-|olvido|revisado|sem-|mes-|dia-|contad|textos-|copia$|v$|recupera-oculto-|aviso-dominio|aviso-nueva|aviso-cond-|tarifas$|bienvenida$|desc-aviso$|ultima-visita$)/;
  // Ajustes que las herramientas guardan solas al abrirlas (valores por defecto): no cuentan para preguntar «juntar o sustituir»
  const AJUSTES = /^ccoo-(ejes|ferry|sobresale|conversor|galibos|remolque|lectura|mi-idioma|idioma|ultimo-idioma|vista-cal|aviso-privacidad)$/;
  const CLAVE = /^ccoo-[a-z0-9_.-]{1,80}$/i;
  // Bases de IndexedDB de las herramientas, con su almacén (se abren igual que las abre cada herramienta)
  // v276 (separación de las webs, lo pidió Lorena): también Mi carpeta de pruebas, Mis documentos y el Registro del
  // conductor. Cada entrada del archivo es «base» (las dos de antes, igual que siempre) o «base/almacén». ESQUEMA repite
  // EXACTAMENTE cómo crea cada herramienta su base (versión 1, almacenes y keyPath): si la mudanza la crea antes que la
  // herramienta, queda igual. Nunca se sube la versión de ninguna base ni se borra ninguna (así no se vacía nada).
  const BASES = { "ccoo-ganancias-hojas": ["ccoo-ganancias-hojas", "hojas"], "ccoo-muelles-fotos": ["ccoo-muelles-fotos", "fotos"],
    "ccoo-misdocs-fotos": ["ccoo-misdocs-fotos", "fotos"], "ccoo-pruebas/notas": ["ccoo-pruebas", "notas"], "ccoo-pruebas/archivos": ["ccoo-pruebas", "archivos"],
    "ccoo-registro-copia/kv": ["ccoo-registro-copia", "kv"], "ccoo-registro-copia/p": ["ccoo-registro-copia", "p"], "ccoo-ruta/p": ["ccoo-ruta", "p"] };
  const ESQUEMA = { "ccoo-ganancias-hojas": { hojas: null }, "ccoo-muelles-fotos": { fotos: null }, "ccoo-misdocs-fotos": { fotos: null },
    "ccoo-pruebas": { notas: "id", archivos: "id" }, "ccoo-registro-copia": { kv: null, p: "t" }, "ccoo-ruta": { p: "t" }, "ccoo-mudanza": { antes: null } };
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
  // v231: textos de la tarjeta de bienvenida de la dirección nueva (instalar y traer datos)
  const TN = {"es": {"ntit": "Bienvenido a la app nueva", "ntxt": "Esta es la dirección nueva de la web de la Sección Sindical. Instálala en el móvil y, si usabas la de antes, trae tus datos.", "ninst": "Instalar la app", "ntraer": "Traer mis datos de la app anterior", "nantes": "Si ya usabas la app de antes, primero pulsa allí «{l}».", "itit": "Instalar la app", "ios1": "Abre esta página en Safari.", "ios2": "Pulsa el botón Compartir (el cuadrado con una flecha hacia arriba).", "ios3": "Elige «Añadir a pantalla de inicio» y pulsa Añadir.", "and1": "Abre esta página en Chrome.", "and2": "Pulsa el menú de los tres puntos (arriba a la derecha).", "and3": "Elige «Instalar aplicación» o «Añadir a pantalla de inicio».", "ok": "Entendido"}, "ca": {"ntit": "Benvingut a l'app nova", "ntxt": "Aquesta és l'adreça nova de la web de la Secció Sindical. Instal·la-la al mòbil i, si feies servir la d'abans, porta les teves dades.", "ninst": "Instal·lar l'app", "ntraer": "Portar les dades de l'app anterior", "nantes": "Si ja feies servir l'app d'abans, primer prem allà «{l}».", "itit": "Instal·lar l'app", "ios1": "Obre aquesta pàgina amb Safari.", "ios2": "Prem el botó Compartir (el quadrat amb una fletxa cap amunt).", "ios3": "Tria «Afegir a la pantalla d'inici» i prem Afegir.", "and1": "Obre aquesta pàgina amb Chrome.", "and2": "Prem el menú dels tres punts (a dalt a la dreta).", "and3": "Tria «Instal·lar l'aplicació» o «Afegir a la pantalla d'inici».", "ok": "Entesos"}, "en": {"ntit": "Welcome to the new app", "ntxt": "This is the new address of the union section's website. Install it on your phone and, if you used the old one, bring your data.", "ninst": "Install the app", "ntraer": "Bring my data from the old app", "nantes": "If you used the old app, first tap «{l}» there.", "itit": "Install the app", "ios1": "Open this page in Safari.", "ios2": "Tap the Share button (the square with an arrow pointing up).", "ios3": "Choose «Add to Home Screen» and tap Add.", "and1": "Open this page in Chrome.", "and2": "Tap the three-dot menu (top right).", "and3": "Choose «Install app» or «Add to Home screen».", "ok": "OK"}, "ro": {"ntit": "Bine ai venit în aplicația nouă", "ntxt": "Aceasta este adresa nouă a site-ului secției sindicale. Instaleaz-o pe telefon și, dacă o foloseai pe cea veche, adu-ți datele.", "ninst": "Instalează aplicația", "ntraer": "Aduc datele din aplicația veche", "nantes": "Dacă foloseai aplicația veche, apasă mai întâi acolo «{l}».", "itit": "Instalează aplicația", "ios1": "Deschide această pagină în Safari.", "ios2": "Apasă butonul Partajare (pătratul cu o săgeată în sus).", "ios3": "Alege «Adaugă pe ecranul principal» și apasă Adaugă.", "and1": "Deschide această pagină în Chrome.", "and2": "Apasă meniul cu trei puncte (sus în dreapta).", "and3": "Alege «Instalează aplicația» sau «Adaugă pe ecranul de pornire».", "ok": "Am înțeles"}, "ar": {"ntit": "مرحبًا بك في التطبيق الجديد", "ntxt": "هذا هو العنوان الجديد لموقع القسم النقابي. ثبّته على هاتفك، وإذا كنت تستخدم القديم فأحضر بياناتك.", "ninst": "تثبيت التطبيق", "ntraer": "أحضر بياناتي من التطبيق القديم", "nantes": "إذا كنت تستخدم التطبيق القديم، اضغط هناك أولًا «{l}».", "itit": "تثبيت التطبيق", "ios1": "افتح هذه الصفحة في Safari.", "ios2": "اضغط زر المشاركة (المربع مع سهم إلى الأعلى).", "ios3": "اختر «إضافة إلى الشاشة الرئيسية» واضغط إضافة.", "and1": "افتح هذه الصفحة في Chrome.", "and2": "اضغط قائمة النقاط الثلاث (أعلى اليمين).", "and3": "اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».", "ok": "حسنًا"}, "fr": {"ntit": "Bienvenue dans la nouvelle appli", "ntxt": "Voici la nouvelle adresse du site de la section syndicale. Installe-la sur ton téléphone et, si tu utilisais l'ancienne, récupère tes données.", "ninst": "Installer l'appli", "ntraer": "Récupérer mes données de l'ancienne appli", "nantes": "Si tu utilisais l'ancienne appli, appuie d'abord là-bas sur «{l}».", "itit": "Installer l'appli", "ios1": "Ouvre cette page dans Safari.", "ios2": "Appuie sur le bouton Partager (le carré avec une flèche vers le haut).", "ios3": "Choisis «Sur l'écran d'accueil» et appuie sur Ajouter.", "and1": "Ouvre cette page dans Chrome.", "and2": "Appuie sur le menu à trois points (en haut à droite).", "and3": "Choisis «Installer l'application» ou «Ajouter à l'écran d'accueil».", "ok": "Compris"}, "pt": {"ntit": "Bem-vindo à app nova", "ntxt": "Este é o endereço novo do site da secção sindical. Instala-a no telemóvel e, se usavas a antiga, traz os teus dados.", "ninst": "Instalar a app", "ntraer": "Trazer os meus dados da app antiga", "nantes": "Se já usavas a app antiga, primeiro carrega lá em «{l}».", "itit": "Instalar a app", "ios1": "Abre esta página no Safari.", "ios2": "Carrega no botão Partilhar (o quadrado com uma seta para cima).", "ios3": "Escolhe «Adicionar ao ecrã principal» e carrega em Adicionar.", "and1": "Abre esta página no Chrome.", "and2": "Carrega no menu dos três pontos (em cima à direita).", "and3": "Escolhe «Instalar aplicação» ou «Adicionar ao ecrã principal».", "ok": "Entendido"}, "de": {"ntit": "Willkommen in der neuen App", "ntxt": "Das ist die neue Adresse der Webseite der Gewerkschaftssektion. Installiere sie auf dem Handy und hole deine Daten, wenn du die alte benutzt hast.", "ninst": "App installieren", "ntraer": "Meine Daten aus der alten App holen", "nantes": "Wenn du die alte App benutzt hast, tippe dort zuerst auf «{l}».", "itit": "App installieren", "ios1": "Öffne diese Seite in Safari.", "ios2": "Tippe auf Teilen (das Quadrat mit dem Pfeil nach oben).", "ios3": "Wähle «Zum Home-Bildschirm» und tippe auf Hinzufügen.", "and1": "Öffne diese Seite in Chrome.", "and2": "Tippe auf das Menü mit den drei Punkten (oben rechts).", "and3": "Wähle «App installieren» oder «Zum Startbildschirm hinzufügen».", "ok": "Verstanden"}, "pl": {"ntit": "Witaj w nowej aplikacji", "ntxt": "To nowy adres strony sekcji związkowej. Zainstaluj ją w telefonie, a jeśli używałeś starej, przenieś swoje dane.", "ninst": "Zainstaluj aplikację", "ntraer": "Przywróć dane ze starej aplikacji", "nantes": "Jeśli używałeś starej aplikacji, najpierw naciśnij tam «{l}».", "itit": "Zainstaluj aplikację", "ios1": "Otwórz tę stronę w Safari.", "ios2": "Naciśnij przycisk Udostępnij (kwadrat ze strzałką w górę).", "ios3": "Wybierz «Do ekranu początkowego» i naciśnij Dodaj.", "and1": "Otwórz tę stronę w Chrome.", "and2": "Naciśnij menu z trzema kropkami (w prawym górnym rogu).", "and3": "Wybierz «Zainstaluj aplikację» lub «Dodaj do ekranu głównego».", "ok": "Rozumiem"}, "sr": {"ntit": "Добро дошао у нову апликацију", "ntxt": "Ово је нова адреса сајта синдикалне секције. Инсталирај је на телефон и, ако си користио стару, донеси своје податке.", "ninst": "Инсталирај апликацију", "ntraer": "Донеси податке из старе апликације", "nantes": "Ако си користио стару апликацију, прво тамо притисни «{l}».", "itit": "Инсталирај апликацију", "ios1": "Отвори ову страницу у Safari-ју.", "ios2": "Притисни дугме Дели (квадрат са стрелицом нагоре).", "ios3": "Изабери «Додај на почетни екран» и притисни Додај.", "and1": "Отвори ову страницу у Chrome-у.", "and2": "Притисни мени са три тачке (горе десно).", "and3": "Изабери «Инсталирај апликацију» или «Додај на почетни екран».", "ok": "Разумем"}};
  for (const k in TN) Object.assign(TX[k], TN[k]);
  // v234: textos de la ventana por pasos (qué hay aquí, qué trae el archivo y qué se ha traído)
  const TM = {"es": {"ptit": "Ya tienes datos en este móvil", "aqui": "En este móvil ya tienes:", "archivo": "El archivo trae:", "jtit": "Añadir lo del archivo a lo que ya tengo", "jsub": "No se borra nada. Si un mismo día o una misma entrada está en los dos sitios, se queda la de este móvil.", "stit": "Cambiar lo de aquí por lo del archivo", "ssub": "Lo de este móvil se cambia por lo del archivo. Si te equivocas, puedes deshacerlo.", "volver": "Volver", "traidos": "Traído a este móvil:", "recarga": "Al pulsar «Listo», la app se vuelve a abrir con tus datos.", "u_gan": "Días en Mis incentivos", "u_desc": "Descansos y jornadas en Mis descansos", "u_apar": "Aparcamientos guardados", "u_mue": "Muelles apuntados", "u_nom": "Nóminas guardadas", "u_hojas": "Fotos de hojas de trabajo", "u_fotos": "Fotos de muelles", "u_pru": "Notas y archivos de Mi carpeta de pruebas", "u_docs": "Fotos y archivos de Mis documentos", "u_reg": "Datos del Registro del conductor", "u_ajus": "Ajustes (letra, colores, idioma…)"}, "ca": {"ptit": "Ja tens dades en aquest mòbil", "aqui": "En aquest mòbil ja tens:", "archivo": "El fitxer porta:", "jtit": "Afegir el del fitxer al que ja tinc", "jsub": "No s'esborra res. Si un mateix dia o una mateixa entrada és als dos llocs, es queda la d'aquest mòbil.", "stit": "Canviar el d'aquí pel del fitxer", "ssub": "El d'aquest mòbil es canvia pel del fitxer. Si t'equivoques, ho pots desfer.", "volver": "Tornar", "traidos": "Portat a aquest mòbil:", "recarga": "En prémer «Fet», l'app es torna a obrir amb les teves dades.", "u_gan": "Dies a Els meus incentius", "u_desc": "Descansos i jornades a Els meus descansos", "u_apar": "Aparcaments desats", "u_mue": "Molls apuntats", "u_nom": "Nòmines desades", "u_hojas": "Fotos de fulls de treball", "u_fotos": "Fotos de molls", "u_pru": "Notes i arxius de La meva carpeta de proves", "u_docs": "Fotos i arxius dels Meus documents", "u_reg": "Dades del Registre del conductor", "u_ajus": "Ajustos (lletra, colors, idioma…)"}, "en": {"ptit": "You already have data on this phone", "aqui": "On this phone you already have:", "archivo": "The file has:", "jtit": "Add the file to what I already have", "jsub": "Nothing is deleted. If the same day or entry is in both places, the one on this phone stays.", "stit": "Replace what is here with the file", "ssub": "What is on this phone is replaced by the file. If you make a mistake, you can undo it.", "volver": "Back", "traidos": "Brought to this phone:", "recarga": "When you tap «Done», the app opens again with your data.", "u_gan": "Days in My bonuses", "u_desc": "Rest times and shifts in My rest times", "u_apar": "Saved parking places", "u_mue": "Saved loading docks", "u_nom": "Saved payslips", "u_hojas": "Photos of work sheets", "u_fotos": "Photos of loading docks", "u_pru": "Notes and files in My evidence folder", "u_docs": "Photos and files in My documents", "u_reg": "Driver log data", "u_ajus": "Settings (text size, colours, language…)"}, "ro": {"ptit": "Ai deja date pe acest telefon", "aqui": "Pe acest telefon ai deja:", "archivo": "Fișierul aduce:", "jtit": "Adaug ce e în fișier la ce am deja", "jsub": "Nu se șterge nimic. Dacă aceeași zi sau aceeași intrare e în ambele locuri, rămâne cea de pe acest telefon.", "stit": "Schimb ce e aici cu ce e în fișier", "ssub": "Ce e pe acest telefon se schimbă cu ce e în fișier. Dacă greșești, poți anula.", "volver": "Înapoi", "traidos": "Adus pe acest telefon:", "recarga": "Când apeși «Gata», aplicația se redeschide cu datele tale.", "u_gan": "Zile în Bonusurile mele", "u_desc": "Pauze și ture în Pauzele mele", "u_apar": "Parcări salvate", "u_mue": "Rampe notate", "u_nom": "Fluturași salvați", "u_hojas": "Poze cu foi de lucru", "u_fotos": "Poze cu rampe", "u_pru": "Note și fișiere din Dosarul meu de dovezi", "u_docs": "Poze și fișiere din Documentele mele", "u_reg": "Date din Registrul șoferului", "u_ajus": "Setări (litere, culori, limbă…)"}, "ar": {"ptit": "لديك بيانات في هذا الهاتف", "aqui": "في هذا الهاتف لديك بالفعل:", "archivo": "الملف يحتوي على:", "jtit": "أضف ما في الملف إلى ما لديّ", "jsub": "لا يُحذف شيء. إذا كان اليوم نفسه أو الإدخال نفسه في المكانين، يبقى ما في هذا الهاتف.", "stit": "استبدل ما هنا بما في الملف", "ssub": "ما في هذا الهاتف يُستبدل بما في الملف. إذا أخطأت، يمكنك التراجع.", "volver": "رجوع", "traidos": "ما تم نقله إلى هذا الهاتف:", "recarga": "عند الضغط على «تم»، يُفتح التطبيق من جديد ببياناتك.", "u_gan": "أيام في حوافزي", "u_desc": "فترات الراحة والدوامات في فترات راحتي", "u_apar": "مواقف محفوظة", "u_mue": "أرصفة تحميل مسجّلة", "u_nom": "كشوف رواتب محفوظة", "u_hojas": "صور أوراق العمل", "u_fotos": "صور أرصفة التحميل", "u_pru": "ملاحظات وملفات مجلد أدلتي", "u_docs": "صور وملفات مستنداتي", "u_reg": "بيانات سجل السائق", "u_ajus": "الإعدادات (الخط، الألوان، اللغة…)"}, "fr": {"ptit": "Tu as déjà des données sur ce téléphone", "aqui": "Sur ce téléphone, tu as déjà :", "archivo": "Le fichier contient :", "jtit": "Ajouter le fichier à ce que j'ai déjà", "jsub": "Rien n'est effacé. Si un même jour ou une même entrée est aux deux endroits, celle de ce téléphone reste.", "stit": "Remplacer ce qui est ici par le fichier", "ssub": "Ce qui est sur ce téléphone est remplacé par le fichier. Si tu te trompes, tu peux annuler.", "volver": "Retour", "traidos": "Transféré sur ce téléphone :", "recarga": "Quand tu appuies sur «Terminé», l'appli se rouvre avec tes données.", "u_gan": "Jours dans Mes primes", "u_desc": "Repos et journées dans Mes repos", "u_apar": "Parkings enregistrés", "u_mue": "Quais notés", "u_nom": "Fiches de paie enregistrées", "u_hojas": "Photos de feuilles de travail", "u_fotos": "Photos de quais", "u_pru": "Notes et fichiers de Mon dossier de preuves", "u_docs": "Photos et fichiers de Mes documents", "u_reg": "Données du Registre du conducteur", "u_ajus": "Réglages (texte, couleurs, langue…)"}, "pt": {"ptit": "Já tens dados neste telemóvel", "aqui": "Neste telemóvel já tens:", "archivo": "O ficheiro traz:", "jtit": "Juntar o do ficheiro ao que já tenho", "jsub": "Não se apaga nada. Se o mesmo dia ou a mesma entrada estiver nos dois sítios, fica a deste telemóvel.", "stit": "Trocar o que está aqui pelo do ficheiro", "ssub": "O que está neste telemóvel é trocado pelo do ficheiro. Se te enganares, podes desfazer.", "volver": "Voltar", "traidos": "Trazido para este telemóvel:", "recarga": "Ao carregar em «Pronto», a app volta a abrir com os teus dados.", "u_gan": "Dias em Os meus incentivos", "u_desc": "Descansos e jornadas em Os meus descansos", "u_apar": "Estacionamentos guardados", "u_mue": "Cais apontados", "u_nom": "Recibos de vencimento guardados", "u_hojas": "Fotos de folhas de trabalho", "u_fotos": "Fotos de cais", "u_pru": "Notas e ficheiros da Minha pasta de provas", "u_docs": "Fotos e ficheiros dos Meus documentos", "u_reg": "Dados do Registo do condutor", "u_ajus": "Definições (letra, cores, idioma…)"}, "de": {"ptit": "Auf diesem Handy sind schon Daten", "aqui": "Auf diesem Handy hast du schon:", "archivo": "Die Datei enthält:", "jtit": "Die Datei zu dem hinzufügen, was ich schon habe", "jsub": "Es wird nichts gelöscht. Ist derselbe Tag oder Eintrag an beiden Stellen, bleibt der von diesem Handy.", "stit": "Das hier durch die Datei ersetzen", "ssub": "Was auf diesem Handy ist, wird durch die Datei ersetzt. Wenn du dich irrst, kannst du es rückgängig machen.", "volver": "Zurück", "traidos": "Auf dieses Handy geholt:", "recarga": "Wenn du auf «Fertig» tippst, öffnet sich die App neu mit deinen Daten.", "u_gan": "Tage in Meine Prämien", "u_desc": "Pausen und Schichten in Meine Pausen", "u_apar": "Gespeicherte Parkplätze", "u_mue": "Notierte Laderampen", "u_nom": "Gespeicherte Lohnabrechnungen", "u_hojas": "Fotos von Arbeitsblättern", "u_fotos": "Fotos von Laderampen", "u_pru": "Notizen und Dateien in Mein Beweisordner", "u_docs": "Fotos und Dateien in Meine Dokumente", "u_reg": "Daten des Fahrerprotokolls", "u_ajus": "Einstellungen (Schrift, Farben, Sprache…)"}, "pl": {"ptit": "Na tym telefonie masz już dane", "aqui": "Na tym telefonie masz już:", "archivo": "Plik zawiera:", "jtit": "Dodaj dane z pliku do tego, co już mam", "jsub": "Nic nie jest usuwane. Jeśli ten sam dzień lub wpis jest w obu miejscach, zostaje ten z tego telefonu.", "stit": "Zamień dane z tego telefonu na dane z pliku", "ssub": "To, co jest na tym telefonie, zostaje zamienione na dane z pliku. Jeśli się pomylisz, możesz to cofnąć.", "volver": "Wstecz", "traidos": "Przeniesiono na ten telefon:", "recarga": "Gdy naciśniesz «Gotowe», aplikacja otworzy się ponownie z twoimi danymi.", "u_gan": "Dni w Moich premiach", "u_desc": "Przerwy i zmiany w Moich przerwach", "u_apar": "Zapisane parkingi", "u_mue": "Zapisane rampy", "u_nom": "Zapisane paski wypłaty", "u_hojas": "Zdjęcia kart pracy", "u_fotos": "Zdjęcia ramp", "u_pru": "Notatki i pliki z Mojego folderu dowodów", "u_docs": "Zdjęcia i pliki z Moich dokumentów", "u_reg": "Dane z Rejestru kierowcy", "u_ajus": "Ustawienia (litery, kolory, język…)"}, "sr": {"ptit": "Већ имаш податке на овом телефону", "aqui": "На овом телефону већ имаш:", "archivo": "Датотека доноси:", "jtit": "Додај оно из датотеке ономе што већ имам", "jsub": "Ништа се не брише. Ако је исти дан или исти унос на оба места, остаје онај са овог телефона.", "stit": "Замени ово овде оним из датотеке", "ssub": "Оно што је на овом телефону мења се оним из датотеке. Ако погрешиш, можеш да поништиш.", "volver": "Назад", "traidos": "Донето на овај телефон:", "recarga": "Када притиснеш «Готово», апликација се поново отвара са твојим подацима.", "u_gan": "Дани у Мојим бонусима", "u_desc": "Паузе и смене у Мојим паузама", "u_apar": "Сачувани паркинзи", "u_mue": "Забележене рампе", "u_nom": "Сачуване платне листе", "u_hojas": "Слике радних листова", "u_fotos": "Слике рампи", "u_pru": "Белешке и датотеке из Моје фасцикле доказа", "u_docs": "Слике и датотеке из Мојих докумената", "u_reg": "Подаци из Евиденције возача", "u_ajus": "Подешавања (слова, боје, језик…)"}};
  for (const k in TM) Object.assign(TX[k], TM[k]);
  // v237: aviso que se pliega (nunca se quita) y botón «App nueva» del encabezado
  const TC = {"es": {"bsub": "Pasa tus datos con un archivo y sigue usando la app en la dirección nueva.", "bplegar": "Hacer pequeño el aviso", "bver": "Ver", "cab_v": "App nueva", "cab_n": "Instalar", "cab_d": "Mis datos", "cab_tv": "Ir a la app nueva y pasar mis datos", "cab_tn": "Instalar la app y traer mis datos"}, "ca": {"bsub": "Passa les teves dades amb un fitxer i continua fent servir l'app a l'adreça nova.", "bplegar": "Fer petit l'avís", "bver": "Veure", "cab_v": "App nova", "cab_n": "Instal·lar", "cab_d": "Les meves dades", "cab_tv": "Anar a l'app nova i passar les meves dades", "cab_tn": "Instal·lar l'app i portar les meves dades"}, "en": {"bsub": "Move your data with a file and keep using the app at the new address.", "bplegar": "Make the notice smaller", "bver": "Show", "cab_v": "New app", "cab_n": "Install", "cab_d": "My data", "cab_tv": "Go to the new app and move my data", "cab_tn": "Install the app and bring my data"}, "ro": {"bsub": "Mută-ți datele cu un fișier și folosește în continuare aplicația la adresa nouă.", "bplegar": "Micșorează anunțul", "bver": "Vezi", "cab_v": "App nouă", "cab_n": "Instalează", "cab_d": "Datele mele", "cab_tv": "Mergi la aplicația nouă și mută-ți datele", "cab_tn": "Instalează aplicația și adu-ți datele"}, "ar": {"bsub": "انقل بياناتك بملف واستمر في استخدام التطبيق على العنوان الجديد.", "bplegar": "تصغير التنبيه", "bver": "عرض", "cab_v": "التطبيق الجديد", "cab_n": "تثبيت", "cab_d": "بياناتي", "cab_tv": "اذهب إلى التطبيق الجديد وانقل بياناتي", "cab_tn": "ثبّت التطبيق وأحضر بياناتي"}, "fr": {"bsub": "Transfère tes données avec un fichier et continue d'utiliser l'appli à la nouvelle adresse.", "bplegar": "Réduire l'avis", "bver": "Voir", "cab_v": "Nouvelle appli", "cab_n": "Installer", "cab_d": "Mes données", "cab_tv": "Aller à la nouvelle appli et transférer mes données", "cab_tn": "Installer l'appli et récupérer mes données"}, "pt": {"bsub": "Passa os teus dados com um ficheiro e continua a usar a app no endereço novo.", "bplegar": "Tornar o aviso pequeno", "bver": "Ver", "cab_v": "App nova", "cab_n": "Instalar", "cab_d": "Os meus dados", "cab_tv": "Ir para a app nova e passar os meus dados", "cab_tn": "Instalar a app e trazer os meus dados"}, "de": {"bsub": "Übertrage deine Daten mit einer Datei und nutze die App weiter unter der neuen Adresse.", "bplegar": "Hinweis verkleinern", "bver": "Zeigen", "cab_v": "Neue App", "cab_n": "Installieren", "cab_d": "Meine Daten", "cab_tv": "Zur neuen App gehen und meine Daten übertragen", "cab_tn": "App installieren und meine Daten holen"}, "pl": {"bsub": "Przenieś swoje dane plikiem i dalej korzystaj z aplikacji pod nowym adresem.", "bplegar": "Zmniejsz komunikat", "bver": "Pokaż", "cab_v": "Nowa aplikacja", "cab_n": "Zainstaluj", "cab_d": "Moje dane", "cab_tv": "Przejdź do nowej aplikacji i przenieś dane", "cab_tn": "Zainstaluj aplikację i przywróć dane"}, "sr": {"bsub": "Пренеси податке датотеком и настави да користиш апликацију на новој адреси.", "bplegar": "Смањи обавештење", "bver": "Прикажи", "cab_v": "Нова апликација", "cab_n": "Инсталирај", "cab_d": "Моји подаци", "cab_tv": "Иди на нову апликацију и пренеси податке", "cab_tn": "Инсталирај апликацију и донеси податке"}};
  for (const k in TC) Object.assign(TX[k], TC[k]);
  const idi = () => { const v = typeof miIdioma === "function" ? miIdioma() : ""; return TX[v] ? v : "es"; };
  const t = (k, d) => { let s = (TX[idi()] || TX.es)[k] || TX.es[k] || k; if (d) for (const x in d) s = s.replace("{" + x + "}", d[x]); return s; };
  const ec = (s) => (typeof esc === "function" ? esc(s) : String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));

  /* ---------- IndexedDB ---------- */
  // Se abre con la versión 1 y, si hace falta, se crea el almacén igual que lo hace la herramienta: así nunca queda una
  // base vacía sin su almacén (que rompería la herramienta).
  const abre = (nombre, almacen) => new Promise((ok, mal) => {
    try { const r = indexedDB.open(nombre, 1);
      r.onupgradeneeded = () => { const db = r.result, es = ESQUEMA[nombre] || { [almacen]: null };
        for (const [a, kp] of Object.entries(es)) if (!db.objectStoreNames.contains(a)) db.createObjectStore(a, kp ? { keyPath: kp } : undefined); };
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
  // En los almacenes con keyPath la clave va dentro del valor: se guarda sin clave aparte (si no, el navegador da error)
  const ponVarios = (nombre, almacen, filas) => op(nombre, almacen, "readwrite", st => { filas.forEach(f => st.keyPath ? st.put(f.v) : st.put(f.v, f.k)); });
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
        // v276: además de fotos, los PDF y documentos de Mi carpeta de pruebas y Mis documentos. Nunca se pintan como página.
        if (!/^(image\/(jpeg|png|webp|gif|heic|heif)|application\/(pdf|msword|octet-stream|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)|text\/plain)?$/.test(v.tipo || "")) throw new Error("tipo");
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
    for (const [nombre, [base, almacen]] of Object.entries(BASES)) {
      try { const filas = await leeTodo(base, almacen); if (filas.length) idb[nombre] = await Promise.all(filas.map(async f => ({ k: f.k, v: await plano(f.v) }))); } catch (_) {}
    }
    return { app: APP, formato: FORMATO, creado: new Date().toISOString(), desde: location.hostname, ls, idb, marcas: marcasCuenta() };
  }
  /* v238 (lo pidió Lorena): para no contar dos veces al que se muda. El archivo apunta solo qué día, semana y mes ya se
     contó este móvil (fechas, nada que identifique a nadie). Al traerlo en la dirección nueva, si coinciden con hoy, esta
     semana o este mes, se avisa al contador de que ese móvil ya estaba contado y el total no lo suma dos veces. */
  const RE_MARCA = { dia: /^ccoo-dia-(\d{4}-\d\d-\d\d)$/, sem: /^ccoo-sem-(\d{4}-\d\d-\d\d)$/, mes: /^ccoo-mes-(\d{4}-\d\d)$/ };
  function marcasCuenta() {
    const m = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i) || "";
      for (const [n, re] of Object.entries(RE_MARCA)) { const x = re.exec(k); if (x) m[n] = x[1]; } } } catch (_) {}
    return m;
  }
  const ahoraCuenta = () => { const d = new Date(), dos = (n) => String(n).padStart(2, "0"), iso = (x) => `${x.getFullYear()}-${dos(x.getMonth() + 1)}-${dos(x.getDate())}`;
    const lunes = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); return { dia: iso(d), sem: iso(lunes), mes: iso(d).slice(0, 7) }; };
  // Suma al contador de la mudanza (cuántos se llevan y cuántos traen los datos). Sin datos personales; nunca en el panel.
  const cuentaMudanza = (tipo, marcas) => {
    try { if ((typeof ES_ADMIN !== "undefined" && ES_ADMIN) || typeof sb === "undefined" || !sb) return;
      const a = ahoraCuenta(), m = marcas || {};
      sb.rpc("contar_mudanza", { p_tipo: tipo, p_dia: m.dia === a.dia, p_semana: m.sem === a.sem, p_mes: m.mes === a.mes }).then(() => {}, () => {});
    } catch (_) {}
  };
  async function llevar(msg) {
    msg(t("trabajando"));
    const d = await junta();
    if (!Object.keys(d.ls).length && !Object.keys(d.idb).length) { msg(t("vacio")); return; }
    const hoy = new Date(), f = `mis-datos-ccoo-${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}.json`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: "application/json" })); a.download = f;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    msg(t("guardado", { f }), "ok"); cuentaMudanza("llevar");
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
    const marcas = {};
    if (d.marcas && typeof d.marcas === "object") for (const n of ["dia", "sem", "mes"]) { const v = d.marcas[n]; if (typeof v === "string" && /^\d{4}-\d\d(-\d\d)?$/.test(v)) marcas[n] = v; }
    return { ls, idb, marcas };
  }
  // v234 (lo pidió Lorena): solo cuenta como «ya tienes datos» lo que el conductor apunta de verdad. Los ajustes, marcas
  // (bienvenida, visto, votos…) y lo que las herramientas guardan solas al abrirse NO cuentan: si solo hay eso, se trae sin
  // preguntar. Para cada herramienta: cómo se cuentan sus entradas y dónde están (listas con id o mapas por fecha).
  const js = (s) => { try { return JSON.parse(s); } catch (_) { return null; } };
  const na = (a) => Array.isArray(a) ? a.length : 0;
  const lleno = (v) => v != null && v !== "" && v !== false && !(typeof v === "object" && !Object.keys(v).length);
  const REALES = {
    "ccoo-ganancias": { u: "u_gan", mapas: ["dias", "libres", "precio", "oculto", "fijo"],
      cuenta: (d) => new Set([...Object.keys(d?.dias || {}).filter(f => lleno(d.dias[f])), ...Object.keys(d?.libres || {}).filter(f => d.libres[f])]).size },
    "ccoo-descansos": { u: "u_desc", listas: ["lista", "jornadas"], cuenta: (d) => na(d?.lista) + na(d?.jornadas) },
    "ccoo-aparcar-mios": { u: "u_apar", raiz: true, cuenta: (d) => na(d) },
    "ccoo-muelles": { u: "u_mue", listas: ["fichas"], cuenta: (d) => na(d?.fichas) },
    "ccoo-nominas": { u: "u_nom", listas: ["lista"], cuenta: (d) => na(d?.lista) },
    // v276: Registro del conductor y Mis documentos (al juntar, se suman las entradas y el contador «seq» no retrocede)
    "ccoo-registro": { u: "u_reg", listas: ["log"], cuenta: (d) => na(d?.log) },
    "ccoo-misdocs": { u: "u_docs", listas: ["docs"], cuenta: (d) => na(d?.docs) },
  };
  const U_IDB = { "ccoo-ganancias-hojas": "u_hojas", "ccoo-muelles-fotos": "u_fotos", "ccoo-misdocs-fotos": "u_docs", "ccoo-pruebas/notas": "u_pru",
    "ccoo-pruebas/archivos": "u_pru", "ccoo-registro-copia/kv": "u_reg", "ccoo-registro-copia/p": "u_reg", "ccoo-ruta/p": "u_reg" };
  const cuenta = (k, s) => { const d = s == null ? null : js(s); return d && typeof d === "object" ? REALES[k].cuenta(d) : 0; };
  const aqui = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  // Juntar por entradas: de las listas, las del archivo que aquí no están (por id, o iguales si no tienen id); de los mapas
  // (días), los días que aquí no hay o están vacíos. Lo de este móvil manda si está en los dos sitios.
  const idDe = (x) => x && typeof x === "object" && x.id != null ? "i" + x.id : "j" + JSON.stringify(x);
  const porId = (a, f) => { a = Array.isArray(a) ? a : []; const ya = new Set(a.map(idDe)); return a.concat((Array.isArray(f) ? f : []).filter(x => !ya.has(idDe(x)))); };
  const porClave = (a, f) => { const o = a && typeof a === "object" && !Array.isArray(a) ? { ...a } : {};
    if (f && typeof f === "object" && !Array.isArray(f)) for (const k of Object.keys(f)) if (!lleno(o[k])) o[k] = f[k]; return o; };
  function mezcla(k, sAqui, sFuera) {
    const r = REALES[k], a = js(sAqui), f = js(sFuera);
    if (!f || typeof f !== "object") return sAqui;
    if (!a || typeof a !== "object" || !r.cuenta(a)) return sFuera; // aquí no había nada de verdad: lo del archivo entero
    if (r.raiz) return JSON.stringify(porId(a, f));
    const o = { ...a };
    (r.listas || []).forEach(c => { o[c] = porId(a[c], f[c]); });
    (r.mapas || []).forEach(c => { o[c] = porClave(a[c], f[c]); });
    if ("seq" in o || "seq" in f) o.seq = Math.max(Number(a.seq) || 0, Number(f.seq) || 0);
    return JSON.stringify(o);
  }
  // Qué hay de verdad aquí y en el archivo, por herramienta ({u_gan: 12, …})
  async function resumen(d) {
    const aquiN = {}, archN = {};
    for (const k of Object.keys(REALES)) { const x = cuenta(k, aqui(k)); if (x) aquiN[REALES[k].u] = x; if (k in d.ls) { const y = cuenta(k, d.ls[k]); if (y) archN[REALES[k].u] = y; } }
    for (const [nombre, [base, almacen]] of Object.entries(BASES)) {
      const x = (await leeTodo(base, almacen).catch(() => [])).length, u = U_IDB[nombre]; if (x) aquiN[u] = (aquiN[u] || 0) + x;
      if (d.idb[nombre]?.length) archN[u] = (archN[u] || 0) + d.idb[nombre].length;
    }
    return { aquiN, archN, choca: Object.keys(archN).some(u => aquiN[u]), nadaAqui: !Object.keys(aquiN).length };
  }
  // Copia de lo que había antes de traer (para «Deshacer»): en IndexedDB, que tiene más sitio que localStorage
  const COPIA = ["ccoo-mudanza", "antes"];
  async function guardaAntes(d, modo) {
    const antes = { cuando: Date.now(), ls: {}, idb: {} };
    for (const k of Object.keys(d.ls)) { let v = null; try { v = localStorage.getItem(k); } catch (_) {} antes.ls[k] = v; }
    for (const nombre of Object.keys(d.idb)) {
      const aqui = await leeTodo(...BASES[nombre]).catch(() => []), mapa = new Map(aqui.map(f => [String(f.k), f]));
      antes.idb[nombre] = d.idb[nombre].map(f => mapa.has(String(f.k)) ? { k: f.k, v: mapa.get(String(f.k)).v, habia: true } : { k: f.k, habia: false });
    }
    antes.modo = modo;
    await op(COPIA[0], COPIA[1], "readwrite", st => st.put(antes, "ultima"));
  }
  const leeAntes = () => op(COPIA[0], COPIA[1], "readonly", st => st.get("ultima")).catch(() => null);
  // Devuelve lo que ha cambiado en este móvil, por herramienta ({u_gan: 12, u_ajus: true…})
  async function escribe(d, modo) {
    const hecho = {}, suma = (u, n) => { if (n > 0) hecho[u] = (hecho[u] || 0) + n; };
    for (const k of Object.keys(d.ls)) {
      const ya = aqui(k); let nuevo = d.ls[k];
      if (REALES[k]) {
        if (modo === "juntar" && ya != null) nuevo = mezcla(k, ya, nuevo);
        else if (ya != null && cuenta(k, ya) && !cuenta(k, nuevo)) continue; // nunca cambiar algo con datos por algo vacío
      } else if (modo === "juntar" && ya != null && !AJUSTES.test(k)) continue; // otras cosas: se queda lo de aquí
      if (ya === nuevo) continue;
      localStorage.setItem(k, nuevo);
      if (REALES[k]) suma(REALES[k].u, modo === "juntar" ? cuenta(k, nuevo) - cuenta(k, ya) : cuenta(k, nuevo)); else hecho.u_ajus = true;
    }
    for (const nombre of Object.keys(d.idb)) {
      let filas = d.idb[nombre];
      if (modo === "juntar") { const ya = await leeTodo(...BASES[nombre]).catch(() => []), ks = new Set(ya.map(f => String(f.k))); filas = filas.filter(f => !ks.has(String(f.k))); }
      if (filas.length) { await ponVarios(...BASES[nombre], filas); suma(U_IDB[nombre], filas.length); }
    }
    return hecho;
  }
  async function deshacer() {
    const a = await leeAntes(); if (!a) return false;
    for (const k of Object.keys(a.ls || {})) { try { a.ls[k] == null ? localStorage.removeItem(k) : localStorage.setItem(k, a.ls[k]); } catch (_) {} }
    for (const nombre of Object.keys(a.idb || {})) {
      if (!Object.hasOwn(BASES, nombre)) continue;
      const habia = a.idb[nombre].filter(f => f.habia), nuevas = a.idb[nombre].filter(f => !f.habia).map(f => f.k);
      if (nuevas.length) await borraVarios(...BASES[nombre], nuevas);
      if (habia.length) await ponVarios(...BASES[nombre], habia);
    }
    await op(COPIA[0], COPIA[1], "readwrite", st => st["del" + "ete"]("ultima"));
    return true;
  }

  /* ---------- Ventana ---------- */
  // v234 (lo pidió Lorena): por pasos. Arriba, el título y una × que siempre se ve; en medio, solo el paso de ahora (inicio,
  // pregunta o hecho), que es lo único que se desplaza; abajo, el botón de cerrar o «Listo». Se cierra también con Esc y con
  // el botón Atrás del móvil (una entrada en el historial mientras está abierta).
  let alAtras = null;
  const ORDEN = ["u_gan", "u_desc", "u_apar", "u_mue", "u_nom", "u_hojas", "u_fotos", "u_pru", "u_docs", "u_reg", "u_ajus"];
  const listaHTML = (o) => ORDEN.filter(u => o[u]).map(u => `<li><span>${ec(t(u))}</span>${o[u] === true ? "" : `<b>${ec(String(o[u]))}</b>`}</li>`).join("");
  function abrir(enfoque) {
    document.querySelectorAll(".modal-velo").forEach(x => x.remove());
    if (alAtras) { removeEventListener("popstate", alAtras); alAtras = null; }
    const v = document.createElement("div"); v.className = "modal-velo mud-velo";
    const ar = idi() === "ar";
    const ops = `<option value="">Español</option>` + Object.entries(window.IDIOMAS || {}).map(([k, n]) => `<option value="${ec(k)}">${ec(n)}</option>`).join("");
    v.innerHTML = `<div class="modal mudanza" role="dialog" aria-modal="true" aria-labelledby="mud-tit" lang="${ar ? "ar" : idi()}" dir="${ar ? "rtl" : "ltr"}" data-paso="inicio">
      <div class="mud-cab"><h2 id="mud-tit">${ec(t("titulo"))}</h2>
        <button type="button" class="mud-x" data-cerrar aria-label="${ec(t("cerrar"))}" title="${ec(t("cerrar"))}">×</button></div>
      <div class="mud-cuerpo">
        <section class="mud-paso mud-inicio" data-p="inicio">
          <label class="mud-idioma"><span translate="no">${ec(t("idioma"))}</span><select id="mud-idioma">${ops}</select></label>
          <p class="mud-intro">${ec(t("intro"))}</p>
          <h3>${ec(t("como"))}</h3>
          <ol class="mud-pasos"><li>${ec(t("p1"))}</li><li>${ec(t("p2"))}</li><li>${ec(t("p3"))}</li></ol>
          <div class="mud-botones">
            <button type="button" class="btn${enfoque === "traer" ? " sec" : ""}" data-mud="llevar">${ec(t("llevar"))}</button>
            <button type="button" class="btn${enfoque === "traer" ? "" : " sec"}" data-mud="traer">${ec(t("traer"))}</button>
            <input type="file" accept=".json,application/json" hidden id="mud-archivo">
            ${ES_VIEJA ? `<a class="btn sec mud-ir" href="${ec(URL_NUEVA)}" target="_blank" rel="noopener">${ec(t("bir"))}: derechoenruta.app</a>` : ""}
          </div>
        </section>
        <section class="mud-paso mud-pregunta" data-p="pregunta" hidden>
          <h3 tabindex="-1">${ec(t("ptit"))}</h3>
          <div class="mud-listas">
            <div class="mud-caja"><p>${ec(t("aqui"))}</p><ul class="mud-lista" data-l="aqui"></ul></div>
            <div class="mud-caja"><p>${ec(t("archivo"))}</p><ul class="mud-lista" data-l="archivo"></ul></div>
          </div>
          <button type="button" class="btn mud-op" data-mud="juntar"><b>${ec(t("jtit"))}</b><small>${ec(t("jsub"))}</small></button>
          <button type="button" class="btn sec mud-op" data-mud="sustituir"><b>${ec(t("stit"))}</b><small>${ec(t("ssub"))}</small></button>
          <button type="button" class="btn sec mud-volver" data-mud="cancelar">${ec(t("volver"))}</button>
        </section>
        <section class="mud-paso mud-hecho" data-p="hecho" hidden>
          <h3 tabindex="-1">${ec(t("traido"))}</h3>
          <div class="mud-caja"><p>${ec(t("traidos"))}</p><ul class="mud-lista" data-l="hecho"></ul></div>
          <p class="mud-nota">${ec(t("recarga"))}</p>
        </section>
        <p class="msg mud-msg" role="status" aria-live="polite"></p>
        <button type="button" class="btn sec mud-deshacer" data-mud="deshacer" hidden>${ec(t("deshacer"))}</button>
      </div>
      <div class="mud-pie"><button type="button" class="btn sec" data-cerrar data-pie>${ec(t("cerrar"))}</button></div></div>`;
    const $m = (s) => v.querySelector(s), msg = (txt, cls) => { const m = $m(".mud-msg"); m.textContent = txt; m.className = "msg mud-msg" + (cls ? " " + cls : ""); };
    const paso = (p, foco) => {
      $m(".mudanza").dataset.paso = p;
      v.querySelectorAll(".mud-paso").forEach(x => { x.hidden = x.dataset.p !== p; });
      $m(".mud-cuerpo").scrollTop = 0;
      if (foco) $m(foco)?.focus();
    };
    $m("#mud-idioma").value = idi() === "es" ? "" : idi();
    let pendiente = null, recargar = false, cerrada = false;
    const listo = () => { recargar = true; const b = $m("[data-pie]"); b.textContent = t("listo"); b.classList.remove("sec"); };
    leeAntes().then(a => { if (a) $m(".mud-deshacer").hidden = false; });
    $m("#mud-idioma").onchange = (e) => { if (typeof ponMiIdioma === "function") ponMiIdioma(e.target.value); abrir(enfoque); banda(); botonCab(); };
    const cierra = (porAtras) => {
      if (cerrada) return; cerrada = true; v.remove();
      if (alAtras) { removeEventListener("popstate", alAtras); alAtras = null; }
      const fin = () => { if (recargar) location.reload(); };
      if (!porAtras && history.state && history.state.mudanza) { addEventListener("popstate", fin, { once: true }); history.back(); } else fin();
    };
    const trae = async (modo) => {
      msg(t("trabajando"));
      try { await guardaAntes(pendiente, modo); const marcas = pendiente.marcas; const hecho = await escribe(pendiente, modo); pendiente = null;
        if (ES_NUEVA) cuentaMudanza("traer", marcas);
        if (!Object.keys(hecho).length) { paso("inicio"); msg(t("nada"), "ok"); return; }
        $m("[data-l='hecho']").innerHTML = listaHTML(hecho);
        paso("hecho", ".mud-hecho h3"); msg(t("traido"), "ok"); $m(".mud-msg").classList.add("sr-only");
        $m(".mud-deshacer").hidden = false; listo();
      } catch (_) { paso("inicio"); msg(t("error"), "err"); leeAntes().then(a => { if (a) $m(".mud-deshacer").hidden = false; }); }
    };
    $m("#mud-archivo").onchange = async (e) => {
      const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
      if (f.size > MAX_ARCHIVO) { msg(t("grande"), "err"); return; }
      msg(t("trabajando"));
      try { pendiente = valida(JSON.parse(await f.text())); } catch (_) { pendiente = null; msg(t("malo"), "err"); return; }
      const r = await resumen(pendiente);
      if (r.nadaAqui) return trae("sustituir");   // la app nueva no tiene nada tuyo: se trae directamente
      if (!r.choca) return trae("juntar");        // hay datos, pero de otras herramientas: se añade sin pisar nada
      msg("");
      $m("[data-l='aqui']").innerHTML = listaHTML(r.aquiN);
      $m("[data-l='archivo']").innerHTML = listaHTML(r.archN);
      paso("pregunta", "[data-mud='juntar']");
    };
    v.onclick = async (e) => {
      const b = e.target.closest("[data-mud]");
      if (b) { const q = b.dataset.mud;
        if (q === "llevar") { try { await llevar(msg); } catch (_) { msg(t("error"), "err"); } }
        else if (q === "traer") $m("#mud-archivo").click();
        else if (q === "juntar" || q === "sustituir") trae(q);
        else if (q === "cancelar") { pendiente = null; msg(""); paso("inicio", "[data-mud='traer']"); }
        else if (q === "deshacer") { msg(t("trabajando")); try { if (await deshacer()) { paso("inicio"); msg(t("deshecho"), "ok"); $m(".mud-deshacer").hidden = true; listo(); } } catch (_) { msg(t("error"), "err"); } }
        return; }
      if (e.target === v || e.target.closest("[data-cerrar]")) cierra(false);
    };
    v.addEventListener("keydown", (e) => { if (e.key === "Escape") cierra(false); });
    document.body.appendChild(v);
    try { if (!(history.state && history.state.mudanza)) history.pushState({ ...(history.state || {}), mudanza: 1 }, ""); } catch (_) {}
    alAtras = () => cierra(true); addEventListener("popstate", alAtras);
    $m(enfoque === "traer" ? "[data-mud='traer']" : "[data-mud='llevar']").focus({ preventScroll: true });
  }

  /* ---------- Aviso de dirección nueva (solo en la dirección de siempre) ---------- */
  // v237 (lo pidió Lorena): el aviso ya no se quita nunca, ni al cerrarlo ni al llevarse los datos. Como mucho se
  // pliega en una franja fina que sigue a la vista («Ver» lo vuelve a abrir). El «cerrado» de antes cuenta como plegado.
  const plegado = () => { try { return !!localStorage.getItem("ccoo-aviso-dominio"); } catch (_) { return false; } };
  function banda() {
    if (!ES_VIEJA || window.WEB_SINDICATO) return; // v276: en la web del sindicato lo explica el aviso de Zona Conductores (app.js)
    let b = document.getElementById("banda-dominio");
    if (!b) {
      b = document.createElement("div"); b.id = "banda-dominio"; b.className = "banda-dominio"; b.setAttribute("role", "region");
      const sitio = document.getElementById("principal");
      sitio ? sitio.prepend(b) : document.body.prepend(b);
    }
    const pl = plegado(); b.classList.toggle("plegada", pl); b.setAttribute("aria-label", t("banda"));
    if (idi() === "ar") b.dir = "rtl"; else b.removeAttribute("dir");
    b.innerHTML = pl
      ? `<p class="bd-tit"><span class="bd-ic">${typeof icono === "function" ? icono("movil") : ""}</span><span>${ec(t("banda"))}</span></p>
        <button type="button" class="btn bd-ver" data-bd="ver" aria-expanded="false">${ec(t("bver"))}</button>`
      : `<div class="bd-txt"><p class="bd-tit"><span class="bd-ic">${typeof icono === "function" ? icono("movil") : ""}</span><span>${ec(t("banda"))}</span></p>
        <p class="bd-sub">${ec(t("bsub"))}</p></div>
        <div class="bd-acciones"><button type="button" class="btn" data-mudanza>${ec(t("bcomo"))}</button>
        <a class="btn sec" href="${ec(URL_NUEVA)}" target="_blank" rel="noopener">${ec(t("bir"))}</a></div>
        <button type="button" class="bd-cerrar" data-bd="plegar" aria-expanded="true" aria-label="${ec(t("bplegar"))}" title="${ec(t("bplegar"))}"><span aria-hidden="true"></span></button>`;
    b.querySelector("[data-bd]").onclick = (e) => {
      try { if (pl) localStorage.removeItem("ccoo-aviso-dominio"); else localStorage.setItem("ccoo-aviso-dominio", "plegado"); } catch (_) {}
      banda(); b.querySelector("[data-bd]")?.focus();
    };
  }

  /* ---------- v237: botón pequeño en el encabezado, junto a «Aa», siempre a la vista ---------- */
  function botonCab() {
    if (!(ES_VIEJA || ES_NUEVA) || window.WEB_SINDICATO) return;
    const aa = document.querySelector(".cab-acciones [data-aa]"); if (!aa) return;
    let bt = document.getElementById("cab-app");
    if (!bt) { bt = document.createElement("button"); bt.type = "button"; bt.id = "cab-app"; bt.className = "btn-tab cab-app"; aa.before(bt); }
    const inst = ES_NUEVA && INSTALADA();
    const txt = ES_VIEJA ? t("cab_v") : inst ? t("cab_d") : t("cab_n");
    const tit = ES_VIEJA ? t("cab_tv") : inst ? t("traer") : t("cab_tn");
    bt.innerHTML = `${typeof icono === "function" ? icono(inst ? "descargar" : "movil") : ""}<span class="cab-app-txt">${ec(txt)}</span>`;
    bt.setAttribute("aria-label", tit); bt.title = tit; bt.lang = idi(); bt.dataset.donde = ES_VIEJA ? "vieja" : inst ? "datos" : "nueva";
    document.documentElement.classList.toggle("con-cab-app", true);
    bt.onclick = () => { if (ES_VIEJA) abrir("llevar"); else if (INSTALADA()) abrir("traer"); else ventanaNueva(); };
  }
  // En la dirección nueva sin instalar: una ventana corta con «Instalar la app» y «Traer mis datos»
  function ventanaNueva() {
    document.querySelectorAll(".modal-velo").forEach(x => x.remove());
    const v = document.createElement("div"); v.className = "modal-velo"; const ar = idi() === "ar";
    v.innerHTML = `<div class="modal cab-app-modal" role="dialog" aria-modal="true" aria-labelledby="ca-tit" lang="${ec(idi())}" dir="${ar ? "rtl" : "ltr"}">
      <h2 id="ca-tit">${ec(t("ntit"))}</h2><p>${ec(t("ntxt"))}</p>
      <div class="mud-botones"><button type="button" class="btn" data-ca="instalar">${ec(t("ninst"))}</button>
      <button type="button" class="btn sec" data-ca="traer">${ec(t("ntraer"))}</button></div>
      <p class="bn-nota">${ec(t("nantes", { l: t("llevar") }))}</p>
      <div class="botones"><button type="button" class="btn sec" data-cerrar>${ec(t("cerrar"))}</button></div></div>`;
    const fuera = () => { v.remove(); document.getElementById("cab-app")?.focus(); };
    v.onclick = (e) => { if (e.target === v || e.target.closest("[data-cerrar]")) fuera(); };
    v.addEventListener("keydown", (e) => { if (e.key === "Escape") fuera(); });
    v.querySelector("[data-ca='instalar']").onclick = () => { v.remove(); instalarApp(); };
    v.querySelector("[data-ca='traer']").onclick = () => { v.remove(); abrir("traer"); };
    document.body.appendChild(v); v.querySelector("[data-ca='instalar']").focus();
  }

  /* ---------- v231: tarjeta de bienvenida en la dirección nueva (instalar la app y traer los datos) ---------- */
  const INSTALADA = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const IOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  function pasosInstalar() {
    document.querySelectorAll(".modal-velo").forEach(x => x.remove());
    const v = document.createElement("div"); v.className = "modal-velo"; const ar = idi() === "ar";
    const ps = IOS ? ["ios1", "ios2", "ios3"] : ["and1", "and2", "and3"];
    v.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="ins-tit" lang="${ec(idi())}" dir="${ar ? "rtl" : "ltr"}"><h2 id="ins-tit">${ec(t("itit"))}</h2>
      <ol>${ps.map(k => `<li>${ec(t(k))}</li>`).join("")}</ol><div class="botones"><button type="button" class="btn" data-cerrar>${ec(t("ok"))}</button></div></div>`;
    v.onclick = (e) => { if (e.target === v || e.target.closest("[data-cerrar]")) v.remove(); };
    v.addEventListener("keydown", (e) => { if (e.key === "Escape") v.remove(); });
    document.body.appendChild(v); v.querySelector("[data-cerrar]").focus();
  }
  async function instalarApp() {
    // Si el navegador ofrece instalar (Android/Chrome, PC), se usa el mismo de la web (app.js); si no, los pasos
    if (typeof promptInst !== "undefined" && promptInst && typeof instalar === "function") { await instalar(); if (INSTALADA()) quitaInstalar(); return; }
    pasosInstalar();
  }
  // Ya instalada: fuera el botón «Instalar» (la tarjeta se queda para traer los datos)
  const quitaInstalar = () => { document.querySelector("#banda-nueva [data-bn='instalar']")?.remove(); botonCab(); };
  function bandaNueva() {
    // v233: también dentro de la app instalada (sin «Instalar», que ya no hace falta), para poder traer los datos
    if (!ES_NUEVA || document.getElementById("banda-nueva")) return;
    const inst = INSTALADA();
    try { if (localStorage.getItem("ccoo-aviso-nueva") === "cerrado") return; } catch (_) {}
    const vi = document.getElementById("v-inicio"); if (!vi) return;
    const b = document.createElement("div"); b.id = "banda-nueva"; b.className = "banda-dominio banda-nueva"; b.setAttribute("role", "region"); b.setAttribute("aria-label", t("ntit"));
    if (idi() === "ar") b.dir = "rtl";
    b.innerHTML = `<div class="bn-txt"><p class="bn-tit">${ec(t("ntit"))}</p>${inst ? "" : `<p class="bn-sub">${ec(t("ntxt"))}</p>`}</div>
      <div class="bd-acciones">${inst ? "" : `<button type="button" class="btn" data-bn="instalar">${ec(t("ninst"))}</button>`}
      <button type="button" class="btn${inst ? "" : " sec"}" data-mudanza>${ec(t("ntraer"))}</button>
      <button type="button" class="bd-cerrar" aria-label="${ec(t("bcerrar"))}" title="${ec(t("bcerrar"))}">×</button></div>
      <p class="bn-sub bn-nota">${ec(t("nantes", { l: t("llevar") }))}</p>`;
    const bi = b.querySelector("[data-bn='instalar']"); if (bi) bi.onclick = instalarApp;
    b.querySelector(".bd-cerrar").onclick = () => { try { localStorage.setItem("ccoo-aviso-nueva", "cerrado"); } catch (_) {} b.remove(); };
    vi.insertBefore(b, vi.querySelector(".portada"));
  }
  window.addEventListener("appinstalled", quitaInstalar);

  document.addEventListener("click", (e) => { if (e.target.closest?.("[data-mudanza]")) { e.preventDefault(); abrir(ES_VIEJA ? "llevar" : "traer"); } });
  window.Mudanza = { abrir, ES_VIEJA, ES_NUEVA, _valida: valida, instalarApp };
  const arranca = () => { banda(); bandaNueva(); botonCab(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arranca); else arranca();
})();
