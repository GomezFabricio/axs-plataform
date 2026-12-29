import { describe, expect, it } from "vitest";
import {
  CORREOS_INICIALES,
  ESTADOS_CON_FRANJA,
  LARGOS_DE_TEXTO,
  MARCAS_DE_CORREO,
  TEXTOS_DE_LA_PAGINA_DEL_ARREPENTIMIENTO,
  TEXTOS_INICIALES_DE_LA_FRANJA,
  TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR,
  TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO,
  TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE,
  TIPOS_DE_CORREO,
  completarMarcas,
  marcasDe,
  listaDeMarcas,
  mensajeDeMarcaDesconocida,
  marcasPermitidasDe,
  primeraMarcaDesconocida,
} from "@/cobros/textos";

/**
 * Los textos de los cobros (diseño de suscripciones y cobros, secciones 17 y 18): las marcas de un correo, el completado y los
 * valores iniciales, que se escriben con las reglas del copy.
 */

describe("las marcas de un correo", () => {
  it("son cinco, en este orden", () => {
    expect(MARCAS_DE_CORREO).toEqual(["cliente", "sitio", "monto", "fecha", "enlace"]);
  });

  it("marcasDe lee cada llave con su contenido, en el orden en que aparece, y repetidas", () => {
    expect(marcasDe("Hola {cliente}: {sitio}, {monto} y {cliente}.")).toEqual(["cliente", "sitio", "monto", "cliente"]);
    expect(marcasDe("Sin marcas.")).toEqual([]);
    expect(marcasDe("Vacía {} y con espacio {cliente }.")).toEqual(["", "cliente "]);
  });

  it("primeraMarcaDesconocida devuelve la primera que no existe, o null", () => {
    expect(primeraMarcaDesconocida("Hola {cliente}, {sitio}, {monto}, {fecha}, {enlace}.")).toBeNull();
    expect(primeraMarcaDesconocida("Hola {cliente}. Llamá al {telefono} o al {celular}.")).toBe("telefono");
    expect(primeraMarcaDesconocida("Hola {Cliente}.")).toBe("Cliente");
  });

  it("el mensaje de una marca desconocida es el de la tabla de mensajes del plan", () => {
    expect(mensajeDeMarcaDesconocida("telefono")).toBe(
      "La marca {telefono} no existe. Se pueden usar {cliente}, {sitio}, {monto}, {fecha} y {enlace}.",
    );
  });
});

describe("la lista de marcas en castellano", () => {
  it("con una sola marca es esa marca, sin «y» de más", () => {
    expect(listaDeMarcas(["tope"])).toBe("{tope}");
    expect(mensajeDeMarcaDesconocida("otra", ["tope"])).toBe("La marca {otra} no existe. Se pueden usar {tope}.");
  });

  it("con dos marcas las une con «y», y con más las separa con comas y une la última con «y»", () => {
    expect(listaDeMarcas(["cantidad", "lista"])).toBe("{cantidad} y {lista}");
    expect(listaDeMarcas(["cliente", "sitio", "monto"])).toBe("{cliente}, {sitio} y {monto}");
    expect(listaDeMarcas([...MARCAS_DE_CORREO])).toBe("{cliente}, {sitio}, {monto}, {fecha} y {enlace}");
  });
});

describe("el código del trámite", () => {
  it("{codigo} es una marca solo de los dos correos del pedido de arrepentimiento: los demás tienen las cinco de siempre", () => {
    expect(marcasPermitidasDe("arrepentimientoPedido")).toEqual([...MARCAS_DE_CORREO, "codigo"]);
    expect(marcasPermitidasDe("arrepentimientoFueraDePlazo")).toEqual([...MARCAS_DE_CORREO, "codigo"]);
    for (const tipo of TIPOS_DE_CORREO.filter((candidato) => candidato !== "arrepentimientoPedido" && candidato !== "arrepentimientoFueraDePlazo")) {
      expect(marcasPermitidasDe(tipo), tipo).toEqual(MARCAS_DE_CORREO);
    }
  });

  it("primeraMarcaDesconocida y su mensaje respetan las marcas que se le pasan", () => {
    const permitidas = marcasPermitidasDe("arrepentimientoPedido");

    expect(primeraMarcaDesconocida("Código {codigo}", permitidas)).toBeNull();
    expect(primeraMarcaDesconocida("Código {codigo}")).toBe("codigo");
    expect(mensajeDeMarcaDesconocida("otra", permitidas)).toBe(
      "La marca {otra} no existe. Se pueden usar {cliente}, {sitio}, {monto}, {fecha}, {enlace} y {codigo}.",
    );
    expect(mensajeDeMarcaDesconocida("otra")).toBe("La marca {otra} no existe. Se pueden usar {cliente}, {sitio}, {monto}, {fecha} y {enlace}.");
  });

  it("completarMarcas pone el código del trámite", () => {
    expect(completarMarcas("Tu código es {codigo}.", { codigo: "AR-7K2M" })).toBe("Tu código es AR-7K2M.");
  });

  it("el cuerpo inicial del arrepentimiento pedido lleva el código y el enlace", () => {
    expect(CORREOS_INICIALES.arrepentimientoPedido.cuerpo).toContain("{codigo}");
    expect(CORREOS_INICIALES.arrepentimientoPedido.cuerpo).toContain("{enlace}");
  });

  it("el cuerpo inicial del pedido fuera de plazo lleva el código: la norma pide entregarlo también entonces", () => {
    expect(CORREOS_INICIALES.arrepentimientoFueraDePlazo.cuerpo).toContain("{codigo}");
  });
});

describe("completarMarcas", () => {
  it("reemplaza cada marca por su valor, también las repetidas", () => {
    expect(completarMarcas("Hola {cliente}. {sitio} vence el {fecha}. {cliente}", { cliente: "Sabrina", sitio: "Sabrina Online", fecha: "10/01/2027" })).toBe(
      "Hola Sabrina. Sabrina Online vence el 10/01/2027. Sabrina",
    );
  });

  it("deja como está una marca sin valor y una llave que no es una marca", () => {
    expect(completarMarcas("Pagá {monto} en {enlace} {otra}", { monto: "$ 29.900" })).toBe("Pagá $ 29.900 en {enlace} {otra}");
  });

  it("reemplaza en una sola pasada: un valor que lleva una marca escrita no se vuelve a reemplazar", () => {
    expect(completarMarcas("Sitio: {sitio}. Cliente: {cliente}.", { sitio: "{cliente}", cliente: "Lucía" })).toBe("Sitio: {cliente}. Cliente: Lucía.");
  });

  it("un valor con los símbolos especiales de un reemplazo se escribe tal cual", () => {
    expect(completarMarcas("Monto: {monto}", { monto: "$& $1 $$" })).toBe("Monto: $& $1 $$");
  });

  it("una marca con el nombre de una propiedad heredada no lee el prototipo", () => {
    expect(completarMarcas("{constructor} {toString}", {})).toBe("{constructor} {toString}");
  });

  it("completa cualquier marca, no solo las de los cobros: el alta usa las suyas (D72)", () => {
    expect(completarMarcas("Hola {nombre}, tu clave es {clave} y vence el {vence}.", { nombre: "Lucía", clave: "Abc-123", vence: "10/01/2027" })).toBe(
      "Hola Lucía, tu clave es Abc-123 y vence el 10/01/2027.",
    );
    expect(completarMarcas("{constructor} {nombre}", { nombre: "Lucía" })).toBe("{constructor} Lucía");
  });
});

describe("los textos iniciales", () => {
  const TODOS = [
    TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE,
    ...ESTADOS_CON_FRANJA.map((estado) => TEXTOS_INICIALES_DE_LA_FRANJA[estado]),
    TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR,
    ...TIPOS_DE_CORREO.flatMap((tipo) => [CORREOS_INICIALES[tipo].asunto, CORREOS_INICIALES[tipo].cuerpo]),
    ...TEXTOS_DE_LA_PAGINA_DEL_ARREPENTIMIENTO.map((texto) => TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO[texto]),
  ];

  it("hay un correo por cada tipo de la sección 18 y el de un pedido fuera de plazo (D88), trece para la clienta y dos para Axs", () => {
    expect(TIPOS_DE_CORREO).toHaveLength(15);
    expect(Object.keys(CORREOS_INICIALES).sort()).toEqual([...TIPOS_DE_CORREO].sort());
    expect(TIPOS_DE_CORREO.slice(-2)).toEqual(["transferenciaInformada", "resumenSemanal"]);
  });

  it("ninguno lleva raya larga ni dice «clienta»: «cliente» y voseo", () => {
    expect(TODOS).toHaveLength(1 + 4 + 30 + 3);
    for (const texto of TODOS) {
      expect(texto).not.toContain("—");
      expect(texto).not.toMatch(/clienta/i);
      expect(texto.trim()).toBe(texto);
      expect(texto).not.toBe("");
    }
  });

  it("solo usan las marcas que existen en su correo", () => {
    expect(primeraMarcaDesconocida(TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE)).toBeNull();
    for (const tipo of TIPOS_DE_CORREO) {
      for (const texto of [CORREOS_INICIALES[tipo].asunto, CORREOS_INICIALES[tipo].cuerpo]) {
        expect(primeraMarcaDesconocida(texto, marcasPermitidasDe(tipo)), texto).toBeNull();
      }
    }
  });

  it("caben en el largo que fija la sección 17", () => {
    const { sitioNoDisponible, franja, asunto, cuerpo } = LARGOS_DE_TEXTO;
    expect(TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE.length).toBeGreaterThanOrEqual(sitioNoDisponible.minimo);
    expect(TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE.length).toBeLessThanOrEqual(sitioNoDisponible.maximo);
    for (const estado of ESTADOS_CON_FRANJA) expect(TEXTOS_INICIALES_DE_LA_FRANJA[estado].length).toBeLessThanOrEqual(franja.maximo);
    expect(TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR.length).toBeLessThanOrEqual(franja.maximo);
    for (const tipo of TIPOS_DE_CORREO) {
      expect(CORREOS_INICIALES[tipo].asunto.length).toBeLessThanOrEqual(asunto.maximo);
      expect(CORREOS_INICIALES[tipo].cuerpo.length).toBeLessThanOrEqual(cuerpo.maximo);
    }
  });

  it("no llevan comillas simples: la migración los guarda como valor por defecto entre comillas simples", () => {
    for (const texto of TODOS) expect(texto).not.toContain("'");
  });

  it("el texto de la página neutra es el del diseño", () => {
    expect(TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE).toBe("Este sitio no está disponible por ahora.");
    expect(ESTADOS_CON_FRANJA).toEqual(["enGracia", "pausada", "vencida"]);
  });
});
