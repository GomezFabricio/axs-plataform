"use client";

import { startTransition } from "react";
import { useRouter } from "next/navigation";
import { CLASE_DEL_BOTON_PRINCIPAL } from "@/components/alta/estilos";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * Lo que se ve cuando el CMS no responde (diseño, sección 4: «un texto de la aplicación y Probar de nuevo»). La página falla en el
 * servidor, así que la respuesta es un error de servidor y no una página a medias; el marco (cabecera con el arrepentimiento y pie) sigue ahí.
 * «Probar de nuevo» pide la página otra vez al servidor y vuelve a dibujar.
 */
export default function NoRespondio({ reset }: { error: Error; reset: () => void }) {
  const enrutador = useRouter();
  return (
    <div className="mx-auto w-full max-w-[40rem] px-[clamp(20px,5vw,56px)] py-16">
      <h1 className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-tight tracking-tight text-[var(--texto)]">
        {TEXTOS_DEL_SITIO.alta.noRespondio.titulo}
      </h1>
      <p className="m-0 mb-8 mt-3 max-w-[60ch] text-base leading-relaxed text-[var(--texto-secundario)]">{TEXTOS_DEL_SITIO.alta.noRespondio.cuerpo}</p>
      <button
        type="button"
        className={CLASE_DEL_BOTON_PRINCIPAL}
        onClick={() =>
          startTransition(() => {
            enrutador.refresh();
            reset();
          })
        }
      >
        {TEXTOS_DEL_SITIO.alta.errores.reintentar}
      </button>
    </div>
  );
}
