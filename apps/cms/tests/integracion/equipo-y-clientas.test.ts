import type { AdminViewServerProps, Payload } from "payload";
import type { ReactElement, ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { clientasDeLaLista, personasDelEspacio } from "@/panel/datos/personasYClientas";
import type { ClientaDeLaLista, PersonaDeLaLista } from "@/panel/datos/personasYClientas";
import { Clientas } from "@/panel/vistas/Clientas";
import { EncabezadoDeLaVista } from "@/panel/vistas/EncabezadoDeLaVista";
import { Equipo } from "@/panel/vistas/Equipo";
import { ListaDeClientas } from "@/panel/vistas/ListaDeClientas";
import { ListaDePersonas } from "@/panel/vistas/ListaDePersonas";
import { Personas } from "@/panel/vistas/Personas";
import type { Clienta } from "@/payload-types";
import {
  NOMBRE_DE_LA_TITULAR,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  crearPerfil,
  crearPersona,
  obtenerPayloadDeTest,
  perfilDuenoDeAxs,
  peticionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { elegirEspacioDe } from "../soporte/http";

/**
 * Las listas de personas y de clientas del panel (tarea 15): lo que leen las vistas `equipo`,
 * `personas` y `clientas` con el acceso de quien mira. Es presentación: lo que cada persona puede
 * ver lo siguen decidiendo las reglas de acceso; el espacio solo elige de qué clienta. Las vistas
 * se llaman con `next/navigation` simulado, que lanza como lo hace Next al redirigir o no encontrar.
 */

vi.mock("next/navigation", () => ({
  redirect: (destino: string): never => {
    throw new Error(`redirect:${destino}`);
  },
  notFound: (): never => {
    throw new Error("notFound");
  },
}));
// Las vistas importan la plantilla y los ganchos de Payload, que no hacen falta para decidir quién entra.
vi.mock("@payloadcms/next/templates", () => ({ DefaultTemplate: () => null, MinimalTemplate: () => null }));
vi.mock("@payloadcms/ui", () => ({ SetStepNav: () => null, usePreferences: () => ({ setPreference: () => undefined }) }));

let payload: Payload;
let clientaA: Clienta;
let clientaB: Clienta;
let duenaDeA: UsuarioDeTest;
let editoraDeA: UsuarioDeTest;
let duenaDeB: UsuarioDeTest;
let duenoDeAxs: UsuarioDeTest;
let axsAsignadaAA: UsuarioDeTest;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  clientaA = await crearClienta({ nombre: "Clienta A", maximoDePersonas: 5 });
  clientaB = await crearClienta({ nombre: "Clienta B", maximoDePersonas: 5 });
  duenaDeA = await crearDuena(clientaA);
  editoraDeA = await crearEditora(clientaA);
  duenaDeB = await crearDuena(clientaB);
  duenoDeAxs = await crearAdministradorAxs();
  // Una persona de Axs con la clienta A en su alcance: tiene `clientas: [A]` como las de la clienta.
  const perfilDeAxs = await crearPerfil({ tipo: "axs", permisos: ["personas.ver", "clientas.ver"] });
  axsAsignadaAA = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [clientaA], perfiles: [perfilDeAxs] });
  await payload.update({
    collection: "usuarios",
    id: duenaDeA.id,
    data: { nombre: "Dueña de A" },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
});

const ids = (lista: readonly PersonaDeLaLista[]): number[] => lista.map((persona) => persona.id).sort((a, b) => a - b);

/** El elemento raíz de una vista con el `initPageResult` mínimo que lee. */
async function verVista(vista: typeof Equipo, usuario: UsuarioDeTest): Promise<ReactElement> {
  const req = await peticionDe(usuario);
  const props = { initPageResult: { req }, params: {}, searchParams: {} } as unknown as AdminViewServerProps;
  return (await vista(props)) as ReactElement;
}

/** Todos los elementos del árbol, en orden. */
function elementos(nodo: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(nodo)) return nodo.flatMap(elementos);
  if (typeof nodo !== "object" || nodo === null || !("props" in nodo)) return [];
  const elemento = nodo as ReactElement<{ children?: ReactNode }>;
  return [elemento as ReactElement<Record<string, unknown>>, ...elementos(elemento.props.children)];
}

/** El título que la vista le pasa a su encabezado. */
function tituloDe(vista: ReactElement<Record<string, unknown>>[]): unknown {
  return vista.find((elemento) => elemento.type === EncabezadoDeLaVista)?.props["titulo"];
}

describe("personasDelEspacio", () => {
  it("el Equipo de una clienta lista a sus personas y no a las de otra ni a las de Axs", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: clientaA.id });

    // Quien mira es de Axs y puede leer a todas: lo que deja afuera es el filtro del espacio, no el acceso.
    const lista = await personasDelEspacio(await peticionDe(duenoDeAxs));

    expect(ids(lista)).toEqual([duenaDeA.id, editoraDeA.id].sort((a, b) => a - b));
    expect(ids(lista)).not.toContain(duenaDeB.id);
    expect(ids(lista)).not.toContain(axsAsignadaAA.id);
    expect(ids(lista)).not.toContain(duenoDeAxs.id);
  });

  it("el Equipo de una clienta, visto por su Dueña, es el mismo", async () => {
    const lista = await personasDelEspacio(await peticionDe(duenaDeA));

    expect(ids(lista)).toEqual([duenaDeA.id, editoraDeA.id].sort((a, b) => a - b));
  });

  it("Personas, en el espacio Axs, lista a todas las que se pueden ver, con sus perfiles y clientas", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });

    const lista = await personasDelEspacio(await peticionDe(duenoDeAxs));

    expect(ids(lista)).toEqual(
      expect.arrayContaining([duenoDeAxs.id, axsAsignadaAA.id, duenaDeA.id, editoraDeA.id, duenaDeB.id].sort((a, b) => a - b)),
    );
    const duena = lista.find((persona) => persona.id === duenaDeA.id);
    expect(duena).toMatchObject({ nombre: "Dueña de A", perfiles: [NOMBRE_DE_LA_TITULAR], clientas: ["Clienta A"], todasLasClientas: false });
    const duenoNombre = lista.find((persona) => persona.id === duenoDeAxs.id);
    expect(duenoNombre).toMatchObject({ perfiles: [(await perfilDuenoDeAxs()).nombre], clientas: [], todasLasClientas: true });
    // Sin nombre cargado, la lista muestra el correo.
    expect(lista.find((persona) => persona.id === editoraDeA.id)?.nombre).toBe(editoraDeA.email);
  });

  it("una Dueña no lista personas de Axs aunque mire Personas", async () => {
    const lista = await personasDelEspacio(await peticionDe(duenaDeA));

    expect(ids(lista)).not.toContain(axsAsignadaAA.id);
    expect(ids(lista)).not.toContain(duenoDeAxs.id);
    // La barrera de acceso sola: la misma lectura sin el filtro del espacio tampoco las trae.
    const { docs } = await payload.find({
      collection: "usuarios",
      where: { clientas: { equals: clientaA.id } },
      req: await peticionDe(duenaDeA),
      overrideAccess: false,
      depth: 0,
      pagination: false,
    });
    expect(docs.map((doc) => doc.id)).not.toContain(axsAsignadaAA.id);
  });

  it("una persona de clienta con dos clientas ve el Equipo de A y después el de B, nunca a las personas de la otra", async () => {
    const conPersonasVer = await crearPerfil({ tipo: "clienta", permisos: ["personas.ver"] });
    const deDos = await crearPersona({ tipo: "clienta", clientas: [clientaA, clientaB], perfiles: [conPersonasVer] });

    await elegirEspacioDe(deDos, { tipo: "clienta", clienta: clientaA.id });
    const deA = ids(await personasDelEspacio(await peticionDe(deDos)));
    const tituloDeA = tituloDe(elementos(await verVista(Equipo, deDos)));
    await elegirEspacioDe(deDos, { tipo: "clienta", clienta: clientaB.id });
    const deB = ids(await personasDelEspacio(await peticionDe(deDos)));

    expect(deA).toEqual([duenaDeA.id, editoraDeA.id, deDos.id].sort((a, b) => a - b));
    expect(deA).not.toContain(duenaDeB.id);
    expect(deB).toEqual([duenaDeB.id, deDos.id].sort((a, b) => a - b));
    expect(deB).not.toContain(duenaDeA.id);
    expect(deB).not.toContain(editoraDeA.id);
    // Es de la clienta: su equipo se titula como propio en los dos espacios.
    expect(tituloDeA).toBe("Mi equipo");
  });

  it("la propia persona sale marcada", async () => {
    const lista = await personasDelEspacio(await peticionDe(duenaDeA));

    expect(lista.filter((persona) => persona.esVos).map((persona) => persona.id)).toEqual([duenaDeA.id]);
  });

  it("sin sesión no lista a nadie", async () => {
    const req = await peticionDe(duenaDeA);
    req.user = null;

    await expect(personasDelEspacio(req)).resolves.toEqual([]);
  });
});

describe("clientasDeLaLista", () => {
  it("clientasDeLaLista da a una Dueña solo su clienta", async () => {
    const lista = await clientasDeLaLista(await peticionDe(duenaDeA));

    expect(lista).toEqual([{ id: clientaA.id, nombre: "Clienta A", dominio: null, activa: true, sinSuscripcion: false }]);
  });

  it("da a quien ve todas las clientas todas, con su dominio y su estado", async () => {
    const pausada = await crearClienta({ nombre: "Clienta en pausa" });
    await payload.update({
      collection: "clientas",
      id: pausada.id,
      data: { dominio: "pausada.example.com", estaActiva: false },
      overrideAccess: true,
    });

    const lista = await clientasDeLaLista(await peticionDe(duenoDeAxs));

    expect(lista.map((clienta) => clienta.id)).toEqual(expect.arrayContaining([clientaA.id, clientaB.id, pausada.id]));
    expect(lista.find((clienta) => clienta.id === pausada.id)).toEqual({
      id: pausada.id,
      nombre: "Clienta en pausa",
      dominio: "pausada.example.com",
      activa: false,
      sinSuscripcion: false,
    });
  });
});

describe("las vistas de equipo, personas y clientas", () => {
  it("una Dueña recibe «no encontrada» en Personas y en Clientas, aunque tenga personas.ver y clientas.ver", async () => {
    await expect(verVista(Personas, duenaDeA)).rejects.toThrow("notFound");
    await expect(verVista(Clientas, duenaDeA)).rejects.toThrow("notFound");
  });

  it("quien es de Axs recibe «no encontrada» en Personas y en Clientas cuando está en el espacio de una clienta", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: clientaA.id });

    await expect(verVista(Personas, duenoDeAxs)).rejects.toThrow("notFound");
    await expect(verVista(Clientas, duenoDeAxs)).rejects.toThrow("notFound");
  });

  it("una persona de Axs con alcance asignadas recibe «no encontrada» en Personas y en Clientas en el espacio de su clienta, y entra en el espacio Axs", async () => {
    await elegirEspacioDe(axsAsignadaAA, { tipo: "clienta", clienta: clientaA.id });

    await expect(verVista(Personas, axsAsignadaAA)).rejects.toThrow("notFound");
    await expect(verVista(Clientas, axsAsignadaAA)).rejects.toThrow("notFound");

    await elegirEspacioDe(axsAsignadaAA, { tipo: "axs" });

    const clientas = elementos(await verVista(Clientas, axsAsignadaAA));
    const listaDeClientas = clientas.find((elemento) => elemento.type === ListaDeClientas);
    // Su alcance: solo la clienta A, también en la pantalla de plataforma.
    expect((listaDeClientas?.props["clientas"] as ClientaDeLaLista[]).map((clienta) => clienta.id)).toEqual([clientaA.id]);
    await expect(verVista(Personas, axsAsignadaAA)).resolves.toBeDefined();
  });

  it("en el espacio Axs, quien es de Axs entra a Personas y a Clientas", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });

    const personas = elementos(await verVista(Personas, duenoDeAxs));
    const clientas = elementos(await verVista(Clientas, duenoDeAxs));

    const listaDePersonas = personas.find((elemento) => elemento.type === ListaDePersonas);
    expect((listaDePersonas?.props["personas"] as PersonaDeLaLista[]).map((persona) => persona.id)).toContain(duenaDeB.id);
    const listaDeClientas = clientas.find((elemento) => elemento.type === ListaDeClientas);
    const filas = (listaDeClientas?.props["clientas"] as ClientaDeLaLista[]).map((clienta) => clienta.id);
    expect(filas).toEqual(expect.arrayContaining([clientaA.id, clientaB.id]));
  });

  it("cada pantalla pide su propio permiso: Personas, personas.ver; Clientas, clientas.ver", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });
    const soloPersonas = await crearPersona({
      tipo: "axs",
      alcance: "todas",
      perfiles: [await crearPerfil({ tipo: "axs", permisos: ["personas.ver"] })],
    });
    const soloClientas = await crearPersona({
      tipo: "axs",
      alcance: "todas",
      perfiles: [await crearPerfil({ tipo: "axs", permisos: ["clientas.ver"] })],
    });

    await expect(verVista(Personas, soloPersonas)).resolves.toBeDefined();
    await expect(verVista(Clientas, soloPersonas)).rejects.toThrow("notFound");
    await expect(verVista(Clientas, soloClientas)).resolves.toBeDefined();
    await expect(verVista(Personas, soloClientas)).rejects.toThrow("notFound");
  });

  it("una Editora, sin personas.ver, recibe «no encontrada» en el Equipo", async () => {
    await expect(verVista(Equipo, editoraDeA)).rejects.toThrow("notFound");
  });

  it("la Dueña ve su Equipo, titulado «Mi equipo» y con «Sumar persona»", async () => {
    const vista = elementos(await verVista(Equipo, duenaDeA));

    const lista = vista.find((elemento) => elemento.type === ListaDePersonas);
    expect((lista?.props["personas"] as PersonaDeLaLista[]).map((persona) => persona.id)).toContain(editoraDeA.id);
    expect(tituloDe(vista)).toBe("Mi equipo");
    expect(vista.some((elemento) => elemento.props["href"] === "/admin/collections/usuarios/create")).toBe(true);
  });

  it("quien ve personas pero no puede crearlas no tiene «Sumar persona»", async () => {
    const soloVer = await crearPerfil({ tipo: "clienta", permisos: ["personas.ver"] });
    const lectora = await crearPersona({ tipo: "clienta", clientas: [await crearClienta()], perfiles: [soloVer] });

    const vista = elementos(await verVista(Equipo, lectora));

    expect(vista.some((elemento) => elemento.props["href"] === "/admin/collections/usuarios/create")).toBe(false);
    expect(vista.some((elemento) => elemento.type === ListaDePersonas)).toBe(true);
  });

  it("alguien de Axs en el espacio de una clienta ve «Equipo de <clienta>»", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: clientaA.id });

    const vista = elementos(await verVista(Equipo, duenoDeAxs));

    expect(tituloDe(vista)).toBe("Equipo de Clienta A");
  });

  it("el Equipo, en el espacio Axs, vuelve al inicio: Axs no tiene equipo de clienta", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });

    await expect(verVista(Equipo, duenoDeAxs)).rejects.toThrow("redirect:/admin");
  });

  it("«Nueva clienta» aparece solo con clientas.crear", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });
    const soloVer = await crearPerfil({ tipo: "axs", permisos: ["clientas.ver"] });
    const lectora = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [soloVer] });

    const conPermiso = elementos(await verVista(Clientas, duenoDeAxs));
    const sinPermiso = elementos(await verVista(Clientas, lectora));

    expect(conPermiso.some((elemento) => elemento.props["href"] === "/admin/collections/clientas/create")).toBe(true);
    expect(sinPermiso.some((elemento) => elemento.props["href"] === "/admin/collections/clientas/create")).toBe(false);
  });
});
