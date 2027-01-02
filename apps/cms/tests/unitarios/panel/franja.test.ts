import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ESTADOS_DE_SUSCRIPCION } from "@/cobros/dominio/estados";
import { ESTADOS_CON_FRANJA, TEXTOS_INICIALES_DE_LA_FRANJA } from "@/cobros/textos";
import { franjaDe } from "@/panel/datos/suscripcion";
import { RUTA_DE_SUSCRIPCION } from "@/panel/rutas";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";

/**
 * La franja de cobros del espacio de un cliente (diseño de suscripciones y cobros, sección 11): sale en `enGracia`, `pausada` y `vencida`,
 * con el texto del parámetro de ese estado, y a quien no ve los cobros le dice solo que avise a quien administra. `franjaDe` es pura:
 * recibe los textos de los parámetros.
 */

const TEXTOS_DE_AXS = { enGracia: "Hola: tu pago de marzo no entró.", pausada: "Tu sitio quedó pausado.", vencida: "Tu suscripción venció." } as const;

describe("franjaDe", () => {
  it.each(ESTADOS_CON_FRANJA)("la franja sale en gracia, pausada y vencida con el texto del parámetro (%s)", (estado) => {
    expect(franjaDe(estado, true, TEXTOS_DE_AXS)).toEqual({
      texto: TEXTOS_DE_AXS[estado],
      accion: { etiqueta: TEXTOS_DEL_PANEL.axs.franja.accion, ruta: RUTA_DE_SUSCRIPCION },
    });
    expect(franjaDe(estado, true, TEXTOS_INICIALES_DE_LA_FRANJA)?.texto).toBe(TEXTOS_INICIALES_DE_LA_FRANJA[estado]);
  });

  it.each(ESTADOS_DE_SUSCRIPCION.filter((estado) => !(ESTADOS_CON_FRANJA as readonly string[]).includes(estado)))("en %s no hay franja", (estado) => {
    expect(franjaDe(estado, true, TEXTOS_DE_AXS)).toBeNull();
    expect(franjaDe(estado, false, TEXTOS_DE_AXS)).toBeNull();
  });

  it.each(ESTADOS_CON_FRANJA)("sin cobros.ver la franja dice solo que avise a quien administra (%s)", (estado) => {
    expect(franjaDe(estado, false, TEXTOS_DE_AXS)).toEqual({ texto: "Hay un tema con el pago del sitio. Avisale a quien lo administra.", accion: null });
  });
});

/** Los archivos de la pantalla de la suscripción, de la franja y de los cobros de Axs: ninguno escribe un texto que ve la persona. */
const COMPONENTES = [
  "src/panel/vistas/Suscripcion.tsx",
  "src/panel/componentes/FranjaDeCobros.tsx",
  "src/panel/componentes/AccionDePago.tsx",
  "src/panel/componentes/YaTransferi.tsx",
  // El panel de Axs para los cobros (tarea 22).
  "src/panel/vistas/Cobros.tsx",
  "src/panel/vistas/FichaDeSuscripcion.tsx",
  "src/panel/vistas/ParaRevisar.tsx",
  "src/panel/vistas/AccionesDeCobros.tsx",
  "src/panel/componentes/AccionDeAxs.tsx",
];

/** Cadenas que no son texto para una persona: los nombres de cabeceras HTTP. */
const QUE_NO_SON_TEXTO = new Set(["Content-Type"]);

/** El código sin comentarios ni importaciones (las rutas de los módulos no son texto). */
function sinComentarios(fuente: string): string {
  return fuente
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1")
    .replace(/^import [^;]*;$/gm, "");
}

/** El texto entre etiquetas de JSX (`<p>Pagar</p>`) y las cadenas que parecen frases (con mayúsculas o tildes). */
function textosEscritos(fuente: string): string[] {
  const codigo = sinComentarios(fuente);
  const entreEtiquetas = [...codigo.matchAll(/>([^<>{}]*\p{L}[^<>{}]*)</gu)].map(([, texto]) => texto!.trim())
    // `): Promise<…>` o `=> a < b` no son texto de JSX: el texto de una etiqueta no empieza con un signo de código.
    .filter((texto) => texto !== "" && !/^[)\]};:,|&=]/.test(texto));
  const cadenas = [...codigo.matchAll(/(["'`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)]
    // Lo que va entre `${}` es código; un identificador en camelCase (`"enGracia"`) no es una frase.
    .map(([, , texto]) => texto!.replace(/\$\{[^}]*\}+\)*/g, ""))
    .filter((texto) => !/^[a-z]+(?:[A-Z][a-z0-9]*)+$/.test(texto))
    .filter((texto) => /\p{Ll}/u.test(texto) && /[\p{Lu}áéíóúñüÁÉÍÓÚÑ¿¡]/u.test(texto) && !QUE_NO_SON_TEXTO.has(texto));
  return [...entreEtiquetas, ...cadenas];
}

describe("los textos de la suscripción y de la franja", () => {
  it.each(COMPONENTES)("ningún texto sale escrito en el componente (%s)", (archivo) => {
    const fuente = readFileSync(path.resolve(import.meta.dirname, "../../..", archivo), "utf8");

    expect(textosEscritos(fuente)).toEqual([]);
  });

  it("la búsqueda de textos escritos encuentra un texto entre etiquetas y uno en un atributo", () => {
    expect(textosEscritos(`<p className="axs-x">Pagar ahora</p>`)).toEqual(["Pagar ahora"]);
    expect(textosEscritos(`<h2 className="axs-x">\n  Cobros del cliente\n</h2>`)).toEqual(["Cobros del cliente"]);
    expect(textosEscritos(`<button aria-label="Cerrar la franja" />`)).toEqual(["Cerrar la franja"]);
    expect(textosEscritos("const texto = `${base}, ${otro}`;")).toEqual([]);
    expect(textosEscritos("const t = `Pagado el ${fecha}`;")).toEqual(["Pagado el "]);
    expect(textosEscritos(`<p className="axs-x">{TEXTOS.pagar}</p>`)).toEqual([]);
  });
});
