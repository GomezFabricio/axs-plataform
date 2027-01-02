import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as rutaCotizar from "@/app/api/cobros/cotizar/route";
import { diaArgentino, sumarDias } from "@/cobros/dominio/periodos";
import type { ListaDePrecios } from "@/payload-types";
import { crearListaDePrecios, obtenerPayloadDeTest, quitarListaDePrecios } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * El CORS de `POST /api/cobros/cotizar` (proyecto 6, tarea 16): la pantalla de pago del alta, en el sitio de Axs, cotiza desde el navegador
 * de la persona. Sin estas cabeceras el navegador bloquea la respuesta y el cupón no se puede probar. Solo el origen de
 * `URL_DEL_SITIO_DE_AXS`, sin credenciales, en todas las respuestas.
 */

const SITIO_DE_AXS = "https://axs.ejemplo.invalid";
const RUTA = "/api/cobros/cotizar";
const GENERICO_MENSUAL = { plan: "generico", periodicidad: "mensual" } as const;

let lista: ListaDePrecios;
let direccionesUsadas = 0;
/** Cada pedido sale de su propia dirección (con un proxy propio delante): el límite por dirección es del proceso. */
function cabeceras(origen?: string): Record<string, string> {
  direccionesUsadas += 1;
  return { "x-forwarded-for": `10.77.${Math.floor(direccionesUsadas / 250)}.${direccionesUsadas % 250}`, ...(origen === undefined ? {} : { origin: origen }) };
}

beforeAll(async () => {
  await obtenerPayloadDeTest();
  lista = await crearListaDePrecios({ vigenteDesde: diaArgentino(sumarDias(new Date(), -1)) });
});

beforeEach(() => {
  vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

afterAll(async () => {
  await quitarListaDePrecios(lista);
});

function preflight(origen: string): Promise<Response> | Response {
  return rutaCotizar.OPTIONS(new NextRequest(new URL(RUTA, "http://localhost:3001"), { method: "OPTIONS", headers: { origin: origen } }));
}

describe("CORS de cotizar", () => {
  it("el preflight del sitio de Axs responde 204 con su origen, POST y Content-Type, sin credenciales", async () => {
    const respuesta = await preflight(SITIO_DE_AXS);

    expect(respuesta.status).toBe(204);
    expect(respuesta.headers.get("Access-Control-Allow-Origin")).toBe(SITIO_DE_AXS);
    expect(respuesta.headers.get("Access-Control-Allow-Methods")).toBe("POST");
    expect(respuesta.headers.get("Access-Control-Allow-Headers")).toBe("Content-Type");
    expect(respuesta.headers.get("Access-Control-Allow-Credentials")).toBeNull();
    expect(respuesta.headers.get("Cache-Control")).toBe("no-store");
  });

  it("la cotización, el pedido que no valida y el 429 llevan el origen del sitio de Axs; el 429, además, deja leer Retry-After", async () => {
    const buena = await pedir("POST", RUTA, { json: GENERICO_MENSUAL, cabeceras: cabeceras(SITIO_DE_AXS) });
    expect(buena.status).toBe(200);
    expect(buena.headers.get("Access-Control-Allow-Origin")).toBe(SITIO_DE_AXS);
    expect(buena.headers.get("Access-Control-Allow-Credentials")).toBeNull();

    const malo = await pedir("POST", RUTA, { json: { plan: "inventado" }, cabeceras: cabeceras(SITIO_DE_AXS) });
    expect(malo.status).toBe(400);
    expect(malo.headers.get("Access-Control-Allow-Origin")).toBe(SITIO_DE_AXS);

    const mismaDireccion = cabeceras(SITIO_DE_AXS);
    for (let n = 0; n < 20; n += 1) await pedir("POST", RUTA, { json: GENERICO_MENSUAL, cabeceras: mismaDireccion });
    const limitada = await pedir("POST", RUTA, { json: GENERICO_MENSUAL, cabeceras: mismaDireccion });
    expect(limitada.status).toBe(429);
    expect(limitada.headers.get("Access-Control-Allow-Origin")).toBe(SITIO_DE_AXS);
    expect(limitada.headers.get("Access-Control-Expose-Headers")).toBe("Retry-After");
  });

  it("otro origen, o sin URL_DEL_SITIO_DE_AXS, no recibe ninguna cabecera de permiso", async () => {
    for (const origen of ["https://otro.ejemplo.invalid", `${SITIO_DE_AXS}.otro.invalid`, "http://axs.ejemplo.invalid"]) {
      expect((await preflight(origen)).headers.get("Access-Control-Allow-Origin"), origen).toBeNull();
      const respuesta = await pedir("POST", RUTA, { json: GENERICO_MENSUAL, cabeceras: cabeceras(origen) });
      expect(respuesta.headers.get("Access-Control-Allow-Origin"), origen).toBeNull();
    }
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    expect((await preflight(SITIO_DE_AXS)).headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
});
