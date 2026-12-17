import { FAMILIAS, type Molde, type TipoDeSeccion } from "@axs/cms-client";
import { etiquetaDe, type Incumplimiento } from "./cadaGuardado";

/**
 * Las reglas que valen solo cuando el resultado queda publicado (sección 6 del diseño): 2, 3
 * (obligatorias y mínimo), 4, 5, 6 y 10, la validez de las acciones `seccion` (sección 8) y el botón del
 * pack todavía no disponible (DP7). Un borrador puede quedar a mitad de camino; lo publicado, nunca.
 *
 * Trabajan sobre el documento entero, con la forma que guarda Payload (`blockType`, `variante`,
 * `visible`), y no usan Payload más que sus tipos. Lo oculto no se publica: las reglas que miran el
 * contenido de una sección (3, 4, 5, 6, 10, las acciones y el pack) juzgan solo las visibles. La 2 mira
 * todas, porque un tipo repetido, oculto o no, sigue "en el sitio".
 */

/**
 * Las listas que piden al menos un elemento (regla 10), por tipo de sección: el campo de esa sección. La
 * sección se dibuja con un título y un cuerpo vacío si la lista no tiene nada; la de reels, sin reels, no se
 * dibuja (DP23: queda oculta, y una visible necesita al menos uno).
 */
export const LISTAS_CON_MINIMO: Readonly<Partial<Record<TipoDeSeccion, string>>> = {
  faq: "items",
  testimonios: "testimonios",
  sobreMi: "parrafos",
  marcas: "marcas",
  comoTrabajo: "pasos",
  sabrinaPilares: "pilares",
  sabrinaExperiencias: "experiencias",
  sabrinaPack: "incluye",
  sabrinaReels: "reels",
};

/**
 * Las listas que no piden ningún elemento, con su razón. Un test recorre la configuración y falla si una
 * lista no está en esta ni en `LISTAS_CON_MINIMO`: quien suma una lista decide qué pasa si queda vacía.
 * - `sabrinaHero.escenas`: la pide Payload (`required` y `minRows: 1`), con su propio mensaje.
 * - `sabrinaExperiencias.tambienOrganizo`: la etiqueta de al lado sigue siendo un título válido, y el
 *   contrato de hoy admite la lista vacía.
 * - `ajustes.pie.enlaces`: el pie se dibuja sin enlaces, y quien no tiene redes tiene que poder publicar.
 */
export const LISTAS_SIN_MINIMO: readonly string[] = [
  "sabrinaHero.escenas",
  "sabrinaExperiencias.tambienOrganizo",
  "ajustes.pie.enlaces",
];

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Una sección del documento con su lugar (el de `secciones.<indice>`) y si se ve. */
interface Seccion {
  indice: number;
  tipo: unknown;
  variante: unknown;
  /** Solo `visible: true` se publica: lo que no se eligió no se muestra. */
  visible: boolean;
  datos: Record<string, unknown>;
}

function seccionesDe(datos: Record<string, unknown>): Seccion[] {
  const filas = Array.isArray(datos["secciones"]) ? datos["secciones"] : [];
  return filas.flatMap((fila, indice): Seccion[] =>
    esRegistro(fila)
      ? [{ indice, tipo: fila["blockType"], variante: fila["variante"], visible: fila["visible"] === true, datos: fila }]
      : [],
  );
}

/** Regla 2: un tipo no se repite. La segunda sección (y cada una de las que siguen) lleva el mensaje. */
function reglaDeLosTiposRepetidos(secciones: Seccion[]): Incumplimiento[] {
  const vistos = new Set<unknown>();
  return secciones.flatMap(({ indice, tipo }): Incumplimiento[] => {
    if (!vistos.has(tipo)) {
      vistos.add(tipo);
      return [];
    }
    return [{ ruta: `secciones.${indice}`, mensaje: `«${etiquetaDe(tipo)}» ya está en el sitio: cada sección va una sola vez.` }];
  });
}

/** Regla 3: las obligatorias del molde no se quitan ni se ocultan, y el sitio muestra al menos el mínimo. */
function reglaDeLasObligatorias(visibles: Seccion[], molde: Molde): Incumplimiento[] {
  const incumplimientos: Incumplimiento[] = [];
  for (const tipo of molde.obligatorias) {
    if (!visibles.some((seccion) => seccion.tipo === tipo)) {
      incumplimientos.push({ ruta: "secciones", mensaje: `«${etiquetaDe(tipo)}» no se puede quitar ni ocultar.` });
    }
  }
  if (visibles.length < molde.minimoDeVisibles) {
    const cantidad = molde.minimoDeVisibles === 1 ? "1 sección" : `${molde.minimoDeVisibles} secciones`;
    incumplimientos.push({ ruta: "secciones", mensaje: `El sitio tiene que mostrar al menos ${cantidad}.` });
  }
  return incumplimientos;
}

/**
 * Regla 4: lo que va al principio va al principio, en el orden del molde. Los tipos que el sitio muestra
 * tienen que ser, en ese orden, las primeras secciones visibles: una oculta antes no las corre.
 */
function reglaDeLoQueVaAlPrincipio(visibles: Seccion[], molde: Molde): Incumplimiento[] {
  const presentes = molde.alPrincipio.filter((tipo) => visibles.some((seccion) => seccion.tipo === tipo));
  return presentes.flatMap((tipo, posicion): Incumplimiento[] => {
    if (visibles[posicion]?.tipo === tipo) return [];
    const lugar = visibles.find((seccion) => seccion.tipo === tipo);
    return [{ ruta: `secciones.${lugar?.indice ?? posicion}`, mensaje: `«${etiquetaDe(tipo)}» tiene que ir al principio.` }];
  });
}

/** La familia de diseño de una sección; una variante sin elegir o desconocida no tiene. */
function familiaDe({ tipo, variante }: Seccion): string | undefined {
  if (typeof tipo !== "string" || typeof variante !== "string" || !Object.hasOwn(FAMILIAS, tipo)) return undefined;
  const familias = FAMILIAS[tipo as TipoDeSeccion] as Record<string, string>;
  return Object.hasOwn(familias, variante) ? familias[variante] : undefined;
}

/**
 * Regla 5: no más de dos secciones visibles seguidas de la misma familia. Una oculta no corta la seguidilla:
 * quien visita el sitio no la ve y las que quedan juntas se ven juntas. Cada tercia se nombra en el lugar de
 * su tercera sección.
 */
function reglaDeLaMismaFamilia(visibles: Seccion[]): Incumplimiento[] {
  const incumplimientos: Incumplimiento[] = [];
  for (let i = 2; i < visibles.length; i++) {
    const tercia = [visibles[i - 2], visibles[i - 1], visibles[i]] as [Seccion, Seccion, Seccion];
    const [a, b, c] = tercia.map(familiaDe);
    if (a !== undefined && a === b && b === c) {
      const [uno, dos, tres] = tercia.map(({ tipo }) => `«${etiquetaDe(tipo)}»`);
      incumplimientos.push({
        ruta: `secciones.${tercia[2].indice}`,
        mensaje: `No pueden ir más de dos secciones seguidas con el mismo diseño: ${uno}, ${dos} y ${tres}.`,
      });
    }
  }
  return incumplimientos;
}

function lista(seccion: Seccion, campo: string): Array<Record<string, unknown>> {
  const valor = seccion.datos[campo];
  return Array.isArray(valor) ? valor.filter(esRegistro) : [];
}

/** Regla 6: un destacado por lista. */
function reglaDelDestacado(visibles: Seccion[]): Incumplimiento[] {
  const incumplimientos: Incumplimiento[] = [];
  for (const seccion of visibles) {
    if (seccion.tipo === "testimonios") {
      if (lista(seccion, "testimonios").filter((testimonio) => testimonio["destacado"] === true).length > 1) {
        incumplimientos.push({ ruta: `secciones.${seccion.indice}.testimonios`, mensaje: "Solo un testimonio puede ir destacado." });
      }
    } else if (seccion.tipo === "sabrinaPilares") {
      const pilares = lista(seccion, "pilares");
      if (pilares.filter((pilar) => pilar["lugar"] === "grande").length > 1) {
        incumplimientos.push({ ruta: `secciones.${seccion.indice}.pilares`, mensaje: "Solo un pilar puede ocupar el lugar grande." });
      }
      if (pilares.filter((pilar) => pilar["lugar"] === "banda").length > 1) {
        incumplimientos.push({ ruta: `secciones.${seccion.indice}.pilares`, mensaje: "Solo un pilar puede ocupar la banda." });
      }
    }
  }
  return incumplimientos;
}

/** Regla 10: las listas de `LISTAS_CON_MINIMO` necesitan al menos un elemento. Una que ni viaja cuenta como vacía. */
function reglaDeLasListasVacias(visibles: Seccion[]): Incumplimiento[] {
  return visibles.flatMap((seccion): Incumplimiento[] => {
    const campo = typeof seccion.tipo === "string" && Object.hasOwn(LISTAS_CON_MINIMO, seccion.tipo)
      ? LISTAS_CON_MINIMO[seccion.tipo as TipoDeSeccion]
      : undefined;
    if (campo === undefined) return [];
    const valor = seccion.datos[campo];
    return Array.isArray(valor) && valor.length > 0
      ? []
      : [{ ruta: `secciones.${seccion.indice}.${campo}`, mensaje: "Esta lista necesita al menos un elemento." }];
  });
}

/** El botón del pack (DP7) tiene datos cuando trae un texto o una acción elegida. Los campos vacíos que devuelve Payload no cuentan. */
function botonConDatos(boton: unknown): boolean {
  if (!esRegistro(boton)) return false;
  const accion = boton["accion"];
  return (typeof boton["texto"] === "string" && boton["texto"] !== "") || (esRegistro(accion) && Boolean(accion["tipo"]));
}

/** DP7: hasta que se diseñe su aspecto (tarea 18), un pack con botón no se puede publicar. */
function reglaDelBotonDelPack(visibles: Seccion[]): Incumplimiento[] {
  return visibles
    .filter((seccion) => seccion.tipo === "sabrinaPack" && botonConDatos(seccion.datos["boton"]))
    .map((seccion) => ({ ruta: `secciones.${seccion.indice}.boton`, mensaje: "El botón del pack todavía no está disponible." }));
}

/** Cada acción `seccion` que hay en `valor` y la ruta de su grupo. Un destino guardado en una acción de otro tipo no cuenta. */
function accionesHacia(valor: unknown, ruta: string, salida: Array<{ ruta: string; destino: string }>): void {
  if (Array.isArray(valor)) {
    valor.forEach((elemento, indice) => accionesHacia(elemento, `${ruta}.${indice}`, salida));
  } else if (esRegistro(valor)) {
    if (valor["tipo"] === "seccion" && typeof valor["destino"] === "string") salida.push({ ruta, destino: valor["destino"] });
    for (const [nombre, hijo] of Object.entries(valor)) accionesHacia(hijo, ruta ? `${ruta}.${nombre}` : nombre, salida);
  }
}

/**
 * La acción que lleva a una sección (sección 8): la sección de destino tiene que estar visible en el sitio.
 * Se miran las acciones de los ajustes (la cabecera, la bandera) y las de las secciones visibles; las de una
 * sección oculta no se publican. Un destino que falta lo rechaza Payload (es obligatorio), no esta regla.
 */
function reglaDeLasAccionesHaciaSecciones(datos: Record<string, unknown>, visibles: Seccion[]): Incumplimiento[] {
  const acciones: Array<{ ruta: string; destino: string }> = [];
  for (const [nombre, valor] of Object.entries(datos)) {
    if (nombre !== "secciones") accionesHacia(valor, nombre, acciones);
  }
  for (const seccion of visibles) accionesHacia(seccion.datos, `secciones.${seccion.indice}`, acciones);
  return acciones
    .filter(({ destino }) => !visibles.some((seccion) => seccion.tipo === destino))
    .map(({ ruta, destino }) => ({
      ruta,
      mensaje: `El botón lleva a «${etiquetaDe(destino)}», que no está visible en el sitio.`,
    }));
}

/**
 * Los incumplimientos de publicación de un documento. `datos` es el documento entero (lo guardado con el
 * cambio encima) y `molde`, el de su sitio.
 */
export function incumplimientosDePublicacion(datos: Record<string, unknown>, molde: Molde): Incumplimiento[] {
  const secciones = seccionesDe(datos);
  const visibles = secciones.filter((seccion) => seccion.visible);
  return [
    ...reglaDeLosTiposRepetidos(secciones),
    ...reglaDeLasObligatorias(visibles, molde),
    ...reglaDeLoQueVaAlPrincipio(visibles, molde),
    ...reglaDeLaMismaFamilia(visibles),
    ...reglaDelDestacado(visibles),
    ...reglaDeLasListasVacias(visibles),
    ...reglaDelBotonDelPack(visibles),
    ...reglaDeLasAccionesHaciaSecciones(datos, visibles),
  ];
}

// ─── REGLA TRANSITORIA: SE QUITA EN LA TAREA 13 ─────────────────────────────────────────────────────

/**
 * El cliente cuyo sitio todavía lee el contrato de hoy: `/api/sitios/sabrina` es una ruta de un solo sitio
 * (DP24). Se quita en la tarea 13, junto con `incumplimientosDelSitioViejo`.
 */
export const SLUG_DEL_SITIO_QUE_SIRVE_EL_CONTRATO_VIEJO = "sabrina";

const MOTIVO_DEL_SITIO_VIEJO = "ocultar, quitar o reordenar secciones llega con el sitio nuevo.";

/**
 * REGLA TRANSITORIA, SE QUITA EN LA TAREA 13 (decidida por Axs el 2026-12-17, a confirmar por Fabricio; mismo
 * patrón que DP7). Mientras `/api/sitios/sabrina` sirve el contrato de hoy, el sitio de Sabrina dibuja siempre las
 * mismas secciones en el mismo orden (el del molde, que es el de `page.tsx`) y no sabe de secciones ocultas: una
 * oculta quedaría como un bloque vacío en la página pública y un cambio de orden no tendría efecto. Por eso,
 * para publicar, están todas las secciones del molde, visibles y en su orden. La única excepción son los reels
 * ocultos y sin reels: es lo que produce la copia (DP23) y la página los dibuja como nada.
 *
 * Los borradores quedan libres: esta regla corre solo al publicar. Quien la aplica decide a qué sitio (el del
 * cliente `SLUG_DEL_SITIO_QUE_SIRVE_EL_CONTRATO_VIEJO`); acá solo se juzga el documento. Cada incumplimiento
 * se nombra donde el panel lo muestra mejor: una oculta en su casilla de visible, una quitada en la lista y una
 * fuera de lugar en su fila.
 */
export function incumplimientosDelSitioViejo(datos: Record<string, unknown>, molde: Molde): Incumplimiento[] {
  const orden = Object.keys(molde.tipos);
  const secciones = seccionesDe(datos);
  const incumplimientos: Incumplimiento[] = [];

  for (const tipo of orden) {
    if (!secciones.some((seccion) => seccion.tipo === tipo)) {
      incumplimientos.push({ ruta: "secciones", mensaje: `«${etiquetaDe(tipo)}» no se puede quitar todavía: ${MOTIVO_DEL_SITIO_VIEJO}` });
    }
  }

  let ultimoLugar = -1;
  for (const seccion of secciones) {
    const lugar = typeof seccion.tipo === "string" ? orden.indexOf(seccion.tipo) : -1;
    if (lugar < 0) continue;
    if (lugar < ultimoLugar) {
      incumplimientos.push({ ruta: `secciones.${seccion.indice}`, mensaje: `«${etiquetaDe(seccion.tipo)}» no puede cambiar de lugar todavía: ${MOTIVO_DEL_SITIO_VIEJO}` });
    } else {
      ultimoLugar = lugar;
    }
    const sinReels = seccion.tipo === "sabrinaReels" && lista(seccion, "reels").length === 0;
    if (!seccion.visible && !sinReels) {
      incumplimientos.push({ ruta: `secciones.${seccion.indice}.visible`, mensaje: `«${etiquetaDe(seccion.tipo)}» no se puede ocultar todavía: ${MOTIVO_DEL_SITIO_VIEJO}` });
    }
  }
  return incumplimientos;
}
