import type { Field } from "payload";
import { describe, expect, it } from "vitest";
import { armarMolde, MOLDES, VARIANTES, type TipoDeSeccion } from "@axs/cms-client";
import { Sitios } from "@/collections/Sitios";
import { rutasDeArchivo } from "@/secciones/archivosEnUso";
import { BLOQUES } from "@/secciones/bloques";
import { calcularEfecto, pideBajarElSitio } from "@/secciones/publicacion";
import {
  incumplimientosDePublicacion,
  MENSAJE_DE_LA_PASARELA_SIN_VITRINA,
  LISTAS_CON_MINIMO,
  LISTAS_SIN_MINIMO,
  MENSAJE_FALTA_EL_DISENO,
} from "@/secciones/reglas/publicacion";
import { CAMPOS_DEL_SITIO } from "@/secciones/reglas/referencias";
import { documentoDeSabrina, indiceDe, type DocumentoDeSabrina } from "../../soporte/documentoDeSabrina";
import { sinLaRegla, type IncumplimientoVisible } from "../../soporte/sinLaRegla";

/**
 * Las reglas que valen solo cuando el resultado queda publicado (2, 3, 4, 5, 6 y 10 de la sección 6 del
 * diseño y la validez de las acciones `seccion`) y el cálculo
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

  function incumplimientos(datos: Record<string, unknown>, delMolde = molde): IncumplimientoVisible[] {
    return sinLaRegla(incumplimientosDePublicacion(datos, delMolde, { lugares: null, plantilla: null, generacion: null }));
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

    function soloRegla5(datos: Record<string, unknown>): IncumplimientoVisible[] {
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

    /** El mensaje de una lista que pide `minimo` elementos: con uno, el de siempre. */
    const mensajeDeMinimo = (minimo: number) => (minimo === 1 ? MENSAJE : `Esta lista necesita al menos ${minimo} elementos.`);

    it.each(Object.entries(LISTAS_CON_MINIMO).map(([tipo, { campo, minimo }]) => [tipo, campo, minimo] as const))("%s sin %s", (tipo, campo, minimo) => {
      const datos = documentoDeSabrina();
      // Las secciones que Sabrina no tiene (las del molde de marca personal) se suman al final, visibles.
      // Con su foto: el local en su primera variante la pide, y acá solo se mira la lista.
      if (!datos.secciones.some((seccion) => seccion["blockType"] === tipo)) {
        datos.secciones.push({ blockType: tipo, variante: VARIANTES[tipo as TipoDeSeccion][0], visible: true, imagen: 1 });
      }
      const lugar = indiceDe(datos, tipo);
      datos.secciones[lugar] = { ...datos.secciones[lugar], [campo as string]: [] };

      expect(incumplimientos(datos)).toEqual([{ ruta: `secciones.${lugar}.${campo}`, mensaje: mensajeDeMinimo(minimo) }]);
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
      const conMinimo = new Set(Object.entries(LISTAS_CON_MINIMO).map(([tipo, { campo }]) => `${tipo}.${campo}`));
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

  describe("el botón del pack (DP7, quitada en la tarea 18)", () => {
    function conBoton(boton: unknown): DocumentoDeSabrina {
      const datos = documentoDeSabrina();
      const lugar = indiceDe(datos, "sabrinaPack");
      datos.secciones[lugar] = { ...datos.secciones[lugar], boton };
      return datos;
    }

    it.each([
      ["con botón, con su texto y su acción", { texto: "Quiero el pack", accion: { tipo: "whatsapp", mensaje: null } }],
      ["con botón, con solo el texto", { texto: "Quiero el pack" }],
      ["con botón, con solo la acción", { accion: { tipo: "whatsapp" } }],
      ["sin botón", undefined],
    ])("un pack %s se publica", (_nombre, boton) => {
      expect(incumplimientos(conBoton(boton))).toEqual([]);
    });
  });

  describe("las reglas de las secciones de marca personal", () => {
    const delMolde = MOLDES.marcaPersonal;
    const LUGAR = 4;

    /**
     * La portada (obligatoria y primera desde la tarea 12) con su foto y tres secciones más, que no incumplen nada, y la que
     * pide el test en el lugar 4.
     */
    function sitioCon(tipo: TipoDeSeccion, extra: Record<string, unknown> = {}, visible = true): Record<string, unknown> {
      return {
        molde: "marcaPersonal",
        secciones: [
          seccion("portada", "retratoAlCostado", { imagen: 1 }),
          seccion("proposito", "frase"),
          seccion("marcas", "franja", { marcas: [{ texto: "Una marca" }] }),
          seccion("faq", "acordeon", { items: [{}] }),
          seccion(tipo, VARIANTES[tipo][0]!, extra, visible),
        ],
      };
    }

    /** Una lista de `cantidad` elementos con su foto: lo único que cambia es cuántos son. */
    const elementos = (cantidad: number, extra: Record<string, unknown> = {}) =>
      Array.from({ length: cantidad }, () => ({ imagen: 1, portada: 1, ...extra }));

    it("la portada y las tres secciones del mínimo no incumplen nada", () => {
      const datos = sitioCon("galeria", { fotos: elementos(3) });

      expect(incumplimientos(datos, delMolde)).toEqual([]);
    });

    describe("regla 10: el mínimo de cada lista", () => {
      const PUBLICOS = Object.entries(LISTAS_CON_MINIMO).filter(([tipo]) => ["galeria", "enlaces", "cifras", "propuestas", "contenidos"].includes(tipo));

      it("las cinco listas nuevas piden lo que dice el diseño y las de antes, un elemento", () => {
        // Las nueve del proyecto 3, las dos de perfumes (los destacados y los horarios del local) y los combos de decants piden uno;
        // las dos de lujo, dos (las diapositivas de la pasarela y los momentos del producto estrella; H7 del molde de perfumerías).
        const deLujo = ["pasarelaDeProductos", "productoEstrella"];
        const otras = Object.entries(LISTAS_CON_MINIMO).filter(([tipo]) => !PUBLICOS.some(([nuevo]) => nuevo === tipo) && !deLujo.includes(tipo));
        expect(otras.map(([, { minimo }]) => minimo)).toEqual(Array(12).fill(1));
        expect(Object.fromEntries(deLujo.map((tipo) => [tipo, LISTAS_CON_MINIMO[tipo as TipoDeSeccion]]))).toEqual({
          pasarelaDeProductos: { campo: "diapositivas", minimo: 2 },
          productoEstrella: { campo: "momentos", minimo: 2 },
        });
        expect(Object.fromEntries(PUBLICOS.map(([tipo, { minimo }]) => [tipo, minimo]))).toEqual({
          galeria: 3,
          enlaces: 1,
          cifras: 2,
          propuestas: 1,
          contenidos: 2,
        });
      });

      it.each(PUBLICOS.map(([tipo, { campo, minimo }]) => [tipo, campo, minimo] as const))(
        "%s: con menos de su mínimo no se publica y con el mínimo sí (%s, %i)",
        (tipo, campo, minimo) => {
          const mensaje = minimo === 1 ? "Esta lista necesita al menos un elemento." : `Esta lista necesita al menos ${minimo} elementos.`;

          const con = (cantidad: number) => incumplimientos(sitioCon(tipo as TipoDeSeccion, { [campo]: elementos(cantidad) }), delMolde);

          expect(con(minimo - 1)).toEqual([{ ruta: `secciones.${LUGAR}.${campo}`, mensaje }]);
          expect(con(minimo)).toEqual([]);
        },
      );

      it("una galería con 2 fotos no se publica, con 3 sí", () => {
        const mensaje = "Esta lista necesita al menos 3 elementos.";

        expect(incumplimientos(sitioCon("galeria", { fotos: elementos(2) }), delMolde)).toEqual([{ ruta: "secciones.4.fotos", mensaje }]);
        expect(incumplimientos(sitioCon("galeria", { fotos: elementos(3) }), delMolde)).toEqual([]);
      });

      it("cifras con 1 no, con 2 sí", () => {
        const mensaje = "Esta lista necesita al menos 2 elementos.";

        expect(incumplimientos(sitioCon("cifras", { cifras: elementos(1) }), delMolde)).toEqual([{ ruta: "secciones.4.cifras", mensaje }]);
        expect(incumplimientos(sitioCon("cifras", { cifras: elementos(2) }), delMolde)).toEqual([]);
      });

      it("una lista que ni viaja pide su mínimo, no uno", () => {
        expect(incumplimientos(sitioCon("galeria"), delMolde)).toEqual([
          { ruta: "secciones.4.fotos", mensaje: "Esta lista necesita al menos 3 elementos." },
        ]);
      });

      it("una galería oculta con pocas fotos no se juzga", () => {
        expect(incumplimientos(sitioCon("galeria", { fotos: elementos(1) }, false), delMolde)).toEqual([]);
      });
    });

    describe("regla 6: un destacado por lista", () => {
      it("dos propuestas destacadas no se publican, una sí", () => {
        const dos = [{ destacada: true }, { destacada: true }, { destacada: false }];
        const una = [{ destacada: true }, { destacada: false }];

        expect(incumplimientos(sitioCon("propuestas", { propuestas: dos }), delMolde)).toEqual([
          { ruta: "secciones.4.propuestas", mensaje: "Solo una propuesta puede ir destacada." },
        ]);
        expect(incumplimientos(sitioCon("propuestas", { propuestas: una }), delMolde)).toEqual([]);
        expect(incumplimientos(sitioCon("propuestas", { propuestas: [{}, {}] }), delMolde)).toEqual([]);
      });

      it("dos enlaces destacados no se publican, uno sí", () => {
        const dos = [{ destacado: true }, { destacado: true }];
        const uno = [{ destacado: true }, { destacado: false }];

        expect(incumplimientos(sitioCon("enlaces", { enlaces: dos }), delMolde)).toEqual([
          { ruta: "secciones.4.enlaces", mensaje: "Solo un enlace puede ir destacado." },
        ]);
        expect(incumplimientos(sitioCon("enlaces", { enlaces: uno }), delMolde)).toEqual([]);
      });

      it("las propuestas y los enlaces destacados de una sección oculta no se juzgan", () => {
        expect(incumplimientos(sitioCon("propuestas", { propuestas: [{ destacada: true }, { destacada: true }] }, false), delMolde)).toEqual([]);
        expect(incumplimientos(sitioCon("enlaces", { enlaces: [{ destacado: true }, { destacado: true }] }, false), delMolde)).toEqual([]);
      });
    });

    describe("la foto faltante", () => {
      const FALTA = (etiqueta: string) => `Falta la foto en «${etiqueta}».`;

      it("una galería con una foto sin archivo nombra la sección y la foto", () => {
        const fotos = [{ imagen: 1 }, {}, { imagen: 1 }, { imagen: 1 }];

        expect(incumplimientos(sitioCon("galeria", { fotos }), delMolde)).toEqual([{ ruta: "secciones.4.fotos.1.imagen", mensaje: FALTA("Galería") }]);
      });

      it("una foto nula o vacía también falta", () => {
        const fotos = [{ imagen: null }, { imagen: "" }, { imagen: 1 }];

        expect(incumplimientos(sitioCon("galeria", { fotos }), delMolde)).toEqual([
          { ruta: "secciones.4.fotos.0.imagen", mensaje: FALTA("Galería") },
          { ruta: "secciones.4.fotos.1.imagen", mensaje: FALTA("Galería") },
        ]);
      });

      it("la portada sin foto, que no está en una lista", () => {
        const conLaPortada = (portada: Record<string, unknown>) => {
          const datos = sitioCon("comoTrabajo", { pasos: [{}] });
          (datos["secciones"] as unknown[])[0] = portada;
          return datos;
        };

        expect(incumplimientos(conLaPortada(seccion("portada", "retratoAlCostado")), delMolde)).toEqual([{ ruta: "secciones.0.imagen", mensaje: FALTA("Portada") }]);
        expect(incumplimientos(conLaPortada(seccion("portada", "fotoCompleta", { imagen: 1 })), delMolde)).toEqual([]);
      });

      it("una galería oculta sin fotos no se juzga", () => {
        expect(incumplimientos(sitioCon("galeria", { fotos: [{}, {}, {}] }, false), delMolde)).toEqual([]);
      });

      it("cada foto de una sección de catálogo de Sabrina también se mira", () => {
        const datos = documentoDeSabrina();
        const lugar = indiceDe(datos, "sobreMi");
        datos.secciones[lugar] = { ...datos.secciones[lugar], imagen: null };

        expect(incumplimientos(datos)).toEqual([{ ruta: `secciones.${lugar}.imagen`, mensaje: FALTA("Presentación") }]);
      });

      it("las secciones exclusivas siguen con lo que pide Payload: la regla no las mira", () => {
        const datos = documentoDeSabrina();
        const lugar = indiceDe(datos, "sabrinaHero");
        const portada = datos.secciones[lugar] as { escenas: Array<Record<string, unknown>> };
        datos.secciones[lugar] = { ...portada, escenas: portada.escenas.map(({ imagen: _imagen, ...resto }) => resto) };

        expect(incumplimientos(datos)).toEqual([]);
      });
    });
  });

  describe("las reglas de las secciones de productos del molde de perfumes", () => {
    // El molde todavía no las lista (no tienen componente): uno de prueba que las ofrece, validado con `armarMolde`.
    const delMolde = armarMolde({
      ...MOLDES.perfumes,
      tipos: { ...MOLDES.perfumes.tipos, catalogo: VARIANTES.catalogo, destacados: VARIANTES.destacados, promociones: VARIANTES.promociones, local: VARIANTES.local },
    });
    const LUGAR = 3;
    const CON_PRODUCTOS = { lugares: null, plantilla: null, generacion: null, productosActivos: 5 };

    /** La portada con su foto, dos secciones más que no incumplen nada y la que pide el test en el lugar 3. */
    function sitioCon(tipo: TipoDeSeccion, variante: string, extra: Record<string, unknown> = {}, visible = true): Record<string, unknown> {
      return {
        molde: "perfumes",
        secciones: [
          seccion("portada", "retratoAlCostado", { imagen: 1 }),
          seccion("proposito", "frase"),
          seccion("faq", "acordeon", { items: [{}] }),
          seccion(tipo, variante, extra, visible),
        ],
      };
    }

    function incumplimientosCon(datos: Record<string, unknown>, contexto: Parameters<typeof incumplimientosDePublicacion>[2] = CON_PRODUCTOS) {
      return sinLaRegla(incumplimientosDePublicacion(datos, delMolde, contexto));
    }

    const SIN_PRODUCTOS = { ruta: `secciones.${LUGAR}`, mensaje: "El catálogo necesita al menos un producto activo." };

    it("un catálogo visible sin productos activos no se publica; con uno, sí", () => {
      expect(incumplimientosCon(sitioCon("catalogo", "grilla"), { ...CON_PRODUCTOS, productosActivos: 0 })).toEqual([SIN_PRODUCTOS]);
      expect(incumplimientosCon(sitioCon("catalogo", "lista"), { ...CON_PRODUCTOS, productosActivos: 1 })).toEqual([]);
    });

    it("sin saber cuántos productos hay, el catálogo no se publica: la regla falla cerrada", () => {
      expect(incumplimientosCon(sitioCon("catalogo", "grilla"), { lugares: null, plantilla: null, generacion: null })).toEqual([SIN_PRODUCTOS]);
    });

    describe("un catálogo que oculta lo que no tiene precio (tarea 5 del sitio de decants)", () => {
      const OCULTA = { presentacionesSinPrecio: "ocultar" };

      it("cuenta los productos que el público vería con esa opción: con diez activos y ninguno con precio, no se publica", () => {
        const sinPrecio = { ...CON_PRODUCTOS, productosActivos: 10, productosConPrecio: 0 };

        expect(incumplimientosCon(sitioCon("catalogo", "grilla", OCULTA), sinPrecio)).toEqual([SIN_PRODUCTOS]);
      });

      it("con uno que tiene precio, se publica", () => {
        expect(incumplimientosCon(sitioCon("catalogo", "grilla", OCULTA), { ...CON_PRODUCTOS, productosActivos: 10, productosConPrecio: 1 })).toEqual([]);
      });

      it("sin saber cuántos tienen precio, no se publica: falla cerrada", () => {
        expect(incumplimientosCon(sitioCon("catalogo", "grilla", OCULTA), { ...CON_PRODUCTOS, productosActivos: 10 })).toEqual([SIN_PRODUCTOS]);
      });

      it("con a consultar siguen contando todos los activos, tengan precio o no", () => {
        const aConsultar = { presentacionesSinPrecio: "aConsultar" };

        expect(incumplimientosCon(sitioCon("catalogo", "grilla", aConsultar), { ...CON_PRODUCTOS, productosActivos: 10, productosConPrecio: 0 })).toEqual([]);
        expect(incumplimientosCon(sitioCon("catalogo", "grilla"), { ...CON_PRODUCTOS, productosActivos: 10, productosConPrecio: 0 })).toEqual([]);
      });

      it("un catálogo oculto no se juzga, tampoco con ocultar", () => {
        expect(incumplimientosCon(sitioCon("catalogo", "grilla", OCULTA, false), { ...CON_PRODUCTOS, productosActivos: 10, productosConPrecio: 0 })).toEqual([]);
      });
    });

    it("un catálogo oculto sin productos no se juzga", () => {
      expect(incumplimientosCon(sitioCon("catalogo", "grilla", {}, false), { ...CON_PRODUCTOS, productosActivos: 0 })).toEqual([]);
    });

    it("unos destacados visibles sin productos no se publican: la relación cuenta como lista", () => {
      const sinProductos = { ruta: `secciones.${LUGAR}.productos`, mensaje: "Esta lista necesita al menos un elemento." };

      expect(incumplimientosCon(sitioCon("destacados", "protagonista", { productos: [] }))).toEqual([sinProductos]);
      expect(incumplimientosCon(sitioCon("destacados", "tira"))).toEqual([sinProductos]);
      expect(incumplimientosCon(sitioCon("destacados", "tira", { productos: [7] }))).toEqual([]);
      expect(incumplimientosCon(sitioCon("destacados", "tira", { productos: [] }, false))).toEqual([]);
    });

    it("unas promociones visibles se publican aunque ningún producto tenga una promoción", () => {
      expect(incumplimientosCon(sitioCon("promociones", "precios"), { ...CON_PRODUCTOS, productosActivos: 0 })).toEqual([]);
    });

    describe("la foto del local", () => {
      const FALTA = { ruta: `secciones.${LUGAR}.imagen`, mensaje: "Falta la foto en «Local»." };
      const local = (variante: string, extra: Record<string, unknown> = {}, visible = true) =>
        sitioCon("local", variante, { horarios: [{}], ...extra }, visible);

      it("un local en fotoYDatos sin foto no se publica", () => {
        expect(incumplimientosCon(local("fotoYDatos"))).toEqual([FALTA]);
        expect(incumplimientosCon(local("fotoYDatos", { imagen: null }))).toEqual([FALTA]);
      });

      it("oculto, sí", () => {
        expect(incumplimientosCon(local("fotoYDatos", {}, false))).toEqual([]);
      });

      it("en datos, sí", () => {
        expect(incumplimientosCon(local("datos"))).toEqual([]);
      });

      it("en fotoYDatos con su foto, sí", () => {
        expect(incumplimientosCon(local("fotoYDatos", { imagen: 1 }))).toEqual([]);
      });

      it("sin horarios no se publica", () => {
        expect(incumplimientosCon(sitioCon("local", "datos", { horarios: [] }))).toEqual([
          { ruta: `secciones.${LUGAR}.horarios`, mensaje: "Esta lista necesita al menos un elemento." },
        ]);
      });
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
 * La regla de las fotos ilustrativas (sección 16 del diseño del sitio de decants): ningún sitio se publica con una foto marcada
 * como ilustrativa en una sección o en los ajustes. Quién sabe cuáles están marcadas es el contexto (`fotosIlustrativas`).
 */
describe("la regla de las fotos ilustrativas", () => {
  const MARCADA = 99;
  const MENSAJE = (lugar: string) => `«${lugar}» usa una foto ilustrativa. Las ilustrativas van solo como foto de un producto.`;

  function conMarcadas(...ids: number[]) {
    return { lugares: null, plantilla: null, generacion: null, fotosIlustrativas: new Set(ids) };
  }

  function incumplimientos(datos: Record<string, unknown>, contexto: Parameters<typeof incumplimientosDePublicacion>[2]) {
    return sinLaRegla(incumplimientosDePublicacion(datos, MOLDES.sabrina, contexto));
  }

  it("una foto marcada en una sección visible no se publica, con el lugar de la sección", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "sobreMi");
    datos.secciones[lugar] = { ...datos.secciones[lugar], imagen: MARCADA };

    expect(incumplimientos(datos, conMarcadas(MARCADA))).toEqual([{ ruta: `secciones.${lugar}.imagen`, mensaje: MENSAJE("Presentación") }]);
  });

  it("una sección oculta que la usa tampoco se publica: lo oculto sigue en el documento", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "sobreMi");
    datos.secciones[lugar] = { ...datos.secciones[lugar], imagen: MARCADA, visible: false };

    expect(incumplimientos(datos, conMarcadas(MARCADA))).toEqual([{ ruta: `secciones.${lugar}.imagen`, mensaje: MENSAJE("Presentación") }]);
  });

  it("la imagen al compartir marcada tampoco, con el nombre del grupo de los ajustes", () => {
    const datos = documentoDeSabrina();
    datos["seo"] = { ...(datos["seo"] as Record<string, unknown>), imagen: MARCADA };

    expect(incumplimientos(datos, conMarcadas(MARCADA))).toEqual([{ ruta: "seo.imagen", mensaje: MENSAJE("Buscadores") }]);
  });

  it("una foto de una lista de la sección se nombra con su ruta, una por foto", () => {
    const datos = documentoDeSabrina();
    const lugar = datos.secciones.length;
    datos.secciones.push({ blockType: "galeria", variante: "mosaico", visible: true, fotos: [{ imagen: 1 }, { imagen: MARCADA }, { imagen: MARCADA }] });

    expect(incumplimientos(datos, conMarcadas(MARCADA)).map(({ ruta }) => ruta)).toEqual([
      `secciones.${lugar}.fotos.1.imagen`,
      `secciones.${lugar}.fotos.2.imagen`,
    ]);
  });

  it("una foto que no está marcada se publica como hoy", () => {
    const datos = documentoDeSabrina();

    expect(incumplimientos(datos, conMarcadas(MARCADA))).toEqual([]);
    expect(incumplimientos(datos, conMarcadas())).toEqual([]);
  });

  it("sin el dato del contexto no juzga: la barrera que no falla es la del endpoint", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "sobreMi");
    datos.secciones[lugar] = { ...datos.secciones[lugar], imagen: MARCADA };

    expect(incumplimientos(datos, { lugares: null, plantilla: null, generacion: null })).toEqual([]);
  });

  /** Solo los de esta regla: un documento de Sabrina en otro molde incumple también las obligatorias de ese molde. */
  function deLasFotosIlustrativas(datos: Record<string, unknown>, clave: "decants" | "perfumes") {
    return sinLaRegla(incumplimientosDePublicacion(datos, MOLDES[clave], conMarcadas(MARCADA))).filter(({ mensaje }) => mensaje.includes("usa una foto ilustrativa"));
  }

  it("en el molde de decants (D8 del rediseño) una foto marcada se publica en cualquier sección y en los ajustes", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "sobreMi");
    datos.secciones[lugar] = { ...datos.secciones[lugar], imagen: MARCADA };
    datos["seo"] = { ...(datos["seo"] as Record<string, unknown>), imagen: MARCADA };

    expect(MOLDES.decants.fotosIlustrativasEnTodoElSitio).toBe(true);
    expect(deLasFotosIlustrativas(datos, "decants")).toEqual([]);
  });

  it("en el molde de perfumes (Acosta) la misma foto marcada se sigue rechazando, con el mensaje de hoy", () => {
    const datos = documentoDeSabrina();
    const lugar = indiceDe(datos, "sobreMi");
    datos.secciones[lugar] = { ...datos.secciones[lugar], imagen: MARCADA };

    expect(MOLDES.perfumes.fotosIlustrativasEnTodoElSitio).toBeUndefined();
    expect(deLasFotosIlustrativas(datos, "perfumes")).toEqual([{ ruta: `secciones.${lugar}.imagen`, mensaje: MENSAJE("Presentación") }]);
  });

  it("lee los mismos campos de foto que la guardia de borrado: los de los ajustes y los de todas las secciones", () => {
    const deLaRegla = rutasDeArchivo(CAMPOS_DEL_SITIO, BLOQUES, "medios").sort();
    const deLaColeccion = rutasDeArchivo(Sitios.fields, BLOQUES, "medios").sort();

    expect(deLaRegla.length).toBeGreaterThan(0);
    expect(deLaRegla).toEqual(deLaColeccion);
  });
});

/**
 * Los nombres `tipo.lista` de las listas (campos `array`) que cuelgan de cada sección, y `ajustes.<grupo>.lista` de
 * las del documento. Las de adentro de otra lista no cuentan: la regla mira el primer nivel.
 */
function listasDe(campos: Field[], prefijo: string): string[] {
  return campos.flatMap((campo): string[] => {
    // Una relación con varios (los destacados) también es una lista: lo elegido puede quedar vacío (D44 del molde de perfumerías).
    if (campo.type === "array" || (campo.type === "relationship" && campo.hasMany === true)) return [`${prefijo}.${campo.name}`];
    if (campo.type === "group") return listasDe(campo.fields, "name" in campo && campo.name ? `${prefijo}.${campo.name}` : prefijo);
    if (campo.type === "row" || campo.type === "collapsible") return listasDe(campo.fields, prefijo);
    // Las pestañas del editor (DP28): una sin nombre no suma un nivel.
    if (campo.type === "tabs") {
      return campo.tabs.flatMap((pestana) => listasDe(pestana.fields, "name" in pestana && pestana.name ? `${prefijo}.${pestana.name}` : prefijo));
    }
    return [];
  });
}

describe("la regla del diseño pagado (sección 8.2 del diseño de cobros, D20, G6)", () => {
  const BASE = { lugares: null, plantilla: null, generacion: null };

  function incumplimientos(contexto: Parameters<typeof incumplimientosDePublicacion>[2]) {
    return sinLaRegla(incumplimientosDePublicacion(documentoDeSabrina(), MOLDES.sabrina, contexto));
  }

  it("la primera publicación de un plan a medida sin el diseño pagado no se publica; sin el dato del diseño, tampoco", () => {
    const esperado = [{ ruta: "_status", mensaje: MENSAJE_FALTA_EL_DISENO }];

    expect(incumplimientos({ ...BASE, primeraPublicacionAMedida: true, disenoPagado: false })).toEqual(esperado);
    expect(incumplimientos({ ...BASE, primeraPublicacionAMedida: true })).toEqual(esperado);
  });

  it("con el diseño pagado, o si no es la primera de un plan a medida (o sin ese dato), no pide nada", () => {
    expect(incumplimientos({ ...BASE, primeraPublicacionAMedida: true, disenoPagado: true })).toEqual([]);
    expect(incumplimientos({ ...BASE, primeraPublicacionAMedida: false, disenoPagado: false })).toEqual([]);
    expect(incumplimientos(BASE)).toEqual([]);
  });
});

describe("la regla de la pasarela de giros (DP15 del rediseño de los sitios)", () => {
  const delMolde = MOLDES.decants;
  const CONTEXTO = { lugares: null, plantilla: null, generacion: null, productosActivos: 5 };

  function seccion(tipo: string, variante: string, visible = true): Record<string, unknown> {
    return { blockType: tipo, variante, visible };
  }

  /** Los incumplimientos de esta regla solo, para un sitio con estas secciones: las demás reglas no son lo que se prueba. */
  function delaRegla(secciones: Array<Record<string, unknown>>) {
    return sinLaRegla(incumplimientosDePublicacion({ molde: "decants", secciones }, delMolde, CONTEXTO)).filter((incumplimiento) => incumplimiento.mensaje === MENSAJE_DE_LA_PASARELA_SIN_VITRINA);
  }

  it("el mensaje es el de DP15", () => {
    expect(MENSAJE_DE_LA_PASARELA_SIN_VITRINA).toBe(
      "La pasarela de giros abre las fichas del catálogo: mostrá el catálogo en la variante «Vitrina» para publicar.",
    );
  });

  it("una pasarela de giros visible sin catálogo en vitrina visible no se publica, y el mensaje va en la pasarela", () => {
    expect(delaRegla([seccion("pasarelaDeProductos", "giros")])).toEqual([{ ruta: "secciones.0", mensaje: MENSAJE_DE_LA_PASARELA_SIN_VITRINA }]);
    expect(delaRegla([seccion("portada", "retratoAlCostado"), seccion("catalogo", "grilla"), seccion("pasarelaDeProductos", "giros")])).toEqual([
      { ruta: "secciones.2", mensaje: MENSAJE_DE_LA_PASARELA_SIN_VITRINA },
    ]);
  });

  it("con el catálogo en vitrina oculto tampoco se publica", () => {
    expect(delaRegla([seccion("catalogo", "vitrina", false), seccion("pasarelaDeProductos", "giros")])).toEqual([
      { ruta: "secciones.1", mensaje: MENSAJE_DE_LA_PASARELA_SIN_VITRINA },
    ]);
  });

  it("con el catálogo en vitrina visible, sí, esté antes o después de la pasarela", () => {
    expect(delaRegla([seccion("catalogo", "vitrina"), seccion("pasarelaDeProductos", "giros")])).toEqual([]);
    expect(delaRegla([seccion("pasarelaDeProductos", "giros"), seccion("catalogo", "vitrina")])).toEqual([]);
  });

  it("con la pasarela oculta, sí: lo oculto no se publica", () => {
    expect(delaRegla([seccion("pasarelaDeProductos", "giros", false)])).toEqual([]);
  });

  it("una pasarela escenario no lo pide", () => {
    expect(delaRegla([seccion("pasarelaDeProductos", "escenario")])).toEqual([]);
  });
});
