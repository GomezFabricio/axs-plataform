import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { MOLDES } from "@axs/cms-client";
import { materialDeGiro, materialDePasarela, type ManifiestoDeLujo } from "@axs/secciones/lujo";
import { afterEach, describe, expect, it } from "vitest";
import { reglasDeLaCacheDelMaterial } from "@/lib/lujo/cache";
import { MANIFIESTO } from "@/lib/lujo/manifiesto";
import { leerMp4, leerSumas, leerWebp } from "../pruebas/lujo/material.mjs";
import { carpetaTemporal, escribirDiapositiva, escribirGiro, mp4, webm, webp } from "./soporte/material";

/**
 * El manifiesto del material de lujo (diseño del sitio de decants, sección 18, y DP12) y el script que lo escribe,
 * `pruebas/lujo/armarManifiesto.mjs`, copiado de Casa Benítez (D18, D36) con tres cambios: solo la pasarela (la secuencia del
 * producto estrella no la arma este script), los tramos con las duraciones de la tabla de la sección 18 y el cuadro de inicio
 * opcional; y con el material de giro (DP6 del rediseño de los sitios), que reconoce por los nombres de su subcarpeta. El material
 * no está en git: el manifiesto nombra los cinco giros de Higgsfield (tarea 16 del rediseño) y el sitio los trae con `lujo:traer`;
 * la pasarela por tramos y el producto estrella todavía no tienen material y se dibujan en su versión estática.
 */

const SITIO = fileURLToPath(new URL("..", import.meta.url));
const SCRIPT = join(SITIO, "pruebas", "lujo", "armarManifiesto.mjs");
const PRUEBA_DEL_PAQUETE = join(SITIO, "..", "..", "..", "packages", "secciones", "pruebas", "lujo", "prueba");
const MATERIAL_DEL_MOLDE = MOLDES.decants.material ?? {};
/** Las listas del molde donde puede estar la clave de cada tipo de material (D9 del rediseño: la portada y la pasarela comparten giros). */
const LISTAS_DEL_MOLDE = {
  giro: [...(MATERIAL_DEL_MOLDE.portada ?? []), ...(MATERIAL_DEL_MOLDE.pasarelaDeProductos ?? [])],
  pasarela: MATERIAL_DEL_MOLDE.pasarelaDeProductos ?? [],
  // El script no arma la secuencia del producto estrella: ninguna clave del manifiesto la tiene.
  secuencia: [],
} as const;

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

/** Todas las direcciones de un manifiesto (cada texto de cada entrada, con su `?v=`), sin repetir. */
function direccionesDe(manifiesto: ManifiestoDeLujo): string[] {
  const textos = new Set<string>();
  const recorrer = (valor: unknown): void => {
    if (typeof valor === "string") textos.add(valor);
    else if (Array.isArray(valor)) valor.forEach(recorrer);
    else if (valor && typeof valor === "object") for (const [clave, hijo] of Object.entries(valor)) if (clave !== "tipo") recorrer(hijo);
  };
  recorrer(manifiesto);
  return [...textos];
}

/** Las claves de un manifiesto que no están en la lista del molde de su tipo de material (portada o pasarela de productos). */
function clavesQueNoSonDelMolde(manifiesto: ManifiestoDeLujo): string[] {
  return Object.entries(manifiesto)
    .filter(([clave, material]) => !(LISTAS_DEL_MOLDE[material.tipo] as readonly string[]).includes(clave))
    .map(([clave]) => clave);
}

describe("el manifiesto del sitio", () => {
  it("toda clave del manifiesto está en la lista del molde de su tipo", () => {
    expect(clavesQueNoSonDelMolde(MANIFIESTO)).toEqual([]);
    // El detector ve las dos: una clave que el molde no lista y un material de un tipo que la lista de esa clave no admite.
    const secuencia = { tipo: "secuencia", poster: { grande: "a", chico: "b" }, cuadros: { grande: ["c"], chico: ["d"] } } as const;
    expect(clavesQueNoSonDelMolde({ inventada: secuencia })).toEqual(["inventada"]);
    const claveDeLaPortada = MATERIAL_DEL_MOLDE.portada![0]!;
    const claveSoloDeLaPasarela = MATERIAL_DEL_MOLDE.pasarelaDeProductos![0]!;
    const cuadro = { grande: "a", chico: "b" };
    const fuentes = { mp4: "c", webm: "d" };
    const giro = { tipo: "giro", inicio: cuadro, final: cuadro, bucle: { grande: fuentes, chico: fuentes } } as const;
    // La clave de la portada también es de la pasarela (G3): una sola carpeta de giro sirve a las dos secciones.
    expect(MATERIAL_DEL_MOLDE.pasarelaDeProductos).toContain(claveDeLaPortada);
    expect(clavesQueNoSonDelMolde({ [claveDeLaPortada]: giro, [claveSoloDeLaPasarela]: giro })).toEqual([]);
    expect(clavesQueNoSonDelMolde({ [claveSoloDeLaPasarela]: secuencia })).toEqual([claveSoloDeLaPasarela]);
  });

  it("las sumas cubren cada ruta del manifiesto, y la versión de cada dirección es el principio de su suma", () => {
    const { sumas, malas } = leerSumas(readFileSync(join(SITIO, "lib", "lujo", "material.sha256"), "utf8"));
    expect(malas).toEqual([]);
    const direcciones = direccionesDe(MANIFIESTO);
    // Una ruta por dirección y ninguna suma de más: lo que el build verifica (`verificar.mjs`) es exactamente lo que el sitio pide.
    expect(direcciones.map((direccion) => direccion.split("?v=")[0]).sort()).toEqual(sumas.map(({ ruta }) => ruta).sort());
    const sumaDe = new Map(sumas.map(({ ruta, suma }) => [ruta, suma]));
    for (const direccion of direcciones) {
      const [ruta, version] = direccion.split("?v=") as [string, string | undefined];
      expect(version, direccion).toBe(sumaDe.get(ruta)?.slice(0, 12));
    }
    // El detector ve una ruta sin suma: el manifiesto con un archivo que `material.sha256` no nombra no pasa.
    const conUnaDeMas = { ...MANIFIESTO, inventada: { tipo: "secuencia", poster: { grande: "x/p.webp?v=0", chico: "x/q.webp?v=0" }, cuadros: { grande: [], chico: [] } } } as const;
    expect(direccionesDe(conUnaDeMas).length).toBe(direcciones.length + 2);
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

  it("leerMp4 falla cerrado: sin datos, cortado, con bytes de más o con una caja corta no lee nada", () => {
    const completo = mp4(720, { segundos: 3, bytes: 5000 });

    expect(leerMp4(completo)).not.toBeNull();
    expect(leerMp4(mp4(720, { sinDatos: true }))).toBeNull();
    expect(leerMp4(completo.subarray(0, completo.length - 10))).toBeNull();
    expect(leerMp4(Buffer.concat([completo, Buffer.from([0])]))).toBeNull();
    expect(leerMp4(mp4(720, { mvhdCorto: true }))).toBeNull();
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

describe("armarManifiesto.mjs con material de giro (DP6 del rediseño)", () => {
  const GIROS = ["afnan-9pm", "rasasi-hawas-ice"];

  /** Dos giros que cumplen todo. */
  function girosCompletos(): string {
    const carpeta = temporal("giros");
    for (const clave of GIROS) escribirGiro(carpeta, clave);
    return carpeta;
  }

  /** Corre el script sobre los giros de `carpeta` y devuelve lo que dijo. */
  function armarGiros(carpeta: string) {
    const sitio = temporal("sitio");
    return { ...armar(carpeta, sitio), sitio };
  }

  it("una carpeta de giro que cumple da un MaterialDeGiro con las ocho rutas versionadas", () => {
    const { estado, errores, sitio } = armarGiros(girosCompletos());

    expect(errores).toBe("");
    expect(estado).toBe(0);
    const manifiesto = leerManifiesto(sitio);
    expect(Object.keys(manifiesto)).toEqual(GIROS);
    const version = "\\?v=[0-9a-f]{12}$";
    const ruta = (archivo: string) => expect.stringMatching(new RegExp(`^afnan-9pm/${archivo.replace(".", "\\.")}${version}`));
    expect(materialDeGiro(manifiesto, "afnan-9pm")).toEqual({
      tipo: "giro",
      inicio: { grande: ruta("inicio-1080.webp"), chico: ruta("inicio-720.webp") },
      final: { grande: ruta("final-1080.webp"), chico: ruta("final-720.webp") },
      bucle: {
        grande: { mp4: ruta("bucle-1080.mp4"), webm: ruta("bucle-1080.webm") },
        chico: { mp4: ruta("bucle-720.mp4"), webm: ruta("bucle-720.webm") },
      },
    });
    // Un giro no es una pasarela ni una secuencia: cada sección busca el suyo.
    expect(materialDePasarela(manifiesto, "afnan-9pm")).toBeNull();
    // Una suma por archivo: 8 por giro.
    const sumas = readFileSync(join(sitio, "lib", "lujo", "material.sha256"), "utf8").trim().split("\n");
    expect(sumas).toHaveLength(2 * 8);
    expect(sumas[0]).toMatch(/^[0-9a-f]{64} {2}afnan-9pm\/bucle-1080\.mp4$/);
  });

  it("cada archivo del giro tiene su regla de caché de un año: las rutas de las reglas son las de las sumas", () => {
    const { sitio } = armarGiros(girosCompletos());
    const reglas = reglasDeLaCacheDelMaterial(leerManifiesto(sitio));
    const rutasDeLasSumas = readFileSync(join(sitio, "lib", "lujo", "material.sha256"), "utf8")
      .trim()
      .split("\n")
      .map((linea) => `/lujo/${linea.slice(66)}`)
      .sort();

    expect(reglas.map(({ source }) => source)).toEqual(rutasDeLasSumas);
    for (const regla of reglas) expect(regla.headers).toEqual([{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }]);
  });

  it("un MP4 de 9 s se rechaza con su duración, y uno de 11 s también; 9,5 y 10,5 s pasan", () => {
    const carpeta = girosCompletos();
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.mp4"), mp4(1080, { segundos: 9, bytes: 400_000, alto: 1440 }));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.mp4"), mp4(720, { segundos: 11, bytes: 200_000, alto: 960 }));

    const { estado, errores } = armarGiros(carpeta);

    expect(estado).toBe(1);
    expect(errores).toContain("afnan-9pm/bucle-1080.mp4: dura 9.00 s y tiene que durar de 9.5 a 10.5 s");
    expect(errores).toContain("afnan-9pm/bucle-720.mp4: dura 11.00 s y tiene que durar de 9.5 a 10.5 s");

    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.mp4"), mp4(1080, { segundos: 9.5, bytes: 400_000, alto: 1440 }));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.mp4"), mp4(720, { segundos: 10.5, bytes: 200_000, alto: 960 }));
    expect(armarGiros(carpeta).estado).toBe(0);
  });

  it("uno con audio se rechaza, y también el que no es H.264 o tiene el índice al final", () => {
    const carpeta = girosCompletos();
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.mp4"), mp4(1080, { segundos: 10, bytes: 400_000, alto: 1440, audio: true }));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.mp4"), mp4(720, { segundos: 10, bytes: 200_000, alto: 960, codec: "hvc1", indiceAdelante: false }));

    const { estado, errores } = armarGiros(carpeta);

    expect(estado).toBe(1);
    expect(errores).toContain("afnan-9pm/bucle-1080.mp4: tiene audio, y va sin audio");
    expect(errores).toContain("afnan-9pm/bucle-720.mp4: el video tiene que ser H.264 (avc1), y es hvc1");
    expect(errores).toContain("afnan-9pm/bucle-720.mp4: el índice va al final; codificalo con +faststart");
  });

  it("un WebM sin firma se rechaza, y uno que pasa el presupuesto, con su peso", () => {
    const carpeta = girosCompletos();
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.webm"), webm(300_000, { firma: false }));
    // 10,5 s a 1,2 Mb/s son 1.575.000 bytes; con uno más ya no entra.
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.webm"), webm(1_575_001));

    const { estado, errores } = armarGiros(carpeta);

    expect(estado).toBe(1);
    expect(errores).toContain("afnan-9pm/bucle-1080.webm: no es un WebM (le falta la firma EBML)");
    expect(errores).toContain("afnan-9pm/bucle-720.webm: pesa 1576 KB y el presupuesto es de 1575 KB");
  });

  it("un cuadro de 1080×1080 se rechaza con sus medidas, y un video también", () => {
    const carpeta = girosCompletos();
    writeFileSync(join(carpeta, "afnan-9pm", "inicio-1080.webp"), webp(1080, 120_000));
    writeFileSync(join(carpeta, "afnan-9pm", "final-720.webp"), webp(720, 45_000, 720));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.mp4"), mp4(1080, { segundos: 10, bytes: 400_000 }));

    const { estado, errores } = armarGiros(carpeta);

    expect(estado).toBe(1);
    expect(errores).toContain("afnan-9pm/inicio-1080.webp: mide 1080 × 1080 y tiene que medir 1080 × 1440");
    expect(errores).toContain("afnan-9pm/final-720.webp: mide 720 × 720 y tiene que medir 720 × 960");
    expect(errores).toContain("afnan-9pm/bucle-1080.mp4: mide 1080 × 1080 y tiene que medir 1080 × 1440");
  });

  it("uno que pasa el presupuesto se rechaza con su peso: los cuadros de 1080 son de 180 KB y los de 720, de 70 KB", () => {
    const carpeta = girosCompletos();
    writeFileSync(join(carpeta, "afnan-9pm", "inicio-1080.webp"), webp(1080, 181_000, 1440));
    writeFileSync(join(carpeta, "afnan-9pm", "final-720.webp"), webp(720, 71_000, 960));
    // 10 s a 2,5 Mb/s son 3.125.000 bytes; el de 720 a 1,2 Mb/s, 1.500.000.
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.mp4"), mp4(1080, { segundos: 10, bytes: 3_125_001, alto: 1440 }));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.mp4"), mp4(720, { segundos: 10, bytes: 1_500_001, alto: 960 }));

    const { estado, errores } = armarGiros(carpeta);

    expect(estado).toBe(1);
    expect(errores).toContain("afnan-9pm/inicio-1080.webp: pesa 181 KB y el presupuesto es de 180 KB");
    expect(errores).toContain("afnan-9pm/final-720.webp: pesa 71 KB y el presupuesto es de 70 KB");
    expect(errores).toContain("afnan-9pm/bucle-1080.mp4: va a 2.50 Mb/s y el presupuesto es de 2.5 Mb/s");
    expect(errores).toContain("afnan-9pm/bucle-720.mp4: va a 1.20 Mb/s y el presupuesto es de 1.2 Mb/s");
  });

  it("los pesos justo en el presupuesto pasan", () => {
    const carpeta = girosCompletos();
    writeFileSync(join(carpeta, "afnan-9pm", "inicio-1080.webp"), webp(1080, 180_000, 1440));
    writeFileSync(join(carpeta, "afnan-9pm", "final-720.webp"), webp(720, 70_000, 960));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.mp4"), mp4(1080, { segundos: 10, bytes: 3_125_000, alto: 1440 }));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.mp4"), mp4(720, { segundos: 10, bytes: 1_500_000, alto: 960 }));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.webm"), webm(3_281_250));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.webm"), webm(1_575_000));

    const { estado, errores } = armarGiros(carpeta);

    expect(errores).toBe("");
    expect(estado).toBe(0);
  });

  it("un archivo que falta o que sobra en la carpeta del giro se lista, y no se escribe nada", () => {
    const carpeta = girosCompletos();
    rmSync(join(carpeta, "afnan-9pm", "bucle-720.webm"));
    writeFileSync(join(carpeta, "afnan-9pm", "final.png"), "");
    const { estado, errores, sitio } = armarGiros(carpeta);

    expect(estado).toBe(1);
    expect(errores).toContain("afnan-9pm/bucle-720.webm: falta");
    expect(errores).toContain("afnan-9pm/final.png: sobra");
    expect(() => readFileSync(join(sitio, "lib", "lujo", "manifiesto.ts"))).toThrow();
  });

  it("una carpeta con nombres de pasarela y de giro da una sola falta, no una línea por archivo", () => {
    const carpeta = girosCompletos();
    writeFileSync(join(carpeta, "afnan-9pm", "poster-1440.webp"), webp(1440));
    escribirDiapositiva(carpeta, "botella-uno");
    writeFileSync(join(carpeta, "botella-uno", "final-720.webp"), webp(720, 45_000, 960));

    const { estado, errores, sitio } = armarGiros(carpeta);

    expect(estado).toBe(1);
    expect(errores).toContain("El material no cumple (2):");
    expect(errores).toContain("afnan-9pm: mezcla nombres de pasarela y de giro");
    expect(errores).toContain("botella-uno: mezcla nombres de pasarela y de giro");
    expect(errores).not.toContain("sobra");
    expect(() => readFileSync(join(sitio, "lib", "lujo", "manifiesto.ts"))).toThrow();
  });

  it("un MP4 cortado (sin parte de sus datos), sin sus datos o con bytes de más se rechaza: no es un MP4 completo", () => {
    const carpeta = girosCompletos();
    const bucle = { segundos: 10, bytes: 400_000, alto: 1440 };
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.mp4"), mp4(1080, bucle).subarray(0, 300_000));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.mp4"), mp4(720, { ...bucle, bytes: 200_000, alto: 960, sinDatos: true }));
    writeFileSync(join(carpeta, "rasasi-hawas-ice", "bucle-720.mp4"), Buffer.concat([mp4(720, { ...bucle, bytes: 200_000, alto: 960 }), Buffer.from([1, 2, 3])]));

    const { estado, errores } = armarGiros(carpeta);

    expect(estado).toBe(1);
    expect(errores).toContain("afnan-9pm/bucle-1080.mp4: no es un MP4 completo");
    expect(errores).toContain("afnan-9pm/bucle-720.mp4: no es un MP4 completo");
    expect(errores).toContain("rasasi-hawas-ice/bucle-720.mp4: no es un MP4 completo");
  });

  it("un MP4 o un WebM de menos peso que el piso se rechaza: está cortado o vacío (300 KB y 150 KB; 50 KB el WebM)", () => {
    const carpeta = girosCompletos();
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.mp4"), mp4(1080, { segundos: 10, bytes: 299_000, alto: 1440 }));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.mp4"), mp4(720, { segundos: 10, bytes: 149_000, alto: 960 }));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.webm"), Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.webm"), webm(49_000));

    const { estado, errores } = armarGiros(carpeta);

    expect(estado).toBe(1);
    expect(errores).toContain("afnan-9pm/bucle-1080.mp4: pesa 299 KB y tiene que pesar al menos 300 KB");
    expect(errores).toContain("afnan-9pm/bucle-720.mp4: pesa 149 KB y tiene que pesar al menos 150 KB");
    expect(errores).toContain("afnan-9pm/bucle-1080.webm: pesa 0 KB y tiene que pesar al menos 50 KB");
    expect(errores).toContain("afnan-9pm/bucle-720.webm: pesa 49 KB y tiene que pesar al menos 50 KB");

    // Los pisos mismos pasan.
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.mp4"), mp4(1080, { segundos: 10, bytes: 300_000, alto: 1440 }));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.mp4"), mp4(720, { segundos: 10, bytes: 150_000, alto: 960 }));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.webm"), webm(50_000));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.webm"), webm(50_000));
    expect(armarGiros(carpeta).estado).toBe(0);
  });

  it("un MP4 con la caja mvhd corta es una falta de ese archivo, sin pila, y se siguen revisando los demás", () => {
    const carpeta = girosCompletos();
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-1080.mp4"), mp4(1080, { segundos: 10, bytes: 400_000, alto: 1440, mvhdCorto: true }));
    writeFileSync(join(carpeta, "afnan-9pm", "bucle-720.mp4"), mp4(720, { segundos: 10, bytes: 200_000, alto: 960, audio: true }));

    const { estado, errores } = armarGiros(carpeta);

    expect(estado).toBe(1);
    expect(errores).toContain("afnan-9pm/bucle-1080.mp4: no es un MP4 completo");
    expect(errores).toContain("afnan-9pm/bucle-720.mp4: tiene audio, y va sin audio");
    expect(errores).not.toContain("ERR_OUT_OF_RANGE");
    expect(errores).not.toMatch(/\n\s+at /);
  });

  it("una subcarpeta con los nombres de la pasarela sigue siendo una pasarela, también junto a un giro", () => {
    const carpeta = girosCompletos();
    escribirDiapositiva(carpeta, "botella-uno", { conInicio: true });

    const { estado, errores, sitio } = armarGiros(carpeta);

    expect(errores).toBe("");
    expect(estado).toBe(0);
    const manifiesto = leerManifiesto(sitio);
    expect(materialDePasarela(manifiesto, "botella-uno")).toMatchObject({ tipo: "pasarela", inicio: expect.any(Object), giro: expect.any(Object) });
    expect(materialDeGiro(manifiesto, "botella-uno")).toBeNull();
    expect(materialDeGiro(manifiesto, "afnan-9pm")).not.toBeNull();
    // 10 de la pasarela con inicio más 8 de cada giro.
    expect(readFileSync(join(sitio, "lib", "lujo", "material.sha256"), "utf8").trim().split("\n")).toHaveLength(10 + 2 * 8);
  });

  it("las claves del giro son neutras: la carpeta de una clave con otro nombre que el de un material no se acepta", () => {
    const carpeta = girosCompletos();
    escribirGiro(carpeta, "Afnan 9PM");

    const { estado, errores } = armarGiros(carpeta);

    expect(estado).toBe(1);
    expect(errores).toContain("Afnan 9PM: no es una clave de material");
  });
});
