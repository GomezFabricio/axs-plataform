import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { MOLDES } from "@axs/cms-client";
import { materialDePasarela, materialDeSecuencia, type ManifiestoDeLujo } from "@axs/secciones/lujo";
import { afterEach, describe, expect, it } from "vitest";
import { MANIFIESTO } from "@/lib/lujo/manifiesto";
import { leerMp4, leerWebp } from "../pruebas/lujo/material.mjs";
import { carpetaTemporal, escribirDiapositiva, escribirSecuencia, mp4, webp } from "./soporte/material";

/**
 * El manifiesto del material de lujo (diseño del molde de perfumerías, sección 12, y DP7) y el script que lo escribe,
 * `pruebas/lujo/armarManifiesto.mjs`. El material no está en git: hasta la tarea 14 el manifiesto está vacío y las dos secciones de
 * lujo quedan en su versión estática, con las fotos del CMS.
 */

const SITIO = fileURLToPath(new URL("..", import.meta.url));
const SCRIPT = join(SITIO, "pruebas", "lujo", "armarManifiesto.mjs");
const PRUEBA_DEL_PAQUETE = join(SITIO, "..", "..", "..", "packages", "secciones", "pruebas", "lujo", "prueba");
const MATERIAL = MOLDES.casaBenitez.material!;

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

/** La pasarela y la secuencia del molde, todas con su material. */
function materialCompleto(): string {
  const carpeta = temporal("material");
  for (const clave of MATERIAL.pasarelaDeProductos ?? []) escribirDiapositiva(carpeta, clave);
  for (const clave of MATERIAL.productoEstrella ?? []) escribirSecuencia(carpeta, clave);
  return carpeta;
}

/** Las claves de un manifiesto que no son del molde o que tienen el material de la otra sección. */
function clavesQueNoSonDelMolde(manifiesto: ManifiestoDeLujo): string[] {
  return Object.keys(manifiesto).filter((clave) => {
    const deLaPasarela = (MATERIAL.pasarelaDeProductos ?? []).includes(clave) && materialDePasarela(manifiesto, clave) !== null;
    const deLaEstrella = (MATERIAL.productoEstrella ?? []).includes(clave) && materialDeSecuencia(manifiesto, clave) !== null;
    return !deLaPasarela && !deLaEstrella;
  });
}

describe("el manifiesto del sitio", () => {
  it("cada clave de material del molde tiene entrada en el manifiesto o el sitio cae a la estática", () => {
    // Una clave sin material de su tipo es una sección que se dibuja estática (los tests de la pasarela y del producto estrella del
    // paquete lo prueban). Con el manifiesto vacío, todas caen.
    const conMaterial = [
      ...(MATERIAL.pasarelaDeProductos ?? []).filter((clave) => materialDePasarela(MANIFIESTO, clave) !== null),
      ...(MATERIAL.productoEstrella ?? []).filter((clave) => materialDeSecuencia(MANIFIESTO, clave) !== null),
    ];
    const caenALaEstatica = [...(MATERIAL.pasarelaDeProductos ?? []), ...(MATERIAL.productoEstrella ?? [])].filter((clave) => !conMaterial.includes(clave));

    expect(conMaterial.length + caenALaEstatica.length).toBe(6);
    expect(MANIFIESTO).toEqual({});
    expect(caenALaEstatica).toEqual(["ambar-zarqa", "midad-noir", "patio-de-azahar", "lapacho", "monte-adentro", "lapacho-secuencia"]);
  });

  it("no tiene claves que el molde no lista, ni una clave con el material de la otra sección", () => {
    expect(clavesQueNoSonDelMolde(MANIFIESTO)).toEqual([]);
    // El detector ve las dos: una clave inventada y la secuencia puesta en una clave de la pasarela.
    const secuencia = { tipo: "secuencia", poster: { grande: "a", chico: "b" }, cuadros: { grande: ["c"], chico: ["d"] } } as const;
    expect(clavesQueNoSonDelMolde({ inventada: secuencia, lapacho: secuencia })).toEqual(["inventada", "lapacho"]);
  });

  it("las sumas del material van con el manifiesto: vacías mientras el manifiesto esté vacío", () => {
    const sumas = readFileSync(join(SITIO, "lib", "lujo", "material.sha256"), "utf8");

    expect(sumas.trim()).toBe("");
  });

  it("el material no entra a git: public/lujo/ va en el .gitignore del sitio", () => {
    expect(readFileSync(join(SITIO, ".gitignore"), "utf8").split("\n")).toContain("public/lujo/");
  });
});

describe("cómo lee el script los encabezados", () => {
  it("lee el tamaño y la duración del material de prueba del paquete (hecho con ffmpeg y cwebp)", () => {
    expect(leerWebp(readFileSync(join(PRUEBA_DEL_PAQUETE, "poster-1440.webp")))).toEqual({ ancho: 1440, alto: 1440 });
    expect(leerWebp(readFileSync(join(PRUEBA_DEL_PAQUETE, "poster-720.webp")))).toEqual({ ancho: 720, alto: 720 });
    const giro = leerMp4(readFileSync(join(PRUEBA_DEL_PAQUETE, "giro-1080.mp4")));
    expect(giro).toMatchObject({ ancho: 1080, alto: 1080, codec: "avc1", audio: false, indiceAdelante: true });
    expect(giro!.segundos).toBeCloseTo(1, 1);
    expect(leerMp4(readFileSync(join(PRUEBA_DEL_PAQUETE, "giro-720.mp4")))).toMatchObject({ ancho: 720, alto: 720 });
  });

  it("lee lo mismo de los archivos de prueba de estos tests", () => {
    expect(leerWebp(webp(1080))).toEqual({ ancho: 1080, alto: 1080 });
    expect(leerMp4(mp4(720, { segundos: 5 }))).toEqual({ segundos: 5, ancho: 720, alto: 720, codec: "avc1", audio: false, indiceAdelante: true });
    expect(leerMp4(mp4(720, { audio: true, indiceAdelante: false, codec: "hvc1" }))).toMatchObject({ audio: true, indiceAdelante: false, codec: "hvc1" });
    expect(leerWebp(Buffer.from("no es un webp"))).toBeNull();
    expect(leerMp4(Buffer.from("no es un mp4"))).toBeNull();
  });
});

describe("armarManifiesto.mjs", () => {
  it("con el material completo escribe el manifiesto y las sumas, y el manifiesto es del molde", async () => {
    const sitio = temporal("sitio");
    const { estado, errores } = armar(materialCompleto(), sitio);

    expect(errores).toBe("");
    expect(estado).toBe(0);
    const escrito = readFileSync(join(sitio, "lib", "lujo", "manifiesto.ts"), "utf8");
    const manifiesto = JSON.parse(escrito.slice(escrito.indexOf("= ") + 2, escrito.lastIndexOf(";"))) as ManifiestoDeLujo;
    expect(Object.keys(manifiesto).sort()).toEqual([...(MATERIAL.pasarelaDeProductos ?? []), ...(MATERIAL.productoEstrella ?? [])].sort());
    expect(clavesQueNoSonDelMolde(manifiesto)).toEqual([]);
    // Las rutas son relativas a /lujo/ y llevan la versión de su contenido, así el navegador las guarda sin miedo a una vieja.
    expect(materialDePasarela(manifiesto, "lapacho")?.giro.grande).toMatch(/^lapacho\/giro-1080\.mp4\?v=[0-9a-f]{12}$/);
    const secuencia = materialDeSecuencia(manifiesto, "lapacho-secuencia")!;
    expect(secuencia.cuadros.grande).toHaveLength(120);
    expect(secuencia.cuadros.chico).toHaveLength(90);
    expect(secuencia.cuadros.chico[0]).toMatch(/^lapacho-secuencia\/chico\/001\.webp\?v=/);
    // Una suma por archivo: 8 por diapositiva y 2 pósters y 210 cuadros de la secuencia.
    const sumas = readFileSync(join(sitio, "lib", "lujo", "material.sha256"), "utf8").trim().split("\n");
    expect(sumas).toHaveLength(5 * 8 + 2 + 210);
    expect(sumas[0]).toMatch(/^[0-9a-f]{64} {2}ambar-zarqa\/entrada-1080\.mp4$/);
  });

  it("armarManifiesto rechaza un cuadro de más peso que el presupuesto", () => {
    const carpeta = materialCompleto();
    writeFileSync(join(carpeta, "lapacho-secuencia", "chico", "045.webp"), webp(720, 26_000));
    const sitio = temporal("sitio");

    const { estado, errores } = armar(carpeta, sitio);

    expect(estado).toBe(1);
    expect(errores).toContain("lapacho-secuencia/chico/045.webp: pesa 26 KB y el presupuesto de un cuadro es de 25 KB");
    // Con una falta no escribe nada.
    expect(() => readFileSync(join(sitio, "lib", "lujo", "manifiesto.ts"))).toThrow();
  });

  it("rechaza lo que no cumple: nombres, cuadros, tamaños, duración, códec, audio, faststart y presupuestos", () => {
    const carpeta = materialCompleto();
    const lapacho = join(carpeta, "lapacho");
    writeFileSync(join(lapacho, "giro-1080.mp4"), mp4(1080, { segundos: 3 }));
    writeFileSync(join(lapacho, "giro-720.mp4"), mp4(720, { segundos: 5, audio: true, indiceAdelante: false, codec: "hvc1" }));
    writeFileSync(join(lapacho, "entrada-720.mp4"), mp4(720, { segundos: 1.4, bytes: 300_000 }));
    writeFileSync(join(lapacho, "poster-1440.webp"), webp(1200, 190_000));
    writeFileSync(join(lapacho, "Poster.png"), "");
    rmSync(join(carpeta, "lapacho-secuencia", "grande", "120.webp"));
    writeFileSync(join(carpeta, "lapacho-secuencia", "grande", "121.webp"), webp(1080, 30_000));
    writeFileSync(join(carpeta, "lapacho-secuencia", "chico", "001.webp"), webp(1080, 20_000));
    mkdirSync(join(carpeta, "Mal Nombre"));

    const { estado, errores } = armar(carpeta, temporal("sitio"));

    expect(estado).toBe(1);
    for (const falta of [
      "lapacho/giro-1080.mp4: dura 3.00 s y tiene que durar de 4 a 6 s",
      "lapacho/giro-720.mp4: el video tiene que ser H.264 (avc1), y es hvc1",
      "lapacho/giro-720.mp4: tiene audio, y va sin audio",
      "lapacho/giro-720.mp4: el índice va al final; codificalo con +faststart",
      "lapacho/entrada-720.mp4: va a 1.71 Mb/s y el presupuesto es de 1.2 Mb/s",
      "lapacho/poster-1440.webp: mide 1200 × 1200 y tiene que medir 1440 × 1440",
      "lapacho/poster-1440.webp: pesa 190 KB y el presupuesto es de 180 KB",
      "lapacho/Poster.png: sobra",
      "lapacho-secuencia/grande/121.webp: sobra",
      "lapacho-secuencia/grande/120.webp: falta",
      "lapacho-secuencia/chico/001.webp: mide 1080 × 1080 y tiene que medir 720 × 720",
      "Mal Nombre: no es una clave de material",
    ]) {
      expect(errores, falta).toContain(falta);
    }
  });

  it("una carpeta sin material, o que no existe, no arma nada", () => {
    expect(armar(temporal("vacia"), temporal("sitio")).estado).toBe(1);
    expect(armar(join(temporal("nada"), "no-existe"), temporal("sitio")).estado).toBe(1);
  });
});
