import type { Ajustes } from "@axs/cms-client";
import { BotonDeAccion } from "@axs/secciones/basicos";

// Copiado de `CabeceraGenerica` (`packages/secciones/src/basicos/CabeceraGenerica.tsx`) con el logotipo propio del sitio (D30, sección
// 14 del diseño): el comportamiento es el mismo (en el flujo de la página, sin menú, el botón de la cabecera a la derecha).

/**
 * El tamaño del nombre según su largo: hasta 18 caracteres, el de siempre; más largo, en el celular baja hasta 18 px, así los 30 que
 * acepta el campo entran en dos líneas al lado del botón. El serif de cartel se usa de 28 px para arriba (sección 13): el nombre
 * llega ahí en escritorio.
 */
function tamanoDelNombre(nombre: string): string {
  return nombre.length <= 18 ? "clamp(24px,2.6vw,30px)" : "clamp(18px,2.2vw,28px)";
}

/**
 * Lo que los estilos en línea no pueden decir: en escritorio el botón no se achica; debajo de 480 px se achica hasta la mitad de la
 * fila y parte su texto en dos líneas, con menos aire (el `!important` le gana al estilo en línea del botón). A diferencia de la
 * genérica, el nombre no se recorta a un número de líneas ni la cabecera tiene alto máximo: el descriptor va debajo del nombre y
 * ninguna línea se corta (tampoco hay `overflow`, que rompería lo `sticky` de las secciones: `tests/sticky.test.tsx`). El nombre más
 * largo (30 caracteres) baja de tamaño y entra en dos líneas al lado del botón.
 */
const HOJA = `[data-cabecera-decants] > [data-boton-de-accion] {
  flex-shrink: 0;
}
@media (max-width: 479px) {
  [data-cabecera-decants] > [data-boton-de-accion] {
    flex-shrink: 1;
    min-width: 0;
    max-width: 50%;
    padding: 10px 14px !important;
    gap: 8px !important;
  }
}`;

/**
 * La cabecera del sitio de decants (sección 14): con el logo cargado en el panel, la imagen; sin logo, el logotipo dibujado con el
 * nombre del sitio (`ajustes.nombre`) en la fuente de los títulos y en `--acento-texto`, con la gota final como un círculo en
 * `--acento` y, debajo, el descriptor del pie (`pie.descripcion`) en mayúsculas espaciadas y en `--texto-secundario`. Cambiar el nombre
 * o el descriptor es cambiar un texto del panel: no hace falta rediseñar nada. Ningún texto está escrito acá.
 *
 * Es lo primero que se ve en la página, antes de «Qué es un decant»: el descriptor del pie no dice «decant» (sección 15, la primera
 * vez que aparece se explica).
 */
export function Cabecera({ ajustes }: { ajustes: Ajustes }) {
  const { nombre, cabecera, pie } = ajustes;
  return (
    <header
      data-cabecera-decants=""
      style={{
        display: "flex",
        flexWrap: "nowrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        boxSizing: "border-box",
        padding: "clamp(12px,1.6vw,18px) clamp(20px,5vw,64px)",
      }}
    >
      {cabecera.logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- ningún componente usa `next/image` (D73): el logo llega con su dirección completa
        <img src={cabecera.logo.url} alt={cabecera.logo.textoAlternativo} style={{ display: "block", height: "auto", maxHeight: 48, maxWidth: "50%", width: "auto" }} />
      ) : (
        <div data-logotipo="" style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
          <span
            data-nombre=""
            style={{
              minWidth: 0,
              textWrap: "balance",
              overflowWrap: "anywhere",
              fontFamily: "var(--fuente-titulos)",
              fontWeight: 400,
              fontSize: tamanoDelNombre(nombre),
              lineHeight: 1.1,
              color: "var(--acento-texto)",
            }}
          >
            {nombre}
            <span
              data-gota=""
              aria-hidden="true"
              style={{ display: "inline-block", width: "0.2em", height: "0.2em", marginLeft: "0.08em", borderRadius: "50%", background: "var(--acento)" }}
            />
          </span>
          <span
            data-descriptor=""
            style={{
              fontFamily: "var(--fuente-texto)",
              fontSize: 11,
              fontWeight: 500,
              lineHeight: 1.3,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              // Con dos líneas, las parte parejas: sin esto, a 390 px el punto medio queda colgando al final de la primera.
              textWrap: "balance",
              color: "var(--texto-secundario)",
            }}
          >
            {pie.descripcion}
          </span>
        </div>
      )}
      <style href="axs-cabecera-decants" precedence="default">
        {HOJA}
      </style>
      <BotonDeAccion boton={cabecera.boton} ajustes={ajustes} variante="principal" />
    </header>
  );
}
