# Web Sección Sindical CCOO Calsina Carré

- Web para los trabajadores: https://mariancracana77-ssccoo.github.io/SSCCOO/
- Panel para publicar: https://mariancracana77-ssccoo.github.io/SSCCOO/admin.html

## Qué tiene la web
- **Inicio**: el aviso más importante, **novedades** (lo último que se ha subido en cualquier sección), próximas fechas y accesos rápidos.
- **Avisos**: buscador, filtros, urgentes en rojo, fijados arriba y archivos adjuntos (PDF, fotos, Word…).
- **Calendario**: vista de mes con un color por tipo. Al tocar un día se ve lo que hay.
- **Convenio**: apartados que se abren al tocarlos, con buscador.
- **Actas**: por año, con resumen, acuerdos y archivos.
- **Documentos**: todos los archivos (convenio en PDF, tablas, formularios…) con su tipo, tamaño y fecha de subida.
En todo se ve cuándo se publicó y cuándo se actualizó. Si alguien tiene la web abierta cuando se publica algo, le sale un aviso al momento.

## Cómo publica tu padre (panel)
Entra en `admin.html`. En el móvil, abajo: Inicio, Avisos, Calendario, Actas y «Más» (Convenio, Documentos, Textos, Ajustes). En el ordenador, todo en la barra de la izquierda.
- Botón rojo **+** (o «Nuevo…») para crear. Al tocar algo de la lista se abre para **editarlo**: arriba pone claramente «Nuevo aviso» o «Editando aviso» y el título.
- Pestaña **Vista previa**: cómo lo verán los trabajadores, antes de publicar.
- **Archivos**: toca la zona de archivos y elige uno o varios (PDF, fotos, Word, Excel, PowerPoint; máx. 20 MB cada uno). Se ven en una lista antes de publicar; los marcados en rojo no se pueden subir y explican por qué.
- Si cierra sin guardar, el panel pregunta antes de perder los cambios.

Para dar formato al texto: línea en blanco entre párrafos; `- ` al principio de la línea para listas; `**así**` para negrita.

## Archivos (no hace falta tocarlos)
`index.html`, `app.js` (web) · `cartel.html` (cartel QR) · `qr.js` (códigos QR, librería qrcode-generator, licencia MIT) · `admin.html`, `admin-*.js` (7 partes), `admin.css` (panel) · `render.js` (piezas comunes) · `styles.css` · `config.js` (conexión con Supabase) · `iconos.js` · `manifest.json`, `sw.js` (para instalarla como app) · `logo.png`, `icon-*.png` · `_config.yml` (deja fuera de la web la documentación)

Nota para leer el historial de abajo: lo más nuevo está en «Versión 157» y siguientes, después de «Novedades de la versión 9». Los apuntes antiguos hablan de `admin.js`: ese archivo ya no existe; desde la versión 67 el panel está repartido en los 7 archivos `admin-*.js`. Pruebas: `pruebas/humo.cjs` (prueba rápida), `pruebas/estatica.cjs` (sin navegador: archivos, versiones y nada en línea) y `pruebas/navegador.cjs` (calendario .ics, zona horaria y service worker sin conexión).

## Ajustes (todo desde el panel, sin tocar código)
En la pestaña **Ajustes** del panel se pueden añadir, renombrar, ordenar, cambiar de color y quitar las categorías y tipos de todas las secciones (filtros de avisos, tipos de acta, tipos del calendario, categorías del convenio y de documentos).

También se añade o se quita a otros delegados que puedan publicar. La persona añadida entra en `admin.html` y pulsa «Primera vez: crear la cuenta».

## Gratis
Supabase (plan gratuito) y GitHub Pages. Supabase pausa los proyectos gratuitos si pasan 7 días sin ninguna visita; si pasa, se reactiva desde el panel de Supabase.

## Asistente de actas (gratis)
En el panel, **Nueva acta**: escribe o pega las notas, o sube una **foto de las notas a mano** o un **PDF**, y pulsa **Generar acta**. Rellena título, tipo, fecha, resumen y acuerdos; se revisa y se pulsa **Publicar**. Nunca publica solo.

Usa la IA gratuita de Google (Gemini). La clave se crea gratis en https://aistudio.google.com (botón «Get API key») y se guarda en Supabase → Edge Functions → Secrets con el nombre `GEMINI_API_KEY`.
Ojo: en el plan gratuito Google puede usar lo que se le envía para mejorar sus productos, así que no conviene poner nombres ni datos personales ni información confidencial de la empresa. Tiene un límite de usos diario, de sobra para unas cuantas actas.

## App, avisos al móvil y canales
- **Instalar la app**: en la web hay un botón «Instalar». En Android lo hace Chrome directamente; en iPhone salen los pasos (Safari → Compartir → Añadir a pantalla de inicio). No es un archivo descargado, así que **no sale ningún aviso de seguridad**.
- **Avisos al móvil**: cada trabajador pulsa «Activar avisos». Cuando se publica algo con la casilla «Avisar en los móviles y en Telegram», le llega una notificación aunque tenga la app cerrada. En iPhone hace falta instalar la app primero.
- **Telegram (automático)**: panel → Ajustes → Avisos y canales. Se crea un canal, un bot con @BotFather, se hace al bot administrador del canal y se pegan el token y el nombre. Desde ese momento todo lo nuevo se publica allí solo.
- **WhatsApp (con un toque)**: WhatsApp no permite publicar automáticamente. Al publicar, el panel ofrece «Enviar por WhatsApp» con el texto ya escrito. En Ajustes se puede poner el enlace del canal o grupo para que salga un botón «Unirse» en la web.
- **Programar avisos**: en un aviso nuevo, «Programar la publicación» con día y hora. Se publica y avisa solo (se revisa cada 10 minutos).
- **Añadir al calendario**: cada fecha del calendario tiene «Añadir a mi calendario» (con recordatorio 2 horas antes).
- **Compartir**: cada aviso tiene botones de WhatsApp y Compartir, con enlace directo a ese aviso.
- **Cartel para el tablón**: Ajustes → «Abrir el cartel para imprimir» (A4 con QR de la app y del canal de Telegram).
- **Supabase siempre activo**: la tarea de cada 10 minutos también evita que el plan gratuito pause el proyecto.

## Más funciones
- **Filtros por fecha**: en Avisos, Actas y Documentos (y en las listas del panel) se puede filtrar por año, mes o un día exacto. El buscador también entiende fechas: «12/10», «octubre», «15 de enero»…
- **Ir a un mes** en el calendario: toca el nombre del mes y elige otro.
- **Archivo**: los avisos de hace más de 3 meses pasan a la pestaña «Archivo» (se cambia en Ajustes; los fijados nunca se archivan). Al buscar o filtrar por fecha se busca también en el archivo.
- **Preguntas frecuentes**: sección propia en la web; se escriben en el panel → Preguntas.
- **Plantillas**: panel → Plantillas. Al crear un aviso nuevo, «Empezar desde una plantilla». Lo que va entre [corchetes] es lo que hay que rellenar (el panel avisa si se queda alguno).
- **Traducir**: botón en avisos, actas, preguntas y convenio. Catalán, inglés, rumano, árabe, francés y portugués. Usa la IA gratuita de Google y guarda cada traducción para no repetirla.
- **Copia de seguridad**: panel → Ajustes → «Descargar copia con archivos» (ZIP con todo) o «Solo los textos». El panel recuerda hacerla si pasa más de un mes.

## Actualizar la web (importante)
Cada vez que se cambie algún archivo, hay que subir el número de versión en **tres** sitios para que los móviles cojan la versión nueva:
1. `config.js` → `window.VERSION_WEB = "10"`
2. `sw.js` → `const VERSION = "10"`
3. En `index.html`, `admin.html` y `cartel.html`, los `?v=10` de los archivos .js y .css.
La versión que está viendo cada uno sale al pie de la web y en el panel (Ajustes y menú «Más»).

Si un móvil se queda con una versión vieja: Chrome → ⋮ → Configuración → Configuración de sitios → Todos los sitios → mariancracana77-ssccoo.github.io → Borrar y restablecer.

## Novedades de la versión 9
- **Calendario en el panel**: vista de mes con las fechas, los avisos programados y las actas. Toca un día para ver lo que hay, «Añadir fecha» ese día o «Programar aviso ese día». Toca cualquier cosa para editarla. Botón «Lista» para la vista de siempre.
- **Inicio del panel**: visitas a la web, próximos 14 días y avisos programados.
- **Visitas anónimas**: cuántos móviles distintos han abierto la web cada día y cuántas veces. No se guarda quién es nadie (ni IP, ni nombre, ni identificador).
- **Duplicar**: al editar algo, «Duplicar» crea una copia para cambiar solo lo necesario (por ejemplo, la fecha).
- **Buscar en toda la web**: lupa arriba a la derecha.
- **Delegados** y **Enlaces útiles**: salen en «Quiénes somos»; se editan en el panel. Publica teléfono o email solo si la persona está de acuerdo.

## Versión 280: fuera las herramientas de conductores del menú del panel
El menú del panel ya no enseña Restricciones camiones, Importes, Peajes, Aparcamientos, Prohibiciones, Multas ni Compañeros y mercadillo: son de Derecho en Ruta. El apartado de conductores (oculto en la web) tampoco sale en el menú ni en «Publicar en un apartado» del Inicio; si el padre lo vuelve a enseñar, sale sin esas herramientas. No se borra nada.

## Versión 279: panel solo del sindicato
En el Inicio del panel ya no sale el aviso de aparcamientos de los conductores (es de Derecho en Ruta). En «Próximos 14 días» la hora sale sin segundos (10:00).

## Versión 278: fuera la pestaña de conductores
- La pestaña «Conductores: ahora en Derecho en Ruta» ya no sale en la web del sindicato (oculta en el panel, Apartados; no se borra nada). Sus 6 documentos (tacógrafos, conducción y descansos, carga y descarga, manual del conductor) pasan a «Documentos», en la categoría «Conductores». Los enlaces viejos a esa pestaña o a las herramientas llevan a Inicio y abren el aviso para llevarse los datos a Derecho en Ruta. El botón «Mis datos» y «Llevarme mis datos» siguen igual. Lo pidió el padre, con el sí de Lorena (21/12/2026).

## Versión 277: tutorial visual para pasar los datos
- En el aviso «Las herramientas de conductores están ahora en Derecho en Ruta» (y en Zona Conductores) sale «Ver cómo se hace, paso a paso»: 7 pasos con un dibujo de móvil, una acción por paso, en los 10 idiomas de la web (lo pidió Lorena). Solo enseña: no lee ni cambia datos del móvil (`tutorial.js`).

## Versión 276: web de la Sección Sindical aparte (lo de conductores, en Derecho en Ruta)
- Esta web (github.io/SSCCOO) es ahora solo de la Sección Sindical: avisos, calendario, convenio y «Calcula», actas, documentos, dudas y «Nosotros». El panel del padre sigue aquí, con todo.
- Lo que era Zona Conductores (Mis descansos, Mis incentivos, Registro del conductor, Mi carpeta de pruebas, Mis documentos y las demás herramientas) está en la app **Derecho en Ruta**, derechoenruta.app (repositorio `derechoenruta`).
- Quien abre esta web con datos de conductor en el móvil ve una vez el aviso «Las herramientas de conductores están ahora en Derecho en Ruta» con «Llevarme mis datos». No se borra nada del móvil: mismas claves, mismas bases de datos y la caché tiene otro nombre (`sind-v…`), así que no toca las de la web de conductores.
- El botón amarillo «Mis datos» de arriba solo sale en los móviles con datos de conductor y abre ese mismo aviso (lo pidió Lorena). Sin datos no sale. La banda «Tenemos dirección nueva» ya no sale.
- «Pasar mis datos» lleva ahora las 6 bases del móvil (antes solo 2): hojas de trabajo, fotos de muelles, Mis documentos, Mi carpeta de pruebas, copia del Registro y la ruta.

## Versión 275: botón «Parar» en el Registro del conductor
- Lorena: «un botón de interrumpir actividad… mi padre está librando y le cuenta como descanso». Junto a la actividad en marcha (también en «Modo sencillo») sale «Parar: no estoy trabajando»; pregunta «¿Paras ahora?» en la página y, al decir que sí, la actividad acaba a esa hora y queda «Parado (sin apuntar)», con «Deshacer: no he parado» y «Paré antes: poner la hora» al lado. Debajo dice «Para seguir, pulsa lo que haces: Conducción, Carga…».
- Lo parado no suma conducción, trabajo, disponibilidad ni descanso (en el día y en el PDF es un hueco). Si dura 9 h o más cierra la jornada, sin contar como descanso ni como reducido; si dura 24 h o más, ya no avisa del próximo descanso semanal. Mientras está parado no salen los avisos de «mucho rato» ni de «15 h». No se borra nada de lo apuntado. Prueba `pruebas/registro-parar.cjs`.

## Versión 274: Registro del conductor solo manual en «Modo sencillo»
- El padre: «solo manual… yo activo el mapa a mano, activas el mapa y ya; hay demasiadas cosas». En «Modo sencillo» ya no se ve nada automático (salida y destino, «Empezar la jornada», registro que se llena solo, la pregunta de la ruta al pulsar Conducción, «Corregir hora de inicio», explicaciones largas). Queda: «Apunta lo que haces», los botones de actividad, el reloj, Hoy/Semana/Mes, los avisos y los tiempos, y un único botón «Ver mi ubicación en el mapa», que abre el mapa en pantalla aparte; se cierra con la X y deja de usar la ubicación.
- Sin pulsar ese botón no se usa la ubicación ni se apunta nada. En «Ver todo» sigue todo como estaba, y no se borra nada de lo guardado. Prueba `pruebas/registro-sencillo.cjs`.

## Versión 273: mapa del PDF de la ruta grande y nítido
- Lorena: «que se vea el mapa bien». El mapa va a todo el ancho y con más alto (según la forma de la ruta), con el zoom en el que la ruta entera casi llena el recuadro: una ruta larga se ve entera y una corta se acerca (como mínimo unos 700 m). Se dibuja a 1,5 píxeles por punto, sin velo blanco; como mucho 30 teselas, solo de la zona y nunca los puntos.
- Ruta gruesa con borde blanco, salida «S» en verde, llegada «L» en rojo y descansos numerados con su hora; debajo, la lista de descansos. Atribución «© colaboradores de OpenStreetMap». Sin conexión, la ruta sola con el aviso.

## Versión 272: mapa de fondo en el PDF de la ruta
- El dibujo de la ruta del PDF del Registro del conductor lleva debajo el mapa de la zona (OpenStreetMap). Solo se piden las teselas del recuadro de la zona, con margen de sobra (como al mirar el mapa en la web): los puntos de la ruta nunca salen del móvil. Las teselas se guardan en el móvil (caché `ccoo-teselas`, como mucho 400) y se reutilizan; como mucho 15 por dibujo. La ruta se dibuja encima con la misma proyección que el mapa, así cae en sus calles. Atribución «© OpenStreetMap» en el dibujo. Sin conexión, sale la ruta sola con un aviso. Lo pidió Lorena (5/12/2026). Prueba `pruebas/registro-pdf-mapa.cjs`.

## Versión 271: el panel «Aa» cabe en el móvil
Ajustes de lectura (`config.js` + estilos al final de `styles.css`, lo pidió Lorena): el panel ya no se sale de la pantalla con letra grande. Su letra crece con tope, los cuatro tamaños van en una fila, botones más bajos, «Sin internet y versión» plegado, y si no cabe se desliza por dentro con «Listo» siempre visible.

## Versión 270: la ruta del PDF ya no sale en blanco
- En el PDF del Registro del conductor, el dibujo de la ruta enseña también los puntos sueltos (cuando el GPS apunta a ratos, con la pantalla apagada), los ratos sin datos con línea discontinua gris y los descansos en gris oscuro, además de la salida (verde) y la llegada (rojo). Debajo, una línea explica los colores. Sigue sin mapa de fondo: no se manda la ubicación a ningún servicio de fuera. Lo pidió Lorena (5/12/2026).

## Versión 269: Registro del conductor más sencillo y con avisos
Petición n.º 80 del panel. «Modo sencillo» al abrir el Registro: la actividad, los botones, los avisos, las cuentas (conducción seguida, hoy, semana y cuándo empieza el descanso) y el mapa; «Ver todo» enseña lo demás (país, lo apuntado, día a día, PDF, copias, ajustes del mapa); no se quita nada (`ccoo-registro-modo`). Avisos de verdad: al acercarse o pasarse de un límite del Reglamento 561/2006, en el registro escrito o en el automático, el móvil vibra, pita y, con permiso, sale en la barra de avisos; una vez por aviso y jornada; se puede apagar el sonido o todo (`ccoo-registro-avisos`). Solo con la web abierta (con el mapa en marcha la pantalla no se apaga). Prueba: `pruebas/registro-avisos.cjs`.

## Versión 268: Mi carpeta de pruebas
En Zona Conductores > Utilidades en ruta, «Mi carpeta de pruebas» (`pruebas.js`, lo pidió Lorena): fotos, papeles y notas de lo que pasa en el trabajo con fecha, hora y tipo. «Foto rápida» guarda al momento; «Sacar PDF para enseñar» con las fotos; copia de seguridad en un archivo que solo añade al cargarla; aviso si hay cosas sin copia. Todo solo en el móvil (IndexedDB «ccoo-pruebas»), nada al servidor. Prueba: `pruebas/carpeta-pruebas.cjs`.

## Versión 267: el mapa del Registro del conductor, como un GPS
- «Salida y destino (si quieres)»: se ponen a mano tocando el mapa, con «Mi ubicación» o escribiendo el nombre (sin buscar en servicios de fuera). Salen en el mapa con la raya y los km en línea recta. Al abrir el mapa se ve dónde estás si ya hay permiso.
- Mandos debajo del mapa: «Empezar la jornada» / «Terminar la jornada», «Descanso» (apunta descanso, para la ruta sin aviso de cierre; «Seguir» la reanuda) y «Guardar la ruta».
- «Guardar la ruta»: para siempre, 7 días (después se borra sola) o no guardar (pregunta dos veces; borra solo los puntos del mapa de ese día, nunca lo escrito ni el registro automático).
- Prueba: `pruebas/registro-mapa.cjs`.

## Versión 266: Registro del conductor, modo ruta y modo automático
Lo pidió Lorena (3/12/2026): «arriba lo escrito con las mejoras; abajo modo ruta con el mapa y un botón de modo automático que llene solo otro registro como el de arriba». No se quita nada.
- Arriba, todo lo escrito igual. Abajo, «Modo ruta»: el mapa siempre en la página (se carga al llegar; «Ver en grande» a pantalla completa).
- Botón «Modo automático» al lado del mapa (`auto.js`): mientras vas en ruta apunta solo Conducción (en marcha 1 min a 10 km/h o más) y, parado 2 min, lo que elijas (pausa, otros trabajos o disponibilidad), en un registro aparte con las mismas cuentas, avisos y lista que el de arriba. «Pasarlo a lo escrito de arriba» lo añade allí (se puede deshacer). Guarda solo en el móvil (`ccoo-registro-auto`, con segunda copia y en el archivo de copia).
- Más simple (el padre: «es demasiada información»): «Parte manual» arriba y «Parte automática» abajo; arriba solo lo que queda de conducción y «Ver todos los tiempos y descansos» plegado; lo apuntado, días, PDF y copia, plegados.
- Un solo botón grande «Me hago un descanso»: un toque y para (como la tecla de la cama del tacógrafo); en descanso pone «En descanso». Para volver, «Conducción» abajo.
- Resumen «Hoy / Esta semana / Este mes» (conducción, otros trabajos, disponibilidad, descanso y días trabajados), también en el modo automático. Todo en el móvil.
- «País de la jornada de hoy»: país (y zona o ciudad, si quieres) donde empiezas y donde acabas, escrito, sin botón «Empiezo aquí».
- Traducción en los 10 idiomas (grupo `registro` de la función `traducir`, que se actualiza con esta versión).
- Prueba: `pruebas/registro-auto.cjs`.

## Versión 266: Mis documentos
Encargo del Coordinador, pedido por Lorena (3/12/2026). Pestaña nueva en Zona Conductores, junto a Mis descansos y Mis incentivos (`misdocs.js`).
- Cada documento con su fecha de caducidad y «Avisarme» (1 semana, 15 días, 1, 2, 3 o 6 meses antes; lo pidió el padre: «pongo yo cuánto tiempo antes»). Color: rojo si ya está dentro de ese aviso o caducado, naranja si se acerca, verde si falta mucho. Ayuda corta de cada uno (carnet, CAP, tarjeta de tacógrafo, reconocimiento médico, ADR, DNI, pasaporte, ITV y revisión del tacógrafo del camión, y otros).
- Foto opcional de cada documento. Todo solo en el móvil («ccoo-misdocs» y la base «ccoo-misdocs-fotos»); nada va al servidor.
- Avisos: banda en Inicio con lo que ya está dentro de su aviso, y «Añadir a mi calendario» (archivo .ics con aviso a las 9 de la mañana el día elegido, una semana antes y el mismo día: el móvil avisa aunque la web esté cerrada).
- Copia en archivo con las fotos y recuperar (solo añade). Prueba: `pruebas/misdocs.cjs`.
- Más cómodo (Lorena, 3/12/2026): botones «Mi carnet de conducir», «Mi CAP», «Mi tarjeta de tacógrafo»… (marcan «Ya apuntado»); el formulario sale al tocar uno. «Cómo se renueva», el calendario y la copia van plegados.
- Fotos o PDF al añadir (el padre: «con foto si se puede»): «Hacer una foto» y «Elegir foto o PDF», hasta 2 por documento (delante y detrás). PDF de hasta 5 MB, comprobado; la copia los guarda también.
- Traducción en los 10 idiomas (grupo `misdocs` de la función `traducir`).

## Versión 265: el logo de arriba a la izquierda, al tocarlo, sigue dando su vuelta y además lleva al inicio (lo pidió el padre vía Lorena)

## Versión 264: Registro del conductor como un tacógrafo, con ruta y mapa
Lo pidió el padre, por Lorena y el Coordinador (petición n.º 96, 3/12/2026).
- Cuentas como un tacógrafo: conducción seguida y lo que queda, jornada, semana y dos semanas, descansos diarios (normal, reducido, partido) y semanales (normal y reducido) con cuándo empezar el siguiente; datos dudosos marcados (hora corregida a mano, sin descanso conocido).
- Día a día con barra de 24 h, totales por tipo, descansos y actividades; se puede ir a días anteriores.
- Ruta por ubicación (`ruta.js`): opcional, pregunta una vez al pulsar Conducción; se apunta solo mientras se conduce, con la pantalla encendida; se guarda solo en el móvil (IndexedDB `ccoo-ruta`), no se manda a ningún servidor; los huecos se marcan, no se inventan. Mapa con zoom, mi ubicación, modo oscuro, horas y días; el fondo es de OpenStreetMap y solo se pide la zona que se mira.
- PDF de lo que se elija (hoy, ayer, semanas, 7 días, todo o entre dos horas) con el mismo detalle que la pantalla y dibujo de la ruta.
- Lugares: dónde empieza y acaba la jornada y dónde se para o cambia de actividad (coordenadas con hora, sin nombre de calle), en la pantalla, el mapa y el PDF; si no hay punto cerca sale «sin ubicación».
- Como el tacógrafo inteligente (Reg. 165/2014, art. 8 y 34.7): posición cada 3 h de conducción acumulada, y botones para apuntar a mano el inicio y el fin de la jornada y la entrada en otro país, con el país y la ubicación si el móvil la da (localStorage `ccoo-registro-marcas`); «Empiezo la jornada aquí» también empieza la ruta.
- Distancia y velocidad media y máxima calculadas con la ruta (haversine, sin puntos imprecisos ni saltos, los huecos no suman), marcadas «calculado»; la distancia del día o de un tramo se puede corregir a mano (localStorage `ccoo-registro-km`, guarda la calculada) y volver a la calculada.
- Que no se pierda nada (`registro-copia.js`, lo pidió Lorena): cada actividad, punto, marca y corrección se guarda al momento en su sitio y en una segunda copia aparte (IndexedDB `ccoo-registro-copia`); al abrir se comprueba que no falte nada y se recupera con aviso; se pide al navegador que no borre los datos solo; si la grabación de la ruta se para (web cerrada, pantalla apagada, móvil reiniciado, sin permiso), aviso al volver con el hueco y sigue sola; copia en un archivo (guardar o enviar) y «Recuperar de un archivo», que solo añade. El registro ya no quita las actividades más viejas a las 3000 (ahora 50000).
- Prueba de las cuentas: `node pruebas/registro-v264.cjs`; de que no se pierda nada (con navegador): `node pruebas/registro-copia.cjs`; de que lo escrito va sin mapa ni ubicación: `node pruebas/registro-escrito.cjs`.

## Versión 263: Registro del conductor en PDF
Lo pidió el padre, por Lorena (petición n.º 96, 3/12/2026).
- Botones «Guardar en PDF» y «Mandar el PDF» (este solo si el móvil deja compartir archivos) en el Registro del conductor. El PDF lleva el logo y el rojo de la sección, el resumen (conducción seguida, de la jornada, de la semana y de dos semanas, jornadas de 10 h), lo de esta semana por actividad, los avisos, todas las actividades día a día con inicio, fin, duración y total del día (cada tipo con su color), y el aviso de que no sustituye al registro oficial. No cambia nada de lo guardado.

## Versión 262: Registro del conductor
Lo pidió el padre, por Lorena (petición n.º 95, 3/12/2026, con su borrador «registro-del-conductor.html»).
- Pantalla nueva dentro de «Utilidades en ruta» (la primera de la lista; lo pidió el padre por Lorena): para apuntar la actividad cuando el tacógrafo no funciona. Seis botones grandes (conducción, carga, descarga, otros trabajos, disponibilidad, descanso), la actividad de ahora y su tiempo en grande.
- Sigue contando con el móvil bloqueado o la web cerrada (se guarda la hora de inicio) y funciona sin internet.
- Avisos del Reglamento 561/2006: 4 h 30 seguidas (pausa de 45 o 15 + 30, solo cuenta el descanso), 9 h al día (10 h dos veces por semana), 56 h a la semana, 90 h en dos semanas y descanso diario dentro de las 24 h. Aviso si una actividad lleva demasiado abierta.
- Deshacer el último cambio, corregir la hora de inicio (no en el futuro ni antes de la anterior), borrar pregunta en la página y guarda copia («Recuperar lo borrado»), copiar resumen.
- Datos del móvil: clave nueva `ccoo-registro`; no toca los datos de ninguna otra herramienta. De momento solo en español.

## Versión 261: Mis descansos por día y semana en lista
Lo pidió el padre, por Lorena (petición n.º 94, 3/12/2026, con el diseño «Jornadas: día y lista»).
- «Lo apuntado» tiene arriba tres vistas: «Por día» (la primera), «Semana en lista» y «Todo lo apuntado» (la de antes, igual).
- Por día: flechas para cambiar de semana, tira de 7 días con un punto de color (verde normal, naranja reducido, rojo no llega, anillo naranja si falta el descanso), y del día elegido las horas, entrada → salida, la barra de las 24 h y el descanso de después. Se puede apuntar, editar y borrar una jornada ahí mismo (borrar pregunta en la página).
- Semana en lista: una fila por día; al tocarla va a ese día. Abajo, las horas de la semana y los reducidos libres.
- Datos del móvil: misma clave (`ccoo-descansos`) y mismo formato; lo único nuevo es `desc_h` en una jornada (horas de descanso apuntadas a mano, solo si no hay nada apuntado después). Antes de guardar nada, copia exacta en `ccoo-descansos-antes-por-dia`. Las copias en PDF valen en los dos sentidos.

## Versión 260: editar un anuncio del Mercadillo
Lo pidió el padre, por Lorena (2/12/2026: «Si es tuyo»; permiso de Lorena para el servidor).
- Quien puso un anuncio ve «Editar mi anuncio» (solo en los suyos, desde el mismo móvil): abre el mismo formulario relleno y puede cambiar el tipo, título, explicación, precio, sitio y fotos (quitar y poner, hasta 3). El WhatsApp se queda igual si no escribe otro.
- Panel: al editar un anuncio se pueden quitar fotos («Quitar esta foto»).
- Servidor: función nueva `mercadillo_editar` (`herramientas/sql/mercadillo-editar-v260.sql`, ya aplicada): solo el móvil que lo puso y solo si se ve en la web; mismas comprobaciones que al publicar; no cuenta para el límite de anuncios.

## Versión 259: la app avisa mientras baja una versión nueva
Lo pidió Lorena (2/12/2026): el móvil del padre se quedaba en la versión vieja sin avisar.
- Mientras el móvil baja la versión nueva sale abajo «Bajando la versión nueva (N de 49)… No cierres la app». Al acabar, «Hay una versión nueva · Actualizar».
- Si la página que se abre es más vieja que la que tiene guardada el móvil, sale también «Actualizar».
- En «Aa», apartado «Versión»: la versión de la página y el botón «Buscar versión nueva».

## Versión 258: compartir un anuncio del Mercadillo por WhatsApp
Lo pidió el padre, por Lorena (2/12/2026).
- Al abrir un anuncio sale «Compartir por WhatsApp»: manda el título, si vende, regala, cambia o busca, el precio, el sitio y un enlace que abre ese mismo anuncio en derechoenruta.app. Nunca va el teléfono de quien lo puso.
- El enlace es `#anuncio-<número>`; si el anuncio ya no está, la web lo dice.

## Versión 257: el padre elige cuántos anuncios pone cada móvil en el Mercadillo
Lo pidió el padre, por Lorena (2/12/2026; permiso de Lorena para el servidor).
- Panel, «Compañeros y mercadillo»: «Anuncios que puede poner cada móvil al día» y «… a la vez», con «Sin límite». Al empezar, 3 y 10, como antes.
- Desde el móvil con la sesión del panel abierta no hay límite.
- En la web sale cuántos anuncios le quedan hoy a ese móvil. Si alguien borra un anuncio suyo, recupera ese hueco.
- Servidor en `herramientas/sql/mercadillo-topes-v257.sql` (ya aplicado; copia en `privado.respaldo_funciones` id 35 y `privado.respaldo_v257_companeros_ajustes`). Sigue el tope de 60 anuncios al día entre todos.

## Versión 256: el «Mercadillo de compañeros» se ve mejor y cada anuncio se abre
Lo pidió el padre, por Lorena (2/12/2026).
- La foto de cada tarjeta ya no tapa el tipo, el título ni el precio (se salía de su hueco).
- Si un anuncio no tiene foto, ya no sale el dibujo gris de «imagen»: la tarjeta empieza por el texto.
- Cada anuncio se abre en grande al tocarlo («Ver el anuncio entero»): fotos enteras, sin recortar, que se pasan con el dedo o con flechas, y todo el texto, precio, lugar y botones. Se cierra con «Cerrar», Atrás o Esc.

## Versión 255: «Compañeros cerca» con ubicación exacta opcional y sin límites
- Petición 79 del padre (permiso de Lorena): casilla «Compartir mi ubicación exacta», apagada por defecto; quien la marca se ve como un punto exacto en vez de una zona de 5 km. El mapa acerca hasta las calles (zoom 18).
- Sin límites (Lorena): ya no hay tope de veces al encender la luz, ni de 500 luces, y el aviso de luz nueva sale a cualquier distancia. Servidor: columna `precisa` en `companeros_luces` y `companeros_poner` con `p_precisa` (copias en `privado.respaldo_funciones`).

## Versión 254: el «Mercadillo de compañeros» dentro de «Utilidades en ruta»
- Petición 78 del padre: la tarjeta del mercadillo deja de salir suelta en Zona Conductores y va dentro de «Utilidades en ruta», en amarillo como las demás (como «Compañeros cerca»). El mercadillo funciona igual.

## Versión 253: «Compañeros cerca» a pantalla completa, permiso explicado y todas las luces
Lo pidió Lorena con su padre (1 y 2/12/2026).
- **Pantalla completa**: al encender la luz, el mapa ocupa toda la pantalla (si el navegador deja, pantalla completa de verdad; si no, toda la ventana, tapando la barra de la web). Arriba, «Salir» grande, cuántos compañeros hay y «Apagar mi luz»; abajo, «Ver la lista». Atrás y Esc salen; se adapta al girar el móvil. «Ver a pantalla completa» lo vuelve a abrir.
- **Permiso de ubicación**: antes de que pregunte el navegador se explica en la página («Permitir» / «Ahora no»); si está denegado, cómo activarlo en Android e iPhone y «Volver a intentar»; si el GPS está apagado o tarda, se dice claro. Aviso de que la zona solo se actualiza con la página abierta.
- **Todas las luces**: sin límite de 100 km; se ven todas las del mismo código (como mucho 500), por distancia. El aviso «X ha encendido su luz» solo para los de menos de 100 km. Base de datos en `herramientas/sql/companeros-todas-v253.sql`.

## Versión 252: menos riesgos en «Compañeros cerca» y el «Mercadillo de compañeros», tiempo de la luz y carro de la compra
Lo pidió Lorena («Soluciona el tema de los riesgos»). Base de datos en `herramientas/sql/social-riesgos-v252.sql` (solo añade o cambia funciones de este módulo).
- **Adivinar el código del grupo**: 5 fallos por móvil al día; con más de 100 fallos en un día, solo siguen los que ya tenían la luz encendida. El panel avisa si hoy hay 20 fallos o más («cámbialo»).
- **Posiciones falsas**: si la luz salta más de lo que puede ir un camión, se apaga; como mucho 30 luces nuevas al día por móvil y 300 en total.
- **Fotos sueltas**: tope de 150 fotos al día; al abrir «Compañeros y mercadillo» en el panel se quitan las fotos de hace más de 2 horas que no son de ningún anuncio activo, cerrado u oculto.
- **Denuncias con móviles inventados**: para ocultar un anuncio solo cuentan las de móviles que la web conoce desde hace más de 2 días; como mucho 10 anuncios ocultos solos al día. Las demás denuncias se ven en el panel.
- Privacidad: una frase sobre la clave al azar del móvil (se borra a los 6 meses sin uso).
- **Tiempo de la luz** (lo pidió el padre por Lorena): al encender «Compañeros cerca» se elige «Solo con la página abierta» (como antes) o 15 min, 30 min, 1 h o 2 h. Con tiempo, la luz sigue aunque se cierre la página (se ve la última zona, con «hace N min») y se apaga sola al acabar; el tiempo no se alarga. Base de datos en `herramientas/sql/companeros-tiempo-v252.sql` (columna `hasta`). Privacidad: una frase más.
- **Carro de la compra** (petición n.º 77 del padre): el «Mercadillo de compañeros» lleva un carro en vez del «€» (icono `carro`).

## Versión 251: «Compañeros cerca» y «Mercadillo de compañeros» (peticiones n.º 75 y 76 del padre)
Módulo aparte dentro de Zona Conductores (`companeros.js`, `mercadillo.js`, `social.css`; base de datos en `herramientas/sql/companeros-mercadillo.sql`), para poder separarlo algún día.
- **Compañeros cerca** (en «Utilidades en ruta»): apagado hasta que el conductor lo enciende y acepta. Pone apodo (nunca el nombre), país y marca del camión si quiere, y el código del grupo que da la sección. El servidor redondea la posición a una zona de unos 5 km, guarda solo la última (sin recorrido) y la borra a los 5 minutos sin actualizar o al apagar. Solo se ven entre ellos los que tienen la luz encendida y el mismo código. Mapa nocturno con luces y aviso dentro de la página cuando aparece alguien. «Retirar mi permiso y borrar todo lo mío».
- **Mercadillo de compañeros**: vendo, regalo, cambio o busco, con hasta 3 fotos (se reducen en el móvil y se les quita la ubicación) y WhatsApp. El teléfono no se ve: solo lo da el servidor al pulsar «Contactar». Sin teléfonos ni correos en el texto, 3 anuncios al día por móvil, caducan a los 30 días, «Denunciar anuncio» (con 3 se oculta solo). Solo quien lo puso lo quita o lo borra (clave guardada en su móvil).
- Panel: «Compañeros y mercadillo» en Zona Conductores (si funciona, código del grupo, horario y los anuncios para ocultarlos).
- 10 idiomas, claro y oscuro, letra muy grande. Todo pasa por funciones del servidor que comprueban largos, tipos y topes; las tablas no se leen desde fuera.

## Versión 250: los enlaces que se comparten llevan a derechoenruta.app
Lo pidió Lorena (por el Coordinador, con una captura de WhatsApp): al compartir un evento salía «Más información: https://mariancracana77-ssccoo.github.io/SSCCOO/#calendario» y la vista previa también era de github.io.
- `config.js`: `WEB_URL` (la única constante con la dirección para compartir) pasa a `https://derechoenruta.app/`. Cambian a la vez los botones WhatsApp y Compartir de avisos, eventos, actas, documentos y publicaciones, «Compartir la encuesta», el texto para WhatsApp del panel y el QR del cartel, aunque se comparta desde github.io.
- `index.html`: `og:url` y `og:image` en derechoenruta.app, y `link rel="canonical"` a derechoenruta.app.
- Sin tocar (protegido, espera el permiso de Lorena): `config_privada.web_url` (avisos al móvil, Telegram, «Mis descansos», traductor) y la dirección escrita en la función `calendario` (.ics).

## Versión 249: sin internet también con la cobertura colgada, y aviso para iPhone
Lo pidió Lorena: probar «sin conexión» y «modo avión» solo en la descarga de la página. Probado en tres formas (modo avión; wifi sin internet, todo falla al momento; cobertura colgada, nada contesta), en la copia de git y en derechoenruta.app. Con la cobertura colgada, la portada salía a los 4,6 s pero las letras, el logo y los iconos se quedaban esperando para siempre aunque estuvieran guardados.
- `sw.js`: lo que no es una página ni lleva `?v=` (letras, logo, iconos) espera a internet como mucho 3 s y después sale lo guardado; la descarga sigue por detrás.
- `config.js`: en «Aa», en iPhone, se explica que hay que añadirla a la pantalla de inicio y abrirla una vez con internet desde el icono, y abrirla con internet de vez en cuando (Safari borra lo guardado tras días sin uso).

## Versión 248: la app vuelve a abrirse sin internet en los móviles
Urgente, lo pidió Lorena (en derechoenruta.app, sin internet no abría en los móviles del padre ni de los compañeros). Causa: el service worker se registraba al final de `app.js` y guardaba los 75 archivos (unos 5,5 MB) de golpe; con poca cobertura o una visita corta no terminaba y en la siguiente visita empezaba otra vez de cero, así que nunca quedaba guardada. En un PC con buena red tardaba 2 s y por eso las pruebas daban bien.
- `sw.js`: tres listas. `ESQUELETO` (la portada, estilos, los scripts que carga, letras principales, iconos) se instala primero, de 6 en 6 y en orden, y se reanuda: lo ya guardado no se vuelve a bajar. Toma lo que el navegador ya bajó al pintar la página (los `?v=N` sin preguntar al servidor). `RESTO` y `FIJOS` (3D, PDF, mapas, más letras) se bajan por detrás al activarse y cada vez que se abre con internet (mensaje `completa`). Mensaje `estado` para «Aa». Sin internet y sin copia de la portada, aviso claro en vez del error del navegador.
- `lectura.js`: registra el service worker lo primero (estaba al final de `app.js`), le pide `completa` en cada visita y, en la app instalada, `navigator.storage.persist()` (para que Safari y Chrome no borren lo guardado).
- `config.js`: en «Aa», «Sin internet: Lista para usar sin conexión: sí / todavía no (abre la app con internet un momento)» con la versión guardada.
- `pruebas/estatica.cjs`: mira las tres listas y avisa si `index.html` carga algo que no está en `ESQUELETO`.
- Probado con un Android emulado (Pixel 7, perfil que se conserva, red lenta como 3G con compresión y redirecciones como Cloudflare, cerrando el navegador entre visitas): la v247 no abría sin internet en ningún caso; la v248 sí tras 2 visitas de 5 s con 4G, 2 de 15 s con 3G lento y, desde la app vieja (v241), en una sola visita de 20 s.

## Versión 247: «Plaça» en rumano, «Loc de parcare»
Lo eligió Lorena. En rumano, la traducción automática ponía «Piață» (plaza de pueblo, mercado), pero la Plaça de la tabla se pinta como una plaza de aparcamiento. Ahora sale «Loc de parcare» en la web y en el PDF en rumano (`FIJAS` en `ganancias.js`: traducciones fijas que mandan sobre la automática).

## Versión 246: el PDF de «Mis incentivos», día a día
Lo pidió Lorena: «que se vea lo que has hecho todos esos días de esa semana, todo lo que se incluye dentro de ese día». Ahora el PDF de la semana va día a día (Lorena eligió esta forma entre dos y pidió que los días se distinguieran bien); el PDF del mes sigue como estaba, con las cuentas por conceptos. Cada día lleva su cabecera gris azulada con raya debajo, con la fecha y el «Total del día» en verde (incentivos más km). Debajo va una línea por cada cosa apuntada ese día (Concepto · Unidades · Precio · Importe) y los km de ese día. Lo que va en la nómina de fin de mes sale en azul con «· en la nómina» y no se suma. Los días libres salen en una línea gris («Libre») y los días sin nada no salen. Al final de cada semana, el total en verde como antes, y el rojo solo para el total final. En los 8 idiomas y con la letra dentro del PDF; ahora también los nombres de los conceptos (dieta, dormir, kilómetros…) salen traducidos en el idioma del PDF, en la semana y en el mes (lo pidió Lorena: «la traducción rumana que sea en todo»). Se usan las mismas traducciones que la web; sin conexión, los nombres salen en español como antes. Además, el número de página va siempre en gris (antes podía salir del color de lo último que se pintaba). «Recuperar una copia» sigue igual.

## Versión 245: vacaciones, 25 días; y el vigilante también para derechoenruta.app
Lo decidió Lorena. Vacaciones: son 25 días laborables al año (dato confirmado por Lorena el 29/11/2026). La pista de «Calcula» y el aviso del finiquito decían 23, y la cuenta del finiquito usaba 23: ahora todo dice y cuenta 25. La nota de Calculadoras del panel deja de citar el artículo del convenio, que no se ha podido comprobar (el valor 25 del panel no cambia). Vigilante: el modo alerta y la comprobación tras publicar mirarán también derechoenruta.app (portada, panel, `sw.js` y los archivos con la versión), y la versión del dominio tendrá que ser la misma que la de github.io; el aviso dirá cuál de las dos falla. Está en `herramientas/sql/v245-vigia-dominio.sql` y en la copia de `alerta-web`, probado antes en un bloque que se deshace solo. Aplicado en Supabase con el «publica» de Lorena (zona protegida).

## Versión 244: las letras rumanas y polacas ya no salen en blanco en el PDF
Lo avisó Lorena: al descargar el PDF de «Mis incentivos» en rumano, la «ă» (y las demás letras propias del rumano y el polaco: ș, ț, ą, ę, ł, ń, ś, ź, ż…) salía en blanco. En el visor del ordenador se veía bien, pero no en Chrome ni en Android, que usan otro motor para abrir los PDF. El PDF usaba la Helvetica del visor, que no lleva esas letras. Ahora la letra va metida dentro del PDF: «Letra PDF CCOO», una copia reducida de Liberation Sans (licencia libre OFL, en `fuentes/pdf/` con su `LICENCIA-OFL.txt`). Solo lleva las letras que hacen falta y pesa unos 21 KB por grosor; el PDF pasa de unos 30 a unos 75 KB. Se guarda en el móvil con la caché `ccoo-lib-1`, así que funciona sin internet. Si la letra no se pudiera cargar, el PDF sale con la letra sencilla (ă → a, ł → l…): se lee peor pero nunca sale en blanco. Lo mismo pasa con los PDF de «Mis descansos» y «Aparcamientos», que no llevan la letra dentro. Nueva prueba `pruebas/letra-pdf.cjs`: falla si algún texto del PDF, en cualquiera de los 8 idiomas (también los meses y días que pone el navegador), lleva una letra que no está en la fuente. Probado con PDFium (el motor de Chrome y Android) en rumano, polaco, catalán, francés, portugués y alemán. «Recuperar una copia» sigue leyendo los PDF de antes y los nuevos.

## Versión 243: el PDF de «Mis incentivos», como una nómina y en el idioma que elijas
Lo pidió Lorena (eligió el diseño entre cinco). Cada semana empieza con una banda oscura (semana, fechas y días apuntados) y debajo va una tabla como los devengos de una nómina: Concepto · Unidades · Precio · Importe, un concepto por línea en el orden de la tabla del panel, con los km como una línea más (los de Cataluña a 0 € y los días libres, en gris). El total de cada semana («Incentivos», «Kilómetros» y «Total con kilómetros») va en un recuadro verde. El rojo solo en el total final: «Cuentas del mes» o el resumen de varias semanas, con la franja roja grande (o la propia semana si se descarga una sola). Lo que va en la nómina de fin de mes (salario, nocturnidad, ADR fijo) sale aparte en azul, con su detalle, y no se suma. Encima de los botones de descargar (Semana, Mes y el calendario de Ajustes) hay «Idioma del PDF»: por defecto el de la web; español, catalán, inglés, rumano, francés, portugués, alemán o polaco (árabe y serbio no: la letra del PDF no tiene esas letras). Los textos del PDF van dentro de la web, así que sale igual sin internet; los nombres de los conceptos salen como en la tabla del panel. La letra del PDF ahora escribe bien ă, ș, ț, ą, ę, ł… (`pdfSencillo` en `config.js`, con filas de varias columnas). No se guarda nada nuevo en el móvil y «Recuperar una copia» sigue leyendo los PDF de antes y los nuevos.

## Versión 242: la app instalada abre sin internet también en derechoenruta.app
Lo pidió Lorena (a su padre, sin internet, la app no le dejaba entrar). En derechoenruta.app, Cloudflare redirige `index.html` a `/` y `admin.html` a `/admin`. El service worker guardaba esas páginas con la marca de redirección, y el navegador no deja abrir una página guardada así. Como la app instalada empieza en `index.html` (el `start_url` del manifest), sin red salía la pantalla de error. En github.io no pasaba. Ahora `sw.js` guarda siempre una copia limpia, sin la redirección. Abrir la portada sin red (con o sin `index.html` y con añadidos `?…`) usa la copia de `./`, y el panel usa `admin.html` o `/admin`. Si una página no está guardada (por ejemplo, el panel nunca abierto con red), sale un aviso «Sin conexión» con un enlace a la portada, en vez del error del navegador. Además se guardan en el móvil lo que faltaba: `carga-3d.js`, el 3D (three.js), el lector de PDF de la nómina y de «Tapar datos» (pdf.js) y el resto de fuentes. Van en una caché aparte (`ccoo-lib-1`) que no se borra con cada versión: se bajan una vez. El `start_url` del manifest no se cambia, porque el móvil podría tomarla por otra app. Probado con un servidor que imita las redirecciones de Cloudflare, y con un repaso sin red de las 32 pestañas en frío: 0 fallos y 0 errores.

## Versión 241: «Mis incentivos» sin internet, con aviso claro
Lo pidió Lorena: «el tema de calcular dinero es muy importante que vaya sin internet». Los importes ya se guardaban en el móvil (`ccoo-tarifas`) y sin red se calculaba con ellos, pero no se decía de qué día eran, y si el móvil no los tenía se quedaba en «Cargando los importes…» para siempre. Ahora se guarda también la fecha en que se bajaron (`ccoo-tarifas-fecha`). Sin conexión sale arriba un aviso discreto: «Sin conexión: importes del 29 de noviembre de 2026. Se calcula con ellos y se ponen al día solos cuando vuelva internet.» Si el móvil no tiene ningún importe guardado, lo dice claro en vez de calcular 0. Si a los 8 segundos no contesta internet (poca cobertura), avisa y calcula con los guardados. Al volver internet, los importes se ponen al día solos. Probado sin red y abriendo en frío: apuntar un día da los mismos totales (Día, Semana, Mes, Km) que con red. No cambia `sw.js` ni nada de lo guardado.

## Versión 240: «Eliminar» los chats del panel, con papelera
Lo pidió Lorena. En «Lo que has pedido», cada chat lleva «Eliminar». Antes de hacer nada pregunta «¿Estás seguro?» en la propia página, con «Sí, eliminar» y «Cancelar». Si Claude aún está con esa petición, también lo avisa. El chat sale de la lista y va a la «Papelera», donde se puede abrir y pulsar «Recuperar». No se borra nada de verdad: es lo mismo que «Quitar de mi lista» (columna `oculta_padre`, RPC `quitar_de_mi_lista`), con otro nombre y la pregunta antes. Los chats del padre siguen sin poderse borrar. En la papelera no se puede seguir escribiendo hasta recuperarlo. Sin cambios en la base de datos.

## Versión 239: lo de la nómina, aparte en azul en «Mis incentivos»

Lo pidió Lorena. Lo que se cobra con la nómina de fin de mes (salario, nocturnidad, ADR fijo) ya no se suma a los totales de Día, Semana y Mes, ni a «Sin kilómetros» ni a «Total con kilómetros», ni a la tira de arriba (Hoy, Semana, Mes), ni a la lista «Por semanas», el resumen de Ajustes o el PDF. Sale aparte en azul: «En la nómina de fin de mes». Los kilómetros siguen igual. No cambia nada de lo guardado en el móvil.

## Versión 238: contar bien los móviles con las dos direcciones
Lo pidió Lorena. Ahora hay dos direcciones (github.io y derechoenruta.app) y un móvil que usa las dos contaba doble. La base de datos apunta además por separado lo que entra por cada una (tabla nueva `contador_sitio`; la dirección sale de la cabecera «Origin» del navegador, sin IP ni nada que identifique). Las funciones de contar de siempre siguen con los mismos parámetros, así la web vieja sigue funcionando. Nueva función pública `contar_mudanza` (con tope al día): cuenta quién se lleva los datos y quién los trae. El archivo de «Llevarme mis datos» lleva solo las fechas en que ya se contó ese móvil (día, semana y mes); al traerlo, si coinciden, el total no lo suma dos veces. En el panel, en «Visitas a la web», sale «Por dirección» (GitHub / Nueva / Total) y «Cómo va la mudanza». Migración en `herramientas/sql/v238-contar-por-direccion.sql` (no destructiva, con copia antes).

## Versión 237: el aviso de dirección nueva siempre a la vista y botón «App nueva» en el encabezado
Lo pidió Lorena. En la dirección de siempre (github.io) el aviso «Tenemos dirección nueva» ya no se quita nunca, ni al cerrarlo ni al llevarse los datos: como mucho se pliega en una franja fina con «Ver» (quien lo había cerrado antes lo ve plegado). Aviso más ordenado (icono, título, una línea de explicación y los dos botones). En el encabezado, junto a «Aa», un botón pequeño siempre a la vista, también en móviles estrechos: «App nueva» en github.io (abre «Pasar mis datos», ahora con el enlace a derechoenruta.app); en la dirección nueva, «Instalar» (instalar la app y traer los datos) o, ya instalada, «Mis datos». El aviso y el botón van en amarillo para que destaquen. En móviles estrechos el encabezado aprieta un poco para que el nombre no se parta. La bienvenida del inicio de la dirección nueva se queda igual. 10 idiomas.

## Versión 236: la cuenta de los kilómetros en «Mis incentivos»
Lo pidió Lorena (28/11/2026). En Día, Semana y Mes, si hay km con dinero, en vez del total rojo sale la cuenta: «Sin kilómetros» (el dinero de siempre), «Kilómetros» con los km pagados y su dinero, y en el recuadro rojo «Total con kilómetros» (la suma). Sin km con dinero, el total rojo de siempre. Las cajas de km (pagados, Catalunya, en total) siguen igual. Nada guardado en el móvil cambia.

## Versión 235: «Pasar mis datos» más claro y bien en todas las pantallas
- Lo pidió Lorena: en la app nueva de su padre salía «En este móvil ya tienes datos» con Mis incentivos vacío. Ahora solo cuenta lo que el conductor apunta de verdad (días de Mis incentivos, descansos y jornadas, aparcamientos propios, muelles, nóminas y fotos), no los ajustes ni lo que la app guarda sola. Si no hay nada, se trae directamente; si hay datos de otra herramienta, se junta sin preguntar.
- Solo pregunta si los dos sitios tienen datos de la misma herramienta, y dice cuántos hay aquí y cuántos trae el archivo. «Añadir lo del archivo a lo que ya tengo» junta día a día y entrada a entrada (manda lo del móvil); «Cambiar lo de aquí por lo del archivo» nunca cambia algo con datos por algo vacío. Al terminar, la lista de lo traído. Deshacer sigue igual.
- La ventana va por pasos: cabecera con la × siempre a la vista, solo el paso de ahora en medio y el botón abajo. Se cierra también con Atrás y con Esc. Probada en 320–412 px, tablet y PC, claro y oscuro, letra muy grande, 10 idiomas.

## Versión 234: el dinero de los kilómetros, junto al total de «Mis incentivos»
Lo pidió Lorena con su padre (28/11/2026). Debajo del total de Día, Semana y Mes sale una franja aparte, más suave, «Kilómetros +X €»: el dinero de los km pagados, que no se suma al total (la empresa los paga aparte). En «Mes», la caja de km pasa a ser lo primero de la lista, antes de la nómina y el cobro semanal. En «Día», el enlace a la pestaña «Km» ya no repite los km. Nada guardado en el móvil cambia.

## Versión 233: la bienvenida de la dirección nueva también dentro de la app instalada
- Lo pidió Lorena: su padre entra desde el icono de la app y no veía la tarjeta. Ahora en derechoenruta.app sale también en la app instalada, sin «Instalar la app» (ya no hace falta), con «Traer mis datos de la app anterior» y la × para cerrarla.

## Versión 232: los kilómetros, aparte, en su pestaña «Km» de «Mis incentivos»
Lo pidió Lorena (28/11/2026: «la empresa calcula los km aparte; haz un apartado para km que se calcule diario, semanal y mensual, separado de lo demás»). Pestaña nueva «Km» (entre «Mes» y «Ajustes»): se apuntan ahí los km de cada día y arriba, en una caja con borde rojo, salen los km (y su dinero, si tienen precio) de ese día, de esa semana y de ese mes, sumándose cada día. Los conceptos «por km» ya no salen en «Día» ni suman en los totales de «Mis incentivos» (Día, Semana, Mes, tira de arriba y PDF); en «Día» hay un botón que lleva a «Km». Lo guardado no cambia de formato (siguen en `dias`), así que lo ya apuntado se ve en «Km». Se puede elegir «Km» al abrir (Ajustes). Las cajas de km de «Semana» y «Mes» siguen igual. Las 5 pestañas caben en una fila desde 320 px, también con letra muy grande (`.gan-tabs5`). (`esKm`, `pintaKm`, `kmEur`, `kmEnlace` en `ganancias.js`; `.gan-km-dest` en `styles.css`; pestaña y panel `#gan-km` en `index.html`.)

## Versión 231: bienvenida en la dirección nueva (instalar la app y traer los datos)
- Lo pidió Lorena: en derechoenruta.app no encontraba dónde instalar la app (en el móvil el botón de arriba no cabe y la banda «Tenla como una app» estaba al final del inicio). Ahora, solo en la dirección nueva, arriba del inicio sale «Bienvenido a la app nueva» con «Instalar la app» y «Traer mis datos de la app anterior». Se puede cerrar y no sale si ya está instalada. En 10 idiomas.

## Versión 230: «Pasar mis datos» a la dirección nueva o a otro móvil
- Lo pidió Lorena: en la dirección de siempre sale un aviso (se puede cerrar) «Tenemos dirección nueva: derechoenruta.app». En la ventana «Aa» hay «Pasar mis datos»: «Llevarme mis datos» guarda en un archivo lo que cada conductor tiene apuntado en su móvil (descansos, incentivos, fotos de la hoja y de muelles, ajustes) y «Traer mis datos» lo pone en la otra dirección. Sin servidor: el archivo no sale del móvil. Si ya hay datos, pregunta si juntar o sustituir, y se puede deshacer. En 10 idiomas.

## Versión 229: «Próxima parada» bien en el ordenador con modo oscuro
- Lo pidió Lorena: en la web del ordenador con modo oscuro la tarjeta «Próxima parada» salía con fondo beige y los textos blancos («Ver en el calendario», el motivo) casi no se leían. Ahora es siempre el panel oscuro de la carretera, el motivo va sin caja gris y «Traducir» está en la línea del título sin tapar el cartel. En el móvil, con letra muy grande, el lugar ya no se parte por la mitad de una palabra.

## Versión 228: la foto de la hoja de trabajo, en grande
Lo pidió el padre (por Lorena, con un vídeo): en «Mis incentivos» > Semana > «Hoja de trabajo», la foto salía pequeña y cortada. Ahora la foto se ve entera y más grande; al tocarla («Ver en grande») se abre un visor encima de la página (en `ganancias.js`, `abreVisor`/`cierraVisor`): zoom con dos dedos, doble toque, botones + / −, «Girar», página anterior/siguiente y «Cerrar» (también Esc y el botón Atrás del móvil, que solo cierra el visor: se apunta un paso con la misma dirección). «Ver la hoja en PDF» enseña en pantalla cómo queda el PDF (cada foto en su A4, vertical o apaisada) con «Descargar» y «Enviar». Solo lee las fotos: no cambia cómo se guardan. Sin dominios nuevos. Prueba: `pruebas/ganancias-visor.cjs` (hoja inventada, 320, 412 oscuro y PC).

## Versión 227: la Comparadora lee bien la nómina de Calsina
- Lo pidieron el padre y Lorena (por el Coordinador, 26–27/11/2026), con su nómina real (que no se guarda: las pruebas usan nóminas INVENTADAS con la misma forma).
- `nomina-lector.js`: fila de totales con los importes debajo (REM. TOTAL, P.P.EXTRAS, BASE S.S., BASE A.T. Y DES., BASE I.R.P.F., T. DEVENGADO, T. A DEDUCIR), un nombre solo con su importe debajo (LÍQUIDO A PERCIBIR), COSTE EMPRESA en la misma línea, trozos de pdf.js pegados que se juntan, y el bloque «DETERMINACIÓN DE LAS BASES… APORTACIÓN DE LA EMPRESA» aparte (`bloque`: base, tipo y aportación; nunca un descuento). Mes: «FECHA 30 SEPTIEMBRE 2026» o «DATA 30 SETEMBRE 2026» manda, luego «TOTAL C/D SEPTIEMBRE»; las fechas de antigüedad, alta o nacimiento no cuentan. Códigos y nombres de Calsina: bestreta = anticipo, dietes, productividad, CONT.COMU, formación. La cuantía, el precio y el código de cada línea van en `detalle`. Comprobaciones nuevas (`lectura`, solo avisan): cada cotización e IRPF = base × su %, y base = remuneración total + pagas extra.
- `nomina.js`: «He leído esto» con coste empresa, remuneración total, parte de las pagas extra, «Línea por línea» (código, cuantía × precio, cobro o descuento), «Lo que paga la empresa por ti» y qué son las bestretas. Informe: lo que paga la empresa y el coste empresa en los totales, las bestretas como anticipos, y en el resumen cuánto de cada 100 € se va en Seguridad Social e IRPF, el % de IRPF, coste empresa frente a lo que llega, los km y el €/km del incentivo y las horas de nocturnidad. `numero()` con punto de miles también en 4 cifras.
- Pruebas: 16 casos «Calsina» en `pruebas/nomina-lector.cjs` (variantes: sin nocturnidad, mes en catalán, T. A DEDUCIR que no cuadra, otro tamaño de hoja, cotización mal calculada) y `pruebas/nomina-calsina-navegador.cjs` (dos PDF inventados con esa forma, en 360, 412 oscuro y 1280).

## Versión 226: «Qué es cada concepto» con los conceptos de la nómina de Calsina
- Lo pidió el padre (por el Coordinador, 27/11/2026). Tarjetas nuevas «Incentivo a la conducción» y «Productividad», explicadas con el acuerdo firmado que trajo el delegado (fuente citada y «Sin comprobar» en lo que el texto no dice, como el precio del km o de la operación), «Remuneración total», «Coste empresa» y «Qué quieren decir «*» y «-»».
- Cada tarjeta dice cómo sale en la nómina («En tu nómina: BASE S.S.», «BESTRETA», «NOCTURNITAT»…) y el buscador encuentra esas palabras. Porcentajes de las cotizaciones del trabajador (4,70 / 1,55 / 0,10 / 0,15 %) y de la empresa (23,60 / 0,75 / 6,70 / 5,50 / 0,60 / 0,20 %); los anticipos (bestretas) explicados.
- Tarjetas de solo explicación en `SOLO_EXPLICA` y nombres de la nómina en `EN_NOMINA` (nomina.js); no cambian las casillas de la comparadora ni lo guardado en el móvil.

## Versión 225: informe de la Comparadora como el del padre, y el mes bien leído
Lo pidió el padre con un ejemplo (26/11/2026, por Lorena). El informe va en 5 partes: «1. Lo que te llega al banco» (las dos cifras en grande y la diferencia en color, con una frase), «2. Los totales» (devengado, a deducir, líquido, Seguridad Social, IRPF, pagas, y las bases de cotización y del IRPF si se leyeron las dos), «3. ¿Por qué te llega menos/más…?» (lo que más pesa en la diferencia; si hay anticipos, su total y si explican casi toda la diferencia), «4. Concepto por concepto» (con los nombres que trae la nómina, `detalle` de `nomina-lector.js`, si se leyeron las dos y no se corrigieron a mano; si no, por grupos) y «5. En resumen» (lo que no cambia, lo que sale solo en una, lo que más cambia y comprobar los anticipos). Si las dos nóminas tienen el mismo nombre, las columnas dicen «1.ª nómina» y «2.ª nómina». Además (Lorena: «mejor que la foto si es posible»): importes con punto de miles (`eur` propio), el porcentaje de la diferencia, barras «Cuánto sube o baja lo que te llega al banco por cada cosa» (anticipos juntos), «—» donde un concepto no sale en una de las dos, y «Compartir el informe» (`window.compartir`; solo importes y frases). Mes: Lorena avisó de que salía «Abril 2007» (la fecha de antigüedad); ahora se cogen todas las fechas de la nómina y vale la más reciente que no esté en el futuro.

## Versión 224: Comparadora de nóminas con dos tarjetas
Lo pidió el padre con una maqueta (26/11/2026, por Lorena y el Coordinador): «Nómina A» y «Nómina B» → lectura automática → informe. Arriba, dos tarjetas grandes «1.ª nómina» y «2.ª nómina» (`#nom-slots`, `pintaSlot` en `nomina.js`), cada una con su «Elegir nómina» (un archivo). Al leerla enseña lo principal (devengado, a deducir, líquido, IRPF, base), si las sumas cuadran y «Ver y corregir lo leído» (editable); con «He leído esto y está bien» pasa a su columna; al desmarcar o «Quitar» se vacía. «Guardar en este móvil» es un botón (solo mes e importes, igual que antes); una guardada se pone en su tarjeta. Copiar a mano queda plegado («Copiar los importes a mano»). El informe empieza con un «Resumen» (bruto, lo que llega al banco, IRPF, Seguridad Social, pagas extra y prorrata, base de cotización si se leyeron las dos) y luego «Línea por línea». Las fotos siguen sin leerse (OCR pendiente de Lorena: necesitaría cambiar la CSP). Prueba `pruebas/nomina-lector-navegador.cjs` reescrita. Lo pidió Lorena al publicar: las casillas vacías ya no enseñan nada escrito (antes salía el nombre de la nómina, p. ej. «Abril 2007», en gris en cada casilla vacía, y «Ej. Octubre» en los nombres).

## Versión 223: leer nóminas de una en una y archivos sin extensión
Aviso del padre (26/11/2026, por Lorena y el Coordinador): «no coge las nóminas; pones una y ya no puedes hacer nada». Con una sola nómina leída solo salía «Poner como 1.ª nómina», y la siguiente volvía a ponerse como 1.ª: nunca se podían comparar leyéndolas de una en una. Ahora: con una nómina, «Poner como 1.ª» o «Poner como 2.ª» (resaltada la 2.ª si la 1.ª ya está); las nóminas leídas se van sumando (hasta 6) y con dos o más salen las dos listas; con un archivo que no se lee sale «Quitar lo leído». `nomina-lector.js`: si Android da el archivo sin extensión o como `application/octet-stream`, mira cómo empieza (`adivinaExt`: %PDF, foto, .doc viejo, ZIP de Word/Excel/OpenOffice); y nunca se queda en «Leyendo…»: a los 45 s avisa (`lento`). Etiqueta «Leer mis nóminas (una o varias)». Pruebas nuevas en `pruebas/nomina-lector-navegador.cjs`.

## Versión 222: «Borrar todo» en la Comparadora de nóminas
Lo pidió el padre (por el Coordinador, 26/11/2026). Botón «Borrar todo» bien visible arriba de la Comparadora (`#nom-borra-todo`, `pintaBorraTodo`/`borraTodo` en `nomina.js`): con confirmación en la propia página, borra las nóminas leídas y la pantalla «He leído esto», las casillas de las tres pestañas, los resultados y lo guardado en este móvil (`ccoo-nominas` y `ccoo-nominas-copia`), vuelve a «Dos nóminas» y dice «Todo borrado». Sale aunque no haya nada guardado. Otra ventana abierta se entera (`storage`). Mi jubilación y Mi baja médica no guardan nada de la nómina, así que no lo necesitan. Prueba en `pruebas/nomina-lector-navegador.cjs`.

## Versión 221: leer nóminas en PDF
Paso 2 del plan de la nómina, aprobado por Lorena (26/11/2026). `nomina-lector.js` (nuevo, común): lee en el móvil el texto de una nómina en PDF con pdf.js (`lib/pdfjs`), junta las líneas, reconoce cada concepto por su etiqueta (salario base, plus convenio, antigüedad, horas extra, prorrata, dietas, kilometraje, contingencias comunes, desempleo, FP, MEI, IRPF, anticipo, totales, bases y líquido), usa las columnas «DEVENGOS»/«DEDUCCIONES» si las hay, empareja las bases en tabla, saca el mes y comprueba las sumas (`revisa`). Comparadora: «Leer mis nóminas en PDF» (hasta 6), pantalla «He leído esto» por nómina, editable, con avisos si no cuadra y lo que no ha reconocido; no compara sin marcarla; rellena la 1.ª y la 2.ª. Guardar es opcional (casilla, por defecto no): `ccoo-nominas` con solo mes e importes, copia en `ccoo-nominas-copia`, otra ventana se entera (`storage`), «Borrar todo lo guardado». Mi jubilación y Mi baja médica: «Coger la base de una nómina (PDF)» con pregunta antes de ponerla (baja por accidente de trabajo o enfermedad profesional = base de AT y EP). Además del PDF lee Word (.docx), Excel (.xlsx), OpenOffice (.odt, .ods), texto (.txt, .csv) y página web (.html) (lo pidió Lorena: «todo tipo de archivos»; los ZIP con `lib/jszip.min.js`, cargado solo al usarlo); .doc/.xls viejos y tipos raros dan aviso. Sin OCR (fotos y escaneados: aviso), sin CSP nueva, nada se envía. Traducción: `nomina-lector.js` en los grupos nomina, jubilacion y baja de `traducir`. Pruebas: `pruebas/nomina-lector.cjs` (sin navegador) y `pruebas/nomina-lector-navegador.cjs`, con nóminas inventadas. Las etiquetas se ajustarán con la muestra tapada del formato de Calsina.

## Versión 220: «Tapar datos privados» en Zona Conductores
Paso 1 del plan de la nómina en PDF, aprobado por Lorena (26/11/2026). Herramienta nueva (`tapar.js`, vista `#tapar`, tarjeta después de la Comparadora de nóminas): eliges un PDF o una foto y tapa en negro el nombre, DNI/NIE, IBAN o cuenta, n.º de afiliación, dirección, teléfono, email y código de trabajador. En un PDF con texto los busca solo (pdf.js de `lib/pdfjs`, por su forma y por la etiqueta de delante, sin tapar importes); en fotos y PDF escaneados se tapa a mano arrastrando el dedo (tocar un recuadro lo quita, «Deshacer lo último»). Vista previa, casilla «Lo he revisado» obligatoria y salida solo como imagen PNG nueva pintada en el móvil (sin texto debajo ni metadatos). Nada se sube ni se guarda (ni Supabase, ni localStorage, ni caché); al salir de la herramienta se borra de la memoria. Sin CSP nueva, sin OCR, sin base de datos. Traducida a los 9 idiomas con el grupo `tapar` de la función `traducir`. Pruebas: `pruebas/tapar.cjs` (detección con datos inventados) y `tapar` en `humo.cjs` y en las de traducción.

## Versión 219: traducción de la «Comparadora de nóminas»
Petición n.º 74 del padre, con el permiso de Lorena (26/11/2026). La comparadora sale con el selector «Idioma · Language» como las demás herramientas de Zona Conductores (`ZonaIdioma("nomina", "v-nomina", …)` en `nomina.js`; los nombres de las secciones van entre `/* textos */`). Grupo `nomina` en la función `traducir` (copia en `herramientas/funciones/traducir.ts`, ya desplegada). Arreglo de la función para todas las herramientas: quita las negritas que Gemini pone de más (sobre todo en los huecos como `{n}`, que hacían tirar la traducción) y, si algún trozo no sale porque Gemini está saturado, devuelve lo demás con `parcial` y no lo guarda, ni en Supabase ni en el móvil (`zona-idioma.js`), para pedirlo entero la próxima vez. Pruebas: `nomina` en `pruebas/traducir-textos.cjs` y en `pruebas/traducir-navegador.cjs` (dos nóminas, «Con el convenio» y «Conceptos»).

## Versión 218: «Comparadora de nóminas» en Zona Conductores
Petición n.º 74 del padre. Herramienta nueva (`nomina.js`, vista `#nomina`) con tres pestañas: «Dos nóminas» (cada línea de dos nóminas tuyas con la diferencia, los totales, el líquido y un resumen de lo que más cambia), «Con el convenio» (salario base, plus convenio, antigüedad, prorrata y hora extra contra los mínimos del convenio de Girona 2026-2027 de `convenio-girona.js`) y «Qué es cada concepto» (26 conceptos explicados, con buscador). Los descuentos no se calculan, solo se comparan. No se guarda ni se envía nada. Aún sin traducción (falta el grupo «nomina» en la función `traducir`, que espera el visto bueno de Lorena). Prueba: `node pruebas/nomina.cjs`.

## Versión 217: «Aparcamientos en mi ruta» en morado
Petición n.º 73 del padre. En «Utilidades en ruta», la tarjeta de «Aparcamientos en mi ruta» pasa del marrón al mismo morado que «Accesos y muelles» (`styles.css`, regla de la v215) y también en el PC (`web-pc.css`, que las ponía todas amarillas menos muelles: el marrón de la v215 tampoco se veía en el PC). Igual en claro y oscuro.

## Versión 216: «Mi jubilación» y «Mi baja médica» en Zona Conductores
Petición n.º 72 del padre. Dos calculadoras nuevas, después de «Mi hora ordinaria», solo con datos comprobados en el BOE el 24/11/2026 y en el artículo 24 del convenio de Girona 2026-2027 (BOP n.º 160).
- `jubilacion.js`: edad según los años cotizados (LGSS art. 205 y DT 7.ª), base reguladora (art. 209), porcentaje (art. 210 y DT 9.ª), anticipada voluntaria (art. 208) y por despido o cierre (art. 207, no para autónomos), pensión máxima y mínimas de 2026 (RDL 3/2026). Recuadro: los conductores profesionales todavía no tienen jubilación anticipada por la profesión. Las tablas de recortes se copiaron del texto del BOE con un programa, no a mano.
- `baja.js`: lo que paga la Seguridad Social (LGSS arts. 169, 171 y 173, Decreto 3158/1966, RD 53/1980) y lo que completa la empresa por el convenio.
- No se guarda nada ni se pregunta el sexo. Iconos `arena` y `salud` en `iconos.js`. Pruebas: `pruebas/jubilacion.cjs` (33 casos) y `pruebas/baja.cjs` (26). Además `pruebas/jub-baja-pantalla.cjs` (177 comprobaciones: 320–412 px y PC, oscuro, letra muy grande, casillas vacías, lo que se esconde, buscador y bases escritas como «2.100», «2.100,50» o «2100 €», que antes se leían como 2,1 €).
- Traducción: grupos `jubilacion` y `baja` en la copia de `traducir` (`herramientas/funciones/traducir.ts`); hay que desplegarla en Supabase (con el permiso de Lorena).

## Versión 215: «Aparcamientos en mi ruta» dentro de «Utilidades en ruta», en marrón
- Petición n.º 71 del padre: la tarjeta de «Aparcamientos en mi ruta» ya no sale suelta en Zona Conductores (ni en su segunda fila de pestañas); va dentro de «Utilidades en ruta», la tercera (detrás de «Accesos y muelles», que sigue segunda) y con fondo marrón. La herramienta y lo guardado en el móvil no cambian. `UTIL` y `TARJETAS_COND` en `app.js`; color en `styles.css`.

## Versión 214: guía de testigos, n.º 27 como en el libro
- Repasados todos los iconos del cuadro (1-39) y de los avisos rojos contra las fotos del libro: todos se parecen menos el n.º 27 (ayuda de arranque en pendiente), que se ha redibujado como en la pág. 107 (arcos a la izquierda y camión en la cuesta).

## Versión 213: guía de testigos, iconos de los avisos amarillos como en el libro
- Lo pidió Lorena: que los iconos de los avisos amarillos sean los mismos dibujos que el manual DAF del padre. Se han redibujado 15 copiando la forma del libro (págs. 82-94): pise el pedal de freno, avería del vehículo, ACC, PCC, sensor sucio y AEBS, airbag, suspensión neumática, forros de freno, lavaparabrisas, multimedia, filtro de aire, caja de herramientas, panel de instrumentos, desplazamiento en pendiente y ángulo muerto delantero.
- Son dibujos nuestros (`testigos-iconos.js`, bloque v213); las fotos del manual no se publican. Las luces de la pág. 90 siguen con el aviso general hasta tener la pág. 89.

## Versión 212: guía de testigos, parte C (avisos amarillos del manual DAF)
- Petición del padre (manual DAF, parte C): 106 avisos amarillos de la pantalla (págs. 75-94), con el texto del manual. Salen después de los rojos, con el borde ámbar y «Aviso amarillo en la pantalla: sigue con precaución». «Qué hacer» y «Precaución» con lo que dice el manual para todos los amarillos (pág. 75), salvo cuando el aviso dice otra cosa (por ejemplo «Presión de aceite baja»: parar el motor). Si el manual solo da el nombre, la tarjeta lo dice.
- 20 dibujos nuevos nuestros (`testigos-iconos.js`, claves `a-*`); los demás, los del cuadro y los rojos.
- Faltan las págs. 88, 89 y 95 (pedidas al padre): los 5 avisos de luces de la pág. 90 llevan el dibujo general hasta tener la 89. Los avisos de la carrocería (págs. 95-97, solo nombres y según el equipo del camión) no se ponen aún.
- Quitados de «Otros, sin comprobar» los 9 que ya salen (batería, airbag, EBS, pastillas, filtro de aire, caja de cambios y su temperatura, crucero y limpiaparabrisas). Quedan 6.
- Traducción: la función `traducir` admite 500 textos por herramienta; los códigos de `testigos.js` (grupo, icono, color) van ahora con comillas simples para no contar como texto (426). Sin cambios en el servidor.

## Versión 211: guía de testigos, parte B (avisos rojos del manual DAF) y en otros idiomas
- Petición del padre (manual DAF, parte B): los 28 avisos rojos de la pantalla (págs. 70-75), con el texto del manual, la precaución cuando la hay y «Qué hacer» con lo que dice el manual para todos los avisos rojos (pág. 70). Salen los primeros y en rojo. 12 dibujos nuevos nuestros (`testigos-iconos.js`, claves `r-*`); los demás, los mismos del cuadro.
- Quitados de «Otros, sin comprobar» los 6 que ya salen en estas páginas (presión de aire, aceite, temperatura y nivel del refrigerante, cabina, EBS).
- Traducción (Lorena: «que esté la traducción sí»): la guía usa `zona-idioma.js` como las demás de Zona Conductores (selector «Idioma · Language», por defecto español). Grupo nuevo `testigos` en la función `traducir` (copia en `herramientas/funciones/traducir.ts`). Todo se pinta con `Z.T`; el buscador busca en español y en el idioma elegido. Pruebas: `traducir-textos.cjs` y `traducir-navegador.cjs` con el grupo nuevo, `utilidades-v196.cjs`.

## Versión 210: guía de testigos con el manual DAF del padre (parte A: cuadro 1-39)
- Petición del padre: «Cambia los testigos por estos», con las fotos de su manual DAF (XF, XG, XG+ y CF). Primera parte: los testigos del cuadro, números 1 a 39 (págs. 101-109 del manual).
- Cada testigo del cuadro lleva su número, el nombre y el texto tal como vienen en el manual, y «Comprobado en manual DAF, pág. N». Nada inventado: si el manual solo da el nombre, la tarjeta lo dice.
- 58 dibujos nuevos hechos por nosotros con la misma forma que en el manual (`testigos-iconos.js`). Las fotos del manual no se publican (derechos de DAF).
- Los testigos de antes que aún no están en esas páginas siguen abajo como «Otros, sin comprobar»; las partes B y C (avisos rojos y amarillos de la pantalla, págs. 70-97) los irán cambiando.
- Filtros «Del cuadro (manual DAF)» / «Otros, sin comprobar» en vez de por color; el buscador también busca por el número del cuadro y en el texto del manual. Prueba: `pruebas/utilidades-v196.cjs`.

## Versión 209: buscar por parecido y lista propia de ciudades de Europa (libreta de muelles, mapas y rutas)
- Lo pidieron el padre y Lorena: el buscador de la libreta y el de «Buscar un sitio» encima de los mapas ya no distinguen mayúsculas, tildes, ñ ni ç («lleida», «LÉRIDA», «lléida»; «barçelona»; «coruna»).
- Vale escribir el principio de la palabra («merca») o un trozo («cadona»), y también junto («bonarea» por «Bon Àrea»).
- Aguanta faltas: una letra cambiada, de más o de menos, o dos letras cambiadas de sitio («leida», «barcelna», «bacrelona»); dos faltas en palabras de 8 letras o más.
- Lista pequeña de nombres en otros idiomas (`ALIAS` en `muelles.js`): Gerona/Girona, Lérida/Lleida, Saragossa/Zaragoza, Lisabona/Lisbon/Lisboa, Milán/Milano, Colonia/Köln, Amberes/Anvers/Antwerpen, Viena/Wien, Bucarest/București y otros. En el mapa se busca con el nombre de allí.
- Con texto, la libreta ordena del que más se parece al que menos; sin texto, como antes (por dificultad y nombre). Los resultados del mapa también van del más parecido al menos.
- Si no sale nada: «¿Quisiste decir…?» con hasta 5 nombres o pueblos de tu libreta (y en el mapa, también de la lista de ciudades) que se parecen; al tocar uno se busca.
- **Lista propia de ciudades de Europa** (`ciudades.json` + `ciudades.js`, 1016 ciudades, unos 64 KB, se carga solo al buscar y queda guardada para usar sin internet): las grandes de Natural Earth (dominio público) con sus nombres en castellano, francés, alemán, italiano, inglés, portugués, neerlandés, polaco… y unas 320 ciudades y pueblos de las rutas (Girona, Figueres, Torelló, Guissona, Narbona, Aviñón, Le Boulou, Padua, Venlo, Pitești, Nădlac…) de GeoNames (CC BY 4.0) sacados con Open-Meteo. Crédito en el propio archivo.
- Por qué: desde el 23/11/2026 a las 06:00 UTC los dos buscadores gratis que usa la función «ruta» (Photon y Nominatim) le contestan 403 al servidor de funciones de Supabase, y no se encontraba ningún sitio («Lyon», «Figueres»…): ni en el buscador de los mapas ni al calcular una ruta en «Aparcamientos en mi ruta». Ahora, si la función no encuentra el sitio o no contesta, se usa la lista propia; y en las rutas se le manda a la función la salida y el destino ya con sus coordenadas (el cálculo de la ruta sí funciona). Sin internet, el buscador del mapa de muelles también encuentra las ciudades de la lista.
- Lo que no está en la lista (pueblos pequeños, códigos postales) sigue necesitando que la función «ruta» vuelva a encontrar sitios: el arreglo de la función (añadir Open-Meteo de reserva) es del servidor y espera el permiso de Lorena.
- Todo en el móvil: sin dominios nuevos ni cambios en la CSP. Pruebas: `pruebas/muelles-v209.cjs` y `pruebas/ciudades-v209.cjs` (54 ciudades escritas de varias formas).

## Versión 208: datos de túneles comprobados en webs oficiales (petición 66)
- Kennedytunnel (Amberes): categoría D, no E (Centro de Tráfico de Flandes). Liefkenshoek A, comprobado.
- Elbtunnel (Hamburgo): E de 5 a 23 h y C el resto, en vez de D (sale «Sin comprobar»: la web del ministerio alemán no se pudo abrir).
- Dartford: categoría C (GOV.UK) y altura 4,80 m oeste y 5,03 m este (legislation.gov.uk). Fréjus: máximo 70 km/h y 150 m (SITAF).
- Los testigos DAF siguen «Sin comprobar»: el manual oficial de DAF solo se descarga con el número de bastidor de un camión.

## Versión 207: fotos de la libreta, buscar un sitio en el mapa de muelles, «Estoy aquí» y «Cerca de mí»
- **Fotos de la libreta** (lo vio el padre: las fichas le volvían sin fotos). Causa: desde la v202 «Descargar archivo» iba sin fotos y al cargarlo no se avisaba. Cargar un archivo nunca borró fotos; borrar una ficha sí borra la suya. Ahora «Descargar archivo» vuelve a llevar las fotos, como al principio, y «Descargar sin fotos (pesa menos)» queda aparte (`#mue-descarga-sin`). Cada ficha que tiene foto pero va sin ella lleva `tf: 1`, y al cargarla se avisa «N fichas tenían foto en el otro móvil pero llegan sin ella». Al borrar una ficha con foto, el aviso dice que la foto no vuelve. Prueba nueva: `pruebas/muelles-fotos-v207.cjs` (11 fichas con foto por .txt, Word y sin extensión; cargar encima no borra fotos).
- Lo pidió el padre (nota 071 del vault). Sin tocar la CSP: el buscador de pueblos usa la misma función «ruta» de Supabase que «Aparcamientos en mi ruta» (pueblo, ciudad o código postal; si hay varios, pregunta cuál). Las coordenadas («41.98, 2.82», «41,98 2,82») y los enlaces de Google Maps, OpenStreetMap o `geo:` se leen en el móvil sin enviar nada. Un enlace corto sin posición lo explica.
- Buscador encima del mapa de «Elegir en el mapa» y del mapa de clientes. Con coordenadas pone el punto; con un pueblo lleva el mapa allí y dice «Ahora toca justo en la puerta de camiones». Enter en el buscador no guarda la ficha.
- «Estoy aquí: marcar mi posición» (antes «Usar mi posición ahora») y el botón de al lado pasa a «Mover el punto en el mapa». Botón de la diana en los dos mapas: «Mi posición» y, en el de clientes, «Cerca de mí» (cuántos clientes hay a menos de 50 km).
- En la lista, «Cerca de mí (50 km)»: solo los clientes a menos de 50 km, del más cerca al más lejos, con «A N km de ti».
- La posición solo se pide al pulsar y se queda en memoria mientras la página está abierta: no se guarda ni se envía (nota en el formulario). Errores con una sola acción (sin permiso, ubicación apagada).
- Prueba nueva: `pruebas/muelles-v207.cjs` (ubicación permitida y sin permiso, 320/412 px, claro y oscuro).

## Versión 206: la libreta que el móvil convierte en un documento de Word se carga igual
- El padre vio que el archivo que llega por WhatsApp (`DOC-20261122-WA0060`, sin extensión) el móvil lo convierte en un Word («Documento (1) (4)», OneDrive) al guardarlo o abrirlo. Ahora «Cargar archivo de libreta» también abre un .docx: saca el texto de `word/document.xml` (párrafos y trozos `<w:t>`, entidades XML) y busca la libreta dentro.
- Las comillas que cambia Word (“ ”) se arreglan antes que las «…», así un «…» escrito dentro de una ficha se respeta.
- Un Word sin libreta: «Ese documento de Word no lleva ninguna libreta…» (una sola acción).
- Prueba nueva: `pruebas/muelles-v206.cjs` (libreta descargada de la app → .docx como lo guarda Word, con y sin comillas tipográficas y sin extensión; el archivo de WhatsApp tal cual, .json.txt y .bin; Word sin libreta; selector sin «accept» y con varios a la vez).

## Versión 205: arreglo urgente, la libreta que llega cortada se carga igual
- Con la v204, al compañero le salía «El archivo no ha llegado entero» y no se cargaba nada. Ahora la libreta se lee ficha a ficha: cada ficha entera vale aunque el resto llegue cortado (WhatsApp corta los mensajes de más de 65.536 letras) o mezclado con otros mensajes («Exportar chat» de WhatsApp: ZIP con un .txt con fecha y nombre delante y más mensajes detrás). También se leen varias libretas en el mismo texto. Nunca borra ni repite.
- El archivo dice cuántas fichas lleva (primer elemento `{libreta, total}`, que las versiones anteriores ignoran). Así se avisa con «Llegaron N de M fichas» y qué hacer: «Descargar archivo» y mandarlo como documento.
- Con fotos y muy grande (más de 6 MB), «Descargar con fotos» lo baja en partes (`…-parte-1-de-2.txt`). Cada parte se lee sola, y «Cargar archivo de libreta» deja elegir varias a la vez y las une.
- Mapa por encima de la cabecera (lo vio el padre): al subir la pantalla, los botones + y − de Leaflet (z-index 1000) salían encima de la cabecera y de la barra de abajo. Cada mapa encierra ahora sus capas (`isolation: isolate; z-index: 0`) y a pantalla completa sigue arriba. Prueba `pruebas/mapa-cabecera.cjs` (elementFromPoint, de 320 a 412 px, claro y oscuro, mapa de clientes y el de elegir el punto).
- Prueba nueva: `pruebas/muelles-v205.cjs` (libretas de 5, 50 y 300 fichas, con y sin fotos; cortadas a 65.536 letras y al final; «Exportar chat»; dos libretas en un chat; UTF-16; BOM; ZIP; texto pegado; partes; y que la v204 lea el archivo nuevo).

## Versión 204: arreglo urgente, la libreta que llega comprimida por WhatsApp se abre sola
- El padre vio que lo que le llegaba por WhatsApp la app lo tomaba por un ZIP y pedía «Ábrelo antes»; descargado desde la app sí iba. Ahora «Cargar archivo de libreta» abre el ZIP en el móvil (`lib/jszip.min.js`, se carga solo al hacer falta y está en la caché del service worker), busca dentro todas las libretas (subcarpetas, ZIP dentro de ZIP, UTF-16, archivos de la v190 en adelante) y las carga todas sumando el resultado. Nunca borra ni repite.
- Mensajes con una sola acción: ZIP sin libreta, estropeado, demasiado grande (60 MB el ZIP, 25 MB cada archivo) o sin conexión para abrirlo. Nada de «descomprimir».
- Texto de ayuda: «Si te lo han mandado a ti: no hace falta abrir ni descomprimir nada. Pulsa «Cargar archivo de libreta» y elige lo que te llegó» (se traduce al rumano con el selector).
- Prueba nueva: `pruebas/muelles-v204.cjs` (descarga real → ZIP con varios nombres → cargar con y sin datos, subcarpetas, varias libretas, ZIP dentro de ZIP, UTF-16, vacío, estropeado, muy grande, sin conexión).

## Versión 203: «Accesos y muelles» en segundo lugar
- Lo pidió el padre (pasado por Lorena, 22/11/2026): en «Utilidades en ruta», la tarjeta morada «Accesos y muelles» sale la segunda, justo después de «Restricciones en mi ruta». Cambiado el orden en el origen (`TARJETAS_COND` y `UTIL` de `app.js`), no con CSS, así el lector de pantalla y el tabulador siguen el mismo orden. También en la descripción de la tarjeta «Utilidades en ruta».

## Versión 202: arreglo urgente, cargar la libreta de Accesos y muelles en el móvil del compañero
- Aviso del padre: los compañeros descargaban el archivo pero no lo podían cargar. El selector ya no filtra por tipo (WhatsApp lo cambia a «.bin», sin extensión o «.json.txt») y el archivo se reconoce por lo que lleva dentro: quita BOM y caracteres invisibles, lee UTF-16, saltos de Windows, comillas tipográficas, texto de más alrededor y prefijo en minúsculas. Archivos de versiones anteriores siguen valiendo.
- Nunca en silencio: mensaje claro si es una foto, un PDF, un ZIP, está vacío, ha llegado cortado o no es una libreta (con la pista de pedirlo otra vez o de pulsar «Actualizar» si el compañero tiene una versión vieja). No se borra ni se repite nada.
- Recibir en 2 toques: «Cargar archivo de libreta» también en la libreta vacía. Lo recibido sale marcado «Recibida de un compañero» (campo `rec` en `ccoo-muelles`, que no se pasa al compartir), con el filtro «Recibidas», el botón «Ver las recibidas» y «Ya la he revisado: quitar la marca».
- «Pasar mis fichas»: todas o elegir con casillas; por defecto archivo pequeño sin fotos y «con fotos» aparte. Texto de ayuda (se traduce al rumano con el selector de idioma).
- Prueba nueva: `pruebas/muelles-v202.cjs`.
- Petición n.º 69 del padre: en «Ferry y tren», la barra «Interrupciones: … de 1 h como mucho» pasa al recuadro blanco, debajo de los minutos de embarcar y desembarcar (`#fe-barra-caja`), para verla mientras se pulsa −5 / +5. Ya no sale repetida en el resultado.

## Versión 201: dibujos de la Guía de testigos como los de Gemini
- Petición n.º 65 (orden de Lorena: «los iconos de Gemini tal cual»). Cada testigo lleva su dibujo en una caja oscura redondeada (como el cuadro del camión), en claro y en oscuro.
- `testigos-iconos.js`: los 24 dibujos de la guía de Gemini copiados tal cual y 17 más hechos con el mismo estilo. Son dibujos fijos del archivo (nunca datos de nadie).
- Dos testigos nuevos que tenía la guía de Gemini: «Frenada de emergencia (AEBS) o radar no disponible» y «Eje elevable subido». El buscador y los filtros siguen igual.
- Añadido de Lorena: que se parezcan a la imagen «25 luces del tablero» (solo referencia, no se copia). Rehechos con nuestro dibujo: motor (más grande), aceite, gasoil, cinturón, airbag, control de tracción, filtro de partículas y bujías. Nuevos: «Líquido del limpiaparabrisas bajo» y «Temperatura alta de la caja de cambios o del retarder» (44 testigos). Cada testigo dice en pequeño «Sin comprobar» (o «Comprobado en…»).

## Versión 200: descargar la libreta de Accesos y muelles
- Petición n.º 67 (ampliación pasada por Lorena: «quiere que se pueda DESCARGAR, no mandar»). En «Pasar mi libreta a otro móvil»: «Descargar archivo» (con fotos) y «Descargar sin fotos» guardan `libreta-muelles-AAAA-MM-DD[-sin-fotos].txt` directamente en Descargas (Blob + `<a download>`, sin el menú de compartir), con el tamaño aproximado antes y un mensaje al acabar. Antes de descargar se comprueba que el archivo se vuelve a leer entero. Si el navegador no deja descargar, lo dice y ofrece «Compartir» o «Copiar».
- «Compartir» (menú del móvil) queda aparte y secundario; fuera la palabra «Mandar». «Abrir un archivo» pasa a «Cargar archivo de libreta» (acepta .txt y .json): añade sin repetir ni borrar y dice cuántos son nuevos y cuántos ya estaban.
- Texto «Haz una copia de tu libreta de vez en cuando»: el mismo archivo sirve de copia de seguridad. La clave `ccoo-muelles` no cambia.
- Prueba nueva: `pruebas/muelles-v200.cjs` (descarga con y sin fotos, cargar el archivo en otra ventana, sin repetir, claves intactas, sin compartir ni descargar, 320 px oscuro, sin errores ni CSP).

- Petición n.º 68 del padre: en «Utilidades en ruta» la tarjeta de «Accesos y muelles» va en morado y las demás siguen amarillas (`styles.css` y `web-pc.css`, `.desc-promo.cond.util[href="#muelles"]`).

## Versión 199: Gálibos y túneles, y horario en Accesos y muelles
- **Gálibos y túneles** (petición n.º 66 del padre; `galibos.js` + `galibos-datos.js`, `#galibos`, en Zona Conductores > Utilidades en ruta): lo primero es la información de 24 túneles (Pirineos y España, Alpes, Alemania y Benelux, Canal de la Mancha): altura máxima, categoría ADR explicada, velocidad, distancia entre camiones, normas y alternativa. «¿Puedo pasar con mi carga?»: se elige el código de túnel de la carta de porte (p. ej. (D/E), con «en cisterna») y cada túnel dice SÍ / NO / CON CUIDADO con el motivo (ADR 8.6.4). Plegado, la altura del camión: rojo si no cabe y ámbar si sobran menos de 10 cm. Guarda `{codigo, cisterna, mucho, alto}` en `ccoo-galibos`. Solo llama al 112.
  - Cada dato dice «Comprobado en…» (Bison Futé y la lista del CETU de Francia, el BOE del Somport y la resolución de Cataluña de 2026) o «Sin comprobar: confirma con la señal». Si un dato del túnel está sin comprobar, un «SÍ» sale como «CON CUIDADO». Corregido respecto al archivo de Gemini: Mont Blanc 4,70 m (no 4,05) y solo Euro 5 y 6; Fréjus categoría C con escolta y prohibido Euro 0–2; Somport categoría A con control y convoy para los códigos B y C; Cadí y Vielha con restricciones por días y horas (no prohibido siempre).
  - Para revisar un dato: en `galibos-datos.js`, poner el valor y en `comp` la fuente y la fecha. Pruebas: `pruebas/galibos-v199.cjs` (50 casos, incluido (D/E) en cisterna: pasa A, B y C; no D ni E).
- **Horario en Accesos y muelles** (petición n.º 67): «EPIs» pasa a «Horario» de verdad (días y hasta 2 tramos por día, o abierto 24 h), con «Abierto ahora» / «Cerrado ahora · abre…» y el filtro «Solo los abiertos ahora». Lo escrito antes en EPIs se queda como «Nota del horario». Va dentro de las fichas de `ccoo-muelles` (campo `hor`), también al pasar la libreta. Además va lo de la versión 197 (que no llegó a publicarse sola).

## Versión 198: Ferry y tren rehecho (arreglo urgente de la petición 64)
- El padre dijo que «no da resultado de nada»: pedía cuatro fechas con día y hora y, hasta tenerlas todas, solo decía «Pon las cuatro horas». Ahora va como la calculadora de Gemini que usaba: trae valores de ejemplo y siempre enseña el resultado (semáforo «Descanso válido» / «No vale así», hora a la que puede volver a conducir, pasos, barra de interrupciones de 1 h como mucho).
- Hora de empezar a descansar y minutos (descanso en tierra antes de embarcar, embarcar, viaje y desembarcar) con botones −5/+5; travesías de ejemplo (Calais–Dover, Barcelona–Civitavecchia, Algeciras–Tánger Med, Eurotúnel), con duración aproximada; «Copiar resumen».
- Reglas del art. 9.1 del Reg. 561/2006 (cambiado por el 2020/1054) comprobadas en EUR-Lex, cada una con su fuente; lo dudoso (parte de 9 h del descanso en dos partes, cómo se marca en cada tacógrafo) sale como «sin comprobar». Sin la «regla D» de 24 h de Gemini (contaba desde el sitio equivocado).
- Pruebas: pruebas/ferry-v198.cjs (39 casos).

## Versión 197: Accesos y muelles sin fichas repetidas y libreta con o sin fotos
- Lo vio el padre (le salían clientes repetidos hasta 15 veces y WhatsApp no aceptaba la libreta con fotos). En `muelles.js`:
  - Al pegar, una ficha con el mismo id y el mismo nombre que una tuya es la misma (aunque se cambiara «Cómo entrar»): no se añade y se queda la tuya. Al comparar no cuentan espacios, mayúsculas ni acentos. Pegar nunca borra nada.
  - Si ya hay repetidas (nombre, sitio y «Cómo entrar» iguales), aviso «Tienes N fichas repetidas» con «Quitar las repetidas» (pide confirmación; se queda la que tiene foto o la más reciente; copia antes en `ccoo-muelles-copia` y botón «Deshacer»; las fotos no se borran).
  - «Pasar mi libreta»: «Copiar sin fotos», «Copiar con fotos» (dice los KB) y «Mandar como archivo» (menú de compartir del móvil; si no, se descarga un .txt). Al recibir: pegar o «Abrir un archivo».
  - `ccoo-muelles` y las fotos (IndexedDB) no cambian de formato. Pruebas en `pruebas/muelles.cjs` (el caso del padre: 3 clientes y una copia vieja pegada 15 veces).

## Versión 196: Ferry y tren y Guía de testigos
- Peticiones n.º 64 y 65 del padre: dos herramientas nuevas en Zona Conductores > Utilidades en ruta (solo en español; las cuentas se prueban sin navegador en `pruebas/utilidades-v196.cjs`).
- «Ferry y tren» (`ferry.js`, `#ferry`): dice si el descanso a bordo vale según el art. 9 del Reglamento 561/2006 (cambiado por el 2020/1054): cortes de como mucho 1 hora para embarcar y desembarcar, litera o camarote, el semanal normal solo con viaje de 8 h o más y camarote, el diario reducido sin cortes; y a qué hora puedes volver a conducir. Guarda el tipo, la litera y los minutos en `ccoo-ferry`.
- «Guía de testigos» (`testigos.js`, `#testigos`): carpetas por marca (de momento DAF, 40 testigos) con cómo se ve, color, qué significa y qué hacer; buscador y filtro por color. Para otra marca, otra entrada en `MARCAS`. Guarda la carpeta abierta en `ccoo-testigos`.
- Iconos nuevos `barco` y `testigo` en `iconos.js` (y `tunel`, para «Gálibos y túneles», que va en otra versión).

## Versión 195: foto en las fichas de clientes de Accesos y muelles
- Petición n.º 63 del padre: en cada ficha abierta, botón «Añadir una foto» (luego «Cambiar la foto» y «Quitar la foto»). La foto se reduce en el móvil a 1280 px en JPEG (así también pierde los datos de la foto, como la posición GPS) y se guarda solo en ese móvil, en IndexedDB (`ccoo-muelles-fotos`, almacén `fotos`, clave = id de la ficha). La libreta (`ccoo-muelles` de localStorage) no cambia nada. La foto pasa con la ficha (lo pidió el padre): «Copiar para un compañero» y «Copiar mi libreta» la meten en el texto en pequeño (480 px o menos) y, al pegarlo en otro móvil, la ficha llega con su foto (también a un cliente que ya tenías sin foto). Si la libreta con fotos es muy larga para la app de mensajes, la web lo avisa. Al borrar la ficha se borra su foto. Pruebas en `pruebas/muelles-navegador.cjs` (también con dos ventanas).

## Versión 194: «Cerrar el mapa» en el mapa de clientes
- Petición n.º 62 del padre: en «Accesos y muelles», debajo del «Mapa de mis clientes», botón «Cerrar el mapa» (`#mue-cierra-mapa`, `cierraMapa` en `muelles.js`): esconde el mapa (y sale de pantalla completa si hacía falta) y vuelve «Ver el mapa». El mapa no se destruye, así que al volver a abrirlo sale enseguida. No cambia lo guardado en el móvil. Pruebas en `pruebas/muelles-navegador.cjs`.

## Versión 193: mapa de clientes a pantalla completa y fichas plegadas en Accesos y muelles
- Petición n.º 61 del padre: en «Mapa de mis clientes», botón «Pantalla completa» dentro del mapa (como en «Aparcamientos en mi ruta»): el mapa ocupa todo el móvil y se mueve con un dedo; «Cerrar mapa», Esc o cambiar de apartado vuelven, y al tocar un punto se cierra y se abre su ficha. Las fichas de la lista salen plegadas (`<details>`: nivel, nombre y sitio, con «Ver detalles»); al tocarlas se ven los detalles. Lo abierto se recuerda mientras la página sigue abierta (`ABIERTAS`); se abren solas la recién guardada, la que se busca si sale una sola y la que se toca en el mapa. No cambia lo guardado en el móvil. Icono nuevo `grande`. Pruebas en `pruebas/muelles-navegador.cjs`.

## Versión 192: «Elegir en el mapa» en Accesos y muelles
- Petición n.º 60 del padre: en el formulario de un cliente, junto a «Usar mi posición ahora», el botón «Elegir en el mapa» abre un mapa dentro de la ficha (el mismo Leaflet de `lib/` y las mismas teselas de OpenStreetMap). Se toca la puerta de camiones (o se arrastra el punto) y se rellenan latitud y longitud; «Quitar el punto» las vacía y, si se escriben a mano, el punto se mueve. Se guarda con «Guardar», como siempre, solo en el móvil. Sin internet lo dice y se pueden escribir los números. Empieza en el punto ya escrito, si no en el último cliente con posición, si no en España. Icono nuevo `mapa`. Pruebas en `pruebas/muelles-navegador.cjs`.

## Versión 191: «Mis incentivos» con fondo de billete de 100 euros
- Petición n.º 59 del padre (solo visual): la tarjeta «Mis incentivos» de Zona Conductores y su pastilla de la segunda fila llevan un fondo de billete de 100 euros. Es un dibujo con la idea del billete (verde, ondas, arco, estrellas, «100» y «€»), no una copia del billete de verdad: `billete-100.svg` (la parte derecha) y `billete-onda.svg` (las ondas, repetidas). Variables `--billete` y `--billete-marco` en `styles.css`; en el PC, reglas en `web-pc.css`. Texto oscuro con sombra clara para que se lea igual en claro y en oscuro. Los dos SVG están en el precache de `sw.js`.

## Versión 190: «Accesos y muelles» en Utilidades en ruta
- Petición n.º 58 del padre (su archivo «Accesos y Muelles Difíciles», pasado por Lorena): herramienta nueva `muelles.js`, vista `#muelles` dentro de «Utilidades en ruta». Es la libreta de cada conductor: añadir, cambiar, borrar, buscar y filtrar por nivel (con forma y texto, no solo color), cómo entrar y maniobrar, dormir, baños, espera, EPIs, dibujo genérico de la maniobra, «Usar mi posición ahora» (solo si lo pide) y enlace al mapa. Se guarda solo en el móvil (`ccoo-muelles`); se puede copiar una ficha para un compañero y pasar la libreta a otro móvil (lo pegado se añade, no se borra nada). Sin los 5 clientes inventados del archivo, sin autores ni coordenadas falsas, sin emojis ni CDN. Icono `muelle`, grupo `muelles` en la función `traducir` y prueba `pruebas/muelles.cjs`.
- GPS (orden de Lorena, «añade la 1 y la 2»): en cada ficha con coordenadas, «Ir allí» abre la navegación en Google Maps, Waze u OpenStreetMap (enlaces https con `urlSegura`, el conductor elige; aviso «sigue las señales y el GPS de camión»). «Mapa de mis clientes» dentro de la página (Leaflet de `lib/`, las mismas teselas que Aparcamientos): un punto por cliente con coordenadas, con forma, color y texto según el nivel; al tocarlo se abre su ficha. Sin internet sale un mensaje claro y la libreta sigue funcionando; sin coordenadas no sale el mapa. Nunca se inventan coordenadas. Prueba `pruebas/muelles-navegador.cjs`.
- Idiomas en Zona Conductores (orden de Lorena: «que esté en español, pero con opción de otros idiomas»): por defecto siempre español (nunca se mira el idioma del móvil); el selector «Idioma · Language» con cada idioma escrito en su idioma; junto a él, en todas las herramientas, el botón «Español» para volver (`zona-idioma.js`, `.vuelve-es`, solo se ve con otro idioma elegido). La elección se guarda en `ccoo-mi-idioma` (solo el idioma). En Accesos y muelles, aviso de que lo que escribe el conductor no se traduce. Árabe de derecha a izquierda.

## Versión 189: sin pantalla de bienvenida en el ordenador
- Lo pidió Lorena: en la vista web del ordenador (`web-pc.css`/`web-pc.js`) ya no sale la pantalla de bienvenida (logo que se forma, camión que llega y logo que vuela a la cabecera). Las demás animaciones siguen. El móvil y la app siguen igual.

## Versión 188: tarjetas amarillas dentro de «Utilidades en ruta»

Dentro de «Utilidades en ruta» las 8 herramientas salen también en amarillo (lo pidió el padre por Lorena), para que se note que estás en esa página y no en Zona Conductores. La pastilla «Utilidades en ruta» de la segunda fila (móvil y PC) también es amarilla.

## Versión 187: «Utilidades en ruta» en Zona Conductores

- Petición n.º 56 del padre: Zona Conductores se queda con Mis descansos, Mis incentivos, Aparcamientos en mi ruta, Mi finiquito, Mi hora ordinaria y una tarjeta amarilla «Utilidades en ruta» (`#utilidades`).
- Dentro de «Utilidades en ruta»: Restricciones en mi ruta, Test de ADR, Diccionario del conductor, Simulador de carga, Peso por ejes y estiba, Multas en Europa, Cargas que sobresalen y Conversor rápido (`UTIL` en app.js). Las herramientas no cambian: los enlaces directos siguen igual; no salen en la segunda fila ni en los accesos de Inicio y la miga dice Zona Conductores › Utilidades en ruta › …
- Tarjetas de Zona Conductores en una lista (`TARJETAS_COND`, `tarjetasCond`).

## Versión 186: cargas que sobresalen y conversor rápido (Zona Conductores)
- Petición n.º 55: herramienta nueva «Cargas que sobresalen» (`sobresale.js`): cuánto puede sobresalir una carga indivisible por delante, por detrás o por los lados según el artículo 15 del Reglamento General de Circulación, con el dibujo visto desde arriba, cómo señalizarla (panel V-20, luces) y aviso si hace falta autorización de transporte especial.
- «Conversor rápido» (`conversor.js`): presión, distancia, velocidad, peso, galones, temperatura, pies y pulgadas, escribiendo en cualquiera de los dos cuadros. Las dos se traducen como el resto de Zona Conductores.
## Versión 185: revisión a fondo de las calculadoras (Zona Conductores)
- Lo hizo Lorena (17/11/2026): se han repasado todas las calculadoras y se corrigen errores de las cuentas (no las cifras del convenio).
- «Mi finiquito»: el mes de la baja cuenta como mes de 30 días (en febrero salían 28 o 29 y en los meses de 31, 31); si el alta es del mismo mes, solo desde ese día; los años de antigüedad van por aniversarios (la víspera del aniversario contaba un año menos); las pagas usan los días reales de cada semestre y de cada año (bisiestos); sin importes negativos.
- «Mi hora»: el texto decía «unas 160,5 horas al mes», y son unas 147 (1.766 ÷ 12), como en la cuenta.
- «Peso por ejes»: la quinta rueda a 0 m ya cuenta (antes se cambiaba por 0,55 m y podía decir «Correcto» con el motriz pasado); «Exceso» solo desde 1 kg de más; «Al límite» desde el 95 % de verdad; avisos si la carga del Simulador es más larga que la caja o si algún eje sale negativo.
- «Simulador de carga»: ya no dice «No cabe» por un redondeo de decimales; como mucho 300 palets por recogida (con muchísimos se quedaba colgado).
- «Test ADR»: las respuestas salen mezcladas (la correcta casi nunca era la C); si llega la traducción después de contestar ya no se bloquea; la placa explica 22, 44 y 99.
- Prueba nueva `pruebas/calculos.cjs`.

## Versión 184: metros de suelo a la vista (Zona Conductores)
- Petición n.º 54: en «Peso por ejes», «Metros de suelo que ocupa» sale a la vista en la primera tarjeta, debajo del peso de la carga y encima del nivel de depósitos (antes estaba plegado en «Posición de la carga»). Las cuentas no cambian.

## Versión 183: «Peso por ejes» más fácil (Zona Conductores)
- Peticiones n.º 51, 52 y 53: «Peso por ejes» como la calculadora de Gemini. Título «Reparto de pesos por ejes». Tarjeta de la carga: kilos con número, barra y pastilla, y nivel de depósitos con los litros en cada botón. Tarjeta «Posición de la carga»: «Uniforme / Delante / Centrado / Atrás», el dibujo con el centro de gravedad marcado, y la barra con «−»/«+» de 10 cm. La barra mueve el centro entre 1 m y el largo − 1 m aunque la carga ocupe todo el suelo; antes se quedaba quieta. «Resultado estimado en báscula» con un sello «Correcto / Al límite / Exceso de peso» y las barras de eje motriz, trídem y total. El delantero solo sale si va al límite. Estados: «Al límite (precaución)» en naranja, «¡Exceso +N kg!» y poca tracción. Debajo, «Consejo de estiba y colocación» con qué hacer. «Metros de suelo» queda plegado y opcional. Lo guardado en el móvil (`ccoo-ejes`) sigue igual.

## Versión 182: Multas en Europa (Zona Conductores)
- Guía nueva «Multas en Europa» (`multas.js`, petición n.º 49): por país, las multas más habituales para un camionero (velocidad, tacógrafo, descansos, peso, alcohol, móvil, peajes, zonas de bajas emisiones, pago en el acto e inmovilización), con filtro por país y tema, buscador, fuente y fecha de comprobación de cada dato, y consejos «Si te paran». Los datos están en la tabla `multas_paises` y se corrigen en el panel («Multas en Europa», dentro de Zona Conductores). Solo sale en la web lo marcado «Se ve en la web»; lo que no se ha podido confirmar en una página oficial lleva «Revisar».

## Versión 181: peso por ejes y estiba (Zona Conductores)
- Herramienta nueva «Peso por ejes y estiba» (`ejes.js`, petición n.º 50). «Peso por ejes»: reparte la carga entre el eje delantero y el motriz de la tractora y el trídem del semirremolque, según dónde va la carga y el gasoil, con barras de color frente a los máximos (7.500 / 11.500 / 24.000 / 40.000 kg, cambiables en «Mi camión») y botón «Usar mi carga del Simulador». «Estiba (cinchas)»: cuántas cinchas por encima hacen falta según la norma EN 12195-1 (rozamiento, ángulo y STF de la etiqueta), con aviso de vuelco opcional. Todo orientativo; se guarda en el móvil (`ccoo-ejes`).

## Versión 180: colocar palets a mano en el Simulador de carga
- Botón «Colocar a mano» (opcional, en «Desde arriba»): se toca un hueco o el «+» de un palet suelto de una recogida apilada y se elige qué palet va ahí; si no cabe, dice por qué (medida o alto por dentro). El palet sale de su recogida y lo demás se sigue colocando solo. «Deshacer» y «Quitar lo colocado a mano». Se guarda en el móvil con las recogidas (petición n.º 48).

## Versión 179: Simulador de carga más grande y con colores
- En cada recogida, el tipo de palet, el n.º de palets, los kg y el alto salen más grandes y cada uno con su color (azul, verde, naranja y morado), igual en todas las recogidas. La cabecera de cada recogida lleva su color. El 3D, algo más alto en el móvil (petición n.º 47).
- También en la petición n.º 47: el peso es «Kg en total» de la recogida (lo guardado con «kg por palet» se pasa solo, multiplicando una vez), y con «Aprovechar huecos» una recogida apilada pone sus palets encima de un palet suelto de otra recogida apilada (si es igual o más pequeño y cabe de alto). Los avisos de huecos dicen qué tipo de palet no cabe.

## Versión 178: Simulador de carga en Zona Conductores

- Petición n.º 46 del padre (se lo dio a Lorena el 15/11/2026): herramienta nueva «Simulador de carga» (`#carga`, `carga.js`). El remolque visto desde arriba (13,6 × 2,4 m, se cambia en «Ajustes del remolque») y cómo se llena con cada recogida: europalet, industrial, medio palet u otro tamaño, apilados en 2 alturas, aprovechar huecos, peso y carga útil, copiar el resumen y empezar de cero (pregunta en la página, sin `confirm()`). Las cuentas son las del archivo del padre, sin cambiar.
- Vistas «Desde arriba», «De lado» y «En 3D» (lo pidió Lorena: «usa un modelo 3d del camión real»): `carga-3d.js` dibuja con three.js (`lib/three/`, versión 0.170.0, licencia MIT) una tractora azul y crema con remolque de lonas casi transparentes y los palets de cada recogida con su color, apilados, huecos y en rojo lo que no cabe. Se mueve con el dedo o el ratón. three.js solo se descarga al abrir el simulador y si el móvil puede dibujar en 3D; si no, se queda «Desde arriba» y lo dice. Sin animaciones: solo dibuja cuando algo cambia.
- Medidas reales (lo pidió Lorena): cada recogida admite su alto con el palet (opcional) y «Ajustes del remolque» el alto por dentro (2,70 m; «mega» 3,00). Avisa si no caben de alto o apilados y en 3D lo que pasa del techo sale en rojo. Palets de madera de 1,20 × 0,80 × 0,144 m, remolque de 2,48 m por dentro y 4 m de alto, tractora con su batalla y conjunto de 16,50 m, letreros con las medidas y una persona de 1,75 m para comparar.
- Guarda las recogidas en el móvil (localStorage `ccoo-remolque`); si otra ventana guarda, esta se pone al día (evento `storage`). Lo guardado se limpia campo a campo al leerlo.
- Selector de idioma como las demás herramientas: grupo nuevo `carga` en la función `traducir` (copia de la de antes en `privado.respaldo_funciones`).
- Pruebas: `pruebas/carga.cjs` (las cuentas con casos conocidos: 33 y 34 europalets, 26 industriales, apilados, huecos), `traducir-textos.cjs`, `traducir-navegador.cjs` y `humo.cjs` (con la vista nueva).

## Versión 177: traducir Mi finiquito, Mi hora ordinaria, el Diccionario y el Test de ADR

- Petición n.º 45 del padre (con el sí de Lorena del 15/11/2026): las cuatro herramientas nuevas de Zona Conductores llevan arriba el selector «Idioma · Language», el mismo de Mis descansos (el idioma elegido vale para todas). Las cuentas no cambian: solo el texto que se ve. `zona-idioma.js` pone la traducción encima de lo que hay en pantalla y vuelve al español al elegir «Español».
- La función `traducir` tiene los grupos `finiquito`, `hora`, `diccionario` y `adr`: saca ella misma los textos de su sección de `index.html` y de sus `.js` (`T("...")` y lo de entre `/* textos */` y `/* fin textos */`). Copia de la función de antes en `privado.respaldo_funciones` (id 14). Pruebas: `pruebas/traducir-textos.cjs` y `pruebas/traducir-navegador.cjs`.

## Versión 176: rediseño de la vista de ordenador

- Lo pidió Lorena: la web en el ordenador (navegador, desde 1000 px) con un aspecto más profesional y menos «hecho por IA». Todo en `web-pc.css` y `web-pc.js`, que solo se cargan en esa vista: el móvil y la app instalada se quedan exactamente igual.
- Cabecera «Asfalto» (la eligió Lorena): oscura, con la fecha del día, «Instalar», «Letra y colores» y «Buscar» en palabras y la pestaña elegida subrayada en blanco.
- Portada, Avisos, Calendario, Convenio, Calcula, Comité/Actas, PRL, Documentos, Dudas, Nosotros, Buscar, Aviso legal y Zona Conductores: filas separadas por rayas en vez de tarjetas, esquinas rectas, títulos en Inter y textos largos en Source Serif 4 (fuentes alojadas en `fuentes/`, licencia OFL). Se mantienen el rojo del logo, el azul y el camión de Zona Conductores y el botón rojo de la v175.

## Versión 175: botón «Zona Conductores» en rojo

- Petición n.º 44 del padre: el botón «Zona Conductores» de la fila de debajo del camión va en el rojo de los botones de la web (elegido, con borde blanco). Los demás subapartados, el camión, las tarjetas y las herramientas siguen en azul.

## Versión 174: «Mi hora ordinaria», «Diccionario del conductor», más preguntas de ADR y explicación de los pluses fijos

- Peticiones n.º 40 a 43 del panel. **Mi hora ordinaria** (n.º 43) y **Diccionario del conductor** (n.º 42, 53 palabras con buscador y filtros) son herramientas del padre pasadas tal cual a Zona Conductores (`hora.js`, `diccionario.js`). Las tablas de sueldos del convenio de Girona y la regla de antigüedad están ahora en un solo archivo, `convenio-girona.js`, que usan el finiquito y la hora ordinaria (si cambia una cifra, se cambia ahí). El test de ADR pasa de 16 a 60 preguntas y en cada test nuevo salen primero las que aún no han salido (n.º 41; las 44 nuevas, a revisar por alguien con el ADR). En «Mi finiquito» y «Mi hora ordinaria», un desplegable explica qué son los pluses fijos y por qué cuentan (n.º 40). No se guarda nada en el móvil.

## Versión 173: «Mi finiquito» y «Test de ADR» en Zona Conductores

- Peticiones n.º 38 y 39 del panel. Dos herramientas nuevas que hizo el padre, pasadas tal cual (mismas tablas, cuentas, preguntas y respuestas) al estilo de la web: **Mi finiquito** (convenio de Girona 2026-2027: salario del mes, pagas extra, vacaciones e indemnización según el motivo de la baja) y **Test de ADR** (test de 10 preguntas al azar con repaso de fallos, descifrador de la placa naranja y consejos para sacar o renovar el carnet). Salen como tarjetas y pestañas de Zona Conductores, con «Orientativo…» y la fuente de cada dato, y el botón «Hablar con un delegado». Todo se calcula en pantalla: no se guarda nada en el móvil ni se envía nada. Archivos nuevos `finiquito.js` y `adr.js`.

## Versión 172: lo de la nómina no suma en el cobro de la semana

- Petición n.º 37 del panel. En Mis incentivos > «Semana», la cifra grande «Esta semana» es solo el cobro semanal; debajo sigue «Cobro semanal» y, en azul, lo que va con la nómina (nocturnidad, ADR fijo), con «No se suma aquí: este dinero lo verás en la nómina de final de mes, no en el cobro semanal». Los días de la lista, «Todas las semanas» y la comparación con la semana pasada también cuentan solo lo semanal. «Día», «Mes» y el PDF no cambian, ni lo que se guarda en el móvil.

## Versión 171: «Km Catalunya» a 0 € en Mis incentivos
Lo pidió el padre (petición n.º 36): un concepto nuevo «Km Catalunya» en Mis incentivos, en la tabla de importes (panel > «Importes conductores», como los demás). Se apunta en km igual que «Kilómetros» pero a 0 €: no suma dinero, sirve para llevar la cuenta. En «Día» sale justo debajo de «Kilómetros» con los colores de la senyera y la suma del día («100 km pagados + 40 km = 140 km»). En «Semana», «Mes» y el PDF del mes, los kilómetros se separan en pagados, Km Catalunya y la suma de los dos. Lo que ya tenían apuntado los conductores no cambia.

## Versión 170: la ficha de normas por país, traducida
Lo pidió Lorena: la ficha por país de «Restricciones en mi ruta» se traduce al idioma del conductor, como la guía y «Mis descansos». Arriba de la ficha hay un selector de idioma (es el mismo idioma de toda la Zona Conductores). Se traducen los títulos, botones, etiquetas y avisos, el texto de cada norma y el nombre y la nota de las prohibiciones que escribe el padre en el panel (la función `traducir`, grupo «aparcar», los añade a la lista; solo lo que se ve en la web). Los nombres de los países, los días y los meses los pone el propio móvil en su idioma. En árabe la ficha va de derecha a izquierda.

## Versión 169: «Todas las semanas» con fondo rojo suave
Lo pidió el padre (petición n.º 35): en Mis incentivos, la caja «Todas las semanas» (pestaña Semana) tiene ahora el mismo fondo rojo suave y el mismo borde que la barra de pestañas Día · Semana · Mes · Ajustes. Solo cambia el color; en modo oscuro se ve igual de suave.

## Versión 168: ficha de normas por país en «Restricciones en mi ruta»
Lo pidió Lorena: cada país de «Restricciones en mi ruta» tiene ahora su ficha con tarjetas por tema (Peajes, Cadenas e invierno, Prohibiciones y festivos), cada una con etiquetas de peso (más de 3,5 t, más de 7,5 t) y de cuándo vale (todo el año, por fechas, según la situación), su fuente oficial y el día en que se comprobó. Arriba, botones para ver un solo tema y un buscador (país, cadenas, 3PMSF, peaje…). Las normas están en la tabla nueva `normas_pais` y el padre las edita en el panel, en «Restricciones camiones» > «Normas por país». Solo salen en la web las marcadas como «Comprobado»: se han puesto visibles las 5 confirmadas en la web oficial el 10/11/2026 (España: restricciones de la DGT; Alemania: peaje y prohibiciones de domingo y de sábados de verano; Austria: GO-Maut). Las de Francia, Suiza, Italia y el invierno de Alemania y Austria quedan ocultas («Sin comprobar») para que el padre las revise.

## Versión 167: los datos del conductor ya no se pierden con la app abierta dos veces
Lo pidió Lorena: al padre se le borraban los datos que había recuperado. La causa: Mis descansos, Mis incentivos y Mis aparcamientos leían los datos del móvil solo al abrirse, y con cualquier toque volvían a guardar lo que tenían en memoria. Si la app estaba abierta dos veces (la instalada en segundo plano y una pestaña del navegador), la ventana vieja guardaba su memoria vacía encima. Ahora cada ventana vuelve a leer los datos cuando otra los cambia (y avisa), antes de guardar comprueba que nadie los haya cambiado, guarda una copia de seguridad automática en el móvil (con un cuadro para recuperarla si la herramienta sale vacía) y pide al navegador que no borre los datos si le falta espacio. No cambia ni mueve los datos que ya hay.

## Versión 166: banderas de los países y letra más pequeña
Lo pidió Lorena: en Zona Conductores cada país sale con su bandera (restricciones para camiones, prohibiciones de circular de «Restricciones en mi ruta» y la tabla de peajes por países), dibujada en la propia web, sin emojis. En «Restricciones en mi ruta» ya no hay dos listas separadas: una sola por país (España y Cataluña primero) y, dentro de cada uno, sus prohibiciones y su web oficial. Y en «Lectura» (el botón Aa) hay una opción nueva de letra «Pequeña», más pequeña que la normal; se recuerda en ese móvil como las demás.

## Versión 165: todas las prohibiciones de circular en la web
Petición 34 del panel: las prohibiciones que se apuntan en el panel solo salían dentro de una ruta calculada y solo si te pillaban por el camino. Ahora «Restricciones en mi ruta» enseña la lista completa por país (días, horas, meses y fechas), sin tener que calcular ruta, y marca «Ahora en vigor» las que tocan en ese momento. Además, los enlaces oficiales de restricciones ya no salen al abrir Zona Conductores (lo pidió el padre): solo dentro de «Restricciones en mi ruta».

## Versión 164: «Restricciones en mi ruta» en Zona Conductores
Pestaña nueva (petición 33 del panel): pones de dónde sales y adónde llegas y calcula la ruta para tu camión (la misma que «Aparcamientos en mi ruta», gratis), pero solo enseña las prohibiciones de circular según la hora de salida, los cortes y avisos de tráfico, otras rutas y las carreteras, con los enlaces oficiales de restricciones por país debajo. Avisa de que no todos los límites de altura y peso de puentes y calles están en el mapa.

## Versión 163: Inicio en el ordenador, opción B «Institucional»

Lo eligió Lorena. Solo en el ordenador (desde 1000 px): se queda el bloque oscuro de Inicio como señal de autopista (aviso urgente con el rótulo de luces, cuenta atrás, novedades y buscador) y «Próximas paradas», como en la v160. «Lo último» sin iconos, una noticia debajo de otra. A la derecha, «Sabías que…» y «Todo lo que hay en la web» como listas de enlaces de texto (en vez de los botones con iconos de «Ir a»). Pie oscuro en columnas (contacto, «Afíliate» y lo legal), miga de pan en las páginas de dentro y sin barra roja abajo. En el móvil, «Ir a» con paneles oscuros con borde de color y los 4 más usados en grande, «Lo último» con barra de color y la app en pastilla («Señales»). La cabecera no cambia.

## Versión 162: vuelta al diseño de la v160

Lo pidió Lorena: se quita el rediseño de la v161 (portada de ordenador estilo periódico y estilos nuevos del móvil) y la web vuelve a verse como en la v160 mientras se prepara la opción B «Institucional».

## Versión 160: Mis descansos: el mismo fondo rojo suave en su barra de pestañas que Mis incentivos (lo pidió el padre, petición 32).
## Versión 159: Mis incentivos: fondo rojo suave en la barra Día · Semana · Mes · Ajustes, de día y de noche (lo pidió el padre, petición 31).
## Versión 158: revisión a fondo (pantallas, panel, código, seguridad y legal). El archivo de «Añadir al calendario» sale con horas válidas. Mejor accesibilidad: zoom al 400 %, foco visible, teclado en el calendario, Traducir y ventanas, contrastes y botones de 44 px. El panel ya no deja textos vacíos ni dice «sin permiso» cuando falla la red. Telegram y la copia de seguridad avisan si algo falla, y la copia va de 1000 en 1000. sw.js: solo borra sus cachés (antes también las del Comité), espera 4 s a la red y luego enseña lo guardado. Aparcamientos avisa si el móvil no deja guardar. Se escapa lo que llega de fuera en mapas, tarjetas e iconos. El panel no funciona dentro de otra web. Las peticiones ya no prometen «al momento» y no pierden lo escrito. «Avisar a Lorena» es solo para emergencias. Pruebas nuevas: `pruebas/estatica.cjs` y `pruebas/navegador.cjs`.

## Versión 157: vuelta a la dirección de siempre (mariancracana77-ssccoo.github.io/SSCCOO) con la marca de antes: nombre «Sección Sindical CCOO Calsina Carré», el logo con CCOO, iconos, cartel, manifest y vista previa al compartir como en la v148. Todo lo nuevo de las versiones 149 a 156 se queda igual.

## Versión 156: Horarios de la dieta, solo el cuadro (petición 25 del panel): se quita el ayudante «¿Qué me toca?» y el título del cuadro pasa a «Cuándo se cobra cada parte de la dieta internacional». La tabla y la regla del festivo siguen igual.

## Versión 155: Horarios de la dieta en «Mis incentivos» (petición 25 del panel, opciones B + C): en «Día» sale un cuadro plegable «Cuándo se cobra cada parte de la dieta» con la tabla de dormir, desayuno, comida y cena, la regla del festivo (100 % o 50 %) y el ayudante «¿Qué me toca?» (hora de salida, de llegada y horas de conducción → qué partes tocan y el festivo). Solo informa: no marca ni guarda nada. El padre puede cambiar la tabla en el panel, Textos → «Horarios de la dieta» (`paginas.horarios_dieta`); vacío = la tabla de siempre.
## Versión 154: Festivos con bandera (petición 24 del panel): los festivos que en «Lugar» pone España llevan la bandera de España y los de Cataluña/Catalunya, la senyera, dibujadas con CSS, en la casilla del día, en el detalle del día y en «Próximas fechas». Los festivos ya estaban apuntados (de octubre de 2026 a diciembre de 2027): no cambia datos.

## Versión 153: Calendario más bonito (petición 23 del panel): en la vista Mes, el número de semana va en una pastilla gris pizarra con el número en blanco (no en rojo, como pidió; la semana de hoy, más oscura y con un aro) y los días con algo apuntado (huelga, festivo, asamblea, reunión…) salen teñidos con el color de su tipo, con una barra abajo y marcas más grandes en vez de un puntito. Solo diseño: no cambia datos ni el panel.

## Versión 152: «Borrar toda la semana» en Mis incentivos (pestaña Semana): botón separado abajo, solo si esa semana tiene algo apuntado; pregunta dos veces dentro de la página (con «Antes, guardar mi copia (PDF)» y «Cancelar») y borra solo esos 7 días (importes, días libres y fotos de la hoja); después sale «Semana borrada · Deshacer» durante 12 segundos. Las demás semanas no se tocan. Va también la herramienta del plan B (`herramientas/plan-b.sh`).
## Versión 151: recuperar fácil los datos de la app antigua en Mis descansos, Mis incentivos y Aparcamientos en mi ruta: si están vacíos, arriba sale el cuadro «¿Usabas la app antigua? Recupera tus datos» con los pasos (modo avión, copia en PDF en la app antigua, «Recuperar una copia» aquí) y un botón grande (con «No lo necesito: ocultar»); el mismo cuadro, plegado, siempre en Ajustes (en Aparcamientos, dentro de «Mis aparcamientos»). Botón «Guardar mi copia ahora» arriba si nunca se ha guardado copia o hace 7 días o más (siempre en Ajustes); la fecha de la última copia se guarda en el móvil (`ccoo-copia-*`). Mis descansos ya no sustituye lo que hay al recuperar: añade los apuntes que faltan (como ya hacían Mis incentivos y Aparcamientos). Va también la documentación de la opción A (sin GitHub en los avisos, sin ramas respaldo).

## Versión 150: web sin marca en la cuenta nueva (sindicatocc20-gif.github.io/sindicatocc): nombre «Sindicato CC» en títulos, cabecera, panel, cartel, manifest y vista previa al compartir; el mismo logo de siempre, pero sin «CCOO», sin el nombre de la empresa ni el correo: arriba «Sección sindical» y abajo «Sindicato CC» (lo pidió el padre); el camión con «CC» se queda. Las claves internas que guardan los datos de los conductores en el móvil no cambian.

## Versión 149: en Mis descansos > Lo apuntado, todo va por semanas (propuesta E): cada semana con las horas trabajadas, los reducidos usados y el semanal, una tabla día · trabajo · descanso después, y las semanas pasadas plegadas. Sustituye a los relojes de la v147 (petición n.º 18)

## Versión 148: en Mis incentivos > Semana, «Todas las semanas» y «La semana pasada…» van en una caja con fondo suave para distinguirlas del resto (petición n.º 19)

## Versión 147: en Mis descansos > Lo apuntado, cada jornada es un reloj de 24 h (trabajo en gris y el descanso de después en su color, con las horas trabajadas en el centro), dos o más por fila (petición n.º 18, propuesta F)

## Versión 146: en Mis incentivos > Semana, la lista «Todas las semanas», una debajo de otra con lo ganado (la más reciente arriba; al tocar una se abre; petición n.º 17 del padre)

## Versión 145: en «Lo apuntado», las jornadas con la cabecera en gris y sus horas de trabajo, y el descanso de después en su propia franja de color (para que no parezca que esas horas son el descanso; petición n.º 16 del padre)

## Versión 144: «Lo apuntado» de Mis descansos más claro (propuesta A «Tarjeta con color»: cabecera verde, naranja o roja con las horas en grande, «Empieza» y «Termina» en dos líneas, etiquetas y el aviso en una caja; petición n.º 15 del padre)

## Versión 143: Mis descansos más fácil (propuesta C «Línea del día»: «Te quedan» en grande, línea de la jornada y días que quedan para el semanal; petición n.º 14 del padre)

## Versión 142: Mis incentivos, la semana con la hoja de trabajo en un solo PDF y preguntar dónde guardarlo (petición n.º 13 del padre)

## Versión 141: calendario por mes o por año (petición n.º 12 del padre)
- En Calendario, botones «Mes» y «Año». «Año» enseña los 12 meses en pequeño, con los días que tienen algo del color de su tipo y hoy marcado; las flechas pasan de año en año y al tocar un día o un mes se vuelve a «Mes» con ese día (`index.html`, `app.js` `pintaAno`, `styles.css` `.cal-ano`). El filtro «Ver:» sirve también en el año.

## Versión 140: botón «Marcar este día como libre» en amarillo (petición n.º 11 del padre)
- En Mis incentivos > Día, el botón para marcar un día libre sale en amarillo con letra oscura, de día y en modo oscuro (`styles.css`, `.gan-libre-btn`). Solo cambia el color.

## Versión 139: negrita, listas y fotos grandes en el chat de «Lo que has pedido» (lo pidió Lorena)
- En el chat de cada petición, lo escrito entre `**` sale en negrita y las líneas que empiezan por «- » salen como lista. Las fotos ocupan todo el ancho del mensaje y llevan su nombre debajo. Igual que en el panel del Comité.

## Versión 138: «Me gusta, adelante» en vez de «Publicar» (lo pidió Lorena)
- En «Lo que has pedido», el botón para dar el sí se llama «Me gusta, adelante» y encima pone «Si te gusta, pulsa «Me gusta, adelante». Lorena lo sube a la web.». Al pulsarlo sale «Hecho: en unos minutos lo verás en la web.». Igual que en el panel del Comité.

## Versión 137: destacar un aviso solo unas horas (petición n.º 10 del padre)
- En el editor de avisos, debajo de «Destacar en Inicio el día», hay «Desde las» y «Hasta las». Con horas, el aviso sale arriba del todo en Inicio, en rojo, solo entre esas horas, y después vuelve a ser un aviso normal en su sitio. Sin horas, sigue como antes: el día entero.
- Se guarda en `destacar_desde`/`destacar_hasta`, que ya tenían hora: no cambia la base de datos, ni la web, ni la función `notificar` (la notificación «Destacado» llega al empezar esas horas). En la lista del panel, la etiqueta dice «Destacado el … de 10:00 a 14:00». «Quitar el destacado» borra también las horas.

## Versión 136: «Confirmado por Lorena» en lo que ha pedido el padre (lo pidió Lorena)
- En «Lo que has pedido», lo que Lorena ya aprobó (con su visto bueno o ya publicado) sale aparte en el grupo verde «Confirmado por Lorena». Ahí no le pide decidir ni sale en «Te toca a ti»: pone «Lorena dijo que sí: subiéndose» o «Ya está en la web».
- Su app apunta el visto bueno en la petición (`ficha.visto_bueno_lorena`) al pulsar «Bien, publícalo». Lo descartado o deshecho va a «Cerradas sin cambios». Igual que en el panel del Comité.

## Versión 135: botón «Abrir el mapa» en azul (petición n.º 9 del padre)
- En Aparcamientos en mi ruta, el botón «Abrir el mapa» va relleno del azul de Zona Conductores con letra e icono blancos, de día y de noche.

## Versión 134: «Que lo siga Lorena», «Quitar de mi lista» y lo pedido agrupado (lo pidió Lorena)
- En «Lo que has pedido», las peticiones salen agrupadas con su número: «Te toca a ti» (arriba y abierto), «En marcha», «Hechas», «Pasadas a Lorena» y «Quitadas de mi lista». Cada una con «N.º» y el estado en color.
- «Que lo siga Lorena» (con confirmación): la petición sale de la lista de tu padre, le llega un aviso a Lorena y en su app sale en «Mis tareas». Cuando Lorena la marca como hecha, tu padre ve el resultado («Hecha por Lorena») y le llega un aviso.
- «Quitar de mi lista»: la guarda en «Quitadas de mi lista» (no se borra nada) y se puede volver a poner.
- En las publicadas, «No me gusta, quitarlo» (es «Volver a como estaba antes», con confirmación en la página).
- Arreglo: los filtros de «Lo que has pedido» no escondían nada desde la v128.
- Servidor: columnas `pasada_lorena`, `oculta_padre` y `hecha_lorena`; RPC `pasar_a_lorena`, `quitar_de_mi_lista` y `lorena_tarea_hecha` (esta solo para la app de Lorena); avisos al móvil de Lorena y del padre. SQL en `herramientas/sql/v134-pasar-a-lorena.sql`.

## Versión 133: las pestañas de arriba vuelven a como estaban (petición n.º 7 del padre)
- Se quita lo de la versión 131: las pestañas principales vuelven a su aspecto de antes (letra clara sobre la cabecera oscura y la elegida subrayada en rojo). Los subapartados siguen como botones rojos.

## Versión 132: el asistente de actas tapa nombres y datos antes de enviar (traído del comité)
- En «Nueva acta», antes de enviar nada a la IA de Google: en el texto (nota, Word o PDF con texto) los nombres se cambian por [PERSONA 1], [PERSONA 2]… y vuelven a su sitio en el acta; DNI, teléfonos, emails, cuentas, n.º de la Seg. Social y matrículas se quedan tapados.
- Las fotos y los PDF escaneados se tapan con el dedo antes de enviarlos («Fino», «Medio», «Gordo», «Deshacer»).
- «Nombres que se tapan siempre» (solo en ese dispositivo) y los de los delegados se tapan solos.
- Nuevo paso «Preparar y revisar»: enseña exactamente lo que se enviará, con lo tapado marcado, antes de «Enviar y hacer el acta».

## Versión 131: pestañas principales en rojo (petición n.º 5 del padre)
- Las pestañas de arriba (de Inicio a Afíliate) son botones rojos con letra blanca, como los subapartados; la elegida, blanca con letra roja. La del camión de Zona Conductores sigue azul.

## Versión 130: total de cada día en verde en el PDF de «Mis incentivos» (petición n.º 4 del padre)
- En el PDF de la semana o del mes, la línea de cada día con lo ganado («lunes, 26 de octubre: 64,88 €») sale en el mismo verde que «Total de la semana». La pantalla no cambia.

## Versión 129: avisos al móvil solo para tu padre
- En «Pedir un cambio a Claude», «Avisarme en este móvil»: le llega un aviso cuando Claude le contesta o le toca decidir algo. Solo a los móviles del panel (tabla `push_admin`, función `avisar-padre`, disparador `peticiones_avisa_padre`), nunca a los de los trabajadores.
- En la web, un móvil que solo activó los avisos del panel no se apunta a los de los trabajadores, y apagar los de la web no apaga los del panel.

## Versión 128: tu padre ve en el panel lo que ha pedido y lo que se ha hecho
- «Lo que has pedido»: cada petición plegada con su título, estado, «Te toca a ti» y «N mensajes nuevos»; «En marcha» / «Terminadas» / «Todas», buscador y «Ver las más antiguas»; dentro, «Lo que ha hecho Claude» (columna `peticiones_claude.ficha`).
- CLAUDE.md: medidor, vuelta automática, chats que no se borran, turno entre sesiones, modo alerta, revisor barato y subir de modelo si lo barato falla.

## Versión 127: PDF de «Mis descansos» con los descansos en azul (petición n.º 2 del padre)
- En el PDF, cada jornada lleva su descanso en otra línea, en azul y más grande («Descanso después: 11 h · descanso diario normal»), y cada descanso semanal igual («Descanso: 62 h · normal»). Un poco de aire entre unas y otras. Los avisos siguen en rojo.

## Versión 126: Zona Conductores con el azul del camión (petición n.º 3 del padre, segunda parte)
- Todo Zona Conductores (pestaña del camión, subapartados Mis descansos, Mis incentivos y Aparcamientos en mi ruta, tarjetas y raya del título) con el azul de la cabina del camión de Calsina de la foto del padre; se quita el morado.

## Versión 125: el padre ve las fotos y decide antes de publicar (lo pidió Lorena)
- Antes de publicar lo que pide el padre, Claude le deja en el chat de la petición las fotos de cómo queda y tres botones: «Publicar», «Añadir algo o mejorarlo» y «Descartar» (pregunta antes si está seguro).
- En «Pedir un cambio a Claude», las fotos de cada mensaje (las que manda el padre y las capturas que pone Claude de lo que ha hecho) se ven dentro del chat; al tocarlas, se abren en grande.

## Versión 124: morado dentro de Zona Conductores (petición n.º 3 del padre)
- Los apartados de dentro de Zona Conductores (Mis descansos, Mis incentivos, Aparcamientos en mi ruta: botones, tarjetas y raya del título) pasan de azul a morado. La pestaña camión sigue azul.

## Versión 123: dedo en el camión de Zona Conductores (petición n.º 1 del padre)
- En la pestaña camión de Zona Conductores, un dedo pequeño en un círculo crema que hace un toque suave; no sale cuando ya estás dentro.

## Versión 122: volver a como estaba antes (lo pidió Lorena)
- En «Pedir un cambio a Claude», cada petición ya publicada tiene «Volver a como estaba antes»: Claude quita ese cambio de la web, con copia antes, y avisa a Lorena.
- «Avisar a Lorena» sale ahora en todas las peticiones.

## Versión 121: cada petición es como un chat (lo pidió Lorena)
- En «Pedir un cambio a Claude», cada petición enviada tiene «Añadir algo a esta petición» (texto, fotos o vídeos): lo añadido y lo que contesta Claude salen debajo, como un chat, sin crear otra petición.
- Si Claude no hace una petición (va contra las condiciones de Lorena o no se entiende), sale «Avisar a Lorena», que le manda un aviso al móvil.
- Consejos encima del formulario y aviso cuando Claude está en pausa.

## Versión 117: el panel avisa a Claude al momento
- Al enviar en «Pedir un cambio a Claude», el panel deja un comentario corto (sin el texto) en una pull request «buzón» de GitHub que nunca se fusiona; eso despierta a Claude. Si no se puede, queda la revisión de cada hora. Ya no hace falta el timbre.

## Versión 116: copias de seguridad completas (lo pidió Lorena)
- Copia automática cada domingo dentro de Supabase (las 8 últimas). La copia del panel (Ajustes) ya lleva también delegados, enlaces, encuestas, peajes, prohibiciones, aparcamientos de los conductores y peticiones a Claude (con sus archivos), y enseña cuándo fue la última copia automática.

## Versión 115: el PDF de «Mis descansos» con colores (lo pidió el padre)
- Como el de «Mis incentivos»: banda roja arriba, cada apartado con su franja oscura y colores fijos (verde = bien, naranja = reducido, rojo = atención o por compensar, azul = información), con la leyenda arriba.

## Versión 114: «Pedir un cambio a Claude» en el panel (lo pidió Lorena para su padre)
- Página del panel (también en el Inicio) para escribir o dictar un cambio y añadir fotos, vídeos o audios. Claude lo mira al tocar el timbre (página de Claude) o en la revisión de cada hora, lo deja hecho y avisa a Lorena; no se publica sin su «publica».

## Versión 113: las dietas festivas se distinguen (lo pidió el padre)
- En «Mis incentivos», las dietas festivas llevan junto a «Nacional» la etiqueta roja «Festivo» con un calendario, la fila en rojo suave y, en su grupo, un sello de calendario en la cabecera. Así no se confunden con las normales.

- La pestaña Zona Conductores pasa a ser un camión como el de Calsina (lo pidió el padre, con una foto de su web): remolque azul con chapas y letras crema, tres ejes atrás y cabeza tractora crema con la parte de abajo azul. El azul de toda Zona Conductores pasa a ser el de Calsina.

- Aparcamientos: se puede quitar lo dicho («Lo has confirmado · quitar»; en «Decir qué tiene», cambiar la respuesta o elegir «No lo sé» borra la de antes). La ventanita del mapa ya no se sale de la pantalla ni queda tapada por los botones.

- Mis aparcamientos: al borrar uno que propusiste, se quita también del mapa de todos (solo desde el móvil que lo propuso; los enviados antes de esta versión se quitan desde el panel).

- «Decir qué tiene»: botón «No tiene nada: solo aparcamiento» (la tarjeta pone «Solo aparcamiento») y casilla de plazas (con botones «unas 5, 10, 20…» para no tener que contar; sale lo que diga la mayoría como «unas N plazas»; se puede cambiar o quitar). «¿Algo está mal?» pregunta siempre las plazas.
- La pestaña camión, más realista y como la foto del padre, sin «CC».

## Versión 112: la pestaña Zona Conductores es un camión (lo pidió el padre)
- Como el camión del logo: caja azul con «CC» y el nombre, cabina y ruedas. La elegida va sobre una carretera blanca.

## Versión 111: aparcamientos de los conductores y Zona Conductores en azul (lo pidió el padre)
- En cada aparcamiento: «Lo confirmo: está bien» y «Decir qué tiene» (aseos, duchas, vigilado, bar o restaurante). Sale enseguida a todos; manda la mayoría.
- Zona Conductores en azul (el del camión del logo): la pestaña de arriba, los botones de dentro y las tarjetas.
- Panel: los campos opcionales de texto vacíos ya se guardan (antes había que escribir algo).
- Lo que un conductor propone en el mapa sale enseguida a todos, sin aprobarlo. En el panel («Aparcamientos de los conductores») se puede poner en «Rechazado» para quitarlo, y el Inicio avisa de los nuevos desde la última vez que se miró.

## Versión 110: «Borrar ruta»

- En «Aparcamientos en mi ruta», el botón **«Cambiar ruta» pasa a ser «Borrar ruta»** (lo pidió el padre): quita la ruta calculada y el destino, y deja el formulario listo para escribir otra. El origen y las medidas del camión se quedan, y la ruta borrada se puede volver a abrir con «Abrir la última ruta».

## Versión 109: la Plaça destaca en «Mis incentivos»

- **Plaça** (lo pidió el padre): nuevo concepto de la tabla de la empresa (12,53 € por día; 13,49 € desde 2027), al final de «Otros pluses». Se ve como una plaza de aparcamiento: señal azul con la P y la fila en azul claro con el borde azul, en «Día» y en «Ajustes». También se añadió la **Nacional Festiva** (dieta completa y fraccionada) de la misma tabla. Los conceptos están en Supabase (`tarifas_conductor`); el estilo va por el nombre (`esPlaza` en `ganancias.js`).

## Versión 108: mejoras de los mapas (lo pidió el padre)

- **Dónde te toca parar.** Al calcular la ruta, sale en qué kilómetro y a qué hora tocan la pausa de 45 minutos (cada 4 h 30 de conducción) y el descanso diario (después de 9 h, o de 10 h si se marca), con los 3 aparcamientos más cercanos antes de cada parada. Si ya has conducido hoy, se pone en «¿Ya has conducido hoy?». Las horas de llegada de todos los aparcamientos ya cuentan las pausas.
- **¿Algo está mal en este aparcamiento?** En cada aparcamiento hay un enlace para avisar a la sección de que ya no existe, de que no se puede aparcar con camión, de que tiene otras plazas o de otra cosa. Se envía sin saber quién lo manda. En el panel («Aparcamientos de los conductores»), al ponerlo en «Aplicado» se corrige para todos: se quita, se cambian las plazas o la nota sale como «Aviso de la sección».
- **Prohibiciones de circular.** Si el día del viaje alguna prohibición pilla al camión en un país por donde pasa, sale un aviso con las horas. Las prohibiciones se editan en el panel («Prohibiciones de circular»). Están puestas las de cada semana de Alemania, Austria, Suiza, Francia e Italia, que hay que revisar, y faltan los festivos.
- **Última ruta sin cobertura.** La última ruta calculada se guarda en el móvil y se abre con «Abrir la última ruta», aunque no haya internet.
- **Copia de «Mis aparcamientos».** Se guarda en PDF y se recupera en otro móvil con «Recuperar una copia».

## Versión 107: «Aparcamientos en mi ruta» deja de estar en pruebas

- Fuera el aviso «En pruebas» arriba de la sección y la etiqueta «En pruebas» de su tarjeta en Zona Conductores (lo pidió el padre).

## Versión 106: añadir aparcamientos desde el mapa

- **«Añadir aparcamiento» en el mapa** de «Aparcamientos en mi ruta» (lo pidió el padre). El conductor toca el sitio en el mapa (o usa su posición) y le pone nombre, plazas, vigilado, duchas, aseos y una nota.
- **Se guarda en su móvil**, en «Mis aparcamientos», y sale con un pin azul en el mapa, en la ruta y durante el viaje. Desde la lista se ve en el mapa, se lleva con «Llevarme aquí» y se borra.
- **Si marca «Proponerlo también a los compañeros»**, llega al panel sin saber quién lo manda. Está en «Aparcamientos propuestos», dentro de Zona Conductores, y en el Inicio sale una banda con los que faltan por revisar. Cuando el padre lo pone en «Aprobado», sale a todos los conductores.
- Tabla `aparcamientos_compas` y función `proponer_aparcamiento`. La función comprueba que el sitio esté en Europa y que no lleve emails ni teléfonos. Admite como mucho 30 propuestas al día y no repite un sitio que ya se ha propuesto.

## Versión 105: nocturnidad en horas y minutos

- **La nocturnidad se apunta en horas y minutos**, como el ADR (lo pidió el padre; las horas sindicales siguen igual): dos casillas, horas arriba y minutos abajo. Se siguen guardando en horas (20 minutos = 0,333 h), así que lo ya apuntado se ve igual (2,5 h sale como «2 h 30 min») y el importe es el mismo. La guía rápida lo cuenta.

## Versión 104: el calendario del panel, en su día

- **Arreglo**: en el calendario del panel los días salían corridos una columna (el lunes 23 de noviembre aparecía debajo de la V). Pasaba desde la v84, cuando el calendario de la web ganó la columna con el número de semana: el del panel usaba los mismos estilos sin esa columna. Ahora el panel tiene sus 7 columnas (`.cal-7` en `admin.css`). Lo avisó el padre.

## Versión 103: quitar el destacado de un aviso

- **Botón «Quitar el destacado»** en el editor de avisos, junto a «Destacar en Inicio el día» (lo pidió el padre: no lo podía quitar). Borra el día y desmarca «Urgente» de una vez; luego se guarda.
- **El aviso destacado ya no desaparece de «Lo último»** (lo pidió el padre: que no se quite nada): sale arriba en Inicio y también en su sitio.
- Si se borra el día a mano y no se toca la casilla «Urgente», al guardar el aviso deja de ser urgente (antes se quedaba urgente para siempre, porque el día destacado lo había marcado).

## Versión 102: destacar un aviso un día, avisos que se repiten hasta una fecha y días libres

- **Avisos: «Destacar en Inicio el día»** (lo pidió el padre). Sustituye a «Destacar desde / hasta» de la v101: el aviso se ve en la web como siempre y solo ese día (de 0:00 a 23:59) sale destacado en rojo arriba del todo en Inicio. Al guardar con ese día, el aviso se marca como urgente; el resto de días sale como un aviso normal. «Fijar» ya no depende de la fecha.
- **Avisos que se repiten: «Repetir hasta» y «Cada día»** (lo pidió el padre): se elige el último día en que se publica (vacío = siempre) y hay una frecuencia nueva, cada día. La vista previa dice cuándo sale la próxima vez o que ya terminó; en la lista sale «Terminado».
- **«Mis incentivos»: día libre** (lo pidió el padre): en «Día», «Marcar este día como libre (no he trabajado)»; en «Semana» sale «Libre» en vez de «Sin apuntar», y en el PDF de la semana «Días libres: …». Va también en la copia y en la guía rápida.
- **Aviso a todos los móviles el día que un aviso sale destacado** (lo pidió el padre): ese día llega «DESTACADO HOY: …» a todos los móviles y a Telegram, una sola vez, aunque el aviso sea antiguo. Si se cambia el día, se vuelve a avisar ese nuevo día. Función `notificar` v7 (copia en `herramientas/funciones/notificar.ts`) y columna `comunicados.destacado_avisado` (el historial no la apunta).
- **«Mis incentivos»: banderas en «GB-CG-MA»** (lo pidió el padre: es más fácil de entender): Reino Unido, Suiza y Marruecos en la franja del grupo y en cada fila (en las filas solo las banderas, porque el texto no cabe).
- **«Semana»: sin los kilómetros de cada día** (cargaba mucho la lista); el total de la semana sigue arriba.
- Supabase: `avisos_recurrentes.hasta` (date), frecuencia `diaria` (nueva regla `avisos_recurrentes_frecuencia_v102`) y `publicar_recurrentes()` con las dos cosas.

## Versión 101: destacar un aviso unos días sin que desaparezca

- **«Destacar desde / hasta» en los avisos** (lo pidió el padre: al programar un aviso para destacarlo la semana que viene, desaparecía de la web hasta ese día). Ahora, en el editor de avisos, debajo de «Urgente» y «Fijar», hay dos fechas: el aviso se ve siempre en la web y solo sale urgente (en rojo, arriba) o fijado entre esas fechas. «Programar la publicación» sigue sirviendo para esconderlo hasta un día, y su ayuda lo explica.
- Si se pone fecha en «Programar la publicación» a un aviso que ya se ve en la web, el panel pregunta antes de esconderlo y recuerda que existe «Destacar desde».
- En la lista del panel, el aviso lleva la etiqueta «Destacado desde el … hasta el …».
- Supabase: columnas `destacar_desde` y `destacar_hasta` en `comunicados` (migración `comunicados_destacar_fechas`).

## Versión 100: kilómetros en «Semana» de «Mis incentivos»

- **Kilómetros de la semana arriba del todo** (lo pidió el padre), justo debajo de «Esta semana … €», como en el mes.
- **Cada día lleva sus kilómetros y los acumulados de la semana**: «589 km · llevas 1232 km esta semana».

## Versión 99: kilómetros en «Mes» de «Mis incentivos»

- **Kilómetros del mes** (lo pidió el padre): en «Mes» sale una cifra con el total de kilómetros apuntados (la suma de todas las semanas) y, en «Por semanas», los kilómetros de cada semana. El PDF del mes lo dice también en «Cuentas del mes».

## Versión 98: Ajustes de «Mis incentivos» como «Día»

- En «Ajustes» > «Lo que cobras tú», las etiquetas «Nacional», «Internacional» y «GB-CG-MA» salían estiradas a todo el ancho y con la bandera encima del texto (lo vio Lorena). Ahora son pequeñas, en una línea, y los grupos de dietas van en su caja con la franja y la bandera, igual que en «Día».

## Versión 97: bandera de España en lo nacional

- **«Mis incentivos»: lo nacional lleva la bandera de España** (lo pidió el padre, como lo internacional lleva la de la Unión Europea): franja clara con la bandera a la derecha y una línea roja debajo en «Dieta fraccionada nacional» (sobre fondo rojo la bandera no se veía), etiqueta «Nacional» blanca con borde rojo y la banderita y, en «Dieta completa nacional», la raya de la izquierda con los colores de la bandera.

## Versión 96: las guías rápidas se traducen

- **«Aparcamientos en mi ruta»: la guía rápida se traduce** (lo pidió Lorena). Dentro de «Cómo se usa (guía rápida)» hay un selector «Idioma de la guía · Language» con los mismos idiomas que el resto (rumano, árabe, inglés, francés…). Es el mismo idioma que en «Mis descansos» y «Mis incentivos»: si se elige en uno, sale en los demás.
- **«Mis incentivos»: colores nuevos por zona** (lo pidió el padre): nacional con franja y etiqueta rojas; internacional en el azul de la bandera de la Unión Europea con su círculo de 12 estrellas amarillas (en la franja y en la etiqueta); GB-CG-MA, oscuro. «Dieta completa internacional» y «Dieta completa nacional», que van en el mismo grupo, llevan también su etiqueta y una raya de su color a la izquierda.
- **El botón «Ir» de las guías también se traduce** en las tres secciones (antes salía siempre «Ir»).
- Función `traducir` (Supabase): grupo nuevo «aparcar», que solo traduce los textos escritos como `T("…")` en `aparcar.js` (copia del código en `herramientas/funciones/traducir.ts`).

## Versión 95: botón «Ir» en las guías rápidas y guía en «Aparcamientos en mi ruta»

- **Botón «Ir» en cada paso de las guías rápidas** (lo pidió Lorena: «por si alguien no sabe»): en «Mis incentivos», «Mis descansos» y «Aparcamientos en mi ruta», cada paso de «Cómo se usa (guía rápida)» lleva un botón «Ir» que abre la pestaña que toca, baja hasta el sitio y lo marca en rojo un momento.
- **Guía de «Mis incentivos» al día**: pasos nuevos «El ADR» (horas y minutos, cobro semanal) y «Copia de seguridad»; la hoja de trabajo ya estaba.
- **Guía nueva en «Aparcamientos en mi ruta»**: calcular la ruta, pueblos con el mismo nombre, los aparcamientos y sus filtros, lista o mapa, cortes y peajes, el viaje, «Llevarme aquí» y el mapa sin ruta. Si aún no hay ruta, el «Ir» lleva al formulario.
- «Mis descansos»: la guía decía que la copia estaba en «Ajustes»; está en «Lo apuntado».
- **«Mis incentivos»: nacional, internacional y GB-CG-MA ya no se confunden** (lo pidió el padre: «Dormir», «Desayuno»… se llaman igual en los tres). Cada grupo va en su propia caja (nacional con borde rojo, internacional con franja roja, GB-CG-MA con franja oscura) y cada fila lleva su etiqueta «Nacional», «Internacional» o «GB-CG-MA». En el PDF sale «Dormir (nacional)». Los nombres del panel no cambian.
- **Guía del panel** (para el padre) al día con «Importes de Mis incentivos», «Peajes camión» y lo nuevo para los conductores.

## Versión 94: ADR en horas y minutos, hoja de trabajo de cada semana y festivo en el cobro semanal

- **«Mis incentivos»: los conceptos por minuto (ADR) se apuntan en horas y minutos** (lo pidió el padre): dos casillas, horas arriba y minutos abajo. La fila enseña el precio por hora y por minuto (0,49 € la hora · 0,0081 € el minuto) y el cálculo es el mismo: 2 h 30 min = 1,22 €. En el resumen y el PDF sale «2 h 30 min».
- **Hoja de trabajo de cada semana**: en «Semana», abajo, se hace una foto a la hoja de papel (o se elige de la galería) y queda guardada en esa semana (hasta 6 páginas). «Descargar la hoja en PDF» la pasa a PDF en A4 (una foto por página, vertical u horizontal) para imprimirla, y «Enviar» la comparte por WhatsApp. Las fotos se quedan solo en el móvil (IndexedDB `ccoo-ganancias-hojas`, no van a ningún servidor ni a la «Copia de todo»).
- **El festivo (50 €) pasa al cobro semanal** (datos en Supabase, tarifa id 19) y los textos de ayuda ya no lo ponen en la nómina.

## Versión 93: letra y botones más cómodos en toda la web y el panel

- **Arreglado: en «Mis incentivos» la pestaña Ajustes salía vacía** (sin «Lo que cobras tú» ni el calendario para descargar por días o semanas; lo avisó el padre). Venía de la v89: una variable de Ajustes se llamaba igual que la función nueva de los importes con fecha y daba error al pintar la pestaña.
- Revisión de comodidad en un móvil pequeño con letra normal y muy grande (lo pidió Lorena: hay compañeros mayores). Ningún texto por debajo de unos 13,5 px: etiquetas de los avisos, actas y documentos, rótulo de «Urgente», cuenta atrás, «Esta semana / Este mes», tira de «Mis incentivos», pestañas de «Mis descansos» y «Mis incentivos», tipos de «Próximas fechas», pie de página.
- Botones y enlaces sueltos con al menos 44 px para el dedo: «Ver todas», enlaces del pie, filtros del calendario, «Ver todos los documentos», mapa de la web en Buscar; casillas de «Mis incentivos» y del buzón más grandes.
- Panel: letras del menú de abajo del móvil más grandes (caben en 320 px) y plegables («Visitas y estadísticas», «Más formato») más fáciles de tocar.

## Versión 92: más fácil de usar (sin deslizar para cambiar de sección y aparcamientos más cómodos)

- **«Aparcamientos en mi ruta» más fácil** (lo pidió Lorena: hay compañeros mayores): al calcular la ruta, el formulario se recoge (botón «Cambiar ruta») y la página baja sola al resultado; «Empezar viaje» sale arriba; botones grandes para saltar a Aparcamientos, Cortes (en rojo si hay alguno), Peajes y Otras rutas; los aparcamientos van primero, luego cortes, peajes y otras rutas; los peajes por país, plegados. Textos más cortos.
- **Mapa más cómodo en el móvil**: más bajito; con un dedo se baja por la página y el mapa se mueve con dos dedos (sale un aviso si se intenta con uno); botón **«Pantalla completa»** para manejarlo con un dedo y «Cerrar mapa» (en rojo) para volver.
- **Se quita el gesto de deslizar a izquierda o derecha para cambiar de sección** (lo pidió el padre: al mover el mapa con el dedo te cambiaba de apartado). Ahora solo se cambia de sección tocando las pestañas de arriba. «Desliza hacia abajo para actualizar» tampoco se activa sobre un mapa.

## Versión 91: buscar y filtrar aparcamientos, «Dónde estoy» y mapa sin ruta

- **Buscar y filtrar la lista** de aparcamientos de la ruta (lo pidió Lorena): por texto (nombre, pueblo o carretera, perdona faltas) y, en «Más filtros», vigilado, duchas, aseos, solo áreas de autopista, plazas para camión (con plazas, 10, 20 o 50 o más) y tramo «del km … al km …». Se combinan con cerrados / abiertos / sin horario, valen también para el mapa y dice «Salen N de M» con «Quitar filtros».
- **Botón «Dónde estoy»** en todos los mapas: centra el mapa en tu posición (no sale del móvil).
- **Buscador de sitios encima del mapa**: pueblo, ciudad o código postal; va allí y enseña los aparcamientos a menos de 30 km. Si hay varios sitios con ese nombre, pregunta cuál.
- **Mapa de aparcamientos sin ruta**: debajo del formulario, «Abrir el mapa»; con «Dónde estoy» o buscando un sitio salen los aparcamientos de alrededor.

## Versión 90: aparcamientos de la ruta más claros y sin navegador

- **Sin navegador** (lo pidió el padre: ya usa uno de pago y quiere solo información): fuera los botones de Google Maps («Ir guiado» y «Llevarme aquí»). La ruta sirve solo para saber qué aparcamientos hay en el camino.
- **Al calcular la ruta, lo primero son los aparcamientos en tres cifras grandes: cerrados, abiertos y sin horario** (lo pidió el padre). Se toca una cifra para ver esa lista; «Ver todos» los enseña del primero al último. Se quitaron los avisos de compañeros: el padre prefiere solo información.
- **Plazas para camiones en grande en cada aparcamiento** y **fuera gratis/de pago** (el padre: los precios de OpenStreetMap fallaban y no le servían). Se buscan hasta a 3 km de la ruta (antes 1,5) y en el viaje salen más por delante.
- **Se ven todos, bajando:** al calcular la ruta sale la lista entera de la ruta (con un rótulo cada 100 km) y en el viaje todos los que quedan por delante, del más cercano al más lejano (antes solo 5 o 6). Las cifras de cerrados / abiertos / sin horario siguen filtrando.
- **Peajes aproximados para camión** (lo pidió el padre: 5 ejes, categoría de camión grande): al calcular la ruta sale el total aproximado y por país, y en cada ruta alternativa «peajes ≈ X €» para compararlas. Los precios por km de cada país están en la tabla `peajes_paises` y el padre los cambia en el panel («Peajes camión», botón en Zona Conductores). Comprobados: Austria (ASFINAG 2026), Italia (Autostrade, clase 5, 2026) y Suiza (LSVA 2025); el resto son estimaciones marcadas «Revisar». No incluye túneles, ferris ni viñetas.
- **«Llevarme aquí»** en cada aparcamiento (lo pidió el padre): abre el navegador del móvil del conductor (iGO u otro; el móvil pregunta con cuál) con ese aparcamiento de destino. En iPhone, el mapa de Apple. Sin Google.
- **Nombres de los aparcamientos** (lo pidió el padre): el de OpenStreetMap; si no tiene, el oficial de las autopistas alemanas (1.825 con nombre y plazas de camión, Autobahn GmbH, una vez al día); si tampoco, «Área en la AP-7, cerca de La Jonquera» (la vía sale de la ruta y el pueblo más cercano de OpenStreetMap, que se baja por países).
- **Cortes y avisos oficiales en la ruta** (lo pidió el padre: «como Bison Futé»): al calcular la ruta salen las carreteras cortadas, cortadas en un sentido, accidentes y restricciones de peso de tu ruta y de tu sentido, con el km; los carriles cortados, obras y retenciones, plegados debajo. También en el mapa (marcas «!») y en el viaje (los 3 próximos, y en voz si está activada). Fuentes oficiales y abiertas: DGT, Servei Català de Trànsit y Autobahn GmbH (Alemania), renovadas cada 15 min por la función `cortes`. Francia (autopistas de peaje) necesita registrarse en Bison Futé: pendiente.
- **Rutas alternativas:** además de la principal, hasta 2 más (como un navegador), con km, tiempo, si hay peajes y las carreteras principales. Se elige tocándola (o, en el mapa, tocando la línea gris) y los aparcamientos se recalculan para esa ruta.
- **Lista o mapa:** botones «Lista» y «Mapa» al calcular la ruta y durante el viaje. El mapa (OpenStreetMap) enseña la ruta en rojo y cada aparcamiento con un círculo con sus plazas para camiones (verde = abierto, gris = cerrado, negro = sin horario); al tocarlo sale su ficha. En el viaje, tu posición en azul. La librería del mapa (Leaflet 1.9.4) va alojada en `lib/` y solo se carga al abrir el mapa.
- **Código postal:** al lado de «Desde» y «Hasta» hay un campo opcional de código postal (lo pidió el padre: hay muchos pueblos con el mismo nombre). Con él sale el pueblo exacto; sin él, si hay varios con ese nombre (p. ej. «Fleuré»: Orne y Vienne), se pregunta cuál con su código postal y su región.
- **Solo los de tu sentido de marcha:** en autopista, las áreas del otro lado (a las que solo llegarías dando la vuelta) no salen. La función `ruta` devuelve ahora la ruta fina y los tramos de autopista para saber a qué lado queda cada una.

- **«Aparcamientos en mi ruta» avisa de que está en pruebas**, arriba de la pantalla y en la tarjeta de Zona Conductores.
- **Todos los aparcamientos de la ruta**, debajo de la ruta calculada, con tres botones: **Abiertos**, **Cerrados** y **Todos** (lo pidió el padre: le interesa sobre todo saber cuáles estarán cerrados). Cuenta cuántos hay abiertos, cuántos cerrados y cuántos no tienen el horario apuntado. Con **«Salgo a las…»** se calcula a qué hora pasas por cada uno (vacío = ahora).
- **Durante el viaje**, «Ver también los cerrados» enseña también los que estarán cerrados cuando llegues, marcados.

## Versión 89: importes de 2027 desde el 1 de enero y «Aparcamientos en mi ruta»

- **«Aparcamientos en mi ruta»** (nuevo en Zona Conductores, lo pidió el padre para usarlo durante el trayecto): pones adónde vas (vacío el origen = donde estás) y los datos del camión (alto, ancho, largo, peso, ADR, se guardan en el móvil). Calcula una ruta para camión (gratis, sin claves) y enseña las carreteras, los km y las horas, con «Ir guiado con Google Maps». Con «Empezar viaje», una pantalla con los aparcamientos que tienes **por delante** en la ruta, a cuántos km y a qué hora llegas, solo los **abiertos cuando llegues**; **verde** los gratis, **azul con moneda y precio** los de pago, gris si no se sabe; «Llevarme aquí» abre el Maps. Opciones: «Avisarme en voz alta» y «Solo gratis». Modo «Sin destino»: los que tienes delante en la dirección en la que vas. La pantalla se queda encendida durante el viaje.
- Los aparcamientos salen de OpenStreetMap (el mapa libre) y se renuevan solos cada mes, país por país (España, Francia, Italia, Portugal, Andorra, Alemania, Suiza, Bélgica, Países Bajos, Luxemburgo, Austria y Reino Unido). Mientras conduces, la ubicación no sale del móvil.

- **Precios con fecha en «Mis incentivos»**: cada concepto puede tener un «Importe nuevo» y «A partir del día». La calculadora usa el precio de cada día: los días de 2026 con el de ahora y desde el 1 de enero de 2027 con el nuevo, también en una semana que cruza el año (la 53) y en los PDF.
- **Tabla de dietas 2027 ya cargada**: nacional (desayuno 5,92 €, comer 16,46 €, cenar 14,22 €, dormir 14,22 €, completa 50,82 €), internacional / Unión Europea (7,34 €, 20,83 € ×3, completa 69,83 €) y GB-CG-MA / resto de países, Reino Unido y Suiza (8,29 €, 23,68 € ×3, completa 79,33 €).
- **En la app**, antes del cambio cada concepto avisa: «Desde el 1 de enero de 2027: 50,82 €».
- **En el panel** (Importes de «Mis incentivos»), dos campos nuevos en cada concepto y una etiqueta «Desde el 1 ene 2027: 50,82 €» en la lista. El año que viene: pasar el importe nuevo a «Importe» y poner el siguiente con su fecha.

## Versión 88: PDF con logo, encabezado y colores; mes entero; enviar por WhatsApp; horas sindicales en el cobro semanal

- **PDF de «Mis incentivos»**: el logo arriba a la izquierda, banda roja de encabezado («Mis incentivos · Sección Sindical CCOO Calsina Carré»), el título en grande («Semana 44 de 2026» u «Octubre de 2026») y debajo las fechas. Cada semana lleva su banda oscura con el número, el año y las fechas («Semana 44 de 2026 · del lunes, 26 de octubre al domingo, 1 de noviembre»), los días, un **resumen por conceptos** (cuántas dietas, cargas, kilómetros… y lo que suman, para comparar con lo que paga la empresa) y tres líneas de color: **azul** el cobro semanal, gris oscuro lo de la nómina y **verde** el total (lo que ganas; en rojo parecía que se perdía dinero). Una línea gris explica los colores. El logo sale también en la copia en PDF de «Mis descansos».
- **«Descargar este mes (PDF)»** en «Mes»: el mes entero, semana por semana, y al final «Cuentas del mes» con el salario, lo de la nómina, lo semanal y el total bruto.
- **«Enviar por WhatsApp u otra app»** junto a cada descarga (en «Semana» y en «Mes»): abre el menú de compartir del móvil con el PDF, para mandárselo a un delegado si algo no cuadra. Solo sale en los móviles que lo permiten.
- **Horas sindicales** pasan al grupo «Cobro semanal» (lo dijo el padre). Está cambiado en la tabla de importes del panel, así que la app ya lo cuenta así; los textos de ayuda lo dicen desde esta versión.

## Versión 87: detalles de diseño

- **Bienvenida**: el camión entero sale una vez al día; si vuelves a abrir la app antes de 12 horas, solo el logo (algo más de un segundo). Los rayos rojos del final, un poco más vivos.
- **Ceros sin barra**: las horas y cifras se leen «10:00» y no «1Ø:ØØ» (solo cambia el cero; el resto de la letra es la misma).
- **Barra de abajo** («Hablar con un delegado» y «Avisos») un poco más baja: tapa menos.
- **«Mis descansos»**: «Instala la app» y «Activa los avisos» en una sola línea, uno al lado del otro (antes eran dos tiras). «Activa los avisos» sigue siendo un solo toque.
- **«Ir a» en el PC** a tres columnas.
- **Pie de página**: el párrafo sobre la web solo en Inicio; en el resto, una línea con «Aviso legal · Privacidad · Acceso para publicar».

## Versión 86: más cómodo en el móvil (revisión de comodidad)

- **Calendario en el móvil** (web y panel): el mes va en una línea y «Hoy» y las flechas en fila debajo (antes el título se partía y los botones se apilaban).
- **Panel en el móvil**: cabecera más baja («Panel» y «CCOO Calsina Carré»): se gana casi un tercio de pantalla en cada página. El botón flotante «+ Nuevo» se esconde mientras se ve el «+ Nuevo aviso» de arriba, que hace lo mismo y tapaba la primera tarjeta.
- **Importes por minuto** (ADR): «0,0081 € por minuto (unos 0,49 € por hora)» en vez de «0,00812196 €», en la web y en la lista del panel.
- **«Mis descansos»**: a partir de la segunda visita el aviso legal sale plegado en dos líneas con «Leer el aviso completo» (el texto no cambia).
- **Ajustes del panel en PC**: «Copia de seguridad», «Archivos sin usar» y «Archivo de avisos» van a la derecha de «Avisos y canales», sin hueco.

## Versión 85: «Cobro semanal» y «En la nómina»

- El PDF de una semana se llama «mis-incentivos-semana-44-2026.pdf» y arriba del todo pone «Semana 44 de 2026» (si son varias, «Semanas 43 a 44 de 2026»).
- En «Semana» vuelve la lista de días grande, uno debajo de otro (el padre la prefiere: hay gente mayor), con el título «Semana 44» y «Ir a otra semana» plegado.
- En «Mis incentivos», los dos grupos de pago se llaman como los entiende un conductor: **Cobro semanal** (dietas, suplementos, cargas y kilómetros: lo que la empresa paga por semanas) y **En la nómina** (festivo, nocturnidad, ADR y horas sindicales: van con el salario a fin de mes). Es la columna «Periodicidad pago» de la tabla de la empresa. Cada concepto en «Día» dice a cuál va. En la tira de arriba: «incentivos» y «con el salario». La guía rápida lo explica.

## Versión 84: semanas del año y «Mis incentivos» más cómodo

- **Semana del año** (la 44, la 45…, de lunes a domingo, como en los calendarios de pared y los tacógrafos): sale en el Calendario de la web (columna «Sem.», la actual en rojo), en «Mis descansos» (en cada descanso semanal) y en toda «Mis incentivos»: «Día» (bajo la fecha), «Semana» (título, con «Ir a la semana…» para escribir el número), «Mes» (desglose «Por semanas», que lleva a cada una), el calendario para descargar (S44, S45…) y los PDF («mis-incentivos-semana-44-2026.pdf», «Semana 44 (del … al …)»).
- **Tira de totales** siempre arriba: Hoy, Semana N y el mes; tocando una cifra vas a esa vista.
- **«Semana»**: los siete días en tarjetas (con lo ganado y marcados los que tienen algo), «Esta semana», y «La semana pasada (semana 43): …» con la diferencia.
- **Ajustes**: «Al abrir Mis incentivos, enséñame: lo último que miré / Día / Semana / Mes».
- Animaciones suaves: la pantalla entra al cambiar de pestaña, las cifras que cambian dan un pequeño salto, las filas marcadas se encienden. Con «reducir movimiento» no hay ninguna.

## Versión 83: Mis incentivos, cada uno con lo suyo

- **Horas sindicales**: nuevo concepto (con la nómina). Cada persona pone su precio por hora.
- **Lo que cobras tú** (Ajustes): cada conductor puede poner su propio importe de cualquier concepto (salario con antigüedad, dietas, pluses…). Vacío = el de la tabla.
- **La nómina se mueve**: en «Mes» la nómina suma el salario, los fijos y lo que se paga con la nómina (festivo, nocturnidad, ADR, horas sindicales). En «Día» sale una línea con la nómina y lo semanal del mes, y en Ajustes el recuadro «Así queda…» cambia al momento. Los conceptos que se quitan ya no cuentan.
- **Descargar por semanas**: calendario en Ajustes para elegir semanas o días y bajar solo eso en PDF (y «Descargar esta semana» en «Semana»). Recuperar una copia añade esos días sin borrar el resto.
- Nombres como en la tabla de la empresa: Comer, Cenar, Desayunar, Festivo.

## Versión 82: «Mis incentivos»

- La calculadora de la Zona Conductores pasa a llamarse **Mis incentivos** (lo pidió el secretario). Lo apuntado en los móviles se mantiene.
- Carga o descarga internacional: la tabla dice «1.ª carga no se paga; de la 2.ª en adelante, 6 €». Ahora el conductor apunta solo las de la segunda en adelante y cada una suma 6 € (antes la calculadora quitaba una cada día, y no es así).
- Traducir: si el modelo de Gemini no contesta en 40 s se pasa al otro, y los textos se traducen en tandas a la vez (antes se quedaba esperando y no traducía nada).

## Versión 81: Mis ganancias

- Zona Conductores > **Mis ganancias**: cada conductor apunta lo que hace cada día (dieta completa o por partes, noche fuera, fin de semana, cargas, kilómetros, ADR, nocturnidad, festivo…) y ve lo que gana ese día, la semana y el mes (con el salario). Se guarda solo en su móvil, con copia en PDF y traducible.
- Los importes salen de la tabla de 2026 y se cambian en el panel: Zona Conductores > «Importes de «Mis ganancias»». Se pueden añadir conceptos nuevos, ocultarlos o poner topes (como mucho 2 fines de semana al mes) y lo que no se paga (la primera carga del día).

## Versión 80: confirmar al terminar la jornada

- Mis descansos: «Termino la jornada» pide confirmación (antes un toque sin querer la cerraba y, con menos de 10 minutos, la perdía sin avisar). Quitar un apunte, anular la jornada, borrar todo y recuperar una copia ya la pedían.

## Versión 79: panel sin botón «Nuevo» donde no crea nada

- En el panel (móvil), el botón flotante «Nuevo» ya no sale en Revisar la ortografía, Historial, Textos, Ajustes ni Archivos: tapaba los mensajes de estado.

## Versión 78: Actas de PRL

- Nuevo subapartado «Actas de PRL» dentro de PRL (creado en Supabase, slug `actas-prl`). Sus publicaciones salen con el aspecto de las actas del comité (fecha en rojo, etiqueta «Acta de PRL», «Reunión del…»). Se publican desde el panel, en «Apartados de la web».

## Versión 77: avisos claros de usos y límites

- Traducir: el menú de idiomas y cada tarjeta traducida avisan de que es traducción automática con IA, que puede tener errores y que vale el texto en español (`.menu-aviso`, `.aviso-trad`).
- Mis descansos: el aviso de que es solo una ayuda (no prueba oficial, no sustituye al tacógrafo) sube arriba de la pantalla y explica para qué sirve y para qué no; la copia en PDF lleva lo mismo.
- Función `traducir` (Supabase): reintenta con espera si Gemini da 503 o 429 y apunta cada fallo en el registro.

## Versión 76: guía de Mis descansos al día

La guía rápida explica cómo empezar con una hora anterior y cómo corregir lo apuntado con el lápiz.

## Versión 75: Mis descansos, hora de inicio anterior

En «Hoy» se puede poner la hora real a la que empezaste (si te acuerdas tarde), y cambiarla con la jornada en marcha. En la lista, el lápiz permite cambiar las horas de una jornada o de un descanso semanal ya apuntados.

## Versión 74: la bienvenida vuelve al camión plano
- Se quita el 3D: vuelve el camión del logo de lado, con el conductor dentro de la ventanilla, y el logo sale de él.
- Se mantienen los rayos rojos y las chispas al aparecer el logo y el vuelo del logo hasta la cabecera.

## Versión 73: la bienvenida no empieza con la app oculta
- Si al abrir la app el móvil aún está enseñando su pantalla de carga (página oculta), la animación espera a que se vea. Sale entera cada vez que la app arranca de cero.

## Versión 72: la bienvenida en 3D se ve entera
- En la app instalada en Android, la animación empieza cuando se quita la pantalla de carga de Android. Antes empezaba por detrás y del primer plano en 3D solo se veía un segundo.
- Por ahora la animación entera sale siempre (`BV_HORAS = 0` en `app.js`) para comprobar que se ve bien; después saldrá entera si han pasado 3 horas desde la última vez y, si no, la corta (solo el logo).
- La versión corta ya no enseña un segundo el camión antes del logo.

## Versión 71: final nuevo de la bienvenida
- Empieza con un primer plano en 3D del camión (con frontal, parabrisas, faros y techo), visto un poco de frente, con el conductor y el brazo fuera de la ventanilla. Se ve la cabina por dentro y el conductor con detalle, con una mano en un volante con grosor y el brazo que llega hasta ella; las ruedas tienen grosor. Nos mira y saluda mientras la cámara se aleja pasando por el lateral del camión hasta verlo de lado. Mete el brazo, sube la ventanilla, el camión frena y se forma el logo. La línea discontinua de la carretera ahora es blanca. Al salir el logo, rayos rojos que giran detrás y chispas con el latido (el logo es el mismo).
- Al terminar, el logo vuela hasta su sitio en la cabecera mientras la web se abre en círculo, y el logo de la cabecera da un pequeño rebote al llegar.
- La barra de carga solo sale si la web sigue cargando cuando acaba la animación. La animación dura algo más que antes (unos 5 segundos).
- Con «reducir movimiento» en el móvil, o si se toca para saltarla, desaparece fundiéndose como antes.

## Versión 70: calendario en el móvil y atajos
- En Calendario, «Las fechas, en tu calendario»: con un toque se añade el calendario de la Sección Sindical a Google Calendar, iPhone u Outlook, y las fechas nuevas aparecen solas. Lo sirve la función `calendario` de Supabase (pública, solo lo que ya se ve en la web).
- Al mantener pulsado el icono de la app: atajos a Avisos, Calendario, Mis descansos y Buzón.
- El nombre de la pestaña del navegador cambia según la sección.
- Página propia en español cuando un enlace no existe (`404.html`).
- Enlace «Saltar al contenido» para quien usa teclado o lector de pantalla.

## Versión 69: guía del panel en el menú
- En el panel, «Guía del panel» en el menú (en el PC, abajo del menú lateral; en el móvil, en «Más») abre la guía con capturas en otra pestaña.

## Versión 68: aviso de versión nueva
- Cuando se publica una versión, la web y el panel que estén abiertos (también la app instalada que el móvil deja en segundo plano) enseñan «Hay una versión nueva» con el botón «Actualizar». Al volver a la app se comprueba si hay versión nueva.

## Versión 67: el panel, en partes más pequeñas
- `admin.js` (unas 2.600 líneas) pasa a 7 archivos por temas: `admin-base.js`, `admin-sesion.js`, `admin-listas.js`, `admin-editor.js`, `admin-herramientas.js`, `admin-ajustes.js` y `admin-calendario.js`. El código es el mismo; solo cambia que el arranque espera a que estén cargadas todas las partes. No cambia nada de lo que se ve.
- La prueba rápida (`pruebas/humo.cjs`) entra también en el panel con una sesión de prueba y abre todas las páginas y editores.

## Versión 10
- **Botón «Aa»** (arriba, en la web y en el panel): tamaño de letra (normal, grande, muy grande), contraste alto y colores (automático, claro, oscuro). Se guarda en cada móvil.
- **Activar avisos** más fiable: si el navegador falla («Registration failed»), lo reintenta solo; si aun así no puede, explica qué hacer (por ejemplo, en Brave hay que activar los servicios de Google para mensajería push).

## Versión 11: diseño «Tablón»
- **Portada nueva**: arriba, el aviso urgente más reciente en rojo; debajo, todo lo nuevo mezclado (avisos, fechas, actas, documentos, convenio y dudas), agrupado en Hoy, Esta semana, Este mes y Antes.
- **Pestañas arriba** (Todo, Avisos, Fechas, Actas, Docs, Convenio, Dudas, Nosotros), iguales en móvil y ordenador. En el móvil se deslizan de lado.
- **Barra fija abajo** con «Activar avisos» (o «Avisos activados») y «Contacto».
- Se han borrado todas las suscripciones a avisos antiguas: cada persona tiene que pulsar «Activar avisos» una vez más.
- El panel no cambia.

## Versión 12: portada con más vida
- Saludo con la fecha y un resumen de la semana (avisos, actas, documentos y citas nuevas).
- **Próxima cita** (el rótulo de Inicio cuando no hay nada urgente): diseño nuevo de carretera. El título sale en un panel luminoso de autopista (letras blancas de puntos y luces rojas que parpadean en las esquinas) y, debajo, en un poste, dos señales en el rojo del logo: el lugar con los días que faltan (como los kilómetros de una señal) y el día y la hora. Prefiere reuniones y asambleas a los festivos y, si es la misma cita que la cuenta atrás, no se repite.
- **Animación de entrada**: ahora empieza cuando la página ha cargado (en la app instalada, Android tapaba los primeros segundos con su pantalla y la animación terminaba sin verse) y sale aunque el móvil tenga «quitar animaciones» (lo activa el ahorro de batería). Se sigue saltando tocándola.

## Versión 66: Inicio del panel y formularios más cómodos
- **Inicio del panel**: lo de cada día arriba (accesos, próximas fechas, avisos programados y lo último); las visitas y estadísticas, plegadas al final, solo se cargan al abrirlas. Nuevo acceso «Publicar en un apartado» (Comité, Zona Conductores…).
- **Programar con atajos**: «Mañana a las 8:00», «El lunes a las 8:00» y «Ahora (sin programar)».
- **Avisos de errores fáciles**: hora de fin antes que la de inicio en el calendario, y opciones movidas o quitadas en una encuesta que ya tiene votos.
- **Filtros rápidos** encima de cada lista: Programados, Ocultos, Urgentes, Fijados y Con cuenta atrás (solo salen los que tienen algo).
- **Volver a avisar de un cambio**: al editar un aviso, fecha, acta, documento, publicación o encuesta, casilla «Avisar otra vez de este cambio»; la notificación sale como «Cambio: …».
- **Pantalla de entrar** más limpia: los enlaces de contraseña y cuenta nueva, dentro de «¿Problemas para entrar?» (se abre solo si falla la entrada).

## Versión 65: panel más claro al publicar
- **El botón dice lo que va a pasar**: «Publicar y avisar», «Publicar sin avisar», «Programar y avisar» o «Guardar sin publicar», según lo marcado. Un aviso a los móviles no se puede retirar, así que se ve antes de pulsar.
- **Lo que falta, en el propio campo**: borde rojo y la frase debajo (por ejemplo, el título o el archivo de un documento); se quita al escribir.
- **Textos**: solo se guarda lo que has cambiado (el botón dice cuántos), cada texto cambiado pone «sin guardar» y, si te vas sin guardar, pregunta antes. Lo mismo en Ajustes con los filtros y categorías.
- **«Ver en la web»** en el editor de lo ya publicado: abre la web justo en ese aviso, publicación o encuesta.
- **Lo recién guardado** se resalta un momento en la lista para encontrarlo.

## Versión 64: más ligera y más cómoda
- **Gasta menos datos**: al volver a la web no se recarga todo si se cargó hace menos de un minuto, y los cambios internos del servidor (marcar un aviso como enviado) ya no hacen recargar a todos los móviles. Las fotos grandes se reducen al subirlas (2000 px) y los archivos se guardan un año en el móvil.
- **Bienvenida**: entera la primera vez de cada día; si se vuelve a abrir el mismo día, solo el logo (algo más de 1 s).
- **Más fiable**: si falla una sola parte al cargar, esa parte sale de la copia guardada en vez de quedarse vacía; sin conexión, los enlaces compartidos con «?…» (WhatsApp, Facebook) también abren.
- **Panel**: errores explicados en español (y, si se cierra la sesión, botón para volver a entrar sin perder lo escrito); aviso si otra persona ha cambiado lo que estás editando; al borrar sale «Deshacer» en vez de preguntar.
- **Accesibilidad**: las ventanas reciben el foco, se cierran con Escape y no se sale de ellas con Tab.
- **Mantenimiento**: `herramientas/version.py N` cambia la versión en todos los sitios; `pruebas/humo.cjs` prueba la web y el panel con datos de prueba.

## Versión 63: Mis descansos más ligero y «¿Dónde está…?»
- **Mis descansos**: solo descansos (sin conducción ni pausas), en pestañas (Hoy, Apuntar, Lo apuntado, Ajustes), guía rápida plegable y traducible, y avisos de instalar/activar en una línea.
- **¿Dónde está…?** en Dudas y en el buscador: cada sección y subapartado con su camino y botón para ir; entiende preguntas como «¿dónde está el buzón?».
- **Vista PC**: nombres de archivo enteros, texto del acceso a Mis descansos y difuminado de «Leer más» solo cuando hace falta.

## Versión 62: buscador de toda la web
- Busca también secciones y subapartados, publicaciones y archivos (por nombre o por dónde están). Cada resultado dice dónde está, lo buscado sale resaltado y hay saltos por grupo. Sin escribir nada: búsquedas útiles y el mapa de la web.

## Versión 61: «Leer más» en los textos largos
- Avisos, actas, publicaciones y fechas del calendario con mucho texto salen recortados con un botón «Leer más» (y «Leer menos»). Entero si se llega por enlace directo o buscando.

## Versión 60: Mis descansos completo (diario, conducción y pausas)
- **Hoy**: «Empiezo la jornada» dice hasta qué hora se puede trabajar antes del descanso diario (11 h, 9 h reducido —quedan N de 3—, partido 3 h + 9 h, o 9 h en 30 h con doble tripulación). Cronómetro de conducción con aviso de la pausa de 45 min tras 4 h 30 (o 15 + 30). «Termino la jornada» la apunta sola.
- **Jornadas a mano**, horas de conducción de la semana (56 h), de dos semanas (90 h) y días de 10 h (2 por semana).
- **Lo apuntado** con filtro: todo, descansos semanales, en fin de semana, entre semana o jornadas. El descanso semanal puede ser cualquier día.
- **Personalizar**: qué bloques se ven y con cuánta antelación avisa cada cosa.
- La copia en PDF incluye jornadas y conducción.

## Versión 59: colores en «Próximas fechas»
- **Calendario**: las etiquetas de «Próximas fechas» (Asamblea, Reunión, Festivo…) salen con el color que se pone a cada tipo en Ajustes, no todas en rojo.

## Versión 58: más traducciones y subapartados en rojo
- **Traducir**: también el rótulo de Inicio (lo urgente o la próxima cita), la lista «Lo último» (un botón para toda la lista) y cada fecha del calendario.
- **Mis descansos en tu idioma**: selector de idioma arriba; toda la calculadora (explicaciones, avisos y fechas) sale traducida. La copia en PDF sigue en español.
- **Avisos al móvil en tu idioma**: el idioma elegido (en Mis descansos o en «Avisos activados») hace que las notificaciones lleguen traducidas.
- **Horas por compensar**: ahora sale también el total.
- **Subapartados**: botones en el rojo del logo con letra blanca; el que estás viendo, en blanco.

## Versión 57: avisos para no perder los descansos
- **Mis descansos**: explica cuándo se pueden borrar los datos guardados en el móvil. En el navegador: al borrar el historial, en incógnito, en iPhone tras unos días sin entrar o al cambiar de móvil. En la app: al desinstalarla, borrar sus datos o cambiar de móvil. Recomienda la copia en PDF.

## Versión 56: cabecera sin cortar y subapartados más visibles
- **Idioma**: se quita el botón de idioma de arriba (en el móvil cortaba «Calsina Carré» y traducir toda la web de golpe iba lento). Se traduce cada publicación con su botón «Traducir»; el último idioma elegido sale el primero del menú.
- **Subapartados**: la segunda fila se ve más (letra blanca, borde claro, fondo propio) y, si hay más subapartados escondidos, sale una flecha roja redonda a ese lado.

## Versión 55: idioma de toda la web y colores del calendario
- **Botón de idioma** junto a «Aa»: el trabajador elige su idioma (catalán, inglés, rumano, árabe, francés, portugués, alemán, polaco o serbio) y avisos, actas, convenio, dudas y publicaciones se traducen solos al verse. Se recuerda en el móvil; franja para volver al español.
- **Calendario**: cada punto con el color de su tipo y etiquetas «Ver: Todo · Asamblea · Reunión…» que filtran.
- **Panel**: el selector de color de las etiquetas (Ajustes) y el calendario del panel enseñan el color de cada tipo.

## Versión 54: copia de descansos en PDF y editor más cómodo
- **Mis descansos**: la copia se guarda en PDF (se lee e imprime) y se puede recuperar desde ese mismo PDF (las copias .json siguen valiendo). Pantalla con márgenes, fechas que caben y menos negrita.
- **Editor del panel**: las cajas de texto crecen con lo escrito, botones «Negrita» y «Lista», ayuda de formato plegada y campos más grandes en el móvil.

## Versión 53: revisar la ortografía de todo
- Panel: botón **«Revisar la ortografía»** (Inicio y menú Herramientas). Pasa lo publicado por el corrector (Gemini gratis) en tandas pequeñas y enseña cada propuesta marcada: Aplicar, Dejar como está o Abrir. También «Aplicar todos».
- No cambia nada sin aprobarlo, no pisa un texto que haya cambiado mientras tanto y todo queda en el Historial. No toca textos legales, nombres, lugares, enlaces, emails, teléfonos ni opciones de encuestas.
- Recuerda lo ya revisado en ese navegador (localStorage `ccoo-revisado`) para no repetirlo.

## Versión 52: pestañas agrupadas, subapartados y «Mis descansos»
- **Pestañas agrupadas**: de 15 a 10 (Inicio, Avisos, Calendario, Comité de empresa, Convenio y leyes, Zona Conductores, PRL, Documentos, Nosotros, Afíliate). Lo de dentro sale en una segunda fila (Actas dentro de Comité; Convenio, Calcula, Decretos y leyes e Info laboral dentro de Convenio y leyes; Dudas dentro de Nosotros).
- **Subapartados**: en el panel, al crear un apartado, «Dónde sale en la web» (pestaña principal o dentro de otro). Menú del panel agrupado igual y buscador de secciones en «Más».
- **Mis descansos** (Zona Conductores): calculadora del descanso semanal (Reglamento 561/2006, cuadernillo de FENADISMER, II Acuerdo Marco). Datos solo en el móvil, copia en archivo y avisos al móvil (12 h y 2 h antes; 3 días antes del plazo de una compensación).
- Inicio: motivo de la próxima cita, color propio por tipo en las etiquetas, iconos de «Ir a» en rojo.
- Buscadores que perdonan faltas de ortografía. WhatsApp, Compartir y Traducir también en actas y publicaciones.
- El editor del panel ya no se corta por la derecha en ningún móvil.

## Versión 51: contraseña sin email y todos los archivos juntos
- **Códigos de rescate**: en Ajustes, «Si te olvidas de la contraseña», cada administrador genera 8 códigos de un solo uso y los guarda en papel. En la pantalla de entrar, «Tengo un código de rescate» pone una contraseña nueva al momento, sin email.
- **Poner contraseña nueva** a otro administrador desde Ajustes, «Quién puede publicar».
- Las dos cosas usan la función `cuenta` de Supabase y la tabla `codigos_rescate` (solo guarda un resumen cifrado de cada código).
- **Todos los archivos y fotos** (botón en Documentos del panel): todo lo subido en cualquier sección, con búsqueda por nombre del archivo o por título, filtros Fotos/PDF/Otros y «Abrir donde está».

## Versión 50: entrar en el panel sin bloqueos
- Ya no hay espera tras varios intentos fallidos al entrar (Supabase sigue frenando los ataques por su cuenta).
- «He olvidado la contraseña» abre una pantalla dentro de la app para escribir el código del email y la contraseña nueva. Para que el email traiga el código, la plantilla «Reset password» de Supabase tiene que llevar `{{ .Token }}`. El botón del email sigue sirviendo.
- El botón se queda parado 2 minutos tras enviar (el email gratuito de Supabase solo deja unos pocos por hora) y los avisos explican qué hacer si el enlace ha caducado.
- Ajustes: «Cambiar mi contraseña».
- Las tarjetas de Ajustes y las listas ya no se salen por la derecha con la letra grande del móvil. El mensaje del pie del editor («Revisando la ortografía…») va en su propia línea.

## Versión 44: cartel con el rojo del logo
- El cartel para el tablón (`cartel.html`) cambia los detalles amarillos por el rojo del logo (#AB1012; «Calsina Carré» en el tono claro #E0262B para que se lea sobre la cabecera oscura).

## Versión 43: avisos de encuestas, compartirlas, icono de notificación y cartel nuevo
- **Encuestas**: al publicar una se avisa en los móviles y en Telegram, como los avisos (casilla «Avisar…»; columnas `notificar`/`notificado` en `encuestas` y la función `notificar` las incluye). Cada encuesta tiene enlace directo (`#encuesta-<id>`) y botón «Compartir la encuesta» por WhatsApp.
- **Icono pequeño de las notificaciones**: `badge-96.png`, el camión del logo en blanco (Android lo pinta en un solo color; antes salía un cuadrado).
- **Cartel para el tablón** (`cartel.html`) rehecho con el estilo de la web: QR grande con el logo en el centro (nivel H, comprobado que se lee), qué ofrece la app y los pasos para Android e iPhone.
- **Próximas paradas**: la carretera pasa a rojo CCOO (con la línea blanca discontinua), paradas blancas con borde rojo y la próxima en rojo; la fecha en etiqueta roja (la autopista amarilla no gustó).
- **Guía del panel** actualizada (página aparte, con capturas, y en PDF).

## Versión 42: encuestas anónimas y más animaciones
- **Encuestas anónimas**: en el panel, «Encuestas» (pregunta, de 2 a 6 opciones, día de cierre opcional). Salen en la portada; se vota tocando una opción y se ven los resultados en barras. Al servidor solo va «+1 a esta opción» (tablas `encuestas` y `encuesta_votos`, función `votar_encuesta`): nadie puede saber qué votó cada uno. Un voto por móvil (se recuerda en el propio móvil). Cerradas, los resultados se ven 15 días más.
- **Visitas más fiables** (Inicio del panel): «móviles distintos esta semana» y «este mes» cuentan cada móvil una sola vez (antes «últimos 7 días» sumaba los móviles de cada día, y un mismo móvil contaba hasta 7 veces). Tabla `moviles_periodo` y función `contar_movil`. Además, el navegador donde está abierta la sesión del panel ya no cuenta visitas ni lecturas. Nuevo: «Desde dónde se abre (últimos 7 días)», cuántas veces desde la app instalada y cuántas desde el navegador (tabla `visitas_origen`, función `contar_origen`).
- **Buscador a mano** en la portada («Buscar avisos, actas, documentos…»).
- **Calendario del móvil**: «Añadir a mi calendario» ahora avisa el día antes y 2 horas antes (si es de todo el día, la tarde anterior).
- Más detalles: el aviso urgente lleva una tira como los paneles luminosos de las autopistas; «Próximas paradas» es una autopista vista desde arriba (asfalto, línea amarilla y señales ámbar en cada parada, con «Estás aquí» al principio); al cambiar a modo claro/oscuro el color nuevo se extiende en círculo; se pasa de pestaña deslizando el dedo a los lados; al votar sale «Gracias por participar» con una marca que se dibuja (y vibra en Android); sin cobertura sale el camión aparcado con los intermitentes y se ve lo último que se cargó (copia en el propio móvil), y al volver la conexión arranca y se actualiza solo; botón «volver arriba» con un aro que se llena según lo que se ha bajado; en «Lo último» las tarjetas de más abajo entran suaves; tocar el logo de la cabecera le da una vuelta.
- Animaciones: «desliza para actualizar» con el camión del logo; la campana se balancea cuando llega algo nuevo; la cuenta atrás corre como un marcador y la cifra que cambia gira; la línea de «Próximas paradas» se dibuja de parada en parada; el aviso urgente da un destello; al cambiar de pestaña la pantalla entra por el lado de la pestaña. Todo se desactiva si el móvil tiene «reducir movimiento».

## Versión 41: animación al abrir la app
- Al abrir la web sale una pantalla de bienvenida: el camión del logo (el mismo, sin su borde gris) llega por la carretera con las ruedas girando y un camionero saludando, frena, encoge hasta su sitio y el logo se forma a su alrededor (aro rojo que se dibuja, logo que nace del camión, latido de sello y destello). Dura unos 4 segundos; tocar la pantalla la salta. Si el móvil tiene las animaciones desactivadas, sale el logo quieto. Si algo falla, se quita sola a los 8 segundos.
- Al quitarse, las tarjetas de la portada entran una detrás de otra, y las tarjetas y botones se hunden un poco al tocarlos.
- Nuevo archivo: `camion.webp` (el camión del logo recortado).

## Versión 40: logo en alta calidad (ampliado con IA)
- El logo de siempre (mismo dibujo, relieve, colores y correo) se ha ampliado x4 con Real-ESRGAN (modelo «anime 6B», gratuito y de código abierto) a partir de la imagen que pasó la usuaria. Ahora tiene 2048 px y se ve nítido en todos los tamaños. Se rehacen todos los iconos, la tarjeta al compartir y las capturas.

## Versión 39: logo más nítido
- El logo sale ahora de una imagen original más nítida que pasó la usuaria (mismo dibujo): se recorta el círculo, se quita el fondo, se limpian los blancos y se afina. Se rehacen todos los iconos, la tarjeta al compartir y las capturas.

## Versión 38: vuelve el logo de siempre, más nítido
- Se recupera el logo original (el de la v36 y anteriores), sin cambiar el dibujo: solo más nítido, con los blancos limpios y sin el fondo grisáceo de alrededor (ahora es transparente fuera del círculo). Se quita `logo.svg`.
- Se mantienen los iconos para Android (sobre fondo oscuro), iPhone y pestaña del navegador, la pantalla de carga oscura, la tarjeta al compartir y las capturas, todo con este logo.

## Versión 37: logo nuevo, limpio
- El logo se ha redibujado en vectorial (`logo.svg`, la fuente para volver a sacar los PNG): mismo diseño (aro rojo con «Sección Sindical CCOO» y «Calsina Carré», engranaje rojo y camión azul con «CC»), pero nítido, con fondo transparente y borde blanco. Se quita el email, que en el icono no se podía leer.
- Iconos nuevos: `icon-192.png`, `icon-512.png`, `logo.png`, `icon-maskable-512.png` (para Android, sobre fondo oscuro), `apple-touch-icon.png` (iPhone) y `favicon-32.png` (pestaña del navegador). También se rehacen `og.png` y las capturas de `capturas/`.
- Al abrir la app instalada, la pantalla de carga es oscura (el mismo asfalto de la cabecera) con el logo, y la barra del navegador también es oscura (`theme_color` #15191E).
- La versión anterior de los iconos queda en la rama `respaldo-v36`.

## Versión 36: más profesional y más segura
- **Vista previa al compartir**: al mandar el enlace de la web por WhatsApp o Telegram sale una tarjeta con el logo y el nombre (`og.png`).
- **Instalar la app** en Android enseña capturas de la app (carpeta `capturas/`, en `manifest.json`).
- **Foto destacada en los avisos**: la primera foto que se adjunta sale en grande arriba del aviso y como miniatura en «Lo último»; las demás, en galería, y los documentos, en lista.
- **Verificación en dos pasos** en el panel (Ajustes > Verificación en dos pasos): con la app gratuita Google Authenticator. Si está activada, al entrar se pide el código de 6 cifras. El servidor también lo exige: `is_admin()` solo da permiso con la sesión verificada a quien la tenga activada (las cuentas sin dos pasos siguen igual).
- **Corrector de ortografía**: al guardar, los títulos y textos que han cambiado pasan por un corrector (Gemini gratis, función `corregir`). Si propone cambios, se ven marcados (verde lo nuevo, tachado lo que se quita) y se elige «Corregir y guardar», «Guardar sin corregir» o «Volver a editar». Si el corrector no responde, se guarda igual. Además, los campos de texto tienen el corrector del propio móvil activado.
- Textos: en Privacidad ya no salen los datos personales del secretario (dice que la web está en proceso y que es anónima); en Aviso legal, la nota «[COMPLETAR…]» se cambia por «web en proceso».
- Cambios: `index.html`, `manifest.json`, `og.png`, `capturas/`, `render.js`, `app.js`, `styles.css`, `admin.html`, `admin.js`, `admin.css` (y la versión en `cartel.html`, `config.js` y `sw.js`). En Supabase: función `is_admin()` y función nueva `corregir`.

## Versión 35: el rojo del modo noche, del mismo tono que el de CCOO
- El rojo de los textos en modo noche pasa de #ff4d4d (algo anaranjado) a #ff2d50: el mismo tono que el rojo CCOO (#c4122f), solo más luminoso para que se lea sobre el fondo oscuro (el #c4122f exacto se queda en 3,1:1, por debajo del 4,5:1 recomendado para texto).
- Cambios: `styles.css`, `admin.css` (y la versión en los HTML, `config.js` y `sw.js`).

## Versión 34: más rojo en modo noche
- Lo que aún salía rosado en modo noche ahora es el mismo rojo vivo (#ff4d4d): la pestaña elegida y su subrayado, los botones-enlace («Leer más», «Ver»…), el cargo de los delegados, las fechas rojas del panel «Próximas fechas» del Calendario y, en el panel, el icono de «borrado» del Historial. El color «Rosa» que se elige para un tipo de evento sigue siendo rosa a propósito.
- Cambios: `styles.css`, `admin.css` (y la versión en los HTML, `config.js` y `sw.js`).

## Versión 33: fechas en rojo en modo noche
- En modo noche, las fechas de «Próximas paradas» (por ejemplo «VIE 23 OCT»), los enlaces «Ver todas», los iconos de «Ir a» y otros detalles salían en rosa. Ahora son rojo vivo (#ff4d4d), que se sigue leyendo bien sobre el fondo oscuro.
- Cambios: `styles.css` (y la versión en los HTML, `config.js` y `sw.js`).

## Versión 32: restricciones en otro idioma, con el traductor del móvil
- El traductor de Google por enlace (v31) no funciona con algunas webs oficiales (la alemana, BALM, da «No se puede traducir esta página»). Ahora todos los botones abren la página oficial directamente (siempre al día) y, en las que no están en español, pone «Al abrirla, tu móvil te ofrece traducirla al español». El aviso de arriba explica cómo: en Android «Traducir» o los tres puntos y «Traducir»; en iPhone, «aA» y «Traducir».
- Cambios: `render.js`, `app.js`, `admin.js`, `styles.css`.

## Versión 31: restricciones en otros idiomas, traducidas al español
- En «Zona Conductores», los países cuya página oficial no está en español (Alemania, Italia, Portugal, Rumanía) se abren **traducidos al español por Google**. Es la página oficial en ese momento, así que siempre está al día sin hacer nada. Debajo de cada uno hay un enlace «Ver la página original». El aviso de arriba explica que es una traducción automática.
- Se decide con el campo «Idioma de la página» del panel: si no pone «español», se abre traducida.
- Se han vuelto a añadir Alemania, Italia, Portugal y Rumanía (se habían borrado porque salían en otro idioma).
- Cambios: `render.js`, `app.js`, `admin.js`, `styles.css` (y la versión en los HTML, `config.js` y `sw.js`).

## Versión 30: todo lo nuevo se cambia desde el panel
- Página nueva en el panel **«Restricciones camiones»** (en el menú «Más» y con un botón dentro del apartado «Zona Conductores»): añadir, cambiar, ocultar, borrar y reordenar países y enlaces, y cambiar la **fecha de revisión** (con botón «Poner hoy»). Si un enlace se escribe sin `https://`, se añade solo. Si no queda ningún país, el bloque no sale en la web.
- **Textos** tiene tres campos nuevos: el texto del **aviso de privacidad** y las dos **casillas de consentimiento** (buzón y avisos en el móvil). Vacíos, salen los de siempre. Las palabras «política de privacidad» siempre son un enlace (si no se escriben, se añade al final).
- Base de datos: tabla nueva `restricciones` (país, quién lo publica, idioma, enlace, posición, se ve). Lectura pública; crear, cambiar y borrar solo administradores. Apunta los cambios en el Historial (se puede recuperar lo borrado) y entra en la copia de seguridad. Se rellenó con los 7 países de la v28. No se ha borrado ni renombrado nada.
- Si la tabla no se puede leer, la web enseña la lista de la v28 que va dentro del código.
- Cambios: `index.html`, `app.js`, `admin.js`, `render.js`, `admin.html`, `cartel.html`, `config.js`, `sw.js`.

## Versión 29: aviso de privacidad y casillas de consentimiento
- **Aviso de privacidad** abajo, encima de la barra fija, solo la primera vez: «Esta web usa solo lo necesario para funcionar. Puedes leer cómo tratamos tus datos en Privacidad y en el Aviso legal.», con los dos enlaces y el botón «Entendido». No bloquea nada: se puede navegar con él puesto. Al pulsar «Entendido» no vuelve a salir en ese móvil (si el navegador no deja guardar, vuelve a salir la próxima vez).
- **Casilla sin marcar** antes de enviar datos: en el **buzón anónimo** de «Dudas» y al **activar los avisos en el móvil** (sale una ventana antes del permiso del navegador). Sin marcarla no se envía nada y el mensaje dice qué falta.
- No se han cambiado los textos legales (Privacidad, Aviso legal): lo que les falta está en el informe para que lo revise un asesor.
- Cambios: `index.html`, `app.js`, `styles.css`.

## Versión 28: restricciones de circulación para camiones (Zona Conductores)
- En el apartado **Zona Conductores** sale arriba el bloque **«Restricciones de circulación para camiones»**: un aviso («Estos enlaces llevan a páginas oficiales. Antes de salir, comprueba la información en la fuente oficial. Revisado por última vez: …»), una frase de para qué sirve y un botón grande por país que abre la página oficial en una pestaña nueva: España (DGT), Cataluña (Servei Català de Trànsit), Francia (Bison Futé), Alemania (BALM), Italia (Ministerio de Infraestructuras y Transportes), Portugal (Infraestruturas de Portugal) y Rumanía (Policía Rumana). Fuentes comprobadas el 17 de octubre de 2026.
- La **fecha de revisión** se cambia desde el panel: **Textos → «Restricciones para camiones: fecha de revisión»**. Si se deja vacía, sale el 17 de octubre de 2026. No ha hecho falta tocar Supabase (es un texto más de la tabla `paginas`).
- Arreglado: los contadores ocultos de las pestañas ensanchaban la página por dentro (no se notaba al usarla, pero no era correcto).
- Cambios: `index.html`, `app.js`, `styles.css`, `admin.js`.

## Versión 27: ocultar un apartado del Convenio sin borrarlo
- En el panel, cada apartado del Convenio tiene la casilla **«Se ve en la web»**. Desmarcándola, el apartado desaparece de la web (lista, filtros, buscador y «Sabías que»), pero se conserva y se puede volver a publicar. En el panel sale «Oculto en la web» y «Guardado sin publicar».
- Base de datos: columna nueva `convenio_secciones.visible` (`boolean`, por defecto `true`). Se guardó antes una copia del esquema; los 11 apartados siguen visibles y los permisos no han cambiado. Lo oculto lo filtra la web: quien pida los datos directamente al servidor todavía podría leerlo (no es información privada).
- Cambios: `admin.js`, `app.js`.

## Versión 26: abre más rápido en el móvil
- **Caché más inteligente** (`sw.js`): los archivos que llevan número de versión (`?v=26`) ya no se vuelven a pedir a internet cada vez; salen del propio móvil al momento. Cuando hay versión nueva, la página pide otro número y ese sí se descarga, así que las actualizaciones siguen llegando. Sin conexión, la web sigue abriendo con su diseño. Además, una respuesta con error ya no sustituye a la copia buena guardada.
- **Inicio del panel con menos consultas** (de 25 a 20): las publicaciones de todos los apartados se piden de una vez (antes, una vez por apartado), los apartados no se piden dos veces y lo de las calculadoras ya no se carga ahí.
- Cambios: `sw.js`, `admin.js`.

## Versión 25: ocultar sin borrar y borrar con más cuidado
- **Publicaciones de los apartados** (Comité de empresa, Decretos y leyes, Info laboral…): casilla **«Se ve en la web»**. Desmarcándola, la publicación se oculta sin borrarla (y en el panel sale «Oculto en la web» y «Guardado sin publicar»). Si se crea ya oculta, no se avisa a nadie.
- **Borrar un apartado de la web que tiene publicaciones**: como se borrarían también todas ellas, ahora hay que **escribir BORRAR** para confirmarlo, y el aviso recuerda que, si solo quieres que no se vea, basta con desmarcar «Se ve en la web». Si está vacío, basta con aceptar.
- **La web enseña solo lo publicado aunque en ese móvil esté abierta la sesión del panel**: antes, el administrador veía en la web los avisos programados antes de la hora y lo oculto (los trabajadores no, eso ya lo filtraba el servidor). Tampoco sale la banda «Hay 1 novedad» por algo oculto o programado.
- Cambios: `admin.js`, `app.js`, `render.js`.

## Versión 24: el panel en el móvil hace lo que se espera (Convenio y Apartados de la web)
- **Convenio (y todas las secciones) en el móvil**: el botón «Nuevo apartado» de arriba estaba escondido en el móvil, y el botón flotante «+ Nuevo» abría una lista con todo («¿Qué quieres crear?»), así que parecía que te llevaba a otro sitio. Ahora el botón de arriba se ve, ancho y grande, y el flotante crea directamente en la sección donde estás («Nuevo apartado», «Publicar», «Nueva acta»…). La lista general solo sale desde el Inicio del panel.
- **Apartados de la web**: tocar la tarjeta de «Decretos y leyes», «Info laboral» o «Comité de empresa» **abre la sección** para publicar dentro (con «Fotos y documentos»). Cada tarjeta dice cuántas publicaciones tiene. El nombre, el dibujo y la posición se cambian con el botón aparte **«Cambiar nombre y ajustes»**, que avisa arriba: «Aquí solo cambias el nombre y el aspecto…» con el botón **«Abrir y publicar contenido»**.
- Al crear un apartado de la web nuevo, el panel lleva directamente a su sección para empezar a publicar.
- El botón flotante ya no tapa la última tarjeta en el móvil.
- Al cerrar el editor y saltar a otra sección, la dirección de la página ya no se queda con la sección anterior.
- **Más rápida**: el logo pasa de 353 KB a 27 KB (es lo que más pesaba de toda la web). El cartel usa la versión grande para imprimir.
- **Modo oscuro**: los enlaces azules se leían mal (contraste 2,1:1); ahora tienen un azul claro (más de 7:1).
- **Botones de al menos 44 px** para el dedo: flechas y «Hoy» del calendario de la web, botones de Ajustes, «Aa» y «Ver calendario» del panel.
- Seguridad: los nombres de los apartados pasan por `esc()` en el menú y la cabecera del panel. Quitado código que no se usaba.
- Cambios: `admin.js`, `admin.css`, `styles.css`, `cartel.html`, `logo.png`.

## Versión 23: se ven todas las secciones, festivos de España y «Calendario»
- **Barra de secciones**: con 12 pestañas, en el móvil solo caben 2 o 3 y no se notaba que se puede deslizar (parecía que solo existían, por ejemplo, «Info laboral» y «Comité de empresa»). Ahora sale una **flecha ámbar a cada lado** cuando hay más secciones escondidas por ese lado; al pulsarla, la barra se desliza. También en el ordenador, donde ya no cabía «Nosotros». Si caben todas, no sale ninguna flecha.
- La pestaña **«Fechas» pasa a llamarse «Calendario»** (también en «Ir a» de la portada).
- **Festivos nacionales** de lo que queda de 2026 y de todo 2027 añadidos al calendario (Todos los Santos, Constitución, Inmaculada, Navidad, Año Nuevo, Reyes, Viernes Santo, Día del Trabajo, Asunción, Fiesta Nacional). Se añadieron **sin avisar** a los móviles ni a Telegram, y se pueden cambiar o borrar desde el panel como cualquier fecha.
- Los festivos (tipo «Festivo») **no cuentan como novedad**: salen en el Calendario y en «Próximas paradas», pero no en «Lo último» ni en el contador de la pestaña. Así, añadir los del año no muestra «14 novedades» a todo el mundo.
- Cambios: `index.html`, `app.js` (`flechasPestanas`, `esFestivo`), `styles.css`.

## Versión 22: tres idiomas más para traducir
- El botón **Traducir** de avisos, actas, preguntas y apartados del convenio añade **alemán, polaco y serbio**, además de catalán, inglés, rumano, árabe, francés y portugués. Sigue siendo gratis (Gemini) y cada traducción se guarda para no volver a pedirla.
- Con nueve idiomas el menú se hacía demasiado alto y en el móvil se metía debajo de la cabecera: ahora sale en dos columnas y se le ajusta el alto al hueco que queda, con desplazamiento dentro si hace falta.
- Cambios: `render.js` (lista de idiomas), `app.js` (`colocaMenuIdiomas`), `styles.css` (dos columnas) y la función `traducir` de Supabase (la misma lista, en el servidor).

## Versión 21: archivos en los apartados del convenio
- **Panel, Convenio → Nuevo apartado**: ahora hay un campo **«Archivos del apartado»** para subir uno o varios archivos (PDF, fotos, Word, Excel, PowerPoint). Se ve el nombre, el tipo y el tamaño de cada uno, y se pueden quitar antes de guardar. Máximo 20 MB por archivo, con aviso claro si se pasa o si el tipo no vale. Usa la misma subida que Documentos y Avisos (`subirArchivo()`, bucket `documentos`).
- **Web, Convenio**: al abrir un apartado, sus archivos salen debajo de la explicación como enlaces de descarga, con el icono del tipo y el tamaño.
- La limpieza de «archivos sin usar» (Ajustes) y la copia de seguridad en ZIP ahora tienen en cuenta también los archivos del convenio y de los apartados de la web, para no borrarlos ni dejarlos fuera de la copia.
- Base de datos: columna nueva `convenio_secciones.adjuntos` (`jsonb`, por defecto `[]`). No se ha tocado ningún dato ni ninguna política de seguridad.

## Versión 20: dos arreglos
- **Panel, Calendario**: pulsar «Calendario» no abría el calendario y se quedaba a la vista la página anterior (normalmente Ajustes), así que no se podían editar ni borrar fechas. Había un trozo de código copiado de otra pantalla que usaba una variable que ahí no existe (`k`) y rompía el dibujado. Arreglado en `admin.js` (`pintaCalAdm`). Ya se puede abrir una fecha desde el día y borrarla.
- **Web, Convenio**: la tarjeta de arriba («Aquí encontrarás el convenio colectivo aplicable y los documentos más importantes») tenía pinta de botón pero era un simple recuadro de texto: al pulsarla no pasaba nada. Ahora es un enlace de verdad a **Documentos**, con flecha y la línea «Ver los documentos del convenio». Cambiado en `index.html`, `app.js` (`pintaConvenio`) y `styles.css`.

## Versión 19: ocho mejoras grandes (novedades en directo, buzón, calculadoras, portada viva, estadísticas, canales, historial y panel móvil)
### Fase 1: novedades en directo
- Si se publica algo (aviso, fecha, acta, documento o algo en un apartado) mientras alguien tiene la web abierta, aparece arriba una banda amarilla **«Hay 1 novedad · Ver»**. Al pulsarla se muestra lo nuevo sin recargar la página. Los cambios y borrados se actualizan solos, sin avisar.
- **Contador pequeño en cada pestaña** con lo nuevo desde la última visita de ese móvil. Desaparece al entrar en la pestaña. Se guarda solo en el propio móvil.
- Arreglado: la cabecera con las pestañas ya se queda fija arriba al bajar por la página. Antes se iba con el resto.

### Fase 2: buzón anónimo
- En **«Dudas»**, abajo, un formulario corto para enviar una **pregunta o una sugerencia**, con un aviso bien visible de no poner nombres ni datos personales. Máximo 1000 letras.
- **Es anónimo de verdad**: se guarda solo el texto, si es pregunta o sugerencia y el día, sin la hora. No se guarda ni la IP ni nada del móvil.
- Si el mensaje lleva un email o un teléfono, no se envía.
- Límites: 3 mensajes al día por móvil (contados en el propio móvil) y 40 al día en total (los cuenta el servidor).
- En el panel, **«Buzón anónimo»** con pestañas *Sin leer / Leídos / Archivados*. Cada mensaje tiene los botones *Convertir en pregunta frecuente* (abre el editor ya relleno y, al guardarla, archiva el mensaje), *Leído*, *Archivar* y *Borrar*.
- En **Inicio** del panel sale un aviso cuando hay mensajes sin leer, y en el menú un número rojo.
- El texto de **Privacidad** ya explica el buzón y lo que se guarda en el móvil.

### Fase 3: calculadoras del convenio
- Pestaña nueva **«Calcula»** en la web, con tres calculadoras. Todo se calcula en el móvil y no se guarda ni se envía nada. Arriba hay un aviso visible: «Cálculo orientativo. Ante cualquier duda, pregunta a un delegado».
  - **Vacaciones que te quedan**: días al año menos los ya disfrutados, con la parte proporcional si empezaste este año.
  - **Permisos retribuidos**: asistente «¿Qué ha pasado?». Se elige el motivo y, si hace falta, contesta una pregunta («¿Tienes que desplazarte?»). Dice cuántos días corresponden y de dónde sale.
  - **Horas extra**: por categoría, con horas normales y en festivo. Da el importe bruto.
- En el panel, página **«Calculadoras»**: días de vacaciones, notas y aviso, lista de permisos (añadir, cambiar, ocultar) y precios de las horas extra por categoría. **Nada está fijo en el código.**
- Valores de partida: los **mínimos del Estatuto de los Trabajadores** (30 días de vacaciones y permisos del art. 37). **Hay que revisarlos con el convenio.** Los precios de las horas extra están vacíos hasta que se pongan.

### Fase 4: portada más viva
- **Cuenta atrás** en la portada hasta la próxima cita marcada como importante. En el panel, al crear o editar una fecha, se marca la casilla *«Cita importante: sale en la portada con cuenta atrás»*. Muestra días y horas, o horas y minutos el último día, y se actualiza cada minuto.
- **«Sabías que…»**: cada día sale un apartado distinto del convenio (el mismo para todos ese día), con un enlace para leerlo entero.
- **Recuadros grises de carga** mientras llegan los datos, en vez de una pantalla vacía.
- En el móvil, **desliza hacia abajo** desde arriba del todo para actualizar sin recargar la página.
- Las animaciones son mínimas y se quitan si el móvil tiene activado «reducir movimiento».

### Fase 5: estadísticas en el panel
- En el **Inicio del panel**, apartado nuevo **«Estadísticas»** con tres gráficas propias, sin librerías de fuera. Cada una muestra el dato al pasar el ratón o el dedo y se puede **ver como tabla**:
  - **Lo más leído**: veces que se ha abierto cada aviso, acta, documento o publicación de un apartado.
  - **Móviles con avisos activados**, por semana. Se apunta cada noche con una tarea programada. Las semanas anteriores a hoy son una estimación.
  - **Secciones más visitadas** en los últimos 30 días.
- En las listas del panel (Avisos, Actas, Documentos, apartados) sale «Leído N veces» en cada elemento.
- **Todo es anónimo**: solo se suma 1 en un contador. Un aviso cuenta como leído si se ve en pantalla al menos 2 segundos, y un documento cuando se abre. Cada cosa se cuenta una sola vez por visita.

### Fase 6: vista previa en todos los canales y avisos que se repiten
- Al escribir un aviso, la **vista previa** enseña a la vez cómo quedará **en la web, en la notificación del móvil, en el canal de Telegram y en WhatsApp**. En el móvil van en pestañas y en el PC, una debajo de otra. Recorta igual que la función que envía los avisos, así que lo que se ve es lo que llega.
- **Avisa si el título se va a cortar** en la notificación del móvil (se ven unas 45 letras), justo debajo del título y en la vista previa. También avisa si el texto se corta, si la casilla de avisar está desmarcada o si está programado.
- **Avisos que se repiten**, en el panel en *Avisos que se repiten*, o con el botón que hay en Avisos: cada semana, cada mes o cada año, a la hora que se elija, con *Activo* para pausarlos. Ejemplo: «Recuerda entregar la hoja de horas», el día 25 de cada mes a las 9:00. Muestra cuándo será la próxima vez.
- Los publica la tarea programada de la función `notificar` (cada 10 minutos). Salen como un aviso normal y se avisa en los móviles y en Telegram. No se repiten aunque la tarea pase varias veces el mismo día. Si se elige el día 31 y el mes tiene menos días, sale el último día del mes.

### Fase 7: historial y deshacer
- En la base de datos se apunta **cada cambio**: quién (el email del administrador), qué (aviso, fecha, acta…), qué registro, si se creó, cambió o borró, cuándo y la **versión anterior**. Los cambios automáticos, como la marca de «ya avisado», no se apuntan. Se guarda un año.
- En el panel, sección **«Historial»** con filtros por tipo y por acción. En los cambios se puede ver qué campo cambió y cómo estaba. Cada línea tiene su botón:
  - **Recuperar**, para algo borrado.
  - **Volver a como estaba**, para un cambio.
  - **Deshacer (quitarlo)**, para algo creado por error.
- Ahora, al borrar algo, **sus archivos se conservan** para poder recuperarlo con sus fotos y PDF. En **Ajustes > Archivos sin usar** se quitan los que ya no usa nada y tienen más de 30 días.
- Los avisos de «¿Borrar…?» ya no dicen «no se puede deshacer»: dicen que se puede recuperar en «Historial».

### Fase 8: panel más rápido en el móvil
- **Botón flotante «+ Nuevo»** en todas las páginas del panel (en el móvil). Pregunta *«¿Qué quieres crear?»* con la lista de todo (aviso, fecha, publicación en el Comité, acta, documento…). Lo de la sección en la que estás sale primero.
- **Reordenar arrastrando**, con el dedo o el ratón, desde las tres rayas de la izquierda: apartados del convenio, preguntas, plantillas, delegados, enlaces, apartados de la web, permisos y precios de las calculadoras. Si se lleva al borde de la pantalla, baja sola. También funciona con el teclado (flechas arriba y abajo). Se guarda solo y el historial no se llena con cada cambio de orden.
- **Archivos**: ahora se pueden soltar en cualquier parte del editor (sale «Suelta aquí para añadir los archivos») o **pegar** con Ctrl+V una foto copiada.
- **Borrador guardado solo**: mientras se escribe, cada 4 segundos y al cambiar de app, se guarda un borrador en el propio móvil. Si la app se cierra sin querer, al volver a abrir ese editor sale *«Tienes un borrador sin guardar… ¿Lo recuperas?»*. Los archivos hay que volver a elegirlos. Al publicar, o al salir diciendo «salir sin guardar», el borrador se borra.

### Cierre de la versión 19
- Versión subida en los 3 sitios (`?v=19` en los HTML, `VERSION_WEB` en `config.js`, `VERSION` en `sw.js`).
- **Pendiente de revisar antes de usarlo con la plantilla**: los valores de «Calcula» son los mínimos del Estatuto de los Trabajadores, no los del convenio de Girona. Revisarlos en el panel, en «Calculadoras». Los precios de las horas extra están vacíos: hasta que se pongan, esa calculadora no sale.
- Sigue pendiente completar la entidad de CCOO responsable y su NIF en Textos > Aviso legal y Privacidad.
