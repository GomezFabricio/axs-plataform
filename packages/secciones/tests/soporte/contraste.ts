/** La luminancia relativa de un color hexadecimal de 6 dígitos (WCAG 2.1). */
export function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((inicio) => {
    const canal = parseInt(hex.slice(inicio, inicio + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** La razón de contraste entre dos colores hexadecimales opacos (WCAG 2.1), de 1 a 21. */
export function contraste(uno: string, otro: string): number {
  const [claro, oscuro] = [luminancia(uno), luminancia(otro)].sort((a, b) => b - a);
  return (claro! + 0.05) / (oscuro! + 0.05);
}

/** Un color en OKLCH: claridad (`l`, de 0 a 1), croma (`c`, 0 es un gris) y tono (`h`, en grados). */
export interface Oklch {
  readonly l: number;
  readonly c: number;
  readonly h: number;
}

/** Un color hexadecimal de 6 dígitos en OKLCH (Björn Ottosson, 2020). El tono de un gris puro no dice nada. */
export function oklchDe(hex: string): Oklch {
  const [r, g, b] = [1, 3, 5].map((inicio) => {
    const canal = parseInt(hex.slice(inicio, inicio + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const tono = (Math.atan2(bb, a) * 180) / Math.PI;
  return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(a, bb), h: tono < 0 ? tono + 360 : tono };
}

/**
 * Un color en OKLCH (`l` de 0 a 1, `c`, `h` en grados) en hexadecimal de 6 dígitos y mayúsculas, el formato de las paletas
 * (inversa de `oklchDe`, Ottosson 2020). Un valor fuera de la gama sRGB se recorta, y el test que lo usa lo nota porque compara
 * contra el hexadecimal de la paleta.
 */
export function hexDeOklch({ l, c, h }: Oklch): string {
  const [r, g, b] = rgbLinealDeOklch({ l, c, h }).map((canal) => {
    const gamma = canal <= 0.0031308 ? 12.92 * canal : 1.055 * canal ** (1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, gamma)) * 255);
  }) as [number, number, number];
  return `#${[r, g, b].map((canal) => canal.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

/** Los tres canales lineales de sRGB de un color OKLCH, sin recortar: uno fuera de 0 a 1 está fuera de la gama. */
export function rgbLinealDeOklch({ l, c, h }: Oklch): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const lc = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mc = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const sc = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * lc - 3.3077115913 * mc + 0.2309699292 * sc,
    -1.2684380046 * lc + 2.6097574011 * mc - 0.3413193965 * sc,
    -0.0041960863 * lc - 0.7034186147 * mc + 1.707614701 * sc,
  ];
}
