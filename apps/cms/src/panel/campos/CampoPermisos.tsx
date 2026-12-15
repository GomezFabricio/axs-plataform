import type { SelectFieldServerProps } from "payload";
import React from "react";
import { esDuenoDeAxs } from "../../permisos/motor";
import { resolverPersona } from "../../permisos/persona";
import type { TipoDePersona } from "../../permisos/tipos";
import { TablaDePermisos } from "./TablaDePermisos";

const esTipo = (valor: unknown): valor is TipoDePersona => valor === "axs" || valor === "clienta";

/**
 * El campo `permisos` de `perfiles` (`admin.components.Field`): la tabla de casillas en lugar del select
 * múltiple de Payload. Es un componente de servidor y solo calcula lo que la tabla necesita saber de quien
 * mira y del perfil:
 *
 * - `puedeReservados`: solo el Dueño de Axs reparte permisos reservados (`esDuenoDeAxs`, la misma
 *   comprobación de las reglas de `perfiles`). Para los demás esas casillas se ven, deshabilitadas.
 * - `protegido`: un perfil protegido (los dueños) no se edita; la tabla lo muestra con todo lo de su tipo.
 * - `readOnly`: lo que Payload decidió sobre el documento (quien no puede editarlo).
 *
 * Es presentación: aunque la tabla dejara marcar algo de más, quien decide qué se guarda sigue siendo el
 * servidor (`reglasDePerfiles.ts`), que completa los permisos requeridos y rechaza los reservados de quien
 * no es dueño. El campo guarda la misma lista de claves de siempre.
 */
export async function CampoPermisos({ data, path, readOnly, req }: SelectFieldServerProps): Promise<React.ReactElement> {
  const persona = await resolverPersona(req);
  const tipo: unknown = data?.["tipo"];
  return (
    <TablaDePermisos
      path={path}
      protegido={data?.["protegido"] === true}
      puedeReservados={persona !== null && esDuenoDeAxs(persona)}
      readOnly={readOnly === true}
      tipoInicial={esTipo(tipo) ? tipo : undefined}
    />
  );
}
