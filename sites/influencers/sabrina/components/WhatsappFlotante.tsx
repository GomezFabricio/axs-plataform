import { Icono } from "./Icono";

// La sección de reels le reserva lugar a este botón en app/globals.css (las reglas `.reels-*`): si cambia su posición o su ancho, hay que actualizar esa reserva.
export function WhatsappFlotante({ waLink }: { waLink: string }) {
  return (
    <a
      href={waLink}
      target="_blank"
      rel="noopener"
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
