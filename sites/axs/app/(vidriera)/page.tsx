import type { Metadata } from "next";
import { Renderizador } from "@axs/secciones";
import { leerOpcionesDelAlta, leerVidriera } from "@/lib/contenido";
import { datosEstructuradosDelInicioParaElScript, metadatosDe } from "@/lib/metadatos";
import { RUTAS, seccionesDelInicio } from "@/lib/paginas";
import { leerPrecios } from "@/lib/precios";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";

// El inicio de la vidriera (sección 6 del diseño, tarea 8): las secciones de `VAN_AL_INICIO`, en el orden que Axs elige en el panel, cada
// una con su resumen del registro, y la `Organization` de los datos estructurados. Se arma al construir y se revalida como el contenido
// (DP7); por eso el build necesita el CMS, como decants (sección 16).

export const revalidate = 60;

/** El título, la descripción y la imagen para compartir del inicio son los de `ajustes.seo`; sin servicio, `noindex` (D51). */
export async function generateMetadata(): Promise<Metadata> {
  const lectura = await leerVidriera();
  const seo = lectura.estado === "encontrado" ? lectura.contenido.ajustes.seo : null;
  return metadatosDe(lectura, { titulo: seo?.titulo ?? "", descripcion: seo?.descripcion ?? "", imagen: seo?.imagen ?? null, ruta: RUTAS.inicio });
}

export default async function Inicio() {
  const lectura = await leerVidriera();
  // Sin servicio, el layout dibuja la página neutra en lugar de esta.
  if (lectura.estado === "noDisponible") return null;
  const { contenido } = lectura;
  const [precios, opciones] = await Promise.all([leerPrecios(), leerOpcionesDelAlta()]);
  const registro = crearRegistroDeLaVidriera(datosDelRegistroDe(contenido, precios, opciones), "inicio");
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datosEstructuradosDelInicioParaElScript(contenido.ajustes) }} />
      <Renderizador secciones={seccionesDelInicio(contenido.secciones)} ajustes={contenido.ajustes} registro={registro} />
    </>
  );
}
