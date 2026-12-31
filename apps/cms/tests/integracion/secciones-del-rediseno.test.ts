import { sql } from "@payloadcms/db-postgres";
import type { Condition, Field, GroupField } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import {
  ContenidoDeSitioSchema,
  MOLDES,
  SeccionDeEnlacesSchema,
  TEXTOS_DE_PARTIDA_DE_LA_PASARELA,
  TEXTOS_DE_PARTIDA_DEL_CATALOGO,
  type ContenidoDeSitio,
  type Molde,
  type SeccionDe,
} from "@axs/cms-client";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { BLOQUES } from "@/secciones/bloques";
import { MENSAJE_DE_LA_PASARELA_SIN_VITRINA } from "@/secciones/reglas/publicacion";
import {
  contenidoMinimoDeDecants,
  contenidoMinimoDeMarcaPersonal,
  crearClienta,
  crearDuena,
  crearProducto,
  crearSitio,
  obtenerPayloadDeTest,
  peticionDeSistema,
  subirMedio,
} from "../soporte/fabricas";
import { erroresDe, esperarRechazo, guardarBorrador, publicar, seccionesDe, type Seccion } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { conElMoldeCambiado } from "../soporte/moldeSinTipo";

/**
 * Los campos nuevos de las cuatro secciones del rediseño (tarea 4 del rediseño de los sitios, DP13 a DP15): los once textos de la
 * vitrina y la ayuda del catálogo, la bajada y los cinco textos de la pasarela de giros, las medidas de «Qué es un decant» y la foto
 * de los enlaces «Con foto», y la regla que pide un catálogo en vitrina a una pasarela de giros. Ningún molde de hoy ofrece las
 * variantes nuevas (decants las suma en la tarea 5): los tests se las suman al de decants mientras corren. Cada test crea sus datos.
 */

const MENSAJE_AYUDA_A_MEDIAS = "Completá el título, el texto y el botón de la ayuda, o dejalos los tres vacíos.";
const CONSULTA = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?" };
const TEXTOS_DE_LA_PASARELA = { consultar: "Consultar", anterior: "Anterior", siguiente: "Siguiente" };
/** Los textos del catálogo que no traen un valor de partida: los que el panel pide siempre. Los de la vitrina nacen con el suyo. */
const TEXTOS_DEL_CATALOGO = { todos: "Todos", verMas: "Ver más", sinResultados: "Nada con ese filtro", consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" };
const MATERIALES = ["afnan-9pm", "rasasi-hawas-ice"];

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El molde de decants ofreciendo además la vitrina, los giros y los enlaces con foto (los ofrece desde la tarea 5). */
function conLasVariantesNuevas<T>(accion: () => Promise<T> | T, cambio: Partial<Molde> = {}): Promise<T> {
  const original = MOLDES.decants;
  return conElMoldeCambiado(
    "decants",
    {
      tipos: {
        ...original.tipos,
        catalogo: [...(original.tipos.catalogo ?? []), "vitrina"],
        pasarelaDeProductos: [...(original.tipos.pasarelaDeProductos ?? []), "giros"],
        enlaces: [...(original.tipos.enlaces ?? []), "conFoto"],
      } as Molde["tipos"],
      ...cambio,
    },
    accion,
  );
}

function catalogo(variante = "vitrina", extra: Seccion = {}): Seccion {
  return { blockType: "catalogo", variante, visible: true, titulo: "Los perfumes", ...CONSULTA, ...extra, textos: { ...TEXTOS_DEL_CATALOGO, ...(extra["textos"] as Seccion | undefined) } };
}

function pasarela(productos: readonly Pick<Producto, "id">[], variante = "giros", extra: Seccion = {}): Seccion {
  return {
    blockType: "pasarelaDeProductos",
    variante,
    visible: true,
    titulo: "Los cinco de la casa",
    diapositivas: productos.map((producto, i) => ({ producto: producto.id, material: MATERIALES[i] })),
    ...CONSULTA,
    textos: TEXTOS_DE_LA_PASARELA,
    ...extra,
  };
}

/** Un sitio de decants: lo del contenido mínimo y, después, las secciones del test. Lo crea el sistema (Axs). Por defecto publicado. */
async function sitioDeDecants(clienta: Clienta, secciones: Seccion[], publicado = true, datos: Seccion = {}): Promise<Sitio> {
  const base = await contenidoMinimoDeDecants(clienta);
  return crearSitio(clienta, { publicado, datos: { ...base, secciones: [...(base["secciones"] as Seccion[]), ...secciones], ...datos } });
}

async function dosProductos(clienta: Clienta): Promise<Producto[]> {
  return [await crearProducto(clienta, { nombre: "Afnan 9pm" }), await crearProducto(clienta, { nombre: "Asad Bourbon" })];
}

function ipNueva(): string {
  contador += 1;
  return `198.18.3.${contador % 250}`;
}

/** Lo publicado, como lo pide el sitio. */
async function contenidoPublicado(clienta: Clienta): Promise<ContenidoDeSitio> {
  const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } });
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

function seccionDe<T extends "catalogo" | "pasarelaDeProductos" | "decantsQueEs" | "enlaces">(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> {
  const encontrada = contenido.secciones.find((candidata): candidata is SeccionDe<T> => candidata.tipo === tipo);
  if (!encontrada) throw new Error(`Lo publicado no trae «${tipo}»`);
  return encontrada;
}

/** El lugar de la sección de ese tipo en lo guardado. */
async function lugarDe(sitio: Sitio, tipo: string): Promise<number> {
  const lugar = (await seccionesDe(sitio)).findIndex((bloque) => bloque["blockType"] === tipo);
  expect(lugar, tipo).toBeGreaterThanOrEqual(0);
  return lugar;
}

/** El bloque de Payload de ese tipo, de la configuración. */
function bloqueDe(slug: string) {
  const bloque = BLOQUES.find((candidato) => candidato.slug === slug);
  if (!bloque) throw new Error(`No hay bloque «${slug}»`);
  return bloque;
}

function campoDe(campos: Field[], nombre: string): Field & { name: string } {
  const campo = campos.find((candidato): candidato is Field & { name: string } => "name" in candidato && candidato.name === nombre);
  if (!campo) throw new Error(`No hay campo «${nombre}»`);
  return campo;
}

function textosDe(slug: string): Field[] {
  return (campoDe(bloqueDe(slug).fields, "textos") as GroupField).fields;
}

/** La condición de un campo, evaluada como la evalúa Payload: con el bloque que lo contiene. */
function seVe(campo: Field, variante: string): boolean {
  const condicion = (campo as { admin?: { condition?: Condition } }).admin?.condition;
  if (condicion === undefined) return true;
  return Boolean(condicion({}, { variante }, { blockData: { variante }, operation: "update", path: [], user: undefined } as never));
}

const TEXTOS_DE_LA_VITRINA = ["verLaFicha", "presentacion", "piramide", "botellaEnUso", "salidaCuando", "corazonCuando", "fondoCuando", "fuenteDeLaPiramide", "botellaAyuda", "mensajeQueSeAbre", "etiquetaLeyenda", "contador", "contadorDeUno"] as const;
/** Los textos que eran del número de botella: ya no se ven en el panel. */
const TEXTOS_DEL_NUMERO_DE_BOTELLA = ["botella", "botellaEnUso", "botellaAyuda", "etiquetaLeyenda"] as const;
const TEXTOS_DE_LOS_GIROS = ["pausar", "seguir", "verElGiro", "verLaFicha", "indice"] as const;

describe("los campos del catálogo: se ven solo en la vitrina, con su texto de partida y sus topes", () => {
  it("los nueve textos de la vitrina y la ayuda se ven con ella y no en las demás variantes; los de siempre, en todas", () => {
    const textos = textosDe("catalogo");
    for (const nombre of TEXTOS_DE_LA_VITRINA.filter((nombre) => !TEXTOS_DEL_NUMERO_DE_BOTELLA.includes(nombre as never))) {
      const campo = campoDe(textos, nombre);
      expect(seVe(campo, "vitrina"), nombre).toBe(true);
      expect(seVe(campo, "grilla"), nombre).toBe(false);
      expect(seVe(campo, "lista"), nombre).toBe(false);
    }
    for (const nombre of ["todos", "verMas", "sinResultados", "consultar", "paraCuando", "prueba"]) {
      expect([seVe(campoDe(textos, nombre), "grilla"), seVe(campoDe(textos, nombre), "vitrina")], nombre).toEqual([true, true]);
    }
    const ayuda = campoDe(bloqueDe("catalogo").fields, "ayuda");
    expect([seVe(ayuda, "vitrina"), seVe(ayuda, "grilla")]).toEqual([true, false]);
  });

  it("los cuatro textos del número de botella no se ven en ninguna variante (D29): siguen en la colección, sin uso", () => {
    const textos = textosDe("catalogo");
    for (const nombre of TEXTOS_DEL_NUMERO_DE_BOTELLA) {
      const campo = campoDe(textos, nombre);
      for (const variante of ["vitrina", "grilla", "lista"]) expect(seVe(campo, variante), `${nombre} en ${variante}`).toBe(false);
    }
  });

  it("cada texto de la vitrina nace con el de partida, es obligatorio salvo la fuente y la leyenda, y tiene su tope (DP13)", async () => {
    const topes: Record<(typeof TEXTOS_DE_LA_VITRINA)[number], number> = {
      verLaFicha: 24,
      presentacion: 24,
      piramide: 24,
      botellaEnUso: 24,
      salidaCuando: 40,
      corazonCuando: 40,
      fondoCuando: 40,
      fuenteDeLaPiramide: 60,
      botellaAyuda: 120,
      mensajeQueSeAbre: 60,
      etiquetaLeyenda: 80,
      contador: 40,
      contadorDeUno: 40,
    };
    // Los que cambian con el molde del sitio del espacio (el contador dice «productos» en comercios) nacen de una función; en el espacio
    // de Axs, sin sitio, el de siempre.
    const req = await peticionDeSistema();
    for (const nombre of TEXTOS_DE_LA_VITRINA) {
      const campo = campoDe(textosDe("catalogo"), nombre) as Field & { required?: boolean; maxLength?: number; defaultValue?: unknown };
      const nacido = typeof campo.defaultValue === "function" ? await campo.defaultValue({ req, user: null, locale: undefined }) : campo.defaultValue;
      expect(nacido, nombre).toBe(TEXTOS_DE_PARTIDA_DEL_CATALOGO[nombre]);
      expect(campo.maxLength, nombre).toBe(topes[nombre]);
      expect(campo.required, nombre).toBe(nombre !== "fuenteDeLaPiramide" && nombre !== "etiquetaLeyenda");
    }
  });

  it("la ayuda lleva título (60), texto (160) y botón (28), todos opcionales por sí solos", () => {
    const ayuda = campoDe(bloqueDe("catalogo").fields, "ayuda") as GroupField;
    expect(ayuda.fields.map((campo) => [(campo as { name: string }).name, (campo as { maxLength?: number }).maxLength, (campo as { required?: boolean }).required ?? false])).toEqual([
      ["titulo", 60, false],
      ["texto", 160, false],
      ["boton", 28, false],
    ]);
  });
});

describe("los campos de la pasarela, de «Qué es un decant» y de los enlaces", () => {
  it("la bajada y los cinco textos de la pasarela se ven solo con los giros, con su texto de partida y sus topes", () => {
    const bajada = campoDe(bloqueDe("pasarelaDeProductos").fields, "bajada") as Field & { maxLength?: number; required?: boolean };
    expect([seVe(bajada, "giros"), seVe(bajada, "escenario"), bajada.maxLength, bajada.required ?? false]).toEqual([true, false, 140, false]);
    const topes = { pausar: 24, seguir: 24, verElGiro: 24, verLaFicha: 24, indice: 40 };
    for (const nombre of TEXTOS_DE_LOS_GIROS) {
      const campo = campoDe(textosDe("pasarelaDeProductos"), nombre) as Field & { maxLength?: number; defaultValue?: unknown; required?: boolean };
      expect([seVe(campo, "giros"), seVe(campo, "escenario")], nombre).toEqual([true, false]);
      expect([campo.defaultValue, campo.maxLength, campo.required], nombre).toEqual([TEXTOS_DE_PARTIDA_DE_LA_PASARELA[nombre], topes[nombre], true]);
    }
    for (const nombre of ["consultar", "anterior", "siguiente"]) expect(seVe(campoDe(textosDe("pasarelaDeProductos"), nombre), "escenario"), nombre).toBe(true);
  });

  it("las medidas de «Qué es» son una lista de hasta tres con cifra (8) y rótulo (40) obligatorios", () => {
    const medidas = campoDe(bloqueDe("decantsQueEs").fields, "medidas") as Field & { maxRows?: number; fields: Field[] };
    expect(medidas.maxRows).toBe(3);
    expect(medidas.fields.filter((campo) => (campo as { name: string }).name !== "id").map((campo) => [(campo as { name: string }).name, (campo as { maxLength?: number }).maxLength, (campo as { required?: boolean }).required])).toEqual([
      ["cifra", 8, true],
      ["rotulo", 40, true],
    ]);
  });

  it("la foto de los enlaces se ve solo en «Con foto» y no es obligatoria por sí sola", () => {
    const imagen = campoDe(bloqueDe("enlaces").fields, "imagen") as Field & { required?: boolean; relationTo?: string };
    expect([seVe(imagen, "conFoto"), seVe(imagen, "lista"), seVe(imagen, "columnas"), imagen.required ?? false, imagen.relationTo]).toEqual([true, false, false, false, "medios"]);
  });
});

describe("lo que llega del catálogo", () => {
  it("un catálogo grilla llega con la ayuda nula y los textos nuevos con su valor por defecto", async () => {
    const clienta = await crearClienta();
    await crearProducto(clienta);
    await sitioDeDecants(clienta, [catalogo("grilla")]);

    const publicado = seccionDe(await contenidoPublicado(clienta), "catalogo");

    expect(publicado.variante).toBe("grilla");
    expect(publicado.ayuda).toBeNull();
    expect(publicado.textos).toMatchObject(TEXTOS_DE_PARTIDA_DEL_CATALOGO);
  });

  it("una vitrina con la ayuda completa la entrega, y con los textos que escribió el cliente", async () => {
    await conLasVariantesNuevas(async () => {
      const clienta = await crearClienta();
      await crearProducto(clienta);
      await sitioDeDecants(clienta, [
        catalogo("vitrina", {
          ayuda: { titulo: "¿No sabés por cuál empezar?", texto: "Contanos para cuándo lo querés.", boton: "Escribinos" },
          textos: { piramide: "La pirámide" },
        }),
      ]);

      const publicado = seccionDe(await contenidoPublicado(clienta), "catalogo");

      expect(publicado.ayuda).toEqual({ titulo: "¿No sabés por cuál empezar?", texto: "Contanos para cuándo lo querés.", boton: "Escribinos" });
      expect(publicado.textos.piramide).toBe("La pirámide");
      expect(publicado.textos.verLaFicha).toBe("Ver la ficha");
    });
  });

  it("una ayuda sin nada cargado llega nula", async () => {
    await conLasVariantesNuevas(async () => {
      const clienta = await crearClienta();
      await crearProducto(clienta);
      await sitioDeDecants(clienta, [catalogo("vitrina", { ayuda: { titulo: "", texto: "", boton: "" } })]);

      expect(seccionDe(await contenidoPublicado(clienta), "catalogo").ayuda).toBeNull();
    });
  });

  it("una ayuda guardada con otra variante no llega: el panel no la muestra", async () => {
    await conLasVariantesNuevas(async () => {
      const clienta = await crearClienta();
      await crearProducto(clienta);
      await sitioDeDecants(clienta, [catalogo("grilla", { ayuda: { titulo: "Título", texto: "Texto", boton: "Botón" } })]);

      expect(seccionDe(await contenidoPublicado(clienta), "catalogo").ayuda).toBeNull();
    });
  });

  it("una ayuda a medias no se publica y dice qué falta; sin nada o completa, sí", async () => {
    await conLasVariantesNuevas(async () => {
      const clienta = await crearClienta();
      const titular = await crearDuena(clienta);
      await crearProducto(clienta);
      const sitio = await sitioDeDecants(clienta, [catalogo("vitrina")], false);
      const lugar = await lugarDe(sitio, "catalogo");
      const conAyuda = async (ayuda: Seccion) => (await seccionesDe(sitio)).map((bloque) => (bloque["blockType"] === "catalogo" ? { ...bloque, ayuda } : bloque));

      const aMedias = await publicar(titular, sitio, { secciones: await conAyuda({ titulo: "¿No sabés por cuál empezar?", texto: "Contanos." }) });
      expect(aMedias.status).toBe(400);
      expect((await erroresDe(aMedias)).map(({ path, message }) => ({ path, message }))).toEqual([{ path: `secciones.${lugar}.ayuda.boton`, message: MENSAJE_AYUDA_A_MEDIAS }]);
      const completa = await publicar(titular, sitio, { secciones: await conAyuda({ titulo: "¿No sabés?", texto: "Contanos.", boton: "Escribinos" }) });
      expect(completa.status, await completa.clone().text()).toBe(200);
      const vacia = await publicar(titular, sitio, { secciones: await conAyuda({ titulo: "", texto: "", boton: "" }) });
      expect(vacia.status, await vacia.clone().text()).toBe(200);
    });
  });

  it("la fuente de la pirámide puede quedar vacía y llega vacía; un texto de más de su tope no se publica", async () => {
    await conLasVariantesNuevas(async () => {
      const clienta = await crearClienta();
      const titular = await crearDuena(clienta);
      await crearProducto(clienta);
      const sitio = await sitioDeDecants(clienta, [catalogo("vitrina")], false);
      const lugar = await lugarDe(sitio, "catalogo");
      const conTextos = async (textos: Seccion) =>
        (await seccionesDe(sitio)).map((bloque) => (bloque["blockType"] === "catalogo" ? { ...bloque, textos: { ...(bloque["textos"] as Seccion), ...textos } } : bloque));

      const vacios = await publicar(titular, sitio, { secciones: await conTextos({ fuenteDeLaPiramide: "" }) });
      expect(vacios.status, await vacios.clone().text()).toBe(200);
      const publicado = seccionDe(await contenidoPublicado(clienta), "catalogo");
      expect(publicado.textos.fuenteDeLaPiramide).toBe("");

      const largo = await publicar(titular, sitio, { secciones: await conTextos({ mensajeQueSeAbre: "a".repeat(61) }) });
      expect(largo.status).toBe(400);
      expect((await erroresDe(largo)).map((error) => error.path)).toContain(`secciones.${lugar}.textos.mensajeQueSeAbre`);
    });
  });

  it("el contador tiene que llevar {n}, y llega con lo que escribió el cliente; el singular va sin marcador (ronda 1 de la tarea 10)", async () => {
    await conLasVariantesNuevas(async () => {
      const clienta = await crearClienta();
      const titular = await crearDuena(clienta);
      await crearProducto(clienta);
      const sitio = await sitioDeDecants(clienta, [catalogo("vitrina")], false);
      const lugar = await lugarDe(sitio, "catalogo");
      const conTextos = async (textos: Seccion) =>
        (await seccionesDe(sitio)).map((bloque) => (bloque["blockType"] === "catalogo" ? { ...bloque, textos: { ...(bloque["textos"] as Seccion), ...textos } } : bloque));

      const sinMarcador = await publicar(titular, sitio, { secciones: await conTextos({ contador: "Se ven varios perfumes" }) });
      expect(sinMarcador.status).toBe(400);
      expect(await erroresDe(sinMarcador)).toContainEqual(
        expect.objectContaining({ path: `secciones.${lugar}.textos.contador`, message: "Tiene que incluir {n}, el lugar donde va la cantidad de perfumes. Por ejemplo: Se ven {n} perfumes" }),
      );

      const bien = await publicar(titular, sitio, { secciones: await conTextos({ contador: "Hay {n} para probar", contadorDeUno: "Hay uno para probar" }) });
      expect(bien.status, await bien.clone().text()).toBe(200);
      const publicado = seccionDe(await contenidoPublicado(clienta), "catalogo");
      expect([publicado.textos.contador, publicado.textos.contadorDeUno]).toEqual(["Hay {n} para probar", "Hay uno para probar"]);
    });
  });

  it("un texto obligatorio de la vitrina vacío no se publica, pero en una grilla no lo pide nadie", async () => {
    await conLasVariantesNuevas(async () => {
      const clienta = await crearClienta();
      const titular = await crearDuena(clienta);
      await crearProducto(clienta);
      const sitio = await sitioDeDecants(clienta, [catalogo("vitrina")], false);
      const lugar = await lugarDe(sitio, "catalogo");
      const conPiramide = async (piramide: string, variante: string) =>
        (await seccionesDe(sitio)).map((bloque) => (bloque["blockType"] === "catalogo" ? { ...bloque, variante, textos: { ...(bloque["textos"] as Seccion), piramide } } : bloque));

      const vitrina = await publicar(titular, sitio, { secciones: await conPiramide("", "vitrina") });
      expect(vitrina.status).toBe(400);
      expect((await erroresDe(vitrina)).map((error) => error.path)).toContain(`secciones.${lugar}.textos.piramide`);

      const grilla = await publicar(titular, sitio, { secciones: await conPiramide("", "grilla") });
      expect(grilla.status, await grilla.clone().text()).toBe(200);
    });
  });
});

describe("lo que llega de la pasarela de giros", () => {
  it("con los giros llega la bajada y los cinco textos; con escenario la bajada llega nula aunque esté guardada", async () => {
    await conLasVariantesNuevas(async () => {
      const clienta = await crearClienta();
      const productos = await dosProductos(clienta);
      await sitioDeDecants(clienta, [catalogo("vitrina"), pasarela(productos, "giros", { bajada: "Cinco del catálogo, con sus notas a la vista." })]);
      const giros = seccionDe(await contenidoPublicado(clienta), "pasarelaDeProductos");

      expect(giros.variante).toBe("giros");
      expect(giros.bajada).toBe("Cinco del catálogo, con sus notas a la vista.");
      expect(giros.textos).toMatchObject(TEXTOS_DE_PARTIDA_DE_LA_PASARELA);

      const otra = await crearClienta();
      const otros = await dosProductos(otra);
      await sitioDeDecants(otra, [pasarela(otros, "escenario", { bajada: "No se ve." })]);
      const escenario = seccionDe(await contenidoPublicado(otra), "pasarelaDeProductos");
      expect(escenario.bajada).toBeNull();
      expect(escenario.textos).toMatchObject(TEXTOS_DE_PARTIDA_DE_LA_PASARELA);
    });
  });

  it("una bajada vacía o de solo espacios llega nula, y una de más de 140 caracteres no se publica", async () => {
    await conLasVariantesNuevas(async () => {
      const clienta = await crearClienta();
      const titular = await crearDuena(clienta);
      const productos = await dosProductos(clienta);
      const sitio = await sitioDeDecants(clienta, [catalogo("vitrina"), pasarela(productos)], false);
      const lugar = await lugarDe(sitio, "pasarelaDeProductos");
      const conBajada = async (bajada: string) => (await seccionesDe(sitio)).map((bloque) => (bloque["blockType"] === "pasarelaDeProductos" ? { ...bloque, bajada } : bloque));

      const espacios = await publicar(titular, sitio, { secciones: await conBajada("   ") });
      expect(espacios.status, await espacios.clone().text()).toBe(200);
      expect(seccionDe(await contenidoPublicado(clienta), "pasarelaDeProductos").bajada).toBeNull();

      const larga = await publicar(titular, sitio, { secciones: await conBajada("a".repeat(141)) });
      expect(larga.status).toBe(400);
      expect((await erroresDe(larga)).map((error) => error.path)).toContain(`secciones.${lugar}.bajada`);
    });
  });
});

describe("la pasarela de giros pide un catálogo en vitrina (DP15)", () => {
  async function publicarCon(secciones: (productos: Producto[]) => Seccion[]): Promise<{ sitio: Sitio; titular: Awaited<ReturnType<typeof crearDuena>>; productos: Producto[] }> {
    const clienta = await crearClienta();
    const productos = await dosProductos(clienta);
    const sitio = await sitioDeDecants(clienta, secciones(productos), false);
    return { sitio, titular: await crearDuena(clienta), productos };
  }

  it("una pasarela giros visible sin catálogo vitrina visible no se publica: el mensaje va en la pasarela", async () => {
    await conLasVariantesNuevas(async () => {
      const { sitio, titular } = await publicarCon((productos) => [catalogo("grilla"), pasarela(productos)]);
      const lugar = await lugarDe(sitio, "pasarelaDeProductos");

      await esperarRechazo(sitio, () => publicar(titular, sitio), [{ path: `secciones.${lugar}`, message: MENSAJE_DE_LA_PASARELA_SIN_VITRINA }]);
    });
  });

  it("con el catálogo en vitrina oculto tampoco", async () => {
    await conLasVariantesNuevas(async () => {
      const { sitio, titular } = await publicarCon((productos) => [catalogo("vitrina", { visible: false }), pasarela(productos)]);
      const lugar = await lugarDe(sitio, "pasarelaDeProductos");

      await esperarRechazo(sitio, () => publicar(titular, sitio), [{ path: `secciones.${lugar}`, message: MENSAJE_DE_LA_PASARELA_SIN_VITRINA }]);
    });
  });

  it("con el catálogo en vitrina visible, sí", async () => {
    await conLasVariantesNuevas(async () => {
      const { sitio, titular } = await publicarCon((productos) => [catalogo("vitrina"), pasarela(productos)]);

      const respuesta = await publicar(titular, sitio);

      expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    });
  });

  it("con la pasarela oculta, sí: no hay fichas que abrir", async () => {
    await conLasVariantesNuevas(async () => {
      const { sitio, titular } = await publicarCon((productos) => [catalogo("grilla"), pasarela(productos, "giros", { visible: false })]);

      const respuesta = await publicar(titular, sitio);

      expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    });
  });

  it("una pasarela escenario no la pide", async () => {
    await conLasVariantesNuevas(async () => {
      const { sitio, titular } = await publicarCon((productos) => [catalogo("grilla"), pasarela(productos, "escenario")]);

      const respuesta = await publicar(titular, sitio);

      expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    });
  });
});

describe("el ancla de cada perfume llega en el producto, la misma en toda sección (I1 de la ronda 1)", () => {
  /** Tres perfumes del cliente: dos con la misma casa y el mismo nombre (el de id más bajo primero) y uno distinto. */
  async function conRepetidos(clienta: Clienta): Promise<{ bajo: Producto; alto: Producto; otro: Producto }> {
    const bajo = await crearProducto(clienta, { nombre: "9pm", casa: "Afnan" });
    const alto = await crearProducto(clienta, { nombre: "9pm", casa: "Afnan" });
    const otro = await crearProducto(clienta, { nombre: "Asad Bourbon", casa: "Lattafa" });
    return { bajo, alto, otro };
  }

  function anclasDelCatalogo(contenido: ContenidoDeSitio): Record<number, string> {
    return Object.fromEntries(seccionDe(contenido, "catalogo").productos.map((producto) => [producto.id, producto.ancla]));
  }

  it("el de id más bajo se queda con el ancla sin sufijo y el otro suma su id, sin importar el orden del panel", async () => {
    const clienta = await crearClienta();
    const { bajo, alto, otro } = await conRepetidos(clienta);
    await sitioDeDecants(clienta, [catalogo("grilla")]);
    const delante = anclasDelCatalogo(await contenidoPublicado(clienta));

    // El cliente pone el repetido de id más alto primero en el panel.
    await payload.db.drizzle.execute(sql`UPDATE productos SET _order = '0' WHERE id = ${alto.id}`);
    const reordenado = await contenidoPublicado(clienta);
    const despues = anclasDelCatalogo(reordenado);

    expect(seccionDe(reordenado, "catalogo").productos[0]?.id, "el repetido de id más alto quedó primero").toBe(alto.id);

    expect(delante).toEqual({ [bajo.id]: "afnan-9pm", [alto.id]: `afnan-9pm-${alto.id}`, [otro.id]: "lattafa-asad-bourbon" });
    expect(despues).toEqual(delante);
  });

  it("desactivar el repetido de id más bajo no cambia el ancla del otro, aunque el desactivado no se vea", async () => {
    const clienta = await crearClienta();
    const { bajo, alto } = await conRepetidos(clienta);
    await sitioDeDecants(clienta, [catalogo("grilla")]);
    const antes = anclasDelCatalogo(await contenidoPublicado(clienta));

    await payload.update({ collection: "productos", id: bajo.id, data: { activo: false }, overrideAccess: true, depth: 0 });
    const despues = anclasDelCatalogo(await contenidoPublicado(clienta));

    expect(antes[alto.id]).toBe(`afnan-9pm-${alto.id}`);
    expect(despues[bajo.id]).toBeUndefined();
    expect(despues[alto.id]).toBe(antes[alto.id]);
  });

  it("la pasarela y el catálogo en vitrina entregan la misma ancla del mismo perfume, aunque la pasarela no traiga al repetido de id más bajo", async () => {
    await conLasVariantesNuevas(async () => {
      const clienta = await crearClienta();
      const { alto, otro } = await conRepetidos(clienta);
      await sitioDeDecants(clienta, [catalogo("vitrina"), pasarela([alto, otro])]);

      const contenido = await contenidoPublicado(clienta);

      const delCatalogo = anclasDelCatalogo(contenido);
      const enLaPasarela = Object.fromEntries(seccionDe(contenido, "pasarelaDeProductos").diapositivas.map(({ producto }) => [producto.id, producto.ancla]));
      expect(enLaPasarela).toEqual({ [alto.id]: `afnan-9pm-${alto.id}`, [otro.id]: "lattafa-asad-bourbon" });
      for (const [id, ancla] of Object.entries(enLaPasarela)) expect(delCatalogo[Number(id)], id).toBe(ancla);
    });
  });
});

describe("las medidas de «Qué es un decant»", () => {
  const MEDIDAS = [
    { cifra: "5 ml", rotulo: "Decant" },
    { cifra: "10 ml", rotulo: "Decant" },
    { cifra: "100 ml", rotulo: "Frasco cerrado" },
  ];

  async function sitioConMedidas(medidas: Seccion[]): Promise<{ clienta: Clienta; sitio: Sitio; titular: Awaited<ReturnType<typeof crearDuena>> }> {
    const clienta = await crearClienta();
    const base = await contenidoMinimoDeDecants(clienta);
    const secciones = (base["secciones"] as Seccion[]).map((seccion) => (seccion["blockType"] === "decantsQueEs" ? { ...seccion, medidas } : seccion));
    const sitio = await crearSitio(clienta, { publicado: false, datos: { ...base, secciones } });
    return { clienta, sitio, titular: await crearDuena(clienta) };
  }

  it("llegan en su orden, y un «Qué es» sin medidas llega con la lista vacía", async () => {
    const { clienta, sitio, titular } = await sitioConMedidas(MEDIDAS);
    const respuesta = await conElMoldeCambiado("decants", { minimoDeVisibles: 3 }, () => publicar(titular, sitio));
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    expect(seccionDe(await contenidoPublicado(clienta), "decantsQueEs").medidas).toEqual(MEDIDAS);

    const otra = await sitioConMedidas([]);
    const publicada = await conElMoldeCambiado("decants", { minimoDeVisibles: 3 }, () => publicar(otra.titular, otra.sitio));
    expect(publicada.status, await publicada.clone().text()).toBe(200);
    expect(seccionDe(await contenidoPublicado(otra.clienta), "decantsQueEs").medidas).toEqual([]);
  });

  it("Qué es no guarda cuatro medidas", async () => {
    const { sitio, titular } = await sitioConMedidas(MEDIDAS);
    const lugar = await lugarDe(sitio, "decantsQueEs");
    const secciones = (await seccionesDe(sitio)).map((bloque) => (bloque["blockType"] === "decantsQueEs" ? { ...bloque, medidas: [...MEDIDAS, { cifra: "50 ml", rotulo: "Frasco" }] } : bloque));

    const respuesta = await conElMoldeCambiado("decants", { minimoDeVisibles: 3 }, () => publicar(titular, sitio, { secciones }));

    expect(respuesta.status).toBe(400);
    expect((await erroresDe(respuesta)).map((error) => error.path)).toContain(`secciones.${lugar}.medidas`);
  });

  it("una cifra de más de ocho caracteres o una medida sin rótulo no se publican", async () => {
    const { sitio, titular } = await sitioConMedidas(MEDIDAS);
    const lugar = await lugarDe(sitio, "decantsQueEs");
    const con = async (medidas: Seccion[]) => (await seccionesDe(sitio)).map((bloque) => (bloque["blockType"] === "decantsQueEs" ? { ...bloque, medidas } : bloque));

    const larga = await conElMoldeCambiado("decants", { minimoDeVisibles: 3 }, async () => publicar(titular, sitio, { secciones: await con([{ cifra: "123456789", rotulo: "Decant" }]) }));
    expect(larga.status).toBe(400);
    expect((await erroresDe(larga)).map((error) => error.path)).toContain(`secciones.${lugar}.medidas.0.cifra`);

    const sinRotulo = await conElMoldeCambiado("decants", { minimoDeVisibles: 3 }, async () => publicar(titular, sitio, { secciones: await con([{ cifra: "5 ml", rotulo: "" }]) }));
    expect(sinRotulo.status).toBe(400);
    expect((await erroresDe(sinRotulo)).map((error) => error.path)).toContain(`secciones.${lugar}.medidas.0.rotulo`);
  });
});

describe("la foto de los enlaces «Con foto»", () => {
  const LISTA_DE_ENLACES = [{ texto: "Escribinos por WhatsApp", icono: "whatsapp-logo", accion: { tipo: "whatsapp", mensaje: null }, destacado: true }];

  function enlaces(variante: string, extra: Seccion = {}): Seccion {
    return { blockType: "enlaces", variante, visible: true, titulo: "Dónde encontrarnos", enlaces: LISTA_DE_ENLACES, ...extra };
  }

  async function sitioConEnlaces(seccion: Seccion): Promise<{ clienta: Clienta; sitio: Sitio; titular: Awaited<ReturnType<typeof crearDuena>> }> {
    const clienta = await crearClienta();
    const base = await contenidoMinimoDeDecants(clienta);
    const sitio = await crearSitio(clienta, { publicado: false, datos: { ...base, secciones: [...(base["secciones"] as Seccion[]), seccion] } });
    return { clienta, sitio, titular: await crearDuena(clienta) };
  }

  it("enlaces conFoto sin foto no se publica; lista sin foto, sí", async () => {
    await conLasVariantesNuevas(async () => {
      const { sitio, titular } = await sitioConEnlaces(enlaces("conFoto"));
      const lugar = await lugarDe(sitio, "enlaces");

      await esperarRechazo(sitio, () => publicar(titular, sitio), [{ path: `secciones.${lugar}.imagen`, message: "Falta la foto en «Enlaces»." }]);

      const lista = await sitioConEnlaces(enlaces("lista"));
      const respuesta = await publicar(lista.titular, lista.sitio);
      expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    }, { minimoDeVisibles: 4 });
  });

  it("conFoto con su foto llega con ella; lista con una foto guardada la llega nula", async () => {
    await conLasVariantesNuevas(async () => {
      const clienta = await crearClienta();
      const foto = await subirMedio(clienta, "Las manos con los viales");
      const base = await contenidoMinimoDeDecants(clienta);
      await crearSitio(clienta, { datos: { ...base, secciones: [...(base["secciones"] as Seccion[]), enlaces("conFoto", { imagen: foto.id })] } });

      const conFoto = seccionDe(await contenidoPublicado(clienta), "enlaces");
      expect(conFoto.imagen).toMatchObject({ textoAlternativo: "Las manos con los viales" });

      const otra = await crearClienta();
      const otraFoto = await subirMedio(otra, "Otra foto");
      const otraBase = await contenidoMinimoDeDecants(otra);
      await crearSitio(otra, { datos: { ...otraBase, secciones: [...(otraBase["secciones"] as Seccion[]), enlaces("lista", { imagen: otraFoto.id })] } });
      expect(seccionDe(await contenidoPublicado(otra), "enlaces").imagen).toBeNull();
    });
  });

  it("los enlaces conFoto se guardan y se publican sin ícono ni «Destacado» (el panel no los pide); en una lista, el ícono se sigue pidiendo", async () => {
    await conLasVariantesNuevas(async () => {
      const sinIcono = [{ texto: "Escribinos por WhatsApp", accion: { tipo: "whatsapp", mensaje: null } }];
      const clienta = await crearClienta();
      const foto = await subirMedio(clienta, "Las manos con los viales");
      const base = await contenidoMinimoDeDecants(clienta);
      const sitio = await crearSitio(clienta, { publicado: false, datos: { ...base, secciones: [...(base["secciones"] as Seccion[]), enlaces("conFoto", { imagen: foto.id, enlaces: sinIcono })] } });
      const titular = await crearDuena(clienta);

      const respuesta = await publicar(titular, sitio);
      expect(respuesta.status, await respuesta.clone().text()).toBe(200);
      const contrato = seccionDe(await contenidoPublicado(clienta), "enlaces");
      expect(SeccionDeEnlacesSchema.safeParse(contrato).success).toBe(true);
      expect(contrato.enlaces).toMatchObject([{ texto: "Escribinos por WhatsApp", destacado: false }]);

      const lista = await sitioConEnlaces(enlaces("lista", { enlaces: sinIcono }));
      const lugar = await lugarDe(lista.sitio, "enlaces");
      const rechazada = await publicar(lista.titular, lista.sitio);
      expect(rechazada.status).toBe(400);
      expect((await erroresDe(rechazada)).map((error) => error.path)).toContain(`secciones.${lugar}.enlaces.0.icono`);
    }, { minimoDeVisibles: 4 });
  });

  it("la foto de otro cliente no se guarda en los enlaces", async () => {
    await conLasVariantesNuevas(async () => {
      const { sitio, titular } = await sitioConEnlaces(enlaces("lista"));
      const ajena = await subirMedio(await crearClienta(), "Foto de otro");
      const lugar = await lugarDe(sitio, "enlaces");
      const secciones = (await seccionesDe(sitio)).map((bloque) => (bloque["blockType"] === "enlaces" ? { ...bloque, variante: "conFoto", imagen: ajena.id } : bloque));

      const respuesta = await guardarBorrador(titular, sitio, { secciones });

      expect(respuesta.status).toBe(400);
      expect((await erroresDe(respuesta)).map((error) => error.path)).toContain(`secciones.${lugar}.imagen`);
    });
  });
});

describe("una foto ilustrativa en una sección nueva (D8 y D11 del rediseño; DP14 queda sin efecto)", () => {
  it("decants: una foto ilustrativa en «Qué es un decant» se publica", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const marcada = await subirMedio(clienta, "Frasco generado", { esIlustrativa: true });
    const base = await contenidoMinimoDeDecants(clienta);
    const secciones = (base["secciones"] as Seccion[]).map((seccion) => (seccion["blockType"] === "decantsQueEs" ? { ...seccion, variante: "fotoYExplicacion", imagen: marcada.id } : seccion));
    const sitio = await crearSitio(clienta, { publicado: false, datos: { ...base, secciones } });

    const respuesta = await conElMoldeCambiado("decants", { minimoDeVisibles: 3 }, () => publicar(titular, sitio));

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });

  it("decants: una ilustrativa en los enlaces con foto se publica; en un molde que no las acepta, se rechaza con el mensaje de hoy", async () => {
    await conLasVariantesNuevas(async () => {
      const clienta = await crearClienta();
      const titular = await crearDuena(clienta);
      const marcada = await subirMedio(clienta, "Frasco generado", { esIlustrativa: true });
      const base = await contenidoMinimoDeDecants(clienta);
      const conFoto = { blockType: "enlaces", variante: "conFoto", visible: true, titulo: "Dónde", enlaces: [{ texto: "WhatsApp", icono: "whatsapp-logo", accion: { tipo: "whatsapp", mensaje: null }, destacado: true }], imagen: marcada.id };
      const sitio = await crearSitio(clienta, { publicado: false, datos: { ...base, secciones: [...(base["secciones"] as Seccion[]), conFoto] } });
      const respuesta = await publicar(titular, sitio);
      expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    });

    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const marcada = await subirMedio(clienta, "Frasco generado", { esIlustrativa: true });
    const base = await contenidoMinimoDeMarcaPersonal(clienta);
    const secciones = (base["secciones"] as Seccion[]).map((seccion) => (seccion["blockType"] === "portada" ? { ...seccion, imagen: marcada.id } : seccion));
    const sitio = await crearSitio(clienta, { publicado: false, datos: { ...base, secciones } });

    await esperarRechazo(sitio, () => publicar(titular, sitio), [
      { path: "secciones.0.imagen", message: "«Portada» usa una foto ilustrativa. Las ilustrativas van solo como foto de un producto." },
    ]);
  });
});
