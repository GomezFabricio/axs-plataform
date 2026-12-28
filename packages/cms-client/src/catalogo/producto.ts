import { z } from "zod";
import { MedioOSiluetaSchema, MedioSchema } from "../esquemas";
import { PrecioSchema } from "./esquemas";
import { ESTACIONES, FAMILIAS_OLFATIVAS, GENEROS, MAXIMO_DE_NOTAS_SIMPLES, MOMENTOS } from "./productos";

/*
 * El producto armado para el sitio. Vive en su propio módulo, y no en `contrato.ts`, porque lo usan el contrato y las secciones
 * exclusivas de los moldes (los perfumes de un combo): `contrato.ts` importa los esquemas de las exclusivas, y un esquema que
 * las importara de vuelta formaría un ciclo. `contrato.ts` lo vuelve a exportar: nadie cambia su importación.
 */

/** Una clave de una lista cerrada con la etiqueta que lee el visitante: el componente no la escribe. */
function claveConEtiqueta<const T extends readonly [string, ...string[]]>(claves: T) {
  return z.object({ clave: z.enum(claves), etiqueta: z.string() });
}

/**
 * Un producto armado para el sitio. Su foto es nula solo en la vista previa (silueta), como toda foto de catálogo.
 *
 * Las claves de decants llegan siempre (nulas o vacías), así el sitio no pregunta si existen (sección 11 del diseño del sitio de
 * decants). El género y la familia son nulos solo en los productos de un molde que los declara opcionales: el CMS lo hace cumplir
 * con dos reglas (al guardar un producto y al guardar el molde de un sitio), pero el contrato no lo garantiza, así que el tipo lo
 * contempla y todo lo que los dibuja tiene que aceptarlo.
 * - `imagenIlustrativa`: la foto 1 es una foto marcada «ilustrativa» (generada con IA o de un tercero).
 * - `imagenDePrueba`: el decant junto a la botella de la que sale. Nunca silueta: sin foto de prueba real, no hay prueba, y una
 *   foto marcada o de otro cliente no llega aunque se haya guardado saltando las reglas.
 * - `imagenDelDecant`: el decant solo o junto al frasco (DP5 del rediseño de los sitios). Es una foto de producto como la foto 1: puede
 *   ser ilustrativa (`imagenDelDecantIlustrativa`) y llega igual. Nula si falta o es de otro cliente, y nunca silueta, tampoco en la
 *   vista previa.
 */
export const ProductoSchema = z.object({
  id: z.number().int().positive(),
  nombre: z.string(),
  casa: z.string(),
  descripcion: z.string().nullable(),
  genero: claveConEtiqueta(GENEROS).nullable(),
  familia: claveConEtiqueta(FAMILIAS_OLFATIVAS).nullable(),
  notasSimples: z.array(z.string()).max(MAXIMO_DE_NOTAS_SIMPLES),
  notas: z.object({ salida: z.string().nullable(), corazon: z.string().nullable(), fondo: z.string().nullable() }),
  paraCuando: z.object({
    momentos: z.array(claveConEtiqueta(MOMENTOS)),
    estaciones: z.array(claveConEtiqueta(ESTACIONES)),
    frase: z.string().nullable(),
  }),
  presentaciones: z.array(z.object({ etiqueta: z.string(), precio: PrecioSchema })).min(1).max(6),
  numeroDeBotella: z.string().nullable(),
  imagen: MedioOSiluetaSchema,
  imagenIlustrativa: z.boolean(),
  imagenDePrueba: MedioSchema.nullable(),
  imagenDelDecant: MedioSchema.nullable(),
  imagenDelDecantIlustrativa: z.boolean(),
});
