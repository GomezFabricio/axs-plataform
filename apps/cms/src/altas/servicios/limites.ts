import { isIPv4, isIPv6 } from "node:net";
import { CLAVE_PARA_TODOS, direccionDeConfianza } from "../../cobros/servicios/direccion";
import type { EntornoDeLaDireccion } from "../../cobros/servicios/direccion";

/**
 * Los límites en memoria de las rutas públicas del alta (diseño del alta con vista previa, secciones 7 y 15; DP7, D45). Cada ruta
 * cuenta en su propio prefijo del limitador del proceso (`lib/rateLimit.ts`), y la dirección de la persona sale siempre de
 * `direccionDeConfianza` del 5: nunca el primer valor de `x-forwarded-for`, que lo manda quien pide.
 *
 * **Sin `PROXIES_DE_CONFIANZA`** la dirección del 5 es una clave para todos y no hay una persona que limitar: el diario por dirección
 * no se aplica (serían cinco altas por día para todo el sitio) y el límite por minuto pasa a ser uno solo, más alto, para todos
 * (`LIMITES_POR_MINUTO.*.sinDireccion`). Quedan el tope total de vistas previas y el vencimiento corto (D45).
 */

/** Cuánto dura la ventana de cada límite por minuto. */
export const VENTANA_POR_MINUTO_MS = 60_000;

/** Cuántos pedidos por minuto admite cada ruta: por dirección de confianza y, sin dirección, para todos juntos. */
export const LIMITES_POR_MINUTO = {
  /** `POST /api/altas/nueva`: 5 por dirección (diseño, sección 7) y 30 para todos sin dirección (D45). */
  crear: { conDireccion: 5, sinDireccion: 30 },
  /** `POST /api/altas/consultas`: 3 por dirección (sección 7) y 30 para todos sin dirección. */
  consultas: { conDireccion: 3, sinDireccion: 30 },
  /** `GET /api/altas/desafio`: 20 por dirección (sección 15) y 200 para todos sin dirección. */
  desafio: { conDireccion: 20, sinDireccion: 200 },
  /** `GET /api/altas/opciones`: 60 por dirección (sección 15) y 600 para todos sin dirección. */
  opciones: { conDireccion: 60, sinDireccion: 600 },
  /**
   * `POST /api/altas/actual/pagar`: el límite de la dirección que se suma al de 5 por hora de la clave (sección 9, D52). Un pago legítimo
   * son un par de pedidos; 10 por minuto por dirección y 60 para todos sin dirección es ajuste técnico contra abuso, no una decisión de negocio.
   */
  pagar: { conDireccion: 10, sinDireccion: 60 },
  /** `POST /api/altas/actual/transferencia`: igual que `pagar`, por dirección. La clave suma el suyo. */
  transferencia: { conDireccion: 10, sinDireccion: 60 },
  /** `GET /api/altas/estado/<referencia>`: 60 por dirección (sección 15) y 600 para todos sin dirección. La vuelta consulta cada 3 segundos. */
  estado: { conDireccion: 60, sinDireccion: 600 },
} as const;

export type RutaConLimite = keyof typeof LIMITES_POR_MINUTO;

/** Cuánto dura la ventana de «Pagar» por clave: 5 por hora (diseño, sección 9, D52). */
export const VENTANA_DE_PAGAR_MS = 60 * 60_000;

/**
 * Cuántos pedidos admite cada ruta del enlace de un alta (diseño, sección 15): por la clave del enlace (`actual`, `paleta`, `pagar` y
 * `transferencia`) o por el alta que dice el token (`vista`, que la lee el servidor de la aplicación genérica y por eso no puede contar por
 * dirección). Por minuto, salvo `pagar`, que es por hora (`VENTANA_DE_PAGAR_MS`).
 */
export const LIMITES_POR_CLAVE = { actual: 30, paleta: 10, vista: 120, pagar: 5, transferencia: 10 } as const;

export type RutaConLimitePorClave = keyof typeof LIMITES_POR_CLAVE;

/**
 * La clave y el límite de una ruta del enlace para esa clave (o para ese alta, con `vista`): `identificador` es la huella de la clave o el
 * id del alta, nunca la clave misma, así el limitador no guarda nada que abra una vista. Cada ruta cuenta en su propio prefijo.
 */
export function limiteDeLaClave(ruta: RutaConLimitePorClave, identificador: string): { clave: string; tope: number; ventanaMs: number } {
  const ventanaMs = ruta === "pagar" ? VENTANA_DE_PAGAR_MS : VENTANA_POR_MINUTO_MS;
  return { clave: `alta:clave:${ruta}:${identificador}`, tope: LIMITES_POR_CLAVE[ruta], ventanaMs };
}

/** Hextetos de una dirección IPv6 de 128 bits, o `null` si no lo es. Entiende `::` y un final IPv4 (`::ffff:192.0.2.1`). */
function hextetos(texto: string): number[] | null {
  const sinZona = texto.split("%")[0] ?? texto;
  if (!isIPv6(sinZona)) return null;
  let direccion = sinZona;
  // Un final IPv4 son los dos últimos hextetos.
  const ultimoDosPuntos = direccion.lastIndexOf(":");
  const cola = direccion.slice(ultimoDosPuntos + 1);
  if (cola.includes(".")) {
    const partes = cola.split(".").map(Number) as [number, number, number, number];
    const alto = ((partes[0] << 8) | partes[1]).toString(16);
    const bajo = ((partes[2] << 8) | partes[3]).toString(16);
    direccion = `${direccion.slice(0, ultimoDosPuntos + 1)}${alto}:${bajo}`;
  }
  const [antes = "", despues] = direccion.split("::");
  const delPrincipio = antes === "" ? [] : antes.split(":");
  const delFinal = despues === undefined || despues === "" ? [] : despues.split(":");
  const ceros = despues === undefined ? [] : Array<string>(8 - delPrincipio.length - delFinal.length).fill("0");
  return [...delPrincipio, ...ceros, ...delFinal].map((hexteto) => parseInt(hexteto, 16));
}

/**
 * La dirección de una persona para contar sus pedidos: una IPv4 tal cual, una IPv6 por su /64 (los cuatro primeros hextetos: una
 * persona o una casa tiene miles de direcciones dentro de su /64, y contar cada una por separado no limitaría a nadie) y una IPv4
 * dentro de una IPv6 (`::ffff:a.b.c.d`) como la IPv4. Lo que no es una dirección queda tal cual, en minúsculas.
 */
function direccionNormalizada(direccion: string): string {
  const texto = direccion.trim().toLowerCase();
  if (isIPv4(texto)) return texto;
  const partes = hextetos(texto);
  if (partes === null) return texto;
  const mapeada = partes.slice(0, 5).every((hexteto) => hexteto === 0) && partes[5] === 0xffff;
  if (mapeada) return [partes[6]! >> 8, partes[6]! & 255, partes[7]! >> 8, partes[7]! & 255].join(".");
  return `${partes.slice(0, 4).map((hexteto) => hexteto.toString(16)).join(":")}::/64`;
}

/**
 * La dirección de la persona que pide, para el diario y los límites: la de confianza del 5 con la IPv6 recortada a su /64. `null` si
 * no hay una de confianza (sin `PROXIES_DE_CONFIANZA`, o un pedido con menos valores que proxies): ahí el diario no se aplica y el
 * minuto es uno solo para todos.
 */
export function direccionParaElAlta(cabeceras: Headers, entorno: EntornoDeLaDireccion): string | null {
  const direccion = direccionDeConfianza(cabeceras, entorno);
  return direccion === CLAVE_PARA_TODOS ? null : direccionNormalizada(direccion);
}

/** La clave y el límite de una ruta para esa dirección: con una dirección, la suya; sin ella, la de todos juntos. */
export function limiteDe(ruta: RutaConLimite, direccion: string | null): { clave: string; tope: number; ventanaMs: number } {
  const limites = LIMITES_POR_MINUTO[ruta];
  return direccion === null
    ? { clave: `alta:${ruta}:todos`, tope: limites.sinDireccion, ventanaMs: VENTANA_POR_MINUTO_MS }
    : { clave: `alta:${ruta}:${direccion}`, tope: limites.conDireccion, ventanaMs: VENTANA_POR_MINUTO_MS };
}
