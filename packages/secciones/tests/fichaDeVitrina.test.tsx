// @vitest-environment happy-dom
import { SeccionDeCatalogoSchema, type Ajustes, type Producto, type SeccionDeCatalogo } from "@axs/cms-client";
import { contenidoDeDecants } from "@axs/cms-client/fixtures";
import { act, type ReactNode } from "react";
import { createRoot, hydrateRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO } from "../src";
import { FichaDeVitrina } from "../src/catalogo/vitrina/FichaDeVitrina";
import { ESTILO_DE_LA_FICHA_DE_LA_VITRINA, MAXIMO_DE_PRESENTACIONES } from "../src/catalogo/vitrina/ficha.css";

/**
 * La ficha de la vitrina (tarea 11 del rediseño de los sitios, la ficha de `direccion-a-v5.html`): las dos fotos, la casa, el nombre, las
 * notas simples, la pirámide olfativa entera, para cuándo, la botella en uso, las presentaciones como opciones y un solo «Consultar» con
 * la elegida. Tiene dirección (`#perfume/<ancla>`, DP9): sin JavaScript cada ficha está en la página y la muestra `:target`; con
 * JavaScript es un `<dialog>` que abre la tarjeta, la dirección o un `hashchange` (la pasarela, DP15), y que se cierra limpiando la
 * dirección y devolviendo el foco. Lo del servidor se mira con el HTML estático; lo que pasa al tocar, hidratando en happy-dom (que no
 * traduce Escape en `cancel` ni corre las animaciones: eso lo mira `vitrinaEnElNavegador.test.tsx` y, de verdad, las capturas).
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SITIO = contenidoDeDecants;
const AJUSTES: Ajustes = SITIO.ajustes;
const MUESTRA = SITIO.secciones.find((seccion): seccion is SeccionDeCatalogo => seccion.tipo === "catalogo")!;
const Vitrina = REGISTRO_DE_CATALOGO.catalogo!.vitrina!;
const CON_TEXTOS: Ajustes = {
  ...AJUSTES,
  textosDeFotos: { ilustrativa: "Imagen ilustrativa", ilustrativaDetalle: "Todavía no tenemos la foto de esta botella." },
};

/** La sección de muestra, con la foto del decant en cada perfume. */
function vitrina(cambios: Partial<SeccionDeCatalogo> = {}): SeccionDeCatalogo {
  const seccion = structuredClone(MUESTRA);
  return {
    ...seccion,
    productos: seccion.productos.map((producto) => ({ ...producto, imagenDelDecant: { url: `/decants/${producto.ancla}-decant.webp`, textoAlternativo: `El decant de ${producto.nombre}` } })),
    ...cambios,
  };
}

/** El primer perfume de la muestra (con número de botella, tres capas y frasco), con los cambios pedidos. */
function perfume(cambios: Partial<Producto> = {}): Producto {
  return { ...vitrina().productos[0]!, ...cambios };
}

function documentoDe(html: string): Document {
  const documento = document.implementation.createHTMLDocument("");
  documento.body.innerHTML = html;
  return documento;
}

/** La ficha sola, como la dibuja el servidor (la de una página sin JavaScript). */
function ficha(producto: Producto, ajustes: Ajustes = AJUSTES, seccion: SeccionDeCatalogo = vitrina()): Element {
  return documentoDe(renderToStaticMarkup(<FichaDeVitrina producto={producto} seccion={seccion} ajustes={ajustes} id="f" interactiva={false} />)).querySelector("[data-ficha]")!;
}

function textoDe(elemento: Element | null): string {
  return (elemento?.textContent ?? "").replace(/\s+/g, " ").trim();
}

const raices: Root[] = [];

beforeEach(() => {
  history.replaceState(null, "", "/");
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
  history.replaceState(null, "", "/");
});

/** La vitrina como la manda el servidor, hidratada. */
async function hidratar(seccion: SeccionDeCatalogo = vitrina()): Promise<HTMLElement> {
  const elemento = (
    <ProveedorDeMovimiento estilo="suave">
      <Vitrina seccion={seccion} ajustes={AJUSTES} />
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

async function montar(contenido: ReactNode): Promise<HTMLElement> {
  const contenedor = document.createElement("div");
  document.body.append(contenedor);
  const raiz = createRoot(contenedor);
  raices.push(raiz);
  await act(async () => raiz.render(contenido));
  return contenedor;
}

async function tocar(elemento: Element): Promise<void> {
  await act(async () => (elemento as HTMLElement).click());
}

/** La dirección cambia como cuando se toca «Ver la ficha» en la pasarela o se escribe a mano: un `hashchange`. */
async function irA(hash: string): Promise<void> {
  await act(async () => {
    history.pushState(null, "", hash === "" ? "/" : hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

function dialogoAbierto(): HTMLDialogElement | null {
  return document.querySelector<HTMLDialogElement>("dialog[open]");
}

function nombreDelDialogo(): string {
  const dialogo = dialogoAbierto();
  return textoDe(document.getElementById(dialogo?.getAttribute("aria-labelledby") ?? ""));
}

function tarjeta(contenedor: HTMLElement, producto: Producto): HTMLAnchorElement {
  return contenedor.querySelector<HTMLAnchorElement>(`[data-producto="${producto.id}"] a`)!;
}

function capas(raiz: Element): Array<{ capa: string | null; notas: string[] }> {
  return [...raiz.querySelectorAll("[data-capa]")].map((capa) => ({
    capa: capa.getAttribute("data-capa"),
    notas: [...capa.querySelectorAll("[data-nota]")].map((nota) => textoDe(nota)),
  }));
}

describe("lo que dice la ficha", () => {
  it("la casa, el nombre y las notas simples, y la pirámide con sus tres capas en orden, cada una con su nombre y su cuándo", () => {
    const producto = perfume({ notas: { salida: "Pimienta negra, Bergamota", corazon: "Cuero, Salvia", fondo: "Pachulí, Haba tonka, Ámbar" } });
    const raiz = ficha(producto);
    const { textos } = vitrina();

    expect(textoDe(raiz.querySelector("[data-casa]"))).toBe(producto.casa);
    expect(textoDe(raiz.querySelector("[data-nombre]"))).toBe(producto.nombre);
    expect(textoDe(raiz.querySelector("[data-notas-simples]"))).toBe(new Intl.ListFormat("es-AR", { type: "conjunction" }).format(producto.notasSimples));
    const piramide = raiz.querySelector("[data-piramide]")!;
    expect(textoDe(piramide.querySelector("[data-rotulo]"))).toBe(textos.piramide);
    expect(capas(piramide)).toEqual([
      { capa: "salida", notas: ["Pimienta negra", "Bergamota"] },
      { capa: "corazon", notas: ["Cuero", "Salvia"] },
      { capa: "fondo", notas: ["Pachulí", "Haba tonka", "Ámbar"] },
    ]);
    const [salida, corazon, fondo] = [...piramide.querySelectorAll("[data-capa]")];
    expect(textoDe(salida!.querySelector("[data-nombre-de-la-capa]"))).toBe(`${textos.salida} ${textos.salidaCuando}`);
    expect(textoDe(corazon!.querySelector("[data-nombre-de-la-capa]"))).toBe(`${textos.corazon} ${textos.corazonCuando}`);
    expect(textoDe(fondo!.querySelector("[data-nombre-de-la-capa]"))).toBe(`${textos.fondo} ${textos.fondoCuando}`);
  });

  it("ninguna parte de la ficha lleva la clase de las fichas de los filtros (`vitrina-ficha`), que les pone borde", () => {
    const raiz = ficha(perfume());

    expect(raiz.classList.contains("vitrina-ficha")).toBe(false);
    expect(raiz.querySelector(".vitrina-ficha")).toBeNull();
    expect(ESTILO_DE_LA_FICHA_DE_LA_VITRINA).not.toMatch(/\.vitrina-ficha(?![-\w])/);
  });

  it("una nota con ícono lo lleva escondido del lector; las demás, sin ícono", () => {
    const raiz = ficha(perfume({ notas: { salida: "Bergamota, Ciruela", corazon: null, fondo: null } }));
    const [bergamota, ciruela] = [...raiz.querySelectorAll("[data-nota]")];

    const icono = bergamota!.querySelector("i")!;
    expect(icono.className).toContain("ph-orange-slice");
    expect(icono.getAttribute("aria-hidden")).toBe("true");
    expect(ciruela!.querySelector("i")).toBeNull();
  });

  it("las notas escritas a mano con otra forma se ven una vez cada una (foco 1)", () => {
    const raiz = ficha(perfume({ notas: { salida: "Manzana,, canela ,", corazon: "manzana, Manzana", fondo: "Vainilla" } }));

    expect(capas(raiz)).toEqual([
      { capa: "salida", notas: ["Manzana", "canela"] },
      { capa: "corazon", notas: ["manzana"] },
      { capa: "fondo", notas: ["Vainilla"] },
    ]);
  });

  it("una capa vacía no se dibuja", () => {
    const raiz = ficha(perfume({ notas: { salida: "Bergamota", corazon: " , ", fondo: "Ámbar" } }));

    expect(capas(raiz).map(({ capa }) => capa)).toEqual(["salida", "fondo"]);
  });

  it("sin ninguna no hay rótulo ni fuente", () => {
    const { textos } = vitrina();
    const seccion = vitrina({ textos: { ...textos, fuenteDeLaPiramide: "Pirámide según Fragrantica." } });
    const raiz = ficha(perfume({ notas: { salida: null, corazon: "", fondo: " ,, " } }), AJUSTES, seccion);

    expect(raiz.querySelector("[data-piramide]")).toBeNull();
    expect(raiz.textContent).not.toContain(textos.piramide);
    expect(raiz.textContent).not.toContain("Pirámide según Fragrantica.");
  });

  it("la fuente de la pirámide va debajo si el sitio la escribió, y vacía no se ve", () => {
    const { textos } = vitrina();
    const conFuente = ficha(perfume(), AJUSTES, vitrina({ textos: { ...textos, fuenteDeLaPiramide: "Pirámide según Fragrantica." } }));

    expect(textoDe(conFuente.querySelector("[data-piramide] [data-fuente]"))).toBe("Pirámide según Fragrantica.");
    expect(textos.fuenteDeLaPiramide).toBe("");
    expect(ficha(perfume()).querySelector("[data-fuente]")).toBeNull();
    expect(ficha(perfume()).querySelector("[data-piramide]")).not.toBeNull();
  });

  it("para cuándo, con su rótulo", () => {
    const producto = perfume();
    const fila = ficha(producto).querySelector("[data-para-cuando]")!;

    expect(textoDe(fila.querySelector("[data-rotulo]"))).toBe(vitrina().textos.paraCuando);
    expect(textoDe(fila.querySelector("[data-valor]"))).toBe(producto.paraCuando.frase);
  });

  it("sin número de botella no hay Botella en uso", () => {
    const { textos } = vitrina();
    const raiz = ficha(perfume({ numeroDeBotella: null }));

    expect(raiz.querySelector("[data-botella]")).toBeNull();
    expect(raiz.textContent).not.toContain(textos.botellaEnUso);
    expect(raiz.textContent).not.toContain(textos.botellaAyuda);
    expect(ficha(perfume({ numeroDeBotella: "  " })).querySelector("[data-botella]")).toBeNull();
  });

  it("con número, el número y la ayuda", () => {
    const { textos } = vitrina();
    const botella = ficha(perfume({ numeroDeBotella: "B07" })).querySelector("[data-botella]")!;

    expect(textoDe(botella.querySelector("[data-rotulo]"))).toBe(textos.botellaEnUso);
    // El número va aparte y es una cifra: cómo se ve lo decide el sitio (DP11, L4 del preflight).
    const numero = botella.querySelector("[data-numero]")!;
    expect(textoDe(numero)).toBe("B07");
    expect(numero.hasAttribute("data-cifra")).toBe(true);
    expect(textoDe(botella.querySelector("[data-ayuda-de-la-botella]"))).toBe(textos.botellaAyuda);
    // Sin la ayuda escrita, solo el número.
    const sinAyuda = ficha(perfume({ numeroDeBotella: "B07" }), AJUSTES, vitrina({ textos: { ...textos, botellaAyuda: " " } })).querySelector("[data-botella]")!;
    expect(sinAyuda.querySelector("[data-ayuda-de-la-botella]")).toBeNull();
    expect(textoDe(sinAyuda.querySelector("[data-numero]"))).toBe("B07");
  });

  it("las presentaciones son un grupo de opciones con su precio, la primera elegida", () => {
    const producto = perfume();
    const grupo = ficha(producto).querySelector("fieldset")!;

    expect(textoDe(grupo.querySelector("legend"))).toBe(vitrina().textos.presentacion);
    const opciones = [...grupo.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(opciones.length).toBe(producto.presentaciones.length);
    expect(opciones.map((opcion) => opcion.hasAttribute("checked"))).toEqual(producto.presentaciones.map((_, i) => i === 0));
    expect(new Set(opciones.map((opcion) => opcion.name)).size).toBe(1);
    const etiquetas = [...grupo.querySelectorAll("label")];
    etiquetas.forEach((etiqueta, i) => {
      expect(etiqueta.textContent).toContain(producto.presentaciones[i]!.etiqueta);
      expect(etiqueta.querySelector("[data-cifra] [data-precio-monto]")).not.toBeNull();
    });
  });

  it("con foto del decant ilustrativa, dos leyendas y un solo detalle", () => {
    const producto = perfume({ imagenIlustrativa: true, imagenDelDecantIlustrativa: true });
    const raiz = ficha(producto, CON_TEXTOS);
    const fotos = [...raiz.querySelectorAll("[data-foto-de-la-ficha]")];

    expect(fotos.length).toBe(2);
    expect(fotos[0]!.querySelector("img")?.getAttribute("src")).toBe(producto.imagen!.url);
    expect(fotos[1]!.querySelector("img")?.getAttribute("src")).toBe(producto.imagenDelDecant!.url);
    // Una leyenda debajo de cada foto, fuera de su caja, y el detalle una sola vez, debajo de las dos.
    for (const foto of fotos) {
      const leyenda = foto.querySelector("[data-leyenda-ilustrativa]")!;
      expect(textoDe(leyenda)).toBe("Imagen ilustrativa");
      expect(leyenda.closest("[data-pozo]")).toBeNull();
    }
    const detalles = [...raiz.querySelectorAll("[data-detalle-ilustrativo]")];
    expect(detalles.map(textoDe)).toEqual(["Todavía no tenemos la foto de esta botella."]);
    expect(detalles[0]!.closest("[data-foto-de-la-ficha]")).toBeNull();
    expect(raiz.textContent!.split("Todavía no tenemos").length).toBe(2);
  });

  it("solo la foto del decant ilustrativa: una leyenda, la suya, y el detalle", () => {
    const raiz = ficha(perfume({ imagenIlustrativa: false, imagenDelDecantIlustrativa: true }), CON_TEXTOS);
    const fotos = [...raiz.querySelectorAll("[data-foto-de-la-ficha]")];

    expect(fotos[0]!.querySelector("[data-leyenda-ilustrativa]")).toBeNull();
    expect(fotos[1]!.querySelector("[data-leyenda-ilustrativa]")).not.toBeNull();
    expect(raiz.querySelectorAll("[data-detalle-ilustrativo]").length).toBe(1);
  });

  it("sin los textos de las fotos (decants, D8) no hay leyenda ni detalle, aunque las dos sean ilustrativas", () => {
    expect(AJUSTES.textosDeFotos).toEqual({ ilustrativa: "", ilustrativaDetalle: "" });
    const raiz = ficha(perfume({ imagenIlustrativa: true, imagenDelDecantIlustrativa: true }));

    expect(raiz.querySelector("[data-leyenda-ilustrativa]")).toBeNull();
    expect(raiz.querySelector("[data-detalle-ilustrativo]")).toBeNull();
  });

  it("sin foto del decant, una sola foto", () => {
    expect(ficha(perfume({ imagenDelDecant: null })).querySelectorAll("[data-foto-de-la-ficha]").length).toBe(1);
  });

  it("sin JavaScript, la consulta de cada presentación está lista y la hoja muestra la de la elegida", () => {
    const producto = perfume();
    const raiz = ficha(producto);
    const consultas = [...raiz.querySelectorAll("[data-consulta-de]")];

    expect(consultas.map((consulta) => consulta.getAttribute("data-consulta-de"))).toEqual(producto.presentaciones.map((_, i) => String(i)));
    consultas.forEach((consulta, i) => {
      const mensaje = `Hola, vi el sitio y quiero consultar por el ${producto.nombre} de ${producto.casa}, ${producto.presentaciones[i]!.etiqueta}.`;
      expect(consulta.querySelector("a[data-boton-de-accion]")?.getAttribute("href")).toBe(`https://wa.me/${AJUSTES.datosDeContacto.whatsapp}?text=${encodeURIComponent(mensaje)}`);
      expect(textoDe(consulta.querySelector("[data-mensaje]"))).toBe(`${vitrina().textos.mensajeQueSeAbre} «${mensaje}»`);
    });
    // La hoja deja ver solo la de la opción marcada: la primera, hasta que se marque otra.
    expect(ESTILO_DE_LA_FICHA_DE_LA_VITRINA).toContain('[data-sin-js] [data-consulta-de]:not([data-consulta-de="0"])');
    for (let i = 0; i < 6; i++) {
      expect(ESTILO_DE_LA_FICHA_DE_LA_VITRINA).toContain(`[data-sin-js]:has([data-presentacion="${i}"]:checked) [data-consulta-de="${i}"]`);
    }
  });

  it("la hoja tiene una regla por cada presentación que el contrato deja tener a un perfume", () => {
    const producto = perfume();
    const conPresentaciones = (cantidad: number) =>
      SeccionDeCatalogoSchema.shape.productos.element.safeParse({ ...producto, presentaciones: Array.from({ length: cantidad }, () => producto.presentaciones[0]!) }).success;

    expect(conPresentaciones(MAXIMO_DE_PRESENTACIONES)).toBe(true);
    expect(conPresentaciones(MAXIMO_DE_PRESENTACIONES + 1)).toBe(false);
  });

  it("con una acción que no es WhatsApp, el botón lleva a ella y no se anuncia ningún mensaje", () => {
    const seccion = vitrina({ accion: { tipo: "seccion", destino: "faq" } });
    const raiz = ficha(perfume(), AJUSTES, seccion);

    expect(raiz.querySelector("[data-consulta-de] a[data-boton-de-accion]")?.getAttribute("href")).toBe("#faq");
    expect(raiz.querySelector("[data-mensaje]")).toBeNull();
  });

  it("elegir 10 ml cambia el botón y el mensaje: Hola, vi el sitio y quiero consultar por el 9pm de Afnan, decant de 10 ml.", async () => {
    const producto = perfume({ nombre: "9pm", casa: "Afnan" });
    const contenedor = await montar(<FichaDeVitrina producto={producto} seccion={vitrina()} ajustes={AJUSTES} id="f" interactiva />);
    const boton = () => contenedor.querySelectorAll<HTMLAnchorElement>("a[data-boton-de-accion]");
    const mensaje = (texto: string) => `https://wa.me/${AJUSTES.datosDeContacto.whatsapp}?text=${encodeURIComponent(texto)}`;

    // Un solo botón de consulta, con la primera presentación.
    expect(boton().length).toBe(1);
    expect(boton()[0]!.getAttribute("href")).toBe(mensaje("Hola, vi el sitio y quiero consultar por el 9pm de Afnan, decant de 5 ml."));

    const diez = [...contenedor.querySelectorAll("label")].find((etiqueta) => etiqueta.textContent?.includes("decant de 10 ml"))!.querySelector("input")!;
    await tocar(diez);

    expect(boton().length).toBe(1);
    expect(boton()[0]!.getAttribute("href")).toBe(mensaje("Hola, vi el sitio y quiero consultar por el 9pm de Afnan, decant de 10 ml."));
    expect(textoDe(contenedor.querySelector("[data-mensaje]"))).toBe(`${vitrina().textos.mensajeQueSeAbre} «Hola, vi el sitio y quiero consultar por el 9pm de Afnan, decant de 10 ml.»`);
    expect(diez.checked).toBe(true);
  });
});

describe("la ficha sin JavaScript", () => {
  it("sin JavaScript cada ficha está en la página y se ve con :target", () => {
    const seccion = vitrina();
    const documento = documentoDe(renderToStaticMarkup(<Vitrina seccion={seccion} ajustes={AJUSTES} />));
    const vitrinaEnLaPagina = documento.querySelector("section")!;

    // El servidor no marca JavaScript: la regla de `:target` vale.
    expect(vitrinaEnLaPagina.hasAttribute("data-con-js")).toBe(false);
    for (const producto of seccion.productos) {
      const articulo = documento.getElementById(`perfume/${producto.ancla}`)!;
      expect(articulo, producto.nombre).not.toBeNull();
      expect(articulo.tagName).toBe("ARTICLE");
      expect(articulo.hasAttribute("data-ficha-sin-js")).toBe(true);
      // Al final de la sección, fuera de la grilla, nombrada por el nombre del perfume.
      expect(vitrinaEnLaPagina.contains(articulo)).toBe(true);
      expect(articulo.closest("[data-grilla]")).toBeNull();
      expect(textoDe(documento.getElementById(articulo.getAttribute("aria-labelledby") ?? ""))).toBe(producto.nombre);
      // El enlace de cerrar lleva a la sección, con el nombre que le da el CMS.
      const cerrar = articulo.querySelector<HTMLAnchorElement>("a[data-cerrar]")!;
      expect(cerrar.getAttribute("href")).toBe("#catalogo");
      expect(cerrar.getAttribute("aria-label")).toBe(seccion.textos.cerrar);
      // Sus fotos no se bajan mientras la ficha no se ve.
      for (const foto of articulo.querySelectorAll("img")) expect(foto.getAttribute("loading")).toBe("lazy");
    }
    // Escondidas por la hoja, sin `hidden` (la hoja base de Tailwind lo hace `!important` en una capa: `:target` no podría mostrarlas).
    expect(documento.querySelector("[data-ficha-sin-js][hidden]")).toBeNull();
    expect(ESTILO_DE_LA_FICHA_DE_LA_VITRINA).toMatch(/\.vitrina-ficha-sin-js \{\s*display: none;/);
    expect(ESTILO_DE_LA_FICHA_DE_LA_VITRINA).toMatch(/\.vitrina:not\(\[data-con-js\]\) \.vitrina-ficha-sin-js:target \{\s*display: grid;/);
    // Las ids de las fichas no se repiten con las de la grilla.
    const ids = [...documento.querySelectorAll("[id]")].map((elemento) => elemento.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("con JavaScript la sección lo marca y la regla de :target deja de valer", async () => {
    const contenedor = await hidratar();

    expect(contenedor.querySelector("section")!.hasAttribute("data-con-js")).toBe(true);
  });
});

describe("la dirección de la ficha", () => {
  it("abrir escribe la dirección sin sumar al historial y cerrar la limpia", async () => {
    const seccion = vitrina();
    const contenedor = await hidratar(seccion);
    const producto = seccion.productos[2]!;
    const largo = history.length;

    await tocar(tarjeta(contenedor, producto));

    expect(dialogoAbierto()).not.toBeNull();
    expect(nombreDelDialogo()).toBe(producto.nombre);
    expect(location.hash).toBe(`#perfume/${producto.ancla}`);
    expect(history.length).toBe(largo);

    await tocar(dialogoAbierto()!.querySelector("button[data-cerrar]")!);

    expect(dialogoAbierto()).toBeNull();
    expect(location.hash).toBe("");
    expect(location.pathname).toBe("/");
    expect(history.length).toBe(largo);
  });

  it("el foco vuelve a la tarjeta", async () => {
    const seccion = vitrina();
    const contenedor = await hidratar(seccion);
    const enlace = tarjeta(contenedor, seccion.productos[3]!);

    await act(async () => enlace.focus());
    await tocar(enlace);
    expect(dialogoAbierto()).not.toBeNull();
    // El navegador pone el foco en la ficha al abrirla (happy-dom no lo hace: se lo pone el test).
    const cerrar = dialogoAbierto()!.querySelector<HTMLButtonElement>("button[data-cerrar]")!;
    await act(async () => cerrar.focus());
    expect(document.activeElement).toBe(cerrar);
    await tocar(cerrar);

    expect(document.activeElement).toBe(enlace);
  });

  it("si el foco no quedó en la tarjeta al tocarla (Safari no enfoca un enlace con el clic), vuelve igual a ella", async () => {
    const seccion = vitrina();
    const contenedor = await hidratar(seccion);
    const enlace = tarjeta(contenedor, seccion.productos[1]!);

    await tocar(enlace);
    expect(document.activeElement).not.toBe(enlace);
    await act(async () => {
      dialogoAbierto()!.dispatchEvent(new Event("cancel", { cancelable: true }));
    });

    expect(dialogoAbierto()).toBeNull();
    expect(document.activeElement).toBe(enlace);
  });

  it("abierta desde el «Ver la ficha» de la pasarela, el foco vuelve a ese enlace y no a la tarjeta", async () => {
    const seccion = vitrina();
    const producto = seccion.productos[5]!;
    const contenedor = await hidratar(seccion);
    // La pasarela va antes que la vitrina en la página, con un enlace a la misma ficha (DP15).
    const deLaPasarela = document.createElement("a");
    deLaPasarela.href = `#perfume/${producto.ancla}`;
    deLaPasarela.addEventListener("click", (evento) => evento.preventDefault());
    document.body.prepend(deLaPasarela);

    // El clic (o Enter) en el enlace y el cambio de dirección que trae; el navegador no le deja el foco.
    await tocar(deLaPasarela);
    await irA(`#perfume/${producto.ancla}`);
    expect(nombreDelDialogo()).toBe(producto.nombre);
    await tocar(dialogoAbierto()!.querySelector("button[data-cerrar]")!);

    expect(document.activeElement).toBe(deLaPasarela);
    expect(document.activeElement).not.toBe(tarjeta(contenedor, producto));
  });

  it("#perfume/<ancla> de un inactivo o inventada no abre nada, no lanza y limpia la dirección", async () => {
    const seccion = vitrina();
    // Khamrah Waha está inactivo: el CMS no lo manda y la vitrina no lo conoce.
    expect(seccion.productos.some((producto) => producto.ancla === "lattafa-khamrah-waha")).toBe(false);
    const errores: unknown[] = [];
    const alFallar = (evento: ErrorEvent) => errores.push(evento.error);
    window.addEventListener("error", alFallar);

    history.replaceState(null, "", "/?pagina=1#perfume/lattafa-khamrah-waha");
    const contenedor = await hidratar(seccion);
    expect(dialogoAbierto()).toBeNull();
    expect(location.hash).toBe("");
    expect(location.search).toBe("?pagina=1");

    for (const hash of ["#perfume/un-perfume-inventado", "#perfume/", "#perfume/%E0%A4%A"]) {
      await irA(hash);
      expect(dialogoAbierto(), hash).toBeNull();
      expect(location.hash, hash).toBe("");
    }
    window.removeEventListener("error", alFallar);
    expect(errores).toEqual([]);
    // La vitrina sigue andando: una tarjeta abre su ficha.
    await tocar(tarjeta(contenedor, seccion.productos[0]!));
    expect(nombreDelDialogo()).toBe(seccion.productos[0]!.nombre);
  });

  it("una dirección que no es de una ficha no se toca", async () => {
    await hidratar();
    await irA("#preguntas");

    expect(dialogoAbierto()).toBeNull();
    expect(location.hash).toBe("#preguntas");
  });

  it("la de uno escondido por el filtro abre su ficha", async () => {
    const seccion = vitrina();
    const contenedor = await hidratar(seccion);
    const casa = seccion.productos[0]!.casa;
    const chip = [...contenedor.querySelectorAll<HTMLButtonElement>("[data-filtros] button")].find((boton) => boton.textContent === casa)!;
    await tocar(chip);
    const escondido = seccion.productos.find((producto) => producto.casa !== casa)!;
    expect(contenedor.querySelector(`[data-producto="${escondido.id}"]`)).toBeNull();

    await irA(`#perfume/${escondido.ancla}`);

    expect(nombreDelDialogo()).toBe(escondido.nombre);
  });

  it("un perfume más allá de los primeros 12 también abre su ficha", async () => {
    const base = vitrina();
    const productos = Array.from({ length: 14 }, (_, i) => ({ ...base.productos[i % base.productos.length]!, id: 500 + i, nombre: `Perfume ${i}`, ancla: `perfume-${i}` }));
    const contenedor = await hidratar(vitrina({ productos }));
    expect(contenedor.querySelector('[data-producto="513"]')).toBeNull();

    await irA("#perfume/perfume-13");

    expect(nombreDelDialogo()).toBe("Perfume 13");
  });

  it("cerrar la que abrió el enlace de la pasarela vuelve atrás: no deja una entrada muerta en el historial (m1 de la revisión)", async () => {
    const seccion = vitrina();
    await hidratar(seccion);
    // Lo que hace el navegador con «atrás»: vuelve a la entrada de antes (sin la ficha) y avisa con un `hashchange`.
    const atras = vi.spyOn(history, "back").mockImplementation(() => {
      history.replaceState(null, "", "/");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    const reemplazos = vi.spyOn(history, "replaceState");

    // El enlace de la pasarela suma una entrada (`#perfume/<ancla>`) y trae el `hashchange`.
    await irA(`#perfume/${seccion.productos[2]!.ancla}`);
    expect(dialogoAbierto()).not.toBeNull();
    const antes = reemplazos.mock.calls.length;
    await tocar(dialogoAbierto()!.querySelector("button[data-cerrar]")!);

    expect(atras).toHaveBeenCalledTimes(1);
    // La entrada de la ficha no se reescribe: se vuelve a la de antes.
    expect(reemplazos.mock.calls.length - antes).toBe(1);
    expect(dialogoAbierto()).toBeNull();
    expect(location.hash).toBe("");
  });

  it("cerrar la que abrió la tarjeta o la dirección al entrar limpia la dirección sin volver atrás (atrás saldría del sitio)", async () => {
    const seccion = vitrina();
    history.replaceState(null, "", `/#perfume/${seccion.productos[1]!.ancla}`);
    const contenedor = await hidratar(seccion);
    const atras = vi.spyOn(history, "back").mockImplementation(() => {});
    expect(dialogoAbierto()).not.toBeNull();

    await tocar(dialogoAbierto()!.querySelector("button[data-cerrar]")!);
    expect(location.hash).toBe("");
    await tocar(tarjeta(contenedor, seccion.productos[0]!));
    await tocar(dialogoAbierto()!.querySelector("button[data-cerrar]")!);

    expect(location.hash).toBe("");
    expect(atras).not.toHaveBeenCalled();
  });

  it("el botón de atrás la cierra: la dirección que deja de nombrar un perfume cierra la ficha", async () => {
    const seccion = vitrina();
    await hidratar(seccion);
    await irA(`#perfume/${seccion.productos[4]!.ancla}`);
    expect(dialogoAbierto()).not.toBeNull();

    // Atrás: la dirección vuelve a la de antes, sin el perfume.
    await act(async () => {
      history.replaceState(null, "", "/");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });

    expect(dialogoAbierto()).toBeNull();
  });

  it("la ficha abierta se nombra con el nombre del perfume y la rueda la mueve a ella, no a la página", async () => {
    const seccion = vitrina();
    const contenedor = await hidratar(seccion);
    await tocar(tarjeta(contenedor, seccion.productos[0]!));
    const dialogo = dialogoAbierto()!;

    expect(dialogo.hasAttribute("data-lenis-prevent")).toBe(true);
    expect(nombreDelDialogo()).toBe(seccion.productos[0]!.nombre);
    // El botón de cerrar va primero: es lo que enfoca el navegador al abrirla.
    expect(dialogo.querySelector("button, a, input")?.hasAttribute("data-cerrar")).toBe(true);
    expect(dialogo.querySelector("button[data-cerrar]")?.getAttribute("aria-label")).toBe(seccion.textos.cerrar);
    // Con JavaScript, las opciones deciden un solo botón de consulta.
    expect(dialogo.querySelectorAll("a[data-boton-de-accion]").length).toBe(1);
  });
});
