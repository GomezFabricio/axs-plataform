import type { ClaveDeExtra, PreciosPublicos, SeccionDeAxsPlanes } from "@axs/cms-client";
import { enPesos } from "./alta/formato";
import { completarMarcas, fechaLarga } from "./marcas";

/**
 * Los textos de precio de la vidriera (sección 10 del diseño, D39, D92 y D93): funciones puras que arman, con la lista de precios y los
 * textos de `axsPlanes.textos`, lo que dibujan los componentes. No leen nada: los usan los componentes síncronos de las páginas y la
 * vista al costado del panel (tarea 13), que dibuja en el navegador. La lectura de la lista es `leerPrecios`, de `lib/precios.ts`.
 */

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

/** El extra que cotiza un producto más en una sección de lujo: el precio que dice `axsLujo.textoDelPrecio` (sección 8.6). */
const EXTRA_DEL_LUJO = "productoDeLujo" satisfies ClaveDeExtra;

/** La marca que llena `textoDelPrecioDelLujo`. */
const MARCA_DEL_MONTO = "{monto}";

/** Lo que va delante de una marca que abre una oración: nada, o el final de la anterior (con su signo y sus espacios). */
const PRINCIPIO_DE_ORACION = /(?:^|[.!?¡¿:])\s*$/;

/**
 * El precio del lujo (sección 8.6, D107): `axsLujo.textoDelPrecio` con `{monto}` lleno con el extra «Producto nuevo en una sección de lujo»
 * de la lista, tal como está en ella (`montoDelExtra`: con el «Desde» de `axsPlanes.textos` si la lista dice que es un piso). Dentro de una
 * oración el «Desde» va en minúscula («…de lujo, desde» y el monto), y si el texto ya lo dice delante de la marca (el de partida dice
 * «desde {monto}») no se repite. `monto` es lo que la marca puso, para destacarlo dentro de la frase.
 *
 * Sin precios o sin ese extra en la lista, `null`: quien dibuja no muestra ningún monto ni deja la marca.
 */
export function textoDelPrecioDelLujo(
  precios: Pick<PreciosPublicos, "extras"> | null,
  textoDelPrecio: string,
  textos: Pick<SeccionDeAxsPlanes["textos"], "desde">,
): { texto: string; monto: string } | null {
  const extra = precios?.extras.find(({ clave }) => clave === EXTRA_DEL_LUJO);
  if (extra === undefined) return null;
  const antes = textoDelPrecio.slice(0, Math.max(textoDelPrecio.indexOf(MARCA_DEL_MONTO), 0));
  const desde = textos.desde.trim();
  const yaLoDice = desde !== "" && antes.trimEnd().toLocaleLowerCase("es-AR").endsWith(desde.toLocaleLowerCase("es-AR"));
  const monto =
    !extra.desde || yaLoDice
      ? enPesos(extra.monto)
      : PRINCIPIO_DE_ORACION.test(antes)
        ? montoDelExtra(extra, textos)
        : `${desde.charAt(0).toLocaleLowerCase("es-AR")}${desde.slice(1)} ${enPesos(extra.monto)}`;
  return { texto: completarMarcas(textoDelPrecio, { monto }), monto };
}

/**
 * `textos.cambioDePrecios` con el día en que rige la próxima lista («1 de abril de 2027», `fechaLarga`: un día de calendario, que un
 * servidor en UTC no corre al día anterior), o `null` si no hay próxima lista.
 */
export function avisoDelCambioDePrecios(precios: Pick<PreciosPublicos, "proximaLista">, textos: Pick<SeccionDeAxsPlanes["textos"], "cambioDePrecios">): string | null {
  if (precios.proximaLista === null) return null;
  return completarMarcas(textos.cambioDePrecios, { fecha: fechaLarga(precios.proximaLista.vigenteDesde) });
}
