import type { Block } from "payload";
import type { SeccionDeLocal } from "@axs/cms-client";
import type { Local } from "../../payload-types";
import { aBotonObligatorio, aMedioOSilueta, type ContextoDeArmado } from "../contrato/comunes";
import { bloqueDe, campoBoton, campoFotoDeLaVariante, campoTexto } from "./comunes";

/** Cuántas filas de horarios entran (una por día, diseño del molde de perfumerías, sección 6.4). */
export const MAXIMO_DE_HORARIOS = 7;

/** La variante que dibuja la foto del local: en `datos` no hay foto. */
const VARIANTE_CON_FOTO = "fotoYDatos";

/**
 * Dónde queda y cuándo abre (diseño del molde de perfumerías, sección 6.4). Sin mapa incrustado: el botón abre el mapa del
 * teléfono. La foto se pide solo en `fotoYDatos` y solo si la sección se ve (`campoFotoDeLaVariante`, D44).
 */
export const BLOQUE_LOCAL: Block = bloqueDe("local", [
  campoTexto("titulo", "Título", 60),
  campoTexto("direccion", "Dirección", 120),
  campoTexto("referencia", "Referencia", 80, { obligatorio: false, descripcion: "Por ejemplo, «frente a la plaza San Martín». Puede quedar vacía." }),
  {
    name: "horarios",
    type: "array",
    label: "Horarios",
    labels: { singular: "Horario", plural: "Horarios" },
    maxRows: MAXIMO_DE_HORARIOS,
    admin: { description: `Hasta ${MAXIMO_DE_HORARIOS} filas, en el orden en que se ven.` },
    fields: [campoTexto("dias", "Días", 40), campoTexto("horas", "Horas", 40)],
  },
  campoBoton("boton", false, 28),
  { ...campoFotoDeLaVariante(VARIANTE_CON_FOTO), admin: { description: "Se ve en el diseño «Foto y datos». Formatos: JPG, PNG, WebP o AVIF." } },
]);

/** El local guardado. En `datos` la foto no se dibuja y llega nula; en `fotoYDatos`, como toda foto de catálogo. */
export function aContratoLocal(bloque: Local, contexto: ContextoDeArmado): SeccionDeLocal {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "local",
    variante: bloque.variante,
    titulo: bloque.titulo,
    direccion: bloque.direccion,
    referencia: bloque.referencia || null,
    horarios: (bloque.horarios ?? []).map((horario) => ({ dias: horario.dias, horas: horario.horas })),
    boton: aBotonObligatorio(bloque.boton),
    imagen: bloque.variante === VARIANTE_CON_FOTO ? aMedioOSilueta(bloque.imagen, contexto) : null,
  };
}
