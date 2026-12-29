import type { Payload, PayloadRequest } from "payload";
import { correoDeAvisosDeAxs, parametrosDeAltas } from "../../globals/Parametros";
import { diaArgentino } from "../../cobros/dominio/periodos";
import { enlaceDelBotonDeArrepentimiento, enlaceDelPanel, mandarUnaVez } from "../../cobros/servicios/avisar";
import type { DependenciasDeLosCorreos, ResultadoDeAvisar } from "../../cobros/servicios/avisar";
import { completarMarcas, marcasDe, pieDeLosCorreosALaClienta } from "../../cobros/textos";
import { rutaDeLaFichaDelAlta } from "../../panel/rutas";
import { MARCAS_DE_LOS_CORREOS_DEL_ALTA } from "../textos";
import type { TipoDeCorreoDelAlta } from "../textos";

/**
 * Los correos del alta (diseño del alta con vista previa, sección 18; D72): cada uno es un parámetro (`altas.correos.<tipo>`) con sus
 * marcas completas, y sale por `mandarUnaVez` del 5 con el tipo `altas.<correo>` en `avisos-enviados`: una fila por
 * `(tipo, objeto, momento)`, así «una vez por día» y «una vez por cobro» no dependen de un campo propio. Las marcas se completan con
 * `completarMarcas` del 5, y el pie del arrepentimiento (`pieDeLosCorreosALaClienta`) lo agrega quien manda, nunca el texto editable
 * (D66).
 *
 * Se mandan **después de responder o de confirmar, nunca dentro de una transacción**: `mandarUnaVez` se niega si hay una. Ningún log
 * lleva el destinatario, el nombre ni la marca.
 */

/** Los correos del alta que van a la persona con el pie del arrepentimiento: ya contrató (los accesos) o ya pagó (la transferencia rechazada). */
const CORREOS_CON_EL_PIE_DEL_ARREPENTIMIENTO: readonly TipoDeCorreoDelAlta[] = ["accesos", "transferenciaRechazadaDelAlta"];

/** El tipo con que el correo queda en `avisos-enviados`: el del alta lleva su prefijo, así no se cruza con uno de cobros. */
export function tipoEnAvisosEnviados(tipo: TipoDeCorreoDelAlta): string {
  return `altas.${tipo}`;
}

export interface CorreoDelAlta {
  /** A qué se refiere el correo: `tope`, `alta:12`. */
  objeto: string;
  /** Cuándo pasó lo que avisa. Con el tipo y el objeto, la clave que no se repite: el día para «una vez por día». */
  momento: string;
  para: string[];
  /** El valor de cada marca que la plantilla lleva. */
  valores: Readonly<Partial<Record<string, string>>>;
}

/** Lanza si la plantilla lleva una marca sin su valor: ningún correo sale con `{ficha}` escrito tal cual. */
function comprobarLasMarcas(tipo: TipoDeCorreoDelAlta, textos: readonly string[], valores: CorreoDelAlta["valores"]): void {
  for (const marca of textos.flatMap(marcasDe)) {
    if (typeof valores[marca] !== "string" || !MARCAS_DE_LOS_CORREOS_DEL_ALTA[tipo].includes(marca)) {
      throw new RangeError(`Al correo ${tipo} le falta el valor de {${marca}}.`);
    }
  }
}

/**
 * Manda el correo de `tipo` una sola vez por `(tipo, objeto, momento)`. La plantilla sale de los parámetros del alta. Lanza, sin
 * escribir nada, si se lo llama dentro de una transacción, sin destinatarios, con una marca sin su valor o, en un correo con pie, sin
 * `URL_DEL_SITIO_DE_AXS`.
 */
export async function mandarCorreoDelAlta(
  req: PayloadRequest,
  tipo: TipoDeCorreoDelAlta,
  correo: CorreoDelAlta,
  deps: DependenciasDeLosCorreos,
): Promise<ResultadoDeAvisar> {
  const plantilla = (await parametrosDeAltas(req)).correos[tipo];
  comprobarLasMarcas(tipo, [plantilla.asunto, plantilla.cuerpo], correo.valores);
  const partes = [
    completarMarcas(plantilla.cuerpo, correo.valores),
    ...(CORREOS_CON_EL_PIE_DEL_ARREPENTIMIENTO.includes(tipo) ? [pieDeLosCorreosALaClienta(enlaceDelBotonDeArrepentimiento())] : []),
  ];
  return mandarUnaVez(
    req,
    {
      tipo: tipoEnAvisosEnviados(tipo),
      objeto: correo.objeto,
      momento: correo.momento,
      para: correo.para,
      asunto: completarMarcas(plantilla.asunto, correo.valores),
      texto: partes.join("\n\n"),
    },
    deps,
  );
}

/** El enlace a la ficha de un alta en el panel de Axs: lo lleva la marca `{ficha}` de los correos a Axs. */
export function enlaceDeLaFichaDelAlta(payload: Pick<Payload, "config">, altaId: number): string {
  return `${enlaceDelPanel(payload)}${rutaDeLaFichaDelAlta(altaId)}`;
}

/**
 * Avisa a Axs que el alta sola llegó al tope de vistas previas: un correo por día (`topeDeVistasPrevias`, objeto `tope`, momento el día
 * de Argentina), por más topes que se rechacen. Sin `correoDeAvisosDeAxs` no se manda y queda una línea en el log sin nada de nadie.
 * `req` no puede estar en una transacción.
 */
export async function avisarQueSeLlenoElTope(req: PayloadRequest, deps: DependenciasDeLosCorreos, ahora: Date): Promise<ResultadoDeAvisar | "sinDestinatario"> {
  const para = await correoDeAvisosDeAxs(req);
  if (para === null) {
    req.payload.logger.info("El alta llegó al tope de vistas previas y no hay un correo de avisos de Axs: el aviso no sale.");
    return "sinDestinatario";
  }
  const { vistasPreviasAbiertasMaximas } = await parametrosDeAltas(req);
  return mandarCorreoDelAlta(
    req,
    "topeDeVistasPrevias",
    { objeto: "tope", momento: diaArgentino(ahora), para: [para], valores: { tope: String(vistasPreviasAbiertasMaximas) } },
    deps,
  );
}
