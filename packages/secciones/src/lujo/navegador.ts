"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * Lo que las dos secciones de lujo le preguntan al navegador: la conexión, el ancho de la pantalla y si la sección está en
 * pantalla. Lo usan la pasarela y el producto estrella; ninguna escucha el scroll.
 */

/** Desde este ancho, el material grande y las columnas de escritorio; debajo, el chico y una columna. */
export const ANCHO_DE_ESCRITORIO = 768;
export const CONSULTA_DE_ESCRITORIO = `(min-width: ${ANCHO_DE_ESCRITORIO}px)`;

/** Lo que el navegador dice de sí mismo. Nulo en el servidor y en la primera pasada del cliente, así la hidratación coincide. */
export interface DatosDelNavegador {
  ahorroDeDatos: boolean;
  tipoDeConexion: string | null;
  escritorio: boolean;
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
