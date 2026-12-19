import { z } from "zod";
import { CLAVES_DE_ESTILO, CLAVES_DE_MOLDE, CLAVES_DE_PALETA, ICONOS, REDES, TIPOS_DE_SECCION } from "./claves";

/**
 * Los esquemas que dependen del catálogo de claves: un enum por catálogo, las acciones y el botón.
 * Los esquemas de las secciones de catálogo viven en `contrato.ts`; los de las exclusivas de cada
 * molde, en `catalogo/<molde>/esquemas.ts`.
 */

export const TipoDeSeccionSchema = z.enum(TIPOS_DE_SECCION);
export const IconoSchema = z.enum(ICONOS);
export const ClavePaletaSchema = z.enum(CLAVES_DE_PALETA);
export const ClaveEstiloSchema = z.enum(CLAVES_DE_ESTILO);
export const ClaveMoldeSchema = z.enum(CLAVES_DE_MOLDE);
export const RedSchema = z.enum(REDES);

/**
 * Un precio en pesos: el monto, entero y positivo, o `null` si no se publica (el sitio dice «A consultar»), y si es un
 * precio «desde». Los textos los pone el sitio (`ajustes.textosDePrecios`), no el componente (D19).
 *
 * La promoción llega solo si está vigente: el CMS decide con la fecha y el sitio no calcula nada. `promocional` es el
 * monto de promoción (sin él no hay promoción) y `promocionHasta`, el último día en que vale, o `null` si no vence. El
 * día es de calendario, `AAAA-MM-DD`, y no un instante: el sitio lo escribe tal cual, sin convertirlo de zona (D41 del
 * molde de perfumerías).
 */
export const PrecioSchema = z.object({
  monto: z.number().int().positive().nullable(),
  desde: z.boolean(),
  promocional: z.number().int().positive().nullable(),
  promocionHasta: z.iso.date().nullable(),
});

export const MENSAJE_ENLACE_INVALIDO = "El enlace tiene que empezar con https://";

/**
 * Una dirección que termina en un `href` del sitio: solo `https://` y que el navegador pueda leer,
 * así un `javascript:...` no llega nunca al navegador.
 */
export const UrlHttpsSchema = z
  .string()
  .refine((valor) => valor.startsWith("https://") && URL.canParse(valor), { message: MENSAJE_ENLACE_INVALIDO });

export const AccionWhatsappSchema = z.object({ tipo: z.literal("whatsapp"), mensaje: z.string().nullable() });
export const AccionEnlaceSchema = z.object({ tipo: z.literal("enlace"), url: UrlHttpsSchema });
export const AccionSeccionSchema = z.object({ tipo: z.literal("seccion"), destino: TipoDeSeccionSchema });
export const AccionSchema = z.discriminatedUnion("tipo", [AccionWhatsappSchema, AccionEnlaceSchema, AccionSeccionSchema]);

export const BotonSchema = z.object({ texto: z.string(), accion: AccionSchema });

/** Un enlace libre del pie: la clienta suma sus redes y cualquier otro enlace (DP25). */
export const EnlaceSchema = z.object({ texto: z.string(), icono: IconoSchema, url: UrlHttpsSchema });
