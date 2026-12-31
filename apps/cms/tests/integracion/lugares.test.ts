import { Forbidden } from "payload";
import type { FieldAccess, Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { CABECERA_DE_VISTA_PREVIA, ContenidoDeSitioSchema, MOLDES, type Medio } from "@axs/cms-client";
import { seccionesDeMuestra } from "@axs/cms-client/fixtures";
import { Clientas } from "@/collections/Clientas";
import { LUGARES_INICIALES, lugaresDeMolde } from "@/globals/Parametros";
import type { Clienta, Sitio } from "@/payload-types";
import { lugaresDelSitio } from "@/secciones/lugares";
import { cargarContenidoDeSabrina } from "@/seed/contenidoDeSabrina";
import { VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS, firmarTokenDeVistaPrevia } from "@/secciones/vistaPrevia/token";
import {
  contenidoMinimoDeMarcaPersonal,
  contenidoMinimoDeSitio,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearSitio,
  obtenerPayloadDeTest,
  peticionDe,
  publicadoDe,
  subirMedio,
  ultimaVersionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { bloqueDesde } from "../soporte/formaDePayload";
import { erroresDe, esperarRechazo, guardarBorrador, publicar } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";

/**
 * Los lugares de un sitio (diseño, sección 4): cuántas secciones puede mostrar. Son los del parámetro de su molde más los
 * `lugaresAdicionales` de su cliente. La regla corre al publicar, en el servidor, también por la API; un borrador puede
 * pasarse y la vista previa lo avisa. Los topes del parámetro se leen del molde: crecen cuando el molde suma secciones.
 * El parámetro nace en 5 y los tests que lo cambian lo devuelven a 5: los demás cuentan con eso.
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

const TIPOS_DEL_MOLDE = Object.keys(MOLDES.marcaPersonal.tipos);
/**
 * Las secciones que el molde ofrece hoy, en un orden que arma un sitio válido: primero la portada, que es obligatoria y va al
 * principio, y las tres que le siguen en el contenido mínimo.
 */
const ORDEN = ["portada", "proposito", "marcas", "faq", "testimonios", "sobreMi", "comoTrabajo", "contacto", "galeria"] as const;

function mensajeDeLugares(lugares: number, visibles: number): string {
  return `Tu plan incluye ${lugares} lugares y el sitio muestra ${visibles} secciones. Ocultá ${visibles - lugares} para publicar.`;
}

/** Las secciones de `ORDEN` que vienen en el contenido mínimo de marca personal; las demás salen de los fixtures. */
const DEL_MINIMO: readonly string[] = ["portada", "proposito", "marcas", "faq"];

/**
 * Las primeras `visibles` secciones de `ORDEN` visibles y, a continuación, las `ocultas` que siguen, ocultas. Todas pasan
 * las demás reglas de publicación: lo único que puede rechazar un sitio con ellas es el límite de lugares. Las fotos son
 * del cliente.
 */
async function armarSecciones(clienta: Clienta, visibles: number, ocultas = 0): Promise<Array<Record<string, unknown>>> {
  const foto = async (medio: Medio) => (await subirMedio(clienta, medio.textoAlternativo)).id;
  const minimas = (await contenidoMinimoDeMarcaPersonal(clienta))["secciones"] as Array<Record<string, unknown>>;
  const secciones: Array<Record<string, unknown>> = [];
  for (const tipo of ORDEN.slice(0, visibles + ocultas)) {
    secciones.push(DEL_MINIMO.includes(tipo) ? minimas.find((bloque) => bloque["blockType"] === tipo)! : await bloqueDesde(seccionesDeMuestra[tipo], foto));
  }
  secciones.forEach((bloque, indice) => {
    bloque["visible"] = indice < visibles;
  });
  return secciones;
}

/** Un sitio de marca personal del cliente con esas secciones. En borrador, salvo que se pida publicado. */
async function sitioConSecciones(clienta: Clienta, visibles: number, ocultas = 0, opciones?: { publicado?: boolean }): Promise<Sitio> {
  return crearSitio(clienta, {
    publicado: opciones?.publicado ?? false,
    datos: { ...(await contenidoMinimoDeMarcaPersonal(clienta)), secciones: await armarSecciones(clienta, visibles, ocultas) },
  });
}

/** Opciones de la API local que hacen correr las reglas como esa persona. */
function como(usuario: UsuarioDeTest) {
  return { user: { ...usuario, collection: "usuarios" as const }, overrideAccess: false as const };
}

async function conLugaresAdicionales(clienta: Clienta, cantidad: number): Promise<void> {
  await payload.update({ collection: "clientas", id: clienta.id, data: { lugaresAdicionales: cantidad }, overrideAccess: true });
}

async function fijarElParametro(cantidad: number): Promise<Response> {
  const administradora = await crearAdministradorAxs();
  return pedir("POST", "/api/globals/parametros", { como: administradora, json: { lugaresPorMolde: { marcaPersonal: cantidad } } });
}

async function lugaresAdicionalesDe(clienta: Pick<Clienta, "id">): Promise<number | null | undefined> {
  return (await payload.findByID({ collection: "clientas", id: clienta.id, overrideAccess: true })).lugaresAdicionales;
}

describe("el parámetro lugaresPorMolde", () => {
  // Este test va primero: los de abajo cambian el valor guardado.
  it("el parámetro nace en 5 para marca personal", async () => {
    expect(LUGARES_INICIALES.marcaPersonal).toBe(5);
    expect(await lugaresDeMolde(payload, "marcaPersonal")).toBe(5);
  });

  it("rechaza menos que el mínimo del molde y más que sus tipos, con el mensaje", async () => {
    const minimo = MOLDES.marcaPersonal.minimoDeVisibles;
    const maximo = TIPOS_DEL_MOLDE.length;
    const mensaje = `Un sitio de este molde necesita entre ${minimo} y ${maximo} lugares.`;

    for (const fuera of [minimo - 1, maximo + 1]) {
      const respuesta = await fijarElParametro(fuera);
      expect(respuesta.status, String(fuera)).toBe(400);
      expect(await erroresDe(respuesta)).toEqual([expect.objectContaining({ path: "lugaresPorMolde.marcaPersonal", message: mensaje })]);
    }
    expect(await lugaresDeMolde(payload, "marcaPersonal")).toBe(5);

    for (const dentro of [minimo, maximo]) {
      expect((await fijarElParametro(dentro)).status, String(dentro)).toBe(200);
      expect(await lugaresDeMolde(payload, "marcaPersonal")).toBe(dentro);
    }
    await fijarElParametro(5);
  });

  it("el parámetro de lugares admite hasta 13, los trece tipos del molde", async () => {
    // Un lugar es una sección visible y un tipo no se repite: con los trece tipos el sitio puede mostrarlas todas.
    expect(TIPOS_DEL_MOLDE).toHaveLength(13);
    const respuesta = await fijarElParametro(13);
    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
    expect(await lugaresDeMolde(payload, "marcaPersonal")).toBe(13);

    const fuera = await fijarElParametro(14);
    expect(fuera.status).toBe(400);
    expect(await erroresDe(fuera)).toEqual([
      expect.objectContaining({ path: "lugaresPorMolde.marcaPersonal", message: `Un sitio de este molde necesita entre ${MOLDES.marcaPersonal.minimoDeVisibles} y 13 lugares.` }),
    ]);
    expect(await lugaresDeMolde(payload, "marcaPersonal")).toBe(13);
    await fijarElParametro(5);
  });

  it("acepta solo lugares enteros", async () => {
    const respuesta = await fijarElParametro(4.5);

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([
      expect.objectContaining({ path: "lugaresPorMolde.marcaPersonal", message: "Tiene que ser un número entero de lugares." }),
    ]);
    expect(await lugaresDeMolde(payload, "marcaPersonal")).toBe(5);
  });

  it("el parámetro de perfumes nace en 6, sus topes salen del molde y admite hasta 14", async () => {
    const minimo = MOLDES.perfumes.minimoDeVisibles;
    const maximo = Object.keys(MOLDES.perfumes.tipos).length;
    // Los 14 tipos del molde de perfumes, con los enlaces (tarea 7 del molde de perfumerías).
    expect([minimo, maximo]).toEqual([3, 14]);
    const mensaje = `Un sitio de este molde necesita entre ${minimo} y ${maximo} lugares.`;
    const administradora = await crearAdministradorAxs();
    const fijar = (cantidad: number) =>
      pedir("POST", "/api/globals/parametros", { como: administradora, json: { lugaresPorMolde: { perfumes: cantidad } } });

    expect(LUGARES_INICIALES.perfumes).toBe(6);
    expect(await lugaresDeMolde(payload, "perfumes")).toBe(6);

    for (const fuera of [minimo - 1, maximo + 1]) {
      const respuesta = await fijar(fuera);
      expect(respuesta.status, String(fuera)).toBe(400);
      expect(await erroresDe(respuesta)).toEqual([expect.objectContaining({ path: "lugaresPorMolde.perfumes", message: mensaje })]);
    }
    expect(await lugaresDeMolde(payload, "perfumes")).toBe(6);

    for (const dentro of [minimo, maximo]) {
      expect((await fijar(dentro)).status, String(dentro)).toBe(200);
      expect(await lugaresDeMolde(payload, "perfumes")).toBe(dentro);
    }
    // El de marca personal no se movió: cada molde tiene su parámetro.
    expect(await lugaresDeMolde(payload, "marcaPersonal")).toBe(5);
    await fijar(6);
  });

  it("el parámetro de comercios nace en 6 y sus topes salen del molde", async () => {
    const minimo = MOLDES.comercios.minimoDeVisibles;
    const maximo = Object.keys(MOLDES.comercios.tipos).length;
    // Los mismos tipos que perfumes (diseño del molde de comercios, 5.1).
    expect([minimo, maximo]).toEqual([3, 14]);
    const mensaje = `Un sitio de este molde necesita entre ${minimo} y ${maximo} lugares.`;
    const administradora = await crearAdministradorAxs();
    const fijar = (cantidad: number) =>
      pedir("POST", "/api/globals/parametros", { como: administradora, json: { lugaresPorMolde: { comercios: cantidad } } });

    expect(LUGARES_INICIALES.comercios).toBe(6);
    expect(await lugaresDeMolde(payload, "comercios")).toBe(6);

    for (const fuera of [minimo - 1, maximo + 1]) {
      const respuesta = await fijar(fuera);
      expect(respuesta.status, String(fuera)).toBe(400);
      expect(await erroresDe(respuesta)).toEqual([expect.objectContaining({ path: "lugaresPorMolde.comercios", message: mensaje })]);
    }
    expect(await lugaresDeMolde(payload, "comercios")).toBe(6);

    for (const dentro of [minimo, maximo]) {
      expect((await fijar(dentro)).status, String(dentro)).toBe(200);
      expect(await lugaresDeMolde(payload, "comercios")).toBe(dentro);
    }
    // Los de los otros moldes no se movieron.
    expect([await lugaresDeMolde(payload, "marcaPersonal"), await lugaresDeMolde(payload, "perfumes")]).toEqual([5, 6]);
    await fijar(6);
  });
});

describe("la regla de los lugares al publicar", () => {
  it("un borrador con más visibles que lugares se guarda", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioConSecciones(clienta, 5);

    const respuesta = await guardarBorrador(titular, sitio, { secciones: await armarSecciones(clienta, 7) });

    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
    expect((await ultimaVersionDe(sitio)).secciones?.filter((bloque) => bloque.visible)).toHaveLength(7);
  });

  it("no se publica con más visibles que lugares", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioConSecciones(clienta, 7);

    await esperarRechazo(sitio, () => publicar(titular, sitio), [{ path: "secciones", message: mensajeDeLugares(5, 7) }]);

    expect(await publicadoDe(sitio)).toBeNull();
  });

  it("se publica con tantos visibles como lugares, y las ocultas no ocupan lugar", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    // Siete secciones en el sitio, cinco visibles.
    const sitio = await sitioConSecciones(clienta, 5, 2);

    const respuesta = await publicar(titular, sitio);

    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
    expect((await publicadoDe(sitio))?.secciones).toHaveLength(7);
  });

  it("también se rechaza al crear el sitio publicando", async () => {
    const clienta = await crearClienta();
    const datos = { ...(await contenidoMinimoDeSitio(clienta)), ...(await contenidoMinimoDeMarcaPersonal(clienta)), secciones: await armarSecciones(clienta, 7) };

    const respuesta = await pedir("POST", "/api/sitios", { como: await crearAdministradorAxs(), json: { ...datos, _status: "published" } });

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([{ path: "secciones", message: mensajeDeLugares(5, 7) }]);
  });

  it("los lugares adicionales suman", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioConSecciones(clienta, 6);

    await esperarRechazo(sitio, () => publicar(titular, sitio), [{ path: "secciones", message: mensajeDeLugares(5, 6) }]);

    // Con uno adicional, las seis se publican; con siete, harían falta dos.
    await conLugaresAdicionales(clienta, 1);
    const respuesta = await publicar(titular, sitio);
    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
    expect((await publicadoDe(sitio))?.secciones?.filter((bloque) => bloque.visible)).toHaveLength(6);

    const sieteSecciones = { secciones: await armarSecciones(clienta, 7) };
    await esperarRechazo(sitio, () => publicar(titular, sitio, sieteSecciones), [{ path: "secciones", message: mensajeDeLugares(6, 7) }]);
    await conLugaresAdicionales(clienta, 2);
    expect((await publicar(titular, sitio, sieteSecciones)).status).toBe(200);
  });

  it("los lugares adicionales son del cliente: los de otro no suman", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    await conLugaresAdicionales(await crearClienta(), 5);
    const sitio = await sitioConSecciones(clienta, 6);

    await esperarRechazo(sitio, () => publicar(titular, sitio), [{ path: "secciones", message: mensajeDeLugares(5, 6) }]);
  });

  it("bajar el parámetro no despublica y la siguiente publicación se rechaza", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioConSecciones(clienta, 5, 0, { publicado: true });
    const antes = JSON.stringify(await publicadoDe(sitio));
    expect(antes).not.toBe("null");

    try {
      expect((await fijarElParametro(MOLDES.marcaPersonal.minimoDeVisibles)).status).toBe(200);

      // Lo publicado sigue igual: bajar el parámetro no toca el sitio.
      expect(JSON.stringify(await publicadoDe(sitio))).toBe(antes);

      await esperarRechazo(sitio, () => publicar(titular, sitio), [
        { path: "secciones", message: mensajeDeLugares(MOLDES.marcaPersonal.minimoDeVisibles, 5) },
      ]);
      expect(JSON.stringify(await publicadoDe(sitio))).toBe(antes);
    } finally {
      await fijarElParametro(5);
    }
  });

  it("Sabrina no tiene límite de lugares", async () => {
    const sitio = await cargarContenidoDeSabrina(payload);

    expect(await lugaresDelSitio(payload, sitio)).toBeNull();
    expect((await publicadoDe(sitio))?.secciones?.filter((bloque) => bloque.visible)).toHaveLength(12);

    // También al publicar de nuevo por la API, con las 12 visibles.
    const respuesta = await publicar(await crearAdministradorAxs(), sitio);
    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
  });

  it("los lugares de un sitio son los del parámetro más los adicionales de su cliente", async () => {
    const clienta = await crearClienta();
    const sitio = await sitioConSecciones(clienta, 3);
    expect(await lugaresDelSitio(payload, sitio)).toBe(5);

    await conLugaresAdicionales(clienta, 3);

    expect(await lugaresDelSitio(payload, sitio)).toBe(8);
  });
});

describe("lugaresAdicionales de la clienta", () => {
  it("nace en 0", async () => {
    expect(await lugaresAdicionalesDe(await crearClienta())).toBe(0);
  });

  it("una persona del cliente no cambia sus lugares adicionales", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);

    const porRest = await pedir("PATCH", `/api/clientas/${clienta.id}`, { como: titular, json: { lugaresAdicionales: 4 } });

    expect(porRest.status).toBe(403);
    expect(await lugaresAdicionalesDe(clienta)).toBe(0);

    // Por la API local con su usuario y `overrideAccess: false`, tampoco.
    await expect(
      payload.update({
        collection: "clientas",
        id: clienta.id,
        data: { lugaresAdicionales: 4 },
        ...como(titular),
      }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(await lugaresAdicionalesDe(clienta)).toBe(0);
  });

  it("Axs sí los cambia", async () => {
    const clienta = await crearClienta();

    const respuesta = await pedir("PATCH", `/api/clientas/${clienta.id}`, { como: await crearAdministradorAxs(), json: { lugaresAdicionales: 4 } });

    expect(respuesta.status).toBe(200);
    expect(await lugaresAdicionalesDe(clienta)).toBe(4);
  });

  it("el acceso de campo solo deja a quien edita clientas (y crea, a quien las crea)", async () => {
    const campo = Clientas.fields.find((candidato) => "name" in candidato && candidato.name === "lugaresAdicionales");
    const acceso = campo && "access" in campo ? campo.access : undefined;
    if (!acceso?.create || !acceso.update) throw new Error("lugaresAdicionales no tiene acceso de alta y de edición");
    const crear: FieldAccess = acceso.create;
    const editar: FieldAccess = acceso.update;
    const de = async (permisos: Parameters<typeof crearPerfil>[0]["permisos"]) =>
      peticionDe(await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [await crearPerfil({ tipo: "axs", permisos })] }));
    const conVer = await de(["clientas.ver"]);
    const conEditar = await de(["clientas.editar"]);
    const conCrear = await de(["clientas.crear"]);

    expect(await editar({ req: conVer })).toBe(false);
    expect(await crear({ req: conVer })).toBe(false);
    expect(await editar({ req: conEditar })).toBe(true);
    expect(await crear({ req: conEditar })).toBe(false);
    expect(await crear({ req: conCrear })).toBe(true);
    expect(await editar({ req: conCrear })).toBe(false);
  });

  it("tiene que ser un entero desde 0", async () => {
    const clienta = await crearClienta();
    const administradora = await crearAdministradorAxs();

    for (const invalido of [-1, 1.5]) {
      const respuesta = await pedir("PATCH", `/api/clientas/${clienta.id}`, { como: administradora, json: { lugaresAdicionales: invalido } });
      expect(respuesta.status, String(invalido)).toBe(400);
      expect(await erroresDe(respuesta)).toEqual([
        expect.objectContaining({ path: "lugaresAdicionales", message: "Tiene que ser un número entero, desde 0." }),
      ]);
    }
    expect(await lugaresAdicionalesDe(clienta)).toBe(0);
  });
});

describe("la vista previa avisa los lugares", () => {
  let contador = 0;

  function conToken(slug: string, sitio: Pick<Sitio, "id">, persona: Pick<UsuarioDeTest, "id">): Promise<Response> {
    contador += 1;
    const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: persona.id }, payload.secret, new Date());
    return pedir("GET", `/api/sitios/${slug}/contenido`, { cabeceras: { "x-forwarded-for": `203.0.113.${contador}`, [CABECERA_DE_VISTA_PREVIA]: token } });
  }

  it("el borrador con más visibles que lugares trae el aviso, con el mismo mensaje del rechazo", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioConSecciones(clienta, 7);

    const cuerpo = ContenidoDeSitioSchema.parse(await (await conToken(clienta.slug, sitio, titular)).json());

    expect(cuerpo.avisos).toContain(mensajeDeLugares(5, 7));
  });

  it("la vista al costado del editor también: avisa con lo que la persona tiene escrito sin guardar", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioConSecciones(clienta, 5);
    const token = firmarTokenDeVistaPrevia({ sitio: sitio.id, persona: titular.id }, payload.secret, new Date(), VIDA_DEL_TOKEN_EN_VIVO_EN_MINUTOS);
    const enviar = async (secciones: unknown) =>
      ContenidoDeSitioSchema.parse(
        await (await pedir("POST", `/api/sitios/${clienta.slug}/vista-previa`, { cabeceras: { [CABECERA_DE_VISTA_PREVIA]: token }, json: { datos: { secciones } } })).json(),
      );

    // Lo guardado cabe en los 5 lugares; lo que se está escribiendo, no.
    expect((await enviar(await armarSecciones(clienta, 7))).avisos).toContain(mensajeDeLugares(5, 7));
    expect(((await enviar(await armarSecciones(clienta, 5, 2))).avisos ?? []).filter((aviso) => aviso.startsWith("Tu plan incluye"))).toEqual([]);
  });

  it("con los lugares justos no avisa nada de lugares", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const sitio = await sitioConSecciones(clienta, 5, 2);

    const cuerpo = ContenidoDeSitioSchema.parse(await (await conToken(clienta.slug, sitio, titular)).json());

    expect((cuerpo.avisos ?? []).filter((aviso) => aviso.startsWith("Tu plan incluye"))).toEqual([]);
  });
});
