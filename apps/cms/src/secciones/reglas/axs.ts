import {
  CLAVES_DE_DOCUMENTO_LEGAL,
  CLAVES_DE_PLAN,
  ETIQUETAS_DE_TIPO,
  MARCAS_DE_AXS,
  MARCAS_DE_LOS_DOCUMENTOS_LEGALES,
  TIPOS_DE_AXS,
  TITULOS_DE_LOS_DOCUMENTOS,
  VAN_AL_INICIO,
} from "@axs/cms-client";
import { incumplimientoDeLasMuestras } from "../bloques/axs/rubros";
import type { Incumplimiento } from "./cadaGuardado";
import type { Seccion } from "./publicacion";

/**
 * Las reglas del sitio de Axs (sección 13 del diseño del sitio de Axs). Solo miran secciones `axs*`: no cambian lo que se guarda ni lo que se
 * publica en otro molde. Son puras, como las demás reglas, y trabajan sobre el documento tal como lo guarda Payload.
 *
 * - `reglasDeAxsAlGuardar`: valen en cada guardado, también en un borrador (Payload no valida los campos de un borrador): las marcas de cada
 *   texto, lo que va una sola vez (un rubro, un plan, un documento, una paleta en las muestras de un rubro) y los casos de los rubros.
 * - `reglasDeAxsAlPublicar`: valen solo cuando el resultado queda publicado y miran las secciones visibles: los dos planes, los dos
 *   documentos, la aclaración de un ejemplo inventado, las familias del inicio, el lujo sin «A medida» y el enlace a la demo de ejemplo.
 */

type Registro = Record<string, unknown>;

function esRegistro(valor: unknown): valor is Registro {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

const esDeAxs = (tipo: unknown): boolean => (TIPOS_DE_AXS as readonly unknown[]).includes(tipo);

const EN_LISTA = new Intl.ListFormat("es", { style: "long", type: "conjunction" });

/** Cada sección de Axs del documento, con su lugar (`secciones.<indice>`), se vea o no. */
function seccionesDeAxs(datos: Registro): Array<{ indice: number; tipo: string; datos: Registro }> {
  const filas = Array.isArray(datos["secciones"]) ? datos["secciones"] : [];
  return filas.flatMap((fila, indice) =>
    esRegistro(fila) && typeof fila["blockType"] === "string" && esDeAxs(fila["blockType"]) ? [{ indice, tipo: fila["blockType"], datos: fila }] : [],
  );
}

/** Las filas de una lista de una sección, con su número (una fila que no es un registro no cuenta). */
function filasDe(valor: unknown): Array<{ numero: number; fila: Registro }> {
  return Array.isArray(valor) ? valor.flatMap((fila, numero) => (esRegistro(fila) ? [{ numero, fila }] : [])) : [];
}

/** Cada valor que hay en `camino` dentro de `valor`, con su ruta: atraviesa las listas fila por fila. */
function valoresEn(valor: unknown, camino: readonly string[], ruta: string): Array<{ ruta: string; valor: unknown }> {
  const [primero, ...resto] = camino;
  if (primero === undefined) return [{ ruta, valor }];
  if (Array.isArray(valor)) return valor.flatMap((fila, numero) => valoresEn(fila, camino, `${ruta}.${numero}`));
  return esRegistro(valor) ? valoresEn(valor[primero], resto, `${ruta}.${primero}`) : [];
}

/** Una marca es lo que va entre llaves: `{monto}`. Una llave suelta no lo es. */
const MARCA = /\{[^{}]*\}/g;

/**
 * Solo las marcas de cada campo (`MARCAS_DE_AXS`): un texto que lleva una marca que ese campo no admite (la de otro campo, o una inventada)
 * se rechaza, con un mensaje por cada marca distinta y la lista de las que sí se pueden usar. Se juzgan todas las secciones, también las
 * ocultas: el borrador de una sección oculta se publica el día que se muestra. Un campo que no está en `MARCAS_DE_AXS` no se mira.
 */
function reglaDeLasMarcas(secciones: ReturnType<typeof seccionesDeAxs>): Incumplimiento[] {
  return secciones.flatMap(({ indice, tipo, datos }) =>
    Object.entries(MARCAS_DE_AXS as Readonly<Record<string, readonly string[]>>).flatMap(([clave, admitidas]) => {
      const [deQueTipo, ...camino] = clave.split(".");
      if (deQueTipo !== tipo) return [];
      return valoresEn(datos, camino, `secciones.${indice}`).flatMap(({ ruta, valor }): Incumplimiento[] => {
        if (typeof valor !== "string") return [];
        const ajenas = [...new Set(valor.match(MARCA) ?? [])].filter((marca) => !admitidas.includes(marca));
        return ajenas.map((marca) => ({ ruta, mensaje: mensajeDeLaMarca(marca, admitidas, "Este texto no admite marcas."), regla: "marca" }));
      });
    }),
  );
}

/** El mensaje de una marca que un texto no admite: dice las que sí, o que no admite ninguna. */
function mensajeDeLaMarca(marca: string, admitidas: readonly string[], sinMarcas: string): string {
  return `La marca ${marca} no existe en este texto. ${admitidas.length === 0 ? sinMarcas : `Se puede usar ${EN_LISTA.format(admitidas)}.`}`;
}

/**
 * Las marcas de los apartados legales, por documento (`MARCAS_DE_LOS_DOCUMENTOS_LEGALES`, D112): el arrepentimiento admite `{plazo}`, que
 * llena la página del botón; la privacidad, ninguna, porque su página no llena marcas y se verían tal cual. Como la de arriba, mira todas las
 * secciones, también las ocultas. Un documento que todavía no eligió su clave no se mira: un borrador puede quedar a mitad de camino.
 */
function reglaDeLasMarcasDeLosDocumentos(secciones: ReturnType<typeof seccionesDeAxs>): Incumplimiento[] {
  return secciones
    .filter(({ tipo }) => tipo === "axsLegales")
    .flatMap(({ indice, datos }) =>
      filasDe(datos["documentos"]).flatMap(({ numero, fila }) => {
        const clave = fila["documento"];
        if (typeof clave !== "string" || !Object.hasOwn(MARCAS_DE_LOS_DOCUMENTOS_LEGALES, clave)) return [];
        const admitidas: readonly string[] = MARCAS_DE_LOS_DOCUMENTOS_LEGALES[clave as keyof typeof MARCAS_DE_LOS_DOCUMENTOS_LEGALES];
        return filasDe(fila["apartados"]).flatMap(({ numero: apartado, fila: delApartado }): Incumplimiento[] => {
          const texto = delApartado["texto"];
          if (typeof texto !== "string") return [];
          const ajenas = [...new Set(texto.match(MARCA) ?? [])].filter((marca) => !admitidas.includes(marca));
          return ajenas.map((marca) => ({
            ruta: `secciones.${indice}.documentos.${numero}.apartados.${apartado}.texto`,
            mensaje: mensajeDeLaMarca(marca, admitidas, "Este documento no admite marcas."),
            regla: "marca",
          }));
        });
      }),
    );
}

/** Lo que va una sola vez en una lista: de qué sección, qué lista, qué campo la identifica y qué se dice de la repetida. */
const UNA_SOLA_VEZ = [
  { tipo: "axsRubros", lista: "rubros", campo: "rubro", mensaje: "Ese rubro ya está en la lista." },
  { tipo: "axsPlanes", lista: "planes", campo: "plan", mensaje: "Cada plan va una sola vez." },
  { tipo: "axsLegales", lista: "documentos", campo: "documento", mensaje: "Ese documento ya está en la lista." },
] as const;

/**
 * Lo que va una sola vez: un rubro, un plan y un documento legal no se repiten en su lista, y la segunda fila (y cada una de las que siguen)
 * lleva el mensaje. Una fila que todavía no eligió nada no cuenta: un borrador puede quedar a mitad de camino. Se juzgan todas las
 * secciones, también las ocultas.
 */
function reglaDeLoQueVaUnaSolaVez(secciones: ReturnType<typeof seccionesDeAxs>): Incumplimiento[] {
  return secciones.flatMap(({ indice, tipo, datos }) =>
    UNA_SOLA_VEZ.filter((regla) => regla.tipo === tipo).flatMap(({ lista, campo, mensaje }) => {
      const vistos = new Set<unknown>();
      return filasDe(datos[lista]).flatMap(({ numero, fila }): Incumplimiento[] => {
        const elegido = fila[campo];
        if (typeof elegido !== "string" || elegido === "") return [];
        if (!vistos.has(elegido)) {
          vistos.add(elegido);
          return [];
        }
        return [{ ruta: `secciones.${indice}.${lista}.${numero}.${campo}`, mensaje, regla: "unaSolaVez" }];
      });
    }),
  );
}

/**
 * Las paletas de las muestras de un rubro (D63 y D79): cada una tiene que ser del molde de ese rubro y ninguna se repite. Payload la corre en el
 * `validate` de la lista, pero solo al publicar y solo si la sección se ve; acá corre en cada guardado, con el mismo mensaje, porque
 * Payload no valida un borrador. Un mensaje por rubro, en la lista de sus muestras.
 */
function reglaDeLasPaletasDeLasMuestras(secciones: ReturnType<typeof seccionesDeAxs>): Incumplimiento[] {
  return secciones
    .filter(({ tipo }) => tipo === "axsRubros")
    .flatMap(({ indice, datos }) =>
      filasDe(datos["rubros"]).flatMap(({ numero, fila }): Incumplimiento[] => {
        if (!Array.isArray(fila["muestras"])) return [];
        const paletas = filasDe(fila["muestras"]).map(({ fila: muestra }) => muestra["paleta"]);
        const mensaje = incumplimientoDeLasMuestras(fila["rubro"], paletas);
        return mensaje === null ? [] : [{ ruta: `secciones.${indice}.rubros.${numero}.muestras`, mensaje, regla: "paletaDeLasMuestras" }];
      }),
    );
}

/** El rubro que dice una fila, o `null` si no eligió ninguno (vacío o sin escribir: un borrador puede quedar a mitad de camino). */
function claveElegida(valor: unknown): string | null {
  return typeof valor === "string" && valor !== "" ? valor : null;
}

/**
 * Los casos de los rubros (diseño del molde de comercios, 5.7): un rubro puede ser «un caso de» otro de la misma sección y se muestra
 * dentro de su página. Cada fila lleva a lo sumo un mensaje, el primero que corresponde:
 * - no puede ser un caso de sí mismo;
 * - el rubro del que es caso tiene que estar en la sección;
 * - ese rubro no puede ser, a su vez, un caso de otro (un caso no tiene casos);
 * - y un rubro que tiene casos no puede pasar a ser caso.
 * `indice` es el lugar de la fila en la lista. Una fila que no es un registro, o sin «Es un caso de», no se juzga.
 */
export function incumplimientosDeLosCasos(rubros: ReadonlyArray<{ rubro?: unknown; esUnCasoDe?: unknown }>): Array<{ indice: number; mensaje: string }> {
  const filas = rubros.map((fila) => (esRegistro(fila) ? { rubro: claveElegida(fila["rubro"]), de: claveElegida(fila["esUnCasoDe"]) } : { rubro: null, de: null }));
  const estanEnLaSeccion = new Set(filas.flatMap(({ rubro }) => (rubro === null ? [] : [rubro])));
  const sonCasos = new Set(filas.flatMap(({ rubro, de }) => (rubro === null || de === null ? [] : [rubro])));
  const tienenCasos = new Set(filas.flatMap(({ de }) => (de === null ? [] : [de])));
  return filas.flatMap(({ rubro, de }, indice): Array<{ indice: number; mensaje: string }> => {
    if (de === null) return [];
    if (de === rubro) return [{ indice, mensaje: "Un rubro no puede ser un caso de sí mismo." }];
    if (!estanEnLaSeccion.has(de)) return [{ indice, mensaje: "Ese rubro no está en esta sección." }];
    if (sonCasos.has(de)) return [{ indice, mensaje: "Ese rubro ya es un caso de otro. Elegí uno que no lo sea." }];
    if (rubro !== null && tienenCasos.has(rubro)) return [{ indice, mensaje: "Este rubro tiene casos: no puede ser un caso de otro." }];
    return [];
  });
}

/** Los casos de los rubros: un mensaje por fila, en el campo «Es un caso de» de esa fila. Se juzgan todas las secciones, también las ocultas. */
function reglaDeLosCasos(secciones: ReturnType<typeof seccionesDeAxs>): Incumplimiento[] {
  return secciones
    .filter(({ tipo }) => tipo === "axsRubros")
    .flatMap(({ indice, datos }) => {
      const filas = Array.isArray(datos["rubros"]) ? datos["rubros"] : [];
      return incumplimientosDeLosCasos(filas).map(
        ({ indice: numero, mensaje }): Incumplimiento => ({ ruta: `secciones.${indice}.rubros.${numero}.esUnCasoDe`, mensaje, regla: "casoDeUnRubro" }),
      );
    });
}

/** Las reglas de Axs de cada guardado: `datos` es el documento entero (lo guardado con el cambio encima). */
export function reglasDeAxsAlGuardar(datos: Registro): Incumplimiento[] {
  const secciones = seccionesDeAxs(datos);
  return [
    ...reglaDeLasMarcas(secciones),
    ...reglaDeLasMarcasDeLosDocumentos(secciones),
    ...reglaDeLoQueVaUnaSolaVez(secciones),
    ...reglaDeLasPaletasDeLasMuestras(secciones),
    ...reglaDeLosCasos(secciones),
  ];
}

/** Las claves que hay elegidas en una lista de la sección, sin importar el orden. */
function clavesDe(seccion: Seccion, lista: string, campo: string): Set<unknown> {
  return new Set(filasDe(seccion.datos[lista]).map(({ fila }) => fila[campo]));
}

/**
 * Los dos planes: el sitio publicado tiene el genérico y el a medida. Payload pide las dos filas al publicar (`minRows`), pero no que sean
 * una de cada una; esta regla la nombra en la vista al costado y en «Primeros pasos», que no pasan por Payload.
 */
function reglaDeLosDosPlanes(visibles: Seccion[]): Incumplimiento[] {
  return visibles
    .filter(({ tipo }) => tipo === "axsPlanes")
    .filter((seccion) => !CLAVES_DE_PLAN.every((plan) => clavesDe(seccion, "planes", "plan").has(plan)))
    .map(({ indice }): Incumplimiento => ({
      ruta: `secciones.${indice}.planes`,
      mensaje: "Faltan planes: tienen que estar el genérico y el a medida.",
      regla: "faltanPlanes",
    }));
}

/** Los dos documentos legales: el sitio publicado tiene el de privacidad y el de arrepentimiento; el mensaje nombra los que faltan. */
function reglaDeLosDosDocumentos(visibles: Seccion[]): Incumplimiento[] {
  return visibles
    .filter(({ tipo }) => tipo === "axsLegales")
    .flatMap((seccion): Incumplimiento[] => {
      const presentes = clavesDe(seccion, "documentos", "documento");
      const faltan = CLAVES_DE_DOCUMENTO_LEGAL.filter((documento) => !presentes.has(documento));
      if (faltan.length === 0) return [];
      const titulos = EN_LISTA.format(faltan.map((documento) => TITULOS_DE_LOS_DOCUMENTOS[documento]));
      return [{ ruta: `secciones.${seccion.indice}.documentos`, mensaje: `Faltan documentos legales: ${titulos}.`, regla: "faltanDocumentos" }];
    });
}

/** Las listas de ejemplos de las secciones visibles: la de «A medida» y la de cada rubro, con su ruta. */
function ejemplosDe(visibles: Seccion[]): Array<{ ruta: string; ejemplo: Registro }> {
  return visibles.flatMap((seccion) => {
    const deAMedida = seccion.tipo === "axsAMedida" ? [{ ruta: `secciones.${seccion.indice}`, de: seccion.datos }] : [];
    const deLosRubros =
      seccion.tipo === "axsRubros" ? filasDe(seccion.datos["rubros"]).map(({ numero, fila }) => ({ ruta: `secciones.${seccion.indice}.rubros.${numero}`, de: fila })) : [];
    return [...deAMedida, ...deLosRubros].flatMap(({ ruta, de }) =>
      filasDe(de["ejemplos"]).map(({ numero, fila }) => ({ ruta: `${ruta}.ejemplos.${numero}`, ejemplo: fila })),
    );
  });
}

/**
 * Un ejemplo inventado lleva su aclaración (sección 14): la que va debajo de la captura es lo que impide que un sitio de muestra pase por el de un
 * negocio real. Uno que no dice si es inventado cuenta como inventado, como lo arma el contrato (`aEjemplos`); uno real, no la necesita.
 */
function reglaDeLaAclaracionDelEjemplo(visibles: Seccion[]): Incumplimiento[] {
  return ejemplosDe(visibles)
    .filter(({ ejemplo }) => ejemplo["inventado"] !== false)
    .filter(({ ejemplo }) => typeof ejemplo["aclaracion"] !== "string" || ejemplo["aclaracion"].trim() === "")
    .map(({ ruta }): Incumplimiento => ({ ruta: `${ruta}.aclaracion`, mensaje: "Un ejemplo inventado necesita su aclaración.", regla: "ejemploSinAclaracion" }));
}

/**
 * Las familias del inicio (D40): la regla de «no más de dos seguidas del mismo diseño» corrida sobre las visibles que dibuja el inicio
 * (`VAN_AL_INICIO`), sin las de otras páginas: tres «imagen y texto» seguidas en el inicio no se publican aunque entre ellas, en el
 * documento, haya otras que el inicio no dibuja. Una tercia que ya está seguida en el documento la nombra la regla de siempre: no se repite.
 * Solo rige donde hay secciones de Axs.
 */
function reglaDeLasFamiliasDelInicio(visibles: Seccion[], reglaDeLaMismaFamilia: ReglaDeLaMismaFamilia): Incumplimiento[] {
  if (!visibles.some(({ tipo }) => esDeAxs(tipo))) return [];
  const delInicio = visibles.filter(({ tipo }) => (VAN_AL_INICIO as readonly unknown[]).includes(tipo));
  const lugarEnLasVisibles = new Map(visibles.map(({ indice }, posicion) => [indice, posicion]));
  return reglaDeLaMismaFamilia(delInicio).flatMap((incumplimiento): Incumplimiento[] => {
    const tercera = delInicio.findIndex(({ indice }) => `secciones.${indice}` === incumplimiento.ruta);
    const primera = delInicio[tercera - 2];
    const yaSeguidas = primera !== undefined && lugarEnLasVisibles.get(primera.indice)! + 2 === lugarEnLasVisibles.get(delInicio[tercera]!.indice);
    if (yaSeguidas) return [];
    return [{ ...incumplimiento, mensaje: incumplimiento.mensaje.replace(/^No pueden/, "En el inicio no pueden") }];
  });
}

/**
 * El lujo se ve solo en la página del a medida (D122, I1 de la revisión final): `/a-medida` da 404 sin «A medida» visible y el inicio no lo
 * dibuja, así que un lujo visible sin ella se publicaba y no lo veía nadie, mientras la vista previa sí lo mostraba. Con el lujo oculto no
 * se pide nada.
 */
function reglaDelLujoSinAMedida(visibles: Seccion[]): Incumplimiento[] {
  if (visibles.some(({ tipo }) => tipo === "axsAMedida")) return [];
  return visibles
    .filter(({ tipo }) => tipo === "axsLujo")
    .map(({ indice }): Incumplimiento => ({
      ruta: `secciones.${indice}`,
      mensaje: `El lujo se muestra en la página del a medida: mostrá también «${ETIQUETAS_DE_TIPO.axsAMedida}» u ocultá el lujo.`,
      regla: "lujoSinAMedida",
    }));
}

/**
 * El dominio de una dirección de ejemplo: `example` o uno que termina en `.example`, los reservados para ejemplos (RFC 2606), como el
 * `https://decants.example` con que la plantilla trae el enlace a la demo. `null` si la dirección no es de ejemplo o no se puede leer (la
 * forma la juzga la regla 8 al guardar).
 */
function dominioDeEjemplo(direccion: unknown): string | null {
  if (typeof direccion !== "string" || direccion.trim() === "") return null;
  try {
    const { hostname } = new URL(direccion);
    return hostname === "example" || hostname.endsWith(".example") ? hostname : null;
  } catch {
    return null;
  }
}

/**
 * El enlace a la demo del lujo no es el de ejemplo (D122, minor 6b del ledger): la plantilla lo trae con `https://decants.example` y el lujo
 * nace oculto hasta tener la dirección real (D63); al mostrarlo con la de ejemplo, el enlace llevaría a un dominio que no existe. El
 * mensaje va en el campo de la dirección y nombra el dominio. Un lujo sin enlace no lo necesita.
 */
function reglaDeLaDemoDeEjemplo(visibles: Seccion[]): Incumplimiento[] {
  return visibles
    .filter(({ tipo }) => tipo === "axsLujo")
    .flatMap(({ indice, datos }): Incumplimiento[] => {
      const enlace = datos["enlaceALaDemo"];
      const dominio = esRegistro(enlace) ? dominioDeEjemplo(enlace["url"]) : null;
      if (dominio === null) return [];
      return [
        {
          ruta: `secciones.${indice}.enlaceALaDemo.url`,
          mensaje: `El enlace a la demo todavía es el de ejemplo (${dominio}): poné la dirección real de la sección o ocultá el lujo.`,
          regla: "demoDeEjemplo",
        },
      ];
    });
}

/**
 * La regla de las familias de siempre (`reglaDeLaMismaFamilia` de `publicacion.ts`, regla 5): `publicacion.ts` la pasa, así hay una sola. Esta
 * hoja no la importa: `cadaGuardado.ts` importa esta hoja y lo carga `bloques/index.ts` (por `decants/combos.ts`), y `publicacion.ts` carga
 * `bloques/index.ts` entero: con el import, el orden de carga se rompe (D80).
 */
export type ReglaDeLaMismaFamilia = (visibles: Seccion[]) => Incumplimiento[];

/**
 * Las reglas de Axs al publicar: `visibles` son las secciones que el sitio muestra, en el orden del documento, y `reglaDeLaMismaFamilia` la
 * regla 5 de siempre, que el inicio corre sobre su subsecuencia.
 */
export function reglasDeAxsAlPublicar(visibles: Seccion[], reglaDeLaMismaFamilia: ReglaDeLaMismaFamilia): Incumplimiento[] {
  return [
    ...reglaDeLosDosPlanes(visibles),
    ...reglaDeLosDosDocumentos(visibles),
    ...reglaDeLaAclaracionDelEjemplo(visibles),
    ...reglaDeLasFamiliasDelInicio(visibles, reglaDeLaMismaFamilia),
    ...reglaDelLujoSinAMedida(visibles),
    ...reglaDeLaDemoDeEjemplo(visibles),
  ];
}
