import type { Molde } from "../moldes";
import { MATERIAL_DE_LUJO_CASA_BENITEZ } from "./material";

/**
 * El molde de Casa Benítez, la demo a medida de una perfumería (diseño del molde de perfumerías, sección 11): las secciones de
 * catálogo que le sirven a una tienda, las dos de lujo con su material, sus dos paletas y los dos estilos de animación. Sin
 * exclusivas: lo propio de la demo son las paletas, la tipografía y el lujo (D21). Cada tipo con todas sus variantes, como los
 * otros moldes. La portada es la obligatoria y va primera. `MOLDES` (en `moldes.ts`) lo valida con `armarMolde` al cargarse.
 */
export const MOLDE_CASA_BENITEZ: Molde = {
  clave: "casaBenitez",
  plan: "aMedida",
  tipos: {
    portada: ["retratoAlCostado", "fotoCompleta"],
    pasarelaDeProductos: ["escenario"],
    catalogo: ["grilla", "lista"],
    productoEstrella: ["secuencia"],
    promociones: ["precios", "vitrina"],
    local: ["fotoYDatos", "datos"],
    sobreMi: ["fotoAlCostado"],
    testimonios: ["destacadoYLista"],
    marcas: ["franja"],
    faq: ["acordeon", "abierta"],
    contacto: ["formulario"],
  },
  paletas: ["casaBenitezPiedra", "casaBenitezNoche"],
  estilos: ["suave", "sin-animacion"],
  obligatorias: ["portada"],
  alPrincipio: ["portada"],
  minimoDeVisibles: 4,
  material: MATERIAL_DE_LUJO_CASA_BENITEZ,
};
