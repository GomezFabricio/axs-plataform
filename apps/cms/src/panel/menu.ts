import { estaActiva, puede } from "../permisos/motor";
import type { ClavePermiso } from "../permisos/catalogo";
import type { Persona } from "../permisos/tipos";
import type { Espacio } from "./eleccionDelEspacio";

/**
 * El menú lateral como datos: qué ítems ve cada persona en cada espacio. Es presentación: el menú no
 * da ni quita acceso, cada vista y cada colección comprueban su permiso ellas mismas. No importa
 * `payload`: lo usan también componentes de cliente.
 */

export type IdDeItem =
  | "inicio"
  | "clientas"
  | "personas"
  | "perfiles"
  | "registro"
  | "parametros"
  | "sitio"
  | "archivos"
  | "equipo"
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
}

export interface ContextoDelMenu {
  /** Null cuando la persona no tiene espacio (inactiva o con la contraseña provisoria): solo Inicio. */
  espacio: Espacio | null;
  /** El editor del sitio de la clienta del espacio; null si no tiene sitio. */
  rutaDelSitio: string | null;
  /** La dirección pública del sitio de la clienta del espacio; null si no tiene dominio. */
  urlDelSitio: string | null;
}

const RUTA_DE_INICIO = "/admin";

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
const ITEMS_DE_AXS: readonly { permiso: ClavePermiso; item: ItemDelMenu }[] = [
  { permiso: "clientas.ver", item: item("clientas", "Clientas", "storefront", "/admin/clientas") },
  { permiso: "personas.ver", item: item("personas", "Personas", "users", "/admin/personas", "Accesos") },
  {
    permiso: "perfiles.ver",
    item: item("perfiles", "Perfiles", "identification-badge", "/admin/collections/perfiles", "Accesos"),
  },
  {
    permiso: "registro.ver",
    item: item("registro", "Registro de cambios", "clock-counter-clockwise", "/admin/collections/cambios-de-acceso", "Accesos"),
  },
  {
    permiso: "parametros.ver",
    item: item("parametros", "Parámetros", "sliders-horizontal", "/admin/globals/parametros"),
  },
];

function itemsDeAxs(persona: Persona): ItemDelMenu[] {
  // El espacio Axs es solo de personas de Axs: una de clienta no lo tiene ni aunque el contexto lo diga.
  if (persona.tipo !== "axs") return [];
  return ITEMS_DE_AXS.filter(({ permiso }) => puede(persona, permiso)).map(({ item }) => item);
}

/** Las etiquetas cambian según quién mira: la clienta dice "Mi sitio", Axs dice "Sitio" (DP16). */
function itemsDeUnaClienta(persona: Persona, contexto: ContextoDelMenu): ItemDelMenu[] {
  const propia = persona.tipo === "clienta";
  const items: ItemDelMenu[] = [];
  if (contexto.rutaDelSitio !== null && puede(persona, "sitio.ver")) {
    items.push(item("sitio", propia ? "Mi sitio" : "Sitio", "browser", contexto.rutaDelSitio));
  }
  if (puede(persona, "fotos.ver") || puede(persona, "videos.ver")) {
    items.push(item("archivos", "Fotos y videos", "images-square", "/admin/fotos-y-videos"));
  }
  if (puede(persona, "personas.ver")) {
    items.push(item("equipo", propia ? "Mi equipo" : "Equipo", "users", "/admin/equipo"));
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
  const inicio = item("inicio", etiquetaDeInicio, "house", RUTA_DE_INICIO);
  if (persona === null || contexto.espacio === null || !estaActiva(persona)) return [inicio];
  return [inicio, ...(enUnaClienta ? itemsDeUnaClienta(persona, contexto) : itemsDeAxs(persona))];
}

/**
 * Las páginas de Payload que pertenecen a un ítem sin estar bajo su ruta: la página de un archivo es de
 * Fotos y videos; la ficha de una persona, de Personas o del equipo; la de una clienta, de Clientas.
 */
const RUTAS_ASOCIADAS: Partial<Record<IdDeItem, readonly string[]>> = {
  archivos: ["/admin/collections/medios", "/admin/collections/videos"],
  personas: ["/admin/collections/usuarios"],
  equipo: ["/admin/collections/usuarios"],
  clientas: ["/admin/collections/clientas"],
};

function sinBarraFinal(ruta: string): string {
  return ruta.length > 1 && ruta.endsWith("/") ? ruta.slice(0, -1) : ruta;
}

/** La ruta es la del ítem o una página debajo de ella (por segmentos: `/admin/clientas-x` no es `/admin/clientas`). */
function estaDebajo(ruta: string, base: string): boolean {
  return ruta === base || ruta.startsWith(`${base}/`);
}

/** Cuánto de la ruta cubre el ítem (el largo de su base más larga que la contiene), o -1 si no la cubre. */
function coincidencia(item: ItemDelMenu, ruta: string): number {
  if (item.externo) return -1;
  // Todo está debajo de `/admin`: el inicio solo cuenta en su propia ruta.
  if (item.id === "inicio") return ruta === item.ruta ? item.ruta.length : -1;
  const bases = [item.ruta, ...(RUTAS_ASOCIADAS[item.id] ?? [])].filter((base) => estaDebajo(ruta, base));
  return bases.length === 0 ? -1 : Math.max(...bases.map((base) => base.length));
}

/**
 * El ítem de la página en que está la persona, para marcarlo como actual: el que cubre la parte más
 * larga de la ruta. Un ítem externo nunca es el actual. Null si la página no es de ningún ítem del menú
 * (por ejemplo, la cuenta).
 */
export function idDelItemActual(items: readonly ItemDelMenu[], ruta: string): IdDeItem | null {
  const actual = sinBarraFinal(ruta);
  let elegido: { id: IdDeItem; largo: number } | null = null;
  for (const item of items) {
    const largo = coincidencia(item, actual);
    if (largo >= 0 && (elegido === null || largo > elegido.largo)) elegido = { id: item.id, largo };
  }
  return elegido?.id ?? null;
}
