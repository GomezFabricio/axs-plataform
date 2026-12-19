import configPromise from "@payload-config";
import { GRAPHQL_POST } from "@payloadcms/next/routes";
import { NextRequest } from "next/server";
import { Forbidden, NotFound } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { MAXIMO_DE_PRODUCTOS_INICIAL } from "@/globals/Parametros";
import type { Clienta, Producto } from "@/payload-types";
import { idDeRelacion } from "@/permisos/persona";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearProducto,
  obtenerPayloadDeTest,
  perfilDuena,
  subirMedio,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { iniciarSesion, pedir } from "../soporte/http";

/**
 * La colección de productos (diseño del molde de perfumerías, sección 3): cada cliente tiene su catálogo y no ve ni toca el
 * de otro. Cada barrera tiene su test, por la API REST y por la API local con las reglas activas (`overrideAccess: false`).
 * Cada rechazo vuelve a leer el producto como sistema y comprueba que nada cambió. Los tests que editan o borran crean sus
 * propios productos; los de `beforeAll` son solo de lectura.
 */

const MENSAJE_SIN_FOTO = "Un producto visible necesita foto. Subila o desmarcá «Activo».";
const MENSAJE_FOTO_AJENA = "Esa foto no es del cliente de este producto.";
const MENSAJE_FOTO_EN_USO = "Esta foto está en uso en el sitio. Primero hay que reemplazarla en el contenido.";

let payload: Payload;
let clientaA: Clienta;
let clientaB: Clienta;
let titularA: UsuarioDeTest;
let titularB: UsuarioDeTest;
let productoA: Producto;
let productoB: Producto;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  clientaA = await crearClienta({ nombre: "Perfumería del Centro" });
  clientaB = await crearClienta({ nombre: "Perfumería del Puerto" });
  titularA = await crearDuena(clientaA);
  titularB = await crearDuena(clientaB);
  productoA = await crearProducto(clientaA, { nombre: "Nordeste Rose" });
  productoB = await crearProducto(clientaB, { nombre: "Río Ámbar" });
});

/** Opciones que hacen correr las reglas de acceso reales como esa persona (o sin sesión). */
function como(persona?: UsuarioDeTest) {
  return {
    overrideAccess: false as const,
    ...(persona ? { user: { ...persona, collection: "usuarios" as const } } : {}),
  };
}

/** El producto tal como está guardado, leído como sistema; `undefined` si ya no existe. */
async function guardado(id: number): Promise<Producto | undefined> {
  const { docs } = await payload.find({ collection: "productos", where: { id: { equals: id } }, depth: 0, overrideAccess: true });
  return docs[0];
}

async function cuantosSeLlaman(nombre: string): Promise<number> {
  const { totalDocs } = await payload.count({ collection: "productos", where: { nombre: { equals: nombre } }, overrideAccess: true });
  return totalDocs;
}

async function mensajesDe(respuesta: Response): Promise<string[]> {
  const cuerpo = (await respuesta.json()) as { errors?: Array<{ message: string; data?: { errors?: Array<{ message: string }> } }> };
  return (cuerpo.errors ?? []).flatMap((error) => [error.message, ...(error.data?.errors ?? []).map((detalle) => detalle.message)]);
}

/** Lo mínimo de un producto que se crea por un pedido: activo, con una foto del cliente. */
function datosDeProducto(nombre: string, imagen: number): Record<string, unknown> {
  return {
    nombre,
    casa: "Casa Formoseña",
    genero: "unisex",
    familia: "citrica",
    presentaciones: [{ etiqueta: "100 ml", precio: { monto: 48500, desde: false } }],
    imagen,
  };
}

function nombreUnico(base: string): string {
  return `${base} ${Math.random().toString(36).slice(2, 8)}`;
}

describe("productos entre clientes, por la API REST", () => {
  it("GET /api/productos trae solo los del propio cliente", async () => {
    const respuesta = await pedir("GET", "/api/productos?limit=1000", { como: titularA });
    expect(respuesta.status).toBe(200);
    const { docs } = (await respuesta.json()) as { docs: Producto[] };
    const ids = docs.map((doc) => doc.id);
    expect(ids).toContain(productoA.id);
    expect(ids).not.toContain(productoB.id);
    expect(docs.every((doc) => idDeRelacion(doc.clienta) === clientaA.id)).toBe(true);
  });

  it("GET /api/productos/<id> de otro cliente da 404 y no trae datos", async () => {
    const respuesta = await pedir("GET", `/api/productos/${productoB.id}`, { como: titularA });
    expect(respuesta.status).toBe(404);
    expect(await respuesta.text()).not.toContain("Río Ámbar");
  });

  it("PATCH de un producto de otro cliente se rechaza sin cambiarlo", async () => {
    const ajeno = await crearProducto(clientaB, { nombre: "Ajeno para editar" });
    const respuesta = await pedir("PATCH", `/api/productos/${ajeno.id}`, { como: titularA, json: { nombre: "Cambiado" } });
    expect([403, 404]).toContain(respuesta.status);
    expect((await guardado(ajeno.id))?.nombre).toBe("Ajeno para editar");
  });

  it("DELETE de un producto de otro cliente se rechaza y el producto sigue", async () => {
    const ajeno = await crearProducto(clientaB, { nombre: "Ajeno para borrar" });
    const respuesta = await pedir("DELETE", `/api/productos/${ajeno.id}`, { como: titularA });
    expect([403, 404]).toContain(respuesta.status);
    expect(await guardado(ajeno.id)).toBeDefined();
  });

  it("POST con el cliente de otro queda asignado al propio", async () => {
    const foto = await subirMedio(clientaA, "Frasco propio");
    const nombre = nombreUnico("Con cliente ajeno");
    const respuesta = await pedir("POST", "/api/productos", {
      como: titularA,
      json: { ...datosDeProducto(nombre, foto.id), clienta: clientaB.id },
    });
    expect(respuesta.status).toBe(201);
    const { doc } = (await respuesta.json()) as { doc: Producto };
    expect(idDeRelacion((await guardado(doc.id))?.clienta)).toBe(clientaA.id);
  });

  it("PATCH de clienta no la cambia", async () => {
    const propio = await crearProducto(clientaA, { nombre: "Propio para mudar" });
    const respuesta = await pedir("PATCH", `/api/productos/${propio.id}`, { como: titularA, json: { clienta: clientaB.id } });
    expect(respuesta.status).toBe(200);
    expect(idDeRelacion((await guardado(propio.id))?.clienta)).toBe(clientaA.id);
  });

  it("la edición en lote se rechaza sin cambiar ni lo propio ni lo ajeno", async () => {
    const propio = await crearProducto(clientaA, { nombre: "Propio en lote" });
    const ajeno = await crearProducto(clientaB, { nombre: "Ajeno en lote" });
    const respuesta = await pedir("PATCH", `/api/productos?where[id][in]=${propio.id},${ajeno.id}`, {
      como: titularA,
      json: { nombre: "Cambiado en lote" },
    });
    expect(respuesta.status).toBe(403);
    expect((await guardado(propio.id))?.nombre).toBe("Propio en lote");
    expect((await guardado(ajeno.id))?.nombre).toBe("Ajeno en lote");
  });

  it("el borrado en lote se rechaza y los dos siguen", async () => {
    const propio = await crearProducto(clientaA, { nombre: "Propio para borrar en lote" });
    const ajeno = await crearProducto(clientaB, { nombre: "Ajeno para borrar en lote" });
    const respuesta = await pedir("DELETE", `/api/productos?where[id][in]=${propio.id},${ajeno.id}`, { como: titularA });
    expect(respuesta.status).toBe(403);
    expect(await guardado(propio.id)).toBeDefined();
    expect(await guardado(ajeno.id)).toBeDefined();
  });

  it("nadie sin sesión lee productos por la API de Payload", async () => {
    const lista = await pedir("GET", "/api/productos");
    const uno = await pedir("GET", `/api/productos/${productoA.id}`);
    expect(lista.status).toBe(403);
    expect(uno.status).toBe(403);
    expect(await uno.text()).not.toContain("Nordeste Rose");
  });

  it("GraphQL no entrega productos, aun con la sesión de su cliente", async () => {
    const respuesta = await GRAPHQL_POST(configPromise)(
      new NextRequest("http://localhost:3001/api/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `JWT ${await iniciarSesion(titularA)}` },
        body: JSON.stringify({ query: "{ Productos { docs { id nombre } } }" }),
      }),
    );
    expect(respuesta.status).toBe(404);
    expect(await respuesta.text()).not.toContain("Nordeste Rose");
  });
});

describe("productos entre clientes, por la API local con las reglas activas", () => {
  it("find trae solo los del propio cliente", async () => {
    const { docs } = await payload.find({ collection: "productos", limit: 1000, ...como(titularA) });
    expect(docs.map((doc) => doc.id)).toContain(productoA.id);
    expect(docs.map((doc) => doc.id)).not.toContain(productoB.id);
  });

  it("findByID de otro cliente no lo encuentra", async () => {
    await expect(payload.findByID({ collection: "productos", id: productoB.id, ...como(titularA) })).rejects.toBeInstanceOf(NotFound);
  });

  it("update de otro cliente se rechaza sin cambiarlo", async () => {
    const ajeno = await crearProducto(clientaB, { nombre: "Ajeno local para editar" });
    const intento = payload.update({ collection: "productos", id: ajeno.id, data: { nombre: "Cambiado" }, ...como(titularA) });
    await expect(intento).rejects.toSatisfy((error) => error instanceof Forbidden || error instanceof NotFound);
    expect((await guardado(ajeno.id))?.nombre).toBe("Ajeno local para editar");
  });

  it("delete de otro cliente se rechaza y el producto sigue", async () => {
    const ajeno = await crearProducto(clientaB, { nombre: "Ajeno local para borrar" });
    const intento = payload.delete({ collection: "productos", id: ajeno.id, ...como(titularA) });
    await expect(intento).rejects.toSatisfy((error) => error instanceof Forbidden || error instanceof NotFound);
    expect(await guardado(ajeno.id)).toBeDefined();
  });

  it("create con el cliente de otro queda asignado al propio", async () => {
    const foto = await subirMedio(clientaA, "Frasco local");
    const creado = await payload.create({
      collection: "productos",
      data: { ...datosDeProducto(nombreUnico("Local con cliente ajeno"), foto.id), clienta: clientaB.id } as never,
      ...como(titularA),
    });
    expect(idDeRelacion((await guardado(creado.id))?.clienta)).toBe(clientaA.id);
  });

  it("update de clienta no la cambia", async () => {
    const propio = await crearProducto(clientaA, { nombre: "Propio local para mudar" });
    await payload.update({ collection: "productos", id: propio.id, data: { clienta: clientaB.id }, ...como(titularA) });
    expect(idDeRelacion((await guardado(propio.id))?.clienta)).toBe(clientaA.id);
  });

  it("la edición en lote se rechaza sin cambiar nada", async () => {
    const propio = await crearProducto(clientaA, { nombre: "Propio local en lote" });
    const ajeno = await crearProducto(clientaB, { nombre: "Ajeno local en lote" });
    const intento = payload.update({
      collection: "productos",
      where: { id: { in: [propio.id, ajeno.id] } },
      data: { nombre: "Cambiado en lote" },
      ...como(titularA),
    });
    await expect(intento).rejects.toMatchObject({ status: 403 });
    expect((await guardado(propio.id))?.nombre).toBe("Propio local en lote");
    expect((await guardado(ajeno.id))?.nombre).toBe("Ajeno local en lote");
  });

  it("sin sesión no lee nada", async () => {
    await expect(payload.find({ collection: "productos", ...como() })).rejects.toBeInstanceOf(Forbidden);
  });
});

describe("la foto de un producto", () => {
  it("un producto no usa una foto de otro cliente, ni al crearlo ni al cambiarlo", async () => {
    const fotoAjena = await subirMedio(clientaB, "Frasco del otro cliente");
    const nombre = nombreUnico("Con foto ajena");
    const alCrear = await pedir("POST", "/api/productos", { como: titularA, json: datosDeProducto(nombre, fotoAjena.id) });
    expect(alCrear.status).toBe(400);
    expect(await mensajesDe(alCrear)).toContain(MENSAJE_FOTO_AJENA);
    expect(await cuantosSeLlaman(nombre)).toBe(0);

    const propio = await crearProducto(clientaA, { nombre: "Propio para cambiar la foto" });
    const alCambiar = await pedir("PATCH", `/api/productos/${propio.id}`, { como: titularA, json: { imagen: fotoAjena.id } });
    expect(alCambiar.status).toBe(400);
    expect(await mensajesDe(alCambiar)).toContain(MENSAJE_FOTO_AJENA);
    expect((await guardado(propio.id))?.imagen).toBe(propio.imagen);
  });

  it("pasar un producto a otro cliente con la foto del primero se rechaza", async () => {
    const axs = await crearAdministradorAxs();
    const propio = await crearProducto(clientaA, { nombre: "Para mudar con su foto" });
    const respuesta = await pedir("PATCH", `/api/productos/${propio.id}`, { como: axs, json: { clienta: clientaB.id } });
    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(MENSAJE_FOTO_AJENA);
    expect(idDeRelacion((await guardado(propio.id))?.clienta)).toBe(clientaA.id);
  });

  it("un producto activo sin foto no se guarda", async () => {
    const nombre = nombreUnico("Activo sin foto");
    const { imagen: _imagen, ...sinFoto } = datosDeProducto(nombre, 0);
    const respuesta = await pedir("POST", "/api/productos", { como: titularA, json: sinFoto });
    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(MENSAJE_SIN_FOTO);
    expect(await cuantosSeLlaman(nombre)).toBe(0);

    const propio = await crearProducto(clientaA, { nombre: "Propio para quitarle la foto" });
    const alQuitar = await pedir("PATCH", `/api/productos/${propio.id}`, { como: titularA, json: { imagen: null } });
    expect(alQuitar.status).toBe(400);
    expect(await mensajesDe(alQuitar)).toContain(MENSAJE_SIN_FOTO);
    expect((await guardado(propio.id))?.imagen).toBe(propio.imagen);
  });

  it("un producto inactivo sin foto sí se guarda", async () => {
    const nombre = nombreUnico("Inactivo sin foto");
    const { imagen: _imagen, ...sinFoto } = datosDeProducto(nombre, 0);
    const respuesta = await pedir("POST", "/api/productos", { como: titularA, json: { ...sinFoto, activo: false } });
    expect(respuesta.status).toBe(201);
    expect(await cuantosSeLlaman(nombre)).toBe(1);
  });

  it("un producto de ejemplo sin foto sí se guarda", async () => {
    const nombre = nombreUnico("De ejemplo sin foto");
    const { imagen: _imagen, ...sinFoto } = datosDeProducto(nombre, 0);
    // Lo escribe el sistema (la carga, los hooks de la plantilla): con `overrideAccess`, que deja escribir `deEjemplo`.
    await payload.create({ collection: "productos", data: { ...sinFoto, clienta: clientaA.id, deEjemplo: true } as never, overrideAccess: true });
    expect(await cuantosSeLlaman(nombre)).toBe(1);
  });

  it("una foto de un producto no se borra", async () => {
    const propio = await crearProducto(clientaA, { nombre: "Con su foto puesta" });
    const respuesta = await pedir("DELETE", `/api/medios/${propio.imagen as number}`, { como: titularA });
    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(MENSAJE_FOTO_EN_USO);
    const { totalDocs } = await payload.count({ collection: "medios", where: { id: { equals: propio.imagen as number } }, overrideAccess: true });
    expect(totalDocs).toBe(1);
  });
});

describe("lo que solo escribe el sistema", () => {
  it("una persona del cliente no marca un producto como de ejemplo", async () => {
    const foto = await subirMedio(clientaA, "Frasco para el ejemplo");
    const nombre = nombreUnico("Quiere ser de ejemplo");
    const alCrear = await pedir("POST", "/api/productos", { como: titularA, json: { ...datosDeProducto(nombre, foto.id), deEjemplo: true } });
    expect(alCrear.status).toBe(201);
    const { doc } = (await alCrear.json()) as { doc: Producto };
    expect((await guardado(doc.id))?.deEjemplo).toBe(false);

    await pedir("PATCH", `/api/productos/${doc.id}`, { como: titularA, json: { deEjemplo: true } });
    await payload.update({ collection: "productos", id: doc.id, data: { deEjemplo: true }, ...como(titularA) });
    expect((await guardado(doc.id))?.deEjemplo).toBe(false);
  });
});

describe("el máximo de productos por cliente", () => {
  it("nace en el valor inicial", async () => {
    const parametros = await payload.findGlobal({ slug: "parametros", overrideAccess: true });
    expect(parametros.maximoDeProductos).toBe(MAXIMO_DE_PRODUCTOS_INICIAL);
    expect(MAXIMO_DE_PRODUCTOS_INICIAL).toBe(300);
  });

  it("al llegar al máximo no se crea otro", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    await payload.updateGlobal({ slug: "parametros", data: { maximoDeProductos: 2 }, overrideAccess: true });
    try {
      await crearProducto(clienta, { nombre: "Primero del tope" });
      await crearProducto(clienta, { nombre: "Segundo del tope" });
      const foto = await subirMedio(clienta, "Frasco del tercero");
      const nombre = nombreUnico("Tercero del tope");
      const respuesta = await pedir("POST", "/api/productos", { como: titular, json: datosDeProducto(nombre, foto.id) });
      expect(respuesta.status).toBe(400);
      expect(await mensajesDe(respuesta)).toContain("Llegaste al máximo de 2 productos. Desactivá o borrá alguno, o escribinos.");
      expect(await cuantosSeLlaman(nombre)).toBe(0);
      // El tope es de cada cliente: otro con menos productos sí crea.
      const otra = await crearClienta();
      await crearProducto(otra);
      const deLaOtra = await pedir("POST", "/api/productos", {
        como: await crearDuena(otra),
        json: datosDeProducto(nombreUnico("De otro cliente"), (await subirMedio(otra)).id),
      });
      expect(deLaOtra.status).toBe(201);
    } finally {
      await payload.updateGlobal({ slug: "parametros", data: { maximoDeProductos: MAXIMO_DE_PRODUCTOS_INICIAL }, overrideAccess: true });
    }
  });

  it("al mudar un producto, el cliente de destino tampoco pasa su máximo", async () => {
    const origen = await crearClienta();
    const llena = await crearClienta();
    const conLugar = await crearClienta();
    const deTres = await crearPersona({ tipo: "clienta", clientas: [origen, llena, conLugar], perfiles: [await perfilDuena()] });
    await payload.updateGlobal({ slug: "parametros", data: { maximoDeProductos: 2 }, overrideAccess: true });
    try {
      const deLaLlena = await crearProducto(llena, { nombre: "Primero de la llena" });
      await crearProducto(llena, { nombre: "Segundo de la llena" });
      // Sin foto e inactivo: la foto del cliente de origen no traba la mudanza, así lo que se prueba es el máximo.
      const aMudar = await crearProducto(origen, { nombre: "Para mudar", imagen: null, activo: false });

      const alLleno = await pedir("PATCH", `/api/productos/${aMudar.id}`, { como: deTres, json: { clienta: llena.id } });
      expect(alLleno.status).toBe(400);
      expect(await mensajesDe(alLleno)).toContain("Llegaste al máximo de 2 productos. Desactivá o borrá alguno, o escribinos.");
      expect(idDeRelacion((await guardado(aMudar.id))?.clienta)).toBe(origen.id);

      // Un cliente con lugar sí lo recibe, y uno lleno sigue editando lo suyo.
      const alQueTieneLugar = await pedir("PATCH", `/api/productos/${aMudar.id}`, { como: deTres, json: { clienta: conLugar.id } });
      expect(alQueTieneLugar.status).toBe(200);
      expect(idDeRelacion((await guardado(aMudar.id))?.clienta)).toBe(conLugar.id);
      const enLaLlena = await pedir("PATCH", `/api/productos/${deLaLlena.id}`, { como: deTres, json: { nombre: "Renombrado en la llena" } });
      expect(enLaLlena.status).toBe(200);
    } finally {
      await payload.updateGlobal({ slug: "parametros", data: { maximoDeProductos: MAXIMO_DE_PRODUCTOS_INICIAL }, overrideAccess: true });
    }
  });

  it("el parámetro va de 1 a 2000", async () => {
    const axs = await crearAdministradorAxs();
    for (const valor of [0, 2001]) {
      const respuesta = await pedir("POST", "/api/globals/parametros", { como: axs, json: { maximoDeProductos: valor } });
      expect(respuesta.status).toBe(400);
      const cuerpo = (await respuesta.json()) as { errors?: Array<{ data?: { errors?: Array<{ message: string; path: string }> } }> };
      expect(cuerpo.errors?.[0]?.data?.errors).toContainEqual(
        expect.objectContaining({ message: "El máximo de productos va de 1 a 2000.", path: "maximoDeProductos" }),
      );
    }
    for (const valor of [1, 2000]) {
      expect((await pedir("POST", "/api/globals/parametros", { como: axs, json: { maximoDeProductos: valor } })).status).toBe(200);
    }
    await payload.updateGlobal({ slug: "parametros", data: { maximoDeProductos: MAXIMO_DE_PRODUCTOS_INICIAL }, overrideAccess: true });
  });
});

describe("el orden y el panel", () => {
  it("los productos se ordenan como en el panel", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const primero = await crearProducto(clienta, { nombre: "Primero en la lista" });
    const segundo = await crearProducto(clienta, { nombre: "Segundo en la lista" });
    const tercero = await crearProducto(clienta, { nombre: "Tercero en la lista" });
    const nombres = async () => {
      const respuesta = await pedir("GET", "/api/productos?depth=0", { como: titular });
      return ((await respuesta.json()) as { docs: Producto[] }).docs.map((doc) => doc.nombre);
    };
    expect(await nombres()).toEqual(["Primero en la lista", "Segundo en la lista", "Tercero en la lista"]);

    // Lo que hace el panel al arrastrar el tercero arriba del primero.
    const respuesta = await pedir("POST", "/api/reorder", {
      como: titular,
      json: {
        collectionSlug: "productos",
        docsToMove: [tercero.id],
        newKeyWillBe: "less",
        orderableFieldName: "_order",
        target: { id: primero.id, key: (await guardado(primero.id))?._order },
      },
    });
    expect(respuesta.status).toBe(200);
    expect(await nombres()).toEqual(["Tercero en la lista", "Primero en la lista", "Segundo en la lista"]);
    // Solo se movió el arrastrado: los otros dos conservan su lugar guardado.
    expect((await guardado(primero.id))?._order).toBe(primero._order);
    expect((await guardado(segundo.id))?._order).toBe(segundo._order);
    expect((await guardado(tercero.id))?._order).not.toBe(tercero._order);
  });

  it("reordenar un producto de otro cliente se rechaza y su orden no cambia", async () => {
    const ajeno = await crearProducto(clientaB, { nombre: "Ajeno para reordenar" });
    const antes = (await guardado(ajeno.id))?._order;
    const respuesta = await pedir("POST", "/api/reorder", {
      como: titularA,
      json: {
        collectionSlug: "productos",
        docsToMove: [ajeno.id],
        newKeyWillBe: "less",
        orderableFieldName: "_order",
        target: { id: productoA.id, key: (await guardado(productoA.id))?._order },
      },
    });
    expect(respuesta.status).toBe(403);
    expect((await guardado(ajeno.id))?._order).toBe(antes);
  });

  it("la colección de productos filtra por el espacio y no tiene edición ni borrado en masa", async () => {
    const coleccion = (await configPromise).collections.find((registrada) => registrada.slug === "productos");
    expect(coleccion?.admin.baseFilter).toBeTypeOf("function");
    expect(coleccion?.disableBulkEdit).toBe(true);
    expect(coleccion?.disableBulkDelete).toBe(true);
  });

  it("quien no tiene productos.ver no los lee, y quien solo los ve no los crea, no los edita ni los borra", async () => {
    const clienta = await crearClienta();
    const sinPermiso = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] })] });
    const soloVe = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["productos.ver", "fotos.ver"] })],
    });
    const propio = await crearProducto(clienta, { nombre: "Para mirar" });
    const nombre = nombreUnico("Creado por quien solo mira");

    expect((await pedir("GET", "/api/productos", { como: sinPermiso })).status).toBe(403);
    expect((await pedir("GET", `/api/productos/${propio.id}`, { como: soloVe })).status).toBe(200);
    expect((await pedir("POST", "/api/productos", { como: soloVe, json: datosDeProducto(nombre, (await subirMedio(clienta)).id) })).status).toBe(403);
    expect((await pedir("PATCH", `/api/productos/${propio.id}`, { como: soloVe, json: { nombre: "Cambiado" } })).status).toBe(403);
    expect((await pedir("DELETE", `/api/productos/${propio.id}`, { como: soloVe })).status).toBe(403);
    expect(await cuantosSeLlaman(nombre)).toBe(0);
    expect((await guardado(propio.id))?.nombre).toBe("Para mirar");
  });

  it("nadie sin sesión crea, cambia ni borra productos", async () => {
    const propio = await crearProducto(clientaA, { nombre: "Sin sesión no se toca" });
    const nombre = nombreUnico("Creado sin sesión");

    expect((await pedir("POST", "/api/productos", { json: { ...datosDeProducto(nombre, propio.imagen as number), clienta: clientaA.id } })).status).toBe(403);
    expect((await pedir("PATCH", `/api/productos/${propio.id}`, { json: { nombre: "Cambiado" } })).status).toBe(403);
    expect((await pedir("DELETE", `/api/productos/${propio.id}`)).status).toBe(403);
    expect(await cuantosSeLlaman(nombre)).toBe(0);
    expect((await guardado(propio.id))?.nombre).toBe("Sin sesión no se toca");
  });
});

describe("al borrar un cliente", () => {
  it("sus productos quedan sin cliente, como sus fotos, y nadie de un cliente los alcanza", async () => {
    const clienta = await crearClienta();
    const producto = await crearProducto(clienta, { nombre: "De un cliente que se va" });
    const foto = producto.imagen as number;

    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true });

    const queda = await guardado(producto.id);
    expect(queda).toBeDefined();
    expect(queda?.clienta ?? null).toBeNull();
    const { docs } = await payload.find({ collection: "medios", where: { id: { equals: foto } }, depth: 0, overrideAccess: true });
    expect(docs).toHaveLength(1);
    expect(docs[0]?.clienta ?? null).toBeNull();
    const { docs: queVeOtra } = await payload.find({ collection: "productos", limit: 1000, ...como(titularA) });
    expect(queVeOtra.map((doc) => doc.id)).not.toContain(producto.id);
  });
});

describe("quien trabaja para varios clientes", () => {
  it("elige el cliente del producto, solo entre los suyos, y tiene que elegir uno", async () => {
    const clientaC = await crearClienta();
    const deDos = await crearPersona({ tipo: "clienta", clientas: [clientaA, clientaC], perfiles: [await perfilDuena()] });
    const fotoDeB = await subirMedio(clientaB, "Frasco de un cliente ajeno");
    const fotoDeC = await subirMedio(clientaC, "Frasco del segundo cliente");
    const fuera = nombreUnico("En un cliente ajeno");
    const sinElegir = nombreUnico("Sin cliente elegido");
    const enC = nombreUnico("En el segundo cliente");

    const alAjeno = await pedir("POST", "/api/productos", { como: deDos, json: { ...datosDeProducto(fuera, fotoDeB.id), clienta: clientaB.id } });
    // En el espacio Axs no hay cliente por defecto: quien elige tiene que elegir uno.
    const sinCliente = await pedir("POST", "/api/productos", { como: await crearAdministradorAxs(), json: datosDeProducto(sinElegir, fotoDeC.id) });
    const alSegundo = await pedir("POST", "/api/productos", { como: deDos, json: { ...datosDeProducto(enC, fotoDeC.id), clienta: clientaC.id } });

    expect(alAjeno.status).toBe(400);
    expect(await mensajesDe(alAjeno)).toContain("Ese cliente no está entre los asignados.");
    expect(sinCliente.status).toBe(400);
    expect(await mensajesDe(sinCliente)).toContain("Hay que elegir de qué cliente es este producto.");
    expect(alSegundo.status).toBe(201);
    expect(await cuantosSeLlaman(fuera)).toBe(0);
    expect(await cuantosSeLlaman(sinElegir)).toBe(0);
    const { doc } = (await alSegundo.json()) as { doc: Producto };
    expect(idDeRelacion((await guardado(doc.id))?.clienta)).toBe(clientaC.id);
  });

  it("no pasa un producto a un cliente que no es suyo", async () => {
    const clientaC = await crearClienta();
    const deDos = await crearPersona({ tipo: "clienta", clientas: [clientaA, clientaC], perfiles: [await perfilDuena()] });
    const propio = await crearProducto(clientaA, { nombre: "De uno de sus clientes", imagen: null, activo: false });

    const respuesta = await pedir("PATCH", `/api/productos/${propio.id}`, { como: deDos, json: { clienta: clientaB.id } });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain("Ese cliente no está entre los asignados.");
    expect(idDeRelacion((await guardado(propio.id))?.clienta)).toBe(clientaA.id);
  });
});
