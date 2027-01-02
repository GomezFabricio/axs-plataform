import type { Field, Option } from "payload";
import { VARIANTES } from "@axs/cms-client";
import { Productos } from "@/collections/Productos";
import { elegirTexto, llevaMarcaDeObligatorio, opcionesDelComponente, rotulosDelComponente, rotulosSegunElMolde } from "@/panel/textoSegunElMolde";
import { CAMPOS_DE_AJUSTES } from "@/secciones/ajustes";
import { BLOQUES } from "@/secciones/bloques";
import { tiposDelMolde } from "@/secciones/bloques/comunes";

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

function seVe(campo: Field, datos: Datos, hermanos: Datos, bloque?: Datos): boolean {
  const admin = campo.admin as { hidden?: boolean; condition?: (...argumentos: unknown[]) => boolean } | undefined;
  if (admin?.hidden === true) return false;
  return admin?.condition === undefined || Boolean(admin.condition(datos, hermanos, { blockData: bloque, operation: "update", path: [], user: null }));
}

/**
 * Las opciones de un `select` o un `radio` como las dibuja Payload 3.93: el rótulo sale de las `options` fijas del campo, y el resultado de
 * `filterOptions` solo dice cuáles se ofrecen, por su valor (`@payloadcms/ui/dist/fields/Select/index.js`, `filterOption`). Los rótulos que
 * cambia `filterOptions` no se ven nunca: un campo que los quiere distintos según el molde lo hace con su propio componente
 * (`rotulosDeOpcionesSegunElMolde`), y entonces el rótulo es el que ese componente elige con el molde de los datos.
 */
function opcionesQueSeOfrecen(campo: Field, datos: Datos, hermanos: Datos): string[] {
  if (campo.type !== "select" && campo.type !== "radio") return [];
  const filtro = (campo as { filterOptions?: (argumentos: Datos) => Option[] }).filterOptions;
  const ofrecidas: Option[] = filtro ? filtro({ data: datos, siblingData: hermanos, options: campo.options, req: {} }) : campo.options;
  const valorDe = (opcion: Option) => (typeof opcion === "string" ? opcion : opcion.value);
  const seOfrecen = new Set(ofrecidas.map(valorDe));
  // El componente propio que rotula las opciones según el molde (`SelectSegunElMolde`), con el molde que traen los datos en su campo.
  const delComponente = rotulosDelComponente(componentesDe(campo)["Field"]);
  const delMolde = delComponente ? rotulosSegunElMolde(delComponente, datos[delComponente.campoDelMolde]) : {};
  return campo.options
    .filter((opcion) => seOfrecen.has(valorDe(opcion)))
    .flatMap((opcion) => (typeof opcion === "string" ? [opcion] : textoFijo(delMolde[opcion.value] ?? opcion.label, "el rótulo de una opción")));
}

/** `bloque` es la fila de la sección donde están los campos (lo que Payload da a una condición como `blockData`); fuera de una, nada. */
function recorrer(campos: readonly Field[], datos: Datos, hermanos: Datos, bloque?: Datos): string[] {
  return campos.flatMap((campo) => {
    if (!seVe(campo, datos, hermanos, bloque)) return [];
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
        return [...textos, ...recorrer(campo.fields, datos, propios, bloque)];
      case "array":
        return [...textos, ...recorrer(campo.fields, datos, filaDe(nombre === undefined ? undefined : hermanos[nombre]), bloque)];
      case "blocks": {
        // Los bloques que traen los datos, cada uno con su fila como hermanos; sin datos, todos los que se pueden elegir.
        const filas = nombre === undefined ? undefined : hermanos[nombre];
        const conDatos = Array.isArray(filas) && filas.length > 0;
        const bloques = conDatos
          ? filas.flatMap((fila) => {
              const definicion = campo.blocks.find((candidato) => candidato.slug === registro(fila)["blockType"]);
              return definicion ? [{ definicion, fila: registro(fila) }] : [];
            })
          : campo.blocks.map((definicion) => ({ definicion, fila: {} }));
        return [...textos, ...bloques.flatMap(({ definicion, fila }) => recorrer(definicion.fields, datos, fila, fila))];
      }
      case "row":
      case "collapsible":
        return [...textos, ...recorrer(campo.fields, datos, hermanos, bloque)];
      case "tabs":
        return [
          ...textos,
          ...campo.tabs.flatMap((pestana) => [
            ...textoFijo(pestana.label, "el rótulo de una pestaña"),
            ...recorrer(pestana.fields, datos, "name" in pestana && pestana.name ? registro(hermanos[pestana.name]) : hermanos, bloque),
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

/** Lo que el panel muestra en un sitio y en un producto de ese molde, sin repetir un texto (lo repite cada variante de cada sección). */
export interface PanelDeUnMolde {
  secciones: string[];
  ajustes: string[];
  producto: string[];
}

/**
 * El panel de un sitio y de un producto con el molde `molde` (tarea 4 del molde de comercios): los bloques de las secciones que ofrece
 * el molde, cada una en todas las variantes que existen (con la variante en `blockData`, como la lee Payload: así entran los textos de
 * la vitrina, que solo se ven con ella), los ajustes del sitio y los campos del producto con el molde de su cliente.
 */
export function panelDeUnMolde(molde: string): PanelDeUnMolde {
  const tipos = tiposDelMolde(molde);
  const filas = tipos.flatMap((tipo) => (VARIANTES[tipo] as readonly string[]).map((variante) => ({ blockType: tipo, variante, visible: true })));
  const secciones: Field = { name: "secciones", type: "blocks", blocks: BLOQUES.filter((bloque) => (tipos as string[]).includes(bloque.slug)) };
  const sitio = { molde, secciones: filas };
  const sinRepetir = (textos: string[]) => [...new Set(textos)];
  return {
    secciones: sinRepetir(textosDelPanel([secciones], sitio)),
    ajustes: sinRepetir(textosDelPanel(CAMPOS_DE_AJUSTES, sitio)),
    producto: sinRepetir(textosDelPanel(Productos.fields as Field[], { moldeDelCliente: molde })),
  };
}
