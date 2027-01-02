import type { Condition, Field, TextField } from "payload";
import {
  CLAVES_DE_ESTILO,
  CLAVES_DE_PALETA,
  ETIQUETAS_DE_ESTILO,
  ETIQUETAS_DE_PALETA,
  MOLDES,
  TEXTOS_DE_LAS_FOTOS_DE_PARTIDA,
  esMoldeGenerico,
  type ClaveMoldeVigente,
  type TipoDeSeccion,
} from "@axs/cms-client";
import { text } from "payload/shared";
import type { TextFieldSingleValidation } from "payload/shared";
import { TEXTOS_DEL_PANEL } from "../panel/textos";
import { campoAccion, campoBoton, campoEnlace, campoIcono, campoImagen, campoTexto } from "./bloques/comunes";

/** El grupo y la pestaña del editor que lo contiene se llaman igual: una sola fuente (`TEXTOS_DEL_PANEL`). */
const PARTES = TEXTOS_DEL_PANEL.axs.editor.partes;

function moldeDelDocumento(datos: unknown): unknown {
  return typeof datos === "object" && datos !== null ? (datos as Record<string, unknown>)["molde"] : undefined;
}

/**
 * El logo de la cabecera lo dibujan los sitios de un molde genérico (D40) y los de un molde a medida que lo declara
 * (`Molde.ofreceLogo`, sección 14 del sitio de decants): el de Sabrina no lo ofrece. Es presentación, y es
 * opcional: sin logo, la cabecera escribe el nombre del sitio.
 */
const siElMoldeOfreceLogo: Condition = (datos) => {
  const molde = moldeDelDocumento(datos);
  if (esMoldeGenerico(molde)) return true;
  return typeof molde === "string" && Object.hasOwn(MOLDES, molde) && MOLDES[molde as ClaveMoldeVigente].ofreceLogo === true;
};

/**
 * Los tipos de sección que muestran precios (DP11 del molde de perfumerías): si el molde del sitio ofrece alguno, el sitio
 * muestra precios y sus textos se ven y se piden. Las secciones de productos y de lujo se suman a esta lista cuando nacen.
 */
export const TIPOS_CON_PRECIO: readonly TipoDeSeccion[] = ["propuestas", "catalogo", "destacados", "promociones", "decantsCombos", "pasarelaDeProductos", "productoEstrella"];

/**
 * Los tipos de sección que muestran productos (tarea 5 del sitio de decants): si el molde del sitio ofrece alguno, el sitio puede
 * mostrar la foto ilustrativa de un producto y sus textos se ven y se piden. Las exclusivas con productos se suman a esta lista
 * cuando nacen.
 */
export const TIPOS_CON_PRODUCTOS: readonly TipoDeSeccion[] = ["catalogo", "destacados", "promociones", "decantsCombos", "pasarelaDeProductos", "productoEstrella"];

/** Si el molde ofrece alguna sección con productos. Acepta cualquier valor: el molde de un documento llega sin tipar. */
export function elMoldeMuestraProductos(molde: unknown): boolean {
  return typeof molde === "string" && Object.hasOwn(MOLDES, molde) && TIPOS_CON_PRODUCTOS.some((tipo) => Object.hasOwn(MOLDES[molde as ClaveMoldeVigente].tipos, tipo));
}

const MARCADOR_DE_LA_FECHA = "{fecha}";

/**
 * El texto de la fecha de la promoción tiene que llevar `{fecha}`, el lugar donde el sitio pone el día: sin el marcador se
 * dibujaría sin día. Lo demás (obligatorio, largo) lo valida Payload. Se pide al publicar, como el resto de los obligatorios.
 */
const validarTextoDeLaFecha: TextFieldSingleValidation = (valor, opciones) => {
  const resultado = text(valor, opciones);
  if (resultado !== true) return resultado;
  return typeof valor === "string" && valor !== "" && !valor.includes(MARCADOR_DE_LA_FECHA)
    ? `Tiene que incluir ${MARCADOR_DE_LA_FECHA}, el lugar donde va el día en que vence la promoción. Por ejemplo: Hasta el ${MARCADOR_DE_LA_FECHA}`
    : true;
};

/**
 * Los textos de los precios se ven y se piden solo si el molde ofrece una sección con precio (D40 del proyecto 4 y D32 del
 * molde de perfumerías). Payload no valida un campo cuya condición no se cumple, así que un sitio cuyo molde no ofrece
 * ninguna (Sabrina) publica sin ellos.
 */
const soloSiElMoldeMuestraPrecios: Condition = (datos) => {
  const molde = moldeDelDocumento(datos);
  return (
    typeof molde === "string" &&
    Object.hasOwn(MOLDES, molde) &&
    TIPOS_CON_PRECIO.some((tipo) => Object.hasOwn(MOLDES[molde as ClaveMoldeVigente].tipos, tipo))
  );
};

/**
 * Los textos de las fotos ilustrativas se ven y se piden solo si el molde ofrece una sección con productos: Payload no valida un
 * campo cuya condición no se cumple, así que un sitio cuyo molde no la ofrece (Sabrina) publica sin ellos.
 */
const soloSiElMoldeMuestraProductos: Condition = (datos) => elMoldeMuestraProductos(moldeDelDocumento(datos));

/**
 * Un texto de las fotos ilustrativas se pide al publicar, salvo en un molde que acepta las ilustrativas en todo el sitio
 * (`fotosIlustrativasEnTodoElSitio`, el de decants por D8 del rediseño): ahí puede quedar vacío, y vacío el sitio no dibuja la
 * leyenda. Los demás moldes con productos (Perfumería Acosta) lo siguen pidiendo como siempre. El campo sigue `required`, así el
 * panel muestra su asterisco en todos los moldes, también en Acosta (D11); como `validate` reemplaza a la de Payload, quien decide
 * si se pide es esta validación, que sabe el molde del documento. En decants el asterisco se ve aunque pueda quedar vacío.
 */
const validarTextoDeLasFotos: TextFieldSingleValidation = (valor, opciones) => {
  const molde = moldeDelDocumento(opciones.data);
  const aceptaVacio = typeof molde === "string" && Object.hasOwn(MOLDES, molde) && MOLDES[molde as ClaveMoldeVigente].fotosIlustrativasEnTodoElSitio === true;
  return text(valor, { ...opciones, required: !aceptaVacio });
};

/**
 * Los ajustes del sitio: todo lo que no es una sección ni la identidad del documento (`clienta`,
 * `molde` y `secciones` los declara `collections/Sitios.ts`). Los nombres y la forma son los de
 * `AjustesSchema` en `@axs/cms-client`. La cabecera, el pie y el botón flotante no ocupan lugar en
 * la página: por eso son ajustes y no secciones.
 */
export const CAMPOS_DE_AJUSTES: Field[] = [
  campoTexto("nombre", "Nombre del sitio", 30),
  {
    name: "paleta",
    type: "select",
    label: "Paleta de colores",
    required: true,
    options: CLAVES_DE_PALETA.map((clave) => ({ label: ETIQUETAS_DE_PALETA[clave], value: clave })),
    // En el panel se elige viéndola: las paletas del molde con sus muestras (tarea 17b). Es presentación: la regla 1
    // sigue en el servidor.
    admin: { components: { Field: "/src/panel/campos/ElegirPaleta#ElegirPaleta" } },
  },
  {
    name: "estiloDeAnimacion",
    type: "select",
    label: "Estilo de animación",
    required: true,
    defaultValue: "suave",
    options: CLAVES_DE_ESTILO.map((clave) => ({ label: ETIQUETAS_DE_ESTILO[clave], value: clave })),
  },
  {
    // Una franja arriba del sitio: sin texto no se ve nada distinto. Vence al terminar `venceEl`, en
    // hora de Argentina (DP16).
    name: "bandera",
    type: "group",
    label: PARTES.bandera,
    fields: [
      campoTexto("texto", "Texto", 120, { obligatorio: false }),
      campoAccion("accion", undefined, false),
      {
        name: "venceEl",
        type: "date",
        label: "Vence el",
        admin: {
          description: "Se ve hasta el final de ese día. Sin fecha, no vence.",
          date: { pickerAppearance: "dayOnly", displayFormat: "dd/MM/yyyy" },
        },
      },
    ],
  },
  {
    name: "seo",
    type: "group",
    label: PARTES.buscadores,
    fields: [
      campoTexto("titulo", "Título", 100),
      campoTexto("descripcion", "Descripción", 290),
      campoTexto("descripcionAlCompartir", "Descripción al compartir", 160, {
        obligatorio: false,
        descripcion: "Si queda vacía, se usa la descripción.",
      }),
      { ...campoImagen("imagen", false), label: "Imagen al compartir" },
    ],
  },
  {
    name: "cabecera",
    type: "group",
    label: "Cabecera",
    fields: [
      campoBoton("boton", false, 20),
      {
        ...campoImagen("logo", false),
        label: "Logo",
        admin: {
          description: "Opcional. Sin logo, la cabecera escribe el nombre del sitio. Formatos: JPG, PNG, WebP o AVIF.",
          condition: siElMoldeOfreceLogo,
        },
      },
    ],
  },
  {
    name: "pie",
    type: "group",
    label: "Pie",
    fields: [
      campoTexto("nombre", "Nombre", 30),
      campoTexto("descripcion", "Descripción", 220),
      {
        name: "enlaces",
        type: "array",
        label: "Enlaces",
        labels: { singular: "Enlace", plural: "Enlaces" },
        admin: { description: "Tus redes y cualquier otro enlace. Se ven en el pie del sitio, en este orden." },
        fields: [campoTexto("texto", "Texto", 40), campoIcono("icono"), { ...campoEnlace("url"), required: true }],
      },
      campoTexto("nota", "Nota", 100),
    ],
  },
  {
    name: "datosDeContacto",
    type: "group",
    label: "Datos de contacto",
    fields: [
      campoTexto("whatsapp", "WhatsApp", 30, { descripcion: "Número completo sin + ni espacios. Ej: 5493704000000" }),
      campoTexto("ubicacion", "Ubicación", 40),
      campoTexto("localidad", "Localidad", 20),
      campoTexto("codigoDePais", "Código de país", 10, { descripcion: "Dos letras. Ej: AR" }),
    ],
  },
  {
    // El sitio nunca pierde la forma de contacto: el botón flotante solo abre WhatsApp (DP6).
    name: "botonFlotante",
    type: "group",
    label: "Botón flotante de WhatsApp",
    fields: [campoAccion("accion", ["whatsapp"])],
  },
  {
    // Lo que el sitio escribe junto a un precio (D19): ningún componente lo escribe.
    name: "textosDePrecios",
    type: "group",
    label: "Textos de los precios",
    admin: {
      description: "Lo que el sitio escribe junto a un precio.",
      condition: soloSiElMoldeMuestraPrecios,
    },
    fields: [
      campoTexto("desde", "Desde", 20, { descripcion: "Va antes de un precio «desde». Ej: Desde" }),
      campoTexto("aConsultar", "A consultar", 20, { descripcion: "Va en lugar de un precio sin monto. Ej: A consultar" }),
      {
        ...campoTexto("promocionHasta", "Fecha de la promoción", 40, {
          descripcion: "Va debajo de un precio en promoción. «{fecha}» se cambia por el día en que vence. Ej: Hasta el {fecha}",
        }),
        validate: validarTextoDeLaFecha,
      } as TextField,
    ],
  },
  {
    // Lo que el sitio escribe junto a una foto ilustrativa (sección 16 del diseño del sitio de decants): ningún componente lo
    // escribe. Nacen con su texto de partida: un sitio que no los trae, y los que ya existían, los tienen. Vacíos, el sitio no dibuja
    // la leyenda ni el detalle; solo el molde de decants los deja vacíos (D8 del rediseño, `validarTextoDeLasFotos`), y su plantilla
    // los trae así.
    name: "textosDeFotos",
    type: "group",
    label: "Textos de las fotos ilustrativas",
    admin: {
      description: "Lo que el sitio escribe junto a la foto de un producto que no es la foto real.",
      condition: soloSiElMoldeMuestraProductos,
    },
    fields: [
      {
        ...campoTexto("ilustrativa", "Leyenda", 24, { descripcion: "Va debajo de la foto. Vacía, no se muestra. Ej: Imagen ilustrativa" }),
        defaultValue: TEXTOS_DE_LAS_FOTOS_DE_PARTIDA.ilustrativa,
        validate: validarTextoDeLasFotos,
      } as TextField,
      {
        ...campoTexto("ilustrativaDetalle", "Detalle", 120, {
          descripcion: "Lo que se lee al pedirlo, para explicar por qué la foto es ilustrativa. Vacío, no se muestra.",
        }),
        defaultValue: TEXTOS_DE_LAS_FOTOS_DE_PARTIDA.ilustrativaDetalle,
        validate: validarTextoDeLasFotos,
      } as TextField,
    ],
  },
];
