import {
  ErrorCms,
  type AltaCreada,
  type Cotizacion,
  type DesafioDelAlta,
  type OpcionesDelAlta,
  type PagoIniciado,
  type PaletaCambiada,
  type ResumenDelAlta,
  type RespuestaDeCotizacion,
  type TransferenciaInformada,
} from "@axs/cms-client";
import { OPCIONES_DE_COLOR } from "@axs/cms-client/claves";
import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { vi } from "vitest";
import type { DependenciasDelAlta, DependenciasDelPago } from "@/lib/alta/dependencias";

/** Lo que comparten los tests de los formularios del alta: el CMS y el worker son dobles, el DOM es happy-dom. */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

export const CLAVE = "A".repeat(43);
export const REFERENCIA = "abcdefghijklmnopqrstuvwx";

export const OPCIONES: OpcionesDelAlta = {
  altaSolaAbierta: true,
  rubros: [
    { clave: "marcaPersonal", etiqueta: "Marca personal" },
    { clave: "perfumes", etiqueta: "Perfumería" },
  ],
  colores: OPCIONES_DE_COLOR.map(({ clave, etiqueta, muestra }) => ({ clave, etiqueta, muestra })),
  transferenciaDisponible: true,
  condiciones: { version: "v1", texto: "Primera condición.\n\nSegunda condición, con\nun salto de línea." },
};

const raices: Array<{ raiz: Root; contenedor: HTMLElement }> = [];

export function limpiar(): void {
  for (const { raiz, contenedor } of raices.splice(0)) {
    act(() => raiz.unmount());
    contenedor.remove();
  }
  document.body.innerHTML = "";
}

export async function montar(elemento: ReactElement): Promise<HTMLElement> {
  const contenedor = document.createElement("div");
  document.body.append(contenedor);
  const raiz = createRoot(contenedor);
  raices.push({ raiz, contenedor });
  await act(async () => raiz.render(elemento));
  return contenedor;
}

/** Deja que lo asíncrono pendiente (promesas resueltas, efectos) corra. */
export async function esperar(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

export async function escribir(campo: HTMLInputElement | HTMLTextAreaElement, texto: string): Promise<void> {
  const prototipo = campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const asignar = Object.getOwnPropertyDescriptor(prototipo, "value")!.set!;
  await act(async () => {
    asignar.call(campo, texto);
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

export async function tocar(elemento: HTMLElement): Promise<void> {
  await act(async () => elemento.click());
}

/** Una promesa que se resuelve o rechaza desde afuera: la solución del desafío que el test decide cuándo llega. */
export function promesaAbierta<T>(): { promesa: Promise<T>; resolver: (valor: T) => void; rechazar: (motivo: unknown) => void } {
  let resolver!: (valor: T) => void;
  let rechazar!: (motivo: unknown) => void;
  const promesa = new Promise<T>((alResolver, alRechazar) => {
    resolver = alResolver;
    rechazar = alRechazar;
  });
  return { promesa, resolver, rechazar };
}

export interface Dobles {
  dependencias: DependenciasDelAlta;
  pedirDesafio: ReturnType<typeof vi.fn<DependenciasDelAlta["pedirDesafio"]>>;
  resolver: ReturnType<typeof vi.fn<DependenciasDelAlta["resolver"]>>;
  crearAlta: ReturnType<typeof vi.fn<DependenciasDelAlta["crearAlta"]>>;
  mandarConsulta: ReturnType<typeof vi.fn<DependenciasDelAlta["mandarConsulta"]>>;
  navegar: ReturnType<typeof vi.fn<DependenciasDelAlta["navegar"]>>;
  /** Resuelve la prueba que el worker (doble) está buscando. */
  terminarLaPrueba: (solucion?: string) => void;
}

/** Los dobles de las dependencias: el desafío llega al instante y el worker no termina hasta que el test lo decide. Sin espera mínima por omisión. */
export function dobles(sobreescribir: Partial<DependenciasDelAlta> = {}): Dobles {
  const pendientes: Array<(solucion: string) => void> = [];
  const pedirDesafio = vi.fn<DependenciasDelAlta["pedirDesafio"]>(async (): Promise<DesafioDelAlta> => ({ desafio: "desafio.firmado", dificultad: 16 }));
  const resolver = vi.fn<DependenciasDelAlta["resolver"]>(
    () =>
      new Promise<string>((resolverLaPrueba) => {
        pendientes.push(resolverLaPrueba);
      }),
  );
  const crearAlta = vi.fn<DependenciasDelAlta["crearAlta"]>(async (): Promise<AltaCreada> => ({ clave: CLAVE, referencia: REFERENCIA }));
  const mandarConsulta = vi.fn<DependenciasDelAlta["mandarConsulta"]>(async () => ({ ok: true as const }));
  const navegar = vi.fn<DependenciasDelAlta["navegar"]>();
  return {
    dependencias: { pedirDesafio, resolver, crearAlta, mandarConsulta, navegar, esperaMinimaMs: 0, ...sobreescribir },
    pedirDesafio,
    resolver,
    crearAlta,
    mandarConsulta,
    navegar,
    terminarLaPrueba: (solucion = "12345") => {
      for (const resolverLaPrueba of pendientes.splice(0)) resolverLaPrueba(solucion);
    },
  };
}

export { ErrorCms };

/** Lo que el CMS contesta en `GET /api/altas/actual`: la vista previa de una persona que armó su sitio con perfumes. */
export function resumenDelAlta(cambios: Partial<ResumenDelAlta> = {}): ResumenDelAlta {
  return {
    referencia: REFERENCIA,
    estado: "vistaPrevia",
    origen: "sola",
    rubro: "perfumes",
    nombre: "Lucía Benítez",
    marca: "Aromas del Pilcomayo",
    paleta: "azahar",
    direccionDelSitio: "https://aromas-del-pilcomayo.axs.example",
    direccionDeLaVista: "http://aromas-del-pilcomayo.localhost:3102/vista-previa/alta?token=token.uno",
    venceEl: "2027-01-11T12:00:00.000Z",
    correo: null,
    motivoDelRechazo: null,
    reabrible: false,
    ...cambios,
  };
}

/** Una cotización: el total del primer período y el de los siguientes. */
export function cotizacion(cambios: Partial<Cotizacion> = {}): Cotizacion {
  return { plan: "generico", periodicidad: "mensual", moneda: "ARS", precioDeLista: 18000, descuentoAnual: 20, cupon: null, total: 18000, totalSiguiente: 18000, ...cambios };
}

export const PLAN_GENERICO = { clave: "generico", nombre: "Sitio genérico", descripcion: "Un sitio armado con tu rubro.", pagoInicial: 0, cuotasDelPagoInicial: 1, mensual: 18000, anual: 172800 } as const;

export interface DoblesDelPago {
  dependencias: DependenciasDelPago;
  cotizar: ReturnType<typeof vi.fn<DependenciasDelPago["cotizar"]>>;
  cambiarPaleta: ReturnType<typeof vi.fn<DependenciasDelPago["cambiarPaleta"]>>;
  obtenerResumen: ReturnType<typeof vi.fn<DependenciasDelPago["obtenerResumen"]>>;
  pagar: ReturnType<typeof vi.fn<DependenciasDelPago["pagar"]>>;
  informarTransferencia: ReturnType<typeof vi.fn<DependenciasDelPago["informarTransferencia"]>>;
  navegar: ReturnType<typeof vi.fn<DependenciasDelPago["navegar"]>>;
  pedirDesafio: ReturnType<typeof vi.fn<DependenciasDelPago["pedirDesafio"]>>;
  resolver: ReturnType<typeof vi.fn<DependenciasDelPago["resolver"]>>;
}

/**
 * Los dobles de lo que la pantalla de pago le pide al CMS. `cotizar` contesta el precio de lista, o el de un cupón llamado `BIENVENIDA`
 * (10 por ciento menos); cualquier otro cupón «no vale», con el mensaje del 5.
 */
export const MENSAJE_DE_CUPON_QUE_NO_VALE = "Ese cupón no es válido.";
export function doblesDelPago(sobreescribir: Partial<DependenciasDelPago> = {}): DoblesDelPago {
  // Cada doble es un `vi.fn` que llama a la versión que pasó el test, si la pasó: así el test mira lo mismo que usa la pantalla.
  const cotizar = vi.fn<DependenciasDelPago["cotizar"]>(
    sobreescribir.cotizar ??
      (async (pedido): Promise<RespuestaDeCotizacion> => {
        const total = pedido.periodicidad === "anual" ? 172800 : 18000;
        if (pedido.codigoDeCupon === undefined) return { ok: true, cotizacion: cotizacion({ periodicidad: pedido.periodicidad, precioDeLista: total, total, totalSiguiente: total }) };
        if (pedido.codigoDeCupon !== "BIENVENIDA") return { ok: false, mensaje: MENSAJE_DE_CUPON_QUE_NO_VALE };
        const conCupon = Math.round(total * 0.9);
        return {
          ok: true,
          cotizacion: cotizacion({ periodicidad: pedido.periodicidad, precioDeLista: total, cupon: { codigo: "BIENVENIDA", descuento: total - conCupon, periodos: 1 }, total: conCupon, totalSiguiente: total }),
        };
      }),
  );
  const cambiarPaleta = vi.fn<DependenciasDelPago["cambiarPaleta"]>(sobreescribir.cambiarPaleta ?? (async (_clave, paleta): Promise<PaletaCambiada> => ({ paleta: paleta as PaletaCambiada["paleta"] })));
  const obtenerResumen = vi.fn<DependenciasDelPago["obtenerResumen"]>(
    sobreescribir.obtenerResumen ??
      (async () => resumenDelAlta({ paleta: "iris", direccionDeLaVista: "http://aromas-del-pilcomayo.localhost:3102/vista-previa/alta?token=token.dos" })),
  );
  const pagar = vi.fn<DependenciasDelPago["pagar"]>(
    sobreescribir.pagar ?? (async (): Promise<PagoIniciado> => ({ medio: "automatico", urlDePago: "https://www.mercadopago.com.ar/checkout/v1/redirect?pref_id=1" })),
  );
  const informarTransferencia = vi.fn<DependenciasDelPago["informarTransferencia"]>(sobreescribir.informarTransferencia ?? (async (): Promise<TransferenciaInformada> => ({ ok: true })));
  const navegar = vi.fn<DependenciasDelPago["navegar"]>(sobreescribir.navegar);
  const pedirDesafio = vi.fn<DependenciasDelPago["pedirDesafio"]>(sobreescribir.pedirDesafio ?? (async (): Promise<DesafioDelAlta> => ({ desafio: "desafio.firmado", dificultad: 16 })));
  const resolver = vi.fn<DependenciasDelPago["resolver"]>(sobreescribir.resolver ?? (async () => "12345"));
  return {
    dependencias: { cotizar, cambiarPaleta, obtenerResumen, pagar, informarTransferencia, navegar, pedirDesafio, resolver, esperaMinimaMs: sobreescribir.esperaMinimaMs ?? 0 },
    cotizar,
    cambiarPaleta,
    obtenerResumen,
    pagar,
    informarTransferencia,
    navegar,
    pedirDesafio,
    resolver,
  };
}

/** Simula el ancho de la pantalla: `true` es de escritorio (el pago va al costado), `false` el celular (franja y hoja). */
export function simularPantalla(escritorio: boolean): void {
  const escuchas = new Set<() => void>();
  vi.stubGlobal(
    "matchMedia",
    (consulta: string) => ({
      matches: escritorio,
      media: consulta,
      addEventListener: (_tipo: string, escucha: () => void) => escuchas.add(escucha),
      removeEventListener: (_tipo: string, escucha: () => void) => escuchas.delete(escucha),
    }),
  );
}

/**
 * El marco de la vista previa no carga nada en los tests (es de otro origen y happy-dom no abre páginas): happy-dom lo avisa por la consola
 * original de Node, que no es la de Vitest, con una línea por cada marco. Se descarta ese aviso en la salida de errores y solo ese.
 */
export function silenciarLaCargaDelMarco(): void {
  const escribir = process.stderr.write.bind(process.stderr) as (texto: string | Uint8Array, ...resto: unknown[]) => boolean;
  vi.spyOn(process.stderr, "write").mockImplementation(((texto: string | Uint8Array, ...resto: unknown[]) => {
    if (String(texto).includes("Iframe page loading is disabled")) return true;
    return escribir(texto, ...resto);
  }) as typeof process.stderr.write);
}
