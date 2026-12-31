import type { CollectionBeforeChangeHook, PayloadRequest } from "payload";
import {
  PLANTILLAS,
  TEXTOS_DE_LAS_FOTOS_DE_PARTIDA,
  aplicarPlantilla,
  type ClaveMoldeVigente,
  type GeneracionDelSitio,
  type Plantilla,
  type ProductoDeEjemplo,
} from "@axs/cms-client";
import { maximoDeProductos } from "../globals/Parametros";
import { peticionDelSistema } from "../permisos/actorDeSistema";
import { idDeRelacion } from "../permisos/persona";
import { enFormaDePayload, esRegistro } from "./formaDePayload";
import { conElMoldeDelSitioQueNace } from "./moldeDelSitioQueNace";

/**
 * Un sitio nuevo nace de la plantilla de su molde (diseño, sección 7). Lo usa hoy Axs al crear el sitio desde el panel y
 * mañana el alta (proyecto 6), con el mismo hook.
 */

type Registro = Record<string, unknown>;

/**
 * La plantilla aplicada, como la guarda Payload: los ajustes en el primer nivel del documento (las pestañas del editor no
 * tienen nombre) y cada sección como un bloque, con su tipo en `blockType`.
 */
export async function datosDeLaPlantilla(plantilla: Plantilla, generacion: GeneracionDelSitio): Promise<Registro> {
  const { ajustes, secciones } = aplicarPlantilla(plantilla, generacion);
  const bloques: Registro[] = [];
  for (const { tipo, ...resto } of secciones) bloques.push({ blockType: tipo, ...((await enFormaDePayload(resto)) as Registro) });
  return { ...((await enFormaDePayload(ajustes)) as Registro), secciones: bloques };
}

/** Lo que no trae valor: ausente, `null`, un texto sin nada más que espacios o una lista sin elementos. */
function estaVacio(valor: unknown): boolean {
  return valor === undefined || valor === null || (typeof valor === "string" && valor.trim() === "") || (Array.isArray(valor) && valor.length === 0);
}

/**
 * Lo que llegó, completado con la plantilla campo por campo: un grupo se completa adentro y cada valor vacío toma el de la
 * plantilla. Lo que llegó con valor se respeta, también lo que la plantilla no trae (una foto, la descripción al compartir).
 */
function completar(llego: unknown, plantilla: unknown): unknown {
  if (esRegistro(plantilla) && esRegistro(llego)) {
    const completo: Registro = { ...llego };
    for (const [clave, hijo] of Object.entries(plantilla)) completo[clave] = completar(llego[clave], hijo);
    return completo;
  }
  return estaVacio(llego) ? plantilla : llego;
}

/**
 * Lo que llegó, sin los textos de las fotos ilustrativas que son el texto de partida de la colección, si la plantilla trae los suyos.
 * Ese texto lo pone Payload (el `defaultValue` del campo) antes que este hook, así que llega aunque nadie lo haya escrito, y
 * `completar` lo respetaría: la plantilla de decants, que los trae vacíos (D8 del rediseño), nunca ganaría. Un texto distinto del de
 * partida lo escribió quien crea el sitio y se respeta. Una plantilla que no trae los textos no cambia nada.
 */
function sinLosTextosDePartida(llego: Registro, plantilla: Plantilla): Registro {
  const textos = llego["textosDeFotos"];
  if (plantilla.ajustes.textosDeFotos === undefined || !esRegistro(textos)) return llego;
  const dePartida: Readonly<Record<string, string>> = TEXTOS_DE_LAS_FOTOS_DE_PARTIDA;
  const sinPartida = Object.fromEntries(Object.entries(textos).filter(([clave, valor]) => !(Object.hasOwn(dePartida, clave) && valor === dePartida[clave])));
  return { ...llego, textosDeFotos: sinPartida };
}

/** Cuántos productos tiene el cliente, activos o no, leído en la transacción del alta. */
async function cuantosProductosTiene(req: PayloadRequest, clienta: number): Promise<number> {
  return (await req.payload.count({ collection: "productos", where: { clienta: { equals: clienta } }, overrideAccess: true, req })).totalDocs;
}

/** Cuántos productos de ejemplo nacen destacados (diseño del molde de perfumerías, sección 7). */
const DESTACADOS_DE_EJEMPLO = 3;

/** Un producto de ejemplo en la forma de la colección de productos: del cliente, activo, sin foto y de ejemplo. */
function productoEnFormaDePayload(producto: ProductoDeEjemplo, clienta: number): Registro {
  return {
    nombre: producto.nombre,
    casa: producto.casa,
    categoria: producto.categoria ?? null,
    descripcion: producto.descripcion,
    // Un producto de comercios no trae datos de perfume: lo que falta nace nulo.
    genero: producto.genero ?? null,
    familia: producto.familia ?? null,
    notas: { salida: producto.notas?.salida ?? null, corazon: producto.notas?.corazon ?? null, fondo: producto.notas?.fondo ?? null },
    presentaciones: producto.presentaciones.map(({ etiqueta, precio }) => ({ etiqueta, precio: { ...precio } })),
    imagen: null,
    activo: true,
    deEjemplo: true,
    clienta,
  };
}

/**
 * Los productos de ejemplo de un sitio nuevo (D49 del molde de perfumerías): si el cliente todavía no tiene ninguno, crea los que
 * entran en su máximo de productos y pone los tres primeros en los destacados; si ya tiene, no crea nada y los destacados nacen
 * ocultos (elegir entre los suyos es trabajo del cliente). Un sitio sin cliente tampoco recibe productos. Si no entra ninguno,
 * los destacados nacen ocultos y el registro del servidor le avisa a Axs (D72).
 *
 * Los crea con la petición del alta, así comparten la transacción: si después falla el guardado del sitio (una regla, la
 * validación), Payload la deshace entera y no queda ningún producto. Como actor de sistema y sin acceso, con una petición derivada
 * (`peticionDelSistema`): los hooks de `productos` ven al sistema y el `user` de la petición del alta sigue siendo la persona. Los
 * hooks de `productos` corren igual: el cliente, el máximo y la foto. Un error en uno de ellos deshace la transacción del alta:
 * se deja subir, nunca se ataja.
 */
async function ponerLosProductosDeEjemplo(req: PayloadRequest, datos: Registro, productos: readonly ProductoDeEjemplo[]): Promise<void> {
  const secciones = Array.isArray(datos["secciones"]) ? (datos["secciones"] as Registro[]) : [];
  const destacados = secciones.find((seccion) => seccion["blockType"] === "destacados");
  const clienta = idDeRelacion(datos["clienta"]);
  if (clienta === undefined || (await cuantosProductosTiene(req, clienta)) > 0) {
    if (destacados) destacados["visible"] = false;
    return;
  }
  // Los de ejemplo cuentan para el máximo del cliente, que todavía no tiene ninguno: se crean los que entran. El aviso es para
  // Axs, que crea el sitio: el mensaje del máximo de la colección le habla al cliente.
  const entran = Math.max(0, Math.min(productos.length, await maximoDeProductos(req)));
  if (entran < productos.length) {
    const { slug } = await req.payload.findByID({ collection: "clientas", id: clienta, depth: 0, select: { slug: true }, overrideAccess: true, req });
    req.payload.logger.warn(
      entran === 0
        ? `El sitio del cliente ${slug} nace sin productos de ejemplo: su máximo de productos no deja crear ninguno.`
        : `El sitio del cliente ${slug} nace con ${entran} de ${productos.length} productos de ejemplo: no entran más en su máximo de productos.`,
    );
  }
  if (entran === 0) {
    if (destacados) destacados["visible"] = false;
    return;
  }
  const delSistema = peticionDelSistema(req);
  const ids: number[] = [];
  // El sitio todavía no está en la base: las reglas de los productos que dependen del molde (la marca, el género, los datos de perfume)
  // juzgan con el del sitio que se va a guardar.
  await conElMoldeDelSitioQueNace(req, clienta, datos["molde"], async () => {
    for (const producto of productos.slice(0, entran)) {
      const creado = await req.payload.create({
        collection: "productos",
        data: productoEnFormaDePayload(producto, clienta) as never,
        overrideAccess: true,
        req: delSistema,
      });
      ids.push(creado.id);
    }
  });
  if (destacados) destacados["productos"] = ids.slice(0, DESTACADOS_DE_EJEMPLO);
}

/**
 * Al crear un sitio sin secciones con un molde que tiene plantilla, lo llena con ella: las secciones de la plantilla y, en
 * los ajustes, cada campo que llegó vacío (lo que llegó con valor se respeta: el WhatsApp real del cliente, su logo, la
 * paleta que eligió Axs; una paleta que el molde no ofrece la rechaza la regla 1 de cada guardado, como en cualquier sitio).
 * Pone `{nombre}` (el nombre del sitio) y `{marca}` (la de `generacion`, o el nombre si no viene o viene en blanco) y guarda
 * esos dos datos en `generacion` para que la regla del texto de ejemplo compare.
 *
 * Solo en `create`: vaciar las secciones de un sitio que ya existe no lo vuelve a llenar. No toca `_status` (D38): Axs crea
 * el sitio con «Guardar borrador», y crearlo publicando lo rechazan las reglas de publicación por los textos de ejemplo y
 * las fotos que faltan. Va después de `soloAxsCambiaMoldeYClienta` y antes de `reglasDeCadaGuardado`, así las reglas de cada
 * guardado juzgan el sitio ya lleno. Corre después del acceso de campo (que Payload resuelve antes de los hooks de la
 * colección), así que escribe `generacion` también cuando quien crea no podría.
 *
 * Si la plantilla trae productos de ejemplo (la de perfumes y la de comercios), los crea acá, antes de que corran las reglas de cada guardado, en
 * la misma transacción (`ponerLosProductosDeEjemplo`).
 */
export const llenarConLaPlantilla: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== "create") return data;
  const secciones = data["secciones"];
  if (secciones !== undefined && secciones !== null && !(Array.isArray(secciones) && secciones.length === 0)) return data;
  const clave = data["molde"];
  const plantilla = typeof clave === "string" && Object.hasOwn(PLANTILLAS, clave) ? PLANTILLAS[clave as ClaveMoldeVigente] : undefined;
  if (!plantilla) return data;

  // Un sitio al que nadie le puso nombre nace con el provisorio de su plantilla, si la tiene (el de decants): la regla de publicación
  // del nombre provisorio no lo deja publicar hasta cambiarlo. Uno que llegó con nombre propio lo conserva.
  const nombreQueLlego = typeof data["nombre"] === "string" ? data["nombre"] : "";
  const nombre = estaVacio(nombreQueLlego) ? (plantilla.nombreProvisorio ?? nombreQueLlego) : nombreQueLlego;
  const marcaQueLlego = esRegistro(data["generacion"]) ? data["generacion"]["marca"] : undefined;
  const marca = typeof marcaQueLlego === "string" && !estaVacio(marcaQueLlego) ? marcaQueLlego : nombre;
  const { secciones: deLaPlantilla, ...ajustes } = await datosDeLaPlantilla(plantilla, { nombre, marca });
  const lleno: Registro = { ...(completar(sinLosTextosDePartida(data, plantilla), ajustes) as Registro), ...(nombre === nombreQueLlego ? {} : { nombre }), secciones: deLaPlantilla, generacion: { nombre, marca } };
  if (plantilla.productosDeEjemplo?.length) await ponerLosProductosDeEjemplo(req, lleno, plantilla.productosDeEjemplo);
  return lleno;
};
