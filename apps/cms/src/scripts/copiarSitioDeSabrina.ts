import { ValidationError } from "payload";
import type { Payload } from "payload";
import { ETIQUETAS_DE_TIPO, MOLDES, type ClavePaleta, type Molde, type TipoDeSeccion } from "@axs/cms-client";
import { PALETAS } from "@axs/secciones/paletas";
import type { SitioSabrina as SitioSabrinaGlobal } from "../payload-types";
import { ACTOR_DE_SISTEMA } from "../permisos/actorDeSistema";

/**
 * La copia del contenido de Sabrina, del global `sitio-sabrina` a un documento de la colección `sitios`
 * (paso 2 de la mudanza, sección 14 del diseño y D34). No es una migración: lee con la API local y escribe con
 * las reglas de hoy. Lo corre `copiar.ts` (`pnpm --filter @axs/cms sitios:copiar`) una vez por base con
 * contenido. No cambia el global.
 *
 * Escribe como el actor de sistema, que no tiene excepciones en las reglas de datos: las de cada guardado
 * (largos máximos, íconos, enlaces, archivos del cliente) y las de publicación valen también para esta copia.
 * Si un texto del global es más largo que el máximo de su campo, o falta algo obligatorio, la creación
 * falla entera (Payload la hace en una transacción), no queda nada escrito y el resultado dice qué campo y,
 * en un largo, cuántos caracteres tiene. Nada se acorta ni se completa por su cuenta: quien tiene el
 * contenido decide qué cambiar en el global y vuelve a correrla.
 */

/**
 * Los textos que hasta ahora escribía el sitio y no el CMS (DP13): el SEO, el botón de la cabecera, el
 * título de las otras actividades, el texto del enlace de cada reel, el formulario de contacto y su confirmación,
 * y la localidad y el país del JSON-LD. Letra por letra de `app/layout.tsx`, `app/page.tsx`, `components/Header.tsx`,
 * `components/Experiencias.tsx`, `components/PasarelaReels.tsx` y `components/Contacto.tsx` del sitio de Sabrina.
 * La tarea 13 los quitó del sitio.
 */
export const TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO: {
  seo: { titulo: string; descripcion: string; descripcionAlCompartir: string };
  botonDeLaCabecera: string;
  tituloTambienOrganizo: string;
  textoDelEnlaceDeLosReels: string;
  formulario: { etiquetaNombre: string; etiquetaContacto: string; etiquetaMensaje: string; textoDelBoton: string };
  confirmacion: { titulo: string; texto: string; textoDelEnlace: string };
  localidad: string;
  codigoDePais: string;
} = {
  seo: {
    titulo: "Sabrina Báez · Creadora de comunidad en Formosa",
    descripcion:
      "Contenido, capacitaciones y encuentros para marcas y emprendedoras de Formosa. Te ayudo a mostrar lo que hacés de una forma que se sienta propia.",
    descripcionAlCompartir: "Contenido, capacitaciones y encuentros para crecer desde un lugar auténtico.",
  },
  botonDeLaCabecera: "Charlemos",
  tituloTambienOrganizo: "También organizo",
  textoDelEnlaceDeLosReels: "Ver en Instagram",
  formulario: {
    etiquetaNombre: "Tu nombre",
    etiquetaContacto: "WhatsApp o email",
    etiquetaMensaje: "Contame un poco",
    textoDelBoton: "Enviar mensaje",
  },
  confirmacion: {
    titulo: "Gracias, te leo pronto",
    texto: "Te respondo en cuanto pueda. Si es urgente,",
    textoDelEnlace: "escribime directo por WhatsApp",
  },
  localidad: "Formosa",
  codigoDePais: "AR",
};

/** El slug del cliente dueño del global: el global es de un solo sitio. */
const SLUG_DE_LA_CLIENTA = "sabrina";

/** El sitio de Sabrina es del molde `sabrina`. */
const CLAVE_DEL_MOLDE = "sabrina";

/**
 * La paleta del molde cuyo acento es el guardado, sin distinguir mayúsculas (`#d98ba0` es `#D98BA0`). Solo
 * se compara el acento (D48): el acento suave sale de la paleta. Una paleta del molde que todavía no tiene
 * valores no puede coincidir con nada. Cada paleta de un molde tiene su propio acento (un test lo ata).
 */
export function paletaDelAcento(acento: string, molde: Molde): ClavePaleta | undefined {
  const buscado = acento.toLowerCase();
  return molde.paletas.find((clave) => PALETAS[clave]?.acento.toLowerCase() === buscado);
}

// ─── Lectura tolerante del global ────────────────────────────────────────────────────────────────────

type Objeto = Record<string, unknown>;

/** El global, o un grupo suyo, puede venir sin cargar (`null`): se lee como vacío. */
function objeto(valor: unknown): Objeto {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor) ? (valor as Objeto) : {};
}

function filas(valor: unknown): Objeto[] {
  return Array.isArray(valor) ? valor.map(objeto) : [];
}

/** Un texto con algo escrito; `undefined` si es vacío o no es un texto. */
function texto(valor: unknown): string | undefined {
  return typeof valor === "string" && valor !== "" ? valor : undefined;
}

/** El id de un archivo: el número que guarda el global, o el `id` si Payload lo trajo poblado. */
function archivo(valor: unknown): number | undefined {
  if (typeof valor === "number") return valor;
  const id = objeto(valor)["id"];
  return typeof id === "number" ? id : undefined;
}

/**
 * Quita lo que no se escribe: un valor `null`, `undefined` o un texto vacío, y un grupo que queda sin nada.
 * Un grupo en `null` rompe el guardado (D69) y un campo vacío se guarda igual si se omite. Las listas no se
 * tocan: una lista vacía es una lista vacía.
 */
function sinVacios(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(sinVacios);
  if (typeof valor !== "object" || valor === null) return valor;
  const resultado: Objeto = {};
  for (const [clave, hijo] of Object.entries(valor)) {
    if (hijo === undefined || hijo === null || hijo === "") continue;
    const limpio = sinVacios(hijo);
    if (typeof limpio === "object" && limpio !== null && !Array.isArray(limpio) && Object.keys(limpio).length === 0) continue;
    resultado[clave] = limpio;
  }
  return resultado;
}

/** La acción que abre WhatsApp, sin mensaje: el botón de hoy no lleva uno. */
const ACCION_DE_WHATSAPP = { tipo: "whatsapp" } as const;

/** Una sección en la forma de un bloque: su diseño es el primero que ofrece el molde, que hoy es el único. */
function seccion(tipo: TipoDeSeccion, visible: boolean, contenido: Objeto): Objeto {
  const variante = MOLDES[CLAVE_DEL_MOLDE].tipos[tipo]?.[0];
  if (variante === undefined) throw new Error(`El molde ${CLAVE_DEL_MOLDE} no ofrece «${tipo}»: la copia no sabe qué diseño darle.`);
  return { blockType: tipo, visible, variante, ...contenido };
}

/**
 * Los datos del sitio de Sabrina a partir del global: el molde `sabrina`, el estilo `suave`, la bandera
 * vacía y las doce secciones en el orden de `page.tsx`, todas visibles salvo los reels si no hay ninguno
 * (DP23: una sección de reels visible necesita al menos uno; la página tampoco la dibuja hoy). Función pura:
 * no lee ni escribe la base. Las fotos y los videos son los ids de siempre: la copia no sube ni mueve ningún
 * archivo. Lo que no se copia es `config.acento` y `config.acentoSuave` (los reemplaza la paleta) y
 * `config.instagram` y `config.tiktok` (el sitio no los muestra, D36).
 *
 * Lo vacío se omite en lugar de mandarse como `null` o `""`: Payload rechaza un grupo en `null` (D69) y un
 * obligatorio sin valor lo rechaza con la ruta del campo, que es lo que tiene que ver quien corre la copia.
 */
export function datosDelSitioDesdeElGlobal(global: SitioSabrinaGlobal, idClienta: number, paleta: ClavePaleta): Record<string, unknown> {
  const origen = objeto(global);
  const config = objeto(origen["config"]);
  const hero = objeto(origen["hero"]);
  const sobreMi = objeto(origen["sobreMi"]);
  const proposito = objeto(origen["proposito"]);
  const pilares = objeto(origen["pilares"]);
  const reels = objeto(origen["reels"]);
  const pack = objeto(origen["pack"]);
  const comoTrabajo = objeto(origen["comoTrabajo"]);
  const experiencias = objeto(origen["experiencias"]);
  const testimonios = objeto(origen["testimonios"]);
  const marcas = objeto(origen["marcas"]);
  const faq = objeto(origen["faq"]);
  const contacto = objeto(origen["contacto"]);
  const redes = objeto(origen["redes"]);
  const fijos = TEXTOS_QUE_HOY_ESCRIBE_EL_SITIO;
  const filasDeReels = filas(reels["reels"]);

  const datos = {
    clienta: idClienta,
    molde: CLAVE_DEL_MOLDE,
    nombre: config["nombre"],
    paleta,
    estiloDeAnimacion: "suave",
    seo: fijos.seo,
    cabecera: { boton: { texto: fijos.botonDeLaCabecera, accion: ACCION_DE_WHATSAPP } },
    pie: {
      nombre: redes["nombre"],
      descripcion: redes["descripcion"],
      enlaces: filas(redes["redes"]).map((red) => ({ texto: red["etiqueta"], icono: red["icono"], url: red["url"] })),
      nota: redes["nota"],
    },
    datosDeContacto: {
      whatsapp: config["whatsapp"],
      ubicacion: redes["ubicacion"],
      localidad: fijos.localidad,
      codigoDePais: fijos.codigoDePais,
    },
    botonFlotante: { accion: ACCION_DE_WHATSAPP },
    secciones: [
      seccion("sabrinaHero", true, {
        botonPrincipal: { texto: hero["ctaPrimario"], accion: ACCION_DE_WHATSAPP },
        botonSecundario: { texto: hero["ctaSecundario"], accion: { tipo: "seccion", destino: "sabrinaPilares" } },
        escenas: filas(hero["escenas"]).map((escena) => ({
          etiqueta: escena["etiqueta"],
          titulo: escena["titulo"],
          copete: escena["copete"],
          imagen: archivo(escena["imagen"]),
        })),
      }),
      seccion("sobreMi", true, {
        copete: sobreMi["copete"],
        titulo: sobreMi["titulo"],
        parrafos: filas(sobreMi["parrafos"]).map((parrafo) => ({ texto: parrafo["texto"] })),
        imagen: archivo(sobreMi["imagen"]),
      }),
      seccion("proposito", true, { icono: proposito["icono"], texto: proposito["texto"] }),
      seccion("sabrinaPilares", true, {
        titulo: pilares["titulo"],
        copete: pilares["copete"],
        pilares: filas(pilares["pilares"]).map((pilar) => ({
          icono: pilar["icono"],
          titulo: pilar["titulo"],
          descripcion: pilar["descripcion"],
          nota: pilar["nota"],
          // `variante` del pilar es `lugar` en el sitio nuevo (DP4); sin elegir era compacto.
          lugar: pilar["variante"] ?? "compacto",
        })),
      }),
      seccion("sabrinaReels", filasDeReels.length > 0, {
        titulo: reels["titulo"],
        copete: reels["copete"],
        textoDelEnlace: fijos.textoDelEnlaceDeLosReels,
        reels: filasDeReels.map((reel) => ({
          titulo: reel["titulo"],
          descripcion: reel["descripcion"],
          video: archivo(reel["video"]),
          imagen: archivo(reel["imagen"]),
          // El enlace pasa a ser una acción `enlace`; sin enlace no hay acción (DP4).
          accion: texto(reel["enlace"]) === undefined ? undefined : { tipo: "enlace", url: reel["enlace"] },
        })),
      }),
      seccion("sabrinaPack", true, {
        etiqueta: pack["etiqueta"],
        titulo: pack["titulo"],
        descripcion: pack["descripcion"],
        incluye: filas(pack["incluye"]).map((item) => ({ texto: item["item"] })),
        cita: pack["cita"],
        imagen: archivo(pack["imagen"]),
      }),
      seccion("comoTrabajo", true, {
        copete: comoTrabajo["copete"],
        titulo: comoTrabajo["titulo"],
        pasos: filas(comoTrabajo["pasos"]).map((paso) => ({
          numero: paso["numero"],
          titulo: paso["titulo"],
          descripcion: paso["descripcion"],
        })),
      }),
      seccion("sabrinaExperiencias", true, {
        titulo: experiencias["titulo"],
        copete: experiencias["copete"],
        experiencias: filas(experiencias["experiencias"]).map((experiencia) => ({
          titulo: experiencia["titulo"],
          descripcion: experiencia["descripcion"],
          imagen: archivo(experiencia["imagen"]),
        })),
        tituloTambienOrganizo: fijos.tituloTambienOrganizo,
        tambienOrganizo: filas(experiencias["tambienOrganizo"]).map((actividad) => ({
          icono: actividad["icono"],
          texto: actividad["texto"],
        })),
      }),
      seccion("testimonios", true, {
        titulo: testimonios["titulo"],
        testimonios: filas(testimonios["testimonios"]).map((testimonio) => ({
          cita: testimonio["cita"],
          nombre: testimonio["nombre"],
          rol: testimonio["rol"],
          destacado: testimonio["destacado"] === true,
        })),
      }),
      seccion("marcas", true, {
        copete: marcas["copete"],
        marcas: filas(marcas["marcas"]).map((marca) => ({ texto: marca["nombre"] })),
      }),
      seccion("faq", true, {
        titulo: faq["titulo"],
        items: filas(faq["items"]).map((item) => ({ pregunta: item["pregunta"], respuesta: item["respuesta"] })),
      }),
      seccion("contacto", true, {
        titulo: contacto["titulo"],
        descripcion: contacto["descripcion"],
        formulario: fijos.formulario,
        confirmacion: fijos.confirmacion,
      }),
    ],
  };
  return sinVacios(datos) as Record<string, unknown>;
}

// ─── La copia ────────────────────────────────────────────────────────────────────────────────────────

export type ResultadoDeCopia =
  | { estado: "copiado"; idDelSitio: number }
  | { estado: "yaExistia"; idDelSitio: number }
  | { estado: "detenido"; motivos: string[] };

function detenido(...motivos: string[]): ResultadoDeCopia {
  return { estado: "detenido", motivos };
}

/** El valor de `datos` en una ruta como `secciones.10.items.0.pregunta`, o `undefined` si no hay nada ahí. */
function valorEn(datos: unknown, ruta: string): unknown {
  let actual = datos;
  for (const parte of ruta.split(".")) {
    if (typeof actual !== "object" || actual === null) return undefined;
    actual = (actual as Record<string, unknown>)[parte];
  }
  return actual;
}

/**
 * Cada incumplimiento de Payload como una línea para quien corre la copia: la ruta del campo con la
 * sección donde está, lo que dijo Payload y, si es un largo, cuánto mide el texto guardado.
 */
function motivosDe(error: ValidationError, datos: Record<string, unknown>): string[] {
  const errores = (error.data as { errors?: Array<{ path?: string; message?: string }> } | undefined)?.errors ?? [];
  if (errores.length === 0) return [error.message];
  return errores.map(({ path = "", message = "" }) => {
    const indice = /^secciones\.(\d+)(?:\.|$)/.exec(path)?.[1];
    const tipo = indice === undefined ? undefined : valorEn(datos, `secciones.${indice}.blockType`);
    const donde = typeof tipo === "string" && tipo in ETIQUETAS_DE_TIPO ? ` («${ETIQUETAS_DE_TIPO[tipo as TipoDeSeccion]}»)` : "";
    const guardado = valorEn(datos, path);
    const largo = typeof guardado === "string" && /caracteres/.test(message) ? ` El texto del global tiene ${guardado.length} caracteres.` : "";
    return `${path}${donde}: ${message}${largo}`;
  });
}

/**
 * Copia el contenido del global al sitio publicado de Sabrina. En este orden: (1) si el cliente `sabrina` ya
 * tiene sitio, `yaExistia` y no escribe nada; (2) lee el global; (3) si el acento guardado no coincide con
 * ninguna paleta del molde, `detenido` con el valor y las opciones; (4) crea el sitio publicado como el actor
 * de sistema. Un `ValidationError` (un obligatorio vacío, un texto más largo que su máximo, una regla de
 * publicación) se devuelve como `detenido` con cada ruta y mensaje: como la creación falló, no queda nada escrito.
 */
export async function copiarSitioDeSabrina(payload: Payload): Promise<ResultadoDeCopia> {
  const clientas = await payload.find({
    collection: "clientas",
    where: { slug: { equals: SLUG_DE_LA_CLIENTA } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const clienta = clientas.docs[0];
  if (!clienta) {
    return detenido(`No hay un cliente con el slug «${SLUG_DE_LA_CLIENTA}»: sin él no hay a quién copiarle el sitio.`);
  }

  const existentes = await payload.find({
    collection: "sitios",
    where: { clienta: { equals: clienta.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  if (existentes.docs[0]) return { estado: "yaExistia", idDelSitio: existentes.docs[0].id };

  const global = await payload.findGlobal({ slug: "sitio-sabrina", depth: 0, overrideAccess: true });
  const acento = global.config?.acento ?? "";
  const molde = MOLDES[CLAVE_DEL_MOLDE];
  const paleta = paletaDelAcento(acento, molde);
  if (paleta === undefined) {
    const opciones = molde.paletas.map((clave) => `${clave} (${PALETAS[clave]?.acento ?? "sin valores todavía"})`).join(", ");
    return detenido(`El acento guardado es ${acento === "" ? "(vacío)" : acento} y no coincide con ninguna paleta del molde ${CLAVE_DEL_MOLDE}: ${opciones}`);
  }

  const datos = datosDelSitioDesdeElGlobal(global, clienta.id, paleta);
  try {
    const sitio = await payload.create({
      collection: "sitios",
      data: { ...datos, _status: "published" } as never,
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    return { estado: "copiado", idDelSitio: sitio.id };
  } catch (error) {
    if (error instanceof ValidationError) return detenido(...motivosDe(error, datos));
    throw error;
  }
}
