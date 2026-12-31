import type { Block, Field } from "payload";
import {
  CLAVES_DE_MOLDE_GENERICO,
  ETIQUETAS_DE_PALETA,
  MAXIMO_DE_EJEMPLOS_DE_UN_RUBRO,
  MAXIMO_DE_LO_QUE_TRAE_UN_RUBRO,
  MAXIMO_DE_MUESTRAS_DE_UN_RUBRO,
  MAXIMO_DE_RUBROS,
  MINIMO_DE_EJEMPLOS_DE_UN_RUBRO,
  MINIMO_DE_LO_QUE_TRAE_UN_RUBRO,
  MINIMO_DE_MUESTRAS_DE_UN_RUBRO,
  MOLDES,
  esMoldeGenerico,
  type ClavePaleta,
  type SeccionDeAxsRubros,
} from "@axs/cms-client";
import type { ArrayFieldValidation } from "payload/shared";
import type { AxsRubros } from "../../../payload-types";
import { aMedioOSilueta, type ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoFotoDeCatalogo, campoTexto } from "../comunes";
import { aEjemplos, aSeo, campoEjemplos, campoSeo, listaDeAxs } from "./comunes";

/** Cómo se llama cada rubro en el panel: el nombre del molde genérico. */
const ETIQUETAS_DE_RUBRO = { marcaPersonal: "Marca personal", perfumes: "Perfumería", comercios: "Comercio" } as const satisfies Record<(typeof CLAVES_DE_MOLDE_GENERICO)[number], string>;

/** Las paletas que ofrece algún molde genérico, sin repetir y en el orden de los moldes: lo que puede elegir una muestra. */
const PALETAS_DE_LOS_RUBROS: readonly ClavePaleta[] = [...new Set(CLAVES_DE_MOLDE_GENERICO.flatMap((molde) => MOLDES[molde].paletas))];

const EN_LISTA = new Intl.ListFormat("es", { style: "long", type: "conjunction" });

/**
 * Lo que está mal en las paletas de las muestras de un rubro (D63): cada una tiene que ser del molde de ese rubro y ninguna se repite.
 * Devuelve el mensaje, o `null` si están bien. Un rubro sin elegir no se juzga: lo pide su propio campo. Solo juzga las paletas que
 * ofrece algún rubro (`PALETAS_DE_LOS_RUBROS`): una que ningún rubro ofrece, o que no existe, ya la rechaza el `select` de su muestra, y acá
 * no se diría dos veces ni se contaría como repetida. Lo usan el `validate` de la lista (al publicar) y la regla de cada guardado (`reglas/axs.ts`, D79), con el mismo mensaje.
 */
export function incumplimientoDeLasMuestras(rubro: unknown, paletas: readonly unknown[]): string | null {
  const delCatalogo = paletas.filter((paleta): paleta is ClavePaleta => PALETAS_DE_LOS_RUBROS.includes(paleta as ClavePaleta));
  if (esMoldeGenerico(rubro)) {
    const delRubro = MOLDES[rubro].paletas;
    const ajena = delCatalogo.find((paleta) => !delRubro.includes(paleta));
    if (ajena !== undefined) return `La paleta «${ETIQUETAS_DE_PALETA[ajena]}» no es de este rubro. Las de este rubro son ${EN_LISTA.format(delRubro.map((paleta) => ETIQUETAS_DE_PALETA[paleta]))}.`;
  }
  if (new Set(delCatalogo).size !== delCatalogo.length) return "Cada paleta va una sola vez en las muestras de un rubro.";
  return null;
}

/**
 * Las muestras de un rubro (D63): la lista guardada es la de un rubro, así que el rubro es el dato hermano (`siblingData`). Payload la corre
 * al publicar, con el resto de lo que valida; en un borrador, la misma comprobación la hace la regla de cada guardado.
 */
export const validarLasMuestras: ArrayFieldValidation = (valor, { siblingData }) => {
  if (!Array.isArray(valor)) return true;
  const paletas = valor.map((fila) => (typeof fila === "object" && fila !== null ? (fila as { paleta?: unknown }).paleta : undefined));
  return incumplimientoDeLasMuestras((siblingData as { rubro?: unknown }).rubro, paletas) ?? true;
};

const CAMPOS_DE_UNA_MUESTRA: Field[] = [
  {
    name: "paleta",
    type: "select",
    label: "Paleta",
    required: true,
    options: PALETAS_DE_LOS_RUBROS.map((paleta) => ({ label: ETIQUETAS_DE_PALETA[paleta], value: paleta })),
    admin: { description: "Una de las paletas del rubro, sin repetir. La primera es la que se ve al entrar." },
  },
  { ...campoFotoDeCatalogo("imagen"), label: "Captura de escritorio", admin: { description: "Del sitio de muestra con esta paleta. Se ve desde 768 px de ancho. Formatos: JPG, PNG, WebP o AVIF." } },
  { ...campoFotoDeCatalogo("imagenCelular"), label: "Captura de celular", admin: { description: "Del mismo sitio. Se ve hasta 767 px de ancho. Formatos: JPG, PNG, WebP o AVIF." } },
];

/**
 * Los rubros (sección 8.2 del diseño del sitio de Axs): uno por molde genérico, con su resumen en el inicio y su página. Cada rubro
 * muestra capturas de un sitio de muestra en varias paletas (el muestrario, D63), lo que trae, y ejemplos. Los lugares que dice cada
 * texto no se escriben acá: salen del parámetro de lugares de su molde (sección 11), y el texto los pide con `{lugares}`. Las listas y
 * las fotos se piden solo si la sección se ve (D64). Las muestras y los ejemplos llevan `dbName`: con el nombre de toda la ruta, las claves
 * foráneas de sus fotos (`..._imagen_celular_id_medios_id_fk`) pasan de los 63 caracteres de Postgres, que los corta en silencio.
 */
export const BLOQUE_AXS_RUBROS: Block = bloqueDe("axsRubros", [
  campoTexto("titulo", "Título", 60),
  campoTexto("texto", "Texto", 200),
  campoTexto("etiquetaDelMenu", "Texto del menú", 20, { descripcion: "Lo que dice el menú de la cabecera para llegar a los rubros." }),
  campoTexto("textoDeLasPaletas", "Nombre del grupo de paletas", 20, { descripcion: "Titula los botones con los que se elige la paleta de la captura, por ejemplo «Paletas»." }),
  listaDeAxs({
    nombre: "rubros",
    etiqueta: "Rubros",
    singular: "Rubro",
    plural: "Rubros",
    minimo: 1,
    maximo: MAXIMO_DE_RUBROS,
    descripcion: "Uno por rubro, en el orden en que se ven. Un rubro que no está acá no tiene página.",
    campos: [
      {
        name: "rubro",
        type: "select",
        label: "Rubro",
        required: true,
        options: CLAVES_DE_MOLDE_GENERICO.map((clave) => ({ label: ETIQUETAS_DE_RUBRO[clave], value: clave })),
      },
      {
        // Otro rubro de la misma sección dentro de cuya página se muestra este (diseño del molde de comercios, 5.7). Que sea de la sección,
        // que no sea el mismo y que no sea un caso de un caso lo juzga la regla de cada guardado (`reglas/axs.ts`).
        name: "esUnCasoDe",
        type: "select",
        label: "Es un caso de",
        options: CLAVES_DE_MOLDE_GENERICO.map((clave) => ({ label: ETIQUETAS_DE_RUBRO[clave], value: clave })),
        admin: { description: "Si es un caso de otro rubro, se muestra dentro de su página y no en el inicio. Vacío, es un rubro más." },
      },
      campoTexto("nombre", "Nombre", 40),
      campoTexto("frase", "Frase", 140),
      listaDeAxs({
        nombre: "muestras",
        etiqueta: "Muestras",
        singular: "Muestra",
        plural: "Muestras",
        minimo: MINIMO_DE_MUESTRAS_DE_UN_RUBRO,
        maximo: MAXIMO_DE_MUESTRAS_DE_UN_RUBRO,
        descripcion: `De ${MINIMO_DE_MUESTRAS_DE_UN_RUBRO} a ${MAXIMO_DE_MUESTRAS_DE_UN_RUBRO}. La persona elige la paleta con botones. Solo de sitios de muestra.`,
        campos: CAMPOS_DE_UNA_MUESTRA,
        validarMas: validarLasMuestras,
        dbName: "sitios_axs_rubros_muestras",
      }),
      campoTexto("textoDeLugares", "Texto de los lugares", 80, { descripcion: "Usá {lugares} donde va la cantidad de secciones del plan, por ejemplo «Hasta {lugares} secciones a la vez.»." }),
      listaDeAxs({
        nombre: "loQueTrae",
        etiqueta: "Lo que trae",
        singular: "Cosa",
        plural: "Cosas",
        minimo: MINIMO_DE_LO_QUE_TRAE_UN_RUBRO,
        maximo: MAXIMO_DE_LO_QUE_TRAE_UN_RUBRO,
        descripcion: `De ${MINIMO_DE_LO_QUE_TRAE_UN_RUBRO} a ${MAXIMO_DE_LO_QUE_TRAE_UN_RUBRO}, en el orden en que se ven.`,
        campos: [campoTexto("texto", "Texto", 80)],
      }),
      campoEjemplos(MINIMO_DE_EJEMPLOS_DE_UN_RUBRO, MAXIMO_DE_EJEMPLOS_DE_UN_RUBRO, "sitios_axs_rubros_ejemplos"),
      campoTexto("textoDelBoton", "Texto del botón", 30, { descripcion: "Lleva al alta con el plan genérico y este rubro." }),
      campoTexto("textoDelBotonAMedida", "Texto del botón del a medida", 40, { descripcion: "Lleva al alta con el plan a medida." }),
      campoTexto("textoDelEnlace", "Texto del enlace del resumen", 30, { descripcion: "El enlace del resumen del inicio a la página de este rubro." }),
      campoSeo(),
    ],
  }),
]);

/**
 * Los rubros guardados, en la forma del contrato. `lugares` no se guarda: lo pone el armado con el parámetro de cada molde
 * (`contexto.lugaresPorMolde`, sección 11). Sin ese dato lanza: es un error de quien arma, no del contenido.
 */
export function aContratoAxsRubros(bloque: AxsRubros, contexto: ContextoDeArmado): SeccionDeAxsRubros {
  const lugaresPorMolde = contexto.lugaresPorMolde;
  if (lugaresPorMolde === undefined) throw new Error("Falta el parámetro de lugares por molde para armar la sección «axsRubros»: quien arma el contenido tiene que traerlo.");
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "axsRubros",
    variante: bloque.variante,
    titulo: bloque.titulo,
    texto: bloque.texto,
    etiquetaDelMenu: bloque.etiquetaDelMenu,
    textoDeLasPaletas: bloque.textoDeLasPaletas,
    rubros: (bloque.rubros ?? []).map((rubro) => ({
      rubro: rubro.rubro,
      esUnCasoDe: rubro.esUnCasoDe ?? null,
      nombre: rubro.nombre,
      frase: rubro.frase,
      muestras: (rubro.muestras ?? []).map((muestra) => ({
        paleta: muestra.paleta,
        imagen: aMedioOSilueta(muestra.imagen, contexto),
        imagenCelular: aMedioOSilueta(muestra.imagenCelular, contexto),
      })),
      lugares: lugaresPorMolde[rubro.rubro],
      textoDeLugares: rubro.textoDeLugares,
      loQueTrae: (rubro.loQueTrae ?? []).map((cosa) => cosa.texto),
      ejemplos: aEjemplos(rubro.ejemplos, contexto),
      textoDelBoton: rubro.textoDelBoton,
      textoDelBotonAMedida: rubro.textoDelBotonAMedida,
      textoDelEnlace: rubro.textoDelEnlace,
      seo: aSeo(rubro.seo, contexto),
    })),
  };
}
