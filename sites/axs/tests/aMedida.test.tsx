import { readFileSync } from "node:fs";
import { join } from "node:path";
import { anclaDe } from "@axs/cms-client/claves";
import { PLANTILLA_AXS, aplicarPlantilla, type ContenidoDeSitio, type Ejemplo, type PreciosPublicos, type Seccion, type SeccionDe, type SeccionDeAxsLujo } from "@axs/cms-client";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { PEDIDOS_DE_LA_VIDRIERA, RUTAS } from "@/lib/paginas";
import { textoDelPrecioDelLujo } from "@/lib/textosDePrecio";
import { OPCIONES_DEL_ALTA, ORIGEN_DEL_CMS, PRECIOS, RAIZ_DEL_SITIO, cmsDeMentira, comoAntesDeLosTextosDeLaMaqueta, conFotos, contenidoDeLaVidriera, documentoDe, enlacesA, fotoDelCms, sinSecciones } from "./soporte/vidriera";

/**
 * La página del a medida (tarea 11, secciones 5, 6, 8.5, 8.6 y 10 del diseño, la maqueta aprobada de D63): `axsAMedida` entera (los
 * ejemplos, los puntos del encargo, el precio con el pago del diseño, el plazo y el botón al alta con `plan=aMedida`) y, si se ve, `axsLujo`
 * (la grabación del giro de un producto de decants, que arranca solo cuando la persona la pide, y la sección quieta en decants). Cada monto
 * sale de la lista de precios y cada texto de precio, de `axsPlanes.textos`, aunque `axsPlanes` no se dibuje en esta página (D39).
 */

type Pagina = { default: () => Promise<ReactElement | null>; generateMetadata: () => Promise<Metadata>; revalidate: number };

async function pagina(): Promise<Pagina> {
  return (await import("@/app/(vidriera)/a-medida/page")) as Pagina;
}

function laSeccionDe<T extends Seccion["tipo"]>(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> {
  return contenido.secciones.find((seccion) => seccion.tipo === tipo) as SeccionDe<T>;
}

const PUBLICADO = conFotos(contenidoDeLaVidriera());
const A_MEDIDA = laSeccionDe(PUBLICADO, "axsAMedida");
const TEXTOS = laSeccionDe(PUBLICADO, "axsPlanes").textos;

/** La sección quieta de decants debajo de la grabación (D63): la captura de la maqueta aprobada y su leyenda. */
const CAPTURA_DEL_LUJO = {
  imagen: fotoDelCms("decants-giros-quieta.jpg", 1440, 900),
  leyenda: "En Decants, con menos movimiento la sección se queda quieta y cada giro arranca con un toque.",
};

/**
 * `axsLujo` como llega publicada cuando Axs la muestra: los textos de la plantilla (que la deja oculta, D63), con el giro, su póster y la
 * captura de la sección quieta. El video llega del CMS como un medio más (solo su dirección).
 */
const LUJO: SeccionDeAxsLujo = (() => {
  const dePlantilla = aplicarPlantilla(PLANTILLA_AXS, { nombre: "Axs", marca: "Axs" }).secciones.find((seccion) => seccion.tipo === "axsLujo");
  if (dePlantilla?.tipo !== "axsLujo") throw new Error("La plantilla no trae axsLujo.");
  const { visible: _visible, ...resto } = dePlantilla;
  return {
    ...resto,
    id: "id-axsLujo",
    video: { url: `${ORIGEN_DEL_CMS}/api/videos/file/lujo-giro.mp4` },
    poster: fotoDelCms("lujo-poster.webp", 1080, 1440),
    captura: CAPTURA_DEL_LUJO,
  };
})();

/** El contenido con `axsLujo` visible, después del a medida, con los cambios que pida el test. */
function conLujo(cambios: Partial<SeccionDeAxsLujo> = {}, contenido: ContenidoDeSitio = PUBLICADO): ContenidoDeSitio {
  return { ...contenido, secciones: [...contenido.secciones, { ...LUJO, ...cambios }] };
}

/** El contenido con `axsAMedida` cambiada. */
function conAMedida(cambios: Partial<SeccionDe<"axsAMedida">>, contenido: ContenidoDeSitio = PUBLICADO): ContenidoDeSitio {
  return { ...contenido, secciones: contenido.secciones.map((una) => (una.tipo === "axsAMedida" ? { ...una, ...cambios } : una)) };
}

/** Dibuja `/a-medida` con lo que responde el CMS de mentira. */
async function dibujar(respuestas: { contenido?: unknown; precios?: { estado: number; cuerpo: unknown } } = {}): Promise<Document> {
  cmsDeMentira({
    contenido: { estado: 200, cuerpo: respuestas.contenido ?? PUBLICADO },
    precios: respuestas.precios ?? { estado: 200, cuerpo: PRECIOS },
    opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA },
  });
  const arbol = await (await pagina()).default();
  if (arbol === null) throw new Error("La página del a medida no dibujó nada.");
  return documentoDe(arbol);
}

function seccion(documento: Document, tipo: "axsAMedida" | "axsLujo"): HTMLElement {
  const encontrada = documento.getElementById(anclaDe(tipo));
  if (encontrada === null) throw new Error(`No está la sección ${tipo}.`);
  return encontrada;
}

/** El texto de un elemento con los espacios juntados (el duro de `Intl` incluido), como lo lee una persona. */
function textoDe(elemento: Element | null | undefined): string {
  return (elemento?.textContent ?? "").replace(/\s+/g, " ").trim();
}

function clasesDe(elemento: Element | null | undefined): string[] {
  return (elemento?.getAttribute("class") ?? "").split(/\s+/);
}

/** Lo que lanza `notFound()` de Next: la página da 404 con el `not-found.tsx` del grupo. */
async function esNoEncontrada(promesa: Promise<unknown>): Promise<boolean> {
  try {
    await promesa;
    return false;
  } catch (error) {
    return (error as { digest?: unknown }).digest === "NEXT_HTTP_ERROR_FALLBACK;404";
  }
}

const LISTA_SIN_EL_LUJO: PreciosPublicos = { ...PRECIOS, extras: PRECIOS.extras.filter((extra) => extra.clave !== "productoDeLujo") };

beforeEach(() => {
  olvidarLosPrecios();
  olvidarLasOpciones();
  vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", ORIGEN_DEL_CMS);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("la página del a medida", () => {
  it("se revalida cada 60 segundos, como el contenido (DP7)", async () => {
    expect((await pagina()).revalidate).toBe(60);
  });

  it("el título de axsAMedida es el único h1, con su texto, y la imagen de la sección es la principal: se pide primero y sin esperar", async () => {
    const documento = await dibujar();
    const titulos = documento.querySelectorAll("h1");
    const principal = [...documento.querySelectorAll("img")].find((imagen) => imagen.getAttribute("alt") === A_MEDIDA.imagen?.textoAlternativo);

    expect(titulos).toHaveLength(1);
    expect(textoDe(titulos[0])).toBe(A_MEDIDA.titulo);
    expect(textoDe(seccion(documento, "axsAMedida"))).toContain(A_MEDIDA.texto);
    expect(principal?.getAttribute("fetchpriority")).toBe("high");
    expect(principal?.getAttribute("loading")).not.toBe("lazy");
    expect(principal?.closest(".revelar")).toBeNull();
    expect(documento.querySelectorAll('img[fetchpriority="high"]')).toHaveLength(1);
  });

  it("la página muestra los puntos, el plazo, los ejemplos (decants con su aclaración; Sabrina, real, sin ella) y el pago del diseño desde los precios", async () => {
    // Una aclaración en el ejemplo real no se dibuja: solo la lleva un ejemplo inventado (sección 14).
    const ejemplos: Ejemplo[] = [A_MEDIDA.ejemplos[0]!, { ...A_MEDIDA.ejemplos[1]!, aclaracion: "No tiene que verse." }];
    const documento = await dibujar({ contenido: conAMedida({ ejemplos }) });
    const aMedida = seccion(documento, "axsAMedida");
    const leyendas = [...aMedida.querySelectorAll("figcaption")].map(textoDe);
    const [decants, sabrina] = A_MEDIDA.ejemplos;

    for (const punto of A_MEDIDA.puntos) {
      expect(textoDe(aMedida)).toContain(punto.titulo);
      expect(textoDe(aMedida)).toContain(punto.texto);
    }
    expect(textoDe(aMedida)).toContain(A_MEDIDA.plazo);
    expect(leyendas.filter((leyenda) => leyenda.includes(decants!.nombre) && leyenda.includes(decants!.aclaracion!))).toHaveLength(1);
    expect(leyendas).toContain(sabrina!.nombre);
    expect(textoDe(aMedida)).not.toContain("No tiene que verse.");
    const precio = aMedida.querySelector("[data-precio-del-encargo]");
    expect(textoDe(precio)).toContain(`${TEXTOS.desde} $ 49.900 ${TEXTOS.porMes}`);
    expect(textoDe(precio)).toContain("Y el diseño, $ 300.000, en hasta 3 cuotas.");
    // El mensual del a medida va sin su anual en esta página, como en la maqueta.
    expect(textoDe(precio)).not.toContain(TEXTOS.porAno);
  });

  it("sin precios muestra el sinPrecios de axsPlanes, aunque axsPlanes no se dibuje en la página", async () => {
    const documento = await dibujar({ contenido: conLujo(), precios: { estado: 500, cuerpo: {} } });
    const principal = documento.body;

    expect(documento.getElementById(anclaDe("axsPlanes"))).toBeNull();
    expect(textoDe(principal).split(TEXTOS.sinPrecios)).toHaveLength(2);
    expect(textoDe(principal)).not.toMatch(/\$\s?\d/);
    // El del precio y el que repite el llamado después del lujo (D108): los dos siguen sin precios.
    expect(enlacesA(principal, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida))).toHaveLength(2);
  });

  it("con cuotas 1, el pagoInicialDeContado de axsPlanes (D39)", async () => {
    const lista = { ...PRECIOS, planes: PRECIOS.planes.map((plan) => (plan.clave === "aMedida" ? { ...plan, cuotasDelPagoInicial: 1 } : plan)) };
    const precio = (await dibujar({ precios: { estado: 200, cuerpo: lista } })).querySelector("[data-precio-del-encargo]");

    expect(textoDe(precio)).toContain("Y el diseño, $ 300.000, de contado.");
    expect(textoDe(precio)).not.toContain("cuotas");
  });

  it("si la lista no trae el plan a medida, sinPrecios en su lugar y ningún monto del plan", async () => {
    const lista = { ...PRECIOS, planes: PRECIOS.planes.filter((plan) => plan.clave !== "aMedida") };
    const precio = (await dibujar({ precios: { estado: 200, cuerpo: lista } })).querySelector("[data-precio-del-encargo]");

    expect(textoDe(precio)).toContain(TEXTOS.sinPrecios);
    expect(textoDe(precio)).not.toMatch(/\$\s?\d/);
  });

  it("el botón lleva a /alta?plan=aMedida, con el texto del botón de la sección, y ninguno lleva al genérico", async () => {
    const aMedida = seccion(await dibujar(), "axsAMedida");
    const botones = enlacesA(aMedida, "/alta?plan=aMedida");

    expect(botones).toHaveLength(1);
    expect(textoDe(botones[0])).toBe(A_MEDIDA.textoDelBoton);
    expect(enlacesA(aMedida, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico))).toHaveLength(0);
  });

  it("el botón va al pie del precio, contra el borde derecho de la angosta, y el precio con el plazo en la ancha, sin columna vacía entre las dos (D102, D120)", async () => {
    const precio = seccion(await dibujar(), "axsAMedida").querySelector("[data-precio-del-encargo]");
    const boton = enlacesA(precio!, "/alta?plan=aMedida")[0];

    expect(clasesDe(precio)).toEqual(expect.arrayContaining(["grid", "grid-cols-12", "items-end"]));
    expect(clasesDe(boton?.parentElement)).toEqual(expect.arrayContaining(["col-start-9", "col-span-4", "flex", "justify-end", "max-[1080px]:justify-start"]));
    expect(clasesDe(precio?.firstElementChild)).toContain("col-span-8");
    expect(textoDe(precio?.firstElementChild)).toContain(A_MEDIDA.plazo);
  });

  it("los puntos se reparten según la cantidad: 3 en una fila de tres, 4 de a dos por fila y 5 en filas completas, ninguna fila a medias", async () => {
    const punto = (numero: number) => ({ titulo: `Punto ${numero}`, texto: `Lo que dice el punto ${numero}.` });
    for (const [cantidad, disposicion, ancho] of [
      [3, "columnas", "col-span-4"],
      [4, "columnas", "col-span-6"],
      [5, "filas", "col-span-full"],
    ] as const) {
      const puntos = Array.from({ length: cantidad }, (_, indice) => punto(indice + 1));
      const lista = seccion(await dibujar({ contenido: conAMedida({ puntos }) }), "axsAMedida").querySelector("[data-puntos]");
      const items = [...(lista?.querySelectorAll(":scope > li") ?? [])];

      expect(lista?.getAttribute("data-disposicion"), `${cantidad}`).toBe(disposicion);
      expect(items, `${cantidad}`).toHaveLength(cantidad);
      for (const item of items) expect(clasesDe(item), `${cantidad}`).toContain(ancho);
    }
  });

  it("dos ejemplos van a la misma altura, el grande en la ancha y el chico en la angosta, pegados por el hueco, con las leyendas en una línea (D98, D120)", async () => {
    const fila = seccion(await dibujar(), "axsAMedida").querySelector("[data-ejemplos-del-encargo]");
    const [grande, chico] = [...(fila?.querySelectorAll(":scope > figure") ?? [])];

    expect(clasesDe(fila)).toEqual(expect.arrayContaining(["grid", "grid-cols-12"]));
    // De la 1 a la 8 y de la 9 a la 12: ninguna columna vacía entre los dos.
    expect(clasesDe(grande)).toEqual(expect.arrayContaining(["col-span-8", "row-span-2", "grid-rows-subgrid"]));
    expect(clasesDe(chico)).toEqual(expect.arrayContaining(["col-start-9", "col-span-4", "row-span-2", "grid-rows-subgrid"]));
    // La vertical llena el alto que da la apaisada, recortada desde arriba.
    expect(chico?.querySelector("img")?.getAttribute("class")).toContain("object-top");
  });

  it("las leyendas van pegadas a su captura y los puntos de una fila tocan el filete de la otra: esas filas no llevan el hueco de 40 px entre filas", async () => {
    const documento = await dibujar({ contenido: conLujo() });
    const filas = [
      documento.querySelector("[data-ejemplos-del-encargo]"),
      documento.querySelector("[data-puntos]"),
      documento.querySelector('[data-disposicion="debajo"]'),
    ];

    for (const fila of filas) {
      expect(clasesDe(fila)).toEqual(expect.arrayContaining(["grid", "grid-cols-12", "gap-x-[var(--hueco)]"]));
      // Tailwind ordena los `gap-y-*` por valor: sumado a otro, el de 40 px le ganaría.
      expect(clasesDe(fila)).not.toContain("gap-y-10");
    }
  });

  it("un ejemplo solo ocupa el ancho entero, recortado a una proporción apaisada, sin dejar una columna vacía", async () => {
    const fila = seccion(await dibujar({ contenido: conAMedida({ ejemplos: [A_MEDIDA.ejemplos[1]!] }) }), "axsAMedida").querySelector("[data-ejemplos-del-encargo]");
    const figuras = fila?.querySelectorAll(":scope > figure") ?? [];

    expect(figuras).toHaveLength(1);
    expect(clasesDe(figuras[0])).toContain("col-span-full");
    expect(clasesDe(figuras[0]?.querySelector("img")?.parentElement)).toContain("aspect-[16/10]");
  });

  it("un ejemplo con enlace lo lleva debajo de su leyenda; sin enlace, ningún enlace vacío", async () => {
    const enlace = { texto: "Ver el sitio", url: "https://sabrina.example" };
    const ejemplos = [A_MEDIDA.ejemplos[0]!, { ...A_MEDIDA.ejemplos[1]!, enlace }];
    const aMedida = seccion(await dibujar({ contenido: conAMedida({ ejemplos }) }), "axsAMedida");
    const figuras = [...aMedida.querySelectorAll("[data-ejemplos-del-encargo] > figure")];

    expect(enlacesA(figuras[1]!, enlace.url).map(textoDe)).toEqual([enlace.texto]);
    expect(figuras[0]!.querySelectorAll("a")).toHaveLength(0);
    expect(aMedida.querySelectorAll('a[href=""]')).toHaveLength(0);
  });

  it("cada sección declara su fondo: el a medida el de la página y el lujo el alterno, con su aire completo (D102)", async () => {
    const documento = await dibujar({ contenido: conLujo() });

    expect(seccion(documento, "axsAMedida").getAttribute("data-fondo")).toBe("base");
    expect(seccion(documento, "axsLujo").getAttribute("data-fondo")).toBe("alterno");
    expect(clasesDe(seccion(documento, "axsLujo"))).toEqual(expect.arrayContaining(["bg-[var(--fondo-alterno)]", "py-[clamp(80px,9vw,132px)]"]));
  });

  it("sin servicio, la página no dibuja nada: el layout pone la página neutra", async () => {
    cmsDeMentira({ contenido: { estado: 200, cuerpo: { estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." } } });

    await expect((await pagina()).default()).resolves.toBeNull();
  });
});

describe("el lujo", () => {
  it("sin axsLujo visible la página no la dibuja", async () => {
    const documento = await dibujar();

    expect(documento.getElementById(anclaDe("axsLujo"))).toBeNull();
    expect(documento.querySelector("video")).toBeNull();
  });

  it("va después del a medida, con su título y su texto", async () => {
    const documento = await dibujar({ contenido: conLujo() });
    const lujo = seccion(documento, "axsLujo");

    expect(seccion(documento, "axsAMedida").compareDocumentPosition(lujo) & 4).toBe(4);
    expect(textoDe(lujo.querySelector("h2"))).toBe(LUJO.titulo);
    expect(textoDe(lujo)).toContain(LUJO.texto);
  });

  it("el video tiene controles, póster y preload none en el HTML del servidor, y no tiene autoplay", async () => {
    const video = seccion(await dibujar({ contenido: conLujo() }), "axsLujo").querySelector("video");

    expect(video?.getAttribute("src")).toBe(LUJO.video.url);
    expect(video?.hasAttribute("controls")).toBe(true);
    expect(video?.getAttribute("poster")).toBe(LUJO.poster?.url);
    expect(video?.getAttribute("preload")).toBe("none");
    expect(video?.hasAttribute("autoplay")).toBe(false);
    expect(video?.hasAttribute("loop")).toBe(false);
    expect(video?.hasAttribute("playsinline")).toBe(true);
    // Su tamaño reservado (el del póster), y lo describe el texto de la sección.
    expect([video?.getAttribute("width"), video?.getAttribute("height")]).toEqual(["1080", "1440"]);
    expect(documentoDeLaDescripcion(video)).toBe(LUJO.texto);
  });

  it("con el foco en el video, el anillo de la paleta rodea su marco y el del navegador no se dibuja (sección 18, D117)", async () => {
    const video = seccion(await dibujar({ contenido: conLujo() }), "axsLujo").querySelector("video");
    const marco = video?.parentElement?.parentElement;

    // El marco recorta lo de adentro (`overflow-hidden`): un anillo en el video quedaría cortado, así que lo dibuja el marco.
    expect(clasesDe(marco)).toEqual(
      expect.arrayContaining(["overflow-hidden", "has-[video:focus-visible]:outline-2", "has-[video:focus-visible]:outline-offset-[3px]", "has-[video:focus-visible]:outline-[var(--acento-texto)]"]),
    );
    expect(clasesDe(video)).toContain("focus-visible:outline-none");
  });

  it("sin JavaScript no hay botón: el video se mira con los controles del navegador", async () => {
    const lujo = seccion(await dibujar({ contenido: conLujo() }), "axsLujo");

    expect(lujo.querySelector("button")).toBeNull();
    expect(textoDe(lujo)).not.toContain(LUJO.textoDelBoton);
  });

  it("la captura de la sección va con su leyenda debajo, y sin captura no hay figura (D63)", async () => {
    const conCaptura = seccion(await dibujar({ contenido: conLujo() }), "axsLujo");
    const figura = conCaptura.querySelector("figure");
    const imagen = figura?.querySelector("img");
    const leyenda = figura?.querySelector("figcaption");

    expect(imagen?.getAttribute("alt")).toBe(CAPTURA_DEL_LUJO.imagen.textoAlternativo);
    expect(textoDe(leyenda)).toBe(CAPTURA_DEL_LUJO.leyenda);
    expect(imagen!.compareDocumentPosition(leyenda!) & 4).toBe(4);
    expect(imagen?.closest("figcaption")).toBeNull();

    olvidarLosPrecios();
    const sinCaptura = seccion(await dibujar({ contenido: conLujo({ captura: null }) }), "axsLujo");
    expect(sinCaptura.querySelector("figure")).toBeNull();
    expect(sinCaptura.querySelector("video")).not.toBeNull();
  });

  it("con su captura, la grabación y la captura van a la misma altura, de la 1 a la 4 y de la 5 a la 12; sin ella, la grabación al costado del texto (D120)", async () => {
    const conCaptura = seccion(await dibujar({ contenido: conLujo() }), "axsLujo");
    const fila = conCaptura.querySelector('[data-disposicion="debajo"]');
    const [grabacion, captura, enlace] = [...(fila?.children ?? [])];

    expect(clasesDe(grabacion)).toEqual(expect.arrayContaining(["col-span-4", "row-span-2", "grid-rows-subgrid"]));
    expect(clasesDe(captura)).toEqual(expect.arrayContaining(["col-start-5", "col-span-8", "row-span-2", "grid-rows-subgrid"]));
    expect(clasesDe(enlace)).toEqual(expect.arrayContaining(["col-start-5", "col-span-8"]));
    expect(grabacion?.querySelector("video")).not.toBeNull();
    // El título va arriba de la fila, no al costado.
    expect(fila?.querySelector("h2")).toBeNull();

    olvidarLosPrecios();
    const sinCaptura = seccion(await dibujar({ contenido: conLujo({ captura: null }) }), "axsLujo");
    const alCostado = sinCaptura.querySelector('[data-disposicion="al-costado"]');
    expect(clasesDe(alCostado?.children[0])).toContain("col-span-4");
    expect(alCostado?.children[0]?.querySelector("video")).not.toBeNull();
    expect(clasesDe(alCostado?.children[1])).toEqual(expect.arrayContaining(["col-start-5", "col-span-8"]));
    expect(alCostado?.children[1]?.querySelector("h2")).not.toBeNull();
  });

  it("con su captura, el título va sobre la grabación y el texto con el precio sobre la captura, en las mismas columnas, y los filetes del precio llegan al borde de la suya (D120)", async () => {
    const lujo = seccion(await dibujar({ contenido: conLujo() }), "axsLujo");
    const intro = lujo.querySelector("[data-intro-del-lujo]");
    const [titulo, cuerpo] = [...(intro?.children ?? [])];
    const precio = lujo.querySelector("[data-precio-del-lujo]");

    expect(clasesDe(intro)).toEqual(expect.arrayContaining(["grid", "grid-cols-12", "items-baseline"]));
    expect(titulo?.tagName).toBe("H2");
    expect(clasesDe(titulo)).toEqual(expect.arrayContaining(["col-span-4", "row-start-1"]));
    expect(clasesDe(cuerpo)).toEqual(expect.arrayContaining(["col-start-5", "col-span-8", "row-start-1"]));
    expect(cuerpo?.contains(lujo.querySelector(`#${anclaDe("axsLujo")}-texto`))).toBe(true);
    expect(cuerpo?.contains(precio)).toBe(true);
    // El filete va en el párrafo, al ancho de la columna; el largo de línea, en lo de adentro.
    expect(clasesDe(precio)).toContain("border-y");
    expect(clasesDe(precio)).not.toContain("max-w-[56ch]");
    expect(clasesDe(precio?.firstElementChild)).toContain("max-w-[56ch]");
  });

  it("el precio del lujo usa el extra productoDeLujo con el «Desde» de axsPlanes.textos, y la nota", async () => {
    const lujo = seccion(await dibujar({ contenido: conLujo() }), "axsLujo");
    const precio = lujo.querySelector("[data-precio-del-lujo]");

    // La plantilla escribe «desde {monto}»: no se repite (D107).
    expect(textoDe(precio)).toBe(`Cada producto nuevo en una sección de lujo, desde $ 40.000. ${LUJO.nota}`);
    expect(textoDe(precio?.querySelector("b"))).toBe("$ 40.000");
  });

  it("sin el extra en la lista o sin precios, el lujo no dice ningún monto ni deja la marca: queda la nota", async () => {
    for (const precios of [{ estado: 200, cuerpo: LISTA_SIN_EL_LUJO }, { estado: 500, cuerpo: {} }]) {
      olvidarLosPrecios();
      const lujo = seccion(await dibujar({ contenido: conLujo(), precios }), "axsLujo");

      expect(textoDe(lujo)).not.toMatch(/\$\s?\d/);
      expect(textoDe(lujo)).not.toContain("{monto}");
      expect(textoDe(lujo.querySelector("[data-precio-del-lujo]"))).toBe(LUJO.nota);
    }
  });

  it("el enlace a la demo va al sitio de decants; sin enlace, ninguno vacío", async () => {
    const lujo = seccion(await dibujar({ contenido: conLujo() }), "axsLujo");
    const enlace = enlacesA(lujo, LUJO.enlaceALaDemo!.url);

    expect(enlace.map(textoDe)).toEqual([LUJO.enlaceALaDemo!.texto]);

    olvidarLosPrecios();
    const sinEnlace = seccion(await dibujar({ contenido: conLujo({ enlaceALaDemo: null }) }), "axsLujo");
    expect(sinEnlace.querySelectorAll("a")).toHaveLength(0);
  });

  it("un video de otro cliente (dirección vacía) no deja un reproductor vacío: se ve el póster quieto", async () => {
    const lujo = seccion(await dibujar({ contenido: conLujo({ video: { url: "" } }) }), "axsLujo");

    expect(lujo.querySelector("video")).toBeNull();
    expect([...lujo.querySelectorAll("img")].map((imagen) => imagen.getAttribute("alt"))).toContain(LUJO.poster?.textoAlternativo);
  });

  it("sin póster ni video (la vista previa), la silueta en su lugar", async () => {
    const lujo = seccion(await dibujar({ contenido: conLujo({ video: { url: "" }, poster: null }) }), "axsLujo");

    expect(lujo.querySelector("video")).toBeNull();
    // La silueta del paquete, con el ícono de un video.
    expect(lujo.querySelector('[aria-hidden="true"] > i.ph-play')).not.toBeNull();
  });
});

describe("el cierre de la página (D3 del cierre)", () => {
  const CIERRE = A_MEDIDA.cierre!;

  function elCierre(documento: Document): HTMLElement {
    const cierre = documento.querySelector<HTMLElement>("[data-cierre-de-la-pagina]");
    if (cierre === null) throw new Error("No está el cierre de la página.");
    return cierre;
  }

  it("la página cierra con el cierre de axsAMedida: su título, su texto, el botón al alta del a medida y el enlace al contacto", async () => {
    const documento = await dibujar();
    const cierre = elCierre(documento);

    expect(seccion(documento, "axsAMedida").compareDocumentPosition(cierre) & 4).toBe(4);
    expect(seccion(documento, "axsAMedida").contains(cierre)).toBe(false);
    expect(textoDe(cierre.querySelector("h2"))).toBe(CIERRE.titulo);
    expect(cierre.getAttribute("aria-labelledby")).toBe(cierre.querySelector("h2")?.id);
    expect(textoDe(cierre)).toContain(CIERRE.texto);
    expect(enlacesA(cierre, "/alta?plan=aMedida").map(textoDe)).toEqual([CIERRE.textoDelBoton]);
    expect(enlacesA(cierre, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico))).toEqual([]);
    expect(enlacesA(cierre, RUTAS.contacto).map(textoDe)).toEqual([CIERRE.textoDelSecundario]);
    expect(cierre.getAttribute("data-fondo")).toBe("superficie");
  });

  it("con el lujo, el cierre va después del lujo y toma el lugar del llamado: lo último de la página no es el enlace a la demo (D108)", async () => {
    const documento = await dibujar({ contenido: conLujo() });
    const cierre = elCierre(documento);

    expect(seccion(documento, "axsLujo").compareDocumentPosition(cierre) & 4).toBe(4);
    expect(documento.querySelector("[data-llamado-del-encargo]")).toBeNull();
    expect([...documento.body.querySelectorAll("a")].at(-1)?.getAttribute("href")).toBe(RUTAS.contacto);
    // El botón al alta del a medida va dos veces, como en la maqueta: el del precio y el del cierre.
    expect(enlacesA(documento.body, "/alta?plan=aMedida")).toHaveLength(2);
  });

  it("con el lujo y un cierre sin texto de botón, el cierre no dibuja botón y el llamado de D108 sigue: después del lujo queda un botón al alta del a medida", async () => {
    const sinBoton = { ...CIERRE, textoDelBoton: "" };
    const documento = await dibujar({ contenido: conAMedida({ cierre: sinBoton }, conLujo()) });
    const cierre = elCierre(documento);
    const llamado = documento.querySelector("[data-llamado-del-encargo]");

    expect(enlacesA(cierre, "/alta?plan=aMedida")).toEqual([]);
    expect(llamado).not.toBeNull();
    expect(seccion(documento, "axsLujo").compareDocumentPosition(llamado!) & 4).toBe(4);
    expect(llamado!.compareDocumentPosition(cierre) & 4).toBe(4);
    expect(textoDe(llamado)).toBe(A_MEDIDA.textoDelBoton);
    expect(enlacesA(llamado!, "/alta?plan=aMedida")).toHaveLength(1);
    // El del precio, el del llamado y ninguno en el cierre.
    expect(enlacesA(documento.body, "/alta?plan=aMedida")).toHaveLength(2);
  });

  it("sin el lujo y con el cierre, el botón al alta del a medida va dos veces, como en la maqueta: el del precio y el del cierre", async () => {
    const documento = await dibujar();

    expect(documento.querySelector("[data-llamado-del-encargo]")).toBeNull();
    expect(enlacesA(documento.body, "/alta?plan=aMedida")).toHaveLength(2);
    expect(enlacesA(elCierre(documento), "/alta?plan=aMedida")).toHaveLength(1);
  });

  it("sin el lujo y con un cierre sin botón, no hay llamado: la página termina en el cierre y el botón del precio es el único", async () => {
    const documento = await dibujar({ contenido: conAMedida({ cierre: { ...CIERRE, textoDelBoton: "" } }) });

    expect(documento.querySelector("[data-llamado-del-encargo]")).toBeNull();
    expect(enlacesA(documento.body, "/alta?plan=aMedida")).toHaveLength(1);
  });

  it("sin la sección de contacto, el cierre no lleva el enlace, que daría 404", async () => {
    const cierre = elCierre(await dibujar({ contenido: { ...PUBLICADO, secciones: sinSecciones("contacto")(PUBLICADO.secciones) } }));

    expect(enlacesA(cierre, RUTAS.contacto)).toEqual([]);
    expect(enlacesA(cierre, "/alta?plan=aMedida")).toHaveLength(1);
  });

  it("una vidriera cargada antes del cierre termina como antes, sin un cierre vacío", async () => {
    const documento = await dibujar({ contenido: comoAntesDeLosTextosDeLaMaqueta(PUBLICADO) });

    expect(documento.querySelector("[data-cierre-de-la-pagina]")).toBeNull();
    expect(enlacesA(documento.body, RUTAS.contacto)).toEqual([]);
    expect(documento.body.lastElementChild?.id).toBe(anclaDe("axsAMedida"));
  });
});

describe("el llamado después del lujo, en una vidriera cargada antes del cierre de la página (D108)", () => {
  /** Lo publicado antes de los textos de la maqueta (D3 del cierre): sin el cierre, la página termina como la dejó D108. */
  const DE_ANTES = comoAntesDeLosTextosDeLaMaqueta(PUBLICADO);

  /** Los enlaces al alta del a medida de la página, en el orden del documento. */
  function botonesAlAMedida(documento: Document): HTMLAnchorElement[] {
    return enlacesA(documento.body, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida));
  }

  it("con el lujo visible, la página termina con el botón al alta del a medida, con su texto, después del lujo y sobre la grilla", async () => {
    const documento = await dibujar({ contenido: conLujo({}, DE_ANTES) });
    const lujo = seccion(documento, "axsLujo");
    const ultimo = botonesAlAMedida(documento).at(-1)!;
    const llamado = documento.querySelector("[data-llamado-del-encargo]");
    const enlaces = [...documento.body.querySelectorAll("a")];

    expect(botonesAlAMedida(documento)).toHaveLength(2);
    expect(textoDe(ultimo)).toBe(A_MEDIDA.textoDelBoton);
    expect(lujo.compareDocumentPosition(ultimo) & 4).toBe(4);
    expect(lujo.contains(ultimo)).toBe(false);
    // Lo último que se puede tocar es el botón, no el enlace a otro dominio.
    expect(enlaces.at(-1)).toBe(ultimo);
    expect(llamado?.contains(ultimo)).toBe(true);
    expect(llamado?.getAttribute("data-fondo")).toBe("alterno");
    expect(clasesDe(llamado?.querySelector(".grid"))).toEqual(expect.arrayContaining(["grid", "grid-cols-12"]));
  });

  it("el llamado no repite ningún texto de la página: es el botón solo, al pie del lujo, sobre su fondo y en su columna, sin franja propia (D115)", async () => {
    const documento = await dibujar({ contenido: conLujo({}, DE_ANTES) });
    const llamado = documento.querySelector("[data-llamado-del-encargo]")!;
    const [boton] = botonesAlAMedida(documento).filter((uno) => llamado.contains(uno));
    const hoja = readFileSync(join(RAIZ_DEL_SITIO, "app", "(vidriera)", "vidriera.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");

    expect(textoDe(llamado)).toBe(A_MEDIDA.textoDelBoton);
    // El plazo se dice una vez, en el bloque del precio.
    expect(textoDe(documento.body).split(A_MEDIDA.plazo)).toHaveLength(2);
    // Sigue la banda del lujo: el mismo fondo.
    expect(llamado.getAttribute("data-fondo")).toBe("alterno");
    expect(clasesDe(llamado)).toContain("bg-[var(--fondo-alterno)]");
    expect(boton).toBeDefined();
    // El lujo no suma su aire de abajo cuando lo sigue el llamado: entre el enlace a la demo y el botón no queda una franja vacía.
    expect(hoja).toMatch(/\[data-fondo="alterno"\]:has\(\+ \[data-llamado-del-encargo\]\) ?\{ ?padding-bottom: 0;? ?\}/);
  });

  it("los dos botones al alta van en el mismo lugar: en la angosta, contra el borde derecho, y hasta 1080 px a la izquierda (D121)", async () => {
    const documento = await dibujar({ contenido: conLujo({}, DE_ANTES) });
    const [delPrecio, delLlamado] = botonesAlAMedida(documento);

    // Antes, el del precio cerraba su fila a la derecha y el del llamado arrancaba en la columna 1: el mismo botón en lados opuestos.
    expect(clasesDe(delLlamado?.parentElement)).toEqual(clasesDe(delPrecio?.parentElement));
    expect(clasesDe(delLlamado?.parentElement)).toEqual(expect.arrayContaining(["col-start-9", "col-span-4", "flex", "justify-end", "max-[1080px]:justify-start"]));
    expect(delLlamado?.parentElement?.parentElement?.className).toContain("grid-cols-12");
  });

  it("sin el lujo, el botón no se repite: la página termina con el del precio, una sola vez", async () => {
    const documento = await dibujar({ contenido: DE_ANTES });

    expect(documento.querySelector("[data-llamado-del-encargo]")).toBeNull();
    expect(botonesAlAMedida(documento)).toHaveLength(1);
    expect(seccion(documento, "axsAMedida").querySelector("[data-precio-del-encargo]")?.contains(botonesAlAMedida(documento)[0]!)).toBe(true);
  });
});

describe("textoDelPrecioDelLujo", () => {
  const EXTRA = PRECIOS.extras.find((extra) => extra.clave === "productoDeLujo")!;

  it("llena {monto} con el monto del extra y, si la lista dice que es un piso, el «Desde» de axsPlanes.textos en minúscula dentro de la frase", () => {
    expect(textoDelPrecioDelLujo(PRECIOS, "Cada producto nuevo, {monto}.", TEXTOS)).toEqual({ texto: "Cada producto nuevo, desde $\u00a040.000.", monto: "desde $\u00a040.000" });
    expect(textoDelPrecioDelLujo(PRECIOS, "Cada producto nuevo, {monto}.", { ...TEXTOS, desde: "A partir de" })?.texto).toBe("Cada producto nuevo, a partir de $\u00a040.000.");
  });

  it("al principio de una oración, el «Desde» como lo escribe axsPlanes.textos", () => {
    expect(textoDelPrecioDelLujo(PRECIOS, "{monto} por producto.", TEXTOS)?.texto).toBe("Desde $\u00a040.000 por producto.");
    expect(textoDelPrecioDelLujo(PRECIOS, "Se cotizan aparte. {monto} por producto.", TEXTOS)?.texto).toBe("Se cotizan aparte. Desde $\u00a040.000 por producto.");
  });

  it("si el texto ya dice «desde» delante de la marca, no lo repite", () => {
    expect(textoDelPrecioDelLujo(PRECIOS, "Cada producto nuevo, desde {monto}.", TEXTOS)).toEqual({ texto: "Cada producto nuevo, desde $\u00a040.000.", monto: "$\u00a040.000" });
  });

  it("un extra que no es un piso va sin «Desde»", () => {
    const lista = { ...PRECIOS, extras: [{ ...EXTRA, desde: false }] };

    expect(textoDelPrecioDelLujo(lista, "Cada producto nuevo, {monto}.", TEXTOS)?.texto).toBe("Cada producto nuevo, $\u00a040.000.");
  });

  it("sin precios o sin el extra en la lista, null: quien dibuja no muestra ningún monto", () => {
    expect(textoDelPrecioDelLujo(null, "Cada producto nuevo, {monto}.", TEXTOS)).toBeNull();
    expect(textoDelPrecioDelLujo(LISTA_SIN_EL_LUJO, "Cada producto nuevo, {monto}.", TEXTOS)).toBeNull();
  });
});

describe("las rutas", () => {
  it("con axsAMedida oculta, /a-medida da 404 y el inicio no la resume", async () => {
    const sinAMedida = { ...PUBLICADO, secciones: sinSecciones("axsAMedida")(PUBLICADO.secciones) };
    cmsDeMentira({ contenido: { estado: 200, cuerpo: sinAMedida }, precios: { estado: 200, cuerpo: PRECIOS }, opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA } });

    expect(await esNoEncontrada((await pagina()).default())).toBe(true);

    const inicio = (await import("@/app/(vidriera)/page")) as Pagina;
    const documento = documentoDe((await inicio.default())!);
    expect(documento.getElementById(anclaDe("axsAMedida"))).toBeNull();
    expect(enlacesA(documento, RUTAS.aMedida)).toHaveLength(0);
  });

  it("con axsAMedida oculta y el lujo visible, también 404: la página es del a medida", async () => {
    cmsDeMentira({ contenido: { estado: 200, cuerpo: conLujo({}, { ...PUBLICADO, secciones: sinSecciones("axsAMedida")(PUBLICADO.secciones) }) } });

    expect(await esNoEncontrada((await pagina()).default())).toBe(true);
  });
});

describe("generateMetadata de /a-medida", () => {
  const IMAGEN = fotoDelCms("a-medida-compartir.png", 1200, 630);
  const CON_IMAGEN = conAMedida({ seo: { ...A_MEDIDA.seo, imagen: IMAGEN } });

  async function metadatos(contenido: unknown = CON_IMAGEN): Promise<Metadata> {
    cmsDeMentira({ contenido: { estado: 200, cuerpo: contenido } });
    return (await pagina()).generateMetadata();
  }

  it("da el título, la descripción, la imagen para compartir y la canónica del seo de axsAMedida, con URL_DEL_SITIO_DE_AXS", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    const datos = await metadatos();

    expect(datos.title).toEqual({ absolute: A_MEDIDA.seo.titulo });
    expect(datos.description).toBe(A_MEDIDA.seo.descripcion);
    expect(datos.alternates).toEqual({ canonical: RUTAS.aMedida });
    expect(datos.openGraph).toMatchObject({ url: "https://axs.com.ar/a-medida", title: A_MEDIDA.seo.titulo, images: [{ url: IMAGEN.url, width: 1200, height: 630 }] });
    expect(datos.robots).toEqual({ index: false, follow: false });
  });

  it("sin URL_DEL_SITIO_DE_AXS, sin canónica ni imagen", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    const datos = await metadatos();

    expect(datos.title).toEqual({ absolute: A_MEDIDA.seo.titulo });
    expect(datos.description).toBe(A_MEDIDA.seo.descripcion);
    expect(datos.alternates).toBeUndefined();
    expect(datos.openGraph).not.toHaveProperty("images");
    expect(datos.openGraph).not.toHaveProperty("url");
  });

  it("noindex con el sitio noDisponible, aunque se pueda indexar (D51)", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    const datos = await metadatos({ estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." });

    expect(datos.robots).toEqual({ index: false, follow: false });
    expect(datos.title).toBe("Este sitio no está disponible por ahora.");
  });

  it("con axsAMedida oculta no dice ninguna canónica: queda lo del layout y el 404", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");

    expect(await metadatos({ ...PUBLICADO, secciones: sinSecciones("axsAMedida")(PUBLICADO.secciones) })).toEqual({});
  });
});

/** El texto del elemento que describe al video (`aria-describedby`). */
function documentoDeLaDescripcion(video: HTMLVideoElement | null | undefined): string {
  const id = video?.getAttribute("aria-describedby");
  return id ? textoDe(video?.ownerDocument.getElementById(id)) : "";
}
