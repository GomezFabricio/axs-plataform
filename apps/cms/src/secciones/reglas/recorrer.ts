import type { Block, Field } from "payload";

/**
 * Un campo con su valor dentro de un documento. `ruta` es la que usa Payload para un campo inválido:
 * `secciones.2.items.0.pregunta`, con el número de cada elemento de una lista o sección.
 */
export interface CampoEncontrado {
  ruta: string;
  campo: Field;
  valor: unknown;
  /** El objeto donde está el campo (la fila, el grupo o el documento): lo que ven sus condiciones de visibilidad. */
  hermanos: Record<string, unknown>;
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Los bloques de un campo `blocks`: los que declara adentro y los que nombra en `blockReferences` (que
 * se buscan en `bloques`, los de `config.blocks`). Es el único que lee esa forma: lo usan también la
 * guardia de archivos en uso y las reglas. Un nombre que no está en `bloques` lanza un error.
 */
export function bloquesDelCampo(campo: Extract<Field, { type: "blocks" }>, bloques: Block[]): Block[] {
  const referidos = (campo.blockReferences ?? []).map((referencia) => {
    if (typeof referencia !== "string") return referencia;
    const bloque = bloques.find((candidato) => candidato.slug === referencia);
    // Saltear un bloque que no se encuentra dejaría a la guardia de archivos sin ver sus campos y
    // un archivo en uso se podría borrar: un error de configuración tiene que ser ruidoso.
    if (!bloque) throw new Error(`El campo "${campo.name}" nombra el bloque "${referencia}", que no está en la configuración.`);
    return bloque;
  });
  return [...campo.blocks, ...referidos];
}

interface Opciones {
  /** También da los campos que solo contienen a otros (grupos, listas y secciones), con su valor, antes de entrar a ellos. */
  contenedores: boolean;
  /** También da los campos con valor que no llegó (`undefined`), con ese valor: sirve para ver qué falta. */
  ausentes: boolean;
}

function recorrer(
  campos: Field[],
  bloques: Block[],
  datos: Record<string, unknown>,
  prefijo: string,
  salida: CampoEncontrado[],
  opciones: Opciones,
): void {
  for (const campo of campos) {
    switch (campo.type) {
      case "row":
      case "collapsible":
        recorrer(campo.fields, bloques, datos, prefijo, salida, opciones);
        break;
      case "tabs":
        for (const pestana of campo.tabs) {
          if ("name" in pestana && pestana.name) {
            const hijo = datos[pestana.name];
            if (esRegistro(hijo)) recorrer(pestana.fields, bloques, hijo, `${prefijo}${pestana.name}.`, salida, opciones);
          } else {
            recorrer(pestana.fields, bloques, datos, prefijo, salida, opciones);
          }
        }
        break;
      case "group": {
        // Un grupo sin nombre no suma un nivel: sus campos son hermanos de los de afuera.
        if (!("name" in campo) || !campo.name) {
          recorrer(campo.fields, bloques, datos, prefijo, salida, opciones);
          break;
        }
        const hijo = datos[campo.name];
        if (opciones.contenedores && hijo !== undefined) salida.push({ ruta: `${prefijo}${campo.name}`, campo, valor: hijo, hermanos: datos });
        if (esRegistro(hijo)) recorrer(campo.fields, bloques, hijo, `${prefijo}${campo.name}.`, salida, opciones);
        break;
      }
      case "array": {
        const filas = datos[campo.name];
        if (opciones.contenedores && (filas !== undefined || opciones.ausentes)) salida.push({ ruta: `${prefijo}${campo.name}`, campo, valor: filas, hermanos: datos });
        if (!Array.isArray(filas)) break;
        filas.forEach((fila, indice) => {
          if (esRegistro(fila)) recorrer(campo.fields, bloques, fila, `${prefijo}${campo.name}.${indice}.`, salida, opciones);
        });
        break;
      }
      case "blocks": {
        const filas = datos[campo.name];
        if (opciones.contenedores && (filas !== undefined || opciones.ausentes)) salida.push({ ruta: `${prefijo}${campo.name}`, campo, valor: filas, hermanos: datos });
        if (!Array.isArray(filas)) break;
        const posibles = bloquesDelCampo(campo, bloques);
        filas.forEach((fila, indice) => {
          if (!esRegistro(fila)) return;
          const bloque = posibles.find((candidato) => candidato.slug === fila["blockType"]);
          if (bloque) recorrer(bloque.fields, bloques, fila, `${prefijo}${campo.name}.${indice}.`, salida, opciones);
        });
        break;
      }
      case "ui":
        // Solo dibuja algo en el panel: no guarda nada (el aviso de arriba de las pestañas del editor).
        break;
      default:
        if ("name" in campo && campo.name && (opciones.ausentes || datos[campo.name] !== undefined)) {
          salida.push({ ruta: `${prefijo}${campo.name}`, campo, valor: datos[campo.name], hermanos: datos });
        }
        break;
    }
  }
}

/**
 * Cada campo con valor de un documento, dentro de grupos, listas y secciones (los bloques de
 * `blockReferences` se buscan en `bloques`). Por defecto, sin los campos que solo contienen a otros;
 * con `contenedores: true` también esos, con su valor tal como llegó (sirve para ver si un grupo no es un
 * objeto o una fila no es un registro: no se entra a lo que no tiene esa forma). Con `ausentes: true` también
 * los campos sueltos que no llegaron (valor `undefined`) dentro de lo que sí llegó. Una sección de un tipo
 * que la configuración no conoce se salta: la regla 1 la rechaza aparte. No usa Payload más que sus tipos.
 */
export function recorrerCampos(
  campos: Field[],
  bloques: Block[],
  datos: unknown,
  opciones: Partial<Opciones> = {},
): CampoEncontrado[] {
  const salida: CampoEncontrado[] = [];
  if (esRegistro(datos)) recorrer(campos, bloques, datos, "", salida, { contenedores: opciones.contenedores ?? false, ausentes: opciones.ausentes ?? false });
  return salida;
}

/** El nombre de un campo como lo ve la persona; sin etiqueta de texto, el nombre del campo. */
export function etiquetaDelCampo(campo: Field): string {
  const etiqueta = "label" in campo ? campo.label : undefined;
  if (typeof etiqueta === "string" && etiqueta !== "") return etiqueta;
  if (esRegistro(etiqueta)) {
    const texto = etiqueta["es"] ?? Object.values(etiqueta).find((valor) => typeof valor === "string");
    if (typeof texto === "string" && texto !== "") return texto;
  }
  return "name" in campo && campo.name ? campo.name : "campo";
}

/**
 * Los campos del primer nivel del documento tal como los ve el dato: los que están dentro de una pestaña sin nombre,
 * una fila o un plegable suben a este nivel (no suman uno), y un grupo o una pestaña con nombre quedan como están. Es
 * lo que hay que mirar para buscar un campo de `sitios` por su nombre: el editor agrupa los ajustes en pestañas (DP28).
 */
export function camposDeArriba(campos: Field[]): Field[] {
  return campos.flatMap((campo): Field[] => {
    if (campo.type === "row" || campo.type === "collapsible") return camposDeArriba(campo.fields);
    if (campo.type === "tabs") {
      return campo.tabs.flatMap((pestana): Field[] =>
        "name" in pestana && pestana.name ? [{ ...pestana, type: "group" } as Field] : camposDeArriba(pestana.fields),
      );
    }
    return [campo];
  });
}
