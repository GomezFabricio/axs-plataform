import { notFound } from "next/navigation";
import type { InitPageResult } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { puede } from "../../permisos/motor";
import type { Persona } from "../../permisos/tipos";
import { direccionPublicaDelSitio } from "../../secciones/contrato/armarContenido";
import { resumenDeLaClienta } from "../datos/inicio";
import { cuandoFue } from "../frasesDelRegistro";
import { RUTA_DE_FOTOS_Y_VIDEOS } from "../rutas";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";

const TEXTOS = TEXTOS_DEL_PANEL.axs.resumen;

/**
 * El resumen de la clienta del espacio: su nombre (con el aviso de dónde está, para alguien de Axs), la
 * tarjeta de su sitio (estado, última edición y sus botones) y «¿Qué querés hacer?» con los atajos que el
 * permiso de quien mira permite. Un atajo que lleva a una pantalla que la persona no puede usar no se
 * ofrece. Los atajos por sección del sitio llegan con el editor en pestañas.
 */
export async function ResumenDeLaClienta({ initPageResult, persona }: { initPageResult: InitPageResult; persona: Persona }): Promise<React.ReactElement> {
  const { req } = initPageResult;
  const adminRoute = req.payload.config.routes.admin;
  const resumen = await resumenDeLaClienta(req);
  // Dejó de ser un espacio entre que se eligió y se leyó (la clienta se borró): el próximo pedido cae en otro.
  if (!resumen) notFound();

  const { clienta, sitio } = resumen;
  const propia = persona.tipo === "clienta";
  const direccion = direccionPublicaDelSitio(clienta.dominio);
  const puedeSubirFotos = puede(persona, "fotos.subir");

  return (
    <>
      {propia ? (
        <EncabezadoDeLaVista titulo={TEXTOS.saludo.replace("{{clienta}}", clienta.nombre)} />
      ) : (
        <EncabezadoDeLaVista titulo={clienta.nombre} descripcion={TEXTOS.avisoDeAxs} />
      )}
      {sitio ? (
        <section className={`axs-sitio${sitio.foto ? "" : " axs-sitio--sin-foto"}`} aria-label={clienta.nombre}>
          {sitio.foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="axs-sitio__foto" src={sitio.foto.url} alt={sitio.foto.texto} decoding="async" />
          ) : null}
          <div className="axs-sitio__cuerpo">
            <p className={`axs-estado${clienta.activa ? "" : " axs-estado--pausa"}`}>
              <i className={`ph ${clienta.activa ? "ph-check-circle" : "ph-pause-circle"}`} aria-hidden="true" />
              {clienta.activa ? (propia ? TEXTOS.funcionando : TEXTOS.funcionandoDeAxs) : propia ? TEXTOS.enPausa : TEXTOS.enPausaDeAxs}
            </p>
            {sitio.actualizado ? (
              <p className="axs-sitio__edicion">{TEXTOS.ultimaEdicion.replace("{{cuando}}", cuandoFue(new Date(sitio.actualizado), new Date()))}</p>
            ) : null}
            <div className="axs-sitio__acciones">
              {puede(persona, "sitio.editar") ? (
                <a className="axs-boton axs-boton--principal" href={sitio.ruta}>
                  <i className="ph ph-pencil-simple" aria-hidden="true" />
                  {propia ? TEXTOS.editar : TEXTOS.editarDeAxs}
                </a>
              ) : null}
              {direccion ? (
                <a className="axs-boton axs-boton--secundario" href={direccion} target="_blank" rel="noopener noreferrer">
                  {TEXTOS.verSitio}
                  <i className="ph ph-arrow-square-out" aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}
      {puedeSubirFotos ? (
        <section className="axs-seccion">
          <h2 className="axs-seccion__titulo">{TEXTOS.queHacer}</h2>
          <ul className="axs-filas">
            <li>
              <a className="axs-fila" href={formatAdminURL({ adminRoute, path: RUTA_DE_FOTOS_Y_VIDEOS })}>
                <i className="ph ph-upload-simple axs-fila__icono" aria-hidden="true" />
                <span className="axs-fila__texto">
                  <span className="axs-fila__titulo">{TEXTOS.subirFotos}</span>
                  <span className="axs-fila__detalle">{propia ? TEXTOS.subirFotosDetalle : TEXTOS.subirFotosDetalleDeAxs}</span>
                </span>
                <i className="ph ph-caret-right axs-fila__flecha" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </section>
      ) : null}
    </>
  );
}
