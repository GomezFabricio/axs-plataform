import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { Sitios } from "@/collections/Sitios";
import type { Clienta } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import type { ClavePermiso } from "@/permisos/catalogo";
import { PermisoDenegado } from "@/permisos/errores";
import { exigirPermisoDePublicar } from "@/secciones/publicacion";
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
  type UsuarioDeTest,
} from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { estadoDe, guardarBorrador, publicar, restaurar, versionesDe } from "../soporte/guardadoDeSitios";
import { sinElHook } from "../soporte/sinElHook";

/**
 * Quién publica el sitio (diseño, sección 9; DP8 y DP9 del plan): `sitio.publicar` en los tres caminos que cambian
 * lo que ve el público, y despublicar solo para quien puede editar el cliente (Axs). Cada rechazo comprueba que
 * lo publicado no cambió. Cada test crea su propio sitio y sus propias personas.
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Una persona de ese cliente con un perfil de esos permisos (los que ellos requieren se suman solos). */
async function personaDelCliente(clienta: Clienta, permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  return crearPersona({
    tipo: "clienta",
    alcance: "asignadas",
    clientas: [clienta],
    perfiles: [await crearPerfil({ tipo: "clienta", permisos })],
  });
}

/** Una persona de Axs con alcance sobre todos los clientes y un perfil de esos permisos. */
async function personaDeAxs(permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  return crearPersona({ tipo: "axs", alcance: "todas", perfiles: [await crearPerfil({ tipo: "axs", permisos })] });
}

/** Un sitio publicado de un cliente nuevo, y quien edita pero no publica. */
async function sitioConEditor() {
  const clienta = await crearClienta();
  const sitio = await crearSitio(clienta);
  return { clienta, sitio, editor: await personaDelCliente(clienta, ["sitio.editar"]) };
}

/** Un sitio con una segunda versión publicada: la versión de la que se restaura es la primera, publicada. */
async function sitioConVersionPublicada() {
  const dato = await sitioConEditor();
  const titular = await crearDuena(dato.clienta);
  expect((await publicar(titular, dato.sitio, { nombre: "Segunda publicada" })).status).toBe(200);
  return { ...dato, primera: (await versionesDe(dato.sitio))[0]! };
}

const MENSAJE_SIN_PUBLICAR = 'Hace falta el permiso "sitio.publicar".';
/** Lo que lee quien intenta bajar el sitio sin poder: para la persona, sin la clave del permiso (`clientas.editar`). */
const MENSAJE_SOLO_AXS_BAJA_EL_SITIO = "Solo Axs puede bajar el sitio.";

async function lanzaPermisoDenegado(intento: Promise<unknown>, mensaje: string): Promise<void> {
  await expect(intento).rejects.toBeInstanceOf(PermisoDenegado);
  await expect(intento).rejects.toThrow(mensaje);
}

describe("sin sitio.publicar", () => {
  it("se guarda un borrador y lo publicado no cambia", async () => {
    const { sitio, editor } = await sitioConEditor();
    const antes = await publicadoDe(sitio);

    const respuesta = await guardarBorrador(editor, sitio, { nombre: "Solo un borrador" });

    expect(respuesta.status).toBe(200);
    expect(await publicadoDe(sitio)).toEqual(antes);
  });

  describe("camino 1: guardar como publicado", () => {
    it("no se publica: 403 y lo publicado no cambia", async () => {
      const { sitio, editor } = await sitioConEditor();
      const antes = await estadoDe(sitio);

      const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, {
        como: editor,
        json: { nombre: "Publicado sin permiso", _status: "published" },
      });

      expect(respuesta.status).toBe(403);
      expect(await estadoDe(sitio)).toEqual(antes);
    });

    it("la regla de acceso sola lo frena: llamada directo con el estado publicado da false, y con un borrador pasa", async () => {
      const { clienta, sitio, editor } = await sitioConEditor();
      const req = await peticionDe(editor);
      const update = Sitios.access!.update!;

      expect(await update({ req, id: sitio.id, data: { _status: "published" } })).toBe(false);
      expect(await update({ req, id: sitio.id, data: { _status: "draft" } })).toEqual({ clienta: { in: [clienta.id] } });
      expect(await update({ req, id: sitio.id, data: { nombre: "Sin estado" } })).toEqual({ clienta: { in: [clienta.id] } });
    });

    it("el hook solo lo frena también: sin la regla de acceso (API local con overrideAccess), PermisoDenegado", async () => {
      const { sitio, editor } = await sitioConEditor();
      const antes = await estadoDe(sitio);

      const intento = payload.update({
        collection: "sitios",
        id: sitio.id,
        data: { nombre: "Publicado sin permiso", _status: "published" },
        draft: true,
        overrideAccess: true,
        user: editor,
      });

      await lanzaPermisoDenegado(intento, MENSAJE_SIN_PUBLICAR);
      expect(await estadoDe(sitio)).toEqual(antes);
    });

    it("sin el hook lo frena igual la regla de acceso, por REST", async () => {
      const { sitio, editor } = await sitioConEditor();

      const respuesta = await sinElHook(exigirPermisoDePublicar, () =>
        pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, { como: editor, json: { _status: "published" } }),
      );

      expect(respuesta.status).toBe(403);
    });
  });

  describe("camino 2: guardar sin el modo borrador", () => {
    it("no se publica: 403 y lo publicado no cambia", async () => {
      const { sitio, editor } = await sitioConEditor();
      const antes = await estadoDe(sitio);

      const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}`, { como: editor, json: { nombre: "Directo sin permiso" } });

      expect(respuesta.status).toBe(403);
      expect(await estadoDe(sitio)).toEqual(antes);
    });

    it("solo lo ve el hook: sin él, la regla de acceso no lo distingue de un borrador y el cambio se publica", async () => {
      const { sitio, editor } = await sitioConEditor();

      const respuesta = await sinElHook(exigirPermisoDePublicar, () =>
        pedir("PATCH", `/api/sitios/${sitio.id}`, { como: editor, json: { nombre: "Se coló" } }),
      );

      expect(respuesta.status).toBe(200);
      expect((await publicadoDe(sitio))?.nombre).toBe("Se coló");
    });

    it("con la API local y overrideAccess: true, PermisoDenegado", async () => {
      const { sitio, editor } = await sitioConEditor();
      const antes = await estadoDe(sitio);

      const intento = payload.update({
        collection: "sitios",
        id: sitio.id,
        data: { nombre: "Directo sin permiso" },
        overrideAccess: true,
        user: editor,
      });

      await lanzaPermisoDenegado(intento, MENSAJE_SIN_PUBLICAR);
      expect(await estadoDe(sitio)).toEqual(antes);
    });
  });

  describe("camino 3: restaurar una versión publicada", () => {
    it("sin el modo borrador no se restaura: 403 y lo publicado no cambia", async () => {
      const { sitio, editor, primera } = await sitioConVersionPublicada();
      const antes = await estadoDe(sitio);

      const respuesta = await restaurar(editor, primera);

      expect(respuesta.status).toBe(403);
      expect(await estadoDe(sitio)).toEqual(antes);
    });

    it("lo frena la regla de acceso con el estado que Payload le pasa, aunque falte el hook", async () => {
      const { sitio, editor, primera } = await sitioConVersionPublicada();

      const respuesta = await sinElHook(exigirPermisoDePublicar, () => restaurar(editor, primera));

      expect(respuesta.status).toBe(403);
      expect((await publicadoDe(sitio))?.nombre).toBe("Segunda publicada");
    });

    it("con la API local y overrideAccess: true, PermisoDenegado", async () => {
      const { sitio, editor, primera } = await sitioConVersionPublicada();
      const antes = await estadoDe(sitio);

      const intento = payload.restoreVersion({ collection: "sitios", id: primera.id, overrideAccess: true, user: editor });

      await lanzaPermisoDenegado(intento, MENSAJE_SIN_PUBLICAR);
      expect(await estadoDe(sitio)).toEqual(antes);
    });

    it("como borrador no pide sitio.publicar: 200 y lo publicado no cambia", async () => {
      const { sitio, editor, primera } = await sitioConVersionPublicada();
      const publicadoAntes = await publicadoDe(sitio);

      const respuesta = await restaurar(editor, primera, true);

      expect(respuesta.status).toBe(200);
      expect(await publicadoDe(sitio)).toEqual(publicadoAntes);
    });
  });

  it("sin efecto anotado se trata como una publicación: falla cerrado", async () => {
    const { editor } = await sitioConEditor();
    const req = await peticionDe(editor);

    const intento = exigirPermisoDePublicar({ data: {}, operation: "update", req, context: {}, collection: Sitios } as never);

    await lanzaPermisoDenegado(Promise.resolve(intento), MENSAJE_SIN_PUBLICAR);
  });

  it("crear un sitio publicado tampoco: el hook corre al crear, y como borrador sí se crea", async () => {
    const axs = await personaDeAxs(["clientas.crear"]);
    const cliente = await crearClienta();

    const publicado = payload.create({
      collection: "sitios",
      data: { ...(await contenidoMinimoDeSitio(cliente)), _status: "published" } as never,
      overrideAccess: true,
      user: axs,
    });
    await lanzaPermisoDenegado(publicado, MENSAJE_SIN_PUBLICAR);

    const borrador = await payload.create({
      collection: "sitios",
      data: await contenidoMinimoDeSitio(cliente) as never,
      draft: true,
      overrideAccess: true,
      user: axs,
    });
    expect(borrador._status).toBe("draft");
  });
});

describe("con sitio.publicar", () => {
  it("se publica por los tres caminos: cada uno responde 200 y lo publicado cambia", async () => {
    const { clienta, sitio } = await sitioConVersionPublicada();
    const quienPublica = await personaDelCliente(clienta, ["sitio.publicar"]);
    // Restaurar sin el modo borrador escribe también el cliente y el molde, que solo escribe Axs.
    const axsQuePublica = await personaDeAxs(["sitio.publicar", "clientas.editar"]);
    const primera = (await versionesDe(sitio))[0]!;

    const comoPublicado = await pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, {
      como: quienPublica,
      json: { nombre: "Camino uno", _status: "published" },
    });
    expect(comoPublicado.status).toBe(200);
    expect((await publicadoDe(sitio))?.nombre).toBe("Camino uno");

    const sinBorrador = await pedir("PATCH", `/api/sitios/${sitio.id}`, { como: quienPublica, json: { nombre: "Camino dos" } });
    expect(sinBorrador.status).toBe(200);
    expect((await publicadoDe(sitio))?.nombre).toBe("Camino dos");

    const restaurada = await restaurar(axsQuePublica, primera);
    expect(restaurada.status).toBe(200);
    expect((await publicadoDe(sitio))?.nombre).toBe(sitio.nombre);
  });

  it("no despublica: guardar sin el modo borrador con el estado en borrador da 403 y sigue publicado", async () => {
    const { clienta, sitio } = await sitioConEditor();
    const quienPublica = await personaDelCliente(clienta, ["sitio.publicar"]);

    const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}`, { como: quienPublica, json: { _status: "draft" } });

    expect(respuesta.status).toBe(403);
    expect(await publicadoDe(sitio)).not.toBeNull();
  });

  it("no despublica con la API local y overrideAccess: true: PermisoDenegado, porque bajar el sitio es de Axs", async () => {
    const { clienta, sitio } = await sitioConEditor();
    const quienPublica = await personaDelCliente(clienta, ["sitio.publicar"]);
    const antes = await estadoDe(sitio);

    const intento = payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { _status: "draft" },
      overrideAccess: true,
      user: quienPublica,
    });

    await lanzaPermisoDenegado(intento, MENSAJE_SOLO_AXS_BAJA_EL_SITIO);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("la Titular tampoco despublica: tiene todo lo de nivel cliente, y despublicar es de plataforma", async () => {
    const { clienta, sitio } = await sitioConEditor();
    const titular = await crearDuena(clienta);

    const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}`, { como: titular, json: { _status: "draft" } });

    expect(respuesta.status).toBe(403);
    expect(await publicadoDe(sitio)).not.toBeNull();
    // Lo que muestra el panel es el mensaje del servidor: dicho para ella, sin la clave interna del permiso.
    const cuerpo = await respuesta.text();
    expect(cuerpo).toContain(MENSAJE_SOLO_AXS_BAJA_EL_SITIO);
    expect(cuerpo).not.toContain("clientas.editar");
  });

  it("el Dueño de Axs despublica: 200 y lo publicado queda en null", async () => {
    const { sitio } = await sitioConEditor();
    const axs = await crearAdministradorAxs();

    const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}`, { como: axs, json: { _status: "draft" } });

    expect(respuesta.status).toBe(200);
    expect(await publicadoDe(sitio)).toBeNull();
  });

  it("una persona de otro cliente con sitio.publicar no publica el sitio ajeno, por ningún camino", async () => {
    const { sitio } = await sitioConEditor();
    const ajena = await personaDelCliente(await crearClienta(), ["sitio.publicar"]);
    const antes = await estadoDe(sitio);

    const guardando = await pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, { como: ajena, json: { _status: "published", nombre: "Ajeno" } });
    const sinBorrador = await pedir("PATCH", `/api/sitios/${sitio.id}`, { como: ajena, json: { nombre: "Ajeno" } });

    expect([403, 404]).toContain(guardando.status);
    expect([403, 404]).toContain(sinBorrador.status);
    expect(await estadoDe(sitio)).toEqual(antes);
  });
});

describe("lo que ve desde afuera quien no puede tocar el sitio no depende del estado del sitio", () => {
  /**
   * El permiso de publicar responde con un mensaje que depende de lo que la operación haría sobre el sitio. Si
   * se decidiera antes de la regla de acceso, una persona de otro cliente o una petición sin sesión sabría, por
   * ese mensaje, si un sitio ajeno está publicado, si tiene un borrador más nuevo o de qué estado es una versión.
   * La respuesta es la misma, byte por byte, en los dos estados de cada par.
   */
  async function conLoQueVeAfuera(pedido: (ruta: string) => Promise<Response>, ruta: string) {
    const respuesta = await pedido(ruta);
    return { estado: respuesta.status, cuerpo: await respuesta.text() };
  }

  async function sitios() {
    const publicado = (await sitioConEditor()).sitio;
    const conBorradorNuevo = await sitioConEditor();
    await guardarBorrador(await crearDuena(conBorradorNuevo.clienta), conBorradorNuevo.sitio, { nombre: "Borrador más nuevo" });
    const sinPublicar = await crearSitio(await crearClienta(), { publicado: false });
    const conVersiones = await sitioConVersionPublicada();
    const conBorradorFinal = await sitioConEditor();
    await guardarBorrador(await crearDuena(conBorradorFinal.clienta), conBorradorFinal.sitio, { nombre: "Última, en borrador" });
    return {
      publicado,
      conBorradorNuevo: conBorradorNuevo.sitio,
      sinPublicar,
      versionPublicada: conVersiones.primera,
      versionEnBorrador: (await versionesDe(conBorradorFinal.sitio)).at(-1)!,
    };
  }

  const quienes: Array<[string, () => Promise<UsuarioDeTest | undefined>]> = [
    ["una persona de otro cliente sin sitio.publicar", async () => personaDelCliente(await crearClienta(), ["sitio.editar"])],
    ["una petición sin sesión", async () => undefined],
  ];

  it.each(quienes)("%s recibe lo mismo en cada par de estados", async (_nombre, armar) => {
    const quien = await armar();
    const dato = await sitios();
    const antes = [await estadoDe(dato.publicado), await estadoDe(dato.conBorradorNuevo), await estadoDe(dato.sinPublicar)];
    const patch = (json: unknown) => (ruta: string) => pedir("PATCH", ruta, { como: quien, json });
    const restaurarVersion = (ruta: string) => pedir("POST", ruta, { como: quien });

    const sinEstado = [
      await conLoQueVeAfuera(patch({ nombre: "Ajeno" }), `/api/sitios/${dato.publicado.id}`),
      await conLoQueVeAfuera(patch({ nombre: "Ajeno" }), `/api/sitios/${dato.conBorradorNuevo.id}`),
    ];
    const bajando = [
      await conLoQueVeAfuera(patch({ _status: "draft" }), `/api/sitios/${dato.publicado.id}`),
      await conLoQueVeAfuera(patch({ _status: "draft" }), `/api/sitios/${dato.sinPublicar.id}`),
    ];
    const restaurando = [
      await conLoQueVeAfuera(restaurarVersion, `/api/sitios/versions/${dato.versionPublicada.id}`),
      await conLoQueVeAfuera(restaurarVersion, `/api/sitios/versions/${dato.versionEnBorrador.id}`),
    ];

    for (const par of [sinEstado, bajando, restaurando]) {
      expect(par[0]!.estado).toBe(403);
      expect(par[1]).toEqual(par[0]);
      expect(par[0]!.cuerpo).not.toContain("Hace falta el permiso");
    }
    expect([await estadoDe(dato.publicado), await estadoDe(dato.conBorradorNuevo), await estadoDe(dato.sinPublicar)]).toEqual(antes);
  });
});

describe("sin persona y como el sistema", () => {
  it("sin persona no se publica ni con la API local sin reglas: PermisoDenegado", async () => {
    const { sitio } = await sitioConEditor();
    const antes = await estadoDe(sitio);

    const sinModoBorrador = payload.update({ collection: "sitios", id: sitio.id, data: { nombre: "Sin nadie" }, overrideAccess: true });
    const comoPublicado = payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { nombre: "Sin nadie", _status: "published" },
      draft: true,
      overrideAccess: true,
    });

    await lanzaPermisoDenegado(sinModoBorrador, MENSAJE_SIN_PUBLICAR);
    await lanzaPermisoDenegado(comoPublicado, MENSAJE_SIN_PUBLICAR);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("el sistema publica sin permiso: la API local con el actor de sistema, por los dos caminos", async () => {
    const { sitio } = await sitioConEditor();

    await payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { nombre: "Por el sistema" },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    expect((await publicadoDe(sitio))?.nombre).toBe("Por el sistema");

    await payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { nombre: "Por el sistema, como publicado", _status: "published" },
      draft: true,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    expect((await publicadoDe(sitio))?.nombre).toBe("Por el sistema, como publicado");
  });
});

