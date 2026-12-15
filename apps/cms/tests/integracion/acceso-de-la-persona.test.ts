import type { Payload, UIFieldServerProps } from "payload";
import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { AccesoDeLaPersona } from "@/panel/campos/AccesoDeLaPersona";
import { FilaDeRestablecer } from "@/panel/campos/FilaDeRestablecer";
import type { Clienta } from "@/payload-types";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
  peticionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";

/**
 * El bloque «Acceso» de la ficha de una persona (tarea 16). Es un componente de servidor: calcula con
 * `puedeRestablecer`, la misma función que usa el endpoint, si quien mira ve el botón «Restablecer». El
 * botón es solo presentación: quien decide es `POST /api/usuarios/:id/clave-provisoria` (tarea 4).
 */

// La fila de restablecer es un componente de cliente: acá solo se mira qué props recibe y qué HTML dibuja.

let payload: Payload;
let clientaA: Clienta;
let clientaB: Clienta;
let duenaDeA: UsuarioDeTest;
let editoraDeA: UsuarioDeTest;
let editoraDeB: UsuarioDeTest;
let duenoDeAxs: UsuarioDeTest;
/** Solo ve personas: la comprobación de que el botón no aparece sin `personas.editar`. */
let soloVePersonasDeA: UsuarioDeTest;
/** Con el mismo perfil que `soloVePersonasDeA`: la regla 7 no le impide administrarla, solo le falta `personas.editar`. */
let tambienSoloVePersonasDeA: UsuarioDeTest;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  clientaA = await crearClienta({ nombre: "Clienta A", maximoDePersonas: 5 });
  clientaB = await crearClienta({ nombre: "Clienta B", maximoDePersonas: 5 });
  duenaDeA = await crearDuena(clientaA);
  editoraDeA = await crearEditora(clientaA);
  editoraDeB = await crearEditora(clientaB);
  duenoDeAxs = await crearAdministradorAxs();
  const soloVer = await crearPerfil({ tipo: "clienta", permisos: ["personas.ver"] });
  soloVePersonasDeA = await crearPersona({ tipo: "clienta", clientas: [clientaA], perfiles: [soloVer] });
  tambienSoloVePersonasDeA = await crearPersona({ tipo: "clienta", clientas: [clientaA], perfiles: [soloVer] });
});

/** El bloque tal como lo arma Payload: `id` del documento, sus datos y la petición de quien mira. */
async function verAcceso(
  quien: UsuarioDeTest,
  de: { id: number },
  data: Record<string, unknown> = { nombre: "Lucía", email: "lucia@ejemplo.com" },
): Promise<ReactElement | null> {
  const req = await peticionDe(quien);
  const props = { id: de.id, data, req, path: "acceso" } as unknown as UIFieldServerProps;
  return (await AccesoDeLaPersona(props)) as ReactElement | null;
}

/** Todos los elementos del árbol, en orden. */
function elementos(nodo: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(nodo)) return nodo.flatMap(elementos);
  if (typeof nodo !== "object" || nodo === null || !("props" in nodo)) return [];
  const elemento = nodo as ReactElement<{ children?: ReactNode }>;
  return [elemento as ReactElement<Record<string, unknown>>, ...elementos(elemento.props.children)];
}

const filaDeRestablecerDe = (arbol: ReactElement | null): ReactElement<Record<string, unknown>> | undefined =>
  elementos(arbol).find((elemento) => elemento.type === FilaDeRestablecer);

describe("AccesoDeLaPersona", () => {
  it("la Dueña ve «Restablecer» en la ficha de su Editora, con su nombre y la URL del endpoint", async () => {
    const arbol = await verAcceso(duenaDeA, editoraDeA);

    const fila = filaDeRestablecerDe(arbol);
    expect(fila).toBeDefined();
    expect(fila?.props["nombre"]).toBe("Lucía");
    expect(fila?.props["urlDelEndpoint"]).toBe(`/api/usuarios/${editoraDeA.id}/clave-provisoria`);
    const html = renderToStaticMarkup(arbol);
    expect(html).toContain("Contraseña");
    expect(html).toContain("Si se la olvidó, le generás una provisoria.");
    expect(html).toContain(">Restablecer<");
  });

  it("la fila de «Restablecer» lleva el id de la persona como clave: otra ficha no hereda la nota de la anterior", async () => {
    // `FilaDeRestablecer` guarda la nota de la provisoria en su estado; sin clave, React reusaría la instancia.
    expect(filaDeRestablecerDe(await verAcceso(duenaDeA, editoraDeA))?.key).toBe(String(editoraDeA.id));
  });

  it("sin nombre, el diálogo nombra a la persona por su correo", async () => {
    const arbol = await verAcceso(duenaDeA, editoraDeA, { nombre: "  ", email: "lucia@ejemplo.com" });

    expect(filaDeRestablecerDe(arbol)?.props["nombre"]).toBe("lucia@ejemplo.com");
  });

  it("quien solo tiene `personas.ver` no ve «Restablecer» ni nada de la contraseña de otra persona", async () => {
    const arbol = await verAcceso(soloVePersonasDeA, editoraDeA);

    expect(arbol).toBeNull();
  });

  it("en la ficha propia dice «Cambiar» y lleva a la cuenta, aunque quien mira pueda restablecer a otras", async () => {
    const arbol = await verAcceso(duenaDeA, duenaDeA);

    expect(filaDeRestablecerDe(arbol)).toBeUndefined();
    const html = renderToStaticMarkup(arbol);
    expect(html).toContain("La cambiás cuando quieras.");
    expect(html).toContain('href="/admin/account"');
    expect(html).toContain(">Cambiar<");
    expect(html).not.toContain("Restablecer");
  });

  it("sin `personas.editar` no ve «Restablecer» ni siquiera en la ficha de quien no puede más que ella", async () => {
    // Misma clienta, mismos permisos: `puedeAdministrar` da verdadero, así que lo único que falta es el permiso.
    const arbol = await verAcceso(soloVePersonasDeA, tambienSoloVePersonasDeA);

    expect(arbol).toBeNull();
  });

  it("la ficha propia dice «Cambiar» también a quien solo tiene `personas.ver`", async () => {
    const html = renderToStaticMarkup(await verAcceso(soloVePersonasDeA, soloVePersonasDeA));

    expect(html).toContain('href="/admin/account"');
  });

  it("la Dueña no ve «Restablecer» en la ficha de quien puede más que ella", async () => {
    const arbol = await verAcceso(duenaDeA, duenoDeAxs);

    expect(arbol).toBeNull();
  });

  it("la Dueña no ve «Restablecer» en la ficha de una persona de otra clienta", async () => {
    const arbol = await verAcceso(duenaDeA, editoraDeB);

    expect(arbol).toBeNull();
  });

  it("el Dueño de Axs ve «Restablecer» en la ficha de una persona de cualquier clienta", async () => {
    expect(filaDeRestablecerDe(await verAcceso(duenoDeAxs, editoraDeB))).toBeDefined();
  });

  it("en el alta no hay a quién restablecerle nada: no dibuja el bloque", async () => {
    // El Dueño de Axs puede restablecer a cualquiera: si el bloque llegara a buscar a «nadie», encontraría a alguien.
    const req = await peticionDe(duenoDeAxs);
    const props = { id: undefined, data: {}, req, path: "acceso" } as unknown as UIFieldServerProps;

    expect(await AccesoDeLaPersona(props)).toBeNull();
  });

  it("sin sesión no dibuja el bloque", async () => {
    const req = await peticionDe(duenaDeA);
    req.user = null;
    const props = { id: editoraDeA.id, data: {}, req, path: "acceso" } as unknown as UIFieldServerProps;

    expect(await AccesoDeLaPersona(props)).toBeNull();
  });

  it("con una provisoria sin estrenar dice hasta cuándo vale", async () => {
    const vence = new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString();

    const html = renderToStaticMarkup(
      await verAcceso(duenaDeA, editoraDeA, { nombre: "Lucía", email: "l@e.com", debeCambiarClave: true, vencimientoDeClaveProvisoria: vence }),
    );

    expect(html).toContain("Tiene una contraseña provisoria sin estrenar. Vale hasta el ");
  });

  it("con una provisoria vencida dice que venció", async () => {
    const vence = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    const html = renderToStaticMarkup(
      await verAcceso(duenaDeA, editoraDeA, { nombre: "Lucía", email: "l@e.com", debeCambiarClave: true, vencimientoDeClaveProvisoria: vence }),
    );

    expect(html).toContain("La contraseña provisoria venció el ");
    expect(html).not.toContain("sin estrenar");
  });

  it("sin la marca, un vencimiento viejo guardado no dice nada", async () => {
    const vence = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    const html = renderToStaticMarkup(
      await verAcceso(duenaDeA, editoraDeA, { nombre: "Lucía", email: "l@e.com", debeCambiarClave: false, vencimientoDeClaveProvisoria: vence }),
    );

    expect(html).not.toContain("provisoria sin estrenar");
  });

  it("nunca dibuja ninguna contraseña: el HTML de la ficha no trae una clave", async () => {
    const html = renderToStaticMarkup(await verAcceso(duenaDeA, editoraDeA));

    expect(html).not.toMatch(/\b[a-z]+-\d{4}-[a-z]+\b/);
  });
});

describe("la ficha de la persona en la colección", () => {
  it("la colección de personas tiene un campo `ui` «acceso» con su componente de servidor", async () => {
    const campo = payload.collections.usuarios.config.fields.find((f) => "name" in f && f.name === "acceso");

    expect(campo?.type).toBe("ui");
    expect(campo && "admin" in campo ? campo.admin?.components : undefined).toEqual({
      Field: "/src/panel/campos/AccesoDeLaPersona#AccesoDeLaPersona",
    });
  });

  it("el campo `acceso` va después de los datos de la persona", async () => {
    const nombres = payload.collections.usuarios.config.fields.flatMap((f) => ("name" in f ? [f.name] : []));

    expect(nombres.indexOf("acceso")).toBeGreaterThan(nombres.indexOf("clientas"));
  });
});
