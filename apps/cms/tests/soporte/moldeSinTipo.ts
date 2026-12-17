import { MOLDES, armarMolde, type ClaveEstilo, type TipoDeSeccion } from "@axs/cms-client";

/**
 * Corre `accion` con el molde de Sabrina sin ese tipo de sección y lo deja como estaba, aunque la
 * acción falle. Hoy hay un solo molde y todos los bloques son suyos: sin esto no existe una sección
 * que el molde no tenga. Solo para tests, y de a uno por archivo (el molde es un objeto compartido).
 */
export async function conElTipoFueraDelMolde<T>(tipo: TipoDeSeccion, accion: () => Promise<T> | T): Promise<T> {
  const tipos = MOLDES.sabrina.tipos as Record<string, readonly string[]>;
  const original = tipos[tipo];
  delete tipos[tipo];
  try {
    return await accion();
  } finally {
    if (original) tipos[tipo] = original;
  }
}

/**
 * Corre `accion` con el molde de Sabrina sin ese estilo de animación (un molde de prueba armado con `armarMolde`
 * que ofrece los demás) y lo deja como estaba, aunque la acción falle. El molde de Sabrina ofrece todos los
 * estilos: sin esto no existe un estilo que el molde no tenga. Solo para tests, y de a uno por archivo.
 */
export async function conElEstiloFueraDelMolde<T>(estilo: ClaveEstilo, accion: () => Promise<T> | T): Promise<T> {
  const moldes = MOLDES as Record<string, (typeof MOLDES)["sabrina"]>;
  const original = moldes["sabrina"]!;
  moldes["sabrina"] = armarMolde({ ...original, estilos: original.estilos.filter((candidato) => candidato !== estilo) });
  try {
    return await accion();
  } finally {
    moldes["sabrina"] = original;
  }
}
