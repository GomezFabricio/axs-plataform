import { z } from "zod";
import { MedioOSiluetaSchema, MedioSchema } from "../esquemas";
import { PrecioSchema } from "./esquemas";
import { ESTACIONES, FAMILIAS_OLFATIVAS, GENEROS, MAXIMO_DE_NOTAS_SIMPLES, MOMENTOS, claveDeComparacion } from "./productos";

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
  /**
   * La categoría que el cliente le pone a un producto de comercios («Remeras», «Calzado»), con la que filtra el catálogo (diseño del
   * molde de comercios, 5.2). Nula fuera de comercios y en un contenido armado antes de que existiera: por eso el valor por defecto.
   */
  categoria: z.string().nullable().default(null),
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
  /**
   * La dirección de su ficha (`#perfume/<ancla>`), la misma en la vitrina y en la pasarela (ronda 1 de la tarea 4). La calcula el CMS
   * con todos los perfumes del cliente (`anclasDeProductos`) y no cambia al reordenarlos ni al desactivar otro.
   */
  ancla: z.string().min(1),
});

/**
 * El ancla de un perfume en la página (`#perfume/<ancla>`): «<casa> <nombre>» sin tildes ni ñ, en minúscula y con un guion por cada
 * tramo de lo que no es letra ni número, sin guiones en los extremos (G4 del rediseño de los sitios). «Afnan» y «9pm» dan
 * `afnan-9pm`. No es `anclaDe`, que es para el tipo de una sección y no arma nada de un texto con espacios. Un nombre sin ninguna
 * letra ni número da la palabra de reserva: `perfume`, o la del molde (`vocabularioDeProducto(molde).reservaDelAncla`, `producto` en
 * comercios).
 */
export function anclaDeProducto(casa: string, nombre: string, reserva: string = "perfume"): string {
  const ancla = claveDeComparacion(`${casa} ${nombre}`)
    .replaceAll("ñ", "n")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return ancla === "" ? reserva : ancla;
}

/**
 * El ancla de cada perfume, por su id (DP9 del rediseño): la de «<casa> <nombre>», y a un perfume que repite una ya tomada (misma
 * casa y mismo nombre) se le suma `-<id>`. Quien se queda con la forma sin sufijo es el de id más bajo, no el primero de la lista:
 * la lista se recorre por id ascendente, así reordenar los perfumes en el panel no cambia ningún ancla y un enlace compartido sigue
 * abriendo el mismo perfume. Dos perfumes nunca comparten ancla, ni por el sufijo.
 *
 * Hay que pasarle **todos** los perfumes del cliente, activos o no: con una lista parcial un repetido recibiría otra ancla que en
 * otra sección. Por eso la calcula el CMS una vez por sitio y la manda en cada producto (`Producto.ancla`); ninguna sección la
 * calcula por su lado.
 */
export function anclasDeProductos(productos: ReadonlyArray<{ id: number; casa: string; nombre: string }>, reserva: string = "perfume"): ReadonlyMap<number, string> {
  const anclas = new Map<number, string>();
  const tomadas = new Set<string>();
  for (const { id, casa, nombre } of [...productos].sort((a, b) => a.id - b.id)) {
    let ancla = anclaDeProducto(casa, nombre, reserva);
    while (tomadas.has(ancla)) ancla = `${ancla}-${id}`;
    tomadas.add(ancla);
    anclas.set(id, ancla);
  }
  return anclas;
}
