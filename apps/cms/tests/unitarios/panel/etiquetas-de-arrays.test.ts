import type { Field } from "payload";
import { describe, expect, it } from "vitest";
import { CambiosDeAcceso } from "@/collections/CambiosDeAcceso";
import { Clientas } from "@/collections/Clientas";
import { Medios } from "@/collections/Medios";
import { Perfiles } from "@/collections/Perfiles";
import { Sitios } from "@/collections/Sitios";
import { Usuarios } from "@/collections/Usuarios";
import { Videos } from "@/collections/Videos";
import { Parametros } from "@/globals/Parametros";
import { SitioSabrina } from "@/globals/SitioSabrina";
import { BLOQUES } from "@/secciones/bloques";

/**
 * Payload arma el singular de un array quitando la «s» final del nombre ("Redes" daba «Añadir
 * Rede»). Al iniciar, rellena `labels` con ese resultado, y en la configuración saneada ya no se
 * distingue lo declarado de lo adivinado. Este test lee la configuración tal como está en el código
 * (por eso no inicia Payload): todo array declara sus `labels`. Los valores concretos del sitio de
 * Sabrina los fija tests/integracion/etiquetas-del-panel.test.ts. La colección `sitios` y cada bloque
 * de sección entran por separado: el campo `secciones` solo los nombra.
 */

type CampoDeArray = Extract<Field, { type: "array" }>;

function arraysDe(campos: Field[], ruta: string[] = []): Array<{ ruta: string; campo: CampoDeArray }> {
  return campos.flatMap((campo) => {
    const aqui = "name" in campo && campo.name ? [...ruta, campo.name] : ruta;
    const propios = campo.type === "array" ? [{ ruta: aqui.join("."), campo }] : [];
    // Las pestañas del editor del sitio (DP28) no tienen `fields`: cada pestaña tiene los suyos.
    const hijos = campo.type === "tabs" ? campo.tabs.flatMap((pestana) => arraysDe(pestana.fields, "name" in pestana && pestana.name ? [...aqui, pestana.name] : aqui)) : [];
    return [...propios, ...hijos, ...("fields" in campo ? arraysDe(campo.fields, aqui) : [])];
  });
}

describe("etiquetas de los arrays declarados en el código", () => {
  it("ningún array queda sin su singular y su plural", () => {
    const campos = [
      ...[Clientas, Usuarios, Perfiles, CambiosDeAcceso, Medios, Videos, Sitios].flatMap((coleccion) => coleccion.fields),
      // Las secciones del sitio: sus campos están en los bloques, no en el campo `secciones` de `sitios`.
      ...BLOQUES.flatMap((bloque) => bloque.fields),
      ...[SitioSabrina, Parametros].flatMap((global) => global.fields),
    ];

    const sinEtiquetas = arraysDe(campos).filter(
      ({ campo }) => typeof campo.labels?.singular !== "string" || typeof campo.labels?.plural !== "string",
    );

    expect(sinEtiquetas.map((a) => a.ruta)).toEqual([]);
    // El recorrido entra a las pestañas del editor del sitio: ahí está la lista de enlaces del pie.
    expect(arraysDe(Sitios.fields).map((a) => a.ruta)).toContain("pie.enlaces");
  });
});
