import { describe, expect, it } from "vitest";
import type { Sitio } from "@/payload-types";
import { Sitios } from "@/collections/Sitios";
import { BLOQUES } from "@/secciones/bloques";
import { CAMPOS_QUE_LLEGAN_EN_VIVO, MAXIMO_DE_SECCIONES_EN_VIVO, TOPE_DEL_CUERPO_EN_VIVO, aplicarLaOfertaDelMolde, datosParaLaVistaEnVivo, listasVaciasComoListas } from "@/secciones/vistaPrevia/enVivo";
import { conLaPaletaFueraDelMolde, conLaVarianteFueraDelMolde } from "../../soporte/moldeSinTipo";

/**
 * Los datos de la vista al costado (DP26, Foco 6): lo que manda el navegador se pone **sobre** lo guardado, campo por
 * campo, y nunca decide de quién es el sitio ni qué molde usa. Lo que no es un campo del sitio no entra.
 */

/** Lo guardado de un sitio, con lo mínimo que mira la función. */
function guardado(extra: Record<string, unknown> = {}): Sitio {
  return {
    id: 7,
    clienta: 3,
    molde: "sabrina",
    nombre: "Nombre guardado",
    paleta: "sabrinaRosa",
    estiloDeAnimacion: "suave",
    seo: { titulo: "Título guardado", descripcion: "Descripción guardada" },
    secciones: [{ blockType: "proposito", variante: "frase", visible: true, texto: "Texto guardado" }],
    updatedAt: "2026-12-17T10:00:00.000Z",
    createdAt: "2026-12-16T10:00:00.000Z",
    ...extra,
  } as unknown as Sitio;
}

describe("datosParaLaVistaEnVivo", () => {
  it("toma los campos enviados sobre lo guardado", () => {
    const datos = datosParaLaVistaEnVivo(guardado(), { nombre: "Nombre que se está escribiendo", estiloDeAnimacion: "sin-animacion" });

    expect(datos["nombre"]).toBe("Nombre que se está escribiendo");
    expect(datos["estiloDeAnimacion"]).toBe("sin-animacion");
    // Lo que no se envió queda como estaba.
    expect(datos["paleta"]).toBe("sabrinaRosa");
    expect(datos["seo"]).toEqual({ titulo: "Título guardado", descripcion: "Descripción guardada" });
  });

  it("un grupo enviado reemplaza al guardado entero, no se mezcla con él", () => {
    const datos = datosParaLaVistaEnVivo(guardado(), { seo: { titulo: "Título nuevo" } });

    expect(datos["seo"]).toEqual({ titulo: "Título nuevo" });
  });

  it("deja el id, el cliente y el molde de lo guardado aunque vengan otros", () => {
    const datos = datosParaLaVistaEnVivo(guardado(), { id: 99, clienta: 4, molde: "otroMolde", nombre: "Otro" });

    expect(datos["id"]).toBe(7);
    expect(datos["clienta"]).toBe(3);
    expect(datos["molde"]).toBe("sabrina");
    expect(datos["nombre"]).toBe("Otro");
  });

  // La segunda barrera, aislada de la lista: aunque la lista de campos que llegan dejara pasar la identidad, lo que se
  // reasigna al final la devuelve a lo guardado (tarea 21, una barrera, un test).
  it("aunque la lista dejara pasar el cliente, el cliente vuelve al guardado", () => {
    const datos = datosParaLaVistaEnVivo(guardado(), { clienta: 4 }, [...CAMPOS_QUE_LLEGAN_EN_VIVO, "clienta"]);

    expect(datos["clienta"]).toBe(3);
  });

  it("aunque la lista dejara pasar el molde, el molde vuelve al guardado", () => {
    const datos = datosParaLaVistaEnVivo(guardado(), { molde: "otroMolde" }, [...CAMPOS_QUE_LLEGAN_EN_VIVO, "molde"]);

    expect(datos["molde"]).toBe("sabrina");
  });

  it("ignora las claves que no son campos de sitios", () => {
    const datos = datosParaLaVistaEnVivo(guardado(), { _status: "published", updatedAt: "2030-01-01", __proto__: { admin: true }, constructor: "x", cualquierCosa: 1 });

    expect(datos["_status"]).toBeUndefined();
    expect(datos["updatedAt"]).toBe("2026-12-17T10:00:00.000Z");
    expect(datos["cualquierCosa"]).toBeUndefined();
    expect(Object.getPrototypeOf(datos)).toBe(Object.prototype);
    expect((datos as { admin?: unknown }).admin).toBeUndefined();
  });

  it("lo que no es un objeto no cambia nada", () => {
    for (const enviados of [null, undefined, "texto", 7, ["nombre"], true]) {
      expect(datosParaLaVistaEnVivo(guardado(), enviados)["nombre"]).toBe("Nombre guardado");
    }
  });

  it("un grupo o una lista con otra forma no pisa lo guardado", () => {
    const datos = datosParaLaVistaEnVivo(guardado(), { seo: null, secciones: "no es una lista", nombre: { a: 1 } });

    expect(datos["seo"]).toEqual({ titulo: "Título guardado", descripcion: "Descripción guardada" });
    expect(datos["secciones"]).toEqual(guardado().secciones);
    expect(datos["nombre"]).toBe("Nombre guardado");
  });

  it("de las secciones deja solo las que son objetos y no más de las que cabe un sitio", () => {
    const filas = [{ blockType: "faq" }, null, "texto", 3, ["x"], { blockType: "marcas" }];
    expect(datosParaLaVistaEnVivo(guardado(), { secciones: filas })["secciones"]).toEqual([{ blockType: "faq" }, { blockType: "marcas" }]);

    const muchas = Array.from({ length: MAXIMO_DE_SECCIONES_EN_VIVO + 25 }, () => ({ blockType: "faq" }));
    expect((datosParaLaVistaEnVivo(guardado(), { secciones: muchas })["secciones"] as unknown[]).length).toBe(MAXIMO_DE_SECCIONES_EN_VIVO);
  });

  it("no modifica lo guardado ni lo enviado", () => {
    const base = guardado();
    const enviados = { nombre: "Otro", secciones: [{ blockType: "faq" }] };
    const copiaDeBase = structuredClone(base);
    const copiaDeEnviados = structuredClone(enviados);

    datosParaLaVistaEnVivo(base, enviados);

    expect(base).toEqual(copiaDeBase);
    expect(enviados).toEqual(copiaDeEnviados);
  });

  it("los campos que se aceptan son los ajustes y las secciones, no la identidad del documento", () => {
    expect(CAMPOS_QUE_LLEGAN_EN_VIVO).toContain("secciones");
    expect(CAMPOS_QUE_LLEGAN_EN_VIVO).toContain("paleta");
    expect(CAMPOS_QUE_LLEGAN_EN_VIVO).toContain("bandera");
    for (const identidad of ["id", "clienta", "molde", "_status", "createdAt", "updatedAt"]) {
      expect(CAMPOS_QUE_LLEGAN_EN_VIVO).not.toContain(identidad);
    }
  });
});

describe("TOPE_DEL_CUERPO_EN_VIVO", () => {
  it("son 512 KB", () => {
    expect(TOPE_DEL_CUERPO_EN_VIVO).toBe(512 * 1024);
  });
});

describe("aplicarLaOfertaDelMolde", () => {
  const SECCIONES = [
    { blockType: "sabrinaHero", variante: "escenas", visible: true },
    { blockType: "faq", variante: "acordeon", visible: true },
    { blockType: "marcas", variante: "franja", visible: true },
  ];

  function enviado(cambio: Record<string, unknown>): Record<string, unknown> {
    return { ...guardado(), secciones: SECCIONES, ...cambio };
  }

  it("lo que el molde ofrece pasa tal cual y sin avisos (también la paleta alternativa y las preguntas abiertas)", () => {
    const datos = enviado({
      estiloDeAnimacion: "sin-animacion",
      paleta: "sabrinaAlternativa",
      secciones: [SECCIONES[0], { ...SECCIONES[1], variante: "abierta" }, SECCIONES[2]],
    });

    const { datos: resultado, avisos } = aplicarLaOfertaDelMolde(datos, guardado());

    expect(resultado).toBe(datos);
    expect(avisos).toEqual([]);
  });

  it("una paleta que el molde no lista vuelve a la guardada, con el mensaje de la regla 1", async () => {
    const { datos, avisos } = await conLaPaletaFueraDelMolde("sabrinaAlternativa", () => aplicarLaOfertaDelMolde(enviado({ paleta: "sabrinaAlternativa" }), guardado()));

    expect(datos["paleta"]).toBe("sabrinaRosa");
    expect(avisos).toEqual(["Esa paleta no está disponible para este sitio."]);
  });

  it("una variante que el molde no lista deja afuera esa sección y solo esa, y la nombra", async () => {
    const secciones = [SECCIONES[0], { ...SECCIONES[1], variante: "abierta" }, SECCIONES[2]];

    const { datos, avisos } = await conLaVarianteFueraDelMolde("faq", "abierta", () => aplicarLaOfertaDelMolde(enviado({ secciones }), guardado()));

    expect((datos["secciones"] as Array<{ blockType: string }>).map((seccion) => seccion.blockType)).toEqual(["sabrinaHero", "marcas"]);
    expect(avisos).toEqual(["Esa variante no está disponible para «Preguntas frecuentes»."]);
  });

  it("varias a la vez: se sacan todas y no se repite un mismo aviso", async () => {
    const secciones = [{ ...SECCIONES[1], variante: "abierta" }, SECCIONES[0], { ...SECCIONES[1], variante: "abierta" }];

    const { datos, avisos } = await conLaPaletaFueraDelMolde("sabrinaAlternativa", () =>
      conLaVarianteFueraDelMolde("faq", "abierta", () => aplicarLaOfertaDelMolde(enviado({ secciones, paleta: "sabrinaAlternativa" }), guardado())),
    );

    expect((datos["secciones"] as unknown[]).length).toBe(1);
    expect(avisos).toEqual(["Esa variante no está disponible para «Preguntas frecuentes».", "Esa paleta no está disponible para este sitio."]);
  });

  it("lo que todavía no se eligió (null) no es una oferta que falte", () => {
    const { avisos } = aplicarLaOfertaDelMolde(enviado({ paleta: null }), guardado());

    expect(avisos).toEqual([]);
  });
});

/**
 * El formulario del panel manda una lista vacía como el número `0` (la cantidad de filas) y no como `[]`: se vio en el editor de un
 * sitio de marca personal, donde `pie.enlaces` vacío hacía fallar el armado de todos los grupos de ajustes («Hay algo sin completar
 * en…» en cada uno). Las listas vuelven a ser listas antes de armar, según la configuración de la colección.
 */
describe("listasVaciasComoListas", () => {
  const campos = Sitios.fields;

  it("una lista de un grupo que llega como 0 pasa a ser una lista vacía, sin tocar el resto", () => {
    const datos = { nombre: "Ana", pie: { nombre: "Ana", descripcion: "D", nota: "N", enlaces: 0 } };

    const resultado = listasVaciasComoListas(datos, campos, BLOQUES);

    expect(resultado["pie"]).toEqual({ nombre: "Ana", descripcion: "D", nota: "N", enlaces: [] });
    expect(resultado["nombre"]).toBe("Ana");
    // No modifica lo que recibe.
    expect((datos.pie as { enlaces: unknown }).enlaces).toBe(0);
  });

  it("también dentro de una sección", () => {
    const resultado = listasVaciasComoListas({ secciones: [{ blockType: "faq", variante: "acordeon", visible: true, titulo: "T", items: 0 }] }, campos, BLOQUES);

    expect((resultado["secciones"] as Array<Record<string, unknown>>)[0]!["items"]).toEqual([]);
  });

  it("una lista con filas, y un campo que no es una lista, quedan como están", () => {
    const datos = { pie: { enlaces: [{ texto: "IG", url: "https://instagram.com/x", icono: "instagram-logo" }] }, estiloDeAnimacion: 0 };

    expect(listasVaciasComoListas(datos, campos, BLOQUES)).toEqual(datos);
  });
});
