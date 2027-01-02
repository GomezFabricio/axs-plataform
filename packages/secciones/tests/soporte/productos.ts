import type { Producto } from "@axs/cms-client";
import { seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";

const MUESTRA = seccionesDeMuestraDePerfumes.catalogo.productos;

/** `cantidad` productos de la muestra del catálogo (los 18 de demostración), repetidos con otro id y otro nombre si hacen falta más. */
export function productosDeMuestra(cantidad: number): Producto[] {
  return Array.from({ length: cantidad }, (_, i) => {
    const base = structuredClone(MUESTRA[i % MUESTRA.length]!);
    return i < MUESTRA.length ? base : { ...base, id: 1000 + i, nombre: `${base.nombre} ${i}` };
  });
}
