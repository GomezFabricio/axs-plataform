import "@phosphor-icons/web/light/style.css";
import "@phosphor-icons/web/regular/style.css";
import { contenidoDeAcosta } from "@axs/cms-client/fixtures";
import type { ClaveEstilo, Seccion } from "@axs/cms-client";
import { createRoot } from "react-dom/client";
import { ProveedorDeMovimiento, Renderizador } from "../../src";
import { crearRegistroDeLujo, type ManifiestoDeLujo } from "../../src/lujo";
import { PALETA_CASA_BENITEZ_NOCHE, PALETA_CASA_BENITEZ_PIEDRA, variablesDePaleta } from "../../src/paletas";
import { MANIFIESTO_DE_LA_ESTRELLA, SECUENCIA_DE_PRUEBA, seccionDeEstrella } from "../../tests/soporte/estrella";
import { DIAPOSITIVAS_DE_PRUEBA, MANIFIESTO_DE_PRUEBA, MATERIAL_DE_PRUEBA, seccionDePasarela } from "../../tests/soporte/pasarela";

/**
 * La página de prueba de las secciones de lujo (paso 5 de las tareas 11 y 12 del molde de perfumerías): una sección sola, con la
 * paleta, el material y el estilo que dice la consulta. `?seccion=estrella` (el producto estrella; sin eso, la pasarela),
 * `?cuadros=120` (la secuencia larga), `?paleta=noche`, `?material=no` (la versión estática con las fotos del CMS),
 * `?estilo=sin-animacion`, `?lenis=si` (el scroll suave de los sitios), `?inicio=si` (el cuadro de inicio de la pasarela, que el material
 * de prueba trae en `prueba/inicio-*.webp`: la botella sellada, que no es el póster) y `?nota=si` (la nota de debajo del video). El producto estrella va entre dos espacios del alto de la
 * pantalla, para que haya scroll antes y después. La sirve `servir.mjs`; no es parte de ningún sitio.
 */
const consulta = new URLSearchParams(location.search);
const paleta = consulta.get("paleta") === "noche" ? PALETA_CASA_BENITEZ_NOCHE : PALETA_CASA_BENITEZ_PIEDRA;
const sinMaterial = consulta.get("material") === "no";
const estrella = consulta.get("seccion") === "estrella";
const estilo: ClaveEstilo = consulta.get("estilo") === "sin-animacion" ? "sin-animacion" : "suave";
const seccion: Seccion = estrella ? seccionDeEstrella() : seccionDePasarela(consulta.get("nota") === "si" ? { nota: "Video real, acelerado." } : {});
// `?cuadros=120`: la secuencia larga, de 120 cuadros en los dos tamaños, como la real.
const larga = (medida: "grande" | "chico") => Array.from({ length: 120 }, (_, indice) => `prueba/secuencia/larga-${medida}-${String(indice).padStart(3, "0")}.svg`);
const LARGA: ManifiestoDeLujo = { "lapacho-secuencia": { ...SECUENCIA_DE_PRUEBA, cuadros: { grande: larga("grande"), chico: larga("chico") } } };
// El cuadro de inicio de prueba es el mismo archivo para todas las diapositivas (`prueba/inicio-*.webp`).
const CON_INICIO: ManifiestoDeLujo = Object.fromEntries(
  DIAPOSITIVAS_DE_PRUEBA.map(({ material }) => [material, { ...MATERIAL_DE_PRUEBA, inicio: { grande: "prueba/inicio-1440.webp", chico: "prueba/inicio-720.webp" } }]),
);
const deLaPasarela = consulta.get("inicio") === "si" ? CON_INICIO : MANIFIESTO_DE_PRUEBA;
const manifiesto = sinMaterial ? {} : estrella ? (consulta.get("cuadros") === "120" ? LARGA : MANIFIESTO_DE_LA_ESTRELLA) : deLaPasarela;

for (const [variable, valor] of Object.entries(variablesDePaleta(paleta))) document.documentElement.style.setProperty(variable, valor);
document.body.style.background = "var(--fondo)";

// Lenis como lo monta un sitio (`LenisProvider`), solo si el dispositivo no pide menos movimiento.
if (consulta.get("lenis") === "si" && estilo === "suave" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  void import("lenis").then(({ default: Lenis }) => {
    const lenis = new Lenis({ duration: 1.1, easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    const paso = (tiempo: number) => {
      lenis.raf(tiempo);
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
    document.documentElement.dataset["lenis"] = "";
  });
}

const espacio = <div data-espacio="" style={{ height: "100svh", background: "var(--fondo)", borderBottom: "1px solid var(--borde-tenue)" }} />;

createRoot(document.getElementById("raiz")!).render(
  <ProveedorDeMovimiento estilo={estilo}>
    {estrella ? espacio : null}
    <Renderizador secciones={[seccion]} ajustes={contenidoDeAcosta.ajustes} registro={crearRegistroDeLujo(manifiesto)} />
    {estrella ? <div data-espacio="" style={{ height: "100svh", background: "var(--fondo)", borderTop: "1px solid var(--borde-tenue)" }} /> : null}
  </ProveedorDeMovimiento>,
);
