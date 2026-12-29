import { getRedirectStatusCodeFromError, getURLFromRedirectError } from "next/dist/client/components/redirect";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import { Window } from "happy-dom";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OpcionesDelAlta, PreciosPublicos } from "@axs/cms-client";
import { OPCIONES_DE_COLOR } from "@axs/cms-client/claves";
import nextConfig from "../../next.config";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import { resumenDelAlta } from "./soporte";

/**
 * El contrato de `GET /alta` (diseño, sección 4) visto desde afuera: qué dirección pide cada enlace roto y qué pantalla dibuja cada
 * combinación de parámetros. El CMS es un `fetch` falso con lo que responde de verdad (`/api/altas/opciones`, `/api/cobros/precios`);
 * la cookie `axs_alta`, la de `next/headers`.
 */

const T = TEXTOS_DEL_SITIO.alta;
const CLAVE = "B".repeat(43);

const cookie = vi.hoisted(() => ({ valor: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (nombre: string) => (nombre === "axs_alta" && cookie.valor !== undefined ? { name: nombre, value: cookie.valor } : undefined) }),
}));
// La hoja de estilos y las fuentes las resuelve Next: acá no hacen falta.
vi.mock("next/font/google", () => ({ Bricolage_Grotesque: (opciones: { variable: string }) => ({ variable: `clase-de${opciones.variable}` }) }));
vi.mock("@/app/globals.css", () => ({}));

function opciones(cambios: Partial<OpcionesDelAlta> = {}): OpcionesDelAlta {
  return {
    altaSolaAbierta: true,
    rubros: [
      { clave: "marcaPersonal", etiqueta: "Marca personal" },
      { clave: "perfumes", etiqueta: "Perfumería" },
    ],
    colores: OPCIONES_DE_COLOR.map(({ clave, etiqueta, muestra }) => ({ clave, etiqueta, muestra })),
    transferenciaDisponible: true,
    condiciones: { version: "v1", texto: "Las condiciones." },
    ...cambios,
  };
}

const PRECIOS: PreciosPublicos = {
  moneda: "ARS",
  vigenteDesde: "2027-01-01",
  proximaLista: null,
  descuentoAnual: 20,
  planes: [
    { clave: "generico", nombre: "Sitio genérico", descripcion: "Un sitio armado con tu rubro, listo para vender.", pagoInicial: 0, cuotasDelPagoInicial: 1, mensual: 18000, anual: 172800 },
    { clave: "aMedida", nombre: "Sitio a medida", descripcion: "Diseño propio, pensado con vos.", pagoInicial: 400000, cuotasDelPagoInicial: 2, mensual: 35000, anual: 336000 },
  ],
  extras: [],
};

/** El CMS falso: las dos lecturas que hace la página. `null` es un CMS caído. */
function cms(respuestas: { opciones: OpcionesDelAlta | null; precios?: PreciosPublicos; actual?: "vive" | "noVale" | "falla" | "caido" }): ReturnType<typeof vi.fn> {
  const falso = vi.fn(async (entrada: RequestInfo | URL) => {
    const direccion = String(entrada);
    if (direccion.endsWith("/api/altas/actual")) {
      // La clave de la cookie: el CMS la reconoce, no la reconoce (vencida, pagada, descartada o inventada: siempre el mismo 404), falla o no contesta.
      const como = respuestas.actual ?? "vive";
      if (como === "caido") throw new TypeError("fetch failed");
      if (como === "noVale") return Response.json({ error: "Este enlace venció o no existe." }, { status: 404 });
      if (como === "falla") return Response.json({ error: "No se pudo leer la vista previa" }, { status: 500 });
      return Response.json(resumenDelAlta());
    }
    if (respuestas.opciones === null) throw new TypeError("fetch failed");
    if (direccion.endsWith("/api/altas/opciones")) return Response.json(respuestas.opciones);
    if (direccion.endsWith("/api/cobros/precios")) return Response.json(respuestas.precios ?? PRECIOS);
    return new Response("no existe", { status: 404 });
  });
  vi.stubGlobal("fetch", falso);
  return falso;
}

type Consulta = Record<string, string | string[] | undefined>;

async function pagina(consulta: Consulta): Promise<ReactElement> {
  const modulo = await import("@/app/(marco)/alta/page");
  return modulo.default({ searchParams: Promise.resolve(consulta) });
}

/** Lo que la página responde: la dirección y el estado de la redirección, o el HTML dibujado. */
async function responder(consulta: Consulta): Promise<{ redireccion: { direccion: string; estado: number } } | { documento: Document }> {
  try {
    const arbol = await pagina(consulta);
    const { DOMParser } = new Window();
    return { documento: new DOMParser().parseFromString(renderToStaticMarkup(arbol), "text/html") as unknown as Document };
  } catch (error: unknown) {
    if (!isRedirectError(error)) throw error;
    return { redireccion: { direccion: getURLFromRedirectError(error) ?? "", estado: getRedirectStatusCodeFromError(error) } };
  }
}

async function redirige(consulta: Consulta): Promise<void> {
  expect("redireccion" in (await responder(consulta))).toBe(true);
}

async function documentoDe(consulta: Consulta): Promise<Document> {
  const respuesta = await responder(consulta);
  if (!("documento" in respuesta)) throw new Error(`Redirigió a ${respuesta.redireccion.direccion}`);
  return respuesta.documento;
}

beforeEach(() => {
  cookie.valor = undefined;
  // Las opciones se guardan 60 s en la memoria del servidor: cada test arranca sin lo que dejó el anterior.
  olvidarLasOpciones();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("los enlaces rotos redirigen con 307 a la dirección canónica, nunca 404 ni 500", () => {
  const CASOS: ReadonlyArray<readonly [string, Consulta, string]> = [
    ["plan con otras mayúsculas", { plan: "AMEDIDA" }, "/alta"],
    ["un rubro repetido", { rubro: ["perfumes", "marcaPersonal"] }, "/alta"],
    ["un rubro que no existe", { rubro: "restaurantes" }, "/alta"],
    ["aMedida con un rubro: se queda el plan", { plan: "aMedida", rubro: "perfumes" }, "/alta?plan=aMedida"],
    ["un cupón con otra forma", { cupon: "<script>" }, "/alta"],
    ["un cupón de 5 caracteres", { cupon: "ABC12" }, "/alta"],
    ["lo válido se conserva, en el orden del contrato", { cupon: "ABC12", rubro: "perfumes", plan: "generico", periodicidad: "anual" }, "/alta?plan=generico&rubro=perfumes&periodicidad=anual"],
    ["una periodicidad que no existe", { periodicidad: "semanal", plan: "generico" }, "/alta?plan=generico"],
    ["un valor vacío", { plan: "" }, "/alta"],
  ];

  for (const [nombre, consulta, esperada] of CASOS) {
    it(nombre, async () => {
      cms({ opciones: opciones() });

      expect(await responder(consulta)).toEqual({ redireccion: { direccion: esperada, estado: 307 } });
    });
  }

  it("un rubro cerrado por el parámetro altas.rubrosAbiertos", async () => {
    cms({ opciones: opciones({ rubros: [{ clave: "marcaPersonal", etiqueta: "Marca personal" }] }) });

    expect(await responder({ rubro: "perfumes" })).toEqual({ redireccion: { direccion: "/alta", estado: 307 } });
  });

  it("lo que ya es canónico no redirige, y un nombre que no es del contrato se ignora", async () => {
    cms({ opciones: opciones() });

    for (const consulta of [{}, { plan: "generico" }, { plan: "aMedida" }, { rubro: "perfumes" }, { plan: "generico", utm_source: "instagram" }]) {
      expect("documento" in (await responder(consulta)), JSON.stringify(consulta)).toBe(true);
    }
  });
});

describe("qué pantalla dibuja cada combinación", () => {
  it("sin nada arranca en el plan, con los nombres, las descripciones y los precios del CMS", async () => {
    cms({ opciones: opciones() });

    const documento = await documentoDe({});

    expect(documento.querySelector("[data-titulo-del-paso]")?.textContent).toBe(T.planes.titulo);
    expect(documento.body.textContent).toContain("Sitio genérico");
    expect(documento.body.textContent).toContain(PRECIOS.planes[0]!.descripcion);
    expect(documento.body.textContent).toMatch(/\$\s?18\.000 por mes/);
    expect(documento.body.textContent).toMatch(/Pago inicial de \$\s?400\.000 y \$\s?35\.000 por mes/);
    expect(documento.querySelector('a[href="/alta?plan=generico"]')?.textContent).toBe(T.planes.accion.generico);
    expect(documento.querySelector('a[href="/alta?plan=aMedida"]')?.textContent).toBe(T.planes.accion.aMedida);
  });

  it("los enlaces de los planes conservan la periodicidad y el cupón", async () => {
    cms({ opciones: opciones() });

    const documento = await documentoDe({ periodicidad: "anual", cupon: "BIENVENIDA" });

    expect(documento.querySelector('a[href="/alta?plan=generico&periodicidad=anual&cupon=BIENVENIDA"]')).not.toBeNull();
    expect(documento.querySelector('a[href="/alta?plan=aMedida&periodicidad=anual&cupon=BIENVENIDA"]')).not.toBeNull();
  });

  it("con plan y rubro arranca en el nombre", async () => {
    cms({ opciones: opciones() });

    const documento = await documentoDe({ plan: "generico", rubro: "perfumes" });

    expect(documento.querySelector("[data-titulo-del-paso]")?.textContent).toBe(T.pasos.nombre.pregunta);
  });

  it("con solo el rubro el plan es el genérico y también arranca en el nombre", async () => {
    cms({ opciones: opciones() });

    const documento = await documentoDe({ rubro: "marcaPersonal" });

    expect(documento.querySelector("[data-titulo-del-paso]")?.textContent).toBe(T.pasos.nombre.pregunta);
  });

  it("con el plan genérico y sin rubro arranca en el rubro", async () => {
    cms({ opciones: opciones() });

    const documento = await documentoDe({ plan: "generico" });

    expect(documento.querySelector("[data-titulo-del-paso]")?.textContent).toBe(T.pasos.rubro.pregunta);
  });

  it("aMedida muestra el formulario breve, sin pedir los precios", async () => {
    const falso = cms({ opciones: opciones() });

    const documento = await documentoDe({ plan: "aMedida" });

    expect(documento.querySelector("form[data-consulta]")?.getAttribute("data-plan")).toBe("aMedida");
    expect(documento.querySelector("input[name=whatsapp]")).not.toBeNull();
    expect(falso.mock.calls.map(([entrada]) => String(entrada)).some((direccion) => direccion.includes("/api/cobros/precios"))).toBe(false);
  });

  it("con el alta cerrada, plan=generico muestra la consulta con el plan anotado", async () => {
    cms({ opciones: opciones({ altaSolaAbierta: false }) });

    const documento = await documentoDe({ plan: "generico" });

    expect(documento.querySelector("form[data-consulta]")?.getAttribute("data-plan")).toBe("generico");
    expect(documento.body.textContent).toContain(T.consulta.sinLugar);
    expect(documento.querySelector("input[name=rubro]")).toBeNull();
  });

  it("con el alta cerrada y un rubro en la dirección también pasa a la consulta", async () => {
    cms({ opciones: opciones({ altaSolaAbierta: false }) });

    const documento = await documentoDe({ rubro: "perfumes" });

    expect(documento.querySelector("form[data-consulta]")?.getAttribute("data-plan")).toBe("generico");
  });

  it("con el alta cerrada, la elección del plan se sigue viendo: el genérico lleva a la consulta", async () => {
    cms({ opciones: opciones({ altaSolaAbierta: false }) });

    const documento = await documentoDe({});

    expect(documento.querySelector('a[href="/alta?plan=generico"]')).not.toBeNull();
  });

  it("la página nunca dibuja una clave ni un campo de WhatsApp dentro de las preguntas", async () => {
    cms({ opciones: opciones() });

    const documento = await documentoDe({ plan: "generico", rubro: "perfumes" });

    expect(documento.querySelector("input[name=whatsapp]")).toBeNull();
    expect(documento.querySelector("input[name=correo]")).toBeNull();
  });

  it("si el CMS no responde, la página dibuja el aviso en el servidor, dentro del marco y con «Probar de nuevo», sin tirar un error", async () => {
    cms({ opciones: null });

    const arbol = await pagina({ plan: "generico" });
    const { default: Marco } = await import("@/app/(marco)/layout");
    const { DOMParser } = new Window();
    const documento = new DOMParser().parseFromString(renderToStaticMarkup(Marco({ children: arbol })), "text/html") as unknown as Document;

    expect(documento.querySelector("main")?.textContent).toContain(T.noRespondio.titulo);
    expect(documento.querySelector("main")?.textContent).toContain(T.noRespondio.cuerpo);
    expect(documento.querySelector('main a[href="/alta?plan=generico"]')?.textContent).toBe(T.errores.reintentar);
    // El marco sigue ahí, con el botón de arrepentimiento en la cabecera y en el pie.
    expect(documento.querySelector("header")?.querySelector('a[href="/legales/arrepentimiento"]')).not.toBeNull();
    expect(documento.querySelector("footer")?.querySelector('a[href="/alta/condiciones"]')).not.toBeNull();
    // Lo que no se pudo leer no se inventa: ni preguntas ni consulta.
    expect(documento.querySelector("form")).toBeNull();
  });

  it("con el CMS caído la página no se indexa", async () => {
    cms({ opciones: null });
    const modulo = await import("@/app/(marco)/alta/page");

    expect((await modulo.generateMetadata()).robots).toMatchObject({ index: false, follow: false });
  });
});

describe("la lectura de las opciones se guarda 60 segundos en el servidor", () => {
  const opcionesPedidas = (falso: ReturnType<typeof vi.fn>): number =>
    falso.mock.calls.filter(([entrada]) => String(entrada).endsWith("/api/altas/opciones")).length;

  it("dos pedidos dentro de la ventana hacen una sola llamada al CMS (todas las visitas comparten el límite del CMS)", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-10T12:00:00Z") });
    const falso = cms({ opciones: opciones() });

    await documentoDe({ plan: "generico" });
    vi.setSystemTime(new Date("2027-01-10T12:00:59Z"));
    await documentoDe({ plan: "aMedida" });
    await redirige({ plan: "AMEDIDA" });

    expect(opcionesPedidas(falso)).toBe(1);
  });

  it("pasada la ventana vuelve a preguntar", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-10T12:00:00Z") });
    const falso = cms({ opciones: opciones() });

    await documentoDe({ plan: "generico" });
    vi.setSystemTime(new Date("2027-01-10T12:01:01Z"));
    await documentoDe({ plan: "generico" });

    expect(opcionesPedidas(falso)).toBe(2);
  });

  it("una falla no se guarda: el pedido siguiente vuelve a intentar", async () => {
    const falso = cms({ opciones: null });
    await documentoDe({});
    const bueno = cms({ opciones: opciones() });

    const documento = await documentoDe({});

    expect(documento.querySelector("a[href='/alta?plan=generico']")).not.toBeNull();
    expect(opcionesPedidas(falso) + opcionesPedidas(bueno)).toBe(2);
  });

  it("la página y su metadata comparten la misma lectura", async () => {
    const falso = cms({ opciones: opciones() });
    const modulo = await import("@/app/(marco)/alta/page");

    await Promise.all([documentoDe({}), modulo.generateMetadata()]);

    expect(opcionesPedidas(falso)).toBe(1);
  });
});

describe("la cookie axs_alta", () => {
  it("con la cookie viva ofrece seguir con la vista previa", async () => {
    cms({ opciones: opciones() });
    cookie.valor = CLAVE;

    const documento = await documentoDe({});

    expect(documento.body.textContent).toContain(T.seguir.aviso);
    expect(documento.querySelector(`a[href="/alta/${CLAVE}"]`)?.textContent).toBe(T.seguir.enlace);
  });

  it("también en las preguntas y en la consulta", async () => {
    cms({ opciones: opciones() });
    cookie.valor = CLAVE;

    for (const consulta of [{ plan: "generico", rubro: "perfumes" }, { plan: "aMedida" }]) {
      expect((await documentoDe(consulta)).querySelector(`a[href="/alta/${CLAVE}"]`), JSON.stringify(consulta)).not.toBeNull();
    }
  });

  it("sin la cookie, o con un valor que no tiene la forma de una clave, no ofrece nada ni le pregunta al CMS por él", async () => {
    const falso = cms({ opciones: opciones() });

    expect((await documentoDe({})).body.textContent).not.toContain(T.seguir.aviso);
    cookie.valor = "no-es-una-clave";
    const documento = await documentoDe({});
    expect(documento.body.textContent).not.toContain(T.seguir.aviso);
    expect(documento.body.innerHTML).not.toContain("no-es-una-clave");
    expect(falso.mock.calls.some(([entrada]) => String(entrada).endsWith("/api/altas/actual"))).toBe(false);
  });

  it("la cookie es una pista: se confirma con el CMS, con la clave solo en la cabecera", async () => {
    const falso = cms({ opciones: opciones() });
    cookie.valor = CLAVE;

    await documentoDe({});

    const llamadas = falso.mock.calls as Array<[RequestInfo | URL, RequestInit | undefined]>;
    const delResumen = llamadas.find(([entrada]) => String(entrada).endsWith("/api/altas/actual"));
    expect(new Headers(delResumen?.[1]?.headers).get("X-Clave-Del-Alta")).toBe(CLAVE);
    for (const [entrada] of llamadas) expect(String(entrada)).not.toContain(CLAVE);
  });

  it("si el CMS no la reconoce (vencida, pagada, descartada o inventada) no ofrece nada, en ninguna pantalla, y no escribe la clave", async () => {
    cms({ opciones: opciones(), actual: "noVale" });
    cookie.valor = CLAVE;

    for (const consulta of [{}, { plan: "generico", rubro: "perfumes" }, { plan: "aMedida" }]) {
      const documento = await documentoDe(consulta);
      expect(documento.body.textContent, JSON.stringify(consulta)).not.toContain(T.seguir.aviso);
      expect(documento.body.innerHTML).not.toContain(CLAVE);
    }
  });

  it("si el CMS no contesta no se sabe: se ofrece el enlace y la pantalla de destino dirá la verdad", async () => {
    for (const actual of ["falla", "caido"] as const) {
      cms({ opciones: opciones(), actual });
      olvidarLasOpciones();
      cookie.valor = CLAVE;

      expect((await documentoDe({})).querySelector(`a[href="/alta/${CLAVE}"]`), actual).not.toBeNull();
    }
  });
});

describe("no se indexa lo que no es la puerta de entrada", () => {
  it("el layout de /alta/** lleva noindex y nofollow, y la página /alta lo levanta para sí", async () => {
    const layout = await import("@/app/(marco)/alta/layout");
    const pagina = await import("@/app/(marco)/alta/page");

    cms({ opciones: opciones() });

    expect(layout.metadata.robots).toMatchObject({ index: false, follow: false });
    expect((await pagina.generateMetadata()).robots).toMatchObject({ index: true });
  });

  it("todo lo que hay debajo de /alta lleva además X-Robots-Tag: noindex, nofollow, también las rutas que no son páginas", async () => {
    const reglas = (await nextConfig.headers?.()) ?? [];
    const regla = reglas.find((candidata) => candidata.source === "/alta/:path+");

    expect(regla?.headers).toContainEqual({ key: "X-Robots-Tag", value: "noindex, nofollow" });
  });
});
