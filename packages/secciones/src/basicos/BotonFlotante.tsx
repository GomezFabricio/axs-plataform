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
 * Lo que los estilos en línea no pueden decir: con scripts, hasta que la portada dice si se ve (`data-listo`), el botón no se ve.
 * Sin eso el HTML lo traía visible y, al hidratar con la portada en pantalla, desaparecía: un parpadeo (revisión final, 4b T8).
 * Sin scripts, `scripting` no es `enabled` y el botón se ve siempre.
 */
const HOJA = `@media (scripting: enabled) {
  .axs-boton-flotante:not([data-listo]) {
    opacity: 0;
    pointer-events: none;
  }
}`;

/** Lo que se sabe de la portada: todavía nada, que se ve (el botón no aparece) o que no (aparece). */
type Estado = "esperando" | "oculto" | "visible";

/**
 * El botón flotante de WhatsApp de un sitio genérico: el sitio nunca pierde la forma de contacto (DP6 del proyecto 3). Va
 * sobre `--acento-texto` con `--texto-sobre-acento`, como el `principal` de `BotonDeAccion`, que pasa AA en cada paleta (D94).
 *
 * Mientras la portada se ve, no aparece: la portada ya tiene su botón y, en el celular, el flotante lo tapaba (D59 del molde de
 * perfumerías). Lo decide un `IntersectionObserver` sobre la portada, nunca el evento de scroll; escondido va con `inert`, así
 * tampoco se alcanza con el teclado. Hasta que el observador responde, lo esconde la hoja (`HOJA`). Sin JavaScript, sin portada en
 * la página o sin `IntersectionObserver` se ve siempre: el HTML del servidor no lo esconde. Entra solo con `opacity` y
 * `transform`, y sin movimiento (`useSeMueve`) aparece sin transición.
 */
export function BotonFlotante({ ajustes }: { ajustes: Ajustes }) {
  const seMueve = useSeMueve();
  const [estado, setEstado] = useState<Estado>("esperando");

  useEffect(() => {
    const portada = document.getElementById(anclaDe("portada"));
    if (!portada || typeof IntersectionObserver === "undefined") {
      setEstado("visible");
      return;
    }
    const observador = new IntersectionObserver((entradas) => {
      const ultima = entradas.at(-1);
      if (ultima) setEstado(ultima.isIntersecting ? "oculto" : "visible");
    });
    observador.observe(portada);
    return () => observador.disconnect();
  }, []);

  const oculto = estado === "oculto";
  return (
    <a
      {...atributosDeAccion(ajustes.botonFlotante.accion, ajustes)}
      aria-label="Escribir por WhatsApp"
      className="axs-boton-flotante"
      {...(estado === "esperando" ? {} : { "data-listo": "" })}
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
        // Mientras espera, ni la opacidad ni el `transform` van en línea: si fueran, le ganarían a la hoja.
        ...(estado === "esperando" ? {} : { opacity: oculto ? 0 : 1, transform: oculto ? "translateY(12px) scale(0.92)" : "none" }),
        ...(seMueve ? { transition: `opacity ${ENTRADA}, transform ${ENTRADA}` } : {}),
      }}
    >
      <style href="axs-boton-flotante" precedence="default">
        {HOJA}
      </style>
      <Icono nombre="whatsapp-logo" peso="fill" size={28} color="var(--texto-sobre-acento)" />
    </a>
  );
}
