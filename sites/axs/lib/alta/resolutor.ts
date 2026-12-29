/**
 * Resuelve el desafío en un Web Worker (`desafio.worker.ts`) y lo termina al acabar o al cancelarse. Rechaza si el navegador no tiene
 * workers o el worker falla: quien llama lo muestra como «No pudimos preparar el formulario». Nunca resuelve en el hilo de la página:
 * 20 bits son un millón de cuentas y la página se congelaría.
 */
export function resolverEnUnTrabajador(desafio: string, dificultad: number, senal: AbortSignal): Promise<string> {
  return new Promise((resolver, rechazar) => {
    if (typeof Worker === "undefined") {
      rechazar(new Error("Este navegador no tiene Web Workers."));
      return;
    }
    if (senal.aborted) {
      rechazar(new DOMException("Cancelado", "AbortError"));
      return;
    }
    // El literal `new URL(..., import.meta.url)` tiene que estar acá, entero: es lo que el empaquetador sigue para armar el worker.
    const trabajador = new Worker(new URL("./desafio.worker.ts", import.meta.url), { type: "module" });
    const cancelar = (): void => {
      trabajador.terminate();
      rechazar(new DOMException("Cancelado", "AbortError"));
    };
    senal.addEventListener("abort", cancelar, { once: true });
    trabajador.onmessage = (evento: MessageEvent<{ solucion?: string; fallo?: true }>) => {
      senal.removeEventListener("abort", cancelar);
      trabajador.terminate();
      if (typeof evento.data.solucion === "string") resolver(evento.data.solucion);
      else rechazar(new Error("El worker no pudo resolver el desafío."));
    };
    trabajador.onerror = () => {
      senal.removeEventListener("abort", cancelar);
      trabajador.terminate();
      rechazar(new Error("El worker falló."));
    };
    trabajador.postMessage({ desafio, dificultad });
  });
}
