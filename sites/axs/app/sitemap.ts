import type { MetadataRoute } from "next";
import { RUTA_DEL_ARREPENTIMIENTO } from "@axs/cms-client/claves";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { leerOpcionesDelAlta, leerVidriera } from "@/lib/contenido";
import { rutaDelDocumento } from "@/lib/legales";
import { RUTAS, seccionDe } from "@/lib/paginas";
import { rubrosQueSeOfrecen, rutaDelRubro } from "@/lib/rubros";
import { direccionDelSitio, sePuedeIndexar } from "@/lib/sitio";

// El mapa del sitio de la vidriera (sección 16 del diseño, D44 y D50; el 6 lo dejó al 7, su sección 14). Lista las páginas que existen con
// lo publicado, con las direcciones completas de `URL_DEL_SITIO_DE_AXS`. Sin `INDEXAR_SITIO_DE_AXS=1` o sin la dirección, vacío, sin
// preguntarle nada al CMS: la copia de prueba también tiene la dirección.
//
// Se arma en cada pedido (D109): la señal y la dirección son las del servidor que corre, no las del build, así una imagen construida sin la
// señal no deja producción fuera de los buscadores ni una con la señal indexa una copia de prueba. Con `force-dynamic`, Next no guarda un `fetch`
// que no dice nada de su caché, pero sí el que trae su propio `revalidate`: el de `obtenerSitio` (`revalidate: 60`) se respeta, así que el
// contenido sale de su caché de 60 segundos igual que las opciones del alta (D118, que corrige D110 b). Solo pasa con la indexación encendida.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const direccion = direccionDelSitio();
  if (!sePuedeIndexar() || direccion === null) return [];
  const lectura = await leerVidriera();
  // Sin servicio, la vidriera dibuja la página neutra con `noindex`: no hay nada que listar.
  if (lectura.estado === "noDisponible") return [];
  const { contenido } = lectura;
  const opciones = await leerOpcionesDelAlta();
  const tienePrivacidad = seccionDe(contenido, "axsLegales")?.documentos.some(({ documento }) => documento === "privacidad") ?? false;
  const rutas = [
    RUTAS.inicio,
    // `axsPlanes` es obligatoria en el molde: su página siempre está.
    RUTAS.planes,
    ...(seccionDe(contenido, "axsAMedida") === null ? [] : [RUTAS.aMedida]),
    ...(seccionDe(contenido, "contacto") === null ? [] : [RUTAS.contacto]),
    ...rubrosQueSeOfrecen(contenido, opciones)
      .filter(({ conPagina }) => conPagina)
      .map(({ rubro }) => rutaDelRubro(rubro.rubro)),
    ...(tienePrivacidad ? [rutaDelDocumento("privacidad")] : []),
    // La página del marco (12b): se dibuja aunque el CMS no responda.
    RUTA_DEL_ARREPENTIMIENTO,
    // La puerta del alta; sus páginas internas son `noindex` (del 6).
    direccionDelAlta({}),
  ];
  return rutas.map((ruta) => ({ url: new URL(ruta, direccion).href }));
}
