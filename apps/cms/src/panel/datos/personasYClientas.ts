import type { PayloadRequest, Where } from "payload";
import type { Clienta, Perfil, Usuario } from "../../payload-types";
import { resolverPersona } from "../../permisos/persona";
import { espacioDeLaPeticion } from "../espacio";
import { whereDelEspacio } from "../filtroDelEspacio";
import { nombreVisible } from "../personas";
import { clientesSinSuscripcion } from "./cobros";

/**
 * Lo que leen las vistas de equipo, personas y clientas: se lee con el acceso de quien mira
 * (`overrideAccess: false`, `req`), así que lo que cada persona ve lo siguen decidiendo las reglas de
 * `usuarios` y de `clientas`. El espacio solo elige de qué clienta se listan las personas.
 */

export interface PersonaDeLaLista {
  id: number;
  /** El nombre, o el correo si la persona no cargó el suyo (`nombreVisible`). */
  nombre: string;
  correo: string;
  /** Los nombres de los perfiles que llegan poblados: los que quien mira puede leer. */
  perfiles: string[];
  /** Los nombres de las clientas que llegan pobladas: las que quien mira puede leer. */
  clientas: string[];
  /** Ve todas las clientas (alcance `todas`): su lista de clientas está vacía y no por eso ve menos. */
  todasLasClientas: boolean;
  /** Es la persona que mira. */
  esVos: boolean;
}

export interface ClientaDeLaLista {
  id: number;
  nombre: string;
  /** Null si no cargó ninguno: el adaptador guarda `""` tal cual. */
  dominio: string | null;
  activa: boolean;
  /**
   * No tiene una suscripción viva (D57): su sitio no sale al público. Solo para quien ve los cobros (`cobros.ver`); para los demás, siempre
   * falso (no se lee `suscripciones`).
   */
  sinSuscripcion: boolean;
}

/** Los nombres de lo que llegó poblado de una relación: lo que no llega (sin acceso) llega como id y se descarta. */
function nombresPoblados<T extends Perfil | Clienta>(relacion: ReadonlyArray<number | T> | null | undefined): string[] {
  return (relacion ?? []).flatMap((item) => (typeof item === "object" ? [item.nombre] : []));
}

function aPersonaDeLaLista(usuario: Usuario, esVos: boolean): PersonaDeLaLista {
  return {
    id: usuario.id,
    nombre: nombreVisible(usuario),
    correo: usuario.email,
    perfiles: nombresPoblados(usuario.perfiles),
    clientas: nombresPoblados(usuario.clientas),
    todasLasClientas: usuario.alcance === "todas",
    esVos,
  };
}

/**
 * Las personas del espacio. En el de una clienta: las de tipo `clienta` que la tienen en su lista (las
 * de Axs asignadas a ella no son de su equipo), con el filtro de `whereDelEspacio`. En el espacio Axs:
 * todas las que quien mira puede ver. Sin persona (sin sesión, con la marca de la provisoria, inactiva)
 * no lista a nadie. Más arriba la propia, después por nombre.
 */
export async function personasDelEspacio(req: PayloadRequest): Promise<PersonaDeLaLista[]> {
  const persona = await resolverPersona(req);
  const espacio = persona ? await espacioDeLaPeticion(req) : null;
  if (!persona || !espacio) return [];

  let donde: Where | undefined;
  if (espacio.tipo === "clienta") {
    const deLaClienta = await whereDelEspacio(req, "clientas");
    // Cambió el espacio entre las dos lecturas: no se lista más de lo que se pidió.
    if (deLaClienta === null) return [];
    donde = { and: [deLaClienta, { tipo: { equals: "clienta" } }] };
  }

  const { docs } = await req.payload.find({
    collection: "usuarios",
    ...(donde ? { where: donde } : {}),
    depth: 1,
    pagination: false,
    overrideAccess: false,
    req,
  });
  return docs
    .map((usuario) => aPersonaDeLaLista(usuario, usuario.id === persona.id))
    .sort((a, b) => Number(b.esVos) - Number(a.esVos) || a.nombre.localeCompare(b.nombre, "es") || a.id - b.id);
}

/**
 * Las clientas que quien mira puede ver, por nombre, cada una con si tiene una suscripción viva (D57, solo para quien ve los cobros). El
 * orden se arma acá, con las reglas del español.
 */
export async function clientasDeLaLista(req: PayloadRequest): Promise<ClientaDeLaLista[]> {
  const [{ docs }, sinSuscripcion] = await Promise.all([
    req.payload.find({
      collection: "clientas",
      // Un cliente que todavía está en alta (su vista previa, sin pagar) no es un cliente de la lista: se ve en «Altas» (D59).
      where: { enAlta: { not_equals: true } },
      select: { nombre: true, dominio: true, estaActiva: true },
      depth: 0,
      pagination: false,
      overrideAccess: false,
      req,
    }),
    clientesSinSuscripcion(req),
  ]);
  const sinUna = new Set(sinSuscripcion.map((clienta) => clienta.id));
  return docs
    .map((clienta): ClientaDeLaLista => {
      const dominio = clienta.dominio?.trim() ?? "";
      return { id: clienta.id, nombre: clienta.nombre, dominio: dominio === "" ? null : dominio, activa: clienta.estaActiva === true, sinSuscripcion: sinUna.has(clienta.id) };
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es") || a.id - b.id);
}
