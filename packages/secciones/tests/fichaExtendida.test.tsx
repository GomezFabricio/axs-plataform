// @vitest-environment happy-dom
import type { Ajustes, Medio, Producto, SeccionDeCatalogo } from "@axs/cms-client";
import { contenidoDeAcosta, contenidoDeDecants, seccionesDeMuestraDePerfumes } from "@axs/cms-client/fixtures";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, type ComponentProps } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { ProveedorDeMovimiento, REGISTRO_DE_CATALOGO } from "../src";
import { FichaDeProducto } from "../src/catalogo/catalogo/FichaDeProducto";
import { unirLista } from "../src/basicos/unirLista";

/**
 * La ficha del catálogo con lo que suma el sitio de decants (diseño del sitio de decants, sección 10, y el foco 4 del plan): la
 * foto de prueba 4:5 con su leyenda y «Botella B07», las notas simples en una línea, «para cuándo», la leyenda de la foto
 * ilustrativa con su detalle debajo y las presentaciones con su consulta. Lo que dibuja el servidor se prueba como HTML; el cierre
 * con Escape, hidratado (happy-dom no traduce Escape en `cancel`: el componente lo recibe como evento).
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const BASE = seccionesDeMuestraDePerfumes.catalogo;
const TEXTO_DE_LA_PRUEBA = "El decant junto a la botella de la que sale.";
const SECCION: SeccionDeCatalogo = {
  ...structuredClone(BASE),
  mensajeDeConsulta: "Hola, vi el sitio y quiero consultar por el {producto} de {casa}, {presentacion}.",
  textos: { ...BASE.textos, paraCuando: "Para cuándo", botella: "Botella {numero}", prueba: TEXTO_DE_LA_PRUEBA },
};
const AJUSTES: Ajustes = {
  ...structuredClone(contenidoDeAcosta.ajustes),
  textosDeFotos: { ilustrativa: "Imagen ilustrativa", ilustrativaDetalle: "Todavía no tenemos la foto de esta botella. Si querés verla, pedila por WhatsApp." },
};
const FOTO_DE_PRUEBA: Medio = { url: "/prueba-b07.webp", textoAlternativo: "El decant junto a la botella B07" };
const PRECIO = (monto: number) => ({ monto, desde: false, promocional: null, promocionHasta: null });

/** Un producto de la muestra con lo que se le pida, y ninguno de los datos de decants si no se pide. */
function producto(cambios: Partial<Producto> = {}): Producto {
  return {
    ...structuredClone(BASE.productos[0]!),
    notasSimples: [],
    paraCuando: { momentos: [], estaciones: [], frase: null },
    numeroDeBotella: null,
    imagenIlustrativa: false,
    imagenDePrueba: null,
    imagenDelDecant: null,
    imagenDelDecantIlustrativa: false,
    ...cambios,
  };
}

const NOCHE = { clave: "noche", etiqueta: "Noche" } as const;
const DIA = { clave: "dia", etiqueta: "Día" } as const;
const OTONO = { clave: "otono", etiqueta: "Otoño" } as const;
const INVIERNO = { clave: "invierno", etiqueta: "Invierno" } as const;

function ficha(elProducto: Producto, seccion: ComponentProps<typeof FichaDeProducto>["seccion"] = SECCION, ajustes: Ajustes = AJUSTES): HTMLElement {
  const contenedor = document.createElement("div");
  contenedor.innerHTML = renderToString(
    <ProveedorDeMovimiento estilo="sin-animacion">
      <FichaDeProducto producto={elProducto} seccion={seccion} ajustes={ajustes} alCerrar={() => undefined} />
    </ProveedorDeMovimiento>,
  );
  document.body.append(contenedor);
  return contenedor;
}

/** Las hojas de estilo se leen del archivo: React sube la de la ficha al abrirla una sola vez por documento. */
const hojaDe = (archivo: string) => readFileSync(join(process.cwd(), "src/catalogo/catalogo", archivo), "utf8");

/** La ficha sin los tres textos nuevos: así la abre una sección de destacados, que no los trae. */
const SIN_LOS_TEXTOS_NUEVOS = (() => {
  const { paraCuando: _paraCuando, botella: _botella, prueba: _prueba, ...textos } = SECCION.textos;
  return { accion: SECCION.accion, mensajeDeConsulta: SECCION.mensajeDeConsulta, textos };
})();

const raices: Root[] = [];
afterEach(() => {
  for (const raiz of raices.splice(0)) act(() => raiz.unmount());
  document.body.innerHTML = "";
});

describe("la prueba: la foto del decant junto a la botella", () => {
  it("con foto de prueba, la ficha la muestra 4:5 con su leyenda y Botella B07", () => {
    const documento = ficha(producto({ imagenDePrueba: FOTO_DE_PRUEBA, numeroDeBotella: "B07" }));
    const prueba = documento.querySelector("figure[data-prueba]")!;

    const foto = prueba.querySelector("img")!;
    expect(foto.getAttribute("src")).toBe("/prueba-b07.webp");
    expect(foto.getAttribute("alt")).toBe("El decant junto a la botella B07");
    const caja = foto.closest("[data-foto-de-prueba]")!;
    expect((caja.getAttribute("style") ?? "").replace(/\s+/g, "")).toContain("aspect-ratio:4/5");
    // La leyenda va debajo de la caja de la foto y fuera de ella, y dice las dos cosas.
    const leyenda = prueba.querySelector("figcaption")!;
    expect(caja.contains(leyenda)).toBe(false);
    expect(leyenda.textContent).toContain(TEXTO_DE_LA_PRUEBA);
    expect(leyenda.textContent).toContain("Botella B07");
    expect(caja.compareDocumentPosition(leyenda) & 4).toBeTruthy();
  });

  it("sin foto de prueba no hay prueba ni número", () => {
    const documento = ficha(producto({ imagenDePrueba: null, numeroDeBotella: "B07" }));

    expect(documento.querySelector("[data-prueba]")).toBeNull();
    expect(documento.textContent).not.toContain("B07");
    expect(documento.textContent).not.toContain(TEXTO_DE_LA_PRUEBA);
    expect(documento.textContent).not.toContain("Botella");
  });

  it("con foto de prueba y sin número, la leyenda dice solo la frase de la prueba: nunca Botella null ni Botella {numero}", () => {
    const documento = ficha(producto({ imagenDePrueba: FOTO_DE_PRUEBA, numeroDeBotella: null }));
    const leyenda = documento.querySelector("[data-prueba] figcaption")!;

    expect(leyenda.textContent).toBe(TEXTO_DE_LA_PRUEBA);
    expect(documento.textContent).not.toMatch(/Botella|null|\{numero\}/);
  });

  it("un número en blanco tampoco se dibuja", () => {
    const documento = ficha(producto({ imagenDePrueba: FOTO_DE_PRUEBA, numeroDeBotella: "  " }));

    expect(documento.querySelector("[data-prueba] figcaption")!.textContent).toBe(TEXTO_DE_LA_PRUEBA);
  });

  it("una foto de prueba cuyo archivo ya no está no deja una caja en blanco ni el número suelto", () => {
    const documento = ficha(producto({ imagenDePrueba: { ...FOTO_DE_PRUEBA, url: "" }, numeroDeBotella: "B07" }));

    expect(documento.querySelector("[data-prueba]")).toBeNull();
    expect(documento.textContent).not.toContain("B07");
  });

  it("el número se arma con el texto de la sección: cambia el texto y cambia la leyenda", () => {
    const documento = ficha(producto({ imagenDePrueba: FOTO_DE_PRUEBA, numeroDeBotella: "AB123" }), {
      ...SECCION,
      textos: { ...SECCION.textos, botella: "Frasco {numero} de la casa ({numero})" },
    });

    expect(documento.querySelector("[data-prueba] figcaption")!.textContent).toContain("Frasco AB123 de la casa (AB123)");
  });

  it("el número va dentro de la figura de la prueba, también cuando la foto 1 es ilustrativa", () => {
    const documento = ficha(producto({ imagenDePrueba: FOTO_DE_PRUEBA, numeroDeBotella: "B07", imagenIlustrativa: true }));
    const prueba = documento.querySelector("[data-prueba]")!;

    expect(prueba.textContent).toContain("B07");
    expect(prueba.querySelector("[data-leyenda-ilustrativa]")).toBeNull();
    expect(documento.querySelector("[data-foto]")!.textContent).not.toContain("B07");
  });

  it("una sección que no trae los textos de la prueba (los destacados) no la dibuja, ni da un error", () => {
    const documento = ficha(producto({ imagenDePrueba: FOTO_DE_PRUEBA, numeroDeBotella: "B07" }), SIN_LOS_TEXTOS_NUEVOS);

    expect(documento.querySelector("[data-prueba]")).toBeNull();
    expect(documento.textContent).not.toContain("B07");
  });
});

describe("para cuándo", () => {
  it("con frase, para cuándo dice la frase", () => {
    const documento = ficha(producto({ paraCuando: { momentos: [NOCHE], estaciones: [OTONO, INVIERNO], frase: "Día · oficina" } }));
    const bloque = documento.querySelector("[data-para-cuando]")!;

    expect(bloque.textContent).toContain("Para cuándo");
    expect(bloque.textContent).toContain("Día · oficina");
    expect(bloque.textContent).not.toMatch(/noche|otoño/i);
  });

  it("sin frase, Noche · otoño e invierno: los momentos y las estaciones unidos, con el punto medio dibujado por CSS", () => {
    const documento = ficha(producto({ paraCuando: { momentos: [NOCHE], estaciones: [OTONO, INVIERNO], frase: null } }));
    const valor = documento.querySelector("[data-para-cuando] [data-valor]")!;

    const partes = [...valor.querySelectorAll("[data-parte]")];
    expect(partes.map((parte) => parte.textContent)).toEqual(["noche", "otoño e invierno"]);
    // El separador es un elemento aparte, sin texto en el HTML (el punto lo pone la hoja) y fuera del árbol de accesibilidad; el texto
    // que se lee (copiar, modo lectura, sin hoja de estilos) tiene un espacio entre las partes, no «nocheotoño».
    expect(valor.textContent!.replace(/\s+/g, " ")).toBe("noche otoño e invierno");
    expect(valor.textContent).toMatch(/noche\s+otoño/);
    const separador = valor.querySelector("[data-separador]")!;
    expect(separador.textContent).toBe("");
    expect(separador.getAttribute("aria-hidden")).toBe("true");
    expect(partes[0]!.nextElementSibling).toBe(separador);
    expect(separador.nextElementSibling).toBe(partes[1]);
  });

  it("la primera letra se lee en mayúscula por CSS, y la hoja dibuja el punto medio", () => {
    const hoja = hojaDe("FichaDeProducto.tsx");

    expect(hoja).toMatch(/\[data-valor\]::first-letter\s*\{[^}]*text-transform:\s*uppercase/);
    expect(hoja).toMatch(/\[data-separador\]::before\s*\{[^}]*content:\s*"·"/);
  });

  it("dos momentos se unen con la conjunción del idioma: día y noche", () => {
    const documento = ficha(producto({ paraCuando: { momentos: [DIA, NOCHE], estaciones: [], frase: null } }));

    expect([...documento.querySelectorAll("[data-para-cuando] [data-parte]")].map((parte) => parte.textContent)).toEqual(["día y noche"]);
    expect(documento.querySelector("[data-para-cuando] [data-separador]")).toBeNull();
  });

  it("solo estaciones: sin separador suelto", () => {
    const documento = ficha(producto({ paraCuando: { momentos: [], estaciones: [OTONO, INVIERNO], frase: null } }));

    expect([...documento.querySelectorAll("[data-para-cuando] [data-parte]")].map((parte) => parte.textContent)).toEqual(["otoño e invierno"]);
    expect(documento.querySelector("[data-para-cuando] [data-separador]")).toBeNull();
  });

  it("sin datos no se dibuja, ni el rótulo", () => {
    const documento = ficha(producto());

    expect(documento.querySelector("[data-para-cuando]")).toBeNull();
    expect(documento.textContent).not.toContain("Para cuándo");
  });

  it("una frase en blanco cuenta como sin frase", () => {
    const documento = ficha(producto({ paraCuando: { momentos: [NOCHE], estaciones: [], frase: "   " } }));

    expect([...documento.querySelectorAll("[data-para-cuando] [data-parte]")].map((parte) => parte.textContent)).toEqual(["noche"]);
  });

  it("una sección que no trae el rótulo no dibuja el bloque", () => {
    const documento = ficha(producto({ paraCuando: { momentos: [NOCHE], estaciones: [], frase: "Noche" } }), SIN_LOS_TEXTOS_NUEVOS);

    expect(documento.querySelector("[data-para-cuando]")).toBeNull();
  });
});

describe("las notas simples", () => {
  it("las notas simples van en una línea: Ciruela, cacao y vainilla", () => {
    const documento = ficha(producto({ notasSimples: ["ciruela", "cacao", "vainilla"] }));
    const linea = documento.querySelector("[data-notas-simples]")!;

    expect(linea.textContent).toBe(unirLista(["ciruela", "cacao", "vainilla"]));
    expect(linea.textContent).toBe("ciruela, cacao y vainilla");
    // La mayúscula inicial es de CSS, la misma regla de la tarjeta.
    expect(linea.className).toContain("catalogo-notas");
    // Va justo después del nombre, antes de lo demás.
    expect(documento.querySelector("h2")!.nextElementSibling).toBe(linea);
  });

  it("sin notas simples no hay línea", () => {
    expect(ficha(producto()).querySelector("[data-notas-simples]")).toBeNull();
  });
});

describe("la foto 1 ilustrativa", () => {
  it("la foto 1 generada lleva la leyenda y el detalle debajo, nunca encima", () => {
    const documento = ficha(producto({ imagenIlustrativa: true }));
    const caja = documento.querySelector("[data-foto]")!;
    const leyenda = documento.querySelector("[data-leyenda-ilustrativa]")!;

    expect(leyenda.textContent).toContain("Imagen ilustrativa");
    expect(leyenda.textContent).toContain("Todavía no tenemos la foto de esta botella. Si querés verla, pedila por WhatsApp.");
    expect(caja.contains(leyenda)).toBe(false);
    expect(caja.compareDocumentPosition(leyenda) & 4).toBeTruthy();
    // Ni posicionada ni con fondo: no es una pastilla sobre la imagen.
    expect(leyenda.getAttribute("style") ?? "").not.toMatch(/position|background/);
  });

  it("con prueba, la foto 1 marcada lleva solo la leyenda corta: el detalle «no tenemos la foto» no convive con la foto real de la botella", () => {
    const documento = ficha(producto({ imagenIlustrativa: true, imagenDePrueba: FOTO_DE_PRUEBA, numeroDeBotella: "B07" }));
    const leyenda = documento.querySelector("[data-leyenda-ilustrativa]")!;

    expect(leyenda.textContent).toBe("Imagen ilustrativa");
    expect(documento.textContent).not.toContain("Todavía no tenemos la foto");
    // Sin prueba, el detalle sigue.
    expect(ficha(producto({ imagenIlustrativa: true })).textContent).toContain("Todavía no tenemos la foto");
  });

  it("en el celular las dos fotos van separadas, para que la leyenda de la foto 1 no se lea como pie de la prueba", () => {
    const hoja = hojaDe("FichaDeProducto.tsx");
    const celular = /@media \(max-width: 759px\) \{([\s\S]*)\}`;/.exec(hoja)![1]!;
    const regla = /\.catalogo-ficha-fotos\[data-con-prueba\] \{([^}]*)\}/.exec(celular)![1]!;

    expect(regla).toMatch(/gap:\s*(?!0\b)\d+px/);
  });

  it("una foto sin marcar no lleva leyenda", () => {
    expect(ficha(producto({ imagenIlustrativa: false })).querySelector("[data-leyenda-ilustrativa]")).toBeNull();
  });

  it("con los textos de decants, que vienen vacíos (D8 del rediseño), la foto 1 marcada no lleva leyenda ni aviso, con prueba o sin ella", () => {
    const deDecants: Ajustes = { ...structuredClone(AJUSTES), textosDeFotos: contenidoDeDecants.ajustes.textosDeFotos };

    for (const cambios of [{ imagenIlustrativa: true }, { imagenIlustrativa: true, imagenDePrueba: FOTO_DE_PRUEBA, numeroDeBotella: "B07" }]) {
      const documento = ficha(producto(cambios), SECCION, deDecants);

      expect(documento.querySelector("[data-leyenda-ilustrativa]")).toBeNull();
      expect(documento.querySelector(".catalogo-ficha-primera .catalogo-ficha-pie")).toBeNull();
      expect(documento.textContent).not.toContain("Imagen ilustrativa");
      expect(documento.textContent).not.toContain("Todavía no tenemos la foto");
    }
  });
});

describe("las presentaciones", () => {
  it("las presentaciones van en el orden del panel con su precio y su consulta", () => {
    const presentaciones = [
      { etiqueta: "decant de 5 ml", precio: PRECIO(6200) },
      { etiqueta: "decant de 10 ml", precio: PRECIO(10900) },
      { etiqueta: "frasco cerrado de 100 ml", precio: PRECIO(82400) },
    ];
    const elProducto = producto({ presentaciones });
    const documento = ficha(elProducto);
    const filas = [...documento.querySelectorAll("li.catalogo-presentacion")];

    expect(filas.map((fila) => fila.querySelector("span")!.textContent)).toEqual(presentaciones.map(({ etiqueta }) => etiqueta));
    expect(documento.querySelectorAll("[data-precio]").length).toBe(3);
    filas.forEach((fila, i) => {
      const mensaje = `Hola, vi el sitio y quiero consultar por el ${elProducto.nombre} de ${elProducto.casa}, ${presentaciones[i]!.etiqueta}.`;
      expect(fila.querySelector("a[data-boton-de-accion]")!.getAttribute("href")).toContain(`text=${encodeURIComponent(mensaje)}`);
    });
  });

  it("la etiqueta cargada en minúscula se lee con mayúscula inicial por CSS; la que ya empieza en mayúscula o con un número se dibuja como siempre", () => {
    const etiquetas = ["decant de 5 ml", "Decant 10 ml", "100 ml"];
    const documento = ficha(producto({ presentaciones: etiquetas.map((etiqueta) => ({ etiqueta, precio: PRECIO(1000) })) }));
    const clases = [...documento.querySelectorAll("li.catalogo-presentacion span")].filter((span) => etiquetas.includes(span.textContent ?? "")).map((span) => span.className);

    expect(clases).toEqual(["catalogo-etiqueta", "", ""]);
    expect(hojaDe("piezas.tsx")).toMatch(/\.catalogo-etiqueta::first-letter\s*\{[^}]*text-transform:\s*uppercase/);
  });
});

describe("el orden de la ficha", () => {
  it("de arriba abajo: casa, nombre, notas simples, para cuándo, descripción, notas completas y presentaciones", () => {
    const documento = ficha(
      producto({
        notasSimples: ["ciruela"],
        paraCuando: { momentos: [NOCHE], estaciones: [], frase: null },
        imagenDePrueba: FOTO_DE_PRUEBA,
        numeroDeBotella: "B07",
      }),
    );
    const orden = ["h2", "[data-notas-simples]", "[data-para-cuando]", "[data-descripcion]", "dl:not([data-para-cuando])", "ul"].map((selector) => {
      const elemento = documento.querySelector(`.catalogo-ficha-datos ${selector}`);
      if (!elemento) throw new Error(`Falta ${selector}`);
      return elemento;
    });
    orden.slice(1).forEach((elemento, i) => expect(orden[i]!.compareDocumentPosition(elemento) & 4, elemento.tagName).toBeTruthy());
    // Las fotos van en la otra columna, antes que el texto.
    const fotos = documento.querySelector(".catalogo-ficha-fotos")!;
    expect(fotos.compareDocumentPosition(documento.querySelector(".catalogo-ficha-datos")!) & 4).toBeTruthy();
    expect(fotos.querySelector("[data-prueba]")).not.toBeNull();
  });

  it("un producto sin nada de decants dibuja la ficha de siempre: sin prueba, sin para cuándo, sin leyenda, sin notas simples", () => {
    const documento = ficha(producto());

    for (const selector of ["[data-prueba]", "[data-para-cuando]", "[data-leyenda-ilustrativa]", "[data-notas-simples]"]) {
      expect(documento.querySelector(selector), selector).toBeNull();
    }
  });
});

/** Dibuja el catálogo como lo manda el servidor y lo hidrata. */
async function hidratar(productos: Producto[]): Promise<HTMLElement> {
  const Componente = REGISTRO_DE_CATALOGO.catalogo!["grilla"]!;
  const elemento = (
    <ProveedorDeMovimiento estilo="sin-animacion">
      <Componente seccion={{ ...structuredClone(SECCION), variante: "grilla", productos }} ajustes={AJUSTES} />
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

describe("Escape cierra la ficha y devuelve el foco (D47 del 4b)", () => {
  it("Escape cierra la ficha y devuelve el foco, con las dos fotos", async () => {
    const productos = [producto({ imagenDePrueba: FOTO_DE_PRUEBA, numeroDeBotella: "B07", imagenIlustrativa: true, notasSimples: ["ciruela", "cacao"] }), ...BASE.productos.slice(1, 4)].map((p) => ({ ...producto(), ...p }));
    const contenedor = await hidratar(productos);
    const abridor = contenedor.querySelector<HTMLButtonElement>("[data-producto] button[aria-haspopup='dialog']")!;

    await act(async () => abridor.focus());
    await act(async () => abridor.click());
    const dialogo = document.querySelector("dialog")!;
    expect(dialogo.open).toBe(true);
    // Las dos fotos y lo nuevo están en la ficha abierta.
    expect(dialogo.querySelectorAll(".catalogo-ficha-fotos img").length).toBe(2);
    expect(dialogo.querySelector("[data-prueba]")!.textContent).toContain("Botella B07");

    // Lo que dispara el navegador cuando se aprieta Escape.
    await act(async () => {
      dialogo.dispatchEvent(new Event("cancel", { cancelable: true }));
    });

    expect(document.querySelector("dialog[open]")).toBeNull();
    expect(document.activeElement).toBe(abridor);
  });
});
