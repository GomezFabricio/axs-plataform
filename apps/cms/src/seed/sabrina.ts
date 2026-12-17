import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";
import { sitioSabrina } from "@axs/cms-client/fixtures";
import { MAXIMO_DE_PERSONAS_INICIAL } from "../collections/Clientas";
import { ACTOR_DE_SISTEMA } from "../permisos/actorDeSistema";
import { copiarSitioDeSabrina } from "../scripts/copiarSitioDeSabrina";

/**
 * La carga inicial guarda el global sitio-sabrina como el actor de sistema (`ACTOR_DE_SISTEMA`),
 * que no existe en la colección usuarios.
 *
 * Por qué existe: desde Payload 3.90.0, una actualización de global por la Local API valida el
 * `filterOptions` de los campos imagen con el control de acceso aplicado, porque la operación de
 * globals no le pasa `overrideAccess` a la validación (la de colecciones sí). Ese filtro consulta
 * `medios.clienta`, cuyo acceso de lectura rechaza una consulta sin usuario, así que sin actor
 * cada imagen válida se rechazaba. Visto en 3.93.0 y todavía presente en 3.94.2: al actualizar
 * Payload, comprobar si la operación de globals ya pasa `overrideAccess` y, si es así, quitarlo.
 *
 * Alcance: su `id: 0` no existe en la tabla `usuarios`. El bloqueo de documentos de Payload ya
 * está activo por defecto y la carga corre con él sin problema, porque comprobar el estado del
 * bloqueo solo lee y borra bloqueos. El riesgo aparece únicamente si algún día se suma una función
 * que escriba el id del usuario que actúa en una columna con clave foránea (por ejemplo, versiones
 * con autor): ahí el actor tendría que pasar a ser un usuario real. En esa llamada `overrideAccess`
 * conserva su valor por defecto; el actor solo alimenta la validación del filtro de imágenes.
 */

/**
 * Seed del tenant Sabrina: crea la clienta, sube las imágenes de referencia como medios y los
 * clips de los reels como videos, y carga el global sitio-sabrina con el contenido de
 * fixtures/sabrina.ts. Al final copia el global a la colección `sitios` (`copiarSitioDeSabrina`), que es de
 * donde sale lo que sirve `/api/sitios/sabrina` desde la tarea 11.
 * Idempotente: re-correrlo no duplica datos. **No reinicia el contenido del sitio:** si Sabrina ya tiene su
 * sitio en `sitios`, la copia responde `yaExistia` y lo deja como está, así que volver al contenido de
 * referencia pide borrar antes ese sitio. La tarea 19 lo resuelve cargando el contenido nuevo con
 * `cargarContenidoDeSabrina`, que crea o reemplaza.
 */
/** Carpeta public/ del sitio: las rutas de imagen y de video del fixture (/assets/...) son relativas a ella. */
const DIR_PUBLIC_SITIO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../sites/influencers/sabrina/public",
);

/**
 * Devuelve el id del medio para una imagen del fixture, subiéndola si todavía no existe.
 * Idempotente: identifica el medio por nombre de archivo dentro de los medios de la clienta.
 */
export async function asegurarMedio(
  payload: Payload,
  clientaId: string | number,
  imagen: { url: string; textoAlternativo: string },
): Promise<number> {
  const archivo = path.basename(imagen.url);
  const existentes = await payload.find({
    collection: "medios",
    where: { filename: { equals: archivo }, clienta: { equals: Number(clientaId) } },
    limit: 1,
  });
  if (existentes.docs[0]) return existentes.docs[0].id;

  const medio = await payload.create({
    collection: "medios",
    data: { textoAlternativo: imagen.textoAlternativo, clienta: Number(clientaId) },
    filePath: path.join(DIR_PUBLIC_SITIO, imagen.url),
  });
  payload.logger.info(`Medio subido: ${archivo} (id: ${medio.id})`);
  return medio.id;
}

/**
 * Devuelve el id del video de un reel del fixture, subiéndolo si todavía no existe. `nombre` es
 * el título del reel. Idempotente como asegurarMedio: identifica el video por nombre de archivo
 * dentro de los videos de la clienta.
 */
export async function asegurarVideo(
  payload: Payload,
  clientaId: string | number,
  video: { url: string },
  nombre: string,
): Promise<number> {
  const archivo = path.basename(video.url);
  const existentes = await payload.find({
    collection: "videos",
    where: { filename: { equals: archivo }, clienta: { equals: Number(clientaId) } },
    limit: 1,
  });
  if (existentes.docs[0]) return existentes.docs[0].id;

  const creado = await payload.create({
    collection: "videos",
    data: { nombre, clienta: Number(clientaId) },
    filePath: path.join(DIR_PUBLIC_SITIO, video.url),
  });
  payload.logger.info(`Video subido: ${archivo} (id: ${creado.id})`);
  return creado.id;
}

export async function seedSabrina(payload: Payload): Promise<void> {
  // ── 1. Crear o reusar la clienta Sabrina ─────────────────────────────────
  const existentes = await payload.find({
    collection: "clientas",
    where: { slug: { equals: "sabrina" } },
    limit: 1,
  });

  let clientaId: string | number;

  if (existentes.docs.length === 0) {
    const clienta = await payload.create({
      collection: "clientas",
      data: {
        nombre: sitioSabrina.config.nombre,
        slug: "sabrina",
        dominio: undefined,
        estaActiva: true,
        maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL,
      },
    });
    clientaId = clienta.id;
    payload.logger.info(`Cliente Sabrina creado (id: ${clientaId})`);
  } else {
    clientaId = existentes.docs[0]!.id;
    payload.logger.info(`Cliente Sabrina ya existe (id: ${clientaId}), se omite creación`);
  }

  // ── 2. Subir las imágenes y los videos de referencia ─────────────────────
  // En serie: asegurarMedio deduplica por nombre de archivo y hero-1/hero-2 se repiten.
  const imagenesEscenas: number[] = [];
  for (const e of sitioSabrina.hero.escenas) {
    imagenesEscenas.push(await asegurarMedio(payload, clientaId, e.imagen));
  }
  const imagenSobreMi = await asegurarMedio(payload, clientaId, sitioSabrina.sobreMi.imagen);
  const imagenPack = await asegurarMedio(payload, clientaId, sitioSabrina.pack.imagen);
  const archivosReels: Array<{ video: number; imagen: number }> = [];
  for (const r of sitioSabrina.reels.reels) {
    archivosReels.push({
      video: await asegurarVideo(payload, clientaId, r.video, r.titulo),
      imagen: await asegurarMedio(payload, clientaId, r.imagen),
    });
  }
  const imagenesExperiencias: number[] = [];
  for (const e of sitioSabrina.experiencias.experiencias) {
    imagenesExperiencias.push(await asegurarMedio(payload, clientaId, e.imagen));
  }

  // ── 3. Cargar el global sitio-sabrina ────────────────────────────────────
  // Payload globals son singletons; updateGlobal es idempotente.
  await payload.updateGlobal({
    slug: "sitio-sabrina",
    user: ACTOR_DE_SISTEMA,
    data: {
      config: {
        nombre: sitioSabrina.config.nombre,
        acento: sitioSabrina.config.acento,
        acentoSuave: sitioSabrina.config.acentoSuave,
        whatsapp: sitioSabrina.config.whatsapp,
        instagram: sitioSabrina.config.instagram,
        tiktok: sitioSabrina.config.tiktok,
      },
      hero: {
        ctaPrimario: sitioSabrina.hero.ctaPrimario,
        ctaSecundario: sitioSabrina.hero.ctaSecundario,
        escenas: sitioSabrina.hero.escenas.map((e, i) => ({
          etiqueta: e.etiqueta,
          titulo: e.titulo,
          copete: e.copete,
          imagen: imagenesEscenas[i]!,
        })),
      },
      sobreMi: {
        copete: sitioSabrina.sobreMi.copete,
        titulo: sitioSabrina.sobreMi.titulo,
        parrafos: sitioSabrina.sobreMi.parrafos.map((p) => ({ texto: p })),
        imagen: imagenSobreMi,
      },
      proposito: {
        icono: sitioSabrina.proposito.icono,
        texto: sitioSabrina.proposito.texto,
      },
      pilares: {
        titulo: sitioSabrina.pilares.titulo,
        copete: sitioSabrina.pilares.copete,
        pilares: sitioSabrina.pilares.pilares.map((p) => ({
          icono: p.icono,
          titulo: p.titulo,
          descripcion: p.descripcion,
          nota: p.nota,
          variante: p.variante ?? "compacto",
        })),
      },
      reels: {
        titulo: sitioSabrina.reels.titulo,
        copete: sitioSabrina.reels.copete,
        reels: sitioSabrina.reels.reels.map((r, i) => ({
          titulo: r.titulo,
          descripcion: r.descripcion,
          video: archivosReels[i]!.video,
          imagen: archivosReels[i]!.imagen,
          enlace: r.enlace,
        })),
      },
      pack: {
        etiqueta: sitioSabrina.pack.etiqueta,
        titulo: sitioSabrina.pack.titulo,
        descripcion: sitioSabrina.pack.descripcion,
        incluye: sitioSabrina.pack.incluye.map((i) => ({ item: i })),
        cita: sitioSabrina.pack.cita,
        imagen: imagenPack,
      },
      comoTrabajo: {
        copete: sitioSabrina.comoTrabajo.copete,
        titulo: sitioSabrina.comoTrabajo.titulo,
        pasos: sitioSabrina.comoTrabajo.pasos.map((p) => ({
          numero: p.numero,
          titulo: p.titulo,
          descripcion: p.descripcion,
        })),
      },
      experiencias: {
        titulo: sitioSabrina.experiencias.titulo,
        copete: sitioSabrina.experiencias.copete,
        experiencias: sitioSabrina.experiencias.experiencias.map((e, i) => ({
          titulo: e.titulo,
          descripcion: e.descripcion,
          imagen: imagenesExperiencias[i]!,
        })),
        tambienOrganizo: sitioSabrina.experiencias.tambienOrganizo.map((t) => ({
          icono: t.icono,
          texto: t.texto,
        })),
      },
      testimonios: {
        titulo: sitioSabrina.testimonios.titulo,
        testimonios: sitioSabrina.testimonios.testimonios.map((t) => ({
          cita: t.cita,
          nombre: t.nombre,
          rol: t.rol,
          destacado: t.destacado ?? false,
        })),
      },
      marcas: {
        copete: sitioSabrina.marcas.copete,
        marcas: sitioSabrina.marcas.marcas.map((m) => ({ nombre: m })),
      },
      faq: {
        titulo: sitioSabrina.faq.titulo,
        items: sitioSabrina.faq.items.map((i) => ({
          pregunta: i.pregunta,
          respuesta: i.respuesta,
        })),
      },
      contacto: {
        titulo: sitioSabrina.contacto.titulo,
        descripcion: sitioSabrina.contacto.descripcion,
      },
      redes: {
        nombre: sitioSabrina.redes.nombre,
        descripcion: sitioSabrina.redes.descripcion,
        redes: sitioSabrina.redes.redes.map((r) => ({
          icono: r.icono,
          etiqueta: r.etiqueta,
          url: r.url,
        })),
        ubicacion: sitioSabrina.redes.ubicacion,
        nota: sitioSabrina.redes.nota,
      },
    },
  });

  payload.logger.info("Global sitio-sabrina cargado con el contenido del fixture");

  // ── 4. Copiar el global a la colección de sitios ─────────────────────────
  const copia = await copiarSitioDeSabrina(payload);
  if (copia.estado === "detenido") {
    throw new Error(
      "El global sitio-sabrina ya quedó cargado, pero no se pudo copiar su contenido a la colección de sitios " +
        `(el sitio de Sabrina no se creó):\n${copia.motivos.join("\n")}`,
    );
  }
  payload.logger.info(
    copia.estado === "copiado"
      ? `Sitio de Sabrina creado en la colección de sitios (id: ${copia.idDelSitio})`
      : `El sitio de Sabrina ya existe en la colección de sitios (id: ${copia.idDelSitio}): no se reescribe`,
  );
}
