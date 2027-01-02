import { CLAVES_DE_MOLDE_GENERICO, leerParametrosDelAlta } from "@axs/cms-client/claves";
import { describe, expect, it } from "vitest";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { PEDIDOS_DE_LA_VIDRIERA } from "@/lib/paginas";

/** Todos los pedidos que arma la vidriera, uno por uno, para recorrerlos sin nombrar ninguno. */
const TODOS_LOS_PEDIDOS = [
  PEDIDOS_DE_LA_VIDRIERA.generico,
  ...CLAVES_DE_MOLDE_GENERICO.map((clave) => PEDIDOS_DE_LA_VIDRIERA.porRubro[clave]),
  PEDIDOS_DE_LA_VIDRIERA.aMedida,
];

describe("los botones de la vidriera al alta", () => {
  it("cada pedido de la vidriera vuelve igual con leerParametrosDelAlta", () => {
    for (const pedido of TODOS_LOS_PEDIDOS) {
      const url = new URL(direccionDelAlta(pedido), "https://axs.example");
      const leido = leerParametrosDelAlta(url.searchParams, CLAVES_DE_MOLDE_GENERICO);

      expect(leido.parametros).toEqual(pedido);
      expect(leido.habiaInvalidos).toBe(false);
    }
  });

  it("la dirección del genérico es /alta?plan=generico", () => {
    expect(direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico)).toBe("/alta?plan=generico");
  });

  it("la de porRubro.perfumes es /alta?plan=generico&rubro=perfumes", () => {
    expect(direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.porRubro.perfumes)).toBe("/alta?plan=generico&rubro=perfumes");
  });

  it("la de aMedida es /alta?plan=aMedida, sin rubro", () => {
    expect(direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida)).toBe("/alta?plan=aMedida");
    expect("rubro" in PEDIDOS_DE_LA_VIDRIERA.aMedida).toBe(false);
  });

  it("porRubro tiene una entrada por cada clave de CLAVES_DE_MOLDE_GENERICO y ninguna más", () => {
    expect(Object.keys(PEDIDOS_DE_LA_VIDRIERA.porRubro).sort()).toEqual([...CLAVES_DE_MOLDE_GENERICO].sort());
  });

  it("cada entrada de porRubro pide el rubro de su propia clave", () => {
    for (const clave of CLAVES_DE_MOLDE_GENERICO) {
      expect(PEDIDOS_DE_LA_VIDRIERA.porRubro[clave].rubro).toBe(clave);
    }
  });
});
