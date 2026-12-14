import { describe, expect, it } from "vitest";
import { MAXIMO_DE_PERSONAS_INICIAL } from "@/collections/Clientas";
import type { Clienta } from "@/payload-types";
import { CATALOGO } from "@/permisos/catalogo";
import type { ClavePermiso } from "@/permisos/catalogo";
import { completarPermisos } from "@/permisos/motor";
import type { TipoDePersona } from "@/permisos/tipos";
import { crearClienta, crearPerfil, crearPersona, obtenerPayloadDeTest } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * Un par de tests por cada permiso del catálogo (DP14): sin el permiso la acción se rechaza, con
 * el permiso se permite. "Sin el permiso" es un perfil con todas las claves del tipo salvo esa y
 * las que la requieren; "con el permiso", un perfil con solo esa clave. Un permiso nuevo sin su
 * caso, y fuera de `PENDIENTES`, hace fallar la suite.
 */

interface CasoDePermiso {
  tipo: TipoDePersona; // axs con alcance todas; clienta con alcance asignadas
  usaSitio?: true; // la clienta del caso es la del sitio (Sabrina)
  /** Intenta la acción sobre datos propios del caso. true: se hizo; false: se rechazó. Lanza si la respuesta y el efecto no coinciden. */
  intentar(persona: UsuarioDeTest, clienta: Clienta): Promise<boolean>;
}

/** Lanza si la respuesta no es ni el éxito esperado con su efecto ni un rechazo sin efecto. */
function resultadoDe(accion: string, estado: number, exito: number, seHizo: boolean): boolean {
  if (estado === exito && seHizo) return true;
  if (estado === 403 && !seHizo) return false;
  throw new Error(`${accion} respondió ${estado} y ${seHizo ? "sí" : "no"} tuvo efecto`);
}

async function clientaGuardada(id: number): Promise<Clienta | undefined> {
  const payload = await obtenerPayloadDeTest();
  const { docs } = await payload.find({
    collection: "clientas",
    where: { id: { equals: id } },
    overrideAccess: true,
  });
  return docs[0];
}

const CASOS: Partial<Record<ClavePermiso, CasoDePermiso>> = {
  "clientas.ver": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const respuesta = await pedir("GET", "/api/clientas", { como: persona });
      const ids =
        respuesta.status === 200 ? ((await respuesta.json()) as { docs: Clienta[] }).docs.map((doc) => doc.id) : [];
      return resultadoDe("GET /api/clientas", respuesta.status, 200, ids.includes(clienta.id));
    },
  },
  "clientas.crear": {
    tipo: "axs",
    async intentar(persona, clienta) {
      const slug = `${clienta.slug}-nueva`;
      const respuesta = await pedir("POST", "/api/clientas", {
        como: persona,
        json: { nombre: "Clienta nueva", slug, maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL },
      });
      const payload = await obtenerPayloadDeTest();
      const { totalDocs } = await payload.count({
        collection: "clientas",
        where: { slug: { equals: slug } },
        overrideAccess: true,
      });
      return resultadoDe("POST /api/clientas", respuesta.status, 201, totalDocs === 1);
    },
  },
  "clientas.editar": {
    tipo: "axs",
    async intentar(persona, clienta) {
      const nombre = `${clienta.nombre} editada`;
      const respuesta = await pedir("PATCH", `/api/clientas/${clienta.id}`, { como: persona, json: { nombre } });
      const guardada = await clientaGuardada(clienta.id);
      return resultadoDe("PATCH /api/clientas/:id", respuesta.status, 200, guardada?.nombre === nombre);
    },
  },
  "clientas.borrar": {
    tipo: "axs",
    async intentar(persona, clienta) {
      const respuesta = await pedir("DELETE", `/api/clientas/${clienta.id}`, { como: persona });
      const guardada = await clientaGuardada(clienta.id);
      return resultadoDe("DELETE /api/clientas/:id", respuesta.status, 200, guardada === undefined);
    },
  },
};

/** Claves que todavía no tienen su caso: las suman las tareas que pasan cada colección al motor. */
const PENDIENTES: ClavePermiso[] = [
  "personas.ver",
  "personas.crear",
  "personas.editar",
  "personas.borrar",
  "personas.asignarPerfiles",
  "perfiles.ver",
  "perfiles.crear",
  "perfiles.editar",
  "perfiles.borrar",
  "fotos.ver",
  "fotos.subir",
  "fotos.editar",
  "fotos.borrar",
  "videos.ver",
  "videos.subir",
  "videos.editar",
  "videos.borrar",
  "sitio.ver",
  "sitio.editar",
  "registro.ver",
];

/** Las claves que puede tener un perfil de ese tipo, sin `permiso` ni las que lo requieren. */
function todasSalvo(permiso: ClavePermiso, tipo: TipoDePersona): ClavePermiso[] {
  const delTipo = tipo === "axs" ? CATALOGO.claves() : CATALOGO.delNivel("clienta");
  return delTipo.filter((clave) => !completarPermisos([clave]).includes(permiso)) as ClavePermiso[];
}

async function clientaDelCaso(caso: CasoDePermiso): Promise<Clienta> {
  if (!caso.usaSitio) return crearClienta();
  const payload = await obtenerPayloadDeTest();
  const { docs } = await payload.find({
    collection: "clientas",
    where: { slug: { equals: "sabrina" } },
    limit: 1,
    overrideAccess: true,
  });
  if (!docs[0]) throw new Error("El caso usa la clienta del sitio y no hay carga inicial: falta correrla en beforeAll");
  return docs[0];
}

async function personaDelCaso(caso: CasoDePermiso, clienta: Clienta, permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  const perfil = await crearPerfil({ tipo: caso.tipo, permisos });
  return caso.tipo === "axs"
    ? crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] })
    : crearPersona({ tipo: "clienta", alcance: "asignadas", clientas: [clienta], perfiles: [perfil] });
}

describe("permisos por clave", () => {
  it("cada permiso del catálogo tiene su par de tests o está pendiente", () => {
    const conCaso = Object.keys(CASOS);
    expect(conCaso.filter((clave) => PENDIENTES.includes(clave as ClavePermiso))).toEqual([]);
    expect([...conCaso, ...PENDIENTES].sort()).toEqual(CATALOGO.claves().sort());
  });

  for (const [clave, caso] of Object.entries(CASOS) as Array<[ClavePermiso, CasoDePermiso]>) {
    it(`${clave}: sin el permiso se rechaza`, async () => {
      const clienta = await clientaDelCaso(caso);
      const persona = await personaDelCaso(caso, clienta, todasSalvo(clave, caso.tipo));
      expect(await caso.intentar(persona, clienta)).toBe(false);
    });

    it(`${clave}: con el permiso se permite`, async () => {
      const clienta = await clientaDelCaso(caso);
      const persona = await personaDelCaso(caso, clienta, [clave]);
      expect(await caso.intentar(persona, clienta)).toBe(true);
    });
  }
});
