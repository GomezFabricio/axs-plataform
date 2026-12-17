import type { ContenidoDeSitio, Medio, SeccionDe, SitioSabrina, TipoDeSeccion } from "@axs/cms-client";
import { PALETAS } from "@axs/secciones/paletas";

/**
 * El cliente cuyo sitio sirve el contrato de hoy: `/api/sitios/sabrina` es una ruta de un solo sitio (DP24). Un
 * slug, no un texto visible. Lo usa la ruta. La regla transitoria de publicación (D78) que también lo usaba
 * se quitó en la tarea 13: el sitio ya lee el contrato nuevo y nadie del repositorio lee esta ruta. Se va con
 * el contrato viejo (tarea 19).
 */
export const SLUG_DEL_SITIO_QUE_SIRVE_EL_CONTRATO_VIEJO = "sabrina";

/**
 * Las rutas del contrato viejo que el modelo nuevo no guarda (D36): el Instagram y el TikTok de la
 * configuración, que el sitio no muestra. El acento y el acento suave sí salen, de la paleta. Un test
 * exige que esta lista sea exactamente lo que la salida armada desde el global tiene y el adaptador no.
 */
export const DESCARTADOS_DEL_CONTRATO_VIEJO = ["config.instagram", "config.tiktok"] as const;

/** Una foto copiada campo por campo, como la arma la ruta de hoy: las medidas solo si están. */
function aMedio(medio: Medio): Medio {
  return {
    url: medio.url,
    textoAlternativo: medio.textoAlternativo,
    ...(medio.ancho !== undefined ? { ancho: medio.ancho } : {}),
    ...(medio.alto !== undefined ? { alto: medio.alto } : {}),
  };
}

/** La foto de una sección que no está: la dirección y el texto vacíos, como un campo sin foto. */
const MEDIO_VACIO: Medio = { url: "", textoAlternativo: "" };

function seccionDe<T extends TipoDeSeccion>(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> | undefined {
  return contenido.secciones.find((seccion): seccion is SeccionDe<T> => seccion.tipo === tipo);
}

/**
 * El contrato de hoy (`SitioSabrina`, lo que lee el sitio de Sabrina hasta que pase al nuevo) armado desde el
 * contenido nuevo. Es pura: no toca la base. Cada campo se copia por su nombre, así lo que el contrato nuevo
 * trae de más (la bandera, el SEO, la variante, el id de cada sección) no sale.
 *
 * - `config.acento` y `config.acentoSuave` salen de la paleta del sitio (DP12).
 * - El lugar de cada pilar vuelve a llamarse `variante` (DP4); una nota nula no llega.
 * - La acción de un reel vuelve a ser su `enlace`, y texto vacío si no hay (DP4).
 * - Los enlaces del pie vuelven a ser las redes, con el texto como etiqueta (DP25).
 *
 * **Una sección que no está** (oculta: el contenido nuevo solo trae las visibles) sale vacía: textos vacíos,
 * listas vacías y una foto sin dirección, que es lo que ya hacía la ruta con la sección de reels de una base
 * sin ella. El contrato viejo no sabe de secciones ocultas: un sitio de Sabrina anterior a la tarea 13 las
 * dibuja todas, así que una oculta queda como un bloque vacío en lugar de tirar la página. El sitio nuevo
 * (tarea 13) no lee esta ruta; la usa quien todavía sirva una versión vieja del sitio hasta la tarea 19.
 *
 * Una paleta sin valores no se adapta: lanza, en lugar de inventar un color.
 */
export function armarContratoViejo(contenido: ContenidoDeSitio): SitioSabrina {
  const { ajustes } = contenido;
  const paleta = PALETAS[ajustes.paleta];
  if (paleta === undefined) {
    throw new Error(`La paleta ${ajustes.paleta} no tiene valores: no se puede armar el contrato viejo.`);
  }

  const hero = seccionDe(contenido, "sabrinaHero");
  const sobreMi = seccionDe(contenido, "sobreMi");
  const proposito = seccionDe(contenido, "proposito");
  const pilares = seccionDe(contenido, "sabrinaPilares");
  const reels = seccionDe(contenido, "sabrinaReels");
  const pack = seccionDe(contenido, "sabrinaPack");
  const comoTrabajo = seccionDe(contenido, "comoTrabajo");
  const experiencias = seccionDe(contenido, "sabrinaExperiencias");
  const testimonios = seccionDe(contenido, "testimonios");
  const marcas = seccionDe(contenido, "marcas");
  const faq = seccionDe(contenido, "faq");
  const contacto = seccionDe(contenido, "contacto");

  return {
    config: {
      nombre: ajustes.nombre,
      acento: paleta.acento,
      acentoSuave: paleta.acentoSuave,
      whatsapp: ajustes.datosDeContacto.whatsapp,
    },
    hero: {
      ctaPrimario: hero?.botonPrincipal.texto ?? "",
      ctaSecundario: hero?.botonSecundario.texto ?? "",
      escenas: (hero?.escenas ?? []).map((escena) => ({
        etiqueta: escena.etiqueta,
        titulo: escena.titulo,
        copete: escena.copete,
        imagen: aMedio(escena.imagen),
      })),
    },
    sobreMi: {
      copete: sobreMi?.copete ?? "",
      titulo: sobreMi?.titulo ?? "",
      parrafos: [...(sobreMi?.parrafos ?? [])],
      imagen: aMedio(sobreMi?.imagen ?? MEDIO_VACIO),
    },
    proposito: { icono: proposito?.icono ?? "", texto: proposito?.texto ?? "" },
    pilares: {
      titulo: pilares?.titulo ?? "",
      copete: pilares?.copete ?? "",
      pilares: (pilares?.pilares ?? []).map((pilar) => ({
        icono: pilar.icono,
        titulo: pilar.titulo,
        descripcion: pilar.descripcion,
        ...(pilar.nota !== null ? { nota: pilar.nota } : {}),
        variante: pilar.lugar,
      })),
    },
    reels: {
      titulo: reels?.titulo ?? "",
      copete: reels?.copete ?? "",
      reels: (reels?.reels ?? []).map((reel) => ({
        titulo: reel.titulo,
        descripcion: reel.descripcion,
        video: { url: reel.video.url },
        imagen: aMedio(reel.imagen),
        enlace: reel.accion?.url ?? "",
      })),
    },
    pack: {
      etiqueta: pack?.etiqueta ?? "",
      titulo: pack?.titulo ?? "",
      descripcion: pack?.descripcion ?? "",
      incluye: [...(pack?.incluye ?? [])],
      cita: pack?.cita ?? "",
      imagen: aMedio(pack?.imagen ?? MEDIO_VACIO),
    },
    comoTrabajo: {
      copete: comoTrabajo?.copete ?? "",
      titulo: comoTrabajo?.titulo ?? "",
      pasos: (comoTrabajo?.pasos ?? []).map((paso) => ({ numero: paso.numero, titulo: paso.titulo, descripcion: paso.descripcion })),
    },
    experiencias: {
      titulo: experiencias?.titulo ?? "",
      copete: experiencias?.copete ?? "",
      experiencias: (experiencias?.experiencias ?? []).map((experiencia) => ({
        titulo: experiencia.titulo,
        descripcion: experiencia.descripcion,
        imagen: aMedio(experiencia.imagen),
      })),
      tambienOrganizo: (experiencias?.tambienOrganizo ?? []).map((actividad) => ({ icono: actividad.icono, texto: actividad.texto })),
    },
    testimonios: {
      titulo: testimonios?.titulo ?? "",
      testimonios: (testimonios?.testimonios ?? []).map((testimonio) => ({
        cita: testimonio.cita,
        nombre: testimonio.nombre,
        rol: testimonio.rol,
        destacado: testimonio.destacado,
      })),
    },
    marcas: { copete: marcas?.copete ?? "", marcas: [...(marcas?.marcas ?? [])] },
    faq: {
      titulo: faq?.titulo ?? "",
      items: (faq?.items ?? []).map((item) => ({ pregunta: item.pregunta, respuesta: item.respuesta })),
    },
    contacto: { titulo: contacto?.titulo ?? "", descripcion: contacto?.descripcion ?? "" },
    redes: {
      nombre: ajustes.pie.nombre,
      descripcion: ajustes.pie.descripcion,
      redes: ajustes.pie.enlaces.map((enlace) => ({ icono: enlace.icono, etiqueta: enlace.texto, url: enlace.url })),
      ubicacion: ajustes.datosDeContacto.ubicacion,
      nota: ajustes.pie.nota,
    },
  };
}
