import { SetStepNav } from "@payloadcms/ui";
import { notFound, redirect } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import type { Paso } from "../../altas/dominio/primerosPasos";
import { datosDePrimerosPasos } from "../datos/primerosPasos";
import type { DatosDePrimerosPasos } from "../datos/primerosPasos";
import { espacioDeLaPeticion } from "../espacio";
import { rutaDelPaso } from "../primerosPasos";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { exigirVista } from "./exigirVista";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

const TEXTOS = TEXTOS_DEL_PANEL.axs.primerosPasos;

/** Lo que dice un paso de cómo va: hecho, cuántas cosas le faltan, o (el último) por qué todavía no se puede. */
function estadoDelPaso(paso: Paso, pasos: readonly Paso[]): string {
  const textos = TEXTOS.pasos[paso.clave];
  if (paso.hecho) return textos.hecho;
  if (paso.pendientes > 0) return (paso.pendientes === 1 ? textos.uno : textos.otros).replace("{{cantidad}}", String(paso.pendientes));
  // Solo «publicar» llega acá sin cosas pendientes propias: depende de que los demás pasos que se piden estén hechos.
  const faltaAlgo = pasos.some((otro) => otro.clave !== "publicar" && !otro.opcional && !otro.hecho);
  return faltaAlgo ? TEXTOS.pasos.publicar.bloqueado : TEXTOS.pasos.publicar.listo;
}

function etiquetaDelPaso(paso: Paso): string {
  if (paso.hecho) return TEXTOS.estados.hecho;
  return paso.opcional ? TEXTOS.estados.opcional : TEXTOS.estados.pendiente;
}

function elPaso(paso: Paso, datos: DatosDePrimerosPasos, siguiente: Paso | undefined): React.ReactElement {
  const textos = TEXTOS.pasos[paso.clave];
  const ruta = rutaDelPaso(paso, datos.destinos);
  return (
    <li className={`axs-paso${paso.hecho ? " axs-paso--hecho" : ""}`} key={paso.clave}>
      <i aria-hidden="true" className={`ph ph-${paso.hecho ? "check-circle" : "circle-dashed"} axs-paso__icono`} />
      <div className="axs-paso__cuerpo">
        <h2 className="axs-paso__titulo">{textos.titulo}</h2>
        <p className="axs-paso__etiqueta">{etiquetaDelPaso(paso)}</p>
        <p className="axs-paso__explicacion">{textos.explicacion}</p>
        <p className="axs-paso__estado">{estadoDelPaso(paso, datos.pasos)}</p>
        {paso.hecho || paso.primero === null ? null : <p className="axs-paso__primero">{paso.primero}</p>}
      </div>
      {ruta === null ? null : (
        <a className={`axs-boton ${paso === siguiente ? "axs-boton--principal" : "axs-boton--secundario"} axs-paso__accion`} href={ruta}>
          {textos.accion}
          <i aria-hidden="true" className="ph ph-arrow-right" />
        </a>
      )}
    </li>
  );
}

/** El avance hasta la primera publicación, o el aviso de que ya se publicó. */
function avance({ hechos, total, publicado }: DatosDePrimerosPasos): React.ReactElement {
  if (publicado) return <p className="axs-pasos__avance">{TEXTOS.publicado}</p>;
  const completo = hechos === total;
  return (
    <div className="axs-pasos__resumen">
      <p className="axs-pasos__avance">{completo ? TEXTOS.avanceCompleto : TEXTOS.avance.replace("{{hechos}}", String(hechos)).replace("{{total}}", String(total))}</p>
      <progress aria-label={TEXTOS.avance.replace("{{hechos}}", String(hechos)).replace("{{total}}", String(total))} className="axs-pasos__barra" max={total} value={hechos} />
    </div>
  );
}

/**
 * «Primeros pasos» (`/admin/primeros-pasos`, diseño del alta con vista previa, sección 11): lo que falta para publicar el sitio del cliente del
 * espacio, paso por paso, con su explicación y el enlace a la parte del editor que lo resuelve. Es también el manual: no hay un PDF aparte.
 * Pide `sitio.editar` con `exigirVista`; sin él, no encontrada. En el espacio Axs no hay sitio propio: vuelve al inicio. Solo lee: ningún paso
 * cambia ni oculta una sección.
 */
export async function PrimerosPasos({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  await exigirVista(initPageResult, "sitio.editar");
  const { req } = initPageResult;

  const espacio = await espacioDeLaPeticion(req);
  if (espacio?.tipo !== "clienta") redirect(formatAdminURL({ adminRoute: req.payload.config.routes.admin }));

  // Con `sitio.editar` ya comprobado, un cliente sin sitio (o con uno que la persona no ve) es una pantalla que no existe para ella.
  const datos = await datosDePrimerosPasos(req, espacio.clienta);
  if (datos === null) notFound();

  // Un solo botón destacado: el del primer paso que se pide y falta. Los demás se ven, pero no compiten.
  const siguiente = datos.pasos.find((paso) => !paso.hecho && !paso.opcional);
  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: TEXTOS.titulo }]} />
      <EncabezadoDeLaVista titulo={TEXTOS.titulo} descripcion={TEXTOS.descripcion} />
      <p className="axs-pasos__introduccion">{TEXTOS.introduccion}</p>
      {avance(datos)}
      <ol aria-label={TEXTOS.etiquetaDeLaLista} className="axs-pasos">
        {datos.pasos.map((paso) => elPaso(paso, datos, siguiente))}
      </ol>
    </PlantillaDelPanel>
  );
}
