import {
  ETIQUETAS_DE_SABRINA,
  FAMILIAS_DE_SABRINA,
  TIPOS_DE_SABRINA,
  VARIANTES_DE_SABRINA,
} from "./sabrina/claves";

export { TIPOS_DE_SABRINA } from "./sabrina/claves";

/**
 * Las claves de lo que un sitio puede usar: tipos de sección, variantes, familias de diseño,
 * paletas, estilos de animación e íconos. No son diseño: el diseño (componentes, paletas como
 * variables CSS) vive en `packages/secciones`. Este módulo no importa React ni nada de fuera de
 * `cms-client`, así lo usan el CMS (para restringir el panel) y el contrato (para tipar).
 */

/** Las secciones de catálogo: las que cualquier molde puede ofrecer. */
export const TIPOS_DE_CATALOGO = ["faq", "testimonios", "sobreMi", "contacto", "marcas", "comoTrabajo", "proposito"] as const;

/** Catálogo y después exclusivas, en ese orden. */
export const TIPOS_DE_SECCION = [...TIPOS_DE_CATALOGO, ...TIPOS_DE_SABRINA] as const;

export type TipoDeSeccion = (typeof TIPOS_DE_SECCION)[number];

export const VARIANTES = {
  faq: ["acordeon", "abierta"],
  testimonios: ["destacadoYLista"],
  sobreMi: ["fotoAlCostado"],
  contacto: ["formulario"],
  marcas: ["franja"],
  comoTrabajo: ["pasos"],
  proposito: ["frase"],
  ...VARIANTES_DE_SABRINA,
} as const satisfies Record<TipoDeSeccion, readonly string[]>;

export type VarianteDe<T extends TipoDeSeccion> = (typeof VARIANTES)[T][number];

/**
 * Cómo se ve cada variante, a grandes rasgos. La regla 5 del panel impide que más de dos secciones
 * visibles seguidas compartan familia. Se asignan mirando el componente, nunca para que pase un
 * orden en particular.
 */
export type Familia =
  | "portada"
  | "imagenYTexto"
  | "frase"
  | "mosaico"
  | "video"
  | "pasos"
  | "galeria"
  | "citas"
  | "franja"
  | "preguntas"
  | "formulario";

export const FAMILIAS = {
  faq: { acordeon: "preguntas", abierta: "preguntas" },
  testimonios: { destacadoYLista: "citas" },
  sobreMi: { fotoAlCostado: "imagenYTexto" },
  contacto: { formulario: "formulario" },
  marcas: { franja: "franja" },
  comoTrabajo: { pasos: "pasos" },
  proposito: { frase: "frase" },
  ...FAMILIAS_DE_SABRINA,
} as const satisfies { readonly [T in TipoDeSeccion]: { readonly [V in VarianteDe<T>]: Familia } };

export const CLAVES_DE_PALETA = ["sabrinaRosa", "sabrinaAlternativa"] as const;
export type ClavePaleta = (typeof CLAVES_DE_PALETA)[number];

export const CLAVES_DE_ESTILO = ["suave", "sin-animacion"] as const;
export type ClaveEstilo = (typeof CLAVES_DE_ESTILO)[number];

/** Los moldes que existen. Cada exclusiva lleva como prefijo la clave de su molde (`anclaDe`). */
export const CLAVES_DE_MOLDE = ["sabrina"] as const;
export type ClaveMolde = (typeof CLAVES_DE_MOLDE)[number];

/**
 * Los íconos que la clienta puede elegir: nombres de `@phosphor-icons/web` 2.1.2, en orden
 * alfabético. Que cada uno exista en esa versión lo comprueba un test del CMS, porque este paquete
 * no depende de Phosphor.
 */
export const ICONOS = [
  "arrow-right",
  "briefcase",
  "calendar-check",
  "camera",
  "chalkboard-simple",
  "chat-circle-text",
  "check-circle",
  "coffee",
  "confetti",
  "envelope-simple",
  "facebook-logo",
  "flower",
  "flower-lotus",
  "gift",
  "globe",
  "hand-heart",
  "handshake",
  "heart",
  "heart-straight",
  "house",
  "image",
  "instagram-logo",
  "lightbulb",
  "link",
  "linkedin-logo",
  "map-pin",
  "megaphone",
  "microphone",
  "music-notes",
  "palette",
  "phone",
  "pinterest-logo",
  "presentation-chart",
  "quotes",
  "rocket",
  "smiley",
  "sparkle",
  "spotify-logo",
  "star",
  "storefront",
  "sun",
  "target",
  "tiktok-logo",
  "users",
  "users-three",
  "video-camera",
  "whatsapp-logo",
  "x-logo",
  "youtube-logo",
] as const;

export type Icono = (typeof ICONOS)[number];

export const ETIQUETAS_DE_TIPO = {
  faq: "Preguntas frecuentes",
  testimonios: "Opiniones",
  sobreMi: "Sobre mí",
  contacto: "Contacto",
  marcas: "Marcas",
  comoTrabajo: "Cómo trabajo",
  proposito: "Propósito",
  ...ETIQUETAS_DE_SABRINA,
} as const satisfies Record<TipoDeSeccion, string>;

/**
 * Lo que la persona lee al elegir la paleta: el color, en palabras de todos los días. «Frambuesa» es una propuesta de
 * la tarea 17 para Fabricio (D94): «Alternativa» no decía cómo se ve (D59).
 */
export const ETIQUETAS_DE_PALETA = {
  sabrinaRosa: "Rosa",
  sabrinaAlternativa: "Frambuesa",
} as const satisfies Record<ClavePaleta, string>;

export const ETIQUETAS_DE_ESTILO = {
  suave: "Suave",
  "sin-animacion": "Sin animación",
} as const satisfies Record<ClaveEstilo, string>;

/**
 * El ancla de una sección en la página: la clave del tipo, sin el prefijo del molde cuando es una
 * exclusiva (`sabrinaPilares` da `pilares`). Los anclas de hoy (`#pilares`, `#contacto`, `#reels`)
 * no cambian.
 */
export function anclaDe(tipo: TipoDeSeccion): string {
  for (const molde of CLAVES_DE_MOLDE) {
    const resto = tipo.slice(molde.length);
    if (tipo.startsWith(molde) && /^[A-Z]/.test(resto)) {
      return resto.charAt(0).toLowerCase() + resto.slice(1);
    }
  }
  return tipo;
}

export function esVarianteDe(tipo: TipoDeSeccion, variante: string): boolean {
  if (!Object.hasOwn(VARIANTES, tipo)) return false;
  return (VARIANTES[tipo] as readonly string[]).includes(variante);
}
