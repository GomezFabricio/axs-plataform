import { ETIQUETAS_DE_PALETA, ICONOS, type ClaveMolde, type ClaveMoldeVigente, type ClavePaleta, type Icono } from "@axs/cms-client/claves";
import { MOLDES } from "@axs/cms-client/moldes";
import { PALETAS } from "@axs/secciones/paletas";
import { TEXTOS_DEL_PANEL } from "../textos";

/**
 * Lo que el editor del sitio ofrece para elegir viéndolo (tarea 17b): las paletas del molde con sus muestras y los
 * íconos de la lista con su glifo y su nombre. Es puro (sin React) y lo usan los componentes de cliente `ElegirPaleta`
 * y `ElegirIcono`, así que importa solo las rutas livianas del catálogo: nada de Zod en el navegador (lo vigila
 * `importaciones-del-cliente.test.ts`). Es presentación: lo que se guarda lo deciden las reglas 1 y 7 en el servidor.
 */

export interface OpcionDePaleta {
  clave: ClavePaleta;
  etiqueta: string;
  /** `acento`, `acentoSuave` y `fondo` de la paleta, en ese orden: lo que la distingue de un vistazo. */
  muestras: readonly string[];
}

export interface OpcionDeIcono {
  nombre: Icono;
  /** Las clases de `@phosphor-icons/web` (trazo regular), que el panel ya carga: `ph ph-<nombre>`. */
  clase: string;
  /** Su nombre en palabras: el nombre accesible del radio, el `title` y lo que encuentra el buscador. */
  etiqueta: string;
}

/** Con más íconos que estos, la grilla lleva un buscador por nombre. */
export const UMBRAL_DEL_BUSCADOR = 24;

const NOMBRES_DE_ICONOS: Readonly<Record<Icono, string>> = TEXTOS_DEL_PANEL.axs.elegir.nombresDeIconos;

/**
 * Las paletas del molde del sitio, en el orden del molde. Sin molde (o con uno que no existe) no hay ninguna: el panel
 * nunca ofrece el catálogo entero. Una paleta del molde sin valores no se puede mostrar y queda afuera (un test del
 * paquete exige que toda paleta de un molde tenga valores).
 */
export function paletasParaElegir(molde: ClaveMolde | null | undefined): OpcionDePaleta[] {
  if (typeof molde !== "string" || !Object.hasOwn(MOLDES, molde)) return [];
  return MOLDES[molde as ClaveMoldeVigente].paletas.flatMap((clave) => {
    const paleta = PALETAS[clave];
    if (paleta === undefined) return [];
    return [{ clave, etiqueta: ETIQUETAS_DE_PALETA[clave], muestras: [paleta.acento, paleta.acentoSuave, paleta.fondo] }];
  });
}

/**
 * La paleta guardada cuando el molde ya no la ofrece (Axs la sacó del molde): el grupo la muestra marcada y sin poder
 * elegirse, con un aviso, para que se entienda por qué el guardado la rechaza (regla 1). `null` si no hay ninguna
 * guardada o si está entre las que se ofrecen. Una clave que el catálogo ya no conoce se nombra con su clave.
 */
export function paletaRetirada(opciones: readonly OpcionDePaleta[], elegida: unknown): OpcionDePaleta | null {
  if (typeof elegida !== "string" || elegida === "" || opciones.some((opcion) => opcion.clave === elegida)) return null;
  const clave = elegida as ClavePaleta;
  const paleta = Object.hasOwn(PALETAS, clave) ? PALETAS[clave] : undefined;
  const etiqueta = Object.hasOwn(ETIQUETAS_DE_PALETA, clave) ? ETIQUETAS_DE_PALETA[clave] : elegida;
  return { clave, etiqueta, muestras: paleta ? [paleta.acento, paleta.acentoSuave, paleta.fondo] : [] };
}

const OPCIONES_DE_ICONO: readonly OpcionDeIcono[] = ICONOS.map((nombre) => ({
  nombre,
  clase: `ph ph-${nombre}`,
  etiqueta: NOMBRES_DE_ICONOS[nombre],
}));

/** Cada ícono de la lista, en su orden, con su clase de Phosphor y su nombre. */
export function iconosParaElegir(): readonly OpcionDeIcono[] {
  return OPCIONES_DE_ICONO;
}

/** Minúsculas y sin tildes: «Cámara» y «camara» son lo mismo para el buscador. */
function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

/**
 * Los íconos que coinciden con lo escrito, por su nombre en palabras o por su clave de Phosphor, sin mirar tildes ni
 * mayúsculas y en el orden de la lista. Sin nada escrito, todos.
 */
export function buscarIconos(opciones: readonly OpcionDeIcono[], busqueda: string): readonly OpcionDeIcono[] {
  const buscado = normalizar(busqueda);
  if (buscado === "") return opciones;
  return opciones.filter((opcion) => normalizar(opcion.etiqueta).includes(buscado) || opcion.nombre.includes(buscado));
}

/** Si una grilla con esta cantidad de íconos lleva buscador. */
export function llevaBuscador(cantidad: number): boolean {
  return cantidad > UMBRAL_DEL_BUSCADOR;
}
