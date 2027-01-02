import type { Ajustes, ClaveEstilo, ClavePaleta, ContenidoDeSitio, Seccion } from "@axs/cms-client";
import {
  contenidoDeAcosta,
  contenidoDeCostanera,
  contenidoDeRocio,
  seccionesDeMuestra,
  seccionesDeMuestraDeComercios,
  seccionesDeMuestraDePerfumes,
  seccionesMaximas,
  seccionesMaximasDeComercios,
  seccionesMaximasDePerfumes,
  seccionesMinimas,
  seccionesMinimasDeComercios,
  seccionesMinimasDePerfumes,
  seccionesSinFotos,
  seccionesSinFotosDeComercios,
  seccionesSinFotosDePerfumes,
} from "@axs/cms-client/fixtures";
import { MOLDES, esMoldeGenerico, type ClaveMoldeGenerico } from "@axs/cms-client/moldes";
import { PALETAS } from "@axs/secciones/paletas";

/**
 * El muestrario (plan, «Cómo se capturan los sitios genéricos»): una sección de un molde genérico, en una variante, con una
 * paleta, un estilo de animación y uno de los cuatro contenidos de los fixtures de ese molde, sin pedir nada al CMS. Es para las
 * capturas de diseño: solo existe con `MUESTRARIO=1` y en el host sin slug (`proxy.ts`).
 *
 *   /muestrario?molde=<molde>&tipo=<tipo>&variante=<variante>&paleta=<paleta>&contenido=<muestra|minimo|maximo|sinFotos>&estilo=<estilo>&tipografia=alternativa
 *
 * `tipo` y `variante` son obligatorios; sin `molde` va el de marca personal (así las líneas de captura del proyecto 4 siguen
 * valiendo) y sin `paleta`, `estilo` o `contenido`, la primera paleta y el primer estilo del molde y la muestra. Un molde que no
 * es genérico da 404 (D43 del molde de perfumerías).
 */

/** Los cuatro contenidos de los fixtures de un molde. */
type ContenidosDeUnMolde = Readonly<Record<"muestra" | "minimo" | "maximo" | "sinFotos", Readonly<Partial<Record<string, Seccion>>>>>;

/**
 * Lo que dibuja el muestrario de cada molde genérico: sus fixtures y los ajustes de su sitio de muestra (con su nombre, su pie y
 * su WhatsApp), cada uno con la voz de su rubro. Un molde genérico nuevo sin su entrada no compila.
 */
export const MUESTRARIO_POR_MOLDE: Readonly<Record<ClaveMoldeGenerico, { contenidos: ContenidosDeUnMolde; ajustes: Ajustes; slug: string }>> = {
  marcaPersonal: {
    contenidos: { muestra: seccionesDeMuestra, minimo: seccionesMinimas, maximo: seccionesMaximas, sinFotos: seccionesSinFotos },
    ajustes: contenidoDeRocio.ajustes,
    slug: contenidoDeRocio.slug,
  },
  perfumes: {
    contenidos: {
      muestra: seccionesDeMuestraDePerfumes,
      minimo: seccionesMinimasDePerfumes,
      maximo: seccionesMaximasDePerfumes,
      sinFotos: seccionesSinFotosDePerfumes,
    },
    ajustes: contenidoDeAcosta.ajustes,
    slug: contenidoDeAcosta.slug,
  },
  comercios: {
    contenidos: {
      muestra: seccionesDeMuestraDeComercios,
      minimo: seccionesMinimasDeComercios,
      maximo: seccionesMaximasDeComercios,
      sinFotos: seccionesSinFotosDeComercios,
    },
    ajustes: contenidoDeCostanera.ajustes,
    slug: contenidoDeCostanera.slug,
  },
};

const MOLDE_POR_OMISION: ClaveMoldeGenerico = "marcaPersonal";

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
 * El sitio que dibuja el muestrario para estos parámetros: los ajustes del sitio de muestra del molde con la paleta y el estilo
 * pedidos, y una sola sección, la del fixture pedido en la variante pedida. `null` si algún parámetro no es algo que el molde
 * ofrece (un molde que no es genérico, un tipo sin componente todavía, una variante de otro tipo, una paleta de otro molde o sin
 * valores): el muestrario responde 404. `ajustes.molde` dice el molde, del que la página saca la tipografía.
 */
export function sitioDelMuestrario(parametros: Parametros): ContenidoDeSitio | null {
  // Repetido (`null`) no vale: no cae en el molde por omisión.
  const pedido = parametro(parametros, "molde");
  const clave = pedido === undefined ? MOLDE_POR_OMISION : pedido;
  if (!esMoldeGenerico(clave)) return null;
  const molde = MOLDES[clave];
  const { contenidos, ajustes, slug } = MUESTRARIO_POR_MOLDE[clave];
  const tipo = parametro(parametros, "tipo");
  const variante = parametro(parametros, "variante");
  const paleta = parametro(parametros, "paleta") ?? molde.paletas[0];
  const estilo = parametro(parametros, "estilo") ?? molde.estilos[0];
  const contenido = parametro(parametros, "contenido") ?? "muestra";
  if (typeof tipo !== "string" || typeof variante !== "string" || paleta === null || estilo === null || contenido === null) return null;

  const variantes: readonly string[] | undefined = Object.hasOwn(molde.tipos, tipo) ? molde.tipos[tipo as keyof typeof molde.tipos] : undefined;
  if (variantes === undefined || !variantes.includes(variante)) return null;
  if (paleta === undefined || !esUnaDe<ClavePaleta>(molde.paletas, paleta) || !Object.hasOwn(PALETAS, paleta)) return null;
  if (estilo === undefined || !esUnaDe<ClaveEstilo>(molde.estilos, estilo)) return null;
  if (!Object.hasOwn(contenidos, contenido)) return null;

  const deEseContenido = contenidos[contenido as keyof ContenidosDeUnMolde];
  const elegida = Object.hasOwn(deEseContenido, tipo) ? deEseContenido[tipo] : undefined;
  if (elegida === undefined) return null;
  const seccion = { ...elegida, variante } as Seccion;
  return { slug, ajustes: { ...ajustes, molde: clave, paleta, estiloDeAnimacion: estilo }, secciones: [seccion] };
}

/**
 * Qué tipografía dibuja el muestrario: la del molde, o con `tipografia=alternativa` la pareja que se propone para comparar
 * (`lib/tipografiaAlternativa.ts`, D83). `null` si el valor no es ese, viene repetido o el molde no tiene alternativa: el
 * muestrario responde 404, como con cualquier otro parámetro que el molde no ofrece.
 */
export function tipografiaDelMuestrario(parametros: Parametros, molde: ClaveMoldeGenerico, conAlternativa: readonly ClaveMoldeGenerico[]): "delMolde" | "alternativa" | null {
  const pedida = parametro(parametros, "tipografia");
  if (pedida === undefined) return "delMolde";
  return pedida === "alternativa" && conAlternativa.includes(molde) ? "alternativa" : null;
}
