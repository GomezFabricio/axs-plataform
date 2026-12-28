import { SetStepNav } from "@payloadcms/ui";
import { redirect } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { textoDeFecha, textoDePesos } from "../../cobros/servicios/avisar";
import { AccionDePago } from "../componentes/AccionDePago";
import { YaTransferi } from "../componentes/YaTransferi";
import { datosDeLaSuscripcion } from "../datos/suscripcion";
import type { DatosDeSuscripcion, RenglonDeCobro, ResumenDeLaSuscripcion } from "../datos/suscripcion";
import { espacioDeLaPeticion } from "../espacio";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { exigirVista } from "./exigirVista";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

const TEXTOS = TEXTOS_DEL_PANEL.axs.suscripcion;

/** Las rutas de la API que piden un pago. Ninguna recibe un monto: lo pone el servidor. */
const RUTA_DE_PAGAR_AHORA = "/api/cobros/panel/pagar/ahora";
const RUTA_DE_CAMBIAR_EL_MEDIO = "/api/cobros/panel/pagar/medio";
const RUTA_DE_COMPRAR_UNA_SECCION = "/api/cobros/panel/pagar/seccion";

/** Los estados que piden atención: se marcan en el color de alerta, con su ícono (no solo con el color). */
const ESTADOS_CON_ALERTA = new Set(["enGracia", "pausada", "vencida"]);

function primerValor(valor: string | string[] | undefined): string | null {
  return (Array.isArray(valor) ? valor[0] : valor) ?? null;
}

function dia(iso: string | null): string {
  return iso === null ? TEXTOS.sinFecha : textoDeFecha(new Date(iso));
}

function textoDelCupon(cupon: NonNullable<ResumenDeLaSuscripcion["cupon"]>): string {
  const base = TEXTOS.cupon.replace("{{codigo}}", cupon.codigo).replace("{{descuento}}", textoDePesos(cupon.descuento));
  if (cupon.hasta === null) return base;
  return [base, TEXTOS.cuponHasta.replace("{{fecha}}", textoDeFecha(new Date(cupon.hasta)))].join(", ");
}

function lineaDeResumen(etiqueta: string, valor: string, detalle?: string): React.ReactElement {
  return (
    <div className="axs-contrato__dato" key={etiqueta}>
      <dt>{etiqueta}</dt>
      <dd>{valor}</dd>
      {detalle ? <dd className="axs-contrato__detalle">{detalle}</dd> : null}
    </div>
  );
}

function resumen(s: ResumenDeLaSuscripcion): React.ReactElement {
  const alerta = ESTADOS_CON_ALERTA.has(s.estado);
  const alDia = s.estado === "activa";
  const variante = alerta ? " axs-estado--alerta" : alDia ? "" : " axs-estado--pausa";
  const icono = alerta ? "ph-warning-circle" : alDia ? "ph-check-circle" : "ph-hourglass-medium";
  return (
    <section aria-label={TEXTOS.resumenEtiqueta} className="axs-contrato">
      <p className={`axs-estado${variante}`}>
        <i aria-hidden="true" className={`ph ${icono}`} />
        {TEXTOS.estados[s.estado]}
      </p>
      <dl className="axs-contrato__datos">
        {lineaDeResumen(TEXTOS.plan, TEXTOS.planes[s.plan])}
        {lineaDeResumen(TEXTOS.periodicidad, TEXTOS.periodicidades[s.periodicidad])}
        {lineaDeResumen(TEXTOS.monto, textoDePesos(s.monto), s.cupon ? textoDelCupon(s.cupon) : undefined)}
        {lineaDeResumen(TEXTOS.medio, TEXTOS.medios[s.medio])}
        {s.medio === "cortesia" ? null : lineaDeResumen(TEXTOS.pagadoHasta, dia(s.pagadoHasta))}
        {s.proximoCobro === null ? null : lineaDeResumen(TEXTOS.proximoCobro, dia(s.proximoCobro))}
      </dl>
    </section>
  );
}

function aviso(icono: string, titulo: string, texto: string, rol?: "status"): React.ReactElement {
  return (
    <div className="axs-aviso axs-suscripcion__aviso" key={`${titulo}${texto}`} role={rol}>
      <i aria-hidden="true" className={`ph ph-${icono} axs-aviso__icono`} />
      <div className="axs-aviso__texto">
        <p className="axs-aviso__titulo">{titulo}</p>
        <p>{texto}</p>
      </div>
    </div>
  );
}

function acciones({ acciones: posibles }: DatosDeSuscripcion): React.ReactElement | null {
  if (!posibles.puedePagar) return <p className="axs-suscripcion__nota">{TEXTOS.sinPagar}</p>;
  const { pagarAhora, cambiarMedio, comprarSeccion } = posibles;
  if (!pagarAhora && !cambiarMedio && comprarSeccion === null) return null;
  return (
    <div className="axs-suscripcion__acciones">
      {pagarAhora ? <AccionDePago cuerpo={{}} etiqueta={TEXTOS.pagarAhora} icono="credit-card" ruta={RUTA_DE_PAGAR_AHORA} variante="principal" /> : null}
      {cambiarMedio ? (
        <div className="axs-suscripcion__accion">
          <AccionDePago cuerpo={{}} etiqueta={TEXTOS.cambiarMedio} icono="arrows-clockwise" ruta={RUTA_DE_CAMBIAR_EL_MEDIO} variante="secundario" />
          <p className="axs-suscripcion__nota">{TEXTOS.cambiarMedioDetalle}</p>
        </div>
      ) : null}
      {comprarSeccion === null ? null : (
        <AccionDePago
          cuerpo={{}}
          etiqueta={TEXTOS.comprarSeccion.replace("{{monto}}", textoDePesos(comprarSeccion))}
          icono="plus-square"
          ruta={RUTA_DE_COMPRAR_UNA_SECCION}
          variante="secundario"
        />
      )}
    </div>
  );
}

function renglon(cobro: RenglonDeCobro): React.ReactElement {
  return (
    <li className="axs-cobro" key={cobro.id}>
      <div className="axs-cobro__texto">
        <span className="axs-cobro__titulo">{cobro.concepto}</span>
        <span className="axs-cobro__detalle">{cobro.detalle}</span>
        {cobro.diasAdelantados === null ? null : (
          <span className="axs-cobro__detalle">{TEXTOS.diasAdelantados.replace("{{dias}}", String(cobro.diasAdelantados))}</span>
        )}
      </div>
      <span className="axs-cobro__monto">{textoDePesos(cobro.monto)}</span>
      <span className="axs-cobro__estado">{cobro.estado}</span>
      {cobro.pagar ? (
        <div className="axs-cobro__accion">
          <AccionDePago cuerpo={{ cobroId: cobro.id }} etiqueta={TEXTOS.pagarEste} icono="credit-card" ruta={RUTA_DE_PAGAR_AHORA} variante="principal" />
        </div>
      ) : null}
      {cobro.yaTransferi ? (
        <div className="axs-cobro__accion">
          <YaTransferi cobroId={cobro.id} />
        </div>
      ) : null}
    </li>
  );
}

/**
 * La suscripción del cliente del espacio (`/admin/suscripcion`, diseño de suscripciones y cobros, sección 11): el estado calculado, lo
 * contratado, hasta cuándo está pagado y el próximo cobro, un aumento que no se pudo avisar, las acciones que deja `cobros.pagar` y cada
 * cobro con su último estado en palabras. Pide `cobros.ver` con `exigirVista`; en el espacio Axs no hay suscripción y vuelve al inicio.
 *
 * Al volver del checkout, Mercado Pago agrega la referencia (`external_reference`) a la dirección de vuelta: si su pago todavía no se
 * confirmó, la pantalla dice que espera la confirmación. Nunca da por pagado lo que diga la dirección (`status`): lo da el aviso.
 */
export async function Suscripcion({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  await exigirVista(initPageResult, "cobros.ver");
  const { req } = initPageResult;
  const adminRoute = req.payload.config.routes.admin;

  const espacio = await espacioDeLaPeticion(req);
  if (espacio?.tipo !== "clienta") redirect(formatAdminURL({ adminRoute }));

  const referenciaDeVuelta = primerValor(searchParams?.["external_reference"]) ?? primerValor(searchParams?.["referencia"]);
  const datos = await datosDeLaSuscripcion(req, espacio.clienta, { referenciaDeVuelta });
  const { suscripcion } = datos;

  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: TEXTOS.titulo }]} />
      <EncabezadoDeLaVista titulo={TEXTOS.titulo} descripcion={TEXTOS.descripcion} />
      {datos.esperandoConfirmacion ? aviso("hourglass-medium", TEXTOS.esperandoTitulo, TEXTOS.esperando, "status") : null}
      {suscripcion === null ? (
        <p className="axs-lista__vacio">{TEXTOS.sinSuscripcion}</p>
      ) : (
        <>
          {resumen(suscripcion)}
          {suscripcion.aumentosSinAvisar.map((aumento) =>
            aviso(
              "tag",
              TEXTOS.aumentoTitulo,
              TEXTOS.aumento.replace("{{fecha}}", textoDeFecha(new Date(aumento.vigenteDesde))).replace("{{monto}}", textoDePesos(aumento.monto)),
            ),
          )}
          {datos.datosDeTransferencia === null ? null : (
            <div className="axs-aviso axs-suscripcion__transferir">
              <i aria-hidden="true" className="ph ph-bank axs-aviso__icono" />
              <div className="axs-aviso__texto">
                <p className="axs-aviso__titulo">{TEXTOS.paraTransferir}</p>
                <p className="axs-suscripcion__datos">{datos.datosDeTransferencia}</p>
              </div>
            </div>
          )}
          {acciones(datos)}
        </>
      )}
      <section aria-labelledby="axs-cobros" className="axs-seccion">
        <h2 className="axs-seccion__titulo" id="axs-cobros">
          {TEXTOS.cobros}
        </h2>
        {datos.cobros.length === 0 ? (
          <p className="axs-lista__vacio">{TEXTOS.sinCobros}</p>
        ) : (
          <ul aria-label={TEXTOS.cobrosEtiqueta} className="axs-cobros">
            {datos.cobros.map(renglon)}
          </ul>
        )}
      </section>
    </PlantillaDelPanel>
  );
}
