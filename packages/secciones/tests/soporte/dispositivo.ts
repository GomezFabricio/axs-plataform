import { vi } from "vitest";

/**
 * Un dispositivo de mentira para los tests con DOM: `window.matchMedia` devuelve siempre la misma lista, que el test
 * enciende y apaga con `pedirMenosMovimiento` (y que avisa a quien escucha `change`, como lo hace el navegador).
 * Hay que instalarlo antes del primer render: `useSeMueve` guarda la lista que recibe la primera vez.
 */
export function instalarDispositivo() {
  const oyentes = new Set<() => void>();
  const lista = {
    matches: false,
    media: "(prefers-reduced-motion: reduce)",
    addEventListener: (_tipo: string, oyente: () => void) => void oyentes.add(oyente),
    removeEventListener: (_tipo: string, oyente: () => void) => void oyentes.delete(oyente),
  };
  const matchMedia = vi.fn((_consulta: string) => lista as unknown as MediaQueryList);
  window.matchMedia = matchMedia as unknown as typeof window.matchMedia;

  return {
    matchMedia,
    /** Cuántos componentes escuchan los cambios ahora. */
    oyentes: () => oyentes.size,
    /** El dispositivo pide (o deja de pedir) menos movimiento. No avisa: es el estado de antes de que cambie algo. */
    fijar(pide: boolean) {
      lista.matches = pide;
    },
    /** El dispositivo cambia su pedido mientras la página está abierta, y avisa. */
    cambiar(pide: boolean) {
      lista.matches = pide;
      for (const oyente of [...oyentes]) oyente();
    },
  };
}
