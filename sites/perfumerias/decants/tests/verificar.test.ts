import { spawnSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { carpetaTemporal, escribirDiapositiva, escribirGiro, webm, webp } from "./soporte/material";

/**
 * `pruebas/lujo/verificar.mjs`, que es el primer paso del script `build` del sitio (también el del `Dockerfile`): comprueba que `public/lujo/`
 * tenga cada archivo de `lib/lujo/material.sha256` con su suma. Sin eso, un build hecho después de `armarManifiesto` y antes de `traer`
 * serviría los bytes viejos con la dirección nueva, que el navegador guarda un año (D68).
 */

const SITIO = fileURLToPath(new URL("..", import.meta.url));
const ARMAR = join(SITIO, "pruebas", "lujo", "armarManifiesto.mjs");
const TRAER = join(SITIO, "pruebas", "lujo", "traer.mjs");
const VERIFICAR = join(SITIO, "pruebas", "lujo", "verificar.mjs");

const temporales: string[] = [];
function temporal(prefijo: string): string {
  const carpeta = carpetaTemporal(prefijo);
  temporales.push(carpeta);
  return carpeta;
}
afterEach(() => {
  for (const carpeta of temporales.splice(0)) rmSync(carpeta, { recursive: true, force: true });
});

function correr(...argumentos: string[]) {
  const corrida = spawnSync(process.execPath, argumentos, { encoding: "utf8" });
  return { estado: corrida.status, salida: corrida.stdout, errores: corrida.stderr };
}

/** Un sitio de prueba con el manifiesto de una diapositiva y su material ya traído a `public/lujo/`. */
function conElMaterialTraido(): string {
  const material = temporal("material");
  escribirDiapositiva(material, "botella-uno");
  const sitio = temporal("sitio");
  expect(correr(ARMAR, material, "--sitio", sitio).estado).toBe(0);
  expect(correr(TRAER, material, "--sitio", sitio).estado).toBe(0);
  return sitio;
}

describe("verificar.mjs, antes del build", () => {
  it("con cada archivo de public/lujo/ igual a su suma, deja construir", () => {
    const { estado, salida } = correr(VERIFICAR, "--sitio", conElMaterialTraido());

    expect(estado).toBe(0);
    expect(salida).toContain("8 archivos");
  });

  it("si falta un archivo en public/lujo/, frena el build y dice cuál y qué correr", () => {
    const sitio = conElMaterialTraido();
    rmSync(join(sitio, "public", "lujo", "botella-uno", "giro-720.mp4"));

    const { estado, errores } = correr(VERIFICAR, "--sitio", sitio);

    expect(estado).toBe(1);
    expect(errores).toContain("botella-uno/giro-720.mp4: falta en public/lujo/");
    expect(errores).toContain("lujo:traer");
  });

  it("si un archivo de public/lujo/ tiene otra suma (material viejo), frena el build", () => {
    const sitio = conElMaterialTraido();
    writeFileSync(join(sitio, "public", "lujo", "botella-uno", "poster-720.webp"), webp(720, 50_001));

    const { estado, errores } = correr(VERIFICAR, "--sitio", sitio);

    expect(estado).toBe(1);
    expect(errores).toContain("botella-uno/poster-720.webp: tiene otra suma que la del manifiesto");
  });

  it("con un giro, comprueba sus ocho archivos: uno que falta o que tiene otra suma frena el build", () => {
    const material = temporal("material");
    escribirGiro(material, "afnan-9pm");
    const sitio = temporal("sitio");
    expect(correr(ARMAR, material, "--sitio", sitio).estado).toBe(0);
    expect(correr(TRAER, material, "--sitio", sitio).estado).toBe(0);
    expect(correr(VERIFICAR, "--sitio", sitio).salida).toContain("8 archivos");

    rmSync(join(sitio, "public", "lujo", "afnan-9pm", "final-1080.webp"));
    writeFileSync(join(sitio, "public", "lujo", "afnan-9pm", "bucle-1080.webm"), webm(300_001));
    const { estado, errores } = correr(VERIFICAR, "--sitio", sitio);

    expect(estado).toBe(1);
    expect(errores).toContain("afnan-9pm/final-1080.webp: falta en public/lujo/");
    expect(errores).toContain("afnan-9pm/bucle-1080.webm: tiene otra suma que la del manifiesto");
  });

  it("sin material en el manifiesto (como hoy, hasta la tarea 18) deja construir, haya o no public/lujo/", () => {
    const sitio = temporal("sitio");
    mkdirSync(join(sitio, "lib", "lujo"), { recursive: true });
    copyFileSync(join(SITIO, "lib", "lujo", "material.sha256"), join(sitio, "lib", "lujo", "material.sha256"));

    const { estado, salida } = correr(VERIFICAR, "--sitio", sitio);

    expect(estado).toBe(0);
    expect(salida).toContain("no tiene material");
  });

  it("el script build de la imagen de Docker y de quien construye a mano empieza por la verificación", () => {
    const paquete = JSON.parse(readFileSync(join(SITIO, "package.json"), "utf8")) as { scripts: Record<string, string> };
    const dockerfile = readFileSync(join(SITIO, "Dockerfile"), "utf8");

    // La verificación va dentro de `build` (lo que corre el Dockerfile) y no en un `prebuild`: así no depende del ajuste `enable-pre-post-scripts` de pnpm.
    expect(paquete.scripts["build"]).toMatch(/^node pruebas\/lujo\/verificar\.mjs && /);
    expect(paquete.scripts["prebuild"]).toBeUndefined();
    expect(dockerfile).toContain("RUN pnpm --filter @axs/decants build\n");
    expect(dockerfile).toContain("COPY sites/perfumerias/decants sites/perfumerias/decants\n");
  });

  /** Corre el script `build` tal como está en el `package.json`, en una copia del sitio y con un `next` que solo deja una marca. */
  function correrElBuild(sitio: string): { estado: number | null; llegoANext: boolean } {
    const paquete = JSON.parse(readFileSync(join(SITIO, "package.json"), "utf8")) as { scripts: Record<string, string> };
    cpSync(join(SITIO, "pruebas", "lujo"), join(sitio, "pruebas", "lujo"), { recursive: true });
    const bin = temporal("bin");
    const marca = join(bin, "next-corrio");
    writeFileSync(join(bin, "next"), `#!/bin/sh\ntouch "${marca}"\n`, { mode: 0o755 });
    const corrida = spawnSync("sh", ["-c", paquete.scripts["build"]!], { cwd: sitio, encoding: "utf8", env: { ...process.env, PATH: `${bin}:${process.env["PATH"]}` } });
    return { estado: corrida.status, llegoANext: existsSync(marca) };
  }

  it("el script build frena antes de next con el material que no es el del manifiesto, y sigue con el que sí", () => {
    const sitio = conElMaterialTraido();
    expect(correrElBuild(sitio)).toEqual({ estado: 0, llegoANext: true });

    rmSync(join(sitio, "public", "lujo", "botella-uno", "giro-720.mp4"));
    expect(correrElBuild(sitio)).toEqual({ estado: 1, llegoANext: false });
  });
});
