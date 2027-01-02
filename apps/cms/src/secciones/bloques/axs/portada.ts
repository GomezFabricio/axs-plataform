import type { Block } from "payload";
import { DESTINOS_DEL_ENLACE_SECUNDARIO, type SeccionDeAxsPortada } from "@axs/cms-client";
import type { AxsPortada } from "../../../payload-types";
import { aMedioOSilueta, type ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoImagen, campoTexto } from "../comunes";

/** Cómo se llama cada destino del enlace secundario en el panel. */
const ETIQUETAS_DE_DESTINO = { planes: "Planes", aMedida: "A medida" } as const;

/**
 * La portada de la vidriera (sección 8.1 del diseño del sitio de Axs): el abanico de capturas de sitios de muestra, una sola captura
 * para el celular y, debajo de cada una, la leyenda que dice que son de muestra. Sus dos fotos y sus dos leyendas se piden siempre: es la
 * única exclusiva de Axs que no se puede ocultar, y publicar sin ellas dejaría la primera pantalla sin su prueba (D63). El botón lleva
 * al alta con el plan genérico (la dirección la arma el sitio, nunca el panel) y, con el alta sola cerrada, dice `textoDelBotonSinAlta`.
 */
export const BLOQUE_AXS_PORTADA: Block = bloqueDe("axsPortada", [
  campoTexto("titulo", "Título", 60, { descripcion: "Entra en dos líneas como máximo en el celular." }),
  campoTexto("texto", "Texto", 140, { descripcion: "Hasta 20 palabras." }),
  {
    ...campoImagen("imagen", true),
    label: "Foto del abanico",
    admin: { description: "Las capturas de los sitios de muestra, en una sola imagen. Se ve desde 768 px de ancho. Formatos: JPG, PNG, WebP o AVIF." },
  },
  {
    ...campoImagen("imagenCelular", true),
    label: "Foto para el celular",
    admin: { description: "Una sola captura. Se ve hasta 767 px de ancho. Formatos: JPG, PNG, WebP o AVIF." },
  },
  campoTexto("leyenda", "Leyenda de la foto del abanico", 120, { descripcion: "Va debajo de la foto. Tiene que decir que los sitios son de muestra." }),
  campoTexto("leyendaCelular", "Leyenda de la foto del celular", 120, { descripcion: "Va debajo de la foto del celular. Tiene que decir que el sitio es de muestra." }),
  campoTexto("textoDelBoton", "Texto del botón", 30, { descripcion: "Lleva al alta con el plan genérico. También lo repite la cabecera." }),
  campoTexto("textoDelBotonSinAlta", "Texto del botón con el alta cerrada", 30, {
    descripcion: "Es el de todo botón del plan genérico cuando el alta sola está cerrada o no hay ningún rubro abierto.",
  }),
  {
    name: "enlaceSecundario",
    type: "group",
    label: "Enlace secundario",
    fields: [
      campoTexto("texto", "Texto del enlace", 40),
      {
        name: "destino",
        type: "select",
        label: "Lleva a",
        required: true,
        options: DESTINOS_DEL_ENLACE_SECUNDARIO.map((destino) => ({ label: ETIQUETAS_DE_DESTINO[destino], value: destino })),
      },
    ],
  },
]);

/** La portada guardada, en la forma del contrato. Una foto que falta o es de otro cliente sale ausente (en la vista previa, nula). */
export function aContratoAxsPortada(bloque: AxsPortada, contexto: ContextoDeArmado): SeccionDeAxsPortada {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "axsPortada",
    variante: bloque.variante,
    titulo: bloque.titulo,
    texto: bloque.texto,
    imagen: aMedioOSilueta(bloque.imagen, contexto),
    imagenCelular: aMedioOSilueta(bloque.imagenCelular, contexto),
    leyenda: bloque.leyenda,
    leyendaCelular: bloque.leyendaCelular,
    textoDelBoton: bloque.textoDelBoton,
    textoDelBotonSinAlta: bloque.textoDelBotonSinAlta,
    enlaceSecundario: { texto: bloque.enlaceSecundario.texto, destino: bloque.enlaceSecundario.destino },
  };
}
