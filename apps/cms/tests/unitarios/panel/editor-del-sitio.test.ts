import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Field } from "payload";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Sitios } from "@/collections/Sitios";
import { VistaDeLaFila } from "@/panel/campos/VistaDeLaFila";
import {
  ETIQUETAS_DE_LAS_PARTES,
  PARTES_DEL_EDITOR,
  atajosDelSitio,
  avisaQueEsperaPublicar,
  estadoDelSitio,
  hayQueAvisarDelEspacio,
  iconoDeLaFila,
  ofreceVolverALoPublicado,
  parteDeLaConsulta,
  preferenciasConLaParte,
  primeraFotoEn,
  rutaDeLaParte,
  textoDeLaFila,
} from "@/panel/editorDelSitio";
import { BLOQUES } from "@/secciones/bloques";
import { MOLDES, TIPOS_DE_LUJO, TIPOS_DE_SECCION } from "@axs/cms-client";

/**
 * El editor del sitio en pestañas (DP28) y sus atajos. Lee la configuración de `Sitios` tal como está en el código
 * (sin sanear: no inicia Payload). Las pestañas son un `tabs` sin nombre: no cambian la forma del dato, solo cómo se
 * agrupan los campos en el panel.
 */

type CampoDePestanas = Extract<Field, { type: "tabs" }>;

const pestanas = (): CampoDePestanas => {
  const encontradas = Sitios.fields.filter((campo): campo is CampoDePestanas => campo.type === "tabs");
  expect(encontradas).toHaveLength(1);
  return encontradas[0]!;
};

const nombresDe = (campos: Field[]): string[] => campos.flatMap((campo) => ("name" in campo && campo.name ? [campo.name] : []));

/** El texto de una etiqueta de Payload, que puede ser un texto o una función. */
const etiquetaDe = (pestana: CampoDePestanas["tabs"][number]): unknown => pestana.label;

describe("las pestañas del editor", () => {
  it("las pestañas son las de DP28, en ese orden, con esos campos", () => {
    const { tabs } = pestanas();

    expect(tabs.map(etiquetaDe)).toEqual(["Secciones", "Contacto y enlaces", "Colores y movimiento", "Bandera", "Buscadores"]);
    expect(tabs.map((pestana) => nombresDe(pestana.fields))).toEqual([
      ["secciones", "textosDePrecios", "textosDeFotos"],
      ["datosDeContacto", "cabecera", "pie", "botonFlotante"],
      ["paleta", "estiloDeAnimacion"],
      ["bandera"],
      ["seo"],
    ]);
    // Sin nombre: el dato sigue teniendo la misma forma.
    expect(tabs.every((pestana) => !("name" in pestana) || pestana.name === undefined)).toBe(true);
  });

  it("ningún campo de nivel superior quedó afuera de una pestaña salvo clienta, molde, nombre y generacion", () => {
    const afuera = Sitios.fields.filter((campo) => campo.type !== "tabs" && campo.type !== "ui");

    // `generacion` va al final, después de las pestañas, así el índice de las pestañas no cambia (DP9).
    expect(nombresDe(afuera)).toEqual(["clienta", "molde", "nombre", "generacion"]);
    expect(Sitios.fields.at(-1)).toMatchObject({ name: "generacion", type: "group", admin: { hidden: true } });
  });

  it("las etiquetas de las partes son las de las pestañas", () => {
    expect(PARTES_DEL_EDITOR.map((parte) => ETIQUETAS_DE_LAS_PARTES[parte])).toEqual(pestanas().tabs.map(etiquetaDe));
  });

  it("el sitio al costado se abre solo la primera vez", () => {
    expect(Sitios.admin?.livePreview?.openByDefault).toBe(true);
  });

  it("el campo que abre una parte conoce el lugar de las pestañas en el formulario", () => {
    const abrir = Sitios.fields.find((campo) => campo.type === "ui" && campo.name === "arribaDeLasPestanas");
    const componente = abrir?.admin?.components?.Field;
    const indice = Sitios.fields.findIndex((campo) => campo.type === "tabs");

    expect(typeof componente === "object" && componente !== null && "clientProps" in componente ? componente.clientProps : undefined).toEqual({
      rutaDeLasPestanas: `_index-${indice}`,
    });
  });
});

describe("la fila de cada sección", () => {
  it("la fila dice la etiqueta de su tipo", () => {
    expect(textoDeLaFila({ blockType: "faq", visible: true })).toBe("Preguntas frecuentes");
    expect(textoDeLaFila({ blockType: "sabrinaHero" })).toBe("Portada");
  });

  it("una sección oculta lo dice", () => {
    expect(textoDeLaFila({ blockType: "faq", visible: false })).toBe("Preguntas frecuentes (oculta)");
  });

  it("un tipo que el catálogo no conoce se nombra con su clave", () => {
    expect(textoDeLaFila({ blockType: "otraCosa", visible: true })).toBe("otraCosa");
  });

  it("cada bloque usa la fila de sección como etiqueta", () => {
    expect(BLOQUES.map((bloque) => bloque.admin?.components?.Label)).toEqual(BLOQUES.map(() => "/src/panel/campos/FilaDeSeccion#FilaDeSeccion"));
  });

  it("la fila muestra la primera foto de la sección, con el nombre como lo que se lee", () => {
    const marcado = renderToStaticMarkup(
      createElement(VistaDeLaFila, { texto: "Portada", icono: "image-square", foto: { url: "/api/medios/file/a.jpg", texto: "Sabrina" }, oculta: false }),
    );

    expect(marcado).toContain('src="/api/medios/file/a.jpg"');
    // La foto es decoración: el nombre ya dice qué sección es.
    expect(marcado).toContain('alt=""');
    expect(marcado).toContain(">Portada</span>");
    expect(marcado).not.toContain("ph-image-square");
  });

  it("sin foto, la fila muestra el ícono de su tipo, escondido a los lectores de pantalla", () => {
    const marcado = renderToStaticMarkup(createElement(VistaDeLaFila, { texto: "Preguntas frecuentes (oculta)", icono: iconoDeLaFila("faq"), foto: null, oculta: true }));

    expect(marcado).toContain('aria-hidden="true"');
    expect(marcado).toContain("ph ph-question");
    expect(marcado).toContain("axs-fila-de-seccion--oculta");
    expect(marcado).not.toContain("<img");
  });

  it("la primera foto de una sección es la primera `imagen` que tiene, aunque esté en una lista", () => {
    expect(primeraFotoEn({ blockType: "sabrinaHero", escenas: [{ titulo: "a" }, { imagen: 9 }, { imagen: 4 }] })).toBe(9);
    expect(primeraFotoEn({ blockType: "sobreMi", imagen: { id: 3, url: "/x" } })).toBe(3);
    expect(primeraFotoEn({ blockType: "faq", items: [{ pregunta: "a" }] })).toBeNull();
    expect(primeraFotoEn(undefined)).toBeNull();
  });

  it("la portada de una pieza de contenidos da la miniatura de la fila", () => {
    // Las fotos de una sección se llaman `imagen` salvo la de una pieza de contenidos, que es su `portada`: sin esto la fila del editor
    // y la tarjeta del resumen mostrarían el ícono aunque todas las piezas tengan foto.
    const piezas = [{ titulo: "a", red: "tiktok" }, { titulo: "b", portada: 12 }, { titulo: "c", portada: 7 }];
    expect(primeraFotoEn({ blockType: "contenidos", titulo: "Lo último", piezas })).toBe(12);
    expect(primeraFotoEn({ blockType: "contenidos", piezas: [{ portada: { id: 5, url: "/x" } }] })).toBe(5);
    expect(primeraFotoEn({ blockType: "contenidos", piezas: [{ titulo: "a" }] })).toBeNull();
    // El tipo `portada` (la sección) no es una foto: es un texto, y una sección sin foto sigue sin tenerla.
    expect(primeraFotoEn({ blockType: "portada", titulo: "Hola", imagen: null })).toBeNull();
    expect(primeraFotoEn({ blockType: "portada", imagen: 3 })).toBe(3);
  });
});

describe("los íconos de las secciones de productos", () => {
  const NUEVAS = ["catalogo", "destacados", "promociones", "local"] as const;

  it("cada una tiene el suyo, existe en @phosphor-icons/web y ninguno repite el de otra sección del molde de perfumes", () => {
    const hoja = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../node_modules/@phosphor-icons/web/src/regular/style.css"), "utf8");
    // Las que el molde de perfumes ofrece hoy y las cuatro que va a sumar (D48 del molde de perfumerías).
    const delMolde = TIPOS_DE_SECCION.filter((tipo) => ["portada", "sobreMi", "galeria", "testimonios", "comoTrabajo", "marcas", "proposito", "faq", "enlaces", "contacto", ...NUEVAS].includes(tipo));

    expect(NUEVAS.map((tipo) => iconoDeLaFila(tipo))).toEqual(["squares-four", "medal", "seal-percent", "map-pin"]);
    for (const tipo of NUEVAS) expect(hoja.includes(`.ph.ph-${iconoDeLaFila(tipo)}:before`), tipo).toBe(true);
    const iconos = delMolde.map((tipo) => iconoDeLaFila(tipo));
    expect(new Set(iconos).size).toBe(iconos.length);
  });
});

describe("los íconos de las secciones de lujo", () => {
  it("la pasarela y el producto estrella tienen el suyo, existe en @phosphor-icons/web y ninguno repite otro del molde de decants", () => {
    const hoja = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../node_modules/@phosphor-icons/web/src/regular/style.css"), "utf8");

    expect([iconoDeLaFila("pasarelaDeProductos"), iconoDeLaFila("productoEstrella")]).toEqual(["film-strip", "star-four"]);
    for (const tipo of TIPOS_DE_LUJO) expect(hoja.includes(`.ph.ph-${iconoDeLaFila(tipo)}:before`), tipo).toBe(true);
    const iconos = Object.keys(MOLDES.decants.tipos).map((tipo) => iconoDeLaFila(tipo));
    expect(new Set(iconos).size).toBe(iconos.length);
  });
});

describe("los íconos de las secciones de Axs", () => {
  const DE_AXS = ["axsPortada", "axsPanel", "axsAMedida", "axsLujo", "axsCierre", "axsRubros", "axsPlanes", "axsLegales"] as const;

  it("cada una tiene el suyo, existe en @phosphor-icons/web y ninguno repite el de otra sección del molde axs", () => {
    const hoja = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../node_modules/@phosphor-icons/web/src/regular/style.css"), "utf8");

    expect(DE_AXS.map((tipo) => iconoDeLaFila(tipo))).toEqual([
      "browsers", "desktop", "pencil-ruler", "film-reel", "megaphone-simple", "swatches", "receipt", "scales",
    ]);
    for (const tipo of DE_AXS) expect(hoja.includes(`.ph.ph-${iconoDeLaFila(tipo)}:before`), tipo).toBe(true);
    const iconos = Object.keys(MOLDES.axs.tipos).map((tipo) => iconoDeLaFila(tipo));
    expect(new Set(iconos).size).toBe(iconos.length);
  });
});

describe("los atajos", () => {
  const EDITOR = "/admin/collections/sitios/7";
  const BIBLIOTECA = "/admin/fotos-y-videos";

  it("los atajos llevan a su parte", () => {
    expect(atajosDelSitio(EDITOR, BIBLIOTECA, true)).toEqual([
      {
        etiqueta: "Cambiar la portada",
        descripcion: "Las fotos y las frases con que empieza el sitio",
        icono: "image-square",
        ruta: "/admin/collections/sitios/7?parte=secciones",
      },
      {
        etiqueta: "Ordenar las secciones",
        descripcion: "Cuál va primero y cuáles se muestran",
        icono: "arrows-down-up",
        ruta: "/admin/collections/sitios/7?parte=secciones",
      },
      {
        etiqueta: "Actualizar WhatsApp y enlaces",
        descripcion: "El número para escribir y los enlaces a las redes",
        icono: "whatsapp-logo",
        ruta: "/admin/collections/sitios/7?parte=contacto",
      },
      {
        etiqueta: "Cambiar los colores",
        descripcion: "Paletas pensadas para este diseño",
        icono: "palette",
        ruta: "/admin/collections/sitios/7?parte=colores",
      },
      {
        etiqueta: "Subir fotos",
        descripcion: "Quedan en la biblioteca para usarlas cuando quieras",
        icono: "upload-simple",
        ruta: BIBLIOTECA,
      },
    ]);
  });

  it("el atajo de subir dice qué se puede subir", () => {
    const subir = (queSube: { fotos: boolean; videos: boolean }) => atajosDelSitio(EDITOR, BIBLIOTECA, queSube).at(-1)?.etiqueta;

    expect(subir({ fotos: true, videos: true })).toBe("Subir fotos o videos");
    expect(subir({ fotos: true, videos: false })).toBe("Subir fotos");
    expect(subir({ fotos: false, videos: true })).toBe("Subir videos");
    expect(atajosDelSitio(EDITOR, BIBLIOTECA, { fotos: false, videos: false })).toHaveLength(4);
  });

  it("sin permiso de subir no hay «Subir fotos»", () => {
    const etiquetas = atajosDelSitio(EDITOR, BIBLIOTECA, false).map((atajo) => atajo.etiqueta);

    expect(etiquetas).not.toContain("Subir fotos");
    expect(etiquetas).toHaveLength(4);
  });

  it("la ruta de una parte suma la parte a lo que ya tenga la dirección", () => {
    expect(rutaDeLaParte(EDITOR, "bandera")).toBe(`${EDITOR}?parte=bandera`);
    expect(rutaDeLaParte(`${EDITOR}?locale=es`, "buscadores")).toBe(`${EDITOR}?locale=es&parte=buscadores`);
  });
});

describe("abrir una parte desde la dirección", () => {
  it("lee la parte de la consulta, y nada si no es una de las cinco", () => {
    expect(parteDeLaConsulta("colores")).toBe("colores");
    expect(parteDeLaConsulta("otra")).toBeNull();
    expect(parteDeLaConsulta(null)).toBeNull();
    expect(parteDeLaConsulta("constructor")).toBeNull();
  });

  it("guarda la pestaña elegida donde Payload la busca, sin perder el resto de las preferencias del documento", () => {
    const antes = { fields: { secciones: { collapsed: ["a1"] }, "_index-5": { tabIndex: 0 } }, otra: true };

    expect(preferenciasConLaParte(antes, "_index-5", "bandera")).toEqual({
      fields: { secciones: { collapsed: ["a1"] }, "_index-5": { tabIndex: 3 } },
      otra: true,
    });
    expect(antes.fields["_index-5"].tabIndex).toBe(0);
  });

  it("sin preferencias guardadas arma las suyas", () => {
    expect(preferenciasConLaParte(null, "_index-5", "secciones")).toEqual({ fields: { "_index-5": { tabIndex: 0 } } });
    expect(preferenciasConLaParte("basura", "_index-5", "buscadores")).toEqual({ fields: { "_index-5": { tabIndex: 4 } } });
  });
});

describe("el estado del sitio en la barra de guardar", () => {
  it("dice lo mismo que Payload: borrador, publicado o modificado", () => {
    expect(estadoDelSitio({ hayPublicado: false, versionesSinPublicar: 3, enLaPapelera: false })).toBe("draft");
    expect(estadoDelSitio({ hayPublicado: true, versionesSinPublicar: 0, enLaPapelera: false })).toBe("published");
    expect(estadoDelSitio({ hayPublicado: true, versionesSinPublicar: 2, enLaPapelera: false })).toBe("changed");
  });

  it("volver a lo publicado se ofrece solo a quien puede publicar", () => {
    expect(ofreceVolverALoPublicado("changed", { puedeEditar: true, puedePublicar: true })).toBe(true);
    expect(ofreceVolverALoPublicado("changed", { puedeEditar: true, puedePublicar: false })).toBe(false);
    expect(ofreceVolverALoPublicado("changed", { puedeEditar: false, puedePublicar: true })).toBe(false);
  });

  it("y solo si hay cambios sin publicar sobre algo publicado", () => {
    expect(ofreceVolverALoPublicado("published", { puedeEditar: true, puedePublicar: true })).toBe(false);
    expect(ofreceVolverALoPublicado("draft", { puedeEditar: true, puedePublicar: true })).toBe(false);
  });

  it("a quien edita sin poder publicar le dice que sus cambios esperan a quien publica", () => {
    expect(avisaQueEsperaPublicar("changed", { puedeEditar: true, puedePublicar: false })).toBe(true);
    expect(avisaQueEsperaPublicar("draft", { puedeEditar: true, puedePublicar: false })).toBe(true);
  });

  it("no lo dice a quien puede publicar, a quien no edita, ni cuando no hay nada sin publicar", () => {
    expect(avisaQueEsperaPublicar("changed", { puedeEditar: true, puedePublicar: true })).toBe(false);
    expect(avisaQueEsperaPublicar("changed", { puedeEditar: false, puedePublicar: false })).toBe(false);
    expect(avisaQueEsperaPublicar("published", { puedeEditar: true, puedePublicar: false })).toBe(false);
  });

  it("la barra usa el estado propio del sitio, no el de Payload", () => {
    expect(Sitios.admin?.components?.edit?.Status).toBe("/src/panel/campos/EstadoDelSitio#EstadoDelSitio");
  });
});

describe("el aviso del espacio", () => {
  it("hay que avisar cuando el sitio es de otro cliente que el del espacio", () => {
    expect(hayQueAvisarDelEspacio({ tipo: "clienta", clienta: 2 }, 1)).toBe(true);
  });

  it("también desde el espacio Axs", () => {
    expect(hayQueAvisarDelEspacio({ tipo: "axs" }, 1)).toBe(true);
  });

  it("no en el espacio de su cliente", () => {
    expect(hayQueAvisarDelEspacio({ tipo: "clienta", clienta: 1 }, 1)).toBe(false);
  });

  it("no sin espacio: no hay a cuál pasar", () => {
    expect(hayQueAvisarDelEspacio(null, 1)).toBe(false);
  });
});
