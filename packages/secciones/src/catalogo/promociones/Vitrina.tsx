import { anclaDe } from "@axs/cms-client/claves";
import type { Ajustes, Producto, SeccionDePromociones } from "@axs/cms-client";
import type { CSSProperties, ReactNode } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { hayLeyendaIlustrativa, LeyendaIlustrativa } from "../../basicos/LeyendaIlustrativa";
import { Precio } from "../../basicos/Precio";
import { accionDeConsulta } from "../../enlaces";
import { PresentacionesConConsulta, presentacionesEnPromocion } from "../catalogo/DatosDelProducto";
import { ANCHO, Encabezado, EnlaceDeConsulta, EstiloDelCatalogo, SECCION, tieneMarca, tieneNombre } from "../catalogo/piezas";

/**
 * Las promociones en vitrina (diseño del molde de perfumerías, sección 6.3, familia `galeria`): la primera promoción con su foto
 * grande y, al lado, las demás más chicas en una grilla que arranca más abajo, así los dos lados no se alinean. El precio va
 * siempre debajo de la foto, con el de antes tachado, el de ahora y el día en que vence (`Precio`), y nunca un porcentaje ni nada
 * encima de la imagen. La grande trae un botón de consulta por presentación en promoción; las chicas, el enlace con el ícono.
 *
 * Una sola promoción es la grande, sola y centrada. Sin ninguna no dibuja nada: la vista previa avisa y lo publicado no llega
 * vacío. Todo se ve sin JavaScript (D47): solo el título entra con `Reveal`. La foto grande pide ya; las demás, cuando se acercan.
 */
export function Vitrina({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDePromociones>): ReactNode {
  const [grande, ...resto] = seccion.productos;
  if (grande === undefined) return null;

  return (
    <section id={anclaDe(seccion.tipo)} style={SECCION}>
      <EstiloDelCatalogo />
      <style href="axs-promociones-vitrina" precedence="default">
        {ESTILO_DE_LA_VITRINA}
      </style>
      <div style={ANCHO}>
        <Encabezado seccion={seccion} />
        <div className="promociones-vitrina" {...(resto.length === 0 ? { "data-sola": "" } : {})}>
          <article data-destacada="" data-producto={grande.id} className="promociones-grande">
            <div data-foto="" style={{ aspectRatio: "4 / 5", overflow: "hidden", borderRadius: "var(--radio-lg, 20px)", background: "var(--superficie)" }}>
              <ImagenOSilueta medio={grande.imagen} forma="retrato" motivo="producto" recorte tono="acento" />
            </div>
            {hayLeyendaIlustrativa(grande, ajustes.textosDeFotos) ? <LeyendaIlustrativa textos={ajustes.textosDeFotos} /> : null}
            {tieneMarca(grande) ? <p style={{ margin: "24px 0 0", fontSize: 15, color: "var(--texto-secundario)" }}>{grande.casa}</p> : null}
            {/* Sin la línea de la casa, el nombre toma su lugar debajo de la foto. */}
            <h3 data-nombre="" style={tieneMarca(grande) ? NOMBRE_DE_LA_GRANDE : { ...NOMBRE_DE_LA_GRANDE, margin: "24px 0 0" }}>
              {grande.nombre}
            </h3>
            <PresentacionesConConsulta producto={grande} seccion={seccion} ajustes={ajustes} soloEnPromocion separacion={20} />
          </article>
          {resto.length === 0 ? null : (
            <ul data-resto="" className="promociones-resto">
              {resto.map((producto, indice) => (
                <li key={producto.id} data-producto={producto.id}>
                  <PromocionChica producto={producto} seccion={seccion} ajustes={ajustes} tono={indice % 2 === 0 ? "superficie" : "acento"} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * Una promoción chica: su foto 4:5, la casa, el nombre y, debajo, cada presentación en promoción con su precio y su consulta. Sin
 * marca (un comercio), el nombre toma el lugar de la casa; una opción sin nombre deja solo el precio.
 */
function PromocionChica({ producto, seccion, ajustes, tono }: { producto: Producto; seccion: SeccionDePromociones; ajustes: Ajustes; tono: "acento" | "superficie" }): ReactNode {
  return (
    <>
      <div data-foto="" style={{ aspectRatio: "4 / 5", overflow: "hidden", borderRadius: "var(--radio-sm, 12px)", background: "var(--superficie)" }}>
        <ImagenOSilueta medio={producto.imagen} forma="retrato" motivo="producto" recorte carga="lazy" tono={tono} />
      </div>
      {hayLeyendaIlustrativa(producto, ajustes.textosDeFotos) ? <LeyendaIlustrativa textos={ajustes.textosDeFotos} /> : null}
      {tieneMarca(producto) ? <p style={{ margin: "14px 0 0", fontSize: 13, lineHeight: 1.4, color: "var(--texto-secundario)" }}>{producto.casa}</p> : null}
      <p data-nombre="" style={{ margin: tieneMarca(producto) ? "4px 0 0" : "14px 0 0", fontFamily: "var(--fuente-titulos)", fontSize: "clamp(18px,1.6vw,21px)", lineHeight: 1.15, color: "var(--texto)" }}>
        {producto.nombre}
      </p>
      <ul style={{ margin: "10px 0 0", padding: 0, listStyle: "none" }}>
        {presentacionesEnPromocion(producto).map(({ etiqueta, precio }, posicion) => (
          // El contrato no pide etiquetas distintas: la posición es la clave.
          <li key={posicion} style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginTop: posicion === 0 ? 0 : 10 }}>
            <span style={{ display: "flex", flexDirection: "column", gap: 2, fontVariantNumeric: "tabular-nums" }}>
              {tieneNombre(etiqueta) ? <span style={{ fontSize: 13, color: "var(--texto-tenue)" }}>{etiqueta}</span> : null}
              <span style={{ fontSize: 15 }}>
                <Precio precio={precio} textos={ajustes.textosDePrecios} />
              </span>
            </span>
            <EnlaceDeConsulta
              accion={accionDeConsulta(seccion.accion, seccion.mensajeDeConsulta, { producto: producto.nombre, casa: producto.casa, presentacion: etiqueta })}
              ajustes={ajustes}
              consultar={seccion.textos.consultar}
              producto={producto.nombre}
              presentacion={etiqueta}
            />
          </li>
        ))}
      </ul>
    </>
  );
}

const NOMBRE_DE_LA_GRANDE: CSSProperties = {
  margin: "6px 0 0",
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 500,
  fontSize: "clamp(30px,3.4vw,44px)",
  lineHeight: 1.05,
  letterSpacing: "-.01em",
  color: "var(--texto)",
  textWrap: "balance",
};

/*
 * Doce columnas en escritorio: la grande ocupa las cinco primeras y las chicas, de la séptima en adelante, empezando más abajo que
 * la grande (así los dos lados no se alinean). Las chicas ocupan todo el ancho que tienen, en tantas columnas como
 * entren a 160 px o más: dos o tres según los productos y la pantalla. En el celular, la grande arriba y las chicas en dos
 * columnas debajo. Una sola promoción queda sola y centrada.
 */
const ESTILO_DE_LA_VITRINA = `.promociones-vitrina {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  column-gap: clamp(16px, 2vw, 28px);
  align-items: start;
}
.promociones-grande {
  grid-column: 1 / span 5;
}
.promociones-resto {
  grid-column: 7 / span 6;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  column-gap: clamp(16px, 2vw, 28px);
  row-gap: clamp(32px, 3.4vw, 48px);
  margin: clamp(32px, 7vw, 100px) 0 0;
  padding: 0;
  list-style: none;
}
.promociones-vitrina[data-sola] {
  grid-template-columns: minmax(0, 520px);
  justify-content: center;
}
.promociones-vitrina[data-sola] .promociones-grande {
  grid-column: 1;
}
@media (max-width: 719px) {
  .promociones-vitrina {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 40px;
  }
  .promociones-grande,
  .promociones-resto {
    grid-column: 1;
  }
  .promociones-resto {
    margin-top: 0;
  }
}`;
