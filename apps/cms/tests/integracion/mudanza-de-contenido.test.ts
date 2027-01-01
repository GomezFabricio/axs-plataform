import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Clienta } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  cargarGlobalConElEsquemaAnterior,
  crearClienta,
  crearSitio,
  esquemaDelGlobalAnterior,
  obtenerPayloadDeTest,
  publicadoDe,
} from "../soporte/fabricas";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La mudanza del contenido de Sabrina al modelo nuevo (D23 de `2026-11-test-cms-suite`, sección 14 del diseño).
 *
 * Paso 4, quitar (tarea 19): la migración `quitar_sitio_sabrina` suelta las tablas del global `sitio-sabrina` y la
 * columna `clientas.theme`. Si el global tiene contenido y Sabrina todavía no tiene su sitio en `sitios` (la copia del
 * paso 2 no se corrió), se niega y no suelta nada: el contenido real no se pierde por haber salteado un paso. Cada test
 * revierte la migración (las tablas del global vuelven, vacías), arma lo suyo en SQL crudo con
 * `cargarGlobalConElEsquemaAnterior` y la vuelve a aplicar. La copia y el adaptador de los pasos 2 y 3 se fueron con el
 * global; el test de que la copia no pierde nada vivió acá hasta la tarea 19 (ver la historia de este archivo).
 *
 * Además, la migración que suma `sitios` (paso 1) se revierte y se vuelve a aplicar sobre una base con todo lo
 * posterior aplicado.
 */

const MENSAJE_SIN_COPIA =
  "El contenido del sitio de Sabrina no se copió a la colección de sitios. Correr sitios:copiar con el código anterior antes de esta migración.";

const MIGRACION_QUITAR = migracionDelTramo(migracionesEntre("_quitar_sitio_sabrina", "_quitar_sitio_sabrina"), "_quitar_sitio_sabrina");

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Revierte la migración que quita el global si está aplicada: las tablas del global vuelven, vacías. */
async function conLaMigracionRevertida(): Promise<void> {
  if ((await esquemaDelGlobalAnterior()).tablas === 0) await MIGRACION_QUITAR.down(await argumentosDeMigracion(payload));
}

async function aplicarLaMigracion(): Promise<void> {
  await MIGRACION_QUITAR.up(await argumentosDeMigracion(payload));
}

/** El mensaje de la base, venga suelto o envuelto por el driver (`cause`). */
function mensajesDe(error: unknown): string[] {
  const mensajes: string[] = [];
  for (let actual = error; actual instanceof Error; actual = actual.cause) mensajes.push(actual.message);
  return mensajes;
}

/** El cliente `sabrina`, creado una vez para este archivo (el slug es único). */
let sabrina: Clienta | undefined;
async function clienteSabrina(): Promise<Clienta> {
  sabrina ??= await crearClienta({ slug: "sabrina", nombre: "Sabrina Báez" });
  return sabrina;
}

/** Deja al cliente `sabrina` sin sitio (si lo tenía, con sus versiones): cada test arma el suyo. */
async function quitarElSitioDeSabrina(): Promise<void> {
  const { docs } = await payload.find({
    collection: "sitios",
    where: { clienta: { equals: (await clienteSabrina()).id } },
    depth: 0,
    overrideAccess: true,
  });
  for (const sitio of docs) await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

describe("la migración que quita el global de Sabrina (paso 4)", () => {
  beforeEach(conLaMigracionRevertida);

  it("revertirla rearma las tablas del global, vacías, y la columna theme: el código anterior puede arrancar", async () => {
    expect(await esquemaDelGlobalAnterior()).toEqual({ tablas: 13, tipoEnumerado: true, columnaTheme: true });
  });

  it("pasa en una base sin contenido en el global (una instalación nueva)", async () => {
    await aplicarLaMigracion();

    expect(await esquemaDelGlobalAnterior()).toEqual({ tablas: 0, tipoEnumerado: false, columnaTheme: false });
  });

  it("se niega también si todavía no existe el cliente sabrina", async () => {
    // Va antes de que cualquier test cree el cliente (`clienteSabrina` lo crea una vez por archivo).
    expect(sabrina).toBeUndefined();
    await cargarGlobalConElEsquemaAnterior({ nombre: "Sabrina Báez" });

    const error = await aplicarLaMigracion().then(
      () => undefined,
      (causa: unknown) => causa,
    );

    expect(mensajesDe(error)).toContain(MENSAJE_SIN_COPIA);
    expect((await esquemaDelGlobalAnterior()).tablas).toBe(13);
  });

  it("la migración que quita el global se niega si Sabrina no tiene sitio", async () => {
    // El cliente `sabrina` existe y no tiene ningún sitio.
    await quitarElSitioDeSabrina();
    const { totalDocs } = await payload.count({ collection: "sitios", where: { clienta: { equals: (await clienteSabrina()).id } }, overrideAccess: true });
    expect(totalDocs).toBe(0);
    await cargarGlobalConElEsquemaAnterior({ nombre: "Sabrina Báez" });

    const error = await aplicarLaMigracion().then(
      () => undefined,
      (causa: unknown) => causa,
    );

    expect(mensajesDe(error)).toContain(MENSAJE_SIN_COPIA);
    expect(await esquemaDelGlobalAnterior()).toEqual({ tablas: 13, tipoEnumerado: true, columnaTheme: true });
  });

  it("se niega también si el cliente sabrina existe y el único sitio es de otro cliente", async () => {
    await quitarElSitioDeSabrina();
    await crearSitio(await crearClienta());
    await cargarGlobalConElEsquemaAnterior({ nombre: "Sabrina Báez" });

    const error = await aplicarLaMigracion().then(
      () => undefined,
      (causa: unknown) => causa,
    );

    expect(mensajesDe(error)).toContain(MENSAJE_SIN_COPIA);
    expect((await esquemaDelGlobalAnterior()).tablas).toBe(13);
  });

  it("pasa si Sabrina ya tiene sitio", async () => {
    await quitarElSitioDeSabrina();
    const sitio = await crearSitio(await clienteSabrina());
    await cargarGlobalConElEsquemaAnterior({ nombre: "Sabrina Báez" });

    await aplicarLaMigracion();

    expect(await esquemaDelGlobalAnterior()).toEqual({ tablas: 0, tipoEnumerado: false, columnaTheme: false });
    // El sitio no se toca.
    expect((await publicadoDe(sitio))?.id).toBe(sitio.id);
  });

  it("pasa si Sabrina tiene solo un borrador: la copia ya se hizo y alguien lo bajó", async () => {
    await quitarElSitioDeSabrina();
    await crearSitio(await clienteSabrina(), { publicado: false });
    await cargarGlobalConElEsquemaAnterior({ nombre: "Sabrina Báez" });

    await aplicarLaMigracion();

    expect((await esquemaDelGlobalAnterior()).tablas).toBe(0);
  });
});

// ─── Paso 1: la migración que suma `sitios` ──────────────────────────────────────────────────────────

const MIGRACION_SITIOS = migracionDelTramo(migracionesEntre("_sitios", "_sitios"), "_sitios");
// Las que cambian las tablas de `sitios` después: van antes al revertir y después al aplicar, en orden inverso al bajar.
const MIGRACION_DE_TEXTOS = migracionDelTramo(migracionesEntre("_textos_de_reels", "_textos_de_reels"), "_textos_de_reels");
const MIGRACIONES_DE_MARCA_PERSONAL = migracionesEntre("_marca_personal_valores", "_marca_personal_bloques");
// Las del molde de perfumes que tocan los tipos y las tablas de `sitios` (H2 del molde de perfumerías): la de valores rearma el
// molde y la paleta sin los valores de después, y la del precio promocional suma columnas a las tablas de las propuestas y de
// los ajustes. Se revierten antes que las de marca personal, la última primero, y se aplican después, en su orden. No es un
// tramo seguido: entre las dos están las de los lugares y los productos, que no tocan `sitios`.
// Las dos de las secciones de productos (tarea 4) suman un valor a `enum_accion_destino` y las tablas de sus bloques, que cuelgan
// de `sitios`: van al final de la lista, en su orden. Las dos de las secciones de lujo (tarea 6) suman el molde `casaBenitez`, sus
// paletas y dos destinos, y las tablas de sus bloques: van después, en su orden. La de la paleta oscura de Sabrina (tarea 15b del
// molde de marca personal) suma un valor a la paleta: va después. La del catálogo extendido de decants (tarea 5 del sitio de decants)
// suma columnas y tablas de lista al bloque de catálogo y a los ajustes de `sitios`: va después. Las dos de las secciones exclusivas
// de decants (tarea 11) suman tres destinos a `enum_accion_destino` y las tablas de tres bloques, que cuelgan de `sitios`: van
// después, en su orden. La del molde y las paletas de decants (tarea 12) suma el molde `decants` y dos paletas a los tipos de
// `sitios`: va después. La de la nota de la pasarela (tarea 17) suma una columna a las tablas de la pasarela que crea la de lujo, que al
// bajar las suelta y al subir las crea sin ella: va después. La de la foto del decant (tarea 1 del rediseño de los sitios) suma una
// columna a `productos`, que la de productos suelta con `CASCADE` al bajar: va después. La de las variantes del rediseño (tarea 2) suma
// valores a los tipos de la variante de los bloques de `sitios`, que las de bloques sueltan y vuelven a crear sin ellos: va después.
// va después. La de la portada con giro (tarea 3) suma columnas y una clave foránea a las tablas de la portada, que la de bloques de marca
// personal suelta y vuelve a crear sin ellas: va al final, es la última registrada y la primera que baja.
const MIGRACIONES_DE_PERFUMES = [
  ...migracionesEntre("_perfumes_valores", "_perfumes_valores"),
  ...migracionesEntre("_precio_promocional", "_precio_promocional"),
  ...migracionesEntre("_perfumes_secciones_valores", "_perfumes_secciones_bloques"),
  ...migracionesEntre("_lujo_valores", "_lujo_bloques"),
  ...migracionesEntre("_paleta_oscura_de_sabrina", "_paleta_oscura_de_sabrina"),
  ...migracionesEntre("_decants_catalogo", "_decants_catalogo"),
  ...migracionesEntre("_decants_secciones_valores", "_decants_secciones_bloques"),
  ...migracionesEntre("_decants_valores", "_decants_valores"),
  ...migracionesEntre("_decants_pasarela_nota", "_decants_pasarela_nota"),
  ...migracionesEntre("_rediseno_productos", "_rediseno_productos"),
  ...migracionesEntre("_rediseno_valores", "_rediseno_valores"),
  ...migracionesEntre("_rediseno_portada", "_rediseno_portada"),
  ...migracionesEntre("_rediseno_secciones", "_rediseno_secciones"),
  // El contador de la vitrina (ronda 1 de la tarea 10 del rediseño): dos columnas de las tablas del catálogo. Es la última registrada:
  // baja antes que todas y sube después.
  ...migracionesEntre("_rediseno_contador", "_rediseno_contador"),
  // El molde y las paletas de Axs (tarea 2 del sitio de Axs): valores nuevos de los tipos del molde y de la paleta, que la de decants
  // suelta y vuelve a crear sin ellos: baja después de la de los bloques de Axs y sube antes.
  ...migracionesEntre("_molde_axs_valores", "_molde_axs_valores"),
  // Los bloques de Axs (tareas 3 y 4 del sitio de Axs): ocho valores nuevos del destino de una acción, que las de valores de esta tanda
  // sueltan y vuelven a crear sin ellos, y las tablas de sus secciones. Bajan antes que todas salvo las de comercios, y suben después.
  ...migracionesEntre("_bloques_de_axs_1", "_bloques_de_axs_2"),
  // Las dos del molde de comercios y la de los textos de la maqueta de Axs: valores nuevos de los tipos del molde, de los rubros y de los
  // grupos de filtros, y columnas de los productos, del parámetro, de los rubros, de los planes y de «A medida» de Axs, que las de antes
  // rearman o sueltan sin ellos. Son las últimas registradas: bajan antes que todas y suben después.
  ...migracionesEntre("_comercios_valores", "_axs_garantia_y_cierres"),
];

/** Cuántas tablas de la colección `sitios` y de sus versiones tiene la base. */
async function tablasDeSitios(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.tables
    WHERE table_schema = 'public' AND (table_name LIKE 'sitios%' OR table_name LIKE '\\_sitios%')`);
  return Number(rows[0]?.["total"]);
}

describe("la migración que suma la colección de sitios (paso 1)", () => {
  let tablasTrasRevertir: number;
  let tablasTrasAplicar: number;

  beforeAll(async () => {
    const argumentos = await argumentosDeMigracion(payload);
    for (const migracion of [...MIGRACIONES_DE_PERFUMES].reverse()) await migracion.down(argumentos);
    for (const migracion of [...MIGRACIONES_DE_MARCA_PERSONAL].reverse()) await migracion.down(argumentos);
    await MIGRACION_DE_TEXTOS.down(argumentos);
    await MIGRACION_SITIOS.down(argumentos);
    tablasTrasRevertir = await tablasDeSitios();
    await MIGRACION_SITIOS.up(argumentos);
    await MIGRACION_DE_TEXTOS.up(argumentos);
    for (const migracion of MIGRACIONES_DE_MARCA_PERSONAL) await migracion.up(argumentos);
    for (const migracion of MIGRACIONES_DE_PERFUMES) await migracion.up(argumentos);
    tablasTrasAplicar = await tablasDeSitios();
    // Baja y sube casi todo el lote (cada una corre las negativas de la tanda): con las dos de comercios pasa de los 30 s de siempre
    // cuando la suite entera corre a la vez.
  }, 120_000);

  it("revertirla quita las tablas de sitios y aplicarla las vuelve a crear", () => {
    expect(tablasTrasRevertir).toBe(0);
    expect(tablasTrasAplicar).toBeGreaterThan(0);
  });

  it("revertir y volver a aplicar deja la base lista para guardar un sitio", async () => {
    const sitio = await crearSitio(await crearClienta());

    expect((await publicadoDe(sitio))?.id).toBe(sitio.id);
  });

  it("y los moldes y las paletas de después siguen en sus tipos", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT t.typname, string_agg(e.enumlabel, ',' ORDER BY e.enumsortorder) AS valores FROM pg_enum e
      JOIN pg_type t ON t.oid = e.enumtypid WHERE t.typname IN ('enum_sitios_molde', 'enum__sitios_v_version_paleta')
      GROUP BY t.typname ORDER BY t.typname`);

    // Cada tanda posterior suma los suyos al final: el test mira que estén los de marca personal y los del molde de perfumes, no
    // la lista entera, así una tanda nueva no lo cambia.
    const valoresDe = (tipo: string) => String(rows.find((fila) => fila["typname"] === tipo)?.["valores"] ?? "").split(",");
    expect(rows.map((fila) => fila["typname"])).toEqual(["enum__sitios_v_version_paleta", "enum_sitios_molde"]);
    for (const paleta of ["sabrinaRosa", "sabrinaAlternativa", "lapacho", "banado", "laguna", "noche", "azahar", "iris", "oud"]) {
      expect(valoresDe("enum__sitios_v_version_paleta")).toContain(paleta);
    }
    for (const molde of ["sabrina", "marcaPersonal", "perfumes"]) expect(valoresDe("enum_sitios_molde")).toContain(molde);
  });
});
