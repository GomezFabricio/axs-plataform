import { ETIQUETAS_DE_PALETA, anclaDe, type ClaveMoldeGenerico } from "@axs/cms-client/claves";
import type { ContenidoDeSitio, Ejemplo, RubroDeAxs, Seccion, SeccionDe } from "@axs/cms-client";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Ejemplos } from "@/components/vidriera/Ejemplos";
import { MuestrarioDePaletas } from "@/components/vidriera/MuestrarioDePaletas";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { completarMarcas } from "@/lib/marcas";
import { PEDIDOS_DE_LA_VIDRIERA } from "@/lib/paginas";
import { crearRegistroDeLaVidriera, datosDelRegistroDe } from "@/lib/registro";
import { RUTA_DE_RUBRO, rutaDelRubro } from "@/lib/rubros";
import { Renderizador } from "@axs/secciones";
import { AIRE_DE_SECCION, COLUMNA_ANCHA_A_LA_DERECHA, COLUMNA_ANGOSTA_A_LA_IZQUIERDA, COLUMNAS_DE_LA_GRILLA, CONTENEDOR } from "@/components/vidriera/clases";
import {
  OPCIONES_CON_COMERCIOS,
  OPCIONES_DEL_ALTA,
  ORIGEN_DEL_CMS,
  PRECIOS,
  cmsDeMentira,
  conFotos,
  conPerfumeriasComoCasoDeComercios,
  contenidoDeLaVidriera,
  documentoDe,
  enlacesA,
  fotoDelCms,
} from "./soporte/vidriera";

/**
 * Las páginas de los rubros (tarea 10, secciones 6 y 8.2 del diseño, la maqueta aprobada de D63): `/rubros/marca-personal` y
 * `/rubros/perfumerias`, cada una con el ítem de su rubro de `axsRubros`: la captura grande con el muestrario de paletas, cuántas
 * secciones trae, lo que trae, sus ejemplos y los botones al alta. Un rubro que no se ofrece no tiene página (D21, D45).
 */

type Parametros = { params: Promise<{ rubro: string }> };
type Pagina = {
  default: (props: Parametros) => Promise<ReactElement | null>;
  generateMetadata: (props: Parametros) => Promise<Metadata>;
  generateStaticParams: () => Promise<Array<{ rubro: string }>>;
  revalidate: number;
  dynamicParams?: boolean;
};

async function pagina(): Promise<Pagina> {
  return (await import("@/app/(vidriera)/rubros/[rubro]/page")) as Pagina;
}

function conRuta(rubro: string): Parametros {
  return { params: Promise.resolve({ rubro }) };
}

const PUBLICADO = conFotos(contenidoDeLaVidriera());

function laSeccionDe<T extends Seccion["tipo"]>(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> {
  return contenido.secciones.find((seccion) => seccion.tipo === tipo) as SeccionDe<T>;
}

const RUBROS = laSeccionDe(PUBLICADO, "axsRubros");
const PORTADA = laSeccionDe(PUBLICADO, "axsPortada");

function rubroDe(contenido: ContenidoDeSitio, clave: ClaveMoldeGenerico): RubroDeAxs {
  return laSeccionDe(contenido, "axsRubros").rubros.find((rubro) => rubro.rubro === clave)!;
}

/** El contenido con los rubros cambiados (por ejemplo, uno quitado del documento). */
function conRubros(cambio: (rubros: RubroDeAxs[]) => RubroDeAxs[], contenido: ContenidoDeSitio = PUBLICADO): ContenidoDeSitio {
  return { ...contenido, secciones: contenido.secciones.map((una) => (una.tipo === "axsRubros" ? { ...una, rubros: cambio(una.rubros) } : una)) };
}

type Respuesta = { estado: number; cuerpo: unknown };

function responder(respuestas: { contenido?: unknown; opciones?: Respuesta } = {}) {
  cmsDeMentira({
    contenido: { estado: 200, cuerpo: respuestas.contenido ?? PUBLICADO },
    precios: { estado: 200, cuerpo: PRECIOS },
    opciones: respuestas.opciones ?? { estado: 200, cuerpo: OPCIONES_DEL_ALTA },
  });
}

/** Dibuja la página de un rubro con lo que responde el CMS de mentira. */
async function dibujar(ruta: string, respuestas: { contenido?: unknown; opciones?: Respuesta } = {}): Promise<Document> {
  responder(respuestas);
  const arbol = await (await pagina()).default(conRuta(ruta));
  if (arbol === null) throw new Error("La página del rubro no dibujó nada.");
  return documentoDe(arbol);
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

const ABIERTOS_SOLO = (...rubros: ClaveMoldeGenerico[]): Respuesta => ({
  estado: 200,
  cuerpo: { ...OPCIONES_DEL_ALTA, rubros: OPCIONES_DEL_ALTA.rubros.filter(({ clave }) => rubros.includes(clave)) },
});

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

describe("la página de un rubro", () => {
  it("se revalida cada 60 segundos, como el contenido, y un rubro nuevo aparece sin compilar (DP7, sección 16)", async () => {
    const modulo = await pagina();

    expect(modulo.revalidate).toBe(60);
    expect(modulo.dynamicParams).not.toBe(false);
  });

  it("la página del rubro muestra su captura con el muestrario de paletas, lo que trae, el texto de lugares con el número del contrato y sus ejemplos (D63)", async () => {
    for (const clave of ["marcaPersonal", "perfumes"] as const) {
      const rubro = rubroDe(PUBLICADO, clave);
      const documento = await dibujar(RUTA_DE_RUBRO[clave]);
      const titulo = documento.querySelector("h1");

      expect(titulo?.textContent, clave).toBe(rubro.nombre);
      expect(documento.body.textContent).toContain(rubro.frase);

      const muestrario = documento.querySelector("[data-muestrario]")!;
      expect(muestrario, clave).not.toBeNull();
      const capturas = [...muestrario.querySelectorAll("[data-pantalla] img")].map((imagen) => imagen.getAttribute("src"));
      expect(capturas, clave).toHaveLength(rubro.muestras.length);
      expect(capturas.every((src) => src?.includes(encodeURIComponent(`${clave}-`))), clave).toBe(true);
      const leyenda = muestrario.querySelector("fieldset legend");
      expect(leyenda?.textContent).toBe(RUBROS.textoDeLasPaletas);
      expect([...muestrario.querySelectorAll("fieldset label")].map((etiqueta) => etiqueta.textContent)).toEqual(
        rubro.muestras.map((muestra) => ETIQUETAS_DE_PALETA[muestra.paleta]),
      );

      const lugares = completarMarcas(rubro.textoDeLugares, { lugares: String(rubro.lugares) });
      expect([...documento.querySelectorAll("h2, p")].map((parrafo) => parrafo.textContent), clave).toContain(lugares);
      expect(lugares).toContain(clave === "perfumes" ? "6" : "5");

      const trae = [...documento.querySelectorAll("ul li")].map((item) => item.textContent?.trim());
      for (const cosa of rubro.loQueTrae) expect(trae, cosa).toContain(cosa);

      const ejemplos = [...documento.querySelectorAll("[data-ejemplos] figure")];
      expect(ejemplos, clave).toHaveLength(rubro.ejemplos.length);
      expect(ejemplos[0]?.querySelector("figcaption")?.textContent).toContain(rubro.ejemplos[0]!.nombre);
      expect(ejemplos[0]?.querySelector("img")?.getAttribute("src")).toContain(encodeURIComponent(ORIGEN_DEL_CMS));
    }
  });

  it("la columna de lo que trae tiene título: el texto de los lugares es su h2, sin texto nuevo en el CMS (D101)", async () => {
    for (const clave of ["marcaPersonal", "perfumes"] as const) {
      const rubro = rubroDe(PUBLICADO, clave);
      const titulo = (await dibujar(RUTA_DE_RUBRO[clave])).querySelector("h2");

      expect(titulo?.textContent, clave).toBe(completarMarcas(rubro.textoDeLugares, { lugares: String(rubro.lugares) }));
      expect(titulo?.nextElementSibling?.tagName, clave).toBe("UL");
    }
  });

  it("cada aclaración se lee una sola vez, junto a la captura que explica: la del ejemplo que repite una muestra, debajo del muestrario", async () => {
    const rubro = rubroDe(PUBLICADO, "marcaPersonal");
    const aclaracion = rubro.ejemplos[0]!.aclaracion!;
    // El contenido de partida (D105): el único ejemplo es la captura de la última muestra, que el muestrario también apila.
    expect(rubro.ejemplos[0]!.imagen?.url).toBe(rubro.muestras.at(-1)!.imagen?.url);
    const documento = await dibujar(RUTA_DE_RUBRO.marcaPersonal);
    const veces = [...documento.querySelectorAll("p, span")].filter((nodo) => nodo.textContent === aclaracion);

    expect(veces).toHaveLength(1);
    expect(veces[0]!.closest("[data-muestrario]")).not.toBeNull();
    // El ejemplo sigue con su captura y su nombre.
    expect(documento.querySelector("[data-ejemplos] figcaption")?.textContent).toBe(rubro.ejemplos[0]!.nombre);
  });

  it("la aclaración de un ejemplo que es otro sitio va debajo de su captura, una sola vez", async () => {
    const otro: Ejemplo = { nombre: "Ana Gauna, fotógrafa", imagen: fotoDelCms("ana.jpg", 1440, 900), inventado: true, aclaracion: "Ana Gauna es inventada.", enlace: null };
    const contenido = conRubros((rubros) => rubros.map((uno) => (uno.rubro === "marcaPersonal" ? { ...uno, ejemplos: [...uno.ejemplos, otro] } : uno)));
    const documento = await dibujar(RUTA_DE_RUBRO.marcaPersonal, { contenido });
    const veces = [...documento.querySelectorAll("p, span")].filter((nodo) => nodo.textContent === otro.aclaracion);

    expect(veces).toHaveLength(1);
    expect(veces[0]!.closest("[data-ejemplos]")).not.toBeNull();
  });

  it("el título del rubro es el único h1 de la página", async () => {
    const documento = await dibujar(RUTA_DE_RUBRO.perfumes);

    expect(documento.querySelectorAll("h1")).toHaveLength(1);
  });

  it("la captura grande se pide primero y se ve sin esperar ninguna entrada: es la imagen principal de la página", async () => {
    const documento = await dibujar(RUTA_DE_RUBRO.marcaPersonal);
    const muestrario = documento.querySelector("[data-muestrario]")!;
    const [primera, ...resto] = [...muestrario.querySelectorAll("[data-pantalla] img")];

    expect(primera?.getAttribute("fetchpriority")).toBe("high");
    expect(primera?.getAttribute("loading")).not.toBe("lazy");
    // Las otras están en el mismo marco, en la primera pantalla, y transparentes: `lazy` no las difiere (decide por cercanía, no por
    // visibilidad), así que van con prioridad baja para no competir con la principal.
    expect(resto.length).toBeGreaterThan(0);
    for (const otra of resto) {
      expect(otra.getAttribute("loading")).toBe("lazy");
      expect(otra.getAttribute("fetchpriority")).toBe("low");
    }
    // Ninguna entrada con `Reveal` alrededor del título ni de la captura: atrasaría la imagen principal.
    let ancestro: Element | null = muestrario;
    while (ancestro !== null) {
      expect(ancestro.getAttribute("style") ?? "").not.toMatch(/opacity:\s*0(?![.\d])/);
      ancestro = ancestro.parentElement;
    }
    expect(documento.querySelectorAll('img[fetchpriority="high"]')).toHaveLength(1);
  });

  it("fuera de la página del rubro (el inicio) el muestrario no cambia la prioridad de ninguna captura", () => {
    const rubro = rubroDe(PUBLICADO, "marcaPersonal");
    const documento = documentoDe(<MuestrarioDePaletas nombre="m" leyenda="Paletas" muestras={rubro.muestras} aclaraciones={[]} tamano="100vw" />);
    const capturas = [...documento.querySelectorAll("[data-pantalla] img")];

    expect(capturas).toHaveLength(rubro.muestras.length);
    for (const captura of capturas) {
      expect(captura.getAttribute("loading")).toBe("lazy");
      expect(captura.getAttribute("fetchpriority")).toBeNull();
    }
  });

  it("el botón lleva al genérico con ese rubro y el secundario al a medida, sin rubro", async () => {
    for (const clave of ["marcaPersonal", "perfumes"] as const) {
      const rubro = rubroDe(PUBLICADO, clave);
      const documento = await dibujar(RUTA_DE_RUBRO[clave]);
      const alGenerico = enlacesA(documento, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.porRubro[clave]));
      const alAMedida = enlacesA(documento, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida));

      expect(alGenerico.map((enlace) => enlace.textContent), clave).toEqual([rubro.textoDelBoton]);
      expect(alAMedida.map((enlace) => enlace.textContent), clave).toEqual([rubro.textoDelBotonAMedida]);
      expect(direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida)).not.toContain("rubro");
      // Ningún otro botón al alta en la página (la cabecera es del layout).
      expect(documento.querySelectorAll("[data-boton-al-alta]"), clave).toHaveLength(2);
    }
  });

  it("con el alta sola cerrada, el botón del genérico dice el texto de la portada y va al alta igual (D37)", async () => {
    const documento = await dibujar(RUTA_DE_RUBRO.marcaPersonal, { opciones: { estado: 200, cuerpo: { ...OPCIONES_DEL_ALTA, altaSolaAbierta: false } } });

    expect(enlacesA(documento, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.porRubro.marcaPersonal)).map((enlace) => enlace.textContent)).toEqual([
      PORTADA.textoDelBotonSinAlta,
    ]);
  });
});

describe("los ejemplos", () => {
  const INVENTADO: Ejemplo = {
    nombre: "Rocío Villalba, fotógrafa de Formosa",
    imagen: fotoDelCms("rocio.jpg", 1440, 900),
    inventado: true,
    aclaracion: "Sitio de muestra. Rocío Villalba es una persona inventada.",
    enlace: null,
  };
  const REAL: Ejemplo = {
    nombre: "Perfumería Acosta",
    imagen: fotoDelCms("acosta.jpg", 1440, 900),
    inventado: false,
    aclaracion: "Este texto no se dibuja: el ejemplo es real.",
    enlace: { texto: "Ver el sitio", url: "https://acosta.example" },
  };

  it("un ejemplo inventado muestra su aclaración debajo de la captura, fuera de la imagen", () => {
    const documento = documentoDe(<Ejemplos ejemplos={[INVENTADO]} />);
    const figura = documento.querySelector("figure")!;
    const imagen = figura.querySelector("img")!;
    const leyenda = figura.querySelector("figcaption")!;

    expect(leyenda.textContent).toContain(INVENTADO.aclaracion!);
    // Debajo: la leyenda viene después de la imagen, y la aclaración no es parte de ella (ni su texto alternativo ni algo encima).
    expect(imagen.compareDocumentPosition(leyenda) & 4).toBe(4);
    expect(leyenda.contains(imagen)).toBe(false);
    expect(imagen.getAttribute("alt")).not.toContain(INVENTADO.aclaracion!);
    // Nada con texto encima de la captura: la foto es la primera hija de la figura y la leyenda, la última.
    expect(figura.firstElementChild).toBe(imagen);
    expect(figura.lastElementChild).toBe(leyenda);
  });

  it("un ejemplo real no muestra aclaración, aunque traiga una", () => {
    const documento = documentoDe(<Ejemplos ejemplos={[REAL]} />);

    expect(documento.body.textContent).toContain(REAL.nombre);
    expect(documento.body.textContent).not.toContain(REAL.aclaracion!);
  });

  it("un ejemplo sin enlace no dibuja un enlace vacío", () => {
    const sinEnlace = documentoDe(<Ejemplos ejemplos={[INVENTADO]} />);
    expect(sinEnlace.querySelectorAll("a")).toHaveLength(0);

    const conEnlace = documentoDe(<Ejemplos ejemplos={[INVENTADO, REAL]} />);
    const enlaces = [...conEnlace.querySelectorAll("a")];
    expect(enlaces.map((enlace) => [enlace.getAttribute("href"), enlace.textContent?.trim()])).toEqual([[REAL.enlace!.url, REAL.enlace!.texto]]);
  });

  it("la grilla no deja columnas vacías: un ejemplo solo ocupa la columna entera, con su leyenda debajo", () => {
    for (const ejemplos of [[INVENTADO], [INVENTADO, REAL], [INVENTADO, REAL, { ...REAL, nombre: "Otro" }]]) {
      const documento = documentoDe(<Ejemplos ejemplos={ejemplos} />);
      const lista = documento.querySelector("[data-ejemplos]")!;

      // `auto-fit` junta las pistas que sobran, así uno, dos o tres ejemplos se reparten la columna (con `auto-fill`, uno solo quedaba en
      // un tercio). Las pistas de 220 px o más dejan entrar tres en la columna de 7 de 12 a 1440, sin un tercero solo en otra fila.
      expect(lista.className, String(ejemplos.length)).toMatch(/grid-cols-\[repeat\(auto-fit,minmax\(min\(100%,220px\),1fr\)\)\]/);
      expect(lista.className).not.toMatch(/auto-fill/);
      for (const figura of documento.querySelectorAll("figure")) expect(figura.lastElementChild?.tagName).toBe("FIGCAPTION");
    }
  });

  it("cada captura pide el ancho que le toca según cuántos ejemplos se reparten la columna, no el de uno solo (D114)", () => {
    const esperado = {
      1: "(max-width: 760px) 100vw, (max-width: 1080px) 100vw, 56vw",
      2: "(max-width: 760px) 100vw, (max-width: 1080px) 50vw, 28vw",
      3: "(max-width: 760px) 100vw, (max-width: 1080px) 34vw, 19vw",
    } as const;
    for (const cantidad of [1, 2, 3] as const) {
      const ejemplos = Array.from({ length: cantidad }, (_, indice) => ({ ...REAL, nombre: `Ejemplo ${indice}` }));
      const documento = documentoDe(<Ejemplos ejemplos={ejemplos} />);

      for (const imagen of documento.querySelectorAll("img")) expect(imagen.getAttribute("sizes"), String(cantidad)).toBe(esperado[cantidad]);
    }
  });

  it("un ejemplo cuya foto es de otro cliente (dirección vacía) se muestra sin la foto, con su nombre", () => {
    const documento = documentoDe(<Ejemplos ejemplos={[{ ...REAL, imagen: { url: "", textoAlternativo: "" } }]} />);

    expect(documento.querySelectorAll("img")).toHaveLength(0);
    expect(documento.querySelector("figcaption")?.textContent).toContain(REAL.nombre);
  });

  it("sin foto (la vista previa), la silueta en su lugar", () => {
    const documento = documentoDe(<Ejemplos ejemplos={[{ ...INVENTADO, imagen: null }]} />);

    const figura = documento.querySelector("figure")!;

    expect(figura.querySelector("img")).toBeNull();
    expect(figura.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(figura.querySelector("figcaption")?.textContent).toContain(INVENTADO.nombre);
  });
});

describe("las rutas de los rubros", () => {
  it("/rubros/perfumes, /rubros/Perfumerias, /rubros/%2e%2e y un rubro quitado del documento dan 404", async () => {
    for (const ruta of ["perfumes", "Perfumerias", "%2e%2e", "..", "constructor", ""]) {
      responder();
      expect(await esNoEncontrada((await pagina()).default(conRuta(ruta))), ruta).toBe(true);
    }
    const sinPerfumerias = conRubros((rubros) => rubros.filter((rubro) => rubro.rubro !== "perfumes"));
    responder({ contenido: sinPerfumerias });
    expect(await esNoEncontrada((await pagina()).default(conRuta(RUTA_DE_RUBRO.perfumes)))).toBe(true);
    responder({ contenido: sinPerfumerias });
    expect(await esNoEncontrada((await pagina()).default(conRuta(RUTA_DE_RUBRO.marcaPersonal)))).toBe(false);

    const sinLaSeccion = { ...PUBLICADO, secciones: PUBLICADO.secciones.filter((una) => una.tipo !== "axsRubros") };
    responder({ contenido: sinLaSeccion });
    expect(await esNoEncontrada((await pagina()).default(conRuta(RUTA_DE_RUBRO.marcaPersonal)))).toBe(true);
  });

  it("los parámetros estáticos son los rubros del contenido", async () => {
    responder();
    await expect((await pagina()).generateStaticParams()).resolves.toEqual([{ rubro: "marca-personal" }, { rubro: "perfumerias" }]);

    responder({ contenido: conRubros((rubros) => rubros.filter((rubro) => rubro.rubro === "perfumes")) });
    await expect((await pagina()).generateStaticParams()).resolves.toEqual([{ rubro: "perfumerias" }]);
  });

  it("un rubro cerrado en las opciones del alta no tiene página", async () => {
    responder({ opciones: ABIERTOS_SOLO("perfumes") });
    await expect((await pagina()).generateStaticParams()).resolves.toEqual([{ rubro: "perfumerias" }]);

    responder({ opciones: ABIERTOS_SOLO("perfumes") });
    expect(await esNoEncontrada((await pagina()).default(conRuta(RUTA_DE_RUBRO.marcaPersonal)))).toBe(true);
    responder({ opciones: ABIERTOS_SOLO("perfumes") });
    expect(await esNoEncontrada((await pagina()).default(conRuta(RUTA_DE_RUBRO.perfumes)))).toBe(false);
  });

  it("si las opciones no llegan, valen los del contenido (D21)", async () => {
    responder({ opciones: { estado: 500, cuerpo: {} } });
    await expect((await pagina()).generateStaticParams()).resolves.toEqual([{ rubro: "marca-personal" }, { rubro: "comercios" }, { rubro: "perfumerias" }]);

    const documento = await dibujar(RUTA_DE_RUBRO.marcaPersonal, { opciones: { estado: 500, cuerpo: {} } });
    expect(documento.querySelector("h1")?.textContent).toBe(rubroDe(PUBLICADO, "marcaPersonal").nombre);
    // El alta se toma como abierta: el botón dice el suyo.
    expect(enlacesA(documento, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.porRubro.marcaPersonal))[0]?.textContent).toBe(rubroDe(PUBLICADO, "marcaPersonal").textoDelBoton);
  });

  it("con ningún rubro abierto, ninguna página de rubro (D45)", async () => {
    responder({ opciones: ABIERTOS_SOLO() });
    await expect((await pagina()).generateStaticParams()).resolves.toEqual([]);

    for (const ruta of Object.values(RUTA_DE_RUBRO)) {
      responder({ opciones: ABIERTOS_SOLO() });
      expect(await esNoEncontrada((await pagina()).default(conRuta(ruta))), ruta).toBe(true);
    }
  });

  it("sin servicio, ningún parámetro y la página no dibuja nada: el layout pone la página neutra", async () => {
    const sinServicio = { estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." };
    responder({ contenido: sinServicio });
    await expect((await pagina()).generateStaticParams()).resolves.toEqual([]);

    responder({ contenido: sinServicio });
    await expect((await pagina()).default(conRuta(RUTA_DE_RUBRO.perfumes))).resolves.toBeNull();
  });
});

describe("generateMetadata de un rubro", () => {
  const IMAGEN = fotoDelCms("perfumerias-compartir.png", 1200, 630);
  const CON_IMAGEN = conRubros((rubros) => rubros.map((rubro) => (rubro.rubro === "perfumes" ? { ...rubro, seo: { ...rubro.seo, imagen: IMAGEN } } : rubro)));
  const SEO = rubroDe(CON_IMAGEN, "perfumes").seo;

  async function metadatos(ruta: string = RUTA_DE_RUBRO.perfumes, contenido: unknown = CON_IMAGEN): Promise<Metadata> {
    responder({ contenido });
    return (await pagina()).generateMetadata(conRuta(ruta));
  }

  it("generateMetadata del rubro da el título, la descripción, la imagen para compartir y la canónica de su seo, con URL_DEL_SITIO_DE_AXS", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    const datos = await metadatos();

    expect(datos.title).toEqual({ absolute: SEO.titulo });
    expect(datos.description).toBe(SEO.descripcion);
    expect(datos.alternates).toEqual({ canonical: rutaDelRubro("perfumes") });
    expect(datos.openGraph).toMatchObject({ url: "https://axs.com.ar/rubros/perfumerias", title: SEO.titulo, images: [{ url: IMAGEN.url, width: 1200, height: 630 }] });
    expect(datos.robots).toEqual({ index: false, follow: false });
  });

  it("cada rubro da el seo suyo, no el del otro", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    const datos = await metadatos(RUTA_DE_RUBRO.marcaPersonal);

    expect(datos.title).toEqual({ absolute: rubroDe(CON_IMAGEN, "marcaPersonal").seo.titulo });
    expect(datos.alternates).toEqual({ canonical: "/rubros/marca-personal" });
    // Sin imagen propia, la de los ajustes (que en los tests no está): ninguna.
    expect(datos.openGraph).not.toHaveProperty("images");
  });

  it("sin URL_DEL_SITIO_DE_AXS, sin canónica ni imagen", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    const datos = await metadatos();

    expect(datos.title).toEqual({ absolute: SEO.titulo });
    expect(datos.description).toBe(SEO.descripcion);
    expect(datos.alternates).toBeUndefined();
    expect(datos.openGraph).not.toHaveProperty("images");
    expect(datos.openGraph).not.toHaveProperty("url");
  });

  it("noindex con el sitio noDisponible, aunque se pueda indexar (D51)", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    const datos = await metadatos(RUTA_DE_RUBRO.perfumes, { estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." });

    expect(datos.robots).toEqual({ index: false, follow: false });
    expect(datos.title).toBe("Este sitio no está disponible por ahora.");
  });

  it("un rubro sin página no dice ninguna canónica: queda lo del layout y el 404", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");

    expect(await metadatos("perfumes")).toEqual({});
  });
});

describe("la sección entera en el registro (la de la vista previa, tarea 13)", () => {
  function dibujarLaSeccion(contenido: ContenidoDeSitio, opciones: Parameters<typeof datosDelRegistroDe>[2]): Document {
    const registro = crearRegistroDeLaVidriera(datosDelRegistroDe(contenido, PRECIOS, opciones), "completa");
    return documentoDe(<Renderizador secciones={[laSeccionDe(contenido, "axsRubros")]} ajustes={contenido.ajustes} registro={registro} />);
  }

  it("dibuja el detalle de cada rubro que se ofrece, uno debajo del otro, con el ancla de la sección", () => {
    const documento = dibujarLaSeccion(PUBLICADO, null);
    const seccion = documento.getElementById(anclaDe("axsRubros"))!;

    expect(seccion).not.toBeNull();
    // Perfumerías es un caso de Comercios: va como un renglón dentro del detalle de Comercios, no con su detalle aparte.
    const sinLosCasos = RUBROS.rubros.filter((rubro) => rubro.esUnCasoDe === null);
    expect([...seccion.querySelectorAll("[data-muestrario]")]).toHaveLength(sinLosCasos.length);
    expect([...seccion.querySelectorAll("h1")].map((titulo) => titulo.textContent)).toEqual(sinLosCasos.map((rubro) => rubro.nombre));
    expect(seccion.querySelector("[data-casos] h2")?.textContent).toBe(rubroDe(PUBLICADO, "perfumes").nombre);
  });

  it("con un rubro cerrado, solo los abiertos; con ninguno abierto, todos sin el botón del genérico (D45)", () => {
    const uno = dibujarLaSeccion(PUBLICADO, { altaSolaAbierta: true, rubros: ["perfumes"] });
    expect([...uno.querySelectorAll("h1")].map((titulo) => titulo.textContent)).toEqual([rubroDe(PUBLICADO, "perfumes").nombre]);

    const ninguno = dibujarLaSeccion(PUBLICADO, { altaSolaAbierta: true, rubros: [] });
    // Sin ninguno abierto, ningún rubro tiene página y el caso se queda aparte (D45): los tres, cada uno con su detalle.
    expect(ninguno.querySelectorAll("h1")).toHaveLength(3);
    for (const clave of ["marcaPersonal", "comercios", "perfumes"] as const) {
      expect(enlacesA(ninguno, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.porRubro[clave])), clave).toEqual([]);
    }
  });
});

describe("los casos de un rubro: Perfumerías dentro de Comercios (molde de comercios, 5.7)", () => {
  // El contenido lo arma el test: marca personal, comercios y perfumerías, con perfumerías como un caso de comercios.
  const CON_CASOS = conFotos(conPerfumeriasComoCasoDeComercios(contenidoDeLaVidriera()));
  const PERFUMERIAS = rubroDe(CON_CASOS, "perfumes");
  const COMERCIOS = rubroDe(CON_CASOS, "comercios");
  const conTodosAbiertos = { contenido: CON_CASOS, opciones: { estado: 200, cuerpo: OPCIONES_CON_COMERCIOS } };
  const abiertosSolo = (...rubros: ClaveMoldeGenerico[]): Respuesta => ({
    estado: 200,
    cuerpo: { ...OPCIONES_CON_COMERCIOS, rubros: OPCIONES_CON_COMERCIOS.rubros.filter(({ clave }) => rubros.includes(clave)) },
  });

  /** El inicio, con lo que responde el CMS de mentira. */
  async function dibujarElInicio(respuestas: { contenido?: unknown; opciones?: Respuesta } = conTodosAbiertos): Promise<Document> {
    responder(respuestas);
    const modulo = (await import("@/app/(vidriera)/page")) as { default: () => Promise<ReactElement | null> };
    const arbol = await modulo.default();
    if (arbol === null) throw new Error("El inicio no dibujó nada.");
    return documentoDe(arbol);
  }

  it("el inicio muestra Marca personal y Comercios, y no Perfumerías aparte", async () => {
    const documento = await dibujarElInicio();
    const rubros = documento.getElementById(anclaDe("axsRubros"))!;

    expect([...rubros.querySelectorAll("article h3")].map((titulo) => titulo.textContent)).toEqual([rubroDe(CON_CASOS, "marcaPersonal").nombre, COMERCIOS.nombre]);
    expect(rubros.textContent).not.toContain(PERFUMERIAS.nombre);
  });

  it("si Comercios no se ofrece, Perfumerías vuelve al inicio", async () => {
    const documento = await dibujarElInicio({ contenido: CON_CASOS, opciones: abiertosSolo("marcaPersonal", "perfumes") });

    expect([...documento.getElementById(anclaDe("axsRubros"))!.querySelectorAll("article h3")].map((titulo) => titulo.textContent)).toEqual([rubroDe(CON_CASOS, "marcaPersonal").nombre, PERFUMERIAS.nombre]);
  });

  it("la página de Comercios lleva el bloque de Perfumerías con su enlace a /rubros/perfumerias", async () => {
    const documento = await dibujar(RUTA_DE_RUBRO.comercios, conTodosAbiertos);
    const bloque = documento.querySelector("[data-casos]")!;

    expect(bloque).not.toBeNull();
    expect(documento.querySelector("h1")?.textContent).toBe(COMERCIOS.nombre);
    expect(documento.querySelectorAll("h1")).toHaveLength(1);
    // El caso se resume en su nombre y su frase, con el enlace a su propia página: no se dibuja entero dentro de la de Comercios.
    expect(bloque.querySelector("h2")?.textContent).toBe(PERFUMERIAS.nombre);
    expect(bloque.textContent).toContain(PERFUMERIAS.frase);
    const enlace = bloque.querySelector("a")!;
    expect(enlace.getAttribute("href")).toBe("/rubros/perfumerias");
    expect(enlace.textContent?.trim()).toBe(PERFUMERIAS.textoDelEnlace);
    expect(rutaDelRubro("perfumes")).toBe("/rubros/perfumerias");
    expect(documento.querySelectorAll("[data-muestrario]")).toHaveLength(1);
    expect(documento.querySelectorAll("[data-boton-al-alta]")).toHaveLength(2);
    // Debajo de los ejemplos: el bloque viene después de ellos en el documento.
    expect(documento.querySelector("[data-ejemplos]")!.compareDocumentPosition(bloque) & 4).toBe(4);
  });

  it("la página de Perfumerías sigue igual: su detalle entero, sin bloque de casos", async () => {
    const documento = await dibujar(RUTA_DE_RUBRO.perfumes, conTodosAbiertos);

    expect(documento.querySelector("h1")?.textContent).toBe(PERFUMERIAS.nombre);
    expect(documento.querySelector("[data-casos]")).toBeNull();
    expect(documento.querySelectorAll("[data-muestrario]")).toHaveLength(1);
    expect(documento.querySelectorAll("[data-boton-al-alta]")).toHaveLength(2);
    const trae = [...documento.querySelectorAll("ul li")].map((item) => item.textContent?.trim());
    for (const cosa of PERFUMERIAS.loQueTrae) expect(trae, cosa).toContain(cosa);
  });

  it("un caso conserva su página: se arma al construir, con las de los demás", async () => {
    responder(conTodosAbiertos);

    await expect((await pagina()).generateStaticParams()).resolves.toEqual([{ rubro: "marca-personal" }, { rubro: "comercios" }, { rubro: "perfumerias" }]);
  });

  it("la página de Comercios sin Perfumerías abierta, o sin que Perfumerías sea un caso, no lleva el bloque", async () => {
    const sinPerfumerias = await dibujar(RUTA_DE_RUBRO.comercios, { contenido: CON_CASOS, opciones: abiertosSolo("marcaPersonal", "comercios") });
    expect(sinPerfumerias.querySelector("[data-casos]")).toBeNull();

    const sinCaso = conRubros((rubros) => rubros.map((rubro) => ({ ...rubro, esUnCasoDe: null })), CON_CASOS);
    const sinElCaso = await dibujar(RUTA_DE_RUBRO.comercios, { contenido: sinCaso, opciones: { estado: 200, cuerpo: OPCIONES_CON_COMERCIOS } });
    expect(sinElCaso.querySelector("[data-casos]")).toBeNull();
  });

  it("sin las opciones del alta, el caso va en la página de su rubro (D21)", async () => {
    const documento = await dibujar(RUTA_DE_RUBRO.comercios, { contenido: CON_CASOS, opciones: { estado: 500, cuerpo: {} } });

    expect(documento.querySelector("[data-casos] h2")?.textContent).toBe(PERFUMERIAS.nombre);
  });

  it("el bloque respeta la grilla simétrica: una fila por caso, el nombre en la angosta y lo demás en la ancha, con los mismos filetes y el aire de siempre", async () => {
    // Comercios con dos casos: perfumerías y, después, marca personal.
    const dosCasos = conRubros((rubros) => [rubros[1]!, rubros[2]!, { ...rubros[0]!, esUnCasoDe: "comercios" }], CON_CASOS);
    const documento = await dibujar(RUTA_DE_RUBRO.comercios, { contenido: dosCasos, opciones: { estado: 200, cuerpo: OPCIONES_CON_COMERCIOS } });
    const bloque = documento.querySelector("[data-casos]")!;
    const filas = [...bloque.querySelectorAll("[data-caso]")];
    const lleva = (elemento: Element | null | undefined, clases: string) => clases.split(/\s+/).every((clase) => elemento?.classList.contains(clase));

    expect(filas).toHaveLength(2);
    expect(filas.map((fila) => fila.querySelector("h2")?.textContent)).toEqual([PERFUMERIAS.nombre, rubroDe(CON_CASOS, "marcaPersonal").nombre]);
    for (const fila of filas) {
      expect(lleva(fila, COLUMNAS_DE_LA_GRILLA), fila.className).toBe(true);
      expect(lleva(fila.children[0], COLUMNA_ANGOSTA_A_LA_IZQUIERDA)).toBe(true);
      expect(lleva(fila.children[1], COLUMNA_ANCHA_A_LA_DERECHA)).toBe(true);
      expect(fila.children).toHaveLength(2);
      expect(fila.className).toBe(filas[0]!.className);
    }
    expect(lleva(bloque.closest("[data-fondo]"), AIRE_DE_SECCION)).toBe(true);
    expect(lleva(bloque.firstElementChild, CONTENEDOR)).toBe(true);
  });
});
