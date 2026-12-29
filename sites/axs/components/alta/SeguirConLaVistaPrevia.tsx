import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * El aviso de arriba de `/alta` cuando la cookie `axs_alta` está viva (DP6): la persona dejó una vista previa a medias y este enlace la
 * retoma. Lleva a `/alta/<clave>`, la pantalla de la vista con el pago; la clave es la de quien ya la tiene en la cookie.
 */
export function SeguirConLaVistaPrevia({ clave }: { clave: string }) {
  return (
    <p className="m-0 mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-l-2 border-[var(--acento)] pl-4 text-base text-[var(--texto)]">
      <span>{TEXTOS_DEL_SITIO.alta.seguir.aviso}</span>
      <a href={`/alta/${clave}`} className="inline-flex min-h-12 items-center font-semibold text-[var(--acento-texto)] underline underline-offset-4">
        {TEXTOS_DEL_SITIO.alta.seguir.enlace}
      </a>
    </p>
  );
}
