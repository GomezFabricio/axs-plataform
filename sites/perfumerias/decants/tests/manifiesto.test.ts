import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { MOLDES } from "@axs/cms-client";
import { materialDePasarela, type ManifiestoDeLujo } from "@axs/secciones/lujo";
import { afterEach, describe, expect, it } from "vitest";
import { MANIFIESTO } from "@/lib/lujo/manifiesto";
import { leerMp4, leerWebp } from "../pruebas/lujo/material.mjs";
import { carpetaTemporal, escribirDiapositiva, mp4, webp } from "./soporte/material";

/**
 * El manifiesto del material de lujo (diseño del sitio de decants, sección 18, y DP12) y el script que lo escribe,
 * `pruebas/lujo/armarManifiesto.mjs`, copiado de Casa Benítez (D18, D36) con tres cambios: solo la pasarela (la secuencia del
 * producto estrella no la arma este script), los tramos con las duraciones de la tabla de la sección 18 y el cuadro de inicio
 * opcional. El material no está en git: hasta la tarea 18, que lo filma, el manifiesto está vacío y las dos secciones de lujo que el
 * molde ofrece (D4 del rediseño de los sitios) se dibujan en su versión estática.
 */

const SITIO = fileURLToPath(new URL("..", import.meta.url));
const SCRIPT = join(SITIO, "pruebas", "lujo", "armarManifiesto.mjs");
const PRUEBA_DEL_PAQUETE = join(SITIO, "..", "..", "..", "packages", "secciones", "pruebas", "lujo", "prueba");
// Las claves del molde son provisorias hasta la tarea 18 (DP12, D4 del rediseño): las botellas que el cliente elija las reemplazan.
const CLAVES_DEL_MOLDE = MOLDES.decants.material?.pasarelaDeProductos ?? [];

const temporales: string[] = [];
function temporal(prefijo: string): string {
  const carpeta = carpetaTemporal(prefijo);
  temporales.push(carpeta);
  return carpeta;
}
afterEach(() => {
  for (const carpeta of temporales.splice(0)) rmSync(carpeta, { recursive: true, force: true });
});

/** Corre el script como lo corre Axs, con un sitio de prueba para no tocar el de verdad. */
function armar(carpeta: string, sitio: string) {
  const corrida = spawnSync(process.execPath, [SCRIPT, carpeta, "--sitio", sitio], { encoding: "utf8" });
  return { estado: corrida.status, salida: corrida.stdout, errores: corrida.stderr };
}

/** Tres diapositivas de prueba, cada una con el material completo; con `conInicio`, también con su cuadro de inicio. */
function materialCompleto({ conInicio = false }: { conInicio?: boolean } = {}): string {
  const carpeta = temporal("material");
  for (const clave of ["botella-uno", "botella-dos", "botella-tres"]) escribirDiapositiva(carpeta, clave, { conInicio });
  return carpeta;
}

/** El manifiesto que escribió el script, como objeto. */
function leerManifiesto(sitio: string): ManifiestoDeLujo {
  const escrito = readFileSync(join(sitio, "lib", "lujo", "manifiesto.ts"), "utf8");
  return JSON.parse(escrito.slice(escrito.indexOf("= ") + 2, escrito.lastIndexOf(";"))) as ManifiestoDeLujo;
}

/** Las claves de un manifiesto que no son de la pasarela del molde, o que tienen el material de la otra sección. */
function clavesQueNoSonDelMolde(manifiesto: ManifiestoDeLujo): string[] {
  return Object.keys(manifiesto).filter((clave) => !CLAVES_DEL_MOLDE.includes(clave) || materialDePasarela(manifiesto, clave) === null);
}

describe("el manifiesto del sitio", () => {
  it("está vacío hasta la tarea 18, y toda clave que tenga es de la pasarela del molde", () => {
    expect(MANIFIESTO).toEqual({});
    expect(clavesQueNoSonDelMolde(MANIFIESTO)).toEqual([]);
    // El detector ve las dos: una clave que el molde no lista y la secuencia puesta en una clave de la pasarela.
    const secuencia = { tipo: "secuencia", poster: { grande: "a", chico: "b" }, cuadros: { grande: ["c"], chico: ["d"] } } as const;
    expect(clavesQueNoSonDelMolde({ inventada: secuencia })).toEqual(["inventada"]);
  });

  it("las sumas del material van con el manifiesto: vacías mientras el manifiesto esté vacío", () => {
    expect(readFileSync(join(SITIO, "lib", "lujo", "material.sha256"), "utf8").trim()).toBe("");
  });

  it("el material no entra a git: public/lujo/ va en el .gitignore del sitio", () => {
    expect(readFileSync(join(SITIO, ".gitignore"), "utf8").split("\n")).toContain("public/lujo/");
  });
});

describe("cómo lee el script los encabezados", () => {
  it("lee el tamaño y la duración del material de prueba del paquete (hecho con ffmpeg y cwebp)", () => {
    expect(leerWebp(readFileSync(join(PRUEBA_DEL_PAQUETE, "poster-1440.webp")))).toEqual({ ancho: 1440, alto: 1440 });
    const giro = leerMp4(readFileSync(join(PRUEBA_DEL_PAQUETE, "giro-1080.mp4")));
    expect(giro).toMatchObject({ ancho: 1080, alto: 1080, codec: "avc1", audio: false, indiceAdelante: true });
    expect(giro!.segundos).toBeCloseTo(1, 1);
  });

  it("lee lo mismo de los archivos de prueba de estos tests", () => {
    expect(leerWebp(webp(1080))).toEqual({ ancho: 1080, alto: 1080 });
    expect(leerMp4(mp4(720, { segundos: 3 }))).toEqual({ segundos: 3, ancho: 720, alto: 720, codec: "avc1", audio: false, indiceAdelante: true });
    expect(leerMp4(mp4(720, { audio: true, indiceAdelante: false, codec: "hvc1" }))).toMatchObject({ audio: true, indiceAdelante: false, codec: "hvc1" });
    expect(leerWebp(Buffer.from("no es un webp"))).toBeNull();
    expect(leerMp4(Buffer.from("no es un mp4"))).toBeNull();
  });
});

describe("armarManifiesto.mjs", () => {
  it("con el material completo escribe el manifiesto y las sumas: sin cuadro de inicio, la diapositiva no lo trae", () => {
    const sitio = temporal("sitio");
    const { estado, errores } = armar(materialCompleto(), sitio);

    expect(errores).toBe("");
    expect(estado).toBe(0);
    const manifiesto = leerManifiesto(sitio);
    expect(Object.keys(manifiesto)).toEqual(["botella-dos", "botella-tres", "botella-uno"]);
    // Las rutas son relativas a /lujo/ y llevan la versión de su contenido, así el navegador las guarda sin miedo a una vieja.
    const material = materialDePasarela(manifiesto, "botella-uno")!;
    expect(material.giro.grande).toMatch(/^botella-uno\/giro-1080\.mp4\?v=[0-9a-f]{12}$/);
    expect(material.poster.chico).toMatch(/^botella-uno\/poster-720\.webp\?v=[0-9a-f]{12}$/);
    expect(material).not.toHaveProperty("inicio");
    // Una suma por archivo: 8 por diapositiva.
    const sumas = readFileSync(join(sitio, "lib", "lujo", "material.sha256"), "utf8").trim().split("\n");
    expect(sumas).toHaveLength(3 * 8);
    expect(sumas[0]).toMatch(/^[0-9a-f]{64} {2}botella-dos\/entrada-1080\.mp4$/);
  });

  it("armarManifiesto acepta el inicio: lo escribe en el manifiesto, con su versión, y suma sus dos archivos a las sumas", () => {
    const sitio = temporal("sitio");
    const { errores, estado } = armar(materialCompleto({ conInicio: true }), sitio);

    expect(errores).toBe("");
    expect(estado).toBe(0);
    const material = materialDePasarela(leerManifiesto(sitio), "botella-dos")!;
    expect(material.inicio).toEqual({
      grande: expect.stringMatching(/^botella-dos\/inicio-1440\.webp\?v=[0-9a-f]{12}$/),
      chico: expect.stringMatching(/^botella-dos\/inicio-720\.webp\?v=[0-9a-f]{12}$/),
    });
    // El póster sigue siendo otro archivo: el inicio no lo reemplaza.
    expect(material.poster.grande).toMatch(/^botella-dos\/poster-1440\.webp/);
    const sumas = readFileSync(join(sitio, "lib", "lujo", "material.sha256"), "utf8").trim().split("\n");
    expect(sumas).toHaveLength(3 * 10);
    expect(sumas.filter((linea) => linea.includes("/inicio-"))).toHaveLength(6);
  });

  it("armarManifiesto rechaza un cuadro de inicio de más peso que el presupuesto, o con otra medida, o con un solo tamaño", () => {
    const carpeta = materialCompleto({ conInicio: true });
    writeFileSync(join(carpeta, "botella-uno", "inicio-1440.webp"), webp(1440, 190_000));
    writeFileSync(join(carpeta, "botella-uno", "inicio-720.webp"), webp(720, 71_000));
    writeFileSync(join(carpeta, "botella-dos", "inicio-720.webp"), webp(1080, 40_000));
    rmSync(join(carpeta, "botella-tres", "inicio-720.webp"));
    const sitio = temporal("sitio");

    const { estado, errores } = armar(carpeta, sitio);

    expect(estado).toBe(1);
    for (const falta of [
      "botella-uno/inicio-1440.webp: pesa 190 KB y el presupuesto es de 180 KB",
      "botella-uno/inicio-720.webp: pesa 71 KB y el presupuesto es de 70 KB",
      "botella-dos/inicio-720.webp: mide 1080 × 1080 y tiene que medir 720 × 720",
      "botella-tres/inicio-720.webp: falta (el cuadro de inicio lleva los dos tamaños o ninguno)",
    ]) {
      expect(errores, falta).toContain(falta);
    }
    // Con una falta no escribe nada.
    expect(() => readFileSync(join(sitio, "lib", "lujo", "manifiesto.ts"))).toThrow();
  });

  it("rechaza lo que no cumple: nombres, tamaños, duración, códec, audio, faststart y presupuestos", () => {
    const carpeta = materialCompleto();
    const uno = join(carpeta, "botella-uno");
    // Las duraciones son las de la tabla de la sección 18: entrada de 0,8 a 1 s, tramo central de hasta 3,6 s y salida de 0,6 a 1 s.
    writeFileSync(join(uno, "entrada-1080.mp4"), mp4(1080, { segundos: 1.2, bytes: 100_000 }));
    writeFileSync(join(uno, "giro-1080.mp4"), mp4(1080, { segundos: 4, bytes: 500_000 }));
    writeFileSync(join(uno, "giro-720.mp4"), mp4(720, { segundos: 3, audio: true, indiceAdelante: false, codec: "hvc1" }));
    writeFileSync(join(uno, "salida-720.mp4"), mp4(720, { segundos: 0.5, bytes: 20_000 }));
    writeFileSync(join(uno, "entrada-720.mp4"), mp4(720, { segundos: 0.9, bytes: 300_000 }));
    writeFileSync(join(uno, "poster-1440.webp"), webp(1200, 190_000));
    writeFileSync(join(uno, "Poster.png"), "");
    mkdirSync(join(uno, "grande"));
    mkdirSync(join(carpeta, "Mal Nombre"));

    const { estado, errores } = armar(carpeta, temporal("sitio"));

    expect(estado).toBe(1);
    for (const falta of [
      "botella-uno/entrada-1080.mp4: dura 1.20 s y tiene que durar de 0.8 a 1 s",
      "botella-uno/giro-1080.mp4: dura 4.00 s y tiene que durar de 1.5 a 3.6 s",
      "botella-uno/salida-720.mp4: dura 0.50 s y tiene que durar de 0.6 a 1 s",
      "botella-uno/giro-720.mp4: el video tiene que ser H.264 (avc1), y es hvc1",
      "botella-uno/giro-720.mp4: tiene audio, y va sin audio",
      "botella-uno/giro-720.mp4: el índice va al final; codificalo con +faststart",
      "botella-uno/entrada-720.mp4: va a 2.67 Mb/s y el presupuesto es de 1.2 Mb/s",
      "botella-uno/poster-1440.webp: mide 1200 × 1200 y tiene que medir 1440 × 1440",
      "botella-uno/poster-1440.webp: pesa 190 KB y el presupuesto es de 180 KB",
      "botella-uno/Poster.png: sobra",
      "botella-uno/grande: sobra",
      "Mal Nombre: no es una clave de material",
    ]) {
      expect(errores, falta).toContain(falta);
    }
  });

  it("los tramos de la sección 18 en sus límites pasan: 1 s de entrada, 3,6 s de tramo central y 1 s de salida, que suman 4,6 s", () => {
    const carpeta = temporal("limites");
    escribirDiapositiva(carpeta, "botella-uno");
    for (const [tramo, segundos] of [["entrada", 1], ["giro", 3.6], ["salida", 1]] as const) {
      writeFileSync(join(carpeta, "botella-uno", `${tramo}-1080.mp4`), mp4(1080, { segundos, bytes: Math.round((segundos * 2_000_000) / 8) }));
      writeFileSync(join(carpeta, "botella-uno", `${tramo}-720.mp4`), mp4(720, { segundos, bytes: Math.round((segundos * 1_000_000) / 8) }));
    }

    const { estado, errores } = armar(carpeta, temporal("sitio"));

    expect(errores).toBe("");
    expect(estado).toBe(0);
  });

  it("una carpeta sin material, o que no existe, no arma nada", () => {
    expect(armar(temporal("vacia"), temporal("sitio")).estado).toBe(1);
    expect(armar(join(temporal("nada"), "no-existe"), temporal("sitio")).estado).toBe(1);
  });
});
