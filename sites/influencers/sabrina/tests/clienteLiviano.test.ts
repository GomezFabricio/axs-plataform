import { fileURLToPath } from "node:url";
import { alcanzadosDesde, archivosDeCliente, fuenteDe, importacionesDeValor, leer, resolutorLocal } from "@axs/secciones/guardias";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Lo que un componente de cliente importa viaja al navegador. Las entradas principales de `@axs/cms-client`
 * (que arrastra Zod y el cliente HTTP) y de `@axs/secciones` (el renderizador y las paletas) no pueden
 * llegar a un archivo `"use client"` ni a nada que él importe: los componentes de cliente usan las rutas
 * livianas (`@axs/cms-client/claves`, `@axs/secciones/acciones`) y los tipos con `import type`, que se borran.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const ENTRADAS_PESADAS = new Set(["@axs/cms-client", "@axs/secciones", "zod"]);

const resolver = resolutorLocal(RAIZ, { alias: true });

/** Cada archivo que llega al navegador desde uno de cliente, con el archivo de cliente que lo trae. */
function alcanzadosPorElCliente(): Map<string, string> {
  return alcanzadosDesde(RAIZ, archivosDeCliente(RAIZ, ["components", "lib", "app"]), resolver);
}

describe("lo que llega al navegador", () => {
  const alcanzados = alcanzadosPorElCliente();

  it("hay componentes de cliente que mirar", () => {
    expect([...alcanzados.values()]).toContain("components/Hero.tsx");
    expect(alcanzados.has("lib/reels.ts")).toBe(true);
  });

  it("ningún archivo que llega al cliente importa las entradas pesadas como valor", () => {
    const pesadas = [...alcanzados].flatMap(([archivo, origen]) =>
      importacionesDeValor(leer(join(RAIZ, archivo)))
        .filter((modulo) => ENTRADAS_PESADAS.has(modulo))
        .map((modulo) => `${archivo} (desde ${origen}) importa «${modulo}»`),
    );

    expect(pesadas).toEqual([]);
  });

  it("el detector ve un import de valor y deja pasar los de tipo", () => {
    const fuente = fuenteDe;

    expect(importacionesDeValor(fuente('import { anclaDe, type Seccion } from "@axs/cms-client";'))).toEqual(["@axs/cms-client"]);
    expect(importacionesDeValor(fuente('import type { Seccion } from "@axs/cms-client";'))).toEqual([]);
    expect(importacionesDeValor(fuente('import { type Seccion, type Ajustes } from "@axs/cms-client";'))).toEqual([]);
    expect(importacionesDeValor(fuente('import { anclaDe } from "@axs/cms-client/claves";'))).toEqual(["@axs/cms-client/claves"]);
  });
});
