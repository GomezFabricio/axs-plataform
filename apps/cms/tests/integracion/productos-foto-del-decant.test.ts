import { ValidationError } from "payload";
import type { Field, Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { Productos } from "@/collections/Productos";
import type { Clienta, Producto } from "@/payload-types";
import { crearAdministradorAxs, crearClienta, crearDuena, crearProducto, obtenerPayloadDeTest, subirMedio } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * La foto del decant de un producto (DP5 del rediseño de los sitios): una segunda foto, `imagenDelDecant`, el decant solo o junto al
 * frasco. A diferencia de la foto de prueba, es una foto de producto como la foto 1: puede ser ilustrativa (D8). Como las dos
 * anteriores es de la biblioteca del mismo cliente, no se borra mientras un producto la usa y nunca es una silueta. Cada rechazo
 * vuelve a leer el producto como sistema y comprueba que nada cambió. Los tests que editan o borran crean sus propios productos.
 */

const MENSAJE_FOTO_AJENA = "Esa foto no es del cliente de este producto.";
const MENSAJE_FOTO_EN_USO = "Esta foto está en uso en el sitio. Primero hay que reemplazarla en el contenido.";
const MENSAJE_PRUEBA_REAL = "La foto de prueba tiene que ser real. Esa está marcada como ilustrativa.";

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

async function guardado(id: number): Promise<Producto> {
  return payload.findByID({ collection: "productos", id, depth: 0, overrideAccess: true });
}

async function mensajesDe(respuesta: Response): Promise<string[]> {
  const cuerpo = (await respuesta.json()) as { errors?: Array<{ message: string; data?: { errors?: Array<{ message: string }> } }> };
  return (cuerpo.errors ?? []).flatMap((error) => [error.message, ...(error.data?.errors ?? []).map((detalle) => detalle.message)]);
}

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

async function cuantosSeLlaman(nombre: string): Promise<number> {
  const { totalDocs } = await payload.count({ collection: "productos", where: { nombre: { equals: nombre } }, overrideAccess: true });
  return totalDocs;
}

async function marcada(id: number): Promise<boolean> {
  const medio = await payload.findByID({ collection: "medios", id, depth: 0, overrideAccess: true });
  return medio.esIlustrativa === true;
}

describe("el campo de la foto del decant", () => {
  it("se guarda y se lee por la API local y por REST, y un producto sin ella se guarda como siempre", async () => {
    const decant = await subirMedio(clienta, "El decant junto al frasco");
    const producto = await crearProducto(clienta, { nombre: nombreUnico("Con foto del decant"), imagenDelDecant: decant.id });

    expect((await guardado(producto.id)).imagenDelDecant).toBe(decant.id);
    const respuesta = await pedir("GET", `/api/productos/${producto.id}?depth=0`, { como: titular });
    expect(respuesta.status).toBe(200);
    expect(((await respuesta.json()) as Producto).imagenDelDecant).toBe(decant.id);

    const sin = await crearProducto(clienta, { nombre: nombreUnico("Sin foto del decant") });
    expect((await guardado(sin.id)).imagenDelDecant ?? null).toBeNull();
  });

  it("el panel la rotula «Foto del decant» y explica dónde se ve; no es obligatoria", () => {
    const campo = Productos.fields.find((candidato): candidato is Field & { name: string } => "name" in candidato && candidato.name === "imagenDelDecant");

    expect(campo).toMatchObject({
      type: "upload",
      relationTo: "medios",
      label: "Foto del decant",
      admin: {
        description: "El decant solo o junto al frasco. Se ve en la ficha, al lado de la foto 1, y al pasar el puntero por la tarjeta.",
      },
    });
    expect((campo as { required?: boolean }).required).not.toBe(true);
  });

  it("las tres notas de la pirámide dicen en el panel que se separan con comas", () => {
    const notas = Productos.fields.find((candidato) => "name" in candidato && candidato.name === "notas");

    expect(notas).toMatchObject({
      type: "group",
      admin: { description: "Separalas con comas, por ejemplo «Manzana, Canela, Bergamota». La ficha las muestra una por una." },
    });
  });
});

describe("la foto del decant es de la biblioteca del cliente del producto", () => {
  it("la de otro cliente se rechaza con el mensaje de la foto ajena, al crear y al cambiar, sin cambio en la base", async () => {
    const ajena = await subirMedio(otraClienta, "Decant del otro cliente");
    const foto = await subirMedio(clienta, "Frasco propio");
    const nombre = nombreUnico("Con decant ajeno");
    const alCrear = await pedir("POST", "/api/productos", {
      como: titular,
      json: {
        nombre,
        casa: "Casa Formoseña",
        genero: "unisex",
        familia: "citrica",
        presentaciones: [{ etiqueta: "Decant 10 ml", precio: { monto: 9500, desde: false } }],
        imagen: foto.id,
        imagenDelDecant: ajena.id,
      },
    });
    expect(alCrear.status).toBe(400);
    expect(await mensajesDe(alCrear)).toContain(MENSAJE_FOTO_AJENA);
    expect(await cuantosSeLlaman(nombre)).toBe(0);

    const propio = await crearProducto(clienta, { nombre: nombreUnico("Para cambiarle el decant") });
    const alCambiar = await pedir("PATCH", `/api/productos/${propio.id}`, { como: titular, json: { imagenDelDecant: ajena.id } });
    expect(alCambiar.status).toBe(400);
    expect(await mensajesDe(alCambiar)).toContain(MENSAJE_FOTO_AJENA);
    expect((await guardado(propio.id)).imagenDelDecant ?? null).toBeNull();
  });

  it("una foto que no existe se rechaza con el mismo mensaje: la respuesta no dice qué ids hay", async () => {
    const propio = await crearProducto(clienta, { nombre: nombreUnico("Con decant inexistente") });

    const respuesta = await pedir("PATCH", `/api/productos/${propio.id}`, { como: titular, json: { imagenDelDecant: 2_000_000_000 } });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(MENSAJE_FOTO_AJENA);
    expect((await guardado(propio.id)).imagenDelDecant ?? null).toBeNull();
  });

  it("pasar un producto a otro cliente con la foto del decant del primero se rechaza", async () => {
    const axs = await crearAdministradorAxs();
    const decant = await subirMedio(clienta, "Decant que no se muda");
    const propio = await crearProducto(clienta, { nombre: nombreUnico("Para mudar con su decant"), imagenDelDecant: decant.id });

    const respuesta = await pedir("PATCH", `/api/productos/${propio.id}`, { como: axs, json: { clienta: otraClienta.id, imagen: (await subirMedio(otraClienta, "Frasco nuevo")).id } });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(MENSAJE_FOTO_AJENA);
    const quedo = await guardado(propio.id);
    expect(quedo.clienta).toBe(clienta.id);
    expect(quedo.imagenDelDecant).toBe(decant.id);
  });
});

describe("la foto del decant en uso", () => {
  it("una foto usada como foto del decant no se borra", async () => {
    const decant = await subirMedio(clienta, "Decant que no se borra");
    await crearProducto(clienta, { nombre: nombreUnico("Con su decant puesto"), imagenDelDecant: decant.id });

    const respuesta = await pedir("DELETE", `/api/medios/${decant.id}`, { como: titular });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(MENSAJE_FOTO_EN_USO);
    const { totalDocs } = await payload.count({ collection: "medios", where: { id: { equals: decant.id } }, overrideAccess: true });
    expect(totalDocs).toBe(1);
  });

  it("borrar un producto no se lleva la foto, y la foto sin uso sí se borra", async () => {
    const decant = await subirMedio(clienta, "Decant de un producto que se borra");
    const producto = await crearProducto(clienta, { nombre: nombreUnico("Producto que se borra"), imagenDelDecant: decant.id });
    await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });

    const respuesta = await pedir("DELETE", `/api/medios/${decant.id}`, { como: titular });

    expect(respuesta.status).toBe(200);
  });
});

describe("la foto del decant puede ser ilustrativa; la de prueba no", () => {
  it("una foto del decant ilustrativa se guarda: no es la de prueba", async () => {
    const generada = await subirMedio(clienta, "Decant generado", { esIlustrativa: true });

    const producto = await crearProducto(clienta, { nombre: nombreUnico("Con decant ilustrativo"), imagenDelDecant: generada.id });

    expect((await guardado(producto.id)).imagenDelDecant).toBe(generada.id);
    // La misma foto marcada sigue sin poder ser la foto de prueba de ese producto.
    const alPonerlaDePrueba = await mensajesDeRechazo(
      payload.update({ collection: "productos", id: producto.id, data: { numeroDeBotella: "B07", imagenDePrueba: generada.id }, overrideAccess: true }),
    );
    expect(alPonerlaDePrueba).toContain(MENSAJE_PRUEBA_REAL);
    expect((await guardado(producto.id)).imagenDePrueba ?? null).toBeNull();
  });

  it("una foto usada como foto del decant se puede marcar como ilustrativa", async () => {
    const decant = await subirMedio(clienta, "Decant que se marca después");
    await crearProducto(clienta, { nombre: nombreUnico("Con decant a marcar"), imagenDelDecant: decant.id });

    const respuesta = await pedir("PATCH", `/api/medios/${decant.id}`, { como: titular, json: { esIlustrativa: true } });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    expect(await marcada(decant.id)).toBe(true);
  });
});
