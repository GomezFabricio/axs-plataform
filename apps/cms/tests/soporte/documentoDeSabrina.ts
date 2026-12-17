import { contenidoDeSabrina } from "@axs/cms-client/fixtures";

/**
 * El contenido de referencia de Sabrina con la forma de un documento de `sitios`, para los tests
 * unitarios de las reglas: las 12 secciones en el orden de la página, todas visibles (`visible: true`, como las guarda Payload), con un `id`
 * numérico donde el contrato trae un archivo. No toca la base.
 */

/** Las fotos y los videos del contrato son objetos con una url; en un documento de Payload, un id. */
function esArchivo(valor: object): boolean {
  return "url" in valor && ("textoAlternativo" in valor || Object.keys(valor).length === 1);
}

/** El contrato como lo guarda Payload: textos sueltos en `{ texto }`, archivos como un id. */
function enFormaDePayload(valor: unknown): unknown {
  if (Array.isArray(valor)) {
    return valor.map((elemento) => (typeof elemento === "string" ? { texto: elemento } : enFormaDePayload(elemento)));
  }
  if (typeof valor !== "object" || valor === null) return valor;
  if (esArchivo(valor)) return 1;
  return Object.fromEntries(Object.entries(valor).map(([nombre, hijo]) => [nombre, enFormaDePayload(hijo)]));
}

export type DocumentoDeSabrina = Record<string, unknown> & { secciones: Array<Record<string, unknown>> };

/** Un documento nuevo en cada llamada: quien lo recibe puede cambiarlo sin tocar a los demás. */
export function documentoDeSabrina(): DocumentoDeSabrina {
  const { ajustes, secciones } = contenidoDeSabrina;
  const { urlDelSitio: _urlDelSitio, ...ajustesDelDocumento } = ajustes;
  return {
    molde: "sabrina",
    ...(enFormaDePayload(ajustesDelDocumento) as Record<string, unknown>),
    secciones: secciones.map(({ id: _id, tipo, ...resto }) => ({
      blockType: tipo,
      visible: true,
      ...(enFormaDePayload(resto) as Record<string, unknown>),
    })),
  };
}

/** La posición de una sección en el documento. */
export function indiceDe(datos: { secciones: Array<Record<string, unknown>> }, tipo: string): number {
  const indice = datos.secciones.findIndex((seccion) => seccion["blockType"] === tipo);
  if (indice < 0) throw new Error(`El documento de prueba no tiene una sección ${tipo}`);
  return indice;
}

/**
 * Los campos de un archivo poblado que no son del contrato y no tienen que salir nunca: de quién es, cuándo se
 * subió, cómo se llama en disco. Los tests de lo público comprueban que ninguno llegue a la respuesta.
 */
const PRIVADO_DE_UN_ARCHIVO = {
  clienta: 987654,
  filename: "privado-no-publicar.png",
  mimeType: "image/png",
  filesize: 123456,
  createdAt: "2026-01-02T03:04:05.000Z",
  updatedAt: "2026-01-02T03:04:05.000Z",
};

/**
 * El contenido de referencia como lo devuelve Payload con la profundidad que usa el endpoint: cada foto y cada
 * video poblado (con su url, y con campos privados de más), sin el `id` de las secciones. Como el contrato usa el
 * tipo como `id`, armar este documento da de nuevo el contenido de referencia.
 */
export function documentoDeSabrinaPoblado(): DocumentoDeSabrina {
  const { ajustes, secciones } = contenidoDeSabrina;
  const { urlDelSitio: _urlDelSitio, ...ajustesDelDocumento } = ajustes;
  const poblar = (valor: unknown): unknown => {
    if (Array.isArray(valor)) {
      return valor.map((elemento) => (typeof elemento === "string" ? { texto: elemento } : poblar(elemento)));
    }
    if (typeof valor !== "object" || valor === null) return valor;
    if (esArchivo(valor)) {
      const archivo = valor as { url: string; textoAlternativo?: string };
      return {
        id: 1,
        url: archivo.url,
        ...(archivo.textoAlternativo === undefined ? {} : { textoAlternativo: archivo.textoAlternativo }),
        ...PRIVADO_DE_UN_ARCHIVO,
      };
    }
    return Object.fromEntries(Object.entries(valor).map(([nombre, hijo]) => [nombre, poblar(hijo)]));
  };
  return {
    id: 4321,
    molde: "sabrina",
    clienta: { id: 987654, nombre: "Privado", slug: "privado", dominio: "privado.example" },
    createdAt: "2026-01-02T03:04:05.000Z",
    updatedAt: "2026-01-02T03:04:05.000Z",
    _status: "published",
    ...(poblar(ajustesDelDocumento) as Record<string, unknown>),
    secciones: secciones.map(({ id: _id, tipo, ...resto }) => ({
      blockType: tipo,
      blockName: "privado",
      visible: true,
      ...(poblar(resto) as Record<string, unknown>),
    })),
  };
}
