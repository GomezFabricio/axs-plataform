import type { Payload, RelationshipField as CampoDeRelacion, RelationshipFieldServerProps } from "payload";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { RelationshipField } from "@payloadcms/ui";
import { RelacionLegible } from "@/panel/campos/RelacionLegible";
import type { Clienta } from "@/payload-types";
import {
  crearClienta,
  crearDuena,
  crearEditora,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
  peticionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";

// El campo de relación de Payload es un componente de cliente de `@payloadcms/ui`, que carga hojas de estilo
// que Node no sabe leer. Acá solo se mira si el servidor lo elige o dibuja su propio texto.
vi.mock("@payloadcms/ui", () => ({ RelationshipField: function RelationshipField(): null { return null; } }));

/**
 * «Qué puede hacer» (`perfiles`) y «Clientas» en la ficha de una persona (arrastrado de la tarea 16). El campo
 * de relación de Payload pide los títulos con el acceso de quien mira, y por cada perfil o clienta que no
 * puede leer dibuja «Sin título - ID: n». `RelacionLegible` deja el campo de Payload cuando quien mira puede
 * leer todos, y si no dice los nombres que sí puede leer y cuántos no. Es presentación: no lee nada con más
 * acceso que el de quien mira, y el valor guardado no cambia.
 */

let payload: Payload;
let clientaA: Clienta;
let clientaB: Clienta;
let duenaDeA: UsuarioDeTest;
let editoraDeA: UsuarioDeTest;
let axsAsignadaAA: UsuarioDeTest;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  clientaA = await crearClienta({ nombre: "Clienta A", maximoDePersonas: 5 });
  clientaB = await crearClienta({ nombre: "Clienta B", maximoDePersonas: 5 });
  duenaDeA = await crearDuena(clientaA);
  editoraDeA = await crearEditora(clientaA);
  const perfilDeAxs = await crearPerfil({ tipo: "axs", permisos: ["personas.ver", "clientas.ver"] });
  axsAsignadaAA = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [clientaA], perfiles: [perfilDeAxs] });
});

function campo(nombre: "perfiles" | "clientas"): CampoDeRelacion {
  const encontrado = payload.collections.usuarios.config.fields.find((f) => "name" in f && f.name === nombre);
  if (!encontrado) throw new Error(`usuarios no tiene el campo ${nombre}`);
  return encontrado as CampoDeRelacion;
}

/** Lo que dibuja el campo para quien mira, con el documento de la persona de la ficha. */
async function verCampo(
  quien: UsuarioDeTest,
  nombre: "perfiles" | "clientas",
  data: Record<string, unknown>,
): Promise<ReactElement<Record<string, unknown>>> {
  const field = campo(nombre);
  const props = {
    clientField: { name: field.name, label: field.label, type: field.type },
    data,
    field,
    path: nombre,
    req: await peticionDe(quien),
    schemaPath: `usuarios.${nombre}`,
  } as unknown as RelationshipFieldServerProps;
  return (await RelacionLegible(props)) as ReactElement<Record<string, unknown>>;
}

describe("RelacionLegible", () => {
  it("a una Editora, en su propia cuenta, «Qué puede hacer» no le dice «Sin título»: dice cuántos perfiles no puede ver", async () => {
    const arbol = await verCampo(editoraDeA, "perfiles", { perfiles: editoraDeA.perfiles });

    expect(arbol.type).not.toBe(RelationshipField);
    const html = renderToStaticMarkup(arbol);
    expect(html).toContain("Qué puede hacer");
    expect(html).toContain("1 perfil que no podés ver");
    expect(html).not.toContain("Sin título");
    expect(html).not.toContain("ID");
  });

  it("quien puede leer todos los perfiles de la persona ve el campo de Payload, con sus props", async () => {
    const arbol = await verCampo(duenaDeA, "perfiles", { perfiles: editoraDeA.perfiles });

    expect(arbol.type).toBe(RelationshipField);
    expect(arbol.props["path"]).toBe("perfiles");
    expect(arbol.props["schemaPath"]).toBe("usuarios.perfiles");
    expect(arbol.props["field"]).toMatchObject({ name: "perfiles" });
  });

  it("en «Clientas», nombra las que quien mira puede leer y cuenta las demás", async () => {
    const arbol = await verCampo(axsAsignadaAA, "clientas", { clientas: [clientaA.id, clientaB.id] });

    const html = renderToStaticMarkup(arbol);
    expect(html).toContain("Clientes");
    expect(html).toContain("Clienta A y 1 cliente que no podés ver");
    expect(html).not.toContain("Clienta B");
  });

  it("acepta relaciones pobladas (objetos con su id), como las trae el documento", async () => {
    const arbol = await verCampo(axsAsignadaAA, "clientas", { clientas: [{ id: clientaA.id }, { id: clientaB.id }] });

    expect(renderToStaticMarkup(arbol)).toContain("Clienta A y 1 cliente que no podés ver");
  });

  it("un id repetido en lo guardado cuenta una sola vez: quien puede leerlo ve el campo de Payload", async () => {
    const perfil = editoraDeA.perfiles?.[0];
    if (perfil === undefined) throw new Error("La Editora no tiene perfil");
    const conRepetido = await verCampo(duenaDeA, "perfiles", { perfiles: [perfil, perfil] });
    expect(conRepetido.type).toBe(RelationshipField);

    const sinPermiso = await verCampo(editoraDeA, "perfiles", { perfiles: [perfil, perfil] });
    expect(renderToStaticMarkup(sinPermiso)).toContain("1 perfil que no podés ver");
  });

  it("sin perfiles ni clientas cargados, el campo de Payload", async () => {
    expect((await verCampo(editoraDeA, "perfiles", { perfiles: [] })).type).toBe(RelationshipField);
    expect((await verCampo(axsAsignadaAA, "clientas", {})).type).toBe(RelationshipField);
  });

  it("los dos campos de relación de `usuarios` usan este componente", () => {
    for (const nombre of ["perfiles", "clientas"] as const) {
      expect(campo(nombre).admin?.components?.Field).toBe("/src/panel/campos/RelacionLegible#RelacionLegible");
    }
  });
});
