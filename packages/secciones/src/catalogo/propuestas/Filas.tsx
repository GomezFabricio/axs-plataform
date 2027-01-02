import { anclaDe } from "@axs/cms-client/claves";
import type { ReactNode } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Reveal } from "../../basicos/Reveal";
import { ANCHO, BotonDeLaPropuesta, Descripcion, Encabezado, HojaDeLasPropuestas, Incluye, Nombre, PrecioDeLaPropuesta, SECCION, idDelTitulo, type SeccionDePropuestas } from "./partes";

/**
 * Las propuestas como tabla editorial (diseño, sección 8.5): cada una es una fila con el nombre y la descripción a la izquierda, lo
 * que incluye al medio y el precio y el botón a la derecha, con líneas finas entre filas. Sin tarjetas. La que va destacada se
 * distingue por su fondo (`--superficie`) y por su botón principal; en el celular cada fila es una columna: primero el nombre, después
 * lo que incluye y al final el precio con su botón.
 */
export function Filas({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDePropuestas>): ReactNode {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={idDelTitulo(ancla)} style={SECCION}>
      <HojaDeLasPropuestas />
      <div style={ANCHO}>
        <Encabezado seccion={seccion} />
        <ul role="list" className="propuestas-filas" style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {seccion.propuestas.map((propuesta, posicion) => (
            <li
              key={posicion}
              data-fila=""
              {...(propuesta.destacada ? { "data-destacada": "" } : {})}
              style={{
                margin: 0,
                padding: 0,
                // El fondo de la destacada sale hacia los costados lo que mide su aire, así su texto queda alineado con el de las demás filas.
                ...(propuesta.destacada
                  ? { background: "var(--superficie)", borderRadius: "var(--radio-lg, 20px)", padding: "0 clamp(16px,2.4vw,32px)", margin: "0 calc(-1 * clamp(16px,2.4vw,32px))" }
                  : {}),
              }}
            >
              <Reveal desplazamiento={14} duracion={0.7} delay={Math.min(posicion, 5) * 0.07}>
                <div className="propuestas-fila-completa" style={{ padding: "clamp(24px,3vw,36px) 0" }}>
                  <div data-parte="texto" style={{ minWidth: 0 }}>
                    <Nombre propuesta={propuesta} tamano="clamp(22px,2.2vw,28px)" />
                    <Descripcion propuesta={propuesta} />
                  </div>
                  <div data-parte="incluye" style={{ minWidth: 0 }}>
                    <Incluye propuesta={propuesta} />
                  </div>
                  <div data-parte="precio" className="propuestas-lugar-del-precio" style={{ minWidth: 0 }}>
                    <PrecioDeLaPropuesta propuesta={propuesta} ajustes={ajustes} tamano="clamp(22px,2.2vw,28px)" />
                    <BotonDeLaPropuesta propuesta={propuesta} ajustes={ajustes} />
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
