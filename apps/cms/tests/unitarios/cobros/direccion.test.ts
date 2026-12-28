import { describe, expect, it } from "vitest";
import { CLAVE_PARA_TODOS, direccionDeConfianza } from "@/cobros/servicios/direccion";

/**
 * La dirección de confianza (diseño de cobros, sección 21, D54): `x-forwarded-for` lo manda el cliente y se puede inventar. Solo
 * valen los valores que agregaron los proxies propios, contados desde el final; sin `PROXIES_DE_CONFIANZA`, una clave para todos.
 */
function cabeceras(xForwardedFor?: string, otras: Record<string, string> = {}): Headers {
  const resultado = new Headers(otras);
  if (xForwardedFor !== undefined) resultado.set("x-forwarded-for", xForwardedFor);
  return resultado;
}

describe("direccionDeConfianza", () => {
  it("con PROXIES_DE_CONFIANZA=1 toma el último valor de x-forwarded-for", () => {
    expect(direccionDeConfianza(cabeceras("203.0.113.9, 198.51.100.7"), { PROXIES_DE_CONFIANZA: "1" })).toBe("198.51.100.7");
    expect(direccionDeConfianza(cabeceras("198.51.100.7"), { PROXIES_DE_CONFIANZA: "1" })).toBe("198.51.100.7");
  });

  it("con PROXIES_DE_CONFIANZA=1 un primer valor inventado no cambia la clave", () => {
    const verdadera = direccionDeConfianza(cabeceras("198.51.100.7"), { PROXIES_DE_CONFIANZA: "1" });
    expect(direccionDeConfianza(cabeceras("1.2.3.4, 198.51.100.7"), { PROXIES_DE_CONFIANZA: "1" })).toBe(verdadera);
    expect(direccionDeConfianza(cabeceras("5.6.7.8, 9.9.9.9, 198.51.100.7"), { PROXIES_DE_CONFIANZA: "1" })).toBe(verdadera);
  });

  it("con PROXIES_DE_CONFIANZA=2 toma el que está dos lugares desde el final", () => {
    expect(direccionDeConfianza(cabeceras("1.2.3.4, 203.0.113.9, 10.0.0.2"), { PROXIES_DE_CONFIANZA: "2" })).toBe("203.0.113.9");
  });

  it("sin la variable, la misma clave para todos", () => {
    const una = direccionDeConfianza(cabeceras("203.0.113.9"), {});
    expect(una).toBe(CLAVE_PARA_TODOS);
    expect(direccionDeConfianza(cabeceras("1.2.3.4, 203.0.113.9"), {})).toBe(una);
    expect(direccionDeConfianza(cabeceras(), {})).toBe(una);
    expect(direccionDeConfianza(cabeceras(undefined, { "x-real-ip": "198.51.100.7" }), {})).toBe(una);
  });

  it("una variable que no es un entero positivo vale como si no estuviera", () => {
    for (const valor of ["", "0", "-1", "1.5", "uno", " "]) {
      expect(direccionDeConfianza(cabeceras("203.0.113.9"), { PROXIES_DE_CONFIANZA: valor })).toBe(CLAVE_PARA_TODOS);
    }
  });

  it("con menos valores que proxies, o sin la cabecera, la clave para todos: el pedido no pasó por los proxies propios", () => {
    expect(direccionDeConfianza(cabeceras("203.0.113.9"), { PROXIES_DE_CONFIANZA: "2" })).toBe(CLAVE_PARA_TODOS);
    expect(direccionDeConfianza(cabeceras(), { PROXIES_DE_CONFIANZA: "1" })).toBe(CLAVE_PARA_TODOS);
    expect(direccionDeConfianza(cabeceras(" , "), { PROXIES_DE_CONFIANZA: "1" })).toBe(CLAVE_PARA_TODOS);
  });
});
