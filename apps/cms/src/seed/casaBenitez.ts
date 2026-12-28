import type { Payload } from "payload";
import type { Seccion, TipoDeSeccion } from "@axs/cms-client";
import { contenidoDeCasaBenitez } from "@axs/cms-client/fixtures";
import type { Sitio } from "../payload-types";
import { enFormaDePayload } from "../secciones/formaDePayload";
import {
  asegurarCliente,
  asegurarProductos,
  claveDeProducto,
  DIR_PUBLIC_GENERICOS,
  OPCIONES_DEL_SISTEMA,
  seccionParaPayload,
  sitioDe,
  subirFotosDeLaSeccion,
} from "./muestra";

/**
 * La carga de Casa Benítez, la demo a medida de una perfumería (diseño del molde de perfumerías, sección 11), después de los sitios
 * de muestra en `cms:seed`: el cliente, los 18 productos de demostración y el sitio, publicado con `contenidoDeCasaBenitez` y el
 * molde `casaBenitez`. Va en el mismo orden que Perfumería Acosta (D42): primero los productos y después las secciones, que nombran
 * los productos por su id. Las fotos de los productos salen de la carpeta del muestrario de la aplicación genérica, como las de
 * Acosta (`fotoDeProducto`) y suben marcadas como ilustrativas, solo al crearse, cuando salen de ahí (D40; lo resuelve
 * `asegurarProductos`), y las fechas de promoción se corren desde el día de la carga.
 *
 * Corre como el actor de sistema y pasa por las mismas reglas que cualquier guardado: el actor de sistema es de Axs, así que puede
 * sumar las secciones de lujo. Idempotente: repetirla no duplica el cliente, los productos, las fotos ni el sitio, y vuelve el sitio
 * al contenido de referencia. Las fotos llevan el slug del cliente delante (D67): los productos son los mismos que los de Acosta, y
 * con el mismo nombre de archivo Payload renombraría las de Casa Benítez y cada carga las subiría otra vez.
 */

/** Lo que una carga puede cambiar: el día desde el que se corren las promociones y la carpeta de las fotos de los productos. */
export interface OpcionesDeCasaBenitez {
  ahora?: Date;
  /** La `public/` de donde salen las fotos de los productos. Por omisión, la de la aplicación genérica. */
  carpetaDeLosProductos?: string;
}

/** El id de un producto de la carga, por su nombre y su casa. Uno que no está es un defecto del fixture: lanza. */
function idDe(productos: ReadonlyMap<string, number>, producto: { nombre: string; casa: string }): number {
  const id = productos.get(claveDeProducto(producto.nombre, producto.casa));
  if (id === undefined) throw new Error(`«${producto.nombre}» de ${producto.casa} no está entre los productos de la carga.`);
  return id;
}

/**
 * Una sección de Casa Benítez lista para `enFormaDePayload`: las de catálogo como las de la muestra de perfumes
 * (`seccionParaPayload`), y las de lujo con cada producto pasado a su id. Un producto armado lleva su foto (`url` y
 * `textoAlternativo`), y `enFormaDePayload` la subiría como un archivo: por eso se pasan a ids antes.
 */
export function seccionDeCasaBenitezParaPayload(seccion: Seccion, productos: ReadonlyMap<string, number>): { blockType: TipoDeSeccion; visible: true } & Record<string, unknown> {
  const datos = seccionParaPayload(seccion, productos);
  if (seccion.tipo === "pasarelaDeProductos") {
    datos["diapositivas"] = seccion.diapositivas.map(({ producto, material }) => ({ producto: idDe(productos, producto), material }));
  }
  if (seccion.tipo === "productoEstrella") {
    if (seccion.producto === null) throw new Error("El producto estrella de Casa Benítez no tiene producto.");
    datos["producto"] = idDe(productos, seccion.producto);
  }
  return datos;
}

/** Carga Casa Benítez y devuelve su sitio guardado. */
export async function cargarElSitioDeCasaBenitez(
  payload: Payload,
  { ahora = new Date(), carpetaDeLosProductos = DIR_PUBLIC_GENERICOS }: OpcionesDeCasaBenitez = {},
): Promise<Sitio> {
  const { slug, ajustes: deReferencia, secciones: deReferenciaSecciones } = contenidoDeCasaBenitez;
  // Un sitio a medida no tiene lugares del plan (`lugaresDelSitio`): el cliente no necesita adicionales.
  const clienta = await asegurarCliente(
    payload,
    { slug, nombre: deReferencia.nombre, lugaresAdicionales: 0 },
    { plan: "aMedida", motivo: "Sitio de demostración de Axs" },
  );
  const productos = await asegurarProductos(payload, clienta, ahora, carpetaDeLosProductos, `${slug}-`);
  const existente = await sitioDe(payload, clienta);

  const { urlDelSitio: _urlDelSitio, molde: _molde, ...ajustes } = deReferencia;
  const destino = { payload, clientaId: clienta.id, carpeta: DIR_PUBLIC_GENERICOS };
  const ajustesGuardados = (await enFormaDePayload(ajustes, { archivo: subirFotosDeLaSeccion(destino, slug), nombre: ajustes.nombre, guardado: existente })) as Record<
    string,
    unknown
  >;
  const secciones: unknown[] = [];
  for (const seccion of deReferenciaSecciones) {
    const archivo = subirFotosDeLaSeccion(destino, `${slug}-${seccion.tipo}`);
    secciones.push(await enFormaDePayload(seccionDeCasaBenitezParaPayload(seccion, productos), { archivo, nombre: seccion.tipo }));
  }
  const datos = {
    clienta: clienta.id,
    molde: deReferencia.molde,
    ...ajustesGuardados,
    secciones,
    generacion: { nombre: deReferencia.nombre, marca: deReferencia.pie.nombre },
    _status: "published",
  };
  const sitio = existente
    ? await payload.update({ collection: "sitios", id: existente.id, data: datos as never, ...OPCIONES_DEL_SISTEMA })
    : await payload.create({ collection: "sitios", data: datos as never, ...OPCIONES_DEL_SISTEMA });
  payload.logger.info(`Sitio de demostración de Casa Benítez publicado (sitio ${sitio.id})`);
  return sitio;
}
