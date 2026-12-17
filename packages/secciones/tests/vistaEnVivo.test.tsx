import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { contenidoDeSabrina } from "@axs/cms-client/fixtures";
import { TIPO_DE_MENSAJE_DE_PAYLOAD, VistaEnVivo, avisarQueEstaLista, datosDelMensaje } from "../src/vistaPrevia";

/**
 * La vista al costado del editor, del lado del sitio (DP26): el apretón de manos de la vista en vivo de Payload sin su
 * paquete. El panel manda `{ type: "payload-live-preview", data }` al marco y espera antes `{ type, ready: true }`. Los
 * dos mensajes valen solo entre el marco y el origen exacto del panel: ni se escucha a otro origen ni se le habla.
 */

const PANEL = "https://panel.prueba.test";

describe("TIPO_DE_MENSAJE_DE_PAYLOAD", () => {
  it("es el que usa Payload 3.93", () => {
    expect(TIPO_DE_MENSAJE_DE_PAYLOAD).toBe("payload-live-preview");
  });
});

describe("datosDelMensaje", () => {
  const DATOS = { nombre: "Escrito sin guardar" };

  it("devuelve los datos del mensaje de Payload", () => {
    expect(datosDelMensaje({ origin: PANEL, data: { type: "payload-live-preview", data: DATOS } }, PANEL)).toEqual(DATOS);
  });

  it("ignora otro origen", () => {
    for (const origin of ["https://otro.test", "https://panel.prueba.test.otro.test", "http://panel.prueba.test", "https://panel.prueba.test:8443", "null", ""]) {
      expect(datosDelMensaje({ origin, data: { type: "payload-live-preview", data: DATOS } }, PANEL), origin).toBeUndefined();
    }
  });

  it("ignora un mensaje que no es de Payload", () => {
    for (const data of [{ type: "otra-cosa", data: DATOS }, { data: DATOS }, null, undefined, "payload-live-preview", 7, ["payload-live-preview"]]) {
      expect(datosDelMensaje({ origin: PANEL, data }, PANEL)).toBeUndefined();
    }
  });

  it("ignora el mensaje de Payload que no trae datos (el aviso de un guardado, la propia señal de listo)", () => {
    expect(datosDelMensaje({ origin: PANEL, data: { type: "payload-document-event" } }, PANEL)).toBeUndefined();
    expect(datosDelMensaje({ origin: PANEL, data: { type: "payload-live-preview", ready: true } }, PANEL)).toBeUndefined();
  });

  it("sin un origen del panel que valga no escucha a nadie", () => {
    const mensaje = { type: "payload-live-preview", data: DATOS };
    for (const origen of ["", "*", "no es una dirección", `${PANEL}/con/ruta`]) {
      expect(datosDelMensaje({ origin: origen, data: mensaje }, origen), origen).toBeUndefined();
    }
  });
});

describe("avisarQueEstaLista", () => {
  it("manda ready solo al origen del panel", () => {
    const destino = { postMessage: vi.fn() };

    avisarQueEstaLista(PANEL, destino);

    expect(destino.postMessage).toHaveBeenCalledTimes(1);
    expect(destino.postMessage).toHaveBeenCalledWith({ type: "payload-live-preview", ready: true }, PANEL);
  });

  it("nunca a todos: sin un origen que valga no manda nada", () => {
    for (const origen of ["", "*", "no es una dirección", `${PANEL}/con/ruta`, "null"]) {
      const destino = { postMessage: vi.fn() };
      avisarQueEstaLista(origen, destino);
      expect(destino.postMessage, origen).not.toHaveBeenCalled();
    }
  });

  it("sin a quién avisar (la página no está en un marco ni la abrió el panel) no hace nada", () => {
    expect(() => avisarQueEstaLista(PANEL)).not.toThrow();
  });
});

describe("VistaEnVivo", () => {
  it("dibuja lo inicial, sin esperar ningún mensaje", () => {
    const html = renderToStaticMarkup(
      <VistaEnVivo
        inicial={contenidoDeSabrina}
        origenDelPanel={PANEL}
        pedirContenido={async () => null}
        dibujar={(contenido) => <p>{`Sitio: ${contenido.ajustes.nombre}`}</p>}
      />,
    );

    expect(html).toBe(`<p>Sitio: ${contenidoDeSabrina.ajustes.nombre}</p>`);
  });
});
