import { MOLDES, TIPOS_DE_CATALOGO, VARIANTES, type Ajustes, type Seccion, type SeccionDe, type TipoDeSeccion } from "@axs/cms-client";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Icono, PALETAS, Reveal, REGISTRO_DE_CATALOGO, TOKENS_QUE_PONE_EL_SITIO, variablesDePaleta, type ComponenteDeSeccion } from "../src";

const AJUSTES: Ajustes = contenidoDeSabrina.ajustes;
const RAIZ_DEL_PAQUETE = fileURLToPath(new URL("..", import.meta.url));

type TipoDeCatalogo = (typeof TIPOS_DE_CATALOGO)[number];

function seccionDe<T extends TipoDeSeccion>(tipo: T): SeccionDe<T> {
  const encontrada = contenidoDeSabrina.secciones.find((candidata: Seccion): candidata is SeccionDe<T> => candidata.tipo === tipo);
  if (!encontrada) throw new Error(`El contenido de referencia no tiene ${tipo}`);
  return structuredClone(encontrada);
}

/** La sección del contenido de referencia dibujada con la variante pedida (por omisión, la que trae). */
function dibujar(tipo: TipoDeCatalogo, variante?: string): string {
  const seccion = { ...seccionDe(tipo), ...(variante === undefined ? {} : { variante }) } as Seccion;
  const Componente = (REGISTRO_DE_CATALOGO[tipo] as Record<string, ComponenteDeSeccion<Seccion> | undefined>)[seccion.variante];
  if (!Componente) throw new Error(`${tipo}.${seccion.variante} no tiene componente`);
  return renderToStaticMarkup(<Componente seccion={seccion} ajustes={AJUSTES} />);
}

/** Las variables CSS que pide un HTML (`var(--x)` y `var(--x, respaldo)`). */
function variablesPedidas(html: string): string[] {
  return [...new Set([...html.matchAll(/var\((--[a-z0-9-]+)/g)].map((coincidencia) => coincidencia[1]!))];
}

function escapar(texto: string): string {
  return texto.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#x27;");
}

/**
 * Los tipos de catálogo que ya tienen componente en el registro. Un tipo de catálogo puede existir antes que su componente
 * (las claves y el contrato de las seis secciones del molde de marca personal nacen juntos en la tarea 1, D48); un molde
 * lo ofrece recién cuando está acá, y la tarea 14 vuelve a exigir que todos lo tengan.
 */
const TIPOS_CON_COMPONENTE = TIPOS_DE_CATALOGO.filter((tipo) => Object.hasOwn(REGISTRO_DE_CATALOGO, tipo));

/** Los textos que cada sección de catálogo dibuja apenas se abre la página (sin tocar nada). Uno por tipo con componente. */
const TEXTOS_A_LA_VISTA: { [T in TipoDeCatalogo]?: (seccion: SeccionDe<T>) => string[] } = {
  faq: (s) => [s.titulo, ...s.items.map((item) => item.pregunta)],
  testimonios: (s) => [s.titulo, ...s.testimonios.flatMap((t) => [t.cita, t.nombre, t.rol])],
  sobreMi: (s) => [s.copete, s.titulo, ...s.parrafos, ...(s.imagen === null ? [] : [s.imagen.textoAlternativo])],
  contacto: (s) => [
    s.titulo,
    s.descripcion,
    s.formulario.etiquetaNombre,
    s.formulario.etiquetaContacto,
    s.formulario.etiquetaMensaje,
    s.formulario.textoDelBoton,
  ],
  marcas: (s) => [s.copete, ...s.marcas],
  comoTrabajo: (s) => [s.titulo, ...s.pasos.flatMap((paso) => [paso.numero, paso.titulo, paso.descripcion])],
  proposito: (s) => [s.texto],
};

describe("el registro de catálogo", () => {
  it("cada tipo y variante de cada molde tiene componente", () => {
    const sinComponente: string[] = [];
    for (const molde of Object.values(MOLDES)) {
      for (const [tipo, variantes] of Object.entries(molde.tipos)) {
        // Las exclusivas de un sitio (`sabrinaHero`, ...) las registra el sitio: acá, solo las de catálogo.
        if (!(TIPOS_DE_CATALOGO as readonly string[]).includes(tipo)) continue;
        for (const variante of variantes) {
          const componente = (REGISTRO_DE_CATALOGO as Record<string, Record<string, unknown> | undefined>)[tipo]?.[variante];
          if (typeof componente !== "function") sinComponente.push(`${molde.clave}: ${tipo}.${variante}`);
        }
      }
    }

    expect(sinComponente).toEqual([]);
  });

  it("no dibuja nada que el catálogo no tenga: ni un tipo ni una variante de más", () => {
    const deMas: string[] = [];
    for (const [tipo, variantes] of Object.entries(REGISTRO_DE_CATALOGO)) {
      if (!(TIPOS_DE_CATALOGO as readonly string[]).includes(tipo)) deMas.push(tipo);
      for (const variante of Object.keys(variantes ?? {})) {
        if (!(VARIANTES as Record<string, readonly string[]>)[tipo]?.includes(variante)) deMas.push(`${tipo}.${variante}`);
      }
    }

    expect(deMas).toEqual([]);
  });
});

describe("cada sección de catálogo se arma con el contenido de referencia", () => {
  it("cada tipo con componente dice qué textos muestra", () => {
    expect(TIPOS_CON_COMPONENTE.length).toBeGreaterThan(0);
    expect(Object.keys(TEXTOS_A_LA_VISTA).sort()).toEqual([...TIPOS_CON_COMPONENTE].sort());
  });

  for (const tipo of TIPOS_CON_COMPONENTE) {
    for (const variante of VARIANTES[tipo]) {
      it(`${tipo}.${variante} dibuja su ancla y muestra sus textos`, () => {
        const html = dibujar(tipo, variante);
        const textos = (TEXTOS_A_LA_VISTA[tipo] as (seccion: Seccion) => string[])(seccionDe(tipo));

        expect(html).toContain(`id="${tipo}"`);
        expect(textos.length).toBeGreaterThan(0);
        for (const texto of textos) expect(html).toContain(escapar(texto));
      });
    }
  }
});

describe("las preguntas", () => {
  const faq = seccionDe("faq");

  it("la variante abierta muestra todas las respuestas", () => {
    const html = dibujar("faq", "abierta");

    expect(faq.items.length).toBeGreaterThan(1);
    for (const item of faq.items) {
      expect(html).toContain(escapar(item.pregunta));
      expect(html).toContain(escapar(item.respuesta));
    }
    // Sin nada que abrir: ni botones ni estado plegado.
    expect(html).not.toContain("<button");
    expect(html).not.toContain("aria-expanded");
  });

  it("la plegada (la de hoy) arranca con las respuestas cerradas: las dos variantes se ven distintas", () => {
    const html = dibujar("faq", "acordeon");

    for (const item of faq.items) expect(html).not.toContain(escapar(item.respuesta));
  });
});

describe("cada sección de cada molde se arma con cada paleta de su molde", () => {
  // Toda paleta de un molde se ve bien en todas sus secciones (diseño, sección 7): cada variable que pide una sección
  // la define esa paleta o la pone el sitio. Las exclusivas de un sitio las prueba su sitio (Sabrina: `registro.test.ts`).
  for (const molde of Object.values(MOLDES)) {
    for (const clavePaleta of molde.paletas) {
      it(`${molde.clave} con la paleta ${clavePaleta}`, () => {
        const paleta = PALETAS[clavePaleta];
        expect(paleta, `${clavePaleta} no tiene valores`).toBeDefined();
        const definidas = new Set<string>([...Object.keys(variablesDePaleta(paleta!)), ...TOKENS_QUE_PONE_EL_SITIO]);

        const sinValor: string[] = [];
        for (const [tipo, variantes] of Object.entries(molde.tipos)) {
          if (!(TIPOS_DE_CATALOGO as readonly string[]).includes(tipo)) continue;
          for (const variante of variantes) {
            const html = dibujar(tipo as TipoDeCatalogo, variante);
            expect(html, `${tipo}.${variante}`).toContain(`id="${tipo}"`);
            for (const variable of variablesPedidas(html)) if (!definidas.has(variable)) sinValor.push(`${tipo}.${variante}: ${variable}`);
          }
        }

        expect(sinValor).toEqual([]);
      });
    }
  }
});

describe("Sobre mí", () => {
  const AUSENTE = { url: "", textoAlternativo: "" };
  const FotoAlCostado = REGISTRO_DE_CATALOGO.sobreMi!.fotoAlCostado!;

  it("con foto lleva la regla que baja la figura en mobile (el paquete no importa CSS)", () => {
    const html = renderToStaticMarkup(<FotoAlCostado seccion={seccionDe("sobreMi")} ajustes={AJUSTES} />);

    expect(html).toContain("@media (max-width: 860px)");
    expect(html).toContain("sobremi-figura");
  });

  it("en un documento completo, React sube la regla al head (y no la deja dentro del cuerpo)", () => {
    const html = renderToStaticMarkup(
      <html>
        <head />
        <body>
          <FotoAlCostado seccion={seccionDe("sobreMi")} ajustes={AJUSTES} />
        </body>
      </html>,
    );

    const cabeza = html.slice(html.indexOf("<head>"), html.indexOf("</head>"));
    const cuerpo = html.slice(html.indexOf("<body>"));
    expect(cabeza).toContain('data-href="axs-sobre-mi-figura"');
    expect(cabeza).toContain("@media (max-width: 860px)");
    expect(cuerpo).not.toContain("@media");
  });

  it("sin foto no dibuja la figura ni su regla", () => {
    const html = renderToStaticMarkup(<FotoAlCostado seccion={{ ...seccionDe("sobreMi"), imagen: AUSENTE }} ajustes={AJUSTES} />);

    expect(html).not.toContain("<img");
    expect(html).not.toContain("sobremi-figura");
  });

  it("sobre mí sin foto se dibuja sin la figura y sin lanzar", () => {
    // La vista previa arma `imagen: null` cuando falta la foto (DP11). Hasta la tarea 11, que dibuja la silueta, la
    // sección se ve sin la figura: lanzar dejaría muerta la vista al costado (D92 del proyecto 3).
    const seccion = { ...seccionDe("sobreMi"), imagen: null };
    let html = "";
    expect(() => {
      html = renderToStaticMarkup(<FotoAlCostado seccion={seccion} ajustes={AJUSTES} />);
    }).not.toThrow();

    expect(html).toContain('id="sobreMi"');
    expect(html).toContain(escapar(seccion.titulo));
    expect(html).not.toContain("<img");
    expect(html).not.toContain("sobremi-figura");
  });
});

describe("lo básico", () => {
  it("Icono con el peso regular escribe la clase `ph` de Phosphor, que es la única que define ese peso", () => {
    const html = renderToStaticMarkup(<Icono nombre="flower-lotus" peso="regular" />);

    expect(html).toContain('class="ph ph-flower-lotus"');
    expect(html).not.toContain("ph-regular");
  });

  it("Icono dibuja la clase de Phosphor del nombre y el peso pedidos", () => {
    expect(renderToStaticMarkup(<Icono nombre="flower-lotus" peso="fill" />)).toContain('class="ph-fill ph-flower-lotus"');
  });

  it("Reveal dibuja a sus hijos", () => {
    expect(renderToStaticMarkup(<Reveal>Un hijo</Reveal>)).toContain("Un hijo");
  });
});

describe("las fuentes", () => {
  function archivosDelCatalogo(carpeta: string): string[] {
    return readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
      const ruta = join(carpeta, entrada.name);
      if (entrada.isDirectory()) return archivosDelCatalogo(ruta);
      return /\.tsx?$/.test(entrada.name) ? [ruta] : [];
    });
  }

  // Una fuente nombrada, las variables de fuente de un sitio y las clases que las usan: la sección de catálogo
  // pide `var(--fuente-titulos)` o `var(--fuente-texto)` y el sitio decide cuál es.
  const FUENTE_NOMBRADA =
    /font-?family|--fuente-(?:serif|sans)\b|\b(?:Cormorant|Mulish|Georgia|Arial|Helvetica|Inter|Fraunces|Roboto|Times)\b|className="(?:serif|sans)"/i;
  const FUENTE_PERMITIDA = /^(?:inherit|var\(--fuente-(?:titulos|texto)\)(?:, ?(?:serif|sans-serif|system-ui))?)$/;

  it("ninguna sección de catálogo nombra una fuente: solo pide las variables del sitio", () => {
    const nombradas: string[] = [];
    for (const archivo of [...archivosDelCatalogo(join(RAIZ_DEL_PAQUETE, "src/catalogo")), ...archivosDelCatalogo(join(RAIZ_DEL_PAQUETE, "src/basicos"))]) {
      readFileSync(archivo, "utf8")
        .split("\n")
        .forEach((linea, i) => {
          // `fontFamily: "var(--fuente-titulos)"` está permitido; todo lo demás que nombre una fuente, no.
          const pedida = linea.match(/fontFamily:\s*"([^"]*)"/);
          if (pedida) {
            if (!FUENTE_PERMITIDA.test(pedida[1]!)) nombradas.push(`${relative(RAIZ_DEL_PAQUETE, archivo)}:${i + 1} ${pedida[1]}`);
          } else if (FUENTE_NOMBRADA.test(linea)) {
            nombradas.push(`${relative(RAIZ_DEL_PAQUETE, archivo)}:${i + 1} ${linea.trim()}`);
          }
        });
    }

    expect(nombradas).toEqual([]);
  });

  it("el detector deja pasar las variables del sitio y ve una fuente nombrada", () => {
    expect(FUENTE_PERMITIDA.test("var(--fuente-titulos)")).toBe(true);
    expect(FUENTE_PERMITIDA.test("var(--fuente-texto)")).toBe(true);
    expect(FUENTE_PERMITIDA.test("inherit")).toBe(true);
    expect(FUENTE_PERMITIDA.test("Georgia, serif")).toBe(false);
    expect(FUENTE_PERMITIDA.test("var(--fuente-serif)")).toBe(false);
    expect(FUENTE_NOMBRADA.test('<h2 className="serif">')).toBe(true);
  });
});
