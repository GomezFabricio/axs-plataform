/** El largo máximo de un slug que se busca: uno más largo no es el de ningún cliente y no vale una consulta. */
const LARGO_MAXIMO_DEL_SLUG = 200;

/**
 * ¿Tiene forma de slug? Un texto sin caracteres de control (un NUL hace fallar a Postgres con un 500) y de largo
 * razonable. El slug del cliente es un texto libre del panel de Axs, así que no se le exige más forma que esa. Lo usan
 * las rutas que buscan un cliente por el slug que viene en la dirección.
 */
export function tieneFormaDeSlug(slug: string): boolean {
  return slug.length > 0 && slug.length <= LARGO_MAXIMO_DEL_SLUG && !Array.from(slug).some((caracter) => {
    const codigo = caracter.charCodeAt(0);
    return codigo < 0x20 || codigo === 0x7f;
  });
}
