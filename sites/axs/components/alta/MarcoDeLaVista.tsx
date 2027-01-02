"use client";

import { useRef, useState } from "react";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/** Cuántas veces se recarga el marco por una carga inesperada antes de dejarlo como está: así un fallo que se repite no hace un ciclo. */
const RECUPERACIONES_MAXIMAS = 2;

/**
 * El marco con la vista previa del sitio, que dibuja la aplicación genérica (diseño, sección 8). Lleva el `sandbox` de D59
 * (`allow-scripts allow-same-origin`: sin navegar la página de arriba, sin abrir ventanas ni enviar formularios) y no manda el referente.
 *
 * Antes de que la página de adentro cancele sus enlaces (`SinSalir`, que actúa al hidratar), un clic podría llevar al marco a otra
 * dirección. No se puede mirar adentro (otro origen), pero sí contar las cargas: la primera es la esperada y cualquier otra, una
 * navegación del marco. Entonces se lo vuelve a montar con la misma dirección, hasta dos veces.
 *
 * La pantalla lo monta con `key` igual a la dirección: al cambiar de paleta (un resumen nuevo, con su token) el marco es otro y empieza de cero.
 */
export function MarcoDeLaVista({ direccion }: { direccion: string }) {
  const cargas = useRef(0);
  const recuperaciones = useRef(0);
  const [montaje, setMontaje] = useState(0);

  function alCargar(): void {
    cargas.current += 1;
    if (cargas.current > 1 && recuperaciones.current < RECUPERACIONES_MAXIMAS) {
      recuperaciones.current += 1;
      cargas.current = 0;
      setMontaje((anterior) => anterior + 1);
    }
  }

  return (
    <iframe
      key={montaje}
      data-marco-de-la-vista
      src={direccion}
      title={TEXTOS_DEL_SITIO.alta.vista.marco}
      sandbox="allow-scripts allow-same-origin"
      referrerPolicy="no-referrer"
      // Es solo para mirar: sus enlaces no llevan a ningún lado (`SinSalir`). Fuera del orden del teclado, quien navega con Tab llega al pago sin
      // recorrer cada enlace del sitio de muestra; un lector de pantalla lo encuentra por su título.
      tabIndex={-1}
      onLoad={alCargar}
      className="block h-full w-full border-0 bg-[var(--superficie)]"
    />
  );
}
