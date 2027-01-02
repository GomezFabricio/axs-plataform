import { SetStepNav } from "@payloadcms/ui";
import { notFound } from "next/navigation";
import type { AdminViewServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import React from "react";
import { CREDENCIALES, LARGO_MAXIMO_DE_UNA_CREDENCIAL, estadoDeLasCredenciales } from "../../cobros/credenciales/credenciales";
import type { Credencial, EstadoDeUnaCredencial } from "../../cobros/credenciales/credenciales";
import { textoDeFecha } from "../../cobros/servicios/avisar";
import { AccionDeAxs } from "../componentes/AccionDeAxs";
import { espacioDeLaPeticion } from "../espacio";
import { RUTA_DE_COBROS } from "../rutas";
import { TEXTOS_DEL_PANEL } from "../textos";
import { EncabezadoDeLaVista } from "./EncabezadoDeLaVista";
import { exigirVista } from "./exigirVista";
import { PlantillaDelPanel } from "./PlantillaDelPanel";

const TEXTOS = TEXTOS_DEL_PANEL.axs.mercadoPago;

export const RUTAS_DE_LAS_CREDENCIALES = {
  guardar: "/api/cobros/panel/axs/mercado-pago",
  borrar: "/api/cobros/panel/axs/mercado-pago/borrar",
} as const;

/** Lo que dice una credencial de sí misma: configurada y cómo termina, o sin configurar; del token, si es de prueba. */
function estadoEnPalabras(credencial: Credencial, estado: EstadoDeUnaCredencial): string[] {
  if (!estado.configurada) return [TEXTOS.sinConfigurar];
  const lineas = [TEXTOS.configurado.replace("{{terminacion}}", estado.terminacion ?? "")];
  if (credencial === "accessToken") lineas.push(estado.esDePrueba ? TEXTOS.dePrueba : TEXTOS.deProduccion);
  return lineas;
}

function cambioEnPalabras(estado: EstadoDeUnaCredencial): string | null {
  if (estado.cambiadaPor === null || estado.cambiadaEn === null) return null;
  return TEXTOS.cambiado.replace("{{quien}}", estado.cambiadaPor).replace("{{fecha}}", textoDeFecha(new Date(estado.cambiadaEn)));
}

function tarjetaDeUnaCredencial(credencial: Credencial, estado: EstadoDeUnaCredencial, puedeGuardar: boolean, conServidor: boolean): React.ReactElement {
  const cambio = cambioEnPalabras(estado);
  return (
    <li className="axs-cobro" key={credencial}>
      <div className="axs-cobro__texto">
        <span className="axs-cobro__titulo">{TEXTOS.credenciales[credencial]}</span>
        {estadoEnPalabras(credencial, estado).map((linea) => (
          <span className="axs-cobro__detalle" key={linea}>
            {linea}
          </span>
        ))}
        {cambio === null ? null : <span className="axs-cobro__detalle">{cambio}</span>}
      </div>
      <div className="axs-cobro__accion axs-acciones-de-cobros">
        {puedeGuardar ? (
          <AccionDeAxs
            ayuda={TEXTOS.ayudas[credencial]}
            campos={[{ nombre: "valor", etiqueta: TEXTOS.campo, tipo: "secreto", requerido: true, largoMaximo: LARGO_MAXIMO_DE_UNA_CREDENCIAL }]}
            cuerpo={{ credencial }}
            enviando={TEXTOS.enviando}
            enviar={TEXTOS.guardar}
            error={TEXTOS.error}
            etiqueta={estado.configurada ? TEXTOS.reemplazar : TEXTOS.cargar}
            icono="key"
            ruta={RUTAS_DE_LAS_CREDENCIALES.guardar}
            variante={estado.configurada ? "secundario" : "principal"}
          />
        ) : null}
        {estado.configurada ? (
          <AccionDeAxs
            cuerpo={{ credencial }}
            enviando={TEXTOS.enviando}
            error={TEXTOS.error}
            etiqueta={TEXTOS.borrar}
            icono="trash"
            pregunta={{ texto: conServidor ? TEXTOS.preguntaDelBorrado : TEXTOS.preguntaDelBorradoSinServidor, confirmar: TEXTOS.confirmarBorrado, volver: TEXTOS.volver }}
            ruta={RUTAS_DE_LAS_CREDENCIALES.borrar}
            variante="simple"
          />
        ) : null}
      </div>
    </li>
  );
}

/**
 * «Cobros · Mercado Pago» (`/admin/cobros/mercado-pago`, D92, regla 3): por cada credencial de la cuenta de Mercado Pago de Axs, si está
 * configurada y cómo termina (o «Sin configurar»), si el token es de prueba o de producción, quién la cambió y cuándo, y un formulario para
 * cargarla o reemplazarla. Si no están las dos en la base y sí en el entorno, «Se usan las del servidor». Sin la clave de cifrado del
 * servidor, lo dice y no ofrece guardar; con guardadas que la clave del servidor no descifra, avisa que no se pueden leer (regla 8). Nunca recibe un valor ni un cifrado: el estado sale de `estadoDeLasCredenciales`.
 *
 * Pide `cobros.configurarCredenciales` con `exigirVista` y es del espacio Axs: en el de un cliente responde «no encontrada».
 */
export async function CobrosMercadoPago({ initPageResult, params, searchParams }: AdminViewServerProps): Promise<React.ReactElement> {
  await exigirVista(initPageResult, "cobros.configurarCredenciales");
  const { req } = initPageResult;
  if ((await espacioDeLaPeticion(req))?.tipo !== "axs") notFound();
  const rutaDeCobros = formatAdminURL({ adminRoute: req.payload.config.routes.admin, path: RUTA_DE_COBROS });

  const estado = await estadoDeLasCredenciales(req.payload, process.env);
  const algunaGuardada = estado.accessToken.configurada || estado.secretoDeAvisos.configurada;
  const avisos: { clave: string; titulo: string; detalle?: string }[] = [];
  if (!estado.hayClaveDeCifrado) avisos.push({ clave: "sinClave", titulo: TEXTOS.sinClave });
  if (!estado.legibles) avisos.push({ clave: "ilegibles", titulo: TEXTOS.ilegibles });
  if (!estado.completasEnLaBase) {
    if (algunaGuardada) avisos.push({ clave: "incompletas", titulo: TEXTOS.incompletas });
    if (estado.enElEntorno) avisos.push({ clave: "servidor", titulo: TEXTOS.seUsanLasDelServidor, detalle: TEXTOS.seUsanLasDelServidorDetalle });
    else avisos.push({ clave: "ninguna", titulo: TEXTOS.sinCredenciales });
  }

  return (
    <PlantillaDelPanel initPageResult={initPageResult} params={params} searchParams={searchParams}>
      <SetStepNav nav={[{ label: TEXTOS_DEL_PANEL.axs.cobros.titulo, url: rutaDeCobros }, { label: TEXTOS.menu }]} />
      <EncabezadoDeLaVista titulo={TEXTOS.titulo} descripcion={TEXTOS.descripcion} />
      {avisos.map((aviso) => (
        <div className="axs-aviso" key={aviso.clave} role="status">
          <i aria-hidden="true" className="ph ph-info axs-aviso__icono" />
          <div className="axs-aviso__texto">
            <p className="axs-aviso__titulo">{aviso.titulo}</p>
            {aviso.detalle === undefined ? null : <p>{aviso.detalle}</p>}
          </div>
        </div>
      ))}
      <section aria-label={TEXTOS.etiqueta} className="axs-seccion">
        <ul aria-label={TEXTOS.etiqueta} className="axs-cobros">
          {CREDENCIALES.map((credencial) => tarjetaDeUnaCredencial(credencial, estado[credencial], estado.hayClaveDeCifrado, estado.enElEntorno))}
        </ul>
      </section>
    </PlantillaDelPanel>
  );
}
