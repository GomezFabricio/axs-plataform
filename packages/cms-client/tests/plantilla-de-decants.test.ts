import { describe, expect, it } from "vitest";
import {
  ContenidoDeSitioSchema,
  FAMILIAS,
  MOLDES,
  PLANTILLAS,
  NOMBRE_PROVISORIO_DE_DECANTS,
  PLANTILLA_DECANTS,
  SeccionSchema,
  TEXTOS_DE_PARTIDA_DEL_CATALOGO,
  anclaDeProducto,
  aplicarPlantilla,
  esTipoDeLujo,
  rutasAReemplazar,
  textosQueSiguenDeEjemplo,
  type TipoDeSeccion,
} from "../src";
import {
  PRODUCTOS_DE_DECANTS,
  contenidoDeDecants,
  seccionesDeMuestraDeDecants,
  seccionesMaximasDeDecants,
  seccionesMinimasDeDecants,
  seccionesSinFotosDeDecants,
} from "../src/fixtures";

/**
 * La plantilla del molde de decants (secciones 7, 15 y 17 del diseño del sitio de decants). Lo que valen para toda plantilla (una
 * sección por tipo, el contrato, los marcadores) lo prueba `plantilla.test.ts`; acá, lo de decants.
 */

const GENERACION = { nombre: "Negocio de prueba", marca: "Negocio de prueba decants" };
const DEL_SITIO_DE_MUESTRA = { nombre: contenidoDeDecants.ajustes.nombre, marca: contenidoDeDecants.ajustes.pie.nombre };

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

/** Los textos de toda la plantilla con los marcadores puestos, sin su tipo ni su variante (no son texto que se lee). */
function textosDeLaPlantilla(): string[] {
  const aplicada = aplicarPlantilla(PLANTILLA_DECANTS, GENERACION);
  return textosDe(aplicada.secciones.map(({ tipo: _tipo, variante: _variante, ...resto }) => resto)).map(({ texto }) => texto);
}

describe("la plantilla de decants", () => {
  it("la plantilla de decants nace con portada, qué es un decant, catálogo, cómo pedir, preguntas y contacto visibles, y combos, promociones y opiniones ocultas", () => {
    expect(PLANTILLAS.decants).toBe(PLANTILLA_DECANTS);
    expect(PLANTILLA_DECANTS.secciones.map((seccion) => seccion.tipo).sort()).toEqual(Object.keys(MOLDES.decants.tipos).filter((tipo) => !esTipoDeLujo(tipo)).sort());
    expect(PLANTILLA_DECANTS.secciones).toHaveLength(9);

    const visibles = PLANTILLA_DECANTS.secciones.filter((seccion) => seccion.visible).map((seccion) => seccion.tipo);
    expect(visibles).toEqual(["portada", "decantsQueEs", "catalogo", "decantsComoPedir", "faq", "enlaces"]);
    const ocultas = PLANTILLA_DECANTS.secciones.filter((seccion) => !seccion.visible).map((seccion) => seccion.tipo);
    expect(ocultas.sort()).toEqual(["decantsCombos", "promociones", "testimonios"]);
    // Las dos obligatorias del molde nacen visibles y las dos de lujo no están: las suma Axs con su material (DP12, D4 del rediseño).
    for (const obligatoria of MOLDES.decants.obligatorias) expect(visibles).toContain(obligatoria);
    expect(PLANTILLA_DECANTS.secciones.map((seccion) => seccion.tipo)).not.toContain("pasarelaDeProductos");
    expect(PLANTILLA_DECANTS.secciones.map((seccion) => seccion.tipo)).not.toContain("productoEstrella");
  });

  it("pasa la regla de familias", () => {
    const visibles = PLANTILLA_DECANTS.secciones.filter((seccion) => seccion.visible);
    const familias = visibles.map(({ tipo, variante }) => (FAMILIAS[tipo as TipoDeSeccion] as Record<string, string>)[variante]);
    expect(familias.every((familia) => familia !== undefined)).toBe(true);
    // Regla 5: no más de dos visibles seguidas de la misma familia de diseño. Acá ninguna se repite.
    for (let i = 2; i < familias.length; i++) {
      expect(familias[i - 2] === familias[i - 1] && familias[i - 1] === familias[i], `tres seguidas de «${familias[i]}»`).toBe(false);
    }
    expect(new Set(familias).size).toBe(familias.length);
  });

  it("no se publica sin cambiar el nombre, el WhatsApp, el título y la descripción para buscadores", () => {
    // Tres textos a reemplazar en los ajustes: el WhatsApp y los dos de los buscadores, que llevan el nombre con sus marcadores.
    const rutas = rutasAReemplazar(PLANTILLA_DECANTS);
    expect(rutas.filter((ruta) => !ruta.startsWith("secciones[")).sort()).toEqual(["datosDeContacto.whatsapp", "seo.descripcion", "seo.titulo"]);
    const aplicada = aplicarPlantilla(PLANTILLA_DECANTS, GENERACION);
    expect(aplicada.ajustes.seo.titulo).toContain(GENERACION.marca);
    expect(aplicada.ajustes.seo.descripcion).toContain(GENERACION.nombre);
    const documento = { molde: "decants", nombre: GENERACION.nombre, ...aplicada.ajustes, secciones: [] };
    expect(textosQueSiguenDeEjemplo(documento, PLANTILLA_DECANTS, GENERACION).map(({ ruta }) => ruta).sort()).toEqual([
      "datosDeContacto.whatsapp",
      "seo.descripcion",
      "seo.titulo",
    ]);

    // El nombre no es un texto a reemplazar (chocaría con el nombre de cualquier sitio de muestra): la plantilla deja un nombre
    // provisorio, fijo y que cabe en el tope del campo, y la regla de publicación del CMS (`nombreProvisorio.test.ts`) no deja publicar
    // un sitio de este molde mientras se llame así. Solo la plantilla de decants lo tiene.
    expect(aplicada.ajustes.pie.nombre).toBe(GENERACION.nombre);
    expect(PLANTILLA_DECANTS.nombreProvisorio).toBe(NOMBRE_PROVISORIO_DE_DECANTS);
    expect(NOMBRE_PROVISORIO_DE_DECANTS.length).toBeLessThanOrEqual(30);
    expect(NOMBRE_PROVISORIO_DE_DECANTS).not.toBe(contenidoDeDecants.ajustes.nombre);
    expect(Object.entries(PLANTILLAS).filter(([, plantilla]) => plantilla?.nombreProvisorio !== undefined).map(([clave]) => clave)).toEqual(["decants"]);
  });

  it("los combos, las promociones y las opiniones nacen con sus textos a reemplazar y ninguna persona ni combo inventados", () => {
    const rutas = rutasAReemplazar(PLANTILLA_DECANTS);
    for (const delCliente of [
      "secciones[decantsCombos].bajada",
      "secciones[promociones].titulo",
      "secciones[promociones].bajada",
      "secciones[testimonios].titulo",
      "secciones[testimonios].testimonios[].cita",
      "secciones[testimonios].testimonios[].nombre",
      "secciones[testimonios].testimonios[].rol",
    ]) {
      expect(rutas, delCliente).toContain(delCliente);
    }
    // Un combo nombra tres perfumes del cliente: la plantilla no conoce ninguno, así que nace sin combos (publicar la sección pide uno).
    const combos = PLANTILLA_DECANTS.secciones.find((seccion) => seccion.tipo === "decantsCombos");
    expect(combos && "combos" in combos ? combos.combos : undefined).toEqual([]);
    // Ningún nombre propio de persona: las opiniones se cargan reales y con permiso.
    const opiniones = PLANTILLA_DECANTS.secciones.find((seccion) => seccion.tipo === "testimonios");
    for (const { nombre } of opiniones && "testimonios" in opiniones ? opiniones.testimonios : []) expect(textosDe(nombre)[0]?.texto).toMatch(/persona$/);
  });

  it("qué es un decant nace en definicion, sin foto, y explica la palabra", () => {
    const queEs = PLANTILLA_DECANTS.secciones.find((seccion) => seccion.tipo === "decantsQueEs");
    expect(queEs?.variante).toBe("definicion");
    expect(queEs && "imagen" in queEs ? queEs.imagen : undefined).toBeNull();
    expect(queEs && "explicacion" in queEs ? queEs.explicacion : "").toBe(
      "Un decant es un poco del perfume de la botella, pasado a un frasquito de 5 o 10 ml para probarlo sin comprar el frasco entero.",
    );
    expect(queEs && "frasco" in queEs ? queEs.frasco : "").toBe("Si te gustó, también te vendemos el frasco cerrado.");
  });

  it("qué es un decant nace con las tres medidas de la maqueta (DP13)", () => {
    const queEs = PLANTILLA_DECANTS.secciones.find((seccion) => seccion.tipo === "decantsQueEs");
    expect(queEs && "medidas" in queEs ? queEs.medidas : undefined).toEqual([
      { cifra: "5 ml", rotulo: "unas 60 atomizaciones" },
      { cifra: "10 ml", rotulo: "unas 120 atomizaciones" },
      { cifra: "100 ml", rotulo: "Frasco cerrado" },
    ]);
    // Sin leyenda de imagen ilustrativa ni aviso parecido en ningún texto nuevo (D8 y D11 del rediseño).
    expect(JSON.stringify(queEs).toLowerCase()).not.toContain("ilustrativa");
  });

  it("la plantilla arma el catálogo en vitrina con los textos de la maqueta", () => {
    const catalogo = PLANTILLA_DECANTS.secciones.find((seccion) => seccion.tipo === "catalogo");
    expect(catalogo?.variante).toBe("vitrina");
    expect(catalogo && "textos" in catalogo ? catalogo.textos : undefined).toMatchObject(TEXTOS_DE_PARTIDA_DEL_CATALOGO);
    expect(catalogo && "textos" in catalogo ? catalogo.textos : undefined).toMatchObject({
      verLaFicha: "Ver la ficha",
      presentacion: "Presentación",
      piramide: "Pirámide olfativa",
      botellaEnUso: "Botella en uso",
      salidaCuando: "lo primero que olés",
      corazonCuando: "cuando se asienta",
      fondoCuando: "lo que queda en la piel",
      fuenteDeLaPiramide: "Pirámide según Fragrantica.",
      botellaAyuda: "Ese número va impreso en la etiqueta de tu decant: así sabés de qué botella salió.",
      mensajeQueSeAbre: "Se abre WhatsApp con este mensaje:",
      etiquetaLeyenda: "Así va el número en la etiqueta de tu decant.",
      contador: "Se ven {n} perfumes",
      contadorDeUno: "Se ve 1 perfume",
    });
    expect(catalogo && "ayuda" in catalogo ? catalogo.ayuda : undefined).toEqual({
      titulo: "¿No sabés por cuál empezar?",
      texto: "Si estás en Formosa, escribinos y te preparamos unas muestras para que pruebes antes de elegir.",
      boton: "Escribinos",
    });
    expect(catalogo && "bajada" in catalogo ? catalogo.bajada : undefined).toBe("Cada decant sale del frasco del perfume, pasado a un frasquito de 5 o 10 ml.");
    // Sin leyenda de imagen ilustrativa ni aviso parecido (D8 y D11 del rediseño).
    expect(JSON.stringify(catalogo).toLowerCase()).not.toContain("ilustrativa");
  });

  it("ninguna sección de la plantilla usa material: la portada con giro y la pasarela las suma Axs", () => {
    const portada = PLANTILLA_DECANTS.secciones.find((seccion) => seccion.tipo === "portada");
    expect(portada?.variante).not.toBe("giro");
    expect(portada && "giro" in portada ? portada.giro : undefined).toBeNull();
    for (const seccion of PLANTILLA_DECANTS.secciones) {
      expect(esTipoDeLujo(seccion.tipo), seccion.tipo).toBe(false);
      expect(JSON.stringify(seccion), seccion.tipo).not.toContain("material");
    }
    // Las claves que el molde ofrece no aparecen en ningún texto de la plantilla.
    const claves = Object.values(MOLDES.decants.material ?? {}).flat();
    const delSitio = JSON.stringify(PLANTILLA_DECANTS);
    for (const clave of claves) expect(delSitio, clave).not.toContain(clave);
  });

  it("el menú de la cabecera lleva a tres secciones del molde, y las tres nacen visibles en la plantilla", () => {
    const menu = MOLDES.decants.menuDeLaCabecera ?? [];
    expect(menu).toHaveLength(3);
    const visibles = PLANTILLA_DECANTS.secciones.filter((seccion) => seccion.visible).map((seccion) => seccion.tipo);
    for (const tipo of menu) {
      expect(Object.keys(MOLDES.decants.tipos), tipo).toContain(tipo);
      expect(visibles, tipo).toContain(tipo);
    }
  });

  it("sin texto no hay leyenda ni detalle: la plantilla y el sitio de muestra dejan vacíos los dos y no dicen «ilustrativa» en ningún lado (G5, D8)", () => {
    for (const textosDeFotos of [PLANTILLA_DECANTS.ajustes.textosDeFotos, contenidoDeDecants.ajustes.textosDeFotos]) {
      expect(textosDeFotos).toEqual({ ilustrativa: "", ilustrativaDetalle: "" });
    }
    const todo = JSON.stringify([PLANTILLA_DECANTS, contenidoDeDecants, seccionesDeMuestraDeDecants, PRODUCTOS_DE_DECANTS]).toLowerCase();
    expect(todo).not.toContain("imagen ilustrativa");
    expect(todo).not.toContain("todavía no tenemos la foto");
  });

  it("los enlaces nacen sin foto: la foto es de la variante «Con foto», que usa el sitio de muestra con la suya", () => {
    const enlaces = PLANTILLA_DECANTS.secciones.find((seccion) => seccion.tipo === "enlaces");
    expect(enlaces?.variante).toBe("lista");
    expect(enlaces && "imagen" in enlaces ? enlaces.imagen : undefined).toBeNull();
    const deLaMuestra = contenidoDeDecants.secciones.find((seccion) => seccion.tipo === "enlaces");
    expect(deLaMuestra?.variante).toBe("conFoto");
    expect(deLaMuestra && "imagen" in deLaMuestra ? deLaMuestra.imagen : null).not.toBeNull();
  });

  it("ningún texto de los fixtures de decants tiene raya", () => {
    const fixtures = [contenidoDeDecants, seccionesDeMuestraDeDecants, seccionesMinimasDeDecants, seccionesMaximasDeDecants, seccionesSinFotosDeDecants, PRODUCTOS_DE_DECANTS];
    const textos = textosDe(fixtures).map(({ texto }) => texto);
    expect(textos.length).toBeGreaterThan(200);
    for (const texto of textos) expect(texto, texto).not.toContain("—");
  });

  it("el sitio de muestra dice lo de la maqueta v5 en la portada, «Qué es» y el contacto, y cada perfume lleva su ancla", () => {
    const portada = contenidoDeDecants.secciones.find((seccion) => seccion.tipo === "portada");
    expect(portada).toMatchObject({
      titulo: "Probá el perfume antes de comprar el frasco.",
      bajada: "Un poco del perfume en un frasquito de 5 o 10 ml, para disfrutarlo sin comprar el frasco entero.",
    });
    const queEs = contenidoDeDecants.secciones.find((seccion) => seccion.tipo === "decantsQueEs");
    expect(queEs && "medidas" in queEs ? queEs.medidas : undefined).toEqual([
      { cifra: "5 ml", rotulo: "unas 60 atomizaciones" },
      { cifra: "10 ml", rotulo: "unas 120 atomizaciones" },
      { cifra: "100 ml", rotulo: "Frasco cerrado" },
    ]);
    const catalogo = contenidoDeDecants.secciones.find((seccion) => seccion.tipo === "catalogo");
    expect(catalogo?.variante).toBe("vitrina");
    const productos = catalogo?.tipo === "catalogo" ? catalogo.productos : [];
    expect(productos.length).toBeGreaterThan(0);
    for (const producto of productos) expect(producto.ancla, producto.nombre).toBe(anclaDeProducto(producto.casa, producto.nombre));
    expect(new Set(productos.map((producto) => producto.ancla)).size).toBe(productos.length);
    // Los perfumes son inventados, así que su pirámide no es de Fragrantica: el sitio de muestra no firma una fuente que no existe.
    expect(catalogo && "textos" in catalogo ? catalogo.textos.fuenteDeLaPiramide : undefined).toBe("");
    expect(productos.filter(({ notas }) => notas.salida !== null).length).toBeGreaterThan(0);
  });

  it("la portada no dice decant", () => {
    const aplicada = aplicarPlantilla(PLANTILLA_DECANTS, GENERACION);
    const portada = aplicada.secciones.find((seccion) => seccion.tipo === "portada");
    const textos = textosDe(portada && "titulo" in portada ? portada : {}).map(({ texto }) => texto);
    expect(textos.length).toBeGreaterThan(3);
    for (const texto of textos) expect(texto.toLowerCase(), texto).not.toContain("decant");
    expect(portada && "titulo" in portada ? portada.titulo : "").toBe("Probá el perfume antes de comprar el frasco.");
    // Ni el catálogo ni lo que se ve antes de «Qué es un decant» (la portada es la única que va antes) nombran la palabra.
    expect(aplicada.secciones.slice(0, 1).flatMap((seccion) => textosDe(seccion).map(({ texto }) => texto)).join(" ").toLowerCase()).not.toContain("decant");
  });

  it("la cabecera, que va antes de «Qué es un decant», tampoco dice decant (sección 15, D57)", () => {
    // La cabecera del sitio dibuja el nombre, el descriptor del pie y el botón antes que la portada: la primera vez que aparece la
    // palabra se explica, y eso pasa en la segunda sección. El nombre lo pone el cliente y puede llevarla: no es de la plantilla.
    const aplicada = aplicarPlantilla(PLANTILLA_DECANTS, GENERACION);
    for (const ajustes of [aplicada.ajustes, contenidoDeDecants.ajustes]) {
      expect(ajustes.pie.descripcion.toLowerCase(), ajustes.pie.descripcion).not.toContain("decant");
      expect(ajustes.cabecera.boton.texto.toLowerCase()).not.toContain("decant");
    }
    expect(aplicada.ajustes.pie.descripcion).toBe(contenidoDeDecants.ajustes.pie.descripcion);
    const portada = contenidoDeDecants.secciones.find((seccion) => seccion.tipo === "portada");
    expect(textosDe(portada ?? {}).map(({ texto }) => texto).join(" ").toLowerCase()).not.toContain("decant");
  });

  it("el catálogo nace con casa, momento y estación, oculta lo que no tiene precio y deja el mínimo de los filtros al molde", () => {
    const catalogo = PLANTILLA_DECANTS.secciones.find((seccion) => seccion.tipo === "catalogo");
    expect(catalogo && "gruposDeFiltros" in catalogo ? catalogo.gruposDeFiltros : []).toEqual(["casa", "momento", "estacion"]);
    expect(catalogo && "presentacionesSinPrecio" in catalogo ? catalogo.presentacionesSinPrecio : undefined).toBe("ocultar");
    // El mínimo lo decide el molde (6) y lo arma el endpoint: escribirlo acá es escribir donde Payload lo descarta.
    expect(catalogo && "minimoParaFiltros" in catalogo ? catalogo.minimoParaFiltros : undefined).toBeUndefined();
    expect(MOLDES.decants.minimoParaFiltros).toBe(6);
    expect(catalogo && "productos" in catalogo ? catalogo.productos : undefined).toEqual([]);
  });

  it("nace con la paleta Botella, el estilo suave, sin los textos de las fotos ilustrativas (D8 del rediseño) y ninguna foto", () => {
    expect(PLANTILLA_DECANTS.ajustes.paleta).toBe("decantsBotella");
    expect(PLANTILLA_DECANTS.ajustes.estiloDeAnimacion).toBe("suave");
    // Decants no muestra «Imagen ilustrativa» ni el aviso de la botella: los dos textos nacen vacíos, y el sitio de muestra igual.
    expect(PLANTILLA_DECANTS.ajustes.textosDeFotos).toEqual({ ilustrativa: "", ilustrativaDetalle: "" });
    expect(contenidoDeDecants.ajustes.textosDeFotos).toEqual({ ilustrativa: "", ilustrativaDetalle: "" });
    expect(PLANTILLA_DECANTS.ajustes.pie.enlaces).toEqual([]);
    expect(PLANTILLA_DECANTS.ajustes.cabecera.logo).toBeNull();
    const aplicada = aplicarPlantilla(PLANTILLA_DECANTS, GENERACION);
    const fotos = aplicada.secciones.flatMap((seccion) => ("imagen" in seccion ? [seccion.imagen] : []));
    expect(fotos.length).toBeGreaterThan(1);
    expect(new Set(fotos)).toEqual(new Set([null]));
  });

  it("cada sección aplicada cumple el contrato y los botones que llevan a una sección llevan a una que nace visible", () => {
    const aplicada = aplicarPlantilla(PLANTILLA_DECANTS, GENERACION);
    for (const seccion of aplicada.secciones) {
      const conElMinimo = seccion.tipo === "catalogo" ? { ...seccion, minimoParaFiltros: MOLDES.decants.minimoParaFiltros! } : seccion;
      expect(SeccionSchema.safeParse({ id: seccion.tipo, ...conElMinimo }).error?.issues ?? [], seccion.tipo).toEqual([]);
    }
    const visibles = new Set<string>(PLANTILLA_DECANTS.secciones.filter((seccion) => seccion.visible).map((seccion) => seccion.tipo));
    const destinos = textosDe(PLANTILLA_DECANTS).filter(({ ruta }) => ruta.endsWith(".destino"));
    expect(destinos.length).toBeGreaterThan(0);
    for (const { texto } of destinos) expect(visibles.has(texto), texto).toBe(true);
  });

  it("todo mensaje de WhatsApp de partida empieza con Hola, vi el sitio", () => {
    const mensajes = textosDe(PLANTILLA_DECANTS).filter(({ ruta }) => /\.mensaje$|mensajeDeConsulta$/.test(ruta) || ruta.endsWith(".accion.mensaje"));
    // La cabecera, el botón flotante, la portada, «Cómo pedir», el contacto, el catálogo, las promociones y los combos.
    expect(mensajes.length).toBeGreaterThanOrEqual(8);
    for (const { ruta, texto } of mensajes) expect(texto.startsWith("Hola, vi el sitio"), `${ruta}: «${texto}»`).toBe(true);
    // La consulta de un perfume dice el producto, la casa y la presentación, y la de un combo, su nombre.
    expect(mensajes.map(({ texto }) => texto)).toContain("Hola, vi el sitio y quiero consultar por el {producto} de {casa}, {presentacion}.");
    expect(mensajes.map(({ texto }) => texto)).toContain("Hola, vi el sitio y quiero consultar por el combo {combo}.");
  });

  it("ningún texto de partida tiene raya ni las palabras prohibidas de la sección 15", () => {
    const textos = textosDeLaPlantilla();
    expect(textos.length).toBeGreaterThan(60);
    const relleno = ["elevá", "potenciá", "revolucioná", "impulsá", "transformá", "sin fricción"];
    const prohibidas = [
      /100\s?%\s?original/i,
      /aut[eé]ntic/i,
      /garantizad/i,
      /\bdupes?\b/i,
      /\bclon/i,
      /inspirad[oa] en/i,
      /huele igual/i,
      /imperdible/i,
      /ofert[oó]n/i,
      /[uú]ltimas unidades/i,
      /ex[oó]tic/i,
      /envolvente/i,
      /sofisticad/i,
    ];
    for (const texto of textos) {
      expect(texto, texto).not.toContain("—");
      for (const verbo of relleno) expect(texto.toLowerCase(), texto).not.toContain(verbo);
      for (const prohibida of prohibidas) expect(texto, texto).not.toMatch(prohibida);
    }
  });

  it("la plantilla no repite ningún texto a reemplazar del sitio de muestra, que se publica con su generación", () => {
    // El sitio de muestra se carga con su `generacion` y la regla del texto de ejemplo lo mira: un texto a reemplazar que coincida
    // con uno suyo frenaría la carga.
    const deLaMuestra = new Set(textosDe(contenidoDeDecants).map(({ texto }) => texto.trim()));
    const rutas = new Set(rutasAReemplazar(PLANTILLA_DECANTS));
    const aReemplazar = [
      ...PLANTILLA_DECANTS.secciones.flatMap(({ tipo, ...resto }) => textosDe(resto, `secciones[${tipo}]`)),
      ...textosDe(PLANTILLA_DECANTS.ajustes),
    ]
      .filter(({ ruta }) => rutas.has(ruta))
      .map(({ texto }) => texto.replaceAll("{nombre}", DEL_SITIO_DE_MUESTRA.nombre).replaceAll("{marca}", DEL_SITIO_DE_MUESTRA.marca).trim());
    expect(aReemplazar.length).toBeGreaterThan(10);
    for (const texto of aReemplazar) expect(deLaMuestra.has(texto), `«${texto}» está en el sitio de muestra`).toBe(false);
  });

  it("el sitio de muestra cumple el contrato, no repite el WhatsApp de nadie y no lleva ninguna foto ilustrativa ni opinión", () => {
    const contenido = ContenidoDeSitioSchema.safeParse(contenidoDeDecants);
    expect(contenido.error?.issues ?? []).toEqual([]);
    expect(contenidoDeDecants.ajustes.molde).toBe("decants");
    // El nombre es «Decants» mientras el del negocio no esté definido (D5 del rediseño).
    expect(contenidoDeDecants.ajustes.nombre).toBe("Decants");
    expect(contenidoDeDecants.ajustes.datosDeContacto.whatsapp).not.toBe("5493704000000");
    const tipos = contenidoDeDecants.secciones.map((seccion) => seccion.tipo);
    // El orden de la maqueta v5: la pasarela de giros y la portada con giro las suma la carga con el material (tarea 16).
    expect(tipos).toEqual(["portada", "decantsQueEs", "catalogo", "decantsComoPedir", "faq", "enlaces"]);
    for (const obligatoria of MOLDES.decants.obligatorias) expect(tipos).toContain(obligatoria);
    // El catálogo entrega solo lo que tiene precio, con solo las presentaciones con monto.
    const catalogo = contenidoDeDecants.secciones.find((seccion) => seccion.tipo === "catalogo");
    const productos = catalogo?.tipo === "catalogo" ? catalogo.productos : [];
    expect(productos).toHaveLength(9);
    expect(productos.map((producto) => producto.nombre)).not.toContain("Dulce Sultán");
    for (const producto of productos) {
      expect(producto.presentaciones.length, producto.nombre).toBeGreaterThan(0);
      for (const { precio } of producto.presentaciones) expect(precio.monto, producto.nombre).not.toBeNull();
      expect(producto.imagenIlustrativa, producto.nombre).toBe(false);
    }
    expect(catalogo?.tipo === "catalogo" ? catalogo.minimoParaFiltros : 0).toBe(MOLDES.decants.minimoParaFiltros);
  });

  it("los combos de muestra llevan solo perfumes con precio: el molde oculta en todo el sitio lo que no lo tiene (D22)", () => {
    const combos = seccionesDeMuestraDeDecants.decantsCombos.combos;
    expect(combos.length).toBeGreaterThanOrEqual(2);
    for (const combo of combos) {
      expect(combo.productos).toHaveLength(3);
      for (const producto of combo.productos) {
        expect(producto.presentaciones.length, `${combo.nombre}: ${producto.nombre}`).toBeGreaterThan(0);
        for (const { precio } of producto.presentaciones) expect(precio.monto, `${combo.nombre}: ${producto.nombre}`).not.toBeNull();
      }
    }
  });
});

/** Los cuatro textos del catálogo que eran del número de botella: siguen guardados, sin uso y escondidos en el panel (D29). */
const TEXTOS_SIN_USO = ["botella", "botellaEnUso", "botellaAyuda", "etiquetaLeyenda"];

describe("sin número de botella ni frasco «a veces» (D29)", () => {
  const CONTENIDOS: Array<[string, unknown]> = [
    ["la plantilla", PLANTILLA_DECANTS],
    ["el sitio de muestra", contenidoDeDecants],
    ["las secciones de muestra", seccionesDeMuestraDeDecants],
    ["las secciones mínimas", seccionesMinimasDeDecants],
    ["las secciones máximas", seccionesMaximasDeDecants],
    ["las secciones sin fotos", seccionesSinFotosDeDecants],
  ];

  it.each(CONTENIDOS)("%s no vende ni nombra un número de botella ni dice que el frasco cerrado «a veces» está", (_nombre, contenido) => {
    const textos = textosDe(contenido).filter(({ ruta }) => !TEXTOS_SIN_USO.some((clave) => ruta.endsWith(`.textos.${clave}`)));
    expect(textos.length).toBeGreaterThan(20);
    for (const { ruta, texto } of textos) {
      expect(texto, ruta).not.toMatch(/\b[A-Z]{1,3}\d{1,4}\b(?!\s*ml)/);
      expect(texto, ruta).not.toMatch(/botella con número|número (de la botella|va)|en la etiqueta|a veces|cuando lo tenemos|cuando tenemos|si no está/i);
      // Cuando haya envíos a otros lugares, el decant no se ve ni se huele antes de pagar: la premisa ya no es esa (D29, nota).
      expect(texto, ruta).not.toMatch(/antes de pagar|lo ves,? (y|lo) (lo )?olés|y pagás|recién (ahí|cuando lo tenés)|olés antes|oler antes|unos días/i);
    }
  });

  it("los perfumes de muestra no traen número de botella", () => {
    for (const producto of PRODUCTOS_DE_DECANTS) expect(producto.numeroDeBotella, producto.nombre).toBeNull();
    for (const seccion of contenidoDeDecants.secciones) {
      if (seccion.tipo === "catalogo") for (const producto of seccion.productos) expect(producto.numeroDeBotella, producto.nombre).toBeNull();
    }
  });

  it("el frasco cerrado se vende y se dice sin condiciones: en «Qué es» y en las preguntas frecuentes", () => {
    const queEs = PLANTILLA_DECANTS.secciones.find((seccion) => seccion.tipo === "decantsQueEs");
    const faq = PLANTILLA_DECANTS.secciones.find((seccion) => seccion.tipo === "faq");
    const respuesta = faq && "items" in faq ? faq.items.find((item) => item.pregunta === "¿Tienen el frasco?")?.respuesta : undefined;

    expect(queEs && "frasco" in queEs ? queEs.frasco : "").toBe("Si te gustó, también te vendemos el frasco cerrado.");
    expect(respuesta).toBe("Sí. También vendemos el frasco cerrado: escribinos por WhatsApp y te pasamos el precio del perfume que quieras.");
  });

  it("«Cómo pedir» entrega y se disfruta sin comprar el frasco entero, y la respuesta de «¿Es original?» promete el decant junto al frasco", () => {
    const comoPedir = PLANTILLA_DECANTS.secciones.find((seccion) => seccion.tipo === "decantsComoPedir");
    const faq = PLANTILLA_DECANTS.secciones.find((seccion) => seccion.tipo === "faq");
    const original = faq && "items" in faq ? faq.items.find((item) => item.pregunta === "¿Es original?")?.respuesta : undefined;
    const pasos = comoPedir && "pasos" in comoPedir ? comoPedir.pasos : [];

    expect(pasos.map(({ titulo, texto }) => [titulo, texto])).toEqual([
      ["Escribinos por WhatsApp", "Contanos qué perfume querés probar y en qué tamaño. Si no sabés cuál, te recomendamos."],
      ["La entrega", "Coordinamos la entrega y te lo llevamos."],
      ["Lo disfrutás", "Disfrutás el perfume sin comprar el frasco entero. Si te gustó, también te vendemos el frasco cerrado."],
    ]);
    expect(original).toBe("Lo pasamos del frasco del perfume a tu frasquito. En la ficha de cada perfume ves el decant junto al frasco del que sale.");
  });

  it("«Qué es un decant» dice cuánto rinde cada medida: unas 60 atomizaciones el de 5 ml y unas 120 el de 10 ml (Fabricio, D29)", () => {
    for (const [nombre, contenido] of [["la plantilla", PLANTILLA_DECANTS.secciones], ["el sitio de muestra", contenidoDeDecants.secciones]] as const) {
      const queEs = contenido.find((seccion) => seccion.tipo === "decantsQueEs");
      const medidas = queEs && "medidas" in queEs ? queEs.medidas : [];

      expect(medidas.map(({ cifra, rotulo }) => [cifra, rotulo]), nombre).toEqual([
        ["5 ml", "unas 60 atomizaciones"],
        ["10 ml", "unas 120 atomizaciones"],
        ["100 ml", "Frasco cerrado"],
      ]);
    }
  });
});
