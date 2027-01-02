import { notFound } from "next/navigation";
import type { InitPageResult } from "payload";
import React from "react";
import { puede } from "../../permisos/motor";
import type { Persona } from "../../permisos/tipos";
import { direccionDelSitioParaElPanel } from "../../secciones/contrato/armarContenido";
import { resumenDeLaClienta } from "../datos/inicio";
import { cuandoFue } from "../frasesDelRegistro";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";

const TEXTOS = TEXTOS_DEL_PANEL.axs.resumen;
const TEXTOS_DE_LOS_PASOS = TEXTOS_DEL_PANEL.axs.primerosPasos;

/**
 * El resumen de la clienta del espacio: su nombre (con el aviso de dónde está, para alguien de Axs), la
 * tarjeta de su sitio (estado, última edición y sus botones) y «¿Qué querés hacer?» con los atajos que el
 * permiso de quien mira permite (`resumenDeLaClienta`): cada uno abre su parte del editor del sitio, o la biblioteca
 * para subir. Un atajo que lleva a una pantalla que la persona no puede usar no se ofrece.
 */
export async function ResumenDeLaClienta({ initPageResult, persona }: { initPageResult: InitPageResult; persona: Persona }): Promise<React.ReactElement> {
  const { req } = initPageResult;
  const resumen = await resumenDeLaClienta(req);
  // Dejó de ser un espacio entre que se eligió y se leyó (la clienta se borró): el próximo pedido cae en otro.
  if (!resumen) notFound();

  const { clienta, sitio, atajos, primerosPasos } = resumen;
  const propia = persona.tipo === "clienta";
  const direccion = direccionDelSitioParaElPanel(clienta, sitio?.molde ?? null);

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
      {primerosPasos ? (
        <section aria-labelledby="axs-primeros-pasos" className="axs-pasos-tarjeta">
          <div className="axs-pasos-tarjeta__texto">
            <h2 className="axs-seccion__titulo" id="axs-primeros-pasos">
              {TEXTOS_DE_LOS_PASOS.tarjeta.titulo}
            </h2>
            <p className="axs-pasos-tarjeta__detalle">{TEXTOS_DE_LOS_PASOS.tarjeta.detalle}</p>
            <p className="axs-pasos-tarjeta__avance">
              {TEXTOS_DE_LOS_PASOS.avance.replace("{{hechos}}", String(primerosPasos.hechos)).replace("{{total}}", String(primerosPasos.total))}
            </p>
            <progress
              aria-label={TEXTOS_DE_LOS_PASOS.avance.replace("{{hechos}}", String(primerosPasos.hechos)).replace("{{total}}", String(primerosPasos.total))}
              className="axs-pasos__barra"
              max={primerosPasos.total}
              value={primerosPasos.hechos}
            />
          </div>
          <a className="axs-boton axs-boton--secundario" href={primerosPasos.ruta}>
            {TEXTOS_DE_LOS_PASOS.tarjeta.enlace}
            <i aria-hidden="true" className="ph ph-arrow-right" />
          </a>
        </section>
      ) : null}
      {atajos.length > 0 ? (
        <section aria-labelledby="axs-que-hacer" className="axs-seccion">
          <h2 className="axs-seccion__titulo" id="axs-que-hacer">
            {TEXTOS.queHacer}
          </h2>
          <ul className="axs-filas">
            {atajos.map((atajo) => (
              <li key={atajo.etiqueta}>
                <a className="axs-fila" href={atajo.ruta}>
                  <i className={`ph ph-${atajo.icono} axs-fila__icono`} aria-hidden="true" />
                  <span className="axs-fila__texto">
                    <span className="axs-fila__titulo">{atajo.etiqueta}</span>
                    <span className="axs-fila__detalle">{atajo.descripcion}</span>
                  </span>
                  <i className="ph ph-caret-right axs-fila__flecha" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
