// @vitest-environment happy-dom
import { MENSAJES_DE_LOS_CAMPOS_DEL_ALTA, ORDEN_DE_LOS_RUBROS, type OpcionesDelAlta, type PedidoDeAlta } from "@axs/cms-client";
import type { ClaveMoldeGenerico } from "@axs/cms-client/claves";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Preguntas } from "@/components/alta/Preguntas";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import { CLAVE, ErrorCms, OPCIONES, dobles, escribir, esperar, limpiar, montar, tocar, type Dobles } from "./soporte";

/**
 * Las cuatro preguntas del alta (diseño, sección 5): un paso por pantalla, el desafío anti-bots resuelto mientras la persona contesta, los
 * errores leídos en voz alta y el foco en el título de cada paso nuevo. El CMS y el worker son dobles; el DOM, happy-dom.
 */

const T = TEXTOS_DEL_SITIO.alta;

afterEach(() => {
  limpiar();
  vi.useRealTimers();
});

function el<T extends Element>(raiz: ParentNode, selector: string): T {
  const hallado = raiz.querySelector<T>(selector);
  if (hallado === null) throw new Error(`No hay ${selector}`);
  return hallado;
}

function boton(raiz: ParentNode, texto: string): HTMLButtonElement {
  const hallado = [...raiz.querySelectorAll<HTMLButtonElement>("button")].find((candidato) => candidato.textContent?.trim() === texto);
  if (hallado === undefined) throw new Error(`No hay un botón «${texto}»`);
  return hallado;
}

function tituloDelPaso(raiz: ParentNode): string {
  return el(raiz, "[data-titulo-del-paso]").textContent ?? "";
}

/** El texto de la región que lee los errores en voz alta. */
function avisos(raiz: ParentNode): string {
  return [...raiz.querySelectorAll("[aria-live]")].map((region) => region.textContent ?? "").join(" ").trim();
}

async function paraSiguiente(raiz: HTMLElement): Promise<void> {
  await tocar(boton(raiz, T.navegacion.siguiente));
}

/** Contesta nombre, marca y colores de una persona y deja el botón final a la vista. */
async function llegarAlFinal(raiz: HTMLElement, { colores = ["rosa"], oscuro = false }: { colores?: string[]; oscuro?: boolean } = {}): Promise<void> {
  await escribir(el<HTMLInputElement>(raiz, "input[name=nombre]"), "  Lucía Benítez ");
  await paraSiguiente(raiz);
  await escribir(el<HTMLInputElement>(raiz, "input[name=marca]"), "Aromas del Pilcomayo");
  await paraSiguiente(raiz);
  for (const color of colores) await tocar(el(raiz, `input[name=colores][value=${color}]`));
  if (oscuro) await tocar(el(raiz, "input[name=prefiereOscuro]"));
}

async function conPreguntas(
  propiedades: { rubro?: ClaveMoldeGenerico; periodicidad?: "mensual" | "anual"; cupon?: string; d?: Dobles; opciones?: OpcionesDelAlta } = {},
) {
  const d = propiedades.d ?? dobles();
  const { rubro, periodicidad, cupon } = propiedades;
  const raiz = await montar(
    <Preguntas
      opciones={propiedades.opciones ?? OPCIONES}
      parametros={{ plan: "generico", ...(rubro ? { rubro } : {}), ...(periodicidad ? { periodicidad } : {}), ...(cupon ? { cupon } : {}) }}
      dependencias={d.dependencias}
    />,
  );
  await esperar();
  return { raiz, d };
}

describe("el arranque", () => {
  it("con el rubro en la dirección arranca en el nombre, sin la pregunta del rubro", async () => {
    const { raiz } = await conPreguntas({ rubro: "perfumes" });

    expect(tituloDelPaso(raiz)).toBe(T.pasos.nombre.pregunta);
    expect(raiz.querySelector("input[name=rubro]")).toBeNull();
  });

  it("sin rubro arranca en el rubro, con los abiertos del CMS y su línea de ayuda", async () => {
    const { raiz } = await conPreguntas();

    expect(tituloDelPaso(raiz)).toBe(T.pasos.rubro.pregunta);
    const opciones = [...raiz.querySelectorAll("input[name=rubro]")] as HTMLInputElement[];
    expect(opciones.map((opcion) => opcion.value)).toEqual(["marcaPersonal", "perfumes"]);
    expect(raiz.textContent).toContain("Marca personal");
    expect(raiz.textContent).toContain(T.pasos.rubro.ayuda.perfumes);
  });

  it("el alta ofrece Marca personal, Comercio y Perfumería, en ese orden", async () => {
    // Las etiquetas son las que manda el CMS (`NOMBRES_DE_LOS_RUBROS`); el orden, el del alta, que la ruta de opciones respeta.
    const etiquetas: Record<ClaveMoldeGenerico, string> = { marcaPersonal: "Marca personal", comercios: "Comercio", perfumes: "Perfumería" };
    const opciones: OpcionesDelAlta = { ...OPCIONES, rubros: ORDEN_DE_LOS_RUBROS.map((clave) => ({ clave, etiqueta: etiquetas[clave] })) };
    const { raiz } = await conPreguntas({ opciones });

    const rotulos = [...raiz.querySelectorAll<HTMLInputElement>("input[name=rubro]")].map((opcion) => opcion.closest("label")?.querySelector("span > span")?.textContent);
    expect(rotulos).toEqual(["Marca personal", "Comercio", "Perfumería"]);
    expect([...raiz.querySelectorAll<HTMLInputElement>("input[name=rubro]")].map((opcion) => opcion.value)).toEqual(["marcaPersonal", "comercios", "perfumes"]);
    expect(raiz.textContent).toContain(T.pasos.rubro.ayuda.comercios);
  });

  it("no le roba el foco a la página al cargar", async () => {
    await conPreguntas();

    expect(document.activeElement === document.body).toBe(true);
  });

  it("pide el desafío al montarse, antes de que la persona conteste nada, y lo resuelve con la dificultad que dijo el CMS", async () => {
    const { d } = await conPreguntas();

    expect(d.pedirDesafio).toHaveBeenCalledTimes(1);
    expect(d.resolver).toHaveBeenCalledTimes(1);
    expect(d.resolver.mock.calls[0]?.slice(0, 2)).toEqual(["desafio.firmado", 16]);
  });
});

describe("antes de que cargue el script", () => {
  it("el formulario se manda con POST: un envío nativo no pone lo contestado en la dirección", async () => {
    const { raiz } = await conPreguntas();

    expect(el(raiz, "form").getAttribute("method")).toBe("post");
  });
});

describe("la accesibilidad", () => {
  it("cada paso es un fieldset con su legend, y el título del paso está dentro de la legend", async () => {
    const { raiz } = await conPreguntas();

    const conjunto = el(raiz, "fieldset");
    expect(conjunto.firstElementChild?.tagName).toBe("LEGEND");
    expect(el(conjunto, "legend [data-titulo-del-paso]").textContent).toBe(T.pasos.rubro.pregunta);
    expect(raiz.querySelectorAll("fieldset")).toHaveLength(1);
  });

  it("al pasar de paso el foco va al título del paso nuevo", async () => {
    const { raiz } = await conPreguntas({ rubro: "perfumes" });

    await escribir(el<HTMLInputElement>(raiz, "input[name=nombre]"), "Lucía Benítez");
    await paraSiguiente(raiz);

    expect(tituloDelPaso(raiz)).toBe(T.pasos.marca.pregunta);
    expect(document.activeElement).toBe(el(raiz, "[data-titulo-del-paso]"));
    expect(el(raiz, "[data-titulo-del-paso]").getAttribute("tabindex")).toBe("-1");
  });

  it("al volver, el foco va al título del paso anterior y lo contestado sigue ahí", async () => {
    const { raiz } = await conPreguntas({ rubro: "perfumes" });
    await escribir(el<HTMLInputElement>(raiz, "input[name=nombre]"), "Lucía Benítez");
    await paraSiguiente(raiz);

    await tocar(boton(raiz, T.navegacion.volver));

    expect(document.activeElement).toBe(el(raiz, "[data-titulo-del-paso]"));
    expect(tituloDelPaso(raiz)).toBe(T.pasos.nombre.pregunta);
    expect(el<HTMLInputElement>(raiz, "input[name=nombre]").value).toBe("Lucía Benítez");
  });

  it("los errores se leen con aria-live y el campo queda marcado con aria-invalid y enfocado", async () => {
    const { raiz } = await conPreguntas({ rubro: "perfumes" });

    await paraSiguiente(raiz);

    expect(avisos(raiz)).toBe(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.nombre);
    const campo = el<HTMLInputElement>(raiz, "input[name=nombre]");
    expect(campo.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(campo);
    const regiones = campo.getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(regiones.some((id) => document.getElementById(id)?.getAttribute("aria-live") === "polite")).toBe(true);
  });

  it("el error de un paso se va al corregir y no aparece en el siguiente", async () => {
    const { raiz } = await conPreguntas({ rubro: "perfumes" });
    await paraSiguiente(raiz);

    await escribir(el<HTMLInputElement>(raiz, "input[name=nombre]"), "Lucía Benítez");
    await paraSiguiente(raiz);

    expect(avisos(raiz)).toBe("");
    expect(el<HTMLInputElement>(raiz, "input[name=marca]").getAttribute("aria-invalid")).not.toBe("true");
  });

  it("sin elegir rubro no avanza y lo dice, con el foco en la primera opción", async () => {
    const { raiz } = await conPreguntas();

    await paraSiguiente(raiz);

    expect(avisos(raiz)).toBe(T.errores.elegirRubro);
    expect(tituloDelPaso(raiz)).toBe(T.pasos.rubro.pregunta);
    expect(document.activeElement).toBe(el(raiz, "input[name=rubro]"));
  });

  it("el nombre y la marca llevan sus autocomplete, y todos los campos su label", async () => {
    const { raiz } = await conPreguntas({ rubro: "perfumes" });
    const nombre = el<HTMLInputElement>(raiz, "input[name=nombre]");

    expect(nombre.getAttribute("autocomplete")).toBe("name");
    expect(document.querySelector(`label[for="${nombre.id}"]`)?.textContent).toBe(T.pasos.nombre.etiqueta);
  });

  it("la barra de avance nombra los pasos que quedan y marca el actual", async () => {
    const { raiz } = await conPreguntas({ rubro: "perfumes" });

    const pasos = [...el(raiz, `ol[aria-label="${T.avance}"]`).querySelectorAll("li")];
    expect(pasos.map((paso) => paso.textContent)).toEqual([T.pasos.nombre.nombre, T.pasos.marca.nombre, T.pasos.colores.nombre]);
    expect(pasos.map((paso) => paso.getAttribute("aria-current"))).toEqual(["step", null, null]);
  });
});

describe("la trampa", () => {
  it("el campo trampa no está en el orden del teclado ni para el lector de pantalla, y no es un campo del recorrido", async () => {
    const { raiz } = await conPreguntas({ rubro: "perfumes" });

    const trampa = el<HTMLInputElement>(raiz, "input[name=sitioWeb]");
    expect(trampa.getAttribute("tabindex")).toBe("-1");
    expect(trampa.closest("[aria-hidden=true]")).not.toBeNull();
    expect(trampa.getAttribute("autocomplete")).toBe("off");
    expect(trampa.value).toBe("");
  });

  it("lo que se escribe en la trampa viaja con el pedido, para que el CMS rechace", async () => {
    const { raiz, d } = await conPreguntas({ rubro: "perfumes" });
    await escribir(el<HTMLInputElement>(raiz, "input[name=sitioWeb]"), "https://spam.example");
    await llegarAlFinal(raiz);
    d.terminarLaPrueba();
    await esperar();

    await tocar(boton(raiz, T.navegacion.crear));

    expect(d.crearAlta.mock.calls[0]?.[0].sitioWeb).toBe("https://spam.example");
  });
});

describe("los colores", () => {
  it("se eligen hasta tres: el cuarto no entra y lo dice", async () => {
    const { raiz } = await conPreguntas({ rubro: "perfumes" });
    await llegarAlFinal(raiz, { colores: ["rosa", "rojo", "naranja"] });

    await tocar(el(raiz, "input[name=colores][value=verde]"));

    const marcados = [...raiz.querySelectorAll<HTMLInputElement>("input[name=colores]:checked")].map((campo) => campo.value);
    expect(marcados).toEqual(["rosa", "rojo", "naranja"]);
    expect(avisos(raiz)).toBe(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.colores);
  });

  it("las nueve muestras salen del CMS, con su etiqueta", async () => {
    const { raiz } = await conPreguntas({ rubro: "perfumes" });
    await llegarAlFinal(raiz, { colores: [] });

    const colores = [...raiz.querySelectorAll<HTMLInputElement>("input[name=colores]")].map((campo) => campo.value);
    expect(colores).toEqual(OPCIONES.colores.map(({ clave }) => clave));
    expect(raiz.textContent).toContain("Celeste");
  });
});

describe("la marca", () => {
  it("en marca personal «Uso mi nombre» deja la marca igual al nombre", async () => {
    const { raiz } = await conPreguntas({ rubro: "marcaPersonal" });
    await escribir(el<HTMLInputElement>(raiz, "input[name=nombre]"), "Lucía Benítez");
    await paraSiguiente(raiz);

    await tocar(boton(raiz, T.pasos.marca.usarMiNombre));

    expect(el<HTMLInputElement>(raiz, "input[name=marca]").value).toBe("Lucía Benítez");
  });

  it("en perfumes no se ofrece: la marca es otra cosa que el nombre", async () => {
    const { raiz } = await conPreguntas({ rubro: "perfumes" });
    await escribir(el<HTMLInputElement>(raiz, "input[name=nombre]"), "Lucía Benítez");
    await paraSiguiente(raiz);

    expect([...raiz.querySelectorAll("button")].some((candidato) => candidato.textContent === T.pasos.marca.usarMiNombre)).toBe(false);
  });

  it("en comercios el paso de la marca no ofrece «Uso mi nombre»", async () => {
    const { raiz } = await conPreguntas({ rubro: "comercios" });
    await escribir(el<HTMLInputElement>(raiz, "input[name=nombre]"), "Lucía Benítez");
    await paraSiguiente(raiz);

    expect(tituloDelPaso(raiz)).toBe(T.pasos.marca.pregunta);
    expect([...raiz.querySelectorAll("button")].some((candidato) => candidato.textContent === T.pasos.marca.usarMiNombre)).toBe(false);
    expect(el<HTMLInputElement>(raiz, "input[name=marca]").placeholder).toBe(T.pasos.marca.ejemplo.comercios);
  });
});

describe("el envío", () => {
  it("el desafío se resuelve mientras contesta y el botón espera si no terminó", async () => {
    const { raiz, d } = await conPreguntas({ rubro: "perfumes" });
    await llegarAlFinal(raiz);

    // La prueba todavía se busca: el botón lo dice y apretarlo no manda nada.
    expect(boton(raiz, T.navegacion.esperando)).toBeDefined();
    await tocar(boton(raiz, T.navegacion.esperando));
    expect(d.crearAlta).not.toHaveBeenCalled();

    // Cuando llega, lo que estaba pedido sale solo.
    d.terminarLaPrueba("98765");
    await esperar();

    expect(d.crearAlta).toHaveBeenCalledTimes(1);
  });

  it("con la prueba lista el botón dice lo que hace y manda las cuatro respuestas, la solución y la trampa, y nada más", async () => {
    const { raiz, d } = await conPreguntas({ rubro: "marcaPersonal" });
    await llegarAlFinal(raiz, { colores: ["rosa", "azul"], oscuro: true });
    d.terminarLaPrueba("98765");
    await esperar();

    await tocar(boton(raiz, T.navegacion.crear));

    const esperado: PedidoDeAlta = {
      rubro: "marcaPersonal",
      nombre: "Lucía Benítez",
      marca: "Aromas del Pilcomayo",
      colores: ["rosa", "azul"],
      prefiereOscuro: true,
      desafio: "desafio.firmado",
      solucion: "98765",
      sitioWeb: "",
    };
    expect(d.crearAlta).toHaveBeenCalledWith(esperado);
    // El alta pública nunca junta WhatsApp, correo ni nada que no sea de las cuatro preguntas.
    expect(Object.keys(d.crearAlta.mock.calls[0]![0]).sort()).toEqual(Object.keys(esperado).sort());
  });

  it("al crear lleva a /alta/abrir/<clave>, con la periodicidad y el cupón que traía", async () => {
    const { raiz, d } = await conPreguntas({ rubro: "perfumes", periodicidad: "anual", cupon: "BIENVENIDA" });
    await llegarAlFinal(raiz);
    d.terminarLaPrueba();
    await esperar();

    await tocar(boton(raiz, T.navegacion.crear));

    expect(d.navegar).toHaveBeenCalledWith(`/alta/abrir/${CLAVE}?periodicidad=anual&cupon=BIENVENIDA`);
  });

  it("mientras se crea no se puede mandar dos veces", async () => {
    const { raiz, d } = await conPreguntas({ rubro: "perfumes" });
    d.crearAlta.mockImplementation(() => new Promise(() => {}));
    await llegarAlFinal(raiz);
    d.terminarLaPrueba();
    await esperar();

    await tocar(boton(raiz, T.navegacion.crear));
    await tocar(boton(raiz, T.navegacion.creando));

    expect(d.crearAlta).toHaveBeenCalledTimes(1);
  });

  it("no manda la solución antes de que pasen los segundos que pide el CMS", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const d = dobles({ esperaMinimaMs: 3_200 });
    const { raiz } = await conPreguntas({ rubro: "perfumes", d });
    await llegarAlFinal(raiz);
    d.terminarLaPrueba();
    await esperar();
    await tocar(boton(raiz, T.navegacion.esperando));
    expect(d.crearAlta).not.toHaveBeenCalled();

    const { act } = await import("react");
    // Un poco menos de lo que pide el CMS: la solución ya está, pero todavía no se manda.
    await act(async () => vi.advanceTimersByTimeAsync(3_100));
    expect(d.crearAlta).not.toHaveBeenCalled();

    await act(async () => vi.advanceTimersByTimeAsync(200));

    expect(d.crearAlta).toHaveBeenCalledTimes(1);
  });

  it("si el worker no puede, al tocar el botón lo dice, no manda nada y busca una prueba nueva", async () => {
    const d = dobles();
    d.resolver.mockRejectedValueOnce(new Error("sin workers"));
    const { raiz } = await conPreguntas({ rubro: "perfumes", d });
    await llegarAlFinal(raiz);
    await esperar();

    await tocar(boton(raiz, T.navegacion.crear));

    expect(avisos(raiz)).toBe(T.errores.pruebaFallo);
    expect(d.crearAlta).not.toHaveBeenCalled();
    expect(d.pedirDesafio).toHaveBeenCalledTimes(2);
  });
});

describe("lo que rechaza el CMS", () => {
  async function conErrorAlCrear(error: unknown) {
    const { raiz, d } = await conPreguntas({ rubro: "perfumes" });
    d.crearAlta.mockRejectedValueOnce(error);
    await llegarAlFinal(raiz);
    d.terminarLaPrueba();
    await esperar();
    await tocar(boton(raiz, T.navegacion.crear));
    await esperar();
    return { raiz, d };
  }

  it("un rechazo anti-bots (400) se muestra con el texto del CMS, no navega y pide un desafío nuevo", async () => {
    const mensaje = "No pudimos crear tu vista previa. Probá de nuevo en un rato.";
    const { raiz, d } = await conErrorAlCrear(new ErrorCms(400, mensaje));

    expect(avisos(raiz)).toBe(mensaje);
    expect(d.navegar).not.toHaveBeenCalled();
    // Cada desafío vale una vez: el que se mandó ya no sirve.
    expect(d.pedirDesafio).toHaveBeenCalledTimes(2);
  });

  it("un campo que el CMS no acepta devuelve a su paso, con el mensaje y el foco", async () => {
    const { raiz } = await conErrorAlCrear(new ErrorCms(400, MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.nombre));

    expect(tituloDelPaso(raiz)).toBe(T.pasos.nombre.pregunta);
    expect(avisos(raiz)).toBe(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.nombre);
    expect(document.activeElement).toBe(el(raiz, "input[name=nombre]"));
  });

  it("el alta cerrada (403) pasa a la consulta del plan genérico, con lo contestado ya escrito", async () => {
    const { raiz } = await conErrorAlCrear(new ErrorCms(403, T.consulta.sinLugar));

    const formulario = el(raiz, "form[data-consulta]");
    expect(formulario.getAttribute("data-plan")).toBe("generico");
    expect(raiz.textContent).toContain(T.consulta.sinLugar);
    // El botón que tenía el foco desapareció: el foco va al título de la consulta y el aviso se anuncia en una región de estado.
    const titulo = el(formulario, "[data-titulo-del-paso]");
    expect(document.activeElement).toBe(titulo);
    expect(titulo.getAttribute("tabindex")).toBe("-1");
    expect(el(raiz, "[role=status]").textContent).toBe(T.consulta.sinLugar);
    expect(el<HTMLInputElement>(raiz, "input[name=nombre]").value).toBe("Lucía Benítez");
    expect(el<HTMLInputElement>(raiz, "input[name=marca]").value).toBe("Aromas del Pilcomayo");
  });

  it("el tope total (429 sin Retry-After) también pasa a la consulta", async () => {
    const { raiz } = await conErrorAlCrear(new ErrorCms(429, T.consulta.sinLugar));

    expect(raiz.querySelector("form[data-consulta]")).not.toBeNull();
  });

  it("el límite por minuto (429 con Retry-After) dice cuánto esperar y se queda en el paso", async () => {
    const { raiz } = await conErrorAlCrear(new ErrorCms(429, "Demasiadas solicitudes", 20));

    expect(avisos(raiz)).toBe(T.errores.demasiadas.replace("{segundos}", "20"));
    expect(raiz.querySelector("form[data-consulta]")).toBeNull();
  });

  it("un 500 dice el texto de la aplicación, no el del servidor", async () => {
    const { raiz } = await conErrorAlCrear(new ErrorCms(500, "Error interno secreto"));

    expect(avisos(raiz)).toBe(T.errores.general);
    expect(raiz.textContent).not.toContain("secreto");
  });
});
