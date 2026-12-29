import { describe, expect, it } from "vitest";
import { MOLDES, VARIANTES, armarMolde } from "@axs/cms-client";
import { conLosTiposEnElMolde } from "../../soporte/moldeSinTipo";
import { Sitios } from "@/collections/Sitios";
import { BLOQUES } from "@/secciones/bloques";
import { avisosDeVistaPrevia } from "@/secciones/vistaPrevia/avisos";
import { MENSAJE_DEL_ARCHIVO_AJENO } from "@/secciones/reglas/referencias";
import type { ContextoDePublicacion } from "@/secciones/reglas/contexto";
import { documentoDeSabrina, indiceDe, type DocumentoDeSabrina } from "../../soporte/documentoDeSabrina";

/**
 * Lo que la vista previa avisa arriba de la página (DP21): lo que impediría publicar el borrador. Son los mensajes
 * de las reglas de publicación y uno por cada campo obligatorio vacío, que Payload no valida en un borrador.
 */

const MOLDE = MOLDES.sabrina;

/** El documento de referencia con el cliente que le pone Payload al guardarlo. */
function documento(): DocumentoDeSabrina {
  return { ...documentoDeSabrina(), clienta: 1 };
}

/** Un sitio sin límite de lugares (el de Sabrina, que es a medida). */
const SIN_LIMITE: ContextoDePublicacion = { lugares: null, plantilla: null, generacion: null };

function avisosDe(datos: Record<string, unknown>, contexto: ContextoDePublicacion = SIN_LIMITE): string[] {
  return avisosDeVistaPrevia(datos, MOLDE, Sitios.fields, BLOQUES, contexto);
}

/** Los avisos con el molde de Sabrina ofreciendo además la galería (sus reglas no miran el molde). */
function conLaGaleria(datos: Record<string, unknown>): string[] {
  return avisosDe(datos);
}

describe("avisosDeVistaPrevia", () => {
  it("un sitio completo no trae avisos", () => {
    expect(avisosDe(documento())).toEqual([]);
  });

  it("trae los mensajes de las reglas de publicación", () => {
    const datos = documento();
    const testimonios = datos.secciones[indiceDe(datos, "testimonios")] ?? { blockType: "testimonios", visible: true };
    datos.secciones.push({
      ...testimonios,
      blockType: "testimonios",
      variante: "destacadoYLista",
      visible: true,
      titulo: "Ellas",
      testimonios: [
        { cita: "Una", nombre: "Ana", rol: "Café", destacado: true },
        { cita: "Dos", nombre: "Eva", rol: "Hotel", destacado: true },
      ],
    });

    expect(avisosDe(datos)).toContain("Solo un testimonio puede ir destacado.");
  });

  it("avisa los lugares con el mismo mensaje que el rechazo al publicar", () => {
    // Las 12 secciones de Sabrina están visibles; con 10 lugares, dos de más.
    expect(avisosDe(documento(), { ...SIN_LIMITE, lugares: 10 })).toEqual([
      "Tu plan incluye 10 lugares y el sitio muestra 12 secciones. Ocultá 2 para publicar.",
    ]);
    expect(avisosDe(documento(), { ...SIN_LIMITE, lugares: 12 })).toEqual([]);
  });

  it("una foto que falta en una sección visible de catálogo se avisa una sola vez, con el mensaje de la regla", () => {
    const datos = documento();
    const lugar = indiceDe(datos, "sobreMi");
    datos.secciones[lugar] = { ...datos.secciones[lugar], imagen: null };

    expect(avisosDe(datos)).toEqual(["Falta la foto en «Presentación»."]);
  });

  it("la foto que falta dentro de una lista (la galería) también se avisa una sola vez", () => {
    const datos = documento();
    datos.secciones.push({ blockType: "galeria", variante: "mosaico", visible: true, fotos: [{ imagen: 1 }, { imagen: null }, { imagen: 1 }] });

    expect(conLaGaleria(datos)).toEqual(["Falta la foto en «Galería»."]);
  });

  it("la foto que falta en una sección oculta no se avisa: publicar no la pide", () => {
    const datos = documento();
    const lugar = indiceDe(datos, "sobreMi");
    datos.secciones[lugar] = { ...datos.secciones[lugar], imagen: null, visible: false };
    datos.secciones.push({ blockType: "galeria", variante: "mosaico", visible: false, fotos: [{ imagen: 1 }, { imagen: null }, { imagen: 1 }] });

    expect(conLaGaleria(datos)).toEqual([]);
  });

  it("trae un aviso por cada campo obligatorio vacío, con la sección donde falta", () => {
    const datos = documento();
    const faq = datos.secciones[indiceDe(datos, "faq")]!;
    faq["titulo"] = "";
    (faq["items"] as Array<Record<string, unknown>>)[0]!["respuesta"] = null;

    expect(avisosDe(datos)).toEqual([
      "Falta completar «Título» en «Preguntas frecuentes».",
      "Falta completar «Respuesta» en «Preguntas frecuentes».",
    ]);
  });

  it("un campo que ni viaja cuenta como vacío", () => {
    const datos = documento();
    delete datos.secciones[indiceDe(datos, "proposito")]!["texto"];

    expect(avisosDe(datos)).toEqual(["Falta completar «Frase» en «Propósito»."]);
  });

  it("nombra los campos de los ajustes con el grupo donde están", () => {
    const datos = documento();
    (datos["seo"] as Record<string, unknown>)["titulo"] = "";
    datos["nombre"] = "";

    expect(avisosDe(datos)).toEqual(["Falta completar «Nombre del sitio».", "Falta completar «Título» en «Buscadores»."]);
  });

  it("una sección oculta con un campo obligatorio vacío también impide publicar: se avisa", () => {
    const datos = documento();
    const marcas = datos.secciones[indiceDe(datos, "marcas")]!;
    marcas["visible"] = false;
    marcas["copete"] = "";

    expect(avisosDe(datos)).toEqual(["Falta completar «Copete» en «Marcas»."]);
  });

  it("un campo opcional vacío no se avisa", () => {
    const datos = documento();
    (datos["seo"] as Record<string, unknown>)["descripcionAlCompartir"] = null;

    expect(avisosDe(datos)).toEqual([]);
  });

  it("un número en cero o una casilla sin tildar no están vacíos", () => {
    const datos = documento();
    datos.secciones[indiceDe(datos, "faq")]!["visible"] = false;

    expect(avisosDe(datos)).toEqual([]);
  });

  it("una lista obligatoria sin elementos se avisa", () => {
    const datos = documento();
    datos.secciones[indiceDe(datos, "sabrinaHero")]!["escenas"] = [];

    expect(avisosDe(datos)).toContain("Falta completar «Escenas» en «Portada».");
  });

  it("la dirección de una acción solo se pide si la acción es un enlace", () => {
    const datos = documento();
    const cabecera = datos["cabecera"] as { boton: { accion: Record<string, unknown> } };
    // Una acción de WhatsApp sin dirección está completa: el panel no le muestra ese campo.
    cabecera.boton.accion = { tipo: "whatsapp", mensaje: "Hola", url: null, destino: null };
    expect(avisosDe(datos)).toEqual([]);

    cabecera.boton.accion = { tipo: "enlace", url: null };
    expect(avisosDe(datos)).toEqual(["Falta completar «Dirección» en «Cabecera»."]);
  });

  it("un obligatorio de un grupo que el panel no muestra no se avisa; si se muestra, sí", async () => {
    // Los textos de los precios se ven y se piden solo si el molde ofrece una sección con precio (D40, D32 del molde de perfumerías): Sabrina no las ofrece.
    const datos = { ...documento(), textosDePrecios: { desde: "", aConsultar: "", promocionHasta: "" } };
    expect(avisosDe(datos)).toEqual([]);

    const conPropuestas = await conLosTiposEnElMolde("sabrina", { propuestas: ["destacadaYLista"] }, () =>
      avisosDeVistaPrevia(datos, MOLDES.sabrina, Sitios.fields, BLOQUES, SIN_LIMITE),
    );
    expect(conPropuestas).toEqual([
      "Falta completar «Desde» en «Textos de los precios».",
      "Falta completar «A consultar» en «Textos de los precios».",
      "Falta completar «Fecha de la promoción» en «Textos de los precios».",
    ]);
  });

  it("un enlace de la variante con foto no pide el ícono (el panel no lo muestra); en una lista, sí", () => {
    const enlaceSinIcono = { texto: "WhatsApp", accion: { tipo: "whatsapp", mensaje: null }, destacado: false };
    const conVariante = (variante: string) => {
      const datos = documento();
      datos.secciones.push({ blockType: "enlaces", variante, visible: true, titulo: "Escribinos.", imagen: 1, enlaces: [enlaceSinIcono] });
      return avisosDe(datos).filter((aviso) => aviso.includes("Ícono"));
    };

    expect(conVariante("conFoto")).toEqual([]);
    expect(conVariante("lista")).toEqual(["Falta completar «Ícono» en «Enlaces»."]);
  });

  it("no repite el mismo aviso", () => {
    const datos = documento();
    const faq = datos.secciones[indiceDe(datos, "faq")]!;
    faq["items"] = [
      { pregunta: "", respuesta: "Una" },
      { pregunta: "", respuesta: "Otra" },
    ];

    expect(avisosDe(datos).filter((aviso) => aviso === "Falta completar «Pregunta» en «Preguntas frecuentes».")).toHaveLength(1);
  });
});

describe("los avisos del local del molde de perfumes", () => {
  const delMolde = armarMolde({ ...MOLDES.perfumes, tipos: { ...MOLDES.perfumes.tipos, local: VARIANTES.local } });

  function local(variante: string, visible = true): Record<string, unknown> {
    return {
      blockType: "local",
      variante,
      visible,
      titulo: "Dónde estamos",
      direccion: "Centro de Formosa",
      horarios: [{ dias: "Lunes a viernes", horas: "9 a 21" }],
      boton: { texto: "Cómo llegar", accion: { tipo: "enlace", url: "https://example.com/mapa" } },
    };
  }

  function avisosDelLocal(variante: string, visible = true): string[] {
    const datos = { ...documento(), molde: "perfumes", paleta: "azahar" };
    datos.secciones = [local(variante, visible)];
    return avisosDeVistaPrevia(datos, delMolde, Sitios.fields, BLOQUES, SIN_LIMITE).filter((aviso) => aviso.includes("«Local»") || aviso.includes("Foto"));
  }

  it("en fotoYDatos sin foto, el aviso de la foto va una sola vez y no se suma el del campo obligatorio", () => {
    expect(avisosDelLocal("fotoYDatos")).toEqual(["Falta la foto en «Local»."]);
  });

  it("oculto, o en datos, no avisa nada de la foto", () => {
    expect(avisosDelLocal("fotoYDatos", false)).toEqual([]);
    expect(avisosDelLocal("datos")).toEqual([]);
  });
});

describe("una foto ilustrativa en una sección (vista al costado)", () => {
  it("la vista al costado lo avisa antes de publicar, con el mismo texto que el rechazo", () => {
    const datos = documento();
    const lugar = indiceDe(datos, "sobreMi");
    datos.secciones[lugar] = { ...datos.secciones[lugar], imagen: 99 };

    expect(avisosDe(datos, { ...SIN_LIMITE, fotosIlustrativas: new Set([99]) })).toEqual([
      "«Presentación» usa una foto ilustrativa. Las ilustrativas van solo como foto de un producto.",
    ]);
  });

  it("un sitio sin fotos marcadas no trae el aviso", () => {
    expect(avisosDe(documento(), { ...SIN_LIMITE, fotosIlustrativas: new Set() })).toEqual([]);
  });
});

describe("un archivo que no es del cliente del sitio (vista al costado, pendiente de la tarea 5)", () => {
  /** La vista al costado deja en `null` el archivo que no es del cliente y le pasa a los avisos la ruta de cada uno. */
  function conAjenos(datos: Record<string, unknown>, ajenos: string[]): string[] {
    return avisosDeVistaPrevia(datos, MOLDE, Sitios.fields, BLOQUES, SIN_LIMITE, ajenos);
  }

  it("avisa lo mismo que diría el rechazo al publicar, no «Falta la foto»", () => {
    const datos = documento();
    const lugar = indiceDe(datos, "sobreMi");
    datos.secciones[lugar] = { ...datos.secciones[lugar], imagen: null };

    const avisos = conAjenos(datos, [`secciones.${lugar}.imagen`]);

    expect(MENSAJE_DEL_ARCHIVO_AJENO).toBe("Ese archivo no es del cliente de este sitio.");
    expect(avisos).toEqual([`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Presentación».`]);
    expect(avisos.join(" ")).not.toContain("Falta");
  });

  it("también en una foto dentro de una lista (la galería), una sola vez por foto", () => {
    const datos = documento();
    const lugar = datos.secciones.length;
    datos.secciones.push({ blockType: "galeria", variante: "mosaico", visible: true, fotos: [{ imagen: 1 }, { imagen: null }, { imagen: null }] });

    expect(conAjenos(datos, [`secciones.${lugar}.fotos.1.imagen`])).toEqual([
      // La otra foto vacía no es ajena: esa sí falta.
      "Falta la foto en «Galería».",
      `${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Galería».`,
    ]);
  });

  it("en una sección oculta se avisa igual: publicar rechaza el archivo ajeno se vea la sección o no", () => {
    const datos = documento();
    const lugar = indiceDe(datos, "sobreMi");
    datos.secciones[lugar] = { ...datos.secciones[lugar], imagen: null, visible: false };

    expect(conAjenos(datos, [`secciones.${lugar}.imagen`])).toEqual([`${MENSAJE_DEL_ARCHIVO_AJENO} Está en «Presentación».`]);
  });

  it("sin archivos ajenos todo sigue igual: la foto vacía es «Falta la foto»", () => {
    const datos = documento();
    const lugar = indiceDe(datos, "sobreMi");
    datos.secciones[lugar] = { ...datos.secciones[lugar], imagen: null };

    expect(conAjenos(datos, [])).toEqual(["Falta la foto en «Presentación»."]);
    expect(avisosDe(datos)).toEqual(["Falta la foto en «Presentación»."]);
  });

  it("uno que no es de una sección ni de un grupo con nombre se avisa sin lugar", () => {
    expect(conAjenos(documento(), ["imagenSuelta"])).toEqual([MENSAJE_DEL_ARCHIVO_AJENO]);
  });
});

describe("los textos del número de botella no se piden (D29)", () => {
  const delMolde = armarMolde({ ...MOLDES.perfumes, tipos: { ...MOLDES.perfumes.tipos, catalogo: VARIANTES.catalogo } });

  function avisosDelCatalogo(variante: string, textos: Record<string, string>): string[] {
    const datos = { ...documento(), molde: "perfumes", paleta: "azahar" };
    datos.secciones = [{ blockType: "catalogo", variante, visible: true, titulo: "Los perfumes", textos }];
    return avisosDeVistaPrevia(datos, delMolde, Sitios.fields, BLOQUES, SIN_LIMITE).filter((aviso) => aviso.includes("«Catálogo»") || aviso.includes("«Los perfumes»"));
  }

  const DEL_NUMERO = ["Texto de la botella", "Rótulo de la botella en uso", "Ayuda del número de botella"];

  it("vacíos, ni en la vitrina ni en las demás variantes se avisan; uno que sí se muestra, en la vitrina, sí", () => {
    const vacios = { botella: "", botellaEnUso: "", botellaAyuda: "", etiquetaLeyenda: "", verLaFicha: "" };
    for (const variante of ["vitrina", "grilla", "lista"]) {
      const avisos = avisosDelCatalogo(variante, vacios).join("\n");
      for (const etiqueta of DEL_NUMERO) expect(avisos, `${variante}: ${etiqueta}`).not.toContain(etiqueta);
    }
    expect(avisosDelCatalogo("vitrina", vacios).join("\n")).toContain("Botón de la ficha");
  });
});
