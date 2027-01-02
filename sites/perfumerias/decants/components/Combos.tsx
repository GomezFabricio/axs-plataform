import { anclaDe } from "@axs/cms-client/claves";
import type { Accion, Ajustes, Combo, SeccionDe } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { hayArchivo, mensajeDeConsultaDeCombo } from "@axs/secciones/acciones";
import { BotonDeAccion, ImagenOSilueta, Precio, Reveal } from "@axs/secciones/basicos";
import type { CSSProperties, ReactNode } from "react";
import { ANCHO, BOTON_QUE_SE_ACHICA, Encabezado, cajaDeLaSeccion, idDelTitulo } from "./partesDeSeccion";

type SeccionDeCombos = SeccionDe<"decantsCombos">;

/**
 * La hoja de «Combos» (los estilos en línea no admiten consultas de medios; React 19 sube este `<style>` al `<head>` una sola vez):
 * - El combo grande: con foto, dos columnas (la foto 4:5 y el resto); sin foto, una sola, en un panel de ancho de lectura (la ocasión grande,
 *   los perfumes y el precio, uno debajo del otro): con un solo hijo, una segunda columna quedaría vacía. Debajo de 860 px, una sola
 *   también con foto.
 * - Las filas de los demás: una línea fina entre ellas y, en escritorio, tres columnas (el nombre con su ocasión, los perfumes, el
 *   precio con su botón); debajo de 860 px, una columna.
 */
const HOJA = `.combos-principal {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: clamp(28px, 5vw, 72px);
  align-items: center;
}
.combos-principal:not([data-con-foto]) {
  max-width: 760px;
}
.combos-principal[data-con-foto] {
  grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
}
.combos-fila {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 4fr) minmax(0, 3fr);
  gap: 16px clamp(24px, 4vw, 56px);
  align-items: start;
}
/* La fecha de vigencia de la promoción va en peso y tamaño de texto corrido: el seminegrita y el tamaño grande son del monto, no de la fecha que
   lo acompaña. «Precio» le escribe su tamaño en línea (85 % del contenedor, que es el del monto): el «!important» es lo único que se lo gana. */
.combos-precio [data-precio-hasta] {
  font-weight: 400;
  font-size: 15px !important;
  line-height: 1.4;
}
.combos-lugar-del-precio {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 16px;
  text-align: right;
}
@media (max-width: 859px) {
  .combos-principal,
  .combos-principal[data-con-foto],
  .combos-fila {
    grid-template-columns: minmax(0, 1fr);
  }
  .combos-foto {
    max-width: 420px;
  }
  .combos-lugar-del-precio {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    text-align: left;
  }
}`;

const TAMANO_DEL_PRECIO_GRANDE = "clamp(26px,2.8vw,34px)";
const TAMANO_DEL_PRECIO_CHICO = "clamp(22px,2.2vw,28px)";

const UNION = new Intl.ListFormat("es-AR", { type: "conjunction" });

/**
 * La acción de consultar un combo: con WhatsApp, el chat se abre con el mensaje de la sección y `{combo}` cambiado por el nombre del
 * combo; un enlace o una sección no llevan mensaje y quedan como están.
 */
function accionDelCombo(accion: Accion, plantilla: string, combo: string): Accion {
  return accion.tipo === "whatsapp" ? { ...accion, mensaje: mensajeDeConsultaDeCombo(plantilla, combo) } : accion;
}

/** El `id` del título (`<h3>`) del combo en esa posición: lo que describe a su botón «Consultar». */
function idDelCombo(posicion: number): string {
  return `${anclaDe("decantsCombos")}-combo-${posicion}`;
}

function BotonDelCombo({
  seccion,
  combo,
  ajustes,
  principal,
  posicion,
}: {
  seccion: SeccionDeCombos;
  combo: Combo;
  ajustes: Ajustes;
  principal: boolean;
  posicion: number;
}): ReactNode {
  return (
    <BotonDeAccion
      boton={{ texto: seccion.textos.consultar, accion: accionDelCombo(seccion.accion, seccion.mensajeDeConsulta, combo.nombre) }}
      ajustes={ajustes}
      variante={principal ? "principal" : "secundario"}
      estilo={BOTON_QUE_SE_ACHICA}
      descritoPor={idDelCombo(posicion)}
    />
  );
}

/** El precio del combo en el tamaño que pide su lugar: lo dibuja `Precio` (pesos sin decimales, el «A consultar» y la promoción del sitio). */
function PrecioDelCombo({ combo, ajustes, tamano }: { combo: Combo; ajustes: Ajustes; tamano: string }): ReactNode {
  return (
    <span className="combos-precio" style={{ fontSize: tamano, fontWeight: 600, lineHeight: 1.15, fontVariantNumeric: "lining-nums" }}>
      <Precio precio={combo.precio} textos={ajustes.textosDePrecios} />
    </span>
  );
}

/** Los tres perfumes del combo grande, cada uno con su casa, separados por una línea fina. */
function PerfumesDelCombo({ combo }: { combo: Combo }): ReactNode {
  return (
    <ul role="list" style={{ margin: 0, padding: 0, listStyle: "none" }}>
      {combo.productos.map((producto, posicion) => (
        <li
          key={posicion}
          data-perfume=""
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "baseline",
            columnGap: 12,
            padding: "12px 0",
            borderTop: "1px solid var(--borde-tenue)",
            borderBottom: posicion === combo.productos.length - 1 ? "1px solid var(--borde-tenue)" : undefined,
          }}
        >
          <span style={{ fontWeight: 600, fontSize: 17, lineHeight: 1.35, color: "var(--texto)" }}>{producto.nombre}</span>{" "}
          <span style={{ fontSize: 15, lineHeight: 1.35, color: "var(--texto-secundario)" }}>{producto.casa}</span>
        </li>
      ))}
    </ul>
  );
}

const NOMBRE_GRANDE: CSSProperties = {
  margin: 0,
  fontFamily: "var(--fuente-titulos)",
  fontWeight: 400,
  fontSize: "clamp(28px,3.2vw,40px)",
  lineHeight: 1.12,
  letterSpacing: "-.01em",
  color: "var(--texto)",
  textWrap: "balance",
};

const NOMBRE_CHICO: CSSProperties = { margin: 0, fontWeight: 600, fontSize: 16, lineHeight: 1.3, color: "var(--acento-texto)", textWrap: "balance" };

/**
 * El combo grande. Con foto, el nombre va en la fuente de títulos y la ocasión debajo, en el texto corrido. Sin foto, la ocasión es lo
 * que se lee: pasa a la fuente de títulos, grande, con el nombre como rótulo chico arriba (sección 8.3). El nombre es siempre el
 * título (`<h3>`) del combo.
 */
function ComboGrande({ seccion, combo, ajustes }: { seccion: SeccionDeCombos; combo: Combo; ajustes: Ajustes }): ReactNode {
  // La foto de un combo es opcional: sin ella (`null`) no hay silueta ni lugar guardado, y un archivo que ya no está tampoco la dibuja.
  const conFoto = combo.imagen !== null && hayArchivo(combo.imagen);
  return (
    <Reveal desplazamiento={14} duracion={0.7}>
      <article
        data-combo-principal=""
        {...(conFoto ? { "data-con-foto": "" } : {})}
        className="combos-principal"
        style={{ background: "var(--superficie)", borderRadius: "var(--radio-lg, 20px)", padding: "clamp(20px,3.4vw,48px)" }}
      >
        {conFoto ? (
          <div
            data-foto=""
            className="combos-foto"
            style={{
              position: "relative",
              aspectRatio: "4 / 5",
              borderRadius: "var(--radio-lg, 20px)",
              // `clip` y no `hidden`: `hidden` vuelve la caja una de scroll y rompe lo `sticky` del lujo (`tests/sticky.test.tsx`).
              overflow: "clip",
              background: "var(--fondo-tenido)",
            }}
          >
            <ImagenOSilueta medio={combo.imagen} forma="retrato" motivo="foto" recorte carga="lazy" />
          </div>
        ) : null}

        <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: conFoto ? 12 : 18 }}>
            <h3 id={idDelCombo(0)} style={conFoto ? NOMBRE_GRANDE : NOMBRE_CHICO}>{combo.nombre}</h3>
            <p
              data-ocasion=""
              style={
                conFoto
                  ? { margin: 0, fontSize: "clamp(16px,1.5vw,18px)", lineHeight: 1.55, color: "var(--texto-secundario)", textWrap: "pretty" }
                  : { ...NOMBRE_GRANDE, fontSize: "clamp(28px,3.8vw,46px)", lineHeight: 1.14, textWrap: "pretty" }
              }
            >
              {combo.ocasion}
            </p>
          </div>
          <PerfumesDelCombo combo={combo} />
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "16px 24px" }}>
            <PrecioDelCombo combo={combo} ajustes={ajustes} tamano={TAMANO_DEL_PRECIO_GRANDE} />
            <BotonDelCombo seccion={seccion} combo={combo} ajustes={ajustes} principal posicion={0} />
          </div>
        </div>
      </article>
    </Reveal>
  );
}

/** Un combo de los demás, en una fila (`posicion` cuenta desde el segundo combo): su nombre con la ocasión, los tres perfumes en una frase, y el precio con su botón. */
function FilaDeCombo({ seccion, combo, ajustes, posicion }: { seccion: SeccionDeCombos; combo: Combo; ajustes: Ajustes; posicion: number }): ReactNode {
  return (
    <li
      data-combo-fila=""
      style={{ margin: 0, padding: 0, borderTop: "1px solid var(--borde)" }}
    >
      <Reveal desplazamiento={14} duracion={0.7} delay={Math.min(posicion, 5) * 0.07}>
        <div className="combos-fila" style={{ padding: "clamp(24px,3vw,36px) 0" }}>
          <div style={{ minWidth: 0 }}>
            <h3 id={idDelCombo(posicion + 1)} style={{ ...NOMBRE_GRANDE, fontSize: 28, lineHeight: 1.15 }}>{combo.nombre}</h3>
            <p data-ocasion="" style={{ margin: "8px 0 0", maxWidth: "46ch", fontSize: 16, lineHeight: 1.5, color: "var(--texto-secundario)", textWrap: "pretty" }}>
              {combo.ocasion}
            </p>
          </div>
          <p data-perfumes="" style={{ margin: 0, minWidth: 0, fontSize: 16, lineHeight: 1.55, color: "var(--texto)", textWrap: "pretty" }}>
            {UNION.format(combo.productos.map((producto) => producto.nombre))}
          </p>
          <div className="combos-lugar-del-precio" style={{ minWidth: 0 }}>
            <PrecioDelCombo combo={combo} ajustes={ajustes} tamano={TAMANO_DEL_PRECIO_CHICO} />
            <BotonDelCombo seccion={seccion} combo={combo} ajustes={ajustes} principal={false} posicion={posicion + 1} />
          </div>
        </div>
      </Reveal>
    </li>
  );
}

/**
 * «Combos» (sección 8.3), la variante `porOcasion`: el primer combo grande y los demás en filas compactas debajo, nunca tres tarjetas
 * iguales en fila. Cada combo consulta por WhatsApp con su nombre. Sin ningún combo que entregar la sección no se dibuja: el CMS manda
 * la lista vacía (y la vista previa avisa), y un título suelto sin nada debajo no dice nada.
 *
 * Las fotos de los combos que no son el primero no se dibujan: las filas son de texto, y el primero es el que se muestra.
 */
export function Combos({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeCombos>): ReactNode {
  const [principal, ...demas] = seccion.combos;
  if (principal === undefined) return null;
  const ancla = anclaDe(seccion.tipo);

  return (
    <section id={ancla} aria-labelledby={idDelTitulo(ancla)} style={cajaDeLaSeccion()}>
      <style href="axs-combos" precedence="default">
        {HOJA}
      </style>
      <div style={ANCHO}>
        <Encabezado ancla={ancla} titulo={seccion.titulo} bajada={seccion.bajada} />
        <ComboGrande seccion={seccion} combo={principal} ajustes={ajustes} />
        {demas.length === 0 ? null : (
          <ul data-combo-filas="" role="list" style={{ margin: "clamp(40px,5vw,64px) 0 0", padding: 0, listStyle: "none", borderBottom: "1px solid var(--borde)" }}>
            {demas.map((combo, posicion) => (
              <FilaDeCombo key={posicion} seccion={seccion} combo={combo} ajustes={ajustes} posicion={posicion} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
