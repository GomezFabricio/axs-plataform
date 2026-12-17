import { describe, expect, it } from "vitest";
import { SitioSabrinaSchema, type ContenidoDeSitio } from "@axs/cms-client";
import { contenidoDeSabrina, sitioSabrina } from "@axs/cms-client/fixtures";
import { PALETAS } from "@axs/secciones/paletas";
import { armarContratoViejo, DESCARTADOS_DEL_CONTRATO_VIEJO } from "@/secciones/contrato/adaptadorViejo";

/**
 * El adaptador que arma el contrato de hoy (`SitioSabrina`) desde el contenido nuevo, sin base. Cada mapeo
 * tiene su test: si uno se rompe a mano, falla el que lo nombra. La comparación con la ruta vieja armada desde
 * el global, con datos reales, vive en `mudanza-de-contenido.test.ts`.
 */

/** El contenido de referencia con un cambio, sin tocar el original. */
function contenido(cambio: (copia: ContenidoDeSitio) => void = () => undefined): ContenidoDeSitio {
  const copia = structuredClone(contenidoDeSabrina);
  cambio(copia);
  return copia;
}

function seccionDe(copia: ContenidoDeSitio, tipo: string): Record<string, unknown> {
  const seccion = copia.secciones.find((s) => s.tipo === tipo);
  if (!seccion) throw new Error(`El contenido de prueba no tiene la sección ${tipo}`);
  return seccion as unknown as Record<string, unknown>;
}

function sinLaSeccion(copia: ContenidoDeSitio, tipo: string): void {
  copia.secciones = copia.secciones.filter((s) => s.tipo !== tipo);
}

describe("el adaptador del contrato viejo", () => {
  it("el contenido de referencia da el contrato de referencia, salvo lo descartado", () => {
    const { instagram: _i, tiktok: _t, ...configSinDescartados } = sitioSabrina.config;

    const viejo = armarContratoViejo(contenido());

    expect(viejo).toEqual(SitioSabrinaSchema.parse({ ...sitioSabrina, config: configSinDescartados }));
  });

  it("lo que arma cumple el contrato viejo", () => {
    expect(() => SitioSabrinaSchema.parse(armarContratoViejo(contenido()))).not.toThrow();
  });

  it("lo descartado es el Instagram y el TikTok de la configuración, y nada más", () => {
    expect(DESCARTADOS_DEL_CONTRATO_VIEJO).toEqual(["config.instagram", "config.tiktok"]);
    expect("instagram" in armarContratoViejo(contenido()).config).toBe(false);
    expect("tiktok" in armarContratoViejo(contenido()).config).toBe(false);
  });

  describe("config", () => {
    it("el acento y el acento suave salen de la paleta del sitio, no de otro lado", () => {
      const { acento, acentoSuave } = armarContratoViejo(contenido()).config;

      expect(acento).toBe(PALETAS.sabrinaRosa!.acento);
      expect(acentoSuave).toBe(PALETAS.sabrinaRosa!.acentoSuave);
    });

    it("el nombre y el WhatsApp salen de los ajustes", () => {
      const viejo = armarContratoViejo(
        contenido((copia) => {
          copia.ajustes.nombre = "Otro nombre";
          copia.ajustes.datosDeContacto.whatsapp = "5491100000000";
        }),
      );

      expect(viejo.config).toMatchObject({ nombre: "Otro nombre", whatsapp: "5491100000000" });
    });

    it("una paleta que todavía no tiene valores no se adapta: falla en lugar de inventar un color", () => {
      // Toda paleta del catálogo de hoy tiene valores: se prueba con una clave inventada.
      const sinValores = contenido((copia) => {
        copia.ajustes.paleta = "paletaSinValores" as ContenidoDeSitio["ajustes"]["paleta"];
      });

      expect(() => armarContratoViejo(sinValores)).toThrow(/paletaSinValores/);
    });

    it("con la paleta alternativa, el acento y el acento suave son los suyos", () => {
      const viejo = armarContratoViejo(
        contenido((copia) => {
          copia.ajustes.paleta = "sabrinaAlternativa";
        }),
      );

      expect(viejo.config).toMatchObject({ acento: PALETAS.sabrinaAlternativa!.acento, acentoSuave: PALETAS.sabrinaAlternativa!.acentoSuave });
    });
  });

  describe("hero", () => {
    it("los botones pasan a sus textos", () => {
      const viejo = armarContratoViejo(
        contenido((copia) => {
          const hero = seccionDe(copia, "sabrinaHero") as { botonPrincipal: { texto: string }; botonSecundario: { texto: string } };
          hero.botonPrincipal.texto = "Principal";
          hero.botonSecundario.texto = "Secundario";
        }),
      );

      expect(viejo.hero).toMatchObject({ ctaPrimario: "Principal", ctaSecundario: "Secundario" });
    });
  });

  describe("pilares", () => {
    it("el lugar de cada pilar vuelve a ser su variante", () => {
      const viejo = armarContratoViejo(contenido());

      expect(viejo.pilares.pilares.map((pilar) => pilar.variante)).toEqual(
        (seccionDe(contenido(), "sabrinaPilares")["pilares"] as Array<{ lugar: string }>).map((pilar) => pilar.lugar),
      );
    });

    it("una nota nula no llega: el pilar sale sin nota, como si nunca la hubiera tenido", () => {
      const viejo = armarContratoViejo(
        contenido((copia) => {
          (seccionDe(copia, "sabrinaPilares")["pilares"] as Array<Record<string, unknown>>)[0]!["nota"] = null;
        }),
      );

      expect("nota" in viejo.pilares.pilares[0]!).toBe(false);
    });

    it("una nota escrita llega tal cual", () => {
      const viejo = armarContratoViejo(
        contenido((copia) => {
          (seccionDe(copia, "sabrinaPilares")["pilares"] as Array<Record<string, unknown>>)[0]!["nota"] = "una nota";
        }),
      );

      expect(viejo.pilares.pilares[0]!.nota).toBe("una nota");
    });
  });

  describe("reels", () => {
    it("la dirección de la acción pasa a ser el enlace", () => {
      const viejo = armarContratoViejo(
        contenido((copia) => {
          (seccionDe(copia, "sabrinaReels")["reels"] as Array<Record<string, unknown>>)[0]!["accion"] = {
            tipo: "enlace",
            url: "https://instagram.com/un-reel",
          };
        }),
      );

      expect(viejo.reels.reels[0]!.enlace).toBe("https://instagram.com/un-reel");
    });

    it("sin acción el enlace es texto vacío", () => {
      const viejo = armarContratoViejo(
        contenido((copia) => {
          (seccionDe(copia, "sabrinaReels")["reels"] as Array<Record<string, unknown>>)[1]!["accion"] = null;
        }),
      );

      expect(viejo.reels.reels[1]!.enlace).toBe("");
    });

    it("el video llega con solo su dirección", () => {
      const viejo = armarContratoViejo(contenido());

      expect(Object.keys(viejo.reels.reels[0]!.video)).toEqual(["url"]);
    });

    it("sin la sección de reels (oculta) la página recibe la sección vacía", () => {
      const viejo = armarContratoViejo(contenido((copia) => sinLaSeccion(copia, "sabrinaReels")));

      expect(viejo.reels).toEqual({ titulo: "", copete: "", reels: [] });
    });
  });

  describe("el pie", () => {
    it("los enlaces pasan a las redes: el texto es la etiqueta", () => {
      const viejo = armarContratoViejo(
        contenido((copia) => {
          copia.ajustes.pie.enlaces = [{ texto: "Mi Instagram", icono: "instagram-logo", url: "https://instagram.com/yo" }];
        }),
      );

      expect(viejo.redes.redes).toEqual([{ icono: "instagram-logo", etiqueta: "Mi Instagram", url: "https://instagram.com/yo" }]);
    });

    it("el nombre, la descripción y la nota salen del pie, y la ubicación de los datos de contacto", () => {
      const viejo = armarContratoViejo(
        contenido((copia) => {
          copia.ajustes.pie.nombre = "Nombre del pie";
          copia.ajustes.pie.descripcion = "Descripción del pie";
          copia.ajustes.pie.nota = "Nota del pie";
          copia.ajustes.datosDeContacto.ubicacion = "Una ubicación";
        }),
      );

      expect(viejo.redes).toMatchObject({
        nombre: "Nombre del pie",
        descripcion: "Descripción del pie",
        nota: "Nota del pie",
        ubicacion: "Una ubicación",
      });
    });
  });

  describe("lo que el contrato viejo no tiene", () => {
    it("el pack no lleva el botón, el contacto no lleva el formulario y las experiencias no llevan el título de las otras actividades", () => {
      const viejo = armarContratoViejo(contenido());

      expect(Object.keys(viejo.pack).sort()).toEqual(["cita", "descripcion", "etiqueta", "imagen", "incluye", "titulo"]);
      expect(Object.keys(viejo.contacto).sort()).toEqual(["descripcion", "titulo"]);
      expect(Object.keys(viejo.experiencias).sort()).toEqual(["copete", "experiencias", "tambienOrganizo", "titulo"]);
    });

    it("lo que el contenido nuevo trae de más (la bandera, el SEO, la variante, el id) no llega", () => {
      const texto = JSON.stringify(armarContratoViejo(contenido()));

      expect(texto).not.toContain("variante\":\"escenas");
      expect(texto).not.toContain("estiloDeAnimacion");
      expect(texto).not.toContain("urlDelSitio");
      expect(texto).not.toContain("bandera");
    });
  });

  describe("una sección oculta (no está en el contenido)", () => {
    it.each(["sobreMi", "proposito", "sabrinaPilares", "sabrinaPack", "comoTrabajo", "sabrinaExperiencias", "testimonios", "marcas", "faq", "contacto"])(
      "sin %s el contrato viejo igual cumple su esquema, con la sección vacía",
      (tipo) => {
        const viejo = armarContratoViejo(contenido((copia) => sinLaSeccion(copia, tipo)));

        expect(() => SitioSabrinaSchema.parse(viejo)).not.toThrow();
      },
    );

    it("la sección vacía no tiene textos ni elementos", () => {
      const viejo = armarContratoViejo(contenido((copia) => sinLaSeccion(copia, "faq")));

      expect(viejo.faq).toEqual({ titulo: "", items: [] });
    });
  });
});
