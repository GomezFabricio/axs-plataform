import type { Field } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import {
  CABECERA_DE_VISTA_PREVIA,
  ContenidoDeSitioSchema,
  MOLDES,
  TIPOS_DE_DECANTS,
  VARIANTES,
  type ContenidoDeSitio,
  type Molde,
  type SeccionDe,
} from "@axs/cms-client";
import type { Clienta, Sitio } from "@/payload-types";
import { BLOQUES } from "@/secciones/bloques";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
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
import { erroresDe, esperarRechazo, guardarBorrador, publicar, seccionesDe, type Seccion } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { conElMoldeCambiado, conLosTiposEnElMolde } from "../soporte/moldeSinTipo";
import { sinElHook } from "../soporte/sinElHook";

/**
 * Las tres secciones exclusivas del sitio de decants en el CMS (tarea 11 del sitio de decants): «Qué es un decant», «Cómo pedir» y
 * «Combos». Cómo se guardan, qué las deja publicar, qué llega al público y qué avisa la vista previa. Las reglas de lo que valen
 * sin base (el armado, los topes) están en `unitarios/secciones/`. Se escribieron antes del molde de decants (tarea 12), sobre el de
 * Casa Benítez, que se quitó (D1 del rediseño de los sitios): cada test guarda las exclusivas en el molde de decants vuelto, mientras
 * corre, a lo que era el de Casa Benítez para estas reglas (las marcas, una sola obligatoria y nada de lo que solo declara decants).
 */

const DE_DECANTS = {
  decantsQueEs: VARIANTES.decantsQueEs,
  decantsComoPedir: VARIANTES.decantsComoPedir,
  decantsCombos: VARIANTES.decantsCombos,
};

/** Si el molde de prueba declara D22 para todo el sitio, como lo hará el molde de decants (tarea 12). Lo enciende `conD22EnTodoElSitio`. */
let d22EnTodoElSitio = false;

/** Corre la acción con el molde declarando que lo que el catálogo oculta por no tener precio se oculta en todo el sitio. */
async function conD22EnTodoElSitio<T>(accion: () => Promise<T>): Promise<T> {
  d22EnTodoElSitio = true;
  try {
    return await accion();
  } finally {
    d22EnTodoElSitio = false;
  }
}

/**
 * El molde de decants con las marcas, con la portada como única obligatoria y tres secciones visibles como mínimo (el sitio de prueba
 * no lleva más), y sin lo que solo declara decants (D22 en todo el sitio, el género y la familia opcionales, el logo y su mínimo de
 * filtros): así se prueba cada regla de las exclusivas sola. D22 lo enciende `conD22EnTodoElSitio`.
 */
function enElMolde<T>(accion: () => Promise<T>): Promise<T> {
  return conElMoldeCambiado(
    "decants",
    {
      minimoDeVisibles: 3,
      obligatorias: ["portada"],
      alPrincipio: ["portada"],
      tipos: { ...MOLDES.decants.tipos, marcas: VARIANTES.marcas, ...DE_DECANTS } as Molde["tipos"],
      ocultaSinPrecioEnTodoElSitio: d22EnTodoElSitio ? true : undefined,
      generoYFamiliaOpcionales: undefined,
      ofreceLogo: undefined,
      minimoParaFiltros: undefined,
    },
    accion,
  );
}

const AJENO = "Ese producto no es del cliente de este sitio.";
const TRES_PERFUMES = "Un combo lleva tres perfumes.";
const CONSULTA = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: "Hola, quiero el combo {combo}." };
const SIN_PRECIO = { etiqueta: "decant de 10 ml", precio: { monto: null, desde: false } };
const CON_PRECIO = { etiqueta: "decant de 5 ml", precio: { monto: 6500, desde: false } };

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

function queEs(extra: Seccion = {}): Seccion {
  return { blockType: "decantsQueEs", variante: "definicion", visible: true, titulo: "Qué es un decant", explicacion: "Un poco de perfume en un frasquito.", ...extra };
}

function comoPedir(extra: Seccion = {}): Seccion {
  return {
    blockType: "decantsComoPedir",
    variante: "pasos",
    visible: true,
    titulo: "Cómo pedir",
    pasos: [1, 2, 3].map((n) => ({ titulo: `Paso ${n}`, texto: `Lo que pasa en el paso ${n}.` })),
    textos: { mediosDePago: "Cómo se paga", zonaDeEntrega: "Dónde entregamos" },
    ...extra,
  };
}

function combo(productos: unknown[], extra: Seccion = {}): Seccion {
  return { nombre: "Noches de invierno", ocasion: "Para regalar en una cena", productos, precio: { monto: 38900, desde: false }, ...extra };
}

function combos(lista: Seccion[], extra: Seccion = {}): Seccion {
  return { blockType: "decantsCombos", variante: "porOcasion", visible: true, titulo: "Para regalar", combos: lista, ...CONSULTA, textos: { consultar: "Consultar" }, ...extra };
}

function catalogo(extra: Seccion = {}): Seccion {
  return {
    blockType: "catalogo",
    variante: "grilla",
    visible: true,
    titulo: "Los perfumes",
    mostrarFiltros: true,
    gruposDeFiltros: ["genero", "familia"],
    presentacionesSinPrecio: "aConsultar",
    ...CONSULTA,
    mensajeDeConsulta: "Hola, quiero {producto}.",
    textos: {
      todos: "Todos",
      verMas: "Ver más",
      sinResultados: "Nada con ese filtro.",
      consultar: "Consultar",
      salida: "Salida",
      corazon: "Corazón",
      fondo: "Fondo",
      cerrar: "Cerrar",
      paraCuando: "Para cuándo",
      botella: "Botella {numero}",
      prueba: "El decant junto a la botella de la que sale.",
    },
    ...extra,
  };
}

function promociones(extra: Seccion = {}): Seccion {
  return { blockType: "promociones", variante: "precios", visible: true, titulo: "En promoción", ...CONSULTA, mensajeDeConsulta: "Hola, quiero {producto}.", textos: { consultar: "Consultar" }, ...extra };
}

/** Un sitio del molde de prueba (`enElMolde`) con la portada, las marcas y las preguntas, y después las secciones del test. */
async function sitioDeDecants(clienta: Clienta, secciones: Seccion[], opciones: { publicado?: boolean; portada?: number } = {}): Promise<Sitio> {
  const base = await contenidoMinimoDeMarcaPersonal(clienta);
  const [portada, , marcas, faq] = base["secciones"] as Seccion[];
  const conLaFoto = opciones.portada === undefined ? portada! : { ...portada!, imagen: opciones.portada };
  return enElMolde(() =>
    crearSitio(clienta, {
      publicado: opciones.publicado ?? false,
      datos: { ...base, molde: "decants", paleta: "decantsBotella", secciones: [conLaFoto, marcas, faq, ...secciones] },
    }),
  );
}

/** El lugar de la sección de ese tipo en lo guardado. */
async function lugarDe(sitio: Sitio, tipo: string): Promise<number> {
  return (await seccionesDe(sitio)).findIndex((bloque) => bloque["blockType"] === tipo);
}

function ipNueva(): string {
  contador += 1;
  return `198.19.0.${contador % 250}`;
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

function seccion<T extends "decantsQueEs" | "decantsComoPedir" | "decantsCombos" | "promociones">(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> | undefined {
  return contenido.secciones.find((candidata): candidata is SeccionDe<T> => candidata.tipo === tipo);
}

/** Tres perfumes del cliente. */
async function tresPerfumes(clienta: Clienta, datos: Array<Parameters<typeof crearProducto>[1]> = [{}, {}, {}]): Promise<number[]> {
  return Promise.all(datos.map(async (producto) => (await crearProducto(clienta, producto)).id));
}

describe("«Combos»: lo que se guarda", () => {
  it("un combo con tres perfumes del cliente se guarda y se publica", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDeDecants(clienta, [combos([combo(await tresPerfumes(clienta))])]);

    const respuesta = await enElMolde(() => publicar(titular, sitio));

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });

  it("un combo con un perfume de otro cliente no se guarda, tampoco en un borrador, y no cambia nada", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const ajeno = await crearProducto(await crearClienta(), { nombre: "De otro cliente" });
    const propios = await tresPerfumes(clienta);
    const sitio = await sitioDeDecants(clienta, [combos([combo(propios)])]);
    const lugar = (await seccionesDe(sitio)).length - 1;
    const secciones = await seccionesDe(sitio);
    secciones[lugar] = combos([combo([...propios.slice(0, 2), ajeno.id])]);

    await esperarRechazo(sitio, () => enElMolde(() => guardarBorrador(titular, sitio, { secciones })), [{ path: `secciones.${lugar}.combos.0.productos`, message: AJENO }]);
  });

  it("un perfume que no existe se rechaza con el mismo mensaje que uno ajeno: no dice qué ids hay", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const propios = await tresPerfumes(clienta);
    const sitio = await sitioDeDecants(clienta, [combos([combo(propios)])]);
    const lugar = (await seccionesDe(sitio)).length - 1;
    const secciones = await seccionesDe(sitio);
    secciones[lugar] = combos([combo([...propios.slice(0, 2), 987654321])]);

    await esperarRechazo(sitio, () => enElMolde(() => guardarBorrador(titular, sitio, { secciones })), [{ path: `secciones.${lugar}.combos.0.productos`, message: AJENO }]);
  });

  it.each([
    ["dos perfumes", 2],
    ["un solo perfume", 1],
    ["cuatro perfumes", 4],
  ])("un combo con %s no se guarda, tampoco en un borrador, y no cambia nada", async (_nombre, cuantos) => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDeDecants(clienta, [combos([combo(await tresPerfumes(clienta))])]);
    const lugar = (await seccionesDe(sitio)).length - 1;
    const secciones = await seccionesDe(sitio);
    secciones[lugar] = combos([combo(await tresPerfumes(clienta, Array.from({ length: cuantos }, () => ({}))))]);

    await esperarRechazo(sitio, () => enElMolde(() => guardarBorrador(titular, sitio, { secciones })), [{ path: `secciones.${lugar}.combos.0.productos`, message: TRES_PERFUMES }]);
  });

  it("con dos combos, el rechazo dice cuál: el segundo", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDeDecants(clienta, [combos([combo(await tresPerfumes(clienta))])]);
    const lugar = (await seccionesDe(sitio)).length - 1;
    const secciones = await seccionesDe(sitio);
    secciones[lugar] = combos([combo(await tresPerfumes(clienta)), combo(await tresPerfumes(clienta, [{}, {}]), { nombre: "El de dos" })]);

    await esperarRechazo(sitio, () => enElMolde(() => guardarBorrador(titular, sitio, { secciones })), [{ path: `secciones.${lugar}.combos.1.productos`, message: TRES_PERFUMES }]);
  });

  it("un combo que todavía no tiene perfumes se guarda como borrador: un borrador puede quedar a medias", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDeDecants(clienta, [combos([combo(await tresPerfumes(clienta))])]);
    const lugar = (await seccionesDe(sitio)).length - 1;
    const secciones = await seccionesDe(sitio);
    secciones[lugar] = combos([combo([])]);

    const respuesta = await enElMolde(() => guardarBorrador(titular, sitio, { secciones }));

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });

  it("no se guardan más de cuatro combos", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const perfumes = await tresPerfumes(clienta);
    const sitio = await sitioDeDecants(clienta, [combos([combo(perfumes)])]);
    const lugar = (await seccionesDe(sitio)).length - 1;
    const secciones = await seccionesDe(sitio);
    secciones[lugar] = combos([1, 2, 3, 4, 5].map((n) => combo(perfumes, { nombre: `Combo ${n}` })));

    const respuesta = await enElMolde(() => publicar(titular, sitio, { secciones }));

    expect(respuesta.status).toBe(400);
    expect((await erroresDe(respuesta)).map((error) => error.path)).toContain(`secciones.${lugar}.combos`);
  });
});

describe("«Combos»: lo que deja publicar", () => {
  it("unos combos visibles sin ningún combo no se publican; ocultos, sí", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const visibles = await sitioDeDecants(clienta, [combos([])]);
    const lugar = (await seccionesDe(visibles)).length - 1;

    await esperarRechazo(visibles, () => enElMolde(() => publicar(titular, visibles)), [{ path: `secciones.${lugar}.combos`, message: "Esta lista necesita al menos un elemento." }]);

    const otra = await crearClienta();
    const ocultos = await sitioDeDecants(otra, [combos([], { visible: false })]);
    const titularDeOtra = await crearDuena(otra);
    const respuesta = await enElMolde(() => publicar(titularDeOtra, ocultos));
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });

  it("un combo visible sin perfumes no se publica; en unos combos ocultos, sí: lo que está a medias no frena el resto", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const visibles = await sitioDeDecants(clienta, [combos([combo([])])]);
    const lugar = (await seccionesDe(visibles)).length - 1;

    // Al publicar lo pide la validación del campo, que además de la ruta y el mensaje trae el lugar con su etiqueta.
    await esperarRechazo(visibles, () => enElMolde(() => publicar(titular, visibles)), [
      expect.objectContaining({ path: `secciones.${lugar}.combos.0.productos`, message: TRES_PERFUMES }),
    ]);

    const otra = await crearClienta();
    const ocultos = await sitioDeDecants(otra, [combos([combo([])], { visible: false })]);
    const titularDeOtra = await crearDuena(otra);
    const respuesta = await enElMolde(() => publicar(titularDeOtra, ocultos));
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });
});

describe("«Combos»: lo que llega", () => {
  it("un combo llega con sus tres perfumes, su precio y los textos; la vista previa trae lo mismo", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const perfumes = await tresPerfumes(clienta);
    const sitio = await sitioDeDecants(clienta, [combos([combo(perfumes)])], { publicado: true });

    const entregado = seccion(await publicado(clienta), "decantsCombos");
    const previa = seccion(await vistaPrevia(clienta, sitio, titular), "decantsCombos");

    expect(entregado?.combos).toHaveLength(1);
    expect(entregado?.combos[0]?.productos.map((producto) => producto.id)).toEqual(perfumes);
    expect(entregado?.combos[0]).toMatchObject({ nombre: "Noches de invierno", ocasion: "Para regalar en una cena", precio: { monto: 38900, promocional: null }, imagen: null });
    expect(entregado).toMatchObject({ mensajeDeConsulta: "Hola, quiero el combo {combo}.", textos: { consultar: "Consultar" }, accion: { tipo: "whatsapp", mensaje: null } });
    expect(previa?.combos[0]?.productos.map((producto) => producto.id)).toEqual(perfumes);
  });

  it("un combo con un perfume inactivo no llega, y los demás combos sí; la vista previa tampoco lo muestra", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const completo = await tresPerfumes(clienta);
    const incompleto = await tresPerfumes(clienta);
    const sitio = await sitioDeDecants(clienta, [combos([combo(incompleto, { nombre: "Se desactiva uno" }), combo(completo, { nombre: "Completo" })])], { publicado: true });
    await payload.update({ collection: "productos", id: incompleto[1]!, data: { activo: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(seccion(await publicado(clienta), "decantsCombos")?.combos.map((c) => c.nombre)).toEqual(["Completo"]);
    expect(seccion(await vistaPrevia(clienta, sitio, titular), "decantsCombos")?.combos.map((c) => c.nombre)).toEqual(["Completo"]);
  });

  it("un perfume de otro cliente guardado saltando la regla de los productos no llega: el combo no sale ni lleva nada del otro cliente", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const propios = await tresPerfumes(clienta);
    const ajeno = await crearProducto(await crearClienta(), { nombre: "Perfume de otro cliente", casa: "Casa ajena" });
    const sitio = await sitioDeDecants(clienta, [combos([combo(propios)])]);
    const secciones = await seccionesDe(sitio);
    secciones[secciones.length - 1] = combos([combo([...propios.slice(0, 2), ajeno.id])]);
    // Un dato corrupto: la regla de los productos de cada guardado lo rechazaría, así que se guarda sin ella.
    await sinElHook(productosDeLaClientaDelSitio, () =>
      enElMolde(() => payload.update({ collection: "sitios", id: sitio.id, data: { secciones } as never, draft: true, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA })),
    );

    const previa = await vistaPrevia(clienta, sitio, titular);

    expect(seccion(previa, "decantsCombos")?.combos).toEqual([]);
    expect(JSON.stringify(previa)).not.toContain("Perfume de otro cliente");
  });

  it("sin ningún combo que entregar la sección llega con la lista vacía, el sitio sigue siendo válido y la vista previa avisa", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const perfumes = await tresPerfumes(clienta);
    const sitio = await sitioDeDecants(clienta, [combos([combo(perfumes)])], { publicado: true });
    await payload.update({ collection: "productos", id: perfumes[0]!, data: { activo: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(seccion(await publicado(clienta), "decantsCombos")?.combos).toEqual([]);
    const previa = await vistaPrevia(clienta, sitio, titular);
    expect(seccion(previa, "decantsCombos")?.combos).toEqual([]);
    expect(previa.avisos).toContain("«Combos» no muestra nada: todos tienen algún perfume inactivo.");
  });

  it("sin ese problema la vista previa no avisa nada de los combos", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDeDecants(clienta, [combos([combo(await tresPerfumes(clienta))])], { publicado: true });

    expect((await vistaPrevia(clienta, sitio, titular)).avisos ?? []).not.toContain("«Combos» no muestra nada: todos tienen algún perfume inactivo.");
  });

  it("los perfumes de un combo se buscan aunque el sitio no tenga catálogo ni promociones: sin esas secciones, solo los elegidos", async () => {
    const clienta = await crearClienta();
    const perfumes = await tresPerfumes(clienta);
    await crearProducto(clienta, { nombre: "Otro, que ningún combo elige" });
    await sitioDeDecants(clienta, [combos([combo(perfumes)])], { publicado: true });

    expect(seccion(await publicado(clienta), "decantsCombos")?.combos[0]?.productos.map((producto) => producto.id)).toEqual(perfumes);
  });
});

describe("D22 en todo el sitio: si el catálogo oculta lo que no tiene precio, las demás secciones también", () => {
  /** Tres perfumes: el primero con una presentación sin precio y otra con precio y promoción, el segundo solo sin precio, el tercero con precio. */
  async function perfumesParaD22(clienta: Clienta): Promise<number[]> {
    return tresPerfumes(clienta, [
      { presentaciones: [SIN_PRECIO, { etiqueta: "frasco de 100 ml", precio: { monto: 90000, desde: false, promocional: 80000 } }] },
      { presentaciones: [SIN_PRECIO] },
      { presentaciones: [CON_PRECIO] },
    ]);
  }

  it("con ocultar, en un molde que lo declara, las promociones y los combos no muestran la presentación sin precio ni el perfume que no tiene ninguna con precio", async () => {
    const clienta = await crearClienta();
    const perfumes = await perfumesParaD22(clienta);
    await sitioDeDecants(clienta, [catalogo({ presentacionesSinPrecio: "ocultar" }), promociones(), combos([combo(perfumes, { nombre: "Con uno sin precio" })])], { publicado: true });

    const contenido = await conD22EnTodoElSitio(() => publicado(clienta));

    expect(seccion(contenido, "promociones")?.productos.map((producto) => [producto.id, producto.presentaciones.map((p) => p.etiqueta)])).toEqual([
      [perfumes[0], ["frasco de 100 ml"]],
    ]);
    // El combo lleva un perfume que no tiene ninguna presentación con precio: no llega.
    expect(seccion(contenido, "decantsCombos")?.combos).toEqual([]);
  });

  it("con ocultar, un combo con perfumes que tienen alguna presentación con precio llega, solo con esas presentaciones", async () => {
    const clienta = await crearClienta();
    const perfumes = await tresPerfumes(clienta, [{ presentaciones: [SIN_PRECIO, CON_PRECIO] }, { presentaciones: [CON_PRECIO] }, { presentaciones: [CON_PRECIO, SIN_PRECIO] }]);
    await sitioDeDecants(clienta, [catalogo({ presentacionesSinPrecio: "ocultar" }), combos([combo(perfumes)])], { publicado: true });

    const entregado = seccion(await conD22EnTodoElSitio(() => publicado(clienta)), "decantsCombos");

    expect(entregado?.combos[0]?.productos.map((producto) => producto.presentaciones.map((p) => p.etiqueta))).toEqual([["decant de 5 ml"], ["decant de 5 ml"], ["decant de 5 ml"]]);
  });

  it("con ocultar, un combo sin monto no llega, ni publicado ni en la vista previa; los demás sí, y la vista previa avisa", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const perfumes = await tresPerfumes(clienta);
    const sitio = await sitioDeDecants(
      clienta,
      [catalogo({ presentacionesSinPrecio: "ocultar" }), combos([combo(perfumes, { nombre: "Sin monto", precio: { monto: null, desde: false } }), combo(perfumes, { nombre: "Con monto" })])],
      { publicado: true },
    );

    expect(seccion(await conD22EnTodoElSitio(() => publicado(clienta)), "decantsCombos")?.combos.map((c) => c.nombre)).toEqual(["Con monto"]);
    const previa = await conD22EnTodoElSitio(() => vistaPrevia(clienta, sitio, titular));
    expect(seccion(previa, "decantsCombos")?.combos.map((c) => c.nombre)).toEqual(["Con monto"]);
    expect(previa.avisos).toContain("«Combos» no muestra los combos que todavía no tienen precio.");
  });

  it("con ocultar y ningún combo con monto, la sección llega con la lista vacía y la vista previa avisa del precio, no de un perfume inactivo", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const perfumes = await tresPerfumes(clienta);
    const sitio = await sitioDeDecants(clienta, [catalogo({ presentacionesSinPrecio: "ocultar" }), combos([combo(perfumes, { precio: { monto: null, desde: false } })])], { publicado: true });

    expect(seccion(await conD22EnTodoElSitio(() => publicado(clienta)), "decantsCombos")?.combos).toEqual([]);
    const previa = await conD22EnTodoElSitio(() => vistaPrevia(clienta, sitio, titular));
    expect(previa.avisos).toContain("«Combos» no muestra los combos que todavía no tienen precio.");
    expect(previa.avisos).not.toContain("«Combos» no muestra nada: todos tienen algún perfume inactivo.");
  });

  it("con a consultar, un combo sin monto llega como siempre (monto nulo) y la vista previa no avisa del precio", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const perfumes = await tresPerfumes(clienta);
    const sitio = await sitioDeDecants(clienta, [catalogo({ presentacionesSinPrecio: "aConsultar" }), combos([combo(perfumes, { precio: { monto: null, desde: false } })])], { publicado: true });

    const entregado = seccion(await conD22EnTodoElSitio(() => publicado(clienta)), "decantsCombos");
    expect(entregado?.combos.map((c) => c.precio.monto)).toEqual([null]);
    expect((await conD22EnTodoElSitio(() => vistaPrevia(clienta, sitio, titular))).avisos ?? []).not.toContain("«Combos» no muestra los combos que todavía no tienen precio.");
  });

  it("un molde que no declara D22 deja llegar un combo sin monto aunque el catálogo diga ocultar", async () => {
    const clienta = await crearClienta();
    const perfumes = await tresPerfumes(clienta);
    await sitioDeDecants(clienta, [catalogo({ presentacionesSinPrecio: "ocultar" }), combos([combo(perfumes, { precio: { monto: null, desde: false } })])], { publicado: true });

    expect(seccion(await publicado(clienta), "decantsCombos")?.combos.map((c) => c.precio.monto)).toEqual([null]);
  });

  it("con a consultar, igual que antes: todo llega, también lo que no tiene precio", async () => {
    const clienta = await crearClienta();
    const perfumes = await perfumesParaD22(clienta);
    await sitioDeDecants(clienta, [catalogo({ presentacionesSinPrecio: "aConsultar" }), promociones(), combos([combo(perfumes, { nombre: "Con uno sin precio" })])], { publicado: true });

    const contenido = await publicado(clienta);

    expect(seccion(contenido, "promociones")?.productos[0]?.presentaciones.map((p) => p.etiqueta)).toEqual(["decant de 10 ml", "frasco de 100 ml"]);
    expect(seccion(contenido, "decantsCombos")?.combos.map((c) => c.nombre)).toEqual(["Con uno sin precio"]);
  });

  it("un sitio sin catálogo no oculta nada: lo decide el catálogo", async () => {
    const clienta = await crearClienta();
    const perfumes = await perfumesParaD22(clienta);
    await sitioDeDecants(clienta, [combos([combo(perfumes)])], { publicado: true });

    expect(seccion(await publicado(clienta), "decantsCombos")?.combos).toHaveLength(1);
  });

  it("la vista previa y lo publicado dicen lo mismo", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const perfumes = await perfumesParaD22(clienta);
    const sitio = await sitioDeDecants(clienta, [catalogo({ presentacionesSinPrecio: "ocultar" }), promociones(), combos([combo(perfumes)])], { publicado: true });

    const previa = await conD22EnTodoElSitio(() => vistaPrevia(clienta, sitio, titular));

    expect(seccion(previa, "promociones")?.productos.map((producto) => producto.presentaciones.map((p) => p.etiqueta))).toEqual([["frasco de 100 ml"]]);
    expect(seccion(previa, "decantsCombos")?.combos).toEqual([]);
  });

  it("el catálogo oculto con ocultar decide igual: es lo que el sitio guardó", async () => {
    const clienta = await crearClienta();
    const perfumes = await perfumesParaD22(clienta);
    await sitioDeDecants(clienta, [catalogo({ presentacionesSinPrecio: "ocultar", visible: false }), promociones(), combos([combo(perfumes)])], { publicado: true });

    const contenido = await conD22EnTodoElSitio(() => publicado(clienta));

    expect(seccion(contenido, "promociones")?.productos.map((producto) => producto.presentaciones.map((p) => p.etiqueta))).toEqual([["frasco de 100 ml"]]);
    expect(seccion(contenido, "decantsCombos")?.combos).toEqual([]);
  });

  it("un molde que no declara D22 (como el de prueba, sin encenderlo) deja a ocultar solo en el catálogo: las promociones y los combos traen todo", async () => {
    const clienta = await crearClienta();
    const perfumes = await perfumesParaD22(clienta);
    await sitioDeDecants(clienta, [catalogo({ presentacionesSinPrecio: "ocultar" }), promociones(), combos([combo(perfumes, { nombre: "Con uno sin precio" })])], { publicado: true });

    const contenido = await publicado(clienta);

    expect(seccion(contenido, "promociones")?.productos[0]?.presentaciones.map((p) => p.etiqueta)).toEqual(["decant de 10 ml", "frasco de 100 ml"]);
    expect(seccion(contenido, "decantsCombos")?.combos.map((c) => c.nombre)).toEqual(["Con uno sin precio"]);
  });

  it("en un sitio de perfumes con ocultar, los destacados y las promociones siguen entregando las presentaciones sin precio; el catálogo, no", async () => {
    const clienta = await crearClienta();
    const [conPromocion, sinPrecio, conPrecio] = await perfumesParaD22(clienta);
    const delMolde = { catalogo: VARIANTES.catalogo, destacados: VARIANTES.destacados, promociones: VARIANTES.promociones } as Molde["tipos"];
    const base = await contenidoMinimoDeMarcaPersonal(clienta);
    const [portada, proposito, , faq] = base["secciones"] as Seccion[];
    await conLosTiposEnElMolde("perfumes", delMolde, () =>
      crearSitio(clienta, {
        publicado: true,
        datos: {
          ...base,
          molde: "perfumes",
          paleta: "azahar",
          secciones: [
            portada,
            proposito,
            faq,
            catalogo({ presentacionesSinPrecio: "ocultar" }),
            { blockType: "destacados", variante: "tira", visible: true, titulo: "Los más pedidos", productos: [conPromocion, sinPrecio, conPrecio], ...CONSULTA, mensajeDeConsulta: "Hola, quiero {producto}.", textos: { consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" } },
            promociones(),
          ],
        },
      }),
    );

    const contenido = ContenidoDeSitioSchema.parse(
      await (await conLosTiposEnElMolde("perfumes", delMolde, () => pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } }))).json(),
    );
    const destacados = contenido.secciones.find((candidata): candidata is SeccionDe<"destacados"> => candidata.tipo === "destacados");
    const delCatalogo = contenido.secciones.find((candidata): candidata is SeccionDe<"catalogo"> => candidata.tipo === "catalogo");

    expect(destacados?.productos.map((producto) => producto.id)).toEqual([conPromocion, sinPrecio, conPrecio]);
    expect(destacados?.productos[0]?.presentaciones.map((p) => p.etiqueta)).toEqual(["decant de 10 ml", "frasco de 100 ml"]);
    expect(seccion(contenido, "promociones")?.productos[0]?.presentaciones.map((p) => p.etiqueta)).toEqual(["decant de 10 ml", "frasco de 100 ml"]);
    // El catálogo sigue con su opción: sin el perfume que no tiene ninguna presentación con precio.
    expect(delCatalogo?.productos.map((producto) => producto.id).sort()).toEqual([conPromocion, conPrecio].sort());
  });

  it("el producto estrella del lujo también: en un molde que lo declara, el producto sin precio llega nulo; en uno que no, llega", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const [, sinPrecio] = await perfumesParaD22(clienta);
    const material = MOLDES.decants.material?.productoEstrella?.[0];
    const estrella = {
      blockType: "productoEstrella",
      variante: "secuencia",
      visible: true,
      titulo: "El perfume del mes",
      producto: sinPrecio,
      material,
      momentos: [{ titulo: "Salida", texto: "Lo primero que se siente." }, { titulo: "Fondo", texto: "Lo que queda." }],
      boton: { texto: "Consultar", accion: { tipo: "whatsapp", mensaje: "Hola" } },
    };
    const sitio = await sitioDeDecants(clienta, [catalogo({ presentacionesSinPrecio: "ocultar" }), estrella]);
    const delEstrella = (contenido: ContenidoDeSitio) => contenido.secciones.find((candidata): candidata is SeccionDe<"productoEstrella"> => candidata.tipo === "productoEstrella");

    expect(delEstrella(await vistaPrevia(clienta, sitio, titular))?.producto?.id).toBe(sinPrecio);
    expect(delEstrella(await conD22EnTodoElSitio(() => vistaPrevia(clienta, sitio, titular)))?.producto).toBeNull();
  });
});

describe("«Cómo pedir»", () => {
  it("con tres pasos se publica y llega con sus datos y los rótulos de sus filas", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDeDecants(clienta, [comoPedir({ mediosDePago: "Efectivo o transferencia." })], { publicado: false });

    const respuesta = await enElMolde(() => publicar(titular, sitio));

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    expect(seccion(await publicado(clienta), "decantsComoPedir")).toMatchObject({
      pasos: [1, 2, 3].map((n) => ({ titulo: `Paso ${n}`, texto: `Lo que pasa en el paso ${n}.` })),
      mediosDePago: "Efectivo o transferencia.",
      zonaDeEntrega: null,
      textos: { mediosDePago: "Cómo se paga", zonaDeEntrega: "Dónde entregamos" },
      boton: null,
    });
  });

  it.each([
    ["dos", 2],
    ["cuatro", 4],
    ["ninguno", 0],
  ])("con %s pasos no se publica, y no cambia nada", async (_nombre, cuantos) => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDeDecants(clienta, [comoPedir()]);
    const lugar = (await seccionesDe(sitio)).length - 1;
    const secciones = await seccionesDe(sitio);
    secciones[lugar] = comoPedir({ pasos: Array.from({ length: cuantos }, (_, n) => ({ titulo: `Paso ${n + 1}`, texto: "Texto." })) });

    const respuesta = await enElMolde(() => publicar(titular, sitio, { secciones }));

    expect(respuesta.status).toBe(400);
    const errores = await erroresDe(respuesta);
    expect(errores.map((error) => error.path)).toContain(`secciones.${lugar}.pasos`);
  });

  it("unos pasos ocultos a medio cargar no impiden publicar el resto", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDeDecants(clienta, [comoPedir({ visible: false, pasos: [{ titulo: "Uno", texto: "Solo el primero." }] })]);

    const respuesta = await enElMolde(() => publicar(titular, sitio));

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });
});

describe("«Qué es un decant»", () => {
  it("en fotoYExplicacion sin foto no se publica, con el mensaje de la foto que falta; en definicion, sí", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sinFoto = await sitioDeDecants(clienta, [queEs({ variante: "fotoYExplicacion" })]);
    const lugar = (await seccionesDe(sinFoto)).length - 1;

    await esperarRechazo(sinFoto, () => enElMolde(() => publicar(titular, sinFoto)), [{ path: `secciones.${lugar}.imagen`, message: "Falta la foto en «Qué es un decant»." }]);

    const otra = await crearClienta();
    const conDefinicion = await sitioDeDecants(otra, [queEs({ variante: "definicion" })]);
    const titularDeOtra = await crearDuena(otra);
    const respuesta = await enElMolde(() => publicar(titularDeOtra, conDefinicion));
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });

  it("en fotoYExplicacion con una foto real se publica y llega con la foto; en definicion, la foto guardada no llega", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const foto = await subirMedio(clienta, "La botella y el decant");
    const sitio = await sitioDeDecants(clienta, [queEs({ variante: "fotoYExplicacion", imagen: foto.id, leyenda: "El decant junto a la botella." })]);

    const respuesta = await enElMolde(() => publicar(titular, sitio));

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    expect(seccion(await publicado(clienta), "decantsQueEs")).toMatchObject({ variante: "fotoYExplicacion", imagen: { textoAlternativo: "La botella y el decant" }, leyenda: "El decant junto a la botella." });

    const secciones = await seccionesDe(sitio);
    secciones[secciones.length - 1] = queEs({ variante: "definicion", imagen: foto.id });
    expect((await enElMolde(() => publicar(titular, sitio, { secciones }))).status).toBe(200);
    expect(seccion(await publicado(clienta), "decantsQueEs")).toMatchObject({ variante: "definicion", imagen: null });
  });

  it("oculta y sin foto, en fotoYExplicacion, no frena la publicación del resto", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioDeDecants(clienta, [queEs({ variante: "fotoYExplicacion", visible: false })]);

    const respuesta = await enElMolde(() => publicar(titular, sitio));

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });
});

/** Cada campo de foto de los bloques de decants, con la ruta de un documento que lo usa. */
function camposDeFotoDe(campos: Field[], prefijo = ""): string[] {
  return campos.flatMap((campo): string[] => {
    if (!("name" in campo) || !campo.name) return [];
    const ruta = prefijo === "" ? campo.name : `${prefijo}.${campo.name}`;
    if (campo.type === "upload") return [ruta];
    if (campo.type === "group" || campo.type === "array") return camposDeFotoDe(campo.fields, ruta);
    return [];
  });
}

describe("ninguna foto ilustrativa en una exclusiva de decants al publicar (la regla de la tarea 3 las cubre)", () => {
  it("las fotos de las tres secciones son las de «Qué es un decant» y las de cada combo: quien sume otra foto suma su caso acá", () => {
    const fotos = TIPOS_DE_DECANTS.flatMap((tipo) => camposDeFotoDe(BLOQUES.find((bloque) => bloque.slug === tipo)!.fields).map((ruta) => `${tipo}.${ruta}`));

    expect(fotos.sort()).toEqual(["decantsCombos.combos.imagen", "decantsQueEs.imagen"]);
  });

  it("la foto de «Qué es un decant» marcada como ilustrativa no se publica, con el nombre de la sección", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const marcada = await subirMedio(clienta, "Frasco generado", { esIlustrativa: true });
    const sitio = await sitioDeDecants(clienta, [queEs({ variante: "fotoYExplicacion", imagen: marcada.id })]);
    const lugar = (await seccionesDe(sitio)).length - 1;

    await esperarRechazo(sitio, () => enElMolde(() => publicar(titular, sitio)), [
      { path: `secciones.${lugar}.imagen`, message: "«Qué es un decant» usa una foto ilustrativa. Las ilustrativas van solo como foto de un producto." },
    ]);
  });

  it("también en definicion (donde no se dibuja) y con la sección oculta: la foto guardada cuenta", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const marcada = await subirMedio(clienta, "Frasco generado", { esIlustrativa: true });
    const sitio = await sitioDeDecants(clienta, [queEs({ variante: "definicion", visible: false, imagen: marcada.id })]);
    const lugar = (await seccionesDe(sitio)).length - 1;

    await esperarRechazo(sitio, () => enElMolde(() => publicar(titular, sitio)), [
      { path: `secciones.${lugar}.imagen`, message: "«Qué es un decant» usa una foto ilustrativa. Las ilustrativas van solo como foto de un producto." },
    ]);
  });

  it("la foto de un combo marcada como ilustrativa no se publica, con el nombre de la sección y la ruta del combo", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const marcada = await subirMedio(clienta, "Combo generado", { esIlustrativa: true });
    const sitio = await sitioDeDecants(clienta, [combos([combo(await tresPerfumes(clienta)), combo(await tresPerfumes(clienta), { imagen: marcada.id })])]);
    const lugar = (await seccionesDe(sitio)).length - 1;

    await esperarRechazo(sitio, () => enElMolde(() => publicar(titular, sitio)), [
      { path: `secciones.${lugar}.combos.1.imagen`, message: "«Combos» usa una foto ilustrativa. Las ilustrativas van solo como foto de un producto." },
    ]);
  });

  it("con fotos reales en las tres, se publican: la regla no frena lo que no está marcado", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const real = await subirMedio(clienta, "Foto real");
    const sitio = await sitioDeDecants(clienta, [
      queEs({ variante: "fotoYExplicacion", imagen: real.id }),
      comoPedir(),
      combos([combo(await tresPerfumes(clienta), { imagen: real.id })]),
    ]);

    const respuesta = await enElMolde(() => publicar(titular, sitio));

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });
});

describe("los textos que pide un molde con «Combos»", () => {
  const SIN_TEXTOS = { textosDePrecios: { desde: "", aConsultar: "", promocionHasta: "" }, textosDeFotos: { ilustrativa: "", ilustrativaDetalle: "" } };

  it("un molde que ofrece «Combos» pide los textos de los precios y los de las fotos ilustrativas; sin «Combos», un sitio sin precios no los pide", async () => {
    const sinCombos = await crearClienta();
    const sitioSinCombos = await crearSitio(sinCombos, { publicado: false, datos: SIN_TEXTOS });
    const conCombos = await crearClienta();
    const sitioConCombos = await crearSitio(conCombos, { publicado: false, datos: SIN_TEXTOS });

    const sin = await publicar(await crearDuena(sinCombos), sitioSinCombos);
    const con = await conLosTiposEnElMolde("sabrina", { decantsCombos: VARIANTES.decantsCombos } as Molde["tipos"], async () =>
      publicar(await crearDuena(conCombos), sitioConCombos),
    );

    expect(sin.status, await sin.clone().text()).toBe(200);
    expect(con.status).toBe(400);
    expect((await erroresDe(con)).map((error) => error.path)).toEqual(
      expect.arrayContaining(["textosDePrecios.desde", "textosDePrecios.aConsultar", "textosDePrecios.promocionHasta", "textosDeFotos.ilustrativa", "textosDeFotos.ilustrativaDetalle"]),
    );
  });
});
