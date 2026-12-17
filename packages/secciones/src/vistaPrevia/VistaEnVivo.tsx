"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { ContenidoDeSitio } from "@axs/cms-client";
import { DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS, avisarQueEstaLista, datosDelMensaje } from "./mensajes";

/**
 * La vista al costado del editor (DP26): dibuja el sitio con lo que la persona tiene escrito en el formulario del panel,
 * sin guardarlo. Muestra `inicial` (lo guardado) y, cuando el panel manda datos nuevos, espera
 * `DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS` sin más cambios, le pide a `pedirContenido` el contenido armado y lo dibuja.
 *
 * - **Solo la respuesta del último pedido:** si mientras llega una respuesta ya hay datos más nuevos, la vieja se
 *   descarta.
 * - **Si `pedirContenido` da `null`** (el token venció, la persona ya no puede) o falla, deja lo último que dibujó: no
 *   hay un aviso que dar desde acá.
 * - **No escribe ningún texto:** los avisos de lo que falta llegan del CMS dentro del contenido.
 *
 * `pedirContenido` tiene que ser estable entre dibujos (si cambia, la vista vuelve a avisar que está lista).
 */
export function VistaEnVivo({
  inicial,
  origenDelPanel,
  pedirContenido,
  dibujar,
}: {
  inicial: ContenidoDeSitio;
  origenDelPanel: string;
  pedirContenido: (datos: unknown) => Promise<ContenidoDeSitio | null>;
  dibujar: (contenido: ContenidoDeSitio) => ReactNode;
}): ReactNode {
  const [contenido, setContenido] = useState(inicial);

  useEffect(() => {
    // Cuántos mensajes con datos llegaron: una respuesta vale solo si no llegó otro después de pedirla.
    let ultimoMensaje = 0;
    let espera: ReturnType<typeof setTimeout> | undefined;
    let montada = true;

    const alRecibir = (evento: MessageEvent): void => {
      const datos = datosDelMensaje(evento, origenDelPanel);
      if (datos === undefined) return;
      ultimoMensaje += 1;
      const deEsteMensaje = ultimoMensaje;
      clearTimeout(espera);
      espera = setTimeout(() => {
        pedirContenido(datos).then(
          (armado) => {
            if (montada && deEsteMensaje === ultimoMensaje && armado !== null) setContenido(armado);
          },
          () => undefined,
        );
      }, DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS);
    };

    // Primero se escucha y después se avisa: Payload manda los datos apenas sabe que el marco está listo.
    window.addEventListener("message", alRecibir);
    avisarQueEstaLista(origenDelPanel);
    return () => {
      montada = false;
      clearTimeout(espera);
      window.removeEventListener("message", alRecibir);
    };
  }, [origenDelPanel, pedirContenido]);

  return dibujar(contenido);
}
