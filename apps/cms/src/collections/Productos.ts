import { ValidationError } from "payload";
import type { CollectionBeforeChangeHook, CollectionConfig, FieldAccess, PayloadRequest } from "payload";
import {
  ETIQUETAS_DE_FAMILIA_OLFATIVA,
  ETIQUETAS_DE_GENERO,
  ETIQUETAS_DE_LOS_FILTROS,
  FAMILIAS_OLFATIVAS,
  GENEROS,
  esNombreDeEjemplo,
} from "@axs/cms-client";
import { maximoDeProductos } from "../globals/Parametros";
import { filtroDelEspacio } from "../panel/filtroDelEspacio";
import { ocultarSinPermiso, regla } from "../permisos/acceso";
import { ReglaIncumplida } from "../permisos/errores";
import { idDeRelacion } from "../permisos/persona";
import { campoImagen, campoPrecio } from "../secciones/bloques/comunes";
import { incumplimientosDeLasPromociones } from "../secciones/reglas/cadaGuardado";
import {
  asignarClientaAlCrear,
  campoClientaDelArchivo,
  rechazarClienteAjenoAlEditar,
  type MensajesDelCliente,
} from "./archivosDeClienta";

/**
 * Los productos del catálogo de un cliente (diseño del molde de perfumerías, sección 3): una fila por producto con su
 * cliente, que muestran las secciones de catálogo, destacados, promociones y lujo. No pasan por el borrador del sitio: lo
 * que se guarda se ve en lo publicado (para sacarlo del sitio se desmarca `activo`).
 *
 * Aislamiento (el mismo de las fotos, regla 12 del diseño de perfiles y permisos):
 * - Leer pide `productos.ver`; crear, cambiar y borrar, `productos.editar`. Leer, cambiar y borrar filtran por el cliente
 *   del producto (`campoClienta`): una persona de un cliente nunca alcanza los de otro. Sin sesión no se lee nada por la
 *   API de Payload: el público ve los productos solo por el contenido del sitio.
 * - El cliente lo asigna el sistema al crear y no lo cambia quien trabaja para uno solo: los mismos hooks y el mismo campo
 *   que las bibliotecas de archivos (`archivosDeClienta.ts`).
 * - La foto es de la biblioteca del mismo cliente, en cada guardado (`fotoDelClienteDelProducto`).
 * - Sin edición ni borrado en lote y con el filtro del espacio en el panel, como toda colección con datos de un cliente.
 *
 * Borrar un cliente deja sus productos sin cliente (la clave foránea pone `null`), como a sus fotos: nadie de un cliente
 * los alcanza y Axs los ve sin cliente.
 */

const MENSAJES_DE_PRODUCTO: MensajesDelCliente = {
  sinCliente: "Esta persona no tiene un cliente al que cargarle productos.",
  faltaCliente: "Hay que elegir de qué cliente es este producto.",
};

const MENSAJE_SIN_FOTO = "Un producto visible necesita foto. Subila o desmarcá «Activo».";
const MENSAJE_FOTO_AJENA = "Esa foto no es del cliente de este producto.";

/** Los topes de los textos (diseño, sección 3). */
const LARGO = { nombre: 60, casa: 40, descripcion: 200, nota: 80, etiqueta: 20 } as const;

function errorEnLaFoto(req: PayloadRequest, mensaje: string): ValidationError {
  return new ValidationError({ errors: [{ message: mensaje, path: "imagen" }], req }, req.t);
}

/**
 * El producto entero tal como quedaría: lo guardado con el cambio encima. Un `PATCH` trae solo lo que cambia; la regla se
 * juzga sobre el resultado, nunca sobre lo que llega.
 */
function productoResultante(data: Record<string, unknown>, originalDoc: unknown): Record<string, unknown> {
  return { ...(typeof originalDoc === "object" && originalDoc !== null ? originalDoc : {}), ...data };
}

/**
 * Un cliente no puede pasar su máximo de productos (el parámetro `maximoDeProductos`), activos o no: al crear uno y al
 * mudarle uno de otro cliente (lo hacen Axs y quien trabaja para varios). Editar un producto sin cambiarle el cliente no se
 * mira: un cliente que ya está en su tope sigue editando lo suyo. Vale para todos, también para el sistema: los productos de
 * ejemplo cuentan. Cuenta con la petición de la operación (misma transacción) y sin acceso: es una comprobación del dato, y
 * quien llega acá ya pasó la regla de crear o de editar. Dos altas a la vez pueden pasarlo (D53).
 */
export const respetarElMaximoDeProductos: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const clienta = idDeRelacion(data["clienta"]);
  if (clienta === undefined) return data;
  if (operation === "update" && clienta === idDeRelacion(originalDoc?.["clienta"])) return data;
  const maximo = await maximoDeProductos(req);
  const { totalDocs } = await req.payload.count({
    collection: "productos",
    where: { clienta: { equals: clienta } },
    overrideAccess: true,
    req,
  });
  if (totalDocs >= maximo) {
    throw new ReglaIncumplida(`Llegaste al máximo de ${maximo} productos. Desactivá o borrá alguno, o escribinos.`);
  }
  return data;
};

/**
 * La foto de un producto es de la biblioteca de su cliente, en cada guardado y para todos (también con `overrideAccess` y
 * para el actor de sistema): una foto de otro cliente y una que no existe se rechazan con el mismo mensaje, así la
 * respuesta no dice qué ids existen. Se juzga sobre el resultado, así que también cuida que Axs no pase un producto a otro
 * cliente con la foto del primero. El `filterOptions` del campo solo decide qué ofrece el panel.
 */
export const fotoDelClienteDelProducto: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const producto = productoResultante(data, originalDoc);
  if (producto["imagen"] === null || producto["imagen"] === undefined) return data;
  const foto = idDeRelacion(producto["imagen"]);
  const clienta = idDeRelacion(producto["clienta"]);
  const { docs } =
    foto === undefined
      ? { docs: [] }
      : await req.payload.find({
          collection: "medios",
          where: { id: { equals: foto } },
          depth: 0,
          limit: 1,
          pagination: false,
          overrideAccess: true,
          req,
        });
  const deLaFoto = idDeRelacion(docs[0]?.clienta);
  if (clienta === undefined || deLaFoto === undefined || deLaFoto !== clienta) throw errorEnLaFoto(req, MENSAJE_FOTO_AJENA);
  return data;
};

/**
 * Un producto de ejemplo deja de serlo cuando tiene foto y un nombre que no es el de ningún producto de ejemplo (diseño del molde
 * de perfumerías, sección 7): el cliente lo cambió por uno suyo. Lo apaga el sistema, en cada guardado y para todos, sobre el
 * resultado: el acceso de campo de `deEjemplo` (nadie lo escribe por la API) ya se resolvió antes de este hook. Solo lo apaga:
 * un producto que no nació de ejemplo nunca pasa a serlo.
 */
export const dejarDeSerDeEjemplo: CollectionBeforeChangeHook = ({ data, operation, originalDoc }) => {
  if (operation !== "update" || originalDoc?.["deEjemplo"] !== true) return data;
  const producto = productoResultante(data, originalDoc);
  const conFoto = producto["imagen"] !== null && producto["imagen"] !== undefined;
  if (conFoto && !esNombreDeEjemplo(producto["nombre"])) return { ...data, deEjemplo: false };
  return data;
};

/**
 * Un producto activo necesita foto, salvo los de ejemplo (diseño, sección 3): así la silueta nunca llega al público por un
 * producto. Se juzga sobre el resultado, en cada guardado y para todos.
 */
export const productoVisibleConFoto: CollectionBeforeChangeHook = ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const producto = productoResultante(data, originalDoc);
  const activo = producto["activo"] !== false;
  const sinFoto = producto["imagen"] === null || producto["imagen"] === undefined;
  if (activo && sinFoto && producto["deEjemplo"] !== true) throw errorEnLaFoto(req, MENSAJE_SIN_FOTO);
  return data;
};

/**
 * La promoción de cada presentación: menor que su precio y nunca sin precio (diseño, sección 4). Una colección sin versiones
 * no tiene borrador: se juzga en cada guardado y para todos, sobre el producto resultante.
 */
export const promocionesDelProducto: CollectionBeforeChangeHook = ({ collection, data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const incumplimientos = incumplimientosDeLasPromociones(productoResultante(data, originalDoc), collection.fields, []);
  if (incumplimientos.length > 0) {
    throw new ValidationError({ errors: incumplimientos.map(({ ruta, mensaje }) => ({ message: mensaje, path: ruta })), req }, req.t);
  }
  return data;
};

/**
 * Nadie lo escribe por la API con el acceso activo: lo escribe el hook de la plantilla, con `overrideAccess`, y lo apaga
 * `dejarDeSerDeEjemplo`.
 */
const soloElSistema: FieldAccess = () => false;

export const Productos: CollectionConfig = {
  slug: "productos",
  labels: { singular: "Producto", plural: "Productos" },
  // El contrato también exporta un `Producto`: quien importe los dos les pone un alias (D48 del molde de perfumerías).
  typescript: { interface: "Producto" },
  // El orden del catálogo es el del panel, arrastrando. Payload suma el campo `_order` y el pedido `/api/reorder`, que
  // juzga cada producto con la regla de `update`.
  orderable: true,
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  // Sin edición ni borrado en lote (D14 del panel por espacios): las acciones en lote del panel arman su `where` sin el
  // filtro del espacio y actuarían sobre todos los clientes que la persona ve.
  disableBulkEdit: true,
  disableBulkDelete: true,
  admin: {
    useAsTitle: "nombre",
    defaultColumns: ["nombre", "casa", "activo", "updatedAt"],
    hidden: ocultarSinPermiso("productos.ver"),
    // Solo presentación (DP14 del panel): el acceso lo deciden las reglas de `access`.
    baseFilter: filtroDelEspacio("clienta"),
  },
  access: {
    read: regla("productos.ver", { campoClienta: "clienta" }),
    // El cliente lo asigna el hook al crear, como en las fotos.
    create: regla("productos.editar"),
    update: regla("productos.editar", { campoClienta: "clienta" }),
    delete: regla("productos.editar", { campoClienta: "clienta" }),
  },
  hooks: {
    beforeOperation: [rechazarClienteAjenoAlEditar(MENSAJES_DE_PRODUCTO)],
    // El cliente primero: el máximo y la foto se juzgan contra el cliente que va a tener el producto. Después, si sigue siendo
    // de ejemplo, que decide si puede seguir sin foto.
    beforeChange: [
      asignarClientaAlCrear(MENSAJES_DE_PRODUCTO),
      respetarElMaximoDeProductos,
      fotoDelClienteDelProducto,
      dejarDeSerDeEjemplo,
      productoVisibleConFoto,
      promocionesDelProducto,
    ],
  },
  fields: [
    { name: "nombre", type: "text", label: "Nombre", required: true, maxLength: LARGO.nombre },
    {
      name: "casa",
      type: "text",
      label: "Casa",
      required: true,
      maxLength: LARGO.casa,
      admin: { description: "La marca del perfume." },
    },
    { name: "descripcion", type: "textarea", label: "Descripción", maxLength: LARGO.descripcion },
    {
      name: "genero",
      type: "select",
      label: ETIQUETAS_DE_LOS_FILTROS.genero,
      required: true,
      options: GENEROS.map((genero) => ({ value: genero, label: ETIQUETAS_DE_GENERO[genero] })),
    },
    {
      name: "familia",
      type: "select",
      label: ETIQUETAS_DE_LOS_FILTROS.familia,
      required: true,
      options: FAMILIAS_OLFATIVAS.map((familia) => ({ value: familia, label: ETIQUETAS_DE_FAMILIA_OLFATIVA[familia] })),
    },
    {
      name: "notas",
      type: "group",
      label: "Notas",
      fields: [
        { name: "salida", type: "text", label: "De salida", maxLength: LARGO.nota },
        { name: "corazon", type: "text", label: "De corazón", maxLength: LARGO.nota },
        { name: "fondo", type: "text", label: "De fondo", maxLength: LARGO.nota },
      ],
    },
    {
      name: "presentaciones",
      type: "array",
      label: "Presentaciones",
      labels: { singular: "Presentación", plural: "Presentaciones" },
      required: true,
      minRows: 1,
      maxRows: 6,
      fields: [
        {
          name: "etiqueta",
          type: "text",
          label: "Etiqueta",
          required: true,
          maxLength: LARGO.etiqueta,
          admin: { description: "Por ejemplo, «100 ml» o «Decant 10 ml»." },
        },
        campoPrecio(),
      ],
    },
    campoImagen("imagen", false),
    {
      name: "activo",
      type: "checkbox",
      label: "Activo",
      defaultValue: true,
      admin: { description: "Desmarcalo para sacarlo del sitio sin borrarlo." },
    },
    {
      name: "deEjemplo",
      type: "checkbox",
      label: "De ejemplo",
      defaultValue: false,
      admin: { hidden: true },
      access: { create: soloElSistema, update: soloElSistema },
    },
    campoClientaDelArchivo("Cliente al que pertenece este producto."),
  ],
};
