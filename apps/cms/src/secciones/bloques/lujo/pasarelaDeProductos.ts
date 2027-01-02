import type { Block, Condition } from "payload";
import { TEXTOS_DE_PARTIDA_DE_LA_PASARELA, type Accion, type SeccionDePasarelaDeProductos } from "@axs/cms-client";
import type { PasarelaDeProductos } from "../../../payload-types";
import { aAccion, type ContextoDeArmado } from "../../contrato/comunes";
import { productoElegido, productosDisponibles } from "../../contrato/productos";
import { bloqueDe, campoTexto } from "../comunes";
import { TEXTOS_DE_LOS_GIROS, aTextos, campoTextos, camposDeLaConsulta } from "../deProductos";
import { ACCESO_DE_AXS, campoMaterial, campoProductoDeLujo } from "./comunes";

/** Cuántas diapositivas entran (diseño del molde de perfumerías, sección 8.1). El mínimo, 2, lo pide la regla de las listas al publicar. */
export const MAXIMO_DE_DIAPOSITIVAS = 6;

/**
 * Los textos de la pasarela: el botón de consulta y los `aria-label` de sus controles (D50), y los de la pasarela de giros: pausar,
 * seguir, ver el giro, abrir la ficha y el nombre del índice (DP13 del rediseño de los sitios).
 */
const TEXTOS = ["consultar", "anterior", "siguiente", ...TEXTOS_DE_LOS_GIROS] as const;

/** La variante de la pasarela con giros (DP1): su bajada y sus textos nuevos se ven solo con ella. */
const VARIANTE_GIROS = "giros";

const soloConGiros: Condition = (_datos, hermanos) => hermanos?.["variante"] === VARIANTE_GIROS;
/** Los textos de la ficha y los giros: las dos de `escenario` no los tienen. Dentro del grupo `textos` el bloque es `blockData`. */
const soloConGirosEnElBloque: Condition = (_datos, _hermanos, { blockData }) => blockData?.["variante"] === VARIANTE_GIROS;
const CONDICIONES_DE_LOS_TEXTOS = Object.fromEntries(TEXTOS_DE_LOS_GIROS.map((texto) => [texto, soloConGirosEnElBloque]));

/**
 * La pasarela de productos, variante `escenario` (diseño del molde de perfumerías, sección 8.1): video por tramos para un grupo
 * chico de productos. Las diapositivas las arma Axs (`ACCESO_DE_AXS`); el título, la consulta y los textos, el cliente. Con
 * `dbName`, las tablas (`sitios_pasarela`, `sitios_pasarela_diapositivas` y sus versiones con `_v`) y sus claves foráneas entran
 * en los 63 caracteres de Postgres: con el nombre del tipo, cuatro pasaban de 63.
 */
export const BLOQUE_PASARELA_DE_PRODUCTOS: Block = bloqueDe(
  "pasarelaDeProductos",
  [
    campoTexto("titulo", "Título", 60, { obligatorio: false }),
    {
      ...campoTexto("bajada", "Bajada", 140, { obligatorio: false }),
      admin: { description: "Una línea debajo del título, en el diseño «Giros». Vacía, no se muestra.", condition: soloConGiros },
    },
    campoTexto("nota", "Nota debajo del video", 60, {
      obligatorio: false,
      descripcion: "Una línea corta que se lee debajo del video. Por ejemplo, si el video está acelerado. Vacía, no se muestra.",
    }),
    {
      name: "diapositivas",
      type: "array",
      label: "Diapositivas",
      labels: { singular: "Diapositiva", plural: "Diapositivas" },
      maxRows: MAXIMO_DE_DIAPOSITIVAS,
      access: ACCESO_DE_AXS,
      admin: { description: `De 2 a ${MAXIMO_DE_DIAPOSITIVAS}, en el orden en que se ven. Las arma Axs: cada una es un producto con su material.` },
      fields: [campoProductoDeLujo(), campoMaterial()],
    },
    ...camposDeLaConsulta(),
    campoTextos(TEXTOS, CONDICIONES_DE_LOS_TEXTOS),
  ],
  "sitios_pasarela",
);

/** Los textos guardados; los de los giros que faltan (una pasarela que nunca los tuvo) salen con el de partida, para que se arme igual. */
function textosDeLaPasarela(bloque: PasarelaDeProductos): SeccionDePasarelaDeProductos["textos"] {
  const guardados = aTextos(bloque.textos, TEXTOS);
  return {
    ...guardados,
    ...Object.fromEntries(TEXTOS_DE_LOS_GIROS.map((nombre) => [nombre, guardados[nombre] || TEXTOS_DE_PARTIDA_DE_LA_PASARELA[nombre]])),
  };
}

/** La pasarela guardada: cada diapositiva con su producto armado. Una cuyo producto no puede salir no llega. */
export function aContratoPasarelaDeProductos(bloque: PasarelaDeProductos, contexto: ContextoDeArmado): SeccionDePasarelaDeProductos {
  const disponibles = productosDisponibles(contexto);
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "pasarelaDeProductos",
    variante: bloque.variante,
    titulo: bloque.titulo || null,
    // Una nota de solo espacios es una nota ausente: no llega a la pasarela como un `<p>` vacío.
    nota: bloque.nota?.trim() ? bloque.nota : null,
    // Solo con la variante `giros`: en `escenario` el panel no la muestra. Lo guardado se queda y vuelve si se elige `giros` otra vez.
    bajada: bloque.variante === VARIANTE_GIROS && bloque.bajada?.trim() ? bloque.bajada : null,
    diapositivas: (bloque.diapositivas ?? [])
      .flatMap((diapositiva) => {
        const producto = productoElegido(diapositiva.producto, disponibles);
        return producto === null ? [] : [{ producto, material: diapositiva.material }];
      })
      .slice(0, MAXIMO_DE_DIAPOSITIVAS),
    accion: aAccion(bloque.accion) as Accion,
    mensajeDeConsulta: bloque.mensajeDeConsulta,
    textos: textosDeLaPasarela(bloque),
  };
}
