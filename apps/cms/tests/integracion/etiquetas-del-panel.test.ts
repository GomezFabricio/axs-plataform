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
];

describe("etiquetas del panel de las colecciones de acceso", () => {
  it.each(ETIQUETAS)("%s.%s se lee como «%s»", async (coleccion, campo, etiqueta) => {
    const payload = await obtenerPayloadDeTest();
    const definicion = payload.collections[coleccion as "perfiles"].config.fields.find(
      (f) => "name" in f && f.name === campo,
    );

    expect(definicion, `no hay un campo ${campo} en ${coleccion}`).toBeDefined();
    expect(definicion && "label" in definicion ? definicion.label : undefined).toBe(etiqueta);
  });
});
