import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Payload } from "payload";
import sharp from "sharp";
import { beforeAll, describe, expect, it } from "vitest";
import { crearClienta, obtenerPayloadDeTest } from "../soporte/fabricas";

/**
 * Una foto que sube el cliente se guarda achicada a 2000 píxeles de ancho como mucho (nunca agrandada) y sin sus metadatos: la
 * cámara de un teléfono deja en el archivo el lugar donde se sacó (GPS), y el sitio la sirve tal cual se guardó (S3 de la
 * revisión final de los proyectos 4 y 4b).
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Una foto JPEG de ese tamaño con los metadatos que deja un teléfono: el autor y el lugar. */
async function fotoDeTelefono(ancho: number, alto: number): Promise<Buffer> {
  return sharp({ create: { width: ancho, height: alto, channels: 3, background: { r: 180, g: 120, b: 90 } } })
    .jpeg()
    .withExif({ IFD0: { Artist: "Lucía Ramírez", Copyright: "Formosa" }, IFD3: { GPSLatitudeRef: "S", GPSLatitude: "26/1 11/1 0/1" } })
    .toBuffer();
}

async function subir(contenido: Buffer, nombre: string) {
  const clienta = await crearClienta();
  return payload.create({
    collection: "medios",
    data: { textoAlternativo: "Una foto del local", clienta: clienta.id },
    file: { data: contenido, mimetype: "image/jpeg", name: nombre, size: contenido.length },
    overrideAccess: true,
  });
}

/** Lo guardado en disco, leído con sharp. */
async function guardado(nombreDeArchivo: string) {
  const datos = await readFile(path.join(process.env["MEDIA_DIR"] ?? "", nombreDeArchivo));
  return sharp(datos).metadata();
}

describe("las fotos que sube el cliente", () => {
  it("la foto de prueba trae los metadatos del teléfono", async () => {
    const metadatos = await sharp(await fotoDeTelefono(800, 600)).metadata();
    expect(metadatos.exif).toBeDefined();
  });

  it("una foto más ancha que 2000 se guarda de 2000, con su proporción, y sin metadatos", async () => {
    const medio = await subir(await fotoDeTelefono(3200, 2400), "ancha.jpg");

    const metadatos = await guardado(medio.filename!);
    expect({ ancho: metadatos.width, alto: metadatos.height }).toEqual({ ancho: 2000, alto: 1500 });
    expect({ ancho: medio.width, alto: medio.height }).toEqual({ ancho: 2000, alto: 1500 });
    expect(metadatos.exif).toBeUndefined();
  });

  it("una foto más angosta no se agranda, y también pierde los metadatos", async () => {
    const medio = await subir(await fotoDeTelefono(800, 600), "angosta.jpg");

    const metadatos = await guardado(medio.filename!);
    expect({ ancho: metadatos.width, alto: metadatos.height }).toEqual({ ancho: 800, alto: 600 });
    expect(metadatos.exif).toBeUndefined();
  });
});
