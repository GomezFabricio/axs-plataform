import { SetStepNav } from "@payloadcms/ui";
import { notFound } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { textoDeFecha } from "../../cobros/servicios/avisar";
import { AccionDeAxs } from "../componentes/AccionDeAxs";
import { fichaDelAlta } from "../datos/altas";
import type { FichaDelAlta as Ficha, RenglonDelHistorialDelAlta } from "../datos/altas";
import { espacioDeLaPeticion } from "../espacio";
import { RUTA_DE_ALTAS, rutaDeLaFicha } from "../rutas";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { exigirVista } from "./exigirVista";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

const TEXTOS = TEXTOS_DEL_PANEL.axs.altas;

/** La ruta de cada acción de la ficha: `POST /api/altas/panel/<id>/<acción>`. */
export function rutaDeLaAccion(altaId: number, accion: string): string {
  return `/api/altas/panel/${altaId}/${accion}`;
}

function esElemento(elemento: React.ReactElement | null): elemento is React.ReactElement {
  return elemento !== null;
}

function dia(iso: string): string {
  return textoDeFecha(new Date(iso));
}

function dato(etiqueta: string, valor: string | null, vacio: string = TEXTOS.sinDato): React.ReactElement {
  return (
    <div className="axs-contrato__dato" key={etiqueta}>
      <dt>{etiqueta}</dt>
      <dd>{valor === null || valor.trim() === "" ? vacio : valor}</dd>
    </div>
  );
}

function nota(icono: string, texto: string, alerta = false): React.ReactElement {
  return (
    <p className={`axs-ficha__nota${alerta ? " axs-ficha__nota--alerta" : ""}`} key={texto}>
      <i aria-hidden="true" className={`ph ph-${icono}`} />
      {texto}
    </p>
  );
}

/** El id del alta en la dirección (`/altas/<id>`): un número entero positivo, o nada. */
function idDeLaDireccion(segmentos: readonly string[] | undefined): number | null {
  const texto = segmentos?.[1] ?? "";
  return /^[1-9]\d{0,9}$/.test(texto) ? Number(texto) : null;
}

function datos(ficha: Ficha): React.ReactElement {
  const venceEl = ficha.venceEl === null ? TEXTOS.noVence : dia(ficha.venceEl);
  const notas = [
    ficha.seEstaVenciendo ? nota("hourglass-medium", TEXTOS.seEstaVenciendo, true) : null,
    ficha.saltadaPorque === null ? null : nota("warning-circle", TEXTOS.saltada[ficha.saltadaPorque], true),
    ficha.atencion === null ? null : nota("warning-circle", TEXTOS.atencion[ficha.atencion], true),
    ficha.reabiertaEn === null ? null : nota("arrow-counter-clockwise", TEXTOS.reabierta.replace("{{fecha}}", dia(ficha.reabiertaEn))),
  ].filter(esElemento);
  return (
    <section aria-label={TEXTOS.datos} className="axs-contrato">
      <dl className="axs-contrato__datos">
        {dato(TEXTOS.estado, TEXTOS.estados[ficha.estado])}
        {dato(TEXTOS.origen, TEXTOS.origenes[ficha.origen])}
        {dato(TEXTOS.plan, TEXTOS.planes[ficha.plan])}
        {dato(TEXTOS.rubro, ficha.rubro === null ? null : TEXTOS.rubros[ficha.rubro])}
        {ficha.rubroLibre === null ? null : dato(TEXTOS.rubroLibre, ficha.rubroLibre)}
        {dato(TEXTOS.nombre, ficha.nombre)}
        {dato(TEXTOS.marca, ficha.marca)}
        {dato(TEXTOS.correo, ficha.correo)}
        {dato(TEXTOS.whatsapp, ficha.whatsapp)}
        {ficha.mensaje === null ? null : dato(TEXTOS.mensaje, ficha.mensaje)}
        {dato(TEXTOS.creada, dia(ficha.createdAt))}
        {ficha.estado === "vistaPrevia" || ficha.estado === "pagando" ? dato(TEXTOS.vence, venceEl) : null}
        {ficha.creadaPor === null ? null : dato(TEXTOS.creadaPor, ficha.creadaPor)}
        {ficha.plan === "generico" && ficha.intentosDePago > 0 ? dato(TEXTOS.intentosDePago, String(ficha.intentosDePago)) : null}
        {ficha.condiciones === null ? null : dato(TEXTOS.condiciones, TEXTOS.condicionesDe.replace("{{fecha}}", dia(ficha.condiciones.aceptadasEn)).replace("{{version}}", ficha.condiciones.version ?? "?"))}
        {ficha.accesos === null ? null : dato(TEXTOS.envio, ficha.accesos.envio === null ? null : TEXTOS.envios[ficha.accesos.envio])}
        {ficha.accesos === null || ficha.accesos.entregadosEn === null ? null : dato(TEXTOS.entregadosEn, dia(ficha.accesos.entregadosEn))}
        {ficha.accesos === null ? null : dato(TEXTOS.intentos, String(ficha.accesos.intentos))}
        {dato(TEXTOS.referencia, ficha.referencia)}
      </dl>
      {notas.length === 0 ? null : <div className="axs-ficha__notas">{notas}</div>}
    </section>
  );
}

function enlaces(ficha: Ficha, rutaDelAdmin: string): React.ReactElement | null {
  const hay = [
    ficha.clienta === null ? null : { etiqueta: TEXTOS.enlaceDelCliente, icono: "storefront", ruta: `/collections/clientas/${ficha.clienta.id}` },
    ficha.sitio === null ? null : { etiqueta: TEXTOS.enlaceDelSitio, icono: "browser", ruta: `/collections/sitios/${ficha.sitio.id}` },
    ficha.suscripcion === null ? null : { etiqueta: TEXTOS.enlaceDeLaSuscripcion, icono: "receipt", ruta: rutaDeLaFicha(ficha.suscripcion.id) },
  ].filter((enlace): enlace is { etiqueta: string; icono: string; ruta: string } => enlace !== null);
  if (hay.length === 0) return null;
  return (
    <section aria-labelledby="axs-enlaces-del-alta" className="axs-seccion">
      <h2 className="axs-seccion__titulo" id="axs-enlaces-del-alta">
        {TEXTOS.enlaces}
      </h2>
      <div className="axs-acciones-de-cobros">
        {hay.map((enlace) => (
          <a className="axs-boton axs-boton--secundario" href={formatAdminURL({ adminRoute: rutaDelAdmin, path: enlace.ruta as `/${string}` })} key={enlace.ruta}>
            <i aria-hidden="true" className={`ph ph-${enlace.icono}`} />
            {enlace.etiqueta}
          </a>
        ))}
      </div>
    </section>
  );
}

/** Las acciones que el estado del alta y el permiso de quien mira dejan; cada una es una ruta con su servicio, que vuelve a juzgar todo. */
function acciones(ficha: Ficha): React.ReactElement {
  const { acciones: posibles } = ficha;
  const ruta = (accion: string): string => rutaDeLaAccion(ficha.id, accion);
  const elegidas = [
    posibles.mandarEnlace ? (
      <AccionDeAxs
        cuerpo={{}}
        enviando={TEXTOS.mandarEnlace.enviando}
        error={TEXTOS.mandarEnlace.error}
        etiqueta={TEXTOS.mandarEnlace.abrir}
        icono="envelope-simple"
        key="mandar-enlace"
        pregunta={TEXTOS.mandarEnlace.pregunta}
        ruta={ruta("mandar-enlace")}
        variante="secundario"
      />
    ) : null,
    posibles.enlaceNuevo ? (
      <AccionDeAxs
        cuerpo={{}}
        enviando={TEXTOS.enlaceNuevo.enviando}
        error={TEXTOS.enlaceNuevo.error}
        etiqueta={TEXTOS.enlaceNuevo.abrir}
        icono="link"
        key="enlace-nuevo"
        pregunta={TEXTOS.enlaceNuevo.pregunta}
        ruta={ruta("enlace-nuevo")}
        variante="secundario"
      />
    ) : null,
    posibles.extender ? (
      <AccionDeAxs
        cuerpo={{}}
        enviando={TEXTOS.extender.enviando}
        error={TEXTOS.extender.error}
        etiqueta={TEXTOS.extender.abrir}
        icono="calendar-plus"
        key="extender"
        pregunta={TEXTOS.extender.pregunta}
        ruta={ruta("extender")}
        variante="secundario"
      />
    ) : null,
    posibles.cambiarCorreo ? (
      <AccionDeAxs
        ayuda={TEXTOS.cambiarCorreo.ayuda}
        campos={[{ nombre: "correo", etiqueta: TEXTOS.cambiarCorreo.correo, tipo: "correo", requerido: true, largoMaximo: 254 }]}
        cuerpo={{}}
        enviando={TEXTOS.cambiarCorreo.enviando}
        enviar={TEXTOS.cambiarCorreo.enviar}
        error={TEXTOS.cambiarCorreo.error}
        etiqueta={TEXTOS.cambiarCorreo.abrir}
        icono="pencil-simple"
        key="cambiar-correo"
        ruta={ruta("cambiar-correo")}
        variante="secundario"
      />
    ) : null,
    posibles.reenviarAccesos ? (
      <AccionDeAxs
        cuerpo={{}}
        enviando={TEXTOS.reenviarAccesos.enviando}
        error={TEXTOS.reenviarAccesos.error}
        etiqueta={TEXTOS.reenviarAccesos.abrir}
        icono="paper-plane-tilt"
        key="reenviar-accesos"
        pregunta={TEXTOS.reenviarAccesos.pregunta}
        ruta={ruta("reenviar-accesos")}
        variante="secundario"
      />
    ) : null,
    posibles.marcarContactada ? (
      <AccionDeAxs
        cuerpo={{}}
        enviando={TEXTOS.marcarConsulta.enviando}
        error={TEXTOS.marcarConsulta.error}
        etiqueta={TEXTOS.marcarConsulta.abrir}
        icono="check"
        key="marcar-consulta"
        ruta={ruta("marcar-consulta")}
        variante="secundario"
      />
    ) : null,
    posibles.descartar ? (
      <AccionDeAxs
        cuerpo={{}}
        enviando={TEXTOS.descartar.enviando}
        error={TEXTOS.descartar.error}
        etiqueta={TEXTOS.descartar.abrir}
        icono="trash"
        key="descartar"
        pregunta={ficha.plan === "aMedida" || ficha.estado === "consulta" || ficha.estado === "contactada" ? TEXTOS.descartar.preguntaDeUnaConsulta : TEXTOS.descartar.pregunta}
        ruta={ruta("descartar")}
        variante="simple"
      />
    ) : null,
  ].filter(esElemento);
  return (
    <section aria-labelledby="axs-acciones-del-alta" className="axs-seccion">
      <h2 className="axs-seccion__titulo" id="axs-acciones-del-alta">
        {TEXTOS.acciones}
      </h2>
      {elegidas.length === 0 ? <p className="axs-lista__vacio">{TEXTOS.sinAcciones}</p> : <div className="axs-acciones-de-cobros">{elegidas}</div>}
    </section>
  );
}

function renglonDelHistorial(entrada: RenglonDelHistorialDelAlta, indice: number): React.ReactElement {
  const cambio = entrada.de === null || entrada.de === entrada.a ? TEXTOS.estados[entrada.a] : `${TEXTOS.estados[entrada.de]} → ${TEXTOS.estados[entrada.a]}`;
  return (
    <li className="axs-cobro" key={`${entrada.en}-${indice}`}>
      <div className="axs-cobro__texto">
        <span className="axs-cobro__titulo">{entrada.porque ?? cambio}</span>
        <span className="axs-cobro__detalle">{[dia(entrada.en), cambio, entrada.quien === null ? null : TEXTOS.quien.replace("{{quien}}", entrada.quien)].filter(Boolean).join(" · ")}</span>
      </div>
    </li>
  );
}

/**
 * La ficha de un alta (`/admin/altas/<id>`, diseño del alta con vista previa, sección 12): sus datos con el estado, lo que pide atención, los
 * enlaces al cliente, al sitio y a la suscripción, las acciones que el estado y el permiso de quien mira dejan (cada una, una ruta con su
 * servicio) y el historial. Pide `altas.ver` con `exigirVista` y es del espacio Axs: en el de un cliente responde «no encontrada».
 */
export async function FichaDelAlta({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  await exigirVista(initPageResult, "altas.ver");
  const { req } = initPageResult;
  if ((await espacioDeLaPeticion(req))?.tipo !== "axs") notFound();
  const id = idDeLaDireccion((params as { segments?: string[] } | undefined)?.segments);
  const ficha = id === null ? null : await fichaDelAlta(req, id);
  if (ficha === null) notFound();
  const rutaDelAdmin = req.payload.config.routes.admin;
  const rutaDeAltas = formatAdminURL({ adminRoute: rutaDelAdmin, path: RUTA_DE_ALTAS });
  const titulo = ficha.marca?.trim() || ficha.nombre?.trim() || TEXTOS.sinNombre;

  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: TEXTOS.volver, url: rutaDeAltas }, { label: titulo }]} />
      <EncabezadoDeLaVista titulo={titulo} />
      {datos(ficha)}
      {enlaces(ficha, rutaDelAdmin)}
      {acciones(ficha)}
      <section aria-labelledby="axs-historial-del-alta" className="axs-seccion">
        <h2 className="axs-seccion__titulo" id="axs-historial-del-alta">
          {TEXTOS.historial}
        </h2>
        {ficha.historial.length === 0 ? (
          <p className="axs-lista__vacio">{TEXTOS.sinHistorial}</p>
        ) : (
          <ul aria-label={TEXTOS.historialEtiqueta} className="axs-cobros">
            {ficha.historial.map(renglonDelHistorial)}
          </ul>
        )}
      </section>
    </PlantillaDelPanel>
  );
}
