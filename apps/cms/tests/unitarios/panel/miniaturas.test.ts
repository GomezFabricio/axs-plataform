import { describe, expect, it } from "vitest";
import {
  ANCHO_DE_LA_MINIATURA,
  LARGO_MAXIMO_DE_LA_MINIATURA,
  PREFIJO_DE_LA_MINIATURA,
  esMiniaturaValida,
  medidaDeLaMiniatura,
} from "@/panel/miniaturas";
import { MINIATURA_DE_PRUEBA } from "../../soporte/miniaturaDePrueba";

/**
 * La miniatura de un video (DP27): un cuadro que toma el navegador y se guarda como texto en el video. Es un dato que
 * llega del navegador y se dibuja en el panel, así que el servidor solo acepta un JPEG en base64 y de un largo acotado.
 */

describe("esMiniaturaValida", () => {
  it("un JPEG en base64 vale", () => {
    expect(esMiniaturaValida(MINIATURA_DE_PRUEBA)).toBe(true);
  });

  it("vacío vale: un video sin miniatura", () => {
    expect(esMiniaturaValida(null)).toBe(true);
    expect(esMiniaturaValida(undefined)).toBe(true);
    expect(esMiniaturaValida("")).toBe(true);
  });

  it("un SVG no vale", () => {
    expect(esMiniaturaValida("data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9ImFsZXJ0KDEpIi8+")).toBe(false);
    expect(esMiniaturaValida("data:image/svg+xml,<svg onload=alert(1)/>")).toBe(false);
  });

  it("otro formato de imagen no vale", () => {
    expect(esMiniaturaValida("data:image/png;base64,iVBORw0KGgo=")).toBe(false);
  });

  it("un JPEG detrás de otro tipo del mismo largo no vale: el prefijo se mira entero", () => {
    // `image/webp` mide lo mismo que `image/jpeg`: sin mirar el prefijo, lo que sigue empezaría como un JPEG y pasaría.
    const contenido = MINIATURA_DE_PRUEBA.slice(PREFIJO_DE_LA_MINIATURA.length);
    expect(esMiniaturaValida(`data:image/webp;base64,${contenido}`)).toBe(false);
    expect(esMiniaturaValida(`data:text/xhtml;base64,${contenido}`)).toBe(false);
  });

  it("una dirección http no vale", () => {
    expect(esMiniaturaValida("http://ejemplo.com/miniatura.jpg")).toBe(false);
    expect(esMiniaturaValida("https://ejemplo.com/miniatura.jpg")).toBe(false);
  });

  it("uno de más de 60000 caracteres no vale, y uno justo de 60000 sí", () => {
    const relleno = (largo: number): string => `${PREFIJO_DE_LA_MINIATURA}/9j/${"A".repeat(largo - PREFIJO_DE_LA_MINIATURA.length - 4)}`;
    expect(LARGO_MAXIMO_DE_LA_MINIATURA).toBe(60000);
    expect(esMiniaturaValida(relleno(LARGO_MAXIMO_DE_LA_MINIATURA))).toBe(true);
    expect(esMiniaturaValida(relleno(LARGO_MAXIMO_DE_LA_MINIATURA + 4))).toBe(false);
  });

  it("un carácter fuera de base64 no vale", () => {
    expect(esMiniaturaValida(`${PREFIJO_DE_LA_MINIATURA}/9j/"onerror="alert(1)`)).toBe(false);
    expect(esMiniaturaValida(`${PREFIJO_DE_LA_MINIATURA}/9j/AAAA AAAA`)).toBe(false);
    expect(esMiniaturaValida(`${PREFIJO_DE_LA_MINIATURA}/9j/AAA\nAAAA`)).toBe(false);
  });

  it("solo el prefijo, o un contenido que no empieza como un JPEG, no vale", () => {
    expect(esMiniaturaValida(PREFIJO_DE_LA_MINIATURA)).toBe(false);
    expect(esMiniaturaValida(`${PREFIJO_DE_LA_MINIATURA}AAAAAAAA`)).toBe(false);
  });

  it("lo que no es texto no vale", () => {
    expect(esMiniaturaValida(123)).toBe(false);
    expect(esMiniaturaValida({})).toBe(false);
    expect(esMiniaturaValida(["a"])).toBe(false);
    expect(esMiniaturaValida(true)).toBe(false);
  });
});

describe("medidaDeLaMiniatura", () => {
  it("la medida baja el lado mayor a 320 con la proporción del video: uno horizontal de 320 por 180, uno vertical de 180 por 320", () => {
    expect(ANCHO_DE_LA_MINIATURA).toBe(320);
    expect(medidaDeLaMiniatura(1920, 1080)).toEqual({ ancho: 320, alto: 180 });
    expect(medidaDeLaMiniatura(1080, 1920)).toEqual({ ancho: 180, alto: 320 });
    expect(medidaDeLaMiniatura(720, 1280)).toEqual({ ancho: 180, alto: 320 });
    expect(medidaDeLaMiniatura(1000, 1000)).toEqual({ ancho: 320, alto: 320 });
  });

  it("un video cuyos lados no pasan de 320 no se agranda", () => {
    expect(medidaDeLaMiniatura(200, 100)).toEqual({ ancho: 200, alto: 100 });
    expect(medidaDeLaMiniatura(100, 200)).toEqual({ ancho: 100, alto: 200 });
    expect(medidaDeLaMiniatura(320, 240)).toEqual({ ancho: 320, alto: 240 });
    expect(medidaDeLaMiniatura(240, 320)).toEqual({ ancho: 240, alto: 320 });
  });

  it("uno muy alargado conserva al menos un píxel de su lado menor", () => {
    expect(medidaDeLaMiniatura(10000, 10)).toEqual({ ancho: 320, alto: 1 });
  });

  it("una medida que no existe da 0 por 0, para no dibujar nada", () => {
    expect(medidaDeLaMiniatura(0, 100)).toEqual({ ancho: 0, alto: 0 });
    expect(medidaDeLaMiniatura(Number.NaN, 100)).toEqual({ ancho: 0, alto: 0 });
  });
});
