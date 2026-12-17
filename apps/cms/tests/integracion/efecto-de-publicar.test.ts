import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado, ReglaIncumplida } from "@/permisos/errores";
import { conservarDuenoAlRestaurar } from "@/collections/Sitios";
import { MENSAJE_DESPUBLICAR_SIN_PEDIRLO } from "@/secciones/publicacion";
import { reglasDePublicacion } from "@/secciones/reglas/hooks";
import {
  contenidoMinimoDeSitio,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearSitio,
  obtenerPayloadDeTest,
  peticionDeSistema,
  publicadoDe,
  ultimaVersionDe,
} from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import {
  clienteConSitio,
  conLosEfectosAnotados,
  erroresDe,
  estadoDe,
  guardarBorrador,
  publicar,
  restaurar,
  seccionesDe,
  versionesDe,
} from "../soporte/guardadoDeSitios";
import { sinElHook } from "../soporte/sinElHook";

/**
 * Qué hace cada operación sobre lo publicado (DP8 y DP10 del plan), confirmado contra Payload 3.93.0 por
 * REST y por la API local: `anotarEfecto` anota `publica`, `despublica` o `ninguno`, y cada test lo lee y
 * además comprueba lo que quedó publicado. Cada test crea su propio sitio.
 *
 * Despublicar solo se hace pidiéndolo (decidido por Axs el 2026-12-17, a confirmar por Fabricio): guardar con
 * el estado `draft` sin el modo borrador. Si la operación bajaría el sitio sin que nadie lo haya pedido
 * (guardar sin estado cuando hay un borrador más nuevo, o restaurar por la API local una versión que es un
 * borrador), se rechaza para toda persona, Axs y el sistema incluidos. Por REST, una versión en borrador se
 * restaura siempre como borrador (`secciones/restaurarVersion.ts`, tarea 17c).
 */

let payload: Payload;

/** El `_status` de la tabla principal del sitio, leído de la base: lo que ve el público. */
async function estadoDeLaFilaPublicada(sitio: Pick<Sitio, "id">): Promise<unknown> {
  const fila = await payload.db.findOne({ collection: "sitios", where: { id: { equals: sitio.id } } });
  return (fila as { _status?: unknown } | null)?._status;
}

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

describe("update por REST", () => {
  it("(a) sin borrador ni estado, sobre un sitio publicado sin borrador más nuevo: publica", async () => {
    const { sitio, titular } = await clienteConSitio();

    const { resultado, efectos } = await conLosEfectosAnotados(() =>
      pedir("PATCH", `/api/sitios/${sitio.id}`, { como: titular, json: { nombre: "Cambio directo" } }),
    );

    expect(resultado.status).toBe(200);
    expect(efectos).toEqual([{ operacion: "updateByID", efecto: "publica" }]);
    expect((await publicadoDe(sitio))?.nombre).toBe("Cambio directo");
  });

  it("(b) lo mismo con un borrador más nuevo que lo publicado: despublicaría sin pedirlo, se rechaza", async () => {
    const { sitio, titular } = await clienteConSitio();
    await guardarBorrador(titular, sitio, { nombre: "Borrador más nuevo" });
    expect((await publicadoDe(sitio))?.nombre).toBe(sitio.nombre);
    const antes = await estadoDe(sitio);

    const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}`, { como: titular, json: { nombre: "Sin pedir el estado" } });

    expect(respuesta.status).toBe(400);
    expect(((await respuesta.json()) as { errors: Array<{ message: string }> }).errors[0]?.message).toBe(MENSAJE_DESPUBLICAR_SIN_PEDIRLO);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("(b) también para Axs: nadie despublica sin pedirlo", async () => {
    const { sitio, titular } = await clienteConSitio();
    await guardarBorrador(titular, sitio, { nombre: "Borrador más nuevo" });
    const antes = await estadoDe(sitio);

    const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}`, { como: await crearAdministradorAxs(), json: { nombre: "Sin pedir el estado" } });

    expect(respuesta.status).toBe(400);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("(b) y para el sistema por la API local con overrideAccess: true", async () => {
    const { sitio, titular } = await clienteConSitio();
    await guardarBorrador(titular, sitio, { nombre: "Borrador más nuevo" });
    const antes = await estadoDe(sitio);

    const intento = payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { nombre: "Sin pedir el estado" },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    await expect(intento).rejects.toBeInstanceOf(ReglaIncumplida);
    await expect(intento).rejects.toThrow(MENSAJE_DESPUBLICAR_SIN_PEDIRLO);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("(c) con borrador y estado publicado: publica", async () => {
    const { sitio, titular } = await clienteConSitio();

    const { resultado, efectos } = await conLosEfectosAnotados(() =>
      pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, { como: titular, json: { nombre: "Publicado como borrador", _status: "published" } }),
    );

    expect(resultado.status).toBe(200);
    expect(efectos).toEqual([{ operacion: "updateByID", efecto: "publica" }]);
    expect((await publicadoDe(sitio))?.nombre).toBe("Publicado como borrador");
  });

  it("guardar un borrador no hace nada sobre lo publicado", async () => {
    const { sitio, titular } = await clienteConSitio();

    const { resultado, efectos } = await conLosEfectosAnotados(() => guardarBorrador(titular, sitio, { nombre: "Solo borrador" }));

    expect(resultado.status).toBe(200);
    expect(efectos).toEqual([{ operacion: "updateByID", efecto: "ninguno" }]);
    expect((await publicadoDe(sitio))?.nombre).toBe(sitio.nombre);
  });

  it("guardar sin borrador con el estado en borrador sobre un sitio publicado: despublica, y lo pide quien puede", async () => {
    const { sitio } = await clienteConSitio();

    const { resultado, efectos } = await conLosEfectosAnotados(async () =>
      pedir("PATCH", `/api/sitios/${sitio.id}`, { como: await crearAdministradorAxs(), json: { _status: "draft" } }),
    );

    expect(resultado.status).toBe(200);
    expect(efectos).toEqual([{ operacion: "updateByID", efecto: "despublica" }]);
    expect(await publicadoDe(sitio)).toBeNull();
  });

  it("guardar sin borrador con el estado en borrador sobre un sitio sin publicar no hace nada", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, { publicado: false });
    const titular = await crearDuena(clienta);

    const { efectos } = await conLosEfectosAnotados(() =>
      pedir("PATCH", `/api/sitios/${sitio.id}`, { como: titular, json: { nombre: "Sigue sin publicarse", _status: "draft" } }),
    );

    expect(efectos).toEqual([{ operacion: "updateByID", efecto: "ninguno" }]);
    expect(await publicadoDe(sitio)).toBeNull();
  });
});

describe("create", () => {
  async function datosDeUnSitioNuevo() {
    const clienta = await crearClienta();
    return { clienta, datos: await contenidoMinimoDeSitio(clienta) };
  }

  it("publicado: publica", async () => {
    const axs = await crearAdministradorAxs();
    const { clienta, datos } = await datosDeUnSitioNuevo();

    const { resultado, efectos } = await conLosEfectosAnotados(() =>
      pedir("POST", "/api/sitios", { como: axs, json: { ...datos, _status: "published" } }),
    );

    expect(resultado.status).toBe(201);
    expect(efectos).toEqual([{ operacion: "create", efecto: "publica" }]);
    const { docs } = await payload.find({ collection: "sitios", where: { clienta: { equals: clienta.id } }, overrideAccess: true, depth: 0 });
    expect(docs[0]?._status).toBe("published");
  });

  it("como borrador, aunque pida publicado: Payload fuerza el borrador y no hace nada", async () => {
    const axs = await crearAdministradorAxs();
    const { clienta, datos } = await datosDeUnSitioNuevo();

    const { resultado, efectos } = await conLosEfectosAnotados(() =>
      pedir("POST", "/api/sitios?draft=true", { como: axs, json: { ...datos, _status: "published" } }),
    );

    expect(resultado.status).toBe(201);
    expect(efectos).toEqual([{ operacion: "create", efecto: "ninguno" }]);
    const { docs } = await payload.find({ collection: "sitios", where: { clienta: { equals: clienta.id } }, overrideAccess: true, depth: 0 });
    expect(docs[0]?._status).toBe("draft");
  });
});

describe("restaurar una versión", () => {
  /**
   * Un sitio publicado con tres versiones: la primera publicada, una segunda publicada y un borrador. Restaurar
   * sin el modo borrador lo hace Axs: el cliente y el molde del sitio los puede escribir solo Axs, y sin ellos
   * (el acceso de campo los descarta) la versión no pasa la validación de Payload al restaurarse como
   * publicada. Quien edita su propio sitio restaura como borrador y después publica (diseño, sección 9).
   */
  async function sitioConVersiones() {
    const dato = await clienteConSitio();
    await publicar(dato.titular, dato.sitio, { nombre: "Segunda publicada" });
    await guardarBorrador(dato.titular, dato.sitio, { nombre: "Tercera, en borrador" });
    const versiones = await versionesDe(dato.sitio);
    return { ...dato, primera: versiones[0]!, borrador: versiones[versiones.length - 1]! };
  }

  it("las versiones de prueba son la que se publicó primero y un borrador al final", async () => {
    const { primera, borrador } = await sitioConVersiones();

    expect((primera.version as { _status?: string })._status).toBe("published");
    expect((borrador.version as { _status?: string })._status).toBe("draft");
  });

  it("(d) sin borrador, una versión publicada: publica", async () => {
    const { sitio, primera } = await sitioConVersiones();

    const { resultado, efectos } = await conLosEfectosAnotados(async () => restaurar(await crearAdministradorAxs(), primera));

    expect(resultado.status).toBe(200);
    expect(efectos).toEqual([{ operacion: "restoreVersion", efecto: "publica" }]);
    expect((await publicadoDe(sitio))?.nombre).toBe(sitio.nombre);
  });

  it("(d) sin borrador, una versión en borrador: se restaura como borrador y no despublica, también para Axs", async () => {
    const { sitio, borrador } = await sitioConVersiones();
    expect((await publicadoDe(sitio))?.nombre).toBe("Segunda publicada");
    const antes = await versionesDe(sitio);

    const { resultado, efectos } = await conLosEfectosAnotados(async () => restaurar(await crearAdministradorAxs(), borrador));

    expect(resultado.status).toBe(200);
    expect(efectos).toEqual([{ operacion: "restoreVersion", efecto: "ninguno" }]);
    expect((await publicadoDe(sitio))?.nombre).toBe("Segunda publicada");
    expect(await estadoDeLaFilaPublicada(sitio)).toBe("published");
    expect(await versionesDe(sitio)).toHaveLength(antes.length + 1);
    expect((await ultimaVersionDe(sitio)).nombre).toBe("Tercera, en borrador");
  });

  it("(d) y para la Titular, con lo que manda el botón de restaurar del panel para una versión en borrador (`?draft=false`)", async () => {
    // Payload 3.93.0 no ofrece «restaurar como borrador» para una versión en borrador y manda `draft=false`
    // (`@payloadcms/next/dist/views/Version/Restore/index.js:46,53`): el sitio la restaura como borrador.
    const { sitio, titular, borrador } = await sitioConVersiones();

    const { resultado, efectos } = await conLosEfectosAnotados(() => pedir("POST", `/api/sitios/versions/${borrador.id}?draft=false`, { como: titular }));

    expect(resultado.status).toBe(200);
    expect(efectos).toEqual([{ operacion: "restoreVersion", efecto: "ninguno" }]);
    expect((await publicadoDe(sitio))?.nombre).toBe("Segunda publicada");
    expect(await estadoDeLaFilaPublicada(sitio)).toBe("published");
    expect((await ultimaVersionDe(sitio)).nombre).toBe("Tercera, en borrador");
  });

  it("(e) con borrador, una versión publicada: solo se escribe una versión nueva, no hace nada", async () => {
    const { sitio, titular, primera } = await sitioConVersiones();
    const antes = await versionesDe(sitio);

    const { resultado, efectos } = await conLosEfectosAnotados(() => restaurar(titular, primera, true));

    expect(resultado.status).toBe(200);
    expect(efectos).toEqual([{ operacion: "restoreVersion", efecto: "ninguno" }]);
    expect((await publicadoDe(sitio))?.nombre).toBe("Segunda publicada");
    expect(await estadoDeLaFilaPublicada(sitio)).toBe("published");
    expect(await versionesDe(sitio)).toHaveLength(antes.length + 1);
    expect((await ultimaVersionDe(sitio)).nombre).toBe(sitio.nombre);
  });

  it("restaurar como borrador conserva el cliente y el molde aunque quien restaura no pueda escribirlos, y el sitio sigue siendo suyo", async () => {
    // El acceso de campo de `clienta` y `molde` (solo Axs) los quita de lo que se restaura, y Payload no los vuelve a
    // completar al restaurar (`fields/hooks/beforeValidate/promise.js:219-240`): el borrador quedaba sin cliente y el
    // sitio desaparecía para su propio cliente.
    const { sitio, clienta, titular, primera, borrador } = await sitioConVersiones();

    const comoBorrador = await restaurar(titular, primera, true);
    const unBorrador = await restaurar(titular, borrador);

    expect(comoBorrador.status).toBe(200);
    expect(unBorrador.status).toBe(200);
    const ultima = await ultimaVersionDe(sitio);
    expect(ultima.clienta).toBe(clienta.id);
    expect(ultima.molde).toBe(sitio.molde);
    expect((await pedir("GET", `/api/sitios/${sitio.id}?draft=true&depth=0`, { como: titular })).status).toBe(200);
  });

  it("fuera de una restauración no completa nada: un guardado con el cliente vacío no se rellena con el guardado", async () => {
    // `conservarDuenoAlRestaurar` actúa solo al restaurar. Se lo llama directo: en un guardado de verdad el acceso de
    // campo y el obligatorio frenarían antes un cliente vacío, y no se vería qué hace el hook.
    const { sitio } = await clienteConSitio();
    const datos = { nombre: "Otro", clienta: null, molde: undefined };

    const resultado = await conservarDuenoAlRestaurar({ data: { ...datos }, originalDoc: sitio, req: await peticionDeSistema(), operation: "update" } as never);

    expect(resultado).toEqual(datos);
  });

  it("(f) por la API local, que no tiene `draft`: restaura con el estado de la versión, y una en borrador se rechaza también para el sistema", async () => {
    const { sitio, primera, borrador } = await sitioConVersiones();

    const publicada = await conLosEfectosAnotados(() =>
      payload.restoreVersion({ collection: "sitios", id: primera.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }),
    );
    const publicadoTrasLaPrimera = (await publicadoDe(sitio))?.nombre;
    const antes = await estadoDe(sitio);
    const enBorrador = payload.restoreVersion({ collection: "sitios", id: borrador.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(publicada.efectos).toEqual([{ operacion: "restoreVersion", efecto: "publica" }]);
    expect(publicadoTrasLaPrimera).toBe(sitio.nombre);
    await expect(enBorrador).rejects.toBeInstanceOf(ReglaIncumplida);
    await expect(enBorrador).rejects.toThrow(MENSAJE_DESPUBLICAR_SIN_PEDIRLO);
    expect(await estadoDe(sitio)).toEqual(antes);
  });
});

describe("restaurar como borrador una versión publicada no corre las reglas de publicación", () => {
  /**
   * Un sitio con una versión publicada que hoy no cumpliría las reglas de publicación (la portada oculta) y
   * otra publicada que sí. Armarlo exige quitar el hook de las reglas de publicación mientras se publica la
   * mala, porque con el hook puesto nadie puede publicar algo así: es el estado de un sitio publicado antes
   * de que una regla existiera.
   */
  async function sitioConUnaPublicadaQueYaNoCumple() {
    const dato = await clienteConSitio();
    const secciones = await seccionesDe(dato.sitio);
    const mala = await sinElHook(reglasDePublicacion, () =>
      publicar(dato.titular, dato.sitio, { secciones: [{ ...secciones[0], visible: false }, ...secciones.slice(1)] }),
    );
    expect(mala.status).toBe(200);
    const versionMala = (await versionesDe(dato.sitio)).at(-1)!;
    expect((await publicar(dato.titular, dato.sitio, { secciones })).status).toBe(200);
    return { ...dato, versionMala };
  }

  it("con el modo borrador pasa: el `_status` de la versión es `published` pero no publica", async () => {
    const { sitio, titular, versionMala } = await sitioConUnaPublicadaQueYaNoCumple();
    const publicadoAntes = JSON.stringify(await publicadoDe(sitio));

    const { resultado, efectos } = await conLosEfectosAnotados(() => restaurar(titular, versionMala, true));

    expect(resultado.status).toBe(200);
    expect(efectos).toEqual([{ operacion: "restoreVersion", efecto: "ninguno" }]);
    expect(JSON.stringify(await publicadoDe(sitio))).toEqual(publicadoAntes);
    expect((await ultimaVersionDe(sitio)).secciones?.[0]?.visible).toBe(false);
  });

  it("sin el modo borrador se rechaza: publicaría lo que no cumple", async () => {
    const { sitio, versionMala } = await sitioConUnaPublicadaQueYaNoCumple();
    const antes = await estadoDe(sitio);

    const respuesta = await restaurar(await crearAdministradorAxs(), versionMala);

    expect(respuesta.status).toBe(400);
    expect((await erroresDe(respuesta)).map((error) => error.message)).toContain("«Portada» no se puede quitar ni ocultar.");
    expect(await estadoDe(sitio)).toEqual(antes);
  });
});

describe("editar varios sitios de una vez", () => {
  async function dosSitios() {
    const [uno, otro] = [await clienteConSitio(), await clienteConSitio()];
    return { ids: [uno.sitio.id, otro.sitio.id], uno: uno.sitio, otro: otro.sitio };
  }

  it("por REST, como el Dueño de Axs, responde 403 y no cambia nada: lo frena disableBulkEdit", async () => {
    const axs = await crearAdministradorAxs();
    const { ids, uno, otro } = await dosSitios();

    const respuesta = await pedir("PATCH", `/api/sitios?where[id][in]=${ids.join(",")}`, { como: axs, json: { nombre: "En lote" } });

    expect(respuesta.status).toBe(403);
    expect((await publicadoDe(uno))?.nombre).toBe(uno.nombre);
    expect((await publicadoDe(otro))?.nombre).toBe(otro.nombre);
  });

  it("por la API local con overrideAccess: true también se rechaza, con su mensaje: lo frena el hook", async () => {
    const axs = await crearAdministradorAxs();
    const { ids, uno } = await dosSitios();
    const antes = await estadoDe(uno);

    const intento = payload.update({
      collection: "sitios",
      where: { id: { in: ids } },
      data: { nombre: "En lote" },
      overrideAccess: true,
      user: axs,
    });

    await expect(intento).rejects.toBeInstanceOf(PermisoDenegado);
    await expect(intento).rejects.toThrow("Los sitios se editan de a uno.");
    expect(await estadoDe(uno)).toEqual(antes);
  });

  it("el actor de sistema sí puede, y sin efecto anotado las reglas de publicación corren", async () => {
    const { ids, uno, otro } = await dosSitios();

    const { resultado, efectos } = await conLosEfectosAnotados(() =>
      payload.update({ collection: "sitios", where: { id: { in: ids } }, data: { nombre: "En lote" }, overrideAccess: true, user: ACTOR_DE_SISTEMA }),
    );

    expect(resultado.docs).toHaveLength(2);
    expect(efectos).toEqual([{ operacion: "update", efecto: undefined }]);
    expect((await publicadoDe(uno))?.nombre).toBe("En lote");
    expect((await publicadoDe(otro))?.nombre).toBe("En lote");
  });

  it("sin efecto anotado las reglas de publicación corren: el sistema no publica en lote lo que no cumple", async () => {
    const { uno } = await dosSitios();
    const secciones = await seccionesDe(uno);
    const antes = await estadoDe(uno);

    // Un lote no rechaza la operación entera: Payload junta el error de cada documento y sigue.
    const resultado = await payload.update({
      collection: "sitios",
      where: { id: { equals: uno.id } },
      data: { secciones: [{ ...secciones[0], visible: false }, ...secciones.slice(1)] } as never,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    expect(resultado.docs).toHaveLength(0);
    // El mensaje de un lote nombra los campos inválidos (la portada oculta y el mínimo, los dos en `secciones`).
    expect(resultado.errors).toHaveLength(1);
    expect(resultado.errors[0]?.message).toContain("secciones");
    expect(await estadoDe(uno)).toEqual(antes);
  });

  it("una operación sin efecto calculable no hereda el de la anterior de la misma petición", async () => {
    const { ids, uno } = await dosSitios();
    const req = await peticionDeSistema();

    const { efectos } = await conLosEfectosAnotados(async () => {
      await payload.update({ collection: "sitios", id: uno.id, data: { nombre: "Solo borrador" }, draft: true, overrideAccess: true, req });
      await payload.update({ collection: "sitios", where: { id: { in: ids } }, data: { nombre: "En lote" }, overrideAccess: true, req });
    });

    expect(efectos).toEqual([
      { operacion: "updateByID", efecto: "ninguno" },
      { operacion: "update", efecto: undefined },
    ]);
  });
});
