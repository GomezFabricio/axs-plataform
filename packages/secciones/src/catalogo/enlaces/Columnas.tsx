import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDe } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Encabezado, FilaDeEnlace, HojaDeLosEnlaces, SECCION, idDelTitulo } from "./partes";

/**
 * Los enlaces en columnas (diseño, sección 8.3): para quien tiene muchos. En escritorio, dos columnas de filas compactas que
 * se leen de arriba abajo; en el celular, una. El título va a la izquierda, sobre las dos. Con un solo enlace queda una fila
 * centrada de 560 px, como la lista: una columna sola a medio ancho se vería desparejada.
 */
export function Columnas({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDe<"enlaces">>) {
  const ancla = anclaDe(seccion.tipo);
  const columnas = seccion.enlaces.length > 1 ? 2 : 1;
  const ancho = columnas === 2 ? 980 : 560;
  return (
    <section id={ancla} aria-labelledby={seccion.titulo === null ? undefined : idDelTitulo(ancla)} style={SECCION}>
      <HojaDeLosEnlaces />
      <div style={{ maxWidth: ancho, margin: "0 auto" }}>
        <Encabezado seccion={seccion} alineacion={columnas === 2 ? "left" : "center"} />
      </div>
      <ul role="list" className="axs-enlaces-lista" data-columnas={columnas} style={{ maxWidth: ancho, margin: "0 auto", padding: 0, listStyle: "none" }}>
        {seccion.enlaces.map((enlace, posicion) => (
          <FilaDeEnlace key={posicion} enlace={enlace} ajustes={ajustes} posicion={posicion} />
        ))}
      </ul>
    </section>
  );
}
