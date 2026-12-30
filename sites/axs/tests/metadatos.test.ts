import { PALETA_AXS_DIA, PALETA_AXS_NOCHE } from "@axs/secciones/paletas";
import type { Medio } from "@axs/cms-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LecturaDeLaVidriera } from "@/lib/contenido";
import { datosEstructuradosDelInicio, datosEstructuradosDelInicioParaElScript, metadatosDe, metadatosDelLayout, paletaDe, viewportDe } from "@/lib/metadatos";
import { direccionDelSitio, sePuedeIndexar } from "@/lib/sitio";
import { resolveTitle } from "next/dist/lib/metadata/resolvers/resolve-title";
import { contenidoDeLaVidriera } from "./soporte/vidriera";

/**
 * Lo que cada página de la vidriera dice a los buscadores y a las redes (sección 16 del diseño). La dirección sale de
 * `URL_DEL_SITIO_DE_AXS` y nada más (D44); indexar pide además `INDEXAR_SITIO_DE_AXS=1`, que está solo en producción (D50); con el
 * sitio `noDisponible`, `noindex` siempre (D51). La imagen para compartir sale solo si es una dirección `https://` absoluta con su ancho
 * y su alto (D42).
 */

const ENCONTRADO: LecturaDeLaVidriera = { estado: "encontrado", contenido: contenidoDeLaVidriera() };
const NO_DISPONIBLE: LecturaDeLaVidriera = { estado: "noDisponible", mensaje: "Este sitio no está disponible por ahora." };

const IMAGEN: Medio = { url: "https://cms.axs.example/api/medios/file/compartir.png", textoAlternativo: "Sitios de muestra en el celular", ancho: 1200, alto: 630 };
const PAGINA = { titulo: "Planes y precios · Axs", descripcion: "Dos planes, sin permanencia.", imagen: IMAGEN, ruta: "/planes" };

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  // La dirección pública del CMS: la única de la que sale una imagen para compartir.
  vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", "https://cms.axs.example");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("la dirección del sitio", () => {
  it("sale de URL_DEL_SITIO_DE_AXS, https y sin camino", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    expect(direccionDelSitio()?.href).toBe("https://axs.com.ar/");
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar/");
    expect(direccionDelSitio()?.href).toBe("https://axs.com.ar/");
  });

  it("sin la variable, o con otra forma, no hay dirección, con un aviso en el registro", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    expect(direccionDelSitio()).toBeNull();
    expect(console.warn).not.toHaveBeenCalled();

    for (const otra of ["http://axs.com.ar", "https://axs.com.ar/vidriera", "https://axs.com.ar/?a=1", "https://axs.com.ar/#x", "axs.com.ar", "https://yo:clave@axs.com.ar"]) {
      vi.stubEnv("URL_DEL_SITIO_DE_AXS", otra);
      expect(direccionDelSitio(), otra).toBeNull();
    }
    expect(console.warn).toHaveBeenCalledTimes(6);
  });

  it("sePuedeIndexar es falso sin INDEXAR_SITIO_DE_AXS aunque URL_DEL_SITIO_DE_AXS exista, y verdadero con las dos", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "");
    expect(sePuedeIndexar()).toBe(false);
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "true");
    expect(sePuedeIndexar()).toBe(false);
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    expect(sePuedeIndexar()).toBe(true);
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    expect(sePuedeIndexar()).toBe(false);
  });
});

describe("metadatosDe", () => {
  it("título y descripción de la página, tal como los escribe el CMS", () => {
    const metadatos = metadatosDe(ENCONTRADO, PAGINA);

    expect(metadatos.title).toEqual({ absolute: PAGINA.titulo });
    expect(metadatos.description).toBe(PAGINA.descripcion);
    expect(metadatos.openGraph).toMatchObject({ locale: "es_AR", siteName: "Axs", title: PAGINA.titulo, description: PAGINA.descripcion });
  });

  it("el título resuelto de una página que no es el inicio lleva la marca una sola vez", () => {
    // Como lo arma Next: la plantilla que deja el layout se aplica al título de la página (resolve-title.js de Next 16).
    const delLayout = resolveTitle(metadatosDelLayout(ENCONTRADO).title, null);
    const delaPagina = resolveTitle(metadatosDe(ENCONTRADO, PAGINA).title, delLayout.template);

    expect(delaPagina.absolute).toBe("Planes y precios · Axs");
    expect(delaPagina.absolute).not.toContain("· Axs · Axs");
  });

  it("metadatosDe sin URL_DEL_SITIO_DE_AXS no pone canónica", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "");
    const metadatos = metadatosDe(ENCONTRADO, PAGINA);

    expect(metadatos.alternates).toBeUndefined();
    expect(metadatos.metadataBase).toBeUndefined();
    expect(metadatos.openGraph).not.toHaveProperty("url");
    // Sin la dirección no hay con qué compartir: ninguna imagen.
    expect(metadatos.openGraph).not.toHaveProperty("images");
  });

  it("con la dirección, la canónica es la ruta de la página sobre ella", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    const metadatos = metadatosDe(ENCONTRADO, PAGINA);

    expect(String(metadatos.metadataBase)).toBe("https://axs.com.ar/");
    expect(metadatos.alternates).toEqual({ canonical: "/planes" });
    expect(metadatos.openGraph).toMatchObject({ url: "https://axs.com.ar/planes" });
  });

  it("metadatosDe pone noindex en el primer caso e index en el segundo", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "");
    expect(metadatosDe(ENCONTRADO, PAGINA).robots).toEqual({ index: false, follow: false });

    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    expect(metadatosDe(ENCONTRADO, PAGINA).robots).toEqual({ index: true, follow: true });
  });

  it("metadatosDe con el sitio noDisponible pone noindex aunque se pueda indexar", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    const metadatos = metadatosDe(NO_DISPONIBLE, PAGINA);

    expect(metadatos.robots).toEqual({ index: false, follow: false });
    // Nada de la página ni del negocio mientras dure la pausa: el título es el mensaje del CMS.
    expect(metadatos.title).toBe(NO_DISPONIBLE.estado === "noDisponible" ? NO_DISPONIBLE.mensaje : "");
    expect(metadatos.description).toBeUndefined();
    expect(metadatos.openGraph).toBeUndefined();
    expect(metadatos.alternates).toBeUndefined();
  });

  it("og:image es https:// absoluta del CMS con ancho y alto", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    const metadatos = metadatosDe(ENCONTRADO, PAGINA);
    const esperada = [{ url: IMAGEN.url, alt: IMAGEN.textoAlternativo, width: 1200, height: 630 }];

    expect(metadatos.openGraph).toMatchObject({ images: esperada });
    expect(metadatos.twitter).toMatchObject({ card: "summary_large_image", images: esperada });
  });

  it("una imagen con dirección relativa no sale en og:image", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    const malas: Medio[] = [
      { ...IMAGEN, url: "/api/medios/file/compartir.png" },
      { ...IMAGEN, url: "http://cms.axs.example/api/medios/file/compartir.png" },
      { ...IMAGEN, url: "" },
      { url: IMAGEN.url, textoAlternativo: IMAGEN.textoAlternativo, alto: 630 },
      { url: IMAGEN.url, textoAlternativo: IMAGEN.textoAlternativo, ancho: 1200 },
      // Una dirección https absoluta de otro origen tampoco: la imagen es la del CMS (D42).
      { ...IMAGEN, url: "https://otro.example/api/medios/file/compartir.png" },
      { ...IMAGEN, url: "https://cms.axs.example.otro.example/api/medios/file/compartir.png" },
    ];
    const sinImagenDelSitio = contenidoDeLaVidriera();

    for (const imagen of malas) {
      const metadatos = metadatosDe({ estado: "encontrado", contenido: sinImagenDelSitio }, { ...PAGINA, imagen });
      expect(metadatos.openGraph, imagen.url).not.toHaveProperty("images");
      expect(metadatos.twitter, imagen.url).not.toHaveProperty("images");
    }
  });

  it("sin la dirección pública del CMS no hay imagen para compartir", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("NEXT_PUBLIC_URL_DEL_CMS", "");

    expect(metadatosDe(ENCONTRADO, PAGINA).openGraph).not.toHaveProperty("images");
  });

  it("sin imagen de la página usa la de los ajustes, si vale", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    const contenido = contenidoDeLaVidriera();
    const conImagen = { ...contenido, ajustes: { ...contenido.ajustes, seo: { ...contenido.ajustes.seo, imagen: IMAGEN } } };

    expect(metadatosDe({ estado: "encontrado", contenido: conImagen }, { ...PAGINA, imagen: null }).openGraph).toMatchObject({ images: [{ url: IMAGEN.url }] });
    expect(
      metadatosDe({ estado: "encontrado", contenido: conImagen }, { ...PAGINA, imagen: { ...IMAGEN, url: "/relativa.png" } }).openGraph,
    ).toMatchObject({ images: [{ url: IMAGEN.url }] });
  });

  it("el layout no pone canónica: cada página pone la suya", () => {
    vi.stubEnv("URL_DEL_SITIO_DE_AXS", "https://axs.com.ar");
    vi.stubEnv("INDEXAR_SITIO_DE_AXS", "1");
    const metadatos = metadatosDelLayout(ENCONTRADO);

    expect(metadatos.alternates).toBeUndefined();
    expect(metadatos.openGraph).not.toHaveProperty("url");
    expect(String(metadatos.metadataBase)).toBe("https://axs.com.ar/");
    expect(metadatos.title).toEqual({ absolute: ENCONTRADO.estado === "encontrado" ? ENCONTRADO.contenido.ajustes.seo.titulo : "" });
    expect(metadatosDelLayout(NO_DISPONIBLE).robots).toEqual({ index: false, follow: false });
  });
});

describe("la paleta y el color de la barra", () => {
  it("las dos paletas del molde axs", () => {
    expect(paletaDe({ paleta: "axsDia" })).toBe(PALETA_AXS_DIA);
    expect(paletaDe({ paleta: "axsNoche" })).toBe(PALETA_AXS_NOCHE);
    expect(viewportDe({ paleta: "axsNoche" }).themeColor).toBe(PALETA_AXS_NOCHE.fondo);
  });

  it("una paleta de otro molde no se dibuja", () => {
    expect(() => paletaDe({ paleta: "lapacho" })).toThrow();
  });
});

describe("los datos estructurados del inicio", () => {
  const AJUSTES = contenidoDeLaVidriera().ajustes;

  it("una Organization con el nombre, la descripción del pie, el área y las redes del pie (sección 16)", () => {
    const ajustes = { ...AJUSTES, pie: { ...AJUSTES.pie, enlaces: [{ texto: "Instagram", icono: "instagram-logo" as const, url: "https://instagram.com/axs.formosa" }] } };

    expect(datosEstructuradosDelInicio(ajustes)).toEqual({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Axs",
      description: AJUSTES.pie.descripcion,
      areaServed: AJUSTES.datosDeContacto.localidad,
      sameAs: ["https://instagram.com/axs.formosa"],
    });
  });

  it("la Organization escapa un </script> del pie", () => {
    const ajustes = { ...AJUSTES, pie: { ...AJUSTES.pie, descripcion: "Sitios </script><script>alert(1)</script> & más" } };
    const escrito = datosEstructuradosDelInicioParaElScript(ajustes);

    expect(escrito).not.toMatch(/<|>|&/);
    expect(JSON.parse(escrito)).toEqual(datosEstructuradosDelInicio(ajustes));
  });
});
