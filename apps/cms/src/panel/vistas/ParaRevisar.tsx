import { SetStepNav } from "@payloadcms/ui";
import { notFound } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { revisionesAbiertas } from "../datos/cobros";
import { espacioDeLaPeticion } from "../espacio";
import { RUTA_DE_COBROS, rutaDeLaFicha } from "../rutas";
import { TEXTOS_DEL_PANEL } from "../textos";
import { RenglonDeRevision } from "./AccionesDeCobros";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { exigirVista } from "./exigirVista";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

const TEXTOS = TEXTOS_DEL_PANEL.axs.cobros;

/**
 * «Para revisar» (`/admin/cobros/revisar`, diseño de suscripciones y cobros, sección 12): las revisiones de cobros abiertas, la más nueva
 * primero, cada una con su detalle (siempre: una periodicidad pedida que el débito no toma usa el tipo `montoDistinto` y solo el detalle lo
 * dice), su cliente, la ficha de su suscripción y «Resolver» con una nota; un reembolso pedido se marca hecho aparte, con
 * `cobros.confirmarTransferencias`. Pide `cobros.administrar` con `exigirVista` y es del espacio Axs.
 */
export async function ParaRevisar({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  await exigirVista(initPageResult, "cobros.administrar");
  const { req } = initPageResult;
  if ((await espacioDeLaPeticion(req))?.tipo !== "axs") notFound();
  const rutaDelAdmin = req.payload.config.routes.admin;
  const revisiones = await revisionesAbiertas(req);
  const textos = TEXTOS.revisar;

  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: TEXTOS.volver, url: formatAdminURL({ adminRoute: rutaDelAdmin, path: RUTA_DE_COBROS }) }, { label: textos.titulo }]} />
      <EncabezadoDeLaVista titulo={textos.titulo} descripcion={textos.descripcion} />
      {revisiones.length === 0 ? (
        <p className="axs-lista__vacio">{textos.vacio}</p>
      ) : (
        <ul aria-label={textos.etiqueta} className="axs-revisiones">
          {revisiones.map((revision) => (
            <RenglonDeRevision
              key={revision.id}
              revision={revision}
              rutaDeLaFicha={revision.suscripcionId === null ? null : formatAdminURL({ adminRoute: rutaDelAdmin, path: rutaDeLaFicha(revision.suscripcionId) as `/${string}` })}
            />
          ))}
        </ul>
      )}
    </PlantillaDelPanel>
  );
}
