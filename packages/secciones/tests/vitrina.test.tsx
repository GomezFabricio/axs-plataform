// @vitest-environment happy-dom
import { ETIQUETAS_DE_LOS_FILTROS } from "@axs/cms-client/claves";
import { SeccionDeCatalogoSchema, type Ajustes, type Producto, type SeccionDeCatalogo } from "@axs/cms-client";
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO } from "../src";
import { textoDelContador } from "../src/catalogo/vitrina/Vitrina";
import { ESTILO_DE_LA_FICHA_DE_LA_VITRINA } from "../src/catalogo/vitrina/ficha.css";
import { ESTILO_DE_LA_VITRINA } from "../src/catalogo/vitrina/vitrina.css";

/**
 * El catálogo en la variante «vitrina» (tarea 10 del rediseño de los sitios, la sección «Los perfumes» de la maqueta
 * `direccion-a-v5.html`): la grilla con su tarjeta y la celda de ayuda. Lo del servidor se mira con el HTML
 * estático; lo que pasa al tocar (filtrar, el primer puntero), hidratando en happy-dom. La ficha que abre cada tarjeta es de la
 * tarea 11: acá la tarjeta es solo el enlace a `#perfume/<ancla>`.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SITIO = contenidoDeDecants;
const AJUSTES: Ajustes = SITIO.ajustes;
const MUESTRA = SITIO.secciones.find((seccion): seccion is SeccionDeCatalogo => seccion.tipo === "catalogo")!;
const Vitrina = REGISTRO_DE_CATALOGO.catalogo!.vitrina!;

/** La foto del decant de un perfume de prueba: una dirección que no se repite, así se la busca en el HTML. */
function fotoDelDecant(producto: Producto): NonNullable<Producto["imagenDelDecant"]> {
  return { url: `/decants/${producto.ancla}-decant.webp`, textoAlternativo: `El decant de ${producto.nombre}` };
}

/** El catálogo de muestra de decants, con la foto del decant en cada perfume y los cambios pedidos. */
function vitrina(cambios: Partial<SeccionDeCatalogo> = {}): SeccionDeCatalogo {
  const seccion = structuredClone(MUESTRA);
  return { ...seccion, productos: seccion.productos.map((producto) => ({ ...producto, imagenDelDecant: fotoDelDecant(producto) })), ...cambios };
}

function documentoDe(html: string): Document {
  const documento = document.implementation.createHTMLDocument("");
  documento.body.innerHTML = html;
  return documento;
}

function servidor(seccion: SeccionDeCatalogo, ajustes: Ajustes = AJUSTES): Document {
  return documentoDe(renderToStaticMarkup(<Vitrina seccion={seccion} ajustes={ajustes} />));
}

const raices: Root[] = [];
afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
});

/** La vitrina como la manda el servidor, hidratada. */
async function hidratar(seccion: SeccionDeCatalogo, ajustes: Ajustes = AJUSTES): Promise<HTMLElement> {
  const elemento = (
    <ProveedorDeMovimiento estilo="suave">
      <Vitrina seccion={seccion} ajustes={ajustes} />
    </ProveedorDeMovimiento>
  );
  const contenedor = document.createElement("div");
  contenedor.innerHTML = renderToString(elemento);
  document.body.append(contenedor);
  await act(async () => {
    raices.push(hydrateRoot(contenedor, elemento));
  });
  return contenedor;
}

async function tocar(elemento: Element): Promise<void> {
  await act(async () => (elemento as HTMLElement).click());
}

/** El puntero entra en un elemento: React arma su `pointerenter` con el `pointerover` que sube desde ahí. */
async function apuntar(elemento: Element, tipo: "mouse" | "touch"): Promise<void> {
  await act(async () => {
    elemento.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: tipo }));
  });
}

function nombresVisibles(raiz: ParentNode): string[] {
  return [...raiz.querySelectorAll("[data-producto] h3")].map((nombre) => nombre.textContent ?? "");
}

function chip(raiz: ParentNode, texto: string): HTMLButtonElement {
  const boton = [...raiz.querySelectorAll<HTMLButtonElement>("[data-filtros] button")].find((candidato) => candidato.textContent === texto);
  if (!boton) throw new Error(`No hay un filtro «${texto}»`);
  return boton;
}

describe("la vitrina, desde el servidor", () => {
  it("cada tarjeta es un solo enlace a la ficha de su perfume", () => {
    const seccion = vitrina();
    const documento = servidor(seccion);
    const tarjetas = [...documento.querySelectorAll("[data-producto]")];

    expect(tarjetas.length).toBe(seccion.productos.length);
    tarjetas.forEach((tarjeta, i) => {
      const producto = seccion.productos[i]!;
      const enfocables = tarjeta.querySelectorAll("a, button, input, select, textarea, [tabindex]");
      expect(enfocables.length, producto.nombre).toBe(1);
      const enlace = enfocables[0]!;
      expect(enlace.tagName).toBe("A");
      // El ancla es la del contrato (G4): la vitrina no la calcula.
      expect(enlace.getAttribute("href")).toBe(`#perfume/${producto.ancla}`);
      // Su nombre lo arman la casa y el nombre del perfume, que están en la tarjeta: ningún texto del componente.
      const nombre = (enlace.getAttribute("aria-labelledby") ?? "").split(" ").map((id) => documento.getElementById(id)?.textContent);
      expect(nombre).toEqual([producto.casa, producto.nombre]);
      // «Ver la ficha» se ve, pero no es otro enlace ni se lee dos veces.
      const ver = tarjeta.querySelector("[data-ver-la-ficha]");
      expect(ver?.textContent).toBe(seccion.textos.verLaFicha);
      expect(ver?.getAttribute("aria-hidden")).toBe("true");
    });
  });

  it("un ancla que el CMS desambiguó llega tal cual al enlace", () => {
    const seccion = vitrina();
    seccion.productos[1] = { ...seccion.productos[1]!, ancla: `${seccion.productos[1]!.ancla}-2` };

    const enlaces = [...servidor(seccion).querySelectorAll("[data-producto] a")].map((enlace) => enlace.getAttribute("href"));
    expect(enlaces[1]).toBe(`#perfume/${seccion.productos[1]!.ancla}`);
  });

  it("la foto del decant no está en la grilla del HTML hasta el primer puntero", () => {
    const seccion = vitrina();
    // La ficha de cada perfume, que el servidor deja al final de la sección para quien no tiene JavaScript (tarea 11), sí la tiene,
    // en diferido y escondida: lo que se mira acá es la tarjeta.
    const html = servidor(seccion).querySelector("[data-grilla]")!.innerHTML;

    for (const producto of seccion.productos) expect(html).not.toContain(producto.imagenDelDecant!.url);
    // La foto 1 sí: es lo que se ve.
    for (const producto of seccion.productos) expect(html).toContain(producto.imagen!.url);
  });

  it("una foto 1 ilustrativa lleva la leyenda fuera de la foto, si el sitio escribió el texto", () => {
    const seccion = vitrina();
    seccion.productos[0] = { ...seccion.productos[0]!, imagenIlustrativa: true };
    const conTexto: Ajustes = { ...AJUSTES, textosDeFotos: { ilustrativa: "Imagen ilustrativa", ilustrativaDetalle: "" } };

    const tarjeta = servidor(seccion, conTexto).querySelector("[data-producto]")!;
    const leyenda = tarjeta.querySelector("[data-leyenda-ilustrativa]");
    expect(leyenda?.textContent).toBe("Imagen ilustrativa");
    // Debajo de la caja de la foto y fuera de ella, nunca encima de la imagen.
    expect(leyenda!.closest("[data-foto]")).toBeNull();
    expect(tarjeta.querySelector("[data-foto]")!.nextElementSibling).toBe(leyenda);
    // Las demás no son ilustrativas: no llevan leyenda.
    expect(servidor(seccion, conTexto).querySelector("[data-grilla]")!.querySelectorAll("[data-leyenda-ilustrativa]").length).toBe(1);
  });

  it("sin el texto de la leyenda (decants, D8) una foto ilustrativa no lleva leyenda", () => {
    const seccion = vitrina();
    seccion.productos[0] = { ...seccion.productos[0]!, imagenIlustrativa: true };

    expect(AJUSTES.textosDeFotos.ilustrativa).toBe("");
    expect(servidor(seccion).querySelector("[data-leyenda-ilustrativa]")).toBeNull();
  });

  it("aunque los perfumes tengan número de botella y la sección el texto de la etiqueta, la vitrina no dibuja ninguna etiqueta ni número (D29)", () => {
    const seccion = vitrina();
    seccion.productos = seccion.productos.map((producto, posicion) => ({ ...producto, numeroDeBotella: `B${String(posicion + 1).padStart(2, "0")}` }));
    seccion.textos = { ...seccion.textos, etiquetaLeyenda: "Así va el número en la etiqueta de tu decant." };

    const documento = servidor(seccion);

    expect(documento.querySelector("[data-etiqueta-del-decant]")).toBeNull();
    expect(documento.querySelector("figcaption")).toBeNull();
    expect(documento.body.textContent).not.toMatch(/B\d\d|Así va el número/);
  });

  it("los filtros son fichas: «Todos» y un grupo por fila con su nombre a la vista", () => {
    const seccion = vitrina();
    const documento = servidor(seccion);
    const filtros = documento.querySelector("[data-filtros]")!;

    expect(filtros.querySelector("button")!.textContent).toBe(seccion.textos.todos);
    expect(filtros.querySelector("button")!.getAttribute("aria-pressed")).toBe("true");
    const grupos = [...filtros.querySelectorAll('[role="group"]')];
    expect(grupos.length).toBe(seccion.gruposDeFiltros.length);
    grupos.forEach((grupo, i) => {
      // El nombre del grupo se ve y es lo que lo nombra para el lector.
      const nombre = documento.getElementById(grupo.getAttribute("aria-labelledby") ?? "");
      expect(nombre?.textContent).toBe(ETIQUETAS_DE_LOS_FILTROS[seccion.gruposDeFiltros[i]!]);
      expect(grupo.contains(nombre)).toBe(true);
      expect([...grupo.querySelectorAll("button")].every((boton) => boton.getAttribute("aria-pressed") === "false")).toBe(true);
    });
  });

  it("sin ayuda no hay celda", () => {
    expect(servidor(vitrina({ ayuda: null })).querySelector("[data-ayuda]")).toBeNull();
  });

  it("con ayuda, la celda va al final de la grilla con su título, su texto y el botón de WhatsApp de la sección", () => {
    const seccion = vitrina();
    const grilla = servidor(seccion).querySelector("[data-grilla]")!;
    const ayuda = grilla.lastElementChild!;

    expect(ayuda.hasAttribute("data-ayuda")).toBe(true);
    expect(ayuda.textContent).toContain(seccion.ayuda!.titulo);
    expect(ayuda.textContent).toContain(seccion.ayuda!.texto);
    const boton = ayuda.querySelector("a[data-boton-de-accion]")!;
    expect(boton.textContent).toBe(seccion.ayuda!.boton);
    expect(boton.getAttribute("href")).toContain(`wa.me/${AJUSTES.datosDeContacto.whatsapp}`);
    // `soloWhatsApp` (tarea 8): el botón que lleva a WhatsApp lleva su logo.
    expect(boton.querySelector(".ph-whatsapp-logo")).not.toBeNull();
  });

  it("la vitrina se ve entera sin JavaScript: nombres, notas y precios", () => {
    const seccion = vitrina();
    const documento = servidor(seccion);
    const tarjetas = [...documento.querySelectorAll("[data-producto]")];

    expect(nombresVisibles(documento)).toEqual(seccion.productos.map((producto) => producto.nombre));
    tarjetas.forEach((tarjeta, i) => {
      const producto = seccion.productos[i]!;
      expect(tarjeta.textContent).toContain(producto.casa);
      expect(tarjeta.querySelector("[data-notas-simples]")?.textContent).toBe(new Intl.ListFormat("es-AR", { type: "conjunction" }).format(producto.notasSimples));
      const monto = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(
        producto.presentaciones[0]!.precio.monto!,
      );
      expect(tarjeta.querySelector("[data-cifra] [data-precio-monto]")?.textContent).toBe(monto);
      expect(tarjeta.textContent).toContain(producto.presentaciones[0]!.etiqueta);
    });
    // Nada de lo que se ve arranca escondido: ni opacidad 0 en línea ni `hidden`.
    expect(documento.querySelector('[style*="opacity:0"], [hidden]')).toBeNull();
  });

  it("la vitrina mide 1232 px de contenido, el contenedor de 1360 de la maqueta v5 menos sus márgenes", () => {
    const contenedor = [...servidor(vitrina()).querySelectorAll("section [style]")].find((elemento) => /max-width/.test(elemento.getAttribute("style") ?? ""));

    expect((contenedor?.getAttribute("style") ?? "").replace(/\s+/g, "")).toContain("max-width:1232px");
  });

  it("toda foto de una tarjeta carga en diferido: la vitrina nunca abre la página (I1 de la revisión)", () => {
    const fotos = [...servidor(vitrina()).querySelectorAll("[data-producto] [data-foto] img")];

    expect(fotos.length).toBe(MUESTRA.productos.length);
    for (const foto of fotos) expect(foto.getAttribute("loading")).toBe("lazy");
  });

  it("el contador es una región viva que ya está en el HTML del servidor, con la cantidad en el texto del CMS", () => {
    const seccion = vitrina();
    const region = servidor(seccion).querySelector("[data-filtros] [data-contador]")!;

    expect(region).not.toBeNull();
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.getAttribute("role")).toBe("status");
    expect(region.textContent).toBe(seccion.textos.contador.replace("{n}", String(seccion.productos.length)));
    // Ningún texto del componente: la cantidad se pone donde el cliente escribió {n}.
    const otra = servidor({ ...seccion, textos: { ...seccion.textos, contador: "Hay {n} para probar" } }).querySelector("[data-contador]");
    expect(otra?.textContent).toBe(`Hay ${seccion.productos.length} para probar`);
  });

  it("el singular también pone la cantidad donde el cliente escribió {n} (m-a de la revisión de la tarea 10)", () => {
    const { textos } = vitrina();

    expect(textoDelContador({ ...textos, contadorDeUno: "Se ve {n} perfume" }, 1)).toBe("Se ve 1 perfume");
    expect(textoDelContador({ ...textos, contadorDeUno: "Queda {n}: {n} para probar" }, 1)).toBe("Queda 1: 1 para probar");
    // Sin el marcador, el texto tal cual (el de partida, «Se ve 1 perfume»).
    expect(textoDelContador(textos, 1)).toBe(textos.contadorDeUno);
  });

  it("sin productos no se dibuja", () => {
    expect(renderToStaticMarkup(<Vitrina seccion={vitrina({ productos: [] })} ajustes={AJUSTES} />)).toBe("");
  });
});

/** La hoja sin comentarios y sin los bloques que abren con `inicio` (con sus llaves balanceadas): lo que vale fuera de ellos. */
function sinLosBloques(hoja: string, inicio: string): string {
  let resto = hoja.replace(/\/\*[\s\S]*?\*\//g, "");
  for (let desde = resto.indexOf(inicio); desde !== -1; desde = resto.indexOf(inicio)) {
    let profundidad = 0;
    let fin = resto.indexOf("{", desde);
    for (; fin < resto.length; fin++) {
      if (resto[fin] === "{") profundidad++;
      if (resto[fin] === "}" && --profundidad === 0) break;
    }
    resto = resto.slice(0, desde) + resto.slice(fin + 1);
  }
  return resto;
}

describe("la dirección de la ficha y los filtros según la sección (molde de comercios, diseño 5.2)", () => {
  afterEach(() => {
    history.replaceState(null, "", "/");
  });

  /** Lo que nombra una dirección en el HTML: los `href` y los `id`. */
  function direcciones(documento: ParentNode): string[] {
    return [...documento.querySelectorAll("[href], [id]")].flatMap((elemento) => [elemento.getAttribute("href"), elemento.getAttribute("id")]).filter((valor): valor is string => valor !== null);
  }

  it("con el prefijo #producto/ la tarjeta lleva a #producto/<ancla> y la ficha se abre con esa dirección", async () => {
    const seccion = vitrina({ prefijoDeLaFicha: "#producto/" });
    const documento = servidor(seccion);

    seccion.productos.forEach((producto) => {
      expect(documento.querySelector(`[data-producto="${producto.id}"] a`)?.getAttribute("href"), producto.nombre).toBe(`#producto/${producto.ancla}`);
      // La ficha sin JavaScript lleva la misma dirección como id, así `:target` la muestra.
      expect(documento.getElementById(`producto/${producto.ancla}`)?.hasAttribute("data-ficha-sin-js"), producto.nombre).toBe(true);
    });
    expect(direcciones(documento).filter((valor) => valor.includes("perfume/"))).toEqual([]);

    // Con JavaScript, la dirección abre la ficha al entrar, y tocar otra tarjeta la escribe con el mismo prefijo.
    const [primero, segundo] = seccion.productos;
    history.replaceState(null, "", `/#producto/${primero!.ancla}`);
    const contenedor = await hidratar(seccion);
    const dialogo = document.querySelector<HTMLDialogElement>("dialog[open]");
    expect(dialogo).not.toBeNull();
    expect(document.getElementById(dialogo!.getAttribute("aria-labelledby") ?? "")?.textContent).toBe(primero!.nombre);
    await tocar(dialogo!.querySelector("button[data-cerrar]")!);
    expect(location.hash).toBe("");
    await tocar(contenedor.querySelector(`[data-producto="${segundo!.id}"] a`)!);
    expect(location.hash).toBe(`#producto/${segundo!.ancla}`);
    // Una dirección de perfume no es la de ninguna ficha de esta sección: no abre nada y no se toca.
    await tocar(document.querySelector("dialog[open] button[data-cerrar]")!);
    await act(async () => {
      history.pushState(null, "", `#perfume/${primero!.ancla}`);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(document.querySelector("dialog[open]")).toBeNull();
    expect(location.hash).toBe(`#perfume/${primero!.ancla}`);
  });

  it("sin prefijo, #perfume/ como siempre", async () => {
    const { prefijoDeLaFicha: _prefijo, ...deAntes } = vitrina();
    const seccion = SeccionDeCatalogoSchema.parse(deAntes);
    const documento = servidor(seccion);

    for (const producto of seccion.productos) {
      expect(documento.querySelector(`[data-producto="${producto.id}"] a`)?.getAttribute("href"), producto.nombre).toBe(`#perfume/${producto.ancla}`);
      expect(documento.getElementById(`perfume/${producto.ancla}`)?.hasAttribute("data-ficha-sin-js"), producto.nombre).toBe(true);
    }
    const producto = seccion.productos[1]!;
    history.replaceState(null, "", `/#perfume/${producto.ancla}`);
    await hidratar(seccion);
    expect(document.getElementById(document.querySelector("dialog[open]")?.getAttribute("aria-labelledby") ?? "")?.textContent).toBe(producto.nombre);
  });

  it("los grupos de filtros se llaman como dice la sección", () => {
    const productos = vitrina().productos.map((producto, i) => ({ ...producto, categoria: ["Remeras", "Calzado", "Accesorios"][i % 3]!, casa: i % 2 === 0 ? "Costanera" : "Norte" }));
    const documento = servidor(vitrina({ productos, gruposDeFiltros: ["categoria", "casa"], etiquetasDeLosFiltros: { categoria: "Categoría", casa: "Marca" } }));

    const grupos = [...documento.querySelectorAll('[data-filtros] [role="group"]')];
    expect(grupos.map((grupo) => documento.getElementById(grupo.getAttribute("aria-labelledby") ?? "")?.textContent)).toEqual(["Categoría", "Marca"]);
  });

  it("una tarjeta y una ficha de un producto sin marca y con una sola opción sin nombre no dejan nada vacío", () => {
    const [base] = vitrina().productos;
    const remera = { ...base!, casa: "", notasSimples: [], presentaciones: [{ etiqueta: "", precio: { monto: 18500, desde: false, promocional: null, promocionHasta: null } }] };
    const documento = servidor(vitrina({ productos: [remera], mensajeDeConsulta: "Hola, quiero consultar por {producto} ({presentacion})." }));

    const vacios = [...documento.querySelectorAll("p, span, h2, h3, label")].filter((elemento) => elemento.children.length === 0 && (elemento.textContent ?? "").trim() === "");
    expect(vacios.map((elemento) => elemento.outerHTML)).toEqual([]);
    const enlace = documento.querySelector("[data-producto] a")!;
    expect((enlace.getAttribute("aria-labelledby") ?? "").split(" ").map((id) => documento.getElementById(id)?.textContent)).toEqual([remera.nombre]);
    expect(documento.querySelector(".vitrina-tarjeta-presentacion")).toBeNull();
    expect(documento.querySelector("[data-precio]")).not.toBeNull();
    expect(documento.querySelector("[data-mensaje]")?.textContent).toContain(`«Hola, quiero consultar por ${remera.nombre}.»`);
  });
});

describe("la tarjeta y la ficha no comparten clases (tarea 17)", () => {
  /** Las clases que tiene el HTML de un elemento y de todo lo que lleva adentro. */
  function clasesDe(raiz: Element): Set<string> {
    const clases = new Set<string>();
    for (const elemento of [raiz, ...raiz.querySelectorAll("[class]")]) for (const clase of elemento.classList) clases.add(clase);
    return clases;
  }
  const tieneReglas = (hoja: string, clase: string) => new RegExp(`\\.${clase}(?![-\\w])`).test(hoja);

  it("ninguna clase de la tarjeta tiene reglas en la hoja de la ficha: la presentación de la tarjeta no sale con el borde de una opción", () => {
    const tarjeta = servidor(vitrina()).querySelector(".vitrina-tarjeta")!;
    const pisadas = [...clasesDe(tarjeta)].filter((clase) => tieneReglas(ESTILO_DE_LA_FICHA_DE_LA_VITRINA, clase));

    expect(pisadas).toEqual([]);
  });

  it("ninguna clase de la ficha tiene reglas en la hoja de la tarjeta", () => {
    const ficha = servidor(vitrina()).querySelector("article[id^='perfume/']")!;
    const pisadas = [...clasesDe(ficha)].filter((clase) => tieneReglas(ESTILO_DE_LA_VITRINA, clase));

    expect(pisadas).toEqual([]);
  });
});

describe("la hoja de la vitrina (menores de la revisión)", () => {
  it("todo «:hover» vive dentro de «@media (hover: hover)»: con el dedo no queda pegado", () => {
    expect(ESTILO_DE_LA_VITRINA).toContain("@media (hover: hover)");
    expect(sinLosBloques(ESTILO_DE_LA_VITRINA, "@media (hover: hover)")).not.toContain(":hover");
  });

  it("sin «:has()» el enlace conserva su anillo: lo quita solo la regla que lo muda a la foto, dentro de «@supports selector(:has(*))»", () => {
    const fuera = sinLosBloques(ESTILO_DE_LA_VITRINA, "@supports selector(:has(*))");

    expect(fuera).not.toContain(":has(");
    expect(fuera).toMatch(/\.vitrina-enlace:focus-visible \{\s*outline: 2px solid var\(--acento-texto\);/);
    expect(fuera).not.toMatch(/\.vitrina-enlace:focus-visible \{\s*outline: none/);
    expect(ESTILO_DE_LA_VITRINA).toMatch(/@supports selector\(:has\(\*\)\) \{\s*\.vitrina-enlace:focus-visible \{\s*outline: none;/);
  });
});

describe("la vitrina en el navegador", () => {
  it("los filtros filtran y Todos suelta todo; sin resultados se ve el estado vacío", async () => {
    const seccion = vitrina();
    const contenedor = await hidratar(seccion);
    const todos = seccion.productos.map((producto) => producto.nombre);
    const casa = seccion.productos[0]!.casa;

    await tocar(chip(contenedor, casa));
    expect(nombresVisibles(contenedor)).toEqual(seccion.productos.filter((producto) => producto.casa === casa).map((producto) => producto.nombre));
    expect(chip(contenedor, casa).getAttribute("aria-pressed")).toBe("true");
    expect(chip(contenedor, seccion.textos.todos).getAttribute("aria-pressed")).toBe("false");

    // Un valor de otro grupo se combina con la casa.
    await tocar(chip(contenedor, "Verano"));
    const deCasaYVerano = seccion.productos.filter((producto) => producto.casa === casa && producto.paraCuando.estaciones.some(({ clave }) => clave === "verano"));
    expect(nombresVisibles(contenedor)).toEqual(deCasaYVerano.map((producto) => producto.nombre));
    expect(deCasaYVerano.length).toBe(0);
    // Sin resultados lo dice la misma región viva del contador, debajo de los filtros y antes de la grilla, donde queda la ayuda.
    const region = contenedor.querySelector("[data-contador]")!;
    expect(region.textContent).toBe(seccion.textos.sinResultados);
    expect(region.compareDocumentPosition(contenedor.querySelector("[data-grilla]")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await tocar(chip(contenedor, seccion.textos.todos));
    expect(nombresVisibles(contenedor)).toEqual(todos);
    expect(contenedor.querySelector("[data-contador]")?.textContent).toBe(`Se ven ${todos.length} perfumes`);
    expect([...contenedor.querySelectorAll('[data-filtros] [role="group"] button')].every((boton) => boton.getAttribute("aria-pressed") === "false")).toBe(true);
  });

  it("el contador es una sola región que no cambia de nodo: dice la cantidad, el singular con uno y «Sin resultados» con ninguno", async () => {
    const seccion = vitrina();
    const contenedor = await hidratar(seccion);
    const region = contenedor.querySelector("[data-contador]")!;
    const zahir = seccion.productos.filter((producto) => producto.casa === "Casa Zahir");

    await tocar(chip(contenedor, "Casa Zahir"));
    expect(contenedor.querySelector("[data-contador]")).toBe(region);
    expect(region.textContent).toBe(`Se ven ${zahir.length} perfumes`);

    await tocar(chip(contenedor, "Primavera"));
    expect(nombresVisibles(contenedor)).toHaveLength(1);
    expect(contenedor.querySelector("[data-contador]")).toBe(region);
    expect(region.textContent).toBe(seccion.textos.contadorDeUno);

    await tocar(chip(contenedor, "Verano"));
    expect(contenedor.querySelector("[data-contador]")).toBe(region);
    expect(region.textContent).toBe(seccion.textos.sinResultados);
    expect(contenedor.querySelectorAll('[aria-live], [role="status"]').length).toBe(1);
  });

  it("al hidratar, la región del contador no cambia: no anuncia nada al abrir la página", async () => {
    const seccion = vitrina();
    const elemento = (
      <ProveedorDeMovimiento estilo="suave">
        <Vitrina seccion={seccion} ajustes={AJUSTES} />
      </ProveedorDeMovimiento>
    );
    const contenedor = document.createElement("div");
    contenedor.innerHTML = renderToString(elemento);
    document.body.append(contenedor);
    const region = contenedor.querySelector("[data-contador]")!;
    const cambios: MutationRecord[] = [];
    const observador = new MutationObserver((registros) => cambios.push(...registros));
    observador.observe(region, { childList: true, characterData: true, subtree: true, attributes: true });

    await act(async () => {
      raices.push(hydrateRoot(contenedor, elemento));
    });
    cambios.push(...observador.takeRecords());
    observador.disconnect();

    expect(contenedor.querySelector("[data-contador]")).toBe(region);
    expect(cambios).toEqual([]);
  });

  it("la foto del decant se baja la primera vez que entra el puntero, una sola vez, y no con el dedo", async () => {
    const seccion = vitrina();
    const contenedor = await hidratar(seccion);
    const [primera, segunda] = [...contenedor.querySelectorAll("[data-producto] article")];
    const urlDe = (i: number) => seccion.productos[i]!.imagenDelDecant!.url;
    const fotosDelDecant = (tarjeta: Element) => tarjeta.querySelectorAll(`img[src="${urlDe([...contenedor.querySelectorAll("[data-producto] article")].indexOf(tarjeta))}"]`).length;

    await apuntar(segunda!, "touch");
    expect(fotosDelDecant(segunda!)).toBe(0);

    await apuntar(primera!, "mouse");
    expect(fotosDelDecant(primera!)).toBe(1);
    // Queda adentro de la caja de la foto, sin nombre para el lector (la foto 1 ya dice qué perfume es).
    const decant = primera!.querySelector(`img[src="${urlDe(0)}"]`)!;
    expect(decant.closest("[data-foto]")).not.toBeNull();
    expect(decant.getAttribute("alt")).toBe("");
    await apuntar(primera!, "mouse");
    expect(fotosDelDecant(primera!)).toBe(1);
    // Las demás no se bajaron.
    expect(contenedor.querySelectorAll('[data-foto] img[src*="-decant.webp"]').length).toBe(1);
  });

  it("sin foto del decant, el puntero no suma nada", async () => {
    const seccion = vitrina();
    seccion.productos = seccion.productos.map((producto) => ({ ...producto, imagenDelDecant: null }));
    const contenedor = await hidratar(seccion);
    const tarjeta = contenedor.querySelector("[data-producto] article")!;

    await apuntar(tarjeta, "mouse");
    expect(tarjeta.querySelectorAll("img").length).toBe(1);
  });
});
