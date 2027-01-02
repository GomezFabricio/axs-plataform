"use client";

import { anclaDe } from "@axs/cms-client/claves";
import type { Producto, SeccionDeDestacados } from "@axs/cms-client";
import { useId, type CSSProperties, type ReactNode } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { hayLeyendaIlustrativa, LeyendaIlustrativa } from "../../basicos/LeyendaIlustrativa";
import { lineaDelPerfume } from "../../basicos/lineaDelPerfume";
import { Precio } from "../../basicos/Precio";
import { NotasDelProducto, PresentacionesConConsulta } from "../catalogo/DatosDelProducto";
import { FichaDeProducto } from "../catalogo/FichaDeProducto";
import { useFicha } from "../catalogo/partes";
import { ANCHO, Encabezado, EstiloDelCatalogo, SECCION, tieneMarca, tieneNombre } from "../catalogo/piezas";

/**
 * Los destacados con un protagonista (diseño del molde de perfumerías, sección 6.2, familia `imagenYTexto`): el primero que
 * eligió el cliente, grande, con su foto 4:5 a la izquierda y a la derecha la casa, el nombre, la descripción, las notas y cada
 * presentación con su precio y su botón de consulta; los demás, hasta tres, en una fila compacta debajo. Es asimétrico a
 * propósito: uno manda y los otros acompañan, sin tarjetas.
 *
 * El protagonista ya dice todo del producto y no abre ninguna ficha; los de la fila sí, la misma del catálogo, con los textos de
 * la sección. Un solo destacado es el protagonista sin fila. Lo que busca el visitante se ve sin JavaScript (D47): solo el título
 * entra con `Reveal`. La foto del protagonista pide ya; las de la fila, cuando se acercan.
 *
 * La leyenda de una foto ilustrativa va debajo de la caja de la foto, fuera de ella. La foto y su leyenda comparten una columna de
 * la grilla solo cuando hay leyenda: sin ella la caja de la foto es el elemento de la grilla de siempre (un contenedor de más movía
 * un texto por menos de un píxel en el celular).
 */
export function Protagonista({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeDestacados>): ReactNode {
  const ficha = useFicha();
  const prefijo = useId();
  const [principal, ...otros] = seccion.productos;
  if (principal === undefined) return null;
  const linea = lineaDelPerfume(principal);
  const foto = (
    <div data-foto="" style={{ aspectRatio: "4 / 5", overflow: "hidden", borderRadius: "var(--radio-lg, 20px)", background: "var(--superficie)" }}>
      <ImagenOSilueta medio={principal.imagen} forma="retrato" motivo="producto" recorte tono="acento" />
    </div>
  );

  return (
    <section id={anclaDe(seccion.tipo)} style={SECCION}>
      <EstiloDelCatalogo />
      <style href="axs-destacados-protagonista" precedence="default">
        {ESTILO_DEL_PROTAGONISTA}
      </style>
      <div style={ANCHO}>
        <Encabezado seccion={seccion} />
        <article data-protagonista="" className="destacados-protagonista">
          {hayLeyendaIlustrativa(principal, ajustes.textosDeFotos) ? (
            <div>
              {foto}
              <LeyendaIlustrativa textos={ajustes.textosDeFotos} />
            </div>
          ) : (
            foto
          )}
          <div className="destacados-datos">
            {tieneMarca(principal) ? <p style={{ margin: 0, fontSize: 15, color: "var(--texto-secundario)" }}>{principal.casa}</p> : null}
            <h3 data-nombre="" style={NOMBRE}>
              {principal.nombre}
            </h3>
            {linea === null ? null : <p style={{ margin: "10px 0 0", fontSize: 14, color: "var(--texto-tenue)" }}>{linea}</p>}
            {principal.descripcion === null ? null : <p style={DESCRIPCION}>{principal.descripcion}</p>}
            <NotasDelProducto producto={principal} textos={seccion.textos} />
            <PresentacionesConConsulta producto={principal} seccion={seccion} ajustes={ajustes} />
          </div>
        </article>
        {otros.length === 0 ? null : (
          <ul data-fila-compacta="" className="destacados-fila">
            {otros.map((producto, posicion) => (
              <li key={producto.id} data-producto={producto.id}>
                <ProductoCompacto producto={producto} prefijo={prefijo} tono={posicion % 2 === 0 ? "superficie" : "acento"} textosDePrecios={ajustes.textosDePrecios} textosDeFotos={ajustes.textosDeFotos} alAbrir={(boton) => ficha.abrir(producto, boton)} />
              </li>
            ))}
          </ul>
        )}
      </div>
      {ficha.abierto === null ? null : <FichaDeProducto producto={ficha.abierto} seccion={seccion} ajustes={ajustes} alCerrar={ficha.cerrar} />}
    </section>
  );
}

/**
 * Un destacado de la fila: su foto 4:5 chica a la izquierda y, al lado, la casa, el nombre y el precio de su primera presentación.
 * La foto chica mide unos 80 px y la leyenda de una foto ilustrativa no entra debajo: va al costado, al final de los datos, fuera
 * de la caja de la foto y como descripción del botón. Sin marca (un comercio), no hay línea de la casa y el botón se nombra con el
 * nombre; una presentación sin nombre deja solo el precio.
 */
function ProductoCompacto({
  producto,
  prefijo,
  tono,
  textosDePrecios,
  textosDeFotos,
  alAbrir,
}: {
  producto: Producto;
  prefijo: string;
  tono: "acento" | "superficie";
  textosDePrecios: PropiedadesDeSeccion<SeccionDeDestacados>["ajustes"]["textosDePrecios"];
  textosDeFotos: PropiedadesDeSeccion<SeccionDeDestacados>["ajustes"]["textosDeFotos"];
  alAbrir: (boton: HTMLButtonElement) => void;
}): ReactNode {
  const casa = `${prefijo}-${producto.id}-casa`;
  const nombre = `${prefijo}-${producto.id}-nombre`;
  const leyenda = `${prefijo}-${producto.id}-leyenda`;
  const conLeyenda = hayLeyendaIlustrativa(producto, textosDeFotos);
  const primera = producto.presentaciones[0]!;
  const conMarca = tieneMarca(producto);
  return (
    <button
      type="button"
      className="catalogo-control catalogo-producto destacados-compacto"
      aria-haspopup="dialog"
      aria-labelledby={conMarca ? `${casa} ${nombre}` : nombre}
      aria-describedby={conLeyenda ? leyenda : undefined}
      onClick={(evento) => alAbrir(evento.currentTarget)}
    >
      <span data-foto="" style={{ display: "block", aspectRatio: "4 / 5", overflow: "hidden", borderRadius: "var(--radio-sm, 12px)", background: "var(--superficie)" }}>
        <ImagenOSilueta medio={producto.imagen} forma="retrato" motivo="producto" recorte carga="lazy" tono={tono} />
      </span>
      <span style={{ display: "block", minWidth: 0 }}>
        {conMarca ? (
          <span id={casa} style={{ display: "block", fontSize: 13, lineHeight: 1.4, color: "var(--texto-secundario)" }}>
            {producto.casa}
          </span>
        ) : null}
        <span id={nombre} data-nombre="" style={{ display: "block", marginTop: conMarca ? 4 : 0, fontFamily: "var(--fuente-titulos)", fontSize: "clamp(20px,1.8vw,24px)", lineHeight: 1.15, color: "var(--texto)" }}>
          {producto.nombre}
        </span>
        <span style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "4px 10px", marginTop: 10, fontSize: 15, fontVariantNumeric: "tabular-nums" }}>
          <Precio precio={primera.precio} textos={textosDePrecios} />
          {tieneNombre(primera.etiqueta) ? <span style={{ fontSize: 13, color: "var(--texto-tenue)" }}>{primera.etiqueta}</span> : null}
        </span>
        {conLeyenda ? <LeyendaIlustrativa textos={textosDeFotos} como="span" id={leyenda} /> : null}
      </span>
    </button>
  );
}

const NOMBRE: CSSProperties = {
  margin: "6px 0 0",
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 500,
  fontSize: "clamp(34px,4.2vw,56px)",
  lineHeight: 1.03,
  letterSpacing: "-.01em",
  color: "var(--texto)",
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
 * El protagonista en dos columnas (la foto un poco más angosta que los datos) y, debajo, la fila de los demás con filetes finos
 * entre uno y otro y no tarjetas. En el celular, todo en una columna: la foto, los datos y la fila en lista.
 */
const ESTILO_DEL_PROTAGONISTA = `.destacados-protagonista {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
  gap: clamp(32px, 6vw, 96px);
  align-items: center;
}
.destacados-fila {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: clamp(48px, 6vw, 88px) 0 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--borde-tenue);
}
.destacados-fila > li {
  padding: clamp(20px, 2.4vw, 32px) clamp(16px, 2.4vw, 32px) 0 0;
}
.destacados-fila > li + li {
  padding-left: clamp(16px, 2.4vw, 32px);
  border-left: 1px solid var(--borde-tenue);
}
.catalogo-producto.destacados-compacto {
  display: grid;
  grid-template-columns: clamp(72px, 7vw, 96px) minmax(0, 1fr);
  gap: 20px;
  align-items: start;
}
@media (max-width: 759px) {
  .destacados-protagonista {
    grid-template-columns: minmax(0, 1fr);
  }
  .destacados-fila {
    grid-template-columns: minmax(0, 1fr);
  }
  .destacados-fila > li {
    padding: 20px 0;
  }
  .destacados-fila > li + li {
    padding-left: 0;
    border-left: 0;
    border-top: 1px solid var(--borde-tenue);
  }
}`;
