import type { CSSProperties } from "react";

/**
 * La clase de cada peso en Phosphor web: `light` y `fill` llevan su nombre, pero el regular es la clase `ph`
 * (no existe `ph-regular`: el ícono no se vería).
 */
const CLASE_DEL_PESO = { light: "ph-light", regular: "ph", fill: "ph-fill" } as const;

/**
 * Icono de la libreria Phosphor via web font (regla anti-IA: iconos de libreria,
 * nunca SVG dibujados a mano). El nombre llega como string desde el contenido del
 * CMS, ej. "video-camera" -> <i class="ph-light ph-video-camera">. El paquete no importa CSS: el sitio carga
 * las hojas de `@phosphor-icons/web` (light, regular y fill).
 */
export function Icono({
  nombre,
  peso = "light",
  size = 24,
  color = "var(--acento)",
  style,
}: {
  nombre: string;
  peso?: "light" | "regular" | "fill";
  size?: number;
  color?: string;
  style?: CSSProperties;
}) {
  return (
    <i
      className={`${CLASE_DEL_PESO[peso]} ph-${nombre}`}
      aria-hidden="true"
      style={{ fontSize: size, color, lineHeight: 1, ...style }}
    />
  );
}
