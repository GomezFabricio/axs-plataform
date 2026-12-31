import { CLAVES_DE_PLAN, PERIODICIDADES, type ClaveDePlan, type Periodicidad } from "../cobros/claves";
import type { ClaveMoldeGenerico, ClavePaleta } from "../catalogo/claves";

/**
 * Las claves y las funciones puras del alta (diseño del alta con vista previa, secciones 4 y 5). Viven en un módulo sin Zod ni
 * cliente HTTP, a propósito, como las de los cobros: las importan el navegador del panel y los sitios por
 * `@axs/cms-client/claves`, y con Zod pesarían en el bundle (D70; `tests/cobros-claves.test.ts` lo comprueba para todo lo que
 * alcanza esa entrada). Lo que lleva esquemas o llama al CMS va en `index.ts`.
 *
 * Todo lo de acá es puro: no lee el reloj, el azar ni el entorno. `resolverDesafio` es asíncrona (Web Crypto) pero determinista:
 * el mismo desafío da siempre la misma solución.
 */

/**
 * Los estados de un alta (DP2): los cinco del alta genérica y los dos de una consulta (`descartada` es de las dos). Las
 * transiciones válidas entre ellos viven en el CMS (`TRANSICIONES_DEL_ALTA`). El tipo no se llama `EstadoDelAlta`: ese nombre es
 * el de la respuesta de `consultarEstadoDelAlta` (tarea 10), como `EstadoDelPago` en los cobros.
 */
export const ESTADOS_DEL_ALTA = ["vistaPrevia", "pagando", "pagada", "vencida", "descartada", "consulta", "contactada"] as const;
export type ClaveDeEstadoDelAlta = (typeof ESTADOS_DEL_ALTA)[number];

/**
 * Lo que la pantalla de vuelta del pago (`/alta/listo/<referencia>`) le dice a la persona (diseño, sección 9). No son estados del alta:
 * salen de lo guardado de su pago y de sus accesos, y la página nunca da por pagado lo que diga la dirección de vuelta. En el orden en
 * que el diseño los nombra.
 */
export const ESTADOS_DE_LA_VUELTA_DEL_ALTA = [
  "esperandoPago",
  "esperandoTransferencia",
  "rechazado",
  "pagado",
  "accesosDemorados",
  "accesosEnviados",
  "vencido",
] as const;
export type EstadoDeLaVueltaDelAlta = (typeof ESTADOS_DE_LA_VUELTA_DEL_ALTA)[number];

/** Los medios con que se paga un alta: «Tarjeta o Mercado Pago» (débito automático) y transferencia. Son los dos que inicia el 5. */
export const MEDIOS_DE_PAGO_DEL_ALTA = ["automatico", "transferencia"] as const;
export type MedioDePagoDelAlta = (typeof MEDIOS_DE_PAGO_DEL_ALTA)[number];

/** Cuántos caracteres puede tener lo que la persona escribe al informar su transferencia («desde qué banco y a qué hora», como en el 5). */
export const LARGO_MAXIMO_DE_LO_QUE_SE_INFORMA = 300;

/**
 * Las cabeceras de las rutas del enlace de un alta (diseño, sección 15; D54, D60). La clave viaja siempre en una cabecera sobre rutas
 * fijas y nunca en la dirección: así no queda en ningún registro de pedidos. La prueba de trabajo con la que se reabre una vista previa
 * viaja en las otras dos, y el token de la vista que la aplicación genérica le muestra al CMS, en la última.
 */
export const CABECERA_DE_LA_CLAVE_DEL_ALTA = "X-Clave-Del-Alta";
export const CABECERA_DEL_DESAFIO_DEL_ALTA = "X-Desafio-Del-Alta";
export const CABECERA_DE_LA_SOLUCION_DEL_ALTA = "X-Solucion-Del-Alta";
export const CABECERA_DEL_TOKEN_DEL_ALTA = "X-Token-Del-Alta";

/** La forma de la clave del enlace (DP3): 32 bytes al azar en base64url, 43 caracteres. */
export const FORMA_DE_LA_CLAVE_DEL_ALTA = /^[A-Za-z0-9_-]{43}$/;

/** La forma de la referencia pública de un alta (`nuevaReferencia()` del CMS, DP3): 24 letras minúsculas y dígitos del 2 al 7 (base32). Va en `/alta/listo/<referencia>`. */
export const FORMA_DE_LA_REFERENCIA_DEL_ALTA = /^[a-z2-7]{24}$/;

/** Los nueve colores que la persona puede marcar al armar su sitio (diseño, sección 5), en el orden en que se muestran. */
export const OPCIONES_DE_COLOR = [
  { clave: "rosa", etiqueta: "Rosa", muestra: "#E0709A" },
  { clave: "rojo", etiqueta: "Rojo", muestra: "#D64545" },
  { clave: "naranja", etiqueta: "Naranja", muestra: "#E8832B" },
  { clave: "amarillo", etiqueta: "Amarillo", muestra: "#E9C32E" },
  { clave: "verde", etiqueta: "Verde", muestra: "#3F9E62" },
  { clave: "celeste", etiqueta: "Celeste", muestra: "#3A9BC8" },
  { clave: "azul", etiqueta: "Azul", muestra: "#2F5FC4" },
  { clave: "violeta", etiqueta: "Violeta", muestra: "#7C5CC4" },
  { clave: "gris", etiqueta: "Gris", muestra: "#8A8F98" },
] as const;

export type ClaveDeColor = (typeof OPCIONES_DE_COLOR)[number]["clave"];

/** Las paletas de los moldes genéricos: las únicas entre las que el alta elige. */
export type PaletaDelAlta = "lapacho" | "banado" | "laguna" | "noche" | "azahar" | "iris" | "oud";

/**
 * Las paletas que ofrece cada molde genérico, en el orden del molde (el primero desempata, D5). Es un `Record`: un molde genérico
 * nuevo no compila sin su entrada, y un test la compara con `MOLDES`. `PaletaDelAlta` es un subconjunto de `ClavePaleta`.
 */
export const PALETAS_DEL_ALTA = {
  marcaPersonal: ["lapacho", "banado", "laguna", "noche"],
  perfumes: ["azahar", "iris", "oud"],
  comercios: ["lapacho", "banado", "laguna", "noche"],
} as const satisfies Record<ClaveMoldeGenerico, readonly (PaletaDelAlta & ClavePaleta)[]>;

/**
 * El orden en que el alta muestra los rubros (DP9 del molde de comercios; D7: «Marca personal, Comercio y Perfumería»). No es el de
 * `CLAVES_DE_MOLDE_GENERICO`, que sigue el de los tipos enumerados de la base y suma cada molde nuevo al final. Son todos los moldes
 * genéricos, una vez cada uno: un test lo compara con esa lista.
 */
export const ORDEN_DE_LOS_RUBROS = ["marcaPersonal", "comercios", "perfumes"] as const satisfies readonly ClaveMoldeGenerico[];

/**
 * El fondo y el acento de cada paleta, los únicos dos valores que el alta necesita. Los valores completos viven en
 * `packages/secciones`, que depende de este paquete y no al revés: por eso se repiten acá, y un test de `packages/secciones`
 * compara cada uno con su paleta (`tests/paletasDelAlta.test.ts`).
 */
export const COLORES_DE_LAS_PALETAS_DEL_ALTA = {
  lapacho: { fondo: "#FBF6F8", acento: "#B0306A" },
  banado: { fondo: "#F4F7F3", acento: "#2F6B4F" },
  laguna: { fondo: "#F3F6F8", acento: "#1E5F74" },
  noche: { fondo: "#151B24", acento: "#E9A3B8" },
  azahar: { fondo: "#F5F7F2", acento: "#3E5B2E" },
  iris: { fondo: "#F5F4F8", acento: "#5B4A8B" },
  oud: { fondo: "#121316", acento: "#D9B8C4" },
} as const satisfies Record<PaletaDelAlta, { fondo: string; acento: string }>;

/** Las claves de las siete paletas que el alta ofrece, en el orden de `COLORES_DE_LAS_PALETAS_DEL_ALTA`. */
export const CLAVES_DE_PALETA_DEL_ALTA = Object.keys(COLORES_DE_LAS_PALETAS_DEL_ALTA) as [PaletaDelAlta, ...PaletaDelAlta[]];

/** Un color en OKLab: claridad, verde a rojo y azul a amarillo. Ottosson, https://bottosson.github.io/posts/oklab/ */
export type ColorOklab = readonly [numeroL: number, numeroA: number, numeroB: number];

function sRgbALineal(canal: number): number {
  const c = canal / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** De `#RRGGBB` (con mayúsculas o minúsculas) a OKLab. Lanza con cualquier otra forma: es un error del código, no de la persona. */
export function aOklab(color: string): ColorOklab {
  if (!/^#[0-9A-Fa-f]{6}$/.test(color)) throw new Error(`«${color}» no es un color #RRGGBB.`);
  const [r, g, b] = [1, 3, 5].map((desde) => sRgbALineal(parseInt(color.slice(desde, desde + 2), 16))) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** Qué tan distintos se ven dos colores `#RRGGBB`: la distancia euclídea en OKLab (de 0 a 1 entre el negro y el blanco). */
export function distanciaEnOklab(a: string, b: string): number {
  const [l1, a1, b1] = aOklab(a);
  const [l2, a2, b2] = aOklab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

/** Una paleta es oscura cuando su fondo lo es: la claridad OKLab del fondo, por debajo de la mitad. */
export function esPaletaOscura(paleta: PaletaDelAlta): boolean {
  return aOklab(COLORES_DE_LAS_PALETAS_DEL_ALTA[paleta].fondo)[0] < 0.5;
}

/**
 * La paleta del molde que más se parece a lo que la persona eligió (D5). Con «fondo oscuro» se elige entre las oscuras del
 * molde y si no entre las claras. De ellas gana la de menor distancia en OKLab entre su acento y el color elegido más cercano;
 * sin colores, la primera del grupo; en un empate, la que va primero en el molde.
 */
export function paletaMasCercana(molde: ClaveMoldeGenerico, colores: readonly ClaveDeColor[], prefiereOscuro: boolean): PaletaDelAlta {
  const delMolde: readonly PaletaDelAlta[] = PALETAS_DEL_ALTA[molde];
  const delGrupo = delMolde.filter((paleta) => esPaletaOscura(paleta) === prefiereOscuro);
  // Un test exige una oscura y una clara por molde; si algún día falta una, se sigue con todas en lugar de dejar sin sitio a la persona.
  const candidatas = delGrupo.length > 0 ? delGrupo : delMolde;
  const muestras = colores.flatMap((clave) => OPCIONES_DE_COLOR.filter((opcion) => opcion.clave === clave).map((opcion) => opcion.muestra));
  let mejor = candidatas[0]!;
  if (muestras.length === 0) return mejor;
  let distanciaMejor = Infinity;
  for (const paleta of candidatas) {
    const acento = COLORES_DE_LAS_PALETAS_DEL_ALTA[paleta].acento;
    const distancia = Math.min(...muestras.map((muestra) => distanciaEnOklab(acento, muestra)));
    // Estrictamente menor: en un empate se queda la que va primero.
    if (distancia < distanciaMejor) {
      mejor = paleta;
      distanciaMejor = distancia;
    }
  }
  return mejor;
}

/** Lo que `/alta` acepta por parámetros de consulta (diseño, sección 4). Todo es opcional. */
export interface ParametrosDelAlta {
  plan?: ClaveDePlan;
  rubro?: ClaveMoldeGenerico;
  periodicidad?: Periodicidad;
  cupon?: string;
}

/** Los códigos de cupón de los cobros: de 6 a 20 letras o números (D54 del proyecto 5, D59). La coincidencia exacta la juzga `cotizar`. */
const FORMA_DEL_CUPON = /^[A-Za-z0-9]{6,20}$/;

/**
 * Lee la consulta de `/alta`. Todo nombre desconocido se ignora. Es inválido un valor que no es una clave (las claves se leen con
 * sus mayúsculas exactas), un parámetro repetido (no se toma el primero), un `rubro` que no está entre los abiertos o que viene
 * con el plan a medida, y un `cupon` con otra forma; un valor vacío también. Lo inválido no entra en `parametros` y deja
 * `habiaInvalidos` en verdadero, para que la página redirija a `direccionDelAlta(parametros)`. Sin `plan` y con un rubro válido,
 * el plan es `generico`.
 */
export function leerParametrosDelAlta(
  consulta: URLSearchParams,
  rubrosAbiertos: readonly ClaveMoldeGenerico[],
): { parametros: ParametrosDelAlta; habiaInvalidos: boolean } {
  let habiaInvalidos = false;
  /** El valor de un parámetro que vino una sola vez y cumple `vale`; si no, `undefined` y, si el parámetro vino, un inválido. */
  const leer = <T extends string>(nombre: string, vale: (valor: string) => valor is T): T | undefined => {
    const valores = consulta.getAll(nombre);
    if (valores.length === 0) return undefined;
    const valor = valores[0]!;
    if (valores.length === 1 && vale(valor)) return valor;
    habiaInvalidos = true;
    return undefined;
  };

  let plan = leer("plan", (valor): valor is ClaveDePlan => (CLAVES_DE_PLAN as readonly string[]).includes(valor));
  let rubro = leer("rubro", (valor): valor is ClaveMoldeGenerico => (rubrosAbiertos as readonly string[]).includes(valor));
  const periodicidad = leer("periodicidad", (valor): valor is Periodicidad => (PERIODICIDADES as readonly string[]).includes(valor));
  const cupon = leer("cupon", (valor): valor is string => FORMA_DEL_CUPON.test(valor));

  if (rubro !== undefined && plan === "aMedida") {
    // El a medida no tiene rubros: se queda el plan y se descarta el rubro.
    rubro = undefined;
    habiaInvalidos = true;
  } else if (rubro !== undefined && plan === undefined) {
    plan = "generico";
  }

  return {
    parametros: {
      ...(plan !== undefined ? { plan } : {}),
      ...(rubro !== undefined ? { rubro } : {}),
      ...(periodicidad !== undefined ? { periodicidad } : {}),
      ...(cupon !== undefined ? { cupon } : {}),
    },
    habiaInvalidos,
  };
}

/** La dirección de `/alta` con estos parámetros, en el orden fijo `plan`, `rubro`, `periodicidad`, `cupon` y sin lo que no viene. */
export function direccionDelAlta(parametros: ParametrosDelAlta): string {
  const consulta = new URLSearchParams();
  for (const nombre of ["plan", "rubro", "periodicidad", "cupon"] as const) {
    const valor = parametros[nombre];
    if (valor !== undefined) consulta.set(nombre, valor);
  }
  const texto = consulta.toString();
  return texto === "" ? "/alta" : `/alta?${texto}`;
}

/**
 * El texto que se resume en la prueba de trabajo del desafío anti-bots (diseño, sección 7): el desafío, dos puntos y el número.
 * Lo usan el navegador al buscar y el CMS al verificar: un solo formato, definido acá.
 */
export function textoDeLaPrueba(desafio: string, numero: string): string {
  return `${desafio}:${numero}`;
}

/** Cuántos bits en cero tiene un resumen al principio: los bytes enteros en cero y los ceros iniciales del primer byte que no lo es. */
export function bitsEnCeroAlComienzo(resumen: Uint8Array): number {
  let bits = 0;
  for (const byte of resumen) {
    if (byte !== 0) return bits + Math.clz32(byte) - 24;
    bits += 8;
  }
  return bits;
}

/** El número más alto de bits en cero que se pide (un SHA-256 tiene 256, pero nadie pide más de lo que se puede buscar). */
const MAXIMO_DE_BITS_DEL_DESAFIO = 32;

/** Cuántos números se resumen a la vez en `resolverDesafio`. */
const TAMANO_DEL_LOTE_DEL_DESAFIO = 256;

/**
 * Busca la solución de un desafío: el primer número, de 0 en adelante, tal que `SHA-256(desafio + ":" + numero)` empieza con
 * `dificultad` bits en cero (unas 65.000 cuentas con 16 bits). Con Web Crypto, así que corre en el navegador y en Node; el
 * navegador la corre en un Web Worker mientras la persona contesta. La dificultad la dice el servidor (el desafío la lleva
 * firmada adentro): lo que acá se pida de menos, el servidor lo rechaza. El resultado es un número en texto, sin ceros a la
 * izquierda.
 */
export async function resolverDesafio(desafio: string, dificultad: number): Promise<string> {
  if (!Number.isInteger(dificultad) || dificultad < 0 || dificultad > MAXIMO_DE_BITS_DEL_DESAFIO) {
    throw new Error(`La dificultad del desafío tiene que ser un entero de 0 a ${MAXIMO_DE_BITS_DEL_DESAFIO}.`);
  }
  const codificador = new TextEncoder();
  const resumirNumero = async (numero: number): Promise<Uint8Array> =>
    new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", codificador.encode(textoDeLaPrueba(desafio, String(numero)))));
  // En lotes: cada `digest` es asíncrono y el motor reparte los de un lote entre sus hilos; uno por vez dejaba el hilo esperando. El
  // resultado no cambia: dentro del lote se recorre en orden y gana el primer número que cumple, el mismo que daría uno por vez.
  for (let desde = 0; ; desde += TAMANO_DEL_LOTE_DEL_DESAFIO) {
    const resumenes = await Promise.all(Array.from({ length: TAMANO_DEL_LOTE_DEL_DESAFIO }, (_, indice) => resumirNumero(desde + indice)));
    const hallado = resumenes.findIndex((resumen) => bitsEnCeroAlComienzo(resumen) >= dificultad);
    if (hallado !== -1) return String(desde + hallado);
  }
}
