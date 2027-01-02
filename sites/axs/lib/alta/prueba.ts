import { useCallback, useEffect, useRef, useState } from "react";
import type { PruebaDeTrabajo } from "@axs/cms-client";
import type { DependenciasDelAlta } from "@/lib/alta/dependencias";

export type EstadoDeLaPrueba = { estado: "buscando" } | { estado: "lista"; prueba: PruebaDeTrabajo } | { estado: "fallo" };

export interface PruebaDeTrabajoEnCurso {
  /** `buscando` hasta que están el desafío resuelto y la espera mínima; `fallo` si no se pudo pedir o resolver. */
  estado: EstadoDeLaPrueba["estado"];
  /** Resuelve con la prueba cuando está lista (ya lo está, o lo estará), y rechaza si no se pudo. Para el botón de enviar. */
  esperar: () => Promise<PruebaDeTrabajo>;
  /** Cada desafío vale una vez: después de un envío que el CMS rechazó, se busca otro. */
  reiniciar: () => void;
}

/**
 * La prueba de trabajo anti-bots de un formulario del alta (diseño, sección 7): al montarse pide un desafío, lo resuelve en el worker
 * mientras la persona contesta y espera, como mínimo, lo que el CMS pide entre el desafío y la solución. Al desmontarse, cancela el worker.
 * `esperar` deja que el botón de enviar se apure: si la persona termina antes que el worker, el envío queda pedido y sale solo cuando llega.
 */
export function usePruebaDeTrabajo(dependencias: DependenciasDelAlta): PruebaDeTrabajoEnCurso {
  const [intento, setIntento] = useState(0);
  const [estado, setEstado] = useState<EstadoDeLaPrueba["estado"]>("buscando");
  // Las dependencias pueden ser objetos nuevos en cada dibujo: lo que importa es el intento, no su identidad.
  const actuales = useRef(dependencias);
  const enCurso = useRef<Promise<PruebaDeTrabajo> | null>(null);

  useEffect(() => {
    actuales.current = dependencias;
  });

  useEffect(() => {
    const control = new AbortController();
    const { pedirDesafio, resolver, esperaMinimaMs } = actuales.current;
    const busqueda = (async (): Promise<PruebaDeTrabajo> => {
      const { desafio, dificultad } = await pedirDesafio();
      const espera = new Promise<void>((seguir) => setTimeout(seguir, esperaMinimaMs));
      const [solucion] = await Promise.all([resolver(desafio, dificultad, control.signal), espera]);
      return { desafio, solucion };
    })();
    enCurso.current = busqueda;
    busqueda.then(
      () => {
        if (!control.signal.aborted) setEstado("lista");
      },
      () => {
        if (!control.signal.aborted) setEstado("fallo");
      },
    );
    return () => control.abort();
  }, [intento]);

  const esperar = useCallback(() => enCurso.current ?? Promise.reject(new Error("No hay una prueba en curso.")), []);
  const reiniciar = useCallback(() => {
    setEstado("buscando");
    setIntento((anterior) => anterior + 1);
  }, []);
  return { estado, esperar, reiniciar };
}
