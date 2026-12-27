import { ImageResponse } from "next/og";
import { obtenerSitio } from "@axs/cms-client";
import { SLUG_DEL_SITIO } from "@/lib/sitio";
import { paletaDe } from "@/lib/metadatos";

/**
 * El ícono de la pestaña (sección 14 del diseño): la gota sola, en el acento de la paleta del sitio sobre su fondo. No lleva la inicial
 * ni el nombre, así no depende del nombre del negocio (todavía no está decidido). Los colores salen de la paleta, la misma que dibuja la
 * página. Es nuevo: Casa Benítez no tiene ícono propio.
 */
export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default async function Icono() {
  const { ajustes } = await obtenerSitio(SLUG_DEL_SITIO);
  const paleta = paletaDe(ajustes);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: paleta.fondo }}>
        <div style={{ width: 34, height: 34, borderRadius: 17, background: paleta.acento }} />
      </div>
    ),
    { ...size },
  );
}
