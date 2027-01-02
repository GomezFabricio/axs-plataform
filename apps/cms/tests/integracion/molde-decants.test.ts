import { ValidationError, type Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, MINIMO_PARA_FILTROS, type ContenidoDeSitio, type SeccionDe } from "@axs/cms-client";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { contenidoMinimoDeMarcaPersonal, crearClienta, crearDuena, crearProducto, crearSitio, obtenerPayloadDeTest, subirMedio } from "../soporte/fabricas";
import { publicar, type Seccion } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";

/**
 * El molde `decants` de verdad, sin simular nada (tarea 12 del sitio de decants): un sitio de ese molde se guarda con sus dos
 * paletas y se publica, y lo que el molde decide llega al público: el mínimo de los filtros, D22 en todo el sitio y el género y la
 * familia opcionales. Los demás tests de decants prueban cada regla con un molde de prueba; este fija que `MOLDE_DECANTS` la
 * declara, así que quitarla del molde lo hace fallar. El logo del panel se prueba en `bloques-de-marca-personal.test.ts`.
 */

const TEXTOS_DE_PRECIOS = { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" };
const TEXTOS_DE_LAS_FOTOS = { ilustrativa: "Imagen ilustrativa", ilustrativaDetalle: "Todavía no tenemos la foto de esta botella. Si querés verla, pedila por WhatsApp." };
const TEXTOS_DE_LA_FICHA = { consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" };
const CONSULTA = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: "Hola, quiero {producto}." };
const SIN_MONTO = { etiqueta: "decant de 10 ml", precio: { desde: false } };
const CON_MONTO = { etiqueta: "decant de 5 ml", precio: { monto: 6500, desde: false } };
const EN_PROMOCION = { etiqueta: "frasco de 100 ml", precio: { monto: 90000, desde: false, promocional: 80000 } };

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

function ipNueva(): string {
  contador += 1;
  return `198.19.2.${contador % 250}`;
}

function catalogo(extra: Seccion = {}): Seccion {
  return {
    blockType: "catalogo",
    variante: "grilla",
    visible: true,
    titulo: "Los perfumes",
    mostrarFiltros: true,
    presentacionesSinPrecio: "aConsultar",
    ...CONSULTA,
    textos: { todos: "Todos", verMas: "Ver más", sinResultados: "Nada con ese filtro.", ...TEXTOS_DE_LA_FICHA },
    ...extra,
  };
}

function promociones(): Seccion {
  return { blockType: "promociones", variante: "precios", visible: true, titulo: "En promoción", ...CONSULTA, textos: { consultar: "Consultar" } };
}

/** Un sitio del molde `decants`: la portada, «Qué es un decant», el catálogo y las preguntas, más lo que pida el test. */
async function sitioDeDecants(
  clienta: Clienta,
  opciones: { publicado?: boolean; paleta?: string; catalogo?: Seccion; masSecciones?: Seccion[] } = {},
): Promise<Sitio> {
  const base = await contenidoMinimoDeMarcaPersonal(clienta);
  const [portada, , , faq] = base["secciones"] as Seccion[];
  const queEs = { blockType: "decantsQueEs", variante: "definicion", visible: true, titulo: "Qué es un decant", explicacion: "Un poco de perfume en un frasquito." };
  return crearSitio(clienta, {
    publicado: opciones.publicado ?? true,
    datos: {
      ...base,
      molde: "decants",
      paleta: opciones.paleta ?? "decantsBotella",
      textosDePrecios: TEXTOS_DE_PRECIOS,
      textosDeFotos: TEXTOS_DE_LAS_FOTOS,
      secciones: [portada, queEs, catalogo(opciones.catalogo), faq, ...(opciones.masSecciones ?? [])],
    },
  });
}

async function publicado(clienta: Clienta): Promise<ContenidoDeSitio> {
  const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } });
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

function seccion<T extends "catalogo" | "promociones">(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> {
  const encontrada = contenido.secciones.find((candidata): candidata is SeccionDe<T> => candidata.tipo === tipo);
  if (encontrada === undefined) throw new Error(`El contenido no trae «${tipo}»`);
  return encontrada;
}

describe("el molde decants, tal como lo declara el código", () => {
  it("un sitio del molde decants se guarda con la paleta Botella y se publica con el molde y la paleta que dice el endpoint", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "Ámbar Wadi", presentaciones: [CON_MONTO] });
    const titular = await crearDuena(clienta);
    const sitio = await sitioDeDecants(clienta, { publicado: false });

    const respuesta = await publicar(titular, sitio);

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    const contenido = await publicado(clienta);
    expect(contenido.ajustes.molde).toBe("decants");
    expect(contenido.ajustes.paleta).toBe("decantsBotella");
  });

  it("también con la paleta Noche, y las dos están entre las que el molde ofrece", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { presentaciones: [CON_MONTO] });
    await sitioDeDecants(clienta, { paleta: "decantsNoche" });

    expect((await publicado(clienta)).ajustes.paleta).toBe("decantsNoche");
  });

  it("el catálogo ofrece los filtros desde 6 productos, no desde 9: lo dice el molde", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { presentaciones: [CON_MONTO] });
    await sitioDeDecants(clienta);

    const minimo = seccion(await publicado(clienta), "catalogo").minimoParaFiltros;

    expect(minimo).toBe(6);
    expect(minimo).toBeLessThan(MINIMO_PARA_FILTROS);
  });

  it("D22 en todo el sitio: con el catálogo en «ocultar», las promociones no traen la presentación sin monto ni el perfume que no tiene ninguna", async () => {
    const clienta = await crearClienta();
    const conPromocion = await crearProducto(clienta, { presentaciones: [SIN_MONTO, EN_PROMOCION] });
    await crearProducto(clienta, { presentaciones: [SIN_MONTO] });
    await crearProducto(clienta, { presentaciones: [CON_MONTO] });
    await sitioDeDecants(clienta, { catalogo: { presentacionesSinPrecio: "ocultar" }, masSecciones: [promociones()] });

    const contenido = await publicado(clienta);

    expect(seccion(contenido, "promociones").productos.map((producto) => [producto.id, producto.presentaciones.map((p) => p.etiqueta)])).toEqual([
      [conPromocion.id, ["frasco de 100 ml"]],
    ]);
    expect(seccion(contenido, "catalogo").productos.map((producto) => producto.presentaciones.map((p) => p.etiqueta))).toEqual([
      ["frasco de 100 ml"],
      ["decant de 5 ml"],
    ]);
  });

  it("con el catálogo en «a consultar», las promociones traen la presentación sin monto: D22 es de quien oculta", async () => {
    const clienta = await crearClienta();
    const conPromocion = await crearProducto(clienta, { presentaciones: [SIN_MONTO, EN_PROMOCION] });
    await sitioDeDecants(clienta, { masSecciones: [promociones()] });

    const productos = seccion(await publicado(clienta), "promociones").productos;

    expect(productos.map((producto) => [producto.id, producto.presentaciones.map((p) => p.etiqueta)])).toEqual([[conPromocion.id, ["decant de 10 ml", "frasco de 100 ml"]]]);
  });

  it("un cliente con un sitio del molde decants guarda un perfume sin género ni familia, y uno con un sitio de perfumes, no", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { presentaciones: [CON_MONTO] });
    await sitioDeDecants(clienta);
    const sinElDato = await crearProductoSinGenero(clienta);

    expect(sinElDato.genero ?? null).toBeNull();
    expect(sinElDato.familia ?? null).toBeNull();

    const deOtro = await crearClienta();
    const base = await contenidoMinimoDeMarcaPersonal(deOtro);
    const [portada, proposito, , faq] = base["secciones"] as Seccion[];
    await crearProducto(deOtro, { nombre: "El que deja publicar" });
    await crearSitio(deOtro, { datos: { ...base, molde: "perfumes", paleta: "azahar", textosDePrecios: TEXTOS_DE_PRECIOS, textosDeFotos: TEXTOS_DE_LAS_FOTOS, secciones: [portada, proposito, faq, catalogo()] } });
    await expect(crearProductoSinGenero(deOtro)).rejects.toBeInstanceOf(ValidationError);
  });
});

/** Un perfume con foto y sin género ni familia. */
async function crearProductoSinGenero(clienta: Clienta): Promise<Producto> {
  const foto = await subirMedio(clienta, "El decant junto a la botella");
  return payload.create({
    collection: "productos",
    data: {
      nombre: `Sin género ${(contador += 1)}`,
      casa: "Casa de prueba",
      presentaciones: [CON_MONTO],
      activo: true,
      imagen: foto.id,
      clienta: clienta.id,
    },
    depth: 0,
    overrideAccess: true,
  });
}
