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

/** Lo que el cajón «Editar imagen» del panel manda al guardar: el recorte, el tamaño en píxeles y el punto de enfoque. */
type EdicionDelCajon = {
  crop?: { x: number; y: number; width: number; height: number; unit: "%" };
  focalPoint?: { x: number; y: number };
  widthInPixels?: number;
  heightInPixels?: number;
};

async function subir(contenido: Buffer, nombre: string, edicion?: EdicionDelCajon) {
  const clienta = await crearClienta();
  return payload.create({
    collection: "medios",
    data: { textoAlternativo: "Una foto del local", clienta: clienta.id },
    file: { data: contenido, mimetype: "image/jpeg", name: nombre, size: contenido.length },
    // El panel manda las ediciones en la consulta de la petición (`?uploadEdits[...]`), no en el cuerpo.
    ...(edicion ? { req: { query: { uploadEdits: edicion } } } : {}),
    overrideAccess: true,
  });
}

/** El recorte sin tocar: toda la foto, que es lo que el cajón manda aunque solo se haya movido el enfoque. */
function recorteCompleto(ancho: number, alto: number, focalPoint: { x: number; y: number }): EdicionDelCajon {
  return {
    crop: { x: 0, y: 0, width: 100, height: 100, unit: "%" },
    focalPoint,
    widthInPixels: ancho,
    heightInPixels: alto,
  };
}

/** Una foto de teléfono en vertical: los píxeles están acostados y la orientación de EXIF dice que se gire. */
async function fotoDeTelefonoEnVertical(ancho: number, alto: number): Promise<Buffer> {
  return sharp({ create: { width: ancho, height: alto, channels: 3, background: { r: 180, g: 120, b: 90 } } })
    .jpeg()
    .withExif({ IFD0: { Artist: "Lucía Ramírez" }, IFD3: { GPSLatitudeRef: "S", GPSLatitude: "26/1 11/1 0/1" } })
    .withMetadata({ orientation: 6 })
    .toBuffer();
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

  it("la foto de teléfono en vertical trae la orientación de EXIF que pide girarla", async () => {
    const metadatos = await sharp(await fotoDeTelefonoEnVertical(2400, 1600)).metadata();
    expect({ orientacion: metadatos.orientation, ancho: metadatos.width, alto: metadatos.height }).toEqual({ orientacion: 6, ancho: 2400, alto: 1600 });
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

  describe("el cajón «Editar imagen» del panel no saltea el procesado", () => {
    it("guardar con el recorte sin tocar y un punto de enfoque: 2000 de ancho como mucho, sin metadatos, y el enfoque queda", async () => {
      const medio = await subir(await fotoDeTelefono(3200, 2400), "recorte-igual.jpg", recorteCompleto(3200, 2400, { x: 30, y: 40 }));

      const metadatos = await guardado(medio.filename!);
      expect({ ancho: metadatos.width, alto: metadatos.height }).toEqual({ ancho: 2000, alto: 1500 });
      expect(metadatos.exif).toBeUndefined();
      expect({ x: medio.focalX, y: medio.focalY }).toEqual({ x: 30, y: 40 });
    });

    it("guardar con solo el punto de enfoque: 2000 de ancho como mucho, sin metadatos, y el enfoque queda", async () => {
      const medio = await subir(await fotoDeTelefono(3200, 2400), "solo-enfoque.jpg", { focalPoint: { x: 70, y: 20 } });

      const metadatos = await guardado(medio.filename!);
      expect({ ancho: metadatos.width, alto: metadatos.height }).toEqual({ ancho: 2000, alto: 1500 });
      expect(metadatos.exif).toBeUndefined();
      expect({ x: medio.focalX, y: medio.focalY }).toEqual({ x: 70, y: 20 });
    });

    it("un recorte de verdad no se aplica: la foto se guarda entera, achicada y sin metadatos", async () => {
      const edicion: EdicionDelCajon = {
        crop: { x: 10, y: 10, width: 50, height: 50, unit: "%" },
        focalPoint: { x: 50, y: 50 },
        widthInPixels: 1600,
        heightInPixels: 1200,
      };
      const medio = await subir(await fotoDeTelefono(3200, 2400), "recorte-real.jpg", edicion);

      const metadatos = await guardado(medio.filename!);
      expect({ ancho: metadatos.width, alto: metadatos.height }).toEqual({ ancho: 2000, alto: 1500 });
      expect(metadatos.exif).toBeUndefined();
    });

    it("una foto de teléfono en vertical se guarda derecha, no de costado ni con error, aunque el cajón mande el recorte sin tocar", async () => {
      const medio = await subir(await fotoDeTelefonoEnVertical(2400, 1600), "vertical.jpg", recorteCompleto(2400, 1600, { x: 50, y: 50 }));

      const metadatos = await guardado(medio.filename!);
      expect({ ancho: metadatos.width, alto: metadatos.height }).toEqual({ ancho: 1600, alto: 2400 });
      expect(metadatos.exif).toBeUndefined();
      expect({ ancho: medio.width, alto: medio.height }).toEqual({ ancho: 1600, alto: 2400 });
    });

    it("al guardar de nuevo una foto ya subida con el cajón, sigue achicada y sin metadatos", async () => {
      const medio = await subir(await fotoDeTelefono(3200, 2400), "ya-subida.jpg");
      const actualizado = await payload.update({
        collection: "medios",
        id: medio.id,
        data: {},
        req: { query: { uploadEdits: recorteCompleto(2000, 1500, { x: 20, y: 80 }) } },
        overrideAccess: true,
      });

      const metadatos = await guardado(actualizado.filename!);
      expect({ ancho: metadatos.width, alto: metadatos.height }).toEqual({ ancho: 2000, alto: 1500 });
      expect(metadatos.exif).toBeUndefined();
      expect({ x: actualizado.focalX, y: actualizado.focalY }).toEqual({ x: 20, y: 80 });
    });

    it("al guardar con el cajón un recorte de verdad sobre una foto ya subida, la foto no se recorta", async () => {
      const medio = await subir(await fotoDeTelefono(3200, 2400), "ya-subida-recorte.jpg");
      const actualizado = await payload.update({
        collection: "medios",
        id: medio.id,
        data: {},
        req: {
          query: {
            uploadEdits: {
              crop: { x: 25, y: 25, width: 50, height: 50, unit: "%" },
              focalPoint: { x: 50, y: 50 },
              widthInPixels: 1000,
              heightInPixels: 750,
            },
          },
        },
        overrideAccess: true,
      });

      const metadatos = await guardado(actualizado.filename!);
      expect({ ancho: metadatos.width, alto: metadatos.height }).toEqual({ ancho: 2000, alto: 1500 });
      expect(metadatos.exif).toBeUndefined();
    });
  });
});
