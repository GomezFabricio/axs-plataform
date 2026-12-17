import { MOLDES, type TipoDeSeccion } from "@axs/cms-client";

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
