import "@phosphor-icons/web/light/style.css";
import "@phosphor-icons/web/regular/style.css";
import { contenidoDeAcosta } from "@axs/cms-client/fixtures";
import type { ClaveEstilo } from "@axs/cms-client";
import { createRoot } from "react-dom/client";
import { ProveedorDeMovimiento, Renderizador } from "../../src";
import { crearRegistroDeLujo } from "../../src/lujo";
import { PALETA_CASA_BENITEZ_NOCHE, PALETA_CASA_BENITEZ_PIEDRA, variablesDePaleta } from "../../src/paletas";
import { MANIFIESTO_DE_PRUEBA, seccionDePasarela } from "../../tests/soporte/pasarela";

/**
 * La página de prueba de la pasarela (paso 5 de la tarea 11 del molde de perfumerías): la sección sola, con la paleta, el
 * material y el estilo que dice la consulta. `?paleta=noche`, `?material=no` (la versión estática con las fotos del CMS) y
 * `?estilo=sin-animacion`. La sirve `servir.mjs`; no es parte de ningún sitio.
 */
const consulta = new URLSearchParams(location.search);
const paleta = consulta.get("paleta") === "noche" ? PALETA_CASA_BENITEZ_NOCHE : PALETA_CASA_BENITEZ_PIEDRA;
const manifiesto = consulta.get("material") === "no" ? {} : MANIFIESTO_DE_PRUEBA;
const estilo: ClaveEstilo = consulta.get("estilo") === "sin-animacion" ? "sin-animacion" : "suave";

for (const [variable, valor] of Object.entries(variablesDePaleta(paleta))) document.documentElement.style.setProperty(variable, valor);
document.body.style.background = "var(--fondo)";

createRoot(document.getElementById("raiz")!).render(
  <ProveedorDeMovimiento estilo={estilo}>
    <Renderizador secciones={[seccionDePasarela()]} ajustes={contenidoDeAcosta.ajustes} registro={crearRegistroDeLujo(manifiesto)} />
  </ProveedorDeMovimiento>,
);
