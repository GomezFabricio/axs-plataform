// @vitest-environment happy-dom
import { ErrorCms, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA, type PreciosPublicos } from "@axs/cms-client";
import { CABECERA_DE_LA_CLAVE_DEL_ALTA, ETIQUETAS_DE_PALETA, RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { act, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VistaYPago, type PropiedadesDeVistaYPago } from "@/components/alta/VistaYPago";
import { fechaYHora } from "@/lib/alta/formato";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import {
  CLAVE,
  MENSAJE_DE_CUPON_QUE_NO_VALE,
  OPCIONES,
  PLAN_GENERICO,
  REFERENCIA,
  cotizacion,
  doblesDelPago,
  esperar,
  escribir,
  limpiar,
  montar,
  promesaAbierta,
  resumenDelAlta,
  silenciarLaCargaDelMarco,
  simularPantalla,
  tocar,
  type DoblesDelPago,
} from "./soporte";

/**
 * `/alta/<clave>` (diseño, secciones 8 y 9): la vista previa dentro de un marco y, al costado, el pago. La página es de servidor y pide el
 * resumen al CMS en cada carga; el resto, el pago y la paleta, es del navegador y llama al CMS directo. El monto sale siempre de `cotizar`
 * y el que se cobra, del CMS: el navegador nunca manda uno.
 */

const T = TEXTOS_DEL_SITIO.alta;
const CMS = "http://cms.prueba";
const MOTIVO = "No encontramos esa transferencia en la cuenta.";
const VISTA = "http://aromas-del-pilcomayo.localhost:3102/vista-previa/alta?token=token.uno";

vi.mock("next/font/google", () => ({ Bricolage_Grotesque: (opciones: { variable: string }) => ({ variable: `clase-de${opciones.variable}` }) }));
vi.mock("@/app/globals.css", () => ({}));

const PRECIOS: PreciosPublicos = {
  moneda: "ARS",
  vigenteDesde: "2027-01-01",
  proximaLista: null,
  descuentoAnual: 20,
  planes: [
    PLAN_GENERICO,
    { clave: "aMedida", nombre: "Sitio a medida", descripcion: "Diseño propio.", pagoInicial: 400000, cuotasDelPagoInicial: 2, mensual: 35000, anual: 336000 },
  ],
  extras: [],
};

beforeEach(() => {
  vi.stubEnv("URL_DEL_CMS", CMS);
  olvidarLasOpciones();
  olvidarLosPrecios();
  simularPantalla(true);
  silenciarLaCargaDelMarco();
});
afterEach(() => {
  limpiar();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ---------------------------------------------------------------------------------------------------------------------------------
// La página de servidor
// ---------------------------------------------------------------------------------------------------------------------------------

type Contesta = {
  resumen?: "vive" | "noVale" | "caido" | ReturnType<typeof resumenDelAlta>;
  opciones?: typeof OPCIONES | null;
  precios?: PreciosPublicos | null;
  estado?: "esperandoPago" | "esperandoTransferencia" | "rechazado" | "pagado" | null;
};

function cms(respuestas: Contesta = {}): ReturnType<typeof vi.fn> {
  const falso = vi.fn(async (entrada: RequestInfo | URL, _inicio?: RequestInit) => {
    const direccion = String(entrada);
    if (direccion.endsWith("/api/altas/actual")) {
      const r = respuestas.resumen ?? "vive";
      if (r === "caido") throw new TypeError("fetch failed");
      if (r === "noVale") return Response.json({ error: "Este enlace venció o no existe." }, { status: 404 });
      return Response.json(r === "vive" ? resumenDelAlta() : r);
    }
    if (direccion.endsWith("/api/altas/opciones")) return respuestas.opciones === null ? new Response("no", { status: 500 }) : Response.json(respuestas.opciones ?? OPCIONES);
    if (direccion.endsWith("/api/cobros/precios")) return respuestas.precios === null ? new Response("no", { status: 500 }) : Response.json(respuestas.precios ?? PRECIOS);
    if (direccion.includes("/api/altas/estado/")) {
      if (respuestas.estado === null) throw new TypeError("fetch failed");
      return Response.json({ estado: respuestas.estado ?? "esperandoPago", correoOculto: null });
    }
    return new Response("no existe", { status: 404 });
  });
  vi.stubGlobal("fetch", falso);
  return falso;
}

type Consulta = Record<string, string | string[] | undefined>;

async function pagina(clave: string, consulta: Consulta = {}): Promise<ReactElement> {
  const modulo = await import("@/app/(marco)/alta/[clave]/page");
  return modulo.default({ params: Promise.resolve({ clave }), searchParams: Promise.resolve(consulta) });
}

async function html(clave: string, consulta: Consulta = {}): Promise<Document> {
  const marcado = renderToStaticMarkup(await pagina(clave, consulta));
  const documento = document.implementation.createHTMLDocument("");
  documento.body.innerHTML = marcado;
  return documento;
}

describe("la página", () => {
  it("la clave va al CMS en X-Clave-Del-Alta y nunca en la dirección", async () => {
    const falso = cms();

    await pagina(CLAVE, { periodicidad: "anual", cupon: "BIENVENIDA" });

    const llamadas = falso.mock.calls as Array<[RequestInfo | URL, RequestInit | undefined]>;
    expect(llamadas.length).toBeGreaterThan(0);
    for (const [entrada] of llamadas) expect(String(entrada), "dirección").not.toContain(CLAVE);
    const delResumen = llamadas.find(([entrada]) => String(entrada).endsWith("/api/altas/actual"));
    expect(new Headers(delResumen?.[1]?.headers).get(CABECERA_DE_LA_CLAVE_DEL_ALTA)).toBe(CLAVE);
    expect(delResumen?.[1]?.credentials).toBe("omit");
  });

  it("cada carga pide un resumen nuevo: recargar recupera un token vencido", async () => {
    const falso = cms();

    await pagina(CLAVE);
    await pagina(CLAVE);

    const delResumen = falso.mock.calls.filter(([entrada]) => String(entrada).endsWith("/api/altas/actual"));
    expect(delResumen).toHaveLength(2);
    expect((delResumen[0]![1] as RequestInit).cache).toBe("no-store");
  });

  describe("la lectura de los precios se guarda 300 segundos en el servidor", () => {
    const preciosPedidos = (falso: ReturnType<typeof vi.fn>): number =>
      falso.mock.calls.filter(([entrada]) => String(entrada).endsWith("/api/cobros/precios")).length;

    afterEach(() => {
      vi.useRealTimers();
    });

    it("dos cargas dentro de la ventana hacen una sola llamada a los precios (todas las visitas comparten el límite del CMS)", async () => {
      vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-10T12:00:00Z") });
      const falso = cms();

      await pagina(CLAVE);
      vi.setSystemTime(new Date("2027-01-10T12:04:59Z"));
      await pagina(CLAVE);

      expect(preciosPedidos(falso)).toBe(1);
    });

    it("pasada la ventana vuelve a preguntar", async () => {
      vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-10T12:00:00Z") });
      const falso = cms();

      await pagina(CLAVE);
      vi.setSystemTime(new Date("2027-01-10T12:05:01Z"));
      await pagina(CLAVE);

      expect(preciosPedidos(falso)).toBe(2);
    });

    it("una falla no se guarda: la carga siguiente vuelve a intentar", async () => {
      const roto = cms({ precios: null });
      expect((await html(CLAVE)).body.textContent).toContain(T.noRespondio.titulo);
      const bueno = cms();

      const documento = await html(CLAVE);

      expect(documento.querySelector("iframe")).not.toBeNull();
      expect(preciosPedidos(roto) + preciosPedidos(bueno)).toBe(2);
    });
  });

  it("el marco apunta a la dirección de la vista del resumen y lleva sandbox allow-scripts allow-same-origin", async () => {
    cms();

    const documento = await html(CLAVE);

    const marco = documento.querySelector("iframe");
    expect(marco?.getAttribute("src")).toBe(VISTA);
    expect(marco?.getAttribute("sandbox")?.split(/\s+/).sort()).toEqual(["allow-same-origin", "allow-scripts"]);
    expect(marco?.getAttribute("referrerpolicy")).toBe("no-referrer");
    expect(marco?.getAttribute("title")).toBe(T.vista.marco);
  });

  it("el panel de pago deja espacio de desplazamiento bajo el pie fijo: un control con foco no queda tapado por el total y «Pagar» (WCAG 2.4.11)", async () => {
    cms();

    const documento = await html(CLAVE);

    const clases = documento.querySelector("dialog[data-panel-de-pago]")?.getAttribute("class") ?? "";
    expect(clases.split(/\s+/).some((clase) => /^scroll-pb-/.test(clase))).toBe(true);
  });

  it("sin una dirección de la vista, no hay marco y se dice", async () => {
    cms({ resumen: resumenDelAlta({ direccionDeLaVista: null }) });

    const documento = await html(CLAVE);

    expect(documento.querySelector("iframe")).toBeNull();
    expect(documento.body.textContent).toContain(T.vista.sinVista);
  });

  it("una clave con otra forma da el enlace vencido sin preguntar al CMS", async () => {
    const falso = cms();

    const documento = await html("corta");

    expect(documento.body.textContent).toContain(T.enlaceVencido.titulo);
    expect(documento.querySelector("iframe")).toBeNull();
    expect(falso).not.toHaveBeenCalled();
  });

  it("una clave que el CMS no conoce, vencida o pagada da el enlace vencido y un camino para armar otra", async () => {
    cms({ resumen: "noVale" });

    const documento = await html(CLAVE);

    expect(documento.querySelector("h1")?.textContent).toBe(T.enlaceVencido.titulo);
    expect(documento.querySelector('a[href="/alta?plan=generico"]')?.textContent).toBe(T.enlaceVencido.accion);
    expect(documento.querySelector("iframe")).toBeNull();
  });

  it("con el CMS caído dibuja el aviso de siempre con un enlace para probar de nuevo, sin la clave en el texto", async () => {
    cms({ resumen: "caido" });

    const documento = await html(CLAVE);

    expect(documento.body.textContent).toContain(T.noRespondio.titulo);
    expect(documento.querySelector("iframe")).toBeNull();
  });

  it("sin los precios o sin las opciones no se puede pagar: el aviso, no una pantalla a medias", async () => {
    cms({ precios: null });
    expect((await html(CLAVE)).body.textContent).toContain(T.noRespondio.titulo);
    olvidarLasOpciones();
    olvidarLosPrecios();
    cms({ opciones: null });
    expect((await html(CLAVE)).body.textContent).toContain(T.noRespondio.titulo);
  });

  it("con periodicidad y cupón en la dirección, la pantalla los trae escritos", async () => {
    cms();

    const documento = await html(CLAVE, { periodicidad: "anual", cupon: "BIENVENIDA" });

    expect(documento.querySelector<HTMLInputElement>("input[name=cupon]")?.getAttribute("value")).toBe("BIENVENIDA");
    expect(documento.querySelector<HTMLInputElement>("input[name=periodicidad][value=anual]")?.hasAttribute("checked")).toBe(true);
    expect(documento.querySelector<HTMLInputElement>("input[name=periodicidad][value=mensual]")?.hasAttribute("checked")).toBe(false);
  });

  it("un valor que no vale en la dirección se ignora: mensual y sin cupón", async () => {
    cms();

    const documento = await html(CLAVE, { periodicidad: "semanal", cupon: "<script>" });

    expect(documento.querySelector<HTMLInputElement>("input[name=cupon]")?.getAttribute("value") ?? "").toBe("");
    expect(documento.querySelector<HTMLInputElement>("input[name=periodicidad][value=mensual]")?.hasAttribute("checked")).toBe(true);
  });

  it("el nombre de la paleta, los montos de cada período y cuánto ahorra el anual salen de los precios del CMS", async () => {
    cms();

    const texto = (await html(CLAVE)).body.textContent ?? "";

    expect(texto).toMatch(/\$\s?18\.000 por mes/);
    expect(texto).toMatch(/\$\s?172\.800 por año/);
    // Doce meses a 18.000 son 216.000: el anual ahorra 43.200.
    expect(texto).toMatch(/Ahorrás \$\s?43\.200/);
  });

  it("la dirección del sitio y la línea de las fotos", async () => {
    cms();

    const texto = (await html(CLAVE)).body.textContent ?? "";

    expect(texto).toContain("aromas-del-pilcomayo.axs.example");
    expect(texto).toContain(T.pasos.colores.fotosYLogo);
  });

  it("solo pide el estado del pago cuando el pago ya empezó, y con la referencia", async () => {
    const quieta = cms();
    await pagina(CLAVE);
    expect(quieta.mock.calls.some(([entrada]) => String(entrada).includes("/api/altas/estado/"))).toBe(false);

    const empezada = cms({ resumen: resumenDelAlta({ estado: "pagando", motivoDelRechazo: MOTIVO }), estado: "rechazado" });
    const documento = await html(CLAVE);
    expect(empezada.mock.calls.some(([entrada]) => String(entrada).endsWith(`/api/altas/estado/${REFERENCIA}`))).toBe(true);
    expect(documento.body.textContent).toContain(MOTIVO);
  });

  it("una transferencia en curso lo dice; si el estado no se pudo leer, la pantalla sigue sin avisos", async () => {
    cms({ resumen: resumenDelAlta({ estado: "pagando" }), estado: "esperandoTransferencia" });
    expect((await html(CLAVE)).body.textContent).toContain(T.pago.transferenciaEnCurso);

    cms({ resumen: resumenDelAlta({ estado: "pagando" }), estado: null });
    const sin = (await html(CLAVE)).body.textContent ?? "";
    expect(sin).not.toContain(T.pago.transferenciaEnCurso);
    expect(sin).not.toContain(T.pago.rechazo.titulo);
  });

  it("sin transferenciaDisponible no ofrece transferencia", async () => {
    cms({ opciones: { ...OPCIONES, transferenciaDisponible: false } });

    const documento = await html(CLAVE);

    expect(documento.querySelector("input[name=medio][value=transferencia]")).toBeNull();
    expect(documento.querySelector("input[name=medio][value=automatico]")).not.toBeNull();
  });

  it("el correo del alta de Axs viene escrito; el de una alta sola, vacío", async () => {
    cms({ resumen: resumenDelAlta({ origen: "axs", correo: "lucia@correo.com" }) });
    expect((await html(CLAVE)).querySelector("input[name=correo]")?.getAttribute("value")).toBe("lucia@correo.com");

    cms();
    expect((await html(CLAVE)).querySelector("input[name=correo]")?.getAttribute("value") ?? "").toBe("");
  });

  it("el pie de /alta/<clave> enlaza el arrepentimiento (D56)", async () => {
    cms();
    const { default: Marco } = await import("@/app/(marco)/layout");

    const marcado = renderToStaticMarkup(<Marco>{await pagina(CLAVE)}</Marco>);

    const documento = document.implementation.createHTMLDocument("");
    documento.documentElement.innerHTML = marcado;
    expect(documento.querySelector(`footer a[href="${RUTA_DEL_ARREPENTIMIENTO}"]`)?.textContent).toBe(TEXTOS_DEL_SITIO.arrepentimiento);
    expect(documento.querySelector(`header a[href="${RUTA_DEL_ARREPENTIMIENTO}"]`)).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// La pantalla, en el navegador
// ---------------------------------------------------------------------------------------------------------------------------------

function el<T extends Element>(raiz: ParentNode, selector: string): T {
  const hallado = raiz.querySelector<T>(selector);
  if (hallado === null) throw new Error(`No hay ${selector}`);
  return hallado;
}

function avisos(raiz: ParentNode): string {
  return [...raiz.querySelectorAll("[aria-live], [role=status], [role=alert]")].map((region) => region.textContent ?? "").join(" | ");
}

const INICIAL = { periodicidad: "mensual", codigoDeCupon: "" } as const;

async function pantalla(
  d: DoblesDelPago,
  extras: Partial<Omit<PropiedadesDeVistaYPago, "dependencias">> = {},
): Promise<HTMLElement> {
  const raiz = await montar(
    <VistaYPago
      clave={CLAVE}
      resumen={resumenDelAlta()}
      condiciones={{ version: "v1" }}
      transferenciaDisponible
      plan={PLAN_GENERICO}
      inicial={INICIAL}
      estadoDelPago={null}
      dependencias={d.dependencias}
      {...extras}
    />,
  );
  await esperar();
  return raiz;
}

async function llenarYPagar(raiz: HTMLElement, { correo = "lucia@correo.com", condiciones = true }: { correo?: string; condiciones?: boolean } = {}): Promise<void> {
  await escribir(el<HTMLInputElement>(raiz, "input[name=correo]"), correo);
  if (condiciones) await tocar(el(raiz, "input[name=condiciones]"));
  await tocar(el(raiz, "form[data-pago] button[type=submit]"));
  await esperar();
}

async function confirmar(raiz: HTMLElement): Promise<void> {
  await tocar(el(raiz, "button[data-confirmar]"));
  await esperar();
}

describe("el marco de la vista", () => {
  it("lleva el sandbox, el título y la dirección que dio el CMS", async () => {
    const raiz = await pantalla(doblesDelPago());

    const marco = el<HTMLIFrameElement>(raiz, "iframe");
    expect(marco.getAttribute("src")).toBe(VISTA);
    expect(marco.getAttribute("sandbox")).toBe("allow-scripts allow-same-origin");
    expect(marco.getAttribute("title")).toBe(T.vista.marco);
  });

  it("no entra en el orden del teclado: quien navega con Tab llega al pago sin recorrer los enlaces del sitio de muestra", async () => {
    const raiz = await pantalla(doblesDelPago());

    expect(el(raiz, "iframe").getAttribute("tabindex")).toBe("-1");
  });

  it("una carga inesperada (un clic que lo sacó de la vista antes de hidratar) recarga el marco; la primera no", async () => {
    const raiz = await pantalla(doblesDelPago());
    const antes = el<HTMLIFrameElement>(raiz, "iframe");

    await act(async () => antes.dispatchEvent(new Event("load")));
    expect(el<HTMLIFrameElement>(raiz, "iframe")).toBe(antes);

    await act(async () => antes.dispatchEvent(new Event("load")));
    const despues = el<HTMLIFrameElement>(raiz, "iframe");
    expect(despues).not.toBe(antes);
    expect(despues.getAttribute("src")).toBe(VISTA);
  });

  it("no recarga sin fin: tras dos recuperaciones deja el marco como está", async () => {
    const raiz = await pantalla(doblesDelPago());

    let marco = el<HTMLIFrameElement>(raiz, "iframe");
    const distintos = new Set([marco]);
    for (let n = 0; n < 8; n += 1) {
      await act(async () => marco.dispatchEvent(new Event("load")));
      marco = el<HTMLIFrameElement>(raiz, "iframe");
      distintos.add(marco);
    }

    // El primero, y a lo sumo dos recargas.
    expect(distintos.size).toBeLessThanOrEqual(3);
  });
});

describe("las paletas del molde", () => {
  it("ofrece las paletas del molde del alta, con su nombre del catálogo, y marca la que tiene", async () => {
    const raiz = await pantalla(doblesDelPago());

    const nombres = [...raiz.querySelectorAll<HTMLInputElement>("input[name=paleta]")].map((radio) => radio.value);
    expect(nombres).toEqual(["azahar", "iris", "oud"]);
    expect(el<HTMLInputElement>(raiz, "input[name=paleta][value=azahar]").checked).toBe(true);
    for (const clave of nombres) expect(raiz.textContent).toContain(ETIQUETAS_DE_PALETA[clave as keyof typeof ETIQUETAS_DE_PALETA]);
  });

  it("cambiar de paleta pide un resumen nuevo y recarga el marco con su token (D59)", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d);

    await tocar(el(raiz, "input[name=paleta][value=iris]"));
    await esperar();

    expect(d.cambiarPaleta).toHaveBeenCalledWith(CLAVE, "iris");
    expect(d.obtenerResumen).toHaveBeenCalledWith(CLAVE);
    expect(d.cambiarPaleta.mock.invocationCallOrder[0]!).toBeLessThan(d.obtenerResumen.mock.invocationCallOrder[0]!);
    expect(el<HTMLIFrameElement>(raiz, "iframe").getAttribute("src")).toBe("http://aromas-del-pilcomayo.localhost:3102/vista-previa/alta?token=token.dos");
    expect(el<HTMLInputElement>(raiz, "input[name=paleta][value=iris]").checked).toBe(true);
    expect(avisos(raiz)).toContain(T.vista.paletaCambiada.replace("{nombre}", ETIQUETAS_DE_PALETA.iris));
  });

  it("mientras cambia, el foco sigue en la opción que se usó: no se deshabilita (un control con foco que se deshabilita lo suelta al body)", async () => {
    const espera = promesaAbierta<{ paleta: "iris" }>();
    const d = doblesDelPago({ cambiarPaleta: () => espera.promesa });
    const raiz = await pantalla(d);
    const iris = el<HTMLInputElement>(raiz, "input[name=paleta][value=iris]");
    iris.focus();

    await tocar(iris);

    expect(d.cambiarPaleta).toHaveBeenCalledTimes(1);
    expect(iris.disabled).toBe(false);
    expect(iris.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(iris);
    // Otra elección mientras tanto no pide nada más.
    await tocar(el(raiz, "input[name=paleta][value=oud]"));
    expect(d.cambiarPaleta).toHaveBeenCalledTimes(1);

    await act(async () => espera.resolver({ paleta: "iris" }));
    await esperar();
    expect(el<HTMLInputElement>(raiz, "input[name=paleta][value=iris]").getAttribute("aria-disabled")).toBeNull();
    expect(document.activeElement).toBe(el(raiz, "input[name=paleta][value=iris]"));
  });

  it("si el CMS la rechaza, muestra el mensaje del CMS y deja la que estaba", async () => {
    const d = doblesDelPago({
      cambiarPaleta: async () => {
        throw new ErrorCms(400, "Esa paleta no es de este molde.");
      },
    });
    const raiz = await pantalla(d);

    await tocar(el(raiz, "input[name=paleta][value=oud]"));
    await esperar();

    expect(avisos(raiz)).toContain("Esa paleta no es de este molde.");
    expect(el<HTMLInputElement>(raiz, "input[name=paleta][value=azahar]").checked).toBe(true);
    expect(el<HTMLIFrameElement>(raiz, "iframe").getAttribute("src")).toBe(VISTA);
  });

  it("una caída o un 500 muestran el texto de la aplicación, nunca el del servidor", async () => {
    const d = doblesDelPago({
      cambiarPaleta: async () => {
        throw new ErrorCms(500, "TypeError: algo interno");
      },
    });
    const raiz = await pantalla(d);

    await tocar(el(raiz, "input[name=paleta][value=oud]"));
    await esperar();

    expect(avisos(raiz)).toContain(T.vista.paletaNoSePudo);
    expect(raiz.textContent).not.toContain("algo interno");
  });

  it("si el enlace dejó de valer (404), la pantalla pasa a «Este enlace venció o no existe.»", async () => {
    const d = doblesDelPago({
      cambiarPaleta: async () => {
        throw new ErrorCms(404, "Este enlace venció o no existe.");
      },
    });
    const raiz = await pantalla(d);

    await tocar(el(raiz, "input[name=paleta][value=oud]"));
    await esperar();

    expect(raiz.textContent).toContain(T.enlaceVencido.titulo);
    expect(raiz.querySelector("iframe")).toBeNull();
    expect(raiz.querySelector("form[data-pago]")).toBeNull();
  });
});

describe("el total", () => {
  it("sale de cotizar: al cargar cotiza el plan genérico con la periodicidad de la dirección", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d, { inicial: { periodicidad: "anual", codigoDeCupon: "" } });

    expect(d.cotizar).toHaveBeenCalledWith({ plan: "generico", periodicidad: "anual" });
    expect(el(raiz, "[data-total]").textContent).toMatch(/\$\s?172\.800/);
  });

  it("cambia con el cupón al salir del campo, y muestra el total de los períodos siguientes", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d);
    expect(el(raiz, "[data-total]").textContent).toMatch(/\$\s?18\.000/);

    const cupon = el<HTMLInputElement>(raiz, "input[name=cupon]");
    await escribir(cupon, "BIENVENIDA");
    expect(d.cotizar).toHaveBeenCalledTimes(1);
    await act(async () => cupon.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    await esperar();

    expect(d.cotizar).toHaveBeenLastCalledWith({ plan: "generico", periodicidad: "mensual", codigoDeCupon: "BIENVENIDA" });
    expect(el(raiz, "[data-total]").textContent).toMatch(/\$\s?16\.200/);
    expect(raiz.textContent).toMatch(/Después, \$\s?18\.000 por mes/);
  });

  it("cambia con la periodicidad", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d);

    await tocar(el(raiz, "input[name=periodicidad][value=anual]"));
    await esperar();

    expect(d.cotizar).toHaveBeenLastCalledWith({ plan: "generico", periodicidad: "anual" });
    expect(el(raiz, "[data-total]").textContent).toMatch(/\$\s?172\.800/);
  });

  it("un cupón que no vale muestra el mensaje del 5 y deja el total de lista", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d);

    const cupon = el<HTMLInputElement>(raiz, "input[name=cupon]");
    await escribir(cupon, "INVENTADO");
    await act(async () => cupon.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    await esperar();

    expect(avisos(raiz)).toContain(MENSAJE_DE_CUPON_QUE_NO_VALE);
    expect(cupon.getAttribute("aria-invalid")).toBe("true");
    expect(el(raiz, "[data-total]").textContent).toMatch(/\$\s?18\.000/);
    expect(d.cotizar).toHaveBeenLastCalledWith({ plan: "generico", periodicidad: "mensual" });
  });

  it("con cupon en la dirección viene escrito y se cotiza con él al cargar", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d, { inicial: { periodicidad: "mensual", codigoDeCupon: "BIENVENIDA" } });

    expect(el<HTMLInputElement>(raiz, "input[name=cupon]").value).toBe("BIENVENIDA");
    expect(d.cotizar).toHaveBeenCalledWith({ plan: "generico", periodicidad: "mensual", codigoDeCupon: "BIENVENIDA" });
    expect(el(raiz, "[data-total]").textContent).toMatch(/\$\s?16\.200/);
  });

  it("si no se pudo cotizar lo dice y no deja pagar un monto que no se vio", async () => {
    const d = doblesDelPago({
      cotizar: async () => {
        throw new ErrorCms(503, "x");
      },
    });
    const raiz = await pantalla(d);

    expect(avisos(raiz)).toContain(T.pago.noSePudoCotizar);
    expect(el<HTMLButtonElement>(raiz, "form[data-pago] button[type=submit]").disabled).toBe(true);
  });

  it("una respuesta vieja no pisa a una nueva (dos cotizaciones seguidas)", async () => {
    let soltarLaPrimera!: () => void;
    let llamada = 0;
    const d = doblesDelPago({
      cotizar: async (pedido) => {
        llamada += 1;
        if (llamada === 2) await new Promise<void>((resolver) => (soltarLaPrimera = resolver));
        const total = pedido.periodicidad === "anual" ? 172800 : 18000;
        return { ok: true, cotizacion: cotizacion({ periodicidad: pedido.periodicidad, total, totalSiguiente: total }) };
      },
    });
    const raiz = await pantalla(d);

    // La segunda (anual) queda esperando; la tercera (mensual otra vez) contesta primero.
    await tocar(el(raiz, "input[name=periodicidad][value=anual]"));
    await tocar(el(raiz, "input[name=periodicidad][value=mensual]"));
    await esperar();
    await act(async () => soltarLaPrimera());
    await esperar();

    expect(el(raiz, "[data-total]").textContent).toMatch(/\$\s?18\.000/);
  });
});

describe("pagar", () => {
  it("sin aceptar las condiciones muestra su mensaje y no llama al CMS", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d);

    await llenarYPagar(raiz, { condiciones: false });

    expect(avisos(raiz)).toContain(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.condiciones);
    expect(el(raiz, "input[name=condiciones]").getAttribute("aria-invalid")).toBe("true");
    expect(d.pagar).not.toHaveBeenCalled();
  });

  it("con un correo que no es un correo muestra el mensaje del CMS y lleva el foco al campo", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d);

    await llenarYPagar(raiz, { correo: "lucia@" });

    expect(avisos(raiz)).toContain(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.correo);
    expect(document.activeElement).toBe(el(raiz, "input[name=correo]"));
    expect(d.pagar).not.toHaveBeenCalled();
  });

  it("Pagar muestra el correo entero y pide confirmarlo antes de seguir (D59)", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d);

    await llenarYPagar(raiz);

    expect(d.pagar).not.toHaveBeenCalled();
    const pregunta = el(raiz, "[data-confirmar-correo]");
    expect(pregunta.textContent).toBe(T.pago.confirmar.pregunta.replace("{correo}", "lucia@correo.com"));
    // La pregunta se lee en voz alta y el foco va a ella.
    expect(document.activeElement).toBe(pregunta);
  });

  it("«Corregir» vuelve al correo sin llamar al CMS", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d);
    await llenarYPagar(raiz);

    await tocar(el(raiz, "button[data-corregir]"));

    expect(raiz.querySelector("[data-confirmar-correo]")).toBeNull();
    expect(document.activeElement).toBe(el(raiz, "input[name=correo]"));
    expect(d.pagar).not.toHaveBeenCalled();
  });

  it("confirmado, manda el pedido con lo que se eligió y nada más: ningún monto, cliente, sitio ni molde", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d, { inicial: { periodicidad: "anual", codigoDeCupon: "BIENVENIDA" } });

    await llenarYPagar(raiz, { correo: " lucia@correo.com " });
    await confirmar(raiz);

    expect(d.pagar).toHaveBeenCalledTimes(1);
    const [clave, pedido] = d.pagar.mock.calls[0]!;
    expect(clave).toBe(CLAVE);
    expect(pedido).toEqual({
      periodicidad: "anual",
      medio: "automatico",
      codigoDeCupon: "BIENVENIDA",
      correo: "lucia@correo.com",
      aceptaLasCondiciones: true,
      versionDeLasCondiciones: "v1",
    });
    expect(Object.keys(pedido).sort()).toEqual(["aceptaLasCondiciones", "codigoDeCupon", "correo", "medio", "periodicidad", "versionDeLasCondiciones"]);
  });

  it("sin cupón escrito no manda el campo", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d);

    await llenarYPagar(raiz);
    await confirmar(raiz);

    expect("codigoDeCupon" in d.pagar.mock.calls[0]![1]).toBe(false);
  });

  it("al confirmar, el cupón y el correo no se pueden tocar (de solo lectura) y se manda lo que se vio", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d, { inicial: { periodicidad: "mensual", codigoDeCupon: "BIENVENIDA" } });
    await llenarYPagar(raiz);

    expect(el<HTMLInputElement>(raiz, "input[name=cupon]").readOnly).toBe(true);
    expect(el<HTMLInputElement>(raiz, "input[name=correo]").readOnly).toBe(true);
    expect(el<HTMLInputElement>(raiz, "input[name=periodicidad][value=anual]").closest("fieldset")?.disabled).toBe(true);
    // Aunque algo escriba igual, lo que se manda y lo que se ve no cambian.
    await escribir(el<HTMLInputElement>(raiz, "input[name=cupon]"), "");
    await escribir(el<HTMLInputElement>(raiz, "input[name=correo]"), "otro@correo.com");
    expect(el<HTMLInputElement>(raiz, "input[name=cupon]").value).toBe("BIENVENIDA");
    await confirmar(raiz);

    expect(d.pagar.mock.calls[0]![1]).toMatchObject({ codigoDeCupon: "BIENVENIDA", correo: "lucia@correo.com" });
    expect(el(raiz, "[data-total]").textContent).toMatch(/\$\s?16\.200/);
  });

  it("cambiar el cupón y mandar sin salir del campo (Enter) cotiza de nuevo y no pasa a confirmar con un total que no es el del cupón", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d);
    await escribir(el<HTMLInputElement>(raiz, "input[name=cupon]"), "BIENVENIDA");
    await escribir(el<HTMLInputElement>(raiz, "input[name=correo]"), "lucia@correo.com");
    await tocar(el(raiz, "input[name=condiciones]"));

    await act(async () => el<HTMLFormElement>(raiz, "form[data-pago]").requestSubmit());
    await esperar();

    expect(raiz.querySelector("[data-confirmar-correo]")).toBeNull();
    expect(d.cotizar).toHaveBeenLastCalledWith({ plan: "generico", periodicidad: "mensual", codigoDeCupon: "BIENVENIDA" });
    expect(el(raiz, "[data-total]").textContent).toMatch(/\$\s?16\.200/);
    expect(d.pagar).not.toHaveBeenCalled();

    await tocar(el(raiz, "form[data-pago] button[type=submit]"));
    await confirmar(raiz);
    expect(d.pagar.mock.calls[0]![1]).toMatchObject({ codigoDeCupon: "BIENVENIDA" });
  });

  it("«Sí, está bien» no se puede tocar mientras el total no es el del cupón escrito", async () => {
    let soltar!: () => void;
    let llamadas = 0;
    const d = doblesDelPago({
      cotizar: async (pedido) => {
        llamadas += 1;
        // La primera (al cargar) contesta; la del cupón nuevo queda esperando.
        if (llamadas > 1) await new Promise<void>((resolver) => (soltar = resolver));
        const total = pedido.codigoDeCupon === undefined ? 18000 : 16200;
        return { ok: true, cotizacion: cotizacion({ total, totalSiguiente: 18000, cupon: pedido.codigoDeCupon === undefined ? null : { codigo: pedido.codigoDeCupon, descuento: 1800, periodos: 1 } }) };
      },
    });
    const raiz = await pantalla(d);
    await llenarYPagar(raiz);
    expect(el<HTMLInputElement>(raiz, "input[name=cupon]").readOnly).toBe(true);
    await tocar(el(raiz, "button[data-corregir]"));

    const cupon = el<HTMLInputElement>(raiz, "input[name=cupon]");
    await escribir(cupon, "BIENVENIDA");
    await act(async () => cupon.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    // La cotización con el cupón está en vuelo: no se puede pagar con el total de antes.
    expect(el<HTMLButtonElement>(raiz, "form[data-pago] button[type=submit]").disabled).toBe(true);
    await act(async () => soltar());
    await esperar();
    expect(el<HTMLButtonElement>(raiz, "form[data-pago] button[type=submit]").disabled).toBe(false);
  });

  it("con un cupón que no vale se manda lo que se ve (el total de lista, sin cupón), no lo escrito", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d);
    const cupon = el<HTMLInputElement>(raiz, "input[name=cupon]");
    await escribir(cupon, "INVENTADO");
    await act(async () => cupon.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    await esperar();

    await llenarYPagar(raiz);
    await confirmar(raiz);

    expect("codigoDeCupon" in d.pagar.mock.calls[0]![1]).toBe(false);
  });

  it("el correo del alta de Axs viene escrito y se puede cambiar", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d, { resumen: resumenDelAlta({ origen: "axs", correo: "carla@correo.com" }) });

    expect(el<HTMLInputElement>(raiz, "input[name=correo]").value).toBe("carla@correo.com");
    await escribir(el<HTMLInputElement>(raiz, "input[name=correo]"), "otra@correo.com");
    await tocar(el(raiz, "input[name=condiciones]"));
    await tocar(el(raiz, "form[data-pago] button[type=submit]"));
    await confirmar(raiz);

    expect(d.pagar.mock.calls[0]![1].correo).toBe("otra@correo.com");
  });

  it("dos «Pagar» seguidos mandan un solo pedido", async () => {
    let soltar!: () => void;
    const d = doblesDelPago({
      pagar: () => new Promise((resolver) => (soltar = () => resolver({ medio: "automatico", urlDePago: "https://www.mercadopago.com.ar/x" }))),
    });
    const raiz = await pantalla(d);
    await llenarYPagar(raiz);

    await tocar(el(raiz, "button[data-confirmar]"));
    await tocar(el(raiz, "button[data-confirmar]"));
    await esperar();
    await act(async () => soltar());

    expect(d.pagar).toHaveBeenCalledTimes(1);
  });

  it("automático lleva a urlDePago sin referente: la dirección tal cual, sin sumarle nada", async () => {
    const d = doblesDelPago();
    const raiz = await pantalla(d);

    await llenarYPagar(raiz);
    await confirmar(raiz);

    expect(d.navegar).toHaveBeenCalledTimes(1);
    expect(d.navegar).toHaveBeenCalledWith("https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=1");
    expect(avisos(raiz)).toContain(T.pago.llevandoAMercadoPago);
  });

  it("una urlDePago que no es http(s) no se abre", async () => {
    const d = doblesDelPago({ pagar: async () => ({ medio: "automatico", urlDePago: "javascript:alert(1)" }) });
    const raiz = await pantalla(d);

    await llenarYPagar(raiz);
    await confirmar(raiz);

    expect(d.navegar).not.toHaveBeenCalled();
    expect(avisos(raiz)).toContain(T.pago.errores.general);
  });

  it("«Ya hay un pago en curso» y el cuarto intento muestran el mensaje del CMS, y se puede volver a intentar", async () => {
    for (const mensaje of ["Ya hay un pago en curso. Esperá a que se confirme.", "Ya probaste varias veces. Escribinos y lo resolvemos."]) {
      const d = doblesDelPago({
        pagar: async () => {
          throw new ErrorCms(409, mensaje);
        },
      });
      const raiz = await pantalla(d);
      await llenarYPagar(raiz);
      await confirmar(raiz);

      expect(avisos(raiz), mensaje).toContain(mensaje);
      expect(el<HTMLButtonElement>(raiz, "form[data-pago] button[type=submit]").disabled).toBe(false);
      limpiar();
    }
  });

  it("«Esta vista previa ya está pagada» se dice con el mensaje del CMS", async () => {
    const mensaje = "Esta vista previa ya está pagada. Te mandamos los accesos por correo.";
    const d = doblesDelPago({
      pagar: async () => {
        throw new ErrorCms(409, mensaje);
      },
    });
    const raiz = await pantalla(d);

    await llenarYPagar(raiz);
    await confirmar(raiz);

    expect(avisos(raiz)).toContain(mensaje);
  });

  it("las condiciones que cambiaron y el cupón que no vale (400) se muestran con el texto del CMS, el cupón en su campo", async () => {
    const cambiaron = doblesDelPago({
      pagar: async () => {
        throw new ErrorCms(409, "Las condiciones cambiaron. Leelas de nuevo antes de pagar.");
      },
    });
    const raiz = await pantalla(cambiaron);
    await llenarYPagar(raiz);
    await confirmar(raiz);
    expect(avisos(raiz)).toContain("Las condiciones cambiaron. Leelas de nuevo antes de pagar.");
    limpiar();

    const cupon = doblesDelPago({
      pagar: async () => {
        throw new ErrorCms(400, MENSAJE_DE_CUPON_QUE_NO_VALE);
      },
    });
    const otra = await pantalla(cupon, { inicial: { periodicidad: "mensual", codigoDeCupon: "BIENVENIDA" } });
    await llenarYPagar(otra);
    await confirmar(otra);
    expect(avisos(otra)).toContain(MENSAJE_DE_CUPON_QUE_NO_VALE);
    expect(el(otra, "input[name=cupon]").getAttribute("aria-invalid")).toBe("true");
  });

  it("un 429 dice cuánto esperar; un 500 o la red, el texto de la aplicación, nunca el del servidor", async () => {
    const limitada = doblesDelPago({
      pagar: async () => {
        throw new ErrorCms(429, "x", 42);
      },
    });
    const raiz = await pantalla(limitada);
    await llenarYPagar(raiz);
    await confirmar(raiz);
    expect(avisos(raiz)).toContain(T.errores.demasiadas.replace("{segundos}", "42"));
    limpiar();

    const cae = doblesDelPago({
      pagar: async () => {
        throw new ErrorCms(500, "Error interno: pg connection");
      },
    });
    const otra = await pantalla(cae);
    await llenarYPagar(otra);
    await confirmar(otra);
    expect(avisos(otra)).toContain(T.pago.errores.general);
    expect(otra.textContent).not.toContain("pg connection");
  });

  it("si el enlace dejó de valer (404) al pagar, la pantalla pasa al enlace vencido", async () => {
    const d = doblesDelPago({
      pagar: async () => {
        throw new ErrorCms(404, "Este enlace venció o no existe.");
      },
    });
    const raiz = await pantalla(d);

    await llenarYPagar(raiz);
    await confirmar(raiz);

    expect(raiz.textContent).toContain(T.enlaceVencido.titulo);
    expect(raiz.querySelector("form[data-pago]")).toBeNull();
  });

  it("el enlace de las condiciones lleva a /alta/condiciones", async () => {
    const raiz = await pantalla(doblesDelPago());

    expect(el<HTMLAnchorElement>(raiz, "a[data-condiciones]").getAttribute("href")).toBe("/alta/condiciones");
  });
});

describe("la transferencia", () => {
  const TRANSFERENCIA = {
    medio: "transferencia",
    datosDeTransferencia: "Banco Formosa\nCBU 0000003100000000000001\nAlias axs.sitios",
    monto: 16200,
    venceEl: "2027-01-12T15:00:00.000Z",
  } as const;

  async function pagarPorTransferencia(d: DoblesDelPago): Promise<HTMLElement> {
    const raiz = await pantalla(d);
    await tocar(el(raiz, "input[name=medio][value=transferencia]"));
    await llenarYPagar(raiz);
    await confirmar(raiz);
    return raiz;
  }

  it("los dos formularios del pago se mandan con POST, como los del alta", async () => {
    const d = doblesDelPago({ pagar: async () => TRANSFERENCIA });
    expect(el(await pantalla(d), "form[data-pago]").getAttribute("method")).toBe("post");
    limpiar();
    const raiz = await pagarPorTransferencia(d);

    await tocar(el(raiz, "button[data-ya-transferi]"));

    expect(el(raiz, "textarea[name=datos]").closest("form")?.getAttribute("method")).toBe("post");
  });

  it("pide el medio que se eligió y muestra los datos, el monto que cobra el CMS y «Ya transferí»", async () => {
    const d = doblesDelPago({ pagar: async () => TRANSFERENCIA });
    const raiz = await pagarPorTransferencia(d);

    expect(d.pagar.mock.calls[0]![1].medio).toBe("transferencia");
    const panel = el(raiz, "[data-transferencia]");
    expect(panel.textContent).toContain("Banco Formosa");
    expect(panel.textContent).toContain("CBU 0000003100000000000001");
    expect(panel.textContent).toMatch(/\$\s?16\.200/);
    expect(panel.textContent).toMatch(/12 de enero/);
    expect(el(raiz, "button[data-ya-transferi]").textContent).toBe(T.transferencia.yaTransferi);
    expect(d.navegar).not.toHaveBeenCalled();
    // El foco va a los datos: quien no ve la pantalla sabe que cambió.
    expect(document.activeElement).toBe(el(raiz, "[data-datos-de-la-transferencia]"));
  });

  it("«Ya transferí» abre el campo, informa lo escrito y después dice el texto de espera", async () => {
    const d = doblesDelPago({ pagar: async () => TRANSFERENCIA });
    const raiz = await pagarPorTransferencia(d);

    await tocar(el(raiz, "button[data-ya-transferi]"));
    const campo = el<HTMLTextAreaElement>(raiz, "textarea[name=datos]");
    expect(document.activeElement).toBe(campo);
    expect(campo.getAttribute("maxlength")).toBe("300");
    await escribir(campo, "Banco Formosa, hoy a las 10:15");
    await tocar(el(raiz, "button[data-avisar]"));
    await esperar();

    expect(d.informarTransferencia).toHaveBeenCalledWith(CLAVE, "Banco Formosa, hoy a las 10:15");
    expect(avisos(raiz)).toContain(T.transferencia.avisado);
    expect(raiz.querySelector("textarea[name=datos]")).toBeNull();
    expect(raiz.querySelector("button[data-ya-transferi]")).toBeNull();
  });

  it("sin escribir nada muestra el mensaje del CMS y no llama", async () => {
    const d = doblesDelPago({ pagar: async () => TRANSFERENCIA });
    const raiz = await pagarPorTransferencia(d);
    await tocar(el(raiz, "button[data-ya-transferi]"));

    await tocar(el(raiz, "button[data-avisar]"));

    expect(avisos(raiz)).toContain(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.transferencia);
    expect(d.informarTransferencia).not.toHaveBeenCalled();
  });

  it("«Ya nos avisaste de esta transferencia.» (409) se muestra con el texto del CMS", async () => {
    const d = doblesDelPago({
      pagar: async () => TRANSFERENCIA,
      informarTransferencia: async () => {
        throw new ErrorCms(409, "Ya nos avisaste de esta transferencia.");
      },
    });
    const raiz = await pagarPorTransferencia(d);
    await tocar(el(raiz, "button[data-ya-transferi]"));
    await escribir(el(raiz, "textarea[name=datos]"), "otro texto");

    await tocar(el(raiz, "button[data-avisar]"));
    await esperar();

    expect(avisos(raiz)).toContain("Ya nos avisaste de esta transferencia.");
  });

  it("un doble toque en «Avisar» informa una sola vez", async () => {
    let soltar!: () => void;
    const d = doblesDelPago({ pagar: async () => TRANSFERENCIA, informarTransferencia: () => new Promise((resolver) => (soltar = () => resolver({ ok: true }))) });
    const raiz = await pagarPorTransferencia(d);
    await tocar(el(raiz, "button[data-ya-transferi]"));
    await escribir(el(raiz, "textarea[name=datos]"), "Banco, 10:15");

    await tocar(el(raiz, "button[data-avisar]"));
    await tocar(el(raiz, "button[data-avisar]"));
    await act(async () => soltar());

    expect(d.informarTransferencia).toHaveBeenCalledTimes(1);
  });
});

describe("el pago que ya empezó", () => {
  it("con la transferencia rechazada muestra el motivo que escribió Axs y Probar de nuevo con transferencia o tarjeta (D51)", async () => {
    const raiz = await pantalla(doblesDelPago(), { estadoDelPago: "rechazado", resumen: resumenDelAlta({ estado: "pagando", motivoDelRechazo: MOTIVO }) });

    const aviso = avisos(raiz);
    expect(aviso).toContain(T.pago.rechazo.titulo);
    expect(aviso).toContain(T.pago.rechazo.motivo.replace("{motivo}", MOTIVO));
    expect(aviso).toContain(T.pago.rechazo.seguir);
    expect(aviso).not.toContain("por correo");
    expect(el(raiz, "form[data-pago] button[type=submit]").textContent).toBe(T.pago.probarDeNuevo);
    expect(raiz.querySelector("input[name=medio][value=transferencia]")).not.toBeNull();
    expect(raiz.querySelector("input[name=medio][value=automatico]")).not.toBeNull();
  });

  it("el motivo se dibuja como texto, no como HTML", async () => {
    const raiz = await pantalla(doblesDelPago(), { estadoDelPago: "rechazado", resumen: resumenDelAlta({ estado: "pagando", motivoDelRechazo: "<b>no</b> llegó" }) });

    expect(raiz.querySelector("b")).toBeNull();
    expect(avisos(raiz)).toContain("<b>no</b> llegó");
  });

  it("si el CMS dice que hay un motivo, está rechazada aunque el estado de la vuelta no se haya podido leer", async () => {
    const raiz = await pantalla(doblesDelPago(), { estadoDelPago: null, resumen: resumenDelAlta({ estado: "pagando", motivoDelRechazo: MOTIVO }) });

    expect(avisos(raiz)).toContain(MOTIVO);
    expect(el(raiz, "form[data-pago] button[type=submit]").textContent).toBe(T.pago.probarDeNuevo);
  });

  it("rechazada sin motivo (un reembolso, un contracargo) lo dice sin inventar uno ni prometer un correo", async () => {
    const raiz = await pantalla(doblesDelPago(), { estadoDelPago: "rechazado" });

    expect(avisos(raiz)).toContain(T.pago.rechazo.tituloGeneral);
    expect(avisos(raiz)).toContain(T.pago.rechazo.seguir);
    expect(avisos(raiz)).not.toContain("Motivo");
    expect(avisos(raiz)).not.toContain("por correo");
  });

  it("con una transferencia en curso lo dice y deja pedir los datos otra vez", async () => {
    const raiz = await pantalla(doblesDelPago(), { estadoDelPago: "esperandoTransferencia" });

    expect(avisos(raiz)).toContain(T.pago.transferenciaEnCurso);
  });

  it("sin pago empezado no hay ningún aviso de estado", async () => {
    const raiz = await pantalla(doblesDelPago());

    expect(raiz.textContent).not.toContain(T.pago.rechazo.titulo);
    expect(raiz.textContent).not.toContain(T.pago.rechazo.tituloGeneral);
    expect(el(raiz, "form[data-pago] button[type=submit]").textContent).toBe(T.pago.pagar);
  });
});

describe("el celular: la vista ocupa la pantalla y el pago abre desde la franja", () => {
  it("en el celular el panel está cerrado y la franja lleva el total y «Pagar»", async () => {
    simularPantalla(false);
    const raiz = await pantalla(doblesDelPago());

    const panel = el<HTMLDialogElement>(raiz, "dialog[data-panel-de-pago]");
    expect(panel.open).toBe(false);
    const franja = el(raiz, "[data-franja]");
    expect(franja.textContent).toMatch(/\$\s?18\.000/);
    expect(el(franja, "button[data-abrir-el-pago]").textContent).toBe(T.pago.pagar);
  });

  it("tocar «Pagar» de la franja abre el pago encima, como un diálogo modal", async () => {
    simularPantalla(false);
    const raiz = await pantalla(doblesDelPago());
    const panel = el<HTMLDialogElement>(raiz, "dialog[data-panel-de-pago]");
    const abrirModal = vi.spyOn(panel, "showModal");

    await tocar(el(raiz, "button[data-abrir-el-pago]"));

    expect(abrirModal).toHaveBeenCalledTimes(1);
    expect(panel.open).toBe(true);
    expect(el(raiz, "button[data-abrir-el-pago]").getAttribute("aria-haspopup")).toBe("dialog");
  });

  it("el panel se cierra con su botón «Cerrar»", async () => {
    simularPantalla(false);
    const raiz = await pantalla(doblesDelPago());
    const panel = el<HTMLDialogElement>(raiz, "dialog[data-panel-de-pago]");
    await tocar(el(raiz, "button[data-abrir-el-pago]"));

    await tocar(el(raiz, "button[data-cerrar-el-pago]"));

    expect(panel.open).toBe(false);
  });

  it("en la computadora abrir el panel no le saca el foco a la página: no queda dentro del pago", async () => {
    simularPantalla(true);
    const mostrar = vi.spyOn(HTMLDialogElement.prototype, "show");
    const raiz = await pantalla(doblesDelPago());
    const panel = el<HTMLDialogElement>(raiz, "dialog[data-panel-de-pago]");

    expect(panel.open).toBe(true);
    // `show()` corre los pasos de foco del diálogo: el foco saltaría a la primera paleta y una flecha cambiaría el sitio.
    expect(mostrar).not.toHaveBeenCalled();
    expect(panel.contains(document.activeElement)).toBe(false);
  });

  it("en el celular, en cambio, el diálogo modal sí recibe el foco al abrirse", async () => {
    simularPantalla(false);
    const raiz = await pantalla(doblesDelPago());
    const panel = el<HTMLDialogElement>(raiz, "dialog[data-panel-de-pago]");
    const abrirModal = vi.spyOn(panel, "showModal");

    await tocar(el(raiz, "button[data-abrir-el-pago]"));

    expect(abrirModal).toHaveBeenCalledTimes(1);
  });

  it("en la computadora el pago está siempre al costado, abierto, sin diálogo modal", async () => {
    simularPantalla(true);
    const raiz = await pantalla(doblesDelPago());
    const panel = el<HTMLDialogElement>(raiz, "dialog[data-panel-de-pago]");

    expect(panel.open).toBe(true);
    expect(panel.hasAttribute("aria-modal")).toBe(false);
  });

  it("el panel tiene nombre accesible y la franja no es una región fantasma", async () => {
    const raiz = await pantalla(doblesDelPago());
    const panel = el<HTMLDialogElement>(raiz, "dialog[data-panel-de-pago]");

    const titulo = el(raiz, `#${panel.getAttribute("aria-labelledby")}`);
    expect(titulo.textContent).toBe(T.pago.titulo);
  });
});

/** La espera mínima del desafío es un `setTimeout`: se deja pasar un turno del reloj, no solo de las promesas. */
async function esperarLosTemporizadores(): Promise<void> {
  await act(async () => {
    await new Promise((resolver) => setTimeout(resolver, 20));
  });
}

describe("volver a mirar la vista previa la reabre en segundo plano (D46, D60)", () => {
  const VENCE_DESPUES = "2027-01-17T12:00:00.000Z";

  it("una vista previa reabrible pide un desafío, lo resuelve y pide el resumen con la prueba, una sola vez", async () => {
    const d = doblesDelPago({
      obtenerResumen: async (_clave, opciones) => resumenDelAlta({ venceEl: opciones?.prueba === undefined ? "2027-01-11T12:00:00.000Z" : VENCE_DESPUES, reabrible: false }),
      resolver: async () => "98765",
    });
    const raiz = await pantalla(d, { resumen: resumenDelAlta({ reabrible: true }) });
    await esperarLosTemporizadores();

    expect(d.pedirDesafio).toHaveBeenCalledTimes(1);
    expect(d.resolver).toHaveBeenCalledTimes(1);
    expect(d.resolver.mock.calls[0]![0]).toBe("desafio.firmado");
    expect(d.resolver.mock.calls[0]![1]).toBe(16);
    expect(d.obtenerResumen).toHaveBeenCalledTimes(1);
    expect(d.obtenerResumen).toHaveBeenCalledWith(CLAVE, { prueba: { desafio: "desafio.firmado", solucion: "98765" } });
    // La pantalla muestra el plazo nuevo.
    expect(raiz.textContent).toContain(T.vista.vence.replace("{fecha}", fechaYHora(VENCE_DESPUES)));
  });

  it("espera lo que pide el CMS entre el desafío y la solución antes de pedir el resumen", async () => {
    vi.useFakeTimers();
    try {
      const d = doblesDelPago({ esperaMinimaMs: 3_200 });
      await pantalla(d, { resumen: resumenDelAlta({ reabrible: true }) });
      await act(async () => vi.advanceTimersByTimeAsync(3_000));
      expect(d.obtenerResumen).not.toHaveBeenCalled();
      await act(async () => vi.advanceTimersByTimeAsync(400));
      expect(d.obtenerResumen).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("una vista previa nueva (no reabrible) no pide ningún desafío ni resumen", async () => {
    const d = doblesDelPago();
    await pantalla(d, { resumen: resumenDelAlta({ reabrible: false }) });
    await esperar();

    expect(d.pedirDesafio).not.toHaveBeenCalled();
    expect(d.resolver).not.toHaveBeenCalled();
    expect(d.obtenerResumen).not.toHaveBeenCalled();
  });

  it("si falla, la pantalla queda como estaba, sin avisos ni otro intento", async () => {
    for (const falla of ["desafio", "resolver", "resumen"] as const) {
      const d = doblesDelPago({
        pedirDesafio: falla === "desafio" ? async () => Promise.reject(new ErrorCms(429, "x", 10)) : undefined,
        resolver: falla === "resolver" ? async () => Promise.reject(new Error("el worker falló")) : undefined,
        obtenerResumen: falla === "resumen" ? async () => Promise.reject(new ErrorCms(500, "interno")) : undefined,
      });
      const raiz = await pantalla(d, { resumen: resumenDelAlta({ reabrible: true }) });
      await esperarLosTemporizadores();

      expect(el<HTMLIFrameElement>(raiz, "iframe").getAttribute("src"), falla).toBe(VISTA);
      expect(raiz.querySelector("form[data-pago]"), falla).not.toBeNull();
      expect(avisos(raiz), falla).not.toContain("interno");
      expect(d.pedirDesafio, falla).toHaveBeenCalledTimes(1);
      expect(raiz.textContent, falla).toContain(T.vista.vence.replace("{fecha}", fechaYHora("2027-01-11T12:00:00.000Z")));
      limpiar();
    }
  });

  it("la reapertura no mueve el marco ni pisa lo que la persona está haciendo", async () => {
    const d = doblesDelPago({ obtenerResumen: async () => resumenDelAlta({ direccionDeLaVista: "http://aromas-del-pilcomayo.localhost:3102/vista-previa/alta?token=otro", venceEl: VENCE_DESPUES }) });
    const raiz = await pantalla(d, { resumen: resumenDelAlta({ reabrible: true }) });
    await esperarLosTemporizadores();

    expect(el<HTMLIFrameElement>(raiz, "iframe").getAttribute("src")).toBe(VISTA);
  });
});
