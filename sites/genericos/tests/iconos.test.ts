import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

/**
 * Los íconos que dibujan los componentes del paquete y de la aplicación y que la persona no elige (D46, D49): no están en
 * `ICONOS`, así que ningún test del catálogo los mira. Tienen que existir en las tres hojas de `@phosphor-icons/web` que
 * carga `app/globals.css` (`light`, `regular` y `fill`): un nombre que no existe se dibuja vacío, sin error.
 */

// `drop` es la silueta de un producto y `x` cierra su ficha (tarea 8 del molde de perfumerías); `storefront` y `arrow-left` los
// dibujan el local y la pasarela de las tareas 10 y 11, y se suman ya (M10 del escaneo).
// `check` es la tilde de lo que incluye cada propuesta (tarea 14). `whatsapp-logo` es el del botón flotante, en `fill` (revisión
// final de los moldes): está también en `ICONOS`, pero el flotante lo dibuja aunque ninguna sección lo elija.
const ICONOS_FIJOS = ["user", "caret-left", "caret-right", "arrow-up-right", "warning-circle", "image", "play", "drop", "x", "storefront", "arrow-left", "check", "whatsapp-logo"];
const PESOS = { light: ".ph-light", regular: ".ph", fill: ".ph-fill" } as const;

const requerir = createRequire(import.meta.url);

function hojaDe(peso: keyof typeof PESOS): string {
  return readFileSync(requerir.resolve(`@phosphor-icons/web/${peso}`), "utf8");
}

describe("los íconos fijos de los componentes", () => {
  it.each(Object.keys(PESOS) as Array<keyof typeof PESOS>)("existen en la hoja %s", (peso) => {
    const hoja = hojaDe(peso);
    const faltan = ICONOS_FIJOS.filter((icono) => !hoja.includes(`${PESOS[peso]}.ph-${icono}:before`));

    expect(faltan).toEqual([]);
  });

  it("el test ve un ícono que no existe", () => {
    expect(hojaDe("regular").includes(".ph.ph-no-existe:before")).toBe(false);
  });
});
