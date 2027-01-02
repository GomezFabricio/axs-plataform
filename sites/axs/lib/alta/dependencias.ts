import {
  cambiarPaletaDelAlta,
  consultarEstadoDelAlta,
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
  type EstadoDelAlta,
  type PaletaCambiada,
  type PagoIniciado,
  type PedidoDeAlta,
  type PedidoDeConsulta,
  type OpcionesDelResumen,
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
  /** El resumen del alta; con `prueba`, el CMS la cuenta como «volví a abrir mi vista previa» (D46, D60). */
  obtenerResumen(clave: string, opciones?: Pick<OpcionesDelResumen, "prueba">): Promise<ResumenDelAlta>;
  pagar(clave: string, pedido: PedidoDePago): Promise<PagoIniciado>;
  informarTransferencia(clave: string, datos: string): Promise<TransferenciaInformada>;
  navegar(direccion: string): void;
  /** Para reabrir la vista previa en segundo plano: el desafío anti-bots, su resolución en el worker y lo que se espera, como en el formulario. */
  pedirDesafio(): Promise<DesafioDelAlta>;
  resolver(desafio: string, dificultad: number, senal: AbortSignal): Promise<string>;
  esperaMinimaMs: number;
}

export function dependenciasDelPagoReales(): DependenciasDelPago {
  return {
    cotizar: (pedido) => cotizar(pedido, opcionesDelCms()),
    cambiarPaleta: (clave, paleta) => cambiarPaletaDelAlta(clave, paleta, opcionesDelCms()),
    obtenerResumen: (clave, opciones) => obtenerResumenDelAlta(clave, { ...opcionesDelCms(), ...(opciones?.prueba === undefined ? {} : { prueba: opciones.prueba }) }),
    pagar: (clave, pedido) => pagarAlta(clave, pedido, opcionesDelCms()),
    informarTransferencia: (clave, datos) => informarTransferenciaDelAlta(clave, datos, opcionesDelCms()),
    navegar: (direccion) => window.location.assign(direccion),
    pedirDesafio: () => pedirDesafio(opcionesDelCms()),
    resolver: resolverEnUnTrabajador,
    esperaMinimaMs: ESPERA_MINIMA_DEL_DESAFIO_MS,
  };
}

/**
 * Lo que la pantalla de `/alta/listo/<referencia>` le pide al mundo: el estado del alta por su referencia, que es pública y no lleva la
 * clave. El navegador llama al CMS directo (la página de servidor no le pregunta nada: todas las visitas comparten la dirección del servidor
 * de Axs y el CMS limita por dirección). Los tests pasan la suya; la página, que no puede pasar funciones, deja las reales.
 */
export interface DependenciasDeLaVuelta {
  consultarEstado(referencia: string): Promise<EstadoDelAlta>;
}

export function dependenciasDeLaVueltaReales(): DependenciasDeLaVuelta {
  return { consultarEstado: (referencia) => consultarEstadoDelAlta(referencia, opcionesDelCms()) };
}
