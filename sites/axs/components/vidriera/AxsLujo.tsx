import { anclaDe } from "@axs/cms-client/claves";
import type { PreciosPublicos, SeccionDeAxsLujo, SeccionDeAxsPlanes } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { tieneArchivo } from "@/lib/contenido";
import { textoDelPrecioDelLujo } from "@/lib/textosDePrecio";
import {
  AIRE_DE_SECCION,
  COLUMNAS_DE_LA_GRILLA,
  COLUMNA_ANCHA_A_LA_DERECHA,
  COLUMNA_ANGOSTA_A_LA_IZQUIERDA,
  CONTENEDOR,
  DEBAJO_DE_LA_INTRO,
  ENTRADA,
  GRILLA,
  INTRO_DE_SECCION,
  REVELAR,
  SOMBRA_DE_CAPTURA,
  TITULO_DE_SECCION,
} from "./clases";
import { EnlaceConFlecha } from "./EnlaceConFlecha";
import { FotoDeLaVidriera } from "./FotoDeLaVidriera";
import { ConMontoDestacado } from "./PrecioDelPlan";
import { ReproductorDelLujo } from "./ReproductorDelLujo";

/** El ancho de la grabación cuando va sola en su fila (hasta 1080 px): la de la maqueta. */
const GRABACION_SOLA = "max-[1080px]:max-w-[420px]";

/**
 * El lujo, variante `grabacion` (secciones 5 y 8.6 del diseño, la maqueta aprobada de D63), sobre `--fondo-alterno` (nunca el acento, D38):
 * la grabación del giro de un producto de decants (`ReproductorDelLujo`: arranca solo cuando la persona la pide), el título, el texto, el
 * precio del extra con la nota, la sección quieta en el sitio de decants con su leyenda debajo y el enlace a la demo.
 *
 * La fila se arma según lo que trae (D107), sobre la grilla de 12 columnas (D102):
 * - **Con la captura:** arriba, el título en la angosta de la izquierda y el texto y el precio en la ancha de la derecha; debajo, en las
 *   mismas columnas, la grabación y la captura, las dos a la misma altura (la captura da el alto con su proporción y la grabación lo llena,
 *   recortada sin deformarse), con la leyenda debajo de la captura y el enlace debajo de la leyenda. Las dos columnas van de la 1 a la 4 y
 *   de la 5 a la 12, sin una vacía entre las dos (D120).
 * - **Sin ella:** la grabación en su proporción, en la angosta de la izquierda, y el texto al costado, centrado en su alto, como en la maqueta.
 *
 * Sin precios, o sin el extra en la lista, el precio no se dice (ningún monto ni la marca sin llenar) y queda la nota: el `sinPrecios`
 * de la página ya lo dice el a medida, arriba (D107).
 */
export function AxsLujo({
  seccion,
  precios,
  textosDePrecio,
}: PropiedadesDeSeccion<SeccionDeAxsLujo> & { precios: PreciosPublicos | null; textosDePrecio: SeccionDeAxsPlanes["textos"] }) {
  const ancla = anclaDe(seccion.tipo);
  const idDelTexto = `${ancla}-texto`;
  const precio = textoDelPrecioDelLujo(precios, seccion.textoDelPrecio, textosDePrecio);
  const titulo = (columna?: string) => (
    <h2 id={`${ancla}-titulo`} className={columna === undefined ? TITULO_DE_SECCION : `${TITULO_DE_SECCION} ${columna}`}>
      {seccion.titulo}
    </h2>
  );
  const cuerpo = (
    <>
      <p id={idDelTexto} className={INTRO_DE_SECCION}>
        {seccion.texto}
      </p>
      {/* Los filetes llegan al borde de la columna, como el de la captura debajo; el texto conserva su largo de línea (D120). */}
      <p data-precio-del-lujo="" className="mt-6 mb-0 border-y border-[var(--borde)] py-4 text-pretty text-[var(--texto)]">
        <span className="block max-w-[56ch]">
          {precio === null ? null : (
            <>
              <ConMontoDestacado texto={precio.texto} monto={precio.monto} />{" "}
            </>
          )}
          {seccion.nota}
        </span>
      </p>
    </>
  );
  const enlace = seccion.enlaceALaDemo === null ? null : <EnlaceConFlecha texto={seccion.enlaceALaDemo.texto} href={seccion.enlaceALaDemo.url} prefetch={false} />;
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="alterno" className={`bg-[var(--fondo-alterno)] ${AIRE_DE_SECCION}`}>
      <div className={CONTENEDOR}>
        {seccion.captura === null ? (
          <Reveal className={REVELAR} {...ENTRADA}>
            <div data-disposicion="al-costado" className={`${GRILLA} items-center`}>
              <div className={COLUMNA_ANGOSTA_A_LA_IZQUIERDA}>
                <Grabacion seccion={seccion} descritoPor={idDelTexto} marco={`aspect-[3/4] ${GRABACION_SOLA}`} />
              </div>
              <div className={COLUMNA_ANCHA_A_LA_DERECHA}>
                {titulo()}
                {cuerpo}
                {enlace === null ? null : <div className="mt-5">{enlace}</div>}
              </div>
            </div>
          </Reveal>
        ) : (
          <>
            <Reveal className={REVELAR} {...ENTRADA}>
              {/* El título sobre la grabación y el texto sobre la captura, en las mismas columnas que la fila de abajo, alineados por la primera
                  línea (D120). Hasta 1080 px, uno debajo del otro. */}
              <div data-intro-del-lujo="" className={`${COLUMNAS_DE_LA_GRILLA} items-baseline`}>
                {titulo(COLUMNA_ANGOSTA_A_LA_IZQUIERDA)}
                <div className={COLUMNA_ANCHA_A_LA_DERECHA}>{cuerpo}</div>
              </div>
            </Reveal>
            <Reveal className={`${REVELAR} ${DEBAJO_DE_LA_INTRO}`} {...ENTRADA}>
              <div data-disposicion="debajo" className={`${COLUMNAS_DE_LA_GRILLA} grid-rows-[auto_auto] gap-y-3 max-[1080px]:gap-y-8`}>
                <div className={`${COLUMNA_ANGOSTA_A_LA_IZQUIERDA} row-span-2 grid grid-rows-subgrid max-[1080px]:block`}>
                  <Grabacion seccion={seccion} descritoPor={idDelTexto} marco={`h-full max-[1080px]:h-auto max-[1080px]:aspect-[3/4] ${GRABACION_SOLA}`} />
                </div>
                <figure className={`${COLUMNA_ANCHA_A_LA_DERECHA} row-span-2 m-0 grid grid-rows-subgrid max-[1080px]:block`}>
                  <FotoDeLaVidriera medio={seccion.captura.imagen} sizes="(max-width: 1080px) 92vw, 56vw" forma="paisaje" redondeo="rounded-[var(--radio-sm)]" />
                  <figcaption className="text-sm leading-[1.45] text-pretty text-[var(--texto-tenue)] max-[1080px]:mt-3">{seccion.captura.leyenda}</figcaption>
                </figure>
                {enlace === null ? null : <div className="col-span-8 col-start-5 mt-2 max-[1080px]:col-span-full max-[1080px]:col-start-1 max-[1080px]:mt-0">{enlace}</div>}
              </div>
            </Reveal>
          </>
        )}
      </div>
    </section>
  );
}

/**
 * El marco de la grabación, con su tamaño (`marco`): el video con el botón que lo arranca y, si no hay video (el de otro cliente llega con
 * la dirección vacía), el póster quieto; sin póster (la vista previa), la silueta de un video. Sin ninguno de los dos, nada.
 */
function Grabacion({ seccion, descritoPor, marco }: { seccion: SeccionDeAxsLujo; descritoPor: string; marco: string }) {
  const poster = tieneArchivo(seccion.poster) ? seccion.poster : null;
  if (seccion.video.url.trim() === "") {
    return <FotoDeLaVidriera medio={seccion.poster} sizes="(max-width: 1080px) 420px, 30vw" forma="vertical" motivo="video" recorte={{ marco, foco: "object-center" }} />;
  }
  return (
    // El foco del video se ve en el marco: el `overflow-hidden` del redondeo cortaría un anillo dibujado en el video (sección 18).
    <div
      className={`relative overflow-hidden rounded-[var(--radio-lg)] has-[video:focus-visible]:outline-2 has-[video:focus-visible]:outline-offset-[3px] has-[video:focus-visible]:outline-[var(--acento-texto)] ${SOMBRA_DE_CAPTURA} ${marco}`}
    >
      <ReproductorDelLujo
        video={seccion.video.url}
        poster={poster?.url}
        ancho={poster?.ancho}
        alto={poster?.alto}
        textoDelBoton={seccion.textoDelBoton}
        detalleDelVideo={seccion.detalleDelVideo}
        descritoPor={descritoPor}
      />
    </div>
  );
}
