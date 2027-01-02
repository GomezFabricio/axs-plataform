import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Payload } from "payload";
import { PLANTILLA_AXS, aplicarPlantilla, type SeccionNueva } from "@axs/cms-client";
import { enFormaDePayload, esFoto, type ArchivoDelContrato } from "../secciones/formaDePayload";
import { CAPTURAS_DEL_SITIO_DE_AXS } from "./capturasDelSitioDeAxs";
import { asegurarCliente, asegurarFotoConNombre, DIR_PUBLIC_GENERICOS, OPCIONES_DEL_SISTEMA, sitioDe } from "./muestra";

export { CAPTURAS_DEL_SITIO_DE_AXS, type CapturaDelSitioDeAxs } from "./capturasDelSitioDeAxs";

/**
 * La carga del sitio de Axs, la vidriera de la plataforma (sección 7 del diseño del sitio de Axs), al final de `cms:seed`: el cliente
 * `sitio-de-axs` con su cortesía a medida y su sitio del molde `axs`, nacido de `PLANTILLA_AXS` con las fotos y los ejemplos de la
 * sección 14.
 *
 * **Las fotos** salen de una carpeta de capturas (`CAPTURAS_DEL_SITIO_DE_AXS` dice qué nombres busca y qué campo llena cada uno; los
 * escribe el script de la tarea 8). Lo que falta en la carpeta, o todo sin ella, usa una de las seis fotos de prueba de la aplicación
 * genérica, subida con el sufijo `-respaldo` para que no se confunda con la real el día que llegue. El póster del lujo es siempre de
 * respaldo: el video, el póster y la captura del lujo se suben desde el panel (tarea 11), y la sección nace oculta.
 *
 * **El sitio nace en borrador:** los dos documentos legales y el WhatsApp de Axs son textos de ejemplo (`reemplazar`), y la regla de
 * siempre no deja publicarlo hasta que un abogado los revise y se cargue el número real (sección 15). Con la cortesía a medida se
 * publica sin el pago del diseño.
 *
 * Corre como el actor de sistema y pasa por las mismas reglas que cualquier guardado. Idempotente: repetirla no duplica el cliente, las
 * fotos ni el sitio. Mientras el sitio no tenga ninguna versión publicada, repetirla vuelve el borrador al contenido de referencia (lo
 * que se cambió en el panel se pierde), como la carga de Sabrina. **Si el sitio ya tiene una versión publicada, no lo toca**: ni el
 * borrador que Axs esté escribiendo ni lo publicado, y no sube fotos; solo asegura el cliente y lo dice en el registro. Para volver a la
 * plantilla con la vidriera publicada, se restaura una versión o se edita desde el panel. Una foto que ya existía con su nombre no se
 * vuelve a subir: para cambiarla por una nueva, se reemplaza desde el panel.
 */

/** El cliente de la vidriera (D3): su identificador no es un subdominio, el sitio vive en el dominio propio de Axs. */
export const SLUG_DEL_CLIENTE_DE_AXS = "sitio-de-axs";
const NOMBRE_DEL_CLIENTE_DE_AXS = "Axs";
const MOTIVO_DE_LA_CORTESIA = "Sitio propio de Axs";

/**
 * La carpeta donde el script de la tarea 8 deja las capturas: fuera de git (`.gitignore`). Solo existe donde se corrió el script;
 * desde otra copia del repositorio, `cms:seed` la toma de `CARPETA_DE_CAPTURAS_DE_AXS` (`carpetaDeCapturasDelEntorno`).
 */
export const CARPETA_DE_CAPTURAS_POR_OMISION = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../sites/axs/pruebas/capturas/salida");

/** La variable de entorno con la que `cms:seed` recibe otra carpeta de capturas. */
export const VARIABLE_DE_LA_CARPETA_DE_CAPTURAS = "CARPETA_DE_CAPTURAS_DE_AXS";

/**
 * La carpeta de capturas que pide el entorno de `cms:seed`: la de la variable (una ruta relativa se lee desde donde se escribió el
 * comando, `INIT_CWD`, porque `pnpm --filter` corre en `apps/cms`) o, si no hay variable, la de por omisión si existe. Sin ninguna, nada:
 * la carga usa las fotos de prueba. Una carpeta pedida que no existe lanza: con una ruta mal escrita, la carga no cambia en silencio las
 * capturas reales por las de prueba.
 */
export function carpetaDeCapturasDelEntorno(entorno: Readonly<Record<string, string | undefined>>): string | undefined {
  const pedida = entorno[VARIABLE_DE_LA_CARPETA_DE_CAPTURAS]?.trim();
  if (!pedida) return existsSync(CARPETA_DE_CAPTURAS_POR_OMISION) ? CARPETA_DE_CAPTURAS_POR_OMISION : undefined;
  const carpeta = path.resolve(entorno["INIT_CWD"] ?? process.cwd(), pedida);
  if (!existsSync(carpeta)) throw new Error(`${VARIABLE_DE_LA_CARPETA_DE_CAPTURAS} pide ${carpeta}, que no existe. Corregí la ruta, o sacá la variable para usar la carpeta por omisión.`);
  return carpeta;
}

/** Lo que una carga puede cambiar: la carpeta de capturas. Sin ella, todas las fotos son las de prueba. */
export interface OpcionesDelSitioDeAxs {
  capturas?: string;
}

const GENERACION = { nombre: NOMBRE_DEL_CLIENTE_DE_AXS, marca: NOMBRE_DEL_CLIENTE_DE_AXS } as const;

/** El póster de respaldo del lujo: ninguna captura lo produce (se sube desde el panel con el video, tarea 11). */
const POSTER_DEL_LUJO = { nombre: "lujo-poster.png", textoAlternativo: "Un frasco de perfume girando sobre un fondo liso, antes de reproducir la grabación." } as const;

type Registro = Record<string, unknown>;

/** Cuántas fotos de prueba tiene la aplicación genérica (`public/muestrario/foto-1.png` a `foto-6.png`). */
const FOTOS_DE_PRUEBA = 6;

/** De dónde sale la foto de un nombre de la tabla: la carpeta de capturas si el archivo está, y si no una foto de prueba. */
function origenDeLaFoto(nombre: string, capturas: string | undefined): { carpeta: string; ruta: string; nombreEnLaBiblioteca: string } {
  const base = `${SLUG_DEL_CLIENTE_DE_AXS}-${path.basename(nombre, path.extname(nombre))}`;
  if (capturas !== undefined && CAPTURAS_DEL_SITIO_DE_AXS.some((captura) => captura.nombre === nombre) && existsSync(path.join(capturas, nombre))) {
    return { carpeta: capturas, ruta: nombre, nombreEnLaBiblioteca: base };
  }
  const posicion = Math.max(0, CAPTURAS_DEL_SITIO_DE_AXS.findIndex((captura) => captura.nombre === nombre));
  return { carpeta: DIR_PUBLIC_GENERICOS, ruta: `/muestrario/foto-${(posicion % FOTOS_DE_PRUEBA) + 1}.png`, nombreEnLaBiblioteca: `${base}-respaldo` };
}

/** La foto de un nombre de la tabla, en la forma del contrato: la sube `subirLaFoto`. El nombre va en `url`. */
function fotoDe(nombre: string): { url: string; textoAlternativo: string } {
  const captura = CAPTURAS_DEL_SITIO_DE_AXS.find((candidata) => candidata.nombre === nombre);
  if (!captura) throw new Error(`«${nombre}» no está en CAPTURAS_DEL_SITIO_DE_AXS.`);
  return { url: nombre, textoAlternativo: captura.textoAlternativo };
}

/** Un campo de una sección de la plantilla, sin tipos: la plantilla trae todos los campos con su foto en `null`, y acá se completan. */
function comoRegistro(valor: unknown): Registro {
  return valor as Registro;
}

/** El nombre del archivo de una muestra de un rubro: la última a 1440 es también la imagen de su ejemplo (sección 14, D105). */
const nombreDeLaMuestra = (rubro: string, paleta: string, ancho: 1440 | 390) => `${rubro}-${paleta}-${ancho}.jpg`;

/**
 * La sección de la plantilla con sus fotos puestas (en la forma del contrato, `{ url, textoAlternativo }`): cada foto de las que la
 * plantilla deja en `null`. Las que no están en la tabla (el póster del lujo) llevan su nombre propio.
 */
function conLasFotos(seccion: SeccionNueva): SeccionNueva {
  switch (seccion.tipo) {
    case "axsPortada":
      return { ...seccion, imagen: fotoDe("portada-abanico.png"), imagenCelular: fotoDe("portada-celular.png") };
    case "axsRubros":
      return {
        ...seccion,
        rubros: seccion.rubros.map((rubro) => {
          const muestras = rubro.muestras.map((muestra) => ({
            ...muestra,
            imagen: fotoDe(nombreDeLaMuestra(rubro.rubro, muestra.paleta, 1440)),
            imagenCelular: fotoDe(nombreDeLaMuestra(rubro.rubro, muestra.paleta, 390)),
          }));
          // La imagen del ejemplo de un rubro es la última muestra a 1440 (sección 14, D105): el mismo sitio en otra paleta, así la página
          // del rubro no repite la captura de la primera, que es la que se ve al entrar.
          return { ...rubro, muestras, ejemplos: rubro.ejemplos.map((ejemplo) => ({ ...ejemplo, imagen: muestras.at(-1)!.imagen })) };
        }),
      };
    case "axsPanel":
      return { ...seccion, capturas: seccion.capturas.map((captura, posicion) => ({ ...captura, imagen: fotoDe(`panel-${posicion + 1}.jpg`) })) };
    case "axsAMedida":
      return {
        ...seccion,
        // La portada de Sabrina (D108): decants ya está en el primer ejemplo y en el lujo. Su permiso escrito sigue pendiente (D63).
        imagen: fotoDe("sabrina-1440.jpg"),
        ejemplos: seccion.ejemplos.map((ejemplo, posicion) => ({ ...ejemplo, imagen: fotoDe(posicion === 0 ? "decants-catalogo.jpg" : "sabrina-390.jpg") })),
      };
    case "axsLujo":
      return { ...seccion, poster: { url: POSTER_DEL_LUJO.nombre, textoAlternativo: POSTER_DEL_LUJO.textoAlternativo } };
    default:
      return seccion;
  }
}

/** Si el sitio tiene alguna versión publicada en `_sitios_v`: aunque hoy esté despublicado o con un borrador más nuevo, alguien ya lo publicó. */
async function tieneUnaVersionPublicada(payload: Payload, sitioId: number | string): Promise<boolean> {
  const { totalDocs } = await payload.countVersions({
    collection: "sitios",
    where: { and: [{ parent: { equals: sitioId } }, { "version._status": { equals: "published" } }] },
    overrideAccess: true,
  });
  return totalDocs > 0;
}

/**
 * Carga el sitio de Axs: el cliente con su cortesía y el sitio en borrador, con las fotos de la carpeta de capturas o las de respaldo.
 * Un sitio que ya tiene una versión publicada no se toca (ver arriba).
 */
export async function cargarSitioDeAxs(payload: Payload, { capturas }: OpcionesDelSitioDeAxs = {}): Promise<void> {
  // Un sitio a medida no tiene lugares del plan: el cliente no necesita adicionales (como decants).
  const clienta = await asegurarCliente(
    payload,
    { slug: SLUG_DEL_CLIENTE_DE_AXS, nombre: NOMBRE_DEL_CLIENTE_DE_AXS, lugaresAdicionales: 0 },
    { plan: "aMedida", motivo: MOTIVO_DE_LA_CORTESIA },
  );
  const existente = await sitioDe(payload, clienta);
  if (existente && (await tieneUnaVersionPublicada(payload, existente.id))) {
    payload.logger.info(`Sitio de Axs ya tiene una versión publicada (sitio ${existente.id}): no se toca. Lo que se escribió en el panel queda como está.`);
    return;
  }

  const destino = { payload, clientaId: clienta.id };
  const subirLaFoto = async (archivo: ArchivoDelContrato): Promise<number> => {
    if (!esFoto(archivo)) throw new Error(`La carga del sitio de Axs no sube videos (${archivo.url}).`);
    const { carpeta, ruta, nombreEnLaBiblioteca } = origenDeLaFoto(archivo.url, capturas);
    return asegurarFotoConNombre({ ...destino, carpeta }, ruta, nombreEnLaBiblioteca, archivo.textoAlternativo);
  };

  const { ajustes, secciones: deLaPlantilla } = aplicarPlantilla(PLANTILLA_AXS, GENERACION);
  const ajustesGuardados = comoRegistro(await enFormaDePayload(ajustes));
  const secciones: Registro[] = [];
  for (const seccion of deLaPlantilla) {
    const { tipo, ...resto } = conLasFotos(seccion);
    secciones.push({ blockType: tipo, ...comoRegistro(await enFormaDePayload(resto, { archivo: subirLaFoto, nombre: tipo })) });
  }
  const datos = {
    clienta: clienta.id,
    molde: PLANTILLA_AXS.molde,
    nombre: NOMBRE_DEL_CLIENTE_DE_AXS,
    ...ajustesGuardados,
    secciones,
    generacion: GENERACION,
    _status: "draft",
  };
  const opciones = { ...OPCIONES_DEL_SISTEMA, draft: true } as const;
  const sitio = existente
    ? await payload.update({ collection: "sitios", id: existente.id, data: datos as never, ...opciones })
    : await payload.create({ collection: "sitios", data: datos as never, ...opciones });
  payload.logger.info(`Sitio de Axs cargado en borrador (sitio ${sitio.id})`);
}
