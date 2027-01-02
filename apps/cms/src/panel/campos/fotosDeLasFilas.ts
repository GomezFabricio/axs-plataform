import { formatAdminURL } from "payload/shared";
import type { FotoDeLaFila } from "./VistaDeLaFila";

/**
 * Cómo la fila de cada sección pide su foto a la biblioteca, con la sesión de quien mira: quien no puede ver las fotos
 * (`fotos.ver`) recibe un 403 y la fila queda con el ícono. Solo se piden la dirección y el texto alternativo.
 *
 * Cada foto se pide una vez por persona aunque la lista se dibuje de nuevo. Se guardan solo las que llegaron: un rechazo
 * (un 403 pasajero, sin red) se vuelve a pedir la próxima vez. La clave lleva a la persona: otra sesión en la misma
 * pestaña (salir y entrar con otra cuenta) pide las suyas con su acceso. No importa `payload` (solo `payload/shared`).
 */
export function pedidoDeFotos(pedir: typeof fetch = (...argumentos) => fetch(...argumentos)) {
  const pedidas = new Map<string, Promise<FotoDeLaFila | null>>();
  return (rutaDeLaApi: string, persona: string, id: number): Promise<FotoDeLaFila | null> => {
    const clave = `${persona}|${rutaDeLaApi}|${id}`;
    const yaPedida = pedidas.get(clave);
    if (yaPedida) return yaPedida;
    const consulta = "depth=0&select[url]=true&select[filename]=true&select[textoAlternativo]=true";
    const pedida = pedir(formatAdminURL({ apiRoute: rutaDeLaApi, path: `/medios/${id}?${consulta}` }), { credentials: "same-origin" })
      .then(async (respuesta) => {
        if (!respuesta.ok) return null;
        const foto = (await respuesta.json()) as { url?: unknown; textoAlternativo?: unknown };
        return typeof foto.url === "string" && foto.url !== "" ? { url: foto.url, texto: typeof foto.textoAlternativo === "string" ? foto.textoAlternativo : "" } : null;
      })
      .catch(() => null)
      .then((foto) => {
        if (foto === null) pedidas.delete(clave);
        return foto;
      });
    pedidas.set(clave, pedida);
    return pedida;
  };
}
