import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { CABECERA_DE_LA_CLAVE_DEL_ALTA, FORMA_DE_LA_CLAVE_DEL_ALTA, PALETAS_DEL_ALTA } from "@axs/cms-client/claves";
import type { PaletaDelAlta } from "@axs/cms-client/claves";
import type { ContenidoDeSitio, PruebaDeTrabajo, ResumenDelAlta } from "@axs/cms-client";
import type { Alta, Sitio } from "../../payload-types";
import { conCandado } from "../../cobros/servicios/candado";
import { parametrosDeAltas } from "../../globals/Parametros";
import { idDeRelacion } from "../../permisos/persona";
import { urlDelSitioDeLaClienta } from "../../secciones/contrato/armarContenido";
import { leerVistaPreviaDelAlta } from "../../secciones/vistaPrevia/leerBorrador";
import { baseDeLaVistaPrevia } from "../../secciones/vistaPrevia/direccion";
import { verificarSolucion } from "../dominio/desafio";
import { MINUTOS_PARA_CONTAR_COMO_REABIERTA, claveDelToken, firmarTokenDelAlta } from "../dominio/tokenDeVista";
import type { DatosDelTokenDelAlta } from "../dominio/tokenDeVista";
import { consultarRateLimit } from "../../lib/rateLimit";
import { huellaDeLaClave } from "./crearAlta";
import { limiteDeLaClave } from "./limites";
import { confirmarLaPrueba, reservarLaPrueba, soltarLaPrueba } from "./pruebasGastadas";
import { motivoDelRechazoVigente } from "./suscripcionDelAlta";
import type { RutaConLimitePorClave } from "./limites";

/**
 * La vista previa de un alta en el CMS (diseño del alta con vista previa, secciones 8, 9 y 15; D46, D49, D54, D59, D60, D64, D72): lo que
 * se hace con la clave de un enlace, que es lo único que tiene alguien sin cuenta, y con el token con que la aplicación genérica pide el
 * borrador.
 *
 * **Este módulo no llama a nada del proyecto 5** que abra su transacción, llame a Mercado Pago o mande un correo (D64): `conElAlta` toma
 * el candado del alta y todo lo que corre adentro solo lee y escribe el alta, su cliente y su sitio. Pagar, transferir, vencer y
 * entregar accesos hacen sus pasos con el 5 fuera de este candado (tareas 10 a 12).
 */

const MS_DE_UN_MINUTO = 60_000;
const MS_DE_UN_DIA = 24 * 60 * MS_DE_UN_MINUTO;

/** La clave del enlace que trae el pedido en `X-Clave-Del-Alta`, o `null` si falta o no tiene la forma de una (43 caracteres de base64url). */
export function claveDeLaPeticion(peticion: { headers: Headers }): string | null {
  const clave = peticion.headers.get(CABECERA_DE_LA_CLAVE_DEL_ALTA);
  return clave !== null && FORMA_DE_LA_CLAVE_DEL_ALTA.test(clave) ? clave : null;
}

/**
 * ¿Sirve este alta para lo que se hace con el enlace? En `vistaPrevia` o `pagando`, con su cliente y su sitio, que el plazo no haya
 * pasado (el de Axs no tiene `venceEl` y no vence solo) y sin `venciendoDesde`: mientras la limpieza la está vencendo cuenta como
 * vencida (D64). Es lo único que decide la vigencia: la ruta, el candado y la vista lo usan.
 */
function esVigente(alta: Alta, ahora: Date): boolean {
  if (alta.estado !== "vistaPrevia" && alta.estado !== "pagando") return false;
  if (alta.venciendoDesde !== null && alta.venciendoDesde !== undefined) return false;
  if (alta.venceEl !== null && alta.venceEl !== undefined && new Date(alta.venceEl).getTime() <= ahora.getTime()) return false;
  return idDeRelacion(alta.clienta) !== undefined && idDeRelacion(alta.sitio) !== undefined;
}

/**
 * El alta de esa clave, si es vigente, o `null`: una clave que no existe, de otra forma, de un alta pagada, vencida, descartada o a
 * medio vencer son lo mismo para quien pregunta. Se busca por la huella de la clave (la clave no se guarda). Lee con la petición que
 * llega, así dentro de `conElAlta` lee en su transacción.
 */
export async function altaPorClave(req: PayloadRequest, clave: string, ahora: Date): Promise<Alta | null> {
  if (!FORMA_DE_LA_CLAVE_DEL_ALTA.test(clave)) return null;
  // Directo a la base: la huella tiene lectura cerrada para toda API, y acá se filtra por ella.
  const fila = await req.payload.db.findOne<Alta>({ collection: "altas", where: { huellaDeLaClave: { equals: huellaDeLaClave(clave, req.payload.secret) } }, req });
  return fila !== null && fila !== undefined && esVigente(fila, ahora) ? fila : null;
}

/** Lo que da `conElAlta`: lo que devolvió `fn`; que la clave no vale (por la razón que sea); o que la clave pasó su límite por minuto. */
export type ResultadoConElAlta<T> = { estado: "vigente"; valor: T } | { estado: "noVale" } | { estado: "demasiadas"; reiniciaEn: number };

/**
 * Corre `fn` con el alta de esa clave, **dentro de su candado** (`conCandado(payload, alta.referencia, ...)`, D49): lo usan las cuatro
 * rutas de la clave. Busca el alta sin candado, y si no es vigente responde `noVale` sin tomar ninguno; si lo es, cuenta el pedido en el
 * límite de `ruta` (por minuto y por clave, solo de las claves que existen: una que no existe no crea ningún contador), toma el candado
 * y **vuelve a leer y a mirar la vigencia adentro**, así una limpieza o un «Enlace nuevo» que llegaron mientras esperaba lo deciden por
 * ella. `fn` corre en una transacción propia, como el sistema: solo lee y escribe el alta, su cliente y su sitio, y nunca llama a un
 * servicio del 5 que abra su transacción o llame al proveedor (D64). Si falla, se deshace todo lo que escribió.
 */
export async function conElAlta<T>(
  payload: Payload,
  clave: string,
  ahora: Date,
  fn: (req: PayloadRequest, alta: Alta) => Promise<T>,
  ruta?: RutaConLimitePorClave,
): Promise<ResultadoConElAlta<T>> {
  const previa = await altaPorClave(await createLocalReq({}, payload), clave, ahora);
  if (previa === null) return { estado: "noVale" };

  if (ruta !== undefined) {
    const { clave: claveDelLimite, tope, ventanaMs } = limiteDeLaClave(ruta, previa.huellaDeLaClave ?? String(previa.id));
    const limite = consultarRateLimit(claveDelLimite, ahora.getTime(), { tope, ventanaMs });
    if (!limite.permitido) return { estado: "demasiadas", reiniciaEn: limite.reiniciaEn };
  }

  return conCandado(payload, previa.referencia, async (req): Promise<ResultadoConElAlta<T>> => {
    const adentro = await altaPorClave(req, clave, ahora);
    if (adentro === null) return { estado: "noVale" };
    return { estado: "vigente", valor: await fn(req, adentro) };
  });
}

/** Cuenta como volver a abrir una vista previa (D46, D60): la persona, más de 10 minutos después de crearla, la primera vez, y solo si vence. */
export function puedeReabrirse(alta: Alta, ahora: Date): boolean {
  if (alta.origen !== "sola" || alta.venceEl === null || alta.venceEl === undefined) return false;
  if (alta.reabiertaEn !== null && alta.reabiertaEn !== undefined) return false;
  return ahora.getTime() - new Date(alta.createdAt).getTime() > MINUTOS_PARA_CONTAR_COMO_REABIERTA * MS_DE_UN_MINUTO;
}

/**
 * Reserva una prueba de trabajo nueva para reabrir (D60) y devuelve su huella, o `null` si no vale. La firma, la ventana de tiempo y los
 * bits los juzga `verificarSolucion`; que sea nueva, que el desafío no figure ya como el que gastó un alta o una consulta al crearse
 * (`huellaDelDesafio`) y que ningún otro pedido la tenga reservada ni la haya gastado (`pruebasGastadas.ts`, que crear y consultar también
 * reservan, así dos pedidos a la vez con la misma prueba no la aceptan los dos). Quien la recibe la confirma al terminar o la suelta si
 * falla. Nunca lanza por una prueba que no vale.
 */
async function reservarLaPruebaDeReapertura(req: PayloadRequest, prueba: PruebaDeTrabajo, ahora: Date): Promise<string | null> {
  const verificada = verificarSolucion(prueba.desafio, prueba.solucion, req.payload.secret, ahora);
  if (!verificada.ok) return null;
  const yaGastada = await req.payload.db.count({ collection: "altas", where: { huellaDelDesafio: { equals: verificada.huella } }, req });
  if (yaGastada.totalDocs > 0) return null;
  return reservarLaPrueba(verificada.huella, ahora) ? verificada.huella : null;
}

/**
 * Anota que alguien volvió a abrir la vista previa y la pasa a `diasDeLaVistaPrevia` **desde su creación** (D46), sin acortar un plazo
 * más largo que ya tuviera (pagar lo extiende). Devuelve el alta con lo que quedó.
 */
export async function reabrir(req: PayloadRequest, alta: Alta, ahora: Date): Promise<Alta> {
  const { diasDeLaVistaPrevia } = await parametrosDeAltas(req);
  const hasta = new Date(alta.createdAt).getTime() + diasDeLaVistaPrevia * MS_DE_UN_DIA;
  const venceEl = new Date(Math.max(hasta, new Date(alta.venceEl as string).getTime())).toISOString();
  const reabiertaEn = ahora.toISOString();
  await req.payload.update({ collection: "altas", id: alta.id, data: { reabiertaEn, venceEl }, depth: 0, overrideAccess: true, req });
  return { ...alta, reabiertaEn, venceEl };
}

async function leerElSitio(req: PayloadRequest, alta: Alta): Promise<{ id: number; paleta: string; molde: Sitio["molde"] }> {
  const id = idDeRelacion(alta.sitio);
  if (id === undefined) throw new Error("El alta no tiene sitio.");
  const sitio = await req.payload.findByID({ collection: "sitios", id, draft: true, depth: 0, overrideAccess: true, req });
  // El sitio de un alta es del cliente del alta: lo escribió `crearAlta` y nada más lo cambia.
  if (idDeRelacion(sitio.clienta) !== idDeRelacion(alta.clienta)) throw new Error("El sitio del alta no es del cliente del alta.");
  return { id, paleta: sitio.paleta, molde: sitio.molde };
}

/**
 * El resumen de un alta vigente (diseño, sección 9): lo que la pantalla del enlace necesita y nada más. Corre dentro de `conElAlta`.
 * Con una `prueba` de trabajo nueva, pasados 10 minutos desde la creación, anota `reabiertaEn` y pasa `venceEl` a
 * `diasDeLaVistaPrevia` desde la creación (D46, D60); sin una que valga, el resumen no cambia nada. La dirección de la vista lleva un
 * token del alta de 30 minutos y nunca la clave del enlace. El correo se devuelve solo en el alta de Axs, que lo cargó: en la que armó la
 * persona ya lo escribió ella.
 */
export async function resumenDelAlta(req: PayloadRequest, alta: Alta, ahora: Date, prueba?: PruebaDeTrabajo): Promise<ResumenDelAlta> {
  const reservada = prueba !== undefined && puedeReabrirse(alta, ahora) ? await reservarLaPruebaDeReapertura(req, prueba, ahora) : null;
  try {
    const vigente = reservada === null ? alta : await reabrir(req, alta, ahora);
    const sitio = await leerElSitio(req, vigente);
    const idDeLaClienta = idDeRelacion(vigente.clienta) as number;
    const clienta = await req.payload.findByID({ collection: "clientas", id: idDeLaClienta, depth: 0, overrideAccess: true, req });
    const rubro = vigente.rubro;
    if (rubro === null || rubro === undefined || vigente.huellaDeLaClave === null || vigente.huellaDeLaClave === undefined) throw new Error("El alta no tiene rubro o clave.");

    const base = baseDeLaVistaPrevia(clienta, sitio.molde);
    const token = firmarTokenDelAlta({ alta: vigente.id, sitio: sitio.id, clave: claveDelToken(vigente.huellaDeLaClave) }, req.payload.secret, ahora);
    const resumen: ResumenDelAlta = {
      referencia: vigente.referencia,
      estado: vigente.estado as "vistaPrevia" | "pagando",
      origen: vigente.origen,
      rubro,
      nombre: vigente.nombre ?? "",
      marca: vigente.marca ?? "",
      paleta: sitio.paleta as PaletaDelAlta,
      direccionDelSitio: urlDelSitioDeLaClienta(clienta, sitio.molde),
      direccionDeLaVista: base === null ? null : `${base}/vista-previa/alta?token=${token}`,
      venceEl: vigente.venceEl ?? null,
      correo: vigente.origen === "axs" ? (vigente.correo ?? null) : null,
      // Solo acá, que lleva la clave: la ruta de la vuelta (`estado`), que es pública por su referencia, no dice nada de esto.
      motivoDelRechazo: vigente.estado === "pagando" ? await motivoDelRechazoVigente(req, idDeLaClienta) : null,
      // La pantalla, si es verdadero, resuelve una prueba de trabajo en segundo plano y pide el resumen con ella: una persona que vuelve a
      // mirar tiene su semana (D46, D60) sin tocar nada. Falso con una vista previa nueva, ya reabierta, de Axs o sin plazo.
      reabrible: puedeReabrirse(vigente, ahora),
    };
    // Reabrió: la prueba queda gastada para crear, consultar o reabrir otra.
    if (reservada !== null) confirmarLaPrueba(reservada, ahora);
    return resumen;
  } catch (error) {
    // Falló antes de terminar (la transacción se deshace): la prueba no se usó.
    if (reservada !== null) soltarLaPrueba(reservada, ahora);
    throw error;
  }
}

/**
 * Cambia la paleta del borrador (diseño, sección 5) por una de las que ofrece el molde de su sitio: lo que no es de este molde (también
 * un valor que no es de ninguno) no cambia nada ni cuenta como reabrir. Cambiarla pasados 10 minutos desde la creación cuenta como
 * volver a abrir la vista previa, sin prueba de trabajo (D60). Corre dentro de `conElAlta`.
 */
export async function cambiarPaleta(req: PayloadRequest, alta: Alta, paleta: string, ahora: Date): Promise<{ ok: true; paleta: PaletaDelAlta } | { ok: false }> {
  const delMolde: readonly string[] = alta.rubro === null || alta.rubro === undefined ? [] : PALETAS_DEL_ALTA[alta.rubro];
  if (!delMolde.includes(paleta)) return { ok: false };
  const sitio = await leerElSitio(req, alta);
  if (sitio.paleta !== paleta) {
    await req.payload.update({ collection: "sitios", id: sitio.id, data: { paleta } as never, draft: true, depth: 0, overrideAccess: true, req });
  }
  if (puedeReabrirse(alta, ahora)) await reabrir(req, alta, ahora);
  return { ok: true, paleta: paleta as PaletaDelAlta };
}

/**
 * El borrador del alta para la aplicación genérica (diseño, sección 8), o `null` por cualquier razón: el token ya está firmado y vigente
 * (lo leyó quien llama con `leerTokenDelAlta`), y acá se decide todo lo demás cada vez. El alta es vigente, el sitio es el que dice el
 * token y es del cliente del alta, la clave del token es la de la huella de hoy (después de «Enlace nuevo» deja de valer) y el cliente
 * tiene el `slug` del host que lo pide. Solo lee: no toma el candado del alta.
 */
export async function leerLaVistaDelAlta(payload: Payload, datos: DatosDelTokenDelAlta, slug: string, ahora: Date): Promise<ContenidoDeSitio | null> {
  const req = await createLocalReq({}, payload);
  const alta = await payload.db.findOne<Alta>({ collection: "altas", where: { id: { equals: datos.alta } }, req });
  if (alta === null || alta === undefined || !esVigente(alta, ahora)) return null;
  if (idDeRelacion(alta.sitio) !== datos.sitio) return null;
  if (alta.huellaDeLaClave === null || alta.huellaDeLaClave === undefined || claveDelToken(alta.huellaDeLaClave) !== datos.clave) return null;

  const idDeLaClienta = idDeRelacion(alta.clienta);
  const clienta = idDeLaClienta === undefined ? null : await payload.findByID({ collection: "clientas", id: idDeLaClienta, depth: 0, overrideAccess: true, disableErrors: true, req });
  if (!clienta || clienta.slug !== slug) return null;

  // El sitio tiene que ser también del cliente del alta: `leerVistaPreviaDelAlta` lo comprueba al leerlo.
  return leerVistaPreviaDelAlta(payload, datos.sitio, clienta.id, ahora);
}
