import type { ReactNode } from "react";
import type { Ajustes, Seccion, SeccionDe, TipoDeSeccion, VarianteDe } from "@axs/cms-client";

export interface PropiedadesDeSeccion<S extends Seccion> {
  seccion: S;
  ajustes: Ajustes;
}

export type ComponenteDeSeccion<S extends Seccion> = (props: PropiedadesDeSeccion<S>) => ReactNode;

/**
 * Qué componente dibuja cada tipo de sección en cada variante. Un registro no tiene por qué tenerlos todos: el
 * del catálogo trae los compartidos y el de un sitio a medida suma sus exclusivas (`combinarRegistros`).
 */
export type Registro = {
  readonly [T in TipoDeSeccion]?: { readonly [V in VarianteDe<T>]?: ComponenteDeSeccion<SeccionDe<T>> };
};

/**
 * Junta registros en uno. Dos registros pueden aportar variantes distintas del mismo tipo; si dos registran el
 * mismo tipo y variante lanza un `Error`: quedaría a medias cuál gana.
 */
export function combinarRegistros(...registros: Registro[]): Registro {
  const junto: Record<string, Record<string, unknown>> = {};
  for (const registro of registros) {
    for (const [tipo, variantes] of Object.entries(registro)) {
      const acumuladas = (junto[tipo] ??= {});
      for (const [variante, componente] of Object.entries(variantes ?? {})) {
        if (Object.hasOwn(acumuladas, variante)) throw new Error(`Dos registros dibujan ${tipo}.${variante}`);
        acumuladas[variante] = componente;
      }
    }
  }
  return junto as Registro;
}
