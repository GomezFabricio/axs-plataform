import type { ReactNode } from "react";
import type { Ajustes, Seccion } from "@axs/cms-client";
import type { ComponenteDeSeccion, Registro } from "./registro";

/**
 * Dibuja las secciones que recibe, en el orden en que las recibe: el contrato solo manda las visibles, así que lo
 * que no llega no se dibuja (ni su ancla). Cada componente pone el `id` de su sección (`anclaDe`). Un tipo o una
 * variante sin componente es un defecto del registro, no contenido de la clienta: lanza.
 */
export function Renderizador({ secciones, ajustes, registro }: { secciones: readonly Seccion[]; ajustes: Ajustes; registro: Registro }): ReactNode {
  return secciones.map((seccion) => {
    const variantes = registro[seccion.tipo] as Record<string, ComponenteDeSeccion<Seccion> | undefined> | undefined;
    const Componente = variantes?.[seccion.variante];
    if (!Componente) throw new Error(`Sin componente para ${seccion.tipo}.${seccion.variante}`);
    return <Componente key={seccion.id} seccion={seccion} ajustes={ajustes} />;
  });
}
