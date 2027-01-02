import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Renderizador } from "@axs/secciones";
import { LlamadoDelEncargo } from "@/components/vidriera/AxsAMedidaCompleta";
import { leerOpcionesDelAlta, leerVidriera } from "@/lib/contenido";
import { metadatosDe } from "@/lib/metadatos";
import { RUTAS, seccionDe } from "@/lib/paginas";
import { leerPrecios } from "@/lib/precios";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";

// La página del a medida (secciones 6, 8.5, 8.6 y 10 del diseño, tarea 11): `axsAMedida` entera y, si Axs la muestra, `axsLujo` debajo,
// con los precios y los textos de precio de `axsPlanes` (D39). Es de `axsAMedida`: oculta, la página da el 404 del grupo, aunque el lujo
// se vea. Con el lujo, la página cierra repitiendo el botón al alta del a medida (D108). Se arma al construir y se revalida como el
// contenido (DP7).

export const revalidate = 60;

/**
 * El título, la descripción y la imagen para compartir son los del `seo` de `axsAMedida`; sin servicio, `noindex` (D51). Con la sección
 * oculta la página no existe: no dice nada propio (queda lo del layout y el 404), sin una canónica a una dirección que da 404.
 */
export async function generateMetadata(): Promise<Metadata> {
  const lectura = await leerVidriera();
  if (lectura.estado === "noDisponible") return metadatosDe(lectura, { titulo: "", descripcion: "", imagen: null, ruta: RUTAS.aMedida });
  const aMedida = seccionDe(lectura.contenido, "axsAMedida");
  if (aMedida === null) return {};
  const { seo } = aMedida;
  return metadatosDe(lectura, { titulo: seo.titulo, descripcion: seo.descripcion, imagen: seo.imagen, ruta: RUTAS.aMedida });
}

export default async function AMedida() {
  const lectura = await leerVidriera();
  // Sin servicio, el layout dibuja la página neutra en lugar de esta.
  if (lectura.estado === "noDisponible") return null;
  const { contenido } = lectura;
  const aMedida = seccionDe(contenido, "axsAMedida");
  if (aMedida === null) notFound();
  const lujo = seccionDe(contenido, "axsLujo");
  const [precios, opciones] = await Promise.all([leerPrecios(), leerOpcionesDelAlta()]);
  const registro = crearRegistroDeLaVidriera(datosDelRegistroDe(contenido, precios, opciones), "completa");
  if (lujo === null) return <Renderizador secciones={[aMedida]} ajustes={contenido.ajustes} registro={registro} />;
  // Con el lujo, la página no termina en su enlace a otro dominio: repite el botón al alta del a medida (D108).
  return (
    <>
      <Renderizador secciones={[aMedida, lujo]} ajustes={contenido.ajustes} registro={registro} />
      <LlamadoDelEncargo seccion={aMedida} />
    </>
  );
}
