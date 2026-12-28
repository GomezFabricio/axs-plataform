import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { crearClienta, crearDuena, obtenerPayloadDeTest } from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { iniciarSesion } from "../../soporte/http";

/**
 * Lo que responde una ruta del panel de cobros cuando el error lo lanza otra copia de `permisos/errores.ts` (D86): en un servidor de
 * Next, un hook de una colección es de la copia que cargó la configuración y `atender.ts` es de la de la ruta. Un `PermisoDenegado` tiene
 * que seguir siendo un 403 y una `ReglaIncumplida` un 400, con su mensaje, y no un 500.
 */

vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});

let titular: UsuarioDeTest;

beforeAll(async () => {
  await obtenerPayloadDeTest();
  titular = await crearDuena(await crearClienta());
});

async function pedido(): Promise<NextRequest> {
  return new NextRequest("http://localhost:3001/api/cobros/panel/pagar/medio", {
    method: "POST",
    headers: { Authorization: `JWT ${await iniciarSesion(titular)}`, "Content-Type": "application/json", "x-forwarded-for": "198.51.100.7" },
    body: "{}",
  });
}

describe("una ruta del panel con un error de otra copia del módulo", () => {
  it("un PermisoDenegado de otra copia responde 403 y una ReglaIncumplida de otra copia 400, con su mensaje", async () => {
    vi.resetModules();
    const otraCopia = await import("@/permisos/errores");
    vi.resetModules();
    const { atenderPedidoDelPanel } = await import("@/app/api/cobros/panel/atender");
    const { PermisoDenegado } = await import("@/permisos/errores");
    expect(otraCopia.PermisoDenegado).not.toBe(PermisoDenegado);

    const denegado = await atenderPedidoDelPanel(await pedido(), "prueba", z.object({}), async () => {
      throw new otraCopia.PermisoDenegado("Hace falta el permiso de pagar.");
    });
    const regla = await atenderPedidoDelPanel(await pedido(), "prueba", z.object({}), async () => {
      throw new otraCopia.ReglaIncumplida("Este cliente ya tiene una suscripción.");
    });

    expect([denegado.status, await denegado.json()]).toEqual([403, { error: "Hace falta el permiso de pagar." }]);
    expect([regla.status, await regla.json()]).toEqual([400, { error: "Este cliente ya tiene una suscripción." }]);
  });
});
