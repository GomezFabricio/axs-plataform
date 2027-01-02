import { describe, expect, it } from "vitest";
import { leerCuerpoConTope } from "../src";

/**
 * Leer el cuerpo de un pedido sin dejar que quien lo manda decida cuánta memoria se usa: lo que el pedido dice que pesa
 * y lo que de verdad llega, los dos contra el tope. Lo usan el CMS (la vista al costado del editor) y el sitio que se
 * la reenvía.
 */

const TOPE = 100;

function pedido(cuerpo: string | ReadableStream<Uint8Array<ArrayBuffer>> | null, cabeceras: Record<string, string> = {}): Pick<Request, "headers" | "body"> {
  return new Request("http://prueba.test/", { method: "POST", body: cuerpo, headers: cabeceras, ...(cuerpo instanceof ReadableStream ? { duplex: "half" } : {}) } as RequestInit);
}

function porPartes(partes: string[], alLeer?: () => void): ReadableStream<Uint8Array<ArrayBuffer>> {
  const codificador = new TextEncoder();
  let siguiente = 0;
  return new ReadableStream({
    pull(controlador) {
      alLeer?.();
      const parte = partes[siguiente];
      siguiente += 1;
      if (parte === undefined) controlador.close();
      else controlador.enqueue(codificador.encode(parte));
    },
  });
}

describe("leerCuerpoConTope", () => {
  it("lee un cuerpo que entra", async () => {
    expect(await leerCuerpoConTope(pedido("hola"), TOPE)).toEqual({ estado: "leido", texto: "hola" });
  });

  it("un cuerpo justo en el tope entra y uno de un byte más no", async () => {
    expect(await leerCuerpoConTope(pedido("a".repeat(TOPE)), TOPE)).toEqual({ estado: "leido", texto: "a".repeat(TOPE) });
    expect(await leerCuerpoConTope(pedido("a".repeat(TOPE + 1)), TOPE)).toEqual({ estado: "grande" });
  });

  it("cuenta bytes, no caracteres", async () => {
    // 60 letras con tilde son 120 bytes.
    expect(await leerCuerpoConTope(pedido("á".repeat(60)), TOPE)).toEqual({ estado: "grande" });
  });

  it("un pedido sin cuerpo da un texto vacío", async () => {
    expect(await leerCuerpoConTope(pedido(null), TOPE)).toEqual({ estado: "leido", texto: "" });
  });

  it("si dice pesar más que el tope no lo lee", async () => {
    let seAbrio = false;
    const cuerpo = { getReader: () => ((seAbrio = true), porPartes(["chico"]).getReader()) } as unknown as ReadableStream<Uint8Array<ArrayBuffer>>;

    const leido = await leerCuerpoConTope({ headers: new Headers({ "content-length": String(TOPE + 1) }), body: cuerpo }, TOPE);

    expect(leido).toEqual({ estado: "grande" });
    expect(seAbrio).toBe(false);
  });

  it("si no dice cuánto pesa, o miente, deja de leer en cuanto pasa el tope", async () => {
    let lecturas = 0;
    const partes = Array.from({ length: 50 }, () => "a".repeat(30));

    const llegado = pedido(porPartes(partes, () => (lecturas += 1)));
    lecturas = 0;
    const sinDecir = await leerCuerpoConTope(llegado, TOPE);
    expect(sinDecir).toEqual({ estado: "grande" });
    // 30 bytes por parte: la cuarta ya pasa de 100. No se leyó el resto.
    expect(lecturas).toBeLessThanOrEqual(5);

    const mintiendo = await leerCuerpoConTope(pedido(porPartes(partes), { "content-length": "10" }), TOPE);
    expect(mintiendo).toEqual({ estado: "grande" });
  });

  it("junta las partes en orden", async () => {
    expect(await leerCuerpoConTope(pedido(porPartes(["uno ", "dos ", "tres"])), TOPE)).toEqual({ estado: "leido", texto: "uno dos tres" });
  });

  it("un content-length que no es un número no cuenta", async () => {
    expect(await leerCuerpoConTope(pedido("hola", { "content-length": "mucho" }), TOPE)).toEqual({ estado: "leido", texto: "hola" });
  });
});
