import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, type Producto as ProductoDelContrato } from "@axs/cms-client";
import { contenidoDeCostanera, PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS, seccionesDeMuestraDeComercios } from "@axs/cms-client/fixtures";
import type { Clienta, Producto } from "@/payload-types";
import { LUGARES_INICIALES } from "@/globals/Parametros";
import { idDeRelacion } from "@/permisos/persona";
import { cargarElSitioDeCostanera } from "@/seed/muestra";
import { obtenerPayloadDeTest, publicadoDe } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { PALABRAS_DE_PERFUME } from "../soporte/palabrasDePerfume";

/**
 * La carga del sitio de muestra del molde de comercios (DP8 del molde de comercios): Tienda Costanera, publicada con
 * `contenidoDeCostanera` y los diez productos de demostración, cada uno con su foto real de `muestrario/comercios/` (D16 y D17). Como
 * la de Perfumería Acosta, crea primero los productos y después el sitio, así que la primera vez el cliente todavía no tiene sitio
 * cuando nacen sus productos: las reglas que dependen del molde (la marca, el nombre de la opción, el género y la familia) juzgan con
 * el del sitio que se va a guardar (D14). Va en su propio archivo para que la primera carga sea la de una base sin Tienda Costanera. La
 * carga va aparte de `cargarSitiosDeMuestra` (`cms:seed` la llama después): lo que esa carga deja, y los tests que la usan, no cambian.
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function clientaDeCostanera(): Promise<Clienta | undefined> {
  const { docs } = await payload.find({ collection: "clientas", where: { slug: { equals: contenidoDeCostanera.slug } }, limit: 2, depth: 0, overrideAccess: true });
  expect(docs.length).toBeLessThanOrEqual(1);
  return docs[0];
}

async function productosDe(clienta: Clienta): Promise<Producto[]> {
  const { docs } = await payload.find({ collection: "productos", where: { clienta: { equals: clienta.id } }, depth: 0, limit: 100, sort: "_order", overrideAccess: true });
  return docs;
}

async function contenidoPublicado() {
  const respuesta = await pedir("GET", `/api/sitios/${contenidoDeCostanera.slug}/contenido`);
  expect(respuesta.status).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

describe("la carga del sitio de muestra de comercios", () => {
  it("la carga publica Tienda Costanera con sus diez productos y sus fotos", async () => {
    // Una base sin Tienda Costanera: sus productos nacen antes que su sitio.
    expect(await clientaDeCostanera()).toBeUndefined();

    const deComercios = await cargarElSitioDeCostanera(payload);

    const clienta = (await clientaDeCostanera())!;
    expect(clienta.nombre).toBe("Tienda Costanera");
    // Sus seis secciones entran en los lugares del molde: sin lugares adicionales.
    expect(contenidoDeCostanera.secciones.length).toBeLessThanOrEqual(LUGARES_INICIALES.comercios);
    expect(clienta.lugaresAdicionales ?? 0).toBe(0);
    const publicado = await publicadoDe(deComercios);
    expect(publicado).not.toBeNull();
    expect(idDeRelacion(publicado!.clienta)).toBe(clienta.id);
    expect(publicado!.molde).toBe("comercios");
    expect(publicado!.paleta).toBe("lapacho");
    expect(publicado!.generacion).toEqual({ nombre: "Tienda Costanera", marca: "Tienda Costanera" });

    // Los diez productos, en el orden del fixture, sin datos de perfume, con su categoría y, dos de ellos, sin marca.
    const productos = await productosDe(clienta);
    expect(productos.map((producto) => producto.nombre)).toEqual(PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS.map((producto) => producto.nombre));
    for (const [i, producto] of productos.entries()) {
      const deDemostracion = PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS[i]!;
      expect(producto.casa ?? "", producto.nombre).toBe(deDemostracion.casa);
      expect(producto.categoria, producto.nombre).toBe(deDemostracion.categoria);
      expect(producto.genero ?? null, producto.nombre).toBeNull();
      expect(producto.familia ?? null, producto.nombre).toBeNull();
      expect(producto.presentaciones.map(({ etiqueta }) => etiqueta ?? ""), producto.nombre).toEqual(deDemostracion.presentaciones.map(({ etiqueta }) => etiqueta));
      // Su foto es la real del muestrario de comercios, con el nombre del slug, su texto alternativo y sin la marca de ilustrativa.
      const medio = await payload.findByID({ collection: "medios", id: idDeRelacion(producto.imagen)!, depth: 0, overrideAccess: true });
      expect(medio.filename, producto.nombre).toBe(`${deDemostracion.slug}.webp`);
      expect(medio.mimeType, producto.nombre).toBe("image/webp");
      expect(medio.textoAlternativo, producto.nombre).toBe(`${deDemostracion.nombre}, ${deDemostracion.categoria.toLowerCase()}`);
      expect(medio.esIlustrativa ?? false, producto.nombre).toBe(false);
      expect(idDeRelacion(medio.clienta), producto.nombre).toBe(clienta.id);
    }
    expect(productos.filter((producto) => (producto.casa ?? "") === "")).toHaveLength(2);

    // Lo que sirve el endpoint público: las seis secciones, el catálogo con los diez y sus fotos, en el vocabulario del molde.
    const contenido = await contenidoPublicado();
    expect(contenido.ajustes.molde).toBe("comercios");
    expect(contenido.secciones.map((seccion) => seccion.tipo)).toEqual(contenidoDeCostanera.secciones.map((seccion) => seccion.tipo));
    const catalogo = contenido.secciones.find((seccion) => seccion.tipo === "catalogo");
    if (catalogo?.tipo !== "catalogo") throw new Error("El sitio de muestra de comercios no tiene catálogo.");
    expect(catalogo.productos.map((producto) => producto.nombre)).toEqual(PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS.map((producto) => producto.nombre));
    for (const producto of catalogo.productos) expect(producto.imagen?.url, producto.nombre).toMatch(/\.webp$/);
    expect(catalogo.prefijoDeLaFicha).toBe("#producto/");
    expect(catalogo.gruposDeFiltros).toEqual(seccionesDeMuestraDeComercios.catalogo.gruposDeFiltros);
    expect(catalogo.etiquetasDeLosFiltros).toEqual(seccionesDeMuestraDeComercios.catalogo.etiquetasDeLosFiltros);
    expect(new Set(catalogo.productos.map((producto) => producto.categoria))).toEqual(new Set(["Remeras", "Pantalones", "Calzado", "Accesorios"]));
    // Los destacados que eligió el fixture, en su orden, y las promociones vigentes.
    const destacados = contenido.secciones.find((seccion) => seccion.tipo === "destacados");
    expect(destacados?.tipo === "destacados" ? destacados.productos.map((producto) => producto.nombre) : []).toEqual(
      seccionesDeMuestraDeComercios.destacados.productos.map((producto) => producto.nombre),
    );
    const promociones = contenido.secciones.find((seccion) => seccion.tipo === "promociones");
    expect(promociones?.tipo === "promociones" ? promociones.productos.map((producto) => producto.nombre) : []).toEqual(
      seccionesDeMuestraDeComercios.promociones.productos.map((producto) => producto.nombre),
    );
    // Ninguna ancla ni ningún texto de un producto dice una palabra de perfume.
    for (const producto of catalogo.productos as ProductoDelContrato[]) {
      for (const texto of [producto.ancla, producto.nombre, producto.casa, producto.descripcion ?? "", producto.categoria ?? ""]) {
        expect(texto, producto.nombre).not.toMatch(PALABRAS_DE_PERFUME);
      }
    }
  });

  it("repetirla no duplica productos ni fotos y deja el sitio publicado", async () => {
    await cargarElSitioDeCostanera(payload);
    const clienta = (await clientaDeCostanera())!;
    const antes = await productosDe(clienta);
    const medios = (await payload.count({ collection: "medios", overrideAccess: true })).totalDocs;

    const deComercios = await cargarElSitioDeCostanera(payload);

    const despues = await productosDe(clienta);
    expect(despues.map((producto) => producto.id)).toEqual(antes.map((producto) => producto.id));
    expect((await payload.count({ collection: "medios", overrideAccess: true })).totalDocs).toBe(medios);
    expect((await payload.count({ collection: "sitios", where: { clienta: { equals: clienta.id } }, overrideAccess: true })).totalDocs).toBe(1);
    expect(await publicadoDe(deComercios)).not.toBeNull();
  });
});
