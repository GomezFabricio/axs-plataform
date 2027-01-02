import { ValidationError } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { Clienta, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { contenidoMinimoDeMarcaPersonal, crearClienta, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import { PALABRAS_DE_PERFUME } from "../soporte/palabrasDePerfume";

/**
 * Los filtros que se ofrecen en un catálogo, según el molde del sitio (tarea 1 del molde de comercios, diseño 5.2; F2 del preflight y su
 * corrección tras la revisión). En perfumes y decants, los de siempre; en comercios, la categoría y la marca. Una regla de cada guardado
 * (borradores incluidos, para todos) rechaza un grupo que el molde no ofrece, salvo que ese mismo bloque ya lo tuviera guardado: así
 * pasar de molde un sitio con un catálogo no falla, y el armado decide qué grupos manda.
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

function mensaje(grupo: string, molde: string): string {
  return `El filtro «${grupo}» no se ofrece en el molde ${molde}. Sacalo de los filtros que se ofrecen.`;
}

/**
 * El mensaje cuando el molde no le pone nombre al grupo (en comercios, los de perfume): no lo nombra, así el panel de un comercio no dice
 * «Género» ni «Familia olfativa» (revisión final del molde de comercios, Minor del mensaje; D25). Uno por catálogo.
 */
function mensajeSinNombre(molde: string): string {
  return `Uno de los filtros elegidos no se ofrece en el molde ${molde}. Sacalo de los filtros que se ofrecen.`;
}

/** Los rótulos de los grupos de perfume, que el panel de un comercio no muestra. */
const ROTULOS_DE_PERFUME = /Género|Familia|olfativa|Momento|Estación/;

/** Los mensajes de un rechazo de la API local y la ruta de cada uno. */
async function rechazo(promesa: Promise<unknown>): Promise<Array<{ message: string; path: string }>> {
  try {
    await promesa;
  } catch (error) {
    if (error instanceof ValidationError) return (error.data as { errors: Array<{ message: string; path: string }> }).errors;
    throw error;
  }
  throw new Error("Se esperaba un rechazo y el guardado pasó");
}

const TEXTOS_DEL_CATALOGO = { todos: "Todos", verMas: "Ver más", sinResultados: "Nada con ese filtro.", consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" };

/** Un catálogo oculto (sin productos no se publica visible) con lo que pide para publicarse, que filtra por esos grupos. */
function catalogo(grupos: readonly string[]): Record<string, unknown> {
  return {
    blockType: "catalogo",
    variante: "grilla",
    visible: false,
    titulo: "Lo que hay",
    mostrarFiltros: true,
    gruposDeFiltros: grupos,
    accion: { tipo: "whatsapp", mensaje: null },
    mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?",
    textos: TEXTOS_DEL_CATALOGO,
  };
}

const PALETA = { perfumes: "azahar", comercios: "lapacho" } as const;

/**
 * Un sitio del molde con las cuatro secciones visibles del contenido mínimo y, al final, un catálogo que filtra por esos grupos. En
 * borrador, salvo que se pida publicado: el molde se cambia solo al publicar.
 */
async function sitioCon(clienta: Clienta, molde: "perfumes" | "comercios", grupos: readonly string[], publicado = false): Promise<Sitio> {
  const base = await contenidoMinimoDeMarcaPersonal(clienta);
  const secciones = [...(base["secciones"] as unknown[]), catalogo(grupos)];
  return crearSitio(clienta, { publicado, datos: { ...base, molde, paleta: PALETA[molde], secciones } });
}

/** El índice del catálogo en las secciones de `sitioCon`. */
const CATALOGO = 4;

async function leido(sitio: Pick<Sitio, "id">): Promise<Sitio> {
  return payload.findByID({ collection: "sitios", id: sitio.id, draft: true, depth: 0, overrideAccess: true });
}

function gruposDe(sitio: Sitio): unknown {
  return (sitio.secciones ?? []).find((seccion) => seccion.blockType === "catalogo")?.["gruposDeFiltros" as never];
}

/**
 * Cambia el molde y la paleta del sitio como el sistema, publicándolo (solo Axs cambia el molde, y solo al publicar), con las secciones
 * que ya tiene o con otras.
 */
function cambiarElMolde(sitio: Sitio, molde: "perfumes" | "comercios", secciones?: unknown[]) {
  return payload.update({
    collection: "sitios",
    id: sitio.id,
    data: { molde, paleta: PALETA[molde], _status: "published", ...(secciones ? { secciones } : {}) } as never,
    depth: 0,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

describe("los filtros que se ofrecen según el molde", () => {
  it("un catálogo de perfumes que guarda género y categoría se rechaza con el mensaje del grupo y del molde", async () => {
    const errores = await rechazo(sitioCon(await crearClienta(), "perfumes", ["genero", "categoria"]));

    expect(errores).toEqual([{ message: mensaje("Categoría", "Perfumería"), path: `secciones.${CATALOGO}.gruposDeFiltros` }]);
  });

  it("en perfumes los cinco de siempre se guardan como hoy", async () => {
    const sitio = await sitioCon(await crearClienta(), "perfumes", ["genero", "familia", "casa"]);

    expect(gruposDe(await leido(sitio))).toEqual(["genero", "familia", "casa"]);
  });

  it("un catálogo de comercios que guarda el género como valor nuevo se rechaza", async () => {
    const clienta = await crearClienta();
    expect(await rechazo(sitioCon(clienta, "comercios", ["genero"]))).toEqual([{ message: mensajeSinNombre("Comercio"), path: `secciones.${CATALOGO}.gruposDeFiltros` }]);

    // Y sumárselo a uno que ya existe, también: el bloque guardado no lo tenía.
    const sitio = await sitioCon(clienta, "comercios", ["categoria", "casa"]);
    const secciones = structuredClone((await leido(sitio)).secciones ?? []) as unknown as Array<Record<string, unknown>>;
    secciones[CATALOGO]!["gruposDeFiltros"] = ["categoria", "genero"];
    expect(await rechazo(payload.update({ collection: "sitios", id: sitio.id, data: { secciones } as never, draft: true, overrideAccess: true }))).toEqual([
      { message: mensajeSinNombre("Comercio"), path: `secciones.${CATALOGO}.gruposDeFiltros` },
    ]);
    expect(gruposDe(await leido(sitio))).toEqual(["categoria", "casa"]);
  });

  it("un bloque que ya tenía un grupo fuera del molde nuevo se guarda después del cambio de molde", async () => {
    // De perfumes a comercios, con género y familia guardados: se guarda, y los grupos quedan.
    const dePerfumes = await sitioCon(await crearClienta(), "perfumes", ["genero", "familia"], true);
    await cambiarElMolde(dePerfumes, "comercios");
    const comoComercio = await leido(dePerfumes);
    expect(comoComercio.molde).toBe("comercios");
    expect(gruposDe(comoComercio)).toEqual(["genero", "familia"]);

    // Volver a guardarlo, con los mismos grupos, también pasa; uno nuevo fuera del molde, no.
    const secciones = structuredClone(comoComercio.secciones ?? []) as unknown as Array<Record<string, unknown>>;
    await payload.update({ collection: "sitios", id: dePerfumes.id, data: { secciones } as never, draft: true, overrideAccess: true });
    secciones[CATALOGO]!["gruposDeFiltros"] = ["genero", "momento"];
    expect(await rechazo(payload.update({ collection: "sitios", id: dePerfumes.id, data: { secciones } as never, draft: true, overrideAccess: true }))).toEqual([
      { message: mensajeSinNombre("Comercio"), path: `secciones.${CATALOGO}.gruposDeFiltros` },
    ]);

    // Y al revés: de comercios a perfumes con la categoría guardada.
    const deComercios = await sitioCon(await crearClienta(), "comercios", ["categoria", "casa"], true);
    await cambiarElMolde(deComercios, "perfumes");
    expect(gruposDe(await leido(deComercios))).toEqual(["categoria", "casa"]);
  });

  it("el mismo grupo en un bloque nuevo no cuenta como guardado: se compara con el mismo bloque, por su id", async () => {
    const sitio = await sitioCon(await crearClienta(), "perfumes", ["genero", "familia"], true);
    const guardado = structuredClone((await leido(sitio)).secciones ?? []) as unknown as Array<Record<string, unknown>>;
    // Otro catálogo, sin id, con los mismos dos grupos en otro orden (no los de partida, que el guardado cambia por los del molde,
    // `catalogo-sumado-desde-el-espacio-de-axs.test.ts`): en comercios son valores nuevos.
    const conOtro = [...guardado.slice(0, CATALOGO), { ...guardado[CATALOGO]!, id: undefined, gruposDeFiltros: ["familia", "genero"] }];

    expect(await rechazo(cambiarElMolde(sitio, "comercios", conOtro))).toEqual([{ message: mensajeSinNombre("Comercio"), path: `secciones.${CATALOGO}.gruposDeFiltros` }]);
  });

  it("en comercios el rechazo de un filtro de perfume no nombra ningún dato de perfume, y sale una vez por catálogo", async () => {
    const errores = await rechazo(sitioCon(await crearClienta(), "comercios", ["familia", "momento", "estacion"]));

    expect(errores).toEqual([{ message: mensajeSinNombre("Comercio"), path: `secciones.${CATALOGO}.gruposDeFiltros` }]);
    expect(errores[0]!.message).not.toMatch(ROTULOS_DE_PERFUME);
    expect(errores[0]!.message).not.toMatch(PALABRAS_DE_PERFUME);
  });
});
