import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ContenidoDeSitioSchema,
  FAMILIAS,
  MOLDES,
  PLANTILLAS,
  PLANTILLA_COMERCIOS,
  PRODUCTOS_DE_EJEMPLO_COMERCIOS,
  SeccionSchema,
  aplicarPlantilla,
  esNombreDeEjemplo,
  rutasAReemplazar,
  textosDeEjemploDelProducto,
  vocabularioDeProducto,
  type Seccion,
  type TipoDeSeccion,
} from "../src";
import {
  PRODUCTOS_DE_DECANTS,
  PRODUCTOS_DE_DEMOSTRACION,
  PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS,
  contenidoDeCostanera,
  seccionesDeMuestraDeComercios,
  seccionesMaximasDeComercios,
  seccionesMinimasDeComercios,
  seccionesSinFotosDeComercios,
  TIPOS_CON_FIXTURE_DE_COMERCIOS,
} from "../src/fixtures";

/**
 * La plantilla del molde de comercios, sus productos de ejemplo y sus fixtures (diseño del molde de comercios, 5.3 y 5.4). Lo que
 * valen para toda plantilla lo prueba `plantilla.test.ts`; acá, lo de comercios.
 */

/**
 * Las palabras de perfume que un sitio de comercios no dice (diseño del molde de comercios, 5.3). Copia de la original, en
 * `apps/cms/tests/soporte/palabrasDePerfume.ts`: este paquete no depende de `apps/cms`.
 */
const PALABRAS_DE_PERFUME = /perfum|fragan|olfat|decant|#perfume\//i;

const GENERACION = { nombre: "Tienda Gómez", marca: "Tienda Gómez" };

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Cada texto de un valor, también los marcados con `reemplazar`. */
function textosDe(valor: unknown, salida: string[] = []): string[] {
  if (typeof valor === "string") salida.push(valor);
  else if (Array.isArray(valor)) valor.forEach((elemento) => textosDe(elemento, salida));
  else if (esRegistro(valor) && typeof valor["aReemplazar"] === "string") salida.push(valor["aReemplazar"]);
  else if (esRegistro(valor)) Object.values(valor).forEach((hijo) => textosDe(hijo, salida));
  return salida;
}

describe("la plantilla de comercios", () => {
  it("la plantilla de comercios cumple su molde", () => {
    expect(PLANTILLAS.comercios).toBe(PLANTILLA_COMERCIOS);
    expect(PLANTILLA_COMERCIOS.molde).toBe("comercios");
    const molde = MOLDES.comercios;
    expect(PLANTILLA_COMERCIOS.secciones.map((seccion) => seccion.tipo).sort()).toEqual(Object.keys(molde.tipos).sort());
    expect(PLANTILLA_COMERCIOS.secciones).toHaveLength(14);
    for (const seccion of PLANTILLA_COMERCIOS.secciones) expect(molde.tipos[seccion.tipo] as readonly string[], seccion.tipo).toContain(seccion.variante);
    expect(PLANTILLA_COMERCIOS.ajustes.paleta).toBe(molde.paletas[0]);
    expect(PLANTILLA_COMERCIOS.ajustes.estiloDeAnimacion).toBe("suave");

    const aplicada = aplicarPlantilla(PLANTILLA_COMERCIOS, GENERACION);
    const visibles = aplicada.secciones.filter((seccion) => seccion.visible);
    const contenido = ContenidoDeSitioSchema.safeParse({
      slug: "tienda-gomez",
      ajustes: { ...aplicada.ajustes, nombre: GENERACION.nombre, molde: "comercios", urlDelSitio: null, bandera: null },
      secciones: visibles.map(({ visible: _visible, ...seccion }) => ({ id: seccion.tipo, ...seccion, ...(seccion.tipo === "catalogo" ? { etiquetasDeLosFiltros: {}, prefijoDeLaFicha: "#producto/" } : {}) })),
    });
    expect(contenido.error?.issues ?? []).toEqual([]);

    // Regla 5: no más de dos visibles seguidas de la misma familia de diseño.
    const familias = visibles.map(({ tipo, variante }) => (FAMILIAS[tipo as TipoDeSeccion] as Record<string, string>)[variante]);
    expect(familias.every((familia) => familia !== undefined)).toBe(true);
    for (let i = 2; i < familias.length; i++) {
      expect(familias[i - 2] === familias[i - 1] && familias[i - 1] === familias[i], `tres seguidas de «${familias[i]}»`).toBe(false);
    }
  });

  it("muestra portada, destacados, catálogo, promociones, local y contacto, en ese orden", () => {
    const visibles = PLANTILLA_COMERCIOS.secciones.filter((seccion) => seccion.visible);
    expect(visibles.map((seccion) => [seccion.tipo, seccion.variante])).toEqual([
      ["portada", "fotoCompleta"],
      ["destacados", "protagonista"],
      ["catalogo", "grilla"],
      ["promociones", "precios"],
      ["local", "fotoYDatos"],
      ["contacto", "formulario"],
    ]);
    // Las que no se ven nacen ocultas, con su texto de ejemplo: el resto de los tipos del molde.
    expect(PLANTILLA_COMERCIOS.secciones.filter((seccion) => !seccion.visible)).toHaveLength(8);
  });

  it("el catálogo nace con la categoría y la marca, y cada texto de las secciones de productos escrito, sin los datos de perfume", () => {
    const vocabulario = vocabularioDeProducto("comercios");
    const catalogo = PLANTILLA_COMERCIOS.secciones.find((seccion) => seccion.tipo === "catalogo");
    expect(catalogo?.tipo === "catalogo" ? catalogo.gruposDeFiltros : undefined).toEqual(["categoria", "casa"]);
    if (catalogo?.tipo !== "catalogo") throw new Error("sin catálogo");
    // Los de partida del molde (el contador dice productos, la presentación dice opción) y vacíos los que solo usan datos de perfume.
    expect(catalogo.textos).toMatchObject(vocabulario.textosDePartidaDelCatalogo);
    expect(catalogo.textos).toMatchObject({ salida: "", corazon: "", fondo: "", contador: "Se ven {n} productos", presentacion: "Opción" });
    for (const tipo of ["destacados", "promociones"] as const) {
      const seccion = PLANTILLA_COMERCIOS.secciones.find((candidata) => candidata.tipo === tipo);
      expect(seccion && "mensajeDeConsulta" in seccion ? seccion.mensajeDeConsulta : undefined, tipo).toBe("Hola, quiero consultar por {producto} ({presentacion}).");
    }
    const destacados = PLANTILLA_COMERCIOS.secciones.find((seccion) => seccion.tipo === "destacados");
    expect(destacados && "textos" in destacados ? destacados.textos : undefined).toEqual({ consultar: "Consultar", salida: "", corazon: "", fondo: "", cerrar: "Cerrar" });
  });

  it("ningún botón dice perfume y nada de la plantilla ni de sus productos de ejemplo dice una palabra de perfume", () => {
    const json = JSON.stringify([PLANTILLA_COMERCIOS, PRODUCTOS_DE_EJEMPLO_COMERCIOS]);
    expect(json.match(PALABRAS_DE_PERFUME)?.[0]).toBeUndefined();
    const portada = PLANTILLA_COMERCIOS.secciones.find((seccion) => seccion.tipo === "portada");
    expect(portada?.tipo === "portada" ? portada.botonPrincipal?.accion : undefined).toEqual({ tipo: "whatsapp", mensaje: "Hola, vi el sitio y quiero hacer una consulta." });
    expect(PLANTILLA_COMERCIOS.ajustes.cabecera.boton?.accion).toEqual({ tipo: "whatsapp", mensaje: "Hola, vi el sitio y quiero hacer una consulta." });
  });

  it("ningún texto de la plantilla tiene em-dash ni verbos de relleno", () => {
    const relleno = ["elevá", "potenciá", "revolucioná", "impulsá", "transformá", "sin fricción"];
    const textos = textosDe([PLANTILLA_COMERCIOS, PRODUCTOS_DE_EJEMPLO_COMERCIOS]);
    expect(textos.length).toBeGreaterThan(60);
    for (const texto of textos) {
      expect(texto, texto).not.toContain("—");
      for (const verbo of relleno) expect(texto.toLowerCase(), texto).not.toContain(verbo);
    }
  });

  it("lo que habla del cliente va a reemplazar y la plantilla no repite ningún texto del sitio de muestra", () => {
    const rutas = rutasAReemplazar(PLANTILLA_COMERCIOS);
    for (const delCliente of ["secciones[portada].titulo", "secciones[local].direccion", "secciones[local].horarios[].horas", "seo.titulo", "datosDeContacto.whatsapp"]) {
      expect(rutas, delCliente).toContain(delCliente);
    }
    const deLaMuestra = new Set(textosDe(contenidoDeCostanera).map((texto) => texto.trim()));
    const generacion = { nombre: contenidoDeCostanera.ajustes.nombre, marca: contenidoDeCostanera.ajustes.pie.nombre };
    const marcados = new Set<string>();
    const rutasMarcadas = new Set(rutas);
    const recorrer = (valor: unknown, ruta: string): void => {
      if (esRegistro(valor) && typeof valor["aReemplazar"] === "string") {
        if (rutasMarcadas.has(ruta)) marcados.add(valor["aReemplazar"].replaceAll("{nombre}", generacion.nombre).replaceAll("{marca}", generacion.marca));
      } else if (Array.isArray(valor)) valor.forEach((elemento) => recorrer(elemento, `${ruta}[]`));
      else if (esRegistro(valor)) for (const [clave, hijo] of Object.entries(valor)) recorrer(hijo, ruta ? `${ruta}.${clave}` : clave);
    };
    for (const { tipo, ...resto } of PLANTILLA_COMERCIOS.secciones) recorrer(resto, `secciones[${tipo}]`);
    recorrer(PLANTILLA_COMERCIOS.ajustes, "");
    expect(marcados.size).toBeGreaterThan(30);
    for (const texto of marcados) expect(deLaMuestra.has(texto.trim()), `«${texto}» está en el sitio de muestra`).toBe(false);
  });
});

describe("los productos de ejemplo de comercios", () => {
  it("trae seis productos de ejemplo con categoría y opciones, sin foto, y los trae la plantilla", () => {
    expect(PLANTILLA_COMERCIOS.productosDeEjemplo).toBe(PRODUCTOS_DE_EJEMPLO_COMERCIOS);
    expect(PRODUCTOS_DE_EJEMPLO_COMERCIOS).toHaveLength(6);
    for (const producto of PRODUCTOS_DE_EJEMPLO_COMERCIOS) {
      expect(producto, producto.nombre).not.toHaveProperty("imagen");
      expect(producto, producto.nombre).not.toHaveProperty("genero");
      expect(producto, producto.nombre).not.toHaveProperty("familia");
      expect(producto, producto.nombre).not.toHaveProperty("notas");
      expect(producto.categoria?.trim(), producto.nombre).toBeTruthy();
    }
    expect(PRODUCTOS_DE_EJEMPLO_COMERCIOS.map((producto) => [producto.nombre, producto.casa, producto.categoria, producto.presentaciones.map(({ etiqueta }) => etiqueta)])).toEqual([
      ["Remera Siesta Larga", "Taller Guaicurú", "Remeras", ["S", "M", "L"]],
      ["Camisa Lino del Puerto", "Taller Guaicurú", "Camisas", ["M", "L", "XL"]],
      ["Zapatilla Tierra Colorada", "Paso Formoseño", "Calzado", ["39", "40", "41"]],
      ["Bermuda Cañada Seca", "Algodonera Clorinda", "Pantalones", ["40", "42", "44"]],
      ["Gorra Mediodía", "", "Accesorios", [""]],
      ["Mochila Riacho Negro", "Paso Formoseño", "Accesorios", ["Negra", "Verde oliva"]],
    ]);
    const conPromocion = PRODUCTOS_DE_EJEMPLO_COMERCIOS.filter((producto) => producto.presentaciones.some(({ precio }) => precio.promocional !== null));
    expect(conPromocion.map((producto) => producto.nombre)).toEqual(["Zapatilla Tierra Colorada", "Gorra Mediodía"]);
    for (const producto of conPromocion) {
      for (const { precio } of producto.presentaciones) {
        expect(precio.promocionHasta, producto.nombre).toBeNull();
        expect(precio.promocional! < precio.monto!, `${producto.nombre}: la promoción es menor que el precio`).toBe(true);
      }
    }
    // Las opciones de cada producto con el precio de la tabla del plan.
    const montos = (nombre: string) => PRODUCTOS_DE_EJEMPLO_COMERCIOS.find((producto) => producto.nombre === nombre)!.presentaciones.map(({ precio }) => [precio.monto, precio.promocional]);
    expect(montos("Remera Siesta Larga")).toEqual([[18700, null], [18700, null], [18700, null]]);
    expect(montos("Camisa Lino del Puerto")).toEqual([[41300, null], [41300, null], [42800, null]]);
    expect(montos("Zapatilla Tierra Colorada")).toEqual([[64900, 57200], [64900, 57200], [64900, 57200]]);
    expect(montos("Bermuda Cañada Seca")).toEqual([[32600, null], [32600, null], [33900, null]]);
    expect(montos("Gorra Mediodía")).toEqual([[12400, 10900]]);
    expect(montos("Mochila Riacho Negro")).toEqual([[48700, null], [48700, null]]);
  });

  it("ningún nombre de ejemplo de comercios es el de otra plantilla ni el de un producto de demostración, ni se repite", () => {
    const nombres = PRODUCTOS_DE_EJEMPLO_COMERCIOS.map((producto) => producto.nombre);
    expect(new Set(nombres).size).toBe(nombres.length);
    const deOtras = new Set<string>([
      ...Object.entries(PLANTILLAS).filter(([clave]) => clave !== "comercios").flatMap(([, plantilla]) => (plantilla?.productosDeEjemplo ?? []).map((producto) => producto.nombre)),
      ...PRODUCTOS_DE_DEMOSTRACION.map((producto) => producto.nombre),
      ...PRODUCTOS_DE_DECANTS.map((producto) => producto.nombre),
      ...PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS.map((producto) => producto.nombre),
    ]);
    expect(deOtras.size).toBeGreaterThan(20);
    for (const nombre of nombres) expect(deOtras.has(nombre), nombre).toBe(false);
    // La detección recorre todas las plantillas: los de comercios se reconocen.
    for (const nombre of nombres) expect(esNombreDeEjemplo(nombre), nombre).toBe(true);
  });

  it("un producto de ejemplo sin notas no rompe la comparación de los textos de ejemplo", () => {
    expect(textosDeEjemploDelProducto({ casa: "Casa propia", descripcion: "Mía.", notas: { salida: "Lima", corazon: null, fondo: "" } })).toEqual([]);
  });
});

describe("los fixtures de comercios", () => {
  const juegos = {
    muestra: seccionesDeMuestraDeComercios,
    minimas: seccionesMinimasDeComercios,
    maximas: seccionesMaximasDeComercios,
    sinFotos: seccionesSinFotosDeComercios,
  } as const;

  it("tienen una sección de cada tipo del molde, con una variante que el molde ofrece, y cumplen el contrato", () => {
    const molde = MOLDES.comercios;
    expect([...TIPOS_CON_FIXTURE_DE_COMERCIOS].sort()).toEqual(Object.keys(molde.tipos).sort());
    for (const [nombre, secciones] of Object.entries(juegos)) {
      expect(Object.keys(secciones).sort(), nombre).toEqual(Object.keys(molde.tipos).sort());
      for (const [tipo, seccion] of Object.entries(secciones) as Array<[string, Seccion]>) {
        expect(seccion.tipo, `${nombre} ${tipo}`).toBe(tipo);
        expect(molde.tipos[tipo as keyof typeof molde.tipos] as readonly string[], `${nombre} ${tipo}`).toContain(seccion.variante);
        expect(SeccionSchema.safeParse(seccion).error?.issues ?? [], `${nombre} ${tipo}`).toEqual([]);
      }
    }
  });

  it("ningún texto de los fixtures ni de los productos de demostración dice una palabra de perfume ni lleva em-dash", () => {
    // Los valores y no las claves: el contrato de un producto trae `imagenDelDecant`, nula, en todos los moldes.
    const textos = textosDe([juegos, PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS, contenidoDeCostanera]);
    expect(textos.length).toBeGreaterThan(300);
    for (const texto of textos) {
      expect(texto, texto).not.toMatch(PALABRAS_DE_PERFUME);
      expect(texto, texto).not.toContain("—");
    }
    // El catálogo habla en el vocabulario del molde.
    const catalogo = seccionesDeMuestraDeComercios.catalogo;
    expect(catalogo.prefijoDeLaFicha).toBe("#producto/");
    expect(catalogo.etiquetasDeLosFiltros).toEqual(vocabularioDeProducto("comercios").etiquetasDeLosFiltros);
    expect(catalogo.gruposDeFiltros).toEqual(["categoria", "casa"]);
  });

  it("son diez productos de demostración con slug, tres remeras, dos pantalones, tres de calzado y dos accesorios, y dos sin marca", () => {
    const productos = PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS;
    expect(productos).toHaveLength(10);
    expect(new Set(productos.map((producto) => producto.slug)).size).toBe(10);
    for (const producto of productos) expect(producto.slug, producto.nombre).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    const porCategoria = (categoria: string) => productos.filter((producto) => producto.categoria === categoria).length;
    expect([porCategoria("Remeras"), porCategoria("Pantalones"), porCategoria("Calzado"), porCategoria("Accesorios")]).toEqual([3, 2, 3, 2]);
    expect(productos.filter((producto) => producto.casa === "")).toHaveLength(2);
    expect(productos.filter((producto) => producto.presentaciones.length === 1 && producto.presentaciones[0]!.etiqueta === "")).toHaveLength(1);
    expect(productos.filter((producto) => producto.presentaciones.some(({ precio }) => precio.promocional !== null))).toHaveLength(2);
    // Un producto de demostración se publica: ni su nombre ni su marca ni su descripción son los de uno de ejemplo.
    for (const producto of productos) {
      expect(esNombreDeEjemplo(producto.nombre), producto.nombre).toBe(false);
      expect(textosDeEjemploDelProducto(producto), producto.nombre).toEqual([]);
    }
    // Un producto de comercios no trae datos de perfume.
    for (const producto of productos) {
      expect(producto.genero, producto.nombre).toBeNull();
      expect(producto.familia, producto.nombre).toBeNull();
      expect(producto.notas, producto.nombre).toEqual({ salida: null, corazon: null, fondo: null });
    }
  });

  it("la muestra es Tienda Costanera, con molde comercios y paleta lapacho, y muestra las seis secciones en su orden", () => {
    expect(contenidoDeCostanera.slug).toBe("tienda-costanera");
    expect(contenidoDeCostanera.ajustes).toMatchObject({ nombre: "Tienda Costanera", molde: "comercios", paleta: "lapacho" });
    expect(contenidoDeCostanera.secciones.map((seccion) => seccion.tipo)).toEqual(["portada", "destacados", "catalogo", "promociones", "local", "contacto"]);
    expect(ContenidoDeSitioSchema.safeParse(contenidoDeCostanera).error?.issues ?? []).toEqual([]);
  });

  it("ninguna foto de las secciones sin fotos, y los productos del catálogo de la muestra no repiten los de ejemplo", () => {
    const sinFotos = JSON.stringify(seccionesSinFotosDeComercios);
    expect(sinFotos).not.toContain("/muestrario/");
    const nombresDeEjemplo = new Set(PRODUCTOS_DE_EJEMPLO_COMERCIOS.map((producto) => producto.nombre));
    for (const producto of seccionesDeMuestraDeComercios.catalogo.productos) expect(nombresDeEjemplo.has(producto.nombre), producto.nombre).toBe(false);
  });

  it("el catálogo de muestra agrupa por marca con productos sin marca y una opción única sin nombre", () => {
    const productos = seccionesDeMuestraDeComercios.catalogo.productos;
    expect(productos).toHaveLength(10);
    expect(productos.filter((producto) => producto.casa === "")).toHaveLength(2);
    expect(productos.every((producto) => producto.ancla.length > 0 && !PALABRAS_DE_PERFUME.test(producto.ancla))).toBe(true);
    // Un producto sin marca ancla con su nombre solo.
    const sinMarca = productos.find((producto) => producto.casa === "")!;
    expect(sinMarca.ancla).toMatch(/^[a-z0-9-]+$/);
  });

  it("cada producto de demostración tiene su foto en el muestrario: un WebP de hasta 150 KB y 1200 píxeles de lado mayor", () => {
    const carpeta = join(__dirname, "../../../sites/genericos/public/muestrario/comercios");
    const archivos = readdirSync(carpeta).filter((nombre) => nombre.endsWith(".webp")).sort();
    expect(archivos).toEqual(PRODUCTOS_DE_DEMOSTRACION_DE_COMERCIOS.map((producto) => `${producto.slug}.webp`).sort());
    for (const archivo of archivos) {
      const bytes = readFileSync(join(carpeta, archivo));
      expect(bytes.length, archivo).toBeLessThanOrEqual(150 * 1024);
      expect(bytes.toString("ascii", 0, 4), archivo).toBe("RIFF");
      expect(bytes.toString("ascii", 8, 12), archivo).toBe("WEBP");
      // Un WebP con pérdida (`VP8 `): el ancho y el alto son los 14 bits de los bytes 26 y 28.
      expect(bytes.toString("ascii", 12, 16), archivo).toBe("VP8 ");
      const ancho = bytes.readUInt16LE(26) & 0x3fff;
      const alto = bytes.readUInt16LE(28) & 0x3fff;
      expect(Math.max(ancho, alto), `${archivo} mide ${ancho}x${alto}`).toBe(1200);
    }
    // El catálogo de muestra apunta a esas fotos.
    const urls = seccionesDeMuestraDeComercios.catalogo.productos.flatMap((producto) => (producto.imagen ? [producto.imagen.url] : []));
    expect(urls.sort()).toEqual(archivos.map((archivo) => `/muestrario/comercios/${archivo}`));
  });
});
