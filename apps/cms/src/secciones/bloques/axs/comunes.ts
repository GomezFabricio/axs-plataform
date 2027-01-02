import type { ArrayField, Field, GroupField, UploadField } from "payload";
import { array, upload, type ArrayFieldValidation, type UploadFieldValidation } from "payload/shared";
import type { CierreDePaginaDeAxs, Ejemplo, EnlaceDeAxs, SeoDePagina } from "@axs/cms-client";
import { aMedioOSilueta, aMedioOpcional, type ContextoDeArmado } from "../../contrato/comunes";
import { SOLO_SI_LA_SECCION_SE_VE, campoEnlace, campoFotoDeCatalogo, campoImagen, campoTexto, campoVideo } from "../comunes";

/**
 * Lo que comparten los bloques de las exclusivas del sitio de Axs (sección 8 del diseño): el campo `seo` de una sección dueña de
 * página, la lista de ejemplos de la sección 14, y las listas y el video que Payload pide solo si la sección se ve. Todo texto lleva su
 * tope (`maxLength`): sin él, un borrador aceptaría cualquier largo.
 */

/** ¿La sección donde está el campo está oculta? `blockData` es la sección más cercana, también para un campo de una lista. */
function laSeccionEstaOculta(blockData: unknown): boolean {
  return (blockData as Record<string, unknown> | undefined)?.["visible"] === false;
}

/**
 * Una lista que Payload pide (`required`, `minRows` y `maxRows`) solo si la sección se ve: una sección oculta puede quedar a medio
 * cargar y no frena la publicación del resto, como la foto de una sección de catálogo (`campoFotoDeCatalogo`). Sin este paso, `axsPanel`
 * y `axsAMedida` no podrían nacer ocultas sin su material (B5 del preflight). Como toda lista que pide Payload, se valida al publicar y
 * no en un borrador.
 */
const validarLaListaSoloSiLaSeccionSeVe: ArrayFieldValidation = (valor, opciones) => (laSeccionEstaOculta(opciones.blockData) ? true : array(valor, opciones));

/**
 * Una lista de `minimo` a `maximo` filas, obligatoria solo si la sección se ve (`validarLaListaSoloSiLaSeccionSeVe`). `validarMas` es
 * una comprobación propia de la lista (que las muestras de un rubro sean de su molde y no se repitan): corre solo si la lista ya
 * cumplió la cantidad y la sección se ve, y se aplica al publicar, como el resto de lo que valida Payload.
 */
export function listaDeAxs(opciones: {
  nombre: string;
  etiqueta: string;
  singular: string;
  plural: string;
  minimo: number;
  maximo: number;
  descripcion: string;
  campos: Field[];
  validarMas?: ArrayFieldValidation;
  /** El nombre corto de su tabla, cuando el que arma Payload (el de toda la ruta) hace pasar de 63 caracteres a sus claves foráneas. */
  dbName?: string;
}): ArrayField {
  const { validarMas } = opciones;
  const validate: ArrayFieldValidation =
    validarMas === undefined
      ? validarLaListaSoloSiLaSeccionSeVe
      : async (valor, validacion) => {
          const delTope = await validarLaListaSoloSiLaSeccionSeVe(valor, validacion);
          return delTope === true && !laSeccionEstaOculta(validacion.blockData) ? validarMas(valor, validacion) : delTope;
        };
  return {
    name: opciones.nombre,
    type: "array",
    ...(opciones.dbName ? { dbName: opciones.dbName } : {}),
    label: opciones.etiqueta,
    labels: { singular: opciones.singular, plural: opciones.plural },
    required: true,
    minRows: opciones.minimo,
    maxRows: opciones.maximo,
    validate,
    custom: { [SOLO_SI_LA_SECCION_SE_VE]: true },
    admin: { description: opciones.descripcion },
    fields: opciones.campos,
  };
}

/** El video de la biblioteca de videos, obligatorio solo si la sección se ve (`campoFotoDeCatalogo` para un video). */
export function campoVideoDeCatalogo(nombre = "video"): UploadField {
  const validate: UploadFieldValidation = (valor, opciones) => (laSeccionEstaOculta(opciones.blockData) ? true : upload(valor, opciones));
  return { ...campoVideo(nombre), validate, custom: { [SOLO_SI_LA_SECCION_SE_VE]: true } };
}

/**
 * El campo `seo` de una sección dueña de página (sección 8): su título, su descripción y la imagen que se ve al compartir la página.
 * La imagen es opcional: sin ella, la página usa la de los ajustes del sitio.
 */
export function campoSeo(): GroupField {
  return {
    name: "seo",
    type: "group",
    label: "Para buscadores y redes",
    fields: [
      campoTexto("titulo", "Título de la página", 60),
      campoTexto("descripcion", "Descripción de la página", 160),
      {
        ...campoImagen("imagen", false),
        label: "Imagen para compartir",
        admin: { description: "Opcional. Se ve cuando se comparte la página en redes. Mejor de 1200 por 630 píxeles. Formatos: JPG, PNG, WebP o AVIF." },
      },
    ],
  };
}

/**
 * Los ejemplos de «A medida» y de cada rubro (sección 14): el nombre del sitio, su captura, si es inventado, su aclaración y un
 * enlace al sitio de muestra cuando está publicado. Nacen como inventados: la aclaración, que va debajo de la captura, es lo que
 * impide que un sitio de muestra pase por el de un negocio real: quien carga un negocio real lo desmarca a propósito. Que un ejemplo inventado
 * lleve su aclaración lo pide la regla de publicación, no el bloque.
 */
export function campoEjemplos(minimo: number, maximo: number, dbName?: string): ArrayField {
  return listaDeAxs({
    ...(dbName ? { dbName } : {}),
    nombre: "ejemplos",
    etiqueta: "Ejemplos",
    singular: "Ejemplo",
    plural: "Ejemplos",
    minimo,
    maximo,
    descripcion: minimo === maximo ? `Son ${maximo}, en el orden en que se ven.` : `De ${minimo} a ${maximo}, en el orden en que se ven.`,
    campos: [
      campoTexto("nombre", "Nombre del sitio", 60),
      { ...campoFotoDeCatalogo("imagen"), label: "Captura" },
      {
        name: "inventado",
        type: "checkbox",
        label: "Es un sitio de muestra, con un negocio inventado",
        defaultValue: true,
        admin: { description: "Desmarcalo solo si es el sitio real de un negocio, con su permiso." },
      },
      campoTexto("aclaracion", "Aclaración", 120, {
        obligatorio: false,
        descripcion: "Va debajo de la captura. Es obligatoria si el sitio es inventado, por ejemplo «Sitio de muestra. Rocío Villalba es una persona inventada.».",
      }),
      {
        name: "enlace",
        type: "group",
        label: "Enlace al sitio",
        fields: [
          campoTexto("texto", "Texto del enlace", 30, { obligatorio: false, descripcion: "Si lo dejás vacío, el ejemplo no lleva enlace." }),
          { ...campoEnlace("url"), admin: { description: "Empieza con https://. Si lo dejás vacío, el ejemplo no lleva enlace." } },
        ],
      },
    ],
  });
}

/** Lo que guarda Payload de un enlace con texto y dirección (los dos opcionales). */
interface EnlaceGuardado {
  texto?: string | null;
  url?: string | null;
}

/** El enlace de la vidriera: nulo si falta el texto o la dirección. El panel los pide a la vez, pero un borrador puede tener uno solo. */
export function aEnlaceDeAxs(enlace: EnlaceGuardado | null | undefined): EnlaceDeAxs | null {
  return enlace?.texto && enlace.url ? { texto: enlace.texto, url: enlace.url } : null;
}

/** Los ejemplos guardados, con sus fotos poblados, en la forma del contrato. Una aclaración o un enlace sin completar son `null`. */
export function aEjemplos(
  filas: ReadonlyArray<{ nombre: string; imagen?: unknown; inventado?: boolean | null; aclaracion?: string | null; enlace?: EnlaceGuardado | null }> | null | undefined,
  contexto: ContextoDeArmado,
): Ejemplo[] {
  return (filas ?? []).map((fila) => ({
    nombre: fila.nombre,
    imagen: aMedioOSilueta(fila.imagen, contexto),
    inventado: fila.inventado !== false,
    aclaracion: fila.aclaracion || null,
    enlace: aEnlaceDeAxs(fila.enlace),
  }));
}

/** El `seo` de la página guardado, en la forma del contrato. La imagen para compartir es nula si falta o es de otro cliente. */
export function aSeo(seo: { titulo?: string | null; descripcion?: string | null; imagen?: unknown } | null | undefined, contexto: ContextoDeArmado): SeoDePagina {
  return { titulo: seo?.titulo ?? "", descripcion: seo?.descripcion ?? "", imagen: aMedioOpcional(seo?.imagen, contexto.clientaId) };
}

/**
 * El cierre de una página de la vidriera (D3 del cierre del sitio de Axs): el llamado del final de `/planes` o de `/a-medida`, con los
 * mismos campos y topes que la sección del cierre del inicio. Los cuatro son opcionales: con el título vacío la página no lo dibuja, así
 * que una vidriera cargada antes del campo termina como antes. Las direcciones de los botones las arma el sitio.
 */
export function campoCierreDePagina(destinoDelBoton: string): GroupField {
  return {
    name: "cierre",
    type: "group",
    label: "Cierre de la página",
    admin: { description: "El llamado del final de la página. Con el título vacío no se ve." },
    fields: [
      campoTexto("titulo", "Título", 80, { obligatorio: false }),
      campoTexto("texto", "Texto", 160, { obligatorio: false }),
      campoTexto("textoDelBoton", "Texto del botón", 30, { obligatorio: false, descripcion: destinoDelBoton }),
      campoTexto("textoDelSecundario", "Texto del enlace secundario", 40, { obligatorio: false, descripcion: "Lleva a la página de contacto." }),
    ],
  };
}

/** Un texto opcional guardado, recortado; nulo si falta o es solo espacios (la negativa de la migración también lo cuenta como vacío). */
export function textoOpcional(texto: string | null | undefined): string | null {
  const recortado = texto?.trim();
  return recortado ? recortado : null;
}

/**
 * El cierre de una página guardado, en la forma del contrato: nulo sin título (el de un bloque guardado antes del campo, o vaciado, o de
 * solo espacios). Lo que falta del resto sale vacío, y un texto de solo espacios también: el sitio no dibuja un botón sin su texto.
 */
export function aCierreDePagina(
  cierre: { titulo?: string | null; texto?: string | null; textoDelBoton?: string | null; textoDelSecundario?: string | null } | null | undefined,
): CierreDePaginaDeAxs | null {
  const titulo = textoOpcional(cierre?.titulo);
  if (cierre == null || titulo === null) return null;
  return {
    titulo,
    texto: textoOpcional(cierre.texto) ?? "",
    textoDelBoton: textoOpcional(cierre.textoDelBoton) ?? "",
    textoDelSecundario: textoOpcional(cierre.textoDelSecundario) ?? "",
  };
}
