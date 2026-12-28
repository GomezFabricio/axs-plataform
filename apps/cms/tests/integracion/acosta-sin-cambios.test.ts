import { rmSync } from "node:fs";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, TEXTOS_DE_PARTIDA_DE_LA_PASARELA, TEXTOS_DE_PARTIDA_DE_LA_PORTADA } from "@axs/cms-client";
import type { ContenidoDeSitio, Producto } from "@axs/cms-client";
import { contenidoDeAcosta } from "@axs/cms-client/fixtures";
import { soltarElCatalogoExtendido } from "@/migrations/20261222_152154_decants_catalogo";
import { cargarSitiosDeMuestra, OPCIONES_DEL_SISTEMA } from "@/seed/muestra";
import { armarCarpetaDeFotosDeProductos, olvidarLasFotos } from "../soporte/carpetaDeFotosDeProductos";
import { sinLasClavesNuevas } from "../soporte/clavesNuevasDeDecants";
import { obtenerPayloadDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * Acosta no cambia con los campos de decants (diseño del sitio de decants, sección 3): lo compartido que sumó el sitio de decants
 * llega siempre al contrato, con el valor de siempre, así que lo que publica el sitio cargado es lo mismo
 * antes y después de que la migración del catálogo (la que escribe los valores por defecto de lo que ya estaba guardado) vuelva a
 * correr sobre él. Las claves nuevas se quitan de los dos lados con `sinLasClavesNuevas`: lo que tiene que quedar igual es todo lo
 * demás, incluido lo que dependería de esos valores (qué productos se ven, con qué textos y con qué precio).
 *
 * Hasta el rediseño de los sitios también miraba Casa Benítez, que se quitó (D1 y D4): la lista de sitios quedó con uno.
 *
 * Cómo se vuelve a «antes»: el sitio cargado tiene productos, y con un producto la tanda de decants no baja (D57 del molde de
 * perfumerías, H2 del preflight), así que no se revierten las cuatro migraciones. Se suelta lo de la migración del catálogo, que es
 * la que escribe valores por defecto sobre lo guardado (`soltarElCatalogoExtendido`, la misma que usa su `down()`), y se vuelve a
 * aplicar su `up()`. Las otras tres solo suman campos vacíos a los productos y a las fotos. La comparación entera, contra el commit
 * anterior a decants y sobre una base cargada por él, es la del paso 3 de la tarea (decisiones.md, D52).
 */

const CATALOGO = migracionDelTramo(migracionesEntre("_decants_catalogo", "_decants_catalogo"), "_decants_catalogo");

const SITIOS = ["perfumeria-acosta"] as const;

/** Los productos de todas las secciones de un sitio (catálogo, destacados, promociones, pasarela y estrella). */
function productosDe(contenido: ContenidoDeSitio): Producto[] {
  return contenido.secciones.flatMap((seccion) => {
    if (seccion.tipo === "catalogo" || seccion.tipo === "destacados" || seccion.tipo === "promociones") return seccion.productos;
    if (seccion.tipo === "pasarelaDeProductos") return seccion.diapositivas.map((diapositiva) => diapositiva.producto);
    if (seccion.tipo === "productoEstrella") return seccion.producto === null ? [] : [seccion.producto];
    return [];
  });
}

/** El contenido sin lo que Payload regenera en cada carga (los ids de las secciones). */
function sinLosIdsDeFila(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(sinLosIdsDeFila);
  if (typeof valor !== "object" || valor === null) return valor;
  return Object.fromEntries(Object.entries(valor).filter(([clave]) => clave !== "id").map(([clave, hijo]) => [clave, sinLosIdsDeFila(hijo)]));
}

/** El contenido sin la foto de cada producto (el archivo cambia a propósito cuando llega la fija del muestrario) y sin los ids de fila. */
function sinLaFotoDeLosProductos(contenido: ContenidoDeSitio): unknown {
  const copia = structuredClone(contenido);
  for (const producto of productosDe(copia)) producto.imagen = null;
  return sinLosIdsDeFila(copia);
}

/**
 * El contenido de Acosta con una pasarela y un producto estrella al final, armados con dos productos de su catálogo: así
 * `sinLasClavesNuevas` tiene productos en las dos secciones de lujo, como los tenía Casa Benítez.
 */
function conLasDosDeLujo(contenido: ContenidoDeSitio): ContenidoDeSitio {
  const catalogo = contenido.secciones.find((seccion) => seccion.tipo === "catalogo");
  const [uno, dos] = catalogo?.tipo === "catalogo" ? catalogo.productos : [];
  if (!uno || !dos) throw new Error("El catálogo de Acosta necesita dos productos");
  const accion = { tipo: "whatsapp", mensaje: null } as const;
  return {
    ...contenido,
    secciones: [
      ...contenido.secciones,
      {
        id: "pasarela",
        tipo: "pasarelaDeProductos",
        variante: "escenario",
        titulo: "Dos de la vitrina",
        nota: "Video real, acelerado.",
        bajada: null,
        diapositivas: [{ producto: uno, material: "uno" }, { producto: dos, material: "dos" }],
        accion,
        mensajeDeConsulta: "Hola, ¿tienen {producto}?",
        textos: { consultar: "Consultar", anterior: "Anterior", siguiente: "Siguiente", ...TEXTOS_DE_PARTIDA_DE_LA_PASARELA },
      },
      {
        id: "estrella",
        tipo: "productoEstrella",
        variante: "secuencia",
        titulo: uno.nombre,
        producto: uno,
        material: "uno-secuencia",
        momentos: [{ titulo: "Salida", texto: "Lo primero que se siente." }],
        boton: { texto: "Consultar", accion },
      },
    ],
  };
}

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Lo que el endpoint público entrega hoy de cada sitio. */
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
 * Deja sin precio la única presentación del primer producto de cada cliente. Los productos del sitio cargado tienen todos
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

/** El sitio cargado, lo publicado, la migración del catálogo soltada y vuelta a aplicar, y lo publicado otra vez. */
async function antesYDespues(): Promise<{ antes: Record<(typeof SITIOS)[number], ContenidoDeSitio>; despues: Record<(typeof SITIOS)[number], ContenidoDeSitio> }> {
  await cargarSitiosDeMuestra(payload);
  await dejarUnProductoSinPrecio();
  const antes = await publicados();

  const argumentos = await argumentosDeMigracion(payload);
  await soltarElCatalogoExtendido(argumentos.db);
  await CATALOGO.up(argumentos);

  return { antes, despues: await publicados() };
}

describe("Acosta no cambia con los campos de decants", () => {
  it("el contenido publicado de Acosta, sin las claves nuevas, es igual antes y después de soltar y volver a aplicar la migración del catálogo", async () => {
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

  it("los productos de Acosta llegan con imagenDelDecant nula y lo demás igual", async () => {
    const { antes, despues } = await antesYDespues();

    for (const slug of SITIOS) {
      const productos = productosDe(despues[slug]);
      expect(productos.length, slug).toBeGreaterThan(0);
      for (const producto of productos) {
        expect([producto.imagenDelDecant, producto.imagenDelDecantIlustrativa], `${slug}: ${producto.nombre}`).toEqual([null, false]);
      }
      // Sin esas dos claves, cada producto es el de antes: la foto del decant no cambió nada más.
      expect(sinLasClavesNuevas(despues[slug]), slug).toEqual(sinLasClavesNuevas(antes[slug]));
    }
  });

  it("la portada de Acosta llega con énfasis y giro nulos y los textos de partida, y lo demás igual", async () => {
    const { antes, despues } = await antesYDespues();

    for (const slug of SITIOS) {
      const portada = despues[slug].secciones.find((seccion) => seccion.tipo === "portada");
      expect(portada, slug).toMatchObject({ enfasis: null, giro: null, textos: TEXTOS_DE_PARTIDA_DE_LA_PORTADA });
      expect(sinLasClavesNuevas(despues[slug]), slug).toEqual(sinLasClavesNuevas(antes[slug]));
    }
  });

  it("un catálogo grilla llega con ayuda nula y los textos nuevos con su valor por defecto, y Acosta llega igual (tarea 4 del rediseño)", async () => {
    const { antes, despues } = await antesYDespues();

    for (const slug of SITIOS) {
      const catalogo = despues[slug].secciones.find((seccion) => seccion.tipo === "catalogo");
      if (catalogo?.tipo !== "catalogo") throw new Error(`${slug} necesita su catálogo`);
      expect(catalogo.variante, slug).toBe("grilla");
      expect(catalogo.ayuda, slug).toBeNull();
      // Escritos acá a propósito: si un texto nuevo perdiera su valor por defecto, comparar contra la constante no lo vería.
      expect(catalogo.textos, slug).toMatchObject({
        verLaFicha: "Ver la ficha",
        presentacion: "Presentación",
        piramide: "Pirámide olfativa",
        botellaEnUso: "Botella en uso",
        salidaCuando: "lo primero que olés",
        corazonCuando: "cuando se asienta",
        fondoCuando: "lo que queda en la piel",
        fuenteDeLaPiramide: "Pirámide según Fragrantica.",
        botellaAyuda: "Ese número va impreso en la etiqueta de tu decant: así sabés de qué botella salió.",
        mensajeQueSeAbre: "Se abre WhatsApp con este mensaje:",
        etiquetaLeyenda: "Así va el número en la etiqueta de tu decant.",
        contador: "Se ven {n} perfumes",
        contadorDeUno: "Se ve 1 perfume",
      });
      expect(sinLasClavesNuevas(despues[slug]), slug).toEqual(sinLasClavesNuevas(antes[slug]));
    }
  });

  it("las claves nuevas llegan, con su valor de siempre, en los productos del sitio", async () => {
    // Sin fotos en el muestrario de perfumes: con ellas `imagenIlustrativa` es verdadero a propósito (D40, abajo).
    const carpeta = armarCarpetaDeFotosDeProductos();
    try {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: carpeta });
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }

    for (const [slug, contenido] of Object.entries(await publicados())) {
      const productos = contenido.secciones.flatMap((seccion) => (seccion.tipo === "catalogo" || seccion.tipo === "destacados" || seccion.tipo === "promociones" ? seccion.productos : []));
      expect(productos.length, slug).toBeGreaterThan(0);
      for (const producto of productos) {
        expect(producto.notasSimples, `${slug}: ${producto.nombre}`).toEqual([]);
        expect(producto.paraCuando, `${slug}: ${producto.nombre}`).toEqual({ momentos: [], estaciones: [], frase: null });
        expect(producto.numeroDeBotella, `${slug}: ${producto.nombre}`).toBeNull();
        expect(producto.imagenIlustrativa, `${slug}: ${producto.nombre}`).toBe(false);
        expect(producto.imagenDePrueba, `${slug}: ${producto.nombre}`).toBeNull();
        expect(producto.imagenDelDecant, `${slug}: ${producto.nombre}`).toBeNull();
        expect(producto.imagenDelDecantIlustrativa, `${slug}: ${producto.nombre}`).toBe(false);
      }
    }
  });

  it("con las fotos del muestrario de perfumes, lo publicado cambia solo en la foto y en su marca de ilustrativa (D40)", async () => {
    const slugs = ["lapacho", "estero"];
    const conFotos = armarCarpetaDeFotosDeProductos(slugs);
    const sinFotos = armarCarpetaDeFotosDeProductos();
    try {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      await olvidarLasFotos(payload, slugs.map((slug) => `${slug}.webp`));
      const antes = await publicados();
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: conFotos });
      const despues = await publicados();

      for (const slug of SITIOS) {
        expect(sinLaFotoDeLosProductos(sinLasClavesNuevas(despues[slug])), slug).toEqual(sinLaFotoDeLosProductos(sinLasClavesNuevas(antes[slug])));
        expect(productosDe(antes[slug]).filter((producto) => producto.imagenIlustrativa), slug).toEqual([]);
        const marcados = new Set(productosDe(despues[slug]).filter((producto) => producto.imagenIlustrativa).map((producto) => producto.nombre));
        expect([...marcados].sort(), slug).toEqual(["Estero", "Lapacho"]);
      }
    } finally {
      await cargarSitiosDeMuestra(payload, { carpetaDeLosProductos: sinFotos });
      rmSync(conFotos, { recursive: true, force: true });
      rmSync(sinFotos, { recursive: true, force: true });
    }
  });

  it("sinLasClavesNuevas quita las claves nuevas de todos los productos, también los de la pasarela y la estrella, y nada más", () => {
    const conLujo = conLasDosDeLujo(contenidoDeAcosta);
    const original = structuredClone(conLujo);
    const sin = sinLasClavesNuevas(conLujo);

    expect(conLujo, "no toca el original").toEqual(original);
    const texto = JSON.stringify(sin);
    for (const clave of ["notasSimples", "paraCuando", "numeroDeBotella", "imagenIlustrativa", "imagenDePrueba", "imagenDelDecant", "imagenDelDecantIlustrativa", "ancla", "gruposDeFiltros", "minimoParaFiltros", "textosDeFotos", "botella", "prueba", "enfasis", "giro", "ayuda", "medidas", "verLaFicha", "presentacion", "piramide", "botellaEnUso", "salidaCuando", "corazonCuando", "fondoCuando", "fuenteDeLaPiramide", "botellaAyuda", "mensajeQueSeAbre", "etiquetaLeyenda", "pausar", "seguir", "verElGiro", "indice"]) {
      expect(texto, clave).not.toContain(`"${clave}"`);
    }
    // Los `textos` de la portada salen y los del catálogo se quedan: solo la portada pierde la clave.
    expect(sin.secciones.find((seccion) => seccion.tipo === "portada")).not.toHaveProperty("textos");
    expect(sin.secciones.find((seccion) => seccion.tipo === "catalogo")).toHaveProperty("textos");
    // La `nota` de la pasarela sale solo de la pasarela: la del pie de página (`ajustes.pie.nota`) es otra cosa y se queda.
    expect(sin.secciones.find((seccion) => seccion.tipo === "pasarelaDeProductos")).not.toHaveProperty("nota");
    // La `bajada` y la `imagen` son claves de otras secciones también: solo salen de la pasarela y de los enlaces.
    expect(sin.secciones.find((seccion) => seccion.tipo === "pasarelaDeProductos")).not.toHaveProperty("bajada");
    expect(sin.secciones.find((seccion) => seccion.tipo === "catalogo")).toHaveProperty("bajada");
    for (const seccion of sin.secciones.filter((candidata) => candidata.tipo === "enlaces")) expect(seccion).not.toHaveProperty("imagen");
    expect(sin.secciones.find((seccion) => seccion.tipo === "portada")).toHaveProperty("imagen");
    expect(sin.ajustes.pie.nota).toBe(original.ajustes.pie.nota);
    expect(sin.secciones.map((seccion) => seccion.tipo)).toEqual(original.secciones.map((seccion) => seccion.tipo));
    const catalogo = sin.secciones.find((seccion) => seccion.tipo === "catalogo");
    const delOriginal = original.secciones.find((seccion) => seccion.tipo === "catalogo");
    expect(catalogo?.tipo === "catalogo" ? catalogo.productos[0] : null).toMatchObject({ nombre: delOriginal?.tipo === "catalogo" ? delOriginal.productos[0]?.nombre : "", genero: expect.anything(), familia: expect.anything(), presentaciones: expect.any(Array) });
    expect(catalogo?.tipo === "catalogo" ? catalogo.textos.cerrar : null).toBe(delOriginal?.tipo === "catalogo" ? delOriginal.textos.cerrar : "");
  });
});
