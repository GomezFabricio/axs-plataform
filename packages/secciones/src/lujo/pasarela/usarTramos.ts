"use client";

import type { Diapositiva } from "@axs/cms-client";
import { useCallback, useReducer } from "react";
import { materialDePasarela, type ManifiestoDeLujo, type MaterialDePasarela } from "../tipos";

/**
 * El estado de la pasarela (diseño del molde de perfumerías, sección 8.1): qué diapositiva se ve y en qué tramo de su video está.
 *
 * - `entrando`: corre la entrada del producto. Con el video, la pasarela arranca así y vuelve a esto después de cada cambio.
 * - `girando`: el giro, que corre una vez y deja la pasarela quieta en el póster (D64). Es el único tramo en el que «anterior» y «siguiente» hacen algo.
 * - `saliendo`: corre la salida del actual; cuando termina, entra el de destino.
 *
 * Mientras corre una transición los controles quedan bloqueados (`ocupado`): un segundo «siguiente» no saltea ningún producto.
 * Sin video (la versión estática) no hay tramos: «siguiente» cambia la diapositiva de una vez y el tramo queda en `girando`.
 */

export type Tramo = "entrando" | "girando" | "saliendo";

interface EstadoDeLosTramos {
  indice: number;
  tramo: Tramo;
  /** A qué diapositiva va la pasarela mientras sale la actual. */
  destino: number | null;
  /** Si el estado ya sabe que la pasarela corre el video (ver `usarTramos`). */
  conVideo: boolean;
}

type Accion =
  | { tipo: "mover"; paso: 1 | -1; cantidad: number; conVideo: boolean }
  | { tipo: "terminoElTramo" }
  | { tipo: "reposar" }
  | { tipo: "empezarElVideo" }
  | { tipo: "dejarElVideo" };

const QUIETA: EstadoDeLosTramos = { indice: 0, tramo: "girando", destino: null, conVideo: false };

function avanzar(estado: EstadoDeLosTramos, accion: Accion): EstadoDeLosTramos {
  switch (accion.tipo) {
    case "mover": {
      const destino = (estado.indice + accion.paso + accion.cantidad) % accion.cantidad;
      if (!accion.conVideo) return { ...estado, indice: destino, tramo: "girando", destino: null };
      // El bloqueo de la transición: solo se sale de un giro.
      if (estado.tramo !== "girando") return estado;
      return { ...estado, tramo: "saliendo", destino };
    }
    case "terminoElTramo":
      if (estado.tramo === "entrando") return { ...estado, tramo: "girando" };
      if (estado.tramo === "saliendo" && estado.destino !== null) return { ...estado, indice: estado.destino, tramo: "entrando", destino: null };
      return estado;
    case "reposar":
      // La pasarela se queda quieta antes de terminar la entrada: pasa al giro, así los controles vuelven a andar. Una salida la
      // pidió la persona y termina sola.
      return estado.tramo === "entrando" ? { ...estado, tramo: "girando" } : estado;
    case "empezarElVideo":
      return { indice: estado.indice, tramo: "entrando", destino: null, conVideo: true };
    case "dejarElVideo":
      return { indice: estado.destino ?? estado.indice, tramo: "girando", destino: null, conVideo: false };
  }
}

export interface TramosDeLaPasarela {
  indice: number;
  tramo: Tramo;
  /** A qué diapositiva va mientras sale la actual; nula el resto del tiempo. */
  destino: number | null;
  /** Si los controles están bloqueados porque corre una transición. */
  ocupado: boolean;
  siguiente: () => void;
  anterior: () => void;
  /** Lo llama el video del tramo activo cuando termina (`ended`). Del giro no: cuando termina, la pasarela queda quieta en el mismo tramo. */
  terminoElTramo: () => void;
  /** La pasarela queda quieta antes de que termine la entrada (el límite de lo que se mueve solo, D64): pasa al giro. */
  reposar: () => void;
  /** El material que conviene ir bajando: el del siguiente producto mientras gira el actual (su póster y su entrada). */
  precargar: { indice: number; material: MaterialDePasarela } | null;
}

/**
 * `conVideo` dice si la pasarela corre el video o es la versión estática. Puede cambiar mientras la página está abierta (la
 * sección entra en pantalla, o el primer video no llega a tiempo): al empezar el video arranca la entrada de la diapositiva
 * que se ve; al dejarlo, queda la que se veía o la que estaba por entrar.
 */
export function usarTramos(diapositivas: readonly Diapositiva[], manifiesto: ManifiestoDeLujo, conVideo: boolean): TramosDeLaPasarela {
  const [estado, despachar] = useReducer(avanzar, QUIETA);
  const cantidad = Math.max(diapositivas.length, 1);

  // Se corrige en el mismo render (no en un efecto): el primer cuadro con video ya es el de la entrada, no un giro suelto.
  if (estado.conVideo !== conVideo) despachar({ tipo: conVideo ? "empezarElVideo" : "dejarElVideo" });

  const siguiente = useCallback(() => despachar({ tipo: "mover", paso: 1, cantidad, conVideo }), [cantidad, conVideo]);
  const anterior = useCallback(() => despachar({ tipo: "mover", paso: -1, cantidad, conVideo }), [cantidad, conVideo]);
  const terminoElTramo = useCallback(() => despachar({ tipo: "terminoElTramo" }), []);
  const reposar = useCallback(() => despachar({ tipo: "reposar" }), []);

  const indice = Math.min(estado.indice, cantidad - 1);
  const proximo = (indice + 1) % cantidad;
  const materialProximo = conVideo && estado.tramo === "girando" && diapositivas[proximo] ? materialDePasarela(manifiesto, diapositivas[proximo].material) : null;

  return {
    indice,
    tramo: estado.tramo,
    destino: estado.destino,
    ocupado: conVideo && estado.tramo !== "girando",
    siguiente,
    anterior,
    terminoElTramo,
    reposar,
    precargar: materialProximo === null ? null : { indice: proximo, material: materialProximo },
  };
}
