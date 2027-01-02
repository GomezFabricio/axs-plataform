import { readFileSync } from "node:fs";
import path from "node:path";
import type { Payload } from "payload";
import { createLocalReq } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { datosDelMenu, type DatosDelMenu } from "@/panel/datos/menu";
import { ICONO_DE_LA_PESTANA } from "@/panel/iconoDeLaPestana";
import { CLAVE_DE_PREFERENCIA_DEL_MENU } from "@/panel/preferencias";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { seedSabrina } from "@/seed/sabrina";
import type { Clienta } from "@/payload-types";
import {
  comoUsuarioDeTest,
  contenidoMinimoDeMarcaPersonal,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  crearPerfil,
  crearPersona,
  crearSitio,
  obtenerPayloadDeTest,
  peticionDe,
  type UsuarioDeTest,
} from "../soporte/fabricas";
import { elegirEspacioDe, pedir } from "../soporte/http";

/**
 * Lo que el menú lateral calcula en el servidor (tarea 19): el espacio actual, las opciones del selector,
 * los ítems, los comandos del buscador, el aviso del espacio de una clienta, la cuenta y si está achicado.
 * Es presentación: el menú no da ni quita acceso; cada vista y cada colección comprueban el suyo.
 */

let payload: Payload;
let sabrina: Clienta;
let otra: Clienta;
let duena: UsuarioDeTest;
let editora: UsuarioDeTest;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  await seedSabrina(payload);
  const { docs } = await payload.find({ collection: "clientas", where: { slug: { equals: "sabrina" } }, limit: 1, overrideAccess: true });
  sabrina = await payload.update({
    collection: "clientas",
    id: docs[0]!.id,
    data: { dominio: "sabrinabaez.com", maximoDePersonas: 20 },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  otra = await crearClienta();
  duena = await conNombre(await crearDuena(sabrina), "Sabrina Báez");
  editora = await crearEditora(sabrina);
});

async function conNombre(usuario: UsuarioDeTest, nombre: string): Promise<UsuarioDeTest> {
  return comoUsuarioDeTest(
    await payload.update({ collection: "usuarios", id: usuario.id, data: { nombre }, overrideAccess: true, user: ACTOR_DE_SISTEMA }),
  );
}

async function datosDe(usuario: UsuarioDeTest): Promise<DatosDelMenu> {
  return datosDelMenu(await peticionDe(usuario));
}

/** El id del documento de `sitios` de una clienta. */
async function idDelSitioDe(clienta: Clienta): Promise<number> {
  const { docs } = await payload.find({ collection: "sitios", where: { clienta: { equals: clienta.id } }, depth: 0, limit: 1, overrideAccess: true });
  return docs[0]!.id;
}

function etiquetas(datos: DatosDelMenu): string[] {
  return datos.items.map((item) => item.etiqueta);
}

function comandos(datos: DatosDelMenu): string[] {
  return datos.comandos.map((comando) => comando.etiqueta);
}

describe("«Ver el sitio» de un sitio genérico sin dominio propio", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  let n = 0;
  async function generico(dominio?: string): Promise<{ clienta: Clienta; titular: UsuarioDeTest }> {
    n += 1;
    const clienta = await crearClienta({ slug: `ana-gauna-${n}`, ...(dominio === undefined ? {} : { dominio }) });
    await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });
    return { clienta, titular: await crearDuena(clienta) };
  }

  const verSitio = (datos: DatosDelMenu): string | undefined => datos.items.find((item) => item.id === "verSitio")?.ruta;

  it("lleva a su subdominio", async () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
    const { clienta, titular } = await generico();

    expect(verSitio(await datosDe(titular))).toBe(`https://${clienta.slug}.sitios.axs.test`);
  });

  it("con dominio propio lleva al dominio", async () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
    const { titular } = await generico("anagauna.com.ar");

    expect(verSitio(await datosDe(titular))).toBe("https://anagauna.com.ar");
  });

  it("sin DOMINIO_DE_SITIOS no hay enlace", async () => {
    const { titular } = await generico();

    expect(verSitio(await datosDe(titular))).toBeUndefined();
  });

  it("un sitio a medida sin dominio sigue sin enlace, aunque haya DOMINIO_DE_SITIOS", async () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
    const aMedida = await crearClienta();
    await crearSitio(aMedida);
    const titular = await crearDuena(aMedida);

    expect(verSitio(await datosDe(titular))).toBeUndefined();
  });

  it("quien no tiene sitio.ver no lee el sitio y queda como antes: sin molde, solo el dominio propio", async () => {
    vi.stubEnv("DOMINIO_DE_SITIOS", "sitios.axs.test");
    const sinDominio = await generico();
    const conDominio = await generico("anagauna.com.ar");
    const soloFotos = async (clienta: Clienta) => crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] })] });

    expect(verSitio(await datosDe(await soloFotos(sinDominio.clienta)))).toBeUndefined();
    expect(verSitio(await datosDe(await soloFotos(conDominio.clienta)))).toBe("https://anagauna.com.ar");
  });
});

describe("el menú de una persona de la clienta", () => {
  it("la Dueña ve su espacio, sin selector, con Inicio, Mi sitio, Productos, Fotos y videos, Mi equipo, Suscripción y Ver el sitio", async () => {
    const datos = await datosDe(duena);

    expect(datos.actual).toEqual({ espacio: { tipo: "clienta", clienta: sabrina.id }, nombre: "Sabrina Báez", detalle: "Sitio a medida", inicial: "S" });
    expect(datos.opciones).toEqual([]);
    expect(datos.rutaDeNuevaClienta).toBeNull();
    expect(etiquetas(datos)).toEqual(["Inicio", "Mi sitio", "Primeros pasos", "Productos", "Fotos y videos", "Mi equipo", "Suscripción", "Ver el sitio"]);
    expect(datos.items.find((item) => item.id === "sitio")?.ruta).toBe(`/admin/collections/sitios/${await idDelSitioDe(sabrina)}`);
    expect(datos.items.find((item) => item.id === "verSitio")?.ruta).toBe("https://sabrinabaez.com");
    expect(datos.clientaVisitada).toBeNull();
  });

  it("el ítem del sitio lleva al documento de sitios de la clienta del espacio", async () => {
    const idDelSitio = await idDelSitioDe(sabrina);
    const ruta = `/admin/collections/sitios/${idDelSitio}`;

    expect((await datosDe(duena)).items.find((item) => item.id === "sitio")?.ruta).toBe(ruta);
    // El buscador lo ofrece con la misma ruta.
    expect((await datosDe(duena)).comandos).toContainEqual(expect.objectContaining({ etiqueta: "Mi sitio", destino: { ruta } }));
  });

  it("una clienta sin sitio no tiene el ítem", async () => {
    const duenaDeOtra = await crearDuena(otra);

    const datos = await datosDe(duenaDeOtra);

    expect(etiquetas(datos)).not.toContain("Mi sitio");
    expect(datos.items.map((item) => item.id)).not.toContain("sitio");
  });

  describe("la lectura del sitio para el ítem", () => {
    /** Las lecturas de la colección `sitios` que hace `datosDelMenu` mientras corre `accion`. */
    async function lecturasDeSitios(usuario: UsuarioDeTest): Promise<Array<Record<string, unknown>>> {
      const req = await peticionDe(usuario);
      const espia = vi.spyOn(req.payload, "find");
      try {
        await datosDelMenu(req);
        return espia.mock.calls.map(([argumentos]) => argumentos as unknown as Record<string, unknown>).filter((argumentos) => argumentos["collection"] === "sitios");
      } finally {
        espia.mockRestore();
      }
    }

    it("quien no tiene sitio.ver no lee el sitio, y el menú no tiene el ítem", async () => {
      const sinVerElSitio = await crearPersona({ tipo: "clienta", clientas: [sabrina], perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] })] });

      expect(await lecturasDeSitios(sinVerElSitio)).toEqual([]);
      expect((await datosDe(sinVerElSitio)).items.map((item) => item.id)).not.toContain("sitio");
    });

    it("quien lo ve lo lee una vez y solo pide el id: el menú no necesita el contenido", async () => {
      const lecturas = await lecturasDeSitios(duena);

      expect(lecturas).toHaveLength(1);
      expect(lecturas[0]).toMatchObject({ select: { id: true } });
    });
  });

  it("la Editora no ve Mi equipo, y el buscador no le ofrece restablecer", async () => {
    const datos = await datosDe(editora);

    expect(etiquetas(datos)).toEqual(["Inicio", "Mi sitio", "Primeros pasos", "Productos", "Fotos y videos", "Ver el sitio"]);
    expect(comandos(datos)).toContain("Subir fotos o videos");
    expect(comandos(datos)).not.toContain("Restablecer una contraseña");
  });

  it("la Dueña, que edita personas, sí tiene restablecer en el buscador", async () => {
    expect(comandos(await datosDe(duena))).toContain("Restablecer una contraseña");
  });

  it("quien ve fotos pero no puede subirlas no tiene «Subir fotos o videos»", async () => {
    const soloVer = await crearPersona({ tipo: "clienta", clientas: [sabrina], perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] })] });

    const datos = await datosDe(soloVer);

    expect(etiquetas(datos)).toContain("Fotos y videos");
    expect(comandos(datos)).not.toContain("Subir fotos o videos");
  });

  it("una persona de clienta con dos clientas tiene selector con las dos, y sin el espacio Axs", async () => {
    const dosClientas = await crearPersona({ tipo: "clienta", clientas: [sabrina, otra], perfiles: [await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] })] });

    const datos = await datosDe(dosClientas);

    expect(datos.opciones.map((opcion) => opcion.espacio)).toEqual(
      expect.arrayContaining([{ tipo: "clienta", clienta: sabrina.id }, { tipo: "clienta", clienta: otra.id }]),
    );
    expect(datos.opciones).toHaveLength(2);
    expect(datos.opciones.filter((opcion) => opcion.actual)).toHaveLength(1);
  });
});

describe("el menú de una persona de Axs", () => {
  let dueno: UsuarioDeTest;

  beforeAll(async () => {
    dueno = await conNombre(await crearAdministradorAxs(), "Fabricio");
  });

  it("en el espacio Axs: el selector con Axs primero y las clientas, Axs marcada, y «Nueva clienta»", async () => {
    await elegirEspacioDe(dueno, { tipo: "axs" });

    const datos = await datosDe(dueno);

    expect(datos.actual).toEqual({ espacio: { tipo: "axs" }, nombre: "Axs", detalle: "Plataforma", inicial: "a" });
    expect(datos.opciones[0]).toEqual({ espacio: { tipo: "axs" }, nombre: "Axs", detalle: "Plataforma", inicial: "a", actual: true });
    expect(datos.opciones).toContainEqual({ espacio: { tipo: "clienta", clienta: sabrina.id }, nombre: "Sabrina Báez", detalle: "Sitio a medida", inicial: "S", actual: false });
    expect(datos.rutaDeNuevaClienta).toBe("/admin/collections/clientas/create");
    expect(etiquetas(datos)).toEqual([
      "Inicio",
      "Clientes",
      "Altas",
      "Cobros",
      "Para revisar",
      "Personas",
      "Perfiles",
      "Registro de cambios",
      "Parámetros",
      "Precios",
      "Cupones",
      "Avisos de pago",
      "Mercado Pago",
    ]);
    expect(datos.clientaVisitada).toBeNull();
  });

  it("debajo del nombre de cada clienta va su plan, según el molde de su sitio: a medida, genérico, o nada si no tiene sitio", async () => {
    // Revisión final de los moldes: decía «Sitio a medida» de toda clienta, también de las de un molde genérico.
    await elegirEspacioDe(dueno, { tipo: "axs" });
    const generica = await crearClienta();
    await crearSitio(generica, { datos: await contenidoMinimoDeMarcaPersonal(generica) });
    const sinSitio = await crearClienta();

    const datos = await datosDe(dueno);
    const detalle = (clienta: Clienta) => datos.opciones.find((opcion) => opcion.espacio.tipo === "clienta" && opcion.espacio.clienta === clienta.id)?.detalle;
    expect(detalle(sabrina)).toBe("Sitio a medida");
    expect(detalle(generica)).toBe("Sitio genérico");
    expect(detalle(sinSitio)).toBeNull();
    // La Dueña de la genérica lo ve en su propio espacio.
    expect((await datosDe(await crearDuena(generica))).actual?.detalle).toBe("Sitio genérico");
  });

  it("en el espacio de Sabrina: su menú de Axs, el aviso con su nombre y el buscador con «Volver a Axs»", async () => {
    await elegirEspacioDe(dueno, { tipo: "clienta", clienta: sabrina.id });

    const datos = await datosDe(dueno);

    expect(datos.actual?.nombre).toBe("Sabrina Báez");
    expect(etiquetas(datos)).toEqual(["Resumen", "Sitio", "Primeros pasos", "Productos", "Fotos y videos", "Equipo", "Suscripción", "Ver el sitio"]);
    expect(datos.clientaVisitada).toBe("Sabrina Báez");
    expect(comandos(datos)).toContain("Volver a Axs");
    expect(datos.opciones.find((opcion) => opcion.actual)?.nombre).toBe("Sabrina Báez");
  });

  it("con alcance asignadas, el selector solo tiene Axs y su clienta", async () => {
    const asignada = await crearPersona({
      tipo: "axs",
      alcance: "asignadas",
      clientas: [sabrina],
      perfiles: [await crearPerfil({ tipo: "axs", permisos: ["clientas.ver", "personas.ver"] })],
    });

    const datos = await datosDe(asignada);

    expect(datos.opciones.map((opcion) => opcion.espacio)).toEqual([{ tipo: "axs" }, { tipo: "clienta", clienta: sabrina.id }]);
    expect(comandos(datos)).not.toContain(`Ir al espacio de ${otra.nombre}`);
  });

  it("sin clientas.crear no se ofrece «Nueva clienta»", async () => {
    const sinCrear = await crearPersona({
      tipo: "axs",
      alcance: "todas",
      perfiles: [await crearPerfil({ tipo: "axs", permisos: ["clientas.ver"] })],
    });

    expect((await datosDe(sinCrear)).rutaDeNuevaClienta).toBeNull();
  });
});

describe("la cuenta y el menú achicado", () => {
  it("la cuenta dice la inicial, el nombre y el correo, con Mi cuenta y Salir", async () => {
    const datos = await datosDe(duena);

    expect(datos.cuenta).toEqual({
      inicial: "S",
      nombre: "Sabrina Báez",
      correo: duena.email,
      rutaDeLaCuenta: "/admin/account",
      rutaDeSalida: "/admin/logout",
    });
  });

  it("sin nombre, la cuenta se nombra con el correo", async () => {
    const datos = await datosDe(editora);

    expect(datos.cuenta?.nombre).toBe(editora.email);
    expect(datos.cuenta?.inicial).toBe(editora.email.charAt(0).toLocaleUpperCase("es"));
  });

  it("el menú arranca abierto y queda achicado si la persona lo guardó así", async () => {
    const persona = await crearEditora(sabrina);
    expect((await datosDe(persona)).achicado).toBe(false);

    const respuesta = await pedir("POST", `/api/payload-preferences/${CLAVE_DE_PREFERENCIA_DEL_MENU}`, { como: persona, json: { value: true } });
    expect(respuesta.ok).toBe(true);

    expect((await datosDe(persona)).achicado).toBe(true);
  });

  it("lo que guardó otra persona no achica el menú de nadie más", async () => {
    const una = await crearEditora(sabrina);
    const otraPersona = await crearEditora(sabrina);
    await pedir("POST", `/api/payload-preferences/${CLAVE_DE_PREFERENCIA_DEL_MENU}`, { como: una, json: { value: true } });

    expect((await datosDe(otraPersona)).achicado).toBe(false);
  });

  it("las rutas del panel y de la API salen de la configuración", async () => {
    const datos = await datosDe(duena);

    expect(datos.rutaDelAdmin).toBe("/admin");
    expect(datos.rutaDeLaApi).toBe("/api");
  });
});

describe("sin persona", () => {
  it("sin sesión: solo Inicio, sin espacio, sin selector y sin cuenta", async () => {
    const datos = await datosDelMenu(await createLocalReq({}, payload));

    expect(etiquetas(datos)).toEqual(["Inicio"]);
    expect(datos.actual).toBeNull();
    expect(datos.opciones).toEqual([]);
    expect(datos.comandos.map((comando) => comando.etiqueta)).toEqual(["Inicio"]);
    expect(datos.cuenta).toBeNull();
    expect(datos.achicado).toBe(false);
  });

  it("una persona inactiva (sin perfiles): solo Inicio, y su cuenta para poder salir", async () => {
    const inactiva = await crearPersona({ tipo: "clienta", clientas: [sabrina], perfiles: [] });

    const datos = await datosDe(inactiva);

    expect(etiquetas(datos)).toEqual(["Inicio"]);
    expect(datos.actual).toBeNull();
    expect(datos.opciones).toEqual([]);
    expect(datos.cuenta?.correo).toBe(inactiva.email);
  });
});

describe("la configuración del panel", () => {
  it("el menú de Payload se reemplaza por el propio, registrado en el mapa de importaciones", () => {
    const ruta = "/src/panel/componentes/Menu#Menu";
    expect(payload.config.admin.components.Nav).toBe(ruta);

    const mapa = readFileSync(path.resolve(import.meta.dirname, "../../src/app/(payload)/admin/importMap.js"), "utf8");
    expect(mapa).toContain(`"${ruta}"`);
  });

  it("la pestaña del navegador lleva el ícono de Axs, no el de Payload", () => {
    expect(payload.config.admin.meta.icons).toEqual([{ rel: "icon", type: "image/svg+xml", url: ICONO_DE_LA_PESTANA }]);
  });
});
