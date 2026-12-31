/**
 * Los archivos que la carga del sitio de Axs busca en la carpeta de capturas (D64, B7): su nombre, el campo del sitio que llenan y
 * quién los produce. Es el contrato entre la carga (`sitioDeAxs.ts`, que los sube) y el script de la tarea 8 (`ejemplos.mjs`, que los
 * escribe): los dos usan estos nombres y un test compara los del script con esta lista. Vive en un archivo sin importaciones para que
 * `sites/axs` pueda leerla sin cargar Payload; `sitioDeAxs.ts` la reexporta.
 *
 * `<clave>` es la clave del molde del rubro (`marcaPersonal`, `comercios`, `perfumes`), nunca la ruta de su página; `<paleta>`, la clave de una paleta
 * de ese molde (`lapacho`, `azahar`). Una paleta por muestra, a 1440 de ancho para el escritorio y a 390 para el celular. El video, el
 * póster y la captura del lujo no están acá: se suben desde el panel (tarea 11). Lo que falta en la carpeta, o todo sin carpeta, lo
 * cubre la foto de prueba de la aplicación genérica.
 *
 * Cada entrada trae también el texto alternativo con el que la carga sube la foto (el de la maqueta aprobada, D63).
 */

export interface CapturaDelSitioDeAxs {
  /** El nombre del archivo, tal cual se busca en la carpeta de capturas. */
  readonly nombre: string;
  /** Qué campo del sitio llena. */
  readonly campo: string;
  /** Quién produce el archivo. */
  readonly produce: string;
  /** El texto alternativo de la foto. */
  readonly textoAlternativo: string;
}

const EL_SCRIPT = "el script de la tarea 8 (ejemplos.mjs)";

/** Los rubros de la vidriera con sus muestras (sección 14 del diseño): la primera paleta de cada uno es la de la maqueta (D63). */
const MUESTRAS_DE_LOS_RUBROS = [
  {
    clave: "marcaPersonal",
    paletas: [
      { clave: "lapacho", etiqueta: "Lapacho" },
      { clave: "banado", etiqueta: "Bañado" },
      { clave: "laguna", etiqueta: "Laguna" },
      { clave: "noche", etiqueta: "Noche" },
    ],
    descripcion: (etiqueta: string) => `La portada del sitio de Rocío Villalba con la paleta ${etiqueta}`,
  },
  {
    clave: "comercios",
    paletas: [
      { clave: "lapacho", etiqueta: "Lapacho" },
      { clave: "banado", etiqueta: "Bañado" },
      { clave: "laguna", etiqueta: "Laguna" },
      { clave: "noche", etiqueta: "Noche" },
    ],
    descripcion: (etiqueta: string) => `El catálogo de Tienda Costanera con la paleta ${etiqueta}`,
  },
  {
    clave: "perfumes",
    paletas: [
      { clave: "azahar", etiqueta: "Azahar" },
      { clave: "iris", etiqueta: "Iris" },
      { clave: "oud", etiqueta: "Oud" },
    ],
    descripcion: (etiqueta: string) => `El catálogo de Perfumería Acosta con la paleta ${etiqueta}`,
  },
] as const;

const MUESTRAS: readonly CapturaDelSitioDeAxs[] = MUESTRAS_DE_LOS_RUBROS.flatMap(({ clave, paletas, descripcion }) =>
  paletas.flatMap(({ clave: paleta, etiqueta }, posicion) => [
    {
      nombre: `${clave}-${paleta}-1440.jpg`,
      campo:
        posicion === 0
          ? `axsRubros.rubros[${clave}].muestras[${paleta}].imagen y axsRubros.rubros[${clave}].ejemplos[0].imagen`
          : `axsRubros.rubros[${clave}].muestras[${paleta}].imagen`,
      produce: EL_SCRIPT,
      textoAlternativo: descripcion(etiqueta),
    },
    {
      nombre: `${clave}-${paleta}-390.jpg`,
      campo: `axsRubros.rubros[${clave}].muestras[${paleta}].imagenCelular`,
      produce: EL_SCRIPT,
      textoAlternativo: `${descripcion(etiqueta)}, en el celular`,
    },
  ]),
);

export const CAPTURAS_DEL_SITIO_DE_AXS: readonly CapturaDelSitioDeAxs[] = [
  {
    nombre: "portada-abanico.png",
    campo: "axsPortada.imagen",
    produce: EL_SCRIPT,
    textoAlternativo:
      "Cinco capturas de celular de dos sitios de muestra: el de Rocío Villalba, una fotógrafa de Formosa, en las paletas Lapacho, Laguna y Noche, y el de Perfumería Acosta en Azahar y Oud.",
  },
  {
    nombre: "portada-celular.png",
    campo: "axsPortada.imagenCelular",
    produce: EL_SCRIPT,
    textoAlternativo: "El sitio de Rocío Villalba, una fotógrafa de Formosa, con su paleta Lapacho: su foto con la cámara, su nombre y el botón para escribirle.",
  },
  ...MUESTRAS,
  {
    nombre: "decants-catalogo.jpg",
    campo: "axsAMedida.ejemplos[0].imagen (el de Decants)",
    produce: `${EL_SCRIPT}, desde el sitio de decants (3105)`,
    textoAlternativo: "El catálogo de Decants: los filtros por casa, momento y estación, y los frascos sobre fondo verde.",
  },
  {
    // La imagen principal de /a-medida: la portada de Sabrina, así decants no se ve tres veces seguidas (en el ejemplo y en el lujo, D108).
    nombre: "sabrina-1440.jpg",
    campo: "axsAMedida.imagen",
    produce: `${EL_SCRIPT}, con la dirección de Sabrina que se le pase`,
    textoAlternativo: "La portada del sitio de Sabrina Báez en la compu: su foto de cuerpo entero sobre rosa, su nombre y el título creadora de comunidad.",
  },
  {
    nombre: "sabrina-390.jpg",
    campo: "axsAMedida.ejemplos[1].imagen (el de Sabrina)",
    produce: `${EL_SCRIPT}, con la dirección de Sabrina que se le pase`,
    textoAlternativo: "El sitio de Sabrina Báez en el celular: su foto de cuerpo entero sobre rosa y el título creadora de comunidad.",
  },
  {
    nombre: "panel-1.jpg",
    campo: "axsPanel.capturas[0].imagen",
    produce: "a mano, en la tarea 8: un recorte de una captura del panel a 1440",
    textoAlternativo: "El panel: la lista de paletas del sitio, con Frambuesa elegida, y al costado el sitio con esos colores.",
  },
  {
    nombre: "panel-2.jpg",
    campo: "axsPanel.capturas[1].imagen",
    produce: "a mano, en la tarea 8: un recorte de una captura del panel a 1440",
    textoAlternativo: "El panel: las secciones del sitio en una lista, cada una con su asa para arrastrarla.",
  },
  {
    nombre: "panel-3.jpg",
    campo: "axsPanel.capturas[2].imagen",
    produce: "a mano, en la tarea 8: un recorte de una captura del panel a 1440",
    textoAlternativo: "La vista al costado del panel: el sitio de Ana Gauna con su título nuevo, Ana Gauna, fotos para tu negocio, antes de publicarlo.",
  },
];
