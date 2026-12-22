import type { ContenidoDeSitio } from "@axs/cms-client";
import { Renderizador } from "@axs/secciones";
import { Bandera, BotonFlotante, CabeceraGenerica, hayBandera, PieGenerico } from "@axs/secciones/basicos";
import { datosEstructuradosParaElScript } from "@/lib/metadatos";
import { REGISTRO_DE_CASA_BENITEZ } from "@/lib/registro";

/**
 * La página entera de la demo a partir del contrato (diseño del molde de perfumerías, sección 11): la bandera (si el contrato la
 * trae, en el flujo y arriba de todo), la cabecera, el pie y el botón de WhatsApp genéricos del paquete (la demo no tiene
 * exclusivas), y las secciones que el contrato manda en su orden, con las dos de lujo. Nada de lo que se ve está escrito acá. Es la
 * misma página en lo publicado, en la vista previa y en la vista al costado del editor.
 *
 * Ningún contenedor de la página lleva `overflow`: el lienzo del producto estrella es `sticky` y un ancestro con scroll propio lo
 * soltaría (D67; lo vigila `tests/sticky.test.tsx`).
 */
export function PaginaDelSitio({ sitio }: { sitio: ContenidoDeSitio }) {
  const { ajustes, secciones } = sitio;
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datosEstructuradosParaElScript(ajustes) }} />
      {hayBandera(ajustes) ? <Bandera bandera={ajustes.bandera} ajustes={ajustes} /> : null}
      <CabeceraGenerica ajustes={ajustes} />
      <main>
        <Renderizador secciones={secciones} ajustes={ajustes} registro={REGISTRO_DE_CASA_BENITEZ} />
      </main>
      <PieGenerico ajustes={ajustes} />
      <BotonFlotante ajustes={ajustes} />
    </div>
  );
}
