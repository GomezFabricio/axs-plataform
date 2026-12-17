import type { Block } from "payload";
import type { SeccionDeSabrinaHero } from "@axs/cms-client";
import type { SabrinaHero } from "../../../payload-types";
import { aBotonObligatorio, aMedioDto, type ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoBoton, campoImagen, campoTexto } from "../comunes";

/**
 * La portada de Sabrina: escenas con foto, y dos botones. El principal abre WhatsApp y el secundario
 * lleva a otra sección, pero eso lo decide cada sitio con su acción.
 */
export const BLOQUE_SABRINA_HERO: Block = bloqueDe("sabrinaHero", [
  campoBoton("botonPrincipal"),
  campoBoton("botonSecundario"),
  {
    name: "escenas",
    type: "array",
    label: "Escenas",
    labels: { singular: "Escena", plural: "Escenas" },
    minRows: 1,
    required: true,
    fields: [
      campoTexto("etiqueta", "Etiqueta", 50),
      campoTexto("titulo", "Título", 50, { descripcion: "Admite \\n para saltos de línea" }),
      campoTexto("copete", "Copete", 260),
      campoImagen(),
    ],
  },
]);

/** La portada guardada, en la forma del contrato. */
export function aContratoSabrinaHero(bloque: SabrinaHero, contexto: ContextoDeArmado): SeccionDeSabrinaHero {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "sabrinaHero",
    variante: bloque.variante,
    botonPrincipal: aBotonObligatorio(bloque.botonPrincipal),
    botonSecundario: aBotonObligatorio(bloque.botonSecundario),
    escenas: bloque.escenas.map((escena) => ({
      etiqueta: escena.etiqueta,
      titulo: escena.titulo,
      copete: escena.copete,
      imagen: aMedioDto(escena.imagen, contexto.clientaId),
    })),
  };
}
