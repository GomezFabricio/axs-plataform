import { readFileSync } from "node:fs";
import path from "node:path";
import type { AdminViewServerProps, Payload, PayloadRequest } from "payload";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { nuevaReferencia, pesos } from "@/cobros/dominio/dinero";
import { abrirRevision, aplicarPagoDelProveedor } from "@/cobros/servicios/aplicarPagoGuardado";
import { cobrarElDisenoPorTransferencia, crearCobroUnico } from "@/cobros/servicios/cobroUnico";
import { datosDeLaSuscripcion } from "@/panel/datos/suscripcion";
import { conCandado } from "@/cobros/servicios/candado";
import {
  MENSAJE_DE_LA_PERIODICIDAD_DEL_DEBITO,
  MENSAJE_DEL_REEMBOLSO_POR_SU_BOTON,
  anotarFactura,
  marcarReembolso,
  pasarACortesia,
  programarCambioDePlan,
  resolverRevision,
  urlDeRetornoDelPanel,
} from "@/cobros/servicios/panelDeAxs";
import { informarTransferencia } from "@/cobros/servicios/transferencias";
import { cantidadDeRevisionesAbiertas, fichaDeSuscripcion, listaDeSuscripciones, resumenDeCobros } from "@/panel/datos/cobros";
import { datosDelMenu } from "@/panel/datos/menu";
import { clientasDeLaLista } from "@/panel/datos/personasYClientas";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";
import { Cobros } from "@/panel/vistas/Cobros";
import { FichaDeSuscripcion } from "@/panel/vistas/FichaDeSuscripcion";
import { ParaRevisar } from "@/panel/vistas/ParaRevisar";
import type { Clienta, ListaDePrecios, Suscripcion } from "@/payload-types";
import type { ClavePermiso } from "@/permisos/catalogo";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado } from "@/permisos/errores";
import {
  crearAdministradorAxs,
  crearClienta,
  crearCobro,
  crearDuena,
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
import { elegirEspacioDe, pedir } from "../../soporte/http";
import { dependenciasDePrueba } from "../../soporte/cobros";
import type { DependenciasDePrueba } from "../../soporte/cobros";

/**
 * El panel de Axs para los cobros (diseño de suscripciones y cobros, sección 12; D21, D39, D57, D83, D87): «Cobros», la ficha de una
 * suscripción y «Para revisar», con sus acciones. Lo que se ve lo deciden las reglas de las colecciones y `cobros.administrar`; cada acción
 * es una ruta con Zod que exige su permiso y pasa por un servicio. El estado que se muestra es el calculado con el reloj, nunca el guardado.
 * Las vistas se llaman con `next/navigation` simulado, que lanza como lo hace Next. Ningún test llama a Mercado Pago: el proveedor es
 * siempre el falso.
 *
 * El reloj de los datos está en el 10 de marzo de 2027 a las 12:00 de Argentina, con el servidor en UTC; la gracia es de 7 días y la
 * conservación de 60.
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

const TEXTOS = TEXTOS_DEL_PANEL.axs.cobros;
const AHORA = "2027-03-10T12:00:00-03:00";
const RETORNO = "https://axs.ejemplo.invalid/panel";
const DATOS_DE_AXS = "Alias: axs.cobros\nTitular: Axs";

let payload: Payload;
let deps: DependenciasDePrueba;
let duenoDeAxs: UsuarioDeTest;
let listas: ListaDePrecios[] = [];
let datosDeTransferenciaCargados = false;
/** Cada test pide desde su propia dirección: el límite de las rutas de Axs es de 30 por minuto por dirección. */
let direccion = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
  duenoDeAxs = await crearAdministradorAxs();
  await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });
});

beforeEach(() => {
  deps = dependenciasDePrueba({ ahora: AHORA });
  vi.stubEnv("URLS_DE_RETORNO_PERMITIDAS", RETORNO);
  direccion += 1;
});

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

function cabeceras(): Record<string, string> {
  return { "x-forwarded-for": `10.22.${Math.floor(direccion / 250)}.${direccion % 250}` };
}

async function personaDeAxs(permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  const persona = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [await crearPerfil({ tipo: "axs", permisos })] });
  await elegirEspacioDe(persona, { tipo: "axs" });
  return persona;
}

async function cargarDatosDeTransferencia(): Promise<void> {
  await payload.updateGlobal({ slug: "parametros", data: { cobros: { datosDeTransferencia: DATOS_DE_AXS } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  datosDeTransferenciaCargados = true;
}

/** Un cliente sin cortesía con una suscripción automática mensual, guardada `activa`, pagada hasta `pagadoHasta`. */
async function unCliente(pagadoHasta: string | null, datos: Partial<Suscripcion> = {}, nombre?: string): Promise<{ clienta: Clienta; suscripcion: Suscripcion }> {
  const clienta = await crearClienta({ sinSuscripcion: true, ...(nombre === undefined ? {} : { nombre }) });
  const suscripcion = await crearSuscripcion(clienta, {
    estado: "activa",
    inicioDelServicio: pagadoHasta === null ? null : iso("2027-01-10T15:00:00-03:00"),
    pagadoHasta,
    correoDelPagador: "lucia@ejemplo.invalid",
    urlDeRetorno: RETORNO,
    ...datos,
  });
  return { clienta, suscripcion };
}

/** Un débito en el falso, ya autorizado por la clienta, con la referencia de la suscripción. */
async function debitoAutorizado(referencia: string): Promise<{ id: string; urlDePago: string }> {
  const debito = await deps.proveedor.crearSuscripcion(
    { referencia, monto: 29900 as never, periodicidad: "mensual", correoDelPagador: "lucia@ejemplo.invalid", urlDeRetorno: RETORNO, motivo: "Servicio" },
    `${referencia}-1`,
  );
  deps.proveedor.autorizarDebito(debito.id);
  return debito;
}

async function suscripcionGuardada(id: number): Promise<Suscripcion> {
  return payload.findByID({ collection: "suscripciones", id, depth: 0, overrideAccess: true });
}

async function sinSesion(): Promise<PayloadRequest> {
  const { createLocalReq } = await import("payload");
  return createLocalReq({}, payload);
}

type Vista = (props: AdminViewServerProps) => Promise<ReactElement>;

async function ver(vista: Vista, usuario: UsuarioDeTest | null, opciones: { segmentos?: string[]; searchParams?: Record<string, string> } = {}): Promise<ReactElement> {
  const req = usuario === null ? await sinSesion() : await peticionDe(usuario);
  const props = { initPageResult: { req }, params: { segments: opciones.segmentos ?? [] }, searchParams: opciones.searchParams ?? {} } as unknown as AdminViewServerProps;
  return (await vista(props)) as ReactElement;
}

function elementos(nodo: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(nodo)) return nodo.flatMap(elementos);
  if (typeof nodo !== "object" || nodo === null || !("props" in nodo)) return [];
  const elemento = nodo as ReactElement<{ children?: ReactNode }>;
  // Un componente de función propio (de servidor) se llama para ver lo que dibuja; los de cliente y los de Payload quedan como están.
  const tipo = elemento.type as unknown;
  if (typeof tipo === "function" && (tipo as { name?: string }).name !== "AccionDeAxs" && !String((tipo as { name?: string }).name).startsWith("Plantilla")) {
    const dibujado = (tipo as (props: unknown) => ReactNode)(elemento.props);
    return [elemento as ReactElement<Record<string, unknown>>, ...elementos(dibujado)];
  }
  return [elemento as ReactElement<Record<string, unknown>>, ...elementos(elemento.props.children)];
}

/** Todo el texto que la vista pone a la vista: los hijos de texto y las propiedades de texto de cada elemento. */
function textosDe(nodo: ReactNode): string[] {
  return elementos(nodo).flatMap((elemento) => {
    const propios = Object.entries(elemento.props).flatMap(([clave, valor]) => (clave !== "children" && typeof valor === "string" ? [valor] : []));
    const hijos = ([] as unknown[]).concat(elemento.props["children"] ?? []).filter((hijo): hijo is string => typeof hijo === "string" || typeof hijo === "number").map(String);
    return [...propios, ...hijos];
  });
}

/** Las acciones (`AccionDeAxs`) que la vista ofrece, por su ruta. */
function rutasDeLasAcciones(nodo: ReactNode): string[] {
  return elementos(nodo).flatMap((elemento) => ((elemento.type as { name?: string }).name === "AccionDeAxs" ? [String(elemento.props["ruta"])] : []));
}

describe("las vistas de cobros de Axs", () => {
  it("las tres vistas exigen cobros.administrar y solo existen en el espacio Axs", async () => {
    const { clienta, suscripcion } = await unCliente(dias(20));
    const titular = await crearDuena(clienta);
    const soloClientes = await personaDeAxs(["clientas.ver"]);
    const veCobros = await personaDeAxs(["cobros.ver"]);
    const vistas: [Vista, string[]][] = [
      [Cobros, ["cobros"]],
      [ParaRevisar, ["cobros", "revisar"]],
      [FichaDeSuscripcion, ["cobros", String(suscripcion.id)]],
    ];

    for (const [vista, segmentos] of vistas) {
      await expect(ver(vista, null, { segmentos })).rejects.toThrow(/^redirect:\/admin\/login/);
      await expect(ver(vista, soloClientes, { segmentos })).rejects.toThrow("notFound");
      // `cobros.ver` con alcance `todas` lee todas las suscripciones (D59), pero las vistas de Axs piden administrar.
      await expect(ver(vista, veCobros, { segmentos })).rejects.toThrow("notFound");
      await expect(ver(vista, titular, { segmentos })).rejects.toThrow("notFound");
      await expect(ver(vista, duenoDeAxs, { segmentos })).resolves.toBeTruthy();
    }

    await elegirEspacioDe(duenoDeAxs, { tipo: "clienta", clienta: clienta.id });
    try {
      for (const [vista, segmentos] of vistas) await expect(ver(vista, duenoDeAxs, { segmentos })).rejects.toThrow("notFound");
    } finally {
      await elegirEspacioDe(duenoDeAxs, { tipo: "axs" });
    }
  });

  it("la ficha de una suscripción que no existe, o una dirección que no es un número, responde «no encontrada»", async () => {
    await expect(ver(FichaDeSuscripcion, duenoDeAxs, { segmentos: ["cobros", "999999"] })).rejects.toThrow("notFound");
    await expect(ver(FichaDeSuscripcion, duenoDeAxs, { segmentos: ["cobros", "12abc"] })).rejects.toThrow("notFound");
  });

  it("una persona de Axs sin cobros.administrar no ve Cobros", async () => {
    const soloClientes = await personaDeAxs(["clientas.ver", "parametros.ver"]);

    const items = (await datosDelMenu(await peticionDe(soloClientes))).items.map((item) => item.id);
    expect(items).not.toContain("cobros");
    expect(items).not.toContain("revisar");
    expect(items).not.toContain("avisosDePago");
    expect(await listaDeSuscripciones(await peticionDe(soloClientes))).toMatchObject({ filas: [], total: 0, transferencias: [] });
    expect(await fichaDeSuscripcion(await peticionDe(soloClientes), (await unCliente(dias(20))).suscripcion.id)).toBeNull();
    expect(await resumenDeCobros(await peticionDe(soloClientes))).toBeNull();
  });

  it("el menú muestra cuántas revisiones hay abiertas", async () => {
    const { clienta, suscripcion } = await unCliente(dias(20));
    const antes = await cantidadDeRevisionesAbiertas(await peticionDe(duenoDeAxs));
    await conCandado(payload, suscripcion.referencia, (r) => abrirRevision(r, "cobroDuplicado", { clienta: clienta.id, suscripcion: suscripcion.id }));
    await conCandado(payload, suscripcion.referencia, (r) => abrirRevision(r, "pagoSinCobro", { clienta: clienta.id, suscripcion: suscripcion.id, detalle: "Pago 1" }));

    const items = (await datosDelMenu(await peticionDe(duenoDeAxs))).items;
    const revisar = items.find((item) => item.id === "revisar");
    expect(revisar).toMatchObject({ etiqueta: "Para revisar", ruta: "/admin/cobros/revisar", contador: antes + 2 });
    expect(items.find((item) => item.id === "cobros")).toMatchObject({ etiqueta: "Cobros", ruta: "/admin/cobros" });
    expect(items.find((item) => item.id === "avisosDePago")).toMatchObject({ ruta: "/admin/collections/avisos-de-pago" });
  });
});

describe("la lista «Cobros»", () => {
  it("la lista filtra por estado y cuenta cada uno, con el estado calculado y no el guardado", async () => {
    const ahora = deps.reloj.ahora();
    const antes = await listaDeSuscripciones(await peticionDe(duenoDeAxs), {}, { ahora });
    // Las tres están guardadas `activa`: lo que cambia es hasta cuándo están pagadas.
    const alDia = await unCliente(dias(20));
    const atrasada = await unCliente(dias(-3));
    const pausada = await unCliente(dias(-10));

    const todas = await listaDeSuscripciones(await peticionDe(duenoDeAxs), {}, { ahora });
    expect(todas.cuentas.activa).toBe(antes.cuentas.activa + 1);
    expect(todas.cuentas.enGracia).toBe(antes.cuentas.enGracia + 1);
    expect(todas.cuentas.pausada).toBe(antes.cuentas.pausada + 1);
    expect(todas.total).toBe(antes.total + 3);
    expect(todas.filas.find((fila) => fila.id === pausada.suscripcion.id)).toMatchObject({ estado: "pausada", clienta: { id: pausada.clienta.id }, monto: 29900 });

    const enGracia = await listaDeSuscripciones(await peticionDe(duenoDeAxs), { estado: "enGracia" }, { ahora });
    expect(enGracia.filas.every((fila) => fila.estado === "enGracia")).toBe(true);
    expect(enGracia.filas.map((fila) => fila.id)).toContain(atrasada.suscripcion.id);
    expect(enGracia.filas.map((fila) => fila.id)).not.toContain(alDia.suscripcion.id);
    expect(enGracia.cuentas).toEqual(todas.cuentas);

    // La vista lee el reloj de la máquina: con `?estado=pausada` lista solo las pausadas de hoy.
    const hace = (n: number): string => new Date(Date.now() + n * 86_400_000).toISOString();
    const pausadaHoy = await unCliente(hace(-10));
    const alDiaHoy = await unCliente(hace(20));
    const textos = textosDe(await ver(Cobros, duenoDeAxs, { searchParams: { estado: "pausada" } }));
    expect(textos).toContain(pausadaHoy.clienta.nombre);
    expect(textos).not.toContain(alDiaHoy.clienta.nombre);
  });

  it("la lista muestra arriba las transferencias que esperan, con sus días", async () => {
    await cargarDatosDeTransferencia();
    const clienta = await crearClienta({ sinSuscripcion: true, nombre: "Mirta Gauna Telas" });
    const titular = await crearDuena(clienta);
    const suscripcion = await crearSuscripcion(clienta, { medio: "transferencia", estado: "activa", pagadoHasta: dias(-9), inicioDelServicio: dias(-40) });
    const vieja = await crearCobro(clienta, { suscripcion: suscripcion.id, medio: "transferencia", periodoDesde: dias(-9), venceEl: dias(-9) });
    const nueva = await crearCobro(clienta, { concepto: "extra", extra: "dominio", medio: "transferencia", monto: 15000 });
    // Tres días y cinco horas: los días se cuentan enteros, hacia abajo.
    deps.reloj.fijarEn(new Date(new Date(dias(-3)).getTime() - 5 * 3_600_000).toISOString());
    await informarTransferencia(await peticionDe(titular), vieja.id, "Banco Formosa, el viernes a la tarde", deps);
    deps.reloj.fijarEn(dias(-1));
    await informarTransferencia(await peticionDe(titular), nueva.id, "Desde la cuenta de Mirta", deps);
    deps.reloj.fijarEn(AHORA);

    const lista = await listaDeSuscripciones(await peticionDe(duenoDeAxs), {}, { ahora: deps.reloj.ahora() });
    const deMirta = lista.transferencias.filter((transferencia) => transferencia.clienta.id === clienta.id);
    expect(deMirta).toEqual([
      expect.objectContaining({ cobroId: vieja.id, dias: 3, suscripcionId: suscripcion.id, datos: "Banco Formosa, el viernes a la tarde", monto: 29900 }),
      expect.objectContaining({ cobroId: nueva.id, dias: 1, suscripcionId: null, concepto: "Configuración del dominio", monto: 15000 }),
    ]);
    // La transferencia que espera sostiene la gracia (D39): pagada hace nueve días, la suscripción está en gracia y no pausada.
    expect(lista.filas.find((fila) => fila.id === suscripcion.id)?.estado).toBe("enGracia");
    expect(lista.puedeConfirmar).toBe(true);

    // En la pantalla, las transferencias van antes que las suscripciones, con «Confirmar» y «Rechazar».
    const vista = await ver(Cobros, duenoDeAxs);
    const textos = textosDe(vista);
    expect(textos.indexOf(TEXTOS.transferencias)).toBeGreaterThan(-1);
    expect(textos.indexOf(TEXTOS.transferencias)).toBeLessThan(textos.indexOf(TEXTOS.suscripciones));
    expect(rutasDeLasAcciones(vista)).toEqual(expect.arrayContaining(["/api/cobros/panel/transferencias/confirmar", "/api/cobros/panel/transferencias/rechazar"]));

    // Sin `cobros.confirmarTransferencias` se ven, pero no se ofrece confirmarlas.
    const administra = await personaDeAxs(["cobros.administrar"]);
    expect((await listaDeSuscripciones(await peticionDe(administra))).puedeConfirmar).toBe(false);
    expect(rutasDeLasAcciones(await ver(Cobros, administra))).not.toContain("/api/cobros/panel/transferencias/confirmar");
  });

  it("lo cobrado en el mes suma los cobros aprobados desde el primer día del mes de Argentina", async () => {
    const ahora = deps.reloj.ahora();
    const antes = (await listaDeSuscripciones(await peticionDe(duenoDeAxs), {}, { ahora })).cobradoEnElMes;
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearCobro(clienta, { estado: "aprobado", monto: 12345, aprobadoEn: iso("2027-03-01T00:30:00-03:00") });
    // El 28 de febrero a las 22:00 de Argentina ya es 1 de marzo en UTC: es del mes anterior.
    await crearCobro(clienta, { estado: "aprobado", monto: 50000, aprobadoEn: iso("2027-02-28T22:00:00-03:00") });

    expect((await listaDeSuscripciones(await peticionDe(duenoDeAxs), {}, { ahora })).cobradoEnElMes).toBe(antes + 12345);
  });

  it("lo cobrado en el mes no suma un cobro que se devolvió, tuvo un contracargo o está en disputa (ola final, M7)", async () => {
    const ahora = deps.reloj.ahora();
    const antes = (await listaDeSuscripciones(await peticionDe(duenoDeAxs), {}, { ahora })).cobradoEnElMes;
    const clienta = await crearClienta({ sinSuscripcion: true });
    const aprobadoEn = iso("2027-03-02T10:00:00-03:00");
    await crearCobro(clienta, { estado: "aprobado", monto: 700, aprobadoEn });
    for (const estado of ["reembolsado", "contracargo", "enDisputa"] as const) await crearCobro(clienta, { estado, monto: 12345, aprobadoEn });

    expect((await listaDeSuscripciones(await peticionDe(duenoDeAxs), {}, { ahora })).cobradoEnElMes).toBe(antes + 700);
  });

  it("una suscripción con un aumento que no se le pudo avisar se marca en la lista y en la ficha", async () => {
    const { suscripcion } = await unCliente(dias(20));
    const lista = await crearListaDePrecios({
      vigenteDesde: "2027-04-15T00:00:00.000Z",
      primerAvisoEn: iso("2027-03-01T10:00:00-03:00"),
      generico: { nombre: "Plan genérico", descripcion: "El plan genérico de prueba.", mensual: 32900 },
    });
    listas.push(lista);
    await payload.db.create({ collection: "avisos-enviados", data: { tipo: "aumento", objeto: `suscripcion:${suscripcion.id}`, momento: `lista:${lista.id}`, noSalio: true } });

    const ahora = deps.reloj.ahora();
    const fila = (await listaDeSuscripciones(await peticionDe(duenoDeAxs), {}, { ahora })).filas.find((una) => una.id === suscripcion.id);
    expect(fila?.aumentoSinAvisar).toBe(true);
    const ficha = await fichaDeSuscripcion(await peticionDe(duenoDeAxs), suscripcion.id, { ahora });
    expect(ficha?.aumentosSinAvisar).toEqual([{ vigenteDesde: iso("2027-04-15T00:00:00-03:00"), monto: 32900 }]);
  });
});

describe("la ficha de una suscripción", () => {
  it("la ficha muestra el historial y los cobros", async () => {
    const referencia = nuevaReferencia();
    const debito = await debitoAutorizado(referencia);
    const { clienta, suscripcion } = await unCliente(dias(-3), {
      referencia,
      debitos: [
        { idDelDebito: "viejo-1", intento: 1, estado: "cancelado", vigente: false },
        { idDelDebito: debito.id, intento: 2, estado: "autorizado", vigente: true, urlDePago: debito.urlDePago },
      ],
      historial: [
        { en: iso("2027-01-10T15:00:00-03:00"), a: "pendiente", porque: "Se pidió la suscripción.", quien: "sistema" },
        { en: iso("2027-01-10T15:05:00-03:00"), de: "pendiente", a: "activa", porque: "Entró el primer pago.", quien: "sistema" },
      ],
    });
    const periodo = await crearCobro(clienta, {
      suscripcion: suscripcion.id,
      estado: "aprobado",
      aprobadoEn: iso("2027-02-07T10:00:00-03:00"),
      periodoDesde: iso("2027-02-07T15:00:00-03:00"),
      periodoHasta: dias(-3),
    });
    const extra = await crearCobro(clienta, { concepto: "extra", extra: "cargaDeContenido", monto: 40000 });

    const ficha = await fichaDeSuscripcion(await peticionDe(duenoDeAxs), suscripcion.id, { ahora: deps.reloj.ahora() });
    expect(ficha).not.toBeNull();
    // El estado guardado dice `activa`; el calculado, con el pago tres días atrasado, `enGracia`.
    expect(ficha!.estado).toBe("enGracia");
    expect(ficha!.historial.map((entrada) => entrada.porque)).toEqual(["Entró el primer pago.", "Se pidió la suscripción."]);
    expect(ficha!.debitos).toEqual([
      expect.objectContaining({ intento: 1, estado: "cancelado", vigente: false }),
      expect.objectContaining({ intento: 2, estado: "autorizado", vigente: true, idDelDebito: debito.id }),
    ]);
    expect(ficha!.cobros.map((cobro) => [cobro.id, cobro.concepto, cobro.estado])).toEqual([
      [extra.id, "Carga del contenido", "pendiente"],
      [periodo.id, "Período", "aprobado"],
    ]);

    const textos = textosDe(await ver(FichaDeSuscripcion, duenoDeAxs, { segmentos: ["cobros", String(suscripcion.id)] }));
    expect(textos).toEqual(expect.arrayContaining([clienta.nombre, "Entró el primer pago.", "Carga del contenido", TEXTOS.historial, TEXTOS.debitos]));
  });

  it("la ficha ofrece «Borrar el contenido» solo con clientas.borrar y solo en vencida o con seBorraDesde vencido", async () => {
    const ahora = deps.reloj.ahora();
    const sinBorrar = await personaDeAxs(["cobros.administrar", "cobros.confirmarTransferencias"]);
    // Vencida con el reloj de los datos y también con el de la máquina, que lee la vista.
    const vencida = await unCliente(dias(-400));
    const dadaDeBajaParaBorrar = await unCliente(dias(-30), { estado: "dadaDeBaja", bajaPedidaEn: dias(-40), terminadaEn: dias(-30), seBorraDesde: dias(-1) });
    const dadaDeBajaQueEspera = await unCliente(dias(-30), { estado: "dadaDeBaja", bajaPedidaEn: dias(-40), terminadaEn: dias(-30), seBorraDesde: dias(30) });
    const pausada = await unCliente(dias(-10));
    const borrar = async (usuario: UsuarioDeTest, s: Suscripcion) => (await fichaDeSuscripcion(await peticionDe(usuario), s.id, { ahora }))?.acciones.borrarContenido;

    expect(await borrar(duenoDeAxs, vencida.suscripcion)).toBe(true);
    expect(await borrar(duenoDeAxs, dadaDeBajaParaBorrar.suscripcion)).toBe(true);
    expect(await borrar(duenoDeAxs, dadaDeBajaQueEspera.suscripcion)).toBe(false);
    expect(await borrar(duenoDeAxs, pausada.suscripcion)).toBe(false);
    expect(await borrar(sinBorrar, vencida.suscripcion)).toBe(false);
    expect(await borrar(sinBorrar, dadaDeBajaParaBorrar.suscripcion)).toBe(false);

    // La vista dibuja el botón con la misma regla.
    expect(rutasDeLasAcciones(await ver(FichaDeSuscripcion, duenoDeAxs, { segmentos: ["cobros", String(vencida.suscripcion.id)] }))).toContain(
      "/api/cobros/panel/axs/borrar-contenido",
    );
    expect(rutasDeLasAcciones(await ver(FichaDeSuscripcion, sinBorrar, { segmentos: ["cobros", String(vencida.suscripcion.id)] }))).not.toContain(
      "/api/cobros/panel/axs/borrar-contenido",
    );
  });

  it("«Diseño empezado» marca la fecha en una suscripción a medida y la ficha la muestra", async () => {
    const { suscripcion } = await unCliente(null, { plan: "aMedida", estado: "pendiente" });
    const administra = await personaDeAxs(["cobros.administrar"]);
    const ahora = deps.reloj.ahora();
    expect((await fichaDeSuscripcion(await peticionDe(administra), suscripcion.id, { ahora }))?.acciones.disenoEmpezado).toBe(true);
    const soloVe = await personaDeAxs(["cobros.ver"]);

    const sinPermiso = await pedir("POST", "/api/cobros/panel/axs/diseno-empezado", { como: soloVe, json: { suscripcionId: suscripcion.id }, cabeceras: cabeceras() });
    expect(sinPermiso.status).toBe(403);
    const respuesta = await pedir("POST", "/api/cobros/panel/axs/diseno-empezado", { como: administra, json: { suscripcionId: suscripcion.id }, cabeceras: cabeceras() });
    expect(respuesta.status).toBe(200);

    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada.disenoEmpezadoEn).not.toBeNull();
    const ficha = await fichaDeSuscripcion(await peticionDe(administra), suscripcion.id, { ahora });
    expect(ficha?.disenoEmpezadoEn).toBe(guardada.disenoEmpezadoEn);
    expect(ficha?.acciones.disenoEmpezado).toBe(false);
  });
});

describe("las acciones de la ficha", () => {
  it("crear una suscripción desde la ficha devuelve el link", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    const respuesta = await pedir("POST", "/api/cobros/panel/axs/suscripcion", {
      como: duenoDeAxs,
      json: { clientaId: clienta.id, plan: "generico", periodicidad: "mensual", medio: "automatico", correoDelPagador: "  Lucia@Ejemplo.Invalid ", monto: 1 },
      cabeceras: cabeceras(),
    });

    expect(respuesta.status).toBe(200);
    const cuerpo = (await respuesta.json()) as { ok: boolean; urlDePago: string; suscripcionId: number; monto: number };
    expect(cuerpo.ok).toBe(true);
    expect(cuerpo.urlDePago).toMatch(/^https:\/\//);
    const guardada = await suscripcionGuardada(cuerpo.suscripcionId);
    // El monto sale de la lista vigente, no del pedido; el correo queda recortado y en minúsculas; la vuelta es la del panel.
    expect(guardada.monto).toBe(cuerpo.monto);
    expect(guardada.monto).not.toBe(1);
    expect(guardada).toMatchObject({ estado: "pendiente", plan: "generico", correoDelPagador: "lucia@ejemplo.invalid", urlDeRetorno: urlDeRetornoDelPanel(payload) });
    // El link queda en la ficha, para mandárselo al cliente después.
    expect((await fichaDeSuscripcion(await peticionDe(duenoDeAxs), cuerpo.suscripcionId))?.linkDePago).toBe(cuerpo.urlDePago);
  });

  it("el plan a medida queda pendiente, sin pedir nada a Mercado Pago, con el correo de quien paga y la dirección de vuelta", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    const respuesta = await pedir("POST", "/api/cobros/panel/axs/suscripcion", {
      como: duenoDeAxs,
      json: { clientaId: clienta.id, plan: "aMedida", periodicidad: "mensual", medio: "automatico", correoDelPagador: "Rocio@Ejemplo.Invalid" },
      cabeceras: cabeceras(),
    });

    expect(respuesta.status).toBe(200);
    const cuerpo = (await respuesta.json()) as { suscripcionId: number; urlDePago?: string };
    expect(cuerpo.urlDePago).toBeUndefined();
    const guardada = await suscripcionGuardada(cuerpo.suscripcionId);
    expect(guardada).toMatchObject({ plan: "aMedida", estado: "pendiente", correoDelPagador: "rocio@ejemplo.invalid", urlDeRetorno: RETORNO, inicioDelServicio: null });
    expect(guardada.debitos ?? []).toEqual([]);
    expect(guardada.historial?.at(-1)?.porque).toMatch(/plan a medida/);
  });

  it("la dirección de vuelta es la del panel cuando está permitida", () => {
    const delPanel = new URL("/admin/suscripcion", payload.config.serverURL).href;
    expect(urlDeRetornoDelPanel(payload, { URLS_DE_RETORNO_PERMITIDAS: RETORNO })).toBe(RETORNO);
    expect(urlDeRetornoDelPanel({ config: { ...payload.config, serverURL: "https://cms.ejemplo.invalid" } }, { URLS_DE_RETORNO_PERMITIDAS: "https://cms.ejemplo.invalid/admin" })).toBe(
      "https://cms.ejemplo.invalid/admin/suscripcion",
    );
    expect(delPanel).toMatch(/\/admin\/suscripcion$/);
  });

  it("pasar a cortesía pide motivo y queda en el historial", async () => {
    const referencia = nuevaReferencia();
    const debito = await debitoAutorizado(referencia);
    const { clienta, suscripcion } = await unCliente(dias(20), {
      referencia,
      debitos: [{ idDelDebito: debito.id, intento: 1, estado: "autorizado", vigente: true, urlDePago: debito.urlDePago }],
    });
    const req = await peticionDe(duenoDeAxs);

    await expect(pasarACortesia(req, clienta.id, "  no ", deps)).rejects.toThrow("Una cortesía lleva su motivo, de 5 a 200 caracteres.");
    expect((await suscripcionGuardada(suscripcion.id)).medio).toBe("automatico");

    await pasarACortesia(req, clienta.id, "Sitio de muestra para la feria de Formosa", deps);

    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada).toMatchObject({ medio: "cortesia", motivoDeCortesia: "Sitio de muestra para la feria de Formosa", estado: "activa", monto: 0 });
    expect(guardada.historial?.at(-1)).toMatchObject({ a: "activa", porque: "Pasó a cortesía: Sitio de muestra para la feria de Formosa", quien: `usuario ${duenoDeAxs.id}` });
    // El débito deja de cobrar: pasó a `cancelando` y se pidió su cancelación en Mercado Pago, después de confirmar.
    expect(guardada.debitos?.[0]).toMatchObject({ idDelDebito: debito.id, vigente: false });
    expect(["cancelando", "cancelado"]).toContain(guardada.debitos?.[0]?.estado);
    expect(deps.proveedor.llamadas.some((llamada) => llamada.metodo === "cancelarSuscripcion" && llamada.argumentos[0] === debito.id)).toBe(true);
    // Pasarla otra vez se niega: ya es una cortesía.
    await expect(pasarACortesia(req, clienta.id, "Otra vez la misma muestra", deps)).rejects.toThrow("Este cliente ya tiene una cortesía.");
  });

  it("pasar a cortesía a un cliente sin suscripción le da una, y por HTTP sin motivo responde 400", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });

    const sinMotivo = await pedir("POST", "/api/cobros/panel/axs/cortesia", { como: duenoDeAxs, json: { clientaId: clienta.id, motivo: "" }, cabeceras: cabeceras() });
    expect(sinMotivo.status).toBe(400);
    expect(((await sinMotivo.json()) as { error: string }).error).toBe("Una cortesía lleva su motivo, de 5 a 200 caracteres.");

    const respuesta = await pedir("POST", "/api/cobros/panel/axs/cortesia", { como: duenoDeAxs, json: { clientaId: clienta.id, motivo: "Demo para la cámara de comercio" }, cabeceras: cabeceras() });
    expect(respuesta.status).toBe(200);
    const { suscripcionId } = (await respuesta.json()) as { suscripcionId: number };
    expect(await suscripcionGuardada(suscripcionId)).toMatchObject({ medio: "cortesia", estado: "activa", motivoDeCortesia: "Demo para la cámara de comercio" });
  });

  it("pasar a cortesía se niega con una transferencia informada que espera", async () => {
    await cargarDatosDeTransferencia();
    const clienta = await crearClienta({ sinSuscripcion: true });
    const titular = await crearDuena(clienta);
    const suscripcion = await crearSuscripcion(clienta, { medio: "transferencia", pagadoHasta: dias(-2) });
    const cobro = await crearCobro(clienta, { suscripcion: suscripcion.id, medio: "transferencia" });
    await informarTransferencia(await peticionDe(titular), cobro.id, "Ya está hecha", deps);

    await expect(pasarACortesia(await peticionDe(duenoDeAxs), clienta.id, "Cliente de muestra", deps)).rejects.toThrow(
      "Hay una transferencia informada sin confirmar: confirmala o rechazala antes.",
    );
    expect((await suscripcionGuardada(suscripcion.id)).medio).toBe("transferencia");
  });

  it("confirmar una transferencia desde la ficha exige confirmarTransferencias", async () => {
    await cargarDatosDeTransferencia();
    const clienta = await crearClienta({ sinSuscripcion: true });
    const titular = await crearDuena(clienta);
    const suscripcion = await crearSuscripcion(clienta, { medio: "transferencia", pagadoHasta: dias(-2) });
    const cobro = await crearCobro(clienta, { suscripcion: suscripcion.id, medio: "transferencia", periodoDesde: dias(-2) });
    await informarTransferencia(await peticionDe(titular), cobro.id, "Banco Formosa", deps);
    const administra = await personaDeAxs(["cobros.administrar"]);
    const confirma = await personaDeAxs(["cobros.confirmarTransferencias"]);
    const ahora = deps.reloj.ahora();

    expect((await fichaDeSuscripcion(await peticionDe(administra), suscripcion.id, { ahora }))?.cobros.find((uno) => uno.id === cobro.id)?.confirmar).toBe(false);
    expect((await fichaDeSuscripcion(await peticionDe(confirma), suscripcion.id, { ahora }))?.cobros.find((uno) => uno.id === cobro.id)?.confirmar).toBe(true);

    const sinPermiso = await pedir("POST", "/api/cobros/panel/transferencias/confirmar", { como: administra, json: { cobroId: cobro.id }, cabeceras: cabeceras() });
    expect(sinPermiso.status).toBe(403);
    const respuesta = await pedir("POST", "/api/cobros/panel/transferencias/confirmar", { como: confirma, json: { cobroId: cobro.id }, cabeceras: cabeceras() });
    expect(respuesta.status).toBe(200);
    expect((await payload.findByID({ collection: "cobros", id: cobro.id, depth: 0, overrideAccess: true })).estado).toBe("aprobado");
  });

  it("anotar la factura no cambia el estado del cobro", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const cobro = await crearCobro(clienta, { estado: "aprobado", aprobadoEn: dias(-1), historial: [{ en: dias(-1), a: "aprobado", fuente: "aviso", quien: "sistema" }] });
    const soloVe = await personaDeAxs(["cobros.ver"]);

    await expect(anotarFactura(await peticionDe(soloVe), cobro.id, "Factura C 0001-00000123")).rejects.toThrow(PermisoDenegado);
    await expect(anotarFactura(await peticionDe(duenoDeAxs), cobro.id, "   ")).rejects.toThrow("Escribí los datos de la factura, en hasta 300 caracteres.");
    const respuesta = await pedir("POST", "/api/cobros/panel/axs/factura", { como: duenoDeAxs, json: { cobroId: cobro.id, texto: " Factura C 0001-00000123 " }, cabeceras: cabeceras() });
    expect(respuesta.status).toBe(200);

    const guardado = await payload.findByID({ collection: "cobros", id: cobro.id, depth: 0, overrideAccess: true });
    expect(guardado.factura).toBe("Factura C 0001-00000123");
    expect(guardado.estado).toBe("aprobado");
    expect(guardado.aprobadoEn).toBe(cobro.aprobadoEn);
    expect(guardado.historial).toHaveLength(1);
    expect(guardado.monto).toBe(cobro.monto);
  });

  it("cobrar el diseño o un extra no toma un monto salvo el acordado de un extra «desde», en pesos enteros", async () => {
    const { clienta } = await unCliente(dias(20));

    const diseno = await pedir("POST", "/api/cobros/panel/axs/cobro", { como: duenoDeAxs, json: { clientaId: clienta.id, cobro: "diseno", medio: "mercadoPago", monto: 1 }, cabeceras: cabeceras() });
    expect(diseno.status).toBe(400);
    expect(((await diseno.json()) as { error: string }).error).toBe("El monto de este cobro sale de la lista de precios.");

    const conCentavos = await pedir("POST", "/api/cobros/panel/axs/cobro", { como: duenoDeAxs, json: { clientaId: clienta.id, cobro: "seccionNueva", medio: "mercadoPago", monto: 1000.5 }, cabeceras: cabeceras() });
    expect(conCentavos.status).toBe(400);
    const demasiado = await pedir("POST", "/api/cobros/panel/axs/cobro", { como: duenoDeAxs, json: { clientaId: clienta.id, cobro: "seccionNueva", medio: "mercadoPago", monto: 100_000_001 }, cabeceras: cabeceras() });
    expect(demasiado.status).toBe(400);

    const sinMonto = await pedir("POST", "/api/cobros/panel/axs/cobro", { como: duenoDeAxs, json: { clientaId: clienta.id, cobro: "diseno", medio: "mercadoPago" }, cabeceras: cabeceras() });
    expect(sinMonto.status).toBe(200);
    const { cobroId, urlDePago } = (await sinMonto.json()) as { cobroId: number; urlDePago: string };
    expect(urlDePago).toMatch(/^https:\/\//);
    expect((await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true })).concepto).toBe("diseno");
    const ficha = await fichaDeSuscripcion(await peticionDe(duenoDeAxs), (await unaVivaDe(clienta)).id);
    expect(ficha?.cobros.find((cobro) => cobro.id === cobroId)?.urlDePago).toBe(urlDePago);
  });

  it("el cambio de plan queda pedido para el período siguiente y no cambia nada en el momento", async () => {
    const { suscripcion } = await unCliente(dias(20), { medio: "transferencia" });

    const respuesta = await pedir("POST", "/api/cobros/panel/axs/plan", { como: duenoDeAxs, json: { suscripcionId: suscripcion.id, plan: "aMedida", periodicidad: "anual" }, cabeceras: cabeceras() });
    expect(respuesta.status).toBe(200);

    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada).toMatchObject({ plan: "generico", periodicidad: "mensual", monto: 29900, montoSinCupon: 29900 });
    expect(guardada.cambioPendiente).toMatchObject({ plan: "aMedida", periodicidad: "anual", pedidoPor: duenoDeAxs.id });
    expect(guardada.cambioPendiente?.pedidoEn).toBeTruthy();
    expect(guardada.historial?.at(-1)?.porque).toBe("Se pidió pasar al plan a medida, anual, desde el período siguiente.");

    const cancelar = await pedir("POST", "/api/cobros/panel/axs/plan/cancelar", { como: duenoDeAxs, json: { suscripcionId: suscripcion.id }, cabeceras: cabeceras() });
    expect(cancelar.status).toBe(200);
    expect((await suscripcionGuardada(suscripcion.id)).cambioPendiente).toMatchObject({ plan: null, periodicidad: null });
  });

  it("con débito automático un cambio de periodicidad se niega (sección 8.5); un cambio de plan sí se pide", async () => {
    const { suscripcion } = await unCliente(dias(20));
    const req = await peticionDe(duenoDeAxs);

    await expect(programarCambioDePlan(req, suscripcion.id, { plan: "generico", periodicidad: "anual" }, deps)).rejects.toThrow(MENSAJE_DE_LA_PERIODICIDAD_DEL_DEBITO);
    expect((await suscripcionGuardada(suscripcion.id)).cambioPendiente?.periodicidad ?? null).toBeNull();

    await programarCambioDePlan(req, suscripcion.id, { plan: "aMedida", periodicidad: "mensual" }, deps);
    expect((await suscripcionGuardada(suscripcion.id)).cambioPendiente).toMatchObject({ plan: "aMedida", periodicidad: "mensual" });
  });
});

describe("«Para revisar»", () => {
  it("resolver una revisión guarda quién y cuándo", async () => {
    const { clienta, suscripcion } = await unCliente(dias(20));
    await conCandado(payload, suscripcion.referencia, (r) => abrirRevision(r, "debitoCanceladoPorMercadoPago", { clienta: clienta.id, suscripcion: suscripcion.id }));
    const { docs } = await payload.find({ collection: "revisiones-de-cobros", where: { suscripcion: { equals: suscripcion.id } }, depth: 0, overrideAccess: true });
    const revision = docs[0]!;

    const respuesta = await pedir("POST", "/api/cobros/panel/axs/revision", { como: duenoDeAxs, json: { revisionId: revision.id, nota: "Le escribí para que cambie la tarjeta." }, cabeceras: cabeceras() });
    expect(respuesta.status).toBe(200);

    const resuelta = await payload.findByID({ collection: "revisiones-de-cobros", id: revision.id, depth: 0, overrideAccess: true });
    expect(resuelta.resueltaPor).toBe(duenoDeAxs.id);
    expect(resuelta.resueltaEn).toBeTruthy();
    expect(resuelta.nota).toBe("Le escribí para que cambie la tarjeta.");
    // Ya resuelta, no sale en «Para revisar» ni se resuelve otra vez.
    expect((await listaAbierta()).map((una) => una.id)).not.toContain(revision.id);
    await expect(resolverRevision(await peticionDe(duenoDeAxs), revision.id, "Otra nota", deps)).rejects.toThrow("Esta revisión ya está resuelta.");
  });

  it("una revisión de una periodicidad pedida muestra su detalle, y resolverla cancela la periodicidad pedida", async () => {
    const { clienta, suscripcion } = await unCliente(dias(20), { cambioPendiente: { plan: null, periodicidad: "anual", pedidoEn: dias(-5) } });
    const detalle = "Se pidió pasar a la periodicidad anual, pero el débito automático cobra con la suya: hace falta un débito nuevo. El cambio sigue pedido.";
    await conCandado(payload, suscripcion.referencia, (r) => abrirRevision(r, "montoDistinto", { clienta: clienta.id, suscripcion: suscripcion.id, detalle }));
    const abierta = (await listaAbierta()).find((una) => una.suscripcionId === suscripcion.id)!;
    expect(abierta).toMatchObject({ tipo: "montoDistinto", detalle, cancelaLaPeriodicidad: true, accion: "resolver" });
    expect(textosDe(await ver(ParaRevisar, duenoDeAxs))).toEqual(expect.arrayContaining([detalle, TEXTOS.revisar.cancelaLaPeriodicidad]));

    await resolverRevision(await peticionDe(duenoDeAxs), abierta.id, "El cliente sigue mensual.", deps);

    const guardada = await suscripcionGuardada(suscripcion.id);
    expect(guardada.cambioPendiente?.periodicidad ?? null).toBeNull();
    expect(guardada.periodicidad).toBe("mensual");
    expect(guardada.historial?.at(-1)?.porque).toBe("Se canceló el cambio de plan pedido.");
  });

  it("un reembolso pedido se marca hecho con confirmarTransferencias y sin llamar a Mercado Pago", async () => {
    const { clienta, suscripcion } = await unCliente(dias(20));
    const cobro = await crearCobro(clienta, { suscripcion: suscripcion.id, estado: "aprobado", aprobadoEn: dias(-2) });
    await conCandado(payload, suscripcion.referencia, (r) => abrirRevision(r, "reembolsoPedido", { clienta: clienta.id, cobro: cobro.id, suscripcion: suscripcion.id }));
    const { docs } = await payload.find({ collection: "revisiones-de-cobros", where: { cobro: { equals: cobro.id } }, depth: 0, overrideAccess: true });
    const revision = docs[0]!;
    const administra = await personaDeAxs(["cobros.administrar"]);
    const confirma = await personaDeAxs(["cobros.confirmarTransferencias"]);

    // Resolverla como cualquier otra se niega: tiene su propio botón, y por la API pide el permiso de marcar un reembolso.
    await expect(resolverRevision(await peticionDe(duenoDeAxs), revision.id, "Listo", deps)).rejects.toThrow(MENSAJE_DEL_REEMBOLSO_POR_SU_BOTON);
    const porRest = await pedir("PATCH", `/api/revisiones-de-cobros/${revision.id}`, { como: administra, json: { resueltaEn: dias(0), nota: "Listo" } });
    expect(porRest.status).toBe(403);
    const sinPermiso = await pedir("POST", "/api/cobros/panel/axs/reembolso", { como: administra, json: { revisionId: revision.id, nota: "Devuelto" }, cabeceras: cabeceras() });
    expect(sinPermiso.status).toBe(403);
    expect((await listaAbierta()).find((una) => una.id === revision.id)?.accion).toBe("reembolso");

    const llamadasAntes = deps.proveedor.llamadas.length;
    await marcarReembolso(await peticionDe(confirma), revision.id, "Devuelto desde Mercado Pago el 10/3.", deps);

    expect(deps.proveedor.llamadas.length).toBe(llamadasAntes);
    const resuelta = await payload.findByID({ collection: "revisiones-de-cobros", id: revision.id, depth: 0, overrideAccess: true });
    expect(resuelta).toMatchObject({ resueltaPor: confirma.id, nota: "Devuelto desde Mercado Pago el 10/3." });
    // El estado del cobro lo cambia el aviso del reembolso cuando llega, no esto.
    expect((await payload.findByID({ collection: "cobros", id: cobro.id, depth: 0, overrideAccess: true })).estado).toBe("aprobado");
    await expect(marcarReembolso(await peticionDe(confirma), revision.id, "Otra vez", deps)).rejects.toThrow("Esta revisión ya está resuelta.");
    await expect(marcarReembolso(await peticionDeSistema(), revision.id, "Por el sistema", deps)).rejects.toThrow(PermisoDenegado);
  });

  it("un reembolso no se marca sobre una revisión de otro tipo", async () => {
    const { clienta, suscripcion } = await unCliente(dias(20));
    await conCandado(payload, suscripcion.referencia, (r) => abrirRevision(r, "cobroDuplicado", { clienta: clienta.id, suscripcion: suscripcion.id }));
    const revision = (await listaAbierta()).find((una) => una.suscripcionId === suscripcion.id)!;

    await expect(marcarReembolso(await peticionDe(duenoDeAxs), revision.id, "Devuelto", deps)).rejects.toThrow(
      "Solo una revisión de un reembolso pedido se marca como reembolso hecho.",
    );
  });
});

/** La suscripción viva de un cliente. */
async function unaVivaDe(clienta: Clienta): Promise<Suscripcion> {
  const { docs } = await payload.find({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, limit: 1, depth: 0, overrideAccess: true });
  return docs[0]!;
}

/** Las revisiones abiertas que ve el Dueño de Axs. */
async function listaAbierta() {
  const { revisionesAbiertas } = await import("@/panel/datos/cobros");
  return revisionesAbiertas(await peticionDe(duenoDeAxs));
}

describe("las rutas del panel de Axs", () => {
  it("piden JSON, una sesión y su permiso, y descartan lo que el esquema no nombra", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const soloVe = await personaDeAxs(["cobros.ver"]);
    const cuerpo = { clientaId: clienta.id, motivo: "Demo para la feria" };

    const texto = await pedir("POST", "/api/cobros/panel/axs/cortesia", { como: duenoDeAxs, cabeceras: { ...cabeceras(), "content-type": "text/plain" } });
    expect(texto.status).toBe(415);
    expect((await pedir("POST", "/api/cobros/panel/axs/cortesia", { json: cuerpo, cabeceras: cabeceras() })).status).toBe(401);
    expect((await pedir("POST", "/api/cobros/panel/axs/cortesia", { como: soloVe, json: cuerpo, cabeceras: cabeceras() })).status).toBe(403);
    expect((await pedir("POST", "/api/cobros/panel/axs/revision", { como: duenoDeAxs, json: { revisionId: "uno", nota: "x" }, cabeceras: cabeceras() })).status).toBe(400);
  });

  it("cuentan su límite con el prefijo cobros:axs:", async () => {
    const otras = { "x-forwarded-for": "10.99.99.99" };
    const estados: number[] = [];
    for (let vez = 0; vez < 31; vez += 1) estados.push((await pedir("POST", "/api/cobros/panel/axs/revision", { json: {}, cabeceras: otras })).status);
    expect(estados.slice(0, 30).every((estado) => estado === 401)).toBe(true);
    expect(estados[30]).toBe(429);
    // El límite es del grupo de Axs: otra ruta de Axs desde esa dirección también espera, una de otro grupo no.
    expect((await pedir("POST", "/api/cobros/panel/axs/factura", { json: {}, cabeceras: otras })).status).toBe(429);
    expect((await pedir("POST", "/api/cobros/panel/transferencias/confirmar", { json: {}, cabeceras: otras })).status).toBe(401);
  });
});

describe("Clientas y el inicio de Axs", () => {
  it("la vista Clientas marca «Sin suscripción» y el inicio las cuenta", async () => {
    const antes = (await resumenDeCobros(await peticionDe(duenoDeAxs)))!.sinSuscripcion;
    const sin = await crearClienta({ sinSuscripcion: true, nombre: "Rocío Acosta Flores" });
    const conCortesia = await crearClienta({ nombre: "Ana Ruiz Cerámica" });
    const dadaDeBaja = await unCliente(dias(-40), { estado: "dadaDeBaja", terminadaEn: dias(-40) });

    const lista = await clientasDeLaLista(await peticionDe(duenoDeAxs));
    expect(lista.find((clienta) => clienta.id === sin.id)?.sinSuscripcion).toBe(true);
    expect(lista.find((clienta) => clienta.id === dadaDeBaja.clienta.id)?.sinSuscripcion).toBe(true);
    expect(lista.find((clienta) => clienta.id === conCortesia.id)?.sinSuscripcion).toBe(false);
    expect((await resumenDeCobros(await peticionDe(duenoDeAxs)))!.sinSuscripcion).toBe(antes + 2);

    // Quien no ve los cobros no recibe el dato: «Sin suscripción» es de cobros.
    const soloClientes = await personaDeAxs(["clientas.ver"]);
    expect((await clientasDeLaLista(await peticionDe(soloClientes))).find((clienta) => clienta.id === sin.id)?.sinSuscripcion).toBe(false);
  });

  it("la tarjeta de cobros del inicio cuenta activas, en gracia y pausadas por el estado calculado, y las revisiones abiertas", async () => {
    const ahora = deps.reloj.ahora();
    const antes = (await resumenDeCobros(await peticionDe(duenoDeAxs), { ahora }))!;
    const { clienta, suscripcion } = await unCliente(dias(-10));
    await unCliente(dias(-3));
    await conCandado(payload, suscripcion.referencia, (r) => abrirRevision(r, "contracargo", { clienta: clienta.id, suscripcion: suscripcion.id }));

    expect(await resumenDeCobros(await peticionDe(duenoDeAxs), { ahora })).toMatchObject({
      activas: antes.activas,
      enGracia: antes.enGracia + 1,
      pausadas: antes.pausadas + 1,
      revisionesAbiertas: antes.revisionesAbiertas + 1,
    });
  });
});

describe("la configuración del panel", () => {
  it("las tres vistas están en la configuración, «Para revisar» antes que la ficha, y en el mapa de importaciones", () => {
    const vistas = Object.values(payload.config.admin.components.views as Record<string, { Component?: unknown; path?: unknown }>);
    const componentes = vistas.map((vista) => vista.Component);
    const esperadas = [
      ["/src/panel/vistas/Cobros#Cobros", "/cobros"],
      ["/src/panel/vistas/ParaRevisar#ParaRevisar", "/cobros/revisar"],
      ["/src/panel/vistas/FichaDeSuscripcion#FichaDeSuscripcion", "/cobros/:id"],
    ] as const;
    for (const [componente, ruta] of esperadas) expect(vistas.find((vista) => vista.Component === componente)?.path).toBe(ruta);
    expect(componentes.indexOf(esperadas[1][0])).toBeLessThan(componentes.indexOf(esperadas[2][0]));

    const mapa = readFileSync(path.resolve(import.meta.dirname, "../../../src/app/(payload)/admin/importMap.js"), "utf8");
    for (const [componente] of esperadas) expect(mapa).toContain(`"${componente}"`);
  });
});

describe("ronda 1 de la revisión", () => {
  it("una revisión de una periodicidad pedida no se resuelve por la API: se resuelve desde «Para revisar»", async () => {
    const { clienta, suscripcion } = await unCliente(dias(20), { cambioPendiente: { plan: null, periodicidad: "anual", pedidoEn: dias(-5) } });
    await conCandado(payload, suscripcion.referencia, (r) =>
      abrirRevision(r, "montoDistinto", { clienta: clienta.id, suscripcion: suscripcion.id, detalle: "Se pidió pasar a la periodicidad anual." }),
    );
    const revision = (await listaAbierta()).find((una) => una.suscripcionId === suscripcion.id)!;

    const porRest = await pedir("PATCH", `/api/revisiones-de-cobros/${revision.id}`, { como: duenoDeAxs, json: { resueltaEn: dias(0), nota: "Listo" } });
    expect(porRest.status).toBe(400);
    expect(JSON.stringify(await porRest.json())).toContain("Esta revisión se resuelve desde «Para revisar»");
    const sigue = await payload.findByID({ collection: "revisiones-de-cobros", id: revision.id, depth: 0, overrideAccess: true });
    expect(sigue.resueltaEn ?? null).toBeNull();
    expect((await suscripcionGuardada(suscripcion.id)).cambioPendiente?.periodicidad).toBe("anual");

    // Por el panel sí: cancela la periodicidad pedida en la misma transacción.
    const respuesta = await pedir("POST", "/api/cobros/panel/axs/revision", { como: duenoDeAxs, json: { revisionId: revision.id, nota: "Sigue mensual." }, cabeceras: cabeceras() });
    expect(respuesta.status).toBe(200);
    expect((await suscripcionGuardada(suscripcion.id)).cambioPendiente?.periodicidad ?? null).toBeNull();
  });

  it("una revisión montoDistinto sin periodicidad pedida se sigue resolviendo por la API", async () => {
    const { clienta, suscripcion } = await unCliente(dias(20));
    await conCandado(payload, suscripcion.referencia, (r) => abrirRevision(r, "montoDistinto", { clienta: clienta.id, suscripcion: suscripcion.id, detalle: "Otro monto." }));
    const revision = (await listaAbierta()).find((una) => una.suscripcionId === suscripcion.id)!;

    const porRest = await pedir("PATCH", `/api/revisiones-de-cobros/${revision.id}`, { como: duenoDeAxs, json: { resueltaEn: dias(0), nota: "Visto" } });
    expect(porRest.status).toBe(200);
  });

  it("pasar a cortesía anula el diseño y los extras pendientes del cliente, y su panel no ofrece nada que pagar", async () => {
    const { clienta, suscripcion } = await unCliente(dias(20));
    const titular = await crearDuena(clienta);
    const req = await peticionDe(duenoDeAxs);
    const diseno = await crearCobroUnico(req, { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, deps);
    const extra = await crearCobroUnico(req, { clientaId: clienta.id, concepto: "extra", extra: "dominio", medio: "mercadoPago" }, deps);
    const vigente = deps.reloj.ahora();
    expect((await datosDeLaSuscripcion(await peticionDe(titular), clienta.id, { ahora: vigente })).cobros.filter((cobro) => cobro.pagar)).toHaveLength(2);

    await pasarACortesia(req, clienta.id, "Sitio de muestra para la feria", deps);

    for (const { cobroId } of [diseno, extra]) {
      const cobro = await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true });
      expect(cobro.estado).toBe("anulado");
      expect(cobro.historial?.at(-1)).toMatchObject({ de: "pendiente", a: "anulado", quien: `usuario ${duenoDeAxs.id}` });
    }
    const delPanel = await datosDeLaSuscripcion(await peticionDe(titular), clienta.id, { ahora: vigente });
    expect(delPanel.cobros.some((cobro) => cobro.pagar || cobro.yaTransferi)).toBe(false);
    // La ficha de una cortesía no ofrece cobrar el diseño ni un extra.
    expect((await fichaDeSuscripcion(req, suscripcion.id, { ahora: vigente }))?.acciones.cobroUnico).toBe(false);
  });

  it("un pago que llega tarde por el link de un diseño anulado no cambia nada y abre un reembolso pedido", async () => {
    const { clienta } = await unCliente(dias(20));
    const req = await peticionDe(duenoDeAxs);
    const { cobroId } = await crearCobroUnico(req, { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, deps);
    await pasarACortesia(req, clienta.id, "Sitio de muestra para la feria", deps);
    const anulado = await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true });

    const pago = deps.proveedor.simularPago(anulado.referencia, "aprobado", { monto: pesos(anulado.monto) });
    await aplicarPagoDelProveedor(payload, { pago }, "aviso", deps);
    await aplicarPagoDelProveedor(payload, { pago }, "conciliacion", deps);

    const despues = await payload.findByID({ collection: "cobros", id: cobroId, depth: 0, overrideAccess: true });
    expect(despues).toMatchObject({ estado: "anulado", aprobadoEn: null });
    expect(despues.historial).toEqual(anulado.historial);
    const { docs } = await payload.find({ collection: "revisiones-de-cobros", where: { cobro: { equals: cobroId } }, depth: 0, overrideAccess: true });
    expect(docs.map((revision) => revision.tipo)).toEqual(["reembolsoPedido"]);
    expect(docs[0]?.detalle).toContain(pago.id);
  });

  it("pasar a cortesía se niega con una mitad del diseño informada que espera", async () => {
    await cargarDatosDeTransferencia();
    const { clienta } = await unCliente(dias(20));
    const titular = await crearDuena(clienta);
    const req = await peticionDe(duenoDeAxs);
    const { primeraMitad } = await cobrarElDisenoPorTransferencia(req, clienta.id, deps);
    await informarTransferencia(await peticionDe(titular), primeraMitad.cobroId, "Banco de Formosa", deps);

    await expect(pasarACortesia(req, clienta.id, "Cliente de muestra", deps)).rejects.toThrow("Hay una transferencia informada sin confirmar: confirmala o rechazala antes.");
    expect((await payload.findByID({ collection: "cobros", id: primeraMitad.cobroId, depth: 0, overrideAccess: true })).estado).toBe("pendiente");
  });

  it("dar una cortesía a un cliente sin suscripción también anula su diseño pendiente", async () => {
    await cargarDatosDeTransferencia();
    const clienta = await crearClienta({ sinSuscripcion: true });
    const req = await peticionDe(duenoDeAxs);
    // Sin suscripción viva el servicio ya no cobra el diseño (ola final): las mitades pendientes quedaron de antes.
    const mitades = [];
    for (const monto of [150000, 150000]) mitades.push(await crearCobro(clienta, { concepto: "mitadDelDiseno", monto, medio: "transferencia" }));

    await pasarACortesia(req, clienta.id, "Demo para la cámara de comercio", deps);

    for (const { id } of mitades) {
      expect((await payload.findByID({ collection: "cobros", id, depth: 0, overrideAccess: true })).estado).toBe("anulado");
    }
  });

  it("varios pedidos a la vez del link del diseño de un cliente dejan un solo cobro y el mismo link", async () => {
    const { clienta } = await unCliente(dias(20));
    // Seis a la vez, con las peticiones armadas antes: todos llegan juntos a buscar el diseño pendiente.
    const peticiones = await Promise.all(Array.from({ length: 6 }, () => peticionDe(duenoDeAxs)));
    const creados = await Promise.all(peticiones.map((req) => crearCobroUnico(req, { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, deps)));
    const [a] = creados as [(typeof creados)[number]];
    expect(new Set(creados.map((creado) => creado.cobroId))).toEqual(new Set([a.cobroId]));
    expect(new Set(creados.map((creado) => creado.urlDePago))).toEqual(new Set([a.urlDePago]));
    const { totalDocs } = await payload.count({ collection: "cobros", where: { and: [{ clienta: { equals: clienta.id } }, { concepto: { equals: "diseno" } }] }, overrideAccess: true });
    expect(totalDocs).toBe(1);
    // Pedirlo otra vez después (un reintento, otra pestaña) devuelve el mismo mientras siga pendiente.
    const otra = await crearCobroUnico(await peticionDe(duenoDeAxs), { clientaId: clienta.id, concepto: "diseno", medio: "mercadoPago" }, deps);
    expect(otra.cobroId).toBe(a.cobroId);
  });
});
