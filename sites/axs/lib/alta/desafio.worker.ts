import { resolverDesafio } from "@axs/cms-client/claves";

/**
 * La prueba de trabajo del alta, fuera del hilo de la página (diseño, sección 7): busca la solución del desafío en un Web Worker mientras
 * la persona contesta, para que escribir y tocar nunca se trabe. Recibe `{ desafio, dificultad }` y contesta `{ solucion }`, o `{ fallo }`
 * si la dificultad no es una que `resolverDesafio` acepta. Importa solo `claves` (sin Zod).
 */

interface Alcance {
  onmessage: ((evento: MessageEvent<{ desafio: string; dificultad: number }>) => void) | null;
  postMessage(mensaje: { solucion: string } | { fallo: true }): void;
}

const alcance = self as unknown as Alcance;

alcance.onmessage = (evento) => {
  const { desafio, dificultad } = evento.data;
  resolverDesafio(desafio, dificultad).then(
    (solucion) => alcance.postMessage({ solucion }),
    () => alcance.postMessage({ fallo: true }),
  );
};
