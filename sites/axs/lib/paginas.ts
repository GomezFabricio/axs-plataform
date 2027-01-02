import { VAN_AL_INICIO, anclaDe, type ClaveMoldeGenerico, type DestinoDelEnlaceSecundario, type TipoDeSeccion } from "@axs/cms-client/claves";
import type { ContenidoDeSitio, Seccion, SeccionDe, SeccionDeAxsPortada } from "@axs/cms-client";
import type { OpcionesDeLaVidriera } from "./contenido";
import { rutaDelDocumento } from "./legales";
import { rubrosQueSeOfrecen } from "./rubros";

/**
 * Qué va en cada página de la vidriera (diseño, sección 6): la única fuente. Las páginas se arman con las secciones del documento; una
 * sección oculta no llega en lo publicado, así que no tiene página ni entrada en el menú.
 */

/** Las páginas propias de la vidriera. Las de los rubros y los legales las arman `lib/rubros.ts` y `lib/legales.ts`. */
export const RUTAS = { inicio: "/", planes: "/planes", aMedida: "/a-medida", contacto: "/contacto" } as const;

/**
 * Los pedidos que la vidriera le hace al alta, uno por botón: cada botón toma el suyo de acá y su dirección sale de
 * `direccionDelAlta` (nunca se escribe una dirección a mano). El plan a medida no lleva rubro: el alta lo descartaría.
 * `porRubro` pide una entrada por cada molde genérico: sumar un rubro al catálogo no compila hasta que tenga su pedido.
 */
export const PEDIDOS_DE_LA_VIDRIERA: {
  generico: { plan: "generico" };
  porRubro: Record<ClaveMoldeGenerico, { plan: "generico"; rubro: ClaveMoldeGenerico }>;
  aMedida: { plan: "aMedida" };
} = {
  generico: { plan: "generico" },
  porRubro: {
    marcaPersonal: { plan: "generico", rubro: "marcaPersonal" },
    perfumes: { plan: "generico", rubro: "perfumes" },
    comercios: { plan: "generico", rubro: "comercios" },
  },
  aMedida: { plan: "aMedida" },
};

/** Las secciones que dibuja el inicio: las de `VAN_AL_INICIO`, en el orden del documento (el que Axs elige en el panel). */
export function seccionesDelInicio(secciones: readonly Seccion[]): Seccion[] {
  return secciones.filter((seccion) => VAN_AL_INICIO.includes(seccion.tipo));
}

/** La sección de ese tipo del contenido, o `null` si no está (oculta o quitada). Cada tipo va una sola vez (regla 2 del proyecto 3). */
export function seccionDe<T extends TipoDeSeccion>(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> | null {
  return (contenido.secciones.find((seccion) => seccion.tipo === tipo) as SeccionDe<T> | undefined) ?? null;
}

/** Una entrada del menú de la vidriera: el texto es la `etiquetaDelMenu` de su sección, del CMS. */
export interface EntradaDelMenu {
  etiqueta: string;
  ruta: string;
}

/**
 * El menú de la vidriera: «Rubros», «Planes» y «A medida», cada uno con la `etiquetaDelMenu` de su sección, si la sección está.
 * «Rubros» lleva al ancla de la sección en el inicio (`/#<anclaDe("axsRubros")>`), desde cualquier página; sin ningún rubro que se
 * ofrezca con su página (el alta no acepta ninguno, D45) no está, para no llevar a una sección sin botones.
 */
export function menuDe(contenido: ContenidoDeSitio, opciones: OpcionesDeLaVidriera | null): EntradaDelMenu[] {
  const rubros = seccionDe(contenido, "axsRubros");
  const planes = seccionDe(contenido, "axsPlanes");
  const aMedida = seccionDe(contenido, "axsAMedida");
  const hayRubrosConPagina = rubrosQueSeOfrecen(contenido, opciones).some(({ conPagina }) => conPagina);
  return [
    ...(rubros !== null && hayRubrosConPagina ? [{ etiqueta: rubros.etiquetaDelMenu, ruta: `${RUTAS.inicio}#${anclaDe("axsRubros")}` }] : []),
    ...(planes === null ? [] : [{ etiqueta: planes.etiquetaDelMenu, ruta: RUTAS.planes }]),
    ...(aMedida === null ? [] : [{ etiqueta: aMedida.etiquetaDelMenu, ruta: RUTAS.aMedida }]),
  ];
}

/**
 * Los enlaces que la vidriera suma al pie (D47): el menú, el contacto con el título de su sección y la política de privacidad con el
 * título de su documento, cada uno si está. El botón de arrepentimiento y las condiciones del alta ya los pone el pie del 6.
 */
export function enlacesDelPie(contenido: ContenidoDeSitio, opciones: OpcionesDeLaVidriera | null): EntradaDelMenu[] {
  const contacto = seccionDe(contenido, "contacto");
  const privacidad = seccionDe(contenido, "axsLegales")?.documentos.find(({ documento }) => documento === "privacidad");
  return [
    ...menuDe(contenido, opciones),
    ...(contacto === null ? [] : [{ etiqueta: contacto.titulo, ruta: RUTAS.contacto }]),
    ...(privacidad === undefined ? [] : [{ etiqueta: privacidad.titulo, ruta: rutaDelDocumento("privacidad") }]),
  ];
}

/**
 * El texto de todo botón del plan genérico (D37): el de la portada o, con el alta sola cerrada o sin ningún rubro abierto, el del alta
 * cerrada. El botón va al alta igual: el alta muestra la consulta. Si las opciones no llegaron, el alta se toma como abierta.
 */
export function textoDelBotonDelGenerico(portada: Pick<SeccionDeAxsPortada, "textoDelBoton" | "textoDelBotonSinAlta">, opciones: OpcionesDeLaVidriera | null): string {
  if (opciones === null) return portada.textoDelBoton;
  return opciones.altaSolaAbierta && opciones.rubros.length > 0 ? portada.textoDelBoton : portada.textoDelBotonSinAlta;
}

/** El texto de un botón del plan genérico a partir del suyo propio: lo arma `textoDelGenericoDe` y lo reciben las secciones. */
export type TextoDelGenerico = (propio: string) => string;

/**
 * Lo que decide el texto de cada botón del genérico fuera de la portada (el de un rubro, el del plan, el del cierre, D37): su texto
 * propio con el alta abierta, y con el alta cerrada el `textoDelBotonSinAlta` de la portada, que es el único que dice eso. Sin portada
 * (no debería pasar: es obligatoria), cada botón dice el suyo.
 */
export function textoDelGenericoDe(portada: Pick<SeccionDeAxsPortada, "textoDelBotonSinAlta"> | null, opciones: OpcionesDeLaVidriera | null): TextoDelGenerico {
  return (propio) => textoDelBotonDelGenerico({ textoDelBoton: propio, textoDelBotonSinAlta: portada?.textoDelBotonSinAlta ?? propio }, opciones);
}

/** La sección dueña de la página a la que puede llevar el enlace secundario de la portada (sección 8.1). */
const SECCION_DEL_DESTINO = { planes: "axsPlanes", aMedida: "axsAMedida" } as const satisfies Record<DestinoDelEnlaceSecundario, TipoDeSeccion>;

/** Los destinos del enlace secundario de la portada que tienen página: los de las secciones que están, como el menú. */
export function destinosConPagina(contenido: Pick<ContenidoDeSitio, "secciones">): DestinoDelEnlaceSecundario[] {
  return (Object.keys(SECCION_DEL_DESTINO) as DestinoDelEnlaceSecundario[]).filter((destino) =>
    contenido.secciones.some((seccion) => seccion.tipo === SECCION_DEL_DESTINO[destino]),
  );
}

/**
 * La dirección del enlace secundario de la portada (D91): la de su destino o, si esa sección está oculta (su página da 404 y el menú ya
 * no la nombra), la de los planes, que es obligatoria. Toda combinación que el panel permite lleva a una página que existe.
 */
export function rutaDelEnlaceSecundario(destino: DestinoDelEnlaceSecundario, conPagina: readonly DestinoDelEnlaceSecundario[]): string {
  return conPagina.includes(destino) ? RUTAS[destino] : RUTAS.planes;
}
