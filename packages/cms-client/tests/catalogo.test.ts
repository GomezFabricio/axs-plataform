import { describe, expect, it } from "vitest";
import {
  CLAVES_DE_ESTILO,
  CLAVES_DE_MOLDE,
  CLAVES_DE_PALETA,
  ETIQUETAS_DE_ESTILO,
  ETIQUETAS_DE_PALETA,
  ETIQUETAS_DE_TIPO,
  FAMILIAS,
  ICONOS,
  MOLDES,
  MOLDE_SABRINA,
  TIPOS_DE_CATALOGO,
  TIPOS_DE_SABRINA,
  TIPOS_DE_SECCION,
  VARIANTES,
  anclaDe,
  armarMolde,
  esVarianteDe,
  type Molde,
  type TipoDeSeccion,
} from "../src/catalogo";
import { contenidoDeSabrina } from "../src/fixtures/contenidoDeSabrina";

const RAYA_LARGA = String.fromCharCode(0x2014);

/** Una copia editable del molde de Sabrina, para romper una regla por vez. */
function moldeCon(cambios: Partial<Molde>): Molde {
  return { ...MOLDE_SABRINA, ...cambios };
}

/** Todo valor de una propiedad `icono`, a cualquier profundidad. */
function iconosDe(valor: unknown, encontrados: string[] = []): string[] {
  if (Array.isArray(valor)) {
    for (const item of valor) iconosDe(item, encontrados);
  } else if (typeof valor === "object" && valor !== null) {
    for (const [clave, hijo] of Object.entries(valor)) {
      if (clave === "icono" && typeof hijo === "string") encontrados.push(hijo);
      else iconosDe(hijo, encontrados);
    }
  }
  return encontrados;
}

describe("catálogo de claves", () => {
  it("cada tipo tiene variantes, familia por variante y etiqueta", () => {
    for (const tipo of TIPOS_DE_SECCION) {
      const variantes = VARIANTES[tipo] as readonly string[];
      expect(variantes.length, tipo).toBeGreaterThan(0);
      const familias = FAMILIAS[tipo] as Record<string, string>;
      expect(Object.keys(familias).sort(), tipo).toEqual([...variantes].sort());
      for (const variante of variantes) expect(familias[variante], `${tipo}.${variante}`).toBeTruthy();
      expect(ETIQUETAS_DE_TIPO[tipo], tipo).toBeTruthy();
    }
  });

  it("los tipos son los de catálogo y después las exclusivas de Sabrina, sin repetir", () => {
    expect(TIPOS_DE_SECCION).toEqual([...TIPOS_DE_CATALOGO, ...TIPOS_DE_SABRINA]);
    expect(new Set(TIPOS_DE_SECCION).size).toBe(TIPOS_DE_SECCION.length);
    expect(TIPOS_DE_CATALOGO).toEqual(["faq", "testimonios", "sobreMi", "contacto", "marcas", "comoTrabajo", "proposito"]);
    expect(TIPOS_DE_SABRINA).toEqual(["sabrinaHero", "sabrinaPilares", "sabrinaExperiencias", "sabrinaPack", "sabrinaReels"]);
  });

  it("las variantes son las de DP1", () => {
    expect(VARIANTES).toEqual({
      faq: ["acordeon", "abierta"],
      testimonios: ["destacadoYLista"],
      sobreMi: ["fotoAlCostado"],
      contacto: ["formulario"],
      marcas: ["franja"],
      comoTrabajo: ["pasos"],
      proposito: ["frase"],
      sabrinaHero: ["escenas"],
      sabrinaPilares: ["mosaico"],
      sabrinaExperiencias: ["galeria"],
      sabrinaPack: ["destacado"],
      sabrinaReels: ["pasarela"],
    });
  });

  it("las familias son las del diseño de cada variante", () => {
    expect(FAMILIAS).toEqual({
      faq: { acordeon: "preguntas", abierta: "preguntas" },
      testimonios: { destacadoYLista: "citas" },
      sobreMi: { fotoAlCostado: "imagenYTexto" },
      contacto: { formulario: "formulario" },
      marcas: { franja: "franja" },
      comoTrabajo: { pasos: "pasos" },
      proposito: { frase: "frase" },
      sabrinaHero: { escenas: "portada" },
      sabrinaPilares: { mosaico: "mosaico" },
      sabrinaExperiencias: { galeria: "galeria" },
      sabrinaPack: { destacado: "imagenYTexto" },
      sabrinaReels: { pasarela: "video" },
    });
  });

  it("esVarianteDe distingue las variantes de un tipo", () => {
    expect(esVarianteDe("faq", "abierta")).toBe(true);
    expect(esVarianteDe("faq", "mosaico")).toBe(false);
    expect(esVarianteDe("sabrinaPilares", "mosaico")).toBe(true);
    expect(esVarianteDe("sabrinaPilares", "")).toBe(false);
  });

  it("esVarianteDe es falso con un tipo que no existe y con claves heredadas", () => {
    expect(esVarianteDe("noExiste" as TipoDeSeccion, "acordeon")).toBe(false);
    expect(esVarianteDe("toString" as TipoDeSeccion, "length")).toBe(false);
  });

  it("anclaDe quita el prefijo del molde", () => {
    expect(anclaDe("sabrinaPilares")).toBe("pilares");
    expect(anclaDe("sabrinaReels")).toBe("reels");
    expect(anclaDe("sabrinaHero")).toBe("hero");
    expect(anclaDe("contacto")).toBe("contacto");
    expect(anclaDe("faq")).toBe("faq");
    expect(anclaDe("comoTrabajo")).toBe("comoTrabajo");
  });

  it("los anclas de hoy no cambian", () => {
    expect([anclaDe("sabrinaPilares"), anclaDe("contacto"), anclaDe("sabrinaReels")]).toEqual(["pilares", "contacto", "reels"]);
  });

  it("todo ícono que usa hoy el contenido de Sabrina está en la lista", () => {
    const usados = iconosDe(contenidoDeSabrina);
    expect(usados.length).toBeGreaterThan(0);
    for (const icono of usados) expect(ICONOS, icono).toContain(icono);
  });

  it("la lista de íconos tiene los genéricos de enlaces y los logos de las redes, sin repetir y en orden", () => {
    for (const icono of [
      "link", "globe", "envelope-simple", "instagram-logo", "tiktok-logo", "facebook-logo", "youtube-logo",
      "whatsapp-logo", "linkedin-logo", "x-logo", "spotify-logo", "pinterest-logo",
    ]) {
      expect(ICONOS, icono).toContain(icono);
    }
    expect(new Set(ICONOS).size).toBe(ICONOS.length);
    expect([...ICONOS]).toEqual([...ICONOS].sort());
    for (const icono of ICONOS) expect(icono, icono).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("las paletas y los estilos reservados están desde el principio, con su etiqueta", () => {
    expect(CLAVES_DE_PALETA).toEqual(["sabrinaRosa", "sabrinaAlternativa"]);
    expect(CLAVES_DE_ESTILO).toEqual(["suave", "sin-animacion"]);
    for (const clave of CLAVES_DE_PALETA) expect(ETIQUETAS_DE_PALETA[clave], clave).toBeTruthy();
    for (const clave of CLAVES_DE_ESTILO) expect(ETIQUETAS_DE_ESTILO[clave], clave).toBeTruthy();
  });

  it("ninguna etiqueta tiene em-dash", () => {
    const etiquetas = [
      ...Object.values(ETIQUETAS_DE_TIPO),
      ...Object.values(ETIQUETAS_DE_PALETA),
      ...Object.values(ETIQUETAS_DE_ESTILO),
    ];
    expect(etiquetas.length).toBeGreaterThan(0);
    for (const etiqueta of etiquetas) expect(etiqueta).not.toContain(RAYA_LARGA);
  });

  it("ninguna etiqueta dice «clienta»", () => {
    const etiquetas = [
      ...Object.values(ETIQUETAS_DE_TIPO),
      ...Object.values(ETIQUETAS_DE_PALETA),
      ...Object.values(ETIQUETAS_DE_ESTILO),
    ];
    for (const etiqueta of etiquetas) expect(etiqueta).not.toMatch(/clienta/i);
  });
});

describe("moldes", () => {
  it("armarMolde falla con una obligatoria que no está entre sus tipos", () => {
    const sinPack = { ...MOLDE_SABRINA.tipos };
    delete sinPack.sabrinaPack;
    expect(() => armarMolde(moldeCon({ tipos: sinPack, obligatorias: ["sabrinaHero", "sabrinaPack"] }))).toThrow(
      /obligatoria «sabrinaPack» no está entre los tipos/,
    );
  });

  it("armarMolde falla con un tipo de alPrincipio que no está entre sus tipos", () => {
    const sinHero = { ...MOLDE_SABRINA.tipos };
    delete sinHero.sabrinaHero;
    expect(() => armarMolde(moldeCon({ tipos: sinHero, obligatorias: [], alPrincipio: ["sabrinaHero"], minimoDeVisibles: 4 }))).toThrow(
      /alPrincipio «sabrinaHero» no está entre los tipos/,
    );
  });

  it("armarMolde falla con una variante que el catálogo no tiene", () => {
    const tipos = { ...MOLDE_SABRINA.tipos, faq: ["acordeon", "inventada"] } as unknown as Molde["tipos"];
    expect(() => armarMolde(moldeCon({ tipos }))).toThrow(/variante «inventada» de «faq» no está en el catálogo/);
  });

  it("armarMolde falla con un tipo que el catálogo no tiene", () => {
    const tipos = { ...MOLDE_SABRINA.tipos, inventado: ["a"] } as unknown as Molde["tipos"];
    expect(() => armarMolde(moldeCon({ tipos }))).toThrow(/tipo «inventado» no está en el catálogo/);
  });

  it("armarMolde falla con un mínimo menor que la cantidad de obligatorias", () => {
    expect(() => armarMolde(moldeCon({ obligatorias: ["sabrinaHero", "sabrinaPack"], minimoDeVisibles: 1 }))).toThrow(
      /mínimo de visibles \(1\) es menor que la cantidad de obligatorias \(2\)/,
    );
  });

  it("un molde con un tipo sin variantes no se arma", () => {
    const tipos = { ...MOLDE_SABRINA.tipos, faq: [] };
    expect(() => armarMolde(moldeCon({ tipos }))).toThrow("Molde «sabrina»: el tipo «faq» no tiene variantes.");
  });

  it("con una obligatoria repetida tampoco", () => {
    expect(() => armarMolde(moldeCon({ obligatorias: ["sabrinaHero", "sabrinaHero"] }))).toThrow(
      "Molde «sabrina»: la obligatoria «sabrinaHero» está repetida.",
    );
  });

  it("con alPrincipio repetido tampoco", () => {
    expect(() => armarMolde(moldeCon({ alPrincipio: ["sabrinaHero", "sobreMi", "sabrinaHero"] }))).toThrow(
      "Molde «sabrina»: el tipo de alPrincipio «sabrinaHero» está repetido.",
    );
  });

  it("con un mínimo mayor que sus tipos tampoco", () => {
    const cantidad = Object.keys(MOLDE_SABRINA.tipos).length;
    expect(() => armarMolde(moldeCon({ minimoDeVisibles: cantidad + 1 }))).toThrow(
      `Molde «sabrina»: el mínimo de visibles (${cantidad + 1}) es mayor que la cantidad de tipos (${cantidad}).`,
    );
    // Igual a la cantidad de tipos sí se arma: el sitio muestra todo.
    expect(() => armarMolde(moldeCon({ minimoDeVisibles: cantidad }))).not.toThrow();
  });

  it("armarMolde falla sin paletas", () => {
    expect(() => armarMolde(moldeCon({ paletas: [] }))).toThrow(/necesita al menos una paleta/);
  });

  it("armarMolde falla sin estilos", () => {
    expect(() => armarMolde(moldeCon({ estilos: [] }))).toThrow(/necesita al menos un estilo de animación/);
  });

  it("armarMolde devuelve el molde cuando es válido", () => {
    expect(armarMolde(MOLDE_SABRINA)).toBe(MOLDE_SABRINA);
  });

  it("el molde de Sabrina es el del diseño", () => {
    expect(MOLDE_SABRINA.clave).toBe("sabrina");
    expect(MOLDE_SABRINA.obligatorias).toEqual(["sabrinaHero"]);
    expect(MOLDE_SABRINA.alPrincipio).toEqual(["sabrinaHero"]);
    expect(MOLDE_SABRINA.minimoDeVisibles).toBe(4);
    expect(MOLDE_SABRINA.paletas).toEqual(["sabrinaRosa", "sabrinaAlternativa"]);
    expect(MOLDE_SABRINA.estilos).toEqual(["suave", "sin-animacion"]);
    expect(Object.keys(MOLDE_SABRINA.tipos).sort()).toEqual([...TIPOS_DE_SECCION].sort());
    // Ofrece todas las variantes del catálogo (desde la tarea 17, también las preguntas abiertas), y la primera es la
    // que su sitio usa hoy.
    for (const tipo of TIPOS_DE_SECCION) {
      const variantes = MOLDE_SABRINA.tipos[tipo] as readonly string[];
      expect(variantes, tipo).toEqual([...VARIANTES[tipo]]);
    }
    expect(MOLDE_SABRINA.tipos.faq).toEqual(["acordeon", "abierta"]);
  });

  it("los moldes se buscan por clave", () => {
    expect(CLAVES_DE_MOLDE).toEqual(["sabrina"]);
    expect(MOLDES.sabrina).toBe(MOLDE_SABRINA);
  });

  it("el orden de hoy de Sabrina no junta tres secciones de la misma familia", () => {
    const orden: TipoDeSeccion[] = [
      "sabrinaHero", "sobreMi", "proposito", "sabrinaPilares", "sabrinaReels", "sabrinaPack",
      "comoTrabajo", "sabrinaExperiencias", "testimonios", "marcas", "faq", "contacto",
    ];
    expect([...orden].sort()).toEqual([...TIPOS_DE_SECCION].sort());
    const familias = orden.map((tipo) => {
      const variantes = MOLDE_SABRINA.tipos[tipo] as readonly string[];
      return (FAMILIAS[tipo] as Record<string, string>)[variantes[0] as string];
    });
    for (let i = 2; i < familias.length; i += 1) {
      expect(familias[i] === familias[i - 1] && familias[i] === familias[i - 2], `${orden[i - 2]}, ${orden[i - 1]}, ${orden[i]}`).toBe(false);
    }
  });
});
