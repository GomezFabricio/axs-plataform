import type { Field, Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, ETIQUETAS_DE_TIPO, SeccionSchema, VARIANTES, VARIANTES_DE_LUJO, type Medio, type Molde, type Seccion } from "@axs/cms-client";
import { seccionesDeMuestra, seccionesMaximas } from "@axs/cms-client/fixtures";
import type { Clienta, Sitio } from "@/payload-types";
import { CAMPOS_DE_AJUSTES } from "@/secciones/ajustes";
import { BLOQUES, MAPEADORES } from "@/secciones/bloques";
import { MENSAJE_DEL_ENFASIS } from "@/secciones/bloques/portada";
import {
  contenidoMinimoDeMarcaPersonal,
  crearClienta,
  crearDuena,
  crearSitio,
  obtenerPayloadDeTest,
  subirMedio,
  ultimaVersionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { bloqueDesde, conTopes, esFoto, type ConTope } from "../soporte/formaDePayload";
import { erroresDe, estadoDe, guardarBorrador, publicar, seccionesDe } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { conElMoldeCambiado, conElTipoFueraDelMolde, conLosTiposEnElMolde } from "../soporte/moldeSinTipo";

/**
 * Los seis bloques que suma el molde de marca personal (portada, galería, enlaces, cifras, propuestas y contenidos), los
 * ajustes nuevos (`cabecera.logo` y `textosDePrecios`) y el grupo `generacion` (DP9). Cada test usa su propio sitio del
 * molde `marcaPersonal`. Hasta las tareas 12 a 14 el molde no lista las secciones nuevas: los tests que las guardan las
 * suman al molde mientras corren (`conLosTiposEnElMolde`).
 */

const TIPOS_NUEVOS = ["portada", "galeria", "enlaces", "cifras", "propuestas", "contenidos"] as const;

/**
 * Las seis secciones nuevas, con todas sus variantes menos las de lujo (`portada.giro` es de un molde a medida con su material): el molde
 * que las ofrece mientras corre un test.
 */
const CON_LAS_NUEVAS = Object.fromEntries(
  TIPOS_NUEVOS.map((tipo) => [tipo, VARIANTES[tipo].filter((variante) => !(VARIANTES_DE_LUJO as Record<string, readonly string[]>)[tipo]?.includes(variante))]),
) as Molde["tipos"];

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Un cliente con su sitio de marca personal publicado y su Titular. */
async function sitioDeMarcaPersonal(datos: Record<string, unknown> = {}): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
  const clienta = await crearClienta();
  const sitio = await crearSitio(clienta, { datos: { ...(await contenidoMinimoDeMarcaPersonal(clienta)), ...datos } });
  return { clienta, sitio, titular: await crearDuena(clienta) };
}

/** Sube una foto del cliente con el texto alternativo de la del fixture y devuelve su id. */
function subirFotoDe(clienta: Clienta): (medio: Medio) => Promise<number> {
  return async (medio) => (await subirMedio(clienta, medio.textoAlternativo)).id;
}

/**
 * La sección sin lo que depende de dónde se guardó: el `id` (Payload pone el suyo) y, de cada foto, todo menos su texto
 * alternativo (la dirección y las medidas son las del archivo subido, no las del fixture).
 */
function comparable(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(comparable);
  if (esFoto(valor)) return { textoAlternativo: valor.textoAlternativo };
  if (typeof valor !== "object" || valor === null) return valor;
  return Object.fromEntries(Object.entries(valor).flatMap(([clave, hijo]) => (clave === "id" ? [] : [[clave, comparable(hijo)]])));
}

function bloqueDe(tipo: string) {
  const bloque = BLOQUES.find((candidato) => candidato.slug === tipo);
  if (!bloque) throw new Error(`No hay un bloque para ${tipo}`);
  return bloque;
}

describe("los bloques del molde de marca personal", () => {
  it("un borrador guarda cada bloque nuevo con su contenido de muestra", async () => {
    const { clienta, sitio, titular } = await sitioDeMarcaPersonal();
    const nuevas: Record<string, unknown>[] = [];
    for (const tipo of TIPOS_NUEVOS) nuevas.push(await bloqueDesde(seccionesDeMuestra[tipo], subirFotoDe(clienta)));

    // La portada del contenido mínimo sale: la que se guarda es la de muestra (un borrador puede no tenerla al principio).
    const sinLaPortada = (await seccionesDe(sitio)).filter((bloque) => bloque["blockType"] !== "portada");
    const respuesta = await conLosTiposEnElMolde("marcaPersonal", CON_LAS_NUEVAS, async () => guardarBorrador(titular, sitio, { secciones: [...sinLaPortada, ...nuevas] }));

    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
    // Lo guardado, leído con los archivos poblados y armado como lo arma el contrato, es la sección de muestra.
    const guardado = await payload.findByID({ collection: "sitios", id: sitio.id, draft: true, depth: 1, overrideAccess: true });
    const contexto = { ahora: new Date(), vistaPrevia: false, clientaId: clienta.id };
    for (const tipo of TIPOS_NUEVOS) {
      const bloque = (guardado.secciones ?? []).find((candidato) => candidato.blockType === tipo);
      expect(bloque, tipo).toBeDefined();
      const armada = SeccionSchema.parse(MAPEADORES[tipo](bloque, contexto));
      expect(comparable(armada), tipo).toEqual(comparable(seccionesDeMuestra[tipo] satisfies Seccion));
    }
    // Y la última versión las trae a las seis, en el orden en que se guardaron, después de las tres que tenía además de la portada.
    expect((await ultimaVersionDe(sitio)).secciones?.map((bloque) => bloque.blockType)).toEqual(["proposito", "marcas", "faq", ...TIPOS_NUEVOS]);
  });

  it("un bloque fuera del molde no se guarda", async () => {
    const { clienta, sitio, titular } = await sitioDeMarcaPersonal();
    const galeria = await bloqueDesde(seccionesDeMuestra.galeria, subirFotoDe(clienta));
    const secciones = await seccionesDe(sitio);

    const respuesta = await conElTipoFueraDelMolde("galeria", () => guardarBorrador(titular, sitio, { secciones: [...secciones, galeria] }), "marcaPersonal");

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([
      expect.objectContaining({ path: `secciones.${secciones.length}`, message: "«Galería» no se puede usar en este sitio." }),
    ]);
    expect((await ultimaVersionDe(sitio)).secciones?.map((bloque) => bloque.blockType)).toEqual(["portada", "proposito", "marcas", "faq"]);
  });

  it("los topes de cada texto nuevo valen en borrador", async () => {
    const { sitio, titular } = await sitioDeMarcaPersonal();
    const secciones = await seccionesDe(sitio);

    for (const tipo of TIPOS_NUEVOS) {
      // La sección llena hasta el tope, con un carácter de más en cada texto: cada uno da su error.
      const bloque = await bloqueDesde(seccionesMaximas[tipo], () => undefined);
      const lugar = secciones.length;
      // El material de la portada con giro lo arma Axs y el fixture lo lleva en `giro`, nulo: no hay texto que pasar de largo.
      const textos = conTopes(bloqueDe(tipo).fields, bloque, `secciones.${lugar}`).filter(
        (tope): tope is Extract<ConTope, { clase: "texto" }> => tope.clase === "texto" && !(tipo === "portada" && tope.ruta === `secciones.${lugar}.material`),
      );
      expect(textos.length, tipo).toBeGreaterThan(0);
      for (const tope of textos) ponerEn(bloque, tope.ruta.slice(`secciones.${lugar}.`.length), `${String(tope.valor)}x`);

      const respuesta = await conLosTiposEnElMolde("marcaPersonal", CON_LAS_NUEVAS, () =>
        guardarBorrador(titular, sitio, { secciones: [...secciones, bloque] }),
      );

      expect(respuesta.status, tipo).toBe(400);
      const errores = await erroresDe(respuesta);
      expect(
        errores.map((error) => `${error.path}: ${error.message}`).sort(),
        tipo,
      ).toEqual(
        [
          ...textos.map((tope) => `${tope.ruta}: Este texto admite hasta ${tope.maximo} caracteres.`),
          // El énfasis con un carácter de más ya no es una parte del título: dice las dos cosas.
          ...(tipo === "portada" ? [`secciones.${lugar}.enfasis: ${MENSAJE_DEL_ENFASIS}`] : []),
        ].sort(),
      );
    }
    expect((await ultimaVersionDe(sitio)).secciones?.map((bloque) => bloque.blockType)).toEqual(["portada", "proposito", "marcas", "faq"]);
  });

  it("y el fixture máximo, en su tope, se guarda", async () => {
    const { sitio, titular } = await sitioDeMarcaPersonal();
    const maximas: Record<string, unknown>[] = [];
    for (const tipo of TIPOS_NUEVOS) maximas.push(await bloqueDesde(seccionesMaximas[tipo], () => undefined));

    const respuesta = await conLosTiposEnElMolde("marcaPersonal", CON_LAS_NUEVAS, async () =>
      guardarBorrador(titular, sitio, { secciones: [...(await seccionesDe(sitio)), ...maximas] }),
    );

    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
  });
});

/** Pone `valor` en la ruta `a.0.b` de `datos`. */
function ponerEn(datos: Record<string, unknown>, ruta: string, valor: unknown): void {
  const partes = ruta.split(".");
  let actual: Record<string, unknown> = datos;
  for (const parte of partes.slice(0, -1)) actual = actual[parte] as Record<string, unknown>;
  actual[partes.at(-1)!] = valor;
}

describe("generacion", () => {
  it("generacion no la escribe una persona del cliente", async () => {
    const generacion = { nombre: "Rocío Villalba", marca: "Rocío por el Norte" };
    // En borrador: con `generacion`, la regla del texto de ejemplo compara con la plantilla, y el contenido mínimo repite
    // dos textos suyos (una marca y el WhatsApp de ejemplo). Este test mira solo quién escribe `generacion`.
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, { publicado: false, datos: { ...(await contenidoMinimoDeMarcaPersonal(clienta)), generacion } });
    const titular = await crearDuena(clienta);

    const respuesta = await guardarBorrador(titular, sitio, { nombre: "Otro nombre", generacion: { nombre: "Otra persona", marca: "Otra marca" } });

    expect(respuesta.status).toBe(200);
    const ultima = await ultimaVersionDe(sitio);
    // El resto del guardado sí pasó: solo `generacion` se quedó como estaba.
    expect(ultima.nombre).toBe("Otro nombre");
    expect(ultima.generacion).toMatchObject(generacion);
  });

  it("va oculto en el panel", () => {
    const campo = payload.collections["sitios"].config.fields.find((candidato) => "name" in candidato && candidato.name === "generacion");

    expect(campo).toMatchObject({ type: "group", admin: { hidden: true } });
  });
});

describe("el logo de la cabecera y los textos de precios", () => {
  /** El campo de los ajustes con ese camino (`cabecera.logo`). */
  function ajuste(camino: string): Field {
    let campos: Field[] = CAMPOS_DE_AJUSTES;
    let campo: Field | undefined;
    for (const nombre of camino.split(".")) {
      campo = campos.find((candidato) => "name" in candidato && candidato.name === nombre);
      if (!campo) throw new Error(`No hay un ajuste ${camino}`);
      campos = "fields" in campo ? campo.fields : [];
    }
    return campo!;
  }

  function seMuestraCon(camino: string, molde: string): boolean {
    const condicion = ajuste(camino).admin?.condition;
    if (!condicion) throw new Error(`${camino} no tiene condición`);
    return Boolean(condicion({ molde }, {}, {} as never));
  }

  it("el panel ofrece el logo a un molde genérico y a decants, y no a Sabrina", () => {
    // Los genéricos lo ofrecen siempre (D40); un molde a medida, solo si declara `ofreceLogo` (sección 14 del sitio de decants).
    expect(seMuestraCon("cabecera.logo", "marcaPersonal")).toBe(true);
    expect(seMuestraCon("cabecera.logo", "perfumes")).toBe(true);
    expect(seMuestraCon("cabecera.logo", "decants")).toBe(true);
    expect(seMuestraCon("cabecera.logo", "sabrina")).toBe(false);
    expect(seMuestraCon("cabecera.logo", "otro")).toBe(false);
  });

  it("el logo lo ofrece un molde a medida solo porque lo declara: no hay otra regla", async () => {
    // Quitar `ofreceLogo` de un molde a medida le quita el logo; ponérselo a Sabrina se lo da. Lo que el panel ofrece sale del molde.
    await conElMoldeCambiado("decants", { ofreceLogo: undefined }, () => {
      expect(seMuestraCon("cabecera.logo", "decants")).toBe(false);
    });
    await conElMoldeCambiado("sabrina", { ofreceLogo: true }, () => {
      expect(seMuestraCon("cabecera.logo", "sabrina")).toBe(true);
    });
  });

  it("los textos de precios se ofrecen solo si el molde ofrece propuestas", async () => {
    expect(seMuestraCon("textosDePrecios", "sabrina")).toBe(false);
    // El molde de marca personal ofrece las propuestas desde la tarea 14: sin ellas, vuelven a no ofrecerse.
    expect(seMuestraCon("textosDePrecios", "marcaPersonal")).toBe(true);
    await conElTipoFueraDelMolde("propuestas", () => {
      expect(seMuestraCon("textosDePrecios", "marcaPersonal")).toBe(false);
    }, "marcaPersonal");
  });

  it("el logo y los textos de precios no se piden en un sitio de Sabrina", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta);
    const titular = await crearDuena(clienta);

    const respuesta = await publicar(titular, sitio, { nombre: "Sin logo ni precios" });

    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
  });

  it("el molde de marca personal ofrece las propuestas, así que los textos de precios se piden al publicar", async () => {
    // Un borrador sin los textos (la fábrica los trae): se guarda, y publicarlo los pide.
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, { publicado: false, datos: { ...(await contenidoMinimoDeMarcaPersonal(clienta)), textosDePrecios: { desde: "", aConsultar: "", promocionHasta: "" } } });
    const titular = await crearDuena(clienta);

    const respuesta = await publicar(titular, sitio);

    expect(respuesta.status).toBe(400);
    expect((await erroresDe(respuesta)).map((error) => error.path).sort()).toEqual(["textosDePrecios.aConsultar", "textosDePrecios.desde", "textosDePrecios.promocionHasta"]);

    const conTextos = await publicar(titular, sitio, { textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" } });
    expect(conTextos.status, JSON.stringify(await conTextos.clone().json())).toBe(200);
  });

  it("el contrato trae el logo nulo y los textos vacíos", async () => {
    const clienta = await crearClienta();
    await crearSitio(clienta);

    const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": "192.0.2.77" } });

    expect(respuesta.status).toBe(200);
    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    expect(contenido.ajustes.molde).toBe("sabrina");
    expect(contenido.ajustes.cabecera.logo).toBeNull();
    expect(contenido.ajustes.textosDePrecios).toEqual({ desde: "", aConsultar: "", promocionHasta: "" });
  });

  it("el logo de un sitio de marca personal llega al contrato", async () => {
    const clienta = await crearClienta();
    const logo = await subirMedio(clienta, "Rocío por el Norte");
    await crearSitio(clienta, {
      datos: { ...(await contenidoMinimoDeMarcaPersonal(clienta)), cabecera: { boton: { texto: "Escribime", accion: { tipo: "whatsapp", mensaje: "Hola" } }, logo: logo.id } },
    });

    const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": "192.0.2.78" } });

    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    expect(contenido.ajustes.molde).toBe("marcaPersonal");
    expect(contenido.ajustes.cabecera.logo).toMatchObject({ url: expect.stringContaining("/medios/file/"), textoAlternativo: "Rocío por el Norte" });
  });
});

describe("adónde puede llevar una acción", () => {
  /** El destino de la acción del botón de la cabecera, tal como lo configura `sitios`. */
  function campoDelDestino(): Extract<Field, { type: "select" }> {
    let campos: Field[] = CAMPOS_DE_AJUSTES;
    for (const nombre of ["cabecera", "boton", "accion", "destino"]) {
      const campo = campos.find((candidato) => "name" in candidato && candidato.name === nombre);
      if (!campo) throw new Error(`No hay un campo ${nombre}`);
      if (nombre === "destino") {
        if (campo.type !== "select") throw new Error("destino no es un select");
        return campo;
      }
      campos = "fields" in campo ? campo.fields : [];
    }
    throw new Error("No hay destino");
  }

  /** Lo que «Lleva a» le ofrece a un documento de ese molde: lo que Payload le pasa al panel y usa al validar. */
  function ofrecidosA(molde: unknown): string[] {
    const campo = campoDelDestino();
    if (typeof campo.filterOptions !== "function") throw new Error("destino no filtra sus opciones");
    const opciones = campo.filterOptions({ data: { molde }, options: campo.options, req: {} as never, siblingData: {} });
    return opciones.map((opcion) => (typeof opcion === "string" ? opcion : opcion.value));
  }

  it("«Lleva a» ofrece solo las secciones del molde del sitio, sin dos «Portada»", () => {
    const deSabrina = ofrecidosA("sabrina");
    expect(deSabrina).toEqual([
      "faq", "testimonios", "sobreMi", "contacto", "marcas", "comoTrabajo", "proposito",
      "galeria", "enlaces", "cifras", "contenidos",
      "sabrinaHero", "sabrinaPilares", "sabrinaExperiencias", "sabrinaPack", "sabrinaReels",
    ]);
    expect(ofrecidosA("marcaPersonal")).toEqual(["faq", "testimonios", "sobreMi", "contacto", "marcas", "comoTrabajo", "proposito", "portada", "galeria", "enlaces", "cifras", "propuestas", "contenidos"]);
    expect(ofrecidosA(undefined)).toEqual([]);
    expect(ofrecidosA("otro")).toEqual([]);
    // Cada molde ve cada etiqueta una sola vez.
    for (const molde of ["sabrina", "marcaPersonal"]) {
      const etiquetas = ofrecidosA(molde).map((tipo) => ETIQUETAS_DE_TIPO[tipo as keyof typeof ETIQUETAS_DE_TIPO]);
      expect(new Set(etiquetas).size, molde).toBe(etiquetas.length);
    }
  });

  it("cuando el molde suma una sección, «Lleva a» también la ofrece", async () => {
    // Una que el molde de marca personal no ofrece nunca (el catálogo de productos es del molde de perfumes): así el test no
    // cambia cuando una tarea suma al molde la sección que le faltaba.
    expect(ofrecidosA("marcaPersonal")).not.toContain("catalogo");
    await conLosTiposEnElMolde("marcaPersonal", { catalogo: ["grilla"] }, () => {
      expect(ofrecidosA("marcaPersonal")).toContain("catalogo");
    });
  });

  it("publicar una acción que lleva a una sección fuera del molde se rechaza, en Sabrina y en marca personal", async () => {
    const casos = [
      { sitio: await (async () => { const clienta = await crearClienta(); return { clienta, sitio: await crearSitio(clienta) }; })(), destino: "portada" },
      { sitio: await (async () => { const clienta = await crearClienta(); return { clienta, sitio: await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) }) }; })(), destino: "sabrinaHero" },
    ];
    for (const { sitio: { clienta, sitio }, destino } of casos) {
      const titular = await crearDuena(clienta);
      const antes = await estadoDe(sitio);

      const respuesta = await publicar(titular, sitio, {
        cabecera: { boton: { texto: "Escribime", accion: { tipo: "seccion", destino } } },
      });

      // Lo rechaza la regla de las acciones hacia secciones: una sección fuera del molde no puede estar en el sitio (la
      // regla 1 no la deja guardar), así que nunca está visible. La validación del `select` con `filterOptions` es la
      // segunda barrera de Payload, que no llega a correr.
      expect(respuesta.status, destino).toBe(400);
      expect(await erroresDe(respuesta), destino).toEqual([
        expect.objectContaining({ path: "cabecera.boton.accion", message: "El botón lleva a «Portada», que no está visible en el sitio." }),
      ]);
      expect(await estadoDe(sitio), destino).toEqual(antes);
    }
  });

  it("y una que lleva a una sección del molde, visible, se publica (control)", async () => {
    const { sitio, titular } = await sitioDeMarcaPersonal();

    const respuesta = await publicar(titular, sitio, { cabecera: { boton: { texto: "Escribime", accion: { tipo: "seccion", destino: "faq" } } } });

    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
  });
});
