import { UrlHttpsSchema, esMoldeGenerico, type Ajustes, type ClaveMolde, type ContenidoDeSitio, type Seccion } from "@axs/cms-client";
import type { Clienta, Sitio } from "../../payload-types";
import { elMoldeMuestraProductos } from "../ajustes";
import { MAPEADORES } from "../bloques";
import { banderaVigente } from "./bandera";
import { aBotonObligatorio, aMedioOpcional, type ContextoDeArmado } from "./comunes";
import { elSitioOcultaLoQueNoTienePrecio } from "./productos";
import { esSlugDeSubdominio } from "./subdominio";

export type { ContextoDeArmado } from "./comunes";

/**
 * La dirección pública del sitio de una clienta, desde su dominio (DP15, DP17 del panel):
 * `https://<dominio>`. Sin dominio (el adaptador guarda `""` tal cual) no hay dirección. Un dominio que
 * ya trae el protocolo se usa como está. La usan el contrato, la vista previa y el menú del panel, así el
 * sitio y el panel no pueden diferir.
 */
export function direccionPublicaDelSitio(dominio: string | null): string | null {
  const limpio = dominio?.trim() ?? "";
  if (limpio === "") return null;
  return /^https?:\/\//i.test(limpio) ? limpio : `https://${limpio}`;
}

/**
 * La dirección del sitio que viaja en el contrato: una `https://` que el navegador pueda leer, o `null`.
 * El sitio la pasa a `new URL(...)` (la base de los metadatos): una dirección que no se puede leer, o una
 * `http://` (el contrato la quiere segura), no puede llegar hasta ahí. El dominio de un cliente es un
 * texto libre del panel de Axs, así que se juzga acá con la misma regla de los enlaces (`UrlHttpsSchema`).
 */
export function urlDelSitioDe(dominio: string | null): string | null {
  // El protocolo no distingue mayúsculas (`HTTPS://marca.com` es válida), pero `UrlHttpsSchema` sí: se escribe en minúsculas.
  const direccion = direccionPublicaDelSitio(dominio)?.replace(/^https?:\/\//i, (protocolo) => protocolo.toLowerCase()) ?? null;
  return direccion !== null && UrlHttpsSchema.safeParse(direccion).success ? direccion : null;
}

/** La variable de entorno con el dominio bajo el que viven los sitios genéricos (`<slug>.<dominio de sitios>`, DP5). */
export const VARIABLE_DEL_DOMINIO_DE_SITIOS = "DOMINIO_DE_SITIOS";

/** Un nombre de host: etiquetas de letras, números y guiones, sin guion en las puntas, separadas por puntos. */
const NOMBRE_DE_HOST = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/;
const LARGO_MAXIMO_DE_UN_HOST = 253;

/**
 * El dominio bajo el que viven los sitios genéricos, o `null` si la variable no está o no es un nombre de host (con
 * protocolo, puerto, camino o espacios no sirve). La instala quien despliega el CMS, no una persona del panel; en
 * minúsculas, como lo escribe el navegador.
 */
export function dominioDeSitiosDeLaPlataforma(): string | null {
  const dicho = process.env[VARIABLE_DEL_DOMINIO_DE_SITIOS]?.trim().toLowerCase() ?? "";
  return dicho.length > 0 && dicho.length <= LARGO_MAXIMO_DE_UN_HOST && NOMBRE_DE_HOST.test(dicho) ? dicho : null;
}

/**
 * La dirección pública del sitio de un cliente: su dominio propio si lo hay y sirve (`urlDelSitioDe`); si no, y el molde
 * es genérico, su subdominio `https://<slug>.<DOMINIO_DE_SITIOS>`; si no, `null` (como siempre, un sitio a medida sin
 * dominio no tiene dirección). El slug entra en la dirección solo si es una etiqueta de dominio (DP17): un valor guardado
 * de otra forma no arma un subdominio. Los ajustes del contrato y la vista previa la usan, así los dos dicen lo mismo.
 */
export function urlDelSitioDeLaClienta(clienta: Pick<Clienta, "dominio" | "slug">, molde: ClaveMolde): string | null {
  const propia = urlDelSitioDe(clienta.dominio ?? null);
  if (propia !== null || !esMoldeGenerico(molde)) return propia;
  const dominioDeSitios = dominioDeSitiosDeLaPlataforma();
  if (dominioDeSitios === null || !esSlugDeSubdominio(clienta.slug)) return null;
  const direccion = `https://${clienta.slug}.${dominioDeSitios}`;
  return UrlHttpsSchema.safeParse(direccion).success ? direccion : null;
}

/**
 * La dirección que el panel ofrece en «Ver sitio»: la de siempre (`direccionPublicaDelSitio`, el dominio tal como lo escribió
 * Axs) y, si el cliente no tiene dominio y se conoce el molde de su sitio, el subdominio de un genérico. Sin molde (quien mira
 * no puede leer el sitio) o sin slug queda como antes de los genéricos.
 */
export function direccionDelSitioParaElPanel(clienta: { dominio: string | null; slug: string | null }, molde: ClaveMolde | null): string | null {
  const publica = direccionPublicaDelSitio(clienta.dominio);
  if (publica !== null || molde === null || clienta.slug === null) return publica;
  return urlDelSitioDeLaClienta({ dominio: null, slug: clienta.slug }, molde);
}

/**
 * Los ajustes del sitio en la forma del contrato. Cada campo se copia por su nombre: nada del documento
 * (el cliente, las fechas, el estado) llega al contrato por accidente.
 */
function armarAjustes(sitio: Sitio, clienta: Clienta, contexto: ContextoDeArmado): Ajustes {
  const { seo, pie, datosDeContacto, botonFlotante, cabecera, textosDePrecios, textosDeFotos } = sitio;
  return {
    nombre: sitio.nombre,
    molde: sitio.molde,
    paleta: sitio.paleta,
    estiloDeAnimacion: sitio.estiloDeAnimacion,
    urlDelSitio: urlDelSitioDeLaClienta(clienta, sitio.molde),
    datosDeContacto: {
      whatsapp: datosDeContacto.whatsapp,
      ubicacion: datosDeContacto.ubicacion,
      localidad: datosDeContacto.localidad,
      codigoDePais: datosDeContacto.codigoDePais,
    },
    seo: {
      titulo: seo.titulo,
      descripcion: seo.descripcion,
      descripcionAlCompartir: seo.descripcionAlCompartir || null,
      imagen: aMedioOpcional(seo.imagen, contexto.clientaId),
    },
    bandera: banderaVigente(sitio.bandera, contexto.ahora),
    cabecera: { boton: aBotonObligatorio(cabecera.boton), logo: aMedioOpcional(cabecera.logo, contexto.clientaId) },
    pie: {
      nombre: pie.nombre,
      descripcion: pie.descripcion,
      enlaces: (pie.enlaces ?? []).map((enlace) => ({ texto: enlace.texto, icono: enlace.icono, url: enlace.url })),
      nota: pie.nota,
    },
    // El sitio nunca pierde la forma de contacto: el botón flotante solo abre WhatsApp (DP6).
    botonFlotante: { accion: { tipo: "whatsapp", mensaje: botonFlotante.accion.mensaje || null } },
    // Un sitio cuyo molde no muestra precios no los pide (Sabrina): salen vacíos.
    textosDePrecios: {
      desde: textosDePrecios?.desde ?? "",
      aConsultar: textosDePrecios?.aConsultar ?? "",
      promocionHasta: textosDePrecios?.promocionHasta ?? "",
    },
    // Un sitio cuyo molde no muestra productos no tiene fotos ilustrativas que explicar (Sabrina): salen vacíos, aunque la base
    // guarde los de partida.
    textosDeFotos: elMoldeMuestraProductos(sitio.molde)
      ? { ilustrativa: textosDeFotos?.ilustrativa ?? "", ilustrativaDetalle: textosDeFotos?.ilustrativaDetalle ?? "" }
      : { ilustrativa: "", ilustrativaDetalle: "" },
  };
}

/**
 * Las secciones guardadas que se muestran, en el orden guardado: solo `visible: true` (lo que no se eligió no se
 * muestra) y de un tipo que el catálogo conoce (uno que no tiene mapeador no se puede dibujar). La usan el armado
 * y la vista previa, así las dos deciden lo mismo.
 */
export function bloquesQueSeMuestran(sitio: Sitio): NonNullable<Sitio["secciones"]> {
  return (sitio.secciones ?? []).filter((bloque) => bloque.visible === true && Object.hasOwn(MAPEADORES, bloque.blockType));
}

/**
 * Arma el contenido de un sitio como lo recibe quien lo dibuja: los ajustes y las secciones **visibles**,
 * en el orden guardado. Las ocultas se descartan antes de armar nada: no se publican, y sus datos pueden no
 * cumplir las reglas que solo juzgan lo visible (las listas vacías, los destacados repetidos, el botón del
 * pack), así que no pueden entrar al contrato. Solo `visible: true` se muestra, como en las reglas de
 * publicación: lo que no se eligió, no se muestra.
 *
 * Un archivo que no es del cliente del sitio (su dueño cambió después de publicar) no se sirve: sale como un
 * archivo ausente.
 *
 * Esta función no valida: arma. Quien la usa pasa el resultado por `ContenidoDeSitioSchema`, que es el
 * juez de la forma (y lo que el contrato no nombra no sale, porque se arma campo por campo).
 */
export function armarContenidoDeSitio(
  sitio: Sitio,
  clienta: Clienta,
  entrada: Omit<ContextoDeArmado, "clientaId">,
): ContenidoDeSitio {
  // El cliente del sitio es el que se pasa, no uno que traiga el documento: a quien le pertenece cada archivo se
  // compara con él. El molde es el del documento: de él sale lo que el sitio no decide (el mínimo de los filtros).
  const contexto: ContextoDeArmado = {
    molde: sitio.molde,
    ocultarSinPrecio: elSitioOcultaLoQueNoTienePrecio(sitio.molde, sitio.secciones),
    ...entrada,
    clientaId: clienta.id,
  };
  const secciones = bloquesQueSeMuestran(sitio).map((bloque) => MAPEADORES[bloque.blockType](bloque, contexto) as Seccion);
  return {
    slug: clienta.slug,
    ajustes: armarAjustes(sitio, clienta, contexto),
    secciones,
  };
}
