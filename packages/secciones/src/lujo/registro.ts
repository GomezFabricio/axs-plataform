import type { SeccionDePasarelaDeProductos } from "@axs/cms-client";
import { createElement } from "react";
import type { PropiedadesDeSeccion, Registro } from "../renderizador/registro";
import { Escenario } from "./pasarela/Escenario";
import type { ManifiestoDeLujo } from "./tipos";

/**
 * El registro de las secciones de lujo de un sitio a medida (DP7): cada componente lleva el manifiesto del sitio, que dice dónde
 * está el material de cada clave. El sitio lo suma al del catálogo con `combinarRegistros`. Vive fuera de `REGISTRO_DE_CATALOGO` y
 * de la entrada principal del paquete (D46): la aplicación genérica no lo puede importar.
 */
export function crearRegistroDeLujo(manifiesto: ManifiestoDeLujo): Registro {
  function PasarelaConSuMaterial(props: PropiedadesDeSeccion<SeccionDePasarelaDeProductos>) {
    return createElement(Escenario, { ...props, manifiesto });
  }
  return { pasarelaDeProductos: { escenario: PasarelaConSuMaterial } };
}
