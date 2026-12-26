"use client";

import type { Ajustes, Producto } from "@axs/cms-client";
import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { useSeMueve } from "../../movimiento/seMueve";
import { Icono } from "../../basicos/Icono";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { hayLeyendaIlustrativa, LeyendaIlustrativa } from "../../basicos/LeyendaIlustrativa";
import { lineaDelPerfume } from "../../basicos/lineaDelPerfume";
import {
  datosDeLaPrueba,
  type DatosDeLaPrueba,
  NotasDelProducto,
  NotasSimplesDelProducto,
  ParaCuandoDelProducto,
  PresentacionesConConsulta,
  type SeccionConFicha,
} from "./DatosDelProducto";

/**
 * La ficha de un producto (diseño del molde de perfumerías, sección 6.1): un `<dialog>` nativo, modal, con la foto grande, la
 * descripción, las notas de salida, corazón y fondo, y cada presentación con su precio y su botón de consulta (WhatsApp con el
 * mensaje de la sección, DP5). Es `BotonDeAccion` `principal`: fondo `--acento-texto` y texto `--texto-sobre-acento` (D29).
 *
 * Con lo que suma el sitio de decants (diseño del sitio de decants, sección 10), cuando el producto lo tiene: las fotos van en una
 * columna (la foto 1, con su leyenda ilustrativa y el detalle debajo si está marcada, y la prueba 4:5 con su leyenda y el número de
 * botella; con prueba, la foto 1 marcada lleva solo «Imagen ilustrativa», sin el detalle que niega la botella que se ve al lado) y el texto en la otra; las notas simples bajo el nombre y «para cuándo» antes de la descripción. Un producto sin nada de
 * eso dibuja lo de siempre.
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
  seccion: SeccionConFicha;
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
  const titulo = useId();
  const linea = lineaDelPerfume(producto);
  const prueba = datosDeLaPrueba(producto, textos);
  const conLeyenda = hayLeyendaIlustrativa(producto, ajustes.textosDeFotos);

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
        <div className="catalogo-ficha-fotos" {...(prueba === null ? {} : { "data-con-prueba": "" })}>
          <div className="catalogo-ficha-primera">
            <div data-foto="" className="catalogo-ficha-foto">
              <ImagenOSilueta medio={producto.imagen} forma="cuadrada" motivo="producto" recorte />
            </div>
            {conLeyenda ? (
              <div className="catalogo-ficha-pie">
                <LeyendaIlustrativa textos={ajustes.textosDeFotos} conDetalle={prueba === null} />
              </div>
            ) : null}
          </div>
          {prueba === null ? null : <PruebaDelProducto prueba={prueba} />}
        </div>
        <div className="catalogo-ficha-datos">
          <p style={{ margin: 0, fontSize: 15, color: "var(--texto-secundario)" }}>{producto.casa}</p>
          <h2 id={titulo} style={NOMBRE}>
            {producto.nombre}
          </h2>
          <NotasSimplesDelProducto producto={producto} />
          {linea === null ? null : <p style={{ margin: "10px 0 0", fontSize: 14, color: "var(--texto-tenue)" }}>{linea}</p>}
          <ParaCuandoDelProducto producto={producto} rotulo={textos.paraCuando} />
          {producto.descripcion === null ? null : (
            <p data-descripcion="" style={DESCRIPCION}>
              {producto.descripcion}
            </p>
          )}
          <NotasDelProducto producto={producto} textos={textos} />
          <PresentacionesConConsulta producto={producto} seccion={seccion} ajustes={ajustes} />
        </div>
      </div>
    </dialog>
  );
}

/** La foto de prueba 4:5 con su leyenda debajo, fuera de la caja de la foto. */
function PruebaDelProducto({ prueba }: { prueba: DatosDeLaPrueba }): ReactNode {
  const { foto, frase, botella } = prueba;
  return (
    <figure data-prueba="" className="catalogo-ficha-prueba">
      <div data-foto-de-prueba="" style={{ aspectRatio: "4 / 5", overflow: "hidden", background: "var(--superficie)" }}>
        <ImagenOSilueta medio={foto} forma="retrato" motivo="producto" recorte />
      </div>
      {frase === null && botella === null ? null : (
        <figcaption className="catalogo-ficha-pie">
          {frase === null ? null : <span style={{ display: "block", fontSize: 14, lineHeight: 1.45, color: "var(--texto-secundario)", textWrap: "pretty" }}>{frase}</span>}
          {botella === null ? null : (
            <span style={{ display: "block", marginTop: frase === null ? 0 : 4, fontSize: 15, fontWeight: 600, fontVariantNumeric: "tabular-nums", color: "var(--texto)" }}>{botella}</span>
          )}
        </figcaption>
      )}
    </figure>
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

/*
 * La ficha encima de todo, con la página velada por su propio fondo y separada de él por su sombra tintada (P6 de la revisión
 * final: velada con `--texto`, una paleta oscura quedaba gris), y una entrada corta de opacidad y `transform` (`data-entra`, solo
 * si `useSeMueve` dice que se mueve). En el celular, la foto arriba y los datos debajo; en escritorio, lado a lado.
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
  background: color-mix(in srgb, var(--fondo) 84%, transparent);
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
.catalogo-ficha-fotos,
.catalogo-ficha-primera {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.catalogo-ficha-primera {
  flex: 1 1 auto;
}
.catalogo-ficha-foto {
  flex: 1 1 auto;
  min-height: min(490px, 60dvh);
  overflow: hidden;
  background: var(--superficie);
}
.catalogo-ficha-pie {
  padding: 12px clamp(20px, 3vw, 32px) 16px;
}
.catalogo-ficha-prueba {
  margin: 0;
}
/* Con la prueba, las dos fotos van lado a lado en la columna de las fotos (la foto 1 cuadrada y la prueba 4:5, cada una con su
   leyenda debajo): así la prueba se ve sin recorrer la ficha. En el celular van de arriba abajo, a todo el ancho. */
.catalogo-ficha-fotos[data-con-prueba] {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
  align-items: start;
  gap: 12px;
  padding: clamp(16px, 2vw, 24px);
}
.catalogo-ficha-fotos[data-con-prueba] .catalogo-ficha-foto {
  flex: none;
  min-height: 0;
  aspect-ratio: 1 / 1;
}
.catalogo-ficha-fotos[data-con-prueba] .catalogo-ficha-pie {
  padding: 12px 0 0;
}
.catalogo-ficha-fotos[data-con-prueba] .catalogo-ficha-foto,
.catalogo-ficha-fotos[data-con-prueba] [data-foto-de-prueba] {
  border-radius: var(--radio-sm, 12px);
}
@media (min-width: 1024px) {
  .catalogo-ficha-cuerpo:has([data-con-prueba]) {
    grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr);
  }
}
@media (min-width: 760px) and (max-width: 1023px) {
  .catalogo-ficha-cuerpo:has([data-con-prueba]) {
    grid-template-columns: 1fr;
  }
}
[data-para-cuando] [data-valor]::first-letter {
  text-transform: uppercase;
}
[data-para-cuando] [data-separador]::before {
  content: "·";
}
.catalogo-ficha-datos {
  padding: clamp(28px, 4vw, 52px);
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
  .catalogo-ficha-fotos[data-con-prueba] {
    grid-template-columns: 1fr;
    gap: 20px;
    padding: 0;
  }
  .catalogo-ficha-fotos[data-con-prueba] .catalogo-ficha-foto {
    height: min(100vw, 40svh);
    aspect-ratio: auto;
  }
  .catalogo-ficha-fotos[data-con-prueba] .catalogo-ficha-foto,
  .catalogo-ficha-fotos[data-con-prueba] [data-foto-de-prueba] {
    border-radius: 0;
  }
  .catalogo-ficha-pie,
  .catalogo-ficha-fotos[data-con-prueba] .catalogo-ficha-pie {
    padding: 12px 28px 16px;
  }
}`;
