import type { Block, Condition, GroupField } from "payload";
import { LARGO_DE_LOS_TEXTOS_DE_LA_PORTADA, LARGO_DEL_ENFASIS_DE_LA_PORTADA, TEXTOS_DE_PARTIDA_DE_LA_PORTADA, type SeccionDePortada } from "@axs/cms-client";
import type { Portada } from "../../payload-types";
import { aBotonObligatorio, aBotonOpcional, aMedioOSilueta, type ContextoDeArmado } from "../contrato/comunes";
import { productoElegido, productosDisponibles } from "../contrato/productos";
import { bloqueDe, campoBoton, campoFotoDeCatalogo, campoTexto, PARTE_DEL_CAMPO, PARTE_DEL_CAMPO_EN_LA_VARIANTE } from "./comunes";
import { ACCESO_DE_AXS, campoMaterial, campoProductoDeLujo } from "./lujo/comunes";

/** El largo del texto de los botones de la portada: entran los dos en una fila del celular (diseño, sección 8.1). */
const MAXIMO_DEL_TEXTO_DE_UN_BOTON = 28;

/** La variante de lujo de la portada: un video en giro de un producto (DP1 del rediseño de los sitios). */
const VARIANTE_CON_GIRO = "giro";

/** Los campos del giro se ven solo con la variante `giro`: en las demás no hay nada que elegir ni que decir. */
const soloConLaVarianteGiro: Condition = (_datos, hermanos) => hermanos?.["variante"] === VARIANTE_CON_GIRO;

/** El mensaje cuando el énfasis no está en el título: lo hace cumplir la regla de cada guardado, también en un borrador. */
export const MENSAJE_DEL_ENFASIS = "El énfasis tiene que ser una parte del título, escrita igual.";

/** Los textos de los controles del giro: obligatorios, con su texto de partida (G6: sin leyenda de imagen ilustrativa, D8). */
const TEXTOS_DEL_GIRO = [
  { nombre: "pausar", etiqueta: "Para pausar" },
  { nombre: "seguir", etiqueta: "Para seguir" },
  { nombre: "verElGiro", etiqueta: "Para ver el giro" },
] as const;

function campoTextosDelGiro(): GroupField {
  return {
    name: "textos",
    type: "group",
    label: "Textos del giro",
    admin: { description: "Lo que dicen los controles del giro: pausarlo, seguirlo y, con menos movimiento, verlo.", condition: soloConLaVarianteGiro },
    fields: TEXTOS_DEL_GIRO.map(({ nombre, etiqueta }) => ({
      ...campoTexto(nombre, etiqueta, LARGO_DE_LOS_TEXTOS_DE_LA_PORTADA),
      defaultValue: TEXTOS_DE_PARTIDA_DE_LA_PORTADA[nombre],
    })),
  };
}

/**
 * La portada genérica (diseño, sección 8.1): quién es y qué hace, con un botón. Hasta cuatro elementos de texto: el
 * copete, el título, la bajada y los botones. El botón secundario es opcional. Con la variante `giro` (solo en un sitio a medida)
 * suma un énfasis del título, el producto y el material del giro, que arma Axs (`ACCESO_DE_AXS`), y los textos de sus controles
 * (DP8). La foto sigue obligatoria: sin material para la clave, la portada se dibuja como un retrato con esa foto.
 */
export const BLOQUE_PORTADA: Block = bloqueDe("portada", [
  campoTexto("copete", "Copete", 40, { obligatorio: false, descripcion: "Una línea chica arriba del título. Puede quedar vacía." }),
  campoTexto("titulo", "Título", 60),
  {
    ...campoTexto("enfasis", "Énfasis", LARGO_DEL_ENFASIS_DE_LA_PORTADA, { obligatorio: false }),
    admin: { description: "Una parte del título, escrita igual, que se ve en cursiva. Puede quedar vacía.", condition: soloConLaVarianteGiro },
    custom: { [PARTE_DEL_CAMPO]: "titulo", [PARTE_DEL_CAMPO_EN_LA_VARIANTE]: VARIANTE_CON_GIRO, mensajeDeLaParte: MENSAJE_DEL_ENFASIS },
  },
  campoTexto("bajada", "Bajada", 140),
  { ...campoBoton("botonPrincipal", false, MAXIMO_DEL_TEXTO_DE_UN_BOTON), label: "Botón principal" },
  { ...campoBoton("botonSecundario", true, MAXIMO_DEL_TEXTO_DE_UN_BOTON), label: "Botón secundario" },
  campoFotoDeCatalogo(),
  campoProductoDeLujo(ACCESO_DE_AXS, { obligatorio: false, condicion: soloConLaVarianteGiro }),
  campoMaterial(ACCESO_DE_AXS, { obligatorio: false, condicion: soloConLaVarianteGiro }),
  campoTextosDelGiro(),
]);

/**
 * La portada guardada, en la forma del contrato. Un botón secundario a medias o vacío es `null`, y un énfasis vacío o de otra variante también. El
 * giro llega solo con la variante `giro`, con un producto que el sitio pueda mostrar y con material; si no, es `null` y el sitio
 * dibuja la portada con su foto. Los textos de los controles que faltan (una portada que nunca los tuvo) salen con el de partida:
 * la portada de Rocío y la de Acosta no los dibujan, pero no tienen que dejar de armarse.
 */
export function aContratoPortada(bloque: Portada, contexto: ContextoDeArmado): SeccionDePortada {
  const producto = bloque.variante === VARIANTE_CON_GIRO ? productoElegido(bloque.producto, productosDisponibles(contexto)) : null;
  return {
    id: bloque.id ?? bloque.blockType,
    tipo: "portada",
    variante: bloque.variante,
    copete: bloque.copete || null,
    titulo: bloque.titulo,
    // Solo con la variante `giro`: en las demás el panel no lo muestra. Lo guardado se queda y vuelve si se elige `giro` otra vez.
    enfasis: bloque.variante === VARIANTE_CON_GIRO ? bloque.enfasis || null : null,
    bajada: bloque.bajada,
    botonPrincipal: aBotonObligatorio(bloque.botonPrincipal),
    botonSecundario: aBotonOpcional(bloque.botonSecundario),
    imagen: aMedioOSilueta(bloque.imagen, contexto),
    giro: producto && bloque.material ? { producto, material: bloque.material } : null,
    textos: {
      pausar: bloque.textos?.pausar || TEXTOS_DE_PARTIDA_DE_LA_PORTADA.pausar,
      seguir: bloque.textos?.seguir || TEXTOS_DE_PARTIDA_DE_LA_PORTADA.seguir,
      verElGiro: bloque.textos?.verElGiro || TEXTOS_DE_PARTIDA_DE_LA_PORTADA.verElGiro,
    },
  };
}
