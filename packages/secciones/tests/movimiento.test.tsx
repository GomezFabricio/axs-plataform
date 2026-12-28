import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProveedorDeMovimiento, Reveal, seMueveSegun, useSeMueve } from "../src";
import { RespuestaDelAcordeon } from "../src/catalogo/faq/Acordeon";
import { archivosDe } from "./soporte/guardias";

/**
 * Los estilos de animación (diseño, sección 7): `suave` es el movimiento de hoy y `sin-animacion` se comporta
 * como quien pidió menos movimiento. Una sola función pregunta si algo se mueve (`useSeMueve`); el dispositivo se
 * le pregunta solo en `movimiento/seMueve.ts`.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));

/** Dibuja lo que `useSeMueve` dice dentro de un proveedor, para leerlo sin tocar el DOM. */
function Lectura() {
  return <>{String(useSeMueve())}</>;
}

describe("con sin-animacion no hay estados iniciales ocultos", () => {
  it("Reveal con suave arranca oculto y desplazado (el movimiento de hoy)", () => {
    const html = renderToStaticMarkup(
      <ProveedorDeMovimiento estilo="suave">
        <Reveal>Un hijo</Reveal>
      </ProveedorDeMovimiento>,
    );

    expect(html).toContain("opacity:0");
    expect(html).toContain("transform:");
  });

  it("Reveal con sin-animacion dibuja a su hijo sin opacity:0 ni transform", () => {
    const html = renderToStaticMarkup(
      <ProveedorDeMovimiento estilo="sin-animacion">
        <Reveal>Un hijo</Reveal>
      </ProveedorDeMovimiento>,
    );

    expect(html).toContain("Un hijo");
    expect(html).not.toContain("opacity");
    expect(html).not.toContain("transform");
  });

  it("Reveal sin proveedor se mueve igual que con suave (un sitio que no lo monta no cambia)", () => {
    expect(renderToStaticMarkup(<Reveal>Un hijo</Reveal>)).toContain("opacity:0");
  });

  it("la respuesta del acordeón con suave arranca sin alto ni opacidad, y con sin-animacion ya está a la vista", () => {
    const conSuave = renderToStaticMarkup(
      <ProveedorDeMovimiento estilo="suave">
        <RespuestaDelAcordeon texto="La respuesta" />
      </ProveedorDeMovimiento>,
    );
    const sinAnimacion = renderToStaticMarkup(
      <ProveedorDeMovimiento estilo="sin-animacion">
        <RespuestaDelAcordeon texto="La respuesta" />
      </ProveedorDeMovimiento>,
    );

    expect(conSuave).toContain("opacity:0");
    expect(conSuave).toContain("height:0");
    expect(sinAnimacion).toContain("La respuesta");
    expect(sinAnimacion).not.toContain("opacity:0");
    expect(sinAnimacion).not.toContain("height:0");
  });
});

describe("useSeMueve", () => {
  it("es verdadero con suave y falso con sin-animacion, aunque el dispositivo no pida menos movimiento", () => {
    // En el servidor el dispositivo no pide menos movimiento: lo único que cambia la respuesta es el estilo.
    const con = (estilo: "suave" | "sin-animacion") =>
      renderToStaticMarkup(
        <ProveedorDeMovimiento estilo={estilo}>
          <Lectura />
        </ProveedorDeMovimiento>,
      );

    expect(con("suave")).toContain("true");
    expect(con("sin-animacion")).toContain("false");
  });

  it("sin proveedor se mueve (es el estilo de hoy)", () => {
    expect(renderToStaticMarkup(<Lectura />)).toBe("true");
  });

  it("seMueveSegun: solo se mueve con suave y con un dispositivo que no pide menos movimiento", () => {
    expect(seMueveSegun("suave", false)).toBe(true);
    expect(seMueveSegun("suave", true)).toBe(false);
    expect(seMueveSegun("sin-animacion", false)).toBe(false);
    expect(seMueveSegun("sin-animacion", true)).toBe(false);
  });

  it("el proveedor pone el estilo en un contenedor que no ocupa lugar (data-movimiento)", () => {
    const html = renderToStaticMarkup(
      <ProveedorDeMovimiento estilo="sin-animacion">
        <p>Hijo</p>
      </ProveedorDeMovimiento>,
    );

    expect(html).toContain('data-movimiento="sin-animacion"');
    expect(html).toContain("display:contents");
  });
});

describe("nadie más pregunta al dispositivo", () => {
  it("useReducedMotion y prefers-reduced-motion en JavaScript aparecen solo en movimiento/consultas.ts", () => {
    const archivos = archivosDe(join(RAIZ, "src"), [".ts", ".tsx"]);
    const hallados = archivos
      .map((archivo) => relative(RAIZ, archivo))
      .filter((archivo) => /useReducedMotion|prefers-reduced-motion/.test(readFileSync(join(RAIZ, archivo), "utf8")));

    expect(archivos.length).toBeGreaterThan(10);
    expect(hallados).toEqual(["src/movimiento/consultas.ts"]);
  });
});

describe("la decisión se puede llamar desde un componente de servidor", () => {
  const empiezaConUseClient = (archivo: string) => /^\s*["']use client["']/.test(readFileSync(join(RAIZ, archivo), "utf8"));

  it("seMueveSegun vive en un archivo sin use client y los barriles lo reexportan de ahí", () => {
    expect(empiezaConUseClient("src/movimiento/seMueveSegun.ts")).toBe(false);
    expect(empiezaConUseClient("src/movimiento/seMueve.ts")).toBe(true);
    const barril = readFileSync(join(RAIZ, "src/movimiento/index.ts"), "utf8");
    expect(barril).toMatch(/export \{ seMueveSegun \} from "\.\/seMueveSegun"/);
  });

  // Tarea 17: `conFoto.css.ts` (de un componente de servidor) tomaba `CON_MOVIMIENTO` de `seMueve.ts`; en el servidor, todo lo que
  // exporta un archivo de cliente es una referencia que lanza al llamarla, y la hoja salía con `@media function(){throw …}`: la foto
  // de «Escribinos.» no se acercaba y la regla de menos movimiento tampoco valía.
  it("ningún archivo sin use client toma una constante de un archivo con use client: en un componente de servidor llegaría como una función", () => {
    const fuentes = archivosDe(join(RAIZ, "src"), [".ts", ".tsx"]);
    const resolver = (desde: string, especificador: string): string | undefined => {
      if (!especificador.startsWith(".")) return undefined;
      const base = join(desde, "..", especificador);
      return [`${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")].find((ruta) => fuentes.includes(ruta));
    };
    const tomadas: string[] = [];
    for (const archivo of fuentes) {
      if (empiezaConUseClient(relative(RAIZ, archivo))) continue;
      for (const [, tipo, nombres, especificador] of readFileSync(archivo, "utf8").matchAll(/import\s+(type\s+)?\{([^}]*)\}\s+from\s+"([^"]+)"/g)) {
        const destino = resolver(archivo, especificador!);
        if (tipo !== undefined || destino === undefined || !empiezaConUseClient(relative(RAIZ, destino))) continue;
        for (const nombre of nombres!.split(",").map((parte) => parte.trim().split(/\s+as\s+/)[0]!)) {
          if (/^[A-Z][A-Z0-9_]+$/.test(nombre)) tomadas.push(`${relative(RAIZ, archivo)}: ${nombre}`);
        }
      }
    }

    expect(fuentes.length).toBeGreaterThan(10);
    expect(tomadas).toEqual([]);
  });
});
