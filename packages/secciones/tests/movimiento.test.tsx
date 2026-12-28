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
  // de «Escribinos.» no se acercaba y la regla de menos movimiento tampoco valía. Lo único que un archivo sin `use client` puede tomar
  // de uno con `use client` es un componente (para dibujarlo) o un hook (lo llama solo otro archivo de cliente); con `import` o con
  // `export … from` (un barril).
  it("ningún archivo sin use client toma de un archivo con use client algo que no sea un componente o un hook", () => {
    const fuentes = archivosDe(join(RAIZ, "src"), [".ts", ".tsx"]);
    const archivos = new Map(fuentes.map((archivo) => [relative(RAIZ, archivo), readFileSync(archivo, "utf8")]));

    expect(archivos.size).toBeGreaterThan(10);
    expect(tomasDeCliente(archivos)).toEqual([]);
  });

  describe("la guarda ve cada forma de tomar", () => {
    const CLIENTE = `"use client";\nexport const CON_MOVIMIENTO = "";\nexport function pausarLosGiros() {}\nexport function Boton() {}\nexport function useAlgo() {}\n`;
    const conUno = (archivo: string) => new Map([["src/cliente.ts", CLIENTE], ["src/hoja.ts", archivo]]);

    it("una constante con import", () => {
      expect(tomasDeCliente(conUno(`import { CON_MOVIMIENTO } from "./cliente";`))).toEqual(["src/hoja.ts: CON_MOVIMIENTO"]);
    });
    it("una constante reexportada con export … from (un barril)", () => {
      expect(tomasDeCliente(conUno(`export { CON_MOVIMIENTO as CONSULTA } from "./cliente";`))).toEqual(["src/hoja.ts: CON_MOVIMIENTO"]);
    });
    it("una función en minúscula", () => {
      expect(tomasDeCliente(conUno(`import { pausarLosGiros } from "./cliente";`))).toEqual(["src/hoja.ts: pausarLosGiros"]);
    });
    it("un componente, un hook o un tipo, no; y un archivo con use client puede tomar cualquier cosa", () => {
      expect(tomasDeCliente(conUno(`import { Boton, useAlgo, type Algo } from "./cliente";\nimport type { Otro } from "./cliente";`))).toEqual([]);
      expect(tomasDeCliente(conUno(`"use client";\nimport { CON_MOVIMIENTO, pausarLosGiros } from "./cliente";`))).toEqual([]);
    });
  });
});

/**
 * Lo que los archivos sin `use client` toman de uno con `use client` (por `import { … } from` o `export { … } from` relativos) y no es un
 * componente (`Mayúscula` y minúsculas), un hook (`useAlgo`) ni un tipo. `archivos` va de la ruta (relativa al paquete) a su texto.
 */
function tomasDeCliente(archivos: ReadonlyMap<string, string>): string[] {
  const esDeCliente = (texto: string) => /^\s*["']use client["']/.test(texto);
  const resolver = (desde: string, especificador: string): string | undefined => {
    if (!especificador.startsWith(".")) return undefined;
    const base = join(desde, "..", especificador);
    return [`${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")].find((ruta) => archivos.has(ruta));
  };
  const tomadas: string[] = [];
  for (const [archivo, texto] of archivos) {
    if (esDeCliente(texto)) continue;
    for (const [, tipo, nombres, especificador] of texto.matchAll(/(?:import|export)\s+(type\s+)?\{([^}]*)\}\s+from\s+"([^"]+)"/g)) {
      const destino = resolver(archivo, especificador!);
      if (tipo !== undefined || destino === undefined || !esDeCliente(archivos.get(destino)!)) continue;
      for (const parte of nombres!.split(",").map((trozo) => trozo.trim()).filter((trozo) => trozo !== "" && !trozo.startsWith("type "))) {
        const nombre = parte.split(/\s+as\s+/)[0]!;
        if (!/^[A-Z][a-z]/.test(nombre) && !/^use[A-Z]/.test(nombre)) tomadas.push(`${archivo}: ${nombre}`);
      }
    }
  }
  return tomadas;
}
