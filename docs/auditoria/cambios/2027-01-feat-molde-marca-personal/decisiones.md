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

## D48: Las tareas 1, 2 y 3 son una sola unidad, y los tests que eso arrastra (2026-12-18)

El escaneo previo del plan (24 hallazgos, H1 a H24) mostró que al pasar `TIPOS_DE_SECCION` a 13 tipos
dejan de compilar `BLOQUE_POR_TIPO`, `MAPEADORES` e `ICONOS_DE_TIPO` (`Record<TipoDeSeccion>`) y fallan
los tests que recorren los tipos, hasta que existen los esquemas y los bloques: la suite y el tipado de
las tareas 1 y 2 no podían pasar. **Qué:** las tareas 1, 2 y 3 se juntan en la tarea 1, en tres partes
(claves, contrato, bloques) con la suite al final y un solo commit; los números 2 y 3 no se usan y las
demás tareas conservan el suyo, así las referencias de este registro siguen valiendo. El plan queda en
16 tareas (0, 1, 4 a 16 y la 9b). Lo que D47 y las entradas anteriores atribuyen a «la tarea 2» o «la
tarea 3» es ahora la tarea 1. **Lo que entra a la unidad:** `ICONOS_DE_TIPO` con los seis tipos nuevos;
`REEMPLAZOS` de `leerBorrador.ts` con `molde` (el del sitio), `textosDePrecios` vacíos y `cabecera.logo`
nulo, con su test, porque sin ellos no compila y toda vista previa lanzaría; los tests del molde de
Sabrina que exigían que liste todo `TIPOS_DE_SECCION` pasan a su lista explícita (no ofrece `portada` ni
`propuestas`, diseño 12); el test del paquete que recorre los tipos de catálogo pasa a los que tienen
componente, y la tarea 14 vuelve a exigirlos todos; los archivos de tests que el plan nombraba mal
(`editor-del-sitio.test.ts`, `vista-en-vivo.test.ts`, `paginaDelSitio.test.tsx`, `bandera.test.tsx`,
`avisos.test.ts`, `reglasDePublicacion.test.ts`); `enlaces.titulo` opcional; `propuestas[].incluye` fuera
de `LISTAS_SIN_MINIMO` (el test de listas solo mira el primer nivel y una entrada ahí lo haría fallar),
que corrige lo que decía D47; un test que ata `seccionesMaximas` a los topes de los bloques; el test de
«un bloque fuera del molde» con `conElTipoFueraDelMolde` y no con un estado que la tarea 12 cambia; el
registro de Sabrina se relaja en la tarea 12, no en la 15, porque desde ahí el registro de catálogo trae
`portada`; los tests repetidos (las paletas de la 10, el registro de la 8, los colores de la silueta de
la 11) se quitan o se cambian por una afirmación nueva; la tarea 6 suma la comparación de Sabrina.
**Por qué:** cada tarea tiene que poder ejecutarse leyendo solo su texto y terminar en verde.
[Propuesta, decidida por el coordinador]

## D49: Las interfaces entre tareas que el escaneo encontró mal cortadas (2026-12-18)

- **Texto de ejemplo:** en `packages/cms-client` queda una función pura, `textosQueSiguenDeEjemplo`, que
  devuelve `{ ruta, campo }`; la regla que arma los mensajes vive en el CMS (`reglaDelTextoDeEjemplo`),
  porque `Incumplimiento`, `etiquetaDe` y los nombres de las partes del editor son del CMS.
- **Contexto de publicación:** la tarea 4 declara `plantilla: null` y `generacion: null`; la 6 los amplía,
  porque el tipo `Plantilla` nace en la 6.
- **Íconos (corrige D46):** `play` queda en `ICONOS` (las cifras lo eligen y la silueta lo usa, como
  `image`, que ya estaba); los que solo dibujan los componentes son `user`, `caret-left`, `caret-right` y
  `arrow-up-right`. El test de la tarea 8 comprueba esos cuatro, `warning-circle`, `image` y `play`.
- **El proxy:** el `matcher` deja afuera `/_next/` y `/muestrario/foto-*` y deja pasar `/robots.txt` y
  `/sitemap.xml`, que se reescriben al slug (una exclusión por extensión los dejaría en 404); sin
  `DOMINIO_DE_SITIOS` ningún host resuelve un slug; la línea que levanta el muestrario lleva `CMS_URL` y
  `DOMINIO_DE_SITIOS`.
- **`origenDelPanel` (precisa D43):** se exporta por una entrada liviana propia, `@axs/secciones/panel`, y
  no por `@axs/secciones/vista-previa`, que trae `VistaEnVivo`, de cliente.
- **El molde de las direcciones de vista previa** sale del sitio leído de la base, nunca de lo que manda
  el navegador.
- **La carga inicial** reusa `asegurarMedio`, `esFoto` y `enFormaDePayload` de la carga de Sabrina,
  exportadas y parametrizadas por la carpeta de las fotos, en lugar de copiarlas.
- **La miniatura de la fila del editor** (`primeraFotoEn`) también toma el campo `portada` de las piezas
  de contenidos (tarea 14).
- **El layout de la aplicación genérica** lanza si la paleta no tiene valores, como `paletaDe` de Sabrina;
  y `paletaDe` de Sabrina lanza con una clave que no es suya.

**Por qué:** cada uno era un nombre, un tipo o una ruta que una tarea usaba antes de que otra lo creara,
o una barrera que iba a quedar copiada. [Propuesta, decidida por el coordinador]

## D50: Lo que la aplicación genérica copia de Sabrina, a sabiendas (2026-12-18)

`LenisProvider`, `lib/vistaPrevia.ts`, `lib/vistaEnVivo.ts` y los handlers de `/vista-previa`,
`/vista-previa/cerrar` y `/vista-previa/en-vivo/contenido` se copian del sitio de Sabrina, cada uno con
sus tests y un comentario que dice de dónde salió (DP16 del plan). **Por qué:** dependen de las rutas y
del slug de cada sitio, y el diseño (sección 11) solo pide compartir las dos funciones que son barreras
de seguridad y no dependen del sitio (D43, D49). Queda escrito para que una revisión no marque la
duplicación como defecto; si aparece un tercer sitio que las necesita, se mudan al paquete.
[Propuesta, decidida por el coordinador]

## D51: El sitio de muestra, el botón de la portada y el pie de la plantilla (2026-12-18)

- **El cliente de muestra lleva lugares adicionales:** la carga inicial le pone a `rocio-villalba` las
  secciones visibles de su sitio menos los 5 del plan, con un test, porque el sitio de muestra muestra
  todas sus secciones y tiene que pasar la regla de lugares. Para la vidriera (proyecto 7) habrá que
  elegir cuáles muestra sin pasarse de los lugares del plan.
- **El botón secundario de la portada** de la plantilla y del sitio de muestra lleva a `sobreMi` hasta la
  tarea 14, cuando `propuestas` entra al molde, y desde ahí a `propuestas` (diseño 8.1): una acción hacia
  una sección que no está visible no se publica.
- **El pie de la plantilla nace sin enlaces** (`pie.enlaces: []`): una red inventada se publicaría como
  del cliente, y el pie ya se publica sin enlaces. Quedan `aceptable` el texto del botón de la cabecera,
  los textos de precios, los rótulos del formulario de contacto y los mensajes de WhatsApp de los
  botones; los demás textos de los ajustes que hablan del cliente son `aReemplazar` (D39).

**Por qué:** sin lo primero el sitio de muestra no se publica; sin lo segundo, la plantilla y el sitio de
muestra no pasan la regla de las acciones entre la tarea 12 y la 14; lo tercero completa D39. [Decidido
por Axs el 2026-12-18, a confirmar por Fabricio]

## D52: El slug de un cliente es una etiqueta DNS (2026-12-18)

`clientas.slug` acepta solo minúsculas sin tildes, dígitos y guion, de 1 a 63 caracteres, sin guion al
principio ni al final (`^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$`), con el mensaje `Usá solo minúsculas sin
tildes, números y guiones, hasta 63 caracteres y sin guion al principio ni al final: es la dirección del
sitio.` Va en la tarea 7, la que convierte el slug en subdominio, con su test, y antes de activarlo la
tarea comprueba sobre bases `axs_verif_*` (una copia de `axs_cms` y una con la carga inicial) que los slugs
que ya existen cumplen; si alguno no cumple, se detiene. **Por qué:** hasta ahora el slug solo se usaba en
la ruta de la API; como subdominio, un slug con mayúsculas, un punto o un guion bajo daría una dirección
que no resuelve o que cae en otro sitio. Lo pidió el coordinador sobre el hallazgo H22. [Decidido por Axs
el 2026-12-18, a confirmar por Fabricio]

## D53: Lo que la tarea 0 resolvió al separar los tokens del catálogo (2026-12-18)

- **DP10 se ejecutó como estaba.** El detector de `tokensDelSitio.test.ts` (todo `var(--x)` de `src/catalogo/` y
  `src/basicos/`) encuentra 30 tokens de la paleta; con `acentoSuave` y `sombraCard` son los 32 de la lista, sin
  ninguno de más. Un test nuevo lo ata en los dos sentidos: ninguna sección pide un token fuera del catálogo, y todo
  token del catálogo lo pide alguna sección salvo esos dos.
- **`PALETAS` se arma con `PALETAS_DE_SABRINA`**, así las dos apuntan a los mismos objetos. `variablesDePaleta`
  recorre `TOKENS_DE_PALETA` y salta los que la paleta no tiene: con una de Sabrina la salida es la de antes, con las
  76 variables en el mismo orden (un test compara el texto entero), y con una del catálogo salen las 32.
- **`paletaDe` del sitio de Sabrina** lee `PALETAS_DE_SABRINA` y con otra clave lanza `La paleta <clave> no es de
  este sitio.` (también con `toString`: se mira con `Object.hasOwn`). El layout, la vista al costado y el color de la
  barra del navegador pasan por ella, así que ninguno cambió.
- **El test «cada paleta de cada molde tiene valores» se quitó**: lo cubre «cada paleta de cada molde tiene los tokens
  del catálogo», que además exige los 32.
- **El detector de colores escritos** mira línea por línea, como antes: un `color-mix(` partido en varias líneas no lo
  ve. Dentro de un `color-mix(` acepta un nivel de paréntesis (el de `var(--x)`), y `white` o `black` cuentan solo como
  valor entero de una cadena o dentro de un `color-mix(` (no en `whiteSpace` ni en `text-white`). Con el detector
  ampliado, ni `packages/secciones/src` (fuera de las paletas) ni `components/`, `app/` y `lib/` del sitio de Sabrina
  tienen un color escrito.
- **Ningún archivo de `src/` importa las guardias ni el dispositivo**, tampoco con `import type`: un archivo de `src/`
  no depende de nada de `tests/`.

**Por qué:** son los detalles que el plan dejaba abiertos; ninguno cambia lo que ve el público (la comparación de
capturas de Sabrina contra `e0a53ed`, a 1440 y a 390, dio «Pasa»).

## D54: Lo que la tarea 1 resolvió al sumar las claves, el contrato y los bloques del molde (2026-12-18)

- **DP1, DP2, DP3, DP6 y DP11 se ejecutaron como estaban.** `TIPOS_DE_CATALOGO` pasa a 13, con sus variantes y
  familias; `CLAVES_DE_MOLDE_GENERICO`, `REDES`, `SLUGS_RESERVADOS` (en `catalogo/reservados.ts`, reexportado por
  `claves.ts`) y los cinco íconos nuevos; `MOLDE_MARCA_PERSONAL` con los siete de catálogo de hoy, `lapacho` y mínimo 3;
  `aMedioOSilueta` arma las fotos de `sobreMi` y de las seis secciones nuevas. Se exporta además el tipo `TipoDeCatalogo`
  (lo usan los fixtures).
- **`armarMolde` mira primero el plan y después las exclusivas.** Así un molde con la clave de Sabrina y `plan:
  "generico"` falla por el plan, y uno de marca personal con `sabrinaPilares`, por la exclusiva: cada mensaje dice lo que
  está mal.
- **`ETIQUETAS_DE_TIPO.portada` es «Portada», igual que `sabrinaHero`** (el valor del plan). Un molde nunca ofrece las
  dos (Sabrina no ofrece `portada`, diseño 12), pero el desplegable «Lleva a» de una acción lista todos los tipos y ahí
  aparecen dos «Portada». A confirmar por Fabricio si se cambia una de las dos etiquetas.
- **El precio que arma el CMS nunca es `null`.** Payload guarda siempre el grupo de `campoPrecio`: sin monto, el mapeador
  da `{ monto: null, desde: false }`, que es «a consultar» (D19). `precio: null` queda en el contrato para una fuente que
  no tenga el grupo (los fixtures mínimos lo usan para probar una propuesta sin precio). Decidido por Axs, a confirmar
  por Fabricio: si se quiere poder publicar una propuesta sin ninguna línea de precio, hace falta una casilla más.
- **Los fixtures cubren los 13 tipos de catálogo**, no solo los seis nuevos: el muestrario de la tarea 8 dibuja también
  las siete de antes. Las listas de esas siete no tienen `maxRows` en su bloque (proyecto 3), así que en
  `seccionesMaximas` van con más elementos que el contenido de Sabrina y el test de topes solo compara los textos; las
  seis nuevas tienen tope en cada lista (otro test lo exige). La dirección y el mensaje de una acción no cuentan como
  textos con tope: no se dibujan. Los enlaces de los fixtures van a `example.com`: una red inventada caería en la cuenta
  de alguien. El pie de `contenidoDeRocio` no lleva enlaces, por lo mismo (D51).
- **Los avisos de la vista previa no piden lo de adentro de un grupo que no se muestra.** `textosDePrecios` lleva la
  condición en el grupo (D40) y Payload no valida nada de adentro de un campo cuya condición no se cumple; los avisos
  miraban solo la condición de cada campo y le pedían a Sabrina los dos textos. Ahora un campo dentro de un contenedor
  oculto no se avisa (test en `avisos.test.ts`, también con el molde que ofrece propuestas).
- **Las etiquetas de los textos de los precios son «Desde» y «A consultar»**, como dice el plan, con una ayuda debajo.
  `generacion.nombre` y `generacion.marca` llevan un tope de 60 (el plan no dice uno y un texto sin tope en un borrador
  acepta cualquier largo, regla 9 del proyecto 3).
- **`molde` es ahora parte del contrato.** El test del endpoint que buscaba `"molde"` como dato interno lo saca de su
  lista y suma `generacion`, que sí es interno. La carga de Sabrina no escribe el `molde` de los ajustes (es identidad y
  ya lo escribe aparte).
- **Dos migraciones**: `20261218_072932_marca_personal_valores` (los `ALTER TYPE ... ADD VALUE` de íconos, destinos,
  molde y paletas) y `20261218_072933_marca_personal_bloques` (tablas, tipos propios y columnas). El CLI las generó
  juntas; se separaron a mano porque Postgres no deja usar un valor nuevo en la transacción que lo agrega. El `down()` de
  la de valores rearma cada tipo con los valores de antes: falla si alguna fila usa un valor nuevo (lo dice su cabecera).
  `mudanza-de-contenido.test.ts` las revierte antes de la de `sitios` y las vuelve a aplicar después.
- **Tests que el plan no nombraba:** `bloques.test.ts` contaba 49 íconos (pasa a `ICONOS.length`); la regla 10 de
  `reglasDePublicacion.test.ts` recorre `LISTAS_CON_MINIMO` sobre el documento de Sabrina y suma al final, visible, la
  sección que Sabrina no tiene; `conElTipoFueraDelMolde` recibe el molde (por omisión, el de Sabrina) y
  `conLosTiposEnElMolde` suma tipos a un molde mientras corre un test, porque el molde de marca personal no lista las
  seis nuevas hasta las tareas 12 a 14 y la regla 1 no deja guardarlas. `vista-previa.test.ts` puede romper a propósito
  el armado entero de los ajustes (un `vi.mock` con una bandera) para ver que el molde de reemplazo es el del sitio.
- **Los dos arreglos de la revisión de la tarea 0 (M1 y M8).** Los tests del sitio de Sabrina leen la paleta con
  `paletaDe` o con `PALETAS_DE_SABRINA`, nunca con `PALETAS[clave]!`: una clave sin valores lanza en lugar de pasar con
  los tokens del catálogo. `armarPaletaDelCatalogo` lanza `La base de la paleta no tiene el token "<token>".` si le
  falta un token base o `tinteDeSombra`.
- **Lo que queda igual a sabiendas:** el reemplazo de la paleta en la vista previa sigue siendo `CLAVES_DE_PALETA[0]`
  (la Rosa de Sabrina) también para un sitio de marca personal; solo se usa si la paleta guardada no la admite el
  contrato, que con la regla 1 no pasa. Lo mira la tarea 8 si hace falta.

**Por qué:** son los detalles que la unidad de las tareas 1, 2 y 3 dejaba abiertos (D48). La comparación de capturas de
Sabrina contra `e0a53ed`, a 1440 y a 390, dio «Pasa». [Propuesta, salvo lo marcado «a confirmar»]

## D55: La ronda de arreglos 1 de la tarea 1: revertir sin quedar a medias y «Lleva a» por molde (2026-12-18)

- **Revertir la tanda se niega entera o baja entera.** Payload baja cada migración en su propia transacción y la de
  bloques baja primero: si soltaba sus tablas y después la de valores no podía rearmar un tipo (una fila con un valor
  nuevo), la tanda quedaba a medio revertir y lo de los bloques, perdido. Ahora los dos `down()` empiezan con
  `comprobarQueNingunaFilaUsaLosValoresNuevos`: mira cada columna de las tablas de antes que la de valores vuelve al tipo
  anterior (`COLUMNAS_CON_VALORES_NUEVOS`: los íconos de propósito, pilares, «también organizo» y pie; los destinos de la
  portada y el pack de Sabrina, la cabecera y la bandera; el molde y la paleta, en las tablas principales y en las
  versiones) y, si una fila usa un valor nuevo, lanza `No se puede revertir el molde de marca personal: la tabla «<tabla>»
  usa el valor «<valor>» en «<columna>», que agregó esta tanda. Cambiá esas filas a mano antes de revertir: la migración no
  borra nada.` antes de tocar nada. **No borra filas** (borrar el propósito de Sabrina por un ícono sería peor que no poder
  revertir). Un test compara la lista con las columnas de la base que usan esos seis tipos, así una columna nueva no queda
  afuera. Probado también con el CLI sobre una base `axs_verif_*`: con `eye` en el propósito de Sabrina, `migrate:down` sale
  con 1 y el esquema (`pg_dump --schema-only`) no cambia; sin esa fila, baja y vuelve a subir al mismo esquema.
- **«Lleva a» ofrece solo las secciones del molde del documento.** El destino de toda acción (`campoAccion`) filtra sus
  opciones con `filterOptions` (`soloLasSeccionesDelMolde`), con los mismos tipos que la lista de secciones
  (`tiposDelMolde`, que pasó de `Sitios.ts` a `bloques/comunes.ts` para que la usen los dos). Así Sabrina ve sus 12 tipos y
  marca personal sus 7, y ninguno ve dos «Portada»; las etiquetas no cambian. Payload 3.93.0 aplica el filtro en el panel
  con el documento entero (`@payloadcms/ui/dist/forms/fieldSchemasToFormState/addFieldStatePromise.js:546-552`) y al
  validar lo que se publica (`payload/dist/fields/validations.js:625-658`). **El servidor ya rechazaba** una acción hacia
  una sección fuera del molde: esa sección no puede estar en el sitio (regla 1), así que la regla de las acciones hacia
  secciones la rechaza al publicar por no visible; la validación del `select` queda como segunda barrera. Un borrador sigue
  pudiendo guardarla, como cualquier acción hacia una sección oculta. Decidido por el coordinador sobre el hallazgo de la
  revisión; precisa lo que D54 dejaba a confirmar.
- **La paleta y el estilo de reemplazo de la vista previa salen del molde del sitio** leído de la base (los primeros que
  ofrece), y no son siempre la Rosa de Sabrina. Corrige lo que D54 dejaba igual.

**Por qué:** son los dos hallazgos importantes y dos de los menores de la revisión de la tarea 1. [Propuesta, decidida por
el coordinador]

## D56: Lo que la tarea 4 resolvió al sumar los lugares (2026-12-18)

- **Un lugar es una sección visible y la regla cuenta desde `contarLugaresUsados`.** La regla recibe todas las secciones del
  documento (no solo las visibles) y deja que esa función decida cuáles ocupan lugar: así el criterio vive en un solo
  lugar y un test lo rompe de verdad. Corre solo al publicar, como las demás reglas de `incumplimientosDePublicacion`
  (un borrador puede pasarse) y también para el actor de sistema.
- **El contexto se arma una vez por publicación.** `reglasDePublicacion` pasa a ser asíncrono y arma el contexto después de
  decidir que la operación publica; un borrador no hace las dos lecturas (el parámetro y el cliente). `plantilla` y
  `generacion` quedan en `null` hasta la tarea 6 (H8).
- **Sabrina no tiene límite:** `lugaresDelSitio` da `null` si el molde no es genérico y la regla no juzga nada.
- **`lugaresAdicionales` no es `required`.** El plan pedía `defaultValue: 0` y `min: 0`, no obligatorio, y así el tipo
  generado queda `number | null | undefined` y ninguna fábrica ni la carga inicial tiene que pasarlo (a diferencia de
  `maximoDePersonas`). Un valor ausente cuenta como 0 (`?? 0`). Su `validate` responde con el mensaje de la tabla a todo lo
  que no sea un entero desde 0 (un decimal, un negativo, un texto), en lugar del inglés de `min`.
- **El parámetro suma un mensaje que el plan no tenía:** `Tiene que ser un número entero de lugares.` para un decimal
  dentro del rango (el de la tabla diría «entre 3 y 7» de un 4,5, que parece válido). Los topes salen de `MOLDES` al
  cargar la configuración; la etiqueta de cada molde está en un mapa local de `Parametros.ts` tipado por
  `ClaveMoldeGenerico` (importar `ETIQUETAS_DE_MOLDE` de `Sitios.ts` cerraría un ciclo con las reglas). Un molde genérico
  nuevo no compila hasta que tenga su etiqueta y su valor inicial.
- **La vista previa avisa con el mismo contexto**, armado con la petición de la persona del token y sin reglas de acceso
  (lee el parámetro y el cliente como sistema). Si no se puede armar, no hay avisos y la vista previa se ve igual (como
  antes con cualquier falla de los avisos). La vista al costado del editor usa el cliente y el molde guardados, nunca los
  enviados (Foco 6).
- **Migración `20261218_204428_lugares`:** `clientas.lugares_adicionales` (nullable, 0) y
  `parametros.lugares_por_molde_marca_personal` (`NOT NULL DEFAULT 5`: una fila existente lo toma sola; probado con una fila
  previa). Sin valores nuevos de enumerados. Su `down()` borra las dos columnas con lo que guardan.
- **Bajar el parámetro no despublica:** ningún hook mira el parámetro fuera de una publicación; lo prueba un test.
- **Sin comparación de capturas de Sabrina:** la tarea no toca `packages/` ni el sitio de Sabrina, y el contrato de lo
  publicado no cambia (Sabrina tiene `lugares: null`; los avisos solo existen en la vista previa). Lo cubren la carga
  inicial publicando sus 12 secciones y volviéndolas a publicar por la API.

**Por qué:** son los detalles que el plan dejaba abiertos al escribir la regla, el parámetro y el campo. [Propuesta,
decidida por el implementador]

## D57: Lo que la tarea 5 resolvió al sumar las reglas extendidas y los nombres reservados (2026-12-18)

- **`LISTAS_CON_MINIMO` dice el campo y el mínimo.** Las de antes piden 1 (el mensaje de hoy, «al menos un elemento»);
  `galeria` 3, `enlaces` 1, `cifras` 2, `propuestas` 1, `contenidos` 2, con `Esta lista necesita al menos <n> elementos.`
  A partir de 2 el mensaje dice el número. La lista que ni viaja cuenta como vacía y pide el mínimo.
- **La foto faltante lee los campos del bloque, no pide los de la colección.** `incumplimientosDePublicacion` conserva sus
  tres parámetros: la regla busca el bloque de cada sección visible de catálogo en `BLOQUES` y recorre sus campos con
  `recorrerCampos(..., { ausentes: true })`, así ve también la foto que ni viaja dentro de una fila de una lista. Falta la
  foto cuando el valor es `undefined`, `null` o `""`. La ruta es la de la foto (`secciones.3.fotos.1.imagen`) y el mensaje
  nombra la sección con `etiquetaDe`. Las secciones exclusivas no se miran (siguen con lo que pide Payload).
- **Una sección oculta sin foto sigue sin poder publicarse, pero no por esta regla.** La regla no juzga lo oculto, como las
  demás; pero el campo de foto es `required` en el bloque y Payload exige los obligatorios de toda sección, se vea o no,
  así que publicar con una foto vacía en una oculta se rechaza con el mensaje de Payload («Este campo es obligatorio.»).
  El «oculta, sí» del plan vale para la regla, no para el publicado completo. Un test lo fija. Hacer la foto obligatoria solo
  si la sección se ve cambiaría los bloques y sus tipos generados. [A confirmar por Fabricio]
- **La regla corre antes que Payload.** Es un hook de `beforeChange` de la colección y Payload valida los campos después: la
  persona lee `Falta la foto en «Galería».` y no el genérico. Con el hook quitado queda la barrera de Payload (un test).
- **Un campo, un aviso en la vista previa.** `avisosDeVistaPrevia` juntaba los mensajes de las reglas con un aviso por cada
  obligatorio vacío: una foto que falta en una sección visible de catálogo aparecía dos veces. Ahora el aviso del obligatorio
  vacío no se repite si una regla ya nombró ese mismo campo (la misma ruta). Para lo oculto no cambia nada. Está fuera de la
  lista de archivos de la tarea; sin esto la banda de avisos de un sitio nuevo (todas las fotos de ejemplo vacías, tarea 6)
  traería cada foto dos veces.
- **Destacados:** `propuestas.propuestas[].destacada` y `enlaces.enlaces[].destacado`, uno por lista, con la ruta de la lista y
  los mensajes de la tabla. Una sección oculta no se juzga.
- **`clientas.slug`:** `validarSlug` usa la validación de texto de Payload (obligatorio, texto) y suma el rechazo de
  `esSlugReservado` (sin importar mayúsculas) con `Ese nombre está reservado. Elegí otro.`, también al renombrar un cliente
  que ya existe. La forma de etiqueta DNS (D52) no entra: es de la tarea 7, con la comprobación de los slugs existentes.
- **Validado rompiendo:** ignorar el mínimo, mirar las ocultas, mirar las exclusivas, quitar cada destacado, no contar la
  foto nula, quitar la regla, quitar el `validate` del slug, quitar `vista-previa` de los reservados, el `toLowerCase` y las
  reglas también en un borrador; en cada caso fallan los tests que nombran esa regla.

**Por qué:** son los detalles que el plan dejaba abiertos al escribir las reglas. [Propuesta, decidida por el implementador]

## D58: La foto de una sección oculta no se pide para publicar (2026-12-18)

Corrige D57, que dejaba el «oculta, sí» solo para la regla: el diseño (secciones 3, 6 y 7) y el plan piden que una sección
oculta no impida publicar, y quien oculta una galería a medio cargar tiene que poder publicar el resto.

- **`campoFotoDeCatalogo`** (`bloques/comunes.ts`) es `campoImagen` obligatorio con un `validate` propio: si el bloque más
  cercano (`blockData`) tiene `visible === false` no se pide, y si no se delega en `upload` de `payload/shared`. Lo usan las
  fotos de `portada`, `sobreMi`, `galeria.fotos[]` y `contenidos.piezas[]`. Sigue siendo `required: true`: `payload-types.ts`,
  la regla de la foto faltante y las migraciones no cambian. En Payload 3.93 (`fields/hooks/beforeChange/promise.js`) `blockData`
  es la fila del bloque (`row`) y las listas lo pasan sin cambiarlo: una foto dentro de la lista de la galería ve la galería.
  Lo prueban un `PATCH` solo con el estado y la restauración de una versión publicada, que arman lo juzgado juntando lo
  guardado.
- **Sabrina no cambia en sus secciones exclusivas** (portada de escenas, experiencias, reels y pack), pero `sobreMi` es una
  sección de catálogo que su molde también ofrece: una de Sabrina oculta sin foto ahora también se puede publicar. Es el mismo
  criterio y no cambia nada de lo que ve el público.
- **La vista previa no avisa esas fotos si la sección está oculta.** La marca es `custom.soloSiLaSeccionSeVe` en el campo; el
  aviso del obligatorio vacío la lee. Para las demás ocultas no cambia nada (Payload sigue exigiéndolas).
- **Validado rompiendo:** `validate` siempre `upload` (4 tests de ocultas), siempre `true` (la barrera de Payload aislada y
  `al publicar, Payload también exige la foto`), y el aviso sin la excepción de ocultas.

## D59: Lo que la tarea 6 resolvió al sumar la plantilla y la regla del texto de ejemplo (2026-12-19)

- **La plantilla se escribe en la forma del contrato** (sin `id`, con `visible`), y `aplicarPlantilla` devuelve esa forma: así
  un test la valida con `SeccionSchema` y `ContenidoDeSitioSchema`. Lo que guarda Payload se diferencia en tres cosas
  (`blockType`, cada texto suelto de una lista como la fila `{ texto }`, sin los `null`); las conocen
  `textosQueSiguenDeEjemplo` (que lee el documento de Payload) y `datosDeLaPlantilla` del CMS (que lo escribe, sin fotos).
  No se adelantan `enFormaDePayload` ni `asegurarMedio` de la carga de Sabrina (H10, tarea 8).
- **`reemplazar` vive en `catalogo/reemplazar.ts`** y `plantillas.ts` lo reexporta: la plantilla de cada molde lo importa
  sin cerrar un ciclo con `plantillas.ts`, que importa las plantillas para armar `PLANTILLAS`. El valor marcado es
  `{ aReemplazar: "<texto>" }`.
- **Qué quedó a reemplazar y qué aceptable.** A reemplazar: lo que habla del cliente en las secciones (los títulos, los
  párrafos de «Sobre mí», cada campo de los testimonios, las preguntas y respuestas, las marcas y su copete, el título y
  los pasos de «Cómo trabajo», la frase del propósito, el título y la descripción del contacto) y en los ajustes los seis de
  D39 (`seo.titulo`, `seo.descripcion`, `pie.descripcion`, `datosDeContacto.whatsapp`, `.ubicacion` y `.localidad`).
  Aceptables: el copete «Sobre mí» y «Cómo trabajo», los números de los pasos, los rótulos del formulario de contacto y de
  su confirmación, `cabecera.boton.texto` («Escribime»), los mensajes de WhatsApp de la cabecera y del botón flotante,
  `textosDePrecios`, `codigoDePais` («AR») y lo que es solo el nombre del sitio: `pie.nombre` («{nombre}») y `pie.nota`
  («Fotos y textos de {nombre}.»). **Por qué:** un rótulo sirve igual para cualquier cliente; obligarlo a reescribirlo
  solo traba la publicación. Un texto que es solo el nombre del sitio ya es dato del cliente.
- **Los marcadores entran en su tope.** `{nombre}` llega a 30 caracteres y `{marca}` a 60; `pie.nombre` (tope 30) usa
  `{nombre}` y `seo.titulo` (tope 100) es «{marca} · Fotos y videos en Formosa». Un test crea el sitio con los dos en su
  largo máximo y pasa las reglas de cada guardado.
- **Los ejemplos de los datos de contacto** son un WhatsApp que no existe (`5493704000000`) y un pueblo chico (Villa Dos
  Trece). Un cliente que de verdad viva ahí tiene que escribirlo distinto («Villa Dos Trece, Formosa, Argentina»): es el
  precio de comparar por igualdad. [A confirmar por Fabricio]
- **La comparación.** Una sección se compara con la de su tipo en la plantilla; solo las visibles (`visible === true`, como las
  reglas de publicación). En una lista, cada fila se compara con todos los elementos de la lista de la plantilla: un
  testimonio de ejemplo cuenta aunque se haya movido o se haya borrado otro. Los espacios de las puntas no cuentan. Los
  marcadores se ponen con la generación guardada del sitio, nunca con su nombre actual.
- **Los mensajes.** La etiqueta del campo sale de la configuración por la ruta (`etiquetaDelCampo`, que pasó de
  `vistaPrevia/avisos.ts` a `reglas/recorrer.ts`, y `avisos.ts` la reexporta); un texto suelto de una lista se nombra por
  su lista («Párrafos»). La parte del editor de un ajuste sale de `CAMPOS_DE_CADA_PARTE`, que pasó de `collections/Sitios.ts`
  a `panel/editorDelSitio.ts` (con `parteDelCampo`) para que la regla la lea sin importar la colección. La regla va en
  `incumplimientosDePublicacion` antes que la de la foto faltante.
- **El hook.** Solo en `create`, con `secciones` ausente, `null` o vacía, y un molde con plantilla. Los ajustes de la
  plantilla pisan los que llegaron, salvo la paleta y el estilo de animación, que se respetan si el molde los ofrece
  (quien crea el sitio desde el panel puede elegirlos y la plantilla no los cambia en silencio). La marca es la de
  `generacion.marca` si viene con texto; si no, el nombre del sitio. Guarda `generacion` con los dos. No toca `_status` (D38).
- **El contexto** lee `plantilla` de `PLANTILLAS[molde]` y `generacion` del documento (los dos textos, o `null`: un sitio
  creado con secciones la tiene con los dos vacíos y la regla no le pide nada).
- **Un test de la tarea 1 pasa a borrador.** `generacion no la escribe una persona del cliente` creaba publicado un sitio con
  `generacion` y el contenido mínimo, que repite dos textos de la plantilla (la marca «Dulces del Oeste» y el WhatsApp de
  ejemplo): ahora la regla lo rechaza, que es lo correcto. El test solo mira quién escribe `generacion`.
- **Comparación de Sabrina:** «Pasa» a 1440 y a 390 (la tarea toca `packages/cms-client`).

**Por qué:** son los detalles que el plan dejaba abiertos al escribir la plantilla, el hook y la regla. [Propuesta, decidida
por el implementador]

## D60: La ronda de arreglos 1 de la tarea 6: la plantilla completa, no pisa, y el ejemplo de contacto no es un lugar real (2026-12-19)

Corrige D59 en tres puntos y suma uno que encontró un test nuevo.

- **La plantilla completa lo que falta, campo por campo** (corrige «El hook» de D59). Lo que llega con valor al crear se
  respeta: el WhatsApp real del cliente, su logo, la imagen y la descripción al compartir, la paleta y el estilo. Cada campo
  ausente, `null`, en blanco o una lista vacía toma el de la plantilla, y un grupo se completa adentro. **Por qué:** pisar los
  grupos tiraba en silencio datos que Axs (o el alta del proyecto 6) manda a propósito, y después la publicación los
  rechazaba como de ejemplo.
- **Una paleta que el molde no ofrece se rechaza** con el mensaje de la regla 1 de cada guardado, como en cualquier sitio, y
  no se cambia por la de la plantilla. **Por qué:** cambiarla en silencio escondía el error de quien crea el sitio. El estilo
  siempre llega (su `defaultValue` lo pone Payload antes del hook), así que el de la plantilla solo vale si el campo llega
  vacío: hoy los dos son `suave`.
- **Una marca de puros espacios cuenta como ausente:** la marca pasa a ser el nombre del sitio.
- **El ejemplo de ubicación y localidad es un paraje inventado: «Paraje Laguna Mbiguá»** (20 caracteres, el tope de
  `localidad`) y «Paraje Laguna Mbiguá, Formosa» (29, de 40). Corrige D59: Villa Dos Trece es un pueblo real de Formosa, un
  cliente de ahí no podía publicar su localidad, y la salida que proponía D59 no entraba en el tope. Dos búsquedas en la web
  (el 2026-12-19, «"Laguna Mbiguá" Formosa» y la misma en todo el país) no encontraron ningún lugar con ese nombre.
  El WhatsApp de ejemplo (`5493704000000`) queda: no es de nadie. `codigoDePais` («AR») es aceptable y no se compara.
- **Restaurar una versión ya no borra `generacion`.** Al restaurar, el acceso de campo deja `generacion` vacía (`{}`) a
  quien no tiene `clientas.editar`, y Payload no la vuelve a llenar con lo guardado (el mismo caso de `clienta` y `molde`).
  Con eso, el sitio perdía su generación para siempre, y la restauración de una versión publicada con texto de ejemplo
  publicaba ese texto, porque la regla ya no tenía con qué comparar. `conservarDuenoAlRestaurar` ahora también conserva la
  `generacion` guardada cuando llega sin texto. Lo prueban «restaurar una versión publicada que todavía tiene texto de
  ejemplo se rechaza» (la versión con ejemplo se arma publicando con `sinElHook(reglasDePublicacion)`) y la restauración en
  borrador, que ahora comprueba que la generación sigue.

**Por qué:** son los arreglos de la revisión de la tarea 6 (`task-6-review.md`), con lo decidido por el coordinador.
[Decidido por el coordinador; el paraje, por el implementador]

## D61: Lo que la tarea 7 resolvió al dar dirección a cada sitio genérico (2026-12-19)

- **Dos funciones, una regla.** `urlDelSitioDeLaClienta(clienta, molde)` (`secciones/contrato/armarContenido.ts`) da la dirección
  del contrato y `baseDeLaVistaPrevia(clienta, molde)` (`vistaPrevia/direccion.ts`) da dónde se abre la vista previa. Los
  ajustes del contrato, el botón «Vista previa», la vista al costado y `abrir-vista-previa` las usan: no hay otro camino que
  decida una dirección. La variable `DOMINIO_DE_SITIOS` se lee en cada llamada (como `URL_BASE_DE_VISTA_PREVIA`), así los
  tests la cambian sin recargar nada.
- **El dominio propio gana, y uno que no sirve no deja al sitio sin dirección.** Un genérico con dominio propio usa
  `urlDelSitioDe(dominio)`; si ese dominio no forma una `https://` válida (por ejemplo una `http://`), el genérico cae en su
  subdominio, que sí es suyo, y un sitio a medida sigue con `null` (lo de hoy). **Por qué:** la dirección del contrato es la base
  de los metadatos del sitio; un genérico siempre vive en su subdominio, un a medida no.
- **`DOMINIO_DE_SITIOS` tiene que ser un nombre de host:** etiquetas de letras, números y guiones (sin guion en las puntas)
  separadas por puntos, de hasta 253 caracteres, sin protocolo, puerto, camino, usuario ni espacios. Se escribe en minúsculas
  y sin espacios en las puntas. Cualquier otra cosa se ignora y el genérico sin dominio propio queda sin dirección.
- **El slug entra en una dirección solo si es una etiqueta de dominio** (la forma de D62), tanto en el subdominio como en el
  `{slug}` de la base de los genéricos. **Por qué:** el slug guardado es dato de la base; un valor guardado de otra forma no
  puede armar un host (`ana@otro`, `ana/../x`).
- **`URL_BASE_DE_VISTA_PREVIA_GENERICOS`** (DP12) lleva `{slug}`; sin él se ignora, con un aviso que dice cuál variable y no
  repite su valor. Se reemplaza antes de validar y para `http://` valen `localhost`, `127.0.0.1` y `<algo>.localhost`. La de los
  sitios a medida no cambió (solo `localhost` y `127.0.0.1`). Cada variable es solo de su plan: ni la de genéricos toca a
  Sabrina, ni `URL_BASE_DE_VISTA_PREVIA` ni el dominio de sitios tocan a un genérico.
- **El molde sale de la base en los tres caminos.** `abrirVistaPrevia` usa el del sitio que ya leía; `direccionDeLaVistaEnVivo`
  suma `molde` al `select` del sitio que ya leía con el acceso de la persona; `direccionDeLaVistaPrevia` (el botón) lee el
  sitio guardado y además exige que sea del cliente del documento. Nunca `doc["molde"]` (D49): dos tests mandan un `molde`
  ajeno en los dos sentidos.
- **El menú y el resumen del cliente quedan como están.** `menu.ts` y `ResumenDeLaClienta.tsx` reciben el cliente con su
  dominio pero no el molde del sitio, y traerlo sumaría una lectura a cada pantalla del panel. Un genérico sin dominio propio
  no muestra el enlace «Ver sitio» hasta el proyecto 8, como dice el plan.
- **Sabrina no cambia:** su dirección sale del mismo `urlDelSitioDe` de siempre, y el contenido de referencia, el endpoint y
  la suite de su sitio dan lo mismo. La tarea no toca `packages/secciones`, `packages/cms-client` ni el sitio de Sabrina, así
  que no corrió la comparación de capturas contra `e0a53ed`: el contrato que le llega es idéntico (`toEqual(contenidoDeSabrina)`).

**Por qué:** son los detalles que el plan dejaba abiertos al escribir las dos funciones. [Propuesta, decidida por el implementador]

## D62: La forma de etiqueta DNS del slug, ya activa (2026-12-19) [A confirmar por Fabricio]

Implementa D52 y DP17. `clientas.slug` rechaza todo valor que no cumpla `^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$`, con el
mensaje `Usá solo minúsculas sin tildes, números y guiones, hasta 63 caracteres y sin guion al principio ni al final: es la
dirección del sitio.`

- **La forma se juzga primero y sobre el valor tal cual, sin recortar ni pasar a minúsculas.** El chequeo de reservados corre
  después, sobre un valor que ya es ASCII en minúsculas. Con eso se cierra lo que dejó la revisión de la tarea 5: `esSlugReservado`
  solo pasaba a minúsculas, y `" www"`, `"www "`, `"www."`, `"ｗｗｗ"` (ancho completo) y `"аpi"` (con una «а» cirílica) entraban.
  Ahora los rechaza la forma, con el mensaje de arriba y no con el de «reservado». Un test pone cada uno, además de `"ａｐｉ"` y
  `"www​"`. `esSlugReservado` (en `packages/cms-client`) no se tocó: sigue siendo válido para quien lo llame con un valor
  ya validado.
- **Un reservado en mayúsculas ya no dice «reservado», dice «forma»** (`WWW` no es un subdominio válido). El test viejo de
  `reglas-de-marca-personal.test.ts` que esperaba el mensaje de reservado para `WWW` y `Panel` pasó a mirar solo las minúsculas, y
  las mayúsculas se prueban en `slug-del-cliente.test.ts`.
- **Los slugs que ya existen cumplen** (paso 4 de la tarea): sobre una copia de `axs_cms` hecha con `pg_dump` (`axs_verif_slugs`)
  y sobre una base con la carga inicial (`axs_verif_slugs_carga`), la consulta de forma da 0 filas y ninguno es reservado. El
  único cliente es `sabrina`. Las dos bases se borraron. **Riesgo que queda:** Payload valida todos los campos en cada
  actualización, así que un cliente con un slug guardado que no cumpla (hoy ninguno) no podría ni cambiar su nombre hasta
  arreglarle el slug.

**Por qué:** hasta ahora el slug solo era un fragmento de ruta de la API; como subdominio, mayúsculas, un punto o un guion bajo
darían una dirección que no resuelve o que otro cliente podría ocupar. **A confirmar por Fabricio:** que la forma sea esta (63
caracteres, sin guion en las puntas, sin mayúsculas) y que un slug que ya no cumpla bloquee la edición del cliente en vez de
dejarse pasar.

## D63: La ronda de arreglos 1 de la tarea 7: «Ver sitio» de un genérico sin dominio propio (2026-12-19)

Corrige la razón de D61 (punto «El menú y el resumen del cliente quedan como están»), que era falsa. El menú y el resumen sí tienen el
molde a mano: el resumen ya leía el sitio entero (`sitioDeLaClienta`, que trae `molde`) y el menú ya hacía una lectura del sitio con
`select: { id: true }`; sumarle `molde: true` no agrega ninguna lectura. Dejarlos como estaban hacía que un genérico sin dominio propio
tuviera `urlDelSitio` en el contrato y vista previa, pero ningún «Ver sitio» en el panel.

- **Una función para el panel:** `direccionDelSitioParaElPanel(clienta, molde | null)` (`armarContenido.ts`). Con dominio propio, lo de
  siempre (`direccionPublicaDelSitio`, que no cambia: sigue mostrando un dominio tal como lo escribió Axs); sin dominio y con molde, la
  dirección de `urlDelSitioDeLaClienta`, que solo da algo a un genérico; sin molde o sin slug, lo de antes. **Por qué:** así el panel
  no se vuelve más estricto con un dominio que hoy muestra (el contrato y la vista previa sí exigen `https://`).
- **Resumen:** `ResumenDeLaClienta.clienta` suma `slug` y `SitioDelResumen` suma `molde`; la vista usa la función de arriba.
- **Menú:** `idDelSitioDeLaClienta` pasa a `idYMoldeDelSitioDeLaClienta` y lee `select: { id: true, molde: true }`. Quien no tiene
  `sitio.ver` no lee el sitio, no hay molde y el enlace queda como hoy (solo el dominio propio); un test lo fija.
- **Los tests ya no dependen del entorno de quien los corre:** `tests/soporte/preparacionArchivo.ts` deja en blanco `DOMINIO_DE_SITIOS` y
  `URL_BASE_DE_VISTA_PREVIA_GENERICOS` antes de cada archivo; los tests que las necesitan las ponen con `vi.stubEnv`.
- **La barrera de `direccionDeLaVistaPrevia`** (el sitio guardado tiene que ser del cliente del documento) tiene su test: un documento del
  cliente propio con el `id` de un sitio de otro cliente no da botón.
- **Las variables nuevas se documentan** en el README de este expediente (`Despliegue: variables de entorno del CMS`) y la de
  desarrollo figura de ejemplo en `compose.local.yaml`.

**Por qué:** es lo que pidió la revisión de la tarea 7 (`task-7-review.md`). [Decidido por el coordinador]

## D64: Lo que la tarea 8 resolvió al construir la aplicación genérica y el muestrario (2026-12-19)

- **Rutas de Next 16.4.6, confirmadas en su documentación (Context7) y en el build** (DP14): `global-not-found.tsx` con
  `experimental.globalNotFound` es el 404 de una aplicación con un layout raíz por grupo de rutas y tiene que traer su `<html>`;
  el layout raíz vive en `app/(sitio)/s/[slug]/layout.tsx` sin ninguno más arriba; `robots.txt/route.ts` y `sitemap.xml/route.ts`
  son rutas comunes (la documentación lo muestra con `app/rss.xml/route.ts`). **Lo que no estaba en el plan:** el build trataba de
  construir las dos rutas con un slug de relleno (`/s/-/sitemap.xml`) y le pedía el sitio al CMS; llevan
  `export const dynamic = "force-dynamic"`. Lo que traen del CMS igual queda en caché 60 segundos por slug (`obtenerSitio`).
- **El proxy manda lo que no es de ningún sitio a `/_sin-sitio`:** una carpeta que empieza con `_` es privada en `app/`, así que ese
  camino nunca puede llegar a una página y responde el 404 de `global-not-found.tsx`. El `matcher` deja afuera `/_next/`,
  `/muestrario/foto-` y también `/muestrario/perfumes/`, la carpeta de las fotos de los productos de muestra del 4b, que es lo otro
  que hay en `public/`.
- **El host se juzga como el slug:** `resolverSlug` además exige que el subdominio sea una etiqueta de dominio (la forma de D52), porque
  el slug viaja a la dirección del CMS. `esSlugDeSubdominio` se mudó de `apps/cms/src/secciones/contrato/subdominio.ts` a
  `packages/cms-client/src/catalogo/reservados.ts` (por `@axs/cms-client/claves`, sin Zod), y el CMS la reexporta: una sola regla.
- **La paleta del muestrario la pone la página:** un layout no recibe los parámetros de la consulta, así que el del muestrario dibuja
  `<html>` con la tipografía del molde y la página pone las variables de la paleta en `:root` con un `<style href precedence>` que React
  sube al `<head>`. Hoy el único molde genérico es el de marca personal; cuando haya otro, el muestrario sumará el parámetro del molde.
- **`jsonParaUnScript`** (DP15) se exporta por una entrada propia, `@axs/secciones/json-para-un-script`, sin React, y el test de rutas
  livianas del paquete la vigila. Sabrina la usa y su HTML no cambia (su test de D109 sigue igual). `metadatosDe` y `viewportDe` se
  copian a la aplicación como el resto de lo que es de cada sitio (D50); los datos estructurados de un genérico son de una `Person`.
- **Un solo `enFormaDePayload`** (H10): vive en `apps/cms/src/secciones/formaDePayload.ts`, no en `seed/`, porque la plantilla corre en
  un hook de la colección. Es asíncrona y recibe cómo subir cada foto y cada video (`subirArchivosA`, de `seed/contenidoDeSabrina.ts`,
  con `asegurarMedio` y la carpeta de las fotos como parámetro); sin eso, un archivo es un error (la plantilla no trae ninguno). Por eso
  `datosDeLaPlantilla` y el hook pasaron a asíncronos. Las copias que tienen los tests (`tests/soporte/formaDePayload.ts`,
  `documentoDeSabrina.ts`) quedan como están: arman documentos sin la base.
- **El sitio de muestra lleva su generación** (revisión de la tarea 6, M4): `generacion` con el nombre de Rocío y su marca, así la
  regla del texto de ejemplo también lo mira y la carga misma falla si un texto de la plantilla se cuela en `contenidoDeRocio`.
  Al encenderla falló: la plantilla repetía once textos del sitio de muestra (el título y los pasos de «Cómo trabajo», el primer
  testimonio, dos marcas y el WhatsApp). Se cambiaron los de Rocío, que según el diseño (sección 13) se escriben a mano y no son la
  plantilla, y su WhatsApp pasó a `5493704000001`, otro número de ejemplo. [A confirmar por Fabricio]
- **Los lugares del cliente de muestra** salen de `LUGARES_INICIALES.marcaPersonal` (D51), no del parámetro guardado: si alguien baja
  el parámetro en el panel, la carga deja de publicar el sitio de muestra, como cualquier otro.
- **El sitio en blanco** se crea sin secciones y lo llena el hook de la plantilla, como cuando Axs crea un sitio; al repetir la carga se
  vuelve a la plantilla con un borrador nuevo. Nunca se publica.
- **Las fotos del muestrario** son PNG de 800 x 1000 (4:5) de unos 4,5 KB, degradés de una fila por color. Se suma la carpeta vacía
  `sites/genericos/public/muestrario/perfumes/` y `fotoDeProducto(slug, respaldo)` en `seed/muestra.ts`: la muestra de perfumes del 4b
  toma `<slug>.webp` si Fabricio ya la dejó ahí y, si no, la foto de prueba.
- **La cabecera, el pie y el botón flotante genéricos** (`packages/secciones/src/basicos/`) usan solo tokens del catálogo. El botón
  flotante va sobre `--acento-texto` con `--texto-sobre-acento`, como el `principal` de `BotonDeAccion` (D94 del proyecto 3), y no sobre
  `--acento` como el de Sabrina. Su `aria-label` está escrito en el componente, como el de `AvisosDeVistaPrevia`: no se ve.
- **La copia de `LenisProvider`** salta a una sección con 1,5 rem de aire (el `scroll-margin-top` de `globals.css`) en lugar de medir
  la cabecera fija de Sabrina, que acá no existe.
- **El lockfile:** `pnpm install --offline` no pudo resolver sin red (faltaba la metadata de `@types/react` en el almacén). Una
  instalación con red reordenaba entradas ajenas, así que se descartó y se sumó a mano solo el importador nuevo, con las mismas
  versiones que resolvió; `pnpm install --frozen-lockfile --offline` pasa.
- **La imagen de Docker** no recibe `CMS_URL` al construir: la aplicación no construye ninguna página que le pida algo al CMS.

**Por qué:** es lo que hizo falta para cumplir la tarea 8 con el código de `ddf3ea0`, y lo que la documentación de Next y el build
mostraron distinto del plan. [Propuesta, salvo lo marcado]

## D65: El 404 de un slug sin sitio es el de la aplicación, no el de Next (2026-12-19)

Al probar a mano la tarea 8, `sabrina.localhost:3102` respondía 404 pero con la página de Next en inglés («This page could not be
found»): `global-not-found.tsx` solo se dibuja para lo que no llega a ninguna ruta, y un `notFound()` llamado desde un layout raíz
(el del sitio o el del muestrario) no tiene ningún `not-found.tsx` por encima. **Qué:** los layouts raíz ya no llaman a
`notFound()`. El del sitio, sin sitio que dibujar, pone un `<html>` neutro (la paleta `lapacho`, la tipografía del molde, sin
estilo de animación) y los metadatos del 404 (`METADATOS_DEL_404`, que no se indexan); la página llama a `notFound()` y lo dibuja
`app/(sitio)/s/[slug]/not-found.tsx`. El del muestrario siempre dibuja su `<html>` y lo decide la página, con su `not-found.tsx`. Los
tres 404 usan `components/PaginaNoEncontrada.tsx`, que trae su propia paleta. El estado sigue siendo 404. **Lo que se sabe y no se
cambia:** en ese caso Next manda el 404 dentro de los datos de la página y el navegador lo dibuja; sin JavaScript el cuerpo queda
vacío (el estado 404 es lo que leen los buscadores). **Por qué:** el diseño (sección 10) pide una página neutra con «No encontramos
este sitio.» y no la de Next, que viene en inglés. [Propuesta]

**La verificación del CMS lleva `PAYLOAD_SERVER_URL`.** Payload arma la dirección de cada archivo con `serverURL`, que sin la
variable vale `http://localhost:3001`: con el CMS de verificación en 3101, las fotos del contrato apuntaban al CMS local de Fabricio
y el navegador de las capturas las pidió ahí (solo lecturas). Desde esta tarea, el `next start` del CMS de verificación lleva
`PAYLOAD_SERVER_URL=http://localhost:3101` en la misma línea, como `CMS_URL` en los sitios.

## D66: Lo que la tarea 11 resolvió al dibujar la silueta (2026-12-19)

**Qué:**
- **`ImagenOSilueta` decide tres casos.** `medio: null` dibuja la silueta; un medio con archivo, la foto; un medio con la dirección
  vacía (un archivo que cambió de dueño o ya no existe, D74 del proyecto 3), **nada**. La sección que dibuja una figura alrededor
  se la saca con `hayArchivo`, como hacía antes (`sobreMi` no cambia en ese caso). Razón: el diseño (sección 6) dice que la silueta
  no llega al público ni por ese camino; una silueta en lo publicado por un archivo perdido sería justo ese defecto.
- **La foto se dibuja en línea y a su ancho, sin recorte.** Es el `<img>` de antes (`width: 100%; height: auto`), así el sitio de
  Sabrina, que usa esta misma sección con una foto recortada sobre un degradé, se ve píxel por píxel igual. Quien necesite la foto en
  bloque o recortada a su forma (la galería y la tira de las tareas 12 y 15) la envuelve o suma una opción en ese momento. Lleva
  `loading="lazy"` y `decoding="async"`; con `prioridad`, `loading="eager"` y `fetchPriority="high"` (React suma el `<link rel="preload">`).
- **La silueta es una caja sola, sin sombra.** `--superficie` con un velo de `--acento-suave` al 55 % (`color-mix` de dos
  variables, escrito en una línea y sin `white` ni `black`: minors M2 y M3 de la tarea 0), un borde de un píxel `--borde-tenue`, el
  radio `--radio-lg` (con el respaldo de 20 px que exige `tokensDelSitio`) y un ícono de trazo fino `--acento-texto` al 50 % de
  opacidad. El ícono se mide contra el ancho de la silueta (`container-type: inline-size` y `cqw`, entre 32 y 72 px): sirve igual en
  una portada entera y en la miniatura de una tira. Sin sombra: un borde con una sombra ancha es el patrón «tarjeta fantasma» de las
  reglas anti-IA, y un lugar que espera su foto tiene que quedar más quieto que la foto.
- **«Sobre mí» no pone la silueta dentro de su marco.** El marco (degradé, aro y sombra) es de la foto recortada que se para sobre
  él; con la silueta adentro se leía como una tarjeta dentro de otra, con una tira de 18 px arriba. Sin foto (`null`), la figura es la
  silueta sola, con la misma proporción 4:5 y el mismo lugar en la página. La figura con foto no cambió.
- **`--acento-suave` ya lo pide un básico** (la silueta). El test `tokensDelSitio` que esperaba `acentoSuave` y `sombraCard` sin
  usar espera ahora solo `sombraCard` (no la pido: minor M6 de la tarea 0).
- **El test «solo basicos/ dibuja una silueta»** tiene dos mitades: ningún archivo fuera de `basicos/` nombra `Silueta` y la lista de
  archivos que dibujan `<ImagenOSilueta>` es exactamente la de las secciones con foto (hoy, `sobreMi/FotoAlCostado.tsx`). Cada tarea
  de sección con foto (12, 13, 15) suma su archivo a esa lista.

**Capturas:** con `sinFotos` y `muestra` de «Sobre mí» en `lapacho`, a 1440 y 390. Hoy el molde solo tiene la paleta `lapacho`
(la tarea 10 trae las otras tres), así que el muestrario no puede pedir `banado`, `laguna` ni `noche`. La silueta sobre una paleta
oscura se revisó con una página del muestrario a la que se le pisaron las variables con los valores de partida de `noche` del diseño
(captura `...oscura-simulada...`): es una simulación, no la paleta real. La tarea 10 tiene que volver a mirar la silueta con las cuatro.

**Por qué:** es lo que hizo falta para que la vista previa y la vista al costado dibujen una sección sin foto (D92 del proyecto 3) sin
cambiar nada de lo publicado. [Propuesta]

## D67: La foto de `ImagenOSilueta` sale como siempre, salvo que la sección pida otra cosa (2026-12-19)

La revisión de la tarea 11 encontró que D66 decía «no mueve a Sabrina» pero la foto salía con `loading="lazy"`, `decoding="async"` y `sizes`: sin
`width` ni `height` (el contrato solo trae `url`), una foto perezosa se pide después del layout y empuja lo que viene abajo, y la comparación de capturas
no lo ve porque `capturar.mjs` espera las fotos. **Qué:** `ImagenOSilueta` ya no emite `loading`, `decoding` ni `sizes` por su cuenta. La foto sale con
`src`, `alt` y su ancho, igual que antes. `prioridad` pide `loading="eager"` y `fetchPriority="high"`; `carga` (`"lazy"` o `"eager"`) la elige la sección que lo
necesite. La prop `tamanos` se quitó: `sizes` sin `srcset` no hace nada. Un test compara el `<img>` de «Sobre mí» de Sabrina con el de antes. **Para la
tarea 12:** la portada pasa `prioridad`, y la galería decide si usa `carga="lazy"`. Corrige lo que D66 dice de `loading` y `decoding`. [Propuesta]

## D68: Lo que la tarea 12 resolvió al dibujar la portada y la galería (2026-12-19)

**Qué:**
- **El molde lista la portada (obligatoria y primera) y la galería**, con sus dos variantes cada una. La plantilla abre con la
  portada visible y suma la galería oculta: hasta la tarea 14 nacen cuatro visibles (portada, sobre mí, testimonios y
  contacto). El botón secundario de la portada lleva a «Sobre mí» en la plantilla y en `contenidoDeRocio` (D51; la tarea 14 lo
  pasa a las propuestas). En la plantilla, el copete, el título, la bajada y las leyendas de la galería son a reemplazar; los
  textos de los botones («Escribime», «Conocé mi trabajo») quedan aceptables, como los de la cabecera. [Decidido por Axs el
  2026-12-19, a confirmar por Fabricio] Razón: el copete y la bajada dicen qué hace el cliente y dónde, igual que un título.
- **Rocío muestra las nueve secciones** (portada, sobre mí, galería y las seis de antes, sin juntar tres de una familia); la
  carga le sube a su cliente los lugares adicionales a 4 sola, por la cuenta de D51. `seed/muestra.ts` no cambió: arma el
  sitio de `contenidoDeRocio`.
- **`ImagenOSilueta` suma `recorte` y `tono`** (D67 lo dejó para esta tarea). Con `recorte`, la caja es de la sección (su
  proporción o su lugar en la grilla, y su radio): la foto la llena con `object-fit: cover` y la silueta también, con
  `border-radius: inherit` y sin imponer su forma. `tono` elige el relleno de la silueta: el de siempre o la superficie sola,
  que alternan las galerías (diseño 8.2). Sin pedir nada, la foto y la silueta salen como antes: el `<img>` de Sabrina no cambia
  (su test sigue igual y la comparación da «Pasa»).
- **La portada pide su foto ya (`prioridad`) y la galería la pide tarde (`carga="lazy"`).** La galería puede: su caja tiene el
  tamaño antes de que llegue la foto, así que no mueve lo que viene abajo (lo que D67 temía de una foto perezosa sin `width` ni
  `height`).
- **`Reveal` suma `desplazamiento`, `escala` y `duracion`**, con los valores de antes por omisión (26 px, sin escala, 0,8 s): las
  secciones nuevas suben 14 px en 0,7 s (diseño 8, de 12 a 16 px) y la foto de la portada entra de 1,02 a 1 sin subir. Sabrina
  no los pasa y su entrada es la misma.
- **`retratoAlCostado`:** el texto en 7/12 y la foto 4:5 en 5/12, con un ancho que sale del alto de la pantalla
  (`(100svh - 190px) * 0,8`): la portada entera entra en la primera pantalla. En el celular, la foto arriba, 4:5 y nunca más
  alta que el 56 % de la pantalla. **`fotoCompleta`:** la foto de borde a borde, 16:9 sin pasar del 66 % del alto (el título
  entra en la primera pantalla a 1440 x 900), y el texto debajo en 1,5 a 1 (el título a la izquierda). Sin foto por un archivo
  perdido, las dos quedan de texto, sin hueco. El título cambia de tamaño con su largo (hasta 24 caracteres, hasta 88 px; hasta
  40, 68 px; más, 54 px): a 88 px, uno de 60 caracteres pasaría de tres líneas. [Propuesta]
- **El mosaico se arma en `galeria/arreglo.ts`**: tres columnas en escritorio y grupos de cinco (una grande de 2 x 2, dos chicas
  apiladas, una chica y una ancha), cada grupo espejado del anterior; lo que sobra tiene su arreglo para 1, 2, 3 o 4. El lugar
  va en línea (`grid-column` y `grid-row`); en el celular, dos columnas en orden, con la primera a lo ancho y la última también
  si queda sola, pisando el lugar con `!important`. **No usa variables CSS propias** (`var(--columna)`): el test de los tokens
  del sitio y el de las paletas toman cualquier `var(--x)` como un token. La caja de cada foto lleva `contain: size`: sin eso, el
  alto natural de la imagen agrandaba la fila (se vio en la primera captura). Con alguna leyenda, cada celda guarda dos líneas
  debajo de la foto, tenga leyenda o no, así los bordes de una fila quedan alineados.
- **La tira:** la pista y sus dos botones son el único componente de cliente (`PistaDeLaTira`); dónde está la pista lo dicen dos
  `IntersectionObserver` (la primera y la última foto), nunca el evento de scroll. Si las dos se ven enteras, no hay botones.
  Los botones van con `aria-hidden` y fuera del orden del teclado (así no se les escribe un nombre): con el teclado se recorre la
  pista, que es enfocable y lleva el título como nombre. En el celular no hay botones: se arrastra.
- **Los tests del CMS** suman la portada al contenido mínimo de marca personal (`contenidoMinimoDeMarcaPersonal(clienta)` pasa a
  ser asíncrona y sube su foto): todos los que lo usan corren el índice de las secciones en uno.

**Por qué:** es lo que pidieron el diseño (8.1 y 8.2) y D67, con lo que mostraron las capturas. [Propuesta, salvo lo marcado]

## D69: La ronda de arreglos 1 de la tarea 12: la portada arranca visible y entra entera en la primera pantalla (2026-12-19)

**Qué:**
- **La portada arranca visible.** El texto (copete, título, bajada y botones) va sin `Reveal`. La foto parte visible y solo se
  asienta con la escala, de 1,02 a 1. `Reveal` suma la prop opcional `opacidadInicial`, con 0 por omisión: Sabrina no la pasa y su
  entrada es la misma (la comparación da «Pasa»). Un test exige que el HTML del servidor de las dos portadas no lleve
  `opacity:0`. **Se aparta del diseño 8.1** («la foto entra con opacidad […]; el texto, escalonado»). Razón: con la opacidad en
  0, sin JavaScript no se veían ni el texto ni la foto, y la foto (el candidato a LCP) no se pintaba hasta que hidrataba la
  página. Es la regla de impeccable: una entrada mejora algo que ya se ve. [Decidido por Axs el 2026-12-19, a confirmar por
  Fabricio]
- **La portada entera, botones incluidos, entra en la primera pantalla** (diseño 8.1 y anti-IA §4), en las dos variantes, a
  1440 x 900 y a 390 x 844, con el contenido de muestra, el mínimo, el máximo y sin fotos.
  - Cómo: la portada ocupa el alto de la pantalla menos la cabecera (hasta 80 px) y un respiro de 24 px. El texto toma lo que
    necesita y la foto el resto, recortada, nunca más alta que 16:9 (`fotoCompleta`) o que 4:5 (en el celular) ni más baja que
    200 px. En escritorio, la foto de `retratoAlCostado` ya salía del alto de la pantalla y no cambió.
  - Medido en Chromium: el borde de abajo del último botón queda en 874 de 900 y en 810 de 844 en el peor caso. Con una
    bandera arriba de la cabecera, la portada se corre lo que mide la bandera.
- **El título no pasa de dos líneas:** el escalón de más de 40 caracteres baja a `clamp(25px,3vw,44px)`, y el de hasta 40, a un
  mínimo de 32 px. Medido: 60 caracteres en dos líneas a 43 px en escritorio y a 25 px a 390, en las dos variantes.
- **La tira no se mueve al hidratar:** los botones siempre ocupan su lugar; si todo entra, se esconden con `visibility: hidden`.
  El margen del encabezado ya no depende de eso.
- **La pista de la tira siempre es una región con nombre:** el título de la sección o, sin título, el nombre de la sección en el
  panel (`ETIQUETAS_DE_TIPO.galeria`, «Galería»), que es un texto del catálogo y no del componente.

**Por qué:** la revisión de la tarea 12 (I1, I2, M2, M5 y M6). [Propuesta, salvo lo marcado]

## D70: La vista previa en una pestaña de la aplicación genérica es una copia de la de Sabrina, con el slug del host (2026-12-19)

**Qué:** `lib/vistaPrevia.ts`, `lib/contenido.ts` (`contenidoParaMostrar(slug)`), los handlers de `/vista-previa` y
`/vista-previa/cerrar`, la página «no disponible» y `PaginaConAvisos` se copian de Sabrina (DP16, D50), cada uno con un comentario
que dice de dónde. Las rutas internas son `app/(vista-previa)/s/[slug]/vista-previa/...` (un layout raíz propio, D108 del proyecto
3: fuentes de marca personal y paleta `lapacho`, sin pedirle nada al CMS) y el proxy reescribe `/vista-previa` al slug del host.
Toda redirección va a `/`, `/vista-previa/cerrar` o `/vista-previa/no-disponible`, nunca a `/s/<slug>/...`. La cookie `vista-previa`
no lleva `Domain`. `PaginaConAvisos` no baja la franja con `paddingTop`: la cabecera genérica va en el flujo. Los textos de la
página vencida son los de `TEXTOS_DE_LA_APLICACION` (DP13).

**Dos cosas que Sabrina no necesita:**
- `/vista-previa` solo enciende el modo borrador si el sitio que el CMS devuelve es de un molde genérico (`sitioGenericoConToken`):
  un token de Sabrina, que el CMS acepta para `sabrina`, no abre nada en `sabrina.<dominio>`.
- `robots.txt` y el mapa del sitio leen siempre lo publicado (`sitioGenericoPublicado`), aunque el navegador tenga el modo borrador:
  no deben cambiar por una vista previa abierta ni mandar a cerrarla.

**Consecuencia conocida:** como Sabrina, todo pedido llama a `draftMode()`, así que las páginas de un sitio se arman al pedirse
(lo que trae el CMS sigue con la caché de 60 segundos por slug). **Por qué:** foco 2 del plan: un host nunca ve el borrador de otro.
[Propuesta]

## D71: Quién puede enmarcar la vista previa y qué se guarda de ella (2026-12-19)

**Qué:** el proxy pone `Content-Security-Policy: frame-ancestors 'none'`, `X-Frame-Options: DENY`, `Cache-Control: private, no-store` y
`Referrer-Policy: no-referrer` a todo pedido de un host con sitio que empiece con `/vista-previa` (también `/vista-previa/cerrar`) o
que traiga la cookie `vista-previa` o `__prerender_bypass` (la portada con el borrador). Se decide en el proxy y no en
`next.config.ts` porque `headers()` se calcula al construir. La vista al costado del editor (tarea 9b) será la excepción: solo la
enmarca el panel. Comprobado con el servidor real: la respuesta de `/vista-previa?token=` y la de `/` con el borrador llevan los
cuatro; la portada pública no. **Por qué:** la vista previa muestra un borrador y su dirección lleva el token. [Propuesta]

## D72: El token no se escribe en el registro de pedidos (2026-12-19)

**Qué:** `next.config.ts` ignora `/^\/vista-previa(?:[/?#]|$)/` en `logging.incomingRequests`. Comprobado con `next dev`:
`/vista-previa?token=...` no aparece en la terminal y el resto de los pedidos sí. `next start` no registra pedidos. **Lo que no se
puede cerrar desde la aplicación:** el proxy inverso del despliegue (Caddy, Traefik, nginx) y cualquier registro de acceso del
servidor ven la dirección con el token; hay que configurarlos para que no escriban el query string de `/vista-previa` (el token vive
10 minutos y el CMS lo vuelve a juzgar en cada uso, pero conviene no dejarlo). Queda para el proyecto de despliegue. [A confirmar
por Fabricio]

## D73: El optimizador de imágenes de la aplicación genérica queda apagado (2026-12-19)

**Qué:** `images.unoptimized: true` (con su test) en lugar de `localPatterns`. Ningún componente usa `next/image`, las fotos del CMS
llegan con su dirección completa y las del muestrario se sirven tal cual, así que `/_next/image` no hace falta y, encendido,
respondía en todos los hosts (tarea 8, revisión, hallazgo 7). Con el apagado, `/_next/image` da 404. **Por qué:** antes de servir
borradores no debe quedar un camino que pida imágenes de cualquier lado desde el host de un cliente. [Propuesta]

## D74: La vista al costado del editor de la aplicación genérica es una copia de la de Sabrina, con el slug del host (2026-12-19)

**Qué:** `lib/vistaEnVivo.ts`, `POST /vista-previa/en-vivo/contenido`, `GET /vista-previa/en-vivo` y `VistaEnVivoGenerica` se copian de Sabrina
(DP16, D50), cada uno con un comentario que dice de dónde. Viven bajo el layout raíz de la vista previa (D70), que no le pide nada al CMS.
Lo que difiere de Sabrina:
- **El slug sale de la ruta interna** (el host, por el proxy) y de nada del cuerpo: la ruta de contenido llama `armarVistaEnVivo(slug, ...)`
  con el de `params`; un `slug`, un `clienta` o un `molde` dentro del mensaje viajan como datos y el CMS los reasigna a lo guardado
  (16b.3 y 16b.4 del proyecto 3; test del CMS con un sitio de marca personal).
- **La página usa `sitioGenericoConToken`** (D70): un token que el CMS acepta para `sabrina` no dibuja nada en `sabrina.<dominio>`. Un 401
  y también un 404 (el subdominio de nadie) dan `notFound()`; cualquier otro error del CMS no se disfraza.
- **`VistaDelBorrador` trae además las fuentes del molde del borrador** (`TIPOGRAFIAS[molde].clases` como clases del contenedor) y vuelve a
  pedir `font-family: var(--fuente-texto)`: el `<body>` ya tomó la de la paleta y el molde de la vista previa (marca personal), y una
  propiedad heredada no se recalcula en los hijos. Con un sitio de perfumes, sin eso el texto del marco saldría con la fuente de marca
  personal. Un molde que la aplicación no dibuja o una paleta sin valores lanza: `VistaEnVivo` deja lo último que dibujó bien.
- `lib/vistaPrevia.ts` sigue exportando `COOKIE_DE_VISTA_PREVIA` (ver D77).

**Por qué:** es lo que pide el brief de la tarea 9b; el editor abre la vista al costado por defecto (D97 del proyecto 3) y, sin esto, el
marco daría 404. [Propuesta]

## D75: El proxy deja que el panel, y solo el panel, enmarque `/vista-previa/en-vivo` (2026-12-19)

**Qué:** en la ruta pública exacta `/vista-previa/en-vivo` (antes de reescribir al slug) el proxy pone `Content-Security-Policy:
frame-ancestors <origenDelPanel()>`, `Cache-Control: private, no-store` y `Referrer-Policy: no-referrer`, **sin** `X-Frame-Options`
(`DENY` le ganaría a `frame-ancestors` en los navegadores que lo respetan y el panel tampoco podría enmarcarla). Sin un panel que valga
(`URL_DEL_PANEL` ausente, `*`, `http://` fuera de localhost, con usuario) pone los cuatro de D71: nadie la enmarca. Es una comparación
exacta: `/vista-previa/en-vivo/contenido` (la ruta que llama la página, que no es una página), `/vista-previa/en-vivo/` y cualquier
otra de `/vista-previa` siguen en `frame-ancestors 'none'` y `DENY`, también cuando el pedido trae las cookies de otra vista previa abierta.
`URL_DEL_PANEL` se lee en cada pedido, no al arrancar, como en Sabrina. **Por qué:** foco 6 del plan. [Propuesta]

## D76: `origenDelPanel` vive en el paquete, por una entrada liviana propia (2026-12-19)

**Qué:** `packages/secciones/src/vistaPrevia/panel.ts` (`origenDelPanel` y `VARIABLE_DEL_PANEL`), exportado como
`@axs/secciones/panel` y **no** reexportado por `@axs/secciones/vista-previa` (que trae `VistaEnVivo`, de cliente): el `proxy.ts` de cada
sitio lo importa sin traer React (DP15, D49). `sites/influencers/sabrina/lib/panel.ts` lo reexporta y lo que hace no cambia; sus
casos de prueba se mudaron a `packages/secciones/tests/panel.test.ts` y `clienteLiviano.test.ts` del paquete vigila que la entrada
no alcance nada más (ni `VistaEnVivo` ni los mensajes ni React). [Propuesta]

## D77: El nombre de las cookies de la vista previa está en un solo lugar (2026-12-19)

**Qué:** `lib/cookiesDeLaVistaPrevia.ts` (sin imports, así el proxy lo trae sin `next/headers`) define `COOKIE_DE_VISTA_PREVIA`
(`vista-previa`) y `COOKIE_DEL_MODO_BORRADOR` (`__prerender_bypass`, la que pone Next). `lib/vistaPrevia.ts` la reexporta, el proxy la
importa, y un test falla si cualquier otro archivo de `app/`, `lib/`, `components/` o el proxy escribe uno de los dos nombres entre
comillas. **Por qué:** pendiente M2 de la revisión de la tarea 9: cambiar el nombre en un solo lugar dejaba la portada con el borrador
cubierta solo por `__prerender_bypass` sin que ningún test lo notara. [Propuesta]

## D78: `/vista-previa` registra lo que no pudo preguntar, sin el token ni datos del cliente (2026-12-19)

**Qué:** cuando la pregunta al CMS por el token falla por algo que no es esperable (el CMS caído, un 500, un contrato que ya no se
cumple), el handler escribe `[vista previa] no se pudo preguntarle al CMS por el token: <tipo> [estado]` y sigue llevando a la
página de «venció». Solo el tipo del error y, si es del CMS, su estado: nunca el mensaje (puede traer lo que el cliente escribió) ni el
token. Un 401 (el token no vale), un 404 (el subdominio de nadie) y un sitio a medida son lo esperable y no se registran. **Por qué:**
pendiente M8 de la revisión de la tarea 9: «la vista previa venció» tapaba cualquier defecto. Sabrina tiene lo mismo y no cambia.
[Propuesta]

## D79: Un archivo ajeno en la vista al costado se avisa con lo que diría el rechazo al publicar (2026-12-19)

**Qué:** `poblarArchivosDeLaClienta` deja en `null` el archivo que no existe, no es del cliente del sitio o la persona no puede leer, y
nombra su ruta. Antes, esa ruta pasaba por la regla de la foto («Falta la foto en «Galería».», porque la vio vacía) además de un aviso
propio; al publicar, en cambio, ese id lo rechaza la regla de los archivos con `Ese archivo no es del cliente de este sitio.`
(pendiente M5 de la revisión de la tarea 5). Ahora `avisosDeVistaPrevia` recibe esas rutas (sexto parámetro): para cada una avisa
`Ese archivo no es del cliente de este sitio.` y, si se sabe, ` Está en «<lugar>».`, y ni la regla de la foto ni el aviso del campo
obligatorio vuelven a avisar ese campo. El texto sale de `MENSAJE_DEL_ARCHIVO_AJENO` (`reglas/referencias.ts`), que usa también el
hook del rechazo: no pueden diferir. Vale se vea la sección o no (publicar lo rechaza igual). Si el contexto de las reglas no se
puede calcular, estos avisos salen igual (antes no dependían de eso). Uno que no existe y uno ajeno siguen sin distinguirse.
**Reemplaza** el texto `Un archivo de «<lugar>» no es de este cliente y no se muestra.` del proyecto 3. **A confirmar por Fabricio**,
porque cambia un mensaje ya escrito: la alternativa era dejar ese texto y solo dejar de avisar «Falta la foto» (cuesta «no se
muestra», que ya se ve); pero el pedido fue que coincida con lo que diría la regla de publicación. [Propuesta]

## D80: Una guardia para el host: `X-Forwarded-Host` no elige el sitio (2026-12-19)

**Qué:** un test del proxy fija que el sitio es el del `Host` aunque lleguen `X-Forwarded-Host`, `Forwarded`, `X-Original-Host` o
`X-Forwarded-Server` con otro, y que uno reenviado tampoco le da sitio a un host que no lo tiene. No hay código nuevo: hoy el proxy
lee solo `host`. **Por qué:** pendiente M1 de la revisión de la tarea 9 (y de la 8): si alguien lo cambiara para el proxy inverso del
despliegue, ningún test fallaría y un cliente podría pedir el sitio de otro con un encabezado. [Propuesta]

## D81: La vista al costado vuelve lista la lista vacía que el formulario manda como `0` (2026-12-19)

**Qué:** probando a mano el editor de Rocío se vio que cada grupo de ajustes salía con «Hay algo sin completar en «…»: se muestra con
valores de reemplazo» (12 avisos). El formulario de Payload manda una lista vacía como el número `0` (la cantidad de filas), no como
`[]`: `pie.enlaces: 0` hacía fallar `armarContenidoDeSitio` con un `TypeError` (`pie.enlaces.map`) y con él los once grupos. Pasa con
cualquier lista vacía, también en Sabrina; con un sitio genérico recién creado se ve siempre, porque nace sin redes. Nuevo
`listasVaciasComoListas(datos, campos, bloques)` (`vistaPrevia/enVivo.ts`): cada campo que la configuración de `sitios` declara `array` o
`blocks` y que llega como número pasa a `[]`, sobre una copia, antes de aplicar la oferta del molde y de poblar los archivos. Los tests
no lo veían porque mandaban `[]`. **Por qué:** sin esto la vista al costado de todo sitio genérico muestra una franja de avisos falsos
arriba del sitio. [Propuesta]

## D82: Las paletas Bañado, Laguna y Noche, y lo que la tarea 10 cerró del detector de colores (2026-12-20)

- **Las tres paletas nuevas** (`packages/secciones/src/paletas/marcaPersonal.ts`) escriben la base del catálogo (24 valores) con
  `armarPaletaDelCatalogo`, como Lapacho. El fondo, el acento, el acento suave y el texto son los valores de partida del diseño
  (sección 5); el resto sale de la estructura de Lapacho llevada al tono de cada acento en OKLCH, con la misma claridad por token y
  un poco menos de croma, así las tres claras se diferencian por el color y no por el contraste. **Lapacho no cambia**: las capturas
  no pidieron tocarla, y así Rocío (el sitio de muestra) se ve igual.
- **Noche**, la oscura: superficie (`#1D2530`) un paso más clara que el fondo (`#151B24`), acento rosa claro (`#E9A3B8`) con
  `acentoTexto` un poco más claro (`#F0B6C7`) y `textoSobreAcento` oscuro (`#1A1219`, un tinta ciruela). El acento suave es un ciruela
  apagado (`#3A2A36`), no un rosa pálido: la silueta, el marco de la foto de «Sobre mí» y la selección quedan oscuros, sin un
  rectángulo claro en la página (pendiente de las tareas 11 y 12). Las sombras salen de `#06090E`: un tinta casi negro, no negro puro.
- **Contraste medido.** Los pares del test (`acentoTexto`, `textoSecundario` y `textoTenue` sobre el fondo y la superficie; `texto`
  sobre el fondo alterno; `textoSobreAcento` sobre el acento y sobre `acentoTexto`) dan de 5,69:1 (`textoTenue` sobre el fondo de
  Laguna) a 14,35:1. Además se midió todo texto (`texto`, `textoSecundario`, `textoTenue`, `acentoTexto`) sobre cada fondo de la
  paleta (también los tenidos, el destacado y el campo del formulario): el par más justo es `textoTenue` sobre
  `fondoTenidoIntenso`, el placeholder del formulario de contacto, con 5,05:1 en Lapacho, 4,99:1 en Bañado, 4,97:1 en Laguna y
  6,05:1 en Noche. Los nombres de la franja de marcas (texto grande, `textoTenue` al 75 %) dan de 3,22:1 a 4,22:1 (piden 3:1).
- **La silueta** (pendiente de la tarea 11): el velo (`--acento-suave` al 55 % sobre `--superficie`) da 1,13:1 contra la superficie
  en Bañado y Laguna, 1,14:1 en Lapacho y 1,08:1 en Noche; contra el fondo de la página, de 1,04:1 a 1,20:1. Se ve como un lugar
  más que como un objeto, con el borde de `--borde-tenue` y el ícono (de 2,29:1 a 3,24:1 sobre el velo). Es decorativa
  (`aria-hidden`) y solo sale en la vista previa, así que no se cambió; en las capturas `sinFotos` se distingue en las cuatro.
- **El test de la familia prohibida** mide en OKLCH contra `#F5F1EA`, `#FAF7F1` y `#EFEAE0` (tono de 82° a 85°, croma de 0,009 a
  0,014): un fondo es vecino si está a 30° de tono o menos y a 0,03 de croma o menos de uno de ellos, con claridad desde 0,84 y croma
  desde 0,003 (un gris sin tinte o el blanco no tienen tono). Mira el fondo, el alterno, la superficie y los tres tenidos de cada
  paleta clara de un molde genérico. Azahar (124°) queda afuera por 39° y Bañado (138°), por 53°.
- **El test de contraste de los genéricos** recorre las paletas de `CLAVES_DE_MOLDE_GENERICO` (las de Sabrina no entran, D95 del
  proyecto 3) y exige además que estén las cuatro de marca personal, para no pasar vacío. Azahar, del molde de perfumes, ya entra
  (es la base de la tarea 7 del molde de perfumerías).
- **El detector de colores** (`tests/soporte/guardias.ts`, pendiente M2 y M3 de la revisión de la tarea 0) busca en el código entero,
  no línea por línea: un `color-mix(` partido en varias líneas se ve, en la línea donde empieza. Y `white` y `black` cuentan también
  como valor de una declaración de CSS (`color: white;`), dentro de un degradé o un `drop-shadow(`, y en un borde o una sombra
  (`1px solid white`, `0 0 0 1px black`, `black 0 1px 2px`). Siguen sin contar `whiteSpace`, `text-white` y una frase con «white».
  Los cuatro detectores (el paquete, la aplicación genérica, Sabrina y Casa Benítez) pasan sin cambios en el código.
- **La tipografía y los radios no cambian.** Newsreader está en la lista de reflejos de la skill de diseño, pero es la pareja del
  diseño (sección 5) y las capturas no mostraron un problema que pida cambiarla; la decisión de producto queda para Fabricio. Como
  no cambia, todo sitio genérico sigue precargando las cuatro fuentes (pendiente de la tarea 1 del molde de perfumerías, que se mide
  en su tarea 15).
- **En Noche, la sombra de los botones llenos es un resplandor rosa:** `sombraAcento` sale del acento en toda paleta (es una
  derivación compartida) y sobre lo oscuro se lee como luz. Se ve suave en las capturas y no se cambió; cambiarla pide una derivación
  por paleta.
- Los tests de la aplicación genérica que usaban `banado` como una paleta sin valores pasan a `iris` (sin valores hasta la tarea 7
  del molde de perfumerías). `sombraCard` sigue sin pedirla ninguna sección.

**Por qué:** son los valores y los detalles que la tarea 10 dejaba abiertos, y los pendientes de las tareas 0, 11 y 12. [Valores:
decididos por el implementador, a confirmar por Fabricio con las capturas]

## D83: La franja de marcas pasa AA en el celular, el test de contraste mira todo texto sobre todo fondo, y una tipografía alternativa (2026-12-20)

- **Corrige D82.** D82 decía que los nombres de la franja de marcas eran texto grande y que con 3,22:1 a 4,22:1 alcanzaba. No es
  así: `clamp(22px,2.6vw,30px)` con peso 400 llega a 24 px (el texto grande de WCAG) recién a 923 px de ancho. En el celular miden
  22 px, son texto normal y piden 4,5:1. Con `--texto-tenue` al 75 %, en las tres paletas claras daban 3,2:1.
  - Además, «el par más justo es `textoTenue` sobre `fondoTenidoIntenso`, el placeholder del formulario» estaba mal: el formulario no
    tiene `placeholder`, sus etiquetas van sobre la tarjeta (`--superficie`) y el degradé tenido queda detrás del título y la
    descripción.
  - El par más justo de la matriz es `textoTenue` sobre `acentoSuave`, de 4,91:1 a 5,27:1, que hoy ninguna sección dibuja. El más
    justo que sí se ve es `textoTenue` sobre `fondoAlterno` (el pie), de 5,36:1 a 6,43:1.
- **Arreglo.** Los nombres de `marcas.franja` (`catalogo/marcas/Franja.tsx`) pasan a `--texto-secundario`, sin transparencia:
  - Lapacho da 7,46:1, Bañado 7,32:1, Laguna 7,32:1 y Noche 9,04:1.
  - Azahar da 6,94:1, Piedra 7,13:1 y la Noche de Casa Benítez 9,31:1.
  - En Sabrina, la Rosa da 7,08:1 y Frambuesa 7,47:1.
  - `--texto-tenue` sin transparencia no alcanzaba: la Rosa de Sabrina daba 4,49:1.
  - Los nombres quedan del mismo tono que el copete de arriba, que ya estaba en `--texto-secundario`. Siguen distinguiéndose por el
    tamaño y por la fuente de títulos.
  - Cambia en los cuatro moldes que listan la franja: Sabrina, marca personal, perfumes y Casa Benítez. La comparación de Sabrina
    contra `e0a53ed` se hizo en la tarea 10, ronda 1; su informe dice dónde cambió. [Aceptado por el controlador por accesibilidad]
- **El test de contraste** (`paletas.test.ts`) mira ahora todo texto sobre todo fondo:
  - Los textos son los cinco colores con que se escribe texto normal: `texto`, `textoSecundario`, `textoTenue`, `acentoTexto` y
    `textoDeTarjeta`.
  - Los fondos son los diez que pintan detrás de un texto: `fondo`, `fondoAlterno`, `superficie`, `fondoTenido`,
    `fondoTenidoIntenso`, `fondoProposito`, `destacadoInicio`, `destacadoFin`, `campoFondo` y `acentoSuave`.
  - A todos les pide 4,5:1, y también a `textoSobreAcento` sobre el acento y sobre `acentoTexto`.
  - Solo los pares de `PARES_DE_TEXTO_GRANDE` piden 3:1, cada uno con su motivo. Hoy hay uno: el acento sobre el fondo, el alterno y
    la superficie, por los números de «Cómo trabajo» (`clamp(34px,4vw,52px)`).
  - Recorre toda paleta armada con la base del catálogo: las cuatro de marca personal, Azahar y las dos de Casa Benítez. Las siete
    pasan sin cambiar ningún valor.
  - Las de Sabrina no entran porque se arman con los 76 tokens (`armarPaleta`). Con esta matriz no pasarían:
    - la Rosa da 3,66:1 en `textoTenue` sobre `acentoSuave`, de 4,11:1 a 4,49:1 en `textoTenue` sobre los tenidos, el destacado y
      el fondo alterno, y 4,21:1 en `acentoTexto` sobre `acentoSuave`;
    - Frambuesa da 4,17:1 en `textoTenue` sobre `acentoSuave`.
    - Se informa y no se cambia, con D95 del proyecto 3. [A decidir por Fabricio]
- **Los tests de la aplicación genérica que piden una paleta sin valores** la eligen así: `CLAVES_DE_PALETA.find((clave) =>
  !Object.hasOwn(PALETAS, clave))`.
  - Si no queda ninguna, fallan diciendo que el caso ya no se puede probar con una clave real.
  - El del muestrario arma un molde de prueba (suma esa clave a las paletas de marca personal mientras corre): así prueba el camino
    «del molde, pero sin valores», que antes quedaba tapado por «fuera del molde».
- **Tipografía: una pareja alternativa para comparar, a decidir por Fabricio.** Newsreader está en la lista de reflejos de la skill de
  diseño (`reference/brand.md`). Esa lista vale para decisiones nuevas, y la del molde no está publicada. Corrí el procedimiento de la
  skill:
  1. **Tres palabras de la marca, como objetos:** «cercana» es una charla en la vereda; «clara», un cartel de feria que se lee de
     lejos; «con oficio», un cuaderno de campo de alguien que cuenta lo que ve. La personalidad de `PRODUCT.md` es «cercana, clara,
     con oficio».
  2. **Las tres del reflejo:** Newsreader (la elegida), Fraunces y Playfair Display. Las tres están en la lista de rechazo; con ellas
     quedan descartadas Lora, Crimson y DM Serif.
  3. **Del catálogo de Google Fonts**, que es lo que carga `next/font/google` (viene con Next: ninguna dependencia nueva):
     - Descarté las que ya usan Sabrina (Cormorant Garamond y Mulish), perfumes (Bodoni Moda y Jost) y Casa Benítez (Libre Caslon
       Display y Hanken Grotesk).
     - Miré Young Serif, Gloock, Petrona, Besley, Literata, Familjen Grotesk y Bricolage Grotesque.
     - Young Serif y Gloock tienen un solo peso, y las secciones piden 500 y 600.
  4. **La pareja:** Bricolage Grotesque para los títulos y Literata para el texto.
     - Bricolage es una grotesca de cartel impreso, variable de 200 a 800, con eje óptico: a tamaño de título cierra las tintas y gana
       carácter.
     - Literata es una serif hecha para leer en pantalla, variable de 200 a 900, con eje óptico e itálica real.
     - Invierte el reflejo de «serif elegante arriba, grotesca abajo» y sale del carril editorial de serif con itálica.
     - Contraste de pareja: grotesca contra serif.
     - Lo que se pierde: Bricolage no tiene itálica. Hoy ninguna sección enfatiza con itálica en un título, pero `PRODUCT.md` lo
       prevé; con esta pareja se enfatizaría con peso.
  - **Cómo verla:** `&tipografia=alternativa` en el muestrario (`lib/tipografiaAlternativa.ts`, que solo importa la página del
    muestrario). Ningún sitio la carga ni la precarga. La fuente por omisión del molde no cambia.
    - Capturas de la portada (las dos variantes), «Sobre mí» y las preguntas con las dos parejas, a 1440 y a 390, en
      `.superpowers/sdd/capturas/marca-personal/tarea-10/tipografia/`.
  - **Costo de cambiarla:** las dos llamadas de `tipografias.ts`, y los mocks de `next/font/google` de cinco tests de la aplicación.
    Todo sitio genérico precarga igual las fuentes de los dos moldes (D82). [A decidir por Fabricio]

**Por qué:** la revisión de la tarea 10 (I1, I2, M2 y M3). [Propuesta, salvo lo marcado]

## D84: Los enlaces y las cifras del molde de marca personal (2026-12-20)

**Qué:**
- **El molde lista `enlaces` (`lista` y `columnas`) y `cifras` (`franja` y `destacada`)**, ya con componente: once de sus trece tipos. Faltan
  `propuestas` y `contenidos` (tarea 14). «Lleva a» las ofrece. El muestrario ya no usa `enlaces` como «tipo que el molde no ofrece
  todavía»: pasa a `propuestas`.
- **La plantilla** suma las dos secciones, ocultas (las visibles siguen siendo portada, sobre mí, testimonios y contacto).
  - Cifras: la plantilla pone `cifras` después de «Sobre mí». Título, cada valor, cada etiqueta y la nota son a reemplazar, y ninguno
    repite un texto del sitio de muestra (un test lo mira): si lo repitiera, Rocío no se publicaría.
  - Enlaces: va antes del contacto. El título es a reemplazar. Los dos enlaces llevan al WhatsApp del sitio y a «Sobre mí» (visible):
    ninguna dirección ni red inventada, que se publicaría como del cliente (D51). Sus rótulos («Escribime por WhatsApp», «Conocé mi
    trabajo») quedan aceptables.
- **Rocío muestra las dos**: las cifras después de «Sobre mí» y los enlaces antes del contacto, once secciones visibles. La carga le
  sube a su cliente los lugares adicionales a 6 sola, por la cuenta de D51.
- **Enlaces.**
  - Cada enlace es una fila (`li > a`): ícono, texto y `arrow-up-right`. El nombre del enlace es su texto; el ícono y la flecha son
    `aria-hidden`. No se escribe «se abre en otra pestaña»: ningún componente escribe un texto visible. Está en las dudas.
  - Los que abren en otra pestaña (WhatsApp y las direcciones) llevan `rel="noopener noreferrer"`. Lo pone la fila, no
    `atributosDeEnlace`: ese lo usan los botones de todos los sitios y cambiaría el HTML de Sabrina (que lleva `noopener`). El
    `https://` ya lo valida el CMS (`campoEnlace`, regla 8) y el contrato (`UrlHttpsSchema`).
  - El destacado va relleno de `--acento-texto` con `--texto-sobre-acento` (el ícono y la flecha también), radio `--radio-lg` y la
    sombra del acento, como el botón principal (D94 del proyecto 3). Los demás, una línea de `--borde-tenue` debajo y nada más. Un
    destacado no lleva línea y tiene 12 px de aire arriba y abajo.
  - `lista`: columna de 560 px centrada, con el título centrado. `columnas`: título a la izquierda y dos columnas desde 720 px
    con `column-count`, así se leen de arriba abajo; con un solo enlace queda una fila centrada de 560 px.
  - **La flecha es lo único de cliente** (`FlechaDeEnlace`): pregunta a `useSeMueve` y, solo si la página se mueve, lleva
    `data-mueve`. La hoja la corre `translate(2px, -2px)` con `transition: transform 150ms` solo con `data-mueve` y con un puntero
    que pasa (`@media (hover: hover)`). Con `sin-animacion` o con menos movimiento pedido queda quieta. Es el único efecto.
- **Cifras.**
  - Cada cifra es un `dl > div > dt (etiqueta) + dd (valor)`: se lee «seguidores en Instagram: 12,8 mil». El valor va arriba por
    `flex-direction: column-reverse`.
  - **Sin contador.** El valor llega tal cual lo escribió el cliente y se dibuja entero en el HTML. Ningún archivo de `cifras/` usa
    `animate`, `useMotionValue`, `useSpring`, intervalos ni efectos (un test lo mira). Entran con `Reveal` (14 px, 0,7 s, 70 ms entre
    cifras).
  - **El tamaño del valor sale del ancho de su celda.** Cada celda es un contenedor (`container-type: inline-size`) y el valor mide
    `min(tope, 100 / (largo * 0,62) cqw)`: con «1,2 millones» (12 caracteres) entra en 5 columnas a 1440 y en 2 a 390, sin conocer el
    ancho de la pantalla. Tope de 60 px en la franja y de 96 px en la cifra grande (el techo de la skill de diseño). En la franja el
    largo es el del valor más largo, así todos miden lo mismo.
  - `franja`: una fila de `repeat(n, 1fr)` con un ancho de 300 px por cifra (hasta 1100), así con dos cifras queda una fila centrada
    de 600 px y no estirada. Líneas verticales de 1 px en `--borde`, sin tarjetas, sobre `--fondo-alterno` con las líneas de la franja
    de marcas. En el celular, dos columnas, una línea sobre la segunda fila y la última, si queda sola, a lo ancho con el contenido
    del ancho de una columna (si no, su valor mediría más que los otros). El valor va en `--texto`.
  - `destacada`: la primera, grande a la izquierda en `--acento-texto`; las demás como renglones a la derecha (etiqueta a la izquierda,
    valor a la derecha, líneas de `--borde`), y en el celular el valor sobre su etiqueta. Con dos, una grande y un renglón.
  - El ícono, si lo trae, va en `--acento-texto`: arriba del valor en la franja y la grande, y antes de la etiqueta en los renglones.
- **Contraste.** Todo texto de las dos secciones usa uno de los seis colores de la matriz de D83 (`--texto`, `--texto-secundario`,
  `--texto-tenue`, `--acento-texto`, `--texto-de-tarjeta` y `--texto-sobre-acento`). **Ningún texto usa `--acento`**, así que no hay
  nada que sumar a `PARES_DE_TEXTO_GRANDE`: el valor grande va en `--acento-texto`, que pasa 4,5:1 en las cuatro paletas, y no en el
  acento con la excepción de 24 px. Dos tests lo fijan: uno recorre los colores de texto de las cuatro variantes con los cuatro
  contenidos y otro busca `--acento` como color en el código.

**Por qué:** el diseño (8.3 y 8.4) y las capturas. Lo que se aparta del texto del diseño: el valor de la franja va en `--texto` y no
en el acento (el acento queda para el ícono y la cifra grande, así la página no se llena de números de color); el tamaño por
contenedor, que el diseño no dice y que hace falta porque «12 caracteres» entra o no según la cantidad de cifras. [Propuesta, salvo lo
marcado]

**A confirmar por Fabricio:** el relleno del destacado con radio `--radio-lg` (en las paletas del molde, 14 px); la franja de cifras
sobre `--fondo-alterno`; `rel="noopener noreferrer"` en los enlaces y `noopener` en los botones; que la plantilla traiga los
enlaces con WhatsApp y «Sobre mí» y las cifras con 3,2 mil, 850 y 9 (los números son inventados y son a reemplazar).

## D85: La ronda de arreglos 1 de la tarea 13: la franja con muchas cifras no achica el valor bajo su etiqueta (2026-12-20)

**Qué:**
- **La franja con 4 o 5 cifras pasa a dos columnas con 1024 px o menos** (con 2 o 3 sigue en 640 px). Con cinco celdas de 12
  caracteres, el valor medía 14,5 px a 768 px y unos 12 a 641 px, bajo los 15 a 17 px de su etiqueta (revisión, I1). La cuenta:
  un valor de 12 dígitos a 20 px mide 137 px, y cinco celdas dan menos que eso hasta unos 1000 px de pantalla (cuatro, hasta unos
  780). Se lee en `data-cantidad`, que la franja pone ahora en su `dl`.
- **El valor nunca baja de 20 px**: `max(20px, min(tope, N cqw))`. Una etiqueta llega a 17 px, así que el valor, que es el dato, queda
  siempre más grande. Con el piso un valor puede no caber en una celda más angosta que 137 px; por eso el corte de columnas.
  Medido en Chromium a 1440, 1025, 1024, 960, 768, 641, 640 y 390 px, con `muestra` y `maximo`: el valor sale de 24,5 px (cinco
  cifras a 1025 px) a 96 px, siempre mayor que la etiqueta, y ningún valor ni la página desbordan.
- **El ancho por carácter se midió** (M1): con Newsreader 500, un dígito mide 0,57 em (12 dígitos, 6,87 em), «1,2 millones» 5,15 em
  (0,43 por carácter) y «12,8 mil» 3,53 em. En vez de 0,62 em para todo, `anchoDelValorEnEm` cuenta 0,6 por dígito, 0,3 por
  espacio, coma o punto y 0,5 por letra (de 5 a 15 % de margen sobre lo medido). Con «1,2 millones» a 1440 px el valor pasa de 22 a
  28 px. Una tira de «M» no entra en ninguna cuenta razonable y se parte en dos líneas (`overflow-wrap`) sin salirse de su celda.
- **El test del tamaño prueba el resultado** (M2): arma las cifras con los valores que se midieron, calcula el tamaño que sale en
  cada ancho de celda real (de 143 px a 458 px) y exige que no baje de 20 px, no pase del tope (60 o 96 px) y que el valor, con su
  ancho medido en em, entre en la celda. Cambiar 0,6 por 0,3 lo hace fallar.
- **Las listas de enlaces llevan `role="list"`** (M5): `list-style: none` les quita la lista a Safari y VoiceOver.
- **Los tests que necesitan «un tipo que el molde no ofrece»** usan `catalogo` y no `propuestas` (M7): el catálogo de productos es del
  molde de perfumes y ninguna tarea de marca personal lo va a listar. Son «Lleva a» (`bloques-de-marca-personal`) y el 404 del
  muestrario. Quedan con `propuestas` los dos tests de los textos de precios, que son sobre las propuestas mismas y la tarea 14 los
  cambia a propósito.
- **Pendiente de toda la biblioteca: avisar que un enlace abre en otra pestaña** (M4). Ninguna acción de ninguna sección lo dice
  a quien usa un lector de pantalla: `BotonDeAccion`, `BotonFlotante`, la bandera y los enlaces de las secciones abren con
  `target="_blank"` desde `atributosDeEnlace`. WCAG 2.2 no lo exige en AA: la técnica G201 («avisar de antemano que un enlace abre
  una ventana nueva») es recomendada, y el criterio que lo pide, 3.2.5 (Cambio por solicitud), es AAA. Resolverlo bien cuesta una
  tarea aparte: un texto editable en los ajustes del sitio, escrito por el cliente en su idioma (los componentes no escriben textos),
  que lean todas las acciones, con su campo en el panel, su valor en la plantilla y su regla de publicación; además cambia el HTML de
  Sabrina, así que pide la comparación de D80 con una diferencia aceptada. Lo alternativo, sin texto, es que el ícono de la flecha
  lleve un `aria-label`, pero ese sería otro texto escrito en un componente. [Pendiente, sin decidir]

**Por qué:** la revisión de la tarea 13 (I1, M1, M2, M4, M5 y M7). [Propuesta]

## D86: Todo sitio ofrece una paleta oscura; Sabrina suma la suya (2026-12-20)

**Qué:** cada molde genérico y cada sitio a medida ofrecen al menos una paleta oscura, y un test lo hace
cumplir sobre todos los moldes del catálogo. Hoy ya la tienen marca personal, perfumes y Casa Benítez; la
única que falta es la de Sabrina, que entra como tarea 15b. El sitio de decants suma la suya (`decantsNoche`,
D37 de ese expediente).
**Por qué:** Fabricio, sobre la paleta oscura de decants: «Si quiero la sunga paleta osucra, todos los
sitios deberian tenerlo.»
**Costo si está mal:** una paleta más que mantener por molde y que pasar por la matriz de contraste.
**Quién:** la regla, [Decidido por Fabricio el 2026-12-20]; el umbral de luminancia (0,05) y los colores
de Sabrina, [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D87: Las propuestas y los contenidos del molde de marca personal; el molde queda en sus trece tipos (2026-12-20)

**Qué:**
- **El molde lista `propuestas` (`destacadaYLista` y `filas`) y `contenidos` (`tira` y `cuadricula`)**: trece de trece tipos, el parámetro de
  lugares admite hasta 13 (el tope sale de la cantidad de tipos) y `TIPOS_DE_CATALOGO` tiene componente en cada tipo. Un test lo exige.
- **La plantilla queda completa**: visibles, en este orden, portada, sobre mí, propuestas, testimonios y contacto (D15); las otras ocho
  ocultas. Las propuestas se insertan después de «Sobre mí» y los contenidos después de la galería. El botón secundario de la portada, en
  la plantilla y en Rocío, lleva a `propuestas`. Rocío muestra las trece: portada, sobre mí, cifras, propuestas, galería, contenidos,
  propósito, cómo trabajo, testimonios, marcas, preguntas, enlaces y contacto (ninguna familia repetida seguida). Su cliente sube a 8 lugares
  adicionales sola, por la cuenta de D51.
- **La plantilla no inventa plata ni cuentas**: las tres propuestas nacen sin precio (uno inventado se publicaría como del cliente) y con
  botones al WhatsApp del sitio; sus nombres, descripciones y cada «incluye» son a reemplazar y el rótulo del botón queda aceptable, como
  «Escribime». Las dos piezas de contenidos llevan una dirección `https://example.com/...` marcada a reemplazar: la sección nace oculta y no se
  publica con ella. Un test de la plantilla que pedía «todo texto de propuestas a reemplazar» ahora exceptúa el rótulo del botón y lo que dice
  su acción.
- **Propuestas.**
  - `destacadaYLista`: la destacada en un panel de `--superficie` con la sombra tintada `--sombra-card` y sin borde (un borde más una sombra
    ancha es la tarjeta de plantilla); las demás son filas con nombre, descripción y precio a la derecha, separadas por una línea de
    `--borde-tenue`, sin fondo ni sombra. Escritorio 7fr/5fr; debajo de 900 px una columna y las filas bajo el panel. Sin destacada, todas
    filas (columna de 880 px). Una propuesta sola, destacada o no, es un panel centrado de 640 px con el botón principal. **Las filas no
    muestran «incluye»**: el panel es el lugar de lo largo (lo dice el diseño); lo que un cliente carga en una propuesta no destacada se
    guarda pero esa variante no lo dibuja. Hay que decírselo en el panel o dibujarlo (ver dudas).
  - `filas`: una fila por propuesta, en tres columnas (nombre y descripción, «incluye», precio y botón a la derecha), con línea de `--borde`
    entre filas; en el celular, una columna. La destacada se distingue por el fondo `--superficie` (que sale hacia los costados lo que mide
    su aire, así su texto queda alineado con el de las demás) y por su botón principal; las demás llevan el secundario.
  - El precio lo dibuja `Precio` (D31 de perfumerías) con los textos del sitio; una propuesta sin precio no dice nada de plata. «A consultar»
    sale de `ajustes.textosDePrecios`, nunca del componente.
  - La tilde de cada «incluye» es `check` de Phosphor (fijo, fuera de `ICONOS`, se suma a los íconos fijos que verifica la aplicación genérica).
  - `--sombra-card`, que ninguna sección pedía, pasa a usarla el panel: el test de tokens del catálogo ya no exceptúa nada.
- **Contenidos.**
  - Cada pieza es entera un enlace (`a > figure`: portada y, debajo, título e ícono de la red) a la publicación, con
    `rel="noopener noreferrer"` y en otra pestaña. No se reproduce ningún video ni se embebe nada. El nombre del enlace es el título (más el
    texto alternativo de la portada); el ícono de la red no se lee. Una pieza cuya portada ya no existe (dirección vacía, D74) se saca.
  - `tira`: la misma pista de la galería (`PistaDeLaTira`, que gana el parámetro `formato="vertical"`: solo en ese caso escribe
    `data-formato` en el HTML, el de la galería no cambia) con portadas 9:16 de 180 a 240 px, 56 vw en el celular.
  - `cuadricula`: dos filas; la primera pieza ocupa 2 columnas y las 2 filas, las demás una celda apiladas de a dos. **Si las demás son
    impares, la última también ocupa el doble**: así no queda un hueco con ninguna cantidad de 2 a 8 (con 2, dos grandes lado a lado; con
    3, una grande y dos apiladas). Portadas 4:5, la grande llena su alto; la grilla va a la izquierda, como el título, con 260 px por columna
    como máximo. En el celular, dos columnas con la primera a lo ancho y, si la última queda sola, también.
  - El título de la pieza se subraya al pasar el puntero: es lo único que cambia; la portada no se mueve ni se oscurece.
- **El editor** toma la `portada` de una pieza como foto de la fila y de la tarjeta del resumen (`primeraFotoEn`).
- **Los tests de los sitios de marca personal con textos de precios**: como el molde ofrece las propuestas, `contenidoMinimoDeMarcaPersonal`
  trae `textosDePrecios`; los tests que prueban que se piden crean el sitio en borrador con los textos vacíos.
- **Contraste.** Todo texto usa uno de los seis colores de la matriz de D83; ninguno usa `--acento` (dos tests lo fijan). Las cuatro paletas, la
  oscura incluida, en las capturas.
- **Sabrina** no lista estas secciones y ningún archivo que dibuja cambió su HTML; contra `5beace3` (D83) la comparación de D80 da «Pasa.» a 1440 y a 390 (ruido 0, las dos capturas de la rama idénticas a las del punto de partida, `.woff2` iguales).

**Por qué:** el diseño (8.5 y 8.6), el plan de la tarea 14 y las capturas. Lo que se aparta o completa: «incluye» solo en el panel (el diseño dice
que las filas llevan nombre, descripción y precio); la última pieza grande de la cuadrícula; el panel sin borde. [Propuesta, salvo lo marcado]

**A confirmar por Fabricio:** que las filas de `destacadaYLista` no muestren «incluye»; la segunda pieza grande de la cuadrícula con una
cantidad impar de piezas; el orden de la plantilla (propuestas después de «Sobre mí», contenidos después de la galería); que la plantilla traiga tres
propuestas sin precio; que el enlace de una pieza lleve el título y el texto alternativo de la portada como nombre.

## D88: El molde de Sabrina ofrece galería, contenidos, cifras y enlaces (2026-12-21)

**Qué:**
- **`MOLDE_SABRINA` suma `galeria` (`mosaico`, `tira`), `contenidos` (`tira`, `cuadricula`), `cifras` (`franja`, `destacada`) y `enlaces`
  (`lista`, `columnas`)**, con todas las variantes del catálogo: dieciséis tipos. Su sitio publicado no los usa y no cambia. No hizo falta
  una migración: los bloques ya existían para todo molde.
- **Las cuatro se ven bien con su diseño y no se dejó ninguna afuera.** Capturadas en la base `axs_verif_t15` sobre el sitio de Sabrina (el único
  del molde `sabrina` que dibuja su aplicación), primero ocultas y después visibles, con `sabrinaRosa` y `sabrinaAlternativa`, con Cormorant Garamond
  y Mulish (la tipografía computada de títulos y textos de cada sección lo confirma), a 1440 y a 390. Ninguna desborda el ancho. Ocultas, la
  página es idéntica píxel a píxel a la de `5beace3`. Una regla del panel (cada sección va una sola vez por sitio) obligó a capturar las dos
  variantes de cada tipo en dos tandas.
- **Queda a la vista, sin tocarse**, la diferencia ya conocida de la tarea 14: contenidos y la tira de la galería usan un ancho de contenido de 1240
  con x=100, y las demás secciones de Sabrina 1160 con x=140. Es chica y se dejó diferida.
- **La paleta oscura de Sabrina no entra acá** (tarea 15b): el molde sigue con `sabrinaRosa` y `sabrinaAlternativa`.

**Por qué:** el plan de la tarea 15 y las capturas. Una clienta de Sabrina puede sumar galería, contenidos, cifras o enlaces sin que Axs diseñe nada
nuevo.

**Costo si está mal:** una sección más en el panel de Sabrina que, si no gusta, se saca del molde sin tocar lo ya publicado (nadie la usa todavía).

**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio]

## D89: La paleta oscura de Sabrina se llama Cacao, y los enlaces del pie pasan al acento de las bandas (2026-12-21)

**Qué:**
- **El nombre:** `sabrinaCacao`, «Cacao» en el panel. Sus otras dos se llaman por su color (Rosa, Frambuesa); el cacao ya era el marrón de
  Frambuesa. Va al final de `CLAVES_DE_PALETA`, que es el orden de los valores en la base (Postgres suma un valor nuevo de un tipo
  enumerado al final). El molde de Sabrina la ofrece tercera: la Rosa sigue primera porque es la de su sitio publicado.
- **Los colores** (`packages/secciones/src/paletas/sabrina.ts`, `PALETA_SABRINA_CACAO`), elegidos en OKLCH y escritos en hexadecimal:
  - Fondo `#1F1411`, un marrón muy oscuro de su familia (matiz 32, entre el marrón de la Rosa, 45, y el cacao de Frambuesa, 19; luminancia
    0,0083, el umbral de una oscura es 0,05). Fondo alterno `#261917`, superficie `#2F201F`; los tenidos suben hacia el rosa: `#2B191B`,
    `#331C20`, `#2E1A1D`, reels `#281819`, destacado `#381E24` a `#2A1A1B`, campo `#251917` con borde `#7F6465` (3,18:1 sobre el campo).
  - Acento `#EFA6B9`, su rosa llevado a claro (matiz 2, el de su marca; la Rosa es `#D98BA0`), el único acento de la página; `acentoTexto`
    `#F5B9C8`; `textoSobreAcento` `#271216` (texto oscuro sobre los botones llenos).
  - Acento suave `#472D2F`, un palo de rosa hondo: pinta la selección, el halo detrás de su foto en la portada y el marco de los reels, que en
    una página oscura no pueden ser una mancha clara.
  - Textos: `#F6E9E9`, secundario `#E1C9C6`, tenue `#CBAEAB`, de tarjeta `#EEDFDE`: claros con un poco de su rosa, nunca un blanco crema.
  - La banda de los pilares: un vino cacao `#3C1C24` a `#4F2732` con título `#F9ECEE`, texto `#E9CED0` y acento `#F4B7C7`.
  - El pie: `#120A08`, lo más hondo de la página (como en la Rosa, donde es el marrón del texto); título `#F8EBEC`, texto `#D1B7B5`, tenue
    `#B29795`.
  - Las sombras salen de `#090403`, un cacao casi negro: tintadas, nunca negro puro. Las dos que en la Rosa salen del acento (la de los botones
    llenos y la del botón de WhatsApp) salen acá del tinte (`armarPaletaOscura`): sobre lo oscuro, del acento claro serían un resplandor
    (`docs/anti-ia-principios.md`, sección 3). Un test lo exige para toda paleta oscura de Sabrina.
- **Contraste:** pasa la matriz de D83 con lo que pintan las exclusivas de Sabrina: los cinco textos de D83 más el acento (la frase de cada
  pilar va en el acento, en itálica de 20 a 26 px: texto normal), sobre los diez fondos de D83 más el brillo y la orilla de la portada y el
  fondo de los reels; el texto sobre el acento y sobre `acentoTexto`; la banda de los pilares y el pie. Todo pide 4,5:1. El par más justo es
  `textoTenue` sobre el acento suave (la selección), 6,05:1.
- **Los enlaces del pie pasan de `--acento-suave` a `--banda-acento`** (`sites/influencers/sabrina/components/Footer.tsx`), y sus bordes
  (`pieBordeEnlace`, `pieDivisor`) salen de `bandaAcento`. El pie escribía sus enlaces en el acento suave, que es también el fondo de la
  selección: en una paleta oscura no hay un color que se lea sobre el pie oscuro y que deje leer el texto claro encima (con el pie claro se
  podía, pero el botón de WhatsApp, rosa, desaparecía sobre un pie rosa, y la página dejaba de tener una sola modalidad). `bandaAcento` es el
  rosa claro de lo que va sobre un fondo oscuro, igual que en la banda de los pilares. En la Rosa y en Frambuesa vale lo mismo que el acento
  suave, así que su pie no cambia: un test lo fija y la comparación de D80 contra `5beace3` da «Pasa.» a 1440 y a 390.
- **La regla de D86** la hace cumplir `cada molde ofrece al menos una paleta oscura` (`packages/secciones/tests/paletas.test.ts`): recorre
  `CLAVES_DE_MOLDE` (un molde que se sume después entra sin tocar el test) y pide una paleta cuyo fondo tenga luminancia relativa menor que
  0,05.
- **Una migración** (`20261221_161718_paleta_oscura_de_sabrina`): el valor nuevo de la paleta en `enum_sitios_paleta` y
  `enum__sitios_v_version_paleta`. Su `down()` se niega, sin tocar nada, si un sitio o una versión usa Cacao (el patrón de D55 del proyecto 4),
  y antes, si hay productos cargados: es la última registrada y la primera que baja (D57 y D62 del molde de perfumerías; la de bloques de lujo
  conserva su comprobación). Toda migración posterior que rearme esos tipos (la de valores de decants) tiene que incluir `sabrinaCacao`.
- **Capturas** de cada sección de su sitio con Cacao, a 1440 y a 390, en `.superpowers/sdd/capturas/marca-personal/tarea-15b/`: `cacao/` (sus
  doce secciones y el pie) y `cacao-visibles-A/` y `cacao-visibles-B/` (más galería, contenidos, cifras y enlaces con las dos variantes de cada
  una). Ninguna desborda el ancho.
- **Queda para después:** el sitio no declara `color-scheme: dark` con una paleta oscura (los controles nativos del formulario y la barra de
  desplazamiento siguen claros), lo mismo que Noche en los genéricos (pendiente de la tarea 10).

**Por qué:** D86 pide una paleta oscura en todo molde, y la de Sabrina tiene que seguir siendo su marca: su marrón y su rosa.

**Costo si está mal:** cambiar valores en `sabrina.ts` (ningún sitio la usa todavía); el nombre vive en la clave y en la base, y cambiarlo
pide otra migración.

**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (el nombre, los colores y el pie)

## D90: Lo que dejó abierto la verificación de punta a punta de la tarea 16 (2026-12-21)

**Qué:** el camino completo por el panel y la aplicación genérica (cliente `ana-gauna`, sitio de marca personal, una persona
Titular que publica) no encontró ningún defecto que pidiera un arreglo ahora, pero dejó cuatro cosas para la revisión final de la
rama. Ninguna se cambia en esta tarea.

1. **El nombre de un testimonio admite 10 caracteres** (`apps/cms/src/secciones/bloques/testimonios.ts`, `campoTexto("nombre",
   "Nombre", 10)`, del proyecto 3). Un nombre realista con su inicial, como «Graciela M.» (11), no se guarda ni como borrador, y las
   reglas anti-IA piden nombre y rol. Se propone subirlo a 20. Pide capturas de la sección de testimonios con el nombre en su tope
   nuevo (cada variante que lo dibuja, con las paletas de cada molde, a 1440 y a 390) y la comparación de Sabrina (D80), porque su
   sitio usa la sección. [a confirmar por Fabricio]
2. **El selector de espacio dice «Sitio a medida»** bajo el nombre de todo cliente, también de uno del plan genérico
   (`apps/cms/src/panel/datos/menu.ts:29`: «el esquema no tiene plan todavía»). Desde el proyecto 4 el plan se sabe por el molde del
   sitio del cliente (`MOLDES[molde].plan`), así que el texto puede salir de ahí. [a confirmar por Fabricio]
3. **La Titular de un sitio de marca personal ve «Productos» en el menú.** Sale del permiso `productos.ver` del perfil Titular
   (`apps/cms/src/panel/menu.ts:96`), no del molde: es así por diseño. Si Fabricio prefiere que un cliente sin un molde con productos
   no lo vea, el menú tendría que mirar también el molde. [a confirmar por Fabricio]
4. **La aplicación genérica no tiene favicon** (`sites/genericos`): toda pestaña de un sitio genérico da un `GET /favicon.ico 404` en la
   consola (ya visto en la tarea 9b). Es de diseño: el ícono de cada sitio o uno de Axs. [a confirmar por Fabricio]

**Por qué no ahora:** ninguna es una regla que la verificación vio romperse. La 1 cambia lo que dibuja una sección compartida con
Sabrina; la 2 y la 3 son del panel; la 4 pide una decisión de diseño. Las decide la revisión final de la rama.

**Costo si está mal:** ninguno en datos. Mientras tanto, un cliente escribe el nombre de su testimonio en 10 caracteres, lee «Sitio a
medida» y ve un menú de productos vacío.

**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (dejarlas para la revisión final)

## D91: La tanda de migraciones de los dos moldes baja entera o no baja (2026-12-21)

**Qué:** cada `down()` de las catorce migraciones de los proyectos 4 y 4b (de `20261218_072932_marca_personal_valores` a
`20261221_161718_paleta_oscura_de_sabrina`) empieza llamando a `comprobarQueLaTandaPuedeBajar`
(`apps/cms/src/lib/tandaDeMigraciones.ts`). Corre todas las negativas de la tanda, en el orden en que la tanda las encontraría al
bajar, y lanza con la primera que frena, sin tocar nada. Suma tres negativas que no estaban:

1. **Las secciones de marca personal** (`comprobarQueNoHaySeccionesDeMarcaPersonal`): las doce tablas de los seis bloques (portada,
   galería, enlaces, cifras, propuestas y contenidos, publicadas y en `_sitios_v`). Desde D88 el molde de Sabrina ofrece la galería,
   los contenidos, las cifras y los enlaces, y la de bloques las soltaba mirando solo los valores de los tipos enumerados: una
   vuelta atrás borraba sin aviso las secciones de Sabrina (hallazgo C1 de la revisión final).
2. **Los lugares adicionales** (`comprobarQueNingunClienteTieneLugaresAdicionales`): `20261218_204428_lugares` suelta
   `clientas.lugares_adicionales`; con algún cliente distinto de 0 se niega.
3. **Los permisos de productos** (`comprobarQueLosPermisosDeProductosSonLosDeLaMigracion`): `productos_permisos_datos.down` borra las
   filas `productos.*` y su `up()` se las vuelve a dar a todo perfil con `sitio.editar`. Se niega si los guardados no son esos (a un
   perfil que edita le sacaron uno, o a uno que no edita se lo dieron), así bajar y subir no cambia los permisos de nadie. Esto
   reemplaza la nota que pedía M2 sobre D57 del molde de perfumerías. Sin ninguna fila `productos.*` no frena: si alguien sacó los
   permisos de productos a todos los perfiles, subir de nuevo se los devuelve a quien edita (caso que se acepta).

Las de valores saltean la tabla que ya no está, y las de filas corren solo mientras su tabla o su columna siguen: así la misma
comprobación sirve al principio y a la mitad de la tanda. Está fuera de `src/migrations` porque el CLI de Payload toma como
migración todo `.ts` de esa carpeta. Ningún `up()` cambió.

Además se corrigió el comentario de `20261219_210146_precio_promocional` (M1): el texto de la fecha igual al de la plantilla no
vuelve solo al subir de nuevo; la plantilla lo pone al crear un sitio, y en los que ya existían queda vacío.

**Por qué:** Payload revierte el último lote de la más nueva a la más vieja, una transacción por migración, y corta en la primera
que falla. La revisión final mostró que con un sitio de marca personal y 2 lugares adicionales bajaban doce migraciones antes de
que una se negara (I1): `lugares` ya había soltado la columna y `productos_permisos_datos` ya había borrado los permisos. Con la
comprobación al principio de cada una, la primera que baja ya se niega.

**Cómo se comprobó:** `apps/cms/tests/integracion/migracion-tanda-de-los-moldes.test.ts` (Sabrina con cifras, Sabrina con una
galería, marca personal con 2 lugares, un perfil que edita sin permisos de productos: cada una de las catorce se niega y el esquema
queda igual; sin nada que la trabe, la tanda baja entera y vuelve a subir con el mismo esquema). Y por el CLI, con las catorce en un
lote propio sobre bases `axs_verif_tanda_*`: con cifras de Sabrina y con 2 lugares, `payload migrate:down` sale con 1 en la primera
(la de la paleta oscura) y el esquema queda igual; sin datos de clientes baja las catorce y `payload migrate` las vuelve a subir con
el mismo esquema y los mismos permisos.

**Costo si está mal:** una vuelta atrás que se niega de más obliga a limpiar a mano lo que la frena; una que se niega de menos
borra datos de un cliente. Se eligió negarse de más.

**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (la negativa por los permisos de productos y la de los lugares)

## D92: Las fotos se guardan achicadas y sin metadatos, y la imagen del SEO se ve al compartir (2026-12-21)

**Qué:**

1. `buildConfig` recibe `sharp` (ya era dependencia del CMS, 0.35.5; no se sumó ni se actualizó nada) y `Medios` lleva
   `resizeOptions: { width: 2000, withoutEnlargement: true }`. Cada foto que sube un cliente pasa por sharp: se gira según su EXIF,
   se achica a 2000 píxeles de ancho como mucho (nunca se agranda) y se guarda sin metadatos (`withMetadata` apagado, el valor de
   Payload). Sin migración: es configuración de la subida. Las fotos ya subidas quedan como estaban.
2. Los `metadatosDe` de los tres sitios (genéricos, Casa Benítez y Sabrina) mandan `seo.imagen` en `openGraph.images` y en
   `twitter.images`, con su texto alternativo y, si los tiene, su ancho y su alto. Sin imagen del SEO no se manda ninguna.

**Por qué:** S3 de la revisión final: las fotos se servían como se subieron, con el EXIF del teléfono, que puede traer el lugar
donde se sacaron (GPS), y con el peso de la cámara. S4: la tarjeta es `summary_large_image` pero nadie mandaba la imagen, y un
enlace compartido por WhatsApp salía sin foto.

**Costo si está mal:** una foto de más de 2000 píxeles pierde resolución que ningún diseño de los moldes usa. La conversión a webp
que sugería la revisión no se hizo: cambia el tipo y el nombre del archivo guardado, y el ruling del lote no la pide.

**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (el ancho de 2000)

## D93: El build de la aplicación genérica no entra al CI en esta rama (S11) (2026-12-21)

**Qué:** `.github/workflows/ci.yml` sigue sin construir `sites/genericos` (líneas 89-90), como no construye el sitio de Sabrina (D8).
**Por qué:** es un cambio del CI, un riesgo de entrega que decide Fabricio, no el lote de arreglos de la revisión final.
**Dónde va:** una decisión de Fabricio, junto con la de sumar el build de Sabrina.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (dejarlo fuera del lote de arreglos de la revisión final)

## D94: El canónico y el mapa de un cliente genérico con dominio propio quedan para el proyecto 8 (S12) (2026-12-21)

**Qué:** un cliente genérico con su propio `dominio` recibe un canónico y un mapa del sitio en un dominio que la aplicación genérica
no sirve (`armarContenido.ts:57-60`). No se cambia ahora.
**Por qué:** servir dominios propios es parte del proyecto 8 (despliegue y dominios), con la revalidación por etiquetas (D79 del molde
de perfumerías).
**Dónde va:** proyecto 8.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (dejarlo fuera del lote de arreglos de la revisión final)

## D95: Los sitios inventados de demostración y de muestra son indexables (S13) (2026-12-21)

**Qué:** Casa Benítez, Rocío y Acosta se publican con `robots: index` y con datos estructurados de Person y de Store.
**Por qué:** si un sitio de demostración debe esconderse de los buscadores es una decisión comercial.
**Dónde va:** una decisión de Fabricio, antes de publicar cualquiera de ellos en un dominio real.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (dejarlo fuera del lote de arreglos de la revisión final)

## D96: El cupo de pedidos del CMS se puede gastar con una cabecera falsa (S14) (2026-12-21)

**Qué:** el CMS cuenta los pedidos por el primer `x-forwarded-for` (`contenido/route.ts:41-46`): un cliente de afuera puede
inventarlo y gastar el cupo que comparte toda la aplicación genérica (D45).
**Por qué:** cómo se identifica a quien pide depende del proxy del despliegue.
**Dónde va:** proyecto 5.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (dejarlo fuera del lote de arreglos de la revisión final)

## D97: Las fotos de los sitios sin `imageSizes` ni `srcset` (2026-12-21)

**Qué:** el CMS guarda una sola medida de cada foto (desde D92, hasta 2000 de ancho) y los sitios la piden entera en todos los anchos.
**Por qué:** generar medidas pide una migración de los medios y cambiar cómo dibujan las fotos los tres sitios; no entra en el lote.
**Dónde va:** un proyecto de rendimiento de los sitios, después del despliegue.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (dejarlo fuera del lote de arreglos de la revisión final)

## D98: Los íconos de Phosphor sin recortar al subconjunto que se usa (2026-12-21)

**Qué:** los sitios cargan los íconos de Phosphor sin limitarlos a los del catálogo (`ICONOS`).
**Por qué:** es rendimiento, sin efecto en lo que se ve; necesita medir el peso antes y después.
**Dónde va:** el mismo proyecto de rendimiento que D97.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (dejarlo fuera del lote de arreglos de la revisión final)

## D99: La aplicación genérica sigue sin favicon (D90.4) (2026-12-21)

**Qué:** `sites/genericos` responde 404 a `/favicon.ico`.
**Por qué:** pide una decisión de diseño (el ícono de cada sitio o uno de Axs).
**Dónde va:** una decisión de Fabricio; si es el de cada sitio, un campo nuevo en los ajustes (migración) en el proyecto que lo tome.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (dejarlo fuera del lote de arreglos de la revisión final)

## D100: «Productos» sigue en el menú de un cliente de marca personal (D90.3) (2026-12-21)

**Qué:** el menú del panel muestra «Productos» a quien tiene `productos.ver`, sin mirar el molde del sitio.
**Por qué:** es como está diseñado el motor de permisos; cambiarlo es una decisión de producto.
**Dónde va:** una decisión de Fabricio; si el menú tiene que mirar el molde, va con el proyecto del panel que siga.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (dejarlo fuera del lote de arreglos de la revisión final)

## D101: Solo la galería, los contenidos y el catálogo pasan a 1160; los bordes izquierdos siguen desparejos en las páginas genéricas (P7) (2026-12-21)

**Qué:** la galería (mosaico y tira), los contenidos (tira y cuadrícula) y las secciones del catálogo de productos (el catálogo en grilla y en lista, los destacados, las promociones y el local, que comparten `ANCHO` en `catalogo/piezas.tsx`) miden 1160 px, con el borde izquierdo en x=140 a 1440 px, como las propuestas, «Sobre mí» y los testimonios. Las que dibuja la página publicada de Sabrina quedan como estaban: «Cómo trabajo» (980), el propósito (980), las marcas (1100), las preguntas (820 en acordeón y 1160 abiertas), los testimonios (1160), el contacto (760) y «Sobre mí» (1160). Las angostas y centradas a propósito (los enlaces y las cifras) tampoco cambian.
**Por qué:** P7 pedía un solo ancho para toda sección alineada a la izquierda, pero esos componentes son los mismos que dibuja la página de Sabrina y cambiarlos cambiaría su página, que contra 5beace3 tiene que dar «Pasa». Por eso, en una página genérica con «Cómo trabajo», el propósito o las marcas, los bordes izquierdos siguen sin coincidir (980 y 1100 contra 1160). `tests/anchos.test.tsx` fija los dos lados: lo que pasó a 1160 y lo que dibuja Sabrina. Unificar el resto pide decidir si la página de Sabrina cambia.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio]

## D102: Lo que cambió en las secciones con la revisión final (P1 a P4, P6, P8, P9, P11 y los arreglos chicos) (2026-12-21)

**Qué:**
1. P1: en la cuadrícula de contenidos, sin piezas chicas (2, el mínimo para publicar, o 1 en la vista previa) las grandes llevan su 4:5. A 1440 px las portadas medían 510×0.
2. P2: con más de 4 columnas (de 4 a 8 piezas), entre 720 y 1023 px la cuadrícula usa las dos columnas del celular (`data-ancha`). A 768 px, con 8 piezas, la celda más angosta medía 88 px y un título ocupaba 10 líneas; ahora, 340 px y 2 líneas.
3. P3: en la cabecera genérica, debajo de 480 px el botón se achica hasta la mitad de la fila y parte su texto, con menos aire, y el nombre puede ir en tres líneas. Con los dos topes (30 y 20) el nombre entra entero en las dos tipografías, a 390 y a 360 px; la cabecera mide 79 px.
4. P4: `campoBorde` de las nueve paletas del catálogo, más oscuro (o más claro en las oscuras) en su mismo tono, hasta pasar 3:1 contra `campoFondo` (WCAG 1.4.11). El par está en la matriz de contraste. Las de Sabrina no cambian (la Rosa es la que publica).
5. P6: la ficha del producto vela la página con su `--fondo` al 84 %, no con `--texto`, que en Noche y Oud la dejaba gris.
6. P8: con una paleta oscura (la luminancia del fondo menor que 0,05), la raíz pide `color-scheme: dark` (`estiloDeLaRaiz`, en los tres sitios, sus vistas previas y el muestrario). Con una clara no cambia nada: la página de Sabrina con la Rosa queda igual.
7. P9: «Todos» va antes de los grupos de filtros y fuera de ellos, porque suelta los dos.
8. P11: la franja de cifras sin cifras no se dibuja, como la destacada.
9. Arreglos chicos: el botón flotante no parpadea al hidratar (lo esconde una hoja con `@media (scripting: enabled)` hasta que la portada dice si se ve); la tabla de horarios pone el día encima de las horas debajo de 480 px; el precio anterior va en `<del>` y el de promoción en `<ins>`; cada pieza de contenidos anuncia su red con `ETIQUETAS_DE_RED` (en las claves, que el panel también usa; `otra` dice «Otra red»); `whatsapp-logo` está en los íconos fijos; las filas al costado de la destacada ponen el precio debajo del nombre debajo de 900 px; la JSDoc de la cabecera volvió a su función.
**Por qué:** son los hallazgos de la revisión final de los moldes. Lo que solo se ve en un navegador (P1, P2, P3 y la tabla de horarios) lo comprueba `sites/genericos/pruebas/enChromium.mjs` sobre el muestrario armado.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (el tono de los bordes nuevos, el velo de la ficha y las tres líneas del nombre en el celular)

## D103: Lo que dice el menú debajo de cada clienta sale del plan de su molde, y el nombre de un testimonio acepta 20 caracteres (2026-12-21)

**Qué:**
1. Debajo del nombre de una clienta, el menú del panel dice el plan del molde de su sitio (`MOLDES[molde].plan`): «Sitio a medida» o «Sitio genérico» (texto nuevo, `axs.menu.sitioGenerico`). Sin sitio, o si quien mira no tiene `sitio.ver`, no dice nada. Los sitios de las clientas que nombra el menú (la actual y, con selector, todas) se leen en una sola lectura con el acceso de quien mira (`idYMoldeDeLosSitiosDeLasClientas`), que también da el ítem del sitio y «Ver el sitio»; `idYMoldeDelSitioDeLaClienta` dejó de usarse y se quitó.
2. El nombre de un testimonio pasa de 10 a 20 caracteres. La columna es `varchar` sin largo: no hay migración. Los fixtures máximos de los dos moldes llevan nombres de 20 («Mirta Inés Ríos Bado», «Graciela Montiel Paz»).
**Por qué:** decía «Sitio a medida» de toda clienta, también de las de un molde genérico; y 10 caracteres no alcanzaban para un nombre y un apellido. Las capturas de los testimonios al tope nuevo están en `.superpowers/sdd/capturas/revision-final/grupo-e/`.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (el texto «Sitio genérico» y que sin sitio no se diga nada)

## D104: El endurecimiento de los sitios de la revisión final (S2, S5, S6, S7, S9, S10, P10, P12 y S8), y la excepción del error de todo el sitio (2026-12-21)

**Qué:**
1. **La excepción a «todo texto sale del CMS».** Los tres sitios tienen `app/global-error.tsx`, lo que Next dibuja si falla el layout raíz (antes, su página en inglés). No pide nada al CMS, que puede ser lo que falló: dice «No pudimos mostrar esta página.» y un botón «Volver a intentar», con la paleta clara del sitio y las fuentes del sistema, sin contar qué falló. Los dos textos viven en el módulo de textos de cada sitio (`TEXTOS_DE_LA_APLICACION`, `TEXTOS_DEL_SITIO` y `TEXTOS_DEL_ERROR` de Sabrina), iguales en los tres.
2. **S2.** La aplicación genérica recuerda 60 segundos que un slug no tiene sitio publicado (solo el 404 del CMS), con un tope de 1000 slugs (se olvida el más viejo). Lo usan la página, el layout, `robots.txt` y el mapa del sitio; la vista previa no.
3. **S5.** Las cuatro familias de los moldes genéricos van con `preload: false`. Lighthouse 13.7.0 en modo celular, tres corridas, la mediana: con precarga, Rocío 1,81 s (1,82, 1,81, 1,81) y Acosta 1,81 s (1,82, 1,81, 1,81); sin precarga, Rocío 1,81 s (1,73, 1,81, 1,81) y Acosta 1,81 s (1,82, 1,81, 1,81). Empatan, y sin precarga cada página baja 8 archivos de fuentes en lugar de 12 (Rocío 823 KiB en lugar de 968; Acosta 771 en lugar de 968): queda sin precarga.
4. **S6.** `sitioGenerico` y `contenidoParaMostrar` de la aplicación genérica van con `cache` de React: el contrato se valida una vez por pedido.
5. **S7.** En los tres sitios, un salto a una sección le pasa el foco (`tabindex="-1"` si no tenía, `focus({ preventScroll: true })`) y deja el ancla en la dirección (`history.pushState`).
6. **S9.** El proxy de Casa Benítez corre en toda página: la vista al costado conserva lo suyo y toda otra página de la vista previa, y la portada con el borrador, salen con los cuatro encabezados de D71. Las cookies van en `lib/cookiesDeLaVistaPrevia.ts`, sin imports, como en la aplicación genérica. El de Sabrina sigue cubriendo solo la vista al costado (no estaba en el hallazgo).
7. **S10.** Casa Benítez apaga el optimizador de imágenes (`unoptimized: true`, D73).
8. **P12.** El contrato da `cabecera.logo: null` y `textosDePrecios` vacíos cuando faltan (un contenido en caché de antes de los moldes). El molde sigue obligatorio.
9. **P10 y S8.** Se corrigieron los comentarios de `Precio` y de las propuestas (el CMS no manda `precio: null`; un precio vacío dice «A consultar»). El README de este expediente suma `URL_DEL_PANEL` y la sección «Despliegue: el proxy inverso, la caché y el orden» (conservar `Host`, no registrar `/vista-previa?token=`, una CDN respeta `Cache-Control`, el CMS primero y los tres sitios enseguida); el overview y el `Dockerfile` lo nombran. `docs/auditoria/guardrails.yaml` no se tocó: es un archivo protegido.
**Por qué:** los hallazgos del área de sitios de la revisión final. Next exige un `global-error.tsx` que funcione sin el layout, y sin CMS no hay de dónde leer un texto.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (los dos textos del error, los 60 segundos y el tope de 1000)

## D105: El cajón «Editar imagen» ya no recorta ni saltea el procesado de las fotos (N1 de la segunda revisión) (2026-12-21)

**Qué:**
1. La colección `medios` apaga la herramienta de recortar (`upload.crop: false`) y suma el hook `descartarRecorteDeLaFoto` (`beforeOperation` de crear y actualizar), que quita `crop`, `widthInPixels` y `heightInPixels` de `req.query.uploadEdits` antes de que Payload procese el archivo. El punto de enfoque sigue (`focalPoint` queda encendido): las columnas `focal_x` y `focal_y` ya están en la base, así que no hay migración. Apagar el enfoque las sacaría del esquema y pediría una migración que borra columnas, y no hace falta.
2. `crop: false` solo no alcanza: el cajón de Payload 3.93 manda el recorte igual (por defecto, la foto entera) aunque la herramienta esté oculta. Con recorte en la petición, Payload guarda el resultado de recortar en lugar del procesado: con el recorte sin cambiar deja los bytes originales (con el GPS y el tamaño completo), con uno de verdad se salta el tope de 2000 píxeles, y recorta sobre los píxeles sin girar (una foto de teléfono en vertical sale de costado). Por eso se descarta también en el servidor.
3. Tests en `tests/integracion/medios-procesados.test.ts`: recorte sin tocar con enfoque, solo enfoque, recorte de verdad, foto vertical con orientación de EXIF, y guardar de nuevo una foto ya subida (con el recorte sin tocar y con uno de verdad). En todos: sin metadatos, 2000 de ancho como mucho, derecha, y el enfoque guardado. Los 4 que fallan sin el arreglo y la rotura a mano (sin el hook, con `crop: false`) están en el informe.
**Por qué:** S3 pedía que ninguna foto llegue al sitio con el lugar donde se sacó, y el cajón del panel, que se les muestra a las clientas, lo salteaba (hallazgo N1 de la segunda revisión).
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (saca la herramienta de recortar del panel: la clienta ya no puede recortar una foto desde ahí, solo mover el punto de enfoque)

## D106: Fechas escritas a mano en formatos poco comunes siguen corriéndose (N3 de la segunda revisión), diferido (2026-12-21)

**Qué:** Con `displayFormat: "dd/MM/yyyy"` las formas comunes que escribe una persona (`05/03/2027`, `5/3/2027`, `05/03/27`) se leen bien. Quedan tres que react-datepicker 7.6.0 resuelve con su alternativa `new Date(texto)` y que corren el día: `5/3/27` (sin ceros y con año de dos cifras) da el 3 de mayo, `05-03-2027` da el 3 de mayo y `2027-03-05` da el 4 de marzo. No se arreglan en esta rama.
**Por qué:** ya pasaba antes de la tanda (toda forma caía en la misma alternativa), el campo muestra el resultado al salir y el arreglo necesita probarse en un navegador. Una salida posible: pasar un arreglo de formatos en `dateFormat` por `admin.date.overrides`, rama de react-datepicker que no tiene esa alternativa.
**Quién:** [Decidido por Axs el 2026-12-21, a confirmar por Fabricio] (dejarlo para después)
