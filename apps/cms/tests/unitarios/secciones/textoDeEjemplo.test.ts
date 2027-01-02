import { describe, expect, it } from "vitest";
import { MOLDES, PLANTILLA_MARCA_PERSONAL } from "@axs/cms-client";
import { datosDeLaPlantilla } from "@/secciones/plantilla";
import type { ContextoDePublicacion } from "@/secciones/reglas/contexto";
import { incumplimientosDePublicacion, reglaDelTextoDeEjemplo } from "@/secciones/reglas/publicacion";
import { sinLaRegla } from "../../soporte/sinLaRegla";

/**
 * Los mensajes de la regla del texto de ejemplo (diseño, sección 7): una sección visible o un ajuste con un texto a
 * reemplazar que sigue igual al de la plantilla no se publica. La comparación (qué sigue de ejemplo) se prueba en
 * `packages/cms-client/tests/plantilla.test.ts`; acá, qué dice cada incumplimiento y cuándo la regla no pide nada.
 */

const GENERACION = { nombre: "Ana Benítez", marca: "Ana en Movimiento" };
const CONTEXTO: ContextoDePublicacion = { lugares: null, plantilla: PLANTILLA_MARCA_PERSONAL, generacion: GENERACION };

type Registro = Record<string, unknown>;

const GENERADO = await datosDeLaPlantilla(PLANTILLA_MARCA_PERSONAL, GENERACION);

/** Un sitio recién generado con la plantilla, como lo guarda Payload, con su molde. Uno nuevo en cada llamada. */
function sitioNuevo(): Registro {
  return { molde: "marcaPersonal", nombre: GENERACION.nombre, ...structuredClone(GENERADO) };
}

function seccion(documento: Registro, tipo: string): { indice: number; datos: Registro } {
  const secciones = documento["secciones"] as Registro[];
  const indice = secciones.findIndex((candidata) => candidata["blockType"] === tipo);
  return { indice, datos: secciones[indice]! };
}

function mensajeDe(documento: Registro, ruta: string): string | undefined {
  return reglaDelTextoDeEjemplo(documento, CONTEXTO).find((incumplimiento) => incumplimiento.ruta === ruta)?.mensaje;
}

describe("reglaDelTextoDeEjemplo", () => {
  it("un testimonio sin tocar es un incumplimiento, con la etiqueta de la sección y la del campo", () => {
    const documento = sitioNuevo();
    const { indice } = seccion(documento, "testimonios");

    expect(mensajeDe(documento, `secciones.${indice}.testimonios.0.cita`)).toBe("«Opiniones» todavía tiene el texto de ejemplo en «Cita».");
    expect(mensajeDe(documento, `secciones.${indice}.testimonios.0.nombre`)).toBe("«Opiniones» todavía tiene el texto de ejemplo en «Nombre».");
    expect(mensajeDe(documento, `secciones.${indice}.testimonios.1.rol`)).toBe("«Opiniones» todavía tiene el texto de ejemplo en «Rol o marca».");
  });

  it("un párrafo de ejemplo se nombra por su lista", () => {
    const documento = sitioNuevo();
    const { indice } = seccion(documento, "sobreMi");

    expect(mensajeDe(documento, `secciones.${indice}.parrafos.0.texto`)).toBe("«Presentación» todavía tiene el texto de ejemplo en «Párrafos».");
    expect(mensajeDe(documento, `secciones.${indice}.titulo`)).toBe("«Presentación» todavía tiene el texto de ejemplo en «Título».");
  });

  it("un texto de ejemplo en los ajustes es un incumplimiento con el nombre de su parte", () => {
    const documento = sitioNuevo();

    expect(mensajeDe(documento, "seo.titulo")).toBe("«Buscadores» todavía tiene el texto de ejemplo en «Título».");
    expect(mensajeDe(documento, "seo.descripcion")).toBe("«Buscadores» todavía tiene el texto de ejemplo en «Descripción».");
    expect(mensajeDe(documento, "datosDeContacto.whatsapp")).toBe("«Contacto y enlaces» todavía tiene el texto de ejemplo en «WhatsApp».");
    expect(mensajeDe(documento, "pie.descripcion")).toBe("«Contacto y enlaces» todavía tiene el texto de ejemplo en «Descripción».");
  });

  it("un texto cambiado deja de ser de ejemplo", () => {
    const documento = sitioNuevo();
    const { indice, datos } = seccion(documento, "testimonios");
    const testimonios = datos["testimonios"] as Registro[];
    testimonios[0]!["cita"] = "Grabó la inauguración del local y esa semana vinieron 230 personas.";

    expect(mensajeDe(documento, `secciones.${indice}.testimonios.0.cita`)).toBeUndefined();
    expect(mensajeDe(documento, `secciones.${indice}.testimonios.0.nombre`)).toBeDefined();
  });

  it("una sección oculta no se revisa", () => {
    const documento = sitioNuevo();
    const { indice, datos } = seccion(documento, "testimonios");
    datos["visible"] = false;

    expect(reglaDelTextoDeEjemplo(documento, CONTEXTO).filter(({ ruta }) => ruta.startsWith(`secciones.${indice}.`))).toEqual([]);
  });

  it("los rótulos aceptables no son incumplimientos", () => {
    const documento = sitioNuevo();
    const { indice } = seccion(documento, "contacto");
    const rutas = reglaDelTextoDeEjemplo(documento, CONTEXTO).map(({ ruta }) => ruta);

    for (const ruta of [`secciones.${indice}.formulario.textoDelBoton`, "cabecera.boton.texto", "textosDePrecios.aConsultar", "pie.nombre"]) {
      expect(rutas).not.toContain(ruta);
    }
  });

  it("sin plantilla o sin generación no pide nada", () => {
    const documento = sitioNuevo();

    expect(reglaDelTextoDeEjemplo(documento, { ...CONTEXTO, plantilla: null })).toEqual([]);
    expect(reglaDelTextoDeEjemplo(documento, { ...CONTEXTO, generacion: null })).toEqual([]);
  });

  it("es una de las reglas de publicación", () => {
    const incumplimientos = incumplimientosDePublicacion(sitioNuevo(), MOLDES.marcaPersonal, CONTEXTO);
    const visibles = sinLaRegla(incumplimientos);

    expect(visibles).toContainEqual({ ruta: "seo.titulo", mensaje: "«Buscadores» todavía tiene el texto de ejemplo en «Título»." });
    expect(incumplimientos.filter(({ mensaje }) => mensaje.includes("todavía tiene el texto de ejemplo"))).toEqual(reglaDelTextoDeEjemplo(sitioNuevo(), CONTEXTO));
  });
});
