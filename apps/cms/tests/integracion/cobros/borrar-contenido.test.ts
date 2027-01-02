import { existsSync } from "node:fs";
import { chmod, unlink } from "node:fs/promises";
import path from "node:path";
import { sql } from "@payloadcms/db-postgres";
import type { Payload, PayloadRequest } from "payload";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { nuevaReferencia } from "@/cobros/dominio/dinero";
import { olvidarOyentes } from "@/cobros/eventos";
import {
  MENSAJE_ANTES_DE_TIEMPO,
  MENSAJE_DEL_CONTENIDO_YA_BORRADO,
  MENSAJE_DE_CONTENIDO_QUE_ENTRO,
  MENSAJE_DE_OTRA_SUSCRIPCION_VIVA,
  MENSAJE_DE_UN_ARCHIVO_DE_OTRO_CLIENTE,
  MENSAJE_SIN_EL_NOMBRE_DEL_CLIENTE,
  borrarContenido,
} from "@/cobros/servicios/borrarContenido";
import { asegurarCortesia } from "@/cobros/servicios/cortesia";
import { guardarAviso } from "@/cobros/servicios/guardarAviso";
import { MENSAJE_DE_UN_CLIENTE_BORRADO, iniciarSuscripcion, iniciarSuscripcionAMedida } from "@/cobros/servicios/iniciarSuscripcion";
import { MENSAJE_DE_UNA_TRANSFERENCIA_QUE_ESPERA } from "@/cobros/servicios/cobroUnico";
import { pasarACortesia } from "@/cobros/servicios/panelDeAxs";
import { fichaDeSuscripcion } from "@/panel/datos/cobros";
import { procesarAviso } from "@/cobros/servicios/procesarAviso";
import { servicioDisponible } from "@/cobros/servicios/servicioDisponible";
import type { Clienta, Cobro, Medio, Producto, Sitio, Suscripcion, Video } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "@/permisos/errores";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import {
  crearAdministradorAxs,
  crearClienta,
  crearCobro,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearProducto,
  crearSitio,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
  perfilEditora,
  subirMedio,
  subirVideo,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * «Borrar el contenido» de un cliente (diseño de suscripciones y cobros, sección 14; D10, D42, D43; Foco 13 del plan; M13 y G8 del
 * preflight). Una persona de Axs con `clientas.borrar`, sobre una suscripción vencida o dada de baja con su fecha de borrado pasada, borra
 * el sitio con sus versiones, las fotos, los videos y los productos del cliente (y sus archivos en disco, después de confirmar) y las
 * personas que solo eran de él; la fila del cliente queda anonimizada, los cobros siguen con su dueño y la suscripción queda `borrada`.
 * Antes de tiempo, sin el permiso o si un paso falla, no cambia nada.
 */

// El borrado de cada archivo pasa por `unlink`: el test del corte lo frena para mirar la base entre la confirmación y el disco.
vi.mock("node:fs/promises", async (importOriginal) => {
  const original = await importOriginal<typeof import("node:fs/promises")>();
  return { ...original, unlink: vi.fn(original.unlink) };
});

// Las rutas del panel entregan los sucesos con `after` de `next/server`, que solo existe dentro de una petición de Next.
vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});

const AHORA = "2027-03-10T12:00:00-03:00";
const RETORNO = "https://axs.ejemplo.invalid/panel";
const MS_DE_UN_DIA = 86_400_000;

let payload: Payload;
let deps: DependenciasDePrueba;
let axs: UsuarioDeTest;
let contador = 0;
/** Cada test pide desde su propia dirección: el límite de las rutas de Axs es de 30 por minuto por dirección. */
let direccion = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  axs = await crearAdministradorAxs();
});

beforeEach(() => {
  olvidarOyentes();
  deps = dependenciasDePrueba({ ahora: AHORA });
  direccion += 1;
  vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", RETORNO);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

async function revisionesDeArchivos(s: Pick<Suscripcion, "id">): Promise<Array<{ detalle?: string | null; resueltaEn?: string | null; nota?: string | null }>> {
  const { docs } = await payload.find({
    collection: "revisiones-de-cobros",
    where: { and: [{ suscripcion: { equals: s.id } }, { tipo: { equals: "contenidoParaBorrar" } }] },
    sort: "id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
  });
  return docs;
}

function cancelacionesPedidas(): unknown[] {
  return deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "cancelarSuscripcion").map((llamada) => llamada.argumentos[0]);
}

function dias(n: number, desde = AHORA): string {
  return new Date(new Date(desde).getTime() + n * MS_DE_UN_DIA).toISOString();
}

function cabeceras(): Record<string, string> {
  return { "x-forwarded-for": `10.23.${Math.floor(direccion / 250)}.${direccion % 250}` };
}

function carpetaDeFotos(): string {
  return process.env["MEDIA_DIR"]!;
}

function enDisco(archivo: Medio | Video, coleccion: "medios" | "videos"): boolean {
  return existsSync(path.join(coleccion === "medios" ? carpetaDeFotos() : path.join(carpetaDeFotos(), "videos"), archivo.filename!));
}

interface Caso {
  clienta: Clienta;
  titular: UsuarioDeTest;
  sitio: Sitio;
  fotos: Medio[];
  prueba: Medio;
  video: Video;
  producto: Producto;
  suscripcion: Suscripcion;
  cobro: Cobro;
  debito: { id: string; urlDePago: string } | null;
}

/**
 * Un cliente con su sitio publicado y un borrador más nuevo (dos versiones al menos), la foto de la portada, otra foto y la foto de prueba
 * de un producto de decants, un video, una Titular, un cobro aprobado con su factura y una suscripción por débito automático. Por defecto,
 * vencida con el reloj de los tests (pagada hasta hace 100 días: 7 de gracia y 60 de conservación); `datos` pisa la suscripción.
 */
async function unCaso(opciones: { datos?: Partial<Suscripcion>; conDebito?: boolean } = {}): Promise<Caso> {
  contador += 1;
  const clienta = await crearClienta({
    sinSuscripcion: true,
    nombre: `Romina Acosta ${contador}`,
    slug: `romina-acosta-${contador}`,
    dominio: `romina-${contador}.ejemplo.invalid`,
    maximoDePersonas: 5,
  });
  const titular = await crearDuena(clienta);
  const sitio = await crearSitio(clienta, { datos: { nombre: `Estudio de Romina ${contador}` } });
  await payload.update({ collection: "sitios", id: sitio.id, data: { nombre: `Borrador de Romina ${contador}` }, draft: true, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  const foto = await subirMedio(clienta, `Frasco en la vidriera ${contador}`);
  const prueba = await subirMedio(clienta, `Decant junto a la botella ${contador}`);
  const video = await subirVideo(clienta, `Video del local ${contador}`);
  const producto = await crearProducto(clienta, { nombre: `Ciruela Negra ${contador}`, imagen: foto.id, imagenDePrueba: prueba.id });
  const { docs: fotos } = await payload.find({ collection: "medios", where: { clienta: { equals: clienta.id } }, pagination: false, depth: 0, overrideAccess: true });

  const referencia = nuevaReferencia();
  let debito: Caso["debito"] = null;
  if (opciones.conDebito !== false) {
    debito = await deps.proveedor.crearSuscripcion(
      { referencia, monto: 29900 as never, periodicidad: "mensual", correoDelPagador: "romina@ejemplo.invalid", urlDeRetorno: RETORNO, motivo: "Servicio" },
      `${referencia}-1`,
    );
    deps.proveedor.autorizarDebito(debito.id);
  }
  const suscripcion = await crearSuscripcion(clienta, {
    referencia,
    estado: "vencida",
    inicioDelServicio: dias(-130),
    pagadoHasta: dias(-100),
    correoDelPagador: "romina@ejemplo.invalid",
    urlDeRetorno: RETORNO,
    debitos: debito === null ? [] : [{ idDelDebito: debito.id, intento: 1, estado: "autorizado", vigente: true, urlDePago: debito.urlDePago }],
    ...opciones.datos,
  });
  const cobro = await crearCobro(clienta, {
    suscripcion: suscripcion.id,
    estado: "aprobado",
    aprobadoEn: dias(-130),
    periodoDesde: dias(-130),
    periodoHasta: dias(-100),
    monto: 31337,
    factura: "Factura C 0001-00000042",
    ...(debito === null ? {} : { idDelDebito: debito.id }),
  });
  return { clienta, titular, sitio, fotos, prueba, video, producto, suscripcion, cobro, debito };
}

async function guardada(s: Pick<Suscripcion, "id">): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id: s.id, depth: 0, overrideAccess: true });
}

async function clientaGuardada(clienta: Pick<Clienta, "id">): Promise<Clienta> {
  return payload.findByID({ collection: "clientas", id: clienta.id, depth: 0, overrideAccess: true });
}

async function cuantos(coleccion: "sitios" | "medios" | "videos" | "productos", clienta: Pick<Clienta, "id">): Promise<number> {
  return (await payload.count({ collection: coleccion, where: { clienta: { equals: clienta.id } }, overrideAccess: true })).totalDocs;
}

async function versionesDe(sitio: Pick<Sitio, "id">): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM "_sitios_v" WHERE "parent_id" = ${sitio.id}`);
  return Number(rows[0]?.["total"]);
}

async function existePersona(persona: Pick<UsuarioDeTest, "id">): Promise<boolean> {
  return (await payload.db.findOne({ collection: "usuarios", where: { id: { equals: persona.id } } })) !== null;
}

async function entradasDelRegistro(accion: string): Promise<Array<Record<string, unknown>>> {
  const { docs } = await payload.find({ collection: "cambios-de-acceso", where: { accion: { equals: accion } }, sort: "id", pagination: false, depth: 0, overrideAccess: true });
  return docs as unknown as Array<Record<string, unknown>>;
}

/** Todo lo que el borrado podría cambiar de un cliente, para comparar antes y después. */
async function fotoDe(caso: Caso): Promise<unknown> {
  return {
    clienta: await clientaGuardada(caso.clienta),
    suscripcion: await guardada(caso.suscripcion),
    sitios: await cuantos("sitios", caso.clienta),
    versiones: await versionesDe(caso.sitio),
    medios: await cuantos("medios", caso.clienta),
    videos: await cuantos("videos", caso.clienta),
    productos: await cuantos("productos", caso.clienta),
    enDisco: [...caso.fotos.map((foto) => enDisco(foto, "medios")), enDisco(caso.video, "videos")],
    titular: await existePersona(caso.titular),
    cobro: await payload.findByID({ collection: "cobros", id: caso.cobro.id, depth: 0, overrideAccess: true }),
    entradas: (await entradasDelRegistro("contenidoBorrado")).length,
  };
}

describe("borrar el contenido", () => {
  it("borrar el contenido deja la clienta anonimizada, la suscripción borrada y todos sus cobros con su clienta", async () => {
    const caso = await unCaso();

    await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);

    const clienta = await clientaGuardada(caso.clienta);
    expect(clienta).toMatchObject({
      nombre: `Cliente borrado ${caso.clienta.id}`,
      slug: `borrada-${caso.clienta.id}`,
      estaActiva: false,
      anonimizadaEn: new Date(AHORA).toISOString(),
    });
    expect(clienta.dominio ?? null).toBeNull();
    const s = await guardada(caso.suscripcion);
    expect(s).toMatchObject({ estado: "borrada", terminadaEn: new Date(AHORA).toISOString(), pagadoHasta: caso.suscripcion.pagadoHasta });
    expect(s.historial?.at(-1)).toMatchObject({ de: "vencida", a: "borrada", quien: `usuario ${axs.id}` });
    // El débito que seguía cobrando se cancela después de confirmar (D47, D49).
    expect(s.debitos?.[0]).toMatchObject({ idDelDebito: caso.debito!.id, vigente: false });
    expect(deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "cancelarSuscripcion").map((llamada) => llamada.argumentos[0])).toEqual([caso.debito!.id]);
    // El libro del dinero queda entero, con su dueño, su monto y su factura.
    expect(await payload.findByID({ collection: "cobros", id: caso.cobro.id, depth: 0, overrideAccess: true })).toMatchObject({
      clienta: caso.clienta.id,
      monto: 31337,
      estado: "aprobado",
      factura: "Factura C 0001-00000042",
    });
    expect(await servicioDisponible(payload, caso.clienta.id, deps.reloj.ahora())).toBe(false);
  });

  it("borra el sitio, sus versiones, sus fotos, videos y productos, y sus archivos en disco", async () => {
    const caso = await unCaso();
    expect(await versionesDe(caso.sitio)).toBeGreaterThan(1);
    expect(caso.fotos).toHaveLength(3);
    expect([...caso.fotos.map((foto) => enDisco(foto, "medios")), enDisco(caso.video, "videos")]).toEqual([true, true, true, true]);

    const resultado = await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);

    expect(resultado.archivosBorrados).toBe(4);
    for (const coleccion of ["sitios", "medios", "videos", "productos"] as const) expect(await cuantos(coleccion, caso.clienta)).toBe(0);
    expect(await versionesDe(caso.sitio)).toBe(0);
    const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM "_sitios_v" WHERE "version_clienta_id" = ${caso.clienta.id}`);
    expect(Number(rows[0]?.["total"])).toBe(0);
    expect([...caso.fotos.map((foto) => enDisco(foto, "medios")), enDisco(caso.video, "videos")]).toEqual([false, false, false, false]);
  });

  it("una foto de prueba de decants también se borra, con su producto", async () => {
    const caso = await unCaso();

    await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);

    expect(await payload.db.findOne({ collection: "medios", where: { id: { equals: caso.prueba.id } } })).toBeNull();
    expect(await payload.db.findOne({ collection: "productos", where: { id: { equals: caso.producto.id } } })).toBeNull();
    expect(enDisco(caso.prueba, "medios")).toBe(false);
  });

  it("borra la persona que solo era de esa clienta y a la que tenía otra clienta solo le quita esta", async () => {
    const caso = await unCaso();
    const otra = await crearClienta({ maximoDePersonas: 5 });
    const editora = await perfilEditora();
    const compartida = await crearPersona({ tipo: "clienta", clientas: [caso.clienta, otra], perfiles: [editora] });
    const deAxs = await crearPersona({ tipo: "axs", alcance: "asignadas", clientas: [caso.clienta], perfiles: [await crearPerfil({ tipo: "axs", permisos: ["clientas.ver"] })] });

    const resultado = await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);

    expect(resultado.personasBorradas).toBe(1);
    expect(await existePersona(caso.titular)).toBe(false);
    const quedo = await payload.findByID({ collection: "usuarios", id: compartida.id, depth: 0, overrideAccess: true });
    expect(quedo.clientas).toEqual([otra.id]);
    expect(quedo.perfiles).toEqual([editora.id]);
    // Una persona de Axs nunca se borra: pierde el cliente, como cuando se borra un cliente.
    const deAxsQueQuedo = await payload.findByID({ collection: "usuarios", id: deAxs.id, depth: 0, overrideAccess: true });
    expect(deAxsQueQuedo.clientas ?? []).toEqual([]);
    expect(deAxsQueQuedo.perfiles).toHaveLength(1);
  });

  it("el registro anota contenidoBorrado con quién y qué cliente, y nada del contenido borrado", async () => {
    const caso = await unCaso();
    const otra = await crearClienta({ maximoDePersonas: 5 });
    const compartida = await crearPersona({ tipo: "clienta", clientas: [caso.clienta, otra], perfiles: [await perfilEditora()] });
    const antes = (await entradasDelRegistro("contenidoBorrado")).length;

    await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);

    const entradas = (await entradasDelRegistro("contenidoBorrado")).slice(antes);
    expect(entradas).toHaveLength(1);
    expect(entradas[0]).toMatchObject({ autor: axs.id, porSistema: false, correoDelAutor: axs.email, despues: { clienta: caso.clienta.id } });
    expect(entradas[0]!["antes"] ?? null).toBeNull();
    expect(entradas[0]!["persona"] ?? null).toBeNull();
    const texto = JSON.stringify(entradas[0]);
    for (const borrado of [caso.clienta.nombre, caso.clienta.slug, caso.clienta.dominio!, `Estudio de Romina ${contador}`, caso.titular.email]) {
      expect(texto).not.toContain(borrado);
    }
    // Lo que perdió cada persona, como al borrar una persona o un cliente, a nombre de quien borró.
    const alcances = (await entradasDelRegistro("alcanceDePersona")).filter((entrada) => entrada["correoDeLaPersona"] === caso.titular.email || entrada["persona"] === compartida.id);
    expect(alcances.map((entrada) => [entrada["persona"] ?? null, entrada["despues"] ?? null, entrada["autor"]])).toEqual(
      expect.arrayContaining([
        [null, null, axs.id],
        [compartida.id, { alcance: "asignadas", clientas: [otra.id] }, axs.id],
      ]),
    );
    const perfilesDeLaTitular = (await entradasDelRegistro("perfilesDePersona")).filter((entrada) => entrada["correoDeLaPersona"] === caso.titular.email && entrada["despues"] == null);
    expect(perfilesDeLaTitular).toHaveLength(1);
  });

  it("no toca nada de otra clienta", async () => {
    const caso = await unCaso();
    const otro = await unCaso();
    const antes = await fotoDe(otro);

    await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);

    expect(await fotoDe(otro)).toEqual({ ...(antes as object), entradas: (antes as { entradas: number }).entradas + 1 });
  });

  it("antes de tiempo se rechaza con su mensaje y no cambia nada", async () => {
    const pausada = await unCaso({ datos: { estado: "pausada", pagadoHasta: dias(-20) } });
    const activa = await unCaso({ datos: { estado: "activa", pagadoHasta: dias(10) } });
    const deBajaQueEspera = await unCaso({ datos: { estado: "dadaDeBaja", bajaPedidaEn: dias(-40), terminadaEn: dias(-30), seBorraDesde: dias(30) } });
    const req = await peticionDe(axs);

    for (const caso of [pausada, activa, deBajaQueEspera]) {
      const antes = await fotoDe(caso);
      const intento = borrarContenido(req, caso.suscripcion.id, deps);
      await expect(intento).rejects.toBeInstanceOf(ReglaIncumplida);
      await expect(intento).rejects.toThrow(MENSAJE_ANTES_DE_TIEMPO);
      expect(await fotoDe(caso)).toEqual(antes);
    }
    expect(deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "cancelarSuscripcion")).toEqual([]);
  });

  it("una dada de baja con su fecha de borrado pasada se borra, con la terminadaEn de la baja", async () => {
    const caso = await unCaso({ datos: { estado: "dadaDeBaja", bajaPedidaEn: dias(-80), terminadaEn: dias(-70), seBorraDesde: dias(-10) } });

    await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);

    expect(await guardada(caso.suscripcion)).toMatchObject({ estado: "borrada", terminadaEn: dias(-70) });
    expect(await cuantos("sitios", caso.clienta)).toBe(0);
  });

  it("sin clientas.borrar, 403 sin cambio; la Titular del cliente y el sistema tampoco borran", async () => {
    const caso = await unCaso();
    const antes = await fotoDe(caso);
    const administra = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [await crearPerfil({ tipo: "axs", permisos: ["cobros.administrar", "clientas.ver"] })] });

    for (const quien of [administra, caso.titular]) {
      const respuesta = await pedir("POST", "/api/cobros/panel/axs/borrar-contenido", {
        como: quien,
        json: { suscripcionId: caso.suscripcion.id, nombreDelCliente: caso.clienta.nombre },
        cabeceras: cabeceras(),
      });
      expect(respuesta.status).toBe(403);
    }
    await expect(borrarContenido(await peticionDeSistema(), caso.suscripcion.id, deps)).rejects.toBeInstanceOf(PermisoDenegado);
    expect(await fotoDe(caso)).toEqual(antes);
  });

  it("el endpoint de contenido de su slug viejo responde 404 y el slug anonimizado no sirve ningún sitio", async () => {
    const caso = await unCaso();
    // Antes, el sitio existe y el cliente no tiene servicio: la página neutra.
    expect((await pedir("GET", `/api/sitios/${caso.clienta.slug}/contenido`, { cabeceras: cabeceras() })).status).toBe(200);

    await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);

    expect((await pedir("GET", `/api/sitios/${caso.clienta.slug}/contenido`, { cabeceras: cabeceras() })).status).toBe(404);
    expect((await pedir("GET", `/api/sitios/borrada-${caso.clienta.id}/contenido`, { cabeceras: cabeceras() })).status).toBe(404);
  });

  it("un pago que llega después del borrado abre reembolsoPedido y no revive nada", async () => {
    const caso = await unCaso();
    // La cancelación del débito no entra: Mercado Pago lo sigue cobrando.
    deps.proveedor.fallarCancelacion(1);
    await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);

    const { cobro } = deps.proveedor.cobrarDebito(caso.debito!.id, "aprobado");
    const aviso = deps.proveedor.verificarAviso(deps.proveedor.avisoFirmadoDe(cobro, "subscription_authorized_payment"));
    if (aviso === null) throw new Error("El aviso del falso tiene que verificar.");
    await procesarAviso(payload, (await guardarAviso(payload, aviso, deps.reloj.ahora())).id, deps);

    expect(await guardada(caso.suscripcion)).toMatchObject({ estado: "borrada", pagadoHasta: caso.suscripcion.pagadoHasta });
    expect(await servicioDisponible(payload, caso.clienta.id, deps.reloj.ahora())).toBe(false);
    const { docs } = await payload.find({
      collection: "revisiones-de-cobros",
      where: { and: [{ suscripcion: { equals: caso.suscripcion.id } }, { tipo: { equals: "reembolsoPedido" } }] },
      pagination: false,
      depth: 0,
      overrideAccess: true,
    });
    expect(docs).toHaveLength(1);
    expect(await cuantos("sitios", caso.clienta)).toBe(0);
    expect((await clientaGuardada(caso.clienta)).nombre).toBe(`Cliente borrado ${caso.clienta.id}`);
  });

  it("si un paso falla, la transacción se deshace entera", async () => {
    const caso = await unCaso();
    const antes = await fotoDe(caso);
    const original = payload.db.deleteMany.bind(payload.db);
    vi.spyOn(payload.db, "deleteMany").mockImplementation(async (argumentos) => {
      if (argumentos.collection === "productos") throw new Error("La base falló al borrar un producto (prueba).");
      return original(argumentos);
    });

    await expect(borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps)).rejects.toThrow("La base falló al borrar un producto (prueba).");

    vi.restoreAllMocks();
    expect(await fotoDe(caso)).toEqual(antes);
    expect(deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "cancelarSuscripcion")).toEqual([]);
  });

  it("si un archivo no se puede borrar del disco, el contenido queda borrado y el archivo, en una revisión", async () => {
    const caso = await unCaso({ conDebito: false });
    // La carpeta de las fotos sin permiso de escritura: sus archivos no se pueden borrar (los videos, en su propia carpeta, sí).
    await chmod(carpetaDeFotos(), 0o555);
    let resultado: Awaited<ReturnType<typeof borrarContenido>>;
    try {
      resultado = await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);
    } finally {
      await chmod(carpetaDeFotos(), 0o755);
    }

    expect(resultado.archivosBorrados).toBe(1);
    expect(await cuantos("medios", caso.clienta)).toBe(0);
    expect((await guardada(caso.suscripcion)).estado).toBe("borrada");
    expect(caso.fotos.every((foto) => enDisco(foto, "medios"))).toBe(true);
    const { docs } = await payload.find({
      collection: "revisiones-de-cobros",
      where: { and: [{ suscripcion: { equals: caso.suscripcion.id } }, { tipo: { equals: "contenidoParaBorrar" } }] },
      pagination: false,
      depth: 0,
      overrideAccess: true,
    });
    expect(docs).toHaveLength(1);
    expect(docs[0]!.resueltaEn ?? null).toBeNull();
    for (const foto of caso.fotos) expect(docs[0]!.detalle).toContain(foto.filename!);
    // El video sí se borró: la revisión queda solo con lo que sigue en el disco.
    expect(docs[0]!.detalle).not.toContain(caso.video.filename!);
  });

  it("pedirlo otra vez dice que el contenido ya se borró", async () => {
    const caso = await unCaso();
    const req = await peticionDe(axs);
    await borrarContenido(req, caso.suscripcion.id, deps);

    const intento = borrarContenido(req, caso.suscripcion.id, deps);
    await expect(intento).rejects.toBeInstanceOf(ReglaIncumplida);
    await expect(intento).rejects.toThrow(MENSAJE_DEL_CONTENIDO_YA_BORRADO);
  });

  it("con otra suscripción viva del mismo cliente no se borra nada", async () => {
    const caso = await unCaso({ datos: { estado: "dadaDeBaja", bajaPedidaEn: dias(-80), terminadaEn: dias(-70), seBorraDesde: dias(-10) } });
    await crearSuscripcion(caso.clienta, { estado: "activa", pagadoHasta: dias(20) });
    const antes = await fotoDe(caso);

    const intento = borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);
    await expect(intento).rejects.toThrow(MENSAJE_DE_OTRA_SUSCRIPCION_VIVA);
    expect(await fotoDe(caso)).toEqual(antes);
  });

  it("con una foto del cliente en un producto de otro cliente no se borra nada", async () => {
    const caso = await unCaso();
    const otro = await crearClienta();
    const ajeno = await crearProducto(otro);
    await payload.db.updateOne({ collection: "productos", id: ajeno.id, data: { imagenDePrueba: caso.fotos[0]!.id } });
    const antes = await fotoDe(caso);

    const intento = borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);
    await expect(intento).rejects.toThrow(MENSAJE_DE_UN_ARCHIVO_DE_OTRO_CLIENTE);
    expect(await fotoDe(caso)).toEqual(antes);
    expect(await payload.findByID({ collection: "productos", id: ajeno.id, depth: 0, overrideAccess: true })).toMatchObject({ imagenDePrueba: caso.fotos[0]!.id });
  });

  it("con una foto del cliente en el sitio publicado de otro cliente no se borra nada", async () => {
    const caso = await unCaso();
    const otro = await crearClienta();
    const sitioAjeno = await crearSitio(otro);
    // La portada del otro sitio, apuntada a mano a una foto de este cliente (los borradores no se validan, y una carga vieja pudo dejarla).
    await payload.db.drizzle.execute(sql`
      UPDATE "sitios_blocks_sabrina_hero_escenas" SET "imagen_id" = ${caso.fotos[0]!.id}
      WHERE "_parent_id" IN (SELECT "id" FROM "sitios_blocks_sabrina_hero" WHERE "_parent_id" = ${sitioAjeno.id})`);
    const antes = await fotoDe(caso);

    const intento = borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);
    await expect(intento).rejects.toThrow(MENSAJE_DE_UN_ARCHIVO_DE_OTRO_CLIENTE);
    expect(await fotoDe(caso)).toEqual(antes);
  });
});

describe("los archivos que quedan después de confirmar (ronda 1)", () => {
  it("un borrado limpio deja la revisión contenidoParaBorrar con cada archivo, cerrada por el sistema", async () => {
    const caso = await unCaso({ conDebito: false });

    await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);

    const revisiones = await revisionesDeArchivos(caso.suscripcion);
    expect(revisiones).toHaveLength(1);
    expect(revisiones[0]!.resueltaEn).toBe(new Date(AHORA).toISOString());
    expect(revisiones[0]!.nota).toBe("Los archivos se borraron del disco.");
    for (const archivo of [...caso.fotos, caso.video]) expect(revisiones[0]!.detalle).toContain(archivo.filename!);
  });

  it("si el proceso se corta después de confirmar, queda abierta una revisión con cada archivo; los archivos se borran antes de llamar a Mercado Pago", async () => {
    const caso = await unCaso();
    const real = await vi.importActual<typeof import("node:fs/promises")>("node:fs/promises");
    let soltar: () => void = () => undefined;
    const suelto = new Promise<void>((resolver) => (soltar = resolver));
    const frenado = new Promise<void>((avisar) => {
      vi.mocked(unlink).mockImplementationOnce(async (ruta) => {
        avisar();
        await suelto;
        return real.unlink(ruta);
      });
    });

    const enCurso = borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);
    await frenado;

    // Ya confirmado, ningún archivo borrado: lo que queda dicho está en la base.
    expect(await cuantos("medios", caso.clienta)).toBe(0);
    expect((await guardada(caso.suscripcion)).estado).toBe("borrada");
    const abiertas = await revisionesDeArchivos(caso.suscripcion);
    expect(abiertas).toHaveLength(1);
    expect(abiertas[0]!.resueltaEn ?? null).toBeNull();
    for (const archivo of [...caso.fotos, caso.video]) expect(abiertas[0]!.detalle).toContain(archivo.filename!);
    expect(cancelacionesPedidas()).toEqual([]);

    soltar();
    await enCurso;
    expect(cancelacionesPedidas()).toEqual([caso.debito!.id]);
    expect((await revisionesDeArchivos(caso.suscripcion))[0]!.resueltaEn).toBe(new Date(AHORA).toISOString());
  });

  it("contenido que entra mientras se borra hace volver todo atrás", async () => {
    const caso = await unCaso();
    const antes = await fotoDe(caso);
    const original = payload.db.deleteMany.bind(payload.db);
    let colada: Medio | undefined;
    vi.spyOn(payload.db, "deleteMany").mockImplementation(async (argumentos) => {
      // Una subida del cliente que se confirma en su propia transacción en el medio del borrado.
      if (argumentos.collection === "videos" && colada === undefined) colada = await subirMedio(caso.clienta, "Foto subida a último momento");
      return original(argumentos);
    });

    await expect(borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps)).rejects.toThrow(MENSAJE_DE_CONTENIDO_QUE_ENTRO);

    vi.restoreAllMocks();
    expect(await fotoDe(caso)).toEqual({ ...(antes as object), medios: (antes as { medios: number }).medios + 1 });
    expect(colada).toBeDefined();
  });
});

describe("un cliente borrado no vuelve a tener suscripción (ronda 1)", () => {
  /** Un cliente dado de baja con su fecha de borrado pasada: sin una suscripción viva, un alta podría entrar. */
  async function deBaja(): Promise<Caso> {
    return unCaso({ conDebito: false, datos: { estado: "dadaDeBaja", bajaPedidaEn: dias(-80), terminadaEn: dias(-70), seBorraDesde: dias(-10) } });
  }

  function pedido(clienta: Pick<Clienta, "id">) {
    return { clientaId: clienta.id, periodicidad: "mensual" as const, medio: "automatico" as const, correoDelPagador: "romina@ejemplo.invalid", urlDeRetorno: RETORNO };
  }

  it("el alta, el a medida y las cortesías se niegan con su mensaje", async () => {
    const caso = await deBaja();
    const req = await peticionDe(axs);
    await borrarContenido(req, caso.suscripcion.id, deps);

    for (const pedirla of [
      () => iniciarSuscripcion(req, { ...pedido(caso.clienta), plan: "generico" }, deps),
      () => iniciarSuscripcionAMedida(req, pedido(caso.clienta), deps),
      () => pasarACortesia(req, caso.clienta.id, "Una cortesía para probar", deps),
      () => asegurarCortesia(payload, caso.clienta.id, "Una cortesía de la carga"),
    ]) {
      const intento = pedirla();
      await expect(intento).rejects.toBeInstanceOf(ReglaIncumplida);
      await expect(intento).rejects.toThrow(MENSAJE_DE_UN_CLIENTE_BORRADO);
    }
    const { totalDocs } = await payload.count({ collection: "suscripciones", where: { clienta: { equals: caso.clienta.id } }, overrideAccess: true });
    expect(totalDocs).toBe(1);
    expect(deps.proveedor.llamadas.filter((llamada) => llamada.metodo === "crearSuscripcion")).toEqual([]);
  });

  it("la ficha de una suscripción borrada no ofrece «Crear otra» ni cobrar el diseño o un extra", async () => {
    const caso = await deBaja();
    await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);

    const ficha = await fichaDeSuscripcion(await peticionDe(axs), caso.suscripcion.id, { ahora: deps.reloj.ahora() });
    expect(ficha?.acciones).toMatchObject({ crearOtra: false, cobroUnico: false, borrarContenido: false });
  });

  it("un alta que llega mientras se borra espera al borrado y se niega", async () => {
    const caso = await deBaja();
    const req: PayloadRequest = await peticionDe(axs);
    const original = payload.db.deleteMany.bind(payload.db);
    let soltar: () => void = () => undefined;
    const suelto = new Promise<void>((resolver) => (soltar = resolver));
    let avisar: () => void = () => undefined;
    const frenado = new Promise<void>((resolver) => (avisar = resolver));
    vi.spyOn(payload.db, "deleteMany").mockImplementation(async (argumentos) => {
      if (argumentos.collection === "productos") {
        avisar();
        await suelto;
      }
      return original(argumentos);
    });

    const borrado = borrarContenido(req, caso.suscripcion.id, deps);
    await frenado;
    // El manejo del rechazo se pone al crear el alta: apenas el borrado suelta el candado, el alta se niega mientras el borrado todavía
    // termina sus pasos de después, y un rechazo sin manejar en ese rato hace salir con error a toda la corrida.
    const alta = expect(iniciarSuscripcion(req, { ...pedido(caso.clienta), plan: "generico" }, deps)).rejects.toThrow(MENSAJE_DE_UN_CLIENTE_BORRADO);
    // El alta tiene tiempo de sobra para entrar si nadie la frena.
    await new Promise((resolver) => setTimeout(resolver, 400));
    soltar();

    await expect(borrado).resolves.toMatchObject({ personasBorradas: 1 });
    await alta;
    const { totalDocs } = await payload.count({
      collection: "suscripciones",
      where: { and: [{ clienta: { equals: caso.clienta.id } }, { estado: { not_in: ["dadaDeBaja", "borrada"] } }] },
      overrideAccess: true,
    });
    expect(totalDocs).toBe(0);
  });
});

describe("la ruta de borrar el contenido", () => {
  /** Vencida con el reloj de la máquina, que es el que usa la ruta. */
  const vencidaHoy = (): Partial<Suscripcion> => ({
    pagadoHasta: new Date(Date.now() - 400 * MS_DE_UN_DIA).toISOString(),
    inicioDelServicio: new Date(Date.now() - 430 * MS_DE_UN_DIA).toISOString(),
  });

  it("sin el nombre del cliente escrito tal como aparece se rechaza con su mensaje, y con él borra", async () => {
    const caso = await unCaso({ conDebito: false, datos: vencidaHoy() });
    const antes = await fotoDe(caso);

    for (const nombreDelCliente of ["", "otro cliente", caso.clienta.nombre.toUpperCase(), `${caso.clienta.nombre}x`]) {
      const respuesta = await pedir("POST", "/api/cobros/panel/axs/borrar-contenido", { como: axs, json: { suscripcionId: caso.suscripcion.id, nombreDelCliente }, cabeceras: cabeceras() });
      expect(respuesta.status).toBe(400);
      expect(await respuesta.json()).toEqual({ error: MENSAJE_SIN_EL_NOMBRE_DEL_CLIENTE });
    }
    expect(await fotoDe(caso)).toEqual(antes);

    const respuesta = await pedir("POST", "/api/cobros/panel/axs/borrar-contenido", {
      como: axs,
      json: { suscripcionId: caso.suscripcion.id, nombreDelCliente: ` ${caso.clienta.nombre} ` },
      cabeceras: cabeceras(),
    });
    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ ok: true, archivosBorrados: 4, personasBorradas: 1 });
    expect((await guardada(caso.suscripcion)).estado).toBe("borrada");
  });

  it("sin Content-Type JSON responde 415 sin mirar la sesión ni borrar nada", async () => {
    const caso = await unCaso({ conDebito: false, datos: vencidaHoy() });
    const antes = await fotoDe(caso);

    const respuesta = await pedir("POST", "/api/cobros/panel/axs/borrar-contenido", {
      como: axs,
      cabeceras: { ...cabeceras(), "Content-Type": "text/plain" },
    });
    expect(respuesta.status).toBe(415);
    expect(await fotoDe(caso)).toEqual(antes);
  });
});

describe("los cobros únicos pendientes al borrar el contenido (ola final)", () => {
  it("borrar el contenido anula el diseño y los extras pendientes del cliente, y deja los que ya se pagaron", async () => {
    const caso = await unCaso();
    const extra = await crearCobro(caso.clienta, { concepto: "extra", extra: "dominio", monto: 15000, venceEl: dias(2) });
    const mitad = await crearCobro(caso.clienta, { concepto: "mitadDelDiseno", monto: 150000, medio: "transferencia" });
    const pagado = await crearCobro(caso.clienta, { concepto: "diseno", monto: 300000, estado: "aprobado", aprobadoEn: dias(-140) });

    await borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps);

    const estados = [];
    for (const { id } of [extra, mitad, pagado]) estados.push((await payload.findByID({ collection: "cobros", id, depth: 0, overrideAccess: true })).estado);
    expect(estados).toEqual(["anulado", "anulado", "aprobado"]);
  });

  it("con una transferencia informada de un cobro único que espera, borrar se niega sin cambiar nada", async () => {
    const caso = await unCaso();
    const mitad = await crearCobro(caso.clienta, {
      concepto: "mitadDelDiseno",
      monto: 150000,
      medio: "transferencia",
      transferencia: { informadaEn: dias(-1), datosQueInformo: "Desde el Banco de Formosa." },
    });

    await expect(borrarContenido(await peticionDe(axs), caso.suscripcion.id, deps)).rejects.toThrow(MENSAJE_DE_UNA_TRANSFERENCIA_QUE_ESPERA);

    expect((await clientaGuardada(caso.clienta)).anonimizadaEn ?? null).toBeNull();
    expect((await guardada(caso.suscripcion)).estado).toBe("vencida");
    expect((await payload.findByID({ collection: "cobros", id: mitad.id, depth: 0, overrideAccess: true })).estado).toBe("pendiente");
  });
});
