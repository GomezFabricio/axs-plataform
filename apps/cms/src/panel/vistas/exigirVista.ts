import type { InitPageResult } from "payload";
import { notFound, redirect } from "next/navigation";
import { formatAdminURL } from "payload/shared";
import { puede } from "../../permisos/motor";
import type { ClavePermiso } from "../../permisos/catalogo";
import { debeCambiarSuClave, resolverPersona } from "../../permisos/persona";
import type { Persona } from "../../permisos/tipos";
import { RUTA_DE_CLAVE_NUEVA } from "../rutas";

/**
 * La comprobación de permiso de toda vista propia del panel. Payload no la hace: una vista propia no
 * pasa por `canAccessAdmin` (`@payloadcms/next/dist/views/Root/index.js:125-140`), así que cada vista
 * la pide acá, con el `initPageResult` que recibe. Los rechazos, en este orden:
 *
 * - sin sesión: al ingreso, con `redirect=` a la ruta pedida;
 * - con la marca de la contraseña provisoria: a elegir la nueva (la marca se lee de la base);
 * - sin persona (inactiva o sin perfiles) o sin el permiso: no encontrada. Una vista que ocultaría su
 *   existencia a quien no puede verla responde igual que una ruta que no existe.
 *
 * Con `permiso` en `null` la vista no pide ninguno (por ejemplo, el inicio): alcanza con ser una
 * persona activa. Las vistas leen sus datos con `initPageResult.req` y `overrideAccess: false`; esta
 * función no decide qué datos se ven, solo si la persona entra a la vista.
 *
 * Excepción declarada (L12 del preflight): la vista de la contraseña nueva (`ClaveNueva`) no la usa,
 * porque se redirigiría a sí misma; hace las tres comprobaciones que le tocan, y va en `MinimalTemplate`
 * y no en `DefaultTemplate`, porque la persona marcada todavía no tiene panel.
 */
export async function exigirVista(initPageResult: InitPageResult, permiso: ClavePermiso | null): Promise<Persona> {
  const { req } = initPageResult;
  const { admin: adminRoute } = req.payload.config.routes;
  const { login } = req.payload.config.admin.routes;

  if (!req.user) {
    const ingreso = formatAdminURL({ adminRoute, path: login as `/${string}` });
    redirect(`${ingreso}?redirect=${encodeURIComponent(req.pathname)}`);
  }
  if (await debeCambiarSuClave(req)) {
    redirect(formatAdminURL({ adminRoute, path: RUTA_DE_CLAVE_NUEVA }));
  }
  const persona = await resolverPersona(req);
  if (!persona || (permiso !== null && !puede(persona, permiso))) notFound();
  return persona;
}
