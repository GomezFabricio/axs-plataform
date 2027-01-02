import { sql } from "@payloadcms/db-postgres";
import { Forbidden } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { Clienta, Medio, Usuario } from "@/payload-types";
import { accesoAlPanel } from "@/claves/reglasDeClaves";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { seedSabrina } from "@/seed/sabrina";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  imagenDePrueba,
  marcarParaCambiarLaClave,
  obtenerPayloadDeTest,
  peticionDe,
  perfilEditora,
  subirMedio,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { iniciarSesion, pedir } from "../soporte/http";

/**
 * Con la marca de elegir una contraseña nueva (`debeCambiarClave`), el servidor solo deja elegir la
 * nueva o salir (diseño del panel por espacios, sección 6; DP9 del plan). La marca se lee de la base
 * en cada petición, nunca del objeto `user`, y solo el sistema la pone o la saca. En cada test, una
 * Dueña de su clienta con un medio: sin la marca podría todo lo que se prueba.
 */

const MENSAJE_SOLO_EL_SISTEMA = "Los datos de la contraseña provisoria los cambia solo el sistema.";
const MENSAJE_ELEGIR_LA_NUEVA = "Primero tenés que elegir tu contraseña nueva.";

let payload: Payload;
let secuencia = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

function correoNuevo(): string {
  secuencia += 1;
  return `clave-obligatoria-${secuencia}@prueba.test`;
}

/** Una Dueña de su clienta, con un medio de esa clienta. */
async function duenaConUnMedio(): Promise<{ clienta: Clienta; duena: UsuarioDeTest; medio: Medio }> {
  const clienta = await crearClienta();
  const duena = await crearDuena(clienta);
  const medio = await subirMedio(clienta);
  return { clienta, duena, medio };
}

/** Lo mismo, con la Dueña ya marcada. */
async function duenaMarcada(): Promise<{ clienta: Clienta; duena: UsuarioDeTest; medio: Medio }> {
  const caso = await duenaConUnMedio();
  await marcarParaCambiarLaClave(caso.duena);
  return caso;
}

/** Las columnas de la provisoria, tal como quedaron en la fila de `usuarios`. */
async function camposDeLaProvisoria(id: number): Promise<Record<string, unknown>> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT debe_cambiar_clave, vencimiento_de_clave_provisoria, huella_de_clave_provisoria
    FROM usuarios WHERE id = ${id}`);
  if (!rows[0]) throw new Error(`No hay ninguna persona con el id ${id}`);
  return { ...rows[0] };
}

async function guardada(usuario: Pick<Usuario, "id">): Promise<Usuario> {
  return payload.findByID({ collection: "usuarios", id: usuario.id, depth: 0, overrideAccess: true });
}

async function cuantosMedios(): Promise<number> {
  return (await payload.count({ collection: "medios", overrideAccess: true })).totalDocs;
}

/**
 * `canAccessAdmin` de `GET /api/access`. Payload 3.93.0 saca la clave cuando vale `false`
 * (utilities/sanitizePermissions.js:193-194): que falte es que no entra.
 */
async function puedeEntrarAlPanel(usuario: UsuarioDeTest): Promise<unknown> {
  const respuesta = await pedir("GET", "/api/access", { como: usuario });
  expect(respuesta.status).toBe(200);
  return ((await respuesta.json()) as { canAccessAdmin?: unknown }).canAccessAdmin ?? false;
}

async function sigueEntrandoConSuClave(usuario: UsuarioDeTest): Promise<void> {
  await expect(iniciarSesion(usuario)).resolves.toEqual(expect.any(String));
}

describe("con la marca puesta, el servidor solo deja elegir la nueva o salir", () => {
  it("sin la marca, la misma persona lista sus fotos", async () => {
    const { duena, medio } = await duenaConUnMedio();

    const respuesta = await pedir("GET", "/api/medios", { como: duena });

    expect(respuesta.status).toBe(200);
    const { docs } = (await respuesta.json()) as { docs: Array<{ id: number }> };
    expect(docs.map((doc) => doc.id)).toContain(medio.id);
  });

  it("con la marca, no lista fotos", async () => {
    const { duena } = await duenaMarcada();

    expect((await pedir("GET", "/api/medios", { como: duena })).status).toBe(403);
  });

  it("con la marca, no lista personas", async () => {
    const { duena } = await duenaMarcada();

    expect((await pedir("GET", "/api/usuarios", { como: duena })).status).toBe(403);
  });

  it("con la marca, no se cambia su propia contraseña por la colección", async () => {
    const { duena } = await duenaMarcada();

    const respuesta = await pedir("PATCH", `/api/usuarios/${duena.id}`, {
      como: duena,
      json: { password: "otra-clave-de-prueba" },
    });

    expect(respuesta.status).toBe(403);
    await sigueEntrandoConSuClave(duena);
  });

  it("con la marca, no se cambia su correo", async () => {
    const { duena } = await duenaMarcada();

    const respuesta = await pedir("PATCH", `/api/usuarios/${duena.id}`, { como: duena, json: { email: correoNuevo() } });

    expect(respuesta.status).toBe(403);
    expect((await guardada(duena)).email).toBe(duena.email);
  });

  it("con la marca, no lee el contenido del sitio", async () => {
    await seedSabrina(payload);
    const { docs } = await payload.find({
      collection: "clientas",
      where: { slug: { equals: "sabrina" } },
      limit: 1,
      overrideAccess: true,
    });
    const sabrina = docs[0];
    if (!sabrina) throw new Error("La carga inicial no dejó a la clienta Sabrina");
    const { docs: sitios } = await payload.find({ collection: "sitios", where: { clienta: { equals: sabrina.id } }, limit: 1, overrideAccess: true });
    const sitio = sitios[0];
    if (!sitio) throw new Error("La carga inicial no dejó el sitio de Sabrina");
    const duena = await crearDuena(sabrina);
    await marcarParaCambiarLaClave(duena);

    expect((await pedir("GET", `/api/sitios/${sitio.id}`, { como: duena })).status).toBe(403);
  }, 120_000);

  it("con la marca, no sube fotos", async () => {
    const { clienta, duena } = await duenaMarcada();
    const antes = await cuantosMedios();

    const respuesta = await pedir("POST", "/api/medios", {
      como: duena,
      archivo: imagenDePrueba(),
      campos: { textoAlternativo: "Foto de la vidriera", clienta: clienta.id },
    });

    expect(respuesta.status).toBe(403);
    expect(await cuantosMedios()).toBe(antes);
  });

  it("con la marca, me responde 403 sin sus datos", async () => {
    const { duena } = await duenaMarcada();

    const respuesta = await pedir("GET", "/api/usuarios/me", { como: duena });

    expect(respuesta.status).toBe(403);
    const cuerpo = JSON.stringify(await respuesta.json());
    expect(cuerpo).not.toContain(duena.email);
    expect(cuerpo).not.toContain(`"id":${duena.id}`);
  });

  it("con la marca, no renueva la sesión", async () => {
    const { duena } = await duenaMarcada();

    const respuesta = await pedir("POST", "/api/usuarios/refresh-token", { como: duena });

    expect(respuesta.status).toBe(403);
    expect(JSON.stringify(await respuesta.json())).toContain(MENSAJE_ELEGIR_LA_NUEVA);
  });

  it("con la marca, no entra al panel", async () => {
    const { duena } = await duenaConUnMedio();
    expect(await puedeEntrarAlPanel(duena)).toBe(true);

    await marcarParaCambiarLaClave(duena);

    expect(await puedeEntrarAlPanel(duena)).toBe(false);
  });

  it("la regla del panel, llamada sin sesión, dice que no", async () => {
    // Payload 3.93.0 la llama solo con una persona (auth/getAccessResults.js:10-16 y
    // utilities/canAccessAdmin.js:12): esto fija la regla misma, por si otro camino la llamara sin sesión.
    const req = await peticionDe(await crearDuena(await crearClienta()));
    req.user = null;

    await expect(accesoAlPanel({ req })).resolves.toBe(false);
  });

  it("con la marca, sale", async () => {
    const { duena } = await duenaMarcada();
    const token = await iniciarSesion(duena);

    const salida = await pedir("POST", "/api/usuarios/logout", { token });
    expect(salida.status).toBe(200);

    const despues = await pedir("GET", "/api/usuarios/me", { token });
    const cuerpo = (await despues.json()) as { user?: unknown };
    expect(cuerpo.user ?? null).toBeNull();
    expect(JSON.stringify(cuerpo)).not.toContain(duena.email);
  });

  it("con la marca, la API local con su petición tampoco cambia a otra persona", async () => {
    const { clienta, duena } = await duenaMarcada();
    const editora = await crearEditora(clienta);
    const req = await peticionDe(duena);

    await expect(
      payload.update({ collection: "usuarios", id: editora.id, data: { email: correoNuevo() }, req, overrideAccess: true }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect((await guardada(editora)).email).toBe(editora.email);
  });

  it("la marca se lee de la base, no del objeto user", async () => {
    // La Dueña tal como se leyó antes de marcarla: su objeto dice `debeCambiarClave: false`.
    const { duena } = await duenaConUnMedio();
    expect(duena.debeCambiarClave).toBe(false);
    await marcarParaCambiarLaClave(duena);

    await expect(
      payload.find({ collection: "medios", overrideAccess: false, user: { ...duena, collection: "usuarios" } }),
    ).rejects.toBeInstanceOf(Forbidden);
  });

  it("la marca guardada como NULL no cuenta como puesta", async () => {
    // La columna admite NULL (`boolean DEFAULT false`, sin NOT NULL): solo `true` es la marca.
    const { duena, medio } = await duenaConUnMedio();
    await payload.db.updateOne({ collection: "usuarios", id: duena.id, data: { debeCambiarClave: null }, returning: false });
    expect(await camposDeLaProvisoria(duena.id)).toMatchObject({ debe_cambiar_clave: null });

    const respuesta = await pedir("GET", "/api/medios", { como: duena });

    expect(respuesta.status).toBe(200);
    const { docs } = (await respuesta.json()) as { docs: Array<{ id: number }> };
    expect(docs.map((doc) => doc.id)).toContain(medio.id);
    expect(await puedeEntrarAlPanel(duena)).toBe(true);
  });

  it("con la marca, sus preferencias propias siguen respondiendo", async () => {
    // Fija el hueco aceptado en el plan: `payload-preferences` la agrega Payload con su propia regla
    // de acceso y no pasa por el motor. Si un cambio de Payload lo cierra, este test lo nota.
    const { duena } = await duenaMarcada();

    const respuesta = await pedir("POST", "/api/payload-preferences/espacio", {
      como: duena,
      json: { value: { tipo: "clienta" } },
    });

    expect(respuesta.status).toBe(200);
  });

  it("nadie que no sea el sistema cambia la marca, el vencimiento ni la huella con la API local", async () => {
    // Segunda barrera: con `overrideAccess: true` el acceso de campo no corre, y lo frena el hook.
    const dueno = await crearAdministradorAxs();
    const editora = await crearEditora(await crearClienta());
    const req = await peticionDe(dueno);
    const antes = await camposDeLaProvisoria(editora.id);
    const cambios: Record<string, Record<string, unknown>> = {
      debeCambiarClave: { debeCambiarClave: true },
      vencimientoDeClaveProvisoria: { vencimientoDeClaveProvisoria: "2030-01-01T00:00:00.000Z" },
      huellaDeClaveProvisoria: { huellaDeClaveProvisoria: "huella-a-mano" },
    };

    for (const [campo, data] of Object.entries(cambios)) {
      const intento = payload.update({ collection: "usuarios", id: editora.id, data, req, overrideAccess: true });
      await expect(intento, campo).rejects.toBeInstanceOf(Forbidden);
      await expect(intento, campo).rejects.toThrow(MENSAJE_SOLO_EL_SISTEMA);
      expect(await camposDeLaProvisoria(editora.id), campo).toEqual(antes);
    }

    await payload.update({
      collection: "usuarios",
      id: editora.id,
      data: Object.assign({}, ...Object.values(cambios)) as Record<string, unknown>,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    expect(await camposDeLaProvisoria(editora.id)).toEqual({
      debe_cambiar_clave: true,
      vencimiento_de_clave_provisoria: expect.stringMatching(/^2030-01-01/),
      huella_de_clave_provisoria: "huella-a-mano",
    });
  });

  it("nadie se saca su propia marca con la API local", async () => {
    // Defensa en profundidad: también la frena `administrarSoloAQuienCabe`, porque con la marca la
    // persona no resuelve. El que aísla el hook de los campos es el test de arriba.
    const { duena } = await duenaMarcada();
    const req = await peticionDe(duena);

    await expect(
      payload.update({ collection: "usuarios", id: duena.id, data: { debeCambiarClave: false }, req, overrideAccess: true }),
    ).rejects.toBeInstanceOf(Forbidden);
    expect(await camposDeLaProvisoria(duena.id)).toMatchObject({ debe_cambiar_clave: true });
  });

  it("un alta con la marca puesta solo la hace el sistema", async () => {
    const dueno = await crearAdministradorAxs();
    const clienta = await crearClienta({ maximoDePersonas: 5 });
    const req = await peticionDe(dueno);
    const perfil = await perfilEditora();
    // La marca, y también cada uno de los otros dos campos de la provisoria.
    const campos: Record<string, Record<string, unknown>> = {
      debeCambiarClave: { debeCambiarClave: true },
      vencimientoDeClaveProvisoria: { vencimientoDeClaveProvisoria: "2030-01-01T00:00:00.000Z" },
      huellaDeClaveProvisoria: { huellaDeClaveProvisoria: "huella-a-mano" },
    };

    for (const [campo, extra] of Object.entries(campos)) {
      const correo = correoNuevo();
      const alta = payload.create({
        collection: "usuarios",
        data: {
          email: correo,
          password: "clave-de-un-alta-2026",
          tipo: "clienta",
          alcance: "asignadas",
          clientas: [clienta.id],
          perfiles: [perfil.id],
          ...extra,
        },
        req,
        overrideAccess: true,
      });

      await expect(alta, campo).rejects.toBeInstanceOf(Forbidden);
      await expect(alta, campo).rejects.toThrow(MENSAJE_SOLO_EL_SISTEMA);
      const { totalDocs } = await payload.count({ collection: "usuarios", where: { email: { equals: correo } }, overrideAccess: true });
      expect(totalDocs, campo).toBe(0);
    }
  });

  it("una persona marcada no se duplica", async () => {
    // Fija lo que hace que hoy el alta se pueda comparar igual con lo guardado: Payload 3.93.0 no
    // duplica colecciones de autenticación (collections/config/sanitize.js:75). Si se habilitara, el
    // alta recibiría como `originalDoc` a la persona copiada (collections/operations/create.js:110-143)
    // y `protegerCamposDeClave` la compara por eso con los valores por defecto.
    const { duena } = await duenaMarcada();
    const req = await peticionDe(await crearAdministradorAxs());

    await expect(
      payload.duplicate({ collection: "usuarios", id: duena.id, req, overrideAccess: true }),
    ).rejects.toThrow("cannot be duplicated");
  });

  it("por HTTP un alta no pone la marca, el vencimiento ni la huella: el acceso de campo los descarta", async () => {
    // Primera barrera, la del alta: el acceso de campo `create: () => false`. Si dejara pasar los
    // campos, el hook los rechazaría con 403 y el alta no se haría.
    const clienta = await crearClienta({ maximoDePersonas: 5 });
    const duena = await crearDuena(clienta);

    const respuesta = await pedir("POST", "/api/usuarios", {
      como: duena,
      json: {
        email: correoNuevo(),
        password: "clave-de-un-alta-2026",
        tipo: "clienta",
        alcance: "asignadas",
        clientas: [clienta.id],
        perfiles: [(await perfilEditora()).id],
        debeCambiarClave: true,
        vencimientoDeClaveProvisoria: "2020-01-01T00:00:00.000Z",
        huellaDeClaveProvisoria: "huella-a-mano",
      },
    });

    expect(respuesta.status).toBe(201);
    const { doc } = (await respuesta.json()) as { doc: { id: number } };
    expect(await camposDeLaProvisoria(doc.id)).toEqual({
      debe_cambiar_clave: false,
      vencimiento_de_clave_provisoria: null,
      huella_de_clave_provisoria: null,
    });
  });

  it("por HTTP una edición no saca la marca, el vencimiento ni la huella: el acceso de campo los descarta", async () => {
    // Primera barrera, la de la edición: el acceso de campo `update: () => false`. Si dejara pasar
    // alguno, el hook lo rechazaría con 403 y la edición no se haría.
    const clienta = await crearClienta();
    const duena = await crearDuena(clienta);
    const editora = await crearEditora(clienta);
    await marcarParaCambiarLaClave(editora, { vence: new Date("2027-01-10T15:00:00.000Z") });
    const antes = await camposDeLaProvisoria(editora.id);

    const respuesta = await pedir("PATCH", `/api/usuarios/${editora.id}`, {
      como: duena,
      json: {
        debeCambiarClave: false,
        vencimientoDeClaveProvisoria: "2020-01-01T00:00:00.000Z",
        huellaDeClaveProvisoria: "huella-a-mano",
      },
    });

    expect(respuesta.status).toBe(200);
    expect(antes["debe_cambiar_clave"]).toBe(true);
    expect(await camposDeLaProvisoria(editora.id)).toEqual(antes);
  });

  it("pedir recuperar la clave sigue funcionando", async () => {
    // Sin sesión, para la cuenta marcada: Payload escribe el token con hooks y rellena los campos de
    // la provisoria con lo guardado, así que no los cambia.
    const { duena } = await duenaMarcada();

    const respuesta = await pedir("POST", "/api/usuarios/forgot-password", { json: { email: duena.email } });

    expect(respuesta.status).toBe(200);
    const enLaBase = await payload.db.findOne<Usuario>({ collection: "usuarios", where: { id: { equals: duena.id } } });
    expect(enLaBase?.resetPasswordToken).toBeTruthy();
    expect(await camposDeLaProvisoria(duena.id)).toMatchObject({ debe_cambiar_clave: true });
  });
});
