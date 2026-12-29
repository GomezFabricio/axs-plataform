import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDe } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { hayArchivo } from "../../archivos";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { ESTILO_DE_LOS_ENLACES_CON_FOTO } from "./conFoto.css";
import { idDelTitulo } from "./partes";

/** Desde cuántos caracteres un título o una bajada bajan de tamaño: los de la maqueta («Escribinos.», «Estamos en Formosa.») van grandes. */
const TITULO_LARGO = 24;
const BAJADA_LARGA = 60;

/** `sizes` de la foto: el 40 % de la pantalla en las dos columnas (desde 900 px) y todo el ancho en una. */
const TAMANOS_DE_LA_FOTO = "(min-width: 900px) 40vw, 100vw";

/**
 * Los enlaces con foto (tarea 12 del rediseño de los sitios, la sección «Escribinos.» de la maqueta aprobada `direccion-a-v5.html`,
 * familia `enlaces`). Sirve a cualquier sitio que ofrezca la variante; hoy la ofrece el molde de decants.
 *
 * - **El texto**: el título y la bajada, si los hay, y cada enlace como un botón (`BotonDeAccion`): el primero que escribió el cliente
 *   va lleno y los demás de borde, sin mirar `destacado` ni el ícono de la lista (los botones dibujan el de su acción). El de WhatsApp
 *   lleva su logo (`soloWhatsApp`); el que lleva a una sección o a otra página, ninguno.
 * - **La foto**, a la derecha en escritorio y después del texto en el celular, en una caja de 4:5 que existe antes de que llegue (carga en
 *   diferido) y que se acerca al entrar con `view()` (`conFoto.css.ts`). Sin foto en la vista previa, la silueta; con un archivo que ya
 *   no está, ni figura ni hueco: el texto va solo.
 *
 * No escribe la leyenda de las fotos ilustrativas: la foto de una sección no trae esa marca en el contrato (la regla de publicación
 * decide dónde se acepta una), y decants, que sí las usa en todo el sitio, no muestra leyenda (D8). Sin JavaScript se ve entera: no
 * hay nada que hidratar, y el movimiento es solo CSS.
 */
export function ConFoto({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDe<"enlaces">>) {
  const ancla = anclaDe(seccion.tipo);
  const hayFigura = seccion.imagen === null || hayArchivo(seccion.imagen);
  return (
    <section
      id={ancla}
      className="enlaces-foto"
      aria-labelledby={seccion.titulo === null ? undefined : idDelTitulo(ancla)}
      {...(seccion.titulo !== null && seccion.titulo.length > TITULO_LARGO ? { "data-titulo-largo": "" } : {})}
      {...(seccion.bajada !== null && seccion.bajada.length > BAJADA_LARGA ? { "data-bajada-larga": "" } : {})}
      style={{ fontFamily: "var(--fuente-texto)" }}
    >
      <style href="axs-enlaces-con-foto" precedence="default">
        {ESTILO_DE_LOS_ENLACES_CON_FOTO}
      </style>
      <div className="enlaces-foto-contenido" {...(hayFigura ? {} : { "data-sin-foto": "" })}>
        <div style={{ minWidth: 0 }}>
          {seccion.titulo === null ? null : (
            <h2 id={idDelTitulo(ancla)} className="enlaces-foto-titulo" style={{ fontFamily: "var(--fuente-titulos)" }}>
              {seccion.titulo}
            </h2>
          )}
          {seccion.bajada === null ? null : (
            <p className="enlaces-foto-bajada" style={{ fontFamily: "var(--fuente-titulos)" }}>
              {seccion.bajada}
            </p>
          )}
          <ul role="list" className="enlaces-foto-acciones">
            {seccion.enlaces.map((enlace, posicion) => (
              <li key={posicion} {...(posicion === 0 ? {} : { className: "enlaces-foto-secundario" })}>
                <BotonDeAccion
                  boton={{ texto: enlace.texto, accion: enlace.accion }}
                  ajustes={ajustes}
                  variante={posicion === 0 ? "principal" : "secundario"}
                  icono="soloWhatsApp"
                  tamano="grande"
                />
              </li>
            ))}
          </ul>
        </div>
        {hayFigura ? (
          <figure className="enlaces-foto-figura" data-foto="">
            {seccion.imagen === null ? (
              <ImagenOSilueta medio={null} forma="retrato" motivo="foto" recorte />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                className="enlaces-foto-imagen"
                src={seccion.imagen.url}
                alt={seccion.imagen.textoAlternativo}
                sizes={TAMANOS_DE_LA_FOTO}
                loading="lazy"
                decoding="async"
              />
            )}
          </figure>
        ) : null}
      </div>
    </section>
  );
}
