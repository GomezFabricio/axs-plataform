"use client";

import type { Ajustes, Producto, SeccionDeCatalogo } from "@axs/cms-client";
import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { useSeMueve } from "../../movimiento/seMueve";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { Icono } from "../../basicos/Icono";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { Precio } from "../../basicos/Precio";
import { accionDeConsulta } from "../../enlaces";

/**
 * La ficha de un producto (diseño del molde de perfumerías, sección 6.1): un `<dialog>` nativo, modal, con la foto grande, la
 * descripción, las notas de salida, corazón y fondo, y cada presentación con su precio y su botón de consulta (WhatsApp con el
 * mensaje de la sección, DP5). Es `BotonDeAccion` `principal`: fondo `--acento-texto` y texto `--texto-sobre-acento` (D29).
 *
 * Se abre al montarse y la cierra quien la monta (`alCerrar`). Escape llega como el evento `cancel`, que la ficha cancela para
 * cerrarse sola, igual que con el botón de cerrar o tocando el fondo: así el cierre no depende del navegador y el foco vuelve al
 * producto que la abrió, que lo devuelve quien la monta (D47; happy-dom no traduce Escape ni devuelve el foco). El nombre del
 * botón de cerrar es el texto `cerrar` de la sección (D50), y el botón queda quieto arriba mientras se recorre la ficha. La
 * rueda y el dedo mueven la ficha y no la página de atrás (`data-lenis-prevent` deja el scroll nativo adentro).
 */
export function FichaDeProducto({
  producto,
  seccion,
  ajustes,
  alCerrar,
}: {
  producto: Producto;
  seccion: Pick<SeccionDeCatalogo, "accion" | "mensajeDeConsulta" | "textos">;
  ajustes: Ajustes;
  alCerrar: () => void;
}): ReactNode {
  const dialogo = useRef<HTMLDialogElement>(null);
  const seMueve = useSeMueve();

  useEffect(() => {
    const elemento = dialogo.current;
    if (elemento && !elemento.open) elemento.showModal();
  }, []);

  function cerrar() {
    // Primero se cierra: mientras está abierta como modal, el resto de la página no puede recibir el foco.
    dialogo.current?.close();
    alCerrar();
  }

  const { textos } = seccion;
  const notas = [
    [textos.salida, producto.notas.salida],
    [textos.corazon, producto.notas.corazon],
    [textos.fondo, producto.notas.fondo],
  ].filter((nota): nota is [string, string] => nota[1] !== null);
  const titulo = useId();

  return (
    <dialog
      ref={dialogo}
      className="catalogo-ficha"
      {...(seMueve ? { "data-entra": "" } : {})}
      aria-labelledby={titulo}
      data-lenis-prevent=""
      onCancel={(evento) => {
        evento.preventDefault();
        cerrar();
      }}
      onClick={(evento) => {
        // El fondo de la ficha es el mismo `<dialog>`: lo de adentro es su contenido.
        if (evento.target === evento.currentTarget) cerrar();
      }}
    >
      <style href="axs-catalogo-ficha" precedence="default">
        {ESTILO_DE_LA_FICHA}
      </style>
      {/* Primero en el orden: es lo que enfoca el navegador al abrir la ficha, y no la primera consulta. */}
      <button type="button" className="catalogo-control catalogo-ficha-cerrar" aria-label={textos.cerrar} onClick={cerrar}>
        <Icono nombre="x" peso="regular" size={20} color="currentColor" />
      </button>
      <div className="catalogo-ficha-cuerpo">
        <div data-foto="" className="catalogo-ficha-foto">
          <ImagenOSilueta medio={producto.imagen} forma="cuadrada" motivo="producto" recorte />
        </div>
        <div className="catalogo-ficha-datos">
          <p style={{ margin: 0, fontSize: 15, color: "var(--texto-secundario)" }}>{producto.casa}</p>
          <h2 id={titulo} style={NOMBRE}>
            {producto.nombre}
          </h2>
          <p style={{ margin: "10px 0 0", fontSize: 14, color: "var(--texto-tenue)" }}>
            {producto.familia.etiqueta}, {producto.genero.etiqueta}
          </p>
          {producto.descripcion === null ? null : <p style={DESCRIPCION}>{producto.descripcion}</p>}
          {notas.length === 0 ? null : (
            <dl style={{ margin: "28px 0 0", padding: 0 }}>
              {notas.map(([rotulo, nota]) => (
                <div key={rotulo} style={FILA_DE_NOTA}>
                  <dt style={{ fontSize: 13, color: "var(--texto-tenue)" }}>{rotulo}</dt>
                  <dd style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: "var(--texto)" }}>{nota}</dd>
                </div>
              ))}
            </dl>
          )}
          <ul style={{ margin: "32px 0 0", padding: 0, listStyle: "none" }}>
            {producto.presentaciones.map(({ etiqueta, precio }, posicion) => (
              // El contrato no pide etiquetas distintas: la posición es la clave.
              <li key={posicion} className="catalogo-ficha-presentacion">
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span style={{ fontSize: 14, color: "var(--texto-secundario)" }}>{etiqueta}</span>
                  <span style={{ fontSize: 18, fontVariantNumeric: "tabular-nums" }}>
                    <Precio precio={precio} textos={ajustes.textosDePrecios} />
                  </span>
                </div>
                <BotonDeAccion
                  boton={{ texto: textos.consultar, accion: accionDeConsulta(seccion.accion, seccion.mensajeDeConsulta, producto.nombre, etiqueta) }}
                  ajustes={ajustes}
                  variante="principal"
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </dialog>
  );
}

const NOMBRE: CSSProperties = {
  margin: "6px 0 0",
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 500,
  fontSize: "clamp(30px,3.6vw,44px)",
  lineHeight: 1.05,
  letterSpacing: "-.01em",
  textWrap: "balance",
};

const DESCRIPCION: CSSProperties = {
  margin: "20px 0 0",
  maxWidth: "52ch",
  fontSize: 16,
  lineHeight: 1.6,
  color: "var(--texto-secundario)",
  textWrap: "pretty",
};

const FILA_DE_NOTA: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "88px 1fr",
  gap: 16,
  alignItems: "baseline",
  padding: "12px 0",
  borderTop: "1px solid var(--borde-tenue)",
};

/*
 * La ficha encima de todo, con el fondo de la página velado por el color del texto (tintado, nunca negro) y una entrada corta
 * de opacidad y `transform` (`data-entra`, solo si `useSeMueve` dice que se mueve). En el celular, la foto arriba y los datos
 * debajo; en escritorio, lado a lado.
 */
const ESTILO_DE_LA_FICHA = `.catalogo-ficha {
  width: min(980px, calc(100vw - 32px));
  max-width: none;
  max-height: calc(100dvh - 32px);
  margin: auto;
  padding: 0;
  border: 0;
  border-radius: var(--radio-lg, 20px);
  background: var(--fondo);
  color: var(--texto);
  box-shadow: var(--sombra-figura);
  overflow: hidden;
  outline: none;
}
.catalogo-ficha[data-entra][open] {
  animation: catalogo-ficha-entra 0.28s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.catalogo-ficha::backdrop {
  background: color-mix(in srgb, var(--texto) 46%, transparent);
}
html:has(.catalogo-ficha[open]) {
  overflow: hidden;
}
@keyframes catalogo-ficha-entra {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
.catalogo-ficha-cuerpo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  max-height: inherit;
  overflow: auto;
  overscroll-behavior: contain;
}
.catalogo-ficha-foto {
  min-height: min(490px, 60dvh);
  overflow: hidden;
  background: var(--superficie);
}
.catalogo-ficha-datos {
  padding: clamp(28px, 4vw, 52px);
}
.catalogo-ficha-presentacion {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px 20px;
  padding: 16px 0;
  border-top: 1px solid var(--borde-tenue);
}
.catalogo-ficha-presentacion:last-child {
  border-bottom: 1px solid var(--borde-tenue);
}
.catalogo-ficha-cerrar {
  position: absolute;
  top: 14px;
  right: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border-radius: var(--radio-pill, 999px);
  border: 1px solid var(--borde-tenue);
  background: var(--fondo);
}
.catalogo-ficha-cerrar:hover {
  background: var(--fondo-alterno);
}
@media (max-width: 759px) {
  .catalogo-ficha {
    width: 100vw;
    max-height: 100dvh;
    height: 100dvh;
    border-radius: 0;
  }
  .catalogo-ficha-cuerpo {
    height: 100%;
  }
  .catalogo-ficha-cuerpo {
    grid-template-columns: 1fr;
    align-content: start;
  }
  .catalogo-ficha-foto {
    min-height: 0;
    height: min(100vw, 48svh);
  }
}`;
