import { elMoldeTieneDatosDePerfume } from "@axs/cms-client/moldes";

/**
 * Los rótulos del panel que dependen del molde del sitio (DP5 del molde de comercios): un campo dice una cosa en un molde con datos
 * de perfume (perfumes, decants, o sin molde conocido) y otra en uno sin ellos (comercios). Así el panel de perfumes y decants dice
 * exactamente lo de siempre, asterisco de obligatorio incluido, y el de comercios no nombra ningún dato de perfume.
 *
 * Es presentación: el molde lo lee el componente del formulario (`campos/TextoSegunElMolde.tsx`), del campo `molde` en `sitios` o del
 * campo virtual `moldeDelCliente` en `productos`. Ninguna regla lo mira: el servidor juzga con el molde leído de la base. Este archivo
 * lo importa un componente de cliente: no trae nada de `payload` salvo tipos.
 */

export interface OpcionesDelTexto {
  campoDelMolde: "molde" | "moldeDelCliente";
  /**
   * Qué texto: el rótulo de un campo, su descripción, el nombre de cada fila de una lista o el título de una lista, que Payload dibuja
   * dentro de su `h3` con el rótulo como `span` (grande y con el asterisco negro, no como el rótulo de un campo).
   */
  como: "rotulo" | "descripcion" | "fila" | "titulo";
  conDatosDePerfume: string;
  sinDatosDePerfume: string;
  /** Marca de obligatorio solo con datos de perfume (la marca y la etiqueta de la presentación). */
  obligatorioConDatosDePerfume?: true;
}

/** El texto que se ve con ese molde: el de siempre salvo en un molde que declara que su producto no tiene datos de perfume. */
export function elegirTexto(opciones: OpcionesDelTexto, molde: unknown): string {
  return elMoldeTieneDatosDePerfume(molde) ? opciones.conDatosDePerfume : opciones.sinDatosDePerfume;
}

/** Si el rótulo lleva la marca de obligatorio con ese molde: solo si lo pide y el molde tiene datos de perfume. */
export function llevaMarcaDeObligatorio(opciones: OpcionesDelTexto, molde: unknown): boolean {
  return opciones.obligatorioConDatosDePerfume === true && elMoldeTieneDatosDePerfume(molde);
}

/** El nombre de la fila `indice` (desde 0) de una lista: el texto y el número con dos cifras, como lo arma Payload («Opción 01»). */
export function textoDeLaFila(texto: string, indice: number): string {
  return `${texto} ${String(indice + 1).padStart(2, "0")}`;
}

/** El componente que dibuja los cuatro: el rótulo, la descripción, el nombre de cada fila de una lista o el título de una lista. */
export const COMPONENTE_DEL_TEXTO = "/src/panel/campos/TextoSegunElMolde#TextoSegunElMolde";

/** Dónde va cada uno en `admin.components` de Payload. */
const LUGAR = { rotulo: "Label", descripcion: "Description", fila: "RowLabel", titulo: "Label" } as const;

export type ComponenteDelTexto = { path: typeof COMPONENTE_DEL_TEXTO; clientProps: { opciones: OpcionesDelTexto } };

/**
 * La entrada de `admin.components` que dibuja ese texto según el molde: `Label` (el rótulo o el título), `Description` o `RowLabel`. Se suman con `...` en
 * el mismo objeto cuando un campo cambia más de una cosa.
 */
export function textoSegunElMolde(opciones: OpcionesDelTexto): Partial<Record<(typeof LUGAR)[keyof typeof LUGAR], ComponenteDelTexto>> {
  return { [LUGAR[opciones.como]]: { path: COMPONENTE_DEL_TEXTO, clientProps: { opciones } } };
}

/** Las opciones de un componente de `admin.components` si es el de este archivo; si no, `undefined`. Lo usan los tests del panel. */
export function opcionesDelComponente(componente: unknown): OpcionesDelTexto | undefined {
  if (typeof componente !== "object" || componente === null) return undefined;
  const { path, clientProps } = componente as { path?: unknown; clientProps?: { opciones?: OpcionesDelTexto } };
  return path === COMPONENTE_DEL_TEXTO ? clientProps?.opciones : undefined;
}

/**
 * Los rótulos de las opciones de un `select` que dependen del molde (los grupos de filtros del catálogo: «Casa» en perfumes y decants, «Marca»
 * en comercios). Payload dibuja los rótulos de las `options` fijas del campo y usa el resultado de `filterOptions` solo para elegir cuáles se
 * ofrecen, por su valor: por eso el cambio de rótulo lo hace un componente propio (`campos/SelectSegunElMolde.tsx`). Una opción que el mapa del
 * molde no nombra conserva su rótulo fijo.
 */
export interface OpcionesDeLosRotulos {
  campoDelMolde: "molde" | "moldeDelCliente";
  conDatosDePerfume: Readonly<Record<string, string | undefined>>;
  sinDatosDePerfume: Readonly<Record<string, string | undefined>>;
}

/** Los rótulos que se ven con ese molde: los de siempre salvo en uno que declara que su producto no tiene datos de perfume. */
export function rotulosSegunElMolde(opciones: OpcionesDeLosRotulos, molde: unknown): Readonly<Record<string, string | undefined>> {
  return elMoldeTieneDatosDePerfume(molde) ? opciones.conDatosDePerfume : opciones.sinDatosDePerfume;
}

export const COMPONENTE_DE_LOS_ROTULOS = "/src/panel/campos/SelectSegunElMolde#SelectSegunElMolde";

export type ComponenteDeLosRotulos = { path: typeof COMPONENTE_DE_LOS_ROTULOS; clientProps: { rotulos: OpcionesDeLosRotulos } };

/** El `admin.components` de un `select` que rotula sus opciones según el molde. */
export function rotulosDeOpcionesSegunElMolde(rotulos: OpcionesDeLosRotulos): { Field: ComponenteDeLosRotulos } {
  return { Field: { path: COMPONENTE_DE_LOS_ROTULOS, clientProps: { rotulos } } };
}

/** Los rótulos de un componente de `admin.components` si es el de `rotulosDeOpcionesSegunElMolde`; si no, `undefined`. Lo usan los tests del panel. */
export function rotulosDelComponente(componente: unknown): OpcionesDeLosRotulos | undefined {
  if (typeof componente !== "object" || componente === null) return undefined;
  const { path, clientProps } = componente as { path?: unknown; clientProps?: { rotulos?: OpcionesDeLosRotulos } };
  return path === COMPONENTE_DE_LOS_ROTULOS ? clientProps?.rotulos : undefined;
}
