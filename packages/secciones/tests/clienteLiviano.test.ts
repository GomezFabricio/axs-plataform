import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { alcanzadosDesde, archivosDeCliente, fuenteDe, importacionesDeValor, leer, resolutorLocal } from "./soporte/guardias";
import { join } from "node:path";

/**
 * Lo que un componente de cliente importa viaja al navegador (la misma regla que vigila el sitio, ahora para los
 * componentes que viven en el paquete). Un archivo `"use client"` del paquete, y nada de lo que él importa, puede
 * arrastrar la entrada principal de `@axs/cms-client` (Zod y el cliente HTTP), `zod`, ni la parte pesada del
 * propio paquete (su entrada principal, el renderizador y las paletas): usa `@axs/cms-client/claves`, los
 * archivos livianos (`acciones`, `archivos`, `basicos`, `vistaPrevia`) y los tipos con `import type`, que se borran al compilar.
 *
 * Las entradas livianas que los sitios importan desde fuera (`./acciones`, `./basicos` y `./vista-previa` del `package.json`) también
 * son semillas: un componente de cliente de un sitio las trae al navegador aunque ningún archivo del paquete lo haga.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const MODULOS_PESADOS = new Set(["@axs/cms-client", "@axs/secciones", "zod"]);
/** Archivos y carpetas del paquete que un componente de cliente no puede traer. */
const LOCALES_PESADOS = ["src/index.ts", "src/renderizador/", "src/paletas/", "src/catalogo/registro.ts"];
/** Las rutas del paquete pensadas para componentes de cliente (`exports` de su `package.json`, sin las pesadas). */
const ENTRADAS_LIVIANAS = ["src/acciones.ts", "src/basicos/index.ts", "src/vistaPrevia/index.ts"];

/** Las demás rutas: la entrada principal y las paletas (de servidor) y las guardias y el dispositivo de mentira (de tests). */
const RUTAS_QUE_NO_VAN_AL_NAVEGADOR = ["src/index.ts", "src/paletas/index.ts", "tests/soporte/guardias.ts", "tests/soporte/dispositivo.ts"];

const resolver = resolutorLocal(RAIZ);

function alcanzadosPorElCliente(): Map<string, string> {
  return alcanzadosDesde(RAIZ, [...archivosDeCliente(RAIZ, ["src"]), ...ENTRADAS_LIVIANAS], resolver);
}

describe("lo que llega al navegador desde el paquete", () => {
  const alcanzados = alcanzadosPorElCliente();

  it("hay componentes de cliente que mirar", () => {
    const deCliente = archivosDeCliente(RAIZ, ["src"]);
    expect(deCliente).toContain("src/basicos/Reveal.tsx");
    expect(deCliente).toContain("src/catalogo/contacto/Formulario.tsx");
    expect(deCliente).toContain("src/catalogo/faq/Acordeon.tsx");
    // Lo liviano que usan los de cliente (los del paquete y los de los sitios) tiene que estar dentro de lo que se mira.
    for (const liviano of ["src/enlaces.ts", "src/formulario.ts", "src/archivos.ts", "src/basicos/Icono.tsx", "src/basicos/Reveal.tsx"]) {
      expect(alcanzados.has(liviano), liviano).toBe(true);
    }
  });

  it("cada ruta del paquete está clasificada: liviana (se vigila) o pesada o de tests (no va al navegador)", () => {
    const { exports } = JSON.parse(readFileSync(join(RAIZ, "package.json"), "utf8")) as { exports: Record<string, string> };
    const clasificadas = new Set([...ENTRADAS_LIVIANAS, ...RUTAS_QUE_NO_VAN_AL_NAVEGADOR]);

    const sinClasificar = Object.entries(exports)
      .filter(([, archivo]) => !clasificadas.has(archivo.replace(/^\.\//, "")))
      .map(([ruta]) => ruta);

    expect(sinClasificar).toEqual([]);
  });

  it("ningún archivo que llega al cliente importa una entrada pesada como valor", () => {
    const pesadas = [...alcanzados].flatMap(([archivo, origen]) => {
      return importacionesDeValor(leer(join(RAIZ, archivo))).flatMap((modulo) => {
        const local = resolver(archivo, modulo);
        const esPesado = MODULOS_PESADOS.has(modulo) || (local !== undefined && LOCALES_PESADOS.some((pesado) => local === pesado || (pesado.endsWith("/") && local.startsWith(pesado))));
        return esPesado ? [`${archivo} (desde ${origen}) importa «${modulo}»`] : [];
      });
    });

    expect(pesadas).toEqual([]);
  });

  it("el detector ve un import de valor y deja pasar los de tipo", () => {
    const fuente = fuenteDe;

    expect(importacionesDeValor(fuente('import { anclaDe, type Seccion } from "@axs/cms-client";'))).toEqual(["@axs/cms-client"]);
    expect(importacionesDeValor(fuente('import type { Seccion } from "@axs/cms-client";'))).toEqual([]);
    expect(importacionesDeValor(fuente('import { type Seccion, type Ajustes } from "@axs/cms-client";'))).toEqual([]);
    expect(importacionesDeValor(fuente('import { anclaDe } from "@axs/cms-client/claves";'))).toEqual(["@axs/cms-client/claves"]);
    expect(importacionesDeValor(fuente('export * from "./otro";'))).toEqual(["./otro"]);
  });
});
