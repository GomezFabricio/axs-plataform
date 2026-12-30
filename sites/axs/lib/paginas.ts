import type { ClaveMoldeGenerico } from "@axs/cms-client/claves";

/**
 * Los pedidos que la vidriera le hace al alta, uno por botón: cada botón toma el suyo de acá y su dirección sale de
 * `direccionDelAlta` (nunca se escribe una dirección a mano). El plan a medida no lleva rubro: `/alta` lo descartaría.
 * `porRubro` pide una entrada por cada molde genérico: sumar un rubro al catálogo no compila hasta que tenga su pedido.
 */
export const PEDIDOS_DE_LA_VIDRIERA: {
  generico: { plan: "generico" };
  porRubro: Record<ClaveMoldeGenerico, { plan: "generico"; rubro: ClaveMoldeGenerico }>;
  aMedida: { plan: "aMedida" };
} = {
  generico: { plan: "generico" },
  porRubro: {
    marcaPersonal: { plan: "generico", rubro: "marcaPersonal" },
    perfumes: { plan: "generico", rubro: "perfumes" },
  },
  aMedida: { plan: "aMedida" },
};
