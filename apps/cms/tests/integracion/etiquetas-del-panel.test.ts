import type { Field } from "payload";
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
  ["usuarios", "clientas", "Clientes"],
  ["medios", "clienta", "Cliente"],
  ["videos", "clienta", "Cliente"],
];

/** Las opciones del campo `tipo` y del campo `alcance`: el valor guardado sigue siendo `clienta` y `todas`. */
const OPCIONES: Array<[coleccion: string, campo: string, opciones: Array<{ label: string; value: string }>]> = [
  ["usuarios", "tipo", [{ label: "Axs", value: "axs" }, { label: "Cliente", value: "clienta" }]],
  ["perfiles", "tipo", [{ label: "Axs", value: "axs" }, { label: "Cliente", value: "clienta" }]],
  [
    "usuarios",
    "alcance",
    [
      { label: "Todos los clientes", value: "todas" },
      { label: "Los clientes asignados", value: "asignadas" },
    ],
  ],
];

/** Cómo se llama cada colección en el panel, en singular y en plural. */
const COLECCIONES: Array<[slug: string, singular: string, plural: string]> = [
  ["usuarios", "Persona", "Personas"],
  ["medios", "Foto", "Fotos"],
  ["videos", "Video", "Videos"],
  ["clientas", "Cliente", "Clientes"],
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

/**
 * Los arrays del sitio de Sabrina. Payload arma el singular del botón «Añadir» quitando la «s» final
 * del nombre ("Redes" daba «Añadir Rede») y el título del campo con el nombre sin tildes
 * ("parrafos" daba «Parrafos»): cada array declara `labels` y, donde el nombre no alcanza, `label`.
 */
const ARRAYS_DEL_SITIO: Array<[ruta: string, singular: string, plural: string, titulo?: string]> = [
  ["hero.escenas", "Escena", "Escenas"],
  ["sobreMi.parrafos", "Párrafo", "Párrafos", "Párrafos"],
  ["pilares.pilares", "Pilar", "Pilares"],
  ["reels.reels", "Reel", "Reels"],
  ["pack.incluye", "Ítem", "Ítems", "Incluye"],
  ["comoTrabajo.pasos", "Paso", "Pasos"],
  ["experiencias.experiencias", "Experiencia", "Experiencias"],
  ["experiencias.tambienOrganizo", "Actividad", "Actividades", "También organizo"],
  ["testimonios.testimonios", "Testimonio", "Testimonios", "Testimonios"],
  ["marcas.marcas", "Marca", "Marcas"],
  ["faq.items", "Pregunta", "Preguntas", "Preguntas"],
  ["redes.redes", "Red", "Redes"],
];

type CampoDeArray = Extract<Field, { type: "array" }>;

/** Todos los arrays de una lista de campos, con la ruta de nombres que los lleva hasta cada uno. */
function arraysDe(campos: Field[], ruta: string[] = []): Array<{ ruta: string; campo: CampoDeArray }> {
  return campos.flatMap((campo) => {
    const aqui = "name" in campo && campo.name ? [...ruta, campo.name] : ruta;
    const propios = campo.type === "array" ? [{ ruta: aqui.join("."), campo }] : [];
    return [...propios, ...("fields" in campo ? arraysDe(campo.fields, aqui) : [])];
  });
}

describe("etiquetas de los arrays del panel", () => {
  it.each(ARRAYS_DEL_SITIO)("%s se llama «%s» y «%s»", async (ruta, singular, plural, titulo) => {
    const payload = await obtenerPayloadDeTest();
    const global = payload.config.globals.find((candidato) => candidato.slug === "sitio-sabrina");
    const encontrado = arraysDe(global?.fields ?? []).find((a) => a.ruta === ruta);

    expect(encontrado, `no hay un array ${ruta}`).toBeDefined();
    expect(encontrado?.campo.labels).toEqual({ singular, plural });
    if (titulo) expect(encontrado?.campo.label).toBe(titulo);
  });

  it("el sitio de Sabrina no tiene arrays fuera de la lista", async () => {
    const payload = await obtenerPayloadDeTest();
    const global = payload.config.globals.find((candidato) => candidato.slug === "sitio-sabrina");

    expect(arraysDe(global?.fields ?? []).map((a) => a.ruta).sort()).toEqual(
      ARRAYS_DEL_SITIO.map(([ruta]) => ruta).sort(),
    );
  });
});

describe("etiquetas de las opciones del panel", () => {
  it.each(OPCIONES)("%s.%s ofrece sus opciones en español", async (coleccion, campo, opciones) => {
    const payload = await obtenerPayloadDeTest();
    const definicion = payload.collections[coleccion as "perfiles"].config.fields.find(
      (f) => "name" in f && f.name === campo,
    );

    expect(definicion && "options" in definicion ? definicion.options : undefined).toEqual(opciones);
  });
});
