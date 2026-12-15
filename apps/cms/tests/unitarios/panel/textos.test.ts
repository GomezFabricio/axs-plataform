import { es } from "@payloadcms/translations/languages/es";
import { deepMergeSimple } from "@payloadcms/translations/utilities";
import { describe, expect, it } from "vitest";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";

/**
 * Los textos que Payload muestra en el panel: los suyos en español (`es`) con las sobrescrituras en
 * voseo de `TEXTOS_DEL_PANEL`, tal como los arma Payload al pedir un idioma (`initI18n` mezcla lo
 * de la configuración sobre el diccionario del idioma).
 */

type Hoja = [ruta: string, valor: string];

/** Todos los textos de un diccionario anidado, con la ruta que los nombra ("general.dashboard"). */
function hojas(diccionario: unknown, prefijo = ""): Hoja[] {
  if (typeof diccionario === "string") return [[prefijo, diccionario]];
  if (typeof diccionario !== "object" || diccionario === null) return [];
  return Object.entries(diccionario).flatMap(([clave, valor]) => hojas(valor, prefijo ? `${prefijo}.${clave}` : clave));
}

const COMBINADO = deepMergeSimple(es.translations, TEXTOS_DEL_PANEL);

const TUTEO = /\b(tienes|puedes|debes|quieres)\b/i;

function textoDe(diccionario: unknown, ruta: string): unknown {
  return ruta.split(".").reduce<unknown>((actual, clave) => (actual as Record<string, unknown> | undefined)?.[clave], diccionario);
}

describe("textos del panel", () => {
  it("los textos propios del panel no tienen em-dash", () => {
    const conRaya = hojas(TEXTOS_DEL_PANEL).filter(([, valor]) => valor.includes("—"));

    expect(conRaya).toEqual([]);
  });

  it("no tutean: ningún texto del diccionario combinado dice tienes, puedes, debes ni quieres", () => {
    const tuteo = hojas(COMBINADO).filter(([, valor]) => TUTEO.test(valor));

    expect(tuteo).toEqual([]);
  });

  it("el diccionario combinado conserva los textos de Payload que no se sobrescriben", () => {
    expect(textoDe(COMBINADO, "general.cancel")).toBe(textoDe(es.translations, "general.cancel"));
    expect(textoDe(COMBINADO, "authentication.changePassword")).toBe("Cambiar contraseña");
  });

  it.each([
    ["general.dashboard", "Inicio"],
    ["authentication.login", "Ingresar"],
    ["authentication.logOut", "Salir"],
    ["authentication.forgotPassword", "¿Te olvidaste la contraseña?"],
    ["error.notAllowedToPerformAction", "No tenés permiso para hacer esto."],
  ])("%s dice «%s»", (ruta, texto) => {
    expect(textoDe(TEXTOS_DEL_PANEL, ruta)).toBe(texto);
  });

  it("los textos propios de Axs tienen un grupo aparte, sin tocar los de Payload", () => {
    expect(hojas(textoDe(TEXTOS_DEL_PANEL, "axs")).length).toBeGreaterThan(0);
    expect(textoDe(es.translations, "axs")).toBeUndefined();
  });
});
