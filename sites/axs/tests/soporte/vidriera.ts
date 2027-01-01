import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ContenidoDeSitioSchema,
  PLANTILLA_AXS,
  aplicarPlantilla,
  type ContenidoDeSitio,
  type Medio,
  type OpcionesDelAlta,
  type PreciosPublicos,
  type Seccion,
  type TipoDeSeccion,
} from "@axs/cms-client";
import { archivosDe } from "@axs/secciones/guardias";
import { Window } from "happy-dom";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { vi } from "vitest";

/**
 * Lo que comparten los tests de la vidriera: el contenido de partida del sitio de Axs (la plantilla del molde, como la entrega el CMS),
 * los precios, las opciones del alta y un CMS de mentira que responde las tres lecturas.
 */

/** La carpeta del sitio. Se arma con `node:path`: el `URL` de happy-dom resuelve mal una dirección relativa a un `file://`. */
export const RAIZ_DEL_SITIO = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

/**
 * El contenido publicado de partida: las secciones visibles de `PLANTILLA_AXS`, en su orden, con lo que pone el armado (los lugares de
 * cada rubro y el video del lujo, que la plantilla no escribe, D85). Pasa por el contrato, como lo que lee `obtenerSitio`.
 */
export function contenidoDeLaVidriera(cambios: { paleta?: "axsDia" | "axsNoche"; secciones?: (secciones: Seccion[]) => Seccion[] } = {}): ContenidoDeSitio {
  const aplicada = aplicarPlantilla(PLANTILLA_AXS, { nombre: "Axs", marca: "Axs" });
  const secciones = aplicada.secciones
    .filter((seccion) => seccion.visible)
    .map(({ visible: _visible, ...seccion }) => {
      if (seccion.tipo === "axsRubros") return { ...seccion, rubros: seccion.rubros.map((rubro) => ({ ...rubro, lugares: rubro.rubro === "perfumes" ? 6 : 5 })) };
      if (seccion.tipo === "axsLujo") return { ...seccion, video: { url: "" } };
      return seccion;
    })
    .map((seccion) => ({ id: `id-${seccion.tipo}`, ...seccion }));
  const contenido = ContenidoDeSitioSchema.parse({
    slug: "sitio-de-axs",
    ajustes: { ...aplicada.ajustes, nombre: "Axs", molde: "axs", urlDelSitio: null, bandera: null, ...(cambios.paleta === undefined ? {} : { paleta: cambios.paleta }) },
    secciones,
  });
  return cambios.secciones === undefined ? contenido : { ...contenido, secciones: cambios.secciones(contenido.secciones) };
}

/** El origen público del CMS de los tests (`NEXT_PUBLIC_URL_DEL_CMS`): de ahí salen las fotos de `conFotos`. */
export const ORIGEN_DEL_CMS = "https://cms.axs.example";

/** Una foto del CMS con su nombre de archivo y su tamaño, como la entrega `aMedioDto` en lo publicado. */
export function fotoDelCms(nombre: string, ancho: number, alto: number, origen: string = ORIGEN_DEL_CMS): Medio {
  return { url: `${origen}/api/medios/file/${nombre}`, textoAlternativo: `Captura ${nombre}`, ancho, alto };
}

/**
 * El contenido con una foto en cada lugar que la plantilla deja vacío, como lo publicado (que trae siempre un medio): los nombres son
 * los de `CAPTURAS_DEL_SITIO_DE_AXS` y los tamaños, los de las capturas de la maqueta aprobada.
 */
export function conFotos(contenido: ContenidoDeSitio, origen: string = ORIGEN_DEL_CMS): ContenidoDeSitio {
  const foto = (nombre: string, ancho: number, alto: number) => fotoDelCms(nombre, ancho, alto, origen);
  const secciones = contenido.secciones.map((seccion): Seccion => {
    switch (seccion.tipo) {
      case "axsPortada":
        return { ...seccion, imagen: foto("portada-abanico.png", 1646, 1248), imagenCelular: foto("portada-celular.png", 616, 1206) };
      case "axsRubros":
        return {
          ...seccion,
          rubros: seccion.rubros.map((rubro) => {
            const muestras = rubro.muestras.map((muestra) => ({
              ...muestra,
              imagen: foto(`${rubro.rubro}-${muestra.paleta}-1440.jpg`, 1440, 900),
              imagenCelular: foto(`${rubro.rubro}-${muestra.paleta}-390.jpg`, 390, 844),
            }));
            return { ...rubro, muestras, ejemplos: rubro.ejemplos.map((ejemplo) => ({ ...ejemplo, imagen: muestras.at(-1)?.imagen ?? null })) };
          }),
        };
      case "axsPanel": {
        const tamanos: Array<[number, number]> = [
          [1140, 724],
          [530, 390],
          [625, 500],
          [625, 500],
        ];
        return { ...seccion, capturas: seccion.capturas.map((captura, indice) => ({ ...captura, imagen: foto(`panel-${indice + 1}.jpg`, ...tamanos[indice]!) })) };
      }
      case "axsAMedida": {
        const ejemplos: Array<[string, number, number]> = [
          ["decants-catalogo.jpg", 1440, 900],
          ["sabrina-390.jpg", 390, 844],
        ];
        return {
          ...seccion,
          imagen: foto("sabrina-1440.jpg", 1440, 900),
          ejemplos: seccion.ejemplos.map((ejemplo, indice) => ({ ...ejemplo, imagen: foto(...(ejemplos[indice] ?? ejemplos[0]!)) })),
        };
      }
      default:
        return seccion;
    }
  });
  return { ...contenido, secciones };
}

/**
 * El contenido con tres rubros, en este orden: marca personal, comercios y perfumerías, con perfumerías como un caso de comercios
 * (molde de comercios, 5.7). Se arma acá con los rubros del contenido de partida, sin depender de la plantilla ni de ningún CMS: el rubro
 * de comercios es una copia del de perfumerías con su propio nombre, su frase y su enlace.
 */
export function conPerfumeriasComoCasoDeComercios(contenido: ContenidoDeSitio): ContenidoDeSitio {
  return {
    ...contenido,
    secciones: contenido.secciones.map((seccion): Seccion => {
      if (seccion.tipo !== "axsRubros") return seccion;
      const [marcaPersonal, perfumes] = [seccion.rubros.find(({ rubro }) => rubro === "marcaPersonal")!, seccion.rubros.find(({ rubro }) => rubro === "perfumes")!];
      const comercios = {
        ...perfumes,
        rubro: "comercios" as const,
        esUnCasoDe: null,
        nombre: "Comercios",
        frase: "Para quien vende ropa, calzado o lo que sea: el catálogo, los precios y el pedido por WhatsApp.",
        lugares: 6,
        textoDelBoton: "Armá tu comercio",
        textoDelEnlace: "Ver comercios",
        seo: { ...perfumes.seo, titulo: "Sitios para comercios", descripcion: "Un sitio con catálogo para tu comercio." },
      };
      return { ...seccion, rubros: [marcaPersonal, comercios, { ...perfumes, esUnCasoDe: "comercios" as const }] };
    }),
  };
}

/**
 * El contenido publicado antes del molde de comercios: sin el rubro de comercios y sin «Es un caso de» en ningún rubro (un contenido de
 * antes del campo lo lee nulo). Es lo que el sitio recibe de un CMS que todavía no cargó la plantilla nueva.
 */
export function comoElContenidoDeAntes(contenido: ContenidoDeSitio): ContenidoDeSitio {
  return {
    ...contenido,
    secciones: contenido.secciones.map((seccion): Seccion => {
      if (seccion.tipo !== "axsRubros") return seccion;
      return { ...seccion, rubros: seccion.rubros.filter(({ rubro }) => rubro !== "comercios").map((rubro) => ({ ...rubro, esUnCasoDe: null })) };
    }),
  };
}

/**
 * El contenido publicado antes de los textos de la maqueta que no tenían campo (D3 del cierre): sin la garantía, su enlace, la nota de los
 * extras ni los cierres de `/planes` y `/a-medida` (un contenido de antes de los campos los lee nulos). Es lo que el sitio recibe de una
 * vidriera cargada antes de la migración.
 */
export function comoAntesDeLosTextosDeLaMaqueta(contenido: ContenidoDeSitio): ContenidoDeSitio {
  return {
    ...contenido,
    secciones: contenido.secciones.map((seccion): Seccion => {
      if (seccion.tipo === "axsPlanes") {
        return { ...seccion, textos: { ...seccion.textos, garantia: null, textoDelEnlaceDeLaGarantia: null, notaDeLosExtras: null }, cierre: null };
      }
      return seccion.tipo === "axsAMedida" ? { ...seccion, cierre: null } : seccion;
    }),
  };
}

/** El contenido sin las secciones de esos tipos (una sección oculta no llega en lo publicado). */
export function sinSecciones(...tipos: TipoDeSeccion[]): (secciones: Seccion[]) => Seccion[] {
  return (secciones) => secciones.filter((seccion) => !tipos.includes(seccion.tipo));
}

export const PRECIOS: PreciosPublicos = {
  moneda: "ARS",
  vigenteDesde: "2026-12-01",
  proximaLista: null,
  descuentoAnual: 20,
  planes: [
    { clave: "generico", nombre: "Plan genérico", descripcion: "Tu sitio sobre el molde de tu rubro.", pagoInicial: 0, cuotasDelPagoInicial: 1, mensual: 29900, anual: 287040 },
    { clave: "aMedida", nombre: "Plan a medida", descripcion: "Axs diseña tu sitio.", pagoInicial: 300000, cuotasDelPagoInicial: 3, mensual: 49900, anual: 479040 },
  ],
  extras: [{ clave: "productoDeLujo", nombre: "Producto nuevo en una sección de lujo", descripcion: "Un producto más.", monto: 40000, desde: true }],
};

export const OPCIONES_DEL_ALTA: OpcionesDelAlta = {
  altaSolaAbierta: true,
  rubros: [
    { clave: "marcaPersonal", etiqueta: "Marca personal" },
    { clave: "perfumes", etiqueta: "Perfumería" },
  ],
  colores: [],
  transferenciaDisponible: true,
  condiciones: { version: "v1", texto: "Condiciones." },
};

/** Las opciones del alta con los tres rubros abiertos. */
export const OPCIONES_CON_COMERCIOS: OpcionesDelAlta = {
  ...OPCIONES_DEL_ALTA,
  rubros: [...OPCIONES_DEL_ALTA.rubros, { clave: "comercios", etiqueta: "Comercio" }],
};

type Respuesta = { estado: number; cuerpo: unknown } | "falla";

/**
 * Un CMS de mentira en `fetch`: cada lectura responde lo que se le diga, y lo que no se dijo responde 404. `"falla"` es la red caída.
 * Devuelve las direcciones pedidas, para mirar qué se leyó.
 */
export function cmsDeMentira(respuestas: { contenido?: Respuesta; precios?: Respuesta; opciones?: Respuesta }): string[] {
  const pedidas: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (direccion: string | URL) => {
      const texto = String(direccion);
      pedidas.push(texto);
      const respuesta = texto.endsWith("/api/sitios/sitio-de-axs/contenido")
        ? respuestas.contenido
        : texto.endsWith("/api/cobros/precios")
          ? respuestas.precios
          : texto.endsWith("/api/altas/opciones")
            ? respuestas.opciones
            : undefined;
      if (respuesta === "falla") throw new TypeError("fetch failed");
      if (respuesta === undefined) return new Response("{}", { status: 404 });
      return new Response(JSON.stringify(respuesta.cuerpo), { status: respuesta.estado, headers: { "Content-Type": "application/json" } });
    }),
  );
  return pedidas;
}

/**
 * Los archivos que suma el proyecto 7 (D56, punto 12): las páginas y los componentes de la vidriera y los `lib/` que suma. No el marco
 * del 6 (su pie escribe `/alta/condiciones`) ni `lib/alta/`. Cada tarea que suma un `lib/` lo agrega acá.
 */
export const LIB_DE_LA_VIDRIERA = [
  "sitio",
  "contenido",
  "precios",
  "rubros",
  "legales",
  "marcas",
  "registro",
  "metadatos",
  "paginas",
  "textosDePrecio",
  "arrepentimiento",
  // La vista previa del panel (tarea 13).
  "vistaPrevia",
  "vistaEnVivo",
  "textosDeLaVistaPrevia",
  "cookiesDeLaVistaPrevia",
] as const;

export function archivosDeLaVidriera(): string[] {
  return [
    ...archivosDe(join(RAIZ_DEL_SITIO, "app", "(vidriera)"), [".ts", ".tsx", ".css"]),
    // El mapa del sitio y `robots.txt` (tarea 12) van en la raíz de `app/`, fuera del grupo.
    join(RAIZ_DEL_SITIO, "app", "sitemap.ts"),
    join(RAIZ_DEL_SITIO, "app", "robots.ts"),
    // La página del botón de arrepentimiento (tarea 12b) va en el grupo del marco, que el resto es del 6.
    join(RAIZ_DEL_SITIO, "app", "(marco)", "legales", "arrepentimiento", "page.tsx"),
    ...archivosDe(join(RAIZ_DEL_SITIO, "components", "vidriera"), [".ts", ".tsx"]),
    // La vista previa del panel (tarea 13): su grupo y las dos vistas, que dibujan las secciones de la vidriera.
    ...archivosDe(join(RAIZ_DEL_SITIO, "app", "(vista-previa)"), [".ts", ".tsx"]),
    join(RAIZ_DEL_SITIO, "components", "VistaDelBorrador.tsx"),
    join(RAIZ_DEL_SITIO, "components", "VistaEnVivoDeLaVidriera.tsx"),
    ...LIB_DE_LA_VIDRIERA.map((nombre) => join(RAIZ_DEL_SITIO, "lib", `${nombre}.ts`)),
  ];
}

/** El HTML de un árbol, leído como lo lee un navegador (happy-dom, solo para consultar; los tests corren en node). */
export function documentoDe(arbol: ReactElement): Document {
  const { DOMParser } = new Window();
  return new DOMParser().parseFromString(renderToStaticMarkup(arbol), "text/html") as unknown as Document;
}

/** Los enlaces de un elemento hacia una dirección. */
export function enlacesA(raiz: ParentNode, direccion: string): HTMLAnchorElement[] {
  return [...raiz.querySelectorAll<HTMLAnchorElement>("a")].filter((enlace) => enlace.getAttribute("href") === direccion);
}
