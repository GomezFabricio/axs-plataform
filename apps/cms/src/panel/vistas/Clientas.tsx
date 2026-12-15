import { SetStepNav } from "@payloadcms/ui";
import { notFound } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { puede } from "../../permisos/motor";
import { clientasDeLaLista } from "../datos/personasYClientas";
import { espacioDeLaPeticion } from "../espacio";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { exigirVista } from "./exigirVista";
import { FilaDeClienta } from "./FilaDeClienta";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

const TEXTOS = TEXTOS_DEL_PANEL.axs.clientas;

/**
 * Las clientas de Axs (`/admin/clientas`): cada fila entra al espacio de esa clienta. Es una pantalla del
 * espacio Axs (diseño del panel, sección 2): fuera de él responde «no encontrada», aunque la persona
 * tenga `clientas.ver` (una Dueña lo tiene sobre su propia clienta). «Nueva clienta» solo se ofrece con
 * `clientas.crear`.
 */
export async function Clientas({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  const persona = await exigirVista(initPageResult, "clientas.ver");
  const { req } = initPageResult;
  const adminRoute = req.payload.config.routes.admin;

  if ((await espacioDeLaPeticion(req))?.tipo !== "axs") notFound();

  const clientas = await clientasDeLaLista(req);
  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: TEXTOS.titulo }]} />
      <EncabezadoDeLaVista titulo={TEXTOS.titulo}>
        {puede(persona, "clientas.crear") ? (
          <a className="axs-boton axs-boton--principal" href={formatAdminURL({ adminRoute, path: "/collections/clientas/create" })}>
            <i className="ph ph-plus" aria-hidden="true" />
            {TEXTOS.nueva}
          </a>
        ) : null}
      </EncabezadoDeLaVista>
      {clientas.length === 0 ? (
        <p className="axs-lista__vacio">{TEXTOS.vacio}</p>
      ) : (
        <ul className="axs-filas" aria-label={TEXTOS.listaEtiqueta}>
          {clientas.map((clienta) => (
            <li key={clienta.id}>
              <FilaDeClienta clienta={clienta} rutaDelAdmin={adminRoute} />
            </li>
          ))}
        </ul>
      )}
    </PlantillaDelPanel>
  );
}
