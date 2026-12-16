import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { espacioDeLaPeticion, espaciosDeLaPeticion } from "@/panel/espacio";
import type { Clienta, Usuario } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  crearAdministradorAxs,
  crearClienta,
  crearPersona,
  marcarParaCambiarLaClave,
  obtenerPayloadDeTest,
  peticionDe,
  perfilEditora,
} from "../soporte/fabricas";
import { elegirEspacioDe, pedir } from "../soporte/http";

/**
 * El espacio elegido (DP13): una preferencia que el panel guarda por REST y que el servidor valida
 * en cada petición contra el alcance de la persona y las clientas que existen. Lo que se ve lo
 * siguen decidiendo las reglas: el espacio no da ni quita acceso.
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function espacioDe(usuario: Usuario) {
  return espacioDeLaPeticion(await peticionDe(usuario));
}

async function conDatos(clienta: Clienta, data: Pick<Partial<Clienta>, "dominio" | "estaActiva">): Promise<Clienta> {
  return payload.update({
    collection: "clientas",
    id: clienta.id,
    data,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

describe("espacioDeLaPeticion", () => {
  it("la preferencia guardada por el panel decide el espacio", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    const clienta = await crearClienta();

    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: clienta.id });

    expect(await espacioDe(duenoDeAxs)).toEqual({ tipo: "clienta", clienta: clienta.id });
  });

  it("la preferencia de otra persona no cuenta", async () => {
    const otro = await crearAdministradorAxs();
    const duenoDeAxs = await crearAdministradorAxs();
    const clienta = await crearClienta();

    await elegirEspacioDe(otro, { tipo: "clienta", clienta: clienta.id });

    expect(await espacioDe(duenoDeAxs)).toEqual({ tipo: "axs" });
  });

  it("otra preferencia de la misma persona no cuenta, aunque tenga la forma de un espacio", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    const clienta = await crearClienta();
    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: clienta.id });

    const otra = await pedir("POST", "/api/payload-preferences/otra-preferencia", {
      como: duenoDeAxs,
      json: { value: { tipo: "axs" } },
    });

    expect(otra.status).toBe(200);
    expect(await espacioDe(duenoDeAxs)).toEqual({ tipo: "clienta", clienta: clienta.id });
  });

  it("una clienta borrada después de elegirla deja el primer espacio, sin error", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    const clienta = await crearClienta();
    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: clienta.id });

    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(await espacioDe(duenoDeAxs)).toEqual({ tipo: "axs" });
  });

  it("quitarle la clienta a la persona después de elegirla deja el primer espacio", async () => {
    const primera = await crearClienta();
    const segunda = await crearClienta();
    const editora = await crearPersona({ tipo: "clienta", clientas: [primera, segunda], perfiles: [await perfilEditora()] });
    await elegirEspacioDe(editora, { tipo: "clienta", clienta: segunda.id });
    expect(await espacioDe(editora)).toEqual({ tipo: "clienta", clienta: segunda.id });

    const sinLaSegunda = await payload.update({
      collection: "usuarios",
      id: editora.id,
      data: { clientas: [primera.id] },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    expect(await espacioDe(sinLaSegunda)).toEqual({ tipo: "clienta", clienta: primera.id });
  });

  it("con la marca de la contraseña provisoria no hay espacio", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    const clienta = await crearClienta();
    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: clienta.id });

    await marcarParaCambiarLaClave(duenoDeAxs);

    expect(await espacioDe(duenoDeAxs)).toBeNull();
  });
});

describe("espaciosDeLaPeticion", () => {
  it("el selector ofrece a una persona de Axs el espacio Axs y todas las clientas por nombre, y a una de clienta solo las suyas", async () => {
    // Creadas en el orden contrario al alfabético: el orden por id no coincide con el del nombre.
    const zaira = await conDatos(await crearClienta({ nombre: "Zaira Benítez" }), { dominio: "zairabenitez.com.ar" });
    const belen = await conDatos(await crearClienta({ nombre: "Belén Acosta" }), { dominio: "", estaActiva: false });
    const duenoDeAxs = await crearAdministradorAxs();
    const editora = await crearPersona({ tipo: "clienta", clientas: [zaira, belen], perfiles: [await perfilEditora()] });

    const deAxs = await espaciosDeLaPeticion(await peticionDe(duenoDeAxs));
    const { docs: todas } = await payload.find({ collection: "clientas", depth: 0, pagination: false, overrideAccess: true });

    expect(deAxs[0]).toEqual({ espacio: { tipo: "axs" }, nombre: "Axs", slug: null, dominio: null, activa: true });
    const clientasDeAxs = deAxs.slice(1);
    expect(clientasDeAxs).toHaveLength(todas.length);
    expect(new Set(clientasDeAxs.map((opcion) => (opcion.espacio.tipo === "clienta" ? opcion.espacio.clienta : null)))).toEqual(
      new Set(todas.map((clienta) => clienta.id)),
    );
    const nombres = clientasDeAxs.map((opcion) => opcion.nombre);
    expect(nombres).toEqual([...nombres].sort((a, b) => a.localeCompare(b, "es")));

    expect(await espaciosDeLaPeticion(await peticionDe(editora))).toEqual([
      { espacio: { tipo: "clienta", clienta: belen.id }, nombre: "Belén Acosta", slug: belen.slug, dominio: null, activa: false },
      {
        espacio: { tipo: "clienta", clienta: zaira.id },
        nombre: "Zaira Benítez",
        slug: zaira.slug,
        dominio: "zairabenitez.com.ar",
        activa: true,
      },
    ]);
  });

  it("una persona con la marca de la contraseña provisoria no tiene opciones", async () => {
    const duenoDeAxs = await crearAdministradorAxs();
    await marcarParaCambiarLaClave(duenoDeAxs);

    expect(await espaciosDeLaPeticion(await peticionDe(duenoDeAxs))).toEqual([]);
  });
});
