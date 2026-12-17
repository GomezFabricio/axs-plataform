import { describe, expect, it } from "vitest";
import { pedidoDeFotos } from "@/panel/campos/fotosDeLasFilas";

/**
 * La fila de cada sección del editor pide su foto una vez por persona (`pedidoDeFotos`): guarda solo las que llegaron,
 * para que un rechazo pasajero no deje la fila sin foto hasta cerrar la pestaña.
 */

/** Un `fetch` de mentira que responde lo que le toca a cada pedido, en orden, y cuenta los pedidos. */
function respuestas(...cuerpos: Array<{ estado: number; json?: unknown } | Error>) {
  const pedidos: string[] = [];
  const pedir = (async (url: string) => {
    pedidos.push(url);
    const siguiente = cuerpos.shift();
    if (!siguiente || siguiente instanceof Error) throw siguiente ?? new Error("sin respuesta");
    return { ok: siguiente.estado < 400, json: async () => siguiente.json } as Response;
  }) as unknown as typeof fetch;
  return { pedir, pedidos };
}

const FOTO = { url: "/api/medios/file/a.jpg", textoAlternativo: "Sabrina" };

describe("pedidoDeFotos", () => {
  it("una foto que llegó se pide una sola vez para la misma persona", async () => {
    const { pedir, pedidos } = respuestas({ estado: 200, json: FOTO });
    const pedirFoto = pedidoDeFotos(pedir);

    expect(await pedirFoto("/api", "2", 7)).toEqual({ url: FOTO.url, texto: "Sabrina" });
    expect(await pedirFoto("/api", "2", 7)).toEqual({ url: FOTO.url, texto: "Sabrina" });
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0]).toContain("/api/medios/7?");
  });

  it("un rechazo no se guarda: la próxima vez se vuelve a pedir", async () => {
    const { pedir, pedidos } = respuestas({ estado: 403 }, new Error("sin red"), { estado: 200, json: FOTO });
    const pedirFoto = pedidoDeFotos(pedir);

    expect(await pedirFoto("/api", "2", 7)).toBeNull();
    expect(await pedirFoto("/api", "2", 7)).toBeNull();
    expect(await pedirFoto("/api", "2", 7)).toEqual({ url: FOTO.url, texto: "Sabrina" });
    expect(pedidos).toHaveLength(3);
  });

  it("otra persona en la misma pestaña pide la suya con su acceso", async () => {
    const { pedir, pedidos } = respuestas({ estado: 200, json: FOTO }, { estado: 403 });
    const pedirFoto = pedidoDeFotos(pedir);

    await pedirFoto("/api", "2", 7);

    expect(await pedirFoto("/api", "3", 7)).toBeNull();
    expect(pedidos).toHaveLength(2);
  });
});
