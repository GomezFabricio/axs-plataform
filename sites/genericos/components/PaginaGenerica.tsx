import type { ContenidoDeSitio, Seccion } from "@axs/cms-client";
import { TIPOS_DE_LUJO } from "@axs/cms-client/claves";
import { Renderizador } from "@axs/secciones";
import { Bandera, BotonFlotante, CabeceraGenerica, hayBandera, PieGenerico } from "@axs/secciones/basicos";
import { datosEstructuradosParaElScript } from "@/lib/metadatos";
import { REGISTRO_GENERICO } from "@/lib/registro";

/**
 * La página entera de un sitio genérico a partir del contrato (diseño, sección 10): la bandera (si el contrato la trae, en el
 * flujo y arriba de todo), la cabecera genérica, las secciones que el contrato manda en su orden, el pie y el botón de
 * WhatsApp, más los datos estructurados de la persona. Nada de lo que se ve está escrito acá. Es la misma página en lo
 * publicado y en el muestrario (y, desde las tareas 9 y 9b, en las dos vistas previas).
 *
 * Una sección de lujo no se dibuja nunca, aunque llegue en el contenido: el CMS no deja sumarla a un molde genérico (regla 1),
 * así que solo puede venir de un dato corrupto, y el registro genérico no la tiene (D46). Se deja afuera antes de dibujar, así el
 * resto del sitio se ve en lugar de caerse entero, y en el servidor queda un error en el registro con el tipo salteado (sin datos
 * del cliente), para que alguien se entere del dato roto. En el navegador (la vista al costado) no se repite.
 */
export function PaginaGenerica({ sitio }: { sitio: ContenidoDeSitio }) {
  const { ajustes } = sitio;
  const secciones = sitio.secciones.filter(noEsDeLujo);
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

function noEsDeLujo(seccion: Seccion): boolean {
  if (!(TIPOS_DE_LUJO as readonly string[]).includes(seccion.tipo)) return true;
  if (typeof window === "undefined") {
    console.error(`Sitio genérico: se salteó una sección de lujo («${seccion.tipo}») que llegó en el contenido; un molde genérico no la puede dibujar.`);
  }
  return false;
}
