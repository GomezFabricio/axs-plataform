// @vitest-environment happy-dom
import { MENSAJES_DE_LOS_CAMPOS_DEL_ALTA } from "@axs/cms-client";
import type { ClaveDePlan } from "@axs/cms-client/claves";
import { afterEach, describe, expect, it } from "vitest";
import { FormularioDeConsulta } from "@/components/alta/FormularioDeConsulta";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import { ErrorCms, dobles, escribir, esperar, limpiar, montar, tocar, type Dobles } from "./soporte";

/** El formulario breve (diseño, secciones 4 y 7): el del plan a medida y el del genérico con el alta cerrada. Misma prueba de trabajo y misma trampa que el alta. */

const T = TEXTOS_DEL_SITIO.alta;

afterEach(limpiar);

function el<T extends Element>(raiz: ParentNode, selector: string): T {
  const hallado = raiz.querySelector<T>(selector);
  if (hallado === null) throw new Error(`No hay ${selector}`);
  return hallado;
}

function avisos(raiz: ParentNode): string {
  return [...raiz.querySelectorAll("[aria-live]")].map((region) => region.textContent ?? "").join(" ").trim();
}

async function conConsulta(plan: ClaveDePlan, extras: { aviso?: string; iniciales?: { nombre?: string; marca?: string }; d?: Dobles } = {}) {
  const d = extras.d ?? dobles();
  const raiz = await montar(<FormularioDeConsulta plan={plan} aviso={extras.aviso} iniciales={extras.iniciales} dependencias={d.dependencias} />);
  await esperar();
  return { raiz, d };
}

async function llenar(raiz: HTMLElement, correo = "lucia@correo.com"): Promise<void> {
  await escribir(el<HTMLInputElement>(raiz, "input[name=nombre]"), " Lucía Benítez ");
  await escribir(el<HTMLInputElement>(raiz, "input[name=correo]"), correo);
}

async function mandar(raiz: HTMLElement): Promise<void> {
  await tocar(el(raiz, "button[type=submit]"));
  await esperar();
}

describe("antes de que cargue el script", () => {
  it("el formulario se manda con POST: un envío nativo no pone el nombre, el correo ni el mensaje en la dirección", async () => {
    const { raiz } = await conConsulta("aMedida");

    expect(el(raiz, "form").getAttribute("method")).toBe("post");
  });
});

describe("lo que se pregunta", () => {
  it("aMedida muestra el formulario breve con su título y sus campos, con WhatsApp", async () => {
    const { raiz } = await conConsulta("aMedida");

    expect(el(raiz, "h1, h2").textContent).toBe(T.consulta.titulo.aMedida);
    for (const campo of ["nombre", "marca", "rubroLibre", "correo", "whatsapp", "mensaje"]) {
      const control = el<HTMLInputElement>(raiz, `[name=${campo}]`);
      expect(document.querySelector(`label[for="${control.id}"]`), campo).not.toBeNull();
    }
    expect(el(raiz, "form").getAttribute("data-plan")).toBe("aMedida");
  });

  it("con el alta cerrada, el genérico muestra la consulta con el plan anotado y el aviso de que no hay lugar", async () => {
    const { raiz } = await conConsulta("generico", { aviso: T.consulta.sinLugar });

    expect(el(raiz, "form").getAttribute("data-plan")).toBe("generico");
    expect(raiz.textContent).toContain(T.consulta.sinLugar);
    expect(el(raiz, "h1, h2").textContent).toBe(T.consulta.titulo.generico);
  });

  it("los campos llevan sus autocomplete", async () => {
    const { raiz } = await conConsulta("aMedida");

    expect(el(raiz, "[name=nombre]").getAttribute("autocomplete")).toBe("name");
    expect(el(raiz, "[name=marca]").getAttribute("autocomplete")).toBe("organization");
    expect(el(raiz, "[name=correo]").getAttribute("autocomplete")).toBe("email");
    expect(el(raiz, "[name=correo]").getAttribute("type")).toBe("email");
    expect(el(raiz, "[name=whatsapp]").getAttribute("autocomplete")).toBe("tel");
  });

  it("lo que traía del alta (nombre y marca) viene escrito", async () => {
    const { raiz } = await conConsulta("generico", { iniciales: { nombre: "Lucía Benítez", marca: "Aromas del Pilcomayo" } });

    expect(el<HTMLInputElement>(raiz, "[name=nombre]").value).toBe("Lucía Benítez");
    expect(el<HTMLInputElement>(raiz, "[name=marca]").value).toBe("Aromas del Pilcomayo");
  });

  it("la trampa no está en el orden del teclado ni para el lector de pantalla", async () => {
    const { raiz } = await conConsulta("aMedida");

    const trampa = el<HTMLInputElement>(raiz, "input[name=sitioWeb]");
    expect(trampa.getAttribute("tabindex")).toBe("-1");
    expect(trampa.closest("[aria-hidden=true]")).not.toBeNull();
  });
});

describe("el envío", () => {
  it("manda el plan, los datos recortados y la prueba, y deja de pedir los vacíos", async () => {
    const { raiz, d } = await conConsulta("aMedida");
    await llenar(raiz);
    await escribir(el<HTMLInputElement>(raiz, "[name=whatsapp]"), "370 4123456");
    await escribir(el<HTMLTextAreaElement>(raiz, "[name=mensaje]"), "Quiero un sitio con video.");
    d.terminarLaPrueba("555");
    await esperar();

    await mandar(raiz);

    expect(d.mandarConsulta).toHaveBeenCalledWith({
      plan: "aMedida",
      nombre: "Lucía Benítez",
      correo: "lucia@correo.com",
      whatsapp: "370 4123456",
      mensaje: "Quiero un sitio con video.",
      desafio: "desafio.firmado",
      solucion: "555",
      sitioWeb: "",
    });
  });

  it("el genérico manda su plan anotado", async () => {
    const { raiz, d } = await conConsulta("generico", { aviso: T.consulta.sinLugar });
    await llenar(raiz);
    d.terminarLaPrueba();
    await esperar();

    await mandar(raiz);

    expect(d.mandarConsulta.mock.calls[0]?.[0].plan).toBe("generico");
  });

  it("el desafío se resuelve mientras escribe y el envío espera si no terminó", async () => {
    const { raiz, d } = await conConsulta("aMedida");
    await llenar(raiz);

    await mandar(raiz);
    expect(d.mandarConsulta).not.toHaveBeenCalled();
    expect(el(raiz, "button[type=submit]").textContent).toBe(T.consulta.enviando);

    d.terminarLaPrueba();
    await esperar();

    expect(d.mandarConsulta).toHaveBeenCalledTimes(1);
  });

  it("con lo mandado dice que recibió la consulta, en una región de estado con el foco, y no deja mandar otra", async () => {
    const { raiz, d } = await conConsulta("aMedida");
    await llenar(raiz);
    d.terminarLaPrueba();
    await esperar();

    await mandar(raiz);

    const gracias = el(raiz, "[role=status]");
    expect(gracias.textContent).toContain(T.consulta.gracias.titulo);
    expect(gracias.textContent).toContain(T.consulta.gracias.cuerpo);
    expect(raiz.querySelector("form")).toBeNull();
    expect(document.activeElement).toBe(el(gracias, "[data-titulo-del-paso]"));
  });
});

describe("los errores", () => {
  it("un correo que no es un correo se lee con aria-live, marca el campo y lo enfoca, sin mandar nada", async () => {
    const { raiz, d } = await conConsulta("aMedida");
    await llenar(raiz, "esto no es un correo");
    d.terminarLaPrueba();
    await esperar();

    await mandar(raiz);

    expect(avisos(raiz)).toBe(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.correo);
    const correo = el<HTMLInputElement>(raiz, "[name=correo]");
    expect(correo.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(correo);
    expect(d.mandarConsulta).not.toHaveBeenCalled();
  });

  it("un nombre vacío da el mensaje del nombre", async () => {
    const { raiz, d } = await conConsulta("aMedida");
    await escribir(el<HTMLInputElement>(raiz, "[name=correo]"), "lucia@correo.com");

    await mandar(raiz);

    expect(avisos(raiz)).toBe(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.nombre);
    expect(d.mandarConsulta).not.toHaveBeenCalled();
  });

  it("un rechazo del CMS (anti-bots) se muestra con su texto y pide un desafío nuevo", async () => {
    const mensaje = "No pudimos crear tu vista previa. Probá de nuevo en un rato.";
    const { raiz, d } = await conConsulta("aMedida");
    d.mandarConsulta.mockRejectedValueOnce(new ErrorCms(400, mensaje));
    await llenar(raiz);
    d.terminarLaPrueba();
    await esperar();

    await mandar(raiz);

    expect(avisos(raiz)).toBe(mensaje);
    expect(raiz.querySelector("form")).not.toBeNull();
    expect(d.pedirDesafio).toHaveBeenCalledTimes(2);
  });

  it("un 500 dice el texto de la consulta, no el del servidor", async () => {
    const { raiz, d } = await conConsulta("aMedida");
    d.mandarConsulta.mockRejectedValueOnce(new ErrorCms(500, "Error interno secreto"));
    await llenar(raiz);
    d.terminarLaPrueba();
    await esperar();

    await mandar(raiz);

    expect(avisos(raiz)).toBe(T.errores.consultaGeneral);
  });
});
