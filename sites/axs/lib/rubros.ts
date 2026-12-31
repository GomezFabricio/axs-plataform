import { CLAVES_DE_MOLDE_GENERICO, type ClaveMoldeGenerico } from "@axs/cms-client/claves";
import type { ContenidoDeSitio, RubroDeAxs } from "@axs/cms-client";
import type { OpcionesDeLaVidriera } from "./contenido";

/**
 * Los rubros de la vidriera (secciones 6 y 8.2 del diseño): la ruta de la página de cada uno y cuáles se ofrecen. La ruta la arma el
 * sitio, nunca el CMS, y no es la clave del molde: `/rubros/perfumerias`, no `/rubros/perfumes`.
 */

/** El tramo de la dirección de la página de cada rubro. El tipo pide uno por molde genérico: un molde nuevo sin ruta no compila. */
export const RUTA_DE_RUBRO: Readonly<Record<ClaveMoldeGenerico, string>> = {
  marcaPersonal: "marca-personal",
  perfumes: "perfumerias",
  comercios: "comercios",
};

/** La dirección de la página de un rubro. */
export function rutaDelRubro(rubro: ClaveMoldeGenerico): string {
  return `/rubros/${RUTA_DE_RUBRO[rubro]}`;
}

/** El rubro de un tramo de dirección, o `null` si no es la ruta de ninguno (la clave interna, otra forma de escribirla, cualquier otra cosa). */
export function rubroDeLaRuta(ruta: string): ClaveMoldeGenerico | null {
  return CLAVES_DE_MOLDE_GENERICO.find((rubro) => RUTA_DE_RUBRO[rubro] === ruta) ?? null;
}

/**
 * Los rubros que muestra la vidriera, en el orden del documento, y si cada uno tiene su botón y su página (D21, D45):
 * - con las opciones del alta, solo los del contenido que el alta acepta, cada uno con su página;
 * - si el alta no acepta ninguno, los del contenido, sin botón ni página: la sección sigue diciendo qué hace Axs;
 * - si las opciones no llegaron (`null`), los del contenido, con su página: el alta decide igual.
 */
export function rubrosQueSeOfrecen(contenido: Pick<ContenidoDeSitio, "secciones">, opciones: OpcionesDeLaVidriera | null): Array<{ rubro: RubroDeAxs; conPagina: boolean }> {
  const seccion = contenido.secciones.find((una) => una.tipo === "axsRubros");
  const rubros = seccion?.tipo === "axsRubros" ? seccion.rubros : [];
  if (opciones === null) return rubros.map((rubro) => ({ rubro, conPagina: true }));
  if (opciones.rubros.length === 0) return rubros.map((rubro) => ({ rubro, conPagina: false }));
  return rubros.filter((rubro) => opciones.rubros.includes(rubro.rubro)).map((rubro) => ({ rubro, conPagina: true }));
}

type Ofrecido = { rubro: RubroDeAxs; conPagina: boolean };

/**
 * Los rubros de una lista de ofrecidos sin los que son un caso de otro de la lista que tiene página: ese caso se muestra dentro de la página
 * de su rubro y no aparte (molde de comercios, 5.7). Un caso cuyo rubro no está en la lista, o no tiene página (D45), se queda: vuelve al
 * inicio. Es la regla de `rubrosDelInicio`, sobre una lista ya ofrecida (la que dibuja la página de un rubro y la vista previa).
 */
export function sinLosCasos(ofrecidos: readonly Ofrecido[]): Ofrecido[] {
  const conPagina = new Set(ofrecidos.filter((ofrecido) => ofrecido.conPagina).map(({ rubro }) => rubro.rubro));
  return ofrecidos.filter(({ rubro }) => rubro.esUnCasoDe === null || !conPagina.has(rubro.esUnCasoDe));
}

/** Los casos de un rubro dentro de una lista de ofrecidos: los que tienen página y lo dicen, en el orden de la lista. Sin página del rubro, ninguno. */
export function losCasosDe(ofrecidos: readonly Ofrecido[], rubro: ClaveMoldeGenerico): RubroDeAxs[] {
  if (!ofrecidos.some((ofrecido) => ofrecido.conPagina && ofrecido.rubro.rubro === rubro)) return [];
  return ofrecidos.filter((ofrecido) => ofrecido.conPagina && ofrecido.rubro.esUnCasoDe === rubro).map(({ rubro: caso }) => caso);
}

/**
 * Los rubros que dibuja el inicio: los de `rubrosQueSeOfrecen` menos los casos cuyo rubro también se ofrece con página. Un caso conserva
 * su página y su alta (`rubrosQueSeOfrecen` no cambia); solo cambia dónde se lo ve. Si su rubro no se ofrece, el caso vuelve al inicio; si
 * el caso mismo no se ofrece, no se ve en ningún lado.
 */
export function rubrosDelInicio(contenido: Pick<ContenidoDeSitio, "secciones">, opciones: OpcionesDeLaVidriera | null): Ofrecido[] {
  return sinLosCasos(rubrosQueSeOfrecen(contenido, opciones));
}

/** Los casos que se muestran dentro de la página de un rubro: los ofrecidos con página cuyo `esUnCasoDe` es ese rubro, en el orden del documento. */
export function casosDelRubro(contenido: Pick<ContenidoDeSitio, "secciones">, opciones: OpcionesDeLaVidriera | null, rubro: ClaveMoldeGenerico): RubroDeAxs[] {
  return losCasosDe(rubrosQueSeOfrecen(contenido, opciones), rubro);
}
