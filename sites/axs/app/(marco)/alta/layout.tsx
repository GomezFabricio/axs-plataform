import type { ReactNode } from "react";
import type { Metadata } from "next";

/**
 * Todo lo que hay debajo de `/alta` (la vista previa con su pago, la vuelta, las condiciones, la apertura del enlace) es de una persona y
 * un momento: no se indexa ni se sigue (D9; la página `/alta` sola, que es la puerta de entrada, lo levanta con su propio `metadata`). El
 * `X-Robots-Tag` de `next.config.ts` lo repite para lo que no es una página, como el manejador de `abrir`.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function LayoutDelAlta({ children }: { children: ReactNode }) {
  return children;
}
