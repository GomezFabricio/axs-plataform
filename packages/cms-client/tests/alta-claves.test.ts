import { createHash } from "node:crypto";
import { describe, expect, expectTypeOf, it } from "vitest";
import * as barril from "../src/index";
import * as claves from "../src/catalogo/claves";
import { CLAVES_DE_MOLDE_GENERICO, CLAVES_DE_PLAN, PERIODICIDADES } from "../src/catalogo/claves";
import { MOLDES } from "../src/catalogo/moldes";
import {
  CABECERA_DE_LA_CLAVE_DEL_ALTA,
  CABECERA_DE_LA_SOLUCION_DEL_ALTA,
  CABECERA_DEL_DESAFIO_DEL_ALTA,
  CABECERA_DEL_TOKEN_DEL_ALTA,
  CLAVES_DE_PALETA_DEL_ALTA,
  COLORES_DE_LAS_PALETAS_DEL_ALTA,
  ESTADOS_DE_LA_VUELTA_DEL_ALTA,
  ESTADOS_DEL_ALTA,
  FORMA_DE_LA_CLAVE_DEL_ALTA,
  FORMA_DE_LA_REFERENCIA_DEL_ALTA,
  LARGO_MAXIMO_DE_LO_QUE_SE_INFORMA,
  MEDIOS_DE_PAGO_DEL_ALTA,
  OPCIONES_DE_COLOR,
  ORDEN_DE_LOS_RUBROS,
  PALETAS_DEL_ALTA,
  aOklab,
  bitsEnCeroAlComienzo,
  direccionDelAlta,
  distanciaEnOklab,
  esPaletaOscura,
  leerParametrosDelAlta,
  paletaMasCercana,
  resolverDesafio,
  textoDeLaPrueba,
  type ClaveDeColor,
  type ClaveDeEstadoDelAlta,
  type ParametrosDelAlta,
} from "../src/alta/claves";

const RUBROS_ABIERTOS = CLAVES_DE_MOLDE_GENERICO;

function consulta(texto: string): URLSearchParams {
  return new URLSearchParams(texto);
}

describe("las opciones de color del alta", () => {
  it("son las nueve del diseño, en su orden, cada una con una muestra #RRGGBB", () => {
    expect(OPCIONES_DE_COLOR.map((opcion) => opcion.clave)).toEqual([
      "rosa",
      "rojo",
      "naranja",
      "amarillo",
      "verde",
      "celeste",
      "azul",
      "violeta",
      "gris",
    ]);
    for (const opcion of OPCIONES_DE_COLOR) {
      expect(opcion.etiqueta.length).toBeGreaterThan(0);
      expect(opcion.muestra).toMatch(/^#[0-9A-F]{6}$/);
    }
    expect(new Set(OPCIONES_DE_COLOR.map((opcion) => opcion.muestra)).size).toBe(9);
  });

  it("salen por la entrada liviana y por la principal, las mismas", () => {
    for (const nombre of ["ESTADOS_DEL_ALTA", "OPCIONES_DE_COLOR", "paletaMasCercana", "leerParametrosDelAlta", "direccionDelAlta"] as const) {
      expect(claves[nombre]).toBeDefined();
      expect(barril[nombre]).toBe(claves[nombre]);
    }
  });
});

describe("los estados del alta", () => {
  it("son los de DP2, en su orden", () => {
    expect(ESTADOS_DEL_ALTA).toEqual(["vistaPrevia", "pagando", "pagada", "vencida", "descartada", "consulta", "contactada"]);
  });

  it("el tipo es la unión literal de los siete estados (sin `as const` sería `string`)", () => {
    // Lo comprueba `tsc` sobre los tests (`pnpm typecheck`).
    expectTypeOf<ClaveDeEstadoDelAlta>().toEqualTypeOf<
      "vistaPrevia" | "pagando" | "pagada" | "vencida" | "descartada" | "consulta" | "contactada"
    >();
  });
});

describe("OKLab", () => {
  it("da los valores de referencia de Ottosson para el negro, el blanco y el rojo", () => {
    expect(aOklab("#000000")).toEqual([0, 0, 0]);
    const [lBlanco, aBlanco, bBlanco] = aOklab("#FFFFFF");
    expect(lBlanco).toBeCloseTo(1, 5);
    expect(aBlanco).toBeCloseTo(0, 5);
    expect(bBlanco).toBeCloseTo(0, 5);
    const [lRojo, aRojo, bRojo] = aOklab("#FF0000");
    expect(lRojo).toBeCloseTo(0.62796, 4);
    expect(aRojo).toBeCloseTo(0.22486, 4);
    expect(bRojo).toBeCloseTo(0.12585, 4);
  });

  it("la distancia es cero con el mismo color, simétrica y de uno entre el negro y el blanco", () => {
    expect(distanciaEnOklab("#5B4A8B", "#5B4A8B")).toBe(0);
    expect(distanciaEnOklab("#5B4A8B", "#3E5B2E")).toBeCloseTo(distanciaEnOklab("#3E5B2E", "#5B4A8B"), 12);
    expect(distanciaEnOklab("#000000", "#FFFFFF")).toBeCloseTo(1, 5);
  });

  it("ordena distinto que la distancia en RGB: el verde #3F9E62 está más cerca del acento de azahar que del de laguna", () => {
    const verde = "#3F9E62";
    const azahar = "#3E5B2E";
    const laguna = "#1E5F74";
    // En RGB gana laguna (distancia 63 contra 84); en OKLab, azahar. La paleta se elige con OKLab (D5).
    const enRgb = (a: string, b: string) =>
      Math.hypot(...[1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));
    expect(enRgb(verde, laguna)).toBeLessThan(enRgb(verde, azahar));
    expect(distanciaEnOklab(verde, azahar)).toBeLessThan(distanciaEnOklab(verde, laguna));
  });

  it("las paletas oscuras son las de fondo oscuro: noche y oud, ninguna otra", () => {
    expect(esPaletaOscura("noche")).toBe(true);
    expect(esPaletaOscura("oud")).toBe(true);
    for (const clara of ["lapacho", "banado", "laguna", "azahar", "iris"] as const) expect(esPaletaOscura(clara)).toBe(false);
  });
});

describe("paletaMasCercana", () => {
  it("rosa en marca personal da lapacho", () => {
    expect(paletaMasCercana("marcaPersonal", ["rosa"], false)).toBe("lapacho");
  });

  it("verde da banado", () => {
    expect(paletaMasCercana("marcaPersonal", ["verde"], false)).toBe("banado");
  });

  it("celeste y azul dan laguna", () => {
    expect(paletaMasCercana("marcaPersonal", ["celeste"], false)).toBe("laguna");
    expect(paletaMasCercana("marcaPersonal", ["azul"], false)).toBe("laguna");
  });

  it("con fondo oscuro da noche aunque elija verde", () => {
    expect(paletaMasCercana("marcaPersonal", ["verde"], true)).toBe("noche");
  });

  it("sin colores da la primera clara", () => {
    expect(paletaMasCercana("marcaPersonal", [], false)).toBe("lapacho");
    expect(paletaMasCercana("perfumes", [], false)).toBe("azahar");
  });

  it("con fondo oscuro y sin colores, la primera oscura", () => {
    expect(paletaMasCercana("marcaPersonal", [], true)).toBe("noche");
    expect(paletaMasCercana("perfumes", [], true)).toBe("oud");
  });

  it("en perfumes, violeta da iris y oscuro da oud", () => {
    expect(paletaMasCercana("perfumes", ["violeta"], false)).toBe("iris");
    expect(paletaMasCercana("perfumes", ["violeta"], true)).toBe("oud");
    expect(paletaMasCercana("perfumes", ["verde"], false)).toBe("azahar");
  });

  it("de varios colores gana la paleta más cercana a cualquiera de ellos, sin importar el orden", () => {
    // El azul queda a 0,132 de laguna y el verde a 0,156 de banado: gana laguna.
    expect(paletaMasCercana("marcaPersonal", ["azul", "verde"], false)).toBe("laguna");
    expect(paletaMasCercana("marcaPersonal", ["verde", "azul"], false)).toBe("laguna");
    // El rosa queda a 0,168 de lapacho: ahora gana banado, por el verde.
    expect(paletaMasCercana("marcaPersonal", ["rosa", "verde"], false)).toBe("banado");
  });

  it("las paletas que conoce son las del molde, en el orden del molde", () => {
    // El orden desempata (D5): si el molde suma o reordena una paleta y esta lista no, este test lo dice.
    for (const molde of CLAVES_DE_MOLDE_GENERICO) {
      expect(PALETAS_DEL_ALTA[molde]).toEqual(MOLDES[molde].paletas);
    }
  });

  it("las paletas del alta de comercios son las de su molde", () => {
    expect(PALETAS_DEL_ALTA.comercios).toEqual(["lapacho", "banado", "laguna", "noche"]);
    expect(PALETAS_DEL_ALTA.comercios).toEqual(MOLDES.comercios.paletas);
    expect(paletaMasCercana("comercios", ["verde"], false)).toBe("banado");
    expect(paletaMasCercana("comercios", [], true)).toBe("noche");
  });

  it("el alta ordena Marca personal, Comercio y Perfumería", () => {
    expect(ORDEN_DE_LOS_RUBROS).toEqual(["marcaPersonal", "comercios", "perfumes"]);
    // Son todos los moldes genéricos, sin repetir: el orden de la base (`CLAVES_DE_MOLDE_GENERICO`) es otro.
    expect([...ORDEN_DE_LOS_RUBROS].sort()).toEqual([...CLAVES_DE_MOLDE_GENERICO].sort());
    expect(barril.ORDEN_DE_LOS_RUBROS).toBe(ORDEN_DE_LOS_RUBROS);
  });

  it("cada molde genérico tiene al menos una paleta oscura y una clara", () => {
    // Si no, `paletaMasCercana` no tiene a dónde ir con el fondo oscuro (D5).
    for (const molde of CLAVES_DE_MOLDE_GENERICO) {
      const paletas = PALETAS_DEL_ALTA[molde];
      expect(paletas.some((paleta) => esPaletaOscura(paleta))).toBe(true);
      expect(paletas.some((paleta) => !esPaletaOscura(paleta))).toBe(true);
    }
  });

  it("siempre devuelve una paleta del molde, para cada molde, cada color y cada fondo", () => {
    for (const molde of CLAVES_DE_MOLDE_GENERICO) {
      for (const { clave } of OPCIONES_DE_COLOR) {
        for (const oscuro of [false, true]) {
          const paleta = paletaMasCercana(molde, [clave], oscuro);
          expect(PALETAS_DEL_ALTA[molde]).toContain(paleta);
          expect(esPaletaOscura(paleta)).toBe(oscuro);
        }
      }
    }
  });
});

describe("leerParametrosDelAlta", () => {
  it("una consulta vacía no trae nada ni tiene inválidos", () => {
    expect(leerParametrosDelAlta(consulta(""), RUBROS_ABIERTOS)).toEqual({ parametros: {}, habiaInvalidos: false });
  });

  it("lee los cuatro parámetros válidos", () => {
    const { parametros, habiaInvalidos } = leerParametrosDelAlta(
      consulta("plan=generico&rubro=perfumes&periodicidad=anual&cupon=VERANO24"),
      RUBROS_ABIERTOS,
    );
    expect(parametros).toEqual({ plan: "generico", rubro: "perfumes", periodicidad: "anual", cupon: "VERANO24" });
    expect(habiaInvalidos).toBe(false);
  });

  it("`plan=AMEDIDA` es inválido: las claves se leen con sus mayúsculas exactas", () => {
    expect(leerParametrosDelAlta(consulta("plan=AMEDIDA"), RUBROS_ABIERTOS)).toEqual({ parametros: {}, habiaInvalidos: true });
  });

  it("`rubro=perfumes&rubro=marcaPersonal` es inválido y no toma el primero", () => {
    const { parametros, habiaInvalidos } = leerParametrosDelAlta(consulta("rubro=perfumes&rubro=marcaPersonal"), RUBROS_ABIERTOS);
    expect(habiaInvalidos).toBe(true);
    expect(parametros).toEqual({});
  });

  it("un parámetro repetido es inválido aunque los dos valores sean iguales", () => {
    const { parametros, habiaInvalidos } = leerParametrosDelAlta(consulta("periodicidad=anual&periodicidad=anual&plan=generico"), RUBROS_ABIERTOS);
    expect(habiaInvalidos).toBe(true);
    expect(parametros).toEqual({ plan: "generico" });
  });

  it("`rubro=restaurantes` es inválido: no es una clave de molde", () => {
    expect(leerParametrosDelAlta(consulta("rubro=restaurantes"), RUBROS_ABIERTOS)).toEqual({ parametros: {}, habiaInvalidos: true });
  });

  it("un rubro que existe pero el parámetro lo cerró es inválido", () => {
    const { parametros, habiaInvalidos } = leerParametrosDelAlta(consulta("plan=generico&rubro=perfumes"), ["marcaPersonal"]);
    expect(habiaInvalidos).toBe(true);
    expect(parametros).toEqual({ plan: "generico" });
    expect(leerParametrosDelAlta(consulta("rubro=marcaPersonal"), ["marcaPersonal"]).habiaInvalidos).toBe(false);
  });

  it("`plan=aMedida&rubro=perfumes` deja el plan y descarta el rubro", () => {
    const { parametros, habiaInvalidos } = leerParametrosDelAlta(consulta("plan=aMedida&rubro=perfumes"), RUBROS_ABIERTOS);
    expect(habiaInvalidos).toBe(true);
    expect(parametros).toEqual({ plan: "aMedida" });
  });

  it("sin plan y con rubro, el plan es generico", () => {
    const { parametros, habiaInvalidos } = leerParametrosDelAlta(consulta("rubro=marcaPersonal"), RUBROS_ABIERTOS);
    expect(parametros).toEqual({ plan: "generico", rubro: "marcaPersonal" });
    expect(habiaInvalidos).toBe(false);
  });

  it("`cupon=<script>` es inválido", () => {
    expect(leerParametrosDelAlta(consulta("cupon=%3Cscript%3E"), RUBROS_ABIERTOS)).toEqual({ parametros: {}, habiaInvalidos: true });
  });

  it("un cupón de 5 caracteres es inválido y uno de 6 vale (D59)", () => {
    expect(leerParametrosDelAlta(consulta("cupon=ABC12"), RUBROS_ABIERTOS)).toEqual({ parametros: {}, habiaInvalidos: true });
    expect(leerParametrosDelAlta(consulta("cupon=ABC123"), RUBROS_ABIERTOS)).toEqual({
      parametros: { cupon: "ABC123" },
      habiaInvalidos: false,
    });
  });

  it("un cupón de 20 caracteres vale y uno de 21 no", () => {
    expect(leerParametrosDelAlta(consulta(`cupon=${"A".repeat(20)}`), RUBROS_ABIERTOS).habiaInvalidos).toBe(false);
    expect(leerParametrosDelAlta(consulta(`cupon=${"A".repeat(21)}`), RUBROS_ABIERTOS).habiaInvalidos).toBe(true);
  });

  it("un valor vacío es inválido", () => {
    for (const nombre of ["plan", "rubro", "periodicidad", "cupon"]) {
      expect(leerParametrosDelAlta(consulta(`${nombre}=`), RUBROS_ABIERTOS)).toEqual({ parametros: {}, habiaInvalidos: true });
    }
  });

  it("una periodicidad que no es una clave es inválida", () => {
    expect(leerParametrosDelAlta(consulta("periodicidad=Anual"), RUBROS_ABIERTOS)).toEqual({ parametros: {}, habiaInvalidos: true });
    expect(leerParametrosDelAlta(consulta("periodicidad=mensual"), RUBROS_ABIERTOS).parametros).toEqual({ periodicidad: "mensual" });
  });

  it("un nombre de parámetro desconocido no cuenta como inválido", () => {
    const { parametros, habiaInvalidos } = leerParametrosDelAlta(consulta("utm_source=anuncio&plan=generico&otro=1&otro=2"), RUBROS_ABIERTOS);
    expect(habiaInvalidos).toBe(false);
    expect(parametros).toEqual({ plan: "generico" });
  });

  it("lo válido se conserva al lado de lo inválido", () => {
    const { parametros, habiaInvalidos } = leerParametrosDelAlta(consulta("plan=generico&rubro=restaurantes&periodicidad=anual&cupon=ABC12"), RUBROS_ABIERTOS);
    expect(habiaInvalidos).toBe(true);
    expect(parametros).toEqual({ plan: "generico", periodicidad: "anual" });
  });
});

describe("direccionDelAlta", () => {
  it("sin parámetros es `/alta`", () => {
    expect(direccionDelAlta({})).toBe("/alta");
  });

  it("los pone en el orden fijo plan, rubro, periodicidad, cupon, venga como venga el objeto", () => {
    expect(direccionDelAlta({ cupon: "ABC123", periodicidad: "anual", rubro: "perfumes", plan: "generico" })).toBe(
      "/alta?plan=generico&rubro=perfumes&periodicidad=anual&cupon=ABC123",
    );
  });

  it("omite lo que no viene", () => {
    expect(direccionDelAlta({ periodicidad: "mensual" })).toBe("/alta?periodicidad=mensual");
    expect(direccionDelAlta({ plan: "aMedida", cupon: "ABC123" })).toBe("/alta?plan=aMedida&cupon=ABC123");
  });

  it("`leerParametrosDelAlta` de la dirección devuelve lo mismo, para cada combinación de claves", () => {
    // Un `rubro` va siempre con el plan genérico: sin plan, `leer` lo pone, y con `aMedida` el rubro no existe.
    const planes: (ParametrosDelAlta["plan"] | "ninguno")[] = ["ninguno", ...CLAVES_DE_PLAN];
    let combinaciones = 0;
    for (const plan of planes) {
      for (const rubro of [undefined, ...CLAVES_DE_MOLDE_GENERICO]) {
        if (rubro !== undefined && plan !== "generico") continue;
        for (const periodicidad of [undefined, ...PERIODICIDADES]) {
          for (const cupon of [undefined, "ABC123", "a1b2c3d4e5f6g7h8i9j0"]) {
            const original: ParametrosDelAlta = {
              ...(plan !== "ninguno" ? { plan } : {}),
              ...(rubro !== undefined ? { rubro } : {}),
              ...(periodicidad !== undefined ? { periodicidad } : {}),
              ...(cupon !== undefined ? { cupon } : {}),
            };
            const direccion = direccionDelAlta(original);
            const consultaDeLaDireccion = new URL(direccion, "https://axs.test").searchParams;
            expect(leerParametrosDelAlta(consultaDeLaDireccion, RUBROS_ABIERTOS)).toEqual({ parametros: original, habiaInvalidos: false });
            combinaciones += 1;
          }
        }
      }
    }
    // 3 planes sin rubro + 1 plan con 3 rubros (marca personal, perfumes y comercios), por 3 periodicidades por 3 cupones.
    expect(combinaciones).toBe((3 + 3) * 3 * 3);
  });

  it("la dirección de lo que se leyó de un enlace roto es la canónica", () => {
    const { parametros } = leerParametrosDelAlta(
      consulta("cupon=ABC12&rubro=perfumes&rubro=marcaPersonal&periodicidad=anual&plan=generico"),
      RUBROS_ABIERTOS,
    );
    expect(direccionDelAlta(parametros)).toBe("/alta?plan=generico&periodicidad=anual");
  });
});

describe("los tipos", () => {
  it("una clave de color es la unión literal de los nueve colores (sin `as const` sería `string`)", () => {
    // Lo comprueba `tsc` sobre los tests (`pnpm typecheck`).
    expectTypeOf<ClaveDeColor>().toEqualTypeOf<
      "rosa" | "rojo" | "naranja" | "amarillo" | "verde" | "celeste" | "azul" | "violeta" | "gris"
    >();
  });
});

describe("el desafío anti-bots (diseño, sección 7)", () => {
  /** Cuántos bits en cero tiene al principio el SHA-256 de la prueba, calculado con `node:crypto`, aparte del código que se prueba. */
  function bitsDe(desafio: string, solucion: string): number {
    const hash = createHash("sha256").update(`${desafio}:${solucion}`).digest();
    return bitsEnCeroAlComienzo(hash);
  }

  it("bitsEnCeroAlComienzo cuenta bytes enteros y el parcial del último", () => {
    expect(bitsEnCeroAlComienzo(Uint8Array.from([0xff]))).toBe(0);
    expect(bitsEnCeroAlComienzo(Uint8Array.from([0x80]))).toBe(0);
    expect(bitsEnCeroAlComienzo(Uint8Array.from([0x7f]))).toBe(1);
    expect(bitsEnCeroAlComienzo(Uint8Array.from([0x01]))).toBe(7);
    expect(bitsEnCeroAlComienzo(Uint8Array.from([0x00, 0x80]))).toBe(8);
    expect(bitsEnCeroAlComienzo(Uint8Array.from([0x00, 0x00, 0x20]))).toBe(18);
    expect(bitsEnCeroAlComienzo(Uint8Array.from([0x00, 0x00]))).toBe(16);
    expect(bitsEnCeroAlComienzo(new Uint8Array(0))).toBe(0);
  });

  it("textoDeLaPrueba une el desafío y el número con dos puntos", () => {
    expect(textoDeLaPrueba("abc.def", "42")).toBe("abc.def:42");
  });

  it("resolverDesafio devuelve el primer número cuyo SHA-256 tiene los bits pedidos, y como texto canónico", async () => {
    const desafio = "desafio-de-prueba.firma";
    const solucion = await resolverDesafio(desafio, 12);
    expect(solucion).toMatch(/^(0|[1-9][0-9]*)$/);
    expect(bitsDe(desafio, solucion)).toBeGreaterThanOrEqual(12);
    // Es el primero: ningún número menor sirve.
    for (let numero = 0; numero < Number(solucion); numero++) expect(bitsDe(desafio, String(numero))).toBeLessThan(12);
  });

  it("busca en lotes sin cambiar el resultado: da lo mismo que recorrer de a uno, también cuando la solución cae pasado el primer lote", async () => {
    const buscarDeAUno = (desafio: string, dificultad: number): string => {
      for (let numero = 0; ; numero++) if (bitsDe(desafio, String(numero)) >= dificultad) return String(numero);
    };
    const soluciones: number[] = [];
    for (const desafio of ["lote.uno", "lote.dos", "lote.tres", "lote.cuatro", "lote.cinco", "lote.seis"]) {
      const solucion = await resolverDesafio(desafio, 11);
      expect(solucion, desafio).toBe(buscarDeAUno(desafio, 11));
      soluciones.push(Number(solucion));
    }
    // Sin una solución más allá del primer lote de 256 el test no cruzaría ningún borde de lote.
    expect(soluciones.some((numero) => numero >= 256)).toBe(true);
  });

  it("es determinista: el mismo desafío da la misma solución", async () => {
    expect(await resolverDesafio("otro.desafio", 10)).toBe(await resolverDesafio("otro.desafio", 10));
  });

  it("con cero bits la solución es 0", async () => {
    expect(await resolverDesafio("x.y", 0)).toBe("0");
  });

  it("rechaza una dificultad que no es un entero de 0 a 32", async () => {
    for (const dificultad of [-1, 1.5, 33, Number.NaN, Infinity]) {
      await expect(resolverDesafio("x.y", dificultad)).rejects.toThrow();
    }
  });

  it("sale por la entrada liviana y por la principal, la misma", () => {
    for (const nombre of ["resolverDesafio", "bitsEnCeroAlComienzo", "textoDeLaPrueba"] as const) {
      expect(claves[nombre]).toBeDefined();
      expect(barril[nombre]).toBe(claves[nombre]);
    }
  });
});

describe("las cabeceras y la forma de la clave del enlace (D54, D60)", () => {
  it("son las del diseño y salen por la entrada liviana y por la principal, las mismas", () => {
    expect([CABECERA_DE_LA_CLAVE_DEL_ALTA, CABECERA_DEL_DESAFIO_DEL_ALTA, CABECERA_DE_LA_SOLUCION_DEL_ALTA, CABECERA_DEL_TOKEN_DEL_ALTA]).toEqual([
      "X-Clave-Del-Alta",
      "X-Desafio-Del-Alta",
      "X-Solucion-Del-Alta",
      "X-Token-Del-Alta",
    ]);
    for (const nombre of ["CABECERA_DE_LA_CLAVE_DEL_ALTA", "FORMA_DE_LA_CLAVE_DEL_ALTA", "CLAVES_DE_PALETA_DEL_ALTA"] as const) {
      expect(claves[nombre]).toBeDefined();
      expect(barril[nombre]).toBe(claves[nombre]);
    }
  });

  it("la clave son 43 caracteres de base64url y nada más", () => {
    expect(FORMA_DE_LA_CLAVE_DEL_ALTA.test("A".repeat(43))).toBe(true);
    expect(FORMA_DE_LA_CLAVE_DEL_ALTA.test(`${"a_-".repeat(14)}Z`)).toBe(true);
    for (const mala of ["", "A".repeat(42), "A".repeat(44), `${"A".repeat(42)}=`, `${"A".repeat(42)}+`, `${"A".repeat(42)}\n`, ` ${"A".repeat(42)}`]) {
      expect(FORMA_DE_LA_CLAVE_DEL_ALTA.test(mala), JSON.stringify(mala)).toBe(false);
    }
  });

  it("la referencia son 24 letras minúsculas y dígitos del 2 al 7 (base32), y nada más; sale también por la entrada liviana", () => {
    expect(FORMA_DE_LA_REFERENCIA_DEL_ALTA.test("abcdefghijklmnopqrstuvwx")).toBe(true);
    expect(FORMA_DE_LA_REFERENCIA_DEL_ALTA.test("234567abcdefghijklmnopqr")).toBe(true);
    for (const mala of ["", "a".repeat(23), "a".repeat(25), "A".repeat(24), `${"a".repeat(23)}1`, `${"a".repeat(23)}8`, `${"a".repeat(23)}0`, `${"a".repeat(23)}\n`, ` ${"a".repeat(23)}`, `${"a".repeat(23)}-`]) {
      expect(FORMA_DE_LA_REFERENCIA_DEL_ALTA.test(mala), JSON.stringify(mala)).toBe(false);
    }
    expect(barril["FORMA_DE_LA_REFERENCIA_DEL_ALTA"]).toBe(FORMA_DE_LA_REFERENCIA_DEL_ALTA);
  });

  it("las siete claves de paleta son las de los dos moldes, sin repetir", () => {
    expect([...CLAVES_DE_PALETA_DEL_ALTA].sort()).toEqual([...new Set(Object.values(PALETAS_DEL_ALTA).flat())].sort());
    expect(CLAVES_DE_PALETA_DEL_ALTA).toHaveLength(7);
    expect(Object.keys(COLORES_DE_LAS_PALETAS_DEL_ALTA)).toEqual([...CLAVES_DE_PALETA_DEL_ALTA]);
  });
});

describe("lo que dice la vuelta del pago y lo que se pide al pagar", () => {
  it("la vuelta tiene siete estados, en el orden del diseño, y ninguno es un estado del alta", () => {
    expect(ESTADOS_DE_LA_VUELTA_DEL_ALTA).toEqual([
      "esperandoPago",
      "esperandoTransferencia",
      "rechazado",
      "pagado",
      "accesosDemorados",
      "accesosEnviados",
      "vencido",
    ]);
    expectTypeOf<(typeof ESTADOS_DE_LA_VUELTA_DEL_ALTA)[number]>().toEqualTypeOf<
      "esperandoPago" | "esperandoTransferencia" | "rechazado" | "pagado" | "accesosDemorados" | "accesosEnviados" | "vencido"
    >();
  });

  it("los medios son los dos que inicia el 5 y salen por la entrada liviana y por la principal, los mismos", () => {
    expect(MEDIOS_DE_PAGO_DEL_ALTA).toEqual(["automatico", "transferencia"]);
    expect(LARGO_MAXIMO_DE_LO_QUE_SE_INFORMA).toBe(300);
    for (const nombre of ["ESTADOS_DE_LA_VUELTA_DEL_ALTA", "MEDIOS_DE_PAGO_DEL_ALTA", "LARGO_MAXIMO_DE_LO_QUE_SE_INFORMA"] as const) {
      expect(claves[nombre]).toBeDefined();
      expect(barril[nombre]).toBe(claves[nombre]);
    }
  });
});
