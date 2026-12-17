# Molde de marca personal

**Tipo:** feat
**Estado:** diseño y plan escritos, sin implementar (2026-12-17)
**Nivel de ceremonia:** Completo
**Estructural:** true (suma la aplicación de sitios genéricos, un molde nuevo, seis secciones de
catálogo, un parámetro y dos reglas de publicación)
**Rama:** todavía no creada. Sale de `develop` cuando cierre la biblioteca de secciones (proyecto 3),
porque se apoya en todo lo que ese proyecto construye.
**Áreas afectadas:** `packages/cms-client/src/catalogo/` (molde `marcaPersonal`, claves y contrato de
las secciones nuevas), `packages/secciones/` (secciones nuevas, silueta, paletas, cabecera y pie
genéricos), `apps/cms/src/secciones/` (bloques y reglas), `apps/cms/src/globals/Parametros.ts`,
`apps/cms/src/collections/Clientas.ts`, `apps/cms/src/seed/`, `apps/cms/src/migrations/`,
`apps/cms/tests/`, `sites/genericos/` (nueva), `sites/influencers/sabrina/` (solo el molde y capturas),
`docs/arquitectura/overview.md`, `docs/anti-ia-principios.md`

**Autoridad:** Fabricio delegó las decisiones de producto de este proyecto el 2026-12-17 ("Tienes
libertad de desicion, luego corregimos si es necesario, avanza tambien con la 4 y 4b."). Cada
decisión tomada así lleva la marca `[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]` en
`diseño.md` y en `decisiones.md`. Las que más conviene que mire están en
`.superpowers/sdd/preguntas-4-y-4b.md`.

---

## Qué

El primer molde del plan genérico, para influencers y creadores de contenido. Es el proyecto 4 de
`docs/modelo-de-negocio.md` (sección 9): "Catálogo de secciones del rubro, siluetas, límite de
lugares."

- **El molde `marcaPersonal`**, declarado en código sobre la biblioteca del proyecto 3: 13 tipos de
  sección (los 7 de catálogo que ya existen y 6 nuevos), 4 paletas, una pareja tipográfica y los
  estilos de animación.
- **Seis secciones nuevas de catálogo,** cada una con dos variantes que se ven bien con todas las
  paletas del molde: portada, galería, enlaces, cifras, propuestas y contenidos.
- **Lugares:** el cliente llena una cantidad de lugares en la página (5 al empezar, un parámetro
  editable desde el panel de Axs). Al publicar, el sitio no puede mostrar más secciones que sus
  lugares.
- **Siluetas:** una foto que falta se dibuja como una silueta con la forma de la foto. Solo se ve en
  la vista previa: un sitio no se publica con fotos faltantes ni con textos de ejemplo.
- **Contenido de ejemplo del molde:** al crear un sitio de marca personal, nace con textos de
  ejemplo ya escritos, el nombre del cliente y su marca. Es lo que el alta (proyecto 6) va a mostrar
  en la vista previa.
- **La aplicación de sitios genéricos** (`sites/genericos/`): una sola aplicación que resuelve el
  sitio por el subdominio y lo dibuja con la biblioteca. El proyecto 3 dejó esta pieza para acá (D21
  de su expediente).
- **Sabrina suma secciones del catálogo de su rubro,** como permite el plan a medida (modelo de
  negocio, sección 2.2), sin cambiar lo que hoy ve su público.

## Por qué

- Es el primer plan que se vende sin trabajo de diseño por cliente: el molde y su catálogo son el
  producto. Sin él no hay plan genérico, ni alta con vista previa (proyecto 6), ni vidriera
  (proyecto 7).
- El modelo de negocio deja tres cosas abiertas para este proyecto: cuántos lugares tiene el molde,
  qué secciones trae y cómo se ve una vista previa sin fotos. Este expediente las resuelve.
- La biblioteca del proyecto 3 se probó con un solo sitio a medida. Un molde genérico con varias
  paletas es la prueba de que "toda combinación que el panel permita se ve bien".

## Alcance

**Entra:** las claves, el contrato y los bloques de las seis secciones nuevas; sus componentes con
dos variantes cada una; las cuatro paletas y la tipografía del molde; la silueta y su uso en toda
sección de catálogo con foto; el parámetro de lugares y la regla que lo hace cumplir; los lugares
adicionales de cada cliente (el dato, no la compra); el contenido de ejemplo y la regla que impide
publicarlo; la aplicación genérica con su vista previa; el sitio de muestra para capturas; las
secciones de catálogo que suma el molde de Sabrina; tests de todo lo anterior.

**No entra:** el formulario de alta, el pago y los correos (proyecto 6); comprar un lugar adicional
(proyecto 5); los subdominios reales, el DNS y los dominios propios (proyecto 8); la página de
"sitio no disponible" (proyecto 5); el editor del sitio en pestañas y el contador de lugares en el
panel (parte 2 del panel por espacios); el estilo `expresiva`; los precios promocionales (llegan con
el molde de perfumerías y valen también para las propuestas); los módulos de tarifas y media kit
(modelo de negocio, sección 8); textos redactados con IA.

## Dependencias del proyecto 3

Este proyecto no rediseña la biblioteca: la usa por nombre y la extiende en cinco puntos chicos, que
`diseño.md` (sección 17) detalla y el plan prueba. Resumen:

1. **Usa sin cambios:** la colección `sitios`, los bloques, las reglas de cada guardado y de
   publicación, el endpoint `GET /api/sitios/<slug>/contenido`, `obtenerSitio`, el renderizador y
   los registros, las paletas como variables, los estilos de animación, la acción de una sección,
   la bandera, el token y la ruta de vista previa, la guardia de archivos y la comparación de
   capturas.
2. **Extiende:** el `Molde` suma `plan` (`"generico"` o `"aMedida"`); el contrato suma
   `ajustes.molde` y `cabecera.logo`; las fotos de las secciones de catálogo pasan a admitir nulo en
   el contrato (la silueta), con una regla de publicación que exige la foto; la regla de listas no
   vacías pasa a tener un mínimo por lista; la regla de un destacado por lista suma dos listas.
3. **Agrega claves:** tipos, variantes, familias, paletas e íconos nuevos en el catálogo. Cada valor
   nuevo de un tipo enumerado de la base va en una migración propia antes de usarse.

Si al empezar el proyecto 3 cerró con otros nombres, se usan los nuevos y se anota en
`decisiones.md`; si una pieza falta, la tarea se detiene y lo informa.

## Documentos

- `diseño.md`: el diseño.
- `decisiones.md`: quién decidió qué y por qué.
- `tareas.md`: el plan de implementación (16 tareas).

## Parámetros

- **`lugaresPorMolde.marcaPersonal`**: cuántos lugares tiene un sitio de marca personal. Nace en 5.
  Va de 3 (el mínimo de secciones visibles del molde) a 13 (los tipos del catálogo).
- **`lugaresAdicionales`** de cada cliente no es un parámetro: es un dato de la ficha del cliente,
  que solo cambia Axs y que el proyecto 5 va a sumar al vender el extra "Sección adicional".

## Riesgos

- **Lo que ve el público:** una combinación de paleta, variante y orden que se vea rota. Se cubre con
  la tanda de capturas de cada sección con cada paleta, y con la regla de familias del proyecto 3.
- **Contenido de ejemplo publicado a nombre del cliente** (es un fracaso según el modelo de negocio,
  sección 8). Se cubre con una regla de publicación que compara cada texto con el de ejemplo y exige
  las fotos.
- **Aislamiento:** la aplicación genérica sirve muchos sitios desde un solo proceso. Un error al
  resolver el host mostraría el sitio de otro cliente o un borrador. Se cubre con tests de
  resolución y con la vista previa atada al sitio del token.
- **Sabrina:** sumar secciones a su molde no puede cambiar un píxel de lo publicado. Se cubre con la
  comparación de capturas del proyecto 3.
