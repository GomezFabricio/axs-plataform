import type { Block } from "payload";
import type { SeccionDeAxsLujo } from "@axs/cms-client";
import type { AxsLujo } from "../../../payload-types";
import { aMedioOSilueta, aMedioOpcional, aVideoDto, type ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoEnlace, campoFotoDeCatalogo, campoImagen, campoTexto } from "../comunes";
import { aEnlaceDeAxs, campoVideoDeCatalogo } from "./comunes";

/**
 * «Lujo» (sección 8.6 del diseño del sitio de Axs): una grabación de 10 segundos del giro de un producto de decants, que se reproduce
 * cuando la persona la toca (el `<video>` lleva controles y el póster y no suena solo). El video y el póster se piden solo si la
 * sección se ve: nace oculta, porque el material de lujo vive fuera de git y se sube desde el panel (D63, B5 del preflight). `textoDelPrecio`
 * lleva la marca `{monto}`, el precio del extra «Producto nuevo en una sección de lujo». La demo y la captura de la sección quieta
 * son opcionales.
 */
export const BLOQUE_AXS_LUJO: Block = bloqueDe("axsLujo", [
  campoTexto("titulo", "Título", 60),
  campoTexto("texto", "Texto", 240),
  campoVideoDeCatalogo("video"),
  { ...campoFotoDeCatalogo("poster"), label: "Póster del video", admin: { description: "Se ve antes de reproducir el video. Formatos: JPG, PNG, WebP o AVIF." } },
  campoTexto("textoDelPrecio", "Texto del precio", 120, { descripcion: "Se puede usar {monto}: el precio del extra, tal como está en la lista de precios." }),
  {
    name: "enlaceALaDemo",
    type: "group",
    label: "Enlace a la demo",
    fields: [
      campoTexto("texto", "Texto del enlace", 40, { obligatorio: false, descripcion: "Si lo dejás vacío, la sección no lleva enlace." }),
      { ...campoEnlace("url"), admin: { description: "Empieza con https://. Si lo dejás vacío, la sección no lleva enlace." } },
    ],
  },
  campoTexto("nota", "Nota", 120, { descripcion: "Por ejemplo «Se cotizan aparte del diseño.»." }),
  campoTexto("textoDelBoton", "Texto del botón de la grabación", 30),
  campoTexto("detalleDelVideo", "Detalle del video", 40, { descripcion: "Va dentro del botón, por ejemplo «10 s, sin sonido»." }),
  {
    name: "captura",
    type: "group",
    label: "Captura de la sección quieta",
    admin: { description: "Opcional. La misma sección, quieta, en el sitio del cliente. Sin foto, no se ve." },
    fields: [
      { ...campoImagen("imagen", false), label: "Captura" },
      campoTexto("leyenda", "Leyenda de la captura", 160, { obligatorio: false, descripcion: "Va debajo de la captura." }),
    ],
  },
]);

/**
 * El lujo guardado, en la forma del contrato. El video de otro cliente sale con la dirección vacía (como las fotos). La captura llega
 * solo si tiene foto del cliente: una foto ausente o ajena no deja una captura sin imagen.
 */
export function aContratoAxsLujo(bloque: AxsLujo, contexto: ContextoDeArmado): SeccionDeAxsLujo {
  const capturaDeLaSeccion = aMedioOpcional(bloque.captura?.imagen, contexto.clientaId);
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "axsLujo",
    variante: bloque.variante,
    titulo: bloque.titulo,
    texto: bloque.texto,
    video: aVideoDto(bloque.video, contexto.clientaId),
    poster: aMedioOSilueta(bloque.poster, contexto),
    textoDelPrecio: bloque.textoDelPrecio,
    enlaceALaDemo: aEnlaceDeAxs(bloque.enlaceALaDemo),
    nota: bloque.nota,
    textoDelBoton: bloque.textoDelBoton,
    detalleDelVideo: bloque.detalleDelVideo,
    captura: capturaDeLaSeccion === null ? null : { imagen: capturaDeLaSeccion, leyenda: bloque.captura?.leyenda ?? "" },
  };
}
