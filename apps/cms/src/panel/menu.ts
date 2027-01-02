import { estaActiva, puede } from "../permisos/motor";
import type { ClavePermiso } from "../permisos/catalogo";
import type { Persona } from "../permisos/tipos";
import type { Espacio } from "./eleccionDelEspacio";
import {
  RUTA_DE_ALTAS,
  RUTA_DE_CLIENTAS,
  RUTA_DE_COBROS,
  RUTA_DE_EQUIPO,
  RUTA_DE_FOTOS_Y_VIDEOS,
  RUTA_DE_MERCADO_PAGO,
  RUTA_DE_PERSONAS,
  RUTA_DE_PRIMEROS_PASOS,
  RUTA_DE_PRODUCTOS,
  RUTA_DE_SUSCRIPCION,
  RUTA_PARA_REVISAR,
  rutaDelPanel,
} from "./rutas";

/**
 * El menú lateral como datos: qué ítems ve cada persona en cada espacio. Es presentación: el menú no
 * da ni quita acceso, cada vista y cada colección comprueban su permiso ellas mismas. No importa
 * `payload`: lo usan también componentes de cliente.
 */

export type IdDeItem =
  | "inicio"
  | "clientas"
  | "altas"
  | "cobros"
  | "revisar"
  | "personas"
  | "perfiles"
  | "registro"
  | "parametros"
  | "precios"
  | "cupones"
  | "avisosDePago"
  | "mercadoPago"
  | "sitio"
  | "primerosPasos"
  | "productos"
  | "archivos"
  | "equipo"
  | "suscripcion"
  | "verSitio";

export interface ItemDelMenu {
  id: IdDeItem;
  etiqueta: string;
  /** Nombre del ícono de Phosphor, sin el prefijo `ph-`. */
  icono: string;
  ruta: string;
  grupo: "Accesos" | null;
  /** Abre otra página (el sitio público) en vez de una vista del panel. */
  externo: boolean;
  /** Cuántas cosas esperan en el ítem (las revisiones abiertas de «Para revisar»); solo si hay alguna. */
  contador?: number;
}

export interface ContextoDelMenu {
  /** La ruta del panel tal como está configurada (`/admin` por defecto): las del menú cuelgan de ella. */
  rutaDelAdmin: string;
  /** Null cuando la persona no tiene espacio (inactiva o con la contraseña provisoria): solo Inicio. */
  espacio: Espacio | null;
  /** El editor del sitio de la clienta del espacio; null si no tiene sitio. */
  rutaDelSitio: string | null;
  /** La dirección pública del sitio de la clienta del espacio; null si no tiene dominio. */
  urlDelSitio: string | null;
  /** Cuántas revisiones de cobros hay abiertas: el número de «Para revisar». Sin él, el ítem va sin número. */
  revisionesAbiertas?: number;
}

function item(
  id: IdDeItem,
  etiqueta: string,
  icono: string,
  ruta: string,
  grupo: ItemDelMenu["grupo"] = null,
  externo = false,
): ItemDelMenu {
  return { id, etiqueta, icono, ruta, grupo, externo };
}

/** Los ítems del espacio Axs, cada uno con el permiso de ver que lo habilita, en orden. */
function itemsPosiblesDeAxs(rutaDelAdmin: string, revisionesAbiertas: number): readonly { permiso: ClavePermiso; item: ItemDelMenu }[] {
  const en = (ruta: string): string => rutaDelPanel(rutaDelAdmin, ruta);
  const revisar = item("revisar", "Para revisar", "tray", en(RUTA_PARA_REVISAR));
  return [
    { permiso: "clientas.ver", item: item("clientas", "Clientes", "storefront", en(RUTA_DE_CLIENTAS)) },
    // Las altas (diseño del alta con vista previa, sección 12): las vistas piden `altas.ver`; la ficha y «Nueva alta» cuelgan de su ruta.
    { permiso: "altas.ver", item: item("altas", "Altas", "user-plus", en(RUTA_DE_ALTAS)) },
    // Los cobros de Axs (diseño de suscripciones y cobros, sección 12): las vistas piden `cobros.administrar`. «Para revisar» lleva
    // cuántas revisiones hay abiertas; su ruta está debajo de la de Cobros, y el ítem actual es el que cubre la parte más larga.
    { permiso: "cobros.administrar", item: item("cobros", "Cobros", "receipt", en(RUTA_DE_COBROS)) },
    { permiso: "cobros.administrar", item: revisionesAbiertas > 0 ? { ...revisar, contador: revisionesAbiertas } : revisar },
    { permiso: "personas.ver", item: item("personas", "Personas", "users", en(RUTA_DE_PERSONAS), "Accesos") },
    {
      permiso: "perfiles.ver",
      item: item("perfiles", "Perfiles", "identification-badge", en("/collections/perfiles"), "Accesos"),
    },
    {
      permiso: "registro.ver",
      item: item("registro", "Registro de cambios", "clock-counter-clockwise", en("/collections/cambios-de-acceso"), "Accesos"),
    },
    {
      permiso: "parametros.ver",
      item: item("parametros", "Parámetros", "sliders-horizontal", en("/globals/parametros")),
    },
    // Las listas de precios y los cupones son colecciones de Payload: su ruta es la de la colección, y la ficha y el alta
    // cuelgan de ella, así que no necesitan `RUTAS_ASOCIADAS`. Cada ítem pide el permiso con que su colección se lee.
    { permiso: "parametros.ver", item: item("precios", "Precios", "tag", en("/collections/listas-de-precios")) },
    { permiso: "cobros.administrar", item: item("cupones", "Cupones", "ticket", en("/collections/cupones")) },
    // El libro de avisos de Mercado Pago, solo lectura (sección 12): se lee con `cobros.administrar` (L6 del preflight).
    { permiso: "cobros.administrar", item: item("avisosDePago", "Avisos de pago", "bell-ringing", en("/collections/avisos-de-pago")) },
    // Las credenciales de Mercado Pago de Axs (D92): solo con `cobros.configurarCredenciales`, el permiso que pide la vista. Su ruta está
    // debajo de la de Cobros, y el ítem actual es el que cubre la parte más larga.
    { permiso: "cobros.configurarCredenciales", item: item("mercadoPago", "Mercado Pago", "key", en(RUTA_DE_MERCADO_PAGO)) },
  ];
}

function itemsDeAxs(persona: Persona, contexto: ContextoDelMenu): ItemDelMenu[] {
  // El espacio Axs es solo de personas de Axs: una de clienta no lo tiene ni aunque el contexto lo diga.
  if (persona.tipo !== "axs") return [];
  return itemsPosiblesDeAxs(contexto.rutaDelAdmin, contexto.revisionesAbiertas ?? 0)
    .filter(({ permiso }) => puede(persona, permiso))
    .map(({ item }) => item);
}

/** Las etiquetas cambian según quién mira: la clienta dice "Mi sitio", Axs dice "Sitio" (DP16). */
function itemsDeUnaClienta(persona: Persona, contexto: ContextoDelMenu): ItemDelMenu[] {
  const propia = persona.tipo === "clienta";
  const items: ItemDelMenu[] = [];
  if (contexto.rutaDelSitio !== null && puede(persona, "sitio.ver")) {
    items.push(item("sitio", propia ? "Mi sitio" : "Sitio", "browser", contexto.rutaDelSitio));
  }
  // «Primeros pasos» (diseño del alta con vista previa, sección 11): lo que falta para publicar, para quien edita el sitio. Es el manual, así que el
  // ítem queda también después de publicar.
  if (contexto.rutaDelSitio !== null && puede(persona, "sitio.editar")) {
    items.push(item("primerosPasos", "Primeros pasos", "list-checks", rutaDelPanel(contexto.rutaDelAdmin, RUTA_DE_PRIMEROS_PASOS)));
  }
  // Los productos no dependen de que el cliente ya tenga sitio: se cargan antes de armarlo.
  if (puede(persona, "productos.ver")) {
    items.push(item("productos", "Productos", "package", rutaDelPanel(contexto.rutaDelAdmin, RUTA_DE_PRODUCTOS)));
  }
  if (puede(persona, "fotos.ver") || puede(persona, "videos.ver")) {
    items.push(item("archivos", "Fotos y videos", "images-square", rutaDelPanel(contexto.rutaDelAdmin, RUTA_DE_FOTOS_Y_VIDEOS)));
  }
  if (puede(persona, "personas.ver")) {
    items.push(item("equipo", propia ? "Mi equipo" : "Equipo", "users", rutaDelPanel(contexto.rutaDelAdmin, RUTA_DE_EQUIPO)));
  }
  // La suscripción y los cobros del cliente: con `cobros.ver`, el permiso con que se leen (diseño de suscripciones y cobros, sección 11).
  if (puede(persona, "cobros.ver")) {
    items.push(item("suscripcion", "Suscripción", "receipt", rutaDelPanel(contexto.rutaDelAdmin, RUTA_DE_SUSCRIPCION)));
  }
  if (contexto.urlDelSitio !== null) {
    items.push(item("verSitio", "Ver el sitio", "globe", contexto.urlDelSitio, null, true));
  }
  return items;
}

/**
 * Los ítems del menú de una persona en su espacio. Sin persona (una sesión cuyo acceso no se puede
 * resolver), sin espacio o inactiva: solo Inicio.
 */
export function itemsDelMenu(persona: Persona | null, contexto: ContextoDelMenu): ItemDelMenu[] {
  const enUnaClienta = contexto.espacio?.tipo === "clienta";
  const etiquetaDeInicio = enUnaClienta && persona?.tipo === "axs" ? "Resumen" : "Inicio";
  const inicio = item("inicio", etiquetaDeInicio, "house", rutaDelPanel(contexto.rutaDelAdmin, ""));
  if (persona === null || contexto.espacio === null || !estaActiva(persona)) return [inicio];
  return [inicio, ...(enUnaClienta ? itemsDeUnaClienta(persona, contexto) : itemsDeAxs(persona, contexto))];
}

/**
 * Las páginas de Payload que pertenecen a un ítem sin estar bajo su ruta: la página de un archivo es de
 * Fotos y videos; la ficha de una persona, de Personas o del equipo; la de una clienta, de Clientas. Van sin
 * la ruta del panel por delante. Productos y Perfiles no están: su ruta ya es la de la colección, y la ficha y el alta
 * cuelgan de ella.
 */
const RUTAS_ASOCIADAS: Partial<Record<IdDeItem, readonly string[]>> = {
  archivos: ["/collections/medios", "/collections/videos"],
  personas: ["/collections/usuarios"],
  equipo: ["/collections/usuarios"],
  clientas: ["/collections/clientas"],
};

function sinBarraFinal(ruta: string): string {
  return ruta.length > 1 && ruta.endsWith("/") ? ruta.slice(0, -1) : ruta;
}

/** La ruta es la del ítem o una página debajo de ella (por segmentos: `/clientas-x` no es `/clientas`). */
function estaDebajo(ruta: string, base: string): boolean {
  return ruta === base || ruta.startsWith(`${base}/`);
}

/** Cuánto de la ruta cubre el ítem (el largo de su base más larga que la contiene), o -1 si no la cubre. */
function coincidencia(item: ItemDelMenu, ruta: string, rutaDelAdmin: string): number {
  if (item.externo) return -1;
  // Todo está debajo de la ruta del panel: el inicio solo cuenta en su propia ruta.
  if (item.id === "inicio") return ruta === item.ruta ? item.ruta.length : -1;
  const asociadas = (RUTAS_ASOCIADAS[item.id] ?? []).map((asociada) => rutaDelPanel(rutaDelAdmin, asociada));
  const bases = [item.ruta, ...asociadas].filter((base) => estaDebajo(ruta, base));
  return bases.length === 0 ? -1 : Math.max(...bases.map((base) => base.length));
}

/**
 * El ítem de la página en que está la persona, para marcarlo como actual: el que cubre la parte más
 * larga de la ruta. Un ítem externo nunca es el actual. Null si la página no es de ningún ítem del menú
 * (por ejemplo, la cuenta).
 */
export function idDelItemActual(items: readonly ItemDelMenu[], ruta: string): IdDeItem | null {
  const actual = sinBarraFinal(ruta);
  // El inicio está siempre y su ruta es la del panel: de ahí cuelgan las páginas asociadas.
  const rutaDelAdmin = items.find((item) => item.id === "inicio")?.ruta;
  if (rutaDelAdmin === undefined) return null;
  let elegido: { id: IdDeItem; largo: number } | null = null;
  for (const item of items) {
    const largo = coincidencia(item, actual, rutaDelAdmin);
    if (largo >= 0 && (elegido === null || largo > elegido.largo)) elegido = { id: item.id, largo };
  }
  return elegido?.id ?? null;
}

/** La variable CSS con el alto de la barra de arriba del celular (`MenuCliente` la escribe en `<html>`). */
export const VARIABLE_DEL_ALTO_DE_LA_BARRA = "--axs-alto-de-la-barra";

/**
 * El valor de `--axs-alto-de-la-barra` para una barra del menú que mide `alto` píxeles: con la línea de 1px de
 * `.axs-menu` debajo, redondeado hacia arriba para no tapar ni un píxel. Con la barra oculta (en la computadora
 * mide 0) no hay valor, y vale el de la hoja de estilos. La usa la barra de guardar de Payload, que en el celular
 * se pega justo debajo.
 */
export function altoDeLaBarraDelMenu(alto: number): string | null {
  return alto > 0 ? `${Math.ceil(alto) + 1}px` : null;
}

/** La variable CSS con el alto de la fila de datos de un documento, arriba de la de guardar (`MenuCliente`). */
export const VARIABLE_DEL_ALTO_DE_LOS_DATOS = "--axs-alto-de-los-datos";

/**
 * El valor de `--axs-alto-de-los-datos` para la fila de datos de la barra de guardar de Payload
 * (`.doc-controls__content`: «Última modificación», «Creado») que mide `alto` píxeles. En el celular, la barra de
 * guardar se pega con esa fila corrida bajo la barra del menú, así que solo queda a la vista la de guardar. Payload
 * supone un alto fijo (`base(2.8)`), que no vale en un global, donde la fila está vacía, ni con el texto agrandado.
 * Redondea hacia abajo, para que la fila de guardar nunca quede tapada. Sin fila, no hay valor.
 */
export function altoDeLosDatosDelDocumento(alto: number): string | null {
  return alto > 0 ? `${Math.floor(alto)}px` : null;
}
