/**
 * Lo que deciden el teclado y la posición del menú lateral, sin tocar el navegador: el atajo del
 * buscador, cómo se mueve la opción activa con las flechas y dónde abre un menú desplegable. Módulo
 * puro: lo usan los componentes de cliente del menú.
 */

/** Mac, iPhone o iPad, por la plataforma que informa el navegador. */
export function esMac(plataforma: string): boolean {
  return /mac|iphone|ipad|ipod/i.test(plataforma);
}

export interface Pulsacion {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

/**
 * El atajo del buscador: ⌘K en Mac y Ctrl+K fuera de Mac. En Mac, Ctrl+K es un atajo de edición del
 * sistema (borra hasta el final de la línea) y no se toca.
 */
export function esAtajoDelBuscador(pulsacion: Pulsacion, mac: boolean): boolean {
  if (pulsacion.key.toLowerCase() !== "k" || pulsacion.altKey || pulsacion.shiftKey) return false;
  return mac ? pulsacion.metaKey && !pulsacion.ctrlKey : pulsacion.ctrlKey && !pulsacion.metaKey;
}

/**
 * La opción que queda activa en una lista al pulsar una tecla: las flechas avanzan y retroceden dando la
 * vuelta; Inicio y Fin van a los extremos. Null si la tecla no mueve o si no hay opciones.
 */
export function moverIndice(actual: number, total: number, tecla: string): number | null {
  if (total === 0) return null;
  switch (tecla) {
    case "ArrowDown":
      return (actual + 1) % total;
    case "ArrowUp":
      return (actual - 1 + total) % total;
    case "Home":
      return 0;
    case "End":
      return total - 1;
    default:
      return null;
  }
}

const SEPARACION = 6;
const MARGEN_DE_LA_VENTANA = 8;

export type PosicionDelMenu = { top: number; left: number } | { bottom: number; left: number };

/**
 * Dónde abre un menú desplegable (`position: fixed`) respecto del botón que lo abre: debajo si entra, y
 * si no, arriba (el de la cuenta, al pie del menú lateral). Alineado a la izquierda del botón, sin salirse
 * por la derecha de la ventana.
 */
export function posicionDelMenu(
  disparador: { top: number; bottom: number; left: number },
  ventana: { ancho: number; alto: number },
  menu: { ancho: number; alto: number },
): PosicionDelMenu {
  const maximo = ventana.ancho - menu.ancho - MARGEN_DE_LA_VENTANA;
  const left = Math.max(MARGEN_DE_LA_VENTANA, Math.min(disparador.left, maximo));
  const entraAbajo = disparador.bottom + SEPARACION + menu.alto <= ventana.alto - MARGEN_DE_LA_VENTANA;
  return entraAbajo ? { top: disparador.bottom + SEPARACION, left } : { bottom: ventana.alto - disparador.top + SEPARACION, left };
}
