import { readFileSync } from "node:fs";
import path from "node:path";
import type { SelectFieldServerProps } from "payload";
import type { ReactElement } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { CampoPermisos } from "@/panel/campos/CampoPermisos";
import { TablaDePermisos } from "@/panel/campos/TablaDePermisos";
import { CATALOGO } from "@/permisos/catalogo";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearGestorDePerfiles,
  obtenerPayloadDeTest,
  peticionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

// `TablaDePermisos` es un componente de cliente que importa `@payloadcms/ui`, y ese paquete carga hojas de
// estilo que Node no sabe leer. Acá solo se mira qué props le arma el servidor, así que no se carga.
vi.mock("@payloadcms/ui", () => ({ useField: () => ({}), useFormFields: () => undefined }));

/**
 * El editor de permisos de un perfil como tabla de casillas (tarea 17). `CampoPermisos` es un componente de
 * servidor: calcula lo que la tabla necesita saber de quien mira y del perfil. Es presentación: quien
 * decide qué se guarda siguen siendo los hooks de `perfiles` (perfiles.test.ts), y el campo guarda la
 * misma lista de claves de siempre.
 */

let duenoDeAxs: UsuarioDeTest;
/** De Axs, con `perfiles.editar` y sin ser dueña: la que edita perfiles sin repartir reservados (L19). */
let gestorDePerfiles: UsuarioDeTest;
let duenaDeClienta: UsuarioDeTest;

beforeAll(async () => {
  duenoDeAxs = await crearAdministradorAxs();
  ({ gestor: gestorDePerfiles } = await crearGestorDePerfiles());
  duenaDeClienta = await crearDuena(await crearClienta({ nombre: "Clienta del campo de permisos" }));
});

/** Lo que Payload le pasa al campo: el documento, su camino, si es de solo lectura y la petición de quien mira. */
async function verCampo(
  quien: UsuarioDeTest | null,
  data: Record<string, unknown> = { tipo: "axs", permisos: [], protegido: false },
  extra: { readOnly?: boolean } = {},
): Promise<ReactElement<Record<string, unknown>>> {
  const req = quien ? await peticionDe(quien) : { ...(await peticionDe(duenoDeAxs)), user: null };
  const props = { data, path: "permisos", req, ...extra } as unknown as SelectFieldServerProps;
  return (await CampoPermisos(props)) as ReactElement<Record<string, unknown>>;
}

describe("CampoPermisos", () => {
  it("devuelve la tabla de permisos, con el camino del campo", async () => {
    const arbol = await verCampo(duenoDeAxs);

    expect(arbol.type).toBe(TablaDePermisos);
    expect(arbol.props["path"]).toBe("permisos");
  });

  it("el Dueño de Axs reparte reservados", async () => {
    expect((await verCampo(duenoDeAxs)).props["puedeReservados"]).toBe(true);
  });

  it("una persona de Axs con perfiles.editar que no es dueña no los reparte", async () => {
    expect((await verCampo(gestorDePerfiles)).props["puedeReservados"]).toBe(false);
  });

  it("la Dueña de una clienta tampoco: solo el Dueño de Axs", async () => {
    expect((await verCampo(duenaDeClienta)).props["puedeReservados"]).toBe(false);
  });

  it("sin sesión no reparte reservados", async () => {
    expect((await verCampo(null)).props["puedeReservados"]).toBe(false);
  });

  it("le pasa el tipo del perfil guardado, y ninguno si todavía se está creando", async () => {
    expect((await verCampo(duenoDeAxs, { tipo: "clienta", permisos: [] })).props["tipoInicial"]).toBe("clienta");
    expect((await verCampo(duenoDeAxs, { tipo: "axs", permisos: [] })).props["tipoInicial"]).toBe("axs");
    expect((await verCampo(duenoDeAxs, {})).props["tipoInicial"]).toBeUndefined();
    expect((await verCampo(duenoDeAxs, { tipo: "otro" })).props["tipoInicial"]).toBeUndefined();
  });

  it("un perfil protegido llega marcado como protegido; uno común, no", async () => {
    expect((await verCampo(duenoDeAxs, { tipo: "axs", permisos: [], protegido: true })).props["protegido"]).toBe(true);
    expect((await verCampo(duenoDeAxs, { tipo: "axs", permisos: [], protegido: false })).props["protegido"]).toBe(false);
    expect((await verCampo(duenoDeAxs, { tipo: "axs", permisos: [] })).props["protegido"]).toBe(false);
  });

  it("le pasa a la tabla que Payload lo dio por solo lectura", async () => {
    expect((await verCampo(gestorDePerfiles, undefined, { readOnly: true })).props["readOnly"]).toBe(true);
    expect((await verCampo(gestorDePerfiles)).props["readOnly"]).toBe(false);
  });
});

describe("CampoPermisos ante un perfil con permisos reservados", () => {
  const CON_RESERVADOS = { tipo: "axs", permisos: ["perfiles.ver", "perfiles.crear"], protegido: false };
  const SIN_RESERVADOS = { tipo: "axs", permisos: ["fotos.ver", "perfiles.ver"], protegido: false };

  it("quien no puede repartir reservados lo ve en solo lectura, con el motivo", async () => {
    const arbol = await verCampo(gestorDePerfiles, CON_RESERVADOS);

    expect(arbol.props["readOnly"]).toBe(true);
    expect(arbol.props["bloqueadoPorReservados"]).toBe(true);
  });

  it("el Dueño de Axs lo edita", async () => {
    const arbol = await verCampo(duenoDeAxs, CON_RESERVADOS);

    expect(arbol.props["readOnly"]).toBe(false);
    expect(arbol.props["bloqueadoPorReservados"]).toBe(false);
  });

  it("un perfil sin reservados lo edita cualquiera que pueda editar perfiles", async () => {
    const arbol = await verCampo(gestorDePerfiles, SIN_RESERVADOS);

    expect(arbol.props["readOnly"]).toBe(false);
    expect(arbol.props["bloqueadoPorReservados"]).toBe(false);
  });

  it("un perfil protegido no se dice bloqueado por reservados: ya se muestra como protegido", async () => {
    const arbol = await verCampo(gestorDePerfiles, { ...CON_RESERVADOS, protegido: true });

    expect(arbol.props["bloqueadoPorReservados"]).toBe(false);
    expect(arbol.props["protegido"]).toBe(true);
  });

  it("al crear un perfil no hay nada guardado que bloquee", async () => {
    const arbol = await verCampo(gestorDePerfiles, {});

    expect(arbol.props["readOnly"]).toBe(false);
    expect(arbol.props["bloqueadoPorReservados"]).toBe(false);
  });

  it("si Payload ya lo dio por solo lectura, sigue así aunque no haya reservados, sin decir que es por reservados", async () => {
    const arbol = await verCampo(gestorDePerfiles, SIN_RESERVADOS, { readOnly: true });

    expect(arbol.props["readOnly"]).toBe(true);
    expect(arbol.props["bloqueadoPorReservados"]).toBe(false);
  });
});

describe("el campo permisos de perfiles", () => {
  it("se dibuja con CampoPermisos y está registrado en el mapa de importaciones", async () => {
    const payload = await obtenerPayloadDeTest();
    const campo = payload.collections["perfiles"].config.fields.find((definicion) => "name" in definicion && definicion.name === "permisos");

    expect(campo?.admin?.components?.Field).toBe("/src/panel/campos/CampoPermisos#CampoPermisos");
    const mapa = readFileSync(path.resolve(import.meta.dirname, "../../src/app/(payload)/admin/importMap.js"), "utf8");
    expect(mapa).toContain("CampoPermisos_");
    expect(mapa).toContain('"/src/panel/campos/CampoPermisos#CampoPermisos"');
  });

  it("sigue guardando la lista de claves de siempre: un select con todas las del catálogo", async () => {
    const payload = await obtenerPayloadDeTest();
    const campo = payload.collections["perfiles"].config.fields.find((definicion) => "name" in definicion && definicion.name === "permisos");

    expect(campo?.type).toBe("select");
    expect(campo && "hasMany" in campo ? campo.hasMany : undefined).toBe(true);
    const valores = campo && "options" in campo ? campo.options.map((opcion) => (typeof opcion === "string" ? opcion : opcion.value)) : [];
    expect([...valores].sort()).toEqual(CATALOGO.claves().sort());
  });

  it("guardado por la API, el perfil queda con la lista de claves completada, como antes", async () => {
    const respuesta = await pedir("POST", "/api/perfiles", {
      como: duenoDeAxs,
      json: { nombre: `Campo de permisos ${Date.now()}`, tipo: "clienta", permisos: ["fotos.subir"] },
    });

    expect(respuesta.status).toBe(201);
    const creado = ((await respuesta.json()) as { doc: { id: number; permisos: string[] } }).doc;
    expect([...creado.permisos].sort()).toEqual(["clientas.ver", "fotos.subir", "fotos.ver"]);
    const leido = await pedir("GET", `/api/perfiles/${creado.id}`, { como: duenoDeAxs });
    expect([...((await leido.json()) as { permisos: string[] }).permisos].sort()).toEqual(["clientas.ver", "fotos.subir", "fotos.ver"]);
  });
});
