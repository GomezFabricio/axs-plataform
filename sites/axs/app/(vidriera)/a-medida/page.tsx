import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { anclaDe } from "@axs/cms-client/claves";
import { Renderizador } from "@axs/secciones";
import { LlamadoDelEncargo } from "@/components/vidriera/AxsAMedidaCompleta";
import { CierreDeLaPagina } from "@/components/vidriera/Llamado";
import { leerOpcionesDelAlta, leerVidriera } from "@/lib/contenido";
import { metadatosDe } from "@/lib/metadatos";
import { PEDIDOS_DE_LA_VIDRIERA, RUTAS, seccionDe } from "@/lib/paginas";
import { leerPrecios } from "@/lib/precios";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";

// La página del a medida (secciones 6, 8.5, 8.6 y 10 del diseño, tarea 11): `axsAMedida` entera y, si Axs la muestra, `axsLujo` debajo,
// con los precios y los textos de precio de `axsPlanes` (D39). Es de `axsAMedida`: oculta, la página da el 404 del grupo, aunque el lujo
// se vea. Termina con el cierre de `axsAMedida` (D3 del cierre): el botón al alta del a medida y el enlace al contacto. Una vidriera
// cargada antes del cierre, o con un cierre sin botón, y con el lujo, cierra repitiendo el botón al alta del a medida (D108). Se arma al construir y se revalida como
// el contenido (DP7).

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
  const secciones = lujo === null ? [aMedida] : [aMedida, lujo];
  // Con el lujo, la página no termina en su enlace a otro dominio: repite el botón al alta del a medida (D108). El cierre lo reemplaza solo
  // si dibuja su propio botón; un cierre sin texto de botón no deja nada que tocar después del lujo.
  const cierreConBoton = aMedida.cierre !== null && aMedida.cierre.textoDelBoton !== "";
  const llamado = lujo !== null && !cierreConBoton ? <LlamadoDelEncargo seccion={aMedida} /> : null;
  const cierre =
    aMedida.cierre === null ? null : (
      <CierreDeLaPagina
        cierre={aMedida.cierre}
        ancla={anclaDe(aMedida.tipo)}
        pedido={PEDIDOS_DE_LA_VIDRIERA.aMedida}
        textoDelBoton={aMedida.cierre.textoDelBoton}
        conContacto={seccionDe(contenido, "contacto") !== null}
      />
    );
  return (
    <>
      <Renderizador secciones={secciones} ajustes={contenido.ajustes} registro={registro} />
      {llamado}
      {cierre}
    </>
  );
}
