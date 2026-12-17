import type { Field } from "payload";
import { describe, expect, it } from "vitest";
import { armarMolde, MOLDES } from "@axs/cms-client";
import { Sitios } from "@/collections/Sitios";
import { BLOQUES } from "@/secciones/bloques";
import { calcularEfecto, pideBajarElSitio } from "@/secciones/publicacion";
import {
  incumplimientosDePublicacion,
  incumplimientosDelSitioViejo,
  LISTAS_CON_MINIMO,
  LISTAS_SIN_MINIMO,
} from "@/secciones/reglas/publicacion";
import type { Incumplimiento } from "@/secciones/reglas/cadaGuardado";
import { documentoDeSabrina, indiceDe, type DocumentoDeSabrina } from "../../soporte/documentoDeSabrina";

/**
 * Las reglas que valen solo cuando el resultado queda publicado (2, 3, 4, 5, 6 y 10 de la sección 6 del
 * diseño, la validez de las acciones `seccion` y el botón del pack todavía no disponible) y el cálculo
 * del efecto de una operación sobre lo publicado. Son funciones puras: los hooks y Payload se prueban en
 * `reglas-de-publicacion.test.ts` y `efecto-de-publicar.test.ts`.
 */

describe("calcularEfecto", () => {
  type Entrada = Parameters<typeof calcularEfecto>[0];
  const base: Entrada = {
    operacion: "update",
    draft: false,
    estadoPedido: undefined,
    estadoDeLaUltimaVersion: "published",
    estadoPublicado: "published",
  };

  const casos: Array<[string, Partial<Entrada>, "ninguno" | "publica" | "despublica"]> = [
    // create: sin borrador, publica solo si lo pide; con borrador Payload fuerza `draft`
    ["create sin borrador y publicado", { operacion: "create", estadoPedido: "published", estadoPublicado: undefined, estadoDeLaUltimaVersion: undefined }, "publica"],
    ["create sin borrador y sin estado (queda en borrador)", { operacion: "create", estadoPublicado: undefined, estadoDeLaUltimaVersion: undefined }, "ninguno"],
    ["create con borrador aunque pida publicado", { operacion: "create", draft: true, estadoPedido: "published", estadoPublicado: undefined, estadoDeLaUltimaVersion: undefined }, "ninguno"],
    // update: (a) sin borrador y sin estado sobre un sitio publicado sin borrador posterior
    ["(a) update sin borrador ni estado, sin borrador posterior", {}, "publica"],
    // (b) lo mismo con un borrador más nuevo: Payload rellena el estado con el de la última versión
    ["(b) update sin borrador ni estado, con un borrador más nuevo", { estadoDeLaUltimaVersion: "draft" }, "despublica"],
    ["update sin borrador ni estado, con un borrador más nuevo y nada publicado", { estadoDeLaUltimaVersion: "draft", estadoPublicado: "draft" }, "ninguno"],
    // (c) draft=true con estado publicado publica
    ["(c) update con borrador y estado publicado", { draft: true, estadoPedido: "published" }, "publica"],
    ["update con borrador y sin estado", { draft: true }, "ninguno"],
    ["update con borrador y estado borrador", { draft: true, estadoPedido: "draft" }, "ninguno"],
    ["update sin borrador y estado publicado", { estadoPedido: "published", estadoPublicado: "draft" }, "publica"],
    ["update sin borrador y estado borrador sobre un sitio publicado", { estadoPedido: "draft" }, "despublica"],
    ["update sin borrador y estado borrador sobre un sitio sin publicar", { estadoPedido: "draft", estadoPublicado: "draft" }, "ninguno"],
    ["update sin saber el estado resultante se trata como publicación", { estadoDeLaUltimaVersion: undefined }, "publica"],
    // (d) restaurar sin draft: el estado de la versión se escribe en la tabla principal
    ["(d) restaurar sin borrador una versión publicada", { operacion: "restoreVersion", estadoPedido: "published", estadoPublicado: "draft", estadoDeLaUltimaVersion: "draft" }, "publica"],
    ["(d) restaurar sin borrador una versión en borrador sobre un sitio publicado", { operacion: "restoreVersion", estadoPedido: "draft" }, "despublica"],
    ["restaurar sin borrador una versión en borrador sobre un sitio sin publicar", { operacion: "restoreVersion", estadoPedido: "draft", estadoPublicado: "draft" }, "ninguno"],
    ["restaurar no mira la última versión", { operacion: "restoreVersion", estadoPedido: "draft", estadoDeLaUltimaVersion: "published" }, "despublica"],
    ["restaurar sin saber el estado de la versión se trata como publicación", { operacion: "restoreVersion", estadoPedido: undefined }, "publica"],
    // (e) restaurar con draft=true: solo una versión nueva
    ["(e) restaurar con borrador una versión publicada", { operacion: "restoreVersion", draft: true, estadoPedido: "published" }, "ninguno"],
    ["(e) restaurar con borrador una versión en borrador", { operacion: "restoreVersion", draft: true, estadoPedido: "draft" }, "ninguno"],
  ];

  it.each(casos)("%s", (_nombre, cambios, esperado) => {
    expect(calcularEfecto({ ...base, ...cambios })).toBe(esperado);
  });
});

describe("pideBajarElSitio", () => {
  it("solo guardar diciendo el estado en borrador lo pide", () => {
    expect(pideBajarElSitio("update", "draft")).toBe(true);
  });

  it.each([
    ["guardar sin decir el estado: Payload lo completa con el de la última versión", pideBajarElSitio("update", undefined)],
    ["guardar como publicado", pideBajarElSitio("update", "published")],
    ["restaurar una versión que es un borrador", pideBajarElSitio("restoreVersion", "draft")],
    ["crear", pideBajarElSitio("create", "draft")],
  ])("%s no lo pide", (_nombre, pide) => {
    expect(pide).toBe(false);
  });
});

describe("incumplimientosDePublicacion", () => {
  const molde = MOLDES.sabrina;

  function incumplimientos(datos: Record<string, unknown>, delMolde = molde): Incumplimiento[] {
    return incumplimientosDePublicacion(datos, delMolde);
  }

  function seccion(tipo: string, variante: string, extra: Record<string, unknown> = {}, visible = true) {
    return { blockType: tipo, variante, visible, ...extra };
  }

  /** La portada de Sabrina sin el botón que lleva a otra sección: para armar listas con pocas secciones. */
  function portadaSinBotonHaciaOtra(datos: DocumentoDeSabrina): Record<string, unknown> {
    const portada = datos.secciones[indiceDe(datos, "sabrinaHero")] as Record<string, unknown>;
    return { ...portada, botonSecundario: { texto: "Escribime", accion: { tipo: "whatsapp" } } };
  }

  /** Oculta (o muestra) la sección de ese tipo. */
  function ocultar(datos: DocumentoDeSabrina, tipo: string, visible = false): number {
    const lugar = indiceDe(datos, tipo);
    datos.secciones[lugar] = { ...datos.secciones[lugar], visible };
    return lugar;
  }

  it("el contenido de referencia de Sabrina no tiene incumplimientos", () => {
    expect(incumplimientos(documentoDeSabrina())).toEqual([]);
  });

  describe("regla 2: un tipo no se repite", () => {
    it("la segunda sección del mismo tipo, en su lugar", () => {
      const datos = documentoDeSabrina();
      datos.secciones.push({ ...datos.secciones[indiceDe(datos, "faq")] });

      expect(incumplimientos(datos)).toEqual([
        { ruta: "secciones.12", mensaje: "«Preguntas frecuentes» ya está en el sitio: cada sección va una sola vez." },
      ]);
    });

    it("cada repetición se nombra, la tercera también", () => {
      const datos = documentoDeSabrina();
      const faq = datos.secciones[indiceDe(datos, "faq")];
      datos.secciones.push({ ...faq }, { ...faq });

      expect(incumplimientos(datos).map((incumplimiento) => incumplimiento.ruta)).toEqual(["secciones.12", "secciones.13"]);
    });

    it("una repetida oculta también cuenta: el tipo ya está en el sitio", () => {
      const datos = documentoDeSabrina();
      datos.secciones.push({ ...datos.secciones[indiceDe(datos, "faq")], visible: false });

      expect(incumplimientos(datos).map((incumplimiento) => incumplimiento.ruta)).toEqual(["secciones.12"]);
    });
  });

  describe("regla 3: obligatorias y mínimo de secciones visibles", () => {
    it("la portada oculta no se puede publicar", () => {
      const datos = documentoDeSabrina();
      ocultar(datos, "sabrinaHero");

      expect(incumplimientos(datos)).toEqual([{ ruta: "secciones", mensaje: "«Portada» no se puede quitar ni ocultar." }]);
    });

    it("la portada quitada tampoco", () => {
      const datos = documentoDeSabrina();
      datos.secciones.splice(indiceDe(datos, "sabrinaHero"), 1);

      expect(incumplimientos(datos)).toEqual([{ ruta: "secciones", mensaje: "«Portada» no se puede quitar ni ocultar." }]);
    });

    it("el mínimo cuenta las visibles, con la portada, y no las ocultas", () => {
      const datos = documentoDeSabrina();
      datos.secciones = [
        portadaSinBotonHaciaOtra(datos),
        datos.secciones[indiceDe(datos, "proposito")] as Record<string, unknown>,
        datos.secciones[indiceDe(datos, "marcas")] as Record<string, unknown>,
        // Cinco secciones más, ocultas: con la portada y dos visibles quedan 3 y el mínimo es 4.
        ...["faq", "testimonios", "contacto", "comoTrabajo", "sobreMi"].map(
          (tipo) => ({ ...datos.secciones[indiceDe(datos, tipo)], visible: false }),
        ),
      ];

      expect(incumplimientos(datos)).toEqual([
        { ruta: "secciones", mensaje: "El sitio tiene que mostrar al menos 4 secciones." },
      ]);
    });

    it("con exactamente el mínimo de visibles pasa", () => {
      const datos = documentoDeSabrina();
      datos.secciones = [
        portadaSinBotonHaciaOtra(datos),
        ...["proposito", "marcas", "faq"].map((tipo) => datos.secciones[indiceDe(datos, tipo)] as Record<string, unknown>),
        ...["testimonios", "contacto"].map((tipo) => ({ ...datos.secciones[indiceDe(datos, tipo)], visible: false })),
      ];

      expect(incumplimientos(datos)).toEqual([]);
    });

    it("un molde con una sola sección mínima habla en singular", () => {
      const pequeno = armarMolde({ ...molde, clave: "sabrina", tipos: { sabrinaHero: ["escenas"], faq: ["acordeon"] }, obligatorias: [], alPrincipio: [], minimoDeVisibles: 1 });
      const datos = { secciones: [seccion("faq", "acordeon", { items: [{}] }, false)] };

      expect(incumplimientos(datos, pequeno)).toEqual([
        { ruta: "secciones", mensaje: "El sitio tiene que mostrar al menos 1 sección." },
      ]);
    });
  });

  describe("regla 4: lo que va al principio va al principio", () => {
    it("la portada en cualquier otro lugar", () => {
      const datos = documentoDeSabrina();
      const portada = datos.secciones.shift() as Record<string, unknown>;
      datos.secciones.splice(2, 0, portada);

      expect(incumplimientos(datos)).toEqual([{ ruta: "secciones.2", mensaje: "«Portada» tiene que ir al principio." }]);
    });

    it("una oculta antes de la portada no la corre: solo cuentan las visibles", () => {
      const datos = documentoDeSabrina();
      const faq = datos.secciones.splice(indiceDe(datos, "faq"), 1)[0] as Record<string, unknown>;
      datos.secciones.unshift({ ...faq, visible: false });

      expect(incumplimientos(datos)).toEqual([]);
    });

    it("una visible antes de la portada sí", () => {
      const datos = documentoDeSabrina();
      const faq = datos.secciones.splice(indiceDe(datos, "faq"), 1)[0] as Record<string, unknown>;
      datos.secciones.unshift(faq);

      expect(incumplimientos(datos)).toEqual([{ ruta: "secciones.1", mensaje: "«Portada» tiene que ir al principio." }]);
    });

    it("con varios al principio, cada uno en su orden", () => {
      const dosAlPrincipio = armarMolde({
        ...molde,
        tipos: { sabrinaHero: ["escenas"], proposito: ["frase"], faq: ["acordeon"], marcas: ["franja"] },
        obligatorias: [],
        alPrincipio: ["sabrinaHero", "proposito"],
        minimoDeVisibles: 1,
      });
      const lista = (...tipos: string[]) => ({
        secciones: tipos.map((tipo) => seccion(tipo, tipo === "sabrinaHero" ? "escenas" : tipo === "proposito" ? "frase" : tipo === "faq" ? "acordeon" : "franja", { items: [{}], marcas: [{}] })),
      });

      expect(incumplimientos(lista("sabrinaHero", "proposito", "faq"), dosAlPrincipio)).toEqual([]);
      expect(incumplimientos(lista("proposito", "sabrinaHero", "faq"), dosAlPrincipio).map((incumplimiento) => incumplimiento.ruta)).toEqual([
        "secciones.1",
        "secciones.0",
      ]);
    });
  });

  describe("regla 5: no más de dos seguidas con el mismo diseño", () => {
    // Hoy ningún molde tiene tres tipos de la misma familia: las dos variantes de las preguntas comparten
    // la familia `preguntas`, y la regla 2 (aparte) marca la repetición del tipo.
    const conPreguntas = armarMolde({
      ...molde,
      tipos: { ...molde.tipos, faq: ["acordeon", "abierta"] },
    });

    function faq(variante: "acordeon" | "abierta", visible = true) {
      return seccion("faq", variante, { items: [{}] }, visible);
    }

    function soloRegla5(datos: Record<string, unknown>): Incumplimiento[] {
      return incumplimientos(datos, conPreguntas).filter((incumplimiento) => incumplimiento.mensaje.startsWith("No pueden ir más de dos"));
    }

    it("tres seguidas, nombradas en el lugar de la tercera", () => {
      const datos = documentoDeSabrina();
      datos.secciones = [datos.secciones[0] as Record<string, unknown>, faq("acordeon"), faq("abierta"), faq("acordeon")];

      expect(soloRegla5(datos)).toEqual([
        {
          ruta: "secciones.3",
          mensaje:
            "No pueden ir más de dos secciones seguidas con el mismo diseño: «Preguntas frecuentes», «Preguntas frecuentes» y «Preguntas frecuentes».",
        },
      ]);
    });

    it("dos seguidas pasan", () => {
      const datos = documentoDeSabrina();
      datos.secciones = [datos.secciones[0] as Record<string, unknown>, faq("acordeon"), faq("abierta")];

      expect(soloRegla5(datos)).toEqual([]);
    });

    it("una de otra familia en el medio corta la seguidilla", () => {
      const datos = documentoDeSabrina();
      const proposito = datos.secciones[indiceDe(datos, "proposito")] as Record<string, unknown>;
      datos.secciones = [faq("acordeon"), faq("abierta"), proposito, faq("acordeon")];

      expect(soloRegla5(datos)).toEqual([]);
    });

    it("una oculta en el medio no corta la seguidilla: quien visita no la ve", () => {
      const datos = documentoDeSabrina();
      const proposito = datos.secciones[indiceDe(datos, "proposito")] as Record<string, unknown>;
      datos.secciones = [faq("acordeon"), faq("abierta"), { ...proposito, visible: false }, faq("acordeon")];

      expect(soloRegla5(datos).map((incumplimiento) => incumplimiento.ruta)).toEqual(["secciones.3"]);
    });

    it("una oculta que seria la tercera no cuenta", () => {
      const datos = documentoDeSabrina();
      datos.secciones = [faq("acordeon"), faq("abierta"), faq("acordeon", false)];

      expect(soloRegla5(datos)).toEqual([]);
    });

    it("cuatro seguidas dan un incumplimiento por cada tercia", () => {
      const datos = documentoDeSabrina();
      datos.secciones = [faq("acordeon"), faq("abierta"), faq("acordeon"), faq("abierta")];

      expect(soloRegla5(datos).map((incumplimiento) => incumplimiento.ruta)).toEqual(["secciones.2", "secciones.3"]);
    });

    it("una variante sin elegir no tiene familia y no junta nada", () => {
      const datos = documentoDeSabrina();
      datos.secciones = [seccion("faq", "", { items: [{}] }), faq("acordeon"), faq("abierta")];

      expect(soloRegla5(datos)).toEqual([]);
    });
  });

  describe("regla 6: un destacado por lista", () => {
    function listaDe(datos: DocumentoDeSabrina, tipo: string, campo: string): Array<Record<string, unknown>> {
      return (datos.secciones[indiceDe(datos, tipo)] as Record<string, unknown>)[campo] as Array<Record<string, unknown>>;
    }

    it("dos testimonios destacados", () => {
      const datos = documentoDeSabrina();
      const lista = listaDe(datos, "testimonios", "testimonios");
      lista.forEach((testimonio, indice) => (testimonio["destacado"] = indice < 2));

      expect(incumplimientos(datos)).toEqual([
        { ruta: `secciones.${indiceDe(datos, "testimonios")}.testimonios`, mensaje: "Solo un testimonio puede ir destacado." },
      ]);
    });

    it("uno destacado, o ninguno, pasa", () => {
      const datos = documentoDeSabrina();
      const lista = listaDe(datos, "testimonios", "testimonios");
      lista.forEach((testimonio) => (testimonio["destacado"] = false));
      expect(incumplimientos(datos)).toEqual([]);

      lista[0]!["destacado"] = true;
      expect(incumplimientos(datos)).toEqual([]);
    });

    it("dos pilares en el lugar grande", () => {
      const datos = documentoDeSabrina();
      const lista = listaDe(datos, "sabrinaPilares", "pilares");
      lista.forEach((pilar, indice) => (pilar["lugar"] = indice < 2 ? "grande" : "compacto"));

      expect(incumplimientos(datos)).toEqual([
        { ruta: `secciones.${indiceDe(datos, "sabrinaPilares")}.pilares`, mensaje: "Solo un pilar puede ocupar el lugar grande." },
      ]);
    });

    it("dos pilares en la banda", () => {
      const datos = documentoDeSabrina();
      const lista = listaDe(datos, "sabrinaPilares", "pilares");
      lista.forEach((pilar, indice) => (pilar["lugar"] = indice < 2 ? "banda" : "compacto"));

      expect(incumplimientos(datos)).toEqual([
        { ruta: `secciones.${indiceDe(datos, "sabrinaPilares")}.pilares`, mensaje: "Solo un pilar puede ocupar la banda." },
      ]);
    });

    it("el lugar grande y la banda repetidos dan los dos mensajes", () => {
      const datos = documentoDeSabrina();
      const lista = listaDe(datos, "sabrinaPilares", "pilares");
      lista.forEach((pilar, indice) => (pilar["lugar"] = indice < 2 ? "grande" : indice < 4 ? "banda" : "compacto"));

      expect(incumplimientos(datos).map((incumplimiento) => incumplimiento.mensaje)).toEqual([
        "Solo un pilar puede ocupar el lugar grande.",
        "Solo un pilar puede ocupar la banda.",
      ]);
    });

    it("una sección oculta no se juzga: no se publica", () => {
      const datos = documentoDeSabrina();
      const lista = listaDe(datos, "testimonios", "testimonios");
      lista.forEach((testimonio) => (testimonio["destacado"] = true));
      ocultar(datos, "testimonios");

      expect(incumplimientos(datos)).toEqual([]);
    });
  });

  describe("regla 10: listas con al menos un elemento", () => {
    const MENSAJE = "Esta lista necesita al menos un elemento.";

    it.each(Object.entries(LISTAS_CON_MINIMO))("%s sin %s", (tipo, campo) => {
      const datos = documentoDeSabrina();
      const lugar = indiceDe(datos, tipo);
      datos.secciones[lugar] = { ...datos.secciones[lugar], [campo as string]: [] };

      expect(incumplimientos(datos)).toEqual([{ ruta: `secciones.${lugar}.${campo}`, mensaje: MENSAJE }]);
    });

    it("una lista que ni viaja cuenta como vacía", () => {
      const datos = documentoDeSabrina();
      const lugar = indiceDe(datos, "faq");
      const { items: _items, ...sinLista } = datos.secciones[lugar] as Record<string, unknown>;
      datos.secciones[lugar] = sinLista;

      expect(incumplimientos(datos)).toEqual([{ ruta: `secciones.${lugar}.items`, mensaje: MENSAJE }]);
    });

    it("una lista vacía de una sección oculta no se juzga (la copia deja oculta una de reels sin reels)", () => {
      const datos = documentoDeSabrina();
      const lugar = ocultar(datos, "sabrinaReels");
      datos.secciones[lugar] = { ...datos.secciones[lugar], reels: [] };

      expect(incumplimientos(datos)).toEqual([]);
    });

    it("los enlaces del pie pueden quedar vacíos: el pie se dibuja sin ellos", () => {
      const datos = documentoDeSabrina();
      datos["pie"] = { ...(datos["pie"] as object), enlaces: [] };

      expect(incumplimientos(datos)).toEqual([]);
    });

    it("toda lista de la configuración tiene decidido si pide un elemento", () => {
      const conMinimo = new Set(Object.entries(LISTAS_CON_MINIMO).map(([tipo, campo]) => `${tipo}.${campo}`));
      const sinMinimo = new Set(LISTAS_SIN_MINIMO);

      const listas = [
        ...BLOQUES.flatMap((bloque) => listasDe(bloque.fields, bloque.slug)),
        ...listasDe(Sitios.fields, "ajustes"),
      ];

      expect(listas.length).toBeGreaterThan(0);
      for (const lista of listas) {
        expect(
          conMinimo.has(lista) || sinMinimo.has(lista),
          `La lista ${lista} no está en LISTAS_CON_MINIMO ni en LISTAS_SIN_MINIMO`,
        ).toBe(true);
      }
      // Y ninguna decisión quedó apuntando a una lista que ya no existe.
      for (const decidida of [...conMinimo, ...sinMinimo]) expect(listas).toContain(decidida);
    });
  });

  describe("la acción que lleva a una sección", () => {
    it("el botón de la portada hacia una sección oculta", () => {
      const datos = documentoDeSabrina();
      ocultar(datos, "sabrinaPilares");

      expect(incumplimientos(datos)).toEqual([
        { ruta: "secciones.0.botonSecundario.accion", mensaje: "El botón lleva a «Lo que hago», que no está visible en el sitio." },
      ]);
    });

    it("hacia una sección quitada", () => {
      const datos = documentoDeSabrina();
      datos.secciones.splice(indiceDe(datos, "sabrinaPilares"), 1);

      expect(incumplimientos(datos)).toEqual([
        { ruta: "secciones.0.botonSecundario.accion", mensaje: "El botón lleva a «Lo que hago», que no está visible en el sitio." },
      ]);
    });

    it("también en la cabecera y en la bandera, que no son secciones", () => {
      const datos = documentoDeSabrina();
      ocultar(datos, "contacto");
      datos["cabecera"] = { boton: { texto: "Escribime", accion: { tipo: "seccion", destino: "contacto" } } };
      datos["bandera"] = { texto: "Última semana", accion: { tipo: "seccion", destino: "contacto" } };

      expect(incumplimientos(datos)).toEqual([
        { ruta: "bandera.accion", mensaje: "El botón lleva a «Contacto», que no está visible en el sitio." },
        { ruta: "cabecera.boton.accion", mensaje: "El botón lleva a «Contacto», que no está visible en el sitio." },
      ]);
    });

    it("hacia una sección visible pasa, sin importar dónde esté", () => {
      const datos = documentoDeSabrina();
      datos["bandera"] = { texto: "Última semana", accion: { tipo: "seccion", destino: "contacto" } };

      expect(incumplimientos(datos)).toEqual([]);
    });

    it("la acción de una sección oculta no se juzga: no se publica", () => {
      const datos = documentoDeSabrina();
      ocultar(datos, "sabrinaPilares");
      ocultar(datos, "sabrinaHero");

      expect(incumplimientos(datos)).toEqual([{ ruta: "secciones", mensaje: "«Portada» no se puede quitar ni ocultar." }]);
    });

    it("un destino que quedó guardado en una acción de otro tipo no se juzga", () => {
      const datos = documentoDeSabrina();
      ocultar(datos, "contacto");
      datos["bandera"] = { texto: "Última semana", accion: { tipo: "enlace", url: "https://example.com", destino: "contacto" } };

      expect(incumplimientos(datos)).toEqual([]);
    });

    it("una acción sin destino la rechaza Payload (obligatorio), no esta regla", () => {
      const datos = documentoDeSabrina();
      datos["bandera"] = { texto: "Última semana", accion: { tipo: "seccion" } };

      expect(incumplimientos(datos)).toEqual([]);
    });
  });

  describe("el botón del pack todavía no está disponible", () => {
    const MENSAJE = "El botón del pack todavía no está disponible.";

    function conBoton(boton: unknown): DocumentoDeSabrina {
      const datos = documentoDeSabrina();
      const lugar = indiceDe(datos, "sabrinaPack");
      datos.secciones[lugar] = { ...datos.secciones[lugar], boton };
      return datos;
    }

    it("un pack con el texto del botón", () => {
      const datos = conBoton({ texto: "Quiero el pack" });

      expect(incumplimientos(datos)).toEqual([{ ruta: `secciones.${indiceDe(datos, "sabrinaPack")}.boton`, mensaje: MENSAJE }]);
    });

    it("un pack con la acción del botón y sin texto", () => {
      const datos = conBoton({ accion: { tipo: "whatsapp" } });

      expect(incumplimientos(datos).map((incumplimiento) => incumplimiento.mensaje)).toEqual([MENSAJE]);
    });

    it.each([
      ["sin botón", undefined],
      ["con el botón en null", null],
      ["con el grupo vacío", {}],
      ["con los campos vacíos como los devuelve Payload", { texto: "", accion: { tipo: null, mensaje: null, url: null, destino: null } }],
    ])("un pack %s pasa", (_nombre, boton) => {
      expect(incumplimientos(conBoton(boton))).toEqual([]);
    });

    it("un pack oculto con botón no se juzga: no se publica", () => {
      const datos = conBoton({ texto: "Quiero el pack" });
      ocultar(datos, "sabrinaPack");

      expect(incumplimientos(datos)).toEqual([]);
    });
  });

  it("junta los incumplimientos de todas las reglas", () => {
    const datos = documentoDeSabrina();
    ocultar(datos, "sabrinaPilares");
    (datos.secciones[indiceDe(datos, "faq")] as Record<string, unknown>)["items"] = [];
    datos.secciones.push({ ...datos.secciones[indiceDe(datos, "marcas")] });

    expect(incumplimientos(datos).map((incumplimiento) => incumplimiento.ruta).sort()).toEqual(
      [`secciones.${indiceDe(datos, "faq")}.items`, "secciones.0.botonSecundario.accion", "secciones.12"].sort(),
    );
  });
});

/**
 * Los nombres `tipo.lista` de las listas (campos `array`) que cuelgan de cada sección, y `ajustes.<grupo>.lista` de
 * las del documento. Las de adentro de otra lista no cuentan: la regla mira el primer nivel.
 */
function listasDe(campos: Field[], prefijo: string): string[] {
  return campos.flatMap((campo): string[] => {
    if (campo.type === "array") return [`${prefijo}.${campo.name}`];
    if (campo.type === "group") return listasDe(campo.fields, "name" in campo && campo.name ? `${prefijo}.${campo.name}` : prefijo);
    if (campo.type === "row" || campo.type === "collapsible") return listasDe(campo.fields, prefijo);
    return [];
  });
}

/**
 * Regla transitoria: mientras `/api/sitios/sabrina` sirve el contrato de hoy, el sitio de Sabrina solo se publica
 * con todas las secciones del molde, visibles y en su orden. **Se quita en la tarea 13**, cuando el sitio pasa al
 * contrato nuevo (busquen `incumplimientosDelSitioViejo`).
 */
describe("incumplimientosDelSitioViejo (regla transitoria, se quita en la tarea 13)", () => {
  const molde = MOLDES.sabrina;
  const MOTIVO = "ocultar, quitar o reordenar secciones llega con el sitio nuevo.";

  function incumplimientos(datos: Record<string, unknown>) {
    return incumplimientosDelSitioViejo(datos, molde);
  }

  it("el contenido de referencia de Sabrina, con todo visible y en orden, no tiene incumplimientos", () => {
    expect(incumplimientos(documentoDeSabrina())).toEqual([]);
  });

  it("una sección oculta se nombra en su casilla de visible", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "sobreMi");
    datos.secciones[lugar] = { ...datos.secciones[lugar], visible: false };

    expect(incumplimientos(datos)).toEqual([{ ruta: `secciones.${lugar}.visible`, mensaje: `«Sobre mí» no se puede ocultar todavía: ${MOTIVO}` }]);
  });

  it("una sección quitada se nombra en la lista", () => {
    const datos = documentoDeSabrina();
    datos.secciones.splice(indiceDe(datos, "marcas"), 1);

    expect(incumplimientos(datos)).toEqual([{ ruta: "secciones", mensaje: `«Marcas» no se puede quitar todavía: ${MOTIVO}` }]);
  });

  it("una sección fuera de su lugar se nombra en su fila", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "sobreMi");
    [datos.secciones[lugar], datos.secciones[lugar + 1]] = [datos.secciones[lugar + 1]!, datos.secciones[lugar]!];

    expect(incumplimientos(datos)).toEqual([{ ruta: `secciones.${lugar + 1}`, mensaje: `«Sobre mí» no puede cambiar de lugar todavía: ${MOTIVO}` }]);
  });

  it("los reels ocultos y sin reels pasan: es lo que produce la copia y la página de hoy los dibuja como nada", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "sabrinaReels");
    datos.secciones[lugar] = { ...datos.secciones[lugar], visible: false, reels: [] };

    expect(incumplimientos(datos)).toEqual([]);
  });

  it("los reels ocultos pero con reels no pasan: ocultarlos los sacaría de la página", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "sabrinaReels");
    datos.secciones[lugar] = { ...datos.secciones[lugar], visible: false };

    expect(incumplimientos(datos)).toEqual([{ ruta: `secciones.${lugar}.visible`, mensaje: `«Reels» no se puede ocultar todavía: ${MOTIVO}` }]);
  });

  it("los reels quitados no pasan, aunque no tuvieran reels", () => {
    const datos = documentoDeSabrina();
    datos.secciones.splice(indiceDe(datos, "sabrinaReels"), 1);

    expect(incumplimientos(datos)).toEqual([{ ruta: "secciones", mensaje: `«Reels» no se puede quitar todavía: ${MOTIVO}` }]);
  });

  it("dice todo lo que no pasa, no solo lo primero", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "faq");
    datos.secciones[lugar] = { ...datos.secciones[lugar], visible: false };
    datos.secciones.splice(indiceDe(datos, "marcas"), 1);

    expect(incumplimientos(datos).map(({ mensaje }) => mensaje)).toHaveLength(2);
  });
});
