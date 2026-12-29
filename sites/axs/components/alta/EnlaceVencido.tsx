import { CLASE_DEL_BOTON_PRINCIPAL } from "@/components/alta/estilos";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * Lo que se ve con una clave que no vale: vencida, ya pagada, descartada, de otra persona o inventada. Es siempre la misma pantalla, así
 * quien la ve no se entera de cuál fue la razón. Lleva a armar otra vista previa.
 */
export function EnlaceVencido() {
  const T = TEXTOS_DEL_SITIO.alta.enlaceVencido;
  return (
    <div className="mx-auto w-full max-w-[40rem] px-[clamp(20px,5vw,56px)] py-16">
      <h1 className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-tight tracking-tight text-[var(--texto)]">
        {T.titulo}
      </h1>
      <p className="m-0 mb-8 mt-3 max-w-[60ch] text-base leading-relaxed text-[var(--texto-secundario)]">{T.cuerpo}</p>
      <a href={direccionDelAlta({ plan: "generico" })} className={CLASE_DEL_BOTON_PRINCIPAL}>
        {T.accion}
      </a>
    </div>
  );
}
