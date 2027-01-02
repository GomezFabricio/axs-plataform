import { Campo } from "@/components/alta/Campo";
import { Paso } from "@/components/alta/Paso";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/** ¿Cómo te llamás? De 2 a 30 caracteres: el nombre va al correo de los accesos y a la cuenta. */
export function PasoNombre({ valor, alCambiar, error }: { valor: string; alCambiar: (valor: string) => void; error: string | null }) {
  const texto = TEXTOS_DEL_SITIO.alta.pasos.nombre;
  return (
    <Paso pregunta={texto.pregunta}>
      <div className="mt-4">
        <Campo nombre="nombre" etiqueta={texto.etiqueta} valor={valor} alCambiar={alCambiar} error={error} autoComplete="name" largoMaximo={30} ejemplo={texto.ejemplo} />
      </div>
    </Paso>
  );
}
