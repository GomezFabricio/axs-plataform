# Tareas: Molde de perfumerías

**Cambio:** `2027-01-feat-molde-perfumerias`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo
> ejecute lee antes `diseño.md`, `decisiones.md` y `README.md` de esta carpeta, `CLAUDE.md`, y los
> expedientes de la biblioteca de secciones (proyecto 3) y del molde de marca personal (proyecto 4),
> cuyos planes este continúa. Para ejecutarlo con agentes: superpowers:subagent-driven-development,
> tarea por tarea, con una revisión después de cada una.

**Objetivo:** una perfumería carga sus productos con precios y promociones y su sitio genérico los
muestra en catálogo, destacados y promociones; las dos secciones de lujo existen para los moldes a
medida, con versión estática; y Casa Benítez, el sitio de demostración, las muestra con el material
especificado y medido.

**Arquitectura:** la colección `productos` (por cliente, sin borrador) en `apps/cms`, con dos
permisos del motor del proyecto 2. El endpoint de contenido del proyecto 3 arma los productos de las
secciones, filtrando siempre por el cliente del sitio (campo `clienta`). Las secciones de perfumes van en
`packages/secciones/src/catalogo/`, las de lujo en `packages/secciones/src/lujo/` y se registran solo
en sitios a medida. Casa Benítez es una aplicación a medida en `sites/perfumerias/casa-benitez/`
con su molde; su material de lujo vive fuera de git y llega con un comando que verifica sumas.

**Stack:** el del proyecto 3, o el que haya quedado al cerrar el proyecto 4.

**Diseño:** `diseño.md` de esta carpeta (gana sobre este plan cuando no coinciden) y `decisiones.md`.

## Fases

- **Fase 1, tareas 1 a 6: productos y molde en el CMS.** Al terminar la 6, el CMS guarda productos
  con promociones, crea y publica sitios de perfumes con las secciones de catálogo que ya existen,
  y acepta secciones de lujo solo en moldes a medida.
- **Fase 2, tareas 7 a 10: el diseño del molde.** Paletas, tipografía y las cuatro secciones nuevas,
  en la aplicación genérica y su muestrario.
- **Fase 3, tareas 11 a 15: el lujo y la demo.** Las dos secciones de lujo, el sitio de Casa Benítez,
  la producción y la prueba del material, documentos y verificación.

Cada tarea dice cuánto juicio pide: **mecánico**, **integración** o **diseño**. La tarea 14 es
además **producción**: la hace Axs con la herramienta de IA, no un agente de código.

## Lo que este plan supone de los proyectos 3 y 4

Corre con los dos cerrados y fusionados. Del proyecto 3, los nombres listados en "Lo que este plan
supone del proyecto 3" del plan del proyecto 4, más `impedirBorrarArchivoEnUso`,
`archivosDeLaClientaDelSitio`, `asignarClientaDelArchivo`, `accesoArchivosDeClienta`, la función de
vencimiento de la bandera y el arnés `CASOS`/`CasoDePermiso` de `permisos-por-clave.test.ts`. Del
proyecto 4: `PlanDelMolde`, `MOLDE_MARCA_PERSONAL`, `campoPrecio`, `PrecioSchema`, `Precio`,
`textosDePrecios`, `MedioOSiluetaSchema`, `ImagenOSilueta` y `Silueta`, `Plantilla`, `reemplazar`,
`aplicarPlantilla`, `textosDeEjemploSinCambiar`, `llenarConLaPlantilla`, `ContextoDePublicacion`,
`lugaresDeMolde`, `LUGARES_INICIALES`, `resolverSlug`, `TIPOGRAFIAS`, el muestrario y sus fixtures,
y `SLUGS_RESERVADOS`.

**Confirmar en el código antes de empezar** (tarea 1): cada nombre con su firma; si cambió, se usa el
nuevo y se anota en `decisiones.md`; si falta una pieza, se detiene y se informa.

## Restricciones globales

Valen las del plan del proyecto 3 y las del proyecto 4, con estos cambios:

- **Ninguna dependencia nueva**, tampoco para video o canvas: `<video>`, `<canvas>` y
  `requestAnimationFrame` son del navegador. El sitio de la demo usa las mismas versiones exactas
  que el de Sabrina. `ffmpeg` y `cwebp` son herramientas de la computadora de Axs para producir el
  material (tarea 14), no dependencias del repo, y ningún test ni build las pide.
- **Puertos de verificación:** 3101 el CMS, 3102 la aplicación genérica, 3103 Casa Benítez.
- **El material de lujo no se commitea:** `sites/perfumerias/casa-benitez/public/lujo/` va en
  `.gitignore`. Se commitean el manifiesto y las sumas.
- **Aislamiento:** toda regla de acceso de `productos` pasa `campoClienta`, y un test falla si se
  olvida. Toda búsqueda de productos para un sitio filtra por el cliente del sitio, nunca solo por un
  id que venga en un bloque.
- **Tareas de diseño:** capturas del muestrario (procedimiento del proyecto 4) o de la demo, que
  Fabricio aprueba antes de fusionar, en `.superpowers/sdd/capturas/perfumerias/<tarea>/`; y la
  comparación de capturas de Sabrina en cero diferencias cuando se toca `packages/secciones`.

## Foco de revisión

1. **Productos entre clientes:** `GET /api/productos` no trae los de otro cliente;
   `GET /api/productos/<id>` de otro da 403 o 404; `PATCH` y `DELETE` de otro, 403 o 404 sin cambio;
   `POST` con `clienta` de otro queda asignado a la propia; `PATCH` de `clienta` no la cambia. Lo
   mismo con la API local y `overrideAccess: false`. Tarea 2.
2. **Un bloque que nombra un producto ajeno** (guardado con la API local saltando el hook, para
   simular un dato corrupto): el endpoint no lo entrega. Tarea 4.
3. **La promoción alrededor de la medianoche de Argentina** con el servidor en UTC: vence el día D,
   se ve el D a las 23:59 de Argentina, no el D+1 a las 00:00. Tarea 3.
4. **Productos de ejemplo:** un sitio publicado por el actor de sistema saltando la regla igual no
   los entrega en lo público. Tarea 5.
5. **Lujo:** la dueña oculta y mueve la pasarela (200), no cambia sus diapositivas (sin cambio) ni la
   quita (403); un sitio genérico no la suma (regla 1). Tarea 6.

## Decisiones del plan

- **DP1. Variantes:** `catalogo`: `grilla`, `lista`; `destacados`: `protagonista`, `tira`;
  `promociones`: `precios`, `vitrina`; `local`: `fotoYDatos`, `datos`; `pasarelaDeProductos`:
  `escenario`; `productoEstrella`: `secuencia`.
- **DP2. Familias:** `catalogo.grilla` productos; `catalogo.lista` listaDePrecios;
  `destacados.protagonista` imagenYTexto; `destacados.tira` tira; `promociones.precios`
  listaDePrecios; `promociones.vitrina` galeria; `local.fotoYDatos` imagenYTexto; `local.datos`
  datos; las dos de lujo, escenario.
- **DP3. Claves desde el principio, molde de a poco,** como DP3 del proyecto 4. `MOLDE_PERFUMES`
  nace con la portada y las secciones de catálogo que ya existen y le sirven, y la paleta `azahar`;
  cada tarea de diseño suma lo suyo.
- **DP4. Vocabulario de producto** en `catalogo/productos.ts`: `GENEROS`, `FAMILIAS_OLFATIVAS`,
  `ETIQUETAS_DE_GENERO`, `ETIQUETAS_DE_FAMILIA_OLFATIVA`.
- **DP5. Mensaje de consulta:** `mensajeDeConsultaPara(plantilla: string, producto: string,
  presentacion: string): string` en `packages/secciones/src/acciones.ts`, y la acción de WhatsApp con
  ese mensaje por `enlaceDeAccion`.
- **DP6. Versión estática:** `debeSerEstatica(entrada: { seMueve: boolean; ahorroDeDatos: boolean;
  tipoDeConexion: string | null; hayMaterial: boolean }): boolean` en
  `packages/secciones/src/lujo/estatica.ts`, pura y probada; el componente le suma el tiempo de
  espera de 4 segundos.
- **DP7. Manifiesto:** `ManifiestoDeLujo = Readonly<Record<string, MaterialDePasarela | MaterialDeSecuencia>>`
  en `packages/secciones/src/lujo/tipos.ts`, con rutas relativas a `/lujo/`. El registro de lujo se
  arma con `crearRegistroDeLujo(manifiesto)`.
- **DP8. Productos en la base:** colección `productos`, con `dbName` corto donde la tabla de
  presentaciones pase de 63 caracteres.

### Mensajes

Los de la sección 10 del diseño, exactos. Además:

| Caso | `path` | Mensaje |
|---|---|---|
| Producto fuera del molde (lista de destacados con un id que no existe) | ruta del campo | `Ese producto no existe.` |
| Parámetro de máximo | `maximoDeProductos` | `El máximo de productos va de 1 a 2000.` |

---

## Fase 1: productos y molde en el CMS

### Task 1: Claves del molde de perfumes, de producto y de lujo

**Juicio:** integración.

**Files:**
- Modify: `packages/cms-client/src/catalogo/claves.ts`, `moldes.ts`, `index.ts`
- Create: `packages/cms-client/src/catalogo/productos.ts`, `catalogo/perfumes/molde.ts`
- Modify: `packages/secciones/src/paletas/index.ts`; Create: `paletas/perfumes.ts` (`azahar` con los
  valores de partida)
- Modify: `packages/cms-client/tests/catalogo.test.ts`

**Interfaces:**
- Produces: los tipos `catalogo`, `destacados`, `promociones`, `local` en `TIPOS_DE_CATALOGO`;
  `TIPOS_DE_LUJO = ["pasarelaDeProductos", "productoEstrella"] as const`; variantes (DP1) y familias
  (DP2); `Familia` suma `"productos" | "listaDePrecios" | "datos" | "escenario"`; paletas `azahar`,
  `iris`, `oud`; `ETIQUETAS_DE_TIPO.sobreMi = "Presentación"` (D11); `CLAVES_DE_MOLDE` suma `perfumes`.
- Produces, en `moldes.ts`: `esTipoDeLujo(tipo): boolean`; `armarMolde` rechaza un tipo de lujo en un
  molde genérico con el mensaje de la tabla.
- Produces: `MOLDE_PERFUMES` (DP3).
- Produces, en `productos.ts`: DP4.

- [ ] **Step 1: Confirmar los nombres de los proyectos 3 y 4.**
- [ ] **Step 2: Tests, en rojo:** `las variantes y familias son las de DP1 y DP2`, `un molde genérico
  no puede usar una sección de lujo` (con mensaje), `uno a medida sí`, `el molde de perfumes nace
  como dice DP3`, `cada género y familia tiene etiqueta sin em-dash`, `la etiqueta de sobreMi es
  Presentación`.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar.**
- [ ] **Step 5: Verde y suite completa.** Run: `pnpm test`. Los tests de mensajes del proyecto 3 que
  nombran «Sobre mí» se actualizan, cada uno nombrado en el informe.
- [ ] **Step 6: Validar rompiendo:** quitar el rechazo del lujo; una familia sin etiqueta.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms-client): claves del molde de perfumes, de producto y de lujo`

---

### Task 2: La colección `productos`

**Juicio:** integración, de riesgo alto (aislamiento).

**Files:**
- Create: `apps/cms/src/collections/Productos.ts`, `apps/cms/src/permisos/modulos/productos.ts`
- Modify: `apps/cms/src/permisos/catalogo.ts`, `apps/cms/payload.config.ts`,
  `apps/cms/src/collections/archivosDeClienta.ts` (la guardia mira `productos`),
  `apps/cms/src/globals/Parametros.ts` (`maximoDeProductos`), `apps/cms/src/panel/` (la colección
  aparece en el espacio del cliente, junto a "Sitio")
- Create: migraciones `<fecha>_productos_permisos` (valores nuevos del enumerado de permisos y su
  alta en los perfiles con `sitio.editar`) y `<fecha>_productos` (tablas)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`,
  `apps/cms/tests/soporte/fabricas.ts`, el arnés `permisos-por-clave.test.ts` (`CASOS`)
- Create: `apps/cms/tests/integracion/productos.test.ts`

**Interfaces:**
- Produces: `PERMISOS_PRODUCTOS` (`productos.ver`, `productos.editar` con `requiere: ["productos.ver",
  "fotos.ver"]`, nivel `clienta`, no reservados).
- Produces: `Productos` con los campos de la sección 3 del diseño (`presentaciones[].precio` con
  `campoPrecio`), acceso:
  ```ts
  read: regla("productos.ver", { campoClienta: "clienta" }),
  create: regla("productos.editar"), // el cliente lo asigna el hook, como en las fotos
  update: regla("productos.editar", { campoClienta: "clienta" }),
  delete: regla("productos.editar", { campoClienta: "clienta" }),
  admin.hidden: ocultarSinPermiso("productos.ver"),
  ```
  Hooks: la asignación del cliente con el mismo patrón que `asignarClientaDelArchivo`; la foto es de
  el cliente del producto (también en cada guardado); `Un producto visible necesita foto...` salvo
  `deEjemplo`; el máximo (`maximoDeProductos`) al crear. `deEjemplo` solo lo escribe
  `ACTOR_DE_SISTEMA`.
- Produces, en `fabricas.ts`: `crearProducto(clienta: Clienta, datos?: Partial<Producto>): Promise<Producto>`.

**Confirmar en las fuentes de Payload 3.93.0:** si existe `orderable` en colecciones (si no, campo
`orden`, DP del diseño) y cómo se borran hoy las fotos al borrar un cliente, para seguir el mismo criterio.

- [ ] **Step 1: Tests, en rojo** (cada rechazo comprueba que nada cambió):
  - Foco 1, entero, por REST y por API local.
  - `nadie sin sesión lee productos por la API de Payload` (403).
  - `un producto no usa una foto de otra clienta`.
  - `un producto activo sin foto no se guarda`, `inactivo sí`, `de ejemplo sí`.
  - `la dueña no marca un producto como de ejemplo`.
  - `al llegar al máximo no se crea otro` (con el parámetro en 2 para el test).
  - `una foto de un producto no se borra` (la guardia).
  - En el arnés: el par de cada permiso nuevo; `la migración suma productos.ver y productos.editar a
    todo perfil con sitio.editar`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migraciones contra una base `axs_verif_productos`; aplicar, revertir,
  aplicar; nombres de hasta 63 caracteres.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** quitar `campoClienta` de cada regla (una por vez), aceptar una
  foto ajena, dejar que la dueña marque `deEjemplo`, la guardia sin `productos`, la migración sin
  sumar los permisos.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): colección de productos por cliente con sus permisos`

---

### Task 3: El precio promocional

**Juicio:** integración.

**Files:**
- Modify: `apps/cms/src/secciones/bloques/comunes.ts` (`campoPrecio`), las reglas de cada guardado,
  `packages/cms-client/src/catalogo/esquemas.ts` (`PrecioSchema`, `textosDePrecios`),
  `packages/secciones/src/basicos/Precio.tsx`, la función que arma el contrato
- Create: migración `<fecha>_precio_promocional`
- Create: `apps/cms/tests/unitarios/secciones/promocion.test.ts`; Modify: tests de `Precio`

**Interfaces:**
- `campoPrecio` suma `promocional` (entero positivo opcional) y `promocionHasta` (fecha de solo día).
- Produces: `promocionVigente(precio: { promocional: number | null; promocionHasta: string | null }, ahora: Date): boolean`,
  con la función de vencimiento de la bandera.
- `PrecioSchema` suma `promocional: number | null` (solo si vigente) y `promocionHasta: string | null`.
- `Precio` dibuja el tachado y la fecha (diseño, sección 4) con `textosDePrecios.promocionHasta`.

- [ ] **Step 1: Tests, en rojo:** Foco 3 (tres horas: 23:59 del día D, 00:00 del D+1 y sin fecha);
  `la promoción tiene que ser menor que el precio` y `necesita un precio` en un producto y en una
  propuesta, en borrador; `el contrato no trae una promoción vencida`; `Precio tacha el anterior y no
  pone porcentajes`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde, suite completa y comparación de Sabrina.**
- [ ] **Step 5: Validar rompiendo:** vencer en UTC; mandar la promoción vencida en el contrato.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat: precio promocional con vencimiento en hora de Argentina`

---

### Task 4: Contrato, bloques y endpoint de las secciones de perfumes

**Juicio:** integración, de riesgo alto (el endpoint arma productos de una colección por cliente).

**Files:**
- Modify: `packages/cms-client/src/catalogo/esquemas.ts` (`ProductoSchema` y las cuatro secciones),
  `src/contrato.ts`, `src/tipos.ts`, `src/fixtures/` (fixtures de perfumes para el muestrario:
  `muestra`, `minimo`, `maximo`, `sinFotos`)
- Create: `apps/cms/src/secciones/bloques/catalogo.ts`, `destacados.ts`, `promociones.ts`, `local.ts`
- Create: `apps/cms/src/secciones/productosDelSitio.ts`
- Modify: `apps/cms/src/secciones/bloques/index.ts`, las reglas (relaciones del cliente del sitio,
  catálogo con productos), la función que arma el contrato
- Create: migración `<fecha>_secciones_de_perfumes`
- Create: `apps/cms/tests/integracion/secciones-de-perfumes.test.ts`

**Interfaces:**
- Produces, en `productosDelSitio.ts`:
  ```ts
  export async function productosDelSitio(req: PayloadRequest, sitio: { clienta: number }, opciones: { publico: boolean; ids?: readonly number[] }): Promise<Producto[]>;
  // siempre where clienta = sitio.clienta y activo; con publico, además sin deEjemplo y con imagen; con ids, solo esos y en ese orden
  ```
- Las secciones del contrato: `SeccionDeCatalogoSchema`, `SeccionDeDestacadosSchema`,
  `SeccionDePromocionesSchema`, `SeccionDeLocalSchema` (diseño, sección 6), cada una con sus
  `productos` armados (promociones: los que tienen alguna presentación con promoción vigente, hasta 8).
- La regla de relaciones: todo producto que nombra un bloque es del cliente del sitio, en cada
  guardado (borradores incluidos).

- [ ] **Step 1: Tests, en rojo:**
  - `el catálogo trae solo los productos activos de su cliente, en orden`.
  - Foco 2: `un bloque que nombra un producto ajeno no lo entrega`.
  - `los destacados traen los elegidos en su orden y saltean uno desactivado`.
  - `las promociones traen solo las vigentes, hasta 8`.
  - `un borrador no puede destacar un producto de otra clienta` (400 con el mensaje).
  - `un catálogo visible sin productos activos no se publica`.
  - `una sección de promociones sin vigentes se publica y no trae productos`.
  - `cada sección cumple su esquema con muestra, mínimo, máximo y sin fotos` (en `cms-client`).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migración, aplicar, revertir, aplicar.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** buscar productos por id sin filtrar por cliente, entregar inactivos,
  quitar la regla de relaciones.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): catálogo, destacados, promociones y local en el contrato`

---

### Task 5: Lugares, plantilla y productos de ejemplo del molde

**Juicio:** integración, con una parte de diseño (el texto de la plantilla).

**Files:**
- Modify: `apps/cms/src/globals/Parametros.ts` (`lugaresPorMolde.perfumes`, `LUGARES_INICIALES`)
- Create: `packages/cms-client/src/catalogo/perfumes/plantilla.ts`, `perfumes/productosDeEjemplo.ts`
- Modify: `apps/cms/src/secciones/plantilla.ts` (crea los productos de ejemplo al crear un sitio de
  perfumes), las reglas de publicación, `productosDelSitio`
- Create: migración `<fecha>_lugares_perfumes`; `apps/cms/tests/integracion/plantilla-de-perfumes.test.ts`

**Interfaces:**
- `PRODUCTOS_DE_EJEMPLO_PERFUMES`: seis productos (dos con promoción sin fecha), sin foto.
- Un producto deja de ser de ejemplo cuando tiene foto y un nombre distinto del de ejemplo (hook de
  `productos`, como actor de sistema).
- Regla de publicación de productos de ejemplo activos, con su mensaje.

- [ ] **Step 1: Tests, en rojo:** `crear un sitio de perfumes crea seis productos de ejemplo del
  cliente`; `no se publica con productos de ejemplo activos` (mensaje con el nombre); `cambiando
  nombre y foto, el producto deja de ser de ejemplo`; Foco 4; `la vista previa sí muestra los de
  ejemplo`; `el parámetro de perfumes nace en 6`; `la plantilla de perfumes cumple el contrato, nace
  con seis visibles y pasa la regla de familias`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Escribir la plantilla y los productos de ejemplo** con las reglas anti-IA (sección
  6) e implementar.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** entregar ejemplos en lo público, que cambiar solo el nombre los
  saque de ejemplo.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): plantilla, productos de ejemplo y lugares del molde de perfumes`

---

### Task 6: Las secciones de lujo en el CMS

**Juicio:** integración.

**Files:**
- Modify: `packages/cms-client/src/catalogo/esquemas.ts` (las dos secciones de lujo)
- Create: `packages/cms-client/src/catalogo/casaBenitez/molde.ts`, `casaBenitez/material.ts`
  (`MATERIAL_DE_LUJO_CASA_BENITEZ`: las claves de la pasarela y la del producto estrella)
- Create: `apps/cms/src/secciones/bloques/lujo/pasarelaDeProductos.ts`, `lujo/productoEstrella.ts`
- Modify: `bloques/index.ts`, las reglas de cada guardado (lujo solo de Axs, material del sitio)
- Create: migración `<fecha>_secciones_de_lujo`; `apps/cms/tests/integracion/secciones-de-lujo.test.ts`

**Interfaces:**
- `Molde` (si no lo tiene) suma `material?: readonly string[]` y `MOLDE_CASA_BENITEZ` lo llena;
  `armarMolde` falla si un molde lista una sección de lujo sin material.
- Bloques: `diapositivas` (pasarela) y `producto` y `material` (estrella) con acceso de campo
  `create`/`update`: `reglaDeCampo("clientas.editar")`; el resto, del cliente.
- Regla `soloAxsSumaOQuitaElLujo` en `beforeChange`: compara los tipos de lujo de `originalDoc` y del
  resultado; si cambian y la persona no tiene `clientas.editar`, `PermisoDenegado` con el mensaje;
  exceptúa a `ACTOR_DE_SISTEMA`; corre también con `overrideAccess`.

**Confirmar en las fuentes de Payload 3.93.0:** que el acceso de campo vale dentro de un bloque y de
una lista de un bloque, y qué hace un `PATCH` de la dueña que reordena `diapositivas` (tiene que
quedar sin cambio).

- [ ] **Step 1: Tests, en rojo:** Foco 5 entero; `un material de otro sitio no se guarda`;
  `una pasarela con una diapositiva no se publica`; `Axs arma las diapositivas`; `la regla corre con
  overrideAccess` (API local con la dueña como `user`).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Migración, aplicar, revertir, aplicar.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Validar rompiendo:** quitar cada acceso de campo, quitar la regla, aceptar cualquier
  material.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): secciones de lujo que arma Axs y muestra el cliente`

---

## Fase 2: el diseño del molde

Cada tarea de esta fase termina como las de la fase 3 del proyecto 4: suma lo suyo al molde, a la
plantilla y a los fixtures; captura en el muestrario cada variante con cada paleta del molde y con
`muestra`, `minimo`, `maximo` y `sinFotos`, a 1440 y 390, con y sin menos movimiento; compara las
capturas de Sabrina; y deja las capturas para que Fabricio las apruebe.

### Task 7: Paletas y tipografía de perfumes

**Juicio:** diseño.

**Files:** `packages/secciones/src/paletas/perfumes.ts`, `MOLDE_PERFUMES` (`paletas`: las tres),
`sites/genericos/lib/tipografias.ts` (Bodoni Moda y Jost), `packages/secciones/tests/paletas.test.ts`

- [ ] **Step 1: Tests, en rojo:** todos los tokens, contraste AA (como en el proyecto 4), ninguna
  paleta clara de la familia prohibida, `ningún acento es dorado sobre un fondo crema` (tono y
  saturación medidos, umbral anotado).
- [ ] **Step 2: Verlos fallar. Step 3: Diseñar** con las secciones de catálogo que ya tiene el molde.
- [ ] **Step 4: Verde, suite, capturas y comparación de Sabrina.**
- [ ] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): paletas Azahar, Iris y Oud`

---

### Task 8: El catálogo

**Juicio:** diseño.

**Files:**
- Create: `packages/secciones/src/catalogo/catalogo/Grilla.tsx`, `catalogo/Lista.tsx`,
  `catalogo/FichaDeProducto.tsx`, `catalogo/Filtros.tsx`
- Modify: `packages/secciones/src/acciones.ts` (DP5), `basicos/Silueta.tsx` (motivo `producto` con
  `Drop`), registro, molde, plantilla, fixtures, tests

- [ ] **Step 1: Tests, en rojo:**
  - `el servidor dibuja los primeros 12 y Ver más suma de a 12`.
  - `los filtros aparecen con 9 productos o más y dos valores distintos`, `no con menos`.
  - `filtrar por género deja solo ese género y Todos los vuelve a mostrar`.
  - `la ficha se abre en un dialog, se cierra con Escape y devuelve el foco`.
  - `el botón de consulta abre WhatsApp con el producto y la presentación` (DP5).
  - `con 4 productos o menos es una fila sin filtros`.
  - `los productos no tienen borde ni sombra de tarjeta`.
  - `la lista agrupa por casa`.
- [ ] **Step 2: Verlos fallar. Step 3: Diseñar e implementar** (diseño, 6.1).
- [ ] **Step 4: Verde, suite, capturas** (además: 300 productos en el muestrario, para ver el peso:
  el HTML inicial y el JSON de los productos, anotados) **y comparación de Sabrina.**
- [ ] **Step 5: Validar rompiendo:** el dialog sin devolver el foco, el mensaje sin la presentación.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): catálogo de productos`

---

### Task 9: Destacados y promociones

**Juicio:** diseño.

**Files:** `packages/secciones/src/catalogo/destacados/Protagonista.tsx`, `destacados/Tira.tsx`,
`catalogo/promociones/Precios.tsx`, `promociones/Vitrina.tsx`; registro, molde, plantilla,
fixtures, tests; `AvisosDeVistaPrevia` (el aviso de promociones vacías)

- [ ] **Step 1: Tests, en rojo:** `el protagonista es el primero y los demás van en una fila`, `uno
  solo es el protagonista sin fila`, `promociones sin productos no dibuja nada`, `la vista previa
  avisa que promociones no muestra nada`, `ninguna promoción pone un porcentaje ni va encima de la
  foto`.
- [ ] **Step 2: Verlos fallar. Step 3: Diseñar e implementar** (diseño, 6.2 y 6.3).
- [ ] **Step 4: Verde, suite, capturas y comparación de Sabrina.**
- [ ] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): destacados y promociones`

---

### Task 10: El local

**Juicio:** diseño.

**Files:** `packages/secciones/src/catalogo/local/FotoYDatos.tsx`, `local/Datos.tsx`,
`basicos/Silueta.tsx` (motivo `lugar` con `Storefront`); registro, molde (queda completo: 14 tipos),
plantilla (completa, con las seis visibles de D10), fixtures, tests

- [ ] **Step 1: Tests, en rojo:** `el botón abre el mapa en otra pestaña`, `sin referencia no deja un
  hueco`, `los horarios van en una tabla con encabezados accesibles`, `no hay ningún iframe`, `el
  molde de perfumes queda con 14 tipos y su plantilla pasa la regla de familias`.
- [ ] **Step 2: Verlos fallar. Step 3: Diseñar e implementar** (diseño, 6.4).
- [ ] **Step 4: Verde, suite, capturas y comparación de Sabrina.**
- [ ] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): local con dirección y horarios`

---

## Fase 3: el lujo y la demo

### Task 11: La pasarela de productos

**Juicio:** diseño e integración. Es la pieza más delicada del proyecto.

**Files:**
- Create: `packages/secciones/src/lujo/tipos.ts` (DP7), `lujo/estatica.ts` (DP6),
  `lujo/registro.ts` (`crearRegistroDeLujo`), `lujo/pasarela/Escenario.tsx`,
  `lujo/pasarela/PasarelaEstatica.tsx`, `lujo/pasarela/usarTramos.ts`
- Create: `packages/secciones/tests/lujo/estatica.test.ts`, `tests/lujo/pasarela.test.tsx`
- Create: `packages/secciones/pruebas/lujo/` con un material de prueba chico (tres clips de 1 s
  generados con `<canvas>` y `MediaRecorder` en el navegador de Playwright, o videos de un color
  hechos con `ffmpeg` por quien implementa, de menos de 50 KB cada uno, fuera de git si pasan de ese
  peso)

**Interfaces:**
- `usarTramos(diapositivas, manifiesto)`: el estado de la pasarela (`entrando`, `girando`,
  `saliendo`), el índice, `siguiente()`, `anterior()`, y qué precargar.
- `Escenario` usa `<video muted playsInline>`; pausa fuera de pantalla con `IntersectionObserver`.

- [ ] **Step 1: Tests, en rojo:**
  - `debeSerEstatica`: con menos movimiento, con ahorro de datos, con `2g` y `3g`, sin material: sí;
    con `4g` y movimiento: no.
  - `la pasarela sin material dibuja la versión estática con las fotos del CMS`.
  - `siguiente no hace nada mientras corre una transición`.
  - `el texto nunca va dentro del contenedor del video`.
  - `los controles tienen aria-label y responden a las flechas`.
  - `el componente no escucha el evento de scroll`.
- [ ] **Step 2: Verlos fallar.**
- [ ] **Step 3: Diseñar e implementar** (diseño, 8.1).
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Probar a mano** con el material de prueba en el sitio de la demo (o en una página de
  prueba del paquete), en Chrome de escritorio, en Safari de macOS y en un iPhone real con Safari:
  encadenar diez "siguiente" seguidos sin trabas, con la red de Chrome limitada a "Fast 4G" y a
  "Slow 3G" (esta última tiene que caer a la estática). Anotar modelo y versión de cada dispositivo
  en el informe.
- [ ] **Step 6: Validar rompiendo:** que `debeSerEstatica` ignore el ahorro de datos; quitar el
  bloqueo de transición.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): pasarela de productos`

---

### Task 12: El producto estrella

**Juicio:** diseño e integración.

**Files:**
- Create: `packages/secciones/src/lujo/estrella/Secuencia.tsx`, `estrella/SecuenciaEstatica.tsx`,
  `estrella/cargarCuadros.ts`, `estrella/dibujarCuadro.ts`
- Create: `packages/secciones/tests/lujo/estrella.test.tsx`, `tests/lujo/cargarCuadros.test.ts`

**Interfaces:**
- `ordenDeCarga(cantidad: number): number[]`: el 0, después uno de cada ocho, después el resto.
- `cuadroMasCercano(pedido: number, cargados: ReadonlySet<number>): number | null`.
- `cuadroParaAvance(avance: number, cantidad: number): number` (0 a 1 da 0 a `cantidad - 1`).
- `dibujarCuadro(contexto, imagen, caja, densidad)`: cubre la caja, densidad hasta 2.

- [ ] **Step 1: Tests, en rojo:** las tres funciones puras con sus bordes (avance 0, 1 y fuera de
  rango; sin cuadros cargados); `en pantallas de menos de 768 px pide los cuadros de celular`; `la
  versión estática muestra el póster y los momentos en lista`; `no hay aviso de bajar`; `el avance se
  lee con useScroll, no con el evento de scroll`.
- [ ] **Step 2: Verlos fallar. Step 3: Diseñar e implementar** (diseño, 8.2), con una secuencia de
  prueba de 24 cuadros de un color generados en la prueba.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Probar a mano** en los mismos dispositivos que la tarea 11: scroll con rueda, con el
  dedo y con Lenis; sin saltos visibles con los cuadros cargados de a poco.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.** `feat(secciones): producto estrella`

---

### Task 13: El sitio de demostración Casa Benítez

**Juicio:** integración y diseño.

**Files:**
- Create: `sites/perfumerias/casa-benitez/` (aplicación a medida, con la estructura del sitio de
  Sabrina: `app/`, `lib/sitio.ts` con `SLUG_DEL_SITIO = "casa-benitez"`, `lib/registro.ts` con
  `combinarRegistros(REGISTRO_DE_CATALOGO, crearRegistroDeLujo(MANIFIESTO))`,
  `lib/lujo/manifiesto.ts` vacío hasta la tarea 14, `app/vista-previa/route.ts`, tests como los de
  Sabrina), `.gitignore` con `public/lujo/`, `package.json` con el script `lujo:traer`
- Create: `sites/perfumerias/casa-benitez/pruebas/lujo/armarManifiesto.mjs`, `pruebas/lujo/traer.mjs`
- Modify: `packages/secciones/src/paletas/` (`casaBenitezPiedra`, `casaBenitezNoche`)
- Create: `apps/cms/src/seed/casaBenitez.ts` (el cliente, su sitio publicado con el molde
  `casaBenitez`, los 18 productos con fotos generadas de prueba (DP8 del proyecto 4) hasta tener las
  reales, y las fechas de promoción calculadas desde el día de la carga)
- Create: `sites/perfumerias/casa-benitez/tests/manifiesto.test.ts`, `tests/traer.test.ts`

**Interfaces:**
- `armarManifiesto.mjs <carpeta>`: comprueba nombres, cuadros, tamaños y presupuestos (diseño,
  sección 12), escribe `lib/lujo/manifiesto.ts` y `lib/lujo/material.sha256`; sale con 1 y la lista
  de faltas si algo no cumple.
- `traer.mjs <carpeta>`: copia a `public/lujo/` y verifica cada suma; sale con 1 si una no coincide.

- [ ] **Step 1: Tests, en rojo:** `cada clave de material del molde tiene entrada en el manifiesto o
  el sitio cae a la estática` (con el manifiesto vacío, todas caen); `traer rechaza un archivo con
  otra suma`; `armarManifiesto rechaza un cuadro de más peso que el presupuesto`; `cada tipo y
  variante del molde casaBenitez tiene componente`; `ningún texto ni color escrito`; `el pie dice
  que es una demo` (en el contenido cargado).
- [ ] **Step 2: Verlos fallar.**
- [ ] **Step 3: Diseñar e implementar** (diseño, sección 11): paletas, tipografía (Libre Caslon
  Display y Hanken Grotesk), contenido. Buscar en la web cada casa y producto inventado; cambiar el
  que exista y anotarlo en `decisiones.md`.
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Capturas** de la página entera en `http://localhost:3103/`, con las dos paletas, a
  1440 y 390, con y sin menos movimiento (sin material: todo en su versión estática).
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(casa-benitez): sitio de demostración de una perfumería`

---

### Task 14: Producción y prueba del material de lujo

**Juicio:** producción. La hace Axs (Fabricio o quien él designe) con Higgsfield y las herramientas
de su computadora; un agente de código solo prepara el manifiesto y revisa los resultados. Si la
herramienta no está disponible o la prueba falla, se anota y el proyecto cierra igual con la versión
estática.

**Files:** `sites/perfumerias/casa-benitez/lib/lujo/manifiesto.ts`, `lib/lujo/material.sha256`,
`docs/auditoria/cambios/2027-01-feat-molde-perfumerias/decisiones.md` (la tabla de resultados). El
material, fuera de git.

- [ ] **Step 1: Los frascos:** cinco frascos de vidrio con líquido de color, tapa y etiqueta impresa
  de cada casa (diseño, "Los frascos"). Fotos de partida (seis por frasco).
- [ ] **Step 2: La prueba privada con un producto real** (diseño, "La prueba antes de prometerlo"):
  etiqueta, dorso con una y con seis fotos, y anotar el resultado.
- [ ] **Step 3: Generar** entrada, giro y salida de los cinco productos de la pasarela y el giro del
  producto estrella, con el mismo estudio. Anotar intentos y créditos por producto.
- [ ] **Step 4: Editar y codificar** con los formatos, tamaños y presupuestos de la sección 12.
- [ ] **Step 5: Clips parejos:** una captura con el primer cuadro del giro de los cinco lado a lado;
  duraciones dentro de medio segundo.
- [ ] **Step 6: Manifiesto y sumas:** `armarManifiesto.mjs` sin faltas; `lujo:traer` en una copia
  limpia del repo.
- [ ] **Step 7: Mirar la demo con el material** en los dispositivos de las tareas 11 y 12, y capturas
  de la pasarela (cada producto) y del producto estrella (cinco avances).
- [ ] **Step 8: La tabla en `decisiones.md`:** qué pasó con cada una de las tres comprobaciones,
  intentos, créditos, costo por producto y recomendación sobre el precio del extra "Producto nuevo
  en una sección de lujo" (hoy "Desde $40.000"). Commit:
  `chore(casa-benitez): manifiesto del material de lujo`

---

### Task 15: Documentos y verificación de punta a punta

**Juicio:** integración.

**Files:**
- Create: `docs/arquitectura/decisions/006-productos-como-coleccion.md`,
  `007-material-de-lujo-fuera-del-cms.md` (con la forma de los ADR existentes)
- Modify: `docs/arquitectura/overview.md` (productos, permisos, molde, lujo, demo; proyecto 4b en el
  roadmap), `docs/anti-ia-principios.md` (productos sin tarjeta, promociones sin porcentaje, el
  escenario como material), `CLAUDE.md` si cambia la estructura (`sites/perfumerias/`)

- [ ] **Step 1: Documentos.** Sin em-dash. Commit: `docs: ADR de productos y de material de lujo, y
  overview`.
- [ ] **Step 2: El camino del genérico,** sobre una base de capturas: como Axs, crear el cliente
  `perfumeria-yolanda` y su sitio de perfumes; ver la vista previa con productos de ejemplo y
  siluetas; como su dueña, intentar publicar (rechazado), cargar tres productos propios con fotos y
  una promoción, borrar los de ejemplo, publicar; abrir `http://perfumeria-yolanda.localhost:3102/`;
  cambiar un precio y verlo en el sitio en menos de un minuto sin publicar. Capturas y consola sin
  errores.
- [ ] **Step 3: Aislamiento a mano:** con una segunda perfumería, comprobar en el panel que ninguna ve
  los productos de la otra.
- [ ] **Step 4: Peso:** Lighthouse en modo celular sobre la demo con material y sobre el genérico con
  100 productos; anotar LCP, peso total y lo transferido por la pasarela antes de tocar "siguiente".
- [ ] **Step 5: La tanda de capturas** del muestrario completa de perfumes (14 tipos, cada variante,
  cada paleta, los cuatro contenidos, 1440 y 390), cada campo en su tope.
- [ ] **Step 6: Romper las reglas a propósito** sobre una copia del código, una por una: cada regla de
  acceso de `productos`, la regla de relaciones, el filtro del endpoint, las de promoción, la de
  productos de ejemplo, el lujo solo de Axs, el material del sitio, el lujo en un molde genérico,
  `debeSerEstatica`. La suite nota cada una. Anotar la tabla.
- [ ] **Step 7: Desmontar** bases, worktrees y procesos, y comprobar que el entorno quedó como estaba.

---

## Cierre

- [ ] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia.
- [ ] Una sola tanda de arreglos y una segunda revisión limitada a esa tanda.
- [ ] Fabricio aprueba las capturas de las tareas 7 a 13 y mira la demo con material (si la tarea 14
  lo produjo) antes de fusionar; revisa las decisiones marcadas.
- [ ] `decisiones.md` con las decisiones del plan usadas (DP1 a DP8), la tabla de la tarea 14 y lo
  que la ejecución haya cambiado.
- [ ] `README.md` con la sección `## Cierre`: lo verificado, lo no verificado, lo diferido, si las
  secciones de lujo quedan para el lanzamiento según la prueba, y los pasos para el entorno local
  (migraciones, permisos nuevos en los perfiles, la carga de Casa Benítez, `lujo:traer`, el puerto
  3103).
