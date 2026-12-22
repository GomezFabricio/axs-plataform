"use client";

import { ETIQUETAS_DE_TIPO, anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeDestacados } from "@axs/cms-client";
import { useId, type ReactNode } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { FichaDeProducto } from "../catalogo/FichaDeProducto";
import { useFicha } from "../catalogo/partes";
import { ANCHO, Encabezado, EstiloDelCatalogo, SECCION } from "../catalogo/piezas";
import { TarjetaDeProducto } from "../catalogo/TarjetaDeProducto";
import { idDelTitulo } from "../galeria/partes";
import { PistaDeLaTira } from "../galeria/PistaDeLaTira";

/**
 * Los destacados en tira (diseño del molde de perfumerías, sección 6.2, familia `tira`): una fila horizontal de fotos 4:5, cada
 * una con su casa, su nombre y su precio debajo, en la misma pista que la galería en tira (desplazamiento nativo con
 * `scroll-snap`, y botones solo para el mouse). Con cuatro caben en el ancho de una pantalla de escritorio; en el celular se
 * arrastra, y se ve el borde del siguiente. Desde la tableta, un producto sí y otro no baja un poco, para que la fila no sea una
 * regla de fotos iguales.
 *
 * Tocar un producto abre su ficha, la del catálogo, con los textos de la sección. Solo el título entra con `Reveal`: los
 * productos y sus precios se ven sin JavaScript (D47). La primera foto pide ya; las demás, cuando se acercan.
 */
export function Tira({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeDestacados>): ReactNode {
  const ficha = useFicha();
  const prefijo = useId();
  if (seccion.productos.length === 0) return null;
  const ancla = anclaDe(seccion.tipo);
  const titulo = idDelTitulo(ancla);

  return (
    <section id={ancla} className="destacados-tira" style={SECCION}>
      <EstiloDelCatalogo />
      <style href="axs-destacados-tira" precedence="default">
        {ESTILO_DE_LA_TIRA}
      </style>
      <div style={ANCHO}>
        <PistaDeLaTira idDelTitulo={titulo} nombre={ETIQUETAS_DE_TIPO[seccion.tipo]} encabezado={<Encabezado seccion={seccion} id={titulo} sinAire />}>
          {seccion.productos.map((producto, indice) => (
            <figure key={producto.id} data-producto={producto.id}>
              <TarjetaDeProducto
                producto={producto}
                prefijo={prefijo}
                proporcion="4 / 5"
                carga={indice === 0 ? undefined : "lazy"}
                tono={indice % 2 === 0 ? "acento" : "superficie"}
                textosDePrecios={ajustes.textosDePrecios}
                textosDeFotos={ajustes.textosDeFotos}
                alAbrir={(boton) => ficha.abrir(producto, boton)}
              />
            </figure>
          ))}
        </PistaDeLaTira>
      </div>
      {ficha.abierto === null ? null : <FichaDeProducto producto={ficha.abierto} seccion={seccion} ajustes={ajustes} alCerrar={ficha.cerrar} />}
    </section>
  );
}

/*
 * Con cuatro destacados la pista entra entera en una pantalla ancha: cada foto mide una cuarta parte del ancho menos los
 * espacios (la tira de la galería, en cambio, tiene un ancho fijo y se recorre). El desnivel entre una foto y la siguiente va en
 * el `padding` de la figura, que la pista no recorta.
 */
const ESTILO_DE_LA_TIRA = `@media (min-width: 1024px) {
  .destacados-tira .galeria-tira-pista > figure {
    flex-basis: clamp(220px, calc((100% - 3 * clamp(12px, 1.4vw, 20px)) / 4), 320px);
  }
}
@media (min-width: 720px) {
  .destacados-tira .galeria-tira-pista > figure:nth-child(even) {
    padding-top: clamp(20px, 3vw, 44px);
  }
}`;
