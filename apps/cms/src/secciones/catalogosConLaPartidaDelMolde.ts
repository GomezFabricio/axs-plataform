import type { CollectionBeforeChangeHook } from "payload";
import { TEXTOS_DE_DATOS_DE_PERFUME, elMoldeTieneDatosDePerfume, vocabularioDeProducto } from "@axs/cms-client";
import { esRegistro } from "./formaDePayload";

type Registro = Record<string, unknown>;

/**
 * Lo de partida de un catálogo nuevo según el molde del documento (revisión final del molde de comercios, Important 1; D25). Los valores de
 * partida de un campo salen del molde del sitio del espacio (`vocabularioDelEspacio`), que es presentación: en el espacio de Axs no hay
 * molde, y un catálogo que Axs suma desde ahí al sitio de un comercio nace con los filtros de género y familia y el contador «Se ven {n}
 * perfumes». Al guardar, el servidor le pone lo de partida del molde del documento: los filtros y cada texto que siguen iguales a la partida
 * de siempre, nada más; un texto o unos filtros que alguien cambió quedan como llegaron. Los textos que solo usan los datos de perfume
 * (`TEXTOS_DE_DATOS_DE_PERFUME`) no se tocan: el panel de un comercio no los muestra, el contrato los manda vacíos (`aTextos`), y guardados
 * con su texto de siempre el sitio se puede volver a publicar si pasa a perfumes, donde son obligatorios.
 *
 * Solo en un molde sin datos de perfume (comercios): en perfumes, decants o sin molde el vocabulario es el de siempre y nada cambia. Solo en
 * un catálogo nuevo, uno que lo guardado no tiene con ese id: un catálogo que ya estaba (el de un sitio que pasa de perfumes a comercios)
 * conserva lo suyo, como pide el cambio de molde (F2).
 */

const DE_SIEMPRE = vocabularioDeProducto(undefined);
const DE_DATOS_DE_PERFUME = new Set<string>(TEXTOS_DE_DATOS_DE_PERFUME);

function sonLosDePartida(grupos: unknown): boolean {
  const dePartida = DE_SIEMPRE.gruposDeFiltrosDePartida;
  return Array.isArray(grupos) && grupos.length === dePartida.length && grupos.every((grupo, indice) => grupo === dePartida[indice]);
}

/** El catálogo con lo de partida de ese molde donde todavía tiene la de siempre. Devuelve uno nuevo, o el mismo si no cambia nada. */
export function catalogoConLaPartidaDelMolde(catalogo: Registro, molde: unknown): Registro {
  const delMolde = vocabularioDeProducto(molde);
  if (delMolde === DE_SIEMPRE) return catalogo;
  const siempre: Readonly<Record<string, string>> = DE_SIEMPRE.textosDePartidaDelCatalogo;
  const nuevos: Readonly<Record<string, string>> = delMolde.textosDePartidaDelCatalogo;
  const cambia = (nombre: string, valor: unknown) => Object.hasOwn(siempre, nombre) && !DE_DATOS_DE_PERFUME.has(nombre) && valor === siempre[nombre];
  const textos = catalogo["textos"];
  return {
    ...catalogo,
    ...(sonLosDePartida(catalogo["gruposDeFiltros"]) ? { gruposDeFiltros: [...delMolde.gruposDeFiltrosDePartida] } : {}),
    ...(esRegistro(textos)
      ? { textos: Object.fromEntries(Object.entries(textos).map(([nombre, valor]) => [nombre, cambia(nombre, valor) ? nuevos[nombre] : valor])) }
      : {}),
  };
}

/**
 * El hook de `sitios`: va antes de las reglas de cada guardado, que juzgan los filtros ya cambiados, y corre en cada guardado (borradores
 * incluidos) y para todos. El molde es el del documento que queda: el que llega o, si no llega, el guardado.
 */
export const catalogosNuevosConLaPartidaDelMolde: CollectionBeforeChangeHook = ({ data, operation, originalDoc }) => {
  if (operation !== "create" && operation !== "update") return data;
  const secciones = data["secciones"];
  if (!Array.isArray(secciones)) return data;
  const original: Registro = esRegistro(originalDoc) ? originalDoc : {};
  const molde = data["molde"] ?? original["molde"];
  if (elMoldeTieneDatosDePerfume(molde)) return data;
  const guardados = new Set(
    (Array.isArray(original["secciones"]) ? original["secciones"] : []).flatMap((seccion: unknown) =>
      esRegistro(seccion) && seccion["blockType"] === "catalogo" && typeof seccion["id"] === "string" ? [seccion["id"]] : [],
    ),
  );
  return {
    ...data,
    secciones: secciones.map((seccion: unknown) =>
      esRegistro(seccion) && seccion["blockType"] === "catalogo" && !(typeof seccion["id"] === "string" && guardados.has(seccion["id"])) ? catalogoConLaPartidaDelMolde(seccion, molde) : seccion,
    ),
  };
};
