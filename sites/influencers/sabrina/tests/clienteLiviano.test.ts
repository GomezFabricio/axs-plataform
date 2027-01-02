import { fileURLToPath } from "node:url";
import { alcanzadosDesde, archivosDeCliente, fuenteDe, importacionesDeValor, leer, resolutorLocal } from "@axs/secciones/guardias";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Lo que un componente de cliente importa viaja al navegador. Las entradas principales de `@axs/cms-client`
 * (que arrastra Zod y el cliente HTTP) y de `@axs/secciones` (el renderizador y las paletas) no pueden
 * llegar a un archivo `"use client"` ni a nada que él importe: los componentes de cliente usan las rutas
 * livianas (`@axs/cms-client/claves`, `@axs/secciones/acciones`) y los tipos con `import type`, que se borran.
 */

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const ENTRADAS_PESADAS = new Set(["@axs/cms-client", "@axs/secciones", "zod"]);

/**
 * La vista al costado del editor (DP26) dibuja la página entera en el navegador del panel, así que trae el renderizador y
 * el registro de `@axs/secciones`. Es la única excepción, y solo a esa entrada: nunca trae el cliente del CMS ni Zod, y
 * ninguna página pública la importa (vive en su propia ruta, que Next separa del resto).
 */
const VISTA_EN_VIVO = "components/VistaEnVivoDeSabrina.tsx";
const PERMITIDAS_EN_LA_VISTA_EN_VIVO = new Set(["@axs/secciones"]);

const resolver = resolutorLocal(RAIZ, { alias: true });

/** Cada archivo que llega al navegador desde uno de cliente de las páginas públicas, con el archivo de cliente que lo trae. */
function alcanzadosPorElCliente(): Map<string, string> {
  const deCliente = archivosDeCliente(RAIZ, ["components", "lib", "app"]).filter((archivo) => archivo !== VISTA_EN_VIVO);
  return alcanzadosDesde(RAIZ, deCliente, resolver);
}

function pesadasEn(alcanzados: Map<string, string>, permitidas: ReadonlySet<string> = new Set()): string[] {
  return [...alcanzados].flatMap(([archivo, origen]) =>
    importacionesDeValor(leer(join(RAIZ, archivo)))
      .filter((modulo) => ENTRADAS_PESADAS.has(modulo) && !permitidas.has(modulo))
      .map((modulo) => `${archivo} (desde ${origen}) importa «${modulo}»`),
  );
}

describe("lo que llega al navegador", () => {
  const alcanzados = alcanzadosPorElCliente();

  it("hay componentes de cliente que mirar", () => {
    expect(alcanzados.has("components/Hero.tsx")).toBe(true);
    expect(alcanzados.has("lib/reels.ts")).toBe(true);
  });

  it("ningún archivo que llega al cliente importa las entradas pesadas como valor", () => {
    expect(pesadasEn(alcanzados)).toEqual([]);
  });

  it("el detector ve un import de valor y deja pasar los de tipo", () => {
    const fuente = fuenteDe;

    expect(importacionesDeValor(fuente('import { anclaDe, type Seccion } from "@axs/cms-client";'))).toEqual(["@axs/cms-client"]);
    expect(importacionesDeValor(fuente('import type { Seccion } from "@axs/cms-client";'))).toEqual([]);
    expect(importacionesDeValor(fuente('import { type Seccion, type Ajustes } from "@axs/cms-client";'))).toEqual([]);
    expect(importacionesDeValor(fuente('import { anclaDe } from "@axs/cms-client/claves";'))).toEqual(["@axs/cms-client/claves"]);
  });
});

describe("lo que llega al navegador en la vista al costado del editor", () => {
  const delMarco = alcanzadosDesde(RAIZ, [VISTA_EN_VIVO], resolver);

  it("es de cliente y trae la página entera", () => {
    expect(archivosDeCliente(RAIZ, ["components"])).toContain(VISTA_EN_VIVO);
    expect(delMarco.has("components/PaginaDelSitio.tsx")).toBe(true);
    expect(delMarco.has("lib/registro.ts")).toBe(true);
  });

  it("puede traer la entrada de `@axs/secciones` (dibuja la página en el navegador) pero ni el cliente del CMS ni Zod", () => {
    expect(pesadasEn(delMarco, PERMITIDAS_EN_LA_VISTA_EN_VIVO)).toEqual([]);
    // La excepción es real: sin ella la guardia de las páginas públicas la rechazaría.
    expect(pesadasEn(delMarco).length).toBeGreaterThan(0);
  });

  it("ninguna página pública la importa: el JavaScript de la portada no crece con ella", () => {
    // Desde el layout, la portada y la página que explica que la vista previa venció, sin entrar a los de cliente por su cuenta.
    const publicas = ["app/(sitio)/layout.tsx", "app/(sitio)/page.tsx", "app/(vista-previa)/layout.tsx", "app/(vista-previa)/vista-previa/no-disponible/page.tsx"];
    const alcanzadasPorLasPublicas = alcanzadosDesde(RAIZ, publicas, resolver);

    expect(alcanzadasPorLasPublicas.has(VISTA_EN_VIVO)).toBe(false);
    expect(alcanzadasPorLasPublicas.has("lib/vistaEnVivo.ts")).toBe(false);
    expect(alcanzadasPorLasPublicas.has("components/PaginaDelSitio.tsx")).toBe(true);
  });
});
