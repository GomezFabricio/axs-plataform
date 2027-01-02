import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema } from "@axs/cms-client";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import {
  contenidoMinimoDeMarcaPersonal,
  crearClienta,
  crearDuena,
  crearSitio,
  obtenerPayloadDeTest,
  subirMedio,
  ultimaVersionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { erroresDe, guardarBorrador, publicar, seccionesDe } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { conLosTiposEnElMolde } from "../soporte/moldeSinTipo";

/**
 * El precio promocional (diseño del molde de perfumerías, sección 4): el precio de un producto y el de una propuesta pueden
 * traer un monto de promoción, menor que el precio, y el día en que vence. Las dos reglas valen en cada guardado: en un
 * producto (la colección no tiene versiones) y en una propuesta en borrador. El contrato trae la promoción solo mientras
 * vale y el día como `AAAA-MM-DD`.
 */

const MENSAJE_MENOR = "El precio de promoción tiene que ser menor que el precio.";
const MENSAJE_SIN_PRECIO = "Una promoción necesita un precio.";
const CON_PROPUESTAS = { propuestas: ["destacadaYLista"] } as const;
const TEXTOS_DE_PRECIOS = { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" };

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function mensajesDe(respuesta: Response): Promise<Array<{ path: string; message: string }>> {
  const cuerpo = (await respuesta.json()) as { errors?: Array<{ data?: { errors?: Array<{ path: string; message: string }> } }> };
  return (cuerpo.errors ?? []).flatMap((error) => error.data?.errors ?? []);
}

describe("la promoción de un producto", () => {
  let clienta: Clienta;
  let titular: UsuarioDeTest;
  let imagen: number;

  beforeAll(async () => {
    clienta = await crearClienta({ nombre: "Perfumería de las Promociones" });
    titular = await crearDuena(clienta);
    imagen = (await subirMedio(clienta, "Frasco de Nordeste Rose")).id;
  });

  function datos(precio: Record<string, unknown>): Record<string, unknown> {
    return {
      nombre: `Nordeste Rose ${Math.random().toString(36).slice(2, 8)}`,
      casa: "Casa Formoseña",
      genero: "unisex",
      familia: "citrica",
      presentaciones: [{ etiqueta: "100 ml", precio }],
      imagen,
    };
  }

  async function guardado(id: number): Promise<Producto> {
    return payload.findByID({ collection: "productos", id, depth: 0, overrideAccess: true });
  }

  it("la promoción tiene que ser menor que el precio", async () => {
    for (const promocional of [48500, 52000]) {
      const respuesta = await pedir("POST", "/api/productos", { como: titular, json: datos({ monto: 48500, desde: false, promocional }) });

      expect(respuesta.status, String(promocional)).toBe(400);
      expect(await mensajesDe(respuesta)).toContainEqual({ path: "presentaciones.0.precio.promocional", message: MENSAJE_MENOR });
    }
  });

  it("una promoción necesita un precio", async () => {
    for (const precio of [{ desde: false, promocional: 30000 }, { monto: null, desde: false, promocional: 30000 }]) {
      const respuesta = await pedir("POST", "/api/productos", { como: titular, json: datos(precio) });

      expect(respuesta.status, JSON.stringify(precio)).toBe(400);
      expect(await mensajesDe(respuesta)).toContainEqual({ path: "presentaciones.0.precio.promocional", message: MENSAJE_SIN_PRECIO });
    }
  });

  it("una promoción menor que el precio, con o sin fecha, se guarda", async () => {
    const conFecha = await pedir("POST", "/api/productos", { como: titular, json: datos({ monto: 48500, desde: false, promocional: 39000, promocionHasta: "2027-01-31" }) });
    const sinFecha = await pedir("POST", "/api/productos", { como: titular, json: datos({ monto: 48500, desde: false, promocional: 39000 }) });

    expect(conFecha.status).toBe(201);
    expect(sinFecha.status).toBe(201);
    const { doc } = (await conFecha.json()) as { doc: Producto };
    expect((await guardado(doc.id)).presentaciones?.[0]?.precio).toMatchObject({ monto: 48500, promocional: 39000 });
  });

  it("cada presentación se juzga con su propio precio y dice cuál", async () => {
    const respuesta = await pedir("POST", "/api/productos", {
      como: titular,
      json: {
        ...datos({ monto: 48500, desde: false }),
        presentaciones: [
          { etiqueta: "50 ml", precio: { monto: 30000, desde: false, promocional: 25000 } },
          { etiqueta: "100 ml", precio: { monto: 48500, desde: false, promocional: 48500 } },
        ],
      },
    });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toEqual([{ path: "presentaciones.1.precio.promocional", message: MENSAJE_MENOR }]);
  });

  it("al cambiar el precio se juzga con la promoción que ya tenía, y nada cambia si se rechaza", async () => {
    const creado = await pedir("POST", "/api/productos", { como: titular, json: datos({ monto: 48500, desde: false, promocional: 39000 }) });
    const { doc } = (await creado.json()) as { doc: Producto };

    const respuesta = await pedir("PATCH", `/api/productos/${doc.id}`, {
      como: titular,
      json: { presentaciones: [{ etiqueta: "100 ml", precio: { monto: 30000, desde: false, promocional: 39000 } }] },
    });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContainEqual({ path: "presentaciones.0.precio.promocional", message: MENSAJE_MENOR });
    expect((await guardado(doc.id)).presentaciones?.[0]?.precio).toMatchObject({ monto: 48500, promocional: 39000 });
  });

  it("también se juzga con la API local y el acceso del sistema", async () => {
    await expect(
      payload.create({
        collection: "productos",
        data: { ...datos({ monto: 48500, desde: false, promocional: 60000 }), clienta: clienta.id } as never,
        overrideAccess: true,
      }),
    ).rejects.toMatchObject({ data: { errors: [{ path: "presentaciones.0.precio.promocional", message: MENSAJE_MENOR }] } });
  });
});

describe("la promoción de una propuesta", () => {
  let clienta: Clienta;
  let sitio: Sitio;
  let titular: UsuarioDeTest;

  beforeAll(async () => {
    clienta = await crearClienta();
    sitio = await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });
    titular = await crearDuena(clienta);
  });

  /** Una sección de propuestas con una propuesta cuyo precio es ese. */
  function propuestasCon(precio: Record<string, unknown>): Record<string, unknown> {
    return {
      blockType: "propuestas",
      variante: "destacadaYLista",
      visible: true,
      titulo: "Lo que ofrezco",
      propuestas: [{ nombre: "Pack de reels", descripcion: "Cuatro reels al mes.", precio, destacada: false }],
    };
  }

  async function guardarEnBorrador(precio: Record<string, unknown>): Promise<Response> {
    const secciones = await seccionesDe(sitio);
    return conLosTiposEnElMolde("marcaPersonal", CON_PROPUESTAS, () => guardarBorrador(titular, sitio, { secciones: [...secciones, propuestasCon(precio)] }));
  }

  it("la promoción tiene que ser menor que el precio, también en un borrador", async () => {
    const lugar = (await seccionesDe(sitio)).length;

    const respuesta = await guardarEnBorrador({ monto: 85000, desde: false, promocional: 85000 });

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([
      expect.objectContaining({ path: `secciones.${lugar}.propuestas.0.precio.promocional`, message: MENSAJE_MENOR }),
    ]);
  });

  it("una promoción necesita un precio, también en un borrador", async () => {
    const lugar = (await seccionesDe(sitio)).length;

    const respuesta = await guardarEnBorrador({ desde: false, promocional: 40000 });

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([
      expect.objectContaining({ path: `secciones.${lugar}.propuestas.0.precio.promocional`, message: MENSAJE_SIN_PRECIO }),
    ]);
  });

  it("una promoción menor que el precio se guarda en el borrador, con su día", async () => {
    const respuesta = await guardarEnBorrador({ monto: 85000, desde: false, promocional: 68000, promocionHasta: "2027-01-31" });

    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
    const propuestas = (await ultimaVersionDe(sitio)).secciones?.find((bloque) => bloque.blockType === "propuestas");
    expect(propuestas?.blockType === "propuestas" && propuestas.propuestas?.[0]?.precio).toMatchObject({ monto: 85000, promocional: 68000 });
  });
});

describe("los textos de los precios y el contrato", () => {
  it("el texto de la fecha de la promoción tiene que llevar el lugar del día", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });
    const titular = await crearDuena(clienta);
    const conTexto = (promocionHasta: string) =>
      conLosTiposEnElMolde("marcaPersonal", CON_PROPUESTAS, () =>
        publicar(titular, sitio, { textosDePrecios: { ...TEXTOS_DE_PRECIOS, promocionHasta } }),
      );

    const sinDia = await conTexto("Hasta el final");
    const conDia = await conTexto("Vale hasta el {fecha}");

    expect(sinDia.status).toBe(400);
    expect(await erroresDe(sinDia)).toEqual([
      expect.objectContaining({
        path: "textosDePrecios.promocionHasta",
        message: "Tiene que incluir {fecha}, el lugar donde va el día en que vence la promoción. Por ejemplo: Hasta el {fecha}",
      }),
    ]);
    expect(conDia.status, JSON.stringify(await conDia.clone().json())).toBe(200);
  });

  it("los textos de precios se piden en un molde que ofrece propuestas y no en uno de Sabrina", async () => {
    const conPropuestas = await crearClienta();
    // Un borrador sin los textos (la fábrica los trae): se guarda, y publicarlo los pide.
    const sitio = await crearSitio(conPropuestas, {
      publicado: false,
      datos: { ...(await contenidoMinimoDeMarcaPersonal(conPropuestas)), textosDePrecios: { desde: "", aConsultar: "", promocionHasta: "" } },
    });
    const titularConPropuestas = await crearDuena(conPropuestas);
    const deSabrina = await crearClienta();
    const sitioDeSabrina = await crearSitio(deSabrina);
    const titularDeSabrina = await crearDuena(deSabrina);

    const sinTextos = await publicar(titularConPropuestas, sitio);
    const conTextos = await publicar(titularConPropuestas, sitio, { textosDePrecios: TEXTOS_DE_PRECIOS });
    const sabrina = await publicar(titularDeSabrina, sitioDeSabrina, { nombre: "Sin textos de precios" });

    expect(sinTextos.status).toBe(400);
    expect((await erroresDe(sinTextos)).map((error) => error.path).sort()).toEqual([
      "textosDePrecios.aConsultar",
      "textosDePrecios.desde",
      "textosDePrecios.promocionHasta",
    ]);
    expect(conTextos.status, JSON.stringify(await conTextos.clone().json())).toBe(200);
    expect(sabrina.status, JSON.stringify(await sabrina.clone().json())).toBe(200);
  });

  /** Cada pedido al contrato lleva una dirección propia: el límite de pedidos mira la dirección, y así el test no depende del azar. */
  let siguienteDireccion = 110;

  /** Un sitio de marca personal publicado con una propuesta con ese precio, y lo que dice de ella el contrato público. */
  async function precioDelContrato(precio: Record<string, unknown>): Promise<unknown> {
    const clienta = await crearClienta();
    const datos = await contenidoMinimoDeMarcaPersonal(clienta);
    const propuestas = {
      blockType: "propuestas",
      variante: "destacadaYLista",
      visible: true,
      titulo: "Lo que ofrezco",
      propuestas: [{ nombre: "Pack de reels", descripcion: "Cuatro reels al mes.", precio, destacada: false }],
    };
    await conLosTiposEnElMolde("marcaPersonal", CON_PROPUESTAS, () =>
      crearSitio(clienta, { datos: { ...datos, secciones: [...(datos["secciones"] as unknown[]), propuestas], textosDePrecios: TEXTOS_DE_PRECIOS } }),
    );

    const respuesta = await conLosTiposEnElMolde("marcaPersonal", CON_PROPUESTAS, () =>
      pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": `192.0.2.${siguienteDireccion++}` } }),
    );
    expect(respuesta.status).toBe(200);
    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    const seccion = contenido.secciones.find((candidata) => candidata.tipo === "propuestas");
    return seccion?.tipo === "propuestas" ? { precio: seccion.propuestas[0]?.precio, textos: contenido.ajustes.textosDePrecios } : undefined;
  }

  it("el contrato no trae una promoción vencida", async () => {
    const resultado = await precioDelContrato({ monto: 85000, desde: false, promocional: 68000, promocionHasta: "2020-01-31" });

    expect(resultado).toEqual({
      precio: { monto: 85000, desde: false, promocional: null, promocionHasta: null },
      textos: TEXTOS_DE_PRECIOS,
    });
  });

  it("el contrato trae la promoción vigente con su día, sea cual sea la forma en que se guardó la fecha", async () => {
    // Desde la API una fecha de solo día queda a las 00:00 UTC y desde el selector del panel, a las 12:00 UTC.
    for (const promocionHasta of ["2099-12-31", "2099-12-31T00:00:00.000Z", "2099-12-31T12:00:00.000Z"]) {
      const resultado = await precioDelContrato({ monto: 85000, desde: false, promocional: 68000, promocionHasta });

      expect(resultado, promocionHasta).toMatchObject({ precio: { monto: 85000, promocional: 68000, promocionHasta: "2099-12-31" } });
    }
  });

  it("sin fecha la promoción vale y el contrato no trae ningún día", async () => {
    const resultado = await precioDelContrato({ monto: 85000, desde: false, promocional: 68000 });

    expect(resultado).toMatchObject({ precio: { promocional: 68000, promocionHasta: null } });
  });

  it("el contrato de un sitio de Sabrina trae los textos de precios vacíos, con el de la fecha", async () => {
    const clienta = await crearClienta();
    await crearSitio(clienta);

    const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": "192.0.2.201" } });

    expect(ContenidoDeSitioSchema.parse(await respuesta.json()).ajustes.textosDePrecios).toEqual({ desde: "", aConsultar: "", promocionHasta: "" });
  });
});
