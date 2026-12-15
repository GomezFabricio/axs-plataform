import { describe, expect, it } from "vitest";
import { etiquetaDeSeccion } from "@/panel/sitio";
import { obtenerPayloadDeTest } from "../soporte/fabricas";

/**
 * Las etiquetas que lee una persona en el panel. Payload arma la de un campo a partir de su nombre
 * ("descripcion" pasa a "Descripcion", "correoDelAutor" a "Correo Del Autor"), y el contenido visible
 * lleva tildes y mayúscula solo al principio. Cada campo de las colecciones nuevas, o que este cambio
 * reformó, declara la suya.
 */

const ETIQUETAS: Array<[coleccion: string, campo: string, etiqueta: string]> = [
  ["perfiles", "descripcion", "Descripción"],
  ["cambios-de-acceso", "accion", "Acción"],
  ["cambios-de-acceso", "autor", "Autor"],
  ["cambios-de-acceso", "porSistema", "Hecho por el sistema"],
  ["cambios-de-acceso", "perfil", "Perfil"],
  ["cambios-de-acceso", "persona", "Persona"],
  ["cambios-de-acceso", "antes", "Antes"],
  ["cambios-de-acceso", "despues", "Después"],
  ["cambios-de-acceso", "correoDelAutor", "Correo del autor"],
  ["cambios-de-acceso", "correoDeLaPersona", "Correo de la persona"],
  ["cambios-de-acceso", "nombreDelPerfil", "Nombre del perfil"],
  ["usuarios", "nombre", "Nombre"],
  ["usuarios", "tipo", "Tipo"],
  ["usuarios", "perfiles", "Qué puede hacer"],
  ["usuarios", "alcance", "Alcance"],
  ["usuarios", "clientas", "Clientas"],
];

/** Cómo se llama cada colección en el panel, en singular y en plural. */
const COLECCIONES: Array<[slug: string, singular: string, plural: string]> = [
  ["usuarios", "Persona", "Personas"],
  ["medios", "Foto", "Fotos"],
  ["videos", "Video", "Videos"],
  ["clientas", "Clienta", "Clientas"],
  ["perfiles", "Perfil", "Perfiles"],
  ["cambios-de-acceso", "Cambio de acceso", "Registro de cambios"],
];

/** Cómo se llama cada global en el panel. */
const GLOBALES: Array<[slug: string, etiqueta: string]> = [
  ["sitio-sabrina", "Sitio de Sabrina"],
  ["parametros", "Parámetros"],
];

/**
 * Las secciones de primer nivel del sitio de Sabrina, como las nombra la maqueta del panel. El
 * panel las usa para decir dónde se usa un archivo ("en uso en Portada"): sin etiqueta diría la
 * clave del campo ("Hero").
 */
const SECCIONES_DEL_SITIO: Array<[clave: string, etiqueta: string]> = [
  ["config", "Datos y colores"],
  ["hero", "Portada"],
  ["sobreMi", "Sobre mí"],
  ["proposito", "Propósito"],
  ["pilares", "Lo que hago"],
  ["reels", "Reels"],
  ["pack", "Pack"],
  ["comoTrabajo", "Cómo trabajo"],
  ["experiencias", "Experiencias"],
  ["testimonios", "Opiniones"],
  ["marcas", "Marcas"],
  ["faq", "Preguntas frecuentes"],
  ["contacto", "Contacto"],
  ["redes", "Redes"],
];

describe("etiquetas del panel de las colecciones y los globales", () => {
  it.each(COLECCIONES)("la colección %s se llama «%s» y «%s»", async (slug, singular, plural) => {
    const payload = await obtenerPayloadDeTest();
    const { labels } = payload.collections[slug as "perfiles"].config;

    expect(labels).toEqual({ singular, plural });
  });

  it.each(GLOBALES)("el global %s se llama «%s»", async (slug, etiqueta) => {
    const payload = await obtenerPayloadDeTest();

    expect(payload.config.globals.find((global) => global.slug === slug)?.label).toBe(etiqueta);
  });

  it.each(SECCIONES_DEL_SITIO)("la sección %s del sitio de Sabrina se llama «%s»", async (clave, etiqueta) => {
    const payload = await obtenerPayloadDeTest();

    expect(etiquetaDeSeccion(payload, "sitio-sabrina", clave)).toBe(etiqueta);
  });

  it("toda sección de primer nivel del sitio de Sabrina tiene su etiqueta en la lista", async () => {
    const payload = await obtenerPayloadDeTest();
    const global = payload.config.globals.find((candidato) => candidato.slug === "sitio-sabrina");
    const secciones = global?.fields.flatMap((campo) => (campo.type === "group" && "name" in campo ? [campo.name] : [])) ?? [];

    expect(secciones.sort()).toEqual(SECCIONES_DEL_SITIO.map(([clave]) => clave).sort());
  });
});

describe("etiquetas del panel de los campos de acceso", () => {
  it.each(ETIQUETAS)("%s.%s se lee como «%s»", async (coleccion, campo, etiqueta) => {
    const payload = await obtenerPayloadDeTest();
    const definicion = payload.collections[coleccion as "perfiles"].config.fields.find(
      (f) => "name" in f && f.name === campo,
    );

    expect(definicion, `no hay un campo ${campo} en ${coleccion}`).toBeDefined();
    expect(definicion && "label" in definicion ? definicion.label : undefined).toBe(etiqueta);
  });
});
