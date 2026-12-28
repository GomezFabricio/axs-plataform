import { describe, expect, it } from "vitest";
import { consultarRateLimit, restarAlRateLimit, sumarAlRateLimit } from "@/lib/rateLimit";

/** Cada test usa su propia clave: el estado del limitador es global al proceso. */
describe("consultarRateLimit", () => {
  it("permite 60 peticiones en la ventana y rechaza la 61", () => {
    for (let i = 1; i <= 60; i++) {
      expect(consultarRateLimit("ip-a", 1_000)).toMatchObject({ permitido: true, restantes: 60 - i });
    }
    expect(consultarRateLimit("ip-a", 1_000)).toEqual({ permitido: false, restantes: 0, reiniciaEn: 61_000 });
  });

  it("abre una ventana nueva a los 60 segundos", () => {
    for (let i = 0; i < 61; i++) consultarRateLimit("ip-b", 1_000);
    expect(consultarRateLimit("ip-b", 60_999).permitido).toBe(false);
    expect(consultarRateLimit("ip-b", 61_000)).toMatchObject({ permitido: true, restantes: 59 });
  });

  it("cuenta cada clave por separado", () => {
    for (let i = 0; i < 60; i++) consultarRateLimit("ip-c", 1_000);
    expect(consultarRateLimit("ip-d", 1_000).permitido).toBe(true);
  });
});

describe("el tope y la ventana de cada llamada (M4 del preflight de cobros)", () => {
  it("sin opciones sigue siendo 60 en 60 segundos y cuenta cada llamada, como lo llaman la ruta de contenido y la vista en vivo", () => {
    for (let i = 1; i <= 60; i++) expect(consultarRateLimit("sin-opciones", 5_000)).toMatchObject({ permitido: true, restantes: 60 - i });
    expect(consultarRateLimit("sin-opciones", 5_000)).toEqual({ permitido: false, restantes: 0, reiniciaEn: 65_000 });
    expect(consultarRateLimit("sin-opciones", 65_000)).toEqual({ permitido: true, restantes: 59, reiniciaEn: 125_000 });
  });

  it("con otro tope y otra ventana, rechaza pasado el tope y se reinicia al terminar esa ventana", () => {
    const opciones = { tope: 5, ventanaMs: 3_600_000 };
    for (let i = 1; i <= 5; i++) expect(consultarRateLimit("tope-propio", 1_000, opciones)).toMatchObject({ permitido: true, restantes: 5 - i });
    expect(consultarRateLimit("tope-propio", 1_000, opciones)).toEqual({ permitido: false, restantes: 0, reiniciaEn: 3_601_000 });
    expect(consultarRateLimit("tope-propio", 3_600_999, opciones).permitido).toBe(false);
    expect(consultarRateLimit("tope-propio", 3_601_000, opciones)).toMatchObject({ permitido: true, restantes: 4 });
  });

  it("una ventana de una hora no se purga al minuto", () => {
    const porHora = { tope: 2, ventanaMs: 3_600_000 };
    consultarRateLimit("hora-que-sigue", 1_000, porHora);
    consultarRateLimit("hora-que-sigue", 1_000, porHora);
    // Otra clave, de las de un minuto, pasa después de un minuto y medio y purga lo vencido.
    consultarRateLimit("otra-de-un-minuto", 91_000);
    expect(consultarRateLimit("hora-que-sigue", 91_000, porHora)).toEqual({ permitido: false, restantes: 0, reiniciaEn: 3_601_000 });
  });

  it("consultar sin contar no suma", () => {
    const sinContar = { tope: 3, ventanaMs: 60_000, contar: false };
    for (let i = 0; i < 10; i++) expect(consultarRateLimit("sin-contar", 1_000, sinContar)).toMatchObject({ permitido: true, restantes: 3 });
    expect(consultarRateLimit("sin-contar", 1_000, { tope: 3, ventanaMs: 60_000 })).toMatchObject({ permitido: true, restantes: 2 });
    expect(consultarRateLimit("sin-contar", 1_000, sinContar)).toMatchObject({ permitido: true, restantes: 2 });
  });

  it("sumarAlRateLimit cuenta sin preguntar, y consultar sin contar ve lo sumado", () => {
    const opciones = { tope: 3, ventanaMs: 60_000 };
    expect(sumarAlRateLimit("sumar", 1_000, opciones)).toEqual({ permitido: true, restantes: 2, reiniciaEn: 61_000 });
    sumarAlRateLimit("sumar", 1_000, opciones);
    expect(consultarRateLimit("sumar", 1_000, { ...opciones, contar: false })).toMatchObject({ permitido: true, restantes: 1 });
    expect(sumarAlRateLimit("sumar", 1_000, opciones)).toEqual({ permitido: true, restantes: 0, reiniciaEn: 61_000 });
    expect(consultarRateLimit("sumar", 1_000, { ...opciones, contar: false })).toEqual({ permitido: false, restantes: 0, reiniciaEn: 61_000 });
    // Pasado el tope sigue contando: lo que se suma no se pierde por haber llegado al límite.
    expect(sumarAlRateLimit("sumar", 1_000, opciones)).toEqual({ permitido: false, restantes: 0, reiniciaEn: 61_000 });
  });

  it("lo sumado se olvida cuando termina su ventana", () => {
    const opciones = { tope: 1, ventanaMs: 10_000 };
    sumarAlRateLimit("sumado-que-vence", 1_000, opciones);
    expect(consultarRateLimit("sumado-que-vence", 10_999, { ...opciones, contar: false }).permitido).toBe(false);
    expect(consultarRateLimit("sumado-que-vence", 11_000, { ...opciones, contar: false })).toEqual({ permitido: true, restantes: 1, reiniciaEn: 21_000 });
  });
});

describe("restarAlRateLimit (devolver un lugar reservado)", () => {
  it("devuelve un lugar de la ventana vigente, sin bajar de cero", () => {
    sumarAlRateLimit("resta-a", 1_000, { tope: 2, ventanaMs: 10_000 });
    sumarAlRateLimit("resta-a", 1_000, { tope: 2, ventanaMs: 10_000 });
    restarAlRateLimit("resta-a", 2_000);
    expect(sumarAlRateLimit("resta-a", 2_000, { tope: 2, ventanaMs: 10_000 }).permitido).toBe(true);
    expect(sumarAlRateLimit("resta-a", 2_000, { tope: 2, ventanaMs: 10_000 }).permitido).toBe(false);
    restarAlRateLimit("resta-b", 1_000);
    expect(consultarRateLimit("resta-b", 1_000, { tope: 1, contar: false })).toMatchObject({ permitido: true, restantes: 1 });
    // Devolver de más no deja crédito: con una reservada y dos devueltas, el contador queda en cero y no en menos uno.
    sumarAlRateLimit("resta-d", 1_000, { tope: 1, ventanaMs: 10_000 });
    restarAlRateLimit("resta-d", 1_000);
    restarAlRateLimit("resta-d", 1_000);
    expect(sumarAlRateLimit("resta-d", 1_000, { tope: 1, ventanaMs: 10_000 }).permitido).toBe(true);
    expect(sumarAlRateLimit("resta-d", 1_000, { tope: 1, ventanaMs: 10_000 }).permitido).toBe(false);
  });

  it("no toca una ventana que ya venció", () => {
    sumarAlRateLimit("resta-c", 1_000, { tope: 1, ventanaMs: 5_000 });
    restarAlRateLimit("resta-c", 7_000);
    expect(sumarAlRateLimit("resta-c", 7_000, { tope: 1, ventanaMs: 5_000 })).toMatchObject({ permitido: true, restantes: 0 });
  });
});
