import { ValidationError } from "payload";
import { text } from "payload/shared";
import type {
  CollectionBeforeChangeHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
  Condition,
  FieldAccess,
  FieldHook,
  PayloadRequest,
  TextFieldSingleValidation,
} from "payload";
import {
  ESTACIONES,
  ETIQUETAS_DE_ESTACION,
  ETIQUETAS_DE_FAMILIA_OLFATIVA,
  ETIQUETAS_DE_GENERO,
  ETIQUETAS_DE_LOS_FILTROS,
  ETIQUETAS_DE_MOMENTO,
  FAMILIAS_OLFATIVAS,
  FORMATO_DE_NUMERO_DE_BOTELLA,
  GENEROS,
  MAXIMO_DE_NOTAS_SIMPLES,
  MOMENTOS,
  claveDeComparacion,
  elMoldeTieneDatosDePerfume,
  esNombreDeEjemplo,
  normalizarNumeroDeBotella,
} from "@axs/cms-client";
import { maximoDeProductos } from "../globals/Parametros";
import { filtroDelEspacio, moldeDelSitioDelEspacio } from "../panel/filtroDelEspacio";
import { textoSegunElMolde, type OpcionesDelTexto } from "../panel/textoSegunElMolde";
import { ocultarSinPermiso, regla } from "../permisos/acceso";
import { ReglaIncumplida } from "../permisos/errores";
import { idDeRelacion } from "../permisos/persona";
import { campoImagen, campoPrecio } from "../secciones/bloques/comunes";
import { datosDePerfumeNuevos } from "../secciones/datosDePerfume";
import { elMoldePermiteProductosSinGenero } from "../secciones/generoYFamilia";
import { moldeDelSitioQueNace } from "../secciones/moldeDelSitioQueNace";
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
const MENSAJE_NUMERO_DE_BOTELLA = "El número de botella va como en la etiqueta: letras y después números, por ejemplo B07.";
const MENSAJE_NOTA_REPETIDA = "Esa nota ya está en la lista.";
const MENSAJE_CAMBIO_DE_BOTELLA = "Cambiaste el número de botella: subí la foto de prueba de la botella nueva o quitá la anterior.";
const MENSAJE_PRUEBA_ILUSTRATIVA = "La foto de prueba tiene que ser real. Esa está marcada como ilustrativa.";
const MENSAJE_GENERO = "Elegí el género del perfume.";
const MENSAJE_FAMILIA = "Elegí la familia olfativa del perfume.";
const MENSAJE_CASA = "Escribí la casa del perfume.";
const MENSAJE_ETIQUETA = "Escribí la etiqueta de la presentación.";
const MENSAJE_OPCIONES_SIN_NOMBRE = "Con más de una opción, cada una lleva su nombre.";
const MENSAJE_DATO_SIN_USO = "Este dato no se usa en el molde de este sitio. Dejalo vacío.";
const MENSAJE_FRASE_CON_RAYA = "La frase no puede llevar raya larga. Usá un punto, una coma o dos puntos.";
const DESCRIPCION_DE_LA_FOTO_DE_PRUEBA =
  "La foto del decant junto a la botella de la que sale.";

/**
 * La segunda foto del producto (DP5 del rediseño de los sitios). A diferencia de la de prueba puede ser ilustrativa: es una foto de
 * producto, como la foto 1, y no prueba de qué botella sale el decant.
 */
const DESCRIPCION_DE_LA_FOTO_DEL_DECANT =
  "El decant solo o junto al frasco. Se ve en la ficha, al lado de la foto 1, y al pasar el puntero por la tarjeta.";

/** Cómo se cargan las tres capas de la pirámide: la ficha las muestra una por una (DP3 del rediseño de los sitios). */
const DESCRIPCION_DE_LAS_NOTAS = "Separalas con comas, por ejemplo «Manzana, Canela, Bergamota». La ficha las muestra una por una.";

/** Los topes de los textos (diseño, sección 3 y 6.1; la categoría, diseño del molde de comercios, 5.2). */
const LARGO = { nombre: 60, casa: 40, categoria: 30, descripcion: 200, nota: 80, etiqueta: 20, notaSimple: 24, frase: 60, numeroDeBotella: 8 } as const;

function errorEnElCampo(req: PayloadRequest, mensaje: string, campo: string): ValidationError {
  return new ValidationError({ errors: [{ message: mensaje, path: campo }], req }, req.t);
}

function errorEnLaFoto(req: PayloadRequest, mensaje: string): ValidationError {
  return errorEnElCampo(req, mensaje, "imagen");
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

/** Los campos del producto que apuntan a una foto de la biblioteca de su cliente. */
const CAMPOS_DE_FOTO = ["imagen", "imagenDePrueba", "imagenDelDecant"] as const;

/**
 * La foto de un producto, su foto de prueba y la foto de su decant son de la biblioteca de su cliente, en cada guardado y para
 * todos (también con `overrideAccess` y para el actor de sistema): una foto de otro cliente y una que no existe se rechazan con el
 * mismo mensaje, así la respuesta no dice qué ids existen. Se juzga sobre el resultado, así que también cuida que Axs no pase un
 * producto a otro cliente con la foto del primero. El `filterOptions` del campo solo decide qué ofrece el panel.
 */
export const fotoDelClienteDelProducto: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const producto = productoResultante(data, originalDoc);
  const clienta = idDeRelacion(producto["clienta"]);
  for (const campo of CAMPOS_DE_FOTO) {
    if (producto[campo] === null || producto[campo] === undefined) continue;
    const foto = idDeRelacion(producto[campo]);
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
    if (clienta === undefined || deLaFoto === undefined || deLaFoto !== clienta) throw errorEnElCampo(req, MENSAJE_FOTO_AJENA, campo);
  }
  return data;
};

/**
 * La foto de prueba es real: una foto marcada como ilustrativa (generada con IA o de un tercero) no prueba nada, y la regla de las
 * fotos (sección 16 del diseño) la deja solo como foto 1 o foto del decant de un producto. Se juzga sobre el resultado, en cada
 * guardado y para todos, y va después de `fotoDelClienteDelProducto`, que ya rechazó la foto ajena o inexistente. Una foto marcada después de
 * quedar como prueba no pasa por acá: `medios` no deja marcar una foto que es la prueba de un producto.
 */
export const fotoDePruebaReal: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const prueba = idDeRelacion(productoResultante(data, originalDoc)["imagenDePrueba"]);
  if (prueba === undefined) return data;
  const { docs } = await req.payload.find({
    collection: "medios",
    where: { id: { equals: prueba } },
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    req,
  });
  if (docs[0]?.esIlustrativa === true) throw errorEnElCampo(req, MENSAJE_PRUEBA_ILUSTRATIVA, "imagenDePrueba");
  return data;
};

/**
 * Las notas simples no se repiten, comparadas sin mayúsculas, tildes ni espacios (`claveDeComparacion`, la misma que usan los
 * filtros): «Vainilla» y «vainilla » son una. Se juzga sobre el resultado, en cada guardado y para todos.
 */
export const notasSimplesSinRepetir: CollectionBeforeChangeHook = ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const notas = productoResultante(data, originalDoc)["notasSimples"];
  if (!Array.isArray(notas)) return data;
  const vistas = new Set<string>();
  for (const [indice, fila] of notas.entries()) {
    const nota = (fila as { nota?: unknown } | null)?.nota;
    if (typeof nota !== "string") continue;
    const clave = claveDeComparacion(nota);
    if (vistas.has(clave)) throw errorEnElCampo(req, MENSAJE_NOTA_REPETIDA, `notasSimples.${indice}.nota`);
    vistas.add(clave);
  }
  return data;
};

/**
 * Cambiar de botella pide cambiar la foto de prueba (D13): si el número de botella resultante difiere del guardado y la foto de
 * prueba sigue siendo la misma, el guardado se rechaza. El número llega ya normalizado por el hook de su campo, así que «B07» y
 * «b07» son la misma botella. Sin foto de prueba, o con otra, pasa. Poner el número por primera vez también es un cambio: con la
 * misma foto de prueba ya puesta, se pide la foto de esa botella.
 */
export const cambiarDeBotellaPideOtraFoto: CollectionBeforeChangeHook = ({ data, operation, originalDoc, req }) => {
  if (operation !== "update") return data;
  const producto = productoResultante(data, originalDoc);
  const foto = idDeRelacion(producto["imagenDePrueba"]);
  if (foto === undefined || foto !== idDeRelacion(originalDoc?.["imagenDePrueba"])) return data;
  if ((producto["numeroDeBotella"] ?? null) !== (originalDoc?.["numeroDeBotella"] ?? null)) {
    throw errorEnElCampo(req, MENSAJE_CAMBIO_DE_BOTELLA, "imagenDePrueba");
  }
  return data;
};

/** Un género o una familia que no se eligió: sin valor, nulo o vacío. */
function sinElegir(valor: unknown): boolean {
  return valor === undefined || valor === null || valor === "";
}

/**
 * El género y la familia olfativa no son obligatorios en la colección: lo son para los clientes cuyo molde no declara
 * `generoYFamiliaOpcionales` (D36, DP4), y un cliente sin sitio los necesita también. Así ningún sitio que ya existe recibe un
 * producto sin género, y el sitio de decants, cuyo negocio todavía no los define, puede cargarlos sin inventar un valor. Se juzga
 * sobre el producto resultante, en cada guardado y para todos (también con `overrideAccess` y para el actor de sistema): el
 * molde sale del sitio del cliente del producto, leído de la base, nunca de lo que llega. Con los dos elegidos no consulta nada.
 *
 * Son dos barreras, porque el molde de un sitio puede cambiar después de guardar los productos: esta, al guardar un producto, y
 * `productosSinGeneroSegunElMolde` (`collections/Sitios.ts`), al guardar un sitio, que no deja pasar a un molde que los pide si
 * el cliente ya tiene un producto sin ellos. La lista de moldes que lo permiten es una sola (`elMoldePermiteProductosSinGenero`).
 */
export const generoYFamiliaSegunElMolde: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const producto = productoResultante(data, originalDoc);
  const faltaElGenero = sinElegir(producto["genero"]);
  const faltaLaFamilia = sinElegir(producto["familia"]);
  if (!faltaElGenero && !faltaLaFamilia) return data;

  const clienta = idDeRelacion(producto["clienta"]);
  if (clienta !== undefined && elMoldePermiteProductosSinGenero(await moldeDelSitioDelCliente(req, clienta))) return data;
  const errors = [
    ...(faltaElGenero ? [{ message: MENSAJE_GENERO, path: "genero" }] : []),
    ...(faltaLaFamilia ? [{ message: MENSAJE_FAMILIA, path: "familia" }] : []),
  ];
  throw new ValidationError({ errors, req }, req.t);
};

/**
 * El molde del sitio del cliente, leído de la base con la petición de la operación (misma transacción) y sin acceso: es una
 * comprobación del dato. Un cliente sin sitio, o sin cliente, da `undefined`. Lo usan las reglas del género y la familia, la marca, la
 * etiqueta y los datos de perfume. La única excepción es el producto de ejemplo que nace con su sitio (`moldeDelSitioQueNace`).
 */
async function moldeDelSitioDelCliente(req: PayloadRequest, clienta: number | undefined): Promise<unknown> {
  if (clienta === undefined) return undefined;
  // Un producto de ejemplo que nace con su sitio: el sitio todavía no está en la base y el hook de la plantilla anotó su molde.
  const queNace = moldeDelSitioQueNace(req, clienta);
  if (queNace) return queNace.molde;
  const { docs } = await req.payload.find({
    collection: "sitios",
    where: { clienta: { equals: clienta } },
    select: { molde: true },
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
    req,
  });
  return docs[0]?.molde;
}

/**
 * Los datos de perfume (`CAMPOS_DE_PERFUME`: notas, «para cuándo», las fotos del decant y de prueba, el número de botella, género y
 * familia) no se cargan en un sitio cuyo molde no los tiene (comercios, diseño 5.2). Un pedido que trae uno no vacío y distinto de lo
 * guardado se rechaza con «Este dato no se usa en el molde de este sitio. Dejalo vacío.» en ese campo, nunca se descarta en silencio.
 * Los vacíos que manda el panel por los campos que no muestra no cuentan, ni lo guardado cuando el sitio era de perfumes, que se
 * conserva y se puede mandar otra vez igual (`datosDePerfumeNuevos`). Se juzga sobre el producto resultante contra lo guardado, en
 * cada guardado y para todos; el molde sale del sitio del cliente, leído de la base, nunca de lo que llega (ni de `moldeDelCliente`).
 * Es el primero de los que miran el molde: un género cargado en comercios dice esto y no lo del género. Sin datos nuevos no consulta
 * nada.
 */
export const datosDePerfumeSegunElMolde: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const producto = productoResultante(data, originalDoc);
  const nuevos = datosDePerfumeNuevos(producto, operation === "update" ? originalDoc : undefined);
  if (nuevos.length === 0) return data;
  if (elMoldeTieneDatosDePerfume(await moldeDelSitioDelCliente(req, idDeRelacion(producto["clienta"])))) return data;
  throw new ValidationError({ errors: nuevos.map((campo) => ({ message: MENSAJE_DATO_SIN_USO, path: campo })), req }, req.t);
};

/**
 * El molde del sitio de cada cliente para el panel (DP4), recordado por petición y por cliente: una lista de productos de un mismo
 * cliente consulta una sola vez. `null` si el cliente no tiene sitio o el producto no tiene cliente. Ninguna regla lo usa.
 */
const MOLDES_POR_PETICION = new WeakMap<PayloadRequest, Map<number, Promise<string | null>>>();

function moldeRecordado(req: PayloadRequest, clienta: number | undefined): Promise<string | null> {
  if (clienta === undefined) return Promise.resolve(null);
  let porCliente = MOLDES_POR_PETICION.get(req);
  if (!porCliente) {
    porCliente = new Map();
    MOLDES_POR_PETICION.set(req, porCliente);
  }
  let molde = porCliente.get(clienta);
  if (!molde) {
    molde = moldeDelSitioDelCliente(req, clienta).then((leido) => (typeof leido === "string" ? leido : null));
    porCliente.set(clienta, molde);
  }
  return molde;
}

/** Al leer un producto, `moldeDelCliente` es el molde del sitio de su cliente: lo leen las condiciones y los rótulos del panel. */
const llenarElMoldeDelCliente: FieldHook = ({ data, req }) => moldeRecordado(req, idDeRelacion(data?.["clienta"]));

/**
 * El valor de `moldeDelCliente` mientras se guarda. Payload evalúa las condiciones del panel también al guardar, y un campo que no pasa
 * su condición no se valida: si contara el molde que manda el pedido, un pedido que dijera venir de comercios se saltearía los topes
 * de los datos de perfume (y al revés, el de la categoría). Con este valor, que no es ningún molde, se ven y se validan todos.
 */
export const MOLDE_AL_GUARDAR = "alGuardar";

/** Antes de validar, el molde que manda el pedido se reemplaza por `MOLDE_AL_GUARDAR`: el servidor no lo lee nunca (DP4). */
export const moldeDelClienteSoloEnElPanel: CollectionBeforeValidateHook = ({ data }) => (data ? { ...data, moldeDelCliente: MOLDE_AL_GUARDAR } : data);

/** Los campos de perfume se ven en un molde con datos de perfume o sin molde conocido (Axs en su espacio), como siempre. */
const soloConDatosDePerfume: Condition = (data) => elMoldeTieneDatosDePerfume((data as { moldeDelCliente?: unknown } | undefined)?.moldeDelCliente);

/** La categoría se ve solo en un molde sin datos de perfume (y al guardar, para que se valide siempre). */
const soloSinDatosDePerfume: Condition = (data) => {
  const molde = (data as { moldeDelCliente?: unknown } | undefined)?.moldeDelCliente;
  return molde === MOLDE_AL_GUARDAR || !elMoldeTieneDatosDePerfume(molde);
};

/** Un texto del panel del producto según `moldeDelCliente`: el de siempre con datos de perfume, el otro en comercios (DP5). */
function segunElMolde(como: OpcionesDelTexto["como"], conDatosDePerfume: string, sinDatosDePerfume: string, obligatorio = false) {
  return textoSegunElMolde({
    campoDelMolde: "moldeDelCliente",
    como,
    conDatosDePerfume,
    sinDatosDePerfume,
    ...(obligatorio ? { obligatorioConDatosDePerfume: true as const } : {}),
  });
}

/**
 * Lo que rechazaba `required: true` en un campo de texto (`text` de `payload/shared`): un valor que no hay, nulo o vacío. Los espacios
 * solos pasaban, y siguen pasando: las reglas que reemplazan a `required` en perfumes y decants rechazan lo mismo (F11 del preflight
 * del molde de comercios), ni más ni menos.
 */
function faltaComoObligatorio(valor: unknown): boolean {
  return !valor;
}

/** Un nombre de opción que no dice nada: sin valor, nulo o de puros espacios (solo en comercios, donde la regla es nueva). */
function sinTexto(valor: unknown): boolean {
  return typeof valor !== "string" || valor.trim() === "";
}

/** Las presentaciones del producto resultante: las filas de la lista, o ninguna. */
function presentacionesDe(producto: Record<string, unknown>): Array<{ etiqueta?: unknown }> {
  const filas = producto["presentaciones"];
  return Array.isArray(filas) ? filas.map((fila) => (typeof fila === "object" && fila !== null ? (fila as { etiqueta?: unknown }) : {})) : [];
}

/**
 * La marca (el campo `casa`) ya no es obligatoria en la colección (diseño del molde de comercios, 5.2): en un sitio de comercios puede
 * quedar vacía. En los demás moldes (perfumes y decants) y para un cliente sin sitio sigue siéndolo, con el mensaje
 * «Escribí la casa del perfume.», y rechaza lo mismo que rechazaba `required` (`faltaComoObligatorio`). Se juzga sobre el producto
 * resultante, en cada guardado y para todos (también con `overrideAccess` y para el actor de sistema): el molde sale del sitio del
 * cliente del producto, leído de la base, nunca de lo que llega (`elMoldeTieneDatosDePerfume`). Con la marca puesta no consulta nada.
 */
export const marcaSegunElMolde: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const producto = productoResultante(data, originalDoc);
  if (!faltaComoObligatorio(producto["casa"])) return data;
  if (!elMoldeTieneDatosDePerfume(await moldeDelSitioDelCliente(req, idDeRelacion(producto["clienta"])))) return data;
  throw errorEnElCampo(req, MENSAJE_CASA, "casa");
};

/**
 * La etiqueta de cada presentación (el nombre de cada opción) ya no es obligatoria en la colección (diseño del molde de comercios,
 * 5.2). En perfumes, decants y para un cliente sin sitio sigue siéndolo en cada fila, con «Escribí la etiqueta de la presentación.»
 * en `presentaciones.<i>.etiqueta`, y rechaza lo mismo que `required`. En comercios, una sola opción puede no tener nombre; con más de
 * una, cada una lleva el suyo («Con más de una opción, cada una lleva su nombre.»): sin él, la tarjeta no diría cuál es cuál. Se juzga
 * como la marca: sobre el resultado, para todos y con el molde del sitio del cliente leído de la base. Con todas las etiquetas
 * puestas no consulta nada.
 */
export const etiquetaSegunElMolde: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const producto = productoResultante(data, originalDoc);
  const presentaciones = presentacionesDe(producto);
  const sinEtiqueta = presentaciones.flatMap((fila, indice) => (faltaComoObligatorio(fila.etiqueta) ? [indice] : []));
  const sinNombre = presentaciones.flatMap((fila, indice) => (sinTexto(fila.etiqueta) ? [indice] : []));
  if (sinNombre.length === 0) return data;

  const conDatosDePerfume = elMoldeTieneDatosDePerfume(await moldeDelSitioDelCliente(req, idDeRelacion(producto["clienta"])));
  const [mensaje, filas] = conDatosDePerfume ? [MENSAJE_ETIQUETA, sinEtiqueta] : [MENSAJE_OPCIONES_SIN_NOMBRE, presentaciones.length > 1 ? sinNombre : []];
  if (filas.length === 0) return data;
  throw new ValidationError({ errors: filas.map((indice) => ({ message: mensaje, path: `presentaciones.${indice}.etiqueta` })), req }, req.t);
};

/** El tope de largo de Payload y, además, que la frase no lleve raya larga (—). */
const validarLaFrase: TextFieldSingleValidation = (valor, opciones) => {
  const delTexto = text(valor, opciones);
  if (delTexto !== true) return delTexto;
  return typeof valor === "string" && valor.includes("\u2014") ? MENSAJE_FRASE_CON_RAYA : true;
};

/** El tope de largo de Payload y, además, el formato de la etiqueta (el valor ya llega normalizado por el hook del campo). */
const validarElNumeroDeBotella: TextFieldSingleValidation = (valor, opciones) => {
  const delTexto = text(valor, opciones);
  if (delTexto !== true) return delTexto;
  return typeof valor !== "string" || valor === "" || FORMATO_DE_NUMERO_DE_BOTELLA.test(valor) ? true : MENSAJE_NUMERO_DE_BOTELLA;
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
    beforeValidate: [moldeDelClienteSoloEnElPanel],
    // El cliente primero: el máximo y la foto se juzgan contra el cliente que va a tener el producto. Después, si sigue siendo
    // de ejemplo, que decide si puede seguir sin foto.
    beforeChange: [
      asignarClientaAlCrear(MENSAJES_DE_PRODUCTO),
      respetarElMaximoDeProductos,
      fotoDelClienteDelProducto,
      fotoDePruebaReal,
      cambiarDeBotellaPideOtraFoto,
      datosDePerfumeSegunElMolde,
      generoYFamiliaSegunElMolde,
      marcaSegunElMolde,
      etiquetaSegunElMolde,
      notasSimplesSinRepetir,
      dejarDeSerDeEjemplo,
      productoVisibleConFoto,
      promocionesDelProducto,
    ],
  },
  fields: [
    {
      // El molde del sitio del cliente, para el panel (DP4): lo llena `llenarElMoldeDelCliente` al leer y, al crear, el del espacio en
      // que se está (`moldeDelSitioDelEspacio`; en el de Axs no hay, y el panel muestra el producto como siempre). No se guarda, no se
      // ve y ninguna regla lo lee: al guardar vale `MOLDE_AL_GUARDAR`.
      name: "moldeDelCliente",
      type: "text",
      label: "Molde del cliente",
      virtual: true,
      defaultValue: ({ req }) => moldeDelSitioDelEspacio(req),
      hooks: { afterRead: [llenarElMoldeDelCliente] },
      admin: { hidden: true },
    },
    { name: "nombre", type: "text", label: "Nombre", required: true, maxLength: LARGO.nombre },
    {
      name: "casa",
      type: "text",
      label: "Casa",
      // Obligatoria salvo en un molde sin datos de perfume (comercios): lo juzga `marcaSegunElMolde`, no la colección. El panel dice
      // «Marca» en comercios, sin la marca de obligatorio, y «Casa» con ella en los demás.
      maxLength: LARGO.casa,
      admin: {
        description: "La marca del perfume.",
        components: {
          ...segunElMolde("rotulo", "Casa", "Marca", true),
          ...segunElMolde("descripcion", "La marca del perfume.", "La marca del producto. Puede quedar vacía."),
        },
      },
    },
    {
      name: "categoria",
      type: "text",
      label: "Categoría",
      maxLength: LARGO.categoria,
      // Solo de comercios (diseño del molde de comercios, 5.2): en los demás moldes el panel no la muestra y el contrato la manda nula.
      admin: { condition: soloSinDatosDePerfume, description: "Por ejemplo, «Remeras», «Calzado» o «Cortes». Sirve para filtrar el catálogo." },
    },
    { name: "descripcion", type: "textarea", label: "Descripción", maxLength: LARGO.descripcion },
    {
      name: "notasSimples",
      type: "array",
      label: "Notas simples",
      labels: { singular: "Nota", plural: "Notas simples" },
      maxRows: MAXIMO_DE_NOTAS_SIMPLES,
      admin: { condition: soloConDatosDePerfume, description: "Hasta tres notas, como «ciruela» o «cacao». Se ven en la tarjeta y arriba en la ficha." },
      fields: [
        {
          name: "nota",
          type: "text",
          label: "Nota",
          required: true,
          minLength: 1,
          maxLength: LARGO.notaSimple,
          // Sin espacios a los lados y en minúscula, antes de validar: «  Ciruela » se guarda «ciruela».
          hooks: { beforeValidate: [({ value }) => (typeof value === "string" ? value.trim().toLocaleLowerCase("es-AR") : value)] },
        },
      ],
    },
    {
      name: "notas",
      type: "group",
      label: "Notas",
      admin: { condition: soloConDatosDePerfume, description: DESCRIPCION_DE_LAS_NOTAS },
      fields: [
        { name: "salida", type: "text", label: "De salida", maxLength: LARGO.nota },
        { name: "corazon", type: "text", label: "De corazón", maxLength: LARGO.nota },
        { name: "fondo", type: "text", label: "De fondo", maxLength: LARGO.nota },
      ],
    },
    {
      name: "paraCuando",
      type: "group",
      label: "Para cuándo",
      admin: { condition: soloConDatosDePerfume },
      fields: [
        {
          name: "momentos",
          type: "select",
          label: ETIQUETAS_DE_LOS_FILTROS.momento,
          hasMany: true,
          options: MOMENTOS.map((momento) => ({ value: momento, label: ETIQUETAS_DE_MOMENTO[momento] })),
        },
        {
          name: "estaciones",
          type: "select",
          label: ETIQUETAS_DE_LOS_FILTROS.estacion,
          hasMany: true,
          options: ESTACIONES.map((estacion) => ({ value: estacion, label: ETIQUETAS_DE_ESTACION[estacion] })),
          admin: { description: "Para «todo el año», marcá las cuatro." },
        },
        {
          name: "frase",
          type: "text",
          label: "Frase",
          maxLength: LARGO.frase,
          validate: validarLaFrase,
          admin: { description: "Cómo lo dicen ustedes, por ejemplo «Día · oficina». Si está, la ficha la muestra en lugar de la frase armada." },
        },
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
      // En comercios, «Opciones», con sus filas «Opción 01», «Opción 02».
      admin: { components: { ...segunElMolde("rotulo", "Presentaciones", "Opciones"), ...segunElMolde("fila", "Presentación", "Opción") } },
      fields: [
        {
          name: "etiqueta",
          type: "text",
          label: "Etiqueta",
          // Obligatoria salvo con una sola opción en un molde sin datos de perfume: lo juzga `etiquetaSegunElMolde`. En comercios el panel
          // dice «Nombre», sin la marca de obligatorio.
          maxLength: LARGO.etiqueta,
          admin: {
            description: "Por ejemplo, «100 ml» o «Decant 10 ml».",
            components: {
              ...segunElMolde("rotulo", "Etiqueta", "Nombre", true),
              ...segunElMolde("descripcion", "Por ejemplo, «100 ml» o «Decant 10 ml».", "Por ejemplo, «Talle M» o «Corte y barba». Con una sola opción puede quedar vacío."),
            },
          },
        },
        campoPrecio(),
      ],
    },
    campoImagen("imagen", false),
    {
      ...campoImagen("imagenDelDecant", false),
      label: "Foto del decant",
      admin: { condition: soloConDatosDePerfume, description: DESCRIPCION_DE_LA_FOTO_DEL_DECANT },
    },
    {
      ...campoImagen("imagenDePrueba", false),
      label: "Foto de prueba",
      admin: { condition: soloConDatosDePerfume, description: DESCRIPCION_DE_LA_FOTO_DE_PRUEBA },
    },
    {
      name: "numeroDeBotella",
      type: "text",
      label: "Número de botella",
      maxLength: LARGO.numeroDeBotella,
      // En mayúsculas y sin espacios, antes de validar: « b 07 » se guarda «B07» y vacío se guarda nulo.
      hooks: {
        beforeValidate: [({ value }) => (typeof value === "string" ? normalizarNumeroDeBotella(value) : value)],
      },
      validate: validarElNumeroDeBotella,
      // Ningún sitio dibuja ya el número (D29 del rediseño de los sitios): el panel no lo ofrece. El campo y lo que ya tenía guardado
      // siguen, sin migración, y la API lo acepta como antes.
      admin: { hidden: true },
    },
    {
      name: "genero",
      type: "select",
      label: ETIQUETAS_DE_LOS_FILTROS.genero,
      // Obligatorio salvo en un molde que lo declara opcional: lo juzga `generoYFamiliaSegunElMolde`, no la colección.
      admin: { condition: soloConDatosDePerfume, description: "Sin este dato, el perfume no aparece al filtrar por género." },
      options: GENEROS.map((genero) => ({ value: genero, label: ETIQUETAS_DE_GENERO[genero] })),
    },
    {
      name: "familia",
      type: "select",
      label: ETIQUETAS_DE_LOS_FILTROS.familia,
      admin: { condition: soloConDatosDePerfume, description: "Sin este dato, el perfume no aparece al filtrar por familia." },
      options: FAMILIAS_OLFATIVAS.map((familia) => ({ value: familia, label: ETIQUETAS_DE_FAMILIA_OLFATIVA[familia] })),
    },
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
