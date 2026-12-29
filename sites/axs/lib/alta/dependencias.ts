import {
  cambiarPaletaDelAlta,
  cotizar,
  crearAlta,
  informarTransferenciaDelAlta,
  mandarConsulta,
  obtenerResumenDelAlta,
  pagarAlta,
  pedirDesafio,
  type AltaCreada,
  type ConsultaGuardada,
  type DesafioDelAlta,
  type PaletaCambiada,
  type PagoIniciado,
  type PedidoDeAlta,
  type PedidoDeConsulta,
  type PedidoDeCotizacion,
  type PedidoDePago,
  type ResumenDelAlta,
  type RespuestaDeCotizacion,
  type TransferenciaInformada,
} from "@axs/cms-client";
import { opcionesDelCms } from "@/lib/cms";
import { resolverEnUnTrabajador } from "@/lib/alta/resolutor";

/**
 * Lo que los formularios del alta le piden al mundo: el CMS (al que el navegador llama directo, para que el límite por dirección vea la
 * dirección de la persona y no la del servidor de Axs, diseño sección 15), el worker de la prueba de trabajo y la navegación. Los
 * componentes reciben esto por una propiedad opcional: los tests pasan los suyos, y la página, que es de servidor y no puede pasar funciones,
 * no pasa nada y se usan las reales.
 */
export interface DependenciasDelAlta {
  pedirDesafio(): Promise<DesafioDelAlta>;
  resolver(desafio: string, dificultad: number, senal: AbortSignal): Promise<string>;
  crearAlta(pedido: PedidoDeAlta): Promise<AltaCreada>;
  mandarConsulta(pedido: PedidoDeConsulta): Promise<ConsultaGuardada>;
  navegar(direccion: string): void;
  /**
   * Lo que se espera, como mínimo, entre que llega el desafío y se manda la solución. El CMS rechaza una solución que llegue antes de los 3
   * segundos de emitido el desafío (`MINIMO_DEL_DESAFIO_MS`): se cuenta desde que llegó, que es siempre después de emitido.
   */
  esperaMinimaMs: number;
}

/** El mínimo del CMS (`MINIMO_DEL_DESAFIO_MS`, 3 s) con un poco de margen para el reloj de cada lado. */
export const ESPERA_MINIMA_DEL_DESAFIO_MS = 3_200;

export function dependenciasReales(): DependenciasDelAlta {
  return {
    pedirDesafio: () => pedirDesafio(opcionesDelCms()),
    resolver: resolverEnUnTrabajador,
    crearAlta: (pedido) => crearAlta(pedido, opcionesDelCms()),
    mandarConsulta: (pedido) => mandarConsulta(pedido, opcionesDelCms()),
    navegar: (direccion) => window.location.assign(direccion),
    esperaMinimaMs: ESPERA_MINIMA_DEL_DESAFIO_MS,
  };
}

/**
 * Lo que la pantalla de `/alta/<clave>` le pide al mundo: el CMS (al que el navegador llama directo, con la clave en `X-Clave-Del-Alta`
 * y nunca en la dirección) y la navegación. Los componentes la reciben por una propiedad opcional: los tests pasan la suya, y la página, que
 * es de servidor y no puede pasar funciones, no pasa nada y se usa la real.
 */
export interface DependenciasDelPago {
  cotizar(pedido: PedidoDeCotizacion): Promise<RespuestaDeCotizacion>;
  cambiarPaleta(clave: string, paleta: string): Promise<PaletaCambiada>;
  obtenerResumen(clave: string): Promise<ResumenDelAlta>;
  pagar(clave: string, pedido: PedidoDePago): Promise<PagoIniciado>;
  informarTransferencia(clave: string, datos: string): Promise<TransferenciaInformada>;
  navegar(direccion: string): void;
}

export function dependenciasDelPagoReales(): DependenciasDelPago {
  return {
    cotizar: (pedido) => cotizar(pedido, opcionesDelCms()),
    cambiarPaleta: (clave, paleta) => cambiarPaletaDelAlta(clave, paleta, opcionesDelCms()),
    obtenerResumen: (clave) => obtenerResumenDelAlta(clave, opcionesDelCms()),
    pagar: (clave, pedido) => pagarAlta(clave, pedido, opcionesDelCms()),
    informarTransferencia: (clave, datos) => informarTransferenciaDelAlta(clave, datos, opcionesDelCms()),
    navegar: (direccion) => window.location.assign(direccion),
  };
}
