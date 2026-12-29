"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { MENOS_MOVIMIENTO, useSeMueve } from "../../movimiento/seMueve";
import { ESPERA_DEL_PRIMER_VIDEO } from "../estatica";
import { useEnPantalla, useNavegador, usePestanaVisible } from "../navegador";
import { rutaDelMaterial, srcSetDelCuadroDeGiro, type MaterialDeGiro } from "../tipos";
import { conexionSinGiro, fuenteDelGiro, MARGEN_DE_LA_FUENTE, MEDIDAS_DEL_GIRO, puedeReproducirWebm, TAMANOS_DEL_GIRO } from "./fuente";
import { useGirosEnPausa } from "./pausa";

/**
 * El giro de un perfume (DP7 del rediseño de los sitios): el cuadro quieto en un `<picture>` y, encima, el bucle en un `<video>` mudo,
 * en línea y sin controles, que el lector y el teclado no ven (el cuadro lleva el texto alternativo). Lo usan la portada con giro y la
 * pasarela de giros; cada una decide cuál está activo y dibuja su `ControlDelGiro`.
 *
 * El giro no se detiene solo: corre en bucle de ida y vuelta mientras se ve, y para eso está la pausa (`pausa.ts`), que comparten
 * todos los de la página. `LIMITE_DEL_MOVIMIENTO_SOLO` no se le aplica (D7). Anda solo si a la vez:
 * - está `activo` (la portada, o el tramo de la pasarela que se ve; el que deja de estarlo se pausa),
 * - se mueve (`useSeMueve`): con menos movimiento o el estilo `sin-animacion`, solo si la persona lo `pedido` con «Ver el giro»,
 * - la conexión lo permite (sin ahorro de datos ni una conexión lenta: `conexionSinGiro`),
 * - se ve (un `IntersectionObserver` sin margen; nada escucha el scroll) y su pestaña también (`usePestanaVisible`), y
 * - no está en pausa.
 *
 * El video recibe su fuente recién a una pantalla de distancia (`MARGEN_DE_LA_FUENTE`) y solo si puede andar: con menos movimiento,
 * sin pedido, no la recibe nunca, y el servidor no la da (no sabe nada de eso). Una vez que la tiene la conserva: al volver a la pantalla
 * no la pide de nuevo. Se muestra (`data-andando`) desde que su primer cuadro corre; hasta ahí se ve el cuadro. Si no puede reproducirse
 * en `ESPERA_DEL_PRIMER_VIDEO` (la espera cuenta solo mientras tiene que andar), si falla o si el navegador no deja reproducirlo, queda en
 * el cuadro, suelta la fuente, llama a `alFallar` una vez y no lo intenta más.
 *
 * `quieto` es el cuadro que se ve sin video: el de inicio (el primer cuadro del bucle, así no salta al arrancar) o el final. Con el de
 * inicio, un `<source media>` pone el final para quien pide menos movimiento sin esperar a JavaScript; con el estilo `sin-animacion`,
 * quien lo usa pasa `final` (eso sí lo sabe el servidor). Con `prioridad` el cuadro se pide primero (`fetchpriority="high"`, para la
 * portada, que es lo primero que se ve); sin ella, cuando se acerca (`loading="lazy"`). `tamanos` es el `sizes` de los cuadros, el ancho
 * que ocupa el giro donde va: por omisión la mitad de la pantalla (o la pantalla entera en el celular), como en la portada; la fila de
 * la pasarela de giros, con cinco columnas, pide menos.
 *
 * `idDelGiro` es su nombre en la pausa, el mismo que su `ControlDelGiro`: con él, «Ver el giro» lo saca de la pausa sin sacar a los demás.
 */
export function VideoDelGiro({
  material,
  activo,
  quieto,
  alt,
  prioridad = false,
  pedido = false,
  tamanos = TAMANOS_DEL_GIRO,
  idDelGiro,
  esperaDeLaFuente = 0,
  alFallar,
}: {
  material: MaterialDeGiro;
  activo: boolean;
  quieto: "inicio" | "final";
  alt: string;
  prioridad?: boolean;
  /** Con menos movimiento, la persona pidió verlo con «Ver el giro» (`ControlDelGiro` en modo `pedido`). Con movimiento no cambia nada. */
  pedido?: boolean;
  /** El `sizes` de los cuadros quietos. */
  tamanos?: string;
  /** Su nombre en la pausa (`pausa.ts`), el mismo que su `ControlDelGiro`. */
  idDelGiro?: string;
  /**
   * Lo que tiene que poder andar antes de recibir la fuente, en ms (por omisión, nada). La pista de la pasarela de giros pide
   * `ESPERA_DE_LA_FUENTE_EN_LA_PISTA`: así un tramo que pasa de largo al saltar con el índice no baja su video.
   */
  esperaDeLaFuente?: number;
  alFallar: () => void;
}): ReactNode {
  const referencia = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const seMueve = useSeMueve();
  const navegador = useNavegador();
  const enPausa = useGirosEnPausa(idDelGiro);
  const pestanaVisible = usePestanaVisible();
  const { enPantalla: cerca } = useEnPantalla(referencia, MARGEN_DE_LA_FUENTE);
  const { enPantalla: seVe } = useEnPantalla(referencia, "0px");
  const [fuente, setFuente] = useState<string | null>(null);
  const [andando, setAndando] = useState(false);
  const [fallo, setFallo] = useState(false);

  // `alFallar` se avisa una sola vez, aunque fallen la espera, el video y el `play()`.
  const alFallarAhora = useRef(alFallar);
  alFallarAhora.current = alFallar;
  const avisado = useRef(false);
  const fallar = useCallback(() => {
    if (avisado.current) return;
    avisado.current = true;
    setFallo(true);
    alFallarAhora.current();
  }, []);

  const puedeAndar = activo && (seMueve || pedido) && !conexionSinGiro(navegador) && !fallo;
  const debeAndar = puedeAndar && fuente !== null && seVe && pestanaVisible && !enPausa;

  // La fuente, a una pantalla de distancia y solo si puede andar (desde hace `esperaDeLaFuente`); elegida una vez, con el ancho y el
  // formato de este navegador.
  useEffect(() => {
    if (fuente !== null || !puedeAndar || !cerca) return;
    const elegir = () => setFuente(fuenteDelGiro(material, { ancho: window.innerWidth, puedeWebm: puedeReproducirWebm() }));
    if (esperaDeLaFuente <= 0) {
      elegir();
      return;
    }
    const espera = setTimeout(elegir, esperaDeLaFuente);
    return () => clearTimeout(espera);
  }, [fuente, puedeAndar, cerca, material, esperaDeLaFuente]);

  // Anda o se pausa. Un `play()` que el navegador no deja (iPhone con ahorro de energía) es como un video que no llega; uno cortado por
  // un `pause()` no es un error.
  useEffect(() => {
    const elemento = video.current;
    if (elemento === null) return;
    if (!debeAndar) {
      elemento.pause();
      return;
    }
    elemento.play()?.catch((error: unknown) => {
      if (error instanceof DOMException && error.name === "NotAllowedError") fallar();
    });
  }, [debeAndar, fallar]);

  // Si el primer cuadro no corre a tiempo, queda en el cuadro. Solo cuenta mientras tiene que andar.
  useEffect(() => {
    if (!debeAndar || andando) return;
    const espera = setTimeout(fallar, ESPERA_DEL_PRIMER_VIDEO);
    return () => clearTimeout(espera);
  }, [debeAndar, andando, fallar]);

  // Al fallar suelta lo que estaba bajando: React ya le sacó la fuente, `load()` corta el pedido.
  useEffect(() => {
    if (fallo) video.current?.load();
  }, [fallo]);

  const cuadro = quieto === "inicio" ? material.inicio : material.final;

  return (
    <div ref={referencia} className="giro" data-giro="" {...(seMueve ? { "data-fundido": "" } : {})}>
      <style href="axs-giro" precedence="default">
        {ESTILO_DEL_GIRO}
      </style>
      <picture className="giro-cuadro">
        {quieto === "inicio" ? <source media={MENOS_MOVIMIENTO} type="image/webp" srcSet={srcSetDelCuadroDeGiro(material.final)} sizes={tamanos} /> : null}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={rutaDelMaterial(cuadro.chico)}
          srcSet={srcSetDelCuadroDeGiro(cuadro)}
          sizes={tamanos}
          alt={alt}
          width={MEDIDAS_DEL_GIRO.ancho}
          height={MEDIDAS_DEL_GIRO.alto}
          {...(prioridad ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
        />
      </picture>
      <video
        ref={video}
        className="giro-video"
        src={fallo || fuente === null ? undefined : fuente}
        muted
        loop
        playsInline
        preload="none"
        disablePictureInPicture
        aria-hidden="true"
        tabIndex={-1}
        width={MEDIDAS_DEL_GIRO.ancho}
        height={MEDIDAS_DEL_GIRO.alto}
        {...(andando && !fallo ? { "data-andando": "" } : {})}
        onPlaying={() => setAndando(true)}
        onError={fallar}
      />
    </div>
  );
}

/*
 * El cuadro y el video, uno encima del otro, llenan la caja del giro: 3:4 si quien lo usa no le da otra medida (la portada lo estira a
 * sangre). Con `:where` para que la sección pueda cambiar cualquier cosa con su propia clase. El video aparece con un fundido corto
 * (solo `opacity`, con la curva ease-out de la maqueta) y, sin movimiento, de una vez.
 */
const ESTILO_DEL_GIRO = `:where(.giro) {
  position: relative;
  display: block;
  overflow: hidden;
  width: 100%;
  aspect-ratio: 3 / 4;
}
:where(.giro-cuadro),
:where(.giro-video) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
:where(.giro-cuadro) {
  display: block;
}
:where(.giro-cuadro img),
:where(.giro-video) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
:where(.giro-video) {
  opacity: 0;
}
:where(.giro-video[data-andando]) {
  opacity: 1;
}
:where(.giro[data-fundido] .giro-video) {
  transition: opacity 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}`;
