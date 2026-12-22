# Molde de marca personal

**Tipo:** feat
**Estado:** diseño y plan escritos (2026-12-17) y puestos al día con el cierre del proyecto 3
(2026-12-18), sin implementar
**Nivel de ceremonia:** Completo
**Estructural:** true (suma la aplicación de sitios genéricos, un molde nuevo, seis secciones de
catálogo, los tokens del catálogo, un parámetro y dos reglas de publicación)
**Rama:** `feat/molde-marca-personal`, que sale de `feat/biblioteca-de-secciones` en `e0a53ed` (el
cierre del proyecto 3), porque se apoya en todo lo que ese proyecto construye y el proyecto 3 todavía
no está en `develop`. Cuando se fusione, esta rama se rebasa sobre `develop` (D29).
**Áreas afectadas:** `packages/cms-client/src/` (molde `marcaPersonal`, claves, plantilla y contrato
de las secciones nuevas), `packages/secciones/` (tokens del catálogo, secciones nuevas, silueta,
paletas, cabecera y pie genéricos), `apps/cms/src/secciones/` (bloques, reglas, contrato y vista
previa), `apps/cms/src/globals/Parametros.ts`, `apps/cms/src/collections/Clientas.ts` y `Sitios.ts`,
`apps/cms/src/panel/textos.ts`, `apps/cms/src/seed/`, `apps/cms/src/migrations/`, `apps/cms/tests/`,
`sites/genericos/` (nueva), `sites/influencers/sabrina/` (el molde, dos funciones que pasan al paquete y
capturas), `docs/arquitectura/overview.md`, `docs/anti-ia-principios.md`, `CLAUDE.md`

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
  sitio por el subdominio y lo dibuja con la biblioteca, con la vista previa en una pestaña y al
  costado del editor. El proyecto 3 dejó esta pieza para acá (D21 de su expediente).
- **Los tokens del catálogo:** una paleta de un molde genérico escribe solo los colores que usan las
  secciones de catálogo, no los de las exclusivas de Sabrina. Lo pidió el cierre del proyecto 3.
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

**Entra:** lo que el proyecto 3 dejó para antes de los moldes (tokens del catálogo, `armarMolde` más
estricto, guardias más finas); las claves, el contrato y los bloques de las seis secciones nuevas;
sus componentes con dos variantes cada una; las cuatro paletas y la tipografía del molde; la silueta y
su uso en toda sección de catálogo con foto; el parámetro de lugares y la regla que lo hace cumplir;
los lugares adicionales de cada cliente (el dato, no la compra); el contenido de ejemplo y la regla que
impide publicarlo; la aplicación genérica con su vista previa en una pestaña y al costado del editor;
el sitio de muestra para capturas; las secciones de catálogo que suma el molde de Sabrina; tests de
todo lo anterior.

**No entra:** el formulario de alta, el pago y los correos (proyecto 6); comprar un lugar adicional
(proyecto 5); los subdominios reales, el DNS y los dominios propios (proyecto 8); la página de
"sitio no disponible" (proyecto 5); el contador de lugares en el editor del sitio (el editor en
pestañas ya lo hizo el proyecto 3; el contador va en un cambio del panel aparte, D42); el cupo de
pedidos del CMS por ruta (proyecto 5); el estilo `expresiva`; los precios promocionales (llegan con
el molde de perfumerías y valen también para las propuestas); los módulos de tarifas y media kit
(modelo de negocio, sección 8); textos redactados con IA.

## Dependencias del proyecto 3

Este proyecto no rediseña la biblioteca: la usa por nombre y la extiende en puntos chicos, que
`diseño.md` (sección 17) detalla y el plan prueba. Los nombres se comprobaron contra el código de
`e0a53ed` el 2026-12-18 (`tareas.md`, «Lo que dejó el proyecto 3»). Resumen:

1. **Usa sin cambios:** la colección `sitios` con su editor en pestañas, los bloques, las reglas de
   cada guardado, el endpoint `GET /api/sitios/<slug>/contenido`, `obtenerSitio`, el renderizador y
   los registros, las paletas como variables, los estilos de animación, la acción de una sección, la
   bandera, el token de vista previa con `abrir-vista-previa` y la vista al costado, la guardia de
   archivos, las guardias de los tests y la comparación de capturas.
2. **Primero, lo que el proyecto 3 dejó para antes** (su cierre y su revisión final): separar los
   tokens del catálogo de los de Sabrina, endurecer `armarMolde` y ampliar las guardias (tarea 0).
3. **Extiende:** el `Molde` suma `plan` (`"generico"` o `"aMedida"`); el contrato suma
   `ajustes.molde`, `cabecera.logo` y `textosDePrecios`; las fotos de las secciones de catálogo pasan
   a admitir nulo en la vista previa (la silueta), con una regla de publicación que exige la foto; la
   regla de listas no vacías pasa a tener un mínimo por lista; la regla de un destacado por lista suma
   dos listas; las reglas de publicación reciben un contexto (lugares y plantilla).
4. **Agrega claves:** tipos, variantes, familias, paletas e íconos nuevos en el catálogo. Cada valor
   nuevo de un tipo enumerado de la base va en una migración propia antes de usarse.

Si al ejecutar una tarea un nombre ya no coincide, se usa el nuevo y se anota en `decisiones.md`; si
una pieza falta, la tarea se detiene y lo informa.

## Documentos

- `diseño.md`: el diseño.
- `decisiones.md`: quién decidió qué y por qué.
- `tareas.md`: el plan de implementación (16 tareas: 0, 1, 4 a 16 y la 9b; la 1 junta las que eran 1,
  2 y 3, D48).

## Parámetros

- **`lugaresPorMolde.marcaPersonal`**: cuántos lugares tiene un sitio de marca personal. Nace en 5.
  Va de 3 (el mínimo de secciones visibles del molde) a 13 (los tipos del catálogo).
- **`lugaresAdicionales`** de cada cliente no es un parámetro: es un dato de la ficha del cliente,
  que solo cambia Axs y que el proyecto 5 va a sumar al vender el extra "Sección adicional".

## Despliegue: variables de entorno del CMS

Las dos las instala quien despliega el CMS; ninguna se edita desde el panel. Se leen en cada pedido, así que cambiarlas no
pide recompilar. Valen solo para los sitios de molde genérico (hoy `marcaPersonal`): los sitios a medida, como el de Sabrina,
no las miran y siguen con `URL_BASE_DE_VISTA_PREVIA` y su dominio.

- **`DOMINIO_DE_SITIOS`**: el dominio bajo el que viven los sitios genéricos. Un cliente sin dominio propio tiene su sitio en
  `https://<slug>.<DOMINIO_DE_SITIOS>`: esa es la dirección que va en el contrato (`ajustes.urlDelSitio`), el enlace «Ver
  sitio» del panel y, sin la variable siguiente, la base de la vista previa. Tiene que ser un nombre de host: letras,
  números, puntos y guiones, sin protocolo, puerto ni camino (`sitios.ejemplo.com.ar`, no `https://sitios.ejemplo.com.ar`); si no
  lo es, se ignora. Producción: `DOMINIO_DE_SITIOS=sitios.ejemplo.com.ar`. Desarrollo: no la pongas; la dirección del contrato
  es `https` y los sitios locales corren en `http`, así que un dominio local daría una dirección que no abre.
- **`URL_BASE_DE_VISTA_PREVIA_GENERICOS`**: dónde se abre la vista previa de un sitio genérico, con `{slug}` donde va el slug
  del cliente (sin `{slug}` se ignora, con un aviso en el registro). Se usa `https://`, o `http://` solo si el servidor es
  `localhost`, `127.0.0.1` o `<algo>.localhost`. Sin ella, la vista previa se abre en la dirección del sitio de arriba.
  Desarrollo: `URL_BASE_DE_VISTA_PREVIA_GENERICOS=http://{slug}.localhost:3102`. Producción: no hace falta; si la vista previa
  vive en otro host, `https://{slug}.vista.ejemplo.com.ar`.

El slug entra en una dirección solo si es una etiqueta de dominio (D62). En `compose.local.yaml` el servicio del CMS lleva la de
desarrollo como ejemplo; ningún `.env` se toca.

## Despliegue: variables de la aplicación genérica

La aplicación genérica (`sites/genericos`, paquete `@axs/genericos`) sirve todos los sitios de molde genérico, cada uno por su
subdominio. Lee cuatro variables al arrancar:

- **`CMS_URL`**: la dirección del CMS. Sin ella el cliente usa `http://localhost:3001`.
- **`URL_DEL_PANEL`**: el origen del panel (`https://panel.ejemplo.com.ar`), el único que puede enmarcar la vista al costado del
  editor (`/vista-previa/en-vivo`). Sin ella, o con un valor que no es un origen `https://`, no la enmarca nadie y la vista al
  costado no se ve. La leen igual el sitio de Sabrina y el de Casa Benítez.
- **`DOMINIO_DE_SITIOS`**: el mismo dominio que en el CMS. `<slug>.<DOMINIO_DE_SITIOS>` da el sitio de ese slug; sin la variable,
  ningún host llega a un sitio. En desarrollo, `localhost` (`rocio-villalba.localhost:3102` resuelve a la máquina).
- **`MUESTRARIO`**: con `1`, el host sin slug sirve `/muestrario` (plan, «Cómo se capturan los sitios genéricos»). En producción no
  va.

Para ver el muestrario en desarrollo, desde la raíz:

```
MUESTRARIO=1 CMS_URL=http://localhost:3101 pnpm --filter @axs/genericos build
CMS_URL=http://localhost:3101 DOMINIO_DE_SITIOS=localhost MUESTRARIO=1 pnpm --filter @axs/genericos exec next start --port 3102
```

## Despliegue: el proxy inverso, la caché y el orden

Lo que la aplicación no puede cerrar sola (D71 y D72), para quien arma el despliegue:

- **El proxy inverso conserva `Host`.** La aplicación genérica decide el sitio por el host del pedido: un `proxy_pass` de nginx sin
  `proxy_set_header Host $host;` manda el host de adentro y ningún sitio resuelve (todo da 404).
- **Nadie escribe la dirección de `/vista-previa?token=`.** El token va en la dirección: el registro de acceso del proxy inverso y de
  cualquier intermediario no tiene que guardar el query string de `/vista-previa` (en nginx, un `log_format` sin `$request_uri` para
  esa ruta, o `access_log off`).
- **Una CDN respeta `Cache-Control`.** Las respuestas de la vista previa salen con `private, no-store` y, en la aplicación genérica y
  en Casa Benítez, la portada con el borrador también (en el sitio de Sabrina, solo la vista al costado): una CDN que guarde por su
  cuenta serviría un borrador al público.
- **Orden: el CMS primero, y después los sitios, juntos.** El contrato de los sitios nuevos pide lo que el CMS viejo no manda (el
  molde; el logo de la cabecera y los textos de precios tienen valores por omisión desde P12, el molde no). Y al revés: si una
  clienta suma una sección nueva (galería, contenidos, cifras, enlaces) mientras su sitio sigue siendo el viejo, su página no se
  dibuja, porque el sitio viejo no conoce el tipo. Por eso se despliega el CMS y, enseguida y en la misma ventana, los tres sitios
  (Sabrina, Casa Benítez y la aplicación genérica), antes de que nadie edite.

y abrir, por ejemplo, `http://localhost:3102/muestrario?tipo=faq&variante=acordeon&paleta=lapacho&contenido=muestra&estilo=suave`.
El muestrario no le pide nada al CMS. Las fotos de prueba se regeneran con `node sites/genericos/pruebas/fotos.mjs`. Para
ver un sitio entero (`http://rocio-villalba.localhost:3102/`) hace falta además el CMS en 3101 con la carga inicial, y su
`next start` lleva `PAYLOAD_SERVER_URL=http://localhost:3101`: sin ella las fotos apuntan a `localhost:3001` (D65).

## Riesgos

- **Lo que ve el público:** una combinación de paleta, variante y orden que se vea rota. Se cubre con
  la tanda de capturas de cada sección con cada paleta, y con la regla de familias del proyecto 3.
- **Contenido de ejemplo publicado a nombre del cliente** (es un fracaso según el modelo de negocio,
  sección 8). Se cubre con una regla de publicación que compara cada texto con el de ejemplo y exige
  las fotos.
- **Aislamiento:** la aplicación genérica sirve muchos sitios desde un solo proceso. Un error al
  resolver el host mostraría el sitio de otro cliente o un borrador. Se cubre con tests de
  resolución y con la vista previa atada al sitio del token.
- **Sabrina:** sumar secciones a su molde, separar los tokens del catálogo o mudar dos funciones al
  paquete no puede cambiar un píxel de lo publicado. Se cubre con la comparación de capturas del
  proyecto 3 (`compararCapturas.mjs --veredicto`).
- **Otro origen:** la vista al costado del editor de un sitio genérico solo la enmarca el panel. Se
  cubre con los tests de `frame-ancestors` y de los mensajes, como en Sabrina.
- **El cupo de pedidos del CMS** (60 por minuto por IP) lo comparte toda la aplicación genérica. Con
  los sitios de muestra no se nota; queda para el proyecto 5.
