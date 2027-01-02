import { MOLDES, type ClaveMoldeVigente } from "@axs/cms-client";
import type { PayloadRequest } from "payload";
import { formatAdminURL } from "payload/shared";
import { puede } from "../../permisos/motor";
import { resolverPersona } from "../../permisos/persona";
import type { Persona } from "../../permisos/tipos";
import { direccionDelSitioParaElPanel } from "../../secciones/contrato/armarContenido";
import { SIN_ACCIONES, accionesDelBuscador, comandosDelBuscador, type Comando } from "../buscador";
import { mismoEspacio, type Espacio } from "../eleccionDelEspacio";
import { espacioDeLaPeticion, espaciosDeLaPeticion, preferenciaGuardada, type OpcionDeEspacio } from "../espacio";
import { itemsDelMenu, type ItemDelMenu } from "../menu";
import { nombreVisible } from "../personas";
import { CLAVE_DE_PREFERENCIA_DEL_MENU, leerMenuAchicado } from "../preferencias";
import { idYMoldeDeLosSitiosDeLasClientas, rutaDelEditorDelSitio } from "../sitio";
import type { Sitio } from "../../payload-types";
import { TEXTOS_DEL_PANEL } from "../textos";
import { cantidadDeRevisionesAbiertas } from "./cobros";

/**
 * Lo que el menú lateral calcula en el servidor para cada pedido (tarea 19) y le pasa al componente de
 * cliente: datos ya decididos, sin nada de `payload` adentro. Es presentación: el menú no da ni quita
 * acceso, cada vista y cada colección comprueban el suyo. Lo de cada clienta (nombre, slug, dominio) sale
 * de `espaciosDeLaPeticion`, que solo lee las clientas del alcance de la persona.
 */

const TEXTOS = TEXTOS_DEL_PANEL.axs.menu;

/** Un espacio como lo dibuja el menú: su nombre, lo que dice debajo y la letra de su logo. */
export interface EspacioDelMenu {
  espacio: Espacio;
  nombre: string;
  /**
   * «Plataforma» para Axs; para una clienta, el plan del molde de su sitio («Sitio a medida» o «Sitio genérico»), o nada si no
   * tiene sitio o quien mira no puede verlo.
   */
  detalle: string | null;
  inicial: string;
}

export interface CuentaDelMenu {
  inicial: string;
  nombre: string;
  correo: string;
  rutaDeLaCuenta: string;
  rutaDeSalida: string;
}

export interface DatosDelMenu {
  rutaDelAdmin: string;
  rutaDeLaApi: string;
  /** El espacio en que está la persona; null sin espacio (sin persona, inactiva). */
  actual: EspacioDelMenu | null;
  /** Lo que ofrece el selector, con el actual marcado. Vacío si hay un solo espacio: no hay selector. */
  opciones: (EspacioDelMenu & { actual: boolean })[];
  /** El alta de una clienta, en el selector: solo con selector y con `clientas.crear`. */
  rutaDeNuevaClienta: string | null;
  items: ItemDelMenu[];
  comandos: Comando[];
  /** El nombre de la clienta cuando alguien de Axs está en su espacio: el aviso con «Salir». */
  clientaVisitada: string | null;
  /** Quien tiene la sesión; null sin sesión. Una persona inactiva igual tiene su cuenta, para poder salir. */
  cuenta: CuentaDelMenu | null;
  achicado: boolean;
}

function inicialDe(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase("es");
}

/** Lo que dice debajo del nombre de una clienta: el plan del molde de su sitio (`MOLDES[molde].plan`), o nada sin molde. */
function detalleDelPlan(molde: string | undefined): string | null {
  if (molde === undefined || !Object.hasOwn(MOLDES, molde)) return null;
  return MOLDES[molde as ClaveMoldeVigente].plan === "generico" ? TEXTOS.sitioGenerico : TEXTOS.sitioAMedida;
}

function espacioDelMenu(opcion: OpcionDeEspacio, sitios: ReadonlyMap<number, Pick<Sitio, "molde">>): EspacioDelMenu {
  if (opcion.espacio.tipo === "axs") {
    return { espacio: opcion.espacio, nombre: opcion.nombre, detalle: TEXTOS.plataforma, inicial: TEXTOS_DEL_PANEL.axs.inicial };
  }
  return { espacio: opcion.espacio, nombre: opcion.nombre, detalle: detalleDelPlan(sitios.get(opcion.espacio.clienta)?.molde ?? undefined), inicial: inicialDe(opcion.nombre) };
}

/**
 * Las rutas del sitio de la clienta del espacio: su editor (el documento de `sitios`, si tiene y quien mira
 * puede verlo) y su dirección pública (su dominio o, en un sitio genérico, su subdominio). Quien no tiene `sitio.ver` no lee el sitio, y el
 * menú solo le pide el id y el molde.
 */
function rutasDelSitio(
  rutaDelAdmin: string,
  opcion: OpcionDeEspacio | undefined,
  sitios: ReadonlyMap<number, Pick<Sitio, "id" | "molde">>,
): { rutaDelSitio: string | null; urlDelSitio: string | null } {
  if (!opcion || opcion.espacio.tipo !== "clienta") return { rutaDelSitio: null, urlDelSitio: null };
  const sitio = sitios.get(opcion.espacio.clienta) ?? null;
  return {
    rutaDelSitio: sitio === null ? null : rutaDelEditorDelSitio(rutaDelAdmin, sitio),
    // Sin `sitio.ver` no se lee el sitio y no hay molde: queda el dominio propio, como antes de los genéricos.
    urlDelSitio: direccionDelSitioParaElPanel(opcion, sitio?.molde ?? null),
  };
}

function cuentaDe(req: PayloadRequest): CuentaDelMenu | null {
  const usuario = req.user;
  if (!usuario || typeof usuario.email !== "string") return null;
  const { admin: adminRoute } = req.payload.config.routes;
  const { account, logout } = req.payload.config.admin.routes;
  const nombre = nombreVisible({ nombre: "nombre" in usuario ? (usuario.nombre as string | null | undefined) : null, email: usuario.email });
  return {
    inicial: inicialDe(nombre),
    nombre,
    correo: usuario.email,
    rutaDeLaCuenta: formatAdminURL({ adminRoute, path: account as `/${string}` }),
    rutaDeSalida: formatAdminURL({ adminRoute, path: logout as `/${string}` }),
  };
}

export async function datosDelMenu(req: PayloadRequest): Promise<DatosDelMenu> {
  const { admin: adminRoute, api: apiRoute } = req.payload.config.routes;
  const [persona, espacio, opciones] = await Promise.all([resolverPersona(req), espacioDeLaPeticion(req), espaciosDeLaPeticion(req)]);
  const opcionActual = espacio === null ? undefined : opciones.find((opcion) => mismoEspacio(opcion.espacio, espacio));

  const conSelector = opciones.length > 1;
  // Los sitios de las clientas que el menú nombra (la actual y, con selector, las demás), en una sola lectura. Sin `sitio.ver` no
  // se lee ninguno: no hay ítem del sitio, «Ver el sitio» queda con el dominio propio y debajo del nombre no va el plan.
  const nombradas = (conSelector ? opciones : opcionActual ? [opcionActual] : []).flatMap((opcion) => (opcion.espacio.tipo === "clienta" ? [opcion.espacio.clienta] : []));
  const sitios = persona !== null && puede(persona, "sitio.ver") ? await idYMoldeDeLosSitiosDeLasClientas(req, nombradas) : new Map<number, Pick<Sitio, "id" | "molde">>();

  const rutaDelAdmin = formatAdminURL({ adminRoute, path: "" });
  // El número de «Para revisar»: solo en el espacio Axs y para quien administra los cobros (si no, no se lee nada).
  const revisionesAbiertas =
    espacio?.tipo === "axs" && persona !== null && persona.tipo === "axs" && puede(persona, "cobros.administrar") ? await cantidadDeRevisionesAbiertas(req) : 0;
  const items = itemsDelMenu(persona, { rutaDelAdmin, espacio, revisionesAbiertas, ...rutasDelSitio(rutaDelAdmin, opcionActual, sitios) });
  const comandos = comandosDelBuscador(
    items,
    opciones.map(({ espacio: suyo, nombre }) => ({ espacio: suyo, nombre })),
    espacio,
    persona ? accionesDelBuscador(persona) : SIN_ACCIONES,
  );
  const achicado = req.user ? leerMenuAchicado(await preferenciaGuardada(req, Number(req.user.id), CLAVE_DE_PREFERENCIA_DEL_MENU)) : false;

  return {
    rutaDelAdmin,
    rutaDeLaApi: apiRoute,
    actual: opcionActual ? espacioDelMenu(opcionActual, sitios) : null,
    opciones: conSelector
      ? opciones.map((opcion) => ({ ...espacioDelMenu(opcion, sitios), actual: opcion === opcionActual }))
      : [],
    rutaDeNuevaClienta:
      conSelector && persona && puede(persona, "clientas.crear")
        ? formatAdminURL({ adminRoute, path: "/collections/clientas/create" })
        : null,
    items,
    comandos,
    clientaVisitada: persona?.tipo === "axs" && opcionActual?.espacio.tipo === "clienta" ? opcionActual.nombre : null,
    cuenta: cuentaDe(req),
    achicado,
  };
}
