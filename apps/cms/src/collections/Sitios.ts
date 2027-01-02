import { ValidationError } from "payload";
import type { CollectionBeforeChangeHook, CollectionConfig, Field, PayloadRequest, Where } from "payload";
import { CLAVES_DE_MOLDE, elMoldeTieneDatosDePerfume, esMoldeVigente, type ClaveMolde } from "@axs/cms-client";
import { alPublicarElSitio } from "../cobros/servicios/alPublicar";
import { CAMPOS_DE_CADA_PARTE, ETIQUETAS_DE_LAS_PARTES, PARTES_DEL_EDITOR } from "../panel/editorDelSitio";
import { filtroDelEspacio } from "../panel/filtroDelEspacio";
import { TEXTOS_DEL_PANEL } from "../panel/textos";
import { ocultarSinPermiso, regla, reglaConPermisoExtra, reglaDeCampo } from "../permisos/acceso";
import { PermisoDenegado, ReglaIncumplida } from "../permisos/errores";
import { puede } from "../permisos/motor";
import { idDeRelacion, resolverPersona } from "../permisos/persona";
import { CAMPOS_DE_AJUSTES } from "../secciones/ajustes";
import { SLUGS_DE_BLOQUE } from "../secciones/bloques";
import { catalogosNuevosConLaPartidaDelMolde } from "../secciones/catalogosConLaPartidaDelMolde";
import { tiposDelMolde } from "../secciones/bloques/comunes";
import { elMoldePermiteProductosSinGenero } from "../secciones/generoYFamilia";
import { llenarConLaPlantilla } from "../secciones/plantilla";
import { anotarEfecto, exigirPermisoDePublicar, rechazarDespublicarSinPedirlo } from "../secciones/publicacion";
import { conservarElLujoAlRestaurar, soloAxsSumaOQuitaElLujo } from "../secciones/reglas/lujo";
import { ETIQUETAS_DE_MOLDE } from "../secciones/reglas/cadaGuardado";
import { restaurarVersionDelSitio } from "../secciones/restaurarVersion";
import { direccionDeLaVistaEnVivo, direccionDeLaVistaPrevia } from "../secciones/vistaPrevia/direccion";
import {
  archivosDeLaClientaDelSitio,
  productosDeLaClientaDelSitio,
  rechazarDatosMalFormados,
  reglasDeCadaGuardado,
  reglasDePublicacion,
} from "../secciones/reglas/hooks";

/**
 * El contenido de un sitio: un documento por cliente, con una lista ordenada de secciones, los
 * ajustes del sitio, borrador, versiones y publicación (diseño de la biblioteca de secciones,
 * secciones 5 y 9). Reemplazó al global `sitio-sabrina`, que se quitó en la tarea 19.
 *
 * Acceso (sección 11 del diseño):
 * - Leer y editar piden `sitio.ver` y `sitio.editar` y que el cliente del sitio sea de la persona. Lo
 *   mismo vale para los borradores y para las versiones (`readVersions`, por `version.clienta`): sin
 *   regla propia, Payload deja leerlas a cualquiera con sesión.
 * - Crear y borrar un sitio, y fijar o cambiar su `molde` o su `clienta`, es trabajo de Axs
 *   (permisos de plataforma, que piden alcance `todas`).
 * - Publicar pide además `sitio.publicar`, en los tres caminos (sección 9 del diseño): la regla de acceso lo
 *   pide cuando el guardado trae `_status: "published"` (guardar como publicado y restaurar una versión
 *   publicada) y `exigirPermisoDePublicar` lo pide en todos, también en el `PATCH` sin `draft=true`, que la
 *   regla no distingue de un borrador. Bajar el sitio pide `clientas.editar` y solo se hace pidiéndolo.
 */

/**
 * La etiqueta de cada molde de la base. `casaBenitez` conserva la suya aunque ya no tenga molde (D4 del rediseño de los sitios): el
 * valor sigue en el tipo enumerado, y el campo no lo ofrece (`filterOptions`).
 */

const MENSAJE_SOLO_AXS_CAMBIA_EL_MOLDE = "Solo Axs cambia el molde o el cliente de un sitio.";

const MENSAJE_SOLO_PUBLICADO =
  "El cliente y el molde de un sitio solo se cambian al guardarlo publicado, no como borrador.";


/**
 * Cambiar el cliente o el molde de un sitio es solo de Axs (`clientas.editar`, de plataforma). El
 * acceso de campo ya lo impide por HTTP, pero no corre con `overrideAccess: true`: esta es la
 * segunda barrera, y se decide comparando lo que llega con el documento guardado (`originalDoc`),
 * nunca por las claves que trae el pedido. El actor de sistema (la carga inicial y la copia del
 * contenido) no necesita una excepción propia: el motor lo resuelve, por referencia, como una persona de
 * Axs con todos los permisos (`PERSONA_DE_SISTEMA`), y `puede` lo deja pasar.
 *
 * Además, el cliente y el molde solo cambian en un guardado que escribe la fila publicada: si cambiaran
 * en un borrador, esa fila seguiría siendo del cliente de origen y el último borrador del de destino, y
 * el sitio tendría dos dueños a la vez. Es un borrador:
 * - un guardado con `data._status === "draft"` (Payload lo deja así en todo `update` con `draft=true`,
 *   `collections/operations/utilities/update.js:41-43`);
 * - una restauración con `draft=true`. Ahí `data` trae el `_status` de la versión que se restaura, que puede
 *   ser `published`, y Payload fuerza `draft` recién después de los hooks (`restoreVersion.js:240`), sin
 *   escribir la fila publicada. El hook la reconoce por `req.context.isRestoringVersion` (que Payload fija
 *   antes de los hooks, `:162`) y por `req.query.draft`, que es lo que lee el endpoint (`parseParams`). La
 *   API local de `restoreVersion` no tiene `draft`: siempre escribe la fila publicada y queda permitida.
 * Una restauración que publica sí puede cambiar el cliente: escribe la fila y la versión nuevas con el mismo
 * dueño. La tarea 7 puede cambiar esta comprobación por el efecto de la operación.
 */
export const soloAxsCambiaMoldeYClienta: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "update") return data;
  const cambiaLaClienta =
    data["clienta"] !== undefined && idDeRelacion(data["clienta"]) !== idDeRelacion(originalDoc?.["clienta"]);
  const cambiaElMolde = data["molde"] !== undefined && data["molde"] !== originalDoc?.["molde"];
  if (!cambiaLaClienta && !cambiaElMolde) return data;
  if (!puede(await resolverPersona(req), "clientas.editar")) {
    throw new PermisoDenegado(MENSAJE_SOLO_AXS_CAMBIA_EL_MOLDE);
  }
  const restauraComoBorrador = req.context?.["isRestoringVersion"] === true && String(req.query?.["draft"]) === "true";
  if (data["_status"] === "draft" || restauraComoBorrador) throw new ReglaIncumplida(MENSAJE_SOLO_PUBLICADO);
  return data;
};

/**
 * La otra mitad de la regla del género y la familia (`generoYFamiliaSegunElMolde`, en `productos`): un sitio no queda en un molde
 * que los pide si su cliente ya tiene un producto sin género o sin familia. Sin esto, cambiar el molde de un sitio de decants a uno
 * genérico (o crear el sitio de un cliente que ya cargó productos sin ellos) dejaría llegar un género nulo a un sitio que no lo
 * espera, y la tabla ya no tiene `NOT NULL` que lo frene. Corre al crear y al cambiar el molde, también con `overrideAccess` y para el
 * actor de sistema, y cuenta con la petición de la operación (misma transacción) y sin acceso. Dice cuántos productos faltan. El
 * molde y el cliente salen del sitio resultante; la lista de moldes que lo permiten es la de `elMoldePermiteProductosSinGenero`.
 */
export const productosSinGeneroSegunElMolde: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const molde = data["molde"] ?? originalDoc?.["molde"];
  if (operation === "update" && (data["molde"] === undefined || data["molde"] === originalDoc?.["molde"])) return data;
  if (elMoldePermiteProductosSinGenero(molde)) return data;
  const clienta = idDeRelacion(data["clienta"] ?? originalDoc?.["clienta"]);
  if (clienta === undefined) return data;
  const { totalDocs } = await req.payload.count({
    collection: "productos",
    where: { and: [{ clienta: { equals: clienta } }, { or: [{ genero: { exists: false } }, { familia: { exists: false } }] }] },
    overrideAccess: true,
    req,
  });
  if (totalDocs === 0) return data;
  const quienes = totalDocs === 1 ? "1 producto del cliente no tiene" : `${totalDocs} productos del cliente no tienen`;
  const message = `Este molde pide el género y la familia de cada perfume, y ${quienes} el género o la familia. Elegí los dos en cada uno antes de cambiar el molde.`;
  throw new ValidationError({ errors: [{ message, path: "molde" }], req }, req.t);
};

/** Cuántos productos del cliente cumplen `condicion`, con la petición de la operación (misma transacción) y sin acceso. */
async function productosDelClienteQue(req: PayloadRequest, clienta: number, condicion: Where): Promise<number> {
  const { totalDocs } = await req.payload.count({ collection: "productos", where: { and: [{ clienta: { equals: clienta } }, condicion] }, overrideAccess: true, req });
  return totalDocs;
}

/** «1 producto del cliente …» o «<n> productos del cliente …», con el verbo en singular o en plural. */
function cuantosProductos(total: number, singular: string, plural: string): string {
  return total === 1 ? `1 producto del cliente ${singular}` : `${total} productos del cliente ${plural}`;
}

/**
 * La otra mitad de las reglas de la marca y del nombre de cada opción (`marcaSegunElMolde` y `etiquetaSegunElMolde`, en `productos`;
 * diseño del molde de comercios, 5.2): un sitio no queda en un molde con datos de perfume (perfumes, decants) si su cliente tiene un
 * producto sin la casa o con una presentación sin etiqueta, que en comercios pueden faltar. Cuenta lo mismo que rechazan esas reglas
 * (sin valor, nulo o vacío). Mismo patrón que `productosSinGeneroSegunElMolde`, y va después: al crear y al cambiar el molde, también
 * con `overrideAccess` y para el actor de sistema, con el molde y el cliente del sitio resultante. Dice cuántos productos faltan, con
 * un mensaje por cada regla.
 */
export const productosSinMarcaNiEtiquetaSegunElMolde: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const molde = data["molde"] ?? originalDoc?.["molde"];
  if (operation === "update" && (data["molde"] === undefined || data["molde"] === originalDoc?.["molde"])) return data;
  if (!elMoldeTieneDatosDePerfume(molde)) return data;
  const clienta = idDeRelacion(data["clienta"] ?? originalDoc?.["clienta"]);
  if (clienta === undefined) return data;
  const sinCasa = await productosDelClienteQue(req, clienta, { or: [{ casa: { exists: false } }, { casa: { equals: "" } }] });
  const sinEtiqueta = await productosDelClienteQue(req, clienta, {
    or: [{ "presentaciones.etiqueta": { exists: false } }, { "presentaciones.etiqueta": { equals: "" } }],
  });
  const errors = [
    ...(sinCasa === 0
      ? []
      : [{ message: `Este molde pide la casa de cada perfume, y ${cuantosProductos(sinCasa, "no tiene", "no tienen")} la casa. Escribila en cada uno antes de cambiar el molde.`, path: "molde" }]),
    ...(sinEtiqueta === 0
      ? []
      : [{ message: `Este molde pide la etiqueta de cada presentación, y ${cuantosProductos(sinEtiqueta, "tiene", "tienen")} una sin etiqueta. Escribila en cada uno antes de cambiar el molde.`, path: "molde" }]),
  ];
  if (errors.length > 0) throw new ValidationError({ errors, req }, req.t);
  return data;
};

/**
 * Restaurar una versión no cambia de quién es el sitio cuando quien restaura no puede escribir `clienta` ni `molde`
 * (ni con qué se generó: `generacion`).
 * Su acceso de campo (solo Axs) los quita de lo que se restaura y Payload 3.93.0, al restaurar, no los vuelve a
 * completar con lo guardado (`fields/hooks/beforeValidate/promise.js:219-240`, por `req.context.isRestoringVersion`):
 * la versión nueva quedaba sin cliente y el sitio dejaba de aparecerle a su propio cliente (las versiones se leen por
 * `version.clienta`). Acá se completan con los del documento guardado (`originalDoc`), solo si faltan: quien sí puede
 * escribirlos (Axs, al deshacer un cambio de cliente) restaura los de la versión, y eso lo sigue juzgando
 * `soloAxsCambiaMoldeYClienta`. Va en `beforeChange` de la colección, que corre después de esa limpieza y antes de los
 * hooks de los campos, que no la repiten.
 */
export const conservarDuenoAlRestaurar: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  if (req.context?.["isRestoringVersion"] !== true || !originalDoc) return data;
  for (const campo of ["clienta", "molde"] as const) {
    if (data[campo] === undefined || data[campo] === null) data[campo] = originalDoc[campo];
  }
  // `generacion` tampoco la puede escribir una persona del cliente, y al restaurar llega vacía (`{}`): sin esto, el sitio la
  // perdería y la regla del texto de ejemplo dejaría de compararlo, también la de esta misma restauración (D60).
  const generacion = data["generacion"] as { nombre?: unknown } | null | undefined;
  if (typeof generacion?.nombre !== "string") data["generacion"] = originalDoc["generacion"];
  return data;
};

const AJUSTES_DE_ARRIBA = ["nombre"];

function nombreDe(campo: Field): string | undefined {
  return "name" in campo ? campo.name : undefined;
}

/** El ajuste con ese nombre. Uno que no existe es un error de configuración y se ve al arrancar. */
function ajuste(nombre: string): Field {
  const campo = CAMPOS_DE_AJUSTES.find((candidato) => nombreDe(candidato) === nombre);
  if (!campo) throw new Error(`El editor del sitio nombra el ajuste "${nombre}", que no existe.`);
  return campo;
}

// Un ajuste nuevo que no tiene lugar en el editor no se vería en el panel: tiene que ser ruidoso.
const ubicados = new Set([...AJUSTES_DE_ARRIBA, ...Object.values(CAMPOS_DE_CADA_PARTE).flat()]);
const sinLugar = CAMPOS_DE_AJUSTES.map(nombreDe).filter((nombre) => nombre !== undefined && !ubicados.has(nombre));
if (sinLugar.length > 0) throw new Error(`Ajustes del sitio sin lugar en el editor: ${sinLugar.join(", ")}.`);

/**
 * La lista de secciones le ofrece a un sitio los tipos de su molde, en el orden del catálogo (`tiposDelMolde`).
 * Lo usa el panel para decidir qué se ofrece, y Payload lo hace cumplir también al guardar algo que
 * no es un borrador (`validateBlocksFilterOptions`, con su mensaje `invalidBlock`); un borrador no
 * pasa por esa validación, así que la regla 1 de la tarea 6 es la barrera que cubre los borradores.
 * Sin un molde que exista no se ofrece nada.
 */
const CAMPO_SECCIONES: Field = {
  name: "secciones",
  type: "blocks",
  label: "Secciones",
  labels: { singular: "Sección", plural: "Secciones" },
  // Las definiciones viven en `config.blocks` (`payload.config.ts`); el campo las nombra.
  blocks: [],
  blockReferences: [...SLUGS_DE_BLOQUE],
  filterOptions: ({ data }) => tiposDelMolde((data as Record<string, unknown> | undefined)?.["molde"]),
  // Plegadas al abrir: la lista se lee como la de la maqueta (la foto y el nombre de cada sección) y se abre la que se
  // quiere cambiar. Payload recuerda las que la persona dejó abiertas.
  admin: { initCollapsed: true },
};

const CAMPOS_DE_IDENTIDAD: Field[] = [
  {
    name: "clienta",
    type: "relationship",
    relationTo: "clientas",
    label: "Cliente",
    required: true,
    // Un sitio por cliente.
    unique: true,
    access: {
      create: reglaDeCampo("clientas.crear"),
      update: reglaDeCampo("clientas.editar"),
    },
    admin: { description: "El cliente dueño de este sitio. Lo fija Axs." },
  },
  {
    name: "molde",
    type: "select",
    label: "Molde",
    required: true,
    // Las opciones son los valores del tipo enumerado de la base, que las migraciones fijaron: con `casaBenitez`, que quedó sin molde
    // (D1 y D4 del rediseño de los sitios). Sacarlo de acá cambiaría el esquema; `filterOptions` lo deja afuera del panel y Payload
    // rechaza guardarlo (valida con las opciones filtradas). Una fila vieja con ese valor se sigue leyendo.
    options: CLAVES_DE_MOLDE.map((clave) => ({ label: ETIQUETAS_DE_MOLDE[clave], value: clave })),
    filterOptions: ({ options }) => options.filter((opcion) => esMoldeVigente(typeof opcion === "string" ? opcion : opcion.value)),
    access: {
      create: reglaDeCampo("clientas.crear"),
      update: reglaDeCampo("clientas.editar"),
    },
    admin: { description: "Qué secciones, diseños y colores puede usar este sitio. Lo fija Axs." },
  },
  ...AJUSTES_DE_ARRIBA.map(ajuste),
];

/**
 * Las pestañas: un `tabs` sin nombre, así la forma del dato no cambia (`payload-types.ts` y la base quedan iguales).
 * Cada pestaña dice debajo de su nombre qué hay adentro.
 */
const PESTANAS: Field = {
  type: "tabs",
  tabs: PARTES_DEL_EDITOR.map((parte) => ({
    label: ETIQUETAS_DE_LAS_PARTES[parte],
    description: TEXTOS_DEL_PANEL.axs.editor.descripciones[parte],
    fields: CAMPOS_DE_CADA_PARTE[parte].map((nombre) => (nombre === "secciones" ? CAMPO_SECCIONES : ajuste(nombre))),
  })),
};

/** Dónde quedan las pestañas en el formulario: el campo de arriba de ellas lo necesita para elegir una. */
const INDICE_DE_LAS_PESTANAS = CAMPOS_DE_IDENTIDAD.length + 1;

/**
 * Justo arriba de las pestañas (un campo `ui`, que no guarda nada): el aviso de que se está editando el sitio desde
 * otro espacio, la línea que explica cómo se usa el editor y lo que abre la parte que pide la dirección
 * (`?parte=colores`, los atajos del resumen). Es de servidor porque Payload le pasa las preferencias del documento,
 * donde se guarda la pestaña elegida (`panel/campos/AvisoDelEspacioDelSitio.tsx`).
 */
const ARRIBA_DE_LAS_PESTANAS: Field = {
  name: "arribaDeLasPestanas",
  type: "ui",
  admin: {
    components: {
      Field: {
        path: "/src/panel/campos/AvisoDelEspacioDelSitio#ArribaDeLasPestanas",
        clientProps: { rutaDeLasPestanas: `_index-${INDICE_DE_LAS_PESTANAS}` },
      },
    },
  },
};

/**
 * Con qué nombre y qué marca se generó el sitio desde la plantilla de su molde (DP9): la regla del texto de ejemplo
 * compara contra la plantilla con estos datos puestos en sus marcadores. Lo escribe el hook de la plantilla al crear el
 * sitio (tarea 6); ninguna persona del cliente lo cambia y no se ve en el panel. Va al final, después de las pestañas,
 * así `INDICE_DE_LAS_PESTANAS` no cambia.
 */
const CAMPO_GENERACION: Field = {
  name: "generacion",
  type: "group",
  label: "Generación",
  admin: { hidden: true },
  access: {
    create: reglaDeCampo("clientas.crear"),
    update: reglaDeCampo("clientas.editar"),
  },
  fields: [
    { name: "nombre", type: "text", label: "Nombre", maxLength: 60 },
    { name: "marca", type: "text", label: "Marca", maxLength: 60 },
  ],
};

const CAMPOS: Field[] = [...CAMPOS_DE_IDENTIDAD, ARRIBA_DE_LAS_PESTANAS, PESTANAS, CAMPO_GENERACION];

export const Sitios: CollectionConfig = {
  slug: "sitios",
  // Sin bloqueo de documentos en ninguna colección ni global: así Payload no registra
  // `payload-locked-documents`, que deja a cualquiera con sesión ver y tocar los bloqueos de todas
  // las clientas (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  // Sin edición ni borrado en lote (D14 del panel por espacios): las acciones en lote del panel arman
  // su `where` sin el filtro del espacio y actuarían sobre todos los clientes que la persona ve. Payload
  // las apaga en la lista y responde 403 a todo lote sin `overrideAccess`.
  disableBulkEdit: true,
  disableBulkDelete: true,
  // Un cliente tiene un solo sitio (`unique`): un duplicado nunca podría guardarse.
  disableDuplicate: true,
  labels: { singular: "Sitio", plural: "Sitios" },
  admin: {
    useAsTitle: "nombre",
    group: "Contenido del sitio",
    hidden: ocultarSinPermiso("sitio.ver"),
    // Solo presentación (DP14 del panel): el acceso lo deciden las reglas de `access`.
    baseFilter: filtroDelEspacio("clienta"),
    // El estado de la barra de guardar: «Volver a lo publicado» solo para quien puede publicar (tarea 17c). Y
    // «Despublicar», en el menú del documento, solo para quien puede bajar el sitio (Axs): Payload lo dibuja a quien publica.
    components: {
      edit: {
        Status: "/src/panel/campos/EstadoDelSitio#EstadoDelSitio",
        UnpublishButton: "/src/panel/campos/DespublicarElSitio#DespublicarElSitio",
      },
    },
    // El botón «Vista previa»: apunta a una ruta del CMS que firma un token propio de vida corta al hacer clic y
    // redirige al sitio (sección 10 del diseño). Payload calcula esta dirección al dibujar la vista, no al hacer clic:
    // no lleva ningún token. Nunca usa el token de sesión que Payload le pasa.
    preview: (doc, { req }) => direccionDeLaVistaPrevia(doc, req),
    // La vista del sitio al costado del formulario, que cambia mientras se escribe (DP26). Payload manda al marco, en cada
    // cambio, los datos sin guardar; el sitio los pide armados a `POST /api/sitios/<slug>/vista-previa`. La dirección lleva
    // un token de vida larga y se vuelve a calcular en cada guardado (`Edit/index.js:329`), así se renueva.
    livePreview: {
      url: ({ data, req }) => direccionDeLaVistaEnVivo(data, req),
      // Abierta la primera vez que una persona entra al editor (la maqueta muestra el sitio al costado). Desde que la
      // cierra o la abre con su botón, manda lo que eligió (Payload 3.93.0 lo guarda en sus preferencias,
      // `@payloadcms/next/dist/views/Document/index.js:354`).
      openByDefault: true,
      breakpoints: [
        { label: "Celular", name: "celular", width: 390, height: 844 },
        { label: "Computadora", name: "computadora", width: 1440, height: 900 },
      ],
    },
  },
  // Restaurar una versión por REST: una en borrador se restaura siempre como borrador, porque el botón del panel manda
  // `draft=false` para esas versiones y bajaría el sitio (`secciones/restaurarVersion.ts`). Va antes que el de Payload.
  endpoints: [restaurarVersionDelSitio],
  // Borrador, versiones y publicación. Sin guardado automático: la clienta guarda cuando quiere.
  // Las versiones por documento son las que trae Payload (100).
  versions: { drafts: { autosave: false } },
  access: {
    read: regla("sitio.ver", { campoClienta: "clienta" }),
    // Las versiones se filtran por la clienta de la versión: sin esta regla, `executeAccess` deja
    // pasar a cualquiera con sesión y una persona de otro cliente leería los borradores.
    readVersions: regla("sitio.ver", { campoClienta: "version.clienta" }),
    create: regla("clientas.crear"),
    // Guardar como publicado y restaurar una versión publicada (Payload le pasa a `update` el estado que escribe,
    // `restoreVersion.js:63-83`) piden además `sitio.publicar`; el `PATCH` sin `draft=true` lo frena el hook.
    update: reglaConPermisoExtra("sitio.editar", "sitio.publicar", ({ data }) => data?.["_status"] === "published", {
      campoClienta: "clienta",
    }),
    delete: regla("clientas.borrar"),
  },
  hooks: {
    // Anota qué hace la operación sobre lo publicado (publica, despublica o ninguno) para los hooks de
    // `beforeChange`; es el primero y corre también con `overrideAccess: true` (DP8).
    //
    // Después, la forma de lo que llegó (`rechazarDatosMalFormados`): Payload se cae con un 500 en los hooks de
    // sus campos si un grupo es `null`, y esos corren antes que `beforeChange`.
    beforeOperation: [anotarEfecto, rechazarDatosMalFormados],
    // Primero, quién puede publicar o bajar el sitio (`exigirPermisoDePublicar`, DP9) y lo que bajaría el sitio sin
    // que nadie lo pida (`rechazarDespublicarSinPedirlo`): los dos leen el efecto anotado y van en `beforeChange`, y no
    // antes, porque ahí corren después de la regla de acceso y un mensaje que depende del estado del sitio no le
    // llega a quien no puede tocarlo. Corren también con `overrideAccess: true`, y `exigirPermisoDePublicar` es la
    // única barrera del `PATCH` sin `draft=true`.
    //
    // Después, al restaurar, el cliente y el molde que el acceso de campo quitó vuelven a ser los guardados
    // (`conservarDuenoAlRestaurar`), y lo que arma Axs en una sección de lujo, el de la misma sección guardada
    // (`conservarElLujoAlRestaurar`). Después, quién puede cambiar el cliente y el molde, y quién puede sumar, quitar o armar una
    // sección de lujo (`soloAxsSumaOQuitaElLujo`: un 403 antes que el error de un campo), y recién después lo que protege el dato (tarea 6:
    // vale para todos y también en un borrador). Al revés, quien no puede cambiar el cliente recibiría
    // el error de sus archivos (que ya no son de ese cliente) en lugar del 403, y un cambio de cliente
    // en un borrador, el error de los archivos en lugar del suyo.
    //
    // Un sitio nuevo sin secciones se llena con la plantilla de su molde (`llenarConLaPlantilla`, solo al crearlo) antes de
    // las reglas de cada guardado, así lo que juzgan es el sitio ya lleno. Lo mismo un catálogo nuevo en un molde sin datos de perfume, que
    // toma lo de partida de su molde donde todavía tiene la de siempre (`catalogosNuevosConLaPartidaDelMolde`, D25).
    //
    // `reglasDePublicacion` va justo después de las que protegen el dato: es una función pura y el hook de
    // archivos lee la base. Solo corre cuando la operación publica. La de los productos (los destacados son del cliente del
    // sitio) va con la de archivos: las dos leen la base y valen en cada guardado.
    beforeChange: [
      exigirPermisoDePublicar,
      rechazarDespublicarSinPedirlo,
      conservarDuenoAlRestaurar,
      conservarElLujoAlRestaurar,
      soloAxsCambiaMoldeYClienta,
      soloAxsSumaOQuitaElLujo,
      productosSinGeneroSegunElMolde,
      productosSinMarcaNiEtiquetaSegunElMolde,
      llenarConLaPlantilla,
      catalogosNuevosConLaPartidaDelMolde,
      reglasDeCadaGuardado,
      reglasDePublicacion,
      archivosDeLaClientaDelSitio,
      productosDeLaClientaDelSitio,
    ],
    // La primera publicación de un sitio a medida empieza su suscripción (sección 8.2 del diseño de cobros, M3): en la transacción del
    // guardado solo escribe; el débito se le pide a Mercado Pago después de confirmar.
    afterChange: [alPublicarElSitio],
  },
  fields: CAMPOS,
};
