# Diseño: molde de marca personal

**Estado:** diseño y plan escritos el 2026-12-17 y puestos al día el 2026-12-18 con el cierre del
proyecto 3 (`e0a53ed`), sin implementar.
**Proyecto:** 4 del orden de `docs/modelo-de-negocio.md` (sección 9).
**Parte de:** el diseño de la biblioteca de secciones
(`docs/auditoria/cambios/2026-12-feat-biblioteca-de-secciones/diseño.md`, en adelante "el diseño del
proyecto 3") y lo que su ejecución cambió (su `README.md`, `## Cierre`, y sus decisiones D85 a D113),
tal como quedó en el commit `e0a53ed`. Este documento no lo repite: lo nombra.

Marcas: **[Decidido]** lo decidió Fabricio (casi siempre en el modelo de negocio).
**[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]** (o el 2026-12-18) decisión de producto
delegada ese día, con su razón en una línea. **[Propuesta]** decisión técnica de este diseño.

En este documento, "cliente" es la persona o el negocio que contrata el sitio, como dicen hoy los
textos del panel. En el código el campo se sigue llamando `clienta` (y los permisos `clientas.*`),
porque así lo dejó el proyecto 2. La persona dueña del espacio del cliente tiene el perfil «Titular»
(antes «Dueña»).

---

## 1. Qué se construye y por qué

Lo que pide el modelo de negocio: "Catálogo de secciones del rubro, siluetas, límite de lugares."
[Decidido]. El plan genérico arma el sitio "a partir del molde de su rubro", con "una cantidad
limitada de secciones, entre 4 y 6", contadas como "lugares en la página" que el cliente llena "con
las secciones que quiera del catálogo de su rubro" (sección 2.1). La vista previa del alta muestra
"siluetas en lugar de fotos y logo" (sección 6.2).

**Qué significa "logrado":**

- Axs crea un sitio con el molde `marcaPersonal` y nace con textos de ejemplo, el nombre del cliente
  y la primera paleta; la aplicación genérica lo dibuja en `<slug>.<dominio de sitios>` y la vista
  previa lo muestra con siluetas donde faltan fotos.
- El cliente cambia textos, fotos, variantes, orden, paleta y estilo de animación, y publica cuando
  no queda nada de ejemplo y no se pasa de sus lugares.
- Cada sección del molde, en cada variante, se ve bien con cada paleta del molde, con poco y con
  mucho contenido.
- Sabrina puede sumar secciones del catálogo de su rubro y su sitio publicado no cambia.

**Qué sería un fracaso aunque funcione:** que un sitio salga al público con una silueta o un
testimonio inventado; que dos sitios genéricos se parezcan tanto que el plan parezca una plantilla;
que una combinación permitida se vea rota; que la aplicación genérica muestre el sitio o el borrador
de otro cliente.

## 2. Piezas y dónde vive cada una

| Pieza | Qué es | Dónde vive |
|---|---|---|
| Claves del molde | tipos, variantes, familias, paletas e íconos nuevos | `packages/cms-client/src/catalogo/claves.ts` (las de catálogo) |
| Molde | `MOLDE_MARCA_PERSONAL` | `packages/cms-client/src/catalogo/marcaPersonal/molde.ts` |
| Contenido de ejemplo | la plantilla con que nace un sitio | `packages/cms-client/src/catalogo/marcaPersonal/plantilla.ts` (y `catalogo/plantillas.ts`) |
| Contrato | los esquemas de las secciones nuevas | `packages/cms-client/src/contrato.ts` (las secciones, como las de catálogo de hoy); el precio, las redes y el molde en `src/catalogo/esquemas.ts`; la foto o silueta en `src/esquemas.ts` |
| Bloques | la forma de cada sección nueva en el panel | `apps/cms/src/secciones/bloques/` |
| Reglas nuevas | lugares, fotos faltantes, texto de ejemplo | `apps/cms/src/secciones/reglas/` (y `reglas/contexto.ts`) |
| Componentes | una carpeta por tipo, un archivo por variante | `packages/secciones/src/catalogo/` |
| Silueta, cabecera y pie genéricos | piezas comunes | `packages/secciones/src/basicos/` |
| Paletas | los tokens del catálogo (sección 5) y los valores de las cuatro paletas | `packages/secciones/src/paletas/tipos.ts` y `paletas/marcaPersonal.ts` |
| Aplicación genérica | un sitio por host | `sites/genericos/` |

Las secciones nuevas son de catálogo, no exclusivas: no llevan prefijo de sitio y las puede usar
cualquier molde que las liste. [Propuesta, sigue la regla del proyecto 3 sobre prefijos]

## 3. El molde `marcaPersonal`

Se declara con `armarMolde` como cualquier molde del proyecto 3, con un campo nuevo (sección 17):

| Campo | Valor |
|---|---|
| `clave` | `marcaPersonal` |
| `plan` | `generico` |
| `tipos` | `portada`, `sobreMi`, `galeria`, `contenidos`, `cifras`, `propuestas`, `marcas`, `comoTrabajo`, `testimonios`, `proposito`, `enlaces`, `faq`, `contacto`, con las variantes de la sección 8 y las que ya tienen (`faq`: `acordeon` y `abierta`) |
| `paletas` | `lapacho`, `banado`, `laguna`, `noche` |
| `estilos` | `suave`, `sin-animacion` |
| `obligatorias` | `portada` |
| `alPrincipio` | `portada` |
| `minimoDeVisibles` | 3 |

- **Trece tipos en el catálogo.** [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón:
  el modelo pide para marca personal "propuestas o packs, marcas con las que trabajó" y para el
  núcleo "sobre mí, galería, testimonios, preguntas frecuentes, contacto, redes"; las seis nuevas
  cubren lo que faltaba (portada genérica, galería, redes como enlaces) y lo que más le sirve a un
  creador (cifras de audiencia, propuestas con precio, contenidos destacados).
- **Solo la portada es obligatoria y va primera.** [Decidido por Axs el 2026-12-17, a confirmar por
  Fabricio] Razón: es lo único sin lo cual la página no se entiende; el contacto no hace falta como
  sección porque el botón flotante de WhatsApp queda siempre (igual que en Sabrina).
- **Mínimo de 3 secciones visibles** contando la portada. [Decidido por Axs el 2026-12-17, a
  confirmar por Fabricio] Razón: una portada con dos secciones ya es una página completa para un
  creador que empieza; con 4, el que tiene pocas cosas para mostrar se ve obligado a inventar.
- **Un tipo no se repite**, como en el proyecto 3 (regla 2). Con eso, cada lugar se llena con una
  sección distinta y el catálogo de 13 alcanza para cualquier cantidad de lugares que el parámetro
  permita. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: dos galerías seguidas
  romperían la regla de familias y no le agregan nada al visitante.
- **El molde lo elige Axs** al crear el sitio y el cliente no lo cambia, como en el proyecto 3. En el
  panel se llama «Marca personal».
- `armarMolde` pasa a rechazar también un tipo sin variantes, una obligatoria o un tipo de
  `alPrincipio` repetido y un mínimo de visibles mayor que la cantidad de tipos (lo dejó pendiente el
  proyecto 3). [Propuesta]

### Orden y visibilidad con que nace un sitio

Las 13 secciones vienen cargadas; 5 visibles en este orden: portada, sobre mí, propuestas,
testimonios, contacto. Las otras 8 vienen ocultas, con su texto de ejemplo, para que el cliente las
active cambiando una por otra. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: es
lo que una marca le pide a un creador (quién es, qué ofrece, quién lo recomienda, cómo contactarlo)
y el orden pasa la regla de familias.

## 4. Lugares

- **Un lugar es una sección visible.** Las ocultas no ocupan lugar. [Decidido por Axs el
  2026-12-17, a confirmar por Fabricio] Razón: así el cliente prepara una sección oculta y la cambia
  por otra cuando quiera, que es lo que promete el modelo ("las puede cambiar cuando quiera").
- La cabecera, el pie, la bandera y el botón flotante no ocupan lugar; la portada sí. [Decidido,
  modelo de negocio, sección 2.1]
- **Lugares de un sitio = `lugaresPorMolde.<molde>` + `lugaresAdicionales` del cliente.**
- **`lugaresPorMolde.marcaPersonal` nace en 5.** [Decidido por Axs el 2026-12-17, a confirmar por
  Fabricio] Razón: el modelo dice entre 4 y 6; 5 deja una sección más que lo mínimo que pide una
  marca y guarda la sexta como la primera venta del extra "Sección adicional".
- El parámetro vive en el global `parametros` del panel por espacios, en un grupo
  `lugaresPorMolde` con un campo por molde genérico, como `horasDeClaveProvisoria`. Va de
  `minimoDeVisibles` del molde a la cantidad de tipos del molde, los dos calculados del molde al cargar
  la configuración (mientras el molde crece, el tope crece con él). [Propuesta]
- **`lugaresAdicionales`** es un número en `clientas` (por defecto 0, mínimo 0), que solo cambia
  quien tiene `clientas.editar`, con la misma forma que `maximoDePersonas`. No es parte del contenido
  del sitio: no pasa por borrador ni por versiones. El proyecto 5 lo suma al cobrar el extra.
  [Propuesta]
- **La regla se comprueba al publicar**, como las obligatorias y el mínimo: un borrador puede tener
  más visibles que lugares (el cliente está probando); lo publicado, nunca. Como necesita leer el
  parámetro y el cliente, `incumplimientosDePublicacion` recibe un contexto que arma el hook antes de
  llamarla (y la vista previa, para sus avisos); la función sigue siendo pura. La vista previa lo
  avisa arriba. Mensaje: `Tu plan incluye <n> lugares y el sitio muestra <m> secciones. Ocultá
  <m - n> para publicar.`
- **Bajar el parámetro no toca lo publicado.** Un sitio publicado con más visibles que los lugares
  nuevos sigue igual hasta su próxima publicación, que le pide ajustar. [Decidido por Axs el
  2026-12-17, a confirmar por Fabricio] Razón: despublicar o recortar un sitio en vivo por un cambio
  de parámetro sería un fracaso peor que un sitio con un lugar de más.
- Los sitios a medida (`plan: "aMedida"`) no tienen límite de lugares en el código: la cantidad se
  acuerda al contratar (modelo, sección 2.2).
- El contador "Usás 4 de 5 lugares" no entra en este proyecto. El editor del sitio en pestañas ya
  existe (tarea 17c del proyecto 3), así que el contador tiene dónde ir, arriba de la pestaña
  «Secciones»; queda para un cambio del panel aparte, y este proyecto le deja la función
  `lugaresDelSitio`. Mientras tanto, la vista previa avisa cuando se pasa. [Decidido por Axs el
  2026-12-18, a confirmar por Fabricio] Razón: el aviso de la vista previa y el rechazo al publicar ya
  dicen cuántos lugares hay; el contador es comodidad y toca el editor, que no es de este molde.

## 5. Paletas y tipografía

### Paletas

Cuatro, con los tokens por función del proyecto 3, nombrados por función y nunca por color.

**Los tokens del catálogo, aparte de los de Sabrina.** El proyecto 3 cerró con 76 tokens
(`TOKENS_DE_PALETA`) y una base de 40 más el tinte de las sombras (`BaseDePaleta`), pensada para que el
sitio de Sabrina se viera igual que antes: unos veinte de esos colores solo los pintan sus exclusivas
(la banda de los pilares, el pack, los reels, su portada, su pie). Un molde genérico no puede
inventarlos (la revisión final del proyecto 3, menor M6, y su cierre lo piden antes de este molde).
Se separan: `TOKENS_DEL_CATALOGO` son los 32 que piden las secciones de catálogo y los básicos del
paquete, más `acentoSuave` (las muestras del selector de paletas, la silueta) y `sombraCard`; de esos,
23 más `tinteDeSombra` son la base que escribe una paleta genérica (`armarPaletaDelCatalogo`) y 9 se
derivan con las mismas reglas de hoy. Los 76 de Sabrina, su orden y sus valores no cambian
(`armarPaleta`), así su página es la misma carácter por carácter. Un test exige que toda variable de
`catalogo/` y `basicos/` sea del catálogo o de las que pone el sitio. La lista exacta está en DP10 del
plan. [Propuesta]

**El texto sobre el acento ya existe: `--texto-sobre-acento`** (`textoSobreAcento`). Este proyecto no
suma `--sobre-acento`. Los botones llenos (`BotonDeAccion` `principal`, la bandera y el enlace
destacado de la sección 8.3) van sobre `--acento-texto` con `--texto-sobre-acento`, como resolvió el
proyecto 3 (D94 y D99) porque el blanco sobre el acento rosa de Sabrina da 2,58:1; el botón del
formulario de contacto sigue sobre `--acento`. Por eso cada paleta genérica pasa AA en
`--texto-sobre-acento` sobre los dos. [Propuesta]

Los nombres son paisajes de Formosa. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]
Razón: el cliente elige por cómo se ve, y un nombre local se recuerda mejor que "Rosa 2"; además se
alejan del cliché de "Arena" y "Terracota". Los valores son de partida: los ajusta la tarea de
diseño con capturas, sin salir de la dirección.

| Clave | Etiqueta en el panel | Dirección | Valores de partida |
|---|---|---|---|
| `lapacho` | Lapacho | fucsia profundo sobre un blanco rosado frío | fondo `#FBF6F8`, acento `#B0306A`, acento suave `#F6DCE7`, texto `#2A1E26` |
| `banado` | Bañado | verde de bañado sobre gris verdoso claro | fondo `#F4F7F3`, acento `#2F6B4F`, acento suave `#DCEAE1`, texto `#1C2621` |
| `laguna` | Laguna | azul petróleo sobre gris azulado claro | fondo `#F3F6F8`, acento `#1E5F74`, acento suave `#D8E8EE`, texto `#18242B` |
| `noche` | Noche | rosa claro sobre azul tinta, la única oscura | fondo `#151B24`, superficie `#1D2530`, acento `#E9A3B8`, texto `#EEF0F3` |

- **Cuatro paletas, una oscura.** [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón:
  el alta elige "la paleta más cercana a los colores que eligió" (modelo, 6.2), así que hacen falta
  tonos distintos; la oscura es la que más piden los creadores de moda y noche, y sigue siendo una
  sola modalidad por página (`docs/anti-ia-principios.md`, sección 3).
- Ninguna cae en el cliché de la sección 1 de las reglas anti-IA (crema con bronce u ocre). Cada
  paleta pasa AA (4,5:1) en `--acento-texto`, `--texto-secundario` y `--texto-tenue` sobre `--fondo` y
  `--superficie`, y en `--texto-sobre-acento` sobre `--acento` y sobre `--acento-texto`, con el test de
  contraste del proyecto 3 extendido a esos pares para los moldes genéricos. En `noche` el acento es
  claro y su `--texto-sobre-acento` es oscuro.
- La primera paleta, `lapacho`, entra en la tarea 1 con una base de partida completa (los 24 valores,
  en el plan) para que el molde nazca con una paleta válida; la tarea de diseño la cierra junto con las
  otras tres.
- La paleta oscura obliga a que ninguna sección asuma fondo claro: sombras, bordes y silueta salen
  de tokens. Es justo lo que prueba que la biblioteca no tiene colores escritos.

### Tipografía

Una pareja para todo el molde, que el cliente no elige (modelo, sección 3): **Newsreader** para
títulos (serif de texto con cortes ópticos e itálica real para enfatizar una palabra) y **Schibsted
Grotesk** para el texto. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: tiene que
ser distinta de la de Sabrina (Cormorant Garamond y Mulish) para que el plan a medida siga
pareciendo único, ninguna de las dos está en la lista prohibida (Inter, Fraunces, Instrument Serif)
y el contraste serif con grotesca es el que piden las reglas anti-IA (sección 2).

La aplicación genérica las carga con `next/font/google` (viene con Next, no es una dependencia
nueva) y las expone como `--fuente-titulos` y `--fuente-texto` según el molde del sitio: en `<html>`
de lo publicado, y en el contenedor de la vista al costado, que dibuja un borrador. La tarea de
diseño puede proponer otra pareja si con capturas se ve mejor, con la misma lista prohibida.

### Lo que pone el sitio

Además de las fuentes, todo sitio que usa el paquete pone los radios y el alto de la cabecera
(`TOKENS_QUE_PONE_EL_SITIO`, `packages/secciones/README.md`). Para marca personal, valores de partida
que la tarea de diseño puede ajustar: `--radio-sm: 6px`, `--radio-lg: 14px`, `--radio-pill: 999px`
(más contenidos que los de Sabrina, 12 y 20, para que el plan genérico no parezca su copia) y
`--alto-de-cabecera: 2rem`, porque la cabecera genérica va en el flujo de la página y no fija (sección
10). [Decidido por Axs el 2026-12-18, a confirmar por Fabricio] Razón: con tres a seis secciones y sin
menú, una cabecera fija solo tapa contenido en el celular.

## 6. Siluetas

Una **silueta** es lo que se dibuja en lugar de una foto que todavía no está. [Decidido, modelo 6.2:
"siluetas en lugar de fotos y logo"]

- **Forma:** la proporción de la foto que reemplaza (`retrato` 4:5, `vertical` 9:16, `cuadrada`,
  `paisaje` 3:2, `panoramica` 16:9), con el mismo radio que tendría la foto. Así la página tiene el
  mismo ritmo con y sin fotos.
- **Relleno:** `--superficie` con un velo de `--acento-suave` hecho con `color-mix` sobre tokens (sin
  colores escritos: el detector de colores del paquete se amplía para ver `color-mix` con un color
  escrito, `oklch` y los nombres), y un ícono de Phosphor de trazo fino en el centro (`Icono` con
  `peso="light"`, el más fino que carga el sitio), a media opacidad de `--acento-texto`: `user` para
  personas, `image` para fotos, `play` para portadas de video. Sin brillo animado: no es una carga, es
  un lugar que espera su foto.
- **Texto alternativo:** vacío y `aria-hidden`; no hay foto que describir.
- **El logo no tiene silueta:** sin logo, la cabecera escribe el nombre del sitio con la tipografía
  de títulos. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: un nombre bien
  compuesto ya es una marca terminada; un rectángulo vacío arriba de todo haría ver el sitio roto, y
  así el logo pasa a ser opcional para siempre.
- **La silueta nunca llega al público.** Una sección visible con una foto obligatoria vacía no se
  publica (sección 7). La vista previa lista arriba qué fotos faltan.

Cómo entra en el código: los esquemas de las secciones de catálogo pasan a aceptar `imagen: null`
(sección 17), y un solo componente, `ImagenOSilueta`, decide qué dibujar. Ninguna sección dibuja su
propia silueta.

**El `null` solo lo arma la vista previa.** El CMS arma cada foto de una sección de catálogo con
`aMedioOSilueta`: en la vista previa (`ContextoDeArmado.vistaPrevia`), un archivo ausente sale `null`;
en lo publicado, como hoy (`aMedioDto`): un archivo que cambió de dueño después de publicar sale con la
dirección vacía (D74 del proyecto 3), nunca `null`. Así una silueta no llega al público ni por ese
camino. Hoy, un «Sobre mí» sin foto queda afuera de la vista previa como incompleto (D88); con esto se
dibuja con su silueta. [Propuesta]

## 7. Contenido de ejemplo y nada de ejemplo al público

**Generar un sitio** es tomar el molde con textos de ejemplo ya escritos y ponerle el nombre del
cliente, su marca y una paleta (modelo, 6.2, Propuesta). [Decidido]. Sin textos con IA.

- **La plantilla** (`PLANTILLA_MARCA_PERSONAL`) es código: las 13 secciones con sus textos, los
  ajustes (SEO, cabecera, pie, botón flotante) y ninguna foto. Admite dos marcadores, `{nombre}` y
  `{marca}`.
- **Al crear un sitio sin secciones** con un molde que tiene plantilla, un hook de `sitios` lo llena
  con la plantilla, reemplaza los marcadores con `nombre` y `marca` y guarda esos dos datos en
  `generacion` (grupo oculto, solo lectura para el cliente). Lo usa hoy Axs desde el panel ("crear
  sitio" con el molde elegido) y mañana el alta (proyecto 6), con la misma función
  `llenarConLaPlantilla`. [Propuesta]
- **El sitio nace en borrador porque se crea como borrador.** El hook no cambia el estado: Axs lo crea
  con «Guardar borrador» y el alta lo crea con `draft: true`. Crearlo publicando lo rechazan las reglas
  de publicación, con los mensajes de texto de ejemplo y de foto faltante, que es lo correcto. Forzar
  el borrador desde el hook chocaría con el efecto de la operación, que el proyecto 3 decide antes de
  los hooks (DP8 y D70). [Decidido por Axs el 2026-12-18, a confirmar por Fabricio] Razón: el panel ya
  ofrece los dos botones y uno de los dos tiene que fallar con un mensaje claro.
- **Cada texto de la plantilla es de una de dos clases:** `aReemplazar` (lo que habla del cliente:
  títulos, bajadas, sobre mí, testimonios, propuestas, cifras, preguntas) o `aceptable` (rótulos
  que sirven tal cual: "Escribime", "Nombre", "Mensaje", "Ver más"). La plantilla lo declara campo
  por campo.
- **Regla de publicación "nada de ejemplo":** una sección visible no se publica si un texto
  `aReemplazar` sigue igual al de la plantilla (con los marcadores reemplazados por `generacion`), o
  si le falta una foto obligatoria. Mensajes: `«<etiqueta>» todavía tiene el texto de ejemplo en
  «<campo>».` y `Falta la foto en «<etiqueta>».` [Decidido por Axs el 2026-12-17, a confirmar por
  Fabricio] Razón: el modelo pone como fracaso "que un sitio salga al público con contenido de
  ejemplo a nombre de la clienta", y un testimonio inventado publicado es además engañoso; se
  compara campo por campo para que el cliente vea exactamente qué le falta.
- Un elemento de una lista de ejemplo (un testimonio, una cifra) cuenta igual: o se cambia o se
  borra. Las secciones ocultas no se revisan.
- **Los ajustes también se revisan,** porque se ven siempre: el título y la descripción para
  buscadores, la descripción del pie y los datos de contacto de la plantilla son `aReemplazar`; el
  mensaje nombra la parte del editor (`«Buscadores» todavía tiene el texto de ejemplo en «Título».`).
  El número de WhatsApp de ejemplo es uno que no existe y tampoco se publica. Los enlaces del pie
  nacen vacíos: una red inventada se publicaría como del cliente. [Decidido por Axs el
  2026-12-18, a confirmar por Fabricio] Razón: un sitio con la descripción de ejemplo en Google o el
  botón flotante a un número inventado es el mismo fracaso que un testimonio inventado.
- Los caminos para publicar son los que dejó el proyecto 3: guardar publicado, el `PATCH` sin
  `draft=true` y restaurar una versión publicada. GraphQL está apagado (D111). Restaurar una versión en
  borrador la restaura siempre como borrador (D97), así que no publica.
- Un sitio sin `generacion` (Sabrina, o uno creado a mano) no tiene plantilla con qué comparar y la
  regla no le pide nada de textos; la de fotos sí corre.

### El tono de la plantilla

Voseo, frases cortas, nombres y números de Formosa, cero em-dash, sin verbos de relleno
(`docs/anti-ia-principios.md`, sección 6). Ejemplos de lo que la tarea escribe:

- Portada, título: `Hola, soy {nombre}.` Bajada: `Cuento lo que pasa en Formosa con fotos, videos y
  muchas ganas de probar cosas nuevas.`
- Cifras: `12,8 mil` "seguidores en Instagram", `4.300` "reproducciones promedio por reel".
- Testimonio: `Con el video de la feria de La Paz vendimos los alfajores de toda la semana en dos
  días.` Firma: `Mirta Ojeda, Dulces del Oeste`.
- Propuesta: `Reel con visita al local`, `Desde $ 85.000`.

Los testimonios de la plantilla son de negocios inventados y, por la regla de arriba, nunca salen al
público.

## 8. Las secciones nuevas

Reglas comunes a las seis:

- Fuentes por `var(--fuente-titulos)` y `var(--fuente-texto)`, colores solo por los tokens del
  catálogo (sección 5), íconos de Phosphor web por su nombre en kebab (`instagram-logo`, no
  `InstagramLogo`): los que elige el cliente, de la lista `ICONOS`; los que dibuja el componente
  (`caret-left`, `arrow-up-right`, los de la silueta), fijos y fuera de `ICONOS`, como `warning-circle`
  hoy. Radios por `--radio-sm`, `--radio-lg` y `--radio-pill`, que define el sitio en su `:root`, cada
  uso con su respaldo (`var(--radio-sm, 12px)`; `packages/secciones/README.md`). Ninguna escribe un
  texto visible.
- Movimiento: con `suave`, entradas con `Reveal` del proyecto 3 (opacidad y `translateY` de 12 a
  16 px, curva ease-out, 60 a 80 ms entre elementos de una lista), nada más. Con `sin-animacion` o
  con menos movimiento pedido, todo estático. Nada que se mueva solo en bucle.
- Leyendas siempre debajo de la foto, nunca encima. Sin pills ni etiquetas sobre fotos.
- Con 390 px de ancho, una columna; nada se corta.
- Cada lista tiene un mínimo que su diseño necesita, que la regla de listas comprueba al publicar
  (sección 14).

Los largos de la tabla de cada sección son el tope de la regla 9 del proyecto 3, puestos por lo que
el diseño soporta; la tarea de verificación los prueba llenos hasta el máximo.

### 8.1 `portada`

**Para qué:** que el visitante sepa en un vistazo quién es y qué hace, y tenga un botón. Es la
portada genérica; la de Sabrina sigue siendo `sabrinaHero`. Cumple el "hero disciplinado" de las
reglas anti-IA: hasta 4 elementos de texto y entra en la primera pantalla.

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `copete` | texto, opcional | 40 | una línea chica arriba del título |
| `titulo` | texto | 60 | hasta dos líneas |
| `bajada` | texto | 140 | unas 20 palabras |
| `botonPrincipal` | botón | 28 | `campoBoton`; nace con acción `whatsapp` |
| `botonSecundario` | botón, opcional | 28 | nace con acción `seccion` a `propuestas` |
| `imagen` | foto | | retrato o foto de ambiente |

**Variantes:**

- `retratoAlCostado` (familia `portada`): texto a la izquierda sobre `--fondo`, foto 4:5 a la
  derecha ocupando el alto útil, con la sombra tintada de figura. En el celular, la foto arriba
  recortada a 4:5 y el texto debajo.
- `fotoCompleta` (familia `portada`): foto de borde a borde, 16:9 en escritorio y 4:5 en el celular,
  y debajo el texto en dos columnas (título a la izquierda; bajada y botones a la derecha). El texto
  nunca va encima de la foto, así ninguna paleta tiene un problema de contraste. [Propuesta]

**Silueta:** `retrato` con `user` en `retratoAlCostado`; `panoramica` con `image` en `fotoCompleta`.

**Con poco contenido:** sin copete, el título sube; sin botón secundario, el principal queda solo.
Nunca queda vacía: título, botón principal y foto son obligatorios para publicar.

**Movimiento (`suave`):** la foto entra con opacidad y una escala de 1,02 a 1; el texto, escalonado.
Sin parallax.

### 8.2 `galeria`

**Para qué:** mostrar su mundo en fotos (trabajos, viajes, el detrás de escena).

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto, opcional | 60 | |
| `fotos` | lista de 3 a 12 | | cada una: `imagen` y `leyenda` opcional (80) |

**Variantes:**

- `mosaico` (familia `galeria`): grilla editorial asimétrica. La primera foto grande ocupa dos filas
  y las demás alternan proporciones; el patrón se repite cada cinco. Hay un arreglo pensado para 3,
  4 y 5 o más fotos, así nunca queda un hueco. En el celular, dos columnas con la primera a lo ancho.
- `tira` (familia `tira`): fila horizontal de fotos 4:5 con desplazamiento nativo y `scroll-snap`;
  se ve el borde de la siguiente. Dos botones (`caret-left`, `caret-right`) que llaman a `scrollBy`;
  sin escuchar el evento de scroll. En el celular, se arrastra con el dedo.

**Silueta:** la forma de cada foto, alternando `--superficie` y `--acento-suave` para que la grilla
se lea como grilla.

**Con poco contenido:** con 3 fotos, `mosaico` es una grande y dos apiladas; `tira` sin botones si
todo entra en el ancho. Menos de 3 no se publica.

### 8.3 `enlaces`

**Para qué:** el destino del "link en la bio": sus redes, su último video, su tienda, el formulario
de una marca. Es la sección "redes" del núcleo que pide el modelo (sección 4) y responde al pedido de
Fabricio del 2026-12-15 de un "bloque libre de enlaces" (panel por espacios, "Pedidos después del
cierre").

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto, opcional | 60 | |
| `bajada` | texto, opcional | 140 | |
| `enlaces` | lista de 1 a 10 | | cada uno: `texto` (40), `icono`, `accion` (enlace, WhatsApp o sección) y `destacado` |

**Variantes:**

- `lista` (familia `enlaces`): una columna centrada de hasta 560 px; cada enlace es una fila a lo
  ancho con ícono, texto y `arrow-up-right`, separadas por una línea de `--borde-tenue`. El destacado
  va relleno de `--acento-texto` con texto `--texto-sobre-acento`, como el botón principal
  (`BotonDeAccion`, D94 del proyecto 3). Es la forma que el público ya conoce de las páginas de enlaces.
- `columnas` (familia `enlaces`): en escritorio, dos columnas de filas compactas; en el celular, una.
  Para quien tiene muchos enlaces.

**Silueta:** no tiene fotos.

**Con poco contenido:** un enlace es una fila centrada. A lo sumo uno destacado (regla 6).

**Movimiento:** al pasar el puntero, la flecha se corre 2 px en diagonal (`transform`, 150 ms). Es
el único efecto: el usuario vuelve a esta lista muchas veces (regla de Emil).

### 8.4 `cifras`

**Para qué:** darle a una marca los números que pregunta antes de contratar (seguidores, alcance,
ciudades). Es el primer paso del "media kit" que el modelo deja para después (sección 8), sin
construir el módulo.

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto, opcional | 60 | |
| `cifras` | lista de 2 a 5 | | cada una: `valor` (12, texto libre: "12,8 mil"), `etiqueta` (60), `icono` opcional |
| `nota` | texto, opcional | 120 | por ejemplo "Datos de noviembre de 2026" |

El valor es texto y no número: el creador escribe sus números como los dice ("12,8 mil"), y así no
hay redondeos que los vuelvan "perfectos".

**Variantes:**

- `franja` (familia `cifras`): las cifras en una fila, separadas por líneas verticales finas, sin
  tarjetas. El valor en la tipografía de títulos, grande; la etiqueta debajo. En el celular, dos
  columnas.
- `destacada` (familia `cifras`): la primera cifra muy grande a la izquierda con su etiqueta; las
  demás en una lista con separadores a la derecha.

**Sin contador animado** que sube de 0 al valor. [Decidido por Axs el 2026-12-17, a confirmar por
Fabricio] Razón: es uno de los tells más reconocibles y no comunica nada (reglas anti-IA, sección 5).

**Con poco contenido:** con 2 cifras, `franja` las centra; `destacada` muestra una grande y una en
la lista.

### 8.5 `propuestas`

**Para qué:** qué le ofrece a una marca y, si quiere, cuánto cuesta. Es "propuestas o packs" del
modelo (sección 4). El pack de Sabrina sigue siendo su exclusiva.

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto | 60 | |
| `bajada` | texto, opcional | 160 | |
| `propuestas` | lista de 1 a 4 | | ver abajo |

Cada propuesta: `nombre` (50), `descripcion` (200), `incluye` (lista de hasta 6 textos de 80),
`precio` (opcional), `destacada` (a lo sumo una) y `boton` opcional.

**El precio** es un grupo común, `campoPrecio`, que también van a usar los productos del molde de
perfumerías: `monto` (entero en pesos, opcional) y `desde` (casilla). Sin monto se lee "A consultar".
Los textos "Desde" y "A consultar" no se escriben en el componente: van en `ajustes.textosDePrecios`
del sitio, que nace con la plantilla. [Propuesta] En el editor van en la pestaña «Secciones», debajo de
la lista, y solo se ven y se piden si el molde ofrece `propuestas`; el logo de la cabecera, solo en los
moldes genéricos (el sitio de Sabrina no lo dibuja). Con `admin.condition`, Payload tampoco los valida
donde no se ven. [Decidido por Axs el 2026-12-18, a confirmar por Fabricio] Razón: el panel no ofrece
lo que el sitio no muestra, y el arranque del CMS exige que todo ajuste tenga su pestaña. El formato es el de pesos argentinos sin
decimales (`Intl.NumberFormat("es-AR")`). El precio promocional llega con el molde de perfumerías y
este campo lo hereda sin cambios en esta sección.

**Variantes:**

- `destacadaYLista` (familia `ofertas`): la destacada en un panel grande sobre `--superficie`, con su
  lista de lo que incluye y su botón; las demás como filas al costado (en escritorio) o debajo (en el
  celular), con nombre, descripción corta y precio alineado a la derecha. Sin destacada, todas son
  filas. Evita las tres tarjetas iguales en fila.
- `filas` (familia `ofertas`): tabla editorial; cada propuesta es una fila con nombre y descripción a
  la izquierda, lo que incluye al medio y precio y botón a la derecha, con líneas finas entre filas.

**Con poco contenido:** una sola propuesta en `destacadaYLista` es un panel centrado de ancho medio.

### 8.6 `contenidos`

**Para qué:** mostrar sus mejores publicaciones y llevar a verlas a la red. No reproduce video: el
sitio no aloja los videos del creador, enlaza a la publicación.

| Campo | Tipo | Tope | Notas |
|---|---|---|---|
| `titulo` | texto | 60 | |
| `bajada` | texto, opcional | 140 | |
| `piezas` | lista de 2 a 8 | | cada una: `portada` (foto vertical), `titulo` (60), `red` (`instagram`, `tiktok`, `youtube`, `otra`) y `accion` (enlace) |

**Variantes:**

- `tira` (familia `tira`): fila horizontal de portadas 9:16 con el título y el ícono de la red debajo,
  como la galería en tira.
- `cuadricula` (familia `galeria`): grilla de dos filas en escritorio donde la primera pieza ocupa el
  doble; en el celular, dos columnas.

**Silueta:** `vertical` con `play`. El ícono de la red va debajo de la portada: `instagram-logo`,
`tiktok-logo`, `youtube-logo` o `link` para `otra`.

**Con poco contenido:** con 2 piezas, `cuadricula` las pone lado a lado y `tira` sin botones.

## 9. Las secciones de catálogo que ya existen

`sobreMi`, `testimonios`, `faq`, `contacto`, `marcas`, `comoTrabajo` y `proposito` entran al molde
con sus variantes del proyecto 3. Lo que cambia:

- Toda foto que dibujan pasa por `ImagenOSilueta` (sección 6).
- Se prueban con las cuatro paletas, incluida la oscura, y con la tipografía del molde. Si una se ve
  rota, se arregla la sección con tokens del catálogo, sin tocar lo que ve el público de Sabrina (las
  capturas de su sitio no pueden cambiar). Hoy la única foto de estas siete es la de «Sobre mí».
- No suman variantes en este proyecto. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]
  Razón: el plan ya suma doce variantes nuevas; las de las secciones existentes se agregan cuando un
  cliente real las pida.

## 10. La aplicación genérica

Una sola aplicación Next para todos los sitios del plan genérico, de todos los moldes. [Decidido en
el proyecto 3, D21]

- **Dónde:** `sites/genericos/`, paquete `@axs/genericos`. [Decidido por Axs el 2026-12-17, a
  confirmar por Fabricio] Razón: la carpeta `sites/<rubro>/<cliente>/` es para los a medida; esta
  sirve a todos los rubros.
- **Cómo sabe qué sitio es:** por el host. `<slug>.<DOMINIO_DE_SITIOS>` da el `slug`
  (`DOMINIO_DE_SITIOS` es una variable de entorno; en desarrollo, `localhost`, porque
  `ana.localhost` resuelve a la máquina local). Cualquier otro host da 404. Los dominios propios
  llegan con el proyecto 8 sobre la misma función, `resolverSlug(host)`. [Propuesta]
- **Solo sirve moldes genéricos.** Si el sitio que devuelve el CMS es de un molde `aMedida` (por
  ejemplo, Sabrina pedida como `sabrina.<dominio>`), responde 404: un sitio a medida no se ve con la
  biblioteca genérica.
- **Slugs reservados:** `www`, `api`, `cms`, `panel`, `admin`, `app`, `axs`, `mail`, `static`,
  `vista-previa`, `s` y `muestrario` (estos dos son rutas de la aplicación). La colección `clientas`
  rechaza esos slugs al crear o cambiar. [Propuesta]
- **El slug es una etiqueta DNS.** Como pasa a ser un subdominio, `clientas.slug` solo acepta
  minúsculas sin tildes, dígitos y guion, de 1 a 63 caracteres, sin guion al principio ni al final, con
  un mensaje para quien lo carga: `Usá solo minúsculas sin tildes, números y guiones, hasta 63
  caracteres y sin guion al principio ni al final: es la dirección del sitio.` Antes de activarlo se
  comprueba que los clientes que ya existen cumplen. [Decidido por Axs el 2026-12-18, a confirmar por
  Fabricio] Razón: un slug con mayúsculas, un punto o un guion bajo daría una dirección que no resuelve o
  que resuelve a otro sitio, y hoy el campo no valida su forma.
- **Cómo se arma:** como el sitio de Sabrina después del proyecto 3. Un `proxy.ts` (el nombre que Next
  16 le da al `middleware`) resuelve el slug del host y reescribe el pedido a una ruta interna
  `/s/<slug>/...`; una ruta pedida que ya empieza con `/s/` da 404. Dos grupos de rutas con su propio
  layout raíz (D108): el del sitio, que pide el contenido, y el de la vista previa, que no le pide nada
  al CMS. El 404 va en `global-not-found.tsx`, porque sin layout común `not-found.tsx` no alcanza (lo
  mostró D108). `robots.txt` y `sitemap.xml` son rutas dentro de `/s/<slug>/`, para que sepan el host.
  Se confirma en la documentación de Next 16.4.6 al construirla. [Propuesta]
- **Lo que dibuja:** la paleta del sitio en `<html>`, la tipografía de su molde, la bandera, la
  cabecera genérica (nombre o logo y el botón de la cabecera, sin menú: son de 3 a 6 secciones y el
  menú sería ruido; en el flujo de la página, no fija, sección 5), las secciones con `Renderizador` y
  `REGISTRO_DE_CATALOGO`, el pie genérico (nombre, descripción, redes, nota) y el botón flotante de
  WhatsApp. Metadatos, `robots` y `sitemap` por host, como hace Sabrina con su sitio. Los datos
  estructurados escapan lo que cerraría su `<script>` con la misma función que Sabrina, que pasa al
  paquete (`jsonParaUnScript`, D109 del proyecto 3).
- **El contrato dice el molde** (`ajustes.molde`, sección 17), y con eso elige la tipografía.
- **Caché:** `obtenerSitio` con `revalidate: 60`, como hoy, una entrada por slug.
- **El límite de pedidos del CMS es por dirección IP** (60 por minuto; lo anota el menor de la línea
  76 del cierre del proyecto 3): toda la aplicación genérica es una sola IP para el CMS, así que todos los sitios
  genéricos comparten ese cupo. Con la caché de 60 segundos y pocos sitios no se nota; con decenas, sí.
  No se arregla en este proyecto: va con el cupo por ruta del proyecto 5, y se anota como riesgo
  (sección 19). [Decidido por Axs el 2026-12-18, a confirmar por Fabricio] Razón: este proyecto no
  publica sitios reales, y cambiar el límite toca el endpoint público de todos.
- **El 404** es una página neutra con una sola frase, "No encontramos este sitio.", escrita en la
  aplicación: no hay sitio del cual leer un texto. Vive, con los textos de la página de la vista previa
  que venció, en `lib/textosDeLaAplicacion.ts`, como hace Sabrina con los suyos
  (`lib/textosDeLaVistaPrevia.ts`): ningún `.tsx` escribe un texto, sin excepciones. La reemplaza la
  página de "sitio no disponible" del proyecto 5. [Decidido por Axs el 2026-12-17, a confirmar por
  Fabricio; precisado el 2026-12-18] Razón: sin sitio no hay CMS que consultar, y la página de Next
  viene en inglés.
- **La imagen de Docker** copia `packages/cms-client` y `packages/secciones`, con el test del
  `Dockerfile` que sumó el proyecto 3 (D107): el CI no la construye.
- **La dirección de cada sitio:** el CMS arma `urlDelSitio` con el dominio propio del cliente si lo
  tiene y, si no, con `https://<slug>.<DOMINIO_DE_SITIOS>` para los moldes genéricos (sección 17). El
  CMS lee `DOMINIO_DE_SITIOS` también, y solo acepta un nombre de host (sin protocolo).
- **Sin "Hecho con Axs" en el pie** por ahora. [Decidido por Axs el 2026-12-17, a confirmar por
  Fabricio] Razón: es una decisión de marketing que va con la vidriera (proyecto 7), y sumarla
  después es un parámetro y una línea.

## 11. Vista previa en la aplicación genérica

Las dos del proyecto 3, la de una pestaña y la vista al costado del editor, con una diferencia: el
sitio sale del host y no de una constante. Las dos hacen falta: el editor abre la vista al costado
por defecto (D97 del proyecto 3), y sin ella el marco de un sitio genérico daría 404.

- **De dónde sale la dirección.** `admin.preview` no lleva token: apunta a
  `/api/sitios/<slug>/abrir-vista-previa` del CMS, que mira la sesión, firma un token de 10 minutos al
  hacer clic y redirige a `<base>/vista-previa?token=<token>` (D90). La vista al costado
  (`livePreview.url`) lleva un token de 120 minutos a `<base>/vista-previa/en-vivo?token=<token>` (D91).
  Para un molde genérico, la base es `URL_BASE_DE_VISTA_PREVIA_GENERICOS` con el marcador `{slug}` (en
  desarrollo, `http://{slug}.localhost:3102`) y, si no está, la dirección del sitio
  (`https://<slug>.<DOMINIO_DE_SITIOS>`). `URL_BASE_DE_VISTA_PREVIA` sigue siendo de los sitios a
  medida: una sola variable para los dos mandaría la vista previa de Sabrina a la aplicación genérica.
  El `{slug}` se reemplaza antes de validar la dirección, y para `http://` valen `localhost`,
  `127.0.0.1` y sus subdominios (`ana.localhost`). [Propuesta]
- **En una pestaña.** La ruta `/vista-previa` de la aplicación resuelve el slug del host y le pregunta
  al CMS con el token; solo si responde enciende el modo borrador, guarda la cookie y redirige a `/`.
  El CMS ya rechaza un token de otro sitio (proyecto 3): un token de `ana` usado en `beto.<dominio>`
  da 401, la aplicación no enciende nada y lleva a `/vista-previa/no-disponible` de `beto`, que
  explica que la vista previa venció o no se pudo abrir: no muestra el borrador de nadie ni lo
  publicado en silencio (D90). Toda redirección va a una dirección pública, nunca a `/s/...`.
- **Al costado del editor.** `/vista-previa/en-vivo` y `/vista-previa/en-vivo/contenido`, como en
  Sabrina: solo la puede enmarcar el panel (`frame-ancestors` con `URL_DEL_PANEL`, puesto por el
  proxy), escucha solo los mensajes de ese origen, y el contenido lo arma el CMS con el slug del host.
  `origenDelPanel` (la validación de `URL_DEL_PANEL`) pasa de Sabrina al paquete para no copiarla, por
  una entrada propia (`@axs/secciones/panel`) que el proxy importa sin traer la vista en vivo. El resto
  de las piezas de la vista previa (las rutas, `lib/vistaPrevia.ts`, `lib/vistaEnVivo.ts`) se copia de
  Sabrina a sabiendas, con sus tests: dependen de las rutas de cada sitio. [Propuesta]
  El contenedor del borrador lleva la paleta, las fuentes del molde y el estilo de animación del
  borrador, con su propio scroll suave (D108).
- La cookie es del host (sin `Domain`), así un subdominio no ve la de otro.
- Las páginas de la vista previa tienen su propio layout raíz, que no le pide nada al CMS (D108).
- Arriba, `AvisosDeVistaPrevia` lista lo que impediría publicar, ahora también los lugares, las
  fotos faltantes y los textos de ejemplo. La cabecera genérica no es fija: la franja no necesita el
  relleno de arriba que la de Sabrina sí (su menor M2).

## 12. Sabrina suma secciones del catálogo de su rubro

El plan a medida "puede sumar secciones del catálogo de su rubro, que ya vienen con sus variantes y
se adaptan a las paletas de su sitio" (modelo, 2.2). [Decidido]

- `MOLDE_SABRINA` suma `galeria`, `contenidos`, `cifras` y `enlaces` con todas sus variantes.
  [Decidido por Axs el 2026-12-17, a confirmar por Fabricio] Razón: son las que le agregan algo a su
  sitio; `portada` y `propuestas` no, porque ya tiene su portada y su pack.
- Su sitio publicado no cambia: no se agregan a su lista de secciones, solo quedan disponibles. Las
  capturas del proyecto 3 lo comprueban.
- Cada una se prueba con `sabrinaRosa` y `sabrinaAlternativa` («Rosa» y «Frambuesa») y con la
  tipografía de Sabrina. Si una no se ve bien con su diseño, no se suma y se anota por qué. Como las
  secciones nuevas solo usan tokens del catálogo y las paletas de Sabrina los tienen todos, no hace
  falta ningún valor nuevo en ellas.

## 13. El sitio de muestra

Un sitio de marca personal cargado por la carga inicial, para las capturas y como base de la
vidriera (proyecto 7): **Rocío Villalba**, creadora de contenido de viajes por el interior de
Formosa (Bañado La Estrella, Laguna Oca, la Herradura). Marca: "Rocío por el Norte". [Decidido por
Axs el 2026-12-17, a confirmar por Fabricio] Razón: un rubro con fotos de paisaje se luce en todas
las secciones y es local.

- Sus textos se escriben a mano (no son la plantilla), con las reglas anti-IA.
- **Fotos:** para las capturas se usan fotos generadas por la propia carga (degradés sólidos en tonos
  de la paleta, sin personas), que sirven para medir el diseño y nunca se publican. Las fotos reales
  de la demo las consigue el proyecto 7. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]
  Razón: una foto de stock de una persona real presentada como una creadora inventada es engañosa;
  y este proyecto no publica la demo.
- La carga crea también un sitio "en blanco" del molde (solo la plantilla, en borrador), para capturar
  la vista previa con siluetas tal como la verá el alta.
- El sitio de muestra muestra todas sus secciones, más de los 5 lugares del plan: la carga le pone a
  su cliente los lugares adicionales que hacen falta (las visibles menos 5). [Decidido por Axs el
  2026-12-18, a confirmar por Fabricio] Razón: las capturas de cada sección salen del muestrario y no
  dependen de esto, pero el sitio entero tiene que poder publicarse para las capturas de punta a punta;
  para la vidriera (proyecto 7) habrá que elegir cuáles muestra sin pasarse de los lugares del plan.
- La carga inicial es idempotente como la de Sabrina: repetirla vuelve el sitio de muestra al
  contenido de referencia. Con `NODE_ENV=production` se niega salvo con `-- --forzar` (D112).

## 14. Reglas nuevas y extendidas

Todas en el servidor, también por la API, con su test (proyecto 3, sección 6).

| Regla | Cuándo | Mensaje |
|---|---|---|
| Lugares | al publicar | `Tu plan incluye <n> lugares y el sitio muestra <m> secciones. Ocultá <m - n> para publicar.` |
| Foto faltante | al publicar | `Falta la foto en «<etiqueta>».` |
| Texto de ejemplo | al publicar | `«<etiqueta de la sección o nombre de la parte del editor>» todavía tiene el texto de ejemplo en «<campo>».` |
| Listas con mínimo (extiende la regla 10) | al publicar | `Esta lista necesita al menos <n> elementos.` (con `n = 1`, el mensaje de hoy) |
| Un destacado por lista (extiende la regla 6) | al publicar | `Solo una propuesta puede ir destacada.` / `Solo un enlace puede ir destacado.` |
| Slug reservado | en cada guardado de `clientas` | `Ese nombre está reservado. Elegí otro.` |
| Slug como etiqueta DNS | en cada guardado de `clientas` | `Usá solo minúsculas sin tildes, números y guiones, hasta 63 caracteres y sin guion al principio ni al final: es la dirección del sitio.` |
| Lugares adicionales | en cada guardado de `clientas` | acceso de campo: solo `clientas.editar`; `Tiene que ser un número entero, desde 0.` |
| Molde bien armado (extiende `armarMolde`) | al cargar el código | `Molde «<clave>»: ...` (el plan lista cada uno) |

`lugaresPorMolde` en el global `parametros` usa la validación de Payload (`min`, `max`, entero) con
mensajes propios en español, como `horasDeClaveProvisoria`.

Las listas con mínimo siguen en `LISTAS_CON_MINIMO`, que pasa a decir el campo y su mínimo; la foto
faltante mira los campos de foto obligatorios de las secciones visibles de catálogo (las exclusivas
siguen con lo que pide Payload). Las reglas nuevas también alimentan los avisos de la vista previa.

## 15. Parámetros

- `lugaresPorMolde.marcaPersonal`, nace en 5, de 3 a 13. Lo edita quien tiene `parametros.editar`.
- Nada más. Las paletas siguen en código (decisión del proyecto 3, D42).

## 16. Permisos

Ninguno nuevo. Crear el sitio sigue pidiendo `clientas.crear`; cambiar `lugaresAdicionales`,
`clientas.editar`; editar y publicar, `sitio.editar` y `sitio.publicar`; el parámetro,
`parametros.editar`.

## 17. Dependencias del proyecto 3

Lo que este proyecto usa y lo que le extiende. No le rediseña nada.

Comprobado contra el código de `e0a53ed` el 2026-12-18; el plan (`tareas.md`, «Lo que dejó el
proyecto 3») dice dónde vive cada nombre.

**Usa por nombre, sin cambios:** `TIPOS_DE_CATALOGO`, `VARIANTES`, `FAMILIAS`, `ICONOS`,
`ETIQUETAS_DE_TIPO`, `anclaDe`, `MOLDES`, `CLAVES_DE_MOLDE`; los bloques y sus campos comunes
(`bloqueDe`, `campoVariante`, `campoVisible`, `campoIcono`, `campoImagen`, `campoEnlace`, `campoAccion`,
`campoBoton`, `campoTexto`); `incumplimientosDeCadaGuardado`, `recorrerCampos`; la colección `Sitios`
con su acceso, sus versiones, su editor en pestañas y su restauración propia (D97);
`armarContenidoDeSitio`, `ContextoDeArmado`, `aMedioDto`, `aMedioOpcional` y el endpoint
`GET /api/sitios/<slug>/contenido`; `obtenerSitio` y `armarVistaEnVivo`; `TOKENS_DE_PALETA`,
`armarPaleta`, `variablesDePaleta`; `TOKENS_QUE_PONE_EL_SITIO`; `Registro`, `combinarRegistros`,
`Renderizador`, `REGISTRO_DE_CATALOGO`; `ProveedorDeMovimiento`, `useSeMueve`, `Reveal`, `Icono`,
`Bandera`, `BotonDeAccion`, `enlaceDeAccion`, `atributosDeAccion`, `AvisosDeVistaPrevia`, `VistaEnVivo`;
el token de vista previa, `abrir-vista-previa`, `admin.preview` y `livePreview.url`; `banderaVigente`;
la guardia de archivos en uso (busca por la configuración, así que cubre los bloques nuevos sin
cambios); las guardias de los tests (`@axs/secciones/guardias`); el procedimiento de capturas
(`capturar.mjs` y `compararCapturas.mjs --veredicto`, D80 y D82).

**Lo que el proyecto 3 dejó para antes de este molde** (su `## Cierre`, «Lo diferido», y la revisión
final): separar los tokens del catálogo de los de cada molde (sección 5), endurecer `armarMolde`
(sección 3), ampliar el detector de colores escritos y que nada de producción importe las guardias de
los tests. Va primero, en la tarea 0 del plan.

**Extiende (cada extensión con su test en este proyecto):**

1. **`Molde.plan`** (`"generico" | "aMedida"`). `MOLDE_SABRINA` pasa a `aMedida`. `armarMolde` falla
   si un molde genérico lista un tipo exclusivo (uno que no es de `TIPOS_DE_CATALOGO`).
2. **`ajustes.molde`** en el contrato, y **`cabecera.logo`** (foto opcional) y
   **`textosDePrecios`** en los ajustes y en el contrato. Sabrina no los usa ni los ve en su editor.
3. **Fotos de las secciones de catálogo con nulo** en el contrato (`MedioSchema.nullable()`), que
   solo arma la vista previa (sección 6), con la regla de publicación "foto faltante" y un test de que
   el endpoint público nunca devuelve una foto nula en una sección de catálogo. Las exclusivas de
   Sabrina no cambian.
4. **Regla 10 con mínimo por lista** y **regla 6 con dos listas más.**
5. **`incumplimientosDePublicacion` y `avisosDeVistaPrevia` con un contexto** (lugares, plantilla y
   generación), que arma el CMS antes de llamarlas.
6. **`urlDelSitio` para moldes genéricos** sin dominio propio, y la base de la vista previa de los
   genéricos con el marcador `{slug}` en su propia variable (sección 11).
7. **Dos funciones del sitio de Sabrina pasan al paquete** sin cambiar lo que hacen: el escape de los
   datos estructurados y `origenDelPanel`.

**Agrega claves al catálogo:** los 6 tipos y sus 12 variantes; las familias `tira`, `enlaces`,
`cifras` y `ofertas`; las paletas `lapacho`, `banado`, `laguna` y `noche`; el molde `marcaPersonal`;
los íconos que el cliente elige en las secciones nuevas y todavía no están: `calendar-blank`,
`chart-line-up`, `eye`, `play` y `shopping-bag` (`instagram-logo`, `tiktok-logo`, `youtube-logo`,
`spotify-logo`, `facebook-logo`, `link`, `storefront`, `microphone`, `camera`, `map-pin` y
`envelope-simple` ya están). Cada ícono nuevo lleva su nombre en castellano en el panel. Postgres no
deja usar un valor nuevo de un tipo enumerado en la misma transacción que lo agrega: los valores
nuevos entran en una migración y se usan en la siguiente (restricciones globales del plan del
proyecto 3).

## 18. Tests

- **Contrato y catálogo:** el molde pasa `armarMolde`; cada tipo y variante del molde tiene esquema
  y componente; la plantilla cumple el contrato y no tiene em-dash; un molde genérico con una
  exclusiva falla.
- **CMS:** cada regla de la sección 14, publicando por REST y viendo que un borrador sí se guarda; el
  hook que llena la plantilla; el parámetro con sus topes; `lugaresAdicionales` solo para Axs; los
  slugs reservados; el endpoint público nunca con foto nula.
- **Paquete:** cada sección nueva con cada paleta del molde, con poco y con mucho contenido, con
  silueta (render con `react-dom/server`); ningún color escrito; ninguna fuente nombrada; solo tokens
  del catálogo; contraste AA de cada paleta.
- **Aplicación genérica:** `resolverSlug` (host válido, otro dominio, slug reservado, mayúsculas,
  puerto); el proxy (rutas con `/s/`, host sin slug, muestrario); un molde `aMedida` da 404; la vista
  previa con token de otro sitio no enciende nada y lleva a la página de la vista previa que no está;
  la vista al costado solo la enmarca el panel; ningún texto escrito en los `.tsx`; el `Dockerfile`.
- **Capturas:** la tanda de la sección 13, y las de Sabrina con el veredicto «Pasa» de
  `compararCapturas.mjs` (D80).

## 19. Riesgos

De más a menos dañino, con lo que lo detecta.

1. **Un sitio genérico muestra el contenido o el borrador de otro.** Detecta: tests de
   `resolverSlug` y del proxy, el test de token de otro sitio en la aplicación, el de la vista al
   costado que toma el slug del host, y la caché por slug.
2. **Sale al público contenido de ejemplo.** Detecta: tests de la regla por campo y por elemento de
   lista, y romperla a propósito.
3. **Una combinación permitida se ve rota** (sobre todo con la paleta oscura). Detecta: la tanda de
   capturas de cada sección con cada paleta y el test de contraste.
4. **Cambia un píxel de Sabrina.** Detecta: la comparación de capturas del proyecto 3.
5. **El enumerado de la base no acepta un valor nuevo.** Detecta: aplicar, revertir y volver a
   aplicar cada migración sobre una base `axs_verif_*`.
6. **Muchos sitios genéricos agotan el cupo de pedidos del CMS** (60 por minuto por IP, y la
   aplicación es una sola IP). No lo detecta nada todavía: con los sitios de muestra no pasa. Se
   resuelve con el cupo por ruta del proyecto 5 (sección 10).

## 20. Enfoques considerados

- **Contar lugares por secciones visibles** (elegido) frente a **contar todas las cargadas**: con la
  segunda, el cliente tendría que borrar una sección (y perder su contenido) para probar otra.
- **Silueta en la biblioteca, con nulo en el contrato** (elegido) frente a **fotos de relleno reales
  en la plantilla**: las de relleno podrían publicarse sin que nadie lo note, y son fotos de otra
  persona en el sitio del cliente.
- **Tokens del catálogo aparte** (elegido) frente a **que cada paleta genérica escriba los 40 de la
  base** (unos veinte inventados que no se ven, y cada molde nuevo los vuelve a inventar) y frente a
  **sacar de `TOKENS_DE_PALETA` los de Sabrina** (cambiaría el orden de las variables de su página y
  sus tests byte a byte).
- **Plantilla en código** (elegido) frente a **plantilla como un sitio "molde" en la base**: en la
  base, la plantilla se podría editar desde el panel, pero un cambio rompería los tests y la regla
  de "nada de ejemplo" compara contra algo que cambia.
- **Una aplicación por molde genérico** (descartado): repite la misma aplicación por cada rubro; el
  proyecto 3 ya eligió una sola.

## 21. Fuera de alcance

El formulario de alta y su elección de paleta por colores (proyecto 6); comprar lugares (proyecto 5);
DNS, subdominios reales y dominios propios (proyecto 8); el contador de lugares en el editor (el
editor en pestañas ya existe, sección 4); `expresiva`; precios promocionales (molde de perfumerías);
el módulo de tarifas y media kit; fotos reales de la demo (proyecto 7); el cupo de pedidos del CMS por
ruta y un sitio de un cliente dado de baja que se sigue sirviendo (proyecto 5, D71 del proyecto 3); la
accesibilidad de la paleta Rosa de Sabrina (D95, un cambio aparte).

## 22. Qué queda para quien lo construya

- Los valores finales de las cuatro paletas dentro de su dirección (la de `lapacho` arranca con una
  base de partida), los radios del molde, y la pareja tipográfica si con capturas se ve mejor otra, con
  Fabricio aprobando las capturas antes de fusionar.
- Los arreglos de la grilla `mosaico` para 3, 4 y 5 o más fotos.
- La plantilla completa, campo por campo, con su clase (`aReemplazar` o `aceptable`).
- Si `next/font/google` sirve las dos familias con los pesos y la itálica que hacen falta, y la forma
  de las rutas de la aplicación (sección 10): se confirman en la documentación de Next 16.4.6.
