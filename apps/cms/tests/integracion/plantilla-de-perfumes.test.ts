import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import {
  CABECERA_DE_VISTA_PREVIA,
  ContenidoDeSitioSchema,
  PLANTILLA_PERFUMES,
  PRODUCTOS_DE_EJEMPLO_PERFUMES,
  aplicarPlantilla,
  type ContenidoDeSitio,
} from "@axs/cms-client";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { BLOQUES } from "@/secciones/bloques";
import { incumplimientosDeCadaGuardado } from "@/secciones/reglas/cadaGuardado";
import { reglasDePublicacion } from "@/secciones/reglas/hooks";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import { cargarSitiosDeMuestra } from "@/seed/muestra";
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
import { erroresDe, guardarBorrador, publicar, type Seccion } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { sinElHook } from "../soporte/sinElHook";

/**
 * La plantilla del molde de perfumes y sus productos de ejemplo (diseño del molde de perfumerías, sección 7; D49 y D71). Axs crea
 * el sitio con «Guardar borrador» (`POST /api/sitios?draft=true`): el hook de la plantilla lo llena y, si el cliente no tiene
 * productos, crea los seis de ejemplo en la misma transacción, como actor de sistema, y destaca los tres primeros. Un producto
 * de ejemplo se ve en la vista previa, con silueta, y nunca en lo publicado; mientras haya uno activo el sitio no se publica.
 */

let payload: Payload;
let axs: UsuarioDeTest;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  axs = await crearAdministradorAxs();
});

type Registro = Record<string, unknown>;

const NOMBRE = "Perfumería Gómez";
const NOMBRES_DE_EJEMPLO = PRODUCTOS_DE_EJEMPLO_PERFUMES.map((producto) => producto.nombre);
const MENSAJE_DE_EJEMPLO = `Hay productos de ejemplo activos: ${NOMBRES_DE_EJEMPLO.map((nombre) => `«${nombre}»`).join(", ")}. Cambialos por los tuyos o borralos.`;
const MAXIMO_INICIAL = 300;

/** Crea el sitio de perfumes del cliente como lo hace Axs desde el panel, con «Guardar borrador» o publicando. */
function crearPorElPanel(clienta: Clienta, datos: Registro = {}, comoBorrador = true): Promise<Response> {
  return pedir("POST", `/api/sitios${comoBorrador ? "?draft=true" : ""}`, {
    como: axs,
    json: { clienta: clienta.id, molde: "perfumes", nombre: NOMBRE, ...datos },
  });
}

/** Un cliente, su Titular y su sitio de perfumes recién creado con la plantilla, en borrador. */
async function sitioRecienCreado(clienta?: Clienta): Promise<{ clienta: Clienta; titular: UsuarioDeTest; sitio: Sitio }> {
  const delSitio = clienta ?? (await crearClienta());
  const respuesta = await crearPorElPanel(delSitio);
  expect(await erroresDe(respuesta.clone())).toEqual([]);
  expect(respuesta.status).toBe(201);
  const { doc } = (await respuesta.json()) as { doc: Sitio };
  return { clienta: delSitio, titular: await crearDuena(delSitio), sitio: doc };
}

/** Los productos del cliente en el orden del panel, leídos de la base. */
async function productosDe(clienta: Clienta): Promise<Producto[]> {
  const { docs } = await payload.find({ collection: "productos", where: { clienta: { equals: clienta.id } }, sort: "_order", depth: 0, pagination: false, overrideAccess: true });
  return docs;
}

function seccionDe(secciones: Registro[], tipo: string): Registro {
  const seccion = secciones.find((candidata) => candidata["blockType"] === tipo);
  if (!seccion) throw new Error(`El sitio no tiene «${tipo}»`);
  return seccion;
}

/** Una IP de documentación (RFC 2544) distinta en cada llamada: cada pedido tiene su propio contador del límite. */
function ipNueva(): string {
  contador += 1;
  return `198.18.1.${contador % 250}`;
}

async function contenidoDe(respuesta: Response): Promise<ContenidoDeSitio> {
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

function nombresEn(contenido: ContenidoDeSitio, tipo: "catalogo" | "destacados" | "promociones"): string[] {
  const seccion = contenido.secciones.find((candidata) => candidata.tipo === tipo);
  return seccion && "productos" in seccion ? seccion.productos.map((producto) => producto.nombre) : [];
}

/**
 * Lo que escribe el cliente sobre lo que nació de la plantilla: cada texto que habla de él en lo que se ve y las fotos de la
 * portada y del local. Se arma a mano, sin la función que compara.
 */
async function cambiosDelCliente(clienta: Clienta, sitio: Sitio): Promise<Registro> {
  const guardado = await ultimaVersionDe(sitio);
  const secciones = structuredClone(guardado.secciones ?? []) as unknown as Seccion[];
  Object.assign(seccionDe(secciones, "portada"), {
    copete: "Perfumería del barrio San Miguel",
    titulo: "Perfumes para todos los días",
    bajada: "Frascos y decants, con probadores en el local.",
    imagen: (await subirMedio(clienta, "Frente de la perfumería")).id,
  });
  Object.assign(seccionDe(secciones, "destacados"), { titulo: "Los elegidos de la semana", bajada: "Tres que se llevan mucho." });
  Object.assign(seccionDe(secciones, "catalogo"), { titulo: "Nuestro catálogo", bajada: "Todo lo que hay en el local." });
  Object.assign(seccionDe(secciones, "promociones"), { titulo: "Ofertas", bajada: "Solo en efectivo." });
  Object.assign(seccionDe(secciones, "local"), {
    titulo: "Pasá por el local",
    direccion: "Barrio San Miguel, Formosa",
    referencia: "A dos cuadras de la escuela",
    horarios: [{ dias: "Lunes a sábados", horas: "9 a 13 y 17 a 21" }],
    boton: { texto: "Cómo llegar", accion: { tipo: "enlace", url: "https://example.com/mapa-gomez" } },
    imagen: (await subirMedio(clienta, "Vidriera del local")).id,
  });
  Object.assign(seccionDe(secciones, "contacto"), { titulo: "Escribinos", descripcion: "Te respondemos en el día." });
  return {
    secciones,
    seo: { ...guardado.seo, titulo: "Perfumería Gómez · Formosa", descripcion: "Perfumes en el barrio San Miguel." },
    pie: { ...guardado.pie, descripcion: "Perfumes en el barrio San Miguel." },
    datosDeContacto: { ...guardado.datosDeContacto, whatsapp: "5493704559876", ubicacion: "Barrio San Miguel, Formosa", localidad: "Formosa" },
  };
}

describe("un sitio de perfumes nace con productos de ejemplo", () => {
  it("crear un sitio de perfumes crea seis productos de ejemplo del cliente y destaca tres", async () => {
    const { clienta, sitio } = await sitioRecienCreado();

    const productos = await productosDe(clienta);
    expect(productos.map((producto) => producto.nombre)).toEqual(NOMBRES_DE_EJEMPLO);
    for (const producto of productos) {
      expect(producto, producto.nombre).toMatchObject({ clienta: clienta.id, deEjemplo: true, activo: true, imagen: null });
    }
    const enPromocion = productos.filter((producto) => producto.presentaciones.some((presentacion) => presentacion.precio?.promocional));
    expect(enPromocion).toHaveLength(2);

    const borrador = await ultimaVersionDe(sitio);
    expect(borrador._status).toBe("draft");
    expect(await publicadoDe(sitio)).toBeNull();
    const secciones = (borrador.secciones ?? []) as unknown as Registro[];
    expect(secciones.map((seccion) => seccion["blockType"])).toEqual(PLANTILLA_PERFUMES.secciones.map((seccion) => seccion.tipo));
    expect(secciones.map((seccion) => seccion["visible"])).toEqual(PLANTILLA_PERFUMES.secciones.map((seccion) => seccion.visible));
    expect(seccionDe(secciones, "destacados")["productos"]).toEqual(productos.slice(0, 3).map((producto) => producto.id));
    expect(borrador.generacion).toEqual({ nombre: NOMBRE, marca: NOMBRE });
    expect(borrador.paleta).toBe("azahar");
  });

  it("un cliente que ya tiene productos no recibe los de ejemplo y sus destacados nacen ocultos", async () => {
    const clienta = await crearClienta();
    const propio = await crearProducto(clienta, { nombre: "Uno que ya vendía" });

    const { sitio } = await sitioRecienCreado(clienta);

    expect((await productosDe(clienta)).map((producto) => producto.id)).toEqual([propio.id]);
    const secciones = ((await ultimaVersionDe(sitio)).secciones ?? []) as unknown as Registro[];
    expect(seccionDe(secciones, "destacados")).toMatchObject({ visible: false, productos: [] });
    expect(secciones.filter((seccion) => seccion["visible"]).map((seccion) => seccion["blockType"])).toEqual(["portada", "catalogo", "promociones", "local", "contacto"]);
  });

  it("si crear el sitio falla, no queda ningún producto", async () => {
    // Crear publicando lo rechazan las reglas de publicación, que corren después del hook que ya creó los productos: el hook y el
    // guardado del sitio comparten la transacción (`req.transactionID`), así que se deshacen juntos.
    const clienta = await crearClienta();

    const respuesta = await crearPorElPanel(clienta, { _status: "published" }, false);

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toContainEqual({ path: "secciones", message: MENSAJE_DE_EJEMPLO });
    expect(await productosDe(clienta)).toEqual([]);
    expect((await payload.count({ collection: "sitios", where: { clienta: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(0);
  });

  it("los productos de ejemplo cuentan para el máximo del cliente; si no entran, el sitio no se crea y no queda ninguno", async () => {
    await payload.updateGlobal({ slug: "parametros", data: { maximoDeProductos: 7 }, overrideAccess: true });
    try {
      const { clienta, titular } = await sitioRecienCreado();
      const datos = (nombre: string, imagen: number) => ({
        nombre,
        casa: "Casa propia",
        genero: "unisex",
        familia: "floral",
        presentaciones: [{ etiqueta: "100 ml", precio: { monto: 50000, desde: false } }],
        imagen,
      });
      const septimo = await pedir("POST", "/api/productos", { como: titular, json: datos("El séptimo", (await subirMedio(clienta)).id) });
      expect(septimo.status).toBe(201);
      const octavo = await pedir("POST", "/api/productos", { como: titular, json: datos("El octavo", (await subirMedio(clienta)).id) });
      expect(octavo.status).toBe(400);
      expect(JSON.stringify(await octavo.json())).toContain("Llegaste al máximo de 7 productos. Desactivá o borrá alguno, o escribinos.");

      // Con un máximo menor que seis, el sexto de ejemplo no entra: el alta entera se deshace.
      await payload.updateGlobal({ slug: "parametros", data: { maximoDeProductos: 4 }, overrideAccess: true });
      const otra = await crearClienta();
      const respuesta = await crearPorElPanel(otra);
      expect(respuesta.status).toBe(400);
      expect(JSON.stringify(await respuesta.json())).toContain("Llegaste al máximo de 4 productos.");
      expect(await productosDe(otra)).toEqual([]);
      expect((await payload.count({ collection: "sitios", where: { clienta: { equals: otra.id } }, overrideAccess: true })).totalDocs).toBe(0);
    } finally {
      await payload.updateGlobal({ slug: "parametros", data: { maximoDeProductos: MAXIMO_INICIAL }, overrideAccess: true });
    }
  });

  it("la plantilla pasa las reglas de cada guardado, también con el nombre y la marca más largos", async () => {
    const nombre = "Perfumería Gómez del Riacho Sí";
    const marca = "Perfumería Gómez, perfumes importados y de autor de Formosa.";
    expect([nombre.length, marca.length]).toEqual([30, 60]);
    const clienta = await crearClienta();

    const respuesta = await crearPorElPanel(clienta, { nombre, generacion: { marca } });

    expect(await erroresDe(respuesta.clone())).toEqual([]);
    expect(respuesta.status).toBe(201);
    const { doc } = (await respuesta.json()) as { doc: Sitio };
    const guardado = (await ultimaVersionDe(doc)) as unknown as Registro;
    expect(incumplimientosDeCadaGuardado(guardado, payload.collections["sitios"].config.fields, BLOQUES)).toEqual([]);
  });
});

describe("un producto de ejemplo deja de serlo", () => {
  async function productoDeEjemplo(): Promise<{ clienta: Clienta; titular: UsuarioDeTest; producto: Producto }> {
    const { clienta, titular } = await sitioRecienCreado();
    return { clienta, titular, producto: (await productosDe(clienta))[0]! };
  }

  async function deEjemplo(producto: Producto): Promise<boolean | null | undefined> {
    return (await payload.findByID({ collection: "productos", id: producto.id, depth: 0, overrideAccess: true })).deEjemplo;
  }

  it("cambiando nombre y foto, el producto deja de ser de ejemplo", async () => {
    const { clienta, titular, producto } = await productoDeEjemplo();

    const respuesta = await pedir("PATCH", `/api/productos/${producto.id}`, {
      como: titular,
      json: { nombre: "Agua de Tilo", imagen: (await subirMedio(clienta, "Frasco de Agua de Tilo")).id },
    });

    expect(respuesta.status).toBe(200);
    expect(await deEjemplo(producto)).toBe(false);
  });

  it("solo la foto, solo el nombre o el nombre de otro de ejemplo no alcanzan", async () => {
    const { clienta, titular, producto } = await productoDeEjemplo();
    const ruta = `/api/productos/${producto.id}`;

    expect((await pedir("PATCH", ruta, { como: titular, json: { imagen: (await subirMedio(clienta)).id } })).status).toBe(200);
    expect(await deEjemplo(producto)).toBe(true);
    expect((await pedir("PATCH", ruta, { como: titular, json: { nombre: `  ${NOMBRES_DE_EJEMPLO[1]} ` } })).status).toBe(200);
    expect(await deEjemplo(producto)).toBe(true);
    expect((await pedir("PATCH", ruta, { como: titular, json: { imagen: null, nombre: "Agua de Tilo" } })).status).toBe(200);
    expect(await deEjemplo(producto)).toBe(true);
  });

  it("nadie lo vuelve de ejemplo por la API", async () => {
    const { clienta, titular } = await productoDeEjemplo();
    const respuesta = await pedir("POST", "/api/productos", {
      como: titular,
      json: {
        nombre: "Agua de Tilo",
        casa: "Casa propia",
        genero: "unisex",
        familia: "floral",
        presentaciones: [{ etiqueta: "100 ml", precio: { monto: 50000, desde: false } }],
        imagen: (await subirMedio(clienta)).id,
        deEjemplo: true,
      },
    });
    expect(respuesta.status).toBe(201);
    const { doc } = (await respuesta.json()) as { doc: Producto };
    expect(await deEjemplo(doc)).toBe(false);
  });
});

describe("nada de ejemplo llega al público", () => {
  it("un sitio recién creado no se publica: texto de ejemplo, foto faltante y productos de ejemplo", async () => {
    const { titular, sitio } = await sitioRecienCreado();

    const respuesta = await publicar(titular, sitio);

    expect(respuesta.status).toBe(400);
    const errores = await erroresDe(respuesta);
    expect(errores).toContainEqual({ path: "secciones.0.titulo", message: "«Portada» todavía tiene el texto de ejemplo en «Título»." });
    expect(errores).toContainEqual({ path: "secciones.4.direccion", message: "«Local» todavía tiene el texto de ejemplo en «Dirección»." });
    expect(errores).toContainEqual({ path: "seo.titulo", message: "«Buscadores» todavía tiene el texto de ejemplo en «Título»." });
    expect(errores).toContainEqual({ path: "secciones.0.imagen", message: "Falta la foto en «Portada»." });
    expect(errores).toContainEqual({ path: "secciones.4.imagen", message: "Falta la foto en «Local»." });
    expect(errores).toContainEqual({ path: "secciones", message: MENSAJE_DE_EJEMPLO });
    expect(await publicadoDe(sitio)).toBeNull();
  });

  it("no se publica con productos de ejemplo activos; desactivados, sí", async () => {
    const { clienta, titular, sitio } = await sitioRecienCreado();
    expect((await guardarBorrador(titular, sitio, await cambiosDelCliente(clienta, sitio))).status).toBe(200);
    await crearProducto(clienta, { nombre: "Agua de Tilo" });

    const conEjemplos = await publicar(titular, sitio);

    expect(conEjemplos.status).toBe(400);
    expect(await erroresDe(conEjemplos)).toEqual([{ path: "secciones", message: MENSAJE_DE_EJEMPLO }]);

    const [primero, ...resto] = (await productosDe(clienta)).filter((producto) => producto.deEjemplo);
    for (const producto of resto) {
      expect((await pedir("PATCH", `/api/productos/${producto!.id}`, { como: titular, json: { activo: false } })).status).toBe(200);
    }
    const conUno = await publicar(titular, sitio);
    expect(await erroresDe(conUno)).toEqual([{ path: "secciones", message: `Hay productos de ejemplo activos: «${primero!.nombre}». Cambialos por los tuyos o borralos.` }]);

    expect((await pedir("PATCH", `/api/productos/${primero!.id}`, { como: titular, json: { activo: false } })).status).toBe(200);
    const sinEjemplos = await publicar(titular, sitio);
    expect(await erroresDe(sinEjemplos.clone())).toEqual([]);
    expect(sinEjemplos.status).toBe(200);
  });

  it("Foco 4: un sitio publicado por el actor de sistema saltando la regla igual no entrega los de ejemplo", async () => {
    const { clienta, sitio } = await sitioRecienCreado();
    const [conFoto] = await productosDe(clienta);
    // Con foto y el mismo nombre sigue siendo de ejemplo: la barrera del endpoint no depende de que le falte la foto.
    await payload.update({ collection: "productos", id: conFoto!.id, data: { imagen: (await subirMedio(clienta)).id }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    expect((await payload.findByID({ collection: "productos", id: conFoto!.id, depth: 0, overrideAccess: true })).deEjemplo).toBe(true);
    await crearProducto(clienta, { nombre: "Agua de Tilo" });
    const guardado = await ultimaVersionDe(sitio);
    const secciones = structuredClone(guardado.secciones ?? []) as unknown as Seccion[];
    seccionDe(secciones, "portada")["imagen"] = (await subirMedio(clienta)).id;
    seccionDe(secciones, "local")["imagen"] = (await subirMedio(clienta)).id;

    await sinElHook(reglasDePublicacion, () =>
      payload.update({ collection: "sitios", id: sitio.id, data: { secciones, _status: "published" } as never, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA }),
    );
    expect(await publicadoDe(sitio)).not.toBeNull();

    const contenido = await contenidoDe(await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } }));
    expect(nombresEn(contenido, "catalogo")).toEqual(["Agua de Tilo"]);
    expect(nombresEn(contenido, "destacados")).toEqual([]);
    expect(nombresEn(contenido, "promociones")).toEqual([]);
    const json = JSON.stringify(contenido);
    for (const nombre of NOMBRES_DE_EJEMPLO) expect(json, nombre).not.toContain(nombre);
  });

  it("la vista previa sí muestra los de ejemplo, con silueta", async () => {
    const { clienta, titular, sitio } = await sitioRecienCreado();
    const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: titular.id }, payload.secret, new Date());

    const contenido = await contenidoDe(
      await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva(), [CABECERA_DE_VISTA_PREVIA]: token } }),
    );

    expect(nombresEn(contenido, "catalogo")).toEqual(NOMBRES_DE_EJEMPLO);
    expect(nombresEn(contenido, "destacados")).toEqual(NOMBRES_DE_EJEMPLO.slice(0, 3));
    expect(nombresEn(contenido, "promociones")).toEqual(
      PRODUCTOS_DE_EJEMPLO_PERFUMES.filter((producto) => producto.presentaciones.some(({ precio }) => precio.promocional !== null)).map((producto) => producto.nombre),
    );
    const catalogo = contenido.secciones.find((seccion) => seccion.tipo === "catalogo");
    expect(catalogo && "productos" in catalogo ? new Set(catalogo.productos.map((producto) => producto.imagen)) : undefined).toEqual(new Set([null]));
  });
});

describe("el sitio de muestra de perfumes y la plantilla", () => {
  it("la carga del sitio de muestra sigue pasando con su generación", async () => {
    const { dePerfumes } = await cargarSitiosDeMuestra(payload);
    const generacion = { nombre: "Perfumería Acosta", marca: "Perfumería Acosta" };
    expect(dePerfumes.generacion).toEqual(generacion);
    expect(await publicadoDe(dePerfumes)).not.toBeNull();
    // La regla del texto de ejemplo sí lo mira: un texto de la plantilla de perfumes no pasa.
    const ejemplo = aplicarPlantilla(PLANTILLA_PERFUMES, generacion);
    const rechazo = await payload
      .update({ collection: "sitios", id: dePerfumes.id, data: { seo: { ...dePerfumes.seo, titulo: ejemplo.ajustes.seo.titulo }, _status: "published" }, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA })
      .then(
        () => null,
        (error: unknown) => error as { data?: { errors?: Array<{ message: string; path: string }> } },
      );
    expect(rechazo?.data?.errors).toEqual([{ message: "«Buscadores» todavía tiene el texto de ejemplo en «Título».", path: "seo.titulo" }]);
  });
});
