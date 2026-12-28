import { SetStepNav } from "@payloadcms/ui";
import { notFound } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { ESTADOS_DE_SUSCRIPCION } from "../../cobros/dominio/estados";
import type { EstadoDeSuscripcion } from "../../cobros/dominio/estados";
import { textoDeFecha, textoDePesos } from "../../cobros/servicios/avisar";
import { filtroDeLaDireccion, listaDeSuscripciones } from "../datos/cobros";
import type { ClienteDeLaLista, FilaDeSuscripcion, TransferenciaQueEspera } from "../datos/cobros";
import { espacioDeLaPeticion } from "../espacio";
import { RUTA_DE_COBROS, rutaDeLaFicha } from "../rutas";
import { TEXTOS_DEL_PANEL } from "../textos";
import { CrearSuscripcion, PasarACortesia, ResolverTransferencia } from "./AccionesDeCobros";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { exigirVista } from "./exigirVista";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

const TEXTOS = TEXTOS_DEL_PANEL.axs.cobros;
const TEXTOS_DE_LA_SUSCRIPCION = TEXTOS_DEL_PANEL.axs.suscripcion;

/** Los estados que piden atención: se marcan en el color de alerta, con su ícono (no solo con el color). */
const ESTADOS_CON_ALERTA = new Set<EstadoDeSuscripcion>(["enGracia", "pausada", "vencida"]);

export function iconoDelEstado(estado: EstadoDeSuscripcion): { icono: string; variante: string } {
  if (ESTADOS_CON_ALERTA.has(estado)) return { icono: "ph-warning-circle", variante: " axs-estado--alerta" };
  if (estado === "activa") return { icono: "ph-check-circle", variante: "" };
  return { icono: "ph-hourglass-medium", variante: " axs-estado--pausa" };
}

export function Estado({ estado }: { estado: EstadoDeSuscripcion }): React.ReactElement {
  const { icono, variante } = iconoDelEstado(estado);
  return (
    <span className={`axs-estado${variante}`}>
      <i aria-hidden="true" className={`ph ${icono}`} />
      {TEXTOS_DE_LA_SUSCRIPCION.estados[estado]}
    </span>
  );
}

function diasEsperando(dias: number): string {
  if (dias === 0) return TEXTOS.hoy;
  if (dias === 1) return TEXTOS.unDia;
  return TEXTOS.dias.replace("{{dias}}", String(dias));
}

function filtros(rutaDeCobros: string, cuentas: Record<EstadoDeSuscripcion, number>, total: number, actual: EstadoDeSuscripcion | null): React.ReactElement {
  const opcion = (clave: string, etiqueta: string, cantidad: number, ruta: string, esActual: boolean): React.ReactElement => (
    <li key={clave}>
      <a
        aria-current={esActual ? "page" : undefined}
        aria-label={TEXTOS.filtroEtiqueta.replace("{{estado}}", etiqueta).replace("{{cantidad}}", String(cantidad))}
        className="axs-filtro"
        href={ruta}
      >
        <span className="axs-filtro__etiqueta">{etiqueta}</span>
        <span className="axs-filtro__cantidad">{cantidad}</span>
      </a>
    </li>
  );
  return (
    <nav aria-label={TEXTOS.resumenEtiqueta}>
      <ul className="axs-filtros">
        {opcion("todas", TEXTOS.todas, total, rutaDeCobros, actual === null)}
        {ESTADOS_DE_SUSCRIPCION.map((estado) => opcion(estado, TEXTOS_DE_LA_SUSCRIPCION.estados[estado], cuentas[estado], `${rutaDeCobros}?estado=${estado}`, actual === estado))}
      </ul>
    </nav>
  );
}

function renglonDeTransferencia(transferencia: TransferenciaQueEspera, puedeConfirmar: boolean): React.ReactElement {
  return (
    <li className="axs-cobro" key={transferencia.cobroId}>
      <div className="axs-cobro__texto">
        <span className="axs-cobro__titulo">{transferencia.clienta.nombre}</span>
        <span className="axs-cobro__detalle">{transferencia.concepto}</span>
        <span className="axs-cobro__detalle">{TEXTOS.informo.replace("{{datos}}", transferencia.datos)}</span>
      </div>
      <span className="axs-cobro__monto">{textoDePesos(transferencia.monto)}</span>
      <span className="axs-cobro__estado">{diasEsperando(transferencia.dias)}</span>
      {puedeConfirmar ? (
        <div className="axs-cobro__accion">
          <ResolverTransferencia cobroId={transferencia.cobroId} />
        </div>
      ) : null}
    </li>
  );
}

function renglonSinSuscripcion(clienta: ClienteDeLaLista): React.ReactElement {
  return (
    <li className="axs-cobro" key={clienta.id}>
      <div className="axs-cobro__texto">
        <span className="axs-cobro__titulo">{clienta.nombre}</span>
      </div>
      <div className="axs-cobro__accion axs-acciones-de-cobros">
        <CrearSuscripcion clientaId={clienta.id} />
        <PasarACortesia clientaId={clienta.id} nueva />
      </div>
    </li>
  );
}

function filaDeSuscripcion(fila: FilaDeSuscripcion, rutaDelAdmin: string): React.ReactElement {
  const detalle = [TEXTOS_DE_LA_SUSCRIPCION.planes[fila.plan], TEXTOS_DE_LA_SUSCRIPCION.periodicidades[fila.periodicidad], TEXTOS_DE_LA_SUSCRIPCION.medios[fila.medio]].join(" · ");
  const pagado = fila.medio === "cortesia" ? TEXTOS.noCorresponde : fila.pagadoHasta === null ? TEXTOS.sinPagar : textoDeFecha(new Date(fila.pagadoHasta));
  return (
    <li key={fila.id}>
      <a
        aria-label={TEXTOS.verFicha.replace("{{cliente}}", fila.clienta.nombre)}
        className="axs-suscripcion-de-axs"
        href={formatAdminURL({ adminRoute: rutaDelAdmin, path: rutaDeLaFicha(fila.id) as `/${string}` })}
      >
        <span className="axs-suscripcion-de-axs__cliente">
          <span className="axs-suscripcion-de-axs__nombre">{fila.clienta.nombre}</span>
          <span className="axs-suscripcion-de-axs__detalle">{detalle}</span>
          {fila.aumentoSinAvisar || fila.cambioPedido ? (
            <span className="axs-suscripcion-de-axs__marcas">
              {fila.aumentoSinAvisar ? (
                <span className="axs-marca axs-marca--alerta">
                  <i aria-hidden="true" className="ph ph-tag" />
                  {TEXTOS.aumentoSinAvisar}
                </span>
              ) : null}
              {fila.cambioPedido ? (
                <span className="axs-marca">
                  <i aria-hidden="true" className="ph ph-arrows-left-right" />
                  {TEXTOS.cambioPedido}
                </span>
              ) : null}
            </span>
          ) : null}
        </span>
        <span className="axs-suscripcion-de-axs__dato">
          <span className="axs-suscripcion-de-axs__etiqueta">{TEXTOS.estado}</span>
          <Estado estado={fila.estado} />
        </span>
        <span className="axs-suscripcion-de-axs__dato">
          <span className="axs-suscripcion-de-axs__etiqueta">{TEXTOS.pagadoHasta}</span>
          <span>{pagado}</span>
        </span>
        <span className="axs-suscripcion-de-axs__dato axs-suscripcion-de-axs__monto">
          <span className="axs-suscripcion-de-axs__etiqueta">{TEXTOS.monto}</span>
          <span>{textoDePesos(fila.monto)}</span>
        </span>
        <i aria-hidden="true" className="ph ph-caret-right axs-fila__flecha" />
      </a>
    </li>
  );
}

/**
 * «Cobros» (`/admin/cobros`, diseño de suscripciones y cobros, sección 12): arriba, cuántas suscripciones hay en cada estado (que filtran la
 * lista), lo cobrado en el mes, las transferencias que esperan la confirmación con sus días (D39) y los clientes sin suscripción (D57); abajo,
 * las suscripciones con su cliente, plan, estado (el calculado), pagado hasta y monto, cada una con su ficha. Pide `cobros.administrar` con
 * `exigirVista` y es del espacio Axs: en el de un cliente responde «no encontrada».
 */
export async function Cobros({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  await exigirVista(initPageResult, "cobros.administrar");
  const { req } = initPageResult;
  if ((await espacioDeLaPeticion(req))?.tipo !== "axs") notFound();
  const rutaDelAdmin = req.payload.config.routes.admin;
  const rutaDeCobros = formatAdminURL({ adminRoute: rutaDelAdmin, path: RUTA_DE_COBROS });

  const filtro = filtroDeLaDireccion(searchParams?.["estado"]);
  const lista = await listaDeSuscripciones(req, filtro);

  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: TEXTOS.titulo }]} />
      <EncabezadoDeLaVista titulo={TEXTOS.titulo} descripcion={TEXTOS.descripcion} />
      <section aria-label={TEXTOS.resumenEtiqueta} className="axs-contrato axs-cobros-de-axs__resumen">
        <dl className="axs-contrato__datos">
          <div className="axs-contrato__dato">
            <dt>{TEXTOS.cobradoEnElMes}</dt>
            <dd>{textoDePesos(lista.cobradoEnElMes)}</dd>
          </div>
          <div className="axs-contrato__dato">
            <dt>{TEXTOS.transferencias}</dt>
            <dd>{lista.transferencias.length}</dd>
          </div>
          <div className="axs-contrato__dato">
            <dt>{TEXTOS.sinSuscripcion}</dt>
            <dd>{lista.sinSuscripcion.length}</dd>
          </div>
        </dl>
      </section>
      {lista.transferencias.length === 0 ? null : (
        <section aria-labelledby="axs-transferencias" className="axs-seccion">
          <h2 className="axs-seccion__titulo" id="axs-transferencias">
            {TEXTOS.transferencias}
          </h2>
          <p className="axs-suscripcion__nota">{TEXTOS.transferenciasDetalle}</p>
          <ul aria-label={TEXTOS.transferenciasEtiqueta} className="axs-cobros">
            {lista.transferencias.map((transferencia) => renglonDeTransferencia(transferencia, lista.puedeConfirmar))}
          </ul>
        </section>
      )}
      {lista.sinSuscripcion.length === 0 ? null : (
        <section aria-labelledby="axs-sin-suscripcion" className="axs-seccion">
          <h2 className="axs-seccion__titulo" id="axs-sin-suscripcion">
            {TEXTOS.sinSuscripcion}
          </h2>
          <p className="axs-suscripcion__nota">{TEXTOS.sinSuscripcionDetalle}</p>
          <ul aria-label={TEXTOS.sinSuscripcion} className="axs-cobros">
            {lista.sinSuscripcion.map(renglonSinSuscripcion)}
          </ul>
        </section>
      )}
      <section aria-labelledby="axs-suscripciones" className="axs-seccion">
        <h2 className="axs-seccion__titulo" id="axs-suscripciones">
          {TEXTOS.suscripciones}
        </h2>
        {filtros(rutaDeCobros, lista.cuentas, lista.total, filtro.estado ?? null)}
        {lista.filas.length === 0 ? (
          <p className="axs-lista__vacio">{lista.total === 0 ? TEXTOS.vacio : TEXTOS.vacioDelFiltro}</p>
        ) : (
          <ul aria-label={TEXTOS.listaEtiqueta} className="axs-suscripciones-de-axs">
            {lista.filas.map((fila) => filaDeSuscripcion(fila, rutaDelAdmin))}
          </ul>
        )}
      </section>
    </PlantillaDelPanel>
  );
}
