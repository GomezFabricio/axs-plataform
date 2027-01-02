import { describe, expect, it } from "vitest";
import { esSlugDeSubdominio, esSlugReservado } from "@axs/cms-client/claves";
import { direccionDesdeMarca, siguienteDireccion } from "@/altas/dominio/direccionDelSitio";

const nadaTomada = async (): Promise<boolean> => false;

/** Una `tomada` que dice que sí a las direcciones dadas. */
function tomadas(...direcciones: string[]): (slug: string) => Promise<boolean> {
  const conjunto = new Set(direcciones);
  return async (slug) => conjunto.has(slug);
}

/** El azar de los tests: siempre los mismos bytes, así «cuatro letras al azar» sale `abcd`. */
const azarFijo = (largo: number): Uint8Array => Uint8Array.from({ length: largo }, (_, i) => i);

describe("direccionDesdeMarca", () => {
  it("«Perfumería Acosta» da perfumeria-acosta", async () => {
    expect(await direccionDesdeMarca("Perfumería Acosta", "Lucía", nadaTomada)).toBe("perfumeria-acosta");
  });

  it("«Ñandú & Co.» da nandu-co", async () => {
    expect(await direccionDesdeMarca("Ñandú & Co.", "Lucía", nadaTomada)).toBe("nandu-co");
  });

  it("los símbolos y espacios seguidos dan un solo guion y no queda ninguno en los extremos", async () => {
    expect(await direccionDesdeMarca("  --Mi   marca!!  ", "Lucía", nadaTomada)).toBe("mi-marca");
  });

  it("una marca de 80 letras da 40", async () => {
    expect(await direccionDesdeMarca("a".repeat(80), "Lucía", nadaTomada)).toBe("a".repeat(40));
  });

  it("si el corte a 40 cae en un guion, no queda un guion al final", async () => {
    // Nueve letras y un espacio, ocho veces: el carácter 40 es un guion.
    const marca = Array(8).fill("abcdefghi").join(" ");
    const direccion = await direccionDesdeMarca(marca, "Lucía", nadaTomada);
    expect(direccion).toBe(Array(4).fill("abcdefghi").join("-"));
    expect(direccion.endsWith("-")).toBe(false);
  });

  it("«Admin» da admin-sitio, y todo reservado también", async () => {
    expect(await direccionDesdeMarca("Admin", "Lucía", nadaTomada)).toBe("admin-sitio");
    expect(await direccionDesdeMarca("WWW", "Lucía", nadaTomada)).toBe("www-sitio");
    expect(await direccionDesdeMarca("Vista previa", "Lucía", nadaTomada)).toBe("vista-previa-sitio");
  });

  it("tomada da -2 y después -3", async () => {
    expect(await direccionDesdeMarca("Acosta", "Lucía", tomadas("acosta"))).toBe("acosta-2");
    expect(await direccionDesdeMarca("Acosta", "Lucía", tomadas("acosta", "acosta-2"))).toBe("acosta-3");
  });

  it("la reservada que además está tomada sigue desde su variante: admin-sitio-2", async () => {
    expect(await direccionDesdeMarca("Admin", "Lucía", tomadas("admin-sitio"))).toBe("admin-sitio-2");
  });

  it("pregunta por cada candidata una sola vez y en orden", async () => {
    const preguntadas: string[] = [];
    await direccionDesdeMarca("Acosta", "Lucía", async (slug) => {
      preguntadas.push(slug);
      return slug !== "acosta-4";
    });
    expect(preguntadas).toEqual(["acosta", "acosta-2", "acosta-3", "acosta-4"]);
  });

  it("con -2 a -50 tomadas, cuatro letras al azar", async () => {
    const todas = ["acosta", ...Array.from({ length: 49 }, (_, i) => `acosta-${i + 2}`)];
    const direccion = await direccionDesdeMarca("Acosta", "Lucía", tomadas(...todas));
    expect(direccion).toMatch(/^acosta-[a-z]{4}$/);
    // Con el azar inyectado el resultado es el esperado.
    expect(await direccionDesdeMarca("Acosta", "Lucía", tomadas(...todas), azarFijo)).toBe("acosta-abcd");
  });

  it("con el tope de 40 y el sufijo de azar sigue siendo una etiqueta válida", async () => {
    const base = "a".repeat(40);
    const todas = [base, ...Array.from({ length: 49 }, (_, i) => `${base}-${i + 2}`)];
    const direccion = await direccionDesdeMarca("a".repeat(80), "Lucía", tomadas(...todas));
    expect(esSlugDeSubdominio(direccion)).toBe(true);
  });

  it("toda salida cumple la regla de etiqueta DNS del proyecto 4 y no es un slug reservado", async () => {
    const marcas = [
      "Perfumería Acosta",
      "Ñandú & Co.",
      "a".repeat(80),
      "Admin",
      "S",
      "  ---  ",
      "✨💄",
      "Café   «El Ñato» 24/7",
      "日本語のお店",
      "ÀÉÎÕÜ çß",
      "x",
      "-".repeat(70),
      "Muestrario",
      "1234567890".repeat(8),
    ];
    for (const marca of marcas) {
      for (const nombre of ["Lucía", "✨", ""]) {
        const direccion = await direccionDesdeMarca(marca, nombre, nadaTomada);
        expect(esSlugDeSubdominio(direccion), `«${marca}» con «${nombre}» dio «${direccion}»`).toBe(true);
        expect(esSlugReservado(direccion), `«${direccion}» es reservado`).toBe(false);
      }
    }
  });

  it("«✨💄» toma el nombre de la persona", async () => {
    expect(await direccionDesdeMarca("✨💄", "Lucía Pérez", nadaTomada)).toBe("lucia-perez");
  });

  it("con nombre y marca sin letras da sitio- y cuatro al azar", async () => {
    expect(await direccionDesdeMarca("✨💄", "🌸", nadaTomada)).toMatch(/^sitio-[a-z]{4}$/);
    expect(await direccionDesdeMarca("✨💄", "🌸", nadaTomada, azarFijo)).toBe("sitio-abcd");
  });

  it("una marca con letras no mira el nombre", async () => {
    expect(await direccionDesdeMarca("Acosta", "Lucía", nadaTomada)).toBe("acosta");
  });
});

describe("siguienteDireccion", () => {
  it("a una dirección sin sufijo le suma -2", () => {
    expect(siguienteDireccion("acosta")).toBe("acosta-2");
  });

  it("con sufijo de 2 a 50 pasa al siguiente", () => {
    expect(siguienteDireccion("acosta-2")).toBe("acosta-3");
    expect(siguienteDireccion("acosta-9")).toBe("acosta-10");
    expect(siguienteDireccion("acosta-50")).toBe("acosta-51");
  });

  it("un número que es parte de la marca no se toma por un sufijo", () => {
    expect(siguienteDireccion("perfumes-2024")).toBe("perfumes-2024-2");
    expect(siguienteDireccion("sitio-0001")).toBe("sitio-0001-2");
  });

  it("el sufijo al azar tampoco: sigue con -2", () => {
    expect(siguienteDireccion("acosta-abcd")).toBe("acosta-abcd-2");
  });

  it("la siguiente de una dirección válida sigue siendo una etiqueta válida y no cabe en otra reservada", () => {
    for (const slug of ["a".repeat(40), "acosta-50", "sitio-abcd", "admin-sitio"]) {
      const siguiente = siguienteDireccion(slug);
      expect(esSlugDeSubdominio(siguiente)).toBe(true);
      expect(siguiente).not.toBe(slug);
    }
  });
});
