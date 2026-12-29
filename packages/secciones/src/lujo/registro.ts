import type { SeccionDePasarelaDeProductos, SeccionDePortada, SeccionDeProductoEstrella } from "@axs/cms-client";
import { createElement } from "react";
import type { PropiedadesDeSeccion, Registro } from "../renderizador/registro";
import { Secuencia } from "./estrella/Secuencia";
import { Escenario } from "./pasarela/Escenario";
import { Giros } from "./pasarela/Giros";
import { PortadaConGiro } from "./portada/PortadaConGiro";
import type { ManifiestoDeLujo } from "./tipos";

/**
 * El registro de las secciones de lujo de un sitio a medida (DP7): la pasarela de productos (por tramos, `escenario`, y con giros,
 * `giros`, DP12 del rediseño de los sitios) y el producto estrella, cada componente con el manifiesto del sitio, que dice dónde está el
 * material de cada clave. También la portada con giro (DP8 del rediseño de los sitios): `portada` es un tipo del catálogo, pero su
 * variante `giro` es de lujo (`VARIANTES_DE_LUJO`) y sale solo de acá; las otras portadas siguen en el registro del catálogo y
 * `combinarRegistros` junta las dos sin chocar. El sitio lo suma al del catálogo con `combinarRegistros`. Vive fuera de
 * `REGISTRO_DE_CATALOGO` y de la entrada principal del paquete (D46): la aplicación genérica no lo puede importar.
 */
export function crearRegistroDeLujo(manifiesto: ManifiestoDeLujo): Registro {
  function PasarelaConSuMaterial(props: PropiedadesDeSeccion<SeccionDePasarelaDeProductos>) {
    return createElement(Escenario, { ...props, manifiesto });
  }
  function GirosConSuMaterial(props: PropiedadesDeSeccion<SeccionDePasarelaDeProductos>) {
    return createElement(Giros, { ...props, manifiesto });
  }
  function EstrellaConSuMaterial(props: PropiedadesDeSeccion<SeccionDeProductoEstrella>) {
    return createElement(Secuencia, { ...props, manifiesto });
  }
  function PortadaConSuMaterial(props: PropiedadesDeSeccion<SeccionDePortada>) {
    return createElement(PortadaConGiro, { ...props, manifiesto });
  }
  return {
    portada: { giro: PortadaConSuMaterial },
    pasarelaDeProductos: { escenario: PasarelaConSuMaterial, giros: GirosConSuMaterial },
    productoEstrella: { secuencia: EstrellaConSuMaterial },
  };
}
