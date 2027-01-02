/**
 * `cms:seed` reinicia el sitio de Sabrina: lo vuelve a publicar con el contenido de referencia, encima de lo que tenga
 * (`seed/sabrina.ts`). Corrido por error contra producción, pisaría lo publicado de verdad, y antes de migrar la tarea 19
 * haría que la negativa de `quitar_sitio_sabrina` dejara pasar la migración. Por eso, con `NODE_ENV=production`, no corre
 * salvo que se lo pida con `--forzar`. Se decide antes de conectarse a la base: negarse no cambia nada.
 */

/** La opción que lo deja correr en producción. Va después de un `--` (ver la cabecera de `scripts/adoptar.ts`). */
export const OPCION_PARA_FORZAR = "--forzar";

export const MENSAJE_EN_PRODUCCION =
  `cms:seed no corre con NODE_ENV=production: vuelve a publicar el sitio de Sabrina con el contenido de referencia, encima del real. ` +
  `No se cambió nada. Si es lo que querés, volvé a correrlo con -- ${OPCION_PARA_FORZAR}: pnpm --filter @axs/cms cms:seed -- ${OPCION_PARA_FORZAR}`;

/** Por qué no corre, o `null` si corre: fuera de producción siempre, y en producción solo con `--forzar`. */
export function motivoParaNoSembrar(entorno: string | undefined, argumentos: readonly string[]): string | null {
  if (entorno !== "production") return null;
  return argumentos.includes(OPCION_PARA_FORZAR) ? null : MENSAJE_EN_PRODUCCION;
}
