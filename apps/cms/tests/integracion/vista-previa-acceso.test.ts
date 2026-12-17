import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CABECERA_DE_VISTA_PREVIA } from "@axs/cms-client";
import type { Clienta, Sitio } from "@/payload-types";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import {
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearSitio,
  marcarParaCambiarLaClave,
  obtenerPayloadDeTest,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * La segunda barrera del endpoint con token: el borrador se lee con el acceso de la persona del token, no con el del
 * sistema. Acá la primera barrera (`puedeVerElSitioDe`) está abierta a propósito, así cada rechazo es de la regla de
 * lectura de `sitios`; la primera se prueba aparte, como función, en `accesoVistaPrevia.test.ts`.
 */

vi.mock("@/secciones/vistaPrevia/acceso", () => ({ puedeVerElSitioDe: () => true }));

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

function pedirConToken(clienta: Clienta, sitio: Sitio, persona: UsuarioDeTest): Promise<Response> {
  contador += 1;
  const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: persona.id }, payload.secret, new Date());
  return pedir("GET", `/api/sitios/${clienta.slug}/contenido`, {
    cabeceras: { "x-forwarded-for": `203.0.113.${contador}`, [CABECERA_DE_VISTA_PREVIA]: token },
  });
}

async function esperarRechazo(respuesta: Response): Promise<void> {
  expect(respuesta.status).toBe(401);
  expect(await respuesta.json()).toEqual({ error: "Vista previa no válida" });
}

describe("el borrador se lee con el acceso de la persona del token", () => {
  it("la persona del token, con acceso, lo lee (control de que la barrera abierta no rechaza todo)", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta);

    expect((await pedirConToken(clienta, sitio, await crearDuena(clienta))).status).toBe(200);
  });

  it("una persona de otro cliente no lo lee", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta);

    await esperarRechazo(await pedirConToken(clienta, sitio, await crearDuena(await crearClienta())));
  });

  it("una persona sin sitio.ver no lo lee", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta);
    const perfil = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
    const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [perfil] });

    await esperarRechazo(await pedirConToken(clienta, sitio, persona));
  });

  it("una persona con la marca de la contraseña provisoria no lo lee", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta);
    const titular = await crearDuena(clienta);
    await marcarParaCambiarLaClave(titular);

    await esperarRechazo(await pedirConToken(clienta, sitio, titular));
  });
});
