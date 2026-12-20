# Sitio de Axs

**Tipo:** feat
**Estado:** diseño y plan escritos (2026-12-20) y corregidos con la revisión del diseño del mismo día (D32 a D47), sin
implementar
**Nivel de ceremonia:** Completo
**Estructural:** true (suma un molde a medida con ocho secciones exclusivas, dos paletas, un cliente en la carga
inicial, un dato nuevo en el armado del contenido, tres reglas de cada guardado y tres de publicación, y llena con
páginas la aplicación `sites/axs/` que crea el proyecto 6)
**Rama:** la misma `feat/molde-marca-personal`, en una sola línea de commits, después de los proyectos 4, 4b, 5 y 6
(`tareas.md`, «Orden con los otros proyectos»)
**Áreas afectadas:** `packages/cms-client/src/catalogo/` (molde `axs`, sus claves y esquemas, su plantilla),
`packages/cms-client/src/contrato.ts`, `packages/secciones/src/paletas/` (las dos paletas) y `src/basicos/Precio.tsx`
(exporta el formato de pesos), `apps/cms/src/secciones/` (bloques, mapeadores, reglas, contexto del armado),
`apps/cms/src/seed/` (el cliente `sitio-de-axs`), `apps/cms/src/migrations/`, `apps/cms/tests/`, `sites/axs/` (las
páginas de la vidriera, sin tocar `/alta`), `docs/arquitectura/overview.md`

**Autoridad:** Fabricio delegó las decisiones de producto el 2026-12-20 («Tienes libertad de desicion, luego corregimos si
es necesario»). Cada decisión tomada así lleva la marca **[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]**,
con su razón y lo que cuesta si está mal (`decisiones.md`).

---

## Qué

El proyecto 7 de `docs/modelo-de-negocio.md` (sección 9): «Vidriera con planes y embudo». El modelo lo describe en la
sección 6.1: el sitio propio de Axs «presenta los servicios, muestra los planes con sus precios, usa técnicas de
marketing (embudo) y permite contratar ahí mismo», y «se construye con la misma biblioteca de secciones: es vidriera y
prueba del sistema».

- **Las páginas de la vidriera** en `sites/axs/`: el inicio, planes y precios, una página por rubro con sus ejemplos, el
  plan a medida con las secciones de lujo, contacto, privacidad y arrepentimiento (las condiciones de contratación son
  las del alta, `/alta/condiciones`, del proyecto 6). Todo botón de contratar lleva a `/alta?plan=…&rubro=…`, armado con
  `direccionDelAlta()` del proyecto 6.
- **El contenido vive en el CMS**, como el de cualquier sitio: Axs es un cliente más (`sitio-de-axs`) con un molde a
  medida (`axs`) y lo edita desde su panel, con borrador, vista previa y publicación.
- **Los precios nunca se escriben:** llegan de `obtenerPrecios()` (proyecto 5). Si no llegan, la página no muestra
  ningún monto.
- **Los ejemplos son reales:** capturas de los sitios de muestra (Rocío Villalba, Perfumería Acosta) y de la demo a
  medida (Casa Benítez), cada una con su aclaración de que es inventada.
- **El botón de arrepentimiento sin sesión** (Resolución 424/2020): el formulario de `/legales/arrepentimiento` que
  llama `pedirArrepentimiento` del proyecto 5 y se dibuja aunque el CMS no entregue el contenido de la vidriera (D32).
- **Sin rastreadores.** Ningún servicio de terceros carga en la página.

## Por qué

Es el embudo por el que llega una clienta sola (modelo, sección 6.2: «La clienta sola»). Sin él, el alta del proyecto 6
no tiene puerta de entrada y el plan genérico no se puede vender sin trabajo manual. Y es la prueba pública de que la
biblioteca de secciones sirve para algo más que los sitios de las clientas.

## Alcance

**Entra:** el molde `axs` con sus claves, esquemas, bloques, mapeadores, reglas y plantilla; las dos paletas; el dato de
lugares por rubro en el armado; el cliente `sitio-de-axs` en la carga inicial, con cortesía; las capturas de los
ejemplos; las páginas y lo que llena la cabecera y el pie de la vidriera; el formulario de arrepentimiento; metadatos, Open Graph, mapa del sitio, `robots` y datos
estructurados; la vista previa del panel para la vidriera; las mediciones de rendimiento y accesibilidad; tests y
documentos.

**No entra:** el alta (`/alta`, su formulario, su vista previa, el pago y los accesos: proyecto 6), el formulario breve
del plan a medida (proyecto 6, modelo 6.3), el dominio de Axs y el despliegue (proyecto 8), la redacción final de los
textos legales (la revisa un abogado), medir visitas (decisión D13), un blog, testimonios inventados, la tienda.

## Lo que se espera del proyecto 6

El 6 crea la aplicación y su base; este proyecto la llena. Detalle en `diseño.md`, sección 2, y en `tareas.md`,
«Lo que este plan supone del proyecto 6». Este diseño se alineó el 2026-12-20 con el borrador del 6 que estaba en
`docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/` (D31). Lo esencial:

1. `sites/axs/` (paquete `@axs/sitio-axs`, puerto 3106) con `lang="es-AR"`, Bricolage Grotesque como `--fuente-titulos`
   y `--fuente-texto`, y `PALETA_DE_AXS` (azul cobalto sobre gris frío) con los tokens del catálogo.
2. **Un layout raíz por grupo** (D61 del 6, pedido por este proyecto en D34): el `(marco)` del 6 con `/alta/**` y la
   página de arrepentimiento del 7; el 7 hace sus layouts raíz `(vidriera)` y `(vista-previa)`; el 404 en
   `global-not-found.tsx`.
3. `CabeceraDeAxs` y `PieDeAxs` con un hueco para la navegación y los enlaces del 7, y los dos con el enlace fijo al
   botón de arrepentimiento (D56 y D61 del 6); el pie, también el de `/alta/condiciones`. El 7 no los repite. Y
   `lib/textos.ts` con el test de que ningún `.tsx` escribe texto.
4. `direccionDelAlta({ plan?, rubro?, periodicidad?, cupon? })` (cupón de 6 a 20 caracteres, D59 del 6) y
   `obtenerOpcionesDelAlta()` (los rubros abiertos y `altaSolaAbierta`) desde `@axs/cms-client`; `/alta` acepta el rubro
   solo con el plan genérico.
5. `/alta/condiciones` con las condiciones de contratación (parámetro del 6) y `/alta/**` con `noindex` y
   `frame-ancestors 'none'` (D59 del 6).
6. Del proyecto 5: `pedirArrepentimiento` con CORS para el origen de `URL_DEL_SITIO_DE_AXS` y `RUTA_DEL_ARREPENTIMIENTO`
   (su D64, pedido por este proyecto en D32).

Si el 6 terminado difiere de ese borrador, vale el 6: la tarea 1 lo compara y anota cada diferencia.

## Documentos

- `diseño.md`: el diseño.
- `decisiones.md`: D1 a D53 (D32 a D53, de las dos lecturas de la revisión del diseño del 2026-12-20).
- `tareas.md`: el plan de implementación, 17 tareas en tres fases (la 12b es el formulario de arrepentimiento). De 17 a
  25,5 horas; unas 24 realistas.

## Parámetros

Ninguno nuevo (D25). Usa los de otros proyectos: los precios, el descuento anual y las cuotas de `listas-de-precios`
(proyecto 5) y `lugaresPorMolde` (proyecto 4). El plazo de entrega del plan a medida es un texto del CMS mientras ninguna
conducta del sistema dependa de él.

## Riesgos

- **Un precio distinto del que se cobra:** la vidriera y el alta leen la misma lista; la vidriera la guarda 5 minutos.
  Un test busca montos escritos en el código del sitio.
- **Un ejemplo que parece un negocio real:** cada ejemplo inventado lleva su aclaración, y una regla no deja publicar
  sin ella. Sabrina aparece solo con su permiso escrito.
- **Textos legales sin revisar al público:** nacen como texto de ejemplo y la regla de siempre no deja publicar hasta
  reemplazarlos.
- **Lo compartido:** el dato de lugares toca el armado del contenido de todo sitio (tres llamadores). Se cubre con el
  test de contenido publicado de los sitios de hoy, igual antes y después.
- **Peso de la página:** capturas grandes y un video. Presupuestos medidos con los scripts del repo (sección 17 del
  diseño): el JavaScript, como la base del 6 más 15 KB (D41).
- **El botón de arrepentimiento:** sin él no se vende nada (D55 del 5). Vive fuera del layout que lee el CMS y sus
  textos están en el código; un test lo dibuja con el CMS caído.

## Para Fabricio

Las cinco decisiones que más conviene que mires (todas en `decisiones.md`):

1. **D16:** la dirección de diseño, «el muestrario»: el producto a la vista, con la portada como un abanico quieto de
   capturas reales de dos sitios de muestra en varias paletas (D36). Usa la paleta y la tipografía que fijó el 6 (azul cobalto sobre gris frío,
   Bricolage Grotesque); queda como alternativa un amarillo de señal con tinta y Archivo, una grotesca argentina.
2. **D5 y D18:** las páginas (inicio, planes, una por rubro, a medida, contacto, legales) y las preguntas frecuentes en
   la página de planes, no en el inicio.
3. **D11:** el lujo se muestra con una grabación de Casa Benítez que se reproduce al tocarla, y la sección nace oculta
   hasta que pase la prueba del material del 4b.
4. **D13:** sin medición de visitas en el lanzamiento; la conversión se mira en las altas.
5. **D33 y D32:** el enlace al botón de arrepentimiento en la cabecera (la primera pantalla) y en el pie de todas las
   páginas, y el formulario sin sesión de `/legales/arrepentimiento`. El abogado confirma la ubicación y que la
   confirmación por correo del 5 cumpla la norma.

Las otras cuatro que se decidieron sin Fabricio con la revisión: D35 (la paleta la elige Axs en el panel; el alta sigue
clara), D36 (la portada quieta), D37 (con el alta sola cerrada, los botones dicen «Escribinos y lo armamos») y D38 (el
cierre sobre la superficie, sin secciones pintadas con el acento).
