/**
 * Lo que, dentro de un `<script>`, podría cerrarlo o cambiar cómo se lee, con su escape de JSON. Los textos de los datos
 * estructurados vienen de los ajustes que se editan en el panel: un `</script>` en la descripción del pie cerraría el script
 * y lo que sigue correría como código en el navegador de quien mira, también en la vista previa del borrador.
 */
const ESCAPES_DENTRO_DE_UN_SCRIPT: Readonly<Record<string, string>> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

/**
 * El JSON de un valor listo para escribirlo dentro de `<script type="application/ld+json">` (D109 del proyecto 3): escapado,
 * sigue siendo el mismo JSON para los buscadores. Lo usan el sitio de Sabrina y la aplicación genérica (D43): es una barrera
 * de seguridad, y copiada un arreglo en una no llegaría a la otra. Se importa por `@axs/secciones/json-para-un-script`, una
 * entrada sin React.
 */
export function jsonParaUnScript(valor: unknown): string {
  return JSON.stringify(valor).replace(/[<>&\u2028\u2029]/g, (caracter) => ESCAPES_DENTRO_DE_UN_SCRIPT[caracter] ?? caracter);
}
