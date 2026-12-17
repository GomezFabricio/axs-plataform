import type { Block } from "payload";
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
