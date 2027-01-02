"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icono } from "../../basicos/Icono";
import { useSeMueve } from "../../movimiento/seMueve";

/*
 * La pista de la tira (diseño, sección 8.2): una fila de fotos con desplazamiento nativo y `scroll-snap`, donde se ve el borde
 * de la siguiente. Los dos botones llaman a `scrollBy`; nada escucha el evento de scroll: dónde está la pista lo dicen dos
 * `IntersectionObserver`, uno en la primera foto y otro en la última. Si las dos se ven enteras, todo entra en el ancho y los
 * botones no hacen falta: se esconden sin dejar de ocupar su lugar, así la página no se mueve al hidratar (el servidor no sabe
 * si todo entra y los dibuja). En el celular no hay botones: se arrastra con el dedo.
 *
 * Los botones son un atajo para el mouse: van con `aria-hidden` y fuera del orden del teclado, así no hace falta escribirles
 * un nombre. Con el teclado se recorre la pista misma (es enfocable, una región con nombre: el título de la sección o, sin
 * título, `nombre`), y un lector de pantalla lee todas las fotos en orden.
 */
const ESTILO = `.galeria-tira-pista {
  display: flex;
  gap: clamp(12px, 1.4vw, 20px);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
  padding-bottom: 4px;
}
.galeria-tira-pista::-webkit-scrollbar {
  display: none;
}
.galeria-tira-pista:focus-visible {
  outline: 2px solid var(--acento-texto);
  outline-offset: 6px;
}
.galeria-tira-pista > figure {
  flex: 0 0 clamp(220px, 24vw, 320px);
  margin: 0;
  scroll-snap-align: start;
}
.galeria-tira-boton {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border-radius: var(--radio-pill, 999px);
  border: 1px solid var(--borde);
  background: var(--superficie);
  color: var(--texto);
  cursor: pointer;
}
.galeria-tira-boton:hover:not(:disabled) {
  background: var(--fondo-alterno);
}
.galeria-tira-boton:disabled {
  opacity: 0.38;
  cursor: default;
}
.galeria-tira-pista[data-formato="vertical"] > a {
  flex: 0 0 clamp(180px, 17vw, 240px);
  scroll-snap-align: start;
}
@media (max-width: 719px) {
  .galeria-tira-pista[data-formato="vertical"] > a {
    flex-basis: 56vw;
  }
  .galeria-tira-pista {
    margin: 0 calc(-1 * clamp(20px, 5vw, 64px));
    padding: 0 clamp(20px, 5vw, 64px) 4px;
    scroll-padding-inline: clamp(20px, 5vw, 64px);
  }
  .galeria-tira-pista > figure {
    flex-basis: 74vw;
  }
  .galeria-tira-botones,
  .galeria-tira-encabezado[data-sin-titulo] {
    display: none !important;
  }
}`;

/** Hasta dónde se ve una foto de la punta para contar que la pista llegó a ese lado. */
const ENTERA = 0.95;

export function PistaDeLaTira({
  encabezado,
  idDelTitulo,
  nombre,
  formato = "retrato",
  children,
}: {
  encabezado: ReactNode;
  idDelTitulo: string | undefined;
  nombre: string;
  /**
   * La forma de lo que lleva la pista: fotos 4:5 en `figure` (la galería) o portadas 9:16 en enlaces (los contenidos), más angostas.
   * Solo la segunda lo escribe en el HTML: el de la galería no cambia.
   */
  formato?: "retrato" | "vertical";
  children: ReactNode;
}) {
  const pista = useRef<HTMLDivElement>(null);
  const seMueve = useSeMueve();
  // Antes de medir (en el servidor y al hidratar), la pista está al principio y hay más a la derecha.
  const [puntas, setPuntas] = useState({ alPrincipio: true, alFinal: false });

  useEffect(() => {
    const elemento = pista.current;
    const primera = elemento?.firstElementChild;
    const ultima = elemento?.lastElementChild;
    if (!elemento || !primera || !ultima || typeof IntersectionObserver === "undefined") return;
    const observador = new IntersectionObserver(
      (entradas) => {
        setPuntas((antes) => {
          const ahora = { ...antes };
          for (const entrada of entradas) {
            const entera = entrada.intersectionRatio >= ENTERA;
            if (entrada.target === primera) ahora.alPrincipio = entera;
            if (entrada.target === ultima) ahora.alFinal = entera;
          }
          return ahora;
        });
      },
      { root: elemento, threshold: [0, ENTERA, 1] },
    );
    observador.observe(primera);
    observador.observe(ultima);
    return () => observador.disconnect();
  }, []);

  function mover(sentido: -1 | 1) {
    const elemento = pista.current;
    if (!elemento) return;
    // Casi una pantalla de pista por vez: la que queda a medias pasa a ser la primera, y el snap la acomoda.
    elemento.scrollBy({ left: sentido * elemento.clientWidth * 0.85, behavior: seMueve ? "smooth" : "auto" });
  }

  const todoEntra = puntas.alPrincipio && puntas.alFinal;
  return (
    <>
      <style href="axs-galeria-tira" precedence="default">
        {ESTILO}
      </style>
      <div
        className="galeria-tira-encabezado"
        {...(encabezado === null ? { "data-sin-titulo": "" } : {})}
        style={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: encabezado === null ? "flex-end" : "space-between",
          gap: 24,
          marginBottom: "clamp(24px,3.4vw,44px)",
        }}
      >
        {encabezado}
        <div className="galeria-tira-botones" aria-hidden="true" style={{ display: "flex", gap: 10, flexShrink: 0, visibility: todoEntra ? "hidden" : "visible" }}>
          <button type="button" tabIndex={-1} className="galeria-tira-boton" disabled={puntas.alPrincipio} onClick={() => mover(-1)}>
            <Icono nombre="caret-left" peso="regular" size={20} color="currentColor" />
          </button>
          <button type="button" tabIndex={-1} className="galeria-tira-boton" disabled={puntas.alFinal} onClick={() => mover(1)}>
            <Icono nombre="caret-right" peso="regular" size={20} color="currentColor" />
          </button>
        </div>
      </div>
      <div
        ref={pista}
        className="galeria-tira-pista"
        tabIndex={0}
        role="region"
        {...(formato === "vertical" ? { "data-formato": "vertical" } : {})}
        {...(idDelTitulo === undefined ? { "aria-label": nombre } : { "aria-labelledby": idDelTitulo })}
      >
        {children}
      </div>
    </>
  );
}
