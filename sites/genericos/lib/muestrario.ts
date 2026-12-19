import type { ClaveEstilo, ClavePaleta, ContenidoDeSitio, Seccion } from "@axs/cms-client";
import { contenidoDeRocio, seccionesDeMuestra, seccionesMaximas, seccionesMinimas, seccionesSinFotos } from "@axs/cms-client/fixtures";
import { MOLDES } from "@axs/cms-client/moldes";
import { PALETAS } from "@axs/secciones/paletas";

/**
 * El muestrario (plan, «Cómo se capturan los sitios genéricos»): una sección de un molde, en una variante, con una paleta, un
 * estilo de animación y uno de los cuatro contenidos de los fixtures, sin pedir nada al CMS. Es para las capturas de diseño:
 * solo existe con `MUESTRARIO=1` y en el host sin slug (`proxy.ts`).
 *
 *   /muestrario?tipo=<tipo>&variante=<variante>&paleta=<paleta>&contenido=<muestra|minimo|maximo|sinFotos>&estilo=<estilo>
 *
 * `tipo` y `variante` son obligatorios; sin `paleta`, `estilo` o `contenido` van la primera paleta y el primer estilo del
 * molde y la muestra. Hoy el único molde genérico es el de marca personal.
 */

export const CONTENIDOS_DEL_MUESTRARIO = {
  muestra: seccionesDeMuestra,
  minimo: seccionesMinimas,
  maximo: seccionesMaximas,
  sinFotos: seccionesSinFotos,
} as const;

const MOLDE = MOLDES.marcaPersonal;

/** Si la aplicación corre con el muestrario: `MUESTRARIO=1`, y ningún otro valor. */
export function hayMuestrario(): boolean {
  return process.env["MUESTRARIO"] === "1";
}

type Parametros = Readonly<Record<string, string | string[] | undefined>>;

/** Un parámetro de una sola vez, o `undefined` si falta; repetido no vale. */
function parametro(parametros: Parametros, nombre: string): string | null | undefined {
  const valor = parametros[nombre];
  if (valor === undefined) return undefined;
  return typeof valor === "string" ? valor : null;
}

function esUnaDe<T extends string>(opciones: readonly T[], valor: string): valor is T {
  return opciones.includes(valor as T);
}

/**
 * El sitio que dibuja el muestrario para estos parámetros: los ajustes del sitio de muestra con la paleta y el estilo pedidos, y
 * una sola sección, la del fixture pedido en la variante pedida. `null` si algún parámetro no es algo que el molde ofrece (un
 * tipo sin componente todavía, una variante de otro tipo, una paleta sin valores): el muestrario responde 404.
 */
export function sitioDelMuestrario(parametros: Parametros): ContenidoDeSitio | null {
  const tipo = parametro(parametros, "tipo");
  const variante = parametro(parametros, "variante");
  const paleta = parametro(parametros, "paleta") ?? MOLDE.paletas[0];
  const estilo = parametro(parametros, "estilo") ?? MOLDE.estilos[0];
  const contenido = parametro(parametros, "contenido") ?? "muestra";
  if (typeof tipo !== "string" || typeof variante !== "string" || paleta === null || estilo === null || contenido === null) return null;

  const variantes: readonly string[] | undefined = Object.hasOwn(MOLDE.tipos, tipo) ? MOLDE.tipos[tipo as keyof typeof MOLDE.tipos] : undefined;
  if (variantes === undefined || !variantes.includes(variante)) return null;
  if (paleta === undefined || !esUnaDe<ClavePaleta>(MOLDE.paletas, paleta) || !Object.hasOwn(PALETAS, paleta)) return null;
  if (estilo === undefined || !esUnaDe<ClaveEstilo>(MOLDE.estilos, estilo)) return null;
  if (!Object.hasOwn(CONTENIDOS_DEL_MUESTRARIO, contenido)) return null;

  const secciones = CONTENIDOS_DEL_MUESTRARIO[contenido as keyof typeof CONTENIDOS_DEL_MUESTRARIO];
  const seccion = { ...secciones[tipo as keyof typeof secciones], variante } as Seccion;
  return { slug: contenidoDeRocio.slug, ajustes: { ...contenidoDeRocio.ajustes, paleta, estiloDeAnimacion: estilo }, secciones: [seccion] };
}
