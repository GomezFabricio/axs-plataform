import { ErrorCms, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA } from "@axs/cms-client";
import { describe, expect, it } from "vitest";
import { interpretarRechazo } from "@/lib/alta/rechazos";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

/**
 * Qué le dice la pantalla a la persona cuando el CMS rechaza su pedido. El CMS escribe el mensaje de cada rechazo (`ocupado` 503,
 * `cerrada` y `rubroCerrado` 403, `topeTotal` 429 sin `Retry-After`, el límite por minuto 429 con él, un campo 400, un rechazo
 * anti-bots 400); la pantalla solo decide dónde mostrarlo. Un 500, una caída o la red no se muestran con lo que dijo el servidor.
 */

const ANTI_BOTS = "No pudimos crear tu vista previa. Probá de nuevo en un rato.";
const SIN_LUGAR = "Ahora no podemos armar más vistas previas. Dejanos tus datos y te escribimos.";

describe("interpretarRechazo en el alta", () => {
  it("un campo que no vale vuelve al paso de ese campo, con el mensaje del CMS", () => {
    expect(interpretarRechazo(new ErrorCms(400, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.nombre), "alta")).toEqual({
      tipo: "campo",
      paso: "nombre",
      mensaje: MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.nombre,
    });
    expect(interpretarRechazo(new ErrorCms(400, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.marca), "alta")).toMatchObject({ tipo: "campo", paso: "marca" });
    expect(interpretarRechazo(new ErrorCms(400, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.colores), "alta")).toMatchObject({ tipo: "campo", paso: "colores" });
  });

  it("el rechazo anti-bots (400) y el 503 de `ocupado` se muestran con el texto del CMS", () => {
    expect(interpretarRechazo(new ErrorCms(400, ANTI_BOTS), "alta")).toEqual({ tipo: "mostrar", mensaje: ANTI_BOTS });
    expect(interpretarRechazo(new ErrorCms(503, ANTI_BOTS, 5), "alta")).toEqual({ tipo: "mostrar", mensaje: ANTI_BOTS });
  });

  it("el alta cerrada (403) y el tope total (429 sin Retry-After) pasan a la consulta", () => {
    expect(interpretarRechazo(new ErrorCms(403, SIN_LUGAR), "alta")).toEqual({ tipo: "consulta", mensaje: SIN_LUGAR });
    expect(interpretarRechazo(new ErrorCms(429, SIN_LUGAR), "alta")).toEqual({ tipo: "consulta", mensaje: SIN_LUGAR });
  });

  it("el límite por minuto (429 con Retry-After) dice cuánto esperar, con texto propio y no con el del servidor", () => {
    const rechazo = interpretarRechazo(new ErrorCms(429, "Demasiadas solicitudes", 17), "alta");

    expect(rechazo).toEqual({ tipo: "mostrar", mensaje: TEXTOS_DEL_SITIO.alta.errores.demasiadas.replace("{segundos}", "17") });
  });

  it("un 500, un 413 y una falla de la red dicen el texto de la aplicación, no el del servidor", () => {
    const general = { tipo: "general", mensaje: TEXTOS_DEL_SITIO.alta.errores.general };

    expect(interpretarRechazo(new ErrorCms(500, "No se pudo crear la vista previa"), "alta")).toEqual(general);
    expect(interpretarRechazo(new ErrorCms(413, "El pedido es demasiado grande"), "alta")).toEqual(general);
    expect(interpretarRechazo(new TypeError("fetch failed"), "alta")).toEqual(general);
  });
});

describe("interpretarRechazo en la consulta", () => {
  it("nunca pasa a otra consulta: el 403 y el 429 sin Retry-After se muestran", () => {
    expect(interpretarRechazo(new ErrorCms(429, "Demasiado"), "consulta")).toEqual({ tipo: "mostrar", mensaje: "Demasiado" });
  });

  it("un 500 dice el texto de la consulta", () => {
    expect(interpretarRechazo(new ErrorCms(500, "No se pudo guardar la consulta"), "consulta")).toEqual({
      tipo: "general",
      mensaje: TEXTOS_DEL_SITIO.alta.errores.consultaGeneral,
    });
  });

  it("un campo de la consulta (el correo) se muestra con el mensaje del CMS", () => {
    expect(interpretarRechazo(new ErrorCms(400, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.correo), "consulta")).toEqual({
      tipo: "mostrar",
      mensaje: MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.correo,
    });
  });
});
