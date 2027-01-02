import { SetStepNav } from "@payloadcms/ui";
import { redirect } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { puede } from "../../permisos/motor";
import { personasDelEspacio } from "../datos/personasYClientas";
import { mismoEspacio } from "../eleccionDelEspacio";
import { espacioDeLaPeticion, espaciosDeLaPeticion } from "../espacio";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { exigirVista } from "./exigirVista";
import { ListaDePersonas } from "./ListaDePersonas";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

const TEXTOS = TEXTOS_DEL_PANEL.axs.equipo;

/**
 * El equipo del espacio de una clienta (`/admin/equipo`): quiénes pueden entrar al panel de esa clienta y
 * qué puede hacer cada una. Una persona de la clienta lo ve como «Mi equipo»; alguien de Axs que está en
 * el espacio de una clienta, como «Equipo de <clienta>». Pide `personas.ver`; «Sumar persona» solo se
 * ofrece con `personas.crear`. En el espacio Axs no hay equipo: vuelve al inicio (las personas de todos
 * están en `/admin/personas`).
 */
export async function Equipo({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  const persona = await exigirVista(initPageResult, "personas.ver");
  const { req } = initPageResult;
  const adminRoute = req.payload.config.routes.admin;

  const espacio = await espacioDeLaPeticion(req);
  if (espacio?.tipo !== "clienta") redirect(formatAdminURL({ adminRoute }));

  const [personas, opciones] = await Promise.all([personasDelEspacio(req), espaciosDeLaPeticion(req)]);
  const nombreDeLaClienta = opciones.find((opcion) => mismoEspacio(opcion.espacio, espacio))?.nombre ?? "";
  const titulo =
    persona.tipo === "clienta" ? TEXTOS.tituloPropio : TEXTOS.tituloDeLaClienta.replace("{{clienta}}", nombreDeLaClienta);

  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: titulo }]} />
      <EncabezadoDeLaVista titulo={titulo} descripcion={TEXTOS.descripcion}>
        {puede(persona, "personas.crear") ? (
          <a className="axs-boton axs-boton--principal" href={formatAdminURL({ adminRoute, path: "/collections/usuarios/create" })}>
            <i className="ph ph-plus" aria-hidden="true" />
            {TEXTOS.sumar}
          </a>
        ) : null}
      </EncabezadoDeLaVista>
      <ListaDePersonas personas={personas} rutaDelAdmin={adminRoute} mostrarClientas={false} />
    </PlantillaDelPanel>
  );
}
