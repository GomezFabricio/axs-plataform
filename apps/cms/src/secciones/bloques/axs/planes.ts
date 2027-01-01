import type { Block } from "payload";
import {
  CANTIDAD_DE_PLANES,
  CLAVES_DE_PLAN,
  MAXIMO_DE_LO_QUE_INCLUYE_UN_PLAN,
  MINIMO_DE_LO_QUE_INCLUYE_UN_PLAN,
  type ClaveDePlan,
  type SeccionDeAxsPlanes,
} from "@axs/cms-client";
import type { AxsPlanes } from "../../../payload-types";
import type { ContextoDeArmado } from "../../contrato/comunes";
import { bloqueDe, campoTexto } from "../comunes";
import { aCierreDePagina, aSeo, campoCierreDePagina, campoSeo, listaDeAxs, textoOpcional } from "./comunes";

/** Cómo se llama cada plan en el panel. El nombre que ve el visitante viene de la lista de precios, no de acá. */
const ETIQUETAS_DE_PLAN = { generico: "Genérico", aMedida: "A medida" } as const satisfies Record<ClaveDePlan, string>;

/**
 * Los planes (sección 8.4 del diseño del sitio de Axs): lo que incluye cada uno, el texto de su botón, los extras y los textos que la
 * vidriera escribe junto a un precio. Los montos, el nombre y la descripción de cada plan y de cada extra no se escriben acá: salen de la
 * lista de precios. Los textos de precio (`textos`) son la fuente de todo lo que dice un precio en la vidriera (D39), y cada uno admite
 * solo las marcas de `MARCAS_DE_AXS`; la garantía, su enlace y la nota de los extras son opcionales (D3 del cierre). Es dueña de la página
 * `/planes`, con su `seo` y su cierre (opcional, D3 del cierre). Las listas se piden solo si la sección se ve (D64).
 */
export const BLOQUE_AXS_PLANES: Block = bloqueDe("axsPlanes", [
  campoTexto("titulo", "Título", 60),
  campoTexto("texto", "Texto", 200),
  campoTexto("etiquetaDelMenu", "Texto del menú", 20, { descripcion: "Lo que dice el menú de la cabecera para llegar a esta página." }),
  listaDeAxs({
    nombre: "planes",
    etiqueta: "Planes",
    singular: "Plan",
    plural: "Planes",
    minimo: CANTIDAD_DE_PLANES,
    maximo: CANTIDAD_DE_PLANES,
    descripcion: "Son dos, uno por plan, en el orden en que se ven.",
    campos: [
      {
        name: "plan",
        type: "select",
        label: "Plan",
        required: true,
        options: CLAVES_DE_PLAN.map((clave) => ({ label: ETIQUETAS_DE_PLAN[clave], value: clave })),
      },
      listaDeAxs({
        nombre: "incluye",
        etiqueta: "Lo que incluye",
        singular: "Cosa",
        plural: "Cosas",
        minimo: MINIMO_DE_LO_QUE_INCLUYE_UN_PLAN,
        maximo: MAXIMO_DE_LO_QUE_INCLUYE_UN_PLAN,
        descripcion: `De ${MINIMO_DE_LO_QUE_INCLUYE_UN_PLAN} a ${MAXIMO_DE_LO_QUE_INCLUYE_UN_PLAN}, en el orden en que se ven.`,
        campos: [campoTexto("texto", "Texto", 80)],
      }),
      campoTexto("textoDelBoton", "Texto del botón", 30, { descripcion: "Lleva al alta con este plan." }),
    ],
  }),
  {
    name: "extras",
    type: "group",
    label: "Extras",
    admin: { description: "La lista de extras y sus precios salen de la lista de precios." },
    fields: [campoTexto("titulo", "Título", 60), campoTexto("texto", "Texto", 200)],
  },
  {
    name: "textos",
    type: "group",
    label: "Textos de los precios",
    admin: { description: "Lo que se escribe junto a un precio en todas las páginas. Las marcas entre llaves se reemplazan por el dato." },
    fields: [
      campoTexto("porMes", "Por mes", 20, { descripcion: "Por ejemplo «por mes»." }),
      campoTexto("porAno", "Por año", 20, { descripcion: "Por ejemplo «por año»." }),
      campoTexto("desde", "Desde", 20, { descripcion: "Por ejemplo «Desde»." }),
      campoTexto("ahorroAnual", "Ahorro del plan anual", 80, { descripcion: "Se puede usar {porcentaje}." }),
      campoTexto("conPagoInicial", "Con pago inicial", 120, { descripcion: "Se puede usar {monto} y {cuotas}. Se ve con dos cuotas o más." }),
      campoTexto("pagoInicialDeContado", "Pago inicial de contado", 120, { descripcion: "Se puede usar {monto}. Se ve si el pago inicial es en una sola cuota." }),
      campoTexto("sinPagoInicial", "Sin pago inicial", 60),
      campoTexto("cambioDePrecios", "Aviso de cambio de precios", 120, { descripcion: "Se puede usar {fecha}. Se ve solo si hay una lista de precios próxima." }),
      campoTexto("sinPrecios", "Cuando los precios no llegan", 160, { descripcion: "Se ve si la lista de precios no se puede leer." }),
      campoTexto("garantia", "Garantía", 160, {
        obligatorio: false,
        descripcion: "Va debajo de los planes del inicio. Se puede usar {plazo}, los días para arrepentirse. Vacía, no se ve.",
      }),
      campoTexto("textoDelEnlaceDeLaGarantia", "Texto del enlace de la garantía", 40, {
        obligatorio: false,
        descripcion: "Lleva a la página del botón de arrepentimiento. Vacío, la garantía va sin enlace.",
      }),
      campoTexto("notaDeLosExtras", "Nota de cada extra", 30, { obligatorio: false, descripcion: "Va debajo del precio de cada extra, por ejemplo «una sola vez». Vacía, no se ve." }),
    ],
  },
  campoTexto("textoDelEnlace", "Texto del enlace del resumen", 40, { descripcion: "El enlace del resumen del inicio a la página de los planes." }),
  campoCierreDePagina("Lleva al alta con el plan genérico."),
  campoSeo(),
]);

/** Los planes guardados, en la forma del contrato. */
export function aContratoAxsPlanes(bloque: AxsPlanes, contexto: ContextoDeArmado): SeccionDeAxsPlanes {
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "axsPlanes",
    variante: bloque.variante,
    titulo: bloque.titulo,
    texto: bloque.texto,
    etiquetaDelMenu: bloque.etiquetaDelMenu,
    seo: aSeo(bloque.seo, contexto),
    planes: (bloque.planes ?? []).map((plan) => ({
      plan: plan.plan,
      incluye: (plan.incluye ?? []).map((cosa) => cosa.texto),
      textoDelBoton: plan.textoDelBoton,
    })),
    extras: { titulo: bloque.extras.titulo, texto: bloque.extras.texto },
    textos: {
      porMes: bloque.textos.porMes,
      porAno: bloque.textos.porAno,
      desde: bloque.textos.desde,
      ahorroAnual: bloque.textos.ahorroAnual,
      conPagoInicial: bloque.textos.conPagoInicial,
      pagoInicialDeContado: bloque.textos.pagoInicialDeContado,
      sinPagoInicial: bloque.textos.sinPagoInicial,
      cambioDePrecios: bloque.textos.cambioDePrecios,
      sinPrecios: bloque.textos.sinPrecios,
      garantia: textoOpcional(bloque.textos.garantia),
      textoDelEnlaceDeLaGarantia: textoOpcional(bloque.textos.textoDelEnlaceDeLaGarantia),
      notaDeLosExtras: textoOpcional(bloque.textos.notaDeLosExtras),
    },
    textoDelEnlace: bloque.textoDelEnlace,
    cierre: aCierreDePagina(bloque.cierre),
  };
}
