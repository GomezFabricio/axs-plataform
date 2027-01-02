import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDe } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Encabezado, FilaDeEnlace, HojaDeLosEnlaces, SECCION, idDelTitulo } from "./partes";

/**
 * Los enlaces en lista (diseño, sección 8.3): una columna centrada de hasta 560 px, la forma que el público ya conoce de las
 * páginas de enlaces. Cada enlace es una fila a lo ancho; el destacado va relleno, como el botón principal.
 */
export function Lista({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDe<"enlaces">>) {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={seccion.titulo === null ? undefined : idDelTitulo(ancla)} style={SECCION}>
      <HojaDeLosEnlaces />
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        <Encabezado seccion={seccion} alineacion="center" />
      </div>
      <ul role="list" className="axs-enlaces-lista" style={{ maxWidth: 560, margin: "0 auto", padding: 0, listStyle: "none" }}>
        {seccion.enlaces.map((enlace, posicion) => (
          <FilaDeEnlace key={posicion} enlace={enlace} ajustes={ajustes} posicion={posicion} />
        ))}
      </ul>
    </section>
  );
}
