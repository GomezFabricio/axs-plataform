import type { Ajustes } from "@axs/cms-client";
import { atributosDeAccion } from "@axs/secciones/acciones";
import { Icono } from "@axs/secciones/basicos";

// La sección de reels le reserva lugar a este botón en app/globals.css (las reglas `.reels-*`): si cambia su posición o su ancho, hay que actualizar esa reserva.
export function WhatsappFlotante({ ajustes }: { ajustes: Ajustes }) {
  return (
    <a
      {...atributosDeAccion(ajustes.botonFlotante.accion, ajustes)}
      aria-label="Escribir por WhatsApp"
      style={{
        position: "fixed",
        zIndex: 60,
        right: "clamp(16px,3vw,28px)",
        bottom: "clamp(16px,3vw,28px)",
        width: 58,
        height: 58,
        borderRadius: "50%",
        background: "var(--acento)",
        color: "var(--texto-sobre-acento)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textDecoration: "none",
        boxShadow: "var(--sombra-boton-flotante)",
      }}
    >
      <Icono nombre="whatsapp-logo" peso="fill" size={28} color="var(--texto-sobre-acento)" />
    </a>
  );
}
