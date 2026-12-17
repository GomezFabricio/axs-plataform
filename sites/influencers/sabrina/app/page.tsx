import { AvisosDeVistaPrevia } from "@axs/secciones/basicos";
import { PaginaDelSitio } from "@/components/PaginaDelSitio";
import { contenidoParaMostrar } from "@/lib/contenido";

export default async function Pagina() {
  const sitio = await contenidoParaMostrar();
  return (
    <>
      {/* Solo la vista previa trae avisos. La cabecera es fija: la franja baja lo que ella ocupa para no quedar tapada. */}
      {sitio.avisos !== undefined && sitio.avisos.length > 0 ? (
        <div style={{ paddingTop: "6rem" }}>
          <AvisosDeVistaPrevia avisos={sitio.avisos} />
        </div>
      ) : null}
      <PaginaDelSitio sitio={sitio} />
    </>
  );
}
