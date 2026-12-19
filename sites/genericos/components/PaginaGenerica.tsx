import type { ContenidoDeSitio } from "@axs/cms-client";
import { Renderizador } from "@axs/secciones";
import { Bandera, BotonFlotante, CabeceraGenerica, hayBandera, PieGenerico } from "@axs/secciones/basicos";
import { datosEstructuradosParaElScript } from "@/lib/metadatos";
import { REGISTRO_GENERICO } from "@/lib/registro";

/**
 * La página entera de un sitio genérico a partir del contrato (diseño, sección 10): la bandera (si el contrato la trae, en el
 * flujo y arriba de todo), la cabecera genérica, las secciones que el contrato manda en su orden, el pie y el botón de
 * WhatsApp, más los datos estructurados de la persona. Nada de lo que se ve está escrito acá. Es la misma página en lo
 * publicado y en el muestrario (y, desde las tareas 9 y 9b, en las dos vistas previas).
 */
export function PaginaGenerica({ sitio }: { sitio: ContenidoDeSitio }) {
  const { ajustes, secciones } = sitio;
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datosEstructuradosParaElScript(ajustes) }} />
      {hayBandera(ajustes) ? <Bandera bandera={ajustes.bandera} ajustes={ajustes} /> : null}
      <CabeceraGenerica ajustes={ajustes} />
      <main>
        <Renderizador secciones={secciones} ajustes={ajustes} registro={REGISTRO_GENERICO} />
      </main>
      <PieGenerico ajustes={ajustes} />
      <BotonFlotante ajustes={ajustes} />
    </div>
  );
}
