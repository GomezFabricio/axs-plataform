import type { Field, Payload, PayloadRequest } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { Sitios, soloAxsCambiaMoldeYClienta } from "@/collections/Sitios";
import type { Clienta, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado } from "@/permisos/errores";
import { soloArchivosDeLaClientaDelSitio } from "@/secciones/bloques/comunes";
import { camposDeArriba } from "@/secciones/reglas/recorrer";
import {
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
import { pedir } from "../soporte/http";

/**
 * La colección `sitios`: quién lee y quién edita el sitio de cada cliente, y que nada de un cliente
 * llegue a otro por ningún camino (la lista, un documento, el borrador, las versiones y restaurar
 * una). Cada rechazo comprueba además que nada cambió. Los permisos de publicar llegan en la tarea 8
 * y las reglas del molde en las tareas 6 y 7.
 */

const MENSAJE_SOLO_AXS = "Solo Axs cambia el molde o el cliente de un sitio.";
const MENSAJE_SOLO_PUBLICADO = "El cliente y el molde de un sitio solo se cambian al guardarlo publicado, no como borrador.";

let payload: Payload;

/** Las opciones que hacen correr las reglas de acceso reales como esa persona. */
function como(usuario: UsuarioDeTest) {
  return { overrideAccess: false as const, user: { ...usuario, collection: "usuarios" as const } };
}

/** Un cliente con su sitio publicado y su Titular. */
async function clienteConSitio(): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
  const clienta = await crearClienta();
  return { clienta, sitio: await crearSitio(clienta), titular: await crearDuena(clienta) };
}

/** Las versiones de un sitio, leídas sin reglas de acceso. */
async function versionesDe(sitio: Pick<Sitio, "id">) {
  const { docs } = await payload.findVersions({
    collection: "sitios",
    where: { parent: { equals: sitio.id } },
    depth: 0,
    pagination: false,
    overrideAccess: true,
  });
  return docs;
}

/** Lo guardado de un sitio que cambiaría si alguien lo tocara. */
async function estadoDe(sitio: Pick<Sitio, "id">) {
  const ultima = await ultimaVersionDe(sitio);
  return { nombre: ultima.nombre, clienta: ultima.clienta, actualizado: ultima.updatedAt, versiones: (await versionesDe(sitio)).length };
}

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

describe("leer el sitio", () => {
  it("una persona con sitio.ver lee el sitio de su cliente y no el de otro, por REST", async () => {
    const propio = await clienteConSitio();
    const ajeno = await clienteConSitio();

    const lista = await pedir("GET", "/api/sitios", { como: propio.titular });
    const propioPorId = await pedir("GET", `/api/sitios/${propio.sitio.id}`, { como: propio.titular });
    const ajenoPorId = await pedir("GET", `/api/sitios/${ajeno.sitio.id}`, { como: propio.titular });

    expect(lista.status).toBe(200);
    const cuerpo = (await lista.json()) as { docs: Array<{ id: number }> };
    expect(cuerpo.docs.map((doc) => doc.id)).toEqual([propio.sitio.id]);
    expect(propioPorId.status).toBe(200);
    expect(ajenoPorId.status).toBe(404);
    expect(JSON.stringify(await ajenoPorId.json())).not.toContain(ajeno.clienta.nombre);
  });

  it("una persona con sitio.ver lee el sitio de su cliente y no el de otro, por la API local", async () => {
    const propio = await clienteConSitio();
    const ajeno = await clienteConSitio();

    const lista = await payload.find({ collection: "sitios", depth: 0, ...como(propio.titular) });
    const ajenoPorId = payload.findByID({ collection: "sitios", id: ajeno.sitio.id, depth: 0, ...como(propio.titular) });

    expect(lista.docs.map((doc) => doc.id)).toEqual([propio.sitio.id]);
    await expect(ajenoPorId).rejects.toThrow();
  });

  it("nadie sin sesión lee un sitio por la API de Payload", async () => {
    const { sitio } = await clienteConSitio();

    const lista = await pedir("GET", "/api/sitios");
    const porId = await pedir("GET", `/api/sitios/${sitio.id}`);

    expect(lista.status).toBe(403);
    expect(porId.status).toBe(403);
  });

  it("una persona de Axs lee el sitio de cualquier cliente", async () => {
    const { sitio } = await clienteConSitio();
    const axs = await crearAdministradorAxs();

    const respuesta = await pedir("GET", `/api/sitios/${sitio.id}`, { como: axs });

    expect(respuesta.status).toBe(200);
  });

  it("con solo sitio.ver se lee el sitio del propio cliente, incluido el borrador", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const soloVer = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["sitio.ver"] })],
    });

    const publicado = await pedir("GET", `/api/sitios/${sitio.id}`, { como: soloVer });
    const borrador = await pedir("GET", `/api/sitios/${sitio.id}?draft=true`, { como: soloVer });

    expect(publicado.status).toBe(200);
    expect(borrador.status).toBe(200);
  });

  it("sin sitio.ver no se lee ningún sitio, ni el del propio cliente", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const sinPermiso = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["clientas.ver"] })],
    });

    const lista = await pedir("GET", "/api/sitios", { como: sinPermiso });
    const porId = await pedir("GET", `/api/sitios/${sitio.id}`, { como: sinPermiso });

    expect(lista.status).toBe(403);
    expect(porId.status).toBe(403);
  });
});

describe("borradores y versiones entre clientes", () => {
  it("la Titular lee los borradores y las versiones de su propio sitio", async () => {
    // Control de los demás tests de este bloque: sin esto, "no ve nada ajeno" también pasaría si no viera nada.
    const { sitio, titular } = await clienteConSitio();

    const borrador = await pedir("GET", `/api/sitios/${sitio.id}?draft=true`, { como: titular });
    const versiones = await pedir("GET", `/api/sitios/versions?where[parent][equals]=${sitio.id}`, { como: titular });

    expect(borrador.status).toBe(200);
    expect(versiones.status).toBe(200);
    expect(((await versiones.json()) as { docs: unknown[] }).docs.length).toBeGreaterThan(0);
  });

  it("una persona de otro cliente no lee las versiones de un sitio", async () => {
    const ajeno = await clienteConSitio();
    const propio = await clienteConSitio();
    const [versionAjena] = await versionesDe(ajeno.sitio);
    if (!versionAjena) throw new Error("El sitio ajeno no tiene versiones");

    const lista = await pedir("GET", "/api/sitios/versions", { como: propio.titular });
    const listaDelAjeno = await pedir("GET", `/api/sitios/versions?where[parent][equals]=${ajeno.sitio.id}`, {
      como: propio.titular,
    });
    const porId = await pedir("GET", `/api/sitios/versions/${versionAjena.id}`, { como: propio.titular });
    const borrador = await pedir("GET", `/api/sitios/${ajeno.sitio.id}?draft=true`, { como: propio.titular });
    const local = await payload.findVersions({ collection: "sitios", depth: 0, ...como(propio.titular) });

    expect(lista.status).toBe(200);
    const propias = (await lista.json()) as { docs: Array<{ parent: number }> };
    expect(propias.docs.length).toBeGreaterThan(0);
    expect(propias.docs.every((version) => version.parent === propio.sitio.id)).toBe(true);
    expect(((await listaDelAjeno.json()) as { docs: unknown[] }).docs).toEqual([]);
    // Payload 3.93.0 responde 403 a una versión que no es de la persona y 404 a un documento (publicado o
    // borrador) que no es suyo: la lectura por id filtra por la regla y no encuentra nada.
    expect(porId.status).toBe(403);
    expect(JSON.stringify(await porId.json())).not.toContain(ajeno.clienta.nombre);
    expect(borrador.status).toBe(404);
    expect(JSON.stringify(await borrador.json())).not.toContain(ajeno.clienta.nombre);
    expect(local.docs.length).toBeGreaterThan(0);
    expect(local.docs.every((version) => version.parent === propio.sitio.id)).toBe(true);
  });

  it("una persona de otro cliente no ve los borradores de un sitio ajeno al listar con draft=true", async () => {
    const ajeno = await clienteConSitio();
    const propio = await clienteConSitio();

    const respuesta = await pedir("GET", "/api/sitios?draft=true", { como: propio.titular });

    expect(respuesta.status).toBe(200);
    const cuerpo = (await respuesta.json()) as { docs: Array<{ id: number }> };
    expect(cuerpo.docs.map((doc) => doc.id)).toEqual([propio.sitio.id]);
    expect(JSON.stringify(cuerpo)).not.toContain(ajeno.clienta.nombre);
  });

  it("la regla de leer versiones filtra por el cliente del sitio", async () => {
    const { clienta, titular } = await clienteConSitio();
    const axs = await crearAdministradorAxs();
    const readVersions = Sitios.access?.readVersions;
    if (!readVersions) throw new Error("Sitios no tiene regla para leer versiones");

    const deLaTitular = await readVersions({ req: await peticionDe(titular) });
    const deAxs = await readVersions({ req: await peticionDe(axs) });

    expect(deLaTitular).toEqual({ "version.clienta": { in: [clienta.id] } });
    expect(deAxs).toBe(true);
  });

  it("una persona de otro cliente no restaura una versión de un sitio ajeno", async () => {
    const ajeno = await clienteConSitio();
    const propio = await clienteConSitio();
    const [versionAjena] = await versionesDe(ajeno.sitio);
    if (!versionAjena) throw new Error("El sitio ajeno no tiene versiones");
    const antes = await estadoDe(ajeno.sitio);

    const respuesta = await pedir("POST", `/api/sitios/versions/${versionAjena.id}`, { como: propio.titular });

    // Restaurar es una escritura: Payload responde 403 a quien no puede editar ese sitio.
    expect(respuesta.status).toBe(403);
    expect(await estadoDe(ajeno.sitio)).toEqual(antes);
  });

  it("tampoco una versión en borrador de un sitio ajeno, aunque el sitio la restaure como borrador: la misma respuesta", async () => {
    const ajeno = await clienteConSitio();
    const propio = await clienteConSitio();
    await pedir("PATCH", `/api/sitios/${ajeno.sitio.id}?draft=true`, { como: ajeno.titular, json: { nombre: "Un borrador" } });
    const borrador = (await versionesDe(ajeno.sitio)).find((version) => (version.version as { _status?: string })._status === "draft");
    if (!borrador) throw new Error("El sitio ajeno no tiene una versión en borrador");
    const antes = await estadoDe(ajeno.sitio);

    const sinModo = await pedir("POST", `/api/sitios/versions/${borrador.id}`, { como: propio.titular });
    const conModo = await pedir("POST", `/api/sitios/versions/${borrador.id}?draft=true`, { como: propio.titular });

    expect(sinModo.status).toBe(403);
    expect(await sinModo.json()).toEqual(await conModo.json());
    expect(await estadoDe(ajeno.sitio)).toEqual(antes);
  });
});

describe("editar el sitio", () => {
  it("una persona de otro cliente no restaura como borrador una versión de un sitio ajeno", async () => {
    const ajeno = await clienteConSitio();
    const propio = await clienteConSitio();
    const [versionAjena] = await versionesDe(ajeno.sitio);
    if (!versionAjena) throw new Error("El sitio ajeno no tiene versiones");
    const antes = await estadoDe(ajeno.sitio);

    const respuesta = await pedir("POST", `/api/sitios/versions/${versionAjena.id}?draft=true`, {
      como: propio.titular,
    });

    expect(respuesta.status).toBe(403);
    expect(await estadoDe(ajeno.sitio)).toEqual(antes);
  });

  it("con sitio.editar se guarda un borrador del sitio propio sin tocar lo publicado", async () => {
    const { sitio, titular } = await clienteConSitio();

    const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, {
      como: titular,
      json: { nombre: "Nombre en borrador" },
    });

    expect(respuesta.status).toBe(200);
    expect((await ultimaVersionDe(sitio)).nombre).toBe("Nombre en borrador");
    expect((await publicadoDe(sitio))?.nombre).toBe(sitio.nombre);
  });

  it("una persona de otro cliente no guarda un borrador del sitio ajeno", async () => {
    const ajeno = await clienteConSitio();
    const propio = await clienteConSitio();
    const antes = await estadoDe(ajeno.sitio);

    const respuesta = await pedir("PATCH", `/api/sitios/${ajeno.sitio.id}?draft=true`, {
      como: propio.titular,
      json: { nombre: "Tomado por otro cliente" },
    });

    expect(respuesta.status).toBe(403);
    expect(await estadoDe(ajeno.sitio)).toEqual(antes);
  });

  it("con solo sitio.ver no se edita el sitio", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const soloVer = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["sitio.ver"] })],
    });
    const antes = await estadoDe(sitio);

    const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, {
      como: soloVer,
      json: { nombre: "Sin permiso" },
    });

    expect(respuesta.status).toBe(403);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("solo Axs crea y borra un sitio", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const axs = await crearAdministradorAxs();
    const datos = { ...(await contenidoMinimoDeSitio(clienta)), _status: "published" };

    const creaLaTitular = await pedir("POST", "/api/sitios", { como: titular, json: datos });
    const { totalDocs: sitiosTrasElRechazo } = await payload.count({
      collection: "sitios",
      where: { clienta: { equals: clienta.id } },
      overrideAccess: true,
    });
    const creaAxs = await pedir("POST", "/api/sitios", { como: axs, json: datos });
    const creado = ((await creaAxs.json()) as { doc: { id: number } }).doc;
    const borraLaTitular = await pedir("DELETE", `/api/sitios/${creado.id}`, { como: titular });
    const sigue = await payload.count({ collection: "sitios", where: { id: { equals: creado.id } }, overrideAccess: true });
    const borraAxs = await pedir("DELETE", `/api/sitios/${creado.id}`, { como: axs });

    expect(creaLaTitular.status).toBe(403);
    expect(sitiosTrasElRechazo).toBe(0);
    expect(creaAxs.status).toBe(201);
    expect(borraLaTitular.status).toBe(403);
    expect(sigue.totalDocs).toBe(1);
    expect(borraAxs.status).toBe(200);
  });

  it("un cliente tiene un solo sitio", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const axs = await crearAdministradorAxs();
    const datos = { ...(await contenidoMinimoDeSitio(clienta)), _status: "draft" };

    const segundo = await pedir("POST", "/api/sitios?draft=true", { como: axs, json: datos });

    expect(segundo.status).toBe(400);
    const { totalDocs } = await payload.count({
      collection: "sitios",
      where: { clienta: { equals: clienta.id } },
      overrideAccess: true,
    });
    expect(totalDocs).toBe(1);
    expect((await publicadoDe(sitio))?.id).toBe(sitio.id);
  });
});

describe("cambiar el molde o el cliente de un sitio", () => {
  it("la Titular no cambia el cliente de su sitio por REST: el acceso de campo lo descarta", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const otra = await crearClienta();

    const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, {
      como: titular,
      json: { clienta: otra.id, nombre: "Otro nombre" },
    });

    expect(respuesta.status).toBe(200);
    const despues = await ultimaVersionDe(sitio);
    expect(despues.clienta).toBe(clienta.id);
    expect(despues.nombre).toBe("Otro nombre");
  });

  it("la Titular no cambia el cliente de su sitio aunque la regla de acceso no corra", async () => {
    // Con `overrideAccess: true` no corren ni la regla de la colección ni el acceso de campo: queda
    // solo el hook.
    const { clienta, sitio, titular } = await clienteConSitio();
    const otra = await crearClienta();

    const intento = payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { clienta: otra.id },
      draft: true,
      overrideAccess: true,
      user: { ...titular, collection: "usuarios" },
    });

    await expect(intento).rejects.toThrow(new PermisoDenegado(MENSAJE_SOLO_AXS).message);
    expect((await ultimaVersionDe(sitio)).clienta).toBe(clienta.id);
  });

  it("el hook compara con lo guardado y no con las claves que trae el pedido", async () => {
    // Mandar el mismo cliente (o el mismo molde) no es un cambio, y nada de eso se decide por la
    // presencia de la clave.
    const { clienta, sitio, titular } = await clienteConSitio();

    const guardado = await payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { clienta: clienta.id, molde: "sabrina", nombre: "Mismo cliente" },
      draft: true,
      overrideAccess: true,
      user: { ...titular, collection: "usuarios" },
    });

    expect(guardado.nombre).toBe("Mismo cliente");
  });

  it("el hook también rechaza un molde distinto del guardado", async () => {
    // Hoy existe un solo molde y el campo no deja elegir otro: se llama al hook con un dato que
    // Payload no habría dejado pasar para aislar la regla del molde.
    const { clienta, sitio, titular } = await clienteConSitio();
    const req = await peticionDe(titular);

    const intento = soloAxsCambiaMoldeYClienta({
      data: { molde: "perfumeria" },
      originalDoc: { clienta: clienta.id, molde: "sabrina" },
      operation: "update",
      req,
      collection: Sitios,
      context: {},
      id: sitio.id,
    } as never);

    await expect(intento).rejects.toThrow(MENSAJE_SOLO_AXS);
  });

  it("el molde de Casa Benítez, que se quitó, sigue en la base pero el panel no lo ofrece y ningún sitio nuevo lo usa (D4 del rediseño)", async () => {
    // El valor está en el tipo enumerado de la base (las migraciones no se editan): las opciones del campo lo conservan, así el
    // esquema no cambia, y el `filterOptions` lo deja afuera de lo que se elige y de lo que se guarda.
    const campo = Sitios.fields.find((candidato) => "name" in candidato && candidato.name === "molde") as Extract<Field, { type: "select" }>;
    const valores = (campo.options as Array<{ value: string }>).map((opcion) => opcion.value);
    const ofrecidos = (campo.filterOptions!({ data: {}, options: campo.options, req: {} as never, siblingData: {} }) as Array<{ value: string }>).map(
      (opcion) => opcion.value,
    );
    expect(valores).toEqual(["sabrina", "marcaPersonal", "perfumes", "casaBenitez", "decants", "axs", "comercios"]);
    expect(ofrecidos).toEqual(["sabrina", "marcaPersonal", "perfumes", "decants", "axs", "comercios"]);

    const clienta = await crearClienta();
    // Sin molde no hay nada que se pueda guardar: la regla 1 rechaza cada sección, la paleta y el estilo, antes que el campo.
    await expect(crearSitio(clienta, { datos: { molde: "casaBenitez" } })).rejects.toThrow("secciones.0");
    const { totalDocs } = await payload.count({ collection: "sitios", where: { clienta: { equals: clienta.id } }, overrideAccess: true });
    expect(totalDocs).toBe(0);
  });

  it("el cliente y el molde solo los fija quien tiene clientas.crear y clientas.editar: el acceso de campo", async () => {
    // El acceso de campo es la primera barrera (la segunda es el hook): no corre con `overrideAccess: true`.
    const { titular } = await clienteConSitio();
    const axs = await crearAdministradorAxs();
    const reqTitular = await peticionDe(titular);
    const reqAxs = await peticionDe(axs);

    for (const nombre of ["clienta", "molde"]) {
      const campo = camposDeArriba(Sitios.fields).find((candidato) => "name" in candidato && candidato.name === nombre);
      const acceso = campo && "access" in campo ? campo.access : undefined;
      if (!acceso?.create || !acceso.update) throw new Error(`${nombre} no tiene acceso de campo`);
      const args = (req: PayloadRequest) => ({ req }) as never;

      expect(await acceso.create(args(reqTitular)), `crear ${nombre} la Titular`).toBe(false);
      expect(await acceso.update(args(reqTitular)), `editar ${nombre} la Titular`).toBe(false);
      expect(await acceso.create(args(reqAxs)), `crear ${nombre} Axs`).toBe(true);
      expect(await acceso.update(args(reqAxs)), `editar ${nombre} Axs`).toBe(true);
    }
  });

  it("el Dueño de Axs cambia el cliente de un sitio al guardarlo publicado", async () => {
    const { sitio } = await clienteConSitio();
    const otra = await crearClienta();
    const axs = await crearAdministradorAxs();
    // Un sitio nuevo del cliente destino ofrece fotos de ese cliente: las del sitio de origen no valen.
    const fotoDelDestino = await subirMedio(otra);

    const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}`, {
      como: axs,
      json: {
        clienta: otra.id,
        secciones: (await ultimaVersionDe(sitio)).secciones?.map((seccion) =>
          seccion.blockType === "sabrinaHero"
            ? { ...seccion, escenas: seccion.escenas?.map((escena) => ({ ...escena, imagen: fotoDelDestino.id })) }
            : seccion,
        ),
      },
    });

    expect(respuesta.status).toBe(200);
    expect((await publicadoDe(sitio))?.clienta).toBe(otra.id);
    expect((await ultimaVersionDe(sitio)).clienta).toBe(otra.id);
  });

  it("el cliente de un sitio no cambia en un borrador: el sitio no puede quedar con dos dueños", async () => {
    // La fila publicada seguiría siendo del cliente de origen y el último borrador, del de destino.
    const { clienta, sitio } = await clienteConSitio();
    const otra = await crearClienta();
    const axs = await crearAdministradorAxs();
    const antes = await estadoDe(sitio);

    const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, {
      como: axs,
      json: { clienta: otra.id },
    });

    expect(respuesta.status).toBe(400);
    expect(JSON.stringify(await respuesta.json())).toContain(MENSAJE_SOLO_PUBLICADO);
    expect(await estadoDe(sitio)).toEqual(antes);
    expect((await publicadoDe(sitio))?.clienta).toBe(clienta.id);
  });

  /** Pasa el sitio a otro cliente con un guardado publicado de Axs (con las fotos del destino); devuelve la versión de antes. */
  async function pasarAOtroCliente(sitio: Sitio, origen: Clienta, destino: Clienta, axs: UsuarioDeTest) {
    const fotoDelDestino = await subirMedio(destino);
    const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}`, {
      como: axs,
      json: {
        clienta: destino.id,
        secciones: (await ultimaVersionDe(sitio)).secciones?.map((seccion) =>
          seccion.blockType === "sabrinaHero"
            ? { ...seccion, escenas: seccion.escenas?.map((escena) => ({ ...escena, imagen: fotoDelDestino.id })) }
            : seccion,
        ),
      },
    });
    expect(respuesta.status).toBe(200);
    const anterior = (await versionesDe(sitio)).find((version) => version.version.clienta === origen.id);
    if (!anterior) throw new Error("No hay una versión del cliente de origen");
    return anterior;
  }

  it("restaurar como borrador la versión de antes de un cambio de cliente se rechaza: el sitio no queda con dos dueños", async () => {
    // La restauración como borrador solo escribe una versión nueva y deja intacta la fila publicada.
    const { clienta, sitio } = await clienteConSitio();
    const otra = await crearClienta();
    const axs = await crearAdministradorAxs();
    const anterior = await pasarAOtroCliente(sitio, clienta, otra, axs);
    const antes = await estadoDe(sitio);

    const respuesta = await pedir("POST", `/api/sitios/versions/${anterior.id}?draft=true`, { como: axs });

    expect(respuesta.status).toBe(400);
    expect(JSON.stringify(await respuesta.json())).toContain(MENSAJE_SOLO_PUBLICADO);
    expect(await estadoDe(sitio)).toEqual(antes);
    expect((await publicadoDe(sitio))?.clienta).toBe(otra.id);
  });

  it("restaurar publicando la versión de antes de un cambio de cliente lo devuelve al de origen, fila publicada incluida", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const otra = await crearClienta();
    const axs = await crearAdministradorAxs();
    const anterior = await pasarAOtroCliente(sitio, clienta, otra, axs);

    const respuesta = await pedir("POST", `/api/sitios/versions/${anterior.id}`, { como: axs });

    expect(respuesta.status).toBe(200);
    expect((await publicadoDe(sitio))?.clienta).toBe(clienta.id);
    expect((await ultimaVersionDe(sitio)).clienta).toBe(clienta.id);
  });

  it("restaurar como borrador una versión del mismo cliente sigue pasando", async () => {
    const { sitio } = await clienteConSitio();
    const axs = await crearAdministradorAxs();
    const [version] = await versionesDe(sitio);
    if (!version) throw new Error("El sitio no tiene versiones");

    const respuesta = await pedir("POST", `/api/sitios/versions/${version.id}?draft=true`, { como: axs });

    expect(respuesta.status).toBe(200);
  });

  it("el molde de un sitio no cambia en un borrador: se llama al hook, porque hay un solo molde", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const req = await peticionDe(await crearAdministradorAxs());

    const intento = soloAxsCambiaMoldeYClienta({
      data: { molde: "perfumeria", _status: "draft" },
      originalDoc: { clienta: clienta.id, molde: "sabrina" },
      operation: "update",
      req,
      collection: Sitios,
      context: {},
      id: sitio.id,
    } as never);

    await expect(intento).rejects.toThrow(MENSAJE_SOLO_PUBLICADO);
  });

  it("un guardado que no cambia el cliente ni el molde pasa también como borrador", async () => {
    const { clienta, sitio } = await clienteConSitio();
    const axs = await crearAdministradorAxs();

    const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, {
      como: axs,
      json: { clienta: clienta.id, molde: "sabrina", nombre: "Mismo cliente en borrador" },
    });

    expect(respuesta.status).toBe(200);
  });

  it("el actor de sistema cambia el cliente al guardar publicado: la carga inicial y la copia lo necesitan", async () => {
    const { sitio } = await clienteConSitio();
    const otra = await crearClienta();
    const fotoDelDestino = await subirMedio(otra);
    const secciones = (await ultimaVersionDe(sitio)).secciones?.map((seccion) =>
      seccion.blockType === "sabrinaHero"
        ? { ...seccion, escenas: seccion.escenas?.map((escena) => ({ ...escena, imagen: fotoDelDestino.id })) }
        : seccion,
    );

    await payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { clienta: otra.id, secciones } as never,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    expect((await publicadoDe(sitio))?.clienta).toBe(otra.id);
  });
});

describe("lo que el panel ofrece", () => {
  it("no ofrece duplicar un sitio: un cliente tiene uno solo y el duplicado nunca podría guardarse", () => {
    expect(Sitios.disableDuplicate).toBe(true);
  });

  it("el menú oculta Sitios a quien no tiene sitio.ver", async () => {
    const clienta = await crearClienta();
    const sin = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["clientas.ver"] })],
    });
    const con = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["sitio.ver"] })],
    });
    const hidden = Sitios.admin?.hidden;
    if (typeof hidden !== "function") throw new Error("Sitios no tiene admin.hidden");

    expect(hidden({ user: { ...sin, collection: "usuarios" } as never })).toBe(true);
    expect(hidden({ user: { ...con, collection: "usuarios" } as never })).toBe(false);
  });

  it("las fotos que se ofrecen en un bloque son las del cliente del sitio, aunque edite alguien de Axs", async () => {
    const axs = await crearAdministradorAxs();
    const req = await peticionDe(axs);

    const filtro = await soloArchivosDeLaClientaDelSitio({
      data: { clienta: 7 },
      id: 1,
      relationTo: "medios",
      req,
      siblingData: {},
      user: req.user,
    } as never);

    expect(filtro).toEqual({ clienta: { equals: 7 } });
  });

  it("sin un cliente en los datos no se ofrece ninguna foto", async () => {
    const req = await peticionDe(await crearAdministradorAxs());

    const filtro = await soloArchivosDeLaClientaDelSitio({
      data: {},
      id: 1,
      relationTo: "medios",
      req,
      siblingData: {},
      user: req.user,
    } as never);

    expect(filtro).toEqual({ clienta: { equals: -1 } });
  });

  it("el panel solo ofrece los tipos del molde del sitio", async () => {
    // Está en la pestaña «Secciones» del editor (DP28).
    const campo = camposDeArriba(Sitios.fields).find((candidato) => "name" in candidato && candidato.name === "secciones");
    if (campo?.type !== "blocks" || typeof campo.filterOptions !== "function") {
      throw new Error("Sitios no tiene el filtro de tipos del campo secciones");
    }
    const req = await peticionDe(await crearAdministradorAxs());
    const ofrecidos = async (data: Record<string, unknown>) =>
      campo.filterOptions instanceof Function
        ? campo.filterOptions({ data, id: 1, req, siblingData: data, user: req.user } as never)
        : [];

    expect(await ofrecidos({ molde: "sabrina" })).toEqual([
      "faq",
      "testimonios",
      "sobreMi",
      "contacto",
      "marcas",
      "comoTrabajo",
      "proposito",
      "galeria",
      "enlaces",
      "cifras",
      "contenidos",
      "sabrinaHero",
      "sabrinaPilares",
      "sabrinaExperiencias",
      "sabrinaPack",
      "sabrinaReels",
    ]);
    // Sin un molde que exista, no se ofrece nada.
    expect(await ofrecidos({})).toEqual([]);
    expect(await ofrecidos({ molde: "inexistente" })).toEqual([]);
    expect(await ofrecidos({ molde: "toString" })).toEqual([]);
  });
});
