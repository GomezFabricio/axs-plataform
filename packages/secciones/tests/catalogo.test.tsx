import { ETIQUETAS_DE_TIPO, MOLDES, TIPOS_DE_CATALOGO, TIPOS_DE_LUJO, VARIANTES, type Ajustes, type Seccion, type SeccionDe, type SeccionDeGaleria, type SeccionDePortada, type TipoDeSeccion } from "@axs/cms-client";
import { contenidoDeSabrina, seccionesDeMuestra, seccionesDeMuestraDePerfumes, seccionesMaximas, seccionesMinimas, seccionesSinFotos } from "@axs/cms-client/fixtures";
import { Window } from "happy-dom";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Icono, PALETAS, Reveal, REGISTRO_DE_CATALOGO, TOKENS_QUE_PONE_EL_SITIO, variablesDePaleta, type ComponenteDeSeccion } from "../src";
import { variantesDelRegistroComun } from "./soporte/variantesDelRediseno";

const AJUSTES: Ajustes = contenidoDeSabrina.ajustes;
const RAIZ_DEL_PAQUETE = fileURLToPath(new URL("..", import.meta.url));

type TipoDeCatalogo = (typeof TIPOS_DE_CATALOGO)[number];

/**
 * La sección de referencia de un tipo: la del contenido de Sabrina si la tiene; si no, la de muestra del molde de marca
 * personal (la portada y la galería, que Sabrina no usa); y si no, la del molde de perfumes (las secciones de productos, H10 del
 * escaneo del molde de perfumerías).
 */
function seccionDe<T extends TipoDeSeccion>(tipo: T): SeccionDe<T> {
  const encontrada =
    contenidoDeSabrina.secciones.find((candidata: Seccion): candidata is SeccionDe<T> => candidata.tipo === tipo) ??
    (Object.hasOwn(seccionesDeMuestra, tipo) ? (seccionesDeMuestra[tipo as keyof typeof seccionesDeMuestra] as SeccionDe<T>) : undefined) ??
    (Object.hasOwn(seccionesDeMuestraDePerfumes, tipo)
      ? (seccionesDeMuestraDePerfumes[tipo as keyof typeof seccionesDeMuestraDePerfumes] as SeccionDe<T>)
      : undefined);
  if (!encontrada) throw new Error(`El contenido de referencia no tiene ${tipo}`);
  return structuredClone(encontrada);
}

/** Una sección cualquiera dibujada con su componente del registro de catálogo. */
function dibujarSeccion(seccion: Seccion): string {
  const Componente = (REGISTRO_DE_CATALOGO[seccion.tipo as TipoDeCatalogo] as Record<string, ComponenteDeSeccion<Seccion> | undefined> | undefined)?.[seccion.variante];
  if (!Componente) throw new Error(`${seccion.tipo}.${seccion.variante} no tiene componente`);
  return renderToStaticMarkup(<Componente seccion={seccion} ajustes={AJUSTES} />);
}

/** El HTML como documento, para mirar la estructura y no el texto. */
function documentoDe(html: string): Document {
  const ventana = new Window();
  ventana.document.body.innerHTML = html;
  return ventana.document as unknown as Document;
}

/** Los textos que se ven en un HTML, en orden: lo que queda entre etiquetas, sin las hojas de estilo. */
function textosVisibles(html: string): string[] {
  return [...html.replace(/<style[\s\S]*?<\/style>/g, "").matchAll(/>([^<]+)</g)].map((coincidencia) => coincidencia[1]!.trim()).filter((texto) => texto !== "");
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
 * Los tipos de catálogo que tienen componente en el registro. Un tipo puede existir antes que su componente (las claves y el
 * contrato de las seis secciones del molde de marca personal nacieron juntos en la tarea 1, D48) y un molde lo ofrece recién cuando
 * está acá; desde la tarea 14 los tiene todos, y el primer test de abajo lo exige.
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
  portada: (s) => [
    ...(s.copete === null ? [] : [s.copete]),
    s.titulo,
    s.bajada,
    s.botonPrincipal.texto,
    ...(s.botonSecundario === null ? [] : [s.botonSecundario.texto]),
    ...(s.imagen === null ? [] : [s.imagen.textoAlternativo]),
  ],
  // Lo primero que se ve del catálogo, en las dos variantes: el título, la bajada y, de los primeros doce productos, la casa y
  // el nombre.
  catalogo: (s) => [s.titulo, ...(s.bajada === null ? [] : [s.bajada]), ...s.productos.slice(0, 12).flatMap((producto) => [producto.casa, producto.nombre])],
  // Los destacados y las promociones: el título, la bajada y, de los productos que se ven al abrir, la casa y el nombre (el
  // protagonista y los de la tira; todas las promociones).
  destacados: (s) => [s.titulo, ...(s.bajada === null ? [] : [s.bajada]), ...s.productos.flatMap((producto) => [producto.casa, producto.nombre])],
  promociones: (s) => [s.titulo, ...(s.bajada === null ? [] : [s.bajada]), ...s.productos.flatMap((producto) => [producto.casa, producto.nombre])],
  // El local: el título, la dirección y la referencia si hay, cada día con sus horas y el botón. La foto de `fotoYDatos` está en
  // `local.test.tsx`: en `datos` no hay foto, y esta lista sirve a las dos variantes.
  local: (s) => [
    s.titulo,
    s.direccion,
    ...(s.referencia === null ? [] : [s.referencia]),
    ...s.horarios.flatMap((horario) => [horario.dias, horario.horas]),
    s.boton.texto,
  ],
  galeria: (s) => [
    ...(s.titulo === null ? [] : [s.titulo]),
    ...s.fotos.flatMap((foto) => [...(foto.leyenda === null ? [] : [foto.leyenda]), ...(foto.imagen === null ? [] : [foto.imagen.textoAlternativo])]),
  ],
  // Las propuestas y los contenidos (tarea 14). De las propuestas, lo que ven las dos variantes: el nombre y la descripción de cada
  // una, y lo que incluye la destacada (las demás son filas con nombre, descripción y precio). De los contenidos, el título de
  // cada pieza y el texto alternativo de cada portada.
  propuestas: (s) => [
    s.titulo,
    ...(s.bajada === null ? [] : [s.bajada]),
    ...s.propuestas.flatMap((propuesta) => [propuesta.nombre, propuesta.descripcion, ...(propuesta.destacada ? propuesta.incluye : []), ...(propuesta.boton === null ? [] : [propuesta.boton.texto])]),
  ],
  contenidos: (s) => [s.titulo, ...(s.bajada === null ? [] : [s.bajada]), ...s.piezas.flatMap((pieza) => [pieza.titulo, ...(pieza.portada === null ? [] : [pieza.portada.textoAlternativo])])],
  // Los enlaces y las cifras (tarea 13): el título, la bajada y el texto de cada enlace; el título, cada valor con su etiqueta y la nota.
  enlaces: (s) => [...(s.titulo === null ? [] : [s.titulo]), ...(s.bajada === null ? [] : [s.bajada]), ...s.enlaces.map((enlace) => enlace.texto)],
  cifras: (s) => [...(s.titulo === null ? [] : [s.titulo]), ...s.cifras.flatMap((cifra) => [cifra.valor, cifra.etiqueta]), ...(s.nota === null ? [] : [s.nota])],
};

describe("el registro de catálogo", () => {
  it("todo tipo de catálogo tiene componente, con todas sus variantes", () => {
    expect(TIPOS_DE_CATALOGO.filter((tipo) => !Object.hasOwn(REGISTRO_DE_CATALOGO, tipo))).toEqual([]);
    for (const tipo of TIPOS_DE_CATALOGO) {
      // Todas las del registro común: no las de lujo (`portada.giro` sale por `@axs/secciones/lujo`) ni las que aún no tienen componente.
      for (const variante of variantesDelRegistroComun(tipo)) expect(typeof (REGISTRO_DE_CATALOGO[tipo] as Record<string, unknown>)[variante], `${tipo}.${variante}`).toBe("function");
    }
    expect(TIPOS_CON_COMPONENTE).toEqual([...TIPOS_DE_CATALOGO]);
  });

  it("no tiene ninguna sección de lujo: la aplicación genérica dibuja este registro y el lujo es solo del plan a medida", () => {
    // CLAUDE.md y `docs/anti-ia-principios.md`, sección 5: el video por tramos y la secuencia nunca van en un molde genérico.
    // Las de lujo salen por su propia entrada del paquete (D46, tarea 11), nunca por este registro.
    expect(TIPOS_DE_LUJO.filter((tipo) => Object.hasOwn(REGISTRO_DE_CATALOGO, tipo))).toEqual([]);
    for (const tipo of Object.keys(REGISTRO_DE_CATALOGO)) expect(TIPOS_DE_CATALOGO as readonly string[], tipo).toContain(tipo);
  });

  it("cada tipo y variante de cada molde tiene componente", () => {
    const sinComponente: string[] = [];
    for (const molde of Object.values(MOLDES)) {
      for (const [tipo, variantes] of Object.entries(molde.tipos)) {
        // Las exclusivas de un sitio (`sabrinaHero`, ...) las registra el sitio: acá, solo las de catálogo.
        if (!(TIPOS_DE_CATALOGO as readonly string[]).includes(tipo)) continue;
        // El molde de decants lista las variantes del rediseño: las de lujo salen por otra entrada y las que aún no tienen componente
        // llegan en las tareas 10 y 12 (`variantesDelRegistroComun`).
        for (const variante of variantes.filter((candidata) => variantesDelRegistroComun(tipo as TipoDeSeccion).includes(candidata))) {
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
    for (const variante of variantesDelRegistroComun(tipo)) {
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

describe("cada sección del molde de perfumes se arma con su muestra de perfumes", () => {
  // La sección de referencia de un tipo que también es de marca personal (los enlaces, la presentación) es la de Rocío: esta
  // tanda dibuja la de la perfumería, con la que se ven el muestrario con `molde=perfumes` y el panel (H10 del escaneo).
  const TIPOS_DEL_MOLDE = (Object.keys(MOLDES.perfumes.tipos) as TipoDeSeccion[]).filter((tipo): tipo is TipoDeCatalogo => (TIPOS_DE_CATALOGO as readonly string[]).includes(tipo));

  it("cada tipo del molde tiene su muestra de perfumes", () => {
    expect(TIPOS_DEL_MOLDE).toContain("enlaces");
    expect(TIPOS_DEL_MOLDE.filter((tipo) => !Object.hasOwn(seccionesDeMuestraDePerfumes, tipo))).toEqual([]);
  });

  for (const tipo of TIPOS_DEL_MOLDE) {
    for (const variante of MOLDES.perfumes.tipos[tipo] ?? []) {
      it(`${tipo}.${variante} muestra los textos de la perfumería`, () => {
        const muestra = (seccionesDeMuestraDePerfumes as Readonly<Partial<Record<TipoDeCatalogo, Seccion>>>)[tipo];
        expect(muestra, `${tipo} no tiene muestra de perfumes`).toBeDefined();
        const seccion = { ...structuredClone(muestra!), variante } as Seccion;
        const html = dibujarSeccion(seccion);
        const textos = (TEXTOS_A_LA_VISTA[tipo] as (seccion: Seccion) => string[])(seccion);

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
          for (const variante of variantes.filter((candidata) => variantesDelRegistroComun(tipo as TipoDeSeccion).includes(candidata))) {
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

describe("la franja de marcas", () => {
  it("los nombres van en texto secundario y sin transparencia: a 390 px miden 22 px, texto normal, y piden 4,5:1", () => {
    // `clamp(22px,2.6vw,30px)` llega a 24 px (texto grande para WCAG) recién a 923 px. Con `textoTenue` al 75 % daba
    // 3,2:1 en las paletas claras (D83).
    const documento = documentoDe(dibujar("marcas"));
    const nombres = [...documento.querySelectorAll("section span")];

    expect(nombres.length).toBe(seccionDe("marcas").marcas.length);
    for (const nombre of nombres) {
      const estilo = nombre.getAttribute("style") ?? "";
      expect(estilo).toContain("color:var(--texto-secundario)");
      expect(estilo).not.toMatch(/opacity/);
    }
  });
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

  it("sobre mí sin foto se dibuja con la silueta y sin lanzar", () => {
    // La vista previa arma `imagen: null` cuando falta la foto (DP11): la figura queda con la silueta de una persona y
    // la vista al costado sigue viva (D92 del proyecto 3).
    const seccion = { ...seccionDe("sobreMi"), imagen: null };
    let html = "";
    expect(() => {
      html = renderToStaticMarkup(<FotoAlCostado seccion={seccion} ajustes={AJUSTES} />);
    }).not.toThrow();

    expect(html).toContain('id="sobreMi"');
    expect(html).toContain(escapar(seccion.titulo));
    expect(html).not.toContain("<img");
    expect(html).toContain("sobremi-figura");
    expect(html).toContain("ph-user");
  });
});

describe("la portada", () => {
  // `portada.giro` es de lujo y no está en el registro común: la regla del hero de la portada con giro (título, bajada, botones y el
  // control de pausa) la prueba la tarea 8 del rediseño, con su propio componente.
  const VARIANTES_DE_PORTADA = variantesDelRegistroComun("portada");
  const conVariante = (seccion: SeccionDePortada, variante: string): SeccionDePortada => ({ ...seccion, variante }) as SeccionDePortada;

  for (const variante of VARIANTES_DE_PORTADA) {
    it(`la portada tiene a lo sumo cuatro elementos de texto (${variante})`, () => {
      // El hero disciplinado de las reglas anti-IA (sección 4): copete, título, bajada y el grupo de los botones, que cuenta
      // como uno aunque traiga dos. Ningún otro texto en el HTML.
      for (const seccion of [seccionesDeMuestra.portada, seccionesMaximas.portada]) {
        const html = dibujarSeccion(conVariante(seccion, variante));
        const documento = documentoDe(html);
        const principal = seccion.botonPrincipal.texto;
        const secundario = seccion.botonSecundario!.texto;

        expect(textosVisibles(html)).toEqual([seccion.copete!, seccion.titulo, seccion.bajada, principal, secundario].map(escapar));
        const grupo = documento.querySelector("[data-botones]");
        expect(grupo, "los botones van en un grupo").not.toBeNull();
        expect(grupo!.querySelectorAll("[data-boton-de-accion]").length).toBe(2);
        expect(grupo!.textContent).toBe(`${principal}${secundario}`);
        // Copete, título, bajada y el grupo: cuatro elementos, cada texto en uno solo.
        const conTexto = [seccion.copete!, seccion.titulo, seccion.bajada].map(
          (texto) => [...documento.querySelectorAll("section *")].filter((elemento) => elemento.children.length === 0 && elemento.textContent === texto).length,
        );
        expect(conTexto).toEqual([1, 1, 1]);
        expect(documento.querySelectorAll("h1").length).toBe(1);
      }
    });

    it(`la portada sin botón secundario dibuja solo el principal (${variante})`, () => {
      const seccion = seccionesMinimas.portada;
      expect(seccion.botonSecundario).toBeNull();

      const documento = documentoDe(dibujarSeccion(conVariante(seccion, variante)));

      const botones = documento.querySelectorAll("[data-boton-de-accion]");
      expect(botones.length).toBe(1);
      expect(botones[0]!.textContent).toBe(seccion.botonPrincipal.texto);
      // El principal lleva su ícono (es el lleno): el que queda no es el secundario.
      expect(botones[0]!.querySelector("i.ph-whatsapp-logo")).not.toBeNull();
    });

    it(`el principal lleva su ícono también si lleva a una sección: la flecha; el secundario, ninguno (${variante})`, () => {
      // La portada con giro dibuja los íconos como la maqueta de decants (`icono="soloWhatsApp"`); las del catálogo, como siempre.
      const seccion = { ...seccionesDeMuestra.portada, botonPrincipal: { texto: "Ver los perfumes", accion: { tipo: "seccion", destino: "catalogo" } } } as SeccionDePortada;
      const documento = documentoDe(dibujarSeccion(conVariante(seccion, variante)));
      const [principal, secundario] = documento.querySelectorAll("[data-boton-de-accion]");

      expect(principal!.querySelector("i.ph-arrow-right")).not.toBeNull();
      expect(secundario!.querySelector("i")).toBeNull();
    });

    it(`sin copete, el título va primero (${variante})`, () => {
      const seccion = seccionesMinimas.portada;
      expect(seccion.copete).toBeNull();

      expect(textosVisibles(dibujarSeccion(conVariante(seccion, variante)))[0]).toBe(escapar(seccion.titulo));
    });

    it(`la foto de la portada se pide ya, recortada a su caja (${variante})`, () => {
      const documento = documentoDe(dibujarSeccion(conVariante(seccionesDeMuestra.portada, variante)));

      const foto = documento.querySelector("img")!;
      expect(foto.getAttribute("loading")).toBe("eager");
      expect(foto.getAttribute("fetchpriority")).toBe("high");
      expect(foto.getAttribute("style")).toContain("object-fit:cover");
    });

    it(`la portada arranca visible: en el HTML del servidor ni el texto ni la foto llevan opacity:0 (${variante})`, () => {
      // Es lo primero que se ve y el candidato a LCP: sin JavaScript, o antes de hidratar, tiene que estar (revisión de la
      // tarea 12, I1; D69). La foto puede asentarse con la escala, pero partiendo visible.
      for (const seccion of [seccionesDeMuestra.portada, seccionesSinFotos.portada]) {
        const html = dibujarSeccion(conVariante(seccion, variante));

        expect(html).not.toMatch(/opacity:\s*0(?![.\d])/);
        expect(html).toContain(escapar(seccion.titulo));
      }
    });

    it(`un archivo que ya no está deja la portada sin foto y sin hueco (${variante})`, () => {
      const html = dibujarSeccion(conVariante({ ...seccionesDeMuestra.portada, imagen: { url: "", textoAlternativo: "" } }, variante));

      expect(html).not.toContain("<img");
      expect(html).not.toContain("data-foto");
      expect(html).toContain(escapar(seccionesDeMuestra.portada.titulo));
    });
  }

  it("sin foto, cada variante dibuja la silueta que le toca: retrato con una persona, panorámica con una foto", () => {
    const retrato = dibujarSeccion(conVariante(seccionesSinFotos.portada, "retratoAlCostado"));
    const completa = dibujarSeccion(conVariante(seccionesSinFotos.portada, "fotoCompleta"));

    expect(retrato).toContain("ph-user");
    expect(completa).toContain("ph-image");
    expect(retrato).not.toContain("<img");
    expect(completa).not.toContain("<img");
  });
});

/** Una galería con las primeras `cantidad` fotos del fixture máximo (12 fotos, todas con leyenda). */
function galeriaCon(cantidad: number, variante: string): SeccionDeGaleria {
  return { ...seccionesMaximas.galeria, variante, fotos: seccionesMaximas.galeria.fotos.slice(0, cantidad) } as SeccionDeGaleria;
}

type Lugar = { columna: number; ancho: number; fila: number; alto: number };

/** Dónde cae cada celda del mosaico en escritorio: su `grid-column` y su `grid-row`, como `1 / span 2`. */
function celdasEnEscritorio(documento: Document): Lugar[] {
  return [...documento.querySelectorAll(".galeria-celda")].map((celda) => {
    const estilo = celda.getAttribute("style") ?? "";
    const lugar = (propiedad: string): [number, number] => {
      const encontrado = estilo.match(new RegExp(`${propiedad}:\\s*(\\d+) / span (\\d+)`));
      if (!encontrado) throw new Error(`Sin ${propiedad}: ${estilo}`);
      return [Number(encontrado[1]), Number(encontrado[2])];
    };
    const [columna, ancho] = lugar("grid-column");
    const [fila, alto] = lugar("grid-row");
    return { columna, ancho, fila, alto };
  });
}

/**
 * Dónde cae cada celda en el celular: dos columnas que el navegador llena en orden (la colocación automática, sin
 * `dense`), una columna por celda salvo las que van a lo ancho. Un salto de fila que deja un lugar vacío queda como hueco.
 */
function celdasEnElCelular(documento: Document): Lugar[] {
  let fila = 1;
  let columna = 1;
  return [...documento.querySelectorAll(".galeria-celda")].map((celda) => {
    const ancho = celda.classList.contains("galeria-celda-ancha") ? 2 : 1;
    if (columna + ancho - 1 > 2) {
      fila += 1;
      columna = 1;
    }
    const lugar = { columna, ancho, fila, alto: 1 };
    columna += ancho;
    if (columna > 2) {
      fila += 1;
      columna = 1;
    }
    return lugar;
  });
}

/** Los huecos y las superposiciones de una grilla de `columnas` columnas: vacía si cada lugar lo ocupa exactamente una celda. */
function problemasDeLaGrilla(celdas: Lugar[], columnas: number): string[] {
  const filas = Math.max(...celdas.map(({ fila, alto }) => fila + alto - 1));
  const ocupado = Array.from({ length: filas }, () => Array.from({ length: columnas }, () => 0));
  const problemas: string[] = [];
  for (const { columna, ancho, fila, alto } of celdas) {
    if (columna + ancho - 1 > columnas) problemas.push(`una celda se sale de la grilla en la columna ${columna}`);
    for (let f = fila; f < fila + alto; f++) for (let c = columna; c < Math.min(columna + ancho, columnas + 1); c++) ocupado[f - 1]![c - 1]! += 1;
  }
  ocupado.forEach((fila, f) =>
    fila.forEach((veces, c) => {
      if (veces === 0) problemas.push(`hueco en la fila ${f + 1}, columna ${c + 1}`);
      if (veces > 1) problemas.push(`dos celdas en la fila ${f + 1}, columna ${c + 1}`);
    }),
  );
  return problemas;
}

describe("la galería", () => {
  it("la galería en mosaico tiene un arreglo para 3, 4 y 5 o más fotos", () => {
    // Las clases de la grilla cambian con la cantidad, y con cualquier cantidad del 3 al 12 no queda ninguna celda vacía:
    // ni en escritorio (tres columnas) ni en el celular (dos, la primera a lo ancho).
    const arreglos = new Set<string>();
    for (let cantidad = 3; cantidad <= 12; cantidad++) {
      const documento = documentoDe(dibujarSeccion(galeriaCon(cantidad, "mosaico")));
      const grilla = documento.querySelector("[data-arreglo]");
      expect(grilla, `${cantidad} fotos`).not.toBeNull();
      if (cantidad <= 5) arreglos.add(grilla!.getAttribute("class")!);

      expect(documento.querySelectorAll(".galeria-celda").length, `${cantidad} fotos`).toBe(cantidad);
      expect(problemasDeLaGrilla(celdasEnEscritorio(documento), 3), `${cantidad} fotos en escritorio`).toEqual([]);
      expect(problemasDeLaGrilla(celdasEnElCelular(documento), 2), `${cantidad} fotos en el celular`).toEqual([]);
      expect(celdasEnElCelular(documento)[0], `${cantidad} fotos: la primera a lo ancho en el celular`).toMatchObject({ columna: 1, ancho: 2 });
      expect(celdasEnEscritorio(documento)[0], `${cantidad} fotos: la primera grande en escritorio`).toMatchObject({ ancho: 2, alto: 2 });
    }
    expect(arreglos.size, "un arreglo distinto para 3, 4 y 5").toBe(3);
  });

  it("con 3 fotos, el mosaico es una grande y dos apiladas", () => {
    const celdas = celdasEnEscritorio(documentoDe(dibujarSeccion(galeriaCon(3, "mosaico"))));

    expect(celdas[0]).toMatchObject({ ancho: 2, alto: 2 });
    expect(celdas.slice(1)).toEqual([
      { columna: celdas[1]!.columna, ancho: 1, fila: 1, alto: 1 },
      { columna: celdas[1]!.columna, ancho: 1, fila: 2, alto: 1 },
    ]);
  });

  it("la tira no escucha el scroll y sus botones usan caret-left y caret-right", () => {
    const codigo = archivosDelCatalogo(join(RAIZ_DEL_PAQUETE, "src/catalogo/galeria"))
      .filter((archivo) => /Tira/.test(archivo))
      .map((archivo) => readFileSync(archivo, "utf8"))
      .join("\n");
    expect(codigo).toContain("scrollBy");
    expect(codigo).not.toMatch(/addEventListener\(\s*["']scroll/);
    expect(codigo).not.toMatch(/onScroll/);

    const documento = documentoDe(dibujarSeccion({ ...seccionesDeMuestra.galeria, variante: "tira" } as SeccionDeGaleria));
    const botones = [...documento.querySelectorAll("button")];
    expect(botones.map((boton) => boton.querySelector("i")?.getAttribute("class"))).toEqual(["ph ph-caret-left", "ph ph-caret-right"]);
  });

  it("la pista de la tira tiene nombre: el título de la sección o, sin título, el nombre de la sección en el panel", () => {
    const conTitulo = documentoDe(dibujarSeccion({ ...seccionesDeMuestra.galeria, variante: "tira" } as SeccionDeGaleria));
    const sinTitulo = documentoDe(dibujarSeccion({ ...seccionesMinimas.galeria, variante: "tira" } as SeccionDeGaleria));
    expect(seccionesMinimas.galeria.titulo).toBeNull();

    const pista = conTitulo.querySelector(".galeria-tira-pista")!;
    expect(pista.getAttribute("role")).toBe("region");
    expect(conTitulo.getElementById(pista.getAttribute("aria-labelledby")!)?.textContent).toBe(seccionesDeMuestra.galeria.titulo);
    const sinNombre = sinTitulo.querySelector(".galeria-tira-pista")!;
    expect(sinNombre.getAttribute("role")).toBe("region");
    expect(sinNombre.getAttribute("aria-label")).toBe(ETIQUETAS_DE_TIPO.galeria);
  });

  for (const variante of VARIANTES.galeria) {
    it(`las leyendas van fuera de la foto (${variante})`, () => {
      const seccion = { ...seccionesDeMuestra.galeria, variante } as SeccionDeGaleria;
      const documento = documentoDe(dibujarSeccion(seccion));
      const leyendas = [...documento.querySelectorAll("figcaption")];

      expect(leyendas.map((leyenda) => leyenda.textContent)).toEqual(seccion.fotos.flatMap((foto) => (foto.leyenda === null ? [] : [foto.leyenda])));
      for (const leyenda of leyendas) {
        // Hermana de la foto en su figura, nunca adentro del contenedor de la foto ni encima de ella.
        const figura = leyenda.parentElement!;
        expect(figura.tagName).toBe("FIGURE");
        const foto = figura.querySelector("[data-foto]");
        expect(foto).not.toBeNull();
        expect(foto!.parentElement).toBe(figura);
        expect(foto!.contains(leyenda)).toBe(false);
        expect(leyenda.getAttribute("style") ?? "").not.toMatch(/position:\s*absolute/);
      }
    });

    it(`sin fotos, las siluetas alternan la superficie y el acento suave para que la grilla se lea (${variante})`, () => {
      const documento = documentoDe(dibujarSeccion({ ...seccionesSinFotos.galeria, variante } as SeccionDeGaleria));
      const fondos = [...documento.querySelectorAll("[data-foto] > div[aria-hidden]")].map((silueta) => (silueta.getAttribute("style") ?? "").match(/background:([^;]+)/)?.[1]);

      expect(fondos.length).toBe(seccionesSinFotos.galeria.fotos.length);
      expect(new Set(fondos.filter((_, i) => i % 2 === 0)).size).toBe(1);
      expect(new Set(fondos.filter((_, i) => i % 2 === 1)).size).toBe(1);
      expect(fondos[0]).not.toBe(fondos[1]);
      expect(fondos[1]).toBe("var(--superficie)");
    });

    it(`las fotos de la galería cargan cuando se acercan, en una caja que ya tiene su tamaño (${variante})`, () => {
      const documento = documentoDe(dibujarSeccion({ ...seccionesDeMuestra.galeria, variante } as SeccionDeGaleria));
      const fotos = [...documento.querySelectorAll("img")];

      expect(fotos.length).toBe(seccionesDeMuestra.galeria.fotos.length);
      for (const foto of fotos) {
        expect(foto.getAttribute("loading")).toBe("lazy");
        expect(foto.getAttribute("style")).toContain("object-fit:cover");
      }
    });

    it(`un archivo que ya no está sale de la galería sin dejar su lugar vacío (${variante})`, () => {
      const fotos = seccionesDeMuestra.galeria.fotos.map((foto, i) => (i === 1 ? { ...foto, imagen: { url: "", textoAlternativo: "" } } : foto));
      const documento = documentoDe(dibujarSeccion({ ...seccionesDeMuestra.galeria, variante, fotos } as SeccionDeGaleria));

      expect(documento.querySelectorAll("figure").length).toBe(fotos.length - 1);
      expect(documento.querySelectorAll("img").length).toBe(fotos.length - 1);
    });
  }
});

function archivosDelCatalogo(carpeta: string): string[] {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) => {
    const ruta = join(carpeta, entrada.name);
    if (entrada.isDirectory()) return archivosDelCatalogo(ruta);
    return /\.tsx?$/.test(entrada.name) ? [ruta] : [];
  });
}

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
