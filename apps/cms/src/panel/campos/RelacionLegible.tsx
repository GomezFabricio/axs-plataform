import { RelationshipField } from "@payloadcms/ui";
import { Forbidden } from "payload";
import type { PayloadRequest, RelationshipFieldServerProps } from "payload";
import React from "react";
import { idsDeRelaciones } from "../../permisos/persona";
import { textoDeLaRelacion } from "../personas";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.relacion;

/** Las colecciones de las relaciones de una persona que este campo sabe nombrar. Las dos titulan con `nombre`. */
const COSAS = { perfiles: TEXTOS.perfil, clientas: TEXTOS.clienta } as const;
type ColeccionNombrada = keyof typeof COSAS;

const esNombrada = (valor: unknown): valor is ColeccionNombrada => valor === "perfiles" || valor === "clientas";

/**
 * Los nombres de los documentos de esos ids que quien pide puede leer, con su acceso (`overrideAccess: false`).
 * Sin permiso para la colección, ninguno; cualquier otro error sigue de largo.
 */
async function nombresLegibles(req: PayloadRequest, coleccion: ColeccionNombrada, ids: number[]): Promise<Map<number, string>> {
  try {
    const { docs } = await req.payload.find({
      collection: coleccion,
      where: { id: { in: ids } },
      select: { nombre: true },
      depth: 0,
      pagination: false,
      overrideAccess: false,
      req,
    });
    return new Map(docs.map((doc) => [doc.id, doc.nombre]));
  } catch (error) {
    if (error instanceof Forbidden) return new Map();
    throw error;
  }
}

/**
 * `perfiles` («Qué puede hacer») y `clientas` en la ficha de una persona (`admin.components.Field`). El campo de
 * relación de Payload pide los títulos con el acceso de quien mira y, por cada perfil o clienta que no puede leer,
 * dibuja «Sin título - ID: n» (`@payloadcms/ui/dist/fields/Relationship/optionsReducer.js:65` en 3.93.0): le pasa
 * a la Editora en su propia cuenta, porque no tiene `perfiles.ver`, y a quien tiene alcance `asignadas` en la
 * ficha de alguien con otras clientas. Este componente de servidor deja el campo de Payload tal cual cuando quien
 * mira puede leer todos; si no, dibuja solo el texto, «Clienta A y 1 clienta que no podés ver», sin campo para
 * editar: elegir entre opciones que no puede leer no tendría sentido. Lee con el acceso de quien mira, nunca con
 * más, y no cambia el valor: el formulario conserva lo guardado y los hooks de `usuarios` siguen decidiendo.
 */
export async function RelacionLegible(props: RelationshipFieldServerProps): Promise<React.ReactElement> {
  const { clientField, data, field, path, permissions, readOnly, req, schemaPath } = props;
  const coleccion = field.relationTo;
  // Sin repetidos: lo guardado puede traer un id dos veces y no por eso es más de lo que se puede leer.
  const ids = [...new Set(idsDeRelaciones(data?.[field.name]))];
  const campoDePayload = (
    <RelationshipField field={clientField} path={path} permissions={permissions} readOnly={readOnly} schemaPath={schemaPath} />
  );
  if (!esNombrada(coleccion) || ids.length === 0) return campoDePayload;

  const legibles = await nombresLegibles(req, coleccion, ids);
  if (legibles.size === ids.length) return campoDePayload;

  const nombres = ids.flatMap((id) => {
    const nombre = legibles.get(id);
    return nombre === undefined ? [] : [nombre];
  });
  const etiqueta = typeof field.label === "string" ? field.label : field.name;
  return (
    <div className="field-type relationship read-only axs-relacion-legible">
      <span className="field-label">{etiqueta}</span>
      <p className="axs-relacion-legible__texto">{textoDeLaRelacion(nombres, ids.length - legibles.size, COSAS[coleccion])}</p>
    </div>
  );
}
