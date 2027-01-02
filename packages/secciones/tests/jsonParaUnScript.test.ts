import { describe, expect, it } from "vitest";
import { jsonParaUnScript } from "../src/jsonParaUnScript";

/**
 * El JSON de unos datos estructurados, listo para escribirlo dentro de `<script type="application/ld+json">` (D109 del
 * proyecto 3, DP15): lo que podría cerrar el script o cambiar cómo se lee va escapado, y sigue siendo el mismo JSON. Lo
 * comparten el sitio de Sabrina y la aplicación genérica: es una barrera de seguridad y copiada no se arreglaría en las dos.
 */

describe("jsonParaUnScript", () => {
  it("escapa <, >, &, U+2028 y U+2029", () => {
    expect(jsonParaUnScript({ texto: "a</script><b>&\u2028\u2029" })).toBe('{"texto":"a\\u003c/script\\u003e\\u003cb\\u003e\\u0026\\u2028\\u2029"}');
  });

  it("lo escapado dice lo mismo que el original", () => {
    const valor = { descripcion: 'Hola</script><script>alert("hola")</script> <!-- & chau\u2028\u2029', lista: [1, null, true] };

    expect(JSON.parse(jsonParaUnScript(valor))).toEqual(valor);
  });

  it("sin esos caracteres es el JSON de siempre", () => {
    const valor = { name: "Rocío Villalba", sameAs: ["https://example.com/rocio"] };

    expect(jsonParaUnScript(valor)).toBe(JSON.stringify(valor));
  });
});
