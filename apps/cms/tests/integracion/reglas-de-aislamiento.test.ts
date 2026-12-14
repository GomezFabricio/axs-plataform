import type { Access, PayloadRequest } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import config from "@payload-config";
import { crearClienta, crearDuena, obtenerPayloadDeTest } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";

/**
 * Candado de la fábrica de reglas: el aislamiento entre clientas es opt-in en cada regla. Un
 * permiso de nivel clienta pasado a `regla` sin `campoClienta` dejaría a una persona de una
 * clienta ver y tocar las filas de todas. Las reglas son funciones, así que no se pueden leer: se
 * llaman, como una persona que trabaja para una sola clienta y tiene todos los permisos de su
 * nivel, y se comprueba que lo que devuelven nunca es `true` y, si es un filtro, que nombra a su
 * clienta.
 *
 * Cada colección registrada tiene que estar en una de las dos listas. Una colección nueva sin
 * clasificar hace fallar la suite; la tarea que pasa una colección al motor la mueve de
 * `PENDIENTES` a `CON_DATOS_DE_CLIENTA` sumando una línea, sin tocar el resto.
 */

/** Colecciones que guardan datos de una clienta: leer, editar y borrar se filtran por clienta. */
const CON_DATOS_DE_CLIENTA = ["clientas", "medios", "videos"];

/**
 * Colecciones que todavía no pasan por el motor. Su tarea las mueve a `CON_DATOS_DE_CLIENTA`, o las
 * deja acá con la razón por la que no guardan datos de una clienta.
 */
const PENDIENTES = ["usuarios", "perfiles", "cambios-de-acceso"];

const ACCIONES = ["read", "update", "delete"] as const;

/** ¿Hay en el filtro una condición `in` con exactamente estas clientas? */
function filtraPor(donde: unknown, ids: number[]): boolean {
  if (Array.isArray(donde)) return donde.some((parte) => filtraPor(parte, ids));
  if (typeof donde !== "object" || donde === null) return false;
  return Object.entries(donde).some(([clave, valor]) => {
    if (clave === "in" && Array.isArray(valor)) {
      return valor.length === ids.length && ids.every((id) => valor.includes(id));
    }
    return filtraPor(valor, ids);
  });
}

describe("reglas de aislamiento de las colecciones", () => {
  let colecciones: Array<{ slug: string; access: Record<string, Access | undefined> }>;
  let persona: UsuarioDeTest;
  let idDeSuClienta: number;
  let req: PayloadRequest;

  beforeAll(async () => {
    const sanitizada = await config;
    colecciones = sanitizada.collections
      .filter((coleccion) => !coleccion.slug.startsWith("payload-"))
      .map((coleccion) => ({ slug: coleccion.slug, access: coleccion.access as Record<string, Access | undefined> }));
    const clienta = await crearClienta();
    idDeSuClienta = clienta.id;
    persona = await crearDuena(clienta);
    req = {
      user: { ...persona, collection: "usuarios" },
      payload: await obtenerPayloadDeTest(),
    } as unknown as PayloadRequest;
  });

  it("cada colección registrada está clasificada", () => {
    const registradas = colecciones.map((coleccion) => coleccion.slug).sort();
    expect([...CON_DATOS_DE_CLIENTA, ...PENDIENTES].sort()).toEqual(registradas);
  });

  it("la persona de prueba trabaja para una sola clienta y no administra todas", () => {
    expect(persona.alcance).toBe("asignadas");
    expect(persona.tipo).toBe("clienta");
  });

  for (const slug of CON_DATOS_DE_CLIENTA) {
    for (const accion of ACCIONES) {
      it(`${slug}: ${accion} nunca da todo a quien trabaja para una sola clienta`, async () => {
        const acceso = colecciones.find((coleccion) => coleccion.slug === slug)?.access[accion];
        if (!acceso) throw new Error(`${slug} no tiene regla de ${accion}`);

        const resultado = await acceso({ req } as Parameters<Access>[0]);

        expect(resultado).not.toBe(true);
        if (typeof resultado === "object") expect(filtraPor(resultado, [idDeSuClienta])).toBe(true);
      });
    }
  }
});
