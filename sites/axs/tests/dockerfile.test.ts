import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { archivosDe } from "@axs/secciones/guardias";
import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

/**
 * Copiado de `sites/perfumerias/decants/tests/dockerfile.test.ts` (tarea 12, D109), con lo propio de este sitio.
 *
 * La imagen del sitio (`Dockerfile`) copia cada paquete del monorepo del que depende, directo o a través de otro: su `package.json` en
 * `deps` (para que `pnpm install` lo enlace) y su código en `builder` (para que `next build` lo encuentre). Sin uno, `pnpm install` igual
 * termina (deja un enlace roto) y el build falla en el primer import. El CI no construye la imagen del sitio (D8): este test es lo que lo
 * nota. Nada de esto corre Docker: se lee el archivo.
 */

const SITIO = fileURLToPath(new URL("..", import.meta.url));
const RAIZ = join(SITIO, "..", "..");
const CARPETA_DEL_SITIO = relative(RAIZ, SITIO).split("\\").join("/").replace(/\/$/, "");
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

/**
 * Los archivos de fuera del sitio y de sus paquetes que importa algún `.ts` o `.tsx` del sitio con una ruta relativa. `next build` revisa
 * los tipos de todo lo que incluye el `tsconfig.json`, los tests también: si uno falta en la imagen, el build falla.
 */
function importadosDeAfuera(): string[] {
  const importados = archivosDe(SITIO, [".ts", ".tsx"])
    .filter((archivo) => !archivo.includes(`${join("node_modules")}`) && !archivo.includes(join(".next")))
    .flatMap((archivo) =>
      [...readFileSync(archivo, "utf8").matchAll(/from\s+"(\.{1,2}\/[^"]+)"/g)].map(([, camino]) => relative(RAIZ, resolve(dirname(archivo), camino!)).split("\\").join("/")),
    )
    .filter((camino) => !camino.startsWith(`${CARPETA_DEL_SITIO}/`));
  return [...new Set(importados)].sort();
}

describe("la imagen del sitio", () => {
  const necesarios = [...paquetesDelMonorepoDe(CARPETA_DEL_SITIO)].sort();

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

  it("copia los archivos de fuera del sitio que importa un .ts del sitio, porque el build revisa sus tipos", () => {
    const deAfuera = importadosDeAfuera();
    // Hoy, la lista de las capturas de la carga (`tests/ejemplos.test.ts`, D86): sin importaciones, así no arrastra Payload.
    expect(deAfuera.length).toBeGreaterThan(0);
    const faltan = deAfuera.filter((camino) => {
      const archivo = existsSync(join(RAIZ, `${camino}.ts`)) ? `${camino}.ts` : camino;
      return !DOCKERFILE.includes(`COPY ${archivo} ${dirname(archivo)}/\n`);
    });

    expect(faltan).toEqual([]);
  });

  it("instala y construye este sitio, y arranca el servidor autónomo con sus archivos estáticos", () => {
    expect(DOCKERFILE).toContain(`COPY ${CARPETA_DEL_SITIO}/package.json ${CARPETA_DEL_SITIO}/\n`);
    expect(DOCKERFILE).toContain('RUN pnpm install --frozen-lockfile --filter "@axs/sitio-axs..."');
    expect(DOCKERFILE).toContain("RUN pnpm --filter @axs/sitio-axs build");
    expect(DOCKERFILE).toContain(`/repo/${CARPETA_DEL_SITIO}/.next/standalone ./`);
    expect(DOCKERFILE).toContain(`/repo/${CARPETA_DEL_SITIO}/.next/static ./${CARPETA_DEL_SITIO}/.next/static`);
    expect(DOCKERFILE).toContain(`WORKDIR /app/${CARPETA_DEL_SITIO}`);
    expect(DOCKERFILE).toMatch(/^USER node$/m);
    // La carpeta `public/` se copia solo si existe: un COPY de una carpeta que no está corta el build de la imagen.
    expect(DOCKERFILE.includes(`/${CARPETA_DEL_SITIO}/public`)).toBe(existsSync(join(SITIO, "public")));
  });

  it("dice que el build necesita el CMS y no trae nada del material de lujo de decants (D47)", () => {
    expect(DOCKERFILE).toMatch(/^# .*el build necesita el CMS/im);
    expect(DOCKERFILE).toMatch(/^ARG URL_DEL_CMS$/m);
    expect(DOCKERFILE).toMatch(/^ARG NEXT_PUBLIC_URL_DEL_CMS$/m);
    // En las instrucciones; los comentarios lo nombran para decir que no está.
    const instrucciones = DOCKERFILE.split("\n").filter((linea) => !linea.startsWith("#"));
    expect(instrucciones.filter((linea) => /lujo/i.test(linea))).toEqual([]);
  });

  it("no enciende el permiso de las fotos de un CMS local, que es solo para medir (D89)", () => {
    expect(DOCKERFILE).not.toContain("OPTIMIZAR_FOTOS_DEL_CMS_LOCAL");
    expect(DOCKERFILE).not.toContain("dangerouslyAllowLocalIP");
  });

  it("next.config arma el servidor autónomo, con el rastreo de archivos desde la raíz del monorepo", () => {
    expect(nextConfig.output).toBe("standalone");
    expect(resolve(nextConfig.outputFileTracingRoot ?? "")).toBe(resolve(RAIZ));
  });
});
