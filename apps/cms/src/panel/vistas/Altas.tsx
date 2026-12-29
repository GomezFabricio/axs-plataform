import { SetStepNav } from "@payloadcms/ui";
import { notFound } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { textoDeFecha } from "../../cobros/servicios/avisar";
import { PESTANAS_DE_ALTAS, listaDeAltas, pestanaDeLaDireccion } from "../datos/altas";
import type { FilaDeAlta, ListaDeAltas, PestanaDeAltas } from "../datos/altas";
import { espacioDeLaPeticion } from "../espacio";
import { RUTA_DE_ALTAS, RUTA_DE_NUEVA_ALTA, rutaDeLaFichaDelAlta } from "../rutas";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { exigirVista } from "./exigirVista";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

const TEXTOS = TEXTOS_DEL_PANEL.axs.altas;

function pestanas(rutaDeAltas: string, lista: ListaDeAltas): React.ReactElement {
  return (
    <nav aria-label={TEXTOS.pestanasEtiqueta}>
      <ul className="axs-cuentas">
        {PESTANAS_DE_ALTAS.map((pestana: PestanaDeAltas) => (
          <li key={pestana}>
            <a
              aria-current={lista.pestana === pestana ? "page" : undefined}
              aria-label={TEXTOS.pestanaEtiqueta.replace("{{pestana}}", TEXTOS.pestanas[pestana]).replace("{{cantidad}}", String(lista.cuentas[pestana]))}
              className="axs-cuenta"
              href={pestana === "vistasPrevias" ? rutaDeAltas : `${rutaDeAltas}?pestana=${pestana}`}
            >
              <span className="axs-cuenta__etiqueta">{TEXTOS.pestanas[pestana]}</span>
              <span className="axs-cuenta__cantidad">{lista.cuentas[pestana]}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * El dato del medio de la fila: de una vista previa abierta, cuándo vence (la de Axs no vence sola); de una pagada, cómo salieron los accesos;
 * de lo demás, nada (la fecha de cuando se armó va en su propia columna).
 */
function datoDelMedio(fila: FilaDeAlta): { etiqueta: string; texto: string } {
  if (fila.estado === "vistaPrevia" || fila.estado === "pagando") {
    return { etiqueta: TEXTOS.vence, texto: fila.venceEl === null ? TEXTOS.noVence : TEXTOS.venceEl.replace("{{fecha}}", textoDeFecha(new Date(fila.venceEl))) };
  }
  if (fila.estado === "pagada") return { etiqueta: TEXTOS.accesos, texto: fila.envio === null ? TEXTOS.sinDato : TEXTOS.envios[fila.envio] };
  return { etiqueta: TEXTOS.vence, texto: "" };
}

function filaDeAlta(fila: FilaDeAlta, rutaDelAdmin: string): React.ReactElement {
  const titulo = fila.titulo ?? TEXTOS.sinNombre;
  const medio = datoDelMedio(fila);
  const detalle = [fila.rubro === null ? TEXTOS.planes[fila.plan] : TEXTOS.rubros[fila.rubro], TEXTOS.origenes[fila.origen]].join(" · ");
  return (
    <li key={fila.id}>
      <a
        aria-label={TEXTOS.verFicha.replace("{{marca}}", titulo)}
        className="axs-suscripcion-de-axs"
        href={formatAdminURL({ adminRoute: rutaDelAdmin, path: rutaDeLaFichaDelAlta(fila.id) as `/${string}` })}
      >
        <span className="axs-suscripcion-de-axs__cliente">
          <span className="axs-suscripcion-de-axs__nombre">{titulo}</span>
          <span className="axs-suscripcion-de-axs__detalle">{detalle}</span>
          {fila.atencion === null ? null : (
            <span className="axs-suscripcion-de-axs__marcas">
              <span className="axs-marca axs-marca--alerta">
                <i aria-hidden="true" className="ph ph-warning-circle" />
                {TEXTOS.atencion[fila.atencion]}
              </span>
            </span>
          )}
        </span>
        <span className="axs-suscripcion-de-axs__dato">
          <span className="axs-suscripcion-de-axs__etiqueta">{TEXTOS.estado}</span>
          <span>{TEXTOS.estados[fila.estado]}</span>
        </span>
        <span className="axs-suscripcion-de-axs__dato">
          <span className="axs-suscripcion-de-axs__etiqueta">{medio.etiqueta}</span>
          <span>{medio.texto}</span>
        </span>
        <span className="axs-suscripcion-de-axs__dato">
          <span className="axs-suscripcion-de-axs__etiqueta">{TEXTOS.creada}</span>
          <span>{textoDeFecha(new Date(fila.createdAt))}</span>
        </span>
        <i aria-hidden="true" className="ph ph-caret-right axs-fila__flecha" />
      </a>
    </li>
  );
}

/**
 * «Altas» (`/admin/altas`, diseño del alta con vista previa, sección 12): arriba, cuántas vistas previas se crearon, cuántas se pagaron y
 * cuántas vencieron en los últimos 30 días; abajo, tres pestañas: «Vistas previas» (sin pagar), «Pagadas» (las de 30 días, y arriba las que
 * tienen los accesos sin resolver) y «Consultas». «Nueva alta» se ofrece con `altas.administrar`. Pide `altas.ver` con `exigirVista` y es del
 * espacio Axs: en el de un cliente responde «no encontrada».
 */
export async function Altas({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  await exigirVista(initPageResult, "altas.ver");
  const { req } = initPageResult;
  if ((await espacioDeLaPeticion(req))?.tipo !== "axs") notFound();
  const rutaDelAdmin = req.payload.config.routes.admin;
  const rutaDeAltas = formatAdminURL({ adminRoute: rutaDelAdmin, path: RUTA_DE_ALTAS });
  const lista = await listaDeAltas(req, pestanaDeLaDireccion(searchParams?.["pestana"]));

  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: TEXTOS.titulo }]} />
      <EncabezadoDeLaVista titulo={TEXTOS.titulo} descripcion={TEXTOS.descripcion}>
        {lista.puedeAdministrar ? (
          <a className="axs-boton axs-boton--principal" href={formatAdminURL({ adminRoute: rutaDelAdmin, path: RUTA_DE_NUEVA_ALTA })}>
            <i aria-hidden="true" className="ph ph-plus" />
            {TEXTOS.nueva}
          </a>
        ) : null}
      </EncabezadoDeLaVista>
      <section aria-label={TEXTOS.embudoEtiqueta} className="axs-contrato axs-cobros-de-axs__resumen">
        <dl className="axs-contrato__datos">
          <div className="axs-contrato__dato">
            <dt>{TEXTOS.embudo.creadas}</dt>
            <dd>{lista.embudo.creadas}</dd>
          </div>
          <div className="axs-contrato__dato">
            <dt>{TEXTOS.embudo.pagadas}</dt>
            <dd>{lista.embudo.pagadas}</dd>
          </div>
          <div className="axs-contrato__dato">
            <dt>{TEXTOS.embudo.vencidas}</dt>
            <dd>{lista.embudo.vencidas}</dd>
          </div>
        </dl>
        <p className="axs-suscripcion__nota">{TEXTOS.embudoNota}</p>
      </section>
      <section aria-label={TEXTOS.listaEtiqueta[lista.pestana]} className="axs-seccion">
        {pestanas(rutaDeAltas, lista)}
        {lista.filas.length === 0 ? (
          <p className="axs-lista__vacio">{TEXTOS.vacio[lista.pestana]}</p>
        ) : (
          <ul aria-label={TEXTOS.listaEtiqueta[lista.pestana]} className="axs-suscripciones-de-axs">
            {lista.filas.map((fila) => filaDeAlta(fila, rutaDelAdmin))}
          </ul>
        )}
      </section>
    </PlantillaDelPanel>
  );
}
