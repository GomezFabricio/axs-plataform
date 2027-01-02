// @vitest-environment happy-dom
import { ErrorCms, type EstadoDelAlta } from "@axs/cms-client";
import { act, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Esperando } from "@/components/alta/Esperando";
import type { DependenciasDeLaVuelta } from "@/lib/alta/dependencias";
import { dependenciasDeLaVueltaReales } from "@/lib/alta/dependencias";
import { esperaHastaLaProxima, ESPERA_TRAS_UN_FALLO_MS, MAXIMO_DE_ESPERA_MS } from "@/lib/alta/espera";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import { CLAVE, REFERENCIA, limpiar, montar, tocar } from "./soporte";

/**
 * `/alta/listo/<referencia>` (diseño, sección 9, «La vuelta»; D59): lo que ve la persona cuando Mercado Pago, o la transferencia, la devuelve
 * al sitio. La página es de servidor y no le pide nada al CMS (todas las personas comparten la dirección del servidor de Axs y el CMS
 * limita por dirección): es el navegador el que pregunta `GET /api/altas/estado/<referencia>`, cada 3 segundos durante dos minutos y
 * después cada 15, y se detiene al llegar a un estado final. Nunca da por pagado lo que diga la dirección de vuelta: solo lo que contesta el
 * CMS, que no trae más que `estado` y `correoOculto`.
 */

const cookie = vi.hoisted(() => ({ valor: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (nombre: string) => (nombre === "axs_alta" && cookie.valor !== undefined ? { name: nombre, value: cookie.valor } : undefined) }),
}));
// La hoja de estilos y las fuentes las resuelve Next: acá no hacen falta.
vi.mock("next/font/google", () => ({ Bricolage_Grotesque: (opciones: { variable: string }) => ({ variable: `clase-de${opciones.variable}` }) }));
vi.mock("@/app/globals.css", () => ({}));

const T = TEXTOS_DEL_SITIO.alta.vuelta;
const CMS = "http://cms.prueba";
const MS = 1_000;

beforeEach(() => {
  cookie.valor = undefined;
  vi.useFakeTimers();
  // En el navegador (happy-dom tiene `window`) la dirección del CMS es la pública.
  vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", CMS);
});
afterEach(() => {
  limpiar();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Respuesta = EstadoDelAlta | Error;

interface Doble {
  dependencias: DependenciasDeLaVuelta;
  consultarEstado: ReturnType<typeof vi.fn<DependenciasDeLaVuelta["consultarEstado"]>>;
  /** Lo que contestará de ahora en más. */
  contestar: (respuesta: Respuesta) => void;
}

/** El CMS como lo ve la pantalla: contesta lo último que se le dijo, o falla si lo último es un error. */
function cms(inicial: Respuesta = { estado: "esperandoPago", correoOculto: null }): Doble {
  let actual = inicial;
  const consultarEstado = vi.fn<DependenciasDeLaVuelta["consultarEstado"]>(async () => {
    if (actual instanceof Error) throw actual;
    return actual;
  });
  return { dependencias: { consultarEstado }, consultarEstado, contestar: (respuesta) => void (actual = respuesta) };
}

async function pasar(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

async function mostrar(doble: Doble, propiedades: { direccionDeLaVista?: string | null } = {}): Promise<HTMLElement> {
  const raiz = await montar(<Esperando referencia={REFERENCIA} direccionDeLaVista={propiedades.direccionDeLaVista ?? null} dependencias={doble.dependencias} />);
  // La primera pregunta sale al montar: se deja que su respuesta llegue.
  await pasar(0);
  return raiz;
}

function el<E extends Element = HTMLElement>(raiz: ParentNode, selector: string): E {
  const encontrado = raiz.querySelector<E>(selector);
  if (encontrado === null) throw new Error(`no hay nada que coincida con ${selector}`);
  return encontrado;
}

const lo = (raiz: HTMLElement): string => (el(raiz, "[role=status]").textContent ?? "").replace(/\s+/g, " ").trim();

describe("el ritmo de las preguntas", () => {
  it("pregunta cada 3 segundos durante dos minutos y después cada 15 (relojes falsos)", async () => {
    const doble = cms();
    await mostrar(doble);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(1);

    await pasar(3 * MS - 1);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(1);
    await pasar(1);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(2);

    // Hasta el segundo 120, una pregunta cada 3 segundos: las de 0, 3, 6, ..., 120.
    await pasar(117 * MS);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(41);

    // Después, una cada 15.
    await pasar(15 * MS - 1);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(41);
    await pasar(1);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(42);
    await pasar(15 * MS);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(43);
  });

  it("la cadencia es una función pura del tiempo que lleva esperando", () => {
    expect(esperaHastaLaProxima(0)).toBe(3 * MS);
    expect(esperaHastaLaProxima(119_999)).toBe(3 * MS);
    expect(esperaHastaLaProxima(120_000)).toBe(15 * MS);
    expect(esperaHastaLaProxima(MAXIMO_DE_ESPERA_MS - 1)).toBe(15 * MS);
  });

  it("no se hace una pregunta encima de la otra: si el CMS tarda, la siguiente espera a que conteste", async () => {
    let contestar: (estado: EstadoDelAlta) => void = () => undefined;
    const consultarEstado = vi.fn<DependenciasDeLaVuelta["consultarEstado"]>(() => new Promise<EstadoDelAlta>((resolver) => void (contestar = resolver)));
    await montar(<Esperando referencia={REFERENCIA} direccionDeLaVista={null} dependencias={{ consultarEstado }} />);

    await pasar(30 * MS);
    expect(consultarEstado).toHaveBeenCalledTimes(1);

    contestar({ estado: "esperandoPago", correoOculto: null });
    await pasar(3 * MS);
    expect(consultarEstado).toHaveBeenCalledTimes(2);
  });

  it("deja de preguntar al llegar a accesosEnviados", async () => {
    const doble = cms({ estado: "accesosEnviados", correoOculto: "a***@gmail.com" });
    await mostrar(doble);

    await pasar(10 * 60 * MS);

    expect(doble.consultarEstado).toHaveBeenCalledTimes(1);
  });

  it("con accesosDemorados dice que Axs escribe en el día y deja de preguntar (D59)", async () => {
    const doble = cms({ estado: "accesosDemorados", correoOculto: "a***@gmail.com" });
    const raiz = await mostrar(doble);

    expect(lo(raiz)).toContain("Hubo una demora con tus accesos. Axs te escribe en el día.");
    await pasar(10 * 60 * MS);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(1);
  });

  it("al cambiar de estado sigue donde corresponde: de esperandoPago a pagado y de pagado a accesosEnviados, y ahí para", async () => {
    const doble = cms();
    const raiz = await mostrar(doble);
    expect(lo(raiz)).toContain(T.esperandoPago);

    doble.contestar({ estado: "pagado", correoOculto: "a***@gmail.com" });
    await pasar(3 * MS);
    expect(lo(raiz)).toContain(T.pagado.replace("{correo}", "a***@gmail.com"));

    doble.contestar({ estado: "accesosEnviados", correoOculto: "a***@gmail.com" });
    await pasar(3 * MS);
    expect(lo(raiz)).toContain(T.accesosEnviados.replace("{correo}", "a***@gmail.com"));
    const preguntas = doble.consultarEstado.mock.calls.length;

    await pasar(5 * 60 * MS);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(preguntas);
  });

  it("al salir de la página deja de preguntar", async () => {
    const doble = cms();
    await mostrar(doble);
    limpiar();

    await pasar(60 * MS);

    expect(doble.consultarEstado).toHaveBeenCalledTimes(1);
  });
});

describe("lo que dice cada estado", () => {
  it("al llegar, antes de que el CMS conteste, dice que está revisando, en una región que se anuncia", async () => {
    const consultarEstado = vi.fn<DependenciasDeLaVuelta["consultarEstado"]>(() => new Promise<EstadoDelAlta>(() => undefined));
    const raiz = await montar(<Esperando referencia={REFERENCIA} direccionDeLaVista={null} dependencias={{ consultarEstado }} />);

    expect(el(raiz, "h1").textContent).toBe(T.titulo);
    expect(el(raiz, "[role=status]").getAttribute("aria-live")).toBe("polite");
    expect(lo(raiz)).toBe(T.revisando);
  });

  it("con esperandoPago dice que se está esperando la confirmación y que la página se actualiza sola", async () => {
    const raiz = await mostrar(cms({ estado: "esperandoPago", correoOculto: null }));

    expect(lo(raiz)).toBe(T.esperandoPago);
  });

  it("con esperandoTransferencia dice que Axs la confirma en el día hábil y que los accesos llegan por correo", async () => {
    const raiz = await mostrar(cms({ estado: "esperandoTransferencia", correoOculto: null }));

    expect(lo(raiz)).toBe(T.esperandoTransferencia);
  });

  it("con pagado dice que los accesos están saliendo", async () => {
    const raiz = await mostrar(cms({ estado: "pagado", correoOculto: null }));

    expect(lo(raiz)).toBe(T.pagadoSinCorreo);
    expect(T.pagadoSinCorreo).toMatch(/accesos/);
  });

  it("con pagado y el correo tapado, dice adónde van los accesos", async () => {
    const raiz = await mostrar(cms({ estado: "pagado", correoOculto: "l***@correo.com" }));

    expect(lo(raiz)).toBe(T.pagado.replace("{correo}", "l***@correo.com"));
  });

  it("con accesosEnviados dice a qué correo", async () => {
    const raiz = await mostrar(cms({ estado: "accesosEnviados", correoOculto: "l***@correo.com" }));

    expect(lo(raiz)).toContain(T.accesosEnviados.replace("{correo}", "l***@correo.com"));
    expect(lo(raiz)).toContain(T.revisarNoDeseado);
  });

  it("con accesosEnviados y sin correo, no inventa uno", async () => {
    const raiz = await mostrar(cms({ estado: "accesosEnviados", correoOculto: null }));

    expect(lo(raiz)).toContain(T.accesosEnviadosSinCorreo);
    expect(lo(raiz)).not.toContain("{correo}");
  });

  it("el correo viene como texto: no se interpreta como marcado", async () => {
    const raiz = await mostrar(cms({ estado: "accesosEnviados", correoOculto: "<img src=x onerror=alert(1)>@x.com" }));

    expect(raiz.querySelector("img")).toBeNull();
    expect(lo(raiz)).toContain("<img src=x onerror=alert(1)>@x.com");
  });

  it("con vencido, el enlace vencido de siempre, con su camino para armar otra vista previa, y deja de preguntar", async () => {
    const doble = cms({ estado: "vencido", correoOculto: null });
    const raiz = await mostrar(doble);

    expect(el(raiz, "h1").textContent).toBe(TEXTOS_DEL_SITIO.alta.enlaceVencido.titulo);
    expect(el<HTMLAnchorElement>(raiz, "a").getAttribute("href")).toBe("/alta?plan=generico");
    await pasar(5 * 60 * MS);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(1);
  });

  it("con una referencia que el CMS no conoce (vencido, igual que una vencida) dice lo mismo que una vencida", async () => {
    const desconocida = await mostrar(cms({ estado: "vencido", correoOculto: null }));
    const html = desconocida.innerHTML;
    limpiar();

    const vencida = await mostrar(cms({ estado: "vencido", correoOculto: null }));

    expect(vencida.innerHTML).toBe(html);
  });

  it("ningún estado lleva raya larga", () => {
    const textos = Object.values(T).flatMap((valor) => (typeof valor === "string" ? [valor] : Object.values(valor)));

    expect(textos.filter((texto) => texto.includes("\u2014"))).toEqual([]);
  });
});

describe("con rechazado", () => {
  it("ofrece volver a la vista previa con la clave de la cookie, y deja de preguntar", async () => {
    const doble = cms({ estado: "rechazado", correoOculto: null });
    const raiz = await mostrar(doble, { direccionDeLaVista: `/alta/${CLAVE}` });

    expect(lo(raiz)).toContain(TEXTOS_DEL_SITIO.alta.pago.rechazo.tituloGeneral);
    const enlace = el<HTMLAnchorElement>(raiz, "[data-volver-a-la-vista]");
    expect(enlace.getAttribute("href")).toBe(`/alta/${CLAVE}`);
    expect(enlace.textContent).toBe(T.rechazado.volver);
    expect(raiz.querySelector("[data-armar-otra]")).toBeNull();
    await pasar(5 * 60 * MS);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(1);
  });

  it("sin cookie, ofrece empezar de nuevo y no dice nada de una vista previa que no encuentra", async () => {
    const raiz = await mostrar(cms({ estado: "rechazado", correoOculto: null }), { direccionDeLaVista: null });

    const enlace = el<HTMLAnchorElement>(raiz, "[data-armar-otra]");
    expect(enlace.getAttribute("href")).toBe("/alta?plan=generico");
    expect(enlace.textContent).toBe(T.rechazado.empezarDeNuevo);
    expect(raiz.querySelector("[data-volver-a-la-vista]")).toBeNull();
  });

  it("el foco va al título: quien lee con teclado sigue desde lo que cambió", async () => {
    const raiz = await mostrar(cms({ estado: "rechazado", correoOculto: null }), { direccionDeLaVista: `/alta/${CLAVE}` });

    expect(document.activeElement).toBe(el(raiz, "h1"));
  });

  it("no cuenta el motivo del rechazo: esta ruta no lo sabe", async () => {
    const raiz = await mostrar(cms({ estado: "rechazado", correoOculto: null }), { direccionDeLaVista: `/alta/${CLAVE}` });

    expect(raiz.textContent).not.toMatch(/motivo/i);
  });
});

describe("nunca da por pagado lo que no dice el CMS", () => {
  it("nunca dice pagado por lo que trae la dirección", async () => {
    // Mercado Pago vuelve con `?status=approved&collection_status=approved`: la página no lo mira.
    window.history.replaceState(null, "", `/alta/listo/${REFERENCIA}?status=approved&collection_status=approved&payment_id=1`);
    const doble = cms({ estado: "esperandoPago", correoOculto: null });

    const raiz = await mostrar(doble);

    expect(lo(raiz)).toBe(T.esperandoPago);
    expect(raiz.textContent).not.toContain(T.pagadoSinCorreo);
    expect(raiz.textContent).not.toContain(T.accesosEnviadosSinCorreo);
    window.history.replaceState(null, "", "/");
  });

  it("antes de que el CMS conteste no dice ningún estado: solo que está revisando", async () => {
    window.history.replaceState(null, "", `/alta/listo/${REFERENCIA}?status=approved`);
    const consultarEstado = vi.fn<DependenciasDeLaVuelta["consultarEstado"]>(() => new Promise<EstadoDelAlta>(() => undefined));

    const raiz = await montar(<Esperando referencia={REFERENCIA} direccionDeLaVista={null} dependencias={{ consultarEstado }} />);

    expect(lo(raiz)).toBe(T.revisando);
    window.history.replaceState(null, "", "/");
  });

  it("la pregunta real va a /api/altas/estado/<referencia>, sin cookies, y sin ninguna otra cosa de la dirección", async () => {
    window.history.replaceState(null, "", `/alta/listo/${REFERENCIA}?status=approved&payment_id=1`);
    const falso = vi.fn(async (_entrada: RequestInfo | URL, _inicio?: RequestInit) => Response.json({ estado: "pagado", correoOculto: null }));
    vi.stubGlobal("fetch", falso);

    const estado = await dependenciasDeLaVueltaReales().consultarEstado(REFERENCIA);

    expect(estado).toEqual({ estado: "pagado", correoOculto: null });
    const [entrada, inicio] = falso.mock.calls[0]!;
    expect(String(entrada)).toBe(`${CMS}/api/altas/estado/${REFERENCIA}`);
    expect(inicio?.credentials).toBe("omit");
    window.history.replaceState(null, "", "/");
  });

  it("si el CMS trajera más que { estado, correoOculto }, la pantalla no lo muestra ni lo toma por una respuesta", async () => {
    const falso = vi.fn(async () => Response.json({ estado: "pagado", correoOculto: null, clienta: "Lucía Benítez", monto: 18000, clave: CLAVE }));
    vi.stubGlobal("fetch", falso);

    const raiz = await montar(<Esperando referencia={REFERENCIA} direccionDeLaVista={null} />);
    await pasar(0);

    expect(raiz.textContent).not.toContain("Lucía");
    expect(raiz.textContent).not.toContain("18");
    expect(raiz.textContent).not.toContain(CLAVE);
    expect(lo(raiz)).not.toContain(T.pagadoSinCorreo);
    expect(lo(raiz)).toContain(T.sinConexion);
  });
});

describe("cuando el CMS no contesta", () => {
  it("dice que no pudo revisar y que sigue intentando, sin esperar menos de 15 segundos para la próxima", async () => {
    const doble = cms(new TypeError("fetch failed"));
    const raiz = await mostrar(doble);

    expect(lo(raiz)).toContain(T.sinConexion);
    await pasar(ESPERA_TRAS_UN_FALLO_MS - 1);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(1);
    await pasar(1);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(2);
  });

  it("cuando vuelve, el aviso se va y se lee el estado", async () => {
    const doble = cms(new ErrorCms(500, "No se pudo consultar el estado"));
    const raiz = await mostrar(doble);
    expect(lo(raiz)).toContain(T.sinConexion);

    doble.contestar({ estado: "pagado", correoOculto: null });
    await pasar(ESPERA_TRAS_UN_FALLO_MS);

    expect(lo(raiz)).not.toContain(T.sinConexion);
    expect(lo(raiz)).toContain(T.pagadoSinCorreo);
  });

  it("con un 429 espera lo que pide el CMS (Retry-After), si es más que lo habitual", async () => {
    const doble = cms(new ErrorCms(429, "Demasiadas solicitudes", 60));
    await mostrar(doble);

    await pasar(59 * MS);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(1);
    await pasar(1 * MS);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(2);
  });

  it("un 404 del CMS no es una caída: se lee como vencido", async () => {
    const doble = cms(new ErrorCms(404, "Este enlace venció o no existe."));
    const raiz = await mostrar(doble);

    expect(el(raiz, "h1").textContent).toBe(TEXTOS_DEL_SITIO.alta.enlaceVencido.titulo);
    await pasar(60 * MS);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(1);
  });
});

describe("el tope de la espera", () => {
  it("a la media hora deja de preguntar solo y ofrece revisar de nuevo, que vuelve a empezar el ritmo", async () => {
    const doble = cms();
    const raiz = await mostrar(doble);

    await pasar(MAXIMO_DE_ESPERA_MS + 60 * MS);

    const antes = doble.consultarEstado.mock.calls.length;
    expect(lo(raiz)).toContain(T.dejamosDeRevisar);
    // La cuenta total está acotada: 41 preguntas en los dos primeros minutos y una cada 15 segundos hasta la media hora.
    expect(antes).toBeLessThanOrEqual(41 + Math.ceil((MAXIMO_DE_ESPERA_MS - 120 * MS) / (15 * MS)) + 1);
    await pasar(10 * 60 * MS);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(antes);

    await tocar(el(raiz, "[data-revisar-de-nuevo]"));
    await pasar(0);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(antes + 1);
    expect(lo(raiz)).not.toContain(T.dejamosDeRevisar);
    await pasar(3 * MS);
    expect(doble.consultarEstado).toHaveBeenCalledTimes(antes + 2);
  });

  it("el aviso de que dejó de revisar se anuncia solo y no le roba el foco a la persona", async () => {
    const raiz = await mostrar(cms());

    await pasar(MAXIMO_DE_ESPERA_MS + 60 * MS);

    expect(document.activeElement).not.toBe(el(raiz, "[data-revisar-de-nuevo]"));
    expect(el(raiz, "[role=status]").textContent).toContain(T.dejamosDeRevisar);
  });
});

describe("la página de servidor", () => {
  async function pagina(referencia: string, consulta: Record<string, string> = {}): Promise<ReactElement> {
    const modulo = await import("@/app/(marco)/alta/listo/[referencia]/page");
    // Lo que trae la dirección llega a la página como `searchParams`, que ella no declara: no lo mira.
    const propiedades = { params: Promise.resolve({ referencia }), searchParams: Promise.resolve(consulta) };
    return modulo.default(propiedades);
  }

  function marcado(elemento: ReactElement): Document {
    const documento = document.implementation.createHTMLDocument("");
    documento.body.innerHTML = renderToStaticMarkup(elemento);
    return documento;
  }

  it("no le pide nada al CMS desde el servidor: todas las visitas comparten su dirección y el CMS limita por dirección", async () => {
    const falso = vi.fn(async () => Response.json({ estado: "pagado", correoOculto: null }));
    vi.stubGlobal("fetch", falso);

    await pagina(REFERENCIA);

    expect(falso).not.toHaveBeenCalled();
  });

  it("con el CMS caído se dibuja igual, en el servidor: la pantalla de la vuelta no depende de él para existir", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));

    const documento = marcado(await pagina(REFERENCIA));

    expect(documento.querySelector("h1")?.textContent).toBe(T.titulo);
    expect(documento.querySelector("[role=status]")?.textContent).toBe(T.revisando);
  });

  it("sin JavaScript dice que hace falta para ver cómo sigue", async () => {
    const documento = marcado(await pagina(REFERENCIA));

    expect(documento.querySelector("noscript")?.textContent ?? documento.body.innerHTML).toContain(T.sinJavaScript);
  });

  it("una referencia con otra forma da el enlace vencido, sin preguntar nada", async () => {
    const falso = vi.fn(async () => Response.json({ estado: "pagado", correoOculto: null }));
    vi.stubGlobal("fetch", falso);

    for (const referencia of ["corta", "ABCDEFGHIJKLMNOPQRSTUVWX", "abcdefghijklmnopqrstuvw1", `${REFERENCIA}a`, CLAVE]) {
      const documento = marcado(await pagina(referencia));
      expect(documento.querySelector("h1")?.textContent, referencia).toBe(TEXTOS_DEL_SITIO.alta.enlaceVencido.titulo);
    }
    expect(falso).not.toHaveBeenCalled();
  });

  it("lo que traiga la dirección no cambia lo que dibuja", async () => {
    const limpia = renderToStaticMarkup(await pagina(REFERENCIA));
    const conLoDeMercadoPago = renderToStaticMarkup(await pagina(REFERENCIA, { status: "approved", collection_status: "approved", payment_id: "1" }));

    expect(conLoDeMercadoPago).toBe(limpia);
    expect(conLoDeMercadoPago).not.toContain(T.pagadoSinCorreo);
  });

  it("con la cookie del alta, la pantalla sabe adónde volver; sin ella, no", async () => {
    cookie.valor = CLAVE;
    const conCookie = await pagina(REFERENCIA);
    cookie.valor = undefined;
    const sinCookie = await pagina(REFERENCIA);

    expect((conCookie.props as { direccionDeLaVista: string | null }).direccionDeLaVista).toBe(`/alta/${CLAVE}`);
    expect((sinCookie.props as { direccionDeLaVista: string | null }).direccionDeLaVista).toBeNull();
  });

  it("una cookie que no tiene la forma de una clave no se ofrece, y la clave no se escribe en lo que se dibuja de entrada", async () => {
    cookie.valor = "<script>alert(1)</script>";
    const mala = await pagina(REFERENCIA);
    cookie.valor = CLAVE;
    const buena = await pagina(REFERENCIA);

    expect((mala.props as { direccionDeLaVista: string | null }).direccionDeLaVista).toBeNull();
    // La clave la lleva solo la propiedad que se le pasa a la pantalla, para el enlace del rechazo: el HTML de la espera no la repite.
    expect(renderToStaticMarkup(buena)).not.toContain(CLAVE);
  });

  it("no se indexa ni se guarda: se arma en cada pedido", async () => {
    const modulo = await import("@/app/(marco)/alta/listo/[referencia]/page");

    expect(modulo.dynamic).toBe("force-dynamic");
    expect(modulo.metadata.title).toBe(`${T.titulo} | ${TEXTOS_DEL_SITIO.marca}`);
  });
});
