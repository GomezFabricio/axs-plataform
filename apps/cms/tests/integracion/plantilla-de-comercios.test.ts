import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema, PLANTILLA_COMERCIOS, PRODUCTOS_DE_EJEMPLO_COMERCIOS, type ContenidoDeSitio } from "@axs/cms-client";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { BLOQUES } from "@/secciones/bloques";
import { incumplimientosDeCadaGuardado } from "@/secciones/reglas/cadaGuardado";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import { crearAdministradorAxs, crearClienta, crearDuena, obtenerPayloadDeTest, subirMedio, ultimaVersionDe } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { erroresDe } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { PALABRAS_DE_PERFUME } from "../soporte/palabrasDePerfume";

/**
 * La plantilla del molde de comercios y sus productos de ejemplo (diseño del molde de comercios, 5.3 y 5.4). Axs crea el sitio con
 * «Guardar borrador»: el hook de la plantilla lo llena y crea los seis productos de ejemplo en la misma transacción, como actor de
 * sistema, y destaca los tres primeros. Lo que cambia con perfumes (`plantilla-de-perfumes.test.ts`): los productos no traen ningún
 * dato de perfume, uno no tiene marca y otro tiene una sola opción sin nombre, y nada del sitio, guardado ni armado, dice una palabra de
 * perfume.
 */

let payload: Payload;
let axs: UsuarioDeTest;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  axs = await crearAdministradorAxs();
});

type Registro = Record<string, unknown>;

const NOMBRE = "Tienda Gómez";
const NOMBRES_DE_EJEMPLO = PRODUCTOS_DE_EJEMPLO_COMERCIOS.map((producto) => producto.nombre);

/** Crea el sitio de comercios del cliente como lo hace Axs desde el panel, con «Guardar borrador». */
function crearPorElPanel(clienta: Clienta, datos: Registro = {}): Promise<Response> {
  return pedir("POST", "/api/sitios?draft=true", { como: axs, json: { clienta: clienta.id, molde: "comercios", nombre: NOMBRE, ...datos } });
}

/** Un cliente, su Titular y su sitio de comercios recién creado con la plantilla, en borrador. */
async function sitioRecienCreado(): Promise<{ clienta: Clienta; titular: UsuarioDeTest; sitio: Sitio }> {
  const clienta = await crearClienta();
  const respuesta = await crearPorElPanel(clienta);
  expect(await erroresDe(respuesta.clone())).toEqual([]);
  expect(respuesta.status).toBe(201);
  const { doc } = (await respuesta.json()) as { doc: Sitio };
  return { clienta, titular: await crearDuena(clienta), sitio: doc };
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
  return `198.18.2.${contador % 250}`;
}

async function contenidoDe(respuesta: Response): Promise<ContenidoDeSitio> {
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

/** Cada texto de un valor, sin las claves: el contrato de un producto trae `imagenDelDecant`, nula, en todos los moldes. */
function textosDe(valor: unknown, salida: string[] = []): string[] {
  if (typeof valor === "string") salida.push(valor);
  else if (Array.isArray(valor)) valor.forEach((elemento) => textosDe(elemento, salida));
  else if (typeof valor === "object" && valor !== null) Object.values(valor).forEach((hijo) => textosDe(hijo, salida));
  return salida;
}

describe("un sitio de comercios nace con su plantilla y productos de ejemplo", () => {
  it("crear un sitio de comercios lo llena con su plantilla y sus seis productos de ejemplo", async () => {
    const { clienta, sitio } = await sitioRecienCreado();

    const productos = await productosDe(clienta);
    expect(productos.map((producto) => producto.nombre)).toEqual(NOMBRES_DE_EJEMPLO);
    for (const producto of productos) {
      expect(producto, producto.nombre).toMatchObject({ clienta: clienta.id, deEjemplo: true, activo: true, imagen: null, genero: null, familia: null });
    }
    expect(productos.map((producto) => producto.categoria)).toEqual(["Remeras", "Camisas", "Calzado", "Pantalones", "Accesorios", "Accesorios"]);
    // La gorra no tiene marca y su única opción no tiene nombre: nada de eso se rechaza al crear un sitio de comercios.
    const gorra = productos.find((producto) => producto.nombre === "Gorra Mediodía")!;
    expect(gorra.casa ?? "").toBe("");
    expect(gorra.presentaciones.map((presentacion) => presentacion.etiqueta ?? "")).toEqual([""]);
    expect(productos.filter((producto) => producto.presentaciones.some((presentacion) => presentacion.precio?.promocional))).toHaveLength(2);
    for (const producto of productos) expect([producto.notas?.salida, producto.notas?.corazon, producto.notas?.fondo].filter(Boolean), producto.nombre).toEqual([]);

    const borrador = await ultimaVersionDe(sitio);
    expect(borrador._status).toBe("draft");
    const secciones = (borrador.secciones ?? []) as unknown as Registro[];
    expect(secciones.map((seccion) => seccion["blockType"])).toEqual(PLANTILLA_COMERCIOS.secciones.map((seccion) => seccion.tipo));
    expect(secciones.map((seccion) => seccion["visible"])).toEqual(PLANTILLA_COMERCIOS.secciones.map((seccion) => seccion.visible));
    expect(seccionDe(secciones, "destacados")["productos"]).toEqual(productos.slice(0, 3).map((producto) => producto.id));
    expect(borrador.generacion).toEqual({ nombre: NOMBRE, marca: NOMBRE });
    expect(borrador.paleta).toBe("lapacho");
  });

  it("un sitio creado desde la plantilla de comercios no guarda ninguna palabra de perfume ni los grupos de filtros de perfume", async () => {
    const { sitio } = await sitioRecienCreado();

    const guardado = (await ultimaVersionDe(sitio)) as unknown as Registro;
    const secciones = (guardado["secciones"] ?? []) as Registro[];
    // Sin espacio de cliente el servidor no conoce el molde y un campo sin escribir nace con lo de perfumes: la plantilla escribe todo.
    expect(seccionDe(secciones, "catalogo")["gruposDeFiltros"]).toEqual(["categoria", "casa"]);
    for (const seccion of secciones) {
      for (const texto of textosDe(seccion)) expect(texto, `${String(seccion["blockType"])}: «${texto}»`).not.toMatch(PALABRAS_DE_PERFUME);
    }
    for (const texto of textosDe({ ...guardado, secciones: undefined, generacion: undefined })) expect(texto, texto).not.toMatch(PALABRAS_DE_PERFUME);
    const catalogo = seccionDe(secciones, "catalogo");
    expect(catalogo["textos"]).toMatchObject({ contador: "Se ven {n} productos", contadorDeUno: "Se ve 1 producto", presentacion: "Opción", salida: "", paraCuando: "", piramide: "" });
    expect(JSON.stringify(secciones)).not.toMatch(/"(genero|familia|momento|estacion)"/);
  });

  it("la plantilla pasa las reglas de cada guardado, también con el nombre y la marca más largos", async () => {
    const nombre = "Tienda Gómez del Riacho Sí Yaa";
    const marca = "Tienda Gómez, ropa y calzado para toda la familia formoseña.";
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

describe("la vista previa de un comercio recién creado", () => {
  it("la vista previa de un comercio recién creado no dice ninguna palabra de perfume", async () => {
    const { clienta, titular, sitio } = await sitioRecienCreado();
    const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: titular.id }, payload.secret, new Date());

    const contenido = await contenidoDe(
      await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva(), [CABECERA_DE_VISTA_PREVIA]: token } }),
    );

    const catalogo = contenido.secciones.find((seccion) => seccion.tipo === "catalogo");
    if (catalogo?.tipo !== "catalogo") throw new Error("sin catálogo");
    expect(catalogo.productos.map((producto) => producto.nombre)).toEqual(NOMBRES_DE_EJEMPLO);
    expect(catalogo.prefijoDeLaFicha).toBe("#producto/");
    expect(catalogo.gruposDeFiltros).toEqual(["categoria", "casa"]);
    expect(catalogo.etiquetasDeLosFiltros).toEqual({ categoria: "Categoría", casa: "Marca" });
    expect(new Set(catalogo.productos.map((producto) => producto.imagen))).toEqual(new Set([null]));
    // Un producto sin marca ancla con su nombre solo: la reserva «producto» es solo para un nombre sin letras.
    expect(catalogo.productos.find((producto) => producto.nombre === "Gorra Mediodía")?.ancla).toBe("gorra-mediodia");
    const textos = textosDe(contenido);
    expect(textos.length).toBeGreaterThan(100);
    for (const texto of textos) expect(texto, texto).not.toMatch(PALABRAS_DE_PERFUME);
  });
});

describe("un producto de ejemplo de comercios deja de serlo", () => {
  it("un producto de ejemplo de comercios con foto y nombre propio deja de ser de ejemplo", async () => {
    const { clienta, titular } = await sitioRecienCreado();
    const [producto] = await productosDe(clienta);

    const respuesta = await pedir("PATCH", `/api/productos/${producto!.id}`, {
      como: titular,
      json: { nombre: "Remera Totora", imagen: (await subirMedio(clienta, "Remera Totora")).id },
    });

    expect(await erroresDe(respuesta.clone())).toEqual([]);
    expect(respuesta.status).toBe(200);
    expect((await payload.findByID({ collection: "productos", id: producto!.id, depth: 0, overrideAccess: true })).deEjemplo).toBe(false);
  });

  it("solo la foto, o el nombre de otro de ejemplo, no alcanzan", async () => {
    const { clienta, titular } = await sitioRecienCreado();
    const [producto] = await productosDe(clienta);
    const ruta = `/api/productos/${producto!.id}`;
    const deEjemplo = async () => (await payload.findByID({ collection: "productos", id: producto!.id, depth: 0, overrideAccess: true })).deEjemplo;

    expect((await pedir("PATCH", ruta, { como: titular, json: { imagen: (await subirMedio(clienta)).id } })).status).toBe(200);
    expect(await deEjemplo()).toBe(true);
    expect((await pedir("PATCH", ruta, { como: titular, json: { nombre: `  ${NOMBRES_DE_EJEMPLO[5]} ` } })).status).toBe(200);
    expect(await deEjemplo()).toBe(true);
  });

  it("los productos de ejemplo se crean como del cliente del sitio aunque quien dispara el alta sea el actor de sistema", async () => {
    // Axs crea el sitio con su propia petición; los productos van como sistema y siguen siendo del cliente del sitio.
    const { clienta } = await sitioRecienCreado();
    const productos = await productosDe(clienta);
    expect(productos).toHaveLength(6);
    expect(productos.every((producto) => producto.clienta === clienta.id)).toBe(true);
    expect(ACTOR_DE_SISTEMA.id).toBe(0);
  });
});
