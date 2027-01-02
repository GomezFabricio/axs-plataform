import type { PayloadRequest, UIFieldServerProps } from "payload";
import React from "react";
import { idDeRelacion } from "../../permisos/persona";
import { hayQueAvisarDelEspacio } from "../editorDelSitio";
import { mismoEspacio, type Espacio } from "../eleccionDelEspacio";
import { espacioDeLaPeticion, espaciosDeLaPeticion } from "../espacio";
import { TEXTOS_DEL_PANEL } from "../textos";
import { AbrirLaParte } from "./AbrirLaParte";
import { PasarAlEspacio } from "./PasarAlEspacio";

const TEXTOS = TEXTOS_DEL_PANEL.axs.editor.avisoDelEspacio;

/** A qué espacio pasar y cómo se llama su cliente; `null` si no hay que avisar o la persona no tiene ese espacio. */
export async function espacioAlQuePasar(req: PayloadRequest, idClienta: number | undefined): Promise<{ espacio: Espacio; nombre: string } | null> {
  if (idClienta === undefined || !hayQueAvisarDelEspacio(await espacioDeLaPeticion(req), idClienta)) return null;
  const delSitio: Espacio = { tipo: "clienta", clienta: idClienta };
  // Las opciones son solo los espacios de la persona: un cliente fuera de su alcance no aparece y no hay a dónde pasar.
  const opcion = (await espaciosDeLaPeticion(req)).find((candidata) => mismoEspacio(candidata.espacio, delSitio));
  return opcion ? { espacio: delSitio, nombre: opcion.nombre } : null;
}

/**
 * El aviso de que se está editando el sitio de un cliente desde otro espacio (Diferidos del panel, «Espacio y
 * filtro»): el cajón de elegir una foto o un video aplica el filtro del espacio además del del cliente del sitio, así
 * que desde otro cliente sale vacío, y lo que se sube desde ahí toma el cliente del espacio. Ofrece pasar al espacio
 * del cliente del sitio.
 */
export function AvisoDelEspacioDelSitio({ espacio, nombre }: { espacio: Espacio; nombre: string }): React.ReactElement {
  return (
    <div className="axs-aviso axs-aviso--editor" role="note">
      <i aria-hidden="true" className="ph ph-info axs-aviso__icono" />
      <div className="axs-aviso__texto">
        <p className="axs-aviso__titulo">{TEXTOS.titulo.replace("{{clienta}}", nombre)}</p>
        <p>{TEXTOS.detalle}</p>
      </div>
      <PasarAlEspacio espacio={espacio} nombre={nombre} />
    </div>
  );
}

/**
 * El campo `ui` de arriba de las pestañas del editor del sitio: el aviso del espacio, si hace falta, y `AbrirLaParte`
 * (la línea que explica el editor y la pestaña que pide la dirección). Es de servidor porque Payload les pasa a estos
 * componentes la petición y las preferencias del documento (`preferences`), que `AbrirLaParte` necesita completas.
 */
export async function ArribaDeLasPestanas({
  data,
  preferences,
  req,
  rutaDeLasPestanas,
}: UIFieldServerProps & { rutaDeLasPestanas: string }): Promise<React.ReactElement> {
  const pasar = await espacioAlQuePasar(req, idDeRelacion((data as Record<string, unknown> | undefined)?.["clienta"]));
  return (
    <div className="axs-editor__arriba">
      {pasar ? <AvisoDelEspacioDelSitio espacio={pasar.espacio} nombre={pasar.nombre} /> : null}
      <AbrirLaParte preferencias={preferences} rutaDeLasPestanas={rutaDeLasPestanas} />
    </div>
  );
}
