import type { Ajustes, Seccion, TipoDeSeccion } from "@axs/cms-client";
import { anclaDe } from "@axs/cms-client/claves";
import { MOLDES } from "@axs/cms-client/moldes";
import { BotonDeAccion } from "@axs/secciones/basicos";
import { MarcaSobreElEstudio } from "./MarcaSobreElEstudio";

/** Hasta este largo el nombre va en el tamaño de la maqueta; más largo, baja de tamaño para entrar en dos líneas al lado del botón. */
const LARGO_DEL_NOMBRE_CORTO = 18;

/**
 * Cuántos caracteres pueden sumar los títulos del menú para que entre en una sola línea al lado del logotipo y del botón, desde la
 * pantalla más angosta que lo muestra (900 px). Los de la maqueta suman 27 y los del sitio de muestra 31. El panel deja escribir títulos
 * de hasta 60 (40 en las preguntas): un menú más largo no entra, y la cabecera va sin menú, como en el celular (D23 del rediseño).
 */
export const LARGO_MAXIMO_DEL_MENU = 36;

/** La curva de la maqueta para lo que cambia de color. */
const CURVA = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * La hoja de la cabecera (la de la maqueta `direccion-a-v5.html`): pegada arriba, con dos fondos uno encima del otro, el claro de la
 * página y el del estudio, que aparece cuando `<html>` lleva `data-sobre-estudio`
 * (`MarcaSobreElEstudio`). Sobre el estudio la cabecera redefine las variables de la paleta que usan el logotipo, el menú y el botón,
 * así el botón lleno se invierte con el texto en `--estudio`, nunca en `--acento` (M3): el acento de Noche es claro. El cambio es de
 * color, sin movimiento (L1): solo transicionan la opacidad y los colores, y con menos movimiento ni eso (`app/globals.css`). El fondo
 * claro es el del sitio, entero: la maqueta lo dejaba al 94 % con desenfoque, y sobre los últimos píxeles de la banda, que es justo
 * donde queda la cabecera después de saltar a «Los perfumes», el verde de abajo lo volvía gris (D24 del rediseño). El botón va sin la
 * sombra del acento, como en la maqueta.
 *
 * Ningún contenedor lleva `overflow`: rompería lo `sticky` de la cabecera y de las secciones (`tests/sticky.test.tsx`). El nombre más
 * largo (30 caracteres) baja de tamaño y entra en dos líneas. La fila mide como mínimo el alto de la hoja
 * (`--alto-minimo-de-cabecera`) y crece con su contenido; el alto que escribe `MarcaSobreElEstudio` al crecer (`--alto-de-cabecera`)
 * no se usa acá, así la cabecera puede volver a achicarse. En el celular el menú no se ve (la maqueta lo deja para la pantalla
 * ancha) y, debajo de 480 px, el botón se achica hasta la mitad de la fila y parte su texto en dos líneas (el `!important` le gana al
 * estilo en línea del botón), nunca por debajo de su palabra más larga: con un nombre largo a 360 px, «Escribinos» se salía del botón
 * y achica el logotipo, que parte sus líneas.
 */
const HOJA = `[data-cabecera-decants] {
  position: sticky;
  top: 0;
  z-index: var(--capa-cabecera, 10);
  isolation: isolate;
  font-family: var(--fuente-texto);
  --sombra-acento: none;
}
[data-cabecera-decants]::before,
[data-cabecera-decants]::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  transition: opacity 0.35s ${CURVA};
}
[data-cabecera-decants]::before {
  background: var(--fondo);
  border-bottom: 1px solid var(--borde-tenue);
}
[data-cabecera-decants]::after {
  background: var(--estudio);
  border-bottom: 1px solid var(--borde-sobre-estudio);
  opacity: 0;
}
html[data-sobre-estudio] [data-cabecera-decants] {
  --acento-texto: var(--texto-sobre-estudio);
  --texto-secundario: var(--texto-sobre-estudio-secundario);
  --texto-sobre-acento: var(--estudio);
}
html[data-sobre-estudio] [data-cabecera-decants]::before {
  opacity: 0;
}
html[data-sobre-estudio] [data-cabecera-decants]::after {
  opacity: 1;
}
[data-cabecera-decants] .cabecera-decants-fila {
  display: flex;
  align-items: center;
  gap: 2rem;
  box-sizing: border-box;
  max-width: var(--ancho-del-contenido, 1360px);
  min-height: var(--alto-minimo-de-cabecera);
  margin-inline: auto;
  padding-block: 8px;
  padding-inline: var(--margen, 20px);
}
[data-cabecera-decants] [data-logotipo] {
  display: grid;
  gap: 1px;
  min-width: 0;
  margin-right: auto;
  color: inherit;
  text-decoration: none;
  border-radius: 2px;
}
[data-cabecera-decants] [data-logotipo] img {
  display: block;
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: 48px;
}
[data-cabecera-decants] [data-nombre] {
  font-family: var(--fuente-titulos);
  font-weight: 640;
  font-size: 1.625rem;
  line-height: 1;
  letter-spacing: -0.01em;
  color: var(--acento-texto);
  text-wrap: balance;
  overflow-wrap: anywhere;
  transition: color 0.35s ${CURVA};
}
[data-cabecera-decants] [data-nombre][data-largo] {
  font-size: clamp(1.125rem, 2.2vw, 1.5rem);
  line-height: 1.1;
}
[data-cabecera-decants] [data-gota] {
  display: inline-block;
  width: 0.2em;
  height: 0.2em;
  margin-left: 0.06em;
  border-radius: 50%;
  background: currentColor;
}
[data-cabecera-decants] [data-descriptor] {
  font-size: 0.6875rem;
  font-weight: 520;
  font-stretch: 92%;
  line-height: 1.3;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  text-wrap: balance;
  color: var(--texto-secundario);
  transition: color 0.35s ${CURVA};
}
[data-cabecera-decants] nav ul {
  display: flex;
  gap: 1.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
[data-cabecera-decants] nav a {
  display: inline-flex;
  white-space: nowrap;
  align-items: center;
  min-height: 44px;
  font-size: var(--tamano-sm, 0.9375rem);
  font-weight: 500;
  color: var(--texto-secundario);
  text-decoration: none;
  border-radius: 2px;
  transition: color 0.2s ${CURVA};
}
@media (hover: hover) {
  [data-cabecera-decants] nav a:hover {
    color: var(--acento-texto);
  }
}
[data-cabecera-decants] [data-logotipo]:focus-visible,
[data-cabecera-decants] nav a:focus-visible {
  outline: 2px solid var(--acento-texto);
  outline-offset: 3px;
}
[data-cabecera-decants] [data-boton-de-accion] {
  flex-shrink: 0;
  justify-content: center;
  min-height: 44px;
  padding: 0.55em 1.1em !important;
  font-size: var(--tamano-sm, 0.9375rem) !important;
  transition: background-color 0.35s ${CURVA}, color 0.35s ${CURVA};
}
@media (max-width: 899px) {
  [data-cabecera-decants] .cabecera-decants-fila {
    gap: 1rem;
  }
  [data-cabecera-decants] nav {
    display: none;
  }
  [data-cabecera-decants] [data-descriptor] {
    font-size: 0.625rem;
    letter-spacing: 0.06em;
  }
}
@media (max-width: 479px) {
  [data-cabecera-decants] [data-boton-de-accion] {
    flex-shrink: 1;
    min-width: min-content;
    max-width: 50%;
    padding: 10px 14px !important;
    gap: 8px !important;
  }
  [data-cabecera-decants] [data-nombre][data-largo] {
    font-size: 1rem;
  }
}`;

/** El título de una sección, si tiene uno escrito: es el texto de su enlace en el menú. */
function tituloDe(seccion: Seccion): string | null {
  const titulo = (seccion as { titulo?: unknown }).titulo;
  return typeof titulo === "string" && titulo.trim() !== "" ? titulo : null;
}

/**
 * Los enlaces del menú: las secciones de `menuDeLaCabecera` del molde (DP2 del rediseño), en el orden del molde, que la página muestra
 * y que tienen título. El texto de cada uno es el título de la sección (D23 del rediseño): no hay texto nuevo. Si los títulos suman más
 * de `LARGO_MAXIMO_DEL_MENU`, el menú no entra en la cabecera y no se dibuja.
 */
function enlacesDelMenu(secciones: readonly Seccion[]): { tipo: TipoDeSeccion; titulo: string }[] {
  const enlaces = (MOLDES.decants.menuDeLaCabecera ?? []).flatMap((tipo) => {
    const seccion = secciones.find((candidata) => candidata.tipo === tipo);
    const titulo = seccion === undefined ? null : tituloDe(seccion);
    return titulo === null ? [] : [{ tipo, titulo }];
  });
  const largo = enlaces.reduce((suma, { titulo }) => suma + titulo.length, 0);
  return largo > LARGO_MAXIMO_DEL_MENU ? [] : enlaces;
}

/**
 * La cabecera del sitio de decants (sección 14 del diseño, y la de la maqueta v5 del rediseño de los sitios): pegada arriba de la
 * página, con el logotipo, el menú y el botón de la cabecera.
 *
 * - **El logotipo** lleva a la portada. Con el logo cargado en el panel, la imagen; sin logo, el nombre del sitio (`ajustes.nombre`) en
 *   la fuente de los títulos y en `--acento-texto`, con la gota final como un círculo del mismo color y, debajo, el descriptor del pie
 *   (`pie.descripcion`) en mayúsculas espaciadas y en `--texto-secundario`. El descriptor no dice «decant» (sección 15).
 * - **El menú** lleva a las secciones de `menuDeLaCabecera` que la página muestra (el contrato trae solo las visibles), con el título
 *   de cada una. Sin ninguna, o con títulos que no entran en una línea, no hay menú.
 * - **El botón** es el de la cabecera, con el logo de WhatsApp si lleva a WhatsApp, como la maqueta.
 *
 * Sobre la banda de estudio toma su color (`MarcaSobreElEstudio` y la hoja de arriba). Ningún texto está escrito acá.
 */
export function Cabecera({ ajustes, secciones }: { ajustes: Ajustes; secciones: readonly Seccion[] }) {
  const { nombre, cabecera, pie } = ajustes;
  const menu = enlacesDelMenu(secciones);
  const firma = secciones.map((seccion) => `${seccion.tipo}.${seccion.variante}`).join(" ");
  return (
    <header data-cabecera-decants="">
      <style href="axs-cabecera-decants" precedence="default">
        {HOJA}
      </style>
      <div className="cabecera-decants-fila">
        <a href={`#${anclaDe("portada")}`} data-logotipo="">
          {cabecera.logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- ningún componente usa `next/image` (D73): el logo llega con su dirección completa
            <img src={cabecera.logo.url} alt={cabecera.logo.textoAlternativo} />
          ) : (
            <>
              <span data-nombre="" {...(nombre.length > LARGO_DEL_NOMBRE_CORTO ? { "data-largo": "" } : {})}>
                {nombre}
                <span data-gota="" aria-hidden="true" />
              </span>
              <span data-descriptor="">{pie.descripcion}</span>
            </>
          )}
        </a>
        {menu.length === 0 ? null : (
          <nav>
            <ul>
              {menu.map(({ tipo, titulo }) => (
                <li key={tipo}>
                  <a href={`#${anclaDe(tipo)}`}>{titulo}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <BotonDeAccion boton={cabecera.boton} ajustes={ajustes} variante="principal" icono="soloWhatsApp" />
      </div>
      <MarcaSobreElEstudio firma={firma} />
    </header>
  );
}
