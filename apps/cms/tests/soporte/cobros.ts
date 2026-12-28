import { ProveedorFalso } from "@/cobros/adaptadores/falso";
import type { Correo, MensajeDeCorreo, Reloj } from "@/cobros/puertos";
import { SECRETO_DE_AVISOS_DE_PRUEBA } from "./entorno";

/**
 * Lo que los tests de cobros arman siempre igual: el proveedor falso, un correo que guarda lo que se le manda y un reloj que el test
 * fija (ningún test lee la hora de la máquina ni su zona). Ningún test de la suite llama a Mercado Pago: usa solo `ProveedorFalso`.
 */

/** Un reloj que dice la hora que el test le fija. Se escribe con su zona (`2027-03-10T21:30:00-03:00`): el servidor corre en UTC. */
export class RelojFijo implements Reloj {
  private instante: Date;

  constructor(iso: string) {
    this.instante = instanteDe(iso);
  }

  ahora(): Date {
    // Una copia: quien la recibe no puede mover el reloj.
    return new Date(this.instante.getTime());
  }

  fijarEn(iso: string): void {
    this.instante = instanteDe(iso);
  }

  avanzar(milisegundos: number): void {
    this.instante = new Date(this.instante.getTime() + milisegundos);
  }
}

function instanteDe(iso: string): Date {
  const instante = new Date(iso);
  if (Number.isNaN(instante.getTime())) throw new RangeError(`El reloj de prueba no entiende «${iso}».`);
  return instante;
}

export function relojFijo(iso: string): RelojFijo {
  return new RelojFijo(iso);
}

export interface CorreoEnMemoria extends Correo {
  readonly enviados: MensajeDeCorreo[];
}

/** Un correo que no manda nada: guarda cada mensaje en `enviados`. */
export function correoEnMemoria(): CorreoEnMemoria {
  const enviados: MensajeDeCorreo[] = [];
  return {
    enviados,
    async enviar(mensaje) {
      enviados.push(mensaje);
      return "enviado";
    },
  };
}

export const INSTANTE_DE_PRUEBA = "2027-03-10T12:00:00-03:00";

/** Cuántos ids deja cada falso de los tests antes del siguiente: ninguno llega a tantos. */
const IDS_POR_FALSO = 100_000;
let falsosArmados = 0;

/**
 * El proveedor falso con el secreto de avisos de los tests y el reloj que se le pase (o uno fijo en `INSTANTE_DE_PRUEBA`). Cada uno
 * numera sus ids desde otro lugar (el del proceso, que arma `dependenciasDeCobros`, desde cero): los pagos y los débitos de dos falsos
 * del mismo archivo no chocan con las claves únicas de la base.
 */
export function proveedorFalso(opciones?: { reloj?: Reloj; secreto?: string }): ProveedorFalso {
  falsosArmados += 1;
  return new ProveedorFalso({
    secreto: opciones?.secreto ?? SECRETO_DE_AVISOS_DE_PRUEBA,
    reloj: opciones?.reloj ?? relojFijo(INSTANTE_DE_PRUEBA),
    numeracionDesde: falsosArmados * IDS_POR_FALSO,
  });
}

export interface DependenciasDePrueba {
  proveedor: ProveedorFalso;
  correo: CorreoEnMemoria;
  reloj: RelojFijo;
}

/** Las dependencias de un servicio de cobros (`DependenciasDeCobros`) con el falso, el correo en memoria y un reloj que comparten. */
export function dependenciasDePrueba(opciones?: { ahora?: string }): DependenciasDePrueba {
  const reloj = relojFijo(opciones?.ahora ?? INSTANTE_DE_PRUEBA);
  return { proveedor: proveedorFalso({ reloj }), correo: correoEnMemoria(), reloj };
}

/**
 * Los sucesos que existen solo para mandar un correo (tarea 17): los tests de los cambios de estado los dejan afuera cuando miran qué
 * sucesos de la sección 19 anotó un cambio. Los prueba `correos.test.ts`.
 */
export const SUCESOS_SOLO_DE_LOS_CORREOS = ["pagoAprobado", "cobroRechazado", "transferenciaInformada", "renovacionPedida"];
