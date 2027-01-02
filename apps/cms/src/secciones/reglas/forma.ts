import type { Block, Field } from "payload";
import { recorrerCampos } from "./recorrer";
import type { Incumplimiento } from "./cadaGuardado";

/**
 * La forma de lo que llega, antes de que Payload lo toque. Payload recorre los campos con lo que manda la
 * persona suponiendo que tiene la forma de la configuración, y con otra forma se cae con un error 500 (un
 * grupo `null` en `fields/hooks/beforeValidate/promise.js:183`, un checkbox o una fecha que no lo son en la
 * base). Esta comprobación corre en un `beforeOperation`, que va antes que los hooks de los campos, y
 * rechaza con un 400 que nombra el campo: nunca descarta en silencio lo que llegó mal. No usa Payload más
 * que sus tipos.
 *
 * Lo que mira, solo en lo que el pedido trae:
 * - un grupo es un objeto (no `null`, ni un texto ni una lista);
 * - cada elemento de una lista o cada sección es un objeto;
 * - un texto es un texto, un checkbox es verdadero o falso y una fecha es un texto con una fecha válida.
 * `null` en un campo suelto es "vaciarlo" y lo resuelve Payload; que un valor de un `select` o un archivo
 * sea uno de los permitidos lo miran las reglas de cada guardado, que ya corren después.
 */

export const MENSAJE_DE_FORMA = "Ese dato no tiene la forma esperada.";

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Una fecha que `new Date` entiende: lo que Payload convierte antes de escribirla. */
function esFechaValida(valor: unknown): boolean {
  return typeof valor === "string" && !Number.isNaN(new Date(valor).getTime());
}

export function incumplimientosDeForma(datos: unknown, campos: Field[], bloques: Block[]): Incumplimiento[] {
  const incumplimientos: Incumplimiento[] = [];
  const mal = (ruta: string) => incumplimientos.push({ ruta, mensaje: MENSAJE_DE_FORMA, regla: "forma" });
  for (const { ruta, campo, valor } of recorrerCampos(campos, bloques, datos, { contenedores: true })) {
    switch (campo.type) {
      case "group":
        if (!esRegistro(valor)) mal(ruta);
        break;
      case "array":
      case "blocks":
        // Una lista `null` es una lista vacía para Payload; una que no es lista la rechaza él con un 400.
        if (Array.isArray(valor)) valor.forEach((fila, indice) => !esRegistro(fila) && mal(`${ruta}.${indice}`));
        break;
      case "text":
      case "textarea":
        if (valor !== null && typeof valor !== "string") mal(ruta);
        break;
      case "checkbox":
        if (valor !== null && typeof valor !== "boolean") mal(ruta);
        break;
      case "date":
        if (valor !== null && !esFechaValida(valor)) mal(ruta);
        break;
      default:
        break;
    }
  }
  return incumplimientos;
}
