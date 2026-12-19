import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { alcanzadosDesde, archivosDeCliente, importacionesDeValor, leer, resolutorLocal } from "@axs/secciones/guardias";
import { describe, expect, it } from "vitest";

/**
 * Lo que un componente de cliente importa viaja al navegador (como en el sitio de Sabrina, `tests/clienteLiviano.test.ts`).
 * Las entradas principales de `@axs/cms-client` (Zod y el cliente HTTP) y de `@axs/secciones` (el renderizador y las
 * paletas) no pueden llegar a un archivo `"use client"` ni a nada que él importe: se usan las rutas livianas
 * (`@axs/cms-client/claves`, `@axs/secciones/basicos`) y los tipos con `import type`, que se borran. El proxy tampoco las
 * trae: corre en cada pedido.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const ENTRADAS_PESADAS = new Set(["@axs/cms-client", "@axs/secciones", "zod"]);

const resolver = resolutorLocal(RAIZ, { alias: true });

function pesadasEn(alcanzados: Map<string, string>): string[] {
  return [...alcanzados].flatMap(([archivo, origen]) =>
    importacionesDeValor(leer(join(RAIZ, archivo)))
      .filter((modulo) => ENTRADAS_PESADAS.has(modulo))
      .map((modulo) => `${archivo} (desde ${origen}) importa «${modulo}»`),
  );
}

describe("lo que llega al navegador", () => {
  const alcanzados = alcanzadosDesde(RAIZ, archivosDeCliente(RAIZ, ["components", "lib", "app"]), resolver);

  it("hay componentes de cliente que mirar", () => {
    expect(alcanzados.has("components/LenisProvider.tsx")).toBe(true);
  });

  it("ningún archivo que llega al cliente importa las entradas pesadas como valor", () => {
    expect(pesadasEn(alcanzados)).toEqual([]);
  });
});

describe("lo que trae el proxy", () => {
  const delProxy = alcanzadosDesde(RAIZ, ["proxy.ts"], resolver);

  it("mira el proxy y lo que importa de la aplicación", () => {
    expect(delProxy.has("proxy.ts")).toBe(true);
    expect(delProxy.has("lib/host.ts")).toBe(true);
  });

  it("ni el proxy ni lo que importa traen las entradas pesadas", () => {
    expect(pesadasEn(delProxy)).toEqual([]);
  });
});
