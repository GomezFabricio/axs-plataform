import "@phosphor-icons/web/light/style.css";
import "@phosphor-icons/web/regular/style.css";
import { contenidoDeAcosta } from "@axs/cms-client/fixtures";
import { MOLDES, type ClaveEstilo, type Seccion } from "@axs/cms-client";
import { createRoot } from "react-dom/client";
import { ProveedorDeMovimiento, Renderizador } from "../../src";
import { crearRegistroDeLujo, type ManifiestoDeLujo, type MaterialDeGiro } from "../../src/lujo";
import { estiloDeLaRaiz, PALETA_DECANTS_BOTELLA, PALETA_DECANTS_NOCHE } from "../../src/paletas";
import { MANIFIESTO_DE_LA_ESTRELLA, SECUENCIA_DE_PRUEBA, seccionDeEstrella } from "../../tests/soporte/estrella";
import { pasarelaDeGiros } from "../../tests/soporte/giros";
import { DIAPOSITIVAS_DE_PRUEBA, MANIFIESTO_DE_PRUEBA, MATERIAL_DE_PRUEBA, seccionDePasarela } from "../../tests/soporte/pasarela";
import { portadaConGiro } from "../../tests/soporte/portada";

/**
 * La página de prueba de las secciones de lujo (paso 5 de las tareas 11 y 12 del molde de perfumerías): una sección sola, con la
 * paleta, el material y el estilo que dice la consulta. `?seccion=estrella` (el producto estrella; sin eso, la pasarela),
 * `?cuadros=120` (la secuencia larga), `?paleta=noche`, `?material=no` (la versión estática con las fotos del CMS),
 * `?estilo=sin-animacion`, `?lenis=si` (el scroll suave de los sitios), `?inicio=si` (el cuadro de inicio de la pasarela, que el material
 * de prueba trae en `prueba/inicio-*.webp`: la botella sellada, que no es el póster) y `?nota=si` (la nota de debajo del video). El producto estrella va entre dos espacios del alto de la
 * pantalla, para que haya scroll antes y después. La sirve `servir.mjs`; no es parte de ningún sitio.
 *
 * `?seccion=giros` es la pasarela de giros (tarea 9 del rediseño), también entre dos espacios: los cinco perfumes de prueba de decants con
 * el giro de prueba, o, con `?giro=material`, cada uno con el material real de una clave de la pasarela del molde de decants, en su orden.
 */
const consulta = new URLSearchParams(location.search);
const noche = consulta.get("paleta") === "noche";
const paleta = noche ? PALETA_DECANTS_NOCHE : PALETA_DECANTS_BOTELLA;
const sinMaterial = consulta.get("material") === "no";
const estrella = consulta.get("seccion") === "estrella";
const conPortada = consulta.get("seccion") === "portada";
const conGiros = consulta.get("seccion") === "giros";
/** Las claves de la pasarela del molde de decants: con `?giro=material`, el giro real de cada una; sin él, todas con el de prueba. */
const CLAVES_DE_LA_PASARELA = MOLDES.decants.material?.pasarelaDeProductos ?? [];
const estilo: ClaveEstilo = consulta.get("estilo") === "sin-animacion" ? "sin-animacion" : "suave";
const seccion: Seccion = conGiros
  ? pasarelaDeGiros({ diapositivas: pasarelaDeGiros().diapositivas.map((diapositiva, i) => ({ ...diapositiva, material: CLAVES_DE_LA_PASARELA[i]! })) })
  : conPortada
    ? portadaConGiro()
    : estrella
      ? seccionDeEstrella()
      : seccionDePasarela(consulta.get("nota") === "si" ? { nota: "Video real, acelerado." } : {});
/**
 * El giro de la portada (clave `botella-uno`, la de `portadaConGiro`). El de prueba reusa los archivos de `prueba/`: el cuadro de inicio,
 * el póster como final y el giro en MP4 también donde va el WebM (el navegador lo reproduce igual). Con `?giro=material`, los ocho
 * archivos de una clave real con los nombres de DP6, bajo `/lujo/material/<clave>/`.
 */
const claveReal = consulta.get("clave") ?? "al-haramain-amber-oud-gold-edition";
const giroDeLaClave = (clave: string): MaterialDeGiro => {
  const deLaClave = (archivo: string) => `material/${clave}/${archivo}`;
  return consulta.get("giro") === "material"
    ? {
        tipo: "giro",
        inicio: { grande: deLaClave("inicio-1080.webp"), chico: deLaClave("inicio-720.webp") },
        final: { grande: deLaClave("final-1080.webp"), chico: deLaClave("final-720.webp") },
        bucle: {
          grande: { mp4: deLaClave("bucle-1080.mp4"), webm: deLaClave("bucle-1080.webm") },
          chico: { mp4: deLaClave("bucle-720.mp4"), webm: deLaClave("bucle-720.webm") },
        },
      }
    : {
        tipo: "giro",
        inicio: { grande: "prueba/inicio-1440.webp", chico: "prueba/inicio-720.webp" },
        final: { grande: "prueba/poster-1440.webp", chico: "prueba/poster-720.webp" },
        bucle: { grande: { mp4: "prueba/giro-1080.mp4", webm: "prueba/giro-1080.mp4" }, chico: { mp4: "prueba/giro-720.mp4", webm: "prueba/giro-720.mp4" } },
      };
};
const GIRO = giroDeLaClave(claveReal);
// `?cuadros=120`: la secuencia larga, de 120 cuadros en los dos tamaños, como la real.
const larga = (medida: "grande" | "chico") => Array.from({ length: 120 }, (_, indice) => `prueba/secuencia/larga-${medida}-${String(indice).padStart(3, "0")}.svg`);
const LARGA: ManifiestoDeLujo = { "lapacho-secuencia": { ...SECUENCIA_DE_PRUEBA, cuadros: { grande: larga("grande"), chico: larga("chico") } } };
// El cuadro de inicio de prueba es el mismo archivo para todas las diapositivas (`prueba/inicio-*.webp`).
const CON_INICIO: ManifiestoDeLujo = Object.fromEntries(
  DIAPOSITIVAS_DE_PRUEBA.map(({ material }) => [material, { ...MATERIAL_DE_PRUEBA, inicio: { grande: "prueba/inicio-1440.webp", chico: "prueba/inicio-720.webp" } }]),
);
const deLaPasarela = consulta.get("inicio") === "si" ? CON_INICIO : MANIFIESTO_DE_PRUEBA;
const manifiesto = sinMaterial
  ? {}
  : conGiros
    ? Object.fromEntries(CLAVES_DE_LA_PASARELA.map((clave) => [clave, giroDeLaClave(clave)]))
    : conPortada
      ? { "botella-uno": GIRO }
      : estrella
        ? consulta.get("cuadros") === "120"
          ? LARGA
          : MANIFIESTO_DE_LA_ESTRELLA
        : deLaPasarela;

// La portada con giro y la pasarela de giros van con las fuentes del rediseño de decants (DP11), las de la maqueta con que se las compara.
if (conPortada || conGiros) {
  const fuentes = document.createElement("link");
  fuentes.rel = "stylesheet";
  fuentes.href = "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=Piazzolla:ital,opsz,wght@0,8..30,100..900;1,8..30,100..900&display=swap";
  document.head.append(fuentes);
  document.documentElement.style.setProperty("--fuente-titulos", '"Piazzolla", Georgia, serif');
  document.documentElement.style.setProperty("--fuente-texto", '"Archivo", system-ui, sans-serif');
  document.documentElement.style.setProperty("--radio-pill", "6px");
}

// La paleta con su banda de estudio (la portada con giro la pide), como la pone el sitio en `<html>`.
const raiz = estiloDeLaRaiz(paleta, noche ? "decantsNoche" : "decantsBotella");
for (const [variable, valor] of Object.entries(raiz)) if (variable.startsWith("--")) document.documentElement.style.setProperty(variable, valor);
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
    {estrella || conGiros ? espacio : null}
    <Renderizador secciones={[seccion]} ajustes={contenidoDeAcosta.ajustes} registro={crearRegistroDeLujo(manifiesto)} />
    {estrella || conGiros ? <div data-espacio="" style={{ height: "100svh", background: "var(--fondo)", borderTop: "1px solid var(--borde-tenue)" }} /> : null}
  </ProveedorDeMovimiento>,
);
