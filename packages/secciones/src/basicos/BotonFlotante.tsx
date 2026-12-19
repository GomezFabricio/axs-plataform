"use client";

import { anclaDe } from "@axs/cms-client/claves";
import type { Ajustes } from "@axs/cms-client";
import { useEffect, useState } from "react";
import { atributosDeAccion } from "../enlaces";
import { useSeMueve } from "../movimiento/seMueve";
import { Icono } from "./Icono";

/** La entrada del botón: corta, con la curva de salida de todo el paquete. */
const ENTRADA = "0.32s cubic-bezier(0.22, 0.61, 0.36, 1)";

/**
 * El botón flotante de WhatsApp de un sitio genérico: el sitio nunca pierde la forma de contacto (DP6 del proyecto 3). Va
 * sobre `--acento-texto` con `--texto-sobre-acento`, como el `principal` de `BotonDeAccion`, que pasa AA en cada paleta (D94).
 *
 * Mientras la portada se ve, no aparece: la portada ya tiene su botón y, en el celular, el flotante lo tapaba (D59 del molde de
 * perfumerías). Lo decide un `IntersectionObserver` sobre la portada, nunca el evento de scroll; escondido va con `inert`, así
 * tampoco se alcanza con el teclado. Sin JavaScript, sin portada en la página o sin `IntersectionObserver` se ve siempre: el HTML
 * del servidor lo trae visible. Entra solo con `opacity` y `transform`, y sin movimiento (`useSeMueve`) aparece sin transición.
 */
export function BotonFlotante({ ajustes }: { ajustes: Ajustes }) {
  const seMueve = useSeMueve();
  const [oculto, setOculto] = useState(false);

  useEffect(() => {
    const portada = document.getElementById(anclaDe("portada"));
    if (!portada || typeof IntersectionObserver === "undefined") return;
    const observador = new IntersectionObserver((entradas) => {
      const ultima = entradas.at(-1);
      if (ultima) setOculto(ultima.isIntersecting);
    });
    observador.observe(portada);
    return () => observador.disconnect();
  }, []);

  return (
    <a
      {...atributosDeAccion(ajustes.botonFlotante.accion, ajustes)}
      aria-label="Escribir por WhatsApp"
      {...(oculto ? { inert: true } : {})}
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
        opacity: oculto ? 0 : 1,
        transform: oculto ? "translateY(12px) scale(0.92)" : "none",
        ...(seMueve ? { transition: `opacity ${ENTRADA}, transform ${ENTRADA}` } : {}),
      }}
    >
      <Icono nombre="whatsapp-logo" peso="fill" size={28} color="var(--texto-sobre-acento)" />
    </a>
  );
}
