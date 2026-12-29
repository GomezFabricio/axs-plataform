import type { OpcionesDelAlta } from "@axs/cms-client";
import { MensajeDeError } from "@/components/alta/MensajeDeError";
import { Paso } from "@/components/alta/Paso";
import { CLASE_DE_UNA_OPCION } from "@/components/alta/estilos";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

type Rubro = OpcionesDelAlta["rubros"][number]["clave"];

/** ¿A qué te dedicás? Los rubros abiertos (los dice el CMS), cada uno con su etiqueta y una línea de ayuda. Dos o tres opciones: radios a la vista. */
export function PasoRubro({
  rubros,
  valor,
  alCambiar,
  error,
}: {
  rubros: OpcionesDelAlta["rubros"];
  valor: Rubro | null;
  alCambiar: (rubro: Rubro) => void;
  error: string | null;
}) {
  const texto = TEXTOS_DEL_SITIO.alta.pasos.rubro;
  return (
    <Paso pregunta={texto.pregunta}>
      <div className="mt-4 flex flex-col gap-3">
        {rubros.map(({ clave, etiqueta }) => (
          <label key={clave} className={CLASE_DE_UNA_OPCION}>
            <input
              type="radio"
              name="rubro"
              value={clave}
              checked={valor === clave}
              onChange={() => alCambiar(clave)}
              aria-describedby="error-del-rubro"
              className="mt-1 size-5 shrink-0 accent-[var(--acento)]"
            />
            <span className="flex flex-col gap-1">
              <span className="text-base font-semibold text-[var(--texto)]">{etiqueta}</span>
              <span className="text-sm leading-relaxed text-[var(--texto-secundario)]">{texto.ayuda[clave]}</span>
            </span>
          </label>
        ))}
      </div>
      <MensajeDeError id="error-del-rubro" mensaje={error} />
    </Paso>
  );
}
