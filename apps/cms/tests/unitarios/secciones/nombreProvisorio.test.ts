import { describe, expect, it } from "vitest";
import { MOLDES, NOMBRE_PROVISORIO_DE_DECANTS, PLANTILLAS } from "@axs/cms-client";
import { Sitios } from "@/collections/Sitios";
import { BLOQUES } from "@/secciones/bloques";
import type { ContextoDePublicacion } from "@/secciones/reglas/contexto";
import { incumplimientosDePublicacion, reglaDelNombreProvisorio } from "@/secciones/reglas/publicacion";
import { avisosDeVistaPrevia } from "@/secciones/vistaPrevia/avisos";
import { sinLaRegla } from "../../soporte/sinLaRegla";

/**
 * La regla del nombre provisorio (sitio de decants, secciones 15 y 20 del diseño): el sitio de un molde cuya plantilla declara un nombre
 * provisorio no se publica mientras se llame así. Es una función pura: el rechazo de punta a punta está en `plantilla-de-decants.test.ts`.
 */

const DE_DECANTS: ContextoDePublicacion = { lugares: null, plantilla: PLANTILLAS.decants!, generacion: null };
const MENSAJE = `Falta el nombre del negocio: el sitio todavía se llama «${NOMBRE_PROVISORIO_DE_DECANTS}». Cambialo en «Nombre del sitio» antes de publicar.`;

describe("la regla del nombre provisorio", () => {
  it("un sitio de decants que conserva el nombre provisorio no se publica, y dice qué falta", () => {
    expect(sinLaRegla(reglaDelNombreProvisorio({ nombre: NOMBRE_PROVISORIO_DE_DECANTS }, DE_DECANTS))).toEqual([{ ruta: "nombre", mensaje: MENSAJE }]);
    // Sin los espacios de las puntas ni las mayúsculas: no se esquiva escribiéndolo distinto.
    expect(reglaDelNombreProvisorio({ nombre: `  ${NOMBRE_PROVISORIO_DE_DECANTS.toUpperCase()} ` }, DE_DECANTS)).toHaveLength(1);
  });

  it("un sitio creado con un nombre propio no tiene un nombre provisorio, aunque se parezca", () => {
    expect(reglaDelNombreProvisorio({ nombre: "Perfumería Decants" }, DE_DECANTS)).toEqual([]);
    expect(reglaDelNombreProvisorio({ nombre: `${NOMBRE_PROVISORIO_DE_DECANTS} 2` }, DE_DECANTS)).toEqual([]);
    expect(reglaDelNombreProvisorio({ nombre: "" }, DE_DECANTS)).toEqual([]);
    expect(reglaDelNombreProvisorio({}, DE_DECANTS)).toEqual([]);
  });

  it("solo la plantilla que lo declara lo pide: las demás, y un sitio sin plantilla, no cambian", () => {
    const datos = { nombre: NOMBRE_PROVISORIO_DE_DECANTS };
    expect(Object.entries(PLANTILLAS).filter(([, plantilla]) => plantilla?.nombreProvisorio !== undefined).map(([clave]) => clave)).toEqual(["decants"]);
    for (const plantilla of [PLANTILLAS.perfumes!, PLANTILLAS.marcaPersonal!, null]) {
      expect(reglaDelNombreProvisorio(datos, { lugares: null, plantilla, generacion: null })).toEqual([]);
    }
  });

  it("sale en las reglas de publicación y en el aviso de la vista al costado, con el mismo mensaje", () => {
    const datos = { molde: "decants", nombre: NOMBRE_PROVISORIO_DE_DECANTS, secciones: [] };
    expect(sinLaRegla(incumplimientosDePublicacion(datos, MOLDES.decants, DE_DECANTS)).filter(({ ruta }) => ruta === "nombre")).toEqual([{ ruta: "nombre", mensaje: MENSAJE }]);
    expect(avisosDeVistaPrevia(datos, MOLDES.decants, Sitios.fields, BLOQUES, DE_DECANTS)).toContain(MENSAJE);
    expect(avisosDeVistaPrevia({ ...datos, nombre: "Perfumería Decants" }, MOLDES.decants, Sitios.fields, BLOQUES, DE_DECANTS)).not.toContain(MENSAJE);
  });
});
