import { idDeRelacion } from "../permisos/persona";

/**
 * Los datos de un producto que solo tiene un perfume (diseño del molde de comercios, 5.2): en un sitio de comercios no se cargan. El
 * número de botella ya no lo ofrece el panel en ningún molde, pero un pedido lo puede traer.
 */
export const CAMPOS_DE_PERFUME = ["notasSimples", "notas", "paraCuando", "imagenDelDecant", "imagenDePrueba", "numeroDeBotella", "genero", "familia"] as const;

export type CampoDePerfume = (typeof CAMPOS_DE_PERFUME)[number];

/** Los que apuntan a una foto: se comparan por el id, venga la relación como número o poblada. */
const DE_FOTO: ReadonlySet<CampoDePerfume> = new Set(["imagenDelDecant", "imagenDePrueba"]);

/**
 * Un valor en una forma que se puede comparar: vacío (`undefined`, `null`, `""`, `[]` o un grupo cuyos valores son todos vacíos) es
 * `null`; de cada fila de una lista y de cada grupo se saca el `id` (lo arma Payload, no lo carga nadie) y las claves se ordenan.
 */
function normalizado(valor: unknown): unknown {
  if (valor === undefined || valor === null || valor === "") return null;
  if (Array.isArray(valor)) return valor.length === 0 ? null : valor.map(normalizado);
  if (typeof valor === "object") {
    const entradas = Object.entries(valor as Record<string, unknown>)
      .filter(([clave]) => clave !== "id")
      .map(([clave, dentro]) => [clave, normalizado(dentro)] as const)
      .filter(([, dentro]) => dentro !== null)
      .sort(([a], [b]) => a.localeCompare(b));
    return entradas.length === 0 ? null : Object.fromEntries(entradas);
  }
  return valor;
}

function delCampo(campo: CampoDePerfume, valor: unknown): unknown {
  if (DE_FOTO.has(campo)) return idDeRelacion(valor) ?? normalizado(valor);
  return normalizado(valor);
}

/**
 * Los datos de perfume del producto que traen un valor no vacío distinto del guardado, en el orden de `CAMPOS_DE_PERFUME`. Vaciar uno
 * no cuenta, ni mandar otra vez lo que ya estaba (un producto que vino de perfumes conserva lo suyo y se puede volver a mandar igual).
 * Sin guardado (al crear), todo lo no vacío es nuevo.
 */
export function datosDePerfumeNuevos(producto: Record<string, unknown>, guardado: Record<string, unknown> | undefined): string[] {
  return CAMPOS_DE_PERFUME.filter((campo) => {
    const nuevo = delCampo(campo, producto[campo]);
    if (nuevo === null) return false;
    return JSON.stringify(nuevo) !== JSON.stringify(delCampo(campo, guardado?.[campo]));
  });
}
