import { ValidationError } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { Clienta, Producto } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { contenidoMinimoDeDecants, contenidoMinimoDeMarcaPersonal, crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";

/**
 * La marca y el nombre de cada opción según el molde del sitio del cliente (tarea 1 del molde de comercios, diseño 5.2). La colección
 * ya no los exige (`required`): en comercios la marca puede quedar vacía y, con una sola opción, también su nombre. En perfumes, en
 * decants y para un cliente sin sitio los sigue pidiendo una regla de cada guardado, del estilo de la del género y la familia, que
 * rechaza exactamente lo que rechazaba `required` (sin valor, nulo o vacío; F11 del preflight). El molde sale del sitio del cliente,
 * leído de la base, en cada guardado y para todos.
 */

const MENSAJE_DE_LA_CASA = "Escribí la casa del perfume.";
const MENSAJE_DE_LA_ETIQUETA = "Escribí la etiqueta de la presentación.";
const MENSAJE_DE_LAS_OPCIONES = "Con más de una opción, cada una lleva su nombre.";

/** Lo que un producto de comercios no tiene: ni género ni familia (son datos de perfume). */
const SIN_DATOS_DE_PERFUME = { genero: null, familia: null } as const;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Un cliente con un sitio en borrador del molde que se pide: el de perfumes, el de decants o el de comercios. */
async function clienteDe(molde: "perfumes" | "decants" | "comercios"): Promise<Clienta> {
  const clienta = await crearClienta();
  const datos =
    molde === "decants"
      ? await contenidoMinimoDeDecants(clienta)
      : { ...(await contenidoMinimoDeMarcaPersonal(clienta)), molde, paleta: molde === "perfumes" ? "azahar" : "lapacho" };
  await crearSitio(clienta, { publicado: false, datos });
  return clienta;
}

/** Los mensajes de un rechazo de la API local y la ruta de cada uno. */
async function rechazo(promesa: Promise<unknown>): Promise<Array<{ message: string; path: string }>> {
  try {
    await promesa;
  } catch (error) {
    if (error instanceof ValidationError) return (error.data as { errors: Array<{ message: string; path: string }> }).errors;
    throw error;
  }
  throw new Error("Se esperaba un rechazo y el guardado pasó");
}

function presentacion(etiqueta: string | null, monto = 18700): NonNullable<Producto["presentaciones"]>[number] {
  return { etiqueta, precio: { monto, desde: false } };
}

async function leido(producto: Pick<Producto, "id">): Promise<Producto> {
  return payload.findByID({ collection: "productos", id: producto.id, depth: 0, overrideAccess: true });
}

describe("la marca según el molde del sitio del cliente", () => {
  it("en perfumes un producto sin casa se rechaza con «Escribí la casa del perfume.»", async () => {
    const clienta = await clienteDe("perfumes");

    // Sin la casa, con la casa nula y con la casa vacía: lo mismo que rechazaba `required`.
    for (const casa of [undefined, null, ""]) {
      expect(await rechazo(crearProducto(clienta, { casa })), String(casa)).toEqual([{ message: MENSAJE_DE_LA_CASA, path: "casa" }]);
    }
    // Se juzga el resultado: sacársela a uno que la tenía también se rechaza, y lo guardado no cambia.
    const producto = await crearProducto(clienta);
    expect(await rechazo(payload.update({ collection: "productos", id: producto.id, data: { casa: "" }, overrideAccess: true }))).toEqual([
      { message: MENSAJE_DE_LA_CASA, path: "casa" },
    ]);
    expect((await leido(producto)).casa).toBe("Casa de prueba");
  });

  it("en decants también", async () => {
    const clienta = await clienteDe("decants");

    expect(await rechazo(crearProducto(clienta, { casa: "" }))).toEqual([{ message: MENSAJE_DE_LA_CASA, path: "casa" }]);
  });

  it("un cliente sin sitio también", async () => {
    const clienta = await crearClienta();

    expect(await rechazo(crearProducto(clienta, { casa: null }))).toEqual([{ message: MENSAJE_DE_LA_CASA, path: "casa" }]);
  });

  it("en comercios un producto sin marca se guarda y se lee con la casa vacía", async () => {
    const clienta = await clienteDe("comercios");

    const producto = await crearProducto(clienta, { ...SIN_DATOS_DE_PERFUME, casa: undefined });
    const vacia = await crearProducto(clienta, { ...SIN_DATOS_DE_PERFUME, casa: "" });

    expect((await leido(producto)).casa ?? "").toBe("");
    expect((await leido(vacia)).casa ?? "").toBe("");
    // Y se le puede sacar a uno que la tenía.
    const conMarca = await crearProducto(clienta, { ...SIN_DATOS_DE_PERFUME, casa: "Taller Guaicurú" });
    await payload.update({ collection: "productos", id: conMarca.id, data: { casa: null }, overrideAccess: true });
    expect((await leido(conMarca)).casa ?? "").toBe("");
  });
});

describe("el nombre de cada opción según el molde del sitio del cliente", () => {
  it("en perfumes una presentación sin etiqueta se rechaza con «Escribí la etiqueta de la presentación.» en presentaciones.0.etiqueta", async () => {
    const clienta = await clienteDe("perfumes");

    for (const etiqueta of [null, ""]) {
      expect(await rechazo(crearProducto(clienta, { presentaciones: [presentacion(etiqueta)] })), String(etiqueta)).toEqual([
        { message: MENSAJE_DE_LA_ETIQUETA, path: "presentaciones.0.etiqueta" },
      ]);
    }
    // Cada presentación sin etiqueta, con su ruta, como lo marcaba `required`.
    expect(await rechazo(crearProducto(clienta, { presentaciones: [presentacion("100 ml"), presentacion(""), presentacion(null)] }))).toEqual([
      { message: MENSAJE_DE_LA_ETIQUETA, path: "presentaciones.1.etiqueta" },
      { message: MENSAJE_DE_LA_ETIQUETA, path: "presentaciones.2.etiqueta" },
    ]);
  });

  it("en decants y para un cliente sin sitio también", async () => {
    for (const clienta of [await clienteDe("decants"), await crearClienta()]) {
      expect(await rechazo(crearProducto(clienta, { presentaciones: [presentacion("")] }))).toEqual([
        { message: MENSAJE_DE_LA_ETIQUETA, path: "presentaciones.0.etiqueta" },
      ]);
    }
  });

  it("en comercios una sola opción sin nombre se guarda", async () => {
    const clienta = await clienteDe("comercios");

    const producto = await crearProducto(clienta, { ...SIN_DATOS_DE_PERFUME, casa: null, presentaciones: [presentacion(null, 12400)] });

    const guardado = await leido(producto);
    expect(guardado.presentaciones).toHaveLength(1);
    expect(guardado.presentaciones[0]?.etiqueta ?? "").toBe("");
    expect(guardado.presentaciones[0]?.precio?.monto).toBe(12400);
  });

  it("en comercios dos opciones y una sin nombre se rechaza con «Con más de una opción, cada una lleva su nombre.»", async () => {
    const clienta = await clienteDe("comercios");

    expect(await rechazo(crearProducto(clienta, { ...SIN_DATOS_DE_PERFUME, presentaciones: [presentacion("S"), presentacion("")] }))).toEqual([
      { message: MENSAJE_DE_LAS_OPCIONES, path: "presentaciones.1.etiqueta" },
    ]);
    // Un nombre de puros espacios tampoco es un nombre.
    expect(await rechazo(crearProducto(clienta, { ...SIN_DATOS_DE_PERFUME, presentaciones: [presentacion("  "), presentacion("M")] }))).toEqual([
      { message: MENSAJE_DE_LAS_OPCIONES, path: "presentaciones.0.etiqueta" },
    ]);
    // Sumarle una segunda opción a una sola sin nombre también: se juzga el resultado.
    const producto = await crearProducto(clienta, { ...SIN_DATOS_DE_PERFUME, presentaciones: [presentacion(null)] });
    expect(
      await rechazo(payload.update({ collection: "productos", id: producto.id, data: { presentaciones: [presentacion(null), presentacion("Negra")] }, overrideAccess: true })),
    ).toEqual([{ message: MENSAJE_DE_LAS_OPCIONES, path: "presentaciones.0.etiqueta" }]);
  });
});

describe("las dos reglas", () => {
  it("con el actor de sistema y overrideAccess la regla vale igual", async () => {
    const clienta = await clienteDe("perfumes");
    const guardar = (data: Record<string, unknown>) =>
      payload.create({
        collection: "productos",
        data: { nombre: "Ámbar Zarqa", genero: "unisex", familia: "oriental", activo: false, clienta: clienta.id, ...data } as never,
        depth: 0,
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });

    expect(await rechazo(guardar({ presentaciones: [presentacion("100 ml")] }))).toEqual([{ message: MENSAJE_DE_LA_CASA, path: "casa" }]);
    expect(await rechazo(guardar({ casa: "Dar Al Rimal", presentaciones: [presentacion("")] }))).toEqual([
      { message: MENSAJE_DE_LA_ETIQUETA, path: "presentaciones.0.etiqueta" },
    ]);
  });

  it("en perfumes un producto con casa y etiquetas se guarda como siempre", async () => {
    const clienta = await clienteDe("perfumes");

    const producto = await crearProducto(clienta, { casa: "Dar Al Rimal", presentaciones: [presentacion("100 ml", 82400), presentacion("Decant 10 ml", 10900)] });

    const guardado = await leido(producto);
    expect(guardado.casa).toBe("Dar Al Rimal");
    expect(guardado.presentaciones.map((fila) => fila.etiqueta)).toEqual(["100 ml", "Decant 10 ml"]);
  });

  it("en perfumes una casa o una etiqueta de puros espacios se guarda como hoy: la regla rechaza lo mismo que el obligatorio de antes", async () => {
    // `required` de Payload rechaza solo lo que no tiene valor (sin valor, nulo o vacío); los espacios los deja (F11 del preflight).
    const clienta = await clienteDe("perfumes");

    const producto = await crearProducto(clienta, { casa: " ", presentaciones: [presentacion(" ")] });

    expect((await leido(producto)).casa).toBe(" ");
  });
});
