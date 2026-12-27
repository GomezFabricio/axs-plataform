# Diseño: sitio a medida de un negocio de decants

**Estado:** diseño escrito el 2026-12-20, sin plan y sin implementar.
**Cliente:** un negocio de Formosa de dos socios que vende decants de 5 y 10 ml de perfumes, mayormente
árabes, y frascos cerrados cuando hay stock. Plan a medida. Nombre **[pendiente del cliente]**.
**Fuente:** el brief del cliente, versión 1 del 2026-12-20, con los choques resueltos por Fabricio ese
día (`.superpowers/sdd/decants/brief-del-cliente.md`, en adelante «el brief»). Referencia visual de la
marca v0: el artefacto que cita el brief.
**Parte de:** el diseño del molde de perfumerías (`docs/auditoria/cambios/2027-01-feat-molde-perfumerias/`,
en adelante «el 4b», con sus decisiones D1 a D73) y el del molde de marca personal
(`docs/auditoria/cambios/2027-01-feat-molde-marca-personal/`, «el proyecto 4»). Este documento no los
repite: los nombra. Cuando cita una decisión de otro expediente, dice de cuál; las D sin expediente son
de este.

Marcas:
- **[Decidido por Fabricio el 2026-12-20]**: aprobado por Fabricio.
- **[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]**: decisión de producto de este diseño, con
  su motivo.
- **[Propuesta]**: decisión técnica de este diseño.
- **[pendiente del cliente]**: dato que el brief deja abierto. El diseño funciona sin él (sección 20).

Vocabulario del brief, que el diseño respeta: **frasco** es el envase cerrado que se vende; **botella**
es la abierta de la que se fracciona; **decant** es el frasquito de 5 o 10 ml.

---

## 1. Intención y por qué

El negocio compite contra vendedores que dicen «originales» sin mostrar nada, envían por correo y hablan
en tono de promoción. Su respuesta es **la botella a la vista**: cada decant sale de una botella
identificada con un número (por ejemplo B07, impreso también en la etiqueta del decant), el proceso se
puede filmar y la entrega es en mano en Formosa, donde el cliente lo ve y lo huele antes de pagar.

El sitio tiene un trabajo: **que la prueba se vea antes que el adjetivo.** A quien quiere probar antes de
gastar le muestra la botella de la que sale su decant y le explica qué es un decant. A quien regala le
ofrece una guía por momento y estación, y combos cuando existan.

**Qué significa «logrado»:**

- Un visitante entiende qué es un decant en la primera pantalla después de la portada.
- Encuentra un perfume por casa, por momento (día o noche) o por estación, abre su ficha, ve la botella de
  la que sale (cuando hay foto real), elige una presentación y abre WhatsApp con un mensaje que dice «vi el
  sitio», el perfume y la presentación.
- Los socios cambian precios, activan o desactivan perfumes, actualizan el número de botella y suben fotos
  desde el panel, sin pedirle nada a Axs.
- El nombre del negocio, cuando se decida, se carga en el panel y el sitio entero lo toma, incluido el
  logotipo.

**Qué sería un fracaso aunque funcione:** que una foto generada pase por foto real; que el sitio sugiera
que el negocio es distribuidor oficial de una marca; que parezca una tienda de remate o el negro con
dorado de siempre; que la foto de prueba muestre una botella que ya no es la que está en uso.

## 2. Objetivos, no objetivos y anti-objetivos

**Objetivos:**

1. Mostrar la prueba (foto del decant junto a su botella, número de botella, entrega en mano y, con el
   lujo, el video de la apertura) en la ficha de cada perfume.
2. Explicar qué es un decant la primera vez que la palabra aparece.
3. Guiar por casa, momento y estación.
4. Llevar cada consulta a WhatsApp con producto, casa y presentación, y con «vi el sitio» para anotar el
   origen.
5. Funcionar sin los datos que el cliente todavía no tiene (sección 20).
6. Sumar al producto compartido lo que sirva a otros sitios del rubro, sin cambiar lo que hoy ven Acosta y
   Casa Benítez.

**No objetivos:**

- Vender en línea: no hay carrito, stock ni cobro a los visitantes (modelo de negocio, sección 8).
- Envíos a otras ciudades (el brief lo deja para más adelante).
- Una dirección propia por perfume para compartir desde Instagram (pregunta abierta, decisión D24).
- Detectar en el archivo si una foto fue generada.
- Diseñar la marca de Instagram: el sitio usa la identidad v0 con los choques resueltos; Instagram es
  decisión de la marca.

**Anti-objetivos (lo que el sitio no tiene que parecer):**

- **Una tienda de remate:** nada de precios gigantes, tachados por todas partes, contadores, «últimas
  unidades» ni porcentajes en círculos sobre las fotos.
- **El negro con dorado de los perfumes árabes**, ni el fondo crema con ocre de las webs «cálidas» hechas
  con IA (`docs/anti-ia-principios.md`, sección 1).
- **Un distribuidor oficial:** ningún logo de Lattafa, Armaf, Afnan, Rasasi ni Al Haramain, ninguna franja
  de «casas que trabajamos» y ninguna frase que lo sugiera.
- **Una tienda que promete:** ni «100 % originales», ni duración, ni cumplidos.

## 3. Restricciones

- **El stack del repo**, sin dependencias nuevas: Next.js App Router con TypeScript estricto, Payload sobre
  PostgreSQL, Tailwind, Framer Motion y Lenis, Zod en el borde, Phosphor para los íconos. Las fuentes con
  `next/font/google`, que viene con Next.
- **Todo el contenido visible viene del CMS.** Ningún componente escribe un texto, un color ni una fuente
  (CLAUDE.md, overview).
- **Lo que el diseño no puede mostrar, el servidor no lo guarda**, también por la API.
- **Reglas anti-IA** de `docs/anti-ia-principios.md`, todas: un acento, una modalidad de tema por página,
  sin raya en el texto visible, hero de cuatro elementos como máximo, nada de tres tarjetas iguales en
  fila, pills sobre fotos ni cues de scroll, motion sutil con `prefers-reduced-motion`.
- **Las reglas del brief que no se negocian** (sección 11 del brief): no se muestra ni nombra al
  proveedor ni facturas; no se sugiere ser distribuidor oficial ni se usan logos de las marcas; nada de
  reseñas, testimonios, capturas ni clientes inventados; datos y fotos de clientes solo con permiso, por
  defecto solo manos y producto; los frascos que se venden van cerrados; precios en pesos, sin decimales.
- **El cambio del 2026-12-20 sobre la regla de las fotos:** mientras no haya fotos reales, las de producto
  se generan con IA de forma provisoria [Decidido por Fabricio el 2026-12-20], con la regla de la sección
  16.
- **Lo compartido no cambia para los sitios que ya existen:** Acosta (molde genérico `perfumes`) y Casa
  Benítez (demo a medida) se ven igual y su contenido publicado no cambia, salvo las claves nuevas del
  contrato.
- **Frame-sequence y video por tramos, solo en las secciones de lujo** del plan a medida (CLAUDE.md).

## 4. Enfoques

Se consideraron tres formas de construirlo.

**A. Un sitio a medida con su aplicación propia** en `sites/perfumerias/decants`, sobre
`packages/secciones` y la colección `productos`, con un molde `aMedida` propio. **Elegido.**
[Decidido por Fabricio el 2026-12-20]

- Puede tener secciones exclusivas, su tipografía y sus paletas, y las secciones de lujo (un molde
  genérico no puede, `armarMolde` lo rechaza).
- Reusa todo lo del 4b: productos, precios con promoción, catálogo, promociones, lujo, la vista previa y
  el patrón de la aplicación de Casa Benítez.
- Lo que se suma al producto vive en la colección compartida, así lo aprovechan los demás sitios del rubro.
- Costo: una aplicación más que desplegar (proyecto 8) y la cuarta copia de lo que la vista previa
  comparte entre sitios (decisión D18).

**B. El molde genérico `perfumes` con ajustes.** Descartado.

- Lo barato: ya existe y lo dibuja la aplicación genérica.
- No entran las secciones propias (un genérico no lista exclusivas), ni el lujo, ni DM Serif Display con
  Hanken Grotesk (la tipografía es una por molde: Bodoni Moda y Jost), ni una paleta propia (las del molde
  son Azahar, Iris y Oud).
- Todo ajuste para este cliente cambiaría el sitio de cualquier perfumería del plan genérico.
- El cliente contrató el plan a medida.

**C. Extender la aplicación de Casa Benítez** con un segundo molde y un segundo slug. Descartado.

- Lo barato: la aplicación ya resuelve vista previa, lujo y manifiesto.
- Casa Benítez es la demo de Axs y dice que es una demo; mezclarla con un cliente real ata sus
  despliegues, sus dominios y su material.
- La aplicación sirve un solo cliente por construcción (`SLUG_DEL_SITIO`), como Sabrina.

**Dentro de A, dónde viven el catálogo y la ficha.** Dos opciones:

- **A1. Extender la sección compartida `catalogo`** con grupos de filtros configurables y una ficha que
  muestra los campos nuevos cuando están. **Elegida.** [Decidido por Axs el 2026-12-20, a confirmar por
  Fabricio] Motivo: cualquier perfumería de decants del plan genérico va a pedir lo mismo; no se duplica
  la grilla, el «ver más», la ficha ni los filtros; lo nuevo solo aparece si el producto tiene el dato, así
  Acosta y Casa Benítez se ven igual.
- **A2. Una exclusiva `decantsCatalogo`.** Aislaría el riesgo, pero copiaría unas mil líneas del catálogo
  compartido y sus tests, y dejaría los campos nuevos sin uso en el resto del rubro.

## 5. Piezas y dónde vive cada una

| Pieza | Qué es | Dónde vive |
|---|---|---|
| Vocabulario de producto | momentos, estaciones y sus etiquetas, grupos de filtros | `packages/cms-client/src/catalogo/productos.ts` |
| Campos de producto | los cuatro nuevos, género y familia opcionales | `apps/cms/src/collections/Productos.ts` |
| Marca de foto generada | el campo «Generada con IA» y sus reglas | `apps/cms/src/collections/Medios.ts` y `apps/cms/src/secciones/reglas/` |
| Catálogo extendido | grupos de filtros, ficha, presentaciones sin precio | `apps/cms/src/secciones/bloques/catalogo.ts`, `packages/secciones/src/catalogo/catalogo/` |
| Marca ilustrativa | la leyenda debajo de una foto generada | `packages/secciones/src/basicos/` (junto a `ImagenOSilueta`) |
| Molde `decants` | molde a medida, sus claves exclusivas y su plantilla | `packages/cms-client/src/catalogo/decants/` |
| Exclusivas | «Qué es un decant», «Cómo pedir», «Combos» | bloques en `apps/cms/src/secciones/bloques/decants/`, esquemas en `catalogo/decants/esquemas.ts`, componentes en `sites/perfumerias/decants/components/` |
| Paletas | `decantsBotella` y, si Fabricio la acepta, `decantsNoche` | `packages/secciones/src/paletas/decants.ts` |
| Sitio | la aplicación | `sites/perfumerias/decants/` (`@axs/decants`) |
| Material de lujo | el video filmado | fuera de git, como Casa Benítez (sección 18) |

## 6. El modelo de datos

### 6.1 Campos nuevos del producto

En la colección compartida `productos`. Todos opcionales: un producto de Acosta o de Casa Benítez sin
ellos se guarda y se ve como hoy. [Decidido por Fabricio el 2026-12-20, los cuatro campos; Propuesta, sus
tipos y validaciones]

| Campo | Tipo | Validación | Para qué |
|---|---|---|---|
| `notasSimples` | lista de 0 a 3, con `nota` (texto) | cada nota de 1 a 24 caracteres; sin repetirse (comparadas sin mayúsculas ni tildes); se guardan sin espacios a los lados | «ciruela», «cacao», «vainilla»: lo que se lee en la tarjeta y arriba en la ficha. Las notas completas (`notas.salida`, `corazon`, `fondo`) siguen como hoy |
| `paraCuando` | grupo | | la guía por momento y estación |
| `paraCuando.momentos` | selección múltiple: `dia`, `noche` | sin repetir | filtro «Momento» |
| `paraCuando.estaciones` | selección múltiple: `primavera`, `verano`, `otono`, `invierno` | sin repetir. «Todo el año» se carga marcando las cuatro | filtro «Estación» |
| `paraCuando.frase` | texto opcional, hasta 60 | sin raya (—) | cómo lo dicen los socios, por ejemplo «Día · oficina». Si está, la ficha la muestra en lugar de la frase armada |
| `numeroDeBotella` | texto opcional, hasta 8 | se pasa a mayúsculas y sin espacios; tiene que ser `^[A-Z]{1,3}[0-9]{1,4}$` | «B07». Mensaje: `El número de botella va como en la etiqueta: letras y después números, por ejemplo B07.` |
| `imagenDePrueba` | foto opcional | de la biblioteca del mismo cliente (la regla de `imagen`, `fotoDelClienteDelProducto`); nunca una foto marcada «Generada con IA» | el decant junto a la botella de la que sale |

En el panel, el producto se ordena en este orden: nombre, casa, descripción, notas simples, notas
completas, para cuándo, presentaciones, foto, foto de prueba, número de botella, género, familia, activo.
La foto de prueba y el número de botella van juntos, con la descripción: `La foto del decant junto a la
botella de la que sale, y el número de esa botella. Si cambiás de botella, cambiá también la foto.`

Las etiquetas viven en `cms-client`, como las de género y familia, y viajan en el contrato:

- `MOMENTOS` con `ETIQUETAS_DE_MOMENTO`: «Día», «Noche».
- `ESTACIONES` con `ETIQUETAS_DE_ESTACION`: «Primavera», «Verano», «Otoño», «Invierno».
- `ETIQUETAS_DE_LOS_FILTROS` suma `casa` («Casa»), `momento` («Momento») y `estacion` («Estación»).

### 6.2 Reglas nuevas del producto

En cada guardado, para todos, sobre el producto resultante (el patrón de `productoResultante`):

- **La foto de prueba no es generada:** `La foto de prueba tiene que ser real. Esa está marcada como
  generada con IA.`
- **Cambiar de botella pide cambiar la foto de prueba.** Si `numeroDeBotella` cambia y `imagenDePrueba`
  sigue siendo la misma foto (y no es nula): `Cambiaste el número de botella: subí la foto de prueba de la
  botella nueva o quitá la anterior.` [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] Motivo:
  una foto de prueba de una botella que ya no está en uso es justo lo que el ángulo del negocio promete
  que no pasa.
- La guardia de archivos en uso (`impedirBorrarArchivoEnUso`) cuenta también `imagenDePrueba`.

### 6.3 Género y familia pasan a opcionales

Hoy son obligatorios. El brief los deja **[pendiente del cliente]** (la familia, «a mapear a la lista de
Axs»). Pasan a opcionales en la colección y nulos en el contrato. [Decidido por Axs el 2026-12-20, a
confirmar por Fabricio]

- **Motivo:** el diseño tiene que funcionar sin ellos, y cargar un valor inventado para cumplir con un
  campo obligatorio es justo lo que el negocio no hace.
- **La alternativa** era dejarlos obligatorios y que Axs proponga el mapeo de los diez perfumes para que
  el cliente lo confirme antes de cargar. No cambia el contrato compartido, pero frena la carga del
  catálogo hasta tener la respuesta.
- **Qué cambia en lo compartido:** la tarjeta del catálogo genérico no muestra la familia si es nula; un
  producto sin valor en un grupo de filtros solo aparece con «Todos» de ese grupo; la pasarela no muestra
  género ni familia si son nulos. Acosta y Casa Benítez tienen los dos en todos sus productos, así que se
  ven igual.
- La descripción de los dos campos en el panel: `Opcional. Sin este dato, el perfume no aparece al filtrar
  por género.` (y por familia).

### 6.4 La marca «Generada con IA» en las fotos

`medios` suma `esGenerada` (casilla, por defecto apagada, rótulo «Generada con IA»). Es de la foto y no
del producto: la misma foto puede usarse en varios lugares y la marca la acompaña. [Decidido por Fabricio
el 2026-12-20, el campo; Propuesta, dónde vive]

- **Quién la cambia:** quien puede editar la foto la enciende; **solo quien tiene `clientas.editar`** (Axs)
  la apaga. Mensaje: `Solo Axs puede desmarcar «Generada con IA».` La comprobación pregunta por el
  permiso, nunca por un rol (CLAUDE.md).
- **Encenderla en una foto en uso fuera de la foto 1 de un producto se rechaza:** `Esta foto se usa en
  «<lugar>». Sacala de ahí antes de marcarla como generada.` El lugar sale de la misma búsqueda que la
  guardia de archivos en uso.
- **En el panel se ve:** la biblioteca y el selector de fotos muestran «Generada con IA» debajo de la
  miniatura de cada foto marcada.

### 6.5 Migración, sin romper Acosta ni Casa Benítez

Una migración por tabla tocada, cada una con su vuelta atrás (D39 del 4b: se parten y cada tarea deja en
verde los tests de migraciones). [Propuesta]

1. **`productos`:** columnas nuevas, todas nulas (`para_cuando_frase`, `numero_de_botella`,
   `imagen_de_prueba_id` con clave foránea a `medios` que pone nulo al borrar) y las tablas de las listas
   (`productos_notas_simples`, `productos_para_cuando_momentos`, `productos_para_cuando_estaciones`, con
   la forma que Payload genera para una lista y una selección múltiple). `genero` y `familia` dejan de ser
   `NOT NULL`. Las filas de hoy no cambian.
2. **`medios`:** `es_generada boolean NOT NULL DEFAULT false`. Toda foto de hoy queda sin marcar.
3. **Los bloques del catálogo** (en `sitios` y en sus versiones): los dos campos nuevos de la sección 8.4
   con sus valores por defecto, que son el comportamiento de hoy. Los textos nuevos con su texto de
   partida.

**La vuelta atrás no pierde datos en silencio** (el patrón de D53 y D55 del 4b): se niega a bajar si algún
producto tiene un dato en los campos nuevos, género o familia nulos, o una foto marcada como generada, y
dice cuántos. Sin datos, quita las columnas y vuelve a poner `NOT NULL`.

**Cómo se comprueba que no rompe:** un test arma el contenido publicado de Acosta y de Casa Benítez con la
carga inicial, antes y después de la migración, y los compara sin las claves nuevas del contrato: tienen
que ser iguales. Las capturas de las dos se comparan con las de antes.

**Orden de despliegue:** primero el CMS, después los sitios (D50 del 4b). Un sitio con el contrato viejo
ignora las claves nuevas (Zod las descarta) y nunca recibe un género nulo, porque solo los productos de
este cliente lo tienen y llegan solo a su endpoint.

## 7. El molde `decants`

La clave es neutral, como la carpeta: no cambia cuando el negocio elija su nombre. El cliente en el CMS
también: slug `decants`. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] Motivo: el slug es un
identificador (y mañana el subdominio de Axs del sitio, modelo de negocio, sección 7); el nombre visible
es contenido.

| Campo | Valor |
|---|---|
| `clave` | `decants` |
| `plan` | `aMedida` |
| `tipos` | `portada`, `decantsQueEs`, `catalogo`, `decantsCombos`, `decantsComoPedir`, `promociones`, `faq`, `testimonios`, `enlaces`, `pasarelaDeProductos` |
| `paletas` | `decantsBotella` (y `decantsNoche` si Fabricio la acepta, sección 12) |
| `estilos` | `suave`, `sin-animacion` |
| `obligatorias` | `portada`, `decantsQueEs` |
| `alPrincipio` | `portada`, `decantsQueEs` |
| `minimoDeVisibles` | 4 |
| `material` | `pasarelaDeProductos`: las claves de material que Axs produzca (sección 18) |
| `ofreceLogo` | `true` (sección 14) |

- **«Qué es un decant» es obligatoria y va segunda.** El brief pide explicar «decant» la primera vez que
  aparece; con la sección fija detrás de la portada, el catálogo nunca la nombra antes. [Decidido por Axs
  el 2026-12-20, a confirmar por Fabricio]
- **Sin `marcas`.** Una franja de «casas que trabajamos» con Lattafa o Armaf se lee como distribución
  oficial. La casa queda solo como dato de cada perfume. [Decidido por Axs el 2026-12-20, a confirmar por
  Fabricio]
- **Sin `destacados`, `local` ni `productoEstrella`.** Con diez perfumes, el catálogo ya es la vidriera;
  no hay local; el lujo que pidió Fabricio es la pasarela. Se suman si el cliente los pide. [Decidido por
  Axs el 2026-12-20, a confirmar por Fabricio]
- **Contacto con `enlaces`** y no con `contacto`: el formulario de contacto arma un WhatsApp con nombre y
  mensaje, un paso de más para quien ya iba a escribir. [Decidido por Axs el 2026-12-20, a confirmar por
  Fabricio]

**Cómo nace** (la plantilla, sección 15): visibles, en este orden, `portada`, `decantsQueEs`, `catalogo`,
`decantsComoPedir`, `faq` y `enlaces`; ocultas `decantsCombos`, `promociones` y `testimonios`. La pasarela
no está: la suma Axs cuando haya material (regla del 4b, «Solo Axs suma o quita una sección de lujo»).
Las familias seguidas quedan `portada`, `imagenYTexto` (o `frase`), `productos`, `pasos`, `preguntas`,
`enlaces`: ninguna se repite tres veces.

**El registro del sitio:** `combinarRegistros(REGISTRO_DE_CATALOGO, REGISTRO_DE_DECANTS_EXCLUSIVAS,
crearRegistroDeLujo(MANIFIESTO))`, como Casa Benítez más las exclusivas, como Sabrina.

## 8. Las secciones

Valen las reglas comunes de las secciones del 4b (sección 6): tokens del catálogo, íconos de Phosphor,
leyendas debajo de la foto, una columna a 390 px, fotos con `ImagenOSilueta` en su caja, lo que busca el
visitante se ve sin JavaScript, ningún texto escrito en el componente (tampoco un `aria-label`), botones
llenos con `BotonDeAccion` `principal`. **Ninguna foto marcada como generada entra en una sección**
(regla de publicación, sección 16).

### 8.1 `decantsQueEs`: «Qué es un decant»

**Para qué:** la explicación del brief, la botella y el decant, y que también se vende el frasco cerrado.

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto | 60 | «Qué es un decant» |
| `explicacion` | texto | 200 | la frase del brief, tal cual (sección 15) |
| `frasco` | texto, opcional | 140 | «Si te gustó, también vendemos el frasco cerrado, cuando lo tenemos.» |
| `imagen` | foto | | obligatoria solo en `fotoYExplicacion` (el patrón de `custom.soloEnLaVariante` del local, D44 del 4b); nunca generada |
| `leyenda` | texto, opcional | 80 | debajo de la foto: «El decant junto a la botella de la que sale.» |
| `boton` | botón, opcional | 28 | por defecto, «Ver los perfumes», a la sección del catálogo |

**Variantes:**

- `fotoYExplicacion` (familia `imagenYTexto`): la foto 4:5 a un lado (la botella y el decant), y del otro
  el título, la explicación en la fuente de títulos a tamaño de cita, la línea del frasco en
  `--texto-secundario` y el botón. En el celular, la foto arriba.
- `definicion` (familia `frase`): sin foto. La explicación grande en la fuente de títulos, centrada en una
  columna de unos 30 caracteres de ancho, con el título chico arriba y la línea del frasco debajo. Es la
  variante de partida mientras no haya fotos reales.

### 8.2 `decantsComoPedir`: «Cómo pedir»

**Para qué:** los tres pasos del brief y, cuando estén, los medios de pago y la zona.

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto | 60 | «Cómo pedir» |
| `pasos` | lista de exactamente 3 | | `titulo` (40) y `texto` (140) |
| `mediosDePago` | texto, opcional | 120 | **[pendiente del cliente]** |
| `zonaDeEntrega` | texto, opcional | 120 | **[pendiente del cliente]** |
| `textos` | grupo | 24 c/u | `mediosDePago` («Cómo se paga»), `zonaDeEntrega` («Dónde entregamos») |
| `boton` | botón, opcional | 28 | WhatsApp |

**Variante** `pasos` (familia `pasos`): los tres pasos en una línea horizontal en escritorio, unidos por un
filete fino, cada uno con su número en la fuente de títulos (contenido de la secuencia, no un numerito de
sección), su título y su texto; sin tarjetas. En el celular, uno debajo del otro con el filete vertical.
Debajo, separados por espacio, los medios de pago y la zona como dos datos con su rótulo; **sin esos datos
no se dibuja esa fila**.

### 8.3 `decantsCombos`: «Combos»

**Para qué:** tres decants de 10 ml por ocasión, para quien regala. **[pendiente del cliente]**: qué combos,
con qué perfumes y a qué precio. **Nace oculta.** [Decidido por Fabricio el 2026-12-20]

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto | 60 | «Para regalar» |
| `bajada` | texto, opcional | 140 | |
| `combos` | lista de 1 a 4 | | ver abajo |
| `accion`, `mensajeDeConsulta` | | 160 | WhatsApp, con el marcador `{combo}` |
| `textos` | grupo | 24 c/u | `consultar` |

Cada combo: `nombre` (40), `ocasion` (80, «Para alguien que no sabe por dónde empezar»), `productos` (una
relación a exactamente 3 productos del cliente), `precio` (`campoPrecio`, con promoción) y `imagen` (foto
opcional; nunca generada).

**Variante** `porOcasion` (familia `ofertas`): el primer combo grande (foto o, sin foto, la ocasión en la
fuente de títulos), con los tres perfumes como lista con su casa y el precio; los demás en filas
compactas debajo. Nunca tres tarjetas iguales en fila.

- **Reglas:** en cada guardado, los productos son del cliente del sitio (la regla de los destacados del 4b,
  `productosDeLaClientaDelSitio`, cubre también esta relación). Al publicar con la sección visible: al
  menos un combo (`LISTAS_CON_MINIMO`).
- **El endpoint** no entrega un combo con algún perfume inactivo, sin foto o de ejemplo. Sin ninguno, la
  sección no se dibuja y la vista previa avisa: `«Combos» no muestra nada: todos tienen algún perfume
  inactivo.`
- **El precio de un combo pasa por publicar**, porque vive en el sitio y no en la colección. Los combos
  cambian poco; si cambian seguido, se mudan a una colección (fuera de alcance).

### 8.4 `catalogo`, extendido (compartido)

Lo que suma la sección compartida. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio, enfoque A1]

| Campo nuevo | Tipo | Por defecto | Notas |
|---|---|---|---|
| `gruposDeFiltros` | selección múltiple ordenada, de 1 a 3: `genero`, `familia`, `casa`, `momento`, `estacion` | `genero`, `familia` | el orden de la lista es el orden en pantalla; `mostrarFiltros` sigue apagándolos todos |
| `presentacionesSinPrecio` | `aConsultar` u `ocultar` | `aConsultar` | con `ocultar`, una presentación sin monto no llega, y un producto sin ninguna presentación con precio no llega a esta sección |

Los valores por defecto son el comportamiento de hoy: un bloque de Acosta o de Casa Benítez no cambia. La
plantilla de este sitio pone `casa`, `momento`, `estacion` y `ocultar`.

**`presentacionesSinPrecio` lo resuelve el endpoint,** como la vigencia de una promoción: el sitio no
decide qué presentación ver. Así se cumple «el producto sin precio de 10 ml no muestra esa
presentación»: si el cliente carga «decant de 10 ml» sin monto, no se ve; cuando le pone precio, aparece.

**La tarjeta** (variante `grilla`): foto 1:1, debajo la casa en `--texto-secundario`, el nombre, **las
notas simples** si hay (si no, la familia si hay; si no, nada) y el precio de la primera presentación con
«Desde» si hay varias. Una foto generada lleva debajo la leyenda «Imagen ilustrativa» (sección 16).

## 9. Los filtros

**Por casa, momento y estación.** [Decidido por Fabricio el 2026-12-20]

- **Casa:** los valores salen de `casa` de los productos activos, agrupados sin mayúsculas, tildes ni
  espacios a los lados; la etiqueta es la escritura del primero en el orden del panel. «Lattafa» y
  «lattafa » son la misma casa.
- **Momento:** «Día», «Noche». Un producto «de día y de noche» aparece con los dos.
- **Estación:** las cuatro. Un producto con varias aparece con cualquiera de ellas.
- **Se combinan entre grupos** (casa y momento y estación), con un valor elegido por grupo, como hoy
  género y familia. Tocar el elegido lo suelta; «Todos» suelta todo.
- **Un producto sin dato en un grupo** solo se ve mientras ese grupo no tenga nada elegido.
- **Cada grupo se muestra solo con al menos dos valores distintos** (la regla del 4b, D14).
- **El umbral baja de 9 a 6 productos activos, para todo catálogo.** [Decidido por Axs el 2026-12-20, a
  confirmar por Fabricio] Motivo: este catálogo tiene diez perfumes y algunos se desactivan cuando se
  termina la botella; con el umbral de 9, los filtros aparecerían y desaparecerían según el stock, y la guía
  por clima y ocasión es lo que la competencia no tiene. Acosta y Casa Benítez tienen 18: no cambian.
- Filtran en el navegador, sin pedir nada, con los mismos botones de texto y `aria-pressed` de hoy; cada
  grupo lleva su nombre de `ETIQUETAS_DE_LOS_FILTROS`.

## 10. La ficha

El `<dialog>` del catálogo compartido (D47 del 4b: se cierra con Escape y devuelve el foco), con lo nuevo
cuando el producto lo tiene. [Decidido por Fabricio el 2026-12-20, el contenido; Propuesta, la
composición]

De arriba abajo en el celular; en escritorio, las fotos a la izquierda y el texto a la derecha:

1. **La foto 1** (el frasco solo), 1:1. Si es generada, debajo, fuera de la imagen: «Imagen ilustrativa»
   y la línea de detalle (sección 16).
2. **La prueba,** solo si hay foto de prueba (que nunca es generada): la foto 4:5 del decant junto a la
   botella, con la leyenda debajo y, en la misma leyenda, «Botella B07» (el texto `botella` de la sección,
   «Botella {numero}», con el número del producto). **Sin foto de prueba, esta parte no se muestra,
   tampoco el número de botella.** [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] Motivo: la
   regla de las fotos dice que una foto generada nunca va junto al número de botella; mostrar el número
   suelto, al lado de una foto ilustrativa, se leería como si esa fuera la botella.
3. **La casa y el nombre,** y las **notas simples** en una línea («Ciruela, cacao y vainilla»).
4. **Para cuándo:** el rótulo `paraCuando` de la sección y la frase de los socios; sin frase, los momentos
   y las estaciones con sus etiquetas («Noche · otoño e invierno»). Sin ningún dato, no se dibuja.
5. **Las notas completas:** salida, corazón y fondo, como hoy.
6. **La descripción,** si hay.
7. **Las presentaciones,** cada una con su precio (`Precio`, con promoción) y su enlace de consulta por
   WhatsApp. En el orden del panel: decant de 5 ml, decant de 10 ml, frasco cerrado. **[pendiente del
   cliente]** los precios de 10 ml y de los frascos: sin precio, no se ven (sección 8.4).

**Cómo se arman los textos sin escribirlos en el componente:** las notas simples y los momentos y
estaciones se unen con `Intl.ListFormat("es-AR", { type: "conjunction" })`, una API de formato del idioma,
como `Intl.NumberFormat` en los precios; el separador entre momento y estación es un elemento con un punto
medio dibujado por CSS. Las notas se guardan en minúscula y la primera letra se muestra en mayúscula por
CSS. [Propuesta] Quien construye comprueba que `Intl.ListFormat` escriba «otoño e invierno» y no «otoño y
invierno»; si no, la unión la hace una función de `cms-client` y el contrato trae la frase armada.

**Textos nuevos de la ficha** (en `textos` del catálogo, con su texto de partida, que también reciben los
bloques de Acosta y Casa Benítez aunque no los usen): `paraCuando` (24, «Para cuándo»), `botella` (24,
«Botella {numero}», tiene que llevar `{numero}`), `prueba` (80, «El decant junto a la botella de la que
sale.»).

## 11. El contrato

`packages/cms-client/src/contrato.ts`. Todo lo nuevo llega siempre (nulo o lista vacía), así el sitio no
pregunta si la clave existe. [Propuesta]

**`ProductoSchema` suma:**

- `genero` y `familia`: `{ clave, etiqueta }` **o nulo** (sección 6.3).
- `notasSimples`: lista de 0 a 3 textos.
- `paraCuando`: `{ momentos: { clave, etiqueta }[], estaciones: { clave, etiqueta }[], frase: string | null }`.
- `numeroDeBotella`: texto o nulo.
- `imagenIlustrativa`: booleano, verdadero si la foto 1 está marcada como generada.
- `imagenDePrueba`: `MedioSchema` o nulo. Nunca silueta: sin foto de prueba, no hay prueba. El endpoint
  no la entrega si la foto está marcada como generada, aunque una regla fallara.

**`SeccionDeCatalogoSchema` suma** `gruposDeFiltros` (la lista de claves) y los textos `paraCuando`,
`botella` y `prueba`. `presentacionesSinPrecio` no viaja: lo aplica el endpoint.

**`AjustesSchema` suma** `textosDeFotos: { ilustrativa, ilustrativaDetalle }`, que se ven y se piden si el
molde ofrece una sección con productos (la condición de `textosDePrecios`, D32 del 4b), con su texto de
partida para todo sitio que ya los muestra.

**Las exclusivas** (`catalogo/decants/esquemas.ts`, como las de Sabrina):
`SeccionDeDecantsQueEsSchema`, `SeccionDeDecantsComoPedirSchema` y `SeccionDeDecantsCombosSchema`, con sus
campos de la sección 8 (fotos como `MedioOSiluetaSchema`; los productos de un combo, armados como
`ProductoSchema`). Entran a `SeccionSchema` en el orden de `TIPOS_DE_SECCION`: catálogo, exclusivas de
Sabrina, exclusivas de decants, lujo.

**El marcador `{casa}`** se suma a `{producto}` y `{presentacion}` en `enlaces.ts` (la función que arma el
mensaje de consulta) y en la validación del mensaje. Un mensaje sin `{casa}` sigue igual. Los combos usan
`{combo}`.

**El armado** sigue el camino del 4b (sección 9): los tres llamadores buscan los productos del cliente del
sitio con `productosDelSitio`, ahora con la foto de prueba y la marca de las dos fotos, y los mapeadores
siguen siendo síncronos.

## 12. La paleta

Fabricio fijó los colores: **fondo casi blanco con un leve tinte verde, verde botella `#1E3B34` como único
acento, y el ámbar solo en el líquido de las fotos.** [Decidido por Fabricio el 2026-12-20] Las paletas
escriben la base del catálogo (24 valores, `BaseDelCatalogo`) con `armarPaletaDelCatalogo`, como Casa
Benítez.

### 12.1 `decantsBotella` (clara, la de partida)

| Token | Valor | Token | Valor |
|---|---|---|---|
| `fondo` | `#F3F6F4` | `fondoTenido` | `#E5EDE9` |
| `fondoAlterno` | `#E7EDEA` | `fondoTenidoIntenso` | `#D5E2DC` |
| `superficie` | `#FAFCFB` | `fondoProposito` | `#E5EDE9` |
| `acento` | `#1E3B34` | `botonSecundarioBorde` | `#A8B8B1` |
| `acentoSuave` | `#DAE6E0` | `marcoFotoFin` | `#DAE6E0` |
| `acentoTexto` | `#1E3B34` | `destacadoInicio` | `#FAFCFB` |
| `texto` | `#18201D` | `destacadoFin` | `#E9F0EC` |
| `textoSecundario` | `#3C4944` | `franjaBorde` | `#D2DCD7` |
| `textoTenue` | `#52605A` | `campoFondo` | `#FAFCFB` |
| `borde` | `#C9D4CF` | `campoBorde` | `#BCC9C3` |
| `bordeTenue` | `#DCE4E0` | `tinteDeSombra` | `#12241F` |
| `textoSobreAcento` | `#F3F6F4` | `textoDeTarjeta` | `#18201D` |

**Contraste medido** (WCAG 2.x, luminancia relativa), con la matriz de la tarea 10 del proyecto 4 (D83:
los cinco colores de texto sobre los diez fondos piden 4,5:1, y `textoSobreAcento` sobre el acento y sobre
`acentoTexto`):

| Texto | Rango sobre los diez fondos | El par más justo |
|---|---|---|
| `texto` y `textoDeTarjeta` | 12,46 a 16,14 | sobre `fondoTenidoIntenso` |
| `textoSecundario` | 7,06 a 9,15 | sobre `fondoTenidoIntenso` |
| `textoTenue` | **4,95** a 6,41 | sobre `fondoTenidoIntenso` (4,95); sobre `acentoSuave` 5,15; sobre `fondoAlterno` (el pie) 5,57 |
| `acentoTexto` | 9,10 a 11,78 | sobre `fondoTenidoIntenso` |

`textoSobreAcento` da 11,15 sobre el acento y sobre `acentoTexto`. El acento como texto grande
(`PARES_DE_TEXTO_GRANDE`, 3:1) da 11,15 sobre el fondo, 10,23 sobre el alterno y 11,78 sobre la
superficie. Todos los pares pasan.

- **Fuera de la familia prohibida:** el fondo mide en OKLCH claridad 0,970, croma 0,004 y tono 157°; los
  cremas prohibidos están entre 82° y 85° (D82 del proyecto 4). El tinte es verde, no hueso.
- **El ámbar del brief no entra a la paleta:** ni `#A8581A` ni `#E8B07A` son tokens. El ámbar aparece solo
  en el líquido de las fotos y del video.
- **Los bordes de campo** (`campoBorde` sobre `campoFondo`, 1,66:1) no llegan al 3:1 de WCAG 1.4.11; el
  molde no tiene formulario, así que no se dibujan. Si se suma `contacto`, se oscurecen.
- **Un solo acento y una sola modalidad por página.** El brief pedía «verde botella en secciones fuertes».
  Una sección con fondo verde botella en una página clara es una sección invertida, y las reglas anti-IA
  (sección 3) lo prohíben. El verde carga los momentos fuertes en los botones llenos, el logotipo, el
  título de la portada y el fondo de las fotos de prueba (un paño o una mesa del mismo tono, sección 18),
  no como fondo de una sección. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

### 12.2 `decantsNoche` (oscura, a decidir por Fabricio)

El modelo de negocio pide «dos o tres» paletas pensadas para un sitio a medida (sección 2.2). Si Fabricio
acepta una segunda, la propuesta es una página entera oscura, del mismo verde: [Decidido por Axs el
2026-12-20, a confirmar por Fabricio]

`fondo #14231F`, `fondoAlterno #1A2B26`, `superficie #1E302A`, `acento #A8CDBE`, `acentoSuave #2A3F38`,
`acentoTexto #B4D5C7`, `texto #ECF2EF`, `textoSecundario #C0CEC8`, `textoTenue #9FB0A9`, `borde #2F433C`,
`bordeTenue #263832`, `textoSobreAcento #10201B`, `textoDeTarjeta #ECF2EF`, `fondoTenido #1B2C27`,
`fondoTenidoIntenso #22362F`, `fondoProposito #1B2C27`, `botonSecundarioBorde #3C524A`,
`marcoFotoFin #2A3F38`, `destacadoInicio #1E302A`, `destacadoFin #1B2E28`, `franjaBorde #2D4039`,
`campoFondo #1A2B26`, `campoBorde #3D524B`, `tinteDeSombra #050C0A`.

- **Contraste:** `texto` 9,92 a 14,35; `textoSecundario` 6,91 a 10,00; `textoTenue` **4,96** (sobre
  `acentoSuave`) a 7,18; `acentoTexto` 7,12 a 10,30; `textoSobreAcento` 9,76 sobre el acento y 10,67 sobre
  `acentoTexto`; el acento como texto grande, 8,03 a 9,41. Todos pasan.
- **Por qué el acento cambia de tono de claridad:** `#1E3B34` sobre un fondo oscuro da 1,34:1. En la
  oscura, el verde botella pasa a ser el fondo y el acento es el mismo verde llevado a claro (tono OKLCH
  169° contra 176°).
- **No es el negro con dorado:** el fondo es verde, no negro, y no hay dorado.
- Sin el sí de Fabricio, el molde nace con una sola paleta y la de noche no se escribe.

Los valores finales los cierra quien construye con capturas a 1440 y 390 (sección 25); si cambia algún
valor, vuelve a pasar el test de contraste de la matriz.

## 13. La tipografía

**DM Serif Display para los títulos y Hanken Grotesk para el texto.** [Decidido por Fabricio el
2026-12-20: Hanken Grotesk en lugar de Inter, DM Serif Display se mantiene]

- Se cargan con `next/font/google` en `lib/fuentes.ts` del sitio, como Casa Benítez, en las variables
  `--fuente-titulos` y `--fuente-texto`.
- **DM Serif Display tiene un solo peso (400) y su itálica.** Las secciones piden 500 y 600 en los
  títulos: `globals.css` apaga la negrita inventada por el navegador (`font-synthesis: none`), como hace
  Casa Benítez con Libre Caslon Display. Para enfatizar una palabra en un título, la itálica de la misma
  fuente.
- **Es un corte de cartel:** se usa en títulos de 28 px o más y en el nombre del perfume de la ficha. El
  nombre en la tarjeta, los precios, las notas y los rótulos van en Hanken Grotesk.
- **Dos datos para quien construye:** DM Serif figura en la lista de reflejos de la skill de diseño (D83
  del proyecto 4 la descartó para marca personal por eso); no está en la lista prohibida del proyecto y la
  eligió Fabricio. Hanken Grotesk también la usa Casa Benítez para el texto; la diferencia entre los dos
  sitios la cargan el serif, el fondo y la composición.

## 14. El logo como contenido del panel

El nombre y el logo se cargan desde el panel, así cambiarlos no pide rediseño. [Decidido por Fabricio el
2026-12-20]

- **El panel ofrece el logo** a los moldes genéricos y a los a medida que lo declaran (`Molde.ofreceLogo`):
  la condición `soloEnUnMoldeGenerico` de `ajustes.ts` pasa a `siElMoldeOfreceLogo`. Sabrina y Casa
  Benítez no lo declaran y no cambian. [Propuesta]
- **Sin logo cargado, el sitio dibuja el logotipo con el nombre** (`ajustes.nombre`): el nombre en DM Serif
  Display en `--acento-texto`, con la gota final como un círculo de CSS en `--acento`, y debajo, en
  mayúsculas espaciadas y en `--texto-secundario`, el descriptor del pie (`pie.descripcion`, por defecto
  «Perfumes para probar · Formosa»: va antes de «Qué es un decant», así que no dice «decant», D57). Lo dibuja la cabecera propia del sitio (`components/Cabecera.tsx`), que copia el
  comportamiento de la genérica. Así el logotipo de la marca v0 sale del nombre, y cambiar «Posta» por
  «Testigo» es cambiar un texto. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]
- **La gota va en verde, no en ámbar:** es la consecuencia directa de «verde botella como único acento,
  ámbar solo en el líquido de las fotos». En Instagram la marca decide.
- **Con un logo cargado** (cuando el nombre y el INPI estén resueltos), la cabecera dibuja la imagen,
  como la genérica. La biblioteca de fotos no acepta SVG: el logo va en PNG o WebP con transparencia.
- **El ícono de la pestaña** no lleva la inicial: es la gota sola en verde sobre el fondo, así no depende
  del nombre. Lo arma el sitio (`app/icon.tsx`). [Propuesta]

## 15. Los textos

**La voz del brief:** voseo rioplatense, cercano y nunca confianzudo, tranquilo y seguro, nunca de remate.
«¿Es original?» se responde con la prueba, no con el adjetivo. Comparaciones solo entre perfumes del
catálogo. «Para cuándo» solo como experiencia propia, nunca como promesa. De 0 a 2 emojis en todo el sitio.

**Palabras y frases que no se usan** (el brief, sección 5):

- «100 % originales» o «auténticos» como eslogan; «garantizado»;
- «dupe», «clon», «inspirado en», «huele igual a [perfume de diseñador]»;
- «imperdible», «ofertón», «últimas unidades» (salvo que el stock lo respalde);
- «exótico», «envolvente», «sofisticado»;
- promesas de cumplidos o de duración.

Se suman las del proyecto: ninguna raya (—), ningún verbo de relleno («Elevá», «Potenciá»). La lista vive
en el `PRODUCT.md` del sitio y se revisa antes de publicar; el panel no la hace cumplir (decisión D21).

**La primera vez que aparece «decant»** se explica, y por eso «Qué es un decant» va segunda y la portada no
dice «decant».

**Textos de partida** (la plantilla `PLANTILLA_DECANTS`, con el mecanismo del proyecto 4: lo que habla del
cliente va como `reemplazar(...)` y bloquea la publicación hasta cambiarse; el resto es aceptable).

| Lugar | Texto |
|---|---|
| Portada, título | «Probá el perfume antes de comprar el frasco.» |
| Portada, bajada (17 palabras) | «Un poco de la botella en un frasquito de 5 o 10 ml. Lo olés antes de pagar.» |
| Portada, botones | «Ver los perfumes» (al catálogo) y «Escribinos» (WhatsApp) |
| Qué es un decant, explicación | «Un decant es un poco del perfume de la botella, pasado a un frasquito de 5 o 10 ml para probarlo sin comprar el frasco entero.» |
| Qué es un decant, frasco | «Si te gustó, también vendemos el frasco cerrado, cuando lo tenemos.» |
| Catálogo, título y bajada | «Los perfumes» · «Cada decant sale de una botella con número. El número va en la etiqueta.» |
| Cómo pedir, paso 1 | «Escribinos por WhatsApp» · «Contanos qué perfume querés probar y en qué tamaño. Si no sabés cuál, te recomendamos.» |
| Cómo pedir, paso 2 | «Coordinamos día y lugar» · «Te lo llevamos en mano, en Formosa.» |
| Cómo pedir, paso 3 | «Lo ves, lo olés y pagás» · «Recién cuando lo tenés en la mano.» |
| Preguntas, ¿es original? | «Cada decant sale de una botella con número, por ejemplo B07, y ese número va impreso en la etiqueta de tu decant. Te lo entregamos en mano: lo ves y lo olés antes de pagar.» |
| Preguntas, ¿cuánto dura? | «Depende de tu piel y del clima. Con el calor de Formosa, cualquier perfume dura menos: por eso conviene probarlo antes.» |
| Preguntas, ¿tienen el frasco? | «A veces. Cuando tenemos el frasco cerrado, aparece en la ficha del perfume con su precio. Si no está, preguntanos.» |
| Preguntas, ¿hacen envíos? | «Por ahora no. Lo entregamos en mano en Formosa, así lo ves y lo olés antes de pagar.» |
| Preguntas, ¿qué me recomendás? | «Contanos para cuándo lo querés (de día, de noche, para el verano) y qué perfumes te gustaron antes. Te pasamos dos o tres para probar.» |
| Contacto (`enlaces`) | «Escribinos» · «Estamos en Formosa.» · WhatsApp (destacado) e Instagram **[pendiente del cliente]** |
| Combos (oculta) | «Para regalar», con sus combos como `reemplazar(...)` |
| Opiniones (oculta) | sus opiniones como `reemplazar(...)`: nunca se publica una de ejemplo |
| Foto ilustrativa | «Imagen ilustrativa» (24) y «Todavía no tenemos la foto de esta botella. Si querés verla, pedila por WhatsApp.» (120) |

- **El nombre, el WhatsApp, el título y la descripción para buscadores** son `reemplazar(...)`: el sitio
  no se publica sin ellos.
- **Las opiniones** se cargan solo reales y con permiso, con nombre y una referencia (por ejemplo, el
  barrio) en lugar de un rol, y sin foto de la persona salvo que quiera (brief, sección 11; reglas anti-IA,
  sección 6).
- **Nombres locales realistas** solo en los datos de prueba; el sitio real no inventa personas.

## 16. La regla de las fotos con IA

[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

**El motivo.** El ángulo del negocio es la prueba, y una foto generada no prueba nada. Además, generar el
frasco de una marca real (Lattafa, Armaf…) puede deformar su etiqueta o sugerir algo que no es.

**La regla:**

1. **Las fotos generadas se usan solo como foto 1 de un producto** (el frasco solo), que es la de la ficha
   y la tarjeta. **Van marcadas como ilustrativas** en el panel («Generada con IA», sección 6.4) y en el
   sitio (la leyenda debajo de la foto, fuera de la imagen, nunca como pill encima). El texto sale del CMS
   (`ajustes.textosDeFotos`).
2. **Nunca en la foto de prueba ni junto al número de botella.** Mientras no haya foto real de prueba, esa
   parte de la ficha no se muestra (sección 10).
3. **El sitio no se publica con fotos generadas sin marcar.** Una foto generada es una foto con
   `esGenerada` encendido; el sitio la marca siempre que la muestra.
4. **Cada foto tiene en el CMS un campo que dice si es generada** (`medios.esGenerada`), y las reglas lo
   hacen cumplir:
   - **al publicar el sitio:** ninguna sección, ni la imagen para compartir de los buscadores, usa una foto
     marcada. Mensaje: `«<sección>» usa una foto ilustrativa. Las ilustrativas van solo como foto de un
     producto.` La vista al costado lo avisa antes;
   - **en cada guardado de un producto:** la foto de prueba no es generada (los productos no pasan por
     publicar, sección 6.2);
   - **en cada guardado de una foto:** no se marca una foto que ya está en uso fuera de la foto 1 de un
     producto, y el cliente no la desmarca (sección 6.4);
   - **en el endpoint:** nunca entrega una foto de prueba marcada, aunque una regla fallara.

**Lo que agrega este diseño:**

- **La foto generada no copia el frasco de la marca.** Muestra un frasco de perfume sin etiqueta, sin logo
  y sin texto legible, con el color del líquido de ese perfume, en el mismo estudio para los diez. Así no
  reproduce una marca ajena ni sugiere que es la foto del producto. [Decidido por Axs el 2026-12-20, a
  confirmar por Fabricio]
- **Vale para toda la plataforma, no solo para este sitio:** las reglas del punto 4 corren para todo
  molde, y toda sección que dibuja la foto de un producto (catálogo, destacados, promociones y la versión
  estática del lujo) muestra la leyenda cuando `imagenIlustrativa` es verdadero. Ninguna foto de hoy está
  marcada, así que nada cambia para Sabrina, Acosta ni Casa Benítez. Motivo: la plataforma nunca muestra
  una foto generada sin marcar, en ningún sitio.
- **La portada y «Qué es un decant» piden foto real.** La portada necesita su foto (es obligatoria) y no
  puede usar una generada, así que **el sitio no se publica hasta tener al menos una foto real para la
  portada**; «Qué es un decant» usa la variante `definicion`, sin foto, hasta tener la suya. Las fotos de
  celular de diciembre alcanzan.
- **Quién sube las generadas:** Axs, y las marca al subirlas. El sistema no puede saber si un archivo fue
  generado (límite honesto, sección 24).

## 17. El botón de WhatsApp

Todo WhatsApp del sitio empieza con «Hola, vi el sitio», que es lo que los socios anotan en su planilla
como origen. [Decidido por Fabricio el 2026-12-20]

| Dónde | Mensaje de partida |
|---|---|
| Consulta de una presentación (catálogo y pasarela) | «Hola, vi el sitio y quiero consultar por el {producto} de {casa}, {presentacion}.» |
| Consulta de un combo | «Hola, vi el sitio y quiero consultar por el combo {combo}.» |
| Botón flotante, portada, cabecera, «Cómo pedir» y contacto | «Hola, vi el sitio y quiero hacer una consulta.» |

- **Con el ejemplo del brief:** el producto «9pm», la casa «Afnan» y la presentación «decant de 10 ml» dan
  «Hola, vi el sitio y quiero consultar por el 9pm de Afnan, decant de 10 ml.»
- **Las etiquetas de las presentaciones se cargan en minúscula** («decant de 5 ml», «decant de 10 ml»,
  «frasco cerrado de 100 ml»), para que el mensaje se lea bien; la ficha las muestra con mayúscula inicial
  por CSS. [Propuesta]
- **El número** es `ajustes.datosDeContacto.whatsapp` con el código de país 54 **[pendiente del cliente]**.
  Hasta tenerlo, la plantilla lo deja como `reemplazar(...)` y el sitio no se publica.
- Los mensajes son contenido: el cliente puede editarlos. La descripción del campo en el panel le recuerda
  que «vi el sitio» es lo que anota el origen.

## 18. El lujo opcional: el video filmado

**La pasarela de productos con el video real de la apertura y el fraccionado de una botella.** [Decidido
por Fabricio el 2026-12-20] Es opcional: el sitio se construye y se publica sin ella, y la suma Axs cuando
el material exista. Se cotiza aparte (modelo, sección 2.4; el extra «Producto nuevo en una sección de
lujo»).

**Por qué filmado y no generado:** la sección es la prueba número 2 del brief («video real abriendo y
fraccionando una botella sellada»). Una animación generada sería lo contrario. El 4b produce el material
de Casa Benítez con IA; acá el mismo lugar del código recibe un video real.

### Cómo encaja en la pasarela

La pasarela del 4b dibuja, por diapositiva, un producto y su material de tres tramos (entrada, giro y
salida) con su póster, y lo que arranca solo dura 5 segundos o menos (D64 del 4b). Con video filmado, cada
diapositiva es una botella:

| Tramo | Qué se ve | Duración editada |
|---|---|---|
| Entrada | la botella sellada sobre la mesa, con su número visible | 0,8 a 1 s |
| Tramo central (el «giro» del manifiesto) | se abre la botella y se pasa el perfume al decant | hasta 3,6 s |
| Salida | el decant etiquetado se aparta junto a la botella | 0,6 a 1 s |
| Póster | el último cuadro del tramo central: el decant con su etiqueta junto a la botella | |

- **Entrada y tramo central suman 4,6 s o menos,** para que lo que arranca solo, con el fundido de
  400 ms, entre en los 5 s de D64. Un fraccionado real dura más: se acelera.
- **Una sola toma, sin cortes, entre la botella sellada y el decant lleno.** Acelerar no esconde nada; un
  corte sí. La sección lleva una nota del CMS debajo del video («Video real, acelerado.»).
  [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]
- **El póster es el último cuadro, no el primero.** En Casa Benítez el giro es un bucle y su último cuadro
  es el primero; acá no. La pasarela se detiene en el póster, así que se detiene en la prueba. Antes de
  arrancar mostraría ese mismo póster y, al empezar la entrada, saltaría a la botella sellada. **Cambio en
  `packages/secciones/src/lujo/`:** el manifiesto suma un cuadro de inicio opcional (`inicio`, el primer
  cuadro de la entrada), que la pasarela muestra antes de arrancar; sin él, todo sigue como hoy.
  [Propuesta]
- **La pasarela no muestra el número de botella:** el video es de una apertura, y la botella en uso cambia
  con el tiempo. La información de cada diapositiva es la de siempre (casa, nombre, precio de la primera
  presentación, consulta).
- **La versión estática** (menos movimiento, ahorro de datos, conexión lenta) muestra los pósters, que son
  cuadros reales. Axs suma una diapositiva solo con su material completo, así la foto del CMS (que puede
  ser generada) no reemplaza a un póster.

### Cómo se filma

- Una botella sellada por diapositiva, de 2 a 6 **[pendiente del cliente]**: cuáles (por ejemplo, las tres
  o cinco que más se venden).
- Cámara fija, con trípode, misma luz natural lateral y suave, mismo fondo: una mesa o un paño de un verde
  grisáceo cercano a `--fondo-alterno`, nunca negro. El ámbar del líquido tiene que verse.
- Solo manos y producto; sin caras. Sin cajas, facturas ni nada que muestre al proveedor.
- Se filma en 4K y se recorta al encuadre cuadrado de 1440 px con el producto en el área segura central,
  como el material del 4b (sección 12 del 4b), así el mismo archivo sirve en escritorio y en el celular.
- Formatos, tamaños y presupuestos, los del 4b: MP4 H.264 `yuv420p` con `+faststart`, sin audio, 1080 y
  720; pósters (y el cuadro de inicio) en WebP de 1440 y 720.
- Edición con `ffmpeg` en la computadora de Axs; el manifiesto y las sumas de control con el script del
  sitio (`pruebas/lujo/armarManifiesto.mjs`, copiado de Casa Benítez); el material fuera de git en
  `public/lujo/`, con `lujo:traer`. Sin material, el sitio funciona sin la sección.

## 19. Lo que depende del proyecto 8 (publicación con dominio propio)

El sitio se puede construir, ver en la vista previa del panel y aprobar sin el proyecto 8. No se puede
publicar al público sin él.

| Qué | Por qué depende | Hasta entonces |
|---|---|---|
| Dominio propio **[pendiente del cliente]**, a nombre del cliente (modelo, sección 7) | DNS, HTTPS y `clientas.dominio` | sin dirección pública |
| El subdominio de Axs, como alternativa mientras no haya dominio | también es del proyecto 8 | igual |
| El despliegue de `@axs/decants` | compose de producción, servidor y Coolify | se corre en local; su `Dockerfile` se copia de Casa Benítez |
| `urlDelSitio`, metadatos, `robots.ts`, `sitemap.ts` y la dirección canónica | salen del dominio | `robots` responde «no indexar» mientras no haya dominio |
| La base de la vista previa | hoy es una variable para todos los sitios a medida (D34 del proyecto 4; sección 11 del 4b): con Sabrina, Casa Benítez y este, en desarrollo se mira uno por vez | igual que Casa Benítez; una base por cliente es del proyecto 8 |
| El almacenamiento del material de lujo | el 4b lo dejó al proyecto 8 | `public/lujo/` fuera de git |
| El cupo de pedidos al CMS por IP | un sitio más contra el mismo límite (riesgo 6 del 4b) | se resuelve en el proyecto 5 o el 8 |

## 20. Sin los datos pendientes del cliente

| Dato **[pendiente del cliente]** | Cómo funciona sin él | Cuando llega |
|---|---|---|
| Nombre | la plantilla lo deja como `reemplazar(...)`: se ve en la vista previa y bloquea la publicación | se carga en `ajustes.nombre`; el logotipo, el pie y los buscadores lo toman |
| Logo final (INPI) | logotipo dibujado con el nombre | se sube en la cabecera |
| Dominio | no hay publicación (sección 19) | proyecto 8 |
| WhatsApp | `reemplazar(...)`: bloquea la publicación | se carga en los datos de contacto |
| Instagram | no aparece en contacto ni en el pie | se suma el enlace |
| Precio de 10 ml | la presentación no se carga, o se carga sin monto y no se ve (`ocultar`) | se carga el monto y aparece |
| Precio de los frascos | igual que el de 10 ml | igual |
| Combos | la sección nace oculta | se cargan y el cliente la muestra |
| Género y familia | opcionales: no se muestran ni se ofrecen como filtro | se cargan; si hay dos valores, el grupo se puede sumar a los filtros |
| Medios de pago y zona de entrega | «Cómo pedir» no dibuja esa fila | se cargan en la sección |
| Fotos reales | foto 1 generada y marcada; sin bloque de prueba; «Qué es un decant» en `definicion`; la portada espera una foto real para publicar | se sube la foto real (sin marcar) y reemplaza a la generada en el producto; aparece el bloque de prueba; «Qué es un decant» puede pasar a `fotoYExplicacion` |
| Video de apertura | no hay pasarela | Axs la suma con su material |
| Para cuándo de Amber Oud Gold Edition | sin dato, la ficha no dibuja «Para cuándo» y el perfume solo aparece con «Todos» en momento y estación | se carga |
| Khamrah Waha o Khamrah | se carga inactivo (un producto se ve al guardarlo, D3 del 4b) hasta que el cliente confirme cuál es | se corrige el nombre si hace falta y se activa |
| Opiniones reales | la sección nace oculta y con texto de ejemplo que bloquea su publicación | se cargan con permiso y se muestra |

## 21. Reglas nuevas

| Regla | Cuándo | Mensaje |
|---|---|---|
| Número de botella con formato | cada guardado de `productos` | `El número de botella va como en la etiqueta: letras y después números, por ejemplo B07.` |
| Notas simples sin repetir | cada guardado de `productos` | `Esa nota ya está en la lista.` |
| Foto de prueba real | cada guardado de `productos` | `La foto de prueba tiene que ser real. Esa está marcada como ilustrativa.` |
| Cambiar de botella pide nueva foto de prueba | cada guardado de `productos` | `Cambiaste el número de botella: subí la foto de prueba de la botella nueva o quitá la anterior.` |
| Solo Axs desmarca una foto ilustrativa | cada guardado de `medios` | `Solo Axs puede desmarcar «Foto ilustrativa».` |
| No se marca una foto en uso fuera de un producto | cada guardado de `medios` | `Esta foto se usa en «<lugar>». Sacala de ahí antes de marcarla como ilustrativa.` |
| Ninguna sección usa una foto ilustrativa | al publicar `sitios` | `«<sección>» usa una foto ilustrativa. Las ilustrativas van solo como foto de un producto.` |
| El texto de la botella lleva el número | cada guardado de `sitios` | `Tiene que incluir {numero}, el lugar donde va el número de la botella. Por ejemplo: Botella {numero}` |
| Un combo tiene tres perfumes del cliente | cada guardado de `sitios` | `Un combo lleva tres perfumes.` y la de los destacados: `Ese producto no es del cliente de este sitio.` |
| Combos visibles con al menos uno | al publicar | `Esta lista necesita al menos 1 elemento.` (la de mínimos) |
| «Cómo pedir» con tres pasos | cada guardado | la de los topes de Payload (`minRows` y `maxRows` de 3) |
| Foto de «Qué es un decant» | al publicar, solo en `fotoYExplicacion` | `Falta la foto en «Qué es un decant».` (la de foto faltante) |

## 22. Parámetros y permisos

- **Parámetros:** ninguno nuevo (README). El umbral de 6 productos de los filtros es una regla del
  diseño del catálogo, como el de 9 lo era.
- **Permisos:** ninguno nuevo. Desmarcar una foto generada usa `clientas.editar`, el permiso con que Axs
  ya arma las secciones de lujo. Los campos nuevos de producto siguen `productos.editar`.

## 23. Tests

Con test primero (CLAUDE.md y `docs/auditoria/config.yaml`). Cada test nuevo se valida rompiendo a mano la
regla que nombra.

- **Productos:** los campos nuevos se guardan y se leen por REST y API local; el formato del número de
  botella; las notas sin repetir; la foto de prueba de otro cliente se rechaza; la foto de prueba generada
  se rechaza; cambiar el número con la misma foto de prueba se rechaza y con foto nueva o sin foto pasa;
  género y familia vacíos se aceptan.
- **Fotos:** el cliente enciende la marca y no la apaga; Axs la apaga; marcar una foto en uso en una
  sección o como prueba se rechaza; la guardia de archivos en uso cuenta la foto de prueba.
- **Publicación:** un sitio con una foto generada en cualquier sección o en la imagen para compartir no se
  publica, en todo molde; la vista al costado lo avisa.
- **Endpoint:** la foto de prueba marcada no sale aunque se guarde saltando el hook; `imagenIlustrativa`
  llega verdadero; las presentaciones sin precio no llegan con `ocultar` y llegan con `aConsultar`; un
  combo con un perfume inactivo no llega.
- **Migraciones:** subir, bajar y volver a subir con productos cargados; la bajada se niega con datos en los
  campos nuevos y dice cuántos.
- **Lo compartido no cambia:** el contenido publicado de Acosta y de Casa Benítez, sin las claves nuevas, es
  igual antes y después; sus capturas, iguales.
- **Componentes:** los filtros por casa, momento y estación, combinados, con productos sin dato y con un
  solo valor; el umbral de 6; la ficha con y sin prueba, con y sin frase, con foto generada (leyenda
  visible y nunca encima de la imagen); el número de botella nunca se dibuja sin foto de prueba; el
  logotipo con el nombre y con logo cargado; ningún color, texto ni fuente escritos (los detectores de
  siempre); la pasarela con cuadro de inicio y sin él.
- **Contraste:** el test de la matriz (D83 del proyecto 4) recorre las paletas de este molde.

## 24. Riesgos

1. **Una foto generada se sube sin marcar.** El sistema no la detecta (límite honesto). Mitiga: las sube
   Axs, el cliente no puede desmarcarlas, y la lista de chequeo antes de publicar mira las fotos una por
   una. Leer los metadatos de origen del archivo (C2PA) queda como mejora posible, fuera de alcance.
2. **El cambio compartido rompe Acosta o Casa Benítez.** Detecta: el test de contenido publicado antes y
   después, y las capturas. Mitiga: valores por defecto iguales al comportamiento de hoy.
3. **La prueba queda vieja.** Detecta: la regla del número de botella. No cubre que el número cambie sin
   que nadie lo cargue: es un trabajo de los socios, y el `PRODUCT.md` lo dice.
4. **Se parece a Casa Benítez.** Las dos tienen verde botella y Hanken Grotesk. Detecta: las capturas lado
   a lado. Mitiga: el fondo casi blanco frente al gris piedra, DM Serif frente a Caslon, la composición
   propia de la ficha y las exclusivas.
5. **DM Serif Display en tamaños chicos** se empasta y su único peso limita la jerarquía. Mitiga: solo en
   28 px o más; la jerarquía la llevan el tamaño y Hanken Grotesk.
6. **El fraccionado no entra en 3,6 s** sin verse apurado. Mitiga: aceptar el botón de pausa de D64 del 4b
   (su alternativa), que dejaría correr el video entero. Lo decide Fabricio.
7. **La pasarela se traba en Safari de iPhone**, como en el 4b. Detecta: prueba a mano en un iPhone real.
8. **Los datos pendientes demoran la publicación.** El diseño no depende de ellos para construirse; la
   lista de la sección 20 dice qué bloquea publicar (nombre, WhatsApp, una foto real de portada, dominio).

## 25. Lo que queda para quien construye

- **El plan** (`tareas.md`), después de las respuestas de Fabricio, con el orden: lo compartido primero
  (vocabulario, campos, migración, marca de fotos, catálogo extendido, test de Acosta y Casa Benítez),
  después el molde y sus exclusivas, después la aplicación, al final el lujo.
- **La mudanza de lo que la vista previa copia entre sitios** (D36 del 4b): este es el cuarto sitio que la
  copia. Conviene hacerla antes, como cambio aparte (decisión D18).
- **Los valores finales de la paleta** y, con capturas a 1440 y 390, la tipografía, con la aprobación de
  Fabricio.
- **El diseño fino** de la ficha (dos fotos, prueba, para cuándo), de «Qué es un decant», de «Cómo pedir»
  y de los combos, con sus estados con poco contenido.
- **El `PRODUCT.md` del sitio:** diales (variación baja a media, motion bajo, densidad baja), la voz, las
  palabras prohibidas, la regla de las fotos y el trabajo de los socios (número de botella, activar y
  desactivar, fotos de prueba).
- **Comprobar `Intl.ListFormat`** con «e» delante de «i» (sección 10).
- **Decidir con Fabricio si las fotos generadas de Casa Benítez** (la demo usa imágenes generadas para 13
  de sus 18 productos, sección 12 del 4b) se marcan, ahora que la marca existe.
- **El cuadro de inicio de la pasarela** y su prueba con tiempo falso, junto a las de D64 del 4b.
- **Las indicaciones para generar las fotos provisorias** (frasco sin etiqueta, color del líquido, estudio
  común) y el registro de qué foto de qué producto es generada, para reemplazarlas con las reales.
- **Puerto de verificación del sitio: 3105** (3102 la aplicación genérica, 3103 la comparación de Sabrina,
  3104 Casa Benítez). [Propuesta]
- **Actualizar `docs/arquitectura/overview.md`** (modelo de datos, estructura del monorepo, roadmap).
