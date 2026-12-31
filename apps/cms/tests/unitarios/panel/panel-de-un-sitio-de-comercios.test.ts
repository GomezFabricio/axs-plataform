import type { Condition, Field, GroupField, SelectField, TextField } from "payload";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MARCADOR_DE_LA_CANTIDAD, TEXTOS_DE_DATOS_DE_PERFUME, TEXTOS_DE_PARTIDA_DEL_CATALOGO } from "@axs/cms-client";
import { Sitios } from "@/collections/Sitios";
import { BLOQUES } from "@/secciones/bloques";
import { BLOQUE_CATALOGO } from "@/secciones/bloques/catalogo";
import { incumplimientosDeCadaGuardado } from "@/secciones/reglas/cadaGuardado";
import textosDeSiempre from "../../soporte/textosDelPanelDeSiempre.json";
import { panelDeUnMolde, textosDelPanel } from "../../soporte/panelSegunElMolde";
import { PALABRAS_DE_PERFUME } from "../../soporte/palabrasDePerfume";
import { sinLaRegla } from "../../soporte/sinLaRegla";

/**
 * El panel de un sitio según su molde (tarea 4 del molde de comercios, diseño 5.3, DP2, DP3 y DP5): en un sitio de comercios ningún texto
 * del panel dice una palabra de perfume y los textos que solo usan datos de perfume no se ven; los de partida de un catálogo nuevo son
 * los del molde. En perfumes, decants y marca personal el panel dice exactamente lo de siempre.
 */

/** El molde del espacio en que se arma el campo nuevo (`moldeDelSitioDelEspacio`): los tests lo eligen sin base ni sesión. */
let moldeDelEspacio: string | undefined;
vi.mock("@/panel/filtroDelEspacio", async (original) => ({
  ...(await original<typeof import("@/panel/filtroDelEspacio")>()),
  moldeDelSitioDelEspacio: async () => moldeDelEspacio,
}));

beforeEach(() => {
  moldeDelEspacio = undefined;
});

function campoNombrado<T extends Field>(campos: readonly Field[], nombre: string): T {
  const campo = campos.find((candidato) => "name" in candidato && candidato.name === nombre);
  if (!campo) throw new Error(`No hay un campo «${nombre}».`);
  return campo as T;
}

const GRUPOS = campoNombrado<SelectField>(BLOQUE_CATALOGO.fields, "gruposDeFiltros");
const TEXTOS_DEL_CATALOGO = campoNombrado<GroupField>(BLOQUE_CATALOGO.fields, "textos");

/** Un campo nuevo, como lo arma Payload al sumar una sección en el panel: con su texto o valor de partida. */
async function valorDeSalida(campo: Field): Promise<unknown> {
  const { defaultValue } = campo as { defaultValue?: unknown };
  return typeof defaultValue === "function" ? await defaultValue({ req: {}, user: null, locale: undefined }) : defaultValue;
}

async function textosDeSalida(): Promise<Record<string, unknown>> {
  return Object.fromEntries(await Promise.all(TEXTOS_DEL_CATALOGO.fields.map(async (campo) => [(campo as TextField).name, await valorDeSalida(campo)])));
}

describe("el panel de un sitio de perfumes, de decants y de marca personal", () => {
  it("el panel de un sitio de perfumes dice lo de siempre, y el de decants y el de marca personal también", () => {
    for (const molde of ["perfumes", "decants", "marcaPersonal"] as const) {
      const { secciones, ajustes } = panelDeUnMolde(molde);
      expect({ secciones, ajustes }, molde).toEqual(textosDeSiempre[molde]);
    }
  });

  it("los textos de partida de un catálogo nuevo de perfumes y de decants son los de siempre", async () => {
    for (const molde of ["perfumes", "decants", undefined]) {
      moldeDelEspacio = molde;
      const salida = await textosDeSalida();
      for (const [nombre, texto] of Object.entries(TEXTOS_DE_PARTIDA_DEL_CATALOGO)) expect(salida[nombre], `${molde} ${nombre}`).toBe(texto);
    }
  });
});

describe("el panel de un sitio de comercios", () => {
  it("el panel de un sitio de comercios no dice ninguna palabra de perfume", () => {
    const { secciones, ajustes, producto } = panelDeUnMolde("comercios");
    expect(secciones.length).toBeGreaterThan(100);
    expect(secciones.filter((texto) => PALABRAS_DE_PERFUME.test(texto))).toEqual([]);
    expect(ajustes.filter((texto) => PALABRAS_DE_PERFUME.test(texto))).toEqual([]);
    expect(producto.filter((texto) => PALABRAS_DE_PERFUME.test(texto))).toEqual([]);
  });

  it("en comercios los filtros que se ofrecen son Categoría y Marca", () => {
    // Las opciones salen en el orden de la lista de grupos; lo que importa es cuáles y cómo se llaman.
    expect(textosDelPanel([GRUPOS], { molde: "comercios" }).slice(2).sort()).toEqual(["Categoría", "Marca"]);
    expect(textosDelPanel([GRUPOS], { molde: "perfumes" }).slice(2).sort()).toEqual(["Casa", "Estación", "Familia olfativa", "Género", "Momento"]);
  });

  it("un catálogo nuevo de comercios arranca con Categoría y Marca", async () => {
    moldeDelEspacio = "comercios";
    expect(await valorDeSalida(GRUPOS)).toEqual(["categoria", "casa"]);
  });

  it("un catálogo nuevo de perfumes arranca con Género y Familia olfativa", async () => {
    for (const molde of ["perfumes", "decants", undefined]) {
      moldeDelEspacio = molde;
      expect(await valorDeSalida(GRUPOS), String(molde)).toEqual(["genero", "familia"]);
    }
  });

  it("un catálogo nuevo de comercios arranca con «Se ven {n} productos»", async () => {
    moldeDelEspacio = "comercios";
    const salida = await textosDeSalida();
    expect(salida["contador"]).toBe(`Se ven ${MARCADOR_DE_LA_CANTIDAD} productos`);
    expect(salida["contadorDeUno"]).toBe("Se ve 1 producto");
    expect(salida["presentacion"]).toBe("Opción");
    // Los que solo usan datos de perfume nacen vacíos; el resto, lo de siempre.
    for (const nombre of TEXTOS_DE_DATOS_DE_PERFUME) if (nombre in TEXTOS_DE_PARTIDA_DEL_CATALOGO) expect(salida[nombre], nombre).toBe("");
    expect(salida["verLaFicha"]).toBe(TEXTOS_DE_PARTIDA_DEL_CATALOGO.verLaFicha);
  });

  it("en comercios «Para cuándo» y la prueba no se ven, ni nada de lo que solo usan los datos de perfume", () => {
    const condicion = (nombre: string): Condition | undefined => (campoNombrado<TextField>(TEXTOS_DEL_CATALOGO.fields, nombre).admin as { condition?: Condition } | undefined)?.condition;
    const seVe = (nombre: string, molde: string, variante: string) =>
      Boolean(condicion(nombre)?.({ molde }, {}, { blockData: { variante }, operation: "update", path: [], user: null }) ?? true);

    for (const nombre of ["paraCuando", "prueba", "salida", "corazon", "fondo", "piramide", "salidaCuando", "fuenteDeLaPiramide"]) {
      for (const variante of ["grilla", "vitrina"]) {
        expect(seVe(nombre, "comercios", variante), `${nombre} en comercios, ${variante}`).toBe(false);
        expect(seVe(nombre, "perfumes", variante) && seVe(nombre, "decants", variante), `${nombre} en perfumes y decants, ${variante}`).toBe(
          variante === "vitrina" || !["piramide", "salidaCuando", "fuenteDeLaPiramide"].includes(nombre),
        );
      }
    }
    // Lo que no es de perfume sigue a la vista en comercios.
    expect(seVe("todos", "comercios", "grilla")).toBe(true);
    expect(seVe("contador", "comercios", "vitrina")).toBe(true);
  });

  it("el mensaje de consulta acepta {marca} en comercios y {casa} en perfumes y decants", () => {
    const mensaje = (molde: string) => {
      const campo = campoNombrado<TextField>(BLOQUE_CATALOGO.fields, "mensajeDeConsulta");
      return textosDelPanel([campo], { molde })[1];
    };
    expect(mensaje("comercios")).toBe("El mensaje que abre el chat de cada producto. {producto}, {marca} y {presentacion} se cambian por el nombre, la marca y la opción.");
    for (const molde of ["perfumes", "decants"]) {
      expect(mensaje(molde), molde).toBe("El mensaje que abre el chat de cada producto. {producto}, {casa} y {presentacion} se cambian por el nombre, la casa y la presentación.");
    }
  });

  it("el contador, su singular, el índice y la presentación sin precio dicen productos en comercios", () => {
    const delCatalogo = textosDelPanel([{ name: "secciones", type: "blocks", blocks: [BLOQUE_CATALOGO] }], { molde: "comercios", secciones: [{ blockType: "catalogo", variante: "vitrina" }] });
    expect(delCatalogo).toContain("Contador de productos");
    expect(delCatalogo).toContain(`Va junto a los filtros y dice cuántos productos se ven. ${MARCADOR_DE_LA_CANTIDAD} se cambia por la cantidad. Ej: Se ven ${MARCADOR_DE_LA_CANTIDAD} productos`);
    expect(delCatalogo).toContain("Contador con un solo producto");
    expect(delCatalogo).toContain("El contador cuando se ve un solo producto. Ej: Se ve 1 producto");

    const sinPrecio = campoNombrado<SelectField>(BLOQUE_CATALOGO.fields, "presentacionesSinPrecio");
    expect(textosDelPanel([sinPrecio], { molde: "comercios" })).toContain("Si no la mostrás, un producto que no tiene ninguna opción con precio tampoco se ve.");

    // La pasarela de giros no la ofrece el molde de comercios hoy, pero el texto no puede decir perfumes si un día la ofrece.
    const secciones: Field = { name: "secciones", type: "blocks", blocks: BLOQUES.filter((bloque) => bloque.slug === "pasarelaDeProductos") };
    const pasarela = (molde: string) => textosDelPanel([secciones], { molde, secciones: [{ blockType: "pasarelaDeProductos", variante: "giros" }] });
    expect(pasarela("comercios")).toContain("Nombre del índice de productos");
    expect(pasarela("decants")).toContain("Nombre del índice de perfumes");
  });
});

describe("el contador tiene que llevar {n}", () => {
  function mensajeDelContador(molde: string): string | undefined {
    const datos = { molde, secciones: [{ blockType: "catalogo", variante: "grilla", textos: { contador: "Se ven varios" } }] };
    const rechazos = sinLaRegla(incumplimientosDeCadaGuardado(datos, Sitios.fields, BLOQUES));
    return rechazos.find((rechazo) => rechazo.ruta === "secciones.0.textos.contador")?.mensaje;
  }

  it("el mensaje dice productos en comercios y perfumes en perfumes y decants", () => {
    expect(mensajeDelContador("comercios")).toBe(`Tiene que incluir ${MARCADOR_DE_LA_CANTIDAD}, el lugar donde va la cantidad de productos. Por ejemplo: Se ven ${MARCADOR_DE_LA_CANTIDAD} productos`);
    for (const molde of ["perfumes", "decants"]) {
      expect(mensajeDelContador(molde), molde).toBe(`Tiene que incluir ${MARCADOR_DE_LA_CANTIDAD}, el lugar donde va la cantidad de perfumes. Por ejemplo: Se ven ${MARCADOR_DE_LA_CANTIDAD} perfumes`);
    }
  });
});
