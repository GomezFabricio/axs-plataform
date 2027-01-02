import { describe, expect, it, vi } from "vitest";
import { seedSabrina } from "@/seed/sabrina";
import { obtenerPayloadDeTest } from "../soporte/fabricas";

/**
 * Si la copia del global a `sitios` se detiene, la carga inicial falla con los motivos y dice que el global ya
 * quedó escrito. Ninguna entrada natural lo provoca (la carga escribe el global desde el contenido de
 * referencia, que la copia acepta), así que se sustituye la copia: este archivo la reemplaza entera.
 */
vi.mock("@/scripts/copiarSitioDeSabrina", () => ({
  copiarSitioDeSabrina: vi.fn(async () => ({ estado: "detenido", motivos: ["secciones.3.titulo: Este texto admite hasta 10 caracteres.", "El acento guardado es #123456."] })),
}));

describe("carga inicial cuando la copia se detiene", () => {
  it("falla con todos los motivos, dice que el global ya quedó cargado y no crea el sitio", async () => {
    const payload = await obtenerPayloadDeTest();

    const carga = seedSabrina(payload);

    await expect(carga).rejects.toThrow(/El global sitio-sabrina ya quedó cargado/);
    await expect(carga).rejects.toThrow("secciones.3.titulo: Este texto admite hasta 10 caracteres.");
    await expect(carga).rejects.toThrow("El acento guardado es #123456.");

    // El global ya estaba escrito cuando la copia se detuvo, y el sitio no se creó.
    const global = await payload.findGlobal({ slug: "sitio-sabrina", depth: 0, overrideAccess: true });
    const sitios = await payload.count({ collection: "sitios", overrideAccess: true });

    expect(global.config?.nombre).toBeTruthy();
    expect(sitios.totalDocs).toBe(0);
  });
});
