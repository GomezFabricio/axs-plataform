import type { Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { sumarDias, diaArgentino } from "@/cobros/dominio/periodos";
import { precioDeLista } from "@/cobros/dominio/cotizacion";
import { aListaParaCotizar, buscarCupon, listaVigente, proximaLista } from "@/cobros/servicios/listaVigente";
import type { ListaDePrecios } from "@/payload-types";
import {
  crearClienta,
  crearCupon,
  crearDuena,
  crearListaDePrecios,
  crearPerfil,
  crearPersona,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDeSistema,
  quitarListaDePrecios,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * Las listas de precios y los cupones (tarea 4 del proyecto de suscripciones y cobros, secciones 5 y 13 del diseño). La base de
 * cada archivo nace con la lista inicial que carga la migración (1 de diciembre de 2026); los tests que arman otras las quitan al
 * terminar, directo de la base, porque por la API una lista que ya empezó o que ya se avisó no se borra.
 */

const MENSAJE_DE_LISTA_VIGENTE = "Una lista de precios que ya empezó no se cambia: creá una nueva.";
const MENSAJE_DE_LISTA_AVISADA = "Una lista de precios que ya se avisó no se cambia: creá una nueva.";
const MENSAJE_DE_CODIGO = "El código va de 6 a 20 letras o números.";
const MENSAJE_DE_PORCENTAJE = "El descuento va de 1 a 90 por ciento.";
const MENSAJE_DE_MONTO = "El descuento tiene que ser menor que el precio al que se aplica.";
const MENSAJE_DE_MONTO_ENTERO = "El descuento es un monto entero en pesos, de 1 en adelante.";

/** Los días de aviso de un aumento: el valor inicial del parámetro `diasDeAvisoDeAumento` (los tests de `parametros.test.ts` lo cambian en su propio archivo). */
const DIAS_DE_AVISO = 30;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Las listas que cada test arma: se quitan solas al terminar, también si el test falla. */
const creadas: ListaDePrecios[] = [];

async function lista(vigenteDesde: string, resto: Partial<Omit<ListaDePrecios, "vigenteDesde">> = {}): Promise<ListaDePrecios> {
  const nueva = await crearListaDePrecios({ vigenteDesde, ...resto });
  creadas.push(nueva);
  return nueva;
}

afterEach(async () => {
  for (const nueva of creadas.splice(0)) await quitarListaDePrecios(nueva);
});

/** El día de Argentina que queda `dias` días después de hoy, `AAAA-MM-DD`. */
function dentroDe(dias: number): string {
  return diaArgentino(sumarDias(new Date(), dias));
}

/** Los datos para crear una lista por la API, con la fecha pedida. */
function datosDeUnaLista(vigenteDesde: string): Omit<ListaDePrecios, "id" | "updatedAt" | "createdAt"> {
  const extra = (nombre: string, monto: number) => ({ nombre, descripcion: `${nombre} de prueba`, monto, desde: false });
  return {
    vigenteDesde,
    generico: { nombre: "Plan genérico", descripcion: "El plan genérico.", mensual: 31900 },
    aMedida: { nombre: "Plan a medida", descripcion: "El plan a medida.", mensual: 52900, diseno: 300000, cuotasDelDiseno: 3 },
    descuentoAnual: 20,
    extras: {
      seccionAdicional: extra("Sección adicional", 25000),
      seccionNueva: extra("Sección nueva a medida", 80000),
      cargaDeContenido: extra("Carga del contenido", 40000),
      dominio: extra("Configuración del dominio", 15000),
      productoDeLujo: extra("Producto nuevo en una sección de lujo", 40000),
    },
  };
}

/**
 * El mensaje con que se rechazó una operación: el de cada campo inválido si es un error de validación (Payload deja en `message`
 * solo «The following field is invalid») y el del error mismo si no. «no se rechazó» si salió bien.
 */
async function mensajeDe(operacion: Promise<unknown>): Promise<string> {
  try {
    await operacion;
  } catch (error) {
    const deCampos = (error as { data?: { errors?: Array<{ message?: string }> } }).data?.errors;
    if (Array.isArray(deCampos) && deCampos.length > 0) return deCampos.map((campo) => campo.message).join(" ");
    return error instanceof Error ? error.message : String(error);
  }
  return "no se rechazó";
}

async function personaDeAxs(permisos: Parameters<typeof crearPerfil>[0]["permisos"]): Promise<UsuarioDeTest> {
  const perfil = await crearPerfil({ tipo: "axs", permisos });
  return crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
}

describe("la lista inicial que carga la migración", () => {
  it("la migración carga la lista inicial con los precios del modelo", async () => {
    const { docs } = await payload.find({
      collection: "listas-de-precios",
      where: { vigenteDesde: { less_than_equal: "2026-12-01T23:59:59.999Z" } },
      overrideAccess: true,
    });

    expect(docs).toHaveLength(1);
    const inicial = docs[0]!;
    expect(inicial.vigenteDesde.slice(0, 10)).toBe("2026-12-01");
    expect(inicial.primerAvisoEn ?? null).toBeNull();
    expect(inicial.generico.mensual).toBe(29900);
    expect(inicial.aMedida).toMatchObject({ mensual: 49900, diseno: 300000, cuotasDelDiseno: 3 });
    expect(inicial.descuentoAnual).toBe(20);
    expect(inicial.extras.seccionAdicional.monto).toBe(25000);
    expect(inicial.extras.seccionNueva).toMatchObject({ monto: 80000, desde: true });
    expect(inicial.extras.cargaDeContenido.monto).toBe(40000);
    expect(inicial.extras.dominio.monto).toBe(15000);
    expect(inicial.extras.productoDeLujo).toMatchObject({ monto: 40000, desde: true });
    expect(inicial.extras.seccionAdicional.desde).toBe(false);
  });

  it("cada plan y cada extra de la lista inicial lleva su nombre y su descripción, sin raya larga", async () => {
    const inicial = await listaVigente(await peticionDeSistema(), new Date("2026-12-15T15:00:00Z"));
    const textos = [
      inicial.generico.nombre,
      inicial.generico.descripcion,
      inicial.aMedida.nombre,
      inicial.aMedida.descripcion,
      ...Object.values(inicial.extras).flatMap((extra) => [extra.nombre, extra.descripcion]),
    ];

    expect(inicial.generico.nombre).toBe("Plan genérico");
    expect(inicial.aMedida.nombre).toBe("Plan a medida");
    expect(inicial.extras.seccionAdicional.nombre).toBe("Sección adicional");
    expect(textos).toHaveLength(14);
    for (const texto of textos) {
      expect(texto, "un texto de la lista inicial").toBeTruthy();
      expect(texto).not.toContain("—");
      expect(texto).not.toMatch(/clienta/i);
    }
  });

  it("con la lista inicial, el anual da los precios del modelo: 287040 y 479040", async () => {
    const inicial = aListaParaCotizar(await listaVigente(await peticionDeSistema(), new Date("2026-12-15T15:00:00Z")));

    expect(precioDeLista(inicial, "generico", "anual")).toBe(287040);
    expect(precioDeLista(inicial, "aMedida", "anual")).toBe(479040);
    expect(precioDeLista(inicial, "generico", "mensual")).toBe(29900);
    expect(inicial.aMedida).toMatchObject({ diseno: 300000, cuotasDelDiseno: 3 });
  });
});

describe("la lista vigente", () => {
  it("vale la última lista que ya empezó, no la que viene", async () => {
    const marzo = await lista("2027-03-01T12:00:00.000Z", { generico: { nombre: "Plan genérico", descripcion: "Marzo.", mensual: 31900 } });
    await lista("2027-06-01T12:00:00.000Z", { generico: { nombre: "Plan genérico", descripcion: "Junio.", mensual: 35000 } });
    const req = await peticionDeSistema();

    expect((await listaVigente(req, new Date("2027-03-15T15:00:00Z"))).id).toBe(marzo.id);
    expect((await listaVigente(req, new Date("2027-02-10T15:00:00Z"))).vigenteDesde.slice(0, 10)).toBe("2026-12-01");
    expect((await listaVigente(req, new Date("2027-07-01T15:00:00Z"))).generico.mensual).toBe(35000);
  });

  it("el día de una lista empieza a las 00:00 de Argentina, no a las 00:00 de UTC", async () => {
    const marzo = await lista("2027-03-01T12:00:00.000Z");
    const req = await peticionDeSistema();

    // 28 de febrero a las 23:59 de Argentina son las 02:59 UTC del 1 de marzo.
    expect((await listaVigente(req, new Date("2027-03-01T02:59:59.999Z"))).id).not.toBe(marzo.id);
    expect((await listaVigente(req, new Date("2027-03-01T03:00:00.000Z"))).id).toBe(marzo.id);
  });

  it("la lista nueva puede estar escrita a las 00:00 UTC o a las 12:00 UTC: vale el mismo día", async () => {
    const aLaMedianoche = await lista("2027-04-01T00:00:00.000Z");
    const req = await peticionDeSistema();

    expect((await listaVigente(req, new Date("2027-04-01T03:00:00.000Z"))).id).toBe(aLaMedianoche.id);
    expect((await listaVigente(req, new Date("2027-03-31T20:00:00.000Z"))).id).not.toBe(aLaMedianoche.id);
  });

  it("sin ninguna lista que ya haya empezado, lanza «No hay lista de precios vigente.»", async () => {
    await expect(listaVigente(await peticionDeSistema(), new Date("2026-11-30T15:00:00Z"))).rejects.toThrow("No hay lista de precios vigente.");
  });

  it("la próxima lista es la primera que todavía no empezó; sin ninguna, null", async () => {
    await lista("2027-06-01T12:00:00.000Z");
    const septiembre = await lista("2027-09-01T12:00:00.000Z");
    const req = await peticionDeSistema();

    expect((await proximaLista(req, new Date("2027-03-15T15:00:00Z")))?.vigenteDesde.slice(0, 10)).toBe("2027-06-01");
    expect((await proximaLista(req, new Date("2027-06-01T03:00:00Z")))?.id).toBe(septiembre.id);
    expect(await proximaLista(req, new Date("2027-09-01T03:00:00Z"))).toBeNull();
  });

  it("aListaParaCotizar pasa los montos a pesos enteros y deja afuera los textos", async () => {
    const marzo = await lista("2027-03-01T12:00:00.000Z");

    expect(aListaParaCotizar(marzo)).toEqual({
      generico: { mensual: 29900 },
      aMedida: { mensual: 49900, diseno: 300000, cuotasDelDiseno: 3 },
      descuentoAnual: 20,
    });
  });
});

describe("las listas de precios no se cambian cuando ya rigen o ya se avisaron", () => {
  it("una lista vigente no se edita ni se borra, tampoco con overrideAccess", async () => {
    const vigente = await lista("2026-12-05T12:00:00.000Z");

    expect(
      await mensajeDe(payload.update({ collection: "listas-de-precios", id: vigente.id, data: { descuentoAnual: 10 }, overrideAccess: true })),
    ).toBe(MENSAJE_DE_LISTA_VIGENTE);
    expect(await mensajeDe(payload.delete({ collection: "listas-de-precios", id: vigente.id, overrideAccess: true }))).toBe(MENSAJE_DE_LISTA_VIGENTE);

    const guardada = await payload.findByID({ collection: "listas-de-precios", id: vigente.id, overrideAccess: true });
    expect(guardada.descuentoAnual).toBe(20);
  });

  it("la lista inicial tampoco se edita ni se borra", async () => {
    const { docs } = await payload.find({ collection: "listas-de-precios", where: { vigenteDesde: { less_than_equal: "2026-12-01T23:59:59.999Z" } }, overrideAccess: true });
    const inicial = docs[0]!;

    expect(await mensajeDe(payload.update({ collection: "listas-de-precios", id: inicial.id, data: { descuentoAnual: 10 }, overrideAccess: true }))).toBe(
      MENSAJE_DE_LISTA_VIGENTE,
    );
    expect(await mensajeDe(payload.delete({ collection: "listas-de-precios", id: inicial.id, overrideAccess: true }))).toBe(MENSAJE_DE_LISTA_VIGENTE);
  });

  it("una lista con primerAvisoEn no se edita ni se borra, tampoco con overrideAccess", async () => {
    const avisada = await lista(`${dentroDe(20)}T12:00:00.000Z`, { primerAvisoEn: new Date().toISOString() });

    expect(
      await mensajeDe(payload.update({ collection: "listas-de-precios", id: avisada.id, data: { descuentoAnual: 10 }, overrideAccess: true })),
    ).toBe(MENSAJE_DE_LISTA_AVISADA);
    expect(await mensajeDe(payload.delete({ collection: "listas-de-precios", id: avisada.id, overrideAccess: true }))).toBe(MENSAJE_DE_LISTA_AVISADA);

    const guardada = await payload.findByID({ collection: "listas-de-precios", id: avisada.id, overrideAccess: true });
    expect(guardada.descuentoAnual).toBe(20);
  });

  it("una lista que todavía no empezó ni se avisó sí se edita y se borra", async () => {
    const futura = await lista(`${dentroDe(60)}T12:00:00.000Z`);

    const editada = await payload.update({ collection: "listas-de-precios", id: futura.id, data: { descuentoAnual: 15 }, overrideAccess: true });
    expect(editada.descuentoAnual).toBe(15);

    await payload.delete({ collection: "listas-de-precios", id: futura.id, overrideAccess: true });
    const { totalDocs } = await payload.count({ collection: "listas-de-precios", where: { id: { equals: futura.id } }, overrideAccess: true });
    expect(totalDocs).toBe(0);
  });

  it("mover a mañana la fecha de una lista futura tampoco se deja: el aviso se cuenta desde la fecha nueva", async () => {
    const futura = await lista(`${dentroDe(60)}T12:00:00.000Z`);

    const mensaje = await mensajeDe(
      payload.update({ collection: "listas-de-precios", id: futura.id, data: { vigenteDesde: `${dentroDe(1)}T12:00:00.000Z` }, overrideAccess: true }),
    );

    expect(mensaje).toBe(`Una lista nueva tiene que empezar al menos ${DIAS_DE_AVISO} días después de hoy, para avisar a los clientes.`);
  });

  it("primerAvisoEn no lo escribe ninguna persona por la API, ni al crear ni al editar", async () => {
    const axs = await personaDeAxs(["parametros.ver", "precios.editar"]);
    const fecha = `${dentroDe(DIAS_DE_AVISO + 10)}T12:00:00.000Z`;

    const creada = await pedir("POST", "/api/listas-de-precios", { como: axs, json: { ...datosDeUnaLista(fecha), primerAvisoEn: new Date().toISOString() } });
    expect(creada.status).toBe(201);
    const { doc } = (await creada.json()) as { doc: ListaDePrecios };
    creadas.push(doc);
    expect(doc.primerAvisoEn ?? null).toBeNull();

    const editada = await pedir("PATCH", `/api/listas-de-precios/${doc.id}`, { como: axs, json: { descuentoAnual: 15, primerAvisoEn: new Date().toISOString() } });
    expect(editada.status).toBe(200);
    const guardada = await payload.findByID({ collection: "listas-de-precios", id: doc.id, overrideAccess: true });
    expect(guardada.descuentoAnual).toBe(15);
    expect(guardada.primerAvisoEn ?? null).toBeNull();
  });
});

describe("una lista nueva avisa de su precio con tiempo", () => {
  it("una lista nueva necesita los días de aviso", async () => {
    const mensaje = `Una lista nueva tiene que empezar al menos ${DIAS_DE_AVISO} días después de hoy, para avisar a los clientes.`;

    const muyCerca = await mensajeDe(
      payload.create({ collection: "listas-de-precios", data: datosDeUnaLista(`${dentroDe(DIAS_DE_AVISO - 1)}T12:00:00.000Z`), overrideAccess: true }),
    );
    expect(muyCerca).toBe(mensaje);
    const hoy = await mensajeDe(payload.create({ collection: "listas-de-precios", data: datosDeUnaLista(`${dentroDe(0)}T12:00:00.000Z`), overrideAccess: true }));
    expect(hoy).toBe(mensaje);

    const justa = await payload.create({
      collection: "listas-de-precios",
      data: datosDeUnaLista(`${dentroDe(DIAS_DE_AVISO)}T12:00:00.000Z`),
      overrideAccess: true,
    });
    creadas.push(justa);
    expect(justa.vigenteDesde.slice(0, 10)).toBe(dentroDe(DIAS_DE_AVISO));
  });

  it("el aviso también se pide por la API a quien tiene precios.editar", async () => {
    const axs = await personaDeAxs(["parametros.ver", "precios.editar"]);

    const cerca = await pedir("POST", "/api/listas-de-precios", { como: axs, json: datosDeUnaLista(`${dentroDe(5)}T12:00:00.000Z`) });
    expect(cerca.status).toBe(400);
    expect(JSON.stringify(await cerca.json())).toContain("Una lista nueva tiene que empezar al menos 30 días después de hoy");

    const lejos = await pedir("POST", "/api/listas-de-precios", { como: axs, json: datosDeUnaLista(`${dentroDe(45)}T12:00:00.000Z`) });
    expect(lejos.status).toBe(201);
    creadas.push(((await lejos.json()) as { doc: ListaDePrecios }).doc);
  });

  it("la primera lista de todas no necesita aviso: la regla es solo para las que vienen después de otra", async () => {
    const todas = (await payload.db.find({ collection: "listas-de-precios", pagination: false })).docs as unknown as Array<Record<string, unknown>>;
    expect(todas.length).toBeGreaterThan(0);
    await payload.db.deleteMany({ collection: "listas-de-precios", where: { id: { exists: true } } });
    try {
      const primera = await payload.create({
        collection: "listas-de-precios",
        data: datosDeUnaLista(`${dentroDe(1)}T12:00:00.000Z`),
        overrideAccess: true,
      });
      expect(primera.vigenteDesde.slice(0, 10)).toBe(dentroDe(1));
    } finally {
      await payload.db.deleteMany({ collection: "listas-de-precios", where: { id: { exists: true } } });
      for (const fila of todas) await payload.db.create({ collection: "listas-de-precios", data: fila });
    }
    const { totalDocs } = await payload.count({ collection: "listas-de-precios", overrideAccess: true });
    expect(totalDocs).toBe(todas.length);
  });

  it("los precios son pesos enteros: una lista con centavos no se guarda", async () => {
    const datos = datosDeUnaLista(`${dentroDe(45)}T12:00:00.000Z`);
    datos.generico.mensual = 31900.5;

    const mensaje = await mensajeDe(payload.create({ collection: "listas-de-precios", data: datos, overrideAccess: true }));

    expect(mensaje).toContain("Los precios van en pesos enteros, sin centavos.");
  });
});

describe("los cupones", () => {
  it("el código del cupón se guarda en mayúsculas y es único", async () => {
    const primero = await crearCupon({ codigo: "verano2027" });

    expect(primero.codigo).toBe("VERANO2027");
    const repetido = await mensajeDe(crearCupon({ codigo: "Verano2027" }));
    expect(repetido).not.toBe("no se rechazó");
    const { totalDocs } = await payload.count({ collection: "cupones", where: { codigo: { equals: "VERANO2027" } }, overrideAccess: true });
    expect(totalDocs).toBe(1);
  });

  it("un código de 5 caracteres no se guarda", async () => {
    expect(await mensajeDe(crearCupon({ codigo: "AB123" }))).toContain(MENSAJE_DE_CODIGO);
    expect(await mensajeDe(crearCupon({ codigo: "A".repeat(21) }))).toContain(MENSAJE_DE_CODIGO);
    expect(await mensajeDe(crearCupon({ codigo: "AB-1234" }))).toContain(MENSAJE_DE_CODIGO);
    expect((await crearCupon({ codigo: "AB1234" })).codigo).toBe("AB1234");
    expect((await crearCupon({ codigo: "B".repeat(20) })).codigo).toBe("B".repeat(20));
  });

  it("un cupón del 95 % no se guarda, y el porcentaje va de 1 a 90", async () => {
    expect(await mensajeDe(crearCupon({ tipo: "porcentaje", valor: 95 }))).toContain(MENSAJE_DE_PORCENTAJE);
    expect(await mensajeDe(crearCupon({ tipo: "porcentaje", valor: 91 }))).toContain(MENSAJE_DE_PORCENTAJE);
    expect(await mensajeDe(crearCupon({ tipo: "porcentaje", valor: 0 }))).toContain(MENSAJE_DE_PORCENTAJE);
    expect(await mensajeDe(crearCupon({ tipo: "porcentaje", valor: 12.5 }))).toContain(MENSAJE_DE_PORCENTAJE);
    expect((await crearCupon({ tipo: "porcentaje", valor: 90 })).valor).toBe(90);
    expect((await crearCupon({ tipo: "porcentaje", valor: 1 })).valor).toBe(1);
  });

  it("un cupón de monto 29900 no se guarda: no es menor que el precio más bajo al que se aplica", async () => {
    const mensual = { tipo: "monto" as const, planes: ["generico" as const], periodicidades: ["mensual" as const] };

    expect(await mensajeDe(crearCupon({ ...mensual, valor: 29900 }))).toContain(MENSAJE_DE_MONTO);
    expect(await mensajeDe(crearCupon({ ...mensual, valor: 30000 }))).toContain(MENSAJE_DE_MONTO);
    expect(await mensajeDe(crearCupon({ ...mensual, valor: 0 }))).toContain(MENSAJE_DE_MONTO_ENTERO);
    expect((await crearCupon({ ...mensual, valor: 29899 })).valor).toBe(29899);
  });

  it("el precio más bajo sale de los planes y las periodicidades del cupón", async () => {
    // El plan a medida mensual cuesta 49900 y el genérico anual 287040: 29900 deja de ser el tope.
    const soloAMedida = await crearCupon({ tipo: "monto", valor: 29900, planes: ["aMedida"], periodicidades: ["mensual"] });
    const soloAnual = await crearCupon({ tipo: "monto", valor: 100000, planes: ["generico", "aMedida"], periodicidades: ["anual"] });
    expect(soloAMedida.valor).toBe(29900);
    expect(soloAnual.valor).toBe(100000);

    expect(await mensajeDe(crearCupon({ tipo: "monto", valor: 49900, planes: ["aMedida"], periodicidades: ["mensual"] }))).toContain(MENSAJE_DE_MONTO);
    expect(await mensajeDe(crearCupon({ tipo: "monto", valor: 287040, planes: ["generico"], periodicidades: ["anual"] }))).toContain(MENSAJE_DE_MONTO);
    // Con los dos planes y las dos periodicidades el piso es el del genérico mensual.
    expect(await mensajeDe(crearCupon({ tipo: "monto", valor: 29900 }))).toContain(MENSAJE_DE_MONTO);
  });

  it("un cupón por varios períodos pide su cantidad, de 2 a 24", async () => {
    expect(await mensajeDe(crearCupon({ duracion: "periodos" }))).toContain("La cantidad de períodos va de 2 a 24.");
    expect(await mensajeDe(crearCupon({ duracion: "periodos", cantidadDePeriodos: 1 }))).toContain("La cantidad de períodos va de 2 a 24.");
    expect(await mensajeDe(crearCupon({ duracion: "periodos", cantidadDePeriodos: 25 }))).toContain("La cantidad de períodos va de 2 a 24.");
    expect((await crearCupon({ duracion: "periodos", cantidadDePeriodos: 24 })).cantidadDePeriodos).toBe(24);
    expect((await crearCupon({ duracion: "siempre" })).duracion).toBe("siempre");
  });

  it("apagar un cupón no vuelve a juzgar su monto contra la lista de hoy", async () => {
    const cupon = await crearCupon({ tipo: "monto", valor: 29000, planes: ["generico"], periodicidades: ["mensual"] });
    // Una lista más barata que ya rige: con ella, un cupón de 29000 ya no cabría en el genérico mensual.
    await lista("2026-12-20T12:00:00.000Z", { generico: { nombre: "Plan genérico", descripcion: "Más barato.", mensual: 20000 } });
    expect(await mensajeDe(crearCupon({ tipo: "monto", valor: 29000, planes: ["generico"], periodicidades: ["mensual"] }))).toContain(MENSAJE_DE_MONTO);

    const apagado = await payload.update({ collection: "cupones", id: cupon.id, data: { activo: false }, overrideAccess: true });

    expect(apagado.activo).toBe(false);
    expect(apagado.valor).toBe(29000);
  });

  it("un cupón no se borra, tampoco con overrideAccess: se apaga", async () => {
    const cupon = await crearCupon();

    expect(await mensajeDe(payload.delete({ collection: "cupones", id: cupon.id, overrideAccess: true }))).toBe("Los cupones no se borran: apagalos.");

    const { totalDocs } = await payload.count({ collection: "cupones", where: { id: { equals: cupon.id } }, overrideAccess: true });
    expect(totalDocs).toBe(1);
  });

  it("un cupón no se borra por la API ni con todos los permisos de su nivel", async () => {
    const cupon = await crearCupon();
    const axs = await personaDeAxs(["parametros.ver", "cobros.administrar", "cupones.editar"]);

    const respuesta = await pedir("DELETE", `/api/cupones/${cupon.id}`, { como: axs });

    expect(respuesta.status).toBe(403);
    const { totalDocs } = await payload.count({ collection: "cupones", where: { id: { equals: cupon.id } }, overrideAccess: true });
    expect(totalDocs).toBe(1);
  });
});

describe("quién lee y quién escribe", () => {
  it("una persona de cliente no lee cupones ni listas por la API", async () => {
    const cupon = await crearCupon();
    const titular = await crearDuena(await crearClienta());

    for (const ruta of ["/api/cupones", `/api/cupones/${cupon.id}`, "/api/listas-de-precios"]) {
      const respuesta = await pedir("GET", ruta, { como: titular });
      expect(respuesta.status, ruta).toBe(403);
    }
  });

  it("una persona de cliente tampoco los lee por la API local con overrideAccess apagado", async () => {
    const titular = await crearDuena(await crearClienta());

    for (const collection of ["cupones", "listas-de-precios"] as const) {
      await expect(payload.find({ collection, overrideAccess: false, user: { ...titular, collection: "usuarios" } })).rejects.toThrow();
    }
  });

  it("las listas las lee quien tiene parametros.ver y los cupones, quien tiene cobros.administrar", async () => {
    await crearCupon();
    const conParametros = await personaDeAxs(["parametros.ver"]);
    const conCobros = await personaDeAxs(["cobros.administrar"]);

    expect((await pedir("GET", "/api/listas-de-precios", { como: conParametros })).status).toBe(200);
    expect((await pedir("GET", "/api/cupones", { como: conParametros })).status).toBe(403);
    expect((await pedir("GET", "/api/cupones", { como: conCobros })).status).toBe(200);
  });

  it("crear una lista pide precios.editar y crear un cupón pide cupones.editar", async () => {
    const soloParametros = await personaDeAxs(["parametros.ver", "cobros.administrar"]);

    const lista = await pedir("POST", "/api/listas-de-precios", { como: soloParametros, json: datosDeUnaLista(`${dentroDe(45)}T12:00:00.000Z`) });
    const cupon = await pedir("POST", "/api/cupones", {
      como: soloParametros,
      json: { codigo: "SINPERMISO1", tipo: "porcentaje", valor: 10, planes: ["generico"], periodicidades: ["mensual"], duracion: "unPeriodo" },
    });

    expect(lista.status).toBe(403);
    expect(cupon.status).toBe(403);
    const { totalDocs } = await payload.count({ collection: "cupones", where: { codigo: { equals: "SINPERMISO1" } }, overrideAccess: true });
    expect(totalDocs).toBe(0);
  });
});

describe("buscarCupon", () => {
  it("lo busca por su código en mayúsculas y lo da con la forma que cotiza", async () => {
    const cupon = await crearCupon({
      codigo: "PRIMAVERA27",
      tipo: "porcentaje",
      valor: 15,
      planes: ["generico"],
      periodicidades: ["anual"],
      duracion: "periodos",
      cantidadDePeriodos: 3,
      venceEl: "2027-10-31T12:00:00.000Z",
      usosMaximos: 50,
    });

    const encontrado = await buscarCupon(await peticionDeSistema(), "primavera27");

    expect(encontrado).toEqual({
      codigo: "PRIMAVERA27",
      tipo: "porcentaje",
      valor: 15,
      planes: ["generico"],
      periodicidades: ["anual"],
      duracion: "periodos",
      cantidadDePeriodos: 3,
      venceEl: cupon.venceEl,
      usosMaximos: 50,
      usos: 0,
      activo: true,
    });
  });

  it("un código que no existe da null, y uno apagado se da apagado", async () => {
    await crearCupon({ codigo: "APAGADO27", activo: false });
    const req = await peticionDeSistema();

    expect(await buscarCupon(req, "NOEXISTE27")).toBeNull();
    expect((await buscarCupon(req, "apagado27"))?.activo).toBe(false);
  });

  it("sin suscripciones, cuenta cero", async () => {
    await crearCupon({ codigo: "SINUSOS27", usosMaximos: 1 });

    expect((await buscarCupon(await peticionDeSistema(), "SINUSOS27"))?.usos).toBe(0);
  });

  it("buscarCupon cuenta las que pagaron y no las pendientes", async () => {
    const cupon = await crearCupon({ codigo: "CUENTAUSOS27", usosMaximos: 3 });
    const otro = await crearCupon({ codigo: "OTROCUPON27" });
    // Pagó y sigue activa, pagó y se dio de baja, y una que lo reservó y todavía no pagó nada.
    await crearSuscripcion(await crearClienta({ sinSuscripcion: true }), { cupon: cupon.id, descuento: 10, periodosConDescuento: 1 });
    await crearSuscripcion(await crearClienta({ sinSuscripcion: true }), { cupon: cupon.id, estado: "dadaDeBaja", terminadaEn: "2027-01-01T00:00:00.000Z" });
    await crearSuscripcion(await crearClienta({ sinSuscripcion: true }), { cupon: cupon.id, estado: "pendiente", pagadoHasta: null, inicioDelServicio: null });
    // Una que paga con otro cupón y una sin cupón no suman.
    await crearSuscripcion(await crearClienta({ sinSuscripcion: true }), { cupon: otro.id });
    await crearSuscripcion(await crearClienta({ sinSuscripcion: true }));

    expect((await buscarCupon(await peticionDeSistema(), "CUENTAUSOS27"))?.usos).toBe(2);
    expect((await buscarCupon(await peticionDeSistema(), "OTROCUPON27"))?.usos).toBe(1);
  });

  it("un cupón sin tope ni vencimiento los da en null, y sin cantidad de períodos, también", async () => {
    await crearCupon({ codigo: "ABIERTO27", duracion: "siempre" });

    expect(await buscarCupon(await peticionDeSistema(), "ABIERTO27")).toMatchObject({
      usosMaximos: null,
      venceEl: null,
      cantidadDePeriodos: null,
      duracion: "siempre",
    });
  });
});
