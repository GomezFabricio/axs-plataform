import { describe, expect, it } from "vitest";
import {
  CLAVES_DE_DOCUMENTO_LEGAL,
  FAMILIAS,
  MARCAS_DE_AXS,
  MARCAS_DE_LOS_DOCUMENTOS_LEGALES,
  MOLDES,
  PLANTILLAS,
  PLANTILLA_AXS,
  TITULOS_DE_LOS_DOCUMENTOS,
  VAN_AL_INICIO,
  aplicarPlantilla,
  rutasAReemplazar,
} from "../src";
import { esTextoAReemplazar } from "../src/catalogo/reemplazar";

/**
 * La plantilla del molde de Axs (secciones 7, 8 y 25 del diseño del sitio de Axs). Lo que vale para toda plantilla (una sección por
 * tipo, el contrato, los marcadores) lo prueba `plantilla.test.ts`; acá, lo de Axs. Los topes de cada texto los prueba la carga del CMS
 * (`carga-del-sitio-de-axs.test.ts`), que pasa la plantilla por las reglas de cada guardado.
 */

const GENERACION = { nombre: "Axs", marca: "Axs" };

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Cada texto de un valor, también los marcados con `reemplazar`, con la ruta de sus campos (sin las posiciones de las listas). */
function textosDe(valor: unknown, ruta = "", salida: Array<{ ruta: string; texto: string }> = []): Array<{ ruta: string; texto: string }> {
  if (typeof valor === "string") salida.push({ ruta, texto: valor });
  else if (Array.isArray(valor)) for (const elemento of valor) textosDe(elemento, ruta, salida);
  else if (esRegistro(valor) && typeof valor["aReemplazar"] === "string") salida.push({ ruta, texto: valor["aReemplazar"] });
  else if (esRegistro(valor)) for (const [clave, hijo] of Object.entries(valor)) textosDe(hijo, ruta ? `${ruta}.${clave}` : clave, salida);
  return salida;
}

/** Los textos de las secciones, con la ruta que usa `MARCAS_DE_AXS`: `<tipo>.<camino del campo>`. */
function textosDeLasSecciones(): Array<{ ruta: string; texto: string }> {
  return PLANTILLA_AXS.secciones.flatMap(({ tipo, ...resto }) => textosDe(resto, tipo));
}

/** La sección de los rubros de la plantilla. */
function seccionDeRubros() {
  const rubros = PLANTILLA_AXS.secciones.find((seccion) => seccion.tipo === "axsRubros");
  if (rubros?.tipo !== "axsRubros") throw new Error("La plantilla no tiene rubros");
  return rubros;
}

describe("la plantilla del molde de Axs", () => {
  it("tiene una sección por tipo del molde, en el orden de la sección 7, con testimonios y lujo ocultos", () => {
    expect(PLANTILLAS.axs).toBe(PLANTILLA_AXS);
    expect(PLANTILLA_AXS.molde).toBe("axs");
    expect(PLANTILLA_AXS.secciones.map((seccion) => seccion.tipo)).toEqual(Object.keys(MOLDES.axs.tipos));
    expect(PLANTILLA_AXS.secciones.filter((seccion) => !seccion.visible).map((seccion) => seccion.tipo)).toEqual(["testimonios", "axsLujo"]);
    expect(MOLDES.axs.paletas).toContain(PLANTILLA_AXS.ajustes.paleta);
    expect(PLANTILLA_AXS.ajustes.paleta).toBe("axsDia");
  });

  it("las visibles no repiten un mismo diseño tres veces seguidas, ni en el documento ni en lo que dibuja el inicio (D40)", () => {
    const visibles = PLANTILLA_AXS.secciones.filter((seccion) => seccion.visible);
    const delInicio = visibles.filter((seccion) => (VAN_AL_INICIO as readonly string[]).includes(seccion.tipo));
    expect(delInicio.length).toBeGreaterThan(0);
    for (const secuencia of [visibles, delInicio]) {
      const familias = secuencia.map((seccion) => (FAMILIAS[seccion.tipo] as Record<string, string>)[seccion.variante]);
      for (let i = 2; i < familias.length; i++) expect(familias[i - 2] === familias[i - 1] && familias[i - 1] === familias[i], `de la ${i - 1} a la ${i + 1}`).toBe(false);
    }
    expect(visibles.length).toBeGreaterThanOrEqual(MOLDES.axs.minimoDeVisibles);
  });

  it("solo los dos documentos legales y el WhatsApp de Axs son textos a reemplazar", () => {
    expect(rutasAReemplazar(PLANTILLA_AXS)).toEqual(["secciones[axsLegales].documentos[].apartados[].texto", "datosDeContacto.whatsapp"]);
  });

  it("lleva los dos documentos, con los títulos de partida, y cada uno con apartados", () => {
    const legales = PLANTILLA_AXS.secciones.find((seccion) => seccion.tipo === "axsLegales");
    if (legales?.tipo !== "axsLegales") throw new Error("La plantilla no tiene legales");
    expect(legales.documentos.map((documento) => documento.documento)).toEqual([...CLAVES_DE_DOCUMENTO_LEGAL]);
    expect(legales.documentos.map((documento) => documento.titulo)).toEqual(CLAVES_DE_DOCUMENTO_LEGAL.map((clave) => TITULOS_DE_LOS_DOCUMENTOS[clave]));
    for (const documento of legales.documentos) {
      expect(documento.actualizadoEl).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(documento.apartados.length, documento.documento).toBeGreaterThanOrEqual(3);
      // Cada apartado, uno por uno: uno solo que quede como definitivo se publicaría sin que un abogado lo haya revisado.
      for (const apartado of documento.apartados) expect(esTextoAReemplazar(apartado.texto), `${documento.documento}: ${String(apartado.titulo)}`).toBe(true);
    }
  });

  it("ningún texto tiene raya", () => {
    const textos = [...textosDeLasSecciones(), ...textosDe(PLANTILLA_AXS.ajustes, "ajustes")];
    expect(textos.length).toBeGreaterThan(100);
    for (const { ruta, texto } of textos) expect(texto, ruta).not.toMatch(/[—―]/);
  });

  it("ningún texto dice la frase del competidor: nada se arma «en minutos» (diseño, sección 5; D114)", () => {
    const textos = [...textosDeLasSecciones(), ...textosDe(PLANTILLA_AXS.ajustes, "ajustes")];

    expect(textos.filter(({ texto }) => /en minutos/i.test(texto)).map(({ ruta }) => ruta)).toEqual([]);
  });

  it("ningún monto ni plazo de cobros queda escrito en un texto que no admite marca (los precios salen de la lista, los plazos de los parámetros)", () => {
    for (const { ruta, texto } of textosDeLasSecciones()) {
      expect(texto, ruta).not.toMatch(/\$/);
      expect(texto, ruta).not.toMatch(/\b\d+\s*(?:días|dias)\s+corridos/i);
    }
    // El único plazo que dice un texto es el de entrega del a medida, que es del producto y no de un parámetro (sección 8.5).
    const conDias = textosDeLasSecciones().filter(({ texto }) => /\b\d+\s+días\b/.test(texto));
    expect(conDias.map(({ ruta }) => ruta).sort()).toEqual(["axsAMedida.plazo", "axsAMedida.seo.descripcion"]);
  });

  it("cada marca de un texto es de las que admite su campo, y cada campo con marcas las usa todas", () => {
    const permitidas = MARCAS_DE_AXS as Readonly<Record<string, readonly string[]>>;
    const conMarcas = new Set<string>();
    // Los documentos legales tienen sus marcas por documento (MARCAS_DE_LOS_DOCUMENTOS_LEGALES, D112): los mira el test de abajo.
    for (const { ruta, texto } of textosDeLasSecciones().filter(({ ruta }) => !ruta.startsWith("axsLegales."))) {
      const marcas = texto.match(/\{[^{}]*\}/g) ?? [];
      if (marcas.length > 0) conMarcas.add(ruta);
      for (const marca of marcas) expect(permitidas[ruta] ?? [], `${ruta}: ${marca}`).toContain(marca);
    }
    for (const [camino, marcas] of Object.entries(permitidas)) {
      expect(conMarcas.has(camino), camino).toBe(true);
      // Un camino dentro de una lista tiene un texto por fila (los apartados de los dos documentos legales): alguno usa cada marca.
      const textos = textosDeLasSecciones().filter(({ ruta }) => ruta === camino).map(({ texto }) => texto);
      for (const marca of marcas) expect(textos.some((texto) => texto.includes(marca)), `${camino}: ${marca}`).toBe(true);
    }
  });

  it("el texto de partida del arrepentimiento dice el plazo con la marca {plazo}, que la página del botón llena con el parámetro de cobros (D111)", () => {
    const legales = PLANTILLA_AXS.secciones.find((seccion) => seccion.tipo === "axsLegales");
    if (legales?.tipo !== "axsLegales") throw new Error("La plantilla no tiene legales");
    const arrepentimiento = legales.documentos.find((documento) => documento.documento === "arrepentimiento");
    const textos = textosDe(arrepentimiento?.apartados ?? []).map(({ texto }) => texto);
    expect(textos.filter((texto) => texto.includes("{plazo}"))).toHaveLength(1);
    expect(textos.join(" ")).not.toContain("el plazo que fija la ley");
    // Cada documento lleva solo las marcas que admite (D112): la privacidad, ninguna.
    for (const documento of legales.documentos) {
      const marcas = textosDe(documento.apartados).flatMap(({ texto }) => texto.match(/\{[^{}]*\}/g) ?? []);
      for (const marca of marcas) expect(MARCAS_DE_LOS_DOCUMENTOS_LEGALES[documento.documento] as readonly string[], `${documento.documento}: ${marca}`).toContain(marca);
    }
  });

  it("trae los textos de la maqueta aprobada que antes no tenían campo (D3): la garantía con {plazo}, la nota de los extras y los dos cierres", () => {
    const planes = PLANTILLA_AXS.secciones.find((seccion) => seccion.tipo === "axsPlanes");
    const aMedida = PLANTILLA_AXS.secciones.find((seccion) => seccion.tipo === "axsAMedida");
    if (planes?.tipo !== "axsPlanes" || aMedida?.tipo !== "axsAMedida") throw new Error("La plantilla no tiene planes o a medida");

    expect(planes.textos.garantia).toBe("Tenés {plazo} desde tu primer pago para arrepentirte, sin explicar nada.");
    expect(planes.textos.textoDelEnlaceDeLaGarantia).toBe("Cómo arrepentirte");
    expect(planes.textos.notaDeLosExtras).toBe("una sola vez");
    expect(planes.cierre).toEqual({
      titulo: "Miralo antes de pagar.",
      texto: "El alta te muestra tu sitio con tu nombre y el precio final, con el descuento si elegís el año.",
      textoDelBoton: "Armá tu sitio",
      textoDelSecundario: "Prefiero hablar con alguien",
    });
    expect(aMedida.cierre).toEqual({
      titulo: "Contanos qué vendés.",
      texto: "Te respondemos con una propuesta y el precio del diseño para tu caso.",
      textoDelBoton: "Pedí tu sitio a medida",
      textoDelSecundario: "Escribinos primero",
    });
  });

  it("cada rubro trae una muestra por paleta de su molde, la primera la de la maqueta, sin repetir", () => {
    const rubros = PLANTILLA_AXS.secciones.find((seccion) => seccion.tipo === "axsRubros");
    if (rubros?.tipo !== "axsRubros") throw new Error("La plantilla no tiene rubros");
    expect(rubros.rubros.map((rubro) => rubro.muestras.map((muestra) => muestra.paleta))).toEqual([
      ["lapacho", "banado", "laguna", "noche"],
      ["lapacho", "banado", "laguna", "noche"],
      ["azahar", "iris", "oud"],
    ]);
    for (const rubro of rubros.rubros) {
      const delMolde: readonly string[] = MOLDES[rubro.rubro].paletas;
      for (const muestra of rubro.muestras) expect(delMolde).toContain(muestra.paleta);
      expect(new Set(rubro.muestras.map((muestra) => muestra.paleta)).size).toBe(rubro.muestras.length);
    }
  });

  it("el inicio de la plantilla nombra marcas y comercios, no perfumerías", () => {
    const portada = PLANTILLA_AXS.secciones.find((seccion) => seccion.tipo === "axsPortada");
    if (portada?.tipo !== "axsPortada") throw new Error("La plantilla no tiene portada");
    expect(PLANTILLA_AXS.ajustes.seo.titulo).toBe("Axs · Sitios para marcas y comercios de Formosa");
    expect(PLANTILLA_AXS.ajustes.pie.descripcion).toBe("Sitios para marcas personales y comercios de Formosa.");
    expect(portada.texto).toBe("Sitios para marcas personales y comercios de Formosa. Lo cambiás vos desde el celular y pagás por mes.");
    expect(seccionDeRubros().texto).toBe("Cada molde trae las secciones que ese negocio necesita, ya diseñadas, y sus paletas. Hoy hay dos rubros: marca personal y comercios.");
    // La leyenda de la portada habla de sus capturas (Rocío y Acosta), que no cambian.
    expect(portada.leyenda).toBe("Rocío Villalba y Perfumería Acosta, en cinco de sus paletas. Son sitios de muestra: las dos son inventadas.");
  });

  it("perfumerías es un caso de comercios", () => {
    const rubros = seccionDeRubros().rubros;
    expect(rubros.map((rubro) => [rubro.rubro, rubro.esUnCasoDe])).toEqual([
      ["marcaPersonal", null],
      ["comercios", null],
      ["perfumes", "comercios"],
    ]);
  });

  it("el rubro de comercios trae su frase, lo que trae, el ejemplo de Tienda Costanera y su SEO", () => {
    const comercios = seccionDeRubros().rubros.find((rubro) => rubro.rubro === "comercios");
    expect(comercios).toMatchObject({
      nombre: "Comercios",
      frase: "Para quien muestra productos o servicios con precio: una tienda de ropa, una zapatería, una barbería.",
      loQueTrae: ["Catálogo con categorías y filtros", "Precios por talle, color u opción", "Pedidos por WhatsApp con el producto elegido"],
      ejemplos: [{ nombre: "Tienda Costanera", imagen: null, inventado: true, aclaracion: "Sitio de muestra. Tienda Costanera es un negocio inventado.", enlace: null }],
      seo: {
        titulo: "Sitio para comercios · Axs",
        descripcion: "Un sitio para quien vende productos o servicios: catálogo con categorías, precios por opción, promociones y pedidos por WhatsApp.",
        imagen: null,
      },
    });
  });

  it("las muestras de comercios son sus cuatro paletas", () => {
    const comercios = seccionDeRubros().rubros.find((rubro) => rubro.rubro === "comercios");
    expect(comercios?.muestras).toEqual(MOLDES.comercios.paletas.map((paleta) => ({ paleta, imagen: null, imagenCelular: null })));
    expect(MOLDES.comercios.paletas).toEqual(["lapacho", "banado", "laguna", "noche"]);
  });

  it("todo ejemplo inventado trae su aclaración, y el de Sabrina es real", () => {
    const rubros = PLANTILLA_AXS.secciones.find((seccion) => seccion.tipo === "axsRubros");
    const aMedida = PLANTILLA_AXS.secciones.find((seccion) => seccion.tipo === "axsAMedida");
    if (rubros?.tipo !== "axsRubros" || aMedida?.tipo !== "axsAMedida") throw new Error("La plantilla no tiene rubros o a medida");
    const ejemplos = [...rubros.rubros.flatMap((rubro) => rubro.ejemplos), ...aMedida.ejemplos];
    for (const ejemplo of ejemplos.filter((candidato) => candidato.inventado)) expect(String(ejemplo.aclaracion ?? "").trim(), String(ejemplo.nombre)).not.toBe("");
    expect(ejemplos.filter((ejemplo) => !ejemplo.inventado).map((ejemplo) => ejemplo.nombre)).toEqual(["Sabrina Báez, creadora de contenido"]);
  });

  it("nace sin ninguna foto ni video, sin testimonios inventados y con el lujo oculto y su enlace provisorio", () => {
    const aplicada = aplicarPlantilla(PLANTILLA_AXS, GENERACION);
    const json = JSON.stringify(aplicada);
    expect(json).not.toContain("textoAlternativo");
    expect(json).not.toContain('"video"');
    const testimonios = aplicada.secciones.find((seccion) => seccion.tipo === "testimonios");
    expect(testimonios?.tipo === "testimonios" ? testimonios.testimonios : null).toEqual([]);
    const lujo = aplicada.secciones.find((seccion) => seccion.tipo === "axsLujo");
    expect(lujo?.visible).toBe(false);
    expect(lujo?.tipo === "axsLujo" ? lujo.enlaceALaDemo : null).toEqual({ texto: "Ver la sección en Decants", url: "https://decants.example" });
  });

  it("aplicar pone el nombre de Axs en el pie y no deja ninguna marca de la generación", () => {
    const aplicada = aplicarPlantilla(PLANTILLA_AXS, GENERACION);
    expect(aplicada.ajustes.pie.nombre).toBe("Axs");
    expect(aplicada.ajustes.pie.nota).toBe("Axs, Formosa.");
    const json = JSON.stringify(aplicada);
    expect(json).not.toContain("{nombre}");
    expect(json).not.toContain("{marca}");
    expect(json).not.toContain("aReemplazar");
    expect(JSON.stringify(PLANTILLA_AXS)).toContain("{nombre}");
  });
});
