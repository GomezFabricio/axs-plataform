import type { Block, RelationshipField } from "payload";
import { relationship, type RelationshipFieldManyValidation } from "payload/shared";
import { MAXIMO_DE_COMBOS, PERFUMES_DE_UN_COMBO, type Accion, type Combo, type SeccionDeDecantsCombos } from "@axs/cms-client";
import type { DecantsCombos } from "../../../payload-types";
import { aAccion, aMedioOpcional, aPrecio, esFotoIlustrativa, type ContextoDeArmado } from "../../contrato/comunes";
import { productoElegido, productosDisponibles } from "../../contrato/productos";
import { moldeDe } from "../../reglas/cadaGuardado";
import { bloqueDe, campoImagen, campoPrecio, campoTexto } from "../comunes";
import { aTextos, campoTextos, camposDeLaConsulta, soloProductosDeLaClientaDelSitio } from "../deProductos";

const TEXTOS = ["consultar"] as const;

/** Lo que dice la regla de cada guardado y la validación al publicar cuando un combo no lleva exactamente tres perfumes. */
export const MENSAJE_DE_TRES_PERFUMES = "Un combo lleva tres perfumes.";

/**
 * Al publicar, un combo de una sección visible lleva exactamente tres perfumes. Una sección oculta puede tener un combo a medio
 * cargar y no frena la publicación del resto (como la foto de una sección de catálogo). La existencia y el tipo de cada id los
 * mira, después, la validación de Payload para las relaciones; que sean del cliente del sitio, la regla de los productos.
 */
const validarLosPerfumesDelCombo: RelationshipFieldManyValidation = (valor, opciones) => {
  const bloque = opciones.blockData as Record<string, unknown> | undefined;
  if (bloque?.["visible"] === false) return true;
  if (!Array.isArray(valor) || valor.length !== PERFUMES_DE_UN_COMBO) return MENSAJE_DE_TRES_PERFUMES;
  return relationship(valor, opciones);
};

/**
 * Los tres perfumes de un combo: una relación con los productos del cliente del sitio que guarda solo los ids (quien arma los
 * busca aparte). `custom.cantidadExacta` la lee la regla de cada guardado: dos o cuatro perfumes no se guardan, ni en un borrador.
 */
function campoDeLosPerfumes(): RelationshipField {
  return {
    name: "productos",
    type: "relationship",
    label: "Perfumes",
    relationTo: "productos",
    hasMany: true,
    maxRows: PERFUMES_DE_UN_COMBO,
    maxDepth: 0,
    filterOptions: soloProductosDeLaClientaDelSitio,
    validate: validarLosPerfumesDelCombo,
    custom: { cantidadExacta: PERFUMES_DE_UN_COMBO, mensajeDeLaCantidad: MENSAJE_DE_TRES_PERFUMES },
    admin: { description: `Elegí ${PERFUMES_DE_UN_COMBO} perfumes. Si alguno se desactiva, el combo deja de mostrarse.` },
  };
}

/**
 * «Combos» (sección 8.3 del diseño del sitio de decants): tres decants por ocasión, para quien regala. Nace oculta. El precio de
 * un combo pasa por publicar, porque vive en el sitio y no en la colección de productos.
 */
export const BLOQUE_DECANTS_COMBOS: Block = bloqueDe("decantsCombos", [
  campoTexto("titulo", "Título", 60),
  campoTexto("bajada", "Bajada", 140, { obligatorio: false }),
  {
    name: "combos",
    type: "array",
    label: "Combos",
    labels: { singular: "Combo", plural: "Combos" },
    maxRows: MAXIMO_DE_COMBOS,
    admin: { description: `De 1 a ${MAXIMO_DE_COMBOS} combos, en el orden en que se ven. El primero se ve más grande.` },
    fields: [
      campoTexto("nombre", "Nombre", 40),
      campoTexto("ocasion", "Ocasión", 80, { descripcion: "Para quién o para qué es. Por ejemplo: «Para alguien que no sabe por dónde empezar»." }),
      campoDeLosPerfumes(),
      campoPrecio(),
      { ...campoImagen("imagen", false), admin: { description: "Opcional. Formatos: JPG, PNG, WebP o AVIF." } },
    ],
  },
  ...camposDeLaConsulta("El mensaje que abre el chat de cada combo. {combo} se cambia por el nombre del combo."),
  campoTextos(TEXTOS),
]);

/**
 * Los combos guardados que se pueden entregar: los que tienen sus tres perfumes entre los productos que el armado puede mostrar
 * (activos, del cliente del sitio y, en lo publicado, con foto y no de ejemplo). Si falta alguno, el combo no llega; con
 * `ocultarSinPrecio`, tampoco el combo que no tiene monto. Sin ninguno, la lista llega vacía y la sección no se dibuja. La foto del
 * combo marcada como ilustrativa no llega, aunque una regla fallara, salvo en un molde que las acepta en todo el sitio
 * (`fotosIlustrativasEnTodoElSitio`, el de decants por D8 del rediseño). Sin el dato del molde, no llega.
 */
export function aContratoDecantsCombos(bloque: DecantsCombos, contexto: ContextoDeArmado): SeccionDeDecantsCombos {
  const disponibles = productosDisponibles(contexto);
  const aceptaIlustrativas = moldeDe(contexto.molde)?.fotosIlustrativasEnTodoElSitio === true;
  const combos = (bloque.combos ?? []).flatMap((combo): Combo[] => {
    const productos = (combo.productos ?? []).map((elegido) => productoElegido(elegido, disponibles));
    if (productos.length !== PERFUMES_DE_UN_COMBO || productos.some((producto) => producto === null)) return [];
    const precio = aPrecio(combo.precio, contexto.ahora) ?? { monto: null, desde: false, promocional: null, promocionHasta: null };
    // Los combos quedan ocultos hasta tener precio (sección 8.3): en un molde que oculta en todo el sitio lo que no tiene precio (D22), un
    // combo sin monto no llega, ni publicado ni en la vista previa. En los demás moldes llega como «A consultar», como siempre.
    if (contexto.ocultarSinPrecio === true && precio.monto === null) return [];
    return [
      {
        nombre: combo.nombre,
        ocasion: combo.ocasion,
        productos: productos as Combo["productos"],
        precio,
        imagen: esFotoIlustrativa(combo.imagen, contexto.clientaId) && !aceptaIlustrativas ? null : aMedioOpcional(combo.imagen, contexto.clientaId),
      },
    ];
  });
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "decantsCombos",
    variante: bloque.variante,
    titulo: bloque.titulo,
    bajada: bloque.bajada || null,
    combos: combos.slice(0, MAXIMO_DE_COMBOS),
    accion: aAccion(bloque.accion) as Accion,
    mensajeDeConsulta: bloque.mensajeDeConsulta,
    textos: aTextos(bloque.textos, TEXTOS),
  };
}
