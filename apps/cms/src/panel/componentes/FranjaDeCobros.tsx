import type { PayloadRequest } from "payload";
import React from "react";
import { franjaDelEspacio } from "../datos/suscripcion";
import { rutaDelPanel } from "../rutas";

/**
 * La franja de cobros arriba de todo el espacio de un cliente (diseño de suscripciones y cobros, sección 11): cuando su suscripción está
 * en la gracia, pausada o vencida, el texto del parámetro de ese estado y el botón que lleva a pagar; a quien no ve los cobros, solo que
 * avise a quien administra. Va en `admin.components.header` de Payload, que la plantilla dibuja arriba del menú y de cada vista, también
 * en las listas y fichas de Payload. Es presentación: el estado lo calcula el servidor con el reloj (`franjaDelEspacio`).
 *
 * En la pantalla de la suscripción el botón no va: ya está ahí.
 */
export async function FranjaDeCobros({ req }: { req?: PayloadRequest }): Promise<React.ReactElement | null> {
  if (!req?.user) return null;
  const franja = await franjaDelEspacio(req);
  if (franja === null) return null;
  const adminRoute = req.payload.config.routes.admin;
  const destino = franja.accion === null ? null : rutaDelPanel(adminRoute, franja.accion.ruta);
  const enLaSuscripcion = destino !== null && req.pathname?.replace(/\/+$/, "") === destino;

  return (
    <div className="axs-franja" role="status">
      <div className="axs-franja__contenido">
        <i aria-hidden="true" className="ph ph-warning-circle axs-franja__icono" />
        <p className="axs-franja__texto">{franja.texto}</p>
        {franja.accion !== null && destino !== null && !enLaSuscripcion ? (
          <a className="axs-boton axs-boton--principal axs-franja__accion" href={destino}>
            {franja.accion.etiqueta}
          </a>
        ) : null}
      </div>
    </div>
  );
}
