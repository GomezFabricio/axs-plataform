import { cache } from "react";
import { unstable_rethrow } from "next/navigation";
import type { PreciosPublicos, SeccionDeAxsPlanes } from "@axs/cms-client";
import { enPesos } from "./alta/formato";
import { leerLosPrecios } from "./alta/precios";
import { opcionesDelCms } from "./cms";
import { completarMarcas, fechaLarga } from "./marcas";

/**
 * Los precios de la lista vigente (sección 10 del diseño, D56): la misma lectura que usa el alta (`leerLosPrecios`, 300 segundos en la
 * memoria del servidor), con `cache` de React. Ningún monto de la vidriera sale de otro lado. Un error del CMS o una respuesta que no
 * tiene la forma del contrato da `null`, y cada componente que muestra un precio dibuja `textos.sinPrecios` en su lugar: ni un monto de
 * respaldo ni uno viejo (D7). La falla queda en el registro del servidor, sin el detalle.
 */
export const leerPrecios = cache(async (): Promise<PreciosPublicos | null> => {
  try {
    return await leerLosPrecios(opcionesDelCms());
  } catch (error) {
    // Lo que Next lanza para sí mismo mientras arma la página sigue de largo.
    unstable_rethrow(error);
    console.error("La vidriera no pudo leer los precios: se muestra sin montos.");
    return null;
  }
});

/** Un plan de la lista de precios. */
export type PlanDeLaLista = PreciosPublicos["planes"][number];

/** Un extra de la lista de precios. */
export type ExtraDeLaLista = PreciosPublicos["extras"][number];

/**
 * Los textos de precio de un plan, armados con los de `axsPlanes.textos` (sección 10 del diseño, D39 y D92). Los usan `/planes`, el
 * resumen del inicio y las páginas de los rubros y del a medida: cada componente los pone en su lugar, sin escribir ningún texto.
 */
export interface TextosDePrecioDelPlan {
  /** «Desde» delante del mensual del a medida, cuyo precio final se acuerda al contratar; `null` en el genérico. */
  desde: string | null;
  /** El mensual de la lista con `enPesos`. El «por mes» es `textos.porMes`. */
  mensual: string;
  /** El anual de la lista con `enPesos` y `textos.porAno`. `null` si la lista no lo trae (0 o menos). */
  anual: string | null;
  /** `textos.ahorroAnual` con el porcentaje; `null` sin anual o con el descuento en 0, así nunca se lee «0 % menos». */
  ahorro: string | null;
  /** El pago del diseño: `sinPagoInicial`, `pagoInicialDeContado` con una cuota o `conPagoInicial` con dos o más. */
  pagoInicial: string;
  /** El monto que lleva `pagoInicial`, para destacarlo dentro de la frase; `null` sin pago inicial. */
  montoDelPagoInicial: string | null;
}

/**
 * Los textos de precio de un plan de la lista. Todo monto sale de la lista y todo texto de `textos`, con sus marcas llenas
 * (`completarMarcas`): ninguna queda sin llenar, porque sin precios quien llama dibuja `textos.sinPrecios` y no llama a esta función.
 */
export function textosDePrecioDelPlan(plan: PlanDeLaLista, textos: SeccionDeAxsPlanes["textos"], descuentoAnual: number): TextosDePrecioDelPlan {
  const anual = plan.anual > 0 ? `${enPesos(plan.anual)} ${textos.porAno}` : null;
  const montoDelPagoInicial = plan.pagoInicial > 0 ? enPesos(plan.pagoInicial) : null;
  return {
    desde: plan.clave === "aMedida" ? textos.desde : null,
    mensual: enPesos(plan.mensual),
    anual,
    ahorro: anual !== null && descuentoAnual > 0 ? conPorcientoPegado(completarMarcas(textos.ahorroAnual, { porcentaje: String(descuentoAnual) })) : null,
    pagoInicial:
      montoDelPagoInicial === null
        ? textos.sinPagoInicial
        : plan.cuotasDelPagoInicial > 1
          ? completarMarcas(textos.conPagoInicial, { monto: montoDelPagoInicial, cuotas: String(plan.cuotasDelPagoInicial) })
          : completarMarcas(textos.pagoInicialDeContado, { monto: montoDelPagoInicial }),
    montoDelPagoInicial,
  };
}

/**
 * Un número y su signo de por ciento no se separan al cortar la línea: el espacio entre los dos pasa a ser duro, como el que pone
 * `Intl` entre el signo de pesos y el monto. Sin esto, a 390 px el «20» quedaba al final de un renglón y el «%» al principio del otro.
 */
function conPorcientoPegado(texto: string): string {
  return texto.replace(/(\d) %/g, (_todo, cifra: string) => `${cifra}\u00a0%`);
}

/** El monto de un extra con `enPesos`, con `textos.desde` delante si la lista dice que es un piso. */
export function montoDelExtra(extra: ExtraDeLaLista, textos: Pick<SeccionDeAxsPlanes["textos"], "desde">): string {
  return extra.desde ? `${textos.desde} ${enPesos(extra.monto)}` : enPesos(extra.monto);
}

/**
 * `textos.cambioDePrecios` con el día en que rige la próxima lista («1 de abril de 2027», `fechaLarga`: un día de calendario, que un
 * servidor en UTC no corre al día anterior), o `null` si no hay próxima lista.
 */
export function avisoDelCambioDePrecios(precios: Pick<PreciosPublicos, "proximaLista">, textos: Pick<SeccionDeAxsPlanes["textos"], "cambioDePrecios">): string | null {
  if (precios.proximaLista === null) return null;
  return completarMarcas(textos.cambioDePrecios, { fecha: fechaLarga(precios.proximaLista.vigenteDesde) });
}
