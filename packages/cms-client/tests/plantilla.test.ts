import { describe, expect, it } from "vitest";
import {
  MINIMO_PARA_FILTROS,
  MOLDES,
  PLANTILLAS,
  PLANTILLA_MARCA_PERSONAL,
  SeccionSchema,
  ContenidoDeSitioSchema,
  aplicarPlantilla,
  esTipoDeLujo,
  reemplazar,
  rutasAReemplazar,
  textosDeEjemploDelProducto,
  textosQueSiguenDeEjemplo,
  type ClaveMoldeVigente,
  type DatosDeSitioNuevo,
  type Plantilla,
} from "../src";
import { FAMILIAS } from "../src/catalogo/claves";
import { esTextoAReemplazar } from "../src/catalogo/reemplazar";
import { contenidoDeRocio } from "../src/fixtures";

/**
 * La plantilla de un molde y la comparación que decide si un texto sigue siendo de ejemplo (diseño, sección 7). La
 * comparación mira el documento en la forma en que lo guarda Payload: el tipo en `blockType`, cada lista de textos
 * sueltos como filas `{ texto }` y sin los `null`. Los mensajes los arma el CMS (`textoDeEjemplo.test.ts`).
 */

const GENERACION = { nombre: "Ana Benítez", marca: "Ana en Movimiento" };

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Un valor del contrato en la forma de Payload: cada texto suelto de una lista como `{ texto }`, sin los `null`. */
function enFormaDePayload(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map((elemento) => (typeof elemento === "string" ? { texto: elemento } : enFormaDePayload(elemento)));
  if (!esRegistro(valor)) return valor;
  return Object.fromEntries(Object.entries(valor).filter(([, hijo]) => hijo !== null).map(([clave, hijo]) => [clave, enFormaDePayload(hijo)]));
}

/** El documento de `sitios` de un sitio recién generado con la plantilla, como lo guarda Payload. */
function documentoDe(aplicada: DatosDeSitioNuevo): Record<string, unknown> {
  return {
    molde: "marcaPersonal",
    nombre: GENERACION.nombre,
    ...(enFormaDePayload(aplicada.ajustes) as Record<string, unknown>),
    secciones: aplicada.secciones.map(({ tipo, ...resto }) => ({ blockType: tipo, ...(enFormaDePayload(resto) as Record<string, unknown>) })),
  };
}

function documentoNuevo(): Record<string, unknown> {
  return documentoDe(aplicarPlantilla(PLANTILLA_MARCA_PERSONAL, GENERACION));
}

function seccionDe(documento: Record<string, unknown>, tipo: string): { indice: number; seccion: Record<string, unknown> } {
  const secciones = documento["secciones"] as Array<Record<string, unknown>>;
  const indice = secciones.findIndex((seccion) => seccion["blockType"] === tipo);
  if (indice === -1) throw new Error(`La plantilla no tiene «${tipo}»`);
  return { indice, seccion: secciones[indice]! };
}

function rutasDeEjemplo(documento: Record<string, unknown>): string[] {
  return textosQueSiguenDeEjemplo(documento, PLANTILLA_MARCA_PERSONAL, GENERACION).map(({ ruta }) => ruta);
}

/** Cada texto de un valor (libre o marcado), con la ruta en la forma de `rutasAReemplazar`. */
function textosDe(valor: unknown, ruta: string, salida: Array<{ ruta: string; texto: string }> = []): Array<{ ruta: string; texto: string }> {
  if (typeof valor === "string") salida.push({ ruta, texto: valor });
  else if (Array.isArray(valor)) valor.forEach((elemento) => textosDe(elemento, `${ruta}[]`, salida));
  else if (esRegistro(valor) && typeof valor["aReemplazar"] === "string") salida.push({ ruta, texto: valor["aReemplazar"] });
  else if (esRegistro(valor)) for (const [clave, hijo] of Object.entries(valor)) textosDe(hijo, ruta ? `${ruta}.${clave}` : clave, salida);
  return salida;
}

const CAMPOS_FIJOS = ["tipo", "variante", "visible", "icono"];

/** Los textos de una sección de la plantilla, sin su tipo, su variante ni sus íconos (no son texto que se escribe). */
function textosDeLaSeccion(plantilla: Plantilla, tipo: string): Array<{ ruta: string; texto: string }> {
  const seccion = plantilla.secciones.find((candidata) => candidata.tipo === tipo);
  if (!seccion) return [];
  return Object.entries(seccion)
    .filter(([clave]) => !CAMPOS_FIJOS.includes(clave))
    .flatMap(([clave, hijo]) => textosDe(hijo, `secciones[${tipo}].${clave}`))
    .filter(({ ruta }) => !ruta.endsWith(".icono"));
}

describe("la plantilla de cada molde", () => {
  it("la plantilla tiene una sección por tipo del molde, menos las de lujo, y cumple el contrato después de aplicarla", () => {
    expect(Object.keys(PLANTILLAS)).toEqual(["marcaPersonal", "perfumes", "decants", "axs", "comercios"]);
    for (const [clave, plantilla] of Object.entries(PLANTILLAS) as Array<[ClaveMoldeVigente, Plantilla]>) {
      const molde = MOLDES[clave];
      expect(plantilla.molde).toBe(clave);
      // Las de lujo no nacen de una plantilla: las suma Axs, con los productos y el material que elige (D18 del molde de perfumerías).
      expect(plantilla.secciones.map((seccion) => seccion.tipo).sort()).toEqual(Object.keys(molde.tipos).filter((tipo) => !esTipoDeLujo(tipo)).sort());
      for (const seccion of plantilla.secciones) {
        expect(molde.tipos[seccion.tipo] as readonly string[]).toContain(seccion.variante);
      }
      expect(molde.paletas).toContain(plantilla.ajustes.paleta);
      expect(molde.estilos).toContain(plantilla.ajustes.estiloDeAnimacion);

      const aplicada = aplicarPlantilla(plantilla, GENERACION);
      // El mínimo de los filtros lo decide el molde y lo arma el endpoint: una plantilla puede no escribirlo (la de decants no lo hace).
      // Lo mismo con lo de Axs: los lugares de cada rubro los pone el armado con el parámetro de su molde y el video del lujo se sube desde el
      // panel (la sección nace oculta, sin él): una plantilla no los escribe.
      const conElMinimoDelMolde = aplicada.secciones.map((seccion) => {
        if (seccion.tipo === "catalogo") return { ...seccion, minimoParaFiltros: seccion.minimoParaFiltros ?? molde.minimoParaFiltros ?? MINIMO_PARA_FILTROS };
        if (seccion.tipo === "axsRubros") return { ...seccion, rubros: seccion.rubros.map((rubro) => ({ ...rubro, lugares: 0 })) };
        if (seccion.tipo === "axsLujo") return { ...seccion, video: { url: "" } };
        return seccion;
      });
      for (const seccion of conElMinimoDelMolde) {
        expect(SeccionSchema.safeParse({ id: seccion.tipo, ...seccion }).success, seccion.tipo).toBe(true);
      }
      const visibles = conElMinimoDelMolde.filter((seccion) => seccion.visible);
      expect(visibles.length).toBeGreaterThanOrEqual(molde.minimoDeVisibles);
      const contenido = ContenidoDeSitioSchema.safeParse({
        slug: "ana-benitez",
        ajustes: { ...aplicada.ajustes, nombre: GENERACION.nombre, molde: clave, urlDelSitio: null, bandera: null },
        secciones: visibles.map(({ visible: _visible, ...seccion }) => ({ id: seccion.tipo, ...seccion })),
      });
      expect(contenido.error?.issues ?? []).toEqual([]);
    }
  });

  it("la plantilla completa nace con portada, sobre mí, propuestas, testimonios y contacto visibles y pasa la regla de familias", () => {
    const secciones = PLANTILLA_MARCA_PERSONAL.secciones;
    const visibles = secciones.filter((seccion) => seccion.visible);
    expect(visibles.map((seccion) => seccion.tipo)).toEqual(["portada", "sobreMi", "propuestas", "testimonios", "contacto"]);
    // Las ocho que quedan nacen ocultas, con su texto de ejemplo, y entre todas son los trece tipos del molde.
    expect(secciones.filter((seccion) => !seccion.visible).map((seccion) => seccion.tipo).sort()).toEqual(
      ["cifras", "comoTrabajo", "contenidos", "enlaces", "faq", "galeria", "marcas", "proposito"].sort(),
    );
    expect(secciones.length).toBe(13);
    // La regla 5 del panel: nunca más de dos visibles seguidas con la misma familia (se mira con la variante de cada una).
    const familias = visibles.map((seccion) => (FAMILIAS[seccion.tipo] as Record<string, string>)[seccion.variante]);
    for (let i = 2; i < familias.length; i++) expect(familias[i - 2] === familias[i - 1] && familias[i - 1] === familias[i], `de la ${i - 1} a la ${i + 1}`).toBe(false);
    expect(new Set(familias).size).toBe(familias.length);
  });

  it("las propuestas y los contenidos nacen con su texto a reemplazar, sin precios ni cuentas inventadas", () => {
    const secciones = PLANTILLA_MARCA_PERSONAL.secciones;
    const propuestas = secciones.find((seccion) => seccion.tipo === "propuestas");
    const contenidos = secciones.find((seccion) => seccion.tipo === "contenidos");
    expect(propuestas && "propuestas" in propuestas ? propuestas.propuestas.length : 0).toBeGreaterThanOrEqual(1);
    expect(contenidos && "piezas" in contenidos ? contenidos.piezas.length : 0).toBeGreaterThanOrEqual(2);

    // Un precio inventado se publicaría como del cliente (D51): ninguna propuesta trae monto ni promoción. Las piezas, ninguna dirección.
    for (const propuesta of propuestas && "propuestas" in propuestas ? propuestas.propuestas : []) {
      expect(propuesta.precio, "sin precio").toBeNull();
      expect(propuesta.boton?.accion.tipo ?? "whatsapp", "el botón lleva al WhatsApp del sitio").toBe("whatsapp");
    }
    // Las piezas llevan una dirección de ejemplo que el cliente cambia: `example.com` es un dominio reservado y la regla de los textos de
    // ejemplo no deja publicar la sección mientras siga igual.
    const piezas = contenidos && "piezas" in contenidos ? contenidos.piezas : [];
    for (const pieza of piezas) {
      expect(esTextoAReemplazar(pieza.accion.url), "la dirección es a reemplazar").toBe(true);
      expect(aplicarPlantilla(PLANTILLA_MARCA_PERSONAL, GENERACION).secciones.flatMap((seccion) => (seccion.tipo === "contenidos" ? seccion.piezas.map((p) => p.accion.url) : []))).toEqual(
        piezas.map(() => expect.stringMatching(/^https:\/\/example\.com\//)),
      );
    }

    const rutas = rutasAReemplazar(PLANTILLA_MARCA_PERSONAL);
    for (const ruta of [
      "secciones[propuestas].titulo",
      "secciones[propuestas].propuestas[].nombre",
      "secciones[propuestas].propuestas[].descripcion",
      "secciones[propuestas].propuestas[].incluye[]",
      "secciones[contenidos].titulo",
      "secciones[contenidos].piezas[].titulo",
    ]) {
      expect(rutas, ruta).toContain(ruta);
    }
  });

  it("el botón secundario de la portada de ejemplo lleva a propuestas", () => {
    // La regla de las acciones hacia secciones no deja publicar un botón que lleva a una sección que no se ve (interfaces de la
    // tarea 12, D51): `propuestas` es de las visibles de la plantilla y está en el sitio de muestra.
    const ejemplos = [
      { nombre: "la plantilla", secciones: PLANTILLA_MARCA_PERSONAL.secciones.filter((seccion) => seccion.visible) },
      { nombre: "el sitio de muestra", secciones: contenidoDeRocio.secciones },
    ];
    for (const { nombre, secciones } of ejemplos) {
      const portada = secciones.find((seccion) => seccion.tipo === "portada");
      expect(portada, nombre).toBeDefined();
      const accion = portada && "botonSecundario" in portada ? portada.botonSecundario?.accion : undefined;
      expect(accion?.tipo, nombre).toBe("seccion");
      const destino = accion?.tipo === "seccion" ? accion.destino : undefined;
      expect(destino, nombre).toBe("propuestas");
      expect(secciones.map((seccion) => seccion.tipo), nombre).toContain(destino);
    }
  });

  it("los enlaces y las cifras nacen ocultos, con cifras a reemplazar y enlaces que no inventan ninguna cuenta ni dirección", () => {
    const secciones = PLANTILLA_MARCA_PERSONAL.secciones;
    const enlaces = secciones.find((seccion) => seccion.tipo === "enlaces");
    const cifras = secciones.find((seccion) => seccion.tipo === "cifras");
    expect(enlaces?.visible).toBe(false);
    expect(cifras?.visible).toBe(false);

    // Una red inventada se publicaría como del cliente (D51): los enlaces de la plantilla llevan a su WhatsApp o a una sección, nunca a una dirección.
    const acciones = enlaces && "enlaces" in enlaces ? enlaces.enlaces.map((enlace) => enlace.accion) : [];
    expect(acciones.length).toBeGreaterThanOrEqual(1);
    expect(acciones.map((accion) => accion.tipo).filter((tipo) => tipo === "enlace")).toEqual([]);
    const destinos = acciones.flatMap((accion) => (accion.tipo === "seccion" ? [accion.destino] : []));
    for (const destino of destinos) expect(secciones.find((seccion) => seccion.tipo === destino)?.visible, `«${destino}» se ve`).toBe(true);
    expect(enlaces && "enlaces" in enlaces ? enlaces.enlaces.filter((enlace) => enlace.destacado).length : 0).toBeLessThanOrEqual(1);

    const rutas = rutasAReemplazar(PLANTILLA_MARCA_PERSONAL);
    for (const ruta of ["secciones[cifras].titulo", "secciones[cifras].cifras[].valor", "secciones[cifras].cifras[].etiqueta", "secciones[cifras].nota", "secciones[enlaces].titulo"]) {
      expect(rutas, ruta).toContain(ruta);
    }
    expect(cifras && "cifras" in cifras ? cifras.cifras.length : 0).toBeGreaterThanOrEqual(2);
  });

  it("el sitio de muestra tiene las trece secciones del molde, y no repite ningún texto a reemplazar de la plantilla", () => {
    const tipos = contenidoDeRocio.secciones.map((seccion) => seccion.tipo);
    expect(tipos.slice().sort()).toEqual(Object.keys(MOLDES.marcaPersonal.tipos).sort());
    for (const tipo of ["enlaces", "cifras", "propuestas", "contenidos"]) {
      const delSitio = new Set(textosDe(contenidoDeRocio.secciones.find((seccion) => seccion.tipo === tipo), "").map(({ texto }) => texto));
      const rutas = rutasAReemplazar(PLANTILLA_MARCA_PERSONAL);
      const aReemplazar = textosDeLaSeccion(PLANTILLA_MARCA_PERSONAL, tipo).filter(({ ruta }) => rutas.includes(ruta)).map(({ texto }) => texto.replaceAll("{nombre}", "Rocío Villalba").replaceAll("{marca}", "Rocío por el Norte"));
      expect(aReemplazar.length, tipo).toBeGreaterThan(0);
      for (const texto of aReemplazar) expect(delSitio.has(texto), `«${texto}» está en el sitio de muestra`).toBe(false);
    }
  });

  it("nace con la primera paleta del molde, el estilo suave y ninguna foto", () => {
    expect(PLANTILLA_MARCA_PERSONAL.ajustes.paleta).toBe(MOLDES.marcaPersonal.paletas[0]);
    expect(PLANTILLA_MARCA_PERSONAL.ajustes.estiloDeAnimacion).toBe("suave");
    const aplicada = aplicarPlantilla(PLANTILLA_MARCA_PERSONAL, GENERACION);
    expect(aplicada.ajustes.seo.imagen).toBeNull();
    expect(aplicada.ajustes.cabecera.logo).toBeNull();
    const fotos = aplicada.secciones.flatMap((seccion) => [
      ...("imagen" in seccion ? [seccion.imagen] : []),
      ...("fotos" in seccion ? seccion.fotos.map((foto) => foto.imagen) : []),
    ]);
    expect(fotos.length).toBeGreaterThan(2);
    expect(new Set(fotos)).toEqual(new Set([null]));
  });

  it("el pie de la plantilla nace sin enlaces", () => {
    expect(PLANTILLA_MARCA_PERSONAL.ajustes.pie.enlaces).toEqual([]);
  });

  it("aplicar reemplaza nombre y marca", () => {
    const aplicada = aplicarPlantilla(PLANTILLA_MARCA_PERSONAL, GENERACION);
    const sobreMi = aplicada.secciones.find((seccion) => seccion.tipo === "sobreMi");
    expect(sobreMi && "titulo" in sobreMi ? sobreMi.titulo : undefined).toContain("Ana Benítez");
    expect(aplicada.ajustes.seo.titulo).toBe("Ana en Movimiento · Fotos y videos en Formosa");
    expect(aplicada.ajustes.pie.nombre).toBe("Ana Benítez");
  });

  it("no deja marcas", () => {
    const aplicada = aplicarPlantilla(PLANTILLA_MARCA_PERSONAL, GENERACION);
    const json = JSON.stringify(aplicada);
    expect(json).not.toContain("{nombre}");
    expect(json).not.toContain("{marca}");
    expect(json).not.toContain("aReemplazar");
    // La plantilla sí las tiene: si no, la prueba de arriba no prueba nada.
    expect(JSON.stringify(PLANTILLA_MARCA_PERSONAL)).toContain("{nombre}");
    expect(JSON.stringify(PLANTILLA_MARCA_PERSONAL)).toContain("{marca}");
  });

  it("un nombre con la marca escrita no se reemplaza dos veces", () => {
    const aplicada = aplicarPlantilla(PLANTILLA_MARCA_PERSONAL, { nombre: "Ana {marca}", marca: "Movimiento" });
    expect(aplicada.ajustes.pie.nombre).toBe("Ana {marca}");
  });

  it("ningún texto de la plantilla tiene em-dash ni verbos de relleno", () => {
    const textos = textosDe(PLANTILLA_MARCA_PERSONAL, "").map(({ texto }) => texto);
    expect(textos.length).toBeGreaterThan(40);
    const relleno = ["elevá", "potenciá", "revolucioná", "impulsá", "transformá", "sin fricción"];
    for (const texto of textos) {
      expect(texto, texto).not.toContain("—");
      for (const verbo of relleno) expect(texto.toLowerCase(), texto).not.toContain(verbo);
    }
  });

  it("los testimonios, cifras y propuestas son a reemplazar", () => {
    const rutas = rutasAReemplazar(PLANTILLA_MARCA_PERSONAL);
    // `cifras` y `propuestas` entran a la plantilla con su sección (tareas 13 y 14); los testimonios ya están. El rótulo de un botón
    // y lo que dice su acción (el WhatsApp del sitio y su mensaje) sirven igual para cualquiera («Quiero este», «Consultar»), como los de la portada: quedan aceptables (D39).
    const textos = ["testimonios", "cifras", "propuestas"]
      .flatMap((tipo) => textosDeLaSeccion(PLANTILLA_MARCA_PERSONAL, tipo))
      .filter(({ ruta }) => !/\.boton\./.test(ruta));
    expect(textos.map(({ ruta }) => ruta)).toContain("secciones[propuestas].propuestas[].nombre");
    expect(textos.map(({ ruta }) => ruta)).toContain("secciones[testimonios].testimonios[].cita");
    for (const { ruta } of textos) expect(rutas).toContain(ruta);
  });

  it("los rótulos que sirven tal cual quedan aceptables y lo que habla del cliente en los ajustes, a reemplazar (D39)", () => {
    const rutas = rutasAReemplazar(PLANTILLA_MARCA_PERSONAL);
    expect(rutas).toContain("secciones[sobreMi].titulo");
    expect(rutas).toContain("secciones[sobreMi].parrafos[]");
    for (const aceptable of [
      "secciones[sobreMi].copete",
      "secciones[contacto].formulario.etiquetaNombre",
      "secciones[contacto].confirmacion.titulo",
      "cabecera.boton.texto",
      "cabecera.boton.accion.mensaje",
      "botonFlotante.accion.mensaje",
      "textosDePrecios.desde",
      "textosDePrecios.aConsultar",
      "textosDePrecios.promocionHasta",
      "pie.nombre",
    ]) {
      expect(rutas).not.toContain(aceptable);
    }
    // Los rótulos del formulario de contacto y de su confirmación, todos.
    expect(rutas.filter((ruta) => /^secciones\[contacto\]\.(formulario|confirmacion)\./.test(ruta))).toEqual([]);
    expect(rutas.filter((ruta) => !ruta.startsWith("secciones[")).sort()).toEqual(
      ["datosDeContacto.localidad", "datosDeContacto.ubicacion", "datosDeContacto.whatsapp", "pie.descripcion", "seo.descripcion", "seo.titulo"],
    );
  });
});

describe("reemplazar", () => {
  it("marca un texto sin cambiarlo", () => {
    expect(reemplazar("Hola, soy {nombre}.")).toEqual({ aReemplazar: "Hola, soy {nombre}." });
  });
});

describe("textosQueSiguenDeEjemplo", () => {
  it("un sitio recién generado tiene de ejemplo cada texto a reemplazar de lo que se ve, con la ruta de Payload", () => {
    const documento = documentoNuevo();
    const { indice: testimonios } = seccionDe(documento, "testimonios");
    const { indice: sobreMi } = seccionDe(documento, "sobreMi");

    const encontrados = textosQueSiguenDeEjemplo(documento, PLANTILLA_MARCA_PERSONAL, GENERACION);

    expect(encontrados).toContainEqual({ ruta: `secciones.${testimonios}.testimonios.0.cita`, campo: "cita" });
    expect(encontrados).toContainEqual({ ruta: `secciones.${testimonios}.testimonios.2.rol`, campo: "rol" });
    expect(encontrados).toContainEqual({ ruta: `secciones.${sobreMi}.parrafos.1.texto`, campo: "parrafos" });
    expect(encontrados).toContainEqual({ ruta: "seo.titulo", campo: "titulo" });
    expect(encontrados).toContainEqual({ ruta: "datosDeContacto.whatsapp", campo: "whatsapp" });
  });

  it("un texto con el nombre puesto sigue siendo de ejemplo", () => {
    const documento = documentoNuevo();
    const { indice, seccion } = seccionDe(documento, "sobreMi");
    expect(seccion["titulo"]).toContain(GENERACION.nombre);

    expect(rutasDeEjemplo(documento)).toContain(`secciones.${indice}.titulo`);
  });

  it("un texto cambiado deja de ser de ejemplo, también con espacios de más el que no cambió sigue", () => {
    const documento = documentoNuevo();
    const { indice, seccion } = seccionDe(documento, "sobreMi");
    seccion["titulo"] = "Soy Ana y grabo las ferias del barrio San Miguel";
    const parrafos = seccion["parrafos"] as Array<{ texto: string }>;
    parrafos[0]!.texto = `  ${parrafos[0]!.texto} `;
    (documento["seo"] as Record<string, unknown>)["titulo"] = "Ana en Movimiento";

    const rutas = rutasDeEjemplo(documento);

    expect(rutas).not.toContain(`secciones.${indice}.titulo`);
    expect(rutas).not.toContain("seo.titulo");
    expect(rutas).toContain(`secciones.${indice}.parrafos.0.texto`);
  });

  it("un elemento de una lista de ejemplo cuenta igual aunque cambie de lugar o se borre otro", () => {
    const documento = documentoNuevo();
    const { indice, seccion } = seccionDe(documento, "testimonios");
    const testimonios = seccion["testimonios"] as unknown[];
    seccion["testimonios"] = [testimonios[2], testimonios[1]];

    const rutas = rutasDeEjemplo(documento);

    for (const fila of [0, 1]) {
      for (const campo of ["cita", "nombre", "rol"]) expect(rutas).toContain(`secciones.${indice}.testimonios.${fila}.${campo}`);
    }
    expect(rutas.filter((ruta) => ruta.startsWith(`secciones.${indice}.testimonios.2.`))).toEqual([]);
  });

  it("una sección oculta no se revisa", () => {
    const documento = documentoNuevo();
    const { indice, seccion } = seccionDe(documento, "testimonios");
    const { indice: oculta } = seccionDe(documento, "faq");
    expect(rutasDeEjemplo(documento).some((ruta) => ruta.startsWith(`secciones.${indice}.`))).toBe(true);
    seccion["visible"] = false;

    const rutas = rutasDeEjemplo(documento);

    expect(rutas.filter((ruta) => ruta.startsWith(`secciones.${indice}.`))).toEqual([]);
    expect(rutas.filter((ruta) => ruta.startsWith(`secciones.${oculta}.`))).toEqual([]);
  });

  it("los rótulos aceptables no son de ejemplo", () => {
    const documento = documentoNuevo();
    const { indice: contacto } = seccionDe(documento, "contacto");
    const { indice: sobreMi } = seccionDe(documento, "sobreMi");

    const rutas = rutasDeEjemplo(documento);

    for (const aceptable of [
      `secciones.${contacto}.formulario.etiquetaNombre`,
      `secciones.${contacto}.confirmacion.texto`,
      `secciones.${sobreMi}.copete`,
      "cabecera.boton.texto",
      "botonFlotante.accion.mensaje",
      "textosDePrecios.desde",
      "pie.nombre",
      "pie.nota",
    ]) {
      expect(rutas).not.toContain(aceptable);
    }
  });

  it("los ajustes se revisan: los textos que hablan del cliente", () => {
    expect(rutasDeEjemplo(documentoNuevo()).filter((ruta) => !ruta.startsWith("secciones.")).sort()).toEqual(
      ["datosDeContacto.localidad", "datosDeContacto.ubicacion", "datosDeContacto.whatsapp", "pie.descripcion", "seo.descripcion", "seo.titulo"],
    );
  });

  it("compara con los marcadores puestos con la generación del sitio, no con otros", () => {
    const documento = documentoNuevo();
    const { indice } = seccionDe(documento, "sobreMi");

    const conOtroNombre = textosQueSiguenDeEjemplo(documento, PLANTILLA_MARCA_PERSONAL, { nombre: "Otra Persona", marca: "Otra Marca" });

    expect(conOtroNombre.map(({ ruta }) => ruta)).not.toContain(`secciones.${indice}.titulo`);
    expect(conOtroNombre.map(({ ruta }) => ruta)).not.toContain("seo.titulo");
  });
});

describe("textosDeEjemploDelProducto", () => {
  it("un producto sin marca no cuenta como texto de ejemplo", () => {
    // La gorra de ejemplo de comercios no tiene marca: la marca vacía de un producto no es la de un ejemplo, ni mantiene su ejemplo al
    // producto de otro cliente que tampoco la tenga.
    expect(textosDeEjemploDelProducto({ casa: "", descripcion: "Una descripción propia.", notas: null })).toEqual([]);
    expect(textosDeEjemploDelProducto({ casa: "   ", descripcion: null, notas: null })).toEqual([]);
    expect(textosDeEjemploDelProducto({ casa: null, descripcion: null, notas: null })).toEqual([]);
  });
});
