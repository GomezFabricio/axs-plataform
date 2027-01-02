import { NextRequest } from "next/server";
import * as rutaRest from "@/app/(payload)/api/[...slug]/route";
import * as rutaAltasActual from "@/app/api/altas/actual/route";
import * as rutaAltasPaleta from "@/app/api/altas/actual/paleta/route";
import * as rutaAltasPagar from "@/app/api/altas/actual/pagar/route";
import * as rutaAltasTransferencia from "@/app/api/altas/actual/transferencia/route";
import * as rutaAltasEstado from "@/app/api/altas/estado/[referencia]/route";
import * as rutaAltasConsultas from "@/app/api/altas/consultas/route";
import * as rutaAltasDesafio from "@/app/api/altas/desafio/route";
import * as rutaAltasNueva from "@/app/api/altas/nueva/route";
import * as rutaAltasOpciones from "@/app/api/altas/opciones/route";
import * as rutaAltasVistaPrevia from "@/app/api/altas/vista-previa/route";
import * as rutaAltasPanel from "@/app/api/altas/panel/route";
import * as rutaAltasPanelAccion from "@/app/api/altas/panel/[id]/[accion]/route";
import * as rutaAvisosDeMercadoPago from "@/app/api/cobros/avisos/mercado-pago/route";
import * as rutaCotizar from "@/app/api/cobros/cotizar/route";
import * as rutaEstadoDelPago from "@/app/api/cobros/estado/[referencia]/route";
import * as rutaPrecios from "@/app/api/cobros/precios/route";
import * as rutaConfirmarTransferencia from "@/app/api/cobros/panel/transferencias/confirmar/route";
import * as rutaInformarTransferencia from "@/app/api/cobros/panel/transferencias/informar/route";
import * as rutaRechazarTransferencia from "@/app/api/cobros/panel/transferencias/rechazar/route";
import * as rutaPagarAhora from "@/app/api/cobros/panel/pagar/ahora/route";
import * as rutaCambiarElMedio from "@/app/api/cobros/panel/pagar/medio/route";
import * as rutaComprarUnaSeccion from "@/app/api/cobros/panel/pagar/seccion/route";
import * as rutaDarDeBaja from "@/app/api/cobros/panel/baja/route";
import * as rutaDeshacerLaBaja from "@/app/api/cobros/panel/baja/deshacer/route";
import * as rutaArrepentimientoDelPanel from "@/app/api/cobros/panel/arrepentimiento/route";
import * as rutaDescarga from "@/app/api/cobros/panel/descarga/route";
import * as rutaAxsSuscripcion from "@/app/api/cobros/panel/axs/suscripcion/route";
import * as rutaAxsCortesia from "@/app/api/cobros/panel/axs/cortesia/route";
import * as rutaAxsCobro from "@/app/api/cobros/panel/axs/cobro/route";
import * as rutaAxsPlan from "@/app/api/cobros/panel/axs/plan/route";
import * as rutaAxsCancelarPlan from "@/app/api/cobros/panel/axs/plan/cancelar/route";
import * as rutaAxsFactura from "@/app/api/cobros/panel/axs/factura/route";
import * as rutaAxsReembolso from "@/app/api/cobros/panel/axs/reembolso/route";
import * as rutaAxsRevision from "@/app/api/cobros/panel/axs/revision/route";
import * as rutaAxsDisenoEmpezado from "@/app/api/cobros/panel/axs/diseno-empezado/route";
import * as rutaAxsBorrarContenido from "@/app/api/cobros/panel/axs/borrar-contenido/route";
import * as rutaAxsMercadoPago from "@/app/api/cobros/panel/axs/mercado-pago/route";
import * as rutaAxsBorrarMercadoPago from "@/app/api/cobros/panel/axs/mercado-pago/borrar/route";
import * as rutaAbrirVistaPrevia from "@/app/api/sitios/[slug]/abrir-vista-previa/route";
import * as rutaContenido from "@/app/api/sitios/[slug]/contenido/route";
import * as rutaVistaEnVivo from "@/app/api/sitios/[slug]/vista-previa/route";
import { CLAVE_DE_PREFERENCIA_DEL_ESPACIO } from "@/panel/eleccionDelEspacio";
import { obtenerPayloadDeTest } from "./fabricas";
import type { UsuarioDeTest } from "./fabricas";

type Metodo = "GET" | "POST" | "PATCH" | "DELETE";

/** Origen de las peticiones armadas a mano. Los handlers no lo usan para enrutar. */
const ORIGEN = "http://localhost:3001";

/** Inicia sesión con la API local y devuelve el token. Sin `clave`, la de test del usuario. */
export async function iniciarSesion(usuario: UsuarioDeTest, clave?: string): Promise<string> {
  const payload = await obtenerPayloadDeTest();
  const { token } = await payload.login({
    collection: "usuarios",
    data: { email: usuario.email, password: clave ?? usuario.clave },
  });
  if (!token) throw new Error(`El inicio de sesión de ${usuario.email} no devolvió un token`);
  return token;
}

/**
 * Hace una petición HTTP llamando directo al handler de la ruta de Next, sin servidor.
 * `/api/sitios/<slug>/contenido`, `/api/sitios/<slug>/abrir-vista-previa` y `/api/sitios/<slug>/vista-previa`
 * van a su handler, con su `slug`; `/api/cobros/avisos/mercado-pago`, `/api/cobros/precios`, `/api/cobros/cotizar` y las tres de
 * `/api/cobros/panel/transferencias/`, las tres de `/api/cobros/panel/pagar/`, la baja, deshacerla, el arrepentimiento, la descarga del
 * panel y las del panel de Axs (`/api/cobros/panel/axs/`), al suyo; las rutas fijas del formulario del alta
 * (`/api/altas/opciones`, `desafio`, `nueva` y `consultas`), las de la clave del enlace y de la vista (`actual`, `actual/paleta`,
 * `actual/pagar`, `actual/transferencia` y `vista-previa`) y la del estado de la vuelta (`/api/altas/estado/<referencia>`), a la suya; el resto de `/api/*` al de `[...slug]` de Payload (también
 * `/api/altas/<id>`, el REST de la colección: ninguna ruta propia lo usa, D69). Las del panel de Axs para las altas (`/api/altas/panel` y
 * `/api/altas/panel/<id>/<acción>`) van a las suyas.
 * Con `como`, inicia sesión con ese usuario y manda su token; con `token`, manda ese sin iniciar
 * sesión (por ejemplo, el de una sesión ya cerrada).
 */
export async function pedir(
  metodo: Metodo,
  ruta: string, // "/api/medios", "/api/sitios/sabrina/contenido"
  opciones?: {
    como?: UsuarioDeTest; // inicia sesión y manda el token
    token?: string; // manda este token, sin iniciar sesión
    json?: unknown;
    texto?: string; // un cuerpo tal cual, sin armar: por ejemplo, uno que no es JSON
    archivo?: { nombre: string; tipo: string; contenido: Buffer };
    campos?: Record<string, unknown>; // se mandan en "_payload" junto al archivo
    cabeceras?: Record<string, string>;
  },
): Promise<Response> {
  // Los handlers piden Payload con la misma configuración: así comparten la instancia del archivo.
  await obtenerPayloadDeTest();
  const cabeceras = new Headers(opciones?.cabeceras);

  if (opciones?.como && opciones.token !== undefined) throw new Error("pedir recibe `como` o `token`, no los dos");
  const token = opciones?.como ? await iniciarSesion(opciones.como) : opciones?.token;
  if (token !== undefined) cabeceras.set("Authorization", `JWT ${token}`);

  let cuerpo: BodyInit | undefined;
  if (opciones?.archivo) {
    const formulario = new FormData();
    const { nombre, tipo, contenido } = opciones.archivo;
    formulario.append("file", new Blob([new Uint8Array(contenido)], { type: tipo }), nombre);
    formulario.append("_payload", JSON.stringify(opciones.campos ?? {}));
    cuerpo = formulario;
  } else if (opciones?.json !== undefined) {
    cabeceras.set("Content-Type", "application/json");
    cuerpo = JSON.stringify(opciones.json);
  } else if (opciones?.texto !== undefined) {
    cabeceras.set("Content-Type", "application/json");
    cuerpo = opciones.texto;
  }

  const peticion = new NextRequest(new URL(ruta, ORIGEN), {
    method: metodo,
    headers: cabeceras,
    body: cuerpo,
  });
  const { pathname } = peticion.nextUrl;

  // Next le da a esta ruta el `slug` del segmento dinámico; acá se lo arma igual. `sitios/versions/contenido`
  // no existe como ruta de Payload, así que no hay ambigüedad con su API.
  const delContenido = /^\/api\/sitios\/([^/]+)\/contenido$/.exec(pathname);
  if (delContenido) {
    if (metodo !== "GET") throw new Error(`/api/sitios/<slug>/contenido solo atiende GET, no ${metodo}`);
    return rutaContenido.GET(peticion, { params: Promise.resolve({ slug: decodeURIComponent(delContenido[1]!) }) });
  }
  // El botón «Vista previa» del panel: firma el token al hacer clic y redirige al sitio.
  const alAbrir = /^\/api\/sitios\/([^/]+)\/abrir-vista-previa$/.exec(pathname);
  if (alAbrir) {
    if (metodo !== "GET") throw new Error(`/api/sitios/<slug>/abrir-vista-previa solo atiende GET, no ${metodo}`);
    return rutaAbrirVistaPrevia.GET(peticion, { params: Promise.resolve({ slug: decodeURIComponent(alAbrir[1]!) }) });
  }
  // La vista al costado del editor: arma el contenido con lo que se escribe sin guardar.
  const alEscribir = /^\/api\/sitios\/([^/]+)\/vista-previa$/.exec(pathname);
  if (alEscribir) {
    if (metodo !== "POST") throw new Error(`/api/sitios/<slug>/vista-previa solo atiende POST, no ${metodo}`);
    return rutaVistaEnVivo.POST(peticion, { params: Promise.resolve({ slug: decodeURIComponent(alEscribir[1]!) }) });
  }
  // Los avisos de Mercado Pago (diseño de cobros, sección 9): una ruta fija de Next, sin segmentos dinámicos.
  if (pathname === "/api/cobros/avisos/mercado-pago") {
    if (metodo !== "POST") throw new Error(`/api/cobros/avisos/mercado-pago solo atiende POST, no ${metodo}`);
    return rutaAvisosDeMercadoPago.POST(peticion);
  }
  // Los precios públicos y la cotización (sección 19): rutas fijas de Next, sin segmentos dinámicos.
  if (pathname === "/api/cobros/precios") {
    if (metodo !== "GET") throw new Error(`/api/cobros/precios solo atiende GET, no ${metodo}`);
    return rutaPrecios.GET(peticion);
  }
  if (pathname === "/api/cobros/cotizar") {
    if (metodo !== "POST") throw new Error(`/api/cobros/cotizar solo atiende POST, no ${metodo}`);
    return rutaCotizar.POST(peticion);
  }
  // Las transferencias del panel (sección 8.3): rutas fijas de Next, cada una con su acción.
  const deLasTransferencias = { informar: rutaInformarTransferencia, confirmar: rutaConfirmarTransferencia, rechazar: rutaRechazarTransferencia };
  const transferencia = /^\/api\/cobros\/panel\/transferencias\/(informar|confirmar|rechazar)$/.exec(pathname);
  if (transferencia) {
    if (metodo !== "POST") throw new Error(`${pathname} solo atiende POST, no ${metodo}`);
    return deLasTransferencias[transferencia[1] as keyof typeof deLasTransferencias].POST(peticion);
  }
  // Pagar desde el panel (sección 11): rutas fijas de Next, cada una con su acción.
  const deLosPagos = { ahora: rutaPagarAhora, medio: rutaCambiarElMedio, seccion: rutaComprarUnaSeccion };
  const pago = /^\/api\/cobros\/panel\/pagar\/(ahora|medio|seccion)$/.exec(pathname);
  if (pago) {
    if (metodo !== "POST") throw new Error(`${pathname} solo atiende POST, no ${metodo}`);
    return deLosPagos[pago[1] as keyof typeof deLosPagos].POST(peticion);
  }
  // La baja, el arrepentimiento y la descarga del panel (sección 14): rutas fijas de Next, cada una con su acción.
  const deLaBaja = {
    "/api/cobros/panel/baja": rutaDarDeBaja,
    "/api/cobros/panel/baja/deshacer": rutaDeshacerLaBaja,
    "/api/cobros/panel/arrepentimiento": rutaArrepentimientoDelPanel,
  };
  if (Object.hasOwn(deLaBaja, pathname)) {
    if (metodo !== "POST") throw new Error(`${pathname} solo atiende POST, no ${metodo}`);
    return deLaBaja[pathname as keyof typeof deLaBaja].POST(peticion);
  }
  // El panel de Axs (sección 12): rutas fijas de Next, cada una con su acción.
  const deAxs = {
    "/api/cobros/panel/axs/suscripcion": rutaAxsSuscripcion,
    "/api/cobros/panel/axs/cortesia": rutaAxsCortesia,
    "/api/cobros/panel/axs/cobro": rutaAxsCobro,
    "/api/cobros/panel/axs/plan": rutaAxsPlan,
    "/api/cobros/panel/axs/plan/cancelar": rutaAxsCancelarPlan,
    "/api/cobros/panel/axs/factura": rutaAxsFactura,
    "/api/cobros/panel/axs/reembolso": rutaAxsReembolso,
    "/api/cobros/panel/axs/revision": rutaAxsRevision,
    "/api/cobros/panel/axs/diseno-empezado": rutaAxsDisenoEmpezado,
    "/api/cobros/panel/axs/borrar-contenido": rutaAxsBorrarContenido,
    "/api/cobros/panel/axs/mercado-pago": rutaAxsMercadoPago,
    "/api/cobros/panel/axs/mercado-pago/borrar": rutaAxsBorrarMercadoPago,
  };
  if (Object.hasOwn(deAxs, pathname)) {
    if (metodo !== "POST") throw new Error(`${pathname} solo atiende POST, no ${metodo}`);
    return deAxs[pathname as keyof typeof deAxs].POST(peticion);
  }
  if (pathname === "/api/cobros/panel/descarga") {
    if (metodo !== "GET") throw new Error(`/api/cobros/panel/descarga solo atiende GET, no ${metodo}`);
    return rutaDescarga.GET(peticion);
  }
  // El estado de un pago (sección 19): Next le da a la ruta la `referencia` del segmento dinámico; acá se la arma igual.
  const delEstado = /^\/api\/cobros\/estado\/([^/]+)$/.exec(pathname);
  if (delEstado) {
    if (metodo !== "GET") throw new Error(`/api/cobros/estado/<referencia> solo atiende GET, no ${metodo}`);
    return rutaEstadoDelPago.GET(peticion, { params: Promise.resolve({ referencia: decodeURIComponent(delEstado[1]!) }) });
  }
  // El panel de Axs para las altas (tarea 18): «Nueva alta» es una ruta fija y cada acción de la ficha lleva su `id` y su acción en la dirección.
  if (pathname === "/api/altas/panel") {
    if (metodo !== "POST") throw new Error(`/api/altas/panel solo atiende POST, no ${metodo}`);
    return rutaAltasPanel.POST(peticion);
  }
  const deLaFichaDelAlta = /^\/api\/altas\/panel\/([^/]+)\/([^/]+)$/.exec(pathname);
  if (deLaFichaDelAlta) {
    if (metodo !== "POST") throw new Error(`/api/altas/panel/<id>/<acción> solo atiende POST, no ${metodo}`);
    return rutaAltasPanelAccion.POST(peticion, { params: Promise.resolve({ id: decodeURIComponent(deLaFichaDelAlta[1]!), accion: decodeURIComponent(deLaFichaDelAlta[2]!) }) });
  }
  // El formulario público del alta (sección 15): rutas fijas de Next, cada una con su método.
  const delFormularioDelAlta = {
    "/api/altas/opciones": { metodo: "GET", ruta: rutaAltasOpciones.GET },
    "/api/altas/desafio": { metodo: "GET", ruta: rutaAltasDesafio.GET },
    "/api/altas/nueva": { metodo: "POST", ruta: rutaAltasNueva.POST },
    "/api/altas/consultas": { metodo: "POST", ruta: rutaAltasConsultas.POST },
    // Las de la clave del enlace y la vista del borrador (tarea 8): también rutas fijas de Next.
    "/api/altas/actual": { metodo: "GET", ruta: rutaAltasActual.GET },
    "/api/altas/actual/paleta": { metodo: "POST", ruta: rutaAltasPaleta.POST },
    // El pago y la transferencia de la clave del enlace (tarea 10).
    "/api/altas/actual/pagar": { metodo: "POST", ruta: rutaAltasPagar.POST },
    "/api/altas/actual/transferencia": { metodo: "POST", ruta: rutaAltasTransferencia.POST },
    "/api/altas/vista-previa": { metodo: "GET", ruta: rutaAltasVistaPrevia.GET },
  } as const;
  if (Object.hasOwn(delFormularioDelAlta, pathname)) {
    const delAlta = delFormularioDelAlta[pathname as keyof typeof delFormularioDelAlta];
    if (metodo !== delAlta.metodo) throw new Error(`${pathname} solo atiende ${delAlta.metodo}, no ${metodo}`);
    return delAlta.ruta(peticion);
  }
  // El estado de la vuelta del pago (tarea 10): Next le da a la ruta la `referencia` del segmento dinámico; acá se la arma igual.
  const delEstadoDelAlta = /^\/api\/altas\/estado\/([^/]+)$/.exec(pathname);
  if (delEstadoDelAlta) {
    if (metodo !== "GET") throw new Error(`/api/altas/estado/<referencia> solo atiende GET, no ${metodo}`);
    return rutaAltasEstado.GET(peticion, { params: Promise.resolve({ referencia: decodeURIComponent(delEstadoDelAlta[1]!) }) });
  }
  if (!pathname.startsWith("/api/")) throw new Error(`Ruta fuera de la API: ${ruta}`);

  const slug = pathname.slice("/api/".length).split("/").filter(Boolean).map(decodeURIComponent);
  return rutaRest[metodo](peticion, { params: Promise.resolve({ slug }) });
}

/**
 * Guarda el espacio elegido como lo guarda el panel: la preferencia de Payload por REST, con la
 * sesión de esa persona. `valor` va tal cual, aunque no sea un espacio válido.
 */
export async function elegirEspacioDe(usuario: UsuarioDeTest, valor: unknown): Promise<void> {
  const respuesta = await pedir("POST", `/api/payload-preferences/${CLAVE_DE_PREFERENCIA_DEL_ESPACIO}`, {
    como: usuario,
    json: { value: valor },
  });
  if (!respuesta.ok) {
    throw new Error(`Guardar el espacio de ${usuario.email} respondió ${respuesta.status}: ${await respuesta.text()}`);
  }
}
