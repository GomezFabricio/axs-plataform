import { rmSync } from "node:fs";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, MOLDES } from "@axs/cms-client";
import { contenidoDeCasaBenitez, PRODUCTOS_DE_DEMOSTRACION } from "@axs/cms-client/fixtures";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { idDeRelacion } from "@/permisos/persona";
import { cargarElSitioDeCasaBenitez, seccionDeCasaBenitezParaPayload } from "@/seed/casaBenitez";
import { cargarSitiosDeMuestra, OPCIONES_DEL_SISTEMA } from "@/seed/muestra";
import { armarCarpetaDeFotosDeProductos, olvidarLasFotos } from "../soporte/carpetaDeFotosDeProductos";
import { obtenerPayloadDeTest, publicadoDe } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * La carga de Casa Benítez, la demo a medida de una perfumería (diseño del molde de perfumerías, sección 11): el cliente, sus 18
 * productos de demostración y su sitio publicado con el molde `casaBenitez`, en el mismo orden que la muestra de perfumes (los
 * productos primero, después el sitio, D42). Usa los mismos productos que Perfumería Acosta: sus fotos llevan el nombre del cliente
 * delante, así Payload no las renombra y repetir la carga no las vuelve a subir (D67).
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function clienta(): Promise<Clienta> {
  const { docs } = await payload.find({ collection: "clientas", where: { slug: { equals: "casa-benitez" } }, limit: 2, depth: 0, overrideAccess: true });
  expect(docs).toHaveLength(1);
  return docs[0]!;
}

async function sitio(deLaClienta: Clienta): Promise<Sitio> {
  const { docs } = await payload.find({ collection: "sitios", where: { clienta: { equals: deLaClienta.id } }, limit: 2, depth: 0, draft: true, overrideAccess: true });
  expect(docs).toHaveLength(1);
  return docs[0]!;
}

async function productos(deLaClienta: Clienta): Promise<Producto[]> {
  const { docs } = await payload.find({ collection: "productos", where: { clienta: { equals: deLaClienta.id } }, depth: 0, limit: 100, sort: "_order", overrideAccess: true });
  return docs;
}

async function contenidoPublicado() {
  const respuesta = await pedir("GET", "/api/sitios/casa-benitez/contenido");
  expect(respuesta.status).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

const contarMedios = async () => (await payload.count({ collection: "medios", overrideAccess: true })).totalDocs;

describe("la carga de Casa Benítez", () => {
  it("deja publicado el sitio con el molde casaBenitez, cada tipo del molde y los 18 productos en el catálogo", async () => {
    await cargarElSitioDeCasaBenitez(payload);

    const deCasaBenitez = await clienta();
    expect(deCasaBenitez.nombre).toBe("Casa Benítez");
    const publicado = await publicadoDe(await sitio(deCasaBenitez));
    expect(publicado).not.toBeNull();
    expect(publicado!.molde).toBe("casaBenitez");
    expect(publicado!.paleta).toBe("casaBenitezPiedra");

    const contenido = await contenidoPublicado();
    expect(contenido.ajustes.molde).toBe("casaBenitez");
    expect(contenido.secciones.map((seccion) => seccion.tipo)).toEqual(Object.keys(MOLDES.casaBenitez.tipos));
    const catalogo = contenido.secciones.find((seccion) => seccion.tipo === "catalogo");
    const delCatalogo = catalogo?.tipo === "catalogo" ? catalogo.productos : [];
    expect(delCatalogo.map((producto) => producto.nombre)).toEqual(PRODUCTOS_DE_DEMOSTRACION.map((producto) => producto.nombre));
    for (const producto of delCatalogo) expect(producto.imagen?.url, producto.nombre).toBeTruthy();
  });

  it("el pie dice que es una demo (en el contenido cargado)", async () => {
    await cargarElSitioDeCasaBenitez(payload);

    const contenido = await contenidoPublicado();
    expect(contenido.ajustes.pie.nota).toBe("Sitio de demostración de Axs. Casa Benítez es una perfumería inventada.");
    expect(contenido.ajustes.pie.nota).toBe(contenidoDeCasaBenitez.ajustes.pie.nota);
  });

  it("las secciones de lujo salen con sus productos del cliente y su material", async () => {
    // Con Acosta cargada antes, los ids de los productos de Casa Benítez no son los del fixture (su posición): la carga los busca.
    await cargarSitiosDeMuestra(payload);
    await cargarElSitioDeCasaBenitez(payload);

    const contenido = await contenidoPublicado();
    const pasarela = contenido.secciones.find((seccion) => seccion.tipo === "pasarelaDeProductos");
    const estrella = contenido.secciones.find((seccion) => seccion.tipo === "productoEstrella");
    expect(pasarela?.tipo === "pasarelaDeProductos" ? pasarela.diapositivas.map(({ producto, material }) => [producto.nombre, material]) : []).toEqual([
      ["Ámbar Zarqa", "ambar-zarqa"],
      ["Midad Noir", "midad-noir"],
      ["Patio de Azahar", "patio-de-azahar"],
      ["Lapacho", "lapacho"],
      ["Monte Adentro", "monte-adentro"],
    ]);
    expect(estrella?.tipo === "productoEstrella" ? [estrella.producto?.nombre, estrella.material] : []).toEqual(["Lapacho", "lapacho-secuencia"]);
    // Los productos del lujo son los del cliente de Casa Benítez, no los de otra muestra con el mismo nombre.
    const ids = new Set((await productos(await clienta())).map((producto) => producto.id));
    for (const { producto } of pasarela?.tipo === "pasarelaDeProductos" ? pasarela.diapositivas : []) expect(ids.has(producto.id), producto.nombre).toBe(true);
    expect(ids.has(estrella?.tipo === "productoEstrella" ? (estrella.producto?.id ?? -1) : -1)).toBe(true);
  });

  it("repetirla no duplica medios ni productos, aunque Perfumería Acosta tenga los mismos productos", async () => {
    await cargarSitiosDeMuestra(payload);
    await cargarElSitioDeCasaBenitez(payload);
    const medios = await contarMedios();
    const antes = await productos(await clienta());

    await cargarSitiosDeMuestra(payload);
    await cargarElSitioDeCasaBenitez(payload);
    await cargarElSitioDeCasaBenitez(payload);

    expect(await contarMedios()).toBe(medios);
    const despues = await productos(await clienta());
    expect(despues).toHaveLength(PRODUCTOS_DE_DEMOSTRACION.length);
    expect(despues.map((producto) => producto.id)).toEqual(antes.map((producto) => producto.id));
  });

  it("cada producto tiene su propio medio, del cliente y con el nombre del cliente delante", async () => {
    await cargarSitiosDeMuestra(payload);
    await cargarElSitioDeCasaBenitez(payload);
    const deCasaBenitez = await clienta();

    const suyos = await productos(deCasaBenitez);
    const fotos = suyos.map((producto) => idDeRelacion(producto.imagen));
    expect(new Set(fotos).size).toBe(PRODUCTOS_DE_DEMOSTRACION.length);
    for (const [posicion, producto] of suyos.entries()) {
      const medio = await payload.findByID({ collection: "medios", id: fotos[posicion]!, depth: 0, overrideAccess: true });
      const deDemostracion = PRODUCTOS_DE_DEMOSTRACION.find((candidato) => candidato.nombre === producto.nombre)!;
      expect(medio.filename).toMatch(new RegExp(`^casa-benitez-${deDemostracion.slug}\\.(png|webp)$`));
      expect(medio.textoAlternativo).toBe(`Frasco de ${producto.nombre}, de ${producto.casa}`);
      expect(idDeRelacion(medio.clienta)).toBe(deCasaBenitez.id);
    }
  });

  // Las fotos del muestrario de perfumes de la carga de Casa Benítez (D40).
  async function fotosDeCasaBenitez(): Promise<Map<string, { filename: string | null | undefined; esIlustrativa: boolean | null | undefined; id: number }>> {
    const fotos = new Map<string, { filename: string | null | undefined; esIlustrativa: boolean | null | undefined; id: number }>();
    for (const producto of await productos(await clienta())) {
      const medio = await payload.findByID({ collection: "medios", id: idDeRelacion(producto.imagen)!, depth: 0, overrideAccess: true });
      fotos.set(producto.nombre, { filename: medio.filename, esIlustrativa: medio.esIlustrativa, id: medio.id });
    }
    return fotos;
  }

  it("una foto del muestrario de perfumes se carga marcada; la de respaldo, no", async () => {
    const carpeta = armarCarpetaDeFotosDeProductos(["lapacho"]);
    const sinFotos = armarCarpetaDeFotosDeProductos();
    try {
      // Otro test pudo dejar la foto cargada: se vuelve a la de respaldo y se la olvida, para que esta carga la cree.
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      await cargarElSitioDeCasaBenitez(payload, { carpetaDeLosProductos: sinFotos });
      await olvidarLasFotos(payload, ["lapacho.webp", "casa-benitez-lapacho.webp"]);
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });
      await cargarElSitioDeCasaBenitez(payload, { carpetaDeLosProductos: carpeta });

      const fotos = await fotosDeCasaBenitez();
      expect(fotos.get("Lapacho")).toMatchObject({ filename: "casa-benitez-lapacho.webp", esIlustrativa: true });
      expect(fotos.get("Estero")).toMatchObject({ filename: "casa-benitez-estero.png", esIlustrativa: false });
      // Lapacho es la botella de la pasarela y del producto estrella: el sitio se publica igual, con su foto marcada.
      const contenido = await contenidoPublicado();
      const catalogo = contenido.secciones.find((seccion) => seccion.tipo === "catalogo");
      const delCatalogo = catalogo?.tipo === "catalogo" ? catalogo.productos : [];
      expect(delCatalogo.find((producto) => producto.nombre === "Lapacho")?.imagenIlustrativa).toBe(true);
      expect(delCatalogo.find((producto) => producto.nombre === "Estero")?.imagenIlustrativa).toBe(false);
      expect(contenido.secciones.map((seccion) => seccion.tipo)).toEqual(contenidoDeCasaBenitez.secciones.map((seccion) => seccion.tipo));
    } finally {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      await cargarElSitioDeCasaBenitez(payload, { carpetaDeLosProductos: sinFotos });
      rmSync(carpeta, { recursive: true, force: true });
      // Ningún producto las usa ya: se sueltan para no dejar en la base compartida fotos que otro test creyera suyas.
      await olvidarLasFotos(payload, ["lapacho.webp", "estero.webp", "casa-benitez-lapacho.webp", "casa-benitez-estero.webp"]);
      rmSync(sinFotos, { recursive: true, force: true });
    }
  });

  it("cargar dos veces no duplica la foto ni le cambia la marca", async () => {
    const carpeta = armarCarpetaDeFotosDeProductos(["lapacho"]);
    const sinFotos = armarCarpetaDeFotosDeProductos();
    try {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });
      await cargarElSitioDeCasaBenitez(payload, { carpetaDeLosProductos: carpeta });
      const antes = await fotosDeCasaBenitez();
      const medios = await contarMedios();

      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });
      await cargarElSitioDeCasaBenitez(payload, { carpetaDeLosProductos: carpeta });

      expect(await contarMedios()).toBe(medios);
      expect(await fotosDeCasaBenitez()).toEqual(antes);
      expect(antes.get("Lapacho")?.esIlustrativa).toBe(true);
      expect(antes.get("Estero")?.esIlustrativa).toBe(false);
    } finally {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      await cargarElSitioDeCasaBenitez(payload, { carpetaDeLosProductos: sinFotos });
      rmSync(carpeta, { recursive: true, force: true });
      // Ningún producto las usa ya: se sueltan para no dejar en la base compartida fotos que otro test creyera suyas.
      await olvidarLasFotos(payload, ["lapacho.webp", "estero.webp", "casa-benitez-lapacho.webp", "casa-benitez-estero.webp"]);
      rmSync(sinFotos, { recursive: true, force: true });
    }
  });

  it("una foto ya cargada sin marca, con el mismo nombre, sigue sin marca después de la carga", async () => {
    const carpeta = armarCarpetaDeFotosDeProductos(["lapacho"]);
    const sinFotos = armarCarpetaDeFotosDeProductos();
    try {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });
      await cargarElSitioDeCasaBenitez(payload, { carpetaDeLosProductos: carpeta });
      const { id } = (await fotosDeCasaBenitez()).get("Lapacho")!;
      await payload.update({ collection: "medios", id, data: { esIlustrativa: false }, ...OPCIONES_DEL_SISTEMA });

      await cargarElSitioDeCasaBenitez(payload, { carpetaDeLosProductos: carpeta });

      expect((await fotosDeCasaBenitez()).get("Lapacho")).toMatchObject({ id, esIlustrativa: false });
    } finally {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      await cargarElSitioDeCasaBenitez(payload, { carpetaDeLosProductos: sinFotos });
      rmSync(carpeta, { recursive: true, force: true });
      // Ningún producto las usa ya: se sueltan para no dejar en la base compartida fotos que otro test creyera suyas.
      await olvidarLasFotos(payload, ["lapacho.webp", "estero.webp", "casa-benitez-lapacho.webp", "casa-benitez-estero.webp"]);
      rmSync(sinFotos, { recursive: true, force: true });
    }
  });

  it("solo las fotos de los productos se marcan: ninguna foto de las secciones ni de los ajustes", async () => {
    const carpeta = armarCarpetaDeFotosDeProductos(["lapacho", "estero"]);
    const sinFotos = armarCarpetaDeFotosDeProductos();
    try {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });
      await cargarElSitioDeCasaBenitez(payload, { carpetaDeLosProductos: carpeta });
      const deLaClienta = await clienta();
      const { docs } = await payload.find({ collection: "medios", where: { clienta: { equals: deLaClienta.id }, esIlustrativa: { equals: true } }, limit: 50, depth: 0, overrideAccess: true });
      const deProductos = new Set((await productos(deLaClienta)).map((producto) => idDeRelacion(producto.imagen)));
      expect(docs.length).toBeGreaterThan(0);
      expect(docs.filter((medio) => !deProductos.has(medio.id)).map((medio) => medio.filename)).toEqual([]);
    } finally {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      await cargarElSitioDeCasaBenitez(payload, { carpetaDeLosProductos: sinFotos });
      rmSync(carpeta, { recursive: true, force: true });
      // Ningún producto las usa ya: se sueltan para no dejar en la base compartida fotos que otro test creyera suyas.
      await olvidarLasFotos(payload, ["lapacho.webp", "estero.webp", "casa-benitez-lapacho.webp", "casa-benitez-estero.webp"]);
      rmSync(sinFotos, { recursive: true, force: true });
    }
  });

  it("las promociones se calculan desde el día de la carga", async () => {
    await cargarElSitioDeCasaBenitez(payload, { ahora: new Date("2027-06-01T15:00:00Z") });

    const dias = (await productos(await clienta())).flatMap((producto) =>
      producto.presentaciones.flatMap((presentacion) => (presentacion.precio?.promocionHasta ? [presentacion.precio.promocionHasta.slice(0, 10)] : [])),
    );
    expect(dias.sort()).toEqual(["2027-08-01", "2027-08-16"]);
    await cargarElSitioDeCasaBenitez(payload);
  });

  it("las secciones de lujo nombran cada producto por el id de la carga, no por el del fixture", () => {
    // Los ids del fixture son posiciones (1 a 18); en una base con otros productos no son los de Casa Benítez.
    const ids = new Map(PRODUCTOS_DE_DEMOSTRACION.map((producto, posicion) => [`${producto.nombre}|${producto.casa}`, 1000 + posicion]));
    const pasarela = contenidoDeCasaBenitez.secciones.find((seccion) => seccion.tipo === "pasarelaDeProductos")!;
    const estrella = contenidoDeCasaBenitez.secciones.find((seccion) => seccion.tipo === "productoEstrella")!;

    expect(seccionDeCasaBenitezParaPayload(pasarela, ids)["diapositivas"]).toEqual([
      { producto: 1000, material: "ambar-zarqa" },
      { producto: 1001, material: "midad-noir" },
      { producto: 1007, material: "patio-de-azahar" },
      { producto: 1011, material: "lapacho" },
      { producto: 1012, material: "monte-adentro" },
    ]);
    expect(seccionDeCasaBenitezParaPayload(estrella, ids)["producto"]).toBe(1011);
    expect(() => seccionDeCasaBenitezParaPayload(estrella, new Map())).toThrow(/Lapacho/);
  });
});
