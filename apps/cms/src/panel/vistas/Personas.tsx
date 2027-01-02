import { SetStepNav } from "@payloadcms/ui";
import { notFound } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { puede } from "../../permisos/motor";
import { personasDelEspacio } from "../datos/personasYClientas";
import { espacioDeLaPeticion } from "../espacio";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { exigirVista } from "./exigirVista";
import { ListaDePersonas } from "./ListaDePersonas";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

const TEXTOS = TEXTOS_DEL_PANEL.axs.personas;

/**
 * Todas las personas que entran al panel, de Axs y de cada clienta (`/admin/personas`). Es una pantalla
 * del espacio Axs (diseño del panel, sección 2): fuera de él responde «no encontrada», aunque la persona
 * tenga `personas.ver` (una Dueña lo tiene, y no por eso ve las personas de otras clientas). Qué personas
 * lista lo decide el acceso de quien mira.
 */
export async function Personas({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  const persona = await exigirVista(initPageResult, "personas.ver");
  const { req } = initPageResult;
  const adminRoute = req.payload.config.routes.admin;

  if ((await espacioDeLaPeticion(req))?.tipo !== "axs") notFound();

  const personas = await personasDelEspacio(req);
  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: TEXTOS.titulo }]} />
      <EncabezadoDeLaVista titulo={TEXTOS.titulo} descripcion={TEXTOS.descripcion}>
        {puede(persona, "personas.crear") ? (
          <a className="axs-boton axs-boton--principal" href={formatAdminURL({ adminRoute, path: "/collections/usuarios/create" })}>
            <i className="ph ph-plus" aria-hidden="true" />
            {TEXTOS_DEL_PANEL.axs.equipo.sumar}
          </a>
        ) : null}
      </EncabezadoDeLaVista>
      <ListaDePersonas
        personas={personas}
        rutaDelAdmin={adminRoute}
        mostrarClientas
        etiqueta={TEXTOS.listaEtiqueta}
        textoVacio={TEXTOS.vacio}
      />
    </PlantillaDelPanel>
  );
}
