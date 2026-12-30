import type { CSSProperties } from "react";
import type { ContenidoDeSitio, PreciosPublicos } from "@axs/cms-client";
import { Renderizador } from "@axs/secciones";
import { AvisosDeVistaPrevia, ProveedorDeMovimiento } from "@axs/secciones/basicos";
import { estiloDeLaRaiz } from "@axs/secciones/paletas";
import type { OpcionesDeLaVidriera } from "@/lib/contenido";
import { paletaDe } from "@/lib/metadatos";
import { seccionDe } from "@/lib/paginas";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";

// Copiado de `sites/perfumerias/decants/components/VistaDelBorrador.tsx` (D23, D57), con todas las secciones de la vidriera, cada una con su
// componente completo, y sin Lenis (D22).

/**
 * La vidriera tal como queda con el borrador o con lo que se está escribiendo en el editor (sección 20 del diseño): la dibujan la pestaña
 * (`/vista-previa/borrador`, en el servidor) y la vista al costado (`VistaEnVivoDeLaVidriera`, en el navegador), así no pueden diferir.
 *
 * - **Todas las secciones visibles, en el orden del documento, una debajo de otra**, cada una con el componente de su página (el registro
 *   `completa`): los planes enteros, los rubros con su detalle, el a medida y el lujo, los legales y el contacto. Quien edita ve lo que
 *   cambia aunque viva en otra página.
 * - **Sin la cabecera ni el pie del marco** (D34): la vista previa es el contenido solo.
 * - **Los avisos del CMS arriba** (lo que impediría publicar, como una marca que no existe o tres «imagen y texto» seguidas en el inicio).
 * - **Los precios y las opciones del alta los lee el servidor** y llegan por las propiedades; sin precios, `textos.sinPrecios`.
 * - El layout de la vista previa no sabe nada del contenido: para que elegir otra paleta o otro estilo de animación se vea sin guardar, este
 *   contenedor trae las variables de la paleta del contenido que recibe, pinta con ellas su fondo y su texto, y monta su propio
 *   `ProveedorDeMovimiento` con el estilo de ese contenido.
 *
 * `axsPlanes` es obligatoria, pero un borrador a medio escribir puede dejarla incompleta y el CMS no la manda (con su aviso): sin ella no
 * hay textos de precio para el a medida y el lujo, y la vista dibuja solo los avisos en lugar de romperse (D113).
 */
export function VistaDelBorrador({ contenido, precios, opciones }: { contenido: ContenidoDeSitio; precios: PreciosPublicos | null; opciones: OpcionesDeLaVidriera | null }) {
  const { ajustes } = contenido;
  const estilo: CSSProperties = {
    ...(estiloDeLaRaiz(paletaDe(ajustes), ajustes.paleta) as CSSProperties),
    background: "var(--fondo)",
    color: "var(--texto)",
    minHeight: "100svh",
  };
  const avisos = contenido.avisos ?? [];
  const advertencias = contenido.advertencias ?? [];
  const hayPlanes = seccionDe(contenido, "axsPlanes") !== null;
  return (
    <div style={estilo}>
      <ProveedorDeMovimiento estilo={ajustes.estiloDeAnimacion}>
        {avisos.length > 0 || advertencias.length > 0 ? <AvisosDeVistaPrevia avisos={avisos} advertencias={advertencias} /> : null}
        <main id="contenido">
          {hayPlanes ? (
            <Renderizador
              secciones={contenido.secciones}
              ajustes={ajustes}
              registro={crearRegistroDeLaVidriera(datosDelRegistroDe(contenido, precios, opciones), "completa")}
            />
          ) : null}
        </main>
      </ProveedorDeMovimiento>
    </div>
  );
}
