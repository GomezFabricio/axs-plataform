import type { Block } from "payload";
import type { Accion, SeccionDePasarelaDeProductos } from "@axs/cms-client";
import type { PasarelaDeProductos } from "../../../payload-types";
import { aAccion, type ContextoDeArmado } from "../../contrato/comunes";
import { productoElegido, productosDisponibles } from "../../contrato/productos";
import { bloqueDe, campoTexto } from "../comunes";
import { aTextos, campoTextos, camposDeLaConsulta } from "../deProductos";
import { ACCESO_DE_AXS, campoMaterial, campoProductoDeLujo } from "./comunes";

/** Cuántas diapositivas entran (diseño del molde de perfumerías, sección 8.1). El mínimo, 2, lo pide la regla de las listas al publicar. */
export const MAXIMO_DE_DIAPOSITIVAS = 6;

/** Los textos de la pasarela: el botón de consulta y los `aria-label` de sus controles (D50). */
const TEXTOS = ["consultar", "anterior", "siguiente"] as const;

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
    campoTextos(TEXTOS),
  ],
  "sitios_pasarela",
);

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
    diapositivas: (bloque.diapositivas ?? [])
      .flatMap((diapositiva) => {
        const producto = productoElegido(diapositiva.producto, disponibles);
        return producto === null ? [] : [{ producto, material: diapositiva.material }];
      })
      .slice(0, MAXIMO_DE_DIAPOSITIVAS),
    accion: aAccion(bloque.accion) as Accion,
    mensajeDeConsulta: bloque.mensajeDeConsulta,
    textos: aTextos(bloque.textos, TEXTOS),
  };
}
