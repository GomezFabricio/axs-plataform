import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { archivosDe } from "@axs/secciones/guardias";
import { describe, expect, it } from "vitest";

/**
 * El alta no usa cookies del CMS y el CORS del CMS nunca permite credenciales (D59): todo pedido del sitio hacia el CMS va con
 * `credentials: "omit"`. `cms-client` ya lo hace en cada función; esto cuida que el sitio no escriba un `fetch` propio que lo cambie.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));

describe("los pedidos del sitio hacia el CMS", () => {
  it("ningún archivo del sitio manda credenciales: no hay `credentials` distinto de \"omit\"", () => {
    const hallados = ["app", "components", "lib"]
      .flatMap((carpeta) => archivosDe(join(RAIZ, carpeta), [".ts", ".tsx"]))
      .flatMap((archivo) =>
        [...readFileSync(archivo, "utf8").matchAll(/credentials\s*:\s*([^,}\s]+)/g)].filter((coincidencia) => coincidencia[1] !== '"omit"').map((coincidencia) => `${relative(RAIZ, archivo)}: ${coincidencia[0]}`),
      );

    expect(hallados).toEqual([]);
  });
});
