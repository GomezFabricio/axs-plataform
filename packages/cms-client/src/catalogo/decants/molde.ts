import type { Molde } from "../moldes";

/**
 * El molde del sitio de decants (sección 7 del diseño del sitio de decants): un negocio que vende perfumes por décimos de ml. Es a
 * medida, con las secciones de catálogo que le sirven a un catálogo de perfumes, sus tres exclusivas (`decantsQueEs`,
 * `decantsComoPedir` y `decantsCombos`), sus dos paletas (`decantsBotella`, la clara de partida, y `decantsNoche`, la oscura) y los
 * dos estilos de animación. Cada tipo con todas sus variantes, como los otros moldes. La clave es neutral: no cambia cuando el
 * negocio elija su nombre, que es contenido.
 *
 * Lo que no lista, a propósito: `marcas` (una franja de casas se lee como distribución oficial), `destacados`, `local` y
 * `productoEstrella` (con diez perfumes el catálogo ya es la vidriera, y no hay local), `contacto` (el WhatsApp sale de los
 * enlaces) y `sobreMi`. La pasarela de productos no está todavía: entra con su material, cuando Axs lo produzca (DP12), y hasta
 * entonces `armarMolde` la rechazaría sin material.
 *
 * «Qué es un decant» es obligatoria y va segunda: el catálogo nunca nombra la palabra antes de explicarla.
 *
 * Los cuatro campos de abajo son lo que este molde decide y los demás no (D36 y D54 del sitio de decants):
 * - `ofreceLogo`: el panel ofrece el logo en los ajustes de la cabecera (sección 14).
 * - `generoYFamiliaOpcionales`: el cliente carga sus perfumes sin elegir género ni familia olfativa (todavía no los tiene definidos).
 * - `minimoParaFiltros: 6`: con diez perfumes, los filtros sirven desde seis.
 * - `ocultaSinPrecioEnTodoElSitio`: una presentación sin monto que el catálogo oculta tampoco sale en las promociones, los combos
 *   ni el lujo (D22).
 *
 * `MOLDES` (en `moldes.ts`) lo valida con `armarMolde` al cargarse.
 */
export const MOLDE_DECANTS: Molde = {
  clave: "decants",
  plan: "aMedida",
  tipos: {
    portada: ["retratoAlCostado", "fotoCompleta"],
    decantsQueEs: ["fotoYExplicacion", "definicion"],
    catalogo: ["grilla", "lista"],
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
};
