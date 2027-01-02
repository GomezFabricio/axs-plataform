import type { Payload } from "payload";
import { after } from "next/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CABECERA_DEL_TOKEN_DEL_ALTA, resolverDesafio } from "@axs/cms-client/claves";
import { oyenteDelProceso } from "@/altas/servicios/entregarAccesos";
import { versionDeLasCondiciones } from "@/altas/textos";
import { estaRegistrado } from "@/cobros/eventos";
import { dependenciasDeCobros } from "@/cobros/proveedor";
import { parametrosDeAltas } from "@/globals/Parametros";
import { datosDePrimerosPasos } from "@/panel/datos/primerosPasos";
import type { Clienta, Cobro, Sitio, Suscripcion, Usuario } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { cabeceraDeLaClave, desdeUnaDireccionNueva, filaDelAlta, marcaNueva } from "../../soporte/altas";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";
import {
  contenidoMinimoDeMarcaPersonal,
  contenidoMinimoDeSitio,
  crearAdministradorAxs,
  crearCupon,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
  ultimaVersionDe,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { iniciarSesion, pedir } from "../../soporte/http";

/**
 * De punta a punta (tarea 20 del proyecto del alta con vista previa): el camino entero de una persona, por las rutas reales y sin servidor,
 * con el proveedor falso y un adaptador de correo que guarda lo que sale. Una persona contesta el formulario con su prueba de trabajo,
 * ve su vista previa, cambia la paleta, paga (con tarjeta y un cupón, o por transferencia que Axs confirma), recibe sus accesos, entra con
 * la provisoria, elige una contraseña, completa lo que le falta, publica y su sitio responde 200 al público. El mismo camino con el alta
 * que arma Axs desde el panel.
 *
 * Es la prueba de que las piezas, que ya se probaron una por una, están conectadas: el aviso de pago firmado entra por la ruta real, y
 * quien crea la cuenta y manda los accesos es el oyente del alta que registra `payload.config.ts`. **Este archivo no registra ningún
 * oyente ni llama a `entregarAccesos`**: sacar el oyente de la configuración tiene que hacerlo fallar.
 *
 * Cada test crea sus datos por las rutas o por el panel, nunca con `crearClienta`. El correo sale por `payload.sendEmail`, que el test
 * reemplaza por uno que guarda cada mensaje, y el proceso entero usa las dependencias de prueba (reloj fijo y proveedor falso).
 */

vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});
vi.mock("@/cobros/proveedor", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/cobros/proveedor")>();
  return { ...original, dependenciasDeCobros: vi.fn() };
});

const AHORA = "2027-03-10T12:00:00-03:00";
const SITIO_DE_AXS = "https://axs.ejemplo.invalid";
const DATOS_DE_AXS = "Alias: axs.cobros\nCBU: 0000003100000000000001\nTitular: Axs";
const CORREO_DE_AXS = "avisos@axs.ejemplo.invalid";
const CLAVE_ELEGIDA = "una contraseña elegida por la persona";
const FORMA_DE_LA_PROVISORIA = /[a-z]+-\d{4}-[a-z]+/;
const FORMA_DEL_ENLACE = /\/alta\/abrir\/([A-Za-z0-9_-]{43})$/;

interface CorreoSalido {
  to: string;
  subject: string;
  text: string;
}

/** Cada correo que salió por `payload.sendEmail` en este archivo, en orden. */
const salidos: CorreoSalido[] = [];
const adaptadorOriginal: { email?: Payload["email"]; sendEmail?: Payload["sendEmail"] } = {};

let payload: Payload;
let deps: DependenciasDePrueba;
let tareas: Array<() => unknown>;
let version: string;
/** Si `payload.config.ts` registró el oyente del alta al cargarse: lo único que hace que este archivo cree la persona. */
let registradoPorLaConfiguracion = false;
let correosDelArchivo = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  registradoPorLaConfiguracion = estaRegistrado(oyenteDelProceso());
  adaptadorOriginal.email = payload.email;
  adaptadorOriginal.sendEmail = payload.sendEmail;
  // Con el adaptador de la consola, el 5 no manda nada (D67): este test tiene uno propio que guarda cada mensaje.
  (payload as { email: unknown }).email = { name: "en-memoria", defaultFromAddress: "axs@ejemplo.invalid", defaultFromName: "Axs" };
  (payload as { sendEmail: unknown }).sendEmail = async (mensaje: CorreoSalido): Promise<void> => {
    salidos.push({ to: mensaje.to, subject: mensaje.subject, text: mensaje.text });
  };
});

afterAll(() => {
  (payload as { email: unknown }).email = adaptadorOriginal.email;
  (payload as { sendEmail: unknown }).sendEmail = adaptadorOriginal.sendEmail;
});

beforeEach(async () => {
  deps = dependenciasDePrueba({ ahora: AHORA });
  tareas = [];
  salidos.length = 0;
  vi.mocked(dependenciasDeCobros).mockReturnValue(deps);
  vi.mocked(after).mockImplementation((tarea) => {
    tareas.push(tarea as () => unknown);
  });
  vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
  vi.stubEnv("URL_DEL_SITIO_DE_AXS", SITIO_DE_AXS);
  vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", `${SITIO_DE_AXS}/alta`);
  vi.stubEnv("URL_BASE_DE_VISTA_PREVIA_GENERICOS", "http://{slug}.localhost:3102");
  await payload.updateGlobal({
    slug: "parametros",
    data: {
      altas: { altaSolaAbierta: true, rubrosAbiertos: ["marcaPersonal", "perfumes"], diasDeLaVistaPrevia: 7, horasDeLaClaveDeLosAccesos: 72, vistasPreviasAbiertasMaximas: 300 },
    } as never,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  await payload.updateGlobal({
    slug: "parametros",
    data: { cobros: { datosDeTransferencia: DATOS_DE_AXS, horasDeUnLinkDePago: 72, correoDeAvisosDeAxs: CORREO_DE_AXS } },
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
  // Cada test entrega solo sus sucesos: la entrega lee toda la bandeja de la base del archivo.
  await payload.db.deleteMany({ collection: "sucesos-pendientes", where: { id: { exists: true } } });
  version = versionDeLasCondiciones((await parametrosDeAltas(await peticionDeSistema())).condiciones);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.mocked(after).mockReset();
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: "", correoDeAvisosDeAxs: "" } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
});

/** Corre lo que las rutas dejaron para después de responder (el procesamiento del aviso, la entrega de los sucesos, los correos). */
async function correrLoDeDespues(): Promise<void> {
  for (let vueltas = 0; vueltas < 5 && tareas.length > 0; vueltas++) {
    for (const tarea of tareas.splice(0)) await tarea();
  }
}

function correoNuevo(): string {
  correosDelArchivo += 1;
  return `persona-${correosDelArchivo}-${Date.now()}@ejemplo.invalid`;
}

function conLaClave(clave: string): Record<string, string> {
  return { ...cabeceraDeLaClave(clave), ...desdeUnaDireccionNueva() };
}

interface Creada {
  clave: string;
  referencia: string;
  marca: string;
}

/** Contesta el formulario como lo hace el sitio de Axs: pide el desafío, lo resuelve, espera lo que el CMS exige y crea. */
async function crearPorLasRutas(): Promise<Creada> {
  const direccion = desdeUnaDireccionNueva();
  const emitido = (await (await pedir("GET", "/api/altas/desafio", { cabeceras: direccion })).json()) as { desafio: string; dificultad: number };
  const solucion = await resolverDesafio(emitido.desafio, emitido.dificultad);
  deps.reloj.avanzar(4_000);
  const marca = marcaNueva("Punta a Punta");
  const respuesta = await pedir("POST", "/api/altas/nueva", {
    json: { rubro: "marcaPersonal", nombre: "Lucía", marca, colores: ["rosa"], prefiereOscuro: false, desafio: emitido.desafio, solucion },
    cabeceras: direccion,
  });
  expect(respuesta.status).toBe(201);
  const cuerpo = (await respuesta.json()) as { clave: string; referencia: string };
  return { ...cuerpo, marca };
}

/** Lo que dice la pantalla del enlace: el resumen de quien tiene la clave. */
async function resumenDe(clave: string): Promise<Record<string, unknown>> {
  const respuesta = await pedir("GET", "/api/altas/actual", { cabeceras: conLaClave(clave) });
  expect(respuesta.status).toBe(200);
  return (await respuesta.json()) as Record<string, unknown>;
}

function tokenDeLaVista(resumen: Record<string, unknown>): { token: string; slug: string } {
  const direccion = new URL(resumen["direccionDeLaVista"] as string);
  return { token: direccion.searchParams.get("token")!, slug: direccion.hostname.split(".")[0]! };
}

/** El borrador que dibuja la aplicación genérica, pedido como ella lo pide: el token del alta en su cabecera y el slug del host. */
async function verLaVista(resumen: Record<string, unknown>): Promise<{ ajustes: { molde: string; paleta: string; nombre: string } }> {
  const { token, slug } = tokenDeLaVista(resumen);
  const respuesta = await pedir("GET", `/api/altas/vista-previa?slug=${slug}`, { cabeceras: { [CABECERA_DEL_TOKEN_DEL_ALTA]: token } });
  expect(respuesta.status).toBe(200);
  return (await respuesta.json()) as { ajustes: { molde: string; paleta: string; nombre: string } };
}

async function estadoDeLaVuelta(referencia: string): Promise<{ estado: string; correoOculto: string | null }> {
  const respuesta = await pedir("GET", `/api/altas/estado/${referencia}`, { cabeceras: desdeUnaDireccionNueva() });
  expect(respuesta.status).toBe(200);
  return (await respuesta.json()) as { estado: string; correoOculto: string | null };
}

function pedidoDePago(correo: string, cambios: Record<string, unknown> = {}): Record<string, unknown> {
  return { periodicidad: "mensual", medio: "automatico", correo, aceptaLasCondiciones: true, versionDeLasCondiciones: version, ...cambios };
}

async function pagar(clave: string, cuerpo: Record<string, unknown>): Promise<Record<string, unknown>> {
  const respuesta = await pedir("POST", "/api/altas/actual/pagar", { json: cuerpo, cabeceras: conLaClave(clave) });
  expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
  return (await respuesta.json()) as Record<string, unknown>;
}

async function suscripcionesDe(clientaId: number): Promise<Suscripcion[]> {
  const { docs } = await payload.find({ collection: "suscripciones", where: { clienta: { equals: clientaId } }, depth: 0, overrideAccess: true, sort: "id" });
  return docs;
}

async function cobrosDe(suscripcionId: number): Promise<Cobro[]> {
  const { docs } = await payload.find({ collection: "cobros", where: { suscripcion: { equals: suscripcionId } }, depth: 0, overrideAccess: true, sort: "id" });
  return docs;
}

type FilaDelAlta = Record<string, unknown> & { id: number; clienta: number; sitio: number };

async function altaPorReferencia(referencia: string): Promise<FilaDelAlta> {
  const fila = await payload.db.findOne<Record<string, unknown> & { id: number }>({ collection: "altas", where: { referencia: { equals: referencia } } });
  if (fila === null || fila === undefined) throw new Error(`No hay un alta ${referencia}.`);
  return (await filaDelAlta(fila.id)) as unknown as FilaDelAlta;
}

/** Mercado Pago cobra el período del débito de ese cliente y manda su aviso firmado: por la ruta real, y después responde lo que quedó. */
async function aprobarElPagoConAviso(clientaId: number): Promise<{ montoCobrado: number }> {
  const [suscripcion] = await suscripcionesDe(clientaId);
  const idDelDebito = suscripcion!.debitos![0]!.idDelDebito!;
  deps.proveedor.autorizarDebito(idDelDebito);
  const { pago } = deps.proveedor.cobrarDebito(idDelDebito, "aprobado");
  const aviso = deps.proveedor.avisoFirmadoDe(pago, "payment");
  const cabeceras: Record<string, string> = { ...desdeUnaDireccionNueva() };
  aviso.cabeceras.forEach((valor, nombre) => {
    cabeceras[nombre] = valor;
  });
  const respuesta = await pedir("POST", `/api/cobros/avisos/mercado-pago?${aviso.consulta.toString()}`, { cabeceras, texto: aviso.cuerpo });
  expect(respuesta.status).toBe(200);
  // Hasta que corre lo de después, el aviso está guardado y nada más: la ruta contestó sin procesarlo.
  expect((await suscripcionesDe(clientaId))[0]!.estado).toBe("pendiente");
  await correrLoDeDespues();
  return { montoCobrado: pago.monto };
}

async function personasConElCorreo(correo: string): Promise<Usuario[]> {
  const { docs } = await payload.find({ collection: "usuarios", where: { email: { equals: correo } }, depth: 0, overrideAccess: true, pagination: false });
  return docs;
}

function accesosPara(correo: string): CorreoSalido[] {
  return salidos.filter((mensaje) => mensaje.to === correo && mensaje.subject.startsWith("Tus accesos"));
}

/** Lo que tiene que haber pasado cuando entró el pago, sea cual sea el medio: una persona, una provisoria, un correo y el cliente ya no en alta. */
async function comprobarLosAccesos(alta: FilaDelAlta, correo: string): Promise<string> {
  const despues = await filaDelAlta(alta.id);
  expect(despues["estado"]).toBe("pagada");
  expect(despues["accesos"]).toMatchObject({ envio: "enviado", intentos: 1 });

  const personas = await personasConElCorreo(correo);
  expect(personas).toHaveLength(1);
  expect(personas[0]).toMatchObject({ tipo: "clienta", clientas: [alta.clienta] });
  const clienta = (await payload.findByID({ collection: "clientas", id: alta.clienta, depth: 0, overrideAccess: true })) as Clienta & { enAlta?: boolean };
  expect(clienta.enAlta).toBe(false);

  const accesos = accesosPara(correo);
  expect(accesos).toHaveLength(1);
  const provisoria = accesos[0]!.text.match(FORMA_DE_LA_PROVISORIA)?.[0];
  expect(provisoria, "el correo trae una contraseña provisoria").toBeDefined();
  return provisoria!;
}

/** Entra con la provisoria y elige una contraseña: lo que hace la persona con el correo en la mano. */
async function entrarYElegirLaClave(correo: string, provisoria: string): Promise<{ persona: Usuario; token: string }> {
  const conLaProvisoria = await iniciarSesion({ email: correo } as UsuarioDeTest, provisoria);
  const elegida = await pedir("POST", "/api/usuarios/clave-nueva", { token: conLaProvisoria, json: { clave: CLAVE_ELEGIDA } });
  expect(elegida.status).toBe(200);
  // La provisoria ya no entra, la elegida sí.
  await expect(iniciarSesion({ email: correo } as UsuarioDeTest, provisoria)).rejects.toThrow();
  const token = await iniciarSesion({ email: correo } as UsuarioDeTest, CLAVE_ELEGIDA);
  return { persona: (await personasConElCorreo(correo))[0]!, token };
}

/** «Primeros pasos», reemplazar el ejemplo por lo propio, publicar y que el público vea el sitio. */
async function completarYPublicar(persona: Usuario, token: string, alta: FilaDelAlta): Promise<void> {
  const antes = await datosDePrimerosPasos(await peticionDe(persona), alta.clienta);
  expect(antes?.publicado).toBe(false);
  expect(antes?.pasos.find((paso) => paso.clave === "textos")?.hecho).toBe(false);
  expect(antes!.hechos).toBeLessThan(antes!.total);

  const sitioGenerado = await ultimaVersionDe({ id: alta.sitio });
  const clienta = await payload.findByID({ collection: "clientas", id: alta.clienta, depth: 0, overrideAccess: true });
  const propio = { ...(await contenidoMinimoDeSitio(clienta)), ...(await contenidoMinimoDeMarcaPersonal(clienta)) };
  // Lo que el sitio ya tiene (el cliente, el molde, su nombre y su paleta, la que eligió en la vista previa) no se pisa.
  for (const campo of ["clienta", "molde", "nombre", "paleta"]) delete propio[campo];
  // Sus datos de contacto y sus marcas: los de la fábrica coinciden con los de ejemplo de la plantilla, y eso es justo lo que se reemplaza.
  propio["datosDeContacto"] = { ...(propio["datosDeContacto"] as object), whatsapp: "5493704123456", ubicacion: "Formosa, Argentina" };
  propio["secciones"] = (propio["secciones"] as Array<Record<string, unknown>>).map((seccion) =>
    seccion["blockType"] === "marcas" ? { ...seccion, marcas: [{ texto: "Panadería La Espiga" }, { texto: "Óptica Visión Formosa" }] } : seccion,
  );
  const guardado = await pedir("PATCH", `/api/sitios/${alta.sitio}?draft=true`, { token, json: propio });
  expect(guardado.status, JSON.stringify(await guardado.clone().json())).toBe(200);
  expect(((await ultimaVersionDe({ id: alta.sitio })) as Sitio).paleta).toBe(sitioGenerado.paleta);

  const despues = await datosDePrimerosPasos(await peticionDe(persona), alta.clienta);
  expect(despues?.pasos.filter((paso) => !paso.opcional && paso.clave !== "publicar").every((paso) => paso.hecho)).toBe(true);

  const slug = clienta.slug;
  const antesDePublicar = await pedir("GET", `/api/sitios/${slug}/contenido`, { cabeceras: desdeUnaDireccionNueva() });
  expect(antesDePublicar.status).toBe(404);

  const publicado = await pedir("PATCH", `/api/sitios/${alta.sitio}`, { token, json: { ...propio, _status: "published" } });
  expect(publicado.status, JSON.stringify(await publicado.clone().json())).toBe(200);

  const publico = await pedir("GET", `/api/sitios/${slug}/contenido`, { cabeceras: desdeUnaDireccionNueva() });
  expect(publico.status).toBe(200);
  const contenido = (await publico.json()) as { slug: string; ajustes: { molde: string; paleta: string } };
  expect(contenido).toMatchObject({ slug, ajustes: { molde: "marcaPersonal", paleta: sitioGenerado.paleta } });
  expect((await datosDePrimerosPasos(await peticionDe(persona), alta.clienta))?.publicado).toBe(true);
}

describe("de punta a punta", () => {
  it("la configuración registra el oyente del alta: sin él nadie recibe sus accesos", () => {
    expect(registradoPorLaConfiguracion).toBe(true);
  });

  it("la persona sola con tarjeta y un cupón: del formulario al sitio publicado", async () => {
    const correo = correoNuevo();
    const creada = await crearPorLasRutas();
    const alta = await altaPorReferencia(creada.referencia);
    expect(alta["origen"]).toBe("sola");

    // La vista previa: el resumen de la clave, el borrador con la plantilla de su rubro y la vuelta todavía sin pago.
    const resumen = await resumenDe(creada.clave);
    expect(resumen).toMatchObject({ referencia: creada.referencia, estado: "vistaPrevia", origen: "sola", rubro: "marcaPersonal", marca: creada.marca, correo: null });
    const vista = await verLaVista(resumen);
    expect(vista.ajustes).toMatchObject({ molde: "marcaPersonal", paleta: "lapacho", nombre: "Lucía" });
    expect(JSON.stringify(vista)).not.toContain(creada.clave);

    // Cambiar la paleta vuelve a dibujar el borrador con la nueva.
    const cambiada = await pedir("POST", "/api/altas/actual/paleta", { json: { paleta: "laguna" }, cabeceras: conLaClave(creada.clave) });
    expect(cambiada.status).toBe(200);
    expect(await cambiada.json()).toEqual({ paleta: "laguna" });
    const conOtraPaleta = await resumenDe(creada.clave);
    expect(conOtraPaleta["paleta"]).toBe("laguna");
    expect((await verLaVista(conOtraPaleta)).ajustes.paleta).toBe("laguna");

    // Pagar con un cupón: el monto lo calcula el CMS y la vuelta es la pantalla de este alta.
    const cupon = await crearCupon({ valor: 15, duracion: "siempre" });
    const iniciado = await pagar(creada.clave, pedidoDePago(correo, { codigoDeCupon: cupon.codigo }));
    expect(iniciado).toEqual({ medio: "automatico", urlDePago: expect.stringMatching(/^https:\/\/pago\.falso\.invalid\//) });
    expect((await estadoDeLaVuelta(creada.referencia)).estado).toBe("esperandoPago");
    const [suscripcion] = await suscripcionesDe(alta.clienta);
    expect(suscripcion).toMatchObject({ estado: "pendiente", monto: 25415, montoSinCupon: 29900, cupon: cupon.id, urlDeRetorno: `${SITIO_DE_AXS}/alta/listo/${creada.referencia}` });
    // Nadie recibió accesos todavía: el pago no entró.
    expect(await personasConElCorreo(correo)).toHaveLength(0);
    expect(accesosPara(correo)).toHaveLength(0);

    // El aviso firmado entra por la ruta real; el oyente de la configuración crea la cuenta y manda los accesos.
    const { montoCobrado } = await aprobarElPagoConAviso(alta.clienta);
    expect(montoCobrado).toBe(25415);
    const guardada = (await suscripcionesDe(alta.clienta))[0]!;
    expect(guardada.estado).toBe("activa");
    expect(await cobrosDe(guardada.id)).toEqual([expect.objectContaining({ estado: "aprobado", monto: 25415, concepto: "periodo", medio: "mercadoPago" })]);
    const provisoria = await comprobarLosAccesos(alta, correo);
    expect(await estadoDeLaVuelta(creada.referencia)).toEqual({ estado: "accesosEnviados", correoOculto: expect.stringMatching(/\*/) });
    // El enlace de la vista previa murió con el pago.
    expect((await pedir("GET", "/api/altas/actual", { cabeceras: conLaClave(creada.clave) })).status).toBe(404);

    const { persona, token } = await entrarYElegirLaClave(correo, provisoria);
    await completarYPublicar(persona, token, alta);
  });

  it("la persona sola con transferencia: informa, Axs la confirma y recibe sus accesos", async () => {
    const correo = correoNuevo();
    const creada = await crearPorLasRutas();
    const alta = await altaPorReferencia(creada.referencia);

    const iniciado = await pagar(creada.clave, pedidoDePago(correo, { medio: "transferencia" }));
    expect(iniciado).toMatchObject({ medio: "transferencia", datosDeTransferencia: DATOS_DE_AXS, monto: 29900 });
    const informada = await pedir("POST", "/api/altas/actual/transferencia", { json: { datos: "Desde el Banco de Formosa a las 10" }, cabeceras: conLaClave(creada.clave) });
    expect(informada.status, JSON.stringify(await informada.clone().json())).toBe(200);
    await correrLoDeDespues();
    // Axs se entera por correo de la transferencia informada; la persona todavía no tiene cuenta.
    expect(salidos.filter((mensaje) => mensaje.to === CORREO_DE_AXS)).toHaveLength(1);
    expect(await personasConElCorreo(correo)).toHaveLength(0);
    expect((await estadoDeLaVuelta(creada.referencia)).estado).toBe("esperandoTransferencia");

    const [suscripcion] = await suscripcionesDe(alta.clienta);
    const cobro = (await cobrosDe(suscripcion!.id)).find((c) => c.medio === "transferencia" && c.estado === "pendiente");
    expect(cobro).toBeDefined();
    const axs = await crearAdministradorAxs();
    const confirmada = await pedir("POST", "/api/cobros/panel/transferencias/confirmar", { como: axs, json: { cobroId: cobro!.id }, cabeceras: desdeUnaDireccionNueva() });
    expect(confirmada.status, JSON.stringify(await confirmada.clone().json())).toBe(200);
    await correrLoDeDespues();

    expect((await suscripcionesDe(alta.clienta))[0]!.estado).toBe("activa");
    const provisoria = await comprobarLosAccesos(alta, correo);
    const { persona, token } = await entrarYElegirLaClave(correo, provisoria);
    await completarYPublicar(persona, token, alta);
  });

  it("el alta que arma Axs desde el panel: el mismo mecanismo, con su origen y su correo", async () => {
    const correo = correoNuevo();
    const axs = await crearAdministradorAxs();
    const marca = marcaNueva("Alta de Axs");
    const nueva = await pedir("POST", "/api/altas/panel", {
      como: axs,
      json: { rubro: "marcaPersonal", nombre: "Lucía", marca, colores: ["rosa"], prefiereOscuro: false, correo },
      cabeceras: desdeUnaDireccionNueva(),
    });
    expect(nueva.status, JSON.stringify(await nueva.clone().json())).toBe(200);
    const cuerpo = (await nueva.json()) as { altaId: number; referencia: string; enlace: string };
    const clave = FORMA_DEL_ENLACE.exec(cuerpo.enlace)?.[1];
    expect(clave).toBeDefined();
    const alta = await altaPorReferencia(cuerpo.referencia);
    expect(alta["origen"]).toBe("axs");

    // El enlace abre la vista previa del cliente, con el correo que cargó Axs, sin pasar por el formulario ni la prueba de trabajo.
    const resumen = await resumenDe(clave!);
    expect(resumen).toMatchObject({ origen: "axs", estado: "vistaPrevia", marca, correo });
    expect((await verLaVista(resumen)).ajustes.molde).toBe("marcaPersonal");

    await pagar(clave!, pedidoDePago(correo));
    await aprobarElPagoConAviso(alta.clienta);
    const provisoria = await comprobarLosAccesos(alta, correo);
    // A Axs le llega el aviso con el origen del alta.
    expect(salidos.some((mensaje) => mensaje.to === CORREO_DE_AXS && mensaje.text.includes("Origen: "))).toBe(true);

    const { persona, token } = await entrarYElegirLaClave(correo, provisoria);
    await completarYPublicar(persona, token, alta);
  });
});
