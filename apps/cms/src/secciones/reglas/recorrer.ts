import type { Block, Field } from "payload";

/**
 * Un campo con su valor dentro de un documento. `ruta` es la que usa Payload para un campo inválido:
 * `secciones.2.items.0.pregunta`, con el número de cada elemento de una lista o sección.
 */
export interface CampoEncontrado {
  ruta: string;
  campo: Field;
  valor: unknown;
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Los bloques de un campo `blocks`: los que declara adentro y los que nombra en `blockReferences`. */
function bloquesDelCampo(campo: Extract<Field, { type: "blocks" }>, bloques: Block[]): Block[] {
  const referidos = (campo.blockReferences ?? []).flatMap((referencia) =>
    typeof referencia === "string" ? bloques.filter((bloque) => bloque.slug === referencia) : [referencia],
  );
  return [...campo.blocks, ...referidos];
}

function recorrer(campos: Field[], bloques: Block[], datos: Record<string, unknown>, prefijo: string, salida: CampoEncontrado[]): void {
  for (const campo of campos) {
    switch (campo.type) {
      case "row":
      case "collapsible":
        recorrer(campo.fields, bloques, datos, prefijo, salida);
        break;
      case "tabs":
        for (const pestana of campo.tabs) {
          if ("name" in pestana && pestana.name) {
            const hijo = datos[pestana.name];
            if (esRegistro(hijo)) recorrer(pestana.fields, bloques, hijo, `${prefijo}${pestana.name}.`, salida);
          } else {
            recorrer(pestana.fields, bloques, datos, prefijo, salida);
          }
        }
        break;
      case "group": {
        // Un grupo sin nombre no suma un nivel: sus campos son hermanos de los de afuera.
        if (!("name" in campo) || !campo.name) {
          recorrer(campo.fields, bloques, datos, prefijo, salida);
          break;
        }
        const hijo = datos[campo.name];
        if (esRegistro(hijo)) recorrer(campo.fields, bloques, hijo, `${prefijo}${campo.name}.`, salida);
        break;
      }
      case "array": {
        const filas = datos[campo.name];
        if (!Array.isArray(filas)) break;
        filas.forEach((fila, indice) => {
          if (esRegistro(fila)) recorrer(campo.fields, bloques, fila, `${prefijo}${campo.name}.${indice}.`, salida);
        });
        break;
      }
      case "blocks": {
        const filas = datos[campo.name];
        if (!Array.isArray(filas)) break;
        const posibles = bloquesDelCampo(campo, bloques);
        filas.forEach((fila, indice) => {
          if (!esRegistro(fila)) return;
          const bloque = posibles.find((candidato) => candidato.slug === fila["blockType"]);
          if (bloque) recorrer(bloque.fields, bloques, fila, `${prefijo}${campo.name}.${indice}.`, salida);
        });
        break;
      }
      default:
        if ("name" in campo && campo.name && datos[campo.name] !== undefined) {
          salida.push({ ruta: `${prefijo}${campo.name}`, campo, valor: datos[campo.name] });
        }
        break;
    }
  }
}

/**
 * Cada campo con valor de un documento, dentro de grupos, listas y secciones (los bloques de
 * `blockReferences` se buscan en `bloques`), sin los campos que solo contienen a otros. Una sección
 * de un tipo que la configuración no conoce se salta: la regla 1 la rechaza aparte. No usa Payload más
 * que sus tipos.
 */
export function recorrerCampos(campos: Field[], bloques: Block[], datos: unknown): CampoEncontrado[] {
  const salida: CampoEncontrado[] = [];
  if (esRegistro(datos)) recorrer(campos, bloques, datos, "", salida);
  return salida;
}
