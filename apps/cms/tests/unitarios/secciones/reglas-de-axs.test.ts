import { describe, expect, it } from "vitest";
import { MOLDES } from "@axs/cms-client";
import { Sitios } from "@/collections/Sitios";
import { BLOQUES } from "@/secciones/bloques";
import { incumplimientosDeCadaGuardado } from "@/secciones/reglas/cadaGuardado";
import type { ContextoDePublicacion } from "@/secciones/reglas/contexto";
import { incumplimientosDePublicacion } from "@/secciones/reglas/publicacion";
import { incumplimientosDeLosCasos, reglasDeAxsAlGuardar } from "@/secciones/reglas/axs";
import { avisosDeVistaPrevia } from "@/secciones/vistaPrevia/avisos";
import { documentoDeSabrina } from "../../soporte/documentoDeSabrina";
import { FAQ, PROPOSITO, aMedida, cierre, legales, lujo, panel, planes, portada, rubros } from "../../soporte/seccionesDeAxs";
import { sinLaRegla } from "../../soporte/sinLaRegla";
import type { Seccion } from "../../soporte/guardadoDeSitios";

/**
 * Las reglas del sitio de Axs (sección 13 del diseño del sitio de Axs): las de cada guardado (las marcas de cada texto, lo que va una sola vez
 * y las paletas de las muestras) y las de publicación (los dos planes, los dos documentos, la aclaración de un ejemplo inventado y las
 * familias del inicio). Son funciones puras sobre el documento: la API y los hooks se prueban en `integracion/publicar-sitio-de-axs`.
 */

const FOTO = 1;
const SIN_CONTEXTO: ContextoDePublicacion = { lugares: null, plantilla: null, generacion: null };
const CONTACTO: Seccion = { blockType: "contacto", variante: "formulario", visible: true };

type Documento = { molde: string; paleta: string; nombre: string; clienta: number; estiloDeAnimacion: string; secciones: Seccion[] };

/** Un sitio de Axs que cumple todo: la portada, el propósito, los rubros, los planes, las preguntas, el cierre y los legales. */
function documento(secciones: Seccion[] = [portada(FOTO), PROPOSITO, rubros(FOTO), planes(), FAQ, cierre(), legales()]): Documento {
  return { molde: "axs", paleta: "axsDia", nombre: "Axs", clienta: 1, estiloDeAnimacion: "suave", secciones: structuredClone(secciones) };
}

const alGuardar = (datos: Record<string, unknown>) => sinLaRegla(reglasDeAxsAlGuardar(datos));
const alPublicar = (datos: Record<string, unknown>) => sinLaRegla(incumplimientosDePublicacion(datos, MOLDES.axs, SIN_CONTEXTO));
const enCadaGuardado = (datos: Record<string, unknown>) => sinLaRegla(incumplimientosDeCadaGuardado(datos, Sitios.fields, BLOQUES));

/** La lista de adentro de una sección, para cambiarla en el documento. */
function lista(seccion: Seccion, campo: string): Seccion[] {
  return seccion[campo] as Seccion[];
}

function laSeccion(datos: Documento, tipo: string): Seccion {
  const encontrada = datos.secciones.find((seccion) => seccion["blockType"] === tipo);
  if (!encontrada) throw new Error(`El documento de prueba no tiene ${tipo}`);
  return encontrada;
}

const lugarDe = (datos: Documento, tipo: string) => datos.secciones.findIndex((seccion) => seccion["blockType"] === tipo);

describe("el sitio de Axs de partida", () => {
  it("cumple todas las reglas", () => {
    expect(alGuardar(documento())).toEqual([]);
    expect(enCadaGuardado(documento())).toEqual([]);
    expect(alPublicar(documento())).toEqual([]);
  });
});

describe("las marcas de cada texto, en cada guardado", () => {
  it("una marca de otro campo se rechaza", () => {
    const datos = documento();
    lista(laSeccion(datos, "axsRubros"), "rubros")[0]!["textoDeLugares"] = "Hasta {monto} secciones a la vez.";

    expect(alGuardar(datos)).toEqual([
      { ruta: `secciones.${lugarDe(datos, "axsRubros")}.rubros.0.textoDeLugares`, mensaje: "La marca {monto} no existe en este texto. Se puede usar {lugares}." },
    ]);
  });

  it("una marca inventada se rechaza, y el mensaje dice las que sí se pueden usar", () => {
    const datos = documento();
    (laSeccion(datos, "axsPlanes")["textos"] as Seccion)["conPagoInicial"] = "Pago inicial de {importe}, en hasta {cuotas} cuotas.";

    expect(alGuardar(datos)).toEqual([
      { ruta: `secciones.${lugarDe(datos, "axsPlanes")}.textos.conPagoInicial`, mensaje: "La marca {importe} no existe en este texto. Se puede usar {monto} y {cuotas}." },
    ]);
  });

  it("la garantía de los planes admite solo {plazo}: otra marca se rechaza con su mensaje (D3 del cierre)", () => {
    const datos = documento();
    const textos = laSeccion(datos, "axsPlanes")["textos"] as Seccion;
    textos["garantia"] = "Tenés {plazo} para arrepentirte.";
    expect(alGuardar(datos)).toEqual([]);

    textos["garantia"] = "Tenés {dias} para arrepentirte, por {monto}.";
    expect(alGuardar(datos)).toEqual([
      { ruta: `secciones.${lugarDe(datos, "axsPlanes")}.textos.garantia`, mensaje: "La marca {dias} no existe en este texto. Se puede usar {plazo}." },
      { ruta: `secciones.${lugarDe(datos, "axsPlanes")}.textos.garantia`, mensaje: "La marca {monto} no existe en este texto. Se puede usar {plazo}." },
    ]);
  });

  it("{plazo} es solo de la garantía: en otro texto con marcas se rechaza", () => {
    const datos = documento();
    (laSeccion(datos, "axsPlanes")["textos"] as Seccion)["conPagoInicial"] = "{monto} en {cuotas} cuotas, con {plazo}.";
    expect(alGuardar(datos)).toEqual([
      { ruta: `secciones.${lugarDe(datos, "axsPlanes")}.textos.conPagoInicial`, mensaje: "La marca {plazo} no existe en este texto. Se puede usar {monto} y {cuotas}." },
    ]);
  });

  it("cada marca mala va con su mensaje y las buenas pasan", () => {
    const datos = documento();
    (laSeccion(datos, "axsPlanes")["textos"] as Seccion)["ahorroAnual"] = "Ahorrás {porcentaje} % ({monto} y {fecha}).";

    expect(alGuardar(datos).map(({ mensaje }) => mensaje)).toEqual([
      "La marca {monto} no existe en este texto. Se puede usar {porcentaje}.",
      "La marca {fecha} no existe en este texto. Se puede usar {porcentaje}.",
    ]);
  });

  it("un texto sin marcas pasa", () => {
    const datos = documento();
    (laSeccion(datos, "axsPlanes")["textos"] as Seccion)["cambioDePrecios"] = "Cambian los precios.";

    expect(alGuardar(datos)).toEqual([]);
  });

  it("también se rechaza en una sección oculta: un borrador no puede guardar una marca que no existe", () => {
    const datos = documento([...documento().secciones, { blockType: "axsLujo", variante: "grabacion", visible: false, textoDelPrecio: "Cuesta {valor}." }]);

    expect(alGuardar(datos)).toEqual([
      { ruta: `secciones.${lugarDe(datos, "axsLujo")}.textoDelPrecio`, mensaje: "La marca {valor} no existe en este texto. Se puede usar {monto}." },
    ]);
  });

  it("en la política de privacidad, {plazo} se rechaza: su página no lo llena y se vería tal cual (D112)", () => {
    const datos = documento();
    const documentos = lista(laSeccion(datos, "axsLegales"), "documentos");
    lista(documentos[0]!, "apartados")[0]!["texto"] = "Guardamos tus datos {plazo}.";

    expect(alGuardar(datos)).toEqual([
      { ruta: `secciones.${lugarDe(datos, "axsLegales")}.documentos.0.apartados.0.texto`, mensaje: "La marca {plazo} no existe en este texto. Este documento no admite marcas." },
    ]);
  });

  it("un apartado legal admite {plazo}, el plazo de arrepentimiento que llena la página del botón, y rechaza otra marca (D111)", () => {
    const datos = documento();
    const documentos = lista(laSeccion(datos, "axsLegales"), "documentos");
    lista(documentos[1]!, "apartados")[0]!["texto"] = "Tenés {plazo} desde tu primer pago.";
    expect(alGuardar(datos)).toEqual([]);

    lista(documentos[1]!, "apartados")[0]!["texto"] = "Tenés {dias} días desde tu primer pago.";
    expect(alGuardar(datos)).toEqual([
      { ruta: `secciones.${lugarDe(datos, "axsLegales")}.documentos.1.apartados.0.texto`, mensaje: "La marca {dias} no existe en este texto. Se puede usar {plazo}." },
    ]);
  });

  it("los textos que no admiten marcas no se juzgan: una llave en un título es texto", () => {
    const datos = documento();
    laSeccion(datos, "axsPlanes")["titulo"] = "Planes {nuevos}";

    expect(alGuardar(datos)).toEqual([]);
  });

  it("la regla es parte de cada guardado: el guardado la devuelve junto con las de siempre", () => {
    const datos = documento();
    lista(laSeccion(datos, "axsRubros"), "rubros")[0]!["textoDeLugares"] = "Hasta {monto}.";

    expect(enCadaGuardado(datos).map(({ mensaje }) => mensaje)).toEqual(["La marca {monto} no existe en este texto. Se puede usar {lugares}."]);
  });
});

describe("lo que va una sola vez, en cada guardado", () => {
  it("un rubro repetido", () => {
    const datos = documento();
    const filas = lista(laSeccion(datos, "axsRubros"), "rubros");
    filas[1]!["rubro"] = "marcaPersonal";
    filas[1]!["muestras"] = structuredClone(filas[0]!["muestras"]);

    expect(alGuardar(datos)).toEqual([{ ruta: `secciones.${lugarDe(datos, "axsRubros")}.rubros.1.rubro`, mensaje: "Ese rubro ya está en la lista." }]);
  });

  it("un plan repetido", () => {
    const datos = documento();
    lista(laSeccion(datos, "axsPlanes"), "planes")[1]!["plan"] = "generico";

    expect(alGuardar(datos)).toEqual([{ ruta: `secciones.${lugarDe(datos, "axsPlanes")}.planes.1.plan`, mensaje: "Cada plan va una sola vez." }]);
  });

  it("un documento repetido", () => {
    const datos = documento();
    lista(laSeccion(datos, "axsLegales"), "documentos")[1]!["documento"] = "privacidad";

    expect(alGuardar(datos)).toEqual([{ ruta: `secciones.${lugarDe(datos, "axsLegales")}.documentos.1.documento`, mensaje: "Ese documento ya está en la lista." }]);
  });

  it("dos filas sin elegir no se cuentan como repetidas: un borrador puede quedar a mitad de camino", () => {
    const datos = documento();
    const planesGuardados = lista(laSeccion(datos, "axsPlanes"), "planes");
    delete planesGuardados[0]!["plan"];
    delete planesGuardados[1]!["plan"];

    expect(alGuardar(datos)).toEqual([]);
  });
});

describe("las paletas de las muestras de un rubro, en cada guardado", () => {
  const muestrasDe = (datos: Documento, fila: number) => lista(lista(laSeccion(datos, "axsRubros"), "rubros")[fila]!, "muestras");

  it("una paleta de otro rubro se rechaza en un borrador, con el mensaje del publicar", () => {
    const datos = documento();
    muestrasDe(datos, 0)[0]!["paleta"] = "azahar";

    expect(alGuardar(datos)).toEqual([
      {
        ruta: `secciones.${lugarDe(datos, "axsRubros")}.rubros.0.muestras`,
        mensaje: "La paleta «Azahar» no es de este rubro. Las de este rubro son Lapacho, Bañado, Laguna y Noche.",
      },
    ]);
  });

  it("una paleta repetida se rechaza", () => {
    const datos = documento();
    muestrasDe(datos, 1)[1]!["paleta"] = "azahar";

    expect(alGuardar(datos)).toEqual([
      { ruta: `secciones.${lugarDe(datos, "axsRubros")}.rubros.1.muestras`, mensaje: "Cada paleta va una sola vez en las muestras de un rubro." },
    ]);
  });

  it("un rubro sin elegir no se juzga y una paleta que no existe la rechaza el select, no esta regla", () => {
    const datos = documento();
    delete lista(laSeccion(datos, "axsRubros"), "rubros")[0]!["rubro"];
    muestrasDe(datos, 1)[0]!["paleta"] = "inventada";

    expect(alGuardar(datos)).toEqual([]);
  });
});

describe("«Es un caso de» de un rubro, en cada guardado", () => {
  /** Un documento con tres rubros: marca personal, comercios y perfumes, en ese orden (la fila 0, la 1 y la 2). */
  function conTresRubros(): Documento {
    const datos = documento();
    const filas = lista(laSeccion(datos, "axsRubros"), "rubros");
    filas.splice(1, 0, { ...structuredClone(filas[1]!), rubro: "comercios", muestras: [] });
    return datos;
  }
  const esUnCasoDe = (datos: Documento, fila: number, de: string | null | undefined) => {
    lista(laSeccion(datos, "axsRubros"), "rubros")[fila]!["esUnCasoDe"] = de;
  };
  const enLaFila = (datos: Documento, fila: number) => `secciones.${lugarDe(datos, "axsRubros")}.rubros.${fila}.esUnCasoDe`;

  it("un rubro que es un caso de otro de la misma sección se guarda", () => {
    const datos = conTresRubros();
    esUnCasoDe(datos, 2, "comercios");

    expect(alGuardar(datos)).toEqual([]);
  });

  it("sin «Es un caso de», nulo o vacío, no se juzga nada", () => {
    const datos = conTresRubros();
    esUnCasoDe(datos, 0, undefined);
    esUnCasoDe(datos, 1, null);
    esUnCasoDe(datos, 2, "");

    expect(alGuardar(datos)).toEqual([]);
  });

  it("un rubro caso de sí mismo se rechaza", () => {
    const datos = conTresRubros();
    esUnCasoDe(datos, 2, "perfumes");

    expect(alGuardar(datos)).toEqual([{ ruta: enLaFila(datos, 2), mensaje: "Un rubro no puede ser un caso de sí mismo." }]);
  });

  it("un rubro caso de otro que ya es un caso se rechaza, en la fila del que lo pide", () => {
    const datos = conTresRubros();
    esUnCasoDe(datos, 1, "marcaPersonal");
    esUnCasoDe(datos, 2, "comercios");

    expect(alGuardar(datos)).toEqual([
      { ruta: enLaFila(datos, 1), mensaje: "Este rubro tiene casos: no puede ser un caso de otro." },
      { ruta: enLaFila(datos, 2), mensaje: "Ese rubro ya es un caso de otro. Elegí uno que no lo sea." },
    ]);
  });

  it("un rubro con casos que pasa a ser caso de otro se rechaza, en su propia fila", () => {
    const datos = conTresRubros();
    esUnCasoDe(datos, 2, "comercios");
    esUnCasoDe(datos, 1, "marcaPersonal");

    expect(alGuardar(datos).filter(({ ruta }) => ruta === enLaFila(datos, 1))).toEqual([
      { ruta: enLaFila(datos, 1), mensaje: "Este rubro tiene casos: no puede ser un caso de otro." },
    ]);
  });

  it("un caso de un rubro que no está en la sección se rechaza", () => {
    const datos = documento();
    esUnCasoDe(datos, 1, "comercios");

    expect(alGuardar(datos)).toEqual([{ ruta: enLaFila(datos, 1), mensaje: "Ese rubro no está en esta sección." }]);
  });

  it("dos casos del mismo rubro se guardan", () => {
    const datos = conTresRubros();
    esUnCasoDe(datos, 0, "comercios");
    esUnCasoDe(datos, 2, "comercios");

    expect(alGuardar(datos)).toEqual([]);
  });

  it("una fila con varios problemas lleva un solo mensaje: el rubro que es caso de sí mismo y a la vez tiene casos", () => {
    const datos = conTresRubros();
    esUnCasoDe(datos, 0, "comercios");
    esUnCasoDe(datos, 1, "comercios");

    expect(alGuardar(datos).filter(({ ruta }) => ruta === enLaFila(datos, 1))).toEqual([{ ruta: enLaFila(datos, 1), mensaje: "Un rubro no puede ser un caso de sí mismo." }]);
  });

  it("es parte de cada guardado y rige también en una sección oculta: un borrador no puede guardar un caso roto", () => {
    const datos = conTresRubros();
    laSeccion(datos, "axsRubros")["visible"] = false;
    esUnCasoDe(datos, 2, "perfumes");

    expect(enCadaGuardado(datos)).toEqual([{ ruta: enLaFila(datos, 2), mensaje: "Un rubro no puede ser un caso de sí mismo." }]);
    expect(incumplimientosDeCadaGuardado(datos, Sitios.fields, BLOQUES).map(({ regla }) => regla)).toEqual(["casoDeUnRubro"]);
  });

  it("la función pura devuelve el lugar de la fila y el mensaje, y no mira filas que no son registros", () => {
    expect(
      incumplimientosDeLosCasos([{ rubro: "perfumes", esUnCasoDe: "perfumes" }, { rubro: "comercios" }, "no es una fila", null] as never),
    ).toEqual([{ indice: 0, mensaje: "Un rubro no puede ser un caso de sí mismo." }]);
    expect(incumplimientosDeLosCasos([])).toEqual([]);
  });
});

describe("las reglas no miran secciones de otro molde", () => {
  it("un sitio de Sabrina con un texto que dice {monto} se guarda y se publica igual", () => {
    const datos = documentoDeSabrina();
    const faq = datos.secciones.find((seccion) => seccion["blockType"] === "faq")!;
    faq["titulo"] = "Cuesta {monto} por {cuotas}";

    expect(alGuardar(datos)).toEqual([]);
    expect(incumplimientosDePublicacion(datos, MOLDES.sabrina, SIN_CONTEXTO)).toEqual([]);
  });
});

describe("al publicar: los dos planes y los dos documentos", () => {
  it("faltan planes", () => {
    const datos = documento();
    const filas = lista(laSeccion(datos, "axsPlanes"), "planes");
    filas.splice(1, 1);

    expect(alPublicar(datos)).toEqual([
      { ruta: `secciones.${lugarDe(datos, "axsPlanes")}.planes`, mensaje: "Faltan planes: tienen que estar el genérico y el a medida." },
    ]);
  });

  it("con los dos planes, aunque vengan al revés, no falta ninguno", () => {
    const datos = documento();
    lista(laSeccion(datos, "axsPlanes"), "planes").reverse();

    expect(alPublicar(datos)).toEqual([]);
  });

  it("faltan documentos legales: nombra los títulos de los que faltan", () => {
    const datos = documento();
    lista(laSeccion(datos, "axsLegales"), "documentos").splice(1, 1);

    expect(alPublicar(datos)).toEqual([
      { ruta: `secciones.${lugarDe(datos, "axsLegales")}.documentos`, mensaje: "Faltan documentos legales: Botón de arrepentimiento." },
    ]);
  });

  it("sin ningún documento, nombra los dos", () => {
    const datos = documento();
    laSeccion(datos, "axsLegales")["documentos"] = [];

    expect(alPublicar(datos).map(({ mensaje }) => mensaje)).toEqual(["Faltan documentos legales: Política de privacidad y Botón de arrepentimiento."]);
  });

  it("una sección oculta no se juzga: la obligatoria oculta ya la frena otra regla", () => {
    const datos = documento();
    const planesDelDocumento = laSeccion(datos, "axsPlanes");
    planesDelDocumento["visible"] = false;
    lista(planesDelDocumento, "planes").splice(1, 1);

    expect(alPublicar(datos).map(({ mensaje }) => mensaje)).toEqual(["«Planes» no se puede quitar ni ocultar."]);
  });
});

describe("al publicar: un ejemplo inventado lleva su aclaración", () => {
  const conAMedida = () => documento([portada(FOTO), PROPOSITO, rubros(FOTO), planes(), aMedida(FOTO), FAQ, cierre(), legales()]);

  it("un ejemplo inventado sin aclaración, en «A medida»", () => {
    const datos = conAMedida();
    lista(laSeccion(datos, "axsAMedida"), "ejemplos")[0]!["aclaracion"] = "";

    expect(alPublicar(datos)).toEqual([
      { ruta: `secciones.${lugarDe(datos, "axsAMedida")}.ejemplos.0.aclaracion`, mensaje: "Un ejemplo inventado necesita su aclaración." },
    ]);
  });

  it("un ejemplo inventado sin aclaración, en un rubro", () => {
    const datos = conAMedida();
    const ejemplo = lista(lista(laSeccion(datos, "axsRubros"), "rubros")[1]!, "ejemplos")[0]!;
    delete ejemplo["aclaracion"];

    expect(alPublicar(datos)).toEqual([
      { ruta: `secciones.${lugarDe(datos, "axsRubros")}.rubros.1.ejemplos.0.aclaracion`, mensaje: "Un ejemplo inventado necesita su aclaración." },
    ]);
  });

  it("uno que no dice si es inventado cuenta como inventado, como lo arma el contrato", () => {
    const datos = conAMedida();
    const ejemplo = lista(laSeccion(datos, "axsAMedida"), "ejemplos")[0]!;
    delete ejemplo["inventado"];
    ejemplo["aclaracion"] = "   ";

    expect(alPublicar(datos).map(({ mensaje }) => mensaje)).toEqual(["Un ejemplo inventado necesita su aclaración."]);
  });

  it("uno real sin aclaración pasa", () => {
    const datos = conAMedida();
    const ejemplo = lista(laSeccion(datos, "axsAMedida"), "ejemplos")[0]!;
    ejemplo["inventado"] = false;
    delete ejemplo["aclaracion"];

    expect(alPublicar(datos)).toEqual([]);
  });

  it("uno inventado con su aclaración pasa", () => {
    expect(alPublicar(conAMedida())).toEqual([]);
  });

  it("los ejemplos de una sección oculta no se juzgan", () => {
    const datos = conAMedida();
    const seccion = laSeccion(datos, "axsAMedida");
    seccion["visible"] = false;
    lista(seccion, "ejemplos")[0]!["aclaracion"] = "";

    expect(alPublicar(datos).map(({ mensaje }) => mensaje)).toEqual([]);
  });
});

describe("al publicar: el lujo se ve en la página del a medida", () => {
  const VIDEO = 2;
  const conLujo = (extra: Seccion = {}, conAMedida = true) =>
    documento([portada(FOTO), PROPOSITO, rubros(FOTO), planes(), ...(conAMedida ? [aMedida(FOTO)] : []), lujo(FOTO, VIDEO, extra), FAQ, cierre(), legales()]);
  const MENSAJE = "El lujo se muestra en la página del a medida: mostrá también «A medida» u ocultá el lujo.";

  it("el lujo visible sin «A medida» no se publica: ninguna página pública lo dibujaría", () => {
    const datos = conLujo({}, false);

    expect(alPublicar(datos)).toEqual([{ ruta: `secciones.${lugarDe(datos, "axsLujo")}`, mensaje: MENSAJE }]);
    expect(incumplimientosDePublicacion(datos, MOLDES.axs, SIN_CONTEXTO).map(({ regla }) => regla)).toEqual(["lujoSinAMedida"]);
  });

  it("con «A medida» oculta, tampoco", () => {
    const datos = conLujo();
    laSeccion(datos, "axsAMedida")["visible"] = false;

    expect(alPublicar(datos)).toEqual([{ ruta: `secciones.${lugarDe(datos, "axsLujo")}`, mensaje: MENSAJE }]);
  });

  it("con «A medida» visible se publica, y el lujo oculto no pide nada", () => {
    expect(alPublicar(conLujo())).toEqual([]);
    expect(alPublicar(conLujo({ visible: false }, false))).toEqual([]);
  });
});

describe("al publicar: el enlace a la demo del lujo no es el de ejemplo", () => {
  const VIDEO = 2;
  const conLujo = (extra: Seccion = {}) => documento([portada(FOTO), PROPOSITO, rubros(FOTO), planes(), aMedida(FOTO), lujo(FOTO, VIDEO, extra), FAQ, cierre(), legales()]);

  it("con la dirección de la plantilla, https://decants.example, no se publica, y el mensaje nombra el campo", () => {
    const datos = conLujo({ enlaceALaDemo: { texto: "Ver la sección en Decants", url: "https://decants.example" } });

    expect(alPublicar(datos)).toEqual([
      {
        ruta: `secciones.${lugarDe(datos, "axsLujo")}.enlaceALaDemo.url`,
        mensaje: "El enlace a la demo todavía es el de ejemplo (decants.example): poné la dirección real de la sección o ocultá el lujo.",
      },
    ]);
  });

  it("cualquier dirección de un dominio de ejemplo (.example) tampoco, con su camino", () => {
    const datos = conLujo({ enlaceALaDemo: { texto: "Ver", url: "https://demo.decants.example/giros" } });

    expect(alPublicar(datos).map(({ mensaje }) => mensaje)).toEqual([
      "El enlace a la demo todavía es el de ejemplo (demo.decants.example): poné la dirección real de la sección o ocultá el lujo.",
    ]);
  });

  it("con una dirección real, o sin enlace, se publica; el lujo oculto no se juzga", () => {
    expect(alPublicar(conLujo({ enlaceALaDemo: { texto: "Ver", url: "https://decants.com.ar/giros" } }))).toEqual([]);
    expect(alPublicar(conLujo({ enlaceALaDemo: { texto: "", url: "" } }))).toEqual([]);
    expect(alPublicar(conLujo({ enlaceALaDemo: null }))).toEqual([]);
    expect(alPublicar(conLujo({ visible: false, enlaceALaDemo: { texto: "Ver", url: "https://decants.example" } }))).toEqual([]);
  });

  it("un dominio que solo contiene «example» no es de ejemplo", () => {
    expect(alPublicar(conLujo({ enlaceALaDemo: { texto: "Ver", url: "https://example.com.ar/giros" } }))).toEqual([]);
  });
});

describe("al publicar: la foto de cada sección de Axs", () => {
  it("una portada sin su foto dice «Falta la foto en «Portada».» (con la regla de siempre)", () => {
    const datos = documento();
    delete laSeccion(datos, "axsPortada")["imagen"];

    expect(alPublicar(datos)).toEqual([{ ruta: `secciones.${lugarDe(datos, "axsPortada")}.imagen`, mensaje: "Falta la foto en «Portada»." }]);
  });

  it("la captura de una muestra de rubro que falta, también, y la de una sección oculta no se pide", () => {
    const datos = documento();
    delete lista(lista(laSeccion(datos, "axsRubros"), "rubros")[0]!, "muestras")[1]!["imagenCelular"];

    expect(alPublicar(datos)).toEqual([{ ruta: `secciones.${lugarDe(datos, "axsRubros")}.rubros.0.muestras.1.imagenCelular`, mensaje: "Falta la foto en «Rubros»." }]);

    laSeccion(datos, "axsRubros")["visible"] = false;
    expect(alPublicar(datos).map(({ mensaje }) => mensaje)).toEqual(["«Rubros» no se puede quitar ni ocultar."]);
  });
});

describe("al publicar: las familias del inicio (D40)", () => {
  const CON_TRES_DE_OTRA_PAGINA = [portada(FOTO), rubros(FOTO), FAQ, panel(FOTO), CONTACTO, aMedida(FOTO), planes(), cierre(), legales()];
  const MENSAJE_DEL_INICIO = "En el inicio no pueden ir más de dos secciones seguidas con el mismo diseño: «Rubros», «El panel» y «A medida».";

  it("el orden «Rubros», las preguntas, «El panel», contacto y «A medida» no se publica", () => {
    const datos = documento(CON_TRES_DE_OTRA_PAGINA);

    expect(alPublicar(datos)).toEqual([{ ruta: `secciones.${lugarDe(datos, "axsAMedida")}`, mensaje: MENSAJE_DEL_INICIO }]);
  });

  it("con el propósito entre «El panel» y «A medida», se publica", () => {
    const datos = documento([portada(FOTO), rubros(FOTO), FAQ, panel(FOTO), PROPOSITO, aMedida(FOTO), planes(), cierre(), legales()]);

    expect(alPublicar(datos)).toEqual([]);
  });

  it("tres seguidas también en el documento: la regla de siempre las nombra y esta no las repite", () => {
    const datos = documento([portada(FOTO), PROPOSITO, rubros(FOTO), panel(FOTO), aMedida(FOTO), planes(), FAQ, cierre(), legales()]);

    expect(alPublicar(datos).map(({ mensaje }) => mensaje)).toEqual(["No pueden ir más de dos secciones seguidas con el mismo diseño: «Rubros», «El panel» y «A medida»."]);
  });

  it("una oculta de las del inicio no cuenta", () => {
    const datos = documento(CON_TRES_DE_OTRA_PAGINA);
    laSeccion(datos, "axsPanel")["visible"] = false;

    expect(alPublicar(datos)).toEqual([]);
  });
});

describe("la vista al costado", () => {
  const avisos = (datos: Record<string, unknown>) => avisosDeVistaPrevia(datos, MOLDES.axs, Sitios.fields, BLOQUES, SIN_CONTEXTO);

  it("avisa lo que impediría publicar: faltan planes", () => {
    const datos = documento();
    lista(laSeccion(datos, "axsPlanes"), "planes").splice(1, 1);

    expect(avisos(datos)).toContain("Faltan planes: tienen que estar el genérico y el a medida.");
  });

  it("avisa el lujo visible sin «A medida», antes de publicar", () => {
    const datos = documento([...documento().secciones, lujo(FOTO, 2)]);

    expect(avisos(datos)).toContain("El lujo se muestra en la página del a medida: mostrá también «A medida» u ocultá el lujo.");
  });

  it("avisa una marca que no existe, sin esperar al guardado", () => {
    const datos = documento();
    lista(laSeccion(datos, "axsRubros"), "rubros")[0]!["textoDeLugares"] = "Hasta {monto}.";

    expect(avisos(datos)).toContain("La marca {monto} no existe en este texto. Se puede usar {lugares}.");
  });

  it("no avisa nada de un sitio que cumple", () => {
    expect(avisos(documento())).toEqual([]);
  });
});
