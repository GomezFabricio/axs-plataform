import type { Payload } from "payload";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { crearOyenteDelAlta, entregarAccesos, necesitaReintento, oyenteDelProceso, registrarElOyenteDelAlta, reintentarAccesos } from "@/altas/servicios/entregarAccesos";
import { estadoDelAlta } from "@/altas/servicios/estado";
import { INTENTOS_DE_ACCESOS_MAXIMOS, MINUTOS_DE_UN_ENVIO_COLGADO } from "@/altas/dominio/tokenDeVista";
import { TEXTO_DEL_CORREO_CON_LOS_ACCESOS_ENVIADOS, TEXTO_DEL_CORREO_QUE_NO_SALIO, TEXTO_DEL_CORREO_QUE_YA_TENIA_CUENTA } from "@/altas/textos";
import { huellaDeClave } from "@/claves/claveProvisoria";
import { alSuceder, anotarSuceso, entregarSucesos, estaRegistrado, olvidarOyentes } from "@/cobros/eventos";
import type { Correo, MensajeDeCorreo } from "@/cobros/puertos";
import { enlaceDelBotonDeArrepentimiento } from "@/cobros/servicios/avisar";
import { pieDeLosCorreosALaClienta } from "@/cobros/textos";
import type { Alta, Usuario } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { RUTA_DE_PRIMEROS_PASOS } from "@/panel/rutas";
import { altaNueva } from "../../soporte/altas";
import type { AltaDePrueba } from "../../soporte/altas";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import { crearAdministradorAxs, crearSuscripcion, obtenerPayloadDeTest, perfilDuena, peticionDeSistema } from "../../soporte/fabricas";
import { iniciarSesion, pedir } from "../../soporte/http";

/**
 * Entregar los accesos y reintentarlos (tarea 11 del proyecto del alta con vista previa; sección 10 del diseño; D44, D56, D64, D66, D67,
 * D72, D77): cuando se activa la suscripción de un cliente en alta, nace su Titular con una provisoria y le llega el correo `accesos`.
 * Crea cuentas y manda credenciales, así que lo primero que se prueba es lo que **no** pasa: una segunda Titular, una cuenta ajena
 * tomada, una clave en un log, un correo mandado antes de confirmar.
 *
 * Los datos salen de `crearAlta` (D76), con el reloj de los cobros; el correo es el de memoria y mandar a un Correo que lanza, que no
 * termina o que dice `noSalio` se prueba con uno propio. Ninguna prueba manda un correo de verdad ni llama a Mercado Pago.
 */

const AHORA = "2027-03-10T12:00:00-03:00";
const SITIO_DE_AXS = "https://axs.ejemplo.invalid";
const CORREO_DE_AXS = "avisos@axs.ejemplo.invalid";
const MS_DE_UNA_HORA = 3_600_000;
const MS_DE_UN_MINUTO = 60_000;
const FORMA_DE_LA_CLAVE = /[a-z]+-\d{4}-[a-z]+/;
const CLAVE_ELEGIDA = "una contraseña elegida por la persona";

type FilaDeUsuario = Record<string, unknown> & { id: number };

let payload: Payload;
let deps: DependenciasDePrueba;
let correosDeLaPrueba = 0;

/** Si `payload.config.ts` registró el oyente al cargarse: se mira antes de que cada test deje la lista vacía. */
let registradoPorLaConfiguracion = false;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  registradoPorLaConfiguracion = estaRegistrado(oyenteDelProceso());
});

beforeEach(async () => {
  olvidarOyentes();
  deps = dependenciasDePrueba({ ahora: AHORA });
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
  await payload.updateGlobal({
    slug: "parametros",
    data: { cobros: { correoDeAvisosDeAxs: CORREO_DE_AXS }, altas: { horasDeLaClaveDeLosAccesos: 72 } } as never,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  // Cada test entrega solo sus sucesos: la entrega lee toda la bandeja de la base del archivo.
  await payload.db.deleteMany({ collection: "sucesos-pendientes", where: { id: { exists: true } } });
});

afterEach(async () => {
  olvidarOyentes();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { correoDeAvisosDeAxs: "" } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
});

/** Un alta de Axs con un correo propio de cada llamada (el de una persona que todavía no existe). */
async function altaConCorreo(correo?: string): Promise<AltaDePrueba & { correo: string }> {
  correosDeLaPrueba += 1;
  const elegido = correo ?? `titular-${correosDeLaPrueba}-${Date.now()}@ejemplo.invalid`;
  return { ...(await altaNueva(deps, payload, { origen: "axs", correo: elegido })), correo: elegido };
}

async function leerAlta(altaId: number): Promise<Alta> {
  return payload.findByID({ collection: "altas", id: altaId, depth: 0, overrideAccess: true });
}

async function personasConElCorreo(correo: string): Promise<Usuario[]> {
  const { docs } = await payload.find({ collection: "usuarios", where: { email: { equals: correo } }, depth: 0, overrideAccess: true, pagination: false });
  return docs;
}

/** Los correos de accesos que salieron a ese destinatario. */
function accesosPara(correo: string): MensajeDeCorreo[] {
  return deps.correo.enviados.filter((mensaje) => mensaje.para === correo);
}

function claveDe(mensaje: MensajeDeCorreo | undefined): string {
  const clave = mensaje?.texto.match(FORMA_DE_LA_CLAVE)?.[0];
  if (clave === undefined) throw new Error("El correo no trae ninguna contraseña provisoria.");
  return clave;
}

/** El suceso que el 5 anota al activarse la suscripción de ese cliente. */
async function suscripcionActivada(alta: AltaDePrueba, primeraVez = true): Promise<Parameters<ReturnType<typeof crearOyenteDelAlta>>[0]> {
  const suscripcion = await crearSuscripcion({ id: alta.clientaId });
  return { tipo: "suscripcionActivada", clientaId: alta.clientaId, suscripcionId: suscripcion.id, primeraVez };
}

function oyente(correo: Correo = deps.correo) {
  return crearOyenteDelAlta(() => ({ correo, reloj: deps.reloj }));
}

async function activar(alta: AltaDePrueba, correo: Correo = deps.correo): Promise<void> {
  await oyente(correo)(await suscripcionActivada(alta), await peticionDeSistema());
}

/** Si esa clave inicia sesión hoy. */
async function entra(correo: string, clave: string): Promise<boolean> {
  try {
    await iniciarSesion({ email: correo } as never, clave);
    return true;
  } catch {
    return false;
  }
}

/** Todo lo que los logs del proceso recibieron, como un texto. */
function espiarLosLogs(): () => string {
  const recibido: unknown[][] = [];
  for (const nivel of ["info", "warn", "error", "debug", "trace", "fatal"] as const) {
    vi.spyOn(payload.logger, nivel).mockImplementation(((...args: unknown[]) => {
      recibido.push(args);
    }) as never);
  }
  const consola = vi.spyOn(console, "log").mockImplementation((...args: unknown[]) => void recibido.push(args));
  void consola;
  return () => JSON.stringify(recibido, (_clave, valor: unknown) => (valor instanceof Error ? { name: valor.name, message: valor.message, stack: valor.stack } : valor));
}

/** Un `Correo` que hace lo que el test le diga y guarda lo que le mandaron. */
function correoQue(hace: (mensaje: MensajeDeCorreo) => Promise<"enviado" | "noSalio">): Correo & { recibidos: MensajeDeCorreo[] } {
  const recibidos: MensajeDeCorreo[] = [];
  return {
    recibidos,
    enviar: async (mensaje) => {
      recibidos.push(mensaje);
      return hace(mensaje);
    },
  };
}

describe("al activarse la suscripción: nace la Titular y le llegan los accesos", () => {
  it("nace la Titular del cliente con la marca de la provisoria y le llega el correo accesos con la clave, el panel y Primeros pasos, y al final el pie del arrepentimiento", async () => {
    const alta = await altaConCorreo();
    await activar(alta);

    const [persona, ...otras] = await personasConElCorreo(alta.correo);
    expect(otras).toEqual([]);
    expect(persona).toMatchObject({ email: alta.correo, tipo: "clienta", alcance: "asignadas", debeCambiarClave: true });
    expect(persona?.clientas).toEqual([alta.clientaId]);
    const perfiles = (persona?.perfiles ?? []).map((perfil) => (typeof perfil === "object" ? perfil.id : perfil));
    expect(perfiles).toEqual([(await perfilDuena()).id]);
    expect(persona?.nombre).toBe("Ana");

    const mensajes = accesosPara(alta.correo);
    expect(mensajes).toHaveLength(1);
    const [mensaje] = mensajes;
    const clave = claveDe(mensaje);
    expect(mensaje?.texto).toContain(`${payload.config.serverURL}/admin`);
    expect(mensaje?.texto).toContain(`${payload.config.serverURL}/admin${RUTA_DE_PRIMEROS_PASOS}`);
    expect(mensaje?.texto).toContain(alta.correo);
    expect(mensaje?.texto.endsWith(pieDeLosCorreosALaClienta(enlaceDelBotonDeArrepentimiento()))).toBe(true);

    // La provisoria es la del correo, vence a las 72 horas y no se guardó en ningún lado: solo su huella.
    const guardada = await payload.db.findOne<FilaDeUsuario>({ collection: "usuarios", where: { id: { equals: persona?.id } } });
    expect(guardada?.["huellaDeClaveProvisoria"]).toBe(huellaDeClave(clave, payload.secret));
    expect(JSON.stringify(guardada)).not.toContain(clave);

    const guardadaAlta = await leerAlta(alta.altaId);
    expect(guardadaAlta.estado).toBe("pagada");
    expect(guardadaAlta.accesos).toMatchObject({ envio: "enviado", intentos: 1, persona: persona?.id });
    expect(guardadaAlta.accesos?.entregadosEn).toBeTruthy();
    expect(guardadaAlta.historial?.at(-1)).toMatchObject({ de: "vistaPrevia", a: "pagada" });
    expect(JSON.stringify(guardadaAlta)).not.toContain(clave);
  });

  it("el cliente deja de estar enAlta", async () => {
    const alta = await altaConCorreo();
    expect((await payload.findByID({ collection: "clientas", id: alta.clientaId, depth: 0, overrideAccess: true })).enAlta).toBe(true);

    await activar(alta);

    expect((await payload.findByID({ collection: "clientas", id: alta.clientaId, depth: 0, overrideAccess: true })).enAlta).toBe(false);
  });

  it("el pie sale aunque Axs haya borrado todo el cuerpo del texto", async () => {
    await payload.updateGlobal({
      slug: "parametros",
      data: { altas: { correos: { accesos: { asunto: "Tus accesos", cuerpo: "Hola." } } } } as never,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const alta = await altaConCorreo();
    try {
      await activar(alta);
    } finally {
      await payload.updateGlobal({ slug: "parametros", data: { altas: { correos: { accesos: { asunto: "Tus accesos a {marca}", cuerpo: "Hola {nombre}. Tu sitio {marca} ya está pagado y listo para que lo completes. Entrá al panel en {panel} con el correo {correo} y esta contraseña provisoria: {clave}. Vale hasta el {vence}, y al entrar elegís una propia. Para empezar, mirá los primeros pasos: {primerosPasos}. Tu sitio está en {sitio}." } } } } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    }

    const [mensaje] = accesosPara(alta.correo);
    expect(mensaje?.texto.startsWith("Hola.")).toBe(true);
    expect(mensaje?.texto.endsWith(pieDeLosCorreosALaClienta(enlaceDelBotonDeArrepentimiento()))).toBe(true);
  });

  it("el oyente encuentra el alta por el cliente aunque alta.suscripcion siga vacía", async () => {
    const alta = await altaConCorreo();
    expect((await leerAlta(alta.altaId)).suscripcion ?? null).toBeNull();

    await activar(alta);

    expect((await leerAlta(alta.altaId)).estado).toBe("pagada");
    expect(accesosPara(alta.correo)).toHaveLength(1);
  });

  it("con esa clave entra y tiene que elegir otra", async () => {
    const alta = await altaConCorreo();
    await activar(alta);
    const clave = claveDe(accesosPara(alta.correo)[0]);

    const token = await iniciarSesion({ email: alta.correo } as never, clave);
    const elegir = await pedir("POST", "/api/usuarios/clave-nueva", { token, json: { clave: CLAVE_ELEGIDA } });

    expect(elegir.status).toBe(200);
    expect(await entra(alta.correo, CLAVE_ELEGIDA)).toBe(true);
    expect(await entra(alta.correo, clave)).toBe(false);
  });

  it("la provisoria vence a las 72 horas, o a las que diga el parámetro", async () => {
    const alta = await altaConCorreo();
    await activar(alta);
    const [persona] = await personasConElCorreo(alta.correo);
    const guardada = await payload.db.findOne<FilaDeUsuario>({ collection: "usuarios", where: { id: { equals: persona?.id } } });
    expect(new Date(String(guardada?.["vencimientoDeClaveProvisoria"])).getTime()).toBe(deps.reloj.ahora().getTime() + 72 * MS_DE_UNA_HORA);

    await payload.updateGlobal({ slug: "parametros", data: { altas: { horasDeLaClaveDeLosAccesos: 48 } } as never, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    const otra = await altaConCorreo();
    await activar(otra);
    const [deOtra] = await personasConElCorreo(otra.correo);
    const guardadaDeOtra = await payload.db.findOne<FilaDeUsuario>({ collection: "usuarios", where: { id: { equals: deOtra?.id } } });
    expect(new Date(String(guardadaDeOtra?.["vencimientoDeClaveProvisoria"])).getTime()).toBe(deps.reloj.ahora().getTime() + 48 * MS_DE_UNA_HORA);
  });

  it("la entrega queda anotada en el registro de accesos como una provisoria, sin la contraseña", async () => {
    const alta = await altaConCorreo();
    await activar(alta);
    const [persona] = await personasConElCorreo(alta.correo);
    const clave = claveDe(accesosPara(alta.correo)[0]);

    const { docs } = await payload.find({ collection: "cambios-de-acceso", where: { persona: { equals: persona?.id } }, depth: 0, overrideAccess: true, pagination: false });
    const provisorias = docs.filter((entrada) => entrada.accion === "claveProvisoria");
    expect(provisorias).toHaveLength(1);
    expect(provisorias[0]?.porSistema).toBe(true);
    expect(JSON.stringify(docs)).not.toContain(clave);
  });
});

describe("una sola vez: ni dos Titulares ni dos correos", () => {
  it("el oyente y entregarAccesos a la vez dan una persona, una provisoria y un correo", async () => {
    const alta = await altaConCorreo();
    const suceso = await suscripcionActivada(alta);

    const resultados = await Promise.all([
      oyente()(suceso, await peticionDeSistema()),
      entregarAccesos(payload, alta.altaId, deps),
      entregarAccesos(payload, alta.altaId, deps),
    ]);

    expect(resultados[1] === "entregados" || resultados[2] === "entregados").toBe(true);
    expect(await personasConElCorreo(alta.correo)).toHaveLength(1);
    expect(accesosPara(alta.correo)).toHaveLength(1);
    const [persona] = await personasConElCorreo(alta.correo);
    const { docs } = await payload.find({ collection: "cambios-de-acceso", where: { persona: { equals: persona?.id } }, depth: 0, overrideAccess: true, pagination: false });
    expect(docs.filter((entrada) => entrada.accion === "claveProvisoria")).toHaveLength(1);
    const filas = await payload.find({ collection: "avisos-enviados", where: { and: [{ tipo: { equals: "altas.accesos" } }, { objeto: { equals: `alta:${alta.altaId}` } }] }, depth: 0, overrideAccess: true });
    expect(filas.totalDocs).toBe(1);
    expect((await leerAlta(alta.altaId)).accesos?.intentos).toBe(1);
  });

  it("entregarAccesos otra vez con los accesos ya entregados no hace nada", async () => {
    const alta = await altaConCorreo();
    expect(await entregarAccesos(payload, alta.altaId, deps)).toBe("entregados");
    const antes = await leerAlta(alta.altaId);

    expect(await entregarAccesos(payload, alta.altaId, deps)).toBe("yaEntregados");

    expect(accesosPara(alta.correo)).toHaveLength(1);
    expect(await personasConElCorreo(alta.correo)).toHaveLength(1);
    expect(await leerAlta(alta.altaId)).toEqual(antes);
  });

  it("el mismo suceso entregado dos veces por la bandeja del 5 da un correo", async () => {
    const alta = await altaConCorreo();
    alSuceder(oyente());
    const suscripcion = await crearSuscripcion({ id: alta.clientaId });
    await anotarSuceso(
      await peticionDeSistema(),
      { tipo: "suscripcionActivada", clientaId: alta.clientaId, suscripcionId: suscripcion.id, primeraVez: true },
      deps.reloj,
    );

    expect(await entregarSucesos(payload, deps)).toBe(1);
    // La bandeja entrega al menos una vez: si el proceso murió antes de marcarlo, el mismo suceso vuelve.
    await payload.db.updateMany({ collection: "sucesos-pendientes", where: { id: { exists: true } }, data: { entregadoEn: null }, returning: false });
    expect(await entregarSucesos(payload, deps)).toBe(1);

    expect(accesosPara(alta.correo)).toHaveLength(1);
    expect(await personasConElCorreo(alta.correo)).toHaveLength(1);
  });

  it("payload.config registra el oyente del alta, y registrarlo otra vez no lo duplica", async () => {
    expect(registradoPorLaConfiguracion).toBe(true);

    registrarElOyenteDelAlta();
    registrarElOyenteDelAlta();
    const alta = await altaConCorreo();
    const suscripcion = await crearSuscripcion({ id: alta.clientaId });
    await anotarSuceso(await peticionDeSistema(), { tipo: "suscripcionActivada", clientaId: alta.clientaId, suscripcionId: suscripcion.id, primeraVez: true }, deps.reloj);

    // El del proceso usa el correo de Payload, que sin adaptador no manda nada (D67): la persona nace y el envío queda fallido, una vez.
    expect(await entregarSucesos(payload, deps)).toBe(1);

    expect(await personasConElCorreo(alta.correo)).toHaveLength(1);
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "fallido", intentos: 1 });
    expect(deps.correo.enviados).toEqual([]);
  });

  it("una suscripción activada sin alta no hace nada", async () => {
    const otra = await altaConCorreo();
    await expect(
      oyente()({ tipo: "suscripcionActivada", clientaId: 2_000_000_000, suscripcionId: 1, primeraVez: true }, await peticionDeSistema()),
    ).resolves.toBeUndefined();

    expect(deps.correo.enviados).toEqual([]);
    expect((await leerAlta(otra.altaId)).estado).toBe("vistaPrevia");
  });

  it("la segunda activación (primeraVez falso) tampoco", async () => {
    const alta = await altaConCorreo();

    await oyente()(await suscripcionActivada(alta, false), await peticionDeSistema());

    expect(deps.correo.enviados).toEqual([]);
    expect(await personasConElCorreo(alta.correo)).toEqual([]);
    expect((await leerAlta(alta.altaId)).estado).toBe("vistaPrevia");
  });

  it("un suceso de otro tipo no hace nada", async () => {
    const alta = await altaConCorreo();
    await oyente()({ tipo: "pagoAprobado", clientaId: alta.clientaId, suscripcionId: 1, cobroId: 1 }, await peticionDeSistema());

    expect(deps.correo.enviados).toEqual([]);
    expect((await leerAlta(alta.altaId)).estado).toBe("vistaPrevia");
  });
});

describe("el correo de una persona que ya existe", () => {
  it("no la toca y queda correoEnUso, y altaPagada lo dice", async () => {
    const existente = await payload.create({
      collection: "usuarios",
      data: { email: `ya-existe-${Date.now()}@ejemplo.invalid`, password: "una contraseña de siempre 1", tipo: "axs", alcance: "todas", clientas: [], perfiles: [] } as never,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const alta = await altaConCorreo(existente.email);
    const antes = await payload.db.findOne<FilaDeUsuario>({ collection: "usuarios", where: { id: { equals: existente.id } } });

    const resultado = await entregarAccesos(payload, alta.altaId, deps);

    expect(resultado).toBe("correoEnUso");
    // Ni su cliente, ni su clave, ni sus perfiles, ni su marca de elegir otra: la cuenta queda como estaba.
    const despues = await payload.db.findOne<FilaDeUsuario>({ collection: "usuarios", where: { id: { equals: existente.id } } });
    expect(despues).toEqual(antes);
    expect(await entra(existente.email, "una contraseña de siempre 1")).toBe(true);
    expect(await personasConElCorreo(existente.email)).toHaveLength(1);

    expect(accesosPara(existente.email)).toEqual([]);
    const guardada = await leerAlta(alta.altaId);
    expect(guardada.estado).toBe("pagada");
    expect(guardada.accesos?.envio).toBe("correoEnUso");
    expect(guardada.accesos?.persona ?? null).toBeNull();
    expect((await payload.findByID({ collection: "clientas", id: alta.clientaId, depth: 0, overrideAccess: true })).enAlta).toBe(false);

    const [aviso] = deps.correo.enviados.filter((mensaje) => mensaje.para === CORREO_DE_AXS);
    expect(aviso?.texto).toContain(TEXTO_DEL_CORREO_QUE_YA_TENIA_CUENTA);
    // Una segunda corrida resuelve lo mismo y no manda otro aviso.
    expect(await entregarAccesos(payload, alta.altaId, deps)).toBe("correoEnUso");
    expect(deps.correo.enviados.filter((mensaje) => mensaje.para === CORREO_DE_AXS)).toHaveLength(1);
  });

  it("la persona que existe con el correo en otra grafía tampoco se toca", async () => {
    const correo = `mixto-${Date.now()}@ejemplo.invalid`;
    await payload.create({
      collection: "usuarios",
      data: { email: correo.toUpperCase(), password: "una contraseña de siempre 2", tipo: "axs", alcance: "todas", clientas: [], perfiles: [] } as never,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const alta = await altaConCorreo(correo);

    expect(await entregarAccesos(payload, alta.altaId, deps)).toBe("correoEnUso");
    expect(await personasConElCorreo(correo)).toHaveLength(1);
  });
});

describe("cuando el correo no sale", () => {
  it("si el envío falla (el Correo lanza), la persona queda creada y el envío en fallido", async () => {
    const alta = await altaConCorreo();
    const lanza = correoQue(async () => {
      throw new Error("el servidor de correo no contesta");
    });

    const resultado = await entregarAccesos(payload, alta.altaId, { correo: lanza, reloj: deps.reloj });

    expect(resultado).toBe("fallido");
    expect(await personasConElCorreo(alta.correo)).toHaveLength(1);
    const guardada = await leerAlta(alta.altaId);
    expect(guardada.estado).toBe("pagada");
    expect(guardada.accesos).toMatchObject({ envio: "fallido", intentos: 1 });
    expect(guardada.accesos?.entregadosEn).toBeTruthy();
  });

  it("con un Correo que devuelve noSalio (sin adaptador, en cualquier entorno), queda fallido y la clave no sale en ningún log", async () => {
    const alta = await altaConCorreo();
    const sinAdaptador = correoQue(async () => "noSalio");
    const logs = espiarLosLogs();

    const resultado = await entregarAccesos(payload, alta.altaId, { correo: sinAdaptador, reloj: deps.reloj });

    expect(resultado).toBe("fallido");
    expect((await leerAlta(alta.altaId)).accesos?.envio).toBe("fallido");
    const clave = claveDe(sinAdaptador.recibidos[0]);
    expect(logs()).not.toContain(clave);
    expect(logs()).not.toContain(alta.correo);
  });

  it("sin URL_DEL_SITIO_DE_AXS, accesos no sale y queda fallido", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    const alta = await altaConCorreo();

    const resultado = await entregarAccesos(payload, alta.altaId, deps);

    expect(resultado).toBe("fallido");
    expect(accesosPara(alta.correo)).toEqual([]);
    expect((await leerAlta(alta.altaId)).accesos?.envio).toBe("fallido");
    expect(await personasConElCorreo(alta.correo)).toHaveLength(1);
  });

  it("ningún log lleva la clave", async () => {
    const alta = await altaConCorreo();
    const logs = espiarLosLogs();

    await entregarAccesos(payload, alta.altaId, deps);
    const clave = claveDe(accesosPara(alta.correo)[0]);
    await reintentarAccesos(payload, alta.altaId, deps, undefined);

    expect(logs()).not.toContain(clave);
    expect(logs()).not.toContain(alta.correo);
  });

  it("el correo sale cuando lo anterior ya está confirmado, no dentro de la transacción", async () => {
    const alta = await altaConCorreo();
    let visto: { estado?: string; persona?: unknown; entregadosEn?: unknown } = {};
    const espia = correoQue(async () => {
      // Se lee con una conexión aparte: si el alta no estuviera confirmada, acá se vería todavía en vista previa.
      const fila = await payload.db.findOne<Alta>({ collection: "altas", where: { id: { equals: alta.altaId } } });
      visto = { estado: fila?.estado, persona: fila?.accesos?.persona, entregadosEn: fila?.accesos?.entregadosEn };
      return "enviado";
    });

    await entregarAccesos(payload, alta.altaId, { correo: espia, reloj: deps.reloj });

    expect(visto.estado).toBe("pagada");
    expect(visto.persona).toBeTruthy();
    expect(visto.entregadosEn).toBeTruthy();
    expect((await leerAlta(alta.altaId)).accesos?.envio).toBe("enviado");
  });
});

describe("el correo de accesos que se pierde (D44)", () => {
  it("un Correo cuyo enviar no termina nunca deja envio pendiente; a los 11 minutos reintentarAccesos manda un correo con una provisoria que entra y la primera ya no entra", async () => {
    const alta = await altaConCorreo();
    // El proceso muere entre la confirmación y el correo: `enviar` no vuelve nunca.
    const queNoVuelve = correoQue(() => new Promise(() => undefined));
    void entregarAccesos(payload, alta.altaId, { correo: queNoVuelve, reloj: deps.reloj }).catch(() => undefined);
    await vi.waitFor(() => expect(queNoVuelve.recibidos).toHaveLength(1), { timeout: 10_000 });
    const primera = claveDe(queNoVuelve.recibidos[0]);

    const colgada = await leerAlta(alta.altaId);
    expect(colgada.accesos).toMatchObject({ envio: "pendiente", intentos: 1 });
    expect(necesitaReintento(colgada, deps.reloj.ahora())).toBe(false);
    expect(await entra(alta.correo, primera)).toBe(true);

    deps.reloj.avanzar((MINUTOS_DE_UN_ENVIO_COLGADO + 1) * MS_DE_UN_MINUTO);
    expect(necesitaReintento(colgada, deps.reloj.ahora())).toBe(true);
    expect(await reintentarAccesos(payload, alta.altaId, deps)).toBe("reenviados");

    const mensajes = accesosPara(alta.correo);
    expect(mensajes).toHaveLength(1);
    const segunda = claveDe(mensajes[0]);
    expect(segunda).not.toBe(primera);
    expect(await entra(alta.correo, segunda)).toBe(true);
    expect(await entra(alta.correo, primera)).toBe(false);
    expect(await personasConElCorreo(alta.correo)).toHaveLength(1);
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "enviado", intentos: 2 });
  });

  it("un envío que vuelve tarde no pisa lo del reintento que vino después", async () => {
    const alta = await altaConCorreo();
    let soltar: (resultado: "enviado" | "noSalio") => void = () => undefined;
    // Solo el primer correo (el de los accesos) se demora; el aviso a Axs de después sale enseguida.
    const tardio = correoQue((mensaje) => (mensaje.para === alta.correo ? new Promise((resolver) => (soltar = resolver)) : Promise.resolve("enviado")));
    const primero = entregarAccesos(payload, alta.altaId, { correo: tardio, reloj: deps.reloj });
    await vi.waitFor(() => expect(tardio.recibidos).toHaveLength(1), { timeout: 10_000 });
    deps.reloj.avanzar((MINUTOS_DE_UN_ENVIO_COLGADO + 1) * MS_DE_UN_MINUTO);
    expect(await reintentarAccesos(payload, alta.altaId, { correo: correoQue(async () => "noSalio"), reloj: deps.reloj })).toBe("fallido");
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "fallido", intentos: 2 });

    // El primer correo termina ahora y dice que salió: es del intento 1, y el alta ya va por el 2.
    soltar("enviado");
    await primero;

    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "fallido", intentos: 2 });
  });

  it("un reintento no es un cambio de estado: la vuelta sigue contando los 10 minutos desde el pago, no desde el último reintento", async () => {
    const alta = await altaConCorreo();
    const sinAdaptador = { correo: correoQue(async () => "noSalio"), reloj: deps.reloj };
    const pagadaA = deps.reloj.ahora().getTime();
    await entregarAccesos(payload, alta.altaId, sinAdaptador);

    // Dos reintentos del sistema que tampoco salen, uno cada 11 minutos.
    for (let reintento = 0; reintento < 2; reintento++) {
      deps.reloj.avanzar((MINUTOS_DE_UN_ENVIO_COLGADO + 1) * MS_DE_UN_MINUTO);
      expect(await reintentarAccesos(payload, alta.altaId, sinAdaptador)).toBe("fallido");
    }
    deps.reloj.avanzar(MS_DE_UN_MINUTO);

    const guardada = await leerAlta(alta.altaId);
    // Los reintentos quedan en el historial, pero el único paso a `pagada` es el del pago.
    expect(guardada.historial?.filter((entrada) => entrada.de !== entrada.a && entrada.a === "pagada")).toHaveLength(1);
    expect(guardada.historial?.filter((entrada) => entrada.de === "pagada" && entrada.a === "pagada")).toHaveLength(2);
    expect(guardada.historial?.find((entrada) => entrada.a === "pagada")?.en).toBe(new Date(pagadaA).toISOString());
    expect(await estadoDelAlta(await peticionDeSistema(), alta.referencia, deps.reloj.ahora())).toMatchObject({ estado: "accesosDemorados" });
  });

  it("antes de los 10 minutos un envío pendiente no se reintenta", async () => {
    const alta = await altaConCorreo();
    const queNoVuelve = correoQue(() => new Promise(() => undefined));
    void entregarAccesos(payload, alta.altaId, { correo: queNoVuelve, reloj: deps.reloj }).catch(() => undefined);
    await vi.waitFor(() => expect(queNoVuelve.recibidos).toHaveLength(1), { timeout: 10_000 });

    deps.reloj.avanzar(9 * MS_DE_UN_MINUTO);
    expect(await reintentarAccesos(payload, alta.altaId, deps)).toBe("fallido");

    expect(deps.correo.enviados).toEqual([]);
    expect((await leerAlta(alta.altaId)).accesos?.intentos).toBe(1);
  });

  it("con la persona que ya eligió su contraseña, reintentar no hace nada", async () => {
    const alta = await altaConCorreo();
    const sinAdaptador = correoQue(async () => "noSalio");
    await entregarAccesos(payload, alta.altaId, { correo: sinAdaptador, reloj: deps.reloj });
    // Axs le pasó la clave por otro lado y ella ya eligió la suya.
    const token = await iniciarSesion({ email: alta.correo } as never, claveDe(sinAdaptador.recibidos[0]));
    expect((await pedir("POST", "/api/usuarios/clave-nueva", { token, json: { clave: CLAVE_ELEGIDA } })).status).toBe(200);
    const antes = await leerAlta(alta.altaId);

    expect(await reintentarAccesos(payload, alta.altaId, deps)).toBe("yaEligioSuClave");
    const otraVezConUnaPersona = await crearAdministradorAxs();
    expect(await reintentarAccesos(payload, alta.altaId, deps, { id: otraVezConUnaPersona.id, tipo: "axs", alcance: "todas", clientas: [], perfiles: [] })).toBe("yaEligioSuClave");

    expect(deps.correo.enviados).toEqual([]);
    expect(await entra(alta.correo, CLAVE_ELEGIDA)).toBe(true);
    expect(await leerAlta(alta.altaId)).toEqual(antes);
  });

  it("un envío fallido se reintenta con otra provisoria y el correo se manda de nuevo", async () => {
    const alta = await altaConCorreo();
    const sinAdaptador = correoQue(async () => "noSalio");
    await entregarAccesos(payload, alta.altaId, { correo: sinAdaptador, reloj: deps.reloj });
    const primera = claveDe(sinAdaptador.recibidos[0]);
    expect((await leerAlta(alta.altaId)).accesos?.envio).toBe("fallido");

    expect(await reintentarAccesos(payload, alta.altaId, deps)).toBe("reenviados");

    const segunda = claveDe(accesosPara(alta.correo)[0]);
    expect(segunda).not.toBe(primera);
    expect(await entra(alta.correo, primera)).toBe(false);
    expect(await entra(alta.correo, segunda)).toBe(true);
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "enviado", intentos: 2 });
  });

  it("un reintento que tampoco sale deja el envío en fallido, y el siguiente es otro intento", async () => {
    const alta = await altaConCorreo();
    const sinAdaptador = correoQue(async () => "noSalio");
    const sinSalir = { correo: sinAdaptador, reloj: deps.reloj };
    await entregarAccesos(payload, alta.altaId, sinSalir);

    expect(await reintentarAccesos(payload, alta.altaId, sinSalir)).toBe("fallido");
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "fallido", intentos: 2 });
    expect(await reintentarAccesos(payload, alta.altaId, deps)).toBe("reenviados");
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "enviado", intentos: 3 });
  });

  it("los reintentos del sistema tienen un tope, y «Reenviar accesos» de una persona del panel lo pasa", async () => {
    const alta = await altaConCorreo();
    const sinAdaptador = correoQue(async () => "noSalio");
    const sinSalir = { correo: sinAdaptador, reloj: deps.reloj };
    await entregarAccesos(payload, alta.altaId, sinSalir);
    for (let intento = 2; intento <= INTENTOS_DE_ACCESOS_MAXIMOS; intento++) {
      expect(necesitaReintento(await leerAlta(alta.altaId), deps.reloj.ahora())).toBe(true);
      expect(await reintentarAccesos(payload, alta.altaId, sinSalir)).toBe("fallido");
    }
    const alTope = await leerAlta(alta.altaId);
    expect(alTope.accesos?.intentos).toBe(INTENTOS_DE_ACCESOS_MAXIMOS);
    expect(necesitaReintento(alTope, deps.reloj.ahora())).toBe(false);
    const recibidos = sinAdaptador.recibidos.length;

    expect(await reintentarAccesos(payload, alta.altaId, deps)).toBe("fallido");
    expect(sinAdaptador.recibidos).toHaveLength(recibidos);
    expect(deps.correo.enviados).toEqual([]);
    expect((await leerAlta(alta.altaId)).accesos?.intentos).toBe(INTENTOS_DE_ACCESOS_MAXIMOS);

    const axs = await crearAdministradorAxs();
    const quien = { id: axs.id, tipo: "axs" as const, alcance: "todas" as const, clientas: [], perfiles: [] };
    expect(await reintentarAccesos(payload, alta.altaId, deps, quien)).toBe("reenviados");
    expect((await leerAlta(alta.altaId)).accesos).toMatchObject({ envio: "enviado", intentos: INTENTOS_DE_ACCESOS_MAXIMOS + 1 });
    // Quien lo hizo queda en el registro de accesos.
    const { docs } = await payload.find({ collection: "cambios-de-acceso", where: { and: [{ accion: { equals: "claveProvisoria" } }, { autor: { equals: axs.id } }] }, depth: 0, overrideAccess: true });
    expect(docs).toHaveLength(1);
  });

  it("un envío ya enviado no se reintenta solo, pero Axs lo puede reenviar", async () => {
    const alta = await altaConCorreo();
    await entregarAccesos(payload, alta.altaId, deps);
    expect(necesitaReintento(await leerAlta(alta.altaId), deps.reloj.ahora())).toBe(false);
    expect(await reintentarAccesos(payload, alta.altaId, deps)).toBe("fallido");
    expect(accesosPara(alta.correo)).toHaveLength(1);

    const axs = await crearAdministradorAxs();
    const quien = { id: axs.id, tipo: "axs" as const, alcance: "todas" as const, clientas: [], perfiles: [] };
    expect(await reintentarAccesos(payload, alta.altaId, deps, quien)).toBe("reenviados");
    expect(accesosPara(alta.correo)).toHaveLength(2);
    expect(claveDe(accesosPara(alta.correo)[1])).not.toBe(claveDe(accesosPara(alta.correo)[0]));
  });

  it("un alta sin persona (correoEnUso) no tiene nada que reintentar", async () => {
    const existente = await payload.create({
      collection: "usuarios",
      data: { email: `ocupado-${Date.now()}@ejemplo.invalid`, password: "una contraseña de siempre 3", tipo: "axs", alcance: "todas", clientas: [], perfiles: [] } as never,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const alta = await altaConCorreo(existente.email);
    await entregarAccesos(payload, alta.altaId, deps);

    expect(necesitaReintento(await leerAlta(alta.altaId), deps.reloj.ahora())).toBe(false);
    expect(await reintentarAccesos(payload, alta.altaId, deps)).toBe("fallido");
    expect(accesosPara(existente.email)).toEqual([]);
  });
});
