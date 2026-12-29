import { describe, expect, it } from "vitest";
import { MOLDES, SeccionSchema } from "@axs/cms-client";
import type { Producto } from "@/payload-types";
import { aContratoDecantsComoPedir } from "@/secciones/bloques/decants/comoPedir";
import { aContratoDecantsCombos } from "@/secciones/bloques/decants/combos";
import { aContratoDecantsQueEs } from "@/secciones/bloques/decants/queEs";
import { aContratoDestacados } from "@/secciones/bloques/destacados";
import { aContratoPasarelaDeProductos } from "@/secciones/bloques/lujo/pasarelaDeProductos";
import { aContratoProductoEstrella } from "@/secciones/bloques/lujo/productoEstrella";
import { aContratoPromociones } from "@/secciones/bloques/promociones";
import { elSitioOcultaLoQueNoTienePrecio, productosDelContexto } from "@/secciones/contrato/productos";

/**
 * Las tres secciones exclusivas del sitio de decants armadas a partir de un bloque guardado, sin la base (tarea 11 del sitio de
 * decants), y D22 en todo el sitio: si el catálogo oculta lo que no tiene precio, promociones, destacados, combos y pasarela
 * tampoco lo muestran. El armado de lo guardado de verdad (el endpoint, la vista previa, las reglas) está en
 * `integracion/secciones-de-decants.test.ts`.
 */

const AHORA = new Date("2026-12-26T12:00:00Z");
const CLIENTA = 987654;
const OTRA_CLIENTA = 123456;
const CONTEXTO = { ahora: AHORA, vistaPrevia: false, clientaId: CLIENTA };

const SIN_MONTO = { etiqueta: "decant de 10 ml", precio: { monto: null, desde: false, promocional: null, promocionHasta: null } };
const CON_MONTO = { etiqueta: "decant de 5 ml", precio: { monto: 6500, desde: false, promocional: null, promocionHasta: null } };
const EN_PROMOCION = { etiqueta: "frasco de 100 ml", precio: { monto: 90000, desde: false, promocional: 80000, promocionHasta: null } };

/** Un producto guardado del cliente, poblado como lo busca `productosDelSitio`. */
function producto(id: number, datos: Partial<Producto> = {}): Producto {
  return {
    id,
    nombre: `Perfume ${id}`,
    casa: "Casa Zahir",
    genero: "unisex",
    familia: "oriental",
    presentaciones: [CON_MONTO],
    imagen: { id: 1000 + id, url: `/api/medios/file/${id}.png`, textoAlternativo: `Frasco ${id}`, clienta: CLIENTA },
    activo: true,
    deEjemplo: false,
    clienta: CLIENTA,
    updatedAt: "2026-12-01T00:00:00.000Z",
    createdAt: "2026-12-01T00:00:00.000Z",
    ...datos,
  } as Producto;
}

const sinPrecio = (id: number) => producto(id, { presentaciones: [SIN_MONTO] });
const conUnaSinPrecio = (id: number) => producto(id, { presentaciones: [SIN_MONTO, CON_MONTO] });

const ids = (lista: ReadonlyArray<{ id: number }>) => lista.map((elemento) => elemento.id);

const CONSULTA = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: "Hola, quiero consultar." };

function combo(productos: unknown[], datos: Record<string, unknown> = {}) {
  return { id: "fila", nombre: "Noches de invierno", ocasion: "Para regalar en una cena", productos, precio: { monto: 38900, desde: false, promocional: null, promocionHasta: null }, imagen: null, ...datos };
}

function bloqueDeCombos(combos: unknown[]) {
  return { id: "combos", blockType: "decantsCombos", variante: "porOcasion", visible: true, titulo: "Para regalar", bajada: null, combos, ...CONSULTA, textos: { consultar: "Consultar" } } as unknown as Parameters<typeof aContratoDecantsCombos>[0];
}

describe("«Combos»", () => {
  const cuatro = [producto(1), producto(2), producto(3), producto(4)];
  const contexto = (productos: Producto[], extra: Record<string, unknown> = {}) => ({ ...CONTEXTO, productos, ...extra });

  it("un combo llega con sus tres perfumes armados, su precio y su foto, y la sección cumple el contrato", () => {
    const foto = { id: 77, url: "/api/medios/file/combo.png", textoAlternativo: "El combo", clienta: CLIENTA };
    const seccion = aContratoDecantsCombos(bloqueDeCombos([combo([1, 2, 3], { imagen: foto })]), contexto(cuatro));

    expect(seccion.combos).toHaveLength(1);
    expect(ids(seccion.combos[0]!.productos)).toEqual([1, 2, 3]);
    expect(seccion.combos[0]).toMatchObject({ nombre: "Noches de invierno", ocasion: "Para regalar en una cena", precio: { monto: 38900 }, imagen: { url: "/api/medios/file/combo.png", textoAlternativo: "El combo" } });
    expect(SeccionSchema.safeParse(seccion).success).toBe(true);
  });

  it("el orden de los perfumes es el elegido, no el del panel", () => {
    const seccion = aContratoDecantsCombos(bloqueDeCombos([combo([3, 1, 2])]), contexto(cuatro));

    expect(ids(seccion.combos[0]!.productos)).toEqual([3, 1, 2]);
  });

  it("un combo con un perfume inactivo, de otro cliente o que no existe no llega, y los demás sí", () => {
    const productos = [producto(1), producto(2, { activo: false }), producto(3), producto(4, { clienta: OTRA_CLIENTA }), producto(5), producto(6)];
    const seccion = aContratoDecantsCombos(
      bloqueDeCombos([combo([1, 2, 3], { nombre: "Con inactivo" }), combo([1, 3, 4], { nombre: "Con ajeno" }), combo([1, 3, 99], { nombre: "Con fantasma" }), combo([1, 3, 5], { nombre: "Completo" })]),
      contexto(productos),
    );

    expect(seccion.combos.map((c) => c.nombre)).toEqual(["Completo"]);
  });

  it("sin ningún combo que entregar la lista llega vacía: la sección no se dibuja pero no se cae", () => {
    const seccion = aContratoDecantsCombos(bloqueDeCombos([combo([1, 2, 99])]), contexto(cuatro));

    expect(seccion.combos).toEqual([]);
    expect(SeccionSchema.safeParse(seccion).success).toBe(true);
  });

  it("un combo guardado saltando la regla con dos o con cuatro perfumes no llega", () => {
    const seccion = aContratoDecantsCombos(bloqueDeCombos([combo([1, 2]), combo([1, 2, 3, 4]), combo([1, 2, 3], { nombre: "Bien" })]), contexto(cuatro));

    expect(seccion.combos.map((c) => c.nombre)).toEqual(["Bien"]);
  });

  it("en lo publicado un perfume de ejemplo o sin foto saca al combo; en la vista previa llega, con silueta", () => {
    const productos = [producto(1), producto(2, { deEjemplo: true }), producto(3, { imagen: null })];

    expect(aContratoDecantsCombos(bloqueDeCombos([combo([1, 2, 3])]), contexto(productos)).combos).toEqual([]);
    const previa = aContratoDecantsCombos(bloqueDeCombos([combo([1, 2, 3])]), contexto(productos, { vistaPrevia: true }));
    expect(ids(previa.combos[0]!.productos)).toEqual([1, 2, 3]);
    expect(previa.combos[0]!.productos[2]!.imagen).toBeNull();
  });

  it("entrega hasta cuatro combos", () => {
    const seccion = aContratoDecantsCombos(bloqueDeCombos([1, 2, 3, 4, 5].map((n) => combo([1, 2, 3], { nombre: `Combo ${n}` }))), contexto(cuatro));

    expect(seccion.combos).toHaveLength(4);
  });

  describe("la foto del combo marcada como ilustrativa", () => {
    const marcada = { id: 77, url: "/api/medios/file/m.png", textoAlternativo: "Generada", clienta: CLIENTA, esIlustrativa: true };
    const ajena = { id: 78, url: "/api/medios/file/a.png", textoAlternativo: "Ajena", clienta: OTRA_CLIENTA };
    const imagenes = (extra: Record<string, unknown>) =>
      aContratoDecantsCombos(bloqueDeCombos([combo([1, 2, 3], { imagen: marcada }), combo([1, 2, 3], { imagen: ajena })]), contexto(cuatro, extra)).combos.map((c) => c.imagen);

    it("en decants llega como cualquier foto (D8 del rediseño); la de otro cliente no", () => {
      expect(imagenes({ molde: "decants" })).toEqual([{ url: "/api/medios/file/m.png", textoAlternativo: "Generada" }, null]);
    });

    it("en un molde que no las acepta en todo el sitio (perfumes) o sin el dato del molde no llega, aunque una regla fallara", () => {
      expect(imagenes({ molde: "perfumes" })).toEqual([null, null]);
      expect(imagenes({})).toEqual([null, null]);
    });
  });

  it("un precio sin monto llega como a consultar, y uno que no viajó también", () => {
    const seccion = aContratoDecantsCombos(
      bloqueDeCombos([combo([1, 2, 3], { precio: { monto: null, desde: false, promocional: null, promocionHasta: null } }), combo([1, 2, 3], { precio: undefined })]),
      contexto(cuatro),
    );

    expect(seccion.combos.map((c) => c.precio)).toEqual(Array(2).fill({ monto: null, desde: false, promocional: null, promocionHasta: null }));
  });

  it("la acción, el mensaje con {combo} y los textos llegan como se guardaron", () => {
    const seccion = aContratoDecantsCombos(
      { ...bloqueDeCombos([combo([1, 2, 3])]), mensajeDeConsulta: "Hola, quiero el combo {combo}." } as Parameters<typeof aContratoDecantsCombos>[0],
      contexto(cuatro),
    );

    expect(seccion).toMatchObject({ accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: "Hola, quiero el combo {combo}.", textos: { consultar: "Consultar" }, bajada: null });
  });
});

describe("D22 en todo el sitio: lo que el catálogo oculta, las demás secciones tampoco lo muestran", () => {
  const productos = [conUnaSinPrecio(1), sinPrecio(2), producto(3, { presentaciones: [SIN_MONTO, EN_PROMOCION] }), producto(4)];
  const OCULTA = { ...CONTEXTO, productos, ocultarSinPrecio: true };
  const MUESTRA = { ...CONTEXTO, productos };

  /** Un molde que declara D22 para todo el sitio, mientras corre `accion` (para probar la regla sin depender de qué moldes la declaran). */
  function conUnMoldeQueLoDeclara<T>(accion: () => T): T {
    const molde = MOLDES.perfumes as { ocultaSinPrecioEnTodoElSitio?: true };
    molde.ocultaSinPrecioEnTodoElSitio = true;
    try {
      return accion();
    } finally {
      delete molde.ocultaSinPrecioEnTodoElSitio;
    }
  }

  const OCULTAR = { blockType: "catalogo", presentacionesSinPrecio: "ocultar" };

  it("un sitio sin catálogo, o con uno que deja las presentaciones a consultar, no oculta nada, tampoco en un molde que lo declara", () => {
    conUnMoldeQueLoDeclara(() => {
      expect(elSitioOcultaLoQueNoTienePrecio("perfumes", undefined)).toBe(false);
      expect(elSitioOcultaLoQueNoTienePrecio("perfumes", null)).toBe(false);
      expect(elSitioOcultaLoQueNoTienePrecio("perfumes", [])).toBe(false);
      expect(elSitioOcultaLoQueNoTienePrecio("perfumes", [{ blockType: "catalogo" }])).toBe(false);
      expect(elSitioOcultaLoQueNoTienePrecio("perfumes", [{ blockType: "catalogo", presentacionesSinPrecio: "aConsultar" }, { blockType: "promociones" }])).toBe(false);
      // La opción es del catálogo: la de otra sección con el mismo nombre no cuenta.
      expect(elSitioOcultaLoQueNoTienePrecio("perfumes", [{ blockType: "promociones", presentacionesSinPrecio: "ocultar" }])).toBe(false);
    });
  });

  it("un catálogo con ocultar lo decide para el sitio, esté visible o no, solo en un molde que lo declara", () => {
    conUnMoldeQueLoDeclara(() => expect(elSitioOcultaLoQueNoTienePrecio("perfumes", [{ blockType: "faq" }, OCULTAR])).toBe(true));
  });

  it("el molde real de decants lo declara: su catálogo con ocultar decide para todo el sitio, y con «a consultar» no decide nada", () => {
    // Sin simular nada: el molde de `MOLDES`. Si `MOLDE_DECANTS` deja de declararlo, el sitio de decants muestra de nuevo en las
    // promociones, los combos y el lujo lo que su catálogo oculta.
    expect(MOLDES.decants.ocultaSinPrecioEnTodoElSitio).toBe(true);
    expect(elSitioOcultaLoQueNoTienePrecio("decants", [{ blockType: "faq" }, OCULTAR])).toBe(true);
    expect(elSitioOcultaLoQueNoTienePrecio("decants", [{ blockType: "catalogo", presentacionesSinPrecio: "aConsultar" }])).toBe(false);
    expect(elSitioOcultaLoQueNoTienePrecio("decants", [])).toBe(false);
  });

  it("con el molde real de decants, las promociones de un sitio con el catálogo en «ocultar» salen sin las presentaciones sin monto", () => {
    const bloque = { id: "p", blockType: "promociones", variante: "precios", visible: true, titulo: "Promos", bajada: null, ...CONSULTA, textos: { consultar: "Consultar" } } as unknown as Parameters<typeof aContratoPromociones>[0];
    const ocultarSinPrecio = elSitioOcultaLoQueNoTienePrecio("decants", [OCULTAR]);

    const conElMolde = aContratoPromociones(bloque, { ...CONTEXTO, productos, ocultarSinPrecio });
    const sinElMolde = aContratoPromociones(bloque, { ...CONTEXTO, productos, ocultarSinPrecio: elSitioOcultaLoQueNoTienePrecio("perfumes", [OCULTAR]) });

    expect(conElMolde.productos[0]!.presentaciones.map((p) => p.etiqueta)).toEqual(["frasco de 100 ml"]);
    expect(sinElMolde.productos[0]!.presentaciones.map((p) => p.etiqueta)).toEqual(["decant de 10 ml", "frasco de 100 ml"]);
  });

  it("en un molde que no lo declara, ninguno de hoy salvo el de decants, o que no existe, el catálogo con ocultar no decide nada fuera de sí", () => {
    for (const molde of Object.keys(MOLDES).filter((clave) => clave !== "decants")) expect(elSitioOcultaLoQueNoTienePrecio(molde, [OCULTAR]), molde).toBe(false);
    expect(elSitioOcultaLoQueNoTienePrecio("noExiste", [OCULTAR])).toBe(false);
    expect(elSitioOcultaLoQueNoTienePrecio(undefined, [OCULTAR])).toBe(false);
    expect(elSitioOcultaLoQueNoTienePrecio("toString", [OCULTAR])).toBe(false);
  });

  it("las promociones sin la opción traen todo lo que tiene una vigente; con ella, sin las presentaciones sin monto", () => {
    const bloque = { id: "p", blockType: "promociones", variante: "precios", visible: true, titulo: "Promos", bajada: null, ...CONSULTA, textos: { consultar: "Consultar" } } as unknown as Parameters<typeof aContratoPromociones>[0];

    const antes = aContratoPromociones(bloque, MUESTRA);
    const despues = aContratoPromociones(bloque, OCULTA);

    expect(antes.productos[0]!.presentaciones.map((p) => p.etiqueta)).toEqual(["decant de 10 ml", "frasco de 100 ml"]);
    expect(ids(antes.productos)).toEqual([3]);
    expect(ids(despues.productos)).toEqual([3]);
    expect(despues.productos[0]!.presentaciones.map((p) => p.etiqueta)).toEqual(["frasco de 100 ml"]);
  });

  it("los destacados sin la opción traen el producto sin precio; con ella, no", () => {
    const bloque = { id: "d", blockType: "destacados", variante: "tira", visible: true, titulo: "Destacados", bajada: null, productos: [1, 2, 4], ...CONSULTA, textos: { consultar: "C", salida: "S", corazon: "C", fondo: "F", cerrar: "X" } } as unknown as Parameters<typeof aContratoDestacados>[0];

    expect(ids(aContratoDestacados(bloque, MUESTRA).productos)).toEqual([1, 2, 4]);
    const oculta = aContratoDestacados(bloque, OCULTA);
    expect(ids(oculta.productos)).toEqual([1, 4]);
    expect(oculta.productos[0]!.presentaciones.map((p) => p.etiqueta)).toEqual(["decant de 5 ml"]);
  });

  it("la pasarela sin la opción trae la diapositiva del producto sin precio; con ella, no", () => {
    const bloque = {
      id: "r",
      blockType: "pasarelaDeProductos",
      variante: "escenario",
      visible: true,
      titulo: null,
      diapositivas: [{ producto: 1, material: "a" }, { producto: 2, material: "b" }, { producto: 4, material: "c" }],
      ...CONSULTA,
      textos: { consultar: "Consultar", anterior: "Anterior", siguiente: "Siguiente" },
    } as unknown as Parameters<typeof aContratoPasarelaDeProductos>[0];

    expect(aContratoPasarelaDeProductos(bloque, MUESTRA).diapositivas.map((d) => d.material)).toEqual(["a", "b", "c"]);
    const oculta = aContratoPasarelaDeProductos(bloque, OCULTA);
    expect(oculta.diapositivas.map((d) => d.material)).toEqual(["a", "c"]);
    expect(oculta.diapositivas[0]!.producto.presentaciones.map((p) => p.etiqueta)).toEqual(["decant de 5 ml"]);
  });

  it("el producto estrella sin la opción trae el producto sin precio; con ella, llega nulo, y uno con precio llega solo con sus presentaciones con monto", () => {
    const bloque = (producto: number) =>
      ({
        id: "e",
        blockType: "productoEstrella",
        variante: "secuencia",
        visible: true,
        titulo: "El perfume del mes",
        producto,
        material: "estrella",
        momentos: [{ titulo: "Salida", texto: "Lo primero." }, { titulo: "Fondo", texto: "Lo último." }],
        boton: { texto: "Consultar", accion: { tipo: "whatsapp", mensaje: null } },
      }) as unknown as Parameters<typeof aContratoProductoEstrella>[0];

    expect(aContratoProductoEstrella(bloque(2), MUESTRA).producto?.id).toBe(2);
    expect(aContratoProductoEstrella(bloque(2), OCULTA).producto).toBeNull();
    expect(aContratoProductoEstrella(bloque(1), OCULTA).producto?.presentaciones.map((p) => p.etiqueta)).toEqual(["decant de 5 ml"]);
  });

  it("un combo con un perfume sin ninguna presentación con precio no llega con la opción, y con un perfume con alguna sí", () => {
    const conLosDos = [conUnaSinPrecio(1), producto(2), producto(3)];
    const conUnoSinPrecio = [conUnaSinPrecio(1), sinPrecio(2), producto(3)];

    expect(aContratoDecantsCombos(bloqueDeCombos([combo([1, 2, 3])]), { ...CONTEXTO, productos: conUnoSinPrecio }).combos).toHaveLength(1);
    expect(aContratoDecantsCombos(bloqueDeCombos([combo([1, 2, 3])]), { ...CONTEXTO, productos: conUnoSinPrecio, ocultarSinPrecio: true }).combos).toEqual([]);
    const completo = aContratoDecantsCombos(bloqueDeCombos([combo([1, 2, 3])]), { ...CONTEXTO, productos: conLosDos, ocultarSinPrecio: true });
    expect(completo.combos[0]!.productos[0]!.presentaciones.map((p) => p.etiqueta)).toEqual(["decant de 5 ml"]);
  });

  it("el catálogo sigue con su propia opción: la de la sección, no la del sitio", () => {
    // Quien arma el catálogo parte de `productosDelContexto`, que no filtra: la opción de cada catálogo decide lo suyo.
    expect(ids(productosDelContexto(OCULTA))).toEqual([1, 2, 3, 4]);
    expect(productosDelContexto(OCULTA)[1]!.presentaciones).toHaveLength(1);
  });
});

describe("«Qué es un decant»", () => {
  const foto = { id: 5, url: "/api/medios/file/d.png", textoAlternativo: "La botella y el decant", clienta: CLIENTA };

  function bloque(datos: Record<string, unknown> = {}) {
    return {
      id: "q",
      blockType: "decantsQueEs",
      variante: "fotoYExplicacion",
      visible: true,
      titulo: "Qué es un decant",
      explicacion: "Un poco de perfume en un frasquito.",
      frasco: "",
      imagen: foto,
      leyenda: "El decant junto a la botella.",
      boton: { texto: "Ver los perfumes", accion: { tipo: "seccion", destino: "catalogo" } },
      ...datos,
    } as unknown as Parameters<typeof aContratoDecantsQueEs>[0];
  }

  it("en fotoYExplicacion llega con su foto y su leyenda; lo vacío llega nulo", () => {
    const seccion = aContratoDecantsQueEs(bloque(), CONTEXTO);

    expect(seccion).toMatchObject({ tipo: "decantsQueEs", variante: "fotoYExplicacion", imagen: { url: "/api/medios/file/d.png" }, leyenda: "El decant junto a la botella.", frasco: null });
    expect(SeccionSchema.safeParse(seccion).success).toBe(true);
  });

  it("en definicion la foto no se dibuja y llega nula, aunque haya una guardada", () => {
    const seccion = aContratoDecantsQueEs(bloque({ variante: "definicion" }), CONTEXTO);

    expect(seccion.imagen).toBeNull();
    expect(SeccionSchema.safeParse(seccion).success).toBe(true);
  });

  it("en la vista previa sin foto llega nula (silueta); en lo publicado, una foto de otro cliente sale con la dirección vacía y no nula", () => {
    expect(aContratoDecantsQueEs(bloque({ imagen: null }), { ...CONTEXTO, vistaPrevia: true }).imagen).toBeNull();
    expect(aContratoDecantsQueEs(bloque({ imagen: { ...foto, clienta: OTRA_CLIENTA } }), CONTEXTO).imagen).toMatchObject({ url: "" });
  });

  it("el botón es opcional: a medias, nulo", () => {
    expect(aContratoDecantsQueEs(bloque({ boton: { texto: "Ver los perfumes", accion: { tipo: null } } }), CONTEXTO).boton).toBeNull();
    expect(aContratoDecantsQueEs(bloque({ boton: undefined }), CONTEXTO).boton).toBeNull();
    expect(aContratoDecantsQueEs(bloque(), CONTEXTO).boton).toEqual({ texto: "Ver los perfumes", accion: { tipo: "seccion", destino: "catalogo" } });
  });
});

describe("«Cómo pedir»", () => {
  function bloque(datos: Record<string, unknown> = {}) {
    return {
      id: "c",
      blockType: "decantsComoPedir",
      variante: "pasos",
      visible: true,
      titulo: "Cómo pedir",
      pasos: [1, 2, 3].map((n) => ({ id: `p${n}`, titulo: `Paso ${n}`, texto: `Texto ${n}` })),
      mediosDePago: "Efectivo o transferencia.",
      zonaDeEntrega: "",
      textos: { mediosDePago: "Cómo se paga", zonaDeEntrega: "Dónde entregamos" },
      boton: null,
      ...datos,
    } as unknown as Parameters<typeof aContratoDecantsComoPedir>[0];
  }

  it("llega con sus tres pasos, los datos que hay y los rótulos de sus dos filas; lo que no hay llega nulo", () => {
    const seccion = aContratoDecantsComoPedir(bloque(), CONTEXTO);

    expect(seccion.pasos).toEqual([1, 2, 3].map((n) => ({ titulo: `Paso ${n}`, texto: `Texto ${n}` })));
    expect(seccion).toMatchObject({ mediosDePago: "Efectivo o transferencia.", zonaDeEntrega: null, textos: { mediosDePago: "Cómo se paga", zonaDeEntrega: "Dónde entregamos" }, boton: null });
    expect(SeccionSchema.safeParse(seccion).success).toBe(true);
  });

  it("un guardado con dos o cuatro pasos (saltando la regla) no cumple el contrato, y el armado no lo disimula", () => {
    const dos = aContratoDecantsComoPedir(bloque({ pasos: [{ titulo: "Uno", texto: "a" }, { titulo: "Dos", texto: "b" }] }), CONTEXTO);

    expect(dos.pasos).toHaveLength(2);
    expect(SeccionSchema.safeParse(dos).success).toBe(false);
  });
});
