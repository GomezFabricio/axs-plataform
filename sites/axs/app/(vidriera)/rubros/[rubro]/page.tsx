import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ContenidoDeSitio, RubroDeAxs, SeccionDeAxsRubros } from "@axs/cms-client";
import { Renderizador } from "@axs/secciones";
import { leerOpcionesDelAlta, leerVidriera, type OpcionesDeLaVidriera } from "@/lib/contenido";
import { metadatosDe } from "@/lib/metadatos";
import { seccionDe } from "@/lib/paginas";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";
import { RUTA_DE_RUBRO, casosDelRubro, rubroDeLaRuta, rubrosQueSeOfrecen, rutaDelRubro } from "@/lib/rubros";

// La página de cada rubro (secciones 6 y 8.2 del diseño, tarea 10): el ítem de su rubro de `axsRubros`, dibujado por la sección entera
// del registro con ese rubro solo. Tiene página un rubro del documento que se ofrece con página (`rubrosQueSeOfrecen`, D21 y D45); el resto
// da el 404 del grupo, también la clave interna (`/rubros/perfumes`) u otra forma de escribir la ruta. Se arma al construir, una por
// rubro, y se revalida como el contenido (DP7); `dynamicParams` queda encendido para que un rubro nuevo aparezca sin compilar (sección 16).

export const revalidate = 60;

type Propiedades = { params: Promise<{ rubro: string }> };

/**
 * El rubro de la ruta, su sección y sus casos, si tiene página: del documento y ofrecido con página. Si no, `null`. Los casos son los rubros
 * que dicen «Es un caso de» este (molde de comercios, 5.7): se dibujan debajo de sus ejemplos, y cada uno conserva su propia página.
 */
function rubroConPagina(
  contenido: ContenidoDeSitio,
  opciones: OpcionesDeLaVidriera | null,
  ruta: string,
): { seccion: SeccionDeAxsRubros; rubro: RubroDeAxs; casos: RubroDeAxs[] } | null {
  const clave = rubroDeLaRuta(ruta);
  const seccion = seccionDe(contenido, "axsRubros");
  if (clave === null || seccion === null) return null;
  const ofrecido = rubrosQueSeOfrecen({ secciones: [seccion] }, opciones).find(({ rubro }) => rubro.rubro === clave);
  return ofrecido?.conPagina ? { seccion, rubro: ofrecido.rubro, casos: casosDelRubro({ secciones: [seccion] }, opciones, clave) } : null;
}

/** Una página por rubro del contenido publicado que se ofrece con página; sin servicio, ninguna. */
export async function generateStaticParams(): Promise<Array<{ rubro: string }>> {
  const lectura = await leerVidriera();
  if (lectura.estado === "noDisponible") return [];
  const opciones = await leerOpcionesDelAlta();
  return rubrosQueSeOfrecen(lectura.contenido, opciones)
    .filter(({ conPagina }) => conPagina)
    .map(({ rubro }) => ({ rubro: RUTA_DE_RUBRO[rubro.rubro] }));
}

/**
 * El título, la descripción y la imagen para compartir son los del `seo` del rubro; sin servicio, `noindex` (D51). Un rubro sin página no
 * dice nada propio: la página da 404 (que Next marca `noindex`) con lo del layout, sin una canónica a una dirección que no existe.
 */
export async function generateMetadata({ params }: Propiedades): Promise<Metadata> {
  const [lectura, { rubro: ruta }] = await Promise.all([leerVidriera(), params]);
  if (lectura.estado === "noDisponible") return metadatosDe(lectura, { titulo: "", descripcion: "", imagen: null, ruta: "/" });
  const conPagina = rubroConPagina(lectura.contenido, await leerOpcionesDelAlta(), ruta);
  if (conPagina === null) return {};
  const { seo } = conPagina.rubro;
  return metadatosDe(lectura, { titulo: seo.titulo, descripcion: seo.descripcion, imagen: seo.imagen, ruta: rutaDelRubro(conPagina.rubro.rubro) });
}

export default async function PaginaDelRubro({ params }: Propiedades) {
  const [lectura, { rubro: ruta }] = await Promise.all([leerVidriera(), params]);
  // Sin servicio, el layout dibuja la página neutra en lugar de esta.
  if (lectura.estado === "noDisponible") return null;
  const { contenido } = lectura;
  const opciones = await leerOpcionesDelAlta();
  const conPagina = rubroConPagina(contenido, opciones, ruta);
  if (conPagina === null) notFound();
  // La página no muestra precios: no se le piden al CMS.
  const registro = crearRegistroDeLaVidriera(datosDelRegistroDe(contenido, null, opciones), "completa");
  return <Renderizador secciones={[{ ...conPagina.seccion, rubros: [conPagina.rubro, ...conPagina.casos] }]} ajustes={contenido.ajustes} registro={registro} />;
}
