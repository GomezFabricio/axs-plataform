import { readFileSync } from "node:fs";
import path from "node:path";
import type { Payload, UnpublishButtonServerProps } from "payload";
import type { ReactElement } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { DespublicarElSitio } from "@/panel/campos/DespublicarElSitio";
import { crearAdministradorAxs, crearClienta, crearDuena, crearEditora, obtenerPayloadDeTest } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";

// `@payloadcms/ui` carga hojas de estilo que Node no sabe leer. Acá solo se mira si el servidor dibuja el botón de
// Payload o nada, así que se reemplaza por una función con su nombre.
const ui = vi.hoisted(() => ({ UnpublishButton: function UnpublishButton() { return null; } }));
vi.mock("@payloadcms/ui", () => ({ UnpublishButton: ui.UnpublishButton }));

/**
 * «Despublicar», en el menú «…» del documento de un sitio. Payload 3.93.0 lo dibuja a quien puede publicar
 * (`@payloadcms/ui/dist/elements/UnpublishButton/index.js`, `canUnpublish`), pero bajar el sitio es solo de Axs
 * (`clientas.editar`, `secciones/publicacion.ts`): la Titular y la Editora, que publican, lo veían y recibían un 403. El
 * botón propio (`admin.components.edit.UnpublishButton` de `sitios`) dibuja el de Payload solo a quien el servidor le
 * deja bajar el sitio, con la misma pregunta.
 */

let payload: Payload;
let titular: UsuarioDeTest;
let editora: UsuarioDeTest;
let axs: UsuarioDeTest;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  const clienta = await crearClienta({ nombre: "Cliente del botón de despublicar" });
  titular = await crearDuena(clienta);
  editora = await crearEditora(clienta);
  axs = await crearAdministradorAxs();
});

/** Lo que Payload le pasa al botón propio: la instancia y el usuario de la sesión (`renderDocumentSlots.js`). */
async function botonPara(quien: UsuarioDeTest | null): Promise<ReactElement | null> {
  const props = { payload, user: quien ? { ...quien, collection: "usuarios" } : null } as unknown as UnpublishButtonServerProps;
  return (await DespublicarElSitio(props)) as ReactElement | null;
}

describe("el botón «Despublicar» del sitio", () => {
  it("a Axs, que puede bajar el sitio, le dibuja el de Payload", async () => {
    const boton = await botonPara(axs);

    expect(boton?.type).toBe(ui.UnpublishButton);
  });

  it("a la Titular y a la Editora, que publican pero no bajan el sitio, no les dibuja nada", async () => {
    expect(await botonPara(titular)).toBeNull();
    expect(await botonPara(editora)).toBeNull();
  });

  it("sin sesión tampoco", async () => {
    expect(await botonPara(null)).toBeNull();
  });

  it("los sitios lo usan en lugar del de Payload, y está en el mapa de importaciones", () => {
    const sitios = payload.collections["sitios"].config;

    expect(sitios.admin.components?.edit?.UnpublishButton).toBe("/src/panel/campos/DespublicarElSitio#DespublicarElSitio");
    const mapa = readFileSync(path.resolve(import.meta.dirname, "../../src/app/(payload)/admin/importMap.js"), "utf8");
    expect(mapa).toContain('"/src/panel/campos/DespublicarElSitio#DespublicarElSitio"');
  });
});
