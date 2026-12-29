import type { Payload } from "payload";
import { CABECERA_DE_LA_CLAVE_DEL_ALTA } from "@axs/cms-client/claves";
import { emitirDesafio } from "@/altas/dominio/desafio";
import { crearAlta } from "@/altas/servicios/crearAlta";
import type { DatosDelAlta, OrigenDelAlta } from "@/altas/servicios/crearAlta";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import type { DependenciasDePrueba } from "./cobros";
import { obtenerPayloadDeTest, peticionDeSistema } from "./fabricas";

/**
 * Lo que arman los tests de las rutas de la clave del enlace del alta (pago, transferencia, estado): un alta creada como la crean las
 * rutas y el panel (`crearAlta`, D76), con el reloj de los cobros, y su fila leída o escrita como sistema. Ningún test de estos llama a
 * Mercado Pago: usan `ProveedorFalso` por las dependencias de prueba.
 */

/** Los bits del desafío con que se crean las altas de prueba: lo que se prueba no es cuánto tarda en resolverse. */
const BITS_DE_PRUEBA = 4;

let contador = 0;

/** Una marca que no se repite en toda la corrida: la dirección del sitio sale de ella y es única. */
export function marcaNueva(prefijo = "Pago de Prueba"): string {
  contador += 1;
  return `${prefijo} ${contador}`;
}

export interface AltaDePrueba {
  altaId: number;
  sitioId: number;
  clientaId: number;
  clave: string;
  referencia: string;
  slug: string;
}

export async function filaDelAlta(altaId: number): Promise<Record<string, unknown> & { id: number; huellaDeLaClave: string }> {
  const payload = await obtenerPayloadDeTest();
  const fila = await payload.db.findOne<Record<string, unknown> & { id: number; huellaDeLaClave: string }>({ collection: "altas", where: { id: { equals: altaId } } });
  if (fila === null || fila === undefined) throw new Error(`No hay un alta ${altaId}.`);
  return fila;
}

/** Escribe como sistema, por la API local: pasa por las reglas de la colección (las transiciones, el historial). */
export async function escribirAlta(altaId: number, datos: Record<string, unknown>): Promise<void> {
  const payload = await obtenerPayloadDeTest();
  await payload.update({ collection: "altas", id: altaId, data: datos as never, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

/** Un alta creada como la crean las rutas (`sola`, con su desafío gastado) o el panel (`axs`), con el reloj del test. */
export async function altaNueva(
  deps: Pick<DependenciasDePrueba, "reloj">,
  payload: Payload,
  opciones?: { origen?: "sola" | "axs"; rubro?: DatosDelAlta["rubro"]; correo?: string },
): Promise<AltaDePrueba> {
  const datos: DatosDelAlta = {
    rubro: opciones?.rubro ?? "marcaPersonal",
    nombre: "Ana",
    marca: marcaNueva(),
    colores: ["rosa"],
    prefiereOscuro: false,
    ...(opciones?.correo === undefined ? {} : { correo: opciones.correo }),
  };
  const origen: OrigenDelAlta =
    opciones?.origen === "axs"
      ? { origen: "axs" }
      : { origen: "sola", desafio: emitirDesafio(payload.secret, BITS_DE_PRUEBA, new Date(deps.reloj.ahora().getTime() - 10_000)), huellaDeLaDireccion: null };
  const creada = await crearAlta(await peticionDeSistema(), datos, origen, { reloj: deps.reloj });
  const fila = await filaDelAlta(creada.altaId);
  return { altaId: creada.altaId, sitioId: fila["sitio"] as number, clientaId: fila["clienta"] as number, clave: creada.clave, referencia: creada.referencia, slug: creada.slug };
}

/** La cabecera con la clave del enlace; sin clave, ninguna. */
export function cabeceraDeLaClave(clave: string | null): Record<string, string> {
  return clave === null ? {} : { [CABECERA_DE_LA_CLAVE_DEL_ALTA]: clave };
}

let ultimaDireccion = 0;

/**
 * Los encabezados de una dirección que nadie más usa, detrás de un proxy propio (`PROXIES_DE_CONFIANZA=1`): así el límite por dirección
 * de cada pedido no se mezcla con el de otro test, y el de la clave se prueba solo.
 */
export function desdeUnaDireccionNueva(): Record<string, string> {
  ultimaDireccion += 1;
  return { "x-forwarded-for": `10.20.${Math.floor(ultimaDireccion / 250)}.${(ultimaDireccion % 250) + 1}` };
}
