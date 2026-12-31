import { sql } from "@payloadcms/db-postgres";
import { ValidationError } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema, VARIANTES, type ContenidoDeSitio, type Molde, type Producto as ProductoDelContrato, type SeccionDe } from "@axs/cms-client";
import type { Clienta, Medio, Producto, Sitio } from "@/payload-types";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { contenidoMinimoDeMarcaPersonal, crearClienta, crearDuena, crearProducto, crearSitio, obtenerPayloadDeTest, subirMedio } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import type { Seccion } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { conElMoldeCambiado, conLosTiposEnElMolde } from "../soporte/moldeSinTipo";
import { estadoDe } from "../soporte/guardadoDeSitios";

/**
 * El producto extendido en el contrato (tarea 4 del sitio de decants, secciones 6.3 y 11 del diseño): las claves nuevas llegan
 * siempre, el género y la familia pueden ser nulos, la foto de prueba y la marca de la foto 1 viajan, y la regla de que un
 * producto de un molde genérico no se guarda sin género ni familia (D36, DP4). El camino es uno para los tres llamadores (lo
 * publicado, la vista previa y la vista al costado), y la foto de prueba ajena o marcada no sale por ninguno aunque se haya
 * guardado saltando los hooks (foco 5).
 */

const MENSAJE_GENERO = "Elegí el género del perfume.";
const MENSAJE_FAMILIA = "Elegí la familia olfativa del perfume.";
const TEXTOS_DE_PRECIOS = { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" };
const TEXTOS_DE_LA_FICHA = { consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" };
const CONSULTA = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?" };

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

const CON_EL_CATALOGO = { catalogo: VARIANTES.catalogo } as Molde["tipos"];

function enElMolde<T>(accion: () => Promise<T>): Promise<T> {
  return conLosTiposEnElMolde("perfumes", CON_EL_CATALOGO, accion);
}

function catalogo(): Seccion {
  return {
    blockType: "catalogo",
    variante: "grilla",
    visible: true,
    titulo: "Nuestros perfumes",
    mostrarFiltros: true,
    ...CONSULTA,
    textos: { todos: "Todos", verMas: "Ver más", sinResultados: "Nada con ese filtro.", ...TEXTOS_DE_LA_FICHA },
  };
}

/** Un sitio de perfumes (molde genérico) con un catálogo, publicado por defecto. */
async function sitioDePerfumes(clienta: Clienta, publicado = true): Promise<Sitio> {
  const base = await contenidoMinimoDeMarcaPersonal(clienta);
  const [portada, proposito, , faq] = base["secciones"] as Seccion[];
  return enElMolde(() =>
    crearSitio(clienta, {
      publicado,
      datos: { ...base, molde: "perfumes", paleta: "azahar", textosDePrecios: TEXTOS_DE_PRECIOS, secciones: [portada, proposito, faq, catalogo()] },
    }),
  );
}

function ipNueva(): string {
  contador += 1;
  return `198.19.0.${contador % 250}`;
}

async function contenidoDe(respuesta: Response): Promise<ContenidoDeSitio> {
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

function publicado(clienta: Clienta): Promise<ContenidoDeSitio> {
  return enElMolde(async () => contenidoDe(await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } })));
}

function vistaPrevia(clienta: Clienta, sitio: Sitio, persona: UsuarioDeTest): Promise<ContenidoDeSitio> {
  const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: persona.id }, payload.secret, new Date());
  return enElMolde(async () =>
    contenidoDe(await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva(), [CABECERA_DE_VISTA_PREVIA]: token } })),
  );
}

function vistaEnVivo(clienta: Clienta, sitio: Sitio, persona: UsuarioDeTest): Promise<ContenidoDeSitio> {
  const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: persona.id }, payload.secret, new Date());
  return enElMolde(async () =>
    contenidoDe(await pedir("POST", `/api/sitios/${clienta.slug}/vista-previa`, { cabeceras: { [CABECERA_DE_VISTA_PREVIA]: token }, json: { datos: {} } })),
  );
}

/** Los productos del catálogo de un contenido, por nombre. */
function productosDe(contenido: ContenidoDeSitio): ProductoDelContrato[] {
  const seccion = contenido.secciones.find((candidata): candidata is SeccionDe<"catalogo"> => candidata.tipo === "catalogo");
  return seccion?.productos ?? [];
}

function productoNombrado(contenido: ContenidoDeSitio, nombre: string): ProductoDelContrato {
  const producto = productosDe(contenido).find((candidato) => candidato.nombre === nombre);
  if (producto === undefined) throw new Error(`El contenido no trae «${nombre}»`);
  return producto;
}

/** Un cliente con un producto, su sitio de perfumes publicado (el catálogo pide uno activo) y su titular. */
async function clienteConSitioDePerfumes(): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
  const clienta = await crearClienta();
  await crearProducto(clienta, { nombre: "El que deja publicar" });
  const sitio = await sitioDePerfumes(clienta);
  return { clienta, sitio, titular: await crearDuena(clienta) };
}

/** Los mensajes de un rechazo de la API local y la ruta de cada uno. */
async function rechazo(promesa: Promise<unknown>): Promise<Array<{ message: string; path: string }>> {
  try {
    await promesa;
  } catch (error) {
    if (error instanceof ValidationError) return (error.data as { errors: Array<{ message: string; path: string }> }).errors;
    throw error;
  }
  throw new Error("Se esperaba un rechazo y el guardado pasó");
}

async function foto(clienta: Clienta): Promise<Medio> {
  return subirMedio(clienta, "El decant junto a la botella");
}

/** Los datos de un producto sin género ni familia, creado como lo haría una persona con la API local y el acceso del sistema. */
async function crearSinGenero(clienta: Clienta, cambios: Partial<Producto> = {}): Promise<Producto> {
  return payload.create({
    collection: "productos",
    data: {
      nombre: `Sin género ${(contador += 1)}`,
      casa: "Casa de prueba",
      presentaciones: [{ etiqueta: "Decant 10 ml", precio: { monto: 9500, desde: false } }],
      activo: true,
      imagen: (await foto(clienta)).id,
      clienta: clienta.id,
      ...cambios,
    },
    depth: 0,
    overrideAccess: true,
  });
}

describe("el género y la familia según el molde del sitio del cliente", () => {
  it("un producto de un cliente con sitio genérico no se guarda sin género", async () => {
    const { clienta } = await clienteConSitioDePerfumes();

    const errores = await rechazo(crearSinGenero(clienta, { familia: "floral" }));

    expect(errores).toEqual([{ message: MENSAJE_GENERO, path: "genero" }]);
  });

  it("ni sin familia", async () => {
    const { clienta } = await clienteConSitioDePerfumes();

    const errores = await rechazo(crearSinGenero(clienta, { genero: "unisex" }));

    expect(errores).toEqual([{ message: MENSAJE_FAMILIA, path: "familia" }]);
  });

  it("sin ninguno de los dos, los dos mensajes", async () => {
    const { clienta } = await clienteConSitioDePerfumes();

    const errores = await rechazo(crearSinGenero(clienta));

    expect(errores).toEqual(expect.arrayContaining([{ message: MENSAJE_GENERO, path: "genero" }, { message: MENSAJE_FAMILIA, path: "familia" }]));
    expect(errores).toHaveLength(2);
  });

  it("un cliente con el sitio en borrador también los pide: el molde es el del sitio, publicado o no", async () => {
    const clienta = await crearClienta();
    await sitioDePerfumes(clienta, false);

    expect(await rechazo(crearSinGenero(clienta))).toHaveLength(2);
  });

  it("uno de un cliente cuyo molde los declara opcionales, sí, y se lee con nulos", async () => {
    const { clienta } = await clienteConSitioDePerfumes();

    const producto = await conElMoldeCambiado("perfumes", { generoYFamiliaOpcionales: true }, () => crearSinGenero(clienta));

    expect(producto.genero ?? null).toBeNull();
    expect(producto.familia ?? null).toBeNull();
    const guardado = await payload.findByID({ collection: "productos", id: producto.id, depth: 0, overrideAccess: true });
    expect(guardado.genero ?? null).toBeNull();
    expect(guardado.familia ?? null).toBeNull();
  });

  it("uno de un cliente sin sitio, no", async () => {
    const clienta = await crearClienta();

    const errores = await rechazo(crearSinGenero(clienta));

    expect(errores.map((error) => error.message).sort()).toEqual([MENSAJE_FAMILIA, MENSAJE_GENERO].sort());
  });

  it("un cambio cualquiera de un producto que quedó sin género en un molde que ya no lo permite se rechaza: se juzga el resultado", async () => {
    const { clienta } = await clienteConSitioDePerfumes();
    const producto = await conElMoldeCambiado("perfumes", { generoYFamiliaOpcionales: true }, () => crearSinGenero(clienta));

    const errores = await rechazo(payload.update({ collection: "productos", id: producto.id, data: { descripcion: "Un cambio cualquiera" }, overrideAccess: true }));

    expect(errores.map((error) => error.path).sort()).toEqual(["familia", "genero"]);
    // Y con el género y la familia puestos, pasa.
    const arreglado = await payload.update({ collection: "productos", id: producto.id, data: { genero: "femenino", familia: "floral" }, overrideAccess: true });
    expect([arreglado.genero, arreglado.familia]).toEqual(["femenino", "floral"]);
  });

  it("sacarle el género a uno que lo tenía, en un molde que lo pide, se rechaza", async () => {
    const { clienta } = await clienteConSitioDePerfumes();
    const producto = await crearProducto(clienta);

    const errores = await rechazo(payload.update({ collection: "productos", id: producto.id, data: { genero: null }, overrideAccess: true }));

    expect(errores).toEqual([{ message: MENSAJE_GENERO, path: "genero" }]);
    expect((await payload.findByID({ collection: "productos", id: producto.id, depth: 0, overrideAccess: true })).genero).toBe("unisex");
  });
});

describe("el producto en el contrato", () => {
  it("trae las claves nuevas aunque el producto no tenga datos", async () => {
    const { clienta } = await clienteConSitioDePerfumes();
    const solo = await crearProducto(clienta, { nombre: "Sin datos de decants" });

    const producto = productoNombrado(await publicado(clienta), solo.nombre);

    expect(producto.notasSimples).toEqual([]);
    expect(producto.paraCuando).toEqual({ momentos: [], estaciones: [], frase: null });
    expect(producto.numeroDeBotella).toBeNull();
    expect(producto.imagenIlustrativa).toBe(false);
    expect(producto.imagenDePrueba).toBeNull();
    expect(producto.imagenDelDecant).toBeNull();
    expect(producto.imagenDelDecantIlustrativa).toBe(false);
    expect(producto.genero).toEqual({ clave: "unisex", etiqueta: "Unisex" });
    expect(producto.familia).toEqual({ clave: "floral", etiqueta: "Floral" });
  });

  it("lo que cargó el cliente llega: notas simples, número de botella y la frase", async () => {
    const { clienta } = await clienteConSitioDePerfumes();
    const cargado = await crearProducto(clienta, {
      nombre: "Con datos de decants",
      notasSimples: [{ nota: "ciruela" }, { nota: "cacao" }],
      numeroDeBotella: "b 07",
      paraCuando: { frase: "Noche · salir" },
    });

    const producto = productoNombrado(await publicado(clienta), cargado.nombre);

    expect(producto.notasSimples).toEqual(["ciruela", "cacao"]);
    expect(producto.numeroDeBotella).toBe("B07");
    expect(producto.paraCuando.frase).toBe("Noche · salir");
  });

  it("los momentos y estaciones llegan con su etiqueta y en el orden del vocabulario, no en el de carga", async () => {
    const { clienta } = await clienteConSitioDePerfumes();
    const cargado = await crearProducto(clienta, {
      nombre: "Para cuándo desordenado",
      paraCuando: { momentos: ["noche", "dia"], estaciones: ["invierno", "primavera", "otono"] },
    });

    const producto = productoNombrado(await publicado(clienta), cargado.nombre);

    expect(producto.paraCuando.momentos).toEqual([
      { clave: "dia", etiqueta: "Día" },
      { clave: "noche", etiqueta: "Noche" },
    ]);
    expect(producto.paraCuando.estaciones).toEqual([
      { clave: "primavera", etiqueta: "Primavera" },
      { clave: "otono", etiqueta: "Otoño" },
      { clave: "invierno", etiqueta: "Invierno" },
    ]);
  });

  it("un producto sin género ni familia llega con los dos nulos, en lo publicado, la vista previa y la vista al costado", async () => {
    const { clienta, sitio, titular } = await clienteConSitioDePerfumes();
    const sin = await conElMoldeCambiado("perfumes", { generoYFamiliaOpcionales: true }, () => crearSinGenero(clienta));

    for (const contenido of [await publicado(clienta), await vistaPrevia(clienta, sitio, titular), await vistaEnVivo(clienta, sitio, titular)]) {
      const producto = productoNombrado(contenido, sin.nombre);
      expect([producto.genero, producto.familia]).toEqual([null, null]);
    }
  });

  it("imagenIlustrativa llega verdadero con la foto 1 marcada, falso con una real y falso con silueta", async () => {
    const { clienta, sitio, titular } = await clienteConSitioDePerfumes();
    const marcada = await subirMedio(clienta, "Frasco generado", { esIlustrativa: true });
    const ilustrativo = await crearProducto(clienta, { nombre: "Con foto ilustrativa", imagen: marcada.id });
    const real = await crearProducto(clienta, { nombre: "Con foto real" });
    // La silueta solo existe en la vista previa: un producto de ejemplo sin foto.
    const silueta = await crearProducto(clienta, { nombre: "Con silueta", imagen: null, deEjemplo: true });

    const enPublicado = await publicado(clienta);
    expect(productoNombrado(enPublicado, ilustrativo.nombre).imagenIlustrativa).toBe(true);
    expect(productoNombrado(enPublicado, real.nombre).imagenIlustrativa).toBe(false);
    for (const contenido of [await vistaPrevia(clienta, sitio, titular), await vistaEnVivo(clienta, sitio, titular)]) {
      expect(productoNombrado(contenido, ilustrativo.nombre).imagenIlustrativa).toBe(true);
      expect(productoNombrado(contenido, real.nombre).imagenIlustrativa).toBe(false);
      const conSilueta = productoNombrado(contenido, silueta.nombre);
      expect([conSilueta.imagen, conSilueta.imagenIlustrativa]).toEqual([null, false]);
    }
  });
});

describe("la foto de prueba en el contrato", () => {
  it("una foto de prueba real llega, con su dirección y su texto, en los tres caminos", async () => {
    const { clienta, sitio, titular } = await clienteConSitioDePerfumes();
    const prueba = await foto(clienta);
    const conPrueba = await crearProducto(clienta, { nombre: "Con prueba", imagenDePrueba: prueba.id, numeroDeBotella: "B07" });

    for (const contenido of [await publicado(clienta), await vistaPrevia(clienta, sitio, titular), await vistaEnVivo(clienta, sitio, titular)]) {
      const producto = productoNombrado(contenido, conPrueba.nombre);
      expect(producto.imagenDePrueba).toEqual(expect.objectContaining({ textoAlternativo: "El decant junto a la botella" }));
      expect(producto.imagenDePrueba?.url).toBe(prueba.url);
      expect(producto.imagenDePrueba?.url).not.toBe("");
    }
  });

  it("una foto de prueba marcada no sale aunque se haya guardado saltando el hook", async () => {
    const { clienta, sitio, titular } = await clienteConSitioDePerfumes();
    const prueba = await foto(clienta);
    const producto = await crearProducto(clienta, { nombre: "Prueba marcada después", imagenDePrueba: prueba.id });
    // Una marca puesta por SQL, sin pasar por el hook que impide marcar una foto que es la prueba de un producto.
    await payload.db.drizzle.execute(sql`UPDATE medios SET es_ilustrativa = true WHERE id = ${prueba.id}`);

    for (const contenido of [await publicado(clienta), await vistaPrevia(clienta, sitio, titular), await vistaEnVivo(clienta, sitio, titular)]) {
      expect(productoNombrado(contenido, producto.nombre).imagenDePrueba).toBeNull();
    }
  });

  it("una de otro cliente tampoco, aunque se haya guardado saltando el hook", async () => {
    const { clienta, sitio, titular } = await clienteConSitioDePerfumes();
    const ajena = await foto(await crearClienta());
    const producto = await crearProducto(clienta, { nombre: "Prueba ajena" });
    await payload.db.drizzle.execute(sql`UPDATE productos SET imagen_de_prueba_id = ${ajena.id} WHERE id = ${producto.id}`);

    for (const contenido of [await publicado(clienta), await vistaPrevia(clienta, sitio, titular), await vistaEnVivo(clienta, sitio, titular)]) {
      expect(productoNombrado(contenido, producto.nombre).imagenDePrueba).toBeNull();
    }
  });

  it("la foto 1 de un producto marcada no impide la foto de prueba real del mismo producto", async () => {
    const { clienta } = await clienteConSitioDePerfumes();
    const marcada = await subirMedio(clienta, "Frasco generado", { esIlustrativa: true });
    const prueba = await foto(clienta);
    const mixto = await crearProducto(clienta, { nombre: "Ilustrativa y prueba real", imagen: marcada.id, imagenDePrueba: prueba.id });

    const producto = productoNombrado(await publicado(clienta), mixto.nombre);

    expect(producto.imagenIlustrativa).toBe(true);
    expect(producto.imagenDePrueba?.url).toBe(prueba.url);
  });
});

describe("la foto del decant en el contrato", () => {
  it("la foto del decant se guarda y llega al contrato con su marca de ilustrativa, en lo publicado, la vista previa y la vista al costado", async () => {
    const { clienta, sitio, titular } = await clienteConSitioDePerfumes();
    const real = await foto(clienta);
    const generada = await subirMedio(clienta, "Decant generado", { esIlustrativa: true });
    const conReal = await crearProducto(clienta, { nombre: "Con decant real", imagenDelDecant: real.id });
    const conGenerada = await crearProducto(clienta, { nombre: "Con decant generado", imagenDelDecant: generada.id });

    for (const contenido of [await publicado(clienta), await vistaPrevia(clienta, sitio, titular), await vistaEnVivo(clienta, sitio, titular)]) {
      const delReal = productoNombrado(contenido, conReal.nombre);
      expect(delReal.imagenDelDecant).toEqual(expect.objectContaining({ url: real.url, textoAlternativo: "El decant junto a la botella" }));
      expect(delReal.imagenDelDecant?.url).not.toBe("");
      expect(delReal.imagenDelDecantIlustrativa).toBe(false);
      const delGenerado = productoNombrado(contenido, conGenerada.nombre);
      // Una foto de producto: la marca de ilustrativa no la saca del contrato (a diferencia de la foto de prueba).
      expect(delGenerado.imagenDelDecant?.url).toBe(generada.url);
      expect(delGenerado.imagenDelDecantIlustrativa).toBe(true);
    }
  });

  it("un producto sin foto del decant llega con imagenDelDecant nula y sin silueta, también en la vista previa", async () => {
    const { clienta, sitio, titular } = await clienteConSitioDePerfumes();
    const solo = await crearProducto(clienta, { nombre: "Sin foto del decant" });
    // La silueta solo existe en la vista previa, para la foto 1: la del decant nunca la tiene.
    const sinFotos = await crearProducto(clienta, { nombre: "Sin ninguna foto", imagen: null, deEjemplo: true });

    for (const contenido of [await publicado(clienta), await vistaPrevia(clienta, sitio, titular), await vistaEnVivo(clienta, sitio, titular)]) {
      expect([productoNombrado(contenido, solo.nombre).imagenDelDecant, productoNombrado(contenido, solo.nombre).imagenDelDecantIlustrativa]).toEqual([null, false]);
    }
    for (const contenido of [await vistaPrevia(clienta, sitio, titular), await vistaEnVivo(clienta, sitio, titular)]) {
      const conSilueta = productoNombrado(contenido, sinFotos.nombre);
      expect([conSilueta.imagen, conSilueta.imagenDelDecant, conSilueta.imagenDelDecantIlustrativa]).toEqual([null, null, false]);
    }
  });

  it("la de otro cliente no sale, aunque se haya guardado saltando el hook, y la marca de la foto 1 no se confunde con la suya", async () => {
    const { clienta, sitio, titular } = await clienteConSitioDePerfumes();
    const ajena = await subirMedio(await crearClienta(), "Decant ajeno", { esIlustrativa: true });
    const marcada = await subirMedio(clienta, "Frasco generado", { esIlustrativa: true });
    const producto = await crearProducto(clienta, { nombre: "Decant ajeno", imagen: marcada.id });
    await payload.db.drizzle.execute(sql`UPDATE productos SET imagen_del_decant_id = ${ajena.id} WHERE id = ${producto.id}`);

    for (const contenido of [await publicado(clienta), await vistaPrevia(clienta, sitio, titular), await vistaEnVivo(clienta, sitio, titular)]) {
      const armado = productoNombrado(contenido, producto.nombre);
      expect([armado.imagenDelDecant, armado.imagenDelDecantIlustrativa]).toEqual([null, false]);
      expect(armado.imagenIlustrativa).toBe(true);
    }
  });

  it("la foto del decant y la de prueba conviven, cada una con lo suyo", async () => {
    const { clienta } = await clienteConSitioDePerfumes();
    const generada = await subirMedio(clienta, "Decant generado", { esIlustrativa: true });
    const prueba = await foto(clienta);
    const mixto = await crearProducto(clienta, { nombre: "Decant ilustrativo y prueba real", imagenDelDecant: generada.id, imagenDePrueba: prueba.id });

    const producto = productoNombrado(await publicado(clienta), mixto.nombre);

    expect(producto.imagenDelDecant?.url).toBe(generada.url);
    expect(producto.imagenDelDecantIlustrativa).toBe(true);
    expect(producto.imagenDePrueba?.url).toBe(prueba.url);
  });
});

describe("el molde de un sitio no deja pasar productos sin género ni familia a un molde que los pide", () => {
  /** Los datos que arman el sitio de un cliente en marca personal (el contenido mínimo: portada, propósito, marcas y preguntas). */
  async function sitioDeMarcaPersonal(clienta: Clienta): Promise<Sitio> {
    return crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });
  }

  /** El cambio de molde de Axs: pasa el sitio a perfumería, con su paleta (la de marca personal no es de ese molde). */
  function pasarAPerfumes(sitio: Sitio) {
    return payload.update({ collection: "sitios", id: sitio.id, data: { molde: "perfumes", paleta: "azahar" }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  }

  it("un cliente con un producto sin género no pasa a un molde que lo pide, y el sitio queda como estaba", async () => {
    const clienta = await crearClienta();
    const sitio = await sitioDeMarcaPersonal(clienta);
    await conElMoldeCambiado("marcaPersonal", { generoYFamiliaOpcionales: true }, () => crearSinGenero(clienta));
    const antes = await estadoDe(sitio);

    const errores = await rechazo(pasarAPerfumes(sitio));

    expect(errores).toEqual([
      {
        message: "Este molde pide el género y la familia de cada perfume, y 1 producto del cliente no tiene el género o la familia. Elegí los dos en cada uno antes de cambiar el molde.",
        path: "molde",
      },
    ]);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("dice cuántos productos faltan, sin contar los completos ni los de otro cliente, y también si falta solo la familia", async () => {
    const clienta = await crearClienta();
    const sitio = await sitioDeMarcaPersonal(clienta);
    await crearProducto(clienta);
    await conElMoldeCambiado("marcaPersonal", { generoYFamiliaOpcionales: true }, async () => {
      await crearSinGenero(clienta);
      await crearSinGenero(clienta, { genero: "unisex" });
    });
    // El de otro cliente, también sin género, no cuenta: el otro cliente tiene su propio sitio.
    const otra = await crearClienta();
    await sitioDeMarcaPersonal(otra);
    await conElMoldeCambiado("marcaPersonal", { generoYFamiliaOpcionales: true }, () => crearSinGenero(otra));

    const errores = await rechazo(pasarAPerfumes(sitio));

    expect(errores[0]?.message).toContain("2 productos del cliente no tienen el género o la familia");
  });

  it("con un molde que sí lo permite pasa, aunque falte el género", async () => {
    const clienta = await crearClienta();
    const sitio = await sitioDeMarcaPersonal(clienta);
    await conElMoldeCambiado("marcaPersonal", { generoYFamiliaOpcionales: true }, () => crearSinGenero(clienta));

    const cambiado = await conElMoldeCambiado("perfumes", { generoYFamiliaOpcionales: true }, () => pasarAPerfumes(sitio));

    expect(cambiado.molde).toBe("perfumes");
  });

  it("con todos los productos completos pasa a un molde que los pide", async () => {
    const clienta = await crearClienta();
    const sitio = await sitioDeMarcaPersonal(clienta);
    await crearProducto(clienta);

    expect((await pasarAPerfumes(sitio)).molde).toBe("perfumes");
  });

  it("crear el sitio de un cliente con un producto sin género, en un molde que los pide, se rechaza; en uno que los permite, no", async () => {
    const clienta = await crearClienta();
    // Un cliente sin sitio no puede guardar un producto sin género: se arma en la base, como el de un sitio que ya no existe.
    const producto = await crearProducto(clienta);
    await payload.db.drizzle.execute(sql`UPDATE productos SET genero = NULL WHERE id = ${producto.id}`);

    const errores = await rechazo(sitioDeMarcaPersonal(clienta));
    expect(errores.map((error) => error.path)).toEqual(["molde"]);

    const sitio = await conElMoldeCambiado("marcaPersonal", { generoYFamiliaOpcionales: true }, () => sitioDeMarcaPersonal(clienta));
    expect(sitio.molde).toBe("marcaPersonal");
  });

  it("guardar el sitio sin cambiar el molde no cuenta los productos: el cliente sigue editando lo suyo", async () => {
    const clienta = await crearClienta();
    const sitio = await sitioDeMarcaPersonal(clienta);
    await conElMoldeCambiado("marcaPersonal", { generoYFamiliaOpcionales: true }, () => crearSinGenero(clienta));

    const guardado = await payload.update({ collection: "sitios", id: sitio.id, data: { molde: "marcaPersonal", nombre: "El mismo molde" }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(guardado.molde).toBe("marcaPersonal");
  });
});

describe("el producto de un comercio en el contrato (molde de comercios, tarea 2)", () => {
  /** Pasa el sitio a otro molde como lo hace Axs: publicando, con la paleta del molde. */
  function cambiarElMolde(sitio: Sitio, molde: "perfumes" | "comercios") {
    return payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { molde, paleta: molde === "perfumes" ? "azahar" : "lapacho", _status: "published" } as never,
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
  }

  /** Un cliente con un producto con todos los datos de perfume, en un sitio de perfumes publicado que después pasa a comercios. */
  async function comercioQueFuePerfumeria(): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest; producto: Producto }> {
    const { clienta, sitio, titular } = await clienteConSitioDePerfumes();
    const producto = await crearProducto(clienta, {
      nombre: "Con todos los datos",
      notasSimples: [{ nota: "ciruela" }],
      notas: { salida: "Bergamota", corazon: "Jazmín", fondo: "Ámbar" },
      paraCuando: { momentos: ["noche"], estaciones: ["invierno"], frase: "Noche · salir" },
      numeroDeBotella: "B07",
      imagenDePrueba: (await foto(clienta)).id,
      imagenDelDecant: (await subirMedio(clienta, "Decant generado", { esIlustrativa: true })).id,
    });
    await cambiarElMolde(sitio, "comercios");
    return { clienta, sitio, titular, producto };
  }

  it("en comercios el contrato no manda datos de perfume, en lo publicado, la vista previa y la vista al costado", async () => {
    const { clienta, sitio, titular, producto } = await comercioQueFuePerfumeria();

    for (const contenido of [await publicado(clienta), await vistaPrevia(clienta, sitio, titular), await vistaEnVivo(clienta, sitio, titular)]) {
      const enElContrato = productoNombrado(contenido, producto.nombre);
      expect([enElContrato.genero, enElContrato.familia]).toEqual([null, null]);
      expect(enElContrato.notasSimples).toEqual([]);
      expect(enElContrato.notas).toEqual({ salida: null, corazon: null, fondo: null });
      expect(enElContrato.paraCuando).toEqual({ momentos: [], estaciones: [], frase: null });
      expect(enElContrato.numeroDeBotella).toBeNull();
      expect(enElContrato.imagenDePrueba).toBeNull();
      expect(enElContrato.imagenDelDecant).toBeNull();
      expect(enElContrato.imagenDelDecantIlustrativa).toBe(false);
      // Lo demás llega como siempre.
      expect(enElContrato.casa).toBe("Casa de prueba");
      expect(enElContrato.presentaciones).toHaveLength(1);
    }
  });

  it("al volver a perfumes los datos reaparecen en el contrato", async () => {
    const { clienta, sitio, producto } = await comercioQueFuePerfumeria();

    await cambiarElMolde(sitio, "perfumes");

    const enElContrato = productoNombrado(await publicado(clienta), producto.nombre);
    expect(enElContrato.genero).toEqual({ clave: "unisex", etiqueta: "Unisex" });
    expect(enElContrato.notasSimples).toEqual(["ciruela"]);
    expect(enElContrato.notas).toEqual({ salida: "Bergamota", corazon: "Jazmín", fondo: "Ámbar" });
    expect(enElContrato.paraCuando.frase).toBe("Noche · salir");
    expect(enElContrato.imagenDePrueba).not.toBeNull();
    expect(enElContrato.imagenDelDecant).not.toBeNull();
    expect(enElContrato.imagenDelDecantIlustrativa).toBe(true);
  });

  it("en comercios manda la categoría, sin espacios a los lados, y nula si no hay; la marca vacía llega vacía", async () => {
    const { clienta } = await comercioQueFuePerfumeria();
    const sinGenero = { genero: null, familia: null } as const;
    const remera = await crearProducto(clienta, { ...sinGenero, nombre: "Remera", categoria: "  Remeras  ", casa: "" });
    const sinCategoria = await crearProducto(clienta, { ...sinGenero, nombre: "Sin categoría", categoria: null });
    const enBlanco = await crearProducto(clienta, { ...sinGenero, nombre: "En blanco", categoria: "   " });

    const contenido = await publicado(clienta);

    expect(productoNombrado(contenido, remera.nombre).categoria).toBe("Remeras");
    expect(productoNombrado(contenido, remera.nombre).casa).toBe("");
    expect(productoNombrado(contenido, sinCategoria.nombre).categoria).toBeNull();
    expect(productoNombrado(contenido, enBlanco.nombre).categoria).toBeNull();
  });

  it("en perfumes la categoría llega nula", async () => {
    const { clienta } = await clienteConSitioDePerfumes();
    const conCategoria = await crearProducto(clienta, { nombre: "Con categoría", categoria: "Remeras" });

    expect(productoNombrado(await publicado(clienta), conCategoria.nombre).categoria).toBeNull();
  });

  it("un producto de comercios sin nombre que deje ancla se ancla como producto; en perfumes, como perfume", async () => {
    const { clienta, sitio } = await comercioQueFuePerfumeria();
    const sinGenero = { genero: null, familia: null } as const;
    const primero = await crearProducto(clienta, { ...sinGenero, nombre: "***", casa: "" });
    const segundo = await crearProducto(clienta, { ...sinGenero, nombre: "¿?", casa: null });

    const enComercios = await publicado(clienta);
    expect(productosDe(enComercios).filter((producto) => [primero.id, segundo.id].includes(producto.id)).map((producto) => producto.ancla)).toEqual([
      "producto",
      `producto-${segundo.id}`,
    ]);

    // En perfumes los dos piden la casa y el género (en comercios no se cargan): se arman en la base, y su ancla es la de siempre.
    for (const producto of [primero, segundo]) {
      await payload.db.drizzle.execute(sql`UPDATE productos SET casa = '***', genero = 'unisex', familia = 'floral' WHERE id = ${producto.id}`);
    }
    await cambiarElMolde(sitio, "perfumes");
    expect(productosDe(await publicado(clienta)).filter((producto) => [primero.id, segundo.id].includes(producto.id)).map((producto) => producto.ancla)).toEqual([
      "perfume",
      `perfume-${segundo.id}`,
    ]);
  });
});
