import type { PayloadRequest } from "payload";
import { formatAdminURL } from "payload/shared";
import type { ClaveMolde } from "@axs/cms-client";
import type { Perfil, Usuario } from "../../payload-types";
import { puede } from "../../permisos/motor";
import { resolverPersona } from "../../permisos/persona";
import type { Persona } from "../../permisos/tipos";
import { mismoEspacio } from "../eleccionDelEspacio";
import { espacioDeLaPeticion, espaciosDeLaPeticion } from "../espacio";
import { atajoDeSubir, atajosDelSitio, type Atajo } from "../editorDelSitio";
import { fraseDelCambio, iconoDelCambio } from "../frasesDelRegistro";
import { nombreVisible } from "../personas";
import { RUTA_DE_FOTOS_Y_VIDEOS } from "../rutas";
import { primeraFotoDelSitio, rutaDelEditorDelSitio, sitioDeLaClienta } from "../sitio";
import { rutaDelArchivo } from "./archivosDelEspacio";
import { tarjetaDePrimerosPasos, type TarjetaDePrimerosPasos } from "./primerosPasos";

/**
 * Lo que leen el inicio de Axs y el resumen de la clienta (tarea 18). Se lee con el acceso de quien mira
 * (`overrideAccess: false`, `req`): lo que cada persona ve lo siguen decidiendo las reglas de acceso, y
 * donde una regla se negaría con un error (sin el permiso de ver) se comprueba el permiso antes y se
 * devuelve vacío, para que el inicio, que toda persona abre, nunca se caiga.
 */

export interface CambioDelRegistro {
  id: number;
  /** «Fabricio restableció la contraseña de Lucía»: lo que dice la entrada, sin cuándo. */
  frase: string;
  /** Cuándo se anotó, en ISO. */
  creado: string;
  /** El ícono de Phosphor (sin `ph-`) de la acción. */
  icono: string;
}

/** El nombre de una persona del registro: el de la persona si se pudo leer; si no, el correo que guardó la entrada. */
function nombreDeLaPersona(relacion: number | Usuario | null | undefined, correoGuardado: string | null | undefined): string | null {
  if (typeof relacion === "object" && relacion !== null) return nombreVisible(relacion);
  return correoGuardado ? correoGuardado : null;
}

/** El nombre del perfil: el que guardó la entrada, que sobrevive si el perfil se borra; si no, el del perfil. */
function nombreDelPerfil(relacion: number | Perfil | null | undefined, nombreGuardado: string | null | undefined): string | null {
  if (nombreGuardado) return nombreGuardado;
  return typeof relacion === "object" && relacion !== null ? relacion.nombre : null;
}

/**
 * Las últimas `cantidad` entradas del registro de cambios de acceso, la más nueva primero. Sin
 * `registro.ver` (o sin persona) no trae nada: es un permiso de plataforma, y sin él la lectura se
 * negaría con un error.
 */
export async function ultimosCambios(req: PayloadRequest, cantidad: number): Promise<CambioDelRegistro[]> {
  // Con límite 0, Payload devuelve todo: nunca se llega a pedir así.
  if (cantidad < 1) return [];
  const persona = await resolverPersona(req);
  if (!persona || !puede(persona, "registro.ver")) return [];

  const { docs } = await req.payload.find({
    collection: "cambios-de-acceso",
    sort: ["-createdAt", "-id"],
    limit: cantidad,
    page: 1,
    depth: 1,
    // De lo que se puebla solo hace falta el nombre: ni los perfiles de una persona ni sus clientas.
    populate: { usuarios: { nombre: true, email: true }, perfiles: { nombre: true } },
    overrideAccess: false,
    req,
  });
  return docs.map((entrada) => ({
    id: entrada.id,
    creado: entrada.createdAt,
    icono: iconoDelCambio(entrada.accion),
    frase: fraseDelCambio({
      accion: entrada.accion,
      porSistema: entrada.porSistema,
      autor: nombreDeLaPersona(entrada.autor, entrada.correoDelAutor),
      persona: nombreDeLaPersona(entrada.persona, entrada.correoDeLaPersona),
      perfil: nombreDelPerfil(entrada.perfil, entrada.nombreDelPerfil),
    }),
  }));
}

export interface FotoDelSitio {
  /** La dirección sin el origen: el panel la pide desde el mismo origen en que está abierto. */
  url: string;
  texto: string;
}

export interface SitioDelResumen {
  /** El editor del sitio dentro del panel. */
  ruta: string;
  /** Cuándo se editó por última vez, en ISO. */
  actualizado: string | null;
  /** El molde del sitio: decide si un cliente sin dominio tiene un subdominio donde verlo. */
  molde: ClaveMolde;
  /** La primera foto que usa el sitio, si quien mira puede ver las fotos. */
  foto: FotoDelSitio | null;
}

export interface ResumenDeLaClienta {
  clienta: { id: number; nombre: string; activa: boolean; dominio: string | null; slug: string | null };
  /** Null si la clienta no tiene sitio, o quien mira no puede verlo (`sitio.ver`). */
  sitio: SitioDelResumen | null;
  /** «¿Qué querés hacer?»: los atajos que el permiso de quien mira permite, cada uno a su parte del editor. */
  atajos: Atajo[];
  /** La tarjeta «Primeros pasos» (diseño del alta con vista previa, sección 11): solo hasta la primera publicación, y para quien edita el sitio. */
  primerosPasos: TarjetaDePrimerosPasos | null;
}

/**
 * Los atajos del resumen: los del sitio (cada uno a su parte del editor) si la persona puede editarlo (`sitio.editar`)
 * y lo ve, y el de subir (que dice si son fotos, videos o los dos) si puede subir, como el buscador. Un atajo que lleva a algo
 * que la persona no puede usar no se ofrece.
 */
function atajosDelResumen(req: PayloadRequest, persona: Persona, sitio: SitioDelResumen | null): Atajo[] {
  const biblioteca = formatAdminURL({ adminRoute: req.payload.config.routes.admin, path: RUTA_DE_FOTOS_Y_VIDEOS });
  const queSube = { fotos: puede(persona, "fotos.subir"), videos: puede(persona, "videos.subir") };
  if (sitio !== null && puede(persona, "sitio.editar")) return atajosDelSitio(sitio.ruta, biblioteca, queSube);
  return queSube.fotos || queSube.videos ? [atajoDeSubir(biblioteca, queSube)] : [];
}

/** La foto que usa el sitio, si quien mira puede ver las fotos (`fotos.ver`) y esa foto es de las que ve. */
async function fotoDelSitio(req: PayloadRequest, persona: Persona, sitio: unknown): Promise<FotoDelSitio | null> {
  const id = primeraFotoDelSitio(sitio);
  // Sin `fotos.ver` la lectura se negaría con un error.
  if (id === null || !puede(persona, "fotos.ver")) return null;
  const { docs } = await req.payload.find({
    collection: "medios",
    where: { id: { equals: id } },
    // `url` se arma a partir de `filename`: sin él, un `select` solo de `url` no la trae.
    select: { url: true, filename: true, textoAlternativo: true },
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: false,
    req,
  });
  const foto = docs[0];
  const url = rutaDelArchivo(foto?.url);
  return foto && url !== "" ? { url, texto: foto.textoAlternativo } : null;
}

/**
 * El sitio de la clienta para el resumen: su editor, su última edición y su primera foto. Se lee con el
 * acceso de quien mira; quien no puede verlo (`sitio.ver`, o una clienta que no es la suya) y una clienta
 * sin sitio reciben `null`, no un error.
 */
async function sitioDelResumen(req: PayloadRequest, persona: Persona, idClienta: number): Promise<SitioDelResumen | null> {
  if (!puede(persona, "sitio.ver")) return null;
  const sitio = await sitioDeLaClienta(req, idClienta);
  if (sitio === null) return null;
  return {
    ruta: rutaDelEditorDelSitio(formatAdminURL({ adminRoute: req.payload.config.routes.admin, path: "" }), sitio),
    actualizado: sitio.actualizado,
    molde: sitio.contenido.molde,
    foto: await fotoDelSitio(req, persona, sitio.contenido),
  };
}

/**
 * El resumen de la clienta del espacio en que está quien mira (DP18): su nombre, su estado y su
 * dominio, y el sitio. Null fuera del espacio de una clienta (el espacio Axs, o sin persona). La clienta
 * sale de las opciones del espacio, que solo traen las de su alcance: el nombre de la propia clienta no
 * pide `clientas.ver`.
 */
export async function resumenDeLaClienta(req: PayloadRequest): Promise<ResumenDeLaClienta | null> {
  const persona = await resolverPersona(req);
  const espacio = persona ? await espacioDeLaPeticion(req) : null;
  if (!persona || espacio?.tipo !== "clienta") return null;

  const opcion = (await espaciosDeLaPeticion(req)).find((candidata) => mismoEspacio(candidata.espacio, espacio));
  if (!opcion) return null;
  const sitio = await sitioDelResumen(req, persona, espacio.clienta);
  return {
    clienta: { id: espacio.clienta, nombre: opcion.nombre, activa: opcion.activa, dominio: opcion.dominio, slug: opcion.slug },
    sitio,
    atajos: atajosDelResumen(req, persona, sitio),
    primerosPasos: sitio === null ? null : await tarjetaDePrimerosPasos(req, espacio.clienta),
  };
}
