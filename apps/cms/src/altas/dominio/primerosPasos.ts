import type { Molde } from "@axs/cms-client";
import { parteDelCampo, type ParteDelEditor } from "../../panel/editorDelSitio";
import { TIPOS_CON_PRODUCTOS } from "../../secciones/ajustes";
import type { Incumplimiento, ReglaDePublicacion } from "../../secciones/reglas/cadaGuardado";

/**
 * «Primeros pasos» (diseño del alta con vista previa, sección 11): lo que falta antes de publicar el sitio, en pasos. No calcula nada propio:
 * agrupa los incumplimientos de las reglas de publicación del proyecto 4, los mismos que frenan el botón de publicar, así que la lista y quien
 * publica no pueden discrepar. Es pura: no lee la base ni toca el sitio, y ningún paso oculta una sección (las que tienen un ejemplo se marcan
 * para revisar, D24).
 */

/** Los pasos, en el orden en que se muestran. */
export const CLAVES_DE_PASO = ["textos", "ajustes", "fotos", "productos", "secciones", "logo", "publicar"] as const;

export type ClaveDePaso = (typeof CLAVES_DE_PASO)[number];

export interface Paso {
  clave: ClaveDePaso;
  /** Nada que resolver; el de publicar, que el sitio se publicó alguna vez. */
  hecho: boolean;
  /** Cuántas cosas le faltan (los incumplimientos que le tocan). El logo cuenta 1 si falta. */
  pendientes: number;
  /** El mensaje de la primera de esas cosas, tal como lo dice la regla de publicación; `null` si no falta nada. */
  primero: string | null;
  /** La parte del editor que lo resuelve; `null` si no es una parte (los productos tienen su lista, publicar el botón del editor). */
  parte: ParteDelEditor | null;
  /** No frena la publicación. */
  opcional: boolean;
}

/**
 * A qué paso va lo que dice cada regla de publicación. Un `Record` completo: una regla nueva no compila hasta que decide su paso. El texto de
 * ejemplo se reparte por su ruta (`pasoDe`): el de una sección va a «textos» y el de un ajuste, a «ajustes». «Publicar» recoge lo que no es de
 * ninguna parte del editor (el nombre provisorio, el diseño pagado).
 */
export const PASO_DE_LA_REGLA: Readonly<Record<ReglaDePublicacion, ClaveDePaso>> = {
  textoDeEjemplo: "textos",
  fotoFaltante: "fotos",
  fotoIlustrativa: "fotos",
  catalogo: "productos",
  productoDeEjemplo: "productos",
  textoDeEjemploDeUnProducto: "productos",
  tiposRepetidos: "secciones",
  obligatorias: "secciones",
  alPrincipio: "secciones",
  mismaFamilia: "secciones",
  faltanPlanes: "secciones",
  faltanDocumentos: "secciones",
  ejemploSinAclaracion: "secciones",
  lujoSinAMedida: "secciones",
  demoDeEjemplo: "secciones",
  destacado: "secciones",
  listaVacia: "secciones",
  accionHaciaSeccion: "secciones",
  pasarelaDeGiros: "secciones",
  lugares: "secciones",
  nombreProvisorio: "publicar",
  disenoPagado: "publicar",
};

function esReglaDePublicacion(regla: Incumplimiento["regla"]): regla is ReglaDePublicacion {
  return Object.hasOwn(PASO_DE_LA_REGLA, regla);
}

/** El paso al que va un incumplimiento. Lo que no es una regla de publicación no frena publicar, pero tampoco se pierde: va a «publicar». */
function pasoDe({ regla, ruta }: Incumplimiento): ClaveDePaso {
  if (!esReglaDePublicacion(regla)) return "publicar";
  if (regla === "textoDeEjemplo" && !ruta.startsWith("secciones.")) return "ajustes";
  return PASO_DE_LA_REGLA[regla];
}

/** La parte del editor donde está un campo, por su ruta: las secciones tienen la suya y cada ajuste, la de su grupo. */
function parteDeLaRuta(ruta: string): ParteDelEditor | null {
  const [primero = ""] = ruta.split(".");
  return primero === "secciones" ? "secciones" : (parteDelCampo(primero) ?? null);
}

/** La parte que abre cada paso cuando no hay nada pendiente que la señale (y siempre, en los que tienen una sola). */
const PARTE_DE_PARTIDA: Readonly<Record<ClaveDePaso, ParteDelEditor | null>> = {
  textos: "secciones",
  ajustes: "contacto",
  fotos: "secciones",
  productos: null,
  secciones: "secciones",
  logo: "contacto",
  publicar: null,
};

/** Los pasos que dependen de la parte donde está la primera cosa pendiente: lo de los ajustes y las fotos puede estar en más de una. */
const SIGUE_LA_PRIMERA_COSA: ReadonlySet<ClaveDePaso> = new Set(["ajustes", "fotos"]);

/** Lo que `pasosDelSitio` mira del sitio, además de los incumplimientos. */
export interface SitioParaLosPasos {
  /** El grupo de la cabecera tal como lo guarda Payload: el logo es el id de una foto, o nada. */
  cabecera?: { logo?: unknown } | null;
  /** Si alguna de sus versiones se publicó. Despublicarlo después no lo borra: ya hubo una primera publicación. */
  publicadoAlgunaVez: boolean;
}

function hayLogo(sitio: SitioParaLosPasos): boolean {
  const logo = sitio.cabecera?.logo;
  return logo !== undefined && logo !== null && logo !== "";
}

/** El logo se ofrece en todo molde genérico y en el de a medida que lo declara (`Molde.ofreceLogo`). */
function ofreceLogo(molde: Molde): boolean {
  return molde.plan === "generico" || molde.ofreceLogo === true;
}

/** Si el molde muestra productos, el cliente tiene que cambiar los de ejemplo: el mismo criterio que pide sus textos en el editor. */
function muestraProductos(molde: Molde): boolean {
  return TIPOS_CON_PRODUCTOS.some((tipo) => Object.hasOwn(molde.tipos, tipo));
}

/**
 * Los pasos de un sitio, en el orden de la tabla del diseño. `incumplimientos` son los de publicación del sitio (`incumplimientosDePublicacion`,
 * con el contexto que arma el CMS), `sitio` lo que no está en ellos (el logo y si se publicó) y `molde` el del sitio: decide si hay paso de
 * productos y de logo. Un paso está hecho cuando no le queda ningún incumplimiento; el del logo, cuando está cargado; el de publicar, cuando el
 * sitio se publicó alguna vez. Lo que pertenece a un paso que el molde no tiene va a «publicar».
 */
export function pasosDelSitio(incumplimientos: readonly Incumplimiento[], sitio: SitioParaLosPasos, molde: Molde): Paso[] {
  const claves = CLAVES_DE_PASO.filter((clave) => (clave === "productos" ? muestraProductos(molde) : clave === "logo" ? ofreceLogo(molde) : true));
  const grupos = new Map<ClaveDePaso, Incumplimiento[]>(claves.map((clave) => [clave, []]));
  for (const incumplimiento of incumplimientos) {
    const clave = pasoDe(incumplimiento);
    (grupos.get(clave) ?? grupos.get("publicar"))?.push(incumplimiento);
  }

  return claves.map((clave): Paso => {
    const suyos = grupos.get(clave) ?? [];
    const primero = suyos[0];
    const parte = SIGUE_LA_PRIMERA_COSA.has(clave) && primero ? (parteDeLaRuta(primero.ruta) ?? PARTE_DE_PARTIDA[clave]) : PARTE_DE_PARTIDA[clave];
    if (clave === "logo") {
      const hecho = hayLogo(sitio);
      return { clave, hecho, pendientes: hecho ? 0 : 1, primero: null, parte, opcional: true };
    }
    return {
      clave,
      hecho: clave === "publicar" ? sitio.publicadoAlgunaVez : suyos.length === 0,
      pendientes: suyos.length,
      primero: primero?.mensaje ?? null,
      parte,
      opcional: false,
    };
  });
}
