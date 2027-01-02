import { describe, expect, it } from "vitest";
import { armarMolde, MOLDES, NOMBRE_PROVISORIO_DE_DECANTS, PLANTILLAS, VARIANTES } from "@axs/cms-client";
import { Sitios } from "@/collections/Sitios";
import { datosDeLaPlantilla } from "@/secciones/plantilla";
import { BLOQUES } from "@/secciones/bloques";
import { MENSAJE_DEL_ENFASIS } from "@/secciones/bloques/portada";
import { incumplimientosDeCadaGuardado, type Incumplimiento } from "@/secciones/reglas/cadaGuardado";
import { incumplimientosDeForma } from "@/secciones/reglas/forma";
import type { ContextoDePublicacion } from "@/secciones/reglas/contexto";
import { incumplimientosDePublicacion } from "@/secciones/reglas/publicacion";
import { documentoDeSabrina, indiceDe } from "../../soporte/documentoDeSabrina";
import { FAQ, PROPOSITO, aMedida, cierre, legales, planes, portada, rubros } from "../../soporte/seccionesDeAxs";

/**
 * Cada incumplimiento dice qué regla lo produjo (`regla`): «Primeros pasos» agrupa por ahí y no por el texto del mensaje. Un caso por regla
 * de publicación, y los mensajes de siempre sin cambiar (los tests de cada regla siguen mirándolos).
 */

const GENERACION = { nombre: "Ana Benítez", marca: "Ana en Movimiento" };
const GENERADO = await datosDeLaPlantilla(PLANTILLAS.marcaPersonal!, GENERACION);
const SIN_CONTEXTO: ContextoDePublicacion = { lugares: null, plantilla: null, generacion: null };

function reglasDe(datos: Record<string, unknown>, contexto: Partial<ContextoDePublicacion> = {}, molde = MOLDES.sabrina): string[] {
  return incumplimientosDePublicacion(datos, molde, { ...SIN_CONTEXTO, ...contexto }).map((incumplimiento) => incumplimiento.regla);
}

function seccion(tipo: string, variante: string, extra: Record<string, unknown> = {}, visible = true): Record<string, unknown> {
  return { blockType: tipo, variante, visible, ...extra };
}

describe("la regla de cada incumplimiento de publicación", () => {
  it("un tipo repetido: tiposRepetidos", () => {
    const datos = documentoDeSabrina();
    datos.secciones.push({ ...datos.secciones[indiceDe(datos, "faq")] });

    expect(reglasDe(datos)).toEqual(["tiposRepetidos"]);
  });

  it("una obligatoria oculta: obligatorias", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "sabrinaHero");
    datos.secciones[lugar] = { ...datos.secciones[lugar], visible: false };

    expect(reglasDe(datos)).toContain("obligatorias");
  });

  it("una portada que no va primera: alPrincipio", () => {
    const datos = documentoDeSabrina();
    const [portada, ...resto] = datos.secciones;
    datos.secciones = [...resto, portada as Record<string, unknown>];

    expect(reglasDe(datos)).toContain("alPrincipio");
  });

  it("tres seguidas con el mismo diseño: mismaFamilia", () => {
    const conPreguntas = armarMolde({ ...MOLDES.sabrina, tipos: { ...MOLDES.sabrina.tipos, faq: ["acordeon", "abierta"] } });
    const faq = (variante: "acordeon" | "abierta") => seccion("faq", variante, { items: [{}] });
    const datos = documentoDeSabrina();
    datos.secciones = [datos.secciones[0] as Record<string, unknown>, faq("acordeon"), faq("abierta"), faq("acordeon")];

    expect(reglasDe(datos, {}, conPreguntas)).toContain("mismaFamilia");
  });

  it("dos testimonios destacados: destacado", () => {
    const datos = documentoDeSabrina();
    const lista = (datos.secciones[indiceDe(datos, "testimonios")] as Record<string, unknown>)["testimonios"] as Array<Record<string, unknown>>;
    lista.forEach((testimonio, indice) => (testimonio["destacado"] = indice < 2));

    expect(reglasDe(datos)).toEqual(["destacado"]);
  });

  it("una lista sin sus elementos: listaVacia", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "faq");
    datos.secciones[lugar] = { ...datos.secciones[lugar], items: [] };

    expect(reglasDe(datos)).toEqual(["listaVacia"]);
  });

  it("el nombre provisorio de decants: nombreProvisorio", () => {
    const datos = { molde: "decants", nombre: NOMBRE_PROVISORIO_DE_DECANTS, secciones: [] };

    expect(reglasDe(datos, { plantilla: PLANTILLAS.decants! }, MOLDES.decants)).toContain("nombreProvisorio");
  });

  it("un texto de ejemplo sin cambiar: textoDeEjemplo", () => {
    const datos = { molde: "marcaPersonal", nombre: GENERACION.nombre, ...structuredClone(GENERADO) };
    const reglas = incumplimientosDePublicacion(datos, MOLDES.marcaPersonal, { ...SIN_CONTEXTO, plantilla: PLANTILLAS.marcaPersonal!, generacion: GENERACION });

    expect(reglas.filter(({ regla }) => regla === "textoDeEjemplo").length).toBeGreaterThan(0);
    expect(reglas.filter(({ mensaje }) => mensaje.includes("todavía tiene el texto de ejemplo")).every(({ regla }) => regla === "textoDeEjemplo")).toBe(true);
  });

  it("una foto que falta en una sección de catálogo: fotoFaltante", () => {
    const datos = {
      molde: "marcaPersonal",
      secciones: [seccion("portada", "retratoAlCostado", { imagen: 1 }), seccion("galeria", VARIANTES.galeria[0]!, { fotos: [{ imagen: 1 }, {}, { imagen: 1 }] })],
    };

    expect(reglasDe(datos, {}, MOLDES.marcaPersonal)).toContain("fotoFaltante");
  });

  describe("las que miran el contexto", () => {
    const delMolde = armarMolde({ ...MOLDES.perfumes, tipos: { ...MOLDES.perfumes.tipos, catalogo: VARIANTES.catalogo } });
    const conCatalogo = {
      molde: "perfumes",
      secciones: [seccion("portada", "retratoAlCostado", { imagen: 1 }), seccion("proposito", "frase"), seccion("catalogo", "grilla")],
    };

    it("un catálogo sin productos: catalogo", () => {
      expect(reglasDe(conCatalogo, { productosActivos: 0 }, delMolde)).toContain("catalogo");
    });

    it("un producto de ejemplo activo: productoDeEjemplo", () => {
      expect(reglasDe(conCatalogo, { productosActivos: 3, productosDeEjemplo: ["Nocturno"] }, delMolde)).toEqual(["productoDeEjemplo"]);
    });

    it("el texto de ejemplo de un producto que ya es del cliente: textoDeEjemploDeUnProducto", () => {
      const contexto = { productosActivos: 3, productosConTextoDeEjemplo: [{ nombre: "Mío", texto: "casa" as const }] };

      expect(reglasDe(conCatalogo, contexto, delMolde)).toEqual(["textoDeEjemploDeUnProducto"]);
    });

    it("una foto ilustrativa en los ajustes: fotoIlustrativa", () => {
      const datos = { ...conCatalogo, seo: { imagen: 9 } };

      expect(reglasDe(datos, { productosActivos: 3, fotosIlustrativas: new Set([9]) }, delMolde)).toEqual(["fotoIlustrativa"]);
    });

    it("más secciones que lugares: lugares", () => {
      expect(reglasDe(conCatalogo, { productosActivos: 3, lugares: 2 }, delMolde)).toEqual(["lugares"]);
    });

    it("la primera publicación de un plan a medida sin el diseño pagado: disenoPagado", () => {
      expect(reglasDe(conCatalogo, { productosActivos: 3, primeraPublicacionAMedida: true, disenoPagado: false }, delMolde)).toEqual(["disenoPagado"]);
    });
  });

  describe("las del sitio de Axs", () => {
    const deAxs = () => ({ molde: "axs", paleta: "axsDia", secciones: [portada(1), PROPOSITO, rubros(1), planes(), aMedida(1), FAQ, cierre(), legales()] as Array<Record<string, unknown>> });
    const lista = (datos: ReturnType<typeof deAxs>, indice: number, campo: string) => datos.secciones[indice]![campo] as Array<Record<string, unknown>>;

    it("un solo plan: faltanPlanes", () => {
      const datos = deAxs();
      lista(datos, 3, "planes").splice(1, 1);

      expect(reglasDe(datos, {}, MOLDES.axs)).toEqual(["faltanPlanes"]);
    });

    it("un solo documento legal: faltanDocumentos", () => {
      const datos = deAxs();
      lista(datos, 7, "documentos").splice(1, 1);

      expect(reglasDe(datos, {}, MOLDES.axs)).toEqual(["faltanDocumentos"]);
    });

    it("un ejemplo inventado sin aclaración: ejemploSinAclaracion", () => {
      const datos = deAxs();
      lista(datos, 4, "ejemplos")[0]!["aclaracion"] = "";

      expect(reglasDe(datos, {}, MOLDES.axs)).toEqual(["ejemploSinAclaracion"]);
    });

    it("tres del inicio seguidas con el mismo diseño: mismaFamilia", () => {
      const datos = deAxs();
      datos.secciones = [portada(1), rubros(1), FAQ, { blockType: "axsPanel", variante: "celulares", visible: true, capturas: [] }, aMedida(1), planes(), cierre(), legales()];

      expect(reglasDe(datos, {}, MOLDES.axs)).toEqual(["mismaFamilia"]);
    });

    it("una portada sin foto: fotoFaltante", () => {
      const datos = deAxs();
      delete datos.secciones[0]!["imagen"];

      expect(reglasDe(datos, {}, MOLDES.axs)).toEqual(["fotoFaltante"]);
    });
  });

  it("una pasarela de giros sin un catálogo en vitrina: pasarelaDeGiros", () => {
    const datos = { molde: "decants", secciones: [seccion("pasarelaDeProductos", "giros")] };

    expect(reglasDe(datos, { productosActivos: 3 }, MOLDES.decants)).toContain("pasarelaDeGiros");
  });

  it("un botón hacia una sección que no se ve: accionHaciaSeccion", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "sabrinaPilares");
    datos.secciones[lugar] = { ...datos.secciones[lugar], visible: false };

    expect(reglasDe(datos)).toEqual(["accionHaciaSeccion"]);
  });
});

describe("la regla de cada incumplimiento de cada guardado", () => {
  it("un tipo que el molde no ofrece: molde", () => {
    const datos = { molde: "marcaPersonal", secciones: [{ blockType: "sabrinaHero", variante: "x", visible: true }] };

    expect(incumplimientosDeCadaGuardado(datos, Sitios.fields, BLOQUES).map(({ regla }) => regla)).toContain("molde");
  });

  it("un texto más largo de lo que admite: campo", () => {
    const datos = { molde: "marcaPersonal", secciones: [{ blockType: "faq", variante: "acordeon", visible: true, items: [{ pregunta: "x".repeat(5_000) }] }] };

    expect(incumplimientosDeCadaGuardado(datos, Sitios.fields, BLOQUES).map(({ regla }) => regla)).toContain("campo");
  });

  it("un énfasis que no es parte del título de la portada con giro: campo", () => {
    const datos = { molde: "decants", secciones: [{ blockType: "portada", variante: "giro", visible: true, titulo: "Perfumes de nicho", enfasis: "verano" }] };
    const delEnfasis = incumplimientosDeCadaGuardado(datos, Sitios.fields, BLOQUES).filter(({ mensaje }) => mensaje === MENSAJE_DEL_ENFASIS);

    expect(delEnfasis.map(({ regla }) => regla)).toEqual(["campo"]);
  });

  it("una marca que el texto no admite: marca", () => {
    const rubrosConUnaMarcaMala = { ...rubros(1), rubros: [{ ...(rubros(1)["rubros"] as Array<Record<string, unknown>>)[0], textoDeLugares: "Hasta {monto}." }] };
    const datos = { molde: "axs", secciones: [rubrosConUnaMarcaMala] };

    expect(incumplimientosDeCadaGuardado(datos, Sitios.fields, BLOQUES).map(({ regla }) => regla)).toEqual(["marca"]);
  });

  it("un rubro repetido: unaSolaVez", () => {
    const lista = rubros(1);
    const [primero] = lista["rubros"] as Array<Record<string, unknown>>;
    const datos = { molde: "axs", secciones: [{ ...lista, rubros: [primero, primero] }] };

    expect(incumplimientosDeCadaGuardado(datos, Sitios.fields, BLOQUES).map(({ regla }) => regla)).toEqual(["unaSolaVez"]);
  });

  it("una paleta de otro rubro en las muestras: paletaDeLasMuestras", () => {
    const lista = rubros(1);
    const [primero] = lista["rubros"] as Array<Record<string, unknown>>;
    const muestras = [{ paleta: "azahar", imagen: 1, imagenCelular: 1 }];
    const datos = { molde: "axs", secciones: [{ ...lista, rubros: [{ ...primero, muestras }] }] };

    expect(incumplimientosDeCadaGuardado(datos, Sitios.fields, BLOQUES).map(({ regla }) => regla)).toEqual(["paletaDeLasMuestras"]);
  });

  it("un valor con la forma que no es: forma", () => {
    const incumplimientos: Incumplimiento[] = incumplimientosDeForma({ seo: "no es un grupo" }, Sitios.fields, BLOQUES);

    expect(incumplimientos.map(({ regla }) => regla)).toEqual(["forma"]);
  });
});
