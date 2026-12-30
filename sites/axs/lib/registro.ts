import { createElement } from "react";
import { combinarRegistros, REGISTRO_DE_CATALOGO, type Registro } from "@axs/secciones";
import type { ContenidoDeSitio, PreciosPublicos, SeccionDeAxsPlanes } from "@axs/cms-client";
import type { DestinoDelEnlaceSecundario } from "@axs/cms-client/claves";
import { AxsAMedidaCompleta } from "@/components/vidriera/AxsAMedidaCompleta";
import { AxsAMedidaResumen } from "@/components/vidriera/AxsAMedidaResumen";
import { AxsCierre } from "@/components/vidriera/AxsCierre";
import { AxsContacto } from "@/components/vidriera/AxsContacto";
import { AxsLegales } from "@/components/vidriera/AxsDocumentoLegal";
import { AxsLujo } from "@/components/vidriera/AxsLujo";
import { AxsPanel } from "@/components/vidriera/AxsPanel";
import { AxsPasos } from "@/components/vidriera/AxsPasos";
import { AxsPlanesCompletos } from "@/components/vidriera/AxsPlanesCompletos";
import { AxsPlanesResumen } from "@/components/vidriera/AxsPlanesResumen";
import { AxsPortada } from "@/components/vidriera/AxsPortada";
import { AxsPreguntas, AxsPreguntasAbiertas } from "@/components/vidriera/AxsPreguntas";
import { AxsProposito } from "@/components/vidriera/AxsProposito";
import { AxsRubroDetalle } from "@/components/vidriera/AxsRubroDetalle";
import { AxsRubrosResumen } from "@/components/vidriera/AxsRubrosResumen";
import { AxsTestimonios } from "@/components/vidriera/AxsTestimonios";
import type { OpcionesDeLaVidriera } from "./contenido";
import { destinosConPagina, seccionDe, textoDelGenericoDe } from "./paginas";

/**
 * Lo que necesitan las exclusivas que muestran precios o botones al alta (D37, D39): los precios de la lista vigente (o `null` si no
 * llegaron), los textos de precio de `axsPlanes` (la sección es obligatoria, así que siempre están), las opciones del alta y el texto de
 * los botones del genérico con el alta cerrada, que es el de la portada (también obligatoria), y a qué páginas puede llevar su enlace
 * secundario.
 */
export interface DatosDelRegistro {
  precios: PreciosPublicos | null;
  textosDePrecio: SeccionDeAxsPlanes["textos"];
  opciones: OpcionesDeLaVidriera | null;
  textoDelBotonSinAlta: string | null;
  /** A qué páginas puede llevar el enlace secundario de la portada: las de las secciones que están (D91). */
  destinosConPagina: readonly DestinoDelEnlaceSecundario[];
}

/** Los datos del registro a partir del contenido: los textos de precio de `axsPlanes` y el texto sin alta de `axsPortada`. */
export function datosDelRegistroDe(contenido: ContenidoDeSitio, precios: PreciosPublicos | null, opciones: OpcionesDeLaVidriera | null): DatosDelRegistro {
  const planes = seccionDe(contenido, "axsPlanes");
  // Obligatoria en el molde `axs`: sin ella el contenido no es el de la vidriera.
  if (planes === null) throw new Error("El contenido de la vidriera no trae la sección axsPlanes.");
  return {
    precios,
    textosDePrecio: planes.textos,
    opciones,
    textoDelBotonSinAlta: seccionDe(contenido, "axsPortada")?.textoDelBotonSinAlta ?? null,
    destinosConPagina: destinosConPagina(contenido),
  };
}

/**
 * Las secciones del catálogo que la vidriera dibuja con componentes propios (D96, D106): el propósito, los pasos, las preguntas, los
 * testimonios y el contacto, todas las del molde `axs`, con el diseño de la maqueta y sobre la grilla de la página. Los del catálogo traen su propio ancho centrado, sus rellenos y sus títulos, y no
 * cambian porque los usan los otros sitios.
 */
const PROPIAS_DE_AXS = {
  proposito: { frase: AxsProposito },
  comoTrabajo: { pasos: AxsPasos },
  faq: { acordeon: AxsPreguntas, abierta: AxsPreguntasAbiertas },
  testimonios: { destacadoYLista: AxsTestimonios },
  contacto: { formulario: AxsContacto },
} as const satisfies Registro;

/**
 * El registro del catálogo sin los tipos que la vidriera dibuja con los suyos: `combinarRegistros` no deja que dos registros dibujen la
 * misma variante. Es una copia: el del catálogo, que comparten todos los sitios, queda igual.
 */
const CATALOGO_SIN_LAS_PROPIAS: Registro = Object.fromEntries(Object.entries(REGISTRO_DE_CATALOGO).filter(([tipo]) => !Object.hasOwn(PROPIAS_DE_AXS, tipo)));

/**
 * Qué componente dibuja cada sección de la vidriera, con los datos atados a los componentes que los muestran, como
 * `crearRegistroDeLujo(manifiesto)` ata el material (sección 7 del diseño). `inicio` dibuja el resumen de las secciones que tienen
 * página propia; `completa`, la sección entera (su página y la vista previa, que las dibuja todas). Son componentes síncronos: la vista
 * al costado, que dibuja en el navegador, usa los mismos.
 *
 * La portada, el panel y el cierre no tienen página propia: son los mismos en las dos. Los resúmenes de los rubros, los planes y el a
 * medida son del inicio; sus secciones enteras entran con sus páginas: los planes con `/planes` (tarea 9), los rubros con
 * `/rubros/<ruta>` (tarea 10: el detalle de cada rubro que se ofrece, que la página dibuja con su rubro solo), el a medida y el lujo con
 * `/a-medida` (tarea 11: los dos con los precios y los textos de precio de `axsPlanes`, D39), y los legales con `/legales/privacidad`
 * (tarea 12: cada documento que trae la sección). El lujo y los legales no van al inicio; el contacto, que tampoco, es el mismo en las dos.
 */
export function crearRegistroDeLaVidriera(datos: DatosDelRegistro, pagina: "inicio" | "completa"): Registro {
  const { precios, opciones, textosDePrecio } = datos;
  const textoDelGenerico = textoDelGenericoDe(datos.textoDelBotonSinAlta === null ? null : { textoDelBotonSinAlta: datos.textoDelBotonSinAlta }, opciones);
  const deTodaPagina: Registro = {
    axsPortada: { muestrario: (propiedades) => createElement(AxsPortada, { ...propiedades, opciones, destinosConPagina: datos.destinosConPagina }) },
    axsPanel: { celulares: AxsPanel },
    axsCierre: { llamado: (propiedades) => createElement(AxsCierre, { ...propiedades, textoDelGenerico }) },
  };
  const delInicio: Registro = {
    axsRubros: { filas: (propiedades) => createElement(AxsRubrosResumen, { ...propiedades, opciones, textoDelGenerico }) },
    axsPlanes: { dosPlanes: (propiedades) => createElement(AxsPlanesResumen, { ...propiedades, precios, textoDelGenerico }) },
    axsAMedida: { encargo: AxsAMedidaResumen },
  };
  const completas: Registro = {
    axsRubros: { filas: (propiedades) => createElement(AxsRubroDetalle, { ...propiedades, opciones, textoDelGenerico }) },
    axsPlanes: { dosPlanes: (propiedades) => createElement(AxsPlanesCompletos, { ...propiedades, precios, textoDelGenerico }) },
    axsAMedida: { encargo: (propiedades) => createElement(AxsAMedidaCompleta, { ...propiedades, precios, textosDePrecio }) },
    axsLujo: { grabacion: (propiedades) => createElement(AxsLujo, { ...propiedades, precios, textosDePrecio }) },
    axsLegales: { documento: AxsLegales },
  };
  return combinarRegistros(CATALOGO_SIN_LAS_PROPIAS, PROPIAS_DE_AXS, deTodaPagina, pagina === "inicio" ? delInicio : completas);
}
