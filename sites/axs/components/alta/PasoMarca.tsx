import type { ClaveMoldeGenerico } from "@axs/cms-client/claves";
import { Campo } from "@/components/alta/Campo";
import { Paso } from "@/components/alta/Paso";
import { CLASE_DEL_BOTON_SECUNDARIO } from "@/components/alta/estilos";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * ¿Cómo se llama tu marca? De 2 a 30 caracteres. En marca personal la marca suele ser la persona: «Uso mi nombre» la deja igual al nombre.
 * En perfumes la marca es el negocio, otra cosa que quien lo atiende, y el botón no se ofrece.
 */
export function PasoMarca({
  rubro,
  valor,
  alCambiar,
  error,
  alUsarMiNombre,
}: {
  rubro: ClaveMoldeGenerico;
  valor: string;
  alCambiar: (valor: string) => void;
  error: string | null;
  alUsarMiNombre: () => void;
}) {
  const texto = TEXTOS_DEL_SITIO.alta.pasos.marca;
  return (
    <Paso pregunta={texto.pregunta}>
      <div className="mt-4">
        <Campo
          nombre="marca"
          etiqueta={texto.etiqueta}
          valor={valor}
          alCambiar={alCambiar}
          error={error}
          autoComplete="organization"
          largoMaximo={30}
          ejemplo={texto.ejemplo[rubro]}
          accion={
            rubro === "marcaPersonal" ? (
              <button type="button" onClick={alUsarMiNombre} className={`${CLASE_DEL_BOTON_SECUNDARIO} mt-3`}>
                {texto.usarMiNombre}
              </button>
            ) : undefined
          }
        />
      </div>
    </Paso>
  );
}
