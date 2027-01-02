import type { AdminViewServerProps } from "payload";
import { notFound } from "next/navigation";
import React from "react";
import { espacioDeLaPeticion } from "../espacio";
import { exigirVista } from "./exigirVista";
import { InicioDeAxs } from "./InicioDeAxs";
import { ResumenDeLaClienta } from "./ResumenDeLaClienta";

/**
 * El inicio del panel (`/admin`), en lugar del tablero de Payload: el inicio de Axs en el espacio Axs y el
 * resumen de la clienta en el de una clienta. Payload ya lo envuelve en su plantilla
 * (`@payloadcms/next/dist/views/Dashboard/index.js`), así que acá no se vuelve a envolver. Lo ve toda persona
 * activa; qué muestra cada parte lo decide el permiso de quien mira, y qué datos lee, su acceso.
 */
export async function Inicio({ initPageResult }: AdminViewServerProps): Promise<React.ReactElement> {
  const persona = await exigirVista(initPageResult, null);
  const espacio = await espacioDeLaPeticion(initPageResult.req);
  if (espacio === null) notFound();

  return (
    <div className="axs-vista">
      {espacio.tipo === "axs" ? (
        <InicioDeAxs initPageResult={initPageResult} persona={persona} />
      ) : (
        <ResumenDeLaClienta initPageResult={initPageResult} persona={persona} />
      )}
    </div>
  );
}
