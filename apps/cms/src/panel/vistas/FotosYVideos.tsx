import { SetStepNav } from "@payloadcms/ui";
import { redirect, notFound } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { puede } from "../../permisos/motor";
import { archivosDelEspacio } from "../datos/archivosDelEspacio";
import { TEXTOS_DEL_PANEL } from "../textos";
import { Biblioteca } from "./Biblioteca";
import { exigirVista } from "./exigirVista";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

/**
 * La biblioteca de fotos y videos del espacio de una clienta (`/admin/fotos-y-videos`, DP19): las dos
 * bibliotecas en una sola pantalla, con "Todo / Fotos / Videos", dónde se usa cada archivo y la subida en
 * lote de Payload. Pide el permiso de ver fotos o el de ver videos; lee con el acceso de quien mira
 * (`archivosDelEspacio`). En el espacio Axs no hay biblioteca: vuelve al inicio.
 */
export async function FotosYVideos({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  const persona = await exigirVista(initPageResult, null);
  const verFotos = puede(persona, "fotos.ver");
  const verVideos = puede(persona, "videos.ver");
  if (!verFotos && !verVideos) notFound();

  const { req } = initPageResult;
  const adminRoute = req.payload.config.routes.admin;
  const archivos = await archivosDelEspacio(req);
  if (archivos === null) redirect(formatAdminURL({ adminRoute }));

  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: TEXTOS_DEL_PANEL.axs.biblioteca.titulo }]} />
      <Biblioteca
        archivos={archivos}
        mostrarUsos={puede(persona, "sitio.ver")}
        puedeSubirFotos={puede(persona, "fotos.subir")}
        puedeSubirVideos={puede(persona, "videos.subir")}
        rutaDelAdmin={adminRoute}
        verFotos={verFotos}
        verVideos={verVideos}
      />
    </PlantillaDelPanel>
  );
}
