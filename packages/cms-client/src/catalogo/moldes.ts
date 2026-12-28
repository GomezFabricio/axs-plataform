import {
  CLAVES_DE_MOLDE_GENERICO,
  TIPOS_DE_CATALOGO,
  TIPOS_DE_LUJO,
  VARIANTES,
  esVarianteDe,
  type ClaveEstilo,
  type ClaveMoldeGenerico,
  type ClaveMoldeVigente,
  type ClavePaleta,
  type TipoDeLujo,
  type TipoDeSeccion,
  type VarianteDe,
} from "./claves";
import { MOLDE_DECANTS } from "./decants/molde";
import { MOLDE_MARCA_PERSONAL } from "./marcaPersonal/molde";
import { MOLDE_PERFUMES } from "./perfumes/molde";
import { MOLDE_SABRINA } from "./sabrina/molde";

export {
  CLAVES_DE_MOLDE,
  CLAVES_DE_MOLDE_GENERICO,
  CLAVES_DE_MOLDE_QUITADAS,
  esMoldeVigente,
  type ClaveMolde,
  type ClaveMoldeGenerico,
  type ClaveMoldeVigente,
} from "./claves";

/**
 * El plan del molde (`docs/modelo-de-negocio.md`, sección 2): uno genérico se arma con las secciones de catálogo de su
 * rubro y lo dibuja la aplicación genérica; uno a medida tiene además sus exclusivas y su propio sitio.
 */
export type PlanDelMolde = "generico" | "aMedida";

/** Si el tipo es una exclusiva de un sitio (no está en `TIPOS_DE_CATALOGO`): ningún molde genérico la puede listar. */
export function esTipoExclusivo(tipo: TipoDeSeccion): boolean {
  return !(TIPOS_DE_CATALOGO as readonly string[]).includes(tipo);
}

/**
 * Si el tipo es una sección de lujo (`TIPOS_DE_LUJO`). Acepta cualquier valor: el `blockType` de un documento llega sin tipar.
 * Una de lujo también es exclusiva (no es de catálogo), pero `armarMolde` la mira antes para decir qué está mal.
 */
export function esTipoDeLujo(tipo: unknown): tipo is TipoDeLujo {
  return typeof tipo === "string" && (TIPOS_DE_LUJO as readonly string[]).includes(tipo);
}

/**
 * Las claves de material de lujo que un molde ofrece, por sección de lujo: el material de video de la pasarela y la secuencia
 * del producto estrella (diseño del molde de perfumerías, sección 8). Una diapositiva guarda una de estas claves como texto, y la
 * regla de cada guardado la compara con esta lista (D19): sumar un producto al lujo no pide una migración. Las claves no se
 * repiten entre las dos listas: el manifiesto del sitio las busca en un solo registro (DP7).
 */
export type MaterialDeLujo = { readonly [T in TipoDeLujo]?: readonly string[] };

/** Si la clave es la de un molde genérico. Acepta cualquier valor: el molde de un documento llega sin tipar. */
export function esMoldeGenerico(clave: unknown): clave is ClaveMoldeGenerico {
  return typeof clave === "string" && (CLAVES_DE_MOLDE_GENERICO as readonly string[]).includes(clave);
}

/**
 * Lo que puede usar un sitio construido sobre un molde. La lista vive en el código y las
 * elecciones en la base, igual que el catálogo de permisos.
 */
export interface Molde {
  clave: ClaveMoldeVigente;
  /** Tiene que coincidir con `CLAVES_DE_MOLDE_GENERICO`: genérico si la clave está ahí, a medida si no. */
  plan: PlanDelMolde;
  tipos: { readonly [T in TipoDeSeccion]?: readonly VarianteDe<T>[] };
  paletas: readonly ClavePaleta[];
  estilos: readonly ClaveEstilo[];
  /** Tipos que no se quitan ni se ocultan. */
  obligatorias: readonly TipoDeSeccion[];
  /** Tipos que, si están, van primeros, en este orden. */
  alPrincipio: readonly TipoDeSeccion[];
  /** Secciones que tiene que mostrar un sitio, contando las obligatorias. */
  minimoDeVisibles: number;
  /** El material de lujo, por sección de lujo que el molde lista. Solo lo tiene un molde a medida con secciones de lujo. */
  material?: MaterialDeLujo;
  /** Ofrece un logo propio en la cabecera del sitio (el panel lo pide y el contrato lo entrega). Sin esto, el logo no se ofrece. */
  ofreceLogo?: true;
  /**
   * El género y la familia olfativa de un producto son opcionales para los clientes de este molde (D36): sin esto, una regla de
   * cada guardado los pide, como siempre. Solo lo declara un molde cuyo negocio todavía no los tiene definidos.
   */
  generoYFamiliaOpcionales?: true;
  /**
   * Lo que el catálogo oculta por no tener precio (`presentacionesSinPrecio: "ocultar"`) no se ve en ninguna sección del sitio
   * (D22 del sitio de decants): ni las promociones, ni los destacados, ni los combos, ni el lujo. Sin esto, la opción del catálogo
   * vale solo para el catálogo, como siempre. Lo declara el molde y no lo apaga el cliente.
   */
  ocultaSinPrecioEnTodoElSitio?: true;
  /**
   * Una foto marcada como ilustrativa (generada con IA o de un tercero) se puede usar en cualquier lugar del sitio, en las secciones
   * y en los ajustes, y no solo como la foto de un producto (D8 del rediseño de los sitios). La marca sigue: sirve para saber qué
   * fotos cambiar cuando lleguen las propias. Sin esto, la regla de publicación las rechaza fuera de un producto, como siempre.
   */
  fotosIlustrativasEnTodoElSitio?: true;
  /** Desde cuántos productos el catálogo ofrece filtros. Sin esto vale `MINIMO_PARA_FILTROS`. Entero de 2 o más. */
  minimoParaFiltros?: number;
}

/** Valida un molde y lo devuelve. Un molde mal armado es un error del código: lanza al cargarse. */
export function armarMolde(molde: Molde): Molde {
  const fallo = (motivo: string): never => {
    throw new Error(`Molde «${molde.clave}»: ${motivo}`);
  };
  if ((molde.plan === "generico") !== esMoldeGenerico(molde.clave)) fallo("el plan no coincide con CLAVES_DE_MOLDE_GENERICO.");
  const tipos = Object.keys(molde.tipos);
  for (const tipo of tipos) {
    if (!Object.hasOwn(VARIANTES, tipo)) fallo(`el tipo «${tipo}» no está en el catálogo.`);
    // El lujo antes que las exclusivas: una de lujo también es exclusiva, y el mensaje tiene que decir lo que está mal.
    if (molde.plan === "generico" && esTipoDeLujo(tipo)) fallo(`un molde genérico no puede usar la sección de lujo «${tipo}».`);
    if (esTipoDeLujo(tipo) && (molde.material?.[tipo]?.length ?? 0) === 0) fallo(`la sección de lujo «${tipo}» no tiene material.`);
    if (molde.plan === "generico" && esTipoExclusivo(tipo as TipoDeSeccion)) {
      fallo(`un molde genérico no puede usar la sección exclusiva «${tipo}».`);
    }
    const variantes = (molde.tipos as Record<string, readonly string[] | undefined>)[tipo] ?? [];
    if (variantes.length === 0) fallo(`el tipo «${tipo}» no tiene variantes.`);
    for (const variante of variantes) {
      if (!esVarianteDe(tipo as TipoDeSeccion, variante)) fallo(`la variante «${variante}» de «${tipo}» no está en el catálogo.`);
    }
  }
  molde.obligatorias.forEach((tipo, i) => {
    if (!tipos.includes(tipo)) fallo(`la obligatoria «${tipo}» no está entre los tipos del molde.`);
    if (molde.obligatorias.indexOf(tipo) !== i) fallo(`la obligatoria «${tipo}» está repetida.`);
  });
  molde.alPrincipio.forEach((tipo, i) => {
    if (!tipos.includes(tipo)) fallo(`el tipo de alPrincipio «${tipo}» no está entre los tipos del molde.`);
    if (molde.alPrincipio.indexOf(tipo) !== i) fallo(`el tipo de alPrincipio «${tipo}» está repetido.`);
  });
  if (molde.minimoDeVisibles < molde.obligatorias.length) {
    fallo(
      `el mínimo de visibles (${molde.minimoDeVisibles}) es menor que la cantidad de obligatorias (${molde.obligatorias.length}).`,
    );
  }
  if (molde.minimoDeVisibles > tipos.length) {
    fallo(`el mínimo de visibles (${molde.minimoDeVisibles}) es mayor que la cantidad de tipos (${tipos.length}).`);
  }
  const claves: string[] = [];
  for (const [tipo, lista] of Object.entries(molde.material ?? {})) {
    if (!tipos.includes(tipo)) fallo(`tiene material de «${tipo}», que no lista.`);
    for (const clave of lista ?? []) {
      if (claves.includes(clave)) fallo(`la clave de material «${clave}» está repetida.`);
      claves.push(clave);
    }
  }
  if (molde.minimoParaFiltros !== undefined && (!Number.isInteger(molde.minimoParaFiltros) || molde.minimoParaFiltros < 2)) {
    fallo(`minimoParaFiltros (${molde.minimoParaFiltros}) tiene que ser un entero de 2 o más.`);
  }
  if (molde.paletas.length === 0) fallo("necesita al menos una paleta.");
  if (molde.estilos.length === 0) fallo("necesita al menos un estilo de animación.");
  return molde;
}

/** Un molde por clave vigente: `casaBenitez` no tiene (`CLAVES_DE_MOLDE_QUITADAS`). */
export const MOLDES: Readonly<Record<ClaveMoldeVigente, Molde>> = {
  sabrina: armarMolde(MOLDE_SABRINA),
  marcaPersonal: armarMolde(MOLDE_MARCA_PERSONAL),
  perfumes: armarMolde(MOLDE_PERFUMES),
  decants: armarMolde(MOLDE_DECANTS),
};
