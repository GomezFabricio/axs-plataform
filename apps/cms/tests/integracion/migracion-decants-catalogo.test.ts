import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { Clienta, Sitio } from "@/payload-types";
import { migrations } from "@/migrations";
import { comprobarQueNingunCatalogoTengaDatosDeDecants, soltarElCatalogoExtendido } from "@/migrations/20261222_152154_decants_catalogo";
import { contenidoMinimoDeMarcaPersonal, crearClienta, crearProducto, crearSitio, obtenerPayloadDeTest } from "../soporte/fabricas";
import type { Seccion } from "../soporte/guardadoDeSitios";
import { argumentosDeMigracion, limpiarSinTaparElFallo, migracionDelTramo, migracionesEntre } from "../soporte/migraciones";

/**
 * La migración del catálogo extendido y de los textos de las fotos (tarea 5 del sitio de decants): los grupos de filtros, la
 * opción de las presentaciones sin precio y los tres textos nuevos del bloque de catálogo, y los dos textos de las fotos
 * ilustrativas de los ajustes. Un catálogo de antes queda con género y familia, «a consultar» y los textos de partida, así que
 * Acosta no cambia. `down()` suelta las tablas y las columnas, así que se niega antes de tocar nada si algún sitio
 * tiene datos que se perderían y dice cuántos sitios (el patrón de D53 y D55 del molde de perfumerías). Como corre toda la tanda al
 * bajar, con un producto cargado que sea el único motivo, se niega la de productos.
 *
 * Cada test que necesita un sitio lo crea y lo borra: la base del archivo no puede tener productos ni datos de esta migración al
 * volver a empezar.
 */

const CATALOGO = migracionDelTramo(migracionesEntre("_decants_catalogo", "_decants_catalogo"), "_decants_catalogo");
const NOMBRE = CATALOGO.name;

const TEXTOS_DE_PRECIOS = { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" };
const CONSULTA = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?" };
const TEXTOS_DE_LA_FICHA = { consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" };

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El esquema entero: cada columna con su tipo, su valor por defecto y si admite nulo, y cada tipo enumerado con sus valores. */
async function esquema(): Promise<string> {
  const { rows: columnas } = await payload.db.drizzle.execute(sql`
    SELECT table_name, column_name, udt_name, column_default, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' ORDER BY table_name, column_name`);
  const { rows: tipos } = await payload.db.drizzle.execute(sql`
    SELECT t.typname, array_agg(e.enumlabel::text ORDER BY e.enumsortorder) AS valores FROM pg_type t
    JOIN pg_enum e ON e.enumtypid = t.oid JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public' GROUP BY t.typname ORDER BY t.typname`);
  return JSON.stringify({ columnas, tipos });
}

/** Un sitio de perfumes en borrador con un catálogo, sin ningún producto (con uno, la tanda no baja). */
async function sitioConCatalogo(clienta: Clienta): Promise<Sitio> {
  const base = await contenidoMinimoDeMarcaPersonal(clienta);
  const [portada, proposito, , faq] = base["secciones"] as Seccion[];
  const catalogo = {
    blockType: "catalogo",
    variante: "grilla",
    visible: true,
    titulo: "Los perfumes",
    mostrarFiltros: true,
    ...CONSULTA,
    textos: { todos: "Todos", verMas: "Ver más", sinResultados: "Nada con ese filtro.", ...TEXTOS_DE_LA_FICHA },
  };
  const sitio = await crearSitio(clienta, {
    publicado: false,
    datos: { ...base, molde: "perfumes", paleta: "azahar", textosDePrecios: TEXTOS_DE_PRECIOS, secciones: [portada, proposito, faq, catalogo] },
  });
  const { rows } = await payload.db.drizzle.execute(sql`SELECT count(*)::int AS total FROM sitios_blocks_catalogo WHERE _parent_id = ${sitio.id}`);
  expect(Number(rows[0]?.["total"]), "el catálogo del borrador tiene que estar en la tabla del bloque").toBe(1);
  return sitio;
}

/** Lo que guarda el documento y la migración toca: el catálogo, sus textos y los textos de las fotos, del último borrador. */
async function loGuardado(sitio: Sitio): Promise<unknown> {
  const doc = await payload.findByID({ collection: "sitios", id: sitio.id, draft: true, depth: 0, overrideAccess: true });
  const catalogo = (doc.secciones ?? []).find((seccion) => seccion.blockType === "catalogo");
  return { catalogo, textosDeFotos: doc.textosDeFotos };
}

async function borrar(sitio: Sitio): Promise<void> {
  await limpiarSinTaparElFallo(() => payload.delete({ collection: "sitios", id: sitio.id, overrideAccess: true }));
}

async function gruposDe(tabla: string, padre: number): Promise<string[]> {
  const { rows } = await payload.db.drizzle.execute(sql`
    SELECT g.value::text AS valor FROM ${sql.identifier(tabla)} g
    JOIN ${sql.identifier(tabla.replace("_grupos_de_filtros", ""))} b ON b.id = g.parent_id
    WHERE b._parent_id = ${padre} ORDER BY g."order"`);
  return rows.map((fila) => String(fila["valor"]));
}

function mensaje(quienes: string, queHay: string): string {
  return `No se puede revertir «${NOMBRE}»: ${quienes} datos que se perderían (${queHay}). Cambialos a mano antes de revertir: la migración no borra nada.`;
}

describe("la migración del catálogo extendido", () => {
  it("está registrada y le siguen las dos de las secciones exclusivas de decants (tarea 11) la del molde (tarea 12), la de la nota de la pasarela (tarea 17), la de los permisos de cobros, la de las listas de precios y los cupones, la de los parámetros de cobros, la de las suscripciones y los cobros, la de la cortesía de las clientas, la de los datos del pagador, las que siguen de cobros y del alta, y las cinco del rediseño (la foto del decant, las variantes, la portada, las secciones y el contador), que bajan antes", () => {
    const nombres = migrations.map((migracion) => migracion.name);

    expect(nombres.slice(nombres.indexOf(NOMBRE)).map((nombre) => nombre.replace(/^\d{8}_\d{6}_/, ""))).toEqual([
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
  });

  it("un catálogo de antes queda con género y familia, en ese orden, a consultar y con los textos de partida", async () => {
    const sitio = await sitioConCatalogo(await crearClienta());
    const argumentos = await argumentosDeMigracion(payload);
    try {
      await soltarElCatalogoExtendido(argumentos.db);
      await CATALOGO.up(argumentos);

      expect(await gruposDe("sitios_blocks_catalogo_grupos_de_filtros", sitio.id)).toEqual(["genero", "familia"]);
      const { rows } = await payload.db.drizzle.execute(sql`
        SELECT presentaciones_sin_precio::text AS sin_precio, textos_para_cuando, textos_botella, textos_prueba FROM sitios_blocks_catalogo WHERE _parent_id = ${sitio.id}`);
      expect(rows[0]).toEqual({
        sin_precio: "aConsultar",
        textos_para_cuando: "Para cuándo",
        textos_botella: "Botella {numero}",
        textos_prueba: "El decant junto a la botella de la que sale.",
      });
    } finally {
      await borrar(sitio);
    }
  });

  it("también en sus versiones", async () => {
    const sitio = await sitioConCatalogo(await crearClienta());
    const argumentos = await argumentosDeMigracion(payload);
    try {
      await soltarElCatalogoExtendido(argumentos.db);
      await CATALOGO.up(argumentos);

      const { rows } = await payload.db.drizzle.execute(sql`
        SELECT b.id, array_agg(g.value::text ORDER BY g."order") AS grupos, b.presentaciones_sin_precio::text AS sin_precio, b.textos_botella
        FROM _sitios_v_blocks_catalogo b JOIN _sitios_v v ON v.id = b._parent_id
        JOIN _sitios_v_blocks_catalogo_grupos_de_filtros g ON g.parent_id = b.id
        WHERE v.parent_id = ${sitio.id} GROUP BY b.id`);
      const { rows: bloques } = await payload.db.drizzle.execute(sql`
        SELECT count(*)::int AS total FROM _sitios_v_blocks_catalogo b JOIN _sitios_v v ON v.id = b._parent_id WHERE v.parent_id = ${sitio.id}`);
      expect(rows.length, "cada catálogo guardado en una versión recibe sus grupos").toBe(Number(bloques[0]?.["total"]));
      expect(rows.length).toBeGreaterThan(0);
      for (const fila of rows) {
        expect(fila["grupos"]).toEqual(["genero", "familia"]);
        expect(fila["sin_precio"]).toBe("aConsultar");
        expect(fila["textos_botella"]).toBe("Botella {numero}");
      }
    } finally {
      await borrar(sitio);
    }
  });

  it("su contenido no cambia salvo las claves nuevas: lo guardado antes de bajar es lo que queda después de volver a subir", async () => {
    const sitio = await sitioConCatalogo(await crearClienta());
    const argumentos = await argumentosDeMigracion(payload);
    try {
      const antes = await loGuardado(sitio);
      expect((antes as { catalogo: { gruposDeFiltros: unknown } }).catalogo.gruposDeFiltros).toEqual(["genero", "familia"]);

      await soltarElCatalogoExtendido(argumentos.db);
      await CATALOGO.up(argumentos);

      expect(await loGuardado(sitio)).toEqual(antes);
    } finally {
      await borrar(sitio);
    }
  });

  it("los textos de las fotos de un sitio de antes quedan con su texto de partida", async () => {
    const sitio = await sitioConCatalogo(await crearClienta());
    const argumentos = await argumentosDeMigracion(payload);
    try {
      await soltarElCatalogoExtendido(argumentos.db);
      await CATALOGO.up(argumentos);

      const { rows } = await payload.db.drizzle.execute(sql`SELECT textos_de_fotos_ilustrativa AS corto, textos_de_fotos_ilustrativa_detalle AS largo FROM sitios WHERE id = ${sitio.id}`);
      expect(rows[0]).toEqual({
        corto: "Imagen ilustrativa",
        largo: "Todavía no tenemos la foto de esta botella. Si querés verla, pedila por WhatsApp.",
      });
    } finally {
      await borrar(sitio);
    }
  });

  it("baja y vuelve a subir al mismo esquema, y sin la migración no están ni las tablas ni las columnas ni los tipos", async () => {
    const argumentos = await argumentosDeMigracion(payload);
    const antes = await esquema();

    await CATALOGO.down(argumentos);
    const sin = await esquema();
    await CATALOGO.up(argumentos);

    expect(sin).not.toContain("grupos_de_filtros");
    expect(sin).not.toContain("presentaciones_sin_precio");
    expect(sin).not.toContain("textos_de_fotos");
    // La columna exacta: «textos_botella_en_uso» y «textos_botella_ayuda» son de la vitrina del rediseño (tarea 4) y no se sueltan acá.
    expect(sin).not.toContain('"column_name":"textos_botella"');
    expect(await esquema()).toEqual(antes);
  });

  describe("revertir con datos que se perderían se niega, sin cambiar nada, y dice cuántos sitios", () => {
    async function seNiega(esperado: string): Promise<void> {
      const argumentos = await argumentosDeMigracion(payload);
      const antes = await esquema();

      await expect(CATALOGO.down(argumentos)).rejects.toThrow(esperado);
      expect(await esquema()).toEqual(antes);
    }

    it("un catálogo que oculta las presentaciones sin precio", async () => {
      const sitio = await sitioConCatalogo(await crearClienta());
      try {
        await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_catalogo SET presentaciones_sin_precio = 'ocultar' WHERE _parent_id = ${sitio.id}`);

        await seNiega(mensaje("1 sitio tiene", "presentaciones sin precio ocultas"));
      } finally {
        await borrar(sitio);
      }
    });

    it("lo mismo si lo oculta solo una versión, y el sitio con las dos cuenta una sola vez", async () => {
      const sitio = await sitioConCatalogo(await crearClienta());
      try {
        await payload.db.drizzle.execute(sql`
          UPDATE _sitios_v_blocks_catalogo SET presentaciones_sin_precio = 'ocultar'
          WHERE _parent_id IN (SELECT id FROM _sitios_v WHERE parent_id = ${sitio.id})`);
        await seNiega(mensaje("1 sitio tiene", "presentaciones sin precio ocultas"));

        await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_catalogo SET presentaciones_sin_precio = 'ocultar' WHERE _parent_id = ${sitio.id}`);
        await seNiega(mensaje("1 sitio tiene", "presentaciones sin precio ocultas"));
      } finally {
        await borrar(sitio);
      }
    });

    it("un catálogo con otros grupos que género y familia, o los mismos en otro orden", async () => {
      const sitio = await sitioConCatalogo(await crearClienta());
      try {
        await payload.db.drizzle.execute(sql`
          UPDATE sitios_blocks_catalogo_grupos_de_filtros SET value = 'casa'
          WHERE "order" = 2 AND parent_id IN (SELECT id FROM sitios_blocks_catalogo WHERE _parent_id = ${sitio.id})`);
        await seNiega(mensaje("1 sitio tiene", "grupos de filtros distintos de género y familia"));

        await payload.db.drizzle.execute(sql`
          UPDATE sitios_blocks_catalogo_grupos_de_filtros SET value = CASE "order" WHEN 1 THEN 'familia'::enum_sitios_blocks_catalogo_grupos_de_filtros ELSE 'genero'::enum_sitios_blocks_catalogo_grupos_de_filtros END
          WHERE parent_id IN (SELECT id FROM sitios_blocks_catalogo WHERE _parent_id = ${sitio.id})`);
        await seNiega(mensaje("1 sitio tiene", "grupos de filtros distintos de género y familia"));
      } finally {
        await borrar(sitio);
      }
    });

    it("un catálogo con alguno de los tres textos cambiado, y uno vacío no cuenta", async () => {
      const sitio = await sitioConCatalogo(await crearClienta());
      const argumentos = await argumentosDeMigracion(payload);
      try {
        await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_catalogo SET textos_botella = 'Frasco {numero}' WHERE _parent_id = ${sitio.id}`);
        await seNiega(mensaje("1 sitio tiene", "textos de la ficha cambiados"));

        await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_catalogo SET textos_botella = '', textos_prueba = NULL WHERE _parent_id = ${sitio.id}`);
        await expect(comprobarQueNingunCatalogoTengaDatosDeDecants(argumentos.db)).resolves.toBeUndefined();
      } finally {
        await borrar(sitio);
      }
    });

    it("unos textos de las fotos ilustrativas cambiados, en lo publicado o en una versión", async () => {
      const sitio = await sitioConCatalogo(await crearClienta());
      try {
        await payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_textos_de_fotos_ilustrativa = 'Foto de muestra' WHERE parent_id = ${sitio.id}`);
        await seNiega(mensaje("1 sitio tiene", "textos de las fotos ilustrativas cambiados"));

        await payload.db.drizzle.execute(sql`UPDATE _sitios_v SET version_textos_de_fotos_ilustrativa = 'Imagen ilustrativa' WHERE parent_id = ${sitio.id}`);
        await payload.db.drizzle.execute(sql`UPDATE sitios SET textos_de_fotos_ilustrativa_detalle = 'Es una foto de muestra.' WHERE id = ${sitio.id}`);
        await seNiega(mensaje("1 sitio tiene", "textos de las fotos ilustrativas cambiados"));
      } finally {
        await borrar(sitio);
      }
    });

    it("con varios sitios dice cuántos y qué datos, en el orden de la lista", async () => {
      const uno = await sitioConCatalogo(await crearClienta());
      const otro = await sitioConCatalogo(await crearClienta());
      const tercero = await sitioConCatalogo(await crearClienta());
      try {
        await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_catalogo SET presentaciones_sin_precio = 'ocultar' WHERE _parent_id = ${uno.id}`);
        await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_catalogo SET textos_botella = 'Frasco {numero}' WHERE _parent_id = ${otro.id}`);
        await payload.db.drizzle.execute(sql`UPDATE sitios SET textos_de_fotos_ilustrativa = 'Foto de muestra' WHERE id = ${otro.id}`);

        await seNiega(mensaje("2 sitios tienen", "presentaciones sin precio ocultas, textos de la ficha cambiados, textos de las fotos ilustrativas cambiados"));
        expect(tercero.id).toBeGreaterThan(0);
      } finally {
        await borrar(uno);
        await borrar(otro);
        await borrar(tercero);
      }
    });

    it("con datos y un producto a la vez, dice primero lo de esta migración: su negativa es la primera de la tanda", async () => {
      const clienta = await crearClienta();
      const sitio = await sitioConCatalogo(clienta);
      const producto = await crearProducto(clienta, { nombre: "Nordeste Rosé" });
      try {
        await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_catalogo SET presentaciones_sin_precio = 'ocultar' WHERE _parent_id = ${sitio.id}`);

        await seNiega(mensaje("1 sitio tiene", "presentaciones sin precio ocultas"));
      } finally {
        await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
        await borrar(sitio);
      }
    });

    it("sin datos y con un producto, se niega la tanda por el producto, antes de tocar nada", async () => {
      const producto = await crearProducto(await crearClienta(), { nombre: "Nordeste Fresh" });
      try {
        await seNiega("No se puede revertir la colección de productos: la tabla «productos» tiene 1 producto.");
      } finally {
        await limpiarSinTaparElFallo(() => payload.delete({ collection: "productos", id: producto.id, overrideAccess: true }));
      }
    });
  });
});
