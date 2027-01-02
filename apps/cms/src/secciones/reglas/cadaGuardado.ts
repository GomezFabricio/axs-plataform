import type { Block, Field } from "payload";
import {
  ETIQUETAS_DE_TIPO,
  GRUPOS_DE_FILTROS,
  MENSAJE_ENLACE_INVALIDO,
  MOLDES,
  elMoldeTieneDatosDePerfume,
  vocabularioDeProducto,
  type ClaveMolde,
  type GrupoDeFiltro,
  type Molde,
  type TipoDeSeccion,
} from "@axs/cms-client";
import { ENUM_DE_ICONO, PARTE_DEL_CAMPO, PARTE_DEL_CAMPO_EN_LA_VARIANTE, moldeDelDocumento, validarEnlace } from "../bloques/comunes";
import { reglasDeAxsAlGuardar } from "./axs";
import { reglaDelMaterial } from "./lujo";
import { recorrerCampos } from "./recorrer";

/**
 * Las reglas que protegen el dato y corren en cada guardado, también en un borrador (reglas 1, 7, 8 y
 * 9 de la sección 6 del diseño, y la del material de las secciones de lujo del molde de perfumerías). Payload no valida los campos de un borrador, así que estas funciones
 * son la única barrera de un borrador; al publicar, Payload valida otra vez con sus propios mensajes.
 * No usan Payload más que sus tipos.
 */

/** Las reglas de cada guardado: protegen el dato también en un borrador. */
export type ReglaDeCadaGuardado =
  | "molde"
  | "campo"
  | "promocion"
  | "material"
  | "forma"
  | "archivoAjeno"
  | "productoAjeno"
  // Las del sitio de Axs (`reglas/axs.ts`): una marca que el texto no admite, lo que va una sola vez y las paletas de las muestras de un rubro.
  | "marca"
  | "unaSolaVez"
  | "paletaDeLasMuestras"
  // Y la de los casos de los rubros (molde de comercios): «Es un caso de» no apunta a sí mismo, ni a un caso, ni a un rubro ausente.
  | "casoDeUnRubro";

/**
 * Las reglas de publicación, una por cada función de `publicacion.ts`: lo que impide publicar. «Primeros pasos» agrupa los
 * incumplimientos por esta clave (`pasosDelSitio`), así que una regla nueva tiene que declarar acá a qué paso va.
 */
export const REGLAS_DE_PUBLICACION = [
  "tiposRepetidos",
  "obligatorias",
  "alPrincipio",
  "mismaFamilia",
  "destacado",
  "listaVacia",
  "nombreProvisorio",
  "textoDeEjemplo",
  "fotoFaltante",
  "catalogo",
  "pasarelaDeGiros",
  "productoDeEjemplo",
  "textoDeEjemploDeUnProducto",
  "fotoIlustrativa",
  "accionHaciaSeccion",
  "lugares",
  "disenoPagado",
  // Las del sitio de Axs (`reglas/axs.ts`).
  "faltanPlanes",
  "faltanDocumentos",
  "ejemploSinAclaracion",
  "lujoSinAMedida",
  "demoDeEjemplo",
] as const;

export type ReglaDePublicacion = (typeof REGLAS_DE_PUBLICACION)[number];

/** Los avisos de la vista al costado que no son una regla: un campo obligatorio de Payload que está vacío. */
export type ReglaDeUnAviso = "campoObligatorio";

export interface Incumplimiento {
  /** La ruta del campo, como la usa Payload: `secciones.2.icono`. */
  ruta: string;
  mensaje: string;
  /** Qué regla lo produjo. El mensaje es para la persona; esta clave es para quien agrupa (los pasos de «Primeros pasos»). */
  regla: ReglaDeCadaGuardado | ReglaDePublicacion | ReglaDeUnAviso;
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

export function moldeDe(clave: unknown): Molde | undefined {
  return typeof clave === "string" && Object.hasOwn(MOLDES, clave) ? MOLDES[clave as keyof typeof MOLDES] : undefined;
}

/** Cómo se llama cada molde en el panel (el campo `molde` de `sitios`) y en los mensajes de las reglas. */
export const ETIQUETAS_DE_MOLDE: Readonly<Record<ClaveMolde, string>> = {
  sabrina: "Sabrina",
  marcaPersonal: "Marca personal",
  perfumes: "Perfumería",
  casaBenitez: "Casa Benítez",
  decants: "Decants",
  axs: "Axs",
  comercios: "Comercio",
};

/** La etiqueta del tipo en el panel; un tipo que no está en el catálogo se nombra tal cual. */
export function etiquetaDe(tipo: unknown): string {
  return typeof tipo === "string" && Object.hasOwn(ETIQUETAS_DE_TIPO, tipo)
    ? ETIQUETAS_DE_TIPO[tipo as TipoDeSeccion]
    : String(tipo);
}

/** Lo que todavía no se eligió (`undefined` o `null`) no incumple: un borrador puede quedar a mitad de camino. */
function estaElegido(valor: unknown): boolean {
  return valor !== undefined && valor !== null;
}

/**
 * Regla 1: los tipos, las variantes, la paleta y el estilo tienen que ser los del molde del sitio. La usan los
 * guardados (`incumplimientosDeCadaGuardado`) y la vista al costado del editor, que con ella deja afuera lo que el
 * molde no ofrece.
 */
export function reglaDelMolde(datos: Record<string, unknown>): Incumplimiento[] {
  const molde = moldeDe(datos["molde"]);
  const incumplimientos: Incumplimiento[] = [];
  const secciones = Array.isArray(datos["secciones"]) ? datos["secciones"] : [];
  secciones.forEach((seccion, indice) => {
    if (!esRegistro(seccion)) return;
    const tipo = seccion["blockType"];
    const variantes = molde && typeof tipo === "string" && Object.hasOwn(molde.tipos, tipo)
      ? (molde.tipos[tipo as TipoDeSeccion] as readonly string[])
      : undefined;
    if (!variantes) {
      incumplimientos.push({ ruta: `secciones.${indice}`, mensaje: `«${etiquetaDe(tipo)}» no se puede usar en este sitio.`, regla: "molde" });
    } else if (estaElegido(seccion["variante"]) && !variantes.includes(seccion["variante"] as string)) {
      incumplimientos.push({
        ruta: `secciones.${indice}.variante`,
        mensaje: `Esa variante no está disponible para «${etiquetaDe(tipo)}».`,
        regla: "molde",
      });
    }
  });
  const paleta = datos["paleta"];
  if (estaElegido(paleta) && !molde?.paletas.includes(paleta as never)) {
    incumplimientos.push({ ruta: "paleta", mensaje: "Esa paleta no está disponible para este sitio.", regla: "molde" });
  }
  const estilo = datos["estiloDeAnimacion"];
  if (estaElegido(estilo) && !molde?.estilos.includes(estilo as never)) {
    incumplimientos.push({ ruta: "estiloDeAnimacion", mensaje: "Ese estilo de animación no está disponible para este sitio.", regla: "molde" });
  }
  return incumplimientos;
}

/** Los grupos de filtros de un catálogo guardado, sin lo que no es un grupo. */
function gruposDelBloque(seccion: Record<string, unknown>): GrupoDeFiltro[] {
  const grupos = seccion["gruposDeFiltros"];
  return Array.isArray(grupos) ? grupos.filter((grupo): grupo is GrupoDeFiltro => (GRUPOS_DE_FILTROS as readonly unknown[]).includes(grupo)) : [];
}

/**
 * Los grupos de filtros de cada catálogo tienen que ser de los que ofrece el molde del sitio (`vocabularioDeProducto`: en perfumes y
 * decants, los de siempre; en comercios, la categoría y la marca; diseño del molde de comercios, 5.2), salvo los que ese mismo bloque ya
 * tenía guardados (`original`, el documento de antes, buscando el bloque por su id). Así un sitio con un catálogo cambia de molde sin
 * un error que no dice nada, y un valor nuevo de otro molde no entra (F2 del preflight, corregido tras la revisión de la tarea 1). El
 * `filterOptions` del campo solo decide qué ofrece el panel: Payload no valida un borrador, y al guardar ve lo que llega, no lo guardado.
 * Sin un molde que exista no se juzga: la regla 1 ya rechaza toda sección. El mensaje nombra el grupo con el rótulo que le da el molde;
 * uno que el molde no nombra (en comercios, los de perfume) no se nombra, así el panel de un comercio no dice «Familia olfativa» (D25).
 */
export function reglaDeLosFiltrosDelMolde(datos: Record<string, unknown>, original: Record<string, unknown> | undefined): Incumplimiento[] {
  const clave = datos["molde"];
  if (!moldeDe(clave)) return [];
  const { gruposDeFiltrosQueSeOfrecen: delMolde, etiquetasDeLosFiltros } = vocabularioDeProducto(clave);
  const nombreDelMolde = ETIQUETAS_DE_MOLDE[clave as ClaveMolde];
  const guardadas = Array.isArray(original?.["secciones"]) ? (original["secciones"] as unknown[]).filter(esRegistro) : [];
  const incumplimientos: Incumplimiento[] = [];
  const secciones = Array.isArray(datos["secciones"]) ? datos["secciones"] : [];
  secciones.forEach((seccion, indice) => {
    if (!esRegistro(seccion) || seccion["blockType"] !== "catalogo") return;
    const id = seccion["id"];
    const mismoBloque = typeof id === "string" && id !== "" ? guardadas.find((guardada) => guardada["id"] === id && guardada["blockType"] === "catalogo") : undefined;
    const yaTenia = mismoBloque ? gruposDelBloque(mismoBloque) : [];
    const ruta = `secciones.${indice}.gruposDeFiltros`;
    for (const grupo of gruposDelBloque(seccion)) {
      if (delMolde.includes(grupo) || yaTenia.includes(grupo)) continue;
      // Con el nombre que le da el molde del sitio; uno que el molde no nombra (en comercios, los de perfume) no se nombra, y sale una vez.
      const etiqueta = etiquetasDeLosFiltros[grupo];
      const mensaje =
        etiqueta === undefined
          ? `Uno de los filtros elegidos no se ofrece en el molde ${nombreDelMolde}. Sacalo de los filtros que se ofrecen.`
          : `El filtro «${etiqueta}» no se ofrece en el molde ${nombreDelMolde}. Sacalo de los filtros que se ofrecen.`;
      if (!incumplimientos.some((incumplimiento) => incumplimiento.ruta === ruta && incumplimiento.mensaje === mensaje)) incumplimientos.push({ ruta, mensaje, regla: "molde" });
    }
  });
  return incumplimientos;
}

/** Una acción es el grupo con un `tipo` y una dirección marcada como enlace (`campoAccion` de `bloques/comunes.ts`). */
function esAccionDeEnlace(campo: Extract<Field, { type: "group" }>, valor: unknown): valor is Record<string, unknown> {
  if (!esRegistro(valor) || valor["tipo"] !== "enlace") return false;
  const tieneTipo = campo.fields.some((hijo) => hijo.type === "select" && "name" in hijo && hijo.name === "tipo");
  const tieneDireccion = campo.fields.some(
    (hijo) => hijo.type === "text" && "name" in hijo && hijo.name === "url" && hijo.custom?.["esEnlace"] === true,
  );
  return tieneTipo && tieneDireccion;
}

function hayTexto(valor: unknown): boolean {
  return typeof valor === "string" && valor !== "";
}

/** Los valores que ofrece un `select`, con o sin etiqueta. */
function valoresDe(opciones: ReadonlyArray<string | { value: string }>): string[] {
  return opciones.map((opcion) => (typeof opcion === "string" ? opcion : opcion.value));
}

/**
 * La regla de un `select` de varias opciones (regla 7 ampliada, y los topes que Payload no hace cumplir en un borrador): cada una
 * tiene que ser una de las opciones, ninguna se repite y no hay más que `custom.maximoDeOpciones`. Una lista que todavía no se completó (vacía o
 * sin elegir) no incumple. Devuelve el mensaje, o `null`.
 */
function incumplimientoDeUnaListaDeOpciones(campo: Extract<Field, { type: "select" }>, valor: unknown): string | null {
  if (!estaElegido(valor)) return null;
  if (!Array.isArray(valor)) return "Esa opción no está disponible.";
  const opciones = valoresDe(campo.options);
  if (valor.some((elegida) => typeof elegida !== "string" || !opciones.includes(elegida))) return "Esa opción no está disponible.";
  if (new Set(valor).size !== valor.length) return "Esa opción ya está elegida.";
  const maximo = campo.custom?.["maximoDeOpciones"];
  if (typeof maximo === "number" && valor.length > maximo) return `Elegí hasta ${maximo} opciones.`;
  return null;
}

const MENSAJE_PROMOCION_MAYOR = "El precio de promoción tiene que ser menor que el precio.";
const MENSAJE_PROMOCION_SIN_PRECIO = "Una promoción necesita un precio.";

/**
 * La regla de la promoción de un precio (`campoPrecio`, marcado con `custom.esPrecio`): el monto de promoción tiene que
 * ser menor que el precio y no hay promoción sin precio. Mira el grupo entero, así que sirve igual en una propuesta (en
 * borrador también) y en la presentación de un producto. Lo que no es un número no se juzga acá: de eso se ocupa la
 * validación del campo.
 */
function incumplimientoDeLaPromocion(campo: Extract<Field, { type: "group" }>, valor: unknown, ruta: string): Incumplimiento | null {
  if (campo.custom?.["esPrecio"] !== true || !esRegistro(valor)) return null;
  const { monto, promocional } = valor;
  if (typeof promocional !== "number") return null;
  const lugar = `${ruta}.promocional`;
  if (typeof monto !== "number") return { ruta: lugar, mensaje: MENSAJE_PROMOCION_SIN_PRECIO, regla: "promocion" };
  return promocional < monto ? null : { ruta: lugar, mensaje: MENSAJE_PROMOCION_MAYOR, regla: "promocion" };
}

/**
 * Las promociones de un documento (de `sitios` o de otra colección con `campoPrecio`) que incumplen la regla: la usa
 * `incumplimientosDeCadaGuardado` para las propuestas y la colección de productos para sus presentaciones.
 */
export function incumplimientosDeLasPromociones(datos: Record<string, unknown>, campos: Field[], bloques: Block[]): Incumplimiento[] {
  return recorrerCampos(campos, bloques, datos, { contenedores: true }).flatMap(({ ruta, campo, valor }) => {
    const incumplimiento = campo.type === "group" ? incumplimientoDeLaPromocion(campo, valor, ruta) : null;
    return incumplimiento === null ? [] : [incumplimiento];
  });
}

/**
 * El mensaje de un texto que le falta su marcador (`custom.mensajeDelMarcador`): el de siempre, o el de `custom.mensajeDelMarcadorSinDatosDePerfume`
 * si el molde del documento no tiene datos de perfume (el contador dice «productos» en comercios). Lo elige el servidor con el molde del
 * documento que se guarda, nunca el panel.
 */
function mensajeDelMarcador(custom: Record<string, unknown>, datos: Record<string, unknown>): string {
  const sinDatosDePerfume = custom["mensajeDelMarcadorSinDatosDePerfume"];
  return String(typeof sinDatosDePerfume === "string" && !elMoldeTieneDatosDePerfume(moldeDelDocumento(datos)) ? sinDatosDePerfume : custom["mensajeDelMarcador"]);
}

/**
 * Reglas 7, 8 y 9, campo por campo (la 8 también pide la dirección de una acción de enlace). La regla 7 mira todo `select`, no solo los de íconos: Payload no
 * valida un borrador y cada `select` es un tipo enumerado de la base, así que un valor que no es una
 * opción llega a Postgres y la respuesta es un 500. Los de íconos conservan su mensaje.
 */
function reglasDeLosCampos(datos: Record<string, unknown>, campos: Field[], bloques: Block[]): Incumplimiento[] {
  const incumplimientos: Incumplimiento[] = [];
  for (const { ruta, campo, valor, hermanos } of recorrerCampos(campos, bloques, datos, { contenedores: true })) {
    if (campo.type === "group") {
      // Una acción de tipo enlace sin dirección dibujaría un botón roto: la dirección vacía se rechaza
      // aquí, y no solo cuando hay una dirección mal escrita, porque un borrador no pasa por la validación
      // de Payload.
      if (esAccionDeEnlace(campo, valor) && !hayTexto(valor["url"])) {
        incumplimientos.push({ ruta: `${ruta}.url`, mensaje: MENSAJE_ENLACE_INVALIDO, regla: "campo" });
      }
    } else if (campo.type === "select" && campo.hasMany === true) {
      const incumplimiento = incumplimientoDeUnaListaDeOpciones(campo, valor);
      if (incumplimiento !== null) incumplimientos.push({ ruta, mensaje: incumplimiento, regla: "campo" });
    } else if (campo.type === "select") {
      if (estaElegido(valor) && !valoresDe(campo.options).includes(valor as string)) {
        const mensaje = campo.enumName === ENUM_DE_ICONO ? "Ese ícono no está en la lista." : "Esa opción no está disponible.";
        incumplimientos.push({ ruta, mensaje, regla: "campo" });
      }
    } else if (campo.type === "text" && campo.custom?.["esEnlace"] === true) {
      if (validarEnlace(valor) !== true) incumplimientos.push({ ruta, mensaje: MENSAJE_ENLACE_INVALIDO, regla: "campo" });
    }
    // Una lista con una cantidad exacta (los tres perfumes de un combo): una con más o menos se rechaza; la que todavía no se
    // completó (vacía o sin elegir) no incumple, y al publicar la pide la validación del campo.
    const exacta = campo.custom?.["cantidadExacta"];
    if (typeof exacta === "number" && Array.isArray(valor) && valor.length > 0 && valor.length !== exacta) {
      incumplimientos.push({ ruta, mensaje: String(campo.custom?.["mensajeDeLaCantidad"] ?? `Esta lista lleva ${exacta} elementos.`), regla: "campo" });
    }
    // Un texto que tiene que llevar un marcador (`{numero}`): el que escribió algo sin él se rechaza; lo que todavía no se escribió
    // no incumple (un borrador puede quedar a medias, y al publicar lo pide Payload).
    if (campo.type === "text" && typeof campo.custom?.["marcadorObligatorio"] === "string" && hayTexto(valor) && !(valor as string).includes(campo.custom["marcadorObligatorio"])) {
      incumplimientos.push({ ruta, mensaje: mensajeDelMarcador(campo.custom, datos), regla: "campo" });
    }
    // Un texto que tiene que ser una parte de otro campo de su sección (el énfasis de la portada, parte del título): escrito igual, y solo
    // en la variante en que el panel lo muestra. Lo que todavía no se escribió no incumple; un título que falta no lo contiene.
    const deQueEsParte = campo.custom?.[PARTE_DEL_CAMPO];
    const soloEnLaVariante = campo.custom?.[PARTE_DEL_CAMPO_EN_LA_VARIANTE];
    const rige = typeof soloEnLaVariante !== "string" || hermanos["variante"] === soloEnLaVariante;
    if (campo.type === "text" && typeof deQueEsParte === "string" && rige && hayTexto(valor)) {
      const entero = hermanos[deQueEsParte];
      if (typeof entero !== "string" || !entero.includes(valor as string)) {
        incumplimientos.push({ ruta, mensaje: String(campo.custom?.["mensajeDeLaParte"]), regla: "campo" });
      }
    }
    if ((campo.type === "text" || campo.type === "textarea") && typeof campo.maxLength === "number") {
      // El mismo conteo que la validación de Payload (`value.length`), así lo que pasa en un borrador
      // pasa también al publicar.
      if (typeof valor === "string" && valor.length > campo.maxLength) {
        incumplimientos.push({ ruta, mensaje: `Este texto admite hasta ${campo.maxLength} caracteres.`, regla: "campo" });
      }
    }
  }
  return incumplimientos;
}

/**
 * Los incumplimientos de un documento. `datos` es el documento entero (lo guardado con el cambio
 * encima), no solo lo que cambia: una regla que mirara solo el cambio no vería, por ejemplo, el molde
 * de un `PATCH` que solo trae las secciones. `campos` y `bloques` son los de la colección. `original` es lo
 * guardado antes (nada al crear): los grupos de filtros que un catálogo ya tenía siguen valiendo con otro molde.
 */
export function incumplimientosDeCadaGuardado(
  datos: Record<string, unknown>,
  campos: Field[],
  bloques: Block[],
  original?: Record<string, unknown>,
): Incumplimiento[] {
  const delMolde = [...reglaDelMolde(datos), ...reglaDeLosFiltrosDelMolde(datos, original)];
  const deLasPromociones = incumplimientosDeLasPromociones(datos, campos, bloques);
  // La variante, la paleta y el estilo también son `select`: si el molde ya los rechazó, con su mensaje, no
  // se repite el error del mismo campo.
  const yaDichas = new Set(delMolde.map((incumplimiento) => incumplimiento.ruta));
  const deLosCampos = reglasDeLosCampos(datos, campos, bloques).filter((incumplimiento) => !yaDichas.has(incumplimiento.ruta));
  // La clave de material de una sección de lujo, contra el material del molde del sitio (`reglas/lujo.ts`).
  const delMaterial = reglaDelMaterial(datos, campos, bloques);
  // Las del sitio de Axs: las marcas de cada texto, lo que va una sola vez y las paletas de las muestras (`reglas/axs.ts`).
  const deAxs = reglasDeAxsAlGuardar(datos);
  return [...delMolde, ...deLosCampos, ...deLasPromociones, ...delMaterial, ...deAxs];
}
