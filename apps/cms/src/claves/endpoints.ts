import type { Endpoint, PayloadRequest } from "payload";
import { generatePayloadCookie } from "payload/shared";
import { z } from "zod";
import { exigir } from "../permisos/acceso";
import { peticionDelSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "../permisos/errores";
import { puede, puedeAdministrar } from "../permisos/motor";
import { debeCambiarSuClave, personaDe, resolverPersona } from "../permisos/persona";
import type { Persona } from "../permisos/tipos";
import { MENSAJE_CLAVE_CORTA, aplicarClaveProvisoria, claveDemasiadoCorta, coincideConLaHuella } from "./claveProvisoria";
import { MENSAJE_PROVISORIA_VENCIDA, provisoriaVencida } from "./reglasDeClaves";

/**
 * Los endpoints propios de la contraseña provisoria, en `usuarios` (DP5 del plan).
 */

const MENSAJE_NO_SE_PUEDE = "No se puede restablecer la contraseña de esa persona.";

/** El id más grande que puede tener una persona: `usuarios.id` es un `integer` de Postgres. */
const MAXIMO_ID_DE_PERSONA = 2_147_483_647;

/**
 * El id de la ruta, si es un entero que puede ser el de una persona; si no, ninguno. Uno más grande
 * que el de la columna haría fallar la consulta con un 500 en vez del rechazo de siempre.
 */
function idDeLaRuta(valor: unknown): number | undefined {
  if (typeof valor !== "string" || !/^\d+$/.test(valor)) return undefined;
  const id = Number(valor);
  return id <= MAXIMO_ID_DE_PERSONA ? id : undefined;
}

/** La persona guardada con ese id, leída de la base dentro de la petición; sin fila, ninguna. */
async function personaGuardada(req: PayloadRequest, id: number): Promise<Persona | null> {
  const fila = await req.payload.db.findOne<Record<string, unknown> & { id: number }>({
    collection: "usuarios",
    where: { id: { equals: id } },
    req,
  });
  return fila ? personaDe(req, fila) : null;
}

/**
 * Si `actor` puede restablecerle la contraseña a `objetivo`: tiene `personas.editar`, no es ella misma y
 * puede administrarla (regla 7). Es lo que decide el endpoint y lo que usa la ficha de la persona para
 * mostrar el botón «Restablecer»: una sola función, para que el botón no prometa lo que el servidor niega.
 */
export function puedeRestablecer(actor: Persona, objetivo: Persona): boolean {
  return puede(actor, "personas.editar") && objetivo.id !== actor.id && puedeAdministrar(actor, objetivo);
}

/**
 * Si `actor` puede restablecerle la contraseña a la persona de ese id (`puedeRestablecer` con la persona guardada, leída con `req`: dentro de su
 * transacción si la tiene). Sin fila, no. Lo usan «Restablecer» y las acciones del panel de altas que toman una cuenta (D53).
 */
export async function puedeRestablecerALaPersona(req: PayloadRequest, actor: Persona, id: number): Promise<boolean> {
  const objetivo = await personaGuardada(req, id);
  return objetivo !== null && puedeRestablecer(actor, objetivo);
}

/**
 * Si la persona de esta petición puede restablecerle la contraseña a la de ese id: lo que decide el
 * endpoint, para quien dibuja el botón «Restablecer». Devuelve solo el sí o el no: la persona guardada
 * (una lectura de la base sin reglas de acceso) no sale de este módulo.
 */
export async function puedeRestablecerA(req: PayloadRequest, id: number): Promise<boolean> {
  const actor = await resolverPersona(req);
  return actor !== null && (await puedeRestablecerALaPersona(req, actor, id));
}

/**
 * `POST /api/usuarios/:id/clave-provisoria`: le pone a esa persona una contraseña provisoria y la
 * devuelve una sola vez, con `Cache-Control: no-store`, junto con cuándo vence y cuántas horas dura.
 * Lo pide quien tiene `personas.editar` (regla de `exigir`, con su propio mensaje) y puede administrar
 * a esa persona (regla 7; `puedeAdministrar` no mira el permiso de la acción, por eso va con
 * `exigir`). Nunca sobre sí misma: quién es "ella misma" sale de la sesión y del id de la ruta, no del
 * dato. Un id que no es un número, uno que no existe, uno fuera del alcance, uno que puede más y el
 * propio reciben el mismo 403 (DP6): la respuesta no dice si la persona existe.
 */
export const restablecerClave: Endpoint = {
  path: "/:id/clave-provisoria",
  method: "post",
  handler: async (req) => {
    const actor = await exigir(req, "personas.editar");
    const id = idDeLaRuta(req.routeParams?.["id"]);
    const objetivo = id === undefined ? null : await personaGuardada(req, id);
    if (!objetivo || !puedeRestablecer(actor, objetivo)) {
      throw new PermisoDenegado(MENSAJE_NO_SE_PUEDE);
    }
    const { clave, vence, horas } = await aplicarClaveProvisoria(req, objetivo.id);
    return Response.json({ clave, vence: vence.toISOString(), horas }, { headers: { "Cache-Control": "no-store" } });
  },
};

/** El cuerpo de `clave-nueva`: la contraseña elegida, como texto. */
const CUERPO_DE_CLAVE_NUEVA = z.object({ clave: z.string() });

/** El cuerpo JSON de la petición; si no hay o no se puede leer, ninguno. */
async function cuerpoDe(req: PayloadRequest): Promise<unknown> {
  try {
    return await req.json?.();
  } catch {
    return undefined;
  }
}

/**
 * `POST /api/usuarios/clave-nueva`: la persona que entró con una provisoria elige su contraseña
 * nueva ("Guardar y entrar", DP10 y DP11 del plan). Los rechazos van en este orden: sin sesión; sin
 * la marca (la lee `debeCambiarSuClave`, de la base); con la provisoria vencida (`provisoriaVencida`,
 * la misma regla que el ingreso); sin `{ clave }` de texto; con menos de `LARGO_MINIMO_DE_CLAVE`
 * caracteres; igual a la provisoria (por su huella, DP3). Ninguno cambia nada.
 *
 * Si pasa, escribe como sistema (`peticionDelSistema`, así `req.user` sigue siendo ella) la
 * contraseña nueva y borra la marca, el vencimiento y la huella. Como quien escribe no es ella,
 * Payload le cierra todas las sesiones, también la de la provisoria
 * (collections/operations/utilities/update.js:305-309 en 3.93.0). Después entra con la nueva, con una
 * petición propia del ingreso (sin `req`: no hereda la resolución de la persona de esta, que la vio
 * marcada), y responde la sesión nueva en la cookie. No se anota en el registro (DP8).
 */
export const elegirClaveNueva: Endpoint = {
  path: "/clave-nueva",
  method: "post",
  handler: async (req) => {
    if (!req.user) throw new PermisoDenegado("Hace falta iniciar sesión.");
    if (!(await debeCambiarSuClave(req))) throw new PermisoDenegado("No hay una contraseña provisoria que cambiar.");
    const fila = await req.payload.db.findOne<{
      id: number;
      email: string;
      debeCambiarClave?: boolean | null;
      vencimientoDeClaveProvisoria?: string | null;
      huellaDeClaveProvisoria?: string | null;
    }>({
      collection: "usuarios",
      where: { id: { equals: req.user.id } },
      select: { email: true, debeCambiarClave: true, vencimientoDeClaveProvisoria: true, huellaDeClaveProvisoria: true },
      req,
    });
    if (!fila) throw new PermisoDenegado("No hay una contraseña provisoria que cambiar.");
    if (provisoriaVencida(fila, new Date())) throw new PermisoDenegado(MENSAJE_PROVISORIA_VENCIDA);

    const cuerpo = CUERPO_DE_CLAVE_NUEVA.safeParse(await cuerpoDe(req));
    if (!cuerpo.success) throw new ReglaIncumplida("Falta la contraseña nueva.");
    const { clave } = cuerpo.data;
    if (claveDemasiadoCorta(clave)) throw new ReglaIncumplida(MENSAJE_CLAVE_CORTA);
    if (coincideConLaHuella(clave, fila.huellaDeClaveProvisoria, req.payload.secret)) {
      throw new ReglaIncumplida("La contraseña nueva tiene que ser distinta de la provisoria.");
    }

    await req.payload.update({
      collection: "usuarios",
      id: fila.id,
      data: { password: clave, debeCambiarClave: false, vencimientoDeClaveProvisoria: null, huellaDeClaveProvisoria: null },
      depth: 0,
      overrideAccess: true,
      req: peticionDelSistema(req),
    });
    const { token } = await req.payload.login({ collection: "usuarios", data: { email: fila.email, password: clave } });
    if (!token) throw new Error("El ingreso con la contraseña nueva no devolvió una sesión.");
    const cookie = generatePayloadCookie({
      collectionAuthConfig: req.payload.collections.usuarios.config.auth,
      cookiePrefix: req.payload.config.cookiePrefix,
      token,
    });
    return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie } });
  },
};
