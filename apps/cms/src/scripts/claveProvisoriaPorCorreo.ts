import { createLocalReq } from "payload";
import type { Payload } from "payload";
import { aplicarClaveProvisoria } from "../claves/claveProvisoria";
import type { Usuario } from "../payload-types";
import { ACTOR_DE_SISTEMA } from "../permisos/actorDeSistema";

/**
 * Lo que hace `permisos:clave-provisoria` (diseño del panel por espacios, sección 6): le pone una
 * contraseña provisoria a la persona de ese correo, igual que restablecer desde el panel
 * (`aplicarClaveProvisoria`: la marca, el vencimiento, la huella, el desbloqueo, el cierre de todas sus
 * sesiones y la entrada del registro), y la devuelve. No mira quién puede: es para el dueño que olvida
 * la suya, al que nadie puede más que él y por eso nadie restablece desde el panel. Lo corre quien
 * tiene acceso al servidor; no lo importa ningún archivo de `src/app` ni `payload.config.ts`.
 *
 * El correo se busca como lo guarda Payload (en minúsculas y sin espacios alrededor,
 * auth/baseFields/email.js en 3.93.0). Sin persona con ese correo devuelve `null` sin cambiar nada.
 * Opera como el actor de sistema, con una petición propia (`createLocalReq`): el registro anota
 * `porSistema`, sin autor.
 */
export async function claveProvisoriaPorCorreo(
  payload: Payload,
  correo: string,
): Promise<{ clave: string; vence: Date; horas: number } | null> {
  const { docs } = await payload.find({
    collection: "usuarios",
    where: { email: { equals: correo.trim().toLowerCase() } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  const persona = docs[0];
  if (!persona) return null;
  // La misma referencia del actor con el tipo de una persona: `createLocalReq` la deja tal cual porque
  // lleva `collection` (actorDeSistema.ts), y así el registro y los hooks la reconocen.
  const delSistema = await createLocalReq({ user: ACTOR_DE_SISTEMA as unknown as Usuario }, payload);
  return aplicarClaveProvisoria(delSistema, persona.id);
}
