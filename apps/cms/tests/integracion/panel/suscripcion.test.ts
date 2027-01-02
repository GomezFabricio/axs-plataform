import { readFileSync } from "node:fs";
import path from "node:path";
import type { AdminViewServerProps, Payload, PayloadRequest } from "payload";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { nuevaReferencia } from "@/cobros/dominio/dinero";
import { guardarAviso } from "@/cobros/servicios/guardarAviso";
import { MENSAJE_DE_UNA_SUSCRIPCION_TERMINADA, cambiarMedioDePago, pagarAhora } from "@/cobros/servicios/pagarDesdeElPanel";
import { procesarAviso } from "@/cobros/servicios/procesarAviso";
import { crearCobroDeRenovacion, informarTransferencia } from "@/cobros/servicios/transferencias";
import { TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR, TEXTOS_INICIALES_DE_LA_FRANJA } from "@/cobros/textos";
import { darDeBaja } from "@/cobros/servicios/baja";
import { AccionConConfirmacion } from "@/panel/componentes/AccionConConfirmacion";
import { AccionDePago } from "@/panel/componentes/AccionDePago";
import { DarDeBaja } from "@/panel/componentes/DarDeBaja";
import { franjaDelEspacio, datosDeLaSuscripcion } from "@/panel/datos/suscripcion";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";
import { Suscripcion as VistaDeLaSuscripcion } from "@/panel/vistas/Suscripcion";
import type { Clienta, Cobro, ListaDePrecios, Suscripcion } from "@/payload-types";
import type { ClavePermiso } from "@/permisos/catalogo";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado } from "@/permisos/errores";
import {
  crearAdministradorAxs,
  crearClienta,
  crearCobro,
  crearDuena,
  crearEditora,
  crearListaDePrecios,
  crearPerfil,
  crearPersona,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  peticionDeSistema,
  quitarListaDePrecios,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { elegirEspacioDe, iniciarSesion, pedir } from "../../soporte/http";
import { NextRequest } from "next/server";
import * as rutaDeComprarUnaSeccion from "@/app/api/cobros/panel/pagar/seccion/route";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";

/**
 * La suscripción del cliente en su panel y la franja de cobros (diseño de suscripciones y cobros, secciones 8.5 y 11; D41, D47, D48):
 * qué ve quien tiene `cobros.ver`, qué puede hacer quien tiene `cobros.pagar`, y que nada de eso cruza de un cliente a otro. El estado que se
 * muestra es el calculado con el reloj, nunca el guardado. Las vistas se llaman con `next/navigation` simulado, que lanza como lo hace Next.
 * Ningún test llama a Mercado Pago: el proveedor es siempre el falso.
 *
 * El reloj de los datos está en el 10 de marzo de 2027 a las 12:00 de Argentina, con el servidor en UTC; la gracia es de 7 días.
 */

vi.mock("next/navigation", () => ({
  redirect: (destino: string): never => {
    throw new Error(`redirect:${destino}`);
  },
  notFound: (): never => {
    throw new Error("notFound");
  },
}));
vi.mock("@payloadcms/next/templates", () => ({ DefaultTemplate: () => null, MinimalTemplate: () => null }));
vi.mock("@payloadcms/ui", () => ({ SetStepNav: () => null }));
// `after` de `next/server` solo existe dentro de una petición de Next: las rutas se llaman directo.
vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});

const TEXTOS = TEXTOS_DEL_PANEL.axs.suscripcion;
const AHORA = "2027-03-10T12:00:00-03:00";
const RETORNO = "https://axs.ejemplo.invalid/panel";

let payload: Payload;
let deps: DependenciasDePrueba;
let listas: ListaDePrecios[] = [];

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

beforeEach(() => {
  deps = dependenciasDePrueba({ ahora: AHORA });
});

let datosDeTransferenciaCargados = false;

afterEach(async () => {
  vi.unstubAllEnvs();
  if (datosDeTransferenciaCargados) {
    await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: "" } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    datosDeTransferenciaCargados = false;
  }
  for (const lista of listas) await quitarListaDePrecios(lista);
  listas = [];
});

function iso(instante: string): string {
  return new Date(instante).toISOString();
}

function dias(n: number, desde = AHORA): string {
  return new Date(new Date(desde).getTime() + n * 86_400_000).toISOString();
}

async function personaDe(clienta: Clienta, permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  return crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [await crearPerfil({ tipo: "clienta", permisos })] });
}

/** Un débito en el falso, ya autorizado por la clienta, con la referencia de la suscripción. */
async function debitoAutorizado(referencia: string, intento = 1): Promise<{ id: string; urlDePago: string }> {
  const debito = await deps.proveedor.crearSuscripcion(
    { referencia, monto: 29900 as never, periodicidad: "mensual", correoDelPagador: "lucia@ejemplo.invalid", urlDeRetorno: RETORNO, motivo: "Servicio" },
    `${referencia}-${intento}`,
  );
  deps.proveedor.autorizarDebito(debito.id);
  return debito;
}

interface Caso {
  clienta: Clienta;
  suscripcion: Suscripcion;
  titular: UsuarioDeTest;
  debito: { id: string; urlDePago: string };
}

/** Un cliente con su Titular y una suscripción automática mensual pagada hasta `pagadoHasta`, con su débito autorizado en el falso. */
async function unCaso(pagadoHasta: string | null = dias(20), datos: Partial<Suscripcion> = {}): Promise<Caso> {
  const clienta = await crearClienta({ sinSuscripcion: true, nombre: "Lucía Benítez Deco" });
  const titular = await crearDuena(clienta);
  const referencia = nuevaReferencia();
  const debito = await debitoAutorizado(referencia);
  const suscripcion = await crearSuscripcion(clienta, {
    referencia,
    estado: pagadoHasta === null ? "pendiente" : "activa",
    inicioDelServicio: pagadoHasta === null ? null : iso("2027-01-10T15:00:00-03:00"),
    pagadoHasta,
    correoDelPagador: "lucia@ejemplo.invalid",
    urlDeRetorno: RETORNO,
    debitos: [{ idDelDebito: debito.id, intento: 1, estado: pagadoHasta === null ? "pendiente" : "autorizado", vigente: true, urlDePago: debito.urlDePago }],
    ...datos,
  });
  return { clienta, suscripcion, titular, debito };
}

const DATOS_DE_AXS = "Alias: axs.cobros\nCBU: 0000003100000000000001\nTitular: Axs";

/**
 * Un cliente por transferencia pagado hasta el 10 de marzo a las 15:00, con la renovación que crea `crearCobroDeRenovacion` cinco días
 * antes: su plazo (`venceEl`) es `pagadoHasta`. Deja cargados los datos para transferir de Axs (se borran al terminar cada test).
 */
async function unaRenovacionPorTransferencia() {
  const clienta = await crearClienta({ sinSuscripcion: true });
  const titular = await crearDuena(clienta);
  const suscripcion = await crearSuscripcion(clienta, {
    medio: "transferencia",
    estado: "activa",
    inicioDelServicio: iso("2027-02-10T15:00:00-03:00"),
    pagadoHasta: iso("2027-03-10T15:00:00-03:00"),
  });
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: DATOS_DE_AXS } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  datosDeTransferenciaCargados = true;
  deps.reloj.fijarEn("2027-03-06T10:00:00-03:00");
  const creada = await crearCobroDeRenovacion(await peticionDeSistema(), suscripcion, deps);
  if (creada === null) throw new Error("La renovación no se creó.");
  const renovacion = await payload.findByID({ collection: "cobros", id: creada.cobroId, depth: 0, overrideAccess: true });
  expect(renovacion.venceEl).toBe(iso("2027-03-10T15:00:00-03:00"));
  return { clienta, titular, suscripcion, renovacion };
}

async function datosDe(usuario: UsuarioDeTest, clienta: Clienta, referenciaDeVuelta?: string) {
  return datosDeLaSuscripcion(await peticionDe(usuario), clienta.id, { ahora: deps.reloj.ahora(), referenciaDeVuelta: referenciaDeVuelta ?? null });
}

async function suscripcionGuardada(id: number): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true });
}

async function guardarElAvisoDe(recurso: { id: string }, topico: string): Promise<number> {
  const aviso = deps.proveedor.verificarAviso(deps.proveedor.avisoFirmadoDe(recurso, topico));
  if (aviso === null) throw new Error("El aviso del falso tiene que verificar.");
  return (await guardarAviso(payload, aviso, deps.reloj.ahora())).id;
}

/** El elemento raíz de la vista, con el `initPageResult` mínimo que lee. */
async function verLaVista(usuario: UsuarioDeTest | null, searchParams: Record<string, string> = {}): Promise<ReactElement> {
  const req = usuario === null ? await sinSesion() : await peticionDe(usuario);
  const props = { initPageResult: { req }, params: {}, searchParams } as unknown as AdminViewServerProps;
  return (await VistaDeLaSuscripcion(props)) as ReactElement;
}

async function sinSesion(): Promise<PayloadRequest> {
  const { createLocalReq } = await import("payload");
  return createLocalReq({}, payload);
}

function elementos(nodo: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(nodo)) return nodo.flatMap(elementos);
  if (typeof nodo !== "object" || nodo === null || !("props" in nodo)) return [];
  const elemento = nodo as ReactElement<{ children?: ReactNode }>;
  return [elemento as ReactElement<Record<string, unknown>>, ...elementos(elemento.props.children)];
}

/** Todo el texto que la vista pone a la vista: los hijos de texto y las propiedades de texto de cada elemento. */
function textosDe(nodo: ReactNode): string[] {
  return elementos(nodo).flatMap((elemento) => {
    const propios = Object.entries(elemento.props).flatMap(([clave, valor]) => (clave !== "children" && typeof valor === "string" ? [valor] : []));
    const hijos = ([] as unknown[]).concat(elemento.props["children"] ?? []).filter((hijo): hijo is string => typeof hijo === "string");
    return [...propios, ...hijos];
  });
}

function accionesDePago(nodo: ReactNode): ReactElement<Record<string, unknown>>[] {
  return elementos(nodo).filter((elemento) => elemento.type === AccionDePago);
}

describe("la vista Suscripción", () => {
  it("la vista exige cobros.ver", async () => {
    const { clienta, titular } = await unCaso();
    const editora = await crearEditora(clienta);

    await expect(verLaVista(editora)).rejects.toThrow("notFound");
    await expect(verLaVista(null)).rejects.toThrow(/^redirect:\/admin\/login/);
    await expect(verLaVista(titular)).resolves.toBeTruthy();
  });

  it("solo se ve en el espacio de un cliente", async () => {
    const { clienta } = await unCaso();
    const duenoDeAxs = await crearAdministradorAxs();

    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });
    await expect(verLaVista(duenoDeAxs)).rejects.toThrow("redirect:/admin");

    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: clienta.id });
    expect(textosDe(await verLaVista(duenoDeAxs))).toContain(TEXTOS.titulo);
  });

  it("muestra el plan, el monto, hasta cuándo está pagado y el historial en palabras", async () => {
    const { clienta, suscripcion, titular } = await unCaso(iso("2027-04-10T15:00:00-03:00"));
    const periodo = { suscripcion: suscripcion.id, concepto: "periodo" as const, periodoDesde: iso("2027-03-10T15:00:00-03:00"), periodoHasta: iso("2027-04-10T15:00:00-03:00") };
    const pagado = await crearCobro(clienta, { ...periodo, estado: "aprobado", aprobadoEn: iso("2027-03-09T15:00:00-03:00") });
    const rechazado = await crearCobro(clienta, { ...periodo, estado: "rechazado", periodoDesde: null, periodoHasta: null });
    const devuelto = await crearCobro(clienta, { ...periodo, estado: "reembolsado", periodoDesde: null, periodoHasta: null });
    const informada = await crearCobro(clienta, {
      ...periodo,
      medio: "transferencia",
      periodoDesde: null,
      periodoHasta: null,
      transferencia: { informadaEn: iso("2027-03-09T10:00:00-03:00"), datosQueInformo: "Desde el Banco de Formosa." },
    });
    const anulado = await crearCobro(clienta, { estado: "anulado", concepto: "extra", extra: "dominio", monto: 15000 });

    const datos = await datosDe(titular, clienta);

    expect(datos.suscripcion).toMatchObject({ estado: "activa", plan: "generico", periodicidad: "mensual", medio: "automatico", monto: 29900 });
    expect(datos.suscripcion?.pagadoHasta).toBe(iso("2027-04-10T15:00:00-03:00"));
    expect(datos.suscripcion?.proximoCobro).toBe(iso("2027-04-10T15:00:00-03:00"));
    const renglon = (id: number) => datos.cobros.find((uno) => uno.id === id);
    expect(renglon(pagado.id)).toMatchObject({ estado: "Pagado", monto: 29900, detalle: "Del 10 de marzo de 2027 al 10 de abril de 2027" });
    expect(renglon(rechazado.id)?.estado).toBe("No entró");
    expect(renglon(devuelto.id)?.estado).toBe("Devuelto");
    expect(renglon(informada.id)?.estado).toBe("Esperando la confirmación");
    // Un cobro anulado nunca movió dinero: no es parte del historial.
    expect(renglon(anulado.id)).toBeUndefined();

    const vista = textosDe(await verLaVista(titular));
    expect(vista).toEqual(expect.arrayContaining(["Genérico", "Mensual", "$29.900", "10 de abril de 2027", "Pagado", "No entró", "Devuelto"]));
  });

  it("el estado que se muestra es el calculado con el reloj, no el guardado", async () => {
    // Guardada como activa, pero su período terminó hace tres días: está en la gracia aunque `cobros:avanzar` no haya corrido.
    const { clienta, titular } = await unCaso(dias(-3), { estado: "activa" });

    const { suscripcion } = await datosDe(titular, clienta);
    expect(suscripcion?.estado).toBe("enGracia");
    // El período ya pasó: no hay un «próximo cobro» en el pasado, lo que falta pagar ya está atrasado.
    expect(suscripcion?.proximoCobro).toBeNull();
    expect((await franjaDelEspacio(await peticionDe(titular), deps.reloj.ahora()))?.texto).toBe(TEXTOS_INICIALES_DE_LA_FRANJA.enGracia);
  });

  it("sin cobros.pagar no ofrece pagar", async () => {
    const { clienta, titular } = await unCaso(dias(-3));
    await crearCobro(clienta, { concepto: "extra", extra: "cargaDeContenido", monto: 40000, venceEl: dias(2), idDelLink: "link-1", urlDePago: "https://mercadopago.ejemplo.invalid/l/1" });
    const soloVe = await personaDe(clienta, ["cobros.ver"]);

    const conPagar = await datosDe(titular, clienta);
    expect(conPagar.acciones).toMatchObject({ puedePagar: true, pagarAhora: true, cambiarMedio: true, comprarSeccion: 25000 });
    expect(conPagar.cobros.find((renglon) => renglon.pagar)?.concepto).toBe("Carga del contenido");

    const sinPagar = await datosDe(soloVe, clienta);
    expect(sinPagar.acciones).toEqual({ puedePagar: false, pagarAhora: false, cambiarMedio: false, comprarSeccion: null });
    expect(sinPagar.cobros.some((renglon) => renglon.pagar || renglon.yaTransferi)).toBe(false);
    const vista = await verLaVista(soloVe);
    expect(accionesDePago(vista)).toEqual([]);
    expect(textosDe(vista)).toContain(TEXTOS.sinPagar);
    expect(accionesDePago(await verLaVista(titular)).length).toBeGreaterThan(0);

    await expect(pagarAhora(await peticionDe(soloVe), {}, deps)).rejects.toBeInstanceOf(PermisoDenegado);
    await expect(cambiarMedioDePago(await peticionDe(soloVe), deps)).rejects.toBeInstanceOf(PermisoDenegado);
  });

  it("volver del checkout muestra «Estamos esperando la confirmación de Mercado Pago» hasta que entra el aviso", async () => {
    const { clienta, suscripcion, titular, debito } = await unCaso(null);
    // Lo que diga la dirección de vuelta no cuenta: Mercado Pago agrega `status`, y quien quiera lo escribe.
    const vuelta = { external_reference: suscripcion.referencia, status: "approved", collection_status: "approved" };

    const pendiente = await datosDe(titular, clienta, suscripcion.referencia);
    expect(pendiente.esperandoConfirmacion).toBe(true);
    // Antes del primer pago se ofrece pagar, no comprar extras.
    expect(pendiente.acciones).toMatchObject({ pagarAhora: true, cambiarMedio: false, comprarSeccion: null });
    expect(textosDe(await verLaVista(titular, vuelta))).toContain("Estamos esperando la confirmación de Mercado Pago");
    // Sin volver del checkout, o con la referencia de otro cliente, no se dice nada.
    const otro = await unCaso(null);
    expect((await datosDe(titular, clienta)).esperandoConfirmacion).toBe(false);
    expect((await datosDe(titular, clienta, otro.suscripcion.referencia)).esperandoConfirmacion).toBe(false);

    const { cobro } = deps.proveedor.cobrarDebito(debito.id, "aprobado");
    expect(await procesarAviso(payload, await guardarElAvisoDe(cobro, "subscription_authorized_payment"), deps)).toBe("procesado");

    expect((await datosDe(titular, clienta, suscripcion.referencia)).esperandoConfirmacion).toBe(false);
    expect(textosDe(await verLaVista(titular, vuelta))).not.toContain("Estamos esperando la confirmación de Mercado Pago");
  });

  it("volver del checkout en la gracia dice «esperando» hasta que entra el aviso del cobro, y después, pagado", async () => {
    const { clienta, suscripcion, titular, debito } = await unCaso(dias(-3));
    const primero = deps.proveedor.cobrarDebito(debito.id, "rechazado");
    await procesarAviso(payload, await guardarElAvisoDe(primero.cobro, "subscription_authorized_payment"), deps);
    const vuelta = { external_reference: suscripcion.referencia, status: "approved" };

    const antes = await datosDe(titular, clienta, suscripcion.referencia);
    expect(antes.esperandoConfirmacion).toBe(true);
    expect(antes.suscripcion?.estado).toBe("enGracia");
    expect(textosDe(await verLaVista(titular, vuelta))).toContain("Estamos esperando la confirmación de Mercado Pago");

    const segundo = deps.proveedor.reintentarCobro(primero.cobro.id, "aprobado");
    await procesarAviso(payload, await guardarElAvisoDe(segundo.cobro, "subscription_authorized_payment"), deps);

    const despues = await datosDe(titular, clienta, suscripcion.referencia);
    expect(despues.esperandoConfirmacion).toBe(false);
    expect(despues.suscripcion?.estado).toBe("activa");
    expect(despues.cobros.map(({ estado }) => estado)).toEqual(["Pagado"]);
  });

  it("volver del checkout de un extra dice «esperando» hasta que se paga ese cobro, aunque la suscripción esté al día", async () => {
    const { clienta, titular } = await unCaso();
    const extra = await crearCobro(clienta, { concepto: "extra", extra: "dominio", monto: 15000, venceEl: dias(2), idDelLink: "link-x", urlDePago: "https://mercadopago.ejemplo.invalid/l/x" });

    expect((await datosDe(titular, clienta, extra.referencia)).esperandoConfirmacion).toBe(true);
    await payload.update({ collection: "cobros", id: extra.id, data: { estado: "aprobado", aprobadoEn: iso(AHORA) }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    expect((await datosDe(titular, clienta, extra.referencia)).esperandoConfirmacion).toBe(false);
  });

  it("dos «Pagar ahora» a la vez con el débito pausado agregan un solo débito, y ninguno de los links que devuelven es de uno que se cancela", async () => {
    const { suscripcion, titular } = await unCaso(dias(-3));
    await payload.db.updateOne({
      collection: "suscripciones",
      id: suscripcion.id,
      data: { debitos: (suscripcion.debitos ?? []).map((fila) => ({ ...fila, estado: "pausado" })) },
    });
    deps.proveedor.demorar("crearSuscripcion", 50);

    const links = await Promise.all([pagarAhora(await peticionDe(titular), {}, deps), pagarAhora(await peticionDe(titular), {}, deps)]);

    const filas = (await suscripcionGuardada(suscripcion.id)).debitos ?? [];
    expect(filas).toHaveLength(2);
    for (const { urlDePago } of links) {
      expect(filas.find((fila) => fila.urlDePago === urlDePago)).toMatchObject({ vigente: true, estado: "pendiente" });
    }
  });

  it("dos «Cambiar el medio» a la vez agregan un solo débito nuevo y el vigente no cambia", async () => {
    const { suscripcion, titular, debito } = await unCaso();
    deps.proveedor.demorar("crearSuscripcion", 50);

    const links = await Promise.all([cambiarMedioDePago(await peticionDe(titular), deps), cambiarMedioDePago(await peticionDe(titular), deps)]);

    const filas = (await suscripcionGuardada(suscripcion.id)).debitos ?? [];
    expect(filas).toHaveLength(2);
    expect(filas.find((fila) => fila.vigente === true)).toMatchObject({ idDelDebito: debito.id, estado: "autorizado" });
    for (const { urlDePago } of links) {
      expect(filas.find((fila) => fila.urlDePago === urlDePago)).toMatchObject({ vigente: false, estado: "pendiente" });
    }
  });

  it("cambiar el medio de pago crea un débito que empieza en pagadoHasta y el viejo sigue vigente hasta que se autoriza el nuevo", async () => {
    const pagadoHasta = iso("2027-04-10T15:00:00-03:00");
    const { suscripcion, titular, debito } = await unCaso(pagadoHasta);

    const { urlDePago } = await cambiarMedioDePago(await peticionDe(titular), deps);

    const conElNuevo = await suscripcionGuardada(suscripcion.id);
    const [viejo, nuevo] = conElNuevo.debitos ?? [];
    expect(viejo).toMatchObject({ idDelDebito: debito.id, estado: "autorizado", vigente: true });
    expect(nuevo).toMatchObject({ intento: 2, estado: "pendiente", vigente: false, urlDePago });
    expect(new Date(nuevo!.inicio!).toISOString()).toBe(pagadoHasta);
    expect((await deps.proveedor.consultarSuscripcion(debito.id)).estado).toBe("autorizado");
    // Pedirlo otra vez devuelve el mismo débito: no se pide uno más.
    expect((await cambiarMedioDePago(await peticionDe(titular), deps)).urlDePago).toBe(urlDePago);
    expect((await suscripcionGuardada(suscripcion.id)).debitos).toHaveLength(2);

    deps.proveedor.autorizarDebito(nuevo!.idDelDebito!);
    expect(await procesarAviso(payload, await guardarElAvisoDe({ id: nuevo!.idDelDebito! }, "subscription_preapproval"), deps)).toBe("procesado");

    const autorizado = await suscripcionGuardada(suscripcion.id);
    expect(autorizado.debitos?.find((fila) => fila.intento === 2)).toMatchObject({ vigente: true, estado: "autorizado" });
    expect(autorizado.debitos?.find((fila) => fila.intento === 1)?.vigente).toBe(false);
    expect(["cancelando", "cancelado"]).toContain(autorizado.debitos?.find((fila) => fila.intento === 1)?.estado);
  });

  it("en la gracia, el débito nuevo empieza ahora: pagadoHasta ya pasó", async () => {
    const { suscripcion, titular } = await unCaso(dias(-3));

    await cambiarMedioDePago(await peticionDe(titular), deps);

    const nuevo = (await suscripcionGuardada(suscripcion.id)).debitos?.at(-1);
    expect(new Date(nuevo!.inicio!).toISOString()).toBe(iso(AHORA));
  });

  it("un mes con un rechazo y un reintento aprobado es un renglón Pagado", async () => {
    const { clienta, titular, debito } = await unCaso(null);
    const primero = deps.proveedor.cobrarDebito(debito.id, "rechazado");
    await procesarAviso(payload, await guardarElAvisoDe(primero.cobro, "subscription_authorized_payment"), deps);
    expect((await datosDe(titular, clienta)).cobros.map(({ estado }) => estado)).toEqual(["No entró"]);

    deps.reloj.avanzar(2 * 86_400_000);
    const segundo = deps.proveedor.reintentarCobro(primero.cobro.id, "aprobado");
    await procesarAviso(payload, await guardarElAvisoDe(segundo.cobro, "subscription_authorized_payment"), deps);

    expect((await datosDe(titular, clienta)).cobros.map(({ estado }) => estado)).toEqual(["Pagado"]);
  });

  it("un cobro con días adelantados los muestra", async () => {
    const { clienta, suscripcion, titular } = await unCaso();
    const periodo = { suscripcion: suscripcion.id, estado: "aprobado" as const, aprobadoEn: iso(AHORA) };
    const tres = await crearCobro(clienta, { ...periodo, diasAdelantados: 3 });
    const uno = await crearCobro(clienta, { ...periodo, diasAdelantados: 1 });

    const { cobros } = await datosDe(titular, clienta);

    expect(cobros.find((renglon) => renglon.id === tres.id)?.diasAdelantados).toBe(3);
    // Mercado Pago cobra por fecha un día antes: un día no es un pago adelantado y no se muestra.
    expect(cobros.find((renglon) => renglon.id === uno.id)?.diasAdelantados).toBeNull();
    expect(textosDe(await verLaVista(titular))).toContain("3 días adelantados");
  });

  it("un aumento que no se pudo avisar por correo se muestra a quien ve los cobros", async () => {
    const { clienta, suscripcion, titular } = await unCaso();
    const lista = await crearListaDePrecios({
      vigenteDesde: "2027-04-15T00:00:00.000Z",
      primerAvisoEn: iso("2027-03-01T10:00:00-03:00"),
      generico: { nombre: "Plan genérico", descripcion: "El plan genérico de prueba.", mensual: 32900 },
    });
    listas.push(lista);
    // El aviso de esa lista a esta suscripción no salió: el CMS no tenía un adaptador de correo.
    const fila = await payload.db.create({
      collection: "avisos-enviados",
      data: { tipo: "aumento", objeto: `suscripcion:${suscripcion.id}`, momento: `lista:${lista.id}`, noSalio: true },
    });

    const sinAvisar = (await datosDe(titular, clienta)).suscripcion?.aumentosSinAvisar;
    expect(sinAvisar).toEqual([{ vigenteDesde: iso("2027-04-15T00:00:00-03:00"), monto: 32900 }]);
    expect(textosDe(await verLaVista(titular))).toContain(TEXTOS.aumentoTitulo);

    await payload.db.updateOne({ collection: "avisos-enviados", id: fila.id, data: { enviadoEn: iso(AHORA), noSalio: false } });
    expect((await datosDe(titular, clienta)).suscripcion?.aumentosSinAvisar).toEqual([]);
  });

  it("una persona de un cliente no ve la suscripción ni los cobros de otro", async () => {
    const a = await unCaso();
    const b = await unCaso();
    await crearCobro(b.clienta, { suscripcion: b.suscripcion.id, estado: "aprobado" });

    const datos = await datosDe(a.titular, b.clienta);

    expect(datos.suscripcion).toBeNull();
    expect(datos.cobros).toEqual([]);
  });
});

describe("la baja y la descarga en la vista", () => {
  it("con cobros.darDeBaja ofrece la baja con el nombre a escribir y, dentro del plazo, el arrepentimiento con lo que se devuelve", async () => {
    const { clienta, suscripcion, titular } = await unCaso(dias(26));
    await crearCobro(clienta, { suscripcion: suscripcion.id, concepto: "periodo", estado: "aprobado", aprobadoEn: iso("2027-03-08T10:00:00-03:00") });
    const soloPaga = await personaDe(clienta, ["cobros.ver", "cobros.pagar"]);

    const datos = await datosDe(titular, clienta);
    expect(datos.baja).toEqual({
      ofrecer: { nombreDelSitio: clienta.nombre, sigueHasta: dias(26) },
      pedida: null,
      arrepentimiento: { hasta: iso("2027-03-18T23:59:59.999-03:00"), monto: 29900 },
      terminada: null,
    });
    const vista = await verLaVista(titular);
    expect(elementos(vista).filter((elemento) => elemento.type === DarDeBaja).map((elemento) => elemento.props["nombreDelSitio"])).toEqual([clienta.nombre]);
    expect(elementos(vista).filter((elemento) => elemento.type === AccionConConfirmacion).map((elemento) => elemento.props["ruta"])).toEqual([
      "/api/cobros/panel/arrepentimiento",
    ]);
    expect(textosDe(vista)).toContain(TEXTOS.descarga.enlace);

    expect((await datosDe(soloPaga, clienta)).baja).toEqual({ ofrecer: null, pedida: null, arrepentimiento: null, terminada: null });
    const sinElPermiso = await verLaVista(soloPaga);
    expect(elementos(sinElPermiso).filter((elemento) => elemento.type === DarDeBaja || elemento.type === AccionConConfirmacion)).toEqual([]);
    expect(textosDe(sinElPermiso)).toContain(TEXTOS.descarga.enlace);
  });

  it("en la fase del diseño a medida, sin ningún período pagado, ofrece el arrepentimiento con lo que pagó del diseño", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true, nombre: "Estudio Benítez" });
    const titular = await crearDuena(clienta);
    await crearSuscripcion(clienta, { plan: "aMedida", estado: "pendiente", inicioDelServicio: null, pagadoHasta: null, debitos: [] });
    await crearCobro(clienta, { concepto: "diseno", monto: 300000, estado: "aprobado", aprobadoEn: iso("2027-03-08T10:00:00-03:00") });

    expect((await datosDe(titular, clienta)).baja.arrepentimiento).toEqual({ hasta: iso("2027-03-18T23:59:59.999-03:00"), monto: 300000 });
  });

  it("con la baja pedida dice hasta cuándo sigue el sitio y ofrece deshacerla; terminada, hasta cuándo se guarda el contenido", async () => {
    const { clienta, titular } = await unCaso(dias(20));
    await darDeBaja(await peticionDe(titular), { nombreDelSitio: clienta.nombre }, deps);

    expect((await datosDe(titular, clienta)).baja).toMatchObject({ ofrecer: null, pedida: { terminaEn: dias(20), deshacer: true }, terminada: null });
    const vista = await verLaVista(titular);
    expect(textosDe(vista)).toContain(TEXTOS.baja.pedidaTitulo);
    expect(elementos(vista).filter((elemento) => elemento.type === AccionConConfirmacion).map((elemento) => elemento.props["ruta"])).toEqual([
      "/api/cobros/panel/baja/deshacer",
    ]);

    deps.reloj.fijarEn(dias(21));
    expect((await datosDe(titular, clienta)).baja).toEqual({ ofrecer: null, pedida: null, arrepentimiento: null, terminada: { guardadoHasta: dias(80) } });
  });
});

describe("la franja", () => {
  it("la franja sale en gracia, pausada y vencida con el texto del parámetro", async () => {
    const casos = [
      { pagadoHasta: dias(-3), estado: "enGracia" },
      { pagadoHasta: dias(-20), estado: "pausada" },
      { pagadoHasta: dias(-90), estado: "vencida" },
    ] as const;
    for (const { pagadoHasta, estado } of casos) {
      const { titular } = await unCaso(pagadoHasta);
      expect(await franjaDelEspacio(await peticionDe(titular), deps.reloj.ahora()), estado).toEqual({
        texto: TEXTOS_INICIALES_DE_LA_FRANJA[estado],
        accion: { etiqueta: TEXTOS_DEL_PANEL.axs.franja.accion, ruta: "/suscripcion" },
      });
    }
    const alDia = await unCaso(dias(10));
    expect(await franjaDelEspacio(await peticionDe(alDia.titular), deps.reloj.ahora())).toBeNull();
  });

  it("sin cobros.ver la franja dice solo que avise a quien administra", async () => {
    const { clienta } = await unCaso(dias(-20));
    const editora = await crearEditora(clienta);

    expect(await franjaDelEspacio(await peticionDe(editora), deps.reloj.ahora())).toEqual({
      texto: "Hay un tema con el pago del sitio. Avisale a quien lo administra.",
      accion: null,
    });
  });

  it.each([
    ["enGracia", "2027-03-13T11:00:00-03:00"],
    ["pausada", "2027-03-30T11:00:00-03:00"],
    ["vencida", "2027-06-08T11:00:00-03:00"],
  ] as const)(
    "la renovación por transferencia sigue a la vista y se paga en %s, aunque su plazo (pagadoHasta) ya pasó",
    async (estado, instante) => {
      const { clienta, titular, renovacion } = await unaRenovacionPorTransferencia();

      deps.reloj.fijarEn(instante);
      const datos = await datosDe(titular, clienta);
      expect(datos.suscripcion?.estado).toBe(estado);
      expect(datos.cobros.find((renglon) => renglon.id === renovacion.id)).toMatchObject({ yaTransferi: true, estado: "Para pagar" });
      expect(datos.datosDeTransferencia).toBe(DATOS_DE_AXS);
      expect((await franjaDelEspacio(await peticionDe(titular), deps.reloj.ahora()))?.accion).not.toBeNull();
      // Lo que la pantalla ofrece es lo que el servidor acepta: «Ya transferí» sobre esa renovación entra.
      await informarTransferencia(await peticionDe(titular), renovacion.id, "Desde el Banco de Formosa.", deps);
      expect((await datosDe(titular, clienta)).cobros.find((renglon) => renglon.id === renovacion.id)?.estado).toBe("Esperando la confirmación");
    },
  );

  it("con una transferencia avisada que espera la confirmación no hay franja ni datos para transferir", async () => {
    const { clienta, titular, renovacion } = await unaRenovacionPorTransferencia();
    deps.reloj.fijarEn("2027-03-30T11:00:00-03:00");
    expect((await franjaDelEspacio(await peticionDe(titular), deps.reloj.ahora()))?.texto).toBe(TEXTOS_INICIALES_DE_LA_FRANJA.pausada);

    await informarTransferencia(await peticionDe(titular), renovacion.id, "Desde el Banco de Formosa.", deps);

    expect(await franjaDelEspacio(await peticionDe(titular), deps.reloj.ahora())).toBeNull();
    const despues = await datosDe(titular, clienta);
    expect(despues.datosDeTransferencia).toBeNull();
    expect(despues.cobros.find((renglon) => renglon.id === renovacion.id)).toMatchObject({ yaTransferi: false, estado: "Esperando la confirmación" });
  });

  it("en el espacio Axs no hay franja", async () => {
    await unCaso(dias(-20));
    const duenoDeAxs = await crearAdministradorAxs();
    await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });

    expect(await franjaDelEspacio(await peticionDe(duenoDeAxs), deps.reloj.ahora())).toBeNull();
  });
});

describe("los cobros únicos con la suscripción terminada (ola final, D40, D43)", () => {
  it("terminada, un extra pendiente no se ofrece y pedir su link se rechaza; con la baja pedida y período por delante, sí", async () => {
    const terminada = await unCaso(dias(20), { bajaPedidaEn: dias(-10), terminadaEn: dias(-1) });
    const conPeriodo = await unCaso(dias(20), { bajaPedidaEn: dias(-1), terminadaEn: dias(20) });
    const extras: Cobro[] = [];
    for (const { clienta } of [terminada, conPeriodo]) {
      extras.push(
        await crearCobro(clienta, { concepto: "extra", extra: "dominio", monto: 15000, venceEl: dias(2), idDelLink: `link-${clienta.id}`, urlDePago: `https://mercadopago.ejemplo.invalid/l/${clienta.id}` }),
      );
    }

    expect((await datosDe(terminada.titular, terminada.clienta)).cobros.find((renglon) => renglon.id === extras[0]!.id)).toMatchObject({ pagar: false, yaTransferi: false });
    await expect(pagarAhora(await peticionDe(terminada.titular), { cobroId: extras[0]!.id }, deps)).rejects.toThrow(MENSAJE_DE_UNA_SUSCRIPCION_TERMINADA);

    expect((await datosDe(conPeriodo.titular, conPeriodo.clienta)).cobros.find((renglon) => renglon.id === extras[1]!.id)).toMatchObject({ pagar: true });
    expect(await pagarAhora(await peticionDe(conPeriodo.titular), { cobroId: extras[1]!.id }, deps)).toEqual({
      urlDePago: `https://mercadopago.ejemplo.invalid/l/${conPeriodo.clienta.id}`,
    });
  });

  it("una cortesía no ofrece comprar una sección adicional", async () => {
    const { clienta, titular } = await unCaso(null, { medio: "cortesia", motivoDeCortesia: "Clienta fundadora de Axs.", estado: "activa", inicioDelServicio: dias(-30), monto: 0, montoSinCupon: 0, debitos: [] });

    expect((await datosDe(titular, clienta)).acciones.comprarSeccion).toBeNull();
  });
});

describe("la franja de un débito sin autorizar (ola final, I2)", () => {
  it("en la gracia de un a medida recién publicado, sin ningún período pagado, la franja pide autorizar el débito; por transferencia, la de la gracia", async () => {
    const porDebito = await unCaso(null, { plan: "aMedida", estado: "activa", inicioDelServicio: dias(-1) });
    const porTransferencia = await unCaso(null, { plan: "aMedida", medio: "transferencia", estado: "activa", inicioDelServicio: dias(-1), debitos: [] });

    expect(await franjaDelEspacio(await peticionDe(porDebito.titular), deps.reloj.ahora())).toEqual({
      texto: TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR,
      accion: { etiqueta: TEXTOS_DEL_PANEL.axs.franja.accion, ruta: "/suscripcion" },
    });
    expect((await franjaDelEspacio(await peticionDe(porTransferencia.titular), deps.reloj.ahora()))?.texto).toBe(TEXTOS_INICIALES_DE_LA_FRANJA.enGracia);
  });

  it("el texto es el del parámetro que edita Axs", async () => {
    const { titular } = await unCaso(null, { plan: "aMedida", estado: "activa", inicioDelServicio: dias(-1) });
    await payload.updateGlobal({ slug: "parametros", data: { cobros: { textosDeLaFranja: { debitoSinAutorizar: "Autorizá el débito desde acá." } } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    try {
      expect((await franjaDelEspacio(await peticionDe(titular), deps.reloj.ahora()))?.texto).toBe("Autorizá el débito desde acá.");
    } finally {
      await payload.updateGlobal({
        slug: "parametros",
        data: { cobros: { textosDeLaFranja: { debitoSinAutorizar: TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR } } },
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });
    }
  });
});

describe("las rutas de pagar", () => {
  /** Cada test pide desde su propia dirección: así no comparten el límite. */
  let direccion = 0;
  function desdeOtraDireccion(): Record<string, string> {
    direccion += 1;
    return { "x-forwarded-for": `203.0.113.${direccion}` };
  }

  beforeEach(() => {
    vi.stubEnv("PROXIES_DE_CONFIANZA", "1");
  });

  it("pagar ahora devuelve el link del débito y no lee un monto del pedido", async () => {
    const { suscripcion, titular, debito } = await unCaso(dias(-3));

    const respuesta = await pedir("POST", "/api/cobros/panel/pagar/ahora", { como: titular, json: { monto: 1 }, cabeceras: desdeOtraDireccion() });

    expect(respuesta.status).toBe(200);
    expect(await respuesta.json()).toEqual({ ok: true, urlDePago: debito.urlDePago });
    expect((await suscripcionGuardada(suscripcion.id)).monto).toBe(29900);
  });

  it("sin sesión, 401; sin cobros.pagar, 403", async () => {
    const { clienta } = await unCaso(dias(-3));
    const soloVe = await personaDe(clienta, ["cobros.ver"]);

    const sinSesion = await pedir("POST", "/api/cobros/panel/pagar/ahora", { json: {}, cabeceras: desdeOtraDireccion() });
    const sinPermiso = await pedir("POST", "/api/cobros/panel/pagar/medio", { como: soloVe, json: {}, cabeceras: desdeOtraDireccion() });

    expect([sinSesion.status, sinPermiso.status]).toEqual([401, 403]);
  });

  it("una persona de un cliente no paga un cobro de otro: el mismo rechazo que uno que no existe", async () => {
    const a = await unCaso();
    const b = await unCaso();
    const deB = await crearCobro(b.clienta, { concepto: "extra", extra: "dominio", monto: 15000, venceEl: dias(2), idDelLink: "link-b", urlDePago: "https://mercadopago.ejemplo.invalid/l/b" });

    const ajeno = await pedir("POST", "/api/cobros/panel/pagar/ahora", { como: a.titular, json: { cobroId: deB.id }, cabeceras: desdeOtraDireccion() });
    const inexistente = await pedir("POST", "/api/cobros/panel/pagar/ahora", { como: a.titular, json: { cobroId: 999_999 }, cabeceras: desdeOtraDireccion() });

    expect([ajeno.status, inexistente.status]).toEqual([403, 403]);
    expect(await ajeno.json()).toEqual(await inexistente.json());
  });

  it("pagar ahora con el link de un extra que cargó Axs lo devuelve", async () => {
    const { clienta, titular } = await unCaso();
    const extra = await crearCobro(clienta, { concepto: "extra", extra: "dominio", monto: 15000, venceEl: dias(2), idDelLink: "link-1", urlDePago: "https://mercadopago.ejemplo.invalid/l/1" });

    const respuesta = await pedir("POST", "/api/cobros/panel/pagar/ahora", { como: titular, json: { cobroId: extra.id }, cabeceras: desdeOtraDireccion() });

    expect(await respuesta.json()).toEqual({ ok: true, urlDePago: "https://mercadopago.ejemplo.invalid/l/1" });
  });

  it("comprar una sección adicional crea su cobro con el precio de la lista", async () => {
    const { clienta, titular } = await unCaso();

    const respuesta = await pedir("POST", "/api/cobros/panel/pagar/seccion", { como: titular, json: { monto: 1 }, cabeceras: desdeOtraDireccion() });

    expect(respuesta.status).toBe(200);
    const { urlDePago } = (await respuesta.json()) as { urlDePago: string };
    expect(urlDePago).toMatch(/^https:\/\//);
    const { docs } = await payload.find({ collection: "cobros", where: { clienta: { equals: clienta.id } }, overrideAccess: true, depth: 0 });
    expect(docs).toEqual([expect.objectContaining({ concepto: "extra", extra: "seccionAdicional", monto: 25000, urlDePago })]);
  });

  it("una ruta que cambia algo pide un cuerpo JSON: otro tipo de contenido es un 415 y no crea nada", async () => {
    const { clienta, titular } = await unCaso();
    const token = await iniciarSesion(titular);
    const cabeceras = { Authorization: `JWT ${token}`, ...desdeOtraDireccion() };
    const comoFormulario = new NextRequest("http://localhost:3001/api/cobros/panel/pagar/seccion", {
      method: "POST",
      headers: { ...cabeceras, "Content-Type": "text/plain" },
      body: '{"a":"="}',
    });
    const sinTipo = new NextRequest("http://localhost:3001/api/cobros/panel/pagar/seccion", { method: "POST", headers: cabeceras, body: "{}" });

    expect((await rutaDeComprarUnaSeccion.POST(comoFormulario)).status).toBe(415);
    expect((await rutaDeComprarUnaSeccion.POST(sinTipo)).status).toBe(415);
    const { totalDocs } = await payload.count({ collection: "cobros", where: { clienta: { equals: clienta.id } }, overrideAccess: true });
    expect(totalDocs).toBe(0);
  });

  it("comprar una sección dos veces devuelve el mismo cobro mientras está pendiente", async () => {
    const { clienta, titular } = await unCaso();

    const primera = await pedir("POST", "/api/cobros/panel/pagar/seccion", { como: titular, json: {}, cabeceras: desdeOtraDireccion() });
    const segunda = await pedir("POST", "/api/cobros/panel/pagar/seccion", { como: titular, json: {}, cabeceras: desdeOtraDireccion() });

    expect(await segunda.json()).toEqual(await primera.json());
    const { totalDocs } = await payload.count({ collection: "cobros", where: { clienta: { equals: clienta.id } }, overrideAccess: true });
    expect(totalDocs).toBe(1);
  });

  it("una suscripción que todavía no empezó no compra una sección, también por la API", async () => {
    const { clienta, titular } = await unCaso(null);

    const respuesta = await pedir("POST", "/api/cobros/panel/pagar/seccion", { como: titular, json: {}, cabeceras: desdeOtraDireccion() });

    expect(respuesta.status).toBe(400);
    expect(await respuesta.json()).toEqual({ error: "Una sección adicional se compra cuando el sitio ya tiene servicio." });
    const { totalDocs } = await payload.count({ collection: "cobros", where: { clienta: { equals: clienta.id } }, overrideAccess: true });
    expect(totalDocs).toBe(0);
  });

  it("cambiar el medio de pago por HTTP pide el débito nuevo sin tocar el vigente", async () => {
    const { suscripcion, titular, debito } = await unCaso();

    const respuesta = await pedir("POST", "/api/cobros/panel/pagar/medio", { como: titular, json: {}, cabeceras: desdeOtraDireccion() });

    expect(respuesta.status).toBe(200);
    const filas = (await suscripcionGuardada(suscripcion.id)).debitos ?? [];
    expect(filas.find((fila) => fila.vigente === true)?.idDelDebito).toBe(debito.id);
    expect(filas).toHaveLength(2);
  });

  it("una misma dirección que pasa el límite recibe 429", async () => {
    const cabeceras = desdeOtraDireccion();
    const estados: number[] = [];
    for (let vez = 0; vez < 31; vez += 1) estados.push((await pedir("POST", "/api/cobros/panel/pagar/ahora", { json: {}, cabeceras })).status);

    expect(estados.slice(0, 30).every((estado) => estado === 401)).toBe(true);
    expect(estados.at(-1)).toBe(429);
  });
});

describe("la configuración del panel", () => {
  it("la vista Suscripción y la franja están en la configuración y en el mapa de importaciones", () => {
    const vista = "/src/panel/vistas/Suscripcion#Suscripcion";
    const franja = "/src/panel/componentes/FranjaDeCobros#FranjaDeCobros";
    const vistas = payload.config.admin.components.views as Record<string, { Component?: unknown; path?: unknown }>;
    expect(Object.values(vistas).find((una) => una.Component === vista)?.path).toBe("/suscripcion");
    expect(payload.config.admin.components.header).toEqual([franja]);

    const mapa = readFileSync(path.resolve(import.meta.dirname, "../../../src/app/(payload)/admin/importMap.js"), "utf8");
    expect(mapa).toContain(`"${vista}"`);
    expect(mapa).toContain(`"${franja}"`);
  });
});
