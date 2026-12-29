import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * Cuánto se avanzó: una línea fina por paso, llena hasta el actual, con el nombre de cada paso debajo (sin numeritos) y `aria-current` en
 * el que se contesta. Los nombres de los otros pasos se ven desde la tablet; en el celular alcanza con el actual.
 */
export function BarraDeAvance({ pasos, actual }: { pasos: readonly string[]; actual: number }) {
  return (
    <ol aria-label={TEXTOS_DEL_SITIO.alta.avance} className="m-0 mb-8 flex list-none gap-2 p-0">
      {pasos.map((nombre, indice) => (
        <li key={nombre} aria-current={indice === actual ? "step" : undefined} className="min-w-0 flex-1">
          <span aria-hidden="true" className={`block h-1 rounded-full ${indice <= actual ? "bg-[var(--acento)]" : "bg-[var(--borde)]"}`} />
          <span className={`mt-2 text-sm text-[var(--texto-secundario)] ${indice === actual ? "block whitespace-nowrap font-medium text-[var(--texto)]" : "hidden sm:block"}`}>{nombre}</span>
        </li>
      ))}
    </ol>
  );
}
