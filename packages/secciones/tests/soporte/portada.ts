import type { Producto, SeccionDePortada } from "@axs/cms-client";
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { productosDeMuestra } from "./productos";

/**
 * La portada con giro de los tests (tarea 8 del rediseño de los sitios): la del sitio de muestra de decants en la variante `giro`, con
 * su énfasis («antes», que está en el título) y el giro de un producto de la muestra con la clave `botella-uno`, la de
 * `GIRO_DE_PRUEBA` en `MANIFIESTO_CON_GIRO`.
 */

const PORTADA = contenidoDeDecants.secciones.find((seccion): seccion is SeccionDePortada => seccion.tipo === "portada")!;

export const PRODUCTO_DEL_GIRO: Producto = {
  ...productosDeMuestra(1)[0]!,
  imagen: { url: "/media/frasco.webp", textoAlternativo: "El frasco dorado en el estudio verde, con melón, ananá y vainilla alrededor" },
};

export function portadaConGiro(cambios: Partial<SeccionDePortada> = {}): SeccionDePortada {
  return { ...PORTADA, variante: "giro", enfasis: "antes", giro: { producto: PRODUCTO_DEL_GIRO, material: "botella-uno" }, ...cambios };
}
