import { VARIANTES, type Ajustes, type Seccion, type SeccionDe } from "@axs/cms-client";
import { ETIQUETAS_DE_RED } from "@axs/cms-client/claves";
import { contenidoDeSabrina, seccionesDeMuestra, seccionesMaximas, seccionesMinimas, seccionesSinFotos } from "@axs/cms-client/fixtures";
import { Window } from "happy-dom";
import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO, atributosDeAccion, type ComponenteDeSeccion } from "../src";
import { archivosDe, coloresEscritosEn } from "./soporte/guardias";

/**
 * Las propuestas y los contenidos del molde de marca personal (diseño, secciones 8.5 y 8.6). Lo que comparten con el resto del
 * catálogo (el ancla, los textos a la vista, las variables de cada paleta) lo cubre `catalogo.test.tsx`; el precio, `precio.test.tsx`;
 * acá, lo que es de estas dos: cómo se acomodan las propuestas según haya destacada o no, qué va debajo de cada portada, y de qué
 * color va cada texto.
 */

const AJUSTES: Ajustes = contenidoDeSabrina.ajustes;
const RAIZ_DEL_PAQUETE = fileURLToPath(new URL("..", import.meta.url));

type Propuestas = SeccionDe<"propuestas">;
type Contenidos = SeccionDe<"contenidos">;

const CONTENIDOS = { muestra: seccionesDeMuestra, minimo: seccionesMinimas, maximo: seccionesMaximas, sinFotos: seccionesSinFotos } as const;

function dibujar(seccion: Seccion, estilo: "suave" | "sin-animacion" = "suave"): string {
  const Componente = (REGISTRO_DE_CATALOGO[seccion.tipo as "propuestas" | "contenidos"] as Record<string, ComponenteDeSeccion<Seccion> | undefined> | undefined)?.[seccion.variante];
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

const conVariante = <S extends Seccion>(seccion: S, variante: string): S => ({ ...seccion, variante }) as S;

/** Las propuestas de la muestra con la cantidad y la destacada pedidas (la primera, si `destacada`). */
function propuestasCon(cantidad: number, destacada: boolean, variante: string, base: Propuestas = seccionesMaximas.propuestas): Propuestas {
  const propuestas = Array.from({ length: cantidad }, (_, i) => ({ ...base.propuestas[i % base.propuestas.length]!, destacada: destacada && i === 0 }));
  return conVariante({ ...base, propuestas }, variante);
}

function contenidosCon(cantidad: number, variante: string): Contenidos {
  const base = seccionesMaximas.contenidos;
  return conVariante({ ...base, piezas: Array.from({ length: cantidad }, (_, i) => ({ ...base.piezas[i % base.piezas.length]!, titulo: `Pieza ${i + 1}` })) }, variante);
}

/** El CSS de las hojas que dibuja un HTML (`<style>`), todas juntas. */
function hojasDe(html: string): string {
  return [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((hoja) => hoja[1]!).join("\n");
}

/** El texto de un elemento sin el de sus partes que no se leen (los íconos no tienen texto). */
const textoDe = (elemento: Element | null | undefined): string => elemento?.textContent?.trim() ?? "";

describe("las propuestas", () => {
  for (const variante of VARIANTES.propuestas) {
    describe(variante, () => {
      it("cada propuesta lleva su nombre como título, y lo que incluye va en una lista con un ícono que no se lee", () => {
        const seccion = conVariante(seccionesDeMuestra.propuestas, variante);
        const documento = documentoDe(dibujar(seccion));
        const nombres = [...documento.querySelectorAll("h3")].map((titulo) => titulo.textContent);

        expect(nombres).toEqual(seccion.propuestas.map((propuesta) => propuesta.nombre));
        // En las filas todas muestran lo que incluyen; con una destacada, solo ella, y las demás son nombre, descripción y precio.
        const conLista = variante === "filas" ? seccion.propuestas : seccion.propuestas.filter((propuesta) => propuesta.destacada);
        const incluidos = [...documento.querySelectorAll("[data-incluye] li")].map((item) => textoDe(item));
        expect(incluidos).toEqual(conLista.flatMap((propuesta) => propuesta.incluye));
        expect(incluidos.length).toBeGreaterThan(0);
        for (const icono of documento.querySelectorAll("[data-incluye] i")) expect(icono.getAttribute("aria-hidden")).toBe("true");
        // Una lista de verdad para el lector de pantalla, aunque la marca de la lista no se vea.
        for (const lista of documento.querySelectorAll("[data-incluye]")) expect(lista.getAttribute("role")).toBe("list");
      });

      it("el título nombra la sección, y la bajada solo está si el cliente la escribió", () => {
        const con = documentoDe(dibujar(conVariante(seccionesDeMuestra.propuestas, variante)));
        const titulo = con.querySelector("h2")!;
        expect(titulo.textContent).toBe(seccionesDeMuestra.propuestas.titulo);
        expect(con.querySelector("section")!.getAttribute("aria-labelledby")).toBe(titulo.getAttribute("id"));
        expect(con.body.textContent).toContain(seccionesDeMuestra.propuestas.bajada!);

        const sin = documentoDe(dibujar(conVariante(seccionesMinimas.propuestas, variante)));
        expect(seccionesMinimas.propuestas.bajada).toBeNull();
        expect(sin.querySelectorAll("p").length).toBe(1);
        expect(sin.querySelectorAll("p")[0]!.textContent).toBe(seccionesMinimas.propuestas.propuestas[0]!.descripcion);
      });

      it("el precio lo dibuja Precio con los textos del sitio: una propuesta sin precio no lo dice, una sin monto dice «a consultar»", () => {
        const seccion = conVariante(seccionesDeMuestra.propuestas, variante);
        const documento = documentoDe(dibujar(seccion));
        const [conMonto, sinMonto] = [seccion.propuestas[0]!, seccion.propuestas[2]!];

        expect(conMonto.precio?.monto).toBe(85000);
        expect(sinMonto.precio?.monto).toBeNull();
        expect(documento.querySelectorAll("[data-precio]").length).toBe(seccion.propuestas.filter((propuesta) => propuesta.precio !== null).length);
        expect(documento.querySelector("[data-precio-desde]")!.textContent).toBe(AJUSTES.textosDePrecios.desde);
        expect(documento.querySelector("[data-precio-a-consultar]")!.textContent).toBe(AJUSTES.textosDePrecios.aConsultar);

        const sinPrecio = documentoDe(dibujar(conVariante(seccionesMinimas.propuestas, variante)));
        expect(seccionesMinimas.propuestas.propuestas[0]!.precio).toBeNull();
        expect(sinPrecio.querySelectorAll("[data-precio]").length).toBe(0);
      });

      it("el botón de cada propuesta abre según su acción, y sin botón no hay enlace", () => {
        const seccion = conVariante(seccionesDeMuestra.propuestas, variante);
        const documento = documentoDe(dibujar(seccion));
        const botones = [...documento.querySelectorAll("a[data-boton-de-accion]")];
        const esperados = seccion.propuestas.flatMap((propuesta) => (propuesta.boton === null ? [] : [propuesta.boton]));

        expect(botones.length).toBe(esperados.length);
        expect(esperados.length).toBeLessThan(seccion.propuestas.length);
        esperados.forEach((boton, i) => {
          const atributos = atributosDeAccion(boton.accion, AJUSTES);
          expect(botones[i]!.textContent).toBe(boton.texto);
          expect(botones[i]!.getAttribute("href")).toBe(atributos.href);
          expect(botones[i]!.getAttribute("target")).toBe(atributos.target ?? null);
        });
        expect(documentoDe(dibujar(conVariante(seccionesMinimas.propuestas, variante))).querySelectorAll("a").length).toBe(0);
      });

      it("el botón de la destacada es el principal, y el de las demás el secundario", () => {
        const seccion = conVariante(seccionesMaximas.propuestas, variante);
        const documento = documentoDe(dibujar(seccion));
        const botones = [...documento.querySelectorAll("a[data-boton-de-accion]")];

        expect(seccion.propuestas.filter((propuesta) => propuesta.destacada).length).toBe(1);
        expect(botones.length).toBe(seccion.propuestas.length);
        botones.forEach((boton, i) => {
          const principal = seccion.propuestas[i]!.destacada;
          expect(boton.getAttribute("style"), `propuesta ${i + 1}`).toContain(principal ? "background:var(--acento-texto)" : "border:1px solid var(--boton-secundario-borde)");
        });
      });

      it("con cuatro propuestas con todo en su tope no hay tarjetas iguales en fila: nada lleva una sombra además de un borde", () => {
        const html = dibujar(propuestasCon(4, true, variante));

        for (const estilo of html.matchAll(/style="([^"]*)"/g)) {
          const declaraciones = estilo[1]!;
          expect(declaraciones.includes("box-shadow") && /(^|;)border:/.test(declaraciones), declaraciones).toBe(false);
        }
      });
    });
  }

  it("sin destacada todas las propuestas son filas", () => {
    for (const cantidad of [2, 3, 4]) {
      const documento = documentoDe(dibujar(propuestasCon(cantidad, false, "destacadaYLista")));

      expect(documento.querySelectorAll("[data-panel]").length, `${cantidad} propuestas`).toBe(0);
      expect(documento.querySelectorAll("[data-fila]").length, `${cantidad} propuestas`).toBe(cantidad);
    }
  });

  it("con una destacada, es el panel y las demás son filas al costado", () => {
    const seccion = propuestasCon(3, true, "destacadaYLista");
    const documento = documentoDe(dibujar(seccion));
    const panel = documento.querySelector("[data-panel]")!;
    const filas = [...documento.querySelectorAll("[data-fila]")];

    expect(documento.querySelectorAll("[data-panel]").length).toBe(1);
    expect(textoDe(panel.querySelector("h3"))).toBe(seccion.propuestas[0]!.nombre);
    expect(filas.map((fila) => textoDe(fila.querySelector("h3")))).toEqual(seccion.propuestas.slice(1).map((propuesta) => propuesta.nombre));
    // El panel va sobre la superficie y con la sombra tintada de las tarjetas, sin borde.
    const estilo = panel.getAttribute("style")!;
    expect(estilo).toContain("background:var(--superficie)");
    expect(estilo).toContain("box-shadow:var(--sombra-card)");
    expect(estilo).not.toMatch(/(^|;)border:/);
    // Las filas no son tarjetas: ni fondo, ni sombra.
    for (const fila of filas) expect(fila.getAttribute("style") ?? "").not.toMatch(/box-shadow|background/);
  });

  it("una propuesta sola es un panel centrado", () => {
    for (const destacada of [true, false]) {
      const documento = documentoDe(dibujar(propuestasCon(1, destacada, "destacadaYLista")));
      const panel = documento.querySelector("[data-panel]")!;

      expect(documento.querySelectorAll("[data-panel]").length, `destacada: ${destacada}`).toBe(1);
      expect(documento.querySelectorAll("[data-fila]").length, `destacada: ${destacada}`).toBe(0);
      const grilla = panel.closest("[data-centrado]")!;
      expect(grilla, `destacada: ${destacada}`).not.toBeNull();
      expect(grilla.getAttribute("data-centrado"), `destacada: ${destacada}`).toBe("");
      expect(grilla.getAttribute("style")).toContain("margin:0 auto");
      expect(Number(/max-width:(\d+)px/.exec(grilla.getAttribute("style")!)![1])).toBeLessThanOrEqual(720);
    }
  });

  it("en el celular las filas van debajo del panel, y en escritorio al costado", () => {
    const hoja = hojasDe(dibujar(propuestasCon(3, true, "destacadaYLista")));

    expect(hoja).toMatch(/\.propuestas-destacada\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*\d+fr\)\s*minmax\(0,\s*\d+fr\)/);
    expect(hoja).toMatch(/@media \(max-width: \d+px\)\s*\{[^@]*\.propuestas-destacada\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  });

  it("debajo de 900 px las filas de la lista ponen el precio debajo del nombre: un precio largo no aplasta el nombre", () => {
    const html = dibujar(propuestasCon(3, true, "destacadaYLista"));
    const filas = [...documentoDe(html).querySelectorAll("[data-fila] .propuestas-fila-corta")];

    expect(filas.length).toBe(2);
    // El estilo en línea no fija las columnas: si lo hiciera, la hoja del celular no podría cambiarlas.
    for (const fila of filas) expect(fila.getAttribute("style") ?? "").not.toContain("grid-template-columns");
    const hoja = hojasDe(html);
    expect(hoja).toMatch(/\.propuestas-fila-corta\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\) auto/);
    expect(hoja).toMatch(/@media \(max-width: 899px\)\s*\{[^@]*\.propuestas-fila-corta\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/);
  });

  it("en filas, cada propuesta es una fila con lo que incluye al medio y el precio a la derecha, y la destacada se distingue por su fondo", () => {
    const seccion = propuestasCon(4, true, "filas");
    const documento = documentoDe(dibujar(seccion));
    const filas = [...documento.querySelectorAll("[data-fila]")];

    expect(filas.length).toBe(4);
    filas.forEach((fila, i) => {
      const partes = [...fila.querySelectorAll("[data-parte]")].map((parte) => parte.getAttribute("data-parte"));
      expect(partes, `fila ${i + 1}`).toEqual(["texto", "incluye", "precio"]);
      expect(fila.querySelectorAll("[data-incluye] li").length).toBe(seccion.propuestas[i]!.incluye.length);
    });
    expect(filas[0]!.getAttribute("data-destacada")).toBe("");
    expect(filas[0]!.getAttribute("style")).toContain("background:var(--superficie)");
    for (const fila of filas.slice(1)) expect(fila.hasAttribute("data-destacada")).toBe(false);
    const hoja = hojasDe(dibujar(seccion));
    expect(hoja).toMatch(/border-top:\s*1px solid var\(--borde\)/);
  });

  it("con el rótulo más largo, el botón puede achicarse y partir su texto: nunca ensancha la página en el celular", () => {
    // Con todo en su tope el rótulo mide 40 caracteres y el ícono suma 19 px: «flex: none» lo dejaba en su ancho natural (unos 430 px)
    // y se salía del panel y de la pantalla de 390 px.
    for (const variante of VARIANTES.propuestas) {
      const seccion = conVariante(seccionesMaximas.propuestas, variante);
      const botones = [...documentoDe(dibujar(seccion)).querySelectorAll("a[data-boton-de-accion]")];

      expect(botones.length, variante).toBe(seccion.propuestas.length);
      expect(seccion.propuestas.every((propuesta) => (propuesta.boton?.texto.length ?? 0) >= 36)).toBe(true);
      for (const boton of botones) {
        const estilo = boton.getAttribute("style")!;
        expect(estilo, variante).toContain("flex:0 1 auto");
        expect(estilo, variante).toContain("max-width:100%");
        expect(estilo, variante).toContain("min-width:0");
        // Una palabra sin espacios más larga que el botón también se parte, en vez de salirse.
        expect(estilo, variante).toContain("overflow-wrap:anywhere");
        expect(estilo, variante).not.toMatch(/white-space:\s*nowrap/);
      }
    }
  });

  it("entran con Reveal escalonado, y sin animación o con menos movimiento no hay nada que se mueva", () => {
    const suave = dibujar(seccionesDeMuestra.propuestas, "suave");
    const quieta = dibujar(seccionesDeMuestra.propuestas, "sin-animacion");

    expect(suave).toContain("opacity:0");
    expect(quieta).not.toContain("opacity:0");
    expect(quieta).not.toContain("translateY");
  });
});

describe("los contenidos", () => {
  for (const variante of VARIANTES.contenidos) {
    describe(variante, () => {
      it("cada pieza es un enlace a su publicación: se abre en otra pestaña sin pasar quién la abre, y su nombre es su título", () => {
        for (const contenido of [seccionesDeMuestra, seccionesMaximas]) {
          const seccion = conVariante(contenido.contenidos, variante);
          const enlaces = [...documentoDe(dibujar(seccion)).querySelectorAll("a")];

          expect(enlaces.length).toBe(seccion.piezas.length);
          seccion.piezas.forEach((pieza, i) => {
            expect(enlaces[i]!.getAttribute("href")).toBe(pieza.accion.url);
            expect(enlaces[i]!.getAttribute("target")).toBe("_blank");
            expect(enlaces[i]!.getAttribute("rel")).toBe("noopener noreferrer");
            expect(textoDe(enlaces[i]!.querySelector("[data-titulo]"))).toBe(pieza.titulo);
            expect(enlaces[i]!.hasAttribute("aria-label")).toBe(false);
          });
        }
      });

      it("el ícono de la red va debajo de la portada, no encima", () => {
        const seccion = conVariante(seccionesDeMuestra.contenidos, variante);
        const documento = documentoDe(dibujar(seccion));
        const figuras = [...documento.querySelectorAll("figure")];

        expect(figuras.length).toBe(seccion.piezas.length);
        figuras.forEach((figura, i) => {
          const portada = figura.querySelector("[data-portada]")!;
          const leyenda = figura.querySelector("figcaption")!;
          const iconoDeLaRed = leyenda.querySelector("i")!;
          expect(portada.querySelectorAll("i.ph-instagram-logo, i.ph-tiktok-logo, i.ph-youtube-logo, i.ph-link").length, `pieza ${i + 1}`).toBe(0);
          expect(iconoDeLaRed.getAttribute("class"), `pieza ${i + 1}`).toContain(`ph-${ICONO_ESPERADO[seccion.piezas[i]!.red]}`);
          expect(iconoDeLaRed.getAttribute("aria-hidden")).toBe("true");
          // La leyenda es hermana de la portada, después de ella: nunca adentro ni encima.
          expect(leyenda.parentElement!.contains(portada) || figura.contains(portada)).toBe(true);
          expect(portada.contains(leyenda)).toBe(false);
          expect(portada.compareDocumentPosition(leyenda) & 4, `pieza ${i + 1}: la leyenda viene después de la portada`).toBe(4);
          expect(leyenda.getAttribute("style") ?? "").not.toMatch(/position:\s*absolute/);
        });
      });

      it("cada red lleva su ícono: instagram, tiktok y youtube el de su marca, y otra el de un enlace", () => {
        const seccion = conVariante(seccionesDeMuestra.contenidos, variante);
        const redes = seccion.piezas.map((pieza) => pieza.red);
        expect(new Set(redes)).toEqual(new Set(["instagram", "tiktok", "youtube", "otra"]));

        const iconos = [...documentoDe(dibujar(seccion)).querySelectorAll("figcaption i")].map((icono) => icono.getAttribute("class"));
        expect(iconos).toEqual(redes.map((red) => `ph ph-${ICONO_ESPERADO[red]}`));
      });

      it("la red de cada pieza se anuncia: su nombre va en el enlace, oculto a la vista, como lo escriben las claves", () => {
        const seccion = conVariante(seccionesDeMuestra.contenidos, variante);
        const enlaces = [...documentoDe(dibujar(seccion)).querySelectorAll("a")];

        seccion.piezas.forEach((pieza, i) => {
          const red = enlaces[i]!.querySelector("[data-red]");
          expect(textoDe(red), `pieza ${i + 1}`).toBe(ETIQUETAS_DE_RED[pieza.red]);
          // Oculto a la vista y no a un lector de pantalla: recortado, nunca `display:none` ni `aria-hidden`.
          expect(red!.getAttribute("style")).toMatch(/clip-path:inset\(50%\)/);
          expect(red!.getAttribute("style")).not.toMatch(/display:none|visibility:hidden/);
          expect(red!.hasAttribute("aria-hidden")).toBe(false);
        });
      });

      it("sin fotos, cada portada es la silueta vertical con su play, sin ninguna foto", () => {
        const documento = documentoDe(dibujar(conVariante(seccionesSinFotos.contenidos, variante)));
        const siluetas = [...documento.querySelectorAll("[data-portada] [aria-hidden]")].filter((elemento) => elemento.tagName === "DIV");

        expect(documento.querySelectorAll("img").length).toBe(0);
        expect(siluetas.length).toBe(seccionesSinFotos.contenidos.piezas.length);
        for (const silueta of siluetas) expect(silueta.querySelectorAll("i.ph-play").length).toBe(1);
      });

      it("una pieza cuya foto ya no está se saca de la sección: no deja un lugar vacío", () => {
        const base = conVariante(seccionesDeMuestra.contenidos, variante);
        const sinArchivo = { ...base, piezas: base.piezas.map((pieza, i) => (i === 1 ? { ...pieza, portada: { url: "", textoAlternativo: pieza.portada?.textoAlternativo ?? "" } } : pieza)) };
        const documento = documentoDe(dibujar(sinArchivo));

        expect(documento.querySelectorAll("figure").length).toBe(base.piezas.length - 1);
        expect(documento.body.textContent).not.toContain(base.piezas[1]!.titulo);
      });

      it("el título nombra la sección, y la bajada solo está si el cliente la escribió", () => {
        const con = documentoDe(dibujar(conVariante(seccionesDeMuestra.contenidos, variante)));
        expect(con.querySelector("h2")!.textContent).toBe(seccionesDeMuestra.contenidos.titulo);
        expect(con.body.textContent).toContain(seccionesDeMuestra.contenidos.bajada!);

        const sin = documentoDe(dibujar(conVariante(seccionesMinimas.contenidos, variante)));
        expect(seccionesMinimas.contenidos.bajada).toBeNull();
        expect(sin.querySelectorAll("p").length).toBe(0);
      });
    });
  }

  it("la tira es la pista de la galería con portadas 9:16, y con pocas piezas entran sin botones que se vean", () => {
    const documento = documentoDe(dibujar(conVariante(seccionesMaximas.contenidos, "tira")));
    const pista = documento.querySelector(".galeria-tira-pista")!;

    expect(pista.getAttribute("role")).toBe("region");
    expect(pista.getAttribute("data-formato")).toBe("vertical");
    expect(pista.getAttribute("aria-labelledby")).toBe(documento.querySelector("h2")!.getAttribute("id"));
    for (const portada of documento.querySelectorAll("[data-portada]")) expect(portada.getAttribute("style")).toContain("aspect-ratio:9 / 16");
    expect([...documento.querySelectorAll("button")].map((boton) => boton.querySelector("i")!.getAttribute("class"))).toEqual(["ph ph-caret-left", "ph ph-caret-right"]);
  });

  it("la cuadrícula es de dos filas, con la primera pieza al doble, sin huecos con ninguna cantidad", () => {
    for (let cantidad = 2; cantidad <= 8; cantidad++) {
      const documento = documentoDe(dibujar(contenidosCon(cantidad, "cuadricula")));
      const grilla = documento.querySelector("[data-grilla]")!;
      const celdas = [...grilla.querySelectorAll(":scope > li")];
      const columnas = Number(grilla.getAttribute("data-columnas"));

      expect(celdas.length, `${cantidad} piezas`).toBe(cantidad);
      expect(celdas[0]!.hasAttribute("data-grande"), `${cantidad} piezas: la primera es grande`).toBe(true);
      // Una grande ocupa 2 columnas y 2 filas, las demás 1 y 1: cada celda de las dos filas queda ocupada.
      const grandes = celdas.filter((celda) => celda.hasAttribute("data-grande")).length;
      const chicas = celdas.length - grandes;
      expect(grandes * 4 + chicas, `${cantidad} piezas: ocupan todas las celdas`).toBe(columnas * 2);
      // Solo la primera y, si no, la última: ninguna otra queda grande.
      expect(celdas.flatMap((celda, i) => (celda.hasAttribute("data-grande") ? [i] : [])).filter((i) => i !== 0 && i !== cantidad - 1)).toEqual([]);
    }
  });

  it("con 2 piezas la cuadrícula las pone lado a lado, y con 3 es una grande y dos apiladas", () => {
    const dos = documentoDe(dibujar(contenidosCon(2, "cuadricula"))).querySelector("[data-grilla]")!;
    const tres = documentoDe(dibujar(contenidosCon(3, "cuadricula"))).querySelector("[data-grilla]")!;

    expect(dos.getAttribute("data-columnas")).toBe("4");
    expect([...dos.children].map((celda) => celda.hasAttribute("data-grande"))).toEqual([true, true]);
    expect(tres.getAttribute("data-columnas")).toBe("3");
    expect([...tres.children].map((celda) => celda.hasAttribute("data-grande"))).toEqual([true, false, false]);
    expect(dos.getAttribute("style")).toContain("repeat(4,minmax(0,1fr))");
    expect(dos.getAttribute("style")).toContain("repeat(2,auto)");
  });

  it("sin piezas chicas (2, el mínimo para publicar, o 1 en la vista previa) cada grande lleva su proporción 4:5: nada más le da alto", () => {
    // P1 de la revisión final: con 2 piezas las portadas medían 510×0 a 1440 px, porque las dos filas no tenían quién las llenara.
    for (const cantidad of [1, 2]) {
      const portadas = [...documentoDe(dibujar(contenidosCon(cantidad, "cuadricula"))).querySelectorAll("[data-portada]")];
      expect(portadas.length).toBe(cantidad);
      for (const portada of portadas) expect(portada.getAttribute("style"), `${cantidad} piezas`).toContain("aspect-ratio:4 / 5");
    }
    // Con chicas, la grande no lleva proporción: toma el alto de las dos filas que llenan las chicas.
    const grande = documentoDe(dibujar(contenidosCon(3, "cuadricula"))).querySelector("[data-grande] [data-portada]")!;
    expect(grande.getAttribute("style")).not.toContain("aspect-ratio");
  });

  it("con más de 4 columnas (de 4 a 8 piezas), entre 720 y 1023 px la cuadrícula usa las dos columnas del celular", () => {
    // P2 de la revisión final: a 768 px, con 8 piezas, cada celda medía 88 px y un título de 60 caracteres ocupaba 8 líneas.
    for (let cantidad = 2; cantidad <= 8; cantidad++) {
      const grilla = documentoDe(dibujar(contenidosCon(cantidad, "cuadricula"))).querySelector("[data-grilla]")!;
      expect(grilla.hasAttribute("data-ancha"), `${cantidad} piezas`).toBe(Number(grilla.getAttribute("data-columnas")) > 4);
    }
    const hoja = hojasDe(dibujar(contenidosCon(8, "cuadricula")));
    expect(hoja).toMatch(
      /@media \(min-width: 720px\) and \(max-width: 1023px\)\s*\{[\s\S]*\.contenidos-grilla\[data-ancha\]\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)\s*!important/,
    );
    expect(hoja).toMatch(/\.contenidos-grilla\[data-ancha\] > li:first-child[^{]*\{[^}]*grid-column:\s*1 \/ -1/);
  });

  it("en el celular la cuadrícula tiene dos columnas, con la primera a lo ancho y, si la última queda sola, también", () => {
    const hoja = hojasDe(dibujar(contenidosCon(4, "cuadricula")));

    expect(hoja).toMatch(/@media \(max-width: \d+px\)\s*\{[\s\S]*\.contenidos-grilla\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)\s*!important/);
    expect(hoja).toMatch(/\.contenidos-grilla > li:first-child[^{]*\{[^}]*grid-column:\s*1 \/ -1/);
    expect(hoja).toMatch(/\.contenidos-grilla > li:last-child:nth-child\(even\)[^{]*\{[^}]*grid-column:\s*1 \/ -1/);
  });

  it("la tira no escucha el scroll y los contenidos no reproducen ningún video", () => {
    const codigo = archivosDe(join(RAIZ_DEL_PAQUETE, "src/catalogo/contenidos"), [".tsx", ".ts"])
      .map((archivo) => readFileSync(archivo, "utf8"))
      .join("\n");

    expect(codigo.length).toBeGreaterThan(0);
    expect(codigo).not.toMatch(/addEventListener\(\s*["']scroll|onScroll|<video|<iframe|autoPlay/);
    for (const variante of VARIANTES.contenidos) expect(dibujar(conVariante(seccionesMaximas.contenidos, variante))).not.toMatch(/<video|<iframe/);
  });
});

/** Qué ícono lleva cada red (diseño, sección 8.6). */
const ICONO_ESPERADO = { instagram: "instagram-logo", tiktok: "tiktok-logo", youtube: "youtube-logo", otra: "link" } as const;

describe("el contraste y los colores de lo que dibujan estas secciones", () => {
  // Los cinco colores con que se escribe texto normal más el que va sobre el acento: los que la matriz de `paletas.test.ts` mide
  // sobre cada fondo a 4,5:1 (D83). Ningún texto de estas secciones usa `--acento` (sin el par de texto grande).
  const COLORES_DE_TEXTO = new Set(["--texto", "--texto-secundario", "--texto-tenue", "--acento-texto", "--texto-de-tarjeta", "--texto-sobre-acento"]);

  function todasLasCombinaciones(): Array<{ nombre: string; seccion: Propuestas | Contenidos }> {
    return (["propuestas", "contenidos"] as const).flatMap((tipo) =>
      VARIANTES[tipo].flatMap((variante) =>
        Object.entries(CONTENIDOS).map(([contenido, secciones]) => ({ nombre: `${tipo}.${variante} (${contenido})`, seccion: conVariante(secciones[tipo], variante) })),
      ),
    );
  }

  it("todo color de texto sale de la matriz de contraste, con cada contenido y cada variante", () => {
    const usados = new Set<string>();
    for (const { nombre, seccion } of todasLasCombinaciones()) {
      const html = dibujar(seccion);
      for (const coincidencia of html.matchAll(/(?<![-\w])color:\s*var\((--[a-z-]+)\)/g)) {
        usados.add(coincidencia[1]!);
        expect(COLORES_DE_TEXTO.has(coincidencia[1]!), `${nombre}: ${coincidencia[0]}`).toBe(true);
      }
    }
    expect([...usados]).toEqual(expect.arrayContaining(["--texto", "--texto-secundario", "--acento-texto", "--texto-sobre-acento"]));
  });

  it("ningún archivo de estas secciones escribe un color ni usa --acento como color de texto", () => {
    const archivos = ["propuestas", "contenidos"].flatMap((carpeta) => archivosDe(join(RAIZ_DEL_PAQUETE, "src/catalogo", carpeta), [".tsx", ".ts"]));
    expect(archivos.length).toBeGreaterThan(0);

    for (const archivo of archivos) {
      const codigo = readFileSync(archivo, "utf8");
      expect(coloresEscritosEn(codigo), relative(RAIZ_DEL_PAQUETE, archivo)).toEqual([]);
      expect(codigo, relative(RAIZ_DEL_PAQUETE, archivo)).not.toMatch(/(?<![-\w])color:\s*["']?var\(--acento\)/);
    }
  });
});
