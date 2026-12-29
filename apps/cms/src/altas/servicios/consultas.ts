import type { ClaveDePlan } from "@axs/cms-client/claves";
import type { PayloadRequest, Where } from "payload";
import { conCandado } from "../../cobros/servicios/candado";
import { nuevaReferencia } from "../../cobros/dominio/dinero";
import { finDelDiaArgentino } from "../../cobros/dominio/periodos";
import { correoDeAvisosDeAxs, parametrosDeAltas } from "../../globals/Parametros";
import type { DependenciasDeLosCorreos } from "../../cobros/servicios/avisar";
import { VALOR_DE_UNA_MARCA_SIN_DATO } from "../textos";
import { AltaRechazada, camposDelChoque } from "./crearAlta";
import { enlaceDeLaFichaDelAlta, mandarCorreoDelAlta } from "./correos";
import { confirmarLaPrueba, reservarLaPrueba, soltarLaPrueba } from "./pruebasGastadas";

/**
 * Las consultas (diseño del alta con vista previa, secciones 6, 7 y 18; D59): lo que deja la persona del plan a medida, o la del
 * genérico cuando el alta sola está cerrada o llegó al tope. Es una fila de `altas` en estado `consulta`, sin cliente, sin sitio y sin
 * clave: Axs la ve en «Consultas» y le llega por correo, y se conversa. Tiene las mismas barreras anti-bots que el alta (la ruta
 * verifica el desafío y la trampa antes de llamar acá) y su propio diario por dirección.
 *
 * - **El diario** cuenta las consultas de esa dirección en las últimas 24 horas (`altas.consultasPorDireccionPorDia`) por la huella de
 *   la dirección, y se juzga bajo un candado por huella: dos consultas a la vez de la misma dirección no pasan las dos. Sin huella
 *   (sin `PROXIES_DE_CONFIANZA`) no hay diario (D45).
 * - **Un desafío vale una vez**, también entre una consulta y un alta: la huella se guarda en la misma columna única.
 * - **El correo `consultaRecibida`** sale a `correoDeAvisosDeAxs` solo mientras la consulta no pase de `altas.consultasPorDiaSinAgrupar`
 *   en el día de Argentina; las siguientes no salen una por una: quedan para `consultasDelDia` (una vez por día, tarea 12).
 */

const MS_DE_UN_DIA = 24 * 3_600_000;

export interface DatosDeLaConsulta {
  plan: ClaveDePlan;
  nombre: string;
  marca?: string;
  rubroLibre?: string;
  correo: string;
  whatsapp?: string;
  mensaje?: string;
}

export interface ConsultaGuardada {
  altaId: number;
  /** La referencia de la fila (no es un secreto: nunca lleva datos personales). */
  referencia: string;
  /** Cuántas consultas lleva el día de Argentina de `ahora`, contando esta. */
  delDia: number;
}

/** Las filas que son consultas: las de estado `consulta` o `contactada`, y las del plan a medida aunque Axs las haya descartado. */
export const SON_CONSULTAS: Where = {
  or: [{ plan: { equals: "aMedida" } }, { estado: { in: ["consulta", "contactada"] } }],
};

async function contar(req: PayloadRequest, where: Where): Promise<number> {
  // Directo a la base: las huellas tienen lectura cerrada para toda API, y acá se filtra por ellas. Con la petición, en su transacción.
  return (await req.payload.db.count({ collection: "altas", where, req })).totalDocs;
}

/** El primer instante del día de Argentina de `ahora`. */
export function inicioDelDiaArgentino(ahora: Date): Date {
  return new Date(finDelDiaArgentino(ahora).getTime() + 1 - MS_DE_UN_DIA);
}

/**
 * Guarda una consulta y dice cuántas lleva el día. `huellaDelDesafioGastado` es el SHA-256 del desafío que resolvió (`huellaDelDesafio`
 * de `dominio/desafio.ts`: ya viene resumido, acá no se vuelve a resumir) y `huellaDeLaDireccion`, la de su dirección de confianza o
 * `null`. Lanza `AltaRechazada("desafioUsado")` si el desafío ya se gastó y `AltaRechazada("topeDeLaDireccion")` si esa dirección ya dejó
 * las consultas del día; cualquier otro error deshace todo y sube. No manda correos: eso lo hace `avisarDeLaConsulta`, después.
 */
export async function guardarConsulta(
  req: PayloadRequest,
  datos: DatosDeLaConsulta,
  huellaDelDesafioGastado: string,
  huellaDeLaDireccion: string | null,
  ahora: Date = new Date(),
): Promise<ConsultaGuardada> {
  const guardar = async (transaccion: PayloadRequest): Promise<ConsultaGuardada> => {
    const { consultasPorDireccionPorDia } = await parametrosDeAltas(transaccion);
    if ((await contar(transaccion, { huellaDelDesafio: { equals: huellaDelDesafioGastado } })) > 0) throw new AltaRechazada("desafioUsado");
    if (huellaDeLaDireccion !== null) {
      const delaDireccion = await contar(transaccion, {
        and: [
          { huellaDeLaDireccion: { equals: huellaDeLaDireccion } },
          { createdAt: { greater_than_equal: new Date(ahora.getTime() - MS_DE_UN_DIA).toISOString() } },
          SON_CONSULTAS,
        ],
      });
      if (delaDireccion >= consultasPorDireccionPorDia) throw new AltaRechazada("topeDeLaDireccion");
    }
    const fila = await transaccion.payload.create({
      collection: "altas",
      data: {
        referencia: nuevaReferencia(),
        huellaDelDesafio: huellaDelDesafioGastado,
        ...(huellaDeLaDireccion === null ? {} : { huellaDeLaDireccion }),
        origen: "sola",
        plan: datos.plan,
        estado: "consulta",
        nombre: datos.nombre,
        ...(datos.marca === undefined ? {} : { marca: datos.marca }),
        ...(datos.rubroLibre === undefined || datos.rubroLibre === "" ? {} : { rubroLibre: datos.rubroLibre }),
        correo: datos.correo,
        ...(datos.whatsapp === undefined || datos.whatsapp === "" ? {} : { whatsapp: datos.whatsapp }),
        ...(datos.mensaje === undefined || datos.mensaje === "" ? {} : { mensaje: datos.mensaje }),
        // La hora de quien la pide, no la de la máquina: el diario cuenta desde acá.
        createdAt: ahora.toISOString(),
      },
      depth: 0,
      overrideAccess: true,
      req: transaccion,
    });
    const delDia = await contar(transaccion, {
      and: [{ createdAt: { greater_than_equal: inicioDelDiaArgentino(ahora).toISOString() } }, SON_CONSULTAS],
    });
    return { altaId: fila.id, referencia: fila.referencia, delDia };
  };

  // La prueba se reserva antes de hacer nada (D60): otro pedido con la misma, a la vez, la encuentra reservada y no la acepta, aunque lo
  // que éste escribe todavía no se vea en la base. Se suelta si no se guardó nada (un tope, un error, una transacción deshecha).
  if (!reservarLaPrueba(huellaDelDesafioGastado, ahora)) throw new AltaRechazada("desafioUsado");
  let confirmada = false;
  try {
    // Con dirección, el candado es el de esa huella: dos consultas a la vez de la misma dirección se ponen en fila y la segunda ve a la
    // primera. Sin dirección no hay diario que cuidar: el índice único del desafío alcanza.
    const guardada =
      huellaDeLaDireccion === null
        ? await conCandado(req.payload, `altas:consulta:${huellaDelDesafioGastado}`, guardar)
        : await conCandado(req.payload, `altas:consultas:${huellaDeLaDireccion}`, guardar);
    // Confirmada: la prueba queda gastada también para reabrir una vista previa o crear un alta (D60).
    confirmarLaPrueba(huellaDelDesafioGastado, ahora);
    confirmada = true;
    return guardada;
  } catch (error) {
    // Otro pedido gastó el mismo desafío entre la lectura y el guardado: es el mismo rechazo.
    if (camposDelChoque(error).includes("huellaDelDesafio")) throw new AltaRechazada("desafioUsado");
    throw error;
  } finally {
    if (!confirmada) soltarLaPrueba(huellaDelDesafioGastado, ahora);
  }
}

/**
 * Avisa a Axs de una consulta, **fuera de toda transacción**: `consultaRecibida` a `correoDeAvisosDeAxs`, una vez por consulta, salvo que
 * pase de `altas.consultasPorDiaSinAgrupar` en el día (ahí queda para `consultasDelDia`). Sin ese correo, o pasada la cuota, no manda y
 * devuelve por qué; la consulta ya quedó guardada.
 */
export async function avisarDeLaConsulta(
  req: PayloadRequest,
  consulta: ConsultaGuardada,
  datos: DatosDeLaConsulta,
  deps: DependenciasDeLosCorreos,
): Promise<"enviado" | "yaEnviado" | "falloElEnvio" | "agrupada" | "sinDestinatario"> {
  const { consultasPorDiaSinAgrupar } = await parametrosDeAltas(req);
  if (consulta.delDia > consultasPorDiaSinAgrupar) return "agrupada";
  const para = await correoDeAvisosDeAxs(req);
  if (para === null) {
    req.payload.logger.info("Llegó una consulta y no hay un correo de avisos de Axs: el aviso no sale.");
    return "sinDestinatario";
  }
  const sinDato = (valor: string | undefined): string => (valor === undefined || valor.trim() === "" ? VALOR_DE_UNA_MARCA_SIN_DATO : valor);
  return mandarCorreoDelAlta(
    req,
    "consultaRecibida",
    {
      objeto: `alta:${consulta.altaId}`,
      momento: "recibida",
      para: [para],
      valores: {
        nombre: datos.nombre,
        marca: sinDato(datos.marca),
        rubro: sinDato(datos.rubroLibre),
        correo: datos.correo,
        whatsapp: sinDato(datos.whatsapp),
        mensaje: sinDato(datos.mensaje),
        ficha: enlaceDeLaFichaDelAlta(req.payload, consulta.altaId),
      },
    },
    deps,
  );
}
