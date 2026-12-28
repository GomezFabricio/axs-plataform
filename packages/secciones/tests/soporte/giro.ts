import { act } from "react";
import { vi } from "vitest";
import type { ManifiestoDeLujo, MaterialDeGiro } from "../../src/lujo";
import { MARGEN_DE_LA_FUENTE } from "../../src/lujo/giro/fuente";

/**
 * Lo que comparten los tests del giro (DP6 y DP7 del rediseño de los sitios): un material de prueba con los ocho archivos de una clave y
 * un `IntersectionObserver` que el test maneja. El giro mira la pantalla con dos: uno con `MARGEN_DE_LA_FUENTE` (una pantalla de
 * distancia, para darle la fuente) y otro sin margen (si se ve, para que ande). `poner` dice dónde está cada giro: lejos, cerca (dentro
 * del margen pero fuera de la pantalla) o en pantalla.
 */

export const GIRO_DE_PRUEBA: MaterialDeGiro = {
  tipo: "giro",
  inicio: { grande: "botella-uno/inicio-1080.webp?v=1", chico: "botella-uno/inicio-720.webp?v=2" },
  final: { grande: "botella-uno/final-1080.webp?v=3", chico: "botella-uno/final-720.webp?v=4" },
  bucle: {
    grande: { mp4: "botella-uno/bucle-1080.mp4?v=5", webm: "botella-uno/bucle-1080.webm?v=6" },
    chico: { mp4: "botella-uno/bucle-720.mp4?v=7", webm: "botella-uno/bucle-720.webm?v=8" },
  },
};

/** Un manifiesto con las tres formas de material: un giro, una diapositiva de la pasarela y una secuencia. */
export const MANIFIESTO_CON_GIRO: ManifiestoDeLujo = {
  "botella-uno": GIRO_DE_PRUEBA,
  "botella-dos": {
    tipo: "pasarela",
    poster: { grande: "botella-dos/poster-1440.webp", chico: "botella-dos/poster-720.webp" },
    entrada: { grande: "botella-dos/entrada-1080.mp4", chico: "botella-dos/entrada-720.mp4" },
    giro: { grande: "botella-dos/giro-1080.mp4", chico: "botella-dos/giro-720.mp4" },
    salida: { grande: "botella-dos/salida-1080.mp4", chico: "botella-dos/salida-720.mp4" },
  },
  "botella-tres": { tipo: "secuencia", poster: { grande: "botella-tres/poster-1440.webp", chico: "botella-tres/poster-720.webp" }, cuadros: { grande: ["a"], chico: ["b"] } },
};

export type DondeEsta = "lejos" | "cerca" | "enPantalla";

interface Registro {
  aviso: (entradas: Array<{ target: Element; isIntersecting: boolean }>) => void;
  margen: string;
  objetivos: Element[];
}

/** Instala el `IntersectionObserver` del test. Hay que llamarlo antes de montar y `reiniciar` después de cada test. */
export function instalarObservadores() {
  const registros: Registro[] = [];
  class ObservadorDePrueba {
    private readonly registro: Registro;
    constructor(aviso: Registro["aviso"], opciones?: { rootMargin?: string }) {
      this.registro = { aviso, margen: opciones?.rootMargin ?? "0px", objetivos: [] };
      registros.push(this.registro);
    }
    observe(objetivo: Element) {
      this.registro.objetivos.push(objetivo);
    }
    unobserve() {}
    disconnect() {
      this.registro.objetivos = [];
    }
    takeRecords() {
      return [];
    }
  }
  vi.stubGlobal("IntersectionObserver", ObservadorDePrueba);

  return {
    /** Lleva un giro (o todos, sin `elemento`) a donde dice: los observadores avisan como lo haría el navegador. */
    async poner(donde: DondeEsta, elemento?: Element): Promise<void> {
      await act(async () => {
        for (const { aviso, margen, objetivos } of registros) {
          for (const target of objetivos) {
            if (elemento !== undefined && target !== elemento) continue;
            aviso([{ target, isIntersecting: donde === "enPantalla" || (donde === "cerca" && margen === MARGEN_DE_LA_FUENTE) }]);
          }
        }
      });
    },
    /** Los márgenes con que se observó cada elemento, para saber que se usó el de la fuente. */
    margenesDe(elemento: Element): string[] {
      return registros.filter(({ objetivos }) => objetivos.includes(elemento)).map(({ margen }) => margen);
    },
    reiniciar() {
      registros.length = 0;
    },
  };
}
