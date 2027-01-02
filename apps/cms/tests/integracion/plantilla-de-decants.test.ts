import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, MOLDES, NOMBRE_PROVISORIO_DE_DECANTS, PLANTILLA_DECANTS } from "@axs/cms-client";
import type { Clienta, Sitio } from "@/payload-types";
import { BLOQUES } from "@/secciones/bloques";
import { incumplimientosDeCadaGuardado } from "@/secciones/reglas/cadaGuardado";
import { cargarElSitioDeDecants } from "@/seed/decants";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearProducto,
  obtenerPayloadDeTest,
  publicadoDe,
  subirMedio,
  ultimaVersionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { erroresDe, guardarBorrador, publicar } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";

/**
 * La plantilla del molde de decants con la colección de verdad (tarea 13 del sitio de decants): un sitio nace de ella al crearse con
 * «Guardar borrador», con el catálogo que filtra por casa, momento y estación y oculta lo que no tiene precio, y no se publica hasta
 * que el cliente cambia lo suyo. Lo de cada texto lo prueba `plantilla-de-decants.test.ts` de `cms-client`; acá, lo que pasa al
 * guardar.
 */

let payload: Payload;
let axs: UsuarioDeTest;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  axs = await crearAdministradorAxs();
});

type Registro = Record<string, unknown>;

const NOMBRE = "Negocio de partida";
const MARCA = "Negocio de partida decants";

/** Crea el sitio de decants del cliente como lo hace Axs desde el panel, con «Guardar borrador». */
function crearPorElPanel(clienta: Clienta, datos: Registro = {}): Promise<Response> {
  return pedir("POST", "/api/sitios?draft=true", {
    como: axs,
    json: { clienta: clienta.id, molde: "decants", nombre: NOMBRE, generacion: { marca: MARCA }, ...datos },
  });
}

async function sitioRecienCreado(datos: Registro = {}): Promise<{ clienta: Clienta; titular: UsuarioDeTest; sitio: Sitio }> {
  const clienta = await crearClienta();
  const respuesta = await crearPorElPanel(clienta, datos);
  expect(await erroresDe(respuesta.clone())).toEqual([]);
  expect(respuesta.status).toBe(201);
  const { doc } = (await respuesta.json()) as { doc: Sitio };
  return { clienta, titular: await crearDuena(clienta), sitio: doc };
}

function seccionDe(secciones: Registro[], tipo: string): Registro {
  const seccion = secciones.find((candidata) => candidata["blockType"] === tipo);
  if (!seccion) throw new Error(`El sitio no tiene «${tipo}»`);
  return seccion;
}

function ipNueva(): string {
  contador += 1;
  return `198.19.7.${contador % 250}`;
}

describe("un sitio de decants nace de su plantilla", () => {
  it("crear un sitio sin secciones lo llena con la plantilla: las nueve del molde, las seis visibles y las tres ocultas", async () => {
    const { sitio } = await sitioRecienCreado();

    const borrador = await ultimaVersionDe(sitio);
    const secciones = (borrador.secciones ?? []) as unknown as Registro[];
    expect(secciones.map((seccion) => seccion["blockType"])).toEqual(PLANTILLA_DECANTS.secciones.map((seccion) => seccion.tipo));
    expect(secciones.filter((seccion) => seccion["visible"] === true).map((seccion) => seccion["blockType"])).toEqual([
      "portada",
      "decantsQueEs",
      "catalogo",
      "decantsComoPedir",
      "faq",
      "enlaces",
    ]);
    expect(borrador.paleta).toBe("decantsBotella");
    expect(borrador.generacion).toEqual({ nombre: NOMBRE, marca: MARCA });
    expect(borrador._status).toBe("draft");
    // Los textos de las fotos ilustrativas y el catálogo de la plantilla: lo que no entrega el contrato también se guarda. Los de las
    // fotos, vacíos (D8 del rediseño): el texto de partida de la colección no los pisa, así decants no muestra la leyenda.
    expect(borrador.textosDeFotos).toEqual({ ilustrativa: "", ilustrativaDetalle: "" });
    const catalogo = seccionDe(secciones, "catalogo");
    expect(catalogo["presentacionesSinPrecio"]).toBe("ocultar");
    expect(catalogo["gruposDeFiltros"]).toEqual(["casa", "momento", "estacion"]);
    expect(seccionDe(secciones, "decantsQueEs")["variante"]).toBe("definicion");
    expect(await publicadoDe(sitio)).toBeNull();
  });

  it("los textos de las fotos que Axs escribe al crearlo se respetan: la plantilla solo pisa el texto de partida de la colección", async () => {
    const { sitio } = await sitioRecienCreado({ textosDeFotos: { ilustrativa: "Foto de referencia", ilustrativaDetalle: "" } });

    expect((await ultimaVersionDe(sitio)).textosDeFotos).toEqual({ ilustrativa: "Foto de referencia", ilustrativaDetalle: "" });
  });

  it("la plantilla pasa las reglas de cada guardado, también con el nombre y la marca más largos", async () => {
    const nombre = "Decants perfumes de Formosa Sí";
    const marca = "Decants Formosa, perfumes árabes en decants para probar bien";
    expect([nombre.length, marca.length]).toEqual([30, 60]);
    const clienta = await crearClienta();

    const respuesta = await crearPorElPanel(clienta, { nombre, generacion: { marca } });

    expect(await erroresDe(respuesta.clone())).toEqual([]);
    expect(respuesta.status).toBe(201);
    const { doc } = (await respuesta.json()) as { doc: Sitio };
    const guardado = (await ultimaVersionDe(doc)) as unknown as Registro;
    expect(incumplimientosDeCadaGuardado(guardado, payload.collections["sitios"].config.fields, BLOQUES)).toEqual([]);
  });

  it("un sitio recién creado no se publica: dice el WhatsApp y los buscadores de ejemplo, y la foto de la portada que falta", async () => {
    const { titular, sitio } = await sitioRecienCreado();

    const respuesta = await publicar(titular, sitio);

    expect(respuesta.status).toBe(400);
    const errores = await erroresDe(respuesta);
    expect(errores).toContainEqual({ path: "seo.titulo", message: "«Buscadores» todavía tiene el texto de ejemplo en «Título»." });
    expect(errores).toContainEqual({ path: "seo.descripcion", message: "«Buscadores» todavía tiene el texto de ejemplo en «Descripción»." });
    expect(errores.some(({ path }) => path === "datosDeContacto.whatsapp")).toBe(true);
    expect(errores).toContainEqual({ path: "secciones.0.imagen", message: "Falta la foto en «Portada»." });
    // Lo que nace oculto no frena nada: ni los combos, ni las promociones ni las opiniones de ejemplo.
    expect(errores.filter(({ path }) => /^secciones\.(3|5|7)\./.test(path))).toEqual([]);
    expect(await publicadoDe(sitio)).toBeNull();
  });

  it("cambiando el WhatsApp y los buscadores, y poniendo la foto de la portada y un perfume con precio, se publica: lo oculto no llega", async () => {
    const { clienta, titular, sitio } = await sitioRecienCreado();
    await crearProducto(clienta, { nombre: "Perfume con precio", presentaciones: [{ etiqueta: "decant de 5 ml", precio: { monto: 6500, desde: false } }] });
    const guardado = await ultimaVersionDe(sitio);
    const secciones = structuredClone(guardado.secciones ?? []) as unknown as Registro[];
    seccionDe(secciones, "portada")["imagen"] = (await subirMedio(clienta, "El decant junto a la botella")).id;

    const cambios = await guardarBorrador(titular, sitio, {
      secciones,
      seo: { ...guardado.seo, titulo: "Perfumería Decants · Perfumes árabes en Formosa", descripcion: "Decants de 5 y 10 ml con entrega en mano." },
      datosDeContacto: { ...guardado.datosDeContacto, whatsapp: "5493704551234" },
    });
    expect(await erroresDe(cambios.clone())).toEqual([]);
    const respuesta = await publicar(titular, sitio);
    expect(await erroresDe(respuesta.clone())).toEqual([]);
    expect(respuesta.status).toBe(200);

    const contenido = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } });
    expect(contenido.status, await contenido.clone().text()).toBe(200);
    const publicado = ContenidoDeSitioSchema.parse(await contenido.json());
    expect(publicado.secciones.map((seccion) => seccion.tipo)).toEqual(["portada", "decantsQueEs", "catalogo", "decantsComoPedir", "faq", "enlaces"]);
    expect(publicado.ajustes.molde).toBe("decants");
    const delCatalogo = publicado.secciones.find((seccion) => seccion.tipo === "catalogo");
    expect(delCatalogo?.tipo === "catalogo" ? delCatalogo.minimoParaFiltros : 0).toBe(MOLDES.decants.minimoParaFiltros);
  });

  it("un sitio creado sin nombre nace con el provisorio y no se publica mientras lo conserve; creado con un nombre propio, no", async () => {
    const sinNombre = await sitioRecienCreado({ nombre: undefined });
    expect((await ultimaVersionDe(sinNombre.sitio)).nombre).toBe(NOMBRE_PROVISORIO_DE_DECANTS);
    expect((await ultimaVersionDe(sinNombre.sitio)).generacion).toMatchObject({ nombre: NOMBRE_PROVISORIO_DE_DECANTS });
    const mensaje = `Falta el nombre del negocio: el sitio todavía se llama «${NOMBRE_PROVISORIO_DE_DECANTS}». Cambialo en «Nombre del sitio» antes de publicar.`;

    const rechazo = await erroresDe(await publicar(sinNombre.titular, sinNombre.sitio));
    expect(rechazo).toContainEqual({ path: "nombre", message: mensaje });
    expect(await publicadoDe(sinNombre.sitio)).toBeNull();

    // Con un nombre propio al crearlo (el de cualquier otro test de este archivo) ese nombre no se toma por provisorio.
    const conNombre = await sitioRecienCreado();
    expect((await erroresDe(await publicar(conNombre.titular, conNombre.sitio))).some(({ path }) => path === "nombre")).toBe(false);
  });

  it("con el nombre cambiado y todo lo demás en orden, el sitio que nació sin nombre se publica", async () => {
    const { clienta, titular, sitio } = await sitioRecienCreado({ nombre: undefined });
    await crearProducto(clienta, { nombre: "Perfume con precio", presentaciones: [{ etiqueta: "decant de 5 ml", precio: { monto: 6500, desde: false } }] });
    const guardado = await ultimaVersionDe(sitio);
    const secciones = structuredClone(guardado.secciones ?? []) as unknown as Registro[];
    seccionDe(secciones, "portada")["imagen"] = (await subirMedio(clienta, "El decant junto a la botella")).id;
    const todoMenosElNombre = {
      secciones,
      seo: { ...guardado.seo, titulo: "Perfumería Decants · Perfumes árabes en Formosa", descripcion: "Decants de 5 y 10 ml con entrega en mano." },
      datosDeContacto: { ...guardado.datosDeContacto, whatsapp: "5493704551234" },
    };
    expect((await guardarBorrador(titular, sitio, todoMenosElNombre)).status).toBe(200);

    // Solo falta el nombre.
    expect(await erroresDe(await publicar(titular, sitio))).toEqual([{ path: "nombre", message: expect.stringContaining("Falta el nombre del negocio") }]);

    expect((await guardarBorrador(titular, sitio, { ...todoMenosElNombre, nombre: "Perfumería Decants" })).status).toBe(200);
    const respuesta = await publicar(titular, sitio);
    expect(await erroresDe(respuesta.clone())).toEqual([]);
    expect(await publicadoDe(sitio)).not.toBeNull();
  });

  it("la carga del sitio de prueba sigue publicándose con su generación: ningún texto de la plantilla coincide con los suyos", async () => {
    const sitio = await cargarElSitioDeDecants(payload, { carpetaProvisoria: null });

    expect(await publicadoDe(sitio)).not.toBeNull();
  });
});
