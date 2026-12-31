import { text } from "payload/shared";
import type { Block, Condition, GroupField, SelectField, TextFieldValidation } from "payload";
import {
  ETIQUETAS_DE_LAS_PRESENTACIONES_SIN_PRECIO,
  ETIQUETAS_DE_LOS_FILTROS,
  GRUPOS_DE_FILTROS,
  GRUPOS_DE_FILTROS_DE_PARTIDA,
  LARGO_DE_LA_AYUDA,
  MAXIMO_DE_GRUPOS_DE_FILTROS,
  MINIMO_PARA_FILTROS,
  MOLDES,
  PRESENTACIONES_SIN_PRECIO,
  TEXTOS_DE_LA_VITRINA_OPCIONALES,
  TEXTOS_DE_PARTIDA_DEL_CATALOGO,
  vocabularioDeProducto,
  type Accion,
  type ClaveMoldeVigente,
  type GrupoDeFiltro,
  type SeccionDeCatalogo,
} from "@axs/cms-client";
import type { Catalogo } from "../../payload-types";
import { rotulosDeOpcionesSegunElMolde, textoSegunElMolde } from "../../panel/textoSegunElMolde";
import { aAccion, type ContextoDeArmado } from "../contrato/comunes";
import { productosDelContexto, soloLoQueTienePrecio } from "../contrato/productos";
import { bloqueDe, campoTexto } from "./comunes";
import { TEXTOS_DE_DECANTS, TEXTOS_DE_LA_FICHA, TEXTOS_DE_LA_VITRINA, aTextos, campoTextos, camposDeLaConsulta, vocabularioDelEspacio } from "./deProductos";

const TEXTOS = ["todos", "verMas", "sinResultados", ...TEXTOS_DE_LA_FICHA, ...TEXTOS_DE_DECANTS, ...TEXTOS_DE_LA_VITRINA] as const;

/** La variante del catálogo que dibuja la pirámide, la ficha con su dirección y la ayuda (DP1 del rediseño de los sitios). */
const VARIANTE_VITRINA = "vitrina";

/** Los campos de la vitrina se ven solo con ella: en las demás no hay nada que decir y Payload no los valida. */
const soloEnLaVitrina: Condition = (_datos, _hermanos, { blockData }) => blockData?.["variante"] === VARIANTE_VITRINA;

/** El mensaje cuando la ayuda se completa a medias: el título, el texto y el botón van juntos o no van. */
export const MENSAJE_DE_LA_AYUDA_A_MEDIAS = "Completá el título, el texto y el botón de la ayuda, o dejalos los tres vacíos.";

const PARTES_DE_LA_AYUDA = ["titulo", "texto", "boton"] as const;

/**
 * Un campo de la ayuda: opcional por sí solo, pero si alguno de los tres tiene texto, los tres lo piden (la ayuda es un título, un
 * texto y un botón). Payload valida solo lo que se publica; un borrador a medias no se frena.
 */
function validarLaAyuda(valor: string | null | undefined, opciones: Parameters<TextFieldValidation>[1]): ReturnType<TextFieldValidation> {
  const largo = text(valor, opciones);
  if (largo !== true) return largo;
  const hermanos = opciones.siblingData as Record<string, unknown> | undefined;
  const hayAlguno = PARTES_DE_LA_AYUDA.some((parte) => typeof hermanos?.[parte] === "string" && hermanos[parte].trim() !== "");
  return hayAlguno && (valor ?? "").trim() === "" ? MENSAJE_DE_LA_AYUDA_A_MEDIAS : true;
}

/**
 * «¿No sabés por cuál empezar?», una ayuda opcional del catálogo en vitrina (DP13): un título, un texto y un botón de consulta que
 * abre la acción de la sección. Vacía, no se dibuja.
 */
function campoAyuda(): GroupField {
  const campo = (nombre: (typeof PARTES_DE_LA_AYUDA)[number], etiqueta: string) => ({
    name: nombre,
    type: "text" as const,
    label: etiqueta,
    maxLength: LARGO_DE_LA_AYUDA[nombre],
    validate: validarLaAyuda,
  });
  return {
    name: "ayuda",
    type: "group",
    label: "Ayuda para elegir",
    admin: {
      description: "Un mensaje para quien no sabe qué elegir, con un botón que le escribe al negocio. Si lo dejás vacío, no se muestra.",
      condition: soloEnLaVitrina,
    },
    fields: [campo("titulo", "Título"), campo("texto", "Texto"), campo("boton", "Botón")],
  };
}

/** Los textos de la vitrina se esconden en las demás variantes (los de siempre se ven en todas). */
const CONDICIONES_DE_LOS_TEXTOS = Object.fromEntries(TEXTOS_DE_LA_VITRINA.map((texto) => [texto, soloEnLaVitrina]));

/**
 * Los grupos que el panel ofrece en un catálogo: los del molde del sitio (`vocabularioDeProducto`: en perfumes y decants, los de
 * siempre; en comercios, la categoría y la marca) y, además, los que el bloque ya tiene elegidos (F2 del preflight del molde de
 * comercios). Payload aplica este filtro también al validar el guardado: sin los ya elegidos, pasar de molde un sitio con un catálogo
 * (de perfumes a comercios con género y familia, o al revés con la categoría) fallaría con un «selección inválida» que no dice nada.
 * Así un valor guardado sigue valiendo y el armado del contenido decide qué grupos manda. Los nombres según el molde («Marca» donde perfumes
 * dice «Casa») no salen de acá: Payload dibuja los de las `options` fijas, y los cambia `SelectSegunElMolde` (ver `CAMPO_GRUPOS_DE_FILTROS`).
 */
function gruposQueSeOfrecen({ data, options, siblingData }: { data: unknown; options: SelectField["options"]; siblingData: unknown }): SelectField["options"] {
  const delMolde: readonly string[] = vocabularioDeProducto((data as { molde?: unknown } | undefined)?.molde).gruposDeFiltrosQueSeOfrecen;
  const elegidos = (siblingData as { gruposDeFiltros?: unknown } | undefined)?.gruposDeFiltros;
  const yaElegidos: readonly unknown[] = Array.isArray(elegidos) ? elegidos : [];
  return options.filter((opcion) => {
    const valor = typeof opcion === "string" ? opcion : opcion.value;
    return delMolde.includes(valor) || yaElegidos.includes(valor);
  });
}

/**
 * Los grupos por los que filtra el catálogo, de uno a tres y en el orden en que se ven (el del panel es el de la pantalla). Por
 * defecto, los de siempre: género y familia. No se repiten ni son más de tres: Payload no valida un borrador, así que lo hace
 * cumplir la regla de cada guardado (`reglas/cadaGuardado.ts`). El panel ofrece los del molde (`gruposQueSeOfrecen`).
 */
const CAMPO_GRUPOS_DE_FILTROS: SelectField = {
  name: "gruposDeFiltros",
  type: "select",
  label: "Filtros que se ofrecen",
  hasMany: true,
  required: true,
  // Un `select` de varias opciones no tiene `maxRows` en Payload: el tope lo hace cumplir la regla de cada guardado.
  custom: { maximoDeOpciones: MAXIMO_DE_GRUPOS_DE_FILTROS },
  // Los de partida son los del molde del sitio del espacio (`vocabularioDelEspacio`): género y familia salvo en comercios, que arranca con
  // la categoría y la marca. En el espacio de Axs, sin sitio, los de siempre.
  defaultValue: async ({ req }) => [...(await vocabularioDelEspacio(req)).gruposDeFiltrosDePartida],
  options: GRUPOS_DE_FILTROS.map((grupo) => ({ label: ETIQUETAS_DE_LOS_FILTROS[grupo], value: grupo })),
  filterOptions: gruposQueSeOfrecen,
  admin: {
    isSortable: true,
    components: rotulosDeOpcionesSegunElMolde({
      campoDelMolde: "molde",
      conDatosDePerfume: vocabularioDeProducto(undefined).etiquetasDeLosFiltros,
      sinDatosDePerfume: vocabularioDeProducto("comercios").etiquetasDeLosFiltros,
    }),
    description: "De uno a tres, en el orden en que se ven. Un grupo con un solo valor distinto no se muestra.",
  },
};

/** La descripción de siempre de la opción de la presentación sin precio; un molde sin datos de perfume la dice con sus palabras. */
const DESCRIPCION_DE_LAS_PRESENTACIONES_SIN_PRECIO =
  "Si no la mostrás, un perfume que no tiene ninguna presentación con precio tampoco se ve. En el sitio de decants vale para todo el sitio (promociones, combos y demás); en los otros sitios, solo para el catálogo.";

/**
 * Qué hace el catálogo con una presentación que no tiene monto. «A consultar» es lo de siempre; «No mostrarla» la saca, y saca
 * el producto que no tiene ninguna con monto: lo aplica el endpoint, el sitio no decide qué presentación ver. En un molde que lo
 * declara (`ocultaSinPrecioEnTodoElSitio`, el de decants, D22) vale para todo el sitio: las promociones, los destacados, los combos
 * y el lujo tampoco la muestran. En los demás, solo para el catálogo.
 */
const CAMPO_PRESENTACIONES_SIN_PRECIO: SelectField = {
  name: "presentacionesSinPrecio",
  type: "select",
  label: "Una presentación sin precio",
  defaultValue: "aConsultar",
  options: PRESENTACIONES_SIN_PRECIO.map((opcion) => ({ label: ETIQUETAS_DE_LAS_PRESENTACIONES_SIN_PRECIO[opcion], value: opcion })),
  admin: {
    description: DESCRIPCION_DE_LAS_PRESENTACIONES_SIN_PRECIO,
    components: textoSegunElMolde({
      campoDelMolde: "molde",
      como: "descripcion",
      conDatosDePerfume: DESCRIPCION_DE_LAS_PRESENTACIONES_SIN_PRECIO,
      sinDatosDePerfume: "Si no la mostrás, un producto que no tiene ninguna opción con precio tampoco se ve.",
    }),
  },
};

/**
 * Todos los productos activos del cliente, en el orden del panel, para encontrar uno y consultarlo (diseño del molde de
 * perfumerías, sección 6.1). El bloque no guarda productos: los arma el endpoint. Visible sin ningún producto activo no se
 * publica (regla del catálogo, `reglas/publicacion.ts`).
 */
export const BLOQUE_CATALOGO: Block = bloqueDe("catalogo", [
  campoTexto("titulo", "Título", 60),
  campoTexto("bajada", "Bajada", 140, { obligatorio: false }),
  {
    name: "mostrarFiltros",
    type: "checkbox",
    label: "Mostrar los filtros",
    defaultValue: true,
    admin: { description: "Los filtros se ven cuando el catálogo tiene productos suficientes para que sirvan." },
  },
  CAMPO_GRUPOS_DE_FILTROS,
  CAMPO_PRESENTACIONES_SIN_PRECIO,
  ...camposDeLaConsulta(),
  campoTextos(TEXTOS, CONDICIONES_DE_LOS_TEXTOS),
  campoAyuda(),
]);

/**
 * Los grupos guardados, en su orden, sin repetir y sin lo que no es un grupo (un dato guardado saltando las reglas). Sin ninguno
 * valen los de siempre: género y familia.
 */
function gruposDe(guardados: readonly unknown[] | null | undefined): GrupoDeFiltro[] {
  const grupos = [...new Set((guardados ?? []).filter((grupo): grupo is GrupoDeFiltro => (GRUPOS_DE_FILTROS as readonly unknown[]).includes(grupo)))];
  return grupos.length === 0 ? [...GRUPOS_DE_FILTROS_DE_PARTIDA] : grupos.slice(0, MAXIMO_DE_GRUPOS_DE_FILTROS);
}

/** Desde cuántos productos filtra el catálogo: el mínimo que declara el molde del sitio o, sin molde o sin mínimo, el de siempre. */
function minimoParaFiltrosDe(contexto: ContextoDeArmado): number {
  return (contexto.molde !== undefined && Object.hasOwn(MOLDES, contexto.molde) ? MOLDES[contexto.molde as ClaveMoldeVigente].minimoParaFiltros : undefined) ?? MINIMO_PARA_FILTROS;
}

/**
 * Los textos guardados. Los de la vitrina que faltan salen con el de partida (un catálogo que nunca los tuvo se arma igual) y la
 * fuente de la pirámide y la leyenda de la etiqueta, que pueden quedar vacías, salen vacías si no hay nada. El de la botella, que ya
 * no se usa, sale con el de partida si no hay. En un molde sin datos de perfume, los que solo los usan salen vacíos (`aTextos`).
 */
function textosDelCatalogo(bloque: Catalogo, molde: ContextoDeArmado["molde"]): SeccionDeCatalogo["textos"] {
  const guardados = aTextos(bloque.textos, TEXTOS, molde);
  const opcionales = new Set<string>(TEXTOS_DE_LA_VITRINA_OPCIONALES);
  const completos = Object.fromEntries(
    TEXTOS_DE_LA_VITRINA.map((nombre) => [nombre, guardados[nombre] ?? (opcionales.has(nombre) ? "" : TEXTOS_DE_PARTIDA_DEL_CATALOGO[nombre])]),
  );
  // `botella` ya no se muestra ni se valida (D29): un nulo que llegue por la API no rompe el contrato.
  return { ...guardados, botella: guardados.botella ?? TEXTOS_DE_PARTIDA_DEL_CATALOGO.botella, ...completos };
}

/**
 * Cómo se llama cada grupo de filtros de la sección, en el vocabulario del molde (diseño 5.2): solo los de sus grupos, así el contenido
 * de un comercio no dice «Familia olfativa». Un grupo que el molde no nombra (uno guardado de cuando el sitio tenía otro molde) no lleva
 * etiqueta: sin datos de ese grupo, no se ofrece.
 */
function etiquetasDeLosFiltrosDe(grupos: readonly GrupoDeFiltro[], molde: ContextoDeArmado["molde"]): SeccionDeCatalogo["etiquetasDeLosFiltros"] {
  const delMolde = vocabularioDeProducto(molde).etiquetasDeLosFiltros;
  return Object.fromEntries(grupos.flatMap((grupo) => (delMolde[grupo] === undefined ? [] : [[grupo, delMolde[grupo]]])));
}

/** La ayuda con sus tres textos; con alguno vacío es nula, y el sitio no la dibuja. */
function ayudaDe(ayuda: Catalogo["ayuda"]): SeccionDeCatalogo["ayuda"] {
  const titulo = ayuda?.titulo?.trim();
  const texto = ayuda?.texto?.trim();
  const boton = ayuda?.boton?.trim();
  return titulo && texto && boton ? { titulo, texto, boton } : null;
}

/**
 * El catálogo guardado, con los productos del contexto. Sin acción completa la sección no cumple el contrato. Con «no mostrar
 * la presentación sin precio», la que no tiene monto no llega y el producto sin ninguna con monto tampoco; la opción misma no
 * viaja: la aplica el CMS. Las etiquetas de los filtros y el prefijo de la ficha salen del molde del sitio (`vocabularioDeProducto`):
 * la sección no lo conoce.
 */
export function aContratoCatalogo(bloque: Catalogo, contexto: ContextoDeArmado): SeccionDeCatalogo {
  const productos = productosDelContexto(contexto);
  const gruposDeFiltros = gruposDe(bloque.gruposDeFiltros);
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "catalogo",
    variante: bloque.variante,
    titulo: bloque.titulo,
    bajada: bloque.bajada || null,
    mostrarFiltros: bloque.mostrarFiltros !== false,
    gruposDeFiltros,
    etiquetasDeLosFiltros: etiquetasDeLosFiltrosDe(gruposDeFiltros, contexto.molde),
    prefijoDeLaFicha: vocabularioDeProducto(contexto.molde).prefijoDeLaFicha,
    minimoParaFiltros: minimoParaFiltrosDe(contexto),
    accion: aAccion(bloque.accion) as Accion,
    mensajeDeConsulta: bloque.mensajeDeConsulta,
    textos: textosDelCatalogo(bloque, contexto.molde),
    ayuda: bloque.variante === VARIANTE_VITRINA ? ayudaDe(bloque.ayuda) : null,
    productos: bloque.presentacionesSinPrecio === "ocultar" ? soloLoQueTienePrecio(productos) : productos,
  };
}
