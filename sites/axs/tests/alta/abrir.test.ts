import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CABECERA_DE_LA_CLAVE_DEL_ALTA } from "@axs/cms-client/claves";
import { GET } from "@/app/(marco)/alta/abrir/[clave]/route";
import { leerElAlta } from "@/lib/alta/vistaViva";
import { CLAVE, REFERENCIA, resumenDelAlta } from "./soporte";

/**
 * `GET /alta/abrir/<clave>` (DP6): guarda la clave en la cookie `axs_alta` y redirige con 303 a `/alta/<clave>`, conservando la
 * periodicidad y el cupón. La cookie es solo una pista para `/alta` (volver a una vista previa a medias): nunca decide nada. Esta ruta
 * le pregunta al CMS si el enlace vale antes de guardarla (un enlace vencido, pagado o inventado no deja cookie).
 */

const CMS = "http://cms.prueba";

beforeEach(() => {
  vi.stubEnv("URL_DEL_CMS", CMS);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** Un CMS que contesta `/api/altas/actual`: el resumen, un 404, un 500 o una caída. */
function cms(respuesta: "vive" | "noVale" | "falla" | "caido" | { venceEl: string | null }): ReturnType<typeof vi.fn> {
  const falso = vi.fn(async (_entrada: RequestInfo | URL, _inicio?: RequestInit) => {
    if (respuesta === "caido") throw new TypeError("fetch failed");
    if (respuesta === "noVale") return Response.json({ error: "Este enlace venció o no existe." }, { status: 404 });
    if (respuesta === "falla") return Response.json({ error: "No se pudo leer la vista previa" }, { status: 500 });
    return Response.json(resumenDelAlta(typeof respuesta === "object" ? { venceEl: respuesta.venceEl } : {}));
  });
  vi.stubGlobal("fetch", falso);
  return falso;
}

async function abrir(clave: string, consulta = ""): Promise<Response> {
  const pedido = new NextRequest(new URL(`/alta/abrir/${clave}${consulta}`, "http://localhost:3106"));
  return GET(pedido, { params: Promise.resolve({ clave }) });
}

describe("abrir", () => {
  it("guarda la cookie (DP6) y redirige con 303 a /alta/<clave>", async () => {
    vi.useFakeTimers({ now: new Date("2027-01-10T12:00:00Z"), toFake: ["Date"] });
    cms({ venceEl: "2027-01-11T12:00:00.000Z" });

    const respuesta = await abrir(CLAVE);

    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get("Location")).toBe(`/alta/${CLAVE}`);
    const cookie = respuesta.headers.get("Set-Cookie") ?? "";
    expect(cookie).toContain(`axs_alta=${CLAVE}`);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    expect(cookie).toMatch(/Path=\/alta(;|$)/i);
    // Vence con el alta: la cookie no dura más que la vista previa.
    expect(cookie).toMatch(/Expires=Mon, 11 Jan 2027 12:00:00 GMT/i);
  });

  it("la cookie es Secure fuera de desarrollo y no en desarrollo", async () => {
    cms("vive");
    vi.stubEnv("NODE_ENV", "production");
    expect((await abrir(CLAVE)).headers.get("Set-Cookie")).toMatch(/Secure/i);

    cms("vive");
    vi.stubEnv("NODE_ENV", "development");
    expect((await abrir(CLAVE)).headers.get("Set-Cookie")).not.toMatch(/Secure/i);
  });

  it("conserva la periodicidad y el cupón, y nada más", async () => {
    cms("vive");

    const respuesta = await abrir(CLAVE, "?periodicidad=anual&cupon=BIENVENIDA&plan=aMedida&rubro=perfumes&x=1");

    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get("Location")).toBe(`/alta/${CLAVE}?periodicidad=anual&cupon=BIENVENIDA`);
  });

  it("un valor que no vale (periodicidad inventada, cupón de 5 caracteres) no viaja", async () => {
    cms("vive");

    const respuesta = await abrir(CLAVE, "?periodicidad=semanal&cupon=ABC12");

    expect(respuesta.headers.get("Location")).toBe(`/alta/${CLAVE}`);
  });

  it("una clave con otra forma da el enlace vencido sin preguntar al CMS y sin guardar nada", async () => {
    const falso = cms("vive");

    for (const clave of ["corta", "A".repeat(44), `${"A".repeat(42)}!`, "..%2F..", "condiciones"]) {
      const respuesta = await abrir(clave);

      expect(respuesta.status, clave).toBe(303);
      expect(respuesta.headers.get("Location"), clave).toBe(`/alta/${encodeURIComponent(clave)}`);
      expect(respuesta.headers.get("Set-Cookie"), clave).toBeNull();
    }
    expect(falso).not.toHaveBeenCalled();
  });

  it("la clave va al CMS en X-Clave-Del-Alta y nunca en la dirección", async () => {
    const falso = cms("vive");

    await abrir(CLAVE);

    const [entrada, inicio] = falso.mock.calls[0]!;
    expect(String(entrada)).toBe(`${CMS}/api/altas/actual`);
    expect(new Headers(inicio?.headers).get(CABECERA_DE_LA_CLAVE_DEL_ALTA)).toBe(CLAVE);
    expect(inicio?.credentials).toBe("omit");
  });

  it("un enlace vencido, pagado o que no existe (404 del CMS) no deja cookie y va a la pantalla del enlace vencido", async () => {
    cms("noVale");

    const respuesta = await abrir(CLAVE);

    expect(respuesta.status).toBe(303);
    expect(respuesta.headers.get("Location")).toBe(`/alta/${CLAVE}`);
    expect(respuesta.headers.get("Set-Cookie")).toBeNull();
  });

  it("con el CMS caído guarda la cookie (la clave es recién creada) por la vida máxima de una vista previa, y la pantalla dirá la verdad", async () => {
    vi.useFakeTimers({ now: new Date("2027-01-10T12:00:00Z"), toFake: ["Date"] });
    for (const falla of ["caido", "falla"] as const) {
      cms(falla);

      const respuesta = await abrir(CLAVE);

      expect(respuesta.status, falla).toBe(303);
      expect(respuesta.headers.get("Set-Cookie"), falla).toMatch(/Expires=Sun, 17 Jan 2027 12:00:00 GMT/i);
    }
  });

  it("un alta de Axs (sin venceEl) usa también la vida máxima", async () => {
    vi.useFakeTimers({ now: new Date("2027-01-10T12:00:00Z"), toFake: ["Date"] });
    cms({ venceEl: null });

    expect((await abrir(CLAVE)).headers.get("Set-Cookie")).toMatch(/Expires=Sun, 17 Jan 2027 12:00:00 GMT/i);
  });

  it("la respuesta no se guarda en ninguna caché", async () => {
    cms("vive");

    expect((await abrir(CLAVE)).headers.get("Cache-Control")).toMatch(/no-store/);
  });
});

describe("leerElAlta: si la clave sigue valiendo", () => {
  it("viva con su resumen; muerta con el 404; incierta con cualquier otra falla", async () => {
    cms("vive");
    expect(await leerElAlta(CLAVE, { baseUrl: CMS })).toMatchObject({ tipo: "viva", resumen: { referencia: REFERENCIA } });
    cms("noVale");
    expect(await leerElAlta(CLAVE, { baseUrl: CMS })).toEqual({ tipo: "noVale" });
    cms("falla");
    expect((await leerElAlta(CLAVE, { baseUrl: CMS })).tipo).toBe("noSePudo");
    cms("caido");
    expect((await leerElAlta(CLAVE, { baseUrl: CMS })).tipo).toBe("noSePudo");
  });

  it("una clave con otra forma no vale y no pregunta", async () => {
    const falso = cms("vive");

    expect(await leerElAlta("corta", { baseUrl: CMS })).toEqual({ tipo: "noVale" });
    expect(falso).not.toHaveBeenCalled();
  });
});
