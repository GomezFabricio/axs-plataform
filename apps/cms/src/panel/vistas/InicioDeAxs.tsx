import type { InitPageResult } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import type { Usuario } from "../../payload-types";
import { puede } from "../../permisos/motor";
import type { Persona } from "../../permisos/tipos";
import { ultimosCambios } from "../datos/inicio";
import { clientasDeLaLista } from "../datos/personasYClientas";
import { cuandoFue } from "../frasesDelRegistro";
import { nombreVisible } from "../personas";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { ListaDeClientas } from "./ListaDeClientas";

const TEXTOS = TEXTOS_DEL_PANEL.axs.inicio;

/** Cuántos cambios de acceso muestra el inicio: el resto está en el registro. */
const CAMBIOS_QUE_SE_MUESTRAN = 3;

/**
 * El inicio de Axs: el saludo con «Nueva clienta» (con `clientas.crear`), las clientas (con
 * `clientas.ver`) y los últimos cambios de acceso con «Ver todo el registro» (con `registro.ver`). Cada
 * parte pide su permiso, y los datos se leen con el acceso de quien mira: quien no ve algo no lo tiene
 * en la pantalla ni la pantalla se cae.
 */
export async function InicioDeAxs({ initPageResult, persona }: { initPageResult: InitPageResult; persona: Persona }): Promise<React.ReactElement> {
  const { req } = initPageResult;
  const adminRoute = req.payload.config.routes.admin;
  const verClientas = puede(persona, "clientas.ver");
  const verRegistro = puede(persona, "registro.ver");
  const [clientas, cambios] = await Promise.all([
    verClientas ? clientasDeLaLista(req) : [],
    verRegistro ? ultimosCambios(req, CAMBIOS_QUE_SE_MUESTRAN) : [],
  ]);
  const ahora = new Date();

  return (
    <>
      <EncabezadoDeLaVista titulo={TEXTOS.saludo.replace("{{nombre}}", nombreVisible(req.user as Usuario))}>
        {puede(persona, "clientas.crear") ? (
          <a className="axs-boton axs-boton--principal" href={formatAdminURL({ adminRoute, path: "/collections/clientas/create" })}>
            <i className="ph ph-plus" aria-hidden="true" />
            {TEXTOS_DEL_PANEL.axs.clientas.nueva}
          </a>
        ) : null}
      </EncabezadoDeLaVista>
      {verClientas ? (
        <section className="axs-seccion">
          <h2 className="axs-seccion__titulo">{TEXTOS.clientas}</h2>
          <ListaDeClientas clientas={clientas} rutaDelAdmin={adminRoute} />
        </section>
      ) : null}
      {verRegistro ? (
        <section className="axs-seccion">
          <h2 className="axs-seccion__titulo">{TEXTOS.cambios}</h2>
          {cambios.length === 0 ? (
            <p className="axs-lista__vacio">{TEXTOS.sinCambios}</p>
          ) : (
            <ul className="axs-filas" aria-label={TEXTOS.cambios}>
              {cambios.map((cambio) => (
                <li key={cambio.id}>
                  <div className="axs-fila axs-fila--fija">
                    <i className={`ph ph-${cambio.icono} axs-fila__icono`} aria-hidden="true" />
                    <span className="axs-fila__texto">
                      <span className="axs-fila__titulo axs-fila__titulo--suave">{cambio.frase}</span>
                      <span className="axs-fila__detalle">
                        <time dateTime={cambio.creado}>{cuandoFue(new Date(cambio.creado), ahora)}</time>
                      </span>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <a className="axs-boton axs-boton--simple axs-seccion__enlace" href={formatAdminURL({ adminRoute, path: "/collections/cambios-de-acceso" })}>
            {TEXTOS.verRegistro}
            <i className="ph ph-arrow-right" aria-hidden="true" />
          </a>
        </section>
      ) : null}
    </>
  );
}
