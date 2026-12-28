import type { PayloadRequest } from "payload";
import { pesos } from "../dominio/dinero";
import type { CuponParaCotizar, ListaParaCotizar } from "../dominio/cotizacion";
import { diaArgentino } from "../dominio/periodos";
import type { Cupon, ListaDePrecios } from "@/payload-types";

/**
 * Lo que el resto de los cobros lee de las listas de precios y de los cupones (diseño, sección 5). Se lee como sistema y con la
 * petición de quien llama, así comparte su transacción.
 *
 * Una lista rige desde su día de Argentina: el campo es de solo fecha y el día elegido es la fecha UTC del valor guardado (el
 * selector del panel lo fija a las 12:00 UTC y la API lo deja a las 00:00 UTC del día que se manda), así que «hoy» se compara con
 * ese día y no con un instante (D50).
 */

const MS_DE_UN_DIA = 86_400_000;

/** El día siguiente a `dia` (`AAAA-MM-DD`), como `AAAA-MM-DD`. */
function diaSiguiente(dia: string): string {
  return new Date(Date.parse(`${dia}T00:00:00.000Z`) + MS_DE_UN_DIA).toISOString().slice(0, 10);
}

/** No hay ninguna lista de precios que ya haya empezado: el dominio no cotiza sin precios. Las rutas públicas la atrapan por tipo (503). */
export class SinListaVigente extends Error {
  constructor() {
    super("No hay lista de precios vigente.");
    this.name = "SinListaVigente";
  }
}

/**
 * La lista que rige en `ahora`: la última cuya fecha ya llegó en Argentina. Si dos tienen la misma fecha, la que se cargó después.
 * Sin ninguna, lanza `SinListaVigente` («No hay lista de precios vigente.»): el dominio no cotiza sin precios.
 */
export async function listaVigente(req: PayloadRequest, ahora: Date): Promise<ListaDePrecios> {
  const { docs } = await req.payload.find({
    collection: "listas-de-precios",
    where: { vigenteDesde: { less_than: `${diaSiguiente(diaArgentino(ahora))}T00:00:00.000Z` } },
    sort: ["-vigenteDesde", "-id"],
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  const lista = docs[0];
  if (!lista) throw new SinListaVigente();
  return lista;
}

/**
 * La primera lista que todavía no rige en `ahora` (la que se avisa y se aplica después), o `null` si no hay ninguna cargada. Con
 * `soloAvisada`, la primera de las que ya tienen su primer aviso (`primerAvisoEn`): desde ahí la lista no se edita ni se borra (D51), y
 * es lo único que se puede anunciar al público sin que después se corrija.
 */
export async function proximaLista(req: PayloadRequest, ahora: Date, opciones: { soloAvisada?: boolean } = {}): Promise<ListaDePrecios | null> {
  const { docs } = await req.payload.find({
    collection: "listas-de-precios",
    where: {
      and: [
        { vigenteDesde: { greater_than_equal: `${diaSiguiente(diaArgentino(ahora))}T00:00:00.000Z` } },
        ...(opciones.soloAvisada === true ? [{ primerAvisoEn: { exists: true } }] : []),
      ],
    },
    sort: ["vigenteDesde", "id"],
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return docs[0] ?? null;
}

/** De la lista guardada a lo que la cotización necesita: montos en pesos enteros y nada de textos. Lanza si un monto no es un entero. */
export function aListaParaCotizar(lista: ListaDePrecios): ListaParaCotizar {
  return {
    generico: { mensual: pesos(lista.generico.mensual) },
    aMedida: {
      mensual: pesos(lista.aMedida.mensual),
      diseno: pesos(lista.aMedida.diseno),
      cuotasDelDiseno: lista.aMedida.cuotasDelDiseno,
    },
    descuentoAnual: lista.descuentoAnual,
  };
}

/** El código de un cupón como se guarda y como se busca: sin espacios y en mayúsculas. */
export function normalizarCodigoDeCupon(codigo: string): string {
  return codigo.trim().toLocaleUpperCase("es-AR");
}

/** Un cupón guardado, con la forma que cotiza. */
function aCuponParaCotizar(cupon: Cupon, usos: number): CuponParaCotizar {
  return {
    codigo: cupon.codigo,
    tipo: cupon.tipo,
    valor: cupon.valor,
    planes: cupon.planes,
    periodicidades: cupon.periodicidades,
    duracion: cupon.duracion,
    cantidadDePeriodos: cupon.cantidadDePeriodos ?? null,
    venceEl: cupon.venceEl ?? null,
    usosMaximos: cupon.usosMaximos ?? null,
    usos,
    activo: cupon.activo ?? true,
  };
}

/**
 * El cupón de ese código, o `null` si no existe. Lo da aunque esté apagado o vencido: decidir si vale es de `cuponVale`, con su
 * mensaje único (`Ese cupón no existe o ya no vale.`), para que quien prueba códigos no distinga un caso de otro.
 *
 * `usos` son las suscripciones que lo tienen y pagaron al menos una vez (`pagadoHasta` escrito), en cualquier estado: una que lo
 * reservó y todavía no pagó (`pendiente`) no gasta un uso, y una que pagó y después se dio de baja sí (diseño, sección 5).
 */
export async function buscarCupon(req: PayloadRequest, codigo: string): Promise<CuponParaCotizar | null> {
  const { docs } = await req.payload.find({
    collection: "cupones",
    where: { codigo: { equals: normalizarCodigoDeCupon(codigo) } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  const cupon = docs[0];
  if (!cupon) return null;
  const { totalDocs: usos } = await req.payload.count({
    collection: "suscripciones",
    where: { and: [{ cupon: { equals: cupon.id } }, { pagadoHasta: { exists: true } }] },
    overrideAccess: true,
    req,
  });
  return aCuponParaCotizar(cupon, usos);
}
