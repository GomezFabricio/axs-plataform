import { describe, expect, it } from "vitest";
import {
  ContenidoDeSitioSchema,
  FAMILIAS,
  MOLDES,
  PLANTILLAS,
  PLANTILLA_PERFUMES,
  PRODUCTOS_DE_EJEMPLO_PERFUMES,
  aplicarPlantilla,
  esNombreDeEjemplo,
  rutasAReemplazar,
  textosDeEjemploDelProducto,
  type TipoDeSeccion,
} from "../src";
import { PRODUCTOS_DE_DEMOSTRACION, contenidoDeAcosta } from "../src/fixtures";

/**
 * La plantilla del molde de perfumes y sus productos de ejemplo (diseño del molde de perfumerías, sección 7; D49). Lo que valen
 * para toda plantilla (una sección por tipo, el contrato, los marcadores) lo prueba `plantilla.test.ts`; acá, lo de perfumes.
 */

const GENERACION = { nombre: "Perfumería Gómez", marca: "Perfumería Gómez" };
const DE_ACOSTA = { nombre: contenidoDeAcosta.ajustes.nombre, marca: contenidoDeAcosta.ajustes.pie.nombre };

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Cada texto de un valor, también los marcados con `reemplazar`, con su ruta en la forma de `rutasAReemplazar`. */
function textosDe(valor: unknown, ruta = "", salida: Array<{ ruta: string; texto: string }> = []): Array<{ ruta: string; texto: string }> {
  if (typeof valor === "string") salida.push({ ruta, texto: valor });
  else if (Array.isArray(valor)) valor.forEach((elemento) => textosDe(elemento, `${ruta}[]`, salida));
  else if (esRegistro(valor) && typeof valor["aReemplazar"] === "string") salida.push({ ruta, texto: valor["aReemplazar"] });
  else if (esRegistro(valor)) for (const [clave, hijo] of Object.entries(valor)) textosDe(hijo, ruta ? `${ruta}.${clave}` : clave, salida);
  return salida;
}

/** Los textos a reemplazar de la plantilla, con los marcadores puestos con esa generación. */
function aReemplazarCon(generacion: { nombre: string; marca: string }): string[] {
  const rutas = new Set(rutasAReemplazar(PLANTILLA_PERFUMES));
  const deLasSecciones = PLANTILLA_PERFUMES.secciones.flatMap(({ tipo, ...resto }) => textosDe(resto, `secciones[${tipo}]`));
  return [...deLasSecciones, ...textosDe(PLANTILLA_PERFUMES.ajustes)]
    .filter(({ ruta }) => rutas.has(ruta))
    .map(({ texto }) => texto.replaceAll("{nombre}", generacion.nombre).replaceAll("{marca}", generacion.marca));
}

describe("la plantilla de perfumes", () => {
  it("la plantilla de perfumes cumple el contrato, nace con seis visibles y pasa la regla de familias", () => {
    expect(PLANTILLAS.perfumes).toBe(PLANTILLA_PERFUMES);
    const molde = MOLDES.perfumes;
    expect(PLANTILLA_PERFUMES.secciones.map((seccion) => seccion.tipo).sort()).toEqual(Object.keys(molde.tipos).sort());
    expect(PLANTILLA_PERFUMES.secciones).toHaveLength(14);

    const aplicada = aplicarPlantilla(PLANTILLA_PERFUMES, GENERACION);
    const visibles = aplicada.secciones.filter((seccion) => seccion.visible);
    // Las seis de D10, en su orden: los seis lugares con que empieza el molde.
    expect(visibles.map((seccion) => seccion.tipo)).toEqual(["portada", "destacados", "catalogo", "promociones", "local", "contacto"]);

    const contenido = ContenidoDeSitioSchema.safeParse({
      slug: "perfumeria-gomez",
      ajustes: { ...aplicada.ajustes, nombre: GENERACION.nombre, molde: "perfumes", urlDelSitio: null, bandera: null },
      secciones: visibles.map(({ visible: _visible, ...seccion }) => ({ id: seccion.tipo, ...seccion })),
    });
    expect(contenido.error?.issues ?? []).toEqual([]);

    // Regla 5: no más de dos visibles seguidas de la misma familia de diseño.
    const familias = visibles.map(({ tipo, variante }) => (FAMILIAS[tipo as TipoDeSeccion] as Record<string, string>)[variante]);
    expect(familias.every((familia) => familia !== undefined)).toBe(true);
    for (let i = 2; i < familias.length; i++) {
      expect(familias[i - 2] === familias[i - 1] && familias[i - 1] === familias[i], `tres seguidas de «${familias[i]}»`).toBe(false);
    }
  });

  it("las secciones de productos nacen sin productos: el catálogo y las promociones los arma el endpoint y los destacados, el CMS", () => {
    for (const tipo of ["catalogo", "destacados", "promociones"]) {
      const seccion = PLANTILLA_PERFUMES.secciones.find((candidata) => candidata.tipo === tipo);
      expect(seccion && "productos" in seccion ? seccion.productos : undefined, tipo).toEqual([]);
    }
  });

  it("nace con Azahar, el estilo suave, el pie sin enlaces, ninguna foto y el texto de la promoción como aceptable", () => {
    expect(PLANTILLA_PERFUMES.ajustes.paleta).toBe("azahar");
    expect(PLANTILLA_PERFUMES.ajustes.estiloDeAnimacion).toBe("suave");
    expect(PLANTILLA_PERFUMES.ajustes.pie.enlaces).toEqual([]);
    expect(PLANTILLA_PERFUMES.ajustes.textosDePrecios).toEqual({ desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" });
    const rutas = rutasAReemplazar(PLANTILLA_PERFUMES);
    for (const aceptable of ["textosDePrecios.promocionHasta", "textosDePrecios.desde", "pie.nombre", "secciones[catalogo].textos.consultar", "secciones[catalogo].mensajeDeConsulta", "secciones[local].horarios[].dias"]) {
      expect(rutas, aceptable).not.toContain(aceptable);
    }
    // Lo que habla del cliente en los ajustes, a reemplazar (D39 del proyecto 4).
    expect(rutas.filter((ruta) => !ruta.startsWith("secciones[")).sort()).toEqual(
      ["datosDeContacto.localidad", "datosDeContacto.ubicacion", "datosDeContacto.whatsapp", "pie.descripcion", "seo.descripcion", "seo.titulo"],
    );
    for (const delCliente of ["secciones[local].direccion", "secciones[local].horarios[].horas", "secciones[local].boton.accion.url", "secciones[portada].titulo"]) {
      expect(rutas, delCliente).toContain(delCliente);
    }
    const aplicada = aplicarPlantilla(PLANTILLA_PERFUMES, GENERACION);
    const fotos = aplicada.secciones.flatMap((seccion) => [
      ...("imagen" in seccion ? [seccion.imagen] : []),
      ...("fotos" in seccion ? seccion.fotos.map((foto) => foto.imagen) : []),
    ]);
    expect(new Set(fotos)).toEqual(new Set([null]));
  });

  it("los botones que llevan a una sección llevan a una que nace visible", () => {
    const visibles = new Set<string>(PLANTILLA_PERFUMES.secciones.filter((seccion) => seccion.visible).map((seccion) => seccion.tipo));
    const destinos = textosDe(PLANTILLA_PERFUMES).filter(({ ruta }) => ruta.endsWith(".destino"));
    expect(destinos.length).toBeGreaterThan(0);
    for (const { texto } of destinos) expect(visibles.has(texto), texto).toBe(true);
  });

  it("la plantilla de perfumes no repite ningún texto visible de contenidoDeAcosta", () => {
    // Acosta se publica con su generación y la regla del texto de ejemplo lo mira (M9): un texto a reemplazar que coincida con
    // uno de Acosta frenaría la carga del sitio de muestra.
    const deAcosta = new Set(textosDe(contenidoDeAcosta).map(({ texto }) => texto.trim()));
    const aReemplazar = aReemplazarCon(DE_ACOSTA);
    expect(aReemplazar.length).toBeGreaterThan(40);
    for (const texto of aReemplazar) expect(deAcosta.has(texto.trim()), `«${texto}» está en el sitio de muestra`).toBe(false);
  });

  it("las preguntas y los títulos de los pasos quedan aceptables; las respuestas, las citas y los nombres de las personas, a reemplazar", () => {
    // Un cliente que muestra las preguntas tiene que poder conservar «¿Cómo se paga?» o un paso «Probalo» tal cual (D72).
    const rutas = rutasAReemplazar(PLANTILLA_PERFUMES);
    for (const aceptable of ["secciones[faq].items[].pregunta", "secciones[comoTrabajo].pasos[].titulo"]) expect(rutas, aceptable).not.toContain(aceptable);
    for (const delCliente of ["secciones[faq].items[].respuesta", "secciones[comoTrabajo].pasos[].descripcion", "secciones[testimonios].testimonios[].cita", "secciones[testimonios].testimonios[].nombre"]) {
      expect(rutas, delCliente).toContain(delCliente);
    }
  });

  it("ningún texto tiene em-dash ni verbos de relleno", () => {
    const textos = [...textosDe(PLANTILLA_PERFUMES), ...textosDe(PRODUCTOS_DE_EJEMPLO_PERFUMES)].map(({ texto }) => texto);
    const relleno = ["elevá", "potenciá", "revolucioná", "impulsá", "transformá", "sin fricción"];
    for (const texto of textos) {
      expect(texto, texto).not.toContain("—");
      for (const verbo of relleno) expect(texto.toLowerCase(), texto).not.toContain(verbo);
    }
  });
});

describe("los productos de ejemplo de perfumes", () => {
  it("son seis, sin foto, dos con promoción sin fecha, y los trae la plantilla", () => {
    expect(PLANTILLA_PERFUMES.productosDeEjemplo).toBe(PRODUCTOS_DE_EJEMPLO_PERFUMES);
    expect(PRODUCTOS_DE_EJEMPLO_PERFUMES).toHaveLength(6);
    for (const producto of PRODUCTOS_DE_EJEMPLO_PERFUMES) expect(producto, producto.nombre).not.toHaveProperty("imagen");
    const enPromocion = PRODUCTOS_DE_EJEMPLO_PERFUMES.filter((producto) => producto.presentaciones.some(({ precio }) => precio.promocional !== null));
    expect(enPromocion).toHaveLength(2);
    for (const producto of enPromocion) {
      for (const { precio } of producto.presentaciones) {
        expect(precio.promocionHasta, producto.nombre).toBeNull();
        const { promocional, monto } = precio;
        if (typeof promocional === "number") expect(promocional < (monto ?? 0), `${producto.nombre}: la promoción es menor que el precio`).toBe(true);
      }
    }
  });

  it("no repiten ningún nombre ni casa de los productos de demostración, ni entre ellos", () => {
    const nombres = PRODUCTOS_DE_EJEMPLO_PERFUMES.map((producto) => producto.nombre);
    expect(new Set(nombres).size).toBe(nombres.length);
    const deDemostracion = new Set(PRODUCTOS_DE_DEMOSTRACION.flatMap((producto) => [producto.nombre, producto.casa]));
    for (const producto of PRODUCTOS_DE_EJEMPLO_PERFUMES) {
      expect(deDemostracion.has(producto.nombre), producto.nombre).toBe(false);
      expect(deDemostracion.has(producto.casa), producto.casa).toBe(false);
    }
  });

  it("ninguna descripción le habla al cliente: lo que se ve en la vista previa es un producto, no una instrucción", () => {
    for (const producto of PRODUCTOS_DE_EJEMPLO_PERFUMES) expect(producto.descripcion, producto.nombre).not.toMatch(/cambi/i);
  });

  it("textosDeEjemploDelProducto dice qué textos de un producto siguen siendo los de algún producto de ejemplo", () => {
    const [uno, otro] = PRODUCTOS_DE_EJEMPLO_PERFUMES;
    expect(
      textosDeEjemploDelProducto({
        casa: uno!.casa,
        descripcion: ` ${otro!.descripcion} `,
        notas: { salida: "Lima y sal", corazon: otro!.notas.fondo, fondo: uno!.notas.fondo },
      }),
    ).toEqual(["casa", "descripcion", "corazon", "fondo"]);
    expect(textosDeEjemploDelProducto({ casa: "Casa propia", descripcion: "Mi perfume.", notas: { salida: "Lima", corazon: null, fondo: "" } })).toEqual([]);
    expect(textosDeEjemploDelProducto({ casa: null, descripcion: null, notas: null })).toEqual([]);
  });

  it("esNombreDeEjemplo reconoce el nombre de un producto de ejemplo, sin mirar los espacios de las puntas", () => {
    expect(esNombreDeEjemplo("Rocío de Monte")).toBe(true);
    expect(esNombreDeEjemplo("  Rocío de Monte ")).toBe(true);
    expect(esNombreDeEjemplo("Rocío de Monte 2")).toBe(false);
    expect(esNombreDeEjemplo("Lapacho")).toBe(false);
    expect(esNombreDeEjemplo(undefined)).toBe(false);
  });
});
