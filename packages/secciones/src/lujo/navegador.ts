"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

/**
 * Lo que las dos secciones de lujo le preguntan al navegador: la conexión, el ancho de la pantalla y si la sección está en
 * pantalla. Lo usan la pasarela y el producto estrella; ninguna escucha el scroll.
 */

/** Desde este ancho, el material grande y las columnas de escritorio; debajo, el chico y una columna. */
export const ANCHO_DE_ESCRITORIO = 768;
export const CONSULTA_DE_ESCRITORIO = `(min-width: ${ANCHO_DE_ESCRITORIO}px)`;

/**
 * Cuándo el producto estrella usa los cuadros grandes (D66): desde 1024 px de ancho o con un puntero fino (un mouse). Debajo de eso y
 * con el dedo (un celular, un iPad en vertical) usa los chicos, que ocupan la mitad de memoria.
 */
export const CONSULTA_DE_CUADROS_GRANDES = "(min-width: 1024px), (pointer: fine)";

/** Lo que el navegador dice de sí mismo. Nulo en el servidor y en la primera pasada del cliente, así la hidratación coincide. */
export interface DatosDelNavegador {
  ahorroDeDatos: boolean;
  tipoDeConexion: string | null;
  escritorio: boolean;
  /** Si el producto estrella pide los cuadros grandes (`CONSULTA_DE_CUADROS_GRANDES`). */
  cuadrosGrandes: boolean;
}

/** `navigator.connection` (Network Information API): Chrome y Android la tienen; Safari y Firefox, no. */
interface ConexionDelNavegador {
  saveData?: boolean;
  effectiveType?: string;
}

export function useNavegador(): DatosDelNavegador | null {
  const [datos, setDatos] = useState<DatosDelNavegador | null>(null);
  useEffect(() => {
    const conexion = (navigator as Navigator & { connection?: ConexionDelNavegador }).connection;
    setDatos({
      ahorroDeDatos: conexion?.saveData === true,
      tipoDeConexion: conexion?.effectiveType ?? null,
      escritorio: window.matchMedia(CONSULTA_DE_ESCRITORIO).matches,
      cuadrosGrandes: window.matchMedia(CONSULTA_DE_CUADROS_GRANDES).matches,
    });
  }, []);
  return datos;
}

/**
 * Si la sección está en pantalla (`enPantalla`) y si ya entró alguna vez (`vista`), con un `IntersectionObserver` que mira un poco
 * más allá de la pantalla (`margen`), así el material empieza a bajar justo antes de que se vea. Sin `IntersectionObserver`,
 * siempre en pantalla.
 */
export function useEnPantalla(referencia: RefObject<HTMLElement | null>, margen = "200px 0px"): { vista: boolean; enPantalla: boolean } {
  const [estado, setEstado] = useState({ vista: false, enPantalla: false });
  useEffect(() => {
    const elemento = referencia.current;
    if (elemento === null) return;
    if (typeof IntersectionObserver === "undefined") {
      setEstado({ vista: true, enPantalla: true });
      return;
    }
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada === undefined) return;
        setEstado((antes) => ({ vista: antes.vista || entrada.isIntersecting, enPantalla: entrada.isIntersecting }));
      },
      { rootMargin: margen },
    );
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [referencia, margen]);
  return estado;
}

function suscribirseALaPestana(aviso: () => void): () => void {
  document.addEventListener("visibilitychange", aviso);
  return () => document.removeEventListener("visibilitychange", aviso);
}

/**
 * Si la pestaña se ve (`document.visibilityState`, que cambia con `visibilitychange`). Un `IntersectionObserver` no avisa cuando la
 * persona cambia de pestaña, y en una pestaña de fondo el navegador puede no dar el primer cuadro de un video: lo que corre solo se
 * pausa mientras no se ve. En el servidor y al hidratar, sí se ve, así la hidratación coincide.
 */
export function usePestanaVisible(): boolean {
  return useSyncExternalStore(
    suscribirseALaPestana,
    () => document.visibilityState !== "hidden",
    () => true,
  );
}
