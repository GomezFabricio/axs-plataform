import type { Block } from "payload";
import { bloqueDe, campoIcono, campoImagen, campoTexto } from "../comunes";

/**
 * Las experiencias que organizás, con foto, y otras actividades con ícono. Con `dbName`, las tablas
 * de esta sección y de sus dos listas (`sitios_experiencias_experiencias` y
 * `sitios_experiencias_tambien_organizo`, y sus versiones con `_v`) entran en los 63 caracteres.
 */
export const BLOQUE_SABRINA_EXPERIENCIAS: Block = bloqueDe(
  "sabrinaExperiencias",
  [
    campoTexto("titulo", "Título", 50),
    campoTexto("copete", "Copete", 240),
    {
      name: "experiencias",
      type: "array",
      label: "Experiencias",
      labels: { singular: "Experiencia", plural: "Experiencias" },
      fields: [campoTexto("titulo", "Título", 50), campoTexto("descripcion", "Descripción", 130), campoImagen()],
    },
    campoTexto("tituloTambienOrganizo", "Título de las otras actividades", 40),
    {
      name: "tambienOrganizo",
      type: "array",
      label: "Otras actividades",
      labels: { singular: "Actividad", plural: "Actividades" },
      fields: [campoIcono(), campoTexto("texto", "Texto", 40)],
    },
  ],
  "sitios_experiencias",
);
