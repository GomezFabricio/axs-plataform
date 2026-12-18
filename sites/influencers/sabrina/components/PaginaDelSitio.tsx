import type { ContenidoDeSitio } from "@axs/cms-client";
import { Renderizador } from "@axs/secciones";
import { Bandera, hayBandera } from "@axs/secciones/basicos";
import { datosEstructuradosParaElScript } from "@/lib/metadatos";
import { REGISTRO_DE_SABRINA } from "@/lib/registro";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { WhatsappFlotante } from "./WhatsappFlotante";

/**
 * La página entera a partir del contrato: la bandera, la cabecera, el pie y el botón de WhatsApp desde los ajustes, y
 * las secciones que el contrato manda, en su orden. Una sección oculta no llega y no se dibuja, ni su ancla. Nada
 * de lo que se ve está escrito acá: ni el orden, ni los textos, ni el lugar de los datos estructurados.
 *
 * La bandera (si el contrato la trae: el CMS ya dejó afuera la vencida) va en el flujo, arriba de todo, y la cabecera
 * la sigue (`Header`). Es la misma página en lo publicado, en la vista previa y en la vista al costado del editor.
 */
export function PaginaDelSitio({ sitio }: { sitio: ContenidoDeSitio }) {
  const { ajustes, secciones } = sitio;
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datosEstructuradosParaElScript(ajustes) }} />
      <span id="top" />
      {hayBandera(ajustes) ? <Bandera bandera={ajustes.bandera} ajustes={ajustes} /> : null}
      <Header ajustes={ajustes} />
      <main>
        <Renderizador secciones={secciones} ajustes={ajustes} registro={REGISTRO_DE_SABRINA} />
      </main>
      <Footer ajustes={ajustes} />
      <WhatsappFlotante ajustes={ajustes} />
    </div>
  );
}
