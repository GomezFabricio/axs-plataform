import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeLocal } from "@axs/cms-client";
import { useId, type ReactNode } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { hayArchivo } from "../../archivos";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { ANCHO, Encabezado, SECCION } from "../catalogo/piezas";
import { Direccion, ESTILO_DEL_LOCAL, Referencia, TablaDeHorarios } from "./partes";

/**
 * El local con su foto (diseño del molde de perfumerías, sección 6.4, familia `imagenYTexto`): la foto del local, 3:2, y al lado
 * la dirección en la tipografía de los títulos, la referencia, los horarios en una tabla de líneas finas y el botón que abre el
 * mapa del teléfono. Sin tarjeta ni sombra: la sección va sobre la superficie y la foto, recortada, llena su caja.
 *
 * Solo el título entra con `Reveal`: lo que busca el visitante (dónde queda y cuándo abre) se ve sin JavaScript (D47). La foto
 * es perezosa: nunca está en la primera pantalla, y su caja ya tiene su proporción. Sin foto (la vista previa) dibuja la silueta
 * de un local; con un archivo ausente (D74) saca la figura y los datos quedan solos, en una columna.
 */
export function FotoYDatos({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeLocal>): ReactNode {
  const idDelTitulo = useId();
  const hayFoto = seccion.imagen === null || hayArchivo(seccion.imagen);
  return (
    <section id={anclaDe(seccion.tipo)} style={{ ...SECCION, background: "var(--superficie)" }}>
      <style href="axs-local" precedence="default">
        {ESTILO_DEL_LOCAL}
      </style>
      <div style={ANCHO}>
        <Encabezado seccion={{ titulo: seccion.titulo, bajada: null }} id={idDelTitulo} />
        <div className="local-foto-y-datos" data-sin-foto={hayFoto ? undefined : ""}>
          {hayFoto ? (
            <div data-foto="" style={{ aspectRatio: "3 / 2", overflow: "hidden", borderRadius: "var(--radio-lg, 20px)", background: "var(--fondo)" }}>
              <ImagenOSilueta medio={seccion.imagen} forma="paisaje" motivo="lugar" recorte carga="lazy" tono="acento" />
            </div>
          ) : null}
          <div data-datos="">
            <Direccion direccion={seccion.direccion} tamano="clamp(26px,2.8vw,38px)" />
            <Referencia referencia={seccion.referencia} />
            <div style={{ marginTop: "clamp(24px,3vw,36px)" }}>
              <TablaDeHorarios horarios={seccion.horarios} idDelTitulo={idDelTitulo} />
            </div>
            <div style={{ marginTop: "clamp(28px,3vw,40px)" }}>
              <BotonDeAccion boton={seccion.boton} ajustes={ajustes} variante="principal" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
