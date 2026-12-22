import { anclaDe } from "@axs/cms-client/claves";
import type { Ajustes } from "@axs/cms-client";
import type { CSSProperties, ReactNode } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Reveal } from "../../basicos/Reveal";
import {
  ANCHO,
  BotonDeLaPropuesta,
  Descripcion,
  Encabezado,
  HojaDeLasPropuestas,
  Incluye,
  Nombre,
  PrecioDeLaPropuesta,
  SECCION,
  idDelTitulo,
  type PropuestaDeLaSeccion,
  type SeccionDePropuestas,
} from "./partes";

/** El ancho de un panel que está solo en la sección: el de una ficha, centrada, no el de toda la página. */
const ANCHO_DEL_PANEL_SOLO = 640;
/** El ancho de la lista cuando ninguna va destacada: una columna de filas, como una carta. */
const ANCHO_DE_LAS_FILAS = 880;

/**
 * Las propuestas con una destacada (diseño, sección 8.5): la destacada en un panel grande sobre `--superficie`, con lo que incluye y
 * su botón, y las demás como filas al costado (en escritorio) o debajo (en el celular): nombre, descripción corta y el precio a la
 * derecha. Así no son tres tarjetas iguales en fila. Sin destacada, todas son filas; con una sola propuesta, un panel centrado de
 * ancho medio. Las filas no muestran lo que incluyen: el panel es el lugar de lo largo.
 */
export function DestacadaYLista({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDePropuestas>): ReactNode {
  const ancla = anclaDe(seccion.tipo);
  const sola = seccion.propuestas.length === 1;
  const destacada = sola ? seccion.propuestas[0] : seccion.propuestas.find((propuesta) => propuesta.destacada);
  const filas = seccion.propuestas.filter((propuesta) => propuesta !== destacada);
  return (
    <section id={ancla} aria-labelledby={idDelTitulo(ancla)} style={SECCION}>
      <HojaDeLasPropuestas />
      <div style={ANCHO}>
        <Encabezado seccion={seccion} />
        {destacada === undefined ? (
          <ListaDeFilas filas={filas} ajustes={ajustes} style={{ maxWidth: ANCHO_DE_LAS_FILAS }} />
        ) : sola ? (
          <div data-centrado="" style={{ maxWidth: ANCHO_DEL_PANEL_SOLO, margin: "0 auto" }}>
            <Panel propuesta={destacada} ajustes={ajustes} />
          </div>
        ) : (
          <div className="propuestas-destacada">
            <Panel propuesta={destacada} ajustes={ajustes} />
            <ListaDeFilas filas={filas} ajustes={ajustes} />
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * El panel de la propuesta que se destaca: sobre la superficie, con la sombra tintada de las tarjetas y sin borde (un borde y una
 * sombra juntos son una tarjeta de plantilla). Su nombre, su descripción, lo que incluye y, al pie, el precio y el botón principal.
 */
function Panel({ propuesta, ajustes }: { propuesta: PropuestaDeLaSeccion; ajustes: Ajustes }): ReactNode {
  return (
    <Reveal desplazamiento={14} duracion={0.7}>
      <div
        data-panel=""
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 28,
          padding: "clamp(28px,3.6vw,48px)",
          borderRadius: "var(--radio-lg, 20px)",
          background: "var(--superficie)",
          boxShadow: "var(--sombra-card)",
        }}
      >
        <div>
          <Nombre propuesta={propuesta} tamano="clamp(26px,3vw,38px)" />
          <Descripcion propuesta={propuesta} />
        </div>
        <Incluye propuesta={propuesta} />
        {propuesta.precio === null && propuesta.boton === null ? null : (
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "16px 24px" }}>
            <PrecioDeLaPropuesta propuesta={propuesta} ajustes={ajustes} tamano="clamp(24px,2.6vw,32px)" />
            <BotonDeLaPropuesta propuesta={propuesta} ajustes={ajustes} principal />
          </div>
        )}
      </div>
    </Reveal>
  );
}

/**
 * Las demás propuestas: filas separadas por una línea fina, con el nombre y la descripción a la izquierda y el precio a la derecha;
 * debajo de 900 px, el precio va debajo del nombre (`propuestas-fila-corta`), así un precio largo no aplasta el nombre.
 */
function ListaDeFilas({ filas, ajustes, style }: { filas: readonly PropuestaDeLaSeccion[]; ajustes: Ajustes; style?: CSSProperties }): ReactNode {
  return (
    <ul role="list" style={{ margin: 0, padding: 0, listStyle: "none", ...style }}>
      {filas.map((propuesta, posicion) => (
        <li
          key={posicion}
          data-fila=""
          style={{ margin: 0, padding: 0, borderTop: "1px solid var(--borde-tenue)", ...(posicion === filas.length - 1 ? { borderBottom: "1px solid var(--borde-tenue)" } : {}) }}
        >
          <Reveal desplazamiento={14} duracion={0.7} delay={Math.min(posicion, 5) * 0.07}>
            <div className="propuestas-fila-corta" style={{ display: "grid", gap: "12px 24px", alignItems: "baseline", padding: "clamp(20px,2.4vw,28px) 0" }}>
              <div style={{ minWidth: 0 }}>
                <Nombre propuesta={propuesta} tamano="clamp(20px,2vw,24px)" />
                <Descripcion propuesta={propuesta} />
              </div>
              <PrecioDeLaPropuesta propuesta={propuesta} ajustes={ajustes} tamano="clamp(18px,1.8vw,22px)" />
              {propuesta.boton === null ? null : (
                <div style={{ gridColumn: "1 / -1" }}>
                  <BotonDeLaPropuesta propuesta={propuesta} ajustes={ajustes} />
                </div>
              )}
            </div>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
