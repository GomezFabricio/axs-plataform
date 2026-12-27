# Decisiones: sitio a medida de un negocio de decants

Registro append-only. Cada entrada dice qué se decidió, por qué y quién lo decidió. Marcas:
**[Decidido por Fabricio el 2026-12-20]**; **[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]**
para las decisiones de producto de este diseño; **[Propuesta]** para las técnicas. Las secciones citadas
son las de `diseño.md`; las decisiones de otros expedientes dicen de cuál son («el 4b» es el molde de
perfumerías, «el proyecto 4» el de marca personal).

---

## D1: El enfoque es un sitio a medida con su aplicación propia (2026-12-20)

**Qué:** la aplicación vive en `sites/perfumerias/decants`, una carpeta neutral porque el nombre del
negocio está pendiente. Reusa `packages/secciones` y la colección `productos`, como Casa Benítez. El
nombre y el logo se cargan desde el panel, así cambiarlos no pide rediseño. Se descartaron el molde
genérico `perfumes` con ajustes y extender la aplicación de Casa Benítez (sección 4).
**Por qué:** el cliente contrató el plan a medida, que es el único que admite secciones exclusivas,
tipografía y paletas propias y el lujo; Casa Benítez es la demo de Axs y una aplicación a medida sirve un
solo cliente.
**Quién:** [Decidido por Fabricio el 2026-12-20]

## D2: Lo que se suma al producto compartido (2026-12-20)

**Qué:** en la colección compartida `productos`, para que lo aprovechen los otros sitios del rubro:
«para cuándo» con momento (día, noche) y estación; el número de botella (por ejemplo B07); una segunda
foto (el decant junto a la botella); notas simples (2 o 3) aparte de las notas completas.
**Por qué:** son los datos de la prueba y de la guía por clima y ocasión del brief, y cualquier
perfumería de decants los va a necesitar.
**Quién:** [Decidido por Fabricio el 2026-12-20]

## D3: Secciones propias, catálogo, ficha y opiniones (2026-12-20)

**Qué:** tres secciones propias: «Qué es un decant», «Cómo pedir» (tres pasos) y «Combos», que nace
oculta. Catálogo con filtros por casa, momento y estación. Ficha con las dos fotos, las notas, para
cuándo, «Botella B07», las presentaciones con precio (decant de 5 ml, decant de 10 ml, frasco cerrado) y
WhatsApp con «vi el sitio…». Opiniones ocultas hasta tener opiniones reales.
**Por qué:** es la estructura del brief (sección 9) con su ángulo, y las reglas del brief prohíben
opiniones inventadas.
**Quién:** [Decidido por Fabricio el 2026-12-20]

## D4: Los choques del brief con las reglas de Axs (2026-12-20)

**Qué:** Hanken Grotesk en lugar de Inter; DM Serif Display para los títulos; fondo casi blanco con un
leve tinte verde en lugar del hueso; verde botella `#1E3B34` como único acento, con el ámbar solo en el
líquido de las fotos.
**Por qué:** Inter está prohibida, el hueso cae en la familia de color prohibida y dos acentos rompen la
regla de un solo acento (`docs/anti-ia-principios.md`, secciones 1 a 3).
**Quién:** [Decidido por Fabricio el 2026-12-20]

## D5: Fotos de producto generadas con IA, provisorias (2026-12-20)

**Qué:** cambio sobre el brief («el producto siempre es real en foto o video propio»): mientras no haya
fotos reales, las fotos de producto se generan con IA de forma provisoria.
**Por qué:** las fotos reales llegan en diciembre (celular) y enero (cámara), y el sitio se construye
antes.
**Quién:** [Decidido por Fabricio el 2026-12-20]

## D6: El lujo, opcional, con video filmado en la pasarela (2026-12-20)

**Qué:** la sección de lujo del sitio es la pasarela de productos con el video filmado de la apertura y el
fraccionado de una botella. Es opcional.
**Por qué:** es la prueba número 2 del brief, y un video real es lo único que la prueba.
**Quién:** [Decidido por Fabricio el 2026-12-20]

## D7: La regla de las fotos con IA (2026-12-20)

**Qué:** las fotos generadas se usan solo como foto 1 de un producto (la ficha y la tarjeta) y van marcadas
como ilustrativas en el panel y en el sitio, con un texto que sale del CMS. Nunca en la foto de prueba ni
junto al número de botella: sin foto real de prueba, esa parte no se muestra. El sitio no se publica con
fotos generadas sin marcar. Cada foto tiene en el CMS un campo que dice si es generada, y una regla de
publicación (más las de cada guardado de productos y de fotos, y el filtro del endpoint) lo hace cumplir
(sección 16).
**Por qué:** el ángulo del negocio es la prueba, y una foto generada no prueba nada. Generar el frasco de
una marca real (Lattafa, Armaf…) puede deformar su etiqueta o sugerir algo que no es.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D8: La foto generada es un frasco sin etiqueta ni marca (2026-12-20)

**Qué:** la imagen provisoria muestra un frasco de perfume sin etiqueta, sin logo y sin texto legible, con
el color del líquido de ese perfume, en el mismo estudio para los diez.
**Por qué:** es la consecuencia del motivo de D7: una imagen que reproduce la etiqueta de una marca ajena
inventa una foto del producto y usa una marca que el negocio no puede usar (el brief prohíbe sus logos).
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D9: La regla de las fotos generadas vale para toda la plataforma (2026-12-20)

**Qué:** las reglas de D7 corren para todo molde, y toda sección que dibuja la foto de un producto
(catálogo, destacados, promociones, la versión estática del lujo) muestra la leyenda cuando la foto está
marcada. Ninguna foto de hoy está marcada: nada cambia para Sabrina, Acosta ni Casa Benítez.
**Por qué:** la marca es de la foto y no del sitio; una regla solo para este molde dejaría que otro sitio
muestre la misma foto sin marcar.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D10: La marca vive en `medios` y solo Axs la apaga (2026-12-20)

**Qué:** `medios.esGenerada`, casilla apagada por defecto, rótulo «Generada con IA». La enciende quien
puede editar la foto; la apaga solo quien tiene `clientas.editar`. No se marca una foto que ya está en uso
fuera de la foto 1 de un producto. Las generadas las sube Axs.
**Por qué:** la misma foto puede usarse en varios lugares y la marca tiene que acompañarla; si el cliente
pudiera apagarla, la regla dependería de que no lo haga. La comprobación pregunta por un permiso, no por
un rol (CLAUDE.md).
**Quién:** [Propuesta]

## D11: El catálogo compartido se extiende, no se copia (2026-12-20)

**Qué:** la sección compartida `catalogo` suma grupos de filtros configurables (`gruposDeFiltros`, por
defecto género y familia), el ocultado de presentaciones sin precio (`presentacionesSinPrecio`, por
defecto «a consultar») y una ficha que muestra los campos nuevos cuando el producto los tiene. No se crea
una exclusiva `decantsCatalogo`.
**Por qué:** cualquier perfumería de decants del plan genérico va a pedir lo mismo, y una exclusiva
copiaría la grilla, el «ver más», la ficha, los filtros y sus tests. Con los valores por defecto iguales al
comportamiento de hoy, Acosta y Casa Benítez no cambian.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D12: Tipos y validaciones de los campos nuevos (2026-12-20)

**Qué:** `notasSimples` es una lista de 0 a 3 notas de hasta 24 caracteres, sin repetirse;
`paraCuando` tiene `momentos` (`dia`, `noche`) y `estaciones` (las cuatro) como selecciones múltiples y
una `frase` opcional de 60; «todo el año» se carga con las cuatro estaciones; `numeroDeBotella` es texto
de hasta 8, en mayúsculas, con la forma `^[A-Z]{1,3}[0-9]{1,4}$`; `imagenDePrueba` es una foto del mismo
cliente, nunca generada. Las etiquetas de momento y estación viven en `cms-client` y viajan en el
contrato (sección 6.1).
**Por qué:** los filtros necesitan valores fijos (como D4 del 4b para género y familia); la frase deja
que los socios lo digan con sus palabras («Día · oficina»); el formato del número es el de la etiqueta.
**Quién:** [Propuesta]

## D13: Cambiar de botella pide cambiar la foto de prueba (2026-12-20)

**Qué:** si cambia `numeroDeBotella` y la foto de prueba sigue siendo la misma, el guardado se rechaza:
hay que subir la foto de la botella nueva o quitar la anterior.
**Por qué:** una foto de prueba de una botella que ya no está en uso es justo lo que el negocio promete
que no pasa.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D14: Género y familia pasan a opcionales (2026-12-20)

**Qué:** dejan de ser obligatorios en la colección y llegan nulos en el contrato. Sin ellos, la tarjeta
no muestra la familia y el producto solo aparece con «Todos» de ese grupo de filtros.
**Por qué:** el brief los deja pendientes, el diseño tiene que funcionar sin ellos, y cargar un valor
inventado para cumplir con un obligatorio es lo que el negocio no hace. La alternativa (obligatorios, con
un mapeo que propone Axs y confirma el cliente) no toca el contrato compartido pero frena la carga del
catálogo.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D15: La migración se parte y su vuelta atrás no pierde datos (2026-12-20)

**Qué:** una migración por tabla (productos, medios, bloques del catálogo con sus versiones), todo nulo o
con el valor de hoy por defecto. La bajada se niega si hay datos en los campos nuevos, género o familia
nulos, o fotos marcadas, y dice cuántos. Un test compara el contenido publicado de Acosta y Casa Benítez
antes y después, sin las claves nuevas. Primero se despliega el CMS y después los sitios.
**Por qué:** el patrón de D39, D53 y D55 del 4b, y la prueba de que lo compartido no cambia para quien ya
lo usa.
**Quién:** [Propuesta]

## D16: Clave de molde y slug neutros: `decants` (2026-12-20)

**Qué:** el molde se llama `decants` y el cliente en el CMS tiene el slug `decants`. Las exclusivas llevan
el prefijo del molde (`decantsQueEs`, `decantsComoPedir`, `decantsCombos`) y sus anclas son `queEs`,
`comoPedir` y `combos`.
**Por qué:** el nombre visible es contenido y está pendiente; el slug es un identificador (y mañana el
subdominio) que no debería cambiar cuando el negocio elija «Posta», «Testigo» o «Vidriera».
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D17: «Qué es un decant» es obligatoria y va segunda (2026-12-20)

**Qué:** el molde la lista en `obligatorias` y en `alPrincipio`, detrás de la portada. La portada no dice
«decant». La sección tiene dos variantes: con foto y sin foto (`definicion`), la de partida mientras no
haya fotos reales.
**Por qué:** el brief pide explicar «decant» la primera vez que aparece; con el orden en manos del cliente,
la única forma de asegurarlo es que la explicación vaya siempre antes del catálogo.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D18: La vista previa se copia por cuarta vez; conviene mudarla antes (2026-12-20)

**Qué:** el sitio copia de Casa Benítez `LenisProvider`, `lib/vistaPrevia.ts`, `lib/vistaEnVivo.ts` y los
handlers de la vista previa, como hizo Casa Benítez con Sabrina (D36 del 4b). Se recomienda hacer antes, como
cambio aparte, la mudanza que D36 dejó anotada.
**Por qué:** cuatro copias del mismo código de seguridad de la vista previa (Sabrina, la aplicación
genérica, Casa Benítez y este sitio) multiplican lo que hay que corregir en cada arreglo.
**Quién:** [Propuesta]

## D19: Qué secciones del catálogo entran al molde (2026-12-20)

**Qué:** el molde lista `portada`, las tres exclusivas, `catalogo`, `promociones` (oculta), `faq`,
`testimonios` (oculta), `enlaces` y `pasarelaDeProductos`. No lista `marcas`, `destacados`, `local`,
`productoEstrella` ni `contacto`. Nace con seis visibles: portada, qué es un decant, catálogo, cómo pedir,
preguntas y contacto (`enlaces`).
**Por qué:** una franja de «casas que trabajamos» con Lattafa o Armaf se lee como distribución oficial;
con diez perfumes el catálogo ya es la vidriera; no hay local; el lujo pedido es la pasarela; un
formulario de contacto es un paso de más para quien ya iba a escribir por WhatsApp.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D20: Los filtros y su umbral (2026-12-20)

**Qué:** el catálogo de este sitio filtra por casa, momento y estación (D3). La casa se agrupa sin
mayúsculas, tildes ni espacios. Los grupos se combinan, con un valor por grupo. El umbral de los filtros
baja de 9 a 6 productos activos para todo catálogo.
**Por qué:** con diez perfumes que se desactivan cuando se termina una botella, el umbral de 9 haría
aparecer y desaparecer los filtros según el stock, y la guía por clima y ocasión es lo que la competencia
no tiene. Acosta y Casa Benítez tienen 18 productos y no cambian.
**Quién:** filtros, [Decidido por Fabricio el 2026-12-20]; el umbral, [Decidido por Axs el 2026-12-20, a
confirmar por Fabricio]

## D21: Las palabras prohibidas van en el `PRODUCT.md`, no en el panel (2026-12-20)

**Qué:** la lista del brief («100 % originales», «garantizado», «dupe», «imperdible», etc.) y las del
proyecto quedan en el `PRODUCT.md` del sitio y en la lista de chequeo antes de publicar. El panel no las
rechaza.
**Por qué:** varias dependen del contexto («últimas unidades» vale si el stock lo respalda) y un filtro de
palabras en el panel rechazaría textos legítimos. Si el cliente las usa seguido, se reconsidera.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D22: Una presentación sin precio no se ve en este sitio (2026-12-20)

**Qué:** el catálogo de este sitio usa `presentacionesSinPrecio: "ocultar"`, que aplica el endpoint: una
presentación sin monto no llega y un producto sin ninguna con precio no llega a la sección. Las etiquetas
se cargan en minúscula («decant de 10 ml») y la ficha las muestra con mayúscula inicial por CSS.
**Por qué:** «el producto sin precio de 10 ml no muestra esa presentación», y el sitio no decide qué se ve
(como la vigencia de una promoción, D41 del 4b). La minúscula deja que el mensaje de WhatsApp se lea como
el del brief.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]; cómo se aplica, [Propuesta]

## D23: Sin foto real de prueba, no se muestra el número de botella (2026-12-20)

**Qué:** el número de botella se dibuja solo en la leyenda de la foto de prueba («Botella B07»). Sin foto
de prueba no hay bloque de prueba, tampoco el número.
**Por qué:** la regla de D7 dice que una foto generada nunca va junto al número de botella; el número
suelto al lado de una foto ilustrativa se leería como si esa fuera la botella.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D24: La ficha no tiene dirección propia (2026-12-20)

**Qué:** la ficha sigue siendo el diálogo del catálogo, sin una dirección por perfume para compartir desde
Instagram. Queda como pregunta abierta para Fabricio.
**Por qué:** una dirección por perfume pide un campo de slug en el producto, rutas, metadatos y sitemap,
y no está en lo aprobado. Es probable que el negocio la quiera para sus historias.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D25: El mensaje de WhatsApp y el marcador `{casa}` (2026-12-20)

**Qué:** todo WhatsApp del sitio empieza con «Hola, vi el sitio». La consulta de una presentación dice
«Hola, vi el sitio y quiero consultar por el {producto} de {casa}, {presentacion}.»; el marcador `{casa}`
se suma al armado compartido del mensaje y uno sin `{casa}` sigue igual. Los combos usan `{combo}`.
**Por qué:** «vi el sitio» es lo que los socios anotan como origen (el brief, sección 10), y el ejemplo
del brief nombra la casa («el 9pm de Afnan»).
**Quién:** «vi el sitio» y el mensaje, [Decidido por Fabricio el 2026-12-20]; el marcador, [Propuesta]

## D26: Los combos son un bloque del sitio y nacen ocultos (2026-12-20)

**Qué:** cada combo tiene nombre, ocasión, exactamente tres perfumes del cliente, precio y foto opcional
(nunca generada). El endpoint no entrega un combo con un perfume inactivo; sin ninguno, la sección no se
dibuja. Su precio pasa por publicar.
**Por qué:** los combos son pocos y cambian poco; una colección propia sería más de lo que piden. Que
nazcan ocultos es de D3.
**Quién:** que nazcan ocultos, [Decidido por Fabricio el 2026-12-20]; su forma, [Decidido por Axs el
2026-12-20, a confirmar por Fabricio]

## D27: La paleta `decantsBotella`, sin secciones invertidas (2026-12-20)

**Qué:** una paleta clara con los colores de D4, medida con la matriz de D83 del proyecto 4: todos los
pares pasan, el más justo es `textoTenue` sobre `fondoTenidoIntenso` con 4,95:1 (sección 12.1). El fondo
tiene tono 157° en OKLCH, lejos de los cremas prohibidos (82° a 85°). El ámbar no es un token. El «verde
botella en secciones fuertes» del brief se resuelve con los botones, el logotipo, el título de la portada
y el fondo de las fotos de prueba, no con secciones de fondo verde.
**Por qué:** una sección verde botella en una página clara es una sección invertida, y las reglas anti-IA
piden una sola modalidad de tema por página (sección 3).
**Quién:** los colores, [Decidido por Fabricio el 2026-12-20]; los valores y las secciones sin invertir,
[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D28: Una segunda paleta oscura, a decidir por Fabricio (2026-12-20)

**Qué:** se propone `decantsNoche`, una página entera oscura de verde (fondo `#14231F`), con el acento en
el mismo verde llevado a claro (`#A8CDBE`), medida: pasa la matriz, el par más justo da 4,96:1 (sección
12.2). Sin el sí de Fabricio, el molde nace con una sola paleta.
**Por qué:** el modelo de negocio pide dos o tres paletas pensadas para un sitio a medida (sección 2.2),
pero el acento fijado (`#1E3B34`) sobre un fondo oscuro da 1,34:1, así que la oscura cambia la claridad
del acento, y eso lo decide Fabricio.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D29: La tipografía se carga como en Casa Benítez (2026-12-20)

**Qué:** DM Serif Display y Hanken Grotesk con `next/font/google`. DM Serif tiene un solo peso:
`font-synthesis: none` apaga la negrita inventada, y la fuente se usa en títulos de 28 px o más y en el
nombre del perfume de la ficha.
**Por qué:** las secciones piden 500 y 600 en los títulos, y un corte de cartel se empasta en tamaños
chicos. Casa Benítez resolvió lo mismo con Libre Caslon Display.
**Quién:** las fuentes, [Decidido por Fabricio el 2026-12-20]; cómo se cargan y usan, [Propuesta]

## D30: El logotipo se dibuja con el nombre y la gota va en verde (2026-12-20)

**Qué:** sin logo cargado, la cabecera propia del sitio dibuja el nombre en DM Serif Display con la gota
final como un círculo de CSS en el acento, y debajo el descriptor del pie («Decants · Formosa»). Con logo
cargado, dibuja la imagen. El panel ofrece el logo a los moldes que lo declaran (`Molde.ofreceLogo`), no
solo a los genéricos. El ícono de la pestaña es la gota sola.
**Por qué:** así cambiar el nombre es cambiar un texto, sin rediseño (D1). La gota va en verde porque el
ámbar queda solo en el líquido de las fotos (D4).
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]; `ofreceLogo`, [Propuesta]

## D31: El video filmado entra en la pasarela con cuatro ajustes (2026-12-20)

**Qué:** cada diapositiva es una botella: entrada (la botella sellada), tramo central (la apertura y el
fraccionado) y salida. Entrada y tramo central suman 4,6 s o menos para entrar en el límite de 5 s de
D64 del 4b, así que el fraccionado se acelera, en una sola toma y sin cortes, con una nota del CMS que lo
dice. El póster es el último cuadro del tramo central (el decant junto a la botella), y el manifiesto suma
un cuadro de inicio opcional para no saltar del final al principio al arrancar. La pasarela no muestra el
número de botella.
**Por qué:** un corte entre la botella sellada y el decant lleno es lo único que haría dudar de la prueba;
acelerar no esconde nada. El póster tiene que ser la prueba porque la pasarela se detiene en él. El video
es de una apertura y la botella en uso cambia con el tiempo.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]; el cuadro de inicio, [Propuesta]

## D32: La portada pide una foto real para publicar (2026-12-20)

**Qué:** como la portada es obligatoria, necesita foto y no puede usar una generada (D7), el sitio no se
publica hasta tener al menos una foto real para la portada. «Qué es un decant» usa la variante sin foto
mientras tanto.
**Por qué:** es lo que se sigue de la regla de las fotos; una foto de celular alcanza, y llegan en
diciembre.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D33: El catálogo real se carga en el panel, no en el repo (2026-12-20)

**Qué:** los diez perfumes con sus precios los cargan los socios con Axs desde el panel. Los tests y los
datos de desarrollo usan productos inventados, como Casa Benítez.
**Por qué:** los precios y el catálogo son datos del cliente que cambian todos los meses; el repo no
tiene por qué guardarlos ni seguirlos.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D34: Ningún parámetro ni permiso nuevo, y el puerto 3105 (2026-12-20)

**Qué:** el cambio no declara parámetros (el umbral de los filtros es una regla del diseño) ni permisos
(desmarcar una foto generada usa `clientas.editar`). El sitio se verifica en el puerto 3105.
**Por qué:** no hay decisiones de negocio que cambien sin cambiar el producto; 3102, 3103 y 3104 ya los
usan la aplicación genérica, la comparación de Sabrina y Casa Benítez.
**Quién:** [Propuesta]

## D35: Las fotos provisorias son del fabricante, solo en la vista previa local (2026-12-20)

**Qué:** hasta que existan fotos propias, cada perfume usa una foto del fabricante o de una tienda
grande, descargada a una carpeta que git ignora (`.superpowers/sdd/decants/fotos-provisorias/`, con
sus fuentes en `fuentes.md`). Se usan solo en la vista previa local, en la tarjeta y la ficha. Nunca
como foto de prueba (decant junto a su botella) y nunca junto al número de botella. No entran al repo
ni se publican.
**Por qué:** Fabricio pidió «Genera tus imagenes, yo luego las cambio por reales. Si no puedes generar
imagenes, busca esos perfumes en internet y descarga las imagenes para usarlas». No hay herramienta
para generar imágenes en esta sesión. Las fotos del fabricante son de terceros: sirven para ver el
sitio, no para publicarlo sin permiso, y tampoco prueban «la botella a la vista».
**Costo si está mal:** si se quisiera publicar con ellas, hay que pedir permiso a cada marca o
reemplazarlas por fotos propias, que es lo que ya está previsto.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D36: Tres respuestas a la lectura del constructor (2026-12-20)

**Qué:** la lectura del diseño como quien lo va a construir dejó cinco dudas; estas tres se resuelven así:
- **Género y familia (precisa D14):** pasan a opcionales solo en los productos del sitio de decants. En los
  moldes genéricos siguen obligatorios, y una regla al guardar lo hace cumplir.
- **El umbral de los filtros (precisa D20):** baja a 6 solo en el sitio de decants. Los genéricos siguen
  con 9.
- **La vista previa:** lo que el sitio comparte con Sabrina, los genéricos y Casa Benítez para la vista
  previa se copia otra vez, como ya dice la sección del diseño que habla de la cuarta copia.
**Por qué:** con el umbral en 6 para todos, cada perfumería genérica nueva mostraría filtros con sus seis
productos de ejemplo; con género opcional para todos, los sitios genéricos que ya existen podrían recibir
un producto sin género. Pasar la vista previa a un paquete compartido toca tres sitios que no son parte de
este cambio.
**Costo si está mal:** la copia de la vista previa se paga al arreglar un error en cuatro lugares; queda
como seguimiento.
**Quién:** [Propuesta]

## D37: `decantsNoche` entra (resuelve D28) (2026-12-20)

**Qué:** el sitio nace con dos paletas, `decantsBotella` (clara) y `decantsNoche` (oscura, como la propone
D28). La regla de que todo sitio tenga una paleta oscura quedó en el modelo de negocio y en D86 del molde
de marca personal.
**Por qué:** Fabricio: «Si quiero la sunga paleta osucra, todos los sitios deberian tenerlo.»
**Quién:** [Decidido por Fabricio el 2026-12-20]

## D38: La vista previa local usa los diez perfumes del brief, desde un archivo fuera de git (2026-12-20)

**Qué:** la carga del sitio de decants (`cms:seed`) mira la carpeta de las fotos provisorias (D35). Si tiene un `catalogo.json`
(nombre, casa, notas simples, para cuándo y precio de 5 ml de los diez perfumes del brief, escrito a mano desde su sección 8), carga
esos diez con sus fotos; si no, carga los perfumes inventados de los datos de prueba (D33). El archivo vive al lado de las fotos,
fuera de git. Los tests nunca miran la carpeta. Ningún perfume lleva foto de prueba ni número de botella.
**Por qué:** D35 pide las fotos de los perfumes reales en la vista previa local, y D33 deja el catálogo real fuera del repo; un
archivo fuera de git cumple las dos.
**Costo si está mal:** si Fabricio prefiere ver los inventados, se borra el archivo y la carga vuelve a ellos sin tocar código.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D39: Las fotos del fabricante se cargan marcadas como ilustrativas (2026-12-20)

**Qué:** en la vista previa local, la carga sube las fotos provisorias con la marca «Generada con IA» encendida, aunque no son
generadas sino del fabricante. Así el sitio les pone «Imagen ilustrativa» debajo y las reglas las dejan fuera de la prueba y de toda
sección que no sea la foto del producto.
**Por qué:** la marca es lo que el sistema usa para decir «esta foto no es nuestra»; la leyenda («Todavía no tenemos la foto de esta
botella...») es exacta para una foto del fabricante, y D35 pide que nunca vayan como prueba ni junto al número. El rótulo del panel
queda impreciso solo para estas fotos, que nunca salen de la máquina local.
**Costo si está mal:** si se quiere distinguir «generada» de «de terceros», hace falta un segundo valor en el campo, con su migración.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D40: Las fotos generadas de Acosta y Casa Benítez se marcan (2026-12-20)

**Qué:** responde la duda de la sección 25 del diseño. Las cargas de muestra marcan como generadas las fotos de producto que salen de
`sites/genericos/public/muestrario/perfumes/` (las que produce con IA la tarea 14 del 4b); los degradés de respaldo no se marcan. Va
en una tarea propia, después de la que prueba que Acosta y Casa Benítez no cambian.
**Por qué:** la regla de D9 es que la plataforma nunca muestra una foto generada sin marcar, en ningún sitio; una demo que dice ser
demo no es excepción. Hoy esa carpeta está vacía, así que nada visible cambia hasta que lleguen las fotos.
**Costo si está mal:** Acosta y Casa Benítez muestran «Imagen ilustrativa» debajo de cada producto; sacarlo es volver la carga atrás.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D41: El límite de 5 segundos de la pasarela se mantiene con el video filmado (2026-12-20)

**Qué:** responde el riesgo 6 del diseño. Si el fraccionado no entra en 3,6 s, se acelera más, en la misma toma y sin cortes; el
botón de pausa que dejaría correr el video entero (la alternativa de D64 del 4b) no se construye en este cambio. Se vuelve a mirar con
el material real.
**Por qué:** el límite de D64 del 4b vale para todo lo que arranca solo, y acelerar no esconde nada; un corte sí (D31).
**Costo si está mal:** si el video acelerado se ve apurado, se suma el botón de pausa en un cambio aparte.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D42: La marca es «foto ilustrativa», no «generada con IA» (corrige D39) (2026-12-20)

**Qué:** la casilla de las fotos pasa de `esGenerada` («Generada con IA») a `esIlustrativa` («Foto ilustrativa
(generada con IA o de un tercero)»). Cubre las dos clases de foto que no son propias: las generadas y las del
fabricante. Las reglas no cambian: se muestra la leyenda «Imagen ilustrativa», nunca sirve como foto de prueba y
no se publica en la portada.
**Por qué:** D39 marcaba las fotos del fabricante como «Generada con IA», y no lo son: el panel diría algo falso
sobre una foto.
**Costo si está mal:** ninguno en datos: la casilla todavía no existe.
**Quién:** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D43: La base de las comparaciones y lo que decidió la tarea 1 (2026-12-22)

**Qué:** la base de las comparaciones de Acosta y Casa Benítez es `5772c41`, el commit anterior a la tarea 1. La tarea 1 (los
campos de decants de `productos`) fijó, además de lo que dice el plan:
- Su migración es `20261222_132643_decants_productos`. Deja `genero` y `familia` con `NOT NULL`: soltarlo va en la tarea 4, con
  el `required` de la colección (H3 del preflight).
- Como las otras de la tanda, su `down()` empieza con `comprobarQueLaTandaPuedeBajar`, y su negativa propia
  (`comprobarQueNingunProductoTengaDatosDeDecants`: dice cuántos productos y qué datos) entró primera a `NEGATIVAS`, así el mensaje
  de sus datos sale antes que el de «hay productos». Pasa a ser la primera que baja, la que mueve la comprobación de D57 del 4b
  (H2 del preflight).
- La frase de «para cuándo» con raya larga se rechaza con `La frase no puede llevar raya larga. Usá un punto, una coma o dos
  puntos.` (el diseño no daba el texto).
- Cambiar de botella se juzga contra lo guardado: poner el número por primera vez con una foto de prueba ya puesta cuenta como
  cambio y pide la foto de esa botella (lo dice la letra de D13: «si cambia `numeroDeBotella`»).
- Los tipos de DP2 se llaman `MomentoDelDia` y `EstacionDelAnio`: `Momento` ya es un tipo del contrato (un momento del producto estrella).
**Por qué:** el plan pide anotar la base al empezar; las demás son lo que el código obligó a elegir sin que el diseño lo dijera.
**Quién:** [Propuesta]

## D44: Lo que decidió la tarea 2, la marca de las fotos (2026-12-22)

**Qué:** además de lo que dicen el plan, D42 y los rulings M1, M4, M5 y L4 del preflight, la tarea 2 fijó:
- La migración es `20261222_135847_decants_medios`. La columna es `es_ilustrativa boolean DEFAULT false`, sin `NOT NULL`: es la
  sentencia que genera Payload para una casilla (no es `required`), y con ella `migrate:create` dice que no hay cambios. Toda foto
  de antes queda en `false` y todo lector pregunta por `true`. Es la última registrada: su negativa
  (`comprobarQueNingunaFotoEsteMarcada`) entró primera en `NEGATIVAS`, y la de la tarea 1 conserva su comprobación de la tanda.
- `lugaresDondeSeUsaLaFoto` recorre los documentos con `recorrerCampos` y no con `rutasDeArchivo`: `lugarDe` necesita la ruta con
  el índice de la sección (`secciones.2.imagen`) y las de `rutasDeArchivo` no lo llevan. Cuenta los mismos campos que la guardia de
  borrado (los de archivo que apuntan a `medios`). `lugarDe` pasó a `secciones/reglas/lugarDe.ts` y `avisos.ts` la reexporta.
- La línea «Ilustrativa» del selector de fotos no sale de `CeldaDeMiniatura` (es la de la miniatura de un video): es una celda
  nueva, `CeldaDeFoto`, sobre la columna `filename` de `medios`, que dibuja la celda de Payload y debajo la línea. Se registra
  declarando `filename` en los campos de `medios` (Payload lo fusiona con el suyo y no cambia el esquema) y regenerando el mapa de
  importación.
- Payload escribe el archivo nuevo y borra el anterior antes de correr `beforeChange`: un pedido que reemplaza el archivo y marca
  una foto en uso, o que la desmarca sin poder, se rechazaría con el sitio ya sin su archivo. Por eso las dos reglas también corren
  en `beforeOperation` cuando el pedido trae un archivo (`juzgarLaMarcaAntesDeReemplazarElArchivo`), y solo responden a quien podría
  editar esa foto.
- El texto de ayuda de la casilla dice: «Marcala si no es una foto real del producto. El sitio la muestra con una leyenda y solo
  puede ser la foto de un producto. Solo Axs puede sacarle la marca.»
**Por qué:** lo que el código obligó a elegir sin que el plan lo dijera.
**Quién:** [Propuesta]

## D45: Lo que decidió la tarea 3, ninguna foto ilustrativa en una sección al publicar (2026-12-22)

**Qué:** además de lo que dicen el plan, D42 y los rulings M1, M5 y el par T3 con T11 del preflight, la tarea 3 fijó:
- La regla (`reglaDeLasFotosIlustrativas`, en `reglas/publicacion.ts`) no recorre `rutasDeArchivo`: usa `referenciasDe` sobre
  `CAMPOS_DEL_SITIO` (los ajustes y la lista de secciones, en `reglas/referencias.ts`), porque la regla es una función pura sin la
  colección a mano y `lugarDe` necesita la ruta con el índice de la sección (`secciones.2.imagen`), que las de `rutasDeArchivo` no
  llevan. `Referencia` suma `etiqueta` (el nombre del campo en el panel) para nombrar el lugar de un campo suelto, como pide M5. Un
  test fija que los campos de foto de `CAMPOS_DEL_SITIO` son los mismos que los de la colección `sitios`.
- Mira todo el documento, también las secciones ocultas y los ajustes: no filtra por `visible`. Un mensaje por foto (una galería con
  dos fotos marcadas da dos, cada uno con su ruta); la vista al costado los junta con `new Set`.
- `armarContextoDePublicacion` llena `fotosIlustrativas` con una sola consulta a `medios` (`id in <las que nombra el sitio>` y
  `esIlustrativa = true`), con `overrideAccess: true` y la petición de la operación; sin fotos nombradas no consulta. Una foto
  marcada por SQL después de usarla frena igual la próxima publicación.
- La vista al costado no suma código: `avisosDeVistaPrevia` ya llama a `incumplimientosDePublicacion`, así que el contexto basta.
- La foto 1 de un producto marcada no cuenta (los productos no son del documento del sitio) y un borrador con la foto marcada se
  guarda: la regla vale solo al publicar.
- Un sitio de Casa Benítez de prueba con tres secciones visibles baja el mínimo del molde a tres mientras corre el test
  (`conElMoldeCambiado`), para no armar una cuarta sección que el test no necesita.
- La sección 21 y la sección 16 del diseño pasan a «ilustrativa» en los mensajes que faltaban (M1).
**Por qué:** lo que el código obligó a elegir sin que el plan lo dijera.
**Quién:** [Propuesta]

## D46: Lo que decidió la tarea 4, el producto extendido en el contrato (2026-12-22)

**Qué:** además de lo que dicen el plan, D42 y los rulings H1, H3 y M2 del preflight, la tarea 4 fijó:
- Su migración es `20261222_144416_decants_genero_y_familia`, la última registrada. Suelta el `NOT NULL` de `genero` y `familia` junto
  con el `required` de la colección (H3). Su `down()` empieza con `comprobarQueLaTandaPuedeBajar`, y su negativa propia
  (`comprobarQueNingunProductoTengaGeneroOFamiliaSinElegir`) entró primera en `NEGATIVAS`: se niega si algún producto tiene el
  género o la familia sin elegir, y dice cuántos productos. El mensaje no es el de «datos que se perderían» de la tabla del plan:
  acá no se pierde nada, lo que falla es volver a hacer obligatorio un campo vacío, así que dice `el género o la familia sin
  elegir (volverían a ser obligatorios). Elegilos a mano antes de revertir: la migración no inventa ningún valor.` [Decidido por Axs
  el 2026-12-22, a confirmar por Fabricio]
- La regla `generoYFamiliaSegunElMolde` busca el sitio del cliente del producto (el que tenga, publicado o en borrador: `limit: 1`)
  y lo deja pasar sin género o sin familia solo si el molde declara `generoYFamiliaOpcionales`. Se juzga sobre el producto
  resultante, así que cambiar cualquier otro campo de un producto que quedó sin género en un molde que ya no lo permite también se
  rechaza. Con los dos elegidos no consulta nada. Dos mensajes, cada uno con su `path`: `Elegí el género del perfume.` y `Elegí la
  familia olfativa del perfume.`. La descripción de los dos campos en el panel es `Sin este dato, el perfume no aparece al filtrar
  por género.` (y «por familia»), sin el «Opcional.» del diseño (DP4).
- Segunda barrera de la regla (ronda 1 de la revisión): el molde de un sitio puede cambiar después de guardar los productos (Axs
  lo cambia con `clientas.editar`), y desde que la tabla perdió el `NOT NULL` nada más frenaba un género nulo en un molde genérico.
  El hook `productosSinGeneroSegunElMolde` de `sitios` (`beforeChange`, después de los permisos de molde y cliente) rechaza, al crear el
  sitio o al cambiarle el molde, que quede en un molde sin `generoYFamiliaOpcionales` si su cliente tiene algún producto con género o
  familia nulos; corre también con `overrideAccess` y para el actor de sistema, con `path` `molde`, y dice cuántos productos faltan:
  `Este molde pide el género y la familia de cada perfume, y <n> producto(s) del cliente no tiene(n) el género o la familia. Elegí los dos
  en cada uno antes de cambiar el molde.` Guardar un sitio sin cambiar el molde no cuenta nada. El criterio de los moldes que lo permiten
  es uno solo (`elMoldePermiteProductosSinGenero`, `secciones/generoYFamilia.ts`) y lo usan las dos reglas. [Decidido por el orquestador el
  2026-12-22]
- `Molde` suma `ofreceLogo?: true`, `generoYFamiliaOpcionales?: true` y `minimoParaFiltros?: number` (DP3), y `armarMolde` rechaza
  un `minimoParaFiltros` que no sea entero de 2 o más. Ningún molde de hoy los declara: sirven recién al molde de decants (tarea
  12). `ofreceLogo` y `minimoParaFiltros` todavía no los lee nadie.
- El contrato (`ProductoSchema`): `genero` y `familia` nulos; `notasSimples`, `paraCuando`, `numeroDeBotella`, `imagenIlustrativa` e
  `imagenDePrueba` llegan siempre. Los momentos y las estaciones salen en el orden del vocabulario y sin repetir, con la etiqueta
  del contrato. `imagenIlustrativa` es verdadero solo con la foto 1 poblada, del cliente y marcada.
- `aMedioDePrueba` (DP8) es nula si la foto no está poblada, es de otro cliente o está marcada, también en la vista previa y en la
  vista al costado, y nunca una silueta. Es la segunda barrera del endpoint (la primera son los hooks de la colección).
- El mensaje de consulta (DP6): `mensajeDeConsultaPara(plantilla, { producto, casa, presentacion })` y `accionDeConsulta(accion,
  plantilla, valores)`. Un mensaje sin `{casa}` da el mismo texto que antes, y la descripción del campo en el panel nombra el
  marcador nuevo. `mensajeDeConsultaDeCombo` es de la tarea 11.
- Los consumidores que dibujan género o familia aceptan nulos (M2): la línea «familia, género» de la ficha, del protagonista de
  los destacados y de la pasarela sale de `lineaDelPerfume` (con uno solo, dice ese; con ninguno, no hay línea ni coma suelta), la
  tarjeta no dibuja la caja de la familia si es nula, y en los filtros un producto sin el dato no aporta ningún valor y solo pasa
  con «Todos» de ese grupo. La carga de demostración (`ProductoDeDemostracion`) conserva género y familia no nulos: la carga los
  guarda tal cual.
- Los fixtures de perfumes traen las claves nuevas vacías (`notasSimples: []`, `paraCuando` vacío, sin número, sin foto de prueba,
  `imagenIlustrativa: false`) en los 18 productos y en el producto de topes.
**Por qué:** lo que el código obligó a elegir sin que el plan lo dijera.
**Quién:** [Propuesta]

## D47: Lo que decidió la tarea 5, el catálogo extendido y los textos de las fotos (2026-12-22)

**Qué:** además de lo que dicen el plan, D42 y los rulings H1, H2 (b), L1 y los pares T4 con T5 y T5 con T7, T9, T11 y T12 del
preflight, la tarea 5 fijó:
- Su migración es `20261222_152154_decants_catalogo`, la última registrada. Su negativa propia
  (`comprobarQueNingunCatalogoTengaDatosDeDecants`) entró primera en `NEGATIVAS`. Se niega, y dice cuántos **sitios** (no cuántas
  filas: es lo que la persona tiene que ir a arreglar), si alguno tiene, publicado o en una versión, un catálogo con otros grupos que
  género y familia en ese orden, con `ocultar`, o con alguno de los tres textos cargado y distinto del de partida, o unos textos de
  las fotos distintos de los de partida. Vacío y nulo no cuentan (como el texto de la fecha de la promoción). Mensaje:
  `No se puede revertir «<migración>»: <n> sitio(s) tiene(n) datos que se perderían (<qué>). Cambialos a mano antes de revertir: la
  migración no borra nada.`
- Lo que ya existe no cambia sin un `UPDATE` por columna: cada columna nueva nace con el valor por defecto de la colección
  (`presentacionesSinPrecio: aConsultar`, los tres textos de partida y los dos de las fotos), que es lo que Postgres le pone a las
  filas que estaban. Los grupos son filas de una lista y no tienen valor por defecto en la base: `up()` inserta género y familia para
  cada catálogo guardado, publicado y de versiones. El test «su contenido no cambia» compara lo guardado antes de bajar con lo que
  queda después de volver a subir.
- Los textos de las fotos nacen con su texto de partida en todo sitio (valor por defecto del campo), y el armado los entrega vacíos si
  el molde del sitio no ofrece ninguna sección con productos (`elMoldeMuestraProductos`, `TIPOS_CON_PRODUCTOS` en `ajustes.ts`): Sabrina
  y marca personal siguen entregando vacíos, como los textos de los precios. Con la condición del campo, Payload no los pide en esos
  moldes; en perfumes y Casa Benítez se piden al publicar. `AjustesSchema.textosDeFotos` tiene valor por defecto vacío, como
  `textosDePrecios`, para un contenido en caché de antes. Los textos de partida y el resto de los valores (`GRUPOS_DE_FILTROS_DE_PARTIDA`,
  `TEXTOS_DE_PARTIDA_DEL_CATALOGO`, `TEXTOS_DE_LAS_FOTOS_DE_PARTIDA`, `MARCADOR_DEL_NUMERO_DE_BOTELLA`) viven en `catalogo/productos.ts`.
- Un `select` de varias opciones no tiene `maxRows` en Payload 3.93: el tope de tres grupos va en `custom.maximoDeOpciones` y lo
  hace cumplir la regla de cada guardado, que también corre en un borrador. La regla 7 ampliada ahora entiende un `select` de varias
  opciones: cada valor tiene que ser una opción (`Esa opción no está disponible.`), sin repetirse (`Esa opción ya está elegida.`) y no más
  del tope (`Elegí hasta 3 opciones.`). Una lista vacía en un borrador no incumple; al publicar la pide Payload (`required`).
- El texto de la botella lleva `custom.marcadorObligatorio` y la regla de cada guardado lo rechaza sin `{numero}` con el mensaje de la
  sección 21, en un borrador también; vacío no incumple.
- `ContextoDeArmado.molde` lo llena `armarContenidoDeSitio` desde el documento (y `armarVistaPrevia` en la vista previa y en la vista
  al costado), así ningún llamador puede olvidarlo; el mínimo de los filtros es `MOLDES[molde].minimoParaFiltros ?? 9`. Sin grupos
  guardados (un dato guardado saltando las reglas) el catálogo ofrece género y familia.
- La regla de publicación del catálogo cuenta, por sección, `productosConPrecio` si la sección tiene `ocultar` y `productosActivos`
  si no. `productosConPrecio` lo calcula `armarContextoDePublicacion` (una consulta con las mismas condiciones del armado, solo si algún
  catálogo del sitio oculta) con la misma pregunta por el monto que el endpoint (`presentacionConMonto`). Sin el dato, ninguno.
- Las plantillas de perfumes pasan el catálogo con género y familia, el mínimo de siempre y los tres textos de partida; la opción de
  presentaciones sin precio no está en la plantilla (es de la tarea 12).
- La pestaña «Secciones» del editor suma `textosDeFotos` debajo de los textos de los precios.
**Por qué:** lo que el código obligó a elegir sin que el plan lo dijera.
**Quién:** [Propuesta]

## D48: Lo que decidió la tarea 6, la leyenda «Imagen ilustrativa» (2026-12-22)

**Qué:** además de lo que dicen el plan (DP9 y DP10) y el par T4 con T6, la tarea 6 fijó:
- `LeyendaIlustrativa` (`basicos/`) es un `<p>` con el texto corto de `ajustes.textosDeFotos`, en `--texto-tenue`, 13 px, sin fondo ni
  posición; suma `conDetalle` (la segunda línea, para la ficha de la tarea 8), `como` (`p` o `span`) e `id`. Quién decide si se dibuja es
  `hayLeyendaIlustrativa(producto, textos)`: foto marcada, foto que se ve (no silueta ni archivo ausente) y texto no vacío. Ninguna sección
  repite la condición.
- Dentro de un botón un `<p>` no es válido y lo que un botón tiene adentro no se lee aparte de su nombre. La tarjeta del catálogo y la
  fila compacta del protagonista la dibujan como `span` y el botón la lleva en `aria-describedby`; su nombre sigue siendo casa y nombre.
- Dónde va en cada sección: debajo de la caja de la foto en la tarjeta (grilla y tira), el protagonista (su foto grande, en una columna
  con ella solo cuando hay leyenda), la vitrina (grande y chicas) y el producto estrella estático (idem). En las miniaturas de 48 y 64 px
  (las dos listas de precios) y en la foto compacta del protagonista no entra debajo: va en la columna del nombre. En la pasarela va con la
  información del producto, al costado, porque el escenario mide la pantalla.
- La pasarela y el producto estrella la escriben solo cuando el escenario dibuja la foto del CMS (diapositiva sin material, versión
  estática). Con el póster o el video del material, que se produce con el frasco real, no hay foto del CMS que ilustrar. La leyenda de la
  pasarela sigue a la diapositiva que se ve.
- `FichaDeProducto` no se toca: es de la tarea 8.
- Una foto marcada junto a otra sin marcar en la misma fila de la grilla desplaza hacia abajo el texto de la marcada por lo que mide la
  leyenda (unos 26 px). Es la consecuencia de que la leyenda vaya en el flujo, debajo de la foto; cuando los diez productos del sitio de
  decants estén marcados, todos se desplazan igual. [Propuesta] Si molesta con filas mezcladas, la salida es una grilla con subgrilla.
- Comparaciones: Sabrina contra `5772c41` (ruling del orquestador), Acosta (muestrario de perfumes) y Casa Benítez contra la misma base,
  con una captura marcada y otra sin marcar de cada uno.
**Por qué:** lo que el código obligó a elegir sin que el plan lo dijera.
**Quién:** [Propuesta]

## D49: Lo que decidió la tarea 7, los filtros por grupo y la tarjeta con notas simples (2026-12-22)

**Qué:** además de lo que dicen el plan (DP11), la sección 9 del diseño y el preflight (M3: `Lista.tsx` entra en la tarea), la tarea 7 fijó:
- `Filtro` es un `Partial<Record<GrupoDeFiltro, string>>` (sin clave es «Todos» de ese grupo). `useCatalogo(productos, grupos)` recibe los
  grupos que la sección ofrece en ese momento y solo filtra por ellos: si el panel cambia `gruposDeFiltros` con la vista al costado abierta,
  lo elegido en un grupo que ya no se ve no sigue ocultando productos. Tocar «Todos» llama a `soltar()`; elegir y soltar un valor, a
  `elegir(grupo, clave)`.
- El orden de los valores de un grupo es el de aparición (género, familia, casa, como hoy), salvo momento y estación, que salen en el orden
  de su vocabulario («Día» antes de «Noche»; primavera, verano, otoño, invierno), porque el orden de aparición dependería de qué perfume
  se cargó primero.
- Una casa en blanco (o sin letras tras `claveDeComparacion`) no es un valor; un género o una familia nulos tampoco. Nunca hay un botón vacío.
- **La lista agrupa por casa con la misma clave que el filtro** (`claveDeComparacion`, título con la escritura del primero). No estaba en el
  plan: sin eso, «Lattafa», «lattafa » y «LATTAFA» serían tres títulos en la lista y un solo botón en el filtro. Con las casas escritas igual
  (Acosta y Casa Benítez) el HTML no cambia.
- La tarjeta: notas simples en una línea con `Intl.ListFormat("es-AR", { type: "conjunction" })` (`basicos/unirLista.ts`, que usará la ficha de la
  tarea 8); sin notas, la familia; sin las dos, nada. Las notas se guardan en minúscula y la primera letra se lee en mayúscula por CSS
  (`.catalogo-notas::first-letter`). En Node 26 da «ciruela, cacao y vainilla» y «cacao e incienso»; el Chromium de Playwright se comprueba
  en el paso 1 de la tarea 8.
- **«Desde» no se tocó:** el plan dice «el precio de la primera presentación con "Desde" si hay varias», que es lo que ya hace `Precio` con la
  marca `desde` de ese precio (la elige quien carga el producto). Decidir el «Desde» por la cantidad de presentaciones cambiaría la tarjeta
  de Acosta y de Casa Benítez, que tienen productos con varias. [Propuesta] Si Fabricio quiere el «Desde» automático, es otra tarea.
- **El diseño de los filtros:** con uno o dos grupos no cambia nada (una línea con filete, que en el celular se recorre de costado). Con tres
  (`data-grupos="3"`) ya no entran en una línea: hasta 1023 px, «Todos» y el primer grupo van juntos en la primera fila y cada otro grupo es
  una fila con su filete, que se recorre de costado sin barra; hasta 719 px las filas llegan al borde de la pantalla, como la línea de hoy.
  El corte de 1023 px es el de la grilla (de 4 a 3 columnas). En 1440 px la línea única entra con los diez perfumes del sitio; con más
  casas se recorre de costado, como hoy con género y familia.
- La leyenda ilustrativa de la lista (`Lista.tsx`, junto a las notas completas) **no se movió**: la tarea no suma notas simples a la lista,
  así que no hay nada nuevo que la separe de las notas de salida, corazón y fondo.
- Comparaciones: Sabrina, Casa Benítez y el muestrario de Acosta (catálogo en grilla y lista, tira y protagonista de destacados) contra
  `5772c41`. El `maximo` de Acosta ya no es comparable tal cual: desde la tarea 5 su fixture pide tres grupos (`familia`, `genero`, `casa`) y
  la base los ignora. Se comparó con el mismo contenido y `gruposDeFiltros` de antes (parche solo del worktree, no está en el repo).
**Por qué:** lo que el código obligó a elegir sin que el plan lo dijera.
**Quién:** [Propuesta]

## D50: Lo que decidió la tarea 8, la ficha con la prueba, las notas y para cuándo (2026-12-26)

**Qué:** además de lo que dicen la sección 10 del diseño y el foco 4 del plan, la tarea 8 fijó:
- **`Intl.ListFormat("es-AR", { type: "conjunction" })` da «otoño e invierno» y «cacao e incienso» en Node 26.12 y en el Chromium 147 de
  Playwright 1.59.1** (comprobado con `["otoño","invierno"]`, `["ciruela","cacao","vainilla"]` y `["cacao","incienso"]`): no hace falta la función de
  `cms-client` ni la frase armada en el contrato. Las etiquetas de momentos y estaciones se pasan a minúscula antes de unirlas
  (`toLocaleLowerCase("es-AR")`, no escribe ningún texto) y la primera letra de la línea se lee en mayúscula por CSS (`::first-letter`): «Noche ·
  otoño e invierno». El punto medio es un `<span data-separador aria-hidden>` con `::before { content: "·" }`.
- **El orden de la ficha** es: casa, nombre, notas simples, familia y género, para cuándo, descripción, notas completas y presentaciones. La sección 10
  numera las notas completas (5) antes que la descripción (6), pero la ficha de hoy pone la descripción primero y moverla cambiaría la ficha de Acosta y
  de Casa Benítez (la ficha de grilla de Acosta y la de Casa Benítez dan hoy píxeles idénticos a `5772c41`). Se dejó el orden de hoy. [Decidido por Axs
  el 2026-12-26, a confirmar por Fabricio]
- **La prueba:** solo con foto de prueba que se ve (`hayArchivo`) y con los textos `prueba` y `botella` de la sección. La leyenda tiene dos líneas
  en un `<figcaption>` fuera de la caja de la foto: la frase `prueba` y, debajo y más fuerte, `botella` con `{numero}` reemplazado. Sin número, solo la
  frase; sin frase en blanco, solo el número; sin foto, nada (tampoco el número). Una foto de prueba con la dirección vacía (archivo que ya no está) cuenta
  como sin foto.
- **Los destacados abren la misma ficha y su contrato no trae `paraCuando`, `botella` ni `prueba`:** la ficha acepta esos tres textos como opcionales
  (`SeccionConFicha`) y, sin el texto, esa parte no se dibuja. El molde de decants no ofrece destacados (sección 7 del diseño); si un día los ofrece, sus
  textos tienen que viajar en el contrato.
- **La composición de las fotos** [Propuesta]: con prueba, en escritorio (desde 1024 px) las dos fotos van lado a lado en la columna de la izquierda
  (la foto 1 cuadrada, la prueba 4:5, cada una con su leyenda debajo y las esquinas redondeadas), así la prueba se ve sin recorrer la ficha; de 760 a 1023
  px las fotos van arriba y el texto debajo; en el celular, de arriba abajo a todo el ancho, con la foto 1 recortada a 40 % de la altura de la pantalla
  para que el nombre no quede tan abajo. Sin prueba la columna de la foto es la de siempre (una foto que llena la columna); con la foto 1 marcada, la
  leyenda y su detalle (`LeyendaIlustrativa` con `conDetalle`, la regla `hayLeyendaIlustrativa`) van debajo de la foto, fuera de ella.
- **La etiqueta de una presentación cargada en minúscula** («decant de 5 ml») se muestra con la inicial en mayúscula por CSS, con la clase
  `catalogo-etiqueta` solo cuando empieza en minúscula. Con la clase en todas, las comparaciones de Acosta mostraron 110 píxeles distintos en la ficha
  (el pseudoelemento `::first-letter` cambia el suavizado del glifo aunque la letra ya sea mayúscula); con la condición, idéntico.
- **La tira de destacados de Acosta, abierta la ficha, da 22 píxeles distintos contra `5772c41`** (11 en el recorte de la ficha): es la tarea 4
  (`lineaDelPerfume` arma «Oriental, Unisex» en un solo texto, en la base eran tres). Con la base parchada solo en esa línea, idéntico.
- Capturas contra `5772c41`: Sabrina y Casa Benítez enteros, «Pasa.» en 1440 y en 390 (ruido 0); la ficha de la grilla de Acosta y la de Casa
  Benítez, idénticas; la ficha de la tira de Acosta, la diferencia de la tarea 4. La paleta del muestrario es la de perfumes: `decantsBotella` llega en
  la tarea 12.
**Por qué:** lo que el código obligó a elegir sin que el plan lo dijera.
**Quién:** [Propuesta]

## D51: Lo que corrigió la revisión de la tarea 8, la leyenda de la foto 1 con prueba y el separador de para cuándo (2026-12-26)

**Qué:**
- **Con foto de prueba, la foto 1 marcada como ilustrativa lleva solo «Imagen ilustrativa», sin el detalle.** La sección 10 pide el detalle («Todavía no tenemos la
  foto de esta botella. Si querés verla, pedila por WhatsApp.») siempre que la foto 1 es ilustrativa; pero con una prueba la ficha mostraría ese texto al lado de la
  foto real de esa botella con «Botella B07», y se contradiría a sí misma (D16, D23 y D35: nada ilustrativo se lee como la botella ni junto a ella). Precisión de la
  sección 10: `conDetalle` solo cuando no hay prueba. Sin prueba, el detalle sigue. [Decidido por Axs el 2026-12-26, a confirmar por Fabricio]
- **En el celular, con prueba, las dos fotos van separadas por 20 px** (antes `gap: 0`): la leyenda de la foto 1 no queda pegada arriba de la foto de prueba, donde
  se leía como su pie.
- **El separador de «para cuándo» lleva un espacio de texto a cada lado.** Con `aria-hidden` y sin espacios, `innerText` daba «Nocheotoño e invierno» (copiar, modo
  lectura y texto sin hoja de estilos juntaban las dos partes). Ahora el texto que se lee es «noche otoño e invierno»; el punto medio sigue siendo del CSS y el
  separador es `display: inline` (los espacios ponen el aire).
**Por qué:** la revisión de la tarea 8 (Important 1 y 2).
**Quién:** [Propuesta]

## D52: Lo que decidió la tarea 9, Acosta y Casa Benítez no cambian (2026-12-26)

**Qué:**
- **La base de todas las comparaciones es `5772c41`** (D43), también la de Sabrina. El brief decía `e0a53ed`: la franja de marcas de Sabrina
  cambió a propósito en el proyecto 4 (D83) y desde `5772c41` nada debía cambiar. [Decidido por el orquestador]
- **`lineaDelPerfume` dibuja el mismo DOM de antes cuando hay familia y género.** La tarea 4 (commit `ca68923`) pasó «Oriental, Unisex» de
  tres nodos de texto (`{familia}, {género}`) a uno solo. El texto es el mismo pero el navegador lo suaviza distinto, y por eso el
  protagonista de Acosta a 390 y la ficha de la tira daban 22 píxeles distintos contra `5772c41` (D50). Ahora la función devuelve un
  fragmento con los tres nodos cuando hay los dos datos; con uno solo devuelve ese texto y con ninguno `null`, como en la tarea 4 (solo los
  moldes que los declaran opcionales tienen nulos, D14). Pasó a `lineaDelPerfume.tsx`; los tres que la usan (protagonista, ficha y
  escenario de la pasarela) no cambiaron. El test `lineaDelPerfume.test.tsx` fija el DOM del caso completo (con los comentarios que React deja
  entre los nodos) y que es el mismo HTML que escribía cada componente antes. Con el arreglo, el protagonista y la ficha de la tira
  pasan en 1440 y en 390. [Decidido por el orquestador]
- **El test de «no cambia» usa el contenido de Acosta y de Casa Benítez tal como se carga** (grupos `genero` y `familia`, que es lo
  que se publica), no el fixture `maximo` de perfumes: desde la tarea 5 ese pide tres grupos y contra `5772c41` siempre da diferencia.
  El `maximo` solo se compara en las capturas, con un parche del worktree que deja los grupos de antes (`["genero", "familia"]`).
- **La tanda de decants no se revierte entera en el test.** El punto H2 (c) del preflight pedía, sobre una base sin productos, revertir
  la tanda, cargar Acosta y Casa Benítez, leer, volver a aplicar y leer. No se puede: con la tanda revertida, la carga (la API local
  de Payload) falla en la primera consulta porque ya no existe `es_ilustrativa` de `medios` (`Failed query: select ... "es_ilustrativa" ...`,
  comprobado en un test descartable). Y con los sitios cargados, la tanda no baja (D57, la negativa de los productos). El test carga los
  dos sitios, deja un producto sin precio, lee lo publicado, suelta lo de la migración del catálogo (`soltarElCatalogoExtendido`, la que usa
  su `down()`), vuelve a aplicar su `up()` y lee de nuevo: es la migración que escribe valores por defecto sobre lo ya guardado. Las
  otras tres solo suman campos vacíos. El antes y después de la tanda entera es el del paso 3.
- **Un producto «a consultar» en cada sitio.** Todos los productos cargados tienen precio, y el valor por defecto de la opción de ocultar
  presentaciones sin precio (`aConsultar`) no se nota con ninguno: con el valor roto a `ocultar` el test seguía en verde. Dejar sin precio
  el primer producto de cada cliente hace que ese valor roto saque el producto de la lista y el test falle.
- **Rojos validados rompiendo a mano la migración del catálogo:** `DEFAULT 'ocultar'` en las dos tablas del bloque hace fallar los dos
  primeros tests (el producto «a consultar» desaparece); `['familia', 'genero']` en `GRUPOS_DE_SIEMPRE` hace fallar el segundo (el orden de los
  grupos no entra en la comparación sin las claves nuevas, por eso hay un segundo test con todo). La tercera, `sinLasClavesNuevas`, falla
  si se le saca una clave de la lista.
- **Antes y después de verdad (paso 3).** Base `axs_verif_decants_antes`: un `git worktree` de `5772c41` migró y cargó con `cms:seed -- --forzar`
  (con `NODE_ENV=production`, así Payload no empuja el esquema por su cuenta), se leyó lo publicado de Acosta, Casa Benítez y Sabrina con
  `leerContenidoPublicado` (la función que usa el endpoint); un worktree de la rama aplicó sus cuatro migraciones de decants sobre la misma base y se
  leyó otra vez. Con `sinLasClavesNuevas` los tres dan **IGUAL** (Acosta: 6 secciones y 25 productos; Casa Benítez: 11 y 27; Sabrina: 12). Sin
  quitar nada dan distintos (trae las claves nuevas) y un precio cambiado a mano en el segundo da distinto: la comparación mide.
- **Capturas contra `5772c41`** (cada sitio servido desde su worktree, con el mismo CMS en 3101, 1440 y 390, dos capturas de cada lado, ruido 0):
  Sabrina, Casa Benítez y el sitio real de Acosta (`perfumeria-acosta.localhost:3102`), **Pasa**; las 12 del muestrario de Acosta (grilla, lista,
  tira, protagonista y el `maximo` con dos grupos en grilla y en lista), **Pasa**; las fichas abiertas de grilla, tira y protagonista, 9 capturas,
  idénticas. La ficha de la lista no tiene botón de ficha en el muestrario y no se capturó.
**Por qué:** la tarea pide que Acosta y Casa Benítez no cambien, y el comparador mide píxeles: el DOM de la línea tenía que ser el de antes.
**Quién:** [Propuesta]; lo marcado es del orquestador.

## D53: Lo que decidió la tarea 10, las fotos del muestrario de Acosta y Casa Benítez van marcadas (2026-12-26)

**Qué:** además de lo que dicen el plan, D40, D42 y el ruling M1 del preflight, la tarea 10 fijó:
- `fotoDeProducto` devuelve `{ ruta, esIlustrativa }`: verdadero si la foto sale de `/muestrario/perfumes/` y falso con el respaldo. La marca se
  llama `esIlustrativa` (no `esGenerada`: M1). `asegurarFotoConNombre` recibe `esIlustrativa` (falso por omisión) y `asegurarProductos` se lo pasa solo a
  la foto 1 de cada producto; `subirFotosDeLaSeccion` no lo pasa, así que ninguna foto de una sección ni de los ajustes se marca (la regla de
  publicación de la tarea 3 rechazaría el sitio, D45). `casaBenitez.ts` no cambió de código: usa `asegurarProductos`; solo se actualizó su comentario.
- **La carga marca solo las fotos que crea.** Una foto que ya existía con ese nombre (puede ser una real que el cliente subió) no cambia su marca,
  ni para arriba ni para abajo: el brief dice «no le cambia la marca» y esa letra manda (ruling del orquestador, ronda de arreglos 1; una primera versión
  marcaba también las ya cargadas, y eso podía poner «Imagen ilustrativa» sobre una foto propia de un sitio publicado o cortar la carga a mitad si la foto
  estaba en uso en una sección). Marcar o desmarcar una foto ya cargada es decisión de Axs en el panel (D44). Consecuencia: una base cargada antes de esta
  tarea con las fotos del muestrario ya puestas conserva esas fotos sin marca hasta que Axs las marque a mano. Con la foto nueva, el nombre de archivo es
  otro (`<slug>.webp` contra `<slug>.png`) y la carga la crea marcada. La carga corre como sistema con `overrideAccess`: los hooks de la tarea 2 corren
  igual y no se oponen, porque la foto 1 de un producto no cuenta como «en uso».
- **Cada test arma su propia carpeta de fotos** (`apps/cms/tests/soporte/carpetaDeFotosDeProductos.ts`: el muestrario sin su `perfumes/` más los `.webp`
  que se piden) en lugar de leer `sites/genericos/public/muestrario/perfumes/` real. Así los tests no cambian cuando Fabricio deja las fotos ahí. El test de la
  tarea 9 que pedía `imagenIlustrativa` en falso en todos los productos usa esa carpeta vacía; sin ese ajuste se habría roto con las fotos reales. No se
  debilitó ninguna comparación: se sumó un test (`con las fotos del muestrario de perfumes, lo publicado cambia solo en la foto y en su marca de
  ilustrativa`) que carga los dos sitios sin fotos y con dos, y compara todo menos la foto de cada producto y los ids de fila; las únicas diferencias son
  `imagenIlustrativa` en los dos productos con foto.
- **Lo que cambia a la vista:** nada hasta que haya fotos en `muestrario/perfumes/` (hoy la carpeta solo tiene `.gitkeep`); con ellas, Acosta y Casa
  Benítez dibujan «Imagen ilustrativa» bajo cada foto marcada y nada más. Las capturas contra `5772c41` con diez fotos puestas (ver abajo) lo muestran.
- **Capturas contra `5772c41`** (1440 y 390, dos capturas de cada lado, ruido 0, base `axs_verif_decants_t10` cargada con el código de `5772c41` y
  migrada y recargada con el de la rama, cuando la carga todavía marcaba también las fotos ya cargadas; con la regla final, esas diez fotos de la base de
  antes quedarían sin marca, y el estado marcado que se capturó es el que deja una carga nueva con la rama, que crea cada foto marcada: se comprobó en la base,
  con 20 fotos marcadas y ninguna fuera de la foto 1 de un producto, ver `task-10-report.md`): **Sabrina, «Pasa»**; el muestrario de Acosta (seis casos, sale de datos de prueba y no del CMS), «Pasa»;
  el sitio real de Acosta y Casa Benítez entero **difieren** (otro tamaño: la leyenda suma una línea bajo cada foto marcada, 13 o 14 por página) y, con la
  leyenda ocultada en la rama (`display: none` a todo texto «Imagen ilustrativa», con un `capturar.mjs` de trabajo), **«Pasa»** en 1440 y 390: lo
  único que cambió es la leyenda.
**Por qué:** D40 pide que una demo que lleva fotos generadas lo diga como cualquier sitio; la carga era el único camino por el que esas fotos entraban sin marca.
**Costo si está mal:** si se quisiera marcar también lo ya cargado, se suma a la rama `existente` de `asegurarFotoConNombre` (con el riesgo de arriba).
**Quién:** [Propuesta]; el uso de una carpeta propia en los tests es de este implementador, a confirmar; la marca solo al crear es del orquestador.

## D54: Lo que decidió la tarea 11, las tres exclusivas en el contrato y en el CMS (2026-12-26)

**Qué:**
- **D22 vale para todo el sitio en los moldes que lo declaran, no solo para el catálogo** [Decidido por Axs el 2026-12-26, a confirmar por Fabricio; acotado por
  molde en la ronda de arreglos 1, decisión del orquestador]. El molde declara `ocultaSinPrecioEnTodoElSitio?: true` (patrón de DP3; `armarMolde` lo deja
  pasar). Si el molde lo declara y el catálogo del sitio guarda `presentacionesSinPrecio: "ocultar"`, las promociones, los destacados, los combos y la pasarela y
  el producto estrella de lujo tampoco muestran una presentación sin monto, ni un producto que no tiene ninguna con monto (en un combo, un perfume así saca al
  combo entero). Se resuelve en el armado del CMS con la misma función que usa el catálogo (`soloLoQueTienePrecio`): `ContextoDeArmado.ocultarSinPrecio`, que
  ponen el endpoint y la vista previa con `elSitioOcultaLoQueNoTienePrecio(sitio.molde, sitio.secciones)` (un catálogo guardado con `ocultar`, visible o no: es lo
  que el sitio decidió). `productosParaMostrar` la aplica; `productosDisponibles` (destacados, combos, lujo) y `productosEnPromocion` parten de ella. El catálogo
  sigue con su propia opción en todo molde: `productosDelContexto` no filtra, y la regla de publicación del catálogo (`reglas/contexto.ts`) cuenta con la opción de
  cada catálogo y no cambia. En los demás moldes (perfumes, Casa Benítez), `ocultar` se comporta como en la tarea 5: solo el catálogo. **Ningún molde lo declara
  todavía: `MOLDE_DECANTS` (tarea 12) tiene que declararlo.** El panel lo dice en la descripción de «Una presentación sin precio».
  **Costo si está mal:** si Fabricio quiere que la pasarela muestre «a consultar», se saca `productosParaMostrar` de `productosDisponibles`; si quiere que lo decida
  el catálogo y no el molde, se saca la condición del molde de `elSitioOcultaLoQueNoTienePrecio`.
- **Las tres exclusivas:** claves, esquemas del contrato, bloques, íconos (`flask`, `list-numbers` y `gift`, comprobados en `@phosphor-icons/web` 2.1.2 y
  distintos de los de todo otro tipo), etiquetas de las variantes, el mensaje `mensajeDeConsultaDeCombo`, los fixtures y las dos migraciones, con los
  topes y los textos de la sección 8. `ProductoSchema` pasó a `catalogo/producto.ts` (se vuelve a exportar desde `contrato.ts`): el esquema del combo lo
  necesita y `contrato.ts` ya importa los esquemas de las exclusivas, así que dejarlo adentro formaba un ciclo.
- **«Cómo pedir»: exactamente tres pasos** con `required`, `minRows` y `maxRows` de 3 (la validación de lista de Payload), que corre al publicar y solo si la
  sección se ve. Un borrador con dos pasos se guarda, como toda lista que pide Payload; no se publica. `decantsComoPedir.pasos` va en `LISTAS_SIN_MINIMO`
  (la pide Payload, como las escenas de Sabrina).
- **«Combos»: tres perfumes, dos barreras.** Al publicar, `validate` del campo pide tres si la sección se ve (una oculta puede quedar a medias). En cada
  guardado, también en un borrador, la regla `custom.cantidadExacta` rechaza un combo con uno, dos o cuatro perfumes con `Un combo lleva tres perfumes.`;
  un combo sin perfumes todavía no incumple (un borrador queda a medias). Que sean del cliente del sitio lo hace cumplir la regla de los productos de siempre
  (`productosQueNombra` lee la configuración y recorre `combos[].productos`: `hooks.ts` no cambió).
- **El armado de un combo:** llega solo si sus tres perfumes pueden salir (activos, del cliente del sitio y, en lo publicado, con foto y sin ser de ejemplo);
  sin ninguno la lista llega vacía y la vista previa avisa `«Combos» no muestra nada: todos tienen algún perfume inactivo.` El aviso va en `leerBorrador.ts`,
  donde ya estaba el de las promociones, y no en `avisos.ts`: ese módulo es puro sobre el documento y este aviso necesita lo ya armado. Un precio que no viajó
  llega «a consultar», y la foto del combo marcada como ilustrativa llega nula (segunda barrera; la primera es la regla de publicación).
- **La foto de «Qué es un decant»** se pide solo en `fotoYExplicacion` (`campoFotoDeLaVariante`), así que `reglaDeLaFotoFaltante` mira ahora también las tres
  de decants (antes, solo las de catálogo). En `definicion` la foto guardada llega nula.
- **La regla de las fotos ilustrativas de la tarea 3 cubre las tres:** un test recorre los campos de foto de los tres bloques y los fija (la foto de «Qué es un
  decant» y la de cada combo), así que quien sume otra foto suma su caso. «Cómo pedir» no tiene fotos.
- **`TIPOS_CON_PRECIO` y `TIPOS_CON_PRODUCTOS` suman `decantsCombos`:** un molde que ofrece combos pide los textos de los precios y de las fotos ilustrativas.
- **`LISTAS_DE_OPCIONES`** (`formaDePayload.ts`): ninguna exclusiva suma un `select` de varias opciones, así que no se declara nada. Los ids de los perfumes de un
  combo pasan sin cambios por `enFormaDePayload` (un número no es un registro).
- **Migraciones** `20261226_185037_decants_secciones_valores` (los tres destinos de `enum_accion_destino`, antes de `pasarelaDeProductos`: el
  `ADD VALUE … BEFORE` del generador, ruling I2) y `20261226_185038_decants_secciones_bloques` (las tablas de los tres bloques y sus versiones; los perfumes
  de un combo viven en `sitios_rels`, que ya existe). Las dos son las últimas registradas: `down()` de cada una empieza con `comprobarQueLaTandaPuedeBajar`,
  sus dos negativas entran primeras en `NEGATIVAS` (primero la de los bloques, después la de los valores) y la de los productos corre antes de tocar nada.
  El generador hizo una sola; se partió en dos a mano y los `.json` son el del generador (bloques) y el anterior con el enumerado al día (valores).
- **Tests de migración tocados (H1):** `migracion-lujo`, `migracion-marca-personal`, `migracion-perfumes`, `migracion-secciones-de-productos`,
  `migracion-tanda-de-los-moldes`, `mudanza-de-contenido` (las dos nuevas suben y bajan alrededor de las que rearman `enum_accion_destino`),
  `migracion-precio-promocional` (la tabla de los combos también tiene las columnas de la promoción y no las suelta esa migración), `migracion-decants-catalogo`
  (ya no es la última). Nuevo: `migracion-decants-secciones`.
- **La etiqueta del frasco entero es «frasco de 100 ml» en los fixtures**, no «frasco cerrado de 100 ml» (la del plan, DP13): la colección admite 20
  caracteres por etiqueta y esa tiene 24, así que la carga de la tarea 13 la habría rechazado. **Pendiente para la 12 y la 13:** acortar la etiqueta o subir el
  tope de `etiqueta` en `Productos.ts`; esta tarea no toca esa colección.
- **Ancla** (ruling I1): hasta que `decants` entre a `CLAVES_DE_MOLDE` (tarea 12), `anclaDe("decantsComoPedir")` da `decantsComoPedir`. Ningún test de esta tarea
  afirma un ancla.
**Por qué:** la tarea pide las tres exclusivas listas para el molde; D22 pide que «el producto sin precio de 10 ml no muestra esa presentación» y el sitio
entero lo cumpla; las dos barreras de los combos siguen el patrón de los destacados.
**Quién:** [Propuesta]; lo de D22 es del orquestador; el aviso en `leerBorrador.ts` y la etiqueta del frasco son de este implementador, a confirmar.

## D55: Lo que decidió la tarea 12, el molde de decants, sus dos paletas y el logo en el panel (2026-12-26)

**Qué:**
- **El molde `decants`** (`MOLDE_DECANTS`, sección 7): a medida, con `portada`, `decantsQueEs`, `catalogo`, `decantsCombos`, `decantsComoPedir`,
  `promociones`, `faq`, `testimonios` y `enlaces`, cada uno con todas sus variantes; sin `pasarelaDeProductos` (DP12), `marcas`, `destacados`, `local`,
  `productoEstrella`, `contacto` ni `sobreMi`. `portada` y `decantsQueEs` obligatorias y primeras, mínimo de visibles 4, estilos `suave` y `sin-animacion`.
  Declara los cuatro campos que decide un molde: `ofreceLogo`, `generoYFamiliaOpcionales`, `minimoParaFiltros: 6` y `ocultaSinPrecioEnTodoElSitio` (la
  propiedad que la tarea 11 creó en D54 y que ningún molde declaraba). Cada una tiene su test en `cms-client`, y un test del CMS sobre el molde real
  (`molde-decants.test.ts`, sin simular nada) que falla si se la quita: guarda y publica un sitio de ese molde, mide los filtros desde 6, D22 en las
  promociones y el género y la familia opcionales.
- **Las dos paletas** (`decantsBotella` y `decantsNoche`, sección 12): los 24 valores del diseño, con **una sola diferencia, `campoBorde`**. La matriz de
  contraste de D83 del proyecto 4 recorre todas las paletas del catálogo y pide 3:1 de `campoBorde` sobre `campoFondo` (WCAG 1.4.11, P4 de la revisión final
  de ese proyecto); con los valores del diseño daba 1,66:1 en Botella (`#BCC9C3`) y 1,77:1 en Noche (`#3D524B`). El diseño lo sabía («el molde no tiene
  formulario, no se dibujan»), pero la matriz no distingue moldes con y sin formulario. Pasan a `#7E8E87` (3,34:1) y `#62796F` (3,16:1), del mismo tono
  verde. Como el molde no dibuja formulario, no cambia nada de lo que se ve; si se suma `contacto`, ya están oscurecidos, como dice la sección 12.1.
  [Decidido por Axs el 2026-12-26, a confirmar por Fabricio] Lo demás de la sección 12 se verificó con un cálculo aparte y con los tests: todos los pares
  de la matriz pasan, el más justo es `textoTenue` sobre `fondoTenidoIntenso` en Botella (4,95:1) y sobre `acentoSuave` en Noche (4,96:1); el fondo de Botella
  mide claridad 0,970, croma 0,004 y tono 157° (lejos de los 82° a 85° de los cremas); el de Noche, luminancia 0,0145 (menor que 0,05, D86); el ámbar del
  líquido (`#A8581A`, `#E8B07A`) no es un token de ninguna. La tarea 16 cierra los valores con capturas del sitio.
- **El logo en el panel:** `soloEnUnMoldeGenerico` pasa a `siElMoldeOfreceLogo` (genérico, o a medida con `Molde.ofreceLogo`). Sabrina y Casa Benítez no lo
  declaran y no cambian. El contrato ya entregaba el logo en todo molde (`cabecera.logo` nulo si falta); lo que cambia es lo que el panel ofrece.
- **La migración `20261226_195905_decants_valores`** (H4): `decants` en `enum_sitios_molde` y `enum__sitios_v_version_molde`, y `decantsBotella` y `decantsNoche`
  en `enum_sitios_paleta` y `enum__sitios_v_version_paleta`. La paleta oscura de Sabrina (15b del proyecto 4, `20261221_161718_paleta_oscura_de_sabrina`) ya
  estaba en la rama: esta corre segunda, y su `down()` rearma los dos tipos de la paleta **con `sabrinaCacao`** entre los valores de antes. Sin eso, volver
  atrás habría perdido un valor que agregó otra migración. Es la última registrada, así que es la primera que baja: su `down()` empieza con
  `comprobarQueLaTandaPuedeBajar` y su negativa (`comprobarQueNingunaFilaUsaLosValoresNuevos`: un sitio o una versión con el molde o con alguna de las
  paletas) es la primera de `NEGATIVAS`. Sigue en `down()` la de los productos (D57 del molde de perfumerías), que ahora vive en esta y no en la de los
  bloques de decants. `payload-types.ts` regenerado con el CLI.
- **Tests de migración tocados (H1)**: `migracion-lujo`, `migracion-marca-personal`, `migracion-perfumes`, `migracion-secciones-de-productos` (también su
  lista de nombres y el «es la última»), `migracion-tanda-de-los-moldes` (la tanda llega a esta y la lista de nombres suma una), `mudanza-de-contenido`,
  `migracion-paleta-oscura-de-sabrina` (su `down()` rearma los tipos de la paleta: la de decants baja antes y sube después), `migracion-decants-catalogo` y
  `migracion-decants-secciones` (ya no es la última). Nuevo: `migracion-decants-valores`.
- **Anclas** (ruling I1): con `decants` en `CLAVES_DE_MOLDE`, `anclaDe` da `queEs`, `comoPedir` y `combos`. Un test lo fija; la 15 prueba las anclas de punta
  a punta.
- **Capturas:** el muestrario de la aplicación genérica solo dibuja moldes genéricos (404 para uno a medida) y la aplicación de decants no existe hasta la
  tarea 14, así que no hay vía para ver las paletas en las secciones. Se tomó una muestra de las dos con los valores reales (portada, filtros, tarjetas,
  campo), a 390 y 1440, en `.superpowers/sdd/capturas/decants/tarea-12/`. La mirada de diseño es de la tarea 16.
- **Para la tarea 13:** la etiqueta de la presentación grande es «frasco de 100 ml», en minúscula; la mayúscula inicial va por CSS (D22). `etiqueta`
  admite 20 caracteres, y «frasco cerrado de 100 ml» (24) no entra. Esta tarea no escribe esa etiqueta en ningún lado. `LISTAS_DE_OPCIONES`: el molde no suma
  ningún `select` de varias opciones, no se declara nada.
- **Para los proyectos 5, 6 y 7 (I3)**, lo que dejan los tipos al cerrar la tarea 12: `enum_sitios_molde` y `enum__sitios_v_version_molde` son `sabrina`,
  `marcaPersonal`, `perfumes`, `casaBenitez`, `decants`; `enum_sitios_paleta` y `enum__sitios_v_version_paleta` son `sabrinaRosa`, `sabrinaAlternativa`,
  `lapacho`, `banado`, `laguna`, `noche`, `azahar`, `iris`, `oud`, `casaBenitezPiedra`, `casaBenitezNoche`, `sabrinaCacao`, `decantsBotella`, `decantsNoche`;
  `enum_accion_destino` son los 17 de catálogo, `sabrinaHero`, `sabrinaPilares`, `sabrinaExperiencias`, `sabrinaPack`, `sabrinaReels`, `decantsQueEs`,
  `decantsComoPedir`, `decantsCombos`, `pasarelaDeProductos` y `productoEstrella`. La migración que lleva la comprobación de los productos (D57) es hoy
  `20261226_195905_decants_valores`, pero **la tarea 17 suma una después**: pasa a ser ella la última.
**Por qué:** la tarea crea el molde que las 11 anteriores dejaron listo; el `campoBorde` es la única forma de que la matriz pase sin sacar a decants de ella;
`sabrinaCacao` en el `down()` es lo que pide H4.
**Quién:** [Propuesta]; `campoBorde` es de este implementador, a confirmar por Fabricio.

## D56: Lo que decidió la tarea 13, la plantilla y la carga del sitio de decants (2026-12-26)

**Qué:** además de lo que dicen el plan, D35, D38, D39, D42, D53 y los rulings M1 y L3 del preflight, la tarea 13 fijó:

**La plantilla** (`PLANTILLA_DECANTS`, `catalogo/decants/plantilla.ts`, registrada en `PLANTILLAS.decants`):
- **Las nueve secciones del molde, en el orden del molde.** Visibles, en el orden de la sección 7: portada, «Qué es un decant», catálogo, «Cómo pedir», preguntas y contacto.
  Ocultas: combos (queda entre el catálogo y «Cómo pedir», su lugar cuando se muestre), promociones y opiniones. Los textos son los de la sección 15 al pie de la letra; los
  mensajes de WhatsApp, los de la sección 17 (todos empiezan con «Hola, vi el sitio»).
- **La portada es `retratoAlCostado`** (la foto 4:5 del decant junto a la botella cabe en el retrato) y no lleva copete: la sección 15 no da ninguno. **«Qué es un decant» nace en
  `definicion` y sin botón**: el botón por defecto de la sección 8.1 («Ver los perfumes») repetiría el de la portada, dos pasos más arriba.
- **A reemplazar** (bloquean la publicación): el WhatsApp, el título y la descripción para buscadores, y lo que solo el cliente sabe: la bajada de los combos, el título y la
  bajada de las promociones, y las opiniones (títulos, citas, nombres y referencias, sin una sola persona inventada: «Nombre de la persona», «Otra persona»). Lo demás es la voz
  del brief y queda aceptable.
- **El nombre del negocio bloquea la publicación con una regla propia, no con un texto a reemplazar** (ronda de arreglos 1, secciones 15 y 20 del diseño). El nombre es `ajustes.nombre`, que Axs
  fija al crear el sitio; el pie lo toma con `{nombre}`, como en las otras plantillas. Marcar `pie.nombre` como a reemplazar lo hace coincidir con el nombre de cualquier sitio que se publique con
  su generación (`contrato.test.ts`, «ningún texto de Acosta repite un texto a reemplazar de una plantilla», lo detectó), así que:
  - `Plantilla.nombreProvisorio` (opcional) es un valor fijo de la plantilla; la de decants lo declara: «Nombre del negocio» (`NOMBRE_PROVISORIO_DE_DECANTS`, 18 de los 30 caracteres del campo). Un sitio
    que se crea sin nombre nace con él (`llenarConLaPlantilla`, que también lo usa para `{nombre}` y `generacion`).
  - **Regla de publicación `reglaDelNombreProvisorio`**, dentro de `incumplimientosDePublicacion`, así sale también en el aviso de la vista al costado: un sitio cuya plantilla declara un nombre provisorio
    no se publica mientras su nombre sea ese (sin espacios de las puntas ni mayúsculas). Mensaje, con `path` `nombre`: `Falta el nombre del negocio: el sitio todavía se llama «Nombre del negocio». Cambialo en
    «Nombre del sitio» antes de publicar.`
  - **Acotada por molde** como `ocultaSinPrecioEnTodoElSitio`: solo la plantilla de decants lo declara; sin plantilla o con otra, la regla no pide nada (Acosta, Rocío y Casa Benítez no cambian, y un sitio
    de otro molde que se llame «Nombre del negocio» se publica). Un sitio que Axs creó con un nombre propio no tiene un nombre provisorio, así que no se toma por provisorio.
  - Tests: `nombreProvisorio.test.ts` (unitario: bloquea, no bloquea con un nombre propio ni con otra plantilla, sale en las reglas y en el aviso), `plantilla-de-decants.test.ts` del CMS (nace con el
    provisorio, no se publica, con el nombre cambiado se publica) y el de `cms-client` que lleva el nombre del plan.
- **Los combos nacen sin ningún combo.** Un combo nombra tres perfumes del cliente y la plantilla no conoce ninguno, así que no hay con qué armar uno ni qué marcar como a
  reemplazar; publicar la sección visible pide al menos uno (`LISTAS_CON_MINIMO`), y la bajada a reemplazar obliga a pasar por ella.
- **El catálogo** filtra por casa, momento y estación y guarda `presentacionesSinPrecio: "ocultar"`. **No escribe `minimoParaFiltros`** (ruling (c)): lo decide el molde (6) y lo arma
  el endpoint; la plantilla de perfumes sí lo escribe, donde Payload lo descarta, y no se tocó. Para eso el tipo de la plantilla del catálogo lo deja opcional y suma
  `presentacionesSinPrecio` (que el contrato no entrega); `plantilla.test.ts` completa el mínimo desde el molde antes de validar el contrato.
- **Los textos de las fotos ilustrativas** (sección 15) viajan en la plantilla: `AjustesDeLaPlantilla` suma `textosDeFotos` opcional (las otras plantillas siguen sin él y toman el
  de partida de la colección).
- **Dos títulos que no entraban** (los encontró el test del CMS con el nombre y la marca más largos): las referencias de las opiniones (tope 30) y el título para buscadores
  (`{marca} · Perfumes árabes en Formosa`, 100 con la marca de 60).

**El contenido de prueba** (`contenidoDeDecants`, «Botella Abierta», slug `decants`): portada, «Qué es un decant» (con foto), catálogo, combos, «Cómo pedir», preguntas y contacto.
Sin opiniones (no se inventan personas), sin promociones (ningún perfume tiene una real) y sin pasarela (DP12). WhatsApp `5493704000004`, que no es de nadie. El catálogo trae solo lo que
el endpoint entregaría con D22 en todo el sitio: los perfumes con precio, cada uno con solo las presentaciones con monto (`PERFUMES_CON_PRECIO_DE_DECANTS`, nueve de diez).
- **Ruling (d), los combos de muestra:** «Noches de invierno» llevaba a «Dulce Sultán», que no tiene ningún monto y con D22 no se entrega, y con él el combo entero. Ahora lleva «Zahir
  Noir», «Noche de Oud» y «Ámbar Wadi» (los dos de invierno que ya estaban y un tercero de noche con precio); «Primer perfume árabe», que llevaba a «Ámbar Wadi», pasa a «Cedrón 17»,
  «Qamar Blanc» y «Patio de Naranjos» para no repetir perfume entre los dos; la terna 2 de la muestra máxima cambia «Dulce Sultán» por «Ámbar Wadi». El fixture lanza si un combo
  nombra un perfume sin ningún monto, y un test lo mira en las tres muestras. «Dulce Sultán» sigue sin precio a propósito: es el perfume que prueba D22.
- **Etiqueta del frasco (ruling (a)):** «frasco de 100 ml». No se escribe «frasco cerrado de 100 ml» en ningún lado.

**La carga** (`cargarElSitioDeDecants`, `seed/decants.ts`, después de Casa Benítez en `cms:seed`):
- **Devuelve `Promise<Sitio>`** (L3), como `cargarElSitioDeCasaBenitez`; la opción se llama `carpetaProvisoria`.
- **El sitio nace antes que los perfumes**, en borrador y con la plantilla, a diferencia de Casa Benítez: sin sitio del molde de decants la colección exige género y familia
  (D36, DP4), y los perfumes del archivo no los tienen. Después se lo vuelve a guardar publicado con `contenidoDeDecants`. (El plan decía «productos primero».)
- **`catalogo.json`** es una lista (Zod, estricto) de `{ slug, nombre, casa, notasSimples, paraCuando: { momentos, estaciones, frase }, activo, montoDeCincoMl }`. El `slug` es el nombre
  de la foto (`<slug>.webp`) y solo admite minúsculas, números y guiones: no puede salir de la carpeta. Un archivo que no sirve frena la carga y dice el campo. Lo escribí a mano
  desde la tabla de la sección 8 del brief, con los diez, en `.superpowers/sdd/decants/fotos-provisorias/` (fuera de git, como las fotos).
- **Las fotos del fabricante suben marcadas como ilustrativas (D39, D42) y solo cuando la carga las crea (D53)**, con el nombre `decants-<slug>.webp`; la que falta en la carpeta es el
  degradé del muestrario, sin marcar. Ninguna foto de una sección ni de los ajustes se marca (la regla de publicación de la tarea 3 lo rechazaría). Una foto que ya existía
  con ese nombre no cambia su marca.
- **Ningún perfume lleva foto de prueba ni número de botella**, tampoco los de prueba (la letra del plan dice «ninguno»), aunque el fixture de las secciones sí trae tres números.
- **Los combos de muestra nombran perfumes inventados**; con los diez del archivo no hay con qué armarlos, así que la sección sube **oculta y sin ningún combo**.
- **Pasar de una fuente a la otra no borra nada:** los perfumes del cliente que no son de la fuente elegida quedan inactivos. Sin eso, volver a los de prueba (D38: «se borra el
  archivo y la carga vuelve a ellos») dejaría los diez del archivo a la vista junto a los de prueba.
- **`LISTAS_DE_OPCIONES` (ruling (e)):** la carga no suma ningún `select` de varias opciones a una sección (`gruposDeFiltros` ya estaba declarado), así que no se tocó
  `formaDePayload.ts`. Los momentos y las estaciones de un perfume se guardan directo, no por `enFormaDePayload`.
- **Sin migración:** nada de la tarea toca el esquema.
- **Carga real** (base `axs_verif_decants_carga`, con la carpeta de las fotos provisorias): diez perfumes (nueve activos; Khamrah Waha, inactivo), sus diez fotos `.webp` marcadas, las dos
  de las secciones sin marca, ninguno con foto de prueba ni número de botella, y el sitio publicado con el molde `decants` y Botella; el endpoint entrega el catálogo con nueve
  perfumes, `casa`, `momento` y `estacion` de filtros y mínimo 6, y la sección de combos no llega. Ninguna imagen nueva en git. Sabrina contra `5772c41`: «Pasa» en 1440 y 390.

**Por qué:** la tarea arma lo que las once anteriores dejaron listo; cada desvío del plan (el sitio primero, el nombre, los combos vacíos, los inactivos) sale de una regla que
la colección ya hace cumplir o de un test que lo detectó.
**Costo si está mal:** los combos vacíos se cambian por una lista de muestra con perfumes del cliente cuando haya; los
inactivos se cambian por un borrado si se prefiere (con el riesgo de las relaciones de los combos).
**Quién:** [Propuesta]; los combos sin combos, el sitio antes que los perfumes, los inactivos y el valor «Nombre del negocio» (la regla es del orquestador) son de este implementador, a confirmar por Fabricio.

## D57: Lo que decidió la tarea 14, la aplicación del sitio de decants (2026-12-26)

**Qué:**
- **La aplicación** (`sites/perfumerias/decants/`, `@axs/decants`) es una copia de Casa Benítez (D18, D36): `proxy.ts`, las rutas de la vista previa, `global-error`,
  `global-not-found`, `sitemap`, `lib/` y los componentes de la vista previa, cada una con el comentario de dónde sale. No trae nada del lujo (`lib/lujo/`,
  `pruebas/lujo/`, el `prebuild` ni `lujo:traer`, la caché de `next.config.ts`): entra con la tarea 17, y `.gitignore` ya ignora `public/lujo/`. Las versiones de
  `package.json` son las de Casa Benítez y el importador de `pnpm-lock.yaml` es el mismo bloque con otra ruta (`pnpm install --frozen-lockfile --offline` pasa).
- **El encabezado de la portada (puntero de la revisión de la tarea 13).** La cabecera de D30 dibujaba «Decants · Formosa» antes que la portada, y la sección 15 pide que
  la primera vez que aparece «decant» se explique (por eso «Qué es un decant» va segunda). Se resuelve en el contenido, no en el componente: el descriptor por defecto del pie
  pasa a **«Perfumes para probar · Formosa»** (plantilla y sitio de muestra), así la cabecera sigue dibujando el descriptor de D30 y nada que se ve antes de la explicación
  dice «decant». Dos tests lo atan: `plantilla-de-decants.test.ts` (descriptor y botón de la cabecera, plantilla y muestra) y `paginaDelSitio.test.tsx` (lo que va desde la
  cabecera hasta el catálogo no contiene la palabra). El nombre lo pone el cliente y puede llevarla: no es de la plantilla. El pie, que va después de la explicación, repite
  el mismo texto sin problema. La sección 14 del diseño queda corregida.
- **La cabecera** (`components/Cabecera.tsx`) copia el comportamiento de `CabeceraGenerica`. Diferencias: el logotipo (nombre en la fuente de los títulos y `--acento-texto`,
  la gota final como un círculo CSS en `--acento`, el descriptor del pie debajo en mayúsculas espaciadas y `--texto-secundario`); el nombre llega a 30 px en escritorio (el
  serif de cartel se usa de 28 px, sección 13); **sin alto máximo ni `overflow`**: la genérica recorta el nombre a dos o tres líneas con `overflow: hidden`, y
  `tests/sticky.test.tsx` prohíbe ese `overflow` en todo contenedor del sitio (rompería lo `sticky` del lujo de la tarea 17). El nombre más largo (30) baja de tamaño y se
  parte en dos líneas.
- **Ícono** (`app/icon.tsx`, nuevo): un círculo en `--acento` sobre `--fondo` de la paleta del sitio (los colores salen de `paletaDe`, la misma que dibuja la página), en
  PNG de 64 px, sin letra ni nombre. Es el círculo de la gota del logotipo, no una gota dibujada: coincide con lo que se ve en la cabecera. A confirmar por Fabricio.
- **`robots.ts` y `metadatos`:** sin dominio (`urlDelSitio` nulo) `robots.txt` dice `Disallow: /` y la página lleva `noindex, nofollow`; con dominio, como Casa Benítez
  (`allow` y el mapa del sitio). Es lo que pide la sección 19.
- **Radios:** el plan no los fijaba. `--radio-sm: 4px`, `--radio-lg: 12px` y `--radio-pill: 6px` (esquinas suaves y botones apenas redondeados, sin píldora: la píldora es un
  reflejo de plantilla y Casa Benítez ya usa 2 px). Los cierra la tarea 16 con capturas. A confirmar por Fabricio.
- **Registro:** `lib/registro.ts` = `combinarRegistros(REGISTRO_DE_CATALOGO, REGISTRO_DE_DECANTS_EXCLUSIVAS)`, con el segundo vacío hasta la 15. **Mientras esté vacío, un sitio
  publicado con alguna de las tres exclusivas visibles no se puede dibujar** (el renderizador lanza: un tipo sin componente es un defecto del registro, no contenido). Los
  tests usan `tests/soporte/contenido.ts` (`contenidoDibujable`: el sitio de muestra sin las secciones que el registro no dibuja);
  `registro.test.ts` acepta ausentes exactamente las tres exclusivas y falla si falta cualquier otra o si sobra una ajena. La 15 quita esa excepción y `contenidoDibujable`.
  **Corrección (D58):** esto decía que con la 15 los tests pasaban a dibujar la página entera «sin cambiar una línea». No es cierto: `paginaDelSitio.test.tsx` busca la palabra
  «decant» entre la cabecera y el catálogo, y «Qué es un decant» queda en el medio; la 15 lo cambia para que corte en `id="queEs"`.
- **Anclas de las exclusivas:** `anclaDe` da `queEs`, `comoPedir` y `combos` (D55); un test del sitio lo fija. En la verificación, con las tres exclusivas dibujadas como
  marcadores vacíos **solo en el worktree de verificación**, la página del sitio publicado tiene `id` `portada`, `queEs`, `catalogo`, `comoPedir`, `faq`, `enlaces`: los de `anclaDe`.
  La 15 tiene que poner ese `id` en cada bloque.
- **El nombre y el logo salen del panel:** la cabecera lee `ajustes.nombre` y `cabecera.logo`; ningún texto, color ni fuente está escrito en un componente
  (`sinTextosEscritos`, `sinColoresEscritos`). El nombre provisorio «Nombre del negocio» no se publica (D56).
- **Fotos del fabricante (D35):** la aplicación no trae nada en `public/` (solo `.gitkeep`) y no hace falta tocar `proxy.ts` ni `next.config.ts`: `images.unoptimized` ya hace que
  las fotos lleguen con la dirección del CMS, y se verificó con la carga de la tarea 13 (las diez, marcadas, con «Imagen ilustrativa» debajo). Los componentes de cliente importan solo
  de `@axs/cms-client/claves` y de tipos (`clienteLiviano.test.ts`).
- **Verificación** (`axs_verif_decants_sitio`, CMS en 3101, sitio en 3104; los puertos de la sección «Restricciones globales» del plan dicen 3105, que esta ronda no usa): portada,
  filtros por casa, momento y estación, ficha, 404 y `robots.txt` a 390 y 1440 en `.superpowers/sdd/capturas/decants/tarea-14/`; Sabrina contra `5772c41`: «Pasa» a 1440 y 390.
  `next build --webpack` termina bien (con red). La vista previa abierta desde el panel no se probó a mano (no hay persona con sesión en la base de verificación): la cubren los
  tests copiados de Casa Benítez (`vistaPrevia`, `vistaEnVivo`, `layoutDeLaVistaPrevia`) y se verificó que un token inválido lleva a `/vista-previa/no-disponible` y que
  `/vista-previa/en-vivo` sin token válido responde 404 con `frame-ancestors 'none'`.
**Por qué:** la tarea arma la aplicación sin tocar lo que las 13 anteriores dejaron cerrado; el descriptor cambia en el contenido porque es donde la sección 15 se cumple sin
perder el logotipo de D30.
**Costo si está mal:** si Fabricio prefiere «Decants · Formosa» en la cabecera, hay que mover la explicación a la primera aparición (la cabecera) o dejar de dibujar el descriptor
sobre la portada; los radios y el ícono son un cambio de dos archivos.
**Quién:** [Propuesta]; el descriptor, los radios y el ícono son de este implementador, a confirmar por Fabricio.

## D58: Lo que decidió la tarea 15, las tres secciones propias (2026-12-27)

**Qué:**
- **Los componentes** (`sites/perfumerias/decants/components/`): `QueEsUnDecant.tsx` (`FotoYExplicacion` y `Definicion`), `ComoPedir.tsx`, `Combos.tsx`, más `partesDeSeccion.tsx` (la
  caja de la sección, el encabezado y `hayTexto`, lo que comparten) y el registro en `exclusivas.ts`. Cada sección es un `<section>` con el `id` de `anclaDe` (`queEs`, `comoPedir`,
  `combos`) y `aria-labelledby` hacia su título. Todo texto sale del contrato; las uniones de listas usan `Intl.ListFormat("es-AR")` y los precios, `Precio`. Ningún `overflow` que
  haga scroll (la foto se recorta con `overflow: clip`), para no romper lo `sticky` del lujo.
- **«Qué es un decant».** El título va chico (Hanken 600, `--acento-texto`, sin mayúsculas ni espaciado) y la explicación grande en la fuente de títulos, como la entrada de un diccionario:
  la explicación es lo que se lee. `definicion` no dibuja foto aunque el contrato la traiga (columna de 32 caracteres, centrada); `fotoYExplicacion` pone la foto 4:5 a la izquierda en escritorio (con `order`) y, **en el documento, el texto primero**:
  en el celular el texto va arriba y la foto debajo, contenida a 420 px, con la leyenda en un `<figcaption>` debajo de su caja (ronda 1 de la revisión: así ni la leyenda ni el `alt` de la foto, que dicen «decant», se leen antes que el título y la explicación). La línea del frasco, la leyenda y el botón que llegan en blanco no dejan hueco.
- **«Cómo pedir»** sobre `--fondo-alterno` (rompe el ritmo del catálogo y de los combos, que van sobre `--fondo`). Los tres pasos son una lista ordenada (`role="list"`) sin tarjetas: un
  filete de 1 px arriba de cada paso en escritorio (las tres líneas se leen como una) y al costado en el celular. El número sale de la posición, en la fuente de títulos y `aria-hidden`
  (la lista ya dice «uno de tres»). Los medios de pago y la zona son una `<dl>` con el rótulo de `textos`; sin ninguno no hay fila, y con uno solo se dibuja solo ese.
- **«Combos».** El primero es un panel grande sobre `--superficie` (con foto, dos columnas: nombre grande y ocasión en el texto corrido; **sin foto, una sola columna** de hasta 760 px, con **la ocasión
  en la fuente de títulos** y el nombre como rótulo chico, siempre en el `<h3>`; la primera versión dejaba vacía la mitad derecha), con sus tres perfumes y la casa en una lista y el precio con el botón. Los demás son filas de una lista con una línea fina entre ellas (nombre
  con su ocasión, los perfumes en una frase, precio con botón secundario): nunca tres tarjetas iguales en fila. Sin combos, el componente no dibuja nada (ni el título). El mensaje de cada
  botón reemplaza `{combo}` con el nombre (`mensajeDeConsultaDeCombo`, DP6); la acción con ese mensaje se arma en el componente porque solo este sitio la usa. Un combo sin monto se lee «A consultar»
  en el componente, pero **en un molde que oculta en todo el sitio lo que no tiene precio (`ocultaSinPrecioEnTodoElSitio`, D22) el CMS no lo entrega, ni publicado ni en la vista previa** (ronda 1:
  `aContratoDecantsCombos` descarta el combo sin monto cuando `ocultarSinPrecio`); en los demás moldes llega como «A consultar», como siempre. La vista previa avisa «Combos» no muestra los combos
  que todavía no tienen precio, y si por eso no llega ninguno no dice que haya un perfume inactivo. **Decisión del orquestador: los combos quedan ocultos hasta tener precio, como dice el diseño.**
- **Dos desvíos del despacho, a confirmar por Fabricio.** (1) **Sin `LeyendaIlustrativa` en estas secciones:** el contrato no trae «ilustrativa» para la foto de «Qué es un decant» ni para la de un
  combo, y la regla de publicación de la sección 16 las rechaza si están marcadas: nunca llegan ilustrativas, así que no hay leyenda que dibujar. La leyenda de «Qué es un decant» es el campo
  `leyenda` del cliente, no la de las ilustrativas. (2) **Las fotos de los combos que no son el primero no se dibujan:** las filas son de texto (compactas, sección 8.3). Si el cliente carga fotos de
  los demás combos, no se ven; si hace falta, es una miniatura por fila.
- **Punteros de la revisión de la tarea 14.** (1) `paginaDelSitio.test.tsx` corta ahora en `id="queEs"` (lo que va antes no dice «decant» y la sección siguiente sí lo explica) y fija que «Qué es
  un decant» va segunda. D57 decía que los tests pasaban «sin cambiar una línea»: corregido arriba, en D57. (2) `contenidoDibujable` y `tests/soporte/contenido.ts` se quitaron: los tests usan
  `contenidoDeDecants`. (3) Los restos de Casa Benítez de los tests y del CSS se adaptaron a decants (el 404, el pie de demostración que es un dato del contenido de muestra, el lienzo `sticky` de la
  pasarela en lugar del producto estrella). `registro.test.ts` pasa a exigir componente para todo tipo y variante del molde. (4) Los Steps 4 y 5 de la tarea 14 se cerraron (abajo).
- **Una corrección a la ronda de la tarea 14:** el commit `6d19751` destachó los Steps 4 y 5 de la **tarea 1** (los que dicen «Implementar» y «Verde») y puso ahí el texto de la tarea 14; los de la
  tarea 14 seguían tachados. Se restituyeron los de la tarea 1 y se corrigieron los de la 14.
- **Verificación** (`axs_verif_decants_t15`, CMS en 3101 con `PAYLOAD_SERVER_URL` y `URL_BASE_DE_VISTA_PREVIA=http://localhost:3105`, sitio en 3105): `pnpm --filter @axs/decants build` pasa;
  con una persona titular del cliente `decants`, «Vista previa» del panel abre el sitio y muestra el borrador (no lo publicado); `/vista-previa/en-vivo` se enmarca en el editor del panel.
  Capturas del sitio entero, de cada sección y de cada variante con las dos paletas y los cuatro contenidos (muestra, mínimo, máximo y sin fotos) a 1440 y 390 en
  `.superpowers/sdd/capturas/decants/tarea-15/`; ninguna pasa de ancho (`scrollWidth` igual a `innerWidth`).
- **Hallazgo de la vista previa en local, sin cambiar código:** con el CMS en `localhost:3101` y el sitio en `localhost:3105` las cookies son del mismo host (los puertos no las separan): las
  respuestas de las fotos del CMS (`/api/medios/file/...`) reescriben `__prerender_bypass` y la **primera** carga de la vista previa muestra el borrador, pero al **recargar** vuelve a lo publicado.
  Además, con `next start` sobre `http://` el navegador (Chromium y Chrome) descarta la `__prerender_bypass` que Next marca `SameSite=None; Secure`. Con `next dev` (cookie `Lax`) el recorrido
  anda. No es de decants: lo comparten Casa Benítez y los demás sitios copiados, y con dominios distintos y `https://` (producción) no pasa. Para probar la vista previa a mano en local: `next dev`,
  o dos nombres de host distintos.

**Por qué:** la tarea es de diseño y de integración: el diseño pide cada pieza con una regla (sin tarjetas, el número como contenido de la secuencia, la ocasión como título cuando no hay foto) y la
verificación con sesión de la 14 cerraba aquí, cuando el sitio ya puede dibujar el contenido que la carga publica.
**Costo si está mal:** los dos desvíos (sin leyenda ilustrativa, sin fotos en las filas de combos) son cada uno un cambio de un componente; la jerarquía del título chico de «Qué es un decant» es un
cambio de dos estilos si Fabricio prefiere el título grande.
**Quién:** [Propuesta]; el diseño de las tres secciones, el fondo alterno de «Cómo pedir» y los dos desvíos son de este implementador, a confirmar por Fabricio.

## D59: Lo que decidió la tarea 16, el sitio entero, sus valores finales y la vista previa local (2026-12-27)

**Qué:**
- **Valores finales (Step 3).** Las dos paletas quedan como están: se miraron en las capturas de la página entera con `decantsBotella` y `decantsNoche` a 1440, 768 y 390 px, con y sin
  movimiento reducido, y las secciones que el molde deja ocultas (promociones y opiniones) se vieron una por vez con las dos. Ningún valor cambió, así que la matriz de la tarea 12 no hubo que
  correrla de nuevo más allá de la suite. Los radios (4, 12 y 6 px) quedan; la tipografía cambia solo en cómo se cumple la regla de la sección 13 (siguiente punto). Sin cambios en `packages/secciones/src/paletas/decants.ts`
  salvo su comentario.
- **El serif de cartel solo de 28 px para arriba (sección 13).** Se midió en el navegador cada texto en DM Serif Display. Fuera de la regla estaban el nombre de la tarjeta del catálogo (20 a 24 px), las preguntas frecuentes
  (20 a 27 px), el nombre de cada fila de «Combos» (22 a 28 px), la explicación de «Qué es un decant» (26 px a 390 px), el título de la portada (25 px) y el nombre del negocio en la cabecera y el pie (24 y 26 px). Se arregló lo que es del
  sitio: los combos en fila pasan a 28 px fijos y la explicación a 28 px de mínimo (`tests/hojaDelSitio.test.tsx` mide cada texto en serif de las tres secciones). Lo que dibuja el paquete se arregla desde la hoja del sitio sin tocar el
  paquete: `[data-producto]` y `#faq button` redefinen `--fuente-titulos` como `--fuente-texto`, y el estilo en línea del componente se resuelve en Hanken Grotesk; el nombre de la tarjeta pide su peso (600) en la misma hoja. La ficha no está
  dentro de la tarjeta y conserva el serif. **Dos excepciones que quedan, a confirmar por Fabricio:** (1) el logotipo (cabecera y pie), porque es la marca y no un título (D30); (2) el título de la portada cuando pasa de 40 caracteres
  (el de muestra tiene 51): el paquete lo dibuja desde 25 px (`tamanoDelTitulo`) hasta 932 px de ancho. Subir ese piso a 28 px es un cambio de `packages/secciones` que toca a todos los sitios y no se hizo aquí.
- **Lado a lado con Casa Benítez (Step 2).** Portada, catálogo y ficha de los dos con su paleta clara, a 1440 px (`lado-a-lado/`). Comparten por diseño (D36) la grilla de cuatro columnas, la línea de filtros y la ficha, y por eso el
  catálogo se parece. Se distinguen a primera vista por la tipografía (DM Serif Display en negrita de cartel contra el serif fino de Casa Benítez), el fondo (blanco verdoso contra gris cálido), la portada (foto en caja con sombra a un
  costado contra foto de lado a lado) y las secciones que el catálogo tiene alrededor («Qué es un decant», «Combos» y «Cómo pedir» sobre fondo alterno). No se ajustó la composición ni se tocó el acento. A confirmar por Fabricio.
- **Punteros de las revisiones anteriores.**
  - **T7, tres grupos de filtros entre 720 y 1023 px:** se vio a 800 px (`filtros-800/`). Los tres grupos van uno debajo del otro, cada uno con su filete, y se leen bien; no se cambió nada. Cuesta unos 135 px de alto antes de los perfumes.
  - **T8, el corte entre la leyenda de la foto 1 y la foto de prueba a 390 px:** con las fotos provisorias (fondo blanco) y una prueba cargada con su número a mano (`ficha-con-prueba/`), el corte dependía de un cambio de tono leve entre
    el fondo de la foto, el de la leyenda y el de la prueba. La hoja del sitio le pone a las fotos de la ficha un filete de 1 px (`outline` hacia adentro), así el corte no depende del tono.
  - **T14, el descriptor de la cabecera a 390 px:** `textWrap: "balance"` parte «PERFUMES PARA» y «PROBAR · FORMOSA», sin el punto colgando. **`app/icon.tsx`:** si el CMS no responde, o manda una paleta que no es de este sitio, cae a la paleta Botella
    (dos tests nuevos; en el test del ícono, `beforeEach` devolvía el mock y vitest lo llamaba como limpieza de cada prueba: ahora lleva llaves).
  - **T15, la fecha de vigencia:** salía en seminegrita y casi del tamaño del precio porque heredaba el contenedor del monto; la hoja de «Combos» la deja en peso 400 y 15 px. **Los tres «Consultar» con el mismo nombre accesible:** el título (`<h3>`) de cada combo
    lleva un `id` y su botón `aria-describedby` hacia él. Para eso `BotonDeAccion` (compartido) suma la propiedad opcional `descritoPor`: sin ella el HTML es el de siempre (test en `bandera.test.tsx`), y se comparó contra el sitio de antes (abajo).
  - **T15, el botón flotante de WhatsApp tapa texto a 390 px: no se cambió, se anota.** Es un componente compartido de posición fija (`BotonFlotante`); en cualquier página tapa algo según dónde se pare el scroll, y quien lee lo desplaza. Cambiarlo toca a Sabrina y
    a los demás sitios. Sí se vio que a 390 px puede quedar sobre el botón de la última fila de las promociones; si Fabricio quiere un margen al final de la página o que el botón se esconda sobre un control, es un cambio compartido aparte.
- **Teclado (probado de punta a punta en `teclado/`, 1440 px, build de producción).** El orden del foco sigue el de la página (cabecera, portada, «Qué es un decant», los filtros, los perfumes, «Combos», «Cómo pedir», las preguntas, contacto y el botón flotante). El foco se ve
  en todo menos en las preguntas frecuentes y el botón flotante, que mostraban el anillo del navegador: la hoja les da el de los botones del sitio (2 px en `--acento-texto`, separado 3 px). La ficha se abre con Enter, el foco cae en «Cerrar», el Tab no sale de ella
  (pasa por el navegador y vuelve) y Escape la cierra devolviendo el foco a la tarjeta. Los filtros se eligen y se sueltan con Enter y con Espacio (3 de 9 perfumes con «Casa Zahir», 9 al soltarlo); cada pregunta abre y cierra con Enter.
- **`prefers-reduced-motion`.** Con la preferencia, ninguna animación ni transición corre mientras se recorre la página (`document.getAnimations()` en 0, ningún elemento con transición, sin Lenis) y todo se ve de entrada; sin la preferencia, `Reveal` anima y Lenis está
  encendido. Mismas capturas «quieto» y «movimiento» de las dos paletas.
- **Consola.** Sin errores ni avisos en el build de producción a 1440, 768 y 390 px con las dos paletas, en el teclado y en la vista previa. Con `next dev` y las fotos del CMS, la única salida es el WebSocket de HMR bloqueado por `allowedDevOrigins` cuando el sitio
  se abre en `127.0.0.1` (solo desarrollo).
- **La vista previa en local (Step 4), con la receta que D58 dejó pendiente.** D58 encontró que con el CMS y el sitio en `localhost` con puertos distintos la cookie `__prerender_bypass` se pierde. Se probó la receta que lo resuelve y anda de punta a punta con una persona titular
  del cliente (base `axs_verif_decants_local`, con la carga de las fotos provisorias): **el CMS en `http://localhost:3101` con `URL_BASE_DE_VISTA_PREVIA=http://127.0.0.1:3105` y el sitio, con `next start`, en `http://127.0.0.1:3105`** con `CMS_URL=http://localhost:3101` y
  `URL_DEL_PANEL=http://localhost:3101`. Con los hosts distintos las cookies no se pisan y la `Secure` de `next start` se guarda en `127.0.0.1`. Resultados: el botón «Vista previa» abre el sitio con el borrador («Cómo pedir, borrador sin publicar») que lo publicado no tiene; recargar
  mantiene el borrador; la vista al costado del editor se hidrata y cambia al escribir en el campo, sin guardar; `/vista-previa/cerrar` apaga el modo y la página vuelve a lo publicado; un visitante sin sesión ve lo publicado y no recibe cookie. Dos precisiones: sin `URL_DEL_PANEL` el
  sitio responde `frame-ancestors 'none'` y la vista al costado queda en blanco; con `next dev` el borrador se ve pero la vista al costado no se hidrata (HMR bloqueado entre hosts), así que ahí no se prueba. Con `localhost` para los dos, `next dev` también pierde el borrador al
  recargar. La receta está en `PRODUCT.md`. Las diez fotos del fabricante se ven con «Imagen ilustrativa» (9 en el catálogo, el décimo está inactivo) y ninguna aparece como prueba (`vista-local/`).
- **Comparaciones** (`comparaciones/`, build de producción, dos capturas de cada lado a 1440 y 390 con `compararCapturas.mjs --veredicto`): Sabrina contra `5772c41`, **«Pasa»**; Casa Benítez contra `5772c41`, **«Pasa»**; Acosta contra `5772c41`, **«Pasa»**;
  Acosta y Rocío contra `5cdd713` (el commit anterior a esta tarea), **«Pasa»**. En Casa Benítez y Acosta contra `5772c41` la rama se captura con la leyenda «Imagen ilustrativa» oculta, como en la tarea 10 (las tareas 6 a 10 la sumaron a las fotos marcadas); contra `5cdd713` no hace falta
  ningún truco. Las capturas son idénticas píxel a píxel. Es la prueba de que `descritoPor` no cambia a nadie.
- **Las secciones ocultas del molde** (promociones y opiniones; los combos ya van visibles en la carga) se vieron una por vez con las dos paletas a 1440 y 390 (`ocultas/`) con las secciones de muestra de perfumerías dibujadas por una ruta de verificación que solo existió en el
  worktree, no en un borrador del panel; las fotos de esas secciones dan 404 porque son del muestrario (se ven rotas en la captura, no es un problema del sitio).
- **Hallazgo menor:** `/vista-previa/cerrar` termina en `/vista-previa/no-disponible`, no en la portada. Es el comportamiento copiado de Casa Benítez; no se cambió.

**Por qué:** la tarea cierra el sitio: lo que las capturas y la prueba a mano pedían arreglar se arregló con un test, y lo que es del paquete compartido se resolvió desde la hoja del sitio, salvo la propiedad opcional `descritoPor`, que es lo único compartido que se tocó.
**Costo si está mal:** la regla de los 28 px y sus dos excepciones son una decisión de producto: si Fabricio prefiere el serif en el nombre de la tarjeta, se borra una regla de la hoja; si quiere el logotipo en Hanken, es un cambio de `Cabecera.tsx`. `descritoPor` se puede quitar sin
efecto para los demás sitios (nadie más lo usa).
**Quién:** [Propuesta]; las dos excepciones del serif, el filete de la ficha y la decisión de no tocar el botón flotante son de este implementador, a confirmar por Fabricio.

**Nota a D59 (ronda 1 de la revisión de la tarea 16, 2026-12-27).** Se cierran las dos excepciones que D59 dejaba como pregunta abierta y se corrige un alcance:
- **El título de la portada de más de 40 caracteres ya no baja de 28 px.** Se resuelve en la hoja del sitio, sin tocar `packages/secciones`: `#portada h1` se reconoce por el tamaño que el paquete le escribe en línea (`clamp(25px,3vw,44px)`) y se le pone `clamp(28px, 3vw, 44px)`. Los títulos cortos no se tocan. `hojaDelSitio.test.tsx` ata el selector al tamaño que escribe el paquete (con y sin espacios, porque un componente de cliente vuelve a escribir el atributo con espacios cuando hay menos movimiento): si el paquete lo cambia, la prueba falla. Medido a 320, 390, 768 y 1440 px: 28 px (43,2 px a 1440), sin desborde ni recorte (`scrollWidth` igual a `clientWidth`).
- **La variante «abierta» de las preguntas frecuentes** pasa a Hanken (`#faq dt` se suma a `#faq button`).
- **`[data-producto]` se acota a `[data-producto]:not([data-destacada])`:** el producto grande de las promociones «vitrina» (30 a 44 px) conserva el serif.
- **Otras dos variantes del molde que también rompían la regla** y se corrigen con el mismo recurso: el título de cada casa de la lista del catálogo (24 a 30 px, piso de 28 px) y la cita destacada de las opiniones (24 a 38 px, piso de 28 px). Con las 11 variantes de las secciones del paquete que el molde ofrece (portada, catálogo, promociones, preguntas, opiniones y enlaces) a 320, 390, 768 y 1440 px, ningún texto en DM Serif queda por debajo de 28 px, salvo el logotipo (cabecera y pie), que sigue como excepción por ser la marca.
Queda sin efecto la excepción del título de la portada de D59 y de `PRODUCT.md`; la del logotipo se mantiene.

## D60: Lo que decidió la tarea 17, la pasarela con cuadro de inicio y nota (2026-12-27)

**Qué:**
- **El cuadro de inicio (`inicio`).** `MaterialDePasarela` suma `inicio?: PosterDeLujo` (los dos tamaños, 1440 y 720). La pasarela lo muestra desde que pasa al video hasta que termina la entrada (`tramo === "entrando"`), en la misma `<img>` que
  hoy dibuja el póster: no hay una segunda capa, así que nunca se ve el póster antes de arrancar. En el giro, la salida y al quedar quieta (a los 5 s, o si el corte cae en plena entrada) se ve el póster, que es el último cuadro del tramo central
  y la prueba. La versión estática (lo del servidor, menos movimiento, ahorro de datos, conexión lenta, sin material, video que falla) muestra siempre el póster: el cuadro de inicio es la botella sellada y esconde la prueba. Mientras gira
  una diapositiva se precargan el cuadro de inicio y el póster de la que viene. Sin `inicio`, el HTML y el comportamiento son los de siempre (tests). El comentario del póster en `tipos.ts` dice que en decants es el último cuadro del tramo central.
- **La nota (`nota`).** `SeccionDePasarelaDeProductos.nota: string | null` llega siempre (nula si no hay o si está vacía). El bloque la guarda como texto opcional de 60, sin valor por defecto, y la edita el cliente (no está entre los campos
  de Axs: es una línea de texto, como el título). El componente la dibuja en un `<p data-nota>` hermano del escenario, después de él y antes de la información: debajo del video en escritorio (columna del escenario, con el escenario achicado
  lo que ocupa la nota para que la sección siga llenando la pantalla) y entre el escenario y la información en el celular; nunca dentro del escenario. Sin nota no se dibuja nada ni cambia el HTML de la sección (Casa Benítez no cambia).
- **Migración `20261227_174309_decants_pasarela_nota`** (H1 y H2 del preflight): una columna `nota varchar` en `sitios_pasarela` y en `_sitios_pasarela_v`. Es la última registrada: su `down()` empieza con `comprobarQueLaTandaPuedeBajar`, su
  negativa («down se niega si alguna nota tiene texto», nula o vacía no cuenta, con la cuenta de pasarelas de la publicada y de las versiones) es la primera de `NEGATIVAS` y saltea la tabla o la columna que ya no están (`existeLaColumna`). La
  de bloques de lujo, al bajar, suelta las tablas y las crea sin la columna: los tests con «posteriores» la bajan antes y la suben después (`migracion-lujo`, `migracion-marca-personal`, `migracion-perfumes`, `migracion-productos`,
  `migracion-secciones-de-productos`, `migracion-tanda-de-los-moldes`, `mudanza-de-contenido`), y las listas de nombres de `migracion-decants-catalogo`, `migracion-decants-secciones` y `migracion-decants-valores` incluyen la nueva. Contra
  `axs_verif_decants_pasarela`: aplicada, revertida y reaplicada con la huella `pg_dump --schema-only` (`df1dd730d793320c` antes, `b5f4cee7d73e8048` aplicada, `df1dd730d793320c` revertida, `b5f4cee7d73e8048` reaplicada); `migrate:create`
  dijo «No schema changes detected»; sin identificadores de 64 caracteres o más.
- **Las herramientas del material de lujo de decants** (`sites/perfumerias/decants/pruebas/lujo/`, `lib/lujo/`): copias de las de Casa Benítez con tres diferencias. (1) Solo la pasarela: el molde no tiene producto estrella, y una carpeta
  `grande/` o `chico/` es un archivo «de sobra». (2) **Las duraciones son las de la tabla de la sección 18 del diseño, no las de Casa Benítez** (entrada de 0,8 a 1 s, tramo central hasta 3,6 s, salida de 0,6 a 1 s): con las de Casa Benítez
  (giro de 4 a 6 s) el material de decants, que dura 3,6 s a lo sumo, no pasaba. El mínimo del tramo central, 1,5 s, es de la herramienta para detectar un archivo cortado; los dos máximos garantizan solos que entrada y tramo central suman 4,6 s o
  menos. (3) El cuadro de inicio opcional: `inicio-1440.webp` e `inicio-720.webp`, los dos juntos o ninguno, con el presupuesto y la medida de un póster; el manifiesto lo trae solo en las diapositivas que lo tienen, las sumas lo incluyen,
  `traer.mjs` lo copia y `cache.ts` le pone la caché de un año. `manifiesto.ts` y `material.sha256` vacíos (el material filmado llega con la tarea 18; las fotos del fabricante nunca entran), `package.json` suma `lujo:traer` y también el `prebuild`
  que verifica `public/lujo/` (el mismo de Casa Benítez, D68, que `verificar.mjs` dice que corre antes de cada build), `next.config.ts` suma `headers()` con la caché del material y `lib/registro.ts` suma `crearRegistroDeLujo(MANIFIESTO)`. El molde
  de decants sigue sin listar la pasarela (DP12): el registro tiene el componente y ninguna página lo pide.
- **Cómo queda el póster mientras llega el cuadro de inicio.** El cuadro de inicio se dibuja encima del póster (que sigue debajo) y solo en la entrada. Primero se hizo con una sola imagen que cambiaba de dirección; con la red limitada
  (Chromium, `Network.emulateNetworkConditions`) la imagen nueva, un elemento nuevo en el modo video, quedaba en blanco hasta llegar. Con el póster debajo se ve el que ya estaba en pantalla.
- **Probado a mano** (`.superpowers/sdd/capturas/decants/tarea-17/red/`, la página de prueba del paquete armada con `servir.mjs --construida`, material de prueba con cuadro de inicio y nota): con «Fast 4G» (9 Mb/s, 165 ms), a 1440 y a 390 px, la
  pasarela pasa al video, el cuadro de inicio se ve en la entrada (llega en unos 150 a 300 ms), el giro corre una vez y queda el póster; sin cuadro de inicio, igual que antes. Con «Slow 3G» (400 kb/s, 2000 ms) Chromium informa `effectiveType`
  `2g` y la pasarela se queda en la versión estática con el póster, sin pedir ningún video; sin la API de conexión (como Safari) pasa al video igual y el límite de 5 s se cumple (a los 6,9 s desde el primer cuadro queda en el póster, contando la
  espera de la red). Los clips de prueba pesan 5 KB: no prueban que el primer video no llegue en 4 s, que cubre el test con tiempo falso. Safari y un iPhone quedan para Fabricio.
- **La página de prueba del paquete** (`packages/secciones/pruebas/lujo/pagina.tsx`) suma `?inicio=si` y `?nota=si`, y el material de prueba suma `prueba/inicio-1440.webp` e `inicio-720.webp` (el primer cuadro de la entrada de prueba, hecho con
  `ffmpeg` y `cwebp`, 3,8 KB y 1 KB).

**Por qué:** el póster de decants es el último cuadro (la prueba) y la entrada empieza en la botella sellada: sin cuadro de inicio, al pasar al video la pasarela mostraba el póster y saltaba a la botella. Mostrar el cuadro de inicio solo en la
entrada y el póster en todo lo demás evita el salto sin esconder la prueba en la versión estática ni en ningún momento en que la pasarela queda quieta (D31, D41).
**Costo si está mal:** si Fabricio prefiere que la versión estática muestre el cuadro de inicio, es una línea en `PasarelaEstatica`; si prefiere la nota solo de Axs, el campo pasa a `ACCESO_DE_AXS`; si las duraciones de la sección 18 se
relajan, se cambian en `DURACION_DE_LOS_TRAMOS` de `material.mjs`. Quitar `nota` o `inicio` es borrar una columna (la migración) y un campo opcional.
**Quién:** [Decidido por Axs el 2026-12-27, a confirmar por Fabricio]: la nota la edita el cliente, la versión estática muestra siempre el póster, las duraciones de la sección 18 en las herramientas de decants (con el mínimo de 1,5 s del
tramo central) y el prebuild. El cuadro de inicio mismo es [Propuesta] desde D31.

**Corrección a D60 (ronda 1 de la revisión de la tarea 17, 2026-12-27).** El primer punto de «Qué» describe el enfoque que se abandonó después de la prueba con «Slow 3G» (el cuadro de inicio en la misma `<img>` que el póster, sin segunda capa). Lo que
vale, y lo que hace el código, es lo que dice el punto «Cómo queda el póster mientras llega el cuadro de inicio»: una segunda `<img data-inicio>` encima del póster, que sigue debajo, solo con el tramo de entrada; en el giro, la salida y al quedar quieta
queda solo el póster. La prueba a mano se repitió con capturas y tiempos en `.superpowers/sdd/capturas/decants/tarea-17/ronda-1/` (ver el informe de la tarea).


## D61: Lo que decidió la tarea 19, los documentos y la verificación de punta a punta (2026-12-27)

**Qué:**
- **Documentos** (`56f4bfa`): `docs/arquitectura/overview.md` (estructura, seed, catálogo y secciones; modelo de datos: la marca `esIlustrativa` de `medios` y los campos del producto; roadmap: fila 4c), `CLAUDE.md` (el sitio en la
  estructura del monorepo), `packages/secciones/README.md` (filtros, ficha, leyenda ilustrativa, cuadro de inicio y nota) y `docs/anti-ia-principios.md` (la leyenda debajo de la foto y fuera de su caja). El plan escribe `medios.esGenerada`;
  el campo que construyó la tarea 2 es `esIlustrativa` y es ese el que se documentó. **La tarea 18 (el video filmado) se difiere** porque no hay material: los documentos dicen que el molde de decants no ofrece todavía la pasarela y que
  entra con su material (DP12); la tarea 17 dejó las herramientas, el registro, el cuadro de inicio y la nota listos.
- **El camino completo** (`axs_verif_decants_punta`, CMS de producción en 3101 con `URL_BASE_DE_VISTA_PREVIA=http://127.0.0.1:3105`, sitio con `next start` en `http://127.0.0.1:3105` con `CMS_URL=http://localhost:3101` y `URL_DEL_PANEL=http://localhost:3101`, la
  receta de D59): Axs crea el cliente `decants` y su sitio con «Guardar borrador» desde el panel (nace de la plantilla); sube una foto marcada como generada; el titular carga perfumes con notas simples, para cuándo y presentaciones (una de 10 ml sin monto) y se le
  rechaza, con el mensaje de la regla, repetir una nota, desmarcar la foto («Solo Axs puede desmarcar «Foto ilustrativa».»), usarla de prueba, cambiar el número sin cambiar la foto y un número con otra forma; «b 07» se guarda «B07»; publicar con la plantilla se rechaza (textos de
  ejemplo y falta la foto de portada) y con la foto marcada de portada también («usa una foto ilustrativa»); completado con una foto real, se publica. Axs no puede marcar una foto en uso como foto de prueba y sí desmarcar la foto 1. El sitio muestra los filtros con siete
  perfumes (el molde los pide desde seis), 4 con «Casa Zahir» y 4 con «Noche», la ficha con la foto 1 y «Imagen ilustrativa» debajo, la prueba con «Botella B08», sin la presentación de 10 ml sin monto, y la consulta de WhatsApp con «Hola, vi el sitio…», la casa y la presentación. Consola
  sin errores ni avisos en el sitio (1440 y 390 px). Capturas en `.superpowers/sdd/capturas/decants/tarea-19/punta/`. Los pasos del titular se hicieron por la API con su sesión (mismas colecciones y reglas); el panel se usó para lo de Axs y para dos rechazos del titular.
- **La tabla de la tarea 19** (27 roturas a mano en un `git worktree` temporal fuera del repo, una por vez; todas las hizo notar la suite; `git status` del worktree limpio al final). Las rutas de `apps/cms` van desde la raíz del repo:

| Id | Regla | Archivo y línea rotos | Cae (de) | Un test que cae |
|---|---|---|---|---|
| R01 | el formato del número de botella | `apps/cms/src/collections/Productos.ts:262` | 1 (17) | el número de botella con otra forma se rechaza con el mensaje de la etiqueta y no se guarda |
| R02 | las notas simples sin repetir | `apps/cms/src/collections/Productos.ts:184` | 1 (17) | las notas simples una nota repetida sin mayúsculas ni tildes se rechaza |
| R03 | la foto de prueba es real (no marcada) | `apps/cms/src/collections/Productos.ts:167` | 2 (40) | la foto de prueba de un producto es real un producto no guarda como prueba una foto marcada |
| R04 | cambiar de botella pide otra foto de prueba | `apps/cms/src/collections/Productos.ts:202` | 2 (17) | la foto de prueba cambiar el número con la misma foto de prueba se rechaza |
| R05 | solo Axs desmarca una foto ilustrativa | `apps/cms/src/collections/Medios.ts:69` | 4 (23) | quién cambia la marca de una foto una persona del cliente la enciende y no la apaga |
| R06 | no se marca una foto que está en uso | `apps/cms/src/collections/Medios.ts:80` | 6 (23) | encender la marca de una foto que está en uso marcar una foto que usa una sección se rechaza y nombra la sección |
| R07 | la regla de publicación de las fotos ilustrativas | `apps/cms/src/secciones/reglas/publicacion.ts:455` | 12 (59) | el molde marcaPersonal un sitio con una foto ilustrativa en una sección no se publica |
| R08a | foto de prueba marcada: no sale (publicado, vista previa y vista al costado) | `apps/cms/src/secciones/contrato/comunes.ts:100` | 1 (23) | la foto de prueba en el contrato una foto de prueba marcada no sale aunque se haya guardado saltando el hook |
| R08b | foto de prueba de otro cliente: no sale (publicado, vista previa y vista al costado) | `apps/cms/src/secciones/contrato/comunes.ts:100` | 2 (23) | el producto en el contrato trae las claves nuevas aunque el producto no tenga datos |
| R09a | ocultar en el endpoint: el catálogo | `apps/cms/src/secciones/bloques/catalogo.ts:116` | 4 (65) | presentaciones sin precio con ocultar, la presentación sin monto no llega y el producto sin ninguna con monto tampoco |
| R09b | ocultar en el endpoint: promociones, combos y lujo | `apps/cms/src/secciones/contrato/productos.ts:144` | 5 (65) | D22 en todo el sitio: si el catálogo oculta lo que no tiene precio, las demás secciones también con ocultar, en un mo... |
| R10 | la regla del catálogo con ocultar | `apps/cms/src/secciones/reglas/publicacion.ts:268` | 1 (102) | presentaciones sin precio un catálogo visible con ocultar y ningún producto con precio no se publica; con uno, sí, y ... |
| R11a | género y familia por molde: al guardar un producto | `apps/cms/src/collections/Productos.ts:228` | 7 (23) | el género y la familia según el molde del sitio del cliente un producto de un cliente con sitio genérico no se guarda... |
| R11b | género y familia por molde: al guardar un sitio | `apps/cms/src/collections/Sitios.ts:106` | 3 (23) | el molde de un sitio no deja pasar productos sin género ni familia a un molde que los pide un cliente con un producto... |
| R11c | género y familia por molde: el molde de decants las declara opcionales | `packages/cms-client/src/catalogo/decants/molde.ts:46` | 1 (29) | el molde decants, tal como lo declara el código un cliente con un sitio del molde decants guarda un perfume sin géner... |
| R12a | combos con perfumes de otro cliente: no se guardan | `apps/cms/src/secciones/reglas/hooks.ts:161` | 2 (44) | «Combos»: lo que se guarda un combo con un perfume de otro cliente no se guarda, tampoco en un borrador, y no cambia ... |
| R12b | combos con perfumes inactivos o ajenos: no llegan al sitio | `apps/cms/src/secciones/bloques/decants/combos.ts:82` | 6 (44) | «Combos»: lo que llega un combo con un perfume inactivo no llega, y los demás combos sí; la vista previa tampoco lo m... |
| R13 | la leyenda ilustrativa fuera de la caja de la foto (tarjeta del catálogo) | `packages/secciones/src/catalogo/catalogo/TarjetaDeProducto.tsx:70` | 2 (83) | la leyenda ilustrativa en el catálogo en grilla una foto marcada lleva la leyenda debajo y fuera de la caja de la foto |
| R14 | el número de botella sin foto de prueba no se dibuja | `packages/secciones/src/catalogo/catalogo/DatosDelProducto.tsx:98` | 5 (83) | la prueba: la foto del decant junto a la botella sin foto de prueba no hay prueba ni número |
| R15-productos | el down() de 20261222_132643_decants_productos se niega con datos | `apps/cms/src/migrations/20261222_132643_decants_productos.ts:65` | 3 (6) | la migración de los campos de decants de productos un producto con notas simples: se niega sin cambiar nada y dice cu... |
| R15-medios | el down() de 20261222_135847_decants_medios se niega con datos | `apps/cms/src/migrations/20261222_135847_decants_medios.ts:33` | 2 (5) | la migración de la marca de foto ilustrativa revertir con una foto marcada se niega, sin cambiar nada, y dice cuántas |
| R15-genero_y_familia | el down() de 20261222_144416_decants_genero_y_familia se niega con datos | `apps/cms/src/migrations/20261222_144416_decants_genero_y_familia.ts:37` | 2 (6) | la migración del género y la familia opcionales revertir con un género nulo se niega, sin cambiar nada, y dice cuánto... |
| R15-catalogo | el down() de 20261222_152154_decants_catalogo se niega con datos | `apps/cms/src/migrations/20261222_152154_decants_catalogo.ts:130` | 7 (14) | la migración del catálogo extendido revertir con datos que se perderían se niega, sin cambiar nada, y dice cuántos si... |
| R15-secciones_valores | el down() de 20261226_185037_decants_secciones_valores se niega con datos | `apps/cms/src/migrations/20261226_185037_decants_secciones_valores.ts:100` | 3 (8) | las migraciones de las secciones exclusivas de decants revertir la tanda con una acción que lleva a «Cómo pedir» se n... |
| R15-secciones_bloques | el down() de 20261226_185038_decants_secciones_bloques se niega con datos | `apps/cms/src/migrations/20261226_185038_decants_secciones_bloques.ts:43` | 1 (8) | las migraciones de las secciones exclusivas de decants con una sección de decants guardada, la de bloques se niega si... |
| R15-valores | el down() de 20261226_195905_decants_valores se niega con datos | `apps/cms/src/migrations/20261226_195905_decants_valores.ts:66` | 4 (8) | la migración del molde y de las paletas de decants con un sitio del molde decants, se niega sin cambiar nada y dice l... |
| R15-pasarela_nota | el down() de 20261227_174309_decants_pasarela_nota se niega con datos | `apps/cms/src/migrations/20261227_174309_decants_pasarela_nota.ts:45` | 2 (8) | la migración de la nota de la pasarela revertir con una nota con texto se niega, sin cambiar nada, y dice cuántas pas... |

  El filtro de la foto de prueba (R08) es una sola función (`aMedioDePrueba`) que arma lo publicado, la vista previa y la vista al costado, y los tests que caen afirman los tres caminos.
- **Peso** (Lighthouse 13.7.0, modo celular, nueve perfumes activos de diez cargados, build de producción, tres corridas por modo): estrangulamiento simulado, LCP 4,7 s, FCP 1,2 s, CLS 0,017; con estrangulamiento real (Slow 4G y CPU x4), LCP 3,3 s (igual al FCP); **peso total 1.145 KiB**
  en 34 pedidos (fuentes 494 KiB, imágenes 380, JavaScript 214, estilos 40). Casa Benítez, en la misma máquina: 971 KiB, LCP 1,8 s simulado (una corrida de 4,1 s) y 2,7 s real. Sin estrangular el LCP es de 139 ms. El LCP es la foto de portada (cargada con prioridad); lo atrasa el FCP, por las
  dos hojas de estilo que bloquean el pintado y las tres fuentes de íconos (unas 435 KiB), que son iguales en los demás sitios del paquete. No se cambió nada.
- **Lo que dejó abierto la tarea 17 («Slow 3G» y el cuadro de inicio):** no es un defecto. Sin la API de conexión, con «Slow 3G» y un video que llega tarde (como uno real), el cuadro de inicio se ve desde que carga (9,6 s) hasta que, a los 4 s de pasar al video, la pasarela cae a la versión estática y queda el
  póster (11,3 s); sin cuadro de inicio se ve el póster. Con los clips de prueba de 5 KB el video llega junto con los cuadros y el cuadro de inicio se ve unos 0,45 s antes de que la entrada corra encima. La captura de la tarea 17 mostraba el póster porque `page.screenshot` de Playwright espera a las
  fuentes web y con «Slow 3G» se tomó 4 s después. Sin cambio de código. Capturas y tiempos en `.superpowers/sdd/capturas/decants/tarea-19/slow-3g/`.
- **Sin arreglos:** la verificación no destapó ningún defecto del código, así que no hay commit de código ni comparación nueva de Sabrina contra `5772c41` (el último «Pasa» es el de D59).
- **Suite:** `pnpm test` completa y sola, con el árbol en `56f4bfa` (solo documentos sobre `08c43a7`), exit 0, sin «Unhandled» ni «Errors»: cms-client 9 archivos y 229 tests, secciones 40 y 723, cms 159 y 3055, genéricos 24 y 212, Sabrina 22 y 166, Casa Benítez 20 y 128, decants 25 y 193. `pnpm typecheck` y `pnpm lint` sin errores.

**Por qué:** la tarea cierra el plan hasta donde se puede sin el video: los documentos dicen lo que existe (y lo que no), y la verificación mide que las reglas del producto, de la foto y de la publicación realmente frenan, y no solo que los tests pasen.
**Costo si está mal:** los documentos son texto. La fila «4c» del roadmap y la frase de `docs/anti-ia-principios.md` se reescriben sin tocar el código. El peso del sitio es el de todos los sitios del paquete: bajarlo (fuentes de íconos con solo los glifos usados, estilos que no bloquean) es un
cambio compartido aparte.
**Quién:** [Decidido por Axs el 2026-12-27, a confirmar por Fabricio]: el nombre «4c» del proyecto en el roadmap, la redacción de la regla de la leyenda en `docs/anti-ia-principios.md`, hacer el recorrido del titular por la API y no por cada formulario, y no tocar el peso del sitio aquí.

## Corrección a D60 y a D68 de la 4b: la verificación del material va dentro de `build` (2026-12-27)

**Qué:** D60 dice que `package.json` suma «el `prebuild` que verifica `public/lujo/`». Desde esta corrección, en los dos sitios a medida (decants y Casa Benítez) el script `build` es `node pruebas/lujo/verificar.mjs && next build` y no hay `prebuild`. El test de `verificar.test.ts` de cada sitio
corre el script `build` tal como está en el `package.json`, con un `next` que solo deja una marca: con el material que no es el del manifiesto sale con 1 y `next` no corre; con el material bueno, `next` corre. Los comentarios de `verificar.mjs`, de los tests y de ADR-007 hablan de «el script `build`» y no de un `prebuild`.
**Por qué:** la revisión final de la rama (`revision-final-sitios.md`, I1) dijo que pnpm 10.33.0 no corre los scripts `pre` y `post`, y que la verificación no guardaba ningún build. **Esa premisa no se pudo reproducir:** en este repo, con pnpm 10.33.0, `pnpm --filter @axs/decants build` con un manifiesto que no
coincide mostró `@axs/decants@0.1.0 prebuild`, imprimió «el build no sigue» y salió con 1 (`ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL`); en un paquete de prueba fuera del repo, `pnpm run build` imprimió `PRE-RAN` y después `BUILD-RAN`; y la documentación de pnpm da `enablePrePostScripts` en `true` por omisión. Ningún `.npmrc` ni
`pnpm-workspace.yaml` del repo lo toca. Es decir, D60 y D68 no estaban rotos. Se cambia igual, por una razón más chica: dentro de `build` la guardia no depende de un ajuste de pnpm (`enable-pre-post-scripts`) que cualquiera puede apagar en su configuración o en la imagen, y el test mide la conducta del script y no un texto. Costo
cero: el mismo comando corre una sola vez.
**Costo si está mal:** quien quiera volver al `prebuild` cambia dos líneas por sitio y el test. Nada más depende del nombre.
**Quién:** [Decidido por Axs el 2026-12-27, a confirmar por Fabricio]: mover la guardia de `prebuild` a `build` aunque la causa que dio la revisión no se reprodujo.

## D62: La revisión final de la rama, las cinco roturas que faltaban, el JSON contra `5772c41` y los arreglos de la tanda (2026-12-27)

**Qué:** tres revisores leyeron la rama entera (`5772c41..9a5bf94`: el CMS, los paquetes y los sitios con los documentos; sus informes, fuera de git, en `.superpowers/sdd/tareas-2027-01-feat-sitio-decants/revision-final-*.md`). Ninguno encontró un defecto crítico. Esta entrada junta lo que se hizo con lo que dijeron.

- **Cinco reglas que D61 no había roto** (CLAUDE.md pide romper a propósito las reglas de permisos y de contenido público antes de cerrar). Cada una se rompió sola, sobre un `git worktree` temporal fuera del repo (el árbol en `88a8006`, `pnpm test` completo en `apps/cms` por rotura: 159 archivos y 3.055 tests, unos 7 minutos cada una), y se restauró con `git checkout` antes de la siguiente; el worktree quedó limpio y se borró. **La suite notó las cinco; no hizo falta escribir ningún test.**

| Id | Regla | Archivo y línea rotos | Cae (de) | Un test que cae |
|---|---|---|---|---|
| R16 | la bandera `imagenIlustrativa` que prende la leyenda (rota a `false`) | `apps/cms/src/secciones/contrato/productos.ts:92` | 7 (3.055) en 6 archivos | `armarContenido` los productos del armado: imagenIlustrativa es verdadero solo con la foto 1 poblada, del cliente y marcada |
| R17 | la foto de prueba es de la biblioteca del cliente, al guardar un producto (se saca `imagenDePrueba` de `CAMPOS_DE_FOTO`) | `apps/cms/src/collections/Productos.ts:115` | 1 (3.055) | la foto de prueba de otro cliente se rechaza, al crear y al cambiar |
| R18 | juzgar la marca antes de reemplazar el archivo (el hook sale sin hacer nada) | `apps/cms/src/collections/Medios.ts:107` | 2 (3.055) | reemplazar el archivo y cambiar la marca en el mismo pedido: una persona del cliente no desmarca una foto así, y el archivo anterior sigue en su lugar |
| R19 | el nombre provisorio no se publica (la regla devuelve siempre vacío) | `apps/cms/src/secciones/reglas/publicacion.ts:425` | 4 (3.055) en 2 archivos | la regla del nombre provisorio: un sitio de decants que conserva el nombre provisorio no se publica, y dice qué falta |
| R20 | la segunda barrera de la foto del combo (se saca la condición de la foto ilustrativa) | `apps/cms/src/secciones/bloques/decants/combos.ts:93` | 1 (3.055) | «Combos»: la foto del combo marcada como ilustrativa no llega, aunque una regla fallara; la de otro cliente tampoco |

  Los tests que caen con R16 son siete: `armarContenido` (1), `producto-extendido-en-el-contrato` (2), `carga-de-muestra` (1), `carga-de-casa-benitez` (1), `acosta-y-casa-benitez-sin-cambios` (1) y `carga-de-decants` (1). Con R17 a R20 cae, además, siempre el mismo test de `carga-de-decants` («la carpeta por omisión es la de las fotos provisorias fuera de git, que git ignora»): **no es de ninguna rotura**, falla igual con el worktree sin tocar porque `git check-ignore` no encuentra `.superpowers/` en un worktree (esa carpeta está fuera de git), y no se cuenta en la tabla.
- **El JSON publicado contra `5772c41`** (el paso 3 de la tarea 9, que nadie había repetido sobre la rama entera). Base `axs_verif_json_antes`: un worktree de `5772c41` con su propia instalación migró y cargó con `cms:seed -- --forzar` (con `NODE_ENV=production`); se leyó lo publicado de Acosta, Casa Benítez, Sabrina y Rocío Villalba con `leerContenidoPublicado` (la función del endpoint, `zz-dump.ts` con los cuatro slugs); un worktree de `88a8006` aplicó sus ocho migraciones de decants sobre la misma base y se leyó otra vez; se comparó con `herramientas/comparar.mjs` y `sinLasClavesNuevas`:

  ```
  perfumeria-acosta: IGUAL (secciones 6, productos 25, bytes 20572); después trae las claves nuevas: true
  casa-benitez: IGUAL (secciones 11, productos 27, bytes 25131); después trae las claves nuevas: true
  sabrina: IGUAL (secciones 12, productos 0, bytes 11511); después trae las claves nuevas: false
  rocio-villalba: IGUAL (secciones 13, productos 0, bytes 9545); después trae las claves nuevas: false
  ```
  Sin quitar las claves, la lista completa de lo que cambia (rutas nuevas, ninguna quitada, ningún valor distinto en las rutas comunes) es solo esto. **Acosta:** de cada producto `notasSimples`, `paraCuando`, `numeroDeBotella`, `imagenIlustrativa` e `imagenDePrueba`; del catálogo `gruposDeFiltros`, `minimoParaFiltros` y los textos `paraCuando`, `botella` y `prueba`; de los ajustes `textosDeFotos` (`ilustrativa` e `ilustrativaDetalle`). **Casa Benítez:** lo mismo, más `nota` en la pasarela. **Sabrina y Rocío:** solo `textosDeFotos`. Control: con un monto cambiado a mano, Acosta da DISTINTO (la comparación mide). Los mensajes de WhatsApp, los textos alternativos y el resto de lo que no se ve no cambian.
- **Los arreglos de la tanda** (cada uno en su commit, con su test): las cargas marcadas ya no dependen de las fotos reales del muestrario (`6ee812c`; se probó con un `lapacho.webp` de prueba en la copia de la carpeta dentro del worktree, nunca en la real: con el código viejo fallan los dos tests «se carga marcada», con el nuevo pasan); la verificación del material pasa a `build` (ver la corrección a D60 de arriba, `88a8006`); `Medios` sin duplicar (`d8bf6c5`); una nota de la pasarela de solo espacios es una nota ausente (`8a32278`); los encabezados de cuatro migraciones (`a6ec7d5`). [Decidido por el orquestador de la revisión el 2026-12-27, a confirmar por Fabricio]: `disableDuplicate` en `Medios` (la otra salida era que la copia heredara la marca) y que una nota con espacios no llegue al sitio ni como texto.
- **Lo que no se arregló, a propósito:** los diferidos «fix later» de los tres informes (por ejemplo las claves nuevas del contrato sin valor por defecto para una respuesta en caché de antes de migrar, `unirLista` en el servidor, `lugaresDondeSeUsaLaFoto` sin acotar al cliente de la foto, el piso de 28 px en `packages/secciones`, las excepciones del serif de la cabecera y del 404). Están en los informes y en el cierre del README.

**Por qué:** una suite en verde no prueba que las reglas frenen: prueba que las reglas que tiene un test hoy no se rompieron. Romper la regla y ver caer un test es la única forma de saber que el test la mide.
**Costo si está mal:** son documentos, tests y dos arreglos chicos; `disableDuplicate` se saca en una línea si Fabricio prefiere que la copia herede la marca.
**Quién:** [Propuesta]; los dos arreglos de arriba, como están dichos.

## D63: Las decisiones del plan usadas, DP1 a DP13 (2026-12-27)

**Qué:** las trece decisiones de «Decisiones del plan» de `tareas.md` se usaron así. Lo que cambió al ejecutarlas ya está en la decisión de cada tarea; acá se junta en un lugar.

| DP | Qué decía | Tarea que la usó | Cómo quedó |
|---|---|---|---|
| DP1 | Claves de las tres exclusivas (`decantsQueEs`, `decantsComoPedir`, `decantsCombos`), sus variantes, familias y etiquetas en `catalogo/decants/claves.ts` | 11 (D54) | Como el plan. |
| DP2 | Vocabulario de producto: momentos, estaciones, grupos de filtros, tope de notas, formato del número, `MINIMO_PARA_FILTROS = 9`, `claveDeComparacion` y `normalizarNumeroDeBotella` | 1, 4 y 5 (D43, D46, D47) | Los tipos se llaman `MomentoDelDia` y `EstacionDelAnio` (`Momento` ya era un tipo del contrato). Toda comparación de notas y de casas pasa por `claveDeComparacion`. |
| DP3 | `Molde` suma `ofreceLogo`, `generoYFamiliaOpcionales` y `minimoParaFiltros`; `armarMolde` rechaza un mínimo que no sea entero de 2 o más | 4, 11 y 12 (D46, D54, D55) | Como el plan. La tarea 11 sumó `ocultaSinPrecioEnTodoElSitio` con el mismo patrón (D54), que declara solo `MOLDE_DECANTS`. |
| DP4 | Género y familia sin `required`, con una regla de cada guardado según el molde del sitio del cliente | 4 (D46) | Como el plan, con los mensajes dichos; la descripción del panel quedó sin el «Opcional.» del diseño, porque para los moldes genéricos no lo es. El criterio es una sola función (`elMoldePermiteProductosSinGenero`). |
| DP5 | `ContextoDeArmado.molde` y `SeccionDeCatalogoSchema.minimoParaFiltros`: el mínimo de los filtros viaja en el contrato | 5 (D47) | Como el plan. |
| DP6 | `mensajeDeConsultaPara`, `accionDeConsulta` con el marcador `{casa}`; `mensajeDeConsultaDeCombo` | 4 y 11 (D46, D54) | Como el plan; un mensaje sin `{casa}` da el texto de siempre. |
| DP7 | `lugaresDondeSeUsaLaFoto` en `archivosEnUso.ts` | 2 (D44) | Como el plan. La revisión final anotó que lee todos los sitios y todos los productos sin filtrar por el cliente de la foto: es una pérdida mínima si Axs cambia una foto de dueño y queda diferida. |
| DP8 | `aMedioDePrueba`: nulo si no está poblada, es de otro cliente o está marcada; nunca silueta | 4 (D46) | Como el plan; es la segunda barrera del endpoint (la primera son los hooks de la colección). |
| DP9 | `AjustesSchema.textosDeFotos` con topes 24 y 120 | 5 (D47) | Como el plan; llega siempre al contrato y con un valor por defecto. |
| DP10 | `LeyendaIlustrativa`, un `<p>` hermano de la caja de la foto | 6 (D48) | Como el plan. Dónde va en cada sección lo fijó D48 (dentro de un botón es un `span` con `aria-describedby`; en la pasarela va con la información del producto, y esa ubicación queda a confirmar por Fabricio). |
| DP11 | Los filtros por grupo en `partes.tsx` (`Filtro`, `valoresDelProducto`, `filtrosDe`, `filtrar`) | 7 (D49) | Como el plan. D49 sumó que la lista agrupa por casa con la misma clave que el filtro y que momento y estación salen en el orden de su vocabulario. |
| DP12 | La pasarela entra al molde con su material (tarea 18) | 12, 13 y 17 (D55, D56, D60) | **Diferida:** no hay material filmado. `MOLDE_DECANTS` no la lista, la carga no la pone, y la tarea 17 dejó las herramientas, el registro, el cuadro de inicio y la nota listos. |
| DP13 | Datos de prueba: `fixtures/decants.ts` con diez perfumes y el contenido de prueba | 11 y 13 (D54, D56) | La etiqueta del frasco entero es «frasco de 100 ml» y no «frasco cerrado de 100 ml» (la colección admite 20 caracteres por etiqueta y esa tiene 24). La carga arma el sitio antes que los perfumes, y no al revés como decía el plan, porque sin sitio del molde la colección exige género y familia. |

**Por qué:** el plan pide dejar asentadas en `decisiones.md` las decisiones del plan que se usaron, para que quien lea el expediente no tenga que cruzar `tareas.md` con las trece decisiones de las tareas.
**Costo si está mal:** es una tabla de lectura; no cambia código.
**Quién:** [Propuesta]

## Notas de redacción a D55 y a D62 (2026-12-27)

**Qué:** dos correcciones de texto, sin cambiar ninguna decisión, que la segunda revisión de la tanda final pidió dejar escritas.
- **D55** dice que los valores de `campoBorde` quedaron «oscurecidos». Es cierto para `decantsBotella` (`#BCC9C3` pasó a `#7E8E87`) y falso para `decantsNoche`, cuyo `#3D524B` pasó a `#62796F`, que es más claro: se aclaró para llegar a 3:1 sobre un fondo oscuro. En los dos casos el cambio es solo para pasar la matriz de contraste, y el molde no dibuja formulario.
- **D62** dice que el test `carga-de-decants` «la carpeta por omisión… que git ignora» cae «con R17 a R20». Cae en toda corrida hecha en un worktree, también en la de R16 y en la del worktree sin ninguna rotura, porque `git check-ignore` no encuentra `.superpowers/` ahí. El conteo de R16 (7 tests en 6 archivos) ya lo deja afuera; solo la redacción era incompleta.
**Por qué:** `decisiones.md` es solo de agregado; una frase imprecisa se corrige con una nota al final.
**Costo si está mal:** ninguno, es texto.
**Quién:** [Propuesta]
