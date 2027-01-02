import { MOLDES, armarMolde, type ClaveEstilo, type ClavePaleta, type Molde, type TipoDeSeccion } from "@axs/cms-client";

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
  return conOtroMolde((original) => ({ estilos: original.estilos.filter((candidato) => candidato !== estilo) }), accion);
}

/**
 * Corre `accion` con el molde de Sabrina sin esa paleta (un molde de prueba que ofrece las demás) y lo deja como estaba.
 * El molde de Sabrina ofrece todas las paletas del catálogo (tarea 17): sin esto no existe una paleta que no tenga.
 */
export async function conLaPaletaFueraDelMolde<T>(paleta: ClavePaleta, accion: () => Promise<T> | T): Promise<T> {
  return conOtroMolde((original) => ({ paletas: original.paletas.filter((candidata) => candidata !== paleta) }), accion);
}

/**
 * Corre `accion` con el molde de Sabrina ofreciendo esas paletas, en ese orden (un molde de prueba), y lo deja como
 * estaba. Sirve para ver que el panel ofrece lo que dice el molde y no el catálogo entero.
 */
export async function conLasPaletasDelMolde<T>(paletas: readonly ClavePaleta[], accion: () => Promise<T> | T): Promise<T> {
  return conOtroMolde(() => ({ paletas }), accion);
}

/**
 * Corre `accion` con el molde de Sabrina sin esa variante de ese tipo (un molde de prueba que ofrece las demás) y lo
 * deja como estaba. El molde de Sabrina ofrece las dos variantes de las preguntas (tarea 17).
 */
export async function conLaVarianteFueraDelMolde<T>(tipo: TipoDeSeccion, variante: string, accion: () => Promise<T> | T): Promise<T> {
  return conOtroMolde((original) => {
    const variantes = (original.tipos as Record<string, readonly string[]>)[tipo] ?? [];
    return { tipos: { ...original.tipos, [tipo]: variantes.filter((candidata) => candidata !== variante) } as Molde["tipos"] };
  }, accion);
}

/** Pone en `MOLDES` el molde de Sabrina con `cambio` (validado con `armarMolde`) mientras corre `accion`, y lo restaura. */
async function conOtroMolde<T>(cambio: (original: Molde) => Partial<Molde>, accion: () => Promise<T> | T): Promise<T> {
  const moldes = MOLDES as Record<string, Molde>;
  const original = moldes["sabrina"]!;
  moldes["sabrina"] = armarMolde({ ...original, ...cambio(original) });
  try {
    return await accion();
  } finally {
    moldes["sabrina"] = original;
  }
}
