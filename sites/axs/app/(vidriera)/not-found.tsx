import { TEXTOS_DEL_SITIO } from "@/lib/textos";

// El 404 de una página de la vidriera (un rubro que no existe, un documento que no es de la lista, una sección oculta). Sin este
// archivo, Next pone en un grupo con layout raíz su página de fábrica, en inglés: `app/global-not-found.tsx` del 6 atiende solo las
// direcciones que no son de ninguna ruta. Se dibuja dentro del layout de la vidriera, con su cabecera, su menú y su pie, y con la
// misma frase que el 404 del marco. Next le pone `noindex` a toda respuesta 404.
export default function NoEncontradaEnLaVidriera() {
  return (
    <div className="grid place-items-center px-[clamp(20px,5vw,56px)] py-16">
      <h1 className="m-0 max-w-[24ch] text-center font-[family-name:var(--fuente-titulos)] text-[clamp(1.75rem,4vw,2.5rem)] font-bold leading-tight tracking-tight text-[var(--texto)]">
        {TEXTOS_DEL_SITIO.noEncontrado}
      </h1>
    </div>
  );
}
