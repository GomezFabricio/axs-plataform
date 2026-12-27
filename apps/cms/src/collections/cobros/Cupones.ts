import { CLAVES_DE_PLAN, PERIODICIDADES, type ClaveDePlan, type Periodicidad } from "@axs/cms-client/claves";
import { ValidationError } from "payload";
import { number } from "payload/shared";
import type { CollectionBeforeChangeHook, CollectionBeforeDeleteHook, CollectionConfig, NumberFieldValidation } from "payload";
import { precioDeLista } from "../../cobros/dominio/cotizacion";
import { aListaParaCotizar, listaVigente, normalizarCodigoDeCupon } from "../../cobros/servicios/listaVigente";
import { ocultarSinPermiso, regla } from "../../permisos/acceso";
import { PermisoDenegado } from "../../permisos/errores";

/**
 * Los cupones (diseño de suscripciones y cobros, sección 5): los edita Axs con `cupones.editar` y los lee quien tiene
 * `cobros.administrar`. Son de nivel plataforma: ninguna persona de un cliente los ve. La clienta nunca lee un cupón: manda un
 * código a la cotización (`buscarCupon`), que decide si vale con un mensaje único.
 *
 * Un cupón no se borra, tampoco con `overrideAccess` ni el sistema: se apaga (`activo`), y apagarlo no cambia las suscripciones que
 * ya lo tienen, porque cada una guarda copiado su descuento.
 */

const MENSAJE_DE_CODIGO = "El código va de 6 a 20 letras o números.";
const MENSAJE_DE_PORCENTAJE = "El descuento va de 1 a 90 por ciento.";
const MENSAJE_DE_MONTO_ENTERO = "El descuento es un monto entero en pesos, de 1 en adelante.";
const MENSAJE_DE_MONTO_QUE_NO_ALCANZA = "El descuento tiene que ser menor que el precio al que se aplica.";
const MENSAJE_DE_PERIODOS = "La cantidad de períodos va de 2 a 24.";
const MENSAJE_DE_USOS = "Los usos máximos son un entero de 1 en adelante.";
const MENSAJE_DE_BORRADO = "Los cupones no se borran: apagalos.";

const FORMA_DEL_CODIGO = /^[A-Z0-9]{6,20}$/;

/** Del código solo se guarda lo que `FORMA_DEL_CODIGO` acepta; lo que no, lo rechaza la validación del campo. */
const guardarElCodigoEnMayusculas = ({ value }: { value?: unknown }): unknown => (typeof value === "string" ? normalizarCodigoDeCupon(value) : value);

/** El porcentaje va de 1 a 90 y el monto es un entero de pesos; que el monto no alcance el precio lo juzga `descuentoMenorQueElPrecio`. */
const validarElValor: NumberFieldValidation = (valor, opciones) => {
  const tipo = (opciones.siblingData as { tipo?: unknown } | undefined)?.tipo;
  if (typeof valor === "number") {
    if (tipo === "porcentaje" && (!Number.isInteger(valor) || valor < 1 || valor > 90)) return MENSAJE_DE_PORCENTAJE;
    if (tipo === "monto" && (!Number.isInteger(valor) || valor < 1)) return MENSAJE_DE_MONTO_ENTERO;
  }
  return number(valor, opciones);
};

/** Un cupón por varios períodos dura entre 2 y 24; con otra duración la cantidad no cuenta. */
const validarLaCantidadDePeriodos: NumberFieldValidation = (valor, opciones) => {
  const duracion = (opciones.siblingData as { duracion?: unknown } | undefined)?.duracion;
  if (duracion !== "periodos") return true;
  if (typeof valor !== "number" || !Number.isInteger(valor) || valor < 2 || valor > 24) return MENSAJE_DE_PERIODOS;
  return true;
};

const validarLosUsosMaximos: NumberFieldValidation = (valor, opciones) => {
  if (typeof valor === "number" && (!Number.isInteger(valor) || valor < 1)) return MENSAJE_DE_USOS;
  return number(valor, opciones);
};

/** La lista de claves de un campo `hasMany`, o `null` si no es una lista de textos. */
function clavesDe(valor: unknown): string[] | null {
  return Array.isArray(valor) && valor.every((clave) => typeof clave === "string") ? (valor as string[]) : null;
}

function mismaLista(a: unknown, b: unknown): boolean {
  const listaA = clavesDe(a);
  const listaB = clavesDe(b);
  return listaA !== null && listaB !== null && [...listaA].sort().join() === [...listaB].sort().join();
}

/**
 * Un cupón de monto es menor que el precio más bajo al que se aplica (diseño, sección 5): el más bajo de la lista vigente entre los
 * planes y las periodicidades del cupón. Se juzga sobre el cupón resultante (lo guardado con el cambio encima), y una edición que no
 * toca el tipo, el valor, los planes ni las periodicidades no se vuelve a juzgar: una lista nueva más barata no tiene que impedir
 * apagar un cupón viejo. Corre antes que la validación de los campos, así que lo que todavía no es válido (sin planes, sin valor) lo
 * deja a ella.
 */
export const descuentoMenorQueElPrecio: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const anterior = (originalDoc ?? {}) as Record<string, unknown>;
  const resultado = { ...anterior, ...data } as Record<string, unknown>;
  if (resultado["tipo"] !== "monto") return data;
  const valor = resultado["valor"];
  const planes = clavesDe(resultado["planes"]);
  const periodicidades = clavesDe(resultado["periodicidades"]);
  if (typeof valor !== "number" || !Number.isInteger(valor) || valor < 1) return data;
  if (!planes?.length || !periodicidades?.length) return data;
  const sinCambios =
    operation === "update" &&
    anterior["tipo"] === "monto" &&
    anterior["valor"] === valor &&
    mismaLista(anterior["planes"], planes) &&
    mismaLista(anterior["periodicidades"], periodicidades);
  if (sinCambios) return data;

  const lista = aListaParaCotizar(await listaVigente(req, new Date()));
  const precios = planes
    .filter((plan): plan is ClaveDePlan => (CLAVES_DE_PLAN as readonly string[]).includes(plan))
    .flatMap((plan) =>
      periodicidades
        .filter((periodicidad): periodicidad is Periodicidad => (PERIODICIDADES as readonly string[]).includes(periodicidad))
        .map((periodicidad) => precioDeLista(lista, plan, periodicidad)),
    );
  if (precios.length === 0 || valor < Math.min(...precios)) return data;
  throw new ValidationError({ errors: [{ message: MENSAJE_DE_MONTO_QUE_NO_ALCANZA, path: "valor" }], req }, req.t);
};

/** Un cupón no se borra: la regla de acceso lo niega, y este hook también cuando el acceso no corre (`overrideAccess`, el sistema). */
const rechazarBorrarUnCupon: CollectionBeforeDeleteHook = () => {
  throw new PermisoDenegado(MENSAJE_DE_BORRADO);
};

export const Cupones: CollectionConfig = {
  slug: "cupones",
  labels: { singular: "Cupón", plural: "Cupones" },
  typescript: { interface: "Cupon" },
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  // Sin edición ni borrado en lote: cada cupón se juzga solo y el panel no tiene por qué ofrecer el lote.
  disableBulkEdit: true,
  disableBulkDelete: true,
  admin: {
    useAsTitle: "codigo",
    defaultColumns: ["codigo", "tipo", "valor", "activo", "venceEl"],
    hidden: ocultarSinPermiso("cobros.administrar"),
  },
  defaultSort: "codigo",
  access: {
    read: regla("cobros.administrar"),
    create: regla("cupones.editar"),
    update: regla("cupones.editar"),
    delete: () => false,
  },
  hooks: {
    beforeChange: [descuentoMenorQueElPrecio],
    beforeDelete: [rechazarBorrarUnCupon],
  },
  fields: [
    {
      name: "codigo",
      type: "text",
      label: "Código",
      required: true,
      unique: true,
      hooks: { beforeValidate: [guardarElCodigoEnMayusculas] },
      validate: (valor: string | null | undefined) => (typeof valor === "string" && FORMA_DEL_CODIGO.test(valor) ? true : MENSAJE_DE_CODIGO),
      admin: { description: "De 6 a 20 letras o números, sin tildes ni espacios. Se guarda en mayúsculas." },
    },
    {
      name: "tipo",
      type: "select",
      label: "Tipo de descuento",
      required: true,
      options: [
        { label: "Porcentaje", value: "porcentaje" },
        { label: "Monto en pesos", value: "monto" },
      ],
    },
    {
      name: "valor",
      type: "number",
      label: "Valor",
      required: true,
      validate: validarElValor,
      admin: { step: 1, description: "El porcentaje (de 1 a 90) o los pesos que descuenta. Un monto es menor que el precio más bajo al que se aplica." },
    },
    {
      name: "planes",
      type: "select",
      label: "Planes",
      hasMany: true,
      required: true,
      options: [
        { label: "Plan genérico", value: "generico" },
        { label: "Plan a medida", value: "aMedida" },
      ],
    },
    {
      name: "periodicidades",
      type: "select",
      label: "Periodicidades",
      hasMany: true,
      required: true,
      options: [
        { label: "Mensual", value: "mensual" },
        { label: "Anual", value: "anual" },
      ],
    },
    {
      name: "duracion",
      type: "select",
      label: "Cuánto dura el descuento",
      required: true,
      options: [
        { label: "Un período", value: "unPeriodo" },
        { label: "Varios períodos", value: "periodos" },
        { label: "Siempre", value: "siempre" },
      ],
    },
    {
      name: "cantidadDePeriodos",
      type: "number",
      label: "Cantidad de períodos",
      validate: validarLaCantidadDePeriodos,
      admin: {
        step: 1,
        description: "De 2 a 24.",
        condition: (_datos, datosDeLaFila) => datosDeLaFila?.duracion === "periodos",
      },
    },
    {
      name: "venceEl",
      type: "date",
      label: "Vence el",
      admin: {
        description: "Hasta el final de ese día, en hora de Argentina. Después no se acepta en una suscripción nueva. Sin fecha, no vence.",
        date: { pickerAppearance: "dayOnly", displayFormat: "dd/MM/yyyy" },
      },
    },
    {
      name: "usosMaximos",
      type: "number",
      label: "Usos máximos",
      validate: validarLosUsosMaximos,
      admin: { step: 1, description: "Cuántas suscripciones lo pueden usar y pagar. Sin tope, las que sean." },
    },
    {
      name: "activo",
      type: "checkbox",
      label: "Activo",
      defaultValue: true,
      admin: { description: "Apagarlo no cambia las suscripciones que ya lo tienen: solo no se acepta en las nuevas." },
    },
  ],
};
