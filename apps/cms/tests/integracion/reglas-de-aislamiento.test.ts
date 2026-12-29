import type { Access, PayloadRequest } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import config from "@payload-config";
import { crearClienta, crearDuena, obtenerPayloadDeTest } from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * Candado de la fábrica de reglas: el aislamiento entre clientas es opt-in en cada regla. Un
 * permiso de nivel clienta pasado a `regla` sin `campoClienta` dejaría a una persona de una
 * clienta ver y tocar las filas de todas. Las reglas son funciones, así que no se pueden leer: se
 * llaman, como una persona que trabaja para una sola clienta y tiene todos los permisos de su
 * nivel, y se comprueba que lo que devuelven nunca es `true` y, si es un filtro, que nombra a su
 * clienta.
 *
 * En las colecciones con autenticación se comprueba además la regla de desbloquear (`unlock`).
 *
 * Cada colección registrada tiene que estar en una de tres listas: `CON_DATOS_DE_CLIENTA` (se
 * comprueba), `SIN_DATOS_DE_CLIENTA` (con la razón por la que no guarda datos de una clienta) o
 * `PENDIENTES` (la tarea que todavía la tiene que mover). Una colección nueva sin clasificar hace
 * fallar la suite. Este archivo no exige que `PENDIENTES` quede vacía: lo comprueba la tarea 10.
 *
 * Lo que este candado NO atrapa:
 * - un filtro con una rama `or` más amplia (basta que una condición `in` nombre a la clienta);
 * - un `in` sobre el campo equivocado (solo mira los ids, no la clave del campo);
 * - un permiso de nivel plataforma: la persona de prueba no lo tiene y la regla da `false`;
 * - los globales y los campos (`reglaDeCampo`) y la acción de crear;
 * - una colección clasificada como `SIN_DATOS_DE_CLIENTA` que en realidad sí los guarda.
 */

/** Colecciones que guardan datos de una clienta: leer, editar y borrar se filtran por clienta. */
const CON_DATOS_DE_CLIENTA = ["clientas", "medios", "usuarios", "videos", "sitios", "productos", "suscripciones", "cobros", "revisiones-de-cobros"];

/**
 * Colecciones con autenticación (las que tienen regla de desbloquear). Los tests se generan antes de
 * leer la configuración, así que se listan acá; un test comprueba que la lista coincide con la
 * configuración.
 */
const CON_AUTENTICACION = ["usuarios"];

/** Colecciones que no guardan datos de una clienta, con la razón. Una razón vacía no vale. */
const SIN_DATOS_DE_CLIENTA: Record<string, string> = {
  perfiles: "Los perfiles son de un tipo (axs o clienta), no de una clienta: no hay filas por clienta (DP5).",
  "cambios-de-acceso":
    "El registro de cambios lo lee solo quien tiene `registro.ver`, de nivel plataforma: quien tiene una lista de clientas no lo tiene (lo fija registro-de-cambios.test.ts), así que lo ve solo quien ve a todas.",
  "listas-de-precios":
    "Las listas de precios las lee solo quien tiene `parametros.ver` y las crea quien tiene `precios.editar`, los dos de nivel plataforma: quien tiene una lista de clientas no los tiene, así que las ve solo quien ve a todas. Son los precios de Axs, no datos de una clienta.",
  cupones:
    "Los cupones los lee solo quien tiene `cobros.administrar` y los escribe quien tiene `cupones.editar`, los dos de nivel plataforma: quien tiene una lista de clientas no los tiene, así que los ve solo quien ve a todas. Son de Axs, no datos de una clienta.",
  "cambios-de-parametros":
    "El registro de cambios de parámetros y de precios lo lee solo quien tiene `parametros.ver`, de nivel plataforma: quien tiene una lista de clientas no lo tiene, así que lo ve solo quien ve a todas. Nombra decisiones de Axs, no datos de una clienta.",
  "avisos-de-pago":
    "Los avisos de pago los lee solo quien tiene `cobros.administrar`, de nivel plataforma: quien tiene una lista de clientas no lo tiene (lo fija colecciones.test.ts), así que los ve solo quien ve a todas. Son avisos de Mercado Pago, sin cliente propio.",
  "avisos-enviados":
    "Los avisos enviados los lee solo quien tiene `cobros.administrar`, de nivel plataforma: quien tiene una lista de clientas no lo tiene, así que los ve solo quien ve a todas. Es la marca de un correo mandado, sin cliente propio.",
  "sucesos-pendientes":
    "Los sucesos pendientes los lee solo quien tiene `cobros.administrar`, de nivel plataforma: quien tiene una lista de clientas no lo tiene, así que los ve solo quien ve a todas. Guardan la clienta para entregar el suceso, pero ninguna persona de un cliente los ve.",
  altas:
    "Las altas las lee solo quien tiene `altas.ver`, de nivel plataforma: quien tiene una lista de clientas no lo tiene (lo fija altas/coleccion.test.ts), así que las ve solo quien ve a todas. Guardan el cliente que se creó para la vista previa (una consulta no tiene ninguno), y ninguna persona de un cliente las lee, tampoco las del suyo: lo que necesita lo ve en su panel (diseño del alta, sección 6).",
  "pedidos-de-arrepentimiento":
    "Los pedidos de arrepentimiento sin sesión los lee solo quien tiene `cobros.administrar`, de nivel plataforma: quien tiene una lista de clientas no lo tiene, así que los ve solo quien ve a todas. Guardan lo que escribió quien pidió y la suscripción si coincidió, pero ninguna persona de un cliente los ve.",
};

/** Colecciones que todavía no pasan por el motor y guardan datos de una clienta, con su tarea. */
const PENDIENTES: Record<string, string> = {};

const ACCIONES = ["read", "update", "delete"] as const;

/** Las colecciones con autenticación tienen además la regla de desbloquear, también filtrada por clienta. */
const ACCIONES_DE_AUTENTICACION = ["unlock"] as const;

/** ¿Hay en el filtro una condición `in` con exactamente estas clientas? */
function filtraPor(donde: unknown, ids: number[]): boolean {
  if (Array.isArray(donde)) return donde.some((parte) => filtraPor(parte, ids));
  if (typeof donde !== "object" || donde === null) return false;
  return Object.entries(donde).some(([clave, valor]) => {
    if (clave === "in" && Array.isArray(valor)) {
      return valor.length === ids.length && ids.every((id) => valor.includes(id));
    }
    return filtraPor(valor, ids);
  });
}

describe("reglas de aislamiento de las colecciones", () => {
  let colecciones: Array<{ slug: string; auth: boolean; access: Record<string, Access | undefined> }>;
  let persona: UsuarioDeTest;
  let idDeSuClienta: number;
  let req: PayloadRequest;

  beforeAll(async () => {
    const sanitizada = await config;
    colecciones = sanitizada.collections
      .filter((coleccion) => !coleccion.slug.startsWith("payload-"))
      .map((coleccion) => ({
        slug: coleccion.slug,
        auth: Boolean(coleccion.auth),
        access: coleccion.access as Record<string, Access | undefined>,
      }));
    const clienta = await crearClienta();
    idDeSuClienta = clienta.id;
    persona = await crearDuena(clienta);
    req = {
      user: { ...persona, collection: "usuarios" },
      payload: await obtenerPayloadDeTest(),
    } as unknown as PayloadRequest;
  });

  it("cada colección registrada está clasificada en una sola lista", () => {
    const registradas = colecciones.map((coleccion) => coleccion.slug).sort();
    const clasificadas = [
      ...CON_DATOS_DE_CLIENTA,
      ...Object.keys(SIN_DATOS_DE_CLIENTA),
      ...Object.keys(PENDIENTES),
    ].sort();
    expect(clasificadas).toEqual(registradas);
  });

  it("cada colección sin datos de clienta dice por qué y cada pendiente dice su tarea", () => {
    for (const [slug, razon] of Object.entries(SIN_DATOS_DE_CLIENTA)) {
      expect(razon.trim(), `la razón de ${slug}`).not.toBe("");
    }
    for (const [slug, tarea] of Object.entries(PENDIENTES)) {
      expect(tarea, `la tarea de ${slug}`).toMatch(/^Tarea \d+$/);
    }
  });

  it("la persona de prueba trabaja para una sola clienta y no administra todas", () => {
    expect(persona.alcance).toBe("asignadas");
    expect(persona.tipo).toBe("clienta");
  });

  it("de las colecciones propias de Payload quedan solo las que no exponen datos de una clienta", async () => {
    // `payload-locked-documents` deja a cualquiera con sesión listar, crear y borrar bloqueos de
    // documentos de todas las clientas: con el bloqueo apagado en cada colección y en cada global,
    // Payload no la registra (locked-documents/config.js) y su ruta no existe.
    const dePayload = (await config).collections.map((coleccion) => coleccion.slug).filter((slug) => slug.startsWith("payload-"));
    expect(dePayload.sort()).toEqual(["payload-kv", "payload-migrations", "payload-preferences"]);

    const listar = await pedir("GET", "/api/payload-locked-documents", { como: persona });
    const crear = await pedir("POST", "/api/payload-locked-documents", {
      como: persona,
      json: { document: { relationTo: "clientas", value: idDeSuClienta }, user: { relationTo: "usuarios", value: persona.id } },
    });

    expect(listar.status).toBe(404);
    expect(crear.status).toBe(404);
  });

  it("la lista de colecciones con autenticación coincide con la configuración", () => {
    const conAutenticacion = colecciones.filter((coleccion) => coleccion.auth).map((coleccion) => coleccion.slug);
    expect([...CON_AUTENTICACION].sort()).toEqual(conAutenticacion.sort());
  });

  it("cada colección con datos de una clienta, salvo clientas, filtra el panel por el espacio", async () => {
    // El filtro es presentación (DP14): no protege nada, pero sin él la lista de una colección
    // nueva mostraría, en el espacio de una clienta, los datos de todas las que la persona ve.
    const sanitizada = await config;
    for (const slug of CON_DATOS_DE_CLIENTA.filter((slug) => slug !== "clientas")) {
      const coleccion = sanitizada.collections.find((registrada) => registrada.slug === slug);
      expect(coleccion?.admin.baseFilter, `el baseFilter de ${slug}`).toBeTypeOf("function");
    }
  });

  it("cada colección filtrada por el espacio no edita ni borra en lote", async () => {
    // Las acciones en lote del panel arman su `where` sin el `baseFilter`: con "seleccionar todo"
    // actuarían sobre todas las clientas que la persona ve, no sobre las del espacio (D14). Payload
    // las apaga en la lista y también en el servidor, para todo pedido sin `overrideAccess`.
    const sanitizada = await config;
    for (const slug of CON_DATOS_DE_CLIENTA.filter((slug) => slug !== "clientas")) {
      const coleccion = sanitizada.collections.find((registrada) => registrada.slug === slug);
      expect(coleccion?.disableBulkEdit, `disableBulkEdit de ${slug}`).toBe(true);
      expect(coleccion?.disableBulkDelete, `disableBulkDelete de ${slug}`).toBe(true);
    }
  });

  for (const slug of CON_DATOS_DE_CLIENTA) {
    const acciones = CON_AUTENTICACION.includes(slug) ? [...ACCIONES, ...ACCIONES_DE_AUTENTICACION] : ACCIONES;
    for (const accion of acciones) {
      it(`${slug}: ${accion} nunca da todo a quien trabaja para una sola clienta`, async () => {
        const acceso = colecciones.find((coleccion) => coleccion.slug === slug)?.access[accion];
        if (!acceso) throw new Error(`${slug} no tiene regla de ${accion}`);

        const resultado = await acceso({ req } as Parameters<Access>[0]);

        expect(resultado).not.toBe(true);
        if (typeof resultado === "object") expect(filtraPor(resultado, [idDeSuClienta])).toBe(true);
      });
    }
  }
});
