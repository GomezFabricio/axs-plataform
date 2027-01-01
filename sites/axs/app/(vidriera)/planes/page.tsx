import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { anclaDe } from "@axs/cms-client/claves";
import { Renderizador } from "@axs/secciones";
import { CierreDeLaPagina } from "@/components/vidriera/Llamado";
import { leerOpcionesDelAlta, leerVidriera } from "@/lib/contenido";
import { datosEstructuradosDePlanesParaElScript, metadatosDe } from "@/lib/metadatos";
import { PEDIDOS_DE_LA_VIDRIERA, RUTAS, seccionDe, textoDelGenericoDe } from "@/lib/paginas";
import { leerPrecios } from "@/lib/precios";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";

// La página de los planes (secciones 6 y 10 del diseño, tarea 9): `axsPlanes` entera y, después, las preguntas frecuentes, donde aparecen
// las dudas (D18), con el `Service` de los datos estructurados. Termina con el cierre de `axsPlanes` (D3 del cierre): el botón al alta del
// genérico y el enlace al contacto. Se arma al construir y se revalida como el contenido (DP7).

export const revalidate = 60;

/** El título, la descripción y la imagen para compartir son los del `seo` de `axsPlanes`; sin servicio, `noindex` (D51). */
export async function generateMetadata(): Promise<Metadata> {
  const lectura = await leerVidriera();
  const seo = lectura.estado === "encontrado" ? (seccionDe(lectura.contenido, "axsPlanes")?.seo ?? null) : null;
  return metadatosDe(lectura, { titulo: seo?.titulo ?? "", descripcion: seo?.descripcion ?? "", imagen: seo?.imagen ?? null, ruta: RUTAS.planes });
}

export default async function Planes() {
  const lectura = await leerVidriera();
  // Sin servicio, el layout dibuja la página neutra en lugar de esta.
  if (lectura.estado === "noDisponible") return null;
  const { contenido } = lectura;
  const planes = seccionDe(contenido, "axsPlanes");
  // Obligatoria en el molde `axs`: sin ella, la página no existe.
  if (planes === null) notFound();
  const preguntas = seccionDe(contenido, "faq");
  const [precios, opciones] = await Promise.all([leerPrecios(), leerOpcionesDelAlta()]);
  const registro = crearRegistroDeLaVidriera(datosDelRegistroDe(contenido, precios, opciones), "completa");
  const servicio = { nombre: planes.titulo, descripcion: planes.texto, proveedor: contenido.ajustes.nombre };
  const textoDelGenerico = textoDelGenericoDe(seccionDe(contenido, "axsPortada"), opciones);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datosEstructuradosDePlanesParaElScript(precios, servicio) }} />
      <Renderizador secciones={preguntas === null ? [planes] : [planes, preguntas]} ajustes={contenido.ajustes} registro={registro} />
      <CierreDeLaPagina
        cierre={planes.cierre}
        ancla={anclaDe(planes.tipo)}
        pedido={PEDIDOS_DE_LA_VIDRIERA.generico}
        textoDelBoton={planes.cierre?.textoDelBoton ? textoDelGenerico(planes.cierre.textoDelBoton) : ""}
        conContacto={seccionDe(contenido, "contacto") !== null}
      />
    </>
  );
}
