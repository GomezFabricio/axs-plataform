import type { PayloadRequest } from "payload";
import { TOPE_DEL_CUERPO_EN_VIVO } from "@axs/cms-client";
import type { Sitio } from "../../payload-types";
import { CAMPOS_DE_AJUSTES } from "../ajustes";
import { BIBLIOTECAS, referenciasDe, type Biblioteca } from "../reglas/referencias";

/**
 * Lo que arma la vista al costado del editor (DP26, sección 22 del diseño). El formulario del panel manda, en cada
 * cambio, todo lo que la persona tiene escrito sin guardar; acá ese texto del navegador se vuelve datos de un sitio
 * **sin confiar en él** (Foco 6):
 * - de lo enviado entran solo los campos de sitios que son ajustes o secciones (`datosParaLaVistaEnVivo`); el `id`, el
 *   cliente y el molde son siempre los de lo guardado;
 * - los archivos que nombra se buscan en la biblioteca **de ese cliente** (`poblarArchivosDeLaClienta`): uno que no
 *   existe o es de otro cliente queda ausente y se nombra, nunca se muestra.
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
 * no es un campo de ajustes o secciones, no entra. No modifica ninguno de los dos.
 */
export function datosParaLaVistaEnVivo(guardado: Sitio, enviados: unknown): Record<string, unknown> {
  const datos: Record<string, unknown> = { ...guardado };
  if (esRegistro(enviados)) {
    for (const nombre of CAMPOS_QUE_LLEGAN_EN_VIVO) {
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
 * Cambia cada id de foto o de video de `datos` por el archivo, **solo si es del cliente del sitio**. Los archivos se
 * buscan con `clienta = idClienta` (y con `overrideAccess: true`, porque ya se filtran por dueño y la regla de
 * lectura de cada biblioteca depende de la persona); uno que no existe, que es de otro cliente o que no es un id
 * queda en `null` y su ruta va a `afuera`. A quien lo manda no se le dice cuál de las dos cosas pasó. Trabaja sobre una
 * copia: `datos` no cambia.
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
    const { docs } = await req.payload.find({
      collection: biblioteca,
      where: { and: [{ id: { in: ids } }, { clienta: { equals: idClienta } }] },
      depth: 0,
      limit: ids.length,
      pagination: false,
      overrideAccess: true,
      req,
    });
    for (const doc of docs) delCliente.set(claveDelArchivo(biblioteca, doc.id), doc as unknown as Record<string, unknown>);
  }

  const afuera: string[] = [];
  for (const referencia of referencias) {
    const archivo = delCliente.get(claveDelArchivo(referencia.biblioteca, referencia.id));
    ponerEnLaRuta(copia, referencia.ruta, archivo ?? null);
    if (archivo === undefined) afuera.push(referencia.ruta);
  }
  return { datos: copia as unknown as Sitio, afuera };
}

function claveDelArchivo(biblioteca: Biblioteca, id: number): string {
  return `${biblioteca}:${id}`;
}
