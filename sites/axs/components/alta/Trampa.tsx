import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * El campo trampa (diseño, sección 7): un `sitioWeb` que ninguna persona ve. Está fuera de la pantalla, fuera del orden del teclado
 * (`tabIndex=-1`) y oculto al lector de pantalla (`aria-hidden`); un programa que llena todo lo llena y el CMS rechaza el pedido. Sin
 * autocompletado: el navegador no lo rellena solo.
 */
export function Trampa({ valor, alCambiar }: { valor: string; alCambiar: (valor: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden">
      <label>
        {TEXTOS_DEL_SITIO.alta.trampa}
        <input type="text" name="sitioWeb" value={valor} tabIndex={-1} autoComplete="off" onChange={(evento) => alCambiar(evento.target.value)} />
      </label>
    </div>
  );
}
