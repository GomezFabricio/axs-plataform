import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { alcanzadosDesde, archivosDeCliente, importacionesDeValor, leer, resolutorLocal } from "@axs/secciones/guardias";
import { describe, expect, it } from "vitest";

/**
 * Lo que un componente de cliente importa viaja al navegador (como en el sitio de Sabrina, `tests/clienteLiviano.test.ts`).
 * Las entradas principales de `@axs/cms-client` (Zod y el cliente HTTP) y de `@axs/secciones` (el renderizador y las
 * paletas) no pueden llegar a un archivo `"use client"` ni a nada que él importe: se usan las rutas livianas
 * (`@axs/cms-client/claves`, `@axs/secciones/basicos`) y los tipos con `import type`, que se borran. El proxy tampoco las
 * trae: corre en cada pedido.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const ENTRADAS_PESADAS = new Set(["@axs/cms-client", "@axs/secciones", "zod"]);

/**
 * La vista al costado del editor (tarea 9b) dibuja la página entera en el navegador del panel, así que trae el renderizador y el
 * registro de `@axs/secciones`: la única excepción, y solo a esa entrada. Nunca trae el cliente del CMS ni Zod, y ninguna página
 * pública ni la de «venció» la importan (vive en su propia ruta, que Next separa del resto).
 */
const VISTA_EN_VIVO = "components/VistaEnVivoGenerica.tsx";
const PERMITIDAS_EN_LA_VISTA_EN_VIVO = new Set(["@axs/secciones"]);

const resolver = resolutorLocal(RAIZ, { alias: true });

function pesadasEn(alcanzados: Map<string, string>, permitidas: ReadonlySet<string> = new Set()): string[] {
  return [...alcanzados].flatMap(([archivo, origen]) =>
    importacionesDeValor(leer(join(RAIZ, archivo)))
      .filter((modulo) => ENTRADAS_PESADAS.has(modulo) && !permitidas.has(modulo))
      .map((modulo) => `${archivo} (desde ${origen}) importa «${modulo}»`),
  );
}

describe("lo que llega al navegador", () => {
  const alcanzados = alcanzadosDesde(
    RAIZ,
    archivosDeCliente(RAIZ, ["components", "lib", "app"]).filter((archivo) => archivo !== VISTA_EN_VIVO),
    resolver,
  );

  it("hay componentes de cliente que mirar", () => {
    expect(alcanzados.has("components/LenisProvider.tsx")).toBe(true);
  });

  it("ningún archivo que llega al cliente importa las entradas pesadas como valor", () => {
    expect(pesadasEn(alcanzados)).toEqual([]);
  });
});

describe("lo que trae el proxy", () => {
  const delProxy = alcanzadosDesde(RAIZ, ["proxy.ts"], resolver);

  it("mira el proxy y lo que importa de la aplicación", () => {
    expect(delProxy.has("proxy.ts")).toBe(true);
    expect(delProxy.has("lib/host.ts")).toBe(true);
  });

  it("ni el proxy ni lo que importa traen las entradas pesadas", () => {
    expect(pesadasEn(delProxy)).toEqual([]);
  });
});

describe("lo que llega al navegador en la vista al costado del editor", () => {
  const delMarco = alcanzadosDesde(RAIZ, [VISTA_EN_VIVO], resolver);

  it("es de cliente y trae la página entera", () => {
    expect(archivosDeCliente(RAIZ, ["components"])).toContain(VISTA_EN_VIVO);
    expect(delMarco.has("components/PaginaGenerica.tsx")).toBe(true);
    expect(delMarco.has("lib/registro.ts")).toBe(true);
  });

  it("puede traer la entrada de `@axs/secciones` (dibuja la página en el navegador) pero ni el cliente del CMS ni Zod", () => {
    expect(pesadasEn(delMarco, PERMITIDAS_EN_LA_VISTA_EN_VIVO)).toEqual([]);
    // La excepción es real: sin ella la guardia de las páginas públicas la rechazaría.
    expect(pesadasEn(delMarco).length).toBeGreaterThan(0);
  });

  it("ni el layout de la vista previa, ni la página que explica que venció, ni el sitio público la importan", () => {
    const publicas = [
      "app/(vista-previa)/s/[slug]/vista-previa/layout.tsx",
      "app/(vista-previa)/s/[slug]/vista-previa/no-disponible/page.tsx",
      "app/(sitio)/s/[slug]/layout.tsx",
      "app/(sitio)/s/[slug]/page.tsx",
    ];
    const alcanzadasPorLasPublicas = alcanzadosDesde(RAIZ, publicas, resolver);

    expect(alcanzadasPorLasPublicas.has(VISTA_EN_VIVO)).toBe(false);
    expect(alcanzadasPorLasPublicas.has("lib/vistaEnVivo.ts")).toBe(false);
  });
});
