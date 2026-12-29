import type { Block, Field } from "payload";
import { describe, expect, it } from "vitest";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { Sitios } from "@/collections/Sitios";
import { BLOQUES } from "@/secciones/bloques";
import { incumplimientosDeCadaGuardado } from "@/secciones/reglas/cadaGuardado";
import { incumplimientosDeForma } from "@/secciones/reglas/forma";
import { recorrerCampos } from "@/secciones/reglas/recorrer";
import { conElEstiloFueraDelMolde, conElTipoFueraDelMolde, conLaPaletaFueraDelMolde, conLaVarianteFueraDelMolde } from "../../soporte/moldeSinTipo";
import { sinLaRegla, type IncumplimientoVisible } from "../../soporte/sinLaRegla";

/**
 * Las reglas que protegen el dato y corren en cada guardado, también en borrador: 1 (solo lo que
 * ofrece el molde), 7 (íconos de la lista), 8 (enlaces https) y 9 (largos máximos). Se prueban sobre
 * funciones puras: el hook y Payload se prueban en `reglas-de-cada-guardado.test.ts`.
 */

const CAMPOS = Sitios.fields;

function incumplimientos(datos: Record<string, unknown>): IncumplimientoVisible[] {
  return sinLaRegla(incumplimientosDeCadaGuardado(datos, CAMPOS, BLOQUES));
}

/** Las fotos y los videos del contrato son objetos con una url; en un documento de Payload, un id. */
function esArchivo(valor: object): boolean {
  return "url" in valor && ("textoAlternativo" in valor || Object.keys(valor).length === 1);
}

/** El contrato como lo guarda Payload: textos sueltos en `{ texto }`, archivos como un id y `tipo` como `blockType`. */
function enFormaDePayload(valor: unknown, clave = ""): unknown {
  if (Array.isArray(valor)) {
    return valor.map((elemento) =>
      typeof elemento === "string" ? { texto: elemento } : enFormaDePayload(elemento),
    );
  }
  if (typeof valor !== "object" || valor === null) return valor;
  if (esArchivo(valor)) return 1;
  // Lo que el contrato da como `null` (un grupo vacío, una nota sin completar) no viaja: un grupo `null` no
  // es un dato que Payload acepte.
  return Object.fromEntries(
    Object.entries(valor)
      .filter(([, hijo]) => hijo !== null)
      .map(([nombre, hijo]) => [nombre, enFormaDePayload(hijo, nombre)]),
  );
}

/** El documento de Sabrina con la forma de un documento de `sitios`. */
function documentoDeSabrina(): Record<string, unknown> {
  const { ajustes, secciones } = contenidoDeSabrina;
  const { urlDelSitio: _urlDelSitio, ...ajustesDelDocumento } = ajustes;
  return {
    molde: "sabrina",
    ...(enFormaDePayload(ajustesDelDocumento) as Record<string, unknown>),
    secciones: secciones.map(({ id: _id, tipo, ...resto }) => ({
      blockType: tipo,
      ...(enFormaDePayload(resto) as Record<string, unknown>),
    })),
  };
}

/** Un documento con una sección de cada clase que las reglas miran, para cambiarle una cosa por vez. */
function documento(): Record<string, unknown> & { secciones: Array<Record<string, unknown>> } {
  return documentoDeSabrina() as Record<string, unknown> & { secciones: Array<Record<string, unknown>> };
}

function indiceDe(datos: { secciones: Array<Record<string, unknown>> }, tipo: string): number {
  const indice = datos.secciones.findIndex((seccion) => seccion["blockType"] === tipo);
  if (indice < 0) throw new Error(`El documento de prueba no tiene una sección ${tipo}`);
  return indice;
}

describe("incumplimientosDeCadaGuardado", () => {
  it("un documento válido no tiene incumplimientos", () => {
    expect(incumplimientos(documento())).toEqual([]);
  });

  it("el contenido de Sabrina, con la forma de un documento, pasa todas las reglas", () => {
    // Es el mismo test de arriba visto desde el contenido real: 12 secciones, íconos, enlaces y largos.
    const datos = documento();

    expect(datos.secciones).toHaveLength(12);
    expect(incumplimientos(datos)).toEqual([]);
  });

  describe("regla 1: solo lo que ofrece el molde", () => {
    it("una sección que el molde no tiene", async () => {
      const datos = documento();
      const lugar = indiceDe(datos, "faq");

      const encontrados = await conElTipoFueraDelMolde("faq", () => incumplimientos(datos));

      expect(encontrados).toEqual([
        { ruta: `secciones.${lugar}`, mensaje: "«Preguntas frecuentes» no se puede usar en este sitio." },
      ]);
    });

    it("una sección que ni siquiera está en el catálogo", () => {
      const datos = documento();
      datos.secciones.push({ blockType: "noExiste", variante: "x", visible: true });

      expect(incumplimientos(datos)).toEqual([
        { ruta: "secciones.12", mensaje: "«noExiste» no se puede usar en este sitio." },
      ]);
    });

    it("una variante que el molde no ofrece", async () => {
      const datos = documento();
      const lugar = indiceDe(datos, "faq");
      datos.secciones[lugar] = { ...datos.secciones[lugar], variante: "abierta" };

      // El molde de Sabrina ofrece las dos variantes de las preguntas: se prueba con un molde que solo ofrece la plegada.
      const faltantes = await conLaVarianteFueraDelMolde("faq", "abierta", () => incumplimientos(datos));

      expect(faltantes).toEqual([
        {
          ruta: `secciones.${lugar}.variante`,
          mensaje: "Esa variante no está disponible para «Preguntas frecuentes».",
        },
      ]);
    });

    it("una variante de otro tipo de sección", () => {
      const datos = documento();
      const lugar = indiceDe(datos, "faq");
      datos.secciones[lugar] = { ...datos.secciones[lugar], variante: "pasos" };

      expect(incumplimientos(datos).map((incumplimiento) => incumplimiento.ruta)).toEqual([`secciones.${lugar}.variante`]);
    });

    it("una paleta que el molde no ofrece", async () => {
      const datos = { ...documento(), paleta: "sabrinaAlternativa" };

      // El molde de Sabrina ofrece sus dos paletas: se prueba con un molde que solo ofrece la rosa.
      const faltantes = await conLaPaletaFueraDelMolde("sabrinaAlternativa", () => incumplimientos(datos));

      expect(faltantes).toEqual([
        { ruta: "paleta", mensaje: "Esa paleta no está disponible para este sitio." },
      ]);
    });

    it("un estilo de animación que el molde no ofrece", async () => {
      const datos = { ...documento(), estiloDeAnimacion: "sin-animacion" };

      // El molde de Sabrina ofrece los dos estilos: se prueba con un molde que solo ofrece `suave`.
      const faltantes = await conElEstiloFueraDelMolde("sin-animacion", () => incumplimientos(datos));

      expect(faltantes).toEqual([
        { ruta: "estiloDeAnimacion", mensaje: "Ese estilo de animación no está disponible para este sitio." },
      ]);
      expect(incumplimientos(datos)).toEqual([]);
    });

    it("el molde de Sabrina ofrece las preguntas abiertas y la paleta alternativa", () => {
      const datos = { ...documento(), paleta: "sabrinaAlternativa" };
      const lugar = indiceDe(datos, "faq");
      datos.secciones[lugar] = { ...datos.secciones[lugar], variante: "abierta" };

      expect(incumplimientos(datos)).toEqual([]);
    });

    it("sin un molde que exista, ninguna sección, paleta ni estilo vale", () => {
      const datos = { ...documento(), molde: "toString" };

      const rutas = incumplimientos(datos).map((incumplimiento) => incumplimiento.ruta);

      expect(rutas).toContain("secciones.0");
      expect(rutas).toContain("paleta");
      expect(rutas).toContain("estiloDeAnimacion");
    });

    it("una paleta o un estilo todavía sin elegir no es un incumplimiento (un borrador puede quedar a mitad de camino)", () => {
      const datos = { ...documento(), paleta: undefined, estiloDeAnimacion: null };

      expect(incumplimientos(datos)).toEqual([]);
    });
  });

  describe("regla 7: íconos de una lista cerrada", () => {
    it("un ícono fuera de la lista, en la ruta del campo", () => {
      const datos = documento();
      const lugar = indiceDe(datos, "proposito");
      datos.secciones[lugar] = { ...datos.secciones[lugar], icono: "no-existe" };

      expect(incumplimientos(datos)).toEqual([
        { ruta: `secciones.${lugar}.icono`, mensaje: "Ese ícono no está en la lista." },
      ]);
    });

    it("un ícono dentro de una lista de una sección, y uno del pie", () => {
      const datos = documento();
      const pilares = indiceDe(datos, "sabrinaPilares");
      const lista = (datos.secciones[pilares] as { pilares: Array<Record<string, unknown>> }).pilares;
      lista[2] = { ...lista[2], icono: "no-existe" };
      const pie = datos["pie"] as { enlaces: Array<Record<string, unknown>> };
      pie.enlaces[1] = { ...pie.enlaces[1], icono: "tampoco" };

      // En el orden del formulario: las secciones son la primera pestaña del editor (DP28).
      expect(incumplimientos(datos).map((incumplimiento) => incumplimiento.ruta)).toEqual([
        `secciones.${pilares}.pilares.2.icono`,
        "pie.enlaces.1.icono",
      ]);
    });

    it("un valor que no es un ícono (un número) tampoco pasa", () => {
      const datos = documento();
      const lugar = indiceDe(datos, "proposito");
      datos.secciones[lugar] = { ...datos.secciones[lugar], icono: 7 };

      expect(incumplimientos(datos).map((incumplimiento) => incumplimiento.ruta)).toEqual([`secciones.${lugar}.icono`]);
    });

    it("un ícono dentro de una acción de un botón o de la bandera usa el mismo mensaje", () => {
      const datos = documento();
      const pie = datos["pie"] as { enlaces: Array<Record<string, unknown>> };
      pie.enlaces[0] = { ...pie.enlaces[0], icono: "" };

      expect(incumplimientos(datos)).toEqual([{ ruta: "pie.enlaces.0.icono", mensaje: "Ese ícono no está en la lista." }]);
    });
  });

  describe("regla 7 ampliada: todo select es una de sus opciones", () => {
    const MENSAJE = "Esa opción no está disponible.";

    it("el lugar de un pilar que no es uno de los del campo", () => {
      const datos = documento();
      const pilares = indiceDe(datos, "sabrinaPilares");
      const lista = (datos.secciones[pilares] as { pilares: Array<Record<string, unknown>> }).pilares;
      lista[0] = { ...lista[0], lugar: "enorme" };

      expect(incumplimientos(datos)).toEqual([{ ruta: `secciones.${pilares}.pilares.0.lugar`, mensaje: MENSAJE }]);
    });

    it("el tipo de una acción y el destino de una acción hacia una sección", () => {
      const datos = documento();
      datos["cabecera"] = { boton: { texto: "Hola", accion: { tipo: "zzz" } } };
      datos["bandera"] = { texto: "Hola", accion: { tipo: "seccion", destino: "noExiste" } };

      // En el orden de las pestañas del editor: «Contacto y enlaces» antes que «Bandera».
      expect(incumplimientos(datos)).toEqual([
        { ruta: "cabecera.boton.accion.tipo", mensaje: MENSAJE },
        { ruta: "bandera.accion.destino", mensaje: MENSAJE },
      ]);
    });

    it("el molde, que no es una de las opciones del campo", () => {
      const datos = { ...documento(), molde: "otro" };

      expect(incumplimientos(datos)).toContainEqual({ ruta: "molde", mensaje: MENSAJE });
    });

    it("un valor que no es un texto (un objeto, una lista) tampoco es una opción", () => {
      const datos = documento();
      const pilares = indiceDe(datos, "sabrinaPilares");
      const lista = (datos.secciones[pilares] as { pilares: Array<Record<string, unknown>> }).pilares;
      lista[0] = { ...lista[0], lugar: {} };
      lista[1] = { ...lista[1], lugar: ["grande"] };

      expect(incumplimientos(datos).map((incumplimiento) => incumplimiento.ruta)).toEqual([
        `secciones.${pilares}.pilares.0.lugar`,
        `secciones.${pilares}.pilares.1.lugar`,
      ]);
    });

    it("una variante, una paleta o un estilo que el molde rechaza se dicen una sola vez, con el mensaje del molde", () => {
      const datos = { ...documento(), paleta: "noExiste", estiloDeAnimacion: "noExiste" };
      const lugar = indiceDe(datos, "faq");
      datos.secciones[lugar] = { ...datos.secciones[lugar], variante: "noExiste" };

      const rutas = incumplimientos(datos).map((incumplimiento) => incumplimiento.ruta);

      expect(rutas.filter((ruta) => ruta === "paleta")).toHaveLength(1);
      expect(incumplimientos(datos)).toContainEqual({ ruta: "paleta", mensaje: "Esa paleta no está disponible para este sitio." });
      expect(rutas.filter((ruta) => ruta === `secciones.${lugar}.variante`)).toHaveLength(1);
      expect(rutas.filter((ruta) => ruta === "estiloDeAnimacion")).toHaveLength(1);
    });

    it("lo que todavía no se eligió no incumple", () => {
      const datos = documento();
      const pilares = indiceDe(datos, "sabrinaPilares");
      const lista = (datos.secciones[pilares] as { pilares: Array<Record<string, unknown>> }).pilares;
      lista[0] = { ...lista[0], lugar: null };
      datos["bandera"] = { texto: "Hola", accion: { tipo: null } };

      expect(incumplimientos(datos)).toEqual([]);
    });
  });

  describe("el catálogo extendido (tarea 5 del sitio de decants)", () => {
    /** Un sitio de perfumes con solo un catálogo: lo que se mira es su ruta, no las demás reglas. */
    function conCatalogo(cambio: Record<string, unknown>): Record<string, unknown> {
      return { molde: "perfumes", secciones: [{ blockType: "catalogo", variante: "grilla", visible: true, ...cambio }] };
    }

    const delCatalogo = (datos: Record<string, unknown>) => incumplimientos(datos).filter((incumplimiento) => incumplimiento.ruta.startsWith("secciones.0."));

    it("de uno a tres grupos de filtros, en el orden que se quiera, no incumplen", () => {
      expect(delCatalogo(conCatalogo({ gruposDeFiltros: ["momento"] }))).toEqual([]);
      expect(delCatalogo(conCatalogo({ gruposDeFiltros: ["estacion", "casa", "genero"] }))).toEqual([]);
    });

    it("cuatro grupos no se guardan, tampoco en un borrador", () => {
      expect(delCatalogo(conCatalogo({ gruposDeFiltros: ["genero", "familia", "casa", "momento"] }))).toEqual([
        { ruta: "secciones.0.gruposDeFiltros", mensaje: "Elegí hasta 3 opciones." },
      ]);
    });

    it("un grupo repetido no se guarda", () => {
      expect(delCatalogo(conCatalogo({ gruposDeFiltros: ["casa", "familia", "casa"] }))).toEqual([
        { ruta: "secciones.0.gruposDeFiltros", mensaje: "Esa opción ya está elegida." },
      ]);
    });

    it("un grupo que no existe se rechaza con el mensaje de las opciones, y una lista vacía en un borrador no incumple", () => {
      expect(delCatalogo(conCatalogo({ gruposDeFiltros: ["genero", "color"] }))).toEqual([
        { ruta: "secciones.0.gruposDeFiltros", mensaje: "Esa opción no está disponible." },
      ]);
      expect(delCatalogo(conCatalogo({ gruposDeFiltros: [] }))).toEqual([]);
    });

    it("el texto de la botella sin {numero} se rechaza con su mensaje, y con el marcador pasa", () => {
      const MENSAJE = "Tiene que incluir {numero}, el lugar donde va el número de la botella. Por ejemplo: Botella {numero}";

      expect(delCatalogo(conCatalogo({ textos: { botella: "Botella" } }))).toEqual([{ ruta: "secciones.0.textos.botella", mensaje: MENSAJE }]);
      expect(delCatalogo(conCatalogo({ textos: { botella: "Botella {numero}" } }))).toEqual([]);
      expect(delCatalogo(conCatalogo({ textos: { botella: "Frasco {numero} del lote" } }))).toEqual([]);
    });

    it("un texto de la botella que todavía no se escribió no incumple: un borrador puede quedar a medias", () => {
      expect(delCatalogo(conCatalogo({ textos: { botella: "" } }))).toEqual([]);
      expect(delCatalogo(conCatalogo({ textos: {} }))).toEqual([]);
    });
  });

  describe("los tres perfumes de un combo (tarea 11 del sitio de decants)", () => {
    const MENSAJE = "Un combo lleva tres perfumes.";

    /** Un sitio con solo unos combos: lo que se mira es la ruta de sus perfumes, no las demás reglas. */
    function conCombos(...combos: Array<Record<string, unknown>>): Record<string, unknown> {
      return { molde: "decants", secciones: [{ blockType: "decantsCombos", variante: "porOcasion", visible: true, combos }] };
    }

    const delCombo = (datos: Record<string, unknown>) => incumplimientos(datos).filter((incumplimiento) => incumplimiento.ruta.startsWith("secciones.0."));

    it("con tres perfumes no incumple", () => {
      expect(delCombo(conCombos({ nombre: "Uno", productos: [1, 2, 3] }))).toEqual([]);
    });

    it("con uno, dos o cuatro se rechaza con su mensaje, tampoco en un borrador, y dice cuál combo", () => {
      expect(delCombo(conCombos({ productos: [1, 2, 3] }, { productos: [1, 2] }))).toEqual([{ ruta: "secciones.0.combos.1.productos", mensaje: MENSAJE }]);
      expect(delCombo(conCombos({ productos: [1] }))).toEqual([{ ruta: "secciones.0.combos.0.productos", mensaje: MENSAJE }]);
      expect(delCombo(conCombos({ productos: [1, 2, 3, 4] }))).toEqual([{ ruta: "secciones.0.combos.0.productos", mensaje: MENSAJE }]);
    });

    it("un combo que todavía no tiene perfumes no incumple: un borrador puede quedar a medias, y al publicar lo pide el campo", () => {
      expect(delCombo(conCombos({ productos: [] }))).toEqual([]);
      expect(delCombo(conCombos({ nombre: "Sin elegir" }))).toEqual([]);
    });

    it("la regla es del campo marcado, no del nombre: los destacados siguen sin una cantidad exacta", () => {
      const destacados = { molde: "perfumes", secciones: [{ blockType: "destacados", variante: "tira", visible: true, productos: [1, 2] }] };

      expect(delCombo(destacados)).toEqual([]);
    });
  });

  describe("regla 8: todo enlace es https:// válido", () => {
    const MENSAJE = "El enlace tiene que empezar con https://";

    it("un enlace javascript: en el pie", () => {
      const datos = documento();
      const pie = datos["pie"] as { enlaces: Array<Record<string, unknown>> };
      pie.enlaces[0] = { ...pie.enlaces[0], url: "javascript:alert(1)" };

      expect(incumplimientos(datos)).toEqual([{ ruta: "pie.enlaces.0.url", mensaje: MENSAJE }]);
    });

    it("un enlace javascript: en un reel", () => {
      const datos = documento();
      const lugar = indiceDe(datos, "sabrinaReels");
      const reels = (datos.secciones[lugar] as { reels: Array<Record<string, unknown>> }).reels;
      reels[1] = { ...reels[1], accion: { tipo: "enlace", url: "javascript:alert(1)" } };

      expect(incumplimientos(datos)).toEqual([{ ruta: `secciones.${lugar}.reels.1.accion.url`, mensaje: MENSAJE }]);
    });

    it("un enlace javascript: en una acción de la cabecera", () => {
      const datos = documento();
      datos["cabecera"] = { boton: { texto: "Hola", accion: { tipo: "enlace", url: "javascript:alert(1)" } } };

      expect(incumplimientos(datos)).toEqual([{ ruta: "cabecera.boton.accion.url", mensaje: MENSAJE }]);
    });

    it("http:// sin la s, y un texto que no es una dirección, tampoco pasan", () => {
      const datos = documento();
      datos["pie"] = {
        ...(datos["pie"] as object),
        enlaces: [
          { texto: "a", icono: "link", url: "http://sitio.com" },
          { texto: "b", icono: "link", url: "sitio.com" },
        ],
      };

      expect(incumplimientos(datos).map((incumplimiento) => incumplimiento.ruta)).toEqual([
        "pie.enlaces.0.url",
        "pie.enlaces.1.url",
      ]);
    });

    it("una acción de tipo enlace sin dirección (vacía, nula o ausente) se rechaza: dibujaría un botón roto", () => {
      for (const accion of [{ tipo: "enlace" }, { tipo: "enlace", url: "" }, { tipo: "enlace", url: null }]) {
        const datos = documento();
        datos["cabecera"] = { boton: { texto: "Hola", accion } };

        expect(incumplimientos(datos)).toEqual([{ ruta: "cabecera.boton.accion.url", mensaje: MENSAJE }]);
      }
    });

    it("una acción sin dirección en un reel también, y las que no son de enlace no la necesitan", () => {
      const datos = documento();
      const lugar = indiceDe(datos, "sabrinaReels");
      const reels = (datos.secciones[lugar] as { reels: Array<Record<string, unknown>> }).reels;
      reels[1] = { ...reels[1], accion: { tipo: "enlace" } };
      expect(incumplimientos(datos)).toEqual([{ ruta: `secciones.${lugar}.reels.1.accion.url`, mensaje: MENSAJE }]);

      delete reels[1]!["accion"];
      expect(incumplimientos(datos)).toEqual([]);

      datos["cabecera"] = { boton: { texto: "Hola", accion: { tipo: "whatsapp" } } };
      expect(incumplimientos(datos)).toEqual([]);
    });

    it("un enlace vacío o ausente fuera de una acción no es un incumplimiento (un borrador puede quedar a mitad de camino)", () => {
      const datos = documento();
      datos["pie"] = {
        ...(datos["pie"] as object),
        enlaces: [
          { texto: "a", icono: "link", url: "" },
          { texto: "b", icono: "link", url: null },
          { texto: "c", icono: "link" },
        ],
      };

      expect(incumplimientos(datos)).toEqual([]);
    });
  });

  describe("regla 9: largos máximos", () => {
    it("un texto de un carácter más que su máximo, y uno justo en el máximo", () => {
      const justo = { ...documento(), nombre: "a".repeat(30) };
      const demasiado = { ...documento(), nombre: "a".repeat(31) };

      expect(incumplimientos(justo)).toEqual([]);
      expect(incumplimientos(demasiado)).toEqual([
        { ruta: "nombre", mensaje: "Este texto admite hasta 30 caracteres." },
      ]);
    });

    it("un texto dentro de una lista de una sección, con su ruta", () => {
      const datos = documento();
      const lugar = indiceDe(datos, "marcas");
      const marcas = (datos.secciones[lugar] as { marcas: Array<Record<string, unknown>> }).marcas;
      marcas[3] = { texto: "a".repeat(41) };

      expect(incumplimientos(datos)).toEqual([
        { ruta: `secciones.${lugar}.marcas.3.texto`, mensaje: "Este texto admite hasta 40 caracteres." },
      ]);
    });

    it("cada texto lleva su propio máximo", () => {
      const datos = documento();
      datos["seo"] = {
        ...(datos["seo"] as object),
        titulo: "a".repeat(101),
        descripcion: "a".repeat(290),
      };

      expect(incumplimientos(datos)).toEqual([
        { ruta: "seo.titulo", mensaje: "Este texto admite hasta 100 caracteres." },
      ]);
    });
  });

  it("junta todos los incumplimientos de un guardado", () => {
    const datos = { ...documento(), paleta: "paletaInventada", nombre: "a".repeat(31) };

    expect(incumplimientos(datos).map((incumplimiento) => incumplimiento.ruta).sort()).toEqual(["nombre", "paleta"]);
  });
});

describe("incumplimientosDeForma", () => {
  const MENSAJE = "Ese dato no tiene la forma esperada.";
  const forma = (datos: unknown) => sinLaRegla(incumplimientosDeForma(datos, CAMPOS, BLOQUES));

  it("un documento válido y uno sin nada no tienen incumplimientos", () => {
    expect(forma(documento())).toEqual([]);
    expect(forma({})).toEqual([]);
  });

  it("un grupo con nombre que es null, un texto o una lista", () => {
    for (const grupo of ["seo", "cabecera", "pie", "bandera", "datosDeContacto", "botonFlotante"]) {
      for (const valor of [null, "x", []]) {
        expect(forma({ [grupo]: valor })).toEqual([{ ruta: grupo, mensaje: MENSAJE }]);
      }
    }
  });

  it("un grupo dentro de una sección, con su ruta: el botón de la portada y su acción", () => {
    const datos = documento();
    datos.secciones[0] = { ...datos.secciones[0], botonPrincipal: null, botonSecundario: { texto: "a", accion: null } };

    expect(forma(datos)).toEqual([
      { ruta: "secciones.0.botonPrincipal", mensaje: MENSAJE },
      { ruta: "secciones.0.botonSecundario.accion", mensaje: MENSAJE },
    ]);
  });

  it("una sección que no es un objeto", () => {
    expect(forma({ secciones: [null, "x", 5, [], {}] })).toEqual([
      { ruta: "secciones.0", mensaje: MENSAJE },
      { ruta: "secciones.1", mensaje: MENSAJE },
      { ruta: "secciones.2", mensaje: MENSAJE },
      { ruta: "secciones.3", mensaje: MENSAJE },
    ]);
  });

  it("un elemento de una lista, dentro y fuera de las secciones, que no es un objeto", () => {
    const datos = documento();
    const lugar = indiceDe(datos, "faq");
    datos.secciones[lugar] = { ...datos.secciones[lugar], items: [{ pregunta: "a", respuesta: "b" }, null] };
    datos["pie"] = { ...(datos["pie"] as object), enlaces: ["x"] };

    expect(forma(datos)).toEqual([
      { ruta: `secciones.${lugar}.items.1`, mensaje: MENSAJE },
      { ruta: "pie.enlaces.0", mensaje: MENSAJE },
    ]);
  });

  it("una lista null es una lista vacía: no incumple", () => {
    expect(forma({ secciones: null, pie: { enlaces: null } })).toEqual([]);
  });

  it("un checkbox que no es verdadero o falso", () => {
    const datos = documento();
    datos.secciones[1] = { ...datos.secciones[1], visible: "si" };

    expect(forma(datos)).toEqual([{ ruta: "secciones.1.visible", mensaje: MENSAJE }]);
    expect(forma({ secciones: [{ blockType: "faq", visible: {} }] })).toEqual([{ ruta: "secciones.0.visible", mensaje: MENSAJE }]);
  });

  it("una fecha que no es una fecha, y una que sí", () => {
    expect(forma({ bandera: { venceEl: "no es una fecha" } })).toEqual([{ ruta: "bandera.venceEl", mensaje: MENSAJE }]);
    expect(forma({ bandera: { venceEl: 5 } })).toEqual([{ ruta: "bandera.venceEl", mensaje: MENSAJE }]);
    expect(forma({ bandera: { venceEl: "2026-12-31T03:00:00.000Z" } })).toEqual([]);
    expect(forma({ bandera: { venceEl: null } })).toEqual([]);
  });

  it("un texto que no es un texto", () => {
    expect(forma({ nombre: 5 })).toEqual([{ ruta: "nombre", mensaje: MENSAJE }]);
    expect(forma({ nombre: {} })).toEqual([{ ruta: "nombre", mensaje: MENSAJE }]);
    expect(forma({ nombre: null })).toEqual([]);
  });

  it("un grupo mal formado da un solo incumplimiento, no uno por cada hijo", () => {
    expect(forma({ seo: null })).toHaveLength(1);
  });

  it("con datos que no son un documento, no dice nada", () => {
    expect(forma(null)).toEqual([]);
    expect(forma("texto")).toEqual([]);
  });
});

describe("todo campo de texto del sitio declara su largo máximo", () => {
  /** Las rutas de los campos de texto sin `maxLength`, leídas de la configuración. */
  function sinMaximo(campos: Field[], bloques: Block[], prefijo: string): string[] {
    return campos.flatMap((campo): string[] => {
      const nombre = "name" in campo && campo.name ? campo.name : "";
      switch (campo.type) {
        case "text":
        case "textarea":
          return typeof campo.maxLength === "number" ? [] : [`${prefijo}${nombre}`];
        case "group":
        case "array":
          return sinMaximo(campo.fields, bloques, `${prefijo}${nombre}.`);
        case "row":
        case "collapsible":
          return sinMaximo(campo.fields, bloques, prefijo);
        case "tabs":
          return campo.tabs.flatMap((pestana) =>
            sinMaximo(pestana.fields, bloques, "name" in pestana && pestana.name ? `${prefijo}${pestana.name}.` : prefijo),
          );
        case "blocks":
          return bloques.flatMap((bloque) => sinMaximo(bloque.fields, bloques, `${prefijo}${nombre}[${bloque.slug}].`));
        default:
          return [];
      }
    });
  }

  it("ninguno queda sin tope: sin tope, el borrador aceptaría cualquier largo", () => {
    expect(sinMaximo(CAMPOS, BLOQUES, "")).toEqual([]);
  });
});

describe("recorrerCampos", () => {
  /** `blockReferences` tipa sus claves con los bloques generados de Payload: acá son bloques de prueba. */
  const referencias = (...claves: string[]) => claves as never[];

  const bloqueDeLista: Block = {
    slug: "galeria",
    fields: [
      { name: "titulo", type: "text" },
      { name: "fotos", type: "array", fields: [{ name: "pie", type: "text" }] },
    ],
  };
  const campos: Field[] = [
    { name: "nombre", type: "text" },
    { name: "seo", type: "group", fields: [{ name: "titulo", type: "text" }] },
    { name: "partes", type: "blocks", blocks: [], blockReferences: referencias("galeria") },
  ];

  it("da la ruta, el campo y el valor de cada campo con valor, dentro de grupos, bloques y listas", () => {
    const datos = {
      nombre: "Sitio",
      seo: { titulo: "SEO" },
      partes: [{ blockType: "galeria", titulo: "G", fotos: [{ pie: "uno" }, { pie: "dos" }] }],
    };

    const encontrados = recorrerCampos(campos, [bloqueDeLista], datos);

    expect(encontrados.map(({ ruta, valor }) => [ruta, valor])).toEqual([
      ["nombre", "Sitio"],
      ["seo.titulo", "SEO"],
      ["partes.0.titulo", "G"],
      ["partes.0.fotos.0.pie", "uno"],
      ["partes.0.fotos.1.pie", "dos"],
    ]);
    expect(encontrados[0]?.campo).toBe(campos[0]);
  });

  it("numera las secciones como lo hace Payload en sus rutas, con otro tipo de bloque en medio", () => {
    const otro: Block = { slug: "otra", fields: [{ name: "texto", type: "text" }] };
    const datos = {
      partes: [{ blockType: "otra", texto: "a" }, { blockType: "galeria", titulo: "b" }],
    };

    const rutas = recorrerCampos(
      [{ name: "partes", type: "blocks", blocks: [], blockReferences: referencias("galeria", "otra") }],
      [bloqueDeLista, otro],
      datos,
    ).map(({ ruta }) => ruta);

    expect(rutas).toEqual(["partes.0.texto", "partes.1.titulo"]);
  });

  it("también encuentra los bloques declarados dentro del campo", () => {
    const rutas = recorrerCampos(
      [{ name: "partes", type: "blocks", blocks: [bloqueDeLista] }],
      [],
      { partes: [{ blockType: "galeria", titulo: "G" }] },
    ).map(({ ruta }) => ruta);

    expect(rutas).toEqual(["partes.0.titulo"]);
  });

  it("salta un bloque que no conoce y lo que no es un dato", () => {
    const datos = {
      nombre: undefined,
      seo: null,
      partes: [{ blockType: "desconocido", titulo: "x" }, null, "texto", { blockType: "galeria", titulo: "G" }],
    };

    const rutas = recorrerCampos(campos, [bloqueDeLista], datos).map(({ ruta }) => ruta);

    expect(rutas).toEqual(["partes.3.titulo"]);
  });

  it("entra a las filas, los plegables y las pestañas sin sumarles un nivel, salvo la pestaña con nombre", () => {
    const distribucion: Field[] = [
      { type: "row", fields: [{ name: "a", type: "text" }] },
      { type: "collapsible", label: "Más", fields: [{ name: "b", type: "text" }] },
      {
        type: "tabs",
        tabs: [
          { label: "Sin nombre", fields: [{ name: "c", type: "text" }] },
          { name: "con", label: "Con nombre", fields: [{ name: "d", type: "text" }] },
        ],
      },
    ];

    const rutas = recorrerCampos(distribucion, [], { a: "1", b: "2", c: "3", con: { d: "4" } }).map(({ ruta }) => ruta);

    expect(rutas).toEqual(["a", "b", "c", "con.d"]);
  });

  it("un grupo sin nombre no suma un nivel", () => {
    const rutas = recorrerCampos([{ type: "group", fields: [{ name: "a", type: "text" }] }], [], { a: "1" }).map(({ ruta }) => ruta);

    expect(rutas).toEqual(["a"]);
  });

  it("con contenedores: true también da los grupos, las listas y las secciones, con su valor tal como llegó", () => {
    const datos = { seo: null, partes: [null, { blockType: "galeria", titulo: "G" }] };

    const encontrados = recorrerCampos(campos, [bloqueDeLista], datos, { contenedores: true });

    expect(encontrados.map(({ ruta, valor }) => [ruta, valor])).toEqual([
      ["seo", null],
      ["partes", datos.partes],
      ["partes.1.titulo", "G"],
    ]);
  });

  it("con datos que no son un documento, no encuentra nada", () => {
    expect(recorrerCampos(campos, [bloqueDeLista], null)).toEqual([]);
    expect(recorrerCampos(campos, [bloqueDeLista], "texto")).toEqual([]);
  });
});
