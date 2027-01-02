# Tareas: Molde de marca personal

**Cambio:** `2027-01-feat-molde-marca-personal`

> Plan de implementación. Una casilla se tacha solo cuando se observó su resultado. Quien lo
> ejecute lee antes `diseño.md`, `decisiones.md` y `README.md` de esta carpeta, `CLAUDE.md`, y el
> expediente del proyecto 3 (`2026-12-feat-biblioteca-de-secciones`), cuyo plan este continúa.
> Para ejecutarlo con agentes: superpowers:subagent-driven-development, tarea por tarea, con una
> revisión después de cada una.

**Objetivo:** un sitio de marca personal se crea con el molde `marcaPersonal`, nace con la plantilla
y siluetas, se dibuja en la aplicación genérica por su subdominio, y se publica solo cuando no le
queda nada de ejemplo y no se pasa de sus lugares; cada sección del molde se ve bien con cada paleta.

**Arquitectura:** sobre la biblioteca del proyecto 3, sin rediseñarla. Las claves, el molde, el
contrato y la plantilla van en `packages/cms-client/src/catalogo/`; los bloques y las reglas nuevas
en `apps/cms/src/secciones/`; las secciones, la silueta, las paletas y la cabecera y el pie genéricos
en `packages/secciones`; la aplicación genérica en `sites/genericos/`, que reescribe cada pedido según
el host a una ruta interna por slug. El molde lista una sección recién cuando su componente existe
(el mismo criterio que DP2 del proyecto 3).

**Stack:** el del proyecto 3 (Payload 3.93.0, Next 16.4.6, React 19.2.7, Framer Motion 12.40.0, Lenis
1.3.23, Zod 4.6.7, Vitest 5.1.0, Node 26), o el que haya quedado al cerrarlo.

**Diseño:** `diseño.md` de esta carpeta (gana sobre este plan cuando no coinciden) y `decisiones.md`.

## Fases

- **Fase 1, tareas 1 a 7: el molde en el CMS.** Claves, contrato, bloques, lugares, reglas, plantilla
  y direcciones. Al terminar la 7, el CMS crea, valida y publica sitios de marca personal con las 7
  secciones de catálogo que ya existen.
- **Fase 2, tareas 8 y 9: la aplicación genérica.** Dibuja los sitios del molde por su subdominio y
  muestra su vista previa. Trae el muestrario para las capturas de diseño.
- **Fase 3, tareas 10 a 16: el diseño.** Paletas, silueta, las seis secciones nuevas, Sabrina y la
  verificación de punta a punta. Cada tarea de sección suma su sección al molde, a la plantilla y al
  sitio de muestra.

Cada tarea dice cuánto juicio pide: **mecánico**, **integración** o **diseño** (como en el plan del
proyecto 3).

## Lo que este plan supone del proyecto 3

Este plan corre con el proyecto 3 cerrado y fusionado. Usa los nombres de su plan y de su diseño
(sección 17 de `diseño.md`): el catálogo de claves (`TIPOS_DE_CATALOGO`, `VARIANTES`, `FAMILIAS`,
`Familia`, `CLAVES_DE_PALETA`, `ICONOS`, `ETIQUETAS_DE_TIPO`, `anclaDe`, `esVarianteDe`, `Molde`,
`armarMolde`, `MOLDES`, `CLAVES_DE_MOLDE`, `MOLDE_SABRINA`), el contrato (`ContenidoDeSitioSchema`,
`AjustesSchema`, `SeccionSchema`, `MedioSchema`, `BotonSchema`, `AccionSchema`, `SeccionDe<T>`,
`obtenerSitio`), los bloques (`BLOQUES`, `SLUGS_DE_BLOQUE`, `campoVariante`, `campoVisible`,
`campoIcono`, `campoImagen`, `campoEnlace`, `campoAccion`, `campoBoton`), las reglas
(`incumplimientosDeCadaGuardado`, `incumplimientosDePublicacion`, `recorrerCampos`, `Incumplimiento`,
el hook de publicación y `efectoDeLaOperacion`), `armarContenidoDeSitio`, las fábricas (`crearSitio`,
`contenidoMinimoDeSitio`, `ultimaVersionDe`, `publicadoDe`, `crearDuena`, `crearAdministradorAxs`),
la biblioteca (`TOKENS_DE_PALETA`, `PALETAS`, `variablesDePaleta`, `Registro`, `combinarRegistros`,
`Renderizador`, `REGISTRO_DE_CATALOGO`, `ProveedorDeMovimiento`, `useSeMueve`, `Reveal`, `Icono`,
`Bandera`, `BotonDeAccion`, `enlaceDeAccion`, `AvisosDeVistaPrevia`), el token de vista previa
(`firmarTokenDeVistaPrevia`, `leerTokenDeVistaPrevia`, `CABECERA_DE_VISTA_PREVIA`), la ruta
`/vista-previa` de Sabrina como modelo, y `compararCapturas.mjs` con su procedimiento.

**Confirmar en el código antes de empezar** (tarea 1): que cada nombre existe con esa firma. Si el
proyecto 3 cerró con otro nombre, se usa el nuevo y se anota en `decisiones.md`; si una pieza falta,
se detiene y se informa. En particular: la firma de `incumplimientosDePublicacion` (este plan le
suma un parámetro de contexto), si existe un token para el texto sobre el acento, y cómo quedó el
nombre de la función de vencimiento de la bandera (DP16 del proyecto 3), que el molde de
perfumerías reutiliza para las promociones.

## Restricciones globales

Valen todas las del plan del proyecto 3 (`tareas.md`, "Restricciones globales"), con estos cambios:

- **Ninguna dependencia nueva.** La aplicación genérica usa las mismas versiones exactas que el sitio
  de Sabrina (Next, React, Framer Motion, Lenis, `@phosphor-icons/web`, Tailwind y sus tipos) y los
  paquetes del workspace. `next/font/google` viene con Next. Si algo pide otra, se detiene y se
  informa.
- **Ningún componente escribe un color, un texto visible ni el orden de las secciones**, también en
  la aplicación genérica. Única excepción: la frase del 404 (D24), en una lista permitida del test.
- **Puertos de verificación:** 3101 el CMS, 3102 la aplicación genérica, 3100 el sitio de Sabrina.
  Los sitios genéricos se abren como `http://<slug>.localhost:3102/`.
- **Valores nuevos de tipos enumerados:** se agregan en una migración y se usan en otra (Postgres).
  Toda migración generada se revisa con `grep -oE '"[a-z0-9_]{64,}"' <archivo>` sin resultados.
- **Toda tarea de diseño** sigue `.claude/skills/impeccable/SKILL.md` y `docs/anti-ia-principios.md`,
  y termina con capturas del muestrario que Fabricio aprueba antes de fusionar la rama: se guardan en
  `.superpowers/sdd/capturas/marca-personal/<tarea>/` y se listan en el informe, no se esperan para
  seguir.
- **Sabrina no cambia:** toda tarea que toque `packages/secciones` corre al final la comparación de
  capturas del proyecto 3 contra su referencia: cero diferencias.
- Commits convencionales en español, sin firmas ni co-autoría. Sin `git push`. Sin documentos `odd/`.

## Cómo se capturan los sitios genéricos

**El muestrario** (lo arma la tarea 8) es una ruta de la aplicación genérica,
`/muestrario?tipo=<tipo>&variante=<variante>&paleta=<paleta>&contenido=<muestra|minimo|maximo|sinFotos>&estilo=<estilo>`,
que dibuja una sola sección con los fixtures de `packages/cms-client/src/fixtures/marcaPersonal.ts`,
sin pedir nada al CMS. Responde 404 salvo que la aplicación corra con `MUESTRARIO=1`.

1. `MUESTRARIO=1 pnpm --filter @axs/genericos build`, después
   `MUESTRARIO=1 pnpm --filter @axs/genericos exec next start --port 3102` en segundo plano.
2. Con las herramientas de Playwright (como en el proyecto 3): por cada combinación pedida, navegar a
   `http://localhost:3102/muestrario?...`, correr el script de preparación (bajar de a un alto de
   ventana, volver arriba, `document.fonts.ready`, `decode()` de cada `img`) y capturar la página
   entera a 1440x900 y a 390x844, con menos movimiento emulado.
3. Nombre del archivo: `<tipo>-<variante>-<paleta>-<contenido>-<ancho>.png`.
4. Cortar el proceso por su PID.

**Los sitios enteros** (tareas 9 y 16) siguen el procedimiento del proyecto 3 con la base
`axs_verif_capturas_genericos`, el CMS en 3101 y la aplicación en 3102.

## Foco de revisión

1. **Un host nunca ve otro sitio:** `beto.localhost:3102/` muestra a `beto`; `beto.localhost:3102/s/ana`
   también (el proxy reescribe por host, ignora la ruta pedida); `sabrina.localhost:3102` da 404
   (molde a medida); `www.localhost:3102` y `localhost:3102` dan 404. Tareas 8 y 9.
2. **El token de vista previa de un sitio usado en otro host:** 401 del CMS, y la página muestra lo
   publicado del host, sin el borrador. La cookie no tiene `Domain`. Tarea 9.
3. **Contenido de ejemplo por los caminos que no parecen publicar:** guardar con `_status: "published"`,
   un `PATCH` sin `draft=true` y restaurar como publicada una versión con textos de ejemplo: los tres
   se rechazan. Una sección oculta con texto de ejemplo no impide publicar. Tarea 6.
4. **Lugares:** la dueña de un cliente no cambia `lugaresAdicionales` (ni por REST ni con la API
   local sin `overrideAccess`); bajar el parámetro no despublica; la siguiente publicación se
   rechaza. Tarea 4.
5. **El endpoint público nunca devuelve una foto nula** en una sección de catálogo, tampoco después de
   restaurar como publicada una versión cuya foto se borró. Tareas 2 y 5.

## Decisiones del plan

Se anotan en `decisiones.md` al ejecutar la tarea que las usa.

- **DP1. Nombres de variantes:** `portada`: `retratoAlCostado`, `fotoCompleta`; `galeria`: `mosaico`,
  `tira`; `enlaces`: `lista`, `columnas`; `cifras`: `franja`, `destacada`; `propuestas`:
  `destacadaYLista`, `filas`; `contenidos`: `tira`, `cuadricula`.
- **DP2. Familias:** `portada.*` portada; `galeria.mosaico` galeria; `galeria.tira` tira;
  `contenidos.tira` tira; `contenidos.cuadricula` galeria; `enlaces.*` enlaces; `cifras.*` cifras;
  `propuestas.*` ofertas.
- **DP3. Claves desde el principio, molde de a poco.** Todas las claves (tipos, variantes, familias,
  paletas, íconos, molde) existen desde la tarea 1 y los bloques desde la 3, así los enumerados de la
  base se migran una vez. `MOLDE_MARCA_PERSONAL` nace con los 7 tipos de catálogo que ya existen y la
  paleta `lapacho`; cada tarea de diseño le suma lo suyo. La portada entra como obligatoria y primera
  en la tarea 12.
- **DP4. Contexto de las reglas de publicación.** `incumplimientosDePublicacion` recibe un cuarto
  parámetro, `contexto: ContextoDePublicacion`, que el hook arma antes de llamarla (lee el parámetro
  y el cliente). Así la función sigue siendo pura y sin Payload.
- **DP5. Ruta interna por slug.** El proxy de Next (o el `middleware`, según lo que confirme la
  documentación de Next 16.4.6) reescribe todo pedido a `/s/<slug>/<ruta>` con el slug del host, y
  rechaza cualquier pedido cuya ruta ya empiece con `/s/`. Así cada sitio se cachea por slug y nadie
  pide un sitio por la ruta.
- **DP6. `SLUGS_RESERVADOS`** vive en `packages/cms-client/src/catalogo/`: lo usan `clientas` (para
  rechazar) y la aplicación (para no resolver).
- **DP7. La plantilla marca los textos a reemplazar con `reemplazar("...")`,** que produce un valor
  marcado; `aplicarPlantilla` lo convierte en texto y `rutasAReemplazar` lista sus rutas.
- **DP8. Fotos del muestrario y del sitio de muestra:** seis JPG de degradés sólidos en tonos neutros,
  generados una vez con `node:zlib` por un script del repo (`sites/genericos/pruebas/fotos.mjs`), de
  menos de 20 KB cada uno, en `sites/genericos/public/muestrario/`. Nunca se publican.
- **DP9. `generacion`** es un grupo de `sitios` con `nombre` y `marca`, oculto en el panel; solo lo
  escriben el hook de la plantilla y `ACTOR_DE_SISTEMA`.

### Mensajes

| Regla | `path` | Mensaje |
|---|---|---|
| Lugares | `secciones` | `Tu plan incluye <n> lugares y el sitio muestra <m> secciones. Ocultá <m - n> para publicar.` |
| Foto faltante | ruta de la foto | `Falta la foto en «<etiqueta>».` |
| Texto de ejemplo | ruta del texto | `«<etiqueta>» todavía tiene el texto de ejemplo en «<campo>».` |
| Lista con mínimo | ruta de la lista | `Esta lista necesita al menos <n> elementos.` (con 1, el de hoy) |
| Destacado | ruta de la lista | `Solo una propuesta puede ir destacada.` / `Solo un enlace puede ir destacado.` |
| Slug reservado | `slug` | `Ese nombre está reservado. Elegí otro.` |
| Molde con exclusiva | n/a (`Error` al cargar) | `Un molde genérico no puede usar la sección exclusiva «<tipo>».` |
| Parámetro de lugares | `lugaresPorMolde.<molde>` | `Un sitio de este molde necesita entre <min> y <max> lugares.` |

---

## Fase 1: el molde en el CMS

### Task 1: Claves, el plan del molde y el molde `marcaPersonal`

**Juicio:** integración.

**Files:**
- Modify: `packages/cms-client/src/catalogo/claves.ts`, `moldes.ts`, `index.ts`,
  `catalogo/sabrina/molde.ts`
- Create: `packages/cms-client/src/catalogo/marcaPersonal/molde.ts`, `catalogo/reservados.ts`
- Modify: `packages/secciones/src/paletas/index.ts`; Create: `packages/secciones/src/paletas/marcaPersonal.ts`
- Modify: `packages/cms-client/tests/catalogo.test.ts`

**Interfaces:**
- Produces, en `claves.ts`: los 6 tipos nuevos en `TIPOS_DE_CATALOGO`; sus variantes (DP1) y familias
  (DP2); `Familia` suma `"tira" | "enlaces" | "cifras" | "ofertas"`; `CLAVES_DE_PALETA` suma
  `lapacho`, `banado`, `laguna`, `noche` con sus etiquetas ("Lapacho", "Bañado", "Laguna", "Noche");
  los íconos de la sección 17 del diseño; `REDES = ["instagram", "tiktok", "youtube", "otra"] as const`.
- Produces, en `moldes.ts`:
  ```ts
  export type PlanDelMolde = "generico" | "aMedida";
  // Molde suma: plan: PlanDelMolde
  export function esTipoExclusivo(tipo: TipoDeSeccion): boolean; // los de una carpeta de molde a medida
  export function moldesGenericos(): readonly ClaveMolde[];
  ```
  `armarMolde` suma una comprobación: un molde `generico` que lista un tipo exclusivo lanza con el
  mensaje de la tabla. `MOLDE_SABRINA.plan = "aMedida"`. `CLAVES_DE_MOLDE` suma `marcaPersonal`.
- Produces: `MOLDE_MARCA_PERSONAL` (DP3): `plan: "generico"`, los 7 tipos de catálogo de hoy con sus
  variantes, `paletas: ["lapacho"]`, `estilos: ["suave", "sin-animacion"]`, `obligatorias: []`,
  `alPrincipio: []`, `minimoDeVisibles: 3`.
- Produces, en `reservados.ts`: `SLUGS_RESERVADOS` (la lista de la sección 10 del diseño) y
  `esSlugReservado(slug: string): boolean` (sin distinguir mayúsculas).
- Produces: `PALETAS.lapacho` con los valores de partida del diseño (sección 5); la tarea 10 los
  cierra.

- [ ] **Step 1: Confirmar los nombres del proyecto 3** (ver "Lo que este plan supone"). Anotar en
  `decisiones.md` cualquier diferencia.
- [ ] **Step 2: Tests, en rojo** (`catalogo.test.ts`):
  - `las variantes y familias nuevas son las de DP1 y DP2`.
  - `un molde genérico no puede listar una exclusiva`: `armarMolde` con `sabrinaPilares` y
    `plan: "generico"` lanza con el mensaje de la tabla; con `plan: "aMedida"`, no.
  - `el molde de Sabrina es a medida` y `el de marca personal es genérico`.
  - `el molde de marca personal nace con los siete de catálogo, lapacho y mínimo 3`.
  - `los slugs reservados se reconocen sin importar mayúsculas`: `WWW`, `Panel`, `vista-previa`.
  - `ninguna etiqueta nueva tiene em-dash`.
  - En `packages/secciones`: el test existente `cada paleta de cada molde tiene valores` cubre
    `lapacho` sin cambios.
- [ ] **Step 3: Correrlos y verlos fallar.**
  Run: `pnpm --filter @axs/cms-client exec vitest run tests/catalogo.test.ts`. Expected: FAIL.
- [ ] **Step 4: Implementar.**
- [ ] **Step 5: Verde y suite completa.** Run: `pnpm test`.
- [ ] **Step 6: Validar rompiendo:** quitar la comprobación de exclusivas de `armarMolde`; dejar
  `MOLDE_SABRINA` sin `plan`; quitar un slug de la lista.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms-client): claves de las secciones de marca personal y molde genérico`

---

### Task 2: El contrato: secciones nuevas, foto nula, precio y ajustes

**Juicio:** integración.

**Files:**
- Modify: `packages/cms-client/src/catalogo/esquemas.ts`, `src/contrato.ts`, `src/tipos.ts`
- Create: `packages/cms-client/src/fixtures/marcaPersonal.ts`
- Modify: `packages/cms-client/src/fixtures/index.ts`, `src/fixtures/contenidoDeSabrina.ts` (`ajustes.molde`)
- Modify: `packages/cms-client/tests/contrato.test.ts`

**Interfaces:**
- Produces, en `esquemas.ts`:
  ```ts
  export const MedioOSiluetaSchema = MedioSchema.nullable();
  export const PrecioSchema = z.object({ monto: z.number().int().positive().nullable(), desde: z.boolean() });
  export const SeccionDePortadaSchema;    // copete: string | null, titulo, bajada, botonPrincipal: BotonSchema, botonSecundario: BotonSchema | null, imagen: MedioOSiluetaSchema
  export const SeccionDeGaleriaSchema;    // titulo: string | null, fotos: { imagen: MedioOSiluetaSchema, leyenda: string | null }[]
  export const SeccionDeEnlacesSchema;    // titulo, bajada: string | null, enlaces: { texto, icono: IconoSchema, accion: AccionSchema, destacado: boolean }[]
  export const SeccionDeCifrasSchema;     // titulo: string | null, cifras: { valor, etiqueta, icono: IconoSchema | null }[], nota: string | null
  export const SeccionDePropuestasSchema; // titulo, bajada: string | null, propuestas: { nombre, descripcion, incluye: string[], precio: PrecioSchema | null, destacada: boolean, boton: BotonSchema | null }[]
  export const SeccionDeContenidosSchema; // titulo, bajada: string | null, piezas: { portada: MedioOSiluetaSchema, titulo, red: enum REDES, accion: AccionEnlaceSchema }[]
  ```
  Toda `imagen` de las secciones de catálogo existentes (`sobreMi` y las que tengan) pasa a
  `MedioOSiluetaSchema`. Las exclusivas de Sabrina no cambian.
- Modifies `AjustesSchema`: suma `molde: ClaveMoldeSchema`, `cabecera.logo: MedioSchema.nullable()`
  y `textosDePrecios: z.object({ desde: z.string(), aConsultar: z.string() })`.
- Produces, en `fixtures/marcaPersonal.ts`: por cada tipo del molde, `seccionesDeMuestra`,
  `seccionesMinimas` (el mínimo de cada lista, sin opcionales), `seccionesMaximas` (cada lista y cada
  texto en su tope) y `seccionesSinFotos`; y `contenidoDeRocio: ContenidoDeSitio` (el sitio de
  muestra, sección 13 del diseño), que crece con cada tarea de diseño.

- [ ] **Step 1: Tests, en rojo:**
  - `cada sección nueva cumple su esquema con muestra, mínimo, máximo y sin fotos`.
  - `una sección de catálogo acepta una foto nula y una exclusiva no`: `sobreMi` con `imagen: null`
    pasa; `sabrinaPack` con `imagen: null` falla.
  - `una acción de contenidos solo puede ser un enlace https`.
  - `un precio sin monto es a consultar`: `{ monto: null, desde: false }` pasa; `monto: 0` y
    `monto: 1.5` fallan.
  - `los ajustes dicen el molde`: `contenidoDeSabrina.ajustes.molde` es `sabrina`.
  - `los fixtures no tienen em-dash`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Los fixtures de las secciones nuevas usan las fotos de DP8 por URL
  relativa (`/muestrario/foto-<n>.jpg`).
- [ ] **Step 4: Verde y suite completa.** El sitio de Sabrina compila: sus componentes de catálogo
  reciben ahora `Medio | null` (la tarea 11 dibuja la silueta; hasta entonces, el tipo se ajusta con
  una guarda que lanza si llega nulo, y un comentario que remite a la tarea 11).
- [ ] **Step 5: Validar rompiendo:** dejar `sobreMi.imagen` no nula (falla el de foto nula), aceptar
  `http://` en contenidos.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms-client): contrato de las secciones de marca personal`

---

### Task 3: Los bloques nuevos y sus migraciones

**Juicio:** integración, mayormente mecánico (espejo del contrato).

**Files:**
- Create: `apps/cms/src/secciones/bloques/portada.ts`, `galeria.ts`, `enlaces.ts`, `cifras.ts`,
  `propuestas.ts`, `contenidos.ts`, y en `bloques/comunes.ts` la función `campoPrecio`
- Modify: `apps/cms/src/secciones/bloques/index.ts`, `apps/cms/src/secciones/ajustes.ts`
  (`cabecera.logo`, `textosDePrecios`), `apps/cms/src/collections/Sitios.ts` (`generacion`, DP9)
- Create: dos migraciones: `<fecha>_marca_personal_valores` (valores nuevos de los enumerados
  existentes: molde, paleta, íconos) y `<fecha>_marca_personal_bloques` (tablas de los bloques, sus
  enumerados propios, `generacion`, `cabecera_logo`, `textos_de_precios`)
- Modify: `apps/cms/src/migrations/index.ts`, `apps/cms/src/payload-types.ts`,
  `apps/cms/src/collections/Sitios.ts` (el `select` de `molde` toma `CLAVES_DE_MOLDE`)
- Create: `apps/cms/tests/integracion/bloques-de-marca-personal.test.ts`

**Interfaces:**
- Produces: `BLOQUE_PORTADA`, `BLOQUE_GALERIA`, `BLOQUE_ENLACES`, `BLOQUE_CIFRAS`, `BLOQUE_PROPUESTAS`,
  `BLOQUE_CONTENIDOS`, con los campos y topes de la sección 8 del diseño (`maxLength` en cada texto,
  `maxRows` en cada lista; los mínimos los pone la regla de la tarea 5, no `minRows`, para que un
  borrador pueda quedar a medias).
- Produces, en `comunes.ts`: `campoPrecio(nombre?: string): GroupField` (`monto` número entero
  positivo opcional, `desde` casilla).
- `BLOQUES` suma los 6 en el orden de `TIPOS_DE_SECCION`.

- [ ] **Step 1: Tests, en rojo** (cada uno con su propio sitio, molde `marcaPersonal`):
  - `un borrador guarda cada bloque nuevo con su contenido de muestra` (`PATCH ?draft=true` y
    `ultimaVersionDe` lo trae igual).
  - `un bloque nuevo fuera del molde no se guarda`: con el molde de la tarea 1, `galeria` todavía no
    está y el borrador da 400 con el mensaje de la regla 1 del proyecto 3.
  - `los topes de cada texto nuevo valen en borrador` (un carácter de más da 400).
  - `generacion no la escribe la dueña`: `PATCH` con `generacion` da 200 sin cambiarla.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar** bloques y campos.
- [ ] **Step 4: Migraciones** contra una base `axs_verif_marca_personal` propia, con los arreglos de
  las restricciones globales del proyecto 3. Si Payload genera una sola migración que agrega un valor
  a un enumerado existente y lo usa (por ejemplo, como valor por defecto), separarla en dos. Aplicar,
  revertir y volver a aplicar. Regenerar `payload-types.ts`.
- [ ] **Step 5: Verde y suite completa.**
- [ ] **Step 6: Validar rompiendo:** quitar un `maxLength`; quitar el acceso de campo de `generacion`.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): bloques de las secciones de marca personal`

---

### Task 4: Lugares

**Juicio:** integración.

**Files:**
- Modify: `apps/cms/src/globals/Parametros.ts` (grupo `lugaresPorMolde`)
- Modify: `apps/cms/src/collections/Clientas.ts` (`lugaresAdicionales`)
- Create: `apps/cms/src/secciones/lugares.ts`
- Modify: `apps/cms/src/secciones/reglas/publicacion.ts`, `reglas/hooks.ts` (contexto, DP4)
- Create: migración `<fecha>_lugares` (columnas nuevas)
- Create: `apps/cms/tests/unitarios/secciones/lugares.test.ts`, `apps/cms/tests/integracion/lugares.test.ts`

**Interfaces:**
- Produces, en `Parametros.ts`: `LUGARES_INICIALES: Readonly<Record<ClaveMoldeGenerico, number>> = { marcaPersonal: 5 }`;
  un campo por molde genérico dentro de `lugaresPorMolde`, entero, `min` el `minimoDeVisibles` del
  molde, `max` la cantidad de sus tipos (cuando la tarea 12 complete el molde, 13), con la validación
  en español antes que la de Payload (como `validarCantidadDeHoras`); y
  `lugaresDeMolde(req: PayloadRequest, molde: ClaveMoldeGenerico): Promise<number>`.
- Produces, en `lugares.ts`:
  ```ts
  export async function lugaresDelSitio(req: PayloadRequest, sitio: { molde: ClaveMolde; clienta: number }): Promise<number | null>; // null si el molde es a medida
  export function contarLugaresUsados(secciones: ReadonlyArray<{ visible?: boolean | null }>): number;
  ```
- Produces: `ContextoDePublicacion = { lugares: number | null; plantilla: Plantilla | null; generacion: { nombre: string; marca: string } | null }`
  (los dos últimos los usa la tarea 6) y la regla de lugares dentro de `incumplimientosDePublicacion`.
- `lugaresAdicionales` en `clientas`: número entero, por defecto 0, mínimo 0, acceso de campo
  `update: reglaDeCampo("clientas.editar")`.

- [ ] **Step 1: Tests unitarios, en rojo:** `una sección oculta no ocupa lugar`, `la portada ocupa
  lugar`, `con 5 lugares, 6 visibles es un incumplimiento con el mensaje de la tabla`, `con lugares
  null no hay límite`.
- [ ] **Step 2: Tests de integración, en rojo:**
  - `un borrador con más visibles que lugares se guarda` y `no se publica` (400 con el mensaje).
  - `los lugares adicionales suman`: con `lugaresAdicionales: 1`, 6 visibles se publican.
  - Foco 4: `la dueña no cambia sus lugares adicionales` (REST: 200 sin cambio; API local con
    `overrideAccess: false`: sin cambio) y `Axs sí`.
  - Foco 4: `bajar el parámetro no despublica`: publicado con 5, parámetro a 4, `publicadoDe` igual;
    publicar de nuevo da 400.
  - `el parámetro rechaza menos que el mínimo del molde y más que sus tipos`, con el mensaje.
  - `Sabrina no tiene límite de lugares`: un sitio de molde `sabrina` publica con 12 visibles.
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Implementar.** Migración contra una base `axs_verif_*`, aplicar, revertir, aplicar.
- [ ] **Step 5: Verde y suite completa.**
- [ ] **Step 6: Validar rompiendo:** contar las ocultas, no sumar los adicionales, quitar el acceso de
  campo, correr la regla también en borrador (falla el de borrador).
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): lugares por molde y lugares adicionales por cliente`

---

### Task 5: Reglas extendidas y slugs reservados

**Juicio:** integración.

Foto faltante, listas con mínimo, destacados de propuestas y enlaces, y los slugs reservados.

**Files:**
- Modify: `apps/cms/src/secciones/reglas/publicacion.ts`, `apps/cms/src/collections/Clientas.ts`
- Modify: `apps/cms/src/secciones/bloques/*.ts` de los nuevos (`custom: { minimoParaPublicar: n }` en
  cada lista, `custom: { fotoObligatoria: true }` en cada foto obligatoria)
- Create: `apps/cms/tests/integracion/reglas-de-marca-personal.test.ts`; Modify: el unitario de
  reglas de publicación del proyecto 3

**Interfaces:**
- La regla de listas lee `custom.minimoParaPublicar` (por defecto 1, el comportamiento de hoy).
- La regla de foto faltante recorre con `recorrerCampos` los campos con `custom.fotoObligatoria` de
  las secciones visibles.
- `clientas.slug`: `validate` que rechaza `esSlugReservado`.

- [ ] **Step 1: Tests, en rojo:**
  - `una galería con 2 fotos no se publica`, `con 3 sí`; `cifras con 1 no`, `con 2 sí`.
  - `dos propuestas destacadas no se publican`, `dos enlaces destacados tampoco`.
  - `una sección visible sin foto no se publica` con el mensaje; `oculta, sí`.
  - Foco 5: `el endpoint público nunca devuelve una foto nula`: publicar sin foto falla; restaurar
    como publicada una versión cuya foto se borró falla con `Falta la foto en «...»`; el contenido
    publicado sigue con foto.
  - `un cliente no puede llamarse www ni panel` (400 con el mensaje).
  - Una barrera, un test: `al publicar, Payload también exige la foto` con el hook quitado por
    `vi.spyOn`, como en el proyecto 3.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.** Los tests de la regla 10 del proyecto 3 pasan sin cambios.
- [ ] **Step 5: Validar rompiendo:** ignorar `minimoParaPublicar`, mirar fotos de secciones ocultas,
  quitar `vista-previa` de los reservados.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): reglas de fotos, mínimos, destacados y nombres reservados`

---

### Task 6: La plantilla y nada de ejemplo al público

**Juicio:** integración, con una parte de diseño (el texto de la plantilla sigue las reglas anti-IA,
sección 6).

**Files:**
- Create: `packages/cms-client/src/catalogo/plantillas.ts`, `catalogo/marcaPersonal/plantilla.ts`
- Create: `apps/cms/src/secciones/plantilla.ts` (hook)
- Modify: `apps/cms/src/collections/Sitios.ts`, `apps/cms/src/secciones/reglas/publicacion.ts`,
  `reglas/hooks.ts`
- Create: `packages/cms-client/tests/plantilla.test.ts`, `apps/cms/tests/integracion/plantilla.test.ts`

**Interfaces:**
- Produces, en `plantillas.ts`:
  ```ts
  export function reemplazar(texto: string): TextoAReemplazar;      // DP7
  export interface Plantilla { molde: ClaveMolde; ajustes: PlantillaDeAjustes; secciones: readonly PlantillaDeSeccion[] }
  export function aplicarPlantilla(plantilla: Plantilla, datos: { nombre: string; marca: string }): DatosDeSitioNuevo; // reemplaza {nombre} y {marca}, quita las marcas
  export function rutasAReemplazar(plantilla: Plantilla): readonly string[]; // "secciones[portada].titulo", "secciones[testimonios].testimonios[].texto"
  export function textosDeEjemploSinCambiar(datos: Record<string, unknown>, plantilla: Plantilla, generacion: { nombre: string; marca: string }): Incumplimiento[]; // solo secciones visibles
  export const PLANTILLAS: Readonly<Partial<Record<ClaveMolde, Plantilla>>>;
  ```
- Produces: `PLANTILLA_MARCA_PERSONAL` con las secciones que el molde tiene en ese momento (D15: las
  visibles de la plantilla son, al completarse el molde, portada, sobre mí, propuestas, testimonios y
  contacto; hasta la tarea 12, las 7 de hoy con 3 visibles).
- Produces, en `apps/cms/src/secciones/plantilla.ts`:
  `llenarConLaPlantilla: CollectionBeforeChangeHook` (en `create`, si `secciones` viene vacía y el
  molde tiene plantilla, aplica la plantilla con `nombre` del sitio y `marca` de
  `data.generacion?.marca ?? data.nombre`, guarda `generacion` y deja el sitio en borrador).

- [ ] **Step 1: Tests de la plantilla, en rojo:**
  - `la plantilla tiene una sección por tipo del molde y cumple el contrato después de aplicarla`.
  - `aplicar reemplaza nombre y marca` y `no deja marcas`.
  - `ningún texto de la plantilla tiene em-dash ni verbos de relleno` (lista: elevá, potenciá,
    revolucioná, impulsá, transformá).
  - `los testimonios, cifras y propuestas son a reemplazar` (recorre sus rutas).
  - `un texto cambiado deja de ser de ejemplo`, `un testimonio sin tocar es un incumplimiento`,
    `una sección oculta no se revisa`, `los rótulos aceptables no son incumplimientos`.
- [ ] **Step 2: Tests de integración, en rojo:**
  - `crear un sitio sin secciones lo llena con la plantilla`: el borrador tiene las secciones, el
    nombre puesto y `generacion` guardada; `publicadoDe` es `null`.
  - `crear un sitio con secciones no usa la plantilla`.
  - `un sitio recién creado no se publica` con los mensajes de texto de ejemplo y de foto faltante.
  - Foco 3: `con texto de ejemplo no se publica por ningún camino`: `_status: "published"`, `PATCH`
    sin `draft=true`, restaurar como publicada.
  - `cambiando los textos y poniendo las fotos se publica`.
  - `un sitio sin generacion no revisa textos de ejemplo` (Sabrina).
- [ ] **Step 3: Correrlos y verlos fallar.**
- [ ] **Step 4: Escribir la plantilla e implementar.** Anotar en `decisiones.md` qué campos quedaron
  `aceptable` y por qué.
- [ ] **Step 5: Verde y suite completa.**
- [ ] **Step 6: Validar rompiendo:** revisar las ocultas, comparar sin reemplazar los marcadores, que
  el hook corra también en `update`.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): un sitio nace de la plantilla de su molde y no se publica con texto de ejemplo`

---

### Task 7: La dirección de cada sitio genérico

**Juicio:** integración.

**Files:**
- Modify: `apps/cms/src/secciones/contrato/` (donde viva `armarContenidoDeSitio`: `urlDelSitio`),
  `apps/cms/src/secciones/vistaPrevia/` (base de `admin.preview`)
- Modify: los tests del endpoint y de la vista previa del proyecto 3

**Interfaces:**
- `urlDelSitio`: dominio propio si lo hay; si no, y el molde es genérico y `DOMINIO_DE_SITIOS` está
  definida, `https://<slug>.<DOMINIO_DE_SITIOS>`; si no, `null` (como hoy).
- Base de la vista previa: `URL_BASE_DE_VISTA_PREVIA` con `{slug}` reemplazado si lo tiene; si no,
  `urlDelSitio`.

- [ ] **Step 1: Tests, en rojo:** `un sitio genérico sin dominio usa su subdominio`, `con dominio
  propio usa el dominio`, `Sabrina sin dominio sigue sin dirección`, `la base de vista previa
  reemplaza {slug}`, `sin la variable de entorno, sin dirección`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** Las variables se pasan en la línea de comando de los tests; no se lee
  ningún `.env`.
- [ ] **Step 4: Verde, suite completa, `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(cms): dirección y vista previa de los sitios genéricos por subdominio`

---

## Fase 2: la aplicación genérica

### Task 8: La aplicación genérica y el muestrario

**Juicio:** integración.

**Files:**
- Create: `sites/genericos/` con `package.json` (`@axs/genericos`, mismas versiones que Sabrina),
  `next.config.ts` (`transpilePackages`: `@axs/secciones`, `@axs/cms-client`), `tsconfig.json`,
  `vitest.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `Dockerfile` (copia del de Sabrina
  ajustada)
- Create: `sites/genericos/proxy.ts` (o `middleware.ts`, DP5), `lib/host.ts`, `lib/tipografias.ts`,
  `lib/registro.ts`, `app/s/[slug]/layout.tsx`, `app/s/[slug]/page.tsx`, `app/s/[slug]/robots.ts`,
  `app/s/[slug]/sitemap.ts`, `app/not-found.tsx`, `app/muestrario/page.tsx`, `app/globals.css`
- Create: `sites/genericos/pruebas/fotos.mjs` y `public/muestrario/foto-1.jpg` a `foto-6.jpg` (DP8)
- Create: `packages/secciones/src/basicos/CabeceraGenerica.tsx`, `PieGenerico.tsx`, `BotonFlotante.tsx`,
  `LenisGenerico.tsx`
- Create: `apps/cms/src/seed/muestra.ts` (el sitio de Rocío, publicado, como actor de sistema, y un
  sitio "en blanco" del molde, recién nacido de la plantilla, para capturar la vista previa del alta);
  Modify: `apps/cms/src/seed/` (la carga inicial lo suma), `package.json` de la raíz si hace falta
- Create: `sites/genericos/tests/host.test.ts`, `tests/registro.test.ts`,
  `tests/sinTextosEscritos.test.ts`, `tests/sinColoresEscritos.test.ts`, `tests/muestrario.test.ts`

**Interfaces:**
- Produces, en `lib/host.ts`:
  ```ts
  export function resolverSlug(host: string | null, dominioDeSitios: string): string | null;
  // "ana.localhost:3102" con "localhost" -> "ana"; "Ana.Ejemplo.com.ar" con "ejemplo.com.ar" -> "ana";
  // "localhost", "x.y.ejemplo.com.ar", otro dominio, slug reservado o vacío -> null
  ```
- `proxy.ts` (DP5): con slug, reescribe a `/s/<slug><ruta>`; sin slug, `/muestrario` solo si
  `MUESTRARIO=1`, todo lo demás al 404; una ruta pedida que empieza con `/s/` da 404.
- `lib/tipografias.ts`: `TIPOGRAFIAS: Readonly<Record<ClaveMoldeGenerico, { titulos: NextFont; texto: NextFont }>>`
  con `next/font/google` (Newsreader y Schibsted Grotesk para `marcaPersonal`), aplicadas como
  `--fuente-titulos` y `--fuente-texto`. El molde también define `--radio-sm`, `--radio-lg` y `--radio-pill`
  en `:root` y la hoja de `@phosphor-icons/web` de cada peso que use (`packages/secciones/README.md`);
  sus tests de guardia usan `@axs/secciones/guardias`, no una copia.
- `app/s/[slug]/layout.tsx`: `obtenerSitio(slug)`; si lanza `ErrorCms` 404 o el molde no es genérico,
  `notFound()`. Paleta en `<html>`, `ProveedorDeMovimiento` con el estilo, Lenis si `useSeMueve()`,
  `generateMetadata` como Sabrina (título, descripción, Open Graph, `canonical` desde `urlDelSitio`,
  `themeColor` de la paleta).
- `app/s/[slug]/page.tsx`: `Bandera` si hay, `CabeceraGenerica`, `Renderizador` con `REGISTRO_GENERICO`,
  `PieGenerico`, `BotonFlotante`, JSON-LD de persona con lo que traen los ajustes.
- `lib/registro.ts`: `REGISTRO_GENERICO = REGISTRO_DE_CATALOGO` (las secciones nuevas se suman al
  registro de catálogo del paquete, no acá).
- `app/muestrario/page.tsx`: lee los parámetros (diseño de "Cómo se capturan"), arma un
  `ContenidoDeSitio` con el fixture pedido y lo dibuja con el mismo layout. Responde 404 si
  `MUESTRARIO` no es `1`.
- `CabeceraGenerica`: logo si `cabecera.logo`, si no el nombre en `--fuente-titulos`; el botón de la
  cabecera con `BotonDeAccion`; una sola línea, hasta 80 px de alto.

**Confirmar en la documentación de Next 16.4.6 antes de implementar** (Context7): si el archivo del
proxy se llama `proxy.ts` o `middleware.ts` en esta versión, cómo se reescribe por host, y que una
página con parámetro `[slug]` y datos con `revalidate: 60` queda cacheada por slug.

- [ ] **Step 1: Tests, en rojo:**
  - `host.test.ts`: los casos del comentario de `resolverSlug`, más `con puerto`, `en mayúsculas`,
    `www` (reservado) y `un host vacío`.
  - Foco 1: `una ruta que empieza con /s/ no se sirve` (el proxy llamado directo con un `NextRequest`
    de prueba) y `la ruta pedida no cambia el sitio`.
  - `registro.test.ts`: `cada tipo y variante de cada molde genérico tiene componente`.
  - `sinTextosEscritos.test.ts` y `sinColoresEscritos.test.ts`: como los de Sabrina, sobre
    `sites/genericos`, con la frase del 404 como única excepción permitida.
  - `muestrario.test.ts`: `sin MUESTRARIO el muestrario da 404`.
  - En el CMS: `la carga inicial deja publicado el sitio de muestra` (molde `marcaPersonal`, pasa
    todas las reglas).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.** El sitio de muestra arranca con las 7 secciones de catálogo de hoy y
  sus fotos de DP8 subidas a `medios` como su cliente (`rocio-villalba`).
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Probar a mano:** con la base de capturas (procedimiento del proyecto 3, base
  `axs_verif_capturas_genericos`) y `DOMINIO_DE_SITIOS=localhost`, abrir
  `http://rocio-villalba.localhost:3102/`, `http://sabrina.localhost:3102/` (404) y
  `http://localhost:3102/` (404). Capturas de las tres en
  `.superpowers/sdd/capturas/marca-personal/tarea-8/`.
- [ ] **Step 6: Comparar capturas de Sabrina** (procedimiento del proyecto 3): cero diferencias.
- [ ] **Step 7: Validar rompiendo:** que `resolverSlug` acepte un reservado, que el proxy deje pasar
  `/s/`, el muestrario sin la variable, un molde a medida servido.
- [ ] **Step 8: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(genericos): aplicación de sitios genéricos por subdominio`

---

### Task 9: La vista previa en la aplicación genérica

**Juicio:** integración, de riesgo alto (aislamiento).

**Files:**
- Create: `sites/genericos/app/s/[slug]/vista-previa/route.ts`
- Modify: `sites/genericos/app/s/[slug]/page.tsx`, `layout.tsx`
- Create: `sites/genericos/tests/vistaPrevia.test.ts`

**Interfaces:**
- Igual que la ruta de Sabrina (proyecto 3), con el slug de la ruta interna en lugar de
  `SLUG_DEL_SITIO`. Cookie `vista-previa` sin `Domain`, `httpOnly`, `sameSite: "lax"`, `secure` en
  producción. `AvisosDeVistaPrevia` arriba si hay avisos.

- [ ] **Step 1: Tests, en rojo** (handler llamado directo, `obtenerSitio` reemplazado):
  - `un token aceptado enciende el modo borrador para ese slug`.
  - Foco 2: `un token de otro sitio no enciende nada` (el CMS responde 401) y `la página muestra lo
    publicado del host`.
  - `la cookie no tiene Domain`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Verde y suite completa.**
- [ ] **Step 5: Probar a mano** con la base de capturas: crear un sitio nuevo de marca personal desde
  el panel (nace de la plantilla), abrir su vista previa desde el panel y capturar la página con
  siluetas y avisos a 1440 y 390.
- [ ] **Step 6: Validar rompiendo:** la cookie con `Domain=localhost`, pedir el borrador sin token.
- [ ] **Step 7: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(genericos): vista previa del borrador por subdominio`

---

## Fase 3: el diseño

Cada tarea de esta fase, salvo la 15 y la 16, termina igual: suma lo suyo al molde
(`MOLDE_MARCA_PERSONAL`), a la plantilla y al sitio de muestra; captura en el muestrario cada
variante con cada paleta del molde y con `muestra`, `minimo`, `maximo` y `sinFotos`, a 1440 y 390,
con y sin menos movimiento; compara las capturas de Sabrina (cero diferencias); y deja las capturas
para que Fabricio las apruebe.

### Task 10: Las paletas y la tipografía del molde

**Juicio:** diseño.

**Files:**
- Modify: `packages/secciones/src/paletas/marcaPersonal.ts`, `paletas/tipos.ts` (si hace falta
  `sobreAcento`), `paletas/sabrina.ts` (solo si se suma un token: mismo valor que el que Sabrina usa
  hoy en ese lugar)
- Modify: `packages/cms-client/src/catalogo/marcaPersonal/molde.ts` (`paletas`: las cuatro)
- Modify: `sites/genericos/lib/tipografias.ts`; `packages/secciones/tests/paletas.test.ts`

- [ ] **Step 1: Tests, en rojo:** `cada paleta de marca personal tiene todos los tokens`, `el
  contraste del texto chico pasa AA en cada paleta` (`acentoTexto`, `textoSecundario` sobre `fondo` y
  `superficie`; `sobreAcento` sobre `acento`), `ninguna paleta clara usa un fondo de la familia
  prohibida` (`#F5F1EA`, `#FAF7F1`, `#EFEAE0` y vecinos: diferencia de tono y saturación medida, con
  el umbral anotado en el test).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Diseñar** dentro de la dirección del diseño (sección 5), con las 7 secciones de
  catálogo del muestrario. Si se suma `sobreAcento`, Sabrina recibe el valor que hoy tiene ese
  lugar, así su página no cambia.
- [ ] **Step 4: Verde, suite completa, capturas** (todas las secciones del molde con las cuatro
  paletas) **y comparación de Sabrina.**
- [ ] **Step 5: Validar rompiendo:** un token que falta, un acento sin contraste.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): paletas Lapacho, Bañado, Laguna y Noche`

---

### Task 11: La silueta en toda sección de catálogo

**Juicio:** diseño.

**Files:**
- Create: `packages/secciones/src/basicos/Silueta.tsx`, `basicos/ImagenOSilueta.tsx`
- Modify: cada componente de `packages/secciones/src/catalogo/` que dibuja una foto (quitar la guarda
  provisoria de la tarea 2)
- Create: `packages/secciones/tests/silueta.test.tsx`

**Interfaces:**
- Produces:
  ```ts
  export type FormaDeFoto = "retrato" | "vertical" | "cuadrada" | "paisaje" | "panoramica";
  export type MotivoDeSilueta = "persona" | "foto" | "video";
  export function Silueta(props: { forma: FormaDeFoto; motivo: MotivoDeSilueta }): ReactNode; // aria-hidden
  export function ImagenOSilueta(props: { medio: Medio | null; forma: FormaDeFoto; motivo: MotivoDeSilueta; prioridad?: boolean; tamanos?: string }): ReactNode;
  ```

- [ ] **Step 1: Tests, en rojo:** `con foto dibuja la foto con su texto alternativo`, `sin foto dibuja
  la silueta con la forma pedida y aria-hidden`, `la silueta no tiene colores escritos ni animación`,
  `cada sección de catálogo se dibuja con el fixture sinFotos sin lanzar`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Diseñar e implementar** (diseño, sección 6). Ícono con `weight="thin"` o `"light"`.
- [ ] **Step 4: Verde, suite completa, capturas** con `sinFotos` en las cuatro paletas, **y
  comparación de Sabrina.**
- [ ] **Step 5: Validar rompiendo:** una sección que dibuja su propia silueta (falla el test que busca
  `Silueta` solo en `basicos/`), la silueta sin `aria-hidden`.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): silueta en lugar de la foto que falta`

---

### Task 12: Portada y galería

**Juicio:** diseño.

**Files:**
- Create: `packages/secciones/src/catalogo/portada/RetratoAlCostado.tsx`, `portada/FotoCompleta.tsx`,
  `catalogo/galeria/Mosaico.tsx`, `galeria/Tira.tsx`
- Modify: `packages/secciones/src/catalogo/registro.ts`, `MOLDE_MARCA_PERSONAL` (suma `portada` como
  obligatoria y primera, y `galeria`), `PLANTILLA_MARCA_PERSONAL`, `contenidoDeRocio`,
  `apps/cms/src/seed/muestra.ts`, el `max` del parámetro de lugares (cuenta los tipos del molde)
- Modify: `packages/secciones/tests/catalogo.test.tsx`

- [ ] **Step 1: Tests, en rojo:**
  - `la portada tiene a lo sumo cuatro elementos de texto` (copete, título, bajada y botones; ningún
    otro texto en el HTML).
  - `la portada sin botón secundario dibuja solo el principal`.
  - `la galería en mosaico tiene un arreglo para 3, 4 y 5 o más fotos` (las clases de la grilla
    cambian con la cantidad y no hay celdas vacías).
  - `la tira no escucha el scroll` (el código del componente no tiene `addEventListener("scroll"`).
  - `las leyendas van fuera de la foto` (en el HTML, la leyenda es hermana de la foto, no hija de su
    contenedor posicionado).
  - En el CMS: `el sitio de muestra se publica con portada y galería`, `un sitio de marca personal no
    publica sin portada` (regla de obligatorias).
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Diseñar e implementar** (diseño, 8.1 y 8.2).
- [ ] **Step 4: Verde, suite completa, capturas y comparación de Sabrina.**
- [ ] **Step 5: Validar rompiendo:** una celda vacía con 4 fotos, la leyenda encima de la foto.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): portada y galería del catálogo`

---

### Task 13: Enlaces y cifras

**Juicio:** diseño.

**Files:**
- Create: `packages/secciones/src/catalogo/enlaces/Lista.tsx`, `enlaces/Columnas.tsx`,
  `catalogo/cifras/Franja.tsx`, `cifras/Destacada.tsx`
- Modify: registro, molde, plantilla, `contenidoDeRocio`, `muestra.ts`, tests del catálogo

- [ ] **Step 1: Tests, en rojo:** `el enlace destacado usa el acento`, `cada enlace abre según su
  acción` (con `enlaceDeAccion`), `las cifras no tienen contador animado` (el HTML con `suave` muestra
  el valor final; el componente no anima números), `con dos cifras la franja las centra`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Diseñar e implementar** (diseño, 8.3 y 8.4).
- [ ] **Step 4: Verde, suite completa, capturas y comparación de Sabrina.**
- [ ] **Step 5: Validar rompiendo:** un número animado, el destacado sin acento.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): enlaces y cifras del catálogo`

---

### Task 14: Propuestas y contenidos

**Juicio:** diseño.

**Files:**
- Create: `packages/secciones/src/catalogo/propuestas/DestacadaYLista.tsx`, `propuestas/Filas.tsx`,
  `catalogo/contenidos/Tira.tsx`, `contenidos/Cuadricula.tsx`, `packages/secciones/src/basicos/Precio.tsx`
- Modify: registro, molde (queda completo: 13 tipos), plantilla (queda completa, con las 5 visibles
  de D15), `contenidoDeRocio`, `muestra.ts`, tests

**Interfaces:**
- Produces: `Precio(props: { precio: Precio | null; textos: Ajustes["textosDePrecios"] }): ReactNode`
  (formato `es-AR`, sin decimales; "Desde" y "A consultar" del sitio). La tarea 3 del molde de
  perfumerías le suma el precio promocional.

- [ ] **Step 1: Tests, en rojo:** `sin destacada todas las propuestas son filas`, `una propuesta sola
  es un panel centrado`, `el precio se escribe en pesos sin decimales`, `sin monto dice el texto de
  a consultar del sitio`, `el ícono de la red va debajo de la portada, no encima`, `la plantilla
  completa nace con portada, sobre mí, propuestas, testimonios y contacto visibles y pasa la regla de
  familias`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Diseñar e implementar** (diseño, 8.5 y 8.6).
- [ ] **Step 4: Verde, suite completa, capturas y comparación de Sabrina.**
- [ ] **Step 5: Validar rompiendo:** "A consultar" escrito en el componente (falla el test de textos
  escritos), el ícono encima de la portada.
- [ ] **Step 6: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(secciones): propuestas y contenidos del catálogo`

---

### Task 15: Sabrina suma secciones del catálogo de su rubro

**Juicio:** diseño. El público de Sabrina no ve ningún cambio.

**Files:**
- Modify: `packages/cms-client/src/catalogo/sabrina/molde.ts` (`galeria`, `contenidos`, `cifras`,
  `enlaces`, con todas sus variantes)
- Modify: los tests del molde de Sabrina; `sites/influencers/sabrina/tests/registro.test.ts`

- [ ] **Step 1: Tests, en rojo:** `el molde de Sabrina ofrece galería, contenidos, cifras y enlaces`,
  `cada una tiene componente en el registro de Sabrina`, `cada una se arma con las dos paletas de
  Sabrina`.
- [ ] **Step 2: Correrlos y verlos fallar.**
- [ ] **Step 3: Implementar y mirar.** En la base de capturas, sumar cada sección (oculta y después
  visible) a un sitio de prueba del molde `sabrina` y capturar con sus dos paletas y su tipografía.
  La que no se vea bien con su diseño no se suma; se anota por qué en `decisiones.md`.
- [ ] **Step 4: Verde, suite completa y comparación de Sabrina** (su contenido publicado no se tocó:
  cero diferencias).
- [ ] **Step 5: `pnpm typecheck`, `pnpm lint` y commit.**
  `feat(sabrina): el molde suma secciones del catálogo de marca personal`

---

### Task 16: Documentos y verificación de punta a punta

**Juicio:** integración.

**Files:**
- Modify: `docs/arquitectura/overview.md` (aplicación genérica, molde, parámetro, proyecto 4 cerrado
  en el roadmap), `docs/anti-ia-principios.md` (las familias nuevas y la regla de las cifras),
  `CLAUDE.md` si la estructura del monorepo cambia (`sites/genericos/`)
- Sin otros archivos del repo, salvo arreglos que la verificación destape (cada uno con su test y su
  commit).

- [ ] **Step 1: Documentos.** Sin em-dash. Commit: `docs: molde de marca personal en el overview y
  las reglas anti-IA`.
- [ ] **Step 2: El camino completo, sobre la base de capturas:** como Axs, crear el cliente
  `ana-gauna` y su sitio de marca personal desde el panel; abrir la vista previa (siluetas y
  avisos); como su dueña, intentar publicar (rechazado con los mensajes de ejemplo, fotos y, si
  corresponde, lugares); cambiar textos, subir fotos, mostrar una sexta sección (rechazado por
  lugares), ocultar otra, publicar; abrir `http://ana-gauna.localhost:3102/`. Capturas y consola sin
  errores.
- [ ] **Step 3: La tanda de capturas** del muestrario, completa: 13 tipos, cada variante, cada
  paleta, los cuatro contenidos, a 1440 y 390. Cada campo en su tope (`maximo`): si algo se rompe, se
  baja el tope con su test. En `.superpowers/sdd/capturas/marca-personal/tarea-16/`.
- [ ] **Step 4: Romper las reglas a propósito sobre una copia del código** (un `git worktree`
  temporal fuera del repo), una por una: lugares, foto faltante, texto de ejemplo, mínimos,
  destacados, slugs reservados, exclusivas en un molde genérico, `resolverSlug`, el proxy con `/s/`,
  la cookie con `Domain`. La suite nota cada una. Anotar la tabla.
- [ ] **Step 5: Desmontar** bases `axs_verif_*`, worktrees y procesos, y comprobar que el entorno
  quedó como estaba.

---

## Cierre

- [ ] Revisión de la rama completa, con las reglas afectadas rotas a propósito sobre una copia.
- [ ] Una sola tanda de arreglos y una segunda revisión limitada a esa tanda.
- [ ] Fabricio aprueba las capturas de las tareas 10 a 15 antes de fusionar, y revisa las decisiones
  marcadas en `decisiones.md` (o las de `.superpowers/sdd/preguntas-4-y-4b.md`).
- [ ] `decisiones.md` con las decisiones del plan usadas (DP1 a DP9) y lo que la ejecución haya
  cambiado.
- [ ] `README.md` con la sección `## Cierre`: lo verificado, lo no verificado, lo diferido, y los
  pasos para el entorno local (migraciones, el parámetro nace en 5, el sitio de muestra en la carga
  inicial, `DOMINIO_DE_SITIOS=localhost` y el puerto de la aplicación genérica).
