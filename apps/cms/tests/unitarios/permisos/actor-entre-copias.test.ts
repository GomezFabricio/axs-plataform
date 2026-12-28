import { describe, expect, it, vi } from "vitest";

/**
 * El actor de sistema y los errores del proveedor entre copias del mismo módulo. En un servidor de Next, las rutas de la API y las páginas
 * del panel cargan cada módulo por separado: el actor que pone `conCandado` en una ruta y el que comparan los hooks de las colecciones
 * (que registró la configuración al arrancar Payload desde el panel) salían de dos copias de `actorDeSistema.ts`, y la comparación por
 * referencia los veía distintos. Lo mismo con un `ErrorDelProveedor` que lanza el proveedor del proceso (armado por la primera copia) y
 * `esUnaNegativa` de otra. Acá cada copia es un `import` después de `vi.resetModules()`, como dos bundles.
 */

type ModuloDelActor = typeof import("@/permisos/actorDeSistema");
type ModuloDeLosPuertos = typeof import("@/cobros/puertos");

async function dosCopias<T>(ruta: () => Promise<T>): Promise<[T, T]> {
  vi.resetModules();
  const una = await ruta();
  vi.resetModules();
  const otra = await ruta();
  return [una, otra];
}

describe("el actor de sistema entre dos copias del módulo", () => {
  it("las dos copias del módulo son de verdad distintas", async () => {
    const [una, otra] = await dosCopias<ModuloDelActor>(() => import("@/permisos/actorDeSistema"));
    expect(una).not.toBe(otra);
    expect(una.esActorDeSistema).not.toBe(otra.esActorDeSistema);
  });

  it("el actor de una copia es el actor de sistema para la otra", async () => {
    const [una, otra] = await dosCopias<ModuloDelActor>(() => import("@/permisos/actorDeSistema"));

    expect(otra.ACTOR_DE_SISTEMA).toBe(una.ACTOR_DE_SISTEMA);
    expect(otra.esActorDeSistema(una.ACTOR_DE_SISTEMA)).toBe(true);
    expect(una.esActorDeSistema(otra.ACTOR_DE_SISTEMA)).toBe(true);
  });

  it("sigue sin valer una copia, un objeto con el mismo id y correo, ni lo que llega en JSON", async () => {
    const [una, otra] = await dosCopias<ModuloDelActor>(() => import("@/permisos/actorDeSistema"));
    const actor = una.ACTOR_DE_SISTEMA;

    expect(otra.esActorDeSistema({ ...actor })).toBe(false);
    expect(otra.esActorDeSistema({ id: 0, collection: "usuarios", email: actor.email })).toBe(false);
    expect(otra.esActorDeSistema(JSON.parse(JSON.stringify(actor)))).toBe(false);
    expect(otra.esActorDeSistema(JSON.parse(`{"id":0,"collection":"usuarios","email":"${actor.email}"}`))).toBe(false);
    expect(otra.esActorDeSistema(null)).toBe(false);
    expect(otra.esActorDeSistema(undefined)).toBe(false);
  });

  it("el actor está congelado y nadie lo reemplaza en el proceso", async () => {
    const [una] = await dosCopias<ModuloDelActor>(() => import("@/permisos/actorDeSistema"));
    const clave = Symbol.for("axs.actorDeSistema");
    const registro = globalThis as unknown as Record<symbol, unknown>;

    expect(Object.isFrozen(una.ACTOR_DE_SISTEMA)).toBe(true);
    expect(registro[clave]).toBe(una.ACTOR_DE_SISTEMA);
    expect(() => {
      "use strict";
      registro[clave] = { id: 0, collection: "usuarios", email: "otro@axs.invalid" };
    }).toThrow(TypeError);
    expect(() => delete registro[clave]).toThrow(TypeError);
    // Una copia que carga después recibe el mismo, no uno nuevo.
    vi.resetModules();
    const otra: ModuloDelActor = await import("@/permisos/actorDeSistema");
    expect(otra.ACTOR_DE_SISTEMA).toBe(una.ACTOR_DE_SISTEMA);
  });
});

describe("el actor del proceso solo se lee de la propiedad propia del registro", () => {
  const CLAVE = Symbol.for("axs.actorDeSistema");
  const actorAjeno = () => Object.freeze({ id: 0, collection: "usuarios", email: "ajeno@axs.invalid" });

  it("un actor congelado que solo está en la cadena de prototipos no vale: se crea el propio", async () => {
    const { actorDelProceso } = await import("@/permisos/actorDeSistema");
    const heredado = actorAjeno();
    const destino = Object.create({ [CLAVE]: heredado }) as Record<symbol, unknown>;

    const actor = actorDelProceso(destino);

    expect(actor).not.toBe(heredado);
    expect(Object.hasOwn(destino, CLAVE)).toBe(true);
    expect(destino[CLAVE]).toBe(actor);
    expect(Object.isFrozen(actor)).toBe(true);
  });

  it("la propiedad que crea no se reescribe ni se borra, y una segunda lectura devuelve el mismo actor", async () => {
    const { actorDelProceso } = await import("@/permisos/actorDeSistema");
    const destino = {} as Record<symbol, unknown>;

    const actor = actorDelProceso(destino);
    const descriptor = Object.getOwnPropertyDescriptor(destino, CLAVE);

    expect(descriptor).toMatchObject({ writable: false, configurable: false, enumerable: false });
    expect(actorDelProceso(destino)).toBe(actor);
  });

  it("una propiedad propia que se puede reescribir no vale: falla en lugar de confiar en ella", async () => {
    const { actorDelProceso } = await import("@/permisos/actorDeSistema");
    const destino = {} as Record<symbol, unknown>;
    Object.defineProperty(destino, CLAVE, { value: actorAjeno(), writable: true, configurable: false });

    expect(() => actorDelProceso(destino)).toThrow(/actor de sistema/);
  });

  it("una propiedad propia que se puede borrar no vale: falla en lugar de confiar en ella", async () => {
    const { actorDelProceso } = await import("@/permisos/actorDeSistema");
    const destino = {} as Record<symbol, unknown>;
    Object.defineProperty(destino, CLAVE, { value: actorAjeno(), writable: false, configurable: true });

    expect(() => actorDelProceso(destino)).toThrow(/actor de sistema/);
  });

  it("una propiedad propia que no es un objeto congelado no vale", async () => {
    const { actorDelProceso } = await import("@/permisos/actorDeSistema");
    const sinCongelar = {} as Record<symbol, unknown>;
    Object.defineProperty(sinCongelar, CLAVE, { value: { id: 0 }, writable: false, configurable: false });
    const noEsObjeto = {} as Record<symbol, unknown>;
    Object.defineProperty(noEsObjeto, CLAVE, { value: "actor", writable: false, configurable: false });

    expect(() => actorDelProceso(sinCongelar)).toThrow(/actor de sistema/);
    expect(() => actorDelProceso(noEsObjeto)).toThrow(/actor de sistema/);
  });

  it("una propiedad propia bien armada se acepta tal cual", async () => {
    const { actorDelProceso } = await import("@/permisos/actorDeSistema");
    const destino = {} as Record<symbol, unknown>;
    const propio = actorAjeno();
    Object.defineProperty(destino, CLAVE, { value: propio, writable: false, configurable: false });

    expect(actorDelProceso(destino)).toBe(propio);
  });
});

describe("un error del proveedor entre dos copias del módulo", () => {
  it("una negativa de Mercado Pago lanzada por una copia es una negativa para la otra", async () => {
    vi.resetModules();
    const unaCopia: ModuloDeLosPuertos = await import("@/cobros/puertos");
    vi.resetModules();
    const { esUnaNegativa } = await import("@/cobros/servicios/iniciarSuscripcion");
    const otraCopia: ModuloDeLosPuertos = await import("@/cobros/puertos");
    expect(otraCopia.ErrorDelProveedor).not.toBe(unaCopia.ErrorDelProveedor);

    const negativa = new unaCopia.ErrorDelProveedor("Mercado Pago dijo que no.", 400, "crearSuscripcion");
    expect(negativa instanceof otraCopia.ErrorDelProveedor).toBe(true);
    expect(esUnaNegativa(negativa)).toBe(true);
    expect(esUnaNegativa(new unaCopia.ErrorDelProveedor("Ocupado.", 409))).toBe(false);
    expect(new unaCopia.ProveedorNoRespondio() instanceof otraCopia.ErrorDelProveedor).toBe(true);
  });

  it("solo es un error del proveedor lo que armó la clase: ni un error con su nombre ni un objeto con sus campos", async () => {
    const { ErrorDelProveedor, ProveedorNoRespondio } = await import("@/cobros/puertos");
    const conElNombre = Object.assign(new Error("x"), { name: "ErrorDelProveedor", estadoHttp: 400, operacion: null });

    expect(conElNombre instanceof ErrorDelProveedor).toBe(false);
    expect({ estadoHttp: 400, operacion: null, name: "ErrorDelProveedor", message: "x" } instanceof ErrorDelProveedor).toBe(false);
    expect(JSON.parse(JSON.stringify(new ErrorDelProveedor("x", 400))) instanceof ErrorDelProveedor).toBe(false);
    expect((null as unknown as object) instanceof ErrorDelProveedor).toBe(false);
    // La subclase sigue diciendo solo lo suyo: un error del proveedor cualquiera no es «no respondió».
    expect(new ErrorDelProveedor("x", 400) instanceof ProveedorNoRespondio).toBe(false);
    expect(new ProveedorNoRespondio() instanceof ProveedorNoRespondio).toBe(true);
    expect(new ProveedorNoRespondio() instanceof Error).toBe(true);
  });
});
