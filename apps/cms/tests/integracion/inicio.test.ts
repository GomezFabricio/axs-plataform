import type { AdminViewServerProps, Payload } from "payload";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { resumenDeLaClienta, ultimosCambios } from "@/panel/datos/inicio";
import { Inicio } from "@/panel/vistas/Inicio";
import { InicioDeAxs } from "@/panel/vistas/InicioDeAxs";
import { ListaDeClientas } from "@/panel/vistas/ListaDeClientas";
import { ResumenDeLaClienta } from "@/panel/vistas/ResumenDeLaClienta";
import { EncabezadoDeLaVista } from "@/panel/vistas/EncabezadoDeLaVista";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { seedSabrina } from "@/seed/sabrina";
import type { Clienta, Sitio } from "@/payload-types";
import {
  comoUsuarioDeTest,
  contenidoMinimoDeMarcaPersonal,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearSitio,
  marcarParaCambiarLaClave,
  obtenerPayloadDeTest,
  peticionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { elegirEspacioDe } from "../soporte/http";

/**
 * El inicio del panel (tarea 18): lo que lee (`ultimosCambios`, `resumenDeLaClienta`, con el acceso de
 * quien mira) y lo que dibuja `Inicio` según el espacio. Es presentación: lo que cada persona puede leer
 * lo siguen decidiendo las reglas de acceso; el espacio solo elige qué inicio. Las vistas se llaman con
 * `next/navigation` simulado, que lanza como lo hace Next al redirigir o no encontrar.
 */

vi.mock("next/navigation", () => ({
  redirect: (destino: string): never => {
    throw new Error(`redirect:${destino}`);
  },
  notFound: (): never => {
    throw new Error("notFound");
  },
}));
// Las vistas importan ganchos de Payload que no hacen falta para decidir qué se dibuja.
vi.mock("@payloadcms/ui", () => ({ SetStepNav: () => null, usePreferences: () => ({ setPreference: () => undefined }) }));

let payload: Payload;
let sabrina: Clienta;
let duenoDeAxs: UsuarioDeTest;
let duenaDeSabrina: UsuarioDeTest;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  await seedSabrina(payload);
  const { docs } = await payload.find({
    collection: "clientas",
    where: { slug: { equals: "sabrina" } },
    limit: 1,
    overrideAccess: true,
  });
  sabrina = docs[0]!;
  await payload.update({
    collection: "clientas",
    id: sabrina.id,
    data: { dominio: "sabrinabaez.com" },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  duenoDeAxs = await crearAdministradorAxs();
  duenaDeSabrina = await crearDuena(sabrina);
  // Con el nombre ya guardado: la petición de una persona lleva su documento tal como estaba al armarla.
  duenoDeAxs = comoUsuarioDeTest(
    await payload.update({ collection: "usuarios", id: duenoDeAxs.id, data: { nombre: "Fabricio" }, overrideAccess: true, user: ACTOR_DE_SISTEMA }),
  );
});

/** El documento del sitio de Sabrina en `sitios`, tal como se guardó (`depth: 0`), con su última versión. */
async function sitioDeSabrina(): Promise<Sitio> {
  const { docs } = await payload.find({
    collection: "sitios",
    where: { clienta: { equals: sabrina.id } },
    draft: true,
    depth: 0,
    limit: 1,
    overrideAccess: true,
  });
  return docs[0]!;
}

/** Una persona de Axs con alcance `todas` y un perfil con esos permisos. */
async function personaDeAxsCon(...permisos: Parameters<typeof crearPerfil>[0]["permisos"]): Promise<UsuarioDeTest> {
  return crearPersona({ tipo: "axs", alcance: "todas", perfiles: [await crearPerfil({ tipo: "axs", permisos })] });
}

/** Una persona de Sabrina con un perfil armado para el test, sin el resto de los permisos de una Editora. */
async function personaDeSabrinaCon(...permisos: Parameters<typeof crearPerfil>[0]["permisos"]): Promise<UsuarioDeTest> {
  return crearPersona({ tipo: "clienta", clientas: [sabrina], perfiles: [await crearPerfil({ tipo: "clienta", permisos })] });
}

/** Una entrada del registro como la escribe el sistema, con la fecha que se pida. */
async function anotarEntrada(datos: {
  accion: "perfilCreado" | "perfilesDePersona" | "claveProvisoria";
  fecha: string;
  autor?: UsuarioDeTest;
  persona?: UsuarioDeTest;
  nombreDelPerfil?: string;
  porSistema?: boolean;
}): Promise<number> {
  const entrada = await payload.create({
    collection: "cambios-de-acceso",
    data: {
      accion: datos.accion,
      createdAt: datos.fecha,
      ...(datos.autor ? { autor: datos.autor.id, correoDelAutor: datos.autor.email } : {}),
      ...(datos.persona ? { persona: datos.persona.id, correoDeLaPersona: datos.persona.email } : {}),
      ...(datos.nombreDelPerfil ? { nombreDelPerfil: datos.nombreDelPerfil } : {}),
      ...(datos.porSistema ? { porSistema: true } : {}),
    },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  return entrada.id;
}

describe("ultimosCambios", () => {
  it("trae los últimos tres, el más nuevo primero", async () => {
    const ids = [
      await anotarEntrada({ accion: "perfilCreado", fecha: "2098-01-01T12:00:00.000Z", autor: duenoDeAxs, nombreDelPerfil: "Uno" }),
      await anotarEntrada({ accion: "perfilCreado", fecha: "2098-01-04T12:00:00.000Z", autor: duenoDeAxs, nombreDelPerfil: "Cuatro" }),
      await anotarEntrada({ accion: "perfilCreado", fecha: "2098-01-02T12:00:00.000Z", autor: duenoDeAxs, nombreDelPerfil: "Dos" }),
      await anotarEntrada({ accion: "perfilCreado", fecha: "2098-01-03T12:00:00.000Z", autor: duenoDeAxs, nombreDelPerfil: "Tres" }),
    ];

    const cambios = await ultimosCambios(await peticionDe(duenoDeAxs), 3);

    // El más nuevo primero, y solo tres: queda afuera el más viejo. Sus fechas son de 2098, más nuevas que lo que anota cualquier otra cosa.
    expect(cambios.map((cambio) => cambio.id)).toEqual([ids[1], ids[3], ids[2]]);
    expect(cambios.map((cambio) => cambio.frase)).toEqual([
      "Fabricio creó el perfil Cuatro",
      "Fabricio creó el perfil Tres",
      "Fabricio creó el perfil Dos",
    ]);
    expect(cambios[0]?.creado).toBe("2098-01-04T12:00:00.000Z");
  });

  it("cuenta quién, a quién y qué: el nombre de las personas, o su correo si no tienen", async () => {
    const lucia = await personaDeSabrinaCon("fotos.ver");
    await anotarEntrada({ accion: "claveProvisoria", fecha: "2099-01-01T12:00:00.000Z", autor: duenoDeAxs, persona: lucia });
    await anotarEntrada({ accion: "perfilesDePersona", fecha: "2099-01-02T12:00:00.000Z", porSistema: true, persona: duenoDeAxs });

    const [delSistema, deFabricio] = await ultimosCambios(await peticionDe(duenoDeAxs), 2);

    expect(deFabricio?.frase).toBe(`Fabricio restableció la contraseña de ${lucia.email}`);
    expect(delSistema?.frase).toBe("El sistema cambió los perfiles de Fabricio");
  });

  it("sin registro.ver no trae nada, aunque haya cambios", async () => {
    const sinRegistro = await personaDeAxsCon("clientas.ver", "personas.ver");

    expect(await ultimosCambios(await peticionDe(sinRegistro), 3)).toEqual([]);
    expect((await ultimosCambios(await peticionDe(duenoDeAxs), 3)).length).toBe(3);
  });

  it("una Dueña de clienta no lee el registro de Axs", async () => {
    expect(await ultimosCambios(await peticionDe(duenaDeSabrina), 3)).toEqual([]);
  });

  it("sin persona (sin sesión) no trae nada", async () => {
    const req = await peticionDe(duenoDeAxs);
    req.user = null;

    expect(await ultimosCambios(req, 3)).toEqual([]);
  });
});

describe("resumenDeLaClienta", () => {
  it("de la Dueña trae su clienta, el sitio con su editor y última edición, y la primera foto que usa", async () => {
    const sitio = await sitioDeSabrina();
    const portada = sitio.secciones?.find((seccion) => seccion.blockType === "sabrinaHero");
    const idDeLaFoto = portada?.blockType === "sabrinaHero" ? (portada.escenas?.[0]?.imagen as number) : -1;
    const foto = await payload.findByID({ collection: "medios", id: idDeLaFoto, depth: 0, overrideAccess: true });

    const resumen = await resumenDeLaClienta(await peticionDe(duenaDeSabrina));

    expect(resumen?.clienta).toEqual({ id: sabrina.id, nombre: sabrina.nombre, activa: true, dominio: "sabrinabaez.com", slug: "sabrina" });
    expect(resumen?.sitio).toEqual({
      ruta: `/admin/collections/sitios/${sitio.id}`,
      actualizado: sitio.updatedAt,
      molde: "sabrina",
      foto: { url: `/api/medios/file/${foto.filename}`, texto: foto.textoAlternativo },
    });
  });

  it("de alguien de Axs en el espacio de la clienta es el mismo resumen", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: sabrina.id });

    const deAxs = await resumenDeLaClienta(await peticionDe(duenoDeAxs));
    const deLaDuena = await resumenDeLaClienta(await peticionDe(duenaDeSabrina));

    expect(deAxs).toEqual(deLaDuena);
  });

  it("el resumen ofrece los atajos de quien puede editar el sitio", async () => {
    const editor = `/admin/collections/sitios/${(await sitioDeSabrina()).id}`;

    const resumen = await resumenDeLaClienta(await peticionDe(duenaDeSabrina));

    expect(resumen?.atajos.map((atajo) => [atajo.etiqueta, atajo.ruta])).toEqual([
      ["Cambiar la portada", `${editor}?parte=secciones`],
      ["Ordenar las secciones", `${editor}?parte=secciones`],
      ["Actualizar WhatsApp y enlaces", `${editor}?parte=contacto`],
      ["Cambiar los colores", `${editor}?parte=colores`],
      // La Titular sube fotos y videos.
      ["Subir fotos o videos", "/admin/fotos-y-videos"],
    ]);
  });

  it("a quien solo ve el sitio no le ofrece editar", async () => {
    const soloVer = await personaDeSabrinaCon("sitio.ver", "fotos.ver", "fotos.subir");

    const resumen = await resumenDeLaClienta(await peticionDe(soloVer));

    expect(resumen?.sitio).not.toBeNull();
    expect(resumen?.atajos.map((atajo) => atajo.etiqueta)).toEqual(["Subir fotos"]);
  });

  it("subir se ofrece también con solo videos.subir (y lo dice), y sin ninguno de los dos no", async () => {
    const conVideos = await personaDeSabrinaCon("videos.ver", "videos.subir");
    const sinSubir = await personaDeSabrinaCon("fotos.ver", "videos.ver");

    expect((await resumenDeLaClienta(await peticionDe(conVideos)))?.atajos.map((atajo) => atajo.etiqueta)).toEqual(["Subir videos"]);
    expect((await resumenDeLaClienta(await peticionDe(sinSubir)))?.atajos).toEqual([]);
  });

  it("en el espacio Axs no hay resumen", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });

    expect(await resumenDeLaClienta(await peticionDe(duenoDeAxs))).toBeNull();
  });

  it("una Editora sin sitio.ver recibe el resumen sin el sitio", async () => {
    const sinSitio = await personaDeSabrinaCon("fotos.ver", "fotos.subir");

    const resumen = await resumenDeLaClienta(await peticionDe(sinSitio));

    expect(resumen?.clienta.nombre).toBe(sabrina.nombre);
    expect(resumen?.sitio).toBeNull();
  });

  it("quien ve el sitio pero no las fotos recibe el sitio sin foto", async () => {
    const sinFotos = await personaDeSabrinaCon("sitio.ver");

    const resumen = await resumenDeLaClienta(await peticionDe(sinFotos));

    expect(resumen?.sitio?.ruta).toBe(`/admin/collections/sitios/${(await sitioDeSabrina()).id}`);
    expect(resumen?.sitio?.foto).toBeNull();
  });

  it("una clienta sin sitio recibe el resumen sin el sitio", async () => {
    const otra = await crearClienta({ nombre: "Otra clienta" });
    const duena = await crearDuena(otra);

    const resumen = await resumenDeLaClienta(await peticionDe(duena));

    // Sin sitio no hay atajos al editor: queda el de subir, que la Titular puede usar.
    expect(resumen).toEqual({
      clienta: { id: otra.id, nombre: "Otra clienta", activa: true, dominio: null, slug: otra.slug },
      sitio: null,
      atajos: [expect.objectContaining({ etiqueta: "Subir fotos o videos", ruta: "/admin/fotos-y-videos" })],
      // Sin sitio no hay nada que publicar: ni tarjeta de «Primeros pasos».
      primerosPasos: null,
    });
  });

  it("sin sesión no hay resumen", async () => {
    const req = await peticionDe(duenaDeSabrina);
    req.user = null;

    expect(await resumenDeLaClienta(req)).toBeNull();
  });
});

type Elementos = ReactElement<Record<string, unknown>>[];

/** Todos los elementos del árbol, en orden. */
function elementos(nodo: ReactNode): Elementos {
  if (Array.isArray(nodo)) return nodo.flatMap(elementos);
  if (typeof nodo !== "object" || nodo === null || !("props" in nodo)) return [];
  const elemento = nodo as ReactElement<{ children?: ReactNode }>;
  return [elemento as ReactElement<Record<string, unknown>>, ...elementos(elemento.props.children)];
}

/** Todo el texto del árbol, en orden. */
function textosDe(nodo: ReactNode): string[] {
  if (typeof nodo === "string" || typeof nodo === "number") return [String(nodo)];
  if (Array.isArray(nodo)) return nodo.flatMap(textosDe);
  if (typeof nodo !== "object" || nodo === null || !("props" in nodo)) return [];
  return textosDe((nodo as ReactElement<{ children?: ReactNode }>).props.children);
}

/** Lo que dibuja `Inicio` para esa persona: el inicio que eligió según el espacio, ya armado. */
async function verInicio(usuario: UsuarioDeTest): Promise<{ vista: ReactElement; arbol: Elementos; textos: string[] }> {
  const req = await peticionDe(usuario);
  const props = { initPageResult: { req }, params: {}, searchParams: {} } as unknown as AdminViewServerProps;
  const vista = (await Inicio(props)) as ReactElement;
  const hijo = elementos(vista).find((elemento) => elemento.type === InicioDeAxs || elemento.type === ResumenDeLaClienta);
  if (!hijo) throw new Error("Inicio no dibujó ni el inicio de Axs ni el resumen de la clienta");
  const armado = (await (hijo.type as (props: unknown) => Promise<ReactElement>)(hijo.props)) as ReactElement;
  return { vista: hijo, arbol: elementos(armado), textos: textosDe(armado) };
}

/** El título que la vista le pasa a su encabezado. */
const tituloDe = (arbol: Elementos): unknown => arbol.find((elemento) => elemento.type === EncabezadoDeLaVista)?.props["titulo"];
const hayEnlace = (arbol: Elementos, href: string): boolean => arbol.some((elemento) => elemento.type === "a" && elemento.props["href"] === href);

describe("Inicio", () => {
  it("en el espacio Axs dibuja el inicio de Axs, y en el de una clienta, su resumen", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });
    expect((await verInicio(duenoDeAxs)).vista.type).toBe(InicioDeAxs);

    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: sabrina.id });
    expect((await verInicio(duenoDeAxs)).vista.type).toBe(ResumenDeLaClienta);
    expect((await verInicio(duenaDeSabrina)).vista.type).toBe(ResumenDeLaClienta);
  });

  it("no sirve sin sesión", async () => {
    const req = await peticionDe(duenoDeAxs);
    req.user = null;
    const props = { initPageResult: { req }, params: {}, searchParams: {} } as unknown as AdminViewServerProps;

    await expect(Inicio(props)).rejects.toThrow(/^redirect:/);
  });

  it("a quien tiene la marca de la contraseña provisoria la manda a elegir la nueva", async () => {
    const marcada = await personaDeAxsCon("clientas.ver");
    await marcarParaCambiarLaClave(marcada);

    await expect(verInicio(marcada)).rejects.toThrow("redirect:/admin/clave-nueva");
  });

  it("una persona inactiva (sin perfiles) recibe «no encontrada»", async () => {
    const inactiva = await crearPersona({ tipo: "clienta", clientas: [await crearClienta()] });

    await expect(verInicio(inactiva)).rejects.toThrow("notFound");
  });
});

describe("InicioDeAxs", () => {
  it("saluda por el nombre y muestra las clientas, los últimos cambios de acceso y «Ver todo el registro»", async () => {
    // Tres entradas más nuevas que las de los demás tests: son las que muestra.
    await anotarEntrada({ accion: "perfilCreado", fecha: "2100-01-01T12:00:00.000Z", autor: duenoDeAxs, nombreDelPerfil: "Primero" });
    await anotarEntrada({ accion: "perfilCreado", fecha: "2100-01-03T12:00:00.000Z", autor: duenoDeAxs, nombreDelPerfil: "Tercero" });
    await anotarEntrada({ accion: "perfilCreado", fecha: "2100-01-02T12:00:00.000Z", autor: duenoDeAxs, nombreDelPerfil: "Segundo" });
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });

    const { arbol, textos } = await verInicio(duenoDeAxs);

    expect(tituloDe(arbol)).toBe("Hola, Fabricio");
    expect(textos).toEqual(expect.arrayContaining(["Nuevo cliente", "Clientes", "Últimos cambios de acceso", "Ver todo el registro"]));
    expect(hayEnlace(arbol, "/admin/collections/clientas/create")).toBe(true);
    expect(hayEnlace(arbol, "/admin/collections/cambios-de-acceso")).toBe(true);
    const clientas = arbol.find((elemento) => elemento.type === ListaDeClientas);
    expect((clientas?.props["clientas"] as { id: number }[]).map((clienta) => clienta.id)).toContain(sabrina.id);
    // Tres cambios, el más nuevo primero.
    const cambios = arbol.find((elemento) => elemento.type === "ul" && elemento.props["aria-label"] === "Últimos cambios de acceso");
    expect(elementos(cambios).filter((elemento) => elemento.type === "li")).toHaveLength(3);
    expect(textos.filter((texto) => texto.includes("creó el perfil"))).toEqual([
      "Fabricio creó el perfil Tercero",
      "Fabricio creó el perfil Segundo",
      "Fabricio creó el perfil Primero",
    ]);
  });

  it("sin nombre, saluda por el correo", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });
    const sinNombre = await personaDeAxsCon("clientas.ver");
    await elegirEspacioDe(sinNombre, { tipo: "axs" });

    const { arbol } = await verInicio(sinNombre);

    expect(tituloDe(arbol)).toBe(`Hola, ${sinNombre.email}`);
  });

  it("sin registro.ver no muestra los cambios de acceso ni «Ver todo el registro»", async () => {
    const sinRegistro = await personaDeAxsCon("clientas.ver", "clientas.crear");
    await elegirEspacioDe(sinRegistro, { tipo: "axs" });

    const { arbol, textos } = await verInicio(sinRegistro);

    expect(textos).not.toContain("Últimos cambios de acceso");
    expect(textos).not.toContain("Ver todo el registro");
    expect(hayEnlace(arbol, "/admin/collections/cambios-de-acceso")).toBe(false);
    expect(textos).toContain("Clientes");
  });

  it("sin clientas.crear no ofrece «Nueva clienta»; sin clientas.ver no lista las clientas", async () => {
    const soloRegistro = await personaDeAxsCon("registro.ver");
    await elegirEspacioDe(soloRegistro, { tipo: "axs" });

    const { arbol, textos } = await verInicio(soloRegistro);

    expect(textos).not.toContain("Nuevo cliente");
    expect(hayEnlace(arbol, "/admin/collections/clientas/create")).toBe(false);
    expect(textos).not.toContain("Clientes");
    expect(arbol.some((elemento) => elemento.type === ListaDeClientas)).toBe(false);
    expect(textos).toContain("Últimos cambios de acceso");
  });
});

describe("«Ver sitio» de un sitio genérico sin dominio propio", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  let n = 0;
  async function generico(dominio?: string): Promise<{ clienta: Clienta; titular: UsuarioDeTest }> {
    n += 1;
    const clienta = await crearClienta({ slug: `ana-gauna-${n}`, ...(dominio === undefined ? {} : { dominio }) });
    await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });
    return { clienta, titular: await crearDuena(clienta) };
  }

  /** Los enlaces «Ver sitio» de la tarjeta: los que se abren en otra pestaña. */
  async function enlacesAlSitio(titular: UsuarioDeTest): Promise<unknown[]> {
    const { arbol } = await verInicio(titular);
    return arbol.filter((elemento) => elemento.type === "a" && elemento.props["target"] === "_blank").map((elemento) => elemento.props["href"]);
  }

  it("el resumen trae el molde del sitio y el slug del cliente", async () => {
    const { clienta, titular } = await generico();

    const resumen = await resumenDeLaClienta(await peticionDe(titular));

    expect(resumen?.clienta.slug).toBe(clienta.slug);
    expect(resumen?.sitio?.molde).toBe("marcaPersonal");
  });

  it("lleva a su subdominio", async () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
    const { clienta, titular } = await generico();

    expect(await enlacesAlSitio(titular)).toEqual([`https://${clienta.slug}.sitios.axs.test`]);
  });

  it("con dominio propio lleva al dominio", async () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
    const { titular } = await generico("anagauna.com.ar");

    expect(await enlacesAlSitio(titular)).toEqual(["https://anagauna.com.ar"]);
  });

  it("sin DOMINIO_DE_SITIOS no hay enlace", async () => {
    const { titular } = await generico();

    expect(await enlacesAlSitio(titular)).toEqual([]);
  });

  it("un sitio a medida sin dominio sigue sin enlace, aunque haya DOMINIO_DE_SITIOS", async () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
    const aMedida = await crearClienta();
    await crearSitio(aMedida);

    expect(await enlacesAlSitio(await crearDuena(aMedida))).toEqual([]);
  });
});

describe("ResumenDeLaClienta", () => {
  it("de la Dueña saluda por el nombre de la clienta y muestra la tarjeta del sitio con sus atajos", async () => {
    const { arbol, textos } = await verInicio(duenaDeSabrina);

    expect(tituloDe(arbol)).toBe(`Hola, ${sabrina.nombre}`);
    expect(textos).toEqual(
      expect.arrayContaining(["Tu sitio está funcionando", "Editar mi sitio", "Ver sitio", "¿Qué querés hacer?", "Subir fotos o videos"]),
    );
    expect(textos.some((texto) => texto.startsWith("Última edición: "))).toBe(true);
    expect(hayEnlace(arbol, `/admin/collections/sitios/${(await sitioDeSabrina()).id}`)).toBe(true);
    expect(hayEnlace(arbol, "/admin/fotos-y-videos")).toBe(true);
    const verSitio = arbol.find((elemento) => elemento.type === "a" && elemento.props["href"] === "https://sabrinabaez.com");
    expect(verSitio?.props["target"]).toBe("_blank");
    expect(verSitio?.props["rel"]).toBe("noopener noreferrer");
    expect(arbol.some((elemento) => elemento.type === "img")).toBe(true);
  });

  it("alguien de Axs en el espacio de la clienta ve su nombre y el aviso de que lo que cambie lo ve en su sitio", async () => {
    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: sabrina.id });

    const { arbol, textos } = await verInicio(duenoDeAxs);

    expect(tituloDe(arbol)).toBe(sabrina.nombre);
    expect(arbol.find((elemento) => elemento.type === EncabezadoDeLaVista)?.props["descripcion"]).toBe(
      "Estás en el espacio de este cliente. Lo que cambies acá lo ve en su sitio.",
    );
    expect(textos).not.toContain("Tu sitio está funcionando");
    expect(textos).toContain("El sitio está funcionando");
  });

  it("sin sitio.ver no hay tarjeta del sitio ni «Editar mi sitio»", async () => {
    const sinSitio = await personaDeSabrinaCon("fotos.ver", "fotos.subir");

    const { arbol, textos } = await verInicio(sinSitio);

    expect(textos).not.toContain("Editar mi sitio");
    expect(textos).not.toContain("Ver sitio");
    expect(textos.some((texto) => texto.startsWith("Última edición: "))).toBe(false);
    expect(hayEnlace(arbol, `/admin/collections/sitios/${(await sitioDeSabrina()).id}`)).toBe(false);
    // Lo que sí puede usar sigue estando.
    expect(textos).toContain("Subir fotos");
  });

  it("con sitio.ver y sin sitio.editar ve el sitio pero no puede editarlo", async () => {
    const soloVer = await personaDeSabrinaCon("sitio.ver");

    const { arbol, textos } = await verInicio(soloVer);

    expect(textos.some((texto) => texto.startsWith("Última edición: "))).toBe(true);
    expect(textos).not.toContain("Editar mi sitio");
    expect(hayEnlace(arbol, `/admin/collections/sitios/${(await sitioDeSabrina()).id}`)).toBe(false);
  });

  it("sin fotos.subir no ofrece «Subir fotos»", async () => {
    const sinSubir = await personaDeSabrinaCon("sitio.ver", "sitio.editar", "fotos.ver");

    const { arbol, textos } = await verInicio(sinSubir);

    expect(textos).not.toContain("Subir fotos");
    expect(hayEnlace(arbol, "/admin/fotos-y-videos")).toBe(false);
  });

  it("sin nada que ofrecer no muestra «¿Qué querés hacer?»", async () => {
    const soloVer = await personaDeSabrinaCon("sitio.ver", "fotos.ver");

    const { textos } = await verInicio(soloVer);

    expect(textos).not.toContain("¿Qué querés hacer?");
  });

  it("una clienta en pausa dice «Tu sitio está en pausa»", async () => {
    await payload.update({ collection: "clientas", id: sabrina.id, data: { estaActiva: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    try {
      const { textos } = await verInicio(duenaDeSabrina);

      expect(textos).toContain("Tu sitio está en pausa");
      expect(textos).not.toContain("Tu sitio está funcionando");
    } finally {
      await payload.update({ collection: "clientas", id: sabrina.id, data: { estaActiva: true }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    }
  });

  it("dibuja cada atajo como un enlace a su parte del editor", async () => {
    const editor = `/admin/collections/sitios/${(await sitioDeSabrina()).id}`;

    const { arbol, textos } = await verInicio(duenaDeSabrina);

    expect(textos).toEqual(expect.arrayContaining(["Cambiar la portada", "Ordenar las secciones", "Actualizar WhatsApp y enlaces", "Cambiar los colores"]));
    expect(hayEnlace(arbol, `${editor}?parte=secciones`)).toBe(true);
    expect(hayEnlace(arbol, `${editor}?parte=contacto`)).toBe(true);
    expect(hayEnlace(arbol, `${editor}?parte=colores`)).toBe(true);
  });
});
