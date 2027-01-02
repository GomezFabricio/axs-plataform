import { Forbidden } from "payload";
import type { Block, Field, PayloadRequest } from "payload";
import { TOPE_DEL_CUERPO_EN_VIVO } from "@axs/cms-client";
import type { Sitio } from "../../payload-types";
import { CAMPOS_DE_AJUSTES } from "../ajustes";
import { reglaDelMolde } from "../reglas/cadaGuardado";
import { recorrerCampos } from "../reglas/recorrer";
import { BIBLIOTECAS, referenciasDe, type Biblioteca } from "../reglas/referencias";

/**
 * Lo que arma la vista al costado del editor (DP26, sección 22 del diseño). El formulario del panel manda, en cada
 * cambio, todo lo que la persona tiene escrito sin guardar; acá ese texto del navegador se vuelve datos de un sitio
 * **sin confiar en él** (Foco 6):
 * - de lo enviado entran solo los campos de sitios que son ajustes o secciones (`datosParaLaVistaEnVivo`); el `id`, el
 *   cliente y el molde son siempre los de lo guardado;
 * - lo que el molde del sitio no ofrece no llega al sitio (`aplicarLaOfertaDelMolde`);
 * - los archivos que nombra se buscan en la biblioteca **de ese cliente** y con el acceso de la persona
 *   (`poblarArchivosDeLaClienta`): uno que no existe, es de otro cliente o la persona no puede leer queda ausente y se
 *   nombra, nunca se muestra.
 * Nada de acá escribe en la base.
 */

export { TOPE_DEL_CUERPO_EN_VIVO };

/**
 * Los campos de `sitios` que se toman de lo enviado: los ajustes y la lista de secciones. `id`, `clienta` y `molde`
 * (la identidad del documento) no están: lo que el navegador diga de ellos no se mira. Se arma desde la misma
 * configuración que la colección, así un ajuste nuevo entra solo; un test lo ata a la colección entera.
 */
const GRUPOS = new Set(CAMPOS_DE_AJUSTES.filter((campo) => campo.type === "group" && "name" in campo).map((campo) => ("name" in campo ? campo.name : "")));
export const CAMPOS_QUE_LLEGAN_EN_VIVO: readonly string[] = [
  ...CAMPOS_DE_AJUSTES.flatMap((campo) => ("name" in campo && campo.name ? [campo.name] : [])),
  "secciones",
];

/**
 * Cuántas secciones se toman de lo enviado. Un sitio tiene cada tipo una sola vez (regla 2) y el catálogo tiene una
 * docena; un cuerpo con miles de filas mínimas no es una persona editando, y cada sección que no se puede armar deja
 * una línea en el registro.
 */
export const MAXIMO_DE_SECCIONES_EN_VIVO = 50;

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** ¿Tiene `valor` la forma que pide el campo? Un grupo es un objeto, la lista de secciones una lista, el resto un valor simple. */
function tieneLaFormaDe(nombre: string, valor: unknown): boolean {
  if (nombre === "secciones") return Array.isArray(valor);
  if (GRUPOS.has(nombre)) return esRegistro(valor);
  return valor === null || typeof valor === "string" || typeof valor === "number" || typeof valor === "boolean";
}

/**
 * Lo guardado de un sitio con encima los campos que trae `enviados`, o lo guardado solo si `enviados` no es un objeto.
 * Un campo enviado reemplaza al guardado entero (un grupo no se mezcla). Un campo con otra forma que la suya, o que
 * no es un campo de ajustes o secciones, no entra. No modifica ninguno de los dos. `campos` es la lista de los que
 * pueden llegar: el código siempre usa `CAMPOS_QUE_LLEGAN_EN_VIVO`; un test pasa otra para probar que el `id`, el cliente
 * y el molde vuelven a lo guardado aunque la lista algún día los dejara pasar (una barrera, un test).
 */
export function datosParaLaVistaEnVivo(
  guardado: Sitio,
  enviados: unknown,
  campos: readonly string[] = CAMPOS_QUE_LLEGAN_EN_VIVO,
): Record<string, unknown> {
  const datos: Record<string, unknown> = { ...guardado };
  if (esRegistro(enviados)) {
    for (const nombre of campos) {
      if (!Object.hasOwn(enviados, nombre)) continue;
      const valor = enviados[nombre];
      if (!tieneLaFormaDe(nombre, valor)) continue;
      datos[nombre] = nombre === "secciones" ? (valor as unknown[]).filter(esRegistro).slice(0, MAXIMO_DE_SECCIONES_EN_VIVO) : structuredClone(valor);
    }
  }
  // La identidad del documento es la guardada, pase lo que pase arriba.
  datos["id"] = guardado.id;
  datos["clienta"] = guardado.clienta;
  datos["molde"] = guardado.molde;
  return datos;
}

/**
 * El formulario del panel manda una lista vacía como el número `0` (la cantidad de filas) y no como `[]`. Con eso, el armado de
 * los ajustes fallaba en cada grupo (`pie.enlaces.map`) y la vista al costado avisaba «Hay algo sin completar» de todos. Cada
 * campo que la configuración declara como lista (`array` o `blocks`) y llega como número vuelve a ser una lista vacía. Trabaja
 * sobre una copia: `datos` no cambia.
 */
export function listasVaciasComoListas(datos: Record<string, unknown>, campos: Field[], bloques: Block[]): Record<string, unknown> {
  const copia = structuredClone(datos);
  for (const { ruta, campo, valor } of recorrerCampos(campos, bloques, copia, { contenedores: true })) {
    if ((campo.type === "array" || campo.type === "blocks") && typeof valor === "number") ponerEnLaRuta(copia, ruta, []);
  }
  return copia;
}

/**
 * La regla 1 aplicada a lo que se está escribiendo: lo que el molde del sitio no ofrece no llega al sitio. El panel le
 * ofrece a quien edita todas las claves del catálogo y guardar una que el molde no tiene se rechaza, pero la vista al
 * costado las recibe sin guardar: una paleta sin valores o una variante sin componente haría fallar el dibujo en el
 * navegador. Una paleta o un estilo que el molde no lista conserva el valor guardado; una sección de un tipo o con una
 * variante que no lista se deja afuera. Cada cosa se nombra en `avisos` con el mensaje de la regla.
 */
export function aplicarLaOfertaDelMolde(datos: Record<string, unknown>, guardado: Sitio): { datos: Record<string, unknown>; avisos: string[] } {
  const incumplimientos = reglaDelMolde(datos);
  if (incumplimientos.length === 0) return { datos, avisos: [] };

  const resultado = { ...datos };
  const sobran = new Set<number>();
  for (const { ruta } of incumplimientos) {
    if (ruta === "paleta" || ruta === "estiloDeAnimacion") resultado[ruta] = guardado[ruta];
    else {
      const indice = /^secciones\.(\d+)(?:\.|$)/.exec(ruta)?.[1];
      if (indice !== undefined) sobran.add(Number(indice));
    }
  }
  if (sobran.size > 0 && Array.isArray(resultado["secciones"])) {
    resultado["secciones"] = resultado["secciones"].filter((_seccion, indice) => !sobran.has(indice));
  }
  return { datos: resultado, avisos: [...new Set(incumplimientos.map(({ mensaje }) => mensaje))] };
}

/** Cuántos archivos distintos de cada biblioteca se buscan: un sitio usa unas decenas; más no es una persona editando. */
const MAXIMO_DE_ARCHIVOS_POR_BIBLIOTECA = 200;

/** Pone `valor` en la ruta de Payload (`secciones.2.escenas.0.imagen`) de `datos`, que ya es una copia. */
function ponerEnLaRuta(datos: Record<string, unknown>, ruta: string, valor: unknown): void {
  const pasos = ruta.split(".");
  const ultimo = pasos.pop();
  let actual: unknown = datos;
  for (const paso of pasos) {
    actual = Array.isArray(actual) ? actual[Number(paso)] : esRegistro(actual) ? actual[paso] : undefined;
  }
  if (ultimo === undefined) return;
  if (Array.isArray(actual)) actual[Number(ultimo)] = valor;
  else if (esRegistro(actual)) actual[ultimo] = valor;
}

/**
 * Cambia cada id de foto o de video de `datos` por el archivo, **solo si es del cliente del sitio y la persona puede
 * leerlo** (`archivosQueLaPersonaPuedeLeer`: el cliente en el `where` y el acceso de la persona en la lectura). Uno que no
 * existe, que es de otro cliente, que la persona no puede leer o que no es un id queda en `null` y su ruta va a `afuera`.
 * A quien lo manda no se le dice cuál de las cosas pasó. Trabaja sobre una copia: `datos` no cambia.
 */
export async function poblarArchivosDeLaClienta(
  datos: Record<string, unknown>,
  idClienta: number,
  req: PayloadRequest,
): Promise<{ datos: Sitio; afuera: string[] }> {
  const copia = structuredClone(datos);
  const referencias = referenciasDe(copia, req.payload.collections["sitios"].config.fields);

  const delCliente = new Map<string, Record<string, unknown>>();
  for (const biblioteca of BIBLIOTECAS) {
    const ids = [...new Set(referencias.filter((referencia) => referencia.biblioteca === biblioteca && !Number.isNaN(referencia.id)).map((referencia) => referencia.id))].slice(
      0,
      MAXIMO_DE_ARCHIVOS_POR_BIBLIOTECA,
    );
    if (ids.length === 0) continue;
    for (const doc of await archivosQueLaPersonaPuedeLeer(req, biblioteca, ids, idClienta)) delCliente.set(claveDelArchivo(biblioteca, doc.id), doc as unknown as Record<string, unknown>);
  }

  const afuera: string[] = [];
  for (const referencia of referencias) {
    const archivo = delCliente.get(claveDelArchivo(referencia.biblioteca, referencia.id));
    ponerEnLaRuta(copia, referencia.ruta, archivo ?? null);
    if (archivo === undefined) afuera.push(referencia.ruta);
  }
  return { datos: copia as unknown as Sitio, afuera };
}

/**
 * Los archivos de esa biblioteca, de los `ids`, que son del cliente **y** que la persona puede leer. Son dos barreras: el
 * `where` fija el cliente del sitio (así un id de otro cliente no se encuentra aunque la persona pudiera leerlo) y la
 * lectura se hace con el acceso de la persona (`overrideAccess: false`, con su petición), como la vista previa de la
 * pestaña (D88): quien no puede ver las fotos o los videos de su cliente no los recibe por esta vía. Cuando la regla de
 * lectura niega lanzando `Forbidden`, es lo mismo que no encontrar nada.
 */
async function archivosQueLaPersonaPuedeLeer(req: PayloadRequest, biblioteca: Biblioteca, ids: number[], idClienta: number): Promise<Array<{ id: number }>> {
  try {
    const { docs } = await req.payload.find({
      collection: biblioteca,
      where: { and: [{ id: { in: ids } }, { clienta: { equals: idClienta } }] },
      depth: 0,
      limit: ids.length,
      pagination: false,
      overrideAccess: false,
      req,
    });
    return docs;
  } catch (error) {
    if (error instanceof Forbidden) return [];
    throw error;
  }
}

function claveDelArchivo(biblioteca: Biblioteca, id: number): string {
  return `${biblioteca}:${id}`;
}
