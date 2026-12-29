import { ErrorCms, type AltaCreada, type DesafioDelAlta, type OpcionesDelAlta } from "@axs/cms-client";
import { OPCIONES_DE_COLOR } from "@axs/cms-client/claves";
import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { vi } from "vitest";
import type { DependenciasDelAlta } from "@/lib/alta/dependencias";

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
  condiciones: { version: "v1" },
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
