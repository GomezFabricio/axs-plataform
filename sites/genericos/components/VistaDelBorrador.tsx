import type { CSSProperties } from "react";
import type { ContenidoDeSitio } from "@axs/cms-client";
import { esMoldeGenerico } from "@axs/cms-client/moldes";
import { ProveedorDeMovimiento } from "@axs/secciones/basicos";
import { variablesDePaleta } from "@axs/secciones/paletas";
import { paletaDe } from "@/lib/metadatos";
import { TIPOGRAFIAS } from "@/lib/tipografias";
import { LenisProvider } from "./LenisProvider";
import { PaginaConAvisos } from "./PaginaConAvisos";

// Copiado de `sites/influencers/sabrina/components/VistaDelBorrador.tsx` (DP16, D50), con las fuentes del molde del borrador además de su paleta.

/**
 * El sitio tal como queda con lo que se está escribiendo en el editor. El layout de la vista previa no sabe nada del contenido
 * (`app/(vista-previa)/s/[slug]/vista-previa/layout.tsx` pone la paleta `lapacho` y las fuentes de marca personal, y
 * `PaginaConAvisos` no monta el proveedor): para que elegir otra paleta o otro estilo de animación se vea al costado sin
 * guardar, este contenedor trae las variables de la paleta del contenido que recibe, las fuentes del molde de ese contenido, pinta
 * con ellas su fondo y su texto, y monta su propio `ProveedorDeMovimiento` con el estilo de ese contenido y, adentro, el scroll
 * suave (`LenisProvider`), que sigue a ese estilo.
 *
 * Las fuentes van como clases del contenedor (cada una define `--fuente-titulos` y `--fuente-texto` ahí) y el contenedor vuelve a
 * pedir la fuente del texto: el `<body>` ya la tomó de la paleta y el molde de la vista previa, y una propiedad heredada no se
 * recalcula en los hijos.
 *
 * Un contenido de un molde que la aplicación no dibuja (uno a medida) o de una paleta sin valores lanza: `VistaEnVivo` deja lo
 * último que dibujó bien.
 */
export function VistaDelBorrador({ contenido }: { contenido: ContenidoDeSitio }) {
  const { molde } = contenido.ajustes;
  if (!esMoldeGenerico(molde)) throw new Error(`El molde ${molde} no se dibuja en la aplicación genérica.`);
  const estilo: CSSProperties = {
    ...(variablesDePaleta(paletaDe(contenido.ajustes)) as CSSProperties),
    background: "var(--fondo)",
    color: "var(--texto)",
    fontFamily: "var(--fuente-texto), system-ui, sans-serif",
    minHeight: "100svh",
  };
  return (
    <div className={TIPOGRAFIAS[molde].clases} style={estilo}>
      <ProveedorDeMovimiento estilo={contenido.ajustes.estiloDeAnimacion}>
        <LenisProvider>
          <PaginaConAvisos sitio={contenido} />
        </LenisProvider>
      </ProveedorDeMovimiento>
    </div>
  );
}
