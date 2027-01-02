import type { ArrayField, Block, CheckboxField, GroupField, NumberField, SelectField, TextField, UploadField, Where } from "payload";
import {
  ETIQUETAS_DE_TIPO,
  ICONOS,
  MENSAJE_ENLACE_INVALIDO,
  MOLDES,
  TIPOS_DE_SECCION,
  UrlHttpsSchema,
  VARIANTES,
  type Accion,
  type ClaveMoldeVigente,
  type TipoDeSeccion,
} from "@axs/cms-client";
import { upload } from "payload/shared";
import type { UploadFieldValidation } from "payload/shared";
import { idDeRelacion } from "../../permisos/persona";

/**
 * Los campos que comparten los bloques de las secciones y los ajustes del sitio. Cada bloque los
 * junta con los suyos; los nombres de los campos son los del contrato de `@axs/cms-client`.
 * Los textos que lee una persona (etiquetas, ayudas) van en español, con tildes y en voseo.
 */

const ETIQUETAS_DE_VARIANTE: Record<string, string> = {
  acordeon: "Acordeón",
  abierta: "Abierta",
  destacadoYLista: "Destacado y lista",
  fotoAlCostado: "Foto al costado",
  formulario: "Formulario",
  franja: "Franja",
  pasos: "Pasos",
  frase: "Frase",
  escenas: "Escenas",
  mosaico: "Mosaico",
  galeria: "Galería",
  destacado: "Destacado",
  pasarela: "Pasarela",
  retratoAlCostado: "Retrato al costado",
  fotoCompleta: "Foto completa",
  giro: "Con giro",
  tira: "Tira",
  lista: "Lista",
  columnas: "Columnas",
  conFoto: "Con foto",
  destacada: "Destacada",
  destacadaYLista: "Destacada y lista",
  filas: "Filas",
  cuadricula: "Cuadrícula",
  grilla: "Grilla",
  protagonista: "Protagonista",
  precios: "Precios",
  vitrina: "Vitrina",
  fotoYDatos: "Foto y datos",
  datos: "Datos",
  escenario: "Escenario",
  giros: "Giros",
  secuencia: "Secuencia",
  fotoYExplicacion: "Foto y explicación",
  definicion: "Definición",
  porOcasion: "Por ocasión",
  // Las de Axs (sección 8 del diseño del sitio de Axs): una variante cada una.
  muestrario: "Muestrario",
  celulares: "Celulares",
  encargo: "Encargo",
  grabacion: "Grabación",
  llamado: "Llamado",
  dosPlanes: "Dos planes",
  documento: "Documento",
};

const ETIQUETAS_DE_ACCION: Record<Accion["tipo"], string> = {
  whatsapp: "Abrir WhatsApp",
  enlace: "Abrir un enlace",
  seccion: "Ir a una sección del sitio",
};

/**
 * Los tipos enumerados que comparten todos los campos que ofrecen lo mismo (los íconos, el destino de
 * una acción, el tipo de una acción). Payload nombra cada enumerado con la ruta completa del campo
 * (`enum__sitios_v_blocks_sabrina_hero_boton_principal_accion_destino`) y Postgres corta los nombres
 * de más de 63 caracteres: con uno solo por lista de opciones el nombre es corto, no puede chocar y
 * sumar un ícono o una sección es un solo `ALTER TYPE`. Dos listas distintas nunca llevan el mismo nombre.
 */
export const ENUM_DE_ICONO = "enum_icono";
const ENUM_DE_DESTINO_DE_ACCION = "enum_accion_destino";

/** Todas las acciones que existen, en el orden en que se ofrecen. */
const TODAS_LAS_ACCIONES: Array<Accion["tipo"]> = ["whatsapp", "enlace", "seccion"];

/**
 * Los tipos de sección que ofrece el molde, en el orden del catálogo (`TIPOS_DE_SECCION`). Sin un molde que exista, ninguno.
 * La usan la lista de secciones de `sitios` (qué bloques se ofrecen) y el destino de una acción (adónde puede llevar).
 */
export function tiposDelMolde(molde: unknown): TipoDeSeccion[] {
  if (typeof molde !== "string" || !Object.hasOwn(MOLDES, molde)) return [];
  const tipos = MOLDES[molde as ClaveMoldeVigente].tipos;
  return TIPOS_DE_SECCION.filter((tipo) => Object.hasOwn(tipos, tipo));
}

/** El molde que trae el documento (`molde` de `sitios`), sea cual sea: lo que dependa de él lo decide con `MOLDES` o con `elMoldeTieneDatosDePerfume`. */
export function moldeDelDocumento(datos: unknown): unknown {
  return typeof datos === "object" && datos !== null ? (datos as Record<string, unknown>)["molde"] : undefined;
}

/**
 * Las secciones a las que puede llevar una acción: las del molde del documento (D55). Sin el filtro, «Lleva a» ofrecía
 * los 18 tipos, con dos «Portada» (`portada` y `sabrinaHero`), y una sección fuera del molde no se puede publicar.
 * Payload 3.93.0 aplica `filterOptions` de un `select` en el panel (con el documento entero,
 * `@payloadcms/ui/dist/forms/fieldSchemasToFormState/addFieldStatePromise.js:546-552`) y al validar lo que se publica
 * (`payload/dist/fields/validations.js:625-658`, `invalidSelection`). Un borrador no se valida: lo que no se puede publicar
 * lo rechaza al publicar, además, la regla de las acciones hacia secciones (tienen que estar visibles).
 */
export function soloLasSeccionesDelMolde({ data, options }: { data: unknown; options: SelectField["options"] }): SelectField["options"] {
  const tipos: readonly string[] = tiposDelMolde(moldeDelDocumento(data));
  return options.filter((opcion) => tipos.includes(typeof opcion === "string" ? opcion : opcion.value));
}

/**
 * El enlace de un campo termina en un `href` del sitio: solo se acepta vacío o una dirección
 * https:// válida, así un `javascript:...` no llega nunca al navegador (D7 de la pasarela de reels).
 * La API acepta cualquier JSON: un valor que no es texto se rechaza con el mismo mensaje. La
 * comprobación es la del contrato (`UrlHttpsSchema`), así el panel y el sitio no pueden diferir.
 */
export function validarEnlace(valor: unknown): true | string {
  if (valor === undefined || valor === null || valor === "") return true;
  return UrlHttpsSchema.safeParse(valor).success ? true : MENSAJE_ENLACE_INVALIDO;
}

/**
 * Un texto de una línea. Obligatorio salvo que se pida lo contrario. `maximo` es el largo máximo
 * (regla 9): sin tope, un borrador aceptaría cualquier largo, así que no se puede omitir. Cada valor
 * sale de lo que mide el texto más largo de Sabrina en ese campo (DP22; la tabla está en D67 de
 * `decisiones.md`).
 */
export function campoTexto(
  nombre: string,
  etiqueta: string,
  maximo: number,
  opciones: { obligatorio?: boolean; descripcion?: string } = {},
): TextField {
  return {
    name: nombre,
    type: "text",
    label: etiqueta,
    maxLength: maximo,
    required: opciones.obligatorio ?? true,
    ...(opciones.descripcion ? { admin: { description: opciones.descripcion } } : {}),
  };
}

/** Una lista de textos sueltos: un `array` de un solo campo `texto`, de hasta `maximo` caracteres cada uno. */
export function listaDeTextos(
  nombre: string,
  etiqueta: string,
  singular: string,
  plural: string,
  maximo: number,
): ArrayField {
  return {
    name: nombre,
    type: "array",
    label: etiqueta,
    labels: { singular, plural },
    fields: [campoTexto("texto", "Texto", maximo)],
  };
}

/**
 * Las variantes de ese tipo que ofrece el molde del documento. Sin un molde que exista, o con un tipo que el molde no ofrece, no
 * filtra: lo rechaza la regla de cada guardado (regla 1). Es lo que mantiene el panel igual al de antes de las variantes del
 * rediseño (D13): el catálogo las trae todas, pero cada molde ve solo las suyas, y la portada con giro, que es de lujo, no se
 * ofrece donde no hay material.
 */
export function soloLasVariantesDelMolde<T extends TipoDeSeccion>(tipo: T) {
  return ({ data, options }: { data: unknown; options: SelectField["options"] }): SelectField["options"] => {
    const molde = moldeDelDocumento(data);
    if (typeof molde !== "string" || !Object.hasOwn(MOLDES, molde)) return options;
    const ofrecidas = (MOLDES[molde as ClaveMoldeVigente].tipos as Record<string, readonly string[] | undefined>)[tipo];
    if (ofrecidas === undefined) return options;
    return options.filter((opcion) => ofrecidas.includes(typeof opcion === "string" ? opcion : opcion.value));
  };
}

/**
 * El diseño de la sección: las variantes del catálogo para ese tipo, la primera por defecto. El panel ofrece las del molde del
 * documento (`soloLasVariantesDelMolde`, con el mismo patrón que `soloLasSeccionesDelMolde`): Payload 3.93.0 aplica
 * `filterOptions` de un `select` en el panel y al validar lo que se publica.
 */
export function campoVariante<T extends TipoDeSeccion>(tipo: T): SelectField {
  const variantes: readonly string[] = VARIANTES[tipo];
  return {
    name: "variante",
    type: "select",
    label: "Diseño",
    required: true,
    defaultValue: variantes[0],
    options: variantes.map((variante) => ({ label: ETIQUETAS_DE_VARIANTE[variante] ?? variante, value: variante })),
    filterOptions: soloLasVariantesDelMolde(tipo),
  };
}

/** Mostrar u ocultar la sección en el sitio publicado. Encendida por defecto. */
export const campoVisible: CheckboxField = {
  name: "visible",
  type: "checkbox",
  label: "Mostrar en el sitio",
  defaultValue: true,
};

/**
 * Un ícono de la lista cerrada del catálogo (regla 7). La regla de cada guardado (tarea 6) mira todo
 * `select` contra sus opciones; el `enumName` solo le dice cuál es el de íconos, para su mensaje.
 */
export function campoIcono(nombre = "icono"): SelectField {
  return {
    name: nombre,
    type: "select",
    label: "Ícono",
    required: true,
    enumName: ENUM_DE_ICONO,
    options: ICONOS.map((icono) => ({ label: icono, value: icono })),
    // En el panel se elige viéndolo: la grilla con el glifo y el nombre de cada ícono (tarea 17b). Es presentación: la
    // regla 7 sigue en el servidor.
    admin: { components: { Field: "/src/panel/campos/ElegirIcono#ElegirIcono" } },
  };
}

/**
 * Solo archivos del cliente dueño del sitio: el de `data.clienta`, no el de quien edita, así
 * alguien de Axs no le pone a un sitio una foto ajena. Payload lo aplica en el selector y lo valida
 * al publicar; un borrador no pasa por esa validación (la regla de archivos de la tarea 6 lo cubre).
 * Sin cliente en los datos no se ofrece nada: `-1` no es el id de ningún cliente.
 */
export function soloArchivosDeLaClientaDelSitio({ data }: { data?: unknown }): Where {
  const clienta = typeof data === "object" && data !== null ? (data as Record<string, unknown>)["clienta"] : undefined;
  return { clienta: { equals: idDeRelacion(clienta) ?? -1 } };
}

/** Una foto de la biblioteca de fotos. El texto alternativo se carga en la foto, una vez por archivo. */
export function campoImagen(nombre = "imagen", obligatorio = true): UploadField {
  return {
    name: nombre,
    type: "upload",
    label: "Foto",
    relationTo: "medios",
    required: obligatorio,
    filterOptions: soloArchivosDeLaClientaDelSitio,
    admin: {
      description: "Foto nueva o una ya cargada en la biblioteca. Formatos: JPG, PNG, WebP o AVIF.",
    },
  };
}

/** La marca de los campos de foto que Payload no pide si su sección está oculta: la lee el aviso de la vista previa. */
export const SOLO_SI_LA_SECCION_SE_VE = "soloSiLaSeccionSeVe";

/**
 * Una foto obligatoria de una sección de catálogo: la pide Payload (`upload`) y la regla de la foto faltante, pero solo si
 * la sección se ve. Una sección oculta no se publica y puede quedar sin sus fotos: quien la oculta a medio cargar tiene que
 * poder publicar el resto. `blockData` es el bloque más cercano (también para una foto dentro de una lista), con `visible`
 * tal como se guardó. Sigue siendo `required`: el tipo generado y la regla de la foto no cambian.
 */
export function campoFotoDeCatalogo(nombre = "imagen"): UploadField {
  const validate: UploadFieldValidation = (valor, opciones) => {
    const bloque = opciones.blockData as Record<string, unknown> | undefined;
    return bloque?.["visible"] === false ? true : upload(valor, opciones);
  };
  return { ...campoImagen(nombre, true), validate, custom: { [SOLO_SI_LA_SECCION_SE_VE]: true } };
}

/**
 * La marca de una foto que la sección pide solo en una de sus variantes (la foto del local, solo en `fotoYDatos`; D44 del
 * molde de perfumerías): el campo no es `required` (en las demás variantes puede faltar) y la regla de la foto faltante la
 * pide al publicar cuando la sección se ve con esa variante. Una sección oculta no la pide en ninguna.
 */
export const SOLO_EN_LA_VARIANTE = "soloEnLaVariante";

/**
 * La marca de un texto que tiene que ser una parte de otro campo de la misma sección (el énfasis de la portada, parte del título):
 * `custom[PARTE_DEL_CAMPO]` es el nombre del otro campo y `custom.mensajeDeLaParte` lo que se dice si no lo es. Lo hace cumplir la
 * regla de cada guardado (`reglas/cadaGuardado.ts`), también en un borrador; lo que todavía no se escribió no incumple.
 */
export const PARTE_DEL_CAMPO = "parteDelCampo";

/** La variante de la sección con la que rige `PARTE_DEL_CAMPO`: con otra, el campo no se ve en el panel y la regla no lo juzga. */
export const PARTE_DEL_CAMPO_EN_LA_VARIANTE = "parteDelCampoEnLaVariante";

/** Una foto que se pide solo en la variante `variante` de su sección y solo si la sección se ve (`SOLO_EN_LA_VARIANTE`). */
export function campoFotoDeLaVariante(variante: string, nombre = "imagen"): UploadField {
  return { ...campoImagen(nombre, false), custom: { [SOLO_EN_LA_VARIANTE]: variante } };
}

/** Un video de la biblioteca de videos. */
export function campoVideo(nombre = "video"): UploadField {
  return {
    name: nombre,
    type: "upload",
    label: "Video",
    relationTo: "videos",
    required: true,
    filterOptions: soloArchivosDeLaClientaDelSitio,
    admin: {
      description: "Video nuevo o uno ya cargado en la biblioteca. Solo MP4, de hasta 10 MB.",
    },
  };
}

/** El largo máximo de una dirección: va a un `href`, no se dibuja, y 500 alcanza para una con parámetros de seguimiento. */
const MAXIMO_DE_UNA_DIRECCION = 500;

/** El largo máximo del mensaje con el que se abre el chat de WhatsApp: el texto viaja dentro de una dirección. */
const MAXIMO_DEL_MENSAJE_INICIAL = 300;

/**
 * Una dirección `https://` (regla 8). `custom.esEnlace` la marca para la regla de cada guardado
 * (tarea 6): un borrador no pasa por la validación de Payload y el enlace se comprueba igual.
 */
export function campoEnlace(nombre: string): TextField {
  return {
    name: nombre,
    type: "text",
    label: "Dirección",
    maxLength: MAXIMO_DE_UNA_DIRECCION,
    validate: validarEnlace,
    custom: { esEnlace: true },
    admin: { description: "Empieza con https://" },
  };
}

/**
 * Lo que hace un botón o una bandera: abrir WhatsApp, abrir un enlace o ir a otra sección. `tipos`
 * limita lo que se ofrece (los reels solo abren un enlace; el botón flotante solo WhatsApp). Una
 * acción `obligatoria` exige elegir qué hace; si no, queda vacía. Los datos de cada tipo (`mensaje`,
 * `url`, `destino`) solo se piden cuando ese tipo está elegido.
 */
export function campoAccion(
  nombre: string,
  tipos: Array<Accion["tipo"]> = TODAS_LAS_ACCIONES,
  obligatoria = true,
): GroupField {
  const elegida = (hermanos: Record<string, unknown> | undefined, tipo: Accion["tipo"]) => hermanos?.["tipo"] === tipo;
  return {
    name: nombre,
    type: "group",
    label: "Acción",
    fields: [
      {
        name: "tipo",
        type: "select",
        label: "Qué hace",
        required: obligatoria,
        enumName: tipos.length === TODAS_LAS_ACCIONES.length ? "enum_accion_tipo" : `enum_accion_tipo_${tipos.join("_")}`,
        // Con una sola opción obligatoria (el botón flotante) no hay nada que elegir.
        ...(obligatoria && tipos.length === 1 ? { defaultValue: tipos[0] } : {}),
        options: tipos.map((tipo) => ({ label: ETIQUETAS_DE_ACCION[tipo], value: tipo })),
      },
      ...(tipos.includes("whatsapp")
        ? [
            {
              name: "mensaje",
              type: "text",
              label: "Mensaje inicial",
              maxLength: MAXIMO_DEL_MENSAJE_INICIAL,
              admin: {
                description: "Lo que aparece escrito al abrir el chat. Puede quedar vacío.",
                condition: (_: unknown, hermanos: Record<string, unknown>) => elegida(hermanos, "whatsapp"),
              },
            } satisfies TextField,
          ]
        : []),
      ...(tipos.includes("enlace")
        ? [
            {
              ...campoEnlace("url"),
              required: true,
              admin: {
                description: "Empieza con https://",
                condition: (_: unknown, hermanos: Record<string, unknown>) => elegida(hermanos, "enlace"),
              },
            } satisfies TextField,
          ]
        : []),
      ...(tipos.includes("seccion")
        ? [
            {
              name: "destino",
              type: "select",
              label: "Lleva a",
              required: true,
              enumName: ENUM_DE_DESTINO_DE_ACCION,
              options: TIPOS_DE_SECCION.map((tipo) => ({ label: ETIQUETAS_DE_TIPO[tipo], value: tipo })),
              filterOptions: soloLasSeccionesDelMolde,
              admin: {
                description: "La sección tiene que estar visible en el sitio.",
                condition: (_: unknown, hermanos: Record<string, unknown>) => elegida(hermanos, "seccion"),
              },
            } satisfies SelectField,
          ]
        : []),
    ],
  };
}

/** El largo máximo del texto de un botón, salvo que el botón pida otro: el doble del más largo de Sabrina (17), a la decena. */
const MAXIMO_DEL_TEXTO_DE_UN_BOTON = 40;

/**
 * Un botón: su texto y lo que hace. Opcional, no pide nada: se puede dejar sin completar. `maximo` es el
 * largo del texto cuando el botón entra en un lugar más chico que los de las secciones (la cabecera).
 */
export function campoBoton(nombre: string, opcional = false, maximo = MAXIMO_DEL_TEXTO_DE_UN_BOTON): GroupField {
  return {
    name: nombre,
    type: "group",
    label: "Botón",
    fields: [
      campoTexto("texto", "Texto del botón", maximo, { obligatorio: !opcional }),
      campoAccion("accion", undefined, !opcional),
    ],
  };
}

/** El monto de un precio: un número entero de pesos, mayor que cero, o vacío (el sitio dice «A consultar»). */
export function validarMonto(valor: unknown): true | string {
  if (valor === undefined || valor === null) return true;
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0 ? true : "El monto tiene que ser un número entero de pesos, mayor que cero.";
}

/** El monto de la promoción: un número entero de pesos, mayor que cero, o vacío (sin él no hay promoción). */
export function validarPromocional(valor: unknown): true | string {
  if (valor === undefined || valor === null) return true;
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0
    ? true
    : "El precio de promoción tiene que ser un número entero de pesos, mayor que cero.";
}

/**
 * Un precio (D19): el monto en pesos, opcional (sin monto el sitio dice «A consultar»), y si es un precio «desde». Los
 * textos que lo acompañan los pone el sitio en `textosDePrecios`. Puede traer una promoción: su monto, que tiene que ser
 * menor que el precio, y el día en que vence (diseño del molde de perfumerías, sección 4). Lo comparten las propuestas de
 * marca personal y los productos del molde de perfumerías. La marca `custom.esPrecio` la leen las reglas de cada guardado.
 */
export function campoPrecio(nombre = "precio"): GroupField {
  return {
    name: nombre,
    type: "group",
    label: "Precio",
    custom: { esPrecio: true },
    fields: [
      {
        name: "monto",
        type: "number",
        label: "Monto en pesos",
        min: 1,
        validate: validarMonto,
        admin: { step: 1, description: "Sin centavos. Si lo dejás vacío, el sitio dice que es a consultar." },
      } satisfies NumberField,
      { name: "desde", type: "checkbox", label: "Es un precio «desde»", defaultValue: false } satisfies CheckboxField,
      {
        name: "promocional",
        type: "number",
        label: "Precio de promoción",
        min: 1,
        validate: validarPromocional,
        admin: { step: 1, description: "Opcional. Sin centavos. Tiene que ser menor que el precio." },
      } satisfies NumberField,
      {
        name: "promocionHasta",
        type: "date",
        label: "La promoción vence el",
        admin: {
          description: "Se ve hasta el final de ese día. Sin fecha, la promoción vale hasta que la quites.",
          date: { pickerAppearance: "dayOnly", displayFormat: "dd/MM/yyyy" },
        },
      },
    ],
  };
}

/**
 * Un bloque de sección: su clave es el tipo del catálogo y su etiqueta, la del panel. `dbName` acorta
 * los nombres de sus tablas cuando, con las listas de adentro y las versiones, alguno pasa los 63
 * caracteres de Postgres (que lo corta en silencio y puede hacer chocar dos). Sin `dbName`, Payload
 * las llama `sitios_blocks_<tipo>` y `_sitios_v_blocks_<tipo>`.
 */
export function bloqueDe(tipo: TipoDeSeccion, campos: Block["fields"], dbName?: string): Block {
  return {
    slug: tipo,
    ...(dbName ? { dbName } : {}),
    labels: { singular: ETIQUETAS_DE_TIPO[tipo], plural: ETIQUETAS_DE_TIPO[tipo] },
    // La fila de la sección en el editor: su primera foto (o el ícono de su tipo) y su nombre, con «(oculta)» si el
    // público no la ve (DP28). Es presentación: no cambia lo que se guarda.
    admin: { components: { Label: "/src/panel/campos/FilaDeSeccion#FilaDeSeccion" } },
    fields: [campoVariante(tipo), campoVisible, ...campos],
  };
}
