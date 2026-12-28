import { VARIANTES, type Ajustes, type Seccion, type SeccionDe } from "@axs/cms-client";
import { contenidoDeDecants, contenidoDeSabrina, seccionesDeMuestra, seccionesMaximas, seccionesMinimas, seccionesSinFotos } from "@axs/cms-client/fixtures";
import { Window } from "happy-dom";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO, atributosDeAccion, type ComponenteDeSeccion } from "../src";
import { archivosDe } from "./soporte/guardias";
import { variantesDelRegistroComun } from "./soporte/variantesDelRediseno";

/**
 * Los enlaces y las cifras del molde de marca personal (diseño, secciones 8.3 y 8.4). Lo que comparten las dos secciones con
 * el resto del catálogo (el ancla, los textos a la vista, las variables de cada paleta) lo cubre `catalogo.test.tsx`; acá,
 * lo que es de estas dos: cómo abre cada enlace, de qué color va cada texto y cómo se acomodan las cifras.
 */

const AJUSTES: Ajustes = contenidoDeSabrina.ajustes;
const RAIZ_DEL_PAQUETE = fileURLToPath(new URL("..", import.meta.url));

type Enlaces = SeccionDe<"enlaces">;
type Cifras = SeccionDe<"cifras">;

const CONTENIDOS = { muestra: seccionesDeMuestra, minimo: seccionesMinimas, maximo: seccionesMaximas, sinFotos: seccionesSinFotos } as const;

function dibujar(seccion: Seccion, estilo: "suave" | "sin-animacion" = "suave"): string {
  const Componente = (REGISTRO_DE_CATALOGO[seccion.tipo as "enlaces" | "cifras"] as Record<string, ComponenteDeSeccion<Seccion> | undefined> | undefined)?.[seccion.variante];
  if (!Componente) throw new Error(`${seccion.tipo}.${seccion.variante} no tiene componente`);
  return renderToStaticMarkup(
    <ProveedorDeMovimiento estilo={estilo}>
      <Componente seccion={seccion} ajustes={AJUSTES} />
    </ProveedorDeMovimiento>,
  );
}

function documentoDe(html: string): Document {
  const ventana = new Window();
  ventana.document.body.innerHTML = html;
  return ventana.document as unknown as Document;
}

function escapar(texto: string): string {
  return texto.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#x27;");
}

const conVariante = <S extends Seccion>(seccion: S, variante: string): S => ({ ...seccion, variante }) as S;

/** El contenido de cada estado de cada sección, con cada variante: todo lo que un cliente puede ver. */
function todasLasCombinaciones(): Array<{ nombre: string; seccion: Enlaces | Cifras }> {
  return (["enlaces", "cifras"] as const).flatMap((tipo) =>
    variantesDelRegistroComun(tipo).flatMap((variante) =>
      Object.entries(CONTENIDOS).map(([contenido, secciones]) => ({ nombre: `${tipo}.${variante} (${contenido})`, seccion: conVariante(secciones[tipo], variante) })),
    ),
  );
}

/** El CSS de las hojas que dibuja un HTML (`<style>`), todas juntas. */
function hojasDe(html: string): string {
  return [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((hoja) => hoja[1]!).join("\n");
}

describe("los enlaces", () => {
  // Las dos formas de lista (las de filas con flecha). `conFoto` es otra sección (botones y una foto) y tiene su `describe` más abajo.
  for (const variante of variantesDelRegistroComun("enlaces").filter((candidata) => candidata !== "conFoto")) {
    describe(variante, () => {
      const seccion = conVariante(seccionesDeMuestra.enlaces, variante);

      it("el enlace destacado va sobre --acento-texto con --texto-sobre-acento, como el botón principal", () => {
        const enlaces = [...documentoDe(dibujar(conVariante(seccionesMaximas.enlaces, variante))).querySelectorAll("a")];
        const destacados = seccionesMaximas.enlaces.enlaces.flatMap((enlace, i) => (enlace.destacado ? [enlaces[i]!] : []));

        expect(destacados.length).toBe(1);
        for (const destacado of destacados) {
          const estilo = destacado.getAttribute("style")!;
          expect(estilo).toContain("background:var(--acento-texto)");
          expect(estilo).toContain("color:var(--texto-sobre-acento)");
          // El ícono y la flecha, del mismo color que el texto: sobre el relleno ninguno puede ir en el acento.
          for (const icono of destacado.querySelectorAll("i")) expect(icono.getAttribute("style")).toContain("color:var(--texto-sobre-acento)");
        }
        for (const comun of enlaces.filter((enlace) => !destacados.includes(enlace))) {
          expect(comun.getAttribute("style")).not.toContain("background");
          expect(comun.getAttribute("style")).toContain("color:var(--texto)");
        }
      });

      it("cada enlace abre según su acción: WhatsApp y las direcciones en otra pestaña, sin pasar quién los abre; una sección, en la misma", () => {
        const conSeccion = {
          ...seccion,
          enlaces: [...seccion.enlaces, { texto: "Ir a las preguntas", icono: "arrow-right", accion: { tipo: "seccion", destino: "faq" }, destacado: false }],
        } as Enlaces;
        const enlaces = [...documentoDe(dibujar(conSeccion)).querySelectorAll("a")];

        expect(enlaces.length).toBe(conSeccion.enlaces.length);
        conSeccion.enlaces.forEach((enlace, i) => {
          const esperado = atributosDeAccion(enlace.accion, AJUSTES);
          expect(enlaces[i]!.getAttribute("href"), enlace.texto).toBe(esperado.href);
          expect(enlaces[i]!.getAttribute("target"), enlace.texto).toBe(esperado.target ?? null);
          // Una pestaña nueva no le deja a la página de destino ni la ventana de origen ni la dirección de este sitio.
          expect(enlaces[i]!.getAttribute("rel"), enlace.texto).toBe(esperado.target === undefined ? null : "noopener noreferrer");
        });
        expect(enlaces.map((enlace) => enlace.getAttribute("target"))).toEqual([...seccion.enlaces.map(() => "_blank"), null]);
        expect(enlaces.at(-1)!.getAttribute("href")).toBe("#faq");
        for (const enlace of seccion.enlaces) if (enlace.accion.tipo === "enlace") expect(enlace.accion.url).toMatch(/^https:\/\//);
      });

      it("la flecha de cada enlace es arrow-up-right", () => {
        const enlaces = [...documentoDe(dibujar(seccion)).querySelectorAll("a")];

        expect(enlaces.length).toBe(seccion.enlaces.length);
        for (const enlace of enlaces) {
          const flechas = enlace.querySelectorAll("i.ph-arrow-up-right");
          expect(flechas.length).toBe(1);
          expect(flechas[0]!.getAttribute("aria-hidden")).toBe("true");
          // Va al final: el ícono de la persona, el texto y la flecha.
          expect(enlace.querySelectorAll("i")[0]!.getAttribute("class")).toContain(`ph-${seccion.enlaces[[...enlaces].indexOf(enlace)]!.icono}`);
        }
      });

      it("el nombre de cada enlace sale de su texto: los íconos no se leen", () => {
        for (const contenido of [seccionesDeMuestra, seccionesMaximas]) {
          const enlaces = [...documentoDe(dibujar(conVariante(contenido.enlaces, variante))).querySelectorAll("a")];

          contenido.enlaces.enlaces.forEach((enlace, i) => {
            expect(enlaces[i]!.textContent).toBe(enlace.texto);
            expect(enlaces[i]!.hasAttribute("aria-label")).toBe(false);
            for (const icono of enlaces[i]!.querySelectorAll("i")) expect(icono.getAttribute("aria-hidden")).toBe("true");
          });
        }
      });

      it("la flecha se corre 2 px en diagonal al pasar el puntero, solo con transform y solo si la página se mueve", () => {
        const suave = dibujar(seccion, "suave");
        const quieta = dibujar(seccion, "sin-animacion");

        expect(documentoDe(suave).querySelectorAll("[data-mueve]").length).toBe(seccion.enlaces.length);
        expect(documentoDe(quieta).querySelectorAll("[data-mueve]").length).toBe(0);
        const hoja = hojasDe(suave);
        expect(hoja).toMatch(/:hover[^{]*\[data-mueve\][^{]*\{\s*transform:\s*translate\(2px,\s*-2px\)/);
        expect(hoja).toMatch(/\[data-mueve\]\s*\{\s*transition:\s*transform 150ms cubic-bezier\(/);
        // La flecha es el único efecto: nada más cambia con el puntero.
        const alPasar = [...hoja.matchAll(/:hover[^{]*\{([^}]*)\}/g)].map((regla) => regla[1]!.trim());
        expect(alPasar.length).toBeGreaterThan(0);
        for (const declaraciones of alPasar) expect(declaraciones).toMatch(/^transform:[^;]+;?$/);
      });

      it("el título y la bajada nombran la sección; sin ellos no hay encabezado", () => {
        const con = documentoDe(dibujar(seccion));
        const titulo = con.querySelector("h2")!;
        expect(titulo.textContent).toBe(seccionesDeMuestra.enlaces.titulo);
        expect(con.querySelector("section")!.getAttribute("aria-labelledby")).toBe(titulo.getAttribute("id"));
        expect(con.body.textContent).toContain(seccionesDeMuestra.enlaces.bajada!);

        const sin = documentoDe(dibujar(conVariante(seccionesMinimas.enlaces, variante)));
        expect(seccionesMinimas.enlaces.titulo).toBeNull();
        expect(sin.querySelector("h2")).toBeNull();
        expect(sin.querySelector("p")).toBeNull();
        expect(sin.querySelectorAll("a").length).toBe(1);
      });

      it("los enlaces son una lista de verdad y un enlace solo queda como una fila centrada", () => {
        const documento = documentoDe(dibujar(conVariante(seccionesMinimas.enlaces, variante)));
        const lista = documento.querySelector("ul")!;

        expect(lista.querySelectorAll(":scope > li").length).toBe(1);
        // `list-style: none` le quita la lista a Safari y VoiceOver: el rol se la devuelve.
        expect(lista.getAttribute("role")).toBe("list");
        expect(lista.getAttribute("style")).toContain("max-width:560px");
        expect(lista.getAttribute("style")).toContain("margin:0 auto");
      });
    });
  }

  it("la lista es una columna centrada de hasta 560 px", () => {
    const lista = documentoDe(dibujar(conVariante(seccionesMaximas.enlaces, "lista"))).querySelector("ul")!;

    expect(lista.getAttribute("style")).toContain("max-width:560px");
    expect(lista.getAttribute("style")).toContain("margin:0 auto");
    expect(lista.querySelectorAll(":scope > li").length).toBe(seccionesMaximas.enlaces.enlaces.length);
  });

  it("las columnas son dos en escritorio y una en el celular; con un enlace, una sola", () => {
    const con = documentoDe(dibujar(conVariante(seccionesMaximas.enlaces, "columnas")));
    const una = documentoDe(dibujar(conVariante(seccionesMinimas.enlaces, "columnas")));

    expect(con.querySelector("ul")!.getAttribute("data-columnas")).toBe("2");
    expect(una.querySelector("ul")!.getAttribute("data-columnas")).toBe("1");
    const hoja = hojasDe(dibujar(conVariante(seccionesMaximas.enlaces, "columnas")));
    expect(hoja).toMatch(/@media \(min-width: 720px\)\s*\{[^@]*\[data-columnas="2"\][^{]*\{[^}]*column-count: 2/);
    // Sin la regla, el celular queda en una columna.
    expect(hoja.replace(/@media \(min-width: 720px\)\s*\{[^@]*\}\s*\}/, "")).not.toMatch(/column-count/);
  });

  it("cada fila lleva una línea fina de --borde-tenue y el destacado no, sin tarjetas", () => {
    const filas = [...documentoDe(dibujar(conVariante(seccionesMaximas.enlaces, "lista"))).querySelectorAll("li")];

    seccionesMaximas.enlaces.enlaces.forEach((enlace, i) => {
      const estilo = filas[i]!.getAttribute("style")!;
      if (enlace.destacado) expect(estilo).not.toContain("border-bottom");
      else expect(estilo).toContain("border-bottom:1px solid var(--borde-tenue)");
      expect(estilo).not.toMatch(/box-shadow|background/);
    });
  });
});

describe("los enlaces con foto", () => {
  const FOTO = { url: "https://archivos.ejemplo.test/mano-con-viales.webp", textoAlternativo: "Una mano abierta con cuatro frasquitos de vidrio en la palma" };
  const ACCION_DE_SECCION = { tipo: "seccion", destino: "faq" } as const;
  const base: Enlaces = {
    ...seccionesDeMuestra.enlaces,
    variante: "conFoto",
    titulo: "Escribinos.",
    bajada: "Estamos en Formosa.",
    imagen: FOTO,
    enlaces: [
      { texto: "WhatsApp", icono: "whatsapp-logo", accion: seccionesDeMuestra.enlaces.enlaces[0]!.accion, destacado: true },
      { texto: "Instagram", icono: "instagram-logo", accion: seccionesDeMuestra.enlaces.enlaces[1]!.accion, destacado: false },
      { texto: "Las preguntas", icono: "arrow-right", accion: ACCION_DE_SECCION, destacado: false },
    ],
  };
  const conFoto = (cambios: Partial<Enlaces> = {}): Enlaces => ({ ...base, ...cambios });
  const hoja = () => hojasDe(dibujar(base));

  function dibujarCon(seccion: Seccion, ajustes: Ajustes, estilo: "suave" | "sin-animacion" = "suave"): string {
    const Componente = REGISTRO_DE_CATALOGO.enlaces!["conFoto"] as ComponenteDeSeccion<Seccion>;
    return renderToStaticMarkup(
      <ProveedorDeMovimiento estilo={estilo}>
        <Componente seccion={seccion} ajustes={ajustes} />
      </ProveedorDeMovimiento>,
    );
  }

  it("dibuja el título, la bajada, los enlaces y la foto", () => {
    const documento = documentoDe(dibujar(base));
    const seccion = documento.querySelector("section")!;
    const titulo = seccion.querySelector("h2")!;

    expect(seccion.getAttribute("id")).toBe("enlaces");
    expect(titulo.textContent).toBe("Escribinos.");
    expect(seccion.getAttribute("aria-labelledby")).toBe(titulo.getAttribute("id"));
    expect(seccion.querySelector("p")!.textContent).toBe("Estamos en Formosa.");
    const foto = seccion.querySelector("figure img")!;
    expect(foto.getAttribute("src")).toBe(FOTO.url);
    expect(foto.getAttribute("alt")).toBe(FOTO.textoAlternativo);
    const enlaces = [...seccion.querySelectorAll("a")];
    expect(enlaces.map((enlace) => enlace.textContent)).toEqual(["WhatsApp", "Instagram", "Las preguntas"]);
    base.enlaces.forEach((enlace, i) => expect(enlaces[i]!.getAttribute("href")).toBe(atributosDeAccion(enlace.accion, AJUSTES).href));
  });

  it("el primer enlace es el lleno y los demás son de borde", () => {
    const enlaces = [...documentoDe(dibujar(base)).querySelectorAll("a")];

    expect(enlaces[0]!.getAttribute("style")).toContain("background:var(--acento-texto)");
    expect(enlaces[0]!.getAttribute("style")).toContain("color:var(--texto-sobre-acento)");
    for (const enlace of enlaces.slice(1)) {
      expect(enlace.getAttribute("style")).toContain("border:1px solid var(--boton-secundario-borde)");
      expect(enlace.getAttribute("style")).not.toContain("background:var(--acento-texto)");
    }
    // Grandes como los de la maqueta y sin la sombra del acento; los de borde se llenan al pasar el puntero, solo donde hay uno.
    for (const enlace of enlaces) expect(enlace.getAttribute("style")).toContain("min-height:56px");
    expect(hoja()).toMatch(/\.enlaces-foto-acciones\s*\{[^}]*--sombra-acento:\s*none/);
    expect(hoja()).toMatch(/@media \(hover: hover\)\s*\{\s*\.enlaces-foto-secundario:hover\s*\{[^}]*--boton-secundario-fondo:\s*var\(--acento-texto\)/);
    // Nada de `destacado` ni del orden de los otros: el primero que escribió el cliente es el lleno, aunque otro esté marcado.
    const otroDestacado = [...documentoDe(dibujar(conFoto({ enlaces: [base.enlaces[1]!, { ...base.enlaces[0]!, destacado: true }] }))).querySelectorAll("a")];
    expect(otroDestacado[0]!.getAttribute("style")).toContain("background:var(--acento-texto)");
    expect(otroDestacado[1]!.getAttribute("style")).not.toContain("background:var(--acento-texto)");
  });

  it("el enlace a WhatsApp dibuja su logo, sea el lleno o el de borde; el que lleva a una sección o a otra página, ningún ícono", () => {
    const whatsappDeBorde = base.enlaces[0]!;
    const seccion = conFoto({ enlaces: [base.enlaces[1]!, whatsappDeBorde, base.enlaces[2]!] });
    const enlaces = [...documentoDe(dibujar(seccion)).querySelectorAll("a")];
    const conLogo = (enlace: Element) => enlace.querySelectorAll("i.ph-whatsapp-logo").length;

    // El primero lleva a otra página: lleno y sin ícono. El segundo es WhatsApp, de borde, con su logo.
    expect(enlaces.map((enlace) => enlace.querySelectorAll("i").length)).toEqual([0, 1, 0]);
    expect(conLogo(enlaces[1]!)).toBe(1);
    expect(enlaces[1]!.querySelector("i")!.getAttribute("aria-hidden")).toBe("true");
    // Y WhatsApp como primero (lleno) también lo lleva.
    expect(conLogo([...documentoDe(dibujar(base)).querySelectorAll("a")][0]!)).toBe(1);
  });

  it("cada enlace abre según su acción: WhatsApp y las direcciones en otra pestaña sin pasar quién los abre, una sección en la misma", () => {
    const enlaces = [...documentoDe(dibujar(base)).querySelectorAll("a")];

    base.enlaces.forEach((enlace, i) => {
      const esperado = atributosDeAccion(enlace.accion, AJUSTES);
      expect(enlaces[i]!.getAttribute("href"), enlace.texto).toBe(esperado.href);
      expect(enlaces[i]!.getAttribute("target"), enlace.texto).toBe(esperado.target ?? null);
      expect(enlaces[i]!.getAttribute("rel"), enlace.texto).toBe(esperado.target === undefined ? null : "noopener");
    });
    expect(enlaces.at(-1)!.getAttribute("href")).toBe("#faq");
    expect(enlaces.at(-1)!.getAttribute("target")).toBeNull();
  });

  it("el nombre de cada enlace sale de su texto", () => {
    for (const enlace of documentoDe(dibujar(base)).querySelectorAll("a")) expect(enlace.hasAttribute("aria-label")).toBe(false);
  });

  it("la foto va en diferido, con su proporción reservada y el ancho de su columna", () => {
    const documento = documentoDe(dibujar(base));
    const foto = documento.querySelector("figure img")!;

    expect(foto.getAttribute("loading")).toBe("lazy");
    expect(foto.getAttribute("decoding")).toBe("async");
    expect(foto.hasAttribute("fetchpriority")).toBe(false);
    // La caja tiene su proporción antes de que llegue la foto: no mueve lo que viene abajo.
    expect(hoja()).toMatch(/\.enlaces-foto-figura\s*\{[^}]*aspect-ratio:\s*4\s*\/\s*5/);
    expect(hoja()).toMatch(/\.enlaces-foto-imagen\s*\{[^}]*object-fit:\s*cover/);
    // Dos columnas desde 900 px (la foto ocupa el 40 %); debajo, una sola, a lo ancho menos los márgenes.
    expect(foto.getAttribute("sizes")).toBe("(min-width: 900px) 40vw, 100vw");
    expect(hoja()).toMatch(/grid-template-columns:\s*minmax\(0,\s*1\.2fr\)\s*minmax\(0,\s*0\.8fr\)/);
    expect(hoja()).toMatch(/@media \(max-width: 899px\)\s*\{[^@]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  });

  it("la foto se acerca al entrar con la línea de tiempo de scroll, solo con movimiento y solo donde el navegador la tiene", () => {
    const conMovimiento = /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*@supports \(\(animation-timeline: view\(\)\) and \(animation-range: entry\)\)\s*\{([\s\S]*?)\n  \}\n\}/.exec(hoja())?.[1] ?? "";

    expect(conMovimiento).toMatch(/\.enlaces-foto-imagen\s*\{[^}]*animation:\s*enlaces-foto-acercar auto linear both/);
    expect(conMovimiento).toContain("animation-timeline: view()");
    expect(conMovimiento).toMatch(/animation-range:\s*entry 0% cover 45%/);
    // Sin la regla (un navegador sin líneas de tiempo, o menos movimiento pedido), la foto queda quieta y entera: la base no anima nada.
    const reglaBase = /^\.enlaces-foto-imagen\s*\{[^}]*\}/m.exec(hoja())?.[0] ?? "";
    expect(reglaBase).not.toBe("");
    expect(reglaBase).not.toMatch(/animation|scale:|transform:/);
    // La caja recorta con `clip`: con `hidden` sería el scroller de la foto y `view()` no vería nunca el scroll de la página.
    expect(hoja()).toMatch(/\.enlaces-foto-figura\s*\{[^}]*overflow:\s*clip/);
    expect(hoja()).not.toMatch(/\.enlaces-foto-figura\s*\{[^}]*overflow:\s*(hidden|auto|scroll)/);
    // Solo `scale` y `opacity` (nunca una propiedad de layout), con la curva de la maqueta.
    const fotogramas = /@keyframes enlaces-foto-acercar\s*\{([\s\S]*?)\n\}/.exec(hoja())?.[1] ?? "";
    expect(fotogramas).toMatch(/scale:\s*1\.12/);
    expect([...fotogramas.matchAll(/([a-z-]+):\s*[^;]+;/g)].map((propiedad) => propiedad[1]).filter((propiedad) => propiedad !== "scale" && propiedad !== "opacity")).toEqual([]);
  });

  it("con menos movimiento pedido la foto no se acerca: queda quieta y entera", () => {
    expect(hoja()).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{[^@]*\.enlaces-foto-imagen\s*\{[^}]*animation:\s*none/);
    // El estilo `sin-animacion` lo apaga la hoja del sitio, que es la que sabe qué proveedor de movimiento manda: acá no se repite.
    expect(hoja()).not.toContain("data-movimiento");
  });

  it("sin foto (solo la vista previa) dibuja la silueta en su lugar, con la misma caja", () => {
    const documento = documentoDe(dibujar(conFoto({ imagen: null })));

    expect(documento.querySelector("figure")).not.toBeNull();
    expect(documento.querySelector("figure img")).toBeNull();
    expect(documento.querySelector("figure [aria-hidden='true']")).not.toBeNull();
  });

  it("con un archivo que ya no está no queda figura ni hueco: el texto va solo, en una columna", () => {
    const documento = documentoDe(dibujar(conFoto({ imagen: { ...FOTO, url: "" } })));

    expect(documento.querySelector("figure")).toBeNull();
    expect(documento.querySelector("img")).toBeNull();
    expect(documento.querySelector("[data-sin-foto]")).not.toBeNull();
    expect(documento.querySelectorAll("a").length).toBe(3);
  });

  it("el título y la bajada son opcionales: sin ellos no hay encabezado ni nombre para la sección", () => {
    const documento = documentoDe(dibujar(conFoto({ titulo: null, bajada: null })));

    expect(documento.querySelector("h2")).toBeNull();
    expect(documento.querySelector("p")).toBeNull();
    expect(documento.querySelector("section")!.hasAttribute("aria-labelledby")).toBe(false);
    expect(documento.querySelector("figure img")).not.toBeNull();
    expect(documento.querySelectorAll("a").length).toBe(3);
  });

  it("un título o una bajada largos bajan de tamaño en vez de desbordar; los cortos van grandes", () => {
    const corto = documentoDe(dibujar(base)).querySelector("section")!;
    const largo = documentoDe(
      dibujar(conFoto({ titulo: "Dónde encontrarme y cómo escribirme sin vueltas", bajada: "Mis redes, el último video y la forma más rápida de escribirme cuando quieras." })),
    ).querySelector("section")!;

    expect(corto.hasAttribute("data-titulo-largo")).toBe(false);
    expect(corto.hasAttribute("data-bajada-larga")).toBe(false);
    expect(largo.hasAttribute("data-titulo-largo")).toBe(true);
    expect(largo.hasAttribute("data-bajada-larga")).toBe(true);
    expect(hoja()).toMatch(/\[data-titulo-largo\]\s+\.enlaces-foto-titulo\s*\{[^}]*font-size/);
    expect(hoja()).toMatch(/\[data-bajada-larga\]\s+\.enlaces-foto-bajada\s*\{[^}]*font-size/);
  });

  it("sin la leyenda de las ilustrativas: ni en decants (sus dos textos vacíos) ni en un sitio que los escribió", () => {
    const decants = contenidoDeDecants.ajustes;
    const conLosTextos: Ajustes = { ...AJUSTES, textosDeFotos: { ilustrativa: "Imagen ilustrativa", ilustrativaDetalle: "Todavía no tenemos la foto de esta botella." } };

    expect(decants.textosDeFotos).toEqual({ ilustrativa: "", ilustrativaDetalle: "" });
    for (const ajustes of [decants, conLosTextos]) {
      const html = dibujarCon(base, ajustes);
      // La foto de una sección no trae la marca de ilustrativa en el contrato (la regla de publicación decide dónde se acepta), así que
      // el componente no tiene qué leyenda escribir: con o sin el texto del sitio, no hay leyenda ni su detalle.
      expect(documentoDe(html).querySelector("[data-leyenda-ilustrativa]")).toBeNull();
      expect(html).not.toContain(conLosTextos.textosDeFotos.ilustrativa);
      expect(html).not.toContain(conLosTextos.textosDeFotos.ilustrativaDetalle);
    }
  });

  it("el contenido es el de la clienta: el sitio de decants dibuja «Escribinos.» con su foto y su único enlace lleno", () => {
    const seccion = contenidoDeDecants.secciones.find((candidata) => candidata.tipo === "enlaces")!;
    const documento = documentoDe(dibujarCon(seccion, contenidoDeDecants.ajustes));

    expect(seccion.variante).toBe("conFoto");
    expect(documento.querySelector("h2")!.textContent).toBe("Escribinos.");
    expect(documento.querySelector("figure img")!.getAttribute("src")).toBe((seccion as Enlaces).imagen!.url);
    const enlaces = [...documento.querySelectorAll("a")];
    expect(enlaces.length).toBe(1);
    expect(enlaces[0]!.getAttribute("style")).toContain("background:var(--acento-texto)");
    expect(enlaces[0]!.querySelectorAll("i.ph-whatsapp-logo").length).toBe(1);
  });

  it("mide 1232 px, como la cabecera y las demás secciones de la página de decants", () => {
    expect(hoja()).toMatch(/\.enlaces-foto-contenido\s*\{[^}]*max-width:\s*1232px/);
  });
});

describe("las cifras", () => {
  it("sin ninguna cifra (solo en la vista previa) ninguna variante dibuja la sección: la franja no escribe repeat(0,…)", () => {
    for (const variante of VARIANTES.cifras) {
      const html = dibujar({ ...seccionesDeMuestra.cifras, variante, cifras: [] } as Seccion);
      expect(documentoDe(html).querySelector("section"), variante).toBeNull();
      expect(html, variante).not.toContain("repeat(0");
    }
  });

  for (const variante of VARIANTES.cifras) {
    describe(variante, () => {
      const seccion = conVariante(seccionesDeMuestra.cifras, variante);

      it("las cifras no tienen contador animado: el HTML con suave ya muestra el valor final", () => {
        for (const contenido of [seccionesDeMuestra, seccionesMaximas, seccionesMinimas]) {
          const cifras = conVariante(contenido.cifras, variante);
          const html = dibujar(cifras, "suave");

          for (const cifra of cifras.cifras) expect(html).toContain(`>${escapar(cifra.valor)}<`);
        }
      });

      it("cada cifra es una etiqueta y su valor, con el ícono solo si lo trae", () => {
        const documento = documentoDe(dibujar(seccion));
        const pares = [...documento.querySelectorAll("dl > div")];

        expect(pares.length).toBe(seccion.cifras.length);
        seccion.cifras.forEach((cifra, i) => {
          expect(pares[i]!.querySelector("dt")!.textContent).toBe(cifra.etiqueta);
          expect(pares[i]!.querySelector("dd")!.textContent).toBe(cifra.valor);
          expect(pares[i]!.querySelectorAll("i.ph-" + cifra.icono).length).toBe(1);
          expect(pares[i]!.querySelector("i")!.getAttribute("aria-hidden")).toBe("true");
        });

        const sinIconos = documentoDe(dibujar(conVariante(seccionesMinimas.cifras, variante)));
        expect(seccionesMinimas.cifras.cifras.every((cifra) => cifra.icono === null)).toBe(true);
        expect(sinIconos.querySelectorAll("i").length).toBe(0);
      });

      it("el valor se ajusta al ancho de su celda: ni menos de 20 px, ni más de su tope, ni se sale de la celda", () => {
        // Lo que miden en Chromium, con la fuente de títulos del molde (Newsreader 500), 100 px de cada valor, en em.
        const MEDIDOS: Array<[string, number]> = [
          ["000000000000", 6.87],
          ["888888888888", 6.87],
          ["1.234.567,89", 5.83],
          ["1,2 millones", 5.15],
          ["12,8 mil", 3.53],
          ["4.300", 2.51],
        ];
        // El contenido de una celda en los anchos que dibuja la sección: de 143 px (cinco cifras a 1025 px) a lo que ocupa la grande.
        const ANCHOS_DE_CELDA = [143, 151, 166, 200, 300, 458];
        const TOPE = variante === "franja" ? 60 : 96;
        for (const [valor, enEm] of MEDIDOS) {
          const cifras = conVariante({ ...seccionesMaximas.cifras, cifras: seccionesMaximas.cifras.cifras.map((cifra) => ({ ...cifra, valor })) }, variante);
          const documento = documentoDe(dibujar(cifras));
          // En la destacada, los renglones de la lista tienen un tamaño fijo: se ajusta la cifra grande, que es la que se agranda.
          const valores = [...documento.querySelectorAll(variante === "franja" ? "dd" : "[data-grande] dd")];
          expect(valores.length).toBe(variante === "franja" ? cifras.cifras.length : 1);

          for (const dd of valores) {
            const estilo = dd.getAttribute("style")!;
            const tamano = /font-size:max\((\d+)px,min\((\d+)px,([\d.]+)cqw\)\)/.exec(estilo);
            expect(tamano, estilo).not.toBeNull();
            const [piso, tope, cqw] = [Number(tamano![1]), Number(tamano![2]), Number(tamano![3])];
            expect(piso).toBe(20);
            expect(tope).toBe(TOPE);
            for (const celda of ANCHOS_DE_CELDA) {
              const px = Math.max(piso, Math.min(tope, (cqw / 100) * celda));
              expect(px, `${valor} en ${celda} px`).toBeGreaterThanOrEqual(20);
              expect(px, `${valor} en ${celda} px`).toBeLessThanOrEqual(TOPE);
              expect(px * enEm, `«${valor}» en una celda de ${celda} px mide ${Math.round(px * enEm)} px`).toBeLessThanOrEqual(celda);
            }
            expect(dd.closest("[style*='container-type:inline-size']"), "una celda que mide su propio ancho").not.toBeNull();
          }
        }
      });

      it("el título y la nota son opcionales y la nota va al final", () => {
        const con = documentoDe(dibujar(seccion));
        expect(con.querySelector("h2")!.textContent).toBe(seccionesDeMuestra.cifras.titulo);
        expect(con.querySelector("section")!.getAttribute("aria-labelledby")).toBe(con.querySelector("h2")!.getAttribute("id"));
        const nota = [...con.querySelectorAll("p")].find((parrafo) => parrafo.textContent === seccionesDeMuestra.cifras.nota);
        expect(nota).toBeDefined();
        expect(nota!.compareDocumentPosition(con.querySelector("dl")!) & 2, "la nota viene después de las cifras").toBe(2);

        const sin = documentoDe(dibujar(conVariante(seccionesMinimas.cifras, variante)));
        expect(sin.querySelector("h2")).toBeNull();
        expect(sin.querySelector("p")).toBeNull();
      });
    });
  }

  it("con dos cifras la franja las centra y con cinco ocupa todo el ancho", () => {
    const dos = documentoDe(dibujar(conVariante(seccionesMinimas.cifras, "franja"))).querySelector("dl")!.getAttribute("style")!;
    const cinco = documentoDe(dibujar(conVariante(seccionesMaximas.cifras, "franja"))).querySelector("dl")!.getAttribute("style")!;

    expect(seccionesMinimas.cifras.cifras.length).toBe(2);
    expect(dos).toContain("margin:0 auto");
    expect(dos).toContain("grid-template-columns:repeat(2,minmax(0,1fr))");
    expect(Number(/max-width:(\d+)px/.exec(dos)![1])).toBeLessThanOrEqual(640);
    expect(cinco).toContain("grid-template-columns:repeat(5,minmax(0,1fr))");
    expect(Number(/max-width:(\d+)px/.exec(cinco)![1])).toBeGreaterThanOrEqual(1000);
  });

  it("la franja se separa con líneas verticales finas, sin tarjetas, y en el celular pasa a dos columnas", () => {
    const html = dibujar(conVariante(seccionesMaximas.cifras, "franja"));
    const hoja = hojasDe(html);

    expect(hoja).toMatch(/border-left: 1px solid var\(--borde\)/);
    expect(hoja).toMatch(/@media \(max-width: 640px\)\s*\{[\s\S]*repeat\(2, minmax\(0, 1fr\)\)/);
    for (const celda of documentoDe(html).querySelectorAll("dl > div")) expect(celda.getAttribute("style")).not.toMatch(/box-shadow|background|border-radius/);
  });

  it("con 4 o 5 cifras la franja pasa a dos columnas hasta 1024 px: en una fila, el valor de 12 caracteres no entra en su celda", () => {
    const hoja = hojasDe(dibujar(conVariante(seccionesMaximas.cifras, "franja")));
    const bloque = /@media \(max-width: 1024px\)\s*\{([\s\S]*?\n\})\n/.exec(hoja)?.[1] ?? "";

    expect(bloque).toContain('.axs-cifras-franja[data-cantidad="4"]');
    expect(bloque).toContain('.axs-cifras-franja[data-cantidad="5"]');
    expect(bloque).toContain("repeat(2, minmax(0, 1fr))");
    // Con 2 o 3 cifras, esa regla no corre: siguen en una fila hasta 640 px.
    expect(bloque).not.toMatch(/\.axs-cifras-franja\s*[,{]/);
    for (const cantidad of [2, 3, 4, 5]) {
      const cifras = conVariante({ ...seccionesMaximas.cifras, cifras: seccionesMaximas.cifras.cifras.slice(0, cantidad) }, "franja");
      expect(documentoDe(dibujar(cifras)).querySelector("dl")!.getAttribute("data-cantidad")).toBe(String(cantidad));
    }
  });

  it("la destacada muestra la primera cifra muy grande, en el acento del texto, y las demás en una lista a la derecha", () => {
    const documento = documentoDe(dibujar(conVariante(seccionesMaximas.cifras, "destacada")));
    const grande = documento.querySelector("[data-grande]")!;
    const lista = documento.querySelector("[data-lista]")!;
    const [primera, ...otras] = seccionesMaximas.cifras.cifras;

    expect(grande.querySelector("dd")!.textContent).toBe(primera!.valor);
    expect(grande.querySelector("dd")!.getAttribute("style")).toContain("color:var(--acento-texto)");
    expect(grande.querySelector("dd")!.getAttribute("style")).toMatch(/font-size:max\(20px,min\(96px,/);
    const filas = [...lista.querySelectorAll("dl > div")];
    expect(filas.map((fila) => fila.querySelector("dd")!.textContent)).toEqual(otras.map((cifra) => cifra.valor));
    // Las de la lista van en el color del texto: el acento es de la grande.
    for (const fila of filas) expect(fila.querySelector("dd")!.getAttribute("style")).toContain("color:var(--texto)");
  });

  it("con dos cifras la destacada muestra una grande y una en la lista", () => {
    const documento = documentoDe(dibujar(conVariante(seccionesMinimas.cifras, "destacada")));

    expect(documento.querySelectorAll("[data-grande] dd").length).toBe(1);
    expect(documento.querySelectorAll("dl[data-lista] > div").length).toBe(1);
  });
});

describe("el contraste de lo que dibujan estas secciones", () => {
  // Los cinco colores con que se escribe texto normal más el que va sobre el acento: los que la matriz de `paletas.test.ts` mide
  // sobre cada fondo a 4,5:1. Ningún texto de estas secciones usa `--acento` (sin el par de texto grande, que pide 24 px).
  const COLORES_DE_TEXTO = new Set(["--texto", "--texto-secundario", "--texto-tenue", "--acento-texto", "--texto-de-tarjeta", "--texto-sobre-acento"]);

  it("todo color de texto sale de la matriz de contraste de la tarea 10, con cada contenido y cada variante", () => {
    const usados = new Set<string>();
    for (const { nombre, seccion } of todasLasCombinaciones()) {
      const html = dibujar(seccion);
      for (const coincidencia of html.matchAll(/(?<![-\w])color:\s*var\((--[a-z-]+)\)/g)) usados.add(`${coincidencia[1]!}`);
      for (const coincidencia of html.matchAll(/(?<![-\w])color:\s*var\((--[a-z-]+)\)/g)) {
        expect(COLORES_DE_TEXTO.has(coincidencia[1]!), `${nombre}: ${coincidencia[0]}`).toBe(true);
      }
    }
    // El test mira algo: los dos acentos de texto y el texto sobre el relleno están en uso.
    expect([...usados]).toEqual(expect.arrayContaining(["--texto", "--texto-secundario", "--acento-texto", "--texto-sobre-acento"]));
  });

  it("ningún componente de estas secciones usa --acento como color de texto", () => {
    for (const archivo of archivosDe(join(RAIZ_DEL_PAQUETE, "src/catalogo"), [".tsx", ".ts"]).filter((ruta) => /\/(enlaces|cifras)\//.test(ruta))) {
      expect(readFileSync(archivo, "utf8"), archivo).not.toMatch(/(?<![-\w])color:\s*["'`]?var\(--acento\)/);
      expect(readFileSync(archivo, "utf8"), archivo).not.toMatch(/color="var\(--acento\)"/);
    }
  });
});

describe("el código de estas secciones", () => {
  const archivos = archivosDe(join(RAIZ_DEL_PAQUETE, "src/catalogo"), [".tsx", ".ts"]).filter((ruta) => /\/(enlaces|cifras)\//.test(ruta));

  it("hay archivos de enlaces y de cifras que mirar", () => {
    expect(archivos.filter((ruta) => ruta.includes("/enlaces/")).length).toBeGreaterThanOrEqual(3);
    expect(archivos.filter((ruta) => ruta.includes("/cifras/")).length).toBeGreaterThanOrEqual(3);
  });

  it("las cifras no animan números y no escuchan el scroll: ni contador, ni intervalos, ni efectos", () => {
    for (const archivo of archivos) {
      const codigo = readFileSync(archivo, "utf8");
      expect(codigo, archivo).not.toMatch(/useMotionValue|useSpring|useTransform|animate\(|requestAnimationFrame|setInterval|setTimeout|useEffect|addEventListener|onScroll/);
    }
  });

  it("solo anima transform y opacity: ninguna propiedad de layout en una transición", () => {
    for (const archivo of archivos) {
      for (const transicion of readFileSync(archivo, "utf8").matchAll(/transition:\s*([^;`"}]+)/g)) {
        expect(transicion[1], archivo).toMatch(/^\s*(transform|opacity)\b/);
      }
    }
  });

  it("la única pieza de cliente es la flecha del enlace, que le pregunta a useSeMueve", () => {
    const deCliente = archivos.filter((ruta) => /^\s*["']use client["']/.test(readFileSync(ruta, "utf8")));

    expect(deCliente.map((ruta) => ruta.split("/").at(-1))).toEqual(["FlechaDeEnlace.tsx"]);
    expect(readFileSync(deCliente[0]!, "utf8")).toContain("useSeMueve");
  });
});
