import type { GlobalConfig, AccessArgs, Field, FilterOptions } from "payload";
import { ocultarSinPermiso, reglaDeGlobal } from "../permisos/acceso";

/**
 * Solo archivos de la clienta dueña del sitio. Payload lo aplica en el selector y lo valida al
 * guardar, así un id de archivo de otra clienta (o inexistente) se rechaza con 400. Lo usan los
 * campos de foto y de video.
 */
const soloArchivosDeLaClientaDelSitio: FilterOptions = async ({ req }) => ({
  clienta: { equals: (await idClientaSabrina(req)) ?? -1 },
});

/**
 * Imagen del sitio: la clienta la sube (o elige una ya subida) desde el panel.
 * El texto alternativo se carga en el medio, una sola vez por archivo.
 */
const campoImagen: Field = {
  name: "imagen",
  type: "upload",
  relationTo: "medios",
  required: true,
  filterOptions: soloArchivosDeLaClientaDelSitio,
  admin: {
    description: "Foto nueva o una ya cargada en la biblioteca. Formatos: JPG, PNG, WebP o AVIF.",
  },
};

/** Video del sitio: la clienta lo sube (o elige uno ya subido) a la biblioteca de videos. */
const campoVideo: Field = {
  name: "video",
  type: "upload",
  relationTo: "videos",
  required: true,
  filterOptions: soloArchivosDeLaClientaDelSitio,
  admin: {
    description: "Video nuevo o uno ya cargado en la biblioteca. Solo MP4, de hasta 10 MB.",
  },
};

/**
 * Cantidad máxima de reels del bloque. Pasa a ser un parámetro del panel de Axs cuando ese panel
 * exista (README de la pasarela de reels, sección Parámetros).
 */
const MAXIMO_DE_REELS = 8;

const MENSAJE_ENLACE_INVALIDO = "El enlace tiene que empezar con https://";

/**
 * El enlace de un reel termina en un `href` del sitio: solo se acepta vacío o una dirección
 * https:// válida, así un `javascript:...` no llega nunca al navegador (D7 de la pasarela de reels).
 * La API acepta cualquier JSON: un valor que no es texto se rechaza con el mismo mensaje.
 */
function validarEnlace(valor: unknown): true | string {
  if (valor === undefined || valor === null || valor === "") return true;
  if (typeof valor !== "string") return MENSAJE_ENLACE_INVALIDO;
  return valor.startsWith("https://") && URL.canParse(valor) ? true : MENSAJE_ENLACE_INVALIDO;
}

/**
 * Global singleton que contiene el contenido completo del sitio de Sabrina.
 * Modela los 14 bloques del DTO SitioSabrinaSchema como group/array fields tipados.
 * El endpoint /api/sitios/sabrina lee este global y ensambla el DTO.
 *
 * Campos en camelCase español (convenciones) → columnas snake_case generadas por el adaptador.
 *
 * Access control (permisos `sitio.ver` y `sitio.editar`, y la clienta del sitio):
 * - Leer y editar piden el permiso y que la clienta dueña del sitio esté entre las de la persona
 *   (quien administra todas las clientas la tiene siempre).
 * - Una persona de otra clienta no puede tocar este global aunque tenga el permiso.
 * - El endpoint público /api/sitios/sabrina usa Local API con overrideAccess:true (por defecto
 *   en la Local API de Payload), por lo que NO se ve afectado por estas restricciones.
 *
 * DEUDA FASE 3: este global es un singleton sin field `clienta` que lo vincule a un tenant.
 * El modelo multi-tenant correcto (un global o colección por tenant) queda pendiente para Fase 3.
 * Hoy el ownership se resuelve pragmáticamente: resolviendo el id de la clienta "sabrina" por slug
 * y comparándolo con las clientas de la persona. Ver D7 en decisiones.md.
 */

/** Slug de la clienta dueña de este global (constante de slug, no id numérico). */
const SLUG_CLIENTA_SABRINA = "sabrina" as const;

/**
 * Id de la clienta dueña de este global, resuelto por slug (no hardcodear el id numérico).
 * overrideAccess: true — consulta interna del sistema, no acción del usuario.
 */
async function idClientaSabrina(req: AccessArgs["req"]): Promise<number | undefined> {
  const resultado = await req.payload.find({
    collection: "clientas",
    where: { slug: { equals: SLUG_CLIENTA_SABRINA } },
    limit: 1,
    overrideAccess: true,
    req,
  });
  return resultado.docs[0]?.id;
}

export const SitioSabrina: GlobalConfig = {
  slug: "sitio-sabrina",
  // Sin bloqueo de documentos en ninguna colección ni global: así Payload no registra
  // `payload-locked-documents`, que deja a cualquiera con sesión ver y tocar los bloqueos de todas
  // las clientas (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  label: "Sitio de Sabrina",
  admin: {
    group: "Contenido del sitio",
    hidden: ocultarSinPermiso("sitio.ver"),
  },
  access: {
    // El endpoint público /api/sitios/sabrina usa Local API con overrideAccess (default),
    // así que este bloque no afecta al endpoint público.
    read: reglaDeGlobal("sitio.ver", idClientaSabrina),
    update: reglaDeGlobal("sitio.editar", idClientaSabrina),
  },
  fields: [
    // ─── config ──────────────────────────────────────────────────────────────
    {
      name: "config",
      type: "group",
      label: "Datos y colores",
      fields: [
        { name: "nombre", type: "text", required: true },
        { name: "acento", type: "text", required: true, admin: { description: "Color en formato hex. Ej: #D98BA0" } },
        { name: "acentoSuave", type: "text", required: true, admin: { description: "Variante clara del acento. Ej: #F3D9DD" } },
        { name: "whatsapp", type: "text", required: true, admin: { description: "Número completo sin + ni espacios. Ej: 5493704000000" } },
        { name: "instagram", type: "text" },
        { name: "tiktok", type: "text" },
      ],
    },
    // ─── hero ─────────────────────────────────────────────────────────────────
    {
      name: "hero",
      type: "group",
      label: "Portada",
      fields: [
        { name: "ctaPrimario", type: "text", required: true },
        { name: "ctaSecundario", type: "text", required: true },
        {
          name: "escenas",
          type: "array",
          labels: { singular: "Escena", plural: "Escenas" },
          minRows: 1,
          required: true,
          fields: [
            { name: "etiqueta", type: "text", required: true },
            { name: "titulo", type: "text", required: true, admin: { description: "Admite \\n para saltos de línea" } },
            { name: "copete", type: "text", required: true },
            campoImagen,
          ],
        },
      ],
    },
    // ─── sobreMi ─────────────────────────────────────────────────────────────
    {
      name: "sobreMi",
      type: "group",
      label: "Sobre mí",
      fields: [
        { name: "copete", type: "text", required: true },
        { name: "titulo", type: "text", required: true },
        {
          name: "parrafos",
          type: "array",
          label: "Párrafos",
          labels: { singular: "Párrafo", plural: "Párrafos" },
          required: true,
          fields: [{ name: "texto", type: "text", required: true }],
        },
        campoImagen,
      ],
    },
    // ─── proposito ───────────────────────────────────────────────────────────
    {
      name: "proposito",
      type: "group",
      label: "Propósito",
      fields: [
        { name: "icono", type: "text", required: true, admin: { description: "Nombre del icono Phosphor. Ej: flower-lotus" } },
        { name: "texto", type: "text", required: true },
      ],
    },
    // ─── pilares ─────────────────────────────────────────────────────────────
    {
      name: "pilares",
      type: "group",
      label: "Lo que hago",
      fields: [
        { name: "titulo", type: "text", required: true },
        { name: "copete", type: "text", required: true },
        {
          name: "pilares",
          type: "array",
          labels: { singular: "Pilar", plural: "Pilares" },
          required: true,
          fields: [
            { name: "icono", type: "text", required: true },
            { name: "titulo", type: "text", required: true },
            { name: "descripcion", type: "text", required: true },
            { name: "nota", type: "text" },
            {
              name: "variante",
              type: "select",
              options: [
                { label: "Grande", value: "grande" },
                { label: "Compacto", value: "compacto" },
                { label: "Banda", value: "banda" },
              ],
              defaultValue: "compacto",
              required: true,
            },
          ],
        },
      ],
    },
    // ─── reels ───────────────────────────────────────────────────────────────
    // Sección opcional: sin reels cargados, el sitio no la muestra.
    {
      name: "reels",
      type: "group",
      label: "Reels",
      fields: [
        { name: "titulo", type: "text" },
        { name: "copete", type: "text" },
        {
          name: "reels",
          type: "array",
          labels: { singular: "Reel", plural: "Reels" },
          maxRows: MAXIMO_DE_REELS,
          admin: { description: `Hasta ${MAXIMO_DE_REELS} reels. El sitio los muestra de a uno, en este orden.` },
          fields: [
            { name: "titulo", type: "text", required: true },
            { name: "descripcion", type: "text" },
            campoVideo,
            // Se llama `imagen` como las demás fotos del sitio: así hereda la protección de borrado
            // y el filtro por clienta (D6 de la pasarela de reels).
            {
              ...campoImagen,
              label: "Portada",
              admin: {
                description:
                  "Se ve antes de que arranque el video y cuando no se puede reproducir. Formatos: JPG, PNG, WebP o AVIF.",
              },
            },
            {
              name: "enlace",
              type: "text",
              validate: validarEnlace,
              admin: { description: "Dirección del reel completo, por ejemplo en Instagram. Empieza con https://" },
            },
          ],
        },
      ],
    },
    // ─── pack ────────────────────────────────────────────────────────────────
    {
      name: "pack",
      type: "group",
      label: "Pack",
      fields: [
        { name: "etiqueta", type: "text", required: true },
        { name: "titulo", type: "text", required: true },
        { name: "descripcion", type: "text", required: true },
        {
          name: "incluye",
          type: "array",
          label: "Incluye",
          labels: { singular: "Ítem", plural: "Ítems" },
          required: true,
          fields: [{ name: "item", type: "text", required: true }],
        },
        { name: "cita", type: "text", required: true },
        campoImagen,
      ],
    },
    // ─── comoTrabajo ─────────────────────────────────────────────────────────
    {
      name: "comoTrabajo",
      type: "group",
      label: "Cómo trabajo",
      fields: [
        { name: "copete", type: "text", required: true },
        { name: "titulo", type: "text", required: true },
        {
          name: "pasos",
          type: "array",
          labels: { singular: "Paso", plural: "Pasos" },
          required: true,
          fields: [
            { name: "numero", type: "text", required: true },
            { name: "titulo", type: "text", required: true },
            { name: "descripcion", type: "text", required: true },
          ],
        },
      ],
    },
    // ─── experiencias ────────────────────────────────────────────────────────
    {
      name: "experiencias",
      type: "group",
      label: "Experiencias",
      fields: [
        { name: "titulo", type: "text", required: true },
        { name: "copete", type: "text", required: true },
        {
          name: "experiencias",
          type: "array",
          labels: { singular: "Experiencia", plural: "Experiencias" },
          required: true,
          fields: [
            { name: "titulo", type: "text", required: true },
            { name: "descripcion", type: "text", required: true },
            campoImagen,
          ],
        },
        {
          name: "tambienOrganizo",
          type: "array",
          label: "También organizo",
          labels: { singular: "Actividad", plural: "Actividades" },
          required: true,
          fields: [
            { name: "icono", type: "text", required: true },
            { name: "texto", type: "text", required: true },
          ],
        },
      ],
    },
    // ─── testimonios ─────────────────────────────────────────────────────────
    {
      name: "testimonios",
      type: "group",
      label: "Opiniones",
      fields: [
        { name: "titulo", type: "text", required: true },
        {
          name: "testimonios",
          type: "array",
          label: "Testimonios",
          labels: { singular: "Testimonio", plural: "Testimonios" },
          required: true,
          fields: [
            { name: "cita", type: "text", required: true },
            { name: "nombre", type: "text", required: true },
            { name: "rol", type: "text", required: true },
            { name: "destacado", type: "checkbox", defaultValue: false },
          ],
        },
      ],
    },
    // ─── marcas ──────────────────────────────────────────────────────────────
    {
      name: "marcas",
      type: "group",
      label: "Marcas",
      fields: [
        { name: "copete", type: "text", required: true },
        {
          name: "marcas",
          type: "array",
          labels: { singular: "Marca", plural: "Marcas" },
          required: true,
          fields: [{ name: "nombre", type: "text", required: true }],
        },
      ],
    },
    // ─── faq ─────────────────────────────────────────────────────────────────
    {
      name: "faq",
      type: "group",
      label: "Preguntas frecuentes",
      fields: [
        { name: "titulo", type: "text", required: true },
        {
          name: "items",
          type: "array",
          label: "Preguntas",
          labels: { singular: "Pregunta", plural: "Preguntas" },
          required: true,
          fields: [
            { name: "pregunta", type: "text", required: true },
            { name: "respuesta", type: "text", required: true },
          ],
        },
      ],
    },
    // ─── contacto ────────────────────────────────────────────────────────────
    {
      name: "contacto",
      type: "group",
      label: "Contacto",
      fields: [
        { name: "titulo", type: "text", required: true },
        { name: "descripcion", type: "text", required: true },
      ],
    },
    // ─── redes ───────────────────────────────────────────────────────────────
    {
      name: "redes",
      type: "group",
      label: "Redes",
      fields: [
        { name: "nombre", type: "text", required: true },
        { name: "descripcion", type: "text", required: true },
        {
          name: "redes",
          type: "array",
          labels: { singular: "Red", plural: "Redes" },
          required: true,
          fields: [
            { name: "icono", type: "text", required: true },
            { name: "etiqueta", type: "text", required: true },
            { name: "url", type: "text", required: true },
          ],
        },
        { name: "ubicacion", type: "text", required: true },
        { name: "nota", type: "text", required: true },
      ],
    },
  ],
};
