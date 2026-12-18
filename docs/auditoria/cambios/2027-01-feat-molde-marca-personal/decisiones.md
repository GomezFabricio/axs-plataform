# Decisiones: molde de marca personal

Registro append-only. Cada entrada: fecha, qué se decidió y por qué. Las decisiones de producto que
Fabricio delegó el 2026-12-17 llevan la marca **[Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]**; las técnicas de este diseño, **[Propuesta]**. Las que más conviene revisar están
resumidas en `.superpowers/sdd/preguntas-4-y-4b.md`.

---

## D1: Fabricio delega las decisiones de producto (2026-12-17)

Fabricio, el 2026-12-17: "Tienes libertad de desicion, luego corregimos si es necesario, avanza
tambien con la 4 y 4b." **Qué:** el diseño decide toda pregunta de producto abierta y la marca para
revisarla en una pasada. **Por qué:** que ninguna tarea quede frenada esperando una respuesta.

## D2: Trece tipos en el catálogo del molde (2026-12-17)

Los 7 de catálogo del proyecto 3 más 6 nuevos: `portada`, `galeria`, `enlaces`, `cifras`,
`propuestas` y `contenidos`, cada uno con dos variantes. **Por qué:** el modelo pide propuestas,
marcas, galería, redes y el núcleo; cifras y contenidos son lo primero que una marca le pregunta a
un creador. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D3: Solo la portada es obligatoria; mínimo de 3 visibles (2026-12-17)

**Por qué:** la portada es lo único sin lo cual la página no se entiende; el botón flotante de
WhatsApp ya garantiza el contacto. Con 3 (portada y dos más) un creador que empieza no tiene que
inventar contenido. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D4: Un tipo no se repite, también en el genérico (2026-12-17)

Se mantiene la regla 2 del proyecto 3. **Por qué:** dos secciones iguales seguidas rompen la regla de
familias y el catálogo de 13 alcanza para cualquier cantidad de lugares. Resuelve la ambigüedad que
anotó el relevamiento del proyecto 3 ("¿dos galerías?"). [Decidido por Axs el 2026-12-17, a
confirmar por Fabricio]

## D5: Un lugar es una sección visible (2026-12-17)

Las ocultas no ocupan lugar; cabecera, pie, bandera y botón flotante tampoco; la portada sí.
**Por qué:** así el cliente prepara una sección oculta y la cambia por otra cuando quiere, que es lo
que promete el modelo. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D6: Cinco lugares al empezar (2026-12-17)

`lugaresPorMolde.marcaPersonal` nace en 5, editable de 3 a 13. **Por qué:** el modelo dice entre 4 y
6; 5 cubre lo que pide una marca y deja la sexta como primera venta del extra "Sección adicional".
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D7: Los lugares adicionales son un dato del cliente, no del sitio (2026-12-17)

Número en `clientas`, solo para `clientas.editar`. **Por qué:** es un dato comercial que no tiene que
pasar por borrador ni versiones; el proyecto 5 lo suma al cobrar el extra. [Propuesta]

## D8: Bajar el parámetro no toca lo publicado (2026-12-17)

La regla corre al publicar. **Por qué:** recortar o despublicar un sitio en vivo por un cambio de
parámetro sería peor que un sitio con un lugar de más hasta su próxima publicación. [Decidido por
Axs el 2026-12-17, a confirmar por Fabricio]

## D9: Cuatro paletas con nombres de Formosa, una oscura (2026-12-17)

Lapacho, Bañado, Laguna y Noche. **Por qué:** el alta elige la paleta más cercana a los colores del
cliente, así que hacen falta tonos distintos; la oscura es la que más piden moda y noche, y sigue
siendo una modalidad por página; los nombres locales se recuerdan y se alejan del cliché. Los
valores los cierra la tarea de diseño con capturas. [Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]

## D10: Newsreader y Schibsted Grotesk para el molde (2026-12-17)

**Por qué:** distinta de la de Sabrina, fuera de la lista prohibida y con el contraste serif y
grotesca que piden las reglas anti-IA. La tarea de diseño puede proponer otra con capturas.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D11: El logo no tiene silueta: sin logo, el nombre escrito (2026-12-17)

**Por qué:** un rectángulo vacío arriba de todo hace ver el sitio roto, y un nombre bien compuesto ya
es una marca terminada; el logo queda opcional para siempre. Interpreta "siluetas en lugar de fotos
y logo" del modelo (6.2). [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D12: La silueta vive en la biblioteca, con foto nula en el contrato (2026-12-17)

Un solo componente, `ImagenOSilueta`; los esquemas de catálogo aceptan `imagen: null`; una regla de
publicación exige la foto. **Por qué:** una sola pieza para todas las secciones, y la garantía de que
el público nunca ve una silueta queda en el servidor. Se descartaron fotos de relleno reales: se
podrían publicar sin que nadie lo note. [Propuesta]

## D13: El sitio nace de una plantilla en código, al crearlo sin secciones (2026-12-17)

Hook de `sitios` en `create`: si `secciones` llega vacía y el molde tiene plantilla, la llena con
`{nombre}` y `{marca}` reemplazados y guarda esos datos en `generacion`. Nace en borrador. **Por
qué:** Axs lo usa hoy desde el panel y el alta (proyecto 6) mañana con la misma función; la
plantilla en código no cambia por accidente y la regla de ejemplo compara contra algo fijo.
[Propuesta]

## D14: Nada de ejemplo al público, campo por campo (2026-12-17)

Una sección visible no se publica con un texto `aReemplazar` igual al de la plantilla ni con una foto
obligatoria vacía; un elemento de lista de ejemplo cuenta igual. Los rótulos (`aceptable`) pueden
quedar. **Por qué:** el modelo pone como fracaso publicar contenido de ejemplo a nombre del cliente,
y un testimonio inventado publicado es engañoso; campo por campo, el cliente ve qué le falta.
Precisa la Propuesta del modelo (6.2) "se ocultan o se le marcan para revisar": se marcan, y no se
publican hasta cambiarlas. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D15: Sitio nuevo con cinco visibles: portada, sobre mí, propuestas, testimonios, contacto (2026-12-17)

Las otras ocho nacen ocultas con su texto de ejemplo. **Por qué:** es lo que una marca le pide a un
creador y el orden pasa la regla de familias. [Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]

## D16: Sin contador animado en las cifras (2026-12-17)

**Por qué:** es un tell reconocible y no comunica nada. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio]

## D17: Las cifras son texto, no número (2026-12-17)

**Por qué:** el creador escribe "12,8 mil" como lo dice, y no hay redondeos que vuelvan "perfecto"
un número. [Propuesta]

## D18: Contenidos enlaza a la red, no reproduce video (2026-12-17)

**Por qué:** el sitio no aloja los videos del creador (pesan y viven en su red), y la portada con un
enlace alcanza para llevar al visitante. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D19: Precio con "Desde" y "A consultar", textos en el sitio (2026-12-17)

`campoPrecio` con `monto` opcional y `desde`; los textos "Desde" y "A consultar" en
`ajustes.textosDePrecios`. Lo hereda el molde de perfumerías, que le suma el precio promocional.
**Por qué:** muchos creadores no publican precio; y ningún componente escribe un texto visible
(proyecto 3). [Propuesta]

## D20: Las secciones existentes no suman variantes (2026-12-17)

**Por qué:** el proyecto ya suma doce variantes; las de las secciones existentes, cuando un cliente
real las pida. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D21: La aplicación genérica vive en `sites/genericos/` (2026-12-17)

**Por qué:** `sites/<rubro>/<cliente>/` es para los a medida; esta sirve a todos los rubros.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D22: El sitio sale del subdominio; un molde a medida da 404 (2026-12-17)

`resolverSlug(host)` con `DOMINIO_DE_SITIOS`; dominios propios con el proyecto 8 sobre la misma
función. Slugs reservados rechazados en `clientas`. **Por qué:** el modelo pide que todo sitio nazca
en un subdominio y que el ruteo se resuelva temprano (sección 10); un sitio a medida no se dibuja
con la biblioteca genérica. [Propuesta]

## D23: Cabecera genérica sin menú (2026-12-17)

Nombre o logo y un botón. **Por qué:** con 3 a 6 secciones un menú es ruido y en el celular sería una
hamburguesa más. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D24: El 404 de la aplicación genérica tiene un texto escrito (2026-12-17)

"No encontramos este sitio.", única excepción del test de textos escritos, hasta la página de "sitio
no disponible" del proyecto 5. **Por qué:** sin sitio no hay CMS del cual leer el texto, y la
página de Next viene en inglés. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D25: Sin "Hecho con Axs" en el pie (2026-12-17)

**Por qué:** es una decisión de marketing de la vidriera (proyecto 7). [Decidido por Axs el
2026-12-17, a confirmar por Fabricio]

## D26: Sabrina suma galería, contenidos, cifras y enlaces (2026-12-17)

Disponibles en su molde, no agregadas a su página. **Por qué:** el plan a medida puede sumar
secciones de su rubro (modelo, 2.2); portada y propuestas no le agregan nada porque tiene las suyas.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D27: Sitio de muestra: Rocío Villalba, viajes por Formosa, con fotos generadas (2026-12-17)

Para capturas y como base de la vidriera; las fotos de las capturas son degradés generados por la
carga, nunca publicadas. **Por qué:** el paisaje luce todas las secciones y es local; una foto de
stock de una persona real presentada como creadora inventada sería engañosa. Las fotos reales, con el
proyecto 7. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D28: Lo que este proyecto le extiende al proyecto 3 (2026-12-17)

`Molde.plan`; `ajustes.molde` y `cabecera.logo`; fotos de catálogo con nulo en el contrato; regla 10
con mínimo por lista y regla 6 con dos listas más; `urlDelSitio` por subdominio y `{slug}` en la base
de la vista previa. **Por qué:** son los puntos donde el molde genérico necesita algo que el proyecto
3 no tenía, sin cambiar su arquitectura. [Propuesta]

## D29: El plan se pone al día con el cierre del proyecto 3 antes de implementar (2026-12-18)

El diseño y el plan se escribieron el 2026-12-17, a mitad de la fase 2 del proyecto 3 (sobre
`3d1b5d6` y `1ef1c4a`). Se compararon con el código de `e0a53ed`, el cierre del proyecto 3, y se
corrigieron `diseño.md`, `tareas.md` y `README.md`. **Rama:** `feat/molde-marca-personal`, que sale de
`feat/biblioteca-de-secciones` en `e0a53ed` y no de `develop`, porque `develop` no tiene la fase 2;
cuando el proyecto 3 se fusione, esta rama se rebasa sobre `develop`. **Lo que cambió de nombre o de
lugar:** los esquemas de las secciones de catálogo viven en `packages/cms-client/src/contrato.ts` (no
en `catalogo/esquemas.ts`); el texto sobre el acento ya existe como `--texto-sobre-acento`; los íconos
de Phosphor se nombran en kebab (`instagram-logo`); `incumplimientosDePublicacion` tiene dos
parámetros; `admin.preview` apunta a `abrir-vista-previa` y no lleva token (D90 del proyecto 3); el
archivo del proxy de Next 16 es `proxy.ts` (D91 del proyecto 3); la función de vencimiento de la
bandera es `banderaVigente`; el perfil de la persona dueña se llama «Titular» y los textos dicen
«cliente». **Lo que ya no existe:** el global `sitio-sabrina`, la ruta vieja, `sitios:copiar` y
`clientas.theme` (D102 del proyecto 3); GraphQL está apagado (D111). **Lo que la fase 2 contradice:**
la vista previa tiene su propio layout raíz (D108), la vista previa que no vale no cae a lo publicado
(D90), restaurar una versión en borrador la deja en borrador (D97), `cms:seed` en producción pide
`-- --forzar` (D112), las capturas se comparan con un veredicto y no contra una sola referencia (D80).
**Lo que la fase 2 ya resolvió:** el editor del sitio en pestañas (17c), el selector de paletas e
íconos (17b), la ruta liviana `@axs/cms-client/moldes`, la bandera y el botón de una acción. El plan
pasa de 16 a 18 tareas: la tarea 0 (D30 a D32) y la 9b (D35). **Por qué:** con los nombres viejos cada
tarea se habría detenido en su primer paso; es la misma decisión que tomó el proyecto 3 antes de su
tarea 1. [Propuesta]

## D30: Los tokens del catálogo, aparte de los de Sabrina (2026-12-18)

`TOKENS_DEL_CATALOGO` (32: los que piden las secciones de catálogo y los básicos, más `acentoSuave` y
`sombraCard`) y `armarPaletaDelCatalogo`, con una base de 23 tokens y el tinte de las sombras. Las
paletas de Sabrina siguen con sus 76 tokens, su orden y sus valores. **Por qué:** la revisión final del
proyecto 3 (menor M6) y su cierre lo piden antes de los moldes 4 y 4b: `BaseDePaleta` obliga a una
paleta genérica a escribir unos veinte colores que solo pintan exclusivas de Sabrina (la banda de los
pilares, el pack, los reels, su portada y su pie). Se descartó sacar esos tokens de `TOKENS_DE_PALETA`:
cambiaría el orden de las variables de la página de Sabrina y sus tests byte a byte. Va en la tarea 0.
[Propuesta]

## D31: El texto sobre el acento es `--texto-sobre-acento` y los botones llenos van sobre `--acento-texto` (2026-12-18)

Se quita `--sobre-acento` del diseño: el token ya existe (`textoSobreAcento`). El enlace destacado de
la sección «Enlaces» va como el `principal` de `BotonDeAccion` y la bandera: `--acento-texto` de fondo
y `--texto-sobre-acento` de texto, no `--acento` con blanco. Cada paleta de un molde genérico pasa AA
en `--texto-sobre-acento` sobre `--acento` (el botón del formulario de contacto, que sigue ahí) y sobre
`--acento-texto`, además de los pares de hoy y `--texto-tenue`. **Por qué:** el diseño contradecía D94
del proyecto 3, que pasó los botones a `--acento-texto` porque el blanco sobre el acento rosa da
2,58:1; lo marcó la revisión final del proyecto 3. Las paletas de Sabrina no entran a ese test: su
seguimiento de accesibilidad es un cambio aparte (D95). [Propuesta]

## D32: `armarMolde` más estricto (2026-12-18)

Rechaza un tipo sin variantes, una obligatoria o un tipo de `alPrincipio` repetido, un mínimo de
visibles mayor que la cantidad de tipos, un molde genérico con una exclusiva y un `plan` que no coincide
con `CLAVES_DE_MOLDE_GENERICO`. **Por qué:** lo dejó pendiente el proyecto 3 para este proyecto (línea
19 de sus menores diferidos), y un molde nuevo lo armará alguien que no escribió el de Sabrina.
[Propuesta]

## D33: La foto nula es solo de la vista previa (2026-12-18)

El CMS arma toda foto de una sección de catálogo con `aMedioOSilueta`: `null` en la vista previa,
`aMedioDto` en lo publicado (un archivo que cambió de dueño sale con la dirección vacía, como hoy, D74
del proyecto 3). **Por qué:** con el contrato aceptando `null`, lo publicado también podría traerlo si el
armado usara `aMedioOpcional`, y una silueta llegaría al público por un camino que la regla de
publicación no ve (el dueño del archivo cambió después de publicar). `ContextoDeArmado.vistaPrevia` ya
existía. [Propuesta]

## D34: La vista previa de los genéricos tiene su propia variable de base (2026-12-18)

`URL_BASE_DE_VISTA_PREVIA_GENERICOS`, que tiene que llevar `{slug}` (en desarrollo,
`http://{slug}.localhost:3102`); `URL_BASE_DE_VISTA_PREVIA` sigue siendo de los sitios a medida. El
`{slug}` se reemplaza antes de validar y para `http://` valen `localhost`, `127.0.0.1` y sus
subdominios. **Por qué:** el diseño ponía el marcador en la variable de hoy, pero esa variable reemplaza
el dominio de todos los clientes: en un CMS con Sabrina y un genérico, una sola variable mandaría la
vista previa de uno de los dos al lugar equivocado. Además `new URL("http://{slug}.localhost")` no se
puede leer y `ana.localhost` no es `localhost`, que es lo único que acepta hoy la validación (D90).
[Propuesta]

## D35: La aplicación genérica también tiene la vista al costado del editor (2026-12-18)

Tarea 9b: `/vista-previa/en-vivo` y su ruta de contenido, como en Sabrina (D91, D92), con
`frame-ancestors` desde el proxy y el slug del host. **Por qué:** el plan solo tenía la vista previa en
una pestaña; el proyecto 3 sumó después la vista al costado y el editor la abre por defecto
(`openByDefault`, D97): sin ella, el editor de un sitio genérico mostraría un 404 en el marco. Es una
tarea aparte porque es otra superficie de riesgo (otro origen). [Propuesta]

## D36: Las rutas de la aplicación genérica siguen la forma del sitio de Sabrina (2026-12-18)

`proxy.ts` reescribe a `/s/<slug>/...`; un layout raíz por grupo (`(sitio)`, `(vista-previa)`,
`(muestrario)`); el 404 en `global-not-found.tsx`; `robots.txt` y `sitemap.xml` como rutas dentro de
`/s/<slug>/`. **Por qué:** D108 del proyecto 3 sacó la vista previa del layout del sitio porque, colgada
de él, fallaba con un sitio sin publicar; sin layout común, `not-found.tsx` no alcanza para el 404 (lo
mostró el mismo D108); y el `robots.ts` de metadatos solo vive en la raíz de `app/`, donde no se sabe
el slug. La tarea 8 lo confirma en la documentación de Next 16.4.6 y, si algo no es así, elige la
alternativa más chica y lo anota. [Propuesta]

## D37: Los textos que escribe la aplicación genérica, en un archivo de textos (2026-12-18)

«No encontramos este sitio.» y los dos textos de la página de la vista previa que venció (los mismos de
Sabrina) viven en `sites/genericos/lib/textosDeLaAplicacion.ts`; ningún `.tsx` tiene una excepción en el
test de textos escritos. Precisa D24. **Por qué:** es como lo resolvió Sabrina (D90 del proyecto 3,
`lib/textosDeLaVistaPrevia.ts`), y una excepción en el detector se puede volver a usar sin que nadie lo
note. [Decidido por Axs el 2026-12-18, a confirmar por Fabricio]

## D38: Un sitio nace en borrador porque se crea como borrador (2026-12-18)

El hook de la plantilla no cambia el estado. Axs crea el sitio con «Guardar borrador» y el alta lo crea
con `draft: true`; crearlo publicando lo rechazan las reglas de publicación con los mensajes de texto
de ejemplo y foto faltante. Precisa D13. **Por qué:** el efecto de la operación se decide antes de los
hooks (DP8 y D70 del proyecto 3); forzar el borrador desde el hook lo contradiría. [Decidido por Axs el
2026-12-18, a confirmar por Fabricio]

## D39: La regla de texto de ejemplo también mira los ajustes (2026-12-18)

El título y la descripción para buscadores, la descripción del pie y los datos de contacto de la
plantilla son `aReemplazar`; el mensaje nombra la parte del editor. Precisa D14. **Por qué:** los ajustes
se ven siempre; un sitio con la descripción de ejemplo en Google o el botón flotante a un WhatsApp
inventado es el fracaso que D14 quiere evitar. [Decidido por Axs el 2026-12-18, a confirmar por Fabricio]

## D40: Lo que el editor muestra de los ajustes nuevos (2026-12-18)

`textosDePrecios` va en la pestaña «Secciones», debajo de la lista, y solo se ve y se pide si el molde
ofrece `propuestas`; `cabecera.logo` solo se ve en los moldes genéricos. **Por qué:** el arranque del CMS
exige que todo ajuste tenga su pestaña (tarea 17c del proyecto 3), y el panel no tiene que ofrecerle a
Sabrina algo que su sitio no dibuja. Con `admin.condition`, Payload tampoco valida un campo que no se
ve. [Decidido por Axs el 2026-12-18, a confirmar por Fabricio]

## D41: La cabecera genérica va en el flujo, y lo que pone el sitio de marca personal (2026-12-18)

La cabecera genérica no es fija. Valores de partida: `--radio-sm: 6px`, `--radio-lg: 14px`,
`--radio-pill: 999px`, `--alto-de-cabecera: 2rem`. **Por qué:** con tres a seis secciones y sin menú, una
cabecera fija solo tapa contenido en el celular; los radios distintos de los de Sabrina (12 y 20) ayudan
a que el plan genérico no parezca su copia. El proyecto 3 dejó estos tokens a cargo de cada sitio
(D85, D86, D96). La tarea de diseño puede ajustarlos con capturas. [Decidido por Axs el 2026-12-18, a
confirmar por Fabricio]

## D42: El contador de lugares sigue fuera de este proyecto (2026-12-18)

El diseño lo dejaba para «la parte 2 del panel por espacios»; el editor en pestañas ya existe (17c del
proyecto 3), así que el contador tiene dónde ir, pero queda para un cambio del panel aparte. Este
proyecto deja `lugaresDelSitio`, el aviso en la vista previa y el rechazo al publicar. **Por qué:** el
aviso y el rechazo ya dicen cuántos lugares hay; el contador es comodidad y toca el editor, que no es
de este molde. [Decidido por Axs el 2026-12-18, a confirmar por Fabricio]

## D43: Dos funciones del sitio de Sabrina pasan al paquete (2026-12-18)

`jsonParaUnScript` (el escape de los datos estructurados, D109 del proyecto 3) a
`packages/secciones/src/jsonParaUnScript.ts`, y `origenDelPanel` (la validación de `URL_DEL_PANEL`) a
`packages/secciones/src/vistaPrevia/panel.ts`, cada una con sus tests; Sabrina las importa y lo que
dibuja no cambia. **Por qué:** las dos son barreras de seguridad que la aplicación genérica necesita
igual; copiadas, un arreglo en una no llegaría a la otra. [Propuesta]

## D44: Cómo se verifica (2026-12-18)

Puertos 3101 (CMS), 3102 (aplicación genérica), 3100 y 3103 (Sabrina de la rama y del punto de
partida); nunca 3001, 3002, 4001, 4002 ni 4010, y todo `next start` con `CMS_URL` en la línea (D99 del
proyecto 3). Capturas con `capturar.mjs` y no con la herramienta de navegador (D82), comparación de
Sabrina con `compararCapturas.mjs --veredicto` y dos capturas de cada lado (D80), contra `e0a53ed`. La
carga inicial con `NODE_ENV=production` lleva `-- --forzar` (D112). **Por qué:** es el procedimiento que
el proyecto 3 tuvo que construir porque el de su plan no se podía cumplir («cero píxeles contra una
sola referencia»). [Propuesta]

## D45: El cupo de pedidos del CMS lo comparte toda la aplicación genérica (2026-12-18)

El CMS limita a 60 pedidos por minuto por IP y la aplicación genérica es una sola IP para todos sus
sitios. No se cambia en este proyecto: queda como riesgo (diseño, sección 19) para el cupo por ruta del
proyecto 5. **Por qué:** con la caché de 60 segundos y los sitios de muestra no se nota, y cambiar el
límite toca el endpoint público de todos los sitios. [Decidido por Axs el 2026-12-18, a confirmar por
Fabricio]

## D46: Los íconos, por su nombre de Phosphor web (2026-12-18)

`ICONOS` suma `calendar-blank`, `chart-line-up`, `eye`, `play` y `shopping-bag`, con su nombre en
castellano en el panel; de los que el diseño nombraba en PascalCase (`InstagramLogo`, `MapPin`, ...),
los demás ya estaban en kebab, y `LinkSimple` no se suma porque `link` ya está. `eye` y
`chart-line-up` son para las cifras (vistas y alcance). Los que dibujan los
componentes y la persona no elige (`user`, `image`, `play`, `caret-left`, `caret-right`,
`arrow-up-right`) no van en `ICONOS`, como `warning-circle` hoy, y un test de la aplicación genérica
comprueba que existen. La silueta usa el peso `light` (el plan decía `thin`, que `Icono` no tiene y el
sitio no carga). Los once nombres se comprobaron en la hoja de `@phosphor-icons/web` 2.1.2.
[Propuesta]

## D47: Detalles del plan que cambió la puesta al día (2026-12-18)

- Las fotos del muestrario son PNG: `node:zlib` sirve para PNG, no para JPEG (DP8).
- `SLUGS_RESERVADOS` suma `s` y `muestrario`, que son rutas de la aplicación.
- Las listas con mínimo siguen en `LISTAS_CON_MINIMO`, que pasa a `{ campo, minimo }`, en lugar de un
  `custom` en cada bloque: es la estructura que ya tiene la regla 10 y su test de listas clasificadas.
- La foto faltante mira los campos de foto `required` de las secciones visibles de catálogo, sin una
  marca nueva.
- El tope del parámetro de lugares sale de la cantidad de tipos del molde al cargar la configuración, así
  crece solo cuando el molde suma secciones.
- `lapacho` nace en la tarea 1 con una base de partida completa (24 valores que pasan AA) y no solo con
  los cuatro colores del diseño.
- Hasta la tarea 11, «Sobre mí» sin foto se dibuja sin la figura en lugar de lanzar: lanzar dejaría
  muerta la vista al costado (D92 del proyecto 3).
- `cabecera.logo` y `textosDePrecios` entran al contrato en la tarea 3, con sus campos, y no en la 2: así
  el contrato y el CMS no quedan desparejos entre una tarea y otra.

**Por qué:** cada uno es lo que hacía falta para que la tarea se pueda ejecutar con el código de
`e0a53ed`. [Propuesta]
