import { describe, expect, it } from "vitest";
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
const GLOBALES: Array<[slug: string, etiqueta: string]> = [["parametros", "Parámetros"]];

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

describe("etiquetas de las opciones del panel", () => {
  it.each(OPCIONES)("%s.%s ofrece sus opciones en español", async (coleccion, campo, opciones) => {
    const payload = await obtenerPayloadDeTest();
    const definicion = payload.collections[coleccion as "perfiles"].config.fields.find(
      (f) => "name" in f && f.name === campo,
    );

    expect(definicion && "options" in definicion ? definicion.options : undefined).toEqual(opciones);
  });
});
