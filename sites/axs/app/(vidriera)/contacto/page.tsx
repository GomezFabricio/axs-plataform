import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Renderizador } from "@axs/secciones";
import { leerVidriera } from "@/lib/contenido";
import { metadatosDe, tituloConLaMarca } from "@/lib/metadatos";
import { RUTAS, seccionDe } from "@/lib/paginas";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";

// La página de contacto (secciones 6 y 16 del diseño, tarea 12): la sección `contacto` del documento, para quien prefiere hablar, dibujada
// con el componente de Axs (D106). Oculta, la página da el 404 del grupo. No muestra precios ni botones al alta: no los pide. Se arma al
// construir y se revalida como el contenido (DP7).

export const revalidate = 60;

/**
 * La sección no tiene `seo`: el título es el suyo con la marca (D109) y la descripción y la imagen para compartir, las de `ajustes.seo`
 * (sección 16); sin servicio, `noindex` (D51). Con la sección oculta la página no existe: no dice nada propio.
 */
export async function generateMetadata(): Promise<Metadata> {
  const lectura = await leerVidriera();
  if (lectura.estado === "noDisponible") return metadatosDe(lectura, { titulo: "", descripcion: "", imagen: null, ruta: RUTAS.contacto });
  const contacto = seccionDe(lectura.contenido, "contacto");
  if (contacto === null) return {};
  const { nombre, seo } = lectura.contenido.ajustes;
  return metadatosDe(lectura, { titulo: tituloConLaMarca(contacto.titulo, nombre), descripcion: seo.descripcion, imagen: null, ruta: RUTAS.contacto });
}

export default async function Contacto() {
  const lectura = await leerVidriera();
  // Sin servicio, el layout dibuja la página neutra en lugar de esta.
  if (lectura.estado === "noDisponible") return null;
  const { contenido } = lectura;
  const contacto = seccionDe(contenido, "contacto");
  if (contacto === null) notFound();
  // Ni precios ni opciones del alta: el contacto no muestra ninguno.
  const registro = crearRegistroDeLaVidriera(datosDelRegistroDe(contenido, null, null), "completa");
  return <Renderizador secciones={[contacto]} ajustes={contenido.ajustes} registro={registro} />;
}
