# Arquitectura: Plataforma Axs

## Problema y proposito

Axs vende sitios web por suscripcion a clientas independientes (influencers, restaurantes, etc.), en dos planes: generico (molde por rubro) y a medida (diseno propio). El problema central es que cada clienta necesita poder editar su propio contenido (textos, precios, fotos) y elegir entre opciones ya disenadas (variantes de seccion, orden, paleta) sin depender de Axs para cada cambio. Disenar esas opciones es trabajo de Axs. El modelo de negocio esta en `docs/modelo-de-negocio.md`.

La solucion es un **CMS headless compartido** que gestiona el contenido de todas las clientas en una sola base de datos y lo sirve por API con DTOs tipados. Una clienta del plan a medida tiene su **sitio a medida**, que consume esa API y renderiza el contenido con su diseno propio. Los sitios del plan generico los dibuja **una sola aplicacion** (`sites/genericos/`), que elige el sitio por el subdominio y lo arma con las secciones de catalogo de su molde.

## Usuarios

- **Clientas (personas de tipo `clienta`):** editan su propio contenido desde el panel de Payload. Ven solo lo de sus clientas. No tocan codigo. Lo que pueden hacer lo fijan sus perfiles (la "Titular" y la "Editora" son los iniciales).
- **Axs (personas de tipo `axs`):** gestiona el sistema, onboarding de clientas, mantenimientos, pagos. Hoy es una sola persona, con el perfil "Dueño de Axs".
- **Visitantes del sitio:** consumen el sitio frontend de cada clienta; nunca interactuan con el CMS directamente.

## Estructura del monorepo

```
axs-platform/                        (pnpm workspaces)
├── apps/
│   └── cms/                         Motor compartido: Payload 3.x + PostgreSQL
│       ├── payload.config.ts        Config raiz del CMS
│       ├── src/collections/         Clientas, Usuarios, Perfiles, CambiosDeAcceso, Medios, Videos, Sitios, Productos y las reglas de cada una
│       ├── src/globals/             Parametros (parametros de Axs)
│       ├── src/secciones/           El sitio como documento: bloques por tipo de seccion, reglas de cada guardado y de publicacion, contrato, vista previa, y los productos de cada sitio (productosDelSitio)
│       ├── src/app/api/sitios/      Endpoints custom por sitio: [slug]/contenido, [slug]/vista-previa y [slug]/abrir-vista-previa
│       ├── src/app/api/cobros/      Endpoints de cobros: los publicos (precios, cotizar, estado, arrepentimiento), la ruta de avisos de Mercado Pago y las del panel (panel/)
│       ├── src/permisos/            Motor de permisos: catalogo (modulos/), motor, persona, acceso, actor de sistema
│       ├── src/cobros/              Suscripciones y cobros (proyecto 5): dominio puro (dinero, periodos, cotizacion, estados, pagos), el puerto del proveedor de pagos con su adaptador de Mercado Pago (por fetch, sin SDK) y el falso, servicios (candado, avisos, iniciar, baja, transferencias, correos, conciliar, avanzar), sucesos y textos
│       ├── src/collections/cobros/  Las diez colecciones de cobros: listas de precios, cupones, suscripciones, cobros, avisos de pago, revisiones, avisos enviados, sucesos pendientes, cambios de parametros y pedidos de arrepentimiento
│       ├── src/claves/              Contrasena provisoria: reglas, endpoints y lo que comparten con el comando
│       ├── src/panel/               El panel por espacios: espacio y filtro, decisiones puras, datos, componentes, campos propios (paleta, icono, miniatura), vistas, estilos
│       ├── src/scripts/             Comandos de servidor: permisos:adoptar, permisos:clave-provisoria y permisos:quitar-modelo-anterior, y en cobros/ cobros:avanzar y cobros:conciliar
│       ├── src/migrations/          Baseline y migraciones del CMS
│       ├── src/seed/                Seed inicial desde fixtures: Sabrina, los sitios de muestra de cada molde generico (Rocio Villalba y Perfumeria Acosta) y el sitio de decants (con las fotos provisorias si existe su carpeta, fuera de git)
│       ├── vitest.config.ts         Configuracion de los tests
│       └── tests/
│           ├── soporte/             Arnes: bases descartables, fabricas, peticiones sin servidor
│           ├── integracion/         Aislamiento, permisos por clave, personas, perfiles, registro, migraciones, comandos, medios, endpoint publico, carga inicial
│           └── unitarios/           Motor de permisos y limite de peticiones
├── sites/
│   ├── genericos/                   La aplicacion de los sitios del plan generico (Next 16 App Router), una para todos los moldes genericos
│   │   ├── proxy.ts                 Lee el slug del subdominio (resolverSlug) y reescribe el pedido a /s/<slug>/...; una ruta pedida que ya empieza con /s/ da 404
│   │   ├── app/(sitio)/s/[slug]/    Lo publicado de ese slug, con robots.txt y sitemap.xml por sitio
│   │   ├── app/(vista-previa)/      Vista previa en una pestana y vista al costado del editor, por slug del host
│   │   ├── app/(muestrario)/        Una seccion con los fixtures, para las capturas de diseno (solo con MUESTRARIO=1)
│   │   └── lib/tipografias.ts       La pareja tipografica de cada molde generico (marca personal: Newsreader y Schibsted Grotesk; perfumes: Bodoni Moda y Jost)
│   ├── perfumerias/
│   │   └── decants/                 Sitio a medida de un negocio de Formosa que vende decants (molde `decants`, puerto 3105 en verificacion). Copia la forma de Casa Benitez, la demo que se quito (D1 del rediseño de los sitios): `app/(sitio)` y `app/(vista-previa)`, sus tres exclusivas en `components/` (Que es un decant, Combos y Como pedir), dos paletas (Botella y Noche, `decantsBotella` y `decantsNoche`) con DM Serif Display y Hanken Grotesk, y el logotipo y el nombre del negocio desde el panel. Su molde ofrece las dos secciones de lujo (la pasarela y el producto estrella, D4 del rediseño de los sitios), con claves de material provisorias; tiene las herramientas del material de lujo (`pruebas/lujo/`, `lib/lujo/`) con el manifiesto y el sello vacios, asi que las dos se ven en su version estatica hasta que se filme el video de la apertura. Su material vive fuera de git: `public/lujo/` esta ignorada (ADR-007). Receta de la vista previa en local en su `PRODUCT.md`
│   └── influencers/
│       └── sabrina/                 Primer sitio a medida (Next 16 App Router). Su molde ofrece tambien galeria, contenidos, cifras y enlaces del catalogo, que su sitio publicado no usa, y tres paletas: Rosa, Frambuesa y Cacao, la oscura (migracion `20261221_161718_paleta_oscura_de_sabrina`)
│           ├── app/page.tsx         Consume obtenerSitio("sabrina") y dibuja con el Renderizador; no cambia cuando cambia el CMS
│           ├── app/vista-previa/    Vista previa del borrador en una pestana y vista al costado del editor
│           ├── components/          Las exclusivas de Sabrina (portada, pilares, experiencias, pack, reels), la cabecera y el boton flotante
│           └── lib/registro.ts      REGISTRO_DE_SABRINA: el catalogo compartido mas sus exclusivas
├── packages/
│   ├── cms-client/                  Capa fina compartida: fetch + contrato + catalogo de claves (sin diseno, sin React)
│   │   ├── src/cliente.ts           obtenerSitio(slug): fetch al endpoint + parse Zod
│   │   ├── src/contrato.ts          ContenidoDeSitio: fuente unica de verdad del DTO
│   │   ├── src/catalogo/            Claves (tipos, variantes, familias, paletas, estilos, iconos, tipos de lujo), vocabulario de producto (productos.ts), slugs reservados, moldes y, por molde, sus exclusivas (catalogo/sabrina/), su plantilla (catalogo/marcaPersonal/ y catalogo/perfumes/, con los productos de ejemplo), o, en el molde de decants, sus tres exclusivas, su plantilla y su material de lujo (catalogo/decants/)
│   │   └── src/fixtures/            Contenido de referencia (fuente del seed; no se usa en runtime)
│   └── secciones/                   La biblioteca de secciones: componentes por tipo y variante, renderizador, paletas como variables CSS, estilos de animacion
│       ├── src/catalogo/            Secciones que comparte todo sitio (preguntas, testimonios, sobre mi, contacto, marcas, como trabajo, proposito; las del molde de marca personal: portada, galeria, enlaces, cifras, propuestas, contenidos; y las del molde de perfumes: catalogo, destacados, promociones, local; el catalogo ofrece filtros por genero, familia, casa, momento y estacion, y una ficha con la foto de prueba)
│       ├── src/lujo/                Las secciones de lujo (pasarela de productos y producto estrella), solo por la entrada @axs/secciones/lujo, fuera de la principal y del registro de catalogo
│       ├── src/basicos/             Icono, Reveal, Bandera, BotonDeAccion, Precio (con la promocion), la silueta (ImagenOSilueta), la leyenda de la foto ilustrativa (LeyendaIlustrativa) y la cabecera, el pie y el boton flotante genericos
│       ├── src/movimiento/          Proveedor de movimiento y useSeMueve (el estilo de animacion)
│       ├── src/paletas/             Valores de las paletas (sin React)
│       └── README.md                Que tiene que poner un sitio que use el paquete
├── .github/workflows/ci.yml         Typecheck, lint, tests, build del CMS; auditoria en job aparte
├── pnpm-workspace.yaml              Incluye minimumReleaseAge (dos semanas)
└── pnpm-lock.yaml
```

## Flujo de datos

```
sites/influencers/sabrina/app/page.tsx
  └── await obtenerSitio("sabrina")                  [packages/cms-client]
        └── fetch GET /api/sitios/sabrina/contenido  [apps/cms, ruta custom Next App Router]
              └── Payload Local API
                    └── Coleccion sitios             [documento publicado del cliente, secciones en bloques tipados en PostgreSQL]
  └── <Renderizador secciones={...} registro={REGISTRO_DE_SABRINA} />   [packages/secciones]
```

Un sitio generico hace el mismo camino desde `sites/genericos/`:

```
http://<slug>.<DOMINIO_DE_SITIOS>/
  └── proxy.ts: resolverSlug(host) -> reescribe a /s/<slug>/    [sites/genericos]
        └── app/(sitio)/s/[slug]/: await obtenerSitio(slug)    [packages/cms-client]
              └── <PaginaGenerica>: Bandera, CabeceraGenerica, Renderizador (registro generico), PieGenerico, BotonFlotante
```

Sin `DOMINIO_DE_SITIOS`, ningun host resuelve un slug. Un slug reservado, un host sin slug, otro dominio y un sitio a medida dan 404: la aplicacion solo dibuja moldes genericos.

El sitio nunca conoce el modelo del CMS: solo recibe el contrato `ContenidoDeSitio` ya ensamblado (`ajustes` y las secciones visibles, en orden). `cms-client` valida la respuesta con Zod en el borde; si el CMS devuelve una forma invalida, falla antes de que el dato llegue al renderizado. El `Renderizador` lleva de `tipo` y `variante` a un componente: las secciones de catalogo vienen de `packages/secciones` y un sitio a medida le suma sus exclusivas. Ver ADR-005.

Las secciones que muestran productos (catalogo, destacados, promociones y las dos de lujo) no los copian: antes de armar, el endpoint de lo publicado, la vista previa en una pestana y la vista al costado llaman a `productosDelSitio(req, sitio, opciones)` con el sitio leido de la base, que busca solo productos del cliente de ese sitio (y, en lo publicado, solo activos, que no sean de ejemplo y con una foto del mismo cliente). El resultado viaja en el contexto del armado y el armado vuelve a descartar lo que no puede salir. Ver ADR-006.

Hay otros dos caminos que leen el mismo documento. La **vista previa en una pestana** firma un token propio (sitio, persona, pocos minutos) cuando la persona hace clic en el boton, y el sitio pide el borrador con ese token en una cabecera. La **vista al costado del editor** manda al sitio los datos sin guardar (`POST /api/sitios/<slug>/vista-previa`) y el sitio dibuja el contrato armado con ellos; no usa el paquete de live preview de Payload. Ninguno de los dos usa la sesion de Payload.

## Modelo de datos (Fase 1)

Colecciones activas en Payload sobre PostgreSQL:

| Coleccion / Global | Rol | Notas |
|---|---|---|
| `clientas` | Tenants del sistema | `slug` unique, `dominio?`, `estaActiva`, `maximoDePersonas` (tope de personas de la clienta, valor inicial 1, lo edita Axs), `lugaresAdicionales` (lugares que suma a los de su molde, desde 0, lo edita solo Axs). El `slug` es la direccion de un sitio generico: tiene que servir de etiqueta DNS (minusculas sin tildes, digitos y guion, hasta 63 caracteres) y no puede ser uno de `SLUGS_RESERVADOS` (`www`, `api`, `panel`, `s`, `muestrario`, ...). |
| `usuarios` | Auth del panel (las personas) | `nombre` (opcional), `tipo` (`axs` o `clienta`, no cambia), `perfiles` (varios), `alcance` (`todas` o `asignadas`) y `clientas` (la lista, cuando el alcance es `asignadas`). Ya no hay `rol` ni `clienta`. Tres campos de la contrasena provisoria que solo escribe el sistema: `debeCambiarClave`, `vencimientoDeClaveProvisoria` y `huellaDeClaveProvisoria` (oculta, nunca sale en la API). |
| `perfiles` | Grupos de permisos | `nombre`, `descripcion`, `tipo` (`axs` o `clienta`), `permisos` (claves del catalogo), `protegido` y `clave` (los dos perfiles dueño: "Dueño de Axs" y "Titular"). Los inicia la migracion; el panel los edita. |
| `cambios-de-acceso` | Registro de cambios de acceso | Solo lo escribe el sistema, nadie lo edita ni lo borra. Cada entrada guarda `accion`, `autor`, `persona`, `perfil`, `antes` y `despues`, y ademas como texto el correo del autor, el de la persona y el nombre del perfil. Lo ve quien tiene `registro.ver`. |
| `medios` | Upload collection | `textoAlternativo`, relacion a `clientas`. La clienta sube sus fotos desde el panel (JPG, PNG, WebP o AVIF, hasta 10 MB; SVG no). Archivos publicos en `/api/medios/file/<archivo>`; en el panel cada editora ve solo los suyos. Una foto en uso en el sitio no se puede borrar. Desde 2026-11-23. `esIlustrativa` (casilla «Foto ilustrativa (generada con IA o de un tercero)», por omision no): marca una foto que no es una foto real del producto (hoy, las provisorias generadas con IA del sitio de decants). La sube y la marca Axs; solo Axs puede sacarle la marca, y no se marca una foto que ya esta en uso en un sitio. Una foto marcada solo puede ser la foto de un producto y el sitio la muestra con una leyenda debajo, nunca como foto de prueba ni dentro de otra seccion. |
| `videos` | Upload collection | `nombre`, relacion a `clientas`, `miniatura` (un cuadro del video tomado por el navegador al elegirlo, guardado como texto `data:image/jpeg;base64,...` de hasta 60000 caracteres; solo se lee con sesion). Videos MP4 de hasta 10 MB, en una biblioteca separada de la de fotos y con las mismas reglas de aislamiento. Se guardan en `media/videos` y son publicos en `/api/videos/file/<archivo>`, con entrega por partes. |
| `productos` | El catalogo de cada cliente | Un producto por fila, con `clienta` (la asigna el sistema), `nombre`, `casa`, `descripcion`, `genero` y `familia` (listas cerradas, obligatorias salvo en un molde que las declara opcionales: el de decants), `notas`, `notasSimples` (hasta 3, sin repetir ni distinguir mayusculas, tildes ni espacios), `paraCuando` (`momentos` dia o noche, `estaciones` y una `frase`), `presentaciones` (de 1 a 6, cada una con su etiqueta y su precio con promocion opcional; una sin monto no se ofrece en el sitio si el molde oculta las que no tienen precio), `imagen` (una foto del mismo cliente), `imagenDePrueba` (la foto del decant junto a su botella, siempre una foto real del mismo cliente) y `numeroDeBotella` (de una a tres letras y de uno a cuatro digitos, por ejemplo `B07`; se guarda en mayusculas y sin espacios, y cambiarlo exige cambiar la foto de prueba), `activo` y `deEjemplo` (oculto, solo lo escribe el sistema). Ordenable en el panel. Se ve en el sitio al guardarlo, sin pasar por publicar (la cache de 60 segundos del endpoint); para sacarlo sin borrarlo se desmarca `activo`. Un producto activo necesita foto, salvo los de ejemplo. El tope es el parametro `maximoDeProductos`. Nadie sin sesion lee `/api/productos`: el publico los ve por el endpoint del sitio. Sin edicion ni borrado en lote. Desde el proyecto 4b, ADR-006. |
| `sitios` | Contenido de cada sitio | Un documento por cliente (`clienta`), con `molde` (lo fija Axs), `paleta`, `estiloDeAnimacion`, `bandera` (texto, accion y fecha en que vence), `seo`, `cabecera`, `pie` (con enlaces libres), `datosDeContacto`, `botonFlotante` y `secciones`: una lista ordenada de bloques, uno por tipo de seccion, cada uno con su `variante` y si es `visible`. Drafts y versiones de Payload, sin guardado automatico. Un sitio de un molde generico nace de su plantilla (textos marcados a reemplazar y fotos vacias, que se ven como siluetas) y no se publica mientras le quede algo de ejemplo. Las fotos y los videos de los bloques son relaciones con `medios` y `videos`. En el panel se edita en pestanas (Secciones, Contacto y enlaces, Colores y movimiento, Bandera y Buscadores) con el sitio al costado. Los destacados y las secciones de lujo guardan solo el id de cada producto, y las de lujo una clave de material (texto validado contra el molde), no un archivo (ADR-007). Un sitio de perfumes nace con seis productos de ejemplo, que no se publican. |
| Global `parametros` | Parametros de Axs | Decisiones de negocio editables desde el panel: `horasDeClaveProvisoria` (24, entre 1 y 168), `maximoDeProductos` (cuantos productos puede cargar cada cliente, activos o no; 300, entre 1 y 2000) y `lugaresPorMolde` (cuantas secciones puede mostrar a la vez un sitio de cada molde generico, entre su minimo de visibles y su cantidad de tipos: marca personal 5, entre 3 y 13; perfumes 6, entre 3 y 14). Lo ven y editan quienes tienen `parametros.ver` y `parametros.editar`. |
| `listas-de-precios` | Precios con fecha (proyecto 5) | Una lista por fecha de vigencia: planes, extras, cuotas del diseno y descuento anual. Una lista que ya empezo o ya se aviso no se cambia. La inicial la carga una migracion. La edita quien tiene `precios.editar`. |
| `cupones` | Cupones de la suscripcion | Un codigo por suscripcion, de porcentaje o monto, por plan y periodicidad, por uno, varios o todos los periodos. No se borran. Los edita quien tiene `cupones.editar`. |
| `suscripciones` | La suscripcion de cada cliente | A lo sumo una viva por cliente. Plan, periodicidad, medio (automatico, transferencia, cortesia), estado, `pagadoHasta`, `terminadaEn`, la lista de debitos (uno solo vigente) y el historial. Nadie escribe estado, monto ni fechas por la API: lo hacen los servicios. Se lee con `cobros.ver` y solo la suya. |
| `cobros` | El libro de lo cobrado | Un cobro por periodo, por diseno o por extra, con su medio y su estado. No se borra ni se reescribe, tampoco por el sistema. Cada cobro extiende el servicio una sola vez (`aprobadoEn`). |
| `avisos-de-pago` | Avisos de Mercado Pago | Cada aviso con la firma verificada, guardado antes de contestar y procesado una sola vez. Libro: no se borra. |
| `revisiones-de-cobros` | La bandeja «Para revisar» de Axs | Lo que un humano tiene que mirar: cobro duplicado, monto distinto, contracargo, reembolso pedido, contenido para borrar. |
| `avisos-enviados` | Correos ya mandados | Una fila por (tipo, objeto, momento) para no mandar dos veces el mismo correo. |
| `sucesos-pendientes` | Bandeja de salida de sucesos de cobro | Entrega al menos una vez a quien se registro con `alSuceder` (el alta del proyecto 6). |
| `cambios-de-parametros` | Registro de cambios de parametros y precios | Solo lo escribe el sistema; no se edita ni se borra. Una entrada por cada campo que cambio. |
| `pedidos-de-arrepentimiento` | El boton de arrepentimiento sin sesion | Un pedido por correo y sitio, con el codigo del tramite y la huella del enlace de un solo uso. |

`medios`, `videos`, `usuarios`, `sitios` y `productos` no tienen edicion ni borrado en lote (`disableBulkEdit` y `disableBulkDelete`): `PATCH` y `DELETE` con `where` responden 403, tambien por la API local sin `overrideAccess`. Se edita y se borra de a uno; la subida en lote sigue.

Ninguna coleccion ni global usa el bloqueo de documentos de Payload (`lockDocuments: false`): su coleccion interna `payload-locked-documents` dejaba ver y pisar bloqueos de otras clientas. La migracion `20261215_010620_sin_bloqueo_de_documentos` quito las dos tablas.

## Permisos

Reemplazan a los dos roles fijos. Detalle y decisiones en `docs/auditoria/cambios/2026-12-feat-perfiles-y-permisos/`.

- **El catalogo vive en el codigo** (`apps/cms/src/permisos/modulos/`): 36 permisos, 23 de nivel clienta y 13 de nivel plataforma. `sitio.publicar` (requiere `sitio.editar`): publicar es todo lo que cambia lo que ve el publico. `productos.ver` y `productos.editar` (requiere `productos.ver` y `fotos.ver`), del proyecto 4b: la migracion que los dio de alta los sumo a todo perfil con `sitio.editar`. Doce son reservados (`perfiles.crear`, `perfiles.editar`, `perfiles.borrar`, `personas.asignarPerfiles`, `clientas.borrar` y los siete de cobros): los reparte solo un dueño. Los de cobros (proyecto 5, "lo de plata entra como reservado") son `cobros.ver`, `cobros.pagar`, `cobros.darDeBaja`, `cobros.administrar` (requiere `cobros.ver`), `cobros.confirmarTransferencias`, `precios.editar` y `cupones.editar`; los tres primeros son de nivel clienta. Toda regla de `suscripciones`, `cobros` y `revisiones-de-cobros` pasa `campoClienta`, y los libros (`cobros`, `avisos-de-pago`, `cambios-de-parametros`) no se borran ni se reescriben ni por el sistema.
- **Los perfiles viven en la base** (`perfiles`): un perfil agrupa permisos y una persona puede tener varios. Los iniciales son "Dueño de Axs", "Titular" y "Editora".
- **El alcance vive en la persona** (`alcance` y `clientas`): es lo que fija en que clientas vale cada permiso. El aislamiento entre clientas va aparte y ningun perfil lo saltea.
- **Una sola puerta.** Toda coleccion con datos de una clienta pasa por `permisos/acceso.ts` (`regla`, `reglaDeGlobal`). Un test falla si una coleccion nueva no esta clasificada. Una persona sin perfil o sin clienta queda inactiva y no puede nada.
- **Reglas en hooks** ademas del acceso: quien administra a otra no puede menos que ella (ser dueño cuenta como mas), nadie cambia sus propios perfiles ni edita uno que tiene, nunca queda una clienta sin Titular ni Axs sin Dueño, y el tope de personas por clienta. Un lote rechazado se revierte entero en `afterOperation`.
- **Registro de cambios:** todo cambio de perfiles, alcance o clientas de una persona y todo alta, cambio o borrado de un perfil deja una entrada en `cambios-de-acceso`, en la misma transaccion.
- **Comandos de servidor** (`payload run`, sin ruta HTTP): `cobros:conciliar` (cada hora: mira cada debito no cancelado, repite cancelaciones, completa pedidos cortados, recupera avisos perdidos y entrega los sucesos pendientes) y `cobros:avanzar` (cada dia: la secuencia de impago, las renovaciones por transferencia, los aumentos con su aviso y los reportes; es el unico que escribe las transiciones de estado); ninguno esta programado todavia (proyecto 8). Y `permisos:adoptar -- --dueno <correo>` hace dueño de Axs a esa persona y asegura los perfiles iniciales (tambien recupera a un dueño que quedo afuera), `permisos:clave-provisoria -- --correo <correo>` le pone una contrasena provisoria a esa persona y la imprime (para el dueño que olvida la suya), y `permisos:quitar-modelo-anterior` contrae la base local que maneja `push`. La cabecera de `apps/cms/src/scripts/quitar.ts` tiene el procedimiento.
- **Las migraciones se aplican en un solo lote**, y `migrate:down` revierte el lote entero (con los perfiles y el registro). Una base de migraciones no se adopta sin `NODE_ENV=production`.

## El panel

Payload sigue dando formularios, listas, ingreso, API y reglas de acceso; el panel por espacios pone encima navegacion, inicio, vistas y estilos propios, en espanol. Detalle en `docs/auditoria/cambios/2026-12-feat-panel-espacios/`.

- **Espacios.** El espacio Axs (para las personas de tipo `axs`) y uno por clienta. El elegido es una preferencia de Payload (`espacio`) que el servidor valida en cada pedido contra el alcance (`espacioDeLaPeticion`): una clienta borrada o fuera del alcance se ignora y vale el primer espacio. El espacio es presentacion: alimenta el `admin.baseFilter` de `medios`, `videos` y `usuarios`, la clienta por defecto de un archivo nuevo y el menu. Las reglas de acceso siguen decidiendo que ve cada persona.
- **Menu propio** (reemplaza el `Nav` de Payload): selector de espacio, buscador (⌘K o Ctrl+K), items segun los permisos, aviso del espacio de una clienta, cuenta, y se achica a iconos. En el celular, una barra arriba y los items abajo.
- **Vistas propias** (cada una comprueba su permiso con `exigirVista`, porque Payload no lo hace con las vistas propias): inicio de Axs y resumen de la clienta, Clientas y Personas (solo en el espacio Axs), Equipo y Fotos y videos (en el espacio de una clienta), la contrasena nueva, sin acceso y el olvido de la contrasena. Perfiles y Registro de cambios usan las listas de Payload; los permisos de un perfil se editan como tabla de casillas.
- **Contrasena provisoria.** Quien tiene `personas.editar` y puede administrar a otra persona (regla 7) le genera una provisoria desde su ficha (`POST /api/usuarios/:id/clave-provisoria`); se muestra una sola vez y cierra todas las sesiones de esa persona. Con la marca puesta, el servidor solo deja elegir la nueva (`POST /api/usuarios/clave-nueva`, al menos 10 caracteres y distinta de la provisoria) o salir: toda regla del motor niega, no entra al panel y no renueva la sesion. Vence segun el parametro `horasDeClaveProvisoria`. Las preferencias de interfaz de la propia persona quedan fuera de esa regla.
- **Editor del sitio (parte 2 del panel).** El documento de `sitios` se edita en cinco pestanas por parte (Secciones, Contacto y enlaces, Colores y movimiento, Bandera, Buscadores; un `tabs` de Payload sin nombre, la forma del dato no cambia), con el sitio al costado que cambia mientras se escribe y se abre solo la primera vez. Cada seccion de la lista muestra su nombre y su primera foto. La paleta y los iconos se eligen viendolos (`ElegirPaleta` y `ElegirIcono`, campos propios sobre el `select` de siempre: la regla de que la clave sea del molde sigue en el servidor). Los atajos del resumen de cada cliente («Cambiar la portada», «Cambiar los colores», etc.) abren la pestana que corresponde. Un video muestra su miniatura en la lista, el cajon de eleccion y la biblioteca. Quien edita sin `sitio.publicar` ve que sus cambios quedan guardados y los publica quien tiene el permiso.

Las tablas `mantenimientos` y `pagos` del modelo original de `docs/esquema.sql` se quitaron con el proyecto 5: sus papeles los cumplen `suscripciones` y `cobros`.

## El contrato DTO

`packages/cms-client/src/contrato.ts` define `ContenidoDeSitio` (Zod). Es la **fuente unica de verdad** del DTO. El CMS no define su propia forma; se adapta al contrato. Tiene `slug`, `ajustes` (nombre, paleta, estilo de animacion, direccion del sitio, WhatsApp, SEO, bandera vigente o nula, cabecera y pie con enlaces libres) y `secciones`: solo las visibles, en orden, como union discriminada por `tipo` con un esquema por tipo (`{ id, tipo: "faq", variante: "acordeon" | "abierta", titulo, items }`). Una variante desconocida falla en el borde. Las exclusivas de un molde tienen su carpeta (`catalogo/sabrina/`). Las secciones de productos traen cada producto armado (nombre, casa, genero y familia con su etiqueta, notas, presentaciones con su precio y la foto), y todo precio trae su promocion solo si esta vigente: el CMS decide la vigencia hasta el fin del dia en hora de Argentina y manda el dia como `AAAA-MM-DD`; el sitio no calcula fechas. Las secciones de lujo traen su clave de material y el sitio la busca en su manifiesto. Las claves del catalogo (`@axs/cms-client/claves` y `/moldes`) no importan Zod ni React: las usa tambien el navegador del panel.

Los endpoints de cobros (proyecto 5), sin sesion salvo los del panel:

- `GET /api/cobros/precios` y `POST /api/cobros/cotizar`: lo que consumen el sitio de Axs (proyecto 7) y el alta (proyecto 6). Nunca aceptan un monto del navegador; `cotizar` tiene un tope de cupones fallidos por hora.
- `GET /api/cobros/estado/<referencia>`: el estado de un pago para la pantalla de vuelta del checkout; no devuelve ningun dato de la clienta.
- `POST /api/cobros/avisos/mercado-pago`: la firma HMAC se verifica antes de mirar el limite; el aviso se guarda antes de contestar y el estado siempre se consulta a Mercado Pago.
- `POST /api/cobros/arrepentimiento` y `GET`/`POST /api/cobros/arrepentimiento/<token>`: el boton de arrepentimiento sin sesion. El `GET` muestra y no cambia nada; el `POST` confirma.
- `/api/cobros/panel/...`: las acciones del panel (pagar ahora, cambiar el medio, comprar una seccion, informar, confirmar y rechazar una transferencia, baja, descarga, arrepentimiento y las de Axs: cobro, plan, cortesia, revision, reembolso, factura, borrar el contenido). Cada una pide JSON y su permiso.

Los endpoints de sitios, todos por `slug` del cliente:

- `GET /api/sitios/<slug>/contenido`: lo publicado, con limite de peticiones por direccion. Sin ninguna version publicada, 404. Con la cabecera `X-Vista-Previa` y un token valido, el ultimo borrador, sin cache.
- `GET /api/sitios/<slug>/abrir-vista-previa`: la ruta a la que apunta el boton «Vista previa» del panel. Mira la sesion, firma un token propio de vida corta y redirige al sitio.
- `POST /api/sitios/<slug>/vista-previa`: la vista al costado. Recibe los datos sin guardar (hasta 512 KB), toma `clienta` y `molde` de lo guardado, nunca usa un archivo de otro cliente y responde el contrato armado y los avisos de lo que impediria publicar. Limite por persona.

Un borrador puede quedar incompleto; las reglas de contenido corren en hooks de la coleccion y valen tambien por la API: en cada guardado las que protegen el dato (solo lo que ofrece el molde, iconos de la lista, enlaces `https://`, largos maximos, archivos del cliente) y, solo al publicar, las que piden algo completo (obligatorias, un tipo una vez, lo que va primero, no mas de dos secciones visibles seguidas de la misma familia de diseno, el minimo de cada lista, una sola propuesta o un solo enlace destacado). Los moldes genericos suman tres al publicar: no mostrar mas secciones que sus lugares (los del parametro mas los adicionales del cliente), ninguna foto faltante y ningun texto de ejemplo de la plantilla, en las secciones visibles y en los ajustes. El molde de perfumes suma las suyas: un catalogo necesita al menos un producto activo, y ningun producto del cliente puede conservar un texto de un producto de ejemplo. En cada guardado, un destacado o una diapositiva solo nombra productos del cliente del sitio y una clave de material solo puede ser del molde; sumar o quitar una seccion de lujo, o cambiar lo que arma Axs en ella, pide `clientas.editar`. Las tres primeras valen por todo camino que publica (crear publicando, guardar con `_status: "published"`, un `PATCH` sin `draft=true`). En lo publicado una foto nunca sale nula; solo la vista previa la deja nula y el sitio dibuja la silueta. Detalle en ADR-005 y en `docs/auditoria/cambios/2027-01-feat-molde-marca-personal/`.

## Tests y CI

La suite vive en `apps/cms/tests/` y se corre con `pnpm test` desde la raiz. Con el proyecto 5 el CMS llega a 4318 tests (la suite completa, sola, el 2026-12-28). Eran 2691 tests en 135 archivos, mas los de los paquetes `cms-client` (174) y `secciones` (555), la aplicacion generica (198), el sitio de Sabrina (159) y el de Casa Benitez (119), contados el 2026-12-21; Casa Benitez se quito el 2026-12-28 con sus tests. Detalle y razones en ADR-004.

- **Contra un Postgres real.** Al empezar la corrida se crea una base plantilla y se le corren las migraciones reales; cada archivo de test clona su propia base y tiene su propia carpeta de medios. Nunca se toca la base de desarrollo ni `apps/cms/media`.
- **Dos capas.** La API local de Payload con el control de acceso encendido, y los handlers reales de las rutas llamados sin levantar servidor, para lo que solo vive en HTTP (tope de tamano, formatos, alta de usuarios).
- **Que cubre.** Aislamiento entre clientas, un par de tests por cada permiso del catalogo, personas, perfiles y registro de cambios, las migraciones de perfiles con usuarios cargados (subir, bajar y volver a subir), los dos comandos de servidor, escrituras sin sesion, medios, videos, alta de usuarios e inicio de sesion, el contenido de `sitios` (reglas de cada guardado y de publicacion, efecto de cada operacion, versiones, endpoints y vista previa) comparado contra el contenido de referencia, la mudanza desde el global (migracion) y la carga inicial. Del proyecto 4b: los productos entre clientes por REST y por la API local, un bloque que nombra un producto ajeno (guardado saltando la regla) en lo publicado, la vista previa y la vista al costado, la promocion alrededor de la medianoche de Argentina con el servidor en UTC, que ningun producto de ejemplo llegue al publico, quien arma el lujo y las vueltas atras de cada migracion del molde con datos cargados.
- **Que cubre del panel.** Las decisiones del panel que no necesitan navegador (menu, buscador, tabla de permisos, frases del registro, espacio y filtro) son funciones puras o del servidor con su test, y las vistas propias se llaman en los tests con `next/navigation` simulado.
- **Que cubre de los sitios.** Los tests de `packages/secciones`, de la aplicacion generica y del sitio de Sabrina (sin navegador, algunos con `happy-dom`): que ninguna seccion escriba un color, un texto visible o una fuente, que el cliente liviano no arrastre Zod, el contraste de cada paleta y el movimiento. Que se vea igual se comprueba con capturas comparadas pixel a pixel (`sites/influencers/sabrina/pruebas/capturas/`), a mano, no en el CI.
- **Que no cubre.** El panel en el navegador y el aspecto del sitio en el CI. El panel se probo a mano en un navegador el 2026-12-13, el 2026-12-14, el 2026-12-15 y, para el editor del sitio, la vista al costado, los selectores y las miniaturas, el 2026-12-17 (`docs/auditoria/cambios/2026-11-chore-actualizar-dependencias/`, `docs/auditoria/cambios/2026-12-feat-perfiles-y-permisos/`, `docs/auditoria/cambios/2026-12-feat-panel-espacios/` y `docs/auditoria/cambios/2026-12-feat-biblioteca-de-secciones/`).
- **CI.** `.github/workflows/ci.yml` corre typecheck, lint, tests y build del CMS en cada pull request y en cada push a `develop` y `main`. La auditoria de dependencias corre en un job aparte que tambien bloquea; los avisos aceptados se declaran uno por uno en el `package.json` de la raiz.

## Restricciones del sistema

- **Contenido nunca hardcodeado:** todo el contenido visible del sitio viaja por la API. Si algo obliga a hardcodear en un componente, es un defecto de arquitectura.
- **Firma de `obtenerSitio(slug)` estable:** el sitio no cambia cuando cambia el CMS. El contrato Zod (`ContenidoDeSitio`) es el punto de desacoplamiento.
- **Ningun componente escribe un color, un texto visible ni el orden de las secciones.** Los colores son variables de una paleta, los textos llegan del CMS y el orden es el de la lista. Una seccion de catalogo nunca nombra una fuente: usa `var(--fuente-titulos)` y `var(--fuente-texto)`. Tests de cada paquete lo hacen cumplir.
- **Lo que el diseno no puede mostrar, el servidor no lo guarda.** El panel muestra solo lo que ofrece el molde, pero la regla es del servidor y vale tambien por la API.
- **Un sitio que usa `packages/secciones` pone las fuentes, los radios, la paleta, los iconos y el margen de los anclas.** La lista esta en el `README.md` del paquete y un test la vigila. La aplicacion generica lo pone una vez para todos sus sitios.
- **Tokens del catalogo.** Una paleta de un molde generico escribe solo los tokens que piden las secciones de catalogo y los basicos (`TOKENS_DEL_CATALOGO`, 32, que salen de una base de 24 valores); los otros de `TOKENS_DE_PALETA` son de las exclusivas de Sabrina. Un test falla si una seccion de catalogo pide un token que no esta en la lista.
- **Una paleta oscura en todo sitio.** Cada molde generico y cada sitio a medida ofrecen al menos una (en marca personal, Noche; en perfumes, Oud; en Sabrina, Cacao; en decants, Noche). Un test lo hace cumplir.
- **Un molde generico no usa exclusivas.** `armarMolde` falla al cargar si un molde generico lista una seccion exclusiva o de lujo, un tipo sin variantes, una obligatoria repetida o un minimo imposible.
- **El lujo nunca llega a un molde generico, por construccion.** Frame-sequence, canvas y video por tramos son solo de las secciones de lujo del plan a medida. Ademas de `armarMolde`, la regla 1 de cada guardado no deja sumarlas a un sitio generico (tampoco a Axs), salen por su propia entrada (`@axs/secciones/lujo`) y un test de la aplicacion generica falla si algo suyo la importa (ADR-007).
- **El material de lujo no entra al CMS ni a git.** El bloque guarda una clave; el sitio a medida tiene el manifiesto y las sumas, trae el material con `lujo:traer` y su build se frena si `public/lujo/` no coincide con las sumas. Sin material, la seccion se dibuja en su version estatica (ADR-007).
- **Productos entre clientes.** Toda regla de acceso de `productos` pasa `campoClienta` (un test falla si se olvida) y toda busqueda de productos para un sitio filtra por el cliente del sitio leido de la base, nunca por un id que venga en un bloque ni por lo que mande el navegador.
- **Multi-tenant con aislamiento por access control de Payload** (Fase 1). Row-Level Security a nivel PostgreSQL esta diferida (opcional en `docs/esquema.sql`).
- **Sin modelo generico en runtime:** el panel usa una coleccion con bloques tipados, no JSON crudo ni `tipos_seccion`. Ver ADR-005 (reemplaza al ADR-002).
- **Test primero.** Desde 2026-11-25 todo cambio del CMS se hace con test primero. Los tests describen comportamiento y no nombran roles: los nombres de rol aparecen solo en `apps/cms/tests/soporte/fabricas.ts`.
- **Formatos de archivo.** Cada biblioteca tiene su lista: `Medios` acepta solo imagenes y `Videos` solo MP4. Esas listas son la unica barrera contra archivos no validos (SVG, archivos disfrazados). No se quitan ni se amplian sin revisar ese punto. Payload decide mirando el contenido del archivo, no el tipo que declara quien lo sube.
- **Reemplazar un archivo en uso.** Al editar una foto o un video con un archivo nuevo, Payload borra el archivo anterior antes de validar el resto de los campos: si la edicion se rechaza, el archivo publicado se pierde. Para cambiar un archivo en uso se sube uno nuevo y se lo elige en el contenido.
- **La carpeta de videos existe desde el arranque.** El CMS crea `media/videos` al iniciar. Cualquier comando que arranque Payload fuera de los tests necesita `MEDIA_DIR` si no tiene que escribir en la carpeta real.
- **Dependencias.** Versiones exactas y con al menos dos semanas de publicadas. La auditoria se revisa cada dos semanas.
- **Permisos, no roles.** Ninguna comprobacion nueva pregunta por un rol fijo: pregunta por un permiso (`puede(persona, clave)`). Las operaciones internas dicen quien opera: una persona o el actor de sistema; sin ninguna de las dos, un cambio en `usuarios` se rechaza.
- **Operaciones internas.** Desde Payload 3.90, guardar el contenido de un sitio por la API interna valida los filtros de sus campos con el control de acceso encendido. Toda operacion interna que guarde contenido tiene que indicar quien opera (hoy, la carga inicial). El alta automatica de sitios va a necesitar lo mismo. Las reglas de datos de `sitios` no tienen exentos: valen tambien para el actor de sistema.
- **El despliegue de los sitios.** El proxy inverso conserva `Host` (la aplicacion generica decide el sitio por el host), ningun registro guarda la direccion de `/vista-previa?token=` y una CDN respeta `Cache-Control`. El CMS se despliega primero y los tres sitios enseguida, juntos (D71, D72 y el README del molde de marca personal, «Despliegue»).
- **El panel carga codigo externo.** El editor de JSON del panel se descarga de jsDelivr al abrirse. Importa para la politica de contenido al publicar.

## Estado actual y roadmap

| Fase | Estado | Descripcion |
|---|---|---|
| Fase 1 | Completada (2026-06-22) | CMS levantado, Sabrina como primer tenant, endpoint `/api/sitios/sabrina` funcionando (hoy reemplazado por `/api/sitios/<slug>/contenido`, ADR-005), sitio cableado al fetch real. |
| Fase 2.1 | Completada (2026-06-24) | Baseline de migraciones de produccion y hardening del CMS: authz multi-tenant en colecciones, campos y global; endpoint publico con rate limit y errores sin detalle. Expediente: `docs/auditoria/cambios/2026-06-chore-hardening-cms-deploy/`. |
| Fase 2.2 | En pausa (2026-11-25) | Deploy. Hecho: Dockerfiles multi-stage del CMS y de Sabrina, `compose.local.yaml` para levantar ambos en local. Falta: compose de produccion, VPS + Coolify, dominio. Se retoma como proyecto 8 del roadmap nuevo. |

**Roadmap desde 2026-11-25.** El modelo de negocio cambio (`docs/modelo-de-negocio.md`) y reemplaza a las fases 2.3 y 3 anteriores. Se construye el producto completo y se publica al final.

| # | Proyecto | Estado | Descripcion |
|---|---|---|---|
| 1 | Tests del CMS | Completado (2026-11-25) | Suite de 97 tests contra Postgres real, CI y test primero encendido. Expediente: `docs/auditoria/cambios/2026-11-test-cms-suite/`. CI en verde en GitHub; en revision en el PR #2. |
| 2 | Perfiles y permisos | Completado (2026-12-14), rama `feat/perfiles-y-permisos`, sin subir (falta el visto bueno para subirla). Expediente: `docs/auditoria/cambios/2026-12-feat-perfiles-y-permisos/` | Motor de permisos (permiso, perfil, varios perfiles por usuario) en lugar de los roles fijos `super_admin` y `tenant_editor`: catalogo en el codigo, perfiles en la base, alcance en la persona, registro de cambios y dos comandos de servidor. Los permisos reservados los reparte solo un dueno. El aislamiento por clienta se mantiene aparte. 746 tests, revision de la rama completa y reglas rotas a proposito. |
| 2b | Panel por espacios | Parte 1 cerrada (2026-12-15); parte 2 construida con el proyecto 3 (2026-12-17) y en verificacion igual que el proyecto 3, rama `feat/biblioteca-de-secciones`, sin subir. Expediente: `docs/auditoria/cambios/2026-12-feat-panel-espacios/` y `docs/auditoria/cambios/2026-12-feat-biblioteca-de-secciones/` | El panel se organiza por espacios (uno de Axs y uno por cliente), en espanol y con la marca de Axs, con biblioteca unica de fotos y videos, perfiles como tabla de casillas y contrasena provisoria con cambio obligatorio. La parte 2 es el editor del sitio en pestanas con la vista al costado, la paleta y los iconos que se eligen viendolos, las miniaturas de los videos y el minimo de 10 caracteres de la contrasena por todos los caminos. |
| 3 | Biblioteca de secciones | Construido y revisado; falta el visto bueno de Fabricio a las capturas (codigo terminado el 2026-12-17, verificado de punta a punta y revisado el 2026-12-18), rama `feat/biblioteca-de-secciones` sobre `feat/panel-espacios`, sin subir. Tambien falta su respuesta a las decisiones delegadas (lista al final del ADR-005 y en el `## Cierre` del expediente); recien con eso pasa a completado. Expediente: `docs/auditoria/cambios/2026-12-feat-biblioteca-de-secciones/` | La coleccion `sitios` con secciones en bloques tipados, catalogo y moldes en codigo, reglas de cada guardado y de publicacion, el permiso `sitio.publicar`, borrador, vista previa, publicacion y versiones; `packages/secciones` con las secciones compartidas, las paletas como variables y los estilos de animacion; y el sitio de Sabrina rehecho encima, que el publico ve igual. Se quitaron el global `sitio-sabrina`, `/api/sitios/sabrina`, el contrato viejo y `clientas.theme`. ADR-005 reemplaza al ADR-002. |
| 4 | Molde de marca personal | Cerrado (2026-12-21): construido, verificado de punta a punta y con la revision de la rama completa cerrada; falta el visto bueno de Fabricio a las capturas y a las decisiones delegadas (lista en el `## Cierre` del expediente). Rama `feat/molde-marca-personal`, sin subir. Expediente: `docs/auditoria/cambios/2027-01-feat-molde-marca-personal/` | El molde `marcaPersonal` (13 tipos, 4 paletas con una oscura, una pareja tipografica), seis secciones de catalogo nuevas (portada, galeria, enlaces, cifras, propuestas, contenidos), siluetas para las fotos que faltan, plantilla con textos a reemplazar, lugares por molde (parametro) y adicionales por cliente, los tokens del catalogo y la aplicacion generica por subdominio con su vista previa y su muestrario. |
| 4b | Molde de perfumerias | Cerrado en su version estatica (2026-12-21): construido, verificado de punta a punta y con la revision de la rama completa cerrada; falta el material de lujo (la tarea 14, en pausa hasta que llegue) y el visto bueno de Fabricio. Misma rama `feat/molde-marca-personal`, sin subir. Expediente: `docs/auditoria/cambios/2027-01-feat-molde-perfumerias/` | La coleccion `productos` con sus dos permisos (ADR-006), el precio promocional en todo precio, el molde `perfumes` (14 tipos, 3 paletas con una oscura, Bodoni Moda y Jost, plantilla con seis productos de ejemplo), las secciones catalogo, destacados, promociones y local, el sitio de muestra Perfumeria Acosta en la aplicacion generica, las dos secciones de lujo con su version estatica y su material fuera del CMS (ADR-007), y Casa Benitez, la demo a medida (se quito el 2026-12-28: el lujo paso al molde de decants). Entra en el lanzamiento (2026-12-13); el lujo, solo si pasa la prueba del material. |
| 4c | Sitio de decants | Construido y verificado de punta a punta (2026-12-27). Desde el rediseño (`docs/auditoria/cambios/2027-01-feat-rediseno-de-sitios/`, D4) su molde ofrece la pasarela y el producto estrella, que se ven estáticos mientras no haya material; falta el visto bueno de Fabricio a las capturas y a las decisiones marcadas «a confirmar». Misma rama `feat/sitio-decants`, sin subir. Expediente: `docs/auditoria/cambios/2027-01-feat-sitio-decants/` | El molde `decants` (a medida, dos paletas con una oscura, DM Serif Display y Hanken Grotesk) y su sitio `sites/perfumerias/decants`; los campos nuevos del producto (para cuando, notas simples, numero de botella y foto de prueba) y la marca `esIlustrativa` de las fotos; genero y familia opcionales por molde; el catalogo con grupos de filtros configurables, ficha extendida, el marcador `{casa}` en el mensaje de WhatsApp y las presentaciones sin precio ocultas; la leyenda de foto ilustrativa en toda seccion que dibuja un producto; tres exclusivas (Que es un decant, Combos, Como pedir); y, en la pasarela de lujo, el cuadro de inicio y la nota. La pasarela queda fuera del molde hasta que haya material filmado. |
| 5 | Suscripciones y cobros | Construido y revisado (2026-12-28), rama `feat/suscripciones-y-cobros` sobre `feat/sitio-decants`, sin subir. Falta la prueba en el modo de prueba de Mercado Pago, que hace Fabricio con sus cuentas de prueba (paso 1 a 7c de `docs/auditoria/cambios/2027-01-feat-suscripciones-y-cobros/prueba-en-modo-de-prueba.md`), y su visto bueno a las decisiones delegadas (D2 a D90) | Planes, extras, cupones, cobro automatico (un debito por suscripcion) y por transferencia, secuencia de impago, baja y arrepentimiento, conciliacion, reportes y el panel de Axs. Expediente: `docs/auditoria/cambios/2027-01-feat-suscripciones-y-cobros/`. ADR-008. Los comandos `cobros:avanzar` y `cobros:conciliar` los programa el proyecto 8 y no se cobra de verdad antes. |
| 6 | Alta con vista previa | Pendiente | Formulario, sitio generado, pago, accesos por correo, primeros pasos. |
| 7 | Sitio de Axs | Pendiente | Vidriera con planes y embudo. |
| 8 | Publicacion | Pendiente | Deploy de produccion, subdominios por sitio, dominios propios. Continua `docs/auditoria/cambios/2026-11-chore-deploy-docker/`. |

Entre el proyecto 1 y el 2 se hizo la actualizacion de dependencias (cerrada el 2026-12-13, subida el 2026-12-14 como PR #3 con el CI en verde): Payload 3.93.0 y Next 16.4.6, auditoria limpia y bloqueando, la carga inicial arreglada y el panel con su hoja de estilos. Expediente: `docs/auditoria/cambios/2026-11-chore-actualizar-dependencias/`.

Tambien se sumo la pasarela de reels del sitio de Sabrina (cerrada el 2026-12-13, subida el 2026-12-14 como PR #4 con el CI en verde), la primera seccion de lujo del plan a medida: la coleccion `videos`, el bloque `reels` y la seccion en el sitio. Expediente: `docs/auditoria/cambios/2026-12-feat-sabrina-pasarela-reels/`.

Regla transversal: las decisiones de negocio (precios, plazos, limites) son parametros editables desde el panel de Axs; cada proyecto declara los suyos.

## Decisiones de arquitectura

Ver `docs/arquitectura/decisions/`:
- ADR-001: Endpoint custom vs. API REST nativa de Payload (la ruta `/api/sitios/sabrina` la reemplaza el ADR-005)
- ADR-002: Colecciones/globals tipados vs. modelo generico `tipos_seccion` + `secciones` JSON (reemplazado por el ADR-005)
- ADR-003: Versiones pineadas de Payload y gestion de peers
- ADR-004: Tests de integracion contra un Postgres real, con una base por archivo
- ADR-005: Sitios como coleccion con secciones en bloques tipados, sobre un catalogo y unos moldes en codigo
- ADR-006: Los productos son una coleccion por cliente que se publica al guardar
- ADR-007: El material de las secciones de lujo vive fuera del CMS y de git, con un manifiesto en el sitio
- ADR-008: Los cobros pasan por un puerto de proveedor de pagos con Mercado Pago como adaptador (sin SDK, debito sin plan, libro de avisos)
