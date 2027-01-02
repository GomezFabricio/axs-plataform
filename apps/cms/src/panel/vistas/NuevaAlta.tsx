import { SetStepNav } from "@payloadcms/ui";
import { notFound } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { OPCIONES_DE_COLOR, ORDEN_DE_LOS_RUBROS } from "@axs/cms-client/claves";
import { FormularioDeNuevaAlta } from "../componentes/FormularioDeNuevaAlta";
import { espacioDeLaPeticion } from "../espacio";
import { RUTA_DE_ALTAS, RUTA_DE_LA_FICHA_DEL_ALTA } from "../rutas";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { exigirVista } from "./exigirVista";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

const TEXTOS = TEXTOS_DEL_PANEL.axs.altas;

/**
 * «Nueva alta» (`/admin/altas/nueva`, diseño del alta con vista previa, sección 12): el alta hecha por Axs. Pide `altas.administrar` con
 * `exigirVista` (quien solo ve las altas no la ve) y es del espacio Axs. El formulario manda `POST /api/altas/panel`; los rubros y los
 * colores salen del catálogo, nunca de un `.tsx`; los rubros, en el orden del alta (`ORDEN_DE_LOS_RUBROS`, diseño del molde de comercios 5.5).
 */
export async function NuevaAlta({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  await exigirVista(initPageResult, "altas.administrar");
  const { req } = initPageResult;
  if ((await espacioDeLaPeticion(req))?.tipo !== "axs") notFound();
  const rutaDelAdmin = req.payload.config.routes.admin;
  const rutaDeAltas = formatAdminURL({ adminRoute: rutaDelAdmin, path: RUTA_DE_ALTAS });

  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: TEXTOS.volver, url: rutaDeAltas }, { label: TEXTOS.nuevaTitulo }]} />
      <EncabezadoDeLaVista titulo={TEXTOS.nuevaTitulo} descripcion={TEXTOS.nuevaDescripcion} />
      <FormularioDeNuevaAlta
        colores={OPCIONES_DE_COLOR.map((color) => ({ valor: color.clave, etiqueta: color.etiqueta, muestra: color.muestra }))}
        rubros={ORDEN_DE_LOS_RUBROS.map((clave) => ({ valor: clave, etiqueta: TEXTOS.rubros[clave] }))}
        rutaDeLaApi={`${req.payload.config.routes.api}/altas/panel`}
        rutaDeLaFicha={formatAdminURL({ adminRoute: rutaDelAdmin, path: RUTA_DE_LA_FICHA_DEL_ALTA as `/${string}` })}
        rutaDeLasAltas={rutaDeAltas}
      />
    </PlantillaDelPanel>
  );
}
