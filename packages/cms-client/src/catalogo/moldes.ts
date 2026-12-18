import { CLAVES_DE_MOLDE, VARIANTES, esVarianteDe, type ClaveEstilo, type ClaveMolde, type ClavePaleta, type TipoDeSeccion, type VarianteDe } from "./claves";
import { MOLDE_SABRINA } from "./sabrina/molde";

export { CLAVES_DE_MOLDE, type ClaveMolde } from "./claves";

/**
 * Lo que puede usar un sitio construido sobre un molde. La lista vive en el código y las
 * elecciones en la base, igual que el catálogo de permisos.
 */
export interface Molde {
  clave: ClaveMolde;
  tipos: { readonly [T in TipoDeSeccion]?: readonly VarianteDe<T>[] };
  paletas: readonly ClavePaleta[];
  estilos: readonly ClaveEstilo[];
  /** Tipos que no se quitan ni se ocultan. */
  obligatorias: readonly TipoDeSeccion[];
  /** Tipos que, si están, van primeros, en este orden. */
  alPrincipio: readonly TipoDeSeccion[];
  /** Secciones que tiene que mostrar un sitio, contando las obligatorias. */
  minimoDeVisibles: number;
}

/** Valida un molde y lo devuelve. Un molde mal armado es un error del código: lanza al cargarse. */
export function armarMolde(molde: Molde): Molde {
  const fallo = (motivo: string): never => {
    throw new Error(`Molde «${molde.clave}»: ${motivo}`);
  };
  const tipos = Object.keys(molde.tipos);
  for (const tipo of tipos) {
    if (!Object.hasOwn(VARIANTES, tipo)) fallo(`el tipo «${tipo}» no está en el catálogo.`);
    const variantes = (molde.tipos as Record<string, readonly string[] | undefined>)[tipo] ?? [];
    if (variantes.length === 0) fallo(`el tipo «${tipo}» no tiene variantes.`);
    for (const variante of variantes) {
      if (!esVarianteDe(tipo as TipoDeSeccion, variante)) fallo(`la variante «${variante}» de «${tipo}» no está en el catálogo.`);
    }
  }
  molde.obligatorias.forEach((tipo, i) => {
    if (!tipos.includes(tipo)) fallo(`la obligatoria «${tipo}» no está entre los tipos del molde.`);
    if (molde.obligatorias.indexOf(tipo) !== i) fallo(`la obligatoria «${tipo}» está repetida.`);
  });
  molde.alPrincipio.forEach((tipo, i) => {
    if (!tipos.includes(tipo)) fallo(`el tipo de alPrincipio «${tipo}» no está entre los tipos del molde.`);
    if (molde.alPrincipio.indexOf(tipo) !== i) fallo(`el tipo de alPrincipio «${tipo}» está repetido.`);
  });
  if (molde.minimoDeVisibles < molde.obligatorias.length) {
    fallo(
      `el mínimo de visibles (${molde.minimoDeVisibles}) es menor que la cantidad de obligatorias (${molde.obligatorias.length}).`,
    );
  }
  if (molde.minimoDeVisibles > tipos.length) {
    fallo(`el mínimo de visibles (${molde.minimoDeVisibles}) es mayor que la cantidad de tipos (${tipos.length}).`);
  }
  if (molde.paletas.length === 0) fallo("necesita al menos una paleta.");
  if (molde.estilos.length === 0) fallo("necesita al menos un estilo de animación.");
  return molde;
}

export const MOLDES: Readonly<Record<ClaveMolde, Molde>> = {
  sabrina: armarMolde(MOLDE_SABRINA),
};
