import type { Ref } from "react";
import { CLASE_DEL_BOTON_PRINCIPAL } from "@/components/alta/estilos";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * Lo que se ve con una clave que no vale: vencida, ya pagada, descartada, de otra persona o inventada. Es siempre la misma pantalla, así
 * quien la ve no se entera de cuál fue la razón. Lleva a armar otra vista previa. `refDelTitulo` es para quien la dibuja cuando la pantalla
 * cambia a esto (la vuelta del pago): le lleva el foco al título.
 */
export function EnlaceVencido({ refDelTitulo }: { refDelTitulo?: Ref<HTMLHeadingElement> }) {
  const T = TEXTOS_DEL_SITIO.alta.enlaceVencido;
  return (
    <div className="mx-auto w-full max-w-[40rem] px-[clamp(20px,5vw,56px)] py-16">
      <h1
        ref={refDelTitulo}
        tabIndex={-1}
        className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-tight tracking-tight text-[var(--texto)] outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--acento-texto)]"
      >
        {T.titulo}
      </h1>
      <p className="m-0 mb-8 mt-3 max-w-[60ch] text-base leading-relaxed text-[var(--texto-secundario)]">{T.cuerpo}</p>
      <a href={direccionDelAlta({ plan: "generico" })} className={CLASE_DEL_BOTON_PRINCIPAL}>
        {T.accion}
      </a>
    </div>
  );
}
