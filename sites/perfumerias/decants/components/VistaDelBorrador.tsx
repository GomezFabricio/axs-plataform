import type { CSSProperties } from "react";
import type { ContenidoDeSitio } from "@axs/cms-client";
import { ProveedorDeMovimiento } from "@axs/secciones/basicos";
import { estiloDeLaRaiz } from "@axs/secciones/paletas";
import { paletaDe } from "@/lib/metadatos";
import { LenisProvider } from "./LenisProvider";
import { PaginaConAvisos } from "./PaginaConAvisos";

// Copiado de `sites/perfumerias/casa-benitez/components/VistaDelBorrador.tsx` (D18, D36).

/**
 * El sitio tal como queda con lo que se está escribiendo en el editor. El layout de la vista previa no sabe nada del contenido
 * (`app/(vista-previa)/layout.tsx`, y `PaginaDelSitio` no monta el proveedor): para que elegir otra paleta o otro estilo de animación
 * se vea al costado sin guardar, este contenedor trae las variables de la paleta del contenido que recibe (y las de su banda de estudio), pinta con ellas su fondo y
 * su texto, y monta su propio `ProveedorDeMovimiento` con el estilo de ese contenido y, adentro, el scroll suave (`LenisProvider`),
 * que sigue a ese estilo.
 */
export function VistaDelBorrador({ contenido }: { contenido: ContenidoDeSitio }) {
  const estilo: CSSProperties = {
    ...(estiloDeLaRaiz(paletaDe(contenido.ajustes), contenido.ajustes.paleta) as CSSProperties),
    background: "var(--fondo)",
    color: "var(--texto)",
    minHeight: "100svh",
  };
  return (
    <div style={estilo}>
      <ProveedorDeMovimiento estilo={contenido.ajustes.estiloDeAnimacion}>
        <LenisProvider>
          <PaginaConAvisos sitio={contenido} />
        </LenisProvider>
      </ProveedorDeMovimiento>
    </div>
  );
}
