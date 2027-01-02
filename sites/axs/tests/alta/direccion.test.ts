import { leerParametrosDelAlta } from "@axs/cms-client/claves";
import { describe, expect, it } from "vitest";
import { direccionDeAbrir, direccionDelAlta } from "@/lib/alta/direccion";

describe("las direcciones del alta", () => {
  it("direccionDelAlta es la del contrato: la lee leerParametrosDelAlta y devuelve lo mismo", () => {
    const parametros = { plan: "generico", rubro: "perfumes", periodicidad: "anual", cupon: "BIENVENIDA" } as const;

    expect(direccionDelAlta(parametros)).toBe("/alta?plan=generico&rubro=perfumes&periodicidad=anual&cupon=BIENVENIDA");
    const url = new URL(direccionDelAlta(parametros), "https://axs.example");
    expect(leerParametrosDelAlta(url.searchParams, ["perfumes", "marcaPersonal"])).toEqual({ parametros, habiaInvalidos: false });
  });

  it("la dirección de abrir lleva la clave en el camino y conserva la periodicidad y el cupón, nada más", () => {
    const clave = "A".repeat(43);

    expect(direccionDeAbrir(clave, {})).toBe(`/alta/abrir/${clave}`);
    expect(direccionDeAbrir(clave, { periodicidad: "anual", cupon: "BIENVENIDA", plan: "generico", rubro: "perfumes" })).toBe(
      `/alta/abrir/${clave}?periodicidad=anual&cupon=BIENVENIDA`,
    );
  });
});
