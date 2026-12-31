import { sql } from "@payloadcms/db-postgres";
import { ValidationError } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { moldeDelSitioDelEspacio } from "@/panel/filtroDelEspacio";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  contenidoMinimoDeDecants,
  contenidoMinimoDeMarcaPersonal,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearProducto,
  crearSitio,
  obtenerPayloadDeTest,
  peticionDe,
  subirMedio,
  type UsuarioDeTest,
} from "../soporte/fabricas";
import { erroresDe, estadoDe } from "../soporte/guardadoDeSitios";
import { elegirEspacioDe, pedir } from "../soporte/http";
import { conElMoldeCambiado } from "../soporte/moldeSinTipo";

/**
 * El producto de un comercio en el CMS (tarea 2 del molde de comercios, diseño 5.2): en un sitio de comercios los datos de perfume no se
 * cargan. Un pedido que trae uno no vacío y distinto de lo guardado se rechaza con un mensaje en ese campo, nunca se descarta en
 * silencio; los vacíos que manda el panel por los campos ocultos no cuentan, y lo guardado cuando el sitio era de perfumes se conserva y
 * se puede volver a mandar igual. El molde sale del sitio del cliente, leído de la base, en cada guardado y para todos: el panel lo sabe
 * por el campo virtual `moldeDelCliente`, que ninguna regla lee. Y la otra mitad: un sitio no pasa a un molde que pide la marca o el
 * nombre de cada opción si su cliente tiene un producto sin ellos.
 */

const MENSAJE_DEL_DATO = "Este dato no se usa en el molde de este sitio. Dejalo vacío.";

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

type MoldeDelTest = "perfumes" | "comercios" | "decants";

const PALETA: Record<MoldeDelTest, string> = { perfumes: "azahar", comercios: "lapacho", decants: "decantsBotella" };

/** Lo que un producto de comercios no tiene: ni género ni familia (son datos de perfume). */
const SIN_GENERO = { genero: null, familia: null } as const;

/** Un sitio del cliente en ese molde, con las secciones del contenido mínimo. Publicado por defecto: el molde se cambia al publicar. */
async function sitioDe(clienta: Clienta, molde: MoldeDelTest, publicado = true): Promise<Sitio> {
  const datos = molde === "decants" ? await contenidoMinimoDeDecants(clienta) : { ...(await contenidoMinimoDeMarcaPersonal(clienta)), molde, paleta: PALETA[molde] };
  return crearSitio(clienta, { publicado, datos });
}

/** Un cliente con su sitio publicado en ese molde. */
async function clienteDe(molde: MoldeDelTest): Promise<{ clienta: Clienta; sitio: Sitio }> {
  const clienta = await crearClienta();
  return { clienta, sitio: await sitioDe(clienta, molde) };
}

/** El cambio de molde de Axs, publicando (solo Axs cambia el molde, y solo al publicar), con su paleta y, para decants, sus secciones. */
async function cambiarElMolde(sitio: Sitio, molde: MoldeDelTest, clienta: Clienta) {
  const secciones = molde === "decants" ? (await contenidoMinimoDeDecants(clienta))["secciones"] : undefined;
  return payload.update({
    collection: "sitios",
    id: sitio.id,
    data: { molde, paleta: PALETA[molde], _status: "published", ...(secciones ? { secciones } : {}) } as never,
    depth: 0,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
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

async function leido(producto: Pick<Producto, "id">): Promise<Producto> {
  return payload.findByID({ collection: "productos", id: producto.id, depth: 0, overrideAccess: true });
}

/** Cuántos productos tiene el cliente en la base. */
async function cuantosTiene(clienta: Clienta): Promise<number> {
  return (await payload.count({ collection: "productos", where: { clienta: { equals: clienta.id } }, overrideAccess: true })).totalDocs;
}

/**
 * Lo que manda el panel por los campos de perfume de un producto nuevo cuando los muestra vacíos (Axs en su espacio, sin molde): listas
 * vacías, grupos con textos vacíos y selecciones nulas.
 */
function vaciosDelPanel(): Partial<Producto> {
  return {
    notasSimples: [],
    notas: { salida: "", corazon: "", fondo: "" },
    paraCuando: { momentos: [], estaciones: [], frase: "" },
    imagenDelDecant: null,
    imagenDePrueba: null,
    numeroDeBotella: "",
    genero: null,
    familia: null,
  };
}

/** Un producto de un cliente de perfumes con todos los datos de perfume cargados, las dos fotos incluidas. */
async function productoConDatosDePerfume(clienta: Clienta): Promise<Producto> {
  return crearProducto(clienta, {
    notasSimples: [{ nota: "ciruela" }, { nota: "cacao" }],
    notas: { salida: "Bergamota", corazon: "Jazmín", fondo: "Ámbar" },
    paraCuando: { momentos: ["noche"], estaciones: ["invierno"], frase: "Noche · salir" },
    imagenDelDecant: (await subirMedio(clienta, "El decant solo")).id,
    imagenDePrueba: (await subirMedio(clienta, "El decant junto a la botella")).id,
    genero: "masculino",
    familia: "amaderada",
  });
}

/** El pedido completo del panel para ese producto, tal como lo lee (sin lo que Payload no deja escribir), con algunos cambios. */
async function pedidoCompleto(producto: Pick<Producto, "id">, cambios: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
  const { id: _id, createdAt: _creado, updatedAt: _cambiado, ...resto } = (await leido(producto)) as unknown as Record<string, unknown>;
  return { ...resto, ...cambios };
}

function conPrecio(producto: Producto, monto: number): Producto["presentaciones"] {
  return producto.presentaciones.map((fila) => ({ ...fila, precio: { ...fila.precio, monto } }));
}

describe("los datos de perfume en un producto de comercios", () => {
  it("en comercios un producto con notas nuevas se rechaza con «Este dato no se usa en el molde de este sitio. Dejalo vacío.» en notas", async () => {
    const { clienta } = await clienteDe("comercios");

    expect(await rechazo(crearProducto(clienta, { ...SIN_GENERO, notas: { salida: "Bergamota" } }))).toEqual([{ message: MENSAJE_DEL_DATO, path: "notas" }]);
    // Nada se descarta en silencio: no se creó.
    expect(await cuantosTiene(clienta)).toBe(0);
  });

  it("lo mismo con el género", async () => {
    const { clienta } = await clienteDe("comercios");

    expect(await rechazo(crearProducto(clienta, { genero: "unisex", familia: null }))).toEqual([{ message: MENSAJE_DEL_DATO, path: "genero" }]);
  });

  it("lo mismo con los momentos de «para cuándo»", async () => {
    const { clienta } = await clienteDe("comercios");

    expect(await rechazo(crearProducto(clienta, { ...SIN_GENERO, paraCuando: { momentos: ["dia"] } }))).toEqual([{ message: MENSAJE_DEL_DATO, path: "paraCuando" }]);
  });

  it("lo mismo con la foto de prueba, también al sumársela a uno guardado, que queda como estaba", async () => {
    const { clienta } = await clienteDe("comercios");
    const foto = await subirMedio(clienta, "Una foto de prueba");

    expect(await rechazo(crearProducto(clienta, { ...SIN_GENERO, imagenDePrueba: foto.id }))).toEqual([{ message: MENSAJE_DEL_DATO, path: "imagenDePrueba" }]);
    const producto = await crearProducto(clienta, SIN_GENERO);
    expect(await rechazo(payload.update({ collection: "productos", id: producto.id, data: { imagenDePrueba: foto.id }, overrideAccess: true }))).toEqual([
      { message: MENSAJE_DEL_DATO, path: "imagenDePrueba" },
    ]);
    expect((await leido(producto)).imagenDePrueba ?? null).toBeNull();
  });

  it("varios datos a la vez dicen cada uno el suyo", async () => {
    const { clienta } = await clienteDe("comercios");

    expect(await rechazo(crearProducto(clienta, { genero: "unisex", familia: "floral", notasSimples: [{ nota: "cacao" }] }))).toEqual([
      { message: MENSAJE_DEL_DATO, path: "notasSimples" },
      { message: MENSAJE_DEL_DATO, path: "genero" },
      { message: MENSAJE_DEL_DATO, path: "familia" },
    ]);
  });

  it("los vacíos que manda el panel por los campos ocultos no cuentan", async () => {
    const { clienta } = await clienteDe("comercios");

    const producto = await crearProducto(clienta, { ...vaciosDelPanel(), casa: "" });

    const guardado = await leido(producto);
    expect(guardado.notasSimples ?? []).toEqual([]);
    expect(guardado.genero ?? null).toBeNull();
  });

  it("en perfumes los datos de perfume se guardan como siempre", async () => {
    const { clienta } = await clienteDe("perfumes");

    const producto = await productoConDatosDePerfume(clienta);

    expect((await leido(producto)).notas?.salida).toBe("Bergamota");
  });
});

describe("un producto que vino de perfumes, en un sitio de comercios", () => {
  /** Un cliente de perfumes con un producto con todos sus datos, y su sitio pasado a comercios. */
  async function dePerfumesAComercios(): Promise<{ clienta: Clienta; sitio: Sitio; producto: Producto; titular: UsuarioDeTest }> {
    const { clienta, sitio } = await clienteDe("perfumes");
    const producto = await productoConDatosDePerfume(clienta);
    const cambiado = await cambiarElMolde(sitio, "comercios", clienta);
    expect(cambiado.molde).toBe("comercios");
    return { clienta, sitio, producto: await leido(producto), titular: await crearDuena(clienta) };
  }

  it("un producto que vino de perfumes se edita en comercios sin perder sus datos", async () => {
    const { producto, titular } = await dePerfumesAComercios();

    // El panel manda otra vez las notas, el género y las fotos guardadas: son iguales a lo guardado y no cuentan.
    const respuesta = await pedir("PATCH", `/api/productos/${producto.id}`, { como: titular, json: await pedidoCompleto(producto, { presentaciones: conPrecio(producto, 61000) }) });
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);

    const guardado = await leido(producto);
    expect(guardado.presentaciones[0]?.precio?.monto).toBe(61000);
    expect(guardado.notas).toMatchObject({ salida: "Bergamota", corazon: "Jazmín", fondo: "Ámbar" });
    expect(guardado.notasSimples?.map((fila) => fila.nota)).toEqual(["ciruela", "cacao"]);
    expect(guardado.paraCuando?.momentos).toEqual(["noche"]);
    expect(guardado.genero).toBe("masculino");
    expect(guardado.imagenDePrueba).toBe(producto.imagenDePrueba);
    expect(guardado.imagenDelDecant).toBe(producto.imagenDelDecant);
  });

  it("cambiar solo el precio no pide nada", async () => {
    const { producto } = await dePerfumesAComercios();

    await payload.update({ collection: "productos", id: producto.id, data: { presentaciones: conPrecio(producto, 47000) }, overrideAccess: true });

    expect((await leido(producto)).presentaciones[0]?.precio?.monto).toBe(47000);
  });

  it("vaciarle un dato de perfume se puede: no se manda un dato nuevo", async () => {
    const { producto } = await dePerfumesAComercios();

    await payload.update({ collection: "productos", id: producto.id, data: { genero: null, notas: { salida: "", corazon: "", fondo: "" } }, overrideAccess: true });

    const guardado = await leido(producto);
    expect(guardado.genero ?? null).toBeNull();
    expect(guardado.notas?.salida ?? "").toBe("");
  });

  it("cambiarle una nota en comercios se rechaza", async () => {
    const { producto, titular } = await dePerfumesAComercios();

    const respuesta = await pedir("PATCH", `/api/productos/${producto.id}`, {
      como: titular,
      json: await pedidoCompleto(producto, { notas: { ...producto.notas, salida: "Limón" } }),
    });

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([{ message: MENSAJE_DEL_DATO, path: "notas" }]);
    expect((await leido(producto)).notas?.salida).toBe("Bergamota");
  });
});

describe("Axs carga un producto de un comercio desde su propio espacio", () => {
  it("Axs crea desde su espacio el producto de un comercio sin marca y sin datos de perfume", async () => {
    const { clienta } = await clienteDe("comercios");
    const axs = await crearAdministradorAxs();
    await elegirEspacioDe(axs, { tipo: "axs" });
    const foto = await subirMedio(clienta, "Remera lisa");
    // En el espacio de Axs el panel no sabe el molde: muestra el producto como siempre, con los campos de perfume vacíos.
    expect(await moldeDelSitioDelEspacio(await peticionDe(axs))).toBeUndefined();
    const pedido = {
      nombre: "Remera lisa",
      casa: "",
      ...vaciosDelPanel(),
      presentaciones: [{ etiqueta: "", precio: { monto: 18500, desde: false } }],
      imagen: foto.id,
      activo: true,
      clienta: clienta.id,
    };

    const creado = await pedir("POST", "/api/productos", { como: axs, json: pedido });
    expect(creado.status, await creado.clone().text()).toBe(201);
    expect(await cuantosTiene(clienta)).toBe(1);

    // Un dato de perfume no vacío se rechaza con el mensaje del campo, y no se crea nada.
    const conGenero = await pedir("POST", "/api/productos", { como: axs, json: { ...pedido, nombre: "Remera con género", genero: "unisex" } });
    expect(conGenero.status).toBe(400);
    expect(await erroresDe(conGenero)).toEqual([{ message: MENSAJE_DEL_DATO, path: "genero" }]);
    expect(await cuantosTiene(clienta)).toBe(1);
  });

  it("en el espacio del cliente, el panel sabe el molde de su sitio", async () => {
    const { clienta } = await clienteDe("comercios");
    const axs = await crearAdministradorAxs();
    await elegirEspacioDe(axs, { tipo: "clienta", clienta: clienta.id });

    expect(await moldeDelSitioDelEspacio(await peticionDe(axs))).toBe("comercios");
  });

  it("al leer un producto, el panel recibe el molde del sitio de su cliente, y ninguno sin sitio", async () => {
    const { clienta } = await clienteDe("comercios");
    const producto = await crearProducto(clienta, SIN_GENERO);
    const huerfano = await crearProducto(await crearClienta());

    expect((await leido(producto)).moldeDelCliente).toBe("comercios");
    expect((await leido(huerfano)).moldeDelCliente ?? null).toBeNull();
  });

  it("el molde que manda el pedido no cuenta: el servidor juzga con el de la base", async () => {
    const { clienta } = await clienteDe("perfumes");

    // Un pedido de perfumes que dice venir de comercios sigue necesitando la casa.
    expect(await rechazo(crearProducto(clienta, { casa: "", moldeDelCliente: "comercios" } as Partial<Producto>))).toEqual([{ message: "Escribí la casa del perfume.", path: "casa" }]);
    // Y un producto de comercios que dice venir de perfumes sigue sin poder cargar notas.
    const { clienta: comercio } = await clienteDe("comercios");
    expect(await rechazo(crearProducto(comercio, { ...SIN_GENERO, notas: { salida: "Bergamota" }, moldeDelCliente: "perfumes" } as Partial<Producto>))).toEqual([
      { message: MENSAJE_DEL_DATO, path: "notas" },
    ]);
  });

  it("el molde que manda el pedido tampoco saltea los topes de los campos que el panel no muestra", async () => {
    const { clienta } = await clienteDe("perfumes");

    const errores = await rechazo(crearProducto(clienta, { notas: { salida: "x".repeat(81) }, moldeDelCliente: "comercios" } as Partial<Producto>));
    expect(errores.map((error) => error.path)).toEqual(["notas.salida"]);
    const { clienta: comercio } = await clienteDe("comercios");
    const deLaCategoria = await rechazo(crearProducto(comercio, { ...SIN_GENERO, categoria: "c".repeat(31), moldeDelCliente: "perfumes" } as Partial<Producto>));
    expect(deLaCategoria.map((error) => error.path)).toEqual(["categoria"]);
  });
});

describe("el molde de un sitio no pasa a uno que pide la marca o el nombre de cada opción", () => {
  /** El mensaje de la marca con esa cuenta. */
  function deLaCasa(quienes: string): string {
    return `Este molde pide la casa de cada perfume, y ${quienes} la casa. Escribila en cada uno antes de cambiar el molde.`;
  }

  function deLaEtiqueta(quienes: string): string {
    return `Este molde pide la etiqueta de cada presentación, y ${quienes} una sin etiqueta. Escribila en cada uno antes de cambiar el molde.`;
  }

  it("pasar de comercios a perfumes con un producto sin marca se frena con el mensaje de la casa", async () => {
    const { clienta, sitio } = await clienteDe("comercios");
    // Con género y familia: solo falta la marca. Se arman en la base (en comercios no se cargan).
    const producto = await crearProducto(clienta, { ...SIN_GENERO, casa: null });
    await payload.db.drizzle.execute(sql`UPDATE productos SET genero = 'unisex', familia = 'floral' WHERE id = ${producto.id}`);
    const otro = await crearProducto(clienta, { ...SIN_GENERO, casa: "" });
    await payload.db.drizzle.execute(sql`UPDATE productos SET genero = 'unisex', familia = 'floral' WHERE id = ${otro.id}`);
    const antes = await estadoDe(sitio);

    expect(await rechazo(cambiarElMolde(sitio, "perfumes", clienta))).toEqual([{ message: deLaCasa("2 productos del cliente no tienen"), path: "molde" }]);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("con una opción sin nombre se frena con el de la etiqueta", async () => {
    const { clienta, sitio } = await clienteDe("comercios");
    const producto = await crearProducto(clienta, { ...SIN_GENERO, presentaciones: [{ etiqueta: null, precio: { monto: 12000, desde: false } }] });
    await payload.db.drizzle.execute(sql`UPDATE productos SET genero = 'unisex', familia = 'floral' WHERE id = ${producto.id}`);
    // Uno con dos opciones sin nombre cuenta una vez (se arman en la base: en comercios, con dos, cada una lleva el suyo).
    const conDos = await crearProducto(clienta, { ...SIN_GENERO, presentaciones: [{ etiqueta: "S", precio: { monto: 9000, desde: false } }, { etiqueta: "M", precio: { monto: 9000, desde: false } }] });
    await payload.db.drizzle.execute(sql`UPDATE productos SET genero = 'unisex', familia = 'floral' WHERE id = ${conDos.id}`);
    await payload.db.drizzle.execute(sql`UPDATE productos_presentaciones SET etiqueta = CASE WHEN etiqueta = 'S' THEN NULL ELSE '' END WHERE _parent_id = ${conDos.id}`);
    const antes = await estadoDe(sitio);

    expect(await rechazo(cambiarElMolde(sitio, "perfumes", clienta))).toEqual([{ message: deLaEtiqueta("2 productos del cliente tienen"), path: "molde" }]);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("sin marca y con una opción sin nombre, los dos mensajes", async () => {
    const { clienta, sitio } = await clienteDe("comercios");
    const producto = await crearProducto(clienta, { ...SIN_GENERO, casa: "", presentaciones: [{ etiqueta: "", precio: { monto: 12000, desde: false } }] });
    await payload.db.drizzle.execute(sql`UPDATE productos SET genero = 'unisex', familia = 'floral' WHERE id = ${producto.id}`);

    expect(await rechazo(cambiarElMolde(sitio, "perfumes", clienta))).toEqual([
      { message: deLaCasa("1 producto del cliente no tiene"), path: "molde" },
      { message: deLaEtiqueta("1 producto del cliente tiene"), path: "molde" },
    ]);
  });

  it("sin género se frena con el de hoy", async () => {
    const { clienta, sitio } = await clienteDe("comercios");
    await crearProducto(clienta, SIN_GENERO);

    expect(await rechazo(cambiarElMolde(sitio, "perfumes", clienta))).toEqual([
      {
        message: "Este molde pide el género y la familia de cada perfume, y 1 producto del cliente no tiene el género o la familia. Elegí los dos en cada uno antes de cambiar el molde.",
        path: "molde",
      },
    ]);
  });

  it("pasar de comercios a decants con un producto sin marca se frena", async () => {
    const { clienta, sitio } = await clienteDe("comercios");
    // Decants permite productos sin género: solo la marca lo frena.
    await crearProducto(clienta, { ...SIN_GENERO, casa: "" });
    const antes = await estadoDe(sitio);

    const errores = await conElMoldeCambiado("decants", { minimoDeVisibles: 3 }, () => rechazo(cambiarElMolde(sitio, "decants", clienta)));

    expect(errores).toEqual([{ message: deLaCasa("1 producto del cliente no tiene"), path: "molde" }]);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("con todos los productos con marca y nombre, pasa a decants y a perfumes", async () => {
    const { clienta, sitio } = await clienteDe("comercios");
    const producto = await crearProducto(clienta, { ...SIN_GENERO, casa: "Marca de prueba" });
    await payload.db.drizzle.execute(sql`UPDATE productos SET genero = 'unisex', familia = 'floral' WHERE id = ${producto.id}`);

    const enDecants = await conElMoldeCambiado("decants", { minimoDeVisibles: 3 }, () => cambiarElMolde(sitio, "decants", clienta));
    expect(enDecants.molde).toBe("decants");
    // Otro sitio de comercios con el mismo producto (el de otro cliente), a perfumes.
    const { clienta: otra, sitio: otro } = await clienteDe("comercios");
    const suyo = await crearProducto(otra, { ...SIN_GENERO, casa: "Marca de prueba" });
    await payload.db.drizzle.execute(sql`UPDATE productos SET genero = 'unisex', familia = 'floral' WHERE id = ${suyo.id}`);
    expect((await cambiarElMolde(otro, "perfumes", otra)).molde).toBe("perfumes");
  });

  it("pasar de perfumes a comercios no pide nada", async () => {
    const { clienta, sitio } = await clienteDe("perfumes");
    // Un producto sin marca, sin género y con una opción sin nombre, armado en la base: comercios no pide ninguno de los tres.
    const producto = await crearProducto(clienta);
    await payload.db.drizzle.execute(sql`UPDATE productos SET casa = NULL, genero = NULL, familia = NULL WHERE id = ${producto.id}`);
    await payload.db.drizzle.execute(sql`UPDATE productos_presentaciones SET etiqueta = NULL WHERE _parent_id = ${producto.id}`);

    expect((await cambiarElMolde(sitio, "comercios", clienta)).molde).toBe("comercios");
  });

  it("crear el sitio de perfumes de un cliente con un producto sin marca se frena; en comercios, no", async () => {
    const clienta = await crearClienta();
    const producto = await crearProducto(clienta);
    await payload.db.drizzle.execute(sql`UPDATE productos SET casa = '' WHERE id = ${producto.id}`);

    expect(await rechazo(sitioDe(clienta, "perfumes"))).toEqual([{ message: deLaCasa("1 producto del cliente no tiene"), path: "molde" }]);
    expect((await sitioDe(clienta, "comercios")).molde).toBe("comercios");
  });

  it("guardar el sitio de perfumes sin cambiar el molde no cuenta los productos", async () => {
    const { clienta, sitio } = await clienteDe("perfumes");
    const producto = await crearProducto(clienta);
    await payload.db.drizzle.execute(sql`UPDATE productos SET casa = NULL WHERE id = ${producto.id}`);

    const guardado = await payload.update({ collection: "sitios", id: sitio.id, data: { molde: "perfumes", nombre: "El mismo molde" }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(guardado.molde).toBe("perfumes");
  });
});
