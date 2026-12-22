import { ValidationError } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { Clienta, Producto } from "@/payload-types";
import { crearClienta, crearDuena, crearProducto, obtenerPayloadDeTest, subirMedio } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * Los campos de decants de la colección de productos (diseño del sitio de decants, sección 6.1 y 6.2): las notas simples, el
 * «para cuándo», el número de botella y la foto de prueba. Son todos opcionales: un producto sin ellos se guarda como siempre.
 * Cada rechazo vuelve a leer el producto como sistema y comprueba que nada cambió. Los tests que editan o borran crean sus
 * propios productos.
 */

const MENSAJE_NUMERO = "El número de botella va como en la etiqueta: letras y después números, por ejemplo B07.";
const MENSAJE_NOTA_REPETIDA = "Esa nota ya está en la lista.";
const MENSAJE_CAMBIO_DE_BOTELLA = "Cambiaste el número de botella: subí la foto de prueba de la botella nueva o quitá la anterior.";
const MENSAJE_FOTO_AJENA = "Esa foto no es del cliente de este producto.";
const MENSAJE_FOTO_EN_USO = "Esta foto está en uso en el sitio. Primero hay que reemplazarla en el contenido.";
const MENSAJE_FRASE_CON_RAYA = "La frase no puede llevar raya larga. Usá un punto, una coma o dos puntos.";

let payload: Payload;
let clienta: Clienta;
let otraClienta: Clienta;
let titular: UsuarioDeTest;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  clienta = await crearClienta({ nombre: "Botellita Abierta" });
  otraClienta = await crearClienta({ nombre: "Perfumería del Puerto" });
  titular = await crearDuena(clienta);
});

/** El producto tal como está guardado, leído como sistema. */
async function guardado(id: number): Promise<Producto> {
  const doc = await payload.findByID({ collection: "productos", id, depth: 0, overrideAccess: true });
  return doc;
}

async function mensajesDe(respuesta: Response): Promise<string[]> {
  const cuerpo = (await respuesta.json()) as { errors?: Array<{ message: string; data?: { errors?: Array<{ message: string }> } }> };
  return (cuerpo.errors ?? []).flatMap((error) => [error.message, ...(error.data?.errors ?? []).map((detalle) => detalle.message)]);
}

/** Los mensajes de un rechazo de la API local (las reglas de cada guardado lanzan `ValidationError`). */
async function mensajesDeRechazo(promesa: Promise<unknown>): Promise<string[]> {
  try {
    await promesa;
  } catch (error) {
    if (error instanceof ValidationError) return (error.data as { errors: Array<{ message: string }> }).errors.map((e) => e.message);
    throw error;
  }
  throw new Error("Se esperaba un rechazo y el guardado pasó");
}

function nombreUnico(base: string): string {
  return `${base} ${Math.random().toString(36).slice(2, 8)}`;
}

/** Lo mínimo de un producto creado por un pedido, con una foto del cliente. */
function datosDeProducto(nombre: string, imagen: number): Record<string, unknown> {
  return {
    nombre,
    casa: "Casa Formoseña",
    genero: "unisex",
    familia: "citrica",
    presentaciones: [{ etiqueta: "Decant 10 ml", precio: { monto: 9500, desde: false } }],
    imagen,
  };
}

async function cuantosSeLlaman(nombre: string): Promise<number> {
  const { totalDocs } = await payload.count({ collection: "productos", where: { nombre: { equals: nombre } }, overrideAccess: true });
  return totalDocs;
}

describe("los campos nuevos del producto", () => {
  it("se guardan y se leen por la API local y por REST", async () => {
    const foto = await subirMedio(clienta, "Frasco con sus campos");
    const prueba = await subirMedio(clienta, "Decant junto a la botella");
    const producto = await crearProducto(clienta, {
      nombre: nombreUnico("Con todo"),
      notasSimples: [{ nota: "ciruela" }, { nota: "cacao" }],
      paraCuando: { momentos: ["noche"], estaciones: ["otono", "invierno"], frase: "Noche · salidas" },
      numeroDeBotella: "B07",
      imagen: foto.id,
      imagenDePrueba: prueba.id,
    });

    const porLaApiLocal = await guardado(producto.id);
    expect(porLaApiLocal.notasSimples?.map((nota) => nota.nota)).toEqual(["ciruela", "cacao"]);
    expect(porLaApiLocal.paraCuando).toEqual({ momentos: ["noche"], estaciones: ["otono", "invierno"], frase: "Noche · salidas" });
    expect(porLaApiLocal.numeroDeBotella).toBe("B07");
    expect(porLaApiLocal.imagenDePrueba).toBe(prueba.id);

    const respuesta = await pedir("GET", `/api/productos/${producto.id}?depth=0`, { como: titular });
    expect(respuesta.status).toBe(200);
    const porRest = (await respuesta.json()) as Producto;
    expect(porRest.notasSimples?.map((nota) => nota.nota)).toEqual(["ciruela", "cacao"]);
    expect(porRest.paraCuando).toEqual({ momentos: ["noche"], estaciones: ["otono", "invierno"], frase: "Noche · salidas" });
    expect(porRest.numeroDeBotella).toBe("B07");
    expect(porRest.imagenDePrueba).toBe(prueba.id);
  });

  it("un producto sin ninguno se guarda como siempre", async () => {
    const producto = await crearProducto(clienta, { nombre: nombreUnico("Sin campos de decants") });
    const doc = await guardado(producto.id);
    expect(doc.notasSimples ?? []).toEqual([]);
    expect(doc.paraCuando?.momentos ?? []).toEqual([]);
    expect(doc.paraCuando?.estaciones ?? []).toEqual([]);
    expect(doc.numeroDeBotella ?? null).toBeNull();
    expect(doc.imagenDePrueba ?? null).toBeNull();
  });
});

describe("el número de botella", () => {
  it("se guarda en mayúsculas y sin espacios", async () => {
    const producto = await crearProducto(clienta, { nombre: nombreUnico("Número con espacios"), numeroDeBotella: " b 07 " });
    expect((await guardado(producto.id)).numeroDeBotella).toBe("B07");
  });

  it("vacío se guarda nulo y no es error", async () => {
    const producto = await crearProducto(clienta, { nombre: nombreUnico("Número vacío"), numeroDeBotella: "B07" });
    const actualizado = await payload.update({ collection: "productos", id: producto.id, data: { numeroDeBotella: "" }, depth: 0, overrideAccess: true });
    expect(actualizado.numeroDeBotella ?? null).toBeNull();
    expect((await guardado(producto.id)).numeroDeBotella ?? null).toBeNull();
  });

  it("con otra forma se rechaza con el mensaje de la etiqueta y no se guarda", async () => {
    const foto = await subirMedio(clienta, "Frasco del número malo");
    const nombre = nombreUnico("Número malo");
    const alCrear = await pedir("POST", "/api/productos", { como: titular, json: { ...datosDeProducto(nombre, foto.id), numeroDeBotella: "B007A" } });
    expect(alCrear.status).toBe(400);
    expect(await mensajesDe(alCrear)).toContain(MENSAJE_NUMERO);
    expect(await cuantosSeLlaman(nombre)).toBe(0);

    const propio = await crearProducto(clienta, { nombre: nombreUnico("Número para estropear"), numeroDeBotella: "B07" });
    const alCambiar = await pedir("PATCH", `/api/productos/${propio.id}`, { como: titular, json: { numeroDeBotella: "07B" } });
    expect(alCambiar.status).toBe(400);
    expect(await mensajesDe(alCambiar)).toContain(MENSAJE_NUMERO);
    expect((await guardado(propio.id)).numeroDeBotella).toBe("B07");
  });

  it("pasar de B07 a b07 no cuenta como cambio de botella", async () => {
    const prueba = await subirMedio(clienta, "Decant de la B07");
    const producto = await crearProducto(clienta, { nombre: nombreUnico("Misma botella"), numeroDeBotella: "B07", imagenDePrueba: prueba.id });

    const actualizado = await payload.update({ collection: "productos", id: producto.id, data: { numeroDeBotella: "b07" }, depth: 0, overrideAccess: true });

    expect(actualizado.numeroDeBotella).toBe("B07");
    expect(actualizado.imagenDePrueba).toBe(prueba.id);
  });
});

describe("las notas simples", () => {
  it("una nota repetida sin mayúsculas ni tildes se rechaza", async () => {
    const foto = await subirMedio(clienta, "Frasco de las notas");
    const nombre = nombreUnico("Notas repetidas");
    const alCrear = await pedir("POST", "/api/productos", {
      como: titular,
      json: { ...datosDeProducto(nombre, foto.id), notasSimples: [{ nota: "Vainilla" }, { nota: "vainilla " }] },
    });
    expect(alCrear.status).toBe(400);
    expect(await mensajesDe(alCrear)).toContain(MENSAJE_NOTA_REPETIDA);
    expect(await cuantosSeLlaman(nombre)).toBe(0);

    const propio = await crearProducto(clienta, { nombre: nombreUnico("Notas para repetir"), notasSimples: [{ nota: "café" }] });
    const mensajes = await mensajesDeRechazo(
      payload.update({ collection: "productos", id: propio.id, data: { notasSimples: [{ nota: "café" }, { nota: "CAFE" }] }, overrideAccess: true }),
    );
    expect(mensajes).toContain(MENSAJE_NOTA_REPETIDA);
    expect((await guardado(propio.id)).notasSimples?.map((nota) => nota.nota)).toEqual(["café"]);
  });

  it("las notas se guardan en minúscula y sin espacios a los lados", async () => {
    const producto = await crearProducto(clienta, {
      nombre: nombreUnico("Notas con formato"),
      notasSimples: [{ nota: "  Ciruela " }, { nota: "CACAO" }],
    });
    expect((await guardado(producto.id)).notasSimples?.map((nota) => nota.nota)).toEqual(["ciruela", "cacao"]);
  });

  it("una cuarta nota no se guarda", async () => {
    const propio = await crearProducto(clienta, { nombre: nombreUnico("Con tres notas"), notasSimples: [{ nota: "a" }, { nota: "b" }, { nota: "c" }] });
    await expect(
      payload.update({
        collection: "productos",
        id: propio.id,
        data: { notasSimples: [{ nota: "a" }, { nota: "b" }, { nota: "c" }, { nota: "d" }] },
        overrideAccess: true,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect((await guardado(propio.id)).notasSimples).toHaveLength(3);
  });

  it("una nota de más de 24 caracteres o vacía no se guarda", async () => {
    const propio = await crearProducto(clienta, { nombre: nombreUnico("Notas con tope"), notasSimples: [{ nota: "rosa" }] });
    for (const nota of ["x".repeat(25), "   "]) {
      await expect(
        payload.update({ collection: "productos", id: propio.id, data: { notasSimples: [{ nota }] }, overrideAccess: true }),
        JSON.stringify(nota),
      ).rejects.toBeInstanceOf(ValidationError);
    }
    expect((await guardado(propio.id)).notasSimples?.map((nota) => nota.nota)).toEqual(["rosa"]);
  });
});

describe("el para cuándo", () => {
  it("una frase con raya larga se rechaza", async () => {
    const foto = await subirMedio(clienta, "Frasco de la frase");
    const nombre = nombreUnico("Frase con raya");
    const alCrear = await pedir("POST", "/api/productos", {
      como: titular,
      json: { ...datosDeProducto(nombre, foto.id), paraCuando: { frase: "Día — oficina" } },
    });
    expect(alCrear.status).toBe(400);
    expect(await mensajesDe(alCrear)).toContain(MENSAJE_FRASE_CON_RAYA);
    expect(await cuantosSeLlaman(nombre)).toBe(0);

    const propio = await crearProducto(clienta, { nombre: nombreUnico("Frase para estropear"), paraCuando: { frase: "Día · oficina" } });
    const alCambiar = await pedir("PATCH", `/api/productos/${propio.id}`, { como: titular, json: { paraCuando: { frase: "Noche — salidas" } } });
    expect(alCambiar.status).toBe(400);
    expect(await mensajesDe(alCambiar)).toContain(MENSAJE_FRASE_CON_RAYA);
    expect((await guardado(propio.id)).paraCuando?.frase).toBe("Día · oficina");
  });

  it("una frase de más de 60 caracteres no se guarda", async () => {
    const propio = await crearProducto(clienta, { nombre: nombreUnico("Frase larga"), paraCuando: { frase: "Noche" } });
    await expect(
      payload.update({ collection: "productos", id: propio.id, data: { paraCuando: { frase: "x".repeat(61) } }, overrideAccess: true }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect((await guardado(propio.id)).paraCuando?.frase).toBe("Noche");
  });
});

describe("la foto de prueba", () => {
  it("cambiar el número con la misma foto de prueba se rechaza", async () => {
    const prueba = await subirMedio(clienta, "Decant de la B07");
    const producto = await crearProducto(clienta, { nombre: nombreUnico("Cambia de botella"), numeroDeBotella: "B07", imagenDePrueba: prueba.id });

    const mensajes = await mensajesDeRechazo(
      payload.update({ collection: "productos", id: producto.id, data: { numeroDeBotella: "B08" }, overrideAccess: true }),
    );
    expect(mensajes).toContain(MENSAJE_CAMBIO_DE_BOTELLA);
    const alPedir = await pedir("PATCH", `/api/productos/${producto.id}`, { como: titular, json: { numeroDeBotella: "B08" } });
    expect(alPedir.status).toBe(400);
    expect(await mensajesDe(alPedir)).toContain(MENSAJE_CAMBIO_DE_BOTELLA);

    const doc = await guardado(producto.id);
    expect(doc.numeroDeBotella).toBe("B07");
    expect(doc.imagenDePrueba).toBe(prueba.id);
  });

  it("cambiar el número con otra foto de prueba, o sin foto, pasa", async () => {
    const prueba = await subirMedio(clienta, "Decant de la B07");
    const otra = await subirMedio(clienta, "Decant de la B08");
    const conOtraFoto = await crearProducto(clienta, { nombre: nombreUnico("Botella con foto nueva"), numeroDeBotella: "B07", imagenDePrueba: prueba.id });
    const cambiado = await payload.update({
      collection: "productos",
      id: conOtraFoto.id,
      data: { numeroDeBotella: "B08", imagenDePrueba: otra.id },
      depth: 0,
      overrideAccess: true,
    });
    expect(cambiado.numeroDeBotella).toBe("B08");
    expect(cambiado.imagenDePrueba).toBe(otra.id);

    const sinFoto = await crearProducto(clienta, { nombre: nombreUnico("Botella sin foto"), numeroDeBotella: "B07", imagenDePrueba: prueba.id });
    const sinLaFoto = await payload.update({
      collection: "productos",
      id: sinFoto.id,
      data: { numeroDeBotella: "B09", imagenDePrueba: null },
      depth: 0,
      overrideAccess: true,
    });
    expect(sinLaFoto.numeroDeBotella).toBe("B09");
    expect(sinLaFoto.imagenDePrueba ?? null).toBeNull();
  });

  it("poner el número por primera vez con la foto de prueba ya puesta también pide la foto de esa botella", async () => {
    const prueba = await subirMedio(clienta, "Decant sin número todavía");
    const producto = await crearProducto(clienta, { nombre: nombreUnico("Primer número"), imagenDePrueba: prueba.id });

    const mensajes = await mensajesDeRechazo(
      payload.update({ collection: "productos", id: producto.id, data: { numeroDeBotella: "B01" }, overrideAccess: true }),
    );

    expect(mensajes).toContain(MENSAJE_CAMBIO_DE_BOTELLA);
    expect((await guardado(producto.id)).numeroDeBotella ?? null).toBeNull();
  });

  it("la foto de prueba de otro cliente se rechaza, al crear y al cambiar", async () => {
    const ajena = await subirMedio(otraClienta, "Decant del otro cliente");
    const foto = await subirMedio(clienta, "Frasco propio");
    const nombre = nombreUnico("Con prueba ajena");
    const alCrear = await pedir("POST", "/api/productos", { como: titular, json: { ...datosDeProducto(nombre, foto.id), imagenDePrueba: ajena.id } });
    expect(alCrear.status).toBe(400);
    expect(await mensajesDe(alCrear)).toContain(MENSAJE_FOTO_AJENA);
    expect(await cuantosSeLlaman(nombre)).toBe(0);

    const propio = await crearProducto(clienta, { nombre: nombreUnico("Para cambiarle la prueba") });
    const alCambiar = await pedir("PATCH", `/api/productos/${propio.id}`, { como: titular, json: { imagenDePrueba: ajena.id } });
    expect(alCambiar.status).toBe(400);
    expect(await mensajesDe(alCambiar)).toContain(MENSAJE_FOTO_AJENA);
    expect((await guardado(propio.id)).imagenDePrueba ?? null).toBeNull();
  });

  it("una foto usada como prueba no se borra", async () => {
    const prueba = await subirMedio(clienta, "Decant que no se borra");
    await crearProducto(clienta, { nombre: nombreUnico("Con su prueba puesta"), imagenDePrueba: prueba.id });

    const respuesta = await pedir("DELETE", `/api/medios/${prueba.id}`, { como: titular });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(MENSAJE_FOTO_EN_USO);
    const { totalDocs } = await payload.count({ collection: "medios", where: { id: { equals: prueba.id } }, overrideAccess: true });
    expect(totalDocs).toBe(1);
  });
});
