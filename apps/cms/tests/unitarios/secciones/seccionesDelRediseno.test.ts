import type { Condition, Field } from "payload";
import { describe, expect, it } from "vitest";
import { SeccionDeCatalogoSchema, SeccionDeEnlacesSchema, SeccionDePasarelaDeProductosSchema, TEXTOS_DE_PARTIDA_DE_LA_PASARELA, TEXTOS_DE_PARTIDA_DEL_CATALOGO } from "@axs/cms-client";
import type { Catalogo, DecantsQueEs, Enlaces, PasarelaDeProductos } from "@/payload-types";
import { aContratoCatalogo } from "@/secciones/bloques/catalogo";
import { aContratoDecantsQueEs } from "@/secciones/bloques/decants/queEs";
import { BLOQUE_ENLACES, aContratoEnlaces } from "@/secciones/bloques/enlaces";
import { aContratoPasarelaDeProductos } from "@/secciones/bloques/lujo/pasarelaDeProductos";
import type { ContextoDeArmado } from "@/secciones/contrato/comunes";

/**
 * El armado de lo que suma el rediseño (tarea 4), sin la base: la ayuda del catálogo, los textos de la vitrina y de los giros, la
 * bajada de la pasarela, las medidas de «Qué es» y la foto de los enlaces. Los datos guardados que no pasan por las reglas (un
 * borrador, o lo que escribió el sistema) llegan al contrato sin romperlo.
 */

const ID_DE_LA_CLIENTA = 4242;
const CONTEXTO: ContextoDeArmado = { ahora: new Date("2026-12-28T12:00:00Z"), vistaPrevia: false, clientaId: ID_DE_LA_CLIENTA, productos: [] };
const FOTO = { id: 9, url: "/api/medios/file/foto.png", textoAlternativo: "Una foto", clienta: ID_DE_LA_CLIENTA };

const TEXTOS_DE_SIEMPRE = { todos: "Todos", verMas: "Ver más", sinResultados: "Nada", consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" };

function catalogo(cambio: Partial<Catalogo> = {}): Catalogo {
  return {
    id: "c1",
    blockType: "catalogo",
    variante: "vitrina",
    visible: true,
    titulo: "Los perfumes",
    accion: { tipo: "whatsapp", mensaje: null },
    mensajeDeConsulta: "Hola",
    textos: { ...TEXTOS_DE_SIEMPRE, ...TEXTOS_DE_PARTIDA_DEL_CATALOGO },
    ...cambio,
  } as Catalogo;
}

function pasarela(cambio: Partial<PasarelaDeProductos> = {}): PasarelaDeProductos {
  return {
    id: "p1",
    blockType: "pasarelaDeProductos",
    variante: "giros",
    visible: true,
    diapositivas: [],
    accion: { tipo: "whatsapp", mensaje: null },
    mensajeDeConsulta: "Hola",
    textos: { consultar: "Consultar", anterior: "Anterior", siguiente: "Siguiente", ...TEXTOS_DE_PARTIDA_DE_LA_PASARELA },
    ...cambio,
  } as PasarelaDeProductos;
}

describe("la ayuda del catálogo", () => {
  const COMPLETA = { titulo: "¿No sabés por cuál empezar?", texto: "Contanos para cuándo lo querés.", boton: "Escribinos" };

  it("llega con la vitrina y sus tres partes", () => {
    expect(aContratoCatalogo(catalogo({ ayuda: COMPLETA }), CONTEXTO).ayuda).toEqual(COMPLETA);
  });

  it("llega nula si falta una de sus tres partes, o si alguna es solo espacios", () => {
    for (const ayuda of [{}, { titulo: COMPLETA.titulo }, { ...COMPLETA, boton: "   " }, { ...COMPLETA, texto: null }, null, undefined]) {
      expect(aContratoCatalogo(catalogo({ ayuda: ayuda as Catalogo["ayuda"] }), CONTEXTO).ayuda, JSON.stringify(ayuda)).toBeNull();
    }
  });

  it("llega nula con cualquier otra variante, aunque esté guardada completa: el panel no la muestra", () => {
    for (const variante of ["grilla", "lista"] as const) expect(aContratoCatalogo(catalogo({ variante, ayuda: COMPLETA }), CONTEXTO).ayuda, variante).toBeNull();
  });
});

describe("los textos de la vitrina", () => {
  it("un catálogo que nunca los tuvo se arma con los de partida, y la fuente y la leyenda, vacías", () => {
    const sinLosNuevos = catalogo({ textos: { ...TEXTOS_DE_SIEMPRE, paraCuando: "Para cuándo", botella: "Botella {numero}", prueba: "Prueba" } as Catalogo["textos"] });

    const armado = aContratoCatalogo(sinLosNuevos, CONTEXTO);

    expect(SeccionDeCatalogoSchema.safeParse(armado).success).toBe(true);
    expect(armado.textos).toMatchObject({ verLaFicha: "Ver la ficha", piramide: "Pirámide olfativa", botellaAyuda: TEXTOS_DE_PARTIDA_DEL_CATALOGO.botellaAyuda, fuenteDeLaPiramide: "", etiquetaLeyenda: "" });
  });

  it("el texto de la botella, que ya no se muestra, llega con el de partida si la API lo guarda nulo: el contrato no se rompe (D29)", () => {
    for (const botella of [null, undefined]) {
      const armado = aContratoCatalogo(catalogo({ textos: { ...catalogo().textos, botella } as Catalogo["textos"] }), CONTEXTO);

      expect(SeccionDeCatalogoSchema.safeParse(armado).success, String(botella)).toBe(true);
      expect(armado.textos.botella).toBe(TEXTOS_DE_PARTIDA_DEL_CATALOGO.botella);
    }
  });

  it("los que escribió el cliente llegan tal cual, también la fuente y la leyenda vacías", () => {
    const armado = aContratoCatalogo(catalogo({ textos: { ...catalogo().textos, piramide: "La pirámide", fuenteDeLaPiramide: "", etiquetaLeyenda: null } as Catalogo["textos"] }), CONTEXTO);

    expect(armado.textos).toMatchObject({ piramide: "La pirámide", fuenteDeLaPiramide: "", etiquetaLeyenda: "" });
  });
});

describe("la pasarela de giros", () => {
  it("llega la bajada con los giros, y nula si está vacía o es de solo espacios", () => {
    expect(aContratoPasarelaDeProductos(pasarela({ bajada: "Cinco del catálogo." }), CONTEXTO).bajada).toBe("Cinco del catálogo.");
    for (const bajada of ["", "   ", null, undefined]) expect(aContratoPasarelaDeProductos(pasarela({ bajada }), CONTEXTO).bajada, String(bajada)).toBeNull();
  });

  it("con escenario la bajada llega nula aunque esté guardada: el panel no la muestra", () => {
    expect(aContratoPasarelaDeProductos(pasarela({ variante: "escenario", bajada: "No se ve." }), CONTEXTO).bajada).toBeNull();
  });

  it("los cinco textos llegan, y una pasarela que nunca los tuvo se arma con los de partida", () => {
    const sinLosNuevos = pasarela({ textos: { consultar: "Consultar", anterior: "Anterior", siguiente: "Siguiente" } as PasarelaDeProductos["textos"] });

    const armada = aContratoPasarelaDeProductos(sinLosNuevos, CONTEXTO);

    expect(SeccionDePasarelaDeProductosSchema.safeParse(armada).success).toBe(true);
    expect(armada.textos).toEqual({ consultar: "Consultar", anterior: "Anterior", siguiente: "Siguiente", ...TEXTOS_DE_PARTIDA_DE_LA_PASARELA });
    expect(aContratoPasarelaDeProductos(pasarela({ textos: { ...pasarela().textos, pausar: "Detener", indice: "Los perfumes" } as PasarelaDeProductos["textos"] }), CONTEXTO).textos).toMatchObject({ pausar: "Detener", indice: "Los perfumes" });
  });
});

describe("las medidas de «Qué es»", () => {
  function queEs(cambio: Partial<DecantsQueEs> = {}): DecantsQueEs {
    return { id: "q1", blockType: "decantsQueEs", variante: "definicion", visible: true, titulo: "Qué es", explicacion: "Un poco de perfume.", ...cambio } as DecantsQueEs;
  }

  it("llegan en su orden, sin los ids de fila, y sin ninguna llegan vacías", () => {
    const medidas = [{ id: "a", cifra: "5 ml", rotulo: "Decant" }, { id: "b", cifra: "10 ml", rotulo: "Decant" }];
    expect(aContratoDecantsQueEs(queEs({ medidas }), CONTEXTO).medidas).toEqual([{ cifra: "5 ml", rotulo: "Decant" }, { cifra: "10 ml", rotulo: "Decant" }]);
    expect(aContratoDecantsQueEs(queEs(), CONTEXTO).medidas).toEqual([]);
  });

  it("llegan hasta tres: una cuarta guardada saltando las reglas no rompe el contrato", () => {
    const medidas = [1, 2, 3, 4].map((n) => ({ id: String(n), cifra: `${n} ml`, rotulo: "Decant" }));
    expect(aContratoDecantsQueEs(queEs({ medidas }), CONTEXTO).medidas.map((medida) => medida.cifra)).toEqual(["1 ml", "2 ml", "3 ml"]);
  });
});

describe("la foto de los enlaces", () => {
  function enlaces(cambio: Partial<Enlaces> = {}): Enlaces {
    return { id: "e1", blockType: "enlaces", variante: "conFoto", visible: true, enlaces: [], ...cambio } as Enlaces;
  }

  it("llega solo con la variante conFoto: con lista o columnas, nula aunque haya una guardada", () => {
    expect(aContratoEnlaces(enlaces({ imagen: FOTO as never }), CONTEXTO).imagen).toMatchObject({ textoAlternativo: "Una foto" });
    for (const variante of ["lista", "columnas"] as const) expect(aContratoEnlaces(enlaces({ variante, imagen: FOTO as never }), CONTEXTO).imagen, variante).toBeNull();
  });

  it("en la vista previa, una conFoto sin foto llega nula (la silueta)", () => {
    expect(aContratoEnlaces(enlaces(), { ...CONTEXTO, vistaPrevia: true }).imagen).toBeNull();
  });
});

describe("los enlaces con foto no piden lo que no dibujan (tarea 15)", () => {
  /** Los campos de cada enlace de la lista (`destacado` e `icono`), con la condición que les puso la variante del bloque. */
  const campoDeLaLista = (nombre: string): Field => {
    const lista = BLOQUE_ENLACES.fields.find((campo): campo is Field & { fields: Field[] } => "name" in campo && campo.name === "enlaces");
    const campo = lista?.fields.find((candidato) => "name" in candidato && candidato.name === nombre);
    if (!campo) throw new Error(`No hay un campo ${nombre} en la lista de enlaces`);
    return campo;
  };
  /** La condición como la evalúa Payload dentro de una lista de un bloque: la fila de hermanos y el bloque en `blockData`. */
  const seVe = (nombre: string, variante: string | undefined): boolean => {
    const condicion = (campoDeLaLista(nombre) as { admin?: { condition?: Condition } }).admin?.condition;
    if (condicion === undefined) return true;
    return Boolean(condicion({}, { texto: "WhatsApp" }, { blockData: { variante }, operation: "update", path: [], user: undefined } as never));
  };

  it("con la variante conFoto el panel no muestra «Destacado» ni «Ícono» de cada enlace; con las demás sí", () => {
    for (const nombre of ["destacado", "icono"]) {
      expect(seVe(nombre, "conFoto"), `${nombre} en conFoto`).toBe(false);
      expect(seVe(nombre, "lista"), `${nombre} en lista`).toBe(true);
      expect(seVe(nombre, "columnas"), `${nombre} en columnas`).toBe(true);
    }
  });

  it("el texto y la acción de cada enlace se ven siempre", () => {
    for (const nombre of ["texto", "accion"]) expect(seVe(nombre, "conFoto"), nombre).toBe(true);
  });

  it("un enlace de conFoto guardado sin ícono (el panel no lo pidió) llega al contrato igual, y no rompe su esquema", () => {
    const enlace = { id: "x", texto: "WhatsApp", accion: { tipo: "whatsapp", mensaje: null } } as unknown as NonNullable<Enlaces["enlaces"]>[number];
    const seccion = aContratoEnlaces({ id: "e1", blockType: "enlaces", variante: "conFoto", visible: true, enlaces: [enlace] } as Enlaces, CONTEXTO);

    expect(SeccionDeEnlacesSchema.safeParse(seccion).success).toBe(true);
    expect(seccion.enlaces[0]).toMatchObject({ texto: "WhatsApp", destacado: false });
  });

  it("el ícono que el cliente eligió en una lista llega tal cual", () => {
    const enlace = { id: "x", texto: "Tienda", icono: "briefcase", accion: { tipo: "whatsapp", mensaje: null }, destacado: true } as unknown as NonNullable<Enlaces["enlaces"]>[number];
    const seccion = aContratoEnlaces({ id: "e1", blockType: "enlaces", variante: "lista", visible: true, enlaces: [enlace] } as Enlaces, CONTEXTO);

    expect(seccion.enlaces[0]).toMatchObject({ icono: "briefcase", destacado: true });
  });
});
