import { CLASE_DEL_BOTON_PRINCIPAL } from "@/components/alta/estilos";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * El aviso de `/alta` cuando el CMS no responde, dibujado en el servidor: se ve sin JavaScript, dentro del marco (la cabecera con el
 * arrepentimiento y el pie). «Probar de nuevo» es un enlace a la misma dirección. La página responde 200 y no se indexa: una página de Next
 * no puede fijar un 503 (D82).
 */
export function NoDisponible({ direccion }: { direccion: string }) {
  return (
    <section aria-labelledby="titulo-de-no-disponible">
      <h2
        id="titulo-de-no-disponible"
        className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(1.5rem,3.5vw,2rem)] font-semibold leading-tight tracking-tight text-[var(--texto)]"
      >
        {TEXTOS_DEL_SITIO.alta.noRespondio.titulo}
      </h2>
      <p className="m-0 mb-6 mt-3 max-w-[60ch] text-base leading-relaxed text-[var(--texto-secundario)]">{TEXTOS_DEL_SITIO.alta.noRespondio.cuerpo}</p>
      <a href={direccion} className={CLASE_DEL_BOTON_PRINCIPAL}>
        {TEXTOS_DEL_SITIO.alta.errores.reintentar}
      </a>
    </section>
  );
}
