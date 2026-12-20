import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeLocal } from "@axs/cms-client";
import { useId, type ReactNode } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { ANCHO, Encabezado, SECCION } from "../catalogo/piezas";
import { Direccion, ESTILO_DEL_LOCAL, Referencia, TablaDeHorarios } from "./partes";

/**
 * El local sin foto (diseño del molde de perfumerías, sección 6.4, familia `datos`): la dirección grande, en la tipografía de los
 * títulos, y debajo, separados por una línea fina, los horarios en una tabla y el botón del mapa. Es una variante de datos: nunca
 * dibuja una foto, tampoco su silueta. Lo publicado trae `imagen: null` en esta variante (el CMS no la arma, D56) y una foto que
 * el contrato traiga igual se ignora: sería mostrar algo que el cliente eligió no mostrar.
 *
 * Solo el título entra con `Reveal`: la dirección y los horarios se ven sin JavaScript (D47).
 */
export function Datos({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeLocal>): ReactNode {
  const idDelTitulo = useId();
  return (
    <section id={anclaDe(seccion.tipo)} style={{ ...SECCION, background: "var(--superficie)" }}>
      <style href="axs-local" precedence="default">
        {ESTILO_DEL_LOCAL}
      </style>
      <div style={ANCHO}>
        <Encabezado seccion={{ titulo: seccion.titulo, bajada: null }} id={idDelTitulo} />
        <Direccion direccion={seccion.direccion} tamano="clamp(30px,5.2vw,72px)" />
        <Referencia referencia={seccion.referencia} />
        <div className="local-datos-fila">
          <TablaDeHorarios horarios={seccion.horarios} idDelTitulo={idDelTitulo} />
          <BotonDeAccion boton={seccion.boton} ajustes={ajustes} variante="principal" />
        </div>
      </div>
    </section>
  );
}
