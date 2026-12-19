import type { Ajustes } from "@axs/cms-client";
import { atributosDeAccion } from "../enlaces";
import { Icono } from "./Icono";

/**
 * El botón flotante de WhatsApp de un sitio genérico: el sitio nunca pierde la forma de contacto (DP6 del proyecto 3). Va
 * sobre `--acento-texto` con `--texto-sobre-acento`, como el `principal` de `BotonDeAccion`, que pasa AA en cada paleta (D94).
 */
export function BotonFlotante({ ajustes }: { ajustes: Ajustes }) {
  return (
    <a
      {...atributosDeAccion(ajustes.botonFlotante.accion, ajustes)}
      aria-label="Escribir por WhatsApp"
      style={{
        position: "fixed",
        zIndex: 60,
        right: "clamp(16px,3vw,28px)",
        bottom: "clamp(16px,3vw,28px)",
        width: 56,
        height: 56,
        borderRadius: "50%",
        background: "var(--acento-texto)",
        color: "var(--texto-sobre-acento)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textDecoration: "none",
        boxShadow: "var(--sombra-acento)",
      }}
    >
      <Icono nombre="whatsapp-logo" peso="fill" size={28} color="var(--texto-sobre-acento)" />
    </a>
  );
}
