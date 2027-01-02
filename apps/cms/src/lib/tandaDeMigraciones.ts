import type { MigrateDownArgs } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres'
import { comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDeMarcaPersonal } from '../migrations/20261218_072932_marca_personal_valores'
import { comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDePerfumes } from '../migrations/20261219_195242_perfumes_valores'
import { comprobarQueNoHayProductos } from '../migrations/20261219_202152_productos'
import {
  comprobarQueNingunPrecioTengaPromocion,
  comprobarQueNingunTextoDeLaFechaEsteCambiado,
} from '../migrations/20261219_210146_precio_promocional'
import { comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDeLasSeccionesDeProductos } from '../migrations/20261219_214626_perfumes_secciones_valores'
import { comprobarQueNoHaySeccionesDeProductos } from '../migrations/20261219_214627_perfumes_secciones_bloques'
import { comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDeLujo } from '../migrations/20261220_014226_lujo_valores'
import { comprobarQueNoHaySeccionesDeLujo } from '../migrations/20261220_014227_lujo_bloques'
import { comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDeLaPaletaOscura } from '../migrations/20261221_161718_paleta_oscura_de_sabrina'
import { comprobarQueNingunProductoTengaDatosDeDecants } from '../migrations/20261222_132643_decants_productos'
import { comprobarQueNingunaFotoEsteMarcada } from '../migrations/20261222_135847_decants_medios'
import { comprobarQueNingunProductoTengaGeneroOFamiliaSinElegir } from '../migrations/20261222_144416_decants_genero_y_familia'
import { comprobarQueNingunCatalogoTengaDatosDeDecants } from '../migrations/20261222_152154_decants_catalogo'
import { comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDeLasSeccionesDeDecants } from '../migrations/20261226_185037_decants_secciones_valores'
import { comprobarQueNoHaySeccionesDeDecants } from '../migrations/20261226_185038_decants_secciones_bloques'
import { comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDelMoldeDeDecants } from '../migrations/20261226_195905_decants_valores'
import { comprobarQueNingunaNotaTengaTexto } from '../migrations/20261227_174309_decants_pasarela_nota'
import { comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDeLosPermisosDeCobros } from '../migrations/20261227_231500_cobros_permisos_valores'
import { comprobarQueNoHayListasNiCuponesDePersonas } from '../migrations/20261228_001500_listas_y_cupones'
import { comprobarQueNoHayCambiosDeParametros } from '../migrations/20261228_021500_parametros_de_cobros'
import { comprobarQueNoHayDatosDeCobros } from '../migrations/20261228_041500_suscripciones_y_cobros'
import { comprobarQueNingunaCortesiaTengaCobros } from '../migrations/20261228_061500_cortesia_de_las_clientas'
import { comprobarQueNingunaSuscripcionTengaDatosDelPagador } from '../migrations/20261228_081500_datos_del_pagador'
import { comprobarQueNingunCobroTengaLink } from '../migrations/20261228_101500_link_de_los_cobros'
import { comprobarQueNingunaTransferenciaTengaResolucion } from '../migrations/20261228_121500_resolucion_de_las_transferencias'
import { comprobarQueNingunAvisoQuedeSinSalir } from '../migrations/20261228_141500_avisos_que_no_salieron'
import { comprobarQueNingunDebitoTengaCancelacionesQueNoEntraron } from '../migrations/20261228_161500_intentos_de_cancelar'
import { comprobarQueNingunaSuscripcionTengaElDisenoEmpezado } from '../migrations/20261228_181500_diseno_empezado'
import { comprobarQueNoHayPedidosDeArrepentimiento } from '../migrations/20261228_201500_pedidos_de_arrepentimiento'
import { comprobarQueNingunaEntradaEsDeContenidoBorrado } from '../migrations/20261228_221500_registro_contenido_borrado'
import { comprobarQueLaFranjaDelDebitoSigueComoEmpezo } from '../migrations/20261228_231500_franja_del_debito_sin_autorizar'
import {
  comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDeLasCredencialesDeMercadoPago,
  comprobarQueNoHayCredencialesGuardadas,
} from '../migrations/20261228_235500_credenciales_de_mercado_pago'
import { comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDeLosPermisosDeAltas } from '../migrations/20261229_034427_permisos_de_altas_valores'
import { comprobarQueLosParametrosDelAltaSonLosIniciales } from '../migrations/20261229_042435_parametros_de_altas'
import { comprobarQueNoHayAltasNiClientesEnAlta } from '../migrations/20261229_045858_coleccion_de_altas'
import { comprobarQueNingunProductoTengaFotoDelDecant } from '../migrations/20261229_063105_rediseno_productos'
import { comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDelRediseno } from '../migrations/20261229_065427_rediseno_valores'
import { comprobarQueNingunaPortadaTengaDatosDelGiro } from '../migrations/20261229_073647_rediseno_portada'
import { comprobarQueNingunaSeccionTengaDatosDelRediseno } from '../migrations/20261229_081710_rediseno_secciones'
import { comprobarQueNingunCatalogoTengaElContadorCambiado } from '../migrations/20261229_121654_rediseno_contador'
import { comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDelMoldeDeAxs } from '../migrations/20261229_204710_molde_axs_valores'
import {
  comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDeLosBloquesDeAxs,
  comprobarQueNoHaySeccionesDeAxs,
} from '../migrations/20261229_214028_bloques_de_axs_1'
import {
  comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDeRubrosPlanesYLegales,
  comprobarQueNoHayRubrosPlanesNiLegales,
} from '../migrations/20261229_223201_bloques_de_axs_2'
import { comprobarQueNingunaFilaUsaLosValoresNuevos as valoresDeComercios } from '../migrations/20261231_060619_comercios_valores'
import { comprobarQueNadaUsaLasColumnasDeComercios } from '../migrations/20261231_060620_comercios_columnas'
import { comprobarQueNingunTextoDeLaMaquetaTengaDatos } from '../migrations/20270101_194202_axs_garantia_y_cierres'

/**
 * La tanda de migraciones de los moldes de marca personal y de perfumerías (proyectos 4 y 4b) y de las que les siguen (el sitio de
 * decants, los cobros, el alta con vista previa, el rediseño de los sitios, el sitio de Axs, el molde de comercios y el cierre del sitio de Axs), de `20261218_072932_marca_personal_valores` a la última registrada, baja entera o no baja.
 *
 * Payload revierte el último lote de la más nueva a la más vieja, cada una en su propia transacción, y corta en la primera que
 * falla: lo que ya bajó queda bajado. Por eso cada `down()` de la tanda empieza llamando a `comprobarQueLaTandaPuedeBajar`, que
 * corre todas las negativas de la tanda antes de tocar nada. Así la primera que baja se niega si alguna de las que vienen después
 * se va a negar, y el lote no queda a medio revertir (D91 del molde de marca personal). Está fuera de `src/migrations` porque el
 * CLI de Payload toma como migración todo archivo `.ts` de esa carpeta.
 *
 * Cada negativa corre solo mientras lo que mira sigue en la base: la de una migración que ya bajó (su tabla o su columna ya no
 * están) no tiene nada que mirar, y la de valores de una que ya bajó no encuentra ninguna fila con ellos. Van en el orden en que la tanda las encontraría al bajar: el mensaje es el de la que frenaría
 * primero.
 */

/** Las tablas de los seis bloques de catálogo de marca personal, con sus versiones. Las de las listas de adentro cuelgan de ellas. */
export const TABLAS_DE_LAS_SECCIONES_DE_MARCA_PERSONAL = [
  'sitios_blocks_portada',
  'sitios_blocks_galeria',
  'sitios_blocks_enlaces',
  'sitios_blocks_cifras',
  'sitios_blocks_propuestas',
  'sitios_blocks_contenidos',
  '_sitios_v_blocks_portada',
  '_sitios_v_blocks_galeria',
  '_sitios_v_blocks_enlaces',
  '_sitios_v_blocks_cifras',
  '_sitios_v_blocks_propuestas',
  '_sitios_v_blocks_contenidos',
]

type Db = MigrateDownArgs['db']

function totalDe(rows: unknown[]): number {
  return Number((rows[0] as { total?: unknown } | undefined)?.total ?? 0)
}

/** Si la tabla sigue en la base. */
export async function existeLaTabla(db: Db, tabla: string): Promise<boolean> {
  const { rows } = await db.execute(sql`SELECT to_regclass(${`public.${tabla}`}::text) IS NOT NULL AS existe`)
  return (rows[0] as { existe?: unknown } | undefined)?.existe === true
}

/** Si la columna sigue en la base. */
export async function existeLaColumna(db: Db, tabla: string, columna: string): Promise<boolean> {
  const { rows } = await db.execute(sql`
    SELECT count(*)::int AS total FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ${tabla} AND column_name = ${columna}`)
  return totalDe(rows) > 0
}

/**
 * Lanza, sin cambiar nada, si alguno de los seis bloques de marca personal tiene una sección guardada, publicada o en una versión.
 * Desde la tarea 15 el molde de Sabrina también ofrece la galería, los contenidos, las cifras y los enlaces: soltar esas tablas
 * borraría sus secciones. El mensaje dice la tabla y cuántas.
 */
export async function comprobarQueNoHaySeccionesDeMarcaPersonal(db: Db): Promise<void> {
  for (const tabla of TABLAS_DE_LAS_SECCIONES_DE_MARCA_PERSONAL) {
    const { rows } = await db.execute(sql`SELECT count(*)::int AS total FROM ${sql.identifier(tabla)}`)
    const total = totalDe(rows)
    if (total > 0) {
      const cuantas = total === 1 ? 'tiene 1 sección guardada. Quitala' : `tiene ${total} secciones guardadas. Quitalas`
      throw new Error(
        `No se pueden revertir las secciones de marca personal: la tabla «${tabla}» ${cuantas} a mano de los sitios y de sus versiones antes de revertir: la migración no borra secciones.`,
      )
    }
  }
}

/**
 * Lanza, sin cambiar nada, si algún cliente tiene lugares adicionales (distinto de 0): `20261218_204428_lugares` suelta la
 * columna, y lo que Axs fijó para ese cliente no vuelve al subir de nuevo. El mensaje dice cuántos.
 */
export async function comprobarQueNingunClienteTieneLugaresAdicionales(db: Db): Promise<void> {
  const { rows } = await db.execute(
    sql`SELECT count(*)::int AS total FROM "clientas" WHERE COALESCE("lugares_adicionales", 0) <> 0`,
  )
  const total = totalDe(rows)
  if (total === 0) return
  const quienes = total === 1 ? '1 cliente tiene lugares adicionales' : `${total} clientes tienen lugares adicionales`
  const queHacer = total === 1 ? 'Dejalos en 0 a mano' : 'Dejalos en 0 a mano en cada uno'
  throw new Error(
    `No se pueden revertir los lugares de un sitio: ${quienes} (la columna «lugares_adicionales» de la tabla «clientas»). ${queHacer} antes de revertir: la migración no borra lo que fijó Axs.`,
  )
}

/**
 * Lanza, sin cambiar nada, si los permisos de productos guardados no son los que les da `20261219_202151_productos_permisos_datos`:
 * los dos a cada perfil con `sitio.editar` y ninguno a los demás. Su `down()` borra todas las filas `productos.*` y su `up()`, al
 * subir de nuevo, se los vuelve a dar a todo perfil con `sitio.editar`: un perfil al que alguien se los sacó, o uno sin
 * `sitio.editar` al que se los dieron, quedaría distinto sin que nadie lo decida. Sin ninguna fila `productos.*` no frena (la de
 * datos ya bajó, o nadie los tiene). El mensaje dice cuántos perfiles.
 */
export async function comprobarQueLosPermisosDeProductosSonLosDeLaMigracion(db: Db): Promise<void> {
  const { rows } = await db.execute(sql`
    SELECT count(*)::int AS total FROM (
      SELECT
        bool_or("value"::text = 'sitio.editar') AS "edita",
        bool_or("value"::text = 'productos.ver') AS "ve",
        bool_or("value"::text = 'productos.editar') AS "cambia"
      FROM "perfiles_permisos"
      GROUP BY "parent_id"
    ) AS "perfil"
    WHERE EXISTS (SELECT 1 FROM "perfiles_permisos" WHERE "value"::text IN ('productos.ver', 'productos.editar'))
      AND (("edita" AND NOT ("ve" AND "cambia")) OR (NOT "edita" AND ("ve" OR "cambia")))`)
  const total = totalDe(rows)
  if (total === 0) return
  const quienes = total === 1 ? '1 perfil tiene' : `${total} perfiles tienen`
  throw new Error(
    `No se pueden revertir los permisos de productos: ${quienes} los permisos de productos distintos de los que da la migración (los dos a quien tiene «sitio.editar», ninguno a quien no). Al subir de nuevo quedarían cambiados. Igualalos a mano antes de revertir: la migración no decide permisos.`,
  )
}

/** Una negativa de la tanda y lo que tiene que seguir en la base para que tenga algo que mirar. */
type Negativa = { sigue: (db: Db) => Promise<boolean>; comprobar: (db: Db) => Promise<void> }

/** Las de valores miran columnas de tablas que existían antes que ellas, y saltean la tabla que ya no está. */
const siempre = async (): Promise<boolean> => true

const NEGATIVAS: readonly Negativa[] = [
  // Mira cada columna solo si sigue en la base (las de los planes y de «A medida» se van con sus tablas, que sueltan unas de antes).
  { sigue: siempre, comprobar: comprobarQueNingunTextoDeLaMaquetaTengaDatos },
  // Mira cada columna solo si sigue en la base (las de los rubros de Axs se van con su tabla, que suelta una de antes).
  { sigue: siempre, comprobar: comprobarQueNadaUsaLasColumnasDeComercios },
  { sigue: siempre, comprobar: valoresDeComercios },
  { sigue: (db) => existeLaTabla(db, 'sitios_blocks_axs_rubros'), comprobar: comprobarQueNoHayRubrosPlanesNiLegales },
  { sigue: siempre, comprobar: valoresDeRubrosPlanesYLegales },
  { sigue: (db) => existeLaTabla(db, 'sitios_blocks_axs_portada'), comprobar: comprobarQueNoHaySeccionesDeAxs },
  { sigue: siempre, comprobar: valoresDeLosBloquesDeAxs },
  { sigue: siempre, comprobar: valoresDelMoldeDeAxs },
  { sigue: (db) => existeLaColumna(db, 'sitios_blocks_catalogo', 'textos_contador'), comprobar: comprobarQueNingunCatalogoTengaElContadorCambiado },
  { sigue: (db) => existeLaColumna(db, 'sitios_blocks_catalogo', 'textos_ver_la_ficha'), comprobar: comprobarQueNingunaSeccionTengaDatosDelRediseno },
  { sigue: (db) => existeLaColumna(db, 'sitios_blocks_portada', 'enfasis'), comprobar: comprobarQueNingunaPortadaTengaDatosDelGiro },
  { sigue: siempre, comprobar: valoresDelRediseno },
  { sigue: (db) => existeLaColumna(db, 'productos', 'imagen_del_decant_id'), comprobar: comprobarQueNingunProductoTengaFotoDelDecant },
  { sigue: (db) => existeLaTabla(db, 'altas'), comprobar: comprobarQueNoHayAltasNiClientesEnAlta },
  { sigue: (db) => existeLaColumna(db, 'parametros', 'altas_alta_sola_abierta'), comprobar: comprobarQueLosParametrosDelAltaSonLosIniciales },
  { sigue: siempre, comprobar: valoresDeLosPermisosDeAltas },
  { sigue: (db) => existeLaTabla(db, 'credenciales_de_mercado_pago'), comprobar: comprobarQueNoHayCredencialesGuardadas },
  { sigue: siempre, comprobar: valoresDeLasCredencialesDeMercadoPago },
  {
    sigue: (db) => existeLaColumna(db, 'parametros', 'cobros_textos_de_la_franja_debito_sin_autorizar'),
    comprobar: comprobarQueLaFranjaDelDebitoSigueComoEmpezo,
  },
  { sigue: (db) => existeLaTabla(db, 'cambios_de_acceso'), comprobar: comprobarQueNingunaEntradaEsDeContenidoBorrado },
  {
    sigue: async (db) => (await existeLaTabla(db, 'pedidos_de_arrepentimiento')) || existeLaColumna(db, 'parametros', 'cobros_pagina_del_arrepentimiento_boton'),
    comprobar: comprobarQueNoHayPedidosDeArrepentimiento,
  },
  { sigue: (db) => existeLaColumna(db, 'suscripciones', 'diseno_empezado_en'), comprobar: comprobarQueNingunaSuscripcionTengaElDisenoEmpezado },
  {
    sigue: (db) => existeLaColumna(db, 'suscripciones_debitos', 'intentos_de_cancelar'),
    comprobar: comprobarQueNingunDebitoTengaCancelacionesQueNoEntraron,
  },
  { sigue: (db) => existeLaColumna(db, 'avisos_enviados', 'no_salio'), comprobar: comprobarQueNingunAvisoQuedeSinSalir },
  {
    sigue: (db) => existeLaColumna(db, 'cobros', 'transferencia_correo_de_quien_resolvio'),
    comprobar: comprobarQueNingunaTransferenciaTengaResolucion,
  },
  { sigue: (db) => existeLaColumna(db, 'cobros', 'id_del_link'), comprobar: comprobarQueNingunCobroTengaLink },
  { sigue: (db) => existeLaColumna(db, 'suscripciones', 'correo_del_pagador'), comprobar: comprobarQueNingunaSuscripcionTengaDatosDelPagador },
  { sigue: (db) => existeLaTabla(db, 'suscripciones'), comprobar: comprobarQueNingunaCortesiaTengaCobros },
  { sigue: (db) => existeLaTabla(db, 'suscripciones'), comprobar: comprobarQueNoHayDatosDeCobros },
  { sigue: (db) => existeLaTabla(db, 'cambios_de_parametros'), comprobar: comprobarQueNoHayCambiosDeParametros },
  { sigue: (db) => existeLaTabla(db, 'listas_de_precios'), comprobar: comprobarQueNoHayListasNiCuponesDePersonas },
  { sigue: siempre, comprobar: valoresDeLosPermisosDeCobros },
  { sigue: (db) => existeLaColumna(db, 'sitios_pasarela', 'nota'), comprobar: comprobarQueNingunaNotaTengaTexto },
  { sigue: siempre, comprobar: valoresDelMoldeDeDecants },
  { sigue: (db) => existeLaTabla(db, 'sitios_blocks_decants_que_es'), comprobar: comprobarQueNoHaySeccionesDeDecants },
  { sigue: siempre, comprobar: valoresDeLasSeccionesDeDecants },
  { sigue: (db) => existeLaTabla(db, 'sitios_blocks_catalogo_grupos_de_filtros'), comprobar: comprobarQueNingunCatalogoTengaDatosDeDecants },
  { sigue: (db) => existeLaColumna(db, 'productos', 'genero'), comprobar: comprobarQueNingunProductoTengaGeneroOFamiliaSinElegir },
  { sigue: (db) => existeLaColumna(db, 'medios', 'es_ilustrativa'), comprobar: comprobarQueNingunaFotoEsteMarcada },
  { sigue: siempre, comprobar: comprobarQueNingunProductoTengaDatosDeDecants },
  { sigue: siempre, comprobar: valoresDeLaPaletaOscura },
  { sigue: siempre, comprobar: valoresDeLujo },
  { sigue: (db) => existeLaTabla(db, 'sitios_pasarela'), comprobar: comprobarQueNoHaySeccionesDeLujo },
  { sigue: siempre, comprobar: valoresDeLasSeccionesDeProductos },
  { sigue: (db) => existeLaTabla(db, 'sitios_blocks_catalogo'), comprobar: comprobarQueNoHaySeccionesDeProductos },
  {
    sigue: (db) => existeLaColumna(db, 'productos_presentaciones', 'precio_promocional'),
    comprobar: comprobarQueNingunPrecioTengaPromocion,
  },
  {
    sigue: (db) => existeLaColumna(db, 'sitios', 'textos_de_precios_promocion_hasta'),
    comprobar: comprobarQueNingunTextoDeLaFechaEsteCambiado,
  },
  { sigue: (db) => existeLaTabla(db, 'productos'), comprobar: comprobarQueNoHayProductos },
  { sigue: siempre, comprobar: comprobarQueLosPermisosDeProductosSonLosDeLaMigracion },
  { sigue: siempre, comprobar: valoresDePerfumes },
  {
    sigue: (db) => existeLaColumna(db, 'clientas', 'lugares_adicionales'),
    comprobar: comprobarQueNingunClienteTieneLugaresAdicionales,
  },
  { sigue: siempre, comprobar: valoresDeMarcaPersonal },
  { sigue: (db) => existeLaTabla(db, 'sitios_blocks_galeria'), comprobar: comprobarQueNoHaySeccionesDeMarcaPersonal },
]

/** Lanza, sin cambiar nada, con el mensaje de la primera negativa de la tanda que frena. */
export async function comprobarQueLaTandaPuedeBajar(db: Db): Promise<void> {
  for (const { sigue, comprobar } of NEGATIVAS) {
    if (await sigue(db)) await comprobar(db)
  }
}
