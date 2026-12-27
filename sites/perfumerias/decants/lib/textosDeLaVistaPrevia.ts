// Copiado de `sites/perfumerias/casa-benitez/lib/textosDeLaVistaPrevia.ts` (D18, D36).

/**
 * Los textos de la página que explica que la vista previa venció o no se pudo abrir. Son del propio sitio y no del
 * CMS: se leen cuando no hay contenido del CMS que mostrar (el token no valió) y no cambian entre sitios del mismo
 * diseño. Quien los lee es el cliente que acaba de apretar «Vista previa» en su panel.
 */
export const TEXTOS_DE_LA_VISTA_PREVIA = {
  titulo: "La vista previa venció o no se pudo abrir",
  explicacion: "Por seguridad, la vista previa dura pocos minutos. Volvé al panel y abrila de nuevo con el botón «Vista previa».",
} as const;
