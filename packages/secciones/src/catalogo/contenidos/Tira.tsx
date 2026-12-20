import { ETIQUETAS_DE_TIPO, anclaDe } from "@axs/cms-client/claves";
import type { ReactNode } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Reveal } from "../../basicos/Reveal";
import { PistaDeLaTira } from "../galeria/PistaDeLaTira";
import { HojaDeLasPiezas, PiezaDeContenido, SECCION, TituloYBajada, idDelTitulo, piezasQueSeVen, type SeccionDeContenidos } from "./partes";

/**
 * Los contenidos en tira (diseño, sección 8.6): una fila horizontal de portadas 9:16, cada una con el título y el ícono de su red
 * debajo, como la galería en tira. Es la misma pista (`PistaDeLaTira`: desplazamiento nativo con `scroll-snap`, se ve el borde de
 * la siguiente, dos botones que llaman a `scrollBy` y que se esconden si todo entra), con las portadas más angostas. El título y
 * la bajada van en el encabezado de la pista; las portadas, del servidor.
 */
export function Tira({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeContenidos>): ReactNode {
  const ancla = anclaDe(seccion.tipo);
  const piezas = piezasQueSeVen(seccion.piezas);
  if (piezas.length === 0) return null;
  return (
    <section id={ancla} style={SECCION}>
      <HojaDeLasPiezas />
      <Reveal desplazamiento={14} duracion={0.7} style={{ maxWidth: 1240, margin: "0 auto" }}>
        <PistaDeLaTira idDelTitulo={idDelTitulo(ancla)} nombre={ETIQUETAS_DE_TIPO[seccion.tipo]} formato="vertical" encabezado={<TituloYBajada seccion={seccion} />}>
          {piezas.map((pieza, posicion) => (
            <PiezaDeContenido key={posicion} pieza={pieza} ajustes={ajustes} posicion={posicion} proporcion="9 / 16" />
          ))}
        </PistaDeLaTira>
      </Reveal>
    </section>
  );
}
