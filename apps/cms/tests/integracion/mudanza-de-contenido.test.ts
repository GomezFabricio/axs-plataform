import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, type ContenidoDeSitio, type SeccionDe, type TipoDeSeccion } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import type { Sitio } from "@/payload-types";
import { SitioSabrina as SitioSabrinaGlobalConfig } from "@/globals/SitioSabrina";
import { armarContratoDesdeElGlobal } from "@/globals/contratoDelGlobal";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { DESCARTADOS_DEL_CONTRATO_VIEJO } from "@/secciones/contrato/adaptadorViejo";
import { copiarSitioDeSabrina, TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO } from "@/scripts/copiarSitioDeSabrina";
import { seedSabrina } from "@/seed/sabrina";
import { sinDatosDelArchivo, sinIdDeSecciones } from "../soporte/contrato";
import { crearAdministradorAxs, crearClienta, crearSitio, obtenerPayloadDeTest, publicadoDe } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { argumentosDeMigracion, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La mudanza del contenido de Sabrina al modelo nuevo (D23 de `2026-11-test-cms-suite`).
 *
 * Paso 1, sumar la colección `sitios` a una base que ya tiene contenido: la suite arma su base corriendo
 * todas las migraciones; acá se carga el contenido de Sabrina, se revierte la migración que suma `sitios` y se
 * vuelve a aplicar sobre esa base con contenido. El global tiene que quedar como estaba, y copiarlo de nuevo
 * tiene que dar lo mismo que servía el endpoint antes (desde la tarea 11 el endpoint viejo sale de `sitios`, que
 * la migración vacía: lo que lo repone es la copia).
 *
 * Paso 2, copiar (D34): sobre esa misma base, con el global cargado, se corre `copiarSitioDeSabrina` y se
 * compara lo que sirve el endpoint nuevo con el contenido de referencia y con lo que servía el viejo.
 *
 * Paso 3, comprobar (tarea 11): el endpoint viejo se arma desde `sitios` por un adaptador. Lo que sirve tiene
 * que ser, campo por campo, lo que serviría armado desde el global (el armado de hoy, que queda como referencia
 * en `contratoDelGlobal.ts`), salvo la lista exacta de descartados. El paso siguiente (quitar) lo hace la tarea 19.
 */

const RUTA = "/api/sitios/sabrina";

/** La migración de este paso, por el final de su nombre. */
const MIGRACION = migracionDelTramo(migracionesEntre("_sitios", "_sitios"), "_sitios");
// La que suma una columna a las tablas de `sitios`: va antes al revertir y después al aplicar.
const MIGRACION_DE_TEXTOS = migracionDelTramo(migracionesEntre("_textos_de_reels", "_textos_de_reels"), "_textos_de_reels");

let payload: Payload;
let cuerpoAntes: unknown;
let globalAntes: unknown;
let tablasDeSitiosTrasRevertir: number;
let tablasDeSitiosTrasAplicar: number;

/** Cuántas tablas de la colección `sitios` y de sus versiones tiene la base. */
async function tablasDeSitios(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.tables
    WHERE table_schema = 'public' AND (table_name LIKE 'sitios%' OR table_name LIKE '\\_sitios%')`);
  return Number(rows[0]?.["total"]);
}

async function leerElEndpoint(ip: string): Promise<unknown> {
  const respuesta = await pedir("GET", RUTA, { cabeceras: { "x-forwarded-for": ip } });
  expect(respuesta.status).toBe(200);
  return respuesta.json();
}

async function leerElGlobal(): Promise<unknown> {
  return payload.findGlobal({ slug: "sitio-sabrina", depth: 0, overrideAccess: true });
}

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  await seedSabrina(payload);
  cuerpoAntes = await leerElEndpoint("203.0.113.80");
  globalAntes = await leerElGlobal();

  const argumentos = await argumentosDeMigracion(payload);
  await MIGRACION_DE_TEXTOS.down(argumentos);
  await MIGRACION.down(argumentos);
  tablasDeSitiosTrasRevertir = await tablasDeSitios();
  await MIGRACION.up(argumentos);
  await MIGRACION_DE_TEXTOS.up(argumentos);
  tablasDeSitiosTrasAplicar = await tablasDeSitios();
  // La migración deja `sitios` vacía (el sitio que cargó la carga inicial se fue con las tablas): el contenido
  // vuelve con la copia del global, que la migración no toca.
  await copiarSitioDeSabrina(payload);
});

describe("sumar la colección de sitios a una base con contenido", () => {
  it("no cambia lo que responde el endpoint del sitio: tras revertir, volver a aplicar y copiar el global responde lo mismo", async () => {
    expect(await leerElEndpoint("203.0.113.81")).toEqual(cuerpoAntes);
  });

  it("no toca el global del contenido", async () => {
    expect(await leerElGlobal()).toEqual(globalAntes);
  });

  it("revertir la migración quita las tablas de sitios y aplicarla las vuelve a crear", () => {
    expect(tablasDeSitiosTrasRevertir).toBe(0);
    expect(tablasDeSitiosTrasAplicar).toBeGreaterThan(0);
  });

  it("revertir y volver a aplicar deja la base lista para guardar un sitio", async () => {
    const sitio = await crearSitio(await crearClienta());

    expect((await publicadoDe(sitio))?.id).toBe(sitio.id);
  });
});

// ─── Paso 2: copiar el global a `sitios` ─────────────────────────────────────────────────────────────

const RUTA_NUEVA = "/api/sitios/sabrina/contenido";
const DOMINIO_DE_SABRINA = "sabrinabaez.com.ar";

let ipSiguiente = 0;

/** Una IP de documentación distinta en cada llamada: cada lectura trae su propio contador del límite. */
function ipNueva(): string {
  ipSiguiente += 1;
  return `203.0.113.${100 + ipSiguiente}`;
}

async function leerElEndpointNuevo(): Promise<ContenidoDeSitio> {
  const respuesta = await pedir("GET", RUTA_NUEVA, { cabeceras: { "x-forwarded-for": ipNueva() } });
  expect(respuesta.status).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

async function clientaDeSabrina() {
  const { docs } = await payload.find({
    collection: "clientas",
    where: { slug: { equals: "sabrina" } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  return docs[0]!;
}

async function sitioDeSabrina(): Promise<Sitio | undefined> {
  const clienta = await clientaDeSabrina();
  const { docs } = await payload.find({
    collection: "sitios",
    where: { clienta: { equals: clienta.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  return docs[0];
}

/** Las versiones guardadas del sitio de Sabrina, incluidas las de un sitio que ya no está. */
async function cantidadDeVersiones(): Promise<number> {
  const clienta = await clientaDeSabrina();
  const { totalDocs } = await payload.countVersions({
    collection: "sitios",
    where: { "version.clienta": { equals: clienta.id } },
    overrideAccess: true,
  });
  return totalDocs;
}

/** Deja la base sin el sitio de Sabrina (y sin sus versiones), para que cada test arme su propio estado. */
async function quitarElSitioDeSabrina(): Promise<void> {
  const sitio = await sitioDeSabrina();
  if (sitio) await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
}

type DatosDelGlobal = Record<string, unknown>;

/** El global como se cargó, sin lo que Payload le pone al leerlo. */
function datosDelGlobalCargado(): DatosDelGlobal {
  const { id: _id, createdAt: _creado, updatedAt: _actualizado, globalType: _tipo, ...datos } = globalAntes as DatosDelGlobal;
  return datos;
}

/**
 * Corre `accion` con el global cambiado por `cambio` (que recibe una copia de lo cargado) y lo repone al
 * terminar, aunque falle. Escribe con `payload.updateGlobal` como el actor de sistema (el filtro de las
 * fotos del global lo pide, ver `seed/sabrina.ts`); `directo` salta las validaciones de Payload con el
 * adaptador de la base, para armar un global que Payload no dejaría guardar (una portada sin escenas).
 */
async function conElGlobal<T>(
  cambio: (datos: DatosDelGlobal) => void,
  accion: () => Promise<T>,
  opciones: { directo?: boolean } = {},
): Promise<T> {
  const datos = structuredClone(datosDelGlobalCargado());
  cambio(datos);
  const escribir = async (nuevos: DatosDelGlobal) => {
    if (opciones.directo) await payload.db.updateGlobal({ slug: "sitio-sabrina", data: nuevos, req: { payload } as never });
    else await payload.updateGlobal({ slug: "sitio-sabrina", data: nuevos as never, depth: 0, user: ACTOR_DE_SISTEMA });
  };
  await escribir(datos);
  try {
    return await accion();
  } finally {
    await escribir(datosDelGlobalCargado());
  }
}

type SeccionGuardada = Record<string, unknown> & { blockType: string; visible: boolean };

/** Las secciones del sitio guardado (lo publicado), con su estado de visibilidad. */
function seccionesGuardadas(sitio: Sitio): SeccionGuardada[] {
  return (sitio.secciones ?? []) as unknown as SeccionGuardada[];
}

function seccionDe<T extends TipoDeSeccion>(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> {
  const seccion = contenido.secciones.find((s) => s.tipo === tipo);
  if (!seccion) throw new Error(`El endpoint nuevo no trae la sección ${tipo}`);
  return seccion as SeccionDe<T>;
}

/** Corre la copia sobre la base de este archivo. Cada test quita después el sitio que creó. */
async function copiar() {
  return copiarSitioDeSabrina(payload);
}

describe("copiar el global de Sabrina a la colección de sitios (paso 2)", () => {
  beforeAll(async () => {
    // El dominio lo carga el desarrollador en el paso 4 de la mudanza: la copia no lo toca.
    const clienta = await clientaDeSabrina();
    await payload.update({
      collection: "clientas",
      id: clienta.id,
      data: { dominio: DOMINIO_DE_SABRINA },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    await quitarElSitioDeSabrina();
  });

  it("copiar el global de Sabrina crea su sitio publicado", async () => {
    const clienta = await clientaDeSabrina();
    expect(await sitioDeSabrina()).toBeUndefined();

    const resultado = await copiar();

    try {
      expect(resultado.estado).toBe("copiado");
      const sitio = await sitioDeSabrina();
      expect(sitio).toBeDefined();
      expect(resultado).toEqual({ estado: "copiado", idDelSitio: sitio!.id });
      expect(sitio).toMatchObject({ molde: "sabrina", clienta: clienta.id, paleta: "sabrinaRosa", estiloDeAnimacion: "suave" });
      expect((await publicadoDe(sitio!))?.id).toBe(sitio!.id);
      expect(seccionesGuardadas(sitio!).every((s) => s.visible)).toBe(true);
    } finally {
      await quitarElSitioDeSabrina();
    }
  });

  it("el endpoint nuevo devuelve el contenido de referencia", async () => {
    await copiar();

    try {
      const contenido = await leerElEndpointNuevo();

      expect(sinDatosDelArchivo(sinIdDeSecciones(contenido))).toEqual(sinDatosDelArchivo(sinIdDeSecciones(contenidoDeSabrina)));
    } finally {
      await quitarElSitioDeSabrina();
    }
  });

  it("el endpoint nuevo muestra lo mismo que el viejo: cada texto, imagen y enlace, menos lo descartado", async () => {
    await copiar();

    try {
      const nuevo = await leerElEndpointNuevo();
      // El acento y el acento suave los reemplaza la paleta, y Instagram y TikTok de la configuración no se muestran (D36).
      const { acento: _a, acentoSuave: _as, instagram: _i, tiktok: _t, ...configDeHoy } = (cuerpoAntes as { config: Record<string, unknown> }).config;
      const viejo = { ...(cuerpoAntes as Record<string, unknown>), config: configDeHoy };

      expect(aLaFormaVieja(nuevo)).toEqual(viejo);
    } finally {
      await quitarElSitioDeSabrina();
    }
  });

  it("los textos que escribía el sitio y no el CMS llegan al contenido nuevo", async () => {
    await copiar();

    try {
      const contenido = await leerElEndpointNuevo();
      const fijos = TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO;

      expect(contenido.ajustes.seo).toMatchObject(fijos.seo);
      expect(contenido.ajustes.cabecera.boton.texto).toBe(fijos.botonDeLaCabecera);
      expect(contenido.ajustes.datosDeContacto).toMatchObject({ localidad: fijos.localidad, codigoDePais: fijos.codigoDePais });
      expect(seccionDe(contenido, "contacto")).toMatchObject({ formulario: fijos.formulario, confirmacion: fijos.confirmacion });
      expect(seccionDe(contenido, "sabrinaExperiencias").tituloTambienOrganizo).toBe(fijos.tituloTambienOrganizo);
      expect(seccionDe(contenido, "sabrinaReels").textoDelEnlace).toBe(fijos.textoDelEnlaceDeLosReels);
    } finally {
      await quitarElSitioDeSabrina();
    }
  });

  it("copiar el global no lo cambia", async () => {
    await copiar();
    await quitarElSitioDeSabrina();

    expect(await leerElGlobal()).toEqual(globalAntes);
  });

  it("copiar dos veces no cambia nada", async () => {
    const primero = await copiar();
    try {
      const sitio = await sitioDeSabrina();
      const versiones = await cantidadDeVersiones();

      const segundo = await copiar();

      expect(primero.estado).toBe("copiado");
      expect(segundo).toEqual({ estado: "yaExistia", idDelSitio: sitio!.id });
      expect(await cantidadDeVersiones()).toBe(versiones);
      expect((await sitioDeSabrina())?.updatedAt).toBe(sitio!.updatedAt);
    } finally {
      await quitarElSitioDeSabrina();
    }
  });

  it("si el cliente ya tiene un sitio, no lo toca aunque el global haya cambiado", async () => {
    const sitio = await crearSitio(await clientaDeSabrina(), { publicado: false });
    try {
      const versiones = await cantidadDeVersiones();
      const contenido = JSON.stringify(await payload.findByID({ collection: "sitios", id: sitio.id, draft: true, depth: 0, overrideAccess: true }));

      // Con el global cambiado a algo que, de copiarse, detendría la copia o cambiaría el sitio: ni se mira.
      const resultado = await conElGlobal(
        (datos) => {
          (datos["config"] as Record<string, unknown>)["acento"] = "#123456";
          (datos["proposito"] as Record<string, unknown>)["texto"] = "Un texto que el sitio de Sabrina no tiene.";
        },
        copiar,
      );

      expect(resultado).toEqual({ estado: "yaExistia", idDelSitio: sitio.id });
      expect(await cantidadDeVersiones()).toBe(versiones);
      expect(JSON.stringify(await payload.findByID({ collection: "sitios", id: sitio.id, draft: true, depth: 0, overrideAccess: true }))).toBe(contenido);
    } finally {
      await quitarElSitioDeSabrina();
    }
  });

  describe("el acento", () => {
    it("si no coincide con ninguna paleta, no escribe nada y lo dice", async () => {
      const resultado = await conElGlobal(
        (datos) => {
          (datos["config"] as Record<string, unknown>)["acento"] = "#123456";
        },
        copiar,
      );

      expect(resultado).toEqual({
        estado: "detenido",
        motivos: ["El acento guardado es #123456 y no coincide con ninguna paleta del molde sabrina: sabrinaRosa (#D98BA0), sabrinaAlternativa (#AE3E65)"],
      });
      expect(await sitioDeSabrina()).toBeUndefined();
      expect(await cantidadDeVersiones()).toBe(0);
    });

    it("se compara sin mayúsculas", async () => {
      const resultado = await conElGlobal(
        (datos) => {
          (datos["config"] as Record<string, unknown>)["acento"] = "#d98ba0";
        },
        copiar,
      );

      try {
        expect(resultado.estado).toBe("copiado");
        expect((await sitioDeSabrina())?.paleta).toBe("sabrinaRosa");
      } finally {
        await quitarElSitioDeSabrina();
      }
    });
  });

  describe("lo que el guardado no deja pasar: se detiene, dice qué y no escribe nada", () => {
    async function seDetuvoSinEscribir(resultado: Awaited<ReturnType<typeof copiar>>): Promise<string[]> {
      expect(resultado.estado).toBe("detenido");
      expect(await sitioDeSabrina()).toBeUndefined();
      expect(await cantidadDeVersiones()).toBe(0);
      return resultado.estado === "detenido" ? resultado.motivos : [];
    }

    it("si falta algo obligatorio, no escribe nada y dice qué: la portada sin escenas", async () => {
      const resultado = await conElGlobal(
        (datos) => {
          (datos["hero"] as Record<string, unknown>)["escenas"] = [];
        },
        copiar,
        { directo: true },
      );

      const motivos = await seDetuvoSinEscribir(resultado);

      expect(motivos.some((motivo) => motivo.startsWith("secciones.0.escenas"))).toBe(true);
    });

    it("un texto más largo que su máximo no se acorta ni se afloja: se detiene con el campo y cuánto mide", async () => {
      const largo = "a".repeat(91);
      const resultado = await conElGlobal(
        (datos) => {
          ((datos["faq"] as { items: Array<Record<string, unknown>> }).items[0] as Record<string, unknown>)["pregunta"] = largo;
        },
        copiar,
      );

      const motivos = await seDetuvoSinEscribir(resultado);

      expect(motivos).toEqual([
        "secciones.10.items.0.pregunta («Preguntas frecuentes»): Este texto admite hasta 90 caracteres. El texto del global tiene 91 caracteres.",
      ]);
    });

    it("juntos: dice todo lo que no pasa, no solo lo primero", async () => {
      const resultado = await conElGlobal(
        (datos) => {
          (datos["proposito"] as Record<string, unknown>)["icono"] = "no-existe";
          (datos["marcas"] as Record<string, unknown>)["copete"] = "b".repeat(71);
        },
        copiar,
      );

      const motivos = await seDetuvoSinEscribir(resultado);

      expect(motivos).toEqual([
        "secciones.2.icono («Propósito»): Ese ícono no está en la lista.",
        "secciones.9.copete («Marcas»): Este texto admite hasta 70 caracteres. El texto del global tiene 71 caracteres.",
      ]);
    });

    it("un enlace que no es https:// no pasa", async () => {
      const resultado = await conElGlobal(
        (datos) => {
          ((datos["reels"] as { reels: Array<Record<string, unknown>> }).reels[0] as Record<string, unknown>)["enlace"] = "ftp://ejemplo";
        },
        copiar,
        { directo: true },
      );

      const motivos = await seDetuvoSinEscribir(resultado);

      expect(motivos).toEqual(["secciones.4.reels.0.accion.url («Reels»): El enlace tiene que empezar con https://"]);
    });
  });

  describe("un global con lo opcional vacío copia igual y el endpoint nuevo cumple el contrato", () => {
    it("un global sin reels copia la sección oculta y la página sigue sin dibujarla", async () => {
      const resultado = await conElGlobal(
        (datos) => {
          datos["reels"] = { titulo: "", copete: "", reels: [] };
        },
        copiar,
      );

      try {
        expect(resultado.estado).toBe("copiado");
        const reels = seccionesGuardadas((await sitioDeSabrina())!).find((s) => s.blockType === "sabrinaReels");
        expect(reels).toMatchObject({ visible: false, variante: "pasarela" });
        const contenido = await leerElEndpointNuevo();
        expect(contenido.secciones.map((s) => s.tipo)).not.toContain("sabrinaReels");
        expect(contenido.secciones).toHaveLength(contenidoDeSabrina.secciones.length - 1);
      } finally {
        await quitarElSitioDeSabrina();
      }
    });

    it("un reel sin enlace copia la acción vacía", async () => {
      const resultado = await conElGlobal(
        (datos) => {
          ((datos["reels"] as { reels: Array<Record<string, unknown>> }).reels[1] as Record<string, unknown>)["enlace"] = "";
        },
        copiar,
      );

      try {
        expect(resultado.estado).toBe("copiado");
        const { reels } = seccionDe(await leerElEndpointNuevo(), "sabrinaReels");
        expect(reels.map((reel) => reel.accion?.tipo ?? null)).toEqual(["enlace", null, "enlace", "enlace", "enlace"]);
      } finally {
        await quitarElSitioDeSabrina();
      }
    });

    it("un reel sin descripción copia el texto vacío", async () => {
      const resultado = await conElGlobal(
        (datos) => {
          ((datos["reels"] as { reels: Array<Record<string, unknown>> }).reels[0] as Record<string, unknown>)["descripcion"] = "";
        },
        copiar,
      );

      try {
        expect(resultado.estado).toBe("copiado");
        const { reels } = seccionDe(await leerElEndpointNuevo(), "sabrinaReels");
        expect(reels[0]!.descripcion).toBe("");
        expect(reels[1]!.descripcion).not.toBe("");
      } finally {
        await quitarElSitioDeSabrina();
      }
    });

    it("un título de reels vacío copia el texto vacío", async () => {
      const resultado = await conElGlobal(
        (datos) => {
          (datos["reels"] as Record<string, unknown>)["titulo"] = "";
        },
        copiar,
      );

      try {
        expect(resultado.estado).toBe("copiado");
        const reels = seccionDe(await leerElEndpointNuevo(), "sabrinaReels");
        expect(reels.titulo).toBe("");
        expect(reels.reels).toHaveLength(5);
      } finally {
        await quitarElSitioDeSabrina();
      }
    });

    it("un pilar sin nota copia la nota vacía", async () => {
      const resultado = await conElGlobal(
        (datos) => {
          ((datos["pilares"] as { pilares: Array<Record<string, unknown>> }).pilares[0] as Record<string, unknown>)["nota"] = "";
        },
        copiar,
      );

      try {
        expect(resultado.estado).toBe("copiado");
        const { pilares } = seccionDe(await leerElEndpointNuevo(), "sabrinaPilares");
        expect(pilares.map((pilar) => pilar.nota)).toEqual([null, null, null, "lo que queda"]);
      } finally {
        await quitarElSitioDeSabrina();
      }
    });
  });
});

describe("después de las copias de prueba", () => {
  it("el global quedó como se cargó: ningún test lo cambió", async () => {
    const { updatedAt: _actualizado, ...ahora } = (await leerElGlobal()) as DatosDelGlobal;
    const { updatedAt: _antes, ...cargado } = globalAntes as DatosDelGlobal;

    expect(ahora).toEqual(cargado);
    expect(await sitioDeSabrina()).toBeUndefined();
  });
});

// ─── Paso 3: el endpoint viejo sale de `sitios` ──────────────────────────────────────────────────────

/** Cada ruta de hoja de una estructura (`config.nombre`, `hero.escenas[].titulo`); los índices de las listas no cuentan. */
function rutasDeHojas(valor: unknown, ruta = ""): string[] {
  if (Array.isArray(valor)) return valor.flatMap((elemento) => rutasDeHojas(elemento, `${ruta}[]`));
  if (typeof valor === "object" && valor !== null) {
    return Object.entries(valor).flatMap(([clave, hijo]) => rutasDeHojas(hijo, ruta === "" ? clave : `${ruta}.${clave}`));
  }
  return [ruta];
}

/** Lo que armaba la ruta vieja desde el global tal como está guardado ahora. */
async function armadoDesdeElGlobal(): Promise<Record<string, unknown>> {
  const armado = armarContratoDesdeElGlobal(await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true }));
  if ("error" in armado) throw new Error(`El global no alcanza para armar el contrato: ${armado.error}`);
  return armado as unknown as Record<string, unknown>;
}

/** Lo que sirve la ruta vieja ahora, desde `sitios`. */
async function servidoPorLaRutaVieja(): Promise<Record<string, unknown>> {
  return (await leerElEndpoint(ipNueva())) as Record<string, unknown>;
}

/** Lo armado desde el global sin lo que el modelo nuevo no guarda (la lista de descartados). */
function sinLosDescartados(armado: Record<string, unknown>): Record<string, unknown> {
  const { instagram: _i, tiktok: _t, ...config } = armado["config"] as Record<string, unknown>;
  expect(DESCARTADOS_DEL_CONTRATO_VIEJO).toEqual(["config.instagram", "config.tiktok"]);
  return { ...armado, config };
}

describe("el endpoint viejo se arma desde la colección de sitios (paso 3)", () => {
  beforeAll(async () => {
    await quitarElSitioDeSabrina();
  });

  it("la salida armada desde el global es igual a la del adaptador sobre la copia, salvo los descartados", async () => {
    await copiar();

    try {
      const servido = await servidoPorLaRutaVieja();
      const desdeElGlobal = sinLosDescartados(await armadoDesdeElGlobal());

      expect(sinDatosDelArchivo(servido)).toEqual(sinDatosDelArchivo(desdeElGlobal));
      // La copia reusa los mismos archivos: también coinciden la dirección, el ancho y el alto de cada foto y video.
      expect(servido).toEqual(desdeElGlobal);
    } finally {
      await quitarElSitioDeSabrina();
    }
  });

  it("lo único que el modelo nuevo no guarda es la lista exacta de descartados", async () => {
    await copiar();

    try {
      const servidas = new Set(rutasDeHojas(await servidoPorLaRutaVieja()));
      const delGlobal = new Set(rutasDeHojas(await armadoDesdeElGlobal()));

      const queSeperdieron = [...delGlobal].filter((ruta) => !servidas.has(ruta));
      const queSeInventaron = [...servidas].filter((ruta) => !delGlobal.has(ruta));
      expect(queSeperdieron.sort()).toEqual([...DESCARTADOS_DEL_CONTRATO_VIEJO].sort());
      expect(queSeInventaron).toEqual([]);
    } finally {
      await quitarElSitioDeSabrina();
    }
  });

  describe("un global con lo opcional vacío: la ruta vieja responde lo mismo por los dos caminos", () => {
    /** Cambia el global, copia y compara lo que sirve la ruta vieja con lo armado desde ese mismo global. */
    async function sirveIgualConElGlobalCambiado(cambio: (datos: DatosDelGlobal) => void): Promise<void> {
      await conElGlobal(cambio, async () => {
        const resultado = await copiar();
        try {
          expect(resultado.estado).toBe("copiado");
          expect(await servidoPorLaRutaVieja()).toEqual(sinLosDescartados(await armadoDesdeElGlobal()));
        } finally {
          await quitarElSitioDeSabrina();
        }
      });
    }

    it("sin reels", async () => {
      await sirveIgualConElGlobalCambiado((datos) => {
        datos["reels"] = { titulo: null, copete: null, reels: [] };
      });
    });

    it("un reel sin enlace", async () => {
      await sirveIgualConElGlobalCambiado((datos) => {
        ((datos["reels"] as { reels: Array<Record<string, unknown>> }).reels[1] as Record<string, unknown>)["enlace"] = null;
      });
    });

    it("un reel sin descripción", async () => {
      await sirveIgualConElGlobalCambiado((datos) => {
        ((datos["reels"] as { reels: Array<Record<string, unknown>> }).reels[0] as Record<string, unknown>)["descripcion"] = null;
      });
    });

    it("un pilar sin nota", async () => {
      await sirveIgualConElGlobalCambiado((datos) => {
        ((datos["pilares"] as { pilares: Array<Record<string, unknown>> }).pilares[0] as Record<string, unknown>)["nota"] = null;
      });
    });
  });
});

describe("el global del sitio de Sabrina ya no se edita (DP20)", () => {
  it("queda oculto en el panel", () => {
    expect(SitioSabrinaGlobalConfig.admin?.hidden).toBe(true);
  });

  it("nadie lo edita por la API: ni el Dueño de Axs", async () => {
    const antes = await leerElGlobal();
    const administradora = await crearAdministradorAxs();

    const respuesta = await pedir("POST", "/api/globals/sitio-sabrina", {
      como: administradora,
      json: { config: { nombre: "Nombre que no se guarda" } },
    });

    expect(respuesta.status).toBe(403);
    expect(await leerElGlobal()).toEqual(antes);
  });

  it("sigue leyéndose", async () => {
    const administradora = await crearAdministradorAxs();

    const respuesta = await pedir("GET", "/api/globals/sitio-sabrina", { como: administradora });

    expect(respuesta.status).toBe(200);
  });
});

// ─── El contrato viejo, armado a partir del nuevo ────────────────────────────────────────────────────

/**
 * Lo que serviría `/api/sitios/sabrina` si saliera del contenido nuevo: cada campo del contrato viejo en su
 * lugar del nuevo. Es la inversa de la copia, escrita aparte a propósito: si la copia pierde, mueve o cambia un
 * texto, una imagen o un enlace, lo que sirve la ruta vieja ya no es esto. (El adaptador de la tarea 11 hace
 * lo mismo en el servidor.) `config.acento`, `config.acentoSuave`, `instagram` y `tiktok` no tienen lugar en
 * el contenido nuevo (D36): el test los quita del lado viejo.
 */
function aLaFormaVieja(contenido: ContenidoDeSitio): Record<string, unknown> {
  const { ajustes } = contenido;
  const hero = seccionDe(contenido, "sabrinaHero");
  const sobreMi = seccionDe(contenido, "sobreMi");
  const proposito = seccionDe(contenido, "proposito");
  const pilares = seccionDe(contenido, "sabrinaPilares");
  const reels = seccionDe(contenido, "sabrinaReels");
  const pack = seccionDe(contenido, "sabrinaPack");
  const comoTrabajo = seccionDe(contenido, "comoTrabajo");
  const experiencias = seccionDe(contenido, "sabrinaExperiencias");
  const testimonios = seccionDe(contenido, "testimonios");
  const marcas = seccionDe(contenido, "marcas");
  const faq = seccionDe(contenido, "faq");
  const contacto = seccionDe(contenido, "contacto");
  return {
    config: { nombre: ajustes.nombre, whatsapp: ajustes.datosDeContacto.whatsapp },
    hero: {
      ctaPrimario: hero.botonPrincipal.texto,
      ctaSecundario: hero.botonSecundario.texto,
      escenas: hero.escenas,
    },
    sobreMi: { copete: sobreMi.copete, titulo: sobreMi.titulo, parrafos: sobreMi.parrafos, imagen: sobreMi.imagen },
    proposito: { icono: proposito.icono, texto: proposito.texto },
    pilares: {
      titulo: pilares.titulo,
      copete: pilares.copete,
      pilares: pilares.pilares.map(({ icono, titulo, descripcion, nota, lugar }) => ({
        icono,
        titulo,
        descripcion,
        ...(nota === null ? {} : { nota }),
        variante: lugar,
      })),
    },
    reels: {
      titulo: reels.titulo,
      copete: reels.copete,
      reels: reels.reels.map(({ titulo, descripcion, video, imagen, accion }) => ({
        titulo,
        descripcion,
        video,
        imagen,
        enlace: accion?.url ?? "",
      })),
    },
    pack: {
      etiqueta: pack.etiqueta,
      titulo: pack.titulo,
      descripcion: pack.descripcion,
      incluye: pack.incluye,
      cita: pack.cita,
      imagen: pack.imagen,
    },
    comoTrabajo: { copete: comoTrabajo.copete, titulo: comoTrabajo.titulo, pasos: comoTrabajo.pasos },
    experiencias: {
      titulo: experiencias.titulo,
      copete: experiencias.copete,
      experiencias: experiencias.experiencias,
      tambienOrganizo: experiencias.tambienOrganizo,
    },
    testimonios: { titulo: testimonios.titulo, testimonios: testimonios.testimonios },
    marcas: { copete: marcas.copete, marcas: marcas.marcas },
    faq: { titulo: faq.titulo, items: faq.items },
    contacto: { titulo: contacto.titulo, descripcion: contacto.descripcion },
    redes: {
      nombre: ajustes.pie.nombre,
      descripcion: ajustes.pie.descripcion,
      redes: ajustes.pie.enlaces.map(({ texto, icono, url }) => ({ icono, etiqueta: texto, url })),
      ubicacion: ajustes.datosDeContacto.ubicacion,
      nota: ajustes.pie.nota,
    },
  };
}
