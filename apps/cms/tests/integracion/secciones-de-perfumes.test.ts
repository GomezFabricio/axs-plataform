import { sql } from "@payloadcms/db-postgres";
import { createLocalReq } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import {
  CABECERA_DE_VISTA_PREVIA,
  ContenidoDeSitioSchema,
  VARIANTES,
  type ContenidoDeSitio,
  type Molde,
  type SeccionDe,
} from "@axs/cms-client";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { productosDelSitio } from "@/secciones/productosDelSitio";
import { productosDeLaClientaDelSitio } from "@/secciones/reglas/hooks";
import { firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import {
  contenidoMinimoDeMarcaPersonal,
  crearClienta,
  crearDuena,
  crearProducto,
  crearSitio,
  obtenerPayloadDeTest,
  subirMedio,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { erroresDe, estadoDe, guardarBorrador, publicar, seccionesDe, type Seccion } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { conLosTiposEnElMolde } from "../soporte/moldeSinTipo";
import { sinElHook } from "../soporte/sinElHook";

/**
 * Las cuatro secciones de productos del molde de perfumes (tarea 4 del proyecto 4b): catálogo, destacados, promociones y
 * local, y cómo llegan los productos al sitio por el contrato (DP9, D33). Los productos se buscan siempre con el cliente del
 * sitio leído de la base: ni un id guardado en un bloque ni lo que manda el navegador alcanzan un producto de otro cliente
 * (Foco 2). Lo publicado no entrega productos de ejemplo ni sin foto; la vista previa sí, con silueta.
 *
 * El molde de perfumes todavía no lista estas secciones (no tienen componente): cada test que guarda o arma un sitio con ellas
 * las suma al molde mientras corre (`enElMolde`).
 */

const CON_LAS_DE_PRODUCTOS = {
  catalogo: VARIANTES.catalogo,
  destacados: VARIANTES.destacados,
  promociones: VARIANTES.promociones,
  local: VARIANTES.local,
} as Molde["tipos"];

function enElMolde<T>(accion: () => Promise<T>): Promise<T> {
  return conLosTiposEnElMolde("perfumes", CON_LAS_DE_PRODUCTOS, accion);
}

const MENSAJE_AJENO = "Ese producto no es del cliente de este sitio.";
const TEXTOS_DE_PRECIOS = { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" };
const TEXTOS_DE_LA_FICHA = { consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" };
const CONSULTA = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?" };
const VIGENTE = "2099-01-31T00:00:00.000Z";
const VENCIDA = "2020-01-31T00:00:00.000Z";

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

function catalogo(extra: Seccion = {}): Seccion {
  return {
    blockType: "catalogo",
    variante: "grilla",
    visible: true,
    titulo: "Nuestros perfumes",
    mostrarFiltros: true,
    // Lo que el formulario del panel manda de un catálogo: con sus valores por defecto puestos (los textos nuevos y los grupos).
    gruposDeFiltros: ["genero", "familia"],
    ...CONSULTA,
    textos: { todos: "Todos", verMas: "Ver más", sinResultados: "Nada con ese filtro.", ...TEXTOS_DE_LA_FICHA, paraCuando: "Para cuándo", botella: "Botella {numero}", prueba: "El decant junto a la botella de la que sale." },
    ...extra,
  };
}

function destacados(productos: unknown[], extra: Seccion = {}): Seccion {
  return { blockType: "destacados", variante: "protagonista", visible: true, titulo: "Los más pedidos", productos, ...CONSULTA, textos: TEXTOS_DE_LA_FICHA, ...extra };
}

function promociones(extra: Seccion = {}): Seccion {
  return { blockType: "promociones", variante: "precios", visible: true, titulo: "En promoción", ...CONSULTA, textos: { consultar: "Consultar" }, ...extra };
}

function local(extra: Seccion = {}): Seccion {
  return {
    blockType: "local",
    variante: "datos",
    visible: true,
    titulo: "Dónde estamos",
    direccion: "Centro de Formosa",
    horarios: [{ dias: "Lunes a viernes", horas: "9 a 21" }],
    boton: { texto: "Cómo llegar", accion: { tipo: "enlace", url: "https://example.com/mapa" } },
    ...extra,
  };
}

/**
 * Un sitio de perfumes con la portada, el propósito y las preguntas (las del contenido mínimo) y, después, las secciones del
 * test. Por defecto publicado.
 */
async function sitioDePerfumes(clienta: Clienta, secciones: Seccion[], publicado = true): Promise<Sitio> {
  const base = await contenidoMinimoDeMarcaPersonal(clienta);
  const [portada, proposito, , faq] = base["secciones"] as Seccion[];
  return enElMolde(() =>
    crearSitio(clienta, {
      publicado,
      datos: { ...base, molde: "perfumes", paleta: "azahar", textosDePrecios: TEXTOS_DE_PRECIOS, secciones: [portada, proposito, faq, ...secciones] },
    }),
  );
}

/** Un producto con una presentación en promoción hasta ese día (`null`: sin fecha). */
function conPromocion(promocionHasta: string | null): Partial<Producto> {
  return { presentaciones: [{ etiqueta: "100 ml", precio: { monto: 89900, desde: false, promocional: 76400, promocionHasta } }] };
}

/** Una IP de documentación (RFC 2544) distinta en cada llamada: cada pedido tiene su propio contador del límite. */
function ipNueva(): string {
  contador += 1;
  return `198.18.0.${contador % 250}`;
}

async function contenidoDe(respuesta: Response): Promise<ContenidoDeSitio> {
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

/** Lo publicado, como lo pide el sitio. */
function publicado(clienta: Clienta): Promise<ContenidoDeSitio> {
  return enElMolde(async () => contenidoDe(await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } })));
}

/** La vista previa de la pestaña: el último borrador, con el token de esa persona. */
function vistaPrevia(clienta: Clienta, sitio: Sitio, persona: UsuarioDeTest): Promise<ContenidoDeSitio> {
  const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: persona.id }, payload.secret, new Date());
  return enElMolde(async () =>
    contenidoDe(await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva(), [CABECERA_DE_VISTA_PREVIA]: token } })),
  );
}

/** La vista al costado del editor: lo guardado con encima lo que manda el navegador. */
function vistaEnVivo(clienta: Clienta, sitio: Sitio, persona: UsuarioDeTest, datos: unknown): Promise<ContenidoDeSitio> {
  const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: persona.id }, payload.secret, new Date());
  return enElMolde(async () =>
    contenidoDe(await pedir("POST", `/api/sitios/${clienta.slug}/vista-previa`, { cabeceras: { [CABECERA_DE_VISTA_PREVIA]: token }, json: { datos } })),
  );
}

function seccion<T extends "catalogo" | "destacados" | "promociones" | "local">(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> | undefined {
  return contenido.secciones.find((candidata): candidata is SeccionDe<T> => candidata.tipo === tipo);
}

function nombres(contenido: ContenidoDeSitio, tipo: "catalogo" | "destacados" | "promociones"): string[] {
  return (seccion(contenido, tipo)?.productos ?? []).map((producto) => producto.nombre);
}

/** El lugar de la sección de ese tipo en lo guardado. */
async function lugarDe(sitio: Sitio, tipo: string): Promise<number> {
  return (await seccionesDe(sitio)).findIndex((bloque) => bloque["blockType"] === tipo);
}

describe("el catálogo", () => {
  it("el catálogo trae solo los productos activos de su cliente, en orden", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const primero = await crearProducto(clienta, { nombre: "Siesta" });
    await crearProducto(clienta, { nombre: "Desactivado", activo: false });
    const tercero = await crearProducto(clienta, { nombre: "Lapacho" });
    await crearProducto(await crearClienta(), { nombre: "De otro cliente" });
    await sitioDePerfumes(clienta, [catalogo()]);
    expect(nombres(await publicado(clienta), "catalogo")).toEqual(["Siesta", "Lapacho"]);

    // Lo que hace el panel al arrastrar el tercero arriba del primero: el catálogo sigue el orden nuevo.
    const orden = (await payload.findByID({ collection: "productos", id: primero.id, depth: 0, overrideAccess: true }))._order;
    const respuesta = await pedir("POST", "/api/reorder", {
      como: titular,
      json: { collectionSlug: "productos", docsToMove: [tercero.id], newKeyWillBe: "less", orderableFieldName: "_order", target: { id: primero.id, key: orden } },
    });
    expect(respuesta.status).toBe(200);

    expect(nombres(await publicado(clienta), "catalogo")).toEqual(["Lapacho", "Siesta"]);
  });

  it("lo publicado no entrega un producto activo sin foto ni uno de ejemplo; la vista previa sí, con silueta", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    await crearProducto(clienta, { nombre: "Con foto" });
    // El de ejemplo y el sin foto llegan después de publicar: con uno de ejemplo activo el sitio no se publica (D71).
    const sitio = await sitioDePerfumes(clienta, [catalogo()]);
    await crearProducto(clienta, { nombre: "De ejemplo", deEjemplo: true, imagen: null });
    const sinFoto = await crearProducto(clienta, { nombre: "Sin foto" });
    // Un producto activo sin foto no se puede guardar: se arma en la base, como un dato de antes de la regla.
    await payload.db.drizzle.execute(sql`UPDATE productos SET imagen_id = NULL WHERE id = ${sinFoto.id}`);

    expect(nombres(await publicado(clienta), "catalogo")).toEqual(["Con foto"]);
    const previa = seccion(await vistaPrevia(clienta, sitio, titular), "catalogo")?.productos ?? [];
    expect(previa.map((producto) => [producto.nombre, producto.imagen === null])).toEqual([
      ["Con foto", false],
      ["De ejemplo", true],
      ["Sin foto", true],
    ]);
  });

  it("una foto que se mudó a otro cliente no se sirve: lo publicado no entrega el producto y la vista previa lo muestra con silueta", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    await crearProducto(clienta, { nombre: "Se queda" });
    const mudado = await crearProducto(clienta, { nombre: "Con la foto mudada" });
    const sitio = await sitioDePerfumes(clienta, [catalogo()]);
    await payload.update({ collection: "medios", id: mudado.imagen as number, data: { clienta: (await crearClienta()).id }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(nombres(await publicado(clienta), "catalogo")).toEqual(["Se queda"]);
    const previa = seccion(await vistaPrevia(clienta, sitio, titular), "catalogo")?.productos ?? [];
    expect(previa.map((producto) => [producto.nombre, producto.imagen === null])).toEqual([
      ["Se queda", false],
      ["Con la foto mudada", true],
    ]);
  });

  it("una promoción vencida no llega al público; una vigente, sí, con su día", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "Vencida", ...conPromocion(VENCIDA) });
    await crearProducto(clienta, { nombre: "Vigente", ...conPromocion(VIGENTE) });
    await sitioDePerfumes(clienta, [catalogo()]);

    const productos = seccion(await publicado(clienta), "catalogo")?.productos ?? [];
    expect(productos.map((producto) => [producto.nombre, producto.presentaciones[0]?.precio])).toEqual([
      ["Vencida", { monto: 89900, desde: false, promocional: null, promocionHasta: null }],
      ["Vigente", { monto: 89900, desde: false, promocional: 76400, promocionHasta: "2099-01-31" }],
    ]);
  });

  it("un catálogo visible sin productos activos no se publica", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    await crearProducto(clienta, { nombre: "Desactivado", activo: false });
    await crearProducto(clienta, { nombre: "De ejemplo", deEjemplo: true, imagen: null });
    const sitio = await sitioDePerfumes(clienta, [catalogo()], false);
    const antes = await estadoDe(sitio);

    const respuesta = await enElMolde(() => publicar(titular, sitio));

    expect(respuesta.status).toBe(400);
    // El de ejemplo no cuenta para el catálogo, y además frena la publicación con su propia regla (D71).
    expect(await erroresDe(respuesta)).toEqual([
      expect.objectContaining({ path: `secciones.${await lugarDe(sitio, "catalogo")}`, message: "El catálogo necesita al menos un producto activo." }),
      { path: "secciones", message: "Hay productos de ejemplo activos: «De ejemplo». Cambialos por los tuyos o borralos." },
    ]);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("un catálogo cuyo único producto activo tiene la foto de otro cliente no se publica", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const mudado = await crearProducto(clienta, { nombre: "Con la foto mudada" });
    await payload.update({ collection: "medios", id: mudado.imagen as number, data: { clienta: (await crearClienta()).id }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    const sitio = await sitioDePerfumes(clienta, [catalogo()], false);
    const antes = await estadoDe(sitio);

    const respuesta = await enElMolde(() => publicar(titular, sitio));

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([
      expect.objectContaining({ path: `secciones.${await lugarDe(sitio, "catalogo")}`, message: "El catálogo necesita al menos un producto activo." }),
    ]);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it.each(["catalogo", "destacados", "promociones"] as const)(
    "con %s como única sección con precios del molde, los textos de los precios se piden al publicar",
    async (tipo) => {
      const clienta = await crearClienta();
      const titular = await crearDuena(clienta);
      const producto = await crearProducto(clienta);
      const nueva = { catalogo: catalogo(), destacados: destacados([producto.id]), promociones: promociones() }[tipo];
      const base = await contenidoMinimoDeMarcaPersonal(clienta);
      const [portada, proposito, , faq] = base["secciones"] as Seccion[];
      // Solo esa sección se suma al molde: cada una tiene que alcanzar sola para que el sitio pida los textos.
      const conLaSeccion = <T>(accion: () => Promise<T>) => conLosTiposEnElMolde("perfumes", { [tipo]: VARIANTES[tipo] } as Molde["tipos"], accion);
      const sitio = await conLaSeccion(() =>
        crearSitio(clienta, { publicado: false, datos: { ...base, molde: "perfumes", paleta: "azahar", secciones: [portada, proposito, faq, nueva] } }),
      );

      const respuesta = await conLaSeccion(() => publicar(titular, sitio, { textosDePrecios: { desde: "", aConsultar: "", promocionHasta: "" } }));

      expect(respuesta.status).toBe(400);
      expect((await erroresDe(respuesta)).map((error) => error.path).sort()).toEqual([
        "textosDePrecios.aConsultar",
        "textosDePrecios.desde",
        "textosDePrecios.promocionHasta",
      ]);
    },
  );
});

describe("los destacados", () => {
  it("los destacados traen los elegidos en su orden y saltean uno desactivado", async () => {
    const clienta = await crearClienta();
    const uno = await crearProducto(clienta, { nombre: "Uno" });
    const dos = await crearProducto(clienta, { nombre: "Dos" });
    const tres = await crearProducto(clienta, { nombre: "Tres" });
    await sitioDePerfumes(clienta, [destacados([tres.id, uno.id, dos.id])]);
    await payload.update({ collection: "productos", id: uno.id, data: { activo: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(nombres(await publicado(clienta), "destacados")).toEqual(["Tres", "Dos"]);
  });

  it("un borrador no puede destacar un producto de otro cliente, ni uno que no existe, ni algo que no es un id", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const propio = await crearProducto(clienta);
    const ajeno = await crearProducto(await crearClienta());
    const sitio = await sitioDePerfumes(clienta, [destacados([propio.id])]);
    const lugar = await lugarDe(sitio, "destacados");

    for (const elegidos of [[propio.id, ajeno.id], [2_000_000_000], [ajeno], ["abc"], [-1]]) {
      const secciones = await seccionesDe(sitio);
      secciones[lugar] = { ...secciones[lugar], productos: elegidos };
      const antes = await estadoDe(sitio);

      const respuesta = await enElMolde(() => guardarBorrador(titular, sitio, { secciones }));

      expect(respuesta.status, JSON.stringify(elegidos)).toBe(400);
      expect(await erroresDe(respuesta)).toEqual([expect.objectContaining({ path: `secciones.${lugar}.productos`, message: MENSAJE_AJENO })]);
      expect(await estadoDe(sitio)).toEqual(antes);
    }
  });

  it("unos destacados visibles sin productos no se publican", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDePerfumes(clienta, [destacados([])], false);

    const respuesta = await enElMolde(() => publicar(titular, sitio));

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([
      expect.objectContaining({ path: `secciones.${await lugarDe(sitio, "destacados")}.productos`, message: "Esta lista necesita al menos un elemento." }),
    ]);
  });
});

describe("las promociones", () => {
  it("las promociones traen solo las vigentes, hasta 8", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "Sin promoción" });
    await crearProducto(clienta, { nombre: "Vencida", ...conPromocion(VENCIDA) });
    for (let n = 1; n <= 10; n++) await crearProducto(clienta, { nombre: `En promoción ${n}`, ...conPromocion(n % 2 === 0 ? null : VIGENTE) });
    await sitioDePerfumes(clienta, [promociones()]);

    expect(nombres(await publicado(clienta), "promociones")).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `En promoción ${n}`));
  });

  it("una sección de promociones sin vigentes se publica y no trae productos", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "Vencida", ...conPromocion(VENCIDA) });
    await sitioDePerfumes(clienta, [promociones()]);

    const contenido = await publicado(clienta);
    expect(seccion(contenido, "promociones")?.productos).toEqual([]);
  });
});

describe("el local", () => {
  async function publicarElLocal(extra: Seccion): Promise<Response> {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDePerfumes(clienta, [local(extra)], false);
    return enElMolde(() => publicar(titular, sitio));
  }

  it("un local en fotoYDatos sin foto no se publica", async () => {
    const respuesta = await publicarElLocal({ variante: "fotoYDatos" });

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([expect.objectContaining({ path: "secciones.3.imagen", message: "Falta la foto en «Local»." })]);
  });

  it("oculto, sí", async () => {
    expect((await publicarElLocal({ variante: "fotoYDatos", visible: false })).status).toBe(200);
  });

  it("en datos, sí", async () => {
    expect((await publicarElLocal({ variante: "datos" })).status).toBe(200);
  });

  it("en fotoYDatos con su foto llega al contrato; en datos, la foto llega nula", async () => {
    const clienta = await crearClienta();
    const foto = await subirMedio(clienta, "Vidriera del local");
    await sitioDePerfumes(clienta, [local({ variante: "fotoYDatos", imagen: foto.id })]);
    expect(seccion(await publicado(clienta), "local")?.imagen?.textoAlternativo).toBe("Vidriera del local");

    const otra = await crearClienta();
    await sitioDePerfumes(otra, [local({ variante: "datos", imagen: (await subirMedio(otra)).id })]);
    expect(seccion(await publicado(otra), "local")?.imagen).toBeNull();
  });
});

describe("un bloque que nombra un producto ajeno no lo entrega (Foco 2)", () => {
  /** Un cliente con dos productos y un sitio con el catálogo oculto y los destacados del primero; y un producto de otro cliente. */
  async function escenario() {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const propio = await crearProducto(clienta, { nombre: "Propio" });
    const otraClienta = await crearClienta();
    const ajeno = await crearProducto(otraClienta, { nombre: "Ajeno" });
    const sitio = await sitioDePerfumes(clienta, [destacados([propio.id])]);
    return { clienta, titular, propio, otraClienta, ajeno, sitio };
  }

  /** Un borrador con los destacados con el ajeno delante, saltando la regla de los productos (un dato corrupto). */
  async function conElAjenoEnUnBorrador(sitio: Sitio, ajeno: Producto, propio: Producto): Promise<void> {
    const secciones = await seccionesDe(sitio);
    const lugar = secciones.findIndex((bloque) => bloque["blockType"] === "destacados");
    secciones[lugar] = { ...secciones[lugar], productos: [ajeno.id, propio.id] };
    await sinElHook(productosDeLaClientaDelSitio, () =>
      enElMolde(() =>
        payload.update({
          collection: "sitios",
          id: sitio.id,
          data: { secciones } as never,
          draft: true,
          depth: 0,
          overrideAccess: true,
          user: ACTOR_DE_SISTEMA,
        }),
      ),
    );
  }

  it("en lo publicado", async () => {
    const { clienta, propio, ajeno, sitio } = await escenario();
    // Lo publicado lo cuidan además la regla y la validación de Payload (el `filterOptions` del campo): el dato corrupto se
    // escribe en la base, delante del propio.
    const { rows: relaciones } = await payload.db.drizzle.execute(sql`SELECT "path" FROM sitios_rels WHERE parent_id = ${sitio.id} AND productos_id = ${propio.id}`);
    const camino = String(relaciones[0]?.["path"]);
    await payload.db.drizzle.execute(sql`UPDATE sitios_rels SET "order" = 2 WHERE parent_id = ${sitio.id} AND productos_id = ${propio.id}`);
    await payload.db.drizzle.execute(sql`INSERT INTO sitios_rels ("order", parent_id, "path", productos_id) VALUES (1, ${sitio.id}, ${camino}, ${ajeno.id})`);
    const guardado = await payload.findByID({ collection: "sitios", id: sitio.id, depth: 0, overrideAccess: true });
    expect(guardado.secciones?.find((bloque) => bloque.blockType === "destacados")).toMatchObject({ productos: [ajeno.id, propio.id] });

    expect(nombres(await publicado(clienta), "destacados")).toEqual(["Propio"]);
  });

  it("en la vista previa", async () => {
    const { clienta, titular, propio, ajeno, sitio } = await escenario();
    await conElAjenoEnUnBorrador(sitio, ajeno, propio);

    expect(nombres(await vistaPrevia(clienta, sitio, titular), "destacados")).toEqual(["Propio"]);
  });

  it("en la vista al costado, con el id ajeno y el otro cliente en lo que manda el navegador", async () => {
    const { clienta, titular, propio, otraClienta, ajeno, sitio } = await escenario();
    const secciones = await seccionesDe(sitio);
    const lugar = secciones.findIndex((bloque) => bloque["blockType"] === "destacados");
    secciones[lugar] = { ...secciones[lugar], productos: [ajeno.id, propio.id] };

    const contenido = await vistaEnVivo(clienta, sitio, titular, { clienta: otraClienta.id, secciones: [...secciones, catalogo({ visible: true })] });

    expect(nombres(contenido, "destacados")).toEqual(["Propio"]);
    expect(nombres(contenido, "catalogo")).toEqual(["Propio"]);
  });
});

describe("productosDelSitio", () => {
  it("un sitio sin cliente no tiene productos, aunque haya productos huérfanos", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "De un cliente que se va" });
    const sitio = await sitioDePerfumes(clienta, [catalogo()]);
    const otra = await crearClienta();
    await crearProducto(otra, { nombre: "Huérfano de otro" });
    await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true });
    await payload.delete({ collection: "clientas", id: otra.id, overrideAccess: true });
    const huerfano = await payload.findByID({ collection: "sitios", id: sitio.id, depth: 0, overrideAccess: true });
    const { totalDocs } = await payload.count({ collection: "productos", where: { clienta: { exists: false } }, overrideAccess: true });
    const req = await createLocalReq({}, payload);

    expect(huerfano.clienta ?? null).toBeNull();
    expect(totalDocs).toBeGreaterThanOrEqual(2);
    for (const publico of [true, false]) {
      expect(await productosDelSitio(req, huerfano, { publico })).toEqual([]);
      expect(await productosDelSitio(req, { clienta: null }, { publico })).toEqual([]);
      expect(await productosDelSitio(req, {}, { publico })).toEqual([]);
    }
  });

  it("trae los activos del cliente en orden; para el público, sin los de ejemplo, sin los sin foto ni los de una foto mudada", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta, { nombre: "Con foto" });
    await crearProducto(clienta, { nombre: "Inactivo", activo: false });
    await crearProducto(clienta, { nombre: "De ejemplo", deEjemplo: true, imagen: null });
    await crearProducto(clienta, { nombre: "De ejemplo con foto", deEjemplo: true });
    const sinFoto = await crearProducto(clienta, { nombre: "Sin foto" });
    await payload.db.drizzle.execute(sql`UPDATE productos SET imagen_id = NULL WHERE id = ${sinFoto.id}`);
    const mudado = await crearProducto(clienta, { nombre: "Foto mudada" });
    await payload.update({ collection: "medios", id: mudado.imagen as number, data: { clienta: (await crearClienta()).id }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    await crearProducto(await crearClienta(), { nombre: "De otro cliente" });
    const req = await createLocalReq({}, payload);
    const nombresDe = async (publico: boolean) => (await productosDelSitio(req, { clienta: clienta.id }, { publico })).map((producto) => producto.nombre);

    expect(await nombresDe(true)).toEqual(["Con foto"]);
    expect(await nombresDe(false)).toEqual(["Con foto", "De ejemplo", "De ejemplo con foto", "Sin foto", "Foto mudada"]);
  });

  it("con ids, solo esos y en ese orden, sin repetir y solo del cliente del sitio", async () => {
    const clienta = await crearClienta();
    const uno = await crearProducto(clienta, { nombre: "Uno" });
    const dos = await crearProducto(clienta, { nombre: "Dos" });
    await crearProducto(clienta, { nombre: "Tres" });
    const inactivo = await crearProducto(clienta, { nombre: "Inactivo", activo: false });
    const ajeno = await crearProducto(await crearClienta(), { nombre: "Ajeno" });
    const req = await createLocalReq({}, payload);

    const elegidos = await productosDelSitio(req, { clienta: clienta.id }, { publico: true, ids: [dos.id, ajeno.id, uno.id, dos.id, inactivo.id, "abc", 1.5] });

    expect(elegidos.map((producto) => producto.nombre)).toEqual(["Dos", "Uno"]);
    expect(await productosDelSitio(req, { clienta: clienta.id }, { publico: true, ids: [] })).toEqual([]);
  });
});
