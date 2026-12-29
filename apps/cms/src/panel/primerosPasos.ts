import type { Paso } from "../altas/dominio/primerosPasos";
import { rutaDeLaParte } from "./editorDelSitio";

/** Adónde lleva cada paso: el editor del sitio y, si quien mira puede verla, la lista de productos. Direcciones completas, con la ruta del panel. */
export interface DestinosDeLosPasos {
  editor: string;
  productos: string | null;
}

/**
 * La dirección que abre un paso (diseño del alta con vista previa, sección 11): su parte del editor; publicar, el editor mismo (el botón está
 * en su barra); los productos, su lista. `null` si el paso no lleva a ningún lado que la persona pueda abrir (los productos, sin `productos.ver`).
 */
export function rutaDelPaso(paso: Paso, destinos: DestinosDeLosPasos): string | null {
  if (paso.clave === "productos") return destinos.productos;
  return paso.parte === null ? destinos.editor : rutaDeLaParte(destinos.editor, paso.parte);
}
