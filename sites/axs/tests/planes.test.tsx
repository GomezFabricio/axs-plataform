import { anclaDe } from "@axs/cms-client/claves";
import type { ContenidoDeSitio, PreciosPublicos, SeccionDe } from "@axs/cms-client";
import type { Metadata } from "next";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { enPesos } from "@/lib/alta/formato";
import { olvidarLasOpciones } from "@/lib/alta/opciones";
import { olvidarLosPrecios } from "@/lib/alta/precios";
import { datosEstructuradosDePlanes } from "@/lib/metadatos";
import { PEDIDOS_DE_LA_VIDRIERA, RUTAS } from "@/lib/paginas";
import { montoDelExtra, textosDePrecioDelPlan } from "@/lib/textosDePrecio";
import { COLUMNA_ANCHA, COLUMNAS_DE_LA_GRILLA } from "@/components/vidriera/clases";
import {
  OPCIONES_DEL_ALTA,
  ORIGEN_DEL_CMS,
  PRECIOS,
  cmsDeMentira,
  comoAntesDeLosTextosDeLaMaqueta,
  conFotos,
  contenidoDeLaVidriera,
  documentoDe,
  enlacesA,
  fotoDelCms,
  sinSecciones,
} from "./soporte/vidriera";

/**
 * La página de los planes (tarea 9, secciones 6 y 10 del diseño, la maqueta aprobada de D63): `axsPlanes` entera y, después, las
 * preguntas frecuentes. Cada número sale de la lista de precios y cada texto de precio, de `axsPlanes.textos`; sin precios, ninguno.
 */

type Pagina = { default: () => Promise<ReactElement | null>; generateMetadata: () => Promise<Metadata>; revalidate: number };

async function pagina(): Promise<Pagina> {
  return (await import("@/app/(vidriera)/planes/page")) as Pagina;
}

const PUBLICADO = conFotos(contenidoDeLaVidriera());

function seccionDe<T extends ContenidoDeSitio["secciones"][number]["tipo"]>(contenido: ContenidoDeSitio, tipo: T): SeccionDe<T> {
  return contenido.secciones.find((seccion) => seccion.tipo === tipo) as SeccionDe<T>;
}

const PLANES = seccionDe(PUBLICADO, "axsPlanes");
const FAQ = seccionDe(PUBLICADO, "faq");
const TEXTOS = PLANES.textos;

/** La lista completa, con los cinco extras de la lista de partida (migración de las listas y los cupones). */
const LISTA: PreciosPublicos = {
  ...PRECIOS,
  extras: [
    { clave: "seccionAdicional", nombre: "Sección adicional", descripcion: "Un lugar más en la página.", monto: 25000, desde: false },
    { clave: "seccionNueva", nombre: "Sección nueva a medida", descripcion: "Una sección que no existe en el catálogo.", monto: 80000, desde: true },
    { clave: "cargaDeContenido", nombre: "Carga del contenido", descripcion: "Axs carga tus textos.", monto: 40000, desde: false },
    { clave: "dominio", nombre: "Configuración del dominio", descripcion: "Axs conecta tu dominio.", monto: 15000, desde: false },
    { clave: "productoDeLujo", nombre: "Producto nuevo en una sección de lujo", descripcion: "Un producto más.", monto: 40000, desde: true },
  ],
};

const GENERICO = LISTA.planes.find((plan) => plan.clave === "generico")!;
const A_MEDIDA = LISTA.planes.find((plan) => plan.clave === "aMedida")!;

/** Dibuja `/planes` con lo que responde el CMS de mentira. */
async function dibujar(respuestas: { contenido?: ContenidoDeSitio; precios?: { estado: number; cuerpo: unknown } } = {}): Promise<Document> {
  cmsDeMentira({
    contenido: { estado: 200, cuerpo: respuestas.contenido ?? PUBLICADO },
    precios: respuestas.precios ?? { estado: 200, cuerpo: LISTA },
    opciones: { estado: 200, cuerpo: OPCIONES_DEL_ALTA },
  });
  const arbol = await (await pagina()).default();
  if (arbol === null) throw new Error("La página de los planes no dibujó nada.");
  return documentoDe(arbol);
}

function losPlanes(documento: Document): HTMLElement {
  const encontrada = documento.getElementById(anclaDe("axsPlanes"));
  if (encontrada === null) throw new Error("No está la sección de los planes.");
  return encontrada;
}

/** El artículo de un plan, por el nombre de la lista que lleva en su título. */
function articuloDe(seccion: HTMLElement, nombre: string): HTMLElement {
  const articulo = [...seccion.querySelectorAll("article")].find((uno) => uno.querySelector("h2")?.textContent === nombre);
  if (articulo === undefined) throw new Error(`No está el plan ${nombre}`);
  return articulo as HTMLElement;
}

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

describe("textosDePrecioDelPlan", () => {
  it("el genérico: el mensual y el anual con enPesos, el ahorro con el porcentaje, sin «Desde» y sinPagoInicial", () => {
    expect(textosDePrecioDelPlan(GENERICO, TEXTOS, 20)).toEqual({
      desde: null,
      mensual: "$\u00a029.900",
      anual: `$\u00a0287.040 ${TEXTOS.porAno}`,
      ahorro: "pagando el año, 20\u00a0% menos",
      pagoInicial: TEXTOS.sinPagoInicial,
      montoDelPagoInicial: null,
    });
  });

  it("el a medida: «Desde», y conPagoInicial con 300000 y 3", () => {
    expect(textosDePrecioDelPlan(A_MEDIDA, TEXTOS, 20)).toEqual({
      desde: TEXTOS.desde,
      mensual: "$\u00a049.900",
      anual: `$\u00a0479.040 ${TEXTOS.porAno}`,
      ahorro: "pagando el año, 20\u00a0% menos",
      pagoInicial: "Y el diseño, $\u00a0300.000, en hasta 3 cuotas.",
      montoDelPagoInicial: "$\u00a0300.000",
    });
  });

  it("con cuotas 1, pagoInicialDeContado: nunca «en hasta 1 cuotas»", () => {
    const textos = textosDePrecioDelPlan({ ...A_MEDIDA, cuotasDelPagoInicial: 1 }, TEXTOS, 20);

    expect(textos.pagoInicial).toBe("Y el diseño, $\u00a0300.000, de contado.");
    expect(textos.pagoInicial).not.toContain("cuotas");
  });

  it("con descuentoAnual 0 no hay línea de ahorro, y el anual sigue", () => {
    const textos = textosDePrecioDelPlan(GENERICO, TEXTOS, 0);

    expect(textos.ahorro).toBeNull();
    expect(textos.anual).toBe(`$\u00a0287.040 ${TEXTOS.porAno}`);
  });

  it("un plan sin anual en la lista no tiene anual ni ahorro", () => {
    const textos = textosDePrecioDelPlan({ ...GENERICO, anual: 0 }, TEXTOS, 20);

    expect(textos.anual).toBeNull();
    expect(textos.ahorro).toBeNull();
  });
});

describe("montoDelExtra", () => {
  it("el monto con enPesos, con «Desde» si desde es verdadero", () => {
    expect(montoDelExtra(LISTA.extras[0]!, TEXTOS)).toBe("$\u00a025.000");
    expect(montoDelExtra(LISTA.extras[1]!, TEXTOS)).toBe(`${TEXTOS.desde} $\u00a080.000`);
  });
});

describe("la página de los planes", () => {
  it("se revalida cada 60 segundos, como el contenido (DP7)", async () => {
    expect((await pagina()).revalidate).toBe(60);
  });

  it("el título de axsPlanes es el h1 de la página, con su texto", async () => {
    const documento = await dibujar();

    expect([...documento.querySelectorAll("h1")].map((titulo) => titulo.textContent)).toEqual([PLANES.titulo]);
    expect(losPlanes(documento).textContent).toContain(PLANES.texto);
  });

  it("cada plan muestra nombre y descripción de la lista, lo que incluye del CMS, el mensual, el anual y su ahorro", async () => {
    const seccion = losPlanes(await dibujar());

    for (const plan of PLANES.planes) {
      const delaLista = LISTA.planes.find((uno) => uno.clave === plan.plan)!;
      const articulo = articuloDe(seccion, delaLista.nombre);
      const texto = articulo.textContent ?? "";

      expect(texto, plan.plan).toContain(delaLista.descripcion);
      expect([...articulo.querySelectorAll("li")].map((item) => item.textContent), plan.plan).toEqual(plan.incluye);
      expect(texto).toContain(enPesos(delaLista.mensual));
      expect(texto).toContain(TEXTOS.porMes);
      expect(texto).toContain(`${enPesos(delaLista.anual)} ${TEXTOS.porAno}`);
      expect(texto).toContain("pagando el año, 20\u00a0% menos");
    }
    expect(enPesos(29900)).toBe("$\u00a029.900");
  });

  it("el mensual va subrayado con el acento, no sobre una franja de color (D38)", async () => {
    const articulo = articuloDe(losPlanes(await dibujar()), GENERICO.nombre);
    const monto = [...articulo.querySelectorAll("span")].find((span) => span.textContent === enPesos(GENERICO.mensual));

    expect(monto?.getAttribute("class")).toContain("decoration-[var(--acento)]");
    expect(monto?.getAttribute("class")).toContain("underline");
  });

  it("con descuentoAnual 0 no hay línea de ahorro", async () => {
    const seccion = losPlanes(await dibujar({ precios: { estado: 200, cuerpo: { ...LISTA, descuentoAnual: 0 } } }));

    expect(seccion.textContent).not.toContain("menos");
    expect(seccion.textContent).not.toMatch(/0\s%/);
    expect(seccion.textContent).toContain(`${enPesos(GENERICO.anual)} ${TEXTOS.porAno}`);
  });

  it("el genérico dice sinPagoInicial; el a medida, «Desde» y conPagoInicial con 300000 y 3", async () => {
    const seccion = losPlanes(await dibujar());
    const generico = articuloDe(seccion, GENERICO.nombre).textContent ?? "";
    const aMedida = articuloDe(seccion, A_MEDIDA.nombre).textContent ?? "";

    expect(generico).toContain(TEXTOS.sinPagoInicial);
    expect(generico).not.toContain(TEXTOS.desde);
    expect(aMedida).toContain(`${TEXTOS.desde} ${enPesos(A_MEDIDA.mensual)} ${TEXTOS.porMes}`);
    expect(aMedida).toContain("Y el diseño, $\u00a0300.000, en hasta 3 cuotas.");
    expect(aMedida).not.toContain(TEXTOS.sinPagoInicial);
  });

  it("con cuotas 1, pagoInicialDeContado", async () => {
    const deContado = { ...LISTA, planes: LISTA.planes.map((plan) => (plan.clave === "aMedida" ? { ...plan, cuotasDelPagoInicial: 1 } : plan)) };
    const aMedida = articuloDe(losPlanes(await dibujar({ precios: { estado: 200, cuerpo: deContado } })), A_MEDIDA.nombre).textContent ?? "";

    expect(aMedida).toContain("Y el diseño, $\u00a0300.000, de contado.");
    expect(aMedida).not.toContain("1 cuotas");
  });

  it("los extras salen de la lista, con «Desde» si desde es verdadero, en una lista con filetes y no en tarjetas", async () => {
    const seccion = losPlanes(await dibujar());
    const titulo = [...seccion.querySelectorAll("h2")].find((uno) => uno.textContent === PLANES.extras.titulo);
    expect(titulo, "el título de los extras").toBeDefined();
    const bloque = titulo!.closest("div")!.parentElement!;
    const items = [...bloque.querySelectorAll("ul > li")];

    expect(bloque.textContent).toContain(PLANES.extras.texto);
    expect(items).toHaveLength(LISTA.extras.length);
    LISTA.extras.forEach((extra, indice) => {
      const texto = items[indice]!.textContent ?? "";
      expect(items[indice]!.querySelector("h3")?.textContent).toBe(extra.nombre);
      expect(texto).toContain(extra.descripcion);
      expect(texto).toContain(extra.desde ? `${TEXTOS.desde} ${enPesos(extra.monto)}` : enPesos(extra.monto));
      if (!extra.desde) expect(texto).not.toContain(TEXTOS.desde);
      expect(items[indice]!.getAttribute("class")).toContain("border-b");
      expect(items[indice]!.getAttribute("class")).not.toContain("rounded");
    });
  });

  it("cada extra lleva la nota de los textos de precio debajo de su monto, como en la maqueta; sin la nota, solo el monto (D3 del cierre)", async () => {
    const montos = (documento: Document) => {
      const titulo = [...losPlanes(documento).querySelectorAll("h2")].find((uno) => uno.textContent === PLANES.extras.titulo)!;
      return [...titulo.closest("div")!.parentElement!.querySelectorAll("ul > li")].map((item) => item.querySelector("p:last-of-type")!);
    };

    const conNota = montos(await dibujar());
    expect(conNota).toHaveLength(LISTA.extras.length);
    for (const monto of conNota) {
      expect(monto.querySelector("small")?.textContent).toBe(TEXTOS.notaDeLosExtras);
      expect(monto.querySelector("small")?.className.split(/\s+/)).toEqual(expect.arrayContaining(["block", "text-[var(--texto-tenue)]"]));
    }

    const sinNota = montos(await dibujar({ contenido: comoAntesDeLosTextosDeLaMaqueta(PUBLICADO) }));
    LISTA.extras.forEach((extra, indice) => {
      expect(sinNota[indice]!.querySelector("small")).toBeNull();
      expect(sinNota[indice]!.textContent).toBe(montoDelExtra(extra, TEXTOS));
    });
  });

  it("la lista de extras va sobre la grilla de 12, de la columna 1 a la 8, como las preguntas: no con un ancho fijo de 980 px (D121)", async () => {
    const seccion = losPlanes(await dibujar());
    // La de los extras: cada fila con su nombre en un h3 (las listas de cada plan no lo llevan).
    const lista = [...seccion.querySelectorAll("ul")].find((una) => una.querySelector("li > h3") !== null)!;
    const columna = lista.parentElement!;
    const clases = (elemento: Element | null) => (elemento?.getAttribute("class") ?? "").split(/\s+/);

    expect(clases(columna)).toEqual(expect.arrayContaining(COLUMNA_ANCHA.split(" ")));
    expect(clases(columna.parentElement)).toEqual(expect.arrayContaining(COLUMNAS_DE_LA_GRILLA.split(" ")));
    expect(clases(lista)).toContain("border-t");
    expect(seccion.innerHTML).not.toContain("max-w-[980px]");
  });

  it("con proximaLista dice cambioDePrecios con «1 de abril de 2027»", async () => {
    const conProxima = { ...LISTA, proximaLista: { vigenteDesde: "2027-04-01" } };
    const seccion = losPlanes(await dibujar({ precios: { estado: 200, cuerpo: conProxima } }));

    expect(seccion.textContent).toContain("Los precios nuevos rigen desde el 1 de abril de 2027.");
    expect(seccion.textContent).not.toContain("31 de marzo");
  });

  it("sin proximaLista no lo dice", async () => {
    const seccion = losPlanes(await dibujar());

    expect(seccion.textContent).not.toContain("Los precios nuevos rigen");
    expect(seccion.textContent).not.toContain("{fecha}");
  });

  it("sin precios: ningún número en la sección, textos.sinPrecios, los botones al alta siguen", async () => {
    for (const precios of [{ estado: 500, cuerpo: {} }, { estado: 200, cuerpo: { moneda: "ARS" } }]) {
      const seccion = losPlanes(await dibujar({ precios }));
      olvidarLosPrecios();

      expect(seccion.textContent, JSON.stringify(precios)).toContain(TEXTOS.sinPrecios);
      expect(seccion.textContent).not.toMatch(/\d/);
      expect(seccion.textContent).not.toMatch(/\{[a-z]+\}/i);
      // Lo que incluye cada plan es del CMS y sigue.
      for (const plan of PLANES.planes) for (const incluye of plan.incluye) expect(seccion.textContent).toContain(incluye);
      expect(enlacesA(seccion, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico))).toHaveLength(1);
      expect(enlacesA(seccion, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida))).toHaveLength(1);
    }
  });

  it("un plan que axsPlanes lista y la lista no trae se dibuja con sinPrecios (D47)", async () => {
    const soloElGenerico = { ...LISTA, planes: LISTA.planes.filter((plan) => plan.clave === "generico") };
    const seccion = losPlanes(await dibujar({ precios: { estado: 200, cuerpo: soloElGenerico } }));

    expect(seccion.textContent).toContain(enPesos(GENERICO.mensual));
    expect(seccion.textContent).not.toContain(enPesos(A_MEDIDA.mensual));
    expect(seccion.textContent).not.toContain(enPesos(A_MEDIDA.pagoInicial));
    expect(seccion.textContent).toContain(TEXTOS.sinPrecios);
    expect(enlacesA(seccion, direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida))).toHaveLength(1);
  });

  it("las preguntas frecuentes van después de los planes, aunque el documento las ponga antes", async () => {
    const antes = { ...PUBLICADO, secciones: [...PUBLICADO.secciones].sort((una, otra) => (una.tipo === "faq" ? -1 : otra.tipo === "faq" ? 1 : 0)) };
    const documento = await dibujar({ contenido: antes });
    const dibujadas = [...documento.querySelectorAll("section[id]")].map((elemento) => elemento.id);

    expect(dibujadas).toEqual([anclaDe("axsPlanes"), anclaDe("faq")]);
    expect(documento.getElementById(anclaDe("faq"))?.textContent).toContain(FAQ.items[0]!.pregunta);
  });

  it("sin las preguntas frecuentes, solo los planes", async () => {
    const documento = await dibujar({ contenido: { ...PUBLICADO, secciones: sinSecciones("faq")(PUBLICADO.secciones) } });

    expect([...documento.querySelectorAll("section[id]")].map((elemento) => elemento.id)).toEqual([anclaDe("axsPlanes")]);
  });

  it("la página cierra con el cierre de axsPlanes, después de las preguntas: su título, su texto, el botón al alta del genérico y el enlace al contacto (D3 del cierre)", async () => {
    const documento = await dibujar();
    const cierre = documento.querySelector<HTMLElement>("[data-cierre-de-la-pagina]");
    const CIERRE = PLANES.cierre!;

    expect(cierre).not.toBeNull();
    expect(documento.getElementById(anclaDe("faq"))!.compareDocumentPosition(cierre!) & 4).toBe(4);
    expect(cierre!.querySelector("h2")?.textContent).toBe(CIERRE.titulo);
    expect(cierre!.getAttribute("aria-labelledby")).toBe(cierre!.querySelector("h2")?.id);
    expect(cierre!.textContent).toContain(CIERRE.texto);
    expect(enlacesA(cierre!, "/alta?plan=generico").map((enlace) => enlace.textContent)).toEqual([CIERRE.textoDelBoton]);
    expect(enlacesA(cierre!, RUTAS.contacto).map((enlace) => enlace.textContent)).toEqual([CIERRE.textoDelSecundario]);
    // La misma composición que el cierre del inicio: sobre la superficie, con su aire.
    expect(cierre!.getAttribute("data-fondo")).toBe("superficie");
    expect(cierre!.className).toContain("bg-[var(--superficie)]");
    // Lo último que se puede tocar en la página es el enlace al contacto.
    expect([...documento.body.querySelectorAll("a")].at(-1)?.getAttribute("href")).toBe(RUTAS.contacto);
  });

  it("el cierre sin la sección de contacto no lleva el enlace, que daría 404; con el alta cerrada, el botón dice el texto de la portada", async () => {
    cmsDeMentira({
      contenido: { estado: 200, cuerpo: { ...PUBLICADO, secciones: sinSecciones("contacto")(PUBLICADO.secciones) } },
      precios: { estado: 200, cuerpo: LISTA },
      opciones: { estado: 200, cuerpo: { ...OPCIONES_DEL_ALTA, altaSolaAbierta: false } },
    });
    const cierre = documentoDe((await (await pagina()).default())!).querySelector<HTMLElement>("[data-cierre-de-la-pagina]")!;

    expect(enlacesA(cierre, RUTAS.contacto)).toEqual([]);
    expect(enlacesA(cierre, "/alta?plan=generico").map((enlace) => enlace.textContent)).toEqual([seccionDe(PUBLICADO, "axsPortada").textoDelBotonSinAlta]);
  });

  it("una vidriera cargada antes del cierre termina como antes: con las preguntas, sin un cierre vacío", async () => {
    const documento = await dibujar({ contenido: comoAntesDeLosTextosDeLaMaqueta(PUBLICADO) });

    expect(documento.querySelector("[data-cierre-de-la-pagina]")).toBeNull();
    expect(enlacesA(documento.body, RUTAS.contacto)).toEqual([]);
    expect(documento.body.lastElementChild?.id).toBe(anclaDe("faq"));
  });

  it("el botón del genérico lleva a /alta?plan=generico y el del a medida a /alta?plan=aMedida", async () => {
    const seccion = losPlanes(await dibujar());

    expect(direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.generico)).toBe("/alta?plan=generico");
    expect(direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida)).toBe("/alta?plan=aMedida");
    expect(enlacesA(articuloDe(seccion, GENERICO.nombre), "/alta?plan=generico").map((enlace) => enlace.textContent)).toEqual([PLANES.planes[0]!.textoDelBoton]);
    expect(enlacesA(articuloDe(seccion, A_MEDIDA.nombre), "/alta?plan=aMedida").map((enlace) => enlace.textContent)).toEqual([PLANES.planes[1]!.textoDelBoton]);
  });

  it("los dos planes van en la misma caja, con la misma altura; el genérico se destaca por su precio y su botón lleno (D99)", async () => {
    const seccion = losPlanes(await dibujar());
    const generico = articuloDe(seccion, GENERICO.nombre);
    const aMedida = articuloDe(seccion, A_MEDIDA.nombre);

    expect(generico.className).toBe(aMedida.className);
    expect(generico.className.split(/\s+/)).toEqual(expect.arrayContaining(["bg-[var(--superficie)]", "h-full", "flex", "flex-col"]));
    // Los botones al pie de cada caja: con la misma altura, quedan en la misma línea.
    for (const articulo of [generico, aMedida]) expect(articulo.lastElementChild?.className.split(/\s+/)).toContain("mt-auto");
    expect(enlacesA(generico, "/alta?plan=generico")[0]?.getAttribute("style")).toContain("background:var(--acento-texto)");
    expect(enlacesA(aMedida, "/alta?plan=aMedida")[0]?.getAttribute("style")).toContain("border:1px solid var(--boton-secundario-borde)");
  });

  it("con el alta sola cerrada, el botón del genérico dice el texto de la portada (D37)", async () => {
    cmsDeMentira({
      contenido: { estado: 200, cuerpo: PUBLICADO },
      precios: { estado: 200, cuerpo: LISTA },
      opciones: { estado: 200, cuerpo: { ...OPCIONES_DEL_ALTA, altaSolaAbierta: false } },
    });
    const seccion = losPlanes(documentoDe((await (await pagina()).default())!));
    const portada = seccionDe(PUBLICADO, "axsPortada");

    expect(enlacesA(seccion, "/alta?plan=generico").map((enlace) => enlace.textContent)).toEqual([portada.textoDelBotonSinAlta]);
  });
});

describe("el Service de los planes", () => {
  const SERVICIO = { nombre: PLANES.titulo, descripcion: PLANES.texto, proveedor: "Axs" };

  it("el Service trae un Offer por plan con priceCurrency ARS y una UnitPriceSpecification con unitCode MON", () => {
    const datos = datosEstructuradosDePlanes(LISTA, SERVICIO);

    expect(datos).toMatchObject({ "@context": "https://schema.org", "@type": "Service", name: PLANES.titulo, provider: { "@type": "Organization", name: "Axs" } });
    expect(datos.offers).toEqual(
      LISTA.planes.map((plan) => ({
        "@type": "Offer",
        name: plan.nombre,
        description: plan.descripcion,
        price: plan.mensual,
        priceCurrency: "ARS",
        priceSpecification: { "@type": "UnitPriceSpecification", price: plan.mensual, priceCurrency: "ARS", unitCode: "MON" },
      })),
    );
  });

  it("sin precios, sin ofertas", () => {
    expect(datosEstructuradosDePlanes(null, SERVICIO)).not.toHaveProperty("offers");
  });

  it("la página lleva el Service en un script ld+json, escapado, y sin precios no lleva ofertas", async () => {
    const contenido = { ...PUBLICADO, secciones: PUBLICADO.secciones.map((una) => (una.tipo === "axsPlanes" ? { ...una, texto: "Planes </script><script>alert(1)</script>" } : una)) };
    const scripts = [...(await dibujar({ contenido })).querySelectorAll('script[type="application/ld+json"]')];

    expect(scripts).toHaveLength(1);
    expect(scripts[0]!.innerHTML).not.toContain("</script");
    expect(JSON.parse(scripts[0]!.textContent ?? "")).toMatchObject({ "@type": "Service", description: "Planes </script><script>alert(1)</script>", offers: [{}, {}] });

    olvidarLosPrecios();
    const sinPrecios = (await dibujar({ precios: { estado: 500, cuerpo: {} } })).querySelector('script[type="application/ld+json"]');
    expect(JSON.parse(sinPrecios?.textContent ?? "")).not.toHaveProperty("offers");
  });
});

describe("generateMetadata de /planes", () => {
  const IMAGEN = fotoDelCms("planes-compartir.png", 1200, 630);
  const CON_IMAGEN = {
    ...PUBLICADO,
    secciones: PUBLICADO.secciones.map((una) => (una.tipo === "axsPlanes" ? { ...una, seo: { ...una.seo, imagen: IMAGEN } } : una)),
  };

  async function metadatos(contenido: unknown = CON_IMAGEN): Promise<Metadata> {
    cmsDeMentira({ contenido: { estado: 200, cuerpo: contenido } });
    return (await pagina()).generateMetadata();
  }

  it("da el título, la descripción, la imagen para compartir y la canónica del seo de axsPlanes, con URL_DEL_SITIO_DE_AXS", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    const datos = await metadatos();

    expect(datos.title).toEqual({ absolute: PLANES.seo.titulo });
    expect(datos.description).toBe(PLANES.seo.descripcion);
    expect(datos.alternates).toEqual({ canonical: RUTAS.planes });
    expect(datos.openGraph).toMatchObject({ url: "https://axs.com.ar/planes", title: PLANES.seo.titulo, images: [{ url: IMAGEN.url, width: 1200, height: 630 }] });
    expect(datos.robots).toEqual({ index: false, follow: false });
  });

  it("sin URL_DEL_SITIO_DE_AXS, sin canónica ni imagen", async () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    const datos = await metadatos();

    expect(datos.title).toEqual({ absolute: PLANES.seo.titulo });
    expect(datos.description).toBe(PLANES.seo.descripcion);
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

  it("sin servicio, la página no dibuja nada: el layout pone la página neutra", async () => {
    cmsDeMentira({ contenido: { estado: 200, cuerpo: { estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." } } });

    await expect((await pagina()).default()).resolves.toBeNull();
  });
});
