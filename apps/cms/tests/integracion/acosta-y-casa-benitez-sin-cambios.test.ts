import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema } from "@axs/cms-client";
import type { ContenidoDeSitio } from "@axs/cms-client";
import { contenidoDeCasaBenitez } from "@axs/cms-client/fixtures";
import { soltarElCatalogoExtendido } from "@/migrations/20261222_152154_decants_catalogo";
import { cargarElSitioDeCasaBenitez } from "@/seed/casaBenitez";
import { cargarSitiosDeMuestra, OPCIONES_DEL_SISTEMA } from "@/seed/muestra";
import { sinLasClavesNuevas } from "../soporte/clavesNuevasDeDecants";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * Acosta y Casa Benítez no cambian con los campos de decants (diseño del sitio de decants, sección 3): lo compartido que sumó el
 * sitio de decants llega siempre al contrato, con el valor de siempre, así que lo que publican los dos sitios cargados es lo mismo
 * antes y después de que la migración del catálogo (la que escribe los valores por defecto de lo que ya estaba guardado) vuelva a
 * correr sobre ellos. Las claves nuevas se quitan de los dos lados con `sinLasClavesNuevas`: lo que tiene que quedar igual es todo lo
 * demás, incluido lo que dependería de esos valores (qué productos se ven, con qué textos y con qué precio).
 *
 * Cómo se vuelve a «antes»: cada sitio cargado tiene productos, y con un producto la tanda de decants no baja (D57 del molde de
 * perfumerías, H2 del preflight), así que no se revierten las cuatro migraciones. Se suelta lo de la migración del catálogo, que es
 * la que escribe valores por defecto sobre lo guardado (`soltarElCatalogoExtendido`, la misma que usa su `down()`), y se vuelve a
 * aplicar su `up()`. Las otras tres solo suman campos vacíos a los productos y a las fotos. La comparación entera, contra el commit
 * anterior a decants y sobre una base cargada por él, es la del paso 3 de la tarea (decisiones.md, D52).
 */

const CATALOGO = migracionDelTramo(migracionesEntre("_decants_catalogo", "_decants_catalogo"), "_decants_catalogo");

const SITIOS = ["perfumeria-acosta", "casa-benitez"] as const;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Lo que el endpoint público entrega hoy de cada uno de los dos sitios. */
async function publicados(): Promise<Record<(typeof SITIOS)[number], ContenidoDeSitio>> {
  const contenidos = {} as Record<(typeof SITIOS)[number], ContenidoDeSitio>;
  for (const slug of SITIOS) {
    const respuesta = await pedir("GET", `/api/sitios/${slug}/contenido`);
    expect(respuesta.status, slug).toBe(200);
    contenidos[slug] = ContenidoDeSitioSchema.parse(await respuesta.json());
  }
  return contenidos;
}

/**
 * Deja sin precio la única presentación del primer producto de cada cliente. Los productos de los dos sitios cargados tienen todos
 * precio, y la opción nueva de ocultar las presentaciones sin precio (su valor por defecto es «a consultar») no se notaría en
 * ninguno: con uno «a consultar» sí, porque con la opción en `ocultar` ese producto saldría de la lista.
 */
async function dejarUnProductoSinPrecio(): Promise<void> {
  for (const slug of SITIOS) {
    const { docs: clientas } = await payload.find({ collection: "clientas", where: { slug: { equals: slug } }, limit: 2, ...OPCIONES_DEL_SISTEMA });
    expect(clientas, slug).toHaveLength(1);
    const { docs } = await payload.find({ collection: "productos", where: { clienta: { equals: clientas[0]!.id } }, limit: 1, sort: "_order", ...OPCIONES_DEL_SISTEMA });
    const producto = docs[0]!;
    const sinPrecio = { monto: null, desde: false, promocional: null, promocionHasta: null };
    await payload.update({
      collection: "productos",
      id: producto.id,
      data: { presentaciones: (producto.presentaciones ?? []).map((presentacion) => ({ etiqueta: presentacion.etiqueta, precio: sinPrecio })) },
      ...OPCIONES_DEL_SISTEMA,
    });
  }
}

/** Los dos sitios cargados, lo publicado, la migración del catálogo soltada y vuelta a aplicar, y lo publicado otra vez. */
async function antesYDespues(): Promise<{ antes: Record<(typeof SITIOS)[number], ContenidoDeSitio>; despues: Record<(typeof SITIOS)[number], ContenidoDeSitio> }> {
  await cargarSitiosDeMuestra(payload);
  await cargarElSitioDeCasaBenitez(payload);
  await dejarUnProductoSinPrecio();
  const antes = await publicados();

  const argumentos = await argumentosDeMigracion(payload);
  await soltarElCatalogoExtendido(argumentos.db);
  await CATALOGO.up(argumentos);

  return { antes, despues: await publicados() };
}

describe("Acosta y Casa Benítez no cambian con los campos de decants", () => {
  it("el contenido publicado de Acosta y de Casa Benítez, sin las claves nuevas, es igual antes y después de soltar y volver a aplicar la migración del catálogo", async () => {
    const { antes, despues } = await antesYDespues();

    for (const slug of SITIOS) {
      const catalogo = antes[slug].secciones.find((seccion) => seccion.tipo === "catalogo");
      expect(catalogo?.tipo === "catalogo" ? catalogo.productos.length : 0, `${slug} tiene que tener su catálogo con productos`).toBeGreaterThan(0);
      const sinPrecio = catalogo?.tipo === "catalogo" ? catalogo.productos.filter((producto) => producto.presentaciones.every((presentacion) => presentacion.precio?.monto == null)) : [];
      expect(sinPrecio, `${slug} tiene que mostrar el producto «a consultar»`).toHaveLength(1);
      expect(sinLasClavesNuevas(despues[slug]), slug).toEqual(sinLasClavesNuevas(antes[slug]));
    }
  });

  it("y lo nuevo vuelve con el valor de siempre: género y familia, en ese orden, y los textos de partida", async () => {
    const { antes, despues } = await antesYDespues();

    for (const slug of SITIOS) {
      expect(despues[slug], slug).toEqual(antes[slug]);
      const catalogo = despues[slug].secciones.find((seccion) => seccion.tipo === "catalogo");
      expect(catalogo?.tipo === "catalogo" ? catalogo.gruposDeFiltros : null, slug).toEqual(["genero", "familia"]);
      expect(despues[slug].ajustes.textosDeFotos.ilustrativa, slug).toBe("Imagen ilustrativa");
    }
  });

  it("las claves nuevas llegan, con su valor de siempre, en los productos de los dos sitios", async () => {
    await cargarSitiosDeMuestra(payload);
    await cargarElSitioDeCasaBenitez(payload);

    for (const [slug, contenido] of Object.entries(await publicados())) {
      const productos = contenido.secciones.flatMap((seccion) => (seccion.tipo === "catalogo" || seccion.tipo === "destacados" || seccion.tipo === "promociones" ? seccion.productos : []));
      expect(productos.length, slug).toBeGreaterThan(0);
      for (const producto of productos) {
        expect(producto.notasSimples, `${slug}: ${producto.nombre}`).toEqual([]);
        expect(producto.paraCuando, `${slug}: ${producto.nombre}`).toEqual({ momentos: [], estaciones: [], frase: null });
        expect(producto.numeroDeBotella, `${slug}: ${producto.nombre}`).toBeNull();
        expect(producto.imagenIlustrativa, `${slug}: ${producto.nombre}`).toBe(false);
        expect(producto.imagenDePrueba, `${slug}: ${producto.nombre}`).toBeNull();
      }
    }
  });

  it("sinLasClavesNuevas quita las claves nuevas de todos los productos, también los de la pasarela y la estrella, y nada más", () => {
    const original = structuredClone(contenidoDeCasaBenitez);
    const sin = sinLasClavesNuevas(contenidoDeCasaBenitez);

    expect(contenidoDeCasaBenitez, "no toca el original").toEqual(original);
    const texto = JSON.stringify(sin);
    for (const clave of ["notasSimples", "paraCuando", "numeroDeBotella", "imagenIlustrativa", "imagenDePrueba", "gruposDeFiltros", "minimoParaFiltros", "textosDeFotos", "botella", "prueba"]) {
      expect(texto, clave).not.toContain(`"${clave}"`);
    }
    expect(sin.secciones.map((seccion) => seccion.tipo)).toEqual(original.secciones.map((seccion) => seccion.tipo));
    const catalogo = sin.secciones.find((seccion) => seccion.tipo === "catalogo");
    const delOriginal = original.secciones.find((seccion) => seccion.tipo === "catalogo");
    expect(catalogo?.tipo === "catalogo" ? catalogo.productos[0] : null).toMatchObject({ nombre: delOriginal?.tipo === "catalogo" ? delOriginal.productos[0]?.nombre : "", genero: expect.anything(), familia: expect.anything(), presentaciones: expect.any(Array) });
    expect(catalogo?.tipo === "catalogo" ? catalogo.textos.cerrar : null).toBe(delOriginal?.tipo === "catalogo" ? delOriginal.textos.cerrar : "");
  });
});
