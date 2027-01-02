import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { commitTransaction, initTransaction, killTransaction } from "payload";
import type { PayloadRequest } from "payload";
import { anotarCambio } from "../collections/registroDeCambios";
import { MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA, horasDeClaveProvisoria } from "../globals/Parametros";
import { peticionDelSistema } from "../permisos/actorDeSistema";

/**
 * La contraseña provisoria (diseño del panel por espacios, sección 6): la genera el servidor al
 * restablecer, se muestra una sola vez y obliga a elegir una nueva. Lo comparten el endpoint de
 * restablecer y el comando de servidor del dueño.
 */

/**
 * Palabras de la provisoria: comunes, de 3 a 7 letras minúsculas, sin tildes ni ñ, fáciles de dictar
 * por teléfono. Con al menos 256 palabras y cuatro cifras, una provisoria es una de más de 650
 * millones; con el vencimiento y el bloqueo por intentos fallidos de Payload alcanza para una clave
 * que vive horas.
 */
export const PALABRAS_DE_CLAVE: readonly string[] = Object.freeze([
  // Naturaleza
  "rio", "mar", "sol", "luna", "lago", "monte", "cerro", "valle", "nube", "lluvia",
  "viento", "arena", "piedra", "roca", "isla", "costa", "playa", "bosque", "selva", "campo",
  "prado", "loma", "sierra", "nieve", "hielo", "brisa", "tierra", "fuego", "agua", "cielo",
  "cometa", "aurora", "ola", "marea", "delta", "laguna", "arroyo", "cascada", "duna", "pampa",
  "estero", "palmar",
  // Plantas
  "rosa", "jazmin", "lirio", "clavel", "girasol", "ceibo", "lapacho", "palma", "pino", "roble",
  "olivo", "sauce", "cedro", "laurel", "menta", "salvia", "romero", "tomillo", "hiedra", "helecho",
  "musgo", "cactus", "junco", "cardo", "malva", "violeta", "dalia", "azucena", "hoja", "rama",
  "flor", "semilla", "tallo", "fruto",
  // Animales
  "gato", "perro", "loro", "puma", "jaguar", "ciervo", "zorro", "lobo", "oso", "tigre",
  "mono", "garza", "cisne", "pato", "ganso", "gallo", "paloma", "lechuza", "hornero", "zorzal",
  "canario", "ballena", "pez", "foca", "pulpo", "tortuga", "conejo", "liebre", "ardilla", "caballo",
  "potro", "yegua", "vaca", "toro", "oveja", "cabra", "burro", "llama", "alpaca", "cebra",
  "jirafa", "panda", "koala", "rana", "sapo", "grillo", "abeja", "hormiga", "avispa", "lagarto",
  "iguana", "dorado", "boga", "bagre", "trucha",
  // Comida
  "pan", "queso", "leche", "miel", "arroz", "trigo", "avena", "harina", "sal", "aceite",
  "oliva", "tomate", "papa", "batata", "zapallo", "choclo", "cebolla", "ajo", "pepino", "lechuga",
  "repollo", "apio", "nabo", "mango", "banana", "pera", "manzana", "uva", "ciruela", "durazno",
  "naranja", "pomelo", "kiwi", "cereza", "higo", "dulce", "flan", "torta", "galleta", "alfajor",
  "chipa", "mate", "yerba", "canela", "nuez", "tostada", "sopa", "guiso", "pasta",
  "fideo", "locro",
  // Cosas
  "mesa", "silla", "banco", "puerta", "ventana", "techo", "pared", "piso", "llave", "taza",
  "plato", "vaso", "jarra", "olla", "cuchara", "mantel", "vela", "reloj", "espejo", "cuadro",
  "libro", "papel", "pluma", "tinta", "carta", "caja", "bolsa", "cesta", "canasta", "valija",
  "mochila", "gorra", "bufanda", "guante", "zapato", "bota", "camisa", "falda", "abrigo", "poncho",
  "manta", "cama", "cortina", "botella", "frasco", "cinta", "hilo", "aguja", "barco", "bote",
  "remo", "ancla", "faro", "tren", "auto", "globo", "pelota", "trompo", "piano", "flauta",
  "tambor", "arpa", "bombo", "campana", "radio", "mapa", "carpa", "hamaca", "puente", "torre",
  "casa", "patio", "huerta", "granja", "molino", "pozo", "fuente", "plaza", "calle", "ruta",
  "camino", "sendero", "mercado", "escuela", "museo", "teatro", "parque",
  // Colores y piedras
  "rojo", "azul", "verde", "blanco", "negro", "gris", "rosado", "celeste", "plata", "oro",
  "cobre", "bronce", "lila", "ocre", "crema", "coral", "perla", "jade", "zafiro", "cuarzo",
  // Tiempo y gente
  "enero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "lunes", "martes", "jueves",
  "viernes", "domingo", "verano", "alba", "tarde", "noche", "siesta", "fiesta", "baile", "canto",
  "poema", "cuento", "juego", "risa", "abrazo", "sonrisa", "amigo", "vecino", "abuelo", "abuela",
  "primo", "prima", "nieto", "madre", "padre",
]);

/** El mínimo de toda contraseña nueva, venga de donde venga (DP11 del panel, DP29 de la biblioteca). */
export const LARGO_MINIMO_DE_CLAVE = 10;

export const MENSAJE_CLAVE_CORTA = `La contraseña nueva tiene que tener al menos ${LARGO_MINIMO_DE_CLAVE} caracteres.`;

/** Si la contraseña no llega al mínimo. Cuenta caracteres, no unidades de texto: un emoji cuenta uno. */
export function claveDemasiadoCorta(clave: string): boolean {
  return Array.from(clave).length < LARGO_MINIMO_DE_CLAVE;
}

const UNA_HORA = 60 * 60 * 1000;
const CIFRAS = 10_000;

/** Un elemento de la lista con el azar; un azar que da algo fuera de la lista es un error del código. */
function elegir(lista: readonly string[], azar: (maximo: number) => number): string {
  const elegida = lista[azar(lista.length)];
  if (elegida === undefined) throw new Error("El azar de la contraseña provisoria dio un valor fuera de la lista.");
  return elegida;
}

/**
 * Una provisoria `<palabra>-<cuatro cifras>-<palabra>`, por ejemplo `jazmin-4827-rio`. `azar(maximo)`
 * da un entero de 0 a `maximo - 1`; el de siempre es `randomInt`, criptográfico.
 */
export function generarClaveProvisoria(azar: (maximo: number) => number = (maximo) => randomInt(maximo)): string {
  const primera = elegir(PALABRAS_DE_CLAVE, azar);
  const cifras = String(azar(CIFRAS)).padStart(4, "0");
  const ultima = elegir(PALABRAS_DE_CLAVE, azar);
  return `${primera}-${cifras}-${ultima}`;
}

/** HMAC-SHA256 de la clave con el secreto, en hexa: compara una clave con la provisoria sin guardarla (DP3). */
export function huellaDeClave(clave: string, secreto: string): string {
  return createHmac("sha256", secreto).update(clave).digest("hex");
}

/**
 * Si la clave es la de esa huella guardada. Compara en tiempo constante (`timingSafeEqual`), que
 * exige el mismo largo: una huella vacía, ausente o de otro largo no coincide.
 */
export function coincideConLaHuella(clave: string, huella: string | null | undefined, secreto: string): boolean {
  if (!huella) return false;
  const calculada = Buffer.from(huellaDeClave(clave, secreto));
  const guardada = Buffer.from(huella);
  return calculada.length === guardada.length && timingSafeEqual(calculada, guardada);
}

/**
 * Cuántas horas dura la provisoria y cuándo vence, desde `ahora`. Las horas del parámetro se toman
 * enteras, entre 1 y `MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA` (el panel ya no deja guardar más, pero la
 * base puede traer un valor de antes del tope); un valor que no es un número da 1 (la opción más
 * segura), así el vencimiento es siempre una fecha válida.
 */
export function plazoDeLaProvisoria(horas: number, ahora: Date): { horas: number; vence: Date } {
  const enteras = typeof horas === "number" && !Number.isNaN(horas) ? Math.floor(horas) : 1;
  const efectivas = Math.min(MAXIMO_DE_HORAS_DE_CLAVE_PROVISORIA, Math.max(1, enteras));
  return { horas: efectivas, vence: new Date(ahora.getTime() + efectivas * UNA_HORA) };
}

/**
 * Le pone a esa persona una provisoria nueva y devuelve la clave, que no se guarda en ningún lado
 * (solo su huella). No decide quién puede: lo decide quien la llama. Todo va en una transacción:
 *
 * 1. Escribe como sistema (`peticionDelSistema`, que comparte la transacción y deja intacto el
 *    `user` de `req`) la contraseña, la marca, el vencimiento y la huella. Como quien escribe no es
 *    ella, Payload le cierra todas las sesiones (collections/operations/utilities/update.js:305-309
 *    en 3.93.0).
 * 2. La desbloquea, como `resetLoginAttempts` de Payload (DP7).
 * 3. Lo anota en el registro con quien opera en `req`, sin la contraseña (DP8).
 *
 * Confirma solo si abrió ella la transacción (`initTransaction` da verdadero); si quien llama ya traía
 * una, la confirma quien la abrió. Ante cualquier error deshace y relanza: ninguna escritura queda
 * fuera de la transacción, aunque un error de la escritura anidada ya la haya cerrado (hazard «An
 * error inside a nested Local API operation kills the caller's transaction»). Por eso nunca se llama
 * desde un hook: lo llaman el endpoint de restablecer, el comando de servidor y la entrega de los accesos del alta, con una petición
 * que no está en medio de otra operación.
 *
 * Sin `opciones`, las horas son las de `horasDeClaveProvisoria` y la hora es la de `new Date()`: el panel no cambia. La entrega de los
 * accesos pasa sus propias `horas` (un correo se lee más tarde que una provisoria dictada por teléfono) y, en los tests, un `ahora`
 * del reloj de los cobros (D77). Las horas pasan por `plazoDeLaProvisoria`, así que valen enteras y entre 1 y el máximo, vengan de donde
 * vengan.
 */
export async function aplicarClaveProvisoria(
  req: PayloadRequest,
  idPersona: number,
  opciones?: { horas?: number; ahora?: Date },
): Promise<{ clave: string; vence: Date; horas: number }> {
  const abrioLaTransaccion = await initTransaction(req);
  try {
    const horasPedidas = opciones?.horas ?? (await horasDeClaveProvisoria(req));
    const { horas, vence } = plazoDeLaProvisoria(horasPedidas, opciones?.ahora ?? new Date());
    const clave = generarClaveProvisoria();
    await req.payload.update({
      collection: "usuarios",
      id: idPersona,
      data: {
        password: clave,
        debeCambiarClave: true,
        vencimientoDeClaveProvisoria: vence.toISOString(),
        huellaDeClaveProvisoria: huellaDeClave(clave, req.payload.secret),
      },
      depth: 0,
      overrideAccess: true,
      req: peticionDelSistema(req),
    });
    await req.payload.db.updateOne({
      collection: "usuarios",
      id: idPersona,
      data: { loginAttempts: 0, lockUntil: null },
      req,
      returning: false,
    });
    await anotarCambio(req, {
      accion: "claveProvisoria",
      persona: idPersona,
      antes: null,
      despues: { vence: vence.toISOString() },
    });
    if (abrioLaTransaccion) await commitTransaction(req);
    return { clave, vence, horas };
  } catch (error) {
    await killTransaction(req);
    throw error;
  }
}
