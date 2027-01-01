import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { VARIANTES, type Molde } from "@axs/cms-client";
import { migrations } from "@/migrations";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  contenidoMinimoDeMarcaPersonal,
  contenidoMinimoDeSitio,
  crearClienta,
  crearCobro,
  crearCortesia,
  crearCupon,
  crearListaDePrecios,
  crearPerfil,
  crearProducto,
  crearSitio,
  crearSuscripcion,
  obtenerPayloadDeTest,
  quitarCobrosYSuscripcionesDe,
  quitarListaDePrecios,
  subirMedio,
} from "../soporte/fabricas";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionesEntre } from "../soporte/migraciones";
import { conLosTiposEnElMolde } from "../soporte/moldeSinTipo";

// Cada `down()` de la tanda corre todas sus negativas y cada test compara el esquema entero: con la suite completa en paralelo, los
// tests de este archivo pasaban los 30 segundos (lo anotó el cierre del proyecto de cobros). El tope de este archivo es más alto.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

/**
 * La tanda de los moldes de marca personal y de perfumerías (proyectos 4 y 4b) y las migraciones que les siguen (los productos, las
 * fotos, el género y la familia, el catálogo extendido, las secciones exclusivas de decants, los permisos de cobros, las listas de precios y los cupones, los parámetros de cobros, las suscripciones y los cobros, la cortesía de las clientas, los datos del pagador, el link de los cobros, la resolución de las transferencias, los avisos que no salieron, los intentos de cancelar, el diseño empezado, los pedidos de arrepentimiento y el registro del contenido borrado) baja entera o no baja (D91 del molde de marca personal). Payload revierte el último lote de la más nueva a la más
 * vieja, una transacción por migración, y corta en la primera que falla: si cualquiera de la tanda se va a negar, la primera que
 * baja ya se niega, y también cada una de las demás, sin tocar el esquema.
 */

const TANDA = migracionesEntre("_marca_personal_valores", "_axs_garantia_y_cierres");
/** Como las baja Payload: de la más nueva a la más vieja. */
const AL_BAJAR = [...TANDA].reverse();

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo y cada valor de cada tipo enumerado. */
async function esquema(): Promise<string> {
  const db = payload.db.drizzle;
  const { rows: columnas } = await db.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  const { rows: valores } = await db.execute(sql`
    SELECT t.typname, e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
    ORDER BY t.typname, e.enumsortorder`);
  return JSON.stringify({ columnas, valores });
}

/** Cada migración de la tanda, en el orden en que bajan, se niega con ese mensaje; el esquema queda igual. */
async function cadaUnaSeNiega(mensaje: string): Promise<void> {
  const argumentos = await argumentosDeMigracion(payload);
  const antes = await esquema();
  for (const migracion of AL_BAJAR) {
    await expect(migracion.down(argumentos), migracion.name).rejects.toThrow(mensaje);
    expect(await esquema(), migracion.name).toEqual(antes);
  }
}

describe("la tanda de los moldes al bajar", () => {
  it("son las catorce de los dos moldes, las ocho de decants, las dieciocho de cobros y del alta (de la de los permisos de cobros a la de la colección de altas), las cinco del rediseño, las tres de Axs (el molde y los bloques de las dos tareas), las dos del molde de comercios y la de los textos de la maqueta de Axs, que es la última registrada", () => {
    expect(TANDA.map((migracion) => migracion.name.replace(/^\d{8}_\d{6}_/, ""))).toEqual([
      "marca_personal_valores",
      "marca_personal_bloques",
      "lugares",
      "perfumes_valores",
      "perfumes_lugares",
      "productos_permisos_valores",
      "productos_permisos_datos",
      "productos",
      "precio_promocional",
      "perfumes_secciones_valores",
      "perfumes_secciones_bloques",
      "lujo_valores",
      "lujo_bloques",
      "paleta_oscura_de_sabrina",
      "decants_productos",
      "decants_medios",
      "decants_genero_y_familia",
      "decants_catalogo",
      "decants_secciones_valores",
      "decants_secciones_bloques",
      "decants_valores",
      "decants_pasarela_nota",
      "cobros_permisos_valores",
      "listas_y_cupones",
      "parametros_de_cobros",
      "suscripciones_y_cobros",
      "cortesia_de_las_clientas",
      "datos_del_pagador",
      "link_de_los_cobros",
      "resolucion_de_las_transferencias",
      "avisos_que_no_salieron",
      "intentos_de_cancelar",
      "diseno_empezado",
      "pedidos_de_arrepentimiento",
      "registro_contenido_borrado",
      "franja_del_debito_sin_autorizar",
      "credenciales_de_mercado_pago",
      "permisos_de_altas_valores",
      "parametros_de_altas",
      "coleccion_de_altas",
      "rediseno_productos",
      "rediseno_valores",
      "rediseno_portada",
      "rediseno_secciones",
      "rediseno_contador",
      "molde_axs_valores",
      "bloques_de_axs_1",
      "bloques_de_axs_2",
      "comercios_valores",
      "comercios_columnas",
      "axs_garantia_y_cierres",
    ]);
    expect(migrations.at(-1)?.name).toBe(TANDA.at(-1)?.name);
  });

  it("un plan de Axs con la garantía escrita: cada una se niega por él, y es la primera negativa de la tanda: habla antes que la sección de Axs guardada", async () => {
    // La sección de planes guardada también es una negativa de la tanda (la de los bloques de Axs de la tarea 4): habla la de los textos, la primera.
    const clienta = await crearClienta();
    const planes = { blockType: "axsPlanes", variante: "dosPlanes", visible: false, textos: { garantia: "Tenés {plazo} para arrepentirte." } };
    const sitio = await crearSitio(clienta, { publicado: false, datos: { molde: "axs", paleta: "axsDia", secciones: [planes] } });

    try {
      await cadaUnaSeNiega("1 bloque tiene textos que se perderían (la garantía, la nota de los extras o el cierre de la página, en la tabla «sitios_blocks_axs_planes»)");
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'sabrina' WHERE id = ${sitio.id}`);
        await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true });
      });
    }
  });

  it("un producto sin marca en un sitio de comercios: cada una se niega por él, y es la primera negativa de la tanda después de la de los textos de Axs: habla antes que el molde de comercios", async () => {
    // El sitio de molde comercios también es una negativa de la tanda (la de los valores de comercios): habla la de las columnas, la primera.
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'comercios' WHERE id = ${sitio.id}`);
    const producto = await crearProducto(clienta, { nombre: "Gorra Mediodía", genero: null, familia: null, casa: null });

    try {
      await cadaUnaSeNiega("1 producto no tiene marca (la columna «casa» de la tabla «productos»)");
      // Con la marca puesta, habla la de los valores de comercios, por el molde del sitio.
      await payload.db.drizzle.execute(sql`UPDATE productos SET casa = 'Paso Formoseño' WHERE id = ${producto.id}`);
      await cadaUnaSeNiega("la tabla «sitios» usa el valor «comercios» en «molde». Cambiá esas filas a mano antes de revertir: la migración no borra nada.");
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });
        await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'sabrina' WHERE id = ${sitio.id}`);
        await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true });
      });
    }
  });

  it("un sitio del molde axs: cada una se niega por él y habla antes que un producto", async () => {
    // Con un producto también, que es otra negativa de la tanda: habla la del molde de Axs, que va antes (las de los bloques de Axs no tienen nada que mirar).
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'axs' WHERE id = ${sitio.id}`);
    const producto = await crearProducto(clienta, { nombre: "Ámbar Wadi" });

    try {
      await cadaUnaSeNiega("la tabla «sitios» usa el valor «axs» en «molde». Cambiá esas filas a mano antes de revertir: la migración no borra nada.");
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });
        await payload.db.drizzle.execute(sql`UPDATE sitios SET molde = 'sabrina' WHERE id = ${sitio.id}`);
        await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true });
      });
    }
  });

  it("una sección de Axs guardada: cada una se niega por ella: habla antes que el molde y que un producto", async () => {
    // Con el molde axs y un producto también, que son otras negativas de la tanda: habla la de las secciones de Axs de la tarea 3 (la de la tarea 4 no tiene nada que mirar).
    const clienta = await crearClienta();
    const cierre = { blockType: "axsCierre", variante: "llamado", visible: false };
    const sitio = await crearSitio(clienta, { publicado: false, datos: { molde: "axs", paleta: "axsDia", secciones: [cierre] } });
    const producto = await crearProducto(clienta, { nombre: "Ámbar Wadi" });

    try {
      await cadaUnaSeNiega(
        "No se pueden revertir las secciones de Axs: la tabla «sitios_blocks_axs_cierre» tiene 1 sección guardada. Quitala a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.",
      );
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });
        await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true });
      });
    }
  });

  it("una sección de rubros, de planes o de legales guardada: cada una se niega por ella, y es la primera negativa de la tanda: habla antes que las demás de Axs, el molde y un producto", async () => {
    // Con una sección de la tarea 3, el molde axs y un producto también, que son otras negativas de la tanda: habla la de los rubros, los planes y los legales, la primera.
    const clienta = await crearClienta();
    const secciones = [
      { blockType: "axsLegales", variante: "documento", visible: false },
      { blockType: "axsCierre", variante: "llamado", visible: false },
    ];
    const sitio = await crearSitio(clienta, { publicado: false, datos: { molde: "axs", paleta: "axsDia", secciones } });
    const producto = await crearProducto(clienta, { nombre: "Ámbar Wadi" });

    try {
      await cadaUnaSeNiega(
        "No se pueden revertir los rubros, los planes y los legales de Axs: la tabla «sitios_blocks_axs_legales» tiene 1 sección guardada. Quitala a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.",
      );
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });
        await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true });
      });
    }
  });

  it("una acción que lleva a «Planes»: cada una se niega por el valor de la migración de los rubros, los planes y los legales, y el esquema queda igual", async () => {
    // Postgres no quita un valor de un tipo enumerado: cualquier migración de la tanda que rearme `enum_accion_destino` en su `down()` fallaría a medias.
    const sitio = await crearSitio(await crearClienta(), { publicado: false });
    await payload.db.drizzle.execute(sql`UPDATE sitios SET bandera_accion_destino = 'axsPlanes' WHERE id = ${sitio.id}`);

    try {
      await cadaUnaSeNiega(
        `No se puede revertir «${migrations.at(-4)!.name}»: la tabla «sitios» usa el valor «axsPlanes» en «bandera_accion_destino». Cambiá esas filas a mano antes de revertir: la migración no borra nada.`,
      );
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.db.drizzle.execute(sql`UPDATE sitios SET bandera_accion_destino = NULL WHERE id = ${sitio.id}`);
        await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true });
      });
    }
  });

  it("Sabrina con una sección de cifras: cada una se niega antes de soltar nada y el esquema queda igual", async () => {
    const clienta = await crearClienta();
    const base = await contenidoMinimoDeSitio(clienta);
    const cifras = { blockType: "cifras", variante: "franja", visible: false, cifras: [] };
    const sitio = await crearSitio(clienta, { publicado: false, datos: { secciones: [...(base["secciones"] as unknown[]), cifras] } });

    try {
      await cadaUnaSeNiega(
        "No se pueden revertir las secciones de marca personal: la tabla «sitios_blocks_cifras» tiene 1 sección guardada. Quitala a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.",
      );
      const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM _sitios_v_blocks_cifras`);
      expect(Number(rows[0]?.["total"])).toBeGreaterThan(0);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("Sabrina con una galería: la de bloques de marca personal se niega aunque esté sola en su lote", async () => {
    const clienta = await crearClienta();
    const base = await contenidoMinimoDeSitio(clienta);
    const galeria = { blockType: "galeria", variante: "mosaico", visible: false, fotos: [] };
    const sitio = await crearSitio(clienta, { publicado: false, datos: { secciones: [...(base["secciones"] as unknown[]), galeria] } });
    const bloques = TANDA.find((migracion) => migracion.name.endsWith("_marca_personal_bloques"))!;
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    try {
      await expect(bloques.down(argumentos)).rejects.toThrow("la tabla «sitios_blocks_galeria» tiene 1 sección guardada");
      expect(await esquema()).toEqual(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
    }
  });

  it("un sitio de marca personal con 2 lugares adicionales: cada una se niega y los lugares quedan", async () => {
    const clienta = await crearClienta();
    await payload.update({ collection: "clientas", id: clienta.id, data: { lugaresAdicionales: 2 }, overrideAccess: true });
    const sitio = await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });

    try {
      await cadaUnaSeNiega(
        "No se pueden revertir los lugares de un sitio: 1 cliente tiene lugares adicionales (la columna «lugares_adicionales» de la tabla «clientas»). Dejalos en 0 a mano antes de revertir: la migración no borra lo que fijó Axs.",
      );
      const { rows } = await payload.db.drizzle.execute(sql`SELECT lugares_adicionales::int AS lugares FROM clientas WHERE id = ${clienta.id}`);
      expect(rows).toEqual([{ lugares: 2 }]);
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true });
        await payload.update({ collection: "clientas", id: clienta.id, data: { lugaresAdicionales: 0 }, overrideAccess: true });
      });
    }
  });

  it("un perfil con «sitio.editar» sin los permisos de productos: cada una se niega y los permisos quedan", async () => {
    const perfil = await crearPerfil({ tipo: "clienta", nombre: "Edita sin productos", permisos: ["sitio.ver", "sitio.editar", "fotos.ver"] });
    const permisos = async () => {
      const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM perfiles_permisos WHERE value::text LIKE 'productos.%'`);
      return Number(rows[0]?.["total"]);
    };
    const antes = await permisos();

    try {
      await cadaUnaSeNiega(
        "No se pueden revertir los permisos de productos: 1 perfil tiene los permisos de productos distintos de los que da la migración (los dos a quien tiene «sitio.editar», ninguno a quien no). Al subir de nuevo quedarían cambiados. Igualalos a mano antes de revertir: la migración no decide permisos.",
      );
      expect(antes).toBeGreaterThan(0);
      expect(await permisos()).toBe(antes);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "perfiles", id: perfil.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });

  it("un perfil con «cobros.ver»: cada una se niega por ese permiso, antes que por cualquier otra cosa, y el esquema y los permisos quedan", async () => {
    const perfil = await crearPerfil({ tipo: "clienta", nombre: "Mira los cobros", permisos: ["clientas.ver", "cobros.ver"] });
    const permisos = async () => {
      const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM perfiles_permisos WHERE value::text = 'cobros.ver'`);
      return Number(rows[0]?.["total"]);
    };

    try {
      await cadaUnaSeNiega(
        "No se pueden revertir los permisos de cobros: la tabla «perfiles_permisos» usa el valor «cobros.ver» en «value», que agregó esta migración. Cambiá esas filas a mano antes de revertir: la migración no borra nada.",
      );
      expect(await permisos()).toBe(1);
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "perfiles", id: perfil.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });

  it("una entrada contenidoBorrado del registro: cada una se niega por ella, y es la primera negativa de la tanda", async () => {
    // Con un pedido de arrepentimiento también, que es la negativa siguiente: habla la del registro.
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta, { plan: "aMedida" });
    const pedido = await payload.create({
      collection: "pedidos-de-arrepentimiento",
      data: { correo: "pagadora@ejemplo.invalid", sitio: "Estudio de la tanda", suscripcion: suscripcion.id, codigo: "TANDA567", pedidoEn: new Date().toISOString() },
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const entrada = await payload.db.create({ collection: "cambios-de-acceso", data: { accion: "contenidoBorrado", porSistema: false, despues: { clienta: clienta.id } } });

    try {
      await cadaUnaSeNiega(
        "No se puede revertir el registro del contenido borrado: la tabla «cambios_de_acceso» tiene datos. Revertir borraría cobros o registros.",
      );
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.db.deleteOne({ collection: "cambios-de-acceso", where: { id: { equals: entrada.id } } });
        await payload.db.deleteOne({ collection: "pedidos-de-arrepentimiento", where: { id: { equals: pedido.id } } });
        await quitarCobrosYSuscripcionesDe(clienta);
        await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
      });
    }
  });

  it("un pedido de arrepentimiento: cada una se niega por él, y habla antes que el diseño empezado", async () => {
    // Con una suscripción con el diseño empezado también, que es la negativa siguiente: habla la de los pedidos.
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta, { plan: "aMedida", disenoEmpezadoEn: new Date("2027-03-08T09:00:00-03:00").toISOString() });
    const pedido = await payload.create({
      collection: "pedidos-de-arrepentimiento",
      data: { correo: "pagadora@ejemplo.invalid", sitio: "Estudio de la tanda", suscripcion: suscripcion.id, codigo: "TANDA234", pedidoEn: new Date().toISOString() },
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    try {
      await cadaUnaSeNiega(
        "No se puede revertir los pedidos de arrepentimiento: la tabla «pedidos_de_arrepentimiento» tiene datos. Revertir borraría cobros o registros.",
      );
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.db.deleteOne({ collection: "pedidos-de-arrepentimiento", where: { id: { equals: pedido.id } } });
        await quitarCobrosYSuscripcionesDe(clienta);
        await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
      });
    }
  });

  it("una suscripción con el diseño empezado: cada una se niega por ella, y habla antes que los intentos de cancelar", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta, {
      plan: "aMedida",
      disenoEmpezadoEn: new Date("2027-03-08T09:00:00-03:00").toISOString(),
      debitos: [{ idDelDebito: "debito-del-diseno-de-la-tanda", intento: 1, estado: "cancelando", vigente: false, intentosDeCancelar: 1 }],
    });

    try {
      await cadaUnaSeNiega("No se puede revertir el diseño empezado: la tabla «suscripciones» tiene datos. Revertir borraría cobros o registros.");
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await quitarCobrosYSuscripcionesDe(clienta);
        await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
      });
    }
  });

  it("un débito con cancelaciones que no entraron: cada una se niega por él, y habla antes que los avisos que no salieron", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    await crearSuscripcion(clienta, {
      debitos: [{ idDelDebito: "debito-de-la-tanda", intento: 1, estado: "cancelando", vigente: false, intentosDeCancelar: 1 }],
    });

    try {
      await cadaUnaSeNiega(
        "No se puede revertir los intentos de cancelar: la tabla «suscripciones_debitos» tiene datos. Revertir borraría cobros o registros.",
      );
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await quitarCobrosYSuscripcionesDe(clienta);
        await payload.delete({ collection: "clientas", id: clienta.id, overrideAccess: true, user: ACTOR_DE_SISTEMA });
      });
    }
  });

  it("un aviso que no salió por falta de adaptador: cada una se niega por él, y habla antes que la resolución de las transferencias", async () => {
    const fila = await payload.create({
      collection: "avisos-enviados",
      data: { tipo: "aumento", objeto: "suscripcion:tanda", momento: "lista:tanda", noSalio: true },
      depth: 0,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    try {
      await cadaUnaSeNiega(
        "No se puede revertir los avisos que no salieron: la tabla «avisos_enviados» tiene datos. Revertir borraría cobros o registros.",
      );
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "avisos-enviados", where: { id: { equals: fila.id } } }));
    }
  });

  it("un cobro con la resolución de su transferencia: cada una se niega por él, y habla antes que el link de los cobros", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const cobro = await crearCobro(clienta, {
      concepto: "mitadDelDiseno",
      medio: "transferencia",
      estado: "rechazado",
      transferencia: { motivoDelRechazo: "No encontramos la transferencia en la cuenta." },
    });

    try {
      await cadaUnaSeNiega(
        "No se puede revertir la resolución de las transferencias: la tabla «cobros» tiene datos. Revertir borraría cobros o registros.",
      );
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cobros", where: { id: { equals: cobro.id } } }));
    }
  });

  it("un cobro con su link de pago: cada una se niega por él, y habla antes que los datos del pagador", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const cobro = await crearCobro(clienta, { concepto: "extra", extra: "dominio", idDelLink: "preferencia-1", urlDePago: "https://pago.ejemplo.invalid/1" });

    try {
      await cadaUnaSeNiega("No se puede revertir el link de los cobros: la tabla «cobros» tiene datos. Revertir borraría cobros o registros.");
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cobros", where: { id: { equals: cobro.id } } }));
    }
  });

  it("una suscripción con el correo de quien paga: cada una se niega por ella, y habla antes que la cortesía y la tabla de cobros", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const suscripcion = await crearSuscripcion(clienta, { estado: "pendiente", pagadoHasta: null, correoDelPagador: "pagadora@ejemplo.invalid" });

    try {
      await cadaUnaSeNiega("No se puede revertir los datos del pagador: la tabla «suscripciones» tiene datos. Revertir borraría cobros o registros.");
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "suscripciones", where: { id: { equals: suscripcion.id } } }));
    }
  });

  it("una cortesía con un cobro: cada una se niega por ella, y habla antes que la de la tabla de cobros", async () => {
    const clienta = await crearClienta({ sinSuscripcion: true });
    const cortesia = await crearCortesia(clienta);
    const cobro = await crearCobro(clienta, { suscripcion: cortesia.id });

    try {
      await cadaUnaSeNiega("No se puede revertir la cortesía de las clientas: 1 cortesía tiene cobros. Revertir dejaría cobros sin su suscripción.");
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cobros", where: { id: { equals: cobro.id } } }));
    }
  });

  it("un cobro: cada una se niega por él, y habla antes que el registro de parámetros", async () => {
    const cobro = await crearCobro(await crearClienta());
    const entrada = await payload.create({
      collection: "cambios-de-parametros",
      data: { objeto: "parametros", campo: "cobros.diasDeGracia", antes: 7, despues: 9, en: new Date().toISOString() },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    try {
      await cadaUnaSeNiega(
        "No se puede revertir las suscripciones y los cobros: la tabla «cobros» tiene datos. Revertir borraría cobros o registros.",
      );
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cambios-de-parametros", where: { id: { equals: entrada.id } } }));
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cobros", where: { id: { equals: cobro.id } } }));
    }
  });

  it("una entrada del registro de parámetros: cada una se niega por ella, y habla antes que un cupón", async () => {
    const entrada = await payload.create({
      collection: "cambios-de-parametros",
      data: { objeto: "parametros", campo: "cobros.diasDeGracia", antes: 7, despues: 9, en: new Date().toISOString() },
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });
    const cupon = await crearCupon({ codigo: "PARAMETROS27" });

    try {
      await cadaUnaSeNiega(
        "No se puede revertir el registro de cambios de parámetros: la tabla «cambios_de_parametros» tiene datos. Revertir borraría cobros o registros.",
      );
    } finally {
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cupones", where: { id: { equals: cupon.id } } }));
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cambios-de-parametros", where: { id: { equals: entrada.id } } }));
    }
  });

  it("un cupón: cada una se niega por él, y es la primera negativa de la tanda: habla antes que un perfil con «cobros.ver»", async () => {
    const cupon = await crearCupon({ codigo: "TANDA2027" });
    const perfil = await crearPerfil({ tipo: "clienta", nombre: "Mira los cobros", permisos: ["clientas.ver", "cobros.ver"] });

    try {
      await cadaUnaSeNiega(
        "No se pueden revertir las listas de precios y los cupones: la tabla «cupones» tiene datos. Revertir borraría cobros o registros.",
      );
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "perfiles", id: perfil.id, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
      await limpiarSinTaparElFallo(() => payload.db.deleteOne({ collection: "cupones", where: { id: { equals: cupon.id } } }));
    }
  });

  it("una lista de precios de una persona: cada una se niega por ella, y la lista inicial no cuenta", async () => {
    const lista = await crearListaDePrecios({ vigenteDesde: "2027-03-01T12:00:00.000Z" });

    try {
      await cadaUnaSeNiega(
        "No se pueden revertir las listas de precios y los cupones: la tabla «listas_de_precios» tiene datos. Revertir borraría cobros o registros.",
      );
    } finally {
      await limpiarSinTaparElFallo(() => quitarListaDePrecios(lista));
    }
  });

  it("un producto con notas simples: cada una se niega por esos datos y no por el producto, y el esquema queda igual", async () => {
    const producto = await crearProducto(await crearClienta(), { notasSimples: [{ nota: "ciruela" }] });

    try {
      await cadaUnaSeNiega(
        "No se puede revertir «20261222_132643_decants_productos»: 1 producto tiene datos que se perderían (notas simples). Cambialos a mano antes de revertir: la migración no borra nada.",
      );
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });

  it("un producto con el género sin elegir: cada una se niega por ese producto, antes que por cualquier otra cosa, y el esquema queda igual", async () => {
    const producto = await crearProducto(await crearClienta(), { notasSimples: [{ nota: "ciruela" }] });
    // Un producto sin género solo existe en un molde que lo declara opcional: acá se arma en la base, como en ese sitio.
    await payload.db.drizzle.execute(sql`UPDATE productos SET genero = NULL WHERE id = ${producto.id}`);

    try {
      // Tiene además notas simples (la negativa de la tarea 1) y es un producto (la de la colección): la que habla es la del género.
      await cadaUnaSeNiega(
        "No se puede revertir «20261222_144416_decants_genero_y_familia»: 1 producto tiene el género o la familia sin elegir (volverían a ser obligatorios). Elegilos a mano antes de revertir: la migración no inventa ningún valor.",
      );
    } finally {
      await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
    }
  });

  it("una foto marcada como ilustrativa: cada una se niega por esa foto y no por lo que sigue, y el esquema queda igual", async () => {
    const foto = await subirMedio(await crearClienta(), "Frasco ilustrativo", { esIlustrativa: true });

    try {
      await cadaUnaSeNiega(
        "No se puede revertir «20261222_135847_decants_medios»: 1 foto tiene datos que se perderían (la marca «Foto ilustrativa»). Cambialos a mano antes de revertir: la migración no borra nada.",
      );
    } finally {
      await limpiarSinTaparElFallo(() => payload.update({ collection: "medios", id: foto.id, data: { esIlustrativa: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA }));
    }
  });

  it("un catálogo que oculta las presentaciones sin precio: cada una se niega por esos datos, antes que por cualquier otra cosa, y el esquema queda igual", async () => {
    const clienta = await crearClienta();
    const base = await contenidoMinimoDeMarcaPersonal(clienta);
    const [portada, proposito, , faq] = base["secciones"] as unknown[];
    const catalogo = {
      blockType: "catalogo",
      variante: "grilla",
      visible: false,
      titulo: "Los perfumes",
      mostrarFiltros: true,
      accion: { tipo: "whatsapp", mensaje: null },
      mensajeDeConsulta: "Hola, quiero {producto}.",
      textos: { todos: "Todos", verMas: "Más", sinResultados: "Nada.", consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" },
    };
    const sitio = await crearSitio(clienta, { publicado: false, datos: { ...base, molde: "perfumes", paleta: "azahar", secciones: [portada, proposito, faq, catalogo] } });
    const producto = await crearProducto(clienta, { notasSimples: [{ nota: "ciruela" }] });
    await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_catalogo SET presentaciones_sin_precio = 'ocultar' WHERE _parent_id = ${sitio.id}`);

    try {
      // Tiene además un producto con notas simples (la negativa de la tarea 1) y el producto de la colección: habla la del catálogo.
      await cadaUnaSeNiega(
        "No se puede revertir «20261222_152154_decants_catalogo»: 1 sitio tiene datos que se perderían (presentaciones sin precio ocultas). Cambialos a mano antes de revertir: la migración no borra nada.",
      );
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true });
        await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });
      });
    }
  });

  it("un botón que lleva a «Cómo pedir»: cada una se niega por ese valor, antes que por cualquier otra cosa, y el esquema queda igual", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, {
      publicado: false,
      datos: { cabecera: { boton: { texto: "Cómo pedir", accion: { tipo: "seccion", destino: "decantsComoPedir" } } } },
    });
    const producto = await crearProducto(clienta, { notasSimples: [{ nota: "ciruela" }] });

    try {
      // Tiene además un producto con notas simples (la negativa de la tarea 1) y es un producto (la de la colección): habla la de los valores.
      await cadaUnaSeNiega(
        "No se pueden revertir las secciones de decants: la tabla «sitios» usa el valor «decantsComoPedir» en «cabecera_boton_accion_destino», que agregó esta migración. Cambiá esas filas a mano antes de revertir: la migración no borra nada.",
      );
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true });
        await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });
      });
    }
  });

  it("una sección de «Qué es un decant» guardada: cada una se niega por esa sección, antes que por cualquier otra cosa, y el esquema queda igual", async () => {
    const clienta = await crearClienta();
    const base = await contenidoMinimoDeSitio(clienta);
    const queEs = { blockType: "decantsQueEs", variante: "definicion", visible: false, titulo: "Qué es un decant", explicacion: "Un poco de perfume en un frasquito." };
    const sitio = await conLosTiposEnElMolde("sabrina", { decantsQueEs: VARIANTES.decantsQueEs } as Molde["tipos"], () =>
      crearSitio(clienta, { publicado: false, datos: { secciones: [...(base["secciones"] as unknown[]), queEs] } }),
    );
    const producto = await crearProducto(clienta, { notasSimples: [{ nota: "ciruela" }] });

    try {
      await cadaUnaSeNiega(
        "No se pueden revertir las secciones de decants: la tabla «sitios_blocks_decants_que_es» tiene 1 sección guardada. Quitala a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.",
      );
    } finally {
      await limpiarSinTaparElFallo(async () => {
        await payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true });
        await payload.delete({ collection: "productos", id: producto.id, overrideAccess: true });
      });
    }
  });

  it("sin nada que la trabe, la tanda entera baja de la más nueva a la más vieja y vuelve a subir con el mismo esquema", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    for (const migracion of AL_BAJAR) await migracion.down(argumentos);
    const { rows } = await payload.db.drizzle.execute(sql`SELECT to_regclass('public.sitios_blocks_galeria') IS NULL AS sin_galeria`);
    expect(rows).toEqual([{ sin_galeria: true }]);
    for (const migracion of TANDA) await migracion.up(argumentos);

    expect(await esquema()).toEqual(antes);
  });
});
