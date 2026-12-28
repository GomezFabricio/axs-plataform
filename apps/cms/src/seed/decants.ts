import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";
import { z } from "zod";
import {
  ESTACIONES,
  MAXIMO_DE_NOTAS_SIMPLES,
  MOLDES,
  MOMENTOS,
  TEXTOS_DE_PARTIDA_DE_LA_PASARELA,
  TEXTOS_DE_PARTIDA_DEL_CATALOGO,
  type Seccion,
  type TipoDeSeccion,
} from "@axs/cms-client";
import { contenidoDeDecants, PRODUCTOS_DE_DECANTS } from "@axs/cms-client/fixtures";
import type { Clienta, Sitio } from "../payload-types";
import { enFormaDePayload, esFoto, type ArchivoDelContrato } from "../secciones/formaDePayload";
import {
  asegurarCliente,
  asegurarFotoConNombre,
  claveDeProducto,
  DIR_PUBLIC_GENERICOS,
  OPCIONES_DEL_SISTEMA,
  seccionParaPayload,
  sitioDe,
  subirFotosDeLaSeccion,
} from "./muestra";

/**
 * La carga del sitio de decants, el sitio a medida de un negocio de decants (diseño del sitio de decants, sección 7), al final de
 * `cms:seed`: el cliente `decants` (D16), sus perfumes y el sitio publicado con `contenidoDeDecants` y el molde `decants`. Va casi
 * en el mismo orden que Perfumería Acosta (D42 de perfumerías): los perfumes antes que las secciones, que los nombran
 * por su id. La diferencia es que el sitio nace primero, en borrador: sin sitio del molde de decants la colección exige género y
 * familia (D36), y los perfumes del cliente no los tienen.
 *
 * **Los perfumes** salen de una de dos fuentes:
 * - Con una carpeta provisoria que trae un `catalogo.json` (D35 y D38; DP16 del rediseño), los diez perfumes del brief del cliente:
 *   cada uno con su `<slug>.webp` (el frasco generado con Higgsfield a partir de la foto del fabricante) y su `<slug>-decant.webp`
 *   (la foto del decant), subidas como ilustrativas (D39), y con la pirámide de Fragrantica de `piramides.json`, cada capa unida con
 *   comas. La carpeta está fuera de git (`.superpowers/sdd/rediseno/decants-provisorio/`) y se pasa por parámetro: los tests arman la
 *   suya. A un perfume sin su foto en la carpeta le toca el degradé del muestrario, sin marcar; sin la del decant o sin pirámide,
 *   queda sin ellas.
 * - Sin carpeta o sin el archivo, los diez perfumes inventados de `PRODUCTOS_DE_DECANTS` con los degradés del muestrario (D33), sin
 *   marcar: son una ilustración de relleno, no una foto de la botella de nadie.
 *
 * **Con la carpeta, el sitio es el de la maqueta aprobada** (v5 del rediseño): la portada pasa a `giro` con el perfume de la clave de
 * la portada del molde (DP18) y su frasco como foto de la portada (DP8, L14); la pasarela de giros, con los perfumes de las claves
 * de la pasarela en ese orden, va después de «Qué es»; «Qué es» usa `que-es.webp` (generada, ilustrativa) y el contacto,
 * `contacto.webp` (de un banco de fotos, D2, sin marcar). Lo que falta en la carpeta queda como sin ella: sin el perfume de la
 * portada no hay giro, con menos de dos de la pasarela no hay pasarela, y sin una foto de sección queda la del muestrario. El
 * material de los giros no pasa por acá: lo sirve el sitio (ADR-007).
 *
 * Ningún perfume lleva foto de prueba: el decant junto a su botella se fotografía de verdad. El número de botella lo da el
 * `catalogo.json` cuando lo tiene. Y la carga marca solo las fotos que crea (D53): una foto que ya existía con ese nombre no cambia
 * su marca.
 *
 * Corre como el actor de sistema y pasa por las mismas reglas que cualquier guardado. Idempotente: repetirla no duplica el cliente,
 * los perfumes, las fotos ni el sitio, y vuelve el sitio al contenido de referencia. Pasar de una fuente a la otra deja inactivos
 * (no borra) los perfumes que ya no son de la fuente elegida, así el catálogo muestra una sola. Las fotos llevan el slug del
 * cliente delante (D67): con el mismo nombre de archivo Payload renombraría las de otro cliente y cada carga las subiría otra vez.
 */

/**
 * La carpeta fuera de git con las fotos provisorias, su `catalogo.json` y su `piramides.json` (DP16 del rediseño): la raíz del
 * repositorio y `.superpowers/sdd/rediseno/decants-provisorio`. Solo existe en la copia principal del repositorio: desde otra
 * copia, `cms:seed` la toma de `CARPETA_PROVISORIA_DE_DECANTS` (`carpetaProvisoriaDelEntorno`) y los tests pasan `carpetaProvisoria` (M8).
 */
export const CARPETA_PROVISORIA_POR_OMISION = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../.superpowers/sdd/rediseno/decants-provisorio");

/** La variable de entorno con la que `cms:seed` recibe otra carpeta provisoria (D26, ronda 1). */
export const VARIABLE_DE_LA_CARPETA_PROVISORIA = "CARPETA_PROVISORIA_DE_DECANTS";

/**
 * La carpeta provisoria que pide el entorno de `cms:seed`, o `undefined` si no pide ninguna (y la carga usa la de por omisión, que puede
 * faltar: entonces van los perfumes de prueba). Una ruta relativa se lee desde donde se escribió el comando (`INIT_CWD`, porque
 * `pnpm --filter` corre en `apps/cms`), como los scripts del material del sitio. Una carpeta pedida que no existe o no tiene
 * `catalogo.json` lanza: con una ruta mal escrita, la carga no cambia el catálogo real por los perfumes de prueba.
 */
export function carpetaProvisoriaDelEntorno(entorno: Readonly<Record<string, string | undefined>>): string | undefined {
  const pedida = entorno[VARIABLE_DE_LA_CARPETA_PROVISORIA]?.trim();
  if (!pedida) return undefined;
  const carpeta = path.resolve(entorno["INIT_CWD"] ?? process.cwd(), pedida);
  const falta = !existsSync(carpeta) ? "que no existe" : !existsSync(path.join(carpeta, ARCHIVO_DEL_CATALOGO)) ? `que no tiene ${ARCHIVO_DEL_CATALOGO}` : null;
  if (falta) throw new Error(`${VARIABLE_DE_LA_CARPETA_PROVISORIA} pide ${carpeta}, ${falta}. Corregí la ruta, o sacá la variable para usar la carpeta por omisión.`);
  return carpeta;
}

const ARCHIVO_DEL_CATALOGO = "catalogo.json";
const ARCHIVO_DE_LAS_PIRAMIDES = "piramides.json";
/** Las fotos de las secciones que la carpeta puede traer (DP16): la de «Qué es un decant» y la del contacto. */
const FOTO_DE_QUE_ES = "que-es.webp";
const FOTO_DEL_CONTACTO = "contacto.webp";
/** El largo de cada capa de la pirámide en la colección (`notas.salida`, `corazon` y `fondo`). */
const LARGO_DE_UNA_CAPA = 80;

/** Lo que una carga puede cambiar: la carpeta provisoria (el sitio de muestra no tiene promociones que correr desde el día de la carga). */
export interface OpcionesDeDecants {
  /** La carpeta provisoria con su `catalogo.json`. Por omisión, `CARPETA_PROVISORIA_POR_OMISION`; con `null` no se mira (los tests). */
  carpetaProvisoria?: string | null;
}

/**
 * Un perfume del `catalogo.json` (D38): lo que el brief dice de cada uno. El `slug` es el nombre de su foto (`<slug>.webp`), así que
 * no puede salir de la carpeta. `montoDeCincoMl` es el precio del decant de 5 ml, el único que el cliente ya fijó.
 */
const PerfumeDelArchivoSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Va en minúsculas, sin tildes y con guiones: es el nombre de la foto."),
    nombre: z.string().min(1).max(60),
    casa: z.string().min(1).max(40),
    notasSimples: z.array(z.string().min(1).max(24)).max(MAXIMO_DE_NOTAS_SIMPLES),
    paraCuando: z.object({
      momentos: z.array(z.enum(MOMENTOS)),
      estaciones: z.array(z.enum(ESTACIONES)),
      frase: z.string().min(1).max(60).nullable(),
    }),
    activo: z.boolean(),
    montoDeCincoMl: z.number().int().positive(),
    /** El número de la botella de la que sale el decant (M9 del rediseño): opcional, como en la colección. */
    numeroDeBotella: z.string().min(1).max(8).optional(),
  })
  .strict();

const CatalogoProvisorioSchema = z.array(PerfumeDelArchivoSchema).min(1);

/**
 * Las tres capas de la pirámide de un perfume, unidas con comas (DP3, DP16): sin el nombre original entre paréntesis y sin las
 * vacías. Una capa unida que no entra en el campo se rechaza acá, con el perfume y la capa, y no al guardar.
 */
const CapaSchema = z
  .array(z.string())
  .transform((notas) =>
    notas
      .map((nota) => nota.replace(/\s*\([^)]*\)/g, "").trim())
      .filter(Boolean)
      .join(", "),
  )
  .refine((unida) => unida.length <= LARGO_DE_UNA_CAPA, { message: `Unida con comas pasa de ${LARGO_DE_UNA_CAPA} caracteres.` });

/** El `piramides.json`: el `notas-fragrantica.json` tal cual, con la fuente y una entrada por slug. */
const PiramidesSchema = z
  .object({
    fuente: z.string().min(1),
    perfumes: z.record(z.string(), z.object({ url: z.string().url(), salida: CapaSchema, corazon: CapaSchema, fondo: CapaSchema }).strict()),
  })
  .strict();

type Piramide = { salida: string; corazon: string; fondo: string };

/** Un perfume a cargar, venga del archivo o de los datos de prueba. */
interface PerfumeACargar {
  slug: string;
  nombre: string;
  casa: string;
  descripcion: string | null;
  genero: string | null;
  familia: string | null;
  notasSimples: readonly string[];
  momentos: readonly string[];
  estaciones: readonly string[];
  frase: string | null;
  presentaciones: ReadonlyArray<{ etiqueta: string; monto: number | null }>;
  activo: boolean;
  numeroDeBotella: string | null;
  /** La pirámide, cada capa unida con comas; nula si no tiene. */
  piramide: Piramide | null;
  /** De dónde se sube su foto: la carpeta, la ruta dentro de ella y si es ilustrativa. */
  foto: { carpeta: string; ruta: string; esIlustrativa: boolean };
  /** La foto del decant (siempre ilustrativa, de la carpeta), o nula. */
  fotoDelDecant: { carpeta: string; ruta: string } | null;
}

/** Un JSON de la carpeta validado con su esquema, o `null` si no está. Uno que no sirve frena la carga y dice qué falla. */
function leerDeLaCarpeta<Esquema extends z.ZodType>(carpeta: string, nombre: string, esquema: Esquema): z.output<Esquema> | null {
  const archivo = path.join(carpeta, nombre);
  if (!existsSync(archivo)) return null;
  let contenido: unknown;
  try {
    contenido = JSON.parse(readFileSync(archivo, "utf8"));
  } catch (error) {
    throw new Error(`El ${nombre} de ${carpeta} no es un JSON válido: ${error instanceof Error ? error.message : String(error)}`);
  }
  const resultado = esquema.safeParse(contenido);
  if (!resultado.success) {
    const detalle = resultado.error.issues.map((problema) => `${problema.path.join(".") || "(todo el archivo)"}: ${problema.message}`).join("; ");
    throw new Error(`El ${nombre} de ${carpeta} no cumple lo esperado: ${detalle}`);
  }
  return resultado.data;
}

/** Las pirámides de `piramides.json` por slug, cada capa unida con comas; vacío si la carpeta no trae el archivo. */
function leerLasPiramides(carpeta: string): ReadonlyMap<string, Piramide> | null {
  const piramides = leerDeLaCarpeta(carpeta, ARCHIVO_DE_LAS_PIRAMIDES, PiramidesSchema);
  if (piramides === null) return null;
  return new Map(Object.entries(piramides.perfumes).map(([slug, { salida, corazon, fondo }]) => [slug, { salida, corazon, fondo }]));
}

/**
 * Los diez perfumes del archivo, cada uno con su `<slug>.webp` de la carpeta (marcada) o, si no está, el degradé del muestrario; con
 * su `<slug>-decant.webp` si está, y con su pirámide si `piramides.json` la tiene.
 */
function perfumesDelArchivo(catalogo: z.infer<typeof CatalogoProvisorioSchema>, carpeta: string, piramides: ReadonlyMap<string, Piramide> | null): PerfumeACargar[] {
  return catalogo.map((perfume, posicion) => {
    const ruta = `${perfume.slug}.webp`;
    const rutaDelDecant = `${perfume.slug}-decant.webp`;
    return {
      slug: perfume.slug,
      nombre: perfume.nombre,
      casa: perfume.casa,
      descripcion: null,
      // El género y la familia son pendientes del cliente (sección 20): el molde los deja opcionales.
      genero: null,
      familia: null,
      notasSimples: perfume.notasSimples,
      momentos: perfume.paraCuando.momentos,
      estaciones: perfume.paraCuando.estaciones,
      frase: perfume.paraCuando.frase,
      presentaciones: [{ etiqueta: "decant de 5 ml", monto: perfume.montoDeCincoMl }],
      activo: perfume.activo,
      numeroDeBotella: perfume.numeroDeBotella ?? null,
      piramide: piramides?.get(perfume.slug) ?? null,
      foto: existsSync(path.join(carpeta, ruta)) ? { carpeta, ruta, esIlustrativa: true } : degrade(posicion),
      fotoDelDecant: existsSync(path.join(carpeta, rutaDelDecant)) ? { carpeta, ruta: rutaDelDecant } : null,
    };
  });
}

/** Los diez perfumes inventados con los degradés del muestrario de la aplicación genérica. */
function perfumesDePrueba(): PerfumeACargar[] {
  return PRODUCTOS_DE_DECANTS.map((producto, posicion) => ({
    slug: producto.slug,
    nombre: producto.nombre,
    casa: producto.casa,
    descripcion: producto.descripcion,
    genero: producto.genero?.clave ?? null,
    familia: producto.familia?.clave ?? null,
    notasSimples: producto.notasSimples,
    momentos: producto.paraCuando.momentos.map(({ clave }) => clave),
    estaciones: producto.paraCuando.estaciones.map(({ clave }) => clave),
    frase: producto.paraCuando.frase,
    presentaciones: producto.presentaciones.map(({ etiqueta, precio }) => ({ etiqueta, monto: precio.monto })),
    activo: true,
    numeroDeBotella: null,
    piramide: null,
    foto: degrade(posicion),
    fotoDelDecant: null,
  }));
}

/** El degradé de respaldo del muestrario que le toca al perfume de esa posición: una de las seis fotos de prueba, sin marcar. */
function degrade(posicion: number): PerfumeACargar["foto"] {
  return { carpeta: DIR_PUBLIC_GENERICOS, ruta: `/muestrario/foto-${(posicion % 6) + 1}.png`, esIlustrativa: false };
}

/** Un perfume en la forma de la colección: sin foto de prueba y sin fechas de promoción. Una capa vacía de la pirámide se guarda nula. */
function perfumeEnFormaDePayload(perfume: PerfumeACargar, imagen: number, imagenDelDecant: number | null, clienta: number) {
  const capa = (texto: string | undefined) => texto || null;
  return {
    nombre: perfume.nombre,
    casa: perfume.casa,
    descripcion: perfume.descripcion,
    genero: perfume.genero,
    familia: perfume.familia,
    notasSimples: perfume.notasSimples.map((nota) => ({ nota })),
    notas: { salida: capa(perfume.piramide?.salida), corazon: capa(perfume.piramide?.corazon), fondo: capa(perfume.piramide?.fondo) },
    paraCuando: { momentos: [...perfume.momentos], estaciones: [...perfume.estaciones], frase: perfume.frase },
    presentaciones: perfume.presentaciones.map(({ etiqueta, monto }) => ({
      etiqueta,
      precio: { monto, desde: false, promocional: null, promocionHasta: null },
    })),
    imagen,
    imagenDelDecant,
    numeroDeBotella: perfume.numeroDeBotella,
    activo: perfume.activo,
    clienta,
  } as never;
}

/**
 * Crea o actualiza los perfumes del cliente (idempotente por cliente, nombre y casa), en el orden dado, y devuelve el id de cada
 * uno por su nombre y su casa. La foto de cada uno sube con el slug del cliente delante y el texto alternativo
 * `Frasco de {nombre}, de {casa}`, marcada o no según de dónde salga; la del decant, con `-decant` detrás, marcada y con el texto
 * de la maqueta. Después deja inactivos los perfumes del cliente que no están entre estos (los de la otra fuente), sin borrar nada.
 */
async function asegurarLosPerfumes(payload: Payload, clienta: Clienta, perfumes: readonly PerfumeACargar[]): Promise<Map<string, number>> {
  const ids = new Map<string, number>();
  for (const perfume of perfumes) {
    const destino = { payload, clientaId: clienta.id, carpeta: perfume.foto.carpeta };
    const imagen = await asegurarFotoConNombre(destino, perfume.foto.ruta, `${clienta.slug}-${perfume.slug}`, `Frasco de ${perfume.nombre}, de ${perfume.casa}`, perfume.foto.esIlustrativa);
    const imagenDelDecant = perfume.fotoDelDecant
      ? await asegurarFotoConNombre(
          { payload, clientaId: clienta.id, carpeta: perfume.fotoDelDecant.carpeta },
          perfume.fotoDelDecant.ruta,
          `${clienta.slug}-${perfume.slug}-decant`,
          `Un decant de vidrio con tapa de metal delante del frasco de ${perfume.nombre}`,
          true,
        )
      : null;
    const datos = perfumeEnFormaDePayload(perfume, imagen, imagenDelDecant, clienta.id);
    const { docs } = await payload.find({
      collection: "productos",
      where: { clienta: { equals: clienta.id }, nombre: { equals: perfume.nombre }, casa: { equals: perfume.casa } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
    const guardado = docs[0]
      ? await payload.update({ collection: "productos", id: docs[0].id, data: datos, ...OPCIONES_DEL_SISTEMA })
      : await payload.create({ collection: "productos", data: datos, ...OPCIONES_DEL_SISTEMA });
    ids.set(claveDeProducto(perfume.nombre, perfume.casa), guardado.id);
  }
  const deLaCarga = new Set(ids.values());
  const { docs: delCliente } = await payload.find({
    collection: "productos",
    where: { clienta: { equals: clienta.id }, activo: { not_equals: false } },
    limit: 200,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  });
  for (const producto of delCliente) {
    if (!deLaCarga.has(producto.id)) await payload.update({ collection: "productos", id: producto.id, data: { activo: false }, ...OPCIONES_DEL_SISTEMA });
  }
  return ids;
}

/**
 * Una sección del sitio de muestra lista para `enFormaDePayload`. Las de catálogo como en la muestra de perfumes
 * (`seccionParaPayload`), con lo que el contrato no entrega: el catálogo guarda `presentacionesSinPrecio: "ocultar"` (sección 8.4,
 * y el molde lo extiende a todo el sitio, D22). El sitio de muestra no lleva combos (la maqueta no los tiene, D16 del rediseño).
 */
export function seccionDeDecantsParaPayload(seccion: Seccion, perfumes: ReadonlyMap<string, number>): { blockType: TipoDeSeccion; visible: boolean } & Record<string, unknown> {
  const datos = seccionParaPayload(seccion, perfumes) as { blockType: TipoDeSeccion; visible: boolean } & Record<string, unknown>;
  if (seccion.tipo === "catalogo") datos["presentacionesSinPrecio"] = "ocultar";
  return datos;
}

/** Lo que la carga con la carpeta cambia del sitio de muestra (DP16): la portada con giro, la pasarela y las fotos de la carpeta. */
interface ConElMaterial {
  carpeta: string;
  /** El id de cada perfume activo de la carga por su slug, que es su clave de material (DP18). */
  activos: ReadonlyMap<string, number>;
  /** El perfume de la portada con giro y su nombre y casa, si está en la carga. */
  deLaPortada: { slug: string; nombre: string; casa: string } | null;
  /** Si las pirámides son de Fragrantica (vinieron en `piramides.json`). */
  conPiramides: boolean;
}

/**
 * La sección del contrato con lo que cambia la carpeta: la portada en `giro` con el énfasis de la maqueta y el frasco del perfume del
 * giro como foto; «Qué es» y el contacto con su foto de la carpeta; el catálogo con la fuente de la pirámide si las notas son de
 * Fragrantica. Las fotos cambiadas van con su nombre de archivo de la carpeta como `url` (las sube `subirDeLaCarpeta`).
 */
function conLoDeLaCarpeta(seccion: Seccion, material: ConElMaterial): Seccion {
  const { carpeta, deLaPortada, conPiramides } = material;
  if (seccion.tipo === "portada" && deLaPortada) {
    const frasco = `${deLaPortada.slug}.webp`;
    // Sin el frasco en la carpeta, la portada con giro se queda con la foto del muestrario: la foto es obligatoria, no su origen.
    const imagen = existsSync(path.join(carpeta, frasco)) ? { url: frasco, textoAlternativo: `Frasco de ${deLaPortada.nombre}, de ${deLaPortada.casa}` } : seccion.imagen;
    return { ...seccion, variante: "giro", enfasis: "antes", imagen };
  }
  if (seccion.tipo === "decantsQueEs" && existsSync(path.join(carpeta, FOTO_DE_QUE_ES))) {
    return {
      ...seccion,
      imagen: { url: FOTO_DE_QUE_ES, textoAlternativo: "Una mano sostiene un decant de vidrio de 10 ml con atomizador negro y etiqueta en blanco; detrás, el frasco dorado de Amber Oud Gold Edition" },
    };
  }
  if (seccion.tipo === "enlaces" && seccion.imagen && existsSync(path.join(carpeta, FOTO_DEL_CONTACTO))) {
    return { ...seccion, imagen: { ...seccion.imagen, url: FOTO_DEL_CONTACTO } };
  }
  if (seccion.tipo === "catalogo" && conPiramides) {
    return { ...seccion, textos: { ...seccion.textos, fuenteDeLaPiramide: TEXTOS_DE_PARTIDA_DEL_CATALOGO.fuenteDeLaPiramide } };
  }
  return seccion;
}

/**
 * Cómo sube la carga las fotos de una sección con la carpeta: las que la carpeta trae (las de `conLoDeLaCarpeta`), de ahí, marcadas
 * si son generadas (todas menos la del contacto, que es de un banco de fotos, D2); las demás, del muestrario como siempre.
 */
function subirDeLaCarpeta(destino: { payload: Payload; clientaId: number }, carpeta: string, prefijo: string): (archivo: ArchivoDelContrato) => Promise<number> {
  const delMuestrario = subirFotosDeLaSeccion({ ...destino, carpeta: DIR_PUBLIC_GENERICOS }, prefijo);
  return (archivo) => {
    if (!esFoto(archivo) || archivo.url.startsWith("/")) return delMuestrario(archivo);
    const nombre = `${prefijo}-${path.basename(archivo.url, path.extname(archivo.url))}`;
    return asegurarFotoConNombre({ ...destino, carpeta }, archivo.url, nombre, archivo.textoAlternativo, archivo.url !== FOTO_DEL_CONTACTO);
  };
}

/**
 * La pasarela de giros de la maqueta (DP12, DP13), ya en la forma de Payload: los perfumes de las claves de la pasarela del molde
 * (DP18), en ese orden, cada uno con su clave como material; con la acción y el mensaje del catálogo. Nula con menos de dos.
 */
function pasarelaDeGiros(activos: ReadonlyMap<string, number>, catalogo: Record<string, unknown>): Record<string, unknown> | null {
  const diapositivas = (MOLDES.decants.material?.pasarelaDeProductos ?? []).flatMap((clave) => {
    const producto = activos.get(clave);
    return producto === undefined ? [] : [{ producto, material: clave }];
  });
  if (diapositivas.length < 2) return null;
  return {
    blockType: "pasarelaDeProductos",
    visible: true,
    variante: "giros",
    titulo: "Lo que vas a oler",
    bajada: "Cinco del catálogo, con sus notas a la vista. Todos se piden en decant de 5 ml.",
    nota: null,
    diapositivas,
    accion: catalogo["accion"],
    mensajeDeConsulta: catalogo["mensajeDeConsulta"],
    textos: { consultar: "Consultar", anterior: "Ver la anterior", siguiente: "Ver la siguiente", ...TEXTOS_DE_PARTIDA_DE_LA_PASARELA },
  };
}

/** Carga el sitio de decants y devuelve su sitio guardado. */
export async function cargarElSitioDeDecants(
  payload: Payload,
  { carpetaProvisoria = CARPETA_PROVISORIA_POR_OMISION }: OpcionesDeDecants = {},
): Promise<Sitio> {
  const { slug, ajustes: deReferencia, secciones: deReferenciaSecciones } = contenidoDeDecants;

  const delArchivo = carpetaProvisoria === null ? null : leerDeLaCarpeta(carpetaProvisoria, ARCHIVO_DEL_CATALOGO, CatalogoProvisorioSchema);
  if (carpetaProvisoria !== null && delArchivo === null) {
    payload.logger.info(`Sin fotos provisorias en ${carpetaProvisoria}: el sitio de decants se carga con los productos de prueba.`);
  }
  // Las pirámides se leen antes de guardar nada: un archivo que no sirve frena la carga sin dejarla a medias.
  const piramides = delArchivo === null ? null : leerLasPiramides(carpetaProvisoria!);
  const perfumesACargar = delArchivo === null ? perfumesDePrueba() : perfumesDelArchivo(delArchivo, carpetaProvisoria!, piramides);

  // Un sitio a medida no tiene lugares del plan (`lugaresDelSitio`): el cliente no necesita adicionales.
  const clienta = await asegurarCliente(payload, { slug, nombre: deReferencia.nombre, lugaresAdicionales: 0 });
  // El sitio nace antes que los perfumes, a diferencia de Perfumería Acosta: el molde de decants deja los perfumes sin género ni familia
  // (D36), y la colección lo juzga por el molde del sitio del cliente; un cliente sin sitio los necesita. Nace como lo crea Axs desde
  // el panel, en borrador y con la plantilla, y más abajo se lo vuelve a guardar publicado con las secciones de referencia.
  if (!(await sitioDe(payload, clienta))) {
    const nuevo = { clienta: clienta.id, molde: deReferencia.molde, nombre: deReferencia.nombre, _status: "draft" };
    await payload.create({ collection: "sitios", data: nuevo as never, ...OPCIONES_DEL_SISTEMA, draft: true });
  }
  const perfumes = await asegurarLosPerfumes(payload, clienta, perfumesACargar);
  const existente = await sitioDe(payload, clienta);
  const material = delArchivo === null ? null : conElMaterial(carpetaProvisoria!, perfumesACargar, perfumes, piramides !== null);

  const { urlDelSitio: _urlDelSitio, molde: _molde, ...ajustes } = deReferencia;
  const destino = { payload, clientaId: clienta.id, carpeta: DIR_PUBLIC_GENERICOS };
  const ajustesGuardados = (await enFormaDePayload(ajustes, { archivo: subirFotosDeLaSeccion(destino, slug), nombre: ajustes.nombre, guardado: existente })) as Record<
    string,
    unknown
  >;
  const secciones: Record<string, unknown>[] = [];
  for (const deLaMuestra of deReferenciaSecciones) {
    const seccion = material ? conLoDeLaCarpeta(deLaMuestra, material) : deLaMuestra;
    const prefijo = `${slug}-${seccion.tipo}`;
    const archivo = material ? subirDeLaCarpeta(destino, material.carpeta, prefijo) : subirFotosDeLaSeccion(destino, prefijo);
    const datos = (await enFormaDePayload(seccionDeDecantsParaPayload(seccion, perfumes), { archivo, nombre: seccion.tipo })) as Record<string, unknown>;
    // El producto y el material del giro de la portada no van en el contrato que se arma (los arma Axs): se suman en la forma de Payload.
    if (seccion.tipo === "portada" && seccion.variante === "giro" && material?.deLaPortada) {
      Object.assign(datos, { producto: material.activos.get(material.deLaPortada.slug), material: material.deLaPortada.slug });
    }
    secciones.push(datos);
    if (seccion.tipo === "decantsQueEs" && material) {
      const catalogo = deReferenciaSecciones.find((otra) => otra.tipo === "catalogo");
      const pasarela = catalogo ? pasarelaDeGiros(material.activos, seccionDeDecantsParaPayload(catalogo, perfumes)) : null;
      if (pasarela) secciones.push(pasarela);
    }
  }
  const datos = {
    clienta: clienta.id,
    molde: deReferencia.molde,
    ...ajustesGuardados,
    secciones,
    generacion: { nombre: deReferencia.nombre, marca: deReferencia.pie.nombre },
    _status: "published",
  };
  const sitio = existente
    ? await payload.update({ collection: "sitios", id: existente.id, data: datos as never, ...OPCIONES_DEL_SISTEMA })
    : await payload.create({ collection: "sitios", data: datos as never, ...OPCIONES_DEL_SISTEMA });
  payload.logger.info(`Sitio de decants publicado (sitio ${sitio.id})`);
  return sitio;
}

/** Lo que la carga con la carpeta necesita para cambiar el sitio: los perfumes activos por su slug y el de la portada con giro. */
function conElMaterial(carpeta: string, perfumes: readonly PerfumeACargar[], ids: ReadonlyMap<string, number>, conPiramides: boolean): ConElMaterial {
  const activos = new Map(perfumes.filter((perfume) => perfume.activo).map((perfume) => [perfume.slug, ids.get(claveDeProducto(perfume.nombre, perfume.casa))!]));
  const claveDeLaPortada = MOLDES.decants.material?.portada?.[0];
  const deLaPortada = perfumes.find((perfume) => perfume.slug === claveDeLaPortada && perfume.activo) ?? null;
  return { carpeta, activos, deLaPortada, conPiramides };
}
