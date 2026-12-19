import type { Payload, Where } from "payload";
import type { Perfil } from "../payload-types";
import { ACTOR_DE_SISTEMA } from "../permisos/actorDeSistema";
import type { ClavePermiso } from "../permisos/catalogo";
import { CLAVE_DUENA_CLIENTA, CLAVE_DUENO_AXS } from "../permisos/perfilesDuenos";
import { idsDeRelaciones } from "../permisos/persona";
import type { TipoDePersona } from "../permisos/tipos";

/**
 * `permisos:adoptar` (DP18, diseño sección 9): cómo una base que maneja `push` (que nunca corre la
 * migración de datos) adopta el modelo de perfiles después de la contracción, y la herramienta para
 * cuando alguien se queda afuera (también si se perdieron los últimos dueños, regla 4). Lo corre
 * `src/scripts/adoptar.ts` con `payload run`; no tiene ruta HTTP.
 *
 * Opera con la API local como el actor de sistema (`overrideAccess: true`, `user: ACTOR_DE_SISTEMA` y
 * ninguna petición compartida): las reglas de `usuarios` rechazan un cambio sin persona y sin actor de
 * sistema, y solo él escribe perfiles protegidos, su `clave` y su `tipo` y cambia el tipo de una
 * persona. Las reglas del dato valen también para él (`validarCombinacion`): por eso a quien hace dueño
 * de Axs le deja solo perfiles de tipo `axs`. Cada cambio es una operación propia, una después de la
 * otra (dos operaciones a la vez con la misma petición se pisan lo pendiente). Los hooks de las
 * colecciones anotan cada cambio en el registro como del sistema (`porSistema`). No hay una transacción
 * que abarque todo: si algo falla a mitad de camino, lo hecho queda, y volver a correrlo completa lo
 * que falta (correrlo dos veces deja lo mismo).
 *
 * Es el único archivo de `src`, fuera de las migraciones, que escribe los nombres de los perfiles
 * iniciales: los mismos valores que inserta `20261213_235307_datos_de_perfiles`.
 */

export interface ResultadoDeAdopcion {
  /** Los nombres de los perfiles que creó. */
  perfilesCreados: string[];
  /** El correo de la persona a la que le dio el perfil dueño de Axs. */
  dueno: string;
  /** Los correos de las personas que quedan sin ningún perfil, ordenados. */
  sinPerfiles: string[];
}

interface PerfilInicial {
  nombre: string;
  descripcion: string;
  tipo: TipoDePersona;
  clave: string | null;
  permisos: ClavePermiso[];
}

/** Los dos perfiles dueños: protegidos, sin permisos guardados (tienen todos los de su tipo). */
const PERFILES_DUENOS: readonly PerfilInicial[] = [
  {
    nombre: "Dueño de Axs",
    descripcion: "Todos los permisos de Axs. No se edita ni se borra.",
    tipo: "axs",
    clave: CLAVE_DUENO_AXS,
    permisos: [],
  },
  {
    nombre: "Titular",
    descripcion: "Todos los permisos de un cliente. No se edita ni se borra.",
    tipo: "clienta",
    clave: CLAVE_DUENA_CLIENTA,
    permisos: [],
  },
];

/** Editora: se crea solo si no hay ningún perfil sin proteger. */
const EDITORA: PerfilInicial = {
  nombre: "Editora",
  descripcion: "Edita el contenido del sitio, las fotos y los videos.",
  tipo: "clienta",
  clave: null,
  permisos: [
    "clientas.ver",
    "fotos.borrar",
    "fotos.editar",
    "fotos.subir",
    "fotos.ver",
    "productos.editar",
    "productos.ver",
    "sitio.editar",
    "sitio.publicar",
    "sitio.ver",
    "videos.borrar",
    "videos.editar",
    "videos.subir",
    "videos.ver",
  ],
};

/** Cómo opera cada llamada: el actor de sistema, sin reglas de acceso y sin una petición compartida. */
const COMO_SISTEMA = { overrideAccess: true, user: ACTOR_DE_SISTEMA } as const;

async function buscarPerfil(payload: Payload, where: Where): Promise<Perfil | undefined> {
  const { docs } = await payload.find({ collection: "perfiles", where, limit: 1, depth: 0, ...COMO_SISTEMA });
  return docs[0];
}

/** El perfil dueño de esa clave, buscado por la clave y el tipo juntos, como lo reconoce el motor. */
function perfilDueno(payload: Payload, dueno: PerfilInicial): Promise<Perfil | undefined> {
  return buscarPerfil(payload, { and: [{ clave: { equals: dueno.clave } }, { tipo: { equals: dueno.tipo } }] });
}

/**
 * Deja libres la clave y el nombre que necesita el perfil que se va a crear (los dos tienen índice
 * único). Un perfil que tiene la clave con otro tipo no es dueño para el motor y no da nada como tal:
 * pierde la clave. Uno que tiene el nombre pasa a llamarse "<nombre> (anterior <id>)". Lo demás (su
 * tipo, sus permisos, si está protegido y quién lo tiene) no cambia. Cada cambio queda en el registro.
 */
async function apartarLoQueOcupa(payload: Payload, perfil: PerfilInicial): Promise<void> {
  if (perfil.clave !== null) {
    const conLaClave = await buscarPerfil(payload, { clave: { equals: perfil.clave } });
    if (conLaClave) {
      payload.logger.warn(
        `El perfil «${conLaClave.nombre}» (id ${conLaClave.id}) tenía la clave ${perfil.clave} con el tipo ${conLaClave.tipo}: se le quitó la clave.`,
      );
      await payload.update({ collection: "perfiles", id: conLaClave.id, data: { clave: null }, depth: 0, ...COMO_SISTEMA });
    }
  }
  const conElNombre = await buscarPerfil(payload, { nombre: { equals: perfil.nombre } });
  if (conElNombre) {
    const nombre = `${perfil.nombre} (anterior ${conElNombre.id})`;
    payload.logger.warn(`El perfil «${conElNombre.nombre}» (id ${conElNombre.id}) pasa a llamarse «${nombre}».`);
    await payload.update({ collection: "perfiles", id: conElNombre.id, data: { nombre }, depth: 0, ...COMO_SISTEMA });
  }
}

async function crearPerfil(payload: Payload, perfil: PerfilInicial, protegido: boolean): Promise<Perfil> {
  await apartarLoQueOcupa(payload, perfil);
  return payload.create({
    collection: "perfiles",
    data: {
      nombre: perfil.nombre,
      descripcion: perfil.descripcion,
      tipo: perfil.tipo,
      protegido,
      clave: perfil.clave,
      permisos: perfil.permisos,
    },
    depth: 0,
    ...COMO_SISTEMA,
  });
}

/** Si hay algún perfil sin proteger (`protegido` en falso o sin valor). */
async function hayPerfilesSinProteger(payload: Payload): Promise<boolean> {
  const { totalDocs } = await payload.count({
    collection: "perfiles",
    where: { or: [{ protegido: { equals: false } }, { protegido: { exists: false } }] },
    ...COMO_SISTEMA,
  });
  return totalDocs > 0;
}

/**
 * Los nombres de las clientas de las que esta persona es la única Dueña (regla 4): una persona de tipo
 * clienta con el perfil dueña, y ninguna otra persona de tipo clienta con ese perfil y esa clienta.
 * Al pasarla a Axs, esas clientas quedan sin Dueña.
 */
async function clientasQueQuedanSinDuena(
  payload: Payload,
  persona: { id: number; tipo: string; perfiles?: unknown; clientas?: unknown },
  duena: Perfil,
): Promise<string[]> {
  if (persona.tipo !== "clienta" || !idsDeRelaciones(persona.perfiles).includes(duena.id)) return [];
  const nombres: string[] = [];
  for (const id of idsDeRelaciones(persona.clientas)) {
    const { totalDocs } = await payload.count({
      collection: "usuarios",
      where: {
        and: [
          { id: { not_equals: persona.id } },
          { tipo: { equals: "clienta" } },
          { perfiles: { in: [duena.id] } },
          { clientas: { in: [id] } },
        ],
      },
      ...COMO_SISTEMA,
    });
    if (totalDocs > 0) continue;
    const clienta = await payload.findByID({ collection: "clientas", id, depth: 0, ...COMO_SISTEMA });
    nombres.push(clienta.nombre);
  }
  return nombres;
}

export async function adoptarPermisos(payload: Payload, correo: string): Promise<ResultadoDeAdopcion> {
  // La persona se busca primero: un correo que no existe no cambia nada. Payload guarda el correo en
  // minúsculas y lo busca así al iniciar sesión.
  const { docs: encontradas } = await payload.find({
    collection: "usuarios",
    where: { email: { equals: correo.trim().toLowerCase() } },
    limit: 1,
    depth: 0,
    ...COMO_SISTEMA,
  });
  const persona = encontradas[0];
  if (!persona) throw new Error(`No hay ninguna persona con el correo ${correo}.`);

  // (1) Los dos perfiles dueños, siempre.
  const perfilesCreados: string[] = [];
  let duenoDeAxs: Perfil | undefined;
  let duenaDeClienta: Perfil | undefined;
  for (const dueno of PERFILES_DUENOS) {
    let guardado = await perfilDueno(payload, dueno);
    if (!guardado) {
      guardado = await crearPerfil(payload, dueno, true);
      perfilesCreados.push(dueno.nombre);
    }
    if (dueno.clave === CLAVE_DUENO_AXS) duenoDeAxs = guardado;
    if (dueno.clave === CLAVE_DUENA_CLIENTA) duenaDeClienta = guardado;
  }
  if (!duenoDeAxs) throw new Error("No se pudo asegurar el perfil dueño de Axs.");

  // (2) Editora, solo si no hay ningún perfil sin proteger.
  if (!(await hayPerfilesSinProteger(payload))) {
    await crearPerfil(payload, EDITORA, false);
    perfilesCreados.push(EDITORA.nombre);
  }

  // (3) La persona queda de Axs, con alcance todas, sus perfiles de tipo axs (de menor a mayor id) y el
  // dueño de Axs al final (los de tipo clienta no caben en una persona de Axs), y sus clientas como
  // estaban. El tipo lo cambia solo el actor de sistema (DP7). Si ya está así, no se toca: correrlo dos
  // veces deja lo mismo.
  const actuales = idsDeRelaciones(persona.perfiles);
  const deAxs = new Set(
    actuales.length === 0
      ? []
      : (
          await payload.find({
            collection: "perfiles",
            where: { and: [{ id: { in: actuales } }, { tipo: { equals: "axs" } }] },
            depth: 0,
            pagination: false,
            ...COMO_SISTEMA,
          })
        ).docs.map((perfil) => perfil.id),
  );
  const perfiles = [...actuales.filter((id) => deAxs.has(id) && id !== duenoDeAxs.id), duenoDeAxs.id];
  // Se comparan como conjuntos: `actuales` viene ordenado y `perfiles` deja al dueño al final.
  const yaEsDueno =
    persona.tipo === "axs" &&
    persona.alcance === "todas" &&
    [...perfiles].sort((a, b) => a - b).join(",") === actuales.join(",");
  if (!yaEsDueno) {
    const sinDuena = duenaDeClienta ? await clientasQueQuedanSinDuena(payload, persona, duenaDeClienta) : [];
    await payload.update({
      collection: "usuarios",
      id: persona.id,
      data: { tipo: "axs", alcance: "todas", perfiles },
      depth: 0,
      ...COMO_SISTEMA,
    });
    // No se niega (es la manera de volver a entrar), pero lo dice: el actor de sistema está exento de
    // la regla 4, así que una clienta cuya única Dueña era esta persona queda sin ninguna.
    for (const clienta of sinDuena) {
      payload.logger.warn(
        `El cliente ${clienta} queda sin ninguna persona con el perfil «${duenaDeClienta?.nombre}»: ${persona.email} era la única. Hay que asignárselo a otra persona de ese cliente.`,
      );
    }
  }

  // (4) Quiénes quedan sin ningún perfil.
  const { docs: todas } = await payload.find({
    collection: "usuarios",
    depth: 0,
    pagination: false,
    select: { email: true, perfiles: true },
    ...COMO_SISTEMA,
  });
  const sinPerfiles = todas
    .filter((usuario) => idsDeRelaciones(usuario.perfiles).length === 0)
    .map((usuario) => usuario.email)
    .sort();

  return { perfilesCreados, dueno: persona.email, sinPerfiles };
}

function nombresDe(valor: unknown, campo: "nombre"): string[] {
  if (!Array.isArray(valor)) return [];
  return valor.map((relacion) =>
    typeof relacion === "object" && relacion !== null && typeof (relacion as Record<string, unknown>)[campo] === "string"
      ? String((relacion as Record<string, unknown>)[campo])
      : `id ${String(relacion)}`,
  );
}

/**
 * Cómo está ahora la persona de ese correo, en una línea: su correo, tipo, alcance, perfiles y clientas
 * por nombre. `null` si no existe. `permisos:adoptar` la imprime antes y después: un correo mal escrito
 * que da con otra persona se nota en el acto.
 */
export async function describirAcceso(payload: Payload, correo: string): Promise<string | null> {
  const { docs } = await payload.find({
    collection: "usuarios",
    where: { email: { equals: correo.trim().toLowerCase() } },
    limit: 1,
    depth: 1,
    ...COMO_SISTEMA,
  });
  const persona = docs[0];
  if (!persona) return null;
  const perfiles = nombresDe(persona.perfiles, "nombre");
  const clientas = nombresDe(persona.clientas, "nombre");
  return [
    persona.email,
    `tipo ${persona.tipo}`,
    `alcance ${persona.alcance}`,
    `perfiles: ${perfiles.length > 0 ? perfiles.join(", ") : "ninguno"}`,
    `clientes: ${clientas.length > 0 ? clientas.join(", ") : "ninguno"}`,
  ].join(", ");
}
