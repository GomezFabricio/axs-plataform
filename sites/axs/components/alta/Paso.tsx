import type { ReactNode } from "react";

/**
 * Un paso del alta: un `fieldset` con su `legend`, que lleva adentro el título del paso. El título es el que recibe el foco al llegar
 * (`data-titulo-del-paso`, `tabIndex=-1`): el lector de pantalla lo anuncia y quien navega con teclado sigue desde ahí.
 */
export function Paso({ pregunta, ayuda, children }: { pregunta: string; ayuda?: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-1 p-0">
        <h2
          data-titulo-del-paso=""
          tabIndex={-1}
          className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(1.5rem,3.5vw,2rem)] font-semibold leading-tight tracking-tight text-[var(--texto)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--acento-texto)]"
        >
          {pregunta}
        </h2>
      </legend>
      {ayuda === undefined ? null : <p className="m-0 mb-5 mt-2 max-w-[60ch] text-base leading-relaxed text-[var(--texto-secundario)]">{ayuda}</p>}
      {children}
    </fieldset>
  );
}
