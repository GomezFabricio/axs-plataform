import { TEXTOS_DE_PARTIDA_DE_LA_PASARELA, type SeccionDePasarelaDeProductos } from "@axs/cms-client";
import { PERFUMES_CON_PRECIO_DE_DECANTS } from "@axs/cms-client/fixtures";
import type { ManifiestoDeLujo, MaterialDeGiro } from "../../src/lujo";

/**
 * La pasarela de giros de los tests (tarea 9 del rediseño de los sitios, DP12): cinco perfumes de prueba de decants, cada uno con una
 * clave de material propia, y un manifiesto con un giro por clave (los archivos llevan la clave en la ruta, así se ve de qué perfume es
 * cada cuadro y cada video). Los textos son los de partida de la pasarela (DP13).
 */

export const CLAVES_DE_LOS_GIROS = ["giro-uno", "giro-dos", "giro-tres", "giro-cuatro", "giro-cinco"] as const;

/** El giro de una clave: sus dos cuadros y su bucle en los dos tamaños, cada archivo bajo la carpeta de la clave. */
export function giroDe(clave: string): MaterialDeGiro {
  return {
    tipo: "giro",
    inicio: { grande: `${clave}/inicio-1080.webp`, chico: `${clave}/inicio-720.webp` },
    final: { grande: `${clave}/final-1080.webp`, chico: `${clave}/final-720.webp` },
    bucle: {
      grande: { mp4: `${clave}/bucle-1080.mp4`, webm: `${clave}/bucle-1080.webm` },
      chico: { mp4: `${clave}/bucle-720.mp4`, webm: `${clave}/bucle-720.webm` },
    },
  };
}

export const MANIFIESTO_DE_LOS_GIROS: ManifiestoDeLujo = Object.fromEntries(CLAVES_DE_LOS_GIROS.map((clave) => [clave, giroDe(clave)]));

export function pasarelaDeGiros(cambios: Partial<SeccionDePasarelaDeProductos> = {}): SeccionDePasarelaDeProductos {
  return {
    id: "pasarela",
    tipo: "pasarelaDeProductos",
    variante: "giros",
    titulo: "Lo que vas a oler",
    nota: null,
    bajada: "Cinco del catálogo, con sus notas a la vista. Todos se piden en decant de 5 ml.",
    diapositivas: CLAVES_DE_LOS_GIROS.map((material, i) => ({ producto: structuredClone(PERFUMES_CON_PRECIO_DE_DECANTS[i]!), material })),
    accion: { tipo: "whatsapp", mensaje: null },
    mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?",
    textos: { consultar: "Consultar", anterior: "Ver el anterior", siguiente: "Ver el siguiente", ...TEXTOS_DE_PARTIDA_DE_LA_PASARELA },
    ...cambios,
  };
}
