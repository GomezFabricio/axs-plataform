import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, MATERIAL_DE_LUJO_DECANTS, TEXTOS_DE_PARTIDA_DE_LA_PASARELA, VARIANTES, type ContenidoDeSitio, type Molde, type SeccionDe } from "@axs/cms-client";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado } from "@/permisos/errores";
import {
  contenidoMinimoDeDecants,
  contenidoMinimoDeMarcaPersonal,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearProducto,
  crearSitio,
  obtenerPayloadDeTest,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { erroresDe, estadoDe, guardarBorrador, publicar, restaurar, seccionesDe, versionesDe, type Seccion } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { conElMoldeCambiado } from "../soporte/moldeSinTipo";

/**
 * Las dos secciones de lujo en el CMS (tarea 6 del proyecto 4b): la pasarela de productos y el producto estrella, solo de los
 * moldes a medida (las ofrece el de decants, D4 del rediseño de los sitios). Axs las suma, las quita y arma qué producto va con qué material; una persona del cliente
 * las muestra, las oculta, las mueve y edita sus textos (D18). Es el Foco 5 de la revisión: una Titular oculta y mueve la pasarela
 * (200), no cambia sus diapositivas (sin cambio) ni la quita (403), y un sitio genérico no la suma (regla 1).
 */

const MENSAJE_SOLO_AXS = "Solo Axs suma o quita una sección de lujo.";
const MENSAJE_SOLO_AXS_ARMA = "Solo Axs cambia los productos y el material de una sección de lujo.";
const MENSAJE_MATERIAL = "Ese material no existe para este sitio.";
const MENSAJE_MINIMO = "Esta lista necesita al menos 2 elementos.";
const TEXTOS_DE_PRECIOS = { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" };
const CONSULTA = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?" };

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

function pasarela(productos: readonly Pick<Producto, "id">[], materiales: readonly string[] = ["afnan-9pm", "rasasi-hawas-ice"], extra: Seccion = {}): Seccion {
  return {
    blockType: "pasarelaDeProductos",
    variante: "escenario",
    visible: true,
    titulo: "Los cinco que más se llevan",
    diapositivas: productos.map((producto, i) => ({ producto: producto.id, material: materiales[i] ?? "lattafa-asad-bourbon" })),
    ...CONSULTA,
    textos: { consultar: "Consultar", anterior: "Anterior", siguiente: "Siguiente" },
    ...extra,
  };
}

function estrella(producto: Pick<Producto, "id">, extra: Seccion = {}): Seccion {
  return {
    blockType: "productoEstrella",
    variante: "secuencia",
    visible: true,
    titulo: "Zahir Noir, de Casa Zahir",
    producto: producto.id,
    material: "zahir-noir-secuencia",
    momentos: [
      { titulo: "Salida de pimienta negra", texto: "Lo primero que se siente al abrir el frasco." },
      { titulo: "Fondo de cuero y pachulí", texto: "Lo que queda en la piel hasta la noche." },
    ],
    boton: { texto: "Consultar", accion: { tipo: "whatsapp", mensaje: "Hola" } },
    ...extra,
  };
}

/**
 * Un sitio de decants: la portada, «Qué es un decant» y las preguntas del contenido mínimo y, después, las secciones del test. Lo crea
 * el sistema, que es Axs: es quien puede sumar una sección de lujo. Por defecto publicado.
 */
async function sitioDeDecants(clienta: Clienta, secciones: Seccion[], publicado = true): Promise<Sitio> {
  const base = await contenidoMinimoDeDecants(clienta);
  return crearSitio(clienta, {
    publicado,
    datos: { ...base, textosDePrecios: TEXTOS_DE_PRECIOS, secciones: [...(base["secciones"] as Seccion[]), ...secciones] },
  });
}

/** Un cliente con dos productos, su sitio de decants con la pasarela de los dos, y su Titular. */
async function demo(): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest; productos: Producto[] }> {
  const clienta = await crearClienta();
  const productos = [await crearProducto(clienta, { nombre: "Zahir Noir" }), await crearProducto(clienta, { nombre: "Ámbar Wadi" })];
  const sitio = await sitioDeDecants(clienta, [pasarela(productos), estrella(productos[0]!)]);
  return { clienta, sitio, titular: await crearDuena(clienta), productos };
}

/** Las diapositivas guardadas de la pasarela, en la forma que importa: producto y material. */
async function diapositivasDe(sitio: Sitio): Promise<Array<{ producto: unknown; material: unknown }>> {
  const guardada = (await seccionesDe(sitio)).find((bloque) => bloque["blockType"] === "pasarelaDeProductos");
  return ((guardada?.["diapositivas"] as Seccion[] | undefined) ?? []).map((fila) => ({ producto: fila["producto"], material: fila["material"] }));
}

async function mensajeDe(respuesta: Response): Promise<unknown> {
  return ((await respuesta.json()) as { errors?: Array<{ message?: unknown }> }).errors?.[0]?.message;
}

function ipNueva(): string {
  contador += 1;
  return `198.18.1.${contador % 250}`;
}

/** Lo publicado, como lo pide el sitio. */
async function publicado(clienta: Clienta): Promise<ContenidoDeSitio> {
  const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } });
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

function seccion<T extends "pasarelaDeProductos" | "productoEstrella">(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> | undefined {
  return contenido.secciones.find((candidata): candidata is SeccionDe<T> => candidata.tipo === tipo);
}

describe("lo que hace una persona del cliente con la pasarela (Foco 5)", () => {
  it("una Titular oculta la pasarela y la mueve: 200, y sus diapositivas siguen como estaban", async () => {
    const { sitio, titular } = await demo();
    const antes = await diapositivasDe(sitio);
    const secciones = await seccionesDe(sitio);
    const lugar = secciones.findIndex((bloque) => bloque["blockType"] === "pasarelaDeProductos");
    const [laPasarela] = secciones.splice(lugar, 1);
    // Arriba de las preguntas, oculta, con su título cambiado: todo eso es del cliente.
    secciones.splice(2, 0, { ...laPasarela, visible: false, titulo: "Lo más pedido" });

    const respuesta = await guardarBorrador(titular, sitio, { secciones });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    const guardadas = await seccionesDe(sitio);
    expect(guardadas.map((bloque) => bloque["blockType"])).toEqual(["portada", "decantsQueEs", "pasarelaDeProductos", "faq", "productoEstrella"]);
    expect(guardadas[2]).toMatchObject({ visible: false, titulo: "Lo más pedido" });
    expect(await diapositivasDe(sitio)).toEqual(antes);
  });

  it("una Titular que manda otras diapositivas no las cambia: Payload deja las que armó Axs", async () => {
    const { clienta, sitio, titular, productos } = await demo();
    const otro = await crearProducto(clienta, { nombre: "Noche de Oud" });
    const antes = await diapositivasDe(sitio);
    const secciones = (await seccionesDe(sitio)).map((bloque) =>
      bloque["blockType"] === "pasarelaDeProductos"
        ? // En otro orden, una cambiada de material y una tercera: nada de eso es del cliente.
          { ...bloque, diapositivas: [{ producto: productos[1]!.id, material: "lattafa-asad-bourbon" }, { producto: productos[0]!.id, material: "afnan-9pm" }, { producto: otro.id, material: "armaf-club-de-nuit-intense-man" }] }
        : bloque["blockType"] === "productoEstrella"
          ? { ...bloque, producto: otro.id, material: "otra-cosa" }
          : bloque,
    );

    const respuesta = await guardarBorrador(titular, sitio, { secciones });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    expect(await diapositivasDe(sitio)).toEqual(antes);
    const laEstrella = (await seccionesDe(sitio)).find((bloque) => bloque["blockType"] === "productoEstrella");
    expect(laEstrella).toMatchObject({ producto: productos[0]!.id, material: "zahir-noir-secuencia" });
  });

  it("una Titular no quita la pasarela: 403 con el mensaje y el sitio sin cambio", async () => {
    const { sitio, titular } = await demo();
    const antes = await estadoDe(sitio);
    const sinPasarela = (await seccionesDe(sitio)).filter((bloque) => bloque["blockType"] !== "pasarelaDeProductos");

    const respuesta = await guardarBorrador(titular, sitio, { secciones: sinPasarela });

    expect(respuesta.status).toBe(403);
    expect(await mensajeDe(respuesta)).toBe(MENSAJE_SOLO_AXS);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("una Titular no suma otra pasarela ni la cambia por una nueva: 403", async () => {
    const { sitio, titular, productos } = await demo();
    const antes = await estadoDe(sitio);
    const secciones = await seccionesDe(sitio);
    const duplicada = await guardarBorrador(titular, sitio, { secciones: [...secciones, pasarela(productos)] });
    // La misma pasarela sin su `id`: para Payload es otra sección, y nacería sin las diapositivas de Axs.
    const nueva = await guardarBorrador(titular, sitio, {
      secciones: secciones.map((bloque) => (bloque["blockType"] === "pasarelaDeProductos" ? pasarela(productos) : bloque)),
    });

    for (const respuesta of [duplicada, nueva]) {
      expect(respuesta.status).toBe(403);
      expect(await mensajeDe(respuesta)).toBe(MENSAJE_SOLO_AXS);
    }
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("una Titular no quita el producto estrella: 403", async () => {
    const { sitio, titular } = await demo();
    const antes = await estadoDe(sitio);

    const respuesta = await guardarBorrador(titular, sitio, {
      secciones: (await seccionesDe(sitio)).filter((bloque) => bloque["blockType"] !== "productoEstrella"),
    });

    expect(respuesta.status).toBe(403);
    expect(await mensajeDe(respuesta)).toBe(MENSAJE_SOLO_AXS);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("una Titular publica el sitio con la pasarela movida y oculta: lo publicado no la trae", async () => {
    const { clienta, sitio, titular } = await demo();
    const secciones = (await seccionesDe(sitio)).map((bloque) => (bloque["blockType"] === "pasarelaDeProductos" ? { ...bloque, visible: false } : bloque));

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    expect((await publicado(clienta)).secciones.map((s) => s.tipo)).not.toContain("pasarelaDeProductos");
  });

  it("al restaurar una versión, una Titular no pierde ni cambia las diapositivas", async () => {
    const { sitio, titular } = await demo();
    const antes = await diapositivasDe(sitio);
    // Una versión con la pasarela en otro título, que la Titular después restaura.
    const secciones = (await seccionesDe(sitio)).map((bloque) => (bloque["blockType"] === "pasarelaDeProductos" ? { ...bloque, titulo: "Otro título" } : bloque));
    expect((await guardarBorrador(titular, sitio, { secciones })).status).toBe(200);
    const [primera] = await versionesDe(sitio);

    const respuesta = await restaurar(titular, primera!, true);

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    const restaurada = (await seccionesDe(sitio)).find((bloque) => bloque["blockType"] === "pasarelaDeProductos");
    expect(restaurada?.["titulo"]).toBe("Los cinco que más se llevan");
    expect(await diapositivasDe(sitio)).toEqual(antes);
  });

  it("un sitio genérico no suma una pasarela (regla 1)", async () => {
    const clienta = await crearClienta();
    const producto = await crearProducto(clienta);
    const base = await contenidoMinimoDeMarcaPersonal(clienta);
    const sitio = await crearSitio(clienta, {
      publicado: false,
      datos: { ...base, molde: "perfumes", paleta: "azahar", textosDePrecios: TEXTOS_DE_PRECIOS },
    });
    const axs = await crearAdministradorAxs();
    const antes = await estadoDe(sitio);

    // Ni Axs: el molde de perfumes es genérico y no la ofrece.
    const respuesta = await guardarBorrador(axs, sitio, { secciones: [...(await seccionesDe(sitio)), pasarela([producto, producto])] });

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toContainEqual(expect.objectContaining({ message: "«Pasarela de productos» no se puede usar en este sitio." }));
    expect(await estadoDe(sitio)).toEqual(antes);
  });
});

describe("lo que hace Axs con las secciones de lujo", () => {
  it("Axs arma las diapositivas: las cambia, las reordena y suma una, y lo publicado las trae con cada producto armado", async () => {
    const { clienta, sitio, productos } = await demo();
    const otro = await crearProducto(clienta, { nombre: "Noche de Oud" });
    const axs = await crearAdministradorAxs();
    const secciones = (await seccionesDe(sitio)).map((bloque) =>
      bloque["blockType"] === "pasarelaDeProductos"
        ? { ...bloque, diapositivas: [{ producto: otro.id, material: "armaf-club-de-nuit-intense-man" }, { producto: productos[1]!.id, material: "rasasi-hawas-ice" }, { producto: productos[0]!.id, material: "afnan-9pm" }] }
        : bloque,
    );

    const respuesta = await publicar(axs, sitio, { secciones });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    const diapositivas = seccion(await publicado(clienta), "pasarelaDeProductos")?.diapositivas ?? [];
    expect(diapositivas.map((d) => [d.producto.nombre, d.material])).toEqual([
      ["Noche de Oud", "armaf-club-de-nuit-intense-man"],
      ["Ámbar Wadi", "rasasi-hawas-ice"],
      ["Zahir Noir", "afnan-9pm"],
    ]);
  });

  it("Axs quita la pasarela y la vuelve a sumar", async () => {
    const { sitio, productos } = await demo();
    const axs = await crearAdministradorAxs();
    const sinPasarela = (await seccionesDe(sitio)).filter((bloque) => bloque["blockType"] !== "pasarelaDeProductos");

    expect((await guardarBorrador(axs, sitio, { secciones: sinPasarela })).status).toBe(200);
    const conPasarela = await guardarBorrador(axs, sitio, { secciones: [...(await seccionesDe(sitio)), pasarela(productos)] });

    expect(conPasarela.status, await conPasarela.clone().text()).toBe(200);
    expect((await seccionesDe(sitio)).map((bloque) => bloque["blockType"])).toContain("pasarelaDeProductos");
  });

  it("el sistema arma un sitio con secciones de lujo (la carga inicial)", async () => {
    const { sitio } = await demo();

    expect((await seccionesDe(sitio)).map((bloque) => bloque["blockType"])).toEqual(["portada", "decantsQueEs", "faq", "pasarelaDeProductos", "productoEstrella"]);
  });
});

describe("la regla corre con overrideAccess", () => {
  it("la API local con una persona del cliente como user y overrideAccess no quita la pasarela", async () => {
    const { sitio, titular } = await demo();
    const antes = await estadoDe(sitio);
    const sinPasarela = (await seccionesDe(sitio)).filter((bloque) => bloque["blockType"] !== "pasarelaDeProductos");

    const intento = payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { secciones: sinPasarela } as never,
      draft: true,
      overrideAccess: true,
      user: { ...titular, collection: "usuarios" },
    });

    await expect(intento).rejects.toBeInstanceOf(PermisoDenegado);
    await expect(intento).rejects.toThrow(MENSAJE_SOLO_AXS);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("ni cambia sus diapositivas ni el producto estrella: ahí el acceso de campo no corre y la regla es la barrera", async () => {
    const { sitio, titular, productos } = await demo();
    const antes = await estadoDe(sitio);
    const conOtras = (await seccionesDe(sitio)).map((bloque) =>
      bloque["blockType"] === "pasarelaDeProductos" ? { ...bloque, diapositivas: [...((bloque["diapositivas"] as Seccion[]) ?? [])].reverse() } : bloque,
    );
    const conOtraEstrella = (await seccionesDe(sitio)).map((bloque) =>
      bloque["blockType"] === "productoEstrella" ? { ...bloque, producto: productos[1]!.id } : bloque,
    );

    for (const secciones of [conOtras, conOtraEstrella]) {
      const intento = payload.update({
        collection: "sitios",
        id: sitio.id,
        data: { secciones } as never,
        draft: true,
        overrideAccess: true,
        user: { ...titular, collection: "usuarios" },
      });
      await expect(intento).rejects.toBeInstanceOf(PermisoDenegado);
      await expect(intento).rejects.toThrow(MENSAJE_SOLO_AXS_ARMA);
    }
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("el actor de sistema sí puede, también con overrideAccess", async () => {
    const { sitio } = await demo();
    const sinPasarela = (await seccionesDe(sitio)).filter((bloque) => bloque["blockType"] !== "pasarelaDeProductos");

    await payload.update({ collection: "sitios", id: sitio.id, data: { secciones: sinPasarela } as never, draft: true, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect((await seccionesDe(sitio)).map((bloque) => bloque["blockType"])).not.toContain("pasarelaDeProductos");
  });
});

describe("las reglas de las secciones de lujo", () => {
  it("un material de otro sitio no se guarda: 400 con el mensaje en el campo, también en un borrador", async () => {
    const { sitio, productos } = await demo();
    const axs = await crearAdministradorAxs();
    const antes = await estadoDe(sitio);
    const secciones = await seccionesDe(sitio);
    const lugar = secciones.findIndex((bloque) => bloque["blockType"] === "pasarelaDeProductos");
    const lugarDeLaEstrella = secciones.findIndex((bloque) => bloque["blockType"] === "productoEstrella");
    // Una clave de otra lista del mismo molde (la de la estrella en la pasarela) y una que ningún molde tiene.
    secciones[lugar] = { ...secciones[lugar], diapositivas: [{ producto: productos[0]!.id, material: "zahir-noir-secuencia" }, { producto: productos[1]!.id, material: "oud-de-otra-casa" }] };
    secciones[lugarDeLaEstrella] = { ...secciones[lugarDeLaEstrella], material: "lattafa-asad-bourbon" };

    const respuesta = await guardarBorrador(axs, sitio, { secciones });

    expect(respuesta.status).toBe(400);
    expect((await erroresDe(respuesta)).map(({ message, path }) => ({ message, path }))).toEqual([
      { message: MENSAJE_MATERIAL, path: `secciones.${lugar}.diapositivas.0.material` },
      { message: MENSAJE_MATERIAL, path: `secciones.${lugar}.diapositivas.1.material` },
      { message: MENSAJE_MATERIAL, path: `secciones.${lugarDeLaEstrella}.material` },
    ]);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("una pasarela con una diapositiva no se publica", async () => {
    const clienta = await crearClienta();
    const producto = await crearProducto(clienta);
    const sitio = await sitioDeDecants(clienta, [pasarela([producto]), estrella(producto)], false);
    const axs = await crearAdministradorAxs();

    const respuesta = await publicar(axs, sitio);

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toContainEqual(expect.objectContaining({ message: MENSAJE_MINIMO, path: "secciones.3.diapositivas" }));
  });

  it("un producto estrella con un momento no se publica", async () => {
    const clienta = await crearClienta();
    const producto = await crearProducto(clienta);
    const unMomento = estrella(producto, { momentos: [{ titulo: "Salida", texto: "Pimienta rosa." }] });
    const sitio = await sitioDeDecants(clienta, [pasarela([producto, producto]), unMomento], false);
    const axs = await crearAdministradorAxs();

    const respuesta = await publicar(axs, sitio);

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toContainEqual(expect.objectContaining({ message: MENSAJE_MINIMO, path: "secciones.4.momentos" }));
  });

  it("oculta, una pasarela con una diapositiva se publica; oculto, un producto estrella sin momentos también", async () => {
    const clienta = await crearClienta();
    const producto = await crearProducto(clienta);
    const axs = await crearAdministradorAxs();
    const pasarelaOculta = await sitioDeDecants(clienta, [pasarela([producto], undefined, { visible: false }), estrella(producto)], false);
    const otraClienta = await crearClienta();
    const otroProducto = await crearProducto(otraClienta);
    const estrellaOculta = await sitioDeDecants(otraClienta, [pasarela([otroProducto, otroProducto]), estrella(otroProducto, { visible: false, momentos: [] })], false);

    for (const sitio of [pasarelaOculta, estrellaOculta]) {
      const respuesta = await publicar(axs, sitio);
      expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    }
  });

  it("una diapositiva no puede nombrar un producto de otro cliente, tampoco en un borrador", async () => {
    const { sitio } = await demo();
    const ajeno = await crearProducto(await crearClienta(), { nombre: "De otro cliente" });
    const axs = await crearAdministradorAxs();
    const antes = await estadoDe(sitio);
    const secciones = await seccionesDe(sitio);
    const lugar = secciones.findIndex((bloque) => bloque["blockType"] === "pasarelaDeProductos");
    const lugarDeLaEstrella = secciones.findIndex((bloque) => bloque["blockType"] === "productoEstrella");
    secciones[lugar] = { ...secciones[lugar], diapositivas: [...(secciones[lugar]!["diapositivas"] as Seccion[]), { producto: ajeno.id, material: "lattafa-asad-bourbon" }] };
    secciones[lugarDeLaEstrella] = { ...secciones[lugarDeLaEstrella], producto: ajeno.id };

    const respuesta = await guardarBorrador(axs, sitio, { secciones });

    expect(respuesta.status).toBe(400);
    expect((await erroresDe(respuesta)).map(({ message, path }) => ({ message, path }))).toEqual([
      { message: "Ese producto no es del cliente de este sitio.", path: `secciones.${lugar}.diapositivas.2.producto` },
      { message: "Ese producto no es del cliente de este sitio.", path: `secciones.${lugarDeLaEstrella}.producto` },
    ]);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it.each(["pasarelaDeProductos", "productoEstrella"] as const)(
    "con %s como única sección con precios del molde, los textos de los precios se piden al publicar",
    async (tipo) => {
      const clienta = await crearClienta();
      const producto = await crearProducto(clienta);
      const nueva = { pasarelaDeProductos: pasarela([producto, producto]), productoEstrella: estrella(producto) }[tipo];
      const base = await contenidoMinimoDeMarcaPersonal(clienta);
      const [portada, proposito, , faq] = base["secciones"] as Seccion[];
      // Solo esa sección de lujo, en un molde a medida sin catálogo ni promociones: tiene que alcanzar sola para pedir los textos.
      const soloLaSeccion = { portada: VARIANTES.portada.filter((variante) => variante !== "giro"), proposito: VARIANTES.proposito, faq: VARIANTES.faq, [tipo]: VARIANTES[tipo] } as Molde["tipos"];
      // Sin el menú de la cabecera de decants: lleva al catálogo, que este molde de prueba no tiene.
      const cambio = { tipos: soloLaSeccion, obligatorias: ["portada"], alPrincipio: ["portada"], menuDeLaCabecera: undefined, material: { [tipo]: MATERIAL_DE_LUJO_DECANTS[tipo] } } as Partial<Molde>;
      const conLaSeccion = <T>(accion: () => Promise<T>) => conElMoldeCambiado("decants", cambio, accion);
      const sitio = await conLaSeccion(() =>
        crearSitio(clienta, { publicado: false, datos: { ...base, molde: "decants", paleta: "decantsBotella", secciones: [portada, proposito, faq, nueva] } }),
      );
      const axs = await crearAdministradorAxs();

      const respuesta = await conLaSeccion(() => publicar(axs, sitio, { textosDePrecios: { desde: "", aConsultar: "", promocionHasta: "" } }));

      expect(respuesta.status).toBe(400);
      expect((await erroresDe(respuesta)).map((error) => error.path).sort()).toEqual([
        "textosDePrecios.aConsultar",
        "textosDePrecios.desde",
        "textosDePrecios.promocionHasta",
      ]);
    },
  );
});

describe("cómo llegan al sitio", () => {
  it("lo publicado trae la pasarela y el producto estrella con sus productos, sin catálogo ni promociones en el sitio", async () => {
    const { clienta } = await demo();

    const contenido = await publicado(clienta);

    expect(seccion(contenido, "pasarelaDeProductos")?.diapositivas.map((d) => [d.producto.nombre, d.material])).toEqual([
      ["Zahir Noir", "afnan-9pm"],
      ["Ámbar Wadi", "rasasi-hawas-ice"],
    ]);
    expect(seccion(contenido, "pasarelaDeProductos")?.textos).toEqual({
      consultar: "Consultar",
      anterior: "Anterior",
      siguiente: "Siguiente",
      // Los de la pasarela de giros (tarea 4 del rediseño) llegan siempre, con su texto de partida.
      ...TEXTOS_DE_PARTIDA_DE_LA_PASARELA,
    });
    const laEstrella = seccion(contenido, "productoEstrella");
    expect(laEstrella?.producto?.nombre).toBe("Zahir Noir");
    expect(laEstrella).toMatchObject({ material: "zahir-noir-secuencia", titulo: "Zahir Noir, de Casa Zahir" });
    expect(laEstrella?.momentos).toHaveLength(2);
  });

  it("un producto desactivado sale de la pasarela, y el producto estrella llega nulo", async () => {
    const { clienta, productos } = await demo();
    await payload.update({ collection: "productos", id: productos[0]!.id, data: { activo: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    const contenido = await publicado(clienta);

    expect(seccion(contenido, "pasarelaDeProductos")?.diapositivas.map((d) => d.producto.nombre)).toEqual(["Ámbar Wadi"]);
    expect(seccion(contenido, "productoEstrella")?.producto).toBeNull();
  });

  it("lo publicado no entrega un producto sin foto en la pasarela ni en el producto estrella", async () => {
    const { clienta, productos } = await demo();
    await payload.db.drizzle.execute(sql`UPDATE productos SET imagen_id = NULL WHERE id = ${productos[0]!.id}`);

    const contenido = await publicado(clienta);

    expect(seccion(contenido, "pasarelaDeProductos")?.diapositivas.map((d) => d.producto.nombre)).toEqual(["Ámbar Wadi"]);
    expect(seccion(contenido, "productoEstrella")?.producto).toBeNull();
  });

  it("un bloque que nombra un producto ajeno no lo entrega, aunque esté guardado (dato corrupto)", async () => {
    const { clienta, sitio } = await demo();
    const ajeno = await crearProducto(await crearClienta(), { nombre: "De otro cliente" });
    await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_producto_estrella SET producto_id = ${ajeno.id} WHERE _parent_id = ${sitio.id}`);
    await payload.db.drizzle.execute(sql`UPDATE sitios_pasarela_diapositivas SET producto_id = ${ajeno.id} WHERE material = 'rasasi-hawas-ice' AND _parent_id IN (SELECT id FROM sitios_pasarela WHERE _parent_id = ${sitio.id})`);

    const contenido = await publicado(clienta);

    expect(seccion(contenido, "pasarelaDeProductos")?.diapositivas.map((d) => d.producto.nombre)).toEqual(["Zahir Noir"]);
    expect(seccion(contenido, "productoEstrella")?.producto).toBeNull();
  });
});

describe("la nota de la pasarela (tarea 17 del sitio de decants)", () => {
  const NOTA = "Video real, acelerado.";

  /** El sitio de la demo con la nota puesta en la pasarela (el sistema lo crea, como a toda sección de lujo). */
  async function conNota(nota: unknown): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
    const clienta = await crearClienta();
    const productos = [await crearProducto(clienta, { nombre: "Zahir Noir" }), await crearProducto(clienta, { nombre: "Ámbar Wadi" })];
    const sitio = await sitioDeDecants(clienta, [pasarela(productos, undefined, { nota }), estrella(productos[0]!)]);
    return { clienta, sitio, titular: await crearDuena(clienta) };
  }

  it("la pasarela guardada con nota la entrega, y sin nota, con una vacía o de solo espacios la entrega nula", async () => {
    expect(seccion(await publicado((await conNota(NOTA)).clienta), "pasarelaDeProductos")?.nota).toBe(NOTA);
    expect(seccion(await publicado((await conNota(undefined)).clienta), "pasarelaDeProductos")?.nota).toBeNull();
    expect(seccion(await publicado((await conNota("")).clienta), "pasarelaDeProductos")?.nota).toBeNull();
    expect(seccion(await publicado((await conNota("   ")).clienta), "pasarelaDeProductos")?.nota).toBeNull();
  });

  it("una Titular escribe, cambia y borra la nota: es texto del cliente, no material de Axs", async () => {
    const { clienta, sitio, titular } = await conNota(undefined);
    const conLaNota = async (nota: string) =>
      (await seccionesDe(sitio)).map((bloque) => (bloque["blockType"] === "pasarelaDeProductos" ? { ...bloque, nota } : bloque));

    expect((await publicar(titular, sitio, { secciones: await conLaNota(NOTA) })).status).toBe(200);
    expect(seccion(await publicado(clienta), "pasarelaDeProductos")?.nota).toBe(NOTA);
    expect((await publicar(titular, sitio, { secciones: await conLaNota("") })).status).toBe(200);
    expect(seccion(await publicado(clienta), "pasarelaDeProductos")?.nota).toBeNull();
  });

  it("una nota de más de 60 caracteres no se guarda, y una de 60 sí", async () => {
    const { sitio, titular } = await conNota(undefined);
    const conLaNota = async (nota: string) =>
      (await seccionesDe(sitio)).map((bloque) => (bloque["blockType"] === "pasarelaDeProductos" ? { ...bloque, nota } : bloque));

    const larga = await guardarBorrador(titular, sitio, { secciones: await conLaNota("x".repeat(61)) });
    expect(larga.status).toBe(400);
    expect(await erroresDe(larga)).toEqual(expect.arrayContaining([expect.objectContaining({ path: expect.stringContaining("nota") })]));
    expect((await guardarBorrador(titular, sitio, { secciones: await conLaNota("x".repeat(60)) })).status).toBe(200);
  });
});
