import type { Field, Payload } from "payload";
import { describe, expect, it } from "vitest";
import { MOLDES, type ClavePaleta } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { PALETAS } from "@axs/secciones/paletas";
import { SitioSabrina } from "@/globals/SitioSabrina";
import type { SitioSabrina as SitioSabrinaGlobal } from "@/payload-types";
import {
  TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO,
  copiarSitioDeSabrina,
  datosDelSitioDesdeElGlobal,
  paletaDelAcento,
} from "@/scripts/copiarSitioDeSabrina";
import { documentoDeSabrina } from "../../soporte/documentoDeSabrina";
import { globalDeSabrina } from "../../soporte/globalDeSabrina";

/**
 * La copia del global `sitio-sabrina` a un documento de `sitios`, sin la base: lo que cada campo del global
 * pasa a ser, y lo que no se copia. Las reglas de cada guardado y de publicación no están acá: corren al
 * guardar, y las prueba `mudanza-de-contenido.test.ts` copiando de verdad.
 */

const ID_DE_CLIENTA = 77;
const PALETA: ClavePaleta = "sabrinaRosa";

type Objeto = Record<string, unknown>;

function datos(global: SitioSabrinaGlobal = globalDeSabrina()): Objeto {
  return datosDelSitioDesdeElGlobal(global, ID_DE_CLIENTA, PALETA);
}

function seccionesDe(resultado: Objeto): Objeto[] {
  return resultado["secciones"] as Objeto[];
}

function unaSeccion(resultado: Objeto, tipo: string): Objeto {
  const seccion = seccionesDe(resultado).find((s) => s["blockType"] === tipo);
  if (!seccion) throw new Error(`No hay una sección ${tipo}`);
  return seccion;
}

/** Copia sin ningún `null`, y sin las claves que quedan vacías por eso (como las omite la copia). */
function sinNulos(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(sinNulos);
  if (typeof valor !== "object" || valor === null) return valor;
  return Object.fromEntries(
    Object.entries(valor)
      .filter(([, hijo]) => hijo !== null)
      .map(([clave, hijo]) => [clave, sinNulos(hijo)]),
  );
}

/** Todo valor guardado que no debería viajar: un `null`, un `undefined` o un texto vacío, en cualquier hondura. */
function vaciosEn(valor: unknown, ruta = ""): string[] {
  if (valor === null || valor === undefined || valor === "") return [ruta];
  if (Array.isArray(valor)) return valor.flatMap((elemento, i) => vaciosEn(elemento, `${ruta}.${i}`));
  if (typeof valor !== "object") return [];
  return Object.entries(valor).flatMap(([clave, hijo]) => vaciosEn(hijo, ruta ? `${ruta}.${clave}` : clave));
}

describe("paletaDelAcento", () => {
  it("da la paleta del molde cuyo acento es ese", () => {
    expect(paletaDelAcento("#D98BA0", MOLDES.sabrina)).toBe("sabrinaRosa");
  });

  it("no distingue mayúsculas de minúsculas", () => {
    expect(paletaDelAcento("#d98ba0", MOLDES.sabrina)).toBe("sabrinaRosa");
  });

  it("no da nada si ninguna paleta del molde tiene ese acento", () => {
    expect(paletaDelAcento("#123456", MOLDES.sabrina)).toBeUndefined();
    expect(paletaDelAcento("", MOLDES.sabrina)).toBeUndefined();
  });

  it("salta una paleta que el molde lista pero todavía no tiene valores", () => {
    // Toda paleta del catálogo de hoy tiene valores: se prueba con una clave inventada en un molde de prueba.
    const molde = { ...MOLDES.sabrina, paletas: ["paletaSinValores" as ClavePaleta, "sabrinaRosa"] as const };

    expect(paletaDelAcento("#D98BA0", molde)).toBe("sabrinaRosa");
  });

  it("cada paleta del molde de Sabrina tiene su propio acento: el acento del global elige una sola", () => {
    for (const clave of MOLDES.sabrina.paletas) {
      expect(paletaDelAcento(PALETAS[clave]!.acento, MOLDES.sabrina), clave).toBe(clave);
    }
  });
});

describe("datosDelSitioDesdeElGlobal", () => {
  it("el global de hoy da el documento del contenido de referencia", () => {
    const esperado = { ...(sinNulos(documentoDeSabrina()) as Objeto), clienta: ID_DE_CLIENTA };

    expect(datos()).toEqual(esperado);
  });

  it("pone las secciones en el orden de la página, todas visibles", () => {
    const secciones = seccionesDe(datos());

    expect(secciones.map((s) => s["blockType"])).toEqual([
      "sabrinaHero",
      "sobreMi",
      "proposito",
      "sabrinaPilares",
      "sabrinaReels",
      "sabrinaPack",
      "comoTrabajo",
      "sabrinaExperiencias",
      "testimonios",
      "marcas",
      "faq",
      "contacto",
    ]);
    expect(secciones.every((s) => s["visible"] === true)).toBe(true);
  });

  it("elige el molde sabrina, el estilo suave y la paleta que se le da, y deja la bandera vacía", () => {
    const resultado = datos();

    expect(resultado).toMatchObject({ molde: "sabrina", estiloDeAnimacion: "suave", paleta: "sabrinaRosa", clienta: ID_DE_CLIENTA });
    expect(resultado).not.toHaveProperty("bandera");
  });

  it("los botones de la portada llevan la acción de hoy: WhatsApp y la sección de lo que hace", () => {
    const portada = unaSeccion(datos(), "sabrinaHero");

    expect(portada["botonPrincipal"]).toEqual({ texto: "Trabajemos juntas", accion: { tipo: "whatsapp" } });
    expect(portada["botonSecundario"]).toEqual({ texto: "Ver lo que hago", accion: { tipo: "seccion", destino: "sabrinaPilares" } });
  });

  it("el pie sale de las redes, con la etiqueta como texto", () => {
    const { pie } = datos() as { pie: Objeto };

    expect(pie["enlaces"]).toEqual([
      { texto: "@sabrinabaezj", icono: "instagram-logo", url: "https://instagram.com/sabrinabaezj" },
      { texto: "@sabrinabaezjuna", icono: "tiktok-logo", url: "https://tiktok.com/@sabrinabaezjuna" },
    ]);
    expect(pie["nombre"]).toBe("Sabrina Báez");
    expect(pie["nota"]).toBe("Una marca que recién empieza, hecha para crecer.");
  });

  it("los datos de contacto salen del WhatsApp de la configuración y de la ubicación de las redes", () => {
    const { datosDeContacto } = datos() as { datosDeContacto: Objeto };

    expect(datosDeContacto).toEqual({
      whatsapp: "5493704000000",
      ubicacion: "Formosa, Argentina",
      localidad: TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO.localidad,
      codigoDePais: TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO.codigoDePais,
    });
  });

  it("el lugar de cada pilar es la variante de hoy", () => {
    const lugares = (unaSeccion(datos(), "sabrinaPilares")["pilares"] as Objeto[]).map((pilar) => pilar["lugar"]);

    expect(lugares).toEqual(["grande", "compacto", "compacto", "banda"]);
  });

  it("un pilar sin nota no lleva la clave de la nota", () => {
    const global = globalDeSabrina();
    global.pilares.pilares[1]!.nota = null;
    global.pilares.pilares[2]!.nota = "";

    const pilares = unaSeccion(datos(global), "sabrinaPilares")["pilares"] as Objeto[];

    expect(pilares[1]).not.toHaveProperty("nota");
    expect(pilares[2]).not.toHaveProperty("nota");
    expect(pilares[0]).toHaveProperty("nota", "la herramienta");
  });

  it("un reel con enlace lleva una acción de enlace, y uno sin enlace no lleva acción", () => {
    const global = globalDeSabrina();
    global.reels!.reels![1]!.enlace = "";
    global.reels!.reels![2]!.enlace = null;

    const reels = unaSeccion(datos(global), "sabrinaReels")["reels"] as Objeto[];

    expect(reels[0]!["accion"]).toEqual({ tipo: "enlace", url: "https://instagram.com/sabrinabaezj" });
    expect(reels[1]).not.toHaveProperty("accion");
    expect(reels[2]).not.toHaveProperty("accion");
  });

  it("un reel sin descripción no lleva la clave, y un título de reels vacío tampoco", () => {
    const global = globalDeSabrina();
    global.reels!.reels![0]!.descripcion = null;
    global.reels!.titulo = "";

    const seccion = unaSeccion(datos(global), "sabrinaReels");

    expect((seccion["reels"] as Objeto[])[0]).not.toHaveProperty("descripcion");
    expect(seccion).not.toHaveProperty("titulo");
    expect(seccion["visible"]).toBe(true);
  });

  it("sin reels, la sección va oculta (DP23): sin lista, con la lista vacía o con el grupo sin cargar", () => {
    for (const reels of [undefined, {}, { titulo: null, copete: null, reels: null }, { titulo: "Reels", reels: [] }]) {
      const global = globalDeSabrina();
      if (reels === undefined) delete global.reels;
      else global.reels = reels as SitioSabrinaGlobal["reels"];

      const seccion = unaSeccion(datos(global), "sabrinaReels");

      expect(seccion["visible"], JSON.stringify(reels)).toBe(false);
      expect(seccion["variante"]).toBe("pasarela");
    }
  });

  it("no deja ningún null ni texto vacío, aunque el global los traiga (un grupo en null rompe el guardado)", () => {
    const global = globalDeSabrina();
    global.reels = { titulo: null, copete: null, reels: null };
    global.pilares.pilares[0]!.nota = null;
    global.redes.nota = "";

    const resultado = datos(global);

    expect(vaciosEn(resultado)).toEqual([]);
    expect(resultado["pie"]).not.toHaveProperty("nota");
    expect(resultado).not.toHaveProperty("bandera");
    expect(unaSeccion(resultado, "sabrinaReels")).not.toHaveProperty("titulo");
  });

  it("un global casi vacío da un documento que el guardado rechazará con la ruta de lo que falta, sin romper", () => {
    const vacio = { id: 1, config: {} } as unknown as SitioSabrinaGlobal;

    const resultado = datosDelSitioDesdeElGlobal(vacio, ID_DE_CLIENTA, PALETA);

    expect(seccionesDe(resultado)).toHaveLength(12);
    expect(vaciosEn(resultado)).toEqual([]);
    expect(resultado).not.toHaveProperty("nombre");
  });

  it("lleva las fotos y los videos como el id de su archivo, también si Payload los trae poblados", () => {
    const global = globalDeSabrina();
    (global.hero.escenas[0] as { imagen: unknown }).imagen = { id: 41, url: "/x.png" };
    global.pack.imagen = 42;

    const resultado = datos(global);

    expect((unaSeccion(resultado, "sabrinaHero")["escenas"] as Objeto[])[0]!["imagen"]).toBe(41);
    expect(unaSeccion(resultado, "sabrinaPack")["imagen"]).toBe(42);
  });
});

describe("los textos que hoy escribe el sitio (DP13)", () => {
  const textos = TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO;
  const contacto = contenidoDeSabrina.secciones.find((s) => s.tipo === "contacto");
  const experiencias = contenidoDeSabrina.secciones.find((s) => s.tipo === "sabrinaExperiencias");

  it("son los del contenido de referencia, que los copió letra por letra del sitio", () => {
    const { seo, cabecera, datosDeContacto } = contenidoDeSabrina.ajustes;

    expect(textos.seo).toEqual({
      titulo: seo.titulo,
      descripcion: seo.descripcion,
      descripcionAlCompartir: seo.descripcionAlCompartir,
    });
    expect(textos.botonDeLaCabecera).toBe(cabecera.boton.texto);
    expect(textos.localidad).toBe(datosDeContacto.localidad);
    expect(textos.codigoDePais).toBe(datosDeContacto.codigoDePais);
    if (contacto?.tipo !== "contacto" || experiencias?.tipo !== "sabrinaExperiencias") throw new Error("Faltan secciones en el contenido de referencia");
    expect(textos.formulario).toEqual(contacto.formulario);
    expect(textos.confirmacion).toEqual(contacto.confirmacion);
    expect(textos.tituloTambienOrganizo).toBe(experiencias.tituloTambienOrganizo);
  });

  it("no llevan una raya larga", () => {
    expect(JSON.stringify(textos)).not.toContain("—");
  });

  it("el documento los lleva en su lugar", () => {
    const resultado = datos() as { seo: Objeto; cabecera: { boton: Objeto } };

    expect(resultado.seo).toMatchObject(textos.seo);
    expect(resultado.cabecera.boton).toEqual({ texto: textos.botonDeLaCabecera, accion: { tipo: "whatsapp" } });
    expect(unaSeccion(resultado, "contacto")).toMatchObject({ formulario: textos.formulario, confirmacion: textos.confirmacion });
    expect(unaSeccion(resultado, "sabrinaExperiencias")["tituloTambienOrganizo"]).toBe(textos.tituloTambienOrganizo);
  });
});

// ─── Cada hoja del global tiene su lugar ─────────────────────────────────────────────────────────────

/** Los campos que la copia no pasa al sitio: los dos colores los reemplaza la paleta y las otras dos redes no se muestran (D36). */
const DESCARTADOS = ["config.acento", "config.acentoSuave", "config.instagram", "config.tiktok"];

interface Hoja {
  ruta: string;
  camino: Array<string | number>;
  campo: Field;
}

/** Cada campo con valor del global, con el camino hasta él (las listas, por su primera fila). */
function hojasDe(campos: readonly Field[], camino: Array<string | number> = []): Hoja[] {
  return campos.flatMap((campo): Hoja[] => {
    if (!("name" in campo) || typeof campo.name !== "string") return [];
    const aqui = [...camino, campo.name];
    if (campo.type === "group") return hojasDe(campo.fields, aqui);
    if (campo.type === "array") return hojasDe(campo.fields, [...aqui, 0]);
    return [{ ruta: aqui.filter((parte) => typeof parte === "string").join("."), camino: aqui, campo }];
  });
}

let proximoArchivo = 1000;

/** Un global con un valor distinto en cada campo, armado desde la configuración del global. */
function llenar(campos: readonly Field[]): Objeto {
  const objeto: Objeto = {};
  for (const campo of campos) {
    if (!("name" in campo) || typeof campo.name !== "string") continue;
    if (campo.type === "group") objeto[campo.name] = llenar(campo.fields);
    else if (campo.type === "array") objeto[campo.name] = [llenar(campo.fields)];
    else if (campo.type === "upload") objeto[campo.name] = proximoArchivo++;
    else if (campo.type === "checkbox") objeto[campo.name] = true;
    else if (campo.type === "select") objeto[campo.name] = valoresDe(campo)[0];
    else objeto[campo.name] = `§${campo.name}§`;
  }
  return objeto;
}

function valoresDe(campo: Field): string[] {
  if (campo.type !== "select") return [];
  return campo.options.map((opcion) => (typeof opcion === "string" ? opcion : opcion.value));
}

/** El mismo global con un solo valor cambiado. */
function cambiando(global: Objeto, { camino, campo }: Hoja): Objeto {
  const copia = structuredClone(global);
  let contenedor: unknown = copia;
  for (const parte of camino.slice(0, -1)) contenedor = (contenedor as Record<string | number, unknown>)[parte];
  const ultima = camino[camino.length - 1] as string;
  const objeto = contenedor as Record<string, unknown>;
  const actual = objeto[ultima];
  if (campo.type === "upload") objeto[ultima] = (actual as number) + 5000;
  else if (campo.type === "checkbox") objeto[ultima] = !(actual as boolean);
  else if (campo.type === "select") objeto[ultima] = valoresDe(campo).find((valor) => valor !== actual);
  else objeto[ultima] = `${actual as string} (cambiado)`;
  return copia;
}

describe("cada campo del global tiene su lugar en los datos del sitio o está entre los descartados", () => {
  const hojas = hojasDe(SitioSabrina.fields);
  const lleno = llenar(SitioSabrina.fields);
  const comoGlobal = (valor: Objeto) => valor as unknown as SitioSabrinaGlobal;
  const base = JSON.stringify(datos(comoGlobal(lleno)));

  it("recorre todos los campos del global", () => {
    expect(hojas.length).toBeGreaterThan(60);
    expect(DESCARTADOS.every((ruta) => hojas.some((hoja) => hoja.ruta === ruta))).toBe(true);
  });

  it.each(hojas.filter((hoja) => !DESCARTADOS.includes(hoja.ruta)).map((hoja) => [hoja.ruta, hoja] as const))(
    "%s cambia el documento",
    (_ruta, hoja) => {
      expect(JSON.stringify(datos(comoGlobal(cambiando(lleno, hoja))))).not.toBe(base);
    },
  );

  it.each(DESCARTADOS.map((ruta) => [ruta, hojas.find((hoja) => hoja.ruta === ruta)!] as const))(
    "%s no cambia el documento: no se copia",
    (_ruta, hoja) => {
      expect(JSON.stringify(datos(comoGlobal(cambiando(lleno, hoja))))).toBe(base);
    },
  );
});

describe("copiarSitioDeSabrina", () => {
  it("sin el cliente sabrina, se detiene y lo dice sin escribir nada", async () => {
    const llamadas: string[] = [];
    const payload = {
      find: async () => {
        llamadas.push("find");
        return { docs: [] };
      },
      create: async () => {
        llamadas.push("create");
      },
    } as unknown as Payload;

    const resultado = await copiarSitioDeSabrina(payload);

    expect(resultado).toEqual({
      estado: "detenido",
      motivos: ["No hay un cliente con el slug «sabrina»: sin él no hay a quién copiarle el sitio."],
    });
    expect(llamadas).toEqual(["find"]);
  });
});
