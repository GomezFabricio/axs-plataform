# Molde de marca personal

**Tipo:** feat
**Estado:** cerrado (2026-12-21): implementado, verificado de punta a punta y con la revisión de la
rama completa cerrada. Falta el visto bueno de Fabricio antes de fusionar (ver `## Cierre`). Sin subir.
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

y abrir, por ejemplo, `http://localhost:3102/muestrario?tipo=faq&variante=acordeon&paleta=lapacho&contenido=muestra&estilo=suave`.
El muestrario no le pide nada al CMS. Las fotos de prueba se regeneran con `node sites/genericos/pruebas/fotos.mjs`. Para
ver un sitio entero (`http://rocio-villalba.localhost:3102/`) hace falta además el CMS en 3101 con la carga inicial, y su
`next start` lleva `PAYLOAD_SERVER_URL=http://localhost:3101`: sin ella las fotos apuntan a `localhost:3001` (D65).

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

## Cierre

Cerrado del lado de Axs el 2026-12-21, en `4184303` de `feat/molde-marca-personal`, sin subir. El molde de perfumerías
(`2027-01-feat-molde-perfumerias`) comparte la rama y la revisión final, y tiene su propio cierre. El detalle de cada punto está
en la decisión que se cita.

### Lo verificado

**Las suites.** Con la tanda de arreglos de la revisión final y la ronda residual ya commiteadas, `pnpm test` desde la raíz pasa
en los seis paquetes, sin «Errors» ni «Unhandled»:

| Paquete | Tests |
|---|---|
| `@axs/cms-client` | 181 |
| `@axs/secciones` | 580 |
| `@axs/cms` | 2710 |
| `@axs/genericos` | 212 |
| Sabrina | 166 |
| Casa Benítez | 128 |

La cifra del CMS es la de después de N1 (D105); las otras cinco son las de `2fa54f9`, porque N1 solo tocó el CMS. En
`4184303`, `pnpm typecheck` (seis paquetes) y `pnpm lint` (cuatro) salen con 0, sin errores ni avisos.

**Sabrina no cambia.** La comparación de capturas contra `5beace3` (el punto de partida desde D83, que ya incluye el único cambio
aceptado: la franja de marcas) da «Pasa» a 1440 y a 390, con 0 píxeles de ruido. Se corrió en la tarea 16, en la tarea 15 del
molde de perfumerías y otra vez después de los arreglos de la revisión final (grupos D, E y F).

**El camino completo** (tarea 16, D90), con el CMS, la aplicación genérica y la carga inicial en builds de producción, por el
panel y con Playwright:

- Axs crea la clienta `ana-gauna` y su sitio de marca personal. Nace de la plantilla, en borrador, con cinco secciones visibles,
  y la vista al costado se abre sola con los avisos de texto de ejemplo y de fotos que faltan.
- La vista previa en una pestaña abre `ana-gauna.localhost:3102` con las siluetas.
- La Titular no puede publicar con textos de ejemplo (37 campos), ni sin las fotos, ni con una sexta sección visible («Tu plan
  incluye 5 lugares y el sitio muestra 6 secciones»). Con cinco, publica.
- El sitio publicado responde 200 y, abierto en un navegador limpio, la consola da 0 errores y 0 avisos.

**Capturas y desbordes.** 640 capturas del muestrario: los 13 tipos, sus 20 variantes, las 4 paletas y los 4 contenidos, a 1440
y a 390. Una sonda recorrió las 320 combinaciones buscando algo fuera de la ventana o un texto cortado y no encontró ninguno (se
validó inyectando un desborde). La revisión final sumó 264 capturas de las secciones que arregló (a 1440, 768 y 390) y 42 de los
testimonios con el nombre en su tope nuevo. Están en `.superpowers/sdd/capturas/`, fuera de git.

**Las reglas rotas a propósito.** En la tarea 16, sobre un `git worktree` temporal fuera del repo, 26 roturas de a una (las que
lista su paso 4: lugares, foto faltante, texto de ejemplo, mínimos, destacados, slugs reservados, `armarMolde`, tokens del
catálogo, slug como etiqueta DNS, `resolverSlug`, el proxy, la cookie, la vista al costado, `frame-ancestors`, la foto nula y el
JSON-LD), y en su ronda de arreglos la barrera de la lista de la vista al costado, sola. La suite notó cada una. En la tanda de
arreglos, cada regla nueva se vio fallar antes de escribirla y después se rompió a mano (D91, D102 a D105).

**La revisión de la rama completa** (`e0a53ed..d750092`, junto con el molde de perfumerías): tres revisores por área (CMS,
paquetes y sitios), los tres «con arreglos». Después, una sola tanda de arreglos, hecha en dos partes por un corte de red (grupos
A a C y D a F), y una segunda revisión limitada a esa tanda. Esa segunda revisión encontró un problema que la tanda misma había
introducido (N1: el cajón «Editar imagen» del panel salteaba el procesado de las fotos y dejaba el GPS), así que hubo una ronda
residual chica, N1 y N2, con su propia revisión, que pasó (D105).

**Lo que arregló la revisión final, con su evidencia:**

- Las catorce migraciones de los dos moldes bajan enteras o no bajan (D91). Además del test, por el CLI sobre bases de
  verificación: con cifras en Sabrina o con lugares adicionales, `migrate:down` se niega en la primera y el esquema queda igual;
  sin datos de clientes, bajan las catorce y vuelven a subir con el mismo esquema y los mismos permisos.
- Las fotos se guardan a 2000 píxeles de ancho como mucho y sin metadatos, también desde el cajón de edición, y la imagen del SEO
  se ve al compartir (D92, D105).
- Las secciones (D102). Lo que solo se ve en un navegador lo comprueba `sites/genericos/pruebas/enChromium.mjs` sobre el
  muestrario: 8 fallas contra el código anterior y 11 de 11 después.
- El panel y los testimonios (D103) y el endurecimiento de los sitios (D104). Lighthouse en modo celular, sin la precarga de
  fuentes: Rocío Villalba y Perfumería Acosta dan 1,81 s de LCP de mediana, lo mismo que con precarga, con cuatro archivos de
  fuentes menos.

### Lo que no se verificó

- **El visto bueno de Fabricio.** Las capturas de las tareas 8 a 15 y las decisiones marcadas «a confirmar por Fabricio» (las más
  importantes están abajo). La rama no se fusiona sin eso. Esa casilla de `tareas.md` queda sin tachar.
- **Las decisiones del plan en `decisiones.md`.** DP1 a DP17 están en `tareas.md` («Decisiones del plan») y `decisiones.md`
  recoge lo que cambiaron la puesta al día (D29 a D52) y la ejecución (D53 a D106). Nadie cotejó cada DP contra una entrada, así
  que esa casilla también queda sin tachar.
- **Una corrida real del CI** con esta rama. Conviene mirar la primera: el job `verificacion` tiene un tope de 20 minutos.
- **Las fechas escritas a mano en formatos raros** (`5/3/27`, `05-03-2027`, `2027-03-05`) se simularon con la librería del
  selector, no en un navegador (D106).

### Lo diferido y adónde va

- La revalidación por etiquetas desde el CMS (la solución entera del contenido viejo en caché): proyecto 8 (D79 del molde de
  perfumerías).
- El canónico y el mapa de un cliente genérico con dominio propio: proyecto 8 (D94).
- El cupo de pedidos que se gasta con un `x-forwarded-for` inventado: proyecto 5 (D96). Comprar un lugar adicional, también.
- El contador de lugares en el editor: un cambio del panel aparte (D42).
- `imageSizes` y `srcset`, y recortar Phosphor a los íconos que se usan: un proyecto de rendimiento después del despliegue, sin
  número todavía (D97, D98).
- A confirmar por Fabricio: el build de la aplicación genérica en el CI (D93), si los sitios de muestra se indexan (D95), el
  favicon (D99), «Productos» en el menú de una clienta de marca personal (D100), los bordes izquierdos que siguen desparejos en las
  páginas genéricas (la portada en 1240 y las tres secciones que comparten con Sabrina; unificarlos cambia su página, D101) y las
  fechas en formatos raros (D106).
- Las paletas Rosa y Frambuesa de Sabrina tienen pares bajo AA en la matriz nueva: van al seguimiento de contraste de D95 del
  proyecto 3 (D83).

Menores de la segunda revisión, sin proyecto asignado (a confirmar por Fabricio; ninguno toca el aislamiento ni lo publicado):

- el botón flotante queda oculto si la página no llega a hidratarse;
- el salto a una sección con Lenis hace `pushState` en cada clic, también en el ancla actual, y el foco dibuja el anillo
  alrededor de la sección entera;
- la caché de los slugs sin sitio (S2) borra lo vencido solo cuando se vuelve a pedir ese slug;
- el proxy de Sabrina cubre solo la vista al costado: su portada con el borrador sale sin los encabezados de D71 (el mismo hueco
  que se cerró en Casa Benítez, D104);
- `cropToolDescription` en `apps/cms/src/panel/textos.ts` ya no describe nada visible (D105).

Los del molde de perfumerías (la tabla de horarios, la vista al costado con promociones vencidas y los fixtures que vencen el
2027-01-31) están en su cierre.

### Para el entorno local

Con el Postgres local levantado (`docker compose -f apps/cms/docker-compose.yml up -d`). Las variables van en la línea del
comando o en el entorno de quien lo corre; ningún `.env` se toca.

1. **El CMS primero.** `pnpm --filter @axs/cms migrate` suma las catorce migraciones de los dos moldes (de
   `20261218_072932_marca_personal_valores` a `20261221_161718_paleta_oscura_de_sabrina`). El parámetro
   `lugaresPorMolde.marcaPersonal` nace en 5.
2. **La carga inicial:** `pnpm --filter @axs/cms cms:seed`. Vuelve a publicar Sabrina con su contenido de referencia (pisa lo que
   se haya cambiado a mano) y carga el sitio de muestra Rocío Villalba, además de lo del molde de perfumerías. Con
   `NODE_ENV=production` se niega, salvo con `-- --forzar`.
3. **El CMS en marcha** (`pnpm --filter @axs/cms dev`, puerto 3001) con
   `URL_BASE_DE_VISTA_PREVIA_GENERICOS=http://{slug}.localhost:3102`. `DOMINIO_DE_SITIOS` es opcional en el CMS: con `localhost` da
   direcciones `https://<slug>.localhost` que no abren en local (ver «Despliegue: variables de entorno del CMS»).
4. **La aplicación genérica, en el puerto 3102**, el que nombra la base de la vista previa:
   `CMS_URL=http://localhost:3001 DOMINIO_DE_SITIOS=localhost URL_DEL_PANEL=http://localhost:3001 pnpm --filter @axs/genericos exec next dev --port 3102`.
   `URL_DEL_PANEL` acepta `http://` solo con un servidor local. El sitio de muestra queda en `http://rocio-villalba.localhost:3102/`.
   Si el CMS corre en otro puerto, la aplicación necesita también `PAYLOAD_SERVER_URL` (D65).

El CMS va antes que los sitios: el contrato de los sitios nuevos pide el molde, que el CMS sin migrar no manda.

### Decisiones a confirmar por Fabricio

Todas llevan la marca en `decisiones.md`; las que más conviene mirar primero:

- D105: el panel ya no deja recortar una foto, solo mover el punto de enfoque.
- D91: la vuelta atrás de las migraciones se niega de más (con lugares adicionales o con permisos de productos cambiados a mano).
- D52 y D62: el slug de un cliente tiene que ser una etiqueta DNS.
- D69: la portada arranca visible, sin la entrada animada que pedía el diseño.
- D83 (marcada «a decidir por Fabricio»): la franja de marcas de Sabrina cambió de color para pasar AA, la tipografía
  alternativa que se ve en el muestrario y los pares de sus paletas bajo AA.
- D101: los bordes izquierdos desparejos; D92: el tope de 2000 píxeles; D104: el texto del error de todo el sitio, los 60 segundos
  y los 1000 slugs de la caché.
- D6, D9 y D10: los cinco lugares, las cuatro paletas y la pareja tipográfica del molde.
