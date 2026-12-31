import { createLocalReq } from "payload";
import type { Payload, PayloadRequest } from "payload";
import { sql } from "@payloadcms/db-postgres";
import { beforeAll, describe, expect, it } from "vitest";
import {
  CORREOS_INICIALES_DEL_ALTA,
  MARCAS_DE_LOS_CORREOS_DEL_ALTA,
  TEXTO_INICIAL_DE_LAS_CONDICIONES,
  TIPOS_DE_CORREO_DEL_ALTA,
  versionDeLasCondiciones,
} from "@/altas/textos";
import { CORREOS_INICIALES, TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE, mensajeDeMarcaDesconocida } from "@/cobros/textos";
import { PARAMETROS_NUMERICOS_DEL_ALTA, diasDeCobros, parametrosDeAltas, textosDeCobros } from "@/globals/Parametros";
import type { CambioDeParametro } from "@/payload-types";
import { crearAdministradorAxs, crearClienta, crearDuena, crearEditora, obtenerPayloadDeTest } from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * Los parámetros del alta con vista previa (tarea 4 del proyecto, sección 17 del diseño, D72): el grupo `altas` del global
 * `parametros` nace con los valores de la sección 17, cada campo numérico rechaza lo que se sale de su rango con su mensaje en
 * castellano, los rubros abiertos no quedan vacíos, cada correo solo lleva las marcas de su tipo y cada cambio deja su entrada en
 * `cambios-de-parametros`. La base del archivo es una sola: los tests de abajo cambian los parámetros y los devuelven a su valor
 * inicial al terminar, y el primero lee los iniciales sin que nadie los haya tocado.
 */

/** Los valores iniciales de la sección 17 del diseño, escritos acá a mano para que un cambio en el código no los arrastre. */
const INICIALES = {
  diasDeLaVistaPrevia: 7,
  horasDeUnaVistaPreviaNoReabierta: 24,
  consultasPorDiaSinAgrupar: 10,
  altasPorDireccionPorDia: 5,
  consultasPorDireccionPorDia: 5,
  vistasPreviasAbiertasMaximas: 300,
  horasDeLaClaveDeLosAccesos: 72,
  diasDeConservacionDeConsultas: 180,
};

/** El mensaje que dice el panel: se escribe la lista a mano para un solo caso y, para el resto, con la función de cobros (ya probada aparte). */
const MENSAJE_DE_MARCA = (marca: string, permitidas: readonly string[]) =>
  permitidas.length === 1 ? `La marca {${marca}} no existe. Se pueden usar {${permitidas[0]}}.` : mensajeDeMarcaDesconocida(marca, permitidas);

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function peticionInterna(): Promise<PayloadRequest> {
  return createLocalReq({}, payload);
}

/** Guarda parte del grupo `altas` como lo hace el panel: por REST, con la sesión de esa persona. */
async function guardar(como: UsuarioDeTest, altas: Record<string, unknown>): Promise<Response> {
  return pedir("POST", "/api/globals/parametros", { como, json: { altas } });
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
  const respuesta = await guardar(como, {
    ...INICIALES,
    altaSolaAbierta: true,
    rubrosAbiertos: ["marcaPersonal", "perfumes"],
    condiciones: TEXTO_INICIAL_DE_LAS_CONDICIONES,
    correos: CORREOS_INICIALES_DEL_ALTA,
  });
  expect(respuesta.status).toBe(200);
}

describe("cada parámetro del alta nace con su valor inicial", () => {
  // Este describe va primero: los de abajo cambian los valores guardados.
  it("el alta sola nace abierta, con todos los rubros genéricos y los números de la sección 17", async () => {
    const parametros = await parametrosDeAltas(await peticionInterna());

    expect(parametros).toMatchObject({ altaSolaAbierta: true, ...INICIALES });
    // En una base nueva, comercios nace abierto como los otros (diseño del molde de comercios, 5.5).
    expect(parametros.rubrosAbiertos).toEqual(["marcaPersonal", "perfumes", "comercios"]);
  });

  it("las condiciones y cada correo nacen con el texto del código, y su versión es la del texto", async () => {
    const parametros = await parametrosDeAltas(await peticionInterna());

    expect(parametros.condiciones).toBe(TEXTO_INICIAL_DE_LAS_CONDICIONES);
    expect(versionDeLasCondiciones(parametros.condiciones)).toBe(versionDeLasCondiciones(TEXTO_INICIAL_DE_LAS_CONDICIONES));
    expect(parametros.correos).toEqual(CORREOS_INICIALES_DEL_ALTA);
    expect(Object.keys(parametros.correos)).toEqual([...TIPOS_DE_CORREO_DEL_ALTA]);
  });

  it("la tabla de los números del código tiene los del diseño", () => {
    expect(PARAMETROS_NUMERICOS_DEL_ALTA.map((parametro) => [parametro.name, parametro.inicial])).toEqual(Object.entries(INICIALES));
  });

  it("los valores por defecto de las columnas de la base son los mismos: la fila que ya existía los toma sin que nadie los cargue", async () => {
    const { rows } = await payload.db.drizzle.execute(sql`
      SELECT column_name, column_default, is_nullable FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'parametros' AND column_name LIKE 'altas\\_%' ORDER BY column_name`);
    const porDefecto = rows.map((fila) => String(fila["column_default"]));
    const numeros = porDefecto.filter((valor) => /^\d+$/.test(valor)).map(Number);
    const textos = porDefecto
      .map((valor) => /^'(.*)'::character varying$/s.exec(valor)?.[1]?.replaceAll("''", "'"))
      .filter((texto): texto is string => texto !== undefined);

    expect(numeros.sort((a, b) => a - b)).toEqual(Object.values(INICIALES).sort((a, b) => a - b));
    expect(porDefecto).toContain("true");
    expect(textos.sort()).toEqual(
      [
        TEXTO_INICIAL_DE_LAS_CONDICIONES,
        ...TIPOS_DE_CORREO_DEL_ALTA.flatMap((tipo) => [CORREOS_INICIALES_DEL_ALTA[tipo].asunto, CORREOS_INICIALES_DEL_ALTA[tipo].cuerpo]),
      ].sort(),
    );
    // 1 casilla, 8 números, las condiciones y 14 textos de correo, todos con valor por defecto y ninguno admite nulo.
    expect(rows).toHaveLength(1 + 8 + 1 + 14);
    expect(rows.every((fila) => fila["is_nullable"] === "NO")).toBe(true);
  });

  it("ningún texto inicial lleva raya larga ni dice «clienta»", async () => {
    const { condiciones, correos } = await parametrosDeAltas(await peticionInterna());
    const todos = [condiciones, ...Object.values(correos).flatMap((correo) => [correo.asunto, correo.cuerpo])];

    expect(todos).toHaveLength(1 + 14);
    for (const texto of todos) {
      expect(texto).not.toContain("—");
      expect(texto).not.toMatch(/clienta/i);
    }
  });
});

describe("cada parámetro del alta rechaza un valor fuera de su rango con su mensaje en castellano", () => {
  const RANGOS: Array<{ campo: keyof typeof INICIALES; minimo: number; maximo: number; mensaje: string; entero: string }> = [
    { campo: "diasDeLaVistaPrevia", minimo: 1, maximo: 30, mensaje: "Los días de la vista previa van de 1 a 30.", entero: "días" },
    {
      campo: "horasDeUnaVistaPreviaNoReabierta",
      minimo: 1,
      maximo: 168,
      mensaje: "Las horas de una vista previa que nadie volvió a abrir van de 1 a 168.",
      entero: "horas",
    },
    { campo: "consultasPorDiaSinAgrupar", minimo: 1, maximo: 100, mensaje: "Las consultas por día sin agrupar van de 1 a 100.", entero: "consultas" },
    { campo: "altasPorDireccionPorDia", minimo: 1, maximo: 50, mensaje: "Las altas por dirección por día van de 1 a 50.", entero: "altas" },
    { campo: "consultasPorDireccionPorDia", minimo: 1, maximo: 50, mensaje: "Las consultas por dirección por día van de 1 a 50.", entero: "consultas" },
    {
      campo: "vistasPreviasAbiertasMaximas",
      minimo: 10,
      maximo: 5000,
      mensaje: "Las vistas previas abiertas como máximo van de 10 a 5000.",
      entero: "vistas previas",
    },
    { campo: "horasDeLaClaveDeLosAccesos", minimo: 1, maximo: 168, mensaje: "Las horas de la contraseña de los accesos van de 1 a 168.", entero: "horas" },
    {
      campo: "diasDeConservacionDeConsultas",
      minimo: 30,
      maximo: 730,
      mensaje: "Los días de conservación de las consultas van de 30 a 730.",
      entero: "días",
    },
  ];

  it("la tabla cubre cada parámetro numérico del código, con su rango y su valor inicial", () => {
    expect(RANGOS.map((rango) => rango.campo).sort()).toEqual(PARAMETROS_NUMERICOS_DEL_ALTA.map((parametro) => parametro.name).sort());
    for (const rango of RANGOS) {
      const parametro = PARAMETROS_NUMERICOS_DEL_ALTA.find((candidato) => candidato.name === rango.campo)!;
      expect([parametro.minimo, parametro.maximo, parametro.inicial]).toEqual([rango.minimo, rango.maximo, INICIALES[rango.campo]]);
    }
  });

  for (const rango of RANGOS) {
    it(`${rango.campo} va de ${rango.minimo} a ${rango.maximo} y lo dice en castellano`, async () => {
      const dueno = await crearAdministradorAxs();

      for (const valor of [rango.minimo - 1, rango.maximo + 1]) {
        const respuesta = await guardar(dueno, { [rango.campo]: valor });
        expect(respuesta.status, `${rango.campo} = ${valor}`).toBe(400);
        expect(await erroresPorCampo(respuesta)).toEqual([expect.objectContaining({ path: `altas.${rango.campo}`, message: rango.mensaje })]);
      }
      const conDecimales = await guardar(dueno, { [rango.campo]: rango.minimo + 0.5 });
      expect(conDecimales.status).toBe(400);
      expect(await erroresPorCampo(conDecimales)).toEqual([
        expect.objectContaining({ path: `altas.${rango.campo}`, message: `Tiene que ser un número entero de ${rango.entero}.` }),
      ]);
      expect((await parametrosDeAltas(await peticionInterna()))[rango.campo]).toBe(INICIALES[rango.campo]);

      // Los dos topes sí valen.
      for (const valor of [rango.minimo, rango.maximo]) {
        expect((await guardar(dueno, { [rango.campo]: valor })).status, `${rango.campo} = ${valor}`).toBe(200);
        expect((await parametrosDeAltas(await peticionInterna()))[rango.campo]).toBe(valor);
      }
      await volverAlInicial(dueno);
    });
  }

  it("horasDeLaClaveDeLosAccesos no pasa de una semana: es el tope de una provisoria", async () => {
    const dueno = await crearAdministradorAxs();

    const ciento69 = await guardar(dueno, { horasDeLaClaveDeLosAccesos: 169 });

    expect(ciento69.status).toBe(400);
    expect(await erroresPorCampo(ciento69)).toEqual([expect.objectContaining({ path: "altas.horasDeLaClaveDeLosAccesos" })]);
    expect((await parametrosDeAltas(await peticionInterna())).horasDeLaClaveDeLosAccesos).toBe(72);
  });

  it("las condiciones van de 200 a 20000 caracteres y lo dicen en castellano", async () => {
    const dueno = await crearAdministradorAxs();
    const mensaje = "Las condiciones van de 200 a 20000 caracteres.";

    for (const valor of ["Corto", "a".repeat(199), "a".repeat(20001)]) {
      const respuesta = await guardar(dueno, { condiciones: valor });
      expect(respuesta.status, `${valor.length} caracteres`).toBe(400);
      expect(await erroresPorCampo(respuesta)).toEqual([expect.objectContaining({ path: "altas.condiciones", message: mensaje })]);
    }
    expect((await parametrosDeAltas(await peticionInterna())).condiciones).toBe(TEXTO_INICIAL_DE_LAS_CONDICIONES);

    for (const largo of [200, 20000]) {
      expect((await guardar(dueno, { condiciones: "a".repeat(largo) })).status, `${largo} caracteres`).toBe(200);
      expect((await parametrosDeAltas(await peticionInterna())).condiciones).toHaveLength(largo);
    }
    await volverAlInicial(dueno);
  });

  it("el alta sola se cierra y se vuelve a abrir sin tocar nada más", async () => {
    const dueno = await crearAdministradorAxs();

    expect((await guardar(dueno, { altaSolaAbierta: false })).status).toBe(200);
    expect(await parametrosDeAltas(await peticionInterna())).toMatchObject({ altaSolaAbierta: false, ...INICIALES });

    await volverAlInicial(dueno);
    expect((await parametrosDeAltas(await peticionInterna())).altaSolaAbierta).toBe(true);
  });
});

describe("los rubros abiertos", () => {
  it("rubrosAbiertos no queda vacío: un alta sin rubros no tendría nada que ofrecer", async () => {
    const dueno = await crearAdministradorAxs();

    const vacio = await guardar(dueno, { rubrosAbiertos: [] });

    expect(vacio.status).toBe(400);
    expect(await erroresPorCampo(vacio)).toEqual([
      expect.objectContaining({ path: "altas.rubrosAbiertos", message: "Tiene que quedar al menos un rubro abierto." }),
    ]);
    expect((await parametrosDeAltas(await peticionInterna())).rubrosAbiertos).toEqual(["marcaPersonal", "perfumes"]);
  });

  it("un rubro que no es de un molde genérico no se guarda", async () => {
    const dueno = await crearAdministradorAxs();

    for (const rubro of ["restaurantes", "sabrina", "decants"]) {
      const respuesta = await guardar(dueno, { rubrosAbiertos: [rubro] });
      expect(respuesta.status, rubro).toBe(400);
    }
    expect((await parametrosDeAltas(await peticionInterna())).rubrosAbiertos).toEqual(["marcaPersonal", "perfumes"]);
  });

  it("se cierra un rubro y queda el otro; se vuelven a abrir los dos", async () => {
    const dueno = await crearAdministradorAxs();

    expect((await guardar(dueno, { rubrosAbiertos: ["perfumes"] })).status).toBe(200);
    expect((await parametrosDeAltas(await peticionInterna())).rubrosAbiertos).toEqual(["perfumes"]);

    expect((await guardar(dueno, { rubrosAbiertos: ["marcaPersonal", "perfumes"] })).status).toBe(200);
    expect((await parametrosDeAltas(await peticionInterna())).rubrosAbiertos).toEqual(["marcaPersonal", "perfumes"]);
  });
});

describe("los correos del alta solo llevan las marcas que existen", () => {
  it("una marca que no existe en el correo accesos no se guarda, ni en el asunto ni en el cuerpo", async () => {
    const dueno = await crearAdministradorAxs();
    const permitidas = MARCAS_DE_LOS_CORREOS_DEL_ALTA.accesos;

    const enElCuerpo = await guardar(dueno, { correos: { accesos: { cuerpo: "Hola {nombre}. Llamanos al {telefono}." } } });
    const enElAsunto = await guardar(dueno, { correos: { accesos: { asunto: "Tus accesos, {nombre} y {numero}" } } });

    expect(enElCuerpo.status).toBe(400);
    expect(await erroresPorCampo(enElCuerpo)).toEqual([
      expect.objectContaining({ path: "altas.correos.accesos.cuerpo", message: MENSAJE_DE_MARCA("telefono", permitidas) }),
    ]);
    expect(enElAsunto.status).toBe(400);
    expect(await erroresPorCampo(enElAsunto)).toEqual([
      expect.objectContaining({ path: "altas.correos.accesos.asunto", message: MENSAJE_DE_MARCA("numero", permitidas) }),
    ]);
    expect((await parametrosDeAltas(await peticionInterna())).correos.accesos).toEqual(CORREOS_INICIALES_DEL_ALTA.accesos);
  });

  it("cada tipo de correo acepta todas sus marcas y rechaza las de los otros", async () => {
    const dueno = await crearAdministradorAxs();

    for (const tipo of TIPOS_DE_CORREO_DEL_ALTA) {
      const propias = MARCAS_DE_LOS_CORREOS_DEL_ALTA[tipo];
      const conTodas = `Hola ${propias.map((marca) => `{${marca}}`).join(" ")}`;
      const ajenas = [...new Set(TIPOS_DE_CORREO_DEL_ALTA.flatMap((otro) => MARCAS_DE_LOS_CORREOS_DEL_ALTA[otro]))].filter((marca) => !propias.includes(marca));

      expect((await guardar(dueno, { correos: { [tipo]: { cuerpo: conTodas } } })).status, tipo).toBe(200);
      expect((await parametrosDeAltas(await peticionInterna())).correos[tipo].cuerpo).toBe(conTodas);
      for (const marca of ajenas) {
        const respuesta = await guardar(dueno, { correos: { [tipo]: { asunto: `Aviso {${marca}}` } } });
        expect(respuesta.status, `${tipo} con {${marca}}`).toBe(400);
        expect(await erroresPorCampo(respuesta)).toEqual([
          expect.objectContaining({ path: `altas.correos.${tipo}.asunto`, message: MENSAJE_DE_MARCA(marca, propias) }),
        ]);
      }
      await guardar(dueno, { correos: { [tipo]: CORREOS_INICIALES_DEL_ALTA[tipo] } });
    }
  });

  it("{arrepentimiento} no es una marca permitida en ningún correo del alta: el pie lo pone quien manda (D66)", async () => {
    const dueno = await crearAdministradorAxs();

    for (const tipo of TIPOS_DE_CORREO_DEL_ALTA) {
      for (const parte of ["asunto", "cuerpo"] as const) {
        const respuesta = await guardar(dueno, { correos: { [tipo]: { [parte]: "Si querés arrepentirte: {arrepentimiento}" } } });
        expect(respuesta.status, `${tipo}.${parte}`).toBe(400);
        expect(await erroresPorCampo(respuesta)).toEqual([
          expect.objectContaining({
            path: `altas.correos.${tipo}.${parte}`,
            message: MENSAJE_DE_MARCA("arrepentimiento", MARCAS_DE_LOS_CORREOS_DEL_ALTA[tipo]),
          }),
        ]);
      }
    }
    expect((await parametrosDeAltas(await peticionInterna())).correos).toEqual(CORREOS_INICIALES_DEL_ALTA);
  });

  it("el asunto tiene hasta 120 caracteres y el cuerpo hasta 2000", async () => {
    const dueno = await crearAdministradorAxs();

    const asunto = await guardar(dueno, { correos: { altaPagada: { asunto: "a".repeat(121) } } });
    const cuerpo = await guardar(dueno, { correos: { altaPagada: { cuerpo: "a".repeat(2001) } } });

    expect(await erroresPorCampo(asunto)).toEqual([
      expect.objectContaining({ path: "altas.correos.altaPagada.asunto", message: "El asunto de un correo tiene hasta 120 caracteres." }),
    ]);
    expect(await erroresPorCampo(cuerpo)).toEqual([
      expect.objectContaining({ path: "altas.correos.altaPagada.cuerpo", message: "El cuerpo de un correo tiene hasta 2000 caracteres." }),
    ]);
    expect((await guardar(dueno, { correos: { altaPagada: { asunto: "a".repeat(120), cuerpo: "a".repeat(2000) } } })).status).toBe(200);
    await volverAlInicial(dueno);
  });

  it("cambiar el asunto o el cuerpo de un correo deja el de los demás como estaba", async () => {
    const dueno = await crearAdministradorAxs();

    expect((await guardar(dueno, { correos: { enlaceDeAlta: { asunto: "Tu vista previa te espera" } } })).status).toBe(200);

    const { correos } = await parametrosDeAltas(await peticionInterna());
    expect(correos.enlaceDeAlta).toEqual({ asunto: "Tu vista previa te espera", cuerpo: CORREOS_INICIALES_DEL_ALTA.enlaceDeAlta.cuerpo });
    expect(correos.accesos).toEqual(CORREOS_INICIALES_DEL_ALTA.accesos);
    await volverAlInicial(dueno);
  });
});

describe("cada cambio de un parámetro del alta deja su entrada", () => {
  it("cambiar un parámetro de altas deja su entrada en cambios-de-parametros, con antes, después y autor", async () => {
    const dueno = await crearAdministradorAxs();
    const desde = await idDelUltimoCambio();

    const respuesta = await guardar(dueno, { diasDeLaVistaPrevia: 10 });

    expect(respuesta.status).toBe(200);
    const entradas = await entradasDesde(desde);
    expect(entradas).toHaveLength(1);
    expect(entradas[0]).toMatchObject({
      objeto: "parametros",
      referencia: null,
      campo: "altas.diasDeLaVistaPrevia",
      antes: 7,
      despues: 10,
      autor: dueno.id,
      porSistema: false,
      correoDelAutor: dueno.email,
    });
    await volverAlInicial(dueno);
  });

  it("una entrada por campo que cambió: lo que se manda igual a lo guardado no deja ninguna", async () => {
    const dueno = await crearAdministradorAxs();
    const desde = await idDelUltimoCambio();

    expect((await guardar(dueno, { diasDeLaVistaPrevia: 7, altasPorDireccionPorDia: 8, altaSolaAbierta: true })).status).toBe(200);

    expect((await entradasDesde(desde)).map((entrada) => [entrada.campo, entrada.antes, entrada.despues])).toEqual([
      ["altas.altasPorDireccionPorDia", 5, 8],
    ]);
    const despues = await idDelUltimoCambio();
    expect((await guardar(dueno, { altasPorDireccionPorDia: 8 })).status).toBe(200);
    expect(await entradasDesde(despues)).toEqual([]);
    await volverAlInicial(dueno);
  });

  it("los rubros abiertos se anotan como lista, y volver a mandar la misma lista no deja ninguna entrada", async () => {
    const dueno = await crearAdministradorAxs();
    const desde = await idDelUltimoCambio();

    expect((await guardar(dueno, { rubrosAbiertos: ["perfumes"] })).status).toBe(200);

    expect((await entradasDesde(desde)).map((entrada) => [entrada.campo, entrada.antes, entrada.despues])).toEqual([
      ["altas.rubrosAbiertos", ["marcaPersonal", "perfumes"], ["perfumes"]],
    ]);
    const despues = await idDelUltimoCambio();
    expect((await guardar(dueno, { rubrosAbiertos: ["perfumes"], diasDeLaVistaPrevia: 7 })).status).toBe(200);
    expect(await entradasDesde(despues)).toEqual([]);
    await volverAlInicial(dueno);
  });

  it("un cambio de las condiciones o de un correo se anota con su texto de antes", async () => {
    const dueno = await crearAdministradorAxs();
    const desde = await idDelUltimoCambio();

    expect((await guardar(dueno, { correos: { topeDeVistasPrevias: { asunto: "Llegamos al tope" } } })).status).toBe(200);

    expect((await entradasDesde(desde)).map((entrada) => [entrada.campo, entrada.antes, entrada.despues])).toEqual([
      ["altas.correos.topeDeVistasPrevias.asunto", CORREOS_INICIALES_DEL_ALTA.topeDeVistasPrevias.asunto, "Llegamos al tope"],
    ]);
    await volverAlInicial(dueno);
  });
});

describe("quién cambia los parámetros del alta", () => {
  it("una persona sin parametros.editar no los cambia: ni una Titular ni una Editora", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const editora = await crearEditora(clienta);
    const desde = await idDelUltimoCambio();

    const deLaTitular = await guardar(titular, { altaSolaAbierta: false, diasDeLaVistaPrevia: 30 });
    const deLaEditora = await guardar(editora, { rubrosAbiertos: ["perfumes"] });
    const sinSesion = await pedir("POST", "/api/globals/parametros", { json: { altas: { altaSolaAbierta: false } } });

    expect([deLaTitular.status, deLaEditora.status, sinSesion.status]).toEqual([403, 403, 403]);
    expect(await parametrosDeAltas(await peticionInterna())).toMatchObject({ altaSolaAbierta: true, ...INICIALES });
    expect(await entradasDesde(desde)).toEqual([]);
  });
});

describe("los parámetros de cobros siguen con sus valores y sus mensajes", () => {
  it("la generalización del armado no cambió los campos de cobros: mismos valores iniciales y mismos mensajes", async () => {
    const dueno = await crearAdministradorAxs();
    const req = await peticionInterna();

    expect(await diasDeCobros(req)).toEqual({
      diasDeGracia: 7,
      diasDeConservacion: 60,
      diasDeAvisoAntesDeBorrar: 7,
      diasDeAvisoDeAumento: 30,
      diasDeArrepentimiento: 10,
      diasDeAvisoDeRenovacion: 5,
      horasDeUnLinkDePago: 72,
    });
    const textos = await textosDeCobros(req);
    expect(textos.textoDelSitioNoDisponible).toBe(TEXTO_INICIAL_DEL_SITIO_NO_DISPONIBLE);
    expect(textos.correos).toEqual(CORREOS_INICIALES);

    const fuera = await pedir("POST", "/api/globals/parametros", { como: dueno, json: { cobros: { diasDeGracia: 31 } } });
    expect(await erroresPorCampo(fuera)).toEqual([expect.objectContaining({ path: "cobros.diasDeGracia", message: "Los días de gracia van de 1 a 30." })]);
    const marca = await pedir("POST", "/api/globals/parametros", {
      como: dueno,
      json: { cobros: { correos: { pagoRecibido: { cuerpo: "Hola {telefono}" } } } },
    });
    expect(await erroresPorCampo(marca)).toEqual([
      expect.objectContaining({
        path: "cobros.correos.pagoRecibido.cuerpo",
        message: "La marca {telefono} no existe. Se pueden usar {cliente}, {sitio}, {monto}, {fecha} y {enlace}.",
      }),
    ]);
    const entero = await pedir("POST", "/api/globals/parametros", { como: dueno, json: { cobros: { horasDeUnLinkDePago: 1.5 } } });
    expect(await erroresPorCampo(entero)).toEqual([
      expect.objectContaining({ path: "cobros.horasDeUnLinkDePago", message: "Tiene que ser un número entero de horas." }),
    ]);
  });
});
