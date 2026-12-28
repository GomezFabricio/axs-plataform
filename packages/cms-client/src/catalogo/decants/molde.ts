import type { Molde } from "../moldes";
import { MATERIAL_DE_LUJO_DECANTS } from "./material";

/**
 * El molde del sitio de decants (sección 7 del diseño del sitio de decants): un negocio que vende perfumes por décimos de ml. Es a
 * medida, con las secciones de catálogo que le sirven a un catálogo de perfumes, sus tres exclusivas (`decantsQueEs`,
 * `decantsComoPedir` y `decantsCombos`), las dos de lujo con su material (D4 del rediseño de los sitios), sus dos paletas
 * (`decantsBotella`, la clara de partida, y `decantsNoche`, la oscura) y los dos estilos de animación. Cada tipo con todas sus
 * variantes, como los otros moldes. La clave es neutral: no cambia cuando el negocio elija su nombre, que es contenido.
 *
 * Lo que no lista, a propósito: `marcas` (una franja de casas se lee como distribución oficial), `destacados` y `local` (con diez
 * perfumes el catálogo ya es la vidriera, y no hay local), `contacto` (el WhatsApp sale de los enlaces) y `sobreMi`.
 *
 * Las dos de lujo (la pasarela de productos y el producto estrella) eran del molde de Casa Benítez, que se quitó (D1 y D4 del
 * rediseño). Las suma Axs, no el cliente, y sus claves de material son provisorias (`material.ts`): el manifiesto del sitio está
 * vacío, así que hasta que se filme el material (DP12) se dibujan en su versión estática.
 *
 * «Qué es un decant» es obligatoria y va segunda: el catálogo nunca nombra la palabra antes de explicarla.
 *
 * Los cinco campos de abajo son lo que este molde decide y los demás no (D36 y D54 del sitio de decants, D8 del rediseño):
 * - `ofreceLogo`: el panel ofrece el logo en los ajustes de la cabecera (sección 14).
 * - `generoYFamiliaOpcionales`: el cliente carga sus perfumes sin elegir género ni familia olfativa (todavía no los tiene definidos).
 * - `minimoParaFiltros: 6`: con diez perfumes, los filtros sirven desde seis.
 * - `ocultaSinPrecioEnTodoElSitio`: una presentación sin monto que el catálogo oculta tampoco sale en las promociones, los combos
 *   ni el lujo (D22).
 * - `fotosIlustrativasEnTodoElSitio`: las fotos y los giros generados se usan en cualquier sección, también en «Qué es un decant»,
 *   mientras no haya fotos propias (D8 del rediseño). El sitio no las marca: sus textos de las fotos ilustrativas vienen vacíos.
 *
 * `MOLDES` (en `moldes.ts`) lo valida con `armarMolde` al cargarse.
 */
export const MOLDE_DECANTS: Molde = {
  clave: "decants",
  plan: "aMedida",
  tipos: {
    portada: ["retratoAlCostado", "fotoCompleta"],
    decantsQueEs: ["fotoYExplicacion", "definicion"],
    pasarelaDeProductos: ["escenario"],
    catalogo: ["grilla", "lista"],
    productoEstrella: ["secuencia"],
    decantsCombos: ["porOcasion"],
    decantsComoPedir: ["pasos"],
    promociones: ["precios", "vitrina"],
    faq: ["acordeon", "abierta"],
    testimonios: ["destacadoYLista"],
    enlaces: ["lista", "columnas"],
  },
  paletas: ["decantsBotella", "decantsNoche"],
  estilos: ["suave", "sin-animacion"],
  obligatorias: ["portada", "decantsQueEs"],
  alPrincipio: ["portada", "decantsQueEs"],
  minimoDeVisibles: 4,
  ofreceLogo: true,
  generoYFamiliaOpcionales: true,
  minimoParaFiltros: 6,
  ocultaSinPrecioEnTodoElSitio: true,
  fotosIlustrativasEnTodoElSitio: true,
  material: MATERIAL_DE_LUJO_DECANTS,
};
