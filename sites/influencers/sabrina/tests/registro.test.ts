import { MOLDE_SABRINA } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import { REGISTRO_DE_SABRINA } from "@/lib/registro";

describe("registro de Sabrina", () => {
  it("cada tipo y variante del molde de Sabrina tiene componente", () => {
    const sinComponente: string[] = [];
    for (const [tipo, variantes] of Object.entries(MOLDE_SABRINA.tipos)) {
      for (const variante of variantes) {
        const componente = (REGISTRO_DE_SABRINA as Record<string, Record<string, unknown> | undefined>)[tipo]?.[variante];
        if (typeof componente !== "function") sinComponente.push(`${tipo}.${variante}`);
      }
    }

    expect(sinComponente).toEqual([]);
  });

  it("el registro no dibuja nada que el molde no ofrezca", () => {
    const deMas: string[] = [];
    for (const [tipo, variantes] of Object.entries(REGISTRO_DE_SABRINA)) {
      for (const variante of Object.keys(variantes ?? {})) {
        const ofrecidas = (MOLDE_SABRINA.tipos as Record<string, readonly string[] | undefined>)[tipo];
        if (!ofrecidas?.includes(variante)) deMas.push(`${tipo}.${variante}`);
      }
    }

    expect(deMas).toEqual([]);
  });
});
