import { SetStepNav } from "@payloadcms/ui";
import { notFound } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { textoDeFecha, textoDePesos } from "../../cobros/servicios/avisar";
import { fichaDeSuscripcion } from "../datos/cobros";
import type { CobroDeLaFicha, DebitoDeLaFicha, FichaDeSuscripcion as Ficha, RenglonDelHistorial } from "../datos/cobros";
import { espacioDeLaPeticion } from "../espacio";
import { RUTA_DE_COBROS } from "../rutas";
import { TEXTOS_DEL_PANEL } from "../textos";
import {
  AnotarFactura,
  BorrarElContenido,
  CambiarDePlan,
  CancelarCambioDePlan,
  CobrarDisenoOExtra,
  CrearSuscripcion,
  MarcarElDisenoEmpezado,
  PasarACortesia,
  RenglonDeRevision,
  ResolverTransferencia,
} from "./AccionesDeCobros";
import { Estado } from "./Cobros";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { exigirVista } from "./exigirVista";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

const TEXTOS = TEXTOS_DEL_PANEL.axs.cobros;
const TEXTOS_DE_LA_SUSCRIPCION = TEXTOS_DEL_PANEL.axs.suscripcion;

function esElemento(elemento: React.ReactElement | null): elemento is React.ReactElement {
  return elemento !== null;
}

function esTexto(linea: string | null): linea is string {
  return linea !== null;
}

function dia(iso: string): string {
  return textoDeFecha(new Date(iso));
}

function dato(etiqueta: string, valor: string): React.ReactElement {
  return (
    <div className="axs-contrato__dato" key={etiqueta}>
      <dt>{etiqueta}</dt>
      <dd>{valor}</dd>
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

/** El id de la suscripción en la dirección (`/cobros/<id>`): un número entero positivo, o nada. */
function idDeLaDireccion(segmentos: readonly string[] | undefined): number | null {
  const texto = segmentos?.[1] ?? "";
  return /^[1-9]\d{0,9}$/.test(texto) ? Number(texto) : null;
}

function contratado(ficha: Ficha): React.ReactElement {
  const pagado = ficha.medio === "cortesia" ? TEXTOS.noCorresponde : ficha.pagadoHasta === null ? TEXTOS.sinPagar : dia(ficha.pagadoHasta);
  const notas = [
    ficha.bajaPedidaEn === null ? null : nota("calendar-x", TEXTOS.bajaPedida.replace("{{fecha}}", dia(ficha.bajaPedidaEn))),
    ficha.terminadaEn === null ? null : nota("calendar-x", TEXTOS.terminada.replace("{{fecha}}", dia(ficha.terminadaEn))),
    ficha.seBorraDesde === null ? null : nota("trash", TEXTOS.seBorraDesde.replace("{{fecha}}", dia(ficha.seBorraDesde))),
    ficha.plan !== "aMedida" || ficha.medio === "cortesia"
      ? null
      : ficha.disenoEmpezadoEn === null
        ? nota("paint-brush", TEXTOS.disenoSinEmpezar)
        : nota("paint-brush", TEXTOS.disenoEmpezado.replace("{{fecha}}", dia(ficha.disenoEmpezadoEn))),
    ficha.cambioPendiente === null
      ? null
      : nota(
          "arrows-left-right",
          [
            TEXTOS.cambioPendiente
              .replace("{{plan}}", TEXTOS_DE_LA_SUSCRIPCION.planes[ficha.cambioPendiente.plan ?? ficha.plan])
              .replace("{{periodicidad}}", TEXTOS_DE_LA_SUSCRIPCION.periodicidades[ficha.cambioPendiente.periodicidad ?? ficha.periodicidad]),
            ficha.cambioPendiente.pedidoEn === null ? "" : TEXTOS.cambioPendienteDetalle.replace("{{fecha}}", dia(ficha.cambioPendiente.pedidoEn)),
          ]
            .filter((parte) => parte !== "")
            .join(" "),
        ),
    ...ficha.aumentosSinAvisar.map((aumento) =>
      nota("tag", [TEXTOS.aumentoTitulo, TEXTOS.aumento.replace("{{fecha}}", dia(aumento.vigenteDesde)).replace("{{monto}}", textoDePesos(aumento.monto))].join(". "), true),
    ),
  ].filter(esElemento);

  return (
    <section aria-label={TEXTOS.contratado} className="axs-contrato">
      <Estado estado={ficha.estado} />
      <dl className="axs-contrato__datos">
        {dato(TEXTOS.plan, TEXTOS_DE_LA_SUSCRIPCION.planes[ficha.plan])}
        {dato(TEXTOS_DE_LA_SUSCRIPCION.periodicidad, TEXTOS_DE_LA_SUSCRIPCION.periodicidades[ficha.periodicidad])}
        {dato(TEXTOS.medio, TEXTOS_DE_LA_SUSCRIPCION.medios[ficha.medio])}
        {dato(TEXTOS.monto, textoDePesos(ficha.monto))}
        {ficha.montoSinCupon === ficha.monto ? null : dato(TEXTOS.montoSinCupon, textoDePesos(ficha.montoSinCupon))}
        {dato(TEXTOS.pagadoHasta, pagado)}
        {dato(TEXTOS.inicioDelServicio, ficha.inicioDelServicio === null ? TEXTOS.sinEmpezar : dia(ficha.inicioDelServicio))}
        {dato(TEXTOS.correoDelPagador, ficha.correoDelPagador ?? TEXTOS.sinCorreo)}
        {ficha.motivoDeCortesia === null || ficha.medio !== "cortesia" ? null : dato(TEXTOS.motivoDeCortesia, ficha.motivoDeCortesia)}
        {dato(TEXTOS.referencia, ficha.referencia)}
      </dl>
      {notas.length === 0 ? null : <div className="axs-ficha__notas">{notas}</div>}
    </section>
  );
}

/** El link que espera el pago o la autorización del cliente, para que Axs se lo mande (se puede copiar). */
function enlaceDePago(url: string): React.ReactElement {
  return (
    <div className="axs-aviso axs-suscripcion__aviso axs-ficha__link">
      <i aria-hidden="true" className="ph ph-link axs-aviso__icono" />
      <div className="axs-aviso__texto">
        <p className="axs-aviso__titulo">{TEXTOS.linkTitulo}</p>
        <p className="axs-suscripcion__datos">{url}</p>
      </div>
    </div>
  );
}

function acciones(ficha: Ficha): React.ReactElement | null {
  const { acciones: posibles } = ficha;
  const hay = Object.values(posibles).some(Boolean);
  if (!hay) return null;
  return (
    <section aria-labelledby="axs-acciones" className="axs-seccion">
      <h2 className="axs-seccion__titulo" id="axs-acciones">
        {TEXTOS.acciones}
      </h2>
      <div className="axs-acciones-de-cobros">
        {posibles.crearOtra ? <CrearSuscripcion clientaId={ficha.clienta.id} otra /> : null}
        {posibles.cobroUnico ? <CobrarDisenoOExtra clientaId={ficha.clienta.id} /> : null}
        {posibles.cambioDePlan ? <CambiarDePlan periodicidad={ficha.periodicidad} plan={ficha.plan} suscripcionId={ficha.id} /> : null}
        {posibles.cancelarCambio ? <CancelarCambioDePlan suscripcionId={ficha.id} /> : null}
        {posibles.disenoEmpezado ? <MarcarElDisenoEmpezado suscripcionId={ficha.id} /> : null}
        {posibles.cortesia ? <PasarACortesia clientaId={ficha.clienta.id} /> : null}
        {posibles.borrarContenido ? <BorrarElContenido nombreDelCliente={ficha.clienta.nombre} suscripcionId={ficha.id} /> : null}
      </div>
    </section>
  );
}

function renglonDeCobro(cobro: CobroDeLaFicha, anotar: boolean): React.ReactElement {
  const detalles = [
    cobro.detalle,
    TEXTOS.medios[cobro.medio],
    cobro.transferencia === null ? null : TEXTOS.informo.replace("{{datos}}", cobro.transferencia.datos),
    cobro.transferencia?.motivoDelRechazo ? TEXTOS.rechazo.replace("{{motivo}}", cobro.transferencia.motivoDelRechazo) : null,
    cobro.factura === null ? null : TEXTOS.factura.replace("{{factura}}", cobro.factura),
    cobro.urlDePago === null ? null : TEXTOS.linkDelCobro.replace("{{url}}", cobro.urlDePago),
  ].filter(esTexto);
  return (
    <li className="axs-cobro" key={cobro.id}>
      <div className="axs-cobro__texto">
        <span className="axs-cobro__titulo">{cobro.concepto}</span>
        {detalles.map((linea) => (
          <span className="axs-cobro__detalle" key={linea}>
            {linea}
          </span>
        ))}
      </div>
      <span className="axs-cobro__monto">{textoDePesos(cobro.monto)}</span>
      <span className="axs-cobro__estado">{TEXTOS.estadosDelCobro[cobro.estado]}</span>
      {cobro.confirmar || anotar ? (
        <div className="axs-cobro__accion axs-acciones-de-cobros">
          {cobro.confirmar ? <ResolverTransferencia cobroId={cobro.id} /> : null}
          {anotar ? <AnotarFactura cobroId={cobro.id} hay={cobro.factura !== null} /> : null}
        </div>
      ) : null}
    </li>
  );
}

function renglonDeDebito(debito: DebitoDeLaFicha): React.ReactElement {
  return (
    <li className="axs-cobro" key={debito.intento}>
      <div className="axs-cobro__texto">
        <span className="axs-cobro__titulo">{TEXTOS.intento.replace("{{intento}}", String(debito.intento))}</span>
        <span className="axs-cobro__detalle">{debito.idDelDebito ?? TEXTOS.sinIdDelDebito}</span>
        {debito.inicio === null ? null : <span className="axs-cobro__detalle">{dia(debito.inicio)}</span>}
      </div>
      <span className="axs-cobro__monto">{debito.vigente ? TEXTOS.vigente : null}</span>
      <span className="axs-cobro__estado">{TEXTOS.estadosDelDebito[debito.estado]}</span>
    </li>
  );
}

function renglonDelHistorial(entrada: RenglonDelHistorial, indice: number): React.ReactElement {
  const estados = TEXTOS_DE_LA_SUSCRIPCION.estados;
  const cambio =
    entrada.de === null || entrada.de === entrada.a
      ? TEXTOS.soloA.replace("{{a}}", estados[entrada.a])
      : TEXTOS.deA.replace("{{de}}", estados[entrada.de]).replace("{{a}}", estados[entrada.a]);
  return (
    <li className="axs-cobro" key={`${entrada.en}-${indice}`}>
      <div className="axs-cobro__texto">
        <span className="axs-cobro__titulo">{entrada.porque ?? cambio}</span>
        <span className="axs-cobro__detalle">{[dia(entrada.en), cambio, entrada.quien === null ? null : TEXTOS.quien.replace("{{quien}}", entrada.quien)].filter(Boolean).join(" · ")}</span>
      </div>
    </li>
  );
}

function lista<T>(titulo: string, id: string, etiqueta: string, vacio: string, elementos: readonly T[], renglon: (elemento: T, indice: number) => React.ReactElement): React.ReactElement {
  return (
    <section aria-labelledby={id} className="axs-seccion">
      <h2 className="axs-seccion__titulo" id={id}>
        {titulo}
      </h2>
      {elementos.length === 0 ? (
        <p className="axs-lista__vacio">{vacio}</p>
      ) : (
        <ul aria-label={etiqueta} className="axs-cobros">
          {elementos.map(renglon)}
        </ul>
      )}
    </section>
  );
}

/**
 * La ficha de una suscripción (`/admin/cobros/<id>`, diseño de suscripciones y cobros, sección 12): lo contratado con el estado calculado,
 * el cambio pedido, los aumentos que no se pudieron avisar y si Axs ya empezó el diseño; las acciones que deja el permiso de quien mira
 * (crear otra, cobrar el diseño o un extra, cambiar de plan, marcar el diseño empezado, pasar a cortesía y, con `clientas.borrar`, «Borrar el
 * contenido»); los cobros del cliente con confirmar o rechazar una transferencia y anotar la factura; las revisiones abiertas; los
 * débitos con el vigente y el historial. Pide `cobros.administrar` con `exigirVista` y es del espacio Axs.
 */
export async function FichaDeSuscripcion({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  await exigirVista(initPageResult, "cobros.administrar");
  const { req } = initPageResult;
  if ((await espacioDeLaPeticion(req))?.tipo !== "axs") notFound();
  const id = idDeLaDireccion((params as { segments?: string[] } | undefined)?.segments);
  const ficha = id === null ? null : await fichaDeSuscripcion(req, id);
  if (ficha === null) notFound();
  const rutaDelAdmin = req.payload.config.routes.admin;
  const rutaDeCobros = formatAdminURL({ adminRoute: rutaDelAdmin, path: RUTA_DE_COBROS });

  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: TEXTOS.volver, url: rutaDeCobros }, { label: ficha.clienta.nombre }]} />
      <EncabezadoDeLaVista titulo={ficha.clienta.nombre} />
      {contratado(ficha)}
      {ficha.linkDePago === null ? null : enlaceDePago(ficha.linkDePago)}
      {acciones(ficha)}
      {lista(TEXTOS.cobros, "axs-cobros-del-cliente", TEXTOS.cobrosEtiqueta, TEXTOS.sinCobros, ficha.cobros, (cobro) => renglonDeCobro(cobro, ficha.acciones.anotarFactura))}
      {ficha.revisiones.length === 0 ? null : (
        <section aria-labelledby="axs-revisiones" className="axs-seccion">
          <h2 className="axs-seccion__titulo" id="axs-revisiones">
            {TEXTOS.revisiones}
          </h2>
          <ul aria-label={TEXTOS.revisiones} className="axs-revisiones">
            {ficha.revisiones.map((revision) => (
              <RenglonDeRevision key={revision.id} revision={revision} rutaDeLaFicha={null} />
            ))}
          </ul>
        </section>
      )}
      {lista(TEXTOS.debitos, "axs-debitos", TEXTOS.debitosEtiqueta, TEXTOS.sinDebitos, ficha.debitos, renglonDeDebito)}
      {lista(TEXTOS.historial, "axs-historial", TEXTOS.historialEtiqueta, TEXTOS.sinHistorial, ficha.historial, renglonDelHistorial)}
    </PlantillaDelPanel>
  );
}
