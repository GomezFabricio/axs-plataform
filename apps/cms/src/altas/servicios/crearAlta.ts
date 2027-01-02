import { randomBytes } from "node:crypto";
import { paletaMasCercana } from "@axs/cms-client/claves";
import type { ClaveDeColor, ClaveMoldeGenerico } from "@axs/cms-client/claves";
import type { PayloadRequest, Where } from "payload";
import { CODIGO_DE_CANDADO_NO_DISPONIBLE, conCandado } from "../../cobros/servicios/candado";
import { nuevaReferencia } from "../../cobros/dominio/dinero";
import { MAXIMO_DE_PERSONAS_INICIAL } from "../../collections/Clientas";
import { parametrosDeAltas } from "../../globals/Parametros";
import type { ParametrosDeAltas } from "../../globals/Parametros";
import { exigir } from "../../permisos/acceso";
import { esActorDeSistema } from "../../permisos/actorDeSistema";
import type { Reloj } from "../../cobros/puertos";
import { huellaDelDesafio } from "../dominio/desafio";
import { direccionDesdeMarca, siguienteDireccion } from "../dominio/direccionDelSitio";
import { ETIQUETA_DE_LA_CLAVE, huellaConEtiqueta } from "../dominio/firma";
import { generacionPara } from "../dominio/generacion";
import { confirmarLaPrueba, reservarLaPrueba, soltarLaPrueba } from "./pruebasGastadas";

/**
 * Crear un alta (diseño del alta con vista previa, secciones 5 y 7; D7, D45, D46, D59, D64, D72 y D77): el cliente, su sitio en borrador
 * con la plantilla de su molde y la fila de `altas`, **todo en una transacción o nada**. Lo llaman las rutas públicas (el origen `sola`,
 * que pasa por los topes) y el panel de Axs (el origen `axs`, que no). No verifica el desafío anti-bots: eso es de la ruta
 * (`verificarSolucion`); acá solo se guarda su huella con índice único y no se deja gastar dos veces.
 *
 * **Los topes se cuentan dentro de la transacción y bajo `altas:tope`** (`tomarOtroCandado` del 5, vía `conCandado`): sin él, dos
 * pedidos a la vez leerían el mismo conteo y pasarían los dos. Es el único candado que toma este servicio: no llama al proveedor ni
 * manda correos, y ningún otro servicio corre adentro (D64; un `conCandado` ocupa una conexión del pool). El origen `axs` no mira los
 * topes y no lo toma: usa como clave la referencia de la alta nueva, que nadie más tiene.
 *
 * **El choque de la dirección** (D77): si otro pedido ganó la misma dirección entre el conteo y el guardado, el índice único del
 * cliente falla y Postgres deja abortada la transacción. El reintento es una transacción nueva entera, con su candado otra vez y la
 * dirección que sigue (`siguienteDireccion`). Con el origen `sola` el candado ya los pone en fila y no se llega a chocar; el choque
 * es del origen `axs` y de un cliente que Axs cree a mano a la vez.
 */

/** El candado de los topes del alta sola (DP7): lo toma toda creación del origen `sola`, dentro de su transacción. */
export const CANDADO_DEL_TOPE_DE_ALTAS = "altas:tope";

/**
 * Cuánto espera una creación del alta sola el candado `altas:tope` si lo tiene otro proceso (`lock_timeout`, D64). Pasado ese tiempo
 * se deshace la transacción y la ruta responde que está ocupado: sin tope, una conexión del pool quedaría esperando a otro proceso.
 */
export const ESPERA_MAXIMA_DEL_TOPE_MS = 5_000;

/** Cuántas veces se intenta guardar una alta cuya dirección se la ganó otro pedido, antes de rendirse. */
const INTENTOS_POR_EL_CHOQUE_DE_LA_DIRECCION = 5;
/** Hasta dónde se busca una dirección libre dentro de un intento (la secuencia `-2` a `-50` y un poco más). */
const MAXIMO_DE_DIRECCIONES_PROBADAS = 60;
const MS_DE_UNA_HORA = 3_600_000;
const MS_DE_UN_DIA = 24 * MS_DE_UNA_HORA;

export interface DatosDelAlta {
  rubro: ClaveMoldeGenerico;
  /** El nombre de la persona. */
  nombre: string;
  /** La marca; en blanco toma el nombre de la persona. */
  marca: string;
  colores: readonly ClaveDeColor[];
  prefiereOscuro: boolean;
  correo?: string;
  whatsapp?: string;
}

/**
 * Quién la pide. `sola` es la persona, con el desafío que resolvió (el texto firmado tal cual lo emitió el servidor: acá se guarda su
 * huella) y la huella de su dirección de confianza (`null` sin `PROXIES_DE_CONFIANZA`: no se cuenta el diario, D45). `axs` es una
 * persona con `altas.administrar` o el sistema, sin barreras.
 */
export type OrigenDelAlta = { origen: "sola"; desafio: string; huellaDeLaDireccion: string | null } | { origen: "axs" };

export interface AltaCreada {
  altaId: number;
  /** La clave del enlace: se entrega una vez y no se guarda, solo su huella. */
  clave: string;
  referencia: string;
  slug: string;
}

/** Cuánto lleva el tope y qué dice la puerta del alta sola. */
export interface CapacidadDelAltaSola {
  estado: "abierta" | "cerrada" | "topeTotal" | "topeDeLaDireccion";
  /** Las vistas previas del origen `sola` vivas sobre el tope (`dificultadPara` la usa, D46). Puede pasar de 1. */
  ocupacion: number;
}

/** Por qué no se creó: cada motivo es una puerta cerrada o una barrera, y no se escribió nada. */
export const MOTIVOS_DE_ALTA_RECHAZADA = ["cerrada", "rubroCerrado", "topeTotal", "topeDeLaDireccion", "desafioUsado", "ocupado"] as const;
export type MotivoDeAltaRechazada = (typeof MOTIVOS_DE_ALTA_RECHAZADA)[number];

/** La marca del rechazo, la misma en todas las copias de este módulo (D86): `instanceof` no sirve entre las copias de un servidor de Next. */
const MARCA_DE_ALTA_RECHAZADA = Symbol.for("axs.altas.altaRechazada");

/** Una alta que no se creó. El texto es para el registro del servidor: lo que ve la persona lo decide la ruta, según el motivo. */
export class AltaRechazada extends Error {
  readonly [MARCA_DE_ALTA_RECHAZADA] = true as const;
  readonly motivo: MotivoDeAltaRechazada;

  constructor(motivo: MotivoDeAltaRechazada) {
    super(`No se creó el alta: ${motivo}.`);
    this.name = "AltaRechazada";
    this.motivo = motivo;
  }
}

/** Es una `AltaRechazada` de cualquier copia de este módulo. */
export function esAltaRechazada(error: unknown): error is AltaRechazada {
  return typeof error === "object" && error !== null && (error as Record<symbol, unknown>)[MARCA_DE_ALTA_RECHAZADA] === true;
}

/** Una clave nueva del alta: 32 bytes al azar en base64url (43 caracteres) y su huella, que es lo único que se guarda. */
export function nuevaClave(secreto: string): { clave: string; huella: string } {
  const clave = randomBytes(32).toString("base64url");
  return { clave, huella: huellaDeLaClave(clave, secreto) };
}

/** La huella de una clave del alta (DP3): lo que se guarda en lugar de la clave. */
export function huellaDeLaClave(clave: string, secreto: string): string {
  return huellaConEtiqueta(clave, secreto, ETIQUETA_DE_LA_CLAVE);
}

/**
 * La fila de las creaciones del alta sola dentro de este proceso. `altas:tope` las pone en fila en la base, pero cada una abriría su
 * transacción (una conexión del pool, de 10) antes de esperarlo: una ráfaga se quedaría con todas y el resto del CMS esperaría una.
 * Con la compuerta pasa de a una: solo la que tiene el turno abre su transacción y toma el candado; las demás esperan en memoria, sin
 * conexión. El estado vive en `globalThis` y no en el módulo: Next arma cada ruta y cada página del panel con su propia copia de los
 * módulos (D86), y con una compuerta por copia no habría fila.
 */
const CLAVE_DE_LA_COMPUERTA_DEL_TOPE = Symbol.for("axs.altas.compuertaDelTope");

/**
 * Cuántas creaciones del alta sola caben a la vez en la compuerta de un proceso: la que tiene el turno y las que esperan atrás. La
 * novena y las siguientes se rechazan al llegar con `AltaRechazada("ocupado")`, sin abrir transacción ni tomar una conexión: la fila
 * es de memoria, pero cada pedido que espera retiene su petición y su conexión HTTP, y sin un máximo una ráfaga sostenida las
 * apilaría sin límite. Con la espera máxima del candado (`ESPERA_MAXIMA_DEL_TOPE_MS`), una persona real espera como mucho unos
 * segundos por turno: ocho es holgado para ella y chico para un ataque.
 */
export const MAXIMO_EN_LA_COMPUERTA_DEL_TOPE = 8;

interface CompuertaDelTope {
  /** Se cumple cuando termina la última creación que entró: la que llega se engancha atrás. Nunca se rechaza. */
  ultima: Promise<void>;
  /** Cuántas hay adentro ahora: la que tiene el turno y las que esperan. Sube al entrar y baja al terminar, falle o no. */
  adentro: number;
}

function compuertaDelTope(): CompuertaDelTope {
  const global = globalThis as { [CLAVE_DE_LA_COMPUERTA_DEL_TOPE]?: CompuertaDelTope };
  return (global[CLAVE_DE_LA_COMPUERTA_DEL_TOPE] ??= { ultima: Promise.resolve(), adentro: 0 });
}

/**
 * Corre `trabajo` cuando le toca, de a una por proceso y en el orden en que llegaron; el turno se suelta aunque falle. Si ya hay
 * `MAXIMO_EN_LA_COMPUERTA_DEL_TOPE` adentro, rechaza de inmediato con `ocupado`, sin correr nada.
 */
async function enLaCompuertaDelTope<T>(trabajo: () => Promise<T>): Promise<T> {
  const compuerta = compuertaDelTope();
  // Una compuerta que dejó una copia anterior del módulo puede no traer el contador.
  compuerta.adentro ??= 0;
  if (compuerta.adentro >= MAXIMO_EN_LA_COMPUERTA_DEL_TOPE) throw new AltaRechazada("ocupado");
  compuerta.adentro += 1;
  const anterior = compuerta.ultima;
  let soltar!: () => void;
  compuerta.ultima = new Promise<void>((resolver) => {
    soltar = resolver;
  });
  try {
    await anterior;
    return await trabajo();
  } finally {
    compuerta.adentro -= 1;
    soltar();
  }
}

/** ¿Es el error de un `lock_timeout` vencido? Mira el error y sus causas (el adaptador envuelve el de Postgres). */
function esEsperaVencida(error: unknown): boolean {
  for (let actual: unknown = error, vueltas = 0; typeof actual === "object" && actual !== null && vueltas < 5; vueltas++) {
    if ((actual as { code?: unknown }).code === CODIGO_DE_CANDADO_NO_DISPONIBLE) return true;
    actual = (actual as { cause?: unknown }).cause;
  }
  return false;
}

const RELOJ_DEL_SISTEMA: Reloj = { ahora: () => new Date() };

async function contar(req: PayloadRequest, collection: "altas" | "clientas", where: Where): Promise<number> {
  // Directo a la base: las huellas tienen lectura cerrada para toda API, y acá se filtra por ellas. Con la petición, en su transacción.
  return (await req.payload.db.count({ collection, where, req })).totalDocs;
}

/** Cuántas vistas previas del origen `sola` siguen vivas: sin pagar y con el enlace vigente. Las de Axs no cuentan (D59). */
async function vistasPreviasVivas(req: PayloadRequest, ahora: Date): Promise<number> {
  return contar(req, "altas", {
    and: [{ origen: { equals: "sola" } }, { estado: { in: ["vistaPrevia", "pagando"] } }, { venceEl: { greater_than: ahora.toISOString() } }],
  });
}

/** Cuántas altas (no consultas) pidió esa dirección en las últimas 24 horas. */
async function altasDeLaDireccionEnElDia(req: PayloadRequest, huella: string, ahora: Date): Promise<number> {
  return contar(req, "altas", {
    and: [
      { huellaDeLaDireccion: { equals: huella } },
      { createdAt: { greater_than_equal: new Date(ahora.getTime() - MS_DE_UN_DIA).toISOString() } },
      { estado: { not_in: ["consulta", "contactada"] } },
    ],
  });
}

async function leerLaCapacidad(req: PayloadRequest, parametros: ParametrosDeAltas, huellaDeLaDireccion: string | null, ahora: Date): Promise<CapacidadDelAltaSola> {
  const vivas = await vistasPreviasVivas(req, ahora);
  const ocupacion = vivas / parametros.vistasPreviasAbiertasMaximas;
  if (!parametros.altaSolaAbierta) return { estado: "cerrada", ocupacion };
  if (vivas >= parametros.vistasPreviasAbiertasMaximas) return { estado: "topeTotal", ocupacion };
  // Sin huella (sin `PROXIES_DE_CONFIANZA`) no hay diario: una dirección que es la de todos no limitaría a nadie (D45).
  if (huellaDeLaDireccion !== null && (await altasDeLaDireccionEnElDia(req, huellaDeLaDireccion, ahora)) >= parametros.altasPorDireccionPorDia) {
    return { estado: "topeDeLaDireccion", ocupacion };
  }
  return { estado: "abierta", ocupacion };
}

/**
 * Qué dice la puerta del alta sola para esa dirección y cuánto del tope hay ocupado. Lo lee la ruta del desafío, para subir la
 * dificultad con la ocupación (D46), y la de las opciones, para pasar a la consulta. Solo lee: no toma el candado de los topes, así
 * que no es una reserva; el que decide es `crearAlta`, adentro de su transacción.
 */
export async function capacidadDelAltaSola(req: PayloadRequest, huellaDeLaDireccion: string | null, ahora: Date): Promise<CapacidadDelAltaSola> {
  return leerLaCapacidad(req, await parametrosDeAltas(req), huellaDeLaDireccion, ahora);
}

/** Qué campos rechazó el índice único: el `ValidationError` de Payload que arma `handleUpsertError`, de cualquier copia del módulo. */
export function camposDelChoque(error: unknown): string[] {
  if (typeof error !== "object" || error === null || (error as { name?: unknown }).name !== "ValidationError") return [];
  const errores = (error as { data?: { errors?: Array<{ path?: unknown }> } }).data?.errors ?? [];
  return errores.map((fila) => fila.path).filter((ruta): ruta is string => typeof ruta === "string");
}

function personaQuePide(req: PayloadRequest): number | undefined {
  if (esActorDeSistema(req.user)) return undefined;
  const id = (req.user as { id?: unknown } | null | undefined)?.id;
  return typeof id === "number" ? id : undefined;
}

/**
 * Lo que se hace adentro de la transacción: los topes, el cliente, el sitio y el alta. `ultimaDireccion` anota la que se intentó, por
 * si hay que seguir con la siguiente en otra transacción.
 */
async function crearEnLaTransaccion(
  req: PayloadRequest,
  datos: DatosDelAlta,
  origen: OrigenDelAlta,
  entrega: { clave: string; huellaDeLaClave: string; referencia: string; ahora: Date; creadaPor: number | undefined; direccionDesde: string | undefined },
  anotarDireccion: (slug: string) => void,
): Promise<AltaCreada> {
  const parametros = await parametrosDeAltas(req);
  const huellaDeLaDireccion = origen.origen === "sola" ? origen.huellaDeLaDireccion : null;
  const huellaDelDesafioGastado = origen.origen === "sola" ? huellaDelDesafio(origen.desafio) : null;

  if (origen.origen === "sola") {
    if ((await contar(req, "altas", { huellaDelDesafio: { equals: huellaDelDesafioGastado } })) > 0) throw new AltaRechazada("desafioUsado");
    const capacidad = await leerLaCapacidad(req, parametros, huellaDeLaDireccion, entrega.ahora);
    if (capacidad.estado === "cerrada") throw new AltaRechazada("cerrada");
    if (!parametros.rubrosAbiertos.includes(datos.rubro)) throw new AltaRechazada("rubroCerrado");
    if (capacidad.estado !== "abierta") throw new AltaRechazada(capacidad.estado);
  }

  const { nombreDelSitio, generacion } = generacionPara[datos.rubro]({ nombre: datos.nombre, marca: datos.marca });
  const tomada = async (slug: string): Promise<boolean> => (await contar(req, "clientas", { slug: { equals: slug } })) > 0;
  let slug: string;
  if (entrega.direccionDesde === undefined) {
    slug = await direccionDesdeMarca(generacion.marca, datos.nombre, tomada);
  } else {
    slug = entrega.direccionDesde;
    for (let probadas = 0; probadas < MAXIMO_DE_DIRECCIONES_PROBADAS && (await tomada(slug)); probadas++) slug = siguienteDireccion(slug);
  }
  anotarDireccion(slug);

  const clienta = await req.payload.create({
    collection: "clientas",
    data: { nombre: generacion.marca, slug, estaActiva: true, enAlta: true, maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL },
    depth: 0,
    overrideAccess: true,
    req,
  });
  const sitio = await req.payload.create({
    collection: "sitios",
    data: {
      clienta: clienta.id,
      molde: datos.rubro,
      nombre: nombreDelSitio,
      paleta: paletaMasCercana(datos.rubro, datos.colores, datos.prefiereOscuro),
      generacion,
    } as never,
    // El sitio nace en borrador: no se publica mientras tenga texto de ejemplo, y sin suscripción no sale al público.
    draft: true,
    depth: 0,
    overrideAccess: true,
    req,
  });
  const vencimiento = origen.origen === "sola" ? new Date(entrega.ahora.getTime() + parametros.horasDeUnaVistaPreviaNoReabierta * MS_DE_UNA_HORA) : null;
  const alta = await req.payload.create({
    collection: "altas",
    data: {
      referencia: entrega.referencia,
      huellaDeLaClave: entrega.huellaDeLaClave,
      ...(huellaDelDesafioGastado === null ? {} : { huellaDelDesafio: huellaDelDesafioGastado }),
      ...(huellaDeLaDireccion === null ? {} : { huellaDeLaDireccion }),
      origen: origen.origen,
      plan: "generico",
      estado: "vistaPrevia",
      rubro: datos.rubro,
      nombre: datos.nombre,
      marca: datos.marca,
      colores: [...datos.colores],
      prefiereOscuro: datos.prefiereOscuro,
      ...(datos.correo === undefined ? {} : { correo: datos.correo }),
      // El WhatsApp es de las consultas y del alta de Axs (diseño, sección 6): el alta sola no lo guarda, aunque llegue.
      ...(datos.whatsapp === undefined || origen.origen === "sola" ? {} : { whatsapp: datos.whatsapp }),
      clienta: clienta.id,
      sitio: sitio.id,
      ...(vencimiento === null ? {} : { venceEl: vencimiento.toISOString() }),
      ...(entrega.creadaPor === undefined ? {} : { creadaPor: entrega.creadaPor }),
      // La hora de quien la pide, no la de la máquina: el diario cuenta desde acá.
      createdAt: entrega.ahora.toISOString(),
    },
    depth: 0,
    overrideAccess: true,
    req,
  });
  return { altaId: alta.id, clave: entrega.clave, referencia: entrega.referencia, slug };
}

/**
 * Crea un alta con su cliente y su sitio generado, o nada. El origen `axs` lo opera una persona con `altas.administrar` o el
 * sistema; el `sola`, la ruta pública (que arma una petición de sistema y hace antes las barreras anti-bots). Lanza `AltaRechazada`
 * con el motivo si una puerta o un tope lo impide; cualquier otro error deshace todo y sube.
 */
export async function crearAlta(
  req: PayloadRequest,
  datos: DatosDelAlta,
  origen: OrigenDelAlta,
  deps?: { reloj?: Reloj; esperaDelTopeMs?: number },
): Promise<AltaCreada> {
  if (origen.origen === "axs" && !esActorDeSistema(req.user)) await exigir(req, "altas.administrar");
  const ahora = (deps?.reloj ?? RELOJ_DEL_SISTEMA).ahora();
  const { clave, huella } = nuevaClave(req.payload.secret);
  const referencia = nuevaReferencia();
  const creadaPor = origen.origen === "axs" ? personaQuePide(req) : undefined;
  // El que toma el candado de los topes es el alta sola; el de Axs toma uno que es solo suyo.
  const candado = origen.origen === "sola" ? CANDADO_DEL_TOPE_DE_ALTAS : referencia;

  // La prueba se reserva antes de hacer nada (D60): otro pedido con la misma, a la vez, la encuentra reservada y no la acepta, aunque lo
  // que éste escribe todavía no se vea en la base. Se suelta si no se creó nada (un tope, un error, una transacción deshecha).
  const huellaDeLaPrueba = origen.origen === "sola" ? huellaDelDesafio(origen.desafio) : null;
  if (huellaDeLaPrueba !== null && !reservarLaPrueba(huellaDeLaPrueba, ahora)) throw new AltaRechazada("desafioUsado");
  let confirmada = false;
  try {
    let direccionIntentada: string | undefined;
    let direccionDesde: string | undefined;
    for (let intento = 1; ; intento++) {
      try {
        const enLaTransaccion = () =>
          conCandado(
            req.payload,
            candado,
            (transaccion) =>
              crearEnLaTransaccion(transaccion, datos, origen, { clave, huellaDeLaClave: huella, referencia, ahora, creadaPor, direccionDesde }, (slug) => {
                direccionIntentada = slug;
              }),
            origen.origen === "sola" ? { esperaMaximaMs: deps?.esperaDelTopeMs ?? ESPERA_MAXIMA_DEL_TOPE_MS } : undefined,
          );
        // El alta sola pasa de a una por la compuerta (sin conexión mientras espera su turno); la de Axs no comparte candado y no hace fila.
        const creada = await (origen.origen === "sola" ? enLaCompuertaDelTope(enLaTransaccion) : enLaTransaccion());
        // Confirmada: la prueba queda gastada también para reabrir una vista previa o dejar una consulta (D60).
        if (huellaDeLaPrueba !== null) confirmarLaPrueba(huellaDeLaPrueba, ahora);
        confirmada = true;
        return creada;
      } catch (error) {
        // Otro proceso tuvo `altas:tope` más que la espera máxima: nada se escribió y la ruta pide volver a probar en un rato.
        if (origen.origen === "sola" && esEsperaVencida(error)) throw new AltaRechazada("ocupado");
        const campos = camposDelChoque(error);
        // Otro pedido gastó el mismo desafío entre la lectura y el guardado: es el mismo rechazo.
        if (origen.origen === "sola" && campos.includes("huellaDelDesafio")) throw new AltaRechazada("desafioUsado");
        if (!campos.includes("slug") || direccionIntentada === undefined || intento >= INTENTOS_POR_EL_CHOQUE_DE_LA_DIRECCION) throw error;
        direccionDesde = siguienteDireccion(direccionIntentada);
      }
    }
  } finally {
    if (huellaDeLaPrueba !== null && !confirmada) soltarLaPrueba(huellaDeLaPrueba, ahora);
  }
}
