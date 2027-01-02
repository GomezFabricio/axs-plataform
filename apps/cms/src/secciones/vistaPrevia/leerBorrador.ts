import { createLocalReq, Forbidden } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { AjustesSchema, CLAVES_DE_ESTILO, CLAVES_DE_PALETA, SeccionSchema, type Ajustes, type ContenidoDeSitio, type Seccion } from "@axs/cms-client";
import type { Sitio } from "../../payload-types";
import { ACTOR_DE_SISTEMA } from "../../permisos/actorDeSistema";
import { idDeRelacion, resolverPersona } from "../../permisos/persona";
import { lugaresParaLasSecciones } from "../lugaresDelArmado";
import { anclasDelSitio, productosParaLasSecciones } from "../productosDelSitio";
import { BLOQUES, MAPEADORES } from "../bloques";
import { armarContenidoDeSitio, bloquesQueSeMuestran, type ContextoDeArmado } from "../contrato/armarContenido";
import { elSitioOcultaLoQueNoTienePrecio } from "../contrato/productos";
import { etiquetaDe, moldeDe } from "../reglas/cadaGuardado";
import { advertenciasParaLaPersona, armarContextoDePublicacion, contextoParaLaPersona } from "../reglas/contexto";
import { puedeVerElSitioDe } from "./acceso";
import { camposDeArriba } from "../reglas/recorrer";
import { avisosDeArchivosAjenos, avisosDeVistaPrevia, etiquetaDelCampo } from "./avisos";
import { aplicarLaOfertaDelMolde, datosParaLaVistaEnVivo, listasVaciasComoListas, poblarArchivosDeLaClienta } from "./enVivo";
import { leerTokenDeVistaPrevia, type DatosDelToken } from "./token";

/**
 * Lo que da leer el borrador de un sitio con un token de vista previa: el contenido (con sus avisos) o que el token no
 * vale (por cualquier razón, sin decir cuál).
 */
export type LecturaDeLaVistaPrevia = { estado: "encontrado"; contenido: ContenidoDeSitio } | { estado: "noValida" };

const NO_VALIDA: LecturaDeLaVistaPrevia = { estado: "noValida" };

type Clienta = Parameters<typeof armarContenidoDeSitio>[1];

/** Lo que hace falta para armar la vista previa de quien trae un token que valió: su petición, el cliente y el sitio. */
export interface SitioDeLaVistaPrevia {
  /** La petición de la persona del token: con ella se lee con su acceso. */
  req: PayloadRequest;
  clienta: Clienta;
  sitio: Sitio;
}

/**
 * Lo que el token permite ver, decidido de nuevo cada vez que se usa (DP14): el sitio del token es el del `slug`; la
 * persona existe, no tiene la marca de la contraseña provisoria (con ella `resolverPersona` da `null`) y sigue pudiendo
 * `sitio.ver` sobre el cliente del sitio. Es lo que comparten la vista previa de la pestaña (`leerContenidoDeVistaPrevia`)
 * y la vista al costado del editor (`POST /vista-previa`): las dos abren con las mismas reglas. Cualquier falla es
 * `null`: quien pregunta no se entera de qué falló ni de si el sitio existe.
 *
 * El sitio se lee **con el acceso de esa persona** (`overrideAccess: false`, con su petición), nunca con el del sistema:
 * lo que ella no puede leer no se muestra. Es una segunda barrera aparte de la comprobación de arriba. Lo único que se
 * lee sin acceso es lo mínimo para saber de quién es el token: el cliente por su `slug` (su identificador público) y la
 * persona por su id.
 *
 * `depth` es cuántos niveles de archivos se pueblan: la pestaña los lee con el acceso de la persona (`1`); la vista al
 * costado los busca ella misma, uno por uno y solo del cliente (`0`).
 */
export async function sitioDeLaVistaPrevia(payload: Payload, slug: string, datos: DatosDelToken, depth: 0 | 1): Promise<SitioDeLaVistaPrevia | null> {
  const clientas = await payload.find({
    collection: "clientas",
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const clienta = clientas.docs[0];
  if (!clienta) return null;

  const usuario = await payload.findByID({ collection: "usuarios", id: datos.persona, depth: 0, overrideAccess: true, disableErrors: true });
  if (!usuario) return null;
  // La petición de esa persona: `collection` en el usuario es lo que Payload le pone al de una sesión.
  const req = await createLocalReq({ user: { ...usuario, collection: "usuarios" } }, payload);

  // Con la marca de la contraseña provisoria `resolverPersona` da `null` (D8 del panel): no hay persona, nadie ve nada.
  if (!puedeVerElSitioDe(await resolverPersona(req), clienta.id)) return null;

  let sitios;
  try {
    sitios = await payload.find({
      collection: "sitios",
      where: { and: [{ id: { equals: datos.sitio } }, { clienta: { equals: clienta.id } }] },
      draft: true,
      limit: 1,
      pagination: false,
      depth,
      overrideAccess: false,
      req,
    });
  } catch (error) {
    // La regla de lectura niega con un error, no con una lista vacía: para quien pregunta es lo mismo que cualquier otro rechazo.
    if (error instanceof Forbidden) return null;
    throw error;
  }
  const sitio = sitios.docs[0];
  if (!sitio || idDeRelacion(sitio.clienta) !== clienta.id) return null;
  return { req, clienta, sitio };
}

/**
 * El último borrador de un sitio, en la forma del contrato, para quien trae un token de vista previa del CMS
 * (sección 10 del diseño, DP14, DP21). La firma y el vencimiento valen y el resto se decide en `sitioDeLaVistaPrevia`;
 * cualquier falla es lo mismo (`noValida`).
 *
 * Muestra el borrador tal cual: las secciones que no cumplen su esquema quedan afuera y se nombran en `avisos`, junto
 * con lo que impediría publicar. Un grupo de ajustes que el contrato no admite todavía sale con un valor de reemplazo
 * y un aviso: la vista previa se ve siempre que el token valga, nunca cae a otra cosa.
 */
export async function leerContenidoDeVistaPrevia(
  payload: Payload,
  slug: string,
  token: string,
  ahora: Date,
): Promise<LecturaDeLaVistaPrevia> {
  const datos = leerTokenDeVistaPrevia(token, payload.secret, ahora);
  if (datos === null) return NO_VALIDA;
  const acceso = await sitioDeLaVistaPrevia(payload, slug, datos, 1);
  if (acceso === null) return NO_VALIDA;
  const productos = await productosParaLasSecciones(acceso.req, { clienta: acceso.clienta.id }, bloquesQueSeMuestran(acceso.sitio), { publico: false });
  const anclas = productos.length === 0 ? undefined : await anclasDelSitio(acceso.req, { clienta: acceso.clienta.id, molde: acceso.sitio.molde });
  return { estado: "encontrado", contenido: await armarVistaPrevia(payload, acceso.req, acceso.sitio, acceso.clienta, ahora, productos, anclas) };
}

/**
 * El contenido de la vista al costado del editor: lo guardado con encima lo que la persona tiene escrito sin guardar
 * (`enviados`, tal como lo manda el formulario del panel). El navegador no es de fiar (Foco 6): de lo enviado entran
 * solo ajustes y secciones, el cliente y el molde son los guardados, lo que el molde no ofrece (paleta, estilo, tipo o
 * variante) no llega al sitio y los archivos son solo los del cliente del sitio que la persona puede leer; cada cosa que
 * queda afuera se nombra en `avisos`. Los productos son los del cliente del sitio leído de la base: los ids que manda el
 * navegador (los destacados) solo eligen entre ellos. No escribe nada.
 */
export async function armarContenidoEnVivo(payload: Payload, acceso: SitioDeLaVistaPrevia, enviados: unknown, ahora: Date): Promise<ContenidoDeSitio> {
  const { req, clienta, sitio } = acceso;
  const enviadosComoListas = listasVaciasComoListas(datosParaLaVistaEnVivo(sitio, enviados), payload.collections["sitios"].config.fields, BLOQUES);
  const { datos: delMolde, avisos: avisosDelMolde } = aplicarLaOfertaDelMolde(enviadosComoListas, sitio);
  const { datos, afuera } = await poblarArchivosDeLaClienta(delMolde, clienta.id, req);
  const productos = await productosParaLasSecciones(req, { clienta: clienta.id }, bloquesQueSeMuestran(datos), { publico: false });
  const anclas = productos.length === 0 ? undefined : await anclasDelSitio(req, { clienta: clienta.id, molde: sitio.molde });
  // Los archivos que quedaron afuera se avisan junto con lo que impediría publicar, con lo que diría el rechazo (D79 del expediente del molde de marca personal).
  return armarVistaPrevia(payload, req, datos, clienta, ahora, productos, anclas, avisosDelMolde, afuera);
}

/**
 * El borrador de un sitio de un alta, en la forma del contrato, para quien todavía no tiene cuenta (diseño del alta con vista previa,
 * sección 8; D72): lo arma `armarVistaPrevia`, la misma función que la vista previa del panel, **como sistema** (quien lo pide no es
 * una persona del panel) y **sin avisos ni advertencias**: a la persona no se le dice «falta la foto» ni qué impediría publicar; las
 * fotos que faltan salen vacías y la página dibuja la silueta. Una sección que no cumple su esquema queda afuera, sin decir cuál.
 *
 * Es de lectura y no decide quién puede verlo: quien llama (`leerLaVistaDelAlta`) ya comprobó el token, el alta y el host. Lo único que
 * comprueba acá es que el sitio sea del cliente que dice (`clientaId`, el del alta): como se lee sin acceso, un sitio de otro cliente no
 * sale nunca por esta función. Devuelve `null` si el sitio no existe o es de otro, o si el cliente ya no existe.
 */
export async function leerVistaPreviaDelAlta(payload: Payload, sitioId: number, clientaId: number, ahora: Date): Promise<ContenidoDeSitio | null> {
  const req = await createLocalReq({ user: ACTOR_DE_SISTEMA as never }, payload);
  const sitio = await payload.findByID({ collection: "sitios", id: sitioId, draft: true, depth: 1, overrideAccess: true, disableErrors: true, req });
  if (!sitio || idDeRelacion(sitio.clienta) !== clientaId) return null;
  const clienta = await payload.findByID({ collection: "clientas", id: clientaId, depth: 0, overrideAccess: true, disableErrors: true, req });
  if (!clienta) return null;
  const productos = await productosParaLasSecciones(req, { clienta: clienta.id }, bloquesQueSeMuestran(sitio), { publico: false });
  const anclas = productos.length === 0 ? undefined : await anclasDelSitio(req, { clienta: clienta.id, molde: sitio.molde });
  return armarVistaPrevia(payload, req, sitio, clienta, ahora, productos, anclas, [], [], true);
}

/** El tipo de un error y nada más: el mensaje puede traer lo que la persona escribió y el registro no lleva contenido. */
function tipoDelError(error: unknown): string {
  return error instanceof Error ? error.name : "error desconocido";
}

/** Un texto o, si lo que llegó no lo es, vacío. */
function textoDe(valor: unknown): string {
  return typeof valor === "string" ? valor : "";
}

function registroDe(valor: unknown): Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor) ? (valor as Record<string, unknown>) : {};
}

const ACCION_DE_REEMPLAZO = { tipo: "whatsapp", mensaje: null } as const;

/**
 * Qué se muestra de un grupo de ajustes que el contrato no admite todavía (un borrador puede quedar a mitad de camino):
 * lo más neutro que el contrato acepta, conservando los textos que sí llegaron. Cada uno se prueba contra
 * `AjustesSchema`: un reemplazo que el contrato rechazara haría fallar la vista previa entera.
 */
const REEMPLAZOS: { [G in keyof Ajustes]: (armado: unknown, sitio: Sitio) => Ajustes[G] } = {
  nombre: (_armado, sitio) => textoDe(sitio.nombre),
  // El molde es siempre el del sitio, nunca uno inventado: con él el sitio elige su tipografía y su cabecera.
  molde: (_armado, sitio) => sitio.molde,
  // La paleta y el estilo, los primeros del molde del sitio: la Rosa de Sabrina no es de un sitio de marca personal.
  paleta: (_armado, sitio) => moldeDe(sitio.molde)?.paletas[0] ?? CLAVES_DE_PALETA[0],
  estiloDeAnimacion: (_armado, sitio) => moldeDe(sitio.molde)?.estilos[0] ?? CLAVES_DE_ESTILO[0],
  urlDelSitio: () => null,
  datosDeContacto: (armado) => {
    const datos = registroDe(armado);
    return { whatsapp: textoDe(datos["whatsapp"]), ubicacion: textoDe(datos["ubicacion"]), localidad: textoDe(datos["localidad"]), codigoDePais: textoDe(datos["codigoDePais"]) };
  },
  seo: (armado) => {
    const datos = registroDe(armado);
    return { titulo: textoDe(datos["titulo"]), descripcion: textoDe(datos["descripcion"]), descripcionAlCompartir: null, imagen: null };
  },
  bandera: () => null,
  cabecera: (armado) => ({ boton: { texto: textoDe(registroDe(registroDe(armado)["boton"])["texto"]), accion: ACCION_DE_REEMPLAZO }, logo: null }),
  pie: (armado) => {
    const datos = registroDe(armado);
    return { nombre: textoDe(datos["nombre"]), descripcion: textoDe(datos["descripcion"]), enlaces: [], nota: textoDe(datos["nota"]) };
  },
  botonFlotante: () => ({ accion: ACCION_DE_REEMPLAZO }),
  textosDePrecios: () => ({ desde: "", aConsultar: "", promocionHasta: "" }),
  textosDeFotos: () => ({ ilustrativa: "", ilustrativaDetalle: "" }),
};

/**
 * Los ajustes del borrador: cada grupo que el contrato admite sale como está y cada uno que no, con su reemplazo y un
 * aviso. Así un borrador con un grupo a medias se ve con lo demás del borrador en lugar de no verse. No hay página
 * sin ajustes: si ni el armado se pudo hacer (un defecto), todos los grupos salen con reemplazo.
 */
function armarAjustes(payload: Payload, sitio: Sitio, clienta: Clienta, ahora: Date): { ajustes: Ajustes; avisos: string[] } {
  let armados: Record<string, unknown> = {};
  try {
    armados = armarContenidoDeSitio({ ...sitio, secciones: [] }, clienta, { ahora, vistaPrevia: true }).ajustes as unknown as Record<string, unknown>;
  } catch (error) {
    console.error(`[vista previa] no se pudieron armar los ajustes: ${tipoDelError(error)}`);
  }
  const campos = payload.collections["sitios"].config.fields;
  const ajustes: Record<string, unknown> = {};
  const avisos: string[] = [];
  for (const grupo of Object.keys(REEMPLAZOS) as Array<keyof Ajustes>) {
    const valido = AjustesSchema.shape[grupo].safeParse(armados[grupo]);
    if (valido.success) {
      ajustes[grupo] = valido.data;
      continue;
    }
    ajustes[grupo] = REEMPLAZOS[grupo](armados[grupo], sitio);
    const campo = camposDeArriba(campos).find((candidato) => "name" in candidato && candidato.name === grupo);
    avisos.push(`Hay algo sin completar en «${campo ? etiquetaDelCampo(campo) : grupo}»: se muestra con valores de reemplazo.`);
  }
  return { ajustes: AjustesSchema.parse(ajustes), avisos };
}

/**
 * Los avisos de lo que impediría publicar, con los lugares del plan del sitio. Un borrador puede estar a mitad de camino:
 * si no se pueden calcular, no hay avisos de las reglas (los de los archivos ajenos salen igual) y no se cae la vista previa.
 */
async function avisosDeLoQueImpediriaPublicar(payload: Payload, req: PayloadRequest, sitio: Sitio, archivosAjenos: readonly string[]): Promise<string[]> {
  const campos = payload.collections["sitios"].config.fields;
  const molde = moldeDe(sitio.molde);
  const datos = sitio as unknown as Record<string, unknown>;
  // Los archivos que la vista dejó afuera se avisan igual si lo demás no se puede calcular: antes no dependían de eso.
  if (!molde) return avisosDeArchivosAjenos(datos, campos, archivosAjenos);
  try {
    const contexto = await contextoParaLaPersona(req, await armarContextoDePublicacion(payload, datos, req));
    return avisosDeVistaPrevia(datos, molde, campos, BLOQUES, contexto, archivosAjenos);
  } catch (error) {
    console.error(`[vista previa] no se pudieron calcular los avisos: ${tipoDelError(error)}`);
    return avisosDeArchivosAjenos(datos, campos, archivosAjenos);
  }
}

/**
 * Los avisos que solo se saben con el contenido ya armado: una sección de promociones visible que no trae ningún producto no
 * muestra nada (ninguno tiene una promoción vigente hoy). No impide publicar (las promociones van y vienen), y por eso no es una
 * regla de publicación: `avisosDeVistaPrevia` es pura y trabaja sobre el documento, sin los productos (D48).
 */
function avisosDeLoArmado(secciones: readonly Seccion[], hayCombosSinPrecioOcultos: boolean): string[] {
  const sinPromociones = secciones.some((seccion) => seccion.tipo === "promociones" && seccion.productos.length === 0);
  // Unos combos visibles que no entregan ninguno: todos tienen algún perfume que no puede salir (inactivo o de otro cliente), o, si el
  // sitio oculta lo que no tiene precio, alguno quedó afuera por no tener monto (ese aviso lo dice aparte).
  const sinCombos = secciones.some((seccion) => seccion.tipo === "decantsCombos" && seccion.combos.length === 0);
  return [
    ...(sinPromociones ? [`«${etiquetaDe("promociones")}» no muestra nada: ningún producto tiene una promoción vigente.`] : []),
    ...(hayCombosSinPrecioOcultos ? [`«${etiquetaDe("decantsCombos")}» no muestra los combos que todavía no tienen precio.`] : []),
    ...(sinCombos && !hayCombosSinPrecioOcultos ? [`«${etiquetaDe("decantsCombos")}» no muestra nada: todos tienen algún perfume inactivo.`] : []),
  ];
}

/**
 * El borrador en la forma del contrato, con lo que no se puede dibujar afuera o con reemplazo, y los avisos
 * (`avisosAdicionales` van al final: los de quien arma la vista, por ejemplo una paleta que el molde no ofrece; `sinAvisos` los deja todos
 * afuera, también los de las secciones incompletas y las advertencias: es la vista del alta). `productos` son
 * los que buscó quien llama, con el cliente del sitio. `archivosAjenos` son las rutas de los archivos que la vista dejó afuera:
 * se avisan con lo que diría el rechazo al publicar (`avisosDeVistaPrevia`).
 */
async function armarVistaPrevia(
  payload: Payload,
  req: PayloadRequest,
  sitio: Sitio,
  clienta: Clienta,
  ahora: Date,
  productos: ContextoDeArmado["productos"],
  anclas: ContextoDeArmado["anclas"],
  avisosAdicionales: string[] = [],
  archivosAjenos: readonly string[] = [],
  sinAvisos = false,
): Promise<ContenidoDeSitio> {
  // `sinAvisos` es la vista del alta (`leerVistaPreviaDelAlta`): ni se calculan, así no hay un aviso que se escape por una rama nueva.
  const avisos = sinAvisos ? [] : await avisosDeLoQueImpediriaPublicar(payload, req, sitio, archivosAjenos);
  // Solo con `cobros.ver` (D70): para el resto, sin advertencias.
  const advertencias = sinAvisos ? [] : await advertenciasParaLaPersona(payload, req, sitio.clienta);

  // Los lugares de cada molde, solo si una sección visible es `axsRubros` (sección 11 del diseño del sitio de Axs): la pestaña, la vista
  // al costado y la vista previa del alta pasan por acá, así que los tres los traen de un solo lugar.
  const lugaresPorMolde = await lugaresParaLasSecciones(payload, bloquesQueSeMuestran(sitio), req);
  const contexto: ContextoDeArmado = {
    ahora,
    vistaPrevia: true,
    clientaId: clienta.id,
    productos,
    anclas,
    molde: sitio.molde,
    ocultarSinPrecio: elSitioOcultaLoQueNoTienePrecio(sitio.molde, sitio.secciones),
    lugaresPorMolde,
  };
  const secciones: Seccion[] = [];
  const fuera: string[] = [];
  const hayCombosSinPrecioOcultos =
    contexto.ocultarSinPrecio === true &&
    bloquesQueSeMuestran(sitio).some((bloque) => bloque.blockType === "decantsCombos" && (bloque.combos ?? []).some((combo) => (combo.precio?.monto ?? null) === null));
  for (const bloque of bloquesQueSeMuestran(sitio)) {
    // Un borrador puede estar a mitad de camino: un campo que falta hace fallar al armado de esa sección, no al sitio.
    let armada: unknown;
    try {
      armada = MAPEADORES[bloque.blockType](bloque, contexto);
    } catch (error) {
      console.error(`[vista previa] no se pudo armar la sección ${bloque.blockType}: ${tipoDelError(error)}`);
      armada = undefined;
    }
    const valida = SeccionSchema.safeParse(armada);
    if (valida.success) secciones.push(valida.data);
    else fuera.push(`«${etiquetaDe(bloque.blockType)}» está incompleta y no se muestra todavía.`);
  }

  const { ajustes, avisos: deLosAjustes } = armarAjustes(payload, sitio, clienta, ahora);
  const todos = sinAvisos ? [] : [...new Set([...fuera, ...avisos, ...avisosDeLoArmado(secciones, hayCombosSinPrecioOcultos), ...deLosAjustes, ...avisosAdicionales])];
  return { slug: clienta.slug, ajustes, secciones, ...(todos.length > 0 ? { avisos: todos } : {}), ...(advertencias.length > 0 ? { advertencias } : {}) };
}
