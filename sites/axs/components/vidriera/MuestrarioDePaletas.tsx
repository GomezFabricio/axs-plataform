import { getImageProps } from "next/image";
import { ETIQUETAS_DE_PALETA } from "@axs/cms-client/claves";
import type { MuestraDeUnRubro } from "@axs/cms-client";
import { Silueta } from "@axs/secciones/basicos";
import { PALETAS } from "@axs/secciones/paletas";
import { tieneArchivo } from "@/lib/contenido";
import { SOMBRA_DE_CAPTURA } from "./clases";

/**
 * El muestrario de paletas de un rubro (sección 8.2, D63): las capturas del sitio de muestra en cada paleta, apiladas en un mismo marco,
 * y debajo un botón de opción nativo por muestra. Funciona sin JavaScript y con el teclado: `vidriera.css` muestra la captura del botón
 * elegido con `:has` y la cambia con un fundido de opacidad. Cada botón dice la etiqueta de la paleta (`ETIQUETAS_DE_PALETA`) y lleva
 * sus dos colores, el acento y el fondo, de `PALETAS`: ningún color escrito, cada uno con un anillo de `--texto-tenue`, que contrasta con la
 * superficie en Día y en Noche, así el fondo claro de una paleta clara y el oscuro de una oscura se ven igual (D102). En el celular el marco
 * corta debajo del texto de la portada de muestra, antes de sus botones, y no por la mitad de su título. Con una sola muestra no hay botones.
 *
 * Lo usan el resumen de los rubros del inicio y la página de cada rubro (tarea 10). `nombre` agrupa los botones de un muestrario (uno por
 * rubro); `aclaraciones` son las de los ejemplos inventados, que van debajo de la captura, nunca encima. Con `principal` (la página del
 * rubro, donde la captura es la imagen grande de la primera pantalla) la primera captura se pide enseguida y con prioridad alta, y las
 * demás con prioridad baja: están en el mismo marco, transparentes, y `loading="lazy"` no las difiere, porque decide por la distancia a la
 * pantalla y no por si se ven. En el inicio, donde el muestrario queda abajo, todas se piden al acercarse.
 */
export function MuestrarioDePaletas({
  nombre,
  leyenda,
  muestras,
  aclaraciones,
  tamano,
  principal = false,
}: {
  nombre: string;
  /** El nombre del grupo de botones (`textoDeLasPaletas`, el `<legend>`). */
  leyenda: string;
  muestras: readonly MuestraDeUnRubro[];
  aclaraciones: readonly string[];
  /** El `sizes` de la captura de la compu: lo que ocupa el marco en esa página. */
  tamano: string;
  /** Si la captura es la imagen principal de la página (se ve al entrar): la primera va con prioridad alta y las otras, con baja. */
  principal?: boolean;
}) {
  // Una muestra cuya captura es de otro cliente (dirección vacía en lo publicado) no se ofrece: su botón no mostraría nada.
  const visibles = muestras.filter((muestra) => muestra.imagen === null || tieneArchivo(muestra.imagen));
  return (
    <div data-muestrario="">
      <div
        data-pantalla=""
        className={`relative aspect-[1440/900] overflow-hidden rounded-[var(--radio-lg)] bg-[var(--superficie)] max-[760px]:aspect-[390/740] ${SOMBRA_DE_CAPTURA}`}
      >
        {visibles.map((muestra, indice) => (
          <CapturaDeLaMuestra key={muestra.paleta} muestra={muestra} numero={indice + 1} tamano={tamano} prioridad={principal ? (indice === 0 ? "alta" : "baja") : "comun"} />
        ))}
      </div>
      {visibles.length > 1 ? (
        <fieldset className="m-0 mt-[18px] flex flex-wrap items-center gap-x-2 gap-y-1.5 border-0 p-0">
          <legend className="float-left mr-1.5 p-0 text-[0.9375rem] text-[var(--texto-tenue)] max-[760px]:float-none max-[760px]:mb-0.5 max-[760px]:w-full">{leyenda}</legend>
          {visibles.map((muestra, indice) => (
            <BotonDeLaMuestra key={muestra.paleta} nombre={nombre} muestra={muestra} numero={indice + 1} />
          ))}
        </fieldset>
      ) : null}
      {aclaraciones.map((aclaracion) => (
        <p key={aclaracion} className="mt-3.5 mb-0 text-sm leading-[1.45] text-[var(--texto-tenue)]">
          {aclaracion}
        </p>
      ))}
    </div>
  );
}

/**
 * Cómo se pide la captura de una muestra: `alta` es la imagen principal de la página de un rubro (sin diferir, `fetchPriority="high"`);
 * `baja`, las otras de ese mismo marco (diferidas y con `fetchPriority="low"`, que es lo que de verdad las deja para después, porque el
 * marco está en la primera pantalla); `comun`, las del inicio (diferidas, con la prioridad que elija el navegador).
 */
type PrioridadDeLaCaptura = "alta" | "baja" | "comun";

const PEDIDO_DE_LA_CAPTURA = {
  alta: { loading: "eager", fetchPriority: "high" },
  baja: { loading: "lazy", fetchPriority: "low" },
  comun: { loading: "lazy" },
} as const satisfies Record<PrioridadDeLaCaptura, { loading: "eager" | "lazy"; fetchPriority?: "high" | "low" }>;

/** La captura de una muestra: la de la compu y, hasta 760 px, la del celular, recortadas al marco, pedida según su `prioridad`. */
function CapturaDeLaMuestra({ muestra, numero, tamano, prioridad }: { muestra: MuestraDeUnRubro; numero: number; tamano: string; prioridad: PrioridadDeLaCaptura }) {
  if (muestra.imagen === null) {
    return (
      <picture data-muestra={String(numero)} className="absolute inset-0 block">
        <Silueta forma="paisaje" motivo="foto" llenar />
      </picture>
    );
  }
  const compu = muestra.imagen;
  const celular = muestra.imagenCelular !== null && tieneArchivo(muestra.imagenCelular) ? muestra.imagenCelular : null;
  const { props: imagen } = getImageProps({
    src: compu.url,
    alt: compu.textoAlternativo,
    ...(compu.ancho !== undefined && compu.alto !== undefined ? { width: compu.ancho, height: compu.alto } : { fill: true }),
    sizes: tamano,
    ...PEDIDO_DE_LA_CAPTURA[prioridad],
  });
  const delCelular =
    celular === null
      ? null
      : getImageProps({
          src: celular.url,
          alt: celular.textoAlternativo,
          ...(celular.ancho !== undefined && celular.alto !== undefined ? { width: celular.ancho, height: celular.alto } : { fill: true }),
          sizes: "100vw",
        }).props;
  return (
    <picture data-muestra={String(numero)} className="absolute inset-0 block">
      {delCelular === null ? null : <source media="(max-width: 760px)" srcSet={delCelular.srcSet} sizes={delCelular.sizes} />}
      {/* eslint-disable-next-line jsx-a11y/alt-text -- el `alt` llega en las propiedades de getImageProps */}
      <img {...imagen} style={undefined} className="absolute inset-0 block size-full object-cover max-[760px]:object-top" />
    </picture>
  );
}

/** El botón de opción de una muestra: la etiqueta de su paleta y sus dos colores, el acento y el fondo. */
function BotonDeLaMuestra({ nombre, muestra, numero }: { nombre: string; muestra: MuestraDeUnRubro; numero: number }) {
  const paleta = Object.hasOwn(PALETAS, muestra.paleta) ? PALETAS[muestra.paleta] : undefined;
  return (
    <label className="inline-flex min-h-11 cursor-pointer items-center gap-[9px] rounded-[var(--radio-pill)] border border-[var(--borde)] bg-[var(--superficie)] pr-3.5 pl-2.5 text-[0.9375rem] font-medium text-[var(--texto-secundario)] hover:border-[var(--texto-tenue)] hover:text-[var(--texto)] has-[:checked]:border-[var(--texto)] has-[:checked]:text-[var(--texto)] has-[:checked]:shadow-[inset_0_0_0_1px_var(--texto)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-[3px] has-[:focus-visible]:outline-[var(--acento-texto)]">
      <input type="radio" name={nombre} value={String(numero)} defaultChecked={numero === 1} className="sr-only" />
      {paleta === undefined ? null : (
        <span aria-hidden="true" className="inline-flex">
          {[paleta.acento, paleta.fondo].map((color, indice) => (
            <i
              key={indice}
              data-color=""
              style={{ background: color }}
              className={`block size-4 rounded-full shadow-[0_0_0_1.5px_var(--superficie),0_0_0_2.5px_var(--texto-tenue)] ${indice === 0 ? "" : "-ml-[5px]"}`}
            />
          ))}
        </span>
      )}
      {ETIQUETAS_DE_PALETA[muestra.paleta]}
    </label>
  );
}
