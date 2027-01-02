import type { Field } from "payload";
import { describe, expect, it } from "vitest";
import { Productos } from "@/collections/Productos";
import { elegirTexto, textoDeLaFila, type OpcionesDelTexto } from "@/panel/textoSegunElMolde";
import { obligatoriosDelPanel, textosDelPanel } from "../../soporte/panelSegunElMolde";
import { PALABRAS_DE_PERFUME } from "../../soporte/palabrasDePerfume";

/**
 * El panel de un producto según el molde del sitio de su cliente (tarea 2 del molde de comercios, diseño 5.2 y 5.3; DP4 y DP5). El
 * molde lo lee el panel del campo virtual `moldeDelCliente`: en perfumes, en decants y sin molde (Axs en su propio espacio) el panel
 * dice exactamente lo de siempre; en comercios no aparece ningún dato de perfume, la casa se llama Marca y las presentaciones,
 * Opciones. Es presentación: lo que se guarda lo juzga el servidor con el molde leído de la base.
 */

const CAMPOS = Productos.fields as Field[];

/**
 * Los rótulos, descripciones, nombres de las filas y opciones del panel del producto en `1fbd254` (antes del molde de comercios), en
 * orden: los saca `textosDelPanel` del código de entonces.
 */
const TEXTOS_DE_SIEMPRE = [
  "Nombre",
  "Casa",
  "La marca del perfume.",
  "Descripción",
  "Notas simples",
  "Nota",
  "Notas simples",
  "Nota",
  "Hasta tres notas, como «ciruela» o «cacao». Se ven en la tarjeta y arriba en la ficha.",
  "Nota",
  "Notas",
  "Separalas con comas, por ejemplo «Manzana, Canela, Bergamota». La ficha las muestra una por una.",
  "De salida",
  "De corazón",
  "De fondo",
  "Para cuándo",
  "Momento",
  "Día",
  "Noche",
  "Estación",
  "Para «todo el año», marcá las cuatro.",
  "Primavera",
  "Verano",
  "Otoño",
  "Invierno",
  "Frase",
  "Cómo lo dicen ustedes, por ejemplo «Día · oficina». Si está, la ficha la muestra en lugar de la frase armada.",
  "Presentaciones",
  "Presentación",
  "Presentaciones",
  "Presentación",
  "Etiqueta",
  "Por ejemplo, «100 ml» o «Decant 10 ml».",
  "Precio",
  "Monto en pesos",
  "Sin centavos. Si lo dejás vacío, el sitio dice que es a consultar.",
  "Es un precio «desde»",
  "Precio de promoción",
  "Opcional. Sin centavos. Tiene que ser menor que el precio.",
  "La promoción vence el",
  "Se ve hasta el final de ese día. Sin fecha, la promoción vale hasta que la quites.",
  "Foto",
  "Foto nueva o una ya cargada en la biblioteca. Formatos: JPG, PNG, WebP o AVIF.",
  "Foto del decant",
  "El decant solo o junto al frasco. Se ve en la ficha, al lado de la foto 1, y al pasar el puntero por la tarjeta.",
  "Foto de prueba",
  "La foto del decant junto a la botella de la que sale.",
  "Género",
  "Sin este dato, el perfume no aparece al filtrar por género.",
  "Femenino",
  "Masculino",
  "Unisex",
  "Familia olfativa",
  "Sin este dato, el perfume no aparece al filtrar por familia.",
  "Floral",
  "Frutal",
  "Cítrica",
  "Amaderada",
  "Oriental",
  "Gourmand",
  "Aromática",
  "Acuática",
  "Chipre",
  "Activo",
  "Desmarcalo para sacarlo del sitio sin borrarlo.",
  "Cliente",
  "Cliente al que pertenece este producto.",
];

/** Los campos con la marca de obligatorio en `1fbd254`: los `required` de entonces. */
const OBLIGATORIOS_DE_SIEMPRE = ["nombre", "casa", "notasSimples.nota", "presentaciones", "presentaciones.etiqueta"];

/** Los moldes en que el panel dice lo de siempre: los dos con datos de perfume y ninguno (Axs creando desde su espacio). */
const COMO_SIEMPRE = ["perfumes", "decants", undefined] as const;

const CASA: OpcionesDelTexto = {
  campoDelMolde: "moldeDelCliente",
  como: "rotulo",
  conDatosDePerfume: "Casa",
  sinDatosDePerfume: "Marca",
  obligatorioConDatosDePerfume: true,
};

describe("elegirTexto", () => {
  it("con un molde con datos de perfume, sin molde o con uno que no existe, elige el texto de siempre", () => {
    for (const molde of ["perfumes", "decants", "marcaPersonal", undefined, null, "", "otro"]) {
      expect(elegirTexto(CASA, molde), String(molde)).toBe("Casa");
    }
  });

  it("con un molde sin datos de perfume, el otro", () => {
    expect(elegirTexto(CASA, "comercios")).toBe("Marca");
  });
});

describe("el panel de un producto", () => {
  it("el panel de un producto de perfumes dice lo de siempre, también en decants y sin molde", () => {
    for (const molde of COMO_SIEMPRE) {
      expect(textosDelPanel(CAMPOS, { moldeDelCliente: molde }), String(molde)).toEqual(TEXTOS_DE_SIEMPRE);
    }
  });

  it("el panel de perfumes y decants marca la casa y la etiqueta como obligatorias, como siempre", () => {
    for (const molde of COMO_SIEMPRE) {
      expect(obligatoriosDelPanel(CAMPOS, { moldeDelCliente: molde }), String(molde)).toEqual(OBLIGATORIOS_DE_SIEMPRE);
    }
  });

  it("el panel de un producto de comercios no dice ninguna palabra de perfume", () => {
    const textos = textosDelPanel(CAMPOS, { moldeDelCliente: "comercios" });

    expect(textos.filter((texto) => PALABRAS_DE_PERFUME.test(texto))).toEqual([]);
    // Ni los rótulos de los datos que solo tiene un perfume.
    for (const rotulo of ["Notas simples", "Notas", "Para cuándo", "Foto del decant", "Foto de prueba", "Género", "Familia olfativa", "Número de botella"]) {
      expect(textos, rotulo).not.toContain(rotulo);
    }
  });

  it("en comercios la casa se llama Marca y las presentaciones, Opciones", () => {
    const textos = textosDelPanel(CAMPOS, { moldeDelCliente: "comercios" });

    expect(textos).toEqual(expect.arrayContaining(["Marca", "La marca del producto. Puede quedar vacía.", "Opciones", "Opción", "Nombre"]));
    expect(textos).toContain("Por ejemplo, «Talle M» o «Corte y barba». Con una sola opción puede quedar vacío.");
    for (const deSiempre of ["Casa", "La marca del perfume.", "Etiqueta", "Por ejemplo, «100 ml» o «Decant 10 ml»."]) {
      expect(textos, deSiempre).not.toContain(deSiempre);
    }
    // Las filas se llaman «Opción 01», «Opción 02»; en perfumes, como siempre, «Presentación 01».
    const fila = opcionesDeLaFila();
    expect([0, 1].map((indice) => textoDeLaFila(elegirTexto(fila, "comercios"), indice))).toEqual(["Opción 01", "Opción 02"]);
    expect(textoDeLaFila(elegirTexto(fila, "perfumes"), 0)).toBe("Presentación 01");
    // Sin la marca de obligatorio en la marca ni en el nombre de la opción: pueden quedar vacíos.
    expect(obligatoriosDelPanel(CAMPOS, { moldeDelCliente: "comercios" })).toEqual(["nombre", "presentaciones"]);
  });

  it("la categoría solo se ve en comercios", () => {
    expect(textosDelPanel(CAMPOS, { moldeDelCliente: "comercios" })).toEqual(
      expect.arrayContaining(["Categoría", "Por ejemplo, «Remeras», «Calzado» o «Cortes». Sirve para filtrar el catálogo."]),
    );
    for (const molde of COMO_SIEMPRE) {
      expect(textosDelPanel(CAMPOS, { moldeDelCliente: molde }), String(molde)).not.toContain("Categoría");
    }
  });

  it("el molde del cliente es un campo virtual y oculto: no se guarda ni se ve", () => {
    const campo = CAMPOS.find((candidato) => "name" in candidato && candidato.name === "moldeDelCliente");

    expect(campo).toMatchObject({ type: "text", virtual: true, admin: { hidden: true } });
  });
});

/** Las opciones del nombre de cada fila de `presentaciones`. */
function opcionesDeLaFila(): OpcionesDelTexto {
  const presentaciones = CAMPOS.find((campo) => "name" in campo && campo.name === "presentaciones");
  const fila = (presentaciones?.admin as { components?: { RowLabel?: { clientProps?: { opciones?: OpcionesDelTexto } } } } | undefined)?.components?.RowLabel;
  if (fila?.clientProps?.opciones === undefined) throw new Error("presentaciones no nombra sus filas según el molde");
  return fila.clientProps.opciones;
}
