import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { emitirDesafio } from "@/altas/dominio/desafio";
import { ETIQUETA_DE_LA_DIRECCION, huellaConEtiqueta } from "@/altas/dominio/firma";
import { crearAlta, esAltaRechazada, type DatosDelAlta } from "@/altas/servicios/crearAlta";
import { parametrosDeAltas } from "@/globals/Parametros";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { obtenerPayloadDeTest, peticionDeSistema } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * El rubro de comercios en el alta (tarea 1 del molde de comercios, diseño 5.5): nace cerrado en una base que ya guardó sus rubros
 * abiertos (la lista guardada no lo tiene, y la migración no toca datos) y abierto en una base nueva, como los otros. El formulario
 * ofrece los rubros abiertos en el orden del alta («Marca personal, Comercio y Perfumería», `ORDEN_DE_LOS_RUBROS`), y un alta de
 * comercios arma un sitio de ese molde con el nombre de la marca, como perfumes.
 *
 * Los tests corren en orden: el primero mira el global sin guardar, antes de que los demás lo guarden.
 */

let payload: Payload;
let numero = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

async function fijarRubrosAbiertos(rubrosAbiertos: readonly string[]): Promise<void> {
  await payload.updateGlobal({ slug: "parametros", data: { altas: { rubrosAbiertos } } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

function datos(extra?: Partial<DatosDelAlta>): DatosDelAlta {
  numero += 1;
  return { rubro: "comercios", nombre: "Lucía Benítez", marca: `Calzados del Puerto ${numero}`, colores: ["verde"], prefiereOscuro: false, ...extra };
}

function sola() {
  numero += 1;
  return {
    origen: "sola" as const,
    desafio: emitirDesafio(payload.secret, 16, new Date()),
    huellaDeLaDireccion: huellaConEtiqueta(`192.0.2.${numero}`, payload.secret, ETIQUETA_DE_LA_DIRECCION),
  };
}

/** Lo que el formulario del alta recibe de la ruta pública, desde una dirección nueva detrás de un proxy propio. */
async function opcionesDelAlta(): Promise<{ rubros: Array<{ clave: string; etiqueta: string }> }> {
  vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
  numero += 1;
  const respuesta = await pedir("GET", "/api/altas/opciones", { cabeceras: { "x-forwarded-for": `198.51.100.7, 10.41.0.${numero % 250}` } });
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return respuesta.json();
}

describe("el rubro de comercios en el alta", () => {
  it("sin nada guardado, los tres rubros nacen abiertos", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM parametros_altas_rubros_abiertos`);
    expect(rows[0]).toEqual({ total: 0 });

    expect((await parametrosDeAltas(await peticionDeSistema())).rubrosAbiertos).toEqual(["marcaPersonal", "perfumes", "comercios"]);
  });

  it("con los rubros abiertos ya guardados, comercios nace cerrado y un alta de comercios se rechaza con rubroCerrado", async () => {
    // Lo que tiene una base que ya existe: los dos rubros de antes, guardados.
    await fijarRubrosAbiertos(["marcaPersonal", "perfumes"]);

    expect((await parametrosDeAltas(await peticionDeSistema())).rubrosAbiertos).toEqual(["marcaPersonal", "perfumes"]);
    const error = await crearAlta(await peticionDeSistema(), datos(), sola()).catch((rechazo: unknown) => rechazo);
    expect(esAltaRechazada(error)).toBe(true);
    expect((error as { motivo: string }).motivo).toBe("rubroCerrado");
  });

  it("las opciones del alta dicen Marca personal, Comercio y Perfumería, en ese orden", async () => {
    // Guardados en otro orden: el formulario los muestra en el del alta.
    await fijarRubrosAbiertos(["perfumes", "comercios", "marcaPersonal"]);

    expect((await opcionesDelAlta()).rubros).toEqual([
      { clave: "marcaPersonal", etiqueta: "Marca personal" },
      { clave: "comercios", etiqueta: "Comercio" },
      { clave: "perfumes", etiqueta: "Perfumería" },
    ]);
    // Con uno cerrado, los otros dos, en el mismo orden.
    await fijarRubrosAbiertos(["perfumes", "comercios"]);
    expect((await opcionesDelAlta()).rubros.map(({ clave }) => clave)).toEqual(["comercios", "perfumes"]);
  });

  it("un alta de comercios abierta crea un sitio de molde comercios que se llama como la marca", async () => {
    await fijarRubrosAbiertos(["marcaPersonal", "perfumes", "comercios"]);
    const entrada = datos();

    const creada = await crearAlta(await peticionDeSistema(), entrada, sola());

    const alta = await payload.findByID({ collection: "altas", id: creada.altaId, depth: 0, overrideAccess: true });
    expect(alta.rubro).toBe("comercios");
    const { docs } = await payload.find({ collection: "sitios", where: { clienta: { equals: alta.clienta } }, draft: true, depth: 0, overrideAccess: true });
    expect(docs).toHaveLength(1);
    expect(docs[0]).toMatchObject({ molde: "comercios", nombre: entrada.marca });
    // La paleta es una de las del molde: el verde da Bañado.
    expect(docs[0]?.paleta).toBe("banado");
  });
});
