# Sitio de Axs

**Tipo:** feat
**Estado:** diseño y plan escritos (2026-12-20), sin implementar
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
  plan a medida con las secciones de lujo, contacto y tres páginas legales. Todo botón de contratar lleva a
  `/alta?plan=…&rubro=…`, el alta del proyecto 6.
- **El contenido vive en el CMS**, como el de cualquier sitio: Axs es un cliente más (`sitio-de-axs`) con un molde a
  medida (`axs`) y lo edita desde su panel, con borrador, vista previa y publicación.
- **Los precios nunca se escriben:** llegan de `obtenerPrecios()` (proyecto 5). Si no llegan, la página no muestra
  ningún monto.
- **Los ejemplos son reales:** capturas de los sitios de muestra (Rocío Villalba, Perfumería Acosta) y de la demo a
  medida (Casa Benítez), cada una con su aclaración de que es inventada.
- **Sin rastreadores.** Ningún servicio de terceros carga en la página.

## Por qué

Es el embudo por el que llega una clienta sola (modelo, sección 6.2: «La clienta sola»). Sin él, el alta del proyecto 6
no tiene puerta de entrada y el plan genérico no se puede vender sin trabajo manual. Y es la prueba pública de que la
biblioteca de secciones sirve para algo más que los sitios de las clientas.

## Alcance

**Entra:** el molde `axs` con sus claves, esquemas, bloques, mapeadores, reglas y plantilla; las dos paletas; el dato de
lugares por rubro en el armado; el cliente `sitio-de-axs` en la carga inicial, con cortesía; las capturas de los
ejemplos; las páginas, la cabecera y el pie de la vidriera; metadatos, Open Graph, mapa del sitio, `robots` y datos
estructurados; la vista previa del panel para la vidriera; las mediciones de rendimiento y accesibilidad; tests y
documentos.

**No entra:** el alta (`/alta`, su formulario, su vista previa, el pago y los accesos: proyecto 6), el formulario breve
del plan a medida (proyecto 6, modelo 6.3), el dominio de Axs y el despliegue (proyecto 8), la redacción final de los
textos legales (la revisa un abogado), medir visitas (decisión D13), un blog, testimonios inventados, la tienda.

## Lo que se espera del proyecto 6

El 6 crea la aplicación y su base; este proyecto la llena. Detalle en `diseño.md`, sección 2, y en `tareas.md`,
«Lo que este plan supone del proyecto 6». Lo esencial:

1. `sites/axs/` con Next App Router, TypeScript estricto y Tailwind, `lang="es-AR"`, las fuentes con `next/font`
   expuestas como `--fuente-titulos` y `--fuente-texto`, y los tokens de paleta con los nombres de `TOKENS_DEL_CATALOGO`.
2. Una cabecera y un pie mínimos que reciben sus textos y enlaces por propiedades (no los escriben).
3. `/alta` que lee `plan` (de `CLAVES_DE_PLAN`) y `rubro` (de `CLAVES_DE_MOLDE_GENERICO`), acepta que falte `rubro` e
   ignora parámetros que no conoce.
4. Si el 6 publica qué rubros acepta el alta, la vidriera solo ofrece esos (D21).

Lo que el 6 ya haya fijado (fuentes, valores de la paleta, nombre del paquete, puerto) vale: este plan lo usa y anota la
diferencia en `decisiones.md`.

## Documentos

- `diseño.md`: el diseño.
- `decisiones.md`: D1 a D30.
- `tareas.md`: el plan de implementación, 16 tareas en tres fases. De 16 a 24 horas; unas 22 realistas.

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
  diseño).

## Para Fabricio

Las cinco decisiones que más conviene que mires (todas en `decisiones.md`):

1. **D16:** la dirección de diseño, «el muestrario»: el producto a la vista como un abanico de capturas reales, un
   amarillo de señal con tinta sobre gris frío, y una sola familia tipográfica argentina (Archivo) en dos anchos.
2. **D5 y D18:** las páginas (inicio, planes, una por rubro, a medida, contacto, legales) y las preguntas frecuentes en
   la página de planes, no en el inicio.
3. **D11:** el lujo se muestra con una grabación de Casa Benítez que se reproduce al tocarla, y la sección nace oculta
   hasta que pase la prueba del material del 4b.
4. **D13:** sin medición de visitas en el lanzamiento; la conversión se mira en las altas.
5. **D14:** tres páginas legales que no se pueden publicar sin la revisión de un abogado, y el enlace de arrepentimiento
   en el pie de todas las páginas. Falta confirmar si la ley pide poder arrepentirse sin entrar al panel.
