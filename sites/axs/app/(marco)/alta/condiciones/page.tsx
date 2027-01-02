import type { Metadata } from "next";
import { NoDisponible } from "@/components/alta/NoDisponible";
import { leerLasOpcionesDelAlta } from "@/lib/alta/opciones";
import { opcionesDelCms } from "@/lib/cms";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

// El texto lo edita Axs desde el panel (el parámetro `altas.condiciones`): se lee en cada carga, con la lectura de opciones que se guarda un minuto.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `${TEXTOS_DEL_SITIO.condiciones} | ${TEXTOS_DEL_SITIO.marca}` };

/**
 * `GET /alta/condiciones` (D18): el texto de las condiciones del alta, tal cual lo escribió Axs, un párrafo por cada bloque separado por una
 * línea en blanco. Se dibuja como texto (nunca como HTML) y respeta los saltos de línea de cada bloque. La versión que la persona acepta al
 * pagar es la de este mismo texto. No se indexa (el layout de `alta/`); se puede leer sin una clave.
 */
export default async function PaginaDeLasCondiciones() {
  let texto: string;
  try {
    texto = (await leerLasOpcionesDelAlta(opcionesDelCms())).condiciones.texto;
  } catch {
    return (
      <div className="mx-auto w-full max-w-[40rem] px-[clamp(20px,5vw,56px)] py-16">
        <NoDisponible direccion="/alta/condiciones" />
      </div>
    );
  }
  const bloques = texto.split(/\n{2,}/).map((bloque) => bloque.trim()).filter((bloque) => bloque !== "");
  return (
    <article className="mx-auto w-full max-w-[44rem] px-[clamp(20px,5vw,56px)] pb-20 pt-8">
      <h1 className="m-0 mb-8 font-[family-name:var(--fuente-titulos)] text-[clamp(2rem,5vw,3rem)] font-semibold leading-tight tracking-tight text-[var(--texto)]">
        {TEXTOS_DEL_SITIO.condiciones}
      </h1>
      <div className="grid gap-4">
        {bloques.map((bloque, indice) => (
          <p key={indice} className="m-0 max-w-[68ch] whitespace-pre-line text-base leading-relaxed text-[var(--texto)]">
            {bloque}
          </p>
        ))}
      </div>
    </article>
  );
}
