import { describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, MOLDES, esSlugDeSubdominio, type Seccion } from "../src";
import { MATERIAL_DE_LUJO_CASA_BENITEZ } from "../src/catalogo/casaBenitez/material";
import { contenidoDeCasaBenitez } from "../src/fixtures/casaBenitez";
import { contenidoDeAcosta, contenidoDeRocio, PRODUCTOS_DE_DEMOSTRACION } from "../src/fixtures";
import * as fixtures from "../src/fixtures";

/**
 * El contenido de Casa Benítez, la demo a medida de una perfumería (diseño del molde de perfumerías, sección 11): lo que carga
 * `apps/cms/src/seed/casaBenitez.ts` y lo que dibujan los tests del sitio. Dice que es una demo y muestra cada tipo del molde.
 */

const RAYA_LARGA = String.fromCharCode(0x2014);

/** Todo texto del contenido, recorrido entero. */
function textosDe(valor: unknown): string[] {
  if (typeof valor === "string") return [valor];
  if (Array.isArray(valor)) return valor.flatMap(textosDe);
  if (typeof valor === "object" && valor !== null) return Object.values(valor).flatMap(textosDe);
  return [];
}

describe("el contenido de Casa Benítez", () => {
  it("cumple el contrato, con el molde casaBenitez y su paleta Piedra", () => {
    const resultado = ContenidoDeSitioSchema.safeParse(contenidoDeCasaBenitez);

    expect(resultado.success, JSON.stringify(resultado.error?.issues)).toBe(true);
    expect(contenidoDeCasaBenitez.slug).toBe("casa-benitez");
    expect(esSlugDeSubdominio(contenidoDeCasaBenitez.slug)).toBe(true);
    expect(contenidoDeCasaBenitez.ajustes.molde).toBe("casaBenitez");
    expect(contenidoDeCasaBenitez.ajustes.paleta).toBe("casaBenitezPiedra");
    expect(fixtures.contenidoDeCasaBenitez).toBe(contenidoDeCasaBenitez);
  });

  it("el pie dice que es una demo, con un WhatsApp que no es de otra muestra y una dirección sin número", () => {
    const { pie, datosDeContacto } = contenidoDeCasaBenitez.ajustes;

    expect(pie.nota).toBe("Sitio de demostración de Axs. Casa Benítez es una perfumería inventada.");
    expect(datosDeContacto.ubicacion).toBe("Centro de Formosa");
    expect(datosDeContacto.whatsapp).not.toBe(contenidoDeAcosta.ajustes.datosDeContacto.whatsapp);
    expect(datosDeContacto.whatsapp).not.toBe(contenidoDeRocio.ajustes.datosDeContacto.whatsapp);
    const local = contenidoDeCasaBenitez.secciones.find((seccion) => seccion.tipo === "local");
    expect(local?.tipo === "local" ? local.direccion : null).toBe("Centro de Formosa");
    expect(local?.tipo === "local" ? local.boton.accion : null).toMatchObject({ tipo: "enlace", url: expect.stringContaining("Plaza+San+Martin+Formosa") });
  });

  it("muestra cada tipo del molde, una vez, en el orden del molde, con una variante que el molde ofrece", () => {
    const molde = MOLDES.casaBenitez;
    const tipos = contenidoDeCasaBenitez.secciones.map((seccion) => seccion.tipo);

    expect(tipos).toEqual(Object.keys(molde.tipos));
    for (const seccion of contenidoDeCasaBenitez.secciones) {
      expect((molde.tipos[seccion.tipo] as readonly string[] | undefined) ?? [], seccion.tipo).toContain(seccion.variante);
    }
    expect(new Set(contenidoDeCasaBenitez.secciones.map((seccion) => seccion.id)).size).toBe(tipos.length);
  });

  it("la pasarela lleva los cinco de la sección 11 con su material, y el producto estrella, Lapacho con su secuencia", () => {
    const pasarela = contenidoDeCasaBenitez.secciones.find((seccion): seccion is Extract<Seccion, { tipo: "pasarelaDeProductos" }> => seccion.tipo === "pasarelaDeProductos")!;
    const estrella = contenidoDeCasaBenitez.secciones.find((seccion): seccion is Extract<Seccion, { tipo: "productoEstrella" }> => seccion.tipo === "productoEstrella")!;

    expect(pasarela.diapositivas.map(({ producto }) => producto.nombre)).toEqual(["Ámbar Zarqa", "Midad Noir", "Patio de Azahar", "Lapacho", "Monte Adentro"]);
    expect(pasarela.diapositivas.map(({ material }) => material)).toEqual([...MATERIAL_DE_LUJO_CASA_BENITEZ.pasarelaDeProductos]);
    // Casa Benítez no usa la nota de la pasarela: llega nula, que es el comportamiento de siempre.
    expect(pasarela.nota).toBeNull();
    expect(estrella.producto?.nombre).toBe("Lapacho");
    expect(estrella.material).toBe(MATERIAL_DE_LUJO_CASA_BENITEZ.productoEstrella[0]);
    expect(estrella.momentos.length).toBeGreaterThanOrEqual(2);
  });

  it("el catálogo trae los 18 productos de demostración", () => {
    const catalogo = contenidoDeCasaBenitez.secciones.find((seccion) => seccion.tipo === "catalogo");

    expect(catalogo?.tipo === "catalogo" ? catalogo.productos.map((producto) => producto.nombre) : []).toEqual(PRODUCTOS_DE_DEMOSTRACION.map((producto) => producto.nombre));
  });

  it("ningún texto lleva raya larga", () => {
    expect(textosDe(contenidoDeCasaBenitez).filter((texto) => texto.includes(RAYA_LARGA))).toEqual([]);
  });
});
