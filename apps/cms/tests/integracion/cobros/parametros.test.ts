import { createLocalReq, initTransaction } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { sql } from "@payloadcms/db-postgres";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { diaArgentino, sumarDias } from "@/cobros/dominio/periodos";
import {
  CORREOS_INICIALES,
  ESTADOS_CON_FRANJA,
  TEXTOS_DE_LA_PAGINA_DEL_ARREPENTIMIENTO,
  TEXTOS_INICIALES_DE_LA_FRANJA,
  TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR,
  TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO,
  TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE,
  TIPOS_DE_CORREO,
} from "@/cobros/textos";
import { CAMPOS_ANOTADOS_DE_UNA_LISTA, rechazarCambioDeParametrosSinTransaccion } from "@/collections/cobros/registrarParametros";
import {
  Parametros,
  PARAMETROS_NUMERICOS_DE_COBROS,
  correoDeAvisosDeAxs,
  datosDeTransferencia,
  diasDeCobros,
  textoDelSitioNoDisponible,
  textosDeCobros,
} from "@/globals/Parametros";
import type { CambioDeParametro, ListaDePrecios } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearEditora,
  obtenerPayloadDeTest,
  quitarListaDePrecios,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * Los parámetros de cobros y su registro de cambios (tarea 5 del proyecto de suscripciones y cobros, secciones 6 y 17 del diseño).
 * El grupo `cobros` del global `parametros` nace con los valores de la sección 17, cada campo rechaza lo que se sale de su rango
 * con un mensaje en castellano, y cada cambio (de los parámetros o de una lista de precios) deja una entrada en
 * `cambios-de-parametros` dentro de su transacción. La base del archivo es una sola: los tests de abajo cambian los parámetros y
 * los devuelven a su valor inicial al terminar, y el primero lee los iniciales sin que nadie los haya tocado.
 */

const MENSAJE_DE_MARCA = (marca: string) =>
  `La marca {${marca}} no existe. Se pueden usar {cliente}, {sitio}, {monto}, {fecha} y {enlace}.`;
const MENSAJE_DEL_REGISTRO = "El registro de parámetros no se edita ni se borra.";
const MENSAJE_SOLO_EL_SISTEMA = "El registro de parámetros lo escribe solo el sistema.";

/** Los valores iniciales de la sección 17 del diseño, escritos acá a mano para que un cambio en el código no los arrastre. */
const INICIALES = {
  diasDeGracia: 7,
  diasDeConservacion: 60,
  diasDeAvisoAntesDeBorrar: 7,
  diasDeAvisoDeAumento: 30,
  diasDeArrepentimiento: 10,
  diasDeAvisoDeRenovacion: 5,
  horasDeUnLinkDePago: 72,
};

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

afterEach(() => {
  vi.restoreAllMocks();
});

type Cobros = Record<string, unknown>;

/** La petición de una persona de Axs con todos los permisos, para la API local. */
function comoUsuario(usuario: UsuarioDeTest) {
  return { overrideAccess: true as const, user: { ...usuario, collection: "usuarios" as const } };
}

async function peticionInterna(): Promise<PayloadRequest> {
  return createLocalReq({}, payload);
}

/** Guarda parte del grupo `cobros` como lo hace el panel: por REST, con la sesión de esa persona. */
async function guardar(como: UsuarioDeTest, cobros: Cobros): Promise<Response> {
  return pedir("POST", "/api/globals/parametros", { como, json: { cobros } });
}

/** Los errores de validación de una respuesta 400 de Payload, por campo. */
async function erroresPorCampo(respuesta: Response): Promise<Array<{ path?: string; message?: string }>> {
  const cuerpo = (await respuesta.json()) as { errors?: Array<{ data?: { errors?: Array<{ path?: string; message?: string }> } }> };
  return (cuerpo.errors ?? []).flatMap((error) => error.data?.errors ?? []);
}

async function idDelUltimoCambio(): Promise<number> {
  const { rows } = await payload.db.drizzle.execute(sql`SELECT COALESCE(max(id), 0)::int AS id FROM cambios_de_parametros`);
  return Number(rows[0]?.["id"]);
}

/** Las entradas que se escribieron después de la que tenía ese id, en el orden en que se escribieron. */
async function entradasDesde(id: number): Promise<CambioDeParametro[]> {
  const { docs } = await payload.find({
    collection: "cambios-de-parametros",
    where: { id: { greater_than: id } },
    sort: "id",
    pagination: false,
    depth: 0,
    overrideAccess: true,
  });
  return docs;
}

async function volverAlInicial(como: UsuarioDeTest): Promise<void> {
  const respuesta = await guardar(como, INICIALES);
  expect(respuesta.status).toBe(200);
}

describe("cada parámetro de cobros nace con su valor inicial", () => {
  // Este describe va primero: los de abajo cambian los valores guardados.
  it("los días y las horas son los de la sección 17", async () => {
    expect(await diasDeCobros(await peticionInterna())).toEqual(INICIALES);
  });

  it("los datos de la transferencia y el correo de los avisos para Axs nacen vacíos: sin datos no se ofrece la transferencia", async () => {
    const req = await peticionInterna();

    expect(await datosDeTransferencia(req)).toBeNull();
    expect(await correoDeAvisosDeAxs(req)).toBeNull();
  });

  it("la página neutra, cada franja y cada correo nacen con el texto del código, y el de la página neutra es el del diseño", async () => {
    const textos = await textosDeCobros(await peticionInterna());

    expect(textos.textoDelSitioNoDisponible).toBe("Este sitio no está disponible por ahora.");
    expect(textos.textoDelSitioNoDisponible).toBe(TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE);
    expect(textos.textosDeLaFranja).toEqual(TEXTOS_INICIALES_DE_LA_FRANJA);
    expect(Object.keys(textos.textosDeLaFranja)).toEqual(["enGracia", "pausada", "vencida"]);
    expect(textos.franjaDelDebitoSinAutorizar).toBe(TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR);
    expect(textos.correos).toEqual(CORREOS_INICIALES);
    expect(Object.keys(textos.correos)).toHaveLength(15);
    expect(textos.paginaDelArrepentimiento).toEqual(TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO);
    expect(await textoDelSitioNoDisponible(payload)).toBe("Este sitio no está disponible por ahora.");
  });

  it("los valores por defecto de las columnas de la base son los mismos: la fila que ya existía los toma sin que nadie los cargue", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT column_name, column_default FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'parametros' AND column_name LIKE 'cobros\\_%' ORDER BY column_name`);
    const porDefecto = rows.filter((fila) => fila["column_default"] !== null);
    const numeros = porDefecto.filter((fila) => /^\d+$/.test(String(fila["column_default"]))).map((fila) => Number(fila["column_default"]));
    const textos = porDefecto
      .map((fila) => /^'(.*)'::character varying$/s.exec(String(fila["column_default"]))?.[1]?.replaceAll("''", "'"))
      .filter((texto): texto is string => texto !== undefined);

    expect(numeros.sort((a, b) => a - b)).toEqual(Object.values(INICIALES).sort((a, b) => a - b));
    expect(textos.sort()).toEqual(
      [
        TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE,
        ...ESTADOS_CON_FRANJA.map((estado) => TEXTOS_INICIALES_DE_LA_FRANJA[estado]),
        TEXTO_INICIAL_DE_LA_FRANJA_DEL_DEBITO_SIN_AUTORIZAR,
        ...TIPOS_DE_CORREO.flatMap((tipo) => [CORREOS_INICIALES[tipo].asunto, CORREOS_INICIALES[tipo].cuerpo]),
        ...TEXTOS_DE_LA_PAGINA_DEL_ARREPENTIMIENTO.map((texto) => TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO[texto]),
      ].sort(),
    );
    // Las dos que quedan vacías no tienen valor por defecto, y ninguna columna de cobros admite nulo si tiene uno.
    expect(rows).toHaveLength(7 + 2 + 1 + 4 + 30 + 3);
    const sinDefecto = rows.filter((fila) => fila["column_default"] === null).map((fila) => String(fila["column_name"]));
    expect(sinDefecto.sort()).toEqual(["cobros_correo_de_avisos_de_axs", "cobros_datos_de_transferencia"]);
  });

  it("ningún texto inicial lleva raya larga ni dice «clienta»", async () => {
    const textos = await textosDeCobros(await peticionInterna());
    const todos = [
      textos.textoDelSitioNoDisponible,
      ...Object.values(textos.textosDeLaFranja),
      textos.franjaDelDebitoSinAutorizar,
      ...Object.values(textos.correos).flatMap((correo) => [correo.asunto, correo.cuerpo]),
      ...Object.values(textos.paginaDelArrepentimiento),
    ];

    expect(todos).toHaveLength(1 + 4 + 30 + 3);
    for (const texto of todos) {
      expect(texto).not.toContain("—");
      expect(texto).not.toMatch(/clienta/i);
    }
  });
});

describe("cada parámetro rechaza un valor fuera de su rango con su mensaje en castellano", () => {
  const RANGOS: Array<{ campo: keyof typeof INICIALES; minimo: number; maximo: number; mensaje: string; entero: string }> = [
    { campo: "diasDeGracia", minimo: 1, maximo: 30, mensaje: "Los días de gracia van de 1 a 30.", entero: "días" },
    { campo: "diasDeConservacion", minimo: 15, maximo: 365, mensaje: "Los días de conservación van de 15 a 365.", entero: "días" },
    { campo: "diasDeAvisoAntesDeBorrar", minimo: 1, maximo: 30, mensaje: "Los días de aviso antes de borrar van de 1 a 30.", entero: "días" },
    { campo: "diasDeAvisoDeAumento", minimo: 0, maximo: 90, mensaje: "Los días de aviso de un aumento van de 0 a 90.", entero: "días" },
    { campo: "diasDeArrepentimiento", minimo: 10, maximo: 30, mensaje: "El plazo de arrepentimiento va de 10 a 30.", entero: "días" },
    { campo: "diasDeAvisoDeRenovacion", minimo: 1, maximo: 15, mensaje: "Los días de aviso de una renovación van de 1 a 15.", entero: "días" },
    { campo: "horasDeUnLinkDePago", minimo: 1, maximo: 720, mensaje: "Las horas de un link de pago van de 1 a 720.", entero: "horas" },
  ];

  it("la tabla cubre cada parámetro numérico del código", () => {
    expect(RANGOS.map((rango) => rango.campo).sort()).toEqual(PARAMETROS_NUMERICOS_DE_COBROS.map((parametro) => parametro.name).sort());
    for (const rango of RANGOS) {
      const parametro = PARAMETROS_NUMERICOS_DE_COBROS.find((candidato) => candidato.name === rango.campo)!;
      expect([parametro.minimo, parametro.maximo, parametro.inicial]).toEqual([rango.minimo, rango.maximo, INICIALES[rango.campo]]);
    }
  });

  for (const rango of RANGOS) {
    it(`${rango.campo} va de ${rango.minimo} a ${rango.maximo} y lo dice en castellano`, async () => {
      const dueno = await crearAdministradorAxs();
      const fuera = [rango.minimo - 1, rango.maximo + 1];

      for (const valor of fuera) {
        const respuesta = await guardar(dueno, { [rango.campo]: valor });
        expect(respuesta.status, `${rango.campo} = ${valor}`).toBe(400);
        expect(await erroresPorCampo(respuesta)).toEqual([
          expect.objectContaining({ path: `cobros.${rango.campo}`, message: rango.mensaje }),
        ]);
      }
      const conDecimales = await guardar(dueno, { [rango.campo]: rango.minimo + 0.5 });
      expect(conDecimales.status).toBe(400);
      expect(await erroresPorCampo(conDecimales)).toEqual([
        expect.objectContaining({ path: `cobros.${rango.campo}`, message: `Tiene que ser un número entero de ${rango.entero}.` }),
      ]);
      expect((await diasDeCobros(await peticionInterna()))[rango.campo]).toBe(INICIALES[rango.campo]);

      // Los dos topes sí valen.
      for (const valor of [rango.minimo, rango.maximo]) {
        expect((await guardar(dueno, { [rango.campo]: valor })).status, `${rango.campo} = ${valor}`).toBe(200);
        expect((await diasDeCobros(await peticionInterna()))[rango.campo]).toBe(valor);
      }
      await volverAlInicial(dueno);
    });
  }

  it("diasDeArrepentimiento no baja de 10: lo fija la ley de defensa del consumidor", async () => {
    const dueno = await crearAdministradorAxs();

    const nueve = await guardar(dueno, { diasDeArrepentimiento: 9 });

    expect(nueve.status).toBe(400);
    expect(await erroresPorCampo(nueve)).toEqual([
      expect.objectContaining({ path: "cobros.diasDeArrepentimiento", message: "El plazo de arrepentimiento va de 10 a 30." }),
    ]);
    expect((await diasDeCobros(await peticionInterna())).diasDeArrepentimiento).toBe(10);
  });

  it("los datos de la transferencia, el correo de los avisos y los textos tienen su largo y su formato", async () => {
    const dueno = await crearAdministradorAxs();
    const casos: Array<{ campo: string; valor: unknown; mensaje: string; path: string }> = [
      { campo: "datosDeTransferencia", valor: "a".repeat(501), mensaje: "Los datos de la transferencia tienen hasta 500 caracteres.", path: "cobros.datosDeTransferencia" },
      { campo: "correoDeAvisosDeAxs", valor: "esto no es un correo", mensaje: "El correo de los avisos para Axs no es una dirección válida.", path: "cobros.correoDeAvisosDeAxs" },
      { campo: "textoDelSitioNoDisponible", valor: "Corto", mensaje: "El texto de la página neutra va de 10 a 200 caracteres.", path: "cobros.textoDelSitioNoDisponible" },
      { campo: "textoDelSitioNoDisponible", valor: "a".repeat(201), mensaje: "El texto de la página neutra va de 10 a 200 caracteres.", path: "cobros.textoDelSitioNoDisponible" },
      { campo: "textosDeLaFranja", valor: { pausada: "a".repeat(201) }, mensaje: "El texto de la franja tiene hasta 200 caracteres.", path: "cobros.textosDeLaFranja.pausada" },
      {
        campo: "paginaDelArrepentimiento",
        valor: { boton: "Sí" },
        mensaje: "Cada texto de la página del arrepentimiento va de 3 a 300 caracteres.",
        path: "cobros.paginaDelArrepentimiento.boton",
      },
      {
        campo: "paginaDelArrepentimiento",
        valor: { explicacion: "a".repeat(301) },
        mensaje: "Cada texto de la página del arrepentimiento va de 3 a 300 caracteres.",
        path: "cobros.paginaDelArrepentimiento.explicacion",
      },
      { campo: "correos", valor: { aumento: { asunto: "a".repeat(121) } }, mensaje: "El asunto de un correo tiene hasta 120 caracteres.", path: "cobros.correos.aumento.asunto" },
      { campo: "correos", valor: { aumento: { cuerpo: "a".repeat(2001) } }, mensaje: "El cuerpo de un correo tiene hasta 2000 caracteres.", path: "cobros.correos.aumento.cuerpo" },
    ];

    for (const caso of casos) {
      const respuesta = await guardar(dueno, { [caso.campo]: caso.valor });
      expect(respuesta.status, caso.path).toBe(400);
      expect(await erroresPorCampo(respuesta)).toEqual([expect.objectContaining({ path: caso.path, message: caso.mensaje })]);
    }
    const req = await peticionInterna();
    expect(await datosDeTransferencia(req)).toBeNull();
    expect(await correoDeAvisosDeAxs(req)).toBeNull();
    expect((await textosDeCobros(req)).textoDelSitioNoDisponible).toBe(TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE);
  });

  it("los datos de la transferencia y el correo de los avisos se guardan y se leen; vacíos vuelven a ser null", async () => {
    const dueno = await crearAdministradorAxs();

    expect((await guardar(dueno, { datosDeTransferencia: "  Alias: axs.cobros\nCBU: 0000000000000000000000\nTitular: Axs  ", correoDeAvisosDeAxs: "avisos@axs.example" })).status).toBe(200);
    const req = await peticionInterna();
    expect(await datosDeTransferencia(req)).toBe("Alias: axs.cobros\nCBU: 0000000000000000000000\nTitular: Axs");
    expect(await correoDeAvisosDeAxs(req)).toBe("avisos@axs.example");

    expect((await guardar(dueno, { datosDeTransferencia: "", correoDeAvisosDeAxs: "" })).status).toBe(200);
    expect(await datosDeTransferencia(req)).toBeNull();
    expect(await correoDeAvisosDeAxs(req)).toBeNull();
    expect((await guardar(dueno, { datosDeTransferencia: "a".repeat(500) })).status).toBe(200);
    expect((await datosDeTransferencia(req))?.length).toBe(500);
    await guardar(dueno, { datosDeTransferencia: "" });
  });

  it("el texto de la página neutra se cambia y lo lee quien lo muestra", async () => {
    const dueno = await crearAdministradorAxs();

    expect((await guardar(dueno, { textoDelSitioNoDisponible: "Volvemos pronto." + " Gracias." })).status).toBe(200);
    expect(await textoDelSitioNoDisponible(payload)).toBe("Volvemos pronto. Gracias.");
    expect((await textosDeCobros(await peticionInterna())).textoDelSitioNoDisponible).toBe("Volvemos pronto. Gracias.");

    await guardar(dueno, { textoDelSitioNoDisponible: TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE });
  });
});

describe("los correos solo llevan las marcas que existen", () => {
  it("un correo con {telefono} no se guarda, ni en el asunto ni en el cuerpo", async () => {
    const dueno = await crearAdministradorAxs();

    const enElCuerpo = await guardar(dueno, { correos: { pagoRecibido: { cuerpo: "Hola {cliente}. Llamanos al {telefono}." } } });
    const enElAsunto = await guardar(dueno, { correos: { cobroFallido: { asunto: "Pago de {sitio} y {numero}" } } });

    expect(enElCuerpo.status).toBe(400);
    expect(await erroresPorCampo(enElCuerpo)).toEqual([
      expect.objectContaining({ path: "cobros.correos.pagoRecibido.cuerpo", message: MENSAJE_DE_MARCA("telefono") }),
    ]);
    expect(enElAsunto.status).toBe(400);
    expect(await erroresPorCampo(enElAsunto)).toEqual([
      expect.objectContaining({ path: "cobros.correos.cobroFallido.asunto", message: MENSAJE_DE_MARCA("numero") }),
    ]);
    const { correos } = await textosDeCobros(await peticionInterna());
    expect(correos.pagoRecibido).toEqual(CORREOS_INICIALES.pagoRecibido);
    expect(correos.cobroFallido).toEqual(CORREOS_INICIALES.cobroFallido);
  });

  it("una llave vacía o con mayúsculas tampoco es una marca, y las cinco que existen sí se guardan", async () => {
    const dueno = await crearAdministradorAxs();

    for (const [texto, marca] of [["Hola {}.", ""], ["Hola {Cliente}.", "Cliente"], ["Hola {cliente }.", "cliente "]] as const) {
      const respuesta = await guardar(dueno, { correos: { aumento: { cuerpo: texto } } });
      expect(respuesta.status, texto).toBe(400);
      expect(await erroresPorCampo(respuesta)).toEqual([expect.objectContaining({ message: MENSAJE_DE_MARCA(marca) })]);
    }
    const conTodas = "Hola {cliente}: {sitio} pasa a {monto} el {fecha}. Mirá {enlace}. {cliente}";
    expect((await guardar(dueno, { correos: { aumento: { asunto: "Cambia {sitio}", cuerpo: conTodas } } })).status).toBe(200);
    expect((await textosDeCobros(await peticionInterna())).correos.aumento).toEqual({ asunto: "Cambia {sitio}", cuerpo: conTodas });

    await guardar(dueno, { correos: { aumento: CORREOS_INICIALES.aumento } });
  });

  it("{codigo} se guarda en los dos correos del pedido de arrepentimiento y en ningún otro", async () => {
    const dueno = await crearAdministradorAxs();
    const conCodigo = "Tu código de trámite es {codigo}. Confirmá acá: {enlace}";
    const mensajeDelPedido = "La marca {otra} no existe. Se pueden usar {cliente}, {sitio}, {monto}, {fecha}, {enlace} y {codigo}.";

    expect((await guardar(dueno, { correos: { arrepentimientoPedido: { asunto: "Tu código {codigo}", cuerpo: conCodigo } } })).status).toBe(200);
    expect((await textosDeCobros(await peticionInterna())).correos.arrepentimientoPedido).toEqual({ asunto: "Tu código {codigo}", cuerpo: conCodigo });
    // En el mismo correo, otra marca desconocida se rechaza y el mensaje nombra también {codigo}.
    const otra = await guardar(dueno, { correos: { arrepentimientoPedido: { cuerpo: "Hola {otra}" } } });
    expect(otra.status).toBe(400);
    expect(await erroresPorCampo(otra)).toEqual([expect.objectContaining({ path: "cobros.correos.arrepentimientoPedido.cuerpo", message: mensajeDelPedido })]);

    expect((await guardar(dueno, { correos: { arrepentimientoFueraDePlazo: { cuerpo: "Tu código de trámite es {codigo}." } } })).status).toBe(200);
    await guardar(dueno, { correos: { arrepentimientoFueraDePlazo: CORREOS_INICIALES.arrepentimientoFueraDePlazo } });

    for (const tipo of TIPOS_DE_CORREO.filter((candidato) => candidato !== "arrepentimientoPedido" && candidato !== "arrepentimientoFueraDePlazo")) {
      for (const parte of ["asunto", "cuerpo"] as const) {
        const respuesta = await guardar(dueno, { correos: { [tipo]: { [parte]: "Su código es {codigo}" } } });
        expect(respuesta.status, `${tipo}.${parte}`).toBe(400);
        expect(await erroresPorCampo(respuesta)).toEqual([
          expect.objectContaining({ path: `cobros.correos.${tipo}.${parte}`, message: MENSAJE_DE_MARCA("codigo") }),
        ]);
      }
    }
    expect((await textosDeCobros(await peticionInterna())).correos.pagoRecibido).toEqual(CORREOS_INICIALES.pagoRecibido);
    await guardar(dueno, { correos: { arrepentimientoPedido: CORREOS_INICIALES.arrepentimientoPedido } });
  });

  it("el correo del arrepentimiento pedido nace con el código del trámite y el enlace de confirmación", async () => {
    const { arrepentimientoPedido } = (await textosDeCobros(await peticionInterna())).correos;

    expect(arrepentimientoPedido.cuerpo).toContain("{codigo}");
    expect(arrepentimientoPedido.cuerpo).toContain("{enlace}");
  });

  it("los textos de la página del enlace de arrepentimiento se cambian y los lee quien la muestra", async () => {
    const dueno = await crearAdministradorAxs();
    expect((await guardar(dueno, { paginaDelArrepentimiento: { boton: "Confirmar" } })).status).toBe(200);
    expect((await textosDeCobros(await peticionInterna())).paginaDelArrepentimiento).toEqual({ ...TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO, boton: "Confirmar" });
    await guardar(dueno, { paginaDelArrepentimiento: TEXTOS_INICIALES_DE_LA_PAGINA_DEL_ARREPENTIMIENTO });
  });

  it("cambiar el asunto o el cuerpo de un correo deja el de los demás como estaba", async () => {
    const dueno = await crearAdministradorAxs();

    expect((await guardar(dueno, { correos: { sitioPausado: { asunto: "Tu sitio está en pausa" } } })).status).toBe(200);

    const { correos } = await textosDeCobros(await peticionInterna());
    expect(correos.sitioPausado).toEqual({ asunto: "Tu sitio está en pausa", cuerpo: CORREOS_INICIALES.sitioPausado.cuerpo });
    expect(correos.pagoRecibido).toEqual(CORREOS_INICIALES.pagoRecibido);
    await guardar(dueno, { correos: { sitioPausado: CORREOS_INICIALES.sitioPausado } });
  });
});

describe("cada cambio de un parámetro deja su entrada", () => {
  it("cambiar diasDeGracia deja una entrada con antes, después y autor", async () => {
    const dueno = await crearAdministradorAxs();
    const desde = await idDelUltimoCambio();

    const respuesta = await guardar(dueno, { diasDeGracia: 10 });

    expect(respuesta.status).toBe(200);
    const entradas = await entradasDesde(desde);
    expect(entradas).toHaveLength(1);
    expect(entradas[0]).toMatchObject({
      objeto: "parametros",
      referencia: null,
      campo: "cobros.diasDeGracia",
      antes: 7,
      despues: 10,
      autor: dueno.id,
      porSistema: false,
      correoDelAutor: dueno.email,
    });
    expect(Math.abs(Date.now() - new Date(entradas[0]!.en).getTime())).toBeLessThan(60_000);
    await volverAlInicial(dueno);
  });

  it("una entrada por campo que cambió: lo que se manda igual a lo guardado no deja ninguna", async () => {
    const dueno = await crearAdministradorAxs();
    const desde = await idDelUltimoCambio();

    expect((await guardar(dueno, { diasDeGracia: 7, diasDeConservacion: 90, horasDeUnLinkDePago: 48 })).status).toBe(200);

    expect((await entradasDesde(desde)).map((entrada) => [entrada.campo, entrada.antes, entrada.despues])).toEqual([
      ["cobros.diasDeConservacion", 60, 90],
      ["cobros.horasDeUnLinkDePago", 72, 48],
    ]);
    const despuesDeCambiar = await idDelUltimoCambio();
    expect((await guardar(dueno, { diasDeConservacion: 90, horasDeUnLinkDePago: 48 })).status).toBe(200);
    expect(await entradasDesde(despuesDeCambiar)).toEqual([]);
    await volverAlInicial(dueno);
  });

  it("también anota los parámetros de siempre y los textos, con su valor de antes", async () => {
    const dueno = await crearAdministradorAxs();
    const desde = await idDelUltimoCambio();

    const respuesta = await pedir("POST", "/api/globals/parametros", {
      como: dueno,
      json: { horasDeClaveProvisoria: 48, lugaresPorMolde: { perfumes: 7 }, cobros: { textosDeLaFranja: { vencida: "Venció tu suscripción." } } },
    });

    expect(respuesta.status).toBe(200);
    expect((await entradasDesde(desde)).map((entrada) => [entrada.campo, entrada.antes, entrada.despues])).toEqual(
      expect.arrayContaining([
        ["horasDeClaveProvisoria", 24, 48],
        ["lugaresPorMolde.perfumes", 6, 7],
        ["cobros.textosDeLaFranja.vencida", TEXTOS_INICIALES_DE_LA_FRANJA.vencida, "Venció tu suscripción."],
      ]),
    );
    expect(await entradasDesde(desde)).toHaveLength(3);
    await pedir("POST", "/api/globals/parametros", {
      como: dueno,
      json: { horasDeClaveProvisoria: 24, lugaresPorMolde: { perfumes: 6 }, cobros: { textosDeLaFranja: { vencida: TEXTOS_INICIALES_DE_LA_FRANJA.vencida } } },
    });
  });

  it("un cambio del sistema se anota como del sistema y sin autor", async () => {
    const desde = await idDelUltimoCambio();

    await payload.updateGlobal({ slug: "parametros", data: { cobros: { diasDeAvisoDeRenovacion: 8 } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    const [entrada] = await entradasDesde(desde);
    expect(entrada).toMatchObject({ campo: "cobros.diasDeAvisoDeRenovacion", antes: 5, despues: 8, porSistema: true, correoDelAutor: ACTOR_DE_SISTEMA.email });
    expect(entrada!.autor ?? null).toBeNull();
    await payload.updateGlobal({ slug: "parametros", data: { cobros: { diasDeAvisoDeRenovacion: 5 } }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  });

  it("la entrada sale de la base y no del documento que recorta `select`", async () => {
    const dueno = await crearAdministradorAxs();
    const desde = await idDelUltimoCambio();

    await payload.updateGlobal({
      slug: "parametros",
      data: { cobros: { diasDeAvisoAntesDeBorrar: 12 } },
      select: { horasDeClaveProvisoria: true },
      ...comoUsuario(dueno),
    });

    const [entrada, ...otras] = await entradasDesde(desde);
    expect(otras).toEqual([]);
    expect(entrada).toMatchObject({ campo: "cobros.diasDeAvisoAntesDeBorrar", antes: 7, despues: 12 });
    await volverAlInicial(dueno);
  });
});

/** Los datos para crear una lista por la API, con la fecha pedida y montos que no son los de ninguna otra lista. */
function datosDeUnaLista(vigenteDesde: string, aMedida = 52900): Omit<ListaDePrecios, "id" | "updatedAt" | "createdAt"> {
  const extra = (nombre: string, monto: number) => ({ nombre, descripcion: `${nombre} de prueba`, monto, desde: false });
  return {
    vigenteDesde,
    generico: { nombre: "Plan genérico", descripcion: "El plan genérico.", mensual: 31900 },
    aMedida: { nombre: "Plan a medida", descripcion: "El plan a medida.", mensual: aMedida, diseno: 310000, cuotasDelDiseno: 3 },
    descuentoAnual: 25,
    extras: {
      seccionAdicional: extra("Sección adicional", 26000),
      seccionNueva: extra("Sección nueva a medida", 81000),
      cargaDeContenido: extra("Carga del contenido", 41000),
      dominio: extra("Configuración del dominio", 16000),
      productoDeLujo: extra("Producto nuevo en una sección de lujo", 42000),
    },
  };
}

/** El día de Argentina que queda `dias` días después de hoy, `AAAA-MM-DD`. */
function dentroDe(dias: number): string {
  return diaArgentino(sumarDias(new Date(), dias));
}

/** Las listas que cada test arma: se quitan solas al terminar, directo de la base (por la API una lista que empezó no se borra). */
const creadas: Array<Pick<ListaDePrecios, "id">> = [];

afterEach(async () => {
  for (const lista of creadas.splice(0)) await quitarListaDePrecios(lista);
});

async function crearLista(como: UsuarioDeTest, vigenteDesde: string, aMedida?: number): Promise<ListaDePrecios> {
  const lista = await payload.create({ collection: "listas-de-precios", data: datosDeUnaLista(`${vigenteDesde}T12:00:00.000Z`, aMedida), ...comoUsuario(como) });
  creadas.push(lista);
  return lista;
}

describe("cada cambio de una lista de precios deja su entrada", () => {
  it("crear una lista de precios deja una entrada por monto", async () => {
    const dueno = await crearAdministradorAxs();
    const desde = await idDelUltimoCambio();
    const dia = dentroDe(40);

    await crearLista(dueno, dia);

    const entradas = await entradasDesde(desde);
    expect(entradas.every((entrada) => entrada.objeto === "listaDePrecios" && entrada.referencia === dia)).toBe(true);
    expect(entradas.every((entrada) => entrada.antes === null && entrada.autor === dueno.id)).toBe(true);
    expect(Object.fromEntries(entradas.map((entrada) => [entrada.campo, entrada.despues]))).toEqual({
      vigenteDesde: `${dia}T12:00:00.000Z`,
      "generico.mensual": 31900,
      "aMedida.mensual": 52900,
      "aMedida.diseno": 310000,
      "aMedida.cuotasDelDiseno": 3,
      descuentoAnual: 25,
      "extras.seccionAdicional.monto": 26000,
      "extras.seccionNueva.monto": 81000,
      "extras.cargaDeContenido.monto": 41000,
      "extras.dominio.monto": 16000,
      "extras.productoDeLujo.monto": 42000,
    });
    expect(entradas).toHaveLength(CAMPOS_ANOTADOS_DE_UNA_LISTA.length);
  });

  it("crearla por REST anota a quien la creó", async () => {
    const dueno = await crearAdministradorAxs();
    const desde = await idDelUltimoCambio();

    const respuesta = await pedir("POST", "/api/listas-de-precios", { como: dueno, json: datosDeUnaLista(`${dentroDe(41)}T12:00:00.000Z`) });

    expect(respuesta.status).toBe(201);
    creadas.push(((await respuesta.json()) as { doc: ListaDePrecios }).doc);
    const entradas = await entradasDesde(desde);
    expect(entradas).toHaveLength(CAMPOS_ANOTADOS_DE_UNA_LISTA.length);
    expect(entradas.every((entrada) => entrada.autor === dueno.id && entrada.correoDelAutor === dueno.email)).toBe(true);
  });

  it("cambiar un monto de una lista que todavía no rige deja una entrada con el monto de antes, y lo que no cambió no deja ninguna", async () => {
    const dueno = await crearAdministradorAxs();
    const lista = await crearLista(dueno, dentroDe(42));
    const desde = await idDelUltimoCambio();

    await payload.update({ collection: "listas-de-precios", id: lista.id, data: { aMedida: { mensual: 55900 }, descuentoAnual: 25 }, ...comoUsuario(dueno) });

    const entradas = await entradasDesde(desde);
    expect(entradas.map((entrada) => [entrada.campo, entrada.antes, entrada.despues])).toEqual([["aMedida.mensual", 52900, 55900]]);
    expect(entradas[0]).toMatchObject({ objeto: "listaDePrecios", autor: dueno.id });
  });

  it("mover la fecha de una lista deja una entrada con el día de antes y el de después", async () => {
    const dueno = await crearAdministradorAxs();
    const lista = await crearLista(dueno, dentroDe(43));
    const desde = await idDelUltimoCambio();
    const nuevoDia = dentroDe(50);

    await payload.update({ collection: "listas-de-precios", id: lista.id, data: { vigenteDesde: `${nuevoDia}T12:00:00.000Z` }, ...comoUsuario(dueno) });

    const [entrada, ...otras] = await entradasDesde(desde);
    expect(otras).toEqual([]);
    expect(entrada).toMatchObject({ campo: "vigenteDesde", antes: `${dentroDe(43)}T12:00:00.000Z`, despues: `${nuevoDia}T12:00:00.000Z`, referencia: nuevoDia });
  });

  it("una lista de precios que se rechaza no deja ninguna entrada", async () => {
    const dueno = await crearAdministradorAxs();
    const desde = await idDelUltimoCambio();

    await expect(payload.create({ collection: "listas-de-precios", data: datosDeUnaLista(`${dentroDe(5)}T12:00:00.000Z`), ...comoUsuario(dueno) })).rejects.toThrow();

    expect(await entradasDesde(desde)).toEqual([]);
  });

  it("diasDeAvisoDeAumento es el plazo de una lista nueva: subirlo la rechaza y bajarlo la deja pasar", async () => {
    const dueno = await crearAdministradorAxs();
    const mensaje = (dias: number) => `Una lista nueva tiene que empezar al menos ${dias} días después de hoy, para avisar a los clientes.`;

    try {
      expect((await guardar(dueno, { diasDeAvisoDeAumento: 60 })).status).toBe(200);
      const conSesenta = await payload.create({ collection: "listas-de-precios", data: datosDeUnaLista(`${dentroDe(40)}T12:00:00.000Z`), ...comoUsuario(dueno) }).catch((error: unknown) => error);
      expect(conSesenta).toBeInstanceOf(Error);
      expect(JSON.stringify((conSesenta as { data?: unknown }).data)).toContain(mensaje(60));

      expect((await guardar(dueno, { diasDeAvisoDeAumento: 10 })).status).toBe(200);
      await expect(payload.create({ collection: "listas-de-precios", data: datosDeUnaLista(`${dentroDe(5)}T12:00:00.000Z`), ...comoUsuario(dueno) }).catch((error: unknown) => JSON.stringify((error as { data?: unknown }).data))).resolves.toContain(mensaje(10));
      await crearLista(dueno, dentroDe(12));
    } finally {
      await volverAlInicial(dueno);
    }
  });
});

describe("el registro no se edita ni se borra, tampoco por el sistema, y solo lo escribe el sistema", () => {
  async function unaEntrada(): Promise<{ entrada: CambioDeParametro; dueno: UsuarioDeTest }> {
    const dueno = await crearAdministradorAxs();
    const desde = await idDelUltimoCambio();
    await guardar(dueno, { diasDeAvisoDeAumento: 31 });
    const [entrada] = await entradasDesde(desde);
    await volverAlInicial(dueno);
    return { entrada: entrada!, dueno };
  }

  it("por REST ni el Dueño de Axs puede editarla, borrarla ni crearla", async () => {
    const { entrada, dueno } = await unaEntrada();

    const editar = await pedir("PATCH", `/api/cambios-de-parametros/${entrada.id}`, { como: dueno, json: { despues: 99 } });
    const borrar = await pedir("DELETE", `/api/cambios-de-parametros/${entrada.id}`, { como: dueno });
    const crear = await pedir("POST", "/api/cambios-de-parametros", { como: dueno, json: { objeto: "parametros", campo: "cobros.diasDeGracia", despues: 1, en: new Date().toISOString() } });

    expect([editar.status, borrar.status, crear.status]).toEqual([403, 403, 403]);
    expect(await payload.findByID({ collection: "cambios-de-parametros", id: entrada.id, depth: 0, overrideAccess: true })).toMatchObject({ despues: 31 });
  });

  it("con overrideAccess y el actor de sistema tampoco: ni editarla ni borrarla, por id o en lote", async () => {
    const { entrada } = await unaEntrada();
    const sistema = { overrideAccess: true as const, user: ACTOR_DE_SISTEMA };

    await expect(payload.update({ collection: "cambios-de-parametros", id: entrada.id, data: { despues: 99 }, ...sistema })).rejects.toThrow(MENSAJE_DEL_REGISTRO);
    await expect(payload.delete({ collection: "cambios-de-parametros", id: entrada.id, ...sistema })).rejects.toThrow(MENSAJE_DEL_REGISTRO);
    // En lote Payload junta el error de cada documento en vez de lanzarlo: lo que importa es que no se hizo.
    const editadas = await payload.update({ collection: "cambios-de-parametros", where: { id: { equals: entrada.id } }, data: { despues: 99 }, ...sistema });
    const borradas = await payload.delete({ collection: "cambios-de-parametros", where: { id: { equals: entrada.id } }, ...sistema });

    expect([editadas.docs, borradas.docs]).toEqual([[], []]);
    expect([editadas.errors?.[0]?.message, borradas.errors?.[0]?.message]).toEqual([MENSAJE_DEL_REGISTRO, MENSAJE_DEL_REGISTRO]);
    expect(await payload.findByID({ collection: "cambios-de-parametros", id: entrada.id, depth: 0, overrideAccess: true })).toMatchObject({ despues: 31 });
  });

  it("con overrideAccess una persona no escribe una entrada, y el actor de sistema sí", async () => {
    const { dueno } = await unaEntrada();
    const datos = { objeto: "parametros" as const, campo: "cobros.diasDeGracia", antes: 7, despues: 9, en: new Date().toISOString() };

    await expect(payload.create({ collection: "cambios-de-parametros", data: datos, ...comoUsuario(dueno) })).rejects.toThrow(MENSAJE_SOLO_EL_SISTEMA);
    const delSistema = await payload.create({ collection: "cambios-de-parametros", data: datos, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    expect(delSistema).toMatchObject({ campo: "cobros.diasDeGracia", despues: 9 });
  });
});

describe("quién lee el registro", () => {
  it("quien no tiene parametros.ver no lo lee: ni una Titular ni una Editora", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const editora = await crearEditora(clienta);

    const deLaTitular = await pedir("GET", "/api/cambios-de-parametros", { como: titular });
    const deLaEditora = await pedir("GET", "/api/cambios-de-parametros", { como: editora });
    const sinSesion = await pedir("GET", "/api/cambios-de-parametros");

    expect([deLaTitular.status, deLaEditora.status, sinSesion.status]).toEqual([403, 403, 403]);
  });

  it("quien tiene parametros.ver lo lee, con las entradas que hay", async () => {
    const dueno = await crearAdministradorAxs();
    await guardar(dueno, { diasDeAvisoDeRenovacion: 6 });

    const respuesta = await pedir("GET", "/api/cambios-de-parametros?limit=1&sort=-id", { como: dueno });

    expect(respuesta.status).toBe(200);
    const { docs } = (await respuesta.json()) as { docs: CambioDeParametro[] };
    expect(docs[0]).toMatchObject({ campo: "cobros.diasDeAvisoDeRenovacion", antes: 5, despues: 6 });
    await volverAlInicial(dueno);
  });
});

describe("el cambio y su entrada van juntos", () => {
  /** Hace fallar la escritura de toda entrada del registro cuyo `campo` o `referencia` cumple `cuando`. */
  function fallarLasEntradas(cuando: (datos: Record<string, unknown>) => boolean = () => true): void {
    const original = payload.db.create.bind(payload.db);
    vi.spyOn(payload.db, "create").mockImplementation(async (opciones) => {
      if (opciones.collection === "cambios-de-parametros" && cuando(opciones.data as Record<string, unknown>)) throw new Error("falla simulada");
      return original(opciones);
    });
  }

  it("si la entrada de un parámetro no se puede escribir, el cambio se deshace", async () => {
    const dueno = await crearAdministradorAxs();
    fallarLasEntradas();

    const respuesta = await guardar(dueno, { diasDeGracia: 12 });
    vi.restoreAllMocks();

    expect(respuesta.status).toBe(500);
    expect((await diasDeCobros(await peticionInterna())).diasDeGracia).toBe(7);
  });

  it("si la entrada de una lista no se puede escribir, la lista no se crea", async () => {
    const dueno = await crearAdministradorAxs();
    const dia = dentroDe(44);
    fallarLasEntradas();

    await expect(payload.create({ collection: "listas-de-precios", data: datosDeUnaLista(`${dia}T12:00:00.000Z`), ...comoUsuario(dueno) })).rejects.toThrow("falla simulada");
    vi.restoreAllMocks();

    const { totalDocs } = await payload.find({ collection: "listas-de-precios", where: { vigenteDesde: { equals: `${dia}T12:00:00.000Z` } }, overrideAccess: true });
    expect(totalDocs).toBe(0);
  });

  it("crear dos listas en una petición con una entrada que falla no deja ninguna", async () => {
    const dueno = await crearAdministradorAxs();
    const [primera, segunda] = [dentroDe(45), dentroDe(46)];
    const desde = await idDelUltimoCambio();
    // La primera lista entra entera; la entrada de la segunda falla. Las dos comparten la transacción de la petición.
    fallarLasEntradas((datos) => datos["referencia"] === segunda);
    const req = await createLocalReq({ user: { ...dueno, collection: "usuarios" } }, payload);
    await initTransaction(req);

    await payload.create({ collection: "listas-de-precios", data: datosDeUnaLista(`${primera}T12:00:00.000Z`), req, overrideAccess: true });
    await expect(payload.create({ collection: "listas-de-precios", data: datosDeUnaLista(`${segunda}T12:00:00.000Z`), req, overrideAccess: true })).rejects.toThrow("falla simulada");
    vi.restoreAllMocks();

    const { totalDocs } = await payload.find({
      collection: "listas-de-precios",
      where: { vigenteDesde: { in: [`${primera}T12:00:00.000Z`, `${segunda}T12:00:00.000Z`] } },
      overrideAccess: true,
    });
    expect(totalDocs).toBe(0);
    expect(await entradasDesde(desde)).toEqual([]);
  });

  it("una lista cuya entrada falló no hace fallar la siguiente operación de la misma petición", async () => {
    const dueno = await crearAdministradorAxs();
    const [primera, segunda] = [dentroDe(51), dentroDe(52)];
    const original = payload.db.create.bind(payload.db);
    let fallos = 1;
    // Falla una sola vez: la entrada de la primera lista. La marca que deja esa falla en la petición no tiene que llegar a la segunda.
    vi.spyOn(payload.db, "create").mockImplementation(async (opciones) => {
      if (opciones.collection === "cambios-de-parametros" && fallos-- > 0) throw new Error("falla simulada");
      return original(opciones);
    });
    const req = await createLocalReq({ user: { ...dueno, collection: "usuarios" } }, payload);

    await expect(payload.create({ collection: "listas-de-precios", data: datosDeUnaLista(`${primera}T12:00:00.000Z`), req, overrideAccess: true })).rejects.toThrow("falla simulada");
    const lista = await payload.create({ collection: "listas-de-precios", data: datosDeUnaLista(`${segunda}T12:00:00.000Z`), req, overrideAccess: true });
    vi.restoreAllMocks();
    creadas.push(lista);

    const { docs } = await payload.find({ collection: "listas-de-precios", where: { vigenteDesde: { in: [`${primera}T12:00:00.000Z`, `${segunda}T12:00:00.000Z`] } }, overrideAccess: true });
    expect(docs.map((encontrada) => encontrada.id)).toEqual([lista.id]);
  });

  it("un cambio de parámetros sin transacción no se hace: no habría cómo deshacerlo si la entrada falla", async () => {
    // `payload.updateGlobal` no reenvía `disableTransaction` a la operación, así que la puerta se prueba con lo que recibe el hook
    // (los `args` de la operación) y con que el global lo tenga puesto.
    const mensaje = "Un cambio de parámetros no se hace sin transacción.";
    const hook = Parametros.hooks?.beforeOperation?.[0];
    const llamar = (args: unknown, operation = "update") =>
      hook?.({ args, operation, req: undefined, context: {}, global: undefined } as never);

    expect(Parametros.hooks?.beforeOperation).toEqual([rechazarCambioDeParametrosSinTransaccion]);
    expect(() => llamar({ disableTransaction: true })).toThrow(mensaje);
    expect(() => llamar({ disableTransaction: false })).not.toThrow();
    expect(() => llamar({})).not.toThrow();
    expect(() => llamar({ disableTransaction: true }, "read")).not.toThrow();
  });

  it("una lista de precios sola, creada o cambiada por id sin transacción, no se hace", async () => {
    const dueno = await crearAdministradorAxs();
    const lista = await crearLista(dueno, dentroDe(53));
    const mensaje = "Un cambio de una lista de precios no se hace sin transacción.";
    const desde = await idDelUltimoCambio();

    await expect(
      payload.create({ collection: "listas-de-precios", data: datosDeUnaLista(`${dentroDe(54)}T12:00:00.000Z`), disableTransaction: true, ...comoUsuario(dueno) }),
    ).rejects.toThrow(mensaje);
    await expect(
      payload.update({ collection: "listas-de-precios", id: lista.id, data: { descuentoAnual: 30 }, disableTransaction: true, overrideAccess: true, user: ACTOR_DE_SISTEMA }),
    ).rejects.toThrow(mensaje);

    expect((await payload.findByID({ collection: "listas-de-precios", id: lista.id, depth: 0, overrideAccess: true })).descuentoAnual).toBe(25);
    const { totalDocs } = await payload.find({ collection: "listas-de-precios", where: { vigenteDesde: { equals: `${dentroDe(54)}T12:00:00.000Z` } }, overrideAccess: true });
    expect(totalDocs).toBe(0);
    expect(await entradasDesde(desde)).toEqual([]);
  });

  it("el correo de quien cambia se lee una vez por cambio, no una vez por entrada", async () => {
    const dueno = await crearAdministradorAxs();
    const lecturasDePersonas = (espia: { mock: { calls: Array<[{ collection: string }]> } }) => espia.mock.calls.filter(([opciones]) => opciones.collection === "usuarios").length;

    const espia = vi.spyOn(payload.db, "findOne");
    await payload.updateGlobal({ slug: "parametros", data: { cobros: { diasDeGracia: 8, diasDeConservacion: 61, horasDeUnLinkDePago: 71 } }, ...comoUsuario(dueno) });
    const delGlobal = lecturasDePersonas(espia as never);
    espia.mockClear();
    const lista = await crearLista(dueno, dentroDe(55));
    const deLaLista = lecturasDePersonas(espia as never);
    vi.restoreAllMocks();

    expect(lista.id).toBeGreaterThan(0);
    // Un cambio de tres campos y una lista de once: una lectura por cambio, más la de `abrirElRegistro` en la lista.
    expect(delGlobal).toBe(1);
    expect(deLaLista).toBe(2);
    await volverAlInicial(dueno);
  });

  it("una edición en lote de listas cuya entrada no se pudo escribir se deshace entera", async () => {
    const dueno = await crearAdministradorAxs();
    const [a, b] = [await crearLista(dueno, dentroDe(47)), await crearLista(dueno, dentroDe(48))];
    const desde = await idDelUltimoCambio();
    // En lote, Payload no relanza el error de un documento: lo junta y confirma. Sin la comprobación del final, la primera
    // lista quedaría cambiada con su entrada y la segunda, cambiada sin ella.
    fallarLasEntradas((datos) => datos["referencia"] === dentroDe(48));

    await expect(
      payload.update({ collection: "listas-de-precios", where: { id: { in: [a.id, b.id] } }, data: { descuentoAnual: 30 }, ...comoUsuario(dueno) }),
    ).rejects.toThrow();
    vi.restoreAllMocks();

    const guardadas = await payload.find({ collection: "listas-de-precios", where: { id: { in: [a.id, b.id] } }, overrideAccess: true });
    expect(guardadas.docs.map((lista) => lista.descuentoAnual)).toEqual([25, 25]);
    expect(await entradasDesde(desde)).toEqual([]);
  });

  it("una edición en lote de listas sin transacción no se hace", async () => {
    const dueno = await crearAdministradorAxs();
    const a = await crearLista(dueno, dentroDe(49));

    await expect(
      payload.update({ collection: "listas-de-precios", where: { id: { equals: a.id } }, data: { descuentoAnual: 30 }, disableTransaction: true, ...comoUsuario(dueno) }),
    ).rejects.toThrow("Una edición o un borrado de varias listas de precios no se hace sin transacción.");

    expect((await payload.findByID({ collection: "listas-de-precios", id: a.id, depth: 0, overrideAccess: true })).descuentoAnual).toBe(25);
  });
});
