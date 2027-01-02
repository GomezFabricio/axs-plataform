import { getImageProps } from "next/image";
import { anclaDe, type DestinoDelEnlaceSecundario } from "@axs/cms-client/claves";
import type { Medio, SeccionDeAxsPortada } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { ImagenOSilueta } from "@axs/secciones/basicos";
import { tieneArchivo, type OpcionesDeLaVidriera } from "@/lib/contenido";
import { PEDIDOS_DE_LA_VIDRIERA, rutaDelEnlaceSecundario, textoDelBotonDelGenerico } from "@/lib/paginas";
import { BotonAlAlta } from "./BotonAlAlta";
import { AIRE_DE_SECCION_ABAJO, CONTENEDOR, GRILLA, GRUPO_DE_BOTONES, MITAD } from "./clases";
import { EnlaceComoBoton } from "./EnlaceComoBoton";

/**
 * La portada de la vidriera, variante `muestrario` (sección 8.1, D63): el título, el texto, el botón al alta del genérico y el enlace
 * secundario, y a la derecha (abajo en el celular) los sitios de muestra en un `<picture>` con su leyenda debajo. Cuatro elementos de
 * texto; la leyenda no cuenta.
 *
 * **No se mueve al entrar** (D36): ni `Reveal` ni opacidad inicial 0. Es el candidato al LCP: su imagen y su título están en el HTML del
 * servidor y se ven sin JavaScript. La `<img>` es la única de la página con `fetchPriority="high"` y sin `preload`, que Next desaconseja
 * cuando la imagen cambia con el ancho (D52): las dos fuentes salen de `getImageProps`, la del celular hasta 767 px y el abanico desde 768.
 */
export function AxsPortada({
  seccion,
  opciones,
  destinosConPagina,
}: PropiedadesDeSeccion<SeccionDeAxsPortada> & { opciones: OpcionesDeLaVidriera | null; destinosConPagina: readonly DestinoDelEnlaceSecundario[] }) {
  const ancla = anclaDe(seccion.tipo);
  // Con la sección del destino oculta, a los planes: el primer enlace de la página nunca lleva a un 404 (D91).
  const destino = rutaDelEnlaceSecundario(seccion.enlaceSecundario.destino, destinosConPagina);
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="base" className={`pt-[clamp(20px,5vw,72px)] ${AIRE_DE_SECCION_ABAJO}`}>
      <div className={`${CONTENEDOR} ${GRILLA} items-center`}>
        <div className={MITAD}>
          <h1
            id={`${ancla}-titulo`}
            className="m-0 max-w-[15ch] font-[family-name:var(--fuente-titulos)] text-[clamp(2.6rem,4.9vw,4.4rem)] leading-[0.98] font-[750] tracking-[-0.035em] text-balance text-[var(--texto)]"
          >
            {seccion.titulo}
          </h1>
          <p className="mt-[26px] mb-0 max-w-[33ch] text-[clamp(1.125rem,1.4vw,1.3rem)] leading-normal text-pretty text-[var(--texto-secundario)] max-[760px]:mt-[18px]">
            {seccion.texto}
          </p>
          <div className={`${GRUPO_DE_BOTONES} mt-9 max-[760px]:mt-[26px]`}>
            <BotonAlAlta texto={textoDelBotonDelGenerico(seccion, opciones)} pedido={PEDIDOS_DE_LA_VIDRIERA.generico} />
            <EnlaceComoBoton texto={seccion.enlaceSecundario.texto} href={destino} variante="secundario" />
          </div>
        </div>
        <ImagenDeLaPortada seccion={seccion} />
      </div>
    </section>
  );
}

/** Hasta dónde va la imagen del celular: desde 768 px, el abanico (D36). */
const DESDE_LA_COMPU = "(min-width: 768px)";

/**
 * Lo que ocupa cada imagen: el celular, la columna entera, como el texto (D102); el abanico, media página (hasta 720 px) o, en una columna,
 * 720 px.
 */
const ANCHO_EN_EL_CELULAR = "(max-width: 760px) 100vw, 720px";
const ANCHO_EN_LA_COMPU = "(max-width: 1080px) 720px, min(720px, 50vw)";

/** Una foto de la portada que se puede dibujar: con archivo y con su tamaño (sin él, `getImageProps` no reserva el lugar). */
function dibujable(medio: Medio | null): (Medio & { ancho: number; alto: number }) | null {
  return medio !== null && tieneArchivo(medio) && medio.ancho !== undefined && medio.alto !== undefined ? (medio as Medio & { ancho: number; alto: number }) : null;
}

function ImagenDeLaPortada({ seccion }: { seccion: SeccionDeAxsPortada }) {
  const compu = dibujable(seccion.imagen);
  const celular = dibujable(seccion.imagenCelular);
  // Si falta una, la otra vale para todos los anchos; si faltan las dos, la silueta en la vista previa y nada en lo publicado.
  const principal = celular ?? compu;
  const enVistaPrevia = seccion.imagen === null || seccion.imagenCelular === null;
  if (principal === null && !enVistaPrevia) return null;
  const imagen =
    principal === null
      ? null
      : getImageProps({
          src: principal.url,
          alt: principal.textoAlternativo,
          width: principal.ancho,
          height: principal.alto,
          sizes: celular === null ? ANCHO_EN_LA_COMPU : ANCHO_EN_EL_CELULAR,
          loading: "eager",
          fetchPriority: "high",
        }).props;
  const delAbanico =
    compu !== null && celular !== null
      ? getImageProps({ src: compu.url, alt: compu.textoAlternativo, width: compu.ancho, height: compu.alto, sizes: ANCHO_EN_LA_COMPU }).props
      : null;
  return (
    <figure className={`${MITAD} m-0 w-full max-w-[720px] justify-self-end max-[1080px]:justify-self-center`}>
      {imagen === null ? (
        <ImagenOSilueta medio={null} forma="cuadrada" motivo="foto" />
      ) : (
        <picture>
          {delAbanico === null ? null : (
            <source media={DESDE_LA_COMPU} srcSet={delAbanico.srcSet} sizes={delAbanico.sizes} width={compu!.ancho} height={compu!.alto} />
          )}
          {/* eslint-disable-next-line jsx-a11y/alt-text -- el `alt` llega en las propiedades de getImageProps */}
          <img {...imagen} className="block h-auto w-full" />
        </picture>
      )}
      <figcaption className="mx-auto mt-3.5 max-w-[52ch] text-center text-sm leading-[1.45] text-[var(--texto-tenue)]">
        <span className="max-[767px]:hidden">{seccion.leyenda}</span>
        <span className="min-[768px]:hidden">{seccion.leyendaCelular}</span>
      </figcaption>
    </figure>
  );
}
