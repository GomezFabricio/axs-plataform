// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ClaveEstilo, SeccionDePortada } from "@axs/cms-client";
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO, Renderizador } from "../../src";
import { crearRegistroDeLujo, type ManifiestoDeLujo } from "../../src/lujo";
import { seguirLosGiros } from "../../src/lujo/giro/pausa";
import { TOKENS_DEL_CATALOGO } from "../../src/paletas";
import { TOKENS_DEL_ESTUDIO } from "../../src/paletas/estudio";
import { TOKENS_QUE_PONE_EL_SITIO } from "../../src/tokensDelSitio";
import { instalarDispositivo } from "../soporte/dispositivo";
import { instalarObservadores, MANIFIESTO_CON_GIRO } from "../soporte/giro";
import { portadaConGiro, PRODUCTO_DEL_GIRO } from "../soporte/portada";

/**
 * La portada con giro (tarea 8 del rediseño de los sitios, DP8): el giro de un perfume a sangre sobre la banda de estudio y el texto
 * al costado, nunca encima. Sin material para su clave, la portada se dibuja como `retratoAlCostado` con la foto del CMS. Sin leyenda
 * (D8, G6): debajo del giro solo va el control. Sale por el registro de lujo (`@axs/secciones/lujo`), nunca por el del catálogo.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const AJUSTES = contenidoDeDecants.ajustes;

const dispositivo = instalarDispositivo();
let observadores: ReturnType<typeof instalarObservadores>;
const raices: Root[] = [];

beforeEach(() => {
  observadores = instalarObservadores();
  dispositivo.fijar(false);
});

afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
  observadores.reiniciar();
  act(() => seguirLosGiros());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function elementoDe(seccion: SeccionDePortada, manifiesto: ManifiestoDeLujo, estilo: ClaveEstilo) {
  return (
    <ProveedorDeMovimiento estilo={estilo}>
      <Renderizador secciones={[seccion]} ajustes={AJUSTES} registro={crearRegistroDeLujo(manifiesto)} />
    </ProveedorDeMovimiento>
  );
}

/** Lo que manda el servidor, en un documento para buscar en él. */
function delServidor(seccion = portadaConGiro(), { manifiesto = MANIFIESTO_CON_GIRO, estilo = "suave" as ClaveEstilo } = {}): HTMLElement {
  const contenedor = document.createElement("div");
  contenedor.innerHTML = renderToStaticMarkup(elementoDe(seccion, manifiesto, estilo));
  return contenedor;
}

async function hidratar(seccion = portadaConGiro(), { manifiesto = MANIFIESTO_CON_GIRO, estilo = "suave" as ClaveEstilo } = {}): Promise<HTMLElement> {
  const elemento = elementoDe(seccion, manifiesto, estilo);
  const contenedor = document.createElement("div");
  contenedor.innerHTML = renderToString(elemento);
  document.body.append(contenedor);
  await act(async () => {
    raices.push(hydrateRoot(contenedor, elemento));
  });
  return contenedor;
}

const portada = (contenedor: HTMLElement) => contenedor.querySelector<HTMLElement>("#portada")!;
const video = (contenedor: HTMLElement) => contenedor.querySelector<HTMLVideoElement>("[data-giro] video");
const control = (contenedor: HTMLElement) => contenedor.querySelector<HTMLButtonElement>("[data-control-giro]");
/** Los textos de la sección en el orden en que se leen, cada tramo de texto por separado (sin los `<style>`). */
function textos(contenedor: HTMLElement): string[] {
  const recorrido = document.createTreeWalker(portada(contenedor), NodeFilter.SHOW_TEXT);
  const hallados: string[] = [];
  for (let nodo = recorrido.nextNode(); nodo !== null; nodo = recorrido.nextNode()) {
    const texto = nodo.textContent!.trim();
    if (texto !== "" && nodo.parentElement?.tagName !== "STYLE") hallados.push(texto);
  }
  return hallados;
}

/** La hoja de la portada con giro: el `<style>` que empieza con su regla. */
function hojaDeLaPortada(): string {
  const html = renderToStaticMarkup(elementoDe(portadaConGiro(), MANIFIESTO_CON_GIRO, "suave"));
  return [...html.matchAll(/<style[^>]*>([^<]*)<\/style>/g)].map((coincidencia) => coincidencia[1]!).find((hoja) => hoja.startsWith(".portada-giro {"))!;
}

describe("la portada con giro sin material", () => {
  it("sin material para la clave se dibuja como retratoAlCostado con la foto del CMS y sin pedir video", async () => {
    const seccion = portadaConGiro();
    for (const contenedor of [delServidor(seccion, { manifiesto: {} }), delServidor({ ...seccion, giro: null })]) {
      expect(contenedor.querySelector(".portada-retrato")).not.toBeNull();
      expect(contenedor.querySelector("[data-estudio]")).toBeNull();
      expect(contenedor.querySelector("video")).toBeNull();
      expect(contenedor.querySelector("[data-control-giro]")).toBeNull();
      expect(contenedor.querySelector("img")!.getAttribute("src")).toContain(seccion.imagen!.url);
      expect(portada(contenedor).querySelector("h1")!.textContent).toBe(seccion.titulo);
    }

    // Hidratada tampoco pide nada: no hay giro que reproducir.
    const hidratada = await hidratar(seccion, { manifiesto: {} });
    await observadores.poner("enPantalla");
    expect(hidratada.querySelector("video")).toBeNull();
  });

  it("una clave que es de otra forma de material (la pasarela por tramos) también se dibuja como retratoAlCostado", () => {
    const contenedor = delServidor(portadaConGiro({ giro: { producto: PRODUCTO_DEL_GIRO, material: "botella-dos" } }));

    expect(contenedor.querySelector(".portada-retrato")).not.toBeNull();
    expect(contenedor.querySelector("video")).toBeNull();
  });
});

describe("la portada con giro y su material", () => {
  it("con material dibuja el cuadro de inicio con fetchpriority high y el final para menos movimiento", () => {
    const contenedor = delServidor();
    const imagen = contenedor.querySelector<HTMLImageElement>("[data-giro] img")!;
    const fuente = contenedor.querySelector<HTMLSourceElement>("[data-giro] source")!;

    expect(imagen.getAttribute("src")).toBe("/lujo/botella-uno/inicio-720.webp?v=2");
    expect(imagen.getAttribute("srcset")).toBe("/lujo/botella-uno/inicio-720.webp?v=2 720w, /lujo/botella-uno/inicio-1080.webp?v=1 1080w");
    expect(imagen.getAttribute("fetchpriority")).toBe("high");
    expect(imagen.hasAttribute("loading")).toBe(false);
    expect(imagen.getAttribute("alt")).toBe(PRODUCTO_DEL_GIRO.imagen!.textoAlternativo);
    expect(fuente.getAttribute("media")).toBe("(prefers-reduced-motion: reduce)");
    expect(fuente.getAttribute("srcset")).toBe("/lujo/botella-uno/final-720.webp?v=4 720w, /lujo/botella-uno/final-1080.webp?v=3 1080w");
    // El servidor nunca le da fuente al video: no sabe la conexión ni el movimiento.
    expect(video(contenedor)!.hasAttribute("src")).toBe(false);
  });

  it("con sin-animacion, el final", () => {
    const contenedor = delServidor(portadaConGiro(), { estilo: "sin-animacion" });
    const imagen = contenedor.querySelector<HTMLImageElement>("[data-giro] img")!;

    expect(imagen.getAttribute("src")).toBe("/lujo/botella-uno/final-720.webp?v=4");
    expect(imagen.getAttribute("fetchpriority")).toBe("high");
    expect(contenedor.querySelector("[data-giro] source")).toBeNull();
  });

  it("el énfasis va en em y el título se lee entero", () => {
    const titulo = delServidor().querySelector("h1")!;

    expect(titulo.textContent).toBe("Probá el perfume antes de comprar el frasco.");
    expect([...titulo.querySelectorAll("em")].map((em) => em.textContent)).toEqual(["antes"]);
  });

  it("sin énfasis no hay em", () => {
    const titulo = delServidor(portadaConGiro({ enfasis: null })).querySelector("h1")!;

    expect(titulo.textContent).toBe("Probá el perfume antes de comprar el frasco.");
    expect(titulo.querySelector("em")).toBeNull();
  });

  it("la portada con giro no tiene leyenda; el control va solo", () => {
    const seccion = portadaConGiro();
    const contenedor = delServidor(seccion);

    // El hero: el título (con su énfasis aparte), la bajada, los dos botones y el control del giro. Nada más.
    expect(textos(contenedor)).toEqual([
      "Probá el perfume",
      "antes",
      "de comprar el frasco.",
      seccion.bajada,
      seccion.botonPrincipal.texto,
      seccion.botonSecundario!.texto,
      seccion.textos.pausar,
    ]);
    expect(portada(contenedor).textContent).not.toContain("ilustrativa");
    expect(portada(contenedor).querySelectorAll("h1").length).toBe(1);
    // Los botones van en un grupo y el texto nunca va dentro del giro.
    expect(portada(contenedor).querySelector("[data-botones]")!.querySelectorAll("[data-boton-de-accion]").length).toBe(2);
    expect(portada(contenedor).querySelector("[data-giro]")!.textContent).toBe("");
  });

  it("los botones llevan los íconos de la maqueta: el de una sección ninguno y el de WhatsApp su logo", () => {
    const seccion = portadaConGiro();
    expect(seccion.botonPrincipal.accion.tipo).toBe("seccion");
    expect(seccion.botonSecundario!.accion.tipo).toBe("whatsapp");
    const [principal, secundario] = portada(delServidor(seccion)).querySelectorAll("[data-boton-de-accion]");

    expect(principal!.querySelector("i")).toBeNull();
    expect(secundario!.querySelectorAll("i").length).toBe(1);
    expect(secundario!.querySelector("i.ph-whatsapp-logo")).not.toBeNull();

    // Al revés también: un principal a WhatsApp lleva el logo y un secundario a una sección, nada.
    const alReves = portadaConGiro({ botonPrincipal: seccion.botonSecundario!, botonSecundario: seccion.botonPrincipal });
    const [otroPrincipal, otroSecundario] = portada(delServidor(alReves)).querySelectorAll("[data-boton-de-accion]");
    expect(otroPrincipal!.querySelector("i.ph-whatsapp-logo")).not.toBeNull();
    expect(otroSecundario!.querySelector("i")).toBeNull();
  });

  it("la portada ocupa la pantalla menos la cabecera que dice el sitio", () => {
    const estilo = hojaDeLaPortada();

    expect(estilo.match(/min-height: calc\(100svh - var\(--alto-de-cabecera, (\d+)px\)\)/g)).toEqual([
      "min-height: calc(100svh - var(--alto-de-cabecera, 76px))",
      "min-height: calc(100svh - var(--alto-de-cabecera, 64px))",
    ]);
  });

  it("con copete, va arriba del título", () => {
    const contenedor = delServidor(portadaConGiro({ copete: "Formosa" }));

    expect(textos(contenedor).slice(0, 2)).toEqual(["Formosa", "Probá el perfume"]);
  });

  it("la sección lleva data-estudio y el control de pausa", async () => {
    const contenedor = delServidor();
    expect(portada(contenedor).hasAttribute("data-estudio")).toBe(true);
    // Sin JavaScript no hay giro que pausar: el control está, escondido.
    expect(control(contenedor)!.hidden).toBe(true);

    const hidratada = await hidratar();
    expect(control(hidratada)!.hidden).toBe(false);
    expect(control(hidratada)!.textContent).toBe("Pausar el giro");
  });

  it("al volver a la pantalla en pausa no arranca", async () => {
    const contenedor = await hidratar();
    await observadores.poner("enPantalla");
    expect(video(contenedor)!.paused).toBe(false);

    // Se pausa al salir de la pantalla y vuelve al entrar.
    await observadores.poner("lejos");
    expect(video(contenedor)!.paused).toBe(true);
    await observadores.poner("enPantalla");
    expect(video(contenedor)!.paused).toBe(false);

    // Con «Pausar el giro», salir y volver no la hace arrancar, hasta «Seguir el giro».
    await act(async () => control(contenedor)!.click());
    await observadores.poner("lejos");
    await observadores.poner("enPantalla");
    expect(video(contenedor)!.paused).toBe(true);
    expect(control(contenedor)!.textContent).toBe("Seguir el giro");
    await act(async () => control(contenedor)!.click());
    expect(video(contenedor)!.paused).toBe(false);
  });

  it("con menos movimiento el control dice «Ver el giro» y, al pedirlo, el giro anda y el control pasa a pausarlo", async () => {
    dispositivo.fijar(true);
    const contenedor = await hidratar();
    await observadores.poner("enPantalla");
    expect(video(contenedor)!.hasAttribute("src")).toBe(false);
    expect(control(contenedor)!.textContent).toBe("Ver el giro");

    await act(async () => control(contenedor)!.click());
    await observadores.poner("enPantalla");
    expect(video(contenedor)!.getAttribute("src")).toBe("/lujo/botella-uno/bucle-1080.mp4?v=5");
    expect(video(contenedor)!.paused).toBe(false);
    expect(control(contenedor)!.textContent).toBe("Pausar el giro");

    await act(async () => control(contenedor)!.click());
    expect(video(contenedor)!.paused).toBe(true);
  });

  it("con el estilo sin-animacion pasa lo mismo: nada anda hasta «Ver el giro»", async () => {
    const contenedor = await hidratar(portadaConGiro(), { estilo: "sin-animacion" });
    await observadores.poner("enPantalla");
    expect(video(contenedor)!.hasAttribute("src")).toBe(false);
    expect(control(contenedor)!.textContent).toBe("Ver el giro");

    await act(async () => control(contenedor)!.click());
    await observadores.poner("enPantalla");
    expect(video(contenedor)!.paused).toBe(false);
  });

  it("si el giro falla, el control deja de dibujarse y queda el cuadro", async () => {
    const contenedor = await hidratar();
    await observadores.poner("enPantalla");
    await act(async () => {
      video(contenedor)!.dispatchEvent(new Event("error"));
    });

    expect(control(contenedor)).toBeNull();
    expect(contenedor.querySelector("[data-giro] img")).not.toBeNull();
    expect(video(contenedor)!.hasAttribute("src")).toBe(false);
  });

  it("los botones se invierten sobre el estudio: el texto del lleno es el estudio, nunca el acento", () => {
    const estilo = hojaDeLaPortada();
    const acciones = /\.portada-giro-acciones\s*\{([^}]*)\}/.exec(estilo)?.[1] ?? "";

    // El botón lleno (`BotonDeAccion` principal) pinta su fondo con `--acento-texto` y su texto con `--texto-sobre-acento`: sobre el
    // estudio son el claro y el estudio (M3: el acento de Noche es claro y daría 1,66:1).
    expect(acciones).toMatch(/--acento-texto:\s*var\(--texto-sobre-estudio\)/);
    expect(acciones).toMatch(/--texto-sobre-acento:\s*var\(--estudio\)/);
    expect(estilo).not.toMatch(/var\(--acento\)/);
  });

  it("pide solo variables del catálogo, del estudio o del sitio", () => {
    const html = renderToStaticMarkup(elementoDe(portadaConGiro(), MANIFIESTO_CON_GIRO, "suave"));
    const nombre = (token: string) => `--${token.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`)}`;
    const conocidas = new Set<string>([...TOKENS_DEL_CATALOGO.map(nombre), ...TOKENS_DEL_ESTUDIO.map(nombre), ...TOKENS_QUE_PONE_EL_SITIO]);

    const pedidas = [...new Set([...html.matchAll(/var\((--[a-z0-9-]+)/g)].map((coincidencia) => coincidencia[1]!))];
    expect(pedidas).toEqual(expect.arrayContaining(["--estudio", "--estudio-luz", "--texto-sobre-estudio"]));
    expect(pedidas.filter((variable) => !conocidas.has(variable))).toEqual([]);
  });

  it("la entrada sube el texto y asienta el giro solo si se mueve, y solo con translate, scale y opacity", () => {
    expect(portada(delServidor()).hasAttribute("data-entrada")).toBe(true);
    expect(portada(delServidor(portadaConGiro(), { estilo: "sin-animacion" })).hasAttribute("data-entrada")).toBe(false);

    const estilo = hojaDeLaPortada();
    // Toda animación vive dentro del pedido de movimiento: con menos movimiento no hay ninguna que cancelar.
    const fueraDelPedido = estilo.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}/g, "");
    expect(fueraDelPedido).not.toMatch(/animation/);
    for (const [, cuadros] of estilo.matchAll(/@keyframes [a-z-]+ \{([\s\S]*?)\n\}/g)) {
      const propiedades = [...cuadros!.matchAll(/([a-z-]+):/g)].map((coincidencia) => coincidencia[1]);
      expect(propiedades.filter((propiedad) => !["translate", "scale", "opacity"].includes(propiedad!))).toEqual([]);
    }
  });

  it("hidrata sin diferencias con lo del servidor", async () => {
    const errores = vi.spyOn(console, "error").mockImplementation(() => {});
    await hidratar();
    await hidratar(portadaConGiro(), { manifiesto: {} });
    dispositivo.fijar(true);
    await hidratar();

    expect(errores).not.toHaveBeenCalled();
  });

  it("el componente no escucha el evento de scroll", () => {
    const codigo = readFileSync(join(RAIZ, "src", "lujo", "portada", "PortadaConGiro.tsx"), "utf8");

    expect(codigo).not.toMatch(/["'`]scroll["'`]|onScroll|useScroll/);
  });
});

describe("el registro de la portada con giro", () => {
  it("el registro de lujo trae portada giro y el de catálogo no", () => {
    const deLujo = crearRegistroDeLujo(MANIFIESTO_CON_GIRO) as Record<string, Record<string, unknown> | undefined>;
    const delCatalogo = REGISTRO_DE_CATALOGO as Record<string, Record<string, unknown> | undefined>;

    expect(deLujo.portada?.giro).toBeTypeOf("function");
    // Solo la variante de lujo: las otras portadas son del catálogo, y combinarlos no choca.
    expect(Object.keys(deLujo.portada ?? {})).toEqual(["giro"]);
    expect(delCatalogo.portada?.giro).toBeUndefined();
    expect(delCatalogo.portada?.retratoAlCostado).toBeTypeOf("function");
  });
});
