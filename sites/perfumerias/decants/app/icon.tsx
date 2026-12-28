import { ImageResponse } from "next/og";
import { SitioNoDisponible, obtenerSitio } from "@axs/cms-client";
import { SLUG_DEL_SITIO } from "@/lib/sitio";
import { PALETA_DECANTS_BOTELLA, PALETA_NEUTRA, type PaletaDelCatalogo } from "@axs/secciones/paletas";
import { paletaDe } from "@/lib/metadatos";

/**
 * El ícono de la pestaña (sección 14 del diseño): la gota sola, en el acento de la paleta del sitio sobre su fondo. No lleva la inicial
 * ni el nombre, así no depende del nombre del negocio (todavía no está decidido). Los colores salen de la paleta, la misma que dibuja la
 * página. Es nuevo: Casa Benítez, que se quitó, no tenía ícono propio.
 *
 * El ícono no es motivo para que la pestaña falle: si el CMS no responde (o manda una paleta que no es de este sitio) se dibuja con la
 * paleta Botella, la de siempre del sitio. Sin servicio (el sitio muestra la página neutra, sección 18 del diseño de cobros) se dibuja
 * con la paleta neutra: la pestaña tampoco lleva los colores del sitio.
 */
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

async function paletaDelSitio(): Promise<PaletaDelCatalogo> {
  try {
    const { ajustes } = await obtenerSitio(SLUG_DEL_SITIO);
    return paletaDe(ajustes);
  } catch (error) {
    return error instanceof SitioNoDisponible ? PALETA_NEUTRA : PALETA_DECANTS_BOTELLA;
  }
}

export default async function Icono() {
  const paleta = await paletaDelSitio();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: paleta.fondo }}>
        <div style={{ width: 34, height: 34, borderRadius: 17, background: paleta.acento }} />
      </div>
    ),
    { ...size },
  );
}
