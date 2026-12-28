import type { Block, Condition } from "payload";
import type { SeccionDeEnlaces } from "@axs/cms-client";
import type { Enlaces } from "../../payload-types";
import { aAccion, aMedioOSilueta, type ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoAccion, campoFotoDeLaVariante, campoIcono, campoTexto } from "./comunes";

/** Cuántos enlaces entran en la sección (diseño, sección 8.3). */
export const MAXIMO_DE_ENLACES = 10;

/** La variante que dibuja la foto (DP1 del rediseño): en `lista` y `columnas` no hay foto. */
const VARIANTE_CON_FOTO = "conFoto";

const soloConFoto: Condition = (_datos, hermanos) => hermanos?.["variante"] === VARIANTE_CON_FOTO;

/**
 * El destino del «link en la bio» (diseño, sección 8.3): sus redes, su tienda, su último video. Cada enlace abre un
 * enlace, WhatsApp o lleva a una sección del sitio. A lo sumo uno va destacado (la regla la pone la tarea 5).
 */
export const BLOQUE_ENLACES: Block = bloqueDe("enlaces", [
  campoTexto("titulo", "Título", 60, { obligatorio: false }),
  campoTexto("bajada", "Bajada", 140, { obligatorio: false }),
  {
    ...campoFotoDeLaVariante(VARIANTE_CON_FOTO),
    admin: { description: "Se ve en el diseño «Con foto». Formatos: JPG, PNG, WebP o AVIF.", condition: soloConFoto },
  },
  {
    name: "enlaces",
    type: "array",
    label: "Enlaces",
    labels: { singular: "Enlace", plural: "Enlaces" },
    maxRows: MAXIMO_DE_ENLACES,
    admin: { description: `Hasta ${MAXIMO_DE_ENLACES} enlaces, en el orden en que se ven.` },
    fields: [
      campoTexto("texto", "Texto", 40),
      campoIcono(),
      campoAccion("accion"),
      { name: "destacado", type: "checkbox", label: "Destacado", defaultValue: false },
    ],
  },
]);

/** La sección de enlaces guardada, en la forma del contrato. Una acción a medias queda nula y la rechaza el contrato. */
export function aContratoEnlaces(bloque: Enlaces, contexto: ContextoDeArmado): SeccionDeEnlaces {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "enlaces",
    variante: bloque.variante,
    titulo: bloque.titulo || null,
    bajada: bloque.bajada || null,
    imagen: bloque.variante === VARIANTE_CON_FOTO ? aMedioOSilueta(bloque.imagen, contexto) : null,
    enlaces: (bloque.enlaces ?? []).map((elemento) => ({
      texto: elemento.texto,
      icono: elemento.icono,
      accion: aAccion(elemento.accion) as SeccionDeEnlaces["enlaces"][number]["accion"],
      destacado: elemento.destacado === true,
    })),
  };
}
