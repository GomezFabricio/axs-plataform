import type { Field, Option } from "payload";
import { elegirTexto, llevaMarcaDeObligatorio, opcionesDelComponente } from "@/panel/textoSegunElMolde";

/**
 * Lo que el panel muestra de unos campos con esos datos, sin navegador (tarea 2 del molde de comercios; la usa también la tarea 4 para
 * las secciones): cada rótulo (`label`), los nombres de las filas de una lista (`labels`), cada descripción, el rótulo de cada opción de
 * un `select` o un `radio` (después de su `filterOptions`), el nombre de las filas de cada lista (el de su `RowLabel` o, sin él, el
 * singular, como lo arma Payload) y lo que elige `elegirTexto` para un componente de `textoSegunElMolde`, con el molde que traen los
 * datos en su campo. Salta lo que el panel no dibuja: un campo con `admin.hidden` y uno cuya condición da `false` con
 * esos datos (con los de su nivel como hermanos). Un componente propio reemplaza al texto fijo que cubre: el rótulo, la descripción o el
 * nombre de la fila.
 *
 * Un texto que no sabe leer (una función de rótulo o de descripción) lo hace fallar: así ninguno queda afuera en silencio.
 */

type Datos = Record<string, unknown>;

function registro(valor: unknown): Datos {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor) ? (valor as Datos) : {};
}

/** La primera fila de una lista, como hermanos de sus campos; sin filas, ninguno. */
function filaDe(filas: unknown): Datos {
  return Array.isArray(filas) ? registro(filas[0]) : {};
}

function textoFijo(valor: unknown, que: string): string[] {
  if (valor === undefined || valor === false) return [];
  if (typeof valor === "string") return [valor];
  throw new Error(`textosDelPanel no sabe leer ${que}: ${typeof valor}`);
}

/** Los componentes de `admin.components` de un campo, o ninguno. */
function componentesDe(campo: Field): Datos {
  return registro((campo.admin as { components?: unknown } | undefined)?.components);
}

/** El texto de un componente de `textoSegunElMolde`, con el molde de los datos; si no lo es, el fijo. */
function textoDe(componente: unknown, fijo: unknown, que: string, datos: Datos): string[] {
  const opciones = opcionesDelComponente(componente);
  return opciones ? [elegirTexto(opciones, datos[opciones.campoDelMolde])] : textoFijo(fijo, que);
}

function seVe(campo: Field, datos: Datos, hermanos: Datos): boolean {
  const admin = campo.admin as { hidden?: boolean; condition?: (...argumentos: unknown[]) => boolean } | undefined;
  if (admin?.hidden === true) return false;
  return admin?.condition === undefined || Boolean(admin.condition(datos, hermanos, { blockData: undefined, operation: "update", path: [], user: null }));
}

function opcionesQueSeOfrecen(campo: Field, datos: Datos, hermanos: Datos): string[] {
  if (campo.type !== "select" && campo.type !== "radio") return [];
  const filtro = (campo as { filterOptions?: (argumentos: Datos) => Option[] }).filterOptions;
  const opciones: Option[] = filtro ? filtro({ data: datos, siblingData: hermanos, options: campo.options, req: {} }) : campo.options;
  return opciones.flatMap((opcion) => (typeof opcion === "string" ? [opcion] : textoFijo(opcion.label, "el rótulo de una opción")));
}

function recorrer(campos: readonly Field[], datos: Datos, hermanos: Datos): string[] {
  return campos.flatMap((campo) => {
    if (!seVe(campo, datos, hermanos)) return [];
    const componentes = componentesDe(campo);
    const textos = [
      ...textoDe(componentes["Label"], "label" in campo ? campo.label : undefined, "un rótulo", datos),
      ...("labels" in campo && campo.labels ? [...textoFijo(campo.labels.singular, "un singular"), ...textoFijo(campo.labels.plural, "un plural")] : []),
      // El nombre de cada fila de una lista: el de su componente o, sin él, el singular (Payload la llama «<singular> 01»).
      ...(campo.type === "array" ? textoDe(componentes["RowLabel"], campo.labels?.singular, "el nombre de una fila", datos) : []),
      ...textoDe(componentes["Description"], (campo.admin as { description?: unknown } | undefined)?.description, "una descripción", datos),
      ...opcionesQueSeOfrecen(campo, datos, hermanos),
    ];
    const nombre = "name" in campo ? campo.name : undefined;
    const propios = nombre === undefined ? hermanos : registro(hermanos[nombre]);
    switch (campo.type) {
      case "group":
        return [...textos, ...recorrer(campo.fields, datos, propios)];
      case "array":
        return [...textos, ...recorrer(campo.fields, datos, filaDe(nombre === undefined ? undefined : hermanos[nombre]))];
      case "blocks": {
        // Los bloques que traen los datos, cada uno con su fila como hermanos; sin datos, todos los que se pueden elegir.
        const filas = nombre === undefined ? undefined : hermanos[nombre];
        const conDatos = Array.isArray(filas) && filas.length > 0;
        const bloques = conDatos
          ? filas.flatMap((fila) => {
              const bloque = campo.blocks.find((candidato) => candidato.slug === registro(fila)["blockType"]);
              return bloque ? [{ bloque, fila: registro(fila) }] : [];
            })
          : campo.blocks.map((bloque) => ({ bloque, fila: {} }));
        return [...textos, ...bloques.flatMap(({ bloque, fila }) => recorrer(bloque.fields, datos, fila))];
      }
      case "row":
      case "collapsible":
        return [...textos, ...recorrer(campo.fields, datos, hermanos)];
      case "tabs":
        return [
          ...textos,
          ...campo.tabs.flatMap((pestana) => [
            ...textoFijo(pestana.label, "el rótulo de una pestaña"),
            ...recorrer(pestana.fields, datos, "name" in pestana && pestana.name ? registro(hermanos[pestana.name]) : hermanos),
          ]),
        ];
      default:
        return textos;
    }
  });
}

/** Los textos que el panel muestra de esos campos con esos datos, en el orden de los campos. */
export function textosDelPanel(campos: Field[], datos: Record<string, unknown>): string[] {
  return recorrer(campos, datos, datos);
}

/**
 * Las rutas de los campos que se ven con esos datos y cuyo rótulo lleva la marca de obligatorio: los `required` de Payload y los de un
 * rótulo de `textoSegunElMolde` que la pide con el molde de los datos (`llevaMarcaDeObligatorio`). Entra en grupos y listas, como
 * `textosDelPanel`.
 */
export function obligatoriosDelPanel(campos: Field[], datos: Record<string, unknown>, ruta: string[] = [], hermanos: Datos = datos): string[] {
  return campos.flatMap((campo) => {
    if (!seVe(campo, datos, hermanos)) return [];
    const nombre = "name" in campo ? campo.name : undefined;
    const aqui = nombre === undefined ? ruta : [...ruta, nombre];
    const opciones = opcionesDelComponente(componentesDe(campo)["Label"]);
    const marcado = ("required" in campo && campo.required === true) || (opciones !== undefined && llevaMarcaDeObligatorio(opciones, datos[opciones.campoDelMolde]));
    const propios = nombre === undefined ? hermanos : registro(hermanos[nombre]);
    const hijos =
      campo.type === "group" || campo.type === "row" || campo.type === "collapsible"
        ? obligatoriosDelPanel(campo.fields, datos, aqui, propios)
        : campo.type === "array"
          ? obligatoriosDelPanel(campo.fields, datos, aqui, filaDe(nombre === undefined ? undefined : hermanos[nombre]))
          : [];
    return [...(marcado ? [aqui.join(".")] : []), ...hijos];
  });
}
