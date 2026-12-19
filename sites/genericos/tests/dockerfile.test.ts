import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * La imagen de la aplicación genérica (`Dockerfile`, copia ajustada del de Sabrina, D107) copia cada paquete del monorepo del que depende, directo o a través de otro: su
 * `package.json` en `deps` (para que `pnpm install` lo enlace) y su código en `builder` (para que `next build` lo
 * encuentre). Sin uno, `pnpm install` igual termina (deja un enlace roto) y el build falla en el primer import. El CI no
 * construye la imagen del sitio (D8): este test es lo que lo nota.
 */

const SITIO = fileURLToPath(new URL("..", import.meta.url));
const RAIZ = join(SITIO, "..", "..");
const DOCKERFILE = readFileSync(join(SITIO, "Dockerfile"), "utf8");

interface Paquete {
  name: string;
  dependencies?: Record<string, string>;
}

function leerPaquete(carpeta: string): Paquete {
  return JSON.parse(readFileSync(join(RAIZ, carpeta, "package.json"), "utf8")) as Paquete;
}

/** Los paquetes de `packages/`, por su nombre: `@axs/secciones` -> `packages/secciones`. */
const CARPETA_DE = new Map(
  readdirSync(join(RAIZ, "packages"), { withFileTypes: true })
    .filter((entrada) => entrada.isDirectory() && existsSync(join(RAIZ, "packages", entrada.name, "package.json")))
    .map((entrada) => [leerPaquete(`packages/${entrada.name}`).name, `packages/${entrada.name}`] as const),
);

/** Las carpetas de los paquetes del monorepo que el sitio necesita en producción, también los que piden ellos. */
function paquetesDelMonorepoDe(carpeta: string, vistos = new Set<string>()): Set<string> {
  for (const [nombre, version] of Object.entries(leerPaquete(carpeta).dependencies ?? {})) {
    const suya = CARPETA_DE.get(nombre);
    if (!version.startsWith("workspace:") || suya === undefined || vistos.has(suya)) continue;
    vistos.add(suya);
    paquetesDelMonorepoDe(suya, vistos);
  }
  return vistos;
}

describe("la imagen de la aplicación genérica", () => {
  const necesarios = [...paquetesDelMonorepoDe("sites/genericos")].sort();

  it("el sitio depende de paquetes del monorepo (si no, este test no mira nada)", () => {
    expect(necesarios).toEqual(expect.arrayContaining(["packages/cms-client", "packages/secciones"]));
  });

  it("copia el package.json de cada uno antes de instalar y su código antes de construir", () => {
    const faltan = necesarios.flatMap((carpeta) => [
      ...(DOCKERFILE.includes(`COPY ${carpeta}/package.json ${carpeta}/\n`) ? [] : [`${carpeta}/package.json en deps`]),
      ...(DOCKERFILE.includes(`COPY ${carpeta} ${carpeta}\n`) ? [] : [`${carpeta} en builder`]),
    ]);

    expect(faltan).toEqual([]);
  });

  it("construye la aplicación genérica, no otro sitio", () => {
    expect(DOCKERFILE).toContain("COPY sites/genericos/package.json sites/genericos/\n");
    expect(DOCKERFILE).toContain("COPY sites/genericos sites/genericos\n");
    expect(DOCKERFILE).toContain('pnpm --filter @axs/genericos build');
    expect(DOCKERFILE).not.toContain("sabrina");
  });
});
