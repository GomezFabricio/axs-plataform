import type { Block, BlockSlug, Field } from "payload";
import { describe, expect, it } from "vitest";
import { Sitios } from "@/collections/Sitios";
import { BLOQUES } from "@/secciones/bloques";
import { bloquesDelCampo } from "@/secciones/reglas/recorrer";
import { rutasDeArchivo, rutasQueUsan, sitioUsaArchivo } from "@/secciones/archivosEnUso";

/**
 * Qué campos del sitio guardan un archivo de la biblioteca, leído de la configuración de `sitios` y
 * de sus bloques (no del nombre `imagen` o `video`), y cuándo un sitio usa un archivo.
 */

const CAMPOS = Sitios.fields;

describe("rutasDeArchivo", () => {
  it("encuentra la imagen del SEO", () => {
    expect(rutasDeArchivo(CAMPOS, BLOQUES, "medios")).toContain("seo.imagen");
  });

  it("encuentra las imágenes dentro de cada bloque y de sus listas", () => {
    const rutas = rutasDeArchivo(CAMPOS, BLOQUES, "medios");

    expect(rutas).toContain("secciones[sabrinaHero].escenas[].imagen");
    expect(rutas).toContain("secciones[sabrinaReels].reels[].imagen");
    // Una foto directa del bloque, sin lista de por medio.
    expect(rutas.some((ruta) => /^secciones\[sobreMi\]\.[a-zA-Z]+$/.test(ruta))).toBe(true);
  });

  it("encuentra los videos de los reels y el del lujo de Axs", () => {
    expect(rutasDeArchivo(CAMPOS, BLOQUES, "videos")).toEqual(["secciones[sabrinaReels].reels[].video", "secciones[axsLujo].video"]);
  });

  it("encuentra las fotos de las secciones de Axs, también las de sus listas, su `seo` y la captura del lujo", () => {
    const rutas = rutasDeArchivo(CAMPOS, BLOQUES, "medios");

    for (const ruta of [
      "secciones[axsPortada].imagen",
      "secciones[axsPortada].imagenCelular",
      "secciones[axsPanel].capturas[].imagen",
      "secciones[axsAMedida].imagen",
      "secciones[axsAMedida].ejemplos[].imagen",
      "secciones[axsAMedida].seo.imagen",
      "secciones[axsLujo].poster",
      "secciones[axsLujo].captura.imagen",
    ]) {
      expect(rutas, ruta).toContain(ruta);
    }
  });

  it("no confunde una red social con una imagen", () => {
    const rutas = [...rutasDeArchivo(CAMPOS, BLOQUES, "medios"), ...rutasDeArchivo(CAMPOS, BLOQUES, "videos")];

    expect(rutas.filter((ruta) => ruta.startsWith("pie."))).toEqual([]);
  });

  it("busca por la configuración: un campo de texto llamado imagen no cuenta y un archivo con otro nombre sí", () => {
    const campos: Field[] = [
      { name: "imagen", type: "text" },
      { name: "retrato", type: "upload", relationTo: "medios" },
    ];

    expect(rutasDeArchivo(campos, [], "medios")).toEqual(["retrato"]);
  });

  it("entra a los campos sin nombre (fila, plegable y pestañas) sin sumarles un nivel", () => {
    const campos: Field[] = [
      { type: "row", fields: [{ name: "a", type: "upload", relationTo: "medios" }] },
      { type: "collapsible", label: "Más", fields: [{ name: "b", type: "upload", relationTo: "medios" }] },
      {
        type: "tabs",
        tabs: [
          { label: "Sin nombre", fields: [{ name: "c", type: "upload", relationTo: "medios" }] },
          { name: "con", label: "Con nombre", fields: [{ name: "d", type: "upload", relationTo: "medios" }] },
        ],
      },
    ];

    expect(rutasDeArchivo(campos, [], "medios")).toEqual(["a", "b", "c", "con.d"]);
  });

  it("cuenta el campo que admite medios y videos para las dos bibliotecas", () => {
    const campos: Field[] = [{ name: "archivo", type: "upload", relationTo: ["medios", "videos"] }];

    expect(rutasDeArchivo(campos, [], "medios")).toEqual(["archivo"]);
    expect(rutasDeArchivo(campos, [], "videos")).toEqual(["archivo"]);
  });

  it("encuentra los campos de los bloques declarados dentro del campo, no solo los referenciados", () => {
    const bloque: Block = { slug: "galeria", fields: [{ name: "foto", type: "upload", relationTo: "medios" }] };
    const campos: Field[] = [{ name: "partes", type: "blocks", blocks: [bloque] }];

    expect(rutasDeArchivo(campos, [], "medios")).toEqual(["partes[galeria].foto"]);
  });
});

describe("un bloque referenciado que no existe", () => {
  const campos: Field[] = [{ name: "partes", type: "blocks", blocks: [], blockReferences: ["noExiste" as BlockSlug] }];

  it("hace fallar la búsqueda en lugar de saltearlo: una guardia que no ve un campo deja borrar un archivo en uso", () => {
    expect(() => rutasDeArchivo(campos, BLOQUES, "medios")).toThrow(/noExiste/);
  });

  it("también cuando el bloque está en la lista pero no es el que se nombra", () => {
    expect(() => rutasQueUsan({}, campos, [{ slug: "otro", fields: [] }], "medios", 1)).toThrow(/noExiste/);
  });
});

describe("ningún campo que no sea upload apunta a un archivo", () => {
  /** Los campos con `relationTo` hacia la biblioteca que no son `upload`: la guardia no los ve. */
  function relacionesAArchivos(campos: Field[], bloques: Block[], ruta = ""): string[] {
    const encontrados: string[] = [];
    for (const campo of campos) {
      if ("relationTo" in campo && campo.type !== "upload") {
        const destinos = Array.isArray(campo.relationTo) ? campo.relationTo : [campo.relationTo];
        if (destinos.some((destino) => destino === "medios" || destino === "videos")) {
          encontrados.push(`${ruta}${"name" in campo ? campo.name : "?"} (${campo.type})`);
        }
      }
      const nombre = "name" in campo && campo.name ? `${ruta}${campo.name}.` : ruta;
      if ("fields" in campo) encontrados.push(...relacionesAArchivos(campo.fields, bloques, nombre));
      if (campo.type === "tabs") {
        for (const pestana of campo.tabs) {
          encontrados.push(...relacionesAArchivos(pestana.fields, bloques, "name" in pestana && pestana.name ? `${ruta}${pestana.name}.` : ruta));
        }
      }
      if (campo.type === "blocks") {
        for (const bloque of bloquesDelCampo(campo, bloques)) {
          encontrados.push(...relacionesAArchivos(bloque.fields, bloques, `${nombre}${bloque.slug}.`));
        }
      }
    }
    return encontrados;
  }

  it("`sitios` y sus bloques no tienen una relación a medios o videos que no sea un upload", () => {
    expect(relacionesAArchivos(CAMPOS, BLOQUES)).toEqual([]);
  });

  it("el recorrido encuentra una relación a un archivo dentro de un bloque, de una lista y de una pestaña", () => {
    const bloque: Block = {
      slug: "galeria",
      fields: [{ name: "lista", type: "array", fields: [{ name: "foto", type: "relationship", relationTo: "medios" }] }],
    };
    const campos: Field[] = [
      { name: "partes", type: "blocks", blocks: [bloque] },
      { type: "tabs", tabs: [{ label: "A", fields: [{ name: "video", type: "relationship", relationTo: ["videos", "usuarios"] }] }] },
      { name: "autor", type: "relationship", relationTo: "usuarios" },
    ];

    expect(relacionesAArchivos(campos, [])).toEqual([
      "partes.galeria.lista.foto (relationship)",
      "video (relationship)",
    ]);
  });
});

describe("sitioUsaArchivo", () => {
  const datos = {
    seo: { imagen: 11 },
    secciones: [
      { blockType: "sabrinaHero", escenas: [{ imagen: 21 }, { imagen: 22 }] },
      { blockType: "sabrinaReels", reels: [{ video: 31, imagen: 23 }] },
    ],
  };

  it("encuentra el archivo del SEO, el de una lista de un bloque y el video de un reel", () => {
    expect(sitioUsaArchivo(datos, CAMPOS, BLOQUES, "medios", 11)).toBe(true);
    expect(sitioUsaArchivo(datos, CAMPOS, BLOQUES, "medios", 22)).toBe(true);
    expect(sitioUsaArchivo(datos, CAMPOS, BLOQUES, "medios", 23)).toBe(true);
    expect(sitioUsaArchivo(datos, CAMPOS, BLOQUES, "videos", 31)).toBe(true);
  });

  it("no confunde un archivo con otro, ni una biblioteca con la otra", () => {
    expect(sitioUsaArchivo(datos, CAMPOS, BLOQUES, "medios", 99)).toBe(false);
    expect(sitioUsaArchivo(datos, CAMPOS, BLOQUES, "medios", 31)).toBe(false);
    expect(sitioUsaArchivo(datos, CAMPOS, BLOQUES, "videos", 21)).toBe(false);
  });

  it("no mira un valor igual al id en un campo que no es un archivo", () => {
    const sinArchivos = {
      pie: { enlaces: [{ texto: "21", icono: "instagram-logo", url: "https://instagram.com/x" }] },
      secciones: [{ blockType: "sabrinaHero", escenas: [{ etiqueta: "21", titulo: "21", copete: "21" }] }],
    };

    expect(sitioUsaArchivo(sinArchivos, CAMPOS, BLOQUES, "medios", 21)).toBe(false);
  });

  it("encuentra el archivo aunque venga poblado o como texto, y en un campo de varios", () => {
    const campos: Field[] = [
      { name: "uno", type: "upload", relationTo: "medios" },
      { name: "varios", type: "upload", relationTo: "medios", hasMany: true },
    ];

    expect(sitioUsaArchivo({ uno: { id: 7 } }, campos, [], "medios", 7)).toBe(true);
    expect(sitioUsaArchivo({ uno: "7" }, campos, [], "medios", 7)).toBe(true);
    expect(sitioUsaArchivo({ varios: [3, 7] }, campos, [], "medios", 7)).toBe(true);
    expect(sitioUsaArchivo({ varios: [3, 8] }, campos, [], "medios", 7)).toBe(false);
  });

  it("un sitio sin secciones, o con datos que no son un documento, no usa nada", () => {
    expect(sitioUsaArchivo({}, CAMPOS, BLOQUES, "medios", 1)).toBe(false);
    expect(sitioUsaArchivo({ secciones: null, seo: null }, CAMPOS, BLOQUES, "medios", 1)).toBe(false);
    expect(sitioUsaArchivo(null, CAMPOS, BLOQUES, "medios", 1)).toBe(false);
    expect(sitioUsaArchivo("texto", CAMPOS, BLOQUES, "medios", 1)).toBe(false);
  });
});

describe("rutasQueUsan", () => {
  it("dice en qué campos usa el archivo, no solo si lo usa", () => {
    const datos = {
      seo: { imagen: 11 },
      secciones: [
        { blockType: "sabrinaHero", escenas: [{ imagen: 11 }, { imagen: 22 }] },
        { blockType: "sabrinaReels", reels: [{ video: 31, imagen: 23 }] },
      ],
    };

    // En el orden de los campos de la configuración: las secciones son la primera pestaña del editor (DP28).
    expect(rutasQueUsan(datos, CAMPOS, BLOQUES, "medios", 11)).toEqual(["secciones[sabrinaHero].escenas[].imagen", "seo.imagen"]);
    expect(rutasQueUsan(datos, CAMPOS, BLOQUES, "videos", 31)).toEqual(["secciones[sabrinaReels].reels[].video"]);
    expect(rutasQueUsan(datos, CAMPOS, BLOQUES, "medios", 99)).toEqual([]);
  });
});
