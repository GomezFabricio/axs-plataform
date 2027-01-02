import { describe, expect, it } from "vitest";
import { LARGOS_DE_TEXTO, completarMarcas, marcasDe, primeraMarcaDesconocida } from "@/cobros/textos";
import {
  CORREOS_INICIALES_DEL_ALTA,
  LARGOS_DE_LAS_CONDICIONES,
  MARCAS_DE_LOS_CORREOS_DEL_ALTA,
  TEXTO_INICIAL_DE_LAS_CONDICIONES,
  TIPOS_DE_CORREO_DEL_ALTA,
  versionDeLasCondiciones,
} from "@/altas/textos";

/**
 * Los textos del alta (diseño del alta con vista previa, secciones 17 y 18): los siete correos con sus marcas, los valores iniciales
 * de cada uno y de las condiciones, y la versión de estas.
 */

describe("las marcas de los correos del alta", () => {
  it("son las de la sección 18 del diseño, tipo por tipo y en su orden", () => {
    expect(MARCAS_DE_LOS_CORREOS_DEL_ALTA).toEqual({
      accesos: ["nombre", "marca", "correo", "clave", "vence", "panel", "primerosPasos", "sitio"],
      transferenciaRechazadaDelAlta: ["nombre", "monto", "motivo"],
      consultasDelDia: ["cantidad", "lista"],
      enlaceDeAlta: ["nombre", "marca", "enlace", "vence"],
      altaPagada: ["marca", "rubro", "origen", "ficha", "aviso"],
      consultaRecibida: ["nombre", "marca", "rubro", "correo", "whatsapp", "mensaje", "ficha"],
      topeDeVistasPrevias: ["tope"],
    });
    expect(Object.keys(MARCAS_DE_LOS_CORREOS_DEL_ALTA)).toEqual([...TIPOS_DE_CORREO_DEL_ALTA]);
  });

  it("{arrepentimiento} no es una marca de ningún correo: el pie lo agrega quien manda (D66)", () => {
    for (const tipo of TIPOS_DE_CORREO_DEL_ALTA) {
      expect(MARCAS_DE_LOS_CORREOS_DEL_ALTA[tipo], tipo).not.toContain("arrepentimiento");
      expect(primeraMarcaDesconocida("Mirá {arrepentimiento}.", MARCAS_DE_LOS_CORREOS_DEL_ALTA[tipo]), tipo).toBe("arrepentimiento");
    }
  });

  it("{clave} es solo del correo de los accesos", () => {
    for (const tipo of TIPOS_DE_CORREO_DEL_ALTA) {
      expect(MARCAS_DE_LOS_CORREOS_DEL_ALTA[tipo].includes("clave"), tipo).toBe(tipo === "accesos");
    }
  });
});

describe("los correos iniciales del alta", () => {
  const todos = TIPOS_DE_CORREO_DEL_ALTA.flatMap((tipo) =>
    (["asunto", "cuerpo"] as const).map((parte) => ({ tipo, parte, texto: CORREOS_INICIALES_DEL_ALTA[tipo][parte] })),
  );

  it("hay un asunto y un cuerpo por cada uno de los siete tipos", () => {
    expect(TIPOS_DE_CORREO_DEL_ALTA).toHaveLength(7);
    expect(todos).toHaveLength(14);
  });

  it("solo llevan las marcas de su tipo, caben en el largo de un asunto o un cuerpo y no tienen em-dash", () => {
    for (const { tipo, parte, texto } of todos) {
      expect(primeraMarcaDesconocida(texto, MARCAS_DE_LOS_CORREOS_DEL_ALTA[tipo]), `${tipo}.${parte}`).toBeNull();
      expect(texto.length, `${tipo}.${parte}`).toBeGreaterThan(0);
      expect(texto.length, `${tipo}.${parte}`).toBeLessThanOrEqual(LARGOS_DE_TEXTO[parte].maximo);
      expect(texto, `${tipo}.${parte}`).not.toContain("—");
    }
  });

  it("ninguno lleva {arrepentimiento} ni el enlace del pie: lo pone quien manda", () => {
    for (const { tipo, parte, texto } of todos) {
      expect(texto, `${tipo}.${parte}`).not.toContain("{arrepentimiento}");
      expect(texto.toLowerCase(), `${tipo}.${parte}`).not.toContain("arrepent");
    }
  });

  it("el de los accesos lleva todo lo que la persona necesita para entrar", () => {
    const marcas = marcasDe(CORREOS_INICIALES_DEL_ALTA.accesos.cuerpo);
    for (const marca of ["correo", "clave", "vence", "panel", "primerosPasos"]) expect(marcas).toContain(marca);
  });

  it("el de las consultas del día lleva la cantidad y la lista, y el del tope, el tope", () => {
    expect(marcasDe(CORREOS_INICIALES_DEL_ALTA.consultasDelDia.cuerpo)).toEqual(expect.arrayContaining(["cantidad", "lista"]));
    expect(marcasDe(CORREOS_INICIALES_DEL_ALTA.topeDeVistasPrevias.cuerpo)).toContain("tope");
  });

  it("completarMarcas completa las marcas del alta, que no son las de los cobros", () => {
    expect(completarMarcas("Hola {nombre}, tu clave es {clave}.", { nombre: "Lucía", clave: "Abc-123" })).toBe("Hola Lucía, tu clave es Abc-123.");
    expect(completarMarcas("Hola {nombre}.", {})).toBe("Hola {nombre}.");
  });
});

describe("las condiciones", () => {
  it("el texto inicial entra en el largo permitido, no tiene em-dash y no lleva marcas", () => {
    expect(LARGOS_DE_LAS_CONDICIONES).toEqual({ minimo: 200, maximo: 20000 });
    expect(TEXTO_INICIAL_DE_LAS_CONDICIONES.length).toBeGreaterThanOrEqual(200);
    expect(TEXTO_INICIAL_DE_LAS_CONDICIONES.length).toBeLessThanOrEqual(20000);
    expect(TEXTO_INICIAL_DE_LAS_CONDICIONES).not.toContain("—");
    expect(marcasDe(TEXTO_INICIAL_DE_LAS_CONDICIONES)).toEqual([]);
  });

  it("la versión son los primeros 12 hexadecimales del SHA-256 del texto", () => {
    // sha256("hola") = b221d9dbb083a7f33428d7c2a3c3198ae925614d70210e28716ccaa7cd4ddb79
    expect(versionDeLasCondiciones("hola")).toBe("b221d9dbb083");
    expect(versionDeLasCondiciones(TEXTO_INICIAL_DE_LAS_CONDICIONES)).toMatch(/^[0-9a-f]{12}$/);
  });

  it("la versión cambia si cambia una coma del texto, y no si el texto es el mismo", () => {
    const base = "Pagás hoy, y mañana también.";
    expect(versionDeLasCondiciones(base)).toBe(versionDeLasCondiciones(base));
    expect(versionDeLasCondiciones(base)).not.toBe(versionDeLasCondiciones("Pagás hoy y mañana también."));
    expect(versionDeLasCondiciones(base)).not.toBe(versionDeLasCondiciones(`${base} `));
  });
});
