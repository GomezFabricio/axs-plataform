import type { CSSProperties, ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { ProveedorDeMovimiento, SitioNoDisponible as PaginaNoDisponible } from "@axs/secciones/basicos";
import { PALETA_NEUTRA, estiloDeLaRaiz } from "@axs/secciones/paletas";
import { CabeceraDeAxs } from "@/components/CabeceraDeAxs";
import { PieDeAxs } from "@/components/PieDeAxs";
import { BotonAlAlta } from "@/components/vidriera/BotonAlAlta";
import { EnlacesDelPie } from "@/components/vidriera/EnlacesDelPie";
import { MenuDeLaVidriera } from "@/components/vidriera/MenuDeLaVidriera";
import { leerOpcionesDelAlta, leerVidriera } from "@/lib/contenido";
import { FUENTES_DE_AXS } from "@/lib/fuentes";
import { VIEWPORT_SIN_SERVICIO, metadatosDelLayout, paletaDe, viewportDe } from "@/lib/metadatos";
import { PEDIDOS_DE_LA_VIDRIERA, enlacesDelPie, menuDe, seccionDe, textoDelBotonDelGenerico } from "@/lib/paginas";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import "../globals.css";
import "./vidriera.css";

// El layout raíz de la vidriera (D34): sus páginas leen el contenido del sitio de Axs en el CMS, y por eso viven aparte del grupo
// `(marco)`, donde el alta y el arrepentimiento se dibujan aunque el CMS no responda. Pasar de un grupo al otro es una carga completa.
//
// - La paleta que Axs elige en el panel (`axsDia` o `axsNoche`) va en `<html>`, y el body, la cabecera y el pie la toman de ahí (D35).
// - «Saltar al contenido» es lo primero que se enfoca; después, la cabecera del marco con el menú en su hueco y el botón al alta al final,
//   después del de arrepentimiento (D100), y el pie del marco con los enlaces de la vidriera. El botón de arrepentimiento y las
//   condiciones del alta los pone el marco (D47).
// - Sin servicio (`noDisponible`), la página neutra con la paleta neutra y `noindex`, dentro de la cabecera y el pie del marco sin sus
//   huecos: nada del contenido, y el botón de arrepentimiento sigue en la primera pantalla (sección 15, D88).
// - No monta Lenis (D22, D56). `ProveedorDeMovimiento` le pasa a las secciones el estilo de animación elegido.
export async function generateMetadata(): Promise<Metadata> {
  return metadatosDelLayout(await leerVidriera());
}

export async function generateViewport(): Promise<Viewport> {
  const lectura = await leerVidriera();
  return lectura.estado === "noDisponible" ? VIEWPORT_SIN_SERVICIO : viewportDe(lectura.contenido.ajustes);
}

/** El botón de la cabecera, más bajo que el de una sección. En el celular no va: la cabecera deja lugar al menú. */
const BOTON_DE_LA_CABECERA: CSSProperties = { minHeight: 44, paddingBlock: 11, paddingInline: 20 };

export default async function LayoutDeLaVidriera({ children }: { children: ReactNode }) {
  const lectura = await leerVidriera();
  if (lectura.estado === "noDisponible") {
    return (
      <html lang="es-AR" className={FUENTES_DE_AXS} style={estiloDeLaRaiz(PALETA_NEUTRA) as CSSProperties}>
        <body>
          <a href="#contenido" className="saltar-al-contenido">
            {TEXTOS_DEL_SITIO.saltarAlContenido}
          </a>
          <CabeceraDeAxs />
          {/* La página neutra del paquete trae su propio <main>, sin id: el salto lleva a lo que la envuelve. */}
          <div id="contenido" className="flex-1">
            <PaginaNoDisponible mensaje={lectura.mensaje} />
          </div>
          <PieDeAxs />
        </body>
      </html>
    );
  }
  const { contenido } = lectura;
  const { ajustes } = contenido;
  const opciones = await leerOpcionesDelAlta();
  const portada = seccionDe(contenido, "axsPortada");
  return (
    <html lang="es-AR" className={FUENTES_DE_AXS} style={estiloDeLaRaiz(paletaDe(ajustes), ajustes.paleta) as CSSProperties}>
      <body>
        <a href="#contenido" className="saltar-al-contenido">
          {TEXTOS_DEL_SITIO.saltarAlContenido}
        </a>
        <ProveedorDeMovimiento estilo={ajustes.estiloDeAnimacion}>
          <CabeceraDeAxs
            acciones={
              portada === null ? null : (
                <div className="max-[760px]:hidden">
                  <BotonAlAlta texto={textoDelBotonDelGenerico(portada, opciones)} pedido={PEDIDOS_DE_LA_VIDRIERA.generico} estilo={BOTON_DE_LA_CABECERA} />
                </div>
              )
            }
          >
            <MenuDeLaVidriera etiqueta={TEXTOS_DEL_SITIO.vidriera.menu} entradas={menuDe(contenido, opciones)} />
          </CabeceraDeAxs>
          <main id="contenido">{children}</main>
          <PieDeAxs lema={ajustes.pie.descripcion} nota={ajustes.pie.nota}>
            <EnlacesDelPie etiqueta={TEXTOS_DEL_SITIO.vidriera.enlacesDelPie} enlaces={enlacesDelPie(contenido, opciones)} />
          </PieDeAxs>
        </ProveedorDeMovimiento>
      </body>
    </html>
  );
}
