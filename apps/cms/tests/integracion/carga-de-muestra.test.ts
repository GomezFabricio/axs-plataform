import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, PLANTILLA_MARCA_PERSONAL, aplicarPlantilla } from "@axs/cms-client";
import {
  contenidoDeAcosta,
  contenidoDeRocio,
  PRODUCTOS_DE_DEMOSTRACION,
  seccionesDeMuestraDePerfumes,
  TEXTOS_ALTERNATIVOS_DE_LAS_FOTOS_DE_PERFUMES,
} from "@axs/cms-client/fixtures";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { LUGARES_INICIALES } from "@/globals/Parametros";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { idDeRelacion } from "@/permisos/persona";
import { cargarSitiosDeMuestra, OPCIONES_DEL_SISTEMA, seccionParaPayload } from "@/seed/muestra";
import { imagenDePrueba, obtenerPayloadDeTest, publicadoDe, ultimaVersionDe } from "../soporte/fabricas";
import { armarCarpetaDeFotosDeProductos, olvidarLasFotos } from "../soporte/carpetaDeFotosDeProductos";
import { pedir } from "../soporte/http";

/**
 * La carga de los sitios de muestra del molde de marca personal (diseño, sección 13): el de Rocío Villalba, publicado, para
 * las capturas de punta a punta y la vidriera, y uno «en blanco», recién nacido de la plantilla, para capturar la vista
 * previa del alta. Corre como el actor de sistema y pasa por las mismas reglas que cualquier guardado. Repetirla vuelve los
 * dos al contenido de referencia sin duplicar nada, como la de Sabrina (`carga-inicial.test.ts`).
 */

let payload: Payload;

/** La `public/` de la aplicación genérica, de donde salen las fotos de prueba de las cargas. */
const DIR_PUBLIC_GENERICOS_DE_PRUEBA = join(dirname(fileURLToPath(import.meta.url)), "../../../../sites/genericos/public");

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function clientaDe(slug: string): Promise<Clienta> {
  const { docs } = await payload.find({ collection: "clientas", where: { slug: { equals: slug } }, limit: 2, depth: 0, overrideAccess: true });
  expect(docs).toHaveLength(1);
  return docs[0]!;
}

async function sitioDe(clienta: Clienta): Promise<Sitio> {
  const { docs } = await payload.find({ collection: "sitios", where: { clienta: { equals: clienta.id } }, limit: 2, depth: 0, draft: true, overrideAccess: true });
  expect(docs).toHaveLength(1);
  return docs[0]!;
}

async function contar(): Promise<Record<"clientas" | "medios" | "sitios", number>> {
  const cuantos = async (collection: "clientas" | "medios" | "sitios") => (await payload.count({ collection, overrideAccess: true })).totalDocs;
  return { clientas: await cuantos("clientas"), medios: await cuantos("medios"), sitios: await cuantos("sitios") };
}

/** Lo guardado sin lo que Payload regenera en cada guardado (fechas e ids de filas). */
function sinLoRegenerado(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(sinLoRegenerado);
  if (typeof valor !== "object" || valor === null) return valor;
  return Object.fromEntries(Object.entries(valor).filter(([clave]) => !["id", "createdAt", "updatedAt"].includes(clave)).map(([clave, hijo]) => [clave, sinLoRegenerado(hijo)]));
}

const VISIBLES_DE_ROCIO = contenidoDeRocio.secciones.length;

describe("la carga de los sitios de muestra", () => {
  it("la carga inicial deja publicado el sitio de muestra", async () => {
    await cargarSitiosDeMuestra(payload);

    const clienta = await clientaDe("rocio-villalba");
    const sitio = await sitioDe(clienta);
    const publicado = await publicadoDe(sitio);
    expect(publicado).not.toBeNull();
    expect(publicado!.molde).toBe("marcaPersonal");
    expect(publicado!.nombre).toBe(contenidoDeRocio.ajustes.nombre);
    expect((publicado!.secciones ?? []).map((seccion) => [seccion.blockType, seccion.visible])).toEqual(
      contenidoDeRocio.secciones.map((seccion) => [seccion.tipo, true]),
    );

    // Lo que sirve el endpoint público: el contrato entero, con cada foto subida a los archivos del cliente.
    const respuesta = await pedir("GET", "/api/sitios/rocio-villalba/contenido");
    expect(respuesta.status).toBe(200);
    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    expect(contenido.ajustes.molde).toBe("marcaPersonal");
    expect(contenido.secciones.map((seccion) => seccion.tipo)).toEqual(contenidoDeRocio.secciones.map((seccion) => seccion.tipo));
    const sobreMi = contenido.secciones.find((seccion) => seccion.tipo === "sobreMi");
    expect(sobreMi && "imagen" in sobreMi ? sobreMi.imagen?.url : null).toMatch(/rocio-sobre-mi/);
    const medios = await payload.find({ collection: "medios", where: { clienta: { equals: clienta.id } }, depth: 0, overrideAccess: true });
    expect(medios.totalDocs).toBeGreaterThan(0);
  });

  it("el sitio de muestra se publica con portada y galería", async () => {
    await cargarSitiosDeMuestra(payload);

    const respuesta = await pedir("GET", "/api/sitios/rocio-villalba/contenido");
    expect(respuesta.status).toBe(200);
    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    // La portada abre la página (es obligatoria y va primera en el molde) y la galería se ve, con cada foto subida.
    expect(contenido.secciones[0]?.tipo).toBe("portada");
    const portada = contenido.secciones[0]!;
    expect(portada.tipo === "portada" ? portada.imagen?.url : null).toMatch(/rocio-portada/);
    const galeria = contenido.secciones.find((seccion) => seccion.tipo === "galeria");
    expect(galeria).toBeDefined();
    const fotos = galeria?.tipo === "galeria" ? galeria.fotos : [];
    expect(fotos.length).toBeGreaterThanOrEqual(3);
    for (const foto of fotos) expect(foto.imagen?.url).toMatch(/\/rocio-galeria-[a-z-]+\.webp/);
  });

  it("el sitio de muestra se publica con las cifras y los enlaces que muestra, en el orden de la muestra", async () => {
    await cargarSitiosDeMuestra(payload);

    const respuesta = await pedir("GET", "/api/sitios/rocio-villalba/contenido");
    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    const tipos = contenido.secciones.map((seccion) => seccion.tipo);
    expect(tipos).toEqual(contenidoDeRocio.secciones.map((seccion) => seccion.tipo));
    const cifras = contenido.secciones.find((seccion) => seccion.tipo === "cifras");
    const enlaces = contenido.secciones.find((seccion) => seccion.tipo === "enlaces");
    expect(cifras?.tipo === "cifras" ? cifras.cifras.map((cifra) => cifra.valor) : []).toEqual(["12,8 mil", "4.300", "17"]);
    expect(enlaces?.tipo === "enlaces" ? enlaces.enlaces.filter((enlace) => enlace.destacado).length : 0).toBe(1);
  });

  it("el sitio de muestra se publica con las propuestas y los contenidos que muestra, con el precio y la portada de cada pieza", async () => {
    await cargarSitiosDeMuestra(payload);

    const respuesta = await pedir("GET", "/api/sitios/rocio-villalba/contenido");
    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    const propuestas = contenido.secciones.find((seccion) => seccion.tipo === "propuestas");
    const contenidos = contenido.secciones.find((seccion) => seccion.tipo === "contenidos");

    const delSitio = propuestas?.tipo === "propuestas" ? propuestas.propuestas : [];
    expect(delSitio.map((propuesta) => propuesta.precio?.monto ?? null)).toEqual([85000, 40000, null]);
    expect(delSitio.filter((propuesta) => propuesta.destacada).length).toBe(1);
    // El botón secundario de la portada lleva a las propuestas, que se ven.
    const portada = contenido.secciones[0]!;
    expect(portada.tipo === "portada" ? portada.botonSecundario?.accion : null).toEqual({ tipo: "seccion", destino: "propuestas" });
    const piezas = contenidos?.tipo === "contenidos" ? contenidos.piezas : [];
    expect(piezas.map((pieza) => pieza.red)).toEqual(["instagram", "tiktok", "youtube", "otra"]);
    for (const pieza of piezas) expect(pieza.portada?.url).toMatch(/\/rocio-galeria-[a-z-]+\.webp/);
    expect(contenido.ajustes.textosDePrecios.aConsultar).not.toBe("");
  });

  it("el cliente de muestra tiene los lugares que su sitio muestra", async () => {
    await cargarSitiosDeMuestra(payload);

    const clienta = await clientaDe("rocio-villalba");
    expect(clienta.nombre).toBe(contenidoDeRocio.ajustes.nombre);
    expect(clienta.lugaresAdicionales).toBe(Math.max(0, VISIBLES_DE_ROCIO - LUGARES_INICIALES.marcaPersonal));
  });

  it("deja en borrador el sitio en blanco", async () => {
    await cargarSitiosDeMuestra(payload);

    const clienta = await clientaDe("muestra-en-blanco");
    expect(clienta.nombre).toBe("Lucía Benítez");
    const sitio = await sitioDe(clienta);
    expect(await publicadoDe(sitio)).toBeNull();
    const borrador = await ultimaVersionDe(sitio);
    expect(borrador._status).toBe("draft");
    expect(borrador.molde).toBe("marcaPersonal");
    expect(borrador.generacion).toEqual({ nombre: "Lucía Benítez", marca: "Lucía Benítez" });
    // Nació de la plantilla: sus secciones, en su orden, y sus textos de ejemplo con el nombre puesto.
    const ejemplo = aplicarPlantilla(PLANTILLA_MARCA_PERSONAL, { nombre: "Lucía Benítez", marca: "Lucía Benítez" });
    expect((borrador.secciones ?? []).map((seccion) => seccion.blockType)).toEqual(ejemplo.secciones.map((seccion) => seccion.tipo));
    expect(borrador.seo?.titulo).toBe(ejemplo.ajustes.seo.titulo);
  });

  it("repetirla no duplica nada y vuelve los dos sitios al contenido de referencia", async () => {
    await cargarSitiosDeMuestra(payload);
    const antes = await contar();
    const rocio = await sitioDe(await clientaDe("rocio-villalba"));
    const enBlanco = await sitioDe(await clientaDe("muestra-en-blanco"));
    const rocioAntes = sinLoRegenerado(await publicadoDe(rocio));
    const enBlancoAntes = sinLoRegenerado(await ultimaVersionDe(enBlanco));

    // Alguien los tocó en el panel.
    const opciones = { depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA } as const;
    await payload.update({ collection: "sitios", id: rocio.id, data: { nombre: "Editado en el panel" }, ...opciones });
    await payload.update({ collection: "sitios", id: enBlanco.id, draft: true, data: { nombre: "Borrador del panel" }, ...opciones });

    await cargarSitiosDeMuestra(payload);

    expect(await contar()).toEqual(antes);
    expect(sinLoRegenerado(await publicadoDe(rocio))).toEqual(rocioAntes);
    expect(sinLoRegenerado(await ultimaVersionDe(enBlanco))).toEqual(enBlancoAntes);
    expect(await publicadoDe(enBlanco)).toBeNull();
  });

  it("la barrera del texto de ejemplo también mira el sitio de muestra", async () => {
    // El sitio de muestra se carga con secciones, así que no nace de la plantilla: sin `generacion` la regla no tendría con
    // qué comparar (revisión de la tarea 6, M4). La carga le pone su nombre y su marca, y un texto de la plantilla no pasa.
    await cargarSitiosDeMuestra(payload);
    const sitio = await sitioDe(await clientaDe("rocio-villalba"));
    const generacion = { nombre: contenidoDeRocio.ajustes.nombre, marca: contenidoDeRocio.ajustes.pie.nombre };
    expect(sitio.generacion).toEqual(generacion);

    const ejemplo = aplicarPlantilla(PLANTILLA_MARCA_PERSONAL, generacion);
    const rechazo = await payload
      .update({
        collection: "sitios",
        id: sitio.id,
        data: { seo: { ...sitio.seo, titulo: ejemplo.ajustes.seo.titulo }, _status: "published" },
        depth: 0,
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      })
      .then(
        () => null,
        (error: unknown) => error as { data?: { errors?: Array<{ message: string; path: string }> } },
      );
    expect(rechazo?.data?.errors).toEqual([{ message: "«Buscadores» todavía tiene el texto de ejemplo en «Título».", path: "seo.titulo" }]);
  });
});

/**
 * La muestra del molde de perfumes (diseño del molde de perfumerías, sección 7, D34 y D42): Perfumería Acosta, publicada con sus
 * 18 productos de demostración. La carga crea primero los productos, cada uno con su propio medio, y después el sitio, con el
 * catálogo armado por el endpoint y los destacados pasados a los ids creados (H5).
 */
describe("la carga del sitio de muestra de perfumes", () => {
  const clave = (nombre: string, casa: string) => `${nombre}|${casa}`;

  async function productosDeAcosta(): Promise<Producto[]> {
    const clienta = await clientaDe("perfumeria-acosta");
    const { docs } = await payload.find({ collection: "productos", where: { clienta: { equals: clienta.id } }, depth: 0, limit: 100, sort: "_order", overrideAccess: true });
    return docs;
  }

  it("la carga inicial deja publicado el sitio de muestra de perfumes", async () => {
    await cargarSitiosDeMuestra(payload);

    const clienta = await clientaDe("perfumeria-acosta");
    expect(clienta.nombre).toBe("Perfumería Acosta");
    // Sus seis secciones entran en los seis lugares del molde: sin lugares adicionales.
    expect(clienta.lugaresAdicionales ?? 0).toBe(0);
    expect(contenidoDeAcosta.secciones.length).toBeLessThanOrEqual(LUGARES_INICIALES.perfumes);
    const sitio = await sitioDe(clienta);
    const publicado = await publicadoDe(sitio);
    expect(publicado).not.toBeNull();
    expect(publicado!.molde).toBe("perfumes");
    expect(publicado!.paleta).toBe("azahar");
    expect(publicado!.generacion).toEqual({ nombre: "Perfumería Acosta", marca: "Perfumería Acosta" });
    expect((publicado!.secciones ?? []).map((seccion) => [seccion.blockType, seccion.visible])).toEqual([
      ["portada", true],
      ["destacados", true],
      ["catalogo", true],
      ["promociones", true],
      ["local", true],
      ["contacto", true],
    ]);

    // Lo que sirve el endpoint público: el contrato, con los 18 productos en el catálogo, en el orden del fixture y con su foto.
    const respuesta = await pedir("GET", "/api/sitios/perfumeria-acosta/contenido");
    expect(respuesta.status).toBe(200);
    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    expect(contenido.ajustes.molde).toBe("perfumes");
    expect(contenido.secciones.map((seccion) => seccion.tipo)).toEqual(["portada", "destacados", "catalogo", "promociones", "local", "contacto"]);
    const catalogo = contenido.secciones.find((seccion) => seccion.tipo === "catalogo");
    const productos = catalogo?.tipo === "catalogo" ? catalogo.productos : [];
    expect(productos.map((producto) => producto.nombre)).toEqual(PRODUCTOS_DE_DEMOSTRACION.map((producto) => producto.nombre));
    for (const producto of productos) expect(producto.imagen?.url, producto.nombre).toBeTruthy();
    // Las promociones se calculan desde el día de la carga: siguen vigentes, con su día después de hoy.
    const enPromocion = productos.flatMap((producto) => producto.presentaciones).filter(({ precio }) => precio.promocional !== null);
    expect(enPromocion).toHaveLength(3);
    const hoy = new Date().toISOString().slice(0, 10);
    const dias = enPromocion.flatMap(({ precio }) => (precio.promocionHasta === null ? [] : [precio.promocionHasta]));
    expect(dias).toHaveLength(2);
    for (const dia of dias) expect(dia > hoy, dia).toBe(true);
  });

  it("el sitio de muestra muestra las seis secciones de D10 y no necesita lugares adicionales", async () => {
    await cargarSitiosDeMuestra(payload);

    // Portada, destacados, catálogo, promociones, local y contacto: las seis visibles son los seis lugares del molde, y la
    // presentación (que el fixture ya no trae) no ocupa ninguno.
    const respuesta = await pedir("GET", "/api/sitios/perfumeria-acosta/contenido");
    expect(respuesta.status).toBe(200);
    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    expect(contenido.secciones.map((seccion) => seccion.tipo)).toEqual(["portada", "destacados", "catalogo", "promociones", "local", "contacto"]);
    expect(contenido.secciones).toHaveLength(LUGARES_INICIALES.perfumes);
    expect((await clientaDe("perfumeria-acosta")).lugaresAdicionales ?? 0).toBe(0);
    // El local sale con lo que guardó la carga: dirección, horarios, el mapa y la foto del local (el diseño `fotoYDatos`).
    const deLocal = contenido.secciones.find((seccion) => seccion.tipo === "local");
    expect(deLocal?.tipo === "local" ? deLocal.direccion : null).toBe(seccionesDeMuestraDePerfumes.local.direccion);
    expect(deLocal?.tipo === "local" ? deLocal.horarios : []).toEqual(seccionesDeMuestraDePerfumes.local.horarios);
    expect(deLocal?.tipo === "local" ? deLocal.boton.accion : null).toEqual(seccionesDeMuestraDePerfumes.local.boton.accion);
    expect(deLocal?.tipo === "local" ? deLocal.variante : null).toBe("fotoYDatos");
    expect(deLocal?.tipo === "local" ? deLocal.imagen?.url : null).toBeTruthy();
  });

  it("el sitio de muestra se publica con destacados y promociones", async () => {
    await cargarSitiosDeMuestra(payload);

    const respuesta = await pedir("GET", "/api/sitios/perfumeria-acosta/contenido");
    expect(respuesta.status).toBe(200);
    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    const destacados = contenido.secciones.find((seccion) => seccion.tipo === "destacados");
    const promociones = contenido.secciones.find((seccion) => seccion.tipo === "promociones");
    // Los destacados que eligió el fixture, en su orden y con foto, y las promociones vigentes: las tres presentaciones en
    // promoción de la muestra, de tres productos, en el orden del panel.
    expect(destacados?.tipo === "destacados" ? destacados.productos.map((producto) => producto.nombre) : []).toEqual(
      seccionesDeMuestraDePerfumes.destacados.productos.map((producto) => producto.nombre),
    );
    const enPromocion = promociones?.tipo === "promociones" ? promociones.productos : [];
    expect(enPromocion.map((producto) => producto.nombre)).toEqual(seccionesDeMuestraDePerfumes.promociones.productos.map((producto) => producto.nombre));
    for (const producto of [...(destacados?.tipo === "destacados" ? destacados.productos : []), ...enPromocion]) expect(producto.imagen?.url, producto.nombre).toBeTruthy();
    // Ni la lista de promociones ni la de destacados traen un producto sin su promoción vigente o sin elegir.
    for (const producto of enPromocion) expect(producto.presentaciones.some(({ precio }) => precio.promocional !== null), producto.nombre).toBe(true);
    expect((await clientaDe("perfumeria-acosta")).lugaresAdicionales ?? 0).toBe(0);
  });

  it("las promociones siguen vigentes aunque la carga corra después del día que trae el fixture", async () => {
    // El fixture trae el 31 de enero y el 15 de febrero de 2027; cargado en junio, cada día se corre desde el de la carga.
    await cargarSitiosDeMuestra(payload, { ahora: new Date("2027-06-01T15:00:00Z") });

    const dias = (await productosDeAcosta()).flatMap((producto) =>
      producto.presentaciones.flatMap((presentacion) => (presentacion.precio?.promocionHasta ? [presentacion.precio.promocionHasta.slice(0, 10)] : [])),
    );
    // 61 y 76 días después del 1 de diciembre de 2026, los mismos después del 1 de junio.
    expect(dias.sort()).toEqual(["2027-08-01", "2027-08-16"]);
    await cargarSitiosDeMuestra(payload);
  });

  it("repetirla no duplica productos", async () => {
    await cargarSitiosDeMuestra(payload);
    const antes = await productosDeAcosta();
    const medios = (await payload.count({ collection: "medios", overrideAccess: true })).totalDocs;

    // Alguien cambió un precio en el panel: la carga lo vuelve al del fixture sin crear otro producto.
    await payload.update({
      collection: "productos",
      id: antes[0]!.id,
      data: { presentaciones: [{ etiqueta: "100 ml", precio: { monto: 1, desde: false } }] },
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    await cargarSitiosDeMuestra(payload);

    const despues = await productosDeAcosta();
    expect(despues).toHaveLength(PRODUCTOS_DE_DEMOSTRACION.length);
    expect(despues.map((producto) => producto.id)).toEqual(antes.map((producto) => producto.id));
    expect(despues[0]!.presentaciones.map((presentacion) => presentacion.precio?.monto)).toEqual(PRODUCTOS_DE_DEMOSTRACION[0]!.presentaciones.map(({ precio }) => precio.monto));
    expect((await payload.count({ collection: "medios", overrideAccess: true })).totalDocs).toBe(medios);
  });

  it("cada producto destacado del fixture existe en la colección con el cliente de la muestra", async () => {
    await cargarSitiosDeMuestra(payload);
    const productos = await productosDeAcosta();
    const ids = new Map(productos.map((producto) => [clave(producto.nombre, producto.casa ?? ""), producto.id]));

    const destacados = seccionesDeMuestraDePerfumes.destacados;
    expect(destacados.productos.length).toBeGreaterThan(0);
    for (const producto of destacados.productos) expect(ids.has(clave(producto.nombre, producto.casa)), producto.nombre).toBe(true);
    // La carga pasa los destacados del contrato a esos ids, y saca los productos del catálogo y de las promociones: los arma el
    // endpoint.
    const enPayload = seccionParaPayload(destacados, ids);
    expect(enPayload["productos"]).toEqual(destacados.productos.map((producto) => ids.get(clave(producto.nombre, producto.casa))));
    expect(enPayload["blockType"]).toBe("destacados");
    expect(seccionParaPayload(seccionesDeMuestraDePerfumes.catalogo, ids)).not.toHaveProperty("productos");
    expect(seccionParaPayload(seccionesDeMuestraDePerfumes.promociones, ids)).not.toHaveProperty("productos");
    expect(() => seccionParaPayload({ ...destacados, productos: [{ ...destacados.productos[0]!, nombre: "No existe" }] }, ids)).toThrow(/No existe/);
  });

  it("cada producto tiene su propio medio con su texto alternativo", async () => {
    await cargarSitiosDeMuestra(payload);
    const clienta = await clientaDe("perfumeria-acosta");
    const productos = await productosDeAcosta();

    const fotos = productos.map((producto) => idDeRelacion(producto.imagen));
    expect(new Set(fotos).size).toBe(PRODUCTOS_DE_DEMOSTRACION.length);
    for (const [i, producto] of productos.entries()) {
      const medio = await payload.findByID({ collection: "medios", id: fotos[i]!, depth: 0, overrideAccess: true });
      const deDemostracion = PRODUCTOS_DE_DEMOSTRACION.find((candidato) => candidato.nombre === producto.nombre)!;
      // La foto real de la carpeta del muestrario (D7), con su texto alternativo propio: describe lo que se ve, no el producto.
      expect(medio.textoAlternativo).toBe(TEXTOS_ALTERNATIVOS_DE_LAS_FOTOS_DE_PERFUMES[deDemostracion.slug]);
      expect(medio.filename).toBe(`${deDemostracion.slug}.webp`);
      expect(idDeRelacion(medio.clienta)).toBe(clienta.id);
    }
  });
  it("con la foto fija de un producto en la carpeta del muestrario, la carga la toma en lugar de la de prueba", async () => {
    // La carpeta `public/` de la carga, copiada a una temporal con una `<slug>.webp` de Lapacho (tarea 14, paso 0).
    const carpeta = mkdtempSync(join(tmpdir(), "muestra-perfumes-"));
    try {
      cpSync(join(DIR_PUBLIC_GENERICOS_DE_PRUEBA, "muestrario"), join(carpeta, "muestrario"), { recursive: true, filter: (origen) => !origen.includes("/perfumes/") });
      mkdirSync(join(carpeta, "muestrario", "perfumes"), { recursive: true });
      writeFileSync(join(carpeta, "muestrario", "perfumes", "lapacho.webp"), imagenDePrueba({ tipo: "webp" }).contenido);

      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });

      const lapacho = (await productosDeAcosta()).find((producto) => producto.nombre === "Lapacho")!;
      const medio = await payload.findByID({ collection: "medios", id: idDeRelacion(lapacho.imagen)!, depth: 0, overrideAccess: true });
      expect(medio.filename).toBe("lapacho.webp");
      expect(medio.mimeType).toBe("image/webp");
      expect(medio.textoAlternativo).toBe(TEXTOS_ALTERNATIVOS_DE_LAS_FOTOS_DE_PERFUMES["lapacho"]);
      // Los demás siguen con la de prueba.
      const estero = (await productosDeAcosta()).find((producto) => producto.nombre === "Estero")!;
      expect((await payload.findByID({ collection: "medios", id: idDeRelacion(estero.imagen)!, depth: 0, overrideAccess: true })).filename).toBe("estero.png");
    } finally {
      await cargarSitiosDeMuestra(payload);
      rmSync(carpeta, { recursive: true, force: true });
    }
  });

  // Las fotos del muestrario de perfumes de la carga de Acosta (D40).
  /** El medio de la foto 1 de cada producto de Acosta, por el nombre del producto. */
  async function fotosDeAcosta(): Promise<Map<string, { filename: string | null | undefined; esIlustrativa: boolean | null | undefined; id: number }>> {
    const fotos = new Map<string, { filename: string | null | undefined; esIlustrativa: boolean | null | undefined; id: number }>();
    for (const producto of await productosDeAcosta()) {
      const medio = await payload.findByID({ collection: "medios", id: idDeRelacion(producto.imagen)!, depth: 0, overrideAccess: true });
      fotos.set(producto.nombre, { filename: medio.filename, esIlustrativa: medio.esIlustrativa, id: medio.id });
    }
    return fotos;
  }

  it("una foto del muestrario de perfumes se carga marcada; la de respaldo, no", async () => {
    const carpeta = armarCarpetaDeFotosDeProductos(["lapacho"]);
    const sinFotos = armarCarpetaDeFotosDeProductos();
    try {
      // Otro test pudo dejar `lapacho.webp` cargada: se vuelve a la foto de respaldo y se la olvida, para que esta carga la cree.
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      await olvidarLasFotos(payload, ["lapacho.webp"]);
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });

      const fotos = await fotosDeAcosta();
      expect(fotos.get("Lapacho")).toMatchObject({ filename: "lapacho.webp", esIlustrativa: true });
      expect(fotos.get("Estero")).toMatchObject({ filename: "estero.png", esIlustrativa: false });
      // El sitio se publicó con la foto marcada de un producto: la regla de las secciones solo mira las fotos de las secciones.
      const respuesta = await pedir("GET", "/api/sitios/perfumeria-acosta/contenido");
      expect(respuesta.status).toBe(200);
      const catalogo = ContenidoDeSitioSchema.parse(await respuesta.json()).secciones.find((seccion) => seccion.tipo === "catalogo");
      const productos = catalogo?.tipo === "catalogo" ? catalogo.productos : [];
      expect(productos.find((producto) => producto.nombre === "Lapacho")?.imagenIlustrativa).toBe(true);
      expect(productos.find((producto) => producto.nombre === "Estero")?.imagenIlustrativa).toBe(false);
    } finally {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      rmSync(carpeta, { recursive: true, force: true });
      // Ningún producto las usa ya: se sueltan para no dejar en la base compartida fotos que otro test creyera suyas.
      await olvidarLasFotos(payload, ["lapacho.webp", "estero.webp"]);
      rmSync(sinFotos, { recursive: true, force: true });
    }
  });

  it("cargar dos veces no duplica la foto ni le cambia la marca", async () => {
    const carpeta = armarCarpetaDeFotosDeProductos(["lapacho"]);
    const sinFotos = armarCarpetaDeFotosDeProductos();
    try {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });
      const antes = await fotosDeAcosta();
      const medios = (await contar()).medios;

      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });

      expect((await contar()).medios).toBe(medios);
      expect(await fotosDeAcosta()).toEqual(antes);
      expect(antes.get("Lapacho")?.esIlustrativa).toBe(true);
      expect(antes.get("Estero")?.esIlustrativa).toBe(false);
    } finally {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      rmSync(carpeta, { recursive: true, force: true });
      // Ningún producto las usa ya: se sueltan para no dejar en la base compartida fotos que otro test creyera suyas.
      await olvidarLasFotos(payload, ["lapacho.webp", "estero.webp"]);
      rmSync(sinFotos, { recursive: true, force: true });
    }
  });

  it("una foto ya cargada sin marca, con el mismo nombre, sigue sin marca después de la carga; una marcada sigue marcada", async () => {
    const carpeta = armarCarpetaDeFotosDeProductos(["lapacho"]);
    const sinFotos = armarCarpetaDeFotosDeProductos();
    try {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });
      const { id: lapacho } = (await fotosDeAcosta()).get("Lapacho")!;
      const { id: estero } = (await fotosDeAcosta()).get("Estero")!;
      // Lapacho: una foto real que el cliente ya tenía con ese nombre. Estero: una de respaldo que una persona de Axs marcó.
      await payload.update({ collection: "medios", id: lapacho, data: { esIlustrativa: false }, ...OPCIONES_DEL_SISTEMA });
      await payload.update({ collection: "medios", id: estero, data: { esIlustrativa: true }, ...OPCIONES_DEL_SISTEMA });
      const medios = (await contar()).medios;

      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });

      expect((await contar()).medios).toBe(medios);
      const fotos = await fotosDeAcosta();
      expect(fotos.get("Lapacho")).toMatchObject({ id: lapacho, esIlustrativa: false });
      expect(fotos.get("Estero")).toMatchObject({ id: estero, esIlustrativa: true });
    } finally {
      await payload.update({ collection: "medios", id: (await fotosDeAcosta()).get("Estero")!.id, data: { esIlustrativa: false }, ...OPCIONES_DEL_SISTEMA });
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      rmSync(carpeta, { recursive: true, force: true });
      // Ningún producto las usa ya: se sueltan para no dejar en la base compartida fotos que otro test creyera suyas.
      await olvidarLasFotos(payload, ["lapacho.webp", "estero.webp"]);
      rmSync(sinFotos, { recursive: true, force: true });
    }
  });

  it("solo las fotos de los productos se marcan: ninguna foto de las secciones ni de los ajustes", async () => {
    const carpeta = armarCarpetaDeFotosDeProductos(["lapacho", "estero"]);
    const sinFotos = armarCarpetaDeFotosDeProductos();
    try {
      // Las cargas de arriba con la carpeta real dejaron las fotos de los 18 productos (D7), marcadas: se sueltan para que solo
      // queden las de este caso.
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      await olvidarLasFotos(payload, PRODUCTOS_DE_DEMOSTRACION.map(({ slug }) => `${slug}.webp`));
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });
      const clienta = await clientaDe("perfumeria-acosta");
      const { docs } = await payload.find({ collection: "medios", where: { clienta: { equals: clienta.id }, esIlustrativa: { equals: true } }, limit: 50, depth: 0, overrideAccess: true });
      const deProductos = new Set((await productosDeAcosta()).map((producto) => idDeRelacion(producto.imagen)));
      expect(docs.length).toBeGreaterThan(0);
      expect(docs.filter((medio) => !deProductos.has(medio.id)).map((medio) => medio.filename)).toEqual([]);
    } finally {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      rmSync(carpeta, { recursive: true, force: true });
      // Ningún producto las usa ya: se sueltan para no dejar en la base compartida fotos que otro test creyera suyas.
      await olvidarLasFotos(payload, ["lapacho.webp", "estero.webp"]);
      rmSync(sinFotos, { recursive: true, force: true });
    }
  });
});
