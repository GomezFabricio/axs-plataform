import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GrillaDeIconos, alHacerseVisible, desplazamientoAlElegido, type PropsDeLaGrilla } from "@/panel/campos/GrillaDeIconos";
import { GrupoDePaletas, type PropsDelGrupo } from "@/panel/campos/GrupoDePaletas";
import { iconosParaElegir, paletaRetirada, paletasParaElegir, type OpcionDePaleta } from "@/panel/campos/opcionesVisuales";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";

/**
 * Cómo se ven y se nombran las paletas y los íconos que se eligen viéndolos (tarea 17b), sin navegador: un grupo de
 * radios con su leyenda, cada opción con un nombre que se lee (no solo un color o un dibujo), la elegida marcada y
 * nada que elegir en solo lectura. Los contenedores con `useField` (`ElegirPaleta`, `ElegirIcono`) solo les pasan el
 * valor del formulario: lo que se guarda lo decide el servidor (reglas 1 y 7).
 */

const TEXTOS = TEXTOS_DEL_PANEL.axs.elegir;
const PALETAS = paletasParaElegir("sabrina");
const ICONOS = iconosParaElegir();

const grupo = (cambios: Partial<PropsDelGrupo> = {}): string =>
  renderToStaticMarkup(
    createElement(GrupoDePaletas, {
      nombre: "paleta",
      obligatorio: true,
      opciones: PALETAS,
      elegida: "sabrinaRosa",
      soloLectura: false,
      alElegir: () => {},
      ...cambios,
    }),
  );

const grilla = (cambios: Partial<PropsDeLaGrilla> = {}): string =>
  renderToStaticMarkup(
    createElement(GrillaDeIconos, {
      nombre: "secciones.3.pilares.0.icono",
      leyenda: "Ícono",
      obligatorio: true,
      opciones: ICONOS,
      elegido: "heart",
      busqueda: "",
      alBuscar: () => {},
      soloLectura: false,
      deshabilitada: false,
      alElegir: () => {},
      ...cambios,
    }),
  );

const radios = (marcado: string): string[] => marcado.match(/<input[^>]*type="radio"[^>]*>/g) ?? [];
const atributo = (etiqueta: string, nombre: string): string | undefined => new RegExp(`${nombre}="([^"]*)"`).exec(etiqueta)?.[1];
const marcados = (marcado: string): string[] => radios(marcado).filter((radio) => / checked=""/.test(radio));
/** Cada `<label>` del marcado, sin las etiquetas de adentro: el texto que nombra a su radio. */
const textosDeLasEtiquetas = (marcado: string): string[] =>
  (marcado.match(/<label[^>]*>.*?<\/label>/g) ?? []).map((etiqueta) => etiqueta.replace(/<[^>]*>/g, "").trim());

describe("GrupoDePaletas", () => {
  it("es un grupo con su leyenda y su ayuda, y una opción por paleta que se nombra con su etiqueta", () => {
    const marcado = grupo();

    expect(marcado).toMatch(/^<fieldset/);
    expect(marcado).toMatch(new RegExp(`<legend[^>]*>${TEXTOS.paleta.leyenda}`));
    expect(marcado).toContain(TEXTOS.paleta.ayuda);
    expect(radios(marcado).map((radio) => atributo(radio, "value"))).toEqual(PALETAS.map((opcion) => opcion.clave));
    expect(radios(marcado).every((radio) => atributo(radio, "name") === "paleta")).toBe(true);
    expect(textosDeLasEtiquetas(marcado)).toEqual(PALETAS.map((opcion) => opcion.etiqueta));
  });

  it("marca la elegida y ninguna otra; sin valor no marca ninguna", () => {
    expect(marcados(grupo({ elegida: "sabrinaAlternativa" })).map((radio) => atributo(radio, "value"))).toEqual(["sabrinaAlternativa"]);
    expect(marcados(grupo({ elegida: null }))).toEqual([]);
  });

  it("las muestras llevan los colores de la paleta y se esconden a los lectores de pantalla", () => {
    const marcado = grupo();

    const muestras = marcado.match(/<span[^>]*class="axs-paleta__muestras"[^>]*>.*?<\/span><\/span>/g) ?? [];
    expect(muestras).toHaveLength(PALETAS.length);
    muestras.forEach((grupoDeMuestras, indice) => {
      expect(grupoDeMuestras).toContain('aria-hidden="true"');
      for (const color of PALETAS[indice]!.muestras) expect(grupoDeMuestras).toContain(`background-color:${color}`);
    });
  });

  it("sin paletas para ofrecer pide el molde y no dibuja opciones", () => {
    const marcado = grupo({ opciones: [] });

    expect(marcado).toContain(TEXTOS.paleta.sinMolde);
    expect(radios(marcado)).toEqual([]);
  });

  it("una paleta guardada que el molde ya no ofrece se ve marcada y sin poder elegirse, con el aviso", () => {
    const vieja: OpcionDePaleta = { clave: "sabrinaAlternativa", etiqueta: "Vieja", muestras: ["#111111"] };
    const marcado = grupo({ opciones: PALETAS.filter((opcion) => opcion.clave !== vieja.clave), elegida: vieja.clave, retirada: vieja });
    const deLaVieja = radios(marcado).find((radio) => atributo(radio, "value") === vieja.clave);

    expect(deLaVieja).toBeDefined();
    expect(deLaVieja).toMatch(/ checked=""/);
    expect(deLaVieja).toMatch(/ disabled=""/);
    expect(marcados(marcado)).toHaveLength(1);
    expect(textosDeLasEtiquetas(marcado)).toContain("Vieja");
    expect(marcado).toContain(TEXTOS.paleta.retirada);
    // Las que sí ofrece el molde se siguen pudiendo elegir.
    expect(radios(marcado).filter((radio) => / disabled=""/.test(radio))).toHaveLength(1);
    expect(grupo()).not.toContain(TEXTOS.paleta.retirada);
  });

  it("en solo lectura ninguna opción se puede elegir", () => {
    const todas = radios(grupo({ soloLectura: true }));

    expect(todas.length).toBe(PALETAS.length);
    expect(todas.every((radio) => / disabled=""/.test(radio))).toBe(true);
    expect(radios(grupo()).some((radio) => / disabled=""/.test(radio))).toBe(false);
  });
});

describe("GrillaDeIconos", () => {
  it("cada ícono es una opción con su glifo de Phosphor y su nombre como nombre accesible", () => {
    const marcado = grilla();

    expect(marcado).toMatch(/^<fieldset/);
    expect(marcado).toMatch(/<legend[^>]*>Ícono/);
    expect(radios(marcado).map((radio) => atributo(radio, "value"))).toEqual(ICONOS.map((opcion) => opcion.nombre));
    expect(radios(marcado).map((radio) => atributo(radio, "aria-label"))).toEqual(ICONOS.map((opcion) => opcion.etiqueta));
    for (const opcion of ICONOS) expect(marcado).toContain(`<i aria-hidden="true" class="${opcion.clase}"></i>`);
  });

  it("marca el elegido y dice con palabras cuál es", () => {
    const marcado = grilla({ elegido: "heart" });
    const corazon = ICONOS.find((opcion) => opcion.nombre === "heart")!;

    expect(marcados(marcado).map((radio) => atributo(radio, "value"))).toEqual(["heart"]);
    expect(marcado).toContain(TEXTOS.icono.elegido.replace("{{icono}}", corazon.etiqueta));
    expect(marcados(grilla({ elegido: null }))).toEqual([]);
    expect(grilla({ elegido: null })).not.toContain(TEXTOS.icono.elegido.split("{{")[0]!);
  });

  it("con más de 24 íconos lleva un buscador con su nombre; con 24 o menos, no", () => {
    expect(ICONOS.length).toBeGreaterThan(24);
    const conBuscador = grilla();
    const buscador = conBuscador.match(/<input[^>]*type="search"[^>]*>/g) ?? [];

    expect(buscador).toHaveLength(1);
    expect(atributo(buscador[0]!, "aria-label")).toBe(TEXTOS.icono.buscar);
    expect(grilla({ opciones: ICONOS.slice(0, 24) })).not.toContain('type="search"');
  });

  it("la búsqueda deja solo los que coinciden y avisa si no queda ninguno", () => {
    expect(radios(grilla({ busqueda: "camara" })).map((radio) => atributo(radio, "value"))).toEqual(["camera", "video-camera"]);

    const sinNada = grilla({ busqueda: "zzzz" });
    expect(radios(sinNada)).toEqual([]);
    expect(sinNada).toContain(TEXTOS.icono.sinResultados);
    expect(grilla()).not.toContain(TEXTOS.icono.sinResultados);
  });

  it("en solo lectura no se puede elegir ni buscar", () => {
    const marcado = grilla({ soloLectura: true });

    expect(radios(marcado).every((radio) => / disabled=""/.test(radio))).toBe(true);
    expect(marcado).not.toContain('type="search"');
  });

  it("mientras se guarda no se puede elegir, pero el buscador sigue con lo escrito", () => {
    const marcado = grilla({ deshabilitada: true, busqueda: "cora" });
    const buscador = marcado.match(/<input[^>]*type="search"[^>]*>/g) ?? [];

    expect(radios(marcado).length).toBeGreaterThan(0);
    expect(radios(marcado).every((radio) => / disabled=""/.test(radio))).toBe(true);
    expect(buscador).toHaveLength(1);
    expect(atributo(buscador[0]!, "value")).toBe("cora");
  });

  it("el aviso de la búsqueda está siempre en la página, vacío mientras hay resultados", () => {
    const estado = (marcado: string): string[] => marcado.match(/<p[^>]*role="status"[^>]*>[^<]*<\/p>/g) ?? [];

    expect(estado(grilla())).toHaveLength(1);
    expect(estado(grilla())[0]).not.toContain(TEXTOS.icono.sinResultados);
    expect(estado(grilla({ busqueda: "zzzz" }))[0]).toContain(TEXTOS.icono.sinResultados);
  });
});

describe("la grilla abre mostrando el elegido", () => {
  /** Un `ResizeObserver` de mentira: guarda la función y deja avisar a mano cuándo cambió el tamaño. */
  class ObservadorDePrueba {
    static ultimo: ObservadorDePrueba | undefined;
    desconectado = false;
    observados: unknown[] = [];
    constructor(readonly alCambiar: (entradas: Array<{ contentRect: { height: number } }>) => void) {
      ObservadorDePrueba.ultimo = this;
    }
    observe(elemento: unknown): void {
      this.observados.push(elemento);
    }
    disconnect(): void {
      this.desconectado = true;
    }
  }

  it("centra el elegido dentro de la grilla", () => {
    expect(desplazamientoAlElegido({ clientHeight: 200 }, { offsetTop: 500, offsetHeight: 52 })).toBe(426);
  });

  it("si la grilla ya se ve, actúa enseguida y no observa nada", () => {
    let veces = 0;
    alHacerseVisible({ clientHeight: 240 } as HTMLElement, () => veces++, ObservadorDePrueba as never);

    expect(veces).toBe(1);
  });

  it("si la grilla todavía no se ve (una fila plegada), actúa la primera vez que tiene alto, y nunca más", () => {
    ObservadorDePrueba.ultimo = undefined;
    const caja = { clientHeight: 0 } as HTMLElement;
    let veces = 0;
    alHacerseVisible(caja, () => veces++, ObservadorDePrueba as never);
    const observador = ObservadorDePrueba.ultimo!;

    expect(veces).toBe(0);
    expect(observador.observados).toEqual([caja]);
    observador.alCambiar([{ contentRect: { height: 0 } }]);
    expect(veces).toBe(0);
    observador.alCambiar([{ contentRect: { height: 230 } }]);
    expect(veces).toBe(1);
    expect(observador.desconectado).toBe(true);
  });

  it("al desmontarse deja de observar", () => {
    const dejar = alHacerseVisible({ clientHeight: 0 } as HTMLElement, () => {}, ObservadorDePrueba as never);
    dejar();

    expect(ObservadorDePrueba.ultimo!.desconectado).toBe(true);
  });
});

describe("paletaRetirada", () => {
  it("es la guardada cuando el molde no la ofrece; nada si la ofrece o no hay ninguna", () => {
    const soloRosa = PALETAS.filter((opcion) => opcion.clave === "sabrinaRosa");

    expect(paletaRetirada(soloRosa, "sabrinaAlternativa")).toEqual(PALETAS.find((opcion) => opcion.clave === "sabrinaAlternativa"));
    expect(paletaRetirada(PALETAS, "sabrinaRosa")).toBeNull();
    expect(paletaRetirada(PALETAS, null)).toBeNull();
    expect(paletaRetirada(PALETAS, "")).toBeNull();
  });

  it("una clave que el catálogo ya no tiene se nombra con su clave y sin muestras", () => {
    expect(paletaRetirada(PALETAS, "paletaDeOtraEpoca")).toEqual({ clave: "paletaDeOtraEpoca", etiqueta: "paletaDeOtraEpoca", muestras: [] });
  });
});
