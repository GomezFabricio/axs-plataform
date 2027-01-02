/**
 * Lee el cuerpo de un pedido sin dejar que quien lo manda decida cuánta memoria se gasta. Mira dos cosas: lo que el
 * pedido dice que pesa (`Content-Length`, que lo dice quien manda: si ya pasa el tope no se lee nada) y lo que de verdad
 * llega (un pedido por partes no dice cuánto pesa, y uno puede mentir): en cuanto lo leído pasa de `tope` bytes deja de
 * leer y corta el pedido.
 */
export type CuerpoLeido = { estado: "leido"; texto: string } | { estado: "grande" };

export async function leerCuerpoConTope(pedido: Pick<Request, "headers" | "body">, tope: number): Promise<CuerpoLeido> {
  const dicho = Number(pedido.headers.get("content-length"));
  if (Number.isFinite(dicho) && dicho > tope) return { estado: "grande" };
  if (pedido.body === null) return { estado: "leido", texto: "" };

  const lector = pedido.body.getReader();
  const partes: Uint8Array[] = [];
  let leidos = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    leidos += value.byteLength;
    if (leidos > tope) {
      await lector.cancel();
      return { estado: "grande" };
    }
    partes.push(value);
  }
  return { estado: "leido", texto: new TextDecoder().decode(Buffer.concat(partes)) };
}
