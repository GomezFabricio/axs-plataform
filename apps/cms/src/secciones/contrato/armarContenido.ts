import { UrlHttpsSchema, type Ajustes, type ContenidoDeSitio, type Seccion } from "@axs/cms-client";
import type { Clienta, Sitio } from "../../payload-types";
import { MAPEADORES } from "../bloques";
import { banderaVigente } from "./bandera";
import { aBotonObligatorio, aMedioOpcional, type ContextoDeArmado } from "./comunes";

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

/**
 * Los ajustes del sitio en la forma del contrato. Cada campo se copia por su nombre: nada del documento
 * (el cliente, las fechas, el estado) llega al contrato por accidente.
 */
function armarAjustes(sitio: Sitio, clienta: Clienta, contexto: ContextoDeArmado): Ajustes {
  const { seo, pie, datosDeContacto, botonFlotante, cabecera, textosDePrecios } = sitio;
  return {
    nombre: sitio.nombre,
    molde: sitio.molde,
    paleta: sitio.paleta,
    estiloDeAnimacion: sitio.estiloDeAnimacion,
    urlDelSitio: urlDelSitioDe(clienta.dominio ?? null),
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
    // Un sitio cuyo molde no ofrece propuestas no los pide (Sabrina): salen vacíos.
    textosDePrecios: { desde: textosDePrecios?.desde ?? "", aConsultar: textosDePrecios?.aConsultar ?? "" },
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
  // compara con él.
  const contexto: ContextoDeArmado = { ...entrada, clientaId: clienta.id };
  const secciones = bloquesQueSeMuestran(sitio).map((bloque) => MAPEADORES[bloque.blockType](bloque, contexto) as Seccion);
  return {
    slug: clienta.slug,
    ajustes: armarAjustes(sitio, clienta, contexto),
    secciones,
  };
}
