"use client";

import type { Diapositiva } from "@axs/cms-client";
import { motion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { preload } from "react-dom";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { rutaDelMaterial, type MaterialDePasarela } from "../tipos";
import { CAPA, EASE_DE_LA_PASARELA, TAMANOS_DEL_POSTER } from "./medidas";

/**
 * El escenario de la versión estática (diseño del molde de perfumerías, sección 8.1): el póster de la diapositiva que se ve, o, sin
 * póster, la foto del producto del CMS recortada a la caja del escenario. Es lo que dibuja el servidor siempre, y lo que queda con
 * menos movimiento, con ahorro de datos, con una conexión lenta, sin material o si el video no llega a tiempo.
 *
 * Al cambiar de diapositiva, la nueva aparece con un fundido de opacidad; con menos movimiento, de una vez. La primera no tiene
 * fundido: se ve sin JavaScript. Mientras se mira una, se pide el póster o la foto de la siguiente, así el fundido no espera la
 * red: solo con la sección en pantalla y sin ahorro de datos. El póster y la foto son perezosos (`loading="lazy"`): la sección no va
 * arriba de todo y la caja del escenario ya tiene su tamaño, así que no mueven nada al llegar. Nada de texto adentro: la información
 * va al costado o debajo, nunca encima de la imagen.
 */
export function PasarelaEstatica({
  diapositivas,
  materiales,
  indice,
  seMueve,
  ahorroDeDatos,
  enPantalla,
}: {
  diapositivas: readonly Diapositiva[];
  materiales: ReadonlyArray<MaterialDePasarela | null>;
  indice: number;
  seMueve: boolean;
  ahorroDeDatos: boolean;
  enPantalla: boolean;
}): ReactNode {
  const primera = useRef(indice);
  const diapositiva = diapositivas[indice]!;
  const material = materiales[indice] ?? null;
  const proximo = (indice + 1) % diapositivas.length;

  useEffect(() => {
    if (ahorroDeDatos || !enPantalla) return;
    const siguiente = materiales[proximo] ?? null;
    if (siguiente !== null) {
      preload(rutaDelMaterial(siguiente.poster.chico), { as: "image", imageSrcSet: srcSetDelPoster(siguiente), imageSizes: TAMANOS_DEL_POSTER });
      return;
    }
    const foto = diapositivas[proximo]?.producto.imagen;
    if (foto?.url) preload(foto.url, { as: "image" });
  }, [ahorroDeDatos, enPantalla, diapositivas, materiales, proximo]);

  const imagen =
    material === null ? (
      <ImagenOSilueta medio={diapositiva.producto.imagen} forma="retrato" motivo="producto" recorte carga="lazy" tono="acento" />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={rutaDelMaterial(material.poster.chico)}
        srcSet={srcSetDelPoster(material)}
        sizes={TAMANOS_DEL_POSTER}
        alt={diapositiva.producto.imagen?.textoAlternativo ?? ""}
        loading="lazy"
        style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }}
      />
    );

  // La primera diapositiva y la de menos movimiento no se animan: `initial={false}` las deja como quedan.
  const conFundido = seMueve && indice !== primera.current;
  return (
    <motion.div
      key={indice}
      data-diapositiva={indice}
      style={CAPA}
      initial={conFundido ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.55, ease: EASE_DE_LA_PASARELA }}
    >
      {imagen}
    </motion.div>
  );
}

/** El póster en sus dos tamaños, para que el navegador elija según el ancho del escenario. */
export function srcSetDelPoster(material: MaterialDePasarela): string {
  return `${rutaDelMaterial(material.poster.chico)} 720w, ${rutaDelMaterial(material.poster.grande)} 1440w`;
}
