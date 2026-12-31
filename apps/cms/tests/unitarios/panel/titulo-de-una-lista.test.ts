import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Field } from "payload";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Productos } from "@/collections/Productos";
import { TextoSegunElMolde } from "@/panel/campos/TextoSegunElMolde";
import { opcionesDelComponente, type OpcionesDelTexto } from "@/panel/textoSegunElMolde";
import { BLOQUES } from "@/secciones/bloques";

/**
 * El título de una lista con rótulo según el molde (tarea 9 del molde de comercios, D24). Payload dibuja el título de una lista
 * (`array`) dentro de su `h3` con `FieldLabel` como `span` (`@payloadcms/ui/dist/fields/Array/index.js`, el `Fallback` del `Label`):
 * así se ve grande y con el asterisco negro. Un `FieldLabel` sin `as` es un `label` de campo, chico y con el asterisco rojo, y en el
 * panel del producto de perfumes y decants cambiaba el aspecto de «Presentaciones». Sin navegador: `FieldLabel` se simula y se miran
 * las propiedades con que se lo llama.
 */

const contexto = vi.hoisted(() => ({
  molde: undefined as unknown,
  /** Las propiedades con que el componente llamó a `FieldLabel`. */
  rotulo: undefined as Record<string, unknown> | undefined,
}));

vi.mock("@payloadcms/ui", () => ({
  FieldLabel: (props: Record<string, unknown>) => {
    contexto.rotulo = props;
    return createElement("span", null, String(props["label"]));
  },
  FieldDescription: () => null,
  useFormFields: (elegir: (estado: [Record<string, { value: unknown }>]) => unknown) =>
    elegir([{ moldeDelCliente: { value: contexto.molde }, molde: { value: contexto.molde } }]),
  useRowLabel: () => ({ rowNumber: 0 }),
}));

beforeEach(() => {
  contexto.molde = undefined;
  contexto.rotulo = undefined;
});

type Datos = Record<string, unknown>;

function componentesDe(campo: Field): Datos {
  return ((campo.admin as { components?: Datos } | undefined)?.components ?? {}) as Datos;
}

/** Cada campo, con los de adentro de listas, grupos, filas, pestañas y bloques. */
function todosLosCampos(campos: readonly Field[]): Field[] {
  return campos.flatMap((campo) => {
    const anidados = [
      ...("fields" in campo && Array.isArray(campo.fields) ? campo.fields : []),
      ...("tabs" in campo && Array.isArray(campo.tabs) ? campo.tabs.flatMap((pestana) => pestana.fields) : []),
      ...("blocks" in campo && Array.isArray(campo.blocks) ? campo.blocks.flatMap((bloque) => bloque.fields) : []),
    ] as Field[];
    return [campo, ...todosLosCampos(anidados)];
  });
}

const PRESENTACIONES = todosLosCampos(Productos.fields).find((campo) => "name" in campo && campo.name === "presentaciones")!;

function dibujarElTitulo(opciones: OpcionesDelTexto, molde: unknown): Record<string, unknown> {
  contexto.molde = molde;
  renderToStaticMarkup(createElement(TextoSegunElMolde, { opciones, path: "presentaciones", field: { required: true } }));
  if (!contexto.rotulo) throw new Error("No se dibujó ningún rótulo.");
  return contexto.rotulo;
}

describe("el título de una lista según el molde", () => {
  it("en perfumes y decants, «Presentaciones» se dibuja como el título de Payload: un span con su asterisco, no un label de campo", () => {
    const opciones = opcionesDelComponente(componentesDe(PRESENTACIONES)["Label"])!;
    for (const molde of ["perfumes", "decants"]) {
      expect(dibujarElTitulo(opciones, molde), molde).toMatchObject({ as: "span", label: "Presentaciones", path: "presentaciones", required: true });
    }
  });

  it("en comercios dice «Opciones», con la misma forma de título", () => {
    const opciones = opcionesDelComponente(componentesDe(PRESENTACIONES)["Label"])!;
    expect(dibujarElTitulo(opciones, "comercios")).toMatchObject({ as: "span", label: "Opciones", required: true });
  });

  it("un rótulo de campo según el molde sigue siendo un label de campo", () => {
    const casa = todosLosCampos(Productos.fields).find((campo) => "name" in campo && campo.name === "casa")!;
    const rotulo = dibujarElTitulo(opcionesDelComponente(componentesDe(casa)["Label"])!, "perfumes");
    expect(rotulo["as"]).toBeUndefined();
    expect(rotulo).toMatchObject({ label: "Casa", required: true });
  });

  it("toda lista con rótulo según el molde lo pide como título, y ningún otro campo lo hace", () => {
    const campos = [...todosLosCampos(Productos.fields), ...todosLosCampos(BLOQUES.flatMap((bloque) => bloque.fields))];
    const conRotulo = campos.flatMap((campo) => {
      const opciones = opcionesDelComponente(componentesDe(campo)["Label"]);
      return opciones ? [{ nombre: "name" in campo ? campo.name : "", tipo: campo.type, como: opciones.como }] : [];
    });
    expect(conRotulo.length).toBeGreaterThan(1);
    for (const { nombre, tipo, como } of conRotulo) expect(como, `${nombre} (${tipo})`).toBe(tipo === "array" ? "titulo" : "rotulo");
  });
});
