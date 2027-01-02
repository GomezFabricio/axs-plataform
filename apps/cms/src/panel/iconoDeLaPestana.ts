import { TEXTOS_DEL_PANEL } from "./textos";

/**
 * El ícono de la pestaña del navegador (favicon) del panel: la «a» de Axs sobre el cuadrado de tinta, como
 * el ícono chico de la marca (`Icono`). Reemplaza al de Payload (`admin.meta.icons`). Es un SVG de texto
 * escrito acá, como dirección `data:`: no hace falta un archivo en `public/` (el `Dockerfile` no copia esa
 * carpeta) ni dibujar ningún trazo. Los colores son `--tinta` y `--fondo` de `panel.css` en hexadecimal,
 * porque el ícono no lee las variables CSS.
 */

const TINTA = "#152527";
const FONDO = "#ffffff";

const SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
  `<rect width="32" height="32" rx="8" fill="${TINTA}"/>` +
  `<text x="16" y="22" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="20" font-weight="700" fill="${FONDO}">` +
  `${TEXTOS_DEL_PANEL.axs.inicial}</text></svg>`;

export const ICONO_DE_LA_PESTANA = `data:image/svg+xml,${encodeURIComponent(SVG)}`;
