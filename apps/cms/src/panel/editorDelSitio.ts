import { ETIQUETAS_DE_TIPO, type TipoDeSeccion } from "@axs/cms-client/claves";
import type { Espacio } from "./eleccionDelEspacio";
import { TEXTOS_DEL_PANEL } from "./textos";

/**
 * El editor del sitio en pestañas (DP28) como datos: sus partes, el texto de la fila de cada sección, los atajos que
 * abren una parte y cuándo avisar que se está en otro espacio. Es puro y no importa `payload` ni Zod: lo usan la
 * configuración de `sitios`, el resumen, el buscador y los componentes de cliente del editor. Es presentación: lo que
 * se guarda y quién puede lo siguen decidiendo el acceso y las reglas del servidor.
 */

const TEXTOS = TEXTOS_DEL_PANEL.axs.editor;

/** Las partes del editor, en el orden de sus pestañas. */
export const PARTES_DEL_EDITOR = ["secciones", "contacto", "colores", "bandera", "buscadores"] as const;

export type ParteDelEditor = (typeof PARTES_DEL_EDITOR)[number];

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** «Secciones», «Contacto y enlaces», «Colores y movimiento», «Bandera», «Buscadores». */
export const ETIQUETAS_DE_LAS_PARTES: Readonly<Record<ParteDelEditor, string>> = TEXTOS.partes;

/**
 * Qué campos de `sitios` van en cada parte, en el orden de `PARTES_DEL_EDITOR` (DP28). `clienta`, `molde` y `nombre` quedan
 * arriba, fuera de las pestañas, y `generacion` al final, oculto. Los textos de los precios y los de las fotos ilustrativas van debajo de la
 * lista de secciones (D40). Lo usan la configuración de `sitios` (cada pestaña) y la regla del texto de ejemplo (el nombre de la
 * parte donde está un ajuste).
 */
export const CAMPOS_DE_CADA_PARTE: Readonly<Record<ParteDelEditor, readonly string[]>> = {
  secciones: ["secciones", "textosDePrecios", "textosDeFotos"],
  contacto: ["datosDeContacto", "cabecera", "pie", "botonFlotante"],
  colores: ["paleta", "estiloDeAnimacion"],
  bandera: ["bandera"],
  buscadores: ["seo"],
};

/** La parte del editor donde está un campo del primer nivel de `sitios`; ninguna si va fuera de las pestañas. */
export function parteDelCampo(nombre: string): ParteDelEditor | undefined {
  return PARTES_DEL_EDITOR.find((parte) => CAMPOS_DE_CADA_PARTE[parte].includes(nombre));
}

/** El nombre de la consulta que dice qué parte abrir: `<editor>?parte=colores`. */
export const CONSULTA_DE_LA_PARTE = "parte";

/**
 * Cómo se llama la fila de una sección en la lista: la etiqueta de su tipo, y «(oculta)» si el público no la ve. Un
 * tipo que el catálogo no conoce se nombra con su clave (no pasa con lo que guarda el servidor).
 */
export function textoDeLaFila(bloque: { blockType: string; visible?: boolean | null }): string {
  const etiqueta = Object.hasOwn(ETIQUETAS_DE_TIPO, bloque.blockType) ? ETIQUETAS_DE_TIPO[bloque.blockType as TipoDeSeccion] : bloque.blockType;
  return bloque.visible === false ? `${etiqueta} ${TEXTOS.oculta}` : etiqueta;
}

/**
 * El ícono de Phosphor de cada tipo de sección, para la fila de una sección sin fotos (como los plegables de la
 * maqueta). Un tipo nuevo del catálogo sin su ícono no compila.
 */
export const ICONOS_DE_TIPO: Readonly<Record<TipoDeSeccion, string>> = {
  faq: "question",
  testimonios: "quotes",
  sobreMi: "user-circle",
  contacto: "chat-circle-text",
  marcas: "storefront",
  comoTrabajo: "path",
  proposito: "sparkle",
  portada: "identification-card",
  galeria: "images",
  enlaces: "link",
  cifras: "chart-bar",
  propuestas: "tag",
  contenidos: "play-circle",
  // Las de productos del molde de perfumes: ninguno repite el de otra sección del mismo molde (D48 del molde de perfumerías).
  catalogo: "squares-four",
  destacados: "medal",
  promociones: "seal-percent",
  local: "map-pin",
  sabrinaHero: "image-square",
  sabrinaPilares: "squares-four",
  sabrinaExperiencias: "calendar-heart",
  sabrinaPack: "package",
  sabrinaReels: "video-camera",
  // Las de decants (tarea 11 del sitio de decants): ninguna repite el de otra sección de su molde ni de otro.
  decantsQueEs: "flask",
  decantsComoPedir: "list-numbers",
  decantsCombos: "gift",
  // Las de Axs (tareas 3 y 4 del sitio de Axs): ninguna repite el de otra sección de su molde ni de otro.
  axsPortada: "browsers",
  axsRubros: "swatches",
  axsPanel: "desktop",
  axsPlanes: "receipt",
  axsAMedida: "pencil-ruler",
  axsLujo: "film-reel",
  axsCierre: "megaphone-simple",
  axsLegales: "scales",
  // Las de lujo (tarea 6 del molde de perfumerías).
  pasarelaDeProductos: "film-strip",
  productoEstrella: "star-four",
};

/** El ícono de la fila de una sección; uno genérico para un tipo que el catálogo no conoce. */
export function iconoDeLaFila(blockType: string): string {
  return Object.hasOwn(ICONOS_DE_TIPO, blockType) ? ICONOS_DE_TIPO[blockType as TipoDeSeccion] : "square";
}

/** El id de una foto tal como lo guarda un campo: suelto, o el `id` del documento si llegó poblado. */
function idDeFoto(valor: unknown): number | null {
  if (typeof valor === "number" && Number.isInteger(valor)) return valor;
  if (esRegistro(valor) && "id" in valor) return idDeFoto(valor["id"]);
  return null;
}

/** Los campos que guardan una foto: `imagen` en casi todo y `portada` en cada publicación de los contenidos (`campoFotoDeCatalogo`). */
const CAMPOS_DE_FOTO: readonly string[] = ["imagen", "portada"];

/**
 * La primera foto (un campo `imagen`, o la `portada` de una pieza de contenidos) que hay en un trozo del sitio, en el orden en
 * que viene, o `null`. Las fotos de las secciones y de los ajustes se llaman `imagen` (`campoImagen`); la de cada publicación
 * de los contenidos, `portada`, así que sin ella la fila de esa sección y la tarjeta del resumen no tendrían miniatura. La usan
 * la fila de cada sección del editor y la tarjeta del resumen (`primeraFotoDelSitio`).
 */
export function primeraFotoEn(contenido: unknown): number | null {
  if (Array.isArray(contenido)) {
    for (const elemento of contenido) {
      const id = primeraFotoEn(elemento);
      if (id !== null) return id;
    }
    return null;
  }
  if (!esRegistro(contenido)) return null;
  for (const [clave, hijo] of Object.entries(contenido)) {
    const id = CAMPOS_DE_FOTO.includes(clave) ? idDeFoto(hijo) : primeraFotoEn(hijo);
    if (id !== null) return id;
  }
  return null;
}

/** La dirección del editor que abre esa parte: `<ruta>?parte=<parte>`, sumada a la consulta que ya tenga. */
export function rutaDeLaParte(rutaDelEditor: string, parte: ParteDelEditor): string {
  return `${rutaDelEditor}${rutaDelEditor.includes("?") ? "&" : "?"}${CONSULTA_DE_LA_PARTE}=${parte}`;
}

/** La parte que pide la consulta, o `null` si no pide una de las cinco. */
export function parteDeLaConsulta(valor: string | null | undefined): ParteDelEditor | null {
  return PARTES_DEL_EDITOR.find((parte) => parte === valor) ?? null;
}

/**
 * Las preferencias del documento con la pestaña de esa parte elegida. Payload 3.93.0 guarda la pestaña de un `tabs`
 * en las preferencias del documento, bajo `fields[<ruta del campo>].tabIndex` (un `tabs` sin nombre tiene la ruta
 * `_index-<lugar>`), y la lee una vez, al dibujarlo (`@payloadcms/ui/dist/fields/Tabs/index.js:107-126`). Conserva el
 * resto de las preferencias (las filas plegadas, por ejemplo) y no cambia las que recibe.
 */
export function preferenciasConLaParte(preferencias: unknown, rutaDeLasPestanas: string, parte: ParteDelEditor): Record<string, unknown> {
  const actuales = esRegistro(preferencias) ? preferencias : {};
  const campos = esRegistro(actuales["fields"]) ? actuales["fields"] : {};
  const delCampo = esRegistro(campos[rutaDeLasPestanas]) ? campos[rutaDeLasPestanas] : {};
  return {
    ...actuales,
    fields: { ...campos, [rutaDeLasPestanas]: { ...delCampo, tabIndex: PARTES_DEL_EDITOR.indexOf(parte) } },
  };
}

/** Un atajo del resumen o del buscador: adónde lleva y cómo se presenta. */
export interface Atajo {
  etiqueta: string;
  descripcion: string;
  /** Nombre del ícono de Phosphor, sin el prefijo `ph-`. */
  icono: string;
  ruta: string;
}

/** Lo que una persona puede subir a la biblioteca (`fotos.subir`, `videos.subir`). */
export interface QueSube {
  fotos: boolean;
  videos: boolean;
}

/**
 * El atajo para subir: lleva a la biblioteca del espacio y dice qué se puede subir («Subir fotos», «Subir videos» o
 * «Subir fotos o videos»). Sin decir qué, es de fotos.
 */
export function atajoDeSubir(rutaDeLaBiblioteca: string, queSube: QueSube = { fotos: true, videos: false }): Atajo {
  const { subir, subirVideos, subirFotosYVideos } = TEXTOS.atajos;
  const etiqueta = queSube.videos ? (queSube.fotos ? subirFotosYVideos : subirVideos) : subir.etiqueta;
  return { etiqueta, descripcion: subir.descripcion, icono: "upload-simple", ruta: rutaDeLaBiblioteca };
}

/**
 * Los atajos al sitio: «Cambiar la portada», «Ordenar las secciones», «Actualizar WhatsApp y enlaces» y «Cambiar los
 * colores», cada uno a su parte del editor, y con `puedeSubir` (`fotos.subir` o `videos.subir`) el de subir, que dice qué
 * se puede subir si se le pasa (`QueSube`; `true` es solo fotos). Quien
 * los ofrece decide antes si la persona puede editar el sitio (`sitio.editar`).
 */
export function atajosDelSitio(rutaDelEditor: string, rutaDeLaBiblioteca: string, puedeSubir: boolean | QueSube): Atajo[] {
  const { atajos } = TEXTOS;
  const alSitio: Atajo[] = [
    { ...atajos.portada, icono: "image-square", ruta: rutaDeLaParte(rutaDelEditor, "secciones") },
    { ...atajos.ordenar, icono: "arrows-down-up", ruta: rutaDeLaParte(rutaDelEditor, "secciones") },
    { ...atajos.contacto, icono: "whatsapp-logo", ruta: rutaDeLaParte(rutaDelEditor, "contacto") },
    { ...atajos.colores, icono: "palette", ruta: rutaDeLaParte(rutaDelEditor, "colores") },
  ];
  const queSube: QueSube = typeof puedeSubir === "boolean" ? { fotos: puedeSubir, videos: false } : puedeSubir;
  return queSube.fotos || queSube.videos ? [...alSitio, atajoDeSubir(rutaDeLaBiblioteca, queSube)] : alSitio;
}

/** El estado del sitio en la barra de guardar, con las claves de traducción de Payload (`version:<estado>`). */
export type EstadoDelSitio = "draft" | "published" | "changed" | "previouslyPublished" | "previouslyDraft";

/**
 * El estado que muestra la barra de guardar: el mismo cálculo que el `Status` de Payload 3.93.0
 * (`@payloadcms/ui/dist/elements/Status/index.js:51-60`): con cambios sin publicar sobre algo publicado, «Modificado»;
 * sin nada publicado, «Borrador»; si no, «Publicado».
 */
export function estadoDelSitio(documento: { hayPublicado: boolean; versionesSinPublicar: number; enLaPapelera: boolean }): EstadoDelSitio {
  if (documento.enLaPapelera) return documento.hayPublicado ? "previouslyPublished" : "previouslyDraft";
  if (!documento.hayPublicado) return "draft";
  return documento.versionesSinPublicar > 0 ? "changed" : "published";
}

/**
 * Si la barra ofrece volver a lo publicado. Payload lo ofrece a quien puede editar, pero volver a lo publicado es
 * guardar lo publicado como publicado: pide `sitio.publicar` (`hasPublishPermission`, que Payload calcula con la regla
 * de `update` y `_status: "published"`), y sin él respondía 403. A quien no puede no se le ofrece.
 */
export function ofreceVolverALoPublicado(estado: EstadoDelSitio, permisos: { puedeEditar: boolean; puedePublicar: boolean }): boolean {
  return estado === "changed" && permisos.puedeEditar && permisos.puedePublicar;
}

/**
 * Si la barra de guardar le explica a quien edita sin poder publicar que sus cambios quedan guardados y los publica otra
 * persona: sin eso, «Modificado» y solo «Guardar borrador» se leen como «no funcionó».
 */
export function avisaQueEsperaPublicar(estado: EstadoDelSitio, permisos: { puedeEditar: boolean; puedePublicar: boolean }): boolean {
  return (estado === "changed" || estado === "draft") && permisos.puedeEditar && !permisos.puedePublicar;
}

/**
 * Si el editor avisa que se está en otro espacio: el sitio es de un cliente que no es el del espacio, también desde el
 * espacio Axs. El cajón de elegir una foto o un video aplica el filtro del espacio (`baseFilter`) además del del cliente
 * del sitio; y lo que se sube desde ahí toma el cliente del espacio. Sin espacio no avisa: no hay a cuál pasar.
 */
export function hayQueAvisarDelEspacio(espacio: Espacio | null, idClienta: number): boolean {
  if (espacio === null) return false;
  return espacio.tipo === "axs" || espacio.clienta !== idClienta;
}
