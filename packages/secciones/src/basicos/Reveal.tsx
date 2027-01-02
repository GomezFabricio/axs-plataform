"use client";

import { motion } from "framer-motion";
import type { CSSProperties, ReactNode } from "react";
import { useSeMueve } from "../movimiento/seMueve";

/**
 * Entrada al hacer scroll: opacidad + leve subida, una sola vez, con ease-out.
 * Usa whileInView (IntersectionObserver por debajo), nunca scroll listeners.
 * Si no se mueve (el estilo sin-animacion o un dispositivo que pidio menos movimiento), renderiza estatico.
 *
 * `desplazamiento` (en px) y `escala` (de donde arranca, como 1.02) son para las secciones que piden otra entrada que la de
 * siempre (las del molde de marca personal suben de 12 a 16 px, diseño, sección 8); sin ellos, la de siempre (26 px, sin
 * escala), que es la de Sabrina. `opacidadInicial` es para lo que tiene que verse antes de hidratar (la foto de una portada,
 * que es el candidato a LCP): con 1 parte visible y solo se asienta; sin ella, la de siempre (0).
 */
export function Reveal({
  children,
  delay = 0,
  className,
  style,
  as = "div",
  desplazamiento = 26,
  escala,
  duracion = 0.8,
  opacidadInicial = 0,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  style?: CSSProperties;
  as?: "div" | "figure" | "section";
  desplazamiento?: number;
  escala?: number;
  duracion?: number;
  opacidadInicial?: number;
}) {
  const seMueve = useSeMueve();
  const Motion = motion[as];

  if (!seMueve) {
    const Plano = as;
    return (
      <Plano className={className} style={style}>
        {children}
      </Plano>
    );
  }

  return (
    <Motion
      className={className}
      style={style}
      initial={{ opacity: opacidadInicial, y: desplazamiento, ...(escala === undefined ? {} : { scale: escala }) }}
      whileInView={{ opacity: 1, y: 0, ...(escala === undefined ? {} : { scale: 1 }) }}
      viewport={{ once: true, amount: 0.18, margin: "0px 0px -8% 0px" }}
      transition={{ duration: duracion, ease: [0.22, 0.61, 0.36, 1], delay }}
    >
      {children}
    </Motion>
  );
}
