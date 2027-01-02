import type { ContenidoDeSitio } from "@axs/cms-client";
import { Renderizador } from "@axs/secciones";
import { Bandera, BotonFlotante, hayBandera, PieGenerico } from "@axs/secciones/basicos";
import { datosEstructuradosParaElScript } from "@/lib/metadatos";
import { REGISTRO_DE_DECANTS } from "@/lib/registro";
import { Cabecera } from "./Cabecera";

// Copiado de `sites/perfumerias/casa-benitez/components/PaginaDelSitio.tsx` (D18, D36), con la cabecera propia del sitio (sección 14).

/**
 * La página entera del sitio de decants a partir del contrato: la bandera (si el contrato la trae, en el flujo y arriba de todo), la
 * cabecera propia (pegada arriba, con su logotipo y el menú de las secciones que la página muestra), las secciones que el contrato
 * manda en su orden, y el pie y el botón de WhatsApp genéricos del paquete. Nada de lo que se ve está escrito acá. Es la misma página
 * en lo publicado, en la vista previa y en la vista al costado del editor.
 *
 * Ningún contenedor de la página lleva `overflow`: lo que queda quieto al bajar (`sticky`) lo perdería con un ancestro con scroll
 * propio (`tests/sticky.test.tsx`).
 */
export function PaginaDelSitio({ sitio }: { sitio: ContenidoDeSitio }) {
  const { ajustes, secciones } = sitio;
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datosEstructuradosParaElScript(ajustes) }} />
      {hayBandera(ajustes) ? <Bandera bandera={ajustes.bandera} ajustes={ajustes} /> : null}
      <Cabecera ajustes={ajustes} secciones={secciones} />
      <main>
        <Renderizador secciones={secciones} ajustes={ajustes} registro={REGISTRO_DE_DECANTS} />
      </main>
      <PieGenerico ajustes={ajustes} />
      <BotonFlotante ajustes={ajustes} />
    </div>
  );
}
