import type { OpcionesDelAlta } from "@axs/cms-client";
import { MensajeDeError } from "@/components/alta/MensajeDeError";
import { Paso } from "@/components/alta/Paso";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * ¿Qué colores te gustan? Hasta tres de las nueve muestras del CMS y «fondo oscuro». No se elige un color de la paleta: se elige lo que le
 * gusta a la persona, y el CMS le arma la paleta del molde que más se parece. Una muestra marcada se ve por su aro grueso, no solo por el color.
 * El error también lee lo que el CMS rechazó al mandar (el último paso es el que manda).
 */
export function PasoColores({
  colores,
  elegidos,
  alElegir,
  prefiereOscuro,
  alCambiarElFondo,
  error,
}: {
  colores: OpcionesDelAlta["colores"];
  elegidos: readonly string[];
  alElegir: (clave: string) => void;
  prefiereOscuro: boolean;
  alCambiarElFondo: (oscuro: boolean) => void;
  error: string | null;
}) {
  const texto = TEXTOS_DEL_SITIO.alta.pasos.colores;
  return (
    <Paso pregunta={texto.pregunta} ayuda={texto.ayuda}>
      <div className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-5">
        {colores.map(({ clave, etiqueta, muestra }) => (
          <label key={clave} className="flex cursor-pointer flex-col items-center gap-2 text-center text-sm text-[var(--texto)]">
            <input
              type="checkbox"
              name="colores"
              value={clave}
              checked={elegidos.includes(clave)}
              onChange={() => alElegir(clave)}
              aria-describedby="error-de-los-colores"
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              style={{ backgroundColor: muestra }}
              className="block size-12 rounded-full border border-[var(--borde)] peer-checked:ring-[3px] peer-checked:ring-[var(--texto)] peer-checked:ring-offset-2 peer-checked:ring-offset-[var(--superficie)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-[var(--acento-texto)]"
            />
            <span className="peer-checked:font-semibold">{etiqueta}</span>
          </label>
        ))}
      </div>
      <label className="mt-6 flex min-h-12 cursor-pointer items-center gap-3 text-base text-[var(--texto)]">
        <input
          type="checkbox"
          name="prefiereOscuro"
          checked={prefiereOscuro}
          onChange={(evento) => alCambiarElFondo(evento.target.checked)}
          className="size-5 accent-[var(--acento)]"
        />
        {texto.fondoOscuro}
      </label>
      <p className="m-0 mt-2 text-sm text-[var(--texto-secundario)]">{texto.fotosYLogo}</p>
      <MensajeDeError id="error-de-los-colores" mensaje={error} />
    </Paso>
  );
}
