import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema, MINIMO_PARA_FILTROS, type ContenidoDeSitio, type SeccionDe } from "@axs/cms-client";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import { contenidoMinimoDeMarcaPersonal, crearClienta, crearDuena, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { erroresDe, esperarRechazo, guardarBorrador, publicar, seccionesDe, type Seccion } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { conElMoldeCambiado } from "../soporte/moldeSinTipo";

/**
 * El catálogo extendido y los textos de las fotos en el CMS (tarea 5 del sitio de decants, secciones 8.4 y 15 del diseño): los
 * grupos de filtros que elige el cliente, la opción de ocultar lo que no tiene precio (que aplica el endpoint y cuenta la regla de
 * publicación), el mínimo de los filtros del molde, los tres textos nuevos del catálogo y los textos de las fotos ilustrativas de
 * los ajustes. La migración y su vuelta atrás se prueban en `migracion-decants-catalogo.test.ts`. Cada test crea sus datos.
 */

const SIN_PRODUCTOS = "El catálogo necesita al menos un producto activo.";
const MENSAJE_DE_LA_BOTELLA = "Tiene que incluir {numero}, el lugar donde va el número de la botella. Por ejemplo: Botella {numero}";
const TEXTOS_DE_PRECIOS = { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" };
const TEXTOS_DE_LA_FICHA = { consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" };
const TEXTOS_DE_LAS_FOTOS = { ilustrativa: "Imagen ilustrativa", ilustrativaDetalle: "Todavía no tenemos la foto de esta botella. Si querés verla, pedila por WhatsApp." };
const CONSULTA = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?" };
const DECANT_5 = { etiqueta: "decant de 5 ml", precio: { monto: 6500, desde: false } };
const DECANT_10_SIN_MONTO = { etiqueta: "decant de 10 ml", precio: { desde: false } };

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

function ipNueva(): string {
  contador += 1;
  return `198.19.1.${contador % 250}`;
}

/** La sección de catálogo, con los textos de siempre más los nuevos; `cambios` pisa cualquier campo. */
function catalogo(cambios: Record<string, unknown> = {}): Seccion {
  const { textos, ...resto } = cambios;
  return {
    blockType: "catalogo",
    variante: "grilla",
    visible: true,
    titulo: "Los perfumes",
    mostrarFiltros: true,
    ...CONSULTA,
    textos: { todos: "Todos", verMas: "Ver más", sinResultados: "Nada con ese filtro.", ...TEXTOS_DE_LA_FICHA, ...((textos as object | undefined) ?? {}) },
    ...resto,
  };
}

/** Un sitio de perfumes (molde genérico) con un catálogo al final: la portada, el propósito, las preguntas y el catálogo. */
async function sitioDePerfumes(clienta: Clienta, opciones: { publicado?: boolean; catalogo?: Record<string, unknown>; datos?: Record<string, unknown> } = {}): Promise<Sitio> {
  const base = await contenidoMinimoDeMarcaPersonal(clienta);
  const [portada, proposito, , faq] = base["secciones"] as Seccion[];
  return crearSitio(clienta, {
    publicado: opciones.publicado ?? true,
    datos: { ...base, molde: "perfumes", paleta: "azahar", textosDePrecios: TEXTOS_DE_PRECIOS, textosDeFotos: TEXTOS_DE_LAS_FOTOS, secciones: [portada, proposito, faq, catalogo(opciones.catalogo)], ...opciones.datos },
  });
}

async function contenidoDe(respuesta: Response): Promise<ContenidoDeSitio> {
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

function publicado(clienta: Clienta): Promise<ContenidoDeSitio> {
  return pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } }).then(contenidoDe);
}

function vistaPrevia(clienta: Clienta, sitio: Sitio, persona: UsuarioDeTest): Promise<ContenidoDeSitio> {
  const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: persona.id }, payload.secret, new Date());
  return pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva(), [CABECERA_DE_VISTA_PREVIA]: token } }).then(contenidoDe);
}

function elCatalogo(contenido: ContenidoDeSitio): SeccionDe<"catalogo"> {
  const seccion = contenido.secciones.find((candidata): candidata is SeccionDe<"catalogo"> => candidata.tipo === "catalogo");
  if (seccion === undefined) throw new Error("El contenido no trae el catálogo");
  return seccion;
}

async function conProductos(clienta: Clienta, cuantos: number, datos: Partial<Producto> = {}): Promise<Producto[]> {
  const productos: Producto[] = [];
  for (let i = 0; i < cuantos; i += 1) productos.push(await crearProducto(clienta, { nombre: `Perfume ${(contador += 1)}`, ...datos }));
  return productos;
}

describe("presentaciones sin precio", () => {
  it("con ocultar, la presentación sin monto no llega y el producto sin ninguna con monto tampoco", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "Con los dos tamaños", presentaciones: [DECANT_5, DECANT_10_SIN_MONTO] });
    await crearProducto(clienta, { nombre: "Solo el de 10 sin precio", presentaciones: [DECANT_10_SIN_MONTO] });
    await crearProducto(clienta, { nombre: "Con el frasco", presentaciones: [{ etiqueta: "frasco de 100 ml", precio: { monto: 52000, desde: false } }] });
    await sitioDePerfumes(clienta, { catalogo: { presentacionesSinPrecio: "ocultar" } });

    const { productos } = elCatalogo(await publicado(clienta));

    expect(productos.map((producto) => producto.nombre)).toEqual(["Con los dos tamaños", "Con el frasco"]);
    expect(productos[0]?.presentaciones.map((presentacion) => presentacion.etiqueta)).toEqual(["decant de 5 ml"]);
  });

  it("con a consultar llega todo, la presentación sin monto con el monto nulo", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "Con los dos tamaños", presentaciones: [DECANT_5, DECANT_10_SIN_MONTO] });
    await crearProducto(clienta, { nombre: "Solo el de 10 sin precio", presentaciones: [DECANT_10_SIN_MONTO] });
    await sitioDePerfumes(clienta, { catalogo: { presentacionesSinPrecio: "aConsultar" } });

    const { productos } = elCatalogo(await publicado(clienta));

    expect(productos.map((producto) => producto.nombre)).toEqual(["Con los dos tamaños", "Solo el de 10 sin precio"]);
    expect(productos[0]?.presentaciones.map((presentacion) => presentacion.precio.monto)).toEqual([6500, null]);
    expect(productos[1]?.presentaciones.map((presentacion) => presentacion.precio.monto)).toEqual([null]);
  });

  it("la opción no viaja en el contrato y, sin elegirla, el catálogo es el de siempre", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "Sin precio", presentaciones: [DECANT_10_SIN_MONTO] });
    await sitioDePerfumes(clienta);

    const seccion = elCatalogo(await publicado(clienta));

    expect(seccion).not.toHaveProperty("presentacionesSinPrecio");
    expect(seccion.productos).toHaveLength(1);
  });

  it("el borrador, en la vista previa, también la aplica", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    await crearProducto(clienta, { nombre: "Con precio", presentaciones: [DECANT_5] });
    await crearProducto(clienta, { nombre: "Sin precio", presentaciones: [DECANT_10_SIN_MONTO] });
    const sitio = await sitioDePerfumes(clienta, { publicado: false, catalogo: { presentacionesSinPrecio: "ocultar" } });

    const { productos } = elCatalogo(await vistaPrevia(clienta, sitio, titular));

    expect(productos.map((producto) => producto.nombre)).toEqual(["Con precio"]);
  });

  it("un catálogo visible con ocultar y ningún producto con precio no se publica; con uno, sí, y el endpoint no entrega ninguno si después lo pierde", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    // Los diez cargados solo con «decant de 10 ml» y sin monto (foco 1 de la revisión).
    const productos = await conProductos(clienta, 10, { presentaciones: [DECANT_10_SIN_MONTO] });
    const sitio = await sitioDePerfumes(clienta, { publicado: false, catalogo: { presentacionesSinPrecio: "ocultar" } });
    const lugar = (await seccionesDe(sitio)).length - 1;

    await esperarRechazo(sitio, () => publicar(titular, sitio), [{ path: `secciones.${lugar}`, message: SIN_PRODUCTOS }]);

    await payload.update({ collection: "productos", id: productos[0]!.id, data: { presentaciones: [DECANT_5] }, overrideAccess: true, depth: 0 });
    const respuesta = await publicar(titular, sitio);
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    expect(elCatalogo(await publicado(clienta)).productos).toHaveLength(1);

    // El precio se saca después de publicar: los productos no pasan por el sitio, y lo que el público ve es lo que dice el endpoint.
    await payload.update({ collection: "productos", id: productos[0]!.id, data: { presentaciones: [DECANT_10_SIN_MONTO] }, overrideAccess: true, depth: 0 });
    expect(elCatalogo(await publicado(clienta)).productos).toEqual([]);
  });

  it("con a consultar, diez productos sin precio sí publican: el catálogo los muestra «a consultar»", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    await conProductos(clienta, 10, { presentaciones: [DECANT_10_SIN_MONTO] });
    const sitio = await sitioDePerfumes(clienta, { publicado: false, catalogo: { presentacionesSinPrecio: "aConsultar" } });

    const respuesta = await publicar(titular, sitio);

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    expect(elCatalogo(await publicado(clienta)).productos).toHaveLength(10);
  });
});

describe("los grupos de filtros", () => {
  async function conUnProducto(): Promise<{ clienta: Clienta; titular: UsuarioDeTest }> {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "El que deja publicar" });
    return { clienta, titular: await crearDuena(clienta) };
  }

  /** Guarda un borrador del sitio con el catálogo cambiado, tal como lo mandaría el panel. */
  async function guardarConGrupos(titular: UsuarioDeTest, sitio: Sitio, gruposDeFiltros: unknown) {
    const secciones = await seccionesDe(sitio);
    const lugar = secciones.length - 1;
    secciones[lugar] = { ...secciones[lugar], gruposDeFiltros };
    return { respuesta: await guardarBorrador(titular, sitio, { secciones }), lugar };
  }

  it("un catálogo nuevo sin grupos elegidos nace con género y familia, y llega así", async () => {
    const { clienta, titular } = await conUnProducto();
    const sitio = await sitioDePerfumes(clienta);

    expect((await sitioConGrupos(sitio)).gruposDeFiltros).toEqual(["genero", "familia"]);
    expect(elCatalogo(await publicado(clienta)).gruposDeFiltros).toEqual(["genero", "familia"]);
    expect(elCatalogo(await vistaPrevia(clienta, sitio, titular)).gruposDeFiltros).toEqual(["genero", "familia"]);
  });

  it("el orden guardado es el orden del contrato", async () => {
    const { clienta, titular } = await conUnProducto();
    const sitio = await sitioDePerfumes(clienta, { publicado: false });

    const { respuesta } = await guardarConGrupos(titular, sitio, ["momento", "casa", "familia"]);
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    const publicada = await publicar(titular, sitio);
    expect(publicada.status, await publicada.clone().text()).toBe(200);

    expect(elCatalogo(await publicado(clienta)).gruposDeFiltros).toEqual(["momento", "casa", "familia"]);
    // Cambiar el orden es cambiar lo que se ve: el mismo conjunto en otro orden llega en el otro.
    await guardarConGrupos(titular, sitio, ["familia", "casa", "momento"]);
    expect(elCatalogo(await vistaPrevia(clienta, sitio, titular)).gruposDeFiltros).toEqual(["familia", "casa", "momento"]);
  });

  it("cuatro grupos no se guardan, ni siquiera en un borrador", async () => {
    const { clienta, titular } = await conUnProducto();
    const sitio = await sitioDePerfumes(clienta, { publicado: false });
    const antes = await sitioConGrupos(sitio);

    const { respuesta, lugar } = await guardarConGrupos(titular, sitio, ["genero", "familia", "casa", "momento"]);

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([{ path: `secciones.${lugar}.gruposDeFiltros`, message: "Elegí hasta 3 opciones." }]);
    expect(await sitioConGrupos(sitio)).toEqual(antes);
  });

  it("un grupo repetido no se guarda", async () => {
    const { clienta, titular } = await conUnProducto();
    const sitio = await sitioDePerfumes(clienta, { publicado: false });
    const antes = await sitioConGrupos(sitio);

    const { respuesta, lugar } = await guardarConGrupos(titular, sitio, ["casa", "familia", "casa"]);

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([{ path: `secciones.${lugar}.gruposDeFiltros`, message: "Esa opción ya está elegida." }]);
    expect(await sitioConGrupos(sitio)).toEqual(antes);
  });

  it("un grupo que no existe no se guarda", async () => {
    const { clienta, titular } = await conUnProducto();
    const sitio = await sitioDePerfumes(clienta, { publicado: false });

    const { respuesta, lugar } = await guardarConGrupos(titular, sitio, ["genero", "color"]);

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([{ path: `secciones.${lugar}.gruposDeFiltros`, message: "Esa opción no está disponible." }]);
  });

  /** El catálogo del último borrador del sitio, como lo guarda Payload. */
  async function sitioConGrupos(sitio: Sitio): Promise<{ gruposDeFiltros: unknown; presentacionesSinPrecio: unknown }> {
    const secciones = await seccionesDe(sitio);
    const guardado = secciones[secciones.length - 1] ?? {};
    return { gruposDeFiltros: guardado["gruposDeFiltros"], presentacionesSinPrecio: guardado["presentacionesSinPrecio"] };
  }
});

describe("el mínimo de los filtros", () => {
  it("llega 9 en un molde que no lo declara y el del molde cuando lo declara", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "Uno solo" });
    await sitioDePerfumes(clienta);

    expect(elCatalogo(await publicado(clienta)).minimoParaFiltros).toBe(MINIMO_PARA_FILTROS);
    expect(MINIMO_PARA_FILTROS).toBe(9);
    await conElMoldeCambiado("perfumes", { minimoParaFiltros: 6 }, async () => {
      expect(elCatalogo(await publicado(clienta)).minimoParaFiltros).toBe(6);
    });
    expect(elCatalogo(await publicado(clienta)).minimoParaFiltros).toBe(9);
  });

  it("la vista previa y la vista al costado dicen lo mismo que lo publicado", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    await crearProducto(clienta, { nombre: "Uno solo" });
    const sitio = await sitioDePerfumes(clienta);
    const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: titular.id }, payload.secret, new Date());

    await conElMoldeCambiado("perfumes", { minimoParaFiltros: 6 }, async () => {
      expect(elCatalogo(await vistaPrevia(clienta, sitio, titular)).minimoParaFiltros).toBe(6);
      const enVivo = await contenidoDe(await pedir("POST", `/api/sitios/${clienta.slug}/vista-previa`, { cabeceras: { [CABECERA_DE_VISTA_PREVIA]: token }, json: { datos: {} } }));
      expect(elCatalogo(enVivo).minimoParaFiltros).toBe(6);
    });
  });
});

describe("los textos del catálogo", () => {
  it("el texto de la botella sin {numero} se rechaza con su mensaje y con el marcador se guarda", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "El que deja publicar" });
    const titular = await crearDuena(clienta);
    const sitio = await sitioDePerfumes(clienta, { publicado: false });
    const secciones = await seccionesDe(sitio);
    const lugar = secciones.length - 1;
    const conBotella = (botella: string): Seccion[] => secciones.map((seccion, indice) => (indice === lugar ? { ...seccion, textos: { ...(seccion["textos"] as object), botella } } : seccion));

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones: conBotella("Botella") }), [{ path: `secciones.${lugar}.textos.botella`, message: MENSAJE_DE_LA_BOTELLA }]);
    const guardada = await guardarBorrador(titular, sitio, { secciones: conBotella("Frasco {numero}") });
    expect(guardada.status, await guardada.clone().text()).toBe(200);
    const publicada = await publicar(titular, sitio);
    expect(publicada.status, await publicada.clone().text()).toBe(200);

    expect(elCatalogo(await publicado(clienta)).textos.botella).toBe("Frasco {numero}");
  });

  it("un catálogo guardado sin los tres textos nuevos nace con los de partida", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "Uno" });
    await sitioDePerfumes(clienta);

    const { textos } = elCatalogo(await publicado(clienta));

    expect(textos.paraCuando).toBe("Para cuándo");
    expect(textos.botella).toBe("Botella {numero}");
    expect(textos.prueba).toBe("El decant junto a la botella de la que sale.");
  });

  it("los topes: 24 el de para cuándo y el de la botella, 80 el de la prueba", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "Uno" });
    const titular = await crearDuena(clienta);
    const sitio = await sitioDePerfumes(clienta, { publicado: false });
    const secciones = await seccionesDe(sitio);
    const lugar = secciones.length - 1;
    const conTextos = (textos: Record<string, string>): Seccion[] => secciones.map((seccion, indice) => (indice === lugar ? { ...seccion, textos: { ...(seccion["textos"] as object), ...textos } } : seccion));

    const demasiado = await guardarBorrador(titular, sitio, { secciones: conTextos({ paraCuando: "x".repeat(25), botella: "{numero}".padEnd(25, "x"), prueba: "x".repeat(81) }) });

    expect(demasiado.status).toBe(400);
    expect((await erroresDe(demasiado)).map((error) => error.path)).toEqual([`secciones.${lugar}.textos.paraCuando`, `secciones.${lugar}.textos.botella`, `secciones.${lugar}.textos.prueba`]);
    const justo = await guardarBorrador(titular, sitio, { secciones: conTextos({ paraCuando: "x".repeat(24), botella: "{numero}".padEnd(24, "x"), prueba: "x".repeat(80) }) });
    expect(justo.status, await justo.clone().text()).toBe(200);
  });
});

describe("los textos de las fotos ilustrativas", () => {
  it("se piden en un molde con productos: vacíos no se publican", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    await crearProducto(clienta, { nombre: "Uno" });
    const sitio = await sitioDePerfumes(clienta, { publicado: false, datos: { textosDeFotos: { ilustrativa: "", ilustrativaDetalle: "" } } });

    const respuesta = await publicar(titular, sitio);

    expect(respuesta.status).toBe(400);
    expect((await erroresDe(respuesta)).map((error) => error.path)).toEqual(["textosDeFotos.ilustrativa", "textosDeFotos.ilustrativaDetalle"]);
  });

  it("no se piden en un molde sin productos: el sitio de Sabrina publica con los textos vacíos y los llevan vacíos", async () => {
    const clienta = await crearClienta();
    await crearSitio(clienta, { datos: { textosDeFotos: { ilustrativa: "", ilustrativaDetalle: "" } } });

    expect((await publicado(clienta)).ajustes.textosDeFotos).toEqual({ ilustrativa: "", ilustrativaDetalle: "" });
  });

  it("un sitio de Sabrina que nació con los textos de partida de la base los entrega vacíos: no muestra productos", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta);
    const { rows } = await payload.db.drizzle.execute(sql`SELECT textos_de_fotos_ilustrativa AS texto FROM sitios WHERE id = ${sitio.id}`);

    expect(rows[0]?.["texto"]).toBe("Imagen ilustrativa");
    expect((await publicado(clienta)).ajustes.textosDeFotos).toEqual({ ilustrativa: "", ilustrativaDetalle: "" });
  });

  it("un sitio de perfumes sin el grupo nace con los textos de partida, y llegan así", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "Uno" });
    const base = await contenidoMinimoDeMarcaPersonal(clienta);
    const [portada, proposito, , faq] = base["secciones"] as Seccion[];
    await crearSitio(clienta, { datos: { ...base, molde: "perfumes", paleta: "azahar", textosDePrecios: TEXTOS_DE_PRECIOS, secciones: [portada, proposito, faq, catalogo()] } });

    expect((await publicado(clienta)).ajustes.textosDeFotos).toEqual(TEXTOS_DE_LAS_FOTOS);
  });

  it("los topes: 24 y 120", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    await crearProducto(clienta, { nombre: "Uno" });
    const sitio = await sitioDePerfumes(clienta, { publicado: false });

    const demasiado = await guardarBorrador(titular, sitio, { textosDeFotos: { ilustrativa: "x".repeat(25), ilustrativaDetalle: "x".repeat(121) } });
    expect(demasiado.status).toBe(400);
    expect((await erroresDe(demasiado)).map((error) => error.path)).toEqual(["textosDeFotos.ilustrativa", "textosDeFotos.ilustrativaDetalle"]);
    const justo = await guardarBorrador(titular, sitio, { textosDeFotos: { ilustrativa: "x".repeat(24), ilustrativaDetalle: "x".repeat(120) } });
    expect(justo.status, await justo.clone().text()).toBe(200);
  });
});
