import type { SeccionDeProductoEstrella } from "@axs/cms-client";
import { seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import type { ManifiestoDeLujo, MaterialDeSecuencia } from "../../src/lujo";

/**
 * Un producto estrella de prueba: Lapacho, de la muestra del catálogo, con la clave de material de `MATERIAL_DE_LUJO_CASA_BENITEZ`
 * (`lapacho-secuencia`) y un manifiesto con la secuencia de prueba del paquete: 24 cuadros de un color en el tamaño grande y 18 en
 * el chico (tres de cada cuatro, como el material real), que `pruebas/lujo/servir.mjs` genera al pedirlos.
 */

const LAPACHO = seccionesDeMuestraDePerfumes.catalogo.productos.find((producto) => producto.nombre === "Lapacho");
if (LAPACHO === undefined) throw new Error("La muestra del catálogo no tiene Lapacho");

export const PRODUCTO_ESTRELLA = LAPACHO;

export function seccionDeEstrella(cambios: Partial<SeccionDeProductoEstrella> = {}): SeccionDeProductoEstrella {
  return {
    id: "estrella",
    tipo: "productoEstrella",
    variante: "secuencia",
    titulo: "Lapacho, la flor de agosto en un frasco",
    producto: structuredClone(LAPACHO!),
    material: "lapacho-secuencia",
    momentos: [
      { titulo: "Salida de pimienta rosa", texto: "Lo primero que se siente al abrir el frasco, seco y apenas picante." },
      { titulo: "Corazón de flor de lapacho", texto: "La flor rosada que cubre Pirané en agosto, con un poco de peonía." },
      { titulo: "Fondo de madera y ámbar", texto: "Queda en la piel hasta la noche, tibio y apenas dulce." },
    ],
    boton: { texto: "Consultar por Lapacho", accion: { tipo: "whatsapp", mensaje: "Hola, quería consultar por Lapacho." } },
    ...cambios,
  };
}

export const CUADROS_GRANDES = 24;
export const CUADROS_CHICOS = 18;

const cuadros = (medida: "grande" | "chico", cantidad: number) =>
  Array.from({ length: cantidad }, (_, indice) => `prueba/secuencia/${medida}-${String(indice).padStart(2, "0")}.svg`);

/** La secuencia de prueba: el póster (el primer cuadro) y los cuadros de los dos tamaños. */
export const SECUENCIA_DE_PRUEBA: MaterialDeSecuencia = {
  tipo: "secuencia",
  poster: { grande: "prueba/secuencia/poster-1440.svg", chico: "prueba/secuencia/poster-720.svg" },
  cuadros: { grande: cuadros("grande", CUADROS_GRANDES), chico: cuadros("chico", CUADROS_CHICOS) },
};

export const MANIFIESTO_DE_LA_ESTRELLA: ManifiestoDeLujo = { "lapacho-secuencia": SECUENCIA_DE_PRUEBA };
