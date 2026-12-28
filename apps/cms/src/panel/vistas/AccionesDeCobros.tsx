import { CLAVES_DE_EXTRA, CLAVES_DE_PLAN, PERIODICIDADES } from "@axs/cms-client/claves";
import React from "react";
import { textoDeFecha } from "../../cobros/servicios/avisar";
import { AccionDeAxs } from "../componentes/AccionDeAxs";
import type { CampoDeLaAccion } from "../componentes/AccionDeAxs";
import type { RevisionAbierta } from "../datos/cobros";
import { TEXTOS_DEL_PANEL } from "../textos";

/**
 * Las acciones de cobros del panel de Axs (diseño de suscripciones y cobros, sección 12), armadas una vez para «Cobros», la ficha y «Para
 * revisar»: cada una es un `AccionDeAxs` con su ruta, sus campos y sus textos. Ninguna lleva un monto, salvo el acordado de un extra
 * «desde», que juzga el servidor.
 */

const TEXTOS = TEXTOS_DEL_PANEL.axs.cobros;
const TEXTOS_DE_LA_SUSCRIPCION = TEXTOS_DEL_PANEL.axs.suscripcion;

export const RUTAS_DE_AXS = {
  suscripcion: "/api/cobros/panel/axs/suscripcion",
  cortesia: "/api/cobros/panel/axs/cortesia",
  cobro: "/api/cobros/panel/axs/cobro",
  plan: "/api/cobros/panel/axs/plan",
  cancelarPlan: "/api/cobros/panel/axs/plan/cancelar",
  factura: "/api/cobros/panel/axs/factura",
  reembolso: "/api/cobros/panel/axs/reembolso",
  revision: "/api/cobros/panel/axs/revision",
  disenoEmpezado: "/api/cobros/panel/axs/diseno-empezado",
  borrarContenido: "/api/cobros/panel/axs/borrar-contenido",
  confirmarTransferencia: "/api/cobros/panel/transferencias/confirmar",
  rechazarTransferencia: "/api/cobros/panel/transferencias/rechazar",
} as const;

/** Lo que entra en la nota de una revisión, la factura y el motivo de un rechazo (los servicios lo vuelven a juzgar). */
const LARGO_DE_UN_TEXTO = 300;

const OPCIONES_DE_PLAN = CLAVES_DE_PLAN.map((valor) => ({ valor, etiqueta: TEXTOS_DE_LA_SUSCRIPCION.planes[valor] }));
const OPCIONES_DE_PERIODICIDAD = PERIODICIDADES.map((valor) => ({ valor, etiqueta: TEXTOS_DE_LA_SUSCRIPCION.periodicidades[valor] }));

const CAMPOS_DE_LA_SUSCRIPCION: readonly CampoDeLaAccion[] = [
  { nombre: "plan", etiqueta: TEXTOS.crear.plan, tipo: "opciones", opciones: OPCIONES_DE_PLAN, requerido: true },
  { nombre: "periodicidad", etiqueta: TEXTOS.crear.periodicidad, tipo: "opciones", opciones: OPCIONES_DE_PERIODICIDAD, requerido: true },
  {
    nombre: "medio",
    etiqueta: TEXTOS.crear.medio,
    tipo: "opciones",
    opciones: [
      { valor: "automatico", etiqueta: TEXTOS_DE_LA_SUSCRIPCION.medios.automatico },
      { valor: "transferencia", etiqueta: TEXTOS_DE_LA_SUSCRIPCION.medios.transferencia },
    ],
    requerido: true,
  },
  { nombre: "correoDelPagador", etiqueta: TEXTOS.crear.correo, tipo: "correo", requerido: true, largoMaximo: 254 },
  { nombre: "codigoDeCupon", etiqueta: TEXTOS.crear.cupon, tipo: "texto", largoMaximo: 20 },
];

/** «Crear la suscripción» de un cliente: el plan, la periodicidad, el medio, el correo de quien paga y el cupón. */
export function CrearSuscripcion({ clientaId, otra = false }: { clientaId: number; otra?: boolean }): React.ReactElement {
  return (
    <AccionDeAxs
      ayuda={TEXTOS.crear.correoAyuda}
      campos={CAMPOS_DE_LA_SUSCRIPCION}
      cuerpo={{ clientaId }}
      enviando={TEXTOS.crear.enviando}
      enviar={TEXTOS.crear.enviar}
      error={TEXTOS.crear.error}
      etiqueta={otra ? TEXTOS.crear.abrirOtra : TEXTOS.crear.abrir}
      icono="plus"
      ruta={RUTAS_DE_AXS.suscripcion}
      variante="principal"
    />
  );
}

/** «Pasar a cortesía» (o «Dar una cortesía» a un cliente sin suscripción), con su motivo. */
export function PasarACortesia({ clientaId, nueva = false }: { clientaId: number; nueva?: boolean }): React.ReactElement {
  return (
    <AccionDeAxs
      ayuda={nueva ? undefined : TEXTOS.cortesia.ayuda}
      campos={[{ nombre: "motivo", etiqueta: TEXTOS.cortesia.motivo, tipo: "area", requerido: true, largoMaximo: 200 }]}
      cuerpo={{ clientaId }}
      enviando={TEXTOS.cortesia.enviando}
      enviar={TEXTOS.cortesia.enviar}
      error={TEXTOS.cortesia.error}
      etiqueta={nueva ? TEXTOS.cortesia.abrirNueva : TEXTOS.cortesia.abrir}
      icono="gift"
      ruta={RUTAS_DE_AXS.cortesia}
      variante="secundario"
    />
  );
}

/** «Cobrar el diseño o un extra»: qué se cobra, cómo paga y, solo en un extra «desde», el monto acordado. */
export function CobrarDisenoOExtra({ clientaId }: { clientaId: number }): React.ReactElement {
  const opciones = [
    { valor: "diseno", etiqueta: TEXTOS.cobro.diseno },
    ...CLAVES_DE_EXTRA.map((valor) => ({ valor, etiqueta: TEXTOS_DE_LA_SUSCRIPCION.extras[valor] })),
  ];
  return (
    <AccionDeAxs
      ayuda={TEXTOS.cobro.ayuda}
      campos={[
        { nombre: "cobro", etiqueta: TEXTOS.cobro.que, tipo: "opciones", opciones, requerido: true },
        {
          nombre: "medio",
          etiqueta: TEXTOS.cobro.medio,
          tipo: "opciones",
          opciones: [
            { valor: "mercadoPago", etiqueta: TEXTOS.medios.mercadoPago },
            { valor: "transferencia", etiqueta: TEXTOS.medios.transferencia },
          ],
          requerido: true,
        },
        { nombre: "monto", etiqueta: TEXTOS.cobro.monto, tipo: "pesos" },
      ]}
      cuerpo={{ clientaId }}
      enviando={TEXTOS.cobro.enviando}
      enviar={TEXTOS.cobro.enviar}
      error={TEXTOS.cobro.error}
      etiqueta={TEXTOS.cobro.abrir}
      icono="receipt"
      ruta={RUTAS_DE_AXS.cobro}
      variante="secundario"
    />
  );
}

/** «Cambiar de plan o de periodicidad»: vale desde el período siguiente. */
export function CambiarDePlan({ suscripcionId, plan, periodicidad }: { suscripcionId: number; plan: string; periodicidad: string }): React.ReactElement {
  return (
    <AccionDeAxs
      ayuda={TEXTOS.cambioDePlan.ayuda}
      campos={[
        { nombre: "plan", etiqueta: TEXTOS.crear.plan, tipo: "opciones", opciones: OPCIONES_DE_PLAN, requerido: true, inicial: plan },
        { nombre: "periodicidad", etiqueta: TEXTOS.crear.periodicidad, tipo: "opciones", opciones: OPCIONES_DE_PERIODICIDAD, requerido: true, inicial: periodicidad },
      ]}
      cuerpo={{ suscripcionId }}
      enviando={TEXTOS.cambioDePlan.enviando}
      enviar={TEXTOS.cambioDePlan.enviar}
      error={TEXTOS.cambioDePlan.error}
      etiqueta={TEXTOS.cambioDePlan.abrir}
      icono="arrows-left-right"
      ruta={RUTAS_DE_AXS.plan}
      variante="secundario"
    />
  );
}

export function CancelarCambioDePlan({ suscripcionId }: { suscripcionId: number }): React.ReactElement {
  return (
    <AccionDeAxs
      cuerpo={{ suscripcionId }}
      enviando={TEXTOS.cambioDePlan.cancelando}
      error={TEXTOS.cambioDePlan.errorAlCancelar}
      etiqueta={TEXTOS.cambioDePlan.cancelar}
      icono="x"
      ruta={RUTAS_DE_AXS.cancelarPlan}
      variante="simple"
    />
  );
}

/** «Marcar el diseño empezado» (D87): pregunta antes, porque desde ahí el arrepentimiento ya no devuelve el diseño. */
export function MarcarElDisenoEmpezado({ suscripcionId }: { suscripcionId: number }): React.ReactElement {
  const textos = TEXTOS.disenoEmpezadoAccion;
  return (
    <AccionDeAxs
      cuerpo={{ suscripcionId }}
      enviando={textos.enviando}
      error={textos.error}
      etiqueta={textos.abrir}
      icono="paint-brush"
      pregunta={{ texto: textos.pregunta, confirmar: textos.confirmar, volver: textos.volver }}
      ruta={RUTAS_DE_AXS.disenoEmpezado}
      variante="secundario"
    />
  );
}

/**
 * «Borrar el contenido» (sección 14, D42), solo cuando corresponde: la pregunta y el nombre del cliente escrito tal como aparece, que el
 * servidor vuelve a comparar (`borrarContenidoDesdeElPanel`).
 */
export function BorrarElContenido({ suscripcionId, nombreDelCliente }: { suscripcionId: number; nombreDelCliente: string }): React.ReactElement {
  const textos = TEXTOS.borrar;
  return (
    <AccionDeAxs
      campos={[{ nombre: "nombreDelCliente", etiqueta: textos.campo.replace("{{nombre}}", nombreDelCliente), tipo: "texto", requerido: true, largoMaximo: 200 }]}
      cuerpo={{ suscripcionId }}
      enviando={textos.enviando}
      error={textos.error}
      etiqueta={textos.abrir}
      icono="trash"
      pregunta={{ texto: textos.pregunta, confirmar: textos.confirmar, volver: textos.volver }}
      ruta={RUTAS_DE_AXS.borrarContenido}
      variante="secundario"
    />
  );
}

/** «Anotar la factura» de un cobro: el texto que Axs escribe al emitirla a mano. */
export function AnotarFactura({ cobroId, hay }: { cobroId: number; hay: boolean }): React.ReactElement {
  const textos = TEXTOS.facturaAccion;
  return (
    <AccionDeAxs
      campos={[{ nombre: "texto", etiqueta: textos.campo, tipo: "texto", requerido: true, largoMaximo: LARGO_DE_UN_TEXTO }]}
      cuerpo={{ cobroId }}
      enviando={textos.enviando}
      enviar={textos.enviar}
      error={textos.error}
      etiqueta={hay ? textos.cambiar : textos.abrir}
      icono="file-text"
      ruta={RUTAS_DE_AXS.factura}
      variante="simple"
    />
  );
}

/** Confirmar o rechazar una transferencia informada (sección 8.3), con `cobros.confirmarTransferencias`. */
export function ResolverTransferencia({ cobroId }: { cobroId: number }): React.ReactElement {
  const confirmar = TEXTOS.confirmar;
  const rechazar = TEXTOS.rechazar;
  return (
    <div className="axs-acciones-de-cobros">
      <AccionDeAxs
        cuerpo={{ cobroId }}
        enviando={confirmar.enviando}
        error={confirmar.error}
        etiqueta={confirmar.abrir}
        icono="check"
        pregunta={{ texto: confirmar.pregunta, confirmar: confirmar.confirmar, volver: confirmar.volver }}
        ruta={RUTAS_DE_AXS.confirmarTransferencia}
        variante="principal"
      />
      <AccionDeAxs
        campos={[{ nombre: "motivo", etiqueta: rechazar.motivo, tipo: "area", requerido: true, largoMaximo: LARGO_DE_UN_TEXTO }]}
        cuerpo={{ cobroId }}
        enviando={rechazar.enviando}
        enviar={rechazar.enviar}
        error={rechazar.error}
        etiqueta={rechazar.abrir}
        icono="x"
        ruta={RUTAS_DE_AXS.rechazarTransferencia}
        variante="secundario"
      />
    </div>
  );
}

/**
 * Una revisión abierta: su tipo, su cliente, cuándo se abrió y **siempre su detalle**, que dice qué pasó (una periodicidad pedida que el
 * débito no toma usa el tipo `montoDistinto`, y su detalle es lo único que lo dice). Con «Resolver» y una nota, o «Reembolso hecho» si es un
 * reembolso pedido y quien mira puede marcarlo.
 */
export function RenglonDeRevision({ revision, rutaDeLaFicha }: { revision: RevisionAbierta; rutaDeLaFicha: string | null }): React.ReactElement {
  const textos = TEXTOS.revisar;
  return (
    <li className="axs-revision">
      <div className="axs-revision__texto">
        <span className="axs-revision__titulo">{revision.titulo}</span>
        <span className="axs-revision__detalle">
          {[revision.clienta?.nombre ?? textos.sinCliente, textos.creada.replace("{{fecha}}", textoDeFecha(new Date(revision.creada)))].join(" · ")}
        </span>
        <p className="axs-revision__descripcion">{revision.detalle}</p>
        {revision.cancelaLaPeriodicidad ? <p className="axs-suscripcion__nota">{textos.cancelaLaPeriodicidad}</p> : null}
        {rutaDeLaFicha === null ? null : (
          <a className="axs-boton axs-boton--simple axs-revision__enlace" href={rutaDeLaFicha}>
            {textos.verFicha}
            <i aria-hidden="true" className="ph ph-arrow-right" />
          </a>
        )}
      </div>
      <div className="axs-revision__accion">
        {revision.accion === "resolver" ? (
          <AccionDeAxs
            campos={[{ nombre: "nota", etiqueta: textos.nota, tipo: "area", requerido: true, largoMaximo: LARGO_DE_UN_TEXTO }]}
            cuerpo={{ revisionId: revision.id }}
            enviando={textos.enviando}
            enviar={textos.resolverEnviar}
            error={textos.error}
            etiqueta={textos.resolver}
            icono="check"
            ruta={RUTAS_DE_AXS.revision}
            variante="secundario"
          />
        ) : revision.accion === "reembolso" ? (
          <AccionDeAxs
            ayuda={textos.reembolsoAyuda}
            campos={[{ nombre: "nota", etiqueta: textos.nota, tipo: "area", requerido: true, largoMaximo: LARGO_DE_UN_TEXTO }]}
            cuerpo={{ revisionId: revision.id }}
            enviando={textos.enviando}
            enviar={textos.reembolsoEnviar}
            error={textos.error}
            etiqueta={textos.reembolso}
            icono="arrow-u-up-left"
            ruta={RUTAS_DE_AXS.reembolso}
            variante="secundario"
          />
        ) : (
          <p className="axs-suscripcion__nota">{textos.sinPermisoDelReembolso}</p>
        )}
      </div>
    </li>
  );
}
