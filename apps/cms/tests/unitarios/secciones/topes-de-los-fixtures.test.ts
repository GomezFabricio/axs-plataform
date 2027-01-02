import type { Block } from "payload";
import { describe, expect, it } from "vitest";
import { MOLDES, TEXTOS_DE_DATOS_DE_PERFUME, TIPOS_DE_CATALOGO, TIPOS_DE_DECANTS, type Seccion } from "@axs/cms-client";
import { seccionesMaximas, seccionesMaximasDeComercios, seccionesMaximasDeDecants, seccionesMaximasDePerfumes } from "@axs/cms-client/fixtures";
import { Productos } from "@/collections/Productos";
import { BLOQUES } from "@/secciones/bloques";
import { aFormaDePayload, conTopes, type ConTope } from "../../soporte/formaDePayload";

/**
 * Los fixtures máximos de cada molde (`seccionesMaximas` de marca personal y `seccionesMaximasDePerfumes`, en
 * `@axs/cms-client`) prueban cada sección llena hasta su tope, y los topes viven en los bloques del CMS (`maxLength` y
 * `maxRows`). Este test los ata: si uno cambia y el otro no, el muestrario dejaría de probar el caso más largo (hallazgo H23
 * del escaneo previo del proyecto 4).
 */

/** Las secciones que suman los moldes de marca personal y de perfumes: sus listas tienen tope. */
const TIPOS_NUEVOS = ["portada", "galeria", "enlaces", "cifras", "propuestas", "contenidos", "catalogo", "destacados", "promociones", "local"] as const;

/**
 * Los campos que arma Axs y que el contrato lleva en otra clave: el material de la portada con giro viaja dentro de `giro`, que los
 * fixtures de los moldes llevan nulo. Su tope (60) lo mira el test de los bloques del lujo, no el del fixture máximo.
 */
const ARMADOS_POR_AXS = ["portada.material"];

/** La sección máxima de un tipo de catálogo, del molde que tiene su fixture. */
const MAXIMAS: Readonly<Record<string, Seccion>> = { ...seccionesMaximas, ...seccionesMaximasDePerfumes, ...seccionesMaximasDeDecants };

function bloqueDe(tipo: string): Block {
  const bloque = BLOQUES.find((candidato) => candidato.slug === tipo);
  if (!bloque) throw new Error(`No hay un bloque para ${tipo}`);
  return bloque;
}

async function topesDe(tipo: (typeof TIPOS_DE_CATALOGO)[number] | (typeof TIPOS_DE_DECANTS)[number]): Promise<ConTope[]> {
  const seccion = MAXIMAS[tipo];
  if (!seccion) throw new Error(`Ningún fixture máximo tiene ${tipo}`);
  const { id: _id, tipo: _tipo, ...datos } = seccion;
  return conTopes(bloqueDe(tipo).fields, await aFormaDePayload(datos, () => 1), tipo);
}

describe("los fixtures máximos y los topes de los bloques", () => {
  it("los fixtures máximos están en los topes de los bloques", async () => {
    const distintos: string[] = [];
    for (const tipo of TIPOS_DE_CATALOGO) {
      for (const tope of await topesDe(tipo)) {
        if (ARMADOS_POR_AXS.includes(tope.ruta)) continue;
        if (tope.clase === "texto") {
          // Un texto sin tope aceptaría cualquier largo en un borrador (regla 9 del proyecto 3).
          if (tope.maximo === undefined) {
            distintos.push(`${tope.ruta}: sin maxLength`);
            continue;
          }
          const largo = typeof tope.valor === "string" ? tope.valor.length : "nada";
          if (largo !== tope.maximo) distintos.push(`${tope.ruta}: ${largo} en lugar de ${tope.maximo}`);
        } else if (tope.maximo !== undefined) {
          const filas = Array.isArray(tope.filas) ? tope.filas.length : "nada";
          if (filas !== tope.maximo) distintos.push(`${tope.ruta}: ${filas} filas en lugar de ${tope.maximo}`);
        }
      }
    }

    expect(distintos).toEqual([]);
  });

  it("cada lista de las secciones nuevas tiene su tope", async () => {
    const sinTope: string[] = [];
    for (const tipo of TIPOS_NUEVOS) {
      for (const tope of await topesDe(tipo)) if (tope.clase === "lista" && tope.maximo === undefined) sinTope.push(tope.ruta);
    }

    expect(sinTope).toEqual([]);
  });

  it("el producto máximo de los fixtures de perfumes está en los topes de la colección de productos", async () => {
    // Los campos de decants (tarea 1 del sitio de decants) todavía no viajan en el contrato ni en los fixtures: se suman acá, llenos
    // hasta su tope, para que la colección no gane un tope sin que nadie lo pruebe. Cuando el fixture los traiga, esto sobra.
    const producto = {
      ...seccionesMaximasDePerfumes.catalogo.productos[0]!,
      notasSimples: [1, 2, 3].map(() => ({ nota: "n".repeat(24) })),
      paraCuando: { frase: "f".repeat(60) },
      numeroDeBotella: "B1234567",
      // La categoría es de comercios: un perfume la trae nula. Se llena acá para que el tope de la colección se pruebe con este producto
      // también; el producto máximo de comercios se prueba abajo, con los campos que ese molde muestra.
      categoria: "c".repeat(30),
    };
    const topes = conTopes(Productos.fields, await aFormaDePayload(producto, () => 1), "producto");
    const distintos = topes.flatMap((tope): string[] => {
      if (tope.clase === "texto") return typeof tope.valor === "string" && tope.valor.length === tope.maximo ? [] : [`${tope.ruta}: ${String(tope.valor)}`];
      return Array.isArray(tope.filas) && tope.filas.length === tope.maximo ? [] : [`${tope.ruta}: filas`];
    });

    expect(topes.map((tope) => tope.ruta)).toContain("producto.notas.fondo");
    expect(topes.map((tope) => tope.ruta)).toContain("producto.presentaciones.5.etiqueta");
    expect(distintos).toEqual([]);
  });

  it("los fixtures máximos de comercios: cada texto en su tope y cada lista en su maxRows, y vacíos los textos de datos de perfume", async () => {
    const distintos: string[] = [];
    const dePerfume = new Set<string>(TEXTOS_DE_DATOS_DE_PERFUME);
    const tiposDeComercios = Object.keys(seccionesMaximasDeComercios);
    expect(tiposDeComercios.sort()).toEqual(Object.keys(MOLDES.comercios.tipos).sort());
    for (const tipo of tiposDeComercios) {
      const seccion = seccionesMaximasDeComercios[tipo as keyof typeof seccionesMaximasDeComercios] as Seccion;
      const { id: _id, tipo: _tipo, ...datos } = seccion;
      for (const tope of conTopes(bloqueDe(tipo).fields, await aFormaDePayload(datos, () => 1), tipo)) {
        if (ARMADOS_POR_AXS.includes(tope.ruta)) continue;
        if (tope.clase === "texto") {
          // En un molde sin datos de perfume el contrato manda vacíos estos textos (DP3): su tope no se prueba, sí que lleguen vacíos.
          if (/\.textos\./.test(tope.ruta) && dePerfume.has(tope.ruta.split(".").pop()!)) {
            if (tope.valor !== "") distintos.push(`${tope.ruta}: tendría que ir vacío`);
          } else if (tope.maximo === undefined) distintos.push(`${tope.ruta}: sin maxLength`);
          else {
            const largo = typeof tope.valor === "string" ? tope.valor.length : "nada";
            if (largo !== tope.maximo) distintos.push(`${tope.ruta}: ${largo} en lugar de ${tope.maximo}`);
          }
        } else if (tope.maximo !== undefined) {
          const filas = Array.isArray(tope.filas) ? tope.filas.length : "nada";
          if (filas !== tope.maximo) distintos.push(`${tope.ruta}: ${filas} filas en lugar de ${tope.maximo}`);
        }
      }
    }

    expect(distintos).toEqual([]);
  });

  it("el producto máximo de los fixtures de comercios está en los topes de la colección de productos, en los campos que ese molde muestra", async () => {
    const topes = conTopes(Productos.fields, await aFormaDePayload(seccionesMaximasDeComercios.catalogo.productos[0]!, () => 1), "producto");
    const queMuestraComercios = (ruta: string) => /^producto\.(nombre|casa|categoria|descripcion|presentaciones(\.\d+\.etiqueta)?)$/.test(ruta);
    const delMolde = topes.filter((tope) => queMuestraComercios(tope.ruta));
    const distintos = delMolde.flatMap((tope): string[] => {
      if (tope.clase === "texto") return typeof tope.valor === "string" && tope.valor.length === tope.maximo ? [] : [`${tope.ruta}: ${String(tope.valor)}`];
      return Array.isArray(tope.filas) && tope.filas.length === tope.maximo ? [] : [`${tope.ruta}: filas`];
    });

    expect(delMolde.map((tope) => tope.ruta)).toEqual(
      expect.arrayContaining(["producto.nombre", "producto.casa", "producto.categoria", "producto.descripcion", "producto.presentaciones", "producto.presentaciones.5.etiqueta"]),
    );
    expect(distintos).toEqual([]);
  });

  it("las tres exclusivas de decants: cada texto de su fixture máximo está en su tope y cada lista en su maxRows", async () => {
    const distintos: string[] = [];
    const sinTope: string[] = [];
    for (const tipo of TIPOS_DE_DECANTS) {
      for (const tope of await topesDe(tipo)) {
        if (tope.clase === "texto") {
          if (tope.maximo === undefined) distintos.push(`${tope.ruta}: sin maxLength`);
          else if (tope.valor !== undefined && (typeof tope.valor !== "string" || tope.valor.length !== tope.maximo)) distintos.push(`${tope.ruta}: ${String(tope.valor).length} en lugar de ${tope.maximo}`);
          // Un texto opcional que el fixture máximo no trae no es un tope sin probar, pero ninguno de estas tres lo omite.
          else if (tope.valor === undefined) distintos.push(`${tope.ruta}: falta en el fixture máximo`);
        } else if (tope.maximo === undefined) {
          sinTope.push(tope.ruta);
        } else {
          const filas = Array.isArray(tope.filas) ? tope.filas.length : "nada";
          if (filas !== tope.maximo) distintos.push(`${tope.ruta}: ${filas} filas en lugar de ${tope.maximo}`);
        }
      }
    }

    expect(distintos).toEqual([]);
    // Los tres pasos de «Cómo pedir» tienen su tope (3), y los perfumes de un combo también.
    expect(sinTope).toEqual([]);
  });

  it("los combos del fixture máximo llevan cuatro combos de tres perfumes", async () => {
    const rutas = (await topesDe("decantsCombos")).filter((tope) => tope.clase === "lista").map((tope) => [tope.ruta, tope.maximo]);

    expect(rutas).toEqual([
      ["decantsCombos.combos", 4],
      ["decantsCombos.combos.0.productos", 3],
      ["decantsCombos.combos.1.productos", 3],
      ["decantsCombos.combos.2.productos", 3],
      ["decantsCombos.combos.3.productos", 3],
    ]);
  });

  it("los destacados elegidos cuentan como una lista con su tope", async () => {
    const rutas = (await topesDe("destacados")).filter((tope) => tope.clase === "lista").map((tope) => [tope.ruta, tope.maximo]);

    expect(rutas).toEqual([["destacados.productos", 4]]);
  });

  it("el recorrido ve los textos de adentro de las listas y de los grupos, y no los de las acciones", async () => {
    const rutas = (await topesDe("propuestas")).map((tope) => tope.ruta);

    expect(rutas).toContain("propuestas.propuestas.0.incluye.0.texto");
    expect(rutas).toContain("propuestas.propuestas.0.boton.texto");
    expect(rutas.some((ruta) => ruta.includes(".accion."))).toBe(false);
  });
});
