import type { InitPageResult } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import type { Usuario } from "../../payload-types";
import { puede } from "../../permisos/motor";
import type { Persona } from "../../permisos/tipos";
import { resumenDeCobros } from "../datos/cobros";
import type { ResumenDeCobros } from "../datos/cobros";
import { ultimosCambios } from "../datos/inicio";
import { clientasDeLaLista } from "../datos/personasYClientas";
import { cuandoFue } from "../frasesDelRegistro";
import { nombreVisible } from "../personas";
import { RUTA_DE_COBROS, RUTA_PARA_REVISAR } from "../rutas";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { ListaDeClientas } from "./ListaDeClientas";

const TEXTOS = TEXTOS_DEL_PANEL.axs.inicio;

/** Cuántos cambios de acceso muestra el inicio: el resto está en el registro. */
const CAMBIOS_QUE_SE_MUESTRAN = 3;

/**
 * La tarjeta de cobros del inicio de Axs (diseño de suscripciones y cobros, sección 12, D57): suscripciones al día, con el pago atrasado y
 * pausadas (por el estado calculado), revisiones abiertas y clientes sin suscripción. Cada número lleva a su parte de «Cobros».
 */
function tarjetaDeCobros(resumen: ResumenDeCobros, adminRoute: string): React.ReactElement {
  const cobros = formatAdminURL({ adminRoute, path: RUTA_DE_COBROS });
  const numeros = [
    { etiqueta: TEXTOS.activas, valor: resumen.activas, ruta: `${cobros}?estado=activa` },
    { etiqueta: TEXTOS.enGracia, valor: resumen.enGracia, ruta: `${cobros}?estado=enGracia` },
    { etiqueta: TEXTOS.pausadas, valor: resumen.pausadas, ruta: `${cobros}?estado=pausada` },
    { etiqueta: TEXTOS.revisiones, valor: resumen.revisionesAbiertas, ruta: formatAdminURL({ adminRoute, path: RUTA_PARA_REVISAR }) },
    { etiqueta: TEXTOS.sinSuscripcion, valor: resumen.sinSuscripcion, ruta: cobros },
  ];
  return (
    <section className="axs-seccion">
      <h2 className="axs-seccion__titulo">{TEXTOS.cobros}</h2>
      <ul aria-label={TEXTOS.cobrosEtiqueta} className="axs-cuentas">
        {numeros.map((numero) => (
          <li key={numero.etiqueta}>
            <a className="axs-cuenta" href={numero.ruta}>
              <span className="axs-cuenta__etiqueta">{numero.etiqueta}</span>
              <span className="axs-cuenta__cantidad">{numero.valor}</span>
            </a>
          </li>
        ))}
      </ul>
      <a className="axs-boton axs-boton--simple axs-seccion__enlace" href={cobros}>
        {TEXTOS.verCobros}
        <i className="ph ph-arrow-right" aria-hidden="true" />
      </a>
    </section>
  );
}

/**
 * El inicio de Axs: el saludo con «Nueva clienta» (con `clientas.crear`), la tarjeta de cobros (con `cobros.administrar`), las clientas
 * (con `clientas.ver`) y los últimos cambios de acceso con «Ver todo el registro» (con `registro.ver`). Cada
 * parte pide su permiso, y los datos se leen con el acceso de quien mira: quien no ve algo no lo tiene
 * en la pantalla ni la pantalla se cae.
 */
export async function InicioDeAxs({ initPageResult, persona }: { initPageResult: InitPageResult; persona: Persona }): Promise<React.ReactElement> {
  const { req } = initPageResult;
  const adminRoute = req.payload.config.routes.admin;
  const verClientas = puede(persona, "clientas.ver");
  const verRegistro = puede(persona, "registro.ver");
  const [clientas, cambios, cobros] = await Promise.all([
    verClientas ? clientasDeLaLista(req) : [],
    verRegistro ? ultimosCambios(req, CAMBIOS_QUE_SE_MUESTRAN) : [],
    resumenDeCobros(req),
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
      {cobros === null ? null : tarjetaDeCobros(cobros, adminRoute)}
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
