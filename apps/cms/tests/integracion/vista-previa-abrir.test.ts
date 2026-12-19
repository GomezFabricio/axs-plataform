import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema } from "@axs/cms-client";
import { Sitios } from "@/collections/Sitios";
import type { Payload } from "payload";
import type { Clienta, Sitio } from "@/payload-types";
import { leerTokenDeVistaPrevia, VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS } from "@/secciones/vistaPrevia/token";
import {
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
import { iniciarSesion, pedir } from "../soporte/http";

/**
 * El botón «Vista previa» del panel (I1 de la revisión de la tarea 16). Payload calcula `admin.preview` cuando
 * dibuja la vista del documento y después de cada guardado, no al hacer clic: un token firmado ahí envejece mientras
 * la persona escribe. Por eso `admin.preview` da una dirección del CMS sin ningún token y el token se firma al hacer
 * clic, en `GET /api/sitios/<slug>/abrir-vista-previa`, con las mismas reglas del endpoint: sesión, `sitio.ver`, sin
 * la marca de la contraseña provisoria y del mismo cliente. El HTML del panel nunca lleva un token.
 */

const BASE = "https://vista.prueba.test";
const MINUTO = 60_000;
const NO_VALIDA = { error: "Vista previa no válida" };

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

async function clienteConSitio(dominio?: string): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
  const clienta = await crearClienta(dominio === undefined ? {} : { dominio });
  return { clienta, sitio: await crearSitio(clienta), titular: await crearDuena(clienta) };
}

function abrir(clienta: Pick<Clienta, "slug">, opciones: { como?: UsuarioDeTest; token?: string } = {}): Promise<Response> {
  return pedir("GET", `/api/sitios/${clienta.slug}/abrir-vista-previa`, opciones);
}

/** El token que lleva la dirección a la que redirige. */
function tokenDe(respuesta: Response): string {
  return new URL(respuesta.headers.get("location")!).searchParams.get("token")!;
}

async function esperarRechazo(respuesta: Response): Promise<void> {
  expect(respuesta.status).toBe(401);
  expect(respuesta.headers.get("location")).toBeNull();
  expect(await respuesta.json()).toEqual(NO_VALIDA);
}

describe("admin.preview de sitios no lleva ningún token", () => {
  async function direccionPara(persona: UsuarioDeTest, sitio: Sitio): Promise<string | null> {
    const preview = Sitios.admin?.preview;
    if (!preview) throw new Error("Sitios no declara admin.preview");
    return preview(sitio as unknown as Record<string, unknown>, { locale: "es", req: await peticionDe(persona), token: "token-de-la-sesion" });
  }

  it("da la dirección del CMS que abre la vista previa, sin token", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { clienta, sitio, titular } = await clienteConSitio();

    const direccion = await direccionPara(titular, sitio);

    expect(direccion).toBe(`/api/sitios/${clienta.slug}/abrir-vista-previa`);
    expect(direccion).not.toMatch(/token|\?/i);
  });
});

describe("GET /api/sitios/<slug>/abrir-vista-previa", () => {
  it("con sesión y sitio.ver firma un token nuevo y redirige al sitio", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { clienta, sitio, titular } = await clienteConSitio();

    const respuesta = await abrir(clienta, { como: titular });

    expect(respuesta.status).toBe(307);
    expect(respuesta.headers.get("location")).toMatch(new RegExp(`^${BASE}/vista-previa\\?token=[^&]+$`));
    const datos = leerTokenDeVistaPrevia(tokenDe(respuesta), payload.secret, new Date());
    expect(datos).toMatchObject({ sitio: sitio.id, persona: titular.id });
    expect(datos!.vence - Date.now()).toBeLessThanOrEqual(VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS * MINUTO);
    expect(datos!.vence - Date.now()).toBeGreaterThan((VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS - 1) * MINUTO);
    expect(respuesta.headers.get("cache-control")).toBe("private, no-store");
  });

  it("el token se firma al hacer clic: media hora después de dibujar el panel sigue siendo nuevo", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { clienta, sitio, titular } = await clienteConSitio();
    const sesion = await iniciarSesion(titular);

    // La dirección que Payload pone en el botón al dibujar la vista: no cambia con el tiempo porque no lleva token.
    const enElPanel = await Sitios.admin!.preview!(sitio as unknown as Record<string, unknown>, { locale: "es", req: await peticionDe(titular), token: null });
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.now() + 30 * MINUTO);

    const respuesta = await abrir(clienta, { token: sesion });

    expect(enElPanel).toBe(`/api/sitios/${clienta.slug}/abrir-vista-previa`);
    expect(respuesta.status).toBe(307);
    const datos = leerTokenDeVistaPrevia(tokenDe(respuesta), payload.secret, new Date());
    expect(datos).not.toBeNull();
    expect(datos!.vence).toBe(Date.now() + VIDA_DEL_TOKEN_DE_VISTA_PREVIA_EN_MINUTOS * MINUTO);
  });

  it("el token que firma sirve para pedir el borrador", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { clienta, titular } = await clienteConSitio();
    const token = tokenDe(await abrir(clienta, { como: titular }));
    contador += 1;

    const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, {
      cabeceras: { "x-forwarded-for": `198.51.100.${contador}`, [CABECERA_DE_VISTA_PREVIA]: token },
    });

    expect(respuesta.status).toBe(200);
    ContenidoDeSitioSchema.parse(await respuesta.json());
  });

  it("una persona de Axs con todos los clientes abre el de cualquiera", async () => {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { clienta } = await clienteConSitio();

    expect((await abrir(clienta, { como: await crearAdministradorAxs() })).status).toBe(307);
  });

  describe("cada rechazo es un 401 con el mismo cuerpo, sin redirigir ni firmar nada", () => {
    it("sin sesión", async () => {
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
      const { clienta } = await clienteConSitio();

      await esperarRechazo(await abrir(clienta));
    });

    it("con un token de sesión que no vale", async () => {
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
      const { clienta } = await clienteConSitio();

      await esperarRechazo(await abrir(clienta, { token: "no-es-una-sesion" }));
    });

    it("una persona sin sitio.ver", async () => {
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
      const { clienta } = await clienteConSitio();
      const perfil = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
      const persona = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [perfil] });

      await esperarRechazo(await abrir(clienta, { como: persona }));
    });

    it("una persona de otro cliente", async () => {
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
      const { clienta } = await clienteConSitio();
      const deOtro = await crearDuena(await crearClienta());

      await esperarRechazo(await abrir(clienta, { como: deOtro }));
    });

    it("una persona con la marca de la contraseña provisoria", async () => {
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
      const { clienta, titular } = await clienteConSitio();
      const sesion = await iniciarSesion(titular);
      await marcarParaCambiarLaClave(titular);

      await esperarRechazo(await abrir(clienta, { token: sesion }));
    });

    it("un cliente que no existe, o un slug con caracteres de control", async () => {
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
      const { titular } = await clienteConSitio();

      await esperarRechazo(await abrir({ slug: "cliente-que-no-existe" }, { como: titular }));
      await esperarRechazo(await abrir({ slug: "con%00nul" }, { como: titular }));
    });

    it("un cliente sin sitio", async () => {
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
      const clienta = await crearClienta();

      await esperarRechazo(await abrir(clienta, { como: await crearDuena(clienta) }));
    });

    it("sin adónde mandarla (ni variable ni dominio https)", async () => {
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "");
      const { clienta, titular } = await clienteConSitio();

      await esperarRechazo(await abrir(clienta, { como: titular }));
    });
  });

  describe("la dirección base", () => {
    it("sin la variable usa el dominio del cliente, si es https", async () => {
      vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "");
      const { clienta, titular } = await clienteConSitio("marca-de-prueba.com.ar");

      const respuesta = await abrir(clienta, { como: titular });

      expect(respuesta.headers.get("location")).toMatch(/^https:\/\/marca-de-prueba\.com\.ar\/vista-previa\?token=/);
    });

    it("una dirección con http:// solo vale para localhost y 127.0.0.1", async () => {
      const { clienta, titular } = await clienteConSitio("marca-de-prueba.com.ar");

      for (const local of ["http://localhost:3100", "http://localhost:3100/", "http://127.0.0.1:3100"]) {
        vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", local);
        const respuesta = await abrir(clienta, { como: titular });
        expect(respuesta.headers.get("location"), local).toMatch(new RegExp(`^${local.replace(/\/$/, "")}/vista-previa\\?token=`));
      }
    });

    it("una dirección con http:// de otro lado se ignora: el token no sale sin cifrar y vale el dominio https", async () => {
      const { clienta, titular } = await clienteConSitio("marca-de-prueba.com.ar");
      const sinDominio = await clienteConSitio();

      for (const insegura of ["http://vista.prueba.test", "http://localhost.prueba.test", "http://localhost@vista.prueba.test", "http://127.0.0.1.prueba.test"]) {
        vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", insegura);
        expect((await abrir(clienta, { como: titular })).headers.get("location"), insegura).toMatch(/^https:\/\/marca-de-prueba\.com\.ar\/vista-previa\?token=/);
        await esperarRechazo(await abrir(sinDominio.clienta, { como: sinDominio.titular }));
      }
    });
  });
});

describe("la vista previa de un sitio genérico se abre en su subdominio", () => {
  const GENERICOS = "URL_BASE_DE_VISTA_PREVIA_GENERICOS";
  let n = 0;

  /** Sin ninguna variable: lo que hay en la máquina de quien corre los tests no cuenta. */
  function sinVariables(): void {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", "");
    vi.stubEnv(GENERICOS, "");
    vi.stubEnv("DOMINIO_DE_SITIOS", "");
  }

  async function genericoConSitio(dominio?: string): Promise<{ clienta: Clienta; titular: UsuarioDeTest }> {
    n += 1;
    const clienta = await crearClienta({ slug: `ana-gauna-${n}`, ...(dominio === undefined ? {} : { dominio }) });
    await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });
    return { clienta, titular: await crearDuena(clienta) };
  }

  it("con la base de los genéricos, redirige al subdominio del cliente", async () => {
    sinVariables();
    vi.stubEnv(GENERICOS, "http://{slug}.localhost:3102");
    const { clienta, titular } = await genericoConSitio();

    const respuesta = await abrir(clienta, { como: titular });

    expect(respuesta.status).toBe(307);
    expect(respuesta.headers.get("location")).toMatch(new RegExp(`^http://${clienta.slug}\\.localhost:3102/vista-previa\\?token=[^&]+$`));
  });

  it("sin la base de los genéricos, redirige a https://<slug>.<DOMINIO_DE_SITIOS>", async () => {
    sinVariables();
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
    const { clienta, titular } = await genericoConSitio();

    const respuesta = await abrir(clienta, { como: titular });

    expect(respuesta.status).toBe(307);
    expect(respuesta.headers.get("location")).toMatch(new RegExp(`^https://${clienta.slug}\\.sitios\\.axs\\.test/vista-previa\\?token=[^&]+$`));
  });

  it("URL_BASE_DE_VISTA_PREVIA no es de los genéricos: con dominio propio abre en su dominio", async () => {
    sinVariables();
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { clienta, titular } = await genericoConSitio("anagauna.com.ar");

    const respuesta = await abrir(clienta, { como: titular });

    expect(respuesta.headers.get("location")).toMatch(/^https:\/\/anagauna\.com\.ar\/vista-previa\?token=/);
  });

  it("sin ninguna variable ni dominio, no hay adónde mandarla", async () => {
    sinVariables();
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    const { clienta, titular } = await genericoConSitio();

    await esperarRechazo(await abrir(clienta, { como: titular }));
  });

  it("el token que firma es de ese sitio y de esa persona", async () => {
    sinVariables();
    vi.stubEnv(GENERICOS, "http://{slug}.localhost:3102");
    const { clienta, titular } = await genericoConSitio();

    const datos = leerTokenDeVistaPrevia(tokenDe(await abrir(clienta, { como: titular })), payload.secret, new Date());

    expect(datos).toMatchObject({ persona: titular.id });
    expect((await payload.findByID({ collection: "sitios", id: datos!.sitio, depth: 0, overrideAccess: true })).clienta).toBe(clienta.id);
  });

  it("la variable de los genéricos no cambia la vista previa de un sitio a medida", async () => {
    sinVariables();
    vi.stubEnv(GENERICOS, "http://{slug}.localhost:3102");
    const { clienta, titular } = await clienteConSitio("marca-de-prueba.com.ar");
    const sinDominio = await clienteConSitio();

    expect((await abrir(clienta, { como: titular })).headers.get("location")).toMatch(/^https:\/\/marca-de-prueba\.com\.ar\/vista-previa\?token=/);
    await esperarRechazo(await abrir(sinDominio.clienta, { como: sinDominio.titular }));
  });
});

describe("la ruta que abre la vista previa no firma un token por un pedido de otro sitio", () => {
  /** El clic en el botón, con la sesión como la guarda el navegador: en la cookie `payload-token`, sin cabecera `Authorization`. */
  async function abrirConLaCookie(clienta: Pick<Clienta, "slug">, sesion: string, cabeceras: Record<string, string>): Promise<Response> {
    vi.stubEnv("URL_BASE_DE_VISTA_PREVIA", BASE);
    return pedir("GET", `/api/sitios/${clienta.slug}/abrir-vista-previa`, { cabeceras: { cookie: `payload-token=${sesion}`, ...cabeceras } });
  }

  it("el clic del propio panel (mismo sitio) abre: control de que la cookie sola sirve", async () => {
    const { clienta, titular } = await clienteConSitio();

    const respuesta = await abrirConLaCookie(clienta, await iniciarSesion(titular), { "sec-fetch-site": "same-origin" });

    expect(respuesta.status).toBe(307);
    expect(respuesta.headers.get("location")).toContain("/vista-previa?token=");
  });

  it("un pedido que viene de otro sitio con la cookie de la sesión da 401: Payload no la acepta", async () => {
    const { clienta, titular } = await clienteConSitio();

    // Una página ajena que manda al navegador a esta dirección lleva la cookie, pero el navegador dice que viene de otro sitio.
    await esperarRechazo(await abrirConLaCookie(clienta, await iniciarSesion(titular), { "sec-fetch-site": "cross-site" }));
  });

  it("un pedido que no dice de dónde viene (no es un navegador) tampoco: la cookie sola no alcanza", async () => {
    const { clienta, titular } = await clienteConSitio();

    await esperarRechazo(await abrirConLaCookie(clienta, await iniciarSesion(titular), {}));
  });

  it("un pedido de otro origen (la cabecera Origin que no es la del panel) tampoco", async () => {
    const { clienta, titular } = await clienteConSitio();

    await esperarRechazo(await abrirConLaCookie(clienta, await iniciarSesion(titular), { origin: "https://sitio-ajeno.test" }));
  });
});
