import type { Block, Field, SelectField } from "payload";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  ETIQUETAS_DE_TIPO,
  ICONOS,
  MENSAJE_ENLACE_INVALIDO,
  MOLDES,
  SeccionSchema,
  TIPOS_DE_LUJO,
  TIPOS_DE_SECCION,
  VARIANTES,
  type TipoDeSeccion,
} from "@axs/cms-client";
import { BLOQUES, SLUGS_DE_BLOQUE } from "@/secciones/bloques";
import { campoAccion, campoBoton, campoEnlace, campoIcono, campoVariante, validarEnlace } from "@/secciones/bloques/comunes";
import { MENSAJE_DE_TRES_PERFUMES } from "@/secciones/bloques/decants/combos";
import { ACCESO_DE_AXS, CAMPOS_QUE_ARMA_AXS, ES_MATERIAL_DE_LUJO } from "@/secciones/bloques/lujo/comunes";
import { SOLO_EN_LA_VARIANTE } from "@/secciones/bloques/comunes";
import { MAXIMO_DE_REELS } from "@/secciones/bloques/sabrina/reels";

/**
 * Los bloques de las secciones espejan el contrato de `@axs/cms-client`: el mismo tipo, las mismas
 * variantes y los mismos campos. Si un esquema del contrato cambia y su bloque no, falla acá.
 */

function bloqueDe(tipo: string): Block {
  const bloque = BLOQUES.find((candidato) => candidato.slug === tipo);
  if (!bloque) throw new Error(`No hay un bloque para ${tipo}`);
  return bloque;
}

function nombresDe(campos: Field[]): string[] {
  return campos.flatMap((campo) => ("name" in campo && campo.name ? [campo.name] : []));
}

/** El campo con ese nombre; falla el test si no está. */
function campoNombrado(campos: Field[], nombre: string): Field {
  const campo = campos.find((candidato) => "name" in candidato && candidato.name === nombre);
  if (!campo) throw new Error(`No hay un campo ${nombre}`);
  return campo;
}

/** Sin `nullable` ni `optional`: lo que importa es la forma. */
function desenvolver(esquema: z.ZodType): z.ZodType {
  let actual = esquema;
  while (actual instanceof z.ZodNullable || actual instanceof z.ZodOptional) actual = actual.unwrap() as z.ZodType;
  return actual;
}

/**
 * Compara los nombres de los campos con las claves del esquema, y baja a las listas y a los grupos
 * cuando el esquema es un objeto o una lista de objetos (una lista de textos es un `array` de un
 * solo campo `texto`). Una unión (la acción) o un objeto que el bloque guarda como archivo (la foto)
 * no se recorren: la foto es un `upload` y la acción un grupo con campos según su tipo.
 */
function diferencias(campos: Field[], esquema: z.ZodObject, ruta: string, omitir: string[]): string[] {
  const esperados = Object.keys(esquema.shape).filter((clave) => !omitir.includes(clave));
  const propios = nombresDe(campos).filter((nombre) => !omitir.includes(nombre));
  const problemas: string[] = [];
  if (JSON.stringify([...esperados].sort()) !== JSON.stringify([...propios].sort())) {
    problemas.push(`${ruta}: el contrato tiene [${esperados.sort()}] y el bloque [${propios.sort()}]`);
  }
  for (const clave of esperados) {
    const campo = campos.find((candidato) => "name" in candidato && candidato.name === clave);
    const hijo = desenvolver(esquema.shape[clave] as z.ZodType);
    if (campo?.type === "array" && hijo instanceof z.ZodArray) {
      const elemento = desenvolver(hijo.element as z.ZodType);
      // Lo que se omite de adentro de una lista va con su camino (`rubros.lugares`): el que sigue al nombre de la lista.
      const deLaLista = omitir.filter((camino) => camino.startsWith(`${clave}.`)).map((camino) => camino.slice(clave.length + 1));
      if (elemento instanceof z.ZodObject) problemas.push(...diferencias(campo.fields, elemento, `${ruta}.${clave}`, deLaLista));
      else if (JSON.stringify(nombresDe(campo.fields)) !== JSON.stringify(["texto"])) {
        problemas.push(`${ruta}.${clave}: una lista de textos tiene un solo campo texto`);
      }
    } else if (campo?.type === "group" && hijo instanceof z.ZodObject) {
      problemas.push(...diferencias(campo.fields, hijo, `${ruta}.${clave}`, []));
    }
  }
  return problemas;
}

/**
 * Lo que el contrato trae y el bloque no guarda, o el bloque guarda y el contrato no trae, por tipo: los productos del catálogo y
 * de las promociones los busca y los arma el endpoint con el cliente del sitio (DP9 del molde de perfumerías). Del catálogo,
 * además, el mínimo de los filtros lo decide el molde del sitio (`minimoParaFiltros`), y la opción de las presentaciones sin
 * precio la aplica el endpoint y no viaja (`presentacionesSinPrecio`, sitio de decants, sección 8.4). Un camino con puntos
 * (`rubros.lugares`) es un campo de adentro de una lista.
 */
const ARMADOS_POR_EL_ENDPOINT: Partial<Record<string, string[]>> = {
  // Las etiquetas de los filtros y el prefijo de la ficha salen del molde del sitio (`vocabularioDeProducto`, molde de comercios).
  catalogo: ["productos", "minimoParaFiltros", "presentacionesSinPrecio", "etiquetasDeLosFiltros", "prefijoDeLaFicha"],
  promociones: ["productos"],
  // El giro de la portada (el producto armado y su material) sale de los dos campos que arma Axs, `producto` y `material`.
  portada: ["giro", "producto", "material"],
  // Los lugares de cada rubro los pone el armado con el parámetro de lugares de su molde (sección 11 del diseño del sitio de Axs).
  // «Es un caso de» (molde de comercios) se guarda desde la tarea 1, oculto, y entra al contrato en la tarea 7: hasta entonces no viaja.
  axsRubros: ["rubros.lugares", "rubros.esUnCasoDe"],
};

describe("los bloques de las secciones", () => {
  it("hay uno por tipo del catálogo, en el orden de TIPOS_DE_SECCION, y sus claves son las mismas", () => {
    expect(BLOQUES.map((bloque) => bloque.slug)).toEqual([...TIPOS_DE_SECCION]);
    expect([...SLUGS_DE_BLOQUE]).toEqual([...TIPOS_DE_SECCION]);
  });

  it.each(TIPOS_DE_SECCION)("%s: su etiqueta es la del catálogo y ofrece las variantes del catálogo", (tipo) => {
    const bloque = bloqueDe(tipo);
    const variante = campoNombrado(bloque.fields, "variante");

    expect(bloque.labels?.singular).toBe(ETIQUETAS_DE_TIPO[tipo]);
    expect(variante.type).toBe("select");
    if (variante.type !== "select") return;
    expect(variante.options.map((opcion) => (typeof opcion === "string" ? opcion : opcion.value))).toEqual([...VARIANTES[tipo]]);
    expect(variante.defaultValue).toBe(VARIANTES[tipo][0]);
    expect(variante.required).toBe(true);
  });

  it.each(TIPOS_DE_SECCION)("%s: se muestra por defecto", (tipo) => {
    const visible = campoNombrado(bloqueDe(tipo).fields, "visible");

    expect(visible.type).toBe("checkbox");
    if (visible.type === "checkbox") expect(visible.defaultValue).toBe(true);
  });

  it.each(TIPOS_DE_SECCION)("%s: tiene los mismos campos que su esquema del contrato", (tipo) => {
    const esquema = SeccionSchema.options.find((opcion) => opcion.shape.tipo.value === tipo);
    if (!esquema) throw new Error(`El contrato no tiene un esquema para ${tipo}`);

    // `id` y `tipo` los pone el endpoint; `visible` es del bloque: el contrato solo trae las visibles.
    expect(diferencias(bloqueDe(tipo).fields, esquema, tipo, ["id", "tipo", "visible", ...(ARMADOS_POR_EL_ENDPOINT[tipo] ?? [])])).toEqual([]);
  });

  it("el catálogo y las promociones no guardan productos: los arma el endpoint; los destacados guardan solo los elegidos", () => {
    expect(nombresDe(bloqueDe("catalogo").fields)).not.toContain("productos");
    expect(nombresDe(bloqueDe("promociones").fields)).not.toContain("productos");
    expect(campoNombrado(bloqueDe("destacados").fields, "productos")).toMatchObject({
      type: "relationship",
      relationTo: "productos",
      hasMany: true,
      maxRows: 4,
      maxDepth: 0,
    });
  });

  it.each(TIPOS_DE_LUJO)("%s: solo lo que arma Axs tiene acceso de campo, y es el de Axs (D18)", (tipo) => {
    const conAcceso: string[] = [];
    const recorrer = (campos: Field[], prefijo: string) => {
      for (const campo of campos) {
        const nombre = "name" in campo && campo.name ? `${prefijo}${campo.name}` : prefijo;
        if ("access" in campo && campo.access) {
          conAcceso.push(nombre);
          expect(campo.access, nombre).toBe(ACCESO_DE_AXS);
        }
        if ("fields" in campo && Array.isArray(campo.fields)) recorrer(campo.fields, `${nombre}.`);
      }
    };
    recorrer(bloqueDe(tipo).fields, "");

    expect(conAcceso).toEqual([...(CAMPOS_QUE_ARMA_AXS[tipo] ?? [])]);
  });

  it("portada: solo el producto y el material del giro tienen acceso de campo, y es el de Axs (DP8)", () => {
    const conAcceso = bloqueDe("portada").fields.filter((campo) => "access" in campo && campo.access);

    expect(conAcceso.map((campo) => ("name" in campo ? campo.name : undefined))).toEqual([...(CAMPOS_QUE_ARMA_AXS["portada"] ?? [])]);
    for (const campo of conAcceso) expect("access" in campo && campo.access).toBe(ACCESO_DE_AXS);
  });

  it("portada: el énfasis, el producto, el material y los textos del giro solo se ven con la variante giro; ninguno es de lujo", () => {
    const campos = bloqueDe("portada").fields;
    const condicion = (nombre: string) => {
      const campo = campoNombrado(campos, nombre);
      const hay = campo.admin?.condition;
      if (!hay) throw new Error(`El campo ${nombre} no tiene condición de visibilidad`);
      return (variante: string | undefined) => hay({}, { variante }, { blockData: {}, operation: "update", path: [], user: null });
    };

    for (const nombre of ["enfasis", "producto", "material", "textos"]) {
      expect(condicion(nombre)("giro"), nombre).toBe(true);
      expect(condicion(nombre)("retratoAlCostado"), nombre).toBe(false);
      expect(condicion(nombre)("fotoCompleta"), nombre).toBe(false);
      expect(condicion(nombre)(undefined), nombre).toBe(false);
    }
    // La foto sigue obligatoria y sin condición: sin material para la clave, la variante se dibuja como retrato con esa foto.
    expect(campoNombrado(campos, "imagen")).toMatchObject({ required: true });
    expect(campoNombrado(campos, "imagen").admin?.condition).toBeUndefined();
  });

  it("portada: el énfasis es opcional y de hasta 24, el producto y el material no son obligatorios, y los tres textos llevan su texto de partida de hasta 24 (G6: sin leyenda)", () => {
    const campos = bloqueDe("portada").fields;
    const textos = campoNombrado(campos, "textos");

    expect(campoNombrado(campos, "enfasis")).toMatchObject({ type: "text", maxLength: 24, required: false });
    expect(campoNombrado(campos, "producto")).toMatchObject({ type: "relationship", relationTo: "productos", maxDepth: 0, required: false });
    expect(campoNombrado(campos, "material")).toMatchObject({ type: "text", required: false, custom: { [ES_MATERIAL_DE_LUJO]: true } });
    expect(textos.type === "group" && textos.fields.map((campo) => (campo.type === "text" ? [campo.name, campo.defaultValue, campo.maxLength] : []))).toEqual([
      ["pausar", "Pausar el giro", 24],
      ["seguir", "Seguir el giro", 24],
      ["verElGiro", "Ver el giro", 24],
    ]);
  });

  it("la pasarela: de 2 a 6 diapositivas, cada una con un producto (solo su id) y la clave de su material", () => {
    const diapositivas = campoNombrado(bloqueDe("pasarelaDeProductos").fields, "diapositivas");
    if (diapositivas.type !== "array") throw new Error("diapositivas no es una lista");

    expect(diapositivas.maxRows).toBe(6);
    expect(campoNombrado(diapositivas.fields, "producto")).toMatchObject({ type: "relationship", relationTo: "productos", maxDepth: 0, required: true });
    expect(campoNombrado(diapositivas.fields, "material")).toMatchObject({ type: "text", required: true, custom: { [ES_MATERIAL_DE_LUJO]: true } });
    // La nota de debajo del video: texto opcional de 60, sin valor por defecto, del cliente (no figura entre los campos de Axs).
    const nota = campoNombrado(bloqueDe("pasarelaDeProductos").fields, "nota");
    expect(nota).toMatchObject({ type: "text", maxLength: 60, required: false });
    expect("defaultValue" in nota).toBe(false);
    expect("access" in nota).toBe(false);
    // Los `aria-label` de los controles vienen de la sección (D50).
    const textos = campoNombrado(bloqueDe("pasarelaDeProductos").fields, "textos");
    expect(textos.type === "group" && nombresDe(textos.fields)).toEqual([
      "consultar",
      "anterior",
      "siguiente",
      // Los de la pasarela de giros (tarea 4 del rediseño).
      "pausar",
      "seguir",
      "verElGiro",
      "verLaFicha",
      "indice",
    ]);
  });

  it("el producto estrella: un producto (solo su id), su material y de 2 a 4 momentos", () => {
    const campos = bloqueDe("productoEstrella").fields;
    const momentos = campoNombrado(campos, "momentos");

    expect(campoNombrado(campos, "producto")).toMatchObject({ type: "relationship", relationTo: "productos", maxDepth: 0, required: true });
    expect(campoNombrado(campos, "material")).toMatchObject({ type: "text", required: true, custom: { [ES_MATERIAL_DE_LUJO]: true } });
    expect(momentos.type === "array" && momentos.maxRows).toBe(4);
  });

  it("«Qué es un decant»: la foto se pide solo en fotoYExplicacion, no es obligatoria para Payload y el botón es opcional", () => {
    const campos = bloqueDe("decantsQueEs").fields;

    expect(campoNombrado(campos, "imagen")).toMatchObject({ type: "upload", relationTo: "medios", required: false, custom: { [SOLO_EN_LA_VARIANTE]: "fotoYExplicacion" } });
    expect(campoNombrado(campos, "frasco")).toMatchObject({ required: false, maxLength: 140 });
    expect(campoNombrado(campos, "leyenda")).toMatchObject({ required: false, maxLength: 80 });
    expect(campoNombrado(campos, "explicacion")).toMatchObject({ required: true, maxLength: 200 });
    const boton = campoNombrado(campos, "boton");
    expect(boton.type === "group" && campoNombrado(boton.fields, "texto")).toMatchObject({ required: false, maxLength: 28 });
  });

  it("«Cómo pedir»: exactamente tres pasos pedidos por Payload, los dos datos opcionales y los rótulos de sus filas en textos", () => {
    const campos = bloqueDe("decantsComoPedir").fields;
    const pasos = campoNombrado(campos, "pasos");

    expect(pasos).toMatchObject({ type: "array", required: true, minRows: 3, maxRows: 3 });
    expect(pasos.type === "array" && [campoNombrado(pasos.fields, "titulo"), campoNombrado(pasos.fields, "texto")]).toMatchObject([{ maxLength: 40 }, { maxLength: 140 }]);
    expect(campoNombrado(campos, "mediosDePago")).toMatchObject({ required: false, maxLength: 120 });
    expect(campoNombrado(campos, "zonaDeEntrega")).toMatchObject({ required: false, maxLength: 120 });
    const textos = campoNombrado(campos, "textos");
    expect(textos.type === "group" && nombresDe(textos.fields)).toEqual(["mediosDePago", "zonaDeEntrega"]);
    expect(textos.type === "group" && textos.fields.map((campo) => ("maxLength" in campo ? campo.maxLength : undefined))).toEqual([24, 24]);
  });

  it("«Combos»: hasta cuatro, cada uno con tres perfumes (solo sus ids, con la regla de la cantidad), su precio y una foto opcional", () => {
    const campos = bloqueDe("decantsCombos").fields;
    const combos = campoNombrado(campos, "combos");
    if (combos.type !== "array") throw new Error("combos no es una lista");

    expect(combos.maxRows).toBe(4);
    expect(campoNombrado(combos.fields, "nombre")).toMatchObject({ required: true, maxLength: 40 });
    expect(campoNombrado(combos.fields, "ocasion")).toMatchObject({ required: true, maxLength: 80 });
    expect(campoNombrado(combos.fields, "productos")).toMatchObject({
      type: "relationship",
      relationTo: "productos",
      hasMany: true,
      maxRows: 3,
      maxDepth: 0,
      custom: { cantidadExacta: 3, mensajeDeLaCantidad: MENSAJE_DE_TRES_PERFUMES },
    });
    expect(campoNombrado(combos.fields, "precio")).toMatchObject({ type: "group", custom: { esPrecio: true } });
    expect(campoNombrado(combos.fields, "imagen")).toMatchObject({ type: "upload", required: false });
    const textos = campoNombrado(campos, "textos");
    expect(textos.type === "group" && nombresDe(textos.fields)).toEqual(["consultar"]);
    expect(MENSAJE_DE_TRES_PERFUMES).toBe("Un combo lleva tres perfumes.");
  });

  it("los reels tienen el máximo de ocho", () => {
    const reels = campoNombrado(bloqueDe("sabrinaReels").fields, "reels");

    expect(MAXIMO_DE_REELS).toBe(8);
    expect(reels.type === "array" && reels.maxRows).toBe(MAXIMO_DE_REELS);
  });

  it("cada reel pide su título, su video y su portada; la descripción es opcional", () => {
    const reels = campoNombrado(bloqueDe("sabrinaReels").fields, "reels");
    if (reels.type !== "array") throw new Error("reels no es una lista");

    expect(campoNombrado(reels.fields, "titulo")).toMatchObject({ required: true });
    expect(campoNombrado(reels.fields, "video")).toMatchObject({ required: true });
    expect(campoNombrado(reels.fields, "imagen")).toMatchObject({ required: true });
    expect(campoNombrado(reels.fields, "descripcion")).toMatchObject({ required: false });
  });

  it("la acción de cada reel es opcional y solo abre un enlace", () => {
    const reels = campoNombrado(bloqueDe("sabrinaReels").fields, "reels");
    if (reels.type !== "array") throw new Error("reels no es una lista");
    const accion = campoNombrado(reels.fields, "accion");
    if (accion.type !== "group") throw new Error("accion no es un grupo");
    const tipo = campoNombrado(accion.fields, "tipo");

    expect(nombresDe(accion.fields)).toEqual(["tipo", "url"]);
    expect(tipo.type === "select" && tipo.required).toBeFalsy();
    expect(tipo.type === "select" && tipo.options).toEqual([{ label: "Abrir un enlace", value: "enlace" }]);
  });

  it("el botón del pack es opcional: ninguno de sus campos se pide", () => {
    const boton = campoNombrado(bloqueDe("sabrinaPack").fields, "boton");
    if (boton.type !== "group") throw new Error("boton no es un grupo");
    const accion = campoNombrado(boton.fields, "accion");
    if (accion.type !== "group") throw new Error("accion no es un grupo");

    expect(campoNombrado(boton.fields, "texto")).toMatchObject({ required: false });
    expect(campoNombrado(accion.fields, "tipo")).toMatchObject({ required: false });
  });
});

describe("validarEnlace", () => {
  it.each([undefined, null, ""])("acepta %j: un enlace vacío no se guarda", (valor) => {
    expect(validarEnlace(valor)).toBe(true);
  });

  it("acepta una dirección https:// válida", () => {
    expect(validarEnlace("https://www.instagram.com/p/abc")).toBe(true);
  });

  it.each(["javascript:alert(1)", "http://sitio.com", "https://", "instagram.com", " https://sitio.com", 12, {}, ["https://a.com"]])(
    "rechaza %j con el mensaje del contrato",
    (valor) => {
      expect(validarEnlace(valor)).toBe(MENSAJE_ENLACE_INVALIDO);
    },
  );
});

describe("los campos que comparten los bloques", () => {
  it("campoEnlace se marca como enlace para la regla de cada guardado y valida con validarEnlace", () => {
    const campo = campoEnlace("url");

    expect(campo.custom).toEqual({ esEnlace: true });
    expect(campo.validate).toBe(validarEnlace);
  });

  it("campoIcono ofrece los íconos de la lista cerrada y ninguno más", () => {
    const campo = campoIcono();

    expect(campo.name).toBe("icono");
    expect(campo.options).toHaveLength(ICONOS.length);
    expect(campo.required).toBe(true);
  });

  it("campoVariante pide la variante y deja la primera por defecto", () => {
    const campo = campoVariante("faq");

    expect(campo.options).toEqual([
      { label: "Acordeón", value: "acordeon" },
      { label: "Abierta", value: "abierta" },
    ]);
    expect(campo.defaultValue).toBe("acordeon");
  });

  it("el campo del catálogo trae las variantes nuevas del rediseño con su etiqueta del panel, sin raya, y la de partida de cada tipo no cambia (cada molde ve solo las suyas: el filtro de abajo)", () => {
    const etiquetasDe = (tipo: "portada" | "catalogo" | "enlaces" | "pasarelaDeProductos") =>
      Object.fromEntries(campoVariante(tipo).options.map((opcion) => (typeof opcion === "string" ? [opcion, opcion] : [opcion.value, opcion.label])));

    // Cada variante nueva dice cómo se ve, no su clave suelta (`giro` o `conFoto` no le dicen nada a quien edita). `vitrina` ya se
    // llamaba así en las promociones: la etiqueta se comparte porque se busca por el nombre de la variante.
    expect(etiquetasDe("portada")).toEqual({ retratoAlCostado: "Retrato al costado", fotoCompleta: "Foto completa", giro: "Con giro" });
    expect(etiquetasDe("catalogo")).toEqual({ grilla: "Grilla", lista: "Lista", vitrina: "Vitrina" });
    expect(etiquetasDe("enlaces")).toEqual({ lista: "Lista", columnas: "Columnas", conFoto: "Con foto" });
    expect(etiquetasDe("pasarelaDeProductos")).toEqual({ escenario: "Escenario", giros: "Giros" });
    for (const tipo of ["portada", "catalogo", "enlaces", "pasarelaDeProductos"] as const) {
      for (const etiqueta of Object.values(etiquetasDe(tipo))) expect(etiqueta, tipo).not.toContain("\u2014");
      expect(campoVariante(tipo).defaultValue, tipo).toBe(VARIANTES[tipo][0]);
    }
  });

  describe("el panel ofrece de cada tipo solo las variantes del molde del documento", () => {
    /** Lo que Payload le pasa a `filterOptions`: el documento entero y las opciones del campo. */
    const opcionesPara = (tipo: TipoDeSeccion, molde: unknown): string[] => {
      const campo = campoVariante(tipo);
      const filtradas = campo.filterOptions;
      if (typeof filtradas !== "function") throw new Error(`campoVariante(${tipo}) no filtra por molde`);
      const resultado = filtradas({ data: { molde }, options: campo.options } as never) as SelectField["options"];
      return resultado.map((opcion) => (typeof opcion === "string" ? opcion : opcion.value));
    };

    it.each(["sabrina", "marcaPersonal", "perfumes"] as const)("%s: cada tipo ofrece exactamente las variantes de su molde", (clave) => {
      for (const [tipo, variantes] of Object.entries(MOLDES[clave].tipos)) {
        expect(opcionesPara(tipo as TipoDeSeccion, clave), `${clave}.${tipo}`).toEqual([...variantes]);
      }
    });

    it("decants: cada tipo ofrece las mismas variantes de su molde, en el orden de `VARIANTES` y no en el del molde (G2 del rediseño)", () => {
      for (const [tipo, variantes] of Object.entries(MOLDES.decants.tipos)) {
        const ofrecidas = opcionesPara(tipo as TipoDeSeccion, "decants");
        expect([...ofrecidas].sort(), `decants.${tipo}`).toEqual([...variantes].sort());
        // El panel no reordena: la de partida de cada bloque nuevo sigue siendo la primera de `VARIANTES` (Acosta arranca en la grilla).
        expect(ofrecidas, `decants.${tipo}`).toEqual(VARIANTES[tipo as TipoDeSeccion].filter((variante) => (variantes as readonly string[]).includes(variante)));
      }
    });

    it("Rocío y Acosta no ven «Con giro», Acosta no ve «Vitrina» y Sabrina, Rocío y Acosta no ven «Con foto»", () => {
      expect(opcionesPara("portada", "marcaPersonal")).not.toContain("giro");
      expect(opcionesPara("portada", "perfumes")).not.toContain("giro");
      expect(opcionesPara("catalogo", "perfumes")).not.toEqual(expect.arrayContaining(["vitrina"]));
      for (const clave of ["sabrina", "marcaPersonal", "perfumes"] as const) expect(opcionesPara("enlaces", clave), clave).not.toContain("conFoto");
    });

    it("el molde de decants, que lista las variantes nuevas, las ofrece", () => {
      expect(opcionesPara("portada", "decants")).toContain("giro");
      expect(opcionesPara("catalogo", "decants")).toContain("vitrina");
      expect(opcionesPara("pasarelaDeProductos", "decants")).toEqual(expect.arrayContaining(["giros", "escenario"]));
      expect(opcionesPara("enlaces", "decants")).toContain("conFoto");
    });

    it("sin un molde que exista, o con un tipo que el molde no ofrece, no filtra: lo rechaza la regla de cada guardado", () => {
      expect(opcionesPara("faq", undefined)).toEqual([...VARIANTES.faq]);
      expect(opcionesPara("faq", "casaBenitez")).toEqual([...VARIANTES.faq]);
      expect(opcionesPara("local", "sabrina")).toEqual([...VARIANTES.local]);
    });
  });

  it("campoAccion ofrece los tres tipos y pide los datos del que se elige", () => {
    const accion = campoAccion("accion");

    expect(nombresDe(accion.fields)).toEqual(["tipo", "mensaje", "url", "destino"]);
    const tipo = campoNombrado(accion.fields, "tipo");
    expect(tipo.type === "select" && tipo.options.map((o) => (typeof o === "string" ? o : o.value))).toEqual([
      "whatsapp",
      "enlace",
      "seccion",
    ]);
    expect(tipo.type === "select" && tipo.required).toBe(true);
    const destino = campoNombrado(accion.fields, "destino");
    expect(destino.type === "select" && destino.options.map((o) => (typeof o === "string" ? o : o.value))).toEqual([
      ...TIPOS_DE_SECCION,
    ]);
    const condicion = (campo: Field) => (campo.admin as { condition?: (d: unknown, h: Record<string, unknown>) => boolean }).condition;
    expect(condicion(campoNombrado(accion.fields, "url"))?.({}, { tipo: "enlace" })).toBe(true);
    expect(condicion(campoNombrado(accion.fields, "url"))?.({}, { tipo: "whatsapp" })).toBe(false);
    expect(condicion(destino)?.({}, { tipo: "seccion" })).toBe(true);
    expect(condicion(campoNombrado(accion.fields, "mensaje"))?.({}, { tipo: "whatsapp" })).toBe(true);
  });

  it("una acción de un solo tipo obligatoria viene con ese tipo elegido", () => {
    const accion = campoAccion("accion", ["whatsapp"]);

    expect(nombresDe(accion.fields)).toEqual(["tipo", "mensaje"]);
    expect(campoNombrado(accion.fields, "tipo")).toMatchObject({ defaultValue: "whatsapp", required: true });
  });

  it("campoBoton pide el texto y la acción, salvo que sea opcional", () => {
    const obligatorio = campoBoton("boton");
    const opcional = campoBoton("boton", true);

    expect(nombresDe(obligatorio.fields)).toEqual(["texto", "accion"]);
    expect(campoNombrado(obligatorio.fields, "texto")).toMatchObject({ required: true });
    expect(campoNombrado(opcional.fields, "texto")).toMatchObject({ required: false });
  });

  it("las acciones con las mismas opciones comparten su tipo enumerado de la base", () => {
    const enumDe = (campos: Field[], nombre: string) => {
      const campo = campoNombrado(campos, nombre);
      return campo.type === "select" ? campo.enumName : undefined;
    };
    const completa = campoAccion("a");
    const otra = campoAccion("b");

    expect(enumDe(completa.fields, "destino")).toBe(enumDe(otra.fields, "destino"));
    expect(enumDe(completa.fields, "tipo")).toBe(enumDe(otra.fields, "tipo"));
    expect(enumDe(campoAccion("c", ["enlace"], false).fields, "tipo")).not.toBe(enumDe(completa.fields, "tipo"));
    expect(campoIcono("a").enumName).toBe(campoIcono("b").enumName);
  });
});
