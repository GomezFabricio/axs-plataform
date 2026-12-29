import type { AdminViewServerProps, Payload } from "payload";
import type { ReactElement, ReactNode } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ClaveDePaso } from "@/altas/dominio/primerosPasos";
import { datosDePrimerosPasos, tarjetaDePrimerosPasos } from "@/panel/datos/primerosPasos";
import { resumenDeLaClienta } from "@/panel/datos/inicio";
import { itemsDelMenu } from "@/panel/menu";
import { rutaDelPaso } from "@/panel/primerosPasos";
import { RUTA_DE_PRIMEROS_PASOS } from "@/panel/rutas";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";
import { PrimerosPasos } from "@/panel/vistas/PrimerosPasos";
import { ResumenDeLaClienta } from "@/panel/vistas/ResumenDeLaClienta";
import { moldeDe, type Incumplimiento } from "@/secciones/reglas/cadaGuardado";
import { armarContextoDePublicacion } from "@/secciones/reglas/contexto";
import { incumplimientosDePublicacion } from "@/secciones/reglas/publicacion";
import type { Clienta, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { resolverPersona } from "@/permisos/persona";
import { altaNueva } from "../../soporte/altas";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import {
  contenidoMinimoDeMarcaPersonal,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  crearPerfil,
  crearPersona,
  crearSitio,
  obtenerPayloadDeTest,
  peticionDe,
  ultimaVersionDe,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { elegirEspacioDe } from "../../soporte/http";

/**
 * «Primeros pasos» (tarea 19 del proyecto del alta con vista previa; sección 11 del diseño): lo que falta para publicar el sitio de un cliente
 * que acaba de pagar su alta. Lo primero que se prueba es que la pantalla y quien publica no discrepen (un paso hecho es un sitio que publica,
 * un paso sin hacer es lo que frena publicar) y que nadie vea los pasos de otro cliente. Las vistas se llaman con `next/navigation` simulado.
 *
 * Los clientes salen de `crearAlta` (D76), con el reloj de los cobros; el sitio es el que genera la plantilla de su molde. Después del pago el
 * cliente deja de estar `enAlta` (D79): los tests lo apagan como lo hace la entrega de los accesos.
 */

vi.mock("next/navigation", () => ({
  redirect: (destino: string): never => {
    throw new Error(`redirect:${destino}`);
  },
  notFound: (): never => {
    throw new Error("notFound");
  },
}));
vi.mock("@payloadcms/next/templates", () => ({ DefaultTemplate: () => null, MinimalTemplate: () => null }));
vi.mock("@payloadcms/ui", () => ({ SetStepNav: () => null }));

const AHORA = "2027-03-10T12:00:00-03:00";
const TEXTOS = TEXTOS_DEL_PANEL.axs.primerosPasos;

let payload: Payload;
let deps: DependenciasDePrueba;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(() => {
  deps = dependenciasDePrueba({ ahora: AHORA });
});

interface CasoDeAlta {
  clienta: Clienta;
  sitio: Sitio;
  titular: UsuarioDeTest;
}

/** Un cliente recién dado de alta y pagado (ya no `enAlta`), con el sitio que generó la plantilla de su molde y su Titular. */
async function unaAltaPagada(rubro: "marcaPersonal" | "perfumes" = "marcaPersonal"): Promise<CasoDeAlta> {
  const alta = await altaNueva(deps, payload, { origen: "axs", rubro });
  await payload.update({ collection: "clientas", id: alta.clientaId, data: { enAlta: false }, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  const clienta = await payload.findByID({ collection: "clientas", id: alta.clientaId, depth: 0, overrideAccess: true });
  const sitio = await ultimaVersionDe({ id: alta.sitioId });
  return { clienta, sitio, titular: await crearDuena(clienta) };
}

/** Lo que dice quien publica sobre el sitio de un cliente: sus incumplimientos de publicación, con el contexto de la vista al costado. */
async function loQueDiceQuienPublica(sitio: Pick<Sitio, "id">): Promise<Incumplimiento[]> {
  const actual = await ultimaVersionDe(sitio);
  const datos = actual as unknown as Record<string, unknown>;
  const contexto = await armarContextoDePublicacion(payload, datos);
  return incumplimientosDePublicacion(datos, moldeDe(actual.molde)!, contexto);
}

async function pasosDe(usuario: UsuarioDeTest, clienta: Clienta) {
  return datosDePrimerosPasos(await peticionDe(usuario), clienta.id);
}

function claveDe(datos: NonNullable<Awaited<ReturnType<typeof pasosDe>>>, clave: ClaveDePaso) {
  const paso = datos.pasos.find((candidato) => candidato.clave === clave);
  if (!paso) throw new Error(`No hay un paso «${clave}».`);
  return paso;
}

/** Publica como el sistema (las reglas de publicación valen para todos, también para él). */
async function publicar(sitio: Pick<Sitio, "id">): Promise<void> {
  await payload.update({ collection: "sitios", id: sitio.id, data: { _status: "published" } as never, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

function elementos(nodo: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(nodo)) return nodo.flatMap(elementos);
  if (typeof nodo !== "object" || nodo === null || !("props" in nodo)) return [];
  const elemento = nodo as ReactElement<{ children?: ReactNode }>;
  return [elemento as ReactElement<Record<string, unknown>>, ...elementos(elemento.props.children)];
}

/** Todo el texto que la vista pone a la vista: los hijos de texto y las propiedades de texto de cada elemento. */
function textosDe(nodo: ReactNode): string[] {
  return elementos(nodo).flatMap((elemento) => {
    const propios = Object.entries(elemento.props).flatMap(([clave, valor]) => (clave !== "children" && typeof valor === "string" ? [valor] : []));
    const hijos = ([] as unknown[]).concat(elemento.props["children"] ?? []).filter((hijo): hijo is string => typeof hijo === "string");
    return [...propios, ...hijos];
  });
}

async function verLaVista(usuario: UsuarioDeTest | null): Promise<ReactElement> {
  const { createLocalReq } = await import("payload");
  const req = usuario === null ? await createLocalReq({}, payload) : await peticionDe(usuario);
  const props = { initPageResult: { req }, params: {}, searchParams: {} } as unknown as AdminViewServerProps;
  return (await PrimerosPasos(props)) as ReactElement;
}

describe("los pasos de un cliente recién dado de alta", () => {
  it("marca personal: textos, contacto, fotos, secciones y publicar, con el logo opcional; sin productos", async () => {
    const { clienta, titular } = await unaAltaPagada("marcaPersonal");

    const datos = await pasosDe(titular, clienta);

    expect(datos?.pasos.map(({ clave }) => clave)).toEqual(["textos", "ajustes", "fotos", "secciones", "logo", "publicar"]);
    expect(datos?.pasos.filter(({ opcional }) => opcional).map(({ clave }) => clave)).toEqual(["logo"]);
    expect(datos).toMatchObject({ publicado: false, hechos: 1, total: 5 });
  });

  it("perfumes suma el paso de los productos de ejemplo, que lleva a la lista de productos", async () => {
    const { clienta, titular } = await unaAltaPagada("perfumes");

    const datos = await pasosDe(titular, clienta);

    expect(datos?.pasos.map(({ clave }) => clave)).toContain("productos");
    expect(claveDe(datos!, "productos")).toMatchObject({ hecho: false });
    expect(datos?.destinos.productos).toBe("/admin/collections/productos");
    expect(rutaDelPaso(claveDe(datos!, "productos"), datos!.destinos)).toBe("/admin/collections/productos");
  });

  it("cada paso abre su parte del editor del sitio de ese cliente", async () => {
    const { clienta, sitio, titular } = await unaAltaPagada("perfumes");

    const datos = (await pasosDe(titular, clienta))!;
    const editor = `/admin/collections/sitios/${sitio.id}`;

    expect(datos.destinos.editor).toBe(editor);
    expect(Object.fromEntries(datos.pasos.map((paso) => [paso.clave, rutaDelPaso(paso, datos.destinos)]))).toMatchObject({
      textos: `${editor}?parte=secciones`,
      fotos: `${editor}?parte=secciones`,
      secciones: `${editor}?parte=secciones`,
      logo: `${editor}?parte=contacto`,
      publicar: editor,
      productos: "/admin/collections/productos",
    });
    expect(rutaDelPaso(claveDe(datos, "ajustes"), datos.destinos)).toMatch(new RegExp(`^${editor}\\?parte=(contacto|buscadores)$`));
  });

  it("lo que cuentan los pasos es lo que cuenta quien publica: ni uno más, ni uno menos", async () => {
    for (const rubro of ["marcaPersonal", "perfumes"] as const) {
      const { clienta, sitio, titular } = await unaAltaPagada(rubro);
      const datos = (await pasosDe(titular, clienta))!;
      const delSitio = (await loQueDiceQuienPublica(sitio)).length;

      expect(datos.pasos.filter(({ clave }) => clave !== "logo").reduce((suma, { pendientes }) => suma + pendientes, 0)).toBe(delSitio);
      expect(delSitio).toBeGreaterThan(0);
    }
  });

  it("publicar un sitio con pasos sin hacer se rechaza, y el rechazo nombra cada campo que los pasos cuentan", async () => {
    const { sitio } = await unaAltaPagada("perfumes");
    const pendientes = await loQueDiceQuienPublica(sitio);

    const rechazo = await publicar(sitio).then(
      () => null,
      (error: unknown) => (error instanceof Error ? error.message : String(error)),
    );

    expect(rechazo).not.toBeNull();
    expect(pendientes.length).toBeGreaterThan(0);
    for (const { ruta } of pendientes) expect(rechazo).toContain(ruta);
  });

  it("un sitio sin nada pendiente tiene hechos todos los pasos menos publicar, y publica; ya publicado, publicar queda hecho", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await crearSitio(clienta, { publicado: false, datos: await contenidoMinimoDeMarcaPersonal(clienta) });

    const antes = (await pasosDe(titular, clienta))!;

    expect(antes.pasos.filter(({ clave }) => clave !== "publicar" && clave !== "logo").every(({ hecho }) => hecho)).toBe(true);
    expect(claveDe(antes, "publicar")).toMatchObject({ hecho: false, pendientes: 0 });
    expect(await loQueDiceQuienPublica(sitio)).toEqual([]);

    await publicar(sitio);
    const despues = (await pasosDe(titular, clienta))!;

    expect(despues.publicado).toBe(true);
    expect(claveDe(despues, "publicar")).toMatchObject({ hecho: true });
  });

  it("cambiar un texto de ejemplo baja el contador del paso", async () => {
    const { clienta, sitio, titular } = await unaAltaPagada("marcaPersonal");
    const antes = claveDe((await pasosDe(titular, clienta))!, "textos").pendientes;
    const secciones = structuredClone(sitio.secciones ?? []) as unknown as Array<Record<string, unknown>>;
    const testimonios = secciones.find((seccion) => seccion["blockType"] === "testimonios")!["testimonios"] as Array<Record<string, unknown>>;
    testimonios[0]!["cita"] = "Grabó la inauguración del local y esa semana vinieron 230 personas.";
    await payload.update({ collection: "sitios", id: sitio.id, draft: true, data: { secciones } as never, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    const despues = claveDe((await pasosDe(titular, clienta))!, "textos").pendientes;

    expect(despues).toBe(antes - 1);
  });

  it("mirar los pasos no escribe nada: ninguna sección se oculta ni se guarda una versión", async () => {
    const { clienta, sitio, titular } = await unaAltaPagada("marcaPersonal");
    const versiones = async () => (await payload.countVersions({ collection: "sitios", where: { parent: { equals: sitio.id } }, overrideAccess: true })).totalDocs;
    const visibles = (documento: Sitio) => (documento.secciones ?? []).map((seccion) => seccion.visible);
    const antes = { versiones: await versiones(), visibles: visibles(await ultimaVersionDe(sitio)) };

    await verLaVista(titular);
    await pasosDe(titular, clienta);

    expect({ versiones: await versiones(), visibles: visibles(await ultimaVersionDe(sitio)) }).toEqual(antes);
    expect(antes.visibles).toContain(true);
  });
});

describe("quién ve los pasos", () => {
  it("la Editora con sitio.editar lo ve", async () => {
    const { clienta } = await unaAltaPagada();
    const editora = await crearEditora(clienta);

    expect(await pasosDe(editora, clienta)).not.toBeNull();
    expect(textosDe(await verLaVista(editora))).toContain(TEXTOS.titulo);
  });

  it("sin sitio.editar, no encontrada: ni los datos ni la pantalla", async () => {
    const { clienta } = await unaAltaPagada();
    const soloMira = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["sitio.ver"] })],
    });

    expect(await pasosDe(soloMira, clienta)).toBeNull();
    await expect(verLaVista(soloMira)).rejects.toThrow("notFound");
    await expect(verLaVista(null)).rejects.toThrow(/^redirect:\/admin\/login/);
  });

  it("nadie ve los pasos de otro cliente: los datos son los de su sitio y los de otro no los lee", async () => {
    const una = await unaAltaPagada("marcaPersonal");
    const otra = await unaAltaPagada("perfumes");

    const propios = await pasosDe(una.titular, una.clienta);
    expect(propios?.destinos.editor).toBe(`/admin/collections/sitios/${una.sitio.id}`);
    expect(propios?.pasos.map(({ clave }) => clave)).not.toContain("productos");

    // La Titular de una pide los pasos de la otra por su id: nada, ni el sitio, ni los pasos, ni el motivo.
    expect(await datosDePrimerosPasos(await peticionDe(una.titular), otra.clienta.id)).toBeNull();
    expect(await tarjetaDePrimerosPasos(await peticionDe(una.titular), otra.clienta.id)).toBeNull();
    expect((await pasosDe(otra.titular, otra.clienta))?.destinos.editor).toBe(`/admin/collections/sitios/${otra.sitio.id}`);
  });

  it("en el espacio Axs no hay sitio propio: vuelve al inicio; en el de un cliente, sí se ve", async () => {
    const { clienta } = await unaAltaPagada();
    const dueno = await crearAdministradorAxs();

    await elegirEspacioDe(dueno, { tipo: "axs" });
    await expect(verLaVista(dueno)).rejects.toThrow("redirect:/admin");

    await elegirEspacioDe(dueno, { tipo: "clienta", clienta: clienta.id });
    expect(textosDe(await verLaVista(dueno))).toContain(TEXTOS.titulo);
  });

  it("un cliente sin sitio: no encontrada", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);

    expect(await pasosDe(titular, clienta)).toBeNull();
    await expect(verLaVista(titular)).rejects.toThrow("notFound");
  });
});

describe("la pantalla", () => {
  it("dice cada paso con los textos del panel, cuántas cosas faltan y la primera de ellas", async () => {
    const { clienta, titular } = await unaAltaPagada("marcaPersonal");
    const datos = (await pasosDe(titular, clienta))!;
    const textos = textosDe(await verLaVista(titular));
    const deTextos = claveDe(datos, "textos");

    expect(textos).toEqual(expect.arrayContaining([TEXTOS.titulo, TEXTOS.pasos.textos.titulo, TEXTOS.pasos.ajustes.titulo, TEXTOS.pasos.fotos.titulo, TEXTOS.pasos.publicar.titulo]));
    expect(textos).toContain(TEXTOS.pasos.textos.otros.replace("{{cantidad}}", String(deTextos.pendientes)));
    expect(textos).toContain(deTextos.primero);
    expect(textos).toContain(TEXTOS.avance.replace("{{hechos}}", "1").replace("{{total}}", "5"));
    // El paso de publicar espera a los demás.
    expect(textos).toContain(TEXTOS.pasos.publicar.bloqueado);
    // Sin productos y sin la lista de productos: marca personal no la tiene.
    expect(textos).not.toContain(TEXTOS.pasos.productos.titulo);
  });

  it("cada paso sin hacer lleva a su parte del editor", async () => {
    const { clienta, titular } = await unaAltaPagada("perfumes");
    const datos = (await pasosDe(titular, clienta))!;

    const enlaces = elementos(await verLaVista(titular))
      .filter((elemento) => elemento.type === "a")
      .map((elemento) => elemento.props["href"]);

    expect(enlaces).toEqual(datos.pasos.map((paso) => rutaDelPaso(paso, datos.destinos)));
  });

  it("sin productos.ver, el paso de los productos no lleva a ningún lado", async () => {
    const { clienta } = await unaAltaPagada("perfumes");
    const sinProductos = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["sitio.ver", "sitio.editar"] })],
    });

    const datos = (await pasosDe(sinProductos, clienta))!;

    expect(datos.destinos.productos).toBeNull();
    expect(rutaDelPaso(claveDe(datos, "productos"), datos.destinos)).toBeNull();
  });

  it("publicado, dice que ya se publicó y el último paso queda hecho", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    await crearSitio(clienta, { publicado: true, datos: await contenidoMinimoDeMarcaPersonal(clienta) });

    const textos = textosDe(await verLaVista(titular));

    expect(textos).toContain(TEXTOS.publicado);
    expect(textos).toContain(TEXTOS.pasos.publicar.hecho);
  });
});

describe("la tarjeta del inicio", () => {
  async function tarjetaDe(usuario: UsuarioDeTest, clienta: Clienta) {
    await elegirEspacioDe(usuario, { tipo: "clienta", clienta: clienta.id });
    return (await resumenDeLaClienta(await peticionDe(usuario)))?.primerosPasos ?? null;
  }

  it("hasta la primera publicación muestra el avance y lleva a «Primeros pasos»", async () => {
    const { clienta, titular } = await unaAltaPagada();

    const tarjeta = await tarjetaDe(titular, clienta);

    expect(tarjeta).toEqual({ hechos: 1, total: 5, ruta: `/admin${RUTA_DE_PRIMEROS_PASOS}` });
    const inicio = (await ResumenDeLaClienta({ initPageResult: { req: await peticionDe(titular) } as never, persona: (await resolverPersona(await peticionDe(titular)))! })) as ReactElement;
    expect(textosDe(inicio)).toEqual(expect.arrayContaining([TEXTOS.tarjeta.titulo, TEXTOS.tarjeta.enlace]));
    expect(elementos(inicio).some((elemento) => elemento.type === "a" && elemento.props["href"] === `/admin${RUTA_DE_PRIMEROS_PASOS}`)).toBe(true);
  });

  it("publicado, la tarjeta del inicio desaparece", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await crearSitio(clienta, { publicado: false, datos: await contenidoMinimoDeMarcaPersonal(clienta) });
    expect(await tarjetaDe(titular, clienta)).not.toBeNull();

    await publicar(sitio);

    expect(await tarjetaDe(titular, clienta)).toBeNull();
    const inicio = (await ResumenDeLaClienta({ initPageResult: { req: await peticionDe(titular) } as never, persona: (await resolverPersona(await peticionDe(titular)))! })) as ReactElement;
    expect(textosDe(inicio)).not.toContain(TEXTOS.tarjeta.titulo);
  });

  it("sin sitio.editar no hay tarjeta, y sin sitio tampoco", async () => {
    const { clienta } = await unaAltaPagada();
    const soloMira = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["sitio.ver"] })],
    });
    const sinSitio = await crearClienta();

    expect(await tarjetaDe(soloMira, clienta)).toBeNull();
    expect(await tarjetaDe(await crearDuena(sinSitio), sinSitio)).toBeNull();
  });

  it("el menú ofrece «Primeros pasos» solo a quien edita el sitio", async () => {
    const { clienta } = await unaAltaPagada();
    const editora = await resolverPersona(await peticionDe(await crearEditora(clienta)));
    const soloMira = await resolverPersona(
      await peticionDe(await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["sitio.ver"] })] })),
    );
    const contexto = { rutaDelAdmin: "/admin", espacio: { tipo: "clienta" as const, clienta: clienta.id }, rutaDelSitio: "/admin/collections/sitios/1", urlDelSitio: null };

    expect(itemsDelMenu(editora, contexto).find((item) => item.id === "primerosPasos")).toMatchObject({ etiqueta: "Primeros pasos", ruta: "/admin/primeros-pasos" });
    expect(itemsDelMenu(soloMira, contexto).some((item) => item.id === "primerosPasos")).toBe(false);
    expect(itemsDelMenu(editora, { ...contexto, rutaDelSitio: null }).some((item) => item.id === "primerosPasos")).toBe(false);
  });
});
