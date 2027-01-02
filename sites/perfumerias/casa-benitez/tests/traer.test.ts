import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { carpetaTemporal, escribirDiapositiva, webp } from "./soporte/material";

/**
 * `pruebas/lujo/traer.mjs` (el script `lujo:traer`): copia el material de la carpeta compartida de Axs a `public/lujo/` y verifica
 * cada archivo contra `lib/lujo/material.sha256`, que escribió `armarManifiesto.mjs`. Si una suma no coincide, no copia nada.
 */

const SITIO = fileURLToPath(new URL("..", import.meta.url));
const ARMAR = join(SITIO, "pruebas", "lujo", "armarManifiesto.mjs");
const TRAER = join(SITIO, "pruebas", "lujo", "traer.mjs");

const temporales: string[] = [];
function temporal(prefijo: string): string {
  const carpeta = carpetaTemporal(prefijo);
  temporales.push(carpeta);
  return carpeta;
}
afterEach(() => {
  for (const carpeta of temporales.splice(0)) rmSync(carpeta, { recursive: true, force: true });
});

function correr(script: string, carpeta: string, sitio: string) {
  const corrida = spawnSync(process.execPath, [script, carpeta, "--sitio", sitio], { encoding: "utf8" });
  return { estado: corrida.status, salida: corrida.stdout, errores: corrida.stderr };
}

/** Un sitio de prueba con el manifiesto y las sumas de una diapositiva, armados por el script de verdad. */
function conUnaDiapositiva(): { material: string; sitio: string } {
  const material = temporal("material");
  escribirDiapositiva(material, "lapacho");
  const sitio = temporal("sitio");
  expect(correr(ARMAR, material, sitio).estado).toBe(0);
  return { material, sitio };
}

describe("traer.mjs", () => {
  it("con cada suma igual a la del manifiesto, copia el material a public/lujo/", () => {
    const { material, sitio } = conUnaDiapositiva();

    const { estado, salida } = correr(TRAER, material, sitio);

    expect(estado).toBe(0);
    expect(salida).toContain("8 archivos");
    for (const archivo of ["poster-1440.webp", "giro-1080.mp4", "salida-720.mp4"]) {
      expect(readFileSync(join(sitio, "public", "lujo", "lapacho", archivo))).toEqual(readFileSync(join(material, "lapacho", archivo)));
    }
  });

  it("traer rechaza un archivo con otra suma", () => {
    const { material, sitio } = conUnaDiapositiva();
    writeFileSync(join(material, "lapacho", "poster-720.webp"), webp(720, 50_001));

    const { estado, errores } = correr(TRAER, material, sitio);

    expect(estado).toBe(1);
    expect(errores).toContain("lapacho/poster-720.webp: tiene otra suma que la del manifiesto");
    // No copia nada, tampoco los que coinciden.
    expect(existsSync(join(sitio, "public", "lujo"))).toBe(false);
  });

  it("rechaza un archivo que falta y una línea de sumas que sale de la carpeta", () => {
    const { material, sitio } = conUnaDiapositiva();
    rmSync(join(material, "lapacho", "giro-720.mp4"));
    const sumas = join(sitio, "lib", "lujo", "material.sha256");
    writeFileSync(sumas, `${readFileSync(sumas, "utf8")}${"0".repeat(64)}  ../../.ssh/config\n`);

    const { estado, errores } = correr(TRAER, material, sitio);

    expect(estado).toBe(1);
    expect(errores).toContain("lapacho/giro-720.mp4: falta");
    expect(errores).toContain("una línea no tiene la forma");
    expect(existsSync(join(sitio, "public", "lujo"))).toBe(false);
  });

  it("sin material en el manifiesto (hasta la tarea 14) no hay nada que traer", () => {
    const sitio = temporal("sitio");
    mkdirSync(join(sitio, "lib", "lujo"), { recursive: true });
    copyFileSync(join(SITIO, "lib", "lujo", "material.sha256"), join(sitio, "lib", "lujo", "material.sha256"));
    const material = temporal("material");
    escribirDiapositiva(material, "lapacho");

    const { estado, salida } = correr(TRAER, material, sitio);

    expect(estado).toBe(0);
    expect(salida).toContain("no hay nada que traer");
    expect(existsSync(join(sitio, "public"))).toBe(false);
  });

  it("es el script lujo:traer del sitio", () => {
    const paquete = JSON.parse(readFileSync(join(SITIO, "package.json"), "utf8")) as { scripts: Record<string, string> };

    expect(paquete.scripts["lujo:traer"]).toBe("node pruebas/lujo/traer.mjs");
  });
});
