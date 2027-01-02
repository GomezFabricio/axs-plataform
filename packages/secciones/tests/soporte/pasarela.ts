import { TEXTOS_DE_PARTIDA_DE_LA_PASARELA, type SeccionDePasarelaDeProductos } from "@axs/cms-client";
import { seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import type { ManifiestoDeLujo, MaterialDePasarela } from "../../src/lujo";

/**
 * Una pasarela de productos de prueba: cinco productos de la muestra del catálogo (los de la pasarela del diseño del molde de
 * perfumerías, sección 11), cada uno con una clave de material propia de la prueba, y un manifiesto con el material de prueba del
 * paquete (`pruebas/lujo/`): los cinco productos usan los mismos tres clips.
 */

const PRODUCTOS = seccionesDeMuestraDePerfumes.catalogo.productos;

export const DIAPOSITIVAS_DE_PRUEBA = (
  [
    ["Ámbar Zarqa", "ambar-zarqa"],
    ["Midad Noir", "midad-noir"],
    ["Patio de Azahar", "patio-de-azahar"],
    ["Lapacho", "lapacho"],
    ["Monte Adentro", "monte-adentro"],
  ] as const
).map(([nombre, material]) => {
  const producto = PRODUCTOS.find((candidato) => candidato.nombre === nombre);
  if (producto === undefined) throw new Error(`La muestra del catálogo no tiene ${nombre}`);
  return { producto: structuredClone(producto), material };
});

export function seccionDePasarela(cambios: Partial<SeccionDePasarelaDeProductos> = {}): SeccionDePasarelaDeProductos {
  return {
    id: "pasarela",
    tipo: "pasarelaDeProductos",
    variante: "escenario",
    titulo: "Cinco de la vitrina",
    nota: null,
    bajada: null,
    diapositivas: structuredClone(DIAPOSITIVAS_DE_PRUEBA),
    accion: { tipo: "whatsapp", mensaje: null },
    mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?",
    textos: { consultar: "Consultar", anterior: "Ver el anterior", siguiente: "Ver el siguiente", ...TEXTOS_DE_PARTIDA_DE_LA_PASARELA },
    ...cambios,
  };
}

/** El material de prueba de una diapositiva: los tres clips de un segundo y el póster, en los dos tamaños. */
export const MATERIAL_DE_PRUEBA: MaterialDePasarela = {
  tipo: "pasarela",
  poster: { grande: "prueba/poster-1440.webp", chico: "prueba/poster-720.webp" },
  entrada: { grande: "prueba/entrada-1080.mp4", chico: "prueba/entrada-720.mp4" },
  giro: { grande: "prueba/giro-1080.mp4", chico: "prueba/giro-720.mp4" },
  salida: { grande: "prueba/salida-1080.mp4", chico: "prueba/salida-720.mp4" },
};

export const MANIFIESTO_DE_PRUEBA: ManifiestoDeLujo = Object.fromEntries(DIAPOSITIVAS_DE_PRUEBA.map(({ material }) => [material, MATERIAL_DE_PRUEBA]));

/**
 * El mismo material con el cuadro de inicio de cada diapositiva (el primer cuadro de la entrada): cada clave tiene el suyo, así se ve
 * de qué diapositiva es el que se muestra. El póster, en cambio, es el mismo de todas (el de `MATERIAL_DE_PRUEBA`).
 */
export const MANIFIESTO_DE_PRUEBA_CON_INICIO: ManifiestoDeLujo = Object.fromEntries(
  DIAPOSITIVAS_DE_PRUEBA.map(({ material }) => [
    material,
    { ...MATERIAL_DE_PRUEBA, inicio: { grande: `${material}/inicio-1440.webp`, chico: `${material}/inicio-720.webp` } } satisfies MaterialDePasarela,
  ]),
);
