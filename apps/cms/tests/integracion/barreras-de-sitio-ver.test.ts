import type { Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Clienta } from "@/payload-types";
import { resumenDeLaClienta } from "@/panel/datos/inicio";
import { sitioDeLaVistaPrevia } from "@/secciones/vistaPrevia/leerBorrador";
import {
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearSitio,
  obtenerPayloadDeTest,
  peticionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { elegirEspacioDe, pedir } from "../soporte/http";

/**
 * Tres lugares preguntan `sitio.ver` antes de leer el sitio de un cliente: el resumen del inicio, la vista previa con token y
 * el clic en «Vista previa». Detrás de cada pregunta está la regla de lectura de `sitios` (la lectura va con el acceso de la
 * persona), que niega lo mismo: por eso, sin la pregunta, la respuesta no cambia. Lo que sí cambia es que la lectura se hace.
 * Estos tests aíslan la primera barrera (tarea 21, «una barrera, un test»): quien no tiene `sitio.ver` no hace que se lea el
 * sitio. La segunda barrera la prueban `inicio.test.ts`, `vista-previa-acceso.test.ts` y `aislamiento.test.ts`.
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

/** Cuenta las lecturas de `sitios` que hace la API local mientras corre `accion`. */
async function lecturasDeSitiosDurante(accion: () => Promise<unknown>): Promise<number> {
  const find = vi.spyOn(payload, "find");
  await accion();
  const lecturas = find.mock.calls.filter(([opciones]) => (opciones as { collection?: string }).collection === "sitios").length;
  find.mockRestore();
  return lecturas;
}

async function clienteConSitioYPersonas(): Promise<{ clienta: Clienta; sinSitioVer: UsuarioDeTest; conSitioVer: UsuarioDeTest }> {
  const clienta = await crearClienta();
  await crearSitio(clienta);
  const perfil = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
  return {
    clienta,
    sinSitioVer: await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [perfil] }),
    conSitioVer: await crearDuena(clienta),
  };
}

describe("sin sitio.ver no se lee el sitio", () => {
  it("el resumen del inicio", async () => {
    const { clienta, sinSitioVer, conSitioVer } = await clienteConSitioYPersonas();
    await elegirEspacioDe(sinSitioVer, { tipo: "clienta", clienta: clienta.id });
    await elegirEspacioDe(conSitioVer, { tipo: "clienta", clienta: clienta.id });

    let resumen: Awaited<ReturnType<typeof resumenDeLaClienta>> = null;
    const sinPermiso = await lecturasDeSitiosDurante(async () => {
      resumen = await resumenDeLaClienta(await peticionDe(sinSitioVer));
    });
    const conPermiso = await lecturasDeSitiosDurante(async () => resumenDeLaClienta(await peticionDe(conSitioVer)));

    expect(resumen).not.toBeNull();
    expect(resumen!.sitio).toBeNull();
    expect(sinPermiso).toBe(0);
    // Control: con el permiso sí se lee, así que el conteo mira la lectura que importa.
    expect(conPermiso).toBeGreaterThan(0);
  });

  it("la vista previa con token", async () => {
    const { clienta, sinSitioVer, conSitioVer } = await clienteConSitioYPersonas();
    const { docs } = await payload.find({ collection: "sitios", where: { clienta: { equals: clienta.id } }, overrideAccess: true, limit: 1 });
    const sitio = docs[0]!.id;
    const vence = Date.now() + 60_000;

    let acceso: Awaited<ReturnType<typeof sitioDeLaVistaPrevia>> | undefined;
    const sinPermiso = await lecturasDeSitiosDurante(async () => {
      acceso = await sitioDeLaVistaPrevia(payload, clienta.slug, { sitio, persona: sinSitioVer.id, vence }, 0);
    });
    const conPermiso = await lecturasDeSitiosDurante(() => sitioDeLaVistaPrevia(payload, clienta.slug, { sitio, persona: conSitioVer.id, vence }, 0));

    expect(acceso).toBeNull();
    expect(sinPermiso).toBe(0);
    expect(conPermiso).toBeGreaterThan(0);
  });

  it("el clic en «Vista previa»", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "https://vista.prueba.test");
    const { clienta, sinSitioVer, conSitioVer } = await clienteConSitioYPersonas();

    let estado = 0;
    const sinPermiso = await lecturasDeSitiosDurante(async () => {
      estado = (await pedir("GET", `/api/sitios/${clienta.slug}/abrir-vista-previa`, { como: sinSitioVer })).status;
    });
    const conPermiso = await lecturasDeSitiosDurante(() => pedir("GET", `/api/sitios/${clienta.slug}/abrir-vista-previa`, { como: conSitioVer }));

    expect(estado).toBe(401);
    expect(sinPermiso).toBe(0);
    expect(conPermiso).toBeGreaterThan(0);
  });
});
